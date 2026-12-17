# Languages (English, French, German)

English is the source. The French pages in `/fr/` and the German pages in `/de/`
are made from the English pages by a small script. Don't edit `/fr/` or `/de/` by hand.

## When you change English text

1. Edit the English `.html` file as usual.
2. In `i18n/fr.mjs` and `i18n/de.mjs`, add or change the line for that text:
   `['English text', 'Translated text'],`
3. Run `node i18n/build.mjs` (no install needed).
4. If it lists text that still needs a translation, add those lines and run it again.
   It only says "Nothing left untranslated" when every page is fully done.

Rules for translations:
- Write `&` as `&amp;`, and use « » (French) or „ “ (German) instead of `"`.
- If the English text has tags inside it (`<strong>`, `<em>`, a link), copy the
  whole thing with its tags and translate the words between them.
- Amounts like R8,148 are changed to the local style for you (R 8 148, R 8.148).
- French uses "vous". German uses "du", like the app.

## How a visitor gets their language

`middleware.js` runs on the English pages only:
1. A language picked with the switch (the `bw_lang` cookie) wins.
2. Otherwise the browser's language.
3. Otherwise the visitor's country (France, Belgium, francophone Africa → French;
   Germany, Austria, Switzerland → German).
4. Otherwise English.

Search engines and link previews are never redirected. Every page lists its other
languages (hreflang tags), and `sitemap.xml` lists all 12 addresses.

## Adding a language later

Add it to `LANGS` in `build.mjs`, make a new dictionary file, add it to
`SUPPORTED` and `COUNTRY_LANG` in `middleware.js`, and add its pages to `sitemap.xml`.
