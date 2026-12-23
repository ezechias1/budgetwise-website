// Builds the French (/fr/) and German (/de/) pages from the English pages,
// and writes each page's search and link-preview tags (see seo.mjs),
// sitemap.xml, robots.txt, llms.txt and llms-full.txt.
//
// English is the source. Edit the English .html files, add or change the
// matching lines in i18n/fr.mjs and i18n/de.mjs, then run:
//
//   node i18n/build.mjs
//
// The script also refreshes the language switch and the hreflang links in
// the English pages. It stops with a list of any English text that has no
// translation yet, so nothing goes live half translated.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import CONFIG from '../site.config.mjs';
import frRaw from './fr.mjs';
import deRaw from './de.mjs';
import { seoHead, robotsTxt, sitemapXml, llmsTxt, llmsFullTxt } from './seo.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = CONFIG.siteUrl.replace(/\/$/, '');
const APP = CONFIG.appUrl.replace(/\/$/, '');
const EMAIL = CONFIG.email;
const TODAY = new Date().toISOString().slice(0, 10);

// The dictionaries write {{SITE}}, {{APP}} and {{EMAIL}} instead of the real values.
const fill = (t) => t.replaceAll('{{SITE}}', SITE).replaceAll('{{APP}}', APP).replaceAll('{{EMAIL}}', EMAIL);
const fr = frRaw.map(([a, b]) => [fill(a), fill(b)]);
const de = deRaw.map(([a, b]) => [fill(a), fill(b)]);

// When site.config.mjs changes, swap the old values for the new ones in the English pages.
const LAST_FILE = join(dirname(fileURLToPath(import.meta.url)), '.site.json');
const last = existsSync(LAST_FILE) ? JSON.parse(readFileSync(LAST_FILE, 'utf8')) : { siteUrl: SITE, appUrl: APP, email: EMAIL };
const swapConfig = (html) =>
  html.replaceAll(last.siteUrl, SITE).replaceAll(last.appUrl, APP).replaceAll(last.email, EMAIL);
const PAGES = ['index.html', 'faq.html', 'privacy.html', 'terms.html'];
const LANGS = {
  en: { name: 'English', locale: 'en-ZA', og: 'en_ZA', dict: null },
  fr: { name: 'Français', locale: 'fr', og: 'fr_FR', dict: fr },
  de: { name: 'Deutsch', locale: 'de', og: 'de_DE', dict: de },
};
// Words that stay the same in every language (names, brands, codes).
const SAME = new Set([
  'BudgetWise', 'BudgetWise Junior', 'Pro', 'Beta', 'Corner Market', 'T', 'N', 'P',
  '9:41', 'Stitch', 'Supabase', 'Vercel', 'Google', 'Google Analytics', 'POPIA',
  'Transport', 'Junior', 'R18,400', 'R31,600', 'R7,074', 'R1,678', 'R1,500', 'R459',
  'R399', 'R820', 'R4,200', 'R1,480', 'R640', 'R500', 'R254', 'R582', 'R8,148',
  'R0', 'R79', 'R659', 'R0.00', 'R161.96', '1', '2', 'English', 'Français', 'Deutsch',
  'EN', 'FR', 'DE', 'BudgetWise · 9:00', 'Menu', 'Contact', 'Total', '14. Contact', 'Jul', 'Aug', 'Sep', 'Nov', 'Details ›', 'Supabase:', 'Vercel:', 'Google:',
]);

const pathFor = (lang, page) => {
  const base = lang === 'en' ? '/' : `/${lang}/`;
  return page === 'index.html' ? base : base + page;
};

const read = (p) => readFileSync(join(ROOT, p), 'utf8');

// Each page's "last changed" date only moves when its words change.
const LASTMOD_FILE = join(dirname(fileURLToPath(import.meta.url)), '.lastmod.json');
const lastmod = existsSync(LASTMOD_FILE) ? JSON.parse(readFileSync(LASTMOD_FILE, 'utf8')) : {};
function dated(path, html) {
  const hash = createHash('sha1').update(html.replace(/<!-- seo:head -->[\s\S]*?<!-- \/seo:head -->/, '')).digest('hex').slice(0, 12);
  if (!lastmod[path] || lastmod[path].hash !== hash) lastmod[path] = { hash, date: TODAY };
  return lastmod[path].date;
}

