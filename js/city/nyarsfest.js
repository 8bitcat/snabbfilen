// 🎆 NYÅRSFESTEN I PIXELSTADEN – torget med fontänen i stadsparken, 28 december – 2 januari (telefonens datum,
// js/core/nyar.js). App Store-händelsen "Nyårsfesten i Pixelstaden" (app/tools/asc-event.mjs EVENTS.nyar).
//
//   • PYNTET (hela dagen): NYÅRSPORTEN över gången in till torget från norr – en klocka som går efter spelets
//     klocka och en tavla med "GOTT NYTT ÅR" och årtalet – girlanger med vimplar och lampor, ballonger på
//     stolparna och NYÅRSBORDET, där värden delar ut en gratis glitterpartyhatt och ett tomtebloss.
//   • FOLKET i staden har partyhattar (life.js frågar env.nyarLook), och på kvällen står festfolk på torget.
//   • FYRVERKERIET (spelets klocka): enstaka raketer över himlen när det är mörkt, och ett stort fyrverkeri över
//     torget varje kvällstimme kl. 20, 21, 22 och 23 – det sista formar årtalet.
//   • TOLVSLAGET på nyårsafton (31 december): när spelets klocka närmar sig midnatt står den still på 23:59 medan
//     torget räknar ner från tio. Sedan det största fyrverkeriet, konfetti och "Gott nytt år 2027!". Efteråt går
//     man hem och somnar gott (game.js _nyarNatt – ingen utmattning den natten).
//   • TOMTEBLOSSET i handen gnistrar på riktigt i mörkret.
//
// Kontrakt (som fest.js): createNyar(env, { game, me, attract, bloss }) → { items(), glow(ctx, view), hud(ctx, w, h, sb),
//   update(dt), obstacles, bordAt(x, y), portAt(x, y), portText(), _debug }
//   game() = spelet, me() = { x, y, dir }, attract() = menyns bakgrundsstad, bloss() = { x, y, dir } eller null
//   (figurens hand syns inte: bussen, cykeln) – bara när figuren håller i tomteblosset.
import { drawPerson, makeLook } from '../core/people.js';
import { SMALL, BIG, ctxText, textW, hash } from '../core/floor-pix.js';
import { PARK_LAYOUT } from './map.js';
import { $t } from '../core/i18n.js';
import { toast } from '../core/ui.js';
import { arFest } from './fest.js';
import { nyarOppet, nyarsafton, nyaAret, nyarDag, nyarNu } from '../core/nyar.js';

const PL = PARK_LAYOUT.plaza;                                      // { cx 934, cy 366, r 42 }
export const PORT = { x: PL.cx, y: PL.cy - 40 };                   // nyårsporten över gången från norr (934, 326)
export const BORD = { x: PL.cx - 40, y: PL.cy - 44 };              // nyårsbordet på gräset nordväst om fontänen (894, 322)
export const STOLPAR = [{ x: PL.cx - 72, y: PL.cy - 14 }, { x: PL.cx + 72, y: PL.cy - 14 }];   // ballongstolparna väster och öster om torget
const POST_DX = 20, POST_H = 42;                                   // portens stolpar: ±20 från mitten, 42 höga
// festfolket på torget på kvällen: [x, y, riktning]
const FOLK = [[897, 364, 'right'], [971, 364, 'left'], [902, 380, 'down'], [968, 380, 'down'], [925, 341, 'down'], [946, 342, 'down']];
const VARD = { skin: '#c68a5c', hair: '#1d1714', style: 'curly', top: 'jacket', shirt: '#2d3a8c', accent: '#e8b830', bottom: 'pants', pants: '#1e2440', shoes: '#6b3e1e', hat: 'nyar', cap: '#e060b0', bag: 'tomtebloss', build: 5, kid: false };

// ---------- färgerna (ramp: ljus uppifrån vänster, mörkaste tonen är konturen – aldrig svart) ----------
const NAVY = { hi: '#4a5cb8', base: '#2d3a8c', lo: '#1e2a66', dk: '#161c44' };
const GULD = { hi: '#fff0a0', base: '#e8b830', lo: '#b8862a', dk: '#7a5418' };
const SILV = { hi: '#f4f6fa', base: '#c4c9d4', lo: '#80879a', dk: '#4a4e66' };
const GRADDE = '#fff8ec', GRADDE_LO = '#e8dcc8', GRADDE_DK = '#b8a890';
const BALLONG = [
  { hi: '#fff0a0', base: '#e8b830', lo: '#b8862a', dk: '#7a5418' },
  { hi: '#f4f6fa', base: '#c4c9d4', lo: '#80879a', dk: '#4a4e66' },
  { hi: '#ffd0ec', base: '#e060b0', lo: '#a83a84', dk: '#5e2050' },
  { hi: '#c8e4ff', base: '#3a7bd5', lo: '#2a5aa8', dk: '#1e2f6a' },
  { hi: '#ffc0b0', base: '#d83a4a', lo: '#9a2230', dk: '#5e1626' },
];
// fyrverkeriets färger: från vitglödande till färgens mörkaste ton
const RAMP = {
  guld: ['#fff8ec', '#fff0a0', '#f8d860', '#e8b830', '#c07a20', '#8a4a1a'],
  rod: ['#fff8ec', '#ffc0b0', '#f06a5a', '#d83a4a', '#9a2230', '#5e1626'],
  bla: ['#fff8ec', '#c8e4ff', '#6fb0f4', '#3a7bd5', '#2a5aa8', '#1e2f6a'],
  gron: ['#fff8ec', '#d0f4b0', '#7ad070', '#46a35a', '#2f7a42', '#1c4a2c'],
  rosa: ['#fff8ec', '#ffd0ec', '#f290c8', '#e060b0', '#a83a84', '#5e2050'],
  silver: ['#fff8ec', '#f4f6fa', '#d2d8e4', '#a8b0c4', '#7a8098', '#4a4e66'],
  lila: ['#fff8ec', '#e8d8ff', '#b890f0', '#8e5bd1', '#5e3a98', '#38245e'],
};
const FARGER = Object.keys(RAMP);
const KONFETTI = ['#d83a4a', '#e8b830', '#3a7bd5', '#46a35a', '#e060b0', '#fff8ec', '#8e5bd1', '#c4c9d4'];
const HATTFARG = ['#8e5bd1', '#d83a4a', '#3a7bd5', '#e8b830', '#46a35a', '#e060b0', '#2aa39a', '#c4c9d4'];

