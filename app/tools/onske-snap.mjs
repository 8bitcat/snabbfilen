// Granskningsbild till App Store Connect för önskemålens hjärtan (js/core/onskemal.js, js/core/kop.js typ 'onske'):
// 💌 Önskemål → Kön med de tre valen 🥈 🥇 💎 utfällda, låtsad Capacitor/NativePurchases, 1242×2208 utan alfakanal (som onske-sv.png).
//   SMOKE_PORT=8788 node app/tools/onske-snap.mjs                → app/store/iap/onske-diamant-sv.png
//   … node app/tools/onske-snap.mjs prov                         → tools/out/diamant/ (kön med märkena och valen, 844×390 och 390×844)
// Priserna är bara låtsaspriser för bilden (dollarpriserna i app/tools/asc-iap.mjs) – i spelet kommer de från Apple.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = process.env.SMOKE_PORT || 8788, PROV = process.argv[2] === 'prov', SPRAK = process.argv[3] || 'sv';
const UT = path.join(ROT, PROV ? 'tools/out/diamant' : 'app/store/iap');
fs.mkdirSync(UT, { recursive: true });
const PRIS = { silver: '$3.99', guld: '$4.99', diamant: '$9.99' };
const KO = [
  { oid: 'b1', text: 'Hästar att rida på landet', namn: 'Leo', status: 'ko', hjartan: 4, mitt: true, t: 5, diamant: 1, guld: 0, silver: 1 },
  { oid: 'b2', text: 'En fyr vid havet', namn: 'Nani', status: 'byggs', hjartan: 3, mitt: false, t: 4, diamant: 0, guld: 2, silver: 0 },
  { oid: 'b3', text: 'Fler kläder', namn: '4EHIS', status: 'ko', hjartan: 6, mitt: false, t: 3, diamant: 0, guld: 0, silver: 1 },
  { oid: 'b4', text: 'En glassbil i parken', namn: '', status: 'ko', hjartan: 2, mitt: false, t: 2, diamant: 0, guld: 0, silver: 0 },
];
const browser = await chromium.launch();
async function bild({ w, h, skala, mobil, oppna, fil }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: skala, isMobile: !!mobil, hasTouch: !!mobil });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.error('sidfel: ' + e.message));
  await p.addInitScript((PRIS) => {
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, priceString: PRIS[id.split('.').pop()] || '$0.99' })) }),
      purchaseProduct: async () => { throw new Error('User cancelled'); },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
    localStorage.setItem('snabbfilen_tips_hus', '1');
  }, PRIS);
  await p.route('https://ow.test/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, ko: KO, mina: [], uppfyllda: [] }) }));
  await p.goto(`http://localhost:${PORT}/index.html?menu=1&app=1&mobfill=1&lang=${SPRAK}&kbkpush=https://ow.test&world=snap${Date.now().toString(36)}`, { timeout: 90000 });
  await p.waitForFunction(() => !!document.querySelector('[data-onskemal]'), null, { timeout: 90000 });
  await p.evaluate(() => document.querySelector('[data-onskemal]').click());
  await p.waitForFunction(() => !!document.querySelector('#modal [data-flik="ko"]'));
  await p.evaluate(() => document.querySelector('#modal [data-flik="ko"]').click());
  await p.waitForFunction(() => document.querySelectorAll('#modal .ow-kort').length === 4 && /\$9\.99/.test(document.querySelector('#modal [data-guld]')?.textContent || ''), null, { timeout: 30000 });
  if (oppna) {
    await p.evaluate((oid) => document.querySelector(`#modal [data-guld="${oid}"]`).click(), oppna);
    await p.waitForFunction(() => document.querySelectorAll('#modal [data-kopa]:not([disabled])').length === 3, null, { timeout: 30000 });
    await p.waitForTimeout(400);
    // hela kortet i bild om det får plats, annars valen
    await p.evaluate(() => { const y = document.querySelector('#modal .ow-yta'), g = y.querySelector('.ow-guld'), k = g.closest('.ow-kort'); (k.offsetHeight <= y.clientHeight ? k : g).scrollIntoView({ block: 'end' }); });
  }
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(UT, fil) });
  console.log(path.join(UT, fil));
  await ctx.close();
}
if (PROV) {
  await bild({ w: 390, h: 844, skala: 2, mobil: true, fil: `ko-390-${SPRAK}.png` });
  await bild({ w: 390, h: 844, skala: 2, mobil: true, oppna: 'b1', fil: `val-390-${SPRAK}.png` });
  await bild({ w: 844, h: 390, skala: 3, mobil: true, fil: `ko-844-${SPRAK}.png` });
  await bild({ w: 844, h: 390, skala: 3, mobil: true, oppna: 'b1', fil: `val-844-${SPRAK}.png` });
} else await bild({ w: 621, h: 1104, skala: 2, mobil: true, oppna: 'b4', fil: `onske-diamant-${SPRAK}.png` });
await browser.close();
