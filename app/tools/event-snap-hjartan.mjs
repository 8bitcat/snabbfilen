// Bilderna till App Store-händelsen "Alla hjärtans dag med djuren" (app/tools/asc-event.mjs EVENTS.hjartan, 10–16 feb 2027).
// Hemma hos djuren i Pet mode på Alla hjärtans dag: girlangen med hjärtan under taket (js/pets/hjartpynt.js), katten som
// leker med hjärtgosedjuret (gåvan), hunden och kaninen bredvid och spelarens figur. Ingen text i bilderna – Pet modes
// knappar och paneler är dolda (_debug.rent), och Apple visar händelsens namn själv. Byggd som event-snap-djur.mjs.
//   node app/tools/event-snap-hjartan.mjs     → app/store/event/hjartan/kort.jpg (1920×1080) + sida.jpg (1080×1920)
//   (servern: SMOKE_PORT, annars 8788)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const UT = path.resolve('app/store/event', 'hjartan');
fs.mkdirSync(UT, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 768, height: 432 }, deviceScaleFactor: 5 });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?menu&datum=2027-02-14&world=ev${Date.now().toString(36)}`);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#e8607a', pants: '#4a6ab0', shoes: '#f4f4f4' } })); });
await p.reload();
await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
await p.evaluate(async () => {
  document.querySelector('#menu')?.classList.add('hidden'); window.SF.attract = false;
  const L = await import('/js/pets/petmode-lager.js');
  const S = L.pmStore(); S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 };
  for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret']]) L.pmAdoptera({ species, breed, sex: 'hona', namn });
  for (const q of S.djur) { q.stage = 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 92; delete q.kar; }
  S.rum = [];
  window.SF.go('petmode');
});
await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 15000 });
await p.waitForTimeout(400);
// Scenen (rummets punkter, kameran på x 300, bilden 384×216): de två stora hjärtana på tapeten (x 412 och 460) och
// hjärtgosedjuret nedanför dem nära väggen, så att girlangen, hjärtana och djuren ryms i samma bild. Kortet är
// utsnittet x 29–245, y 26–147.5 av bilden (nederkanten täcks av Apples text), sidan x 76–197.5 och hela höjden.
await p.evaluate(() => {
  const d = window.SF.scene._debug, [katt] = d.store().djur;
  const gose = d.stall('hjartgose', 440, 118);
  d.stall('vaxt_palm', 352, 112); d.stall('sq_nalle_mellan', 506, 122);
  d.lat(katt.id, 'leka', gose.u);
  d.cam(300); d.rent(true);
  for (const s of ['#toasts', '#hud', '#hud-mobil', '#modal']) document.querySelectorAll(s).forEach((e) => { e.style.visibility = 'hidden'; });
});
await p.waitForTimeout(900);
// djuren ställs på plats precis före bilden och tiden låses, så att inget hinner gå sin väg
await p.evaluate(() => {
  const d = window.SF.scene._debug, [, hund, kanin] = d.store().djur;
  [hund.x, hund.y] = [474, 122]; [kanin.x, kanin.y] = [412, 124];
  d.stilla(hund.id, 'left'); d.stilla(kanin.id, 'right'); d.jagTill(392, 116, 'right'); d.cam(300); d.valj(null);   // (inget djur valt: ingen markering under katten)
  d.tid(10.02); d.frys(true);
});
await p.waitForTimeout(150);
const box = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 200).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return { x: c.left, y: c.top, width: c.width, height: c.height }; });
const rå = path.join(UT, 'scen.png');
await p.screenshot({ path: rå, clip: box });
const data = fs.readFileSync(rå).toString('base64');
const q = await browser.newPage();
// [fil, bredd, höjd, utsnittet i logiska punkter: x, y, w, h]
for (const [fil, W, H, ux, uy, uw, uh] of [['kort.jpg', 1920, 1080, 29, 26, 216, 121.5], ['sida.jpg', 1080, 1920, 76, 0, 121.5, 216]]) {
  const url = await q.evaluate(async ([b64, W, H, ux, uy, uw, uh]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = img.width / 384;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, ux * k, uy * k, uw * k, uh * k, 0, 0, W, H);
    return c.toDataURL('image/jpeg', 0.93);
  }, [data, W, H, ux, uy, uw, uh]);
  fs.writeFileSync(path.join(UT, fil), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${fil}: ${W}×${H}`);
}
await q.close();
if (!process.env.BEHALL) fs.rmSync(rå);
console.log(`${path.relative(process.cwd(), UT)}${errs.length ? ' – sidfel: ' + errs[0] : ''}`);
await browser.close();
