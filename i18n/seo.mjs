// Search engine and AI tags for every page, plus robots.txt, sitemap.xml,
// llms.txt and llms-full.txt. Used by build.mjs; nothing here needs editing
// for a new domain (that lives in site.config.mjs).
//
// Only facts the website already states go in here. No ratings, reviews,
// user counts or prices beyond what the pages say.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (html, re) => (html.match(re) || [])[1] || '';

// The page's own title, description, h1 and FAQ questions.
export function readPage(html, decode) {
  const title = decode(attr(html, /<title>([\s\S]*?)<\/title>/));
  const description = decode(attr(html, /<meta name="description" content="([^"]*)"/));
  const h1 = decode(attr(html, /<h1[^>]*>([\s\S]*?)<\/h1>/));
  const faqs = [...html.matchAll(/<button class="faq-question"[^>]*>\s*<span>([\s\S]*?)<\/span>[\s\S]*?<div class="faq-answer"[^>]*>([\s\S]*?)<\/div>/g)].map(
    ([, q, a]) => ({ q: decode(q), a: decode(a.replace(/<\/p>\s*<p>/g, ' ')) }),
  );
  return { title, description, h1, faqs };
}

const OG_LOCALE = { en: 'en_ZA', fr: 'fr_FR', de: 'de_DE' };
const IN_LANG = { en: 'en-ZA', fr: 'fr', de: 'de' };

export function seoHead({ html, lang, page, path, SITE, APP, EMAIL, LANGS, pathFor, decode, date, t }) {
  const { title, description, h1, faqs } = readPage(html, decode);
  const url = SITE + path;
  const image = `${SITE}/og/${lang}.png`;
  const isLegal = page === 'privacy.html' || page === 'terms.html';

  const L = [];
  L.push(`<link rel="canonical" href="${url}">`);
  for (const l of Object.keys(LANGS)) L.push(`<link rel="alternate" hreflang="${l}" href="${SITE}${pathFor(l, page)}">`);
  L.push(`<link rel="alternate" hreflang="x-default" href="${SITE}${pathFor('en', page)}">`);
  L.push(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">`);
  L.push(`<meta property="og:type" content="website">`);
  L.push(`<meta property="og:site_name" content="BudgetWise">`);
  L.push(`<meta property="og:locale" content="${OG_LOCALE[lang]}">`);
  for (const l of Object.keys(LANGS)) if (l !== lang) L.push(`<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`);
  L.push(`<meta property="og:url" content="${url}">`);
  L.push(`<meta property="og:title" content="${esc(title)}">`);
  L.push(`<meta property="og:description" content="${esc(description)}">`);
  L.push(`<meta property="og:image" content="${image}">`);
  L.push(`<meta property="og:image:width" content="1200">`);
  L.push(`<meta property="og:image:height" content="630">`);
  L.push(`<meta property="og:image:alt" content="${esc(title)}">`);
  L.push(`<meta name="twitter:card" content="summary_large_image">`);
  L.push(`<meta name="twitter:title" content="${esc(title)}">`);
  L.push(`<meta name="twitter:description" content="${esc(description)}">`);
  L.push(`<meta name="twitter:image" content="${image}">`);
  L.push(`<link rel="manifest" href="/site.webmanifest">`);

  // ---------- structured data ----------
  const org = {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: 'BudgetWise',
    alternateName: 'BudgetWise Global',
    url: `${SITE}/`,
    logo: { '@type': 'ImageObject', url: `${SITE}/icons/icon-512.png`, width: 512, height: 512 },
    image: `${SITE}/icons/icon-512.png`,
    email: EMAIL,
    areaServed: 'ZA',
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: EMAIL, availableLanguage: ['en'] },
    sameAs: [
      'https://www.facebook.com/budgetwiseglobal',
      'https://www.instagram.com/budgetwiseglobal',
      'https://www.linkedin.com/company/budgetwiseglobal',
      'https://www.tiktok.com/@budgetwiseglobal',
      'https://x.com/budgetwiseglbl',
    ],
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: 'BudgetWise',
    alternateName: ['BudgetWise Global', 'budgetwiseglobal.com'],
    url: `${SITE}/`,
    publisher: { '@id': `${SITE}/#organization` },
    inLanguage: Object.keys(LANGS).map((l) => IN_LANG[l]),
  };
  const webpage = {
    '@type': page === 'faq.html' ? ['WebPage', 'FAQPage'] : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: IN_LANG[lang],
    isPartOf: { '@id': `${SITE}/#website` },
    primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 },
    dateModified: date,
  };
  if (page === 'index.html') webpage.about = { '@id': `${SITE}/#app` };
  if (page !== 'index.html') webpage.breadcrumb = { '@id': `${url}#breadcrumb` };
  if (page === 'faq.html') {
    webpage.mainEntity = faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    }));
  }
  const graph = [org, website, webpage];

  if (page !== 'index.html') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BudgetWise', item: SITE + pathFor(lang, 'index.html') },
        { '@type': 'ListItem', position: 2, name: h1, item: url },
      ],
    });
  }

  if (page === 'index.html') {
    graph.push({
      '@type': 'WebApplication',
      '@id': `${SITE}/#app`,
      name: 'BudgetWise',
      url: APP,
      installUrl: APP,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: t('Budgeting and personal finance'),
      operatingSystem: 'Web, Android, iOS',
      description: t(
        'BudgetWise is a budgeting app for South Africa. It shows what is safe to spend until payday after bills and savings, sends a reminder before each bill goes off, scans receipts, and lets a household budget together in Family mode. BudgetWise Junior, for teaching children about money, is coming soon.',
      ),
      inLanguage: 'en',
      countriesSupported: 'ZA',
      isAccessibleForFree: true,
      image: `${SITE}/icons/icon-512.png`,
      screenshot: image,
      publisher: { '@id': `${SITE}/#organization` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'ZAR',
        availability: 'https://schema.org/InStock',
        description: t('Free while BudgetWise is in pre-launch. Paid Pro plans are planned but not yet on sale.'),
      },
      featureList: [
        'Safe to spend until payday, after bills and savings',
        'Bills and payday, with reminders before each bill goes off',
        'Family mode: invite a partner, share bills, combined income',
        'Personal spending stays private in Family mode',
        'Expense tracking and quick add',
        'Receipt scanning',
        'Savings goals',
        'Monthly spending limits per category',
        'Spending tips based on your own spending',
        'Bank statement import (beta)',
        'Save expenses as PDF',
      ].map(t),
    });
  }

  // Legal pages: say which version counts.
  if (isLegal && lang !== 'en') webpage.isBasedOn = SITE + pathFor('en', page);

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
  L.push(`<script type="application/ld+json">\n${json}\n</script>`);
  return `<!-- seo:head -->\n  ${L.join('\n  ')}\n  <!-- /seo:head -->`;
}

