import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const dbPath = resolve('.data', 'mongodb');
await mkdir(dbPath, { recursive: true });
try {
  const mongo = await MongoMemoryServer.create({
    instance: {
      port: Number(process.env.MONGO_PORT ?? 27017),
      portGeneration: false,
      ip: '127.0.0.1',
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });
  console.log(
    `Local MongoDB: ${mongo.getUri()}\nPersistent data: ${dbPath}\nKeep this terminal running. Ctrl+C stops MongoDB; data is retained.`,
  );
  const close = async () => {
    await mongo.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
} catch (err) {
  console.error(`Cannot start local MongoDB: ${err.message}`);
  process.exitCode = 1;
}
