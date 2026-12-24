import type { Request, Response } from 'express';

let appPromise: Promise<(req: Request, res: Response) => void> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const [{ createApp }, { assertOrLogServerEnv }] = await Promise.all([
        import('../src/server/createApp.js'),
        import('../src/server/env.js'),
      ]);
      assertOrLogServerEnv({ throwOnDevError: false });
      return createApp();
    })();
  }
  return appPromise;
}

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    appPromise = null;
    console.error('[VERCEL API BOOT ERROR]:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Server failed to initialize. Check Vercel function logs and environment variables.',
        code: 'server_boot_error',
      });
    }
  }
}
