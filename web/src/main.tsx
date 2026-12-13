import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DEMO } from './storage.ts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD && !DEMO && location.protocol !== 'blob:') {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
