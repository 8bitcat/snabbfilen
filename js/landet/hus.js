// LANDET – husen (Gården, ladugården, silon, stallet, domartornet). Ritas av scenen y-sorterat:
//   husBild(id, natt) → canvas, husPos(id) → bildens övre vänstra hörn i världen.
//   husNatt(ctx, cx, cy, VW) ritar fönstrens sken och lyktorna ovanpå nattmörkret (skärmrymd, kameran cx/cy).
// Måtten och dörrarna står i HUS i karta.js (spelet räknar med dem: dörrarna, hindren, klickytorna).
// Samma hantverk som husen i staden (js/tassbacken/hus.js): tonramper (mörk → ljus) med Bayer-dither i övergångarna,
// ljuset uppifrån vänster, stensocklar, takfötter, fönster med spröjs och gardiner, kontur i en mörk ton av
// grannfärgen och en slagskugga på marken. Bilden har marginalerna MX/MR/TOPM/BOT runt husets mått; foten står på
// H.base. Varje bild har också en "sken"-bild (bara de tända rutorna och lyktglasen) som husNatt lägger över mörkret.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { HUS } from './karta.js';

const { tone, fyll, spr, kruka, blomlada } = PENNOR;
const { VIT, FALU, SKIF, TAKR, MASS, JARN, ZINK, STEN, TRA, BLAD, BLA, RODT, KOPP, BLOMMOR } = FARGER;
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
const GLM = [0x080c18, 0x0e1626, 0x162238, 0x22324e, 0x34486a];   // mörkt fönster
const BRUN = [0x2a1810, 0x47291a, 0x653c24, 0x835232, 0xa46e46];  // stallets tjärade panel
const HO = [0x7a5a14, 0xa88424, 0xd0ac3c, 0xecd060, 0xfff0a0];
const ROST = [0x4a2010, 0x7a3a18, 0xa85a26, 0xc87a3c];
const MURT = [0x4e1e14, 0x74301e, 0x96462c, 0xb46040, 0xcc7e5a];  // skorstenens tegel
const GRON = [0x14301e, 0x1e4a2e, 0x2a6a42, 0x3a8a56, 0x5aaa72];  // dörrarnas gröna
const INNE = [0x0e0806, 0x1a100a, 0x281a10, 0x3a281a];            // mörkret i boxar och luckor

const MX = 12, MR = 24, TOPM = 46, BOT = 8;   // bildens marginaler: vänster, höger (slagskuggan), ovanför och under foten

