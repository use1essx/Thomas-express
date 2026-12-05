import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { authentication, publicUser } from './auth.js';
import { shipmentRoutes } from './shipments.js';
import { locations, pickupPoints } from '../shared/catalog.js';
import { fail } from './errors.js';

export function createApp({ db, secret, origins = [], secureCookie = false }) {
  if (typeof secret !== 'string' || secret.length < 32)
    throw new Error('Session secret must contain at least 32 characters.');
  const app = express();
  const auth = authentication(db, secureCookie);
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'frame-src': ["'self'", 'https://www.google.com'],
          'style-src': ["'self'", "'unsafe-inline'"],
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (
        req.get('X-Thomas-Client') !== 'web' ||
        (req.get('Origin') && !origins.includes(req.get('Origin')))
      )
        fail(403, 'This request is not allowed.');
      if (!req.is('application/json')) fail(415, 'Send application/json.');
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.get('/api/health', async (_req, res) => {
    await db.command({ ping: 1 });
    res.json({ status: 'ok', database: 'connected', databaseName: db.databaseName });
  });
  app.post(
    '/api/auth/login',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many login attempts. Try again in 15 minutes.' },
    }),
    auth.login,
  );
  app.post('/api/auth/logout', auth.logout);
  app.use('/api', auth.requireUser);
  app.get('/api/auth/me', (req, res) =>
    res.json({ user: req.user, expiresAt: req.sessionExpiresAt }),
  );
  app.get('/api/contacts', async (_req, res) =>
    res.json({
      contacts: (
        await db
          .collection('users')
          .find({ isOperator: { $ne: true } })
          .toArray()
      ).map(publicUser),
    }),
  );
  app.get('/api/pickup-points', (_req, res) => res.json({ points: pickupPoints, locations }));
  app.use('/api', shipmentRoutes(db, secret));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
  app.use((err, _req, res, _next) => {
    const status = err.status ?? 500;
    if (status >= 500) console.error('API failure:', err.name);
    res.status(status).json({
      error: status >= 500 ? 'The server could not complete this request.' : err.message,
      ...(err.fields ? { fields: err.fields } : {}),
    });
  });
  return app;
}
