// 🛥️ HUSBÅTENS TAKTERRASS – däcket ovanpå stugan (js/scenes/tradgard.js ritar bäddarna, bänken, figuren och kvällen;
// det här är bakgrunden och det levande). Utsikten är hamnbassängen: skären med röda stugor, piren med fyren till höger,
// Solö-färjan som går förbi, segelbåtar och måsar. Närmast nedgången till hyttorna med röd dörr, vitt räcke, kaminröret,
// soffan och parasollet, flaggan i masten och ljusslingan.
//
// Målas i två lager: utsikten (P) och däcket (Q, genomskinligt där utsikten syns). Mellan dem ritas det som rör sig.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { GLD, liggpanel, livboj, vagglykta } from '../hamnen/pennor.js';
import { farjaBild } from '../solon/karta.js';

const { tone, fyll } = PENNOR;
const { VIT, ZINK, JARN, MASS, BLAD } = FARGER;
const FW = 384, FH = 216, G = 82, HZ = 34, RE = 60;        // däckets bakkant, horisonten, räckets överkant
const HUT = { x0: 8, x1: 91, y0: 14 };                     // nedgången (dörren x 36–64 som i de andra trädgårdarna)
const HIM = [0x4f9adc, 0x6cb0e6, 0x8ec6ee, 0xb6dcf4, 0xdceff6], HAV = [0x1c4a78, 0x245c8e, 0x2f70a6, 0x458ec2, 0x8cc6e2];
const TEAK = [0x4e2e1c, 0x86552f, 0xa8713f, 0xbf8750, 0xd8a86c], T = [0x3a2616, 0x5a3c24, 0x7a5432, 0x9a6e44, 0xb88a58, 0xd4a874];
const MINT = [0x1c4a48, 0x2c6c66, 0x429088, 0x62b0a4, 0x94d2c4], ROD = [0x5a1820, 0x8a2430, 0xb83a40, 0xd85a54, 0xf08a78];
const MAST = { x: 372, y0: 6 }, ROR = { x: 112, y0: 38 }, FYR = { x: 334, y: HZ + 4 };
export const BATDACK_HINDER = [[106, G, 122, G + 8], [148, G, 214, G + 14], [262, G, 312, G + 16], [366, G, 380, G + 6]];
const LYS = [0xffd23f, 0xff7a8a, 0x7ad0f0, 0x9af08a];
const slingY = (x) => { const u = (x - HUT.x1) / (MAST.x - HUT.x1); return Math.round(16 - u * 6 + Math.sin(u * Math.PI) * 13); };
const lampor = () => { const ut = []; for (let x = HUT.x1 + 8, k = 0; x < MAST.x - 3; x += 14, k++) ut.push([x, slingY(x) + 1, LYS[k % 4]]); return ut; };

let FRAM = null, LJUS = [];
export const batdackFram = () => FRAM;

