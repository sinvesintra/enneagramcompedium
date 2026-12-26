import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './src/server/createApp.js';
import { assertOrLogServerEnv } from './src/server/env.js';
import { renderSeoHtmlDocument } from './src/server/seoHtml.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  assertOrLogServerEnv({ throwOnDevError: true });

  const app = createApp();

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const templateHtml = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/api') {
        next();
        return;
      }
      if (/\.[a-z0-9]{1,8}$/i.test(req.path)) {
        res.status(404).end();
        return;
      }
      try {
        const { html, status } = await renderSeoHtmlDocument(templateHtml, req);
        res.status(status).set('Content-Type', 'text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/api') {
        next();
        return;
      }
      if (/\.[a-z0-9]{1,8}$/i.test(req.path)) {
        next();
        return;
      }
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const { html, status } = await renderSeoHtmlDocument(transformed, req);
        res.status(status).set('Content-Type', 'text/html; charset=utf-8').send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
