---
name: frontend-engineering
description: "Implement the customer menu and staff UI in TypeScript/HTML/CSS: semantic cards, client-side search and filters, natural-language filter parser, Intl money formatting, en/es switching."
user-invocable: false
---

# Front-end engineering

Sources: `docs/01` §1.3, `docs/05` §5.3, `docs/03` §3.7.

## Stack
Vite + TypeScript, vanilla or a light framework (Preact/Lit). Total JS under 100 KB gzipped. No client secrets: the browser talks only to `/api/*` on our own origin (the CSP sets `connect-src 'self'`).

## Menu rendering
- Use `<article>` per item, `<h2>` per category, `<h3>` per item. Sizes go in a `<dl>`. Show "Contains:" and "May contain:" lines in words. "Sold out today" is a text label.
- Format money with `new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' })` from integer cents.
- Prices are shown **pre-tax** with the 7% note in the footer. **Never calculate tax** (D6).

## Search and filters (client-side, offline)
- Normalize: lowercase, strip accents (`normalize('NFD').replace(/\p{Diacritic}/gu,'')`), and search both languages.
- Facets: category, temperature, dietary tags (AND), exclude allergens (also excludes `mayContain` by default), max calories (use the smallest size), caffeine, available now.
- A natural-language filter uses a **deterministic rule-based parser** (en/es keywords such as "dairy-free", "sin lactosa", "under 200 calories", "menos de 200 calorías"). No LLM on the customer side.

## Availability merge
Final status = hidden (from JSON) ▸ sold-out (from JSON or today's Blobs list) ▸ outside the season or day ▸ available.

## Customizer
Use a `<dialog>`, announce totals in one `aria-live="polite"` region, and recompute allergens and tags from the modifiers.

---
_Roster skill S10. Owner: `mobile-pwa-engineer`. Shared by: `agent-console-engineer`, `ui-designer-apple-liquid-glass`, `qa-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