function moln(P, cx, by, puffar) {
  for (let y = by - 12; y <= by; y++) for (let x = cx - 24; x <= cx + 34; x++) {
    let kant = 9; for (const [dx, dy, r] of puffar) kant = Math.min(kant, ((x - cx - dx) ** 2 + ((y - by - dy) * 1.5) ** 2) / (r * r));
    if (kant <= 1) P.px(x, y, tone([0xb4cfe2, 0xd2e4ee, 0xecf4f8, 0xffffff], y === by ? 0.05 : 0.95 - (y - by + 12) / 12 * 0.6 - (x - cx) / 60, x, y));
  }
}
// ett skär: låg granit med ljus ovansida, några tallar och en röd stuga
function skar(P, cx, bas, half, hog, s, stuga) {
  for (let i = -half; i <= half; i++) {
    const h = Math.max(1, Math.round((1 - (i / half) ** 2) * hog + (hash(i >> 1, 1, s) - 0.5) * 1.6));
    for (let j = 0; j < h; j++) P.px(cx + i, bas - j, j === h - 1 ? 0xb4b0a4 : j === 0 ? 0x5a5a5e : i < 0 ? 0x96948c : 0x78786f);
    if (hash(i, 2, s) > 0.55 && h > 2) P.px(cx + i, bas - h, 0x5a8a4a);
  }
  for (let k = 0; k < Math.floor(half / 5); k++) {   // tallarna
    const x = cx - half + 5 + Math.round(hash(k, 3, s) * (half * 2 - 10)), b = bas - Math.max(1, Math.round((1 - ((x - cx) / half) ** 2) * hog)), h = 6 + Math.round(hash(k, 4, s) * 5);
    if (stuga != null && Math.abs(x - cx - stuga) < 9) continue;
    P.vl(x, b - 3, 4, 0x5a3c24);
    for (let j = 0; j < h; j++) { const w = Math.round((h - j) * 0.36); for (let i = -w; i <= w; i++) P.px(x + i, b - 3 - j, i < 0 ? 0x4a7e4c : j % 3 === 0 ? 0x24502e : 0x336640); }
  }
  if (stuga != null) {
    const x = cx + stuga, b = bas - hog + 1;
    fyll(P, x - 6, b - 6, x + 6, b, (X, Y) => (X === x - 6 || X === x + 6 ? 0xf6f2ea : Y === b - 6 ? 0x8e2c22 : 0xc4442e));
    for (let j = 0; j < 5; j++) P.hl(x - 8 + j, b - 7 - j, 17 - j * 2, j === 4 ? 0x7a7e86 : j === 0 ? 0x34383e : 0x4c5058);
    P.rect(x + 3, b - 13, 2, 3, 0x9a4a34);
    for (const wx of [x - 4, x + 2]) { P.rect(wx, b - 4, 3, 3, 0xf6f2ea); P.px(wx + 1, b - 3, 0x3a5274); LJUS.push([wx, b - 4, 3, 3, 0xffd27a]); }
  }
}
const staket = (P, a, b) => {
  for (let x = a; x <= b; x += 34) { fyll(P, x, RE - 2, x + 3, G + 1, (X, Y) => (Y === RE - 2 ? VIT[4] : X === x ? VIT[4] : X === x + 3 ? VIT[0] : VIT[X === x + 1 ? 3 : 2])); P.hl(x - 1, RE - 3, 6, VIT[4]); P.hl(x - 1, RE - 2, 6, VIT[1]); P.rect(x + 1, RE - 5, 2, 2, MASS[3]); P.px(x + 1, RE - 5, MASS[4]); }
  P.hl(a, RE, b - a + 4, VIT[4]); P.hl(a, RE + 1, b - a + 4, VIT[3]); P.hl(a, RE + 2, b - a + 4, VIT[1]);
  for (const y of [RE + 8, RE + 14]) for (let x = a; x < b; x++) { if ((x - a) % 34 < 4) continue; const u = ((x - a) % 34 - 4) / 30, yy = y + Math.round(Math.sin(u * Math.PI) * 2); P.px(x, yy, x % 4 ? 0xe8dcb8 : 0xb09a68); P.px(x, yy + 1, 0x8a744a, 0.8); }   // tampar mellan stolparna
};

