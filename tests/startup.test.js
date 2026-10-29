import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
});
after(async () => {
  await mongo?.stop();
});

function launch(extra = {}) {
  return spawn(process.execPath, ['server/index.js'], {
    env: {
      ...process.env,
      MONGODB_URI: mongo.getUri(),
      MONGODB_DATABASE: 'startup_tests',
      SESSION_SECRET: 'startup-tests-only-secret-at-least-32-characters',
      ...extra,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

test(
  'actual server entry point starts, answers API requests and shuts down',
  { timeout: 15_000 },
  async () => {
    const reservation = createServer();
    await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
    const port = reservation.address().port;
    await new Promise((resolve) => reservation.close(resolve));
    const child = launch({ PORT: String(port) });
    let output = '';
    child.stderr.on('data', (part) => {
      output += part;
    });
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Startup timed out: ${output}`)), 8000);
        child.stdout.on('data', (part) => {
          if (part.toString().includes('Thomas Express API:')) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.once('exit', (code) => {
          clearTimeout(timer);
          reject(new Error(`Exited ${code}: ${output}`));
        });
      });
      const base = `http://127.0.0.1:${port}`;
      assert.equal((await fetch(`${base}/api/health`)).status, 200);
      assert.equal((await fetch(`${base}/api/auth/me`)).status, 401);
    } finally {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  },
);

test(
  'invalid secret exits with an error and closes the connected MongoDB client',
  { timeout: 15_000 },
  async () => {
    const child = launch({ SESSION_SECRET: 'too-short' });
    let output = '';
    child.stderr.on('data', (part) => {
      output += part;
    });
    const timer = setTimeout(() => child.kill(), 8000);
    try {
      const [code] = await once(child, 'exit');
      assert.equal(code, 1, output);
      assert.match(output, /SESSION_SECRET must contain at least 32 characters/);
    } finally {
      clearTimeout(timer);
    }
  },
);