// ---------------------------------------------------------------- ytorna
const skugga = (P, x0, x1, y, n, f = 0.09) => { for (let i = 0; i < n; i++) P.darken(x0, y + i, x1 - x0 + 1, 1, 1 - (n - i) * f); };
// stående lockpanel: bräder med lock (ljus vänsterkant på locket, skugga till höger), lite väderbiten nertill
function lockpanel(P, x0, y0, x1, y1, pal, s, per = 7) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const k = (((x - x0) % per) + per) % per, bord = Math.floor((x - x0) / per), u = (y - y0) / Math.max(1, y1 - y0);
    let v = 0.62 - u * 0.12 + (hash(bord, 0, s) - 0.5) * 0.12 - (x - x0) / (x1 - x0 + 1) * 0.06;
    if (k === per - 2) v += 0.24; else if (k === per - 1) v += 0.06; else if (k === 0) v -= 0.22;
    if (k > 0 && k < per - 2 && hash(bord, y >> 2, s + 1) > 0.92) v -= 0.1;
    if (hash(x, y, s + 2) > 0.985) v -= 0.14;
    if (y1 - y < 5 && hash(x, y, s + 3) > 0.55) v -= 0.1;
    return tone(pal, v, x, y);
  });
}
function liggpanel(P, x0, y0, x1, y1, pal, s) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const r = (((y - y0) % 4) + 4) % 4, rad = Math.floor((y - y0) / 4);
    let v = 0.7 + (hash(rad, x >> 4, s) - 0.5) * 0.08 - (x - x0) / (x1 - x0 + 1) * 0.14;
    if (r === 3) v -= 0.3; else if (r === 0) v += 0.14;
    return tone(pal, v, x, y);
  });
}
// vita knutar (hörnbrädor)
function knut(P, kx, y0, y1) { fyll(P, kx, y0, kx + 3, y1, (X, Y) => tone(VIT, X === kx ? 0.97 : X === kx + 3 ? 0.42 : 0.76 - (Y - y0) / (y1 - y0 + 1) * 0.1, X, Y)); }
// grund i natursten: runda fältstenar i oregelbundet förband, mörka fogar, mossa här och där
function natursten(P, x0, x1, y0, y1, s, rh = 4) {
  const rader = new Map();
  const sten = (rad, x) => {
    if (!rader.has(rad)) { const g = []; let X = x0 - Math.floor(hash(rad, 0, s) * 5); let n = 0; while (X <= x1) { g.push(X); X += 5 + Math.floor(hash(rad, ++n, s + 1) * 6); } g.push(X); rader.set(rad, g); }
    const g = rader.get(rad); let i = 0; while (i + 1 < g.length && g[i + 1] <= x) i++;
    return [i, x - g[i], g[i + 1] - 1 - x];
  };
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const rad = Math.floor((y - y0) / rh), ry = (y - y0) % rh, [i, a, b] = sten(rad, x);
    if (b === 0 || (ry === rh - 1 && rad < Math.floor((y1 - y0) / rh))) return mul(STEN[0], 0.62);
    if ((a === 0 || b === 1) && (ry === 0 || ry === rh - 2)) return mul(STEN[0], 0.8);   // rundade hörn
    let v = 0.5 + (hash(i, rad, s + 2) - 0.5) * 0.42 + (ry === 0 ? 0.16 : 0) + (a === 0 ? 0.1 : 0) - (b === 1 ? 0.14 : 0) - ry * 0.04;
    if (hash(x, y, s + 3) > 0.9) v += 0.1;
    const c = tone(STEN, v, x, y), varm = hash(i, rad, s + 4);
    if (hash(x >> 1, y, s + 5) > 0.9 && y1 - y < 3) return tone(BLAD, 0.3 + hash(x, y, 2) * 0.3, x, y);   // mossa längst ner
    return varm > 0.72 ? mix(c, 0xb08a60, 0.28) : varm < 0.15 ? mix(c, 0x6a7a8a, 0.22) : c;
  });
}
// tegeltak: pannrader om fyra pixlar (skugga under överlappet), var panna sex bred med ljus rygg och mörk ränna
function tegeltak(P, xl, xr, yb, rows, ins, pal, s) {
  for (let j = 0; j < rows; j++) {
    const i0 = Math.round(j * ins), Y = yb - j, c = Math.floor(j / 4), r = j % 4;
    for (let X = xl + i0; X <= xr - i0; X++) {
      const k = (((X + (c & 1) * 3) % 6) + 6) % 6, panna = Math.floor((X + (c & 1) * 3) / 6);
      let v = 0.54 + j / rows * 0.12 - (X - xl) / (xr - xl) * 0.1 + (hash(panna, c, s) - 0.5) * 0.2;
      if (k === 0) v -= 0.24; else if (k === 2 || k === 3) v += 0.12; else if (k === 5) v -= 0.08;
      if (r === 3) v -= 0.26; else if (r === 0) v += 0.1;
      if (hash(panna, c, s + 1) > 0.92) v -= 0.2;
      if (j >= rows - 2) v = (j === rows - 1 ? 0.86 : 0.42) - ((X - xl) % 7 === 0 ? 0.3 : 0);   // nockpannorna
      let col = tone(pal, v, X, Y);
      if (j < 7 && r !== 0 && hash(X, Y, s + 2) > 0.955) col = tone(BLAD, 0.25 + hash(X, Y, 3) * 0.3, X, Y);   // mossa vid takfoten
      P.px(X, Y, col);
    }
    // vindskivorna i gavlarna
    P.px(xl + i0 - 1, Y, VIT[4]); P.px(xl + i0, Y, VIT[2]); P.px(xr - i0, Y, VIT[2]); P.px(xr - i0 + 1, Y, VIT[1]);
  }
}
// falsat plåttak: ståndfalsar var åttonde pixel, skarvar och rostfläckar
function plattak(P, xl, xr, yb, rows, ins, pal, s) {
  for (let j = 0; j < rows; j++) {
    const i0 = Math.round(j * ins), Y = yb - j;
    for (let X = xl + i0; X <= xr - i0; X++) {
      const k = (((X - xl) % 8) + 8) % 8, bana = Math.floor((X - xl) / 8);
      let v = 0.42 + j / rows * 0.2 - (X - xl) / (xr - xl) * 0.12 + (hash(bana, 0, s) - 0.5) * 0.08;
      if (k === 0) v += 0.3; else if (k === 1) v -= 0.22;
      if ((j + (bana % 3) * 5) % 15 === 0) v -= 0.14;
      if (j === rows - 1) v = 0.9; else if (j === rows - 2) v = 0.3;
      if (j === 0) v += 0.14;
      let col = tone(pal, v, X, Y);
      const rost = hash(X >> 2, j >> 1, s + 1) + (hash(bana, 3, s) > 0.6 ? 0.05 : 0) - j / rows * 0.06;
      if (rost > 0.93 && k > 1 && bayer(X, Y) < 0.75) col = tone(ROST, 0.3 + hash(X, Y, 5) * 0.5, X, Y);
      P.px(X, Y, col);
    }
    P.px(xl + i0 - 1, Y, VIT[4]); P.px(xl + i0, Y, VIT[2]); P.px(xr - i0, Y, VIT[2]); P.px(xr - i0 + 1, Y, VIT[1]);
  }
}
// hängrännan och takfotsbrädan
function takfot(P, x0, x1, y) {
  P.hl(x0 - 5, y - 2, x1 - x0 + 11, ZINK[4]); P.hl(x0 - 5, y - 1, x1 - x0 + 11, ZINK[2]); P.hl(x0 - 4, y, x1 - x0 + 9, ZINK[0]);
  P.px(x0 - 5, y - 1, ZINK[3]); P.px(x1 + 5, y - 2, ZINK[2]); P.px(x1 + 5, y - 1, ZINK[0]);
}
function stupror(P, x, y0, y1, kast = true) {
  for (let y = y0; y <= y1; y++) { P.px(x, y, ZINK[4]); P.px(x + 1, y, ZINK[2]); P.px(x + 2, y, ZINK[0]); P.darken(x + 3, y, 1, 1, 0.78); }
  P.rect(x - 1, y0 - 1, 5, 2, ZINK[2]); P.hl(x - 1, y0 - 1, 5, ZINK[4]);
  for (let y = y0 + 9; y < y1 - 4; y += 15) { P.hl(x - 1, y, 5, JARN[2]); P.px(x - 1, y, JARN[4]); }
  if (kast) { P.rect(x, y1 + 1, 3, 1, ZINK[2]); P.rect(x + 1, y1 + 2, 4, 1, ZINK[1]); P.px(x + 4, y1 + 1, ZINK[3]); }
}
// skorsten i tegel med krage av sten, plåtbeslag mot taket och skugga åt höger
function skorsten(P, x, y0, w, h) {
  fyll(P, x, y0, x + w - 1, y0 + h - 1, (X, Y) => {
    const rad = Math.floor((Y - y0) / 3), ry = (Y - y0) % 3, bx = (X - x + (rad & 1) * 3) % 6;
    if (ry === 2 || bx === 5) return MURT[0];
    return tone(MURT, 0.62 + (hash(Math.floor((X - x + (rad & 1) * 3) / 6), rad, 7) - 0.5) * 0.3 - (X - x) / w * 0.3 + (ry === 0 ? 0.1 : 0), X, Y);
  });
  P.vl(x, y0, h, MURT[4]); P.vl(x + w - 1, y0, h, MURT[0]);
  P.rect(x - 1, y0 - 3, w + 2, 3, STEN[2]); P.hl(x - 1, y0 - 3, w + 2, STEN[4]); P.hl(x - 1, y0 - 1, w + 2, STEN[0]); P.vl(x + w, y0 - 3, 3, STEN[1]);
  P.rect(x + 2, y0 - 5, w - 4, 2, JARN[1]); P.hl(x + 2, y0 - 5, w - 4, JARN[3]);
  P.hl(x - 1, y0 + h - 1, w + 2, ZINK[3]); P.hl(x - 1, y0 + h, w + 2, ZINK[1]);
  for (let i = 0; i < 5; i++) P.darken(x + w + i, y0 + h - 6 + i * 2, 1, 6 - i, 0.72);   // skuggan på taket
}
// vägglykta på smidd arm (tänd på kvällen)
function vagglykta(P, x, y, natt, M) {
  P.rect(x - 1, y - 14, 3, 4, JARN[2]); P.px(x - 1, y - 14, JARN[4]);
  P.hl(x - 2, y - 9, 7, JARN[1]); P.hl(x - 1, y - 10, 5, JARN[2]); P.px(x + 1, y - 11, JARN[4]);
  fyll(P, x - 1, y - 8, x + 3, y - 3, (X, Y) => (natt ? (X === x - 1 ? GLN[4] : Y > y - 5 ? GLN[3] : GLN[4]) : X === x - 1 ? 0xf4f6ee : Y > y - 5 ? 0xb8c2bc : 0xdce2d6));
  P.px(x + 1, y - 5, natt ? 0xffffff : 0xf0d070); P.px(x + 1, y - 4, natt ? 0xfff0c4 : 0xd0a040);
  P.vl(x - 2, y - 8, 6, JARN[3]); P.vl(x + 4, y - 8, 6, JARN[0]);
  P.hl(x - 2, y - 2, 7, JARN[1]); P.hl(x - 1, y - 1, 5, JARN[2]); P.px(x + 1, y, JARN[3]);
  if (natt) { M.ljus.push([x - 1, y - 8, 5, 6]); M.sken.push([x + 1, y - 5, 9]); }
}
// fönster med foder, spröjs, gardiner, kruka på brädan och blomlåda
// o: ram, tand (lyser på kvällen), sp [kolumner, rader], gardin (färg), spets, kruka (färg), lada (blomfärger), krona,
//    glas (X, Y, u) → färg på dagen
function fonster(K, x, y, w, h, o = {}) {
  const { P, natt, M } = K, R = o.ram || VIT, tand = natt && o.tand !== false;
  P.rect(x - 1, y - 1, w + 2, h + 2, mul(R[0], 0.6));
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(R, X === x || Y === y ? 0.97 : X === x + w - 1 || Y === y + h - 1 ? 0.42 : 0.76, X, Y));
  const gx0 = x + 2, gy0 = y + 2, gx1 = x + w - 3, gy1 = y + h - 3, gw = gx1 - gx0 + 1, gh = gy1 - gy0 + 1;
  fyll(P, gx0, gy0, gx1, gy1, (X, Y) => {
    const u = (Y - gy0) / Math.max(1, gh - 1);
    if (tand) return tone(GLN, 0.9 - u * 0.4, X, Y);
    if (natt) return tone(GLM, 0.6 - u * 0.35, X, Y);
    if (o.glas) return o.glas(X, Y, u);   // egen glasyta (trädgården: platta band)
    let v = (o.mork ? 0.5 : 0.82) - u * 0.5; if ((((X * 2 - Y * 3) % 19) + 19) % 19 < 2) v += 0.26;
    return tone(GLD, v, X, Y);
  });
  if (o.gardin != null) {
    const G = natt && !tand ? mul(o.gardin, 0.3) : tand ? mix(o.gardin, 0xffd890, 0.3) : o.gardin;
    P.hl(gx0, gy0, gw, mul(G, 0.8)); P.hl(gx0, gy0 + 1, gw, G);
    for (let Y = gy0 + 2; Y <= gy1; Y++) { const u = (Y - gy0) / gh, b = Math.max(1, Math.round(1 + Math.abs(u - 0.55) * 2.6)); for (let i = 0; i < b; i++) { P.px(gx0 + i, Y, i === b - 1 ? mul(G, 0.74) : G); P.px(gx1 - i, Y, i === b - 1 ? mul(G, 0.74) : mix(G, 0xffffff, 0.2)); } }
  }
  if (o.spets) for (let Y = gy0 + (o.gardin != null ? 2 : 0); Y <= gy0 + (gh >> 1); Y++) for (let X = gx0; X <= gx1; X++) if (((X + Y) & 1) === 0) P.px(X, Y, natt ? (tand ? 0xfff2d4 : 0x323c50) : 0xf6f4ee);
  if (o.kruka) kruka(P, gx0 + ((gw - 4) >> 1), gy1, o.kruka);
  const [nk, nr] = o.sp || [2, 2], S = natt ? R.map((c) => mul(mix(c, 0x8a5a30, tand ? 0.35 : 0), tand ? 0.62 : 0.4)) : R;
  P.darken(gx0, gy0, gw, 1, 0.8);
  for (let k = 1; k < nk; k++) P.vl(gx0 + Math.round(gw * k / nk - 0.5), gy0, gh, S[3]);
  for (let r = 1; r < nr; r++) P.hl(gx0, gy0 + Math.round(gh * r / nr - 0.5), gw, S[3]);
  P.hl(x - 2, y + h, w + 4, R[4]); P.hl(x - 2, y + h + 1, w + 4, R[1]); P.darken(x - 1, y + h + 2, w + 2, 1, 0.76);   // fönsterbrädan
  if (o.krona !== false) { P.hl(x - 2, y - 3, w + 4, R[4]); P.hl(x - 2, y - 2, w + 4, R[2]); P.px(x + w + 1, y - 3, R[2]); }   // krönlisten
  if (o.lada) blomlada(P, x - 1, y + h + 1, w + 2, o.lada);
  if (tand) { M.ljus.push([gx0, gy0, gw, gh]); M.sken.push([x + w / 2, y + h / 2, Math.max(w, h) / 2 + 3]); }
}
// plankdörr med vita kryss (ladans portar, boxarnas halvdörrar): ram runt om och två diagonaler med skugga
function kryssdorr(P, x0, y0, x1, y1, pal, s, kryss = 'x') {
  fyll(P, x0, y0, x1, y1, (X, Y) => tone(pal, 0.5 + ((X - x0) % 5 === 0 ? -0.2 : (X - x0) % 5 === 1 ? 0.1 : 0) + (hash((X - x0) / 5 | 0, 1, s) - 0.5) * 0.12 - (Y - y0) / (y1 - y0 + 1) * 0.08, X, Y));
  const w = x1 - x0, h = y1 - y0, vit = (X, Y) => { P.px(X, Y, VIT[4]); if (Y < y1 - 1) P.px(X, Y + 1, VIT[2]); };
  for (let i = 0; i <= w; i++) { const Y = y0 + Math.round(i / w * h); vit(x0 + i, Y < y1 ? Y : y1 - 1); if (kryss === 'x') vit(x1 - i, Y < y1 ? Y : y1 - 1); }
  fyll(P, x0, y0, x1, y1, (X, Y) => (X - x0 < 2 || x1 - X < 2 || Y - y0 < 2 || y1 - Y < 2) ? tone(VIT, X === x0 || Y === y0 ? 0.97 : X === x1 || Y === y1 ? 0.4 : 0.74, X, Y) : null);
  P.darken(x0 + 2, y0 + 2, w - 3, 1, 0.74);
}
// hästhuvud som tittar ut över halvdörren
const HAST = ['.......k.k..', '......kbkbk.', '.....kbbbbmk', '....kbwbbbmm', '...kbbwebbmm', '..kbbwwbbbbm', '.kbbwwbbbbbm', 'klllbbkbbbbb', 'knllbk.kbbbb', '.kkkk..kbbbb', '.......kbbbb'];
function hast(P, x, y, farg, man, bla, flip) {
  const pal = { k: mul(farg, 0.42), b: farg, m: man, e: 0x120c0c, l: mix(farg, bla ? 0xf0c8c0 : 0x1a1210, 0.45), n: 0x1a1010, w: bla ? 0xf6f2e8 : farg };
  spr(P, x, y, flip ? HAST.map((r) => r.split('').reverse().join('')) : HAST, pal);
  for (let j = 2; j < 7; j++) P.px(flip ? x + 11 - (8 - j) : x + 8 - j, y + j, mix(farg, 0xffffff, 0.22));   // ljuset på nosryggen
}

