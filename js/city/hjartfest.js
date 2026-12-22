// 💕 ALLA HJÄRTANS DAG PÅ TORGET – stadsparkens torg 10–16 februari (telefonens datum, js/core/hjartan.js). App Store-
// händelsen «Alla hjärtans dag med djuren» (app/tools/asc-event.mjs EVENTS.hjartan). Byggd som nyårsfesten
// (js/city/nyarsfest.js) och på samma plats – de två pågår aldrig samtidigt.
//
//   • HJÄRTBÅGEN över gången in till torget från norr: två vita spaljéstolpar och en båge av rosor och hjärtan.
//   • HJÄRTBORDET nordväst om fontänen: en duk med hjärtan, en korg med hjärtgosedjur och en värd. Klick → rutan
//     med dagens hjärtuppdrag och gåvan till djuren (js/core/hjartan.js openHjartan). Inget pris, inget köp.
//   • Hjärtballonger på stolparna öster och väster om torget, girlanger med små hjärtan mellan bågen och stolparna,
//     och små hjärtan som stiger från bordet. På kvällen lyser hjärtlamporna i girlangerna.
//
// Kontrakt (som nyarsfest.js): createHjartan(env, { game, me, attract }) → { items(), glow(ctx, view), update(dt),
//   obstacles, bordAt(x, y), _debug }
import { drawPerson } from '../core/people.js';
import { PARK_LAYOUT } from './map.js';
import { $t } from '../core/i18n.js';
import { toast } from '../core/ui.js';
import { hjartanAktiv, hjartanOppet } from '../core/hjartan.js';

const PL = PARK_LAYOUT.plaza;                                      // { cx 934, cy 366, r 42 }
export const BAGE = { x: PL.cx, y: PL.cy - 40 };                   // bågen över gången från norr (934, 326)
export const BORD = { x: PL.cx - 40, y: PL.cy - 44 };              // hjärtbordet på gräset nordväst om fontänen (894, 322)
export const STOLPAR = [{ x: PL.cx - 72, y: PL.cy - 14 }, { x: PL.cx + 72, y: PL.cy - 14 }];
const POST_DX = 19, POST_H = 30, R_BAGE = 19;
const VARD = { skin: '#eec3a0', hair: '#7a3a1c', style: 'bun', top: 'sweater', shirt: '#e8436a', accent: '#fff8ec', bottom: 'skirt', pants: '#5e1a30', shoes: '#7a2430', build: 4, kid: false };

// ---------- färgerna (ramp: blänk, bas, skugga, kontur – ljus uppifrån vänster, aldrig svart) ----------
const ROD = ['#ffd0dc', '#e8436a', '#b02a4c', '#5e1a30'];
const ROSA = ['#ffe0ec', '#f290c0', '#c25a8e', '#5e2050'];
const VIT = ['#fff8ec', '#f4e0e4', '#d2b4bc', '#6a4a56'];
const GULD = ['#fff0a0', '#e8b830', '#b8862a', '#7a5418'];
const SPALJE = ['#fff8ec', '#e8dcc8', '#b8a890', '#6a5a4a'];
const LOV = ['#8ecc66', '#4e963a', '#2f7a42', '#1c4a2c'];
const RAMPER = [ROD, ROSA, VIT];

