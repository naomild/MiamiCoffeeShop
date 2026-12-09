# Example: microcopy structure for an item card and its states

What good looks like: Wren defines **slots, order, length limits and rules**; the
bilingual-content-editor writes the words in both languages. Structure first, words second.

## Item card slots (reading order = visual order = VoiceOver order)
1. **Name** (≤ 28 chars en; es may run 30% longer, so cards must wrap, not truncate)
2. **Short description** (≤ 80 chars, 1 sentence, no health claims)
3. **Price · calories** for the default size: "$4.25 · 190 cal" (prices pre-tax; tax note lives once per page)
4. **Allergen line**: "Contains: milk" (always text; icons optional)
5. **Status** (only if true): "Sold out today"

## Rules
- Numbers formatted with `Intl.NumberFormat` for the active locale; never hand-built strings.
- "Calories" per FDA style "cal"; caffeine as "mg caffeine" only on detail view.
- Errors say what happened and what to do: "Couldn't refresh availability. Showing 9:14 AM." Not "Error 503".
- No exclamation marks, no jokes in allergen or price text.

## Accessible name of the card (example, en)
"Café con leche. $4.25, 190 calories. Contains milk. Sold out today."
