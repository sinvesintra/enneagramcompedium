let cachedHandler = null;

function resolveHandler(mod) {
  let candidate = mod;
  for (let i = 0; i < 3; i += 1) {
    if (typeof candidate === 'function') return candidate;
    if (candidate && typeof candidate === 'object' && 'default' in candidate) {
      candidate = candidate.default;
    } else {
      break;
    }
  }
  return candidate;
}

export default async function handler(req, res) {
  try {
    if (!cachedHandler) {
      const mod = await import('./_bundle.cjs');
      const fn = resolveHandler(mod);
      if (typeof fn !== 'function') {
        throw new TypeError(`Expected function export from _bundle.cjs, got ${typeof fn}`);
      }
      cachedHandler = fn;
    }
    return cachedHandler(req, res);
  } catch (error) {
    console.error('[API ENTRY BOOT ERROR]:', error);
    if (!res.headersSent) {
      const code =
        error && typeof error === 'object' && 'code' in error && error.code
          ? String(error.code)
          : 'api_entry_boot_error';
      const errName = error instanceof Error ? error.name : 'Error';
      const errMsg = error instanceof Error ? error.message : String(error);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Server failed to initialize.',
          code,
          reason: `${errName}: ${errMsg}`.slice(0, 300),
        }),
      );
    }
  }
}
