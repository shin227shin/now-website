import { Route, Routes } from 'react-router-dom';
import { PublicPageLoader } from './components/public/PublicPageLoader';
import { PreviewBridge } from './components/public/PreviewBridge';

function PublicRoute() {
  // Step 1: the still-static admin page previews this React page via /index.html?preview.
  // (Removed in Step 2 once the admin renders <PublicPage> in-process.)
  const preview = new URLSearchParams(location.search).has('preview');
  return preview ? <PreviewBridge /> : <PublicPageLoader />;
}

// Single-page app. "/" (and any deep link / #hash) renders the public page; the admin page is a
// separate static file at /admin in this step, so React does not route it yet.
export default function App() {
  return (
    <Routes>
      <Route path="/*" element={<PublicRoute />} />
    </Routes>
  );
}
