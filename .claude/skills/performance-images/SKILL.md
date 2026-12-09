---
name: performance-images
description: "Keep MiamiCoffeeShop fast on café Wi-Fi: Core Web Vitals budgets, Lighthouse CI, Netlify Image CDN srcset, lazy loading, bundle size, and the cost of glass effects."
user-invocable: false
---

# Performance and images

## Budgets (checked with Lighthouse CI on deploys)
- LCP < 2.5 s on "Slow 4G", mid-range mobile.
- CLS < 0.1 (always set `width`/`height` from `menu.json`).
- INP < 200 ms.
- Total JS < 100 KB gzip. CSS < 30 KB.

## Images
- Originals in `public/images/menu/<item-id>.webp`, about 1,600 px on the long side and ≤ 500 KB.
- Serve them through the Netlify Image CDN: `/.netlify/images?url=/images/menu/<id>.webp&w=600&fm=avif&q=70`, with a `srcset` of 300/600/900 and `sizes="(max-width: 600px) 100vw, 33vw"`.
- `loading="lazy"` below the fold; `fetchpriority="high"` for the first visible card image.
- The service worker caches images cache-first (about 60 entries / 30 days).

## Runtime
- Render the menu from cached JSON first, then update. No blocking web fonts (use the system stack).
- `backdrop-filter` is expensive: limit the number of glass layers, never animate blur, and test on a mid-range Android phone.
- Debounce search input (about 150 ms) and virtualize nothing unless the menu exceeds about 300 items.

---
_Roster skill S30. Owner: `mobile-pwa-engineer`. Shared by: `ui-designer-apple-liquid-glass`, `qa-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
