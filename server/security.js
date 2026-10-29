import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
export const tokenHash = (value) => createHash('sha256').update(value).digest('hex');
export const codeHash = (code, secret) => createHmac('sha256', secret).update(code).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64)).toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await derive(password, salt, 64);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function newReceipt(secret, previousHash) {
  let code;
  do {
    code = String(randomInt(100000, 1000000));
  } while (codeHash(code, secret) === previousHash);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', createHash('sha256').update(secret).digest(), iv);
  const encrypted = Buffer.concat([cipher.update(code, 'utf8'), cipher.final()]);
  return {
    hash: codeHash(code, secret),
    encrypted: [iv, cipher.getAuthTag(), encrypted].map((b) => b.toString('base64')).join('.'),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    attempts: 0,
    usedAt: null,
  };
}

export function revealReceipt(receipt, secret) {
  const [iv, tag, encrypted] = receipt.encrypted.split('.').map((s) => Buffer.from(s, 'base64'));
  const cipher = createDecipheriv('aes-256-gcm', createHash('sha256').update(secret).digest(), iv);
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(encrypted), cipher.final()]).toString('utf8');
}
