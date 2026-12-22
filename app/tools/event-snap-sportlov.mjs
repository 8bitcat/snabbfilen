// Bilderna till App Store-händelsen "Sportlovet i Skidbacken" (app/tools/asc-event.mjs EVENTS.sportlov, 15 feb – 14 mars 2027).
// Dalen i Skidbacken en solig sportlovsdag: målbågen vid slalombackens fot med vimplarna, sportlovstältet med
// skidläraren och spelarens figur med sportlovsmössan. Ingen text i bilderna (Apple visar händelsens namn själv):
// banderollen får snöflingor i stället för ordet (sportlovUtanText), och HUD, notiser och knappar döljs.
// Byggd som event-snap-djur.mjs: skärmbild av scenens canvas (384×216 punkter) och utsnitt som förstoras.
//   node app/tools/event-snap-sportlov.mjs     → app/store/event/sportlov/kort.jpg (1920×1080) + sida.jpg (1080×1920)
//   (servern: SMOKE_PORT, annars 8788)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const UT = path.resolve('app/store/event', 'sportlov');
// figuren (världens punkter) och mitten av utsnitten: kortet runt målbågen och tältet, sidan över båda på höjden.
// Sidan börjar under backens stora skylt (SKIDBACKEN, y ≈ 305–340) så att ingen text kommer med.
const FIGUR = [1010, 476], KORT = [1024, 430], SIDA = [990, 349];
fs.mkdirSync(UT, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 768, height: 432 }, deviceScaleFactor: 5 });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?nomenu&datum=2027-02-20&world=ev${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('pixelcity_sportlov', JSON.stringify({ ar: 2027, ak: 3 }));
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#e8607a', pants: '#2d3a5c', top: 'puffer', hat: 'sportlov', cap: '#2a5ad0' }, color: '#ff5dc8' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 6, min: 13 * 60, money: 900, hunger: 90, energy: 90, home: 'rum', jobs: {}, earned: 0, wardrobe: ['hat-sportlov'], mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] } }));
});
await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
await p.waitForTimeout(800);
await p.evaluate(async () => {
  (await import('/js/skidbacken/sportlov.js')).sportlovUtanText(true);
  const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = '';
  window.SF.skidFran = { buss: '' }; window.SF.go('skidbacken');
});
await p.waitForFunction(() => window.SF?.sceneName === 'skidbacken' && !!window.SF.scene?._debug, null, { timeout: 30000 });
await p.evaluate(([fx, fy]) => {
  window.SF.scene._debug.teleport(fx, fy);
  const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = '';
  for (const s of ['#toasts', '#hud', '#hud-mobil', '#hudpix']) document.querySelectorAll(s).forEach((e) => { e.style.visibility = 'hidden'; });
  // alla HTML-knappar ovanpå scenen (mobilen, tidningen …) döljs – bara scenens canvas syns
  for (const e of document.body.querySelectorAll('button, .btn, [class*="knapp"], [id*="phone"], [id*="tidning"]')) e.style.visibility = 'hidden';
}, FIGUR);
await p.waitForTimeout(3000);
// folket som promenerar i dalen flyttas undan, så att ingen går rakt framför figuren när bilden tas
await p.evaluate(() => { for (const [i, o] of window.SF.scene._debug.folk().entries()) { o.x = [380, 620, 1400, 1640][i % 4]; o.vila = 99; } });
await p.waitForTimeout(400);
const cam = await p.evaluate(() => window.SF.scene._debug.cam());
const box = await p.evaluate(() => { const c = document.querySelector('canvas#scene') || [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0]; const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
const rå = path.join(UT, 'scen.png');
await p.screenshot({ path: rå, clip: box });
const data = fs.readFileSync(rå).toString('base64');
const kl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// [fil, bredd, höjd, utsnittet i scenens punkter: x, y, w, h]
const UTSNITT = [
  ['kort.jpg', 1920, 1080, kl(KORT[0] - 108 - cam.x, 0, 384 - 216), kl(KORT[1] - 60.75 - cam.y, 0, 216 - 121.5), 216, 121.5],
  ...(() => { const uy = kl(SIDA[1] - cam.y, 0, 100), uh = 216 - uy, uw = uh * 9 / 16; return [['sida.jpg', 1080, 1920, kl(SIDA[0] - uw / 2 - cam.x, 0, 384 - uw), uy, uw, uh]]; })(),
];
const q = await browser.newPage();
for (const [fil, W, H, ux, uy, uw, uh] of UTSNITT) {
  const url = await q.evaluate(async ([b64, W, H, ux, uy, uw, uh]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = img.width / 384;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, ux * k, uy * k, uw * k, uh * k, 0, 0, W, H);
    return c.toDataURL('image/jpeg', 0.93);
  }, [data, W, H, ux, uy, uw, uh]);
  fs.writeFileSync(path.join(UT, fil), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${fil}: ${W}×${H} (utsnitt ${ux.toFixed(1)}, ${uy.toFixed(1)})`);
}
await q.close();
if (!process.env.BEHALL) fs.rmSync(rå);
console.log(`${path.relative(process.cwd(), UT)} (kameran ${Math.round(cam.x)}, ${Math.round(cam.y)})${errs.length ? ' – sidfel: ' + errs[0] : ''}`);
await browser.close();
