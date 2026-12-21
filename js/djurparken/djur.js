// 🦁 DJURPARKENS DJUR – ritade i kod som Landets djur (js/landet/djur.js efter omritningen 2026-12-21): ett pixelkorn,
// tonramper [mörk … ljus] med rund skuggning och Bayer-dither i övergångarna, ljuset uppifrån vänster (vänstervända
// bildrutor målas med ljuset från andra hållet och speglas, så att ljuset alltid stämmer), kontur i en mörkare varm ton
// av grannfärgen och en mjuk dithrad markskugga. Storleken följer Landets ko (≈ 36×27): lejonet och björnen lika
// långa, elefanten och giraffen större, getterna som fåren. Varje art har en målare som ritar djuret vänt åt höger
// med fötterna i origo; bildrutorna cachas per art/ruta/läge/riktning.
//
//   ritaDjur(ctx, art, x, y, { st = 'idle', f = 0, dir = 'right', natt, skugga })
//   art ∈ lejon · elefant · giraff · apa · pingvin · flamingo · bjorn · bjornunge · get · getbrun · ponny · pafagel · anka
//   st:  idle | walk | ata | sov | ligg (lejon) | ryt (lejon) | spray (elefant) | hang (apa) | sim (pingvin, anka)
//        | dipp (flamingo) | sitt (björn) | fan (påfågel) | dyk (anka)
//   DJURFAKTA: skyltarnas texter per inhägnad (scenen).
import { Pix, mix, mul, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { INK, GRADDE, OGA, ton, kontur, spegla, skugga as markskugga, fylld } from './pixkit.js';

let LX = 1;   // ljusets sida medan en bildruta målas: 1 = från vänster, −1 = från höger (rutan speglas sedan)
const mork = (pal, f = 0.74) => pal.map((c) => mix(mul(c, f), INK, 0.14));   // benen på bortre sidan
// fylld (super)ellips med rund skuggning: ljus upptill mot ljuset, mörk nertill. pal kan vara en funktion (x, y) → ramp
function ell(P, cx, cy, rx, ry, pal, lift = 0.6, o = {}) {
  const p = o.p || 2, f = typeof pal === 'function' ? pal : null;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dd = Math.abs(dx) ** p + Math.abs(dy) ** p;
    if (dd >= 1) continue;
    P.px(x, y, ton(f ? f(x, y) : pal, lift - dy * 0.44 - LX * dx * 0.14 - dd * 0.14, x, y, o.d));
  }
}
// avsmalnande lem längs en linje; skuggas tvärs över, ljus mot ljuset
function lem(P, x0, y0, w0, x1, y1, w1, pal, lift = 0.55, d) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), f = typeof pal === 'function' ? pal : null;
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), y = Math.round(y0 + (y1 - y0) * k), xa = Math.round(x0 + (x1 - x0) * k - w / 2);
    for (let j = 0; j < w; j++) P.px(xa + j, y, ton(f ? f(xa + j, y) : pal, lift + (w > 1 ? 0.5 - j / (w - 1) : 0) * 0.44 * LX, xa + j, y, d));
  }
}
// en kurva av punkter (svansar, halsar): pts = [[x, y, w], …], ritas som lemmar mellan punkterna
function kurva(P, pts, pal, lift = 0.55, d) { for (let i = 0; i < pts.length - 1; i++) lem(P, ...pts[i], ...pts[i + 1], pal, lift, d); }
const oga = (P, x, y, glans = GRADDE) => { P.px(x, y, OGA); P.px(x - LX, y - 1, glans, 0.75); };
const sluten = (P, x, y, c) => { P.px(x, y, c); P.px(x + 1, y, c); };
// ben i två led (lår + underben) med vinklar i grader från lodrätt (+ = framåt), hov/tass längst ner
function ben(P, x, y, a1, a2, L1, L2, w0, w1, pal, fot, fw = 3) {
  const r1 = a1 * Math.PI / 180, kx = x + Math.sin(r1) * L1, ky = y + Math.cos(r1) * L1;
  const r2 = (a1 + a2) * Math.PI / 180, fx = kx + Math.sin(r2) * L2, fy = ky + Math.cos(r2) * L2;
  lem(P, x, y, w0, kx, ky, (w0 + w1) / 2, pal, 0.52, 0.4);
  lem(P, kx, ky, (w0 + w1) / 2, fx, fy - 1, w1, pal, 0.5, 0.4);
  if (fot != null) { const hx = Math.round(fx) - (fw >> 1), hy = Math.round(fy); P.rect(hx, hy, fw, 1, fot); P.px(hx + (LX > 0 ? 0 : fw - 1), hy, mix(fot, GRADDE, 0.3)); }
}
// gångens vinklar: [fram nära, fram bortre, bak nära, bak bortre] × [lår, underben]
const STEG = [
  [[2, 0], [-2, 0], [-2, 2], [2, -2]],
  [[18, -12], [-12, 6], [-12, 8], [16, -12]],
  [[-12, 6], [18, -12], [16, -12], [-12, 8]],
];
const steg = (f, st) => STEG[st === 'walk' ? 1 + (f & 1) : 0];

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
  s = left ? { cv: spegla(cv), dx: -(ox + W - 1), dy: oy } : { cv, dx: ox, dy: oy };
  CACHE.set(k, s);
  return s;
}

