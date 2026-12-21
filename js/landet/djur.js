// LANDET – djuren och traktorn (js/scenes/landet.js). Samma pixelstil som staden och gårdens hus: ett pixelkorn,
// tonramper [mörk, skugga, bas, ljus, högdager] med rund skuggning och Bayer-dither i övergångarna, ljuset uppifrån
// vänster (vänstervända bildrutor målas med ljuset från andra hållet och speglas, så att ljuset alltid stämmer),
// kontur i en mörkare ton av grannfärgen och en mjuk markskugga. Bildrutorna cachas per sort/färg/riktning/ruta.
// Fötterna/marken vid (x, y) som drawPerson.
//   drawKo(ctx, x, y, dir, frame, flack)     frame: 0 står, 1/2 går, 3 betar (huvudet nere); flack 0/1 svartvit, 2 brun
//   drawFar(ctx, x, y, dir, frame)            ulligt får med svart huvud
//   drawHast(ctx, x, y, dir, frame, farg)     häst (fux/svart/skimmel/brun) i samma storlek som ridhästen i hast-art.js,
//                                             frame 1/2 trav, 3 betar
//   drawHona(ctx, x, y, dir, frame)           höna som pickar (vit/brun/spräcklig – och en tupp i flocken)
//   drawTraktor(ctx, x, y, dir, t, rullar)    grön traktor med plog, hjulen snurrar och röret ryker när den kör
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';

const INK = 0x2a1c1e, GRADDE = 0xfff8ec, OGA = 0x1a1216;
let LX = 1;   // ljusets sida medan en bildruta målas: 1 = från vänster, −1 = från höger (rutan speglas sedan)
const ton = (pal, u, x, y, d = 0.7) => { const n = pal.length - 1; return pal[Math.max(0, Math.min(n, Math.round(u * n + (bayer(x, y) - 0.5) * d)))]; };
const mork = (pal, f = 0.74) => pal.map((c) => mix(mul(c, f), INK, 0.14));   // benen på bortre sidan
const fylld = (P, x, y) => { x = Math.floor(x) - P.ox; y = Math.floor(y) - P.oy; return x >= 0 && y >= 0 && x < P.w && y < P.h && P.d[(y * P.w + x) * 4 + 3] > 0; };
// fylld (super)ellips med rund skuggning: ljus upptill mot ljuset, mörk nertill. pal kan vara en funktion (x, y) → ramp.
function ell(P, cx, cy, rx, ry, pal, lift = 0.6, o = {}) {
  const p = o.p || 2, f = typeof pal === 'function' ? pal : null;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dd = Math.abs(dx) ** p + Math.abs(dy) ** p;
    if (dd >= 1) continue;
    P.px(x, y, ton(f ? f(x, y) : pal, lift - dy * 0.44 - LX * dx * 0.14 - dd * 0.14, x, y, o.d));
  }
}
// avsmalnande lem längs en linje (vågräta spann); skuggas tvärs över, ljus mot ljuset
function lem(P, x0, y0, w0, x1, y1, w1, pal, lift = 0.55, d) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), f = typeof pal === 'function' ? pal : null;
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), y = Math.round(y0 + (y1 - y0) * k), xa = Math.round(x0 + (x1 - x0) * k - w / 2);
    for (let j = 0; j < w; j++) P.px(xa + j, y, ton(f ? f(xa + j, y) : pal, lift + (w > 1 ? 0.5 - j / (w - 1) : 0) * 0.44 * LX, xa + j, y, d));
  }
}
const oga = (P, x, y, glans = GRADDE) => { P.px(x, y, OGA); P.px(x - LX, y - 1, glans, 0.75); };
// konturen: varje tom pixel intill motivet får en mörkare, varm ton av grannens färg (aldrig ren svart)
function kontur(P) {
  const { w, h, d } = P, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) continue;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const xx = x + dx, yy = y + dy, k = (yy * w + xx) * 4;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || !src[k + 3]) continue;
      const c = mix(mul((src[k] << 16) | (src[k + 1] << 8) | src[k + 2], 0.4), INK, 0.5);
      d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
      break;
    }
  }
}
function mirror(cv) { const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; const c = m.getContext('2d'); c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0); return m; }
const CACHE = new Map();
// en bildruta: målaren ritar motivet vänt åt höger med fötterna i origo; (ox, oy) = rutans övre vänstra hörn
function sprite(key, W, H, ox, oy, paint, dir) {
  const left = dir === 'left', k = key + (left ? '|L' : '|R');
  let s = CACHE.get(k);
  if (s) return s;
  const P = new Pix(W, H, ox, oy);
  LX = left ? -1 : 1;
  try { paint(P); } finally { LX = 1; }
  kontur(P);
  const cv = P.flush();
  s = left ? { cv: mirror(cv), dx: -(ox + W - 1), dy: oy } : { cv, dx: ox, dy: oy };
  CACHE.set(k, s);
  return s;
}
const rita = (ctx, s, x, y) => ctx.drawImage(s.cv, Math.round(x) + s.dx, Math.round(y) + s.dy);
// markskuggan: en mjuk, dithrad ellips under fötterna (lite förskjuten från ljuset)
function skugga(ctx, x, y, rx, ry = 2.5, a = 0.3) {
  const k = `sk|${rx}|${ry}|${a}`;
  let cv = CACHE.get(k);
  if (!cv) {
    const P = new Pix(Math.ceil(rx * 2) + 2, Math.ceil(ry * 2) + 2);
    for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) {
      const t = Math.hypot((i + 0.5 - P.w / 2) / rx, (j + 0.5 - P.h / 2) / ry);
      if (t < 1 && (t < 0.72 || bayer(i, j) < (1 - t) / 0.28)) P.px(i, j, 0x1a1420, a);
    }
    cv = P.flush(); CACHE.set(k, cv);
  }
  ctx.drawImage(cv, Math.round(x - cv.width / 2) + 1, Math.round(y - cv.height / 2));
}

