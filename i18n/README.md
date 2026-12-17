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

## Search and AI tags (made by the build)

`node i18n/build.mjs` also writes, for every page in every language, the part of
`<head>` between `<!-- seo:head -->` and `<!-- /seo:head -->`: the main address
(canonical), the other languages, link previews (Open Graph and X/Twitter, with
the picture in `og/`) and the structured data search engines and AI read (JSON-LD).
It takes the title, description and FAQ questions from the page itself.

It also writes `sitemap.xml`, `robots.txt`, `llms.txt` (a short summary for AI)
and `llms-full.txt` (every FAQ in every language). Don't edit those by hand: edit
`i18n/seo.mjs` or `i18n/llms.template.txt` and run the build again.

## Moving to a new domain

Change `siteUrl` in `site.config.mjs` (and `email` once the work address exists),
then run `node i18n/build.mjs`. Every page, the sitemap, robots.txt and llms.txt
switch to the new address. `i18n/.site.json` remembers the old values so the
English pages are updated too.

## Preview pictures

`og/en.png`, `og/fr.png` and `og/de.png` are made by `node i18n/og.mjs`
(needs the `sharp` package). Run it again after changing the words in it.

## Adding a language later

Add it to `LANGS` in `build.mjs` and `OG_LOCALE`/`IN_LANG`/`LANG_NAME` in `seo.mjs`,
make a new dictionary file and preview picture, and add it to `SUPPORTED` and
`COUNTRY_LANG` in `middleware.js`. The sitemap picks it up by itself.
