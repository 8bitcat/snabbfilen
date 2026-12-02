// Granskningsbild till App Store Connect för pet mode-köpen (asc-iap.mjs bild <fil> djur.): djuraffären med
// 🛍️ Butiken öppen och de tio paketen, med låtsad Capacitor/NativePurchases så att priserna syns.
//   node app/tools/butik-snap-djur.mjs [sv]      → app/store/iap/djur-<lang>-2208x1242.jpg   (servern: SMOKE_PORT)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788, UT = path.resolve('app/store/iap');
fs.mkdirSync(UT, { recursive: true });
const SKU = 'io.eightbitcat.pixelcity.';
const PRIS = { 'djur.hjartan100': 12, 'djur.hjartan500': 39, 'djur.hjartan1500': 79, 'djur.lekplats': 29, 'djur.tag': 29, 'djur.dumpling': 19, 'djur.katt': 29, 'djur.hund': 29, 'djur.akvarium': 29, 'djur.start': 39 };
const browser = await chromium.launch();
for (const lang of (process.argv[2] || 'sv').split(',')) {
  const ctx = await browser.newContext({ viewport: { width: 1104, height: 621 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.addInitScript(({ SKU, PRIS }) => {
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, description: '', price: PRIS[id.slice(SKU.length)] || 29, priceString: `${PRIS[id.slice(SKU.length)] || 29},00 kr`, currencyCode: 'SEK' })) }),
      purchaseProduct: async () => { throw new Error('User cancelled'); },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
  }, { SKU, PRIS });
  await p.goto(`http://localhost:${PORT}/index.html?menu&lang=${lang}&world=snap${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); });
  await p.reload();
  await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
  await p.evaluate(async () => {
    document.querySelector('#menu')?.classList.add('hidden'); window.SF.attract = false;
    const L = await import('/js/pets/petmode-lager.js'); const S = L.pmStore(); S.sett.intro = 1;
    L.pmAdoptera({ species: 'katt', breed: 'rodkatt', sex: 'hona', namn: 'Sigge' });
    window.SF.go('petaffar', {});
  });
  await p.waitForFunction(() => window.SF?.sceneName === 'petaffar' && !!window.SF.scene?._debug, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  await p.evaluate(() => window.SF.openButik({ bara: 'djur' }));
  await p.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) [data-kop]:not([disabled])').length >= 10, null, { timeout: 8000 });
  await p.waitForTimeout(300);
  const fil = path.join(UT, `djur-${lang}-2208x1242.jpg`);
  await p.screenshot({ path: fil, type: 'jpeg', quality: 92 });
  console.log(path.relative(process.cwd(), fil));
  await ctx.close();
}
await browser.close();