// ---------------------------------------------------------------- GÅRDEN
// Falurött boningshus i två våningar: tegeltak med skorsten och frontespis, vita knutar och foder, farstukvist med
// snickarglädje och stentrappa, blomlådor med pelargoner, klätterros på spaljé, stuprör och regntunna.
function malaGard(K) {
  const { P, L, gy, natt, M, w, x0, x1, dx, dw } = K;
  const vy0 = gy - 58, mid = dx + (dw >> 1), ty = vy0 - 3, rows = 26, nock = ty - rows + 1;
  tegeltak(P, L(-4), L(w + 3), ty, rows, 0.25, TAKR, 3);
  skorsten(P, L(110), nock - 7, 10, 14);
  skorsten(P, L(24), nock - 5, 8, 12);
  takfot(P, x0, x1, vy0);
  // frontespisen över dörren: gavel med vindskivor, snickarglädje och ett litet vindsfönster
  const fw = 19, peak = vy0 - 22;
  for (let Y = peak; Y <= vy0; Y++) { const half = Math.round((Y - peak) / (vy0 - peak) * fw); for (let X = mid - half; X <= mid + half; X++) { const k = (((X - x0) % 7) + 7) % 7; P.px(X, Y, tone(FALU, 0.6 + (k === 5 ? 0.24 : k === 0 ? -0.2 : 0) - (Y - peak) * 0.004, X, Y)); } }
  for (let Y = peak - 3; Y <= vy0; Y++) {
    const half = Math.round((Y - peak + 3) / (vy0 - peak + 3) * (fw + 4));
    for (const s of [-1, 1]) { P.px(mid + s * (half + 2), Y, s < 0 ? TAKR[4] : TAKR[1]); P.px(mid + s * (half + 1), Y, s < 0 ? TAKR[3] : TAKR[0]); P.px(mid + s * half, Y, VIT[4]); if (half > 0) P.px(mid + s * (half - 1), Y, VIT[2]); if (half > 2 && (Y & 1)) P.px(mid + s * (half - 2), Y, VIT[3]); }
  }
  P.vl(mid, peak - 8, 6, VIT[3]); P.px(mid, peak - 9, MASS[4]); P.px(mid - 1, peak - 7, VIT[2]); P.px(mid + 1, peak - 7, VIT[2]);   // spiran
  fonster(K, mid - 4, peak + 9, 9, 9, { sp: [2, 2], tand: true, krona: false });
  // fasaden
  lockpanel(P, x0, vy0 + 1, x1, gy - 7, FALU, 11);
  P.hl(x0, vy0 + 1, w, VIT[3]);
  skugga(P, x0, x1, vy0 + 2, 3);
  knut(P, x0, vy0 + 1, gy - 7); knut(P, x1 - 3, vy0 + 1, gy - 7);
  P.hl(x0 - 1, gy - 7, w + 2, VIT[4]); P.hl(x0 - 1, gy - 6, w + 2, VIT[1]);   // vattbrädan
  natursten(P, x0, x1, gy - 5, gy - 1, 21, 5);
  stupror(P, L(5), vy0 + 2, gy - 9);
  // fönstren: övervåningen med spetsgardiner och krukor, nedervåningen med blomlådor
  const gard = [0xf6f0dc, 0xf4c8d0, 0xf8e4a0, 0xcfe4d8, 0xf6f0dc];
  [12, 35, 63, 100, 125].forEach((fx, i) => fonster(K, L(fx), gy - 54, 13, 15, { sp: [2, 3], gardin: gard[i], spets: i % 2 === 0, kruka: i === 1 ? 0xe04848 : i === 3 ? 0xf06aa0 : null, tand: hash(fx, 1, 5) > 0.35 }));
  [12, 35, 100, 125].forEach((fx, i) => fonster(K, L(fx), gy - 29, 13, 15, { sp: [2, 3], gardin: gard[4 - i], spets: i % 2 === 1, lada: i % 2 ? BLOMMOR.rosa : BLOMMOR.rod, tand: hash(fx, 2, 5) > 0.2 }));
  // klätterrosen på spaljén mellan farstukvisten och fönstret
  fyll(P, L(87), gy - 40, L(95), gy - 8, (X, Y) => {
    const a = X - L(87), b = Y - (gy - 40), kant = Math.abs(a - 4) + (b < 6 ? 6 - b : 0) * 0.7 + (hash(Y, 3, 8) - 0.5) * 2.4;
    if (kant < 3.6 && hash(X, Y, 9) > 0.3) return hash(X, Y, 10) > 0.86 ? (hash(X, Y, 11) > 0.5 ? 0xf06aa0 : 0xffb0d0) : tone(BLAD, 0.3 + hash(X, Y, 12) * 0.6 - a * 0.03, X, Y);
    return ((a + b) % 4 === 0 || (a - b + 80) % 4 === 0) && a > 0 && a < 8 ? VIT[2] : null;
  });
  P.vl(L(91), gy - 10, 3, TRA[1]);
  // farstukvisten: sadeltak på två svarvade stolpar med konsoler, solfjäder i gaveln och en sågad list
  const kv0 = dx - 8, kv1 = dx + dw + 7, kvy = gy - 33, kh = 6, kw = (kv1 - kv0) / 2 + 3;
  for (let j = 0; j <= kh; j++) {
    const half = Math.round((kh - j) / kh * kw), Y = kvy - 1 - j;
    for (let X = mid - half; X <= mid + half; X++) {
      const d = half - Math.abs(X - mid);
      if (d < 2) P.px(X, Y, tone(TAKR, d === 0 ? (X < mid ? 0.9 : 0.35) : 0.6, X, Y));
      else { const a = Math.atan2(j + 0.5, X - mid); P.px(X, Y, Math.floor(a / Math.PI * 9) % 2 === 0 ? VIT[4] : VIT[2]); }
    }
  }
  P.rect(mid - 1, kvy - 3, 3, 2, MASS[3]); P.px(mid, kvy - 4, MASS[4]);   // solen i gaveln
  P.hl(kv0 - 3, kvy, kv1 - kv0 + 7, VIT[4]); P.hl(kv0 - 3, kvy + 1, kv1 - kv0 + 7, VIT[2]); P.px(kv1 + 3, kvy, VIT[2]);
  skugga(P, kv0 + 3, kv1 - 3, kvy + 2, 4, 0.1);
  for (let X = kv0 - 2; X <= kv1 + 2; X++) { const k = (X - kv0 + 30) % 4; if (k < 2) P.px(X, kvy + 2, VIT[3]); if (k === 0) P.px(X, kvy + 3, VIT[2]); }
  // dörren: grön spegeldörr med glasrutor, vita foder och mässingshandtag
  const dy0 = gy - 28, dy1 = gy - 6;
  fyll(P, dx - 2, dy0 - 2, dx + dw + 1, dy1, (X, Y) => (X < dx || X >= dx + dw || Y < dy0) ? tone(VIT, X < dx ? 0.9 : X >= dx + dw ? 0.42 : 0.8, X, Y) : tone(GRON, 0.62 - (X - dx) / dw * 0.16 + (X === dx ? 0.2 : 0) - (X === dx + dw - 1 ? 0.24 : 0), X, Y));
  const rx0 = dx + 3, rx1 = dx + dw - 4, ry0 = dy0 + 3, ry1 = dy0 + 10;
  fyll(P, rx0, ry0, rx1, ry1, (X, Y) => natt ? tone(GLN, 0.88 - (Y - ry0) * 0.05, X, Y) : tone(GLD, 0.78 - (Y - ry0) * 0.06 + ((((X * 2 - Y * 3) % 17) + 17) % 17 < 2 ? 0.24 : 0), X, Y));
  P.hl(rx0 - 1, ry0 - 1, rx1 - rx0 + 3, GRON[0]); P.vl(rx0 - 1, ry0, ry1 - ry0 + 1, GRON[0]); P.hl(rx0 - 1, ry1 + 1, rx1 - rx0 + 3, GRON[4]); P.vl(rx1 + 1, ry0, ry1 - ry0 + 1, GRON[4]);
  for (const X of [rx0 + 3, rx0 + 7]) P.vl(X, ry0, ry1 - ry0 + 1, natt ? GRON[0] : GRON[3]); P.hl(rx0, ry0 + 4, rx1 - rx0 + 1, natt ? GRON[0] : GRON[3]);
  if (natt) { M.ljus.push([rx0, ry0, rx1 - rx0 + 1, ry1 - ry0 + 1]); M.sken.push([mid, ry0 + 4, 9]); }
  for (const [px0, px1] of [[dx + 2, mid - 1], [mid + 1, dx + dw - 3]]) { P.hl(px0, dy0 + 13, px1 - px0 + 1, GRON[0]); P.vl(px0, dy0 + 13, 8, GRON[0]); P.hl(px0 + 1, dy0 + 20, px1 - px0, GRON[4]); P.vl(px1, dy0 + 14, 7, GRON[4]); }
  P.rect(dx + dw - 4, dy0 + 11, 2, 3, MASS[2]); P.px(dx + dw - 4, dy0 + 11, MASS[4]); P.px(dx + dw - 5, dy0 + 12, MASS[3]);
  // stolparna med konsoler
  for (const [sx, s] of [[kv0 + 1, 1], [kv1 - 3, -1]]) {
    fyll(P, sx, kvy + 2, sx + 2, gy - 6, (X, Y) => tone(VIT, X === sx ? 0.97 : X === sx + 2 ? 0.45 : 0.78, X, Y));
    for (const Y of [kvy + 9, gy - 12]) { P.hl(sx - 1, Y, 5, VIT[4]); P.hl(sx - 1, Y + 1, 5, VIT[1]); }
    const ix = s > 0 ? sx + 3 : sx - 1;
    for (let i = 0; i < 4; i++) { P.px(ix + s * i, kvy + 5 - i, VIT[3]); P.px(ix + s * i, kvy + 6 - i, VIT[1]); }
  }
  // lyktan som hänger i kvisten
  P.px(mid, kvy + 2, JARN[2]); P.hl(mid - 1, kvy + 3, 3, JARN[2]); P.rect(mid - 1, kvy + 4, 3, 2, natt ? GLN[4] : 0xf0e6b8); P.px(mid, kvy + 5, natt ? 0xffffff : 0xd8b040); P.hl(mid - 1, kvy + 6, 3, JARN[1]);
  if (natt) { M.ljus.push([mid - 1, kvy + 4, 3, 2]); M.sken.push([mid, kvy + 5, 10]); }
  // stentrappan i två steg
  fyll(P, kv0, gy - 5, kv1, gy - 3, (X, Y) => tone(STEN, Y === gy - 5 ? 0.95 : 0.55 - (Y - gy + 5) * 0.1 + ((X - kv0) % 9 === 0 ? -0.2 : 0), X, Y));
  fyll(P, kv0 - 4, gy - 2, kv1 + 4, gy + 1, (X, Y) => tone(STEN, Y === gy - 2 ? 0.9 : 0.5 - (Y - gy + 2) * 0.08 + ((X - kv0 + 5) % 11 === 0 ? -0.2 : 0) - (X > kv1 + 2 ? 0.2 : 0), X, Y));
  // dörrmattan, krukorna vid trappan och regntunnan under stupröret
  P.hl(dx + 3, gy - 5, dw - 6, 0x9a5a3a); for (let X = dx + 3; X < dx + dw - 3; X += 2) P.px(X, gy - 5, 0xc88a5a);
  kruka(P, kv0 - 10, gy, 0xe04848); kruka(P, kv1 + 7, gy, 0xf0c030);
  const tx = L(137);
  stupror(P, L(140), vy0 + 2, gy - 13, false);
  fyll(P, tx, gy - 11, tx + 8, gy - 1, (X, Y) => { const a = X - tx; if ((a === 0 || a === 8) && (Y === gy - 11 || Y === gy - 1)) return null; return (Y === gy - 9 || Y === gy - 3) ? tone(JARN, 0.75 - a * 0.07, X, Y) : tone(TRA, 0.78 - a * 0.08 - (a % 3 === 2 ? 0.16 : 0), X, Y); });
  P.hl(tx + 1, gy - 11, 7, 0x6a9ac0); P.hl(tx + 2, gy - 11, 3, 0xb6d8ee);
  K.sk = { x0: x0, x1: x1, d: 12 };
}

