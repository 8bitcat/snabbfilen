// Granskningsbild till App Store Connect för Kompisgodis (js/core/kop.js typ 'folk'): personkortet → «Stunderna räcker inte»
// med godiset och dess pris, låtsad Capacitor/NativePurchases, 1242×2208 utan alfakanal (som onske-sv.png).
//   SMOKE_PORT=8788 node app/tools/kompis-snap.mjs   → app/store/iap/kompisgodis-sv.png
// Priset är bara ett låtsaspris för bilden – i spelet kommer det från Apple.
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = process.env.SMOKE_PORT || 8788;
const browser = await chromium.launch(), p = await (await browser.newContext({ viewport: { width: 621, height: 1104 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
p.on('pageerror', (e) => console.error('sidfel: ' + e.message));
await p.addInitScript(() => {
  window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
    getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, priceString: '$1.99' })) }),
    purchaseProduct: async () => { throw new Error('User cancelled'); }, restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }) } } };
  localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_hud', 'pix');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kim', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', top: 'tee', shirt: '#d85a8a', pants: '#2d3a5c', shoes: '#f2f2f2' } }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 780, money: 900, hunger: 80, energy: 80, lycka: 80, hygien: 80, home: 'lagenhet', jobs: {}, fridge: {}, earned: 0, folk: { v: 1, st: 1, p: { runa: { r: 50, m: 1, n: {} } } } }));
});
await p.goto(`http://localhost:${PORT}/index.html?nomenu&app=1&mobfill=1&world=snap${Date.now().toString(36)}`, { timeout: 90000 });
await p.waitForFunction(() => !!window.SF?.game); await p.evaluate(() => SF.go('city')); await p.waitForTimeout(2500);
await p.evaluate(async () => { document.querySelector('#toasts').innerHTML = ''; (await import('/js/core/folkapp.js')).openBrist(SF, 'runa', 'middag'); });
await p.waitForFunction(() => /\$1\.99/.test(document.querySelector('[data-kop]')?.textContent || '')); await p.waitForTimeout(500);
await p.screenshot({ path: path.join(ROT, 'app/store/iap/kompisgodis-sv.png'), omitBackground: false });
console.log('app/store/iap/kompisgodis-sv.png'); setTimeout(() => process.exit(0), 300); browser.close();
