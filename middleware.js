// Vercel Routing Middleware: sends a first-time visitor to the French or
// German page when that is their language. It only runs on the English pages.
//
// Order:
//   1. A language the visitor picked with the switch (bw_lang cookie) wins.
//   2. Otherwise the browser's language (Accept-Language).
//   3. Otherwise the visitor's country (Vercel's x-vercel-ip-country header).
//   4. Otherwise English stays.
// Search engines and link previews are never redirected, so each language
// keeps its own address in search results.

export const config = {
  runtime: 'nodejs',
  matcher: ['/', '/index.html', '/faq.html', '/privacy.html', '/terms.html'],
};

const SUPPORTED = ['en', 'fr', 'de'];

const COUNTRY_LANG = {
  // French
  FR: 'fr', BE: 'fr', LU: 'fr', MC: 'fr', SN: 'fr', CI: 'fr', CM: 'fr', CD: 'fr',
  CG: 'fr', GA: 'fr', ML: 'fr', BF: 'fr', NE: 'fr', TG: 'fr', BJ: 'fr', MG: 'fr',
  HT: 'fr', GN: 'fr', TD: 'fr', CF: 'fr', DJ: 'fr', KM: 'fr', RE: 'fr', GP: 'fr',
  MQ: 'fr', GF: 'fr', YT: 'fr', PF: 'fr', NC: 'fr',
  // German
  DE: 'de', AT: 'de', LI: 'de', CH: 'de',
};

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|google|bing|yandex|baidu|duckduck|perplexity|gpt|claude|anthropic|facebookexternalhit|whatsapp|telegram|discord|slack|linkedin|twitter|embedly|pinterest|applebot/i;

// Let the request carry on to the normal page. The x-bw-lang header says why
// (handy when checking the site), for example "en; browser" or "en; bot".
const next = (why) =>
  new Response(null, { headers: { 'x-middleware-next': '1', 'x-bw-lang': why } });

function fromAcceptLanguage(header) {
  if (!header) return null;
  const langs = header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { lang: tag.trim().toLowerCase().split('-')[0], q: q ? parseFloat(q.split('=')[1]) || 0 : 1 };
    })
    .filter((l) => l.lang && l.q > 0)
    .sort((a, b) => b.q - a.q);
  const hit = langs.find((l) => SUPPORTED.includes(l.lang));
  return hit ? hit.lang : null;
}

export default function middleware(request) {
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return next('en; bot');

  const cookie = request.headers.get('cookie') || '';
  const picked = (cookie.match(/(?:^|;\s*)bw_lang=(en|fr|de)\b/) || [])[1];

  const browser = fromAcceptLanguage(request.headers.get('accept-language'));
  const country = COUNTRY_LANG[(request.headers.get('x-vercel-ip-country') || '').toUpperCase()];
  const lang = picked || browser || country || 'en';
  const why = picked ? 'switch' : browser ? 'browser' : country ? 'country' : 'default';

  if (lang === 'en') return next(`en; ${why}`);

  const url = new URL(request.url);
  const page = url.pathname === '/' || url.pathname === '/index.html' ? '' : url.pathname.slice(1);
  url.pathname = `/${lang}/${page}`;

  return new Response(null, {
    status: 307,
    headers: {
      Location: url.toString(),
      Vary: 'Accept-Language, Cookie',
      'x-bw-lang': `${lang}; ${why}`,
      'Cache-Control': 'private, no-store',
    },
  });
}