// ================================================================ kossan (≈ 36×27, åt höger)
const KO_VIT = [0x8f8078, 0xbcb0a4, 0xe2d9cb, 0xf5eedf, GRADDE];
const KO_SVART = [0x141118, 0x211c24, 0x302a33, 0x463f4b, 0x5e5765];
const KO_BRUN = [0x4c2a17, 0x703f21, 0x9a5b2f, 0xb97c46, 0xd6a26c];
const ROSA = [0xb0606e, 0xd88c96, 0xf0b4b6, 0xfbd2cc];
const HOV = 0x3a2c2a, HORN = [0xa89a7c, 0xe0d4b4, 0xf6eed6], BRICKA = 0xf2c230;
const FLACKAR = [
  [[-9, -17, 4.6, 4.2], [2, -20, 4.2, 3.2], [6, -13, 3.2, 2.6], [-14, -21, 3, 2.4]],
  [[-3, -16, 5.4, 4.6], [9, -20, 3.4, 3.6], [-13, -13, 2.6, 3.2]],
  [[-1, -9.5, 5, 2.4]],   // den bruna kon: ljus buk
];
function koPal(flack) {
  const brun = flack === 2, bas = brun ? KO_BRUN : KO_VIT, fl = brun ? KO_VIT : KO_SVART, L = FLACKAR[flack] || FLACKAR[0];
  return (x, y) => (L.some(([cx, cy, rx, ry]) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1 + (hash(x, y, 9) - 0.5) * 0.35) ? fl : bas);
}
function koBen(P, x, pal, sv, lyft) {
  for (let y = -11; y <= -2 - lyft; y++) {
    const ned = y > -6, w = ned ? 2 : 3, xa = x + (ned ? sv + (sv < 0 ? 0 : 0) : 0);
    for (let j = 0; j < w; j++) P.px(xa + j, y, ton(pal, 0.52 + (0.5 - j / (w - 1)) * 0.4 * LX - (y > -4 ? 0.1 : 0), xa + j, y, 0.4));
  }
  P.rect(x + sv, -1 - lyft, 3, 2, HOV); P.px(x + sv + (LX > 0 ? 0 : 2), -1 - lyft, mix(HOV, GRADDE, 0.3));
}
function malaKo(P, frame, flack) {
  const brun = flack === 2, pal = koPal(flack), B = brun ? KO_BRUN : KO_VIT, T = brun ? [0x2e1a10, 0x4a2a16, 0x6a3e22] : [0x141118, 0x241e28, 0x3a3440];
  const benPal = brun ? KO_BRUN : KO_VIT, steg = (a) => (frame === 1 ? a : frame === 2 ? -a : 0);
  const sv = (a) => Math.sign(steg(a)), lyft = (a) => (steg(a) > 0 ? 1 : 0);
  // bortre benen
  koBen(P, -9, mork(benPal), sv(-1), lyft(-1)); koBen(P, 10, mork(benPal), sv(1), lyft(1));
  // svansen med tofs
  for (let k = 0; k < 10; k++) P.px(-17 - (k > 1 ? 1 : 0), -21 + k, k % 4 === 3 ? B[0] : B[1]);
  P.rect(-19, -11, 2, 3, T[1]); P.px(-18, -8, T[0]); P.px(-19, -11, T[2]);
  // juvret bakom det närmaste bakbenet
  ell(P, -6.5, -8.5, 3.4, 2.6, ROSA, 0.62); P.px(-8, -5, ROSA[1]); P.px(-5, -5, ROSA[1]);
  // kroppen: lång och kantig, med höftknöl och bog
  ell(P, -2, -15.5, 14, 7.2, pal, 0.6, { p: 2.7 });
  ell(P, 9, -13, 3.4, 4.4, pal, 0.5);   // bringan
  P.px(-12, -23, ton(pal(-12, -22), 0.9, 0, 0, 0)); P.px(-11, -23, ton(pal(-11, -22), 0.75, 0, 0, 0));   // höftknölen
  for (let k = 0; k < 4; k++) P.px(-7 + k * 4, -10 + (k & 1), ton(pal(-7 + k * 4, -11), 0.12, 0, 0, 0));   // bukens skugga
  // närmaste benen
  koBen(P, -13, benPal, sv(1), lyft(1)); koBen(P, 7, benPal, sv(-1), lyft(-1));
  // halsen och huvudet (nere i gräset när den betar)
  const ner = frame === 3, hy = ner ? 13 : 0, hx = ner ? 1 : 0;
  const H = brun ? KO_BRUN : flack === 1 ? KO_VIT : KO_SVART, hpal = (x, y) => {
    if (flack === 1) return Math.hypot(x - hx - 12.5, (y - hy + 21.5) * 0.9) < 2.6 ? KO_SVART : KO_VIT;   // svart fläck runt ögat och örat
    return x - hx >= 16 && y - hy < -18 ? KO_VIT : H;                                 // bläs
  };
  if (ner) lem(P, 10, -17, 8, 14, -8, 6, hpal, 0.55); else ell(P, 10.5, -18.5, 4, 4.6, hpal, 0.56);
  ell(P, 14.5 + hx, -20.5 + hy, 3.7, 4.2, hpal, 0.62, { p: 2.4 });
  ell(P, 16.6 + hx, -16.2 + hy, 2.6, 2.1, ROSA, 0.66);                                          // mulen
  P.px(18 + hx, -16 + hy, ROSA[0]); P.px(16 + hx, -15 + hy, ROSA[0]);
  P.px(14 + hx, -21 + hy, OGA); P.px(14 + hx, -22 + hy, GRADDE);
  P.px(13 + hx, -25 + hy, HORN[0]); P.px(13 + hx, -26 + hy, HORN[1]); P.px(14 + hx, -27 + hy, HORN[2]); P.px(16 + hx, -25 + hy, HORN[1]); P.px(16 + hx, -26 + hy, HORN[2]);   // hornen
  const O = flack === 1 ? KO_SVART : H;
  P.px(10 + hx, -25 + hy, O[3]); P.px(9 + hx, -25 + hy, O[3]); P.px(8 + hx, -24 + hy, O[2]); P.px(9 + hx, -24 + hy, ROSA[1]); P.px(10 + hx, -24 + hy, O[2]); P.px(9 + hx, -23 + hy, O[1]);   // örat
  P.px(8 + hx, -23 + hy, BRICKA); P.px(8 + hx, -22 + hy, 0xc48a1c);                                                                // öronbrickan
  if (flack === 1 && !ner) { P.px(11, -13, 0x6a4a1e); P.rect(11, -12, 2, 2, BRICKA); P.px(12, -11, 0x9a6a14); }   // koskällan
}
export function drawKo(ctx, x, y, dir = 'right', frame = 0, flack = 0) {
  const s = sprite(`ko${frame}${flack}`, 44, 32, -22, -29, (P) => malaKo(P, frame, flack), dir);
  skugga(ctx, x, y, 16, 3);
  rita(ctx, s, x, y);
}