// ---------- små ritverktyg ----------
const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
const R = (x, px, py, w, h, c) => { x.fillStyle = c; x.fillRect(px, py, w, h); };
// en låda med kontur i rampens mörkaste ton, ljus överkant/vänsterkant och skugga nere/höger
function lada(x, px, py, w, h, r) {
  R(x, px - 1, py - 1, w + 2, h + 2, r.dk);
  R(x, px, py, w, h, r.base);
  R(x, px, py, w, 1, r.hi); R(x, px, py, 1, h, r.hi);
  R(x, px + w - 1, py + 1, 1, h - 1, r.lo); R(x, px + 1, py + h - 1, w - 1, 1, r.lo);
}
// text med skugga snett nedåt höger (ljuset uppifrån vänster)
function skuggText(x, F, s, px, py, col, skugga, scale = 1) { ctxText(x, F, s, px + scale, py + scale, skugga, scale); ctxText(x, F, s, px, py, col, scale); }
// radbrytning: ord för ord tills raden blir bredare än max
function bryt(F, s, max, scale = 1) {
  const ord = String(s).split(/\s+/).filter(Boolean), rader = [];
  let rad = '';
  for (const o of ord) { const prov = rad ? rad + ' ' + o : o; if (rad && textW(F, prov, scale) > max) { rader.push(rad); rad = o; } else rad = prov; }
  if (rad) rader.push(rad);
  return rader.length ? rader : [''];
}

// ---------- NYÅRSPORTEN (cachad per språk och år): stolparna, tavlan och urtavlan ----------
// Bilden: bredd W, porten står med stolparnas fötter på nedre kanten; mitten i x = W/2.
const portCache = new Map();
let utanText = false;   // (bilderna till App Store-händelsen: Apple visar namnet, så tavlan får stjärnor i stället för text)
function portBild(ar) {
  const rubrik = utanText ? '' : $t('GOTT NYTT ÅR'), nyckel = rubrik + '|' + ar + '|' + utanText;
  if (portCache.has(nyckel)) return portCache.get(nyckel);
  const rader = utanText ? ['NNNNNNNNN'] : bryt(SMALL, rubrik, 62), ars = utanText ? '0000' : String(ar);
  const tw = Math.max(...rader.map((r) => textW(SMALL, r)), textW(BIG, ars)) + 10;
  const tavW = Math.max(52, tw + (tw % 2)), tavH = 4 + rader.length * 6 + 1 + 7 + 4;
  const W = tavW + 8, URH = 15, H = POST_H + tavH - 6 + URH + 2;
  const [c, x] = duk(W, H), mx = W / 2;
  // stolparna (marinblå med guldspiral)
  for (const sx of [mx - POST_DX - 1, mx + POST_DX - 1]) {
    lada(x, sx, H - POST_H, 3, POST_H, NAVY);
    for (let y = H - POST_H + 2; y < H - 1; y++) if ((y + (sx > mx ? 2 : 0)) % 4 === 0) { R(x, sx + ((y >> 2) % 3), y, 1, 1, GULD.base); }
    R(x, sx - 1, H - 2, 5, 2, NAVY.dk); R(x, sx, H - 2, 3, 1, NAVY.lo);                         // foten
  }
  // tavlan: marinblå med guldram och små lampor längs kanterna
  const ty = H - POST_H - tavH + 6, tx = Math.round(mx - tavW / 2);
  lada(x, tx, ty, tavW, tavH, NAVY);
  R(x, tx + 1, ty + 1, tavW - 2, 1, GULD.base); R(x, tx + 1, ty + tavH - 2, tavW - 2, 1, GULD.lo);
  R(x, tx + 1, ty + 1, 1, tavH - 2, GULD.hi); R(x, tx + tavW - 2, ty + 1, 1, tavH - 2, GULD.lo);
  for (let i = 3; i < tavW - 3; i += 4) { R(x, tx + i, ty - 1, 1, 1, GULD.lo); R(x, tx + i, ty + tavH, 1, 1, GULD.lo); }
  const yy = ty + 4 + rader.length * 6 + 1;
  if (utanText) {
    // stjärnor i guld och silver på tavlan
    for (const [sx, sy, r] of [[-18, 6, GULD], [-6, 11, SILV], [6, 5, GULD], [17, 12, SILV], [0, 15, GULD], [-13, 15, GULD], [13, 3, GULD]]) {
      const px = Math.round(mx + sx), py = ty + sy;
      R(x, px - 1, py, 3, 1, r.base); R(x, px, py - 1, 1, 3, r.base); R(x, px, py, 1, 1, r.hi);
      if (r === GULD) { R(x, px - 2, py, 1, 1, r.lo); R(x, px + 2, py, 1, 1, r.lo); R(x, px, py - 2, 1, 1, r.lo); R(x, px, py + 2, 1, 1, r.lo); }
    }
  } else {
    rader.forEach((r, i) => skuggText(x, SMALL, r, Math.round(mx - textW(SMALL, r) / 2), ty + 4 + i * 6, GULD.hi, NAVY.dk));
    skuggText(x, BIG, ars, Math.round(mx - textW(BIG, ars) / 2), yy, GULD.base, NAVY.dk);
  }
  // årtalets översta rad lite ljusare (ljuset uppifrån)
  const id = x.getImageData(0, yy, W, 1), d = id.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] === 0xe8 && d[i + 1] === 0xb8 && d[i + 2] === 0x30) { d[i] = 0xff; d[i + 1] = 0xf0; d[i + 2] = 0xa0; }
  x.putImageData(id, 0, yy);
  // urtavlan ovanpå: gräddvit med guldkant (visarna ritas levande)
  const ucx = Math.round(mx), ucy = ty - 8;
  for (let yy2 = -7; yy2 <= 7; yy2++) for (let xx = -7; xx <= 7; xx++) {
    const r2 = xx * xx + yy2 * yy2;
    if (r2 > 52) continue;
    const kant = r2 > 33, ljus = xx + yy2 < 0;
    R(x, ucx + xx, ucy + yy2, 1, 1, r2 > 44 ? GULD.dk : kant ? (ljus ? GULD.hi : GULD.lo) : (xx + yy2 > 6 ? GRADDE_LO : GRADDE));
  }
  for (const [dx, dy] of [[0, -5], [5, 0], [0, 5], [-5, 0]]) R(x, ucx + dx, ucy + dy, 1, 1, NAVY.base);
  for (const [dx, dy] of [[3, -4], [4, -3], [4, 3], [3, 4], [-3, 4], [-4, 3], [-4, -3], [-3, -4]]) R(x, ucx + dx, ucy + dy, 1, 1, GRADDE_DK);
  R(x, ucx - 1, ucy + 7, 3, 1, GULD.dk);                                                         // fästet mot tavlan
  const ut = { c, W, H, tx, ty, tavW, tavH, ucx, ucy, rader, yy };
  portCache.set(nyckel, ut);
  return ut;
}