// ---------- små ritverktyg ----------
const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
const R = (x, px, py, w, h, c) => { x.fillStyle = c; x.fillRect(px, py, w, h); };
// hjärtan ur mallar (0 blänk, 1 bas, 2 skugga, 3 kontur)
const SMA = ['.33.33.', '3011123', '3111123', '.31123.', '..323..', '...3...'];
const MINI = ['11.11', '01112', '.112.', '..2..'];
const BALL = ['.333.333.', '300113112', '301111112', '311111112', '311111123', '.3111123.', '..31123..', '...323...', '....3....'];
function stampa(x, rader, ramp, px, py) { rader.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') R(x, px + i, py + j, 1, 1, ramp[+ch]); })); }
const bildCache = new Map();
function mall(rader, ramp) {
  const k = rader.length + ':' + ramp[1];
  if (!bildCache.has(k)) { const [c, x] = duk(rader[0].length, rader.length); stampa(x, rader, ramp, 0, 0); bildCache.set(k, c); }
  return bildCache.get(k);
}

// ---------- HJÄRTBÅGEN (cachad): spaljéstolparna och bågen med rosor, löv och hjärtan ----------
let bageCache = null;
function bageBild() {
  if (bageCache) return bageCache;
  const W = POST_DX * 2 + 14, H = POST_H + R_BAGE + 12, mx = W / 2, fot = H - 1;
  const [c, x] = duk(W, H);
  // stolparna: vit spaljé med ljus vänsterkant och skugga till höger
  for (const sx of [Math.round(mx - POST_DX - 2), Math.round(mx + POST_DX - 2)]) {
    R(x, sx - 1, fot - POST_H, 6, POST_H + 1, SPALJE[3]);
    R(x, sx, fot - POST_H + 1, 4, POST_H - 1, SPALJE[1]);
    R(x, sx, fot - POST_H + 1, 1, POST_H - 1, SPALJE[0]); R(x, sx + 3, fot - POST_H + 1, 1, POST_H - 1, SPALJE[2]);
    for (let y = fot - POST_H + 3; y < fot - 1; y += 4) R(x, sx + 1, y, 2, 1, SPALJE[2]);   // spaljéns tvärslåar
    R(x, sx - 1, fot - 1, 6, 2, SPALJE[3]); R(x, sx, fot - 1, 4, 1, SPALJE[2]);           // foten
    // klängväxten som slingrar sig uppför stolpen
    for (let y = fot - 3; y > fot - POST_H; y -= 3) { const v = ((fot - y) / 3) % 2 ? 0 : 3; R(x, sx + v, y, 1, 2, LOV[1]); R(x, sx + v, y, 1, 1, LOV[0]); }
  }
  // bågen: en halvcirkel av löv med rosor och hjärtan
  const by = fot - POST_H, punkter = [];
  for (let i = 0; i <= 60; i++) { const a = Math.PI - (i / 60) * Math.PI; punkter.push([Math.round(mx + Math.cos(a) * (POST_DX + 0.5) - 0.5), Math.round(by - Math.sin(a) * R_BAGE)]); }
  for (const [px, py] of punkter) { R(x, px - 1, py - 1, 3, 3, LOV[3]); }
  for (const [px, py] of punkter) { R(x, px - 1, py, 3, 1, LOV[1]); R(x, px, py - 1, 1, 3, LOV[1]); }
  for (const [px, py] of punkter) { R(x, px - 1, py - 1, 1, 1, LOV[0]); R(x, px + 1, py + 1, 1, 1, LOV[2]); }
  // rosorna längs bågen
  punkter.forEach(([px, py], i) => { if (i % 6 === 3) { R(x, px - 1, py - 1, 2, 2, ROD[1]); R(x, px - 1, py - 1, 1, 1, ROD[0]); R(x, px, py, 1, 1, ROD[2]); } });
  // hjärtan längs bågen (växlande röda, rosa och vita) och ett stort hjärta högst upp
  [10, 22, 38, 50].forEach((i, k) => { const [px, py] = punkter[i]; stampa(x, SMA, RAMPER[k % 3], px - 3, py - 2); });
  stampa(x, BALL, ROD, Math.round(mx) - 5, by - R_BAGE - 5);
  bageCache = { c, W, H };
  return bageCache;
}

// ---------- HJÄRTBORDET (cachat): duk med hjärtmönster, en korg med hjärtgosedjur och en burk med hjärtgodis ----------
let bordCache = null;
function bordBild() {
  if (bordCache) return bordCache;
  const W = 34, H = 26, [c, x] = duk(W, H), b0 = 5, top = 12;
  R(x, b0 - 1, top - 1, 26, 13, VIT[3]);
  R(x, b0, top, 24, 4, VIT[0]); R(x, b0, top + 3, 24, 1, VIT[1]);
  R(x, b0, top + 4, 24, 7, ROSA[1]); for (let i = 0; i < 24; i += 3) R(x, b0 + i, top + 5, 1, 5, ROSA[2]);   // duken hänger ner, vecken
  for (let i = 0; i < 24; i++) R(x, b0 + i, top + 10, 1, 1, i % 2 ? VIT[0] : VIT[1]);                   // spetskanten
  R(x, b0 + 23, top, 1, 10, ROSA[2]);
  for (const [hx, hy] of [[b0 + 3, top + 5], [b0 + 10, top + 6], [b0 + 17, top + 5]]) stampa(x, MINI, VIT, hx, hy);   // hjärtan på duken
  // korgen med hjärtgosedjur (flätad, ljus uppifrån vänster)
  const kx = b0 + 2;
  R(x, kx - 1, top - 5, 13, 6, GULD[3]); R(x, kx, top - 4, 11, 4, GULD[2]);
  for (let i = 0; i < 11; i += 2) R(x, kx + i, top - 4, 1, 4, GULD[1]); R(x, kx, top - 4, 11, 1, GULD[0]);
  stampa(x, SMA, ROD, kx - 1, top - 9); stampa(x, SMA, ROSA, kx + 5, top - 10);
  // burken med hjärtgodis
  const jx = b0 + 17;
  R(x, jx - 1, top - 8, 7, 9, VIT[3]); R(x, jx, top - 7, 5, 7, '#e4f2fc'); R(x, jx, top - 7, 1, 7, '#fff8ec');
  for (const [dx, dy, r] of [[1, -4, ROD], [3, -3, ROSA], [2, -2, ROD], [1, -1, ROSA], [3, -1, ROD]]) R(x, jx + dx, top + dy, 1, 1, r[1]);
  R(x, jx - 1, top - 9, 7, 2, ROD[2]); R(x, jx, top - 9, 5, 1, ROD[1]);
  bordCache = { c, W, H };
  return bordCache;
}

// ---------- stolparna med hjärtballongerna ----------
const STOLPE_H = 26;
const stolpBild = (() => {
  if (typeof document === 'undefined') return null;
  const [c, x] = duk(6, STOLPE_H + 4);
  R(x, 1, 3, 4, STOLPE_H + 1, SPALJE[3]); R(x, 2, 4, 2, STOLPE_H, SPALJE[1]); R(x, 2, 4, 1, STOLPE_H, SPALJE[0]);
  stampa(x, MINI, ROD, 0, 0);
  R(x, 1, STOLPE_H + 2, 4, 2, SPALJE[3]);
  return c;
})();

export function createHjartan(env, { game, attract } = {}) {
  let t = 0, aktiv = false, visat = false, pausad = false;
  const stiger = [];   // små hjärtan som stiger från bordet: { x, y, v, f, ramp, liv }
  let nasta = 0.5;

  function drawBage(ctx) {
    const B = bageBild(), ox = Math.round(BAGE.x - B.W / 2), oy = BAGE.y - B.H + 1;
    ctx.fillStyle = 'rgba(20,12,30,.28)'; for (const sx of [-POST_DX, POST_DX]) ctx.fillRect(BAGE.x + sx - 4, BAGE.y - 1, 8, 3);   // markskuggorna
    ctx.drawImage(B.c, ox, oy);
  }
  function drawBord(ctx) {
    const B = bordBild(), ox = Math.round(BORD.x - B.W / 2), oy = BORD.y - B.H + 1;
    ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(BORD.x - 13, BORD.y - 1, 26, 3);
    ctx.drawImage(B.c, ox, oy);
  }
  function ballonger(ctx, ax, ay, k0, sida) {
    [[-6, -14], [0, -20], [6, -13]].forEach(([dx0, dy], j) => {
      const k = k0 + j, bx = Math.round(ax + dx0 + sida * 4 + Math.sin(t * 1.3 + k) * 1.2), by = Math.round(ay + dy + Math.sin(t * 1.7 + k * 2) * 1);
      const n = Math.max(1, Math.abs(ay - (by + 9)));
      ctx.fillStyle = VIT[2]; for (let i = 0; i <= n; i++) { const u = i / n; ctx.fillRect(Math.round(bx + 4 + (ax - bx - 4) * u), Math.round(by + 9 + (ay - by - 9) * u), 1, 1); }
      ctx.drawImage(mall(BALL, RAMPER[k % 3]), bx, by);
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(bx + 2, by + 2, 1, 1);   // blänket
    });
  }
  function drawStolpe(ctx, s, i) {
    ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(s.x - 3, s.y - 1, 7, 2);
    if (stolpBild) ctx.drawImage(stolpBild, s.x - 3, s.y - STOLPE_H - 3);
    ballonger(ctx, s.x, s.y - STOLPE_H - 2, i * 3, i ? 1 : -1);
  }
  // girlangerna med små hjärtan: från bågens stolpar till ballongstolparna, och mellan ballongstolparna
  const toppar = () => [
    { x: BAGE.x - POST_DX, y: BAGE.y - POST_H + 2 }, { x: BAGE.x + POST_DX, y: BAGE.y - POST_H + 2 },
    { x: STOLPAR[0].x, y: STOLPAR[0].y - STOLPE_H }, { x: STOLPAR[1].x, y: STOLPAR[1].y - STOLPE_H },
  ];
  const girlanger = () => { const [a, b, c, d] = toppar(); return [[a, c, 7], [b, d, 7]]; };
  function langs(a, b, hang, fn) {
    const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
    for (let i = 0; i <= n; i++) { const u = i / n; fn(Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * hang), i, n); }
  }
  function drawGirlanger(ctx) {
    for (const [a, b, h] of girlanger()) langs(a, b, h, (x, y, i, n) => {
      ctx.fillStyle = VIT[3]; ctx.fillRect(x, y, 1, 1);
      if (i % 6 === 3 && i < n - 2) ctx.drawImage(mall(MINI, RAMPER[(i / 6 | 0) % 3]), x - 2, y + 1);
    });
  }
  function drawStiger(ctx) {
    for (const s of stiger) { ctx.globalAlpha = Math.min(1, s.liv / 0.8); ctx.drawImage(mall(MINI, s.ramp), Math.round(s.x + Math.sin(t * 2 + s.f) * 2), Math.round(s.y)); }
    ctx.globalAlpha = 1;
  }

  const items = () => {
    if (!aktiv) return [];
    return [
      { x: BAGE.x, y: BAGE.y, kind: 'hjartbage', draw: (ctx) => drawBage(ctx) },
      { x: BORD.x, y: BORD.y - 7, kind: 'hjartvard', draw: (ctx) => drawPerson(ctx, BORD.x + 2, BORD.y - 7, VARD, 'down', Math.floor(t * 0.8) % 4 === 0 ? 4 : 0) },
      { x: BORD.x, y: BORD.y, kind: 'hjartbord', draw: (ctx) => drawBord(ctx) },
      ...STOLPAR.map((s, i) => ({ x: s.x, y: s.y, kind: 'hjartstolpe', draw: (ctx) => drawStolpe(ctx, s, i) })),
      { x: PL.cx, y: 1e5 + 1, kind: 'hjartgirlang', draw: (ctx) => { drawGirlanger(ctx); drawStiger(ctx); } },
    ];
  };
  // kvällen: hjärtlamporna i girlangerna och ett rosa sken kring bågen
  function glow(ctx) {
    if (!aktiv || !(env.dark > 0.05)) return;
    const d = Math.min(1, env.dark * 2);
    for (const [a, b, h] of girlanger()) langs(a, b, h, (x, y, i, n) => {
      if (i % 6 !== 0 || i === 0 || i >= n) return;
      const pa = ((i / 6 | 0) + Math.floor(t * 2)) % 3;
      ctx.globalAlpha = d; ctx.fillStyle = ['#ffd0dc', '#fff0a0', '#ffe0ec'][pa]; ctx.fillRect(x, y + 1, 1, 1);
      ctx.fillStyle = 'rgba(255,170,200,.3)'; ctx.fillRect(x - 1, y, 3, 3);
    });
    ctx.globalAlpha = d * 0.85; ctx.drawImage(mall(BALL, ROD), BAGE.x - 5, BAGE.y - POST_H - R_BAGE - 5);   // det stora hjärtat lyser
    ctx.globalAlpha = d * 0.18; ctx.fillStyle = '#ff8ab0'; ctx.fillRect(BAGE.x - 9, BAGE.y - POST_H - R_BAGE - 9, 19, 17);
    ctx.globalAlpha = 1;
  }

  return {
    items, glow,
    obstacles: hjartanOppet() ? [
      [BORD.x - 13, BORD.y - 8, BORD.x + 14, BORD.y + 1],
      [BAGE.x - POST_DX - 3, BAGE.y - 3, BAGE.x - POST_DX + 3, BAGE.y + 1], [BAGE.x + POST_DX - 3, BAGE.y - 3, BAGE.x + POST_DX + 3, BAGE.y + 1],
      ...STOLPAR.map((s) => [s.x - 2, s.y - 2, s.x + 3, s.y + 1]),
    ] : [],
    update(dt) {
      if (pausad) return;
      t += dt;
      aktiv = hjartanAktiv();
      if (!aktiv) { stiger.length = 0; return; }
      const ute = !attract?.();
      if (ute && game?.() && !visat) { visat = true; setTimeout(() => toast($t('💕 Alla hjärtans dag på torget i stadsparken! Hämta en present till djuren vid hjärtbordet.'), 'good'), 1500); }
      if ((nasta -= dt) <= 0) { nasta = 0.9 + Math.random() * 1.4; stiger.push({ x: BORD.x - 8 + Math.random() * 14, y: BORD.y - 20, v: 7 + Math.random() * 5, f: Math.random() * 6, ramp: RAMPER[Math.floor(Math.random() * 3)], liv: 3 + Math.random() * 1.5 }); }
      for (let i = stiger.length - 1; i >= 0; i--) { const s = stiger[i]; s.y -= s.v * dt; s.liv -= dt; if (s.liv <= 0) stiger.splice(i, 1); }
      if (stiger.length > 30) stiger.splice(0, stiger.length - 30);
    },
    // klick: bordet (och värden bakom det) → gå fram och öppna rutan med uppdraget och gåvan
    bordAt: (x, y) => (aktiv && x >= BORD.x - 15 && x <= BORD.x + 15 && y >= BORD.y - 46 && y <= BORD.y + 3 ? { walk: { x: BORD.x, y: BORD.y + 10 } } : null),
    _debug: {
      aktiv: () => aktiv,
      kinds: () => items().map((i) => i.kind),
      stiger: () => stiger.length,
      paus: (p) => { pausad = !!p; },
      BAGE, BORD, STOLPAR,
    },
  };
}
