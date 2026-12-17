// Skärmbilder i iPhone-mått för apprapportens ändringar (17 dec). Spelaren är «riktig» (navigator.webdriver = false),
// appen är låtsad (Capacitor + StoreKit) så att Butiken finns, och världen är egen.
//   node tools/rapport17-snap.mjs <namn> [--ny] [--dev l844|l932] [--meny] [--vanta 1500] [--js "<kod som körs i sidan>"]...
// Bilden hamnar i tools/out/r17-<namn>.png. Flera --js körs i tur och ordning med --vanta ms emellan.
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const namn = args[0] || 'bild';
const flagga = (f) => args.includes(f);
const varde = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const jsList = args.flatMap((a, i) => (a === '--js' ? [args[i + 1]] : []));
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const DEV = { l844: { width: 844, height: 390 }, l932: { width: 932, height: 430 } }[varde('--dev', 'l844')];
const vanta = +varde('--vanta', 1500);
const SKU = 'io.eightbitcat.pixelcity.';
const AVATAR = { name: 'Mira', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' };
const SAVE_MID = { v: 1, day: 12, min: 14 * 60, money: 3850, bank: 2200, hunger: 72, energy: 66, lycka: 70, home: 'lagenhet', fridge: { mjolk: 1 }, jobs: { burgare: 6, frukt: 3, flyg: 2 }, earned: 9400, mal: { rik: 'normal', lycka: 'normal', utb: 'normal', karr: 'normal' } };

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: DEV, screen: DEV, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' });
await ctx.addInitScript(({ SKU }) => {
  try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch { /* ok */ }
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases: {
    getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, description: '', price: 29, priceString: '29,00 kr', currencyCode: 'SEK' })) }),
    purchaseProduct: async () => { throw new Error('User cancelled'); },
    restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
  } } };
}, { SKU });
const ny = flagga('--ny');
await ctx.addInitScript(({ ny, AVATAR, SAVE_MID }) => {
  if (sessionStorage.getItem('__r17')) return;
  sessionStorage.setItem('__r17', '1');
  localStorage.clear();
  if (!ny) { localStorage.setItem('snabbfilen_avatar', JSON.stringify(AVATAR)); localStorage.setItem('snabbfilen_save1', JSON.stringify(SAVE_MID)); localStorage.setItem('snabbfilen_startguide', JSON.stringify({ on: false, fin: true, done: {} })); localStorage.setItem('snabbfilen_startguide_erbjuden', '1'); }
}, { ny, AVATAR, SAVE_MID });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?world=r17${Date.now().toString(36)}${flagga('--meny') ? '' : '&nomenu'}`, { timeout: 90000 });
await p.waitForFunction(() => !!window.SF, null, { timeout: 60000 });
await p.waitForTimeout(2500);
for (const js of jsList) { try { await p.evaluate(js); } catch (e) { console.log('js-fel:', e.message); } await p.waitForTimeout(vanta); }
await p.screenshot({ path: `tools/out/r17-${namn}.png` });
if (flagga('--matt')) console.log(JSON.stringify(await p.evaluate(() => ({ k: 844 / innerWidth, w: innerWidth, h: innerHeight }))));
if (errs.length) console.log('FEL:', errs.slice(0, 3).join(' | '));
console.log(`tools/out/r17-${namn}.png`);
await browser.close();
