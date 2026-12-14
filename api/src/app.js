import express from 'express';
import { api } from './routes.js';
import { loadUser } from './auth.js';
import { config } from './config.js';

export function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // The app shell (Capacitor) calls from another origin, so the API allows a short list.
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.corsOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    // Cookie-authenticated writes must come from our own origins.
    if (origin && req.method !== 'GET' && !config.corsOrigins.includes(origin) && origin !== `${req.protocol}://${req.headers.host}`) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
    next();
  });

  app.use('/api', (req, res, next) => loadUser(req, res, next).catch(next), api);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side.' });
  });
  return app;
}