// ---------- robots.txt ----------
// Search engines and AI answer engines are all welcome, so BudgetWise can be
// found and quoted correctly.
const BOTS = [
  ['Search engines', ['Googlebot', 'Bingbot', 'DuckDuckBot', 'Applebot', 'YandexBot']],
  ['AI search and answer engines', ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'DuckAssistBot', 'MistralAI-User', 'Amazonbot', 'meta-externalagent']],
  ['AI training (allowed, so models learn the right facts)', ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot']],
];
export function robotsTxt({ SITE }) {
  let out = 'User-agent: *\nAllow: /\n';
  for (const [label, bots] of BOTS) {
    out += `\n# ${label}\n`;
    for (const b of bots) out += `User-agent: ${b}\n`;
    out += 'Allow: /\n';
  }
  out += `\nSitemap: ${SITE}/sitemap.xml\n`;
  return out;
}

// ---------- sitemap.xml ----------
export function sitemapXml({ SITE, LANGS, PAGES, pathFor, lastmod }) {
  const PRIORITY = { 'index.html': '1.0', 'faq.html': '0.8', 'privacy.html': '0.3', 'terms.html': '0.3' };
  const FREQ = { 'index.html': 'weekly', 'faq.html': 'monthly', 'privacy.html': 'yearly', 'terms.html': 'yearly' };
  const urls = [];
  for (const page of PAGES) {
    const alts = Object.keys(LANGS)
      .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${pathFor(l, page)}"/>`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${pathFor('en', page)}"/>`)
      .join('\n');
    for (const l of Object.keys(LANGS)) {
      const path = pathFor(l, page);
      urls.push(
        `  <url>\n    <loc>${SITE}${path}</loc>\n${alts}\n    <lastmod>${lastmod[path]?.date}</lastmod>\n    <changefreq>${FREQ[page]}</changefreq>\n    <priority>${PRIORITY[page]}</priority>\n  </url>`,
      );
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

// ---------- llms.txt ----------
const LANG_NAME = { en: 'English', fr: 'French', de: 'German' };
function languages({ SITE, LANGS, pathFor }) {
  let s = '## Languages\n\nThe website is available in English, French and German. English is the\nmain version; the policy translations are for help only.\n\n';
  for (const l of Object.keys(LANGS)) {
    s += `- ${LANG_NAME[l]}: ${SITE}${pathFor(l, 'index.html')} (FAQs: ${SITE}${pathFor(l, 'faq.html')})\n`;
  }
  return s;
}

export function llmsTxt(ctx, template) {
  return `${template.trimEnd()}\n\n${languages(ctx)}\nFull text of all FAQs in every language: ${ctx.SITE}/llms-full.txt\n`;
}

// ---------- llms-full.txt ----------
export function llmsFullTxt(ctx, template) {
  const { LANGS, built, decode, SITE, pathFor } = ctx;
  let out = `${template.trimEnd()}\n\n${languages(ctx)}`;
  for (const l of Object.keys(LANGS)) {
    const { faqs, h1 } = readPage(built[l]['faq.html'], decode);
    out += `\n## ${h1} (${LANG_NAME[l]})\n\nSource: ${SITE}${pathFor(l, 'faq.html')}\n`;
    for (const { q, a } of faqs) out += `\n### ${q}\n\n${a}\n`;
  }
  return out;
}