// ================================================================ paletterna (mörk → ljus)
const LEJ = [0x5a3416, 0x84521f, 0xae7634, 0xcc9a50, 0xe2b872, 0xf2d6a2];
const MAN = [0x341a0c, 0x562c12, 0x7a3f18, 0x9c5824, 0xbc7834];
const NOS = 0x4a2418;
const EL = [0x34363e, 0x4c4f58, 0x666a73, 0x81858e, 0x9da1a9, 0xbabec4];
const BETE = [0xbcae8e, 0xe0d6bc, 0xfaf2de];
const GB = [0x9a7840, 0xc6a05c, 0xe0c080, 0xeed8a4, 0xf8eccc];
const GF = [0x4e2a12, 0x6e3e18, 0x8e5420, 0xac6c2a, 0xc4843a];
const APA = [0x26160e, 0x3e2416, 0x5a3620, 0x784c2e, 0x966640];
const ANS = [0xa07a5c, 0xc8a07e, 0xe4c4a0, 0xf6e0c4];
const PSV = [0x0c0c14, 0x181822, 0x262634, 0x383848, 0x4e4e62];
const PVI = [0xa4a6b0, 0xcacbd0, 0xe8e8e8, 0xf8f6f0];
const ORANGE = [0xa85a14, 0xe08a24, 0xf8b448];
const FLA = [0xa03462, 0xc4587e, 0xe27a9c, 0xf2a0b8, 0xfcc8d6];
const BJ = [0x26160e, 0x3a2216, 0x523220, 0x6c442a, 0x885a38, 0xa2744c];
const BNOS = [0x7a5a3c, 0xa2805a, 0xc4a07a];
const GV = [0x8a8274, 0xb6ae9e, 0xdcd4c4, 0xf0eadc, GRADDE];
const GBR = [0x3a2214, 0x583620, 0x784c2c, 0x98683e, 0xb68654];
const HORN = [0x5e5040, 0x8a7a60, 0xb8aa8a, 0xd8ceb2];
const HOV = 0x3a2c2a;
const PON = [0x3a1e10, 0x5a3018, 0x7e4622, 0xa0602e, 0xbc7c44, 0xd49c62];
const PMAN = [0x1a1210, 0x2e2018, 0x4a3426];
const SADELR = [0x6e1418, 0xa82228, 0xd4383a, 0xec6a5c];
const PFB = [0x0a2858, 0x104486, 0x1a64b4, 0x3490d4, 0x64bcec];
const PFT = [0x0a3424, 0x125238, 0x1c724a, 0x2e9662, 0x50b882];
const DUCK = [0x4e463e, 0x6e665e, 0x8e867c, 0xb0a89c, 0xd0c8bc];
const DHUV = [0x08301e, 0x105a38, 0x1e8a58, 0x46b47a];

