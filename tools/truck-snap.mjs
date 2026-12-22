// 🚚 Bilder av foodtruckens lucka på varje plats (parken, downtown, förorten), dag och kväll, för att jämföra
// utsikten före och efter en omritning. Samma kunder (seedad slump) och samma vinkel varje gång.
//   SMOKE_PORT=8788 node tools/truck-snap.mjs <suffix> [parken downtown fororten]
//   → tools/out/omritning/truck-<plats>[-kvall]-<suffix>.png  (+ tid för första ritningen i konsolen)
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const suffix = process.argv[2] || 'snap';
const platser = process.argv.slice(3).length ? process.argv.slice(3) : ['parken', 'downtown', 'fororten'];
fs.mkdirSync('tools/out/omritning', { recursive: true });
const SAVE = { v: 1, day: 3, min: 12 * 60, money: 20000, hunger: 80, energy: 100, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false };
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1152, height: 648 }, deviceScaleFactor: 1.5 });
await ctx.addInitScript((SAVE) => {
  let s = 12345; Math.random = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  if (sessionStorage.getItem('__ts')) return;
  sessionStorage.setItem('__ts', '1'); localStorage.clear();
  localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Anna', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify(SAVE));
  localStorage.setItem('snabbfilen_startguide', JSON.stringify({ on: false, fin: true, done: {} })); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
}, SAVE);
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=ts${Date.now().toString(36)}`, { timeout: 90000 });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
await p.waitForTimeout(1500);
for (const plats of platser) for (const kvall of [false, true]) {
  const ms = await p.evaluate(({ plats, kvall }) => {
    const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = '';
    const g = window.SF.game;
    g.truck = { plats, priser: 'vanlig', uppg: ['grill', 'taco', 'glass'], personal: [], rykte: 2, kopt: 1, sald: 0, logg: [] };
    g.min = kvall ? 19 * 60 + 30 : 12 * 60;
    window.SF.go('jobbtruck', { onDone: () => {} });
    const c = document.createElement('canvas'); c.width = 1152; c.height = 648;
    const t0 = performance.now();
    window.SF.scene.draw(c.getContext('2d'));          // första ritningen målar utsikten (cachas sedan)
    return performance.now() - t0;
  }, { plats, kvall });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const d = window.SF.scene._debug; d.force(['burgare', 'dricka']); d.force(['taco']); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelector('#toasts')?.replaceChildren(); });
  const fil = `tools/out/omritning/truck-${plats}${kvall ? '-kvall' : ''}-${suffix}.png`;
  // spelets egen bild (A.pxs device-px per spelpixel) skalad till exakt 3× med närmaste granne
  const url = await p.evaluate(() => {
    const src = document.querySelector('#scene'), s = window.SF.pxs || Math.round(src.width / 384);
    const c = document.createElement('canvas'); c.width = 1152; c.height = 648;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, 384 * s, 216 * s, 0, 0, 1152, 648);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${fil}  (scenstart ${ms.toFixed(0)} ms)`);
}
if (errs.length) console.log('sidfel:', [...new Set(errs)].slice(0, 5).join(' | '));
await browser.close();
