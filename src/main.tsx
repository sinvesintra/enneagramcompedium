import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Apply saved theme before initial React render
try {
  const saved = window.localStorage.getItem('enneagram-theme-v3');
  const root = document.documentElement;
  root.classList.remove('theme-abyss');
  if (saved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
} catch {
  document.documentElement.classList.remove('dark');
}

function renderBootFallback(message: string): void {
  const container = document.getElementById('root') || document.body;
  if (!container) return;
  container.textContent = '';

  const outer = document.createElement('div');
  outer.className =
    'min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center px-6';

  const card = document.createElement('div');
  card.className =
    'max-w-md w-full bg-[var(--bg-surface)] border border-[var(--border-line)] p-8';

  const heading = document.createElement('h1');
  heading.className = 'font-serif text-xl font-medium text-[var(--text-primary)]';
  heading.textContent = 'Unable to load';

  const body = document.createElement('p');
  body.className = 'mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]';
  body.textContent = message;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className =
    'mt-6 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer';
  btn.textContent = 'Reload';
  btn.addEventListener('click', () => window.location.reload());

  card.appendChild(heading);
  card.appendChild(body);
  card.appendChild(btn);
  outer.appendChild(card);
  container.appendChild(outer);
}

// Recover once automatically if a lazy chunk fails to load after a fresh deployment
const PRELOAD_RELOAD_KEY = 'compendium_preload_reload_v1';
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    if (!window.sessionStorage.getItem(PRELOAD_RELOAD_KEY)) {
      window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
      window.location.reload();
      return;
    }
  } catch {
    // Ignore storage restrictions
  }
  renderBootFallback('A newer version of the site is available. Please reload this page.');
});

let mounted = false;
function handlePreMountError(err: unknown): void {
  if (mounted) return;
  const msg =
    err instanceof Error && err.message.trim()
      ? err.message.trim()
      : 'An unexpected error prevented the page from loading.';
  console.error('[Boot Error]:', err);
  renderBootFallback(msg);
}

window.addEventListener('error', (event) => {
  handlePreMountError(event.error ?? event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  handlePreMountError(event.reason);
});

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root mount element is missing.');
  }
  createRoot(rootEl).render(<App />);
  mounted = true;
} catch (err) {
  handlePreMountError(err);
}
