import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { markIntroReady } from './components/public/introSignal';

// Start the opening intro as early as possible. It runs against the static #intro overlay in
// index.html (dark from first paint, so no white flash), independent of the main app chunk.
// earth.js + intro.js are side-effect modules; markIntroReady() tells the page loader that
// intro.js has registered its "page-rendered" listener before that event is fired.
if (document.documentElement.classList.contains('intro')) {
  (async () => {
    await import('./lib/vendor/earth.js');
    await import('./lib/vendor/intro.js');
    markIntroReady();
  })();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
