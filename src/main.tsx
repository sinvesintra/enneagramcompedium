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

createRoot(document.getElementById('root')!).render(<App />);
