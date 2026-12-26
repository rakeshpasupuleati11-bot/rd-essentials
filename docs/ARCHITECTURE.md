# Architecture — RD Essentials approval prototype

## Scope
This repository is a **client approval prototype**: static HTML5/CSS3, modular JavaScript (ES modules), Vite and GSAP. It is **not** the production architecture. Production follows the approved headless WordPress Multisite + WooCommerce + Next.js App Router/TypeScript architecture in `00_WEBSITE_MASTER_SKILLSET.md` §16.

## Structure
```
public/assets/{images,videos,icons,fonts}/  approved local assets (pending supply)
src/
  main.js             entry: mounts shared shell + router
  components/         reusable shell pieces (site-header, site-footer)
  pages/              route views (currently pending-page only)
  styles/             tokens.css → base.css → components.css (index.css)
  data/               routes.js (route manifest)
                      config.js, index.js (adapter entry), mockAdapter.js, liveAdapter.js
  animations/         GSAP motion modules (empty until approved motion)
  utils/              router.js (History API), dom.js (safe DOM helper)
tests/                smoke.py (Python Playwright foundation)
docs/                 ARCHITECTURE, DESIGN_SYSTEM, PAGE_MAP, PROGRESS
```

## Key decisions
- **Routing:** History API router driven by `src/data/routes.js`. Native `<a href>` links; one delegated click listener; `popstate` supported. Unknown routes render an explicit not-found state and never substitute another page. `vite dev` / `vite preview` provide SPA fallback. A static subpath host would need multi-page HTML or hash routing.
- **Data separation:** UI imports from `src/data/index.js` only. `VITE_DATA_SOURCE=mock` (default) uses `mockAdapter.js`; `live` uses `liveAdapter.js`, which throws until a real approved API contract exists — **no silent fallback**. Mock catalogue is empty with explicit `pending-approval` status; no product facts, prices, stock, fitment or claims are invented.
- **Shared shell:** Temporary header/footer are structural only, labelled pending approved references. Replace with approved homepage header/footer, not a redesign.
- **Pages:** Every route currently renders `src/pages/pending-page.js` until approved design reference + assets + verified data arrive.
- **Money:** `formatMoney()` returns `null` until an approved currency is configured (`CURRENCY` in `config.js`).

## Production path (not this prototype)
Headless WordPress + WooCommerce + Next.js in an approved monorepo (`apps/site-rd`, `packages/ui`, `packages/api-client`, …). Production APIs follow §05–06 and §16 contracts; no browser secrets, no direct DB access.

## Commands
- `npm run dev` — local dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — serve `dist/` locally
- `npm run test:e2e` — Playwright smoke test (requires `npm run build` first)
