import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './app/App';
import { AppProviders } from './app/providers';
import './styles/index.css';

// After a deploy, a visitor who still has the old page open may request a chunk that no
// longer exists. Reload once to pick up the new version instead of showing a broken page.
window.addEventListener('vite:preloadError', () => {
  try {
    const key = 'ysf:reloaded-for-new-version';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // Storage blocked: still reload, the browser cache makes a loop unlikely.
  }
  window.location.reload();
});

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

// The site can live in a sub-folder (GitHub Pages serves it under /ysfeurope/).
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

const app = (
  <StrictMode>
    <AppProviders>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </AppProviders>
  </StrictMode>
);

// Prerendered pages already contain markup: hydrate it. Otherwise render from scratch.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);
