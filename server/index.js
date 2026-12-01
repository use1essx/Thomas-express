import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app.js';
import { connectDatabase } from './database.js';
import { loadSecret } from './config.js';

let client;
try {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT must be an integer from 1 to 65535.');
  const secret = await loadSecret();
  const connection = await connectDatabase();
  client = connection.client;
  const db = connection.db;
  const origins = (
    process.env.APP_ORIGINS ??
    `http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:${port},http://localhost:${port}`
  )
    .split(',')
    .map((s) => s.trim());
  const app = createApp({
    db,
    secret,
    origins,
    secureCookie: process.env.SECURE_COOKIE === 'true',
  });
  const directory = resolve('dist');
  if (existsSync(resolve(directory, 'index.html'))) {
    app.use(express.static(directory));
    app.get('/{*path}', (_req, res) => res.sendFile(resolve(directory, 'index.html')));
  }
  const server = app.listen(port, '127.0.0.1', () =>
    console.log(`Thomas Express API: http://127.0.0.1:${port}`),
  );
  server.on('error', async (err) => {
    console.error(err.message);
    await client.close();
    process.exitCode = 1;
  });
  const close = () =>
    server.close(async () => {
      await client.close();
      process.exit(0);
    });
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
} catch (err) {
  await client?.close();
  console.error(`Cannot start Thomas Express: ${err.message}`);
  if (err.cause)
    console.error('Check the configured database connection. For local MongoDB, run npm run db.');
  process.exitCode = 1;
}