// ================================================================ arterna
const ART = {
  // 🦁 lejonet (≈ 40×26): tung man runt huvudet, svans med tofs. ligg/sov = ligger på magen, ryt = gapet öppet
  lejon(P, f, st) {
    const ligg = st === 'ligg' || st === 'sov';
    if (ligg) {
      for (let k = 0; k < 12; k++) P.px(-14 - k, -3 + Math.round(Math.sin(k * 0.5) * 1.2), k > 9 ? MAN[1] : LEJ[k % 3 ? 2 : 1]);
      P.rect(-27, -4, 3, 3, MAN[2]); P.px(-27, -4, MAN[3]);
      ell(P, -1, -6.5, 13.5, 5.6, LEJ, 0.6, { p: 2.4 });
      ell(P, -9, -6, 5.5, 4.6, LEJ, 0.56);                                                 // låret
      for (const px of [6, 11]) { P.rect(px, -2, 8, 2, LEJ[3]); P.hl(px, -1, 8, LEJ[1]); P.px(px + 7, -2, LEJ[4]); P.px(px + 5, -1, LEJ[0]); P.px(px + 7, -1, LEJ[0]); }   // framtassarna
      const hy = st === 'sov' ? -8 : -11;
      ell(P, 9.5, hy, 7.2, 7.6, MAN, 0.62, { d: 1 });
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 7.6 + (k & 1); P.px(Math.round(9.5 + Math.cos(a) * r * 0.95), Math.round(hy + Math.sin(a) * r), MAN[k % 3 === 0 ? 1 : 2]); }
      ell(P, 12.5, hy + 0.5, 4.4, 4.2, LEJ, 0.66);
      ell(P, 15.6, hy + 3, 2.6, 2, LEJ, 0.8); P.px(17, hy + 1, NOS); P.px(16, hy + 1, NOS);
      P.px(11, hy - 4, LEJ[3]); P.px(12, hy - 4, LEJ[1]);
      if (st === 'sov') sluten(P, 13, hy - 1, LEJ[0]); else oga(P, 14, hy - 1, LEJ[5]);
      return;
    }
    const S = steg(f, st), F = mork(LEJ), ryt = st === 'ryt', ner = st === 'ata';
    const tf = st === 'walk' ? (f ? 1 : -1) : 0;
    // bortre benen, svansen (låga, kraftiga ben – lejonet bär kroppen nära marken)
    ben(P, 9, -11, ...S[1], 5, 5.5, 4.2, 3.4, F, MAN[1], 4); ben(P, -9, -11, ...S[3], 5, 5.5, 5, 3.4, F, MAN[1], 4);
    kurva(P, [[-13, -16, 2], [-18, -13 + tf, 2], [-21, -8 + tf, 1], [-22, -5, 1]], LEJ, 0.55);
    ell(P, -22.5, -4.5, 2, 2, MAN, 0.6);
    // kroppen: bröst, rygg och länd
    ell(P, -1, -14.5, 13, 6, LEJ, 0.6, { p: 2.4 });
    ell(P, -10, -14, 5.4, 5.6, LEJ, 0.58);
    ell(P, 8, -13.5, 4.6, 5.8, LEJ, 0.56);
    for (let k = 0; k < 5; k++) P.px(-6 + k * 3, -9 + (k & 1), LEJ[1]);                  // buken
    // närmaste benen
    ben(P, -11, -11, ...S[2], 5, 5.5, 5.4, 3.8, LEJ, MAN[1], 4); ben(P, 7, -11, ...S[0], 5, 5.5, 4.6, 3.8, LEJ, MAN[1], 4);
    // manen och huvudet
    const hx = ner ? 13 : 11, hy = ner ? -10 : ryt ? -19.5 : -17.5;
    ell(P, hx - 1, hy + 1, 7.6, 8.4, MAN, 0.62, { d: 1 });
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = 8.2 + (k & 1) * 1.2; P.px(Math.round(hx - 1 + Math.cos(a) * r * 0.92), Math.round(hy + 1 + Math.sin(a) * r), MAN[k % 3 === 0 ? 1 : 2]); }
    ell(P, hx + 2.5, hy, 4.6, 4.4, LEJ, 0.66);
    ell(P, hx + 5.6, hy + 2.6, 2.8, 2.2, LEJ, 0.82);                                       // nosen
    P.px(hx + 7, hy + 1, NOS); P.px(hx + 8, hy + 1, NOS); P.px(hx + 7, hy + 2, LEJ[1]);
    P.px(hx + 1, hy - 4, LEJ[3]); P.px(hx + 2, hy - 4, LEJ[1]); P.px(hx + 1, hy - 5, LEJ[2]);   // örat
    if (ryt) { P.rect(hx + 5, hy + 3, 4, 3, 0x5a1414); P.px(hx + 5, hy + 3, GRADDE); P.px(hx + 8, hy + 3, GRADDE); P.px(hx + 8, hy + 5, GRADDE); P.hl(hx + 6, hy + 5, 2, 0xc84a4a); }
    else P.px(hx + 6, hy + 4, LEJ[1]);
    oga(P, hx + 4, hy - 1, LEJ[5]);
    P.px(hx + 3, hy - 2, LEJ[1]);                                                         // pannan
  },
  // 🐘 elefanten (≈ 50×42): stor rundad kropp, stort öra, snabel med veck, betar. spray = snabeln upp och vattendroppar
  elefant(P, f, st) {
    const S = steg(f, st), F = mork(EL), upp = st === 'spray';
    const pelare = (x, a, pal) => { const sw = Math.round(Math.sin(a * Math.PI / 180) * 3); lem(P, x, -20, 7.4, x + sw, -2, 6.4, pal, 0.52, 0.5); for (let i = 0; i < 6; i++) P.px(x + sw - 3 + i, -1, pal[i === 0 || i === 5 ? 1 : 2]); for (const t of [-2, 0, 2]) P.px(x + sw + t, -1, mix(BETE[1], pal[3], 0.4)); };
    pelare(10, S[1][0], F); pelare(-10, S[3][0], F);
    kurva(P, [[-20, -30, 2], [-22, -24, 1], [-22, -19, 1]], EL, 0.5); P.rect(-23, -19, 2, 3, EL[0]);
    ell(P, -2, -27, 19.5, 12.5, EL, 0.6, { p: 2.2 });
    ell(P, -12, -25, 8, 9, EL, 0.56);
    for (let k = 0; k < 7; k++) { const x = -16 + k * 5; P.px(x, -17 + (k & 1), EL[1]); P.px(x + 1, -21 + (k % 3), EL[2]); }   // veck i huden
    pelare(-14, S[2][0], EL); pelare(7, S[0][0], EL);
    // huvudet och den kupade pannan
    ell(P, 16, -30, 8.6, 9.4, EL, 0.6);
    ell(P, 17, -35, 6.6, 4.8, EL, 0.72);
    // snabeln (ner, i ögonblicket upp) – veck var tredje rad
    if (upp) {
      const pts = [[22, -27, 5.6], [27, -32, 4.6], [30, -39, 3.8], [31, -45, 3], [29, -48, 2.6]];
      kurva(P, pts, EL, 0.6);
      for (let k = 0; k < 9; k++) { const q = k / 8, x = Math.round(22 + q * 9), y = Math.round(-28 - q * 18); P.px(x + 1, y, EL[1]); }
      for (let k = 0; k < 9; k++) { const x = 28 + k * 2 + (k & 1), y = -50 - Math.round(Math.sin(k * 0.6) * 3) + k; P.px(x, y, k % 3 ? 0x8ad0f4 : 0xd4f0fc); if (k % 2) P.px(x + 1, y + 1, 0x5aa8d8); }
    } else {
      const sw = st === 'walk' ? (f ? 1 : -1) : 0, ner = st === 'ata';
      const pts = [[22, -27, 5.6], [24, -19, 4.6], [25 + sw, -11, 3.8], [24 + sw, -5, 3.2], [ner ? 21 + sw : 26 + sw, ner ? -2 : -3, 2.6]];
      kurva(P, pts, EL, 0.6);
      for (let y = -25; y < -4; y += 3) { const x = Math.round(23 + (y + 27) * 0.1) + (y > -11 ? sw : 0); P.px(x + 1, y, EL[1]); P.px(x + 2, y, EL[2]); }
    }
    for (let i = 0; i < 6; i++) P.px(20 + i, -22 + (i >> 1), BETE[i < 2 ? 0 : i < 4 ? 1 : 2]);   // betarna
    P.px(25, -20, BETE[2]);
    P.px(19, -23, EL[0]); P.px(20, -23, EL[1]);                                           // munnen
    // örat: en stor flik som hänger ner över halsen – ljus överkant, mörk bakkant och nederkant, rosa veck innerst
    const OR = (x, y) => [EL[0], EL[1], EL[2], EL[3], mix(EL[3], 0xc8a0a0, 0.25), mix(EL[4], 0xd8b0b0, 0.2)];
    ell(P, 10, -27.5, 7.4, 11, OR, 0.36, { p: 2.3 });
    for (let y = -38; y <= -17; y++) {
      const q = (y + 27.5) / 11, half = 7.4 * Math.pow(Math.max(0, 1 - Math.abs(q) ** 2.3), 1 / 2.3);
      if (half < 0.6) continue;
      const xa = Math.round(10 - half + 0.5), xb = Math.round(10 + half - 0.5);
      P.px(xa, y, y < -32 ? EL[3] : EL[0]); P.px(xa + 1, y, y < -32 ? EL[2] : EL[1]); P.px(xb, y, EL[3]);
      if (y > -34 && y < -20) P.px(xb - 1, y, mix(EL[2], 0xb08a8a, 0.4));                // vecket där örat sitter fast
      if (q > 0.84) for (let x = xa; x <= xb; x++) P.px(x, y, EL[0]);
    }
    for (let x = 5; x < 16; x++) P.px(x, -38 + (x > 12 || x < 7 ? 1 : 0), EL[5]);
    oga(P, 19, -32, EL[5]); P.px(18, -34, EL[2]); P.px(20, -34, EL[2]);
    if (st === 'sov') { P.px(19, -32, EL[1]); P.px(20, -32, EL[1]); }
  },
  // 🦒 giraffen (≈ 36×64): lång hals, nätmönster av fläckar, hornknoppar. ata = halsen framåt mot akacian
  giraff(P, f, st) {
    const S = steg(f, st), ata = st === 'ata';
    const monster = (dark) => (x, y) => {
      const cx = Math.floor((x + 40) / 5), cy = Math.floor((y + 80 + (cx & 1) * 2) / 5);
      const mx = cx * 5 - 40 + 2 + (hash(cx, cy, 7) - 0.5) * 1.4, my = cy * 5 - 80 - (cx & 1) * 2 + 2 + (hash(cx, cy, 8) - 0.5) * 1.4;
      return Math.abs(x - mx) + Math.abs(y - my) < 3.1 ? (dark ? mork(GF) : GF) : (dark ? mork(GB) : GB);
    };
    ben(P, 6, -27, ...S[1], 12, 13, 3.2, 2.2, monster(true), 0x2e2018, 3); ben(P, -7, -26, ...S[3], 12, 13, 3.4, 2.2, monster(true), 0x2e2018, 3);
    kurva(P, [[-11, -28, 1], [-13, -22, 1], [-13, -16, 1]], GB, 0.5); P.rect(-14, -16, 2, 3, GF[0]);
    ell(P, -1, -28, 11, 6.4, monster(false), 0.62, { p: 2.2 });
    ell(P, 6, -31, 6.2, 5.8, monster(false), 0.62);
    ben(P, -9, -26, ...S[2], 12, 13, 3.6, 2.4, monster(false), 0x2e2018, 3); ben(P, 4, -27, ...S[0], 12, 13, 3.4, 2.4, monster(false), 0x2e2018, 3);
    // halsen med man, huvudet
    const hals = ata ? [9, -32, 6, 25, -46, 3.6] : [8, -32, 6, 15, -55, 3.6];
    lem(P, ...hals, monster(false), 0.6);
    const n = Math.abs(hals[4] - hals[1]);
    for (let i = 2; i < n; i += 1) { const q = i / n, x = Math.round(hals[0] + (hals[3] - hals[0]) * q - (hals[2] + (hals[5] - hals[2]) * q) / 2) - 1, y = Math.round(hals[1] + (hals[4] - hals[1]) * q); P.px(x, y, i % 2 ? GF[1] : GF[2]); }
    const hx = ata ? 27 : 16, hy = ata ? -48 : -57;
    lem(P, hx - 1, hy, 4.6, hx + 7, hy + 2.5, 3, GB, 0.66);
    ell(P, hx + 1, hy, 3.2, 2.8, GB, 0.68);
    P.px(hx + 7, hy + 2, GF[1]); P.px(hx + 6, hy + 3, GB[1]);
    for (const ox of [-1, 1]) { P.px(hx + ox, hy - 3, GB[2]); P.px(hx + ox, hy - 4, GB[2]); P.px(hx + ox, hy - 5, GF[0]); }   // hornknopparna
    P.px(hx - 2, hy - 1, GB[3]); P.px(hx - 3, hy - 2, GB[2]); P.px(hx - 3, hy - 1, GB[1]);   // örat
    if (st === 'sov') sluten(P, hx + 1, hy - 1, GB[0]); else oga(P, hx + 2, hy - 1);
  },
  // 🐒 kapucinapan (≈ 14×20): brun, ljust ansikte och bröst, mörk kalott, lång ringlad svans. hang = hänger i stången
  apa(P, f, st) {
    if (st === 'hang') {
      kurva(P, [[1, -7, 1], [3, -3, 1], [2, 1, 1], [-1, 2, 1], [-2, 0, 1]], APA, 0.5);
      lem(P, -1, -6, 2.4, -2, -1, 2, mork(APA), 0.5); lem(P, 2, -6, 2.4, 3 + (f ? 1 : 0), -1, 2, APA, 0.5);
      ell(P, 0.5, -10, 3.8, 5, APA, 0.6);
      ell(P, 1.2, -9.5, 2, 3.2, ANS, 0.6);
      lem(P, -2.5, -12, 2.4, -3, -21, 2, APA, 0.6); lem(P, 3.5, -12, 2.4, 4, -21, 2, APA, 0.6);
      P.px(-3, -22, APA[3]); P.px(4, -22, APA[3]);
      ell(P, 0.5, -15.5, 3.4, 3.2, APA, 0.6);
      ell(P, 1, -15, 2.4, 2.2, ANS, 0.7); P.hl(-2, -18, 5, APA[1]);
      P.px(0, -16, OGA); P.px(2, -16, OGA); P.px(1, -14, ANS[0]);
      return;
    }
    if (st === 'walk') {
      kurva(P, [[-5, -8, 1], [-8, -11, 1], [-9, -15, 1], [-7, -17, 1], [-6, -15, 1]], APA, 0.5);
      const a = f ? 1 : -1;
      lem(P, -3, -6, 2.2, -3 - a, -1, 2, mork(APA)); lem(P, 4, -7, 2, 4 + a, -1, 1.8, mork(APA));
      ell(P, 0, -8, 5.4, 3.4, APA, 0.6);
      lem(P, -4, -6, 2.4, -4 + a, -1, 2, APA); lem(P, 3, -7, 2.2, 3 - a, -1, 2, APA);
      ell(P, 6, -10, 3.2, 3, APA, 0.62); ell(P, 7, -9.5, 2.2, 2, ANS, 0.7); P.hl(4, -13, 4, APA[1]);
      P.px(7, -10, OGA); P.px(8, -9, ANS[0]);
      return;
    }
    // sitter (idle, ata, sov)
    kurva(P, [[-3, -3, 1], [-7, -2, 1], [-10, -4, 1], [-11, -8, 1], [-9, -10, 1], [-8, -8, 1]], APA, 0.5);
    ell(P, -1, -3, 4, 3, APA, 0.56);
    ell(P, 0, -8, 4.4, 5.4, APA, 0.6);
    ell(P, 1.2, -7.5, 2.4, 3.6, ANS, 0.6);
    P.rect(1, -1, 4, 1, APA[1]); P.px(4, -1, APA[3]);                                    // fötterna
    if (st === 'ata') { lem(P, 3, -9, 2, 4, -12, 2, APA, 0.6); P.px(4, -13, 0xf0c030); P.px(5, -14, 0xf8d860); P.px(3, -14, 0xc49018); }   // en banan
    else lem(P, 3, -9, 2.2, 4, -3, 2, APA, 0.55);
    ell(P, 1.5, -14, 3.8, 3.6, APA, 0.6);
    ell(P, 2.4, -13.4, 2.6, 2.4, ANS, 0.72); P.hl(-1, -17, 5, APA[1]); P.px(0, -18, APA[2]);
    P.px(-2, -14, ANS[1]); P.px(-2, -13, ANS[0]);                                        // örat
    if (st === 'sov') sluten(P, 2, -14, APA[1]); else { P.px(2, -14, OGA); P.px(4, -14, OGA); }
    P.px(3, -12, ANS[0]);
  },
  // 🐧 pingvinen (≈ 11×17): svart rygg, vit mage, orange näbb och fötter. sim = huvud och rygg ovanför vattnet
  pingvin(P, f, st) {
    if (st === 'sim') {
      ell(P, 0, -2, 6, 2.2, PSV, 0.6);
      ell(P, 5, -4.5, 2.8, 2.6, PSV, 0.62); P.px(5, -4, PVI[2]); P.px(6, -5, OGA);
      P.px(8, -4, ORANGE[1]); P.px(9, -4, ORANGE[2]); P.px(8, -3, ORANGE[0]);
      return;
    }
    const lut = st === 'walk' ? (f ? 1 : -1) : 0;
    P.rect(-3 + lut, -1, 3, 1, ORANGE[1]); P.rect(1 + lut, -1, 3, 1, ORANGE[1]); P.px(3 + lut, -1, ORANGE[2]);
    lem(P, -4 + lut, -12, 2.2, -6 + lut, -5 + (f ? 1 : 0), 1.4, PSV, 0.6);
    ell(P, lut * 0.5, -8, 4.8, 7.4, PSV, 0.6);
    ell(P, 1.2 + lut * 0.5, -7, 3, 6, PVI, 0.62);
    ell(P, 0.8 + lut * 0.5, -14.5, 3.4, 3, PSV, 0.64);
    P.px(2 + lut, -12, ORANGE[2]); P.px(1 + lut, -12, ORANGE[1]);                           // halsfläcken
    P.px(4 + lut, -15, ORANGE[1]); P.px(5 + lut, -15, ORANGE[1]); P.px(6 + lut, -14, ORANGE[0]); P.px(4 + lut, -14, ORANGE[0]);
    oga(P, 2 + lut, -16, PVI[3]);
    lem(P, 4 + lut, -11, 2, 5 + lut, -5, 1.4, PSV, 0.5);
  },
  // 🦩 flamingon (≈ 16×42): rosa kropp högt upp, s-böjd hals, ett eller två ben. dipp = huvudet nere i vattnet
  flamingo(P, f, st) {
    const dipp = st === 'dipp', ettben = st === 'idle' && !f, sw = st === 'walk' ? (f ? 2 : -2) : 0;
    const BEN = [0xa84a6a, 0xd06a8a, 0xec96ae];
    lem(P, 0, -21, 1.6, 0 - sw, -11, 1.2, BEN, 0.5); lem(P, 0 - sw, -11, 1.2, 0, -1, 1, BEN, 0.5); P.rect(-2, 0, 4, 1, BEN[0]);
    if (ettben) { lem(P, 2, -21, 1.6, 5, -15, 1.2, BEN, 0.6); lem(P, 5, -15, 1.2, 2, -13, 1, BEN, 0.6); }
    else { lem(P, 2, -21, 1.6, 2 + sw, -11, 1.2, mork(BEN), 0.5); lem(P, 2 + sw, -11, 1.2, 2, -1, 1, mork(BEN), 0.5); P.rect(0, 0, 4, 1, mork(BEN)[0]); }
    ell(P, 0.5, -24, 7, 4.2, FLA, 0.6, { p: 2.3 });
    P.px(-7, -25, 0x2a1a20); P.px(-6, -25, 0x2a1a20); P.px(-7, -24, 0x3a2a30); P.px(-6, -23, FLA[0]);   // de svarta vingpennorna
    P.px(-3, -25, FLA[1]); P.px(0, -24, FLA[1]); P.px(3, -25, FLA[1]);
    if (dipp) {
      kurva(P, [[5, -26, 2.4], [8, -22, 2], [9, -16, 2], [9, -10, 2]], FLA, 0.6);
      ell(P, 9.5, -8.5, 2.4, 2, FLA, 0.66); P.px(10, -6, GRADDE); P.px(10, -5, 0x2a1a20); P.px(11, -6, 0x2a1a20);
      return;
    }
    kurva(P, [[5, -26, 2.4], [7, -30, 2], [5, -34, 2], [4, -38, 2], [6, -41, 2]], FLA, 0.62);
    ell(P, 6.5, -41.5, 2.6, 2.1, FLA, 0.7);
    P.px(9, -42, GRADDE); P.px(9, -41, GRADDE); P.px(10, -41, 0xe0d4c8); P.px(10, -40, 0x2a1a20); P.px(11, -40, 0x2a1a20); P.px(10, -39, 0x2a1a20);   // den böjda näbben
    oga(P, 6, -42, FLA[4]);
  },
  // 🐻 björnen (≈ 32×22): skulderpuckel, runda öron, ljus nos. sitt = upprätt; s < 1 = ungen
  bjorn(P, f, st, s = 1) {
    const Z = (v) => v * s, S = steg(f, st), F = mork(BJ);
    if (st === 'sitt') {
      ell(P, Z(-1), Z(-3), Z(6), Z(3.4), F, 0.5);
      ell(P, 0, Z(-11), Z(7.4), Z(10), BJ, 0.6, { p: 2.2 });
      ell(P, Z(1.5), Z(-10), Z(4), Z(6), BJ, 0.74);
      P.rect(Math.round(Z(2)), Math.round(Z(-2)), Math.round(Z(6)), Math.max(1, Math.round(Z(2))), BJ[3]); P.px(Math.round(Z(7)), Math.round(Z(-1)), BJ[0]);
      lem(P, Z(4), Z(-15), Z(3.4), Z(6), Z(-7), Z(2.8), BJ, 0.6);
      ell(P, Z(1), Z(-23), Z(5.4), Z(5), BJ, 0.64);
      ell(P, Z(4.5), Z(-21.5), Z(3), Z(2.4), BNOS, 0.66); P.px(Math.round(Z(7)), Math.round(Z(-23)), OGA);
      for (const ox of [-3.5, 3]) ell(P, Z(ox), Z(-27.5), Z(1.8), Z(1.6), BJ, 0.7);
      oga(P, Math.round(Z(3)), Math.round(Z(-24)), BJ[5]);
      return;
    }
    if (st === 'sov') {
      ell(P, Z(-1), Z(-6), Z(13), Z(5.6), BJ, 0.6, { p: 2.3 });
      ell(P, Z(12), Z(-4.5), Z(5.4), Z(4.4), BJ, 0.62); ell(P, Z(16), Z(-3), Z(2.8), Z(2), BNOS, 0.66);
      ell(P, Z(10), Z(-8.5), Z(1.6), Z(1.4), BJ, 0.7);
      sluten(P, Math.round(Z(13)), Math.round(Z(-5)), BJ[0]);
      P.rect(Math.round(Z(10)), -1, Math.round(Z(8)), 1, BJ[2]);
      return;
    }
    ben(P, Z(8), Z(-9), ...S[1], Z(4), Z(4.4), Z(4.8), Z(4.2), F, BJ[0], Math.max(2, Math.round(Z(5))));
    ben(P, Z(-9), Z(-9), ...S[3], Z(4), Z(4.4), Z(5.2), Z(4.2), F, BJ[0], Math.max(2, Math.round(Z(5))));
    ell(P, Z(-1), Z(-14), Z(13), Z(7.4), BJ, 0.6, { p: 2.3 });
    ell(P, Z(5), Z(-17), Z(6), Z(5.4), BJ, 0.66);                                              // pucklen
    P.px(Math.round(Z(-14)), Math.round(Z(-15)), BJ[2]);
    ben(P, Z(-11), Z(-9), ...S[2], Z(4), Z(4.4), Z(5.4), Z(4.4), BJ, BJ[0], Math.max(2, Math.round(Z(5))));
    ben(P, Z(6), Z(-9), ...S[0], Z(4), Z(4.4), Z(5), Z(4.4), BJ, BJ[0], Math.max(2, Math.round(Z(5))));
    const ner = st === 'ata' ? Z(5) : 0;
    ell(P, Z(12.5), Z(-14) + ner, Z(5.4), Z(5), BJ, 0.62);
    ell(P, Z(16.8), Z(-12.4) + ner, Z(3), Z(2.4), BNOS, 0.66); P.px(Math.round(Z(19.5)), Math.round(Z(-13.5) + ner), OGA);
    for (const ox of [9.5, 13]) ell(P, Z(ox), Z(-18.6) + ner, Z(1.8), Z(1.6), BJ, 0.72);
    oga(P, Math.round(Z(14.5)), Math.round(Z(-15.5) + ner), BJ[5]);
  },
  bjornunge(P, f, st) { ART.bjorn(P, f, st, 0.62); },
  // 🐐 geten (≈ 20×20, som Landets får): vit eller brun, bakåtböjda horn, bockskägg, svansen uppåt. ata = betar
  get(P, f, st, brun = false) {
    const B = brun ? GBR : GV, S = steg(f, st), F = mork(B), ata = st === 'ata';
    ben(P, 5, -7, ...S[1], 3.4, 3.4, 2, 1.6, F, HOV, 2); ben(P, -5, -7, ...S[3], 3.4, 3.4, 2.4, 1.6, F, HOV, 2);
    P.px(-8, -12, B[2]); P.px(-9, -13, B[3]); P.px(-8, -13, B[1]);                         // svansen
    ell(P, -0.5, -10, 7.6, 4.2, B, 0.6, { p: 2.4 });
    if (brun) { for (let x = -4; x <= 5; x++) P.px(x, -14 + (x > 2 ? 1 : 0), GBR[0]); }      // den mörka ryggstrimman
    ben(P, -6, -7, ...S[2], 3.4, 3.4, 2.4, 1.8, B, HOV, 2); ben(P, 4, -7, ...S[0], 3.4, 3.4, 2.2, 1.8, B, HOV, 2);
    const hx = ata ? 9 : 8, hy = ata ? -4 : -16;
    if (ata) lem(P, 5, -11, 3.6, 8.5, -5, 2.8, B, 0.6); else lem(P, 5, -11, 3.6, 7.5, -15, 3, B, 0.6);
    ell(P, hx + 0.5, hy, 2.6, 2.4, B, 0.68);
    ell(P, hx + 2.6, hy + 1.2, 1.6, 1.4, B, 0.8); P.px(hx + 3, hy + 1, B[0]);
    P.px(hx + 1, hy + 3, B[1]); P.px(hx + 1, hy + 4, B[0]);                                // bockskägget
    P.px(hx - 1, hy - 3, HORN[2]); P.px(hx - 2, hy - 4, HORN[1]); P.px(hx - 3, hy - 4, HORN[0]); P.px(hx, hy - 3, HORN[3]); P.px(hx - 1, hy - 4, HORN[2]);   // hornen
    P.px(hx - 2, hy, B[1]); P.px(hx - 3, hy + 1, B[2]);                                     // örat
    if (st === 'sov') sluten(P, hx, hy - 1, B[0]); else oga(P, hx + 1, hy - 1, 0xe8d8a0);
  },
  getbrun(P, f, st) { ART.get(P, f, st, true); },
  // 🐴 ponnyn Pricken (≈ 36×30): brun med mörk man, bläs, röd sadel. Ryttaren ritas av scenen ovanpå sadeln (SADEL)
  ponny(P, f, st) {
    const S = steg(f, st === 'idle' ? 'idle' : 'walk'), F = mork(PON), VITT = [0x9a8c84, 0xc8bcb0, 0xe8e0d2, 0xf6f0e2, GRADDE];
    const hb = (x, a, pal, ned) => ben(P, x, -13, a[0], a[1], 6, 6, 4, 2.6, ned ? (x > 0 ? VITT : pal) : pal, 0x2a1e1a, 3);
    hb(9, S[1], F); hb(-8, S[3], F);
    for (let k = 0; k < 13; k++) { const x = Math.round(-14 - Math.min(2, k * 0.6) - (st === 'walk' ? k * 0.3 : 0)), y = Math.round(-19 + k * (st === 'walk' ? 0.8 : 1)); P.px(x, y, PMAN[1]); P.px(x - 1, y, PMAN[k % 3 ? 0 : 2]); if (k > 2 && k < 11) P.px(x + 1, y, PMAN[0]); }
    ell(P, 0, -17, 11.5, 5.8, PON, 0.56);
    ell(P, -8, -17.5, 6.6, 6, PON, 0.62);
    ell(P, 8, -17.5, 6, 6, PON, 0.58);
    ell(P, -8.5, -13.5, 3.8, 3.6, PON, 0.5);
    hb(-10, S[2], PON); hb(7, S[0], PON, true);
    lem(P, 9.5, -19, 8, 14, -28, 5, PON, 0.6);
    lem(P, 14, -29, 5.4, 19, -22.5, 3.6, PON, 0.62);
    ell(P, 14.6, -27, 3, 2.6, PON, 0.6);
    P.rect(18, -23, 3, 2, PON[1]); P.px(18, -23, PON[2]); P.px(20, -23, OGA);
    for (let k = 1; k < 6; k++) P.px(Math.round(14.5 + k * 0.9), Math.round(-28.5 + k * 1.2), VITT[3]);   // bläsen
    oga(P, 15, -27, PON[5]);
    P.px(12, -31, PON[3]); P.px(12, -32, PON[2]); P.px(13, -32, PON[1]);                   // örat
    for (let i = 0; i <= 9; i++) { const x = Math.round(9.5 + (14 - 9.5) * i / 9) - 4, y = Math.round(-19 - 9 * i / 9); P.px(x, y, PMAN[1]); P.px(x + 1, y, PMAN[i % 3 ? 1 : 2]); if (i % 3 === 0) P.px(x - 1, y + 1, PMAN[0]); }
    P.px(13, -30, PMAN[2]); P.px(14, -30, PMAN[1]);                                        // pannluggen
    // sadeln: röd schabrak med guldkant, gjord, stigläder och stigbygel; grimman
    for (let x = -5; x <= 4; x++) for (let y = -23; y <= -18; y++) { if (y === -23 && (x === -5 || x === 4)) continue; P.px(x, y, y === -18 ? 0xe0b040 : ton(SADELR, 0.85 - (y + 23) * 0.12 - (x + 5) * 0.02, x, y)); }
    P.hl(-3, -24, 6, 0x5a3418); P.px(-3, -25, 0x5a3418); P.px(2, -24, 0x8a5428);
    P.vl(1, -17, 5, 0x5a3418); P.vl(-1, -17, 6, 0x3a2414); P.hl(-2, -11, 3, 0xd8d4c8); P.px(-2, -12, 0xa8a49c); P.px(0, -12, 0xa8a49c);
    P.px(17, -25, 0x5a3418); P.px(16, -26, 0x5a3418); P.px(19, -24, 0x5a3418); P.px(15, -24, 0x8a5428);
  },
  // 🦚 påfågeln (≈ 30×24): blå kropp, krona, lång grön stjärt med ögon – fan = uppslagen solfjäder
  pafagel(P, f, st) {
    const BEN = [0x5a4a38, 0x7a6a54, 0x9a8a70];
    if (st === 'fan') {
      for (let a = 0; a <= 40; a++) {
        const an = Math.PI * (0.04 + a / 40 * 0.92);
        for (let r = 5; r < 22; r++) {
          const x = Math.round(-1 - Math.cos(an) * r), y = Math.round(-10 - Math.sin(an) * r * 0.95);
          let c = ton(PFT, 0.25 + (r / 22) * 0.55 + ((a & 1) ? 0.12 : 0), x, y, 0.5);
          if (r > 20) c = PFT[0];
          P.px(x, y, c);
        }
      }
      for (const [rr, n] of [[19, 14], [14, 10], [9.5, 6]]) for (let k = 0; k <= n; k++) {
        const an = Math.PI * (0.08 + k / n * 0.84), x = Math.round(-1 - Math.cos(an) * rr), y = Math.round(-10 - Math.sin(an) * rr * 0.95);
        P.px(x, y, 0x10306a); P.px(x + 1, y, 0x1a50a0); P.px(x, y - 1, 0xd8b040); P.px(x - 1, y, 0xd8b040); P.px(x, y + 1, 0x2e9662); P.px(x + 1, y - 1, 0xf0d870);
      }
    } else {
      for (let i = 0; i < 18; i++) { const x = -5 - i, y = -8 + Math.round(i * 0.22); for (let j = 0; j < 3; j++) P.px(x, y + j, ton(PFT, 0.75 - j * 0.25 - i * 0.012, x, y + j, 0.5)); if (i % 4 === 2) { P.px(x, y + 1, 0x1a50a0); P.px(x + 1, y + 1, 0xd8b040); } }
    }
    lem(P, -1, -7, 1.4, -1 + (st === 'walk' && f ? 1 : 0), -1, 1, BEN); lem(P, 2, -7, 1.4, 2 - (st === 'walk' && f ? 1 : 0), -1, 1, BEN);
    P.hl(-2, 0, 3, BEN[0]); P.hl(1, 0, 3, BEN[0]);
    ell(P, 0.5, -10, 4.8, 4, PFB, 0.6);
    P.px(-2, -10, 0x9a7a4a); P.px(-1, -9, 0x7a5a34); P.px(-3, -9, 0x9a7a4a);              // vingens bruna pennor
    kurva(P, [[3, -12, 3], [4, -16, 2.4], [4, -19, 2.2]], PFB, 0.66);
    ell(P, 4.6, -20, 2.2, 1.9, PFB, 0.7);
    P.px(5, -21, GRADDE); P.px(6, -20, OGA); P.px(7, -20, 0xc8b8a0); P.px(8, -20, 0x8a7a64);   // vita strecket, ögat, näbben
    for (const [cx, h] of [[3, 3], [4, 4], [5, 3]]) { P.vl(cx, -21 - h, h - 1, PFB[1]); P.px(cx, -22 - h + 1, PFB[4]); }   // kronan
  },
  // 🦆 gräsanden på dammen (≈ 12×9): grön hals, vit ring, brunt bröst. dyk = stjärten upp
  anka(P, f, st) {
    if (st === 'dyk') {
      ell(P, 0, -2.5, 3.6, 2.6, DUCK, 0.6);
      P.px(-1, -5, 0x1a1a1e); P.px(0, -6, 0x1a1a1e); P.px(0, -5, GRADDE); P.px(1, -6, 0x2a2a2e);
      P.px(-1, -7, ORANGE[1]); P.px(1, -7, ORANGE[1]);
      return;
    }
    ell(P, 0, -3, 5.2, 2.6, DUCK, 0.62);
    P.px(-5, -4, 0x1a1a1e); P.px(-6, -5 + (f ? 1 : 0), 0x2a2a2e); P.px(-4, -5, GRADDE);     // stjärten med locken
    ell(P, 3, -3.5, 2.2, 2, [0x4a2418, 0x6a3420, 0x8a4a2c, 0xa8664a], 0.6);                  // bröstet
    P.px(-1, -4, DUCK[4]); P.px(0, -4, 0x3a4aa0); P.px(1, -4, 0x5a6ad0);                     // spegeln på vingen
    ell(P, 4, -7, 2.2, 2, DHUV, 0.6);
    P.px(3, -5, GRADDE); P.px(4, -5, GRADDE);                                                // vita halsringen
    P.px(6, -7, 0xe8c040); P.px(7, -6, 0xd0a020); P.px(6, -6, 0xc89818);
    oga(P, 5, -8, DHUV[3]);
  },
};
export const ARTER = Object.keys(ART);

