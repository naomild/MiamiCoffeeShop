---
name: i18n-en-es
description: "Implement and review English/Spanish internationalization: the {en, es} content model, UI string catalogs, lang attributes, locale formatting, language switcher, text expansion."
user-invocable: false
---

# Internationalization (English / Spanish)

## Content model
- Menu text lives inline in `data/menu.json` as `{ en, es }` (required by the schema).
- UI strings live in `src/i18n/en.json` and `src/i18n/es.json` with identical keys. A unit test fails when a key is missing in either file.

## Runtime
- Default language: `?lang=` ▸ saved choice (`localStorage`) ▸ `navigator.languages` (any `es-*` gives Spanish) ▸ `en`.
- On switch: set `<html lang>`, re-render, and update the manifest-independent UI. Image `alt` switches too.
- Mixed-language text gets `<span lang="es">…</span>` (or `en`). The language buttons are labeled in their own language: `<button lang="es">Español</button>`.
- Format with `Intl` for the active locale (`en-US`, `es-US`), keeping the `$` symbol (`currencyDisplay: 'narrowSymbol'`) and the "Cal" unit consistent.

## Layout
Spanish runs about 20–30 % longer. Design for wrapping, avoid fixed-width buttons, and test the longest strings (for example, the allergen disclaimer).

## Required bilingual texts
The 2,000-calorie statement, the allergen disclaimer, the tax note, offline and update toasts, the iOS install card, the FDA link label, and staff UI labels. Their wording is owned by bilingual-content-editor (see the bilingual-copywriting skill).

---
_Roster skill S16. Owner: `bilingual-content-editor`. Shared by: `mobile-pwa-engineer`, `ux-designer-apple-hig`, `menu-data-nutrition-steward`. Source of truth: `docs/` (see `docs/decisions.md` first)._
