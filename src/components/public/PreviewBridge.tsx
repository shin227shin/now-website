import { useEffect, useState } from 'react';
import type { Content } from '../../types/content';
import { PublicPage } from './PublicPage';

// Step 1 compatibility shim. The still-static admin page shows this React page inside an iframe
// (<iframe src="/index.html?preview">) and drives it over postMessage. Speaks the original
// cce-preview / cce-scroll / cce-preview-ready protocol. Removed in Step 2, when the admin renders
// <PublicPage> in-process instead of through an iframe.
export function PreviewBridge() {
  const [content, setContent] = useState<Content | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      if (e.data?.type === 'cce-preview') setContent(e.data.content as Content);
      if (e.data?.type === 'cce-scroll')
        document.getElementById(e.data.id)?.scrollIntoView({ behavior: 'smooth' });
    };
    addEventListener('message', onMessage);
    parent.postMessage({ type: 'cce-preview-ready' }, location.origin);
    return () => removeEventListener('message', onMessage);
  }, []);

  if (!content) return null;
  return <PublicPage content={content} preview />;
}
