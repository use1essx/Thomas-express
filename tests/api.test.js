import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { randomBytes, scryptSync } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { connectDatabase } from '../server/database.js';

let mongo, client, db, app;
const secret = 'test-only-secret-not-for-real-deployments-123456';
const password = 'ParcelDemo!24';
const users = ['alice', 'bob', 'charlie', 'operator'];
const origin = 'http://127.0.0.1:5173';
const write = (req) => req.set('X-Thomas-Client', 'web').set('Origin', origin);
const fixture = (extra = {}) => ({
  receiverId: 'bob',
  senderName: 'Alice Demo',
  senderPhone: '20000001',
  receiverName: 'Bob Demo',
  receiverPhone: '20000002',
  originId: 'kwun-tong',
  senderAddress: 'DEMO 10 Workshop Road, Kwun Tong',
  mode: 'doorstep',
  destinationId: 'central',
  receiverAddress: 'DEMO 20 Harbour Road, Central',
  description: 'Synthetic books',
  weight: 1.2,
  ...extra,
});

before(
  async () => {
    mongo = await MongoMemoryServer.create();
    ({ client, db } = await connectDatabase(mongo.getUri(), 'api_tests'));
  },
  { timeout: 180_000 },
);
beforeEach(async () => {
  await Promise.all(
    ['users', 'shipments', 'sessions'].map((name) => db.collection(name).deleteMany({})),
  );
  const salt = randomBytes(16).toString('hex');
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  await db.collection('users').insertMany(
    users.map((id) => ({
      _id: id,
      username: id,
      displayName: `${id} Demo`,
      passwordHash,
      isOperator: id === 'operator',
    })),
  );
  app = createApp({ db, secret, origins: [origin] });
});
after(async () => {
  await client?.close();
  await mongo?.stop();
});

async function login(username = 'alice') {
  const agent = request.agent(app);
  const res = await write(agent.post('/api/auth/login')).send({ username, password });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return agent;
}
async function create(extra = {}) {
  const alice = await login();
  const res = await write(alice.post('/api/shipments')).send(fixture(extra));
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.shipment;
}
async function move(agent, id, status) {
  return write(agent.post(`/api/shipments/${id}/transition`)).send({ status });
}
async function ready(mode = 'doorstep') {
  const s = await create(mode === 'pickup' ? { mode, pickupPointId: 'central-point' } : {});
  const ops = await login('operator');
  assert.equal(
    (
      await write(ops.patch(`/api/shipments/${s.id}/assignment`)).send({
        courier: 'Demo Courier A',
      })
    ).status,
    200,
  );
  assert.equal((await move(ops, s.id, 'collected')).status, 200);
  assert.equal(
    (await move(ops, s.id, mode === 'pickup' ? 'to_pickup_point' : 'out_for_delivery')).status,
    200,
  );
  if (mode === 'pickup') assert.equal((await move(ops, s.id, 'ready_for_pickup')).status, 200);
  const bob = await login('bob');
  const codeRes = await bob.get(`/api/shipments/${s.id}/receipt`);
  assert.equal(codeRes.status, 200);
  return { s, ops, bob, code: codeRes.body.code };
}

test('requires login and returns a healthy database status', async () => {
  assert.equal((await request(app).get('/api/shipments')).status, 401);
  assert.equal((await request(app).get('/api/health')).status, 200);
});