// ---------------------------------------------------------------- LADUGÅRDEN
// Stor röd ladugård: stående panel, grund i natursten, falsat plåttak, frontespis med höluckan och hissblocket,
// vita kryssportar med körbro, fähusfönster, ventilationsgluggar, höbalar, mjölkkrukor och ett vagnshjul.
function malaLada(K) {
  const { P, L, gy, natt, M, w, x0, x1, dx, dw } = K;
  const vy0 = gy - 46, mid = dx + (dw >> 1), ty = vy0 - 3, rows = 28;
  plattak(P, L(-4), L(w + 3), ty, rows, 0.3, SKIF, 5);
  // ventilationshuvar på nocken
  for (const vx of [L(26), L(w - 32)]) { const ny = ty - rows + 1; P.rect(vx, ny - 5, 6, 6, ZINK[2]); P.vl(vx, ny - 5, 6, ZINK[4]); P.vl(vx + 5, ny - 5, 6, ZINK[0]); P.hl(vx - 1, ny - 6, 8, ZINK[3]); P.hl(vx, ny - 7, 6, ZINK[4]); P.hl(vx, ny - 3, 6, JARN[1]); }
  takfot(P, x0, x1, vy0);
  // frontespisen med höluckan
  const fh = 16, gh = 11, fwid = 22, peak = vy0 - fh - gh;
  fyll(P, mid - fwid, peak, mid + fwid, vy0, (X, Y) => {
    const half = Y >= vy0 - fh ? fwid : Math.round((Y - peak) / gh * fwid);
    if (Math.abs(X - mid) > half) return null;
    const k = (((X - x0) % 6) + 6) % 6;
    return tone(FALU, 0.6 + (k === 4 ? 0.24 : k === 0 ? -0.22 : 0) - (Y - peak) * 0.004 - (X - mid) * 0.003, X, Y);
  });
  for (let Y = peak - 3; Y <= vy0 - fh; Y++) {
    const half = Math.round((Y - peak + 3) / (gh + 3) * (fwid + 4));
    for (const s of [-1, 1]) { P.px(mid + s * (half + 2), Y, s < 0 ? SKIF[4] : SKIF[1]); P.px(mid + s * (half + 1), Y, s < 0 ? SKIF[3] : SKIF[0]); P.px(mid + s * half, Y, VIT[4]); if (half > 0) P.px(mid + s * (half - 1), Y, VIT[2]); }
  }
  for (const s of [-1, 1]) fyll(P, mid + s * fwid - (s > 0 ? 1 : 0), vy0 - fh, mid + s * fwid + (s < 0 ? 1 : 0), vy0, (X, Y) => tone(VIT, s < 0 ? 0.95 : 0.5, X, Y));
  skugga(P, mid - fwid + 2, mid + fwid - 2, vy0 - fh - 1, 2, 0.1);
  // luckan: öppen, med hö som väller ut, luckbladen uppslagna åt sidorna och hissblocket i nocken
  const lx0 = mid - 9, lx1 = mid + 9, ly0 = vy0 - 17, ly1 = vy0 - 3;
  fyll(P, lx0 - 1, ly0 - 1, lx1 + 1, ly1 + 1, (X, Y) => (X < lx0 || X > lx1 || Y < ly0 || Y > ly1) ? tone(VIT, X < lx0 || Y < ly0 ? 0.95 : 0.5, X, Y) : tone(INNE, 0.2 + (Y - ly0) / 20 + (X % 5 === 0 ? 0.2 : 0), X, Y));
  fyll(P, lx0, ly0 + 4, lx1, ly1 + 3, (X, Y) => {
    const topp = ly0 + 6 + Math.round(Math.abs(X - mid - 1) * 0.45 + hash(X, 1, 6) * 2);
    if (Y < topp) return null;
    if (Y > ly1 + 1 && hash(X, 2, 6) > 0.45 + (Y - ly1) * 0.1) return null;
    return tone(HO, 0.72 - (Y - topp) * 0.05 + (hash(X, Y, 7) - 0.5) * 0.5 - (X - lx0) * 0.012, X, Y);
  });
  for (const s of [-1, 1]) { const a = s < 0 ? lx0 - 11 : lx1 + 3; kryssdorr(P, a, ly0, a + 8, ly1, FALU, 4, 'z'); }
  P.vl(mid, peak + 1, 4, JARN[1]); P.rect(mid - 1, peak + 4, 3, 2, JARN[3]); P.px(mid, peak + 6, JARN[2]); P.px(mid + 1, peak + 7, JARN[2]); P.px(mid, peak + 8, JARN[3]);
  // fasaden
  lockpanel(P, x0, vy0 + 1, x1, gy - 9, FALU, 15, 6);
  P.hl(x0, vy0 + 1, w, VIT[3]); P.hl(mid - fwid + 2, vy0 + 1, fwid * 2 - 3, FALU[1]);
  skugga(P, x0, x1, vy0 + 2, 3);
  knut(P, x0, vy0 + 1, gy - 9); knut(P, x1 - 3, vy0 + 1, gy - 9);
  natursten(P, x0, x1, gy - 8, gy - 1, 31, 4);
  P.hl(x0, gy - 9, w, mul(FALU[0], 0.8));
  // portarna: två blad med vita kryss, gångjärn i smide och en regel
  const py0 = gy - 40, pm = dx + (dw >> 1);
  fyll(P, dx - 2, py0 - 2, dx + dw + 1, gy - 1, (X, Y) => (X < dx || X >= dx + dw || Y < py0) ? tone(VIT, X < dx || Y < py0 - 1 ? 0.95 : 0.45, X, Y) : null);
  kryssdorr(P, dx, py0, pm - 1, gy - 1, FALU.map((c) => mul(c, 0.92)), 8);
  kryssdorr(P, pm, py0, dx + dw - 1, gy - 1, FALU.map((c) => mul(c, 0.92)), 9);
  P.vl(pm - 1, py0, 40, JARN[0]);
  for (const Y of [py0 + 6, gy - 8]) { P.hl(dx, Y, 6, JARN[1]); P.hl(dx, Y - 1, 5, JARN[3]); P.hl(dx + dw - 6, Y, 6, JARN[1]); P.hl(dx + dw - 5, Y - 1, 5, JARN[3]); }
  P.rect(pm - 7, gy - 21, 14, 2, TRA[1]); P.hl(pm - 7, gy - 21, 14, TRA[3]); P.rect(pm - 9, gy - 22, 2, 4, JARN[2]); P.rect(pm + 7, gy - 22, 2, 4, JARN[2]);   // regeln
  skugga(P, dx, dx + dw - 1, py0, 2, 0.1);
  // körbron upp till porten (plank på stenfot)
  for (let j = 0; j < 5; j++) fyll(P, dx - 3 - j * 2, gy + j - 1, dx + dw + 2 + j * 2, gy + j - 1, (X, Y) => (X - dx + 20) % 9 === 0 ? TRA[0] : tone(TRA, 0.7 - j * 0.07 + (hash(X / 9 | 0, j, 3) - 0.5) * 0.2 - (X - dx) / dw * 0.1, X, Y));
  // fähusfönstren, ventilationsgluggarna och lyktan
  for (const fx of [14, 36, 120, 142]) fonster(K, L(fx), gy - 31, 14, 10, { sp: [3, 1], mork: true, tand: fx === 36, krona: false });
  for (const gx of [L(22), L(w - 29)]) { P.rect(gx - 1, gy - 44, 9, 7, VIT[1]); P.hl(gx - 1, gy - 44, 9, VIT[4]); P.vl(gx - 1, gy - 44, 7, VIT[4]); for (let j = 0; j < 5; j++) P.hl(gx, gy - 43 + j, 7, j % 2 ? INNE[0] : FALU[1]); }
  vagglykta(P, dx - 9, gy - 22, natt, M);
  // höbalarna, mjölkkrukorna, högaffeln och vagnshjulet
  const bal = (bx, by) => { fyll(P, bx, by - 6, bx + 12, by, (X, Y) => tone(HO, 0.66 - (Y - by + 6) * 0.05 + (hash(X, Y, 8) - 0.5) * 0.4 - (X - bx) * 0.015 + (Y === by - 6 ? 0.2 : 0), X, Y)); for (const X of [bx + 3, bx + 9]) P.vl(X, by - 6, 7, 0x8a4a2a); P.vl(bx + 12, by - 6, 7, HO[0]); };
  bal(L(8), gy - 1); bal(L(22), gy - 1); bal(L(15), gy - 8);
  for (const kx of [L(113), L(119)]) { fyll(P, kx, gy - 9, kx + 4, gy - 1, (X, Y) => tone(ZINK, 0.85 - (X - kx) * 0.17 - (Y === gy - 6 ? 0.2 : 0), X, Y)); P.rect(kx + 1, gy - 11, 3, 2, ZINK[2]); P.hl(kx, gy - 12, 5, ZINK[4]); P.px(kx + 4, gy - 12, ZINK[1]); }
  for (let i = 0; i < 22; i++) P.px(L(53) - Math.round(i * 0.22), gy - 2 - i, i > 18 ? JARN[3] : TRA[3]);
  for (const s of [-2, 0, 2]) P.vl(L(48) + s, gy - 27, 4, JARN[3]); P.hl(L(46), gy - 23, 5, JARN[2]);
  const hx = L(153), hy = gy - 8;
  fyll(P, hx - 7, hy - 7, hx + 7, hy + 7, (X, Y) => { const d = Math.hypot(X - hx, Y - hy), a = Math.atan2(Y - hy, X - hx); if (d > 7.4) return null; if (d > 5.6) return tone(TRA, 0.75 - (X - hx + Y - hy) * 0.04, X, Y); if (d < 1.6) return JARN[2]; return Math.abs(Math.sin(a * 4)) < 0.3 ? tone(TRA, 0.6, X, Y) : null; });
  K.sk = { x0, x1, d: 13 };
}

