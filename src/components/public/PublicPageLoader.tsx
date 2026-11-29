import { useEffect, useRef } from 'react';
import { useContent } from '../../hooks/useContent';
import { PublicPage } from './PublicPage';
import { introReady } from './introSignal';

// The live-site entry for "/": loads the content, then renders <PublicPage>. The opening intro
// overlay is static in index.html and driven by main.tsx; this component only fires the
// "page-rendered" event (which the intro waits for) once the first content render is on the page.
export function PublicPageLoader() {
  const { content, error } = useContent();
  const dispatched = useRef(false);

  // Sections fade up gently as they come into view — only when motion is allowed and IO exists.
  useEffect(() => {
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.documentElement.classList.add('js-reveal');
  }, []);

  useEffect(() => {
    if (!content || dispatched.current) return;
    dispatched.current = true;
    const fire = () => window.dispatchEvent(new Event('page-rendered'));
    // If the intro is on, wait until intro.js has registered its listener, or it stalls to 4s.
    if (document.documentElement.classList.contains('intro')) introReady.then(fire);
    else fire();
  }, [content]);

  if (error && !content)
    return <p style={{ padding: '80px 20px', color: '#D97757' }}>Could not load content: {error}</p>;
  if (!content) return null; // the static intro overlay covers the page while it loads
  return <PublicPage content={content} />;
}
