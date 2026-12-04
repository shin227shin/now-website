# Claude Code on Earth — status site

- **Public page**: `/` shows the community status (members, countries, activities, next sessions, join info).
- **Admin page**: `/admin` (password protected). Every item on the public page can be edited here, with a live preview. **Save & publish** updates the public page right away — no Git commit needed.

The site is a **React + TypeScript single-page app built with Vite**. The backend is unchanged: **Netlify Functions** + **Netlify Blobs**.

## How it works

| Part | Where |
|---|---|
| App entry | `index.html` (Vite entry + static intro overlay), `src/main.tsx`, `src/App.tsx` |
| Shared content logic / types | `src/lib/content.ts` (pure helpers), `src/types/content.ts`, `src/lib/countries.ts`, `src/lib/api.ts` |
| Public page | `src/components/public/*`, `public/assets/style.css` |
| Hero globe and opening intro | `src/lib/vendor/{earth,globe,intro}.js` (reused as-is behind `<Globe>`); the Earth pictures in `public/assets/img/earth/` are made with `tools/globe-texture.html` |
| Admin page | `src/components/admin/*`, `src/components/admin/admin.css` |
| Default content (used until the first save) | `public/data/default-content.json` |
| Login (password → token valid for 12 hours) | `netlify/functions/login.mjs` |
| Read / save content, older versions | `netlify/functions/content.mjs` |
| Slide PDFs / thumbnails | `netlify/functions/slides.mjs` |

Everything under `public/` is copied to the site root as-is, so existing URLs keep working (`/assets/…`, `/data/default-content.json`, the globe textures). The build output goes to `dist/`.

Saved content is kept in **Netlify Blobs** (Netlify's built-in storage). Each save keeps a copy of the previous version (last 10), which you can load again from **History** in the admin page.

Session times are entered in **JST**. The page works out the other time zones (CET / CEST switches by itself in March and October). Sessions with "Repeat every … days" move to the next date by themselves; one-time sessions show "Date TBD" once they have passed.

## Deploy on Netlify (first time)

1. Netlify → **Add new site → Import an existing project** → GitHub → `shin227shin/now-website`.
2. Build settings (Netlify fills most of these in from `netlify.toml`):
   - **Base directory**: `now-website`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
3. **Site configuration → Environment variables**, add:
   - `ADMIN_PASSWORD` — the password for `/admin`
   - `ADMIN_SECRET` — a long random text (at least 16 characters) used to sign logins. Changing it logs everyone out.
4. Deploy. Open `https://<your-site>.netlify.app/admin`, log in, edit, and press **Save & publish**.

Netlify Blobs needs no extra setup.

## Run locally

Netlify Dev (port 8888) sits in front and sends `/api/*` to the Functions; everything else (including Vite's hot reload) comes from Vite (5173).

```bash
cd now-website
npm install
# .env (not committed):
#   ADMIN_PASSWORD=...
#   ADMIN_SECRET=...
npx netlify-cli dev     # or: npm i -g netlify-cli && npm run dev
```

Then open http://localhost:8888/ and http://localhost:8888/admin.
Locally the content is saved in a local copy of Netlify Blobs, not the live site.

Other scripts: `npm run build` (production build → `dist/`), `npm run preview` (serve the build), `npm run typecheck` (`tsc --noEmit`).

## Text markup

In text fields: `**bold**`, `*coral text*`, and a new line (Enter) becomes a line break.
In the points of a region's note (Next Up → Region tabs), a line starting with `- ` becomes a bullet point.