test('concurrent creates and a later retry share one shipment per authenticated sender', async () => {
  const alice = await login();
  const key = 'create-retry-1';
  const send = (agent, body) =>
    write(agent.post('/api/shipments')).set('Idempotency-Key', key).send(body);
  const [first, retry] = await Promise.all([send(alice, fixture()), send(alice, fixture())]);
  assert.equal(first.status, 201);
  assert.equal(retry.status, 201);
  const original = first.body.shipment;
  assert.equal(retry.body.shipment.trackingNumber, original.trackingNumber);
  assert.equal(retry.body.shipment.id, original.id);
  assert.equal(await db.collection('shipments').countDocuments({ senderId: 'alice' }), 1);
  assert.equal(original.creationRequest, undefined);
  assert.equal(original.events.length, 1);

  const same = await send(
    alice,
    fixture({ senderName: '  Alice Demo  ', pickupPointId: 'central-point' }),
  );
  assert.equal(same.status, 201);
  assert.equal(same.body.shipment.id, original.id);
  const conflict = await send(alice, fixture({ description: 'Different synthetic parcel' }));
  assert.equal(conflict.status, 409);
  assert.equal(
    conflict.body.error,
    'This submission key was already used for different shipment details.',
  );
  assert.equal(await db.collection('shipments').countDocuments({ senderId: 'alice' }), 1);
  const charlie = await login('charlie');
  const other = await send(charlie, fixture());
  assert.equal(other.status, 201);
  assert.notEqual(other.body.shipment.trackingNumber, original.trackingNumber);
  assert.equal(other.body.shipment.senderId, 'charlie');
});

