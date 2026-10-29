import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase } from '../server/database.js';
import { newReceipt, revealReceipt } from '../server/security.js';
import { seedDatabase } from '../scripts/seed.js';

test('WiredTiger retains parcels, receipt codes and session records across an actual MongoDB restart', async () => {
  const dbPath = await mkdtemp(join(tmpdir(), 'thomas-persistence-'));
  let mongo, connection;
  const secret = 'persistence-test-only-secret-with-32-characters';
  try {
    mongo = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
    connection = await connectDatabase(mongo.getUri(), 'persistence');
    await seedDatabase(connection.db, secret);
    await seedDatabase(connection.db, secret);
    assert.equal(await connection.db.collection('users').countDocuments(), 4, 'seed is idempotent');
    assert.equal(
      await connection.db.collection('shipments').countDocuments(),
      4,
      'seed preserves records',
    );
    const receipt = newReceipt(secret);
    const code = revealReceipt(receipt, secret);
    await connection.db.collection('shipments').insertOne({
      trackingNumber: 'TESTPERSIST',
      receipt,
      events: [{ status: 'out_for_delivery', actorId: 'operator', at: new Date() }],
    });
    await connection.db.collection('sessions').insertOne({
      _id: 'test-token-hash',
      userId: 'alice',
      expiresAt: new Date(Date.now() + 3_600_000),
    });
    await assert.rejects(
      connection.db.collection('shipments').insertOne({ trackingNumber: 'TESTPERSIST' }),
      { code: 11000 },
    );
    await connection.client.close();
    connection = null;
    await mongo.stop({ doCleanup: false });
    mongo = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
    connection = await connectDatabase(mongo.getUri(), 'persistence');
    const saved = await connection.db
      .collection('shipments')
      .findOne({ trackingNumber: 'TESTPERSIST' });
    assert.equal(revealReceipt(saved.receipt, secret), code);
    assert.equal(saved.events[0].actorId, 'operator');
    assert.equal(
      await connection.db.collection('sessions').countDocuments({ _id: 'test-token-hash' }),
      1,
    );
  } finally {
    await connection?.client.close();
    await mongo?.stop({ doCleanup: false });
    // dbPath is an OS-generated temporary test directory, not application data.
    await rm(dbPath, { recursive: true, force: true });
  }
});
