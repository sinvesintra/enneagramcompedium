import 'dotenv/config';
import type { Request, Response } from 'express';
import { createApp } from './createApp.js';
import { assertOrLogServerEnv } from './env.js';

let cachedApp: ((req: Request, res: Response) => void) | null = null;

function getExpressApp() {
  if (!cachedApp) {
    assertOrLogServerEnv({ throwOnDevError: false });
    cachedApp = createApp();
  }
  return cachedApp;
}

export default function handler(req: Request, res: Response) {
  try {
    const app = getExpressApp();
    return app(req, res);
  } catch (error) {
    console.error('[VERCEL API BOOT ERROR]:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Server failed to initialize. Check Vercel function logs and environment variables.',
        code: 'server_boot_error',
      });
    }
  }
}
