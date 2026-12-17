// 📱 Jobben fyller skärmen (rapporten 17 dec, val 11 – js/main.js ritaKanter): på telefonen i liggande läge blir
// canvasen lika bred som skärmen i de fasta jobben, banden på sidorna målas med jobbets egen vägg och eget golv
// (inte mörka), trycken hamnar fortfarande rätt i scenen, och andra scener påverkas inte.
// Robotar får telefonens fyll-läge bara med ?mobfill.
//   node tools/jobbkant-test.mjs   (servern på 8788 eller SMOKE_PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const DEV = { width: 844, height: 390 };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: DEV, screen: DEV, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&mobfill&world=jk${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-jk', name: 'Kant', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 600, hunger: 80, energy: 90, home: 'husvagn', fridge: {}, jobs: { burgare: 2 }, earned: 0 }));
});
await p.reload(); await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 }); await p.waitForTimeout(800);
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
ok(await p.evaluate(() => document.documentElement.classList.contains('desk-mobil')), 'telefonen i liggande läge (desk-mobil)');

// ---- Burgarbarens servering ----
await p.evaluate(() => window.SF.go('jobbburgare', { onDone: () => window.SF.go('city') }));
await p.waitForFunction(() => window.SF.kantInfo?.().klar, null, { timeout: 8000 }).catch(() => {});
const k = await p.evaluate(() => ({ ...window.SF.kantInfo(), W: window.SF.W, css: document.querySelector('#scene').getBoundingClientRect().width, vw: innerWidth }));
ok(k.E > 8 && k.klar, `banden är byggda (${k.E} spelpunkter på var sida)`);
ok(k.bredd === k.W + 2 * k.E && k.W === 384, `canvasen: scenen 384 + två band = ${k.bredd} punkter`);
ok(k.css >= k.vw - 4, `bilden fyller skärmens bredd (${Math.round(k.css)} av ${k.vw} px)`);
// banden är målade – inte bakgrundens mörka färg – på nästan alla rader
const band = await p.evaluate(() => {
  const c = document.querySelector('#scene'), g = c.getContext('2d'), s = window.SF.pxs, E = window.SF.view.boxX, H = window.SF.H;
  let morka = 0, rader = 0;
  for (const x of [Math.floor(E / 3), c.width / s - 1 - Math.floor(E / 3)]) for (let y = 24; y < H - 4; y += 4) {
    const d = g.getImageData(Math.floor(x * s + s / 2), Math.floor(y * s + s / 2), 1, 1).data; rader++;
    if (Math.abs(d[0] - 0x14) + Math.abs(d[1] - 0x12) + Math.abs(d[2] - 0x1a) < 12) morka++;
  }
  return { morka, rader };
});
ok(band.morka <= band.rader * 0.1, `banden visar jobbets vägg och golv (${band.rader - band.morka} av ${band.rader} prov målade)`);
// menytavlan står nära högerkanten: bandet bredvid ska fortsätta väggen, inte tavlans svarta yta (fel i 0.193.0)
await p.waitForFunction(() => window.SF.kantInfo?.().median, null, { timeout: 8000 }).catch(() => {});
const tavla = await p.evaluate(() => {
  const c = document.querySelector('#scene'), g = c.getContext('2d'), s = window.SF.pxs, E = window.SF.view.boxX, W = window.SF.W;
  const fp = (x, y) => g.getImageData(Math.floor(x * s + s / 2), Math.floor(y * s + s / 2), 1, 1).data;
  let fel = 0, n = 0;
  for (let y = 30; y <= 70; y++) {   // (vägg, list och panel bredvid tavlan: varje rad i bandet = väggen vid scenens kant)
    const k = fp(E + W - 3, y), b = fp(E + W + 3, y); n++;
    if (Math.abs(k[0] - b[0]) + Math.abs(k[1] - b[1]) + Math.abs(k[2] - b[2]) > 30) fel++;
  }
  return { fel, n };
});
ok(tavla.fel <= 1, `bandet bredvid menytavlan fortsätter väggen (${tavla.n - tavla.fel} av ${tavla.n} rader)`);
// trycket mitt på skärmen hamnar mitt i scenen
const tr = await p.evaluate(async () => {
  const sc = window.SF.scene, orig = sc.down; let fick = null;
  sc.down = (x, y) => { fick = { x, y }; };
  const r = document.querySelector('#scene').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const el = document.elementFromPoint(cx, cy);
  for (const t of ['pointerdown', 'mousedown']) el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, { clientX: cx, clientY: cy, bubbles: true, pointerId: 1, isPrimary: true }));
  await new Promise((r) => setTimeout(r, 50));
  sc.down = orig;
  for (const t of ['pointerup', 'mouseup']) el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, { clientX: cx, clientY: cy, bubbles: true, pointerId: 1, isPrimary: true }));
  return fick;
});
ok(tr && Math.abs(tr.x - 192) <= 2, `ett tryck mitt på skärmen hamnar mitt i scenen (x ${tr ? Math.round(tr.x) : '–'} av 384)`);

// ---- andra scener: staden har ingen kant ----
await p.evaluate(() => window.SF.go('city')); await p.waitForTimeout(700);
const st = await p.evaluate(() => window.SF.kantInfo());
ok(st.E <= 0 && !st.klar, `staden: inga band (boxX ${st.E})`);
ok(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
