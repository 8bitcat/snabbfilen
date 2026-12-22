// Granskningsbilder till App Store Connect för de särskilda djuren (engångsköpen djur.ponny/.ara/.skoldpadda, asc-iap.mjs):
// en bild per köp i 1242×2208, byggd av skärmbilder ur spelet (844×390, förstorade utan utjämning):
//   överst Butikens 🐾 Djur-flik med varan markerad, sedan djuret hemma i Pet mode, och sist djuret på nära håll.
// Låtsad Capacitor/NativePurchases som i tools/kopdjur-test.mjs, så att priserna syns och köpet går igenom.
//   node app/tools/butik-snap-kopdjur.mjs [sv]   → app/store/iap/djur-<djur>-<lang>.png   (servern: SMOKE_PORT)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788, UT = path.resolve('app/store/iap');
fs.mkdirSync(UT, { recursive: true });
const SKU = 'io.eightbitcat.pixelcity.';
const DJUR = [['ponny', 'djur-ponny'], ['ara', 'djur-ara'], ['skoldpadda', 'djur-skoldpadda']];
const browser = await chromium.launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sida(lang, purchases, kop = null) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const p = await ctx.newPage();
  await p.addInitScript(({ purchases }) => {
    const pris = (id) => (/djur\.(ponny|ara|skoldpadda)$/.test(id) ? 29 : /hjartan1500/.test(id) ? 79 : /hjartan500|start/.test(id) ? 39 : /hjartan100/.test(id) ? 12 : /dumpling/.test(id) ? 19 : 29);
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, description: '', price: pris(id), priceString: `${pris(id)},00 kr`, currencyCode: 'SEK' })) }),
      purchaseProduct: async () => { throw new Error('User cancelled'); },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases }), addListener: async () => ({ remove() {} }),
    } } };
  }, { purchases });
  await p.goto(`http://localhost:${PORT}/index.html?menu&petzoom&lang=${lang}&world=kds${Date.now().toString(36)}`);
  await p.evaluate((kop) => { localStorage.clear(); if (kop) localStorage.setItem('snabbfilen_kop', JSON.stringify(kop)); }, kop);
  await p.reload();
  await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
  await p.evaluate(() => { document.querySelector('#menu')?.classList.add('hidden'); window.SF.attract = false; });
  return { ctx, p };
}
const tyst = (p) => p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; });

for (const lang of (process.argv[2] || 'sv').split(',')) {
  for (const [namn, id] of DJUR) {
    // 1) Butiken: Djur-fliken med varan först och markerad (inte köpt än)
    const A = await sida(lang, []);
    await A.p.evaluate(async () => {
      const L = await import('/js/pets/petmode-lager.js'); L.pmStore().sett.intro = 1;
      L.pmAdoptera({ species: 'katt', breed: 'rodkatt', sex: 'hona', namn: 'Sigge' });
      window.SF.go('petaffar', {});
    });
    await A.p.waitForFunction(() => window.SF?.sceneName === 'petaffar' && !!window.SF.scene?._debug, null, { timeout: 15000 });
    await sleep(500);
    await A.p.evaluate((id) => window.SF.openButik({ bara: 'djur', visa: [id] }), id);
    await A.p.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) [data-kop]:not([disabled])').length >= 10, null, { timeout: 8000 });
    await sleep(300); await tyst(A.p);
    const butik = await A.p.screenshot();
    await A.ctx.close();
    // 2) köpt: djuret flyttar in i Pet mode
    const tx = { transactionId: 'tx-' + namn, productIdentifier: SKU + id.replace('-', '.'), purchaseDate: '2026-12-22T08:00:00Z' };
    const B = await sida(lang, [tx], { v: 1, husdjur: [id], tx: [tx.transactionId] });   // (som efter köpet)
    await B.p.evaluate(() => window.SF.go('petmode'));
    await B.p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 15000 });
    await sleep(600);
    await B.p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
    await sleep(4500);
    await B.p.evaluate((id) => { const d = window.SF.scene._debug, q = d.store().djur.find((x) => x.kop === id); d.stilla(q.id, 'right'); const r = d.rt(q.id); if (r) { r.anim = 'idle'; r.spel = null; } }, id);   // (stilla, åt höger)
    await sleep(400); await tyst(B.p);
    const hem = await B.p.screenshot();
    const pos = await B.p.evaluate((id) => { const d = window.SF.scene._debug, q = d.store().djur.find((x) => x.kop === id), r = d.rt(q.id), z = d.zoom(); const R = document.querySelector('#scene').getBoundingClientRect(), k = R.width / z.vw; return { x: R.left + r.sx * z.Z * k, y: R.top + (r.sy - z.camY) * z.Z * k }; }, id);   // (scenens punkter → skärmens)
    await B.ctx.close();
    // 3) sätt ihop: 1242×2208
    const W = 1242, s = W / 844, h1 = Math.round(390 * s);
    const cw = 300, ch = 190, cx = Math.max(0, Math.min(844 - cw, Math.round(pos.x - cw / 2))), cy = Math.max(0, Math.min(390 - ch, Math.round(pos.y - ch * 0.62)));
    const ns = W / cw, h3 = Math.round(ch * ns), gap = Math.round((2208 - 2 * h1 - h3) / 4);
    const b64 = (b) => 'data:image/png;base64,' + b.toString('base64');
    const C = await browser.newContext({ viewport: { width: W, height: 2208 } });
    const q = await C.newPage();
    await q.setContent(`<!doctype html><html><body style="margin:0;background:#17151a;width:${W}px;height:2208px;overflow:hidden;position:relative">
      <img src="${b64(butik)}" style="position:absolute;left:0;top:${gap}px;width:${W}px;height:${h1}px;image-rendering:pixelated">
      <img src="${b64(hem)}" style="position:absolute;left:0;top:${2 * gap + h1}px;width:${W}px;height:${h1}px;image-rendering:pixelated">
      <div style="position:absolute;left:0;top:${3 * gap + 2 * h1}px;width:${W}px;height:${h3}px;overflow:hidden">
        <img src="${b64(hem)}" style="position:absolute;left:${-cx * ns}px;top:${-cy * ns}px;width:${844 * ns}px;height:${390 * ns}px;image-rendering:pixelated"></div>
    </body></html>`);
    await sleep(300);
    const fil = path.join(UT, `djur-${namn}-${lang}.png`);
    await q.screenshot({ path: fil });
    await C.close();
    console.log(path.relative(process.cwd(), fil));
  }
}
await browser.close();