// ================================================================ fåret (≈ 22×17)
const ULL = [0x94877a, 0xc2b6a4, 0xe4dac8, 0xf5eedf, GRADDE];
const FARSVART = [0x141116, 0x221c22, 0x332a30, 0x4a3f44, 0x5e5256];
function malaFar(P, frame) {
  const s = (a) => (frame === 1 ? a : frame === 2 ? -a : 0);
  const ben = (x, pal, a) => { const sv = Math.sign(s(a)), ly = s(a) > 0 ? 1 : 0; P.rect(x, -6, 2, 3, pal[2]); P.rect(x + sv, -3, 2, 3 - ly, pal[2]); P.px(x + sv + (LX > 0 ? 0 : 1), -3, pal[3]); P.hl(x + sv, -ly, 2, pal[0]); };
  ben(-3, mork(FARSVART), -1); ben(6, mork(FARSVART), 1);
  // ullen: en rund kropp med tovor runt om
  ell(P, -1, -9.5, 8, 5.4, ULL, 0.6);
  for (const [bx, by, r] of [[-7, -12, 2.6], [-3.5, -14, 2.8], [1, -14.4, 2.8], [5, -12.6, 2.6], [-8.4, -8.6, 2.4], [-6, -5.6, 2.4], [-1.5, -4.8, 2.5], [3, -5.4, 2.4], [6, -8, 2.2]]) ell(P, bx, by, r, r, ULL, 0.64 - (by + 9.5) * 0.035, { d: 0.5 });
  ell(P, -9.6, -10.4, 1.6, 1.8, ULL, 0.5);   // svansen
  for (let k = 0; k < 9; k++) { const x = -7 + ((k * 5) % 13), y = -12 + ((k * 3) % 7); if (fylld(P, x, y)) { P.px(x, y, ULL[1]); P.px(x + 1, y + 1, ULL[1]); } }   // lockar
  for (let k = 0; k < 5; k++) { const x = -6 + ((k * 4) % 10), y = -14 + (k % 3); if (fylld(P, x, y)) P.px(x, y, ULL[4]); }
  ben(-7, FARSVART, 1); ben(3, FARSVART, -1);
  // svart huvud med öron åt sidorna och en ulltofs i pannan
  const hy = frame === 3 ? 8 : 0;
  if (hy) lem(P, 6.5, -9, 4, 8.5, -5, 4, FARSVART, 0.5);
  ell(P, 9, -10.6 + hy, 2.9, 3.3, FARSVART, 0.62);
  P.px(11, -8 + hy, FARSVART[4]); P.px(11, -9 + hy, 0x8a5a5e);          // mulen
  P.px(5, -12 + hy, FARSVART[2]); P.px(6, -12 + hy, FARSVART[3]); P.px(5, -11 + hy, FARSVART[1]);   // örat
  P.px(9, -11 + hy, GRADDE, 0.85);                                       // ögat
  if (!hy) ell(P, 8, -14.2, 2.3, 1.6, ULL, 0.72);
}
export function drawFar(ctx, x, y, dir = 'right', frame = 0) {
  const s = sprite(`far${frame}`, 28, 22, -14, -19, (P) => malaFar(P, frame), dir);
  skugga(ctx, x, y, 10, 2.5);
  rita(ctx, s, x, y);
}

