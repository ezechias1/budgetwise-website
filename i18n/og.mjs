// Makes the link-preview pictures (1200 x 630) in /og/ for each language.
// Only needed when the headline changes. Needs the "sharp" package and the
// Geist font installed on the computer, so it is not part of build.mjs:
//
//   npm i sharp && node i18n/og.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.SHARP_FROM || import.meta.url);
const sharp = require('sharp');

const TEXT = {
  en: { lines: [['Know what’s safe'], ['to spend until ', 'payday']], label: 'Safe to spend until payday', num: 'R8,148', note: 'Free while we test it in South Africa' },
  fr: { lines: [['Ce que vous pouvez'], ['dépenser jusqu’à', ''], ['la ', 'paie']], label: 'Disponible à dépenser jusqu’à la paie', num: 'R 8 148', note: 'Gratuit pendant nos tests en Afrique du Sud' },
  de: { lines: [['So viel kannst du'], ['bis zum ', 'Zahltag'], ['ausgeben']], label: 'Frei verfügbar bis zum Zahltag', num: 'R 8.148', note: 'Kostenlos, solange wir in Südafrika testen' },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const icon = readFileSync(join(ROOT, 'icons/icon-512.png')).toString('base64');

for (const [lang, t] of Object.entries(TEXT)) {
  // Headline lines: [plain text, green word]. Three lines at most.
  const top = t.lines.length === 3 ? 222 : 262;
  const head = t.lines
    .map(([plain, green = ''], i) => `<tspan x="72" y="${top + i * 82}">${esc(plain)}${green ? `<tspan fill="#4fe3a3">${esc(green)}</tspan>` : ''}</tspan>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0a0b0b"/>
  <rect x="760" y="0" width="440" height="630" fill="#0b1410"/>
  <line x1="760" y1="0" x2="760" y2="630" stroke="#4fe3a3" stroke-opacity="0.18"/>
  <image href="data:image/png;base64,${icon}" x="72" y="64" width="64" height="64"/>
  <text x="152" y="108" font-family="Geist" font-weight="600" font-size="34" fill="#eef1ee">BudgetWise</text>
  <text font-family="Geist" font-size="66" fill="#eef1ee" letter-spacing="-1.5">
    ${head}
  </text>
  <text x="72" y="540" font-family="Geist" font-size="28" fill="#9aa39e">${esc(t.note)}</text>
  <text x="800" y="270" font-family="Geist" font-size="24" fill="#9aa39e">${esc(t.label.length > 26 ? t.label.split(' ').slice(0, 3).join(' ') : t.label)}</text>
  ${t.label.length > 26 ? `<text x="800" y="302" font-family="Geist" font-size="24" fill="#9aa39e">${esc(t.label.split(' ').slice(3).join(' '))}</text>` : ''}
  <text x="800" y="400" font-family="Geist" font-size="96" fill="#4fe3a3" letter-spacing="-3">${esc(t.num)}</text>
  <text x="800" y="450" font-family="Geist" font-size="22" fill="#7d877f">${lang === 'en' ? 'An example month' : lang === 'fr' ? 'Un mois type' : 'Ein Beispielmonat'}</text>
</svg>`;
  const out = join(ROOT, 'og', `${lang}.png`);
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out);
  console.log('made', out);
}
