# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# now-website

Status site for "Claude Code on Earth": a **React + TypeScript SPA built with Vite**, with a **Netlify Functions + Netlify Blobs** backend. The public page `/` and the password-protected editor `/admin` are both rendered from a single content object. See `README.md` for deploy/run details.

## Commands

- `npm run dev` — local development. **Netlify Dev (8888)** sits in front and proxies `/api/*` to the Functions; everything else goes to **Vite (5173, with HMR)**. Needs `netlify-cli` (`npx netlify-cli dev` works without a global install) and a `.env` with `ADMIN_PASSWORD` + `ADMIN_SECRET`. Open `http://localhost:8888`.
- `npm run build` — production build to `dist/` (what Netlify publishes).
- `npm run typecheck` — `tsc --noEmit`. **There is no test suite**; typecheck plus the Netlify deploy preview are the checks.
- `npm run preview` — serve the built `dist/` locally.

Pinned to a **Node 18-compatible stack** on purpose (Vite 5, react-router 6). `npm audit` findings are dev-server/tooling-only and their fixes require Node 20+, so they are deferred.

On Windows, a lingering `vite preview` child process can lock files under `dist/` and break a rebuild; kill the `node .../vite/bin/vite.js preview` process (not just its `npx` wrapper) before rebuilding.

## Architecture

**Content-driven.** Both pages render from one `Content` object. The public page loads `/api/content` (saved content in Netlify Blobs) and falls back to `public/data/default-content.json`. `src/types/content.ts` defines `Content` **deliberately loosely** — it must never be stricter than the server's own validation in `netlify/functions/content.mjs`, or a valid save could fail to type-check.

**Shared render logic.** `src/lib/content.ts` holds pure, DOM-free helpers (the `md()` mini-markup, time-zone math, schedule roll-forward, hero/activity/slide data shaping) used by **both** the public components (`src/components/public/*`) and the admin editor (`src/components/admin/*`). This is the single source of truth, so the live preview and the real page can never diverge.

**Hero globe / opening intro — reused vendored JS, not rewritten.** `src/lib/vendor/{earth,globe,intro}.js` are the original hand-written WebGL modules kept almost verbatim. They are **side-effect modules that attach to `window`** (`window.earth`, `window.heroGlobe`) and bind to DOM by id when evaluated, which drives two non-obvious patterns:
- `<Globe>` renders the exact `#globe`/`#pins` DOM, then dynamically `import()`s `earth.js` then `globe.js` inside a `useEffect` (only after that DOM exists). They are code-split, so `/admin` never loads the WebGL code.
- The intro overlay is **static in `index.html`** (dark from first paint, so no flash); `main.tsx` imports `earth.js` + `intro.js` early when `<html class="intro">`. The public loader fires a `page-rendered` window event once content is on screen — the intro waits for that before starting its flight (see `introSignal.ts`).

**Admin editor.** `src/components/admin/AdminApp.tsx` holds the editable `Content`; edits are **immutable clone-and-mutate** updates (`update(c => …)`), replacing the old string-builder/getPath/setPath. The live preview renders `<PublicPage preview/>` **in-process** (no iframe/postMessage), debounced and CSS-scaled to a device width. `admin.css` is imported inside the lazy admin chunk so the public page never loads it; `public/assets/style.css` stays global (and is therefore also present on `/admin` for the preview — watch for minor crosstalk).

**Backend — do not break these contracts.** Netlify Functions in `netlify/functions/*.mjs` declare their routes via `config.path` and take priority over the SPA fallback. Auth is an HMAC token (`netlify/lib/auth.mjs`, 12 h expiry) stored in `localStorage` as `cce-token` and sent as `Authorization: Bearer`. The fixed API is `GET/PUT /api/content`, `GET /api/history`, `POST /api/login`, `GET/PUT /api/slides/<name>`. The migration must never touch the functions, the token scheme, or the `default-content.json` shape.

**Routing / assets.** Single SPA (`src/App.tsx`): `/admin` → `AdminApp` (lazy), everything else → the public page. Vite copies `public/` to the `dist/` root, so `/assets/…`, `/data/…` and the globe textures keep their URLs; `netlify.toml` adds a `/*` → `/index.html` fallback (function routes and real files take priority over it).

## ⚠️ MUST FOLLOW: Pull Request rule

**NEVER commit or push directly to `main`.** Every change goes through a Pull Request.

1. Run `git switch main` and `git pull` first, so you start from the latest version.
2. Create a branch with a clear name: `git switch -c fix/globe-pin` or `git switch -c feat/past-sessions`.
3. Make the change and commit it on that branch.
4. Push the branch (`git push -u origin <branch>`) and open a Pull Request.
5. Open the Netlify deploy preview in the Pull Request and check that nothing is broken.
6. Merge the Pull Request, delete the branch, then run `git switch main` and `git pull`.

### Rules

- **Do not push to `main`**, even if GitHub allows it. The branch rule is not enforced on this private repository, so this rule is only kept by us.
- **Never use `git push --force`.**
- If you are on `main` when asked to change something, create a branch first.
- Do not merge a Pull Request yourself unless the user says so. Ask the user to merge, or ask first.
- If a push is rejected, run `git pull` and try again. Do not force it.

### Ask the other person first when

- You change `index.html`, `public/assets/style.css`, or the shared `src/lib/content.ts` / public component tree in a big way.
- The other person may be working on the same file.
- The look of the public site changes a lot.

## Admin page content is not in Git

Content edited on `/admin` is saved in Netlify Blobs, not in Git. A branch or Pull Request does not protect it. Use **History** on the admin page to restore an older version. `public/data/default-content.json` is only the starting content before the first save. **A Netlify deploy preview shares the production Blobs**, so don't press *Save* there — test the save path on local `netlify dev` (which uses a local Blobs copy).