// ---------------------------------------------------------------- SILON
// Plåtsilo: korrugerade ringar med nitar och skarvar, kupol med lock, stege med ryggskydd, påfyllningsrör,
// rostrinningar under ringarna och en ljus reflex längs vänstersidan.
function malaSilo(K) {
  const { P, L, gy, w, x0, x1 } = K;
  const top = gy - 78, bue = (X) => Math.round(2.4 * Math.sqrt(Math.max(0, 1 - ((X - x0) / (w - 1) * 2 - 1) ** 2)));
  const ljus = (u) => 0.2 + 0.72 * Math.max(0, 1 - Math.abs(u - 0.27) * 1.75) + (u > 0.88 ? 0.16 : 0);
  // betongfoten
  fyll(P, x0 - 1, gy - 6, x1 + 1, gy + 1, (X, Y) => { const b = bue(Math.max(x0, Math.min(x1, X))); return Y < gy - 5 + b - 2 || Y > gy - 2 + b ? null : tone(STEN, 0.2 + ljus((X - x0) / w) * 0.75 - (Y - gy + 4 - b) * 0.08, X, Y); });
  // manteln
  fyll(P, x0, top, x1, gy - 2, (X, Y) => {
    const b = bue(X), u = (X - x0) / (w - 1), yy = Y - top - b;
    if (yy < 0 || Y > gy - 5 + b) return null;
    const ring = Math.floor(yy / 9), r = yy % 9;
    let v = ljus(u) + (hash(ring, Math.floor((X - x0 + ring * 5) / 9), 4) - 0.5) * 0.08;
    if (r === 0) v -= 0.3; else if (r === 1) v += 0.14; else if (r % 2 === 0) v -= 0.05;
    if ((X - x0 + ring * 5) % 9 === 0 && r > 0) v -= 0.14;
    let col = tone(ZINK, v, X, Y);
    if (r === 1 && (X - x0 + ring * 5) % 3 === 1) col = tone(ZINK, v + 0.2, X, Y);   // nitarna
    const rinn = hash(X, ring, 5), langd = 2 + Math.floor(hash(X, ring, 6) * 6);
    if (rinn > 0.84 && r > 1 && r < langd + 2 && bayer(X, Y) < 0.95 - r * 0.1) col = tone(ROST, 0.75 - r * 0.1, X, Y);
    if (ring > 6 && hash(X >> 1, Y >> 1, 7) > 0.86 && bayer(X, Y) < 0.5) col = tone(ROST, 0.4, X, Y);
    return col;
  });
  // kupolen med falsar och locket
  const rh = 11;
  for (let j = 0; j < rh; j++) {
    const half = Math.round(Math.sqrt(1 - ((rh - 1 - j) / rh) ** 2) * (w / 2 + 1));
    for (let X = L(w >> 1) - half; X < L(w >> 1) + half; X++) {
      const u = (X - x0) / (w - 1), Y = top - rh + j + bue(X), a = (X - L(w >> 1)) / Math.max(1, half);
      let v = ljus(u) * (0.7 + j / rh * 0.3) + 0.12; if (Math.abs((a * 3.2) % 1) < 0.12 && j > 1) v -= 0.2; if (j === rh - 1) v -= 0.25;
      P.px(X, Y, tone(ZINK, v, X, Y)); if (j === rh - 1) for (let q = 1; q <= 2; q++) P.px(X, Y + q, tone(ZINK, ljus(u) - 0.1, X, Y + q));
    }
  }
  const cx = L(w >> 1);
  P.rect(cx - 3, top - rh - 2, 6, 3, ZINK[2]); P.hl(cx - 3, top - rh - 2, 6, ZINK[4]); P.vl(cx + 2, top - rh - 2, 3, ZINK[0]); P.hl(cx - 4, top - rh - 3, 8, ZINK[3]); P.px(cx - 4, top - rh - 3, ZINK[4]);
  // påfyllningsröret upp längs vänstersidan och in över kupolen
  for (let Y = top - 6; Y < gy - 2; Y++) { P.px(x0 - 4, Y, ZINK[4]); P.px(x0 - 3, Y, ZINK[2]); P.px(x0 - 2, Y, ZINK[0]); }
  for (let i = 0; i < 9; i++) { const X = x0 - 4 + i, Y = top - 7 - Math.round(Math.sin(i / 8 * Math.PI / 2) * 6); P.px(X, Y, ZINK[4]); P.px(X + 1, Y, ZINK[2]); P.px(X + 1, Y + 1, ZINK[1]); P.px(X + 2, Y + 1, ZINK[0]); }
  for (let Y = top + 8; Y < gy - 8; Y += 18) { P.hl(x0 - 5, Y, 6, JARN[2]); P.px(x0 - 5, Y, JARN[4]); }
  P.rect(x0 - 5, gy - 6, 4, 4, JARN[2]); P.hl(x0 - 5, gy - 6, 4, JARN[4]);
  // stegen med ryggskydd
  const sx = L(19);
  for (let Y = top - 4; Y < gy - 5; Y++) { P.px(sx, Y, JARN[4]); P.px(sx + 5, Y, JARN[1]); if ((Y - top) % 3 === 0) { P.hl(sx + 1, Y, 4, JARN[3]); P.darken(sx + 1, Y + 1, 4, 1, 0.8); } }
  for (let Y = top + 4; Y < gy - 22; Y += 10) { P.px(sx - 1, Y, JARN[3]); P.px(sx - 2, Y + 1, JARN[3]); P.hl(sx - 1, Y + 2, 8, JARN[2]); P.px(sx + 6, Y, JARN[1]); P.px(sx + 7, Y + 1, JARN[1]); }
  // skylten och luckan nertill
  P.rect(L(4), top + 13, 9, 6, RODT[2]); P.hl(L(4), top + 13, 9, RODT[3]); P.hl(L(5), top + 15, 7, 0xfff8ec); P.hl(L(5), top + 17, 5, 0xfff8ec);
  P.rect(L(6), gy - 16, 8, 8, ZINK[1]); P.hl(L(6), gy - 16, 8, ZINK[4]); P.vl(L(6), gy - 16, 8, ZINK[3]); P.rect(L(8), gy - 14, 4, 4, ZINK[2]); P.px(L(12), gy - 12, JARN[1]);
  K.sk = { x0: x0 + 2, x1: x1 - 1, d: 9, rund: true };
}

