import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

export async function loadSecret() {
  if (process.env.SESSION_SECRET) {
    if (process.env.SESSION_SECRET.length < 32)
      throw new Error('SESSION_SECRET must contain at least 32 characters.');
    return process.env.SESSION_SECRET;
  }
  if (process.env.MONGODB_URI?.startsWith('mongodb+srv://'))
    throw new Error('Set a stable SESSION_SECRET of at least 32 characters for an SRV database.');
  const directory = resolve('.data');
  const file = resolve(directory, 'session-secret');
  await mkdir(directory, { recursive: true });
  try {
    return (await readFile(file, 'utf8')).trim();
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const value = randomBytes(48).toString('hex');
  try {
    await writeFile(file, value, { flag: 'wx', mode: 0o600 });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    return (await readFile(file, 'utf8')).trim();
  }
  return value;
}
