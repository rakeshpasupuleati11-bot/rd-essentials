# Design System — foundations

Single source of truth: `src/styles/tokens.css` (+ `base.css`, `components.css`).
Approved page visuals, logo, fonts and imagery are **pending**; nothing here is a redesign proposal.

## Colour (approved working palette — no gold)
| Token | Value | Use |
|---|---|---|
| `--color-brand-red` | `#E3222D` | Primary accent, CTAs, active states |
| `--color-brand-red-dark` | `#B81A23` | Hover/pressed accent |
| `--color-warm-white` | `#F5F1EC` | Page background |
| `--color-charcoal` | `#171717` | Text, dark surfaces |
| supporting neutrals | derived | Borders, muted text, surface white |

Visual mix guidance (not a quota): ~70–75% warm white, 15–20% red, 5–10% charcoal. No neon glow, dark-heavy pages, gold or generic AI styling.

## Typography (LOCKED — approved local assets)
- `--font-display` / `--font-heading`: **Big Shoulders** (regular 400 + bold 700, local `/assets/fonts/`). Used for automotive headings: hero (approved italic uppercase), FlashX wordmark, section titles and page/product titles (upright uppercase).
- `--font-accent`: **Bebas Neue** 400 (local `/assets/fonts/`). Reserved for accent marks, 404 code and decorative watermarks.
- `--font-body` / `--font-product` / `--font-nav` / `--font-button`: commercial UI system sans. Used for body copy, navigation, buttons, product cards, prices, forms, tabs, specs and functional headings.
- Accent words in headings are red and upright; italic is reserved for the approved hero and FlashX wordmark.
- Role aliases and heading metrics live in `src/styles/tokens.css`; final typography lock lives at the end of `src/styles/premium.css`. Do not add new font families.
- Scale: `--text-xs` … `--text-5xl`; responsive sizes only.

## Spacing and layout
- 8px base scale: `--space-1` (8px) … `--space-12` (96px).
- 12-column grid: `.grid-12`, `--grid-columns`, `--grid-gap`.
- Container: `--container-max: 1280px`, `.container`.
- Breakpoint reference: 480 / 768 / 1024 / 1280 / 1440; test 360, 390, 768, 1024, 1440.

## Shape, elevation, motion
- Radii `--radius-sm/md/pill`; shadows `--shadow-sm/md`.
- Motion tokens `--duration-*`, `--ease-*`; reduced-motion honored globally in `base.css`. Motion is added only after approval, via `src/animations/` + GSAP.

## Components (foundations only)
- `.btn`, `.btn--primary`, `.btn--secondary` — min 44px target.
- `.skip-link`, `.visually-hidden`, focus-visible outline `--color-focus`.
- `.site-header`, `.site-nav`, `.site-footer` — structural placeholders pending approved markup.
- `.pending-notice`, `.pending-panel` — prototype-only labels; remove as pages are approved.

## Pending
Original logo, licensed font files, approved homepage/footer/product references, icons, imagery.
