import express from 'express';
import path from 'path';
import { apiRateLimiter, corsMiddleware, errorHandler } from './middleware/security';
import { apiRouter } from './routes/api';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(corsMiddleware);
  app.use(express.json({ limit: '8mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use('/api', apiRateLimiter, apiRouter);
  app.use(errorHandler);

  return app;
}

export function attachStaticProduction(app: express.Express) {
  const distPath = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}