test('rejects a malformed idempotency key without creating a shipment', async () => {
  const alice = await login();
  const result = await write(alice.post('/api/shipments'))
    .set('Idempotency-Key', 'invalid,key')
    .send(fixture());
  assert.equal(result.status, 400);
  assert.equal(await db.collection('shipments').countDocuments(), 0);
});
test('login survives a new app instance and logout invalidates the session', async () => {
  const res = await write(request(app).post('/api/auth/login')).send({
    username: 'alice',
    password,
  });
  assert.equal(res.status, 200);
  const cookie = res.headers['set-cookie'][0].split(';')[0];
  assert.match(res.headers['set-cookie'][0], /HttpOnly/);
  assert.match(res.headers['set-cookie'][0], /SameSite=Strict/);
  const restarted = createApp({ db, secret, origins: [origin] });
  const { body: session } = await request(restarted).get('/api/auth/me').set('Cookie', cookie);
  assert.equal(session.user.id, 'alice');
  assert.ok(Date.parse(session.expiresAt) > Date.now());
  assert.equal(session.expiresAt, res.body.expiresAt);
  assert.equal(
    (await write(request(restarted).post('/api/auth/logout').set('Cookie', cookie)).send({}))
      .status,
    204,
  );
  assert.equal((await request(app).get('/api/auth/me').set('Cookie', cookie)).status, 401);
});
test('rejects wrong credentials and non-string login input', async () => {
  assert.equal(
    (
      await write(request(app).post('/api/auth/login')).send({
        username: 'alice',
        password: 'wrong',
      })
    ).status,
    401,
  );
  assert.equal(
    (await write(request(app).post('/api/auth/login')).send({ username: { $ne: null }, password }))
      .status,
    400,
  );
});
test('rejects cross-origin writes and writes without the custom header', async () => {
  assert.equal(
    (await request(app).post('/api/auth/login').send({ username: 'alice', password })).status,
    403,
  );
  assert.equal(
    (
      await request(app)
        .post('/api/auth/login')
        .set('X-Thomas-Client', 'web')
        .set('Origin', 'https://foreign.example')
        .send({ username: 'alice', password })
    ).status,
    403,
  );
});
test('lists safe demo contacts and pickup points', async () => {
  const alice = await login();
  const contacts = await alice.get('/api/contacts');
  assert.equal(contacts.status, 200);
  assert.ok(contacts.body.contacts.some((u) => u.id === 'bob'));
  assert.ok(!JSON.stringify(contacts.body).includes('passwordHash'));
  assert.equal((await alice.get('/api/pickup-points')).body.points.length, 3);
});
test('creates unique persisted shipments with an initial audited event', async () => {
  const a = await create(),
    b = await create();
  assert.notEqual(a.trackingNumber, b.trackingNumber);
  assert.equal(a.status, 'pending_collection');
  assert.equal(a.events[0].actorId, 'alice');
  assert.ok(a.events[0].at);
  assert.equal(await db.collection('shipments').countDocuments(), 2);
});
test('sender and receiver can read their parcel but unrelated users cannot', async () => {
  const s = await create();
  const bob = await login('bob'),
    charlie = await login('charlie');
  assert.equal((await bob.get('/api/shipments?view=received')).body.shipments[0].id, s.id);
  assert.equal((await charlie.get('/api/shipments')).body.shipments.length, 0);
  assert.equal((await charlie.get(`/api/shipments/${s.id}`)).status, 404);
  assert.equal((await charlie.get(`/api/shipments/${s.id}/receipt`)).status, 404);
});
test('invalid shipment inputs never create records', async () => {
  const alice = await login();
  for (const invalid of [
    { weight: 0 },
    { weight: '1' },
    { senderPhone: 'abc' },
    { description: '' },
    { receiverId: 'missing' },
    { mode: 'pickup', pickupPointId: 'missing' },
    { originId: 'missing' },
    { mode: 'other' },
    { receiverAddress: '' },
  ]) {
    const res = await write(alice.post('/api/shipments')).send(fixture(invalid));
    assert.equal(res.status, 400, JSON.stringify(invalid));
  }
  assert.equal(await db.collection('shipments').countDocuments(), 0);
});
test('malformed ids return 404 and unknown API routes return JSON', async () => {
  const alice = await login();
  assert.equal((await alice.get('/api/shipments/not-an-id')).status, 404);
  const res = await alice.get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.headers['content-type'], /json/);
});
test('customers cannot access operational endpoints even via direct API requests', async () => {
  const s = await create(),
    alice = await login();
  assert.equal((await alice.get('/api/operations/shipments')).status, 403);
  assert.equal((await move(alice, s.id, 'collected')).status, 403);
  assert.equal(
    (await write(alice.patch(`/api/shipments/${s.id}/assignment`)).send({ courier: 'Demo A' }))
      .status,
    403,
  );
  assert.equal(
    (await write(alice.post(`/api/shipments/${s.id}/handover`)).send({ code: '123456' })).status,
    403,
  );
  assert.equal(
    (await write(alice.post(`/api/shipments/${s.id}/receipt/reissue`)).send({})).status,
    403,
  );
});
test('requires assignment and rejects skipped, reversed and wrong-branch transitions', async () => {
  const s = await create(),
    ops = await login('operator');
  assert.equal((await move(ops, s.id, 'collected')).status, 409);
  assert.equal(
    (
      await write(ops.patch(`/api/shipments/${s.id}/assignment`)).send({
        courier: 'Demo Courier A',
      })
    ).status,
    200,
  );
  assert.equal((await move(ops, s.id, 'delivered')).status, 409);
  assert.equal((await move(ops, s.id, 'collected')).status, 200);
  assert.equal((await move(ops, s.id, 'pending_collection')).status, 409);
  assert.equal((await move(ops, s.id, 'ready_for_pickup')).status, 409);
  assert.equal(
    (await db.collection('shipments').findOne({ trackingNumber: s.trackingNumber })).status,
    'collected',
  );
});
test('only the receiver can reveal an active receipt code', async () => {
  const { s, ops, code } = await ready();
  assert.match(code, /^\d{6}$/);
  const alice = await login();
  assert.equal((await alice.get(`/api/shipments/${s.id}/receipt`)).status, 403);
  assert.equal((await ops.get(`/api/shipments/${s.id}/receipt`)).status, 403);
  const detail = (await ops.get(`/api/shipments/${s.id}`)).body;
  assert.ok(!JSON.stringify(detail).includes(code));
  const stored = await db.collection('shipments').findOne({ trackingNumber: s.trackingNumber });
  assert.ok(!JSON.stringify(stored).includes(code));
});
for (const mode of ['doorstep', 'pickup']) {
  test(`${mode}: handover succeeds once and records the operator and completion time`, async () => {
    const { s, ops, bob, code } = await ready(mode);
    const done = await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code });
    assert.equal(done.status, 200);
    assert.equal(done.body.shipment.status, mode === 'pickup' ? 'picked_up' : 'delivered');
    assert.equal(done.body.shipment.events.at(-1).actorId, 'operator');
    assert.ok(done.body.shipment.completedAt);
    assert.equal(
      (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code })).status,
      409,
    );
    assert.equal((await bob.get(`/api/shipments/${s.id}/receipt`)).status, 409);
  });
}
test('wrong code cannot complete delivery and five failures lock the code until reissue', async () => {
  const { s, ops, code } = await ready();
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code: wrong })).status,
      400,
    );
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code })).status,
    409,
  );
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/receipt/reissue`)).send({})).status,
    200,
  );
  const bob = await login('bob');
  const fresh = (await bob.get(`/api/shipments/${s.id}/receipt`)).body.code;
  assert.notEqual(fresh, code);
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code: fresh })).status,
    200,
  );
});
test('expired code cannot be revealed or used', async () => {
  const { s, ops, bob, code } = await ready();
  await db
    .collection('shipments')
    .updateOne(
      { trackingNumber: s.trackingNumber },
      { $set: { 'receipt.expiresAt': new Date(0) } },
    );
  assert.equal((await bob.get(`/api/shipments/${s.id}/receipt`)).status, 409);
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code })).status,
    409,
  );
});
test('two concurrent handovers have exactly one success and one completion event', async () => {
  const { s, ops, code } = await ready();
  const results = await Promise.all(
    [0, 1].map(() => write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code })),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const saved = await db.collection('shipments').findOne({ trackingNumber: s.trackingNumber });
  assert.equal(saved.events.filter((e) => e.status === 'delivered').length, 1);
});
test('receipt code is not issued before the parcel is ready', async () => {
  const s = await create(),
    bob = await login('bob'),
    ops = await login('operator');
  assert.equal((await bob.get(`/api/shipments/${s.id}/receipt`)).status, 409);
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/receipt/reissue`)).send({})).status,
    409,
  );
});
test('recreating the API preserves orders, history and receipt decryptability', async () => {
  const { s, code } = await ready();
  app = createApp({ db, secret, origins: [origin] });
  const bob = await login('bob');
  assert.equal((await bob.get(`/api/shipments/${s.id}`)).body.shipment.status, 'out_for_delivery');
  assert.equal((await bob.get(`/api/shipments/${s.id}/receipt`)).body.code, code);
});

