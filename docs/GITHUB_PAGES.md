# GitHub Pages build (free plan)

The Main Portal has **no server code at all**: no route handlers, no cookies, no `next/headers`. The dev build and the
Pages build are the same app. Everything, the data included, runs in the browser.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3600, no base path: `http://localhost:3600/ar/` |
| `npm run build:pages` | Static export in `./out` with the Pages base path `/nabdi-new-portal-nextjs` (or `NEXT_PUBLIC_BASE_PATH`) |
| `npm run serve:pages` | Previews `./out` the way GitHub Pages serves it, on port 3601 (or `PORT=…`): `http://localhost:3601/nabdi-new-portal-nextjs/ar/` |
| `npm run build` | The same export with no base path (CI passes the base path itself) |
| `.github/workflows/pages.yml` | Builds and deploys on every push to `main`, or by hand (`workflow_dispatch`) |

Site, once Pages is on: `https://inetwork-me.github.io/nabdi-new-portal-nextjs/` (redirects to `/ar/`).

## One-time setup (repo owner)

1. In the GitHub repo, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. GitHub's free plan only serves Pages from a **public** repo. For a private repo, either make it public or use a paid
   plan.
3. Re-run the latest **Deploy to GitHub Pages** run under **Actions**, or push again. The site goes live when the
   `deploy` job is green.

## How it works

- **Export:** `next.config` sets `output: 'export'`, `trailingSlash: true`, `images.unoptimized`, and takes `basePath`
  and `assetPrefix` from `NEXT_PUBLIC_BASE_PATH`.
- **`scripts/postbuild.mjs`:** Next writes client-navigation payloads as nested folders, but the browser asks for them
  under dot-joined names. The script writes a flat copy of each payload so in-app links stay soft navigations. It also
  writes `.nojekyll`, which stops Pages hiding `_next/`.
- **Detail pages:**
  - Every `[id]` route pre-renders the seeded ids (`src/data/static-ids.js`) plus a `_` placeholder.
  - A record made in the browser has no pre-rendered page, for example a new campaign `CP-0091` or the next settlement
    `ST-1448-29`. A hard load of its URL gets Pages' `404.html`, which comes from `src/app/global-not-found.jsx`.
  - The inline script in that page (`src/lib/id-fallback.js`) opens the `_` page for the route and puts the real URL
    back.
  - Any other unknown URL shows the DS Empty «ما لقينا هالصفحة» in the URL's language.
- **Data:**
  - `src/lib/store/` is a localStorage store (key `nabdi-admin:v1`, `SCHEMA` 10) that starts from the seed in `src/data/`.
  - Changes survive a reload and are kept per browser.
  - `?reset=1`, or «رجّع بيانات التجربة» in a tour, drops the changes and reseeds.
  - A deploy with a new `SCHEMA` starts clean.
  - Tour progress and «خلّ الإيميل محفوظ» are kept through a reset.
- **Demo aids:**
  - The demo clock is Thu 8 Rajab 1448 / 17 Dec 2026, 4:30 pm (`DEMO_TODAY` in `src/lib/dates.js`).
  - Any sign-in code works.
  - `?as=<role>` views the portal as another role (the role switcher). `?as=` clears it.

## Rules for new code (keep the static build working)

- No server code: no Route Handlers, Server Actions, `cookies()`, `headers()`, or Node APIs (`fs`, `Buffer`,
  `process.cwd()`).
- A new `[id]` route needs:
  - `generateStaticParams = () => staticIds('<key>')`, with its key in `ROUTE_IDS`;
  - its pattern in `src/lib/id-fallback.js`.
- A URL Next can't prefix (a raw `<a href>`, `window.open`, an `<img src>` from `public/`, a template download) goes
  through `withBase()` from `@/lib/demo` (`staticHref()` in `@/lib/pdf` for files). `<Link>` and the router need
  nothing.
- Store reads and writes go through the store helpers only (`useStore`, `write`, the domain modules), never
  `localStorage` directly.
- Check with `npm run build:pages && npm run serve:pages`, then `npx playwright test`. The e2e suite runs against the
  Pages preview.
