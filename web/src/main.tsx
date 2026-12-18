import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Também na demo do GitHub Pages: sem service worker o Chrome do Android só oferece "Adicionar atalho".
// Fica de fora só a demo de página única (blob:/iframe), onde não existe sw.js.
if ('serviceWorker' in navigator && import.meta.env.PROD && (location.protocol === 'https:' || location.hostname === 'localhost') && !document.querySelector('meta[name="claude:search"]')) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
}