test('expired sessions are rejected even before the TTL cleanup runs', async () => {
  const alice = await login();
  await db.collection('sessions').updateMany({}, { $set: { expiresAt: new Date(0) } });
  assert.equal((await alice.get('/api/auth/me')).status, 401);
});
test('sender identity cannot be spoofed and internal receipt fields cannot be supplied', async () => {
  const s = await create({
    senderId: 'charlie',
    receipt: { code: '123456' },
    status: 'delivered',
    isOperator: true,
  });
  assert.equal(s.senderId, 'alice');
  assert.equal(s.status, 'pending_collection');
  const saved = await db.collection('shipments').findOne({ trackingNumber: s.trackingNumber });
  assert.equal(saved.receipt, undefined);
});
test('concurrent identical status updates add only one new status event', async () => {
  const s = await create(),
    ops = await login('operator');
  await write(ops.patch(`/api/shipments/${s.id}/assignment`)).send({ courier: 'Demo Courier A' });
  const results = await Promise.all([move(ops, s.id, 'collected'), move(ops, s.id, 'collected')]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const saved = await db.collection('shipments').findOne({ trackingNumber: s.trackingNumber });
  assert.equal(saved.events.filter((e) => e.status === 'collected').length, 1);
});
test('reissued code invalidates its predecessor and cannot be reissued after handover', async () => {
  const { s, ops, bob, code } = await ready();
  await write(ops.post(`/api/shipments/${s.id}/receipt/reissue`)).send({});
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code })).status,
    400,
  );
  const fresh = (await bob.get(`/api/shipments/${s.id}/receipt`)).body.code;
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/handover`)).send({ code: fresh })).status,
    200,
  );
  assert.equal(
    (await write(ops.post(`/api/shipments/${s.id}/receipt/reissue`)).send({})).status,
    409,
  );
});
