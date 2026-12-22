// Bilder av TAKTERRASSEN (js/scenes/tradgard.js, takvåningens uteplats) i riktiga spelet: tomma krukor och
// krukor med tomater och lök, plus en förstoring av utsikten. Mäter också hur lång tid bakgrunden tar att måla.
//   node tools/terrass-snap.mjs --port 8996 --out tools/out/omritning --tag efter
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
page.on('console', (m) => m.type() === 'error' && !/favicon|peer|webrtc|ice|Could not connect|Failed to load resource|Lost connection/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&tradgard&world=ts${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 900, hunger: 70, energy: 90, home: 'takvaning', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(900);
const stang = () => page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await stang();
await page.evaluate(() => window.SF.go('tradgard'));
await page.waitForFunction(() => window.SF.sceneName === 'tradgard', null, { timeout: 15000 });
await page.waitForTimeout(700);
const spara = async (namn) => {
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${namn}.png`, Buffer.from(url.split(',')[1], 'base64'));
};
await spara(`terrass-${tag}`);
// krukor med tomater (mogna) och lök
await page.evaluate(() => {
  const gd = window.SF.game.garden();
  gd.beds[0] = { g: 'tomat', dag: 1, v: 5, vat: 1, torr: 0, vissen: false };
  gd.beds[1] = { g: 'lok', dag: 1, v: 2, vat: window.SF.game.day, torr: 0, vissen: false };
  gd.beds[2] = { g: 'paprika', dag: 1, v: 3, vat: 0, torr: 0, vissen: false };
});
await page.waitForTimeout(600);
await spara(`terrass-${tag}-odlat`);
// utsikten förstorad: övre delen av scenen (fasaden, räcket och staden) i dubbel storlek
const zoom = await page.evaluate(() => {
  const sc = document.querySelector('#scene'), k = sc.width / 384;
  const c = document.createElement('canvas'); c.width = 288 * k * 2 / 1.5; c.height = 100 * k * 2 / 1.5;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(sc, 96 * k, 0, 288 * k, 100 * k, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
});
fs.writeFileSync(`${out}/terrass-${tag}-zoom.png`, Buffer.from(zoom.split(',')[1], 'base64'));
// kvällen: fönstren, lyktorna och ljusslingan tänds
await page.evaluate(() => { window.SF.game.min = 21 * 60 + 30; });
await page.waitForTimeout(700);
await spara(`terrass-${tag}-kvall`);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