// utsikten i P, däcket i ett eget lager
export function paintBatdack(P) {
  LJUS = [];
  for (let y = 0; y < HZ; y++) for (let x = 0; x < FW; x++) P.px(x, y, tone(HIM, 0.05 + y / HZ * 0.95, x, y));
  moln(P, 128, 15, [[0, 0, 7], [9, -3, 8], [19, 0, 6], [-8, 1, 5]]); moln(P, 236, 9, [[0, 0, 5], [7, -2, 5], [14, 0, 4]]); moln(P, 300, 20, [[0, 0, 6], [9, -2, 7], [18, 0, 5], [-7, 1, 4]]);
  for (let x = 0; x < FW; x++) {   // skogen långt bort i dis
    const h = 3 + Math.round(1.6 * Math.sin(x / 17) + 1.2 * Math.sin(x / 6.3 + 1) + hash(x, 1, 651) * 1.2);
    for (let j = 0; j < h; j++) P.px(x, HZ - 1 - j, j === h - 1 ? 0x9cbcc2 : 0x7ea4ac);
  }
  // havet: band från ljust vid horisonten till djupt, korta vågstreck i rader som glesnar framåt
  for (let y = HZ; y < G; y++) for (let x = 0; x < FW; x++) {
    const d = y - HZ; let c = d === 0 ? HAV[4] : tone(HAV, 0.72 - d / 48 * 0.7, x, y);
    const per = 13 + d, k = (((x + (d * 29) % 41) % per) + per) % per;
    if (d > 1 && d % 3 === 1 && k < 3 + (d >> 3)) c = HAV[d < 12 ? 4 : d < 28 ? 3 : 2];
    P.px(x, y, c);
  }
  skar(P, 150, HZ + 3, 26, 5, 661, 4); skar(P, 232, HZ + 1, 16, 3, 662, null); skar(P, 268, HZ + 6, 13, 4, 663, null);
  // piren med fyren
  for (let x = 306; x < FW; x++) { P.px(x, FYR.y, 0xc8c2b4); P.px(x, FYR.y + 1, x % 9 === 0 ? 0x6a6862 : 0x9a968a); P.px(x, FYR.y + 2, x % 9 === 0 ? 0x5a5852 : 0x7a766c); P.px(x, FYR.y + 3, 0x153a60); }
  fyll(P, FYR.x - 7, FYR.y - 3, FYR.x + 7, FYR.y - 1, (X, Y) => (Y === FYR.y - 3 ? 0xd8d4c8 : X < FYR.x ? 0xb0aca0 : 0x8a867c));
  for (let j = 0; j < 24; j++) { const h = j < 8 ? 4 : j < 17 ? 3 : 2, band = (j >= 5 && j < 10) || (j >= 15 && j < 20); for (let i = -h; i <= h; i++) P.px(FYR.x + i, FYR.y - 4 - j, tone(band ? ROD : [0xa8acb2, 0xd0d2d0, 0xf0f0ea, 0xffffff], 0.8 - (i + h) / (2 * h) * 0.7, X0(i), j)); }
  P.hl(FYR.x - 4, FYR.y - 28, 9, 0x2c3036); P.hl(FYR.x - 4, FYR.y - 30, 9, 0x5a626c);
  fyll(P, FYR.x - 2, FYR.y - 33, FYR.x + 2, FYR.y - 29, (X) => (X === FYR.x ? 0xfff2b0 : 0xe8dca0)); P.vl(FYR.x - 2, FYR.y - 33, 5, 0x2c3036); P.vl(FYR.x + 2, FYR.y - 33, 5, 0x2c3036);
  for (let j = 0; j < 3; j++) P.hl(FYR.x - 3 + j, FYR.y - 34 - j, 7 - j * 2, ROD[j === 0 ? 1 : 3]);

  // --- däcket ---
  const Q = new Pix(FW, FH);
  // golvet: teakplank med svart drev, vit skarndäcksplanka längs räcket
  for (let y = G; y < FH; y++) {
    const r = Math.floor((y - G - 3) / 6), ly = (y - G - 3) - r * 6, off = Math.floor(hash(r, 1, 671) * 110);
    for (let x = 0; x < FW; x++) {
      if (y < G + 3) { Q.px(x, y, VIT[y === G ? 4 : y === G + 1 ? 3 : 1]); continue; }
      const seg = Math.floor((x + off) / 110), sx = (x + off) % 110, mork = hash(seg, r, 672) > 0.64, b = mork ? 2 : 3;
      let c = TEAK[b];
      if (ly === 5) c = 0x3a241a; else if (sx === 0) c = TEAK[0]; else if (ly === 0) c = TEAK[b + 1]; else if (ly === 4) c = TEAK[b - 1];
      else if ((sx === 3 || sx === 107) && ly === 2) c = TEAK[0];   // pluggarna
      else if (ly === 2 && hash(seg, r, 673) > 0.5 && sx > 20 + hash(seg, r, 674) * 30 && sx < 50 + hash(seg, r, 675) * 40) c = TEAK[b - 1];
      Q.px(x, y, c);
    }
  }
  staket(Q, HUT.x1 + 3, FW - 6);
  // masten
  fyll(Q, MAST.x, MAST.y0, MAST.x + 3, G + 4, (X) => (X === MAST.x ? T[5] : X === MAST.x + 1 ? T[4] : X === MAST.x + 2 ? T[3] : T[1])); Q.rect(MAST.x - 1, MAST.y0 - 3, 6, 3, MASS[3]); Q.hl(MAST.x - 1, MAST.y0 - 3, 6, MASS[4]); Q.hl(MAST.x - 1, MAST.y0 - 1, 6, MASS[1]);
  Q.rect(MAST.x - 3, G + 2, 10, 4, JARN[2]); Q.hl(MAST.x - 3, G + 2, 10, JARN[4]);
  // kaminröret med hatt och mässingskrage
  fyll(Q, ROR.x - 4, ROR.y0, ROR.x + 4, G + 5, (X) => tone(JARN, 0.85 - (X - ROR.x + 4) / 8 * 0.7, X, 0)); Q.hl(ROR.x - 4, ROR.y0 + 20, 9, MASS[3]); Q.hl(ROR.x - 4, ROR.y0 + 21, 9, MASS[1]);
  Q.rect(ROR.x - 7, ROR.y0 - 5, 15, 3, JARN[2]); Q.hl(ROR.x - 7, ROR.y0 - 5, 15, JARN[4]); Q.hl(ROR.x - 6, ROR.y0 - 6, 13, JARN[3]); Q.vl(ROR.x - 3, ROR.y0 - 2, 2, JARN[1]); Q.vl(ROR.x + 3, ROR.y0 - 2, 2, JARN[1]);
  Q.rect(ROR.x - 7, G + 4, 15, 4, ZINK[2]); Q.hl(ROR.x - 7, G + 4, 15, ZINK[4]); Q.hl(ROR.x - 7, G + 7, 15, ZINK[0]);
  skuggaPa(Q, ROR.x - 8, ROR.x + 10, G + 8);

  // soffan: låg teaksoffa med randiga dynor
  { const a = 150, b = 212, y = G + 12;
    fyll(Q, a, y - 24, b, y - 13, (X, Y) => (Y === y - 24 ? 0xffffff : X === a || X === b ? 0xb8ac94 : (X - a) % 21 === 20 ? 0xb8ac94 : ((X - a) % 21) % 6 < 2 ? (Y > y - 16 ? 0x24508e : 0x3a78c0) : Y > y - 16 ? 0xd8ccb4 : 0xf8f0de));
    fyll(Q, a - 1, y - 13, b + 1, y - 7, (X, Y) => (Y === y - 13 ? 0xffffff : Y === y - 7 ? 0xb0a48c : (X - a) % 21 === 20 ? 0xb8ac94 : Y > y - 10 ? 0xdcd0b8 : 0xf4ecd8));
    fyll(Q, a - 2, y - 6, b + 2, y - 3, (X, Y) => T[Y === y - 6 ? 5 : Y === y - 3 ? 1 : 3]);
    for (const x of [a - 4, b + 2]) { fyll(Q, x, y - 19, x + 2, y, (X) => T[X === x ? 5 : X === x + 1 ? 3 : 1]); Q.hl(x - 1, y - 20, 5, T[5]); Q.hl(x - 1, y - 19, 5, T[2]); }
    fyll(Q, a + 4, y - 21, a + 14, y - 12, (X, Y) => ((X === a + 4 || X === a + 14) && (Y === y - 21 || Y === y - 12) ? null : tone(ROD, 0.75 - (X - a - 4) * 0.04 - (Y - y + 21) * 0.03, X, Y)));   // kudden
    skuggaPa(Q, a - 5, b + 6, y + 1); }
  // parasollet med bordet, två pallar, karaffen och skålen
  { const cx = 287, y = G + 14;
    fyll(Q, cx - 1, 36, cx + 1, y - 3, (X) => T[X === cx - 1 ? 5 : X === cx ? 4 : 2]);
    Q.rect(cx - 7, y - 3, 15, 3, ZINK[2]); Q.hl(cx - 7, y - 3, 15, ZINK[4]); Q.hl(cx - 7, y - 1, 15, ZINK[0]);
    fyll(Q, cx - 14, y - 15, cx + 14, y - 12, (X, Y) => (Y === y - 15 ? T[5] : Y === y - 12 ? T[1] : T[4])); Q.vl(cx - 11, y - 11, 10, T[4]); Q.vl(cx - 10, y - 11, 10, T[1]); Q.vl(cx + 10, y - 11, 10, T[4]); Q.vl(cx + 11, y - 11, 10, T[1]);
    Q.rect(cx - 9, y - 22, 5, 7, 0xf4a848); Q.vl(cx - 9, y - 22, 7, 0xffd88a); Q.vl(cx - 5, y - 21, 6, 0xc87a28); Q.hl(cx - 9, y - 23, 5, 0xd8eef8); Q.px(cx - 4, y - 20, 0xd8eef8); Q.px(cx - 3, y - 19, 0xd8eef8);
    Q.rect(cx + 4, y - 17, 7, 2, 0xf6f2ea); Q.hl(cx + 5, y - 15, 5, 0xb8b2a4); for (const [i, c] of [[4, 0xe0382c], [6, 0xf0c030], [8, 0x6ab84a], [9, 0xe0382c]]) { Q.px(cx + i, y - 18, c); Q.px(cx + i, y - 19, mix(c, 0xffffff, 0.35)); }
    for (const px of [cx - 23, cx + 17]) { fyll(Q, px, y - 8, px + 7, y - 6, (X, Y) => (Y === y - 8 ? 0xf08a78 : Y === y - 6 ? 0x8a2430 : 0xd85a54)); Q.vl(px, y - 5, 6, T[4]); Q.vl(px + 1, y - 5, 6, T[1]); Q.vl(px + 6, y - 5, 6, T[4]); Q.vl(px + 7, y - 5, 6, T[1]); }
    skuggaPa(Q, cx - 26, cx + 28, y + 1);
    for (let j = 0; j < 14; j++) { const h = 3 + Math.round(j * 1.95); for (let i = -h; i <= h; i++) { const u = (i + h) / (2 * h + 1), f = Math.floor(u * 6), l = 0.85 - u * 0.6 + (j < 2 ? 0.1 : 0); Q.px(cx + i, 24 + j, f % 2 ? tone([0xcab49a, 0xe8d8c0, 0xf8efe0, 0xffffff], l, cx + i, j) : tone(ROD, l, cx + i, j)); } }
    for (let i = -29; i <= 29; i++) { const u = (i + 29) / 59, f = Math.floor(u * 6); if ((i + 29) % 6 !== 5) { Q.px(cx + i, 38, f % 2 ? 0xe0d0b8 : ROD[u < 0.5 ? 2 : 1]); if ((i + 29) % 6 > 0 && (i + 29) % 6 < 4) Q.px(cx + i, 39, f % 2 ? 0xc8b498 : ROD[1]); } }
    Q.rect(cx - 1, 21, 3, 3, MASS[3]); Q.px(cx - 1, 21, MASS[4]);
  }
  // lavendel i zinkhinkar vid masten
  for (const x of [338, 352]) { fyll(Q, x, G + 1, x + 9, G + 8, (X, Y) => (Y > G + 6 && (X === x || X === x + 9) ? null : tone(ZINK, 0.85 - (X - x) / 9 * 0.65 + (Y === G + 1 ? 0.2 : 0), X, Y))); for (let i = 0; i < 9; i++) { const h = 6 + Math.round(hash(i, x, 681) * 6); for (let j = 0; j < h; j++) Q.px(x + i, G - j, j > h - 5 ? (j % 2 ? 0xa484e0 : 0x7a5abe) : BLAD[2 + (i & 1)]); } skuggaPa(Q, x - 1, x + 11, G + 9); }

  hutten(Q);
  // ljusslingan
  for (let x = HUT.x1 - 2; x <= MAST.x; x++) Q.px(x, slingY(x), 0x3e3640);
  for (const [x, y, c] of lampor()) { Q.px(x, y, JARN[1]); Q.rect(x, y + 1, 2, 3, mix(c, 0xffffff, 0.15)); Q.px(x, y + 1, mix(c, 0xffffff, 0.7)); }
  // tampen i en rulle på däck
  for (let a = 0; a < 90; a++) for (const [rx, ry, c] of [[10, 5, 0xd8c89c], [7, 3.4, 0xc4b080], [4, 2, 0xe8dcb4]]) { const an = a / 90 * Math.PI * 2, x = Math.round(100 + Math.cos(an) * rx), y = Math.round(198 + Math.sin(an) * ry); Q.px(x, y + 1, 0x7a6234); Q.px(x, y, a % 6 === 0 ? 0x9a8250 : c); }
  FRAM = Q.flush();
}
const X0 = (i) => i + FYR.x;
const skuggaPa = (Q, a, b, y) => { for (let x = a; x <= b; x++) { Q.darken(x, y, 1, 1, 0.66); if (x > a + 1 && x < b - 1) Q.darken(x, y + 1, 1, 1, 0.8); } };

