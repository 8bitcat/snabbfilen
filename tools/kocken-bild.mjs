// 👩‍🍳 Kocken syns (rapportförslag a13): bilder av köket på en liggande iPhone (844×390, 3×, fyll-läget) i de
// ögonblick då kockens händer gör något – hackar, rör om, bär en råvara, ställer en gryta och när rätten är klar.
// Spelets egen loop fryses och verktyget stegar köket 0,05 s åt gången (som matlagning-film.mjs), följer pilen och
// tar en bild när läget dyker upp. Med --film blir det också en bildserie per ögonblick.
//   node tools/kocken-bild.mjs [ut-mapp] [--film] [--bara id,id]     → tools/out/kocken/<namn>.png   (servern: SMOKE_PORT)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || 8788;
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'kocken');
const FILM = process.argv.includes('--film');
const HUD = process.env.KOCKEN_LOOK ? JSON.parse(process.env.KOCKEN_LOOK) : { skin: '#c68a5c', hair: '#3b2619', style: 'short', shirt: '#3a7bd5', pants: '#2b2b30' };
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=kocken${Date.now().toString(36)}`);
await p.evaluate((look) => {
  localStorage.clear();
  for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 40, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
}, HUD);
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
const bild = async (namn) => { await raf(); const bb = await p.locator('#scene').boundingBox(); await p.screenshot({ path: path.join(OUT, namn + '.png'), clip: bb }); };
const sedda = new Set();
async function ogonblick(namn, extra = 0) {
  if (sedda.has(namn)) return;
  sedda.add(namn);
  if (extra) await K('skip', extra);
  await bild(namn);
  if (FILM) {
    const dir = path.join(OUT, 'film-' + namn); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let f = 0; f < 32; f++) { if (/hacka$|ror$/.test(namn) && f % 10 === 6) await pil(); await K('skip', 0.05); await raf(); await p.screenshot({ path: path.join(dir, String(f).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 85 }); }
  }
  const s = await K('state');
  console.log(`📸 ${namn}: steg ${s.cur + 1}/${s.n} ${s.step?.t || ''} mål ${s.target} · syns rad ${await p.evaluate(() => `${SF.view.safe.y0}–${SF.view.safe.y1}`)}`);
}

const { RECEPT } = await p.evaluate(async () => { const m = await import('/js/game.js'); return { RECEPT: m.RECEPT.map((r) => ({ id: r.id, ing: r.ing })) }; });
// recept → ögonblicken som tas (läget avgörs av state(): hand, brädan, steget)
const PLAN = process.argv.includes('--bara') ? process.argv[process.argv.indexOf('--bara') + 1].split(',') : ['carbonara', 'svamprisotto', 'hempizza'];
for (const id of PLAN) {
  const R = RECEPT.find((r) => r.id === id);
  await p.evaluate(([id, ing]) => { const g = SF.game; if (!g.recept.includes(id)) g.recept.push(id); for (const x of ing) g.skafferi[x] = (g.skafferi[x] | 0) + 1; SF.kokPlan = { id, n: 1 }; SF.go('koket'); }, [id, R.ing]);
  await p.waitForFunction((id) => SF.sceneName === 'koket' && SF.scene?._debug?.state().recipe === id, id, { timeout: 10000 });
  await p.evaluate(() => { const sc = SF.scene; sc.__upd = sc.update; sc.update = () => {}; });
  await p.waitForTimeout(300);
  await ogonblick(id + '-start', 0.3);
  let n = 0;
  while (n++ < 500) {
    const s = await K('state');
    if (s.finished) {
      await ogonblick(id + '-klar', 0.6);
      await ogonblick(id + '-klar2', 0.9);
      break;
    }
    if (s.board.ing && s.board.chops === 1) await ogonblick(id + '-hacka', 0.05);
    if (s.hand?.type === 'ing' && !s.hand.hack) await ogonblick(id + '-bar', 0.2);
    if (s.hand?.type === 'ing' && s.hand.hack) await ogonblick(id + '-bar-hackat', 0.2);
    if (s.hand?.type === 'ves') await ogonblick(id + '-bar-karl', 0.2);
    if (s.step?.t === 'vispa' && (s.ves[s.bind[s.step.v] || s.step.v]?.stirs | 0) === 1) await ogonblick(id + '-ror', 0.1);
    if (s.step?.t === 'varme') await ogonblick(id + '-varme', 0.1);
    if (!s.target) { await K('skip', 0.25); continue; }
    if (!(await pil())) await K('skip', 0.25);
    await K('skip', 0.1);
  }
  await p.evaluate(() => { const sc = SF.scene; if (sc.__upd) sc.update = sc.__upd; });
  await p.evaluate(() => { SF.go('room'); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });
}
await browser.close();
console.log(errs.length ? 'KONSOLFEL: ' + errs.join(' | ') : 'inga konsolfel', '→', OUT);