// ================================================================ hästen (samma mått som ridhästen i hast-art.js)
// [bas, skugga, man] – delas med hast-art.js
export const HASTFARG = { fux: [0xb8642a, 0x8a4a1e, 0xe8c070], svart: [0x2a2226, 0x1a1418, 0x4a3a3e], skimmel: [0xe8e4dc, 0xb8b4ac, 0x9a968e], brun: [0x6a3e22, 0x4a2a16, 0x2a1a10] };
const L1 = 9, L2 = 8, HASTHOV = 0x2e2422;
// benens vinklar (grader från lodrätt, + = framåt): [fram nära, fram bortre, bak nära, bak bortre] × [lår, underben]
const HASTBEN = [
  [[1, 0], [-3, 1], [-15, 21], [-19, 24]],             // står / betar
  [[20, -14], [-12, 4], [-14, 6], [18, -12]],          // trav 1
  [[-12, 4], [20, -14], [18, -12], [-14, 6]],          // trav 2
];
function hastPal(farg) {
  const [bas, lo, man] = HASTFARG[farg] || HASTFARG.fux, ljus = farg === 'svart' ? 0xa8a0b4 : GRADDE;
  return { K: [mix(mul(lo, 0.62), INK, 0.3), lo, bas, mix(bas, ljus, 0.2), mix(bas, ljus, 0.42)], M: [mix(mul(man, 0.62), INK, 0.2), man, mix(man, GRADDE, 0.3)] };
}
function hastBen(P, x, y, a1, a2, pal, bak, ned) {
  const r1 = a1 * Math.PI / 180, kx = x + Math.sin(r1) * L1, ky = y + Math.cos(r1) * L1;
  const r2 = (a1 + a2) * Math.PI / 180, fx = kx + Math.sin(r2) * L2, fy = ky + Math.cos(r2) * L2;
  lem(P, x, y, bak ? 4.6 : 3.8, kx, ky, 2.6, pal, 0.5, 0.4);
  lem(P, kx, ky, 2.4, fx, fy - 1, 2, ned || pal, 0.5, 0.4);
  const hx = Math.round(fx) - 1, hy = Math.round(fy);
  P.rect(hx, hy, 3, 2, HASTHOV); P.px(hx + (LX > 0 ? 0 : 2), hy, mix(HASTHOV, GRADDE, 0.28));
}
function malaHast(P, frame, farg) {
  const { K, M } = hastPal(farg), F = mork(K), beta = frame === 3, trav = frame === 1 || frame === 2;
  const set = HASTBEN[trav ? frame : 0];
  // tecken: fuxen har bläs och vita strumpor, den bruna svarta ben, skimmeln grå ben, den svarta en vit strumpa
  const VITT = [0x9a8c84, 0xc8bcb0, 0xe8e0d2, 0xf6f0e2, GRADDE], SVBEN = [0x141014, 0x201a1e, 0x2e2628, 0x403638, 0x544a4a], GRA = [0x5e5a58, 0x86827c, 0xa8a49c, 0xc4c0b8, 0xdcd8d0];
  const ned = (i) => (farg === 'fux' ? (i === 2 || i === 1 ? VITT : null) : farg === 'brun' ? SVBEN : farg === 'skimmel' ? GRA : farg === 'svart' && i === 2 ? VITT : null);
  const ben = (i, nara) => { const fram = i < 2, n = ned(i); hastBen(P, (fram ? 11 : -12) + (nara ? 0 : 2), -18, set[i][0], set[i][1], nara ? K : F, !fram, n && (nara ? n : mork(n))); };
  ben(1, false); ben(3, false);
  // svansen (strömmar bakåt i traven)
  for (let k = 0; k < 18; k++) {
    const x = Math.round(trav ? -19 - k * 0.5 : -19 - Math.min(2, k * 0.7) - (k > 13 ? 0 : 0)), y = Math.round(trav ? -26 + k * 0.62 : -26 + k), w = k < 2 ? 2 : k < 14 ? 3 : 2;
    for (let j = 0; j < w; j++) P.px(x - j, y, M[(LX > 0 ? j === w - 1 : j === 0) ? 2 : j === (LX > 0 ? 0 : w - 1) ? 0 : 1]);
    if (k % 4 === 2) P.px(x - 1, y, M[0]);
  }
  // bålen: rund länd, tunna och bog
  ell(P, 0, -20.8, 14, 7.4, K, 0.56);
  ell(P, -10.5, -21.8, 8.2, 7.6, K, 0.62);
  ell(P, 10.5, -21.5, 7.2, 7.4, K, 0.58);
  ell(P, -11.5, -16.5, 4.4, 4.6, K, 0.5);   // låret
  ell(P, 11, -16.5, 3.4, 3.8, K, 0.48);      // bogen ner mot frambenet
  if (farg === 'skimmel') for (let k = 0; k < 30; k++) { const x = -16 + ((k * 7) % 32), y = -26 + ((k * 5) % 11); if (fylld(P, x, y)) P.px(x, y, hash(k, 1, 4) > 0.5 ? K[1] : GRA[3]); }   // äppelkastning
  // halsen och huvudet (sänkt mot gräset när den betar)
  let hals, huv, mule, ogat, ora;
  if (beta) { hals = [13, -24, 11, 21.5, -10, 6.5]; huv = [22, -11, 6.4, 25, -2, 4.4]; mule = [23, -1]; ogat = [23, -8]; ora = [22, -13]; }
  else { hals = [12.5, -25, 11, 20, -39, 6.4]; huv = [20.5, -41, 6.4, 25.5, -31, 4.4]; mule = [24, -30]; ogat = [22, -38]; ora = [19, -42]; }
  lem(P, ...hals, K, 0.6);
  lem(P, ...huv, K, 0.62);
  ell(P, huv[0] + 0.6, huv[1] + 3.6, 3.2, 3, K, 0.6);                    // ganaschen
  P.rect(mule[0], mule[1], 4, 2, K[1]); P.px(mule[0], mule[1], K[2]); P.px(mule[0] + 3, mule[1], OGA); P.px(mule[0] + 3, mule[1] + 1, K[0]);   // mulen, näsborren
  oga(P, ogat[0], ogat[1], mix(K[4], GRADDE, 0.6));
  P.px(ora[0], ora[1], K[2]); P.px(ora[0], ora[1] - 1, K[1]); P.px(ora[0] + 1, ora[1] - 1, K[3]); P.px(ora[0] + 2, ora[1], K[3]); P.px(ora[0] + 2, ora[1] - 1, K[2]); P.px(ora[0] + 2, ora[1] - 2, K[1]);   // öronen
  if (farg === 'fux') for (let k = 2; k < 8; k++) { const q = k / 10; P.px(Math.round(huv[0] + (huv[3] - huv[0]) * q + (huv[2] + (huv[5] - huv[2]) * q) / 2) - 1, Math.round(huv[1] + (huv[4] - huv[1]) * q), VITT[3]); }   // bläsen
  // manen längs halsens kam och pannluggen
  const n = Math.abs(hals[4] - hals[1]);
  for (let i = 0; i <= n; i++) {
    const q = i / n, y = Math.round(hals[1] + (hals[4] - hals[1]) * q), sd = beta ? -1 : 1, x = Math.round(hals[0] + (hals[3] - hals[0]) * q - sd * (hals[2] + (hals[5] - hals[2]) * q) / 2) - (beta ? 1 : 0);   // kammen: bakåt-uppåt, framåt när den betar
    if (beta && i < 3) continue;
    P.px(x - sd, y, M[1]); P.px(x, y, M[i % 3 ? 1 : 2]); P.px(x + sd, y, M[i % 3 === 1 ? 0 : 1]); if (i % 3 === 0) P.px(x + sd * 2, y + 1, M[0]);
  }
  if (!beta) { P.px(ora[0] + 3, ora[1] + 1, M[1]); P.px(ora[0] + 3, ora[1] + 2, M[0]); P.px(ora[0] + 4, ora[1] + 2, M[1]); }
  ben(0, true); ben(2, true);
}
export function drawHast(ctx, x, y, dir = 'right', frame = 0, farg = 'fux') {
  const f = HASTFARG[farg] ? farg : 'fux';
  const s = sprite(`hast${frame}${f}`, 64, 50, -32, -47, (P) => malaHast(P, frame, f), dir);
  skugga(ctx, x, y, 19, 3);
  rita(ctx, s, x, y);
}