// ---------- shared pieces ----------

const SWITCH_LABEL = { en: 'Language', fr: 'Langue', de: 'Sprache' };
function langSwitch(lang, page) {
  const items = Object.entries(LANGS)
    .map(([l, v]) => {
      const cur = l === lang ? ' aria-current="page"' : '';
      return `<li><a href="${pathFor(l, page)}" hreflang="${l}" lang="${l}" data-lang="${l}"${cur}>${v.name}</a></li>`;
    })
    .join('');
  return (
    `<!-- i18n:switch -->\n` +
    `        <details class="lang-switch"><summary aria-label="${SWITCH_LABEL[lang]}: ${LANGS[lang].name}">` +
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>` +
    `${lang.toUpperCase()}</summary><ul>${items}</ul></details>\n` +
    `        <!-- /i18n:switch -->`
  );
}

function fillMarkers(html, lang, page) {
  return html.replace(/<!-- i18n:switch -->[\s\S]*?<!-- \/i18n:switch -->/, langSwitch(lang, page));
}

// Title, description, link previews, hreflang and structured data, made from the page itself.
function withHead(html, lang, page) {
  const path = pathFor(lang, page);
  const block = seoHead({
    html, lang, page, path, SITE, APP, EMAIL, LANGS, pathFor, decode,
    date: dated(path, html),
    t: (en) => (lang === 'en' ? en : lookup(LANGS[lang].dict, en, lang)),
  });
  return html.replace(/<!-- seo:head -->[\s\S]*?<!-- \/seo:head -->/, block);
}

// Translation of one exact English string (used for the structured data).
function lookup(dict, en, lang) {
  const hit = dict.find(([a]) => a === en || a.replace(/’/g, "'") === en);
  if (!hit) {
    missing.set(`${lang}  ${en}`, ['structured data']);
    return en;
  }
  return hit[1];
}

// ---------- text helpers ----------
const decode = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&rsquo;|&#39;/g, '’')
    .replace(/&middot;/g, '·')
    .replace(/&rsaquo;/g, '›')
    .replace(/&copy;/g, '©')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

// Visible text and readable attributes, used to find untranslated English.
function strings(html) {
  const out = [];
  const body = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  for (const m of body.matchAll(/>([^<>]+)</g)) {
    const t = decode(m[1]);
    if (t) out.push(t);
  }
  for (const m of body.matchAll(/\s(?:alt|aria-label|title)="([^"]*)"/g)) {
    const t = decode(m[1]);
    if (t) out.push(t);
  }
  for (const m of body.matchAll(/<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)" content="([^"]*)"/g)) {
    out.push(decode(m[1]));
  }
  return out;
}

// Rand amounts and receipt prices in the local number style.
function localNumbers(html, locale) {
  const nf = new Intl.NumberFormat(locale);
  const nf2 = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fix = (text) =>
    text
      .replace(/R(\d{1,3}(?:,\d{3})*)\.(\d{2})\b/g, (_, a, b) => 'R\u00a0' + nf2.format(Number(a.replace(/,/g, '') + '.' + b)))
      .replace(/R(\d{1,3}(?:,\d{3})+|\d+)(?!\d|[.,]\d)/g, (_, a) => 'R\u00a0' + nf.format(Number(a.replace(/,/g, ''))))
      .replace(/(^|[^\d.,R])(\d+)\.(\d{2})(?!\d)/g, (_, p, a, b) => p + nf2.format(Number(a + '.' + b)));
  const parts = html.split(/(<script[\s\S]*?<\/script>|<[^>]+>)/);
  return parts
    .map((part) => {
      if (part.startsWith('<script')) return part;
      if (part.startsWith('<')) return part.replace(/(aria-label|content)="([^"]*)"/g, (m, k, v) => `${k}="${fix(v)}"`);
      return fix(part);
    })
    .join('')
    // The giant hero figure keeps no space after R (in the mono font it shows as a wide gap).
    .replace(/(class="hf-num[^"]*"[^>]*>)R\u00a0/g, '$1R');
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function translate(html, dict) {
  // The English pages write apostrophes as entities; the dictionaries use ’.
  let out = html
    .replace(/&rsquo;|&#39;/g, '’')
    .replace(/&middot;/g, '·')
    .replace(/&rsaquo;/g, '›')
    .replace(/&copy;/g, '©')
    .replace(/&mdash;/g, '—');
  const entries = [...dict].sort((a, b) => b[0].length - a[0].length);
  for (const [en, tr] of entries) {
    const variants = new Set([en, en.replace(/’/g, "'"), en.replace(/&(?![a-z#]+;)/g, '&amp;')]);
    for (const v of variants) {
      // As a whole text node, a whole attribute value or a whole JSON string.
      out = out.replace(new RegExp(`>${escapeRe(v)}<`, 'g'), () => `>${tr}<`);
      out = out.replace(new RegExp(`"${escapeRe(v)}"`, 'g'), () => `"${tr.replace(/"/g, '&quot;')}"`);
    }
  }
  return out;
}

