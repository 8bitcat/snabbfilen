// 🎬 Matlagningsrapporten, fliken Animationer: filmar köket bild för bild på en liggande iPhone (844×390, 3×, fyll-läget).
// Spelets egen loop fryses (scenens update gör ingenting) och verktyget stegar köket 0,05 s åt gången med _debug.skip,
// så klippen går i rätt takt fast varje skärmbild tar tid. Följer pilen som matlagning-spela.mjs.
//   node tools/matlagning-film.mjs [ut-mapp]   → <ut-mapp>/<klipp>/NNN.jpg (+ klipp.json)   (servern: SMOKE_PORT)
// Bilderna blir mp4 med ffmpeg (20 bilder/s).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || 8788;
const OUT = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'matlagning', 'film');
fs.mkdirSync(OUT, { recursive: true });
// recept → vilka steg som filmas (stegtyp, antal bilder). Ett steg med en pil trycks var 8:e bild, som en spelare.
const KLIPP = {
  carbonara: [['vatten', 44, 'vattnet'], ['hacka', 56, 'hacka'], ['vanta', 44, 'koka'], ['avrinn', 44, 'hallaav'], ['upp', 70, 'klart']],
  pannkakor: [['vanta', 50, 'pannkakor']],
  hempizza: [['ugn', 30, 'inugnen'], ['vanta', 60, 'ugnen']],
  smoothie: [['mixa', 50, 'mixern']],
  svamprisotto: [['vispa', 56, 'rorom']],
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=film${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear();
  for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'wavy', shirt: '#7a1e2e', pants: '#1c1c1c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 40, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await p.waitForTimeout(800);
await p.addStyleTag({ content: '#toasts,#sf-update{display:none!important}' });

const K = (fn, ...a) => p.evaluate(([fn, a]) => SF.scene._debug[fn](...a), [fn, a]);
const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
async function tryck(sx, sy) {
  const c = await p.evaluate(([sx, sy]) => { const cv = document.getElementById('scene'), r = cv.getBoundingClientRect(), v = SF.view || {}; const lw = cv.width / SF.pxs, lh = cv.height / SF.pxs; return { x: r.left + (sx + (v.boxX || 0) + 0.5) / lw * r.width, y: r.top + (sy + (v.boxY || 0) + 0.5) / lh * r.height }; }, [sx, sy]);
  await p.mouse.click(c.x, c.y);
}
const pil = async () => { const s = await K('state'); if (!s.target) return false; const r = await K('rect', s.target); if (!r) return false; await tryck(Math.round((r[0] + r[2]) / 2), Math.round((r[1] + r[3]) / 2)); return true; };
const klipp = [];

async function filma(namn, n) {
  const dir = path.join(OUT, namn); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const rader = [];
  for (let f = 0; f < n; f++) {
    const s = await K('state');
    if (f % 8 === 4 && s.target && !s.finished) await pil();
    await K('skip', 0.05);
    await raf();
    await p.screenshot({ path: path.join(dir, String(f).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 82 });
    rader.push(await K('line'));
  }
  klipp.push({ namn, bilder: n, rader: [...new Set(rader)] });
  console.log(`🎬 ${namn}: ${n} bilder`);
}

const { RECEPT } = await p.evaluate(async () => { const m = await import('/js/game.js'); return { RECEPT: m.RECEPT.map((r) => ({ id: r.id, ing: r.ing })) }; });
for (const [id, vill] of Object.entries(KLIPP)) {
  const R = RECEPT.find((r) => r.id === id);
  await p.evaluate(([id, ing]) => { const g = SF.game; if (!g.recept.includes(id)) g.recept.push(id); for (const x of ing) g.skafferi[x] = (g.skafferi[x] | 0) + 1; SF.kokPlan = { id, n: 1 }; SF.go('koket'); }, [id, R.ing]);
  await p.waitForFunction((id) => SF.sceneName === 'koket' && SF.scene?._debug?.state().recipe === id, id, { timeout: 10000 });
  // frys spelets egen loop: bara verktyget flyttar tiden framåt
  await p.evaluate(() => { const sc = SF.scene; sc.__upd = sc.update; sc.update = () => {}; });
  await p.waitForTimeout(300);
  const kvar = [...vill];
  let n = 0;
  while (n++ < 500) {
    const s = await K('state');
    if (s.finished) break;
    const i = kvar.findIndex(([t]) => t === s.step?.t && (t !== 'upp' || s.cur === s.n - 1));
    if (i >= 0) { const [, antal, namn] = kvar.splice(i, 1)[0]; await filma(namn, antal); if (!kvar.length) break; continue; }
    if (!(await pil())) await K('skip', 0.25);
    await K('skip', 0.1);
  }
  await p.evaluate(() => { const sc = SF.scene; if (sc.__upd) sc.update = sc.__upd; });
  await p.evaluate(() => { SF.go('room'); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });
}
fs.writeFileSync(path.join(OUT, 'klipp.json'), JSON.stringify({ klipp, konsolfel: errs }, null, 1));
await browser.close();
console.log(errs.length ? 'KONSOLFEL: ' + errs.join(' | ') : 'inga konsolfel', '→', OUT);