// ---------------------------------------------------------------- STALLET
// Tjärbrunt stall med vita knutar och tegeltak: sex boxar med halvdörrar (hästar som tittar ut), stor grön port,
// skylten STALLET, lyktor vid porten, takryttare med jalusier och väderflöjel med häst.
function malaStall(K) {
  const { P, L, gy, natt, M, w, x0, x1, dx, dw } = K;
  const vy0 = gy - 44, mid = dx + (dw >> 1), ty = vy0 - 3, rows = 22, nock = ty - rows + 1;
  tegeltak(P, L(-4), L(w + 3), ty, rows, 0.35, TAKR, 9);
  // takkupor med jalusi (ventilation) på var sida om ryttaren
  for (const kx of [L(52), L(w - 62)]) {
    for (let j = 0; j < 6; j++) { const half = 6 - j; P.hl(kx + 5 - half, ty - 13 - j, half * 2, tone(TAKR, 0.7 - j * 0.03, kx, ty - j)); P.px(kx + 5 - half, ty - 13 - j, VIT[4]); P.px(kx + 4 + half, ty - 13 - j, VIT[1]); }
    fyll(P, kx, ty - 12, kx + 9, ty - 4, (X, Y) => (X === kx || X === kx + 9 || Y === ty - 12 || Y === ty - 4) ? tone(VIT, X === kx || Y === ty - 12 ? 0.95 : 0.5, X, Y) : (Y - ty) % 2 ? INNE[1] : BRUN[3]);
    for (let i = 0; i < 4; i++) P.darken(kx + 10 + i, ty - 8 + i * 2, 1, 5 - i, 0.74);
  }
  // takryttaren: vitt lanternin med jalusier, koppartak och väderflöjel
  const ry = nock - 11;
  fyll(P, mid - 7, ry, mid + 7, nock + 3, (X, Y) => { const a = X - mid + 7; if (a < 2 || a > 12 || Y < ry + 2 || Y > nock) return tone(VIT, 0.9 - a * 0.035, X, Y); return (Y - ry) % 2 ? INNE[1] : tone(VIT, 0.6 - a * 0.02, X, Y); });
  P.hl(mid - 8, nock + 3, 17, ZINK[3]); P.hl(mid - 8, nock + 4, 17, ZINK[1]);
  for (let j = 0; j < 7; j++) { const half = Math.round((7 - j) * 1.45); for (let X = mid - half; X <= mid + half; X++) P.px(X, ry - 1 - j, tone(KOPP, 0.75 - (X - mid + half) / (half * 2 + 1) * 0.6 + (j === 0 ? 0.15 : 0), X, ry - j)); }
  P.vl(mid, ry - 17, 10, JARN[2]); P.px(mid, ry - 18, MASS[4]); P.px(mid, ry - 9, MASS[3]);
  P.hl(mid - 6, ry - 12, 13, JARN[1]); P.px(mid - 7, ry - 12, JARN[3]); P.px(mid - 6, ry - 13, JARN[1]); P.px(mid - 6, ry - 11, JARN[1]); P.px(mid + 6, ry - 13, JARN[1]); P.px(mid + 6, ry - 11, JARN[1]);
  spr(P, mid - 5, ry - 17, ['k.......', 'kk....k.', '.kkkkkk.', '.kkkkkkk', '.k.k.k.k'].map((r) => r.split('').reverse().join('')), { k: JARN[1] });
  takfot(P, x0, x1, vy0);
  // fasaden
  lockpanel(P, x0, vy0 + 1, x1, gy - 5, BRUN, 23, 6);
  P.hl(x0, vy0 + 1, w, VIT[3]);
  skugga(P, x0, x1, vy0 + 2, 3);
  knut(P, x0, vy0 + 1, gy - 5); knut(P, x1 - 3, vy0 + 1, gy - 5);
  natursten(P, x0, x1, gy - 4, gy - 1, 41, 4);
  stupror(P, L(5), vy0 + 2, gy - 4, false); stupror(P, L(w - 8), vy0 + 2, gy - 4);
  // boxarna: vit karm, halvdörr med kryss, öppen överdel – här och var en häst som tittar ut
  const hastar = [[0x8a5430, 0x2a1a12, true, false], null, [0x2e2622, 0x141010, true, true], [0xb8b2a6, 0xe8e4da, false, false], 'hö', [0xa8582a, 0xe0b070, true, true]];
  [10, 42, 74, 156, 188, 220].forEach((bx, i) => {
    const X0 = L(bx), X1 = X0 + 21, Y0 = gy - 31, ymitt = gy - 16;
    fyll(P, X0 - 1, Y0 - 1, X1 + 1, gy - 1, (X, Y) => (X === X0 - 1 || X === X1 + 1 || Y === Y0 - 1) ? mul(BRUN[0], 0.7) : tone(VIT, X === X0 || Y === Y0 ? 0.97 : X === X1 ? 0.42 : 0.76, X, Y));
    const h = hastar[i];
    if (h === null) { kryssdorr(P, X0 + 2, Y0 + 2, X1 - 2, ymitt - 1, FALU, 50 + i, 'z'); P.rect(X1 - 5, ymitt - 8, 2, 3, JARN[2]); }
    else {
      fyll(P, X0 + 2, Y0 + 2, X1 - 2, ymitt - 1, (X, Y) => tone(INNE, 0.15 + (Y - Y0) / 22 + ((X - X0) % 6 === 0 ? 0.22 : 0) - (X - X0) / 60, X, Y));
      P.darken(X0 + 2, Y0 + 2, 18, 2, 0.6);
      if (h === 'hö') {   // höpåsen och en grimma på kroken
        fyll(P, X0 + 5, Y0 + 5, X0 + 11, ymitt - 2, (X, Y) => Math.hypot(X - X0 - 8, (Y - Y0 - 10) * 0.75) > 3.6 ? null : ((X + Y) % 3 === 0 ? 0x5a4a2a : tone(HO, 0.4 + hash(X, Y, 3) * 0.5, X, Y)));
        P.vl(X0 + 8, Y0 + 2, 4, 0x5a4a2a); P.vl(X0 + 15, Y0 + 2, 3, JARN[3]); P.rect(X0 + 14, Y0 + 5, 3, 4, RODT[1]); P.px(X0 + 15, Y0 + 6, INNE[1]); P.px(X0 + 15, Y0 + 7, INNE[1]);
      } else hast(P, h[3] ? X0 + 6 : X0 + 4, ymitt - 12, h[0], h[1], h[2], h[3]);
    }
    kryssdorr(P, X0 + 2, ymitt + 1, X1 - 2, gy - 2, FALU, 60 + i, 'x');
    P.hl(X0 + 1, ymitt - 1, 20, VIT[4]); P.hl(X0 + 1, ymitt, 20, VIT[1]);
    P.rect(X1 - 6, ymitt + 2, 4, 2, JARN[2]); P.hl(X1 - 6, ymitt + 2, 4, JARN[4]);   // regeln
    P.rect(X0 + 7, Y0 - 5, 8, 3, MASS[2]); P.hl(X0 + 7, Y0 - 5, 8, MASS[4]); P.hl(X0 + 8, Y0 - 4, 6, MASS[0]);   // namnskylten
    P.hl(X0, gy - 1, 22, STEN[3]);
  });
  // stallporten: två gröna blad med fönster, smidda gångjärn och ringhandtag
  const py0 = gy - 31;
  fyll(P, dx - 2, py0 - 2, dx + dw + 1, gy - 1, (X, Y) => (X < dx || X >= dx + dw || Y < py0) ? tone(VIT, X < dx || Y < py0 - 1 ? 0.95 : 0.45, X, Y) : tone(GRON, 0.56 - (X - dx) / dw * 0.14 + ((X - dx) % 5 === 0 ? -0.2 : (X - dx) % 5 === 1 ? 0.1 : 0) - (Y - py0) * 0.004, X, Y));
  P.vl(mid, py0, 30, GRON[0]); P.vl(mid - 1, py0, 30, GRON[1]);
  for (const [a, b] of [[dx + 3, mid - 4], [mid + 3, dx + dw - 4]]) {
    fyll(P, a, py0 + 3, b, py0 + 9, (X, Y) => natt ? tone(GLM, 0.5, X, Y) : tone(GLD, 0.5 - (Y - py0 - 3) * 0.05 + ((X + Y) % 7 === 0 ? 0.2 : 0), X, Y));
    P.hl(a - 1, py0 + 2, b - a + 3, GRON[0]); P.vl(a - 1, py0 + 3, 7, GRON[0]); P.hl(a - 1, py0 + 10, b - a + 3, GRON[4]); P.vl(b + 1, py0 + 3, 7, GRON[4]); P.vl((a + b) >> 1, py0 + 3, 7, GRON[2]);
    for (let i = 0; i <= b - a; i++) { const Y = py0 + 13 + Math.round(i / (b - a) * 15); P.px(a + i, Y, GRON[4]); P.px(a + i, Y + 1, GRON[0]); }
  }
  for (const Y of [py0 + 12, gy - 4]) { P.hl(dx, Y, 7, JARN[1]); P.hl(dx, Y - 1, 6, JARN[3]); P.hl(dx + dw - 7, Y, 7, JARN[1]); P.hl(dx + dw - 6, Y - 1, 6, JARN[3]); }
  for (const hx of [mid - 4, mid + 3]) { P.px(hx, gy - 15, JARN[4]); P.px(hx - 1, gy - 14, JARN[3]); P.px(hx + 1, gy - 14, JARN[3]); P.px(hx, gy - 13, JARN[2]); }
  skugga(P, dx, dx + dw - 1, py0, 2, 0.12);
  fyll(P, dx - 4, gy - 1, dx + dw + 3, gy + 1, (X, Y) => tone(STEN, Y === gy - 1 ? 0.9 : 0.5 + ((X - dx) % 8 === 0 ? -0.2 : 0), X, Y));   // tröskelstenen
  // skylten STALLET över porten
  const s = $t('STALLET'), tw = textW(SMALL, s), sw = Math.min(w - 20, tw + 12), sx0 = mid - (sw >> 1), sy = gy - 43;
  fyll(P, sx0, sy, sx0 + sw - 1, sy + 9, (X, Y) => (X === sx0 || X === sx0 + sw - 1 || Y === sy || Y === sy + 9) ? tone(TRA, X === sx0 || Y === sy ? 0.6 : 0.2, X, Y) : tone(VIT, 0.9 - (Y - sy) * 0.03, X, Y));
  text(P, SMALL, s, mid - (tw >> 1), sy + 2, BRUN[1]);
  P.darken(sx0 + 1, sy + 10, sw, 1, 0.7);
  for (const X of [sx0 + 2, sx0 + sw - 3]) P.px(X, sy + 2, MASS[3]);
  // lyktorna vid porten, hinken och sopkvasten
  vagglykta(P, dx - 6, gy - 15, natt, M); vagglykta(P, dx + dw + 4, gy - 15, natt, M);
  const hk = L(149);
  fyll(P, hk, gy - 6, hk + 5, gy - 1, (X, Y) => tone(BLA, 0.75 - (X - hk) * 0.1 - (Y === gy - 6 ? -0.2 : 0), X, Y)); P.hl(hk, gy - 7, 6, ZINK[4]); P.px(hk - 1, gy - 8, ZINK[2]); P.px(hk + 6, gy - 8, ZINK[2]); P.hl(hk, gy - 9, 6, ZINK[2]);
  for (let i = 0; i < 20; i++) P.px(L(101) - Math.round(i * 0.15), gy - 5 - i, TRA[3]); fyll(P, L(99), gy - 5, L(104), gy - 1, (X, Y) => tone(HO, 0.3 + hash(X, 0, 2) * 0.5 - (Y - gy + 5) * 0.03, X, Y));
  K.sk = { x0, x1, d: 11 };
}

