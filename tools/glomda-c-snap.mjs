// Bilder av STORMARKNADEN och KLÄDBUTIKEN (alla tre planen) i telefonens mått 844×390 (dpr 2,
// mobilfyllning), panoramarutor av hela bakgrunden att granska omritningen på, och tiden för
// första målningen (modulen laddas om med tom cache, median av 7).
//   node tools/glomda-c-snap.mjs --port 8853 --tag fore   (eller --tag efter) [--only mat|klader]
//   [--suffix -fore]  mät filerna <namn>-fore.js i stället (gamla koden bredvid den nya)
// Telefonbilder: <out>/<matbutik|klader-plan1|klader-plan2|klader-plan3>-<tag>.png
// Granskning:    <rev>/<namn>-<i>-<tag>.png (scenens canvas)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8853'), tag = arg('tag', 'efter');
const out = arg('out', 'C:/GamesProjects/snabbfilen/tools/out/glomda/efter');
const rev = arg('rev', 'tools/out/glomda-c');
const only = arg('only', ''), suffix = arg('suffix', ''), shots = arg('shots', '1') === '1';
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(rev, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|WebSocket/i.test(m.text()) && errs.push(m.text()));
await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; });
await page.goto(`http://localhost:${port}/index.html?nomenu&mobfill&world=gc${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-gc', name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 12 * 60 + 5, money: 5000, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] } }));
});
await page.reload().catch(() => {});
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(1200);
await page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await page.evaluate(() => { const S = window.SF; const keep = () => { S.game.min = 12 * 60 + 5; requestAnimationFrame(keep); }; keep(); });

// första målningen: modulen laddas om (tom cache) och bakgrunden målas – median av 7
const matt = await page.evaluate(async (suffix) => {
  const med = async (fn) => { const r = []; for (let i = 0; i < 7; i++) r.push(await fn(i)); r.sort((a, b) => a - b); return Math.round(r[3] * 10) / 10; };
  const S = window.SF, res = {};
  // stormarknaden: hela art() (bakgrunden + alla förmålade saker) via makeShopMat i en ny modul
  res.mat = await med(async (i) => { const m = await import(`/js/scenes/shop-mat${suffix}.js?m=${Date.now()}${i}`); const t0 = performance.now(); m.makeShopMat(S, {}); return performance.now() - t0; });
  for (const [k, fil, fn] of [['klader1', 'paint', 'paintFloor1'], ['klader2', 'paint', 'paintFloor2'], ['klader3', 'jul', 'paintFloor3']]) {
    res[k] = await med(async (i) => { const m = await import(`/js/scenes/klader/${fil}${suffix}.js?m=${Date.now()}${i}`); const t0 = performance.now(); m[fn](); return performance.now() - t0; });
  }
  return res;
}, suffix);

await page.addStyleTag({ content: '.toast, #toasts { display: none !important; }' });
const saveUrl = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
const sceneShot = () => page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));

if (shots && (!only || only === 'mat')) {
  await page.evaluate(() => window.SF.go('mat'));
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/matbutik-${tag}.png` });
  for (const [i, [x, y]] of [[0, 0], [380, 0], [0, 184], [380, 184]].entries()) {
    await page.evaluate(([x, y]) => window.SF.scene._debug.lockCam(x, y), [x, y]);
    await page.waitForTimeout(350);
    saveUrl(`${rev}/mat-${i}-${tag}.png`, await sceneShot());
  }
  await page.evaluate(() => window.SF.scene._debug.lockCam(null));
  await page.evaluate(() => window.SF.go('city'));
  await page.waitForTimeout(500);
}
if (shots && (!only || only === 'klader')) {
  await page.evaluate(() => window.SF.go('klader'));
  for (const n of [1, 2, 3]) {
    if (n > 1) await page.evaluate((n) => window.SF.scene._debug.goFloor(n), n);
    await page.waitForTimeout(5500);   // våningsskylten hinner försvinna
    await page.screenshot({ path: `${out}/klader-plan${n}-${tag}.png` });
    const W = n === 2 ? 1440 : 1280;
    for (let x = 0, i = 0; x < W; x += 380, i++) {
      await page.evaluate((x) => window.SF.scene._debug.lockCam(x), x);
      await page.waitForTimeout(300);
      saveUrl(`${rev}/klader${n}-${i}-${tag}.png`, await sceneShot());
    }
    await page.evaluate(() => window.SF.scene._debug.lockCam(null));
  }
}
console.log('första målningen (median ms, tom cache):', JSON.stringify(matt));
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
