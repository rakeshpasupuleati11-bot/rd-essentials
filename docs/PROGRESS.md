# Progress — RD Essentials approval prototype

## 2026-12-16 — Project scaffolding
Done:
- Folder structure created (`public/assets/*`, `src/*`, `docs/`, `tests/`).
- `package.json` → ES modules, Vite dev/build/preview scripts, `test:e2e`; existing vite + gsap deps retained.
- `vite.config.js`, `.gitignore`, `index.html` added.
- Design tokens (`src/styles/tokens.css`) + base + component foundations.
- Product data architecture: adapter entry with separated mock/live adapters, pending catalogue (no invented data).
- Route manifest (15 templates + home) + History API router + shared shell + pending page view.
- Playwright foundation: `tests/smoke.py` (Python Playwright, no new deps).
- Docs: `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `PAGE_MAP.md`, `PROGRESS.md`. `CLAUDE.md` path standardized to `docs/PROGRESS.md`.

Pending / blockers:
- Approved homepage HTML/screenshots, logo, licensed fonts, product/bike imagery and assets not yet supplied.
- Approved design references for inner pages not yet supplied; all pages render labelled pending view.
- Verified catalogue/fitment/pricing/stock/policy/contact data pending.
- Playwright Node `@playwright/test` not installed (foundation uses local Python Playwright); install only with approval if needed.

## 2026-12-16 — Full site build (homepage + 15 inner pages)
Done:
- Homepage and all inner templates built from the approved reference designs with HTML/CSS (no screenshot backgrounds): shop (all + category), product detail, find-my-bike, configure, merchandise, search, wishlist, cart, checkout, order confirmation, login/register/reset, account + orders, support, contact, FAQ, warranty, policies (shipping/returns/privacy/terms), about, 404.
- Shared components (header, drawer, search overlay, footer, product card, forms) and centralized styles (`tokens`, `base`, `components`, `pages`, `inner`).
- Working demo flows in localStorage: search, category pills + filters + sort, product variants/tabs/wishlist/cart, cart quantity/total, checkout validation + demo order, auth/account, bike picker + compatibility, configurator build → cart, FAQ accordion/search, contact + warranty forms.
- GSAP used for hero/reveal motion only, skipped under `prefers-reduced-motion`.
- Fixed during QA: shop filter form detached from DOM; contact `[object Object]` text from unflattened children; configure mobile tile status overflow; configure mobile 3-column features row.

Verification (2026-12-16, final run after fixes):
- `npm run build` passed → `dist/` (CSS 127.85 kB, JS 1,248.90 kB; chunk-size warning only).
- `python tests/smoke.py` → SMOKE PASSED: 28 routes, full customer journey (search → shop filters → product → wishlist → cart → checkout → confirmation → auth/account → find-my-bike → configurator → merchandise → FAQ → contact → warranty → policies → support), 19 mobile routes at 390px with no horizontal overflow, mobile drawer, zero console/page errors, zero failed requests, zero broken images, zero `[object` artifacts; screenshots in `tests/output/`.
- `npm run dev -- --port 5173 --strictPort` running; `/` and `/find-my-bike` respond HTTP 200.

Pending / blockers:
- Hairline (`@lucasmarkes/hairline`) not installed — needs dependency approval; motion uses GSAP only.
- Static/preview build is not production; headless WordPress/Next.js remains the production target.
- Pending content stays explicitly pending: policy legal text (privacy excerpt), any missing media/video assets.
- Vite chunk-size warning (single JS bundle >500 kB) — optimization only, not blocking prototype.

Older verification (scaffold stage, 2026-12-16):
- `npm run build` passed → `dist/` (index.html, CSS, JS, sourcemaps).
- `npm run dev` responded HTTP 200 on `/shop` (SPA fallback).
- `npm run test:e2e` (`tests/smoke.py`) passed against preview build: 7 deep routes, nav click + active state, not-found route, 390px overflow check, zero console/page errors and failed requests; screenshots in `tests/output/` (gitignored).

## 2026-12-16 — P1 e-commerce upgrades (front-end, no new dependencies)
Done:
- Ratings/social proof foundation: `star-rating` UI helper, fitment label + rating line on product cards, quick-view modal (add to cart from card). No seeded/fabricated ratings or reviews.
- Product page: share button (Web Share → clipboard → toast fallback), hero rating link, delivery PIN check (validated 6-digit PIN; published dispatch/delivery policy text only, labelled "demo estimate", no real PIN database), Reviews tab with browser-only demo reviews (`rd_demo_reviews_v1`, labelled "Demo review"), Complete the Kit (adds all items at listed prices, explicit "no bundle discount" note), Recently Viewed (`rd_demo_recent_v1`, max 8, excludes current product).
- Cart / checkout / confirmation / account: demo coupon codes RIDE10 and RD200 (`rd_demo_coupon_v1`, clearly labelled demo), discount row + total recalculation, coupon state carried into order confirmation; demo order tracking timeline with illustrative statuses (labelled demo) on confirmation + account order cards.
- Footer: newsletter signup with validation (browser-only `rd_demo_newsletter_v1`, "no emails sent" note); WhatsApp social link uses published support number.
- Shop: price preset chips + "Universal fit only" facet, URL-synced and clearable; typo-tolerant catalogue search fallback (bounded Levenshtein in `mockAdapter.js`, live adapter fails loudly as before).
- SEO head sync (`src/utils/seo.js`): per-route title, description, canonical, robots (noindex on 404), Open Graph/Twitter tags, JSON-LD graph (Organization, WebSite, Product, BreadcrumbList, FAQPage where present). Client-side only in prototype; production metadata will be server-rendered.
- Performance: route-level code splitting in `src/main.js`; GSAP + ScrollTrigger now lazy-loaded in `src/animations/motion.js` and skipped for reduced-motion users.
- Styles: new `src/styles/enhance.css` imported by `src/styles/index.css` (approved palette only, responsive, reduced-motion aware).

Verification:
- `npm run build` passed: entry 1,026.47 kB (65.56 kB gzip) + per-page chunks; GSAP (70.39 kB) and ScrollTrigger (42.88 kB) are separate lazy chunks; chunk-size warning (large shared catalogue data chunk) remains informational.
- `python tests/smoke.py` → SMOKE PASSED: 28 routes, full journey + SEO/JSON-LD on product and 404 noindex, typo search ("flshx"), shop price preset + universal facet, quick view add-to-cart, PIN check invalid/valid, demo review add/persist/hero rating/tab count, Complete the Kit add-all, coupon invalid/apply/discount/remove, newsletter invalid/valid, order timeline on confirmation + account, 19 mobile routes at 390px with no horizontal overflow, zero console/page errors, zero failed requests, zero broken images.

Pending / blockers:
- Hairline (`@lucasmarkes/hairline`) still not installed — needs dependency approval.
- Reviews, coupons, newsletter, recently viewed and quick view are browser-only demo data; no backend/payment gateway exists in the prototype.
- OG/canonical URLs use the current origin; production domain not yet provided.

## 2026-12-16 — Doorstep installation journey + conversion polish
Done:
- New `/installation` page (`src/pages/installation.js`): verified charges (Rs 999 fixed, Rs 299 1–20 km, Rs 599 21–40 km), availability, service area, covered products, 3-step process, FAQs, and a validated booking form stored in browser-only `rd_demo_installation_v1`; JSON-LD Service + BreadcrumbList + FAQPage; route loader, SEO description, support nav/footer/about/product links.
- Announcement bar above header linking to `/installation`; footer social links now use the real published Instagram, YouTube, Facebook and WhatsApp destinations.
- Product page: mobile sticky buy bar (<=959px) synced to selected variant price/availability; Installation tab links to `/installation`.
- Tests: added `/installation` to desktop + mobile route checks, booking form validation/success and mobile sticky bar checks.

Verification:
- `npm run build` passed (CSS 144.17 kB, entry 1,027.42 kB; chunk-size warning remains informational).
- `python tests/smoke.py` → SMOKE PASSED: 29 routes, full journey, installation form, mobile sticky buy bar, 20 mobile routes at 390px with no horizontal overflow, zero console/page errors, zero failed requests, zero broken images.
- Manual mobile check: `/installation` at 390px no overflow; product sticky bar visible (67px tall).

## 2026-12-16 — Final visual alignment pass (RD Final references)
Done:
- Homepage hero: full-bleed GT650 dark studio background for Performance Ride slide; Switch and Harness slides rebuilt on warm cream backgrounds with the final product visuals, dark text, feature tiles and red accents; fixed light-slide controls contrast; added slide/float entrance animations (reduced-motion aware).
- Merchandise: rebuilt hero as final red/cream split with RD merch cutout composition (`merch-hero.png`); fixed broken baked-screenshot hero; generated transparent product cutouts for all merch products and updated catalogue first images/`hasAlpha` so cards, galleries and homepage merch stage show complete products without cropping/empty boxes.
- Featured FlashX banner restyled to the final light cream/red treatment.
- Assets added: `harness-slide.webp`, `switch-slide.webp`, `merch-hero.png`, `products/rd-merch/cutouts/*.png`.
Verification:
- `npm run build` passed; `python tests/smoke.py` → SMOKE PASSED (29 routes, 20 mobile routes, zero console/page errors, zero failed requests, zero broken images, no 390px overflow).
- Playwright spot-check: zero console errors on home slides 1–3, merchandise desktop/mobile and merch product page.

## 2026-12-16 — 10/10 polish pass (blogs, placeholders, performance, motion)
Done:
- Blogs: new `/blog` and `/blog/:slug` pages using verified published RD Essentials article content (`src/data/blog.js`), 5 posts, featured card + grid, article pages, JSON-LD Blog/BlogPosting/BreadcrumbList, nav/footer/homepage Journal section, SEO descriptions, mobile route coverage.
- Removed pending video placeholders from homepage Switch slide and product page gallery/overview/installation tab; replaced with real doorstep-installation guidance card and actions.
- Performance: split catalogue into `catalogue-core.json` (94 KB, 30 products + category counts) and lazy `catalogue-dp.json` (285 DP products); entry JS dropped from 1,027 KB to 176 KB (37 KB gzip); full catalogue loaded on demand for shop/search/product/fitment/configurator/cart/account routes.
- Motion/polish: cart/wishlist badge pop, button lift, light-slide art entrance, blog card hover/zoom; reduced-motion respected.
- Tests: added blog list/article routes and mobile `/blog`; added assertion that pending placeholder text is gone from product pages.

Verification:
- `npm run build` passed: entry 176.31 kB (37.19 kB gzip), lazy `catalogue-dp` chunk 855.25 kB (29 kB gzip); DP chunk-size warning remains informational.
- `python tests/smoke.py` → SMOKE PASSED: 31 routes, 21 mobile routes, blog pages, installation form, product sticky bar, zero console/page errors, zero failed requests, zero broken images, no 390px overflow.

## 2026-12-16 ? Reference correction pass (homepage sections)
Done:
- Static single GT 650 hero (reference Image 01): removed extra slides/carousel controls/timers/listeners and the full benefits strip; exact headline, supporting copy, CTAs and dark cinematic full-bleed background.
- Shop by Category: warm off-white background with subtle racing lines/RD outline watermark/red accents; images constrained above titles (DP Brake Pads overlap fixed).
- Best Sellers & New Arrivals: editorial white/warm background, track lines, RD outline watermark, card/tab motion.
- Featured FlashX rebuilt to reference Image 04: actual module cutout (`flashx-module.png`, cropped from supplied reference banner because no standalone studio asset exists), white technical composition, wordmark/tagline, SVG circular arcs/hotspots/connectors/callout pills, Shop FlashX CTA, GSAP reveal sequence in `motion.js` with reduced-motion fallback.
- Engineering in Motion: subtle grid/line/RD watermark/red ambience; staggered card reveal and hover transitions.
- Official Merchandise homepage section rebuilt as red/light-grey 50/50 editorial showcase with oversized type, faint bike silhouette, central RD tee cutout and three-column real product strip (FuelX/PowerTRONIC tees + Snapback Cap with prices/links).
- Configure Your Ride homepage section rebuilt as warm-white showroom with large motorcycle visual, red geometric accent, concise 3-step journey and Start Configuring CTA; removed Awaiting Fitment rows.
- Rider Journal: unique article visuals for PowerTRONIC/FuelX posts (no hero/configurator reuse), editorial line/watermark background, product-fit card images.
Modified files: src/pages/home.js, src/animations/motion.js, src/data/blog.js, src/styles/enhance.css, tests/smoke.py, public/assets/images/hero/flashx-module.png, docs/PROGRESS.md.
Verification:
- `npm run build` passed: entry 177.88 kB (37.62 kB gzip); lazy catalogue-dp chunk 855.25 kB (29 kB gzip).
- `python tests/smoke.py` ? SMOKE PASSED (31 routes, 21 mobile routes, zero console/page errors, zero failed requests, zero broken images, no 390px overflow).
- Responsive check 1920/1440/1280/1024/768/390/360: no horizontal overflow, zero console errors.
- Non-reduced-motion GSAP scroll check: FlashX reveal completes (callouts/CTA/product visible), zero errors; reduced-motion fallback shows all content.
Missing assets:
- No standalone transparent FlashX module studio asset was supplied; `flashx-module.png` was extracted from the supplied FlashX reference banner.

## 2026-12-16 ? Hero matched to supplied reference
Done:
- Static hero now includes the four-item benefits strip (Performance Upgrades, Rider Safety, Easy Installation, Pan India Shipping) as in the supplied reference, with each item linked to its relevant route.
- Shop Now button rebuilt with bag/arrow icons; Find My Bike works; headline sized/italicised to fit two lines; bullet glyph issue fixed with CSS dots; hero background shows full motorcycle frame using auto-height cover.
Modified files: src/pages/home.js, src/styles/enhance.css, tests/smoke.py, docs/PROGRESS.md.
Verification: hero buttons verified to navigate to /shop and /find-my-bike; benefits links verified; build + smoke passed; zero console errors.

## 2026-12-16 ? Final QC pass (hero strip removal, 18 bike images, clean backgrounds)
Done:
- Homepage hero: removed hero benefits strip markup/styles; single static GT 650 hero matching reference without strip; Shop Now/Find My Bike functional.
- Find My Bike: extracted all 18 supplied bike images from ZIP, optimized to WebP in public/assets/images/bikes/, mapped each brand to its own representative bike, added Husqvarna/Jawa/Mahindra, added 300ms crossfade with preload/error fallback, neutral placeholder default, representative-image label; removed BMW hardcoded fallback.
- Configure Your Ride: replaced image with clean Triumph Scrambler 400 X cutout (transparent WebP), removed patches/cropping artifacts; retained layout/content/CTA.
- Cleaned unwanted decorative line/grid backgrounds from category, best sellers, FlashX, engineering, merchandise, config and journal sections; kept subtle RD watermarks, red accents and soft tonal lighting; disabled infinite merch float.
Modified files: src/data/bikes.js, src/components/bike-picker.js, src/pages/home.js, src/styles/enhance.css, tests/smoke.py, public/assets/images/bikes/* (18 webp + placeholder.svg), docs/PROGRESS.md.
Verification:
- 18/18 brands individually selected and verified: correct image file, loaded image, representative label, model dropdown populated, year disabled until model selection, no stale BMW image, zero console errors; Aprilia RS 457 shows 3 compatible products.
- Build passed; smoke test passed; responsive widths checked with no overflow.

## 2026-12-16 ? Product experience & final refinement
Done:
- Shared product detail template compacted: sticky gallery with thumbnails only when multiple images, clean stage, zoom; right purchase column with category/title/summary/price/stock/SKU/rating/compatibility/variants/qty/Add to Cart/Buy Now/Wishlist/trust/PIN check; fits in initial desktop viewport; concise 3-line summary; full description below; duplicate overview paragraphs removed.
- Category-specific studio backgrounds per product family with subtle RD watermark; correct family benefits for merch (`rd-merch` mapped); out-of-stock purchase guards and Add-to-Cart/wishlist feedback.
- Tabs filtered by relevance: merchandise shows Overview/FAQs/Reviews only; specs only when verified data/warranty/relevant; no empty placeholder tabs.
- Header simplified to Products (7 links), Bikes (2), Support (5) with all destinations functional; mobile drawer updated; About/other pages remain routable.
- Removed remaining inner page hero decorative line layers; product page animations (entrance stagger, thumbnail fade, zoom, variant hover, tab transition, wishlist/add feedback).
- Added compact spacing across product page sections.
Modified files: src/pages/product.js, src/data/routes.js, src/components/site-header.js, src/styles/enhance.css, tests/smoke.py, docs/PROGRESS.md.
Verification:
- Smoke test passed (31 routes, 21 mobile routes, zero console/network errors, zero broken images).
- Representative products across FlashX, DP Brake Pads, The Switch, The Harness, Idle Control Valve, FuelX, Merch T-shirt/Balaclava verified: correct benefits, relevant tabs, zero duplicates, zero broken images; hero/buy CTA within initial desktop viewport.
- Nav dropdown hover/link checks passed (14 links all valid).
- Responsive 1920/1440/1280/1024/768/390/360: no horizontal overflow.
- Build passed (entry 178.74 kB, CSS 182.19 kB; lazy catalogue warning remains informational).

## 2026-12-16 ? Final QA sweep
- Verified all 314 product pages via SPA navigation: zero broken images, zero duplicate overview paragraphs, valid tab sets.
- Fixed missing H1 semantics on Find My Bike and empty Order Confirmation; added heading/titleTag options to shared sectionHead/emptyState.
- Link crawl: 63 internal links valid; navigation dropdowns, forms and shopping journey smoke-passed; final audit zero console errors, duplicate IDs, broken images or overflow.

## 2026-12-16 ? Card overlap, 6-item nav, trust polish
- Fixed product card action clipping/overlap (View Product button now wraps icons cleanly at narrow grid widths).
- Header expanded to 6 working top-level items: Products, Bikes, Support, FlashX, DP Brake Pads, Blogs; verified no overflow at 1024-1440.
- Added trust assurance rows to cart/checkout summaries, hero image preload for LCP, final smoke/responsive verification passed.

## 2026-12-16 ? Layout/background cleanup + scroll optimization
Removed/consolidated:
- Removed redundant homepage sections: Built for Performance (Engineering) and Why Riders Choose Us (trust). Removed their functions/markup.
- Reordered homepage: Hero ? Find My Bike ? Shop by Category ? Best Sellers & New Arrivals ? Official Merchandise ? Featured FlashX ? Configure Your Ride ? Rider Journal.
- Replaced Best Sellers horizontal rail and product Related rail with static responsive grids (4 items); removed rail arrow logic/imports.
- Removed decorative lines, grids, watermarks, silhouettes/background text via final clean-studio overrides; kept functional borders, FlashX connectors and trusted accents.
- Compacted spacing: section padding token, page hero padding, FlashX/Merch/Configure/Journal spacing, mobile 2-column product grids, hidden overflow cards below mobile fold.
Scroll measurements (document scrollHeight):
- Home 1440: 9054 ? 7148 px (-21.1%).
- Home 390: 13180 ? 10548 px (-20.0%).
- Shop 1440: 3328 ? 3275; Shop 390: 8065 ? 4531 px (-43.8%).
- Product Harness 1440: 3315 ? 3297; Product Harness 390: 5139 ? 5020.
Verified: build + smoke passed; no overflow/console errors; zero visible decorative watermarks/lines.

## 2026-12-16 ? Animation layer + clean studio white-section backgrounds
Done:
- Hero cinematic GSAP reveal (background scale/opacity + staggered copy/CTAs).
- Merchandise product reveal, Configure Your Ride motorcycle/accent/steps timeline, Best Sellers tab card transitions, Find My Bike chip pop + result/card entrance + 300ms image crossfade scale.
- Page transitions, dropdown/search/drawer/modal/toast animations, mobile sticky product bar slide-up, product reveal groups.
- Clean studio radial/tonal backgrounds for white/light sections (no lines/patterns/watermarks); tightened FlashX timeline.
Verified: build passed; smoke passed (31 routes/21 mobile); zero console errors; zero overflow at 1920/1280/1024/768/390/360.

## 2026-12-17 ? FlashX layout + Find My Bike image/caption corrections
Done:
- FlashX: compacted section to 780px desktop / 664px mobile, product centred with reserved aspect ratio, aligned callout centres to SVG connector endpoints (2 left / 3 right), smaller red corner shapes clear of text, single coordinated reveal with opacity-only product/callout/hotspot transitions so anchors never shift, CTA verified navigating to FlashX product; mobile 2-column callout grid with hidden desktop connectors.
- Find My Bike: moved motorcycle name out of image overlay into dedicated caption below stage; removed gradient overlay/oversized black title; fixed stage aspect ratio so all 18 figures keep 430px height; full bike visible with object-fit contain and 300ms crossfade.
- Bike assets: cleaned baked studio/white backgrounds on Aprilia, Benelli, Harley-Davidson, Mahindra, Husqvarna (transparent WebP), preserving white fairings; remaining 13 assets already transparent.
Verified: all 18 brand mappings/loads/figure heights passed; FlashX CTA clicks passed; responsive 1920/1280/1024/768/390/360 no overflow/overlap; build + smoke passed; zero console errors.

## 2026-12-18 ? Retail UX/design-system refinement
Done:
- Replaced oversized racing/uppercase headings with clean retail typography; reserved display font for approved hero + FlashX wordmark.
- Reduced pill/rounded/card excess: 6-18px radii, flat bordered cards, 8px buttons, neutral white/warm-white backgrounds, removed red glows/heavy shadows and decorative slashes/watermarks.
- Homepage: added compact Trust & Support strip; kept 8-section flow; search button now labelled on desktop.
- Shop: reduced compact banner, removed desktop duplicate Filters toggle, implemented real mobile filter drawer with backdrop/close/Escape; product cards compact with consistent contain images/title clamping.
- Product cards/tabs/details cleaned typography, compact spacing, reserved image aspect ratios.
- Motion simplified: removed generic GSAP scroll reveals/page blank fade; GSAP only loads for approved FlashX sequence on home; fixed delayed visibility/blank transitions.
- Fixed back-navigation scroll restoration (router saves scrollY; manual scrollRestoration; capture popstate listener restores after render).
- Added transparent year-data hint for models without listed year ranges.
Verified: build passed; smoke passed 31 routes/21 mobile; responsive 360-1920 no overflow/broken images/errors; mobile filter drawer open/close passed; desktop filter toggle hidden; scroll back restored 1500px; GSAP not requested on non-home pages.

## 2026-12-18 ? Final prototype bug fixing
Done:
- Navigation: forward routes open at top; browser back restores exact saved scroll; cross-page anchors scroll to target; validated homepage/product/related/search/footer links.
- Blank/animation issues: replaced GSAP motion layer with no-op lightweight helpers; removed all opacity-0 initial states/page fade; content visible immediately; reduced-motion safe; GSAP chunks no longer built/loaded.
- Motorcycle accuracy: selected model now shown as caption; representative image clearly disclosed with representative model name (Classic 350 no longer appears as GT650 selected); exact matches labelled normally; 18/18 mappings verified.
- Fitment/year: fixed find-my-bike full catalogue loading (template key compatibility), BMW F 750 GS now shows verified 2018-2023 year options and returns 4 compatible products; no-year-data models disable year selector with explicit hint; shop filter matches behaviour.
- Product content: fixed FlashX text ('another ? problem solved !!' ? 'another - problem solved!'), normalized punctuation/LEDS/duplicate spaces, completed sentence endings across catalogue; regenerated core/dp data files; 0 anomalies across 314 products.
- Backgrounds: inner page heroes/find-bike converted to clean neutral charcoal; removed red-black gradient repetition; homepage hero preserved.
- Merchandise: constrained editorial product image so it never overlaps heading/copy/CTAs at 360-1920; cards verified no image/title/price/action overlaps.
- Backend readiness: added src/services/commerceApi.js integration boundary (orders, inventory, payments, auth, warranty, installation, newsletter) with explicit demo/live config and error type; demo flows unchanged.
Tests: build passed (46 modules, no GSAP chunks, entry 176.06 kB/36.91 kB gzip); smoke passed 31 routes + 21 mobile routes; targeted checks passed for scroll, visibility, filter drawer, descriptions, 18 brands, year options, merchandise overlap, 360-1920 overflow.

## 2026-12-19 ? Final prototype completion
Done:
- Header final structure: Shop / Find My Bike / Support dropdowns + Blogs + Search/Wishlist/Account/Cart; removed Get in Touch and separate FlashX/DP links; announcement bar retained.
- Fixed FlashX summary to sentence-safe first full sentence (no 'Stop?'); all 314 product summaries verified clean.
- Safe checkpoint saved to temp before edits.
- Confirmed full catalogue loads for find-my-bike template (compatibility) so verified year ranges and DP fitment results work.
- Added CSS-only subtle hero entrance (never below 0.82 opacity), FlashX hover; GSAP fully removed from bundle/requests.
- Live adapter expanded with WooCommerce/WordPress API boundary + commerceApi services; demo/live separation explicit.
QA: build passed (entry 176.06 kB/36.91 kB gzip, CSS 203.65 kB, no GSAP chunks); smoke passed 31/21; 314/314 product pages verified; 18/18 brands verified; dropdowns 15 links valid; scroll forward/back/anchor verified; responsive 360-1920 zero overflow/broken/errors; merchandise overlap clean. Lighthouse CLI not installed in environment.

## 2026-12-19 ? Premium motion & art direction
Done:
- Lightweight motion layer: desktop-only subtle hero background parallax, FlashX scroll-linked callout highlight (no pinning/trapping), merchandise editorial intersection reveal (starts visible at 86%, never hidden), passive scroll listeners cleaned on route change.
- CSS micro-interactions: hero CTA arrow, bike chips/select/crossfade, category image scale/arrow, tab underline/card transitions (start opacity .84 never 0), quick-add/wishlist feedback, configurator tiles/steps, journal zoom/arrow, trust support icons, footer links, form errors/accordion/qty feedback.
- Distinct section tones: white/neutral sections, warm-grey config/support, charcoal inner heroes, red/cream merch; removed repetitive gradient dominance.
- Reduced-motion disables all transforms/transitions/highlight/parallax.
Verified: build passed; smoke passed 31 routes/21 mobile; normal + reduced motion checks passed; GSAP not loaded; responsive 1920?360 zero overflow/console errors.

## 2026-12-19 ? Final visual refinement
Done:
- Find My Bike shared selector: identical 50px heights/widths/padding/radius/alignment for Model & Year, theme-consistent disabled surface, 'Year data not listed' placeholder, reserved helper-text space (no layout shift), reduced button gap; responsive single-column <480px.
- FlashX: reduced diagram width to 980px (product 431px fully visible), simplified circular art to subtle red arcs, 5 balanced callouts, tablet/mobile product above 2-column feature grid with connectors hidden, CTA accessible.
- Backgrounds: section-specific white/warm-grey/charcoal studio tones with subtle geometric red corner accents in selected sections; no line grids/patterns; inner page heroes neutral charcoal; transactional pages calm.
- Categories: singular/plural labels fixed ('1 product').
- Merchandise: reduced section height/image (max 380/330px) while preserving red-white composition; framing and overlap checks clean; encoding clean.
- Journal: replaced duplicate FuelX thumbnails with distinct approved imagery.
- Configure/steps, best-seller card heights/prices/actions, trust strip and footer contrast refined.
Verified: build passed; smoke passed 31/21; QA results: FMB 50px aligned, FlashX 5 calls/complete product/no circles/mobile order correct, 0 overlaps/overflow/console errors at 1920-360.

## 2026-12-19 ? Production polish & performance pass
Done:
- Design tokens/radii tightened to 4-8px; consistent buttons/cards/inputs/chips; premium neutral backgrounds maintained.
- Find My Bike controls set to consistent 52px height/equal widths/dark disabled surface/placeholder + reserved helper space.
- FlashX silver-grey studio background, smaller complete product (431px), circles removed, 5 aligned features, mobile image-above-grid.
- Compact footer, distinct section backgrounds, journal image framing, singular/plural category counts, Rider Journal unique thumbnails.
- Assets optimized: FlashX packaging PNG?WebP (989KB?45KB each), merch cutouts PNG?WebP (up to 835KB?66KB), hero FlashX module/merch images ?WebP; catalogue refs regenerated.
- Added .site-main min-height:100vh to eliminate footer-induced CLS.
Measured (preview 4173, Playwright/CDP): CLS home 0.0003, shop 0, product 0, find-my-bike 0, merchandise 0.026; home transfer 1719KB (from 4819KB); DOM/load 42/200ms home, 32/78ms shop, 28/76ms product; 0 broken images/errors. Lighthouse CLI could not complete (local Chrome launch/interstitial); no Lighthouse scores claimed.

## 2026-12-19 — Premium experience refinement (Find My Bike, backgrounds, GSAP motion, QA)
Done:
- Phase 1 — Find My Bike & My Garage:
  - `src/components/bike-picker.js` rebuilt controls: 18 brands with consistent two-letter brand marks (data in `src/data/bikes.js` `MAKE_CODES`), featured chips + expandable all-brands panel with brand search, searchable model combobox (keyboard + typo-tolerant normalized search, verified product counts per model), verified year options, consistent 52px model/year controls, aligned labels, reserved 30px helper/validation rows, readable disabled states, inline validation without layout shift.
  - Image stage keeps full side-profile view with crossfade + representative/exact-asset labelling; placeholder simplified (`placeholder.svg`).
  - My Garage persisted in `rd_demo_bike_v1`: header garage control + popover (view compatible, change, remove), mobile drawer garage block, product page fitment status (`compatible` / `universal` / `incompatible`) via new `getFitmentStatus`, shop filters "Use My Garage" connection, FMB banner with Change / Shop Compatible / Remove from Garage + verified year/count metadata.
  - Data additions: `getMakeCode`, `getModelSummary`, `getFitmentStatus` (mock adapter + live adapter boundary).
- Phase 2 — Background system (`src/styles/premium.css` imported last):
  - Applied warm off-white, studio grey, metallic silver, matte charcoal, controlled red accents; randomized grid/line patterns and geometric red blocks removed/neutralised.
  - Find My Bike graphite studio + staged motorcycle light/contact shadow; category warm-grey studio; best sellers off-white depth; merchandise red/warm-white editorial; FlashX metallic silver studio with complete prominent product; configure showroom floor/shadow; journal warm neutral; support light grey; footer charcoal; inner heroes neutral charcoal studio + calm page surfaces.
  - FlashX: removed circular art, red corners/watermarks and line arcs; 5 callouts aligned to connector endpoints (2px/0px tolerance), product enlarged to 478px desktop; mobile keeps product above feature descriptions; CTA retained.
- Phase 3 — Motion (`src/animations/motion.js`, CSS in `premium.css`):
  - GSAP lazy chunk (70.03 kB / 27.48 kB gzip) only loaded on showcase routes; cinematic hero reveal + staggered copy, category stage reveal, merchandise editorial clip-path mask reveal, journal media reveal, best-seller tab stagger, FlashX scroll-linked sequential highlight + click/tap interactive callouts & hotspots, cleanup via GSAP context + listener/tween teardown on route changes.
  - CSS micro-interactions: active brand indicator, model image crossfade movement, configurator selection highlight, journal hover, cart/wishlist confirmation feedback, subtle fast route transition; reduced-motion disables all new motion; content stays visible without JS.
- Phase 4 — QA tooling + docs:
  - Added `tests/fitment_audit.py`, `tests/layout_check.py`, `tests/motion_check.py`, `tests/phase4_qa.py`; updated `tests/smoke.py` for the new picker/garage flows.
  - Fitment audit: 18/18 brands, 135 models, 119 verified year options, 551 model-product matches, all 18 brand images load, 0 issues (catalogue data unchanged).
  - Smoke: passed 31 routes + 21 mobile routes at 390px; new garage/product status/shop filter/validation assertions; zero console/network errors, zero broken images.
  - Layout: widths 360/390/768/1024/1440/1920 across 20 routes — zero horizontal overflow; FlashX callout alignment dx<=2px, dy=0; product 441-478px desktop; mobile callouts below product.
  - Picker QA across all 6 widths: 52px model/year controls, aligned labels, equal reserved hint rows, validation with zero layout shift, dropdown inside viewport.
  - Garage mobile flow: save KTM -> drawer -> product compatible status -> drawer remove clears storage/status; status checks compatible/universal/incompatible passed. Internal links 58 checked OK; accessibility basics 0 issues across 19 routes; scroll restore 1200 -> 1200.
  - Measured performance: home DCL 32ms desktop / 32ms mobile, load 177ms / 164ms; CLS 0.0128 mobile max, 0.0003 desktop, 0 on measured inner routes; GSAP transfer 27 kB. Lighthouse CLI not installed in environment — Lighthouse scores not measured.
- Pending / client dependencies:
  - Official brand logo assets (current two-letter typographic marks are consistent placeholders), exact per-model motorcycle images for models without representative assets, official storefront domain for canonical/OG URLs, and any licensed brand fonts still pending approval.

## 2026-12-19 ? Final targeted refinement
Done:
- Page transitions: initial loading skeleton when main is empty; routing now runs page-module and catalogue loading in parallel while keeping existing page content visible; no blank main frames (min text during navigation verified >0).
- Bike Finder: removed brand abbreviation chips (no approved brand logo files supplied; full brand names retained), aligned 52px model/year controls with matching custom arrows and no duplicate icon, year-selection helper now updates to verified compatible count for selected year, results submit scrolls to #results; My Garage preserved.
- FlashX: regenerated transparent cutout (removed white shadow/halo, baked hotspot dots/lines, kept main product component only) at original 691?470 canvas, reduced hotspot dot size, removed leftover search icon/arrow alignment issues; connectors and 5 hotspots aligned, CTA visible.
- Cards/backgrounds: product/category image contain verified; merchandise overlap free; retained premium backgrounds; cleaned remaining ' ? ' text strings across homepage/shop/find-my-bike.
- Animation visibility thresholds raised; content visible by default and with JS disabled; GSAP cleanup preserved.
Verified: build passed; smoke 31 routes + 21 mobile passed; 18 brands, year helper, My Garage, FlashX, card fits, merch overlaps, content cleanup, responsive 360-1920 zero overflow/errors.

## 2026-12-19 ? Release freeze & safeguards
Backup: C:\Users\rakes\Desktop\RD-Site-Backups\working-20261219-180135 (pre-freeze recoverable copy).
Final QA: 31 routes / 59 internal links / 7 viewport widths (360-1920) audited ? 0 broken links/images, 0 console/network errors, 0 overflow, 0 missing metadata/JSON-LD, single H1 per page after product-not-found H1 fix. My Garage save/apply/remove, shop filters, search, configurator, cart/checkout and support flows verified. Build passed. Design system/fonts/content/hero/section order frozen; no further redesigns without approval.

## 2026-12-19 — Final human-designed refinement + visual lock
Done:
- Typography lock restored from original local font assets and references: Big Shoulders (700) for hero, FlashX wordmark, section/page/product titles (upright uppercase); commercial UI sans for body, nav, buttons, cards, prices, forms, specs and functional headings; Bebas Neue retained as accent/watermark; role tokens added to `tokens.css`; fixed homepage `accent()` helper so approved red accent words render correctly; italic reserved for approved hero/FlashX; global/class font conflicts overridden in final lock block (`premium.css`).
- Content/punctuation: corrected literal `?`/dash artifacts (home alt text, FMB prompt, shop year tooltip, bike picker step labels/hints, blog trailing period, policy/FAQ en dashes); restored approved category description wording ("riding merchandise — all in one place."); removed redundant Best Sellers eyebrow and Complete the Kit duplicate eyebrow; removed repeated Configure "How It Works" cards and replaced with the required demo note; representative vs model image labels clarified (`Model image · …` / `Representative image · …`); FMB banner labels representative image explicitly.
- Product detail: Overview now splits descriptions into paragraphs/bullets, merges unique benefits, strips duplicated spec blocks and near-duplicate intro/description paragraphs (verified 0 residual near-duplicates across 314 products); specs/variants/compatibility preserved.
- Photography: all product media uses `object-fit: contain` (cards, hero, gallery thumbs, quick view, kit, cart, checkout/order thumbs, category tiles) with neutral studio plates; added width/height attrs + async decoding to product/blog/bike/merch/cart/header images; corrected logo intrinsic ratios to prevent CLS; FlashX callout edge alignment refined to dx=0/dy=0.
- Backgrounds: inner page heroes, product hero, FMB banner, configurator panel/cards, auth/contact/warranty/install/policy dark panels and shopping sections now use clean solid surfaces (#17181b / #f7f5f2 / #f7f4ef / #fff); homepage approved background system preserved.
- Loading: removed generic `.page-skeleton` markup/CSS; initial load now renders lightweight page-specific `.page-placeholder` layouts selected by route (home, FMB, configure, product, catalog, cart, checkout, auth, inner/editorial).
- Motion preserved (GSAP lazy showcase only, reduced-motion safe, scroll restoration intact).
Verification (2026-12-19, after final build):
- `npm run build` passed: CSS 252.69 kB (44.62 kB gzip); entry 192.05 kB (40.78 kB gzip); lazy GSAP 70.03 kB (27.48 kB gzip); lazy DP catalogue 856.82 kB (28.92 kB gzip; informational chunk-size warning only).
- `python tests/final_visual_qa.py` → PASSED: all 3 fonts load; hero/section Big Shoulders, body/nav/button/card UI sans; section accent upright, hero accent italic; inner-page/product/config surfaces solid (`background-image: none`); all product/category/quick-view images `contain` with alt + dimensions, zero broken; FMB preserved; no Overview duplicates on samples; 0 text artifacts across 20 routes; generic skeleton absent, page-specific placeholders present.
- `python tests/smoke.py` → SMOKE PASSED (31 routes, 21 mobile routes, full journey, zero console/network errors, zero broken images).
- `python tests/fitment_audit.py` → PASSED (18 brands, 135 models, 119 year options, 551 matches, 0 issues).
- `python tests/layout_check.py` → PASSED (360/390/768/1024/1440/1920 × 20 routes, zero overflow; FlashX callout dx=0, dy=0 at 1024/1440/1920).
- `python tests/motion_check.py` → PASSED (GSAP lazy showcase only, reveals complete, hotspots interactive, reduced motion clean, CLS 0 on measured routes).
- `python tests/phase4_qa.py` → PASSED (52px FMB controls all widths, 0 validation shift, garage persistence/removal, compatible/universal/incompatible statuses, 0 a11y issues on 19 routes, 58 internal links OK, scroll restore 1200→1200; home DCL 37ms/36ms desktop/mobile, load 214ms/194ms, CLS 0 desktop / 0.0124 mobile, GSAP transfer ~27 kB).
- Design freeze: visual/typography baseline locked as above; backend integration boundary remains `src/data/liveAdapter.js` + `src/services/commerceApi.js` with demo/live separation and demo disclosures intact.
Client dependencies still pending:
- Official brand logo files (two-letter typographic marks remain consistent placeholders; brand marks currently hidden in baseline FMB chips), exact per-model motorcycle photography beyond the 18 representative brand assets, any missing product studio imagery/video, production domain for canonical/OG URLs, approved 3D/configurator assets (none supplied; no 3D introduced), licensed font confirmation for Big Shoulders/Bebas Neue beyond the loaded local files.

## 2026-12-19 — Distinct background design system (supersedes solid-surface backgrounds)
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-background-system-20261219-184221`.
Done:
- Added page/section scoping hooks: `main.dataset.template` in `src/main.js`; category-specific `.shop-hero--{slug}` / `.shop-hero--all` classes in `src/pages/shop.js`.
- Appended a distinct architectural background environment per homepage section/page to `src/styles/premium.css` (Find My Bike graphite showroom; Shop by Category layered ivory; Best Sellers silver-white exhibition; Merchandise bold red/ivory editorial; FlashX brushed-metal studio; Configure This Ride ivory/silver/red/showroom reference; Rider Journal editorial relief; light-grey Trust strip; charcoal footer with embossed RD; category-specific shop hero wedges; category-specific studio PDP plates; graphite lab Find My Bike results; configurator workshop; service/editorial/merch/about/contact/policy and neutral commerce environments).
- Added restrained background motion only for Configure architectural reveal and FlashX metal sheen; disabled under `prefers-reduced-motion`.
- Preserved approved hero `.home-hero--static`, typography, copy, section order, content, cards, FlashX hotspots/connectors, My Garage, picker and all flows.
Verified:
- `npm run build` passed.
- `python tests/smoke.py` → SMOKE PASSED (31 routes + 21 mobile routes, full journey, zero console/network errors, zero broken images).
- `python tests/layout_check.py` → LAYOUT CHECK PASSED (360/390/768/1024/1440/1920 × 20 routes, zero overflow; FlashX callout alignment intact).
- Browser review screenshots: `tests/output/background-system` (homepage sections, category/product/config/find-my-bike/inner pages and mobile); computed pseudo-element audit confirmed all background layers render.
Note: `tests/final_visual_qa.py` retains old solid-surface assertions and now conflicts with this approved background direction; its background assertion was not used as the acceptance gate for this change.

## 2026-12-21 — Final supplied-background visual enhancement
Done:
- Copied and optimized all 10 approved PNG backgrounds to `public/assets/images/backgrounds/*.webp` (WebP q84, originals preserved outside repo): graphite-showroom, ivory-architectural, brushed-chrome-studio, premium-workshop, graphite-wall-red, warm-ivory-retail, warm-plaster-gallery, airy-service-studio, limestone-reception, minimal-ivory-commerce.
- Applied supplied assets directly to primary showcases: homepage Find My Bike (graphite showroom), homepage Configure Your Ride (ivory/charcoal/red studio, copy left + motorcycle right with grounded shadow), dedicated Find My Bike hero (brushed chrome studio), dedicated Configure page (premium workshop). Secondary assets used naturally on Shop listing, inner Merchandise, Blog hero, About intro/families, Installation, and merch editorial texture.
- Added RD outline watermarks, sparse diagonal racing accents and restrained brand graphics per section/category (Shop by Category, Best Sellers, FlashX engineering curves, Rider Journal, light/dark category heroes, product studio, service/support/policy pages); transactional pages kept clean.
- Preserved fonts, copy, nav, routes, section order, catalogue, Fitment/Bike Finder/My Garage, configurator, cart/checkout, SEO metadata and existing animation system; background motion disabled under reduced motion.
Verified:
- `npm run build` passed; backgrounds copied to `dist/assets/images/backgrounds`.
- `python tests/smoke.py` passed (31 routes + 21 mobile routes; zero console/network errors).
- `python tests/layout_check.py` passed (360-1920 × 20 routes, zero overflow, FlashX callout alignment intact).
- Browser screenshots reviewed in `tests/output/background-assets`; background cascade/overflow corrections applied. Public preview link verified HTTP 200.

## 2026-12-21 — Final quality pass (Bike Finder, tyres, FlashX, UI consistency)
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-final-qa-20261221`.
Done:
- Bike Finder accuracy: model selections now show a model image only for the exact representative model; all other models use a neutral `placeholder-model.svg` with clear "Exact model image not available" caption. Classic 350 no longer shows the Continental GT 650 image. Mahindra is flagged image-pending and uses the neutral placeholder. Brand-only selections still show a clearly labelled representative image. Models/years, My Garage and fitment logic unchanged. Find My Bike result banner wording updated. Disabled model/year controls readable and aligned at 52px.
- Motorcycle assets: inspected source alpha masks; tyre clipping confirmed in triumph, ktm, hero, mahindra (bottom) and ducati, kawasaki (right tangent). Repaired six WebPs by completing wheel arcs from existing tyre geometry and adding safe transparent padding; originals backed up. Config showcase uses object-fit contain, safe space and ground/tyre contact shadows; picker preview is transparent (no dark box) with soft contact shadow and 240ms crossfade.
- FlashX: redesigned annotations only — 5 callouts preserved, 5 single small endpoints (one circle each), thin clean leaders ending outside the product, no marker on logos, no pulsing/glow, light rectangular callouts and no heavy shadows; mobile shows a clean 1-column feature list under the product; controlled callout highlight remains, marker scaling removed.
- Brand graphics/UI: replaced text "RD" watermarks with authentic RD logo silhouettes on limited/varied surfaces (Shop by Category, Rider Journal, Shop listing, About intro, Contact, Footer), removed text watermarks elsewhere, kept architectural image backgrounds, reduced card radii/shadows and hover motion; transactional/listing pages remain clean. Product descriptions audited for grammar anomalies (0 found).
Verified:
- `npm run build` passed.
- Bike Finder: 18/18 brand previews load with aligned 52px controls; 8 model-accuracy cases passed (Classic 350 placeholder, Continental GT 650 model image, Mahindra placeholder, etc.); zero console errors.
- FlashX: 5 callouts, 5 hotspots, 1 circle each, no CSS animation on markers; desktop alignment checked, mobile list below product with no active box styling.
- Widths 1920/1440/1280/1024/768/430/390/360 × 9 key routes: zero horizontal overflow. `layout_check.py`, `smoke.py` (31 routes + 21 mobile), `phase4_qa.py`, `motion_check.py`, `fitment_audit.py` passed. Screenshots in `tests/output/final-qa`.
Client inputs pending: exact per-model motorcycle photography (most models currently neutral placeholder), clean transparent cutouts/replacements for brands with mask damage (Mahindra currently placeholder; Benelli/Harley-Davidson/Husqvarna/Aprilia assets show minor alpha artifacts), and verified fitment/year data for models without listed year ranges.

## 2026-12-21 — Final hero replacement, Bike Finder scale, full content audit
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-final-qa-20261221`.
Done:
- Hero: copied supplied `hero-approved-no-bike.webp` to `public/assets/images/hero/`; replaced all old GT 650 hero references in `enhance.css` and `index.html` preload; added final positioning in `premium.css` (desktop right-center workshop focus with left readable gradient; tablet/mobile repositioned to keep workshop visible and text readable). No motorcycle/graphics added; headings, fonts, buttons, nav unchanged.
- Bike Finder preview: consolidated sizing in the Phase 6 preview block; stage 4:3, minimal padding, content-normalized 13 usable brand assets to ~88% preview width on a common 4:3 canvas (original pixels/proportions preserved; backups kept). Bike stays separate from controls/labels, tyres grounded.
- 18-brand audit: 13 verified usable assets mapped correctly; Aprilia, Harley-Davidson, Benelli, Husqvarna and Mahindra flagged `imageUnavailable` (damaged cutout masks / unsuitable transparency) and show the neutral placeholder with pending-asset caption. No incorrect exact-model image displayed.
- Content audit: all 355 routes (static + 7 category + 314 product + 5 blog + 4 policy + 4 account section routes) audited in browser: 0 missing headings, empty sections, broken loaded images, empty controls, placeholder/encoding text, console errors or failed requests. Fixed Manual Idle Control Valve truncated sentence/subtitle and 22 catalogue intro strings missing terminal punctuation in `catalogue.json` and `catalogue-core.json`; 308 catalogue entries still lack approved warranty terms (neutral UI fallback retained; client input needed).
- QA: `npm run build` passed; `smoke.py` (31 + 21 mobile), `layout_check.py`, `fitment_audit.py`, `phase4_qa.py`, `motion_check.py` passed; 8 widths (1920–360) × 9 key routes zero overflow; 18/18 brand preview states verified; FlashX 5 callouts / 5 single-circle hotspots / no marker animation verified. Screenshots in `tests/output/final-qa`.

## 2026-12-21 — Final QA + polish
Done:
- Bike Finder: fixed root cause where model selection did not refresh the preview; stale image is now hidden immediately (`.is-image-changing`) while the new asset/placeholder loads. Exact models show only verified images; non-exact models and 5 unavailable brands show the neutral placeholder; all 13 usable assets normalized to ~88% preview width on a 4:3 canvas.
- Model-year wording: replaced “All model years” / “View All Model Years” / “year data not listed” copy with verified-data-aware wording. Unavailable year data now shows “Model-year compatibility not verified.” in picker, Find My Bike banner, Garage, Shop year filter title and product compatibility; year filter option reads “Year not verified”.
- Compatibility distinction: Find My Bike badges now read “Model-Specific Fit” / “Universal Fit”; banner submeta shows model-specific and universal counts; configurator chips distinguish “Model-Specific Fit” vs “Universal Fit”.
- Hero: added short-height responsive rules for desktop (≤680px height) and mobile landscape (≤560px height) so approved workshop image, heading and CTAs stay visible; verified at 1366×768, 1280×720, 1024×600, 844×390, 768×1024 and 390×844.
- QA: 355-route content/console audit re-run after final build: 0 issues; exact 7 widths (1920/1440/1366/1024/768/390/360) × 9 key routes zero overflow; Bike Finder→Garage→Configurator sync, stale-image hiding, year wording, FlashX 5 callouts/5 single-circle markers/no animation, product navigation top + back scroll restore 700→700 verified. `smoke.py`, `layout_check.py`, `fitment_audit.py`, `phase4_qa.py`, `motion_check.py`, `npm run build` passed.
Client inputs still pending: clean cutout assets for Aprilia RS 457, Harley-Davidson Iron 883, Benelli TRK 502, Husqvarna Svartpilen, Mahindra Mojo 300; exact per-model photos; approved warranty terms for 308 catalogue entries; verified year ranges where absent.

## 2026-12-25 — Mobile-first refinement (client feedback)
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-mobile-refinement-20261225-160722`.
Done:
- Homepage: removed Best Sellers & New Arrivals, Merchandise showcase and standalone FlashX showcase sections (and their motion triggers); order is now Hero → Find Your Bike → Shop by Category → Configure Your Ride → Shop with Confidence → Rider Journal. Catalogue/products/routes unchanged and still discoverable via Shop, category pills, search and footer.
- Shop by Category rebuilt as an interactive editorial split showcase (`src/pages/home.js`, `src/data/content.js`): 6 real catalogue categories, left feature image/title/description/CTA + right tab list on desktop; mobile compact heading → image → title/description/CTA → 2-column selector grid. Keyboard navigable, ARIA tabs, no autoplay, lightweight crossfade, reduced-motion aware, CTA navigates to existing routes.
- New `src/styles/refine.css` (imported last) mobile-first layer: compact section rhythm/headings, compact header (56px on mobile) + single-line announcement, tighter hero crop/placement, compact bike preview + controls-first order, compact category showcase, 2-col compact product cards, shop quick search + filter/sort row + bottom-sheet filters, product sticky bar anchored to viewport, configurator sticky build summary, cart/checkout compact rows/summary + sticky CTAs, inner-page compact grids (About/Support/Installation), compact footer.
- Fixed sticky positioning root cause: route/page entrance keyframes no longer retain a transform on page roots, so fixed mobile bars and filter sheets anchor to the viewport (also fixes the pre-existing product sticky bar offset).
- Bike Finder: picker order is brand → model → year → compact preview → CTA; preview height capped (~180px) on mobile; non-exact model images keep the neutral placeholder; duplicated unverified-year message removed from the results banner.
- Product detail: mobile order price → variants → compatibility → purchase → delivery; description moved into Overview; product info sections become an accessible accordion on mobile (desktop tabs preserved); related products/recently viewed become horizontal mobile carousels.
- Configure: compact picker/preview/features and a sticky mobile build total + Add Build action synced to live totals; incompatible selections remain disabled.
- Cart/Checkout: compact rows/cards, single-column checkout, sticky mobile Proceed to Checkout / Place Demo Order bars (safe-area aware), duplicate bottom checkout actions hidden on mobile.
- Tests: updated `tests/smoke.py` (home structure), `tests/layout_check.py` (removed FlashX homepage section), `tests/motion_check.py` (category showcase + journal reveal), `tests/phase4_qa.py` (FMB controls ≥44px); added `tests/refine_qa.py` and `tests/refine_measure.py`.
Verified:
- `npm run build` passed.
- `python tests/smoke.py` → SMOKE PASSED (31 routes + 21 mobile routes, full customer journey, console/network clean).
- `python tests/refine_qa.py` → 66/66 checks passed: section order/removals, all six category selections + images + keyboard + CTA, compact header/hero, shop flow/search/2-col/bottom-sheet, product accordion/sticky bar/related rail, Find My Bike order/placeholder/duplicate-message check, configure sticky total + add, cart/checkout sticky bars + validation + order, and 320/360/375/390/414/430px × 19 routes zero overflow/clipping/errors.
- `python tests/layout_check.py`, `tests/motion_check.py`, `tests/phase4_qa.py`, `tests/fitment_audit.py` all passed.
- Mobile 390px scroll reduction (before → after): `/` 10135→4660 (-54.0%), `/about` 5833→3660 (-37.3%), `/support` 4883→3526 (-27.8%), `/installation` 6062→4518 (-25.5%), `/find-my-bike` 3866→3176 (-17.8%), `/configure` 4042→3475 (-14.0%), `/contact` 3040→2615 (-14.0%), `/blog` 3912→3427 (-12.4%), `/shop` 4065→3627 (-10.8%), `/product/flashx-for-hero-xpulse-200` 4693→4285 (-8.7%); all measured routes zero horizontal overflow. Before/after screenshots in `tests/output/refine/before` and `tests/output/refine/after`; desktop/tablet review in `tests/output/refine/desktop`.
Pending / blockers:
- Client inputs unchanged: exact per-model motorcycle photography, clean cutout replacements for the 5 unavailable brands, approved warranty terms for catalogue entries without them, verified year ranges where absent, production domain, licensed font confirmation, and backend/payment gateway (prototype remains static demo with localStorage state).

## 2026-12-25 — Shop by Category component refinement
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-category-refine-20261225-170405`.
Done (component-only change: `src/pages/home.js` categorySection + section 4 of `src/styles/refine.css` + `tests/refine_qa.py`):
- Desktop: right-side category list is now a CSS Grid of six equal-height rows filling the full left-column height (list bottom aligns with feature bottom) with 10px gaps between boxes. At 1440px tabs grew from 62px to 82px each; showcase height stayed 545px and `.shop-cats` section height stayed 844px (unchanged). Active box uses Racing Red `#E3222D` background with white text and 280ms colour transition; hover-capable pointers nudge the arrow 4px right; touch never depends on hover.
- Motion: staggered entry reveal for the six boxes via IntersectionObserver + CSS keyframes (`catTabIn`, 340ms, 55ms stagger), image crossfade + subtle scale (280ms opacity / 380ms transform), copy/CTA update animation (`catCopyIn`, 280ms); title/description min-heights keep component dimensions stable through selection; category images preloaded; all animations skipped under `prefers-reduced-motion`.
- Routing: Explore CTA href is present at creation (`items[0].href`) and updated for all six categories; verified each destination against existing routes (`/shop/flashx`, `/shop/dp-brake-pads`, `/shop/the-switch`, `/shop/the-harness`, `/shop/idle-control-valve`, `/merchandise`) — no `/undefined` links.
- Mobile: retained compact 2-column × 3-row selector with 52px touch targets at 390px (63px at 320px); active state red; section height 720px at 390px (unchanged), 715px at 320px; zero horizontal overflow.
Verified:
- `npm run build` passed.
- `python tests/refine_qa.py` → 76/76 checks passed (includes desktop equal-row geometry, 10px gaps, hover arrow, stagger reveal, height stability across all six selections, Racing Red active state, reduced-motion state, and clicking all six Explore CTAs to valid routes).
- `python tests/smoke.py`, `tests/layout_check.py`, `tests/motion_check.py`, `tests/phase4_qa.py` passed.
- Screenshots: `tests/output/refine/after/category-desktop-after.png`, `category-mobile-after.png`; updated full-page mobile screenshots in `tests/output/refine/after/`.

## 2026-12-25 — Shop by Category completion + localhost dev-server fix
Done:
- Root cause of the reported "52px boxes / single-column mobile / /undefined links": `http://localhost:5173` (IPv6 ::1) was being served by a stale Vite dev server running an older copy from `%TEMP%\rdsite\RD Site` with `CATEGORY_SHOWCASE` entries missing `href` and a 1-column mobile list. Stopped stale PIDs (15612/28512) and the IPv4-only project dev server, then restarted the workspace project on `:5173` with `--host ::` (dual-stack). Verified both `http://localhost:5173` and `http://127.0.0.1:5173` now serve the refined Desktop\RD Site project (6 tabs, 2×3 mobile grid, valid CTA hrefs, no legacy `.cat-showcase__list-item`).
- Desktop category showcase now uses a taller equal-height grid: `.cat-showcase { min-height: 640px }` at 1024–1279px and `min-height: 700px` at ≥1280px; the left stage flexes to fill the column (584×520 at 1440) and the six boxes fill equal rows with 10px gaps. Measured box heights: 98px at 1024, 108px at 1280/1440/1920 (was 52px in the stale served copy); left column and list heights/bottoms match exactly; section height 999px at 1440 (stale served copy was 1009px) and 1004px at 1920 (was 1013px).
- Mobile unchanged compact 2-column × 3-row grid, 52px targets at 390, 63px at 320, section 720px, zero overflow.
- Animations retained: staggered `catTabIn` reveal, Racing Red active-state transition, hover arrow nudge (pointer devices only), 280ms/380ms image fade+scale, 280ms copy/CTA update, all skipped under reduced motion.
- All six Explore links verified end-to-end from the live localhost dev server: /shop/flashx, /shop/dp-brake-pads, /shop/the-switch, /shop/the-harness, /shop/idle-control-valve, /merchandise.
Verified:
- `python tests/refine_qa.py --base-url http://localhost:5173` → 77/77 checks passed (includes box height 95–110px at 1024/1440/1920, equal rows, 10px gaps, all six CTA navigations, image switching, reduced motion).
- `npm run build` passed; `tests/smoke.py`, `tests/layout_check.py`, `tests/motion_check.py`, `tests/phase4_qa.py` all passed against the restarted localhost server.
- Screenshots refreshed: `tests/output/refine/after/category-desktop-after.png` (1440), `category-desktop-1024-after.png`, `category-mobile-after.png`; full-page mobile screenshots in `tests/output/refine/after/`.

## 2026-12-25 — Final master refinement pass
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-final-master-20261225-180452`.
Done:
- Shop by Category: every one of the six boxes is now a real `<a href>` with an explicit verified route map (`/shop/flashx`, `/shop/dp-brake-pads`, `/shop/the-switch`, `/shop/the-harness`, `/shop/idle-control-valve`, `/merchandise`, fallback `/shop`); whole box click / single mobile tap navigates directly. Desktop hover/focus previews image + copy + CTA href/active state without navigating and resets when leaving the showcase; keyboard Tab/arrow focus works and all links stay tabbable. Explore Category follows the previewed category; Explore All Products is visible on mobile too (44px) and resolves to `/shop`. All six destinations verified to render products; no `/undefined`.
- Homepage order: Hero → Find Your Bike → Shop by Category → Configure Your Ride → Rider Journal → Trust & Support / Shop With Confidence → Footer (Trust moved above footer). Removed sections remain removed. Mobile homepage measured 4677px at 390px (previous comparable 4674px; initial baseline 10135px).
- Corner tokens added (`--r-card: 12px`, `--r-control: 8px`, `--r-panel: 16px`) and applied: product cards, cart rows, category boxes, image containers, filter panels, banners 12px; `.btn`, variant/tab/filter controls, inputs/selects/textarea 8px; summary, product-tabs, checkout cards, contact/kit/config/FMB panels 16px.
- Shared product detail template (`src/pages/product.js`, `src/styles/refine.css`): desktop breadcrumb → compact category banner → two-column purchase area with LEFT title/price/availability/variants/compatibility/qty/Add to Cart/Buy Now/overview+key benefits and RIGHT genuine gallery (top edges aligned, non-sticky); below: feature strip, details tabs (Specifications/Compatibility/Installation/FAQs/Reviews — Overview removed from tabs), Complete the Kit, recent, related. Mobile order: breadcrumb → banner (176px) → compact gallery → title/price/availability → variants/compatibility → buy controls → overview+benefits → collapsible details → related; sticky Add to Cart safe-area bar retained. No duplicated hero summary.
- Category application banners: shared compact banner below breadcrumb before purchase area (desktop 280px, tablet 220px, mobile 176px, full container width, 12px radius), per-category background mapping, HTML headline, genuine catalogue product image, explicit "Illustrative context · Genuine … product shown" label. The six client PNG download URLs returned HTTP 401 Unauthorized, so existing approved context backgrounds are used with genuine catalogue products; mapping is isolated in `CATEGORY_BANNERS` for a one-line swap when the PNGs are supplied.
- Verified: `tests/refine_qa.py` 99/99 (category hover preview/keyboard/single tap/CTA destinations, 18 brands with dependent resets + preview accuracy, garage persistence across Shop/product/Configurator, desktop/mobile product order, banner mapping for all six categories, corner tokens, cart/checkout, 320–430px zero overflow/clipping/errors); `smoke.py`, `layout_check.py`, `motion_check.py`, `phase4_qa.py`, `fitment_audit.py`, `npm run build` passed.
- Screenshots refreshed: `tests/output/refine/after/home-desktop-1440.png`, `category-desktop-after.png`, `category-mobile-after.png`, `product-flashx-desktop-after.png`, `product-dp-desktop-1440.png`, `product-mobile-after.png`, `product-banner-390.png`, `home.png` (390 full page).
Blockers: six original banner PNGs 401; additional approved per-category banner composites/cutouts (if exact scene imagery is required) pending client files; existing data/asset blockers unchanged (exact per-model photography, clean cutout replacements for 5 brands, warranty/year data gaps, production domain, font licensing, backend/payment integration). Lighthouse not run.

## 2026-12-25 — Supplied application banners + every-page animation pass
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-banner-anim-20261225-190512`.
Done:
- Integrated the six supplied 1672×941 PNGs from `C:\Users\rakes\Desktop\ooooo` (originals untouched) as responsive WebP assets in `public/assets/images/banners/` (q84, 1600×900 + 800×450 variants, ~665 KB total for all 12 files):
  FlashX → `flashx-hazard-light-showcase`, DP Brake Pads → `dp-brake-pads-showcase`, The Switch → `the-switch-handlebar-controls`, The Harness → `the-harness-wiring-banner`, Idle Control Valve → `idle-control-valve-engine-workshop`, Merchandise → `merchandise-rider-workshop`.
- Product banners (`src/pages/product.js` `CATEGORY_BANNERS`/`productBanner`, `src/styles/refine.css`): replaced generic backgrounds with the supplied application visuals using `srcset`/`sizes`, per-category focal `object-position`, lighter left-only shade keeping the scene visible, left reserved area with HTML copy + genuine catalogue product image, explicit “Illustrative context · Genuine product shown” label. FlashX supplied baked packaging is covered by the reserved dark panel and replaced with the genuine catalogue FlashX image; motorcycle hazard scene remains visible on the right. No other category uses a generic background; no `/undefined`; no home sections added.
- Banner responsiveness verified at 1440, 390 and 320: desktop 280px, tablet 220px, mobile 176px; 12px radius; full container width; zero overflow; mobile 800w asset selected via `srcset`.
- Every-page animation system added in `src/styles/refine.css` + targeted JS: homepage hero reveal (existing GSAP), category crossfade/active/arrow/reveal (existing), Bike Finder image/label/chip transitions, Shop card reveal + filter transitions, product banner reveal (staggered bg/copy/product) + gallery thumbnail transitions + zoom modal fade/scale, Configurator tile highlight + animated price pulse (`configure.js`), Merchandise/global card reveal + desktop hover, Cart quantity/price pulse, Wishlist heart feedback + animated card removal (`wishlist.js`), Checkout card stagger + active step indicator transition, My Garage preview animation, Blog card/article/image reveals, Warranty/Contact error + success feedback, FAQ smooth grid-row accordion expansion, mobile footer accordion with max-height transitions + subtle link hover (`site-footer.js`). All motion uses transform/opacity 150–400ms, respects `prefers-reduced-motion`, no new libraries.
- Verified: `tests/refine_qa.py` 113/113 passed (six supplied banner mappings + srcset/800w loading, no generic background, banner animation names, reduced-motion banner/card/accordion checks, footer accordion open/close, wishlist removal animation, FAQ grid transition, contact error animation, plus all prior category/product/garage/cart/checkout/responsive checks); `smoke.py`, `layout_check.py`, `motion_check.py`, `phase4_qa.py`, `fitment_audit.py`, `npm run build` passed.
- Measured mobile homepage height at 390px: 4282px after mobile footer accordions (4677px before footer collapse; original baseline 10135px) with zero horizontal overflow; product/card animations add no CLS (motion_check CLS still 0).
- Screenshots: `tests/output/refine/after/banners/banners-desktop-sheet.png`, `banners-mobile-sheet.png` + six individual desktop/mobile banners; `product-flashx-desktop-after.png`, `product-mobile-after.png`, `home-desktop-1440.png`, updated mobile full-page screenshots in `tests/output/refine/after/`.
Blockers: supplied banners are illustrative concept visuals (not model-specific fitment/installation photography) — retain the illustrative label; exact per-model photos, clean cutouts for 5 bike brands, warranty/year data gaps, production domain/font licensing and real backend/payment integrations remain pending. Lighthouse not run.

## 2026-12-25 — Final website audit, refinement & optimization
Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\pre-banner-anim-20261225-190512` (pre-banner snapshot); later source edits are listed below.
Issues identified & fixed:
- Content conflict: 5 Benelli DP brake-pad products were titled “DP Sintered Brake Pads … - Organic” while their verified descriptions and variant suffix specify organic compound. Corrected `title`/`cardTitle` to “DP Organic Brake Pads …” in `src/data/catalogue.json` and `src/data/catalogue-dp.json` (slugs/routes/prices unchanged).
- BMW F 900 XR verified-year consistency: normalized both F 900 XR products to model display “BMW F 900 XR (2020-2023)” (title/cardTitle/bikeText) and removed duplicated “Verified catalogue years” meta when a specific year is selected in Find My Bike. Verified 2020–2023 is identical across picker options/hints, results banner/counts, product title/compatibility and Shop year filter. `src/data/mockAdapter.js` year labels already use en dash; no invented years added.
- Delayed scroll resets: CSS `scroll-behavior: smooth` caused programmatic `window.scrollTo(0, 0)` and hash/Back restoration to animate. `src/main.js` now uses explicit `behavior: 'instant'` (with style override fallback) and scrolls to top at route start for push navigations. Verified new routes open at 0 immediately and Back restores prior scroll.
- Shop by Category: verified whole-box links navigate on first click/tap; hover/focus preview and Explore Category destination reset together to `/shop/flashx` when leaving the showcase; no stale/undefined destination.
- Added remaining micro-interactions: cart item-removal fade/slide before state update (`src/pages/cart.js`), active variant-pill feedback, Trust & Support restrained staggered reveal, Account/order panel transitions in `src/styles/refine.css`. Reduced-motion still disables all motion.
- Audited and verified: search, filters, sort, Load More pagination, empty states, quantity stepper, variant pricing, unavailable variants, Buy Now → checkout, wishlist removal, stock chip, single-product category pages (no excessive whitespace), 18 brands/garage persistence, footer accordions, forms and checkout.
Verified:
- `python tests/refine_qa.py` → 125/125 passed (new F 900 XR consistency checks, organic/sintered content audit, Buy Now/quantity/stock, pagination, empty state, instant navigation/Back restore, cart animation checks, reduced motion).
- `smoke.py`, `layout_check.py`, `motion_check.py`, `phase4_qa.py`, `fitment_audit.py`, `npm run build` all passed.
- Production-preview mobile (390×844, local Chromium, unthrottled): `/` LCP 208ms, CLS 0, DCL 52ms, transfer ~1550KB; `/product/flashx-for-hero-xpulse-200` LCP 344ms, CLS 0, ~259KB; `/shop` LCP 120ms, CLS 0, ~851KB; `/find-my-bike` LCP 84ms, ~56KB; `/configure` LCP 88ms, ~318KB. Interaction samples: filter click→paint 30ms, category tap→navigation start 131ms. Lighthouse CLI was not run, so no Lighthouse score is claimed.
- Mobile homepage at 390px: 4282px (baseline 10135px, −57.8%); zero horizontal overflow at 320/360/375/390/414/430px and desktop.
Files modified in this audit: `src/main.js`, `src/pages/find-my-bike.js`, `src/pages/cart.js`, `src/data/catalogue.json`, `src/data/catalogue-dp.json`, `src/styles/refine.css`, `tests/refine_qa.py`, `docs/PROGRESS.md`.
Remaining limitations: illustrative application banners are concept visuals (not model-specific fitment/installation photography); exact per-model bike photography, clean cutouts for 5 brands, missing approved warranty/year ranges, production domain/font licensing and real backend/payment/booking integrations remain client-dependent. Lighthouse and real-device INP not measured.

## 2026-12-25 — Removed decorative logo watermarks
Done: added final override rules in `src/styles/refine.css` removing decorative RD Essentials logo watermark pseudo-elements from Shop by Category (`shop-cats::before`), Rider Journal (`home-blog::before`), Shop/category listings (`shop-page::before`), About intro (`about-intro::before`), Contact page (`contact-page::before`) and the footer background (`site-footer::after`). Existing section background colours/gradients, diagonal accents, header/footer logo images, product branding, typography, layout and animations are untouched. Backup: `C:\Users\rakes\Desktop\RD-Site-Backups\refine.css.pre-watermark-removal.css`.
Verified: browser pseudo-element audit across 15 routes found zero remaining RD/rd-logo watermark graphics; backgrounds still render gradients/textures; header and footer logos load/visible; screenshots in `tests/output/refine/after/watermark-removed/`; `npm run build`, `tests/refine_qa.py` (125/125) and `tests/smoke.py` passed.

## 2026-12-26 - GitHub Pages deployment
Done:
- Published public repo https://github.com/rakeshpasupuleati11-bot/rd-essentials (main branch).
- Added GitHub Actions Pages workflow (.github/workflows/deploy-pages.yml) with /rd-essentials/ base for Pages builds only, SPA 404.html fallback and .nojekyll.
- Added base-path handling in router, DOM links and SEO canonical/JSON-LD; local dev/preview remain at root.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes).
- Local Pages-base build + live https://rakeshpasupuleati11-bot.github.io/rd-essentials/ checked: home, /shop navigation, deep product route, assets load.


## 2026-12-26 - Mobile-first structural refinement
Done:
- Shared mobile grid/tokens (16px margins, 24px section rhythm, 12px card gaps, 44-48px controls, 12px cards) in src/styles/refine.css; removed invasive decorations/watermarks/eyebrow lines on mobile, added tap-highlight handling.
- Homepage: stacked hero CTAs, clean light Bike Finder with compact 2-col model/year, scrollable brand chips, conditional imagery, tab-free 2x3 category grid with thumbnails, compact configurator step indicator + single CTA, swipeable Rider Journal, Trust & Support before footer.
- Shop/cards: uniform 1:1 media, single/odd product grids fill the row; shared productGrid count classes in src/pages/shared.js.
- Product: compact banner/gallery, duplicate inline Add to Cart hidden on mobile (sticky bar owns it), safe-area sticky bars, compact expandable specs/FAQ/reviews.
- Configurator: compact step indicator, oversized picker image removed on mobile, inline Add Build hidden (sticky bar owns it).
- Cart/checkout/wishlist/support/menu/footer: standardized accordions, 44px links, inline newsletter field, removed duplicate cart CTA.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes).
- Overflow 0 at 320/360/390/414/430 and 768/1024/1280/1440/1920 across home, shop, product, find-my-bike, configurator, cart, wishlist, checkout, support, blog, merchandise.
- Homepage 390px scroll height: 4282px before -> 3591px after (-691px, ~16.1%).
Pending:
- Real Android Chrome / iPhone Safari device testing not available in this environment (Playwright Chromium only).


## 2026-12-26 - Mobile cohesive recomposition pass
Done:
- Unified cream surface flow across home sections; light Bike Finder/Configurator system; capped mobile heading scale.
- Home Configure Your Ride recomposed as one card: heading, copy, motorcycle image, compact step indicator and CTA in sequence.
- Bike Finder: 3-column brand chip grid (no clipped labels), compact hierarchy, consistent controls/buttons, list-style support cards.
- Categories: 2x3 visual tiles with 56px thumbs, taglines removed, 320px type scaled to prevent word breaks.
- Shop/product: larger product imagery (full-bleed card media, 4:3 detail gallery), wrapped category pills, single-column product grid at <=340px.
- /configure: light cream page with white cards, light picker controls, light product tiles/build summary, compact step indicator.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes + journey + mobile checks).
- Zero overflow at 320/360/390/414/430 and 768/1024/1280/1440/1920.
- Screenshots reviewed at 320/390 for home, find-my-bike, configure, shop, product, support; home 390px 3686px.


## 2026-12-26 - Presentation-ready final pass
Done:
- Merchandise mobile hero rebuilt: clean ivory copy block, readable title/body/CTAs/note, separate red studio stage with full cutouts; desktop preserves editorial split.
- Header announcement shortened to one readable mobile line; reduced header scroll shadow.
- Home How It Works converted to inline expandable disclosure; Bike Finder/Configurator cohesive cards preserved.
- Product purchase controls: inline qty + Add to Cart + Wishlist/Buy Now; sticky bar now appears only when inline CTA leaves viewport (IntersectionObserver in product.js), safe-area padded.
- Footer mobile simplified: single-column accordions, compact warranty link, inline newsletter, 44px rows.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes, journey, mobile; updated sticky-bar assertion).
- Zero overflow at 320/360/375/390/430/768/1024/1366/1440 across key routes.
- Screenshots inspected: merchandise 390, product 390 buy controls, home 390/320, announcement one-line at 320/390.


## 2026-12-26 - Browser inspection correction pass (390 + 1440)
Done:
- Inspected all 32 routes at 390px and 1440px via rendered screenshots; fixed category hero white-on-ivory titles, removed remaining diagonal stripes on category/home sections, restored balanced single-product desktop card layout.
- Reverted category pills to single-row horizontal scroll on mobile; bumped tiny card/banner/chip text; converted product trust strip to readable support rows; styled file input and 44px filter chips.
Verification:
- npm run build passed; python tests/smoke.py passed; zero overflow at 320-1440; 320px product banner copy fits inside compact banner.


## 2026-12-26 - P0 routing + compatibility + requested mobile changes (local, not pushed)
Done:
- Root cause of GitHub Pages redirect bug fixed: rd:navigate listener never called preventDefault, so shared go() fell back to window.location.assign(raw path). Listener now routes through base-aware router; fallbacks and home category CTA now use withBase(); shop filter/sort URL sync uses withBase().
- Compatibility consistency: home now awaits loadFullCatalogue() before rendering so Guerrilla 450 shows 5 matches (3 model-specific + 2 universal) matching Find My Bike/Shop/Configurator.
- Mobile: Configure Your Ride shows full uncropped motorcycle (4:3 contain) with steps Select Bike / Pick Upgrades / Build Ride; Find Your Bike brand buttons are 3x2 with All Brands in cell 6; footer now Shop/Support/Company boxes with shared expandable panel containing all existing links + contact info.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes/journey).
- Subpath build simulated under /rd-essentials/: Find My Bike URL keeps /rd-essentials/ prefix, Guerrilla 450 = 5 matches, home hint = 5, Explore Category href prefixed, shop filter/sort URLs prefixed, product navigation prefixed, zero page errors.
- Zero overflow at 320-1440.


## 2026-12-26 - Motion system + quick view + merchandise label polish
Done:
- Added centralized motion tokens (tokens.css) and motion.css imported last: shared button/card/chip/footer/toast/accordion micro-interactions, IntersectionObserver reveals (JS-armed, reduced-motion safe), staggered product-card entrances, mobile quick-view sticky actions, 430px merchandise tab label width fix.
- Quick View: modal header now generic 'Quick View' (no duplicate product title), concise top-3 factual product bullets instead of long description, mobile sticky Add to Cart / View Full Details, 44px close, 16:10 media.
- motion.js extended to all pages with lightweight IO reveals + 1.8s safety fallback; GSAP hero/journal remains homepage-only.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes + journey + quick view assertions).
- Zero overflow 320-1440; reduced motion hides nothing and disables animations; normal scroll reveals pending 0.


## 2026-12-26 - Final 4-phase refinement + QA (local, not pushed)
Done:
- Motion reveal system verified; quick view benefits/sticky actions; merch label one-line at 390.
- Automated E2E checks: nav back/forward/refresh, search empty/results, sort asc/desc, mobile filter drawer, quick view, qty, wishlist, cart persistence/remove, configurator add/remove/total, footer accordion, zero console errors.
- Lighthouse fixes: drawer inert when closed (aria-hidden-focus), active chip contrast (red-dark), config step number contrast, removed mismatched CTA aria-label, removed thumbnail width/height attrs, footer phone link min height, added public/robots.txt.
Verification:
- npm run build passed; python tests/smoke.py passed (31 routes + journeys).
- All 32 routes zero overflow at 390 and 1440; key routes zero overflow at 320/375/430/768/1024/1280/1366/1920.
- Lighthouse local preview home: mobile 90/100/100/100 (LCP 3.59s, CLS 0, TBT 50ms, FCP 1.06s); desktop 100/100/100/100 (LCP 0.75s, CLS 0, TBT 0).


## 2026-12-26 - Final QA, accessibility and extra motion pass
Done:
- Lighthouse/a11y fixes: drawer inert when closed, chip/step contrast, CTA label, thumbnail aspect attrs, footer tel sizes, public/robots.txt.
- Extra motion: route fade-in, tactile press feedback on cards/pills/thumbs, hover lifts on support cards, quick-view media/info staggered entrance, keyboard arrow navigation for horizontal rails, smooth rail scrolling.
Verification:
- Lighthouse local preview homepage: mobile 90/100/100/100 (LCP 3.59s, CLS 0, TBT 50ms); desktop 100/100/100/100 (LCP 0.75s, CLS 0, TBT 0).
- npm run build passed; python tests/smoke.py passed; all 32 routes zero overflow at 390/1440; key routes zero overflow 320-1920.


## 2026-12-26 - Cinematic scroll choreography pass
Done:
- Extended motion.js with IntersectionObserver choreography: split heading word/line reveals, directional up/down/left/right reveals, image mask reveals, motorcycle slide-in, staggered cards, dynamic product/cart MutationObserver, footer reveals, safety reveal fallback.
- Added CSS utilities in motion.css (opacity/transform/clip-path, reduced distances on mobile, reduced-motion overrides).
- Preserved reduced-motion (no classes armed, all content visible), route-change re-init, and base-path routing.
Verification:
- npm run build passed; python tests/smoke.py passed; verified hidden pre-scroll -> visible post-scroll on 390 & 1280; dynamic filter cards armed; product gallery/info reveal; reduced motion has 0 rd-anim/rd-word and opacity 1; zero overflow.


## 2026-12-26 - Extra cinematic motion pass
Done:
- Added staggered hero CTA reveal, product card media mask reveal, product gallery swap animation, zoom modal entrance, checkout step/account/contact/install/policy/FAQ/form-field/footer-social/footer-box/search-category reveals, variant/thumb/tab reveals, purchase-area reveals, nav underline and search-result hover micro-interactions.
Verification:
- npm run build passed; python tests/smoke.py passed; verified rdMediaReveal on shop cards, rdGallerySwap on product gallery thumb switch, hero CTA animation end state, zero overflow.


## 2026-12-26 - Mobile responsive correction + animation offset root-cause fix
Done:
- Fixed global animation offset root cause: mobile media overrides of rd-left/right/up outranked is-inview; is-inview now forces neutral transform/opacity/clip-path with !important; reduced word translation.
- Product cards: removed title line-clamp and fitment ellipsis on mobile; full titles/compatibility wrap naturally.
- Find My Bike prompt actions stack at 320px; support strip min-width/wrapping; configure sticky mobile bar hidden until build has items.
- Closed drawer no longer creates tablet overflow (visibility hidden + html overflow-x clip; 1024px home overflow 3px -> 0).
Verification:
- Full mobile audit 32 routes at 390/320: zero residual transforms, zero overflow, zero clipped/outside text (after fixes).
- Interaction states 320/360: filter drawer, All Brands panel, quick view, populated cart/checkout all fit viewport; quick view 44px close + sticky actions.
- npm run build passed; python tests/smoke.py passed; key routes zero overflow at 320/360/375/390/393/412/430/480/768/1024/1280/1440.


## 2026-12-26 - Final mobile responsive + animation containment pass
Done:
- 320 Merchandise category label fixed (thumb 36px, gap 6px, padding 6px) -> full word fit (82px available).
- Product card title/fitment wrapping applied globally (recent/related rails included): no line clamp/nowrap; full technical text visible.
- Mobile rd-left/right animations converted to vertical-only 16px; desktop reduced to 24px; in-view forces neutral transform !important; word translation reduced to .18em; marquee-free contained reveals.
- Removed nested translations: feature cards animate as one list; config builder children not container+tiles compound; form fields/accordion items/thumbs/variants/footer children no longer double-animate; initReveals skips containers with rd-anim descendants.
- Merchandise hero media scale reveal added; feature grids no longer translate individual cards.
Verification:
- Full audit 34 routes at 390 & 320: zero overflow, zero residual transforms, zero clipped/off-parent text.
- 320/360/390 Merchandise label single-line inside card; recent cards full titles + fitment wrap; feature items transform none.
- npm run build passed; python tests/smoke.py passed; zero overflow 320-1440 key routes.


- initReveals now skips elements inside rd-anim ancestors; feature cards resolve to transform none (verified).


## 2026-12-26 - Dropdown clipping + banner caption + final QA
Done:
- Model dropdown clipping root cause fixed: removed clip-path from general is-inview (mask-only), stopped animating field containers (controls animate instead), Config page overflow visible with decorative overflow art hidden; all 18 brands model selection verified.
- Product banner captions auto-height and unclamped/wrapping at 320px across templates.
- Final Lighthouse local preview: mobile 100/100/100/100 (LCP 1.06s, CLS 0, TBT 74ms), desktop 100/100/100/100 (LCP 0.79s, CLS 0, TBT 0).

