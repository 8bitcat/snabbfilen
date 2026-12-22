// Bilder av Förortsettans trapphus (js/scenes/hem-trapphus.js) i riktiga spelet (Playwright): man flyttar in i
// Ettan och fotar rummet (trapphuset till höger) och badrummet (bredare trapphus), dag och kväll. Varje läge ger
// en helbild ×3 och ett förstorat utsnitt ×5 av trapphuset. Används för före- och efterbilder vid omritningen.
//   node tools/trapphus-snap.mjs --port 8986 --out tools/out/omritning --namn v2-ettan-trapphus-fore
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/omritning'), namn = arg('namn', 'trapphus');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1180, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?world=tr${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Trapptest', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 2, min: 12 * 60, money: 100000, hunger: 90, energy: 90, home: 'hoghus', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game && window.SF.sceneName === 'room', null, { timeout: 20000 });
await page.waitForTimeout(500);
// förhandsbilden (renderHomePreview) ritar ett delrum precis som spelet, i 384×216: rummet har det smala
// trapphuset (x 284–384), badrummet det breda (x 196–384). Dessutom en bild av spelets egen canvas.
const shot = async (fil, sub, natt) => {
  const r = await page.evaluate(async ([sub, natt]) => {
    const m = await import('./js/scenes/room.js');
    const t = performance.now();
    const { canvas } = m.renderHomePreview(window.SF, 'hoghus', sub, { night: natt });
    const ms = performance.now() - t;
    const mk = (sx, sw, s) => { const o = document.createElement('canvas'); o.width = sw * s; o.height = 211 * s; const x = o.getContext('2d'); x.imageSmoothingEnabled = false;
      x.drawImage(canvas, sx, 5, sw, 211, 0, 0, o.width, o.height); return o.toDataURL('image/png'); };
    const x0 = sub === 0 ? 284 : 196;
    return { ms, urls: [mk(0, 384, 3), mk(x0, 384 - x0, 5)] };
  }, [sub, natt]);
  fs.writeFileSync(`${out}/${fil}.png`, Buffer.from(r.urls[0].split(',')[1], 'base64'));
  fs.writeFileSync(`${out}/${fil}-z.png`, Buffer.from(r.urls[1].split(',')[1], 'base64'));
  console.log('skrev', fil, '(ritad på', r.ms.toFixed(1), 'ms)');
};
await shot(`${namn}-rum-dag`, 0, false);
await shot(`${namn}-rum-natt`, 0, true);
await shot(`${namn}-badrum-dag`, 1, false);
await shot(`${namn}-badrum-natt`, 1, true);
// spelets egen canvas (lägenheten med båda rummen och trapphuset efter badrummet), dag och kväll
for (const natt of [false, true]) {
  await page.evaluate((natt) => { const A = window.SF; A.game.min = natt ? 21 * 60 : 12 * 60; A.roomSub = 1; A.go('city'); A.roomSub = 1; A.go('room'); }, natt);
  await page.waitForTimeout(900);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${namn}-spel-${natt ? 'natt' : 'dag'}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