// nedgången: mintgrön båtpanel, vita hörn, rundat tak, röd dörr med ventil, livboj och lykta
function hutten(Q) {
  const { x0, x1, y0 } = HUT;
  liggpanel(Q, x0, y0, x1, G - 1, MINT, 5);
  for (const [a, b] of [[x0, x0 + 4], [x1 - 4, x1]]) fyll(Q, a, y0, b, G - 1, (X) => VIT[X === a ? 4 : X === b ? 0 : X === b - 1 ? 2 : 3]);
  Q.hl(x0, G - 3, x1 - x0 + 1, T[4]); Q.hl(x0, G - 2, x1 - x0 + 1, T[2]); Q.hl(x0, G - 1, x1 - x0 + 1, T[0]);
  // taket: svagt välvt, vitt med mässingslist
  for (let x = x0 - 5; x <= x1 + 5; x++) { const u = (x - x0 + 5) / (x1 - x0 + 10), top = Math.round(y0 - 3 - Math.sin(u * Math.PI) * 5); for (let y = top; y <= y0 + 2; y++) Q.px(x, y, y === top ? VIT[4] : y === y0 + 2 ? VIT[0] : y === y0 + 1 ? MASS[2] : y === y0 ? MASS[3] : tone(VIT, 0.8 - u * 0.3, x, y)); }
  for (let i = 0; i < 4; i++) Q.darken(x0, y0 + 3 + i, x1 - x0 + 1, 1, 0.58 + i * 0.1);
  for (let y = y0 + 3; y < G; y++) { Q.px(x1 + 1, y, 0x0a1a2a, 0.35); }
  // dörren
  const a = 36, b = 63, t = 27;
  fyll(Q, a - 4, t - 4, b + 4, G - 1, (X, Y) => (X === a - 4 || Y === t - 4 ? VIT[4] : X === b + 4 ? VIT[0] : X === a - 1 || Y === t - 1 || X === b + 1 ? VIT[1] : VIT[3]));
  fyll(Q, a, t, b, G - 1, (X, Y) => { const k = (X - a) % 7; return tone(ROD, 0.6 + (X === a || Y === t ? 0.25 : 0) - (X === b ? 0.35 : 0) + (k === 0 ? 0.14 : 0) - (k === 6 ? 0.24 : 0), X, Y); });
  const cx = 49.5, cy = 43;
  for (let y = 32; y < 54; y++) for (let x = 38; x < 62; x++) { const dx = x + 0.5 - cx - 0.5, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), l = -(dx + dy) / (d * 1.414 + 0.01); if (d < 7) Q.px(x, y, tone(GLD, 0.85 - (dy + 7) / 14 * 0.6 + (dx - dy > 1 && dx - dy < 3.4 ? 0.25 : 0), x, y)); else if (d < 8) Q.px(x, y, l > 0 ? MASS[1] : MASS[3]); else if (d < 10) Q.px(x, y, l > 0.4 ? MASS[4] : l > -0.4 ? MASS[3] : MASS[1]); }
  Q.rect(b - 5, 58, 3, 5, MASS[2]); Q.vl(b - 5, 58, 5, MASS[4]); Q.hl(b - 8, 60, 4, MASS[3]);
  Q.rect(a + 2, G - 9, b - a - 3, 6, MASS[2]); Q.hl(a + 2, G - 9, b - a - 3, MASS[4]); Q.hl(a + 2, G - 4, b - a - 3, MASS[1]);
  Q.rect(a - 4, G - 1, b - a + 9, 3, T[4]); Q.hl(a - 4, G - 1, b - a + 9, T[5]); Q.hl(a - 4, G + 1, b - a + 9, T[1]);
  livboj(Q, 21, 44);
  vagglykta(Q, 74, 48, false);
  // dörrmattan
  for (let y = G + 5; y < G + 12; y++) for (let x = a - 3; x <= b + 3; x++) Q.px(x, y, y === G + 5 ? 0x5a88b8 : y === G + 11 ? 0x1c3658 : x < a || x > b ? 0xf0e8d4 : (x + y) % 4 === 0 ? 0x4470a4 : 0x2f5a8e);
  skuggaPa(Q, a - 3, b + 4, G + 12);
}

