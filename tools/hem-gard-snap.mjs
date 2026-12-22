// Bilder av husvagnens gårdsplätt (js/scenes/hem-gard.js via room.js), Playwright:
//   node tools/hem-gard-snap.mjs --port 8983 --tag fore --out tools/out/omritning
// Skriver <out>/v2-husvagn-gard-<tag>.png: husvagnen och toan, dag (12:00) och kväll (21:00) i ett rutnät 2×2
// (varje ruta 384×216 ×2), <out>/v2-husvagn-gard-z-<tag>.png: gården bakom toan förstorad ×4 (dag över, kväll under)
// och <out>/v2-husvagn-gard-fonster-<tag>.png: fönstret i husvagnen (utsikten viewTomt) ×6, dag och kväll.
// Mäter också hur lång tid bakgrunden tar att måla första gången (dag + kväll + natt, båda rummen).
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8983'), tag = arg('tag', 'efter'), out = arg('out', 'tools/out/omritning');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=hg${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 12 * 60, money: 500, hunger: 90, energy: 90, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
await page.waitForTimeout(900);

const res = await page.evaluate(async () => {
  const m = await import('/js/scenes/room.js');
  const S = window.SF;
  const t0 = performance.now();
  const shots = [];
  for (const night of [false, true]) for (const sub of [0, 1]) shots.push(m.renderHomePreview(S, 'husvagn', sub, { night }).canvas);
  const ms = performance.now() - t0;
  const grid = document.createElement('canvas'); grid.width = 384 * 4; grid.height = 216 * 4;
  const g = grid.getContext('2d'); g.imageSmoothingEnabled = false;
  shots.forEach((c, i) => g.drawImage(c, 0, 0, 384, 216, (i & 1) * 768, (i >> 1) * 432, 768, 432));
  // gården bakom toan, förstorad ×4 (dag över, kväll under)
  const z = document.createElement('canvas'); z.width = 260 * 4; z.height = 211 * 8;
  const zc = z.getContext('2d'); zc.imageSmoothingEnabled = false;
  zc.drawImage(shots[1], 124, 5, 260, 211, 0, 0, 1040, 844);
  zc.drawImage(shots[3], 124, 5, 260, 211, 0, 844, 1040, 844);
  // fönstret i husvagnen (utsikten) ×6
  const f = document.createElement('canvas'); f.width = 60 * 6 * 2; f.height = 50 * 6;
  const fc = f.getContext('2d'); fc.imageSmoothingEnabled = false;
  fc.drawImage(shots[0], 72, 8, 60, 50, 0, 0, 360, 300);
  fc.drawImage(shots[2], 72, 8, 60, 50, 360, 0, 360, 300);
  return { grid: grid.toDataURL('image/png'), z: z.toDataURL('image/png'), f: f.toDataURL('image/png'), ms };
});
const save = (name, url) => { fs.writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64')); console.log('→', `${out}/${name}`); };
save(`v2-husvagn-gard-${tag}.png`, res.grid);
save(`v2-husvagn-gard-z-${tag}.png`, res.z);
save(`v2-husvagn-gard-fonster-${tag}.png`, res.f);
console.log(`fyra förhandsbilder (målning + scen) på ${res.ms.toFixed(0)} ms`);

// bara bakgrunden: buildBg för husvagnen och toan, dag + kväll + natt, kall cache, fem varv
const bgMs = await page.evaluate(async () => {
  const m = await import('/js/scenes/room.js');
  const plans = [
    [{ wall: 0xd8ccb0, wallDk: 0x8c7c62, floorA: 0x9c8c70, floorB: 0x80705a, windows: [[84, 118]], view: 'tomt' }, 184],
    [{ bath: true, wall: 0xd8ccb0, wallDk: 0x8c7c62, floorA: 0x9c8c70, floorB: 0x80705a, windows: [], towels: [64], lamp: 'lysror', doors: { 0: 144 }, partition: 124 }, 124],
  ];
  const plan = { partition: 184, fixAt: 148, worn: 'husvagn', outside: 'gard', rooms: plans.map((p) => p[0]) };
  const times = [];
  for (let k = 0; k < 5; k++) {
    const t0 = performance.now();
    for (const [def, R] of plans) { const bg = m.buildBg(def, R, [], !def.bath, plan, false); bg(false); bg(true); bg('dark'); }
    times.push(performance.now() - t0);
  }
  return times;
});
console.log('buildBg husvagn + toa (dag, kväll, natt) ms per varv:', bgMs.map((t) => t.toFixed(1)).join(', '));
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