// ================================================================ hönsen (≈ 11×11) och tuppen (≈ 14×16)
const HONA = {
  vit: [0x9a8c7c, 0xc8bca8, 0xe8e0d0, 0xf6f0e2, GRADDE],
  brun: [0x4e2a14, 0x74421e, 0x9c5e2c, 0xbc8044, 0xd8a468],
  sprack: [0x2a262c, 0x4a464e, 0x76727a, 0xa8a4a8, 0xd8d4d0],
};
const TUPP = [0x4a1c10, 0x74301a, 0xa24a22, 0xc87030, 0xe89a48], STJART = [0x0e2420, 0x163a32, 0x22584a, 0x3a8468], GULD = [0xa86a14, 0xd8982a, 0xf0c050, 0xf8e08a];
const ROD = [0x8a1a1e, 0xc8282c, 0xe84a40], NABB = [0xb8741a, 0xf0a828];
function malaHona(P, frame, typ) {
  const tupp = typ === 'tupp', B = tupp ? TUPP : HONA[typ] || HONA.vit, pick = frame === 3;
  const up = tupp ? 2 : 0;   // tuppen står högre
  // benen
  const fot = (x, a) => { const fr = frame === 1 ? a : frame === 2 ? -a : 0, ly = fr > 0 ? 1 : 0; for (let k = 0; k < 2 + up - ly; k++) P.px(x + (fr > 0 ? 1 : 0), -k - ly, NABB[k ? 0 : 1]); P.px(x + 1 + (fr > 0 ? 1 : 0), -ly, NABB[1]); };
  fot(-1, 1); fot(1, -1);
  // stjärten
  if (tupp) { for (const [x, y, c] of [[-4, -9, 2], [-5, -10, 2], [-6, -11, 3], [-7, -11, 2], [-8, -10, 1], [-8, -9, 1], [-9, -8, 0], [-5, -8, 1], [-6, -9, 1], [-7, -9, 0], [-6, -12, 3], [-7, -12, 2], [-8, -11, 2], [-9, -10, 1]]) P.px(x, y - (pick ? 1 : 0), STJART[c]); }
  else { const t = pick ? -1 : 0; P.px(-4, -7 + t, B[2]); P.px(-5, -8 + t, B[3]); P.px(-4, -8 + t, B[3]); P.px(-5, -9 + t, B[2]); P.px(-6, -9 + t, B[1]); P.px(-4, -9 + t, B[1]); }
  // kroppen och vingen
  ell(P, -0.5, -4.6 - up, 3.9, 3.1 + up * 0.2, B, 0.62, { d: typ === 'sprack' ? 1.6 : 0.6 });
  P.px(-2, -5 - up, B[1]); P.px(-1, -4 - up, B[1]); P.px(0, -4 - up, B[1]); P.px(-2, -4 - up, B[0]); P.px(-1, -5 - up, B[3]);
  // halsen och huvudet (nere i marken när den pickar)
  const hx = pick ? 5 : 4, hy = pick ? -3 : -9 - up;
  if (pick) ell(P, 3, -4.4 - up * 0.5, 2, 2.2, tupp ? GULD : B, 0.6); else ell(P, 2.8, -6.6 - up, 2, 2.8 + up * 0.3, tupp ? GULD : B, 0.66);
  P.rect(hx - 1, hy - 1, 3, 3, B[3]); P.px(hx - 1, hy - 1, tupp ? GULD[3] : B[4]); P.px(hx + 1, hy + 1, tupp ? GULD[1] : B[2]);
  if (tupp) { P.px(hx - 1, hy + 1, GULD[2]); P.px(hx - 1, hy, GULD[3]); P.px(hx, hy - 1, TUPP[3]); P.px(hx, hy, TUPP[3]); P.px(hx + 1, hy - 1, TUPP[3]); P.px(hx + 1, hy, TUPP[3]); }
  P.px(hx + 1, hy - (pick ? 0 : 0), OGA);
  P.px(hx + 2, hy + (pick ? 1 : 0), NABB[1]); if (pick) P.px(hx + 2, hy + 2, NABB[0]);
  P.px(hx, hy - 2, ROD[1]); P.px(hx + 1, hy - 2, ROD[2]);                                     // kammen
  if (tupp) { P.px(hx - 1, hy - 2, ROD[0]); P.px(hx, hy - 3, ROD[2]); P.px(hx + 1, hy - 3, ROD[1]); P.px(hx + 2, hy - 2, ROD[1]); P.px(hx + 1, hy + 2, ROD[1]); P.px(hx + 1, hy + 3, ROD[0]); }
  else if (!pick) P.px(hx + 1, hy + 2, ROD[1]);                                              // haklappen
}
// hönsen har ingen egen identitet i anropet: varje höna följs på sin plats från ruta till ruta, så att hon behåller
// sin färg (och flocken får en tupp)
const HONS = []; let honsTid = 0, honsNr = 0;
function honsTyp(x, y) {
  const nu = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nu - honsTid > 8) { honsTid = nu; for (let i = HONS.length; i--;) { if (nu - HONS[i].t > 1500) HONS.splice(i, 1); else HONS[i].anv = false; } }
  let b = null, bd = 64;
  for (const h of HONS) { const dd = (h.x - x) ** 2 + (h.y - y) ** 2 + (h.anv ? 30 : 0); if (dd < bd) { bd = dd; b = h; } }
  if (!b) {
    const nr = honsNr++;
    b = { typ: nr % 5 === 1 && !HONS.some((h) => h.typ === 'tupp') ? 'tupp' : ['vit', 'brun', 'vit', 'sprack', 'brun'][nr % 5] };
    if (HONS.length < 60) HONS.push(b);
  }
  b.x = x; b.y = y; b.t = nu; b.anv = true;
  return b.typ;
}
export function drawHona(ctx, x, y, dir = 'right', frame = 0) {
  const typ = honsTyp(x, y);
  const s = sprite(`hona${frame}${typ}`, 22, 22, -12, -19, (P) => malaHona(P, frame, typ), dir);
  skugga(ctx, x, y, typ === 'tupp' ? 6 : 5, 1.5, 0.26);
  rita(ctx, s, x, y);
}