const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const farja = (t) => FW + 20 - ((t * 5 + 190) % (FW + 160));
// det som rör sig bakom räcket: vågorna, segelbåten, Solö-färjan och måsarna
export function batdackLiv(ctx, t) {
  const sx = Math.round(((t * 2.6 + 120) % (FW + 40)) - 20), sy = HZ + 5;
  for (let j = 0; j < 14; j++) { R(ctx, j % 5 === 4 ? '#e4ddcc' : '#fffdf4', sx + 6, sy - 2 - j, Math.max(1, Math.round((14 - j) * 0.6)), 1); if (j < 11) R(ctx, '#d8d4c8', sx + 4 - Math.round((11 - j) * 0.4), sy - 2 - j, Math.max(1, Math.round((11 - j) * 0.4)), 1); }
  R(ctx, '#5a3c24', sx + 5, sy - 17, 1, 16); R(ctx, '#f6f2ea', sx - 1, sy - 1, 14, 1); R(ctx, '#2a5aa0', sx, sy, 12, 1); R(ctx, '#1c3e6e', sx + 1, sy + 1, 10, 1);
  for (let d = 5; d < G - HZ; d += 3) {
    const per = 26 + d, off = (t * (1.5 + d * 0.16) + d * 17) % per;
    for (let x = -per + off, k = 0; x < FW; x += per, k++) if (Math.sin(t * 0.8 + d + k * 2.1) > -0.1) R(ctx, d < 14 ? '#b4e0f0' : d < 30 ? '#6ab0d8' : '#4a90c0', x, HZ + d, 3 + (d >> 3), 1);
  }
  const fx = Math.round(farja(t)), fy = 60 + Math.round(Math.sin(t * 0.7) * 0.6), im = farjaBild();
  ctx.drawImage(im, fx, fy - im.height + 6);
  for (let i = 0; i < 100; i += 3) if (Math.sin(i * 0.8 + t * 4) > -0.2) R(ctx, 'rgba(232,248,252,.8)', fx + i, fy + 5 + (i % 2), 2, 1);
  for (let i = 0; i < 26; i += 4) R(ctx, `rgba(232,248,252,${(0.6 - i * 0.02).toFixed(2)})`, fx + 100 + i, fy + 4 + (i >> 2) % 3, 3, 1);
  for (let k = 0; k < 3; k++) {
    const x = HUT.x1 + 10 + ((t * (8 + k * 3) + k * 97) % 300), y = 20 + k * 7 + Math.sin(t * 0.7 + k) * 3, upp = Math.floor(t * 4 + k) % 2;
    R(ctx, '#ffffff', x, y, 3, 1); R(ctx, '#f4f1ea', x - 3, y - upp, 3, 1); R(ctx, '#f4f1ea', x + 3, y - upp, 3, 1); R(ctx, '#6a727c', x - 4, y + 1 - upp * 2, 1, 1); R(ctx, '#6a727c', x + 6, y + 1 - upp * 2, 1, 1); R(ctx, '#f0a030', x + 3, y + 1, 1, 1);
  }
}
// ovanpå däcket: flaggan och röken ur kaminröret
export function batdackFore(ctx, t) {
  for (let i = 0; i < 20; i++) { const s = Math.sin(t * 3 - i * 0.45), v = Math.round(s * Math.min(2, i * 0.16)); for (let j = 0; j < 12; j++) { const gul = (i > 5 && i < 9) || (j > 4 && j < 7); R(ctx, gul ? (s > 0.3 ? '#ffdc5a' : '#eebc2c') : (s > 0.3 ? '#3a78c8' : '#28589f'), MAST.x - 1 - i, MAST.y0 + 1 + j + v, 1, 1); } }
  for (let k = 0; k < 6; k++) { const u = (t * 0.24 + k / 6) % 1, w = 3 + Math.round(u * 5); R(ctx, `rgba(236,238,244,${(0.55 * (1 - u)).toFixed(2)})`, ROR.x - 1 + Math.sin(u * 5 + k) * 3 + u * 10, ROR.y0 - 8 - u * 30, w, 2 + Math.round(u * 2)); }
}
// kvällen (efter mörkläggningen): stugorna på skären, färjans fönster, lyktan, ljusslingan och fyren
export function batdackSken(ctx, t, dusk) {
  if (!(dusk > 0)) return;
  const D = FRAM_D(), fri = (x, y) => x >= 0 && x < FW && D[((Math.round(y) * FW + Math.round(x)) << 2) + 3] === 0;
  ctx.globalAlpha = dusk;
  for (const [x, y, w, h, c] of LJUS) if (fri(x, y)) R(ctx, '#' + c.toString(16), x, y, w, h);
  const fx = Math.round(farja(t));
  const fy = 60 + Math.round(Math.sin(t * 0.7) * 0.6) - farjaBild().height + 6;   // hyttens sex fönster
  for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = fx + 33 + k * 6 + i, y = fy + 9 + j; if (fri(x, y)) R(ctx, j > 2 ? '#ffe8b0' : '#ffd07a', x, y, 1, 1); }
  for (const [x, y, c] of lampor()) { const h = '#' + c.toString(16).padStart(6, '0'); ctx.globalAlpha = dusk * 0.22; R(ctx, h, x - 4, y - 2, 10, 9); R(ctx, h, x - 2, y - 1, 6, 7); ctx.globalAlpha = dusk; R(ctx, h, x, y + 1, 2, 3); R(ctx, '#fffbe8', x, y + 1, 1, 2); }
  ctx.globalAlpha = dusk * 0.8; for (let y = 36; y < 50; y++) { const q = Math.floor(Math.sqrt(Math.max(0, 47 - (y + 0.5 - 43) ** 2))); R(ctx, y > 45 ? '#ffe2a8' : '#ffcf7a', 50 - q, y, q * 2, 1); }   // dörrens ventil lyser inifrån
  ctx.globalAlpha = dusk; R(ctx, '#ffe8a0', 73, 40, 5, 6); R(ctx, '#ffffff', 74, 41, 2, 3); ctx.globalAlpha = dusk * 0.16; R(ctx, '#ffd890', 66, 32, 19, 24); R(ctx, '#ffd890', 62, 36, 27, 16);
  const v = (t * 0.9) % (Math.PI * 2), k = Math.max(0, Math.cos(v)); ctx.globalAlpha = dusk * (0.35 + k * 0.65); R(ctx, '#fff6c8', FYR.x - 2, FYR.y - 33, 5, 5);
  ctx.globalAlpha = dusk * k * 0.22; for (let i = 0; i < 60; i++) { const h = 1 + (i >> 4), s = Math.sin(v) > 0 ? 1 : -1; R(ctx, '#fff2b0', FYR.x + s * (4 + i), FYR.y - 31 - (h >> 1), 1, h); }
  ctx.globalAlpha = dusk * 0.4; for (let j = 0; j < 9; j++) R(ctx, '#ffe8a0', FYR.x - 2 + Math.round(Math.sin(t * 2 + j) * 1.5), FYR.y + 5 + j * 2, 4 - (j >> 2), 1);
  ctx.globalAlpha = 1;
}
let FD = null;
const FRAM_D = () => (FD ||= FRAM.getContext('2d').getImageData(0, 0, FW, FH).data);
