// Bilderna till App Store-händelsen "Julkalendern" (app/tools/asc-event.mjs kalender): eventkortet 1920×1080 (kort.jpg)
// och detaljsidan 1080×1920 (sida.jpg). Kalendern ur spelet (luckorna 1–11 öppnade, lucka 12 pulserar) ovanpå
// julbilden från händelsen "Jul i Pixelstaden" (app/store/event/jul/sv). Bara siffror och symboler i bilden – samma
// bild på alla språk, App Store skriver händelsens namn själv.
//   node app/tools/kalender-snap.mjs      → app/store/event/kalender/kort.jpg + sida.jpg
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const UT = path.resolve('app/store/event/kalender');
fs.mkdirSync(UT, { recursive: true });
const browser = await chromium.launch();
const T = new Date(2026, 11, 12, 10, 0).getTime();
for (const [fil, W, H, vw, vh] of [['kort.jpg', 1920, 1080, 1200, 760], ['sida.jpg', 1080, 1920, 430, 900]]) {
  const p = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 3 });
  await p.addInitScript((T) => { window.__presentNu = T; }, T);
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=ks${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0' }, color: '#ff5dc8' })); localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 6, min: 600, money: 900, hunger: 80, energy: 80, home: 'husvagn', jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, julkalender: { ar: 2026, oppnade: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] } })); });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  await p.evaluate(async () => { (await import('/js/core/julkalender.js')).openJulkalender(window.SF); });
  await p.waitForSelector('#modal .jk-grid');
  await p.addStyleTag({ content: '.jk-lucka.jk-idag { animation: none !important; transform: scale(1.08); } #toasts { display: none !important; }' });
  await p.waitForTimeout(300);
  const grid = (await p.locator('#modal .jk-grid').screenshot()).toString('base64');
  const bak = fs.readFileSync(path.resolve('app/store/event/jul/sv', fil)).toString('base64');
  const q = await browser.newPage();
  const url = await q.evaluate(async ([grid, bak, W, H]) => {
    const bild = async (b64, typ) => { const i = new Image(); i.src = `data:image/${typ};base64,` + b64; await i.decode(); return i; };
    const g = await bild(grid, 'png'), b = await bild(bak, 'jpeg');
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(b, 0, 0, W, H);
    x.fillStyle = 'rgba(12, 40, 26, .55)'; x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    // (kortet beskärs i App Store – kalendern hålls i mitten med luft runt om)
    const s = Math.min(W * 0.62 / g.width, H * 0.62 / g.height), w = g.width * s, h = g.height * s;
    x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40; x.shadowOffsetY = 12;
    x.drawImage(g, (W - w) / 2, (H - h) / 2, w, h);
    return c.toDataURL('image/jpeg', 0.92);
  }, [grid, bak, W, H]);
  fs.writeFileSync(path.join(UT, fil), Buffer.from(url.split(',')[1], 'base64'));
  console.log(path.relative(process.cwd(), path.join(UT, fil)));
  await q.close(); await p.close();
}
await browser.close();
