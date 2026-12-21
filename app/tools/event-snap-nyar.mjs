// Bilderna till App Store-händelsen "Nyårsfesten i Pixelstaden" (app/tools/asc-event.mjs EVENTS.nyar, 28 dec 2026 – 2 jan 2027).
// Torget i stadsparken en kväll under festen: fyrverkeri över himlen, nyårsporten, ballongerna och girlangerna, festfolket
// med partyhattar och spelarens figur med glitterpartyhatten och tomteblosset framför fontänen. Ingen text i bilderna
// (Apple visar händelsens namn själv): tavlan får stjärnor i stället för "GOTT NYTT ÅR", och gatuskylten och statyns
// skylt döljs. Världen ritas med city.js _debug.bild (utan HUD och väderbricka) och förstoras med hela pixlar.
//   node app/tools/event-snap-nyar.mjs          → app/store/event/nyar/kort.jpg (1920×1080) + sida.jpg (1080×1920)
//   (servern: SMOKE_PORT, annars 8788)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const UT = path.resolve('app/store/event', 'nyar');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// [fil, W, H, skala, ruta (världens punkter x, y), figuren (x, y, riktning), smällarna [x, y, typ, färg, ms före bilden]]
const BILDER = [
  ['kort.jpg', 1920, 1080, 6, [788, 242], [934, 419, 'down'], [
    [830, 270, 'pion', 'guld', 700], [1040, 256, 'ring', 'rosa', 520], [884, 250, 'stjarn', 'bla', 380], [990, 244, 'dubbel', 'gron', 460],
    [1058, 312, 'pil', 'guld', 900], [806, 316, 'hjarta', 'rod', 420], [1010, 290, 'pion', 'lila', 300],
  ]],
  ['sida.jpg', 1080, 1920, 8, [866, 204], [934, 419, 'down'], [
    [900, 222, 'pion', 'guld', 640], [978, 232, 'hjarta', 'rosa', 420], [952, 206, 'ring', 'bla', 340], [884, 268, 'stjarn', 'lila', 400],
    [988, 300, 'dubbel', 'gron', 520], [916, 256, 'pil', 'guld', 1000],
  ]],
];
fs.mkdirSync(UT, { recursive: true });
const browser = await chromium.launch();
for (const [fil, W, H, S, [rx, ry], [fx, fy, fdir], smallar] of BILDER) {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&datum=2026-12-31&world=ny${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c', hat: 'nyar', cap: '#2d3a8c', bag: 'tomtebloss' }, color: '#ff5dc8' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 6, min: 23 * 60 + 5, money: 900, hunger: 90, energy: 90, home: 'husvagn', jobs: {}, earned: 0, wardrobe: ['hat-nyar', 'bag-tomtebloss'], mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] } }));
  });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
  await sleep(800);
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; window.SF.go('city'); });
  await p.waitForFunction(() => window.SF?.sceneName === 'city' && !!window.SF.scene?._debug?.nyar?.(), null, { timeout: 30000 });
  await p.evaluate(([fx, fy]) => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; const d = window.SF.scene._debug; d.teleport(fx, fy); d.dolj(['gatuskylt', 'statyskylt', 'staty', 'mod:traffic', 'mod:life', 'fest.glow']); d.nyar().utanText(true); d.weather({ kind: 'sol', snow: 0, season: 'vinter', temp: -3, cloud: 0 }); }, [fx, fy]);
  await sleep(2500);
  // smällarna: var och en vid sin tid före bilden, så att de har hunnit olika långt
  await p.evaluate(() => { const n = window.SF.scene._debug.nyar(); n.rensa(); window.SF.game.min = 23 * 60 + 5; });
  const max = Math.max(...smallar.map((s) => s[4]));
  let gatt = 0;
  for (const [x, y, typ, farg, fore] of [...smallar].sort((a, b) => b[4] - a[4])) {
    const vanta = max - fore - gatt; if (vanta > 0) { await sleep(vanta); gatt += vanta; }
    await p.evaluate(([x, y, typ, farg]) => window.SF.scene._debug.nyar().small(x, y, typ, farg), [x, y, typ, farg]);
  }
  await sleep(max - gatt);
  const url = await p.evaluate(([fdir, rx, ry, w, h, W, H]) => new Promise((res) => {
    const d = window.SF.scene._debug; d.nyar().paus(true);
    const src = new Image();
    src.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(src, 0, 0, W, H); res(c.toDataURL('image/jpeg', 0.93)); };
    src.src = d.bild(rx, ry, w, h);
  }), [fdir, rx, ry, W / S, H / S, W, H]);
  fs.writeFileSync(path.join(UT, fil), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${fil}: ${W}×${H}${errs.length ? ' – sidfel: ' + errs[0] : ''}`);
  await p.close();
}
await browser.close();
