// Bilder av ARENATORGET i riktiga spelet (Playwright): figuren ställs på ett antal platser och scenen fotas.
//   node tools/arenan-snap.mjs --port 8788 --hour 12 --out tools/out/arenan-snap
//   --spots 700,230;1290,230;…   egna platser (x,y i arenans värld)
// Skriver också hur lång tid första ritningen av marken, takåsarna och husen tar (ms).
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/arenan-snap'), hour = +arg('hour', 12), pre = arg('prefix', '');
const SPOTS = (arg('spots', null) || '160,240;700,230;1290,230;1600,250;560,420;1200,420').split(';').map((s) => s.split(',').map(Number));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=as${Date.now().toString(36)}`);
await page.evaluate((hour) => {
  localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: hour * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
}, hour);
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(900);
const tid = await page.evaluate(async () => {
  const K = await import('/js/arenan/karta.js'), D = await import('/js/arenan/deko.js');
  const m = (fn) => { const t0 = performance.now(); fn(); return Math.round(performance.now() - t0); };
  return { mark: m(() => K.paintGround()), tak: m(() => { K.takCanvas('m1'); K.takCanvas('m2'); }), hus: m(() => { for (const id of K.HUSLISTA) { D.husBild(id, 0); D.husBild(id, 1); } }) };
});
console.log('första ritningen (ms):', JSON.stringify(tid));
await page.evaluate((hour) => { const S = window.SF; document.querySelector('#modal')?.classList.add('hidden'); S.game.min = hour * 60; S.arenaFran = { buss: 'pixeltorget' }; S.go('arenan'); const keep = () => { S.game.min = hour * 60; requestAnimationFrame(keep); }; keep(); }, hour);
await page.waitForTimeout(4800);   // skylten ARENAN tonar bort
for (let i = 0; i < SPOTS.length; i++) {
  const [x, y] = SPOTS[i];
  await page.evaluate(([x, y]) => window.SF.scene._debug.teleport(x, y), [x, y]);
  await page.waitForTimeout(500);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${pre}${String(i).padStart(2, '0')}-${x}-${y}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('skrev', SPOTS.length, 'bilder i', out);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