// ---------- NYÅRSBORDET (cachat): duk med guldfrans, partyhattar, en burk med tomtebloss och kortet GRATIS ----------
const bordCache = new Map();
function bordBild() {
  const s = utanText ? '' : $t('GRATIS');
  if (bordCache.has(s)) return bordCache.get(s);
  const W = 34, H = 26, [c, x] = duk(W, H), b0 = 5, top = 12;
  // bordsskivan med duken (framsidan hänger ner till marken)
  R(x, b0 - 1, top - 1, 26, 13, GRADDE_DK);
  R(x, b0, top, 24, 4, GRADDE);
  R(x, b0, top + 3, 24, 1, GRADDE_LO);
  R(x, b0, top + 4, 24, 7, GRADDE_LO); for (let i = 0; i < 24; i += 3) R(x, b0 + i, top + 5, 1, 5, GRADDE_DK);   // vecken
  for (let i = 0; i < 24; i++) R(x, b0 + i, top + 10, 1, 1, i % 2 ? GULD.base : GULD.lo);                        // guldfransen
  R(x, b0 + 23, top, 1, 10, GRADDE_DK);
  // tre partyhattar på bordet
  [[b0 + 3, BALLONG[2]], [b0 + 8, BALLONG[3]], [b0 + 13, BALLONG[0]]].forEach(([hx, r]) => {
    R(x, hx + 1, top - 6, 1, 1, GRADDE); R(x, hx + 1, top - 5, 1, 1, r.dk);
    R(x, hx, top - 4, 3, 1, r.dk); R(x, hx, top - 4, 2, 1, r.hi); R(x, hx + 1, top - 5, 1, 1, r.base);
    R(x, hx - 1, top - 3, 5, 2, r.dk); R(x, hx, top - 3, 3, 2, r.base); R(x, hx, top - 3, 1, 2, r.hi); R(x, hx + 2, top - 3, 1, 2, r.lo);
    R(x, hx - 1, top - 1, 5, 1, GULD.base);
  });
  // burken med tomtebloss
  const jx = b0 + 18;
  for (const [i, dx] of [[0, -1], [1, 0], [2, 1], [3, 2]]) { R(x, jx + dx + 1, top - 9 + (i % 2), 1, 6, SILV.lo); R(x, jx + dx + 1, top - 10 + (i % 2), 1, 1, GULD.hi); }
  lada(x, jx, top - 4, 4, 4, SILV); R(x, jx + 1, top - 3, 1, 2, SILV.hi);
  // kortet GRATIS framför duken
  const kw = textW(SMALL, s) + 4, kx = Math.round(W / 2 - kw / 2), ky = top + 4;
  if (s) {
    R(x, kx - 1, ky - 1, kw + 2, 9, GULD.dk); R(x, kx, ky, kw, 7, GRADDE); R(x, kx, ky + 6, kw, 1, GRADDE_LO);
    ctxText(x, SMALL, s, kx + 2, ky + 1, NAVY.lo);
  }
  const ut = { c, W, H, kw, kx };
  bordCache.set(s, ut);
  return ut;
}

// ---------- ballongerna och stolparna ----------
const BALL_RADER = ['..ddd..', '.dhbbd.', 'dhbbbld', 'dbbbbld', 'dbbbbld', '.dbbld.', '..dld..', '...d...'];
const ballongBild = BALLONG.map((r) => {
  const [c, x] = duk(7, 8), P = { d: r.dk, h: r.hi, b: r.base, l: r.lo };
  BALL_RADER.forEach((rad, j) => [...rad].forEach((ch, i) => { if (P[ch]) R(x, i, j, 1, 1, P[ch]); }));
  R(x, 2, 2, 1, 1, GRADDE);                                                                  // blänket
  return c;
});
const STOLPE_H = 30;
const stolpBild = (() => {
  const [c, x] = duk(6, STOLPE_H + 4);
  lada(x, 2, 4, 2, STOLPE_H, SILV);
  R(x, 1, 0, 4, 4, GULD.dk); R(x, 2, 1, 2, 2, GULD.base); R(x, 2, 1, 1, 1, GULD.hi);
  R(x, 1, STOLPE_H + 2, 4, 2, SILV.dk);
  return c;
})();

