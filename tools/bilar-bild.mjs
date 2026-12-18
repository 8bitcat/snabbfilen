// Bildark över spelarens bilar (js/core/bil-art.js) bredvid trafikens bilar (traffic.js trafficSheet):
// alla fyra bilarna åt alla fyra håll, tomma och med en vuxen och ett barn i, dag och natt.
//   SMOKE_PORT=62058 node tools/bilar-bild.mjs   → tools/out/bilar/*.png
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'bilar') + path.sep;
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?nomenu`);
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
for (const natt of [false, true]) {
  const url = await p.evaluate(async (natt) => {
    const { drawCar } = await import('/js/core/bil-art.js');
    const { trafficSheet } = await import('/js/city/traffic.js');
    const cv = document.createElement('canvas'); cv.width = 520; cv.height = 470;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    c.fillStyle = natt ? '#1e2230' : '#6a6c72'; c.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < cv.height; y += 100) { c.fillStyle = natt ? '#262a38' : '#7a7c82'; c.fillRect(0, y + 70, cv.width, 30); }
    const vuxen = { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' };
    const barn = { skin: '#c68a5c', hair: '#1d1714', style: 'short', shirt: '#f0b429', pants: '#2d3a5c', kid: true };
    const bilar = [['kombi', '#7a8a6a'], ['mopedbil', '#e8e3d6'], ['sportbil', '#2aa39a'], ['cabbe', '#d9433b']];
    bilar.forEach(([id, col], i) => {
      const y = 90 + i * 100;
      drawCar(c, id, 46, y, 'right', { color: col });
      drawCar(c, id, 130, y, 'right', { color: col, look: vuxen, ph: 1 });
      drawCar(c, id, 214, y, 'left', { color: col, look: barn, ph: 2, t: 0.3, moving: true });
      drawCar(c, id, 286, y, 'down', { color: col, look: vuxen });
      drawCar(c, id, 334, y, 'up', { color: col, look: vuxen, t: 0.5, moving: true });
      drawCar(c, id, 382, y, 'down', { color: col, look: barn });
      // trafikens sedan och kombi som jämförelse i samma rad
    });
    if (natt) { c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(70,80,140,0.55)'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }
    // trafikens bilar (utsnitt ur deras eget bildark) längst till höger
    const T = trafficSheet();
    c.drawImage(T, 0, 0, 200, 4 * 62 + 12, 410, 10, 110, (4 * 62 + 12) * 0.55);
    const big = document.createElement('canvas'); big.width = cv.width * 3; big.height = cv.height * 3;
    const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(cv, 0, 0, big.width, big.height);
    return big.toDataURL('image/png');
  }, natt);
  fs.writeFileSync(OUT + (natt ? 'ark-natt.png' : 'ark-dag.png'), Buffer.from(url.split(',')[1], 'base64'));
  // trafikens bilar i samma skala (3×) för jämförelse
  if (!natt) {
    const t = await p.evaluate(async () => {
      const { trafficSheet } = await import('/js/city/traffic.js');
      const T = trafficSheet(); const big = document.createElement('canvas'); big.width = 420 * 3; big.height = 300 * 3;
      const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(T, 0, 0, 420, 300, 0, 0, big.width, big.height);
      return big.toDataURL('image/png');
    });
    fs.writeFileSync(OUT + 'trafiken.png', Buffer.from(t.split(',')[1], 'base64'));
  }
}
console.log(errs.length ? `FEL: ${errs.join(' | ')}` : 'inga sidfel');
await browser.close();
