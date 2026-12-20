// Bilder av LANDET i riktiga spelet (Playwright): figuren ställs på ett antal platser och scenen fotas.
//   node tools/landet-snap.mjs --port 8797 --hour 12 --out tools/out/landet-snap
//   --spots 0,250;700,200;…   egna platser (x,y i landets värld)   --scale 3   --w 480 --h 270 (spelets mått)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/landet-snap'), hour = +arg('hour', 12), scale = +arg('scale', 3);
const SPOTS = (arg('spots', null) || '60,250;360,230;760,230;1060,230;1440,240;1880,300;2200,300;700,420;1200,420;1800,470').split(';').map((s) => s.split(',').map(Number));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=ls${Date.now().toString(36)}`);
await page.evaluate((hour) => {
  localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: hour * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0 }));
}, hour);
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
await page.waitForTimeout(900);
await page.evaluate((hour) => { const S = window.SF; S.game.min = hour * 60; S.go('landet'); const keep = () => { S.game.min = hour * 60; requestAnimationFrame(keep); }; keep(); }, hour);
await page.waitForTimeout(4500);   // skylten LANDET tonar bort
for (let i = 0; i < SPOTS.length; i++) {
  const [x, y] = SPOTS[i];
  await page.evaluate(([x, y]) => window.SF.scene._debug.teleport(x, y), [x, y]);
  await page.waitForTimeout(500);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${String(i).padStart(2, '0')}-${x}-${y}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('skrev', SPOTS.length, 'bilder i', out);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
