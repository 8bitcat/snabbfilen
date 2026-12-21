// Bilder av MATCHDAGEN (js/scenes/matchdag.js + js/arenan/match.js) i riktiga spelet: dag, kväll, natt och jubel,
// samt ett förstorat utsnitt av läktaren. Mäter också hur lång tid första ritningen av bakgrunden tar.
//   node tools/matchdag-snap.mjs --port 8957 --out tools/out/omritning --tag fore
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/omritning'), tag = arg('tag', 'efter');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|favicon/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=md${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 15 * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(900);
await page.evaluate(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });

// första ritningen av bakgrunden (nya nycklar varje gång, så cachen inte hjälper)
const tid = await page.evaluate(async () => {
  const M = await import('/js/arenan/match.js');
  const ms = [];
  for (let i = 0; i < 6; i++) { const t0 = performance.now(); M.paintMatchBg(i % 3, { kort: 'Z' + i + Math.random() }); ms.push(performance.now() - t0); }
  let fig = null;
  try {   // supportrarnas figurer (finns bara efter omritningen): 66 nya figurer i vilopose
    const F = await import('/js/arenan/match-publik.js'), t0 = performance.now();
    for (let i = 0; i < 66; i++) F.publikBild(9000 + i + Math.random(), F.utseende(i % 22, (i / 22) | 0), 'rest');
    fig = +(performance.now() - t0).toFixed(1);
  } catch { /* före omritningen */ }
  return { bg: ms.map((v) => +v.toFixed(1)), fig };
});
console.log('paintMatchBg ms (dag, kväll, natt, ×2):', tid.bg.join(' '), '· 66 supporterfigurer ms:', tid.fig ?? '–');

const snap = async (namn) => {
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${namn}.png`, Buffer.from(url.split(',')[1], 'base64'));
};
const stall = (h) => page.evaluate((h) => { const S = window.SF; S.game.min = h * 60; }, h);
await stall(15);
await page.evaluate(() => { const S = window.SF; S.go('matchdag'); });
await page.waitForFunction(() => window.SF.sceneName === 'matchdag' && !!window.SF.scene?._debug?.state, null, { timeout: 15000 });
await page.waitForTimeout(800);
await page.evaluate(() => { const S = window.SF; window.__h = 15; const keep = () => { S.game.min = window.__h * 60; requestAnimationFrame(keep); }; keep(); S.scene._debug.force('sjung'); });
await page.waitForTimeout(300);
await snap(`matchdag-${tag}`);
// läktaren förstorad (utsnitt), görs i sidan med heltalsskala
const zoom = async (namn, x, y, w, h, k) => {
  const url = await page.evaluate(([x, y, w, h, k]) => {
    const src = document.querySelector('#scene'), s = src.width / 384;
    const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(src, x * s, y * s, w * s, h * s, 0, 0, w * k, h * k); return c.toDataURL('image/png');
  }, [x, y, w, h, k]);
  fs.writeFileSync(`${out}/${namn}.png`, Buffer.from(url.split(',')[1], 'base64'));
};
await zoom(`matchdag-z-${tag}`, 0, 112, 192, 82, 4);
await zoom(`matchdag-bortre-${tag}`, 30, 0, 160, 60, 5);
await page.evaluate(() => { window.__h = 18.5; }); await page.waitForTimeout(300); await snap(`matchdag-kvall-${tag}`);
await page.evaluate(() => { window.__h = 21; }); await page.waitForTimeout(300); await snap(`matchdag-natt-${tag}`);
await page.evaluate(() => { window.__h = 15; window.SF.scene._debug.stamning(100); window.SF.scene._debug.anfall('kbk'); });
for (let k = 0; k < 15; k++) { await page.waitForTimeout(120); if ((await page.evaluate(() => window.SF.scene._debug.state().S.kbk)) > 0) break; await page.evaluate(() => window.SF.scene._debug.anfall('kbk')); }
await page.waitForTimeout(500);
await snap(`matchdag-jubel-${tag}`);
await page.evaluate(() => { window.SF.scene._debug.force('vagen'); window.SF.scene._debug.press('vagen'); });
await page.waitForTimeout(550);
await snap(`matchdag-vagen-${tag}`);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
