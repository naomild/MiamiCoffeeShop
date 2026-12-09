# W3C: Declaring language in HTML

Sources (fetched 2026-12-09):
- W3C Internationalization, Declaring language in HTML: https://www.w3.org/International/questions/qa-html-language-declarations
- W3C Internationalization, Language tags in HTML and XML: https://www.w3.org/International/articles/language-tags/
- IANA Language Subtag Registry: https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry
- MDN, `lang` global attribute: https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/lang
- W3C, WCAG 2.2 SC 3.1.1 Language of Page and 3.1.2 Language of Parts: https://www.w3.org/TR/WCAG22/

## Key facts
- **Always declare the page language with `lang` on the `<html>` element**, not on `<body>`. Screen readers, hyphenation, spell-check and font selection use it.
- Mark **inline passages in another language** with `lang` on the nearest element (`<span lang="es">`).
- Use **BCP 47** language tags from the IANA registry: `en`, `es`, and region subtags when they matter (`en-US`, `es-US`). Keep tags as short as is useful.
- **Don't use `<meta http-equiv="Content-Language">`** to declare the page language; use the `lang` attribute.
- **CSS can't declare language**; it can only select on it (`:lang(es)`).
- If an **attribute value and the element content are in different languages**, wrap the content in its own element with the other language: `<a href="/es" title="Spanish"><span lang="es">Español</span></a>`.
- In XHTML served as XML, use `xml:lang` too; plain HTML only needs `lang`.
- WCAG 3.1.1 (A): the page's default language is programmatically determined. 3.1.2 (AA): each passage in another language is marked.

## What this means for MiamiCoffeeShop
- On language switch, set `document.documentElement.lang = "en"` or `"es"`; the page title and every string change with it.
- The language switcher's label is written **in the target language** and marked: `<button lang="es">Español</button>` on the English page.
- Spanish dish names inside English copy ("Cafecito", "Pastelito de guayaba") are names of items, kept as-is; mark them `lang="es"` only in running sentences where a screen reader would mispronounce them.