// rutornas mått: [bredd, höjd, ox, oy] (origo = fötterna) och markskuggans halvaxlar
const RUTA = {
  lejon: [60, 42, -30, -36, 14, 3], elefant: [72, 64, -32, -58, 21, 4], giraff: [56, 76, -24, -70, 12, 3],
  apa: [30, 32, -15, -27, 5, 1.6], pingvin: [22, 24, -11, -21, 5, 1.6], flamingo: [28, 50, -12, -46, 5, 1.6],
  bjorn: [52, 42, -24, -36, 15, 3], bjornunge: [52, 42, -24, -36, 9, 2], get: [32, 30, -16, -26, 9, 2.4], getbrun: [32, 30, -16, -26, 9, 2.4],
  ponny: [56, 44, -28, -38, 15, 3], pafagel: [56, 40, -30, -35, 7, 2], anka: [22, 16, -11, -13, 6, 1.5],
};
// ritar djuret: (x, y) = fötternas mitt. Spegling vid dir 'left'. natt: scenen lägger själv kvällens mörker över allt
export function ritaDjur(ctx, art, x, y, { st = 'idle', f = 0, dir = 'right', natt = false, skugga = true } = {}) {
  const fn = ART[art]; if (!fn) return;
  const R = RUTA[art];
  const s = sprite(`${art}|${f}|${st}`, R[0], R[1], R[2], R[3], (P) => fn(P, f, st), dir);
  const X = Math.round(x), Y = Math.round(y);
  if (skugga && st !== 'sim' && st !== 'dyk' && st !== 'hang') markskugga(ctx, X, Y, R[4] * (st === 'ligg' || st === 'sov' ? 1.1 : 1), R[5]);
  ctx.drawImage(s.cv, X + s.dx, Y + s.dy);
  void natt;
}
// var sadeln sitter på ponnyn (relativt fötterna) – ryttaren ritas där av scenen
export const SADEL = { dx: 0, dy: -22 };