// ---------------------------------------------------------------- DOMARTORNET
// Vitt torn på ben vid ridbanan: kur i liggande panel med fönsterband, blått plåttak med vimpel, högtalare, stege.
function malaTorn(K) {
  const { P, L, gy, w, x0, x1 } = K;
  const deck = gy - 25;
  // bakre benen, kryssen och de främre benen
  for (const lx of [L(8), L(21)]) P.vl(lx, deck + 3, 21, VIT[0]);
  for (let i = 0; i <= 22; i++) { const Y = deck + 4 + Math.round(i / 22 * 18); P.px(L(4) + i, Y, VIT[1]); P.px(L(26) - i, Y, VIT[2]); }
  for (const lx of [L(2), L(25)]) { fyll(P, lx, deck + 3, lx + 2, gy - 1, (X, Y) => tone(VIT, X === lx ? 0.97 : X === lx + 2 ? 0.42 : 0.78, X, Y)); P.rect(lx - 1, gy - 2, 5, 2, STEN[2]); P.hl(lx - 1, gy - 2, 5, STEN[4]); }
  // stegen
  for (let Y = deck + 3; Y < gy; Y++) { P.px(L(12), Y, TRA[4]); P.px(L(17), Y, TRA[1]); if ((Y - deck) % 3 === 0) P.hl(L(13), Y, 4, TRA[3]); }
  // plattformen
  fyll(P, L(-3), deck, L(w + 2), deck + 2, (X, Y) => tone(TRA, Y === deck ? 0.95 : Y === deck + 1 ? 0.6 - ((X - x0) % 6 === 0 ? 0.2 : 0) : 0.25, X, Y));
  // kuren
  const ky0 = deck - 23;
  liggpanel(P, x0, ky0, x1, deck - 1, VIT, 7);
  for (const kx of [x0, x1 - 1]) fyll(P, kx, ky0, kx + 1, deck - 1, (X, Y) => tone(VIT, X === x0 ? 0.98 : X === x1 ? 0.4 : 0.8, X, Y));
  fyll(P, x0, deck - 7, x1, deck - 5, (X, Y) => tone(BLA, Y === deck - 7 ? 0.8 : 0.55 - (X - x0) / w * 0.2, X, Y));   // blå rand
  fonster(K, L(3), ky0 + 4, 24, 11, { ram: VIT, sp: [3, 1], tand: false, krona: false });
  spr(P, L(7), ky0 + 9, ['.hh.', 'hhhh', '.ss.', 'bbbb'], { h: 0x3a2a20, s: 0xe0a880, b: RODT[2] });   // domaren bakom rutan
  spr(P, L(19), ky0 + 9, ['.hh.', '.hh.', '.ss.', 'bbbb'], { h: 0xd8b060, s: 0xf0c8a8, b: 0xfff8ec });
  // nummertavlan
  P.rect(L(11), deck - 4, 9, 4, JARN[1]); P.px(L(13), deck - 3, 0xffc040); P.px(L(13), deck - 2, 0xffc040); P.px(L(15), deck - 3, 0xffc040); P.px(L(16), deck - 3, 0xffc040); P.px(L(16), deck - 2, 0xffc040); P.px(L(15), deck - 2, 0xffc040);
  // taket: blå falsad plåt med ljus takfot
  for (let j = 0; j < 10; j++) {
    const half = Math.round(w / 2 + 4 - j * 1.5), Y = ky0 - 1 - j;
    for (let X = L(w >> 1) - half; X < L(w >> 1) + half; X++) { const u = (X - (L(w >> 1) - half)) / (half * 2); P.px(X, Y, tone(BLA, 0.72 - u * 0.5 + j * 0.02 + ((X - x0 + 40) % 5 === 0 ? 0.22 : (X - x0 + 40) % 5 === 1 ? -0.14 : 0) + (j === 0 ? 0.2 : 0), X, Y)); }
  }
  skugga(P, x0, x1, ky0, 2, 0.1);
  // vimpeln och högtalaren
  const fx = L(w >> 1);
  P.vl(fx, ky0 - 22, 12, ZINK[3]); P.px(fx, ky0 - 23, MASS[4]);
  spr(P, fx + 1, ky0 - 22, ['rrrrrr.', 'wwwwwww', 'rrrrr..', 'rr.....'], { r: RODT[2], w: 0xfff8ec });
  spr(P, x1 - 2, ky0 - 5, ['..zZ', 'kzzZ', 'kzzZ', '..zZ'], { z: ZINK[2], Z: ZINK[4], k: JARN[2] });
  K.sk = { x0: x0, x1: x1, d: 7, ben: true };
}
const MALA = { gard: malaGard, lada: malaLada, silo: malaSilo, stall: malaStall, domartorn: malaTorn };

