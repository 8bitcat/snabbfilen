// ⚓ FISKEHAMNENS PENNOR – ytorna som hamnens hus, kran och bakgrund målas med (Carl 2026-12-21: «gör om allting så
// det blir fint»). Samma hantverk som Landet (js/landet/hus.js) och Tassbacken (js/tassbacken/hus.js): tonramper
// mörk → ljus med Bayer-dither i övergångarna, ljuset uppifrån vänster, socklar i huggen granit, takfötter med
// hängränna, fönster med foder, spröjs och fönsterbleck, kontur i en mörk ton av grannfärgen och skugga under
// takfoten. Allt målas EN gång i en Pix-buffert (husen cachas i deko.js, bakgrunden i karta.js).
import { mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';

const { tone, fyll } = PENNOR;
const { VIT, STEN, ZINK, JARN, MASS, BLAD, SKIF } = FARGER;
export const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
export const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
export const GLM = [0x080c18, 0x0e1626, 0x162238, 0x22324e, 0x34486a];   // mörkt fönster
export const TEGEL = [0x4e1c14, 0x74301e, 0x96422a, 0xb45a3a, 0xcc7a56];  // magasinets röda tegel
export const FOG = [0x8a7e70, 0xa89c8c, 0xc4b8a6];                          // murbruket
export const GUL = [0x8a6418, 0xb88c2a, 0xdcb244, 0xf0cc62, 0xfae29a];    // hamnkontorets gula puts
export const PLAT = [0x2c3a4c, 0x42566c, 0x5e7690, 0x8098b0, 0xacc0d2];   // båtaffärens blå plåt
export const TJARA = [0x1c120c, 0x2c1e14, 0x3e2c1e, 0x54402c, 0x6e5640]; // rökeriets tjärade panel
export const GRON = [0x142a22, 0x1e3e30, 0x2c5844, 0x3e765a, 0x5a9676]; // magasinets portar och fönsterbågar
export const HAMNBLA = [0x122a4c, 0x1c3e6e, 0x2a5aa0, 0x4478c4, 0x78a4e0];
export const KRANGUL = [0x6a4a10, 0x9a6e1a, 0xc8942a, 0xe6b440, 0xf8d878];
export const KAKEL = [0x8a9aa0, 0xb4c2c6, 0xd6e0e2, 0xecf2f2, 0xfafcfc];
export const ROST = [0x4a2010, 0x7a3a18, 0xa85a26, 0xc87a3c];
export { tone, fyll };

// skugga under en takfot eller list: n rader som mörknar mot listan
export const skugga = (P, x0, x1, y, n, f = 0.09) => { for (let i = 0; i < n; i++) P.darken(x0, y + i, x1 - x0 + 1, 1, 1 - (n - i) * f); };

// huggen granit: rektangulära block i förband, ljus överkant, mörk fog, lite lav
export function granit(P, x0, x1, y0, y1, s, bw = 14) {
  const rh = y1 - y0 + 1 > 6 ? Math.ceil((y1 - y0 + 1) / 2) : y1 - y0 + 1;
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const rad = Math.floor((Y - y0) / rh), ry = (Y - y0) % rh, xx = X - x0 + (rad & 1) * (bw >> 1) + 64, b = Math.floor(xx / bw), bx = xx % bw;
    if (bx === bw - 1 || (ry === rh - 1 && Y < y1)) return mul(STEN[0], 0.7);
    let v = 0.56 + (hash(b, rad, s) - 0.5) * 0.3 + (ry === 0 ? 0.24 : 0) + (bx === 0 ? 0.12 : 0) - (bx === bw - 2 ? 0.14 : 0) - (X - x0) / (x1 - x0 + 1) * 0.08;
    if (hash(X, Y, s + 1) > 0.94) v -= 0.12;
    const c = tone(STEN, v, X, Y);
    return Y === y1 && hash(X >> 1, 0, s + 2) > 0.7 ? tone(BLAD, 0.3, X, Y) : c;
  });
}
// tegelmur: stenar om 6×3 i löpförband, ljusgrå fog, enstaka bränd eller ljus sten, ljuset från vänster
export function tegelmur(P, x0, y0, x1, y1, s, pal = TEGEL) {
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const rad = Math.floor((Y - y0) / 3), ry = (((Y - y0) % 3) + 3) % 3, xx = X - x0 + (rad & 1) * 3 + 60, st = Math.floor(xx / 6), sx = xx % 6;
    const u = (X - x0) / Math.max(1, x1 - x0);
    if (ry === 2 || sx === 5) return tone(FOG, 0.55 - u * 0.3 + (ry === 2 && sx === 0 ? -0.2 : 0), X, Y);
    const h = hash(st, rad, s);
    let v = 0.56 + (h - 0.5) * 0.34 - u * 0.12 + (ry === 0 ? 0.12 : 0) - (sx === 4 ? 0.1 : 0);
    if (h > 0.95) v = 0.18;                 // bränd sten
    return tone(pal, v, X, Y);
  });
}
// puts: platt med en svag ljus/mörk ton per "fält", repor och lagningar här och där; rustik = kvaderfogar
export function puts(P, x0, y0, x1, y1, pal, s, rustik = false) {
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const u = (X - x0) / Math.max(1, x1 - x0);
    let v = 0.53 - u * 0.1 + (hash(X >> 4, Y >> 3, s) - 0.5) * 0.04;
    if (rustik) { const r = (((Y - y0) % 7) + 7) % 7; if (r === 6) v -= 0.3; else if (r === 0) v += 0.14; }
    if (hash(X, Y, s + 1) > 0.992) v -= 0.16;
    return tone(pal, v, X, Y);
  });
}
// stående lockpanel (ljus vänsterkant på locket, skugga till höger), lite väderbiten nertill
export function lockpanel(P, x0, y0, x1, y1, pal, s, per = 6) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const k = (((x - x0) % per) + per) % per, bord = Math.floor((x - x0) / per), u = (y - y0) / Math.max(1, y1 - y0);
    let v = 0.62 - u * 0.1 + (hash(bord, 0, s) - 0.5) * 0.12 - (x - x0) / (x1 - x0 + 1) * 0.08;
    if (k === per - 2) v += 0.24; else if (k === per - 1) v += 0.06; else if (k === 0) v -= 0.22;
    if (k > 0 && k < per - 2 && hash(bord, y >> 2, s + 1) > 0.93) v -= 0.1;
    if (y1 - y < 4 && hash(x, y, s + 3) > 0.55) v -= 0.1;
    return tone(pal, v, x, y);
  });
}
// liggande panel (vita skeppshandeln): bräder om fyra med skuggad underkant
export function liggpanel(P, x0, y0, x1, y1, pal, s) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const r = (((y - y0) % 4) + 4) % 4, rad = Math.floor((y - y0) / 4);
    let v = 0.7 + (hash(rad, x >> 4, s) - 0.5) * 0.06 - (x - x0) / (x1 - x0 + 1) * 0.14;
    if (r === 3) v -= 0.3; else if (r === 0) v += 0.14;
    return tone(pal, v, x, y);
  });
}
// korrugerad plåt med stående vågor (ljus topp, skuggad dal) och bultrader
export function korrplat(P, x0, y0, x1, y1, pal, s, per = 4) {
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const k = (((X - x0) % per) + per) % per, u = (X - x0) / Math.max(1, x1 - x0);
    let v = 0.56 - u * 0.12 + [0.22, 0.06, -0.08, -0.22, -0.1, 0.02][Math.min(5, Math.floor(k * 6 / per))];
    if ((((Y - y0) % 34) + 34) % 34 === 33) v -= 0.14;                 // skarv mellan plåtarna
    if ((((Y - y0) % 34) + 34) % 34 === 32 && k === 0) v += 0.3;       // bultarna
    return tone(pal, v, X, Y);
  });
}
// hörnkedja: kvaderstenar omväxlande långa och korta längs husets hörn
export function hornkedja(P, x, y0, y1, vanster, pal = VIT) {
  for (let Y = y1, i = 0; Y > y0; i++) {
    const h = 5, lang = i % 2 === 0 ? 7 : 4, xa = vanster ? x : x - lang + 1, xb = vanster ? x + lang - 1 : x;
    fyll(P, xa, Math.max(y0, Y - h + 1), xb, Y, (X, YY) => {
      if (YY === Y) return mul(pal[0], 0.85);
      return tone(pal, (YY === Y - h + 1 ? 0.95 : 0.7) + (X === xa ? 0.12 : 0) - (X === xb ? 0.25 : 0), X, YY);
    });
    Y -= h;
  }
}
// profilerad list (takfot, våningsband): ljus överkant, mörk underkant, tandsnitt under
export function list(P, x0, x1, y, pal = VIT, tand = false) {
  P.hl(x0, y, x1 - x0 + 1, pal[4]); P.hl(x0, y + 1, x1 - x0 + 1, pal[3]); P.hl(x0 + 1, y + 2, x1 - x0 - 1, pal[1]);
  P.px(x1, y + 1, pal[1]);
  if (tand) for (let X = x0 + 2; X < x1 - 1; X += 3) { P.px(X, y + 3, pal[2]); P.px(X + 1, y + 3, pal[1]); }
}
// hängränna och takfotsbräda
export function takfot(P, x0, x1, y) {
  P.hl(x0 - 4, y - 2, x1 - x0 + 9, ZINK[4]); P.hl(x0 - 4, y - 1, x1 - x0 + 9, ZINK[2]); P.hl(x0 - 3, y, x1 - x0 + 7, ZINK[0]);
  P.px(x0 - 4, y - 1, ZINK[3]); P.px(x1 + 4, y - 2, ZINK[2]); P.px(x1 + 4, y - 1, ZINK[0]);
}
export function stupror(P, x, y0, y1) {
  for (let y = y0; y <= y1; y++) { P.px(x, y, ZINK[4]); P.px(x + 1, y, ZINK[2]); P.px(x + 2, y, ZINK[0]); P.darken(x + 3, y, 1, 1, 0.78); }
  P.rect(x - 1, y0 - 1, 5, 2, ZINK[2]); P.hl(x - 1, y0 - 1, 5, ZINK[4]);
  for (let y = y0 + 9; y < y1 - 4; y += 15) { P.hl(x - 1, y, 5, JARN[2]); P.px(x - 1, y, JARN[4]); }
  P.rect(x, y1 + 1, 3, 1, ZINK[2]); P.rect(x + 1, y1 + 2, 4, 1, ZINK[1]); P.px(x + 4, y1 + 1, ZINK[3]);
}
// tegeltak eller skiffertak: rader om fyra med skugga under överlappet; ins = hur mycket raden dras in per pixel
export function pannor(P, xl, xr, yb, rows, ins, pal, s, per = 6, kant = true) {
  for (let j = 0; j < rows; j++) {
    const i0 = Math.round(j * ins), Y = yb - j, c = Math.floor(j / 4), r = j % 4;
    for (let X = xl + i0; X <= xr - i0; X++) {
      const k = (((X + (c & 1) * (per >> 1)) % per) + per) % per, panna = Math.floor((X + (c & 1) * (per >> 1)) / per);
      let v = 0.52 + j / rows * 0.14 - (X - xl) / Math.max(1, xr - xl) * 0.1 + (hash(panna, c, s) - 0.5) * 0.18;
      if (k === 0) v -= 0.22; else if (k === 1 || k === 2) v += 0.12;
      if (r === 3) v -= 0.26; else if (r === 0) v += 0.1;
      if (j >= rows - 2) v = (j === rows - 1 ? 0.86 : 0.4) - ((X - xl) % 7 === 0 ? 0.3 : 0);
      let col = tone(pal, v, X, Y);
      if (j < 6 && r !== 0 && hash(X, Y, s + 2) > 0.965) col = tone(BLAD, 0.25 + hash(X, Y, 3) * 0.3, X, Y);
      P.px(X, Y, col);
    }
    if (kant) { P.px(xl + i0 - 1, Y, pal[4]); P.px(xr - i0 + 1, Y, pal[0]); }
  }
}
// falsat plåttak: ståndfalsar, skarvar och lite rost
export function plattak(P, xl, xr, yb, rows, ins, pal, s, per = 7) {
  for (let j = 0; j < rows; j++) {
    const i0 = Math.round(j * ins), Y = yb - j;
    for (let X = xl + i0; X <= xr - i0; X++) {
      const k = (((X - xl) % per) + per) % per, bana = Math.floor((X - xl) / per);
      let v = 0.42 + j / rows * 0.2 - (X - xl) / Math.max(1, xr - xl) * 0.12 + (hash(bana, 0, s) - 0.5) * 0.08;
      if (k === 0) v += 0.3; else if (k === 1) v -= 0.22;
      if (j === rows - 1) v = 0.9; else if (j === rows - 2) v = 0.3;
      if (j === 0) v += 0.14;
      let col = tone(pal, v, X, Y);
      if (hash(X >> 2, j >> 1, s + 1) > 0.95 && k > 1 && bayer(X, Y) < 0.6) col = tone(ROST, 0.3 + hash(X, Y, 5) * 0.5, X, Y);
      P.px(X, Y, col);
    }
    P.px(xl + i0 - 1, Y, pal[4]); P.px(xr - i0 + 1, Y, pal[0]);
  }
}
// skorsten i tegel med krage av sten och plåtbeslag
export function skorsten(P, x, y0, w, h) {
  tegelmur(P, x, y0, x + w - 1, y0 + h - 1, 7);
  P.vl(x, y0, h, TEGEL[4]); P.vl(x + w - 1, y0, h, TEGEL[0]);
  P.rect(x - 1, y0 - 3, w + 2, 3, STEN[2]); P.hl(x - 1, y0 - 3, w + 2, STEN[4]); P.hl(x - 1, y0 - 1, w + 2, STEN[0]); P.vl(x + w, y0 - 3, 3, STEN[1]);
  P.rect(x + 2, y0 - 5, w - 4, 2, JARN[1]); P.hl(x + 2, y0 - 5, w - 4, JARN[3]);
  P.hl(x - 1, y0 + h - 1, w + 2, ZINK[3]); P.hl(x - 1, y0 + h, w + 2, ZINK[1]);
}
// vägglykta på smidd arm
export function vagglykta(P, x, y, natt) {
  P.rect(x - 1, y - 14, 3, 4, JARN[2]); P.px(x - 1, y - 14, JARN[4]);
  P.hl(x - 2, y - 9, 7, JARN[1]); P.hl(x - 1, y - 10, 5, JARN[2]); P.px(x + 1, y - 11, JARN[4]);
  fyll(P, x - 1, y - 8, x + 3, y - 3, (X, Y) => (natt ? (X === x - 1 ? GLN[4] : Y > y - 5 ? GLN[3] : GLN[4]) : X === x - 1 ? 0xf4f6ee : Y > y - 5 ? 0xb8c2bc : 0xdce2d6));
  P.px(x + 1, y - 5, natt ? 0xffffff : 0xf0d070); P.px(x + 1, y - 4, natt ? 0xfff0c4 : 0xd0a040);
  P.vl(x - 2, y - 8, 6, JARN[3]); P.vl(x + 4, y - 8, 6, JARN[0]);
  P.hl(x - 2, y - 2, 7, JARN[1]); P.hl(x - 1, y - 1, 5, JARN[2]); P.px(x + 1, y, JARN[3]);
}
// fönster: foder (ram), glas med spegling, spröjs, fönsterbleck i zink och krönlist
// o: ram (palett), sp [kolumner, rader], tand, gardin, bleck (true = zink, annars brädan i ramfärg), krona, mork, valv (tegelvalv)
export function fonster(P, natt, x, y, w, h, o = {}) {
  const R = o.ram || VIT, tand = natt && o.tand !== false;
  P.rect(x - 1, y - 1, w + 2, h + 2, mul(R[0], 0.6));
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(R, X === x || Y === y ? 0.97 : X === x + w - 1 || Y === y + h - 1 ? 0.42 : 0.76, X, Y));
  const gx0 = x + 2, gy0 = y + 2, gx1 = x + w - 3, gy1 = y + h - 3, gw = gx1 - gx0 + 1, gh = gy1 - gy0 + 1;
  fyll(P, gx0, gy0, gx1, gy1, (X, Y) => {
    const u = (Y - gy0) / Math.max(1, gh - 1);
    if (tand) return tone(GLN, 0.9 - u * 0.4, X, Y);
    if (natt) return tone(GLM, 0.6 - u * 0.35, X, Y);
    let v = (o.mork ? 0.5 : 0.82) - u * 0.5; if ((((X * 2 - Y * 3) % 19) + 19) % 19 < 2) v += 0.26;
    return tone(GLD, v, X, Y);
  });
  if (o.gardin != null && gh > 4) {
    const G = natt && !tand ? mul(o.gardin, 0.3) : tand ? mix(o.gardin, 0xffd890, 0.3) : o.gardin;
    P.hl(gx0, gy0, gw, mul(G, 0.8)); P.hl(gx0, gy0 + 1, gw, G);
    for (let Y = gy0 + 2; Y <= gy1; Y++) { const u = (Y - gy0) / gh, b = Math.max(1, Math.round(1 + Math.abs(u - 0.55) * 2.6)); for (let i = 0; i < b; i++) { P.px(gx0 + i, Y, i === b - 1 ? mul(G, 0.74) : G); P.px(gx1 - i, Y, i === b - 1 ? mul(G, 0.74) : mix(G, 0, 0.08)); } }
  }
  const [nk, nr] = o.sp || [2, 2], S = natt ? R.map((c) => mul(c, tand ? 0.62 : 0.4)) : R;
  P.darken(gx0, gy0, gw, 1, 0.8);
  for (let k = 1; k < nk; k++) P.vl(gx0 + Math.round(gw * k / nk - 0.5), gy0, gh, S[3]);
  for (let r = 1; r < nr; r++) P.hl(gx0, gy0 + Math.round(gh * r / nr - 0.5), gw, S[3]);
  if (o.bleck !== false) { P.hl(x - 2, y + h, w + 4, ZINK[4]); P.hl(x - 2, y + h + 1, w + 4, ZINK[1]); P.darken(x - 1, y + h + 2, w + 2, 1, 0.74); }
  if (o.krona) { P.hl(x - 2, y - 3, w + 4, R[4]); P.hl(x - 2, y - 2, w + 4, R[2]); P.px(x + w + 1, y - 3, R[2]); P.darken(x - 1, y - 1, w + 2, 1, 0.85); }
  if (o.valv) { for (let X = x - 2; X <= x + w + 1; X++) { const k = X - x + 2; P.px(X, y - 3, k % 3 === 2 ? FOG[1] : tone(o.valv, 0.7 - k / (w + 4) * 0.3, X, y - 3)); P.px(X, y - 2, k % 3 === 2 ? FOG[0] : tone(o.valv, 0.45, X, y - 2)); } }
}
// dörr med speglar: ram i foderfärg, två fyllningar, handtag i mässing, ev. glasruta
export function spegeldorr(P, natt, x, y1, w, h, pal, ruta = true) {
  const y0 = y1 - h + 1;
  fyll(P, x, y0, x + w - 1, y1, (X, Y) => tone(pal, 0.6 - (X - x) / w * 0.16 + (X === x ? 0.22 : 0) - (X === x + w - 1 ? 0.26 : 0) + (Y === y0 ? 0.2 : 0), X, Y));
  const half = w >= 16, cols = half ? [[x + 2, x + (w >> 1) - 2], [x + (w >> 1) + 1, x + w - 3]] : [[x + 2, x + w - 3]];
  if (half) P.vl(x + (w >> 1) - 1, y0, h, pal[0]);
  for (const [a, b] of cols) {
    if (ruta) { fyll(P, a, y0 + 3, b, y0 + 3 + Math.min(10, (h >> 2) + 3), (X, Y) => natt ? tone(GLN, 0.85, X, Y) : tone(GLD, 0.74 - (Y - y0) * 0.03 + ((((X * 2 - Y * 3) % 17) + 17) % 17 < 2 ? 0.24 : 0), X, Y)); P.hl(a - 1, y0 + 2, b - a + 3, pal[0]); }
    const py = y0 + (ruta ? 16 : 4); if (py + 6 < y1 - 2) { P.hl(a, py, b - a + 1, pal[0]); P.vl(a, py, y1 - 3 - py, pal[0]); P.hl(a + 1, y1 - 3, b - a, pal[4]); P.vl(b, py + 1, y1 - 3 - py, pal[4]); }
  }
  P.rect(half ? x + (w >> 1) - 3 : x + w - 4, y0 + (h >> 1), 2, 3, MASS[2]); P.px(half ? x + (w >> 1) - 3 : x + w - 4, y0 + (h >> 1), MASS[4]);
}
// livboj på väggen (röd och vit, 9×9)
export function livboj(P, x, y) {
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const d = Math.hypot(i, j); if (d > 4.4 || d < 2.2) continue;
    const a = Math.atan2(j, i), seg = Math.floor(((a + Math.PI) / (Math.PI / 2)) + 0.5) % 2;
    const ljus = i + j < 0;
    P.px(x + i, y + j, seg ? (ljus ? 0xf06060 : 0xb82830) : (ljus ? 0xfafaf4 : 0xc8c4bc));
  }
  P.px(x - 1, y - 5, JARN[3]); P.px(x, y - 5, JARN[2]);
}
// ankarslut (S-formade järn på murens bjälklag)
export function ankarslut(P, x, y) { P.vl(x, y - 3, 7, JARN[1]); P.px(x + 1, y - 3, JARN[1]); P.px(x - 1, y + 3, JARN[1]); P.px(x, y - 3, JARN[3]); P.px(x + 1, y, JARN[2]); }
// en enkel tunna eller låda i en ramp: rektangel med ljus vänster/överkant och mörk höger/underkant
export function kloss(P, x, y, w, h, pal) {
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(pal, (Y === y ? 0.92 : 0.6) + (X === x ? 0.14 : 0) - (X === x + w - 1 ? 0.3 : 0) - (Y === y + h - 1 ? 0.22 : 0), X, Y));
}
export { VIT, STEN, ZINK, JARN, MASS, BLAD, SKIF };
