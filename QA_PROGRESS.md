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