// ---------------------------------------------------------------- konturen och slagskuggan
// kontur: en pixel runt siluetten i en mörk ton av grannfärgen (aldrig ren svart)
function kontur(P) {
  const W = P.w, HH = P.h, d = P.d, kant = [];
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    if (d[(y * W + x) * 4 + 3]) continue;
    for (const [ax, ay] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + ax, yy = y + ay;
      if (xx < 0 || yy < 0 || xx >= W || yy >= HH || !d[(yy * W + xx) * 4 + 3]) continue;
      kant.push([x, y, mix(mul(P.get(xx, yy), 0.34), 0x2a1c1e, 0.5)]); break;
    }
  }
  for (const [x, y, c] of kant) P.px(x, y, c);
}
// slagskuggan faller åt höger och neråt (ljuset uppifrån vänster): ett band under foten och en kil vid högra gaveln
function markskugga(P, K) {
  const { gy } = K, { x0, x1, d, rund, ben } = K.sk, W = P.w, c = 0x14240e;
  const tom = (x, y) => x >= 0 && y >= 0 && x < W && y < P.h && !P.d[(y * W + x) * 4 + 3];
  for (let y = gy - d; y <= gy + 5; y++) for (let x = x0; x <= x1 + d + 2; x++) {
    let inne, rand;
    if (rund) { const cx = (x0 + x1) / 2 + d * 0.6, t = Math.hypot((x - cx) / ((x1 - x0) / 2 + d * 0.7), (y - gy - 0.5) / 5); inne = t < 1; rand = t > 0.8; }
    else {
      const k = x - x1, under = y > gy && y <= gy + 4 && x >= x0 + (y - gy) + (ben ? 0 : 2) && x <= x1 + d - (gy + 4 - y);
      const kil = !ben && k >= 1 && k <= d && y >= gy - d + k && y <= gy + 4 - Math.max(0, k - d + 4);
      inne = under || kil; rand = y === gy + 4 || (kil && (y === gy - d + k || k === d));
    }
    if (inne && tom(x, y) && (!rand || bayer(x, y) < 0.5)) P.px(x, y, c, 0.34);
  }
}

// ---------------------------------------------------------------- bilderna
const HUSBILD = new Map();
function bild(id, natt) {
  const key = `${id}|${natt ? 1 : 0}`;
  if (HUSBILD.has(key)) return HUSBILD.get(key);
  const H = HUS[id], W = H.w + MX + MR, HH = H.h + TOPM + BOT;
  const P = new Pix(W, HH), gy = HH - BOT, M = { ljus: [], sken: [] };
  const K = { P, H, natt: !!natt, M, gy, w: H.w, x0: MX, x1: MX + H.w - 1, L: (x) => MX + x, dx: H.door ? H.door.x0 - H.x + MX : 0, dw: H.door ? H.door.x1 - H.door.x0 : 0, sk: null };
  MALA[id](K);
  kontur(P);
  if (K.sk) markskugga(P, K);
  const b = { cv: P.flush(), M, sken: null };
  HUSBILD.set(key, b);
  return b;
}
// Trädgården bakom bostaden (js/scenes/tradgard.js) målar fasaden med samma pennor (fönster, stuprör, takfot, sockel).
export const HUSPENNOR = { fonster, stupror, takfot, natursten, skugga, liggpanel, lockpanel, vagglykta, kontur, GLD };
export function husBild(id, natt) { return bild(id, natt).cv; }
// husbildens övre vänstra hörn i världen (foten – bildens markrad – står på H.base)
export const husPos = (id) => { const H = HUS[id]; return { x: H.x - MX, y: H.base - (H.h + TOPM) }; };
// bara det som lyser (tända rutor och lyktglas), utklippt ur nattbilden – läggs över mörkret av husNatt
function skenBild(id) {
  const b = bild(id, true);
  if (!b.sken) {
    const cv = document.createElement('canvas'); cv.width = b.cv.width; cv.height = b.cv.height;
    const c = cv.getContext('2d');
    for (const [x, y, w, h] of b.M.ljus) c.drawImage(b.cv, x, y, w, h, x, y, w, h);
    b.sken = cv;
  }
  return b;
}

// kvällen och natten: tända fönster i boningshuset och lyktorna vid dörrarna (efter mörkret, skärmrymd)
export function husNatt(ctx, cx, cy, VW) {
  for (const id of ['gard', 'lada', 'stall']) {
    const p = husPos(id), b = skenBild(id), X = p.x - cx, Y = p.y - cy;
    if (X > VW + 20 || X + b.cv.width < -20) continue;
    for (const [sx, sy, r] of b.M.sken) {
      const gx = Math.round(X + sx), gy = Math.round(Y + sy), R = Math.round(r);
      ctx.fillStyle = 'rgba(255,206,110,0.10)'; ctx.fillRect(gx - R, gy - R + 2, R * 2, R * 2 - 4); ctx.fillRect(gx - R + 2, gy - R, R * 2 - 4, R * 2);
      ctx.fillStyle = 'rgba(255,214,130,0.12)'; ctx.fillRect(gx - R + 3, gy - R + 3, R * 2 - 6, R * 2 - 6);
    }
    ctx.drawImage(b.sken, X, Y);
  }
}
