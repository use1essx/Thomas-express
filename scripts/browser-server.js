import express from 'express';
import { resolve } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/app.js';
import { connectDatabase } from '../server/database.js';
import { seedDatabase } from './seed.js';

const mongo = await MongoMemoryServer.create();
const { client, db } = await connectDatabase(mongo.getUri(), 'browser_tests');
const secret = 'browser-tests-only-secret-for-encryption-12345';
await seedDatabase(db, secret);
const app = createApp({ db, secret, origins: ['http://127.0.0.1:3101'] });
app.use(express.static(resolve('dist')));
app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')));
const server = app.listen(3101, '127.0.0.1');
const stop = () =>
  server.close(async () => {
    await client.close();
    await mongo.stop();
    process.exit(0);
  });
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
