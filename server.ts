import { createServer as createViteServer } from 'vite';
import { PORT } from './server/config/env';
import { attachStaticProduction, createApp } from './server/app';

async function startServer() {
  const app = createApp();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    attachStaticProduction(app);
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FINDORA server listening on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FINDORA server:', err);
  process.exit(1);
});
