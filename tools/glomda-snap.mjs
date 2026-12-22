// Före- och efterbilder av startbostäderna och badrummen (omritningen av «de glömda» platserna), Playwright:
//   node tools/glomda-snap.mjs --port 8852 --tag fore --out C:/GamesProjects/snabbfilen/tools/out/glomda/efter [--z tools/out/glomda-z] [--platser husvagn,rum]
// Skriver <out>/<plats>-<tag>.png: spelet i 844×390 (iPhone i liggande läge, dpr 2) med samma utsnitt varje gång,
// och (med --z) en förstorad förhandsbild ×3 av hela delrummet, dag över och kväll under, för granskning.
// Mäter också hur lång tid första målningen tar (renderHomePreview dag + kväll, kall cache, median av fem varv).
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8852'), tag = arg('tag', 'efter'), out = arg('out', 'tools/out/glomda'), zdir = arg('z', null);
// plats → [bostad, delrum]
const ALLA = {
  husvagn: ['husvagn', 0], 'husvagn-toa': ['husvagn', 1], rum: ['rum', 0], hoghus: ['hoghus', 0],
  'bad-rum': ['rum', 1], 'bad-hoghus': ['hoghus', 1], 'bad-lagenhet': ['lagenhet', 2], 'bad-radhus': ['radhus', 2],
  'bad-villa': ['villa', 3], 'bad-gard': ['gard', 3], 'bad-takvaning': ['takvaning', 3],
};
const platser = arg('platser', Object.keys(ALLA).join(',')).split(',');
fs.mkdirSync(out, { recursive: true });
if (zdir) fs.mkdirSync(zdir, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=gl${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'short', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 12 * 60 + 4, money: 5000, hunger: 90, energy: 90, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game && window.SF.sceneName === 'room', null, { timeout: 20000 });
await page.addStyleTag({ content: '#toasts, .toast, .dlg-wrap, .modal-bg { display: none !important; }' });
await page.waitForTimeout(800);

const tider = {};
for (const p of platser) {
  const [home, sub] = ALLA[p];
  await page.evaluate(({ home, sub }) => {
    const A = window.SF, g = A.game;
    g.home = home; g.min = 12 * 60 + 4; g.deco = {}; g.save();
    A.roomSub = sub; A.go('city'); A.roomSub = sub; A.go('room');
  }, { home, sub });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${p}-${tag}.png` });
  console.log('→', `${out}/${p}-${tag}.png`);
  const r = await page.evaluate(async ({ home, sub, z }) => {
    const m = await import('/js/scenes/room.js');
    const S = window.SF;
    const ms = [];
    let dag, kvall;
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      dag = m.renderHomePreview(S, home, sub, { night: false }).canvas;
      kvall = m.renderHomePreview(S, home, sub, { night: true }).canvas;
      ms.push(performance.now() - t0);
    }
    ms.sort((a, b) => a - b);
    let url = null;
    if (z) {
      const w = dag.width, c = document.createElement('canvas'); c.width = w * 3; c.height = 216 * 6;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      x.drawImage(dag, 0, 0, w * 3, 648); x.drawImage(kvall, 0, 648, w * 3, 648);
      url = c.toDataURL('image/png');
    }
    return { ms: ms[2], url };
  }, { home, sub, z: !!zdir });
  tider[p] = r.ms;
  if (r.url) fs.writeFileSync(`${zdir}/${p}-${tag}-z.png`, Buffer.from(r.url.split(',')[1], 'base64'));
}
console.log('första målningen (förhandsbild dag + kväll, median ms):');
for (const [p, ms] of Object.entries(tider)) console.log(`  ${p.padEnd(14)} ${ms.toFixed(1)}`);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
