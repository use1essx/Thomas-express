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
      const health = await fetch(`${base}/api/health`);
      assert.equal(health.status, 200);
      assert.deepEqual(await health.json(), {
        status: 'ok',
        database: 'connected',
        databaseName: 'startup_tests',
      });
      assert.equal((await fetch(`${base}/api/auth/me`)).status, 401);
    } finally {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  },
);

test('an SRV database requires an explicit session secret before connection', async () => {
  const child = launch({
    MONGODB_URI: 'mongodb+srv://example.invalid/?retryWrites=true&w=majority',
    SESSION_SECRET: '',
  });
  let output = '';
  child.stderr.on('data', (part) => {
    output += part;
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 1);
  assert.match(output, /Set a stable SESSION_SECRET of at least 32 characters/);
  assert.doesNotMatch(output, /example\.invalid/);
});

test('invalid database configuration fails without logging connection string credentials', async () => {
  const password = 'REDACTION_TEST_PASSWORD';
  const child = launch({ MONGODB_URI: `mongodb://app:${password}@127.0.0.1:invalid` });
  let output = '';
  child.stderr.on('data', (part) => {
    output += part;
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 1);
  assert.match(output, /Could not connect to or initialize the configured MongoDB database/);
  assert.ok(!output.includes(password));
});

test('invalid secret exits before database initialization', { timeout: 15_000 }, async () => {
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
});
