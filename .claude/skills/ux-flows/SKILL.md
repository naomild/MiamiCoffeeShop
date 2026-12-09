---
name: ux-flows
description: "Design MiamiCoffeeShop user experience: customer and staff journeys, information architecture, wireframes, microcopy structure and usability heuristics."
user-invocable: false
---

# UX research, information architecture and flows

Source: `docs/01` §1.1 (user stories), `docs/04` (Console).

## Core flows to design and keep current
1. **Customer, in line, via QR:** land → see categories and featured items → search or filter → item sheet → choose size and milk → see price, calories and allergens update.
2. **Allergy-conscious customer:** filter "exclude milk/sesame" (cross-contact included by default) → clear "Contains" and "May contain" text → link to the FDA Food Allergies page plus "tell your barista" (D2).
3. **Spanish speaker:** language switch is visible on the first screen and remembered.
4. **Install:** Android uses our own Install button; iOS shows the how-to card; never nag (dismiss once, remember).
5. **Offline:** banner + cached menu + "availability as of".
6. **Barista:** `/staff/availability`, log in → toggle sold out with big targets → see confirmation.
7. **Owner, Agent Console:** pick an agent → chat → review the proposal diff (allergen and price changes highlighted) → Approve (commits straight to `main`) → see the deploy status.

## Information architecture
Categories (Espresso & Cuban Coffee, Cold Drinks, Food & Pastries, Seasonal Specials) → items → sizes → modifiers. Filters are secondary, behind a "Filters" button with a count of active filters.

## Heuristics and checks
Nielsen's heuristics, task time under 10 s to find a drink, no dead ends offline, and every error message says what to do next (in both languages). Validate with quick hallway tests: five people, including one using a screen reader and one Spanish-first user.

Wren owns this skill. Hand visual work to Sable through the orchestrator.

---
_Roster skill S14. Owner: `ux-designer-apple-hig`. Shared by: `orchestrator`, `ui-designer-apple-liquid-glass`, `bilingual-content-editor`. Source of truth: `docs/` (see `docs/decisions.md` first)._
