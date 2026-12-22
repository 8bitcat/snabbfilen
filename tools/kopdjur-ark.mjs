// 🐴🦜🌸 Ark över de engångsköpta djuren (js/pets/kopdjur.js) (tools/kopdjur-preview.html): varje art × alla
// animationer, och ett «alla»-varv som räknar fel och tomma bilder. Bilderna: tools/out/rapport-s8-djur/ark-*.png
//   node tools/kopdjur-ark.mjs   (servern på 8788; SMOKE_PORT=… för en annan port)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || '8788';
const OUT = 'tools/out/rapport-s8-djur';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
let fel = 0;
for (const [sp, ras, namn] of [['ponny', 'shetland', 'ponny'], ['papegoja', 'hyacint', 'ara'], ['skoldpadda', 'blomster', 'skoldpadda']]) {
  await p.goto(`http://localhost:${PORT}/tools/kopdjur-preview.html?species=${sp}&ras=${ras}`);
  await p.waitForFunction(() => window.__done, null, { timeout: 20000 });
  const info = await p.evaluate(() => window.__info); console.log(namn + ': ' + info); if (info !== 'ok') fel++;
  await p.screenshot({ path: `${OUT}/ark-${namn}.png` });
}
await p.goto(`http://localhost:${PORT}/tools/smadjur-preview.html?mode=alla`);
await p.waitForFunction(() => window.__done, null, { timeout: 120000 });
const alla = await p.evaluate(() => window.__info); console.log('alla: ' + alla); if (!/, 0 tomma, 0 fel/.test(alla)) fel++;
if (errs.length) { console.log('sidfel: ' + errs.join(' | ')); fel++; }
await b.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