const LEGAL_NOTE = {
  fr: (page) => `<p class="updated">Cette traduction est là pour vous aider. En cas de différence, c’est la <a href="${pathFor('en', page)}" hreflang="en" data-lang="en">version anglaise</a> qui fait foi.</p>`,
  de: (page) => `<p class="updated">Diese Übersetzung soll dir helfen. Bei Abweichungen gilt die <a href="${pathFor('en', page)}" hreflang="en" data-lang="en">englische Fassung</a>.</p>`,
};

function build(lang, page, english) {
  const { dict, locale } = LANGS[lang];
  let html = fillMarkers(english, lang, page);

  // Same files, served from one folder down.
  html = html
    .replace(/<html lang="en">/, `<html lang="${lang}">`)
    .replace(/href="(style|legal|faq)\.css"/g, 'href="/$1.css"')
    .replace(/src="script\.js"/g, 'src="/script.js"')
    .replace(/href="index\.html"/g, `href="${pathFor(lang, 'index.html')}"`)
    ;

  html = translate(html, dict);
  html = localNumbers(html, locale);

  if (page === 'privacy.html' || page === 'terms.html') {
    html = html.replace(/(<p class="updated">[^<]*<\/p>)/, `$1\n        ${LEGAL_NOTE[lang](page)}`);
  }
  return withHead(html, lang, page);
}

// ---------- run ----------
const missing = new Map();
const built = { en: {}, fr: {}, de: {} };
for (const page of PAGES) {
  const english = withHead(fillMarkers(swapConfig(read(page)), 'en', page), 'en', page);
  writeFileSync(join(ROOT, page), english);
  built.en[page] = english;
  const englishStrings = new Set(strings(english));
  for (const l of ['fr', 'de']) strings(localNumbers(english, LANGS[l].locale)).forEach((s) => englishStrings.add(s));

  for (const lang of ['fr', 'de']) {
    const html = build(lang, page, english);
    built[lang][page] = html;
    for (const s of strings(html)) {
      if (englishStrings.has(s) && !SAME.has(s) && !/^[\d\s.,:%R/+-]*$/.test(s) && !s.includes('@')) {
        const key = `${lang}  ${s}`;
        missing.set(key, (missing.get(key) || []).concat(page));
      }
    }
    const file = join(ROOT, lang, page);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
}

// ---------- site files ----------
const ctx = { SITE, APP, EMAIL, LANGS, PAGES, pathFor, lastmod, decode, built };
writeFileSync(join(ROOT, 'robots.txt'), robotsTxt(ctx));
writeFileSync(join(ROOT, 'sitemap.xml'), sitemapXml(ctx));
const tpl = fill(read('i18n/llms.template.txt'));
writeFileSync(join(ROOT, 'llms.txt'), llmsTxt(ctx, tpl));
writeFileSync(join(ROOT, 'llms-full.txt'), llmsFullTxt(ctx, tpl));
writeFileSync(LASTMOD_FILE, JSON.stringify(lastmod, null, 2) + '\n');
writeFileSync(LAST_FILE, JSON.stringify({ siteUrl: SITE, appUrl: APP, email: EMAIL }, null, 2) + '\n');

if (missing.size) {
  console.error(`\n${missing.size} English text(s) still need a translation:\n`);
  for (const [k, pages] of missing) console.error(`  ${k}   (${[...new Set(pages)].join(', ')})`);
  process.exit(1);
}
console.log('Built /fr and /de pages, sitemap.xml, robots.txt, llms.txt and llms-full.txt. Nothing left untranslated.');