// ================================================================ traktorn (≈ 49×38) med plog
const GRON = [0x163a17, 0x235a1f, 0x35852b, 0x58ad3f, 0x8ed264];
const GUL = [0x8a5a12, 0xc48a1c, 0xf0bc30, 0xf8d860, 0xfff0a8];
const GUMMI = [0x121116, 0x1e1c23, 0x2c2a33, 0x403e49, 0x5a5763];
const STAL = [0x34363f, 0x565a66, 0x868c98, 0xb0b6c0, 0xdde2e6];
const GLAS = [0x3e6c8a, 0x5c94b4, 0x86bcd4, 0xb4dcea, 0xe0f4f8];
function hjul(P, cx, cy, r, ph, n) {
  const dack = r > 7 ? 3.4 : 2.4;
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dd = Math.hypot(dx, dy);
    if (dd > r) continue;
    const a = Math.atan2(dy, dx) / (Math.PI * 2) + 1, ljus = -dy / r * 0.34 - LX * dx / r * 0.16;
    if (dd > r - dack) {
      const klack = (a * n - ph / 4 + 8) % 1 < 0.5;
      if (dd > r - 1 && !klack && r > 7) continue;                     // mönstret syns i däckets kant
      P.px(x, y, ton(GUMMI, 0.42 + ljus + (klack ? 0.12 : -0.12) * (dd > r - 2.2 ? 1 : 0) - (dd < r - dack + 1 ? 0.2 : 0), x, y, 0.4));
    } else if (dd > r - dack - 1.1) P.px(x, y, ton(GUL, 0.3 + ljus, x, y, 0.3));
    else {
      const eker = (a * 3 - ph / 12 + 8) % 1 < 0.42 && dd > 1.2;         // fälgens hål snurrar
      P.px(x, y, eker ? GUL[0] : ton(GUL, 0.58 + ljus * 1.3, x, y, 0.5));
    }
  }
  P.px(cx - 0.5, cy - 0.5, STAL[1]); P.px(cx - 0.5 - LX, cy - 1.5, GUL[4]);
}
function malaTraktor(P, ph, gupp) {
  // plogen bakom: lyftarmar, balk och tre skär som går i jorden
  P.line(-15, -12, -22, -9, STAL[1]); P.line(-15, -15, -23, -11, STAL[2]);
  P.rect(-27, -11, 10, 2, STAL[2]); P.hl(-27, -11, 10, STAL[3]); P.px(-18, -11, STAL[4]); P.px(-27, -10, STAL[0]);
  for (let k = 0; k < 3; k++) {
    const x = -26 + k * 3;
    P.vl(x + 1, -9, 4, STAL[1]); P.px(x + 1, -9, STAL[3]);
    P.px(x + 1, -5, STAL[2]); P.px(x, -4, STAL[3]); P.px(x + 1, -4, STAL[2]); P.px(x, -3, STAL[4]); P.px(x + 1, -3, STAL[2]); P.px(x - 1, -2, STAL[3]); P.px(x, -2, STAL[2]); P.px(x - 1, -1, STAL[2]); P.px(x, -1, STAL[1]);
    P.px(x - 1, 0, 0x5a3a20); P.px(x, 0, 0x7a5230);
  }
  // motorn och ramen under huven, framaxeln
  P.rect(1, -15, 18, 5, 0x2a2830); P.hl(1, -15, 18, 0x3e3c47); P.rect(4, -13, 3, 2, STAL[1]); P.px(4, -13, STAL[3]); P.rect(9, -13, 4, 2, 0x1c1a20); P.px(14, -12, STAL[2]);
  P.rect(12, -10, 6, 3, 0x24222a); P.rect(20, -16, 3, 5, STAL[0]); P.vl(20, -16, 5, STAL[1]); P.hl(20, -16, 3, STAL[2]);   // frontvikterna
  // huven: rundad överkant, gul rand, galler, strålkastare
  for (let y = -25; y <= -16; y++) {
    const x1 = y === -25 ? 19 : y === -24 ? 20 : 21;
    for (let x = 2; x <= x1; x++) {
      const u = y === -25 ? 0.95 : y === -24 ? 0.78 : y === -16 ? 0.08 : 0.62 - (y + 23) * 0.06 - (x > 18 ? 0.12 : 0);
      P.px(x, y, y === -20 ? ton(GUL, 0.55 - (x > 18 ? 0.2 : 0), x, y, 0.4) : ton(GRON, u, x, y, 0.6));
    }
  }
  for (let x = 6; x <= 12; x += 2) { P.vl(x, -19, 3, GRON[0]); P.vl(x + 1, -19, 3, GRON[3]); }   // gälarna
  for (let y = -23; y <= -17; y++) { P.px(20, y, y & 1 ? 0x1a1c20 : STAL[1]); P.px(21, y, y & 1 ? 0x14161a : STAL[0]); }   // kylargallret
  P.rect(20, -24, 2, 2, GUL[4]); P.px(21, -23, GUL[2]);                                       // strålkastaren
  P.px(4, -23, GRADDE); P.px(5, -23, GUL[3]);                                                  // märket
  // avgasröret med ljuddämpare och lock
  P.rect(11, -35, 2, 10, STAL[1]); P.vl(LX > 0 ? 11 : 12, -35, 10, STAL[3]); P.rect(10, -30, 4, 4, STAL[1]); P.vl(LX > 0 ? 10 : 13, -30, 4, STAL[3]); P.vl(LX > 0 ? 13 : 10, -30, 4, STAL[0]); P.hl(10, -36, 4, 0x24222a); P.px(LX > 0 ? 10 : 13, -36, STAL[1]);
  // hytten: rutan med föraren bakom, stolpar, tak
  for (let y = -36; y <= -26; y++) for (let x = -13; x <= 1; x++) {
    const stril = ((x - y * LX + 400) % 11) < 2 || ((x - y * LX + 404) % 11) === 0;
    P.px(x, y, stril ? GLAS[4] : ton(GLAS, 0.62 - (y + 36) * 0.035 + LX * (-(x + 6) * 0.012), x, y, 0.7));
  }
  const fy = -gupp, tona = (c) => mix(c, GLAS[1], 0.22);
  P.rect(-10, -29 + fy, 6, 4, tona(0x3a5f9a)); P.vl(-10, -29 + fy, 4, tona(0x2a467a)); P.px(-8, -29 + fy, tona(0xd8b040)); P.px(-6, -29 + fy, tona(0xd8b040));   // overallen med hängslen
  P.rect(-9, -33 + fy, 4, 4, tona(0xe2aa82)); P.vl(-9, -33 + fy, 4, tona(0xc48a62)); P.px(-6, -32 + fy, tona(OGA)); P.px(-6, -30 + fy, tona(0xb06a50));           // ansiktet
  P.rect(-10, -35 + fy, 5, 2, tona(0xc23a2a)); P.hl(-9, -35 + fy, 3, tona(0xe05a40)); P.hl(-5, -34 + fy, 2, tona(0x8a2218));                                      // kepsen
  P.hl(-5, -28 + fy, 3, tona(0xe2aa82)); P.px(-4, -27 + fy, tona(0x3a5f9a));                                                                                       // armen mot ratten
  P.vl(-2, -30, 4, 0x24222a); P.px(-1, -27, 0x24222a); P.px(0, -26, 0x24222a);                                                                                    // ratten
  for (const x of [-15, 2]) { P.rect(x, -36, 2, 12, GRON[2]); P.vl(LX > 0 ? x : x + 1, -36, 12, GRON[3]); P.vl(LX > 0 ? x + 1 : x, -36, 12, GRON[1]); }
  P.rect(-17, -39, 22, 3, GRON[2]); P.hl(-16, -39, 20, GRON[4]); P.hl(-17, -37, 22, GRON[0]); P.px(-17, -39, GRON[1]); P.px(4, -39, GRON[1]); P.hl(-16, -38, 20, GRON[3]);
  P.px(LX > 0 ? -12 : 0, -38, GUL[3]);                                                         // varningsljuset på taket
  // hyttens nederdel och dörrspringan
  for (let y = -25; y <= -21; y++) for (let x = -15; x <= 3; x++) P.px(x, y, ton(GRON, y === -25 ? 0.82 : 0.6 - (y + 24) * 0.09, x, y, 0.6));
  P.hl(-15, -24, 19, GUL[2]); P.vl(-5, -23, 3, GRON[0]); P.px(-3, -22, STAL[3]);
  // stänkskärmen över bakhjulet
  for (let y = -25; y <= -11; y++) for (let x = -20; x <= 6; x++) {
    const dx = x + 0.5 + 6, dy = y + 0.5 + 10, dd = Math.hypot(dx, dy);
    if (dd > 10.4 && dd <= 13.2 && dy < -1.5) P.px(x, y, dd > 12.3 ? ton(GRON, 0.86 + dy * 0.02 - LX * dx * 0.01, x, y, 0.5) : ton(GRON, 0.44 - LX * dx * 0.015, x, y, 0.6));
  }
  P.px(LX > 0 ? -18 : 5, -13, 0xd8362a); P.px(LX > 0 ? -18 : 5, -14, 0xf06a50);              // baklyktan på skärmen
  // hjulen
  hjul(P, -6, -10, 10, ph, 9);
  hjul(P, 15, -6, 6, ph, 6);
  P.rect(5, -11, 3, 1, STAL[1]); P.rect(5, -10, 3, 1, STAL[0]);                                // fotsteget
}
export function drawTraktor(ctx, x, y, dir = 'right', t = 0, rullar = false) {
  const ph = rullar ? Math.floor(t * 9) % 4 : 0, gupp = rullar ? Math.floor(t * 3.5) % 2 : 0;
  const s = sprite(`traktor${ph}${gupp}`, 54, 44, -29, -41, (P) => malaTraktor(P, ph, gupp), dir);
  skugga(ctx, x, y, 24, 3, 0.32);
  rita(ctx, s, x, y);
  if (rullar) {   // avgaserna: små moln som stiger och driver bakåt
    const X = Math.round(x), Y = Math.round(y), sg = dir === 'left' ? -1 : 1;
    for (let k = 0; k < 4; k++) {
      const u = (t * 0.8 + k / 4) % 1, w = 2 + Math.floor(u * 3.2);
      ctx.fillStyle = `rgba(${u < 0.25 ? '92,88,96' : '214,208,200'},${(0.5 * (1 - u)).toFixed(2)})`;
      ctx.fillRect(Math.round(X + sg * (12 - u * 13) - w / 2 + Math.sin(k * 2.4 + u * 5) * 1.2), Math.round(Y - 37 - u * 11 - w / 2), w, w);
      if (w > 3) ctx.fillRect(Math.round(X + sg * (12 - u * 13) - w / 2 + 1), Math.round(Y - 38 - u * 11 - w / 2), w - 2, 1);
    }
  }
}
