import { randomBytes } from 'node:crypto';
import { parseCookie, stringifySetCookie } from 'cookie';
import { checkPassword, tokenHash } from './security.js';
import { fail } from './errors.js';

const sessionName = 'thomas.sid';
const cookieOptions = { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 8 * 60 * 60 };
export const publicUser = (u) => ({
  id: u._id,
  username: u.username,
  displayName: u.displayName,
  isOperator: Boolean(u.isOperator),
});

export function authentication(db, secureCookie = false) {
  const sessions = db.collection('sessions');
  const cookie = (token, maxAge = cookieOptions.maxAge) =>
    stringifySetCookie({
      name: sessionName,
      value: token,
      ...cookieOptions,
      maxAge,
      secure: secureCookie,
    });

  return {
    async login(req, res) {
      const { username, password } = req.body ?? {};
      if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        username.length > 80 ||
        password.length > 200
      )
        fail(400, 'Enter a valid username and password.');
      const user = await db
        .collection('users')
        .findOne({ username: username.trim().toLowerCase() });
      // Always perform a password derivation, including for unknown users.
      const fallback = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
      const valid = await checkPassword(password, user?.passwordHash ?? fallback);
      if (!user || !valid) fail(401, 'Username or password is incorrect.');
      const oldToken = parseCookie(req.headers.cookie ?? '')[sessionName];
      if (oldToken) await sessions.deleteOne({ _id: tokenHash(oldToken) });
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + cookieOptions.maxAge * 1000);
      await sessions.insertOne({
        _id: tokenHash(token),
        userId: user._id,
        expiresAt,
      });
      res.set('Set-Cookie', cookie(token)).json({ user: publicUser(user), expiresAt });
    },
    async requireUser(req, _res, next) {
      const token = parseCookie(req.headers.cookie ?? '')[sessionName];
      const session =
        token &&
        (await sessions.findOne({ _id: tokenHash(token), expiresAt: { $gt: new Date() } }));
      const user = session && (await db.collection('users').findOne({ _id: session.userId }));
      if (!user) fail(401, 'Please log in to continue.');
      req.user = publicUser(user);
      req.sessionExpiresAt = session.expiresAt;
      next();
    },
    async logout(req, res) {
      const token = parseCookie(req.headers.cookie ?? '')[sessionName];
      if (token) await sessions.deleteOne({ _id: tokenHash(token) });
      res.set('Set-Cookie', cookie('', 0)).status(204).end();
    },
  };
}

export function requireOperator(req, _res, next) {
  if (!req.user.isOperator) fail(403, 'This action is available to the demo operator only.');
  next();
}