// ---------- partyhattarna på folket i staden ----------
const festLooks = new WeakMap();
function festLook(L) {
  if (!L || typeof L !== 'object') return L;
  let f = festLooks.get(L);
  if (!f) {
    const k = [...String(L.shirt || '') + String(L.hair || '') + String(L.pants || '')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    f = { ...L, hat: 'party', cap: HATTFARG[k % HATTFARG.length], accent: L.accent || '#f4f1ea' };
    festLooks.set(L, f);
  }
  return f;
}

export function createNyar(env, { game, me, attract, bloss } = {}) {
  let t = 0, aktiv = false, visat = false;
  // fyrverkeriet
  const raketer = [], gnistor = [], konfetti = [], skarmKonfetti = [], blossGnistor = [];
  let blixt = null, nastaRaket = 2, popPaus = 0;
  // showerna: en per kvällstimme (dag:timme), och tolvslaget på nyårsafton
  let show = null, sistaShow = '', tolv = { fas: 'vantar', t: 0, dag: '' }, varnat = '', senast = 0;
  const festfolk = FOLK.map(([x, y, dir], i) => ({ x, y, dir, look: festLook(makeLook(() => hash(i, 41, 7))), fas: hash(i, 5, 2) * 6, jubel: 0 }));

  const ar = () => nyaAret(nyarNu());
  const morkt = () => env.dark > 0.15;
  const vy = () => env.view || { x: PL.cx - 192, y: PL.cy - 108, w: 384, h: 216 };
  const torgetSyns = () => { const v = vy(); return PL.cx + 120 > v.x && PL.cx - 120 < v.x + v.w && PL.cy + 60 > v.y && PL.cy - 120 < v.y + v.h; };
  const naraTorget = () => { const m = me?.(); return !!m && Math.hypot((m.x - PL.cx) / 1.4, m.y - PL.cy) < 120; };

  // ---------- fyrverkeriet ----------
  // en raket stiger från torget (eller underkanten av bilden) mot den övre delen av bilden och slår ut där
  function skjut({ typ, farg, x, y, fran } = {}) {
    const v = vy(), vid = torgetSyns();
    const mx = x ?? (vid ? PL.cx + (Math.random() * 2 - 1) * Math.min(130, v.w * 0.4) : v.x + 30 + Math.random() * (v.w - 60));
    const my = y ?? (v.y + 16 + Math.random() * Math.min(70, v.h * 0.35));
    const sx = fran?.x ?? (vid ? PL.cx + (Math.random() * 2 - 1) * 26 : mx + (Math.random() * 2 - 1) * 20);
    const sy = fran?.y ?? (vid ? PORT.y - 4 : v.y + v.h + 8);
    const ty = Math.min(my, sy - 30);
    raketer.push({ x: sx, y: sy, sx, sy, tx: mx, ty, v: 110 + Math.random() * 40, typ: typ || ['pion', 'pion', 'ring', 'pil', 'stjarn', 'hjarta', 'dubbel'][Math.floor(Math.random() * 7)], farg: farg || FARGER[Math.floor(Math.random() * FARGER.length)], spar: [] });
  }
  function small(x, y, typ, farg) {
    const ramp = RAMP[farg] || RAMP.guld;
    const add = (vx, vy2, liv, o = {}) => gnistor.push({ x, y, vx, vy: vy2, liv, alder: 0, ramp, g: o.g ?? 16, drag: o.drag ?? 1.2, spar: o.spar || 0, glitter: !!o.glitter, px: x, py: y, ...o.extra });
    if (typ === 'ring') { const n = 36, s = 30 + Math.random() * 6; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; add(Math.cos(a) * s, Math.sin(a) * s * 0.9, 1.4, { g: 10 }); } }
    else if (typ === 'pil') { const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = 18 + Math.random() * 10; add(Math.cos(a) * s, Math.sin(a) * s - 4, 2.4, { g: 22, drag: 1.6, spar: 1 }); } }
    else if (typ === 'hjarta') {
      const n = 28;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, hx = 16 * Math.sin(a) ** 3, hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); add(hx * 1.9, hy * 1.9, 1.5, { g: 6, drag: 1.5 }); }
    } else if (typ === 'stjarn') { const n = 46; for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 12 + Math.random() * 26; add(Math.cos(a) * s, Math.sin(a) * s, 1.6, { glitter: true }); } }
    else if (typ === 'dubbel') { const n = 30; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; add(Math.cos(a) * 34, Math.sin(a) * 30, 1.5); add(Math.cos(a + 0.1) * 16, Math.sin(a + 0.1) * 14, 1.3, { extra: { ramp: RAMP[FARGER[(FARGER.indexOf(farg) + 2) % FARGER.length]] } }); } }
    else if (typ === 'ar') {
      // årtalet i gnistor: BIG-typsnittets pixlar, tre punkter isär
      const s = String(ar()), w = textW(BIG, s) * 3;
      let i = 0;
      ctxPunkter(s, (px, py) => { const dx = px * 3 - w / 2, dy = py * 3 - 10; add(dx * 1.6, dy * 1.6, 2.2, { g: 3, drag: 1.7, extra: { glitter: (i++ % 3) === 0 } }); });
    } else { const n = 48; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.1, s = 24 + Math.random() * 12; add(Math.cos(a) * s, Math.sin(a) * s, 1.5); if (i % 2) add(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, 1.2); } }
    blixt = { x, y, farg, t: 0.18 };
    if (popPaus <= 0 && !attract?.()) { env.play?.('pop'); popPaus = 0.32; }
  }
  // BIG-typsnittets tända pixlar för en text (för årtalet i gnistor)
  function ctxPunkter(s, fn) {
    const fake = { fillStyle: '', fillRect: (px, py) => fn(px, py) };
    ctxText(fake, BIG, s, 0, 0, '#fff');
  }
  function fyrverkeri(dt) {
    popPaus -= dt;
    for (let i = raketer.length - 1; i >= 0; i--) {
      const r = raketer[i];
      const d = Math.hypot(r.tx - r.x, r.ty - r.y);
      r.spar.unshift([r.x, r.y]); if (r.spar.length > 5) r.spar.pop();
      if (d < r.v * dt + 1) { raketer.splice(i, 1); small(r.tx, r.ty, r.typ, r.farg); continue; }
      r.x += ((r.tx - r.x) / d) * r.v * dt + Math.sin(t * 30 + i) * 0.15; r.y += ((r.ty - r.y) / d) * r.v * dt;
    }
    for (let i = gnistor.length - 1; i >= 0; i--) {
      const p = gnistor[i];
      p.alder += dt;
      if (p.alder >= p.liv) { gnistor.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    if (gnistor.length > 1400) gnistor.splice(0, gnistor.length - 1400);
    if (blixt && (blixt.t -= dt) <= 0) blixt = null;
  }
  // konfetti över torget (världen) och över hela skärmen (tolvslaget)
  function stroKonfetti(n, skarm) {
    for (let i = 0; i < n; i++) {
      konfetti.push({ x: PL.cx - 90 + Math.random() * 180, y: PL.cy - 110 - Math.random() * 60, v: 10 + Math.random() * 14, f: Math.random() * 6, c: KONFETTI[i % KONFETTI.length], liv: 6 + Math.random() * 4 });
      if (skarm) skarmKonfetti.push({ x: Math.random(), y: -Math.random() * 0.6, v: 0.06 + Math.random() * 0.08, f: Math.random() * 6, c: KONFETTI[(i + 3) % KONFETTI.length], liv: 9 + Math.random() * 4 });
    }
  }

  // ---------- ritningen ----------
  const klocka = () => { const g = game?.(); if (tolv.fas === 'final' || tolv.fas === 'klar') return 0; return g ? Math.floor(g.min) : 12 * 60; };
  function drawPort(ctx) {
    const P = portBild(ar()), ox = Math.round(PORT.x - P.W / 2), oy = PORT.y - P.H + 1;
    ctx.fillStyle = 'rgba(20,12,30,.28)'; for (const sx of [-POST_DX, POST_DX]) ctx.fillRect(PORT.x + sx - 3, PORT.y - 1, 7, 3);   // markskuggorna
    ctx.drawImage(P.c, ox, oy);
    // visarna (spelets klocka; 00:00 efter tolvslaget)
    const m = klocka(), cx = ox + P.ucx, cy = oy + P.ucy;
    const vis = (vinkel, len, c) => { for (let i = 1; i <= len; i++) { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + Math.sin(vinkel) * i), Math.round(cy - Math.cos(vinkel) * i), 1, 1); } };
    vis(((m % 720) / 720) * Math.PI * 2, 3, NAVY.dk);
    vis(((m % 60) / 60) * Math.PI * 2, 5, NAVY.lo);
    ctx.fillStyle = GULD.dk; ctx.fillRect(cx, cy, 1, 1);
    // nedräkningen syns på tavlan
    if (tolv.fas === 'ned') {
      const n = String(nedSiffra()), w = textW(BIG, n, 2);
      ctx.fillStyle = NAVY.base; ctx.fillRect(ox + P.tx + 2, oy + P.ty + 2, P.tavW - 4, P.tavH - 4);
      skuggText(ctx, BIG, n, Math.round(ox + P.W / 2 - w / 2), oy + P.ty + Math.round((P.tavH - 14) / 2), GULD.hi, NAVY.dk, 2);
    }
  }
  function drawBord(ctx) {
    const B = bordBild(), ox = Math.round(BORD.x - B.W / 2), oy = BORD.y - B.H + 1;
    ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(BORD.x - 13, BORD.y - 1, 26, 3);
    ctx.drawImage(B.c, ox, oy);
  }
  const vardFrame = () => (Math.floor(t * 0.8) % 4 === 0 ? 4 : 0);   // (värden andas – armarna nere, blosset i handen)
  function drawStolpe(ctx, s, i) {
    ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(s.x - 3, s.y - 1, 7, 2);
    ctx.drawImage(stolpBild, s.x - 3, s.y - STOLPE_H - 3);
    ballonger(ctx, s.x, s.y - STOLPE_H - 2, i * 3, i ? 1 : -1);
  }
  // en klase med tre ballonger; sida −1/1 = klasen lutar utåt åt det hållet
  function ballonger(ctx, ax, ay, k0, sida = 0) {
    [[-6, -13], [0, -18], [6, -12]].forEach(([dx0, dy], j) => {
      const dx = dx0 + sida * 5;
      const k = k0 + j, bx = Math.round(ax + dx + Math.sin(t * 1.3 + k) * 1.2), by = Math.round(ay + dy + Math.sin(t * 1.7 + k * 2) * 1);
      // snöret från knuten ner till fästet
      const n = Math.max(1, Math.abs(ay - (by + 8)));
      ctx.fillStyle = SILV.lo; for (let i = 0; i <= n; i++) { const u = i / n; ctx.fillRect(Math.round(bx + 3 + (ax - bx - 3) * u), Math.round(by + 8 + (ay - by - 8) * u), 1, 1); }
      ctx.drawImage(ballongBild[k % ballongBild.length], bx, by);
    });
  }
  // girlangerna: [från, till, häng]; vimplar och lampor (lamporna tänds i mörkret, se glow)
  const toppar = () => [
    { x: PORT.x - POST_DX, y: PORT.y - POST_H + 2 }, { x: PORT.x + POST_DX, y: PORT.y - POST_H + 2 },
    { x: STOLPAR[0].x, y: STOLPAR[0].y - STOLPE_H }, { x: STOLPAR[1].x, y: STOLPAR[1].y - STOLPE_H },
  ];
  const girlanger = () => { const [a, b, c, d] = toppar(); return [[a, c, 7], [b, d, 7], [c, d, 18]]; };
  function langs(a, b, hang, fn) {
    const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
    for (let i = 0; i <= n; i++) { const u = i / n; fn(Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * hang), i, n); }
  }
  function drawGirlanger(ctx) {
    const V = [BALLONG[0], BALLONG[2], BALLONG[1], BALLONG[3]];
    for (const [a, b, h] of girlanger()) langs(a, b, h, (x, y, i, n) => {
      ctx.fillStyle = GULD.dk; ctx.fillRect(x, y, 1, 1);
      if (i % 4 === 2 && i < n - 1) { const r = V[(i >> 2) % V.length]; ctx.fillStyle = r.dk; ctx.fillRect(x - 1, y + 1, 4, 3); ctx.fillStyle = r.base; ctx.fillRect(x, y + 1, 2, 2); ctx.fillStyle = r.hi; ctx.fillRect(x, y + 1, 1, 1); ctx.fillStyle = r.lo; ctx.fillRect(x + 1, y + 3, 1, 1); }
      if (i % 4 === 0 && i > 0 && i < n) { ctx.fillStyle = GRADDE_LO; ctx.fillRect(x, y + 1, 1, 1); }
    });
  }
  const festfolkSyns = () => aktiv && (env.hour >= 18 || tolv.fas !== 'vantar') && !arFest();
  function drawFolk(ctx, p) {
    const jubel = p.jubel > 0 || tolv.fas === 'final';
    const f = jubel ? (Math.floor(t * 3 + p.fas) % 2 ? 10 : 4) : (Math.floor(t * 0.5 + p.fas) % 5 === 0 ? 4 : 0);
    drawPerson(ctx, p.x, p.y - (jubel && Math.floor(t * 6 + p.fas) % 2 ? 1 : 0), p.look, jubel && p.dir === 'up' ? 'down' : p.dir, f);
  }

  const items = () => {
    if (!aktiv) return [];
    const L = [
      { x: PORT.x, y: PORT.y, kind: 'nyarport', draw: (ctx) => drawPort(ctx) },
      { x: BORD.x, y: BORD.y - 7, kind: 'nyarvard', draw: (ctx) => drawPerson(ctx, BORD.x + 2, BORD.y - 7, VARD, 'down', vardFrame()) },
      { x: BORD.x, y: BORD.y, kind: 'nyarbord', draw: (ctx) => drawBord(ctx) },
      ...STOLPAR.map((s, i) => ({ x: s.x, y: s.y, kind: 'nyarstolpe', draw: (ctx) => drawStolpe(ctx, s, i) })),
      { x: PL.cx, y: 1e5 + 1, kind: 'nyargirlang', draw: (ctx) => { drawGirlanger(ctx); const [a, b] = toppar(); ballonger(ctx, a.x - 2, a.y + 14, 7, -2); ballonger(ctx, b.x + 2, b.y + 14, 9, 2); drawKonfetti(ctx); } },
    ];
    if (festfolkSyns()) for (const p of festfolk) L.push({ x: p.x, y: p.y, kind: 'nyarfolk', draw: (ctx) => drawFolk(ctx, p) });
    return L;
  };
  function drawKonfetti(ctx) {
    for (const k of konfetti) { ctx.fillStyle = k.c; ctx.fillRect(Math.round(k.x + Math.sin(t * 2 + k.f) * 3), Math.round(k.y), (Math.floor(t * 6 + k.f) % 2) ? 2 : 1, 1); }
  }
  // ljuset (efter kvällsmörkret): fyrverkeriet, girlangernas lampor, tavlan och urtavlan, tomteblosset
  function glow(ctx) {
    if (!aktiv) return;
    const P = portBild(ar()), ox = Math.round(PORT.x - P.W / 2), oy = PORT.y - P.H + 1, d = Math.min(1, env.dark * 2);
    // tavlan och urtavlan lyser (texten och lamporna i full färg ovanpå mörkret)
    ctx.globalAlpha = d * 0.85; ctx.drawImage(P.c, P.tx - 1, P.ty - 16, P.tavW + 2, P.tavH + 17, ox + P.tx - 1, oy + P.ty - 16, P.tavW + 2, P.tavH + 17); ctx.globalAlpha = 1;
    drawPortLjus(ctx, P, ox, oy);
    for (const [a, b, h] of girlanger()) langs(a, b, h, (x, y, i, n) => {
      if (i % 4 !== 0 || i === 0 || i >= n) return;
      const pa = ((i >> 2) + Math.floor(t * 2)) % 3;
      ctx.fillStyle = ['#fff0a0', '#ffd0ec', '#c8e4ff'][pa]; ctx.fillRect(x, y + 1, 1, 1);
      ctx.fillStyle = 'rgba(255,240,190,.28)'; ctx.fillRect(x - 1, y, 3, 3);
    });
    // blixten från en smäll lyser upp marken lite
    if (blixt) { const c = RAMP[blixt.farg]?.[2] || '#fff0a0', v = vy(); ctx.globalAlpha = Math.min(0.1, blixt.t * 0.6); ctx.fillStyle = c; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.globalAlpha = 1; }
    drawFyrverkeri(ctx);
    drawBloss(ctx);
  }
  function drawPortLjus(ctx, P, ox, oy) {
    for (let i = 3; i < P.tavW - 3; i += 4) {
      const pa = ((i >> 2) + Math.floor(t * 3)) % 4;
      if (pa === 3) continue;
      ctx.fillStyle = ['#fff0a0', '#ffd0ec', '#c8e4ff'][pa];
      ctx.fillRect(ox + P.tx + i, oy + P.ty - 1, 1, 1); ctx.fillRect(ox + P.tx + i, oy + P.ty + P.tavH, 1, 1);
    }
    if (tolv.fas === 'ned') drawPort(ctx);
  }
  function drawFyrverkeri(ctx) {
    for (const r of raketer) {
      r.spar.forEach(([x, y], i) => { ctx.fillStyle = ['#fff0a0', '#f8d860', '#f0a030', '#c07a20', '#8a4a1a'][i]; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); });
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(Math.round(r.x), Math.round(r.y) - 1, 1, 2);
    }
    for (const p of gnistor) {
      const f = p.alder / p.liv, ramp = p.ramp, k = Math.min(ramp.length - 1, Math.floor(f * ramp.length * 0.999));
      if (p.glitter && f > 0.45 && Math.floor((t + p.vx) * 14) % 3 === 0) continue;   // gnistrar (blinkar) mot slutet
      ctx.globalAlpha = f > 0.78 ? Math.max(0, (1 - f) / 0.22) : 1;
      const x = Math.round(p.x), y = Math.round(p.y);
      if (p.spar || f < 0.5) { ctx.fillStyle = ramp[Math.min(ramp.length - 1, k + 2)]; ctx.fillRect(Math.round(p.px), Math.round(p.py), 1, 1); }
      ctx.fillStyle = ramp[k];
      if (f < 0.22) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = ramp[0]; ctx.fillRect(x, y, 1, 1); }
      else ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  // tomteblossets levande gnistor vid handen (samma punkt som stjärnan i figuren, js/core/people/acc.js tomtebloss)
  const HAND = { down: [-9, -21], up: [8, -21], right: [3, -21], left: [-4, -21] };
  function drawBloss(ctx) {
    for (const s of blossGnistor) { const f = s.a / s.liv; ctx.fillStyle = f < 0.3 ? '#fff8ec' : f < 0.6 ? '#f8d860' : '#f0a030'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); }
    const b = blossPos();
    if (b) { ctx.fillStyle = 'rgba(255,230,150,.22)'; ctx.fillRect(b.x - 3, b.y - 3, 7, 7); ctx.fillStyle = 'rgba(255,248,236,.9)'; ctx.fillRect(b.x, b.y, 1, 1); }
  }
  const blossPos = () => { const b = bloss?.(); if (!b) return null; const o = HAND[b.dir] || HAND.down; return { x: Math.round(b.x + o[0]), y: Math.round(b.y + o[1]) }; };

  // ---------- skärmen: nedräkningen, "Gott nytt år!" och konfettin över allt ----------
  const NED = 10, FINAL = 32;
  const nedSiffra = () => Math.max(1, NED - Math.floor(tolv.t));
  function hud(ctx, W, H, sb = { x0: 0, y0: 0, x1: W, y1: H }) {
    if (!aktiv) return;
    const mx = Math.round((sb.x0 + sb.x1) / 2);
    if (tolv.fas === 'ned') {
      const n = String(nedSiffra()), sc = 4, w = textW(BIG, n, sc), y = sb.y0 + 20;
      konturText(ctx, BIG, n, mx - Math.round(w / 2), y, GULD.base, sc);
      const s = $t('Nedräkning till tolvslaget'), w2 = textW(SMALL, s);
      konturText(ctx, SMALL, s, mx - Math.round(w2 / 2), y + 7 * sc + 6, GRADDE, 1);
    }
    if (tolv.fas === 'final' && tolv.t < 9) {
      const s = $t`Gott nytt år ${ar()}!`, sc = textW(BIG, s, 2) <= (sb.x1 - sb.x0) - 16 ? 2 : 1;
      const rader = bryt(BIG, s, (sb.x1 - sb.x0) - 16, sc), hopp = Math.floor(t * 4) % 2;
      rader.forEach((r, i) => konturText(ctx, BIG, r, mx - Math.round(textW(BIG, r, sc) / 2), sb.y0 + 18 + hopp + i * (7 * sc + 4), i % 2 ? GULD.hi : GULD.base, sc));
    }
    for (const k of skarmKonfetti) { const x = Math.round(sb.x0 + k.x * (sb.x1 - sb.x0) + Math.sin(t * 2 + k.f) * 3), y = Math.round(sb.y0 + k.y * (sb.y1 - sb.y0)); if (y < sb.y0 - 2) continue; ctx.fillStyle = k.c; ctx.fillRect(x, y, (Math.floor(t * 6 + k.f) % 2) ? 2 : 1, (Math.floor(t * 6 + k.f) % 2) ? 1 : 2); }
  }
  function konturText(ctx, F, s, x, y, col, sc) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) ctxText(ctx, F, s, x + dx, y + dy, NAVY.dk, sc);
    ctxText(ctx, F, s, x + 1, y + 1, NAVY.dk, sc);
    ctxText(ctx, F, s, x, y, col, sc);
  }

  // ---------- en show: raketer tätt i [sek] sekunder, sist årtalet ----------
  function startaShow(sek = 22, tat = 0.45) { show = { t: 0, sek, tat, nasta: 0, ar: false }; }
  function uppdateraShow(dt) {
    if (!show) return;
    show.t += dt;
    if ((show.nasta -= dt) <= 0 && show.t < show.sek - 3) {
      show.nasta = show.tat * (0.4 + Math.random());
      skjut();
      if (Math.random() < 0.35) skjut();
    }
    if (!show.ar && show.t >= show.sek - 3) { show.ar = true; const v = vy(); skjut({ typ: 'ar', farg: 'guld', x: torgetSyns() ? PL.cx : v.x + v.w / 2, y: v.y + Math.min(46, v.h * 0.3) }); }
    if (show.t >= show.sek) show = null;
  }

  // ---------- tolvslaget på nyårsafton ----------
  function uppdateraTolv(dt, g) {
    const dag = nyarDag();
    if (tolv.dag !== dag) tolv = { fas: 'vantar', t: 0, dag };
    if (!g || attract?.()) return;
    if (tolv.fas === 'vantar') {
      if (!nyarsafton()) return;
      if (g.min >= 23 * 60 + 45 && varnat !== dag && g.min < 23 * 60 + 50) { varnat = dag; toast($t('🎆 Snart tolvslag! Nedräkningen börjar på torget i stadsparken.'), 'good'); }
      if (g.min >= 23 * 60 + 50) { tolv.fas = 'ned'; tolv.t = 0; show = null; env.play?.('ding'); }
      return;
    }
    if (tolv.fas === 'ned' || tolv.fas === 'final') g.min = 23 * 60 + 59;   // spelets klocka står still på 23:59 under nedräkningen och firandet
    tolv.t += dt;
    if (tolv.fas === 'ned') {
      const fore = NED - Math.floor(tolv.t - dt), nu = NED - Math.floor(tolv.t);
      if (nu !== fore && nu >= 1) env.play?.('ding');
      if (tolv.t >= NED) {
        tolv.fas = 'final'; tolv.t = 0;
        env.play?.('fanfare');
        stroKonfetti(140, true);
        for (let i = 0; i < 6; i++) skjut({ typ: ['pion', 'ring', 'dubbel', 'stjarn', 'hjarta', 'pil'][i] });
        g.glad?.(8, $t('Gott nytt år!'), 'nyar-tolv', 8);
        env.nyarJubel = true;
        startaShow(FINAL - 2, 0.16);
      }
    } else if (tolv.fas === 'final') {
      if (Math.floor(tolv.t * 2) !== Math.floor((tolv.t - dt) * 2) && tolv.t < 12) stroKonfetti(14, true);
      if (tolv.t >= FINAL) { tolv.fas = 'klar'; g._nyarNatt = true; }   // nu går klockan igen – vid midnatt somnar man gott (game.js passTime)
    }
  }

  return {
    items, glow, hud,
    obstacles: nyarOppet() ? [
      [BORD.x - 13, BORD.y - 8, BORD.x + 14, BORD.y + 1],
      [PORT.x - POST_DX - 2, PORT.y - 3, PORT.x - POST_DX + 3, PORT.y + 1], [PORT.x + POST_DX - 2, PORT.y - 3, PORT.x + POST_DX + 3, PORT.y + 1],
      ...STOLPAR.map((s) => [s.x - 2, s.y - 2, s.x + 3, s.y + 1]),
    ] : [],
    update(dt) {
      if (pausad) return;   // (bilderna till App Store-händelsen fryser fyrverkeriet)
      t += dt;
      const nu = performance.now();
      if (senast && nu - senast > 3000 && tolv.fas === 'ned') tolv.fas = 'vantar';   // (man var borta från staden mitt i nedräkningen)
      senast = nu;
      aktiv = nyarOppet();
      env.nyarLook = aktiv ? festLook : null;
      if (!aktiv) { raketer.length = 0; gnistor.length = 0; konfetti.length = 0; skarmKonfetti.length = 0; show = null; return; }
      const g = game?.(), ute = !attract?.();
      if (ute && g && !visat) { visat = true; setTimeout(() => toast($t('🎉 Nyårsfest på torget i stadsparken! Hämta en gratis partyhatt och ett tomtebloss vid nyårsbordet.'), 'good'), 1500); }
      // showerna varje kvällstimme 20–23 (spelets klocka)
      if (g && ute && tolv.fas === 'vantar') {
        const timme = Math.floor(g.min / 60), nyckel = nyarDag() + ':' + (g.day || 0) + ':' + timme;
        if (timme >= 20 && timme <= 23 && g.min % 60 < 20 && sistaShow !== nyckel) {
          sistaShow = nyckel; startaShow();
          if (!naraTorget()) toast($t('🎆 Fyrverkeri över torget i stadsparken!'), 'good');
        }
      }
      uppdateraTolv(dt, g);
      uppdateraShow(dt);
      // enstaka raketer över himlen när det är mörkt
      if (morkt() && !show) { if ((nastaRaket -= dt) <= 0) { nastaRaket = 1.6 + Math.random() * 2.8; skjut(); } }
      fyrverkeri(dt);
      // festfolket jublar när det smäller nära
      for (const p of festfolk) { p.jubel = Math.max(0, p.jubel - dt); if (blixt && blixt.t > 0.15 && Math.random() < 0.2) p.jubel = 1.2; }
      for (let i = konfetti.length - 1; i >= 0; i--) { const k = konfetti[i]; k.y += k.v * dt; k.liv -= dt; if (k.liv <= 0 || k.y > PL.cy + 50) konfetti.splice(i, 1); }
      for (let i = skarmKonfetti.length - 1; i >= 0; i--) { const k = skarmKonfetti[i]; k.y += k.v * dt; k.liv -= dt; if (k.liv <= 0 || k.y > 1.05) skarmKonfetti.splice(i, 1); }
      // tomteblossets gnistor
      const b = morkt() ? blossPos() : null;
      if (b) for (let i = 0; i < 2; i++) { const a = Math.random() * Math.PI * 2, s = 8 + Math.random() * 16; blossGnistor.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, a: 0, liv: 0.18 + Math.random() * 0.2 }); }
      for (let i = blossGnistor.length - 1; i >= 0; i--) { const s = blossGnistor[i]; s.a += dt; s.x += s.vx * dt; s.y += s.vy * dt + 10 * dt * s.a; if (s.a >= s.liv) blossGnistor.splice(i, 1); }
      if (blossGnistor.length > 120) blossGnistor.splice(0, blossGnistor.length - 120);
    },
    // klick: bordet (och värden bakom det) → gå fram och öppna nyårsbordet
    bordAt: (x, y) => (aktiv && x >= BORD.x - 15 && x <= BORD.x + 15 && y >= BORD.y - 46 && y <= BORD.y + 3 ? { walk: { x: BORD.x, y: BORD.y + 10 } } : null),
    portAt: (x, y) => { if (!aktiv) return false; const P = portBild(ar()), ox = PORT.x - P.W / 2, oy = PORT.y - P.H + 1; return x >= ox + P.tx && x <= ox + P.tx + P.tavW && y >= oy + P.ucy - 8 && y <= oy + P.ty + P.tavH; },
    portText: () => (nyarsafton() ? $t('🎆 Nyårsafton! Fyrverkeri över torget kl. 20, 21, 22 och 23 – och nedräkning till tolvslaget vid midnatt.') : $t('🎆 Nyårsfesten: fyrverkeri över torget varje kväll kl. 20, 21, 22 och 23.')),
    _debug: {
      aktiv: () => aktiv,
      show: (sek, tat) => { startaShow(sek, tat); return true; },
      skjut: (o) => { skjut(o); return raketer.length; },
      small: (x, y, typ, farg) => { small(x, y, typ || 'pion', farg || 'guld'); return gnistor.length; },
      tolv: () => ({ ...tolv }),
      starta: () => { tolv = { fas: 'ned', t: 0, dag: nyarDag() }; return true; },
      hoppa: (sek) => { tolv.t += sek; return tolv.fas; },
      fyr: () => ({ raketer: raketer.length, gnistor: gnistor.length, show: !!show, konfetti: konfetti.length, skarm: skarmKonfetti.length, bloss: blossGnistor.length }),
      kinds: () => items().map((i) => i.kind),
      festLook,
      rensa: () => { raketer.length = 0; gnistor.length = 0; konfetti.length = 0; skarmKonfetti.length = 0; show = null; blixt = null; },
      paus: (p) => { pausad = !!p; },
      utanText: (u) => { utanText = !!u; return utanText; },
      PORT, BORD, STOLPAR,
    },
  };
}
let pausad = false;   // (bara för bilderna: app/tools/event-snap-nyar.mjs)
export const nyarPausad = () => pausad;
