import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Single-page app. Netlify Dev (port 8888) sits in front and sends /api/* to the
// Netlify Functions; everything else (including HMR) comes from this Vite server (5173).
// Everything under public/ is copied to the site root as-is, so existing URLs keep working
// (/assets/..., /data/default-content.json, the globe textures, etc.).
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    // The pins/story SVGs and inline markup need to survive; keep the default esbuild minifier.
    sourcemap: false,
  },
});
