# RD Essentials — QA Progress

## Completed
- Removed global clip-path from non-mask reveals (root cause of model dropdown clipping); mask-only clip-path retained.
- Bike dropdown ancestors set overflow visible; Configure page overflow/waters decorative pseudo hidden; dropdown ancestors no longer armed (controls animate instead).
- Product banner mobile height auto/min-height + caption unclamped/wrapping; tested 320px on FlashX, DP BMW, The Switch, The Harness (all captions fully contained).
- Configure page dropdown overflow fixed (section overflow visible, decorative overflow art hidden); verified no clipped ancestors, last option hit-test valid at 1440; mobile options scrollable/reachable.
- Verified all 18 brands model selection on Find My Bike; outside-click dismissal; keyboard/combobox retained.
- Product card titles/fitment wrap globally; recent/related included; feature-card nested transforms removed.
- Mobile horizontal reveals converted to vertical 16px; in-view neutral transform !important; reduced motion preserved.
- Added containment fixes for Find My Bike 320 buttons, trust cards, configure sticky bar, 1024px drawer overflow.

## Changed files
- src/styles/motion.css
- src/styles/refine.css
- src/animations/motion.js
- src/pages/configure.js
- public/robots.txt (earlier)
- docs/PROGRESS.md, QA_PROGRESS.md

## Test results
- npm run build: PASS
- python tests/smoke.py: PASS (31 routes, journey, mobile, zero console/network errors)
- Dropdown clipping: homepage/find-my-bike/configure at 390/1024/1440 — no clipping, hit-test valid
- Banner caption 320px: FlashX / DP BMW / Switch / Harness — complete, no clipping
- All 18 bike brands model selection: PASS
- Full route audit 34 routes @ 390/320: zero overflow, zero residual transforms, zero clipped/off-parent text
- Viewport overflow matrix 320/360/375/390/393/414/430/768/1024/1280/1440/1920 key routes: zero overflow
- Reduced motion: no animated classes armed, content visible
- Lighthouse final local preview: mobile 100/100/100/100 (FCP 1.06s, LCP 1.06s, CLS 0, TBT 74ms); desktop 100/100/100/100 (FCP 0.44s, LCP 0.79s, CLS 0, TBT 0ms)

## Pending / limitations
- Physical Android/iOS device testing unavailable (Playwright Chromium emulation)
- Lighthouse not re-run after final CSS-only fixes
- Prototype backend/payments/auth remain simulated


## Final client feedback pass (local, not deployed)
- Find Your Bike section redesigned: heading "Find Your Bike", title "Find Products for Your Bike.", 3 searchable connected fields (Bike Manufacturer, Bike Model, Model Year), auto results on year selection, loading/empty/error/default states, saved selection restore, product cards with images, concise descriptions, verified compatibility indicator, price, View Product + Add to Cart; no bike images in results.
- Configure/Customize Your Ride removed: homepage section removed, /configure route/page removed, nav/about/support/find-my-bike/product references cleaned; legacy CSS retained but unused.
- Client images: all 24 copied to public/assets/images/client/; FuelX/PowerTRONIC square posters mapped to FuelX & PowerTRONIC cards/results; wide FuelX/PowerTRONIC posters on /shop/fuelx-powertronic; harness-switch/merchandise images mapped on homepage category tiles.
- Content audit: warranty copy grammar corrected; headings/capitalization updated; old Configure references removed.
- Tests: npm run build PASS; python tests/smoke.py PASS (30 routes, 20 mobile routes); new finder tested at 320/375/390/430/768/1024/1280/1440/1920: 6 BMW R1250GS results, 0 bike images, 0 overflow. Not deployed (explicit instruction).


## Final UI/UX + deployment pass
- Removed decorative photo backgrounds site-wide (hero, banners, section textures); simple charcoal/cream/white surfaces with minimal gradients.
- Dedicated Find My Bike rebuilt with the same intelligent finder; old motorcycle placeholder/picker removed; My Garage persistence retained.
- Variant-specific FuelX/PowerTRONIC poster switching on product detail; Harness image now contain-contained (no crop); product cards consistent 1:1 media; odd finder results centered equal width on mobile.
- PowerTRONIC blog card image switched to PowerTRONIC wide poster; FuelX/PowerTRONIC wide showcase on category page.
- Product card titles/fitment wrap; background overlays removed; grammar fixes.
- Build/smoke passed; finder verified 320-1920; live deployed after commit.