// ------------------------------------------------------------------ skyltarnas texter (scenen visar dem vid skylten)
export const DJURFAKTA = {
  klapp: { namn: $t('KLAPPZOO'), rad: $t('Getterna Majsan, Bosse och Lilla My älskar att bli kliade bakom hornen. Kaninerna är blygare – gå lugnt.') },
  apor: { namn: $t('APORNA'), rad: $t('Kapucinaporna sover i en hög varje natt. Den äldsta heter Farbror Bo och är 31 år.') },
  lejon: { namn: $t('LEJONEN'), rad: $t('Lejonen Simba och Nala sover 20 timmar om dygnet. Rytet hörs ända till Gamla stan.') },
  elefant: { namn: $t('ELEFANTERNA'), rad: $t('Elefanterna Dumbo och Elsa dricker 150 liter vatten om dagen – och sprutar hälften på varandra.') },
  giraff: { namn: $t('GIRAFFERNA'), rad: $t('Girafferna Greta och Gösta är nästan fem meter höga och har blå tunga. På riktigt!') },
  bjorn: { namn: $t('BJÖRNEN'), rad: $t('Brunbjörnen Bamse och ungen Nalle sover hela vintern i grottan. På våren äter de blåbär – många.') },
  pingvin: { namn: $t('PINGVINERNA'), rad: $t('Pingvinerna kan inte flyga – men de simmar snabbare än du kan springa.') },
  flamingo: { namn: $t('FLAMINGORNA'), rad: $t('Flamingorna är rosa av maten de äter. Står de på ett ben vilar de – precis som du på bussen.') },
  ponny: { namn: $t('PONNYRIDNINGEN'), rad: $t('Ponnyn Pricken går runt, runt och har gjort det i nio år. Han får morötter efter varje varv.') },
  damm: { namn: $t('ANKDAMMEN'), rad: $t('Gräsänderna på dammen är vilda och kommer och går som de vill. Mata dem inte med bröd – de mår bäst av ärtor.') },
};
