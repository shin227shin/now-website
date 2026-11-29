import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicPageLoader } from './components/public/PublicPageLoader';

// The admin is code-split so the public page never ships the editor (and vice-versa). The WebGL
// globe is loaded on demand from inside <Globe>, so it only loads where the hero actually renders.
const AdminApp = lazy(() => import('./components/admin/AdminApp'));

// Single-page app: "/" is the public page, "/admin" is the editor (with an in-process live preview).
export default function App() {
  return (
    <Routes>
      <Route
        path="/admin"
        element={
          <Suspense fallback={null}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="/*" element={<PublicPageLoader />} />
    </Routes>
  );
}
