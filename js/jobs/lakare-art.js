// 🩺 DOKTORN – bilderna till läkarjobbet (js/jobs/jobb-lakare.js): barnläkarens undersökningsrum på Kajgatan,
// britsen, nallen, sakerna man hjälper med, plåstren och närbilderna. Allt ritas i kod med platta ytor och ramper
// på 3–5 toner, ljuset uppifrån vänster och konturer i en mörk ton av grannfärgen (samma regler som jobb-rum.js).
// Rummet är 448 brett (−32 … 416) så att telefonen fylls utan band; kärnan 0–384 är det som alltid syns.
import { Pix, SMALL, BIG, text, textW, mul, mix } from '../core/floor-pix.js';
import { fyll, markskugga, golvskugga, STAL, BOK, clamp } from './jobb-rum.js';

export const XL = -32, XR = 416, WW = XR - XL, FH = 216;
export const GOLV_Y = 126, PANEL_Y = 152;
export const BRITS = { x0: 158, x1: 238, sits: 128, fot: 146, px: 194 };   // patienten sitter på px
export const STOL = { x: 72, y: 142 };                                     // väntstolen
export const DORR = { x0: 8, x1: 38, top: 78, cx: 23 };
export const KONTUR = 0x2a2030;

// ---------- rampar (mörk → ljus) ----------
const VAGG = [0xc8b490, 0xe0cfa8, 0xf0e2c0, 0xf8eed4, 0xfff8ec];            // gräddgul målad vägg
const PANEL = [0x2c6a6a, 0x3f8886, 0x58a6a0, 0x78c0b6, 0xa2dacc];           // turkos bröstpanel
const TRA = [0x6a4426, 0x8e6038, 0xb07e4c, 0xcc9c66, 0xe6c08c];             // björk och ek
const LINO = [0x8a9c98, 0xa6b8b0, 0xbccdc2, 0xd0ddd0, 0xe2ebdc];            // linoleumgolvet
const VIT = [0x8e94a4, 0xb8bec8, 0xd8dcdf, 0xeeeee8, 0xfff8ec];             // vitlackat och papper
const KORALL = [0x8a2e34, 0xb8464a, 0xe0686a, 0xf09488, 0xf8bcaa];
export const HJARTA = [0x8a1a34, 0xc02c48, 0xe84a62, 0xf67c88, 0xffc0c0];

// ett hjärta av radlängder: h = höjd 9 (litet) eller större (ritas om, inte förstorat)
const SMAHJARTAN = [   // små hjärtan ritas för hand: 1 = kontur, 2 = skugga, 3 = bas, 4 = ljus, 5 = glans
  [3, ['.1.1.', '14321', '13321', '.121.', '..1..']],
  [4.6, ['.111.111.', '145313321', '143333321', '133333321', '.1333321.', '..13321..', '...121...', '....1....']],
  [8, ['..111.111..', '.144313331.', '14543333321', '14433333321', '13333333321', '.133333321.', '..1333321..', '...13321...', '....121....', '.....1.....']],
];
export function hjarta(P, cx, cy, r, pal = HJARTA) {
  const S = SMAHJARTAN.find((q) => r < q[0]);
  if (S) { const x0 = Math.round(cx - S[1][0].length / 2), y0 = Math.round(cy - S[1].length / 2); S[1].forEach((rad, j) => [...rad].forEach((c, i) => { if (c !== '.') P.px(x0 + i, y0 + j, pal[+c - 1]); })); return; }
  const inn = (x, y) => { const X = (x + 0.5 - cx) / r, Y = (cy - y - 0.5) / r + 0.12, a = X * X + Y * Y - 0.62; return a * a * a - X * X * Y * Y * Y * 0.9 < 0; };
  for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
    if (!inn(x, y)) { if (inn(x - 1, y) || inn(x + 1, y) || inn(x, y - 1) || inn(x, y + 1)) P.px(x, y, pal[0]); continue; }
    const u = (x + 0.5 - cx) / r + (y + 0.5 - cy) / r;
    P.px(x, y, u < -0.75 ? pal[3] : u < 0.55 ? pal[2] : pal[1]);
  }
  if (r >= 5) { const gx = Math.round(cx - r * 0.55), gy = Math.round(cy - r * 0.5); P.rect(gx, gy, Math.max(1, r >> 2), Math.max(1, r >> 3), pal[4]); P.px(gx - 1, gy + 1, pal[4]); }
}
// en rund sak med ljus uppe till vänster
function klot(P, cx, cy, rx, ry, pal) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const X = (x + 0.5 - cx) / rx, Y = (y + 0.5 - cy) / ry, t = Math.hypot(X, Y);
    if (t < 1) { const u = X * 0.7 + Y * 0.8; P.px(x, y, u < -0.45 ? pal[3] : u < 0.35 ? pal[2] : pal[1]); }
    else if (Math.hypot((x + 0.5 - cx) / (rx + 1), (y + 0.5 - cy) / (ry + 1)) < 1) P.px(x, y, pal[0]);
  }
}

// ---------- rummet ----------
export function malaRum() {
  const P = new Pix(WW, FH, XL, 0);
  // taket: ljusa plattor med två lampor
  fyll(P, XL, 0, XR - 1, 13, (x, y) => ((x - XL) % 32 === 31 || y === 6 ? 0xc8c6bc : 0xe6e2d4));
  for (const lx of [70, 268]) { P.rect(lx, 3, 50, 7, 0xb8b4a8); P.rect(lx + 1, 4, 48, 5, 0xfffbe8); P.hl(lx + 1, 8, 48, 0xf6ecc4); }
  P.hl(XL, 14, WW, VIT[4]); P.hl(XL, 15, WW, VIT[2]); P.hl(XL, 16, WW, VIT[1]);
  // väggen: breda målade ränder (period 32), skugga under taklisten
  fyll(P, XL, 17, XR - 1, 95, (x, y) => {
    const u = (x - XL) % 32;
    if (y < 19) return VAGG[1];
    return u < 16 ? (u === 0 ? VAGG[4] : VAGG[3]) : (u === 16 ? VAGG[1] : VAGG[2]);
  });
  // bröstpanelen: trälist, turkosa brädor och golvlist
  P.hl(XL, 96, WW, TRA[4]); P.hl(XL, 97, WW, TRA[3]); P.hl(XL, 98, WW, TRA[2]); P.hl(XL, 99, WW, TRA[0]);
  fyll(P, XL, 100, XR - 1, 121, (x, y) => {
    const u = (x - XL) % 16;
    if (y === 100) return PANEL[1];
    if (u === 15) return PANEL[0];
    if (u === 0) return PANEL[3];
    if (u >= 4 && u <= 10 && y >= 104 && y <= 117) return u === 4 || y === 104 ? PANEL[1] : u === 10 || y === 117 ? PANEL[3] : PANEL[2];
    return PANEL[2];
  });
  P.hl(XL, 122, WW, VIT[4]); P.rect(XL, 123, WW, 2, VIT[3]); P.hl(XL, 125, WW, VIT[0]);
  // golvet: linoleumplattor i två toner
  fyll(P, XL, GOLV_Y, XR - 1, PANEL_Y - 1, (x, y) => {
    const rad = y - GOLV_Y < 9 ? 0 : y - GOLV_Y < 20 ? 1 : 2, y0 = GOLV_Y + [0, 9, 20][rad], u = (x - XL) % 32, k = (Math.floor((x - XL) / 32) + rad) & 1;
    if (y === y0 || u === 0) return k ? LINO[4] : LINO[3];
    if (u === 31) return LINO[1];
    return k ? LINO[3] : LINO[2];
  });
  for (let i = 0; i < 3; i++) P.darken(XL, GOLV_Y + i, WW, 1, 0.76 + i * 0.08);
  malaDorr(P); malaVantplats(P); malaFonster(P); malaGiraff(P); malaSyntavla(P); malaSkap(P); malaBank(P); malaSidor(P);
  return P.flush();
}
function malaDorr(P) {
  const { x0, x1, top } = DORR, D = [0x9a5a2a, 0xc07a3c, 0xe09c54, 0xf0b878, 0xfad6a0];
  P.rect(x0 - 4, top - 4, x1 - x0 + 8, GOLV_Y - top + 4, VIT[3]); P.vl(x0 - 4, top - 4, GOLV_Y - top + 4, VIT[4]); P.hl(x0 - 4, top - 4, x1 - x0 + 8, VIT[4]); P.vl(x1 + 3, top - 3, GOLV_Y - top + 3, VIT[0]);
  fyll(P, x0, top, x1 - 1, GOLV_Y - 1, (x, y) => (y === top || x === x0 ? D[0] : x === x0 + 1 ? D[3] : x === x1 - 1 ? D[0] : y === GOLV_Y - 1 ? KONTUR : D[2]));
  // rutan med korridoren utanför
  fyll(P, x0 + 8, top + 6, x1 - 9, top + 22, (x, y) => (x === x0 + 8 || y === top + 6 ? D[0] : x === x1 - 9 || y === top + 22 ? D[3] : (x - y + 200) % 11 < 2 ? 0xd4ecec : y > top + 17 ? 0x7aa8a4 : 0xa8d0d0));
  P.rect(x0 + 4, GOLV_Y - 9, x1 - x0 - 8, 6, STAL[3]); P.hl(x0 + 4, GOLV_Y - 9, x1 - x0 - 8, STAL[4]); P.hl(x0 + 4, GOLV_Y - 4, x1 - x0 - 8, STAL[1]);
  P.rect(x1 - 7, top + 27, 2, 5, STAL[2]); P.hl(x1 - 10, top + 29, 5, STAL[4]); P.hl(x1 - 10, top + 30, 5, STAL[1]);
  // skylten ovanför: ett hjärta på en rund bricka
  klot(P, DORR.cx, top - 13, 8, 8, [PANEL[0], VIT[3], VIT[4], VIT[4]]); hjarta(P, DORR.cx, top - 13, 5);
  P.vl(x1 + 4, top - 2, GOLV_Y - top + 2, 0x000000, 0.12);
}
function malaVantplats(P) {
  // mattan med bilväg
  for (let y = 130; y <= 150; y++) for (let x = 44; x <= 122; x++) {
    const X = (x + 0.5 - 83) / 39, Y = (y + 0.5 - 140.5) / 10.5, t = Math.pow(Math.abs(X), 3) + Math.pow(Math.abs(Y), 3);
    if (t >= 1) continue;
    const kant = t > 0.86, v = Math.abs(y - (141 + Math.sin(x / 9) * 3.2));
    P.px(x, y, kant ? 0x2e7a5e : v < 2.6 ? (v < 0.6 && (x >> 2) & 1 ? 0xfff0c0 : 0x8a8e98) : v < 3.4 ? 0xe8e4d4 : 0x6cc088);
  }
  // en liten korg med leksaker till höger
  markskugga(P, 112, 134, 12, 3, 0.7);
  klot(P, 107, 122, 4, 4, [0x8a2430, 0xb83240, 0xe04c50, 0xf47c74]); klot(P, 116, 123, 4, 3.5, [0x1e4a7a, 0x2c66a8, 0x4a8cd0, 0x84b8ea]);
  P.rect(110, 117, 4, 8, 0xf0c040); P.vl(110, 117, 8, 0xf8dc7c); P.vl(113, 117, 8, 0xc08a20); P.px(111, 116, 0x8a5a18); P.px(112, 116, 0x8a5a18);
  fyll(P, 101, 125, 122, 134, (x, y) => (y === 125 ? TRA[4] : y === 134 || x === 101 || x === 122 ? TRA[0] : (x + (y >> 1) * 2) % 4 < 2 ? TRA[3] : TRA[2]));
  // tavlan ovanför stolarna: solen och molnen
  const a = 50, b = 94, t = 58, n = 86;
  P.rect(a + 1, n + 1, b - a, 1, 0x000000, 0.18); fyll(P, a, t, b, n, (x, y) => {
    if (x === a || y === t) return TRA[4]; if (x === b || y === n) return TRA[0]; if (x === a + 1 || y === t + 1) return TRA[2]; if (x === b - 1 || y === n - 1) return TRA[3];
    const kulle = 77 + Math.round(Math.sin((x - a) / 7) * 2.4); if (y > kulle) return y === kulle + 1 ? 0xa8dc80 : 0x78bc5c;
    const s = Math.hypot(x - 61.5, y - 67.5); if (s < 4) return x + y < 128 ? 0xffe890 : 0xf8cc48; if (s < 6.4 && s > 5 && (x + y) % 2) return 0xf8cc48;
    return y < 68 ? 0x8cc8ec : 0xb0dcf0;
  });
  for (const [mx, my] of [[77, 65], [86, 70]]) { P.rect(mx - 4, my, 9, 3, VIT[4]); P.rect(mx - 2, my - 2, 4, 2, VIT[4]); P.hl(mx - 4, my + 2, 9, 0xd0e0ea); }
  // elefanten på kullen
  const E = [0x5a6488, 0x8490b4, 0xa4b0d0]; P.rect(73, 73, 9, 6, E[1]); P.hl(74, 72, 7, E[2]); P.vl(74, 79, 3, E[1]); P.vl(80, 79, 3, E[1]); P.rect(81, 71, 5, 5, E[1]); P.hl(81, 71, 4, E[2]); P.rect(80, 72, 2, 3, E[0]); P.vl(86, 74, 5, E[1]); P.px(87, 79, E[1]); P.px(84, 73, KONTUR); P.px(72, 74, E[0]);
}
// väntstolen ritas för sig (patienten sitter framför ryggstödet)
export function malaStol() {
  const P = new Pix(24, 30), R = [0x8a5a10, 0xc88a20, 0xf0b83c, 0xf8d470, 0xffeca8];
  P.rect(5, 0, 14, 13, R[2]); P.hl(5, 0, 14, R[4]); P.vl(5, 1, 12, R[3]); P.vl(18, 1, 12, R[1]); P.hl(6, 12, 13, R[1]); P.box(4, -1, 16, 15, R[0]);
  hjarta(P, 12, 6, 3.4, [R[1], R[1], R[4], R[4], R[4]]);
  P.rect(3, 15, 18, 4, R[2]); P.hl(3, 15, 18, R[4]); P.hl(3, 18, 18, R[1]); P.box(2, 14, 20, 6, R[0]);
  for (const x of [4, 18]) { P.vl(x, 20, 8, STAL[3]); P.vl(x + 1, 20, 8, STAL[1]); P.hl(x - 1, 28, 4, KONTUR); }
  return P.flush();
}
function malaFonster(P) {
  const a = 104, b = 146, t = 54, n = 90;
  fyll(P, a, t, b, n, (x, y) => {
    if (x <= a + 2 || x >= b - 2 || y <= t + 2 || y >= n - 2) return x === a || y === t ? VIT[4] : x === b || y === n ? VIT[0] : x === b - 2 || y === n - 2 ? VIT[4] : x === a + 2 || y === t + 2 ? VIT[1] : VIT[3];
    if (x === (a + b) / 2 || y === t + 13) return x === (a + b) / 2 && y !== t + 13 ? VIT[3] : VIT[3];
    if (x === (a + b) / 2 + 1 || y === t + 14) return VIT[1];
    // kanalen och husen på andra sidan
    const h = x - a, tak = [76, 73, 75, 71, 74][Math.floor(h / 9) % 5];
    if (y >= 83) return (x + y * 2) % 9 < 2 ? 0xc8ecf4 : 0x6aaccc;
    if (y >= tak) { const c = [0xe08a6a, 0xf0c878, 0x9cbc9c, 0xe8a8a0, 0xc8b4d8][Math.floor(h / 9) % 5]; if (y < tak + 3) return 0x7a4a48; return h % 9 === 8 ? mul(c, 0.78) : (h % 9 === 3 || h % 9 === 6) && (y - tak) % 5 === 4 ? 0x4a5a78 : c; }
    if ((x - y + 300) % 23 < 3) return 0xe4f4fa;
    return y < 66 ? 0x94cdee : 0xb8e0f2;
  });
  P.rect(a - 3, n + 1, b - a + 7, 3, VIT[3]); P.hl(a - 3, n + 1, b - a + 7, VIT[4]); P.hl(a - 3, n + 3, b - a + 7, VIT[0]); P.hl(a - 2, n + 4, b - a + 6, 0x000000, 0.18);
  // gardinerna och krukväxten
  for (const [x0, d] of [[a - 5, 1], [b + 5, -1]]) for (let j = 0; j < 34; j++) { const w = j < 22 ? 9 : 7; for (let i = 0; i < w; i++) { const x = x0 + d * i, u = i % 4; P.px(x, t - 3 + j, j === 22 ? 0xf8d470 : u === 0 ? KORALL[3] : u === 3 ? KORALL[1] : KORALL[2]); } }
  P.hl(a - 8, t - 5, b - a + 17, TRA[3]); P.hl(a - 8, t - 4, b - a + 17, TRA[0]); P.px(a - 9, t - 5, TRA[4]); P.px(b + 9, t - 5, TRA[4]);
  P.rect(130, 85, 7, 6, KORALL[2]); P.vl(130, 85, 6, KORALL[3]); P.vl(136, 85, 6, KORALL[1]); P.hl(129, 84, 9, KORALL[3]);
  for (const [x, y, c] of [[131, 82, 1], [133, 80, 2], [135, 82, 1], [130, 80, 2], [136, 79, 2], [133, 77, 1], [131, 78, 0], [135, 76, 0]]) { const L = [0xa0d870, 0x5ca04c, 0x78bc5c][c]; P.rect(x, y, 2, 2, L); P.px(x + 1, y + 2, 0x3a7a3c); }
}
function malaGiraff(P) {
  // mätgiraffen: halsen är mätstickan
  const G = [0x8a5a18, 0xc88c2c, 0xf0bc48, 0xf8d880], x = 156;
  P.vl(x + 9, 60, 62, 0x000000, 0.12);
  fyll(P, x, 66, x + 8, 121, (X, Y) => (X === x ? G[3] : X === x + 8 ? G[1] : ((X - x) % 5 < 2 && (Y % 9) < 4) || ((X - x + 3) % 6 < 2 && ((Y + 5) % 9) < 3) ? G[1] : G[2]));
  for (let y = 68; y < 121; y += 6) P.hl(x + 5, y, 3, G[0]);
  P.rect(x - 1, 57, 10, 9, G[2]); P.rect(x + 7, 61, 6, 6, G[3]); P.hl(x - 1, 57, 10, G[3]); P.vl(x - 1, 58, 8, G[3]); P.hl(x + 7, 66, 6, G[1]);
  P.vl(x + 1, 52, 5, G[1]); P.vl(x + 5, 52, 5, G[1]); P.rect(x, 51, 3, 2, G[0]); P.rect(x + 4, 51, 3, 2, G[0]);
  P.rect(x - 4, 57, 3, 3, G[2]); P.px(x - 4, 57, G[1]); P.rect(x + 4, 60, 2, 2, KONTUR); P.px(x + 4, 60, 0xffffff); P.px(x + 11, 63, G[0]); P.hl(x + 9, 65, 3, KORALL[1]);
}
function malaSyntavla(P) {
  const a = 206, b = 234, t = 56, n = 91;
  P.hl(a + 1, n + 1, b - a + 1, 0x000000, 0.16); P.vl(b + 1, t + 1, n - t, 0x000000, 0.12);
  fyll(P, a, t, b, n, (x, y) => (x === a || y === t ? VIT[4] : x === b || y === n ? VIT[1] : VIT[4]));
  P.box(a - 1, t - 1, b - a + 3, n - t + 3, STAL[1]); P.px((a + b) >> 1, t - 2, KORALL[1]);
  const rad = (F, s, y) => text(P, F, s, a + 1 + ((b - a - textW(F, s)) >> 1), y, 0x3a3444);
  hjarta(P, 220.5, 63, 4.4); rad(BIG, 'E O', 70); rad(SMALL, 'T I V', 79); rad(SMALL, 'M A L', 85);
}
function malaSkap(P) {
  // medicinskåpet: glasdörrar, burkar i färger, en liten nyckel
  const a = 248, b = 304, t = 54, n = 92;
  P.rect(a + 2, n + 1, b - a, 2, 0x000000, 0.14);
  fyll(P, a, t, b, n, (x, y) => {
    if (x === a || y === t) return VIT[4]; if (x === b || y === n) return VIT[0];
    if (x < a + 3 || x > b - 3 || y < t + 3 || y > n - 3 || Math.abs(x - 276) < 2) return x === 277 || y === n - 1 ? VIT[1] : VIT[3];
    if (y === 72 || y === 73) return y === 72 ? VIT[4] : VIT[1];
    return y === t + 3 || y === 74 ? 0x8ab8b4 : 0xb4d8d0;
  });
  const burk = (x, y, w, h, pal, lock) => { P.rect(x, y - h, w, h, pal[2]); P.vl(x, y - h, h, pal[3]); P.vl(x + w - 1, y - h, h, pal[1]); P.rect(x, y - h - 2, w, 2, lock); P.rect(x + 1, y - h + 2, w - 2, 3, VIT[4]); P.vl(x + w, y - h, h, 0x000000, 0.14); };
  const F = { r: KORALL, g: PANEL, y: [0x8a6414, 0xc89428, 0xf0bc48, 0xf8dc88], b: [0x2c4a80, 0x3c68ac, 0x5c90d4, 0x94bcec], l: [0x5a3a80, 0x7c54a8, 0xa07cd0, 0xc8acec] };
  burk(253, 72, 5, 9, F.r, VIT[3]); burk(260, 72, 6, 7, F.b, 0x2c4a80); burk(268, 72, 5, 10, F.y, VIT[3]);
  burk(280, 72, 6, 8, F.g, VIT[3]); burk(288, 72, 5, 10, F.l, 0x5a3a80); burk(295, 72, 5, 7, F.r, KORALL[0]);
  burk(253, 89, 7, 8, F.y, 0x8a6414); burk(262, 89, 5, 10, F.g, VIT[3]); burk(268, 89, 5, 7, F.l, VIT[3]);
  P.rect(280, 82, 12, 7, VIT[4]); P.vl(291, 82, 7, VIT[1]); P.hl(280, 82, 12, VIT[3]); hjarta(P, 286, 85.5, 2.6); burk(294, 89, 5, 10, F.b, VIT[3]);
  for (const g0 of [a + 5, 281]) for (let i = 0; i < 9; i++) { P.px(g0 + i, t + 14 - i, 0xffffff, 0.45); P.px(g0 + i + 2, t + 14 - i, 0xffffff, 0.25); }
  P.px(274, 74, 0xc89428); P.px(278, 74, 0xc89428);
}
function malaBank(P) {
  // bänken med handfatet: björkluckor, stålho, kran, tvål och burken med trästickor
  const a = 282, b = 370, t = 106;
  golvskugga(P, a, b, 140, 0.68);
  fyll(P, a, t + 5, b, 139, (x, y) => {
    const u = (x - a) % 22; if (y >= 136) return y === 136 ? 0x4a3a34 : 0x5c4a40;
    if (x === a) return TRA[4]; if (x === b) return TRA[0]; if (u === 21) return TRA[0]; if (u === 0) return TRA[4];
    if (y === t + 5) return TRA[1]; if (u === 3 || y === t + 9) return TRA[2]; if (u === 18 || y === 132) return TRA[4]; return TRA[3];
  });
  for (let x = a + 16; x < b; x += 22) { P.rect(x, 116, 2, 5, STAL[1]); P.vl(x, 116, 5, STAL[4]); }
  P.rect(a - 2, t, b - a + 5, 5, VIT[3]); P.hl(a - 2, t, b - a + 5, VIT[4]); P.hl(a - 2, t + 4, b - a + 5, VIT[0]);
  P.rect(300, t, 26, 3, STAL[1]); P.hl(300, t, 26, STAL[0]); P.hl(301, t + 2, 24, STAL[3]);
  P.vl(313, 93, 13, STAL[3]); P.vl(314, 93, 13, STAL[1]); P.hl(306, 92, 9, STAL[4]); P.hl(306, 93, 7, STAL[2]); P.vl(306, 94, 3, STAL[2]); P.rect(317, 102, 3, 4, STAL[3]); P.px(318, 101, KORALL[2]);
  P.rect(331, 98, 6, 8, 0x84b8ea); P.vl(331, 98, 8, 0xb8dcf6); P.vl(336, 98, 8, 0x4a8cd0); P.vl(333, 95, 3, VIT[1]); P.hl(331, 95, 4, VIT[3]);      // tvålen
  P.rect(345, 97, 9, 9, 0xd4ecec); P.vl(345, 97, 9, 0xffffff); P.vl(353, 97, 9, 0x9cc4c4); for (const x of [347, 349, 351]) { P.vl(x, 91 + (x % 3), 9, TRA[4]); P.vl(x, 98, 7, TRA[3]); }   // trästickorna
  P.rect(359, 101, 9, 5, KORALL[2]); P.hl(359, 101, 9, KORALL[4]); P.vl(367, 101, 5, KORALL[1]); P.rect(361, 98, 5, 3, VIT[3]);                       // kompresser
  P.hl(a - 2, 139, b - a + 3, KONTUR, 0.6);
}
function malaSidor(P) {
  // vänster sida: en stor växt och tidningsstället; höger sida: kapphängaren och papperskorgen (syns i breda fönster)
  markskugga(P, -14, 142, 12, 3.4, 0.68);
  for (const [x, y, rx, ry] of [[-14, 108, 5, 12], [-22, 112, 6, 7], [-6, 112, 6, 7], [-19, 101, 5, 7], [-9, 100, 5, 8]]) klot(P, x, y, rx, ry, [0x2c5c38, 0x3e8048, 0x5ca04c, 0x8cc868]);
  P.vl(-14, 112, 16, 0x5a4028); fyll(P, -22, 126, -7, 141, (x, y) => { const w = (y - 126) >> 2; return x < -22 + w || x > -7 - w ? null : y < 129 ? VIT[4] : x < -18 ? VIT[4] : x > -11 ? VIT[1] : VIT[3]; });
  markskugga(P, 396, 142, 11, 3, 0.68);
  P.vl(396, 62, 78, TRA[3]); P.vl(397, 62, 78, TRA[1]); P.hl(389, 141, 16, TRA[1]); P.hl(389, 140, 16, TRA[3]); klot(P, 397, 61, 2, 2, TRA);
  for (const [x, d] of [[390, -1], [403, 1]]) { P.line(396, 70, x, 66, TRA[2]); P.px(x + d, 65, TRA[4]); }
  fyll(P, 385, 68, 394, 108, (x, y) => (y < 71 && (x < 388 || x > 391) ? null : x === 385 ? 0xf4dc80 : x === 394 ? 0xb88420 : y % 12 === 9 && x === 390 ? 0x8a5a18 : 0xf0bc48));      // en gul regnjacka
  P.rect(400, 70, 5, 26, 0x5c90d4); P.vl(400, 70, 26, 0x94bcec); P.vl(404, 70, 26, 0x3c68ac); for (let y = 90; y < 98; y += 2) P.hl(400, y, 5, VIT[4]);                              // halsduken
}

// ---------- britsen (ritas för sig, patienten sitter framför) ----------
export function malaBrits() {
  const w = BRITS.x1 - BRITS.x0 + 12, P = new Pix(w, 50, BRITS.x0 - 6, 102), { x0, x1, sits, fot } = BRITS;
  // ryggstödet till höger: en uppfälld dyna med papper på
  for (let i = 0; i < 18; i++) { const x = x1 - 20 + i, y = sits - 5 - Math.round(i * 1.1), papp = i > 1 && i < 14; for (let j = 0; j < 10; j++) P.px(x, y + j, j === 9 ? KORALL[0] : j < 4 ? (papp ? (j === 3 ? VIT[2] : VIT[4]) : j === 0 ? KORALL[4] : KORALL[3]) : i === 17 ? KORALL[0] : j < 7 ? KORALL[2] : KORALL[1]); }
  P.line(x1 - 12, sits + 4, x1 - 4, sits - 14, STAL[1]);
  // dynan: ovansida, papperet och framkanten
  fyll(P, x0, sits - 6, x1 - 8, sits + 5, (x, y) => { if (y <= sits) { const inn = x > x0 + 5 && x < x1 - 14; if (y === sits - 6) return inn ? VIT[2] : KORALL[4]; return inn ? (y === sits ? VIT[2] : (x + y) % 17 === 0 ? VIT[2] : VIT[4]) : KORALL[3]; } return y === sits + 1 ? KORALL[4] : y >= sits + 5 ? KORALL[0] : x === x0 ? KORALL[3] : x === x1 - 8 ? KORALL[0] : (x - x0) % 18 === 17 ? KORALL[1] : KORALL[2]; });
  for (let x = x0 + 8; x < x1 - 16; x++) { P.px(x, sits + 1, VIT[3]); if ((x >> 1) % 3) P.px(x, sits + 2, VIT[2]); }                                 // papperet hänger över kanten
  // stålramen och hjulen
  P.hl(x0 + 2, sits + 6, x1 - x0 - 12, STAL[4]); P.hl(x0 + 2, sits + 7, x1 - x0 - 12, STAL[1]);
  for (const x of [x0 + 5, x1 - 16]) { P.vl(x, sits + 8, 8, STAL[4]); P.vl(x + 1, sits + 8, 8, STAL[2]); P.vl(x + 2, sits + 8, 8, STAL[0]); P.rect(x - 1, fot - 2, 5, 3, KONTUR); P.px(x, fot - 2, STAL[2]); }
  P.hl(x0 + 8, sits + 12, x1 - x0 - 24, STAL[3]); P.hl(x0 + 8, sits + 13, x1 - x0 - 24, STAL[0]);
  return P.flush();
}
// nallen som följer med ibland (sitter på britsen)
export function malaNalle() {
  const P = new Pix(18, 20), N = [0x5a3418, 0x8a5428, 0xb87a40, 0xd8a468];
  klot(P, 9, 14, 5, 5, N); klot(P, 4.5, 3.5, 2, 2, N); klot(P, 13.5, 3.5, 2, 2, N); klot(P, 9, 6.5, 5, 4.5, N); klot(P, 4, 17, 2.4, 2, N); klot(P, 14, 17, 2.4, 2, N);
  P.rect(7, 7, 4, 3, 0xf0d0a0); P.rect(8, 7, 2, 1, KONTUR); P.px(6, 5, KONTUR); P.px(11, 5, KONTUR); P.rect(6, 11, 6, 1, KORALL[2]); P.px(8, 12, KORALL[1]); P.px(9, 12, KORALL[2]);
  return P.flush();
}

// ---------- panelen: doktorns brickbord (y 152–216) ----------
export function malaPanel() {
  const P = new Pix(WW, FH - PANEL_Y, XL, PANEL_Y);
  P.hl(XL, PANEL_Y, WW, TRA[4]); P.hl(XL, PANEL_Y + 1, WW, TRA[3]); P.hl(XL, PANEL_Y + 2, WW, TRA[1]); P.hl(XL, PANEL_Y + 3, WW, KONTUR);
  fyll(P, XL, PANEL_Y + 4, XR - 1, FH - 1, (x, y) => (y === PANEL_Y + 4 ? 0x1e4648 : 0x28585a));
  return P.flush();
}
// ett kort att trycka på (56 × 45) – markerat = grön kant
export function malaKort(w = 56, h = 45, l = 0) {
  const P = new Pix(w, h), ram = l === 1 ? [0x1e6a34, 0x5ad070] : l === 2 ? [0x8a1a34, 0xf67c88] : [0x1a3436, 0xa2dacc];
  P.rect(1, 0, w - 2, h, ram[0]); P.rect(0, 1, w, h - 2, ram[0]); P.rect(1, 1, w - 2, h - 3, ram[1]); P.rect(2, 2, w - 4, h - 5, VAGG[3]);
  P.hl(2, 2, w - 4, VAGG[4]); P.hl(2, h - 4, w - 4, VAGG[1]); P.vl(w - 3, 3, h - 6, VAGG[2]);
  P.rect(3, h - 15, w - 6, 11, VAGG[2]); P.hl(3, h - 15, w - 6, VAGG[1]);
  return P.flush();
}

// ---------- sakerna man hjälper med (24 × 24) ----------
const SAK = {
  saft(P) {                                                          // hostsaften: brun flaska med körsbär på etiketten och en sked
    const B = [0x3a1a14, 0x6a3020, 0x96482c, 0xc4744a];
    P.rect(6, 1, 5, 4, VIT[3]); P.vl(10, 1, 4, VIT[1]); P.hl(6, 1, 5, VIT[4]); P.box(5, 0, 7, 6, VIT[0]);
    P.rect(4, 7, 9, 15, B[2]); P.vl(4, 8, 13, B[3]); P.vl(12, 7, 15, B[1]); P.hl(5, 6, 7, B[1]); P.box(3, 6, 11, 17, B[0]); P.hl(5, 6, 7, B[0]);
    P.rect(4, 11, 9, 7, VIT[4]); P.vl(12, 11, 7, VIT[2]); P.rect(6, 14, 2, 2, HJARTA[2]); P.rect(9, 14, 2, 2, HJARTA[1]); P.px(7, 13, 0x3e8048); P.px(8, 12, 0x3e8048); P.px(9, 13, 0x3e8048);
    P.line(21, 4, 18, 14, STAL[2]); P.line(22, 4, 19, 14, STAL[0]); klot(P, 18, 17.5, 2.6, 3.4, [STAL[0], HJARTA[1], HJARTA[2], HJARTA[3]]);
  },
  tablett(P) {                                                       // halstabletterna: en öppen plåtask med honungskarameller
    const G = [0x7a5010, 0xc08020, 0xf0b030, 0xf8d870], T = [0x1e4a7a, 0x2c66a8, 0x4a8cd0, 0x84b8ea];
    P.rect(3, 2, 18, 8, T[2]); P.hl(3, 2, 18, T[3]); P.vl(20, 2, 8, T[1]); P.box(2, 1, 20, 10, T[0]); klot(P, 12, 6, 2.6, 2.6, G); P.hl(5, 5, 3, VIT[4]); P.hl(16, 5, 3, VIT[4]); P.hl(5, 7, 2, VIT[4]); P.hl(17, 7, 2, VIT[4]);
    P.rect(3, 12, 18, 9, 0xe8f0f4); P.rect(3, 17, 18, 4, T[2]); P.hl(3, 20, 18, T[1]); P.box(2, 11, 20, 11, T[0]);
    klot(P, 7, 15, 2.8, 2.8, G); klot(P, 13, 14.5, 2.8, 2.8, G); klot(P, 18, 15.4, 2.2, 2.4, G); for (const x of [6, 12, 17]) P.px(x, 13, 0xfff8d8);
  },
  droppar(P) {                                                       // örondropparna: pipettflaskan och en stor droppe
    const B = [0x1e4a6a, 0x3a86b4, 0x68b4dc, 0xa8dcf4];
    P.rect(8, 0, 4, 4, KORALL[2]); P.vl(8, 0, 4, KORALL[3]); P.vl(11, 0, 4, KORALL[1]); P.rect(6, 4, 8, 3, VIT[3]); P.hl(6, 4, 8, VIT[4]); P.hl(6, 6, 8, VIT[1]);
    P.rect(5, 8, 10, 13, B[2]); P.vl(5, 8, 13, B[3]); P.vl(14, 8, 13, B[1]); P.box(4, 7, 12, 15, B[0]); P.rect(5, 12, 10, 7, VIT[4]);
    P.rect(8, 13, 4, 5, 0xf0c09a); P.px(9, 14, 0xc07a5a); P.px(10, 15, 0xc07a5a); P.px(9, 16, 0xc07a5a); P.px(12, 14, 0xf0c09a);                             // örat på etiketten
    for (const [y, w] of [[12, 1], [13, 1], [14, 3], [15, 3], [16, 5], [17, 5], [18, 5], [19, 3]]) P.hl(20 - (w >> 1), y, w, y < 15 ? B[2] : B[1]); P.px(19, 16, 0xffffff); P.px(19, 17, B[3]);
  },
  kudde(P) {                                                         // vetekudden: rutig och varm
    for (let y = 9; y <= 21; y++) for (let x = 1; x <= 22; x++) { const X = (x + 0.5 - 12) / 11, Y = (y + 0.5 - 15.5) / 6.5, t = Math.pow(Math.abs(X), 4) + Math.pow(Math.abs(Y), 4); if (t > 1) continue; const r = ((x >> 2) & 1) + ((y >> 2) & 1), l = X * 0.6 + Y; P.px(x, y, t > 0.72 ? KORALL[0] : r === 2 ? KORALL[1] : r === 1 ? (l > 0.4 ? KORALL[2] : KORALL[3]) : l > 0.5 ? VIT[2] : VIT[4]); }
    for (const x of [6, 12, 18]) { P.px(x, 7, 0xf09a50); P.px(x + 1, 6, 0xf09a50); P.px(x + 1, 5, 0xf0b060); P.px(x, 4, 0xf0b060); P.px(x, 3, 0xf4c880); P.px(x + 1, 2, 0xf4c880); }
  },
  vatten(P) {                                                        // ett stort glas vatten med is, citron och sugrör
    const V = [0x2c6c98, 0x5aaedc, 0x8cd0f0, 0xc8ecfa];
    P.line(15, 0, 12, 8, KORALL[2]); P.line(16, 0, 13, 8, KORALL[1]);
    for (let y = 4; y <= 22; y++) { const i = (y - 4) >> 3, a = 4 + i, b = 18 - i; P.hl(a, y, b - a + 1, y < 8 ? 0xe4f2f4 : V[1]); P.px(a, y, V[0]); P.px(b, y, V[0]); P.px(a + 1, y, 0xffffff); P.px(b - 1, y, y < 8 ? 0xc4dce0 : V[0]); if (y >= 8) P.hl(a + 2, y, 3, V[2]); }
    P.hl(5, 8, 13, V[3]); P.hl(6, 22, 11, V[0]); P.box(8, 10, 5, 5, V[3]); P.rect(9, 11, 3, 3, V[2]); P.box(11, 15, 4, 4, V[3]); P.line(13, 4, 12, 8, KORALL[2]);
    klot(P, 18.5, 5.5, 3.6, 3.6, [0xb88a10, 0xf0c830, 0xfae878, 0xfff8c8]); P.px(18, 5, 0xffffff); P.vl(18, 3, 5, 0xf0c830); P.hl(16, 5, 5, 0xf0c830);
  },
  nasduk(P) {                                                        // näsdukslådan
    const L = [0x4a3478, 0x7454a8, 0x9c7cd4, 0xc4acf0];
    P.rect(8, 1, 7, 9, VIT[4]); P.vl(14, 3, 7, VIT[2]); P.vl(11, 4, 6, VIT[2]); P.px(7, 3, VIT[4]); P.px(7, 4, VIT[4]); P.px(15, 2, VIT[3]); P.px(16, 1, VIT[3]); P.px(8, 0, VIT[2]);
    P.box(6, 0, 11, 10, VIT[1], 0.5);
    P.rect(3, 9, 18, 4, L[3]); P.rect(7, 10, 10, 2, L[0]); P.rect(9, 8, 5, 3, VIT[4]); P.rect(3, 13, 18, 9, L[2]); P.vl(3, 13, 9, L[3]); P.vl(20, 13, 9, L[1]); P.hl(3, 21, 18, L[1]); P.box(2, 8, 20, 15, L[0]); P.rect(9, 7, 5, 4, VIT[4]);
    for (const x of [7, 12, 17]) { P.px(x, 16, 0xffffff); P.px(x - 1, 17, 0xffffff); P.px(x + 1, 17, 0xffffff); P.px(x, 18, 0xffffff); P.px(x, 17, 0xf8d470); }
  },
};
export function malaSak(id) { const P = new Pix(24, 24); SAK[id](P); return P.flush(); }

// ---------- plåstren (34 × 14) ----------
export const PLASTER = {
  stjarna: { bas: [0x2c4a80, 0x3c68ac, 0x5c90d4, 0x94bcec], motiv: (P, x, y) => { P.px(x + 2, y, 0xfff0a0); P.hl(x, y + 1, 5, 0xf8d850); P.hl(x + 1, y + 2, 3, 0xf8d850); P.px(x + 1, y + 3, 0xf8d850); P.px(x + 3, y + 3, 0xf8d850); } },
  hjarta: { bas: [0x8a3a68, 0xc85c94, 0xf08cb8, 0xf8bcd8], motiv: (P, x, y) => { P.px(x + 1, y, HJARTA[1]); P.px(x + 3, y, HJARTA[1]); P.hl(x, y + 1, 5, HJARTA[1]); P.hl(x + 1, y + 2, 3, HJARTA[1]); P.px(x + 2, y + 3, HJARTA[1]); } },
  dino: { bas: [0x8a6414, 0xd09a30, 0xf4c858, 0xfae49c], motiv: (P, x, y) => { const D = 0x2e8048; P.rect(x + 3, y - 1, 3, 2, D); P.rect(x + 1, y + 1, 4, 2, D); P.px(x, y + 2, D); P.px(x + 1, y + 3, D); P.px(x + 4, y + 3, D); P.px(x + 5, y - 1, 0xffffff); } },
  regnbage: { bas: [0x5a6a7a, 0xb8d4e0, 0xdcf0f4, 0xffffff], motiv: null },
};
export function ritaPlaster(P, x, y, sort) {
  const S = PLASTER[sort], B = S.bas, w = 34, h = 13;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const r = 5.5, cx = clamp(i, r, w - 1 - r), t = Math.hypot(i - cx, (j - 6) * 0.95); if (t > 6.2) continue;
    let c = t > 5.3 ? B[0] : j < 3 ? B[3] : j > 9 ? B[1] : B[2];
    if (sort === 'regnbage' && t <= 5.3) c = [0xf08080, 0xf0a060, 0xf8dc70, 0x90d088, 0x80b8e8, 0xb898e0][clamp(((j - 1) / 1.9) | 0, 0, 5)];
    if (i > 10 && i < 23 && t <= 5.3) c = i === 11 || i === 22 ? B[1] : j < 3 ? 0xffffff : 0xf6ecd8;
    P.px(x + i, y + j, c);
  }
  for (const i of [3, 5, 28, 30]) { P.px(x + i, y + 6, B[0], 0.5); }
  if (S.motiv) { S.motiv(P, x + 4, y + 4); S.motiv(P, x + 14, y + 4); S.motiv(P, x + 25, y + 4); }
  else for (const [k, c] of [[0, 0xe05c5c], [1, 0xf0b040], [2, 0x5ab060], [3, 0x4a8cd0]]) for (let a = 0; a <= 12; a++) { const an = a / 12 * Math.PI; P.px(Math.round(x + 16.5 + Math.cos(an) * (5 - k)), Math.round(y + 9 - Math.sin(an) * (5 - k)), c); }
}
export function malaPlaster(sort) { const P = new Pix(36, 15); ritaPlaster(P, 1, 1, sort); return P.flush(); }

// ---------- närbilden: knäet, armen eller nallens tass (240 × 46) ----------
// sar = [x, y] mitten av skrapmärket. Skrapmärket är tre rosa streck – inget blod.
export function malaNara(sort, hud, tyg, sar, plaster = null) {
  const w = 240, h = 46, P = new Pix(w, h);
  const H = sort === 'nalle' ? [0x5a3418, 0x9a6232, 0xb87a40, 0xd8a468, 0xe8bc84] : [mix(mul(hud, 0.55), 0x5a2030, 0.3), mix(mul(hud, 0.84), 0xb05048, 0.12), hud, mix(hud, 0xfff4e0, 0.3), mix(hud, 0xfff4e0, 0.55)];
  const T = [mix(mul(tyg, 0.5), 0x1a1426, 0.2), mix(mul(tyg, 0.76), 0x2a1f3a, 0.12), tyg, mix(tyg, 0xfff4e0, 0.2)];
  fyll(P, 0, 0, w - 1, h - 1, (x, y) => ((x + y * 2) % 26 < 13 ? 0xe4eeea : 0xdce8e4));                                                                  // papperet på britsen
  const over = (x) => (sort === 'kna' ? 7 - Math.round(4.4 * Math.exp(-(((x - 130) / 34) ** 2))) + (x > 190 ? Math.round((x - 190) / 16) : 0) : sort === 'arm' ? 8 + Math.round(x / 45) - Math.round(3 * Math.exp(-(((x - 96) / 30) ** 2))) : 9 - Math.round(5 * Math.exp(-(((x - 178) / 40) ** 2))));
  const under = (x) => (sort === 'kna' ? 40 - Math.round(3 * Math.exp(-(((x - 160) / 30) ** 2))) - (x > 190 ? Math.round((x - 190) / 14) : 0) : sort === 'arm' ? 39 - Math.round(x / 40) : 38 + Math.round(4 * Math.exp(-(((x - 178) / 40) ** 2))));
  const slut = sort === 'nalle' ? 216 : w;
  for (let x = 0; x < slut; x++) {
    let a = over(x), b = under(x);
    if (sort === 'nalle' && x > 186) { const k = Math.sqrt(Math.max(0, 1 - ((x - 186) / 30) ** 2)), m = (a + b) / 2, r = (b - a) / 2 * k; a = Math.round(m - r); b = Math.round(m + r); }
    P.vl(x, b + 1, Math.min(4, h - b - 1), 0xa8bcbc);
    for (let y = a; y <= b; y++) { const t = (y - a) / Math.max(1, b - a); let c = y === a || y === b ? H[0] : t < 0.16 ? H[4] : t < 0.38 ? H[3] : t < 0.76 ? H[2] : H[1]; if (sort === 'nalle' && y !== a && y !== b && (x * 5 + y * 3) % 17 === 0) c = t < 0.5 ? H[4] : H[1]; P.px(x, y, c); }
  }
  if (sort === 'kna') { for (let i = 0; i < 26; i++) { const an = 0.5 + i / 26 * 1.9; P.px(Math.round(130 + Math.cos(an) * 25), Math.round(18 + Math.sin(an) * 12), H[1]); } }                      // knäskålen
  if (sort === 'arm') { P.line(196, 28, 214, 27, H[1]); P.line(206, 18, 214, 17, H[1]); P.px(98, 34, H[1]); P.hl(94, 35, 7, H[1]); }
  if (sort === 'nalle') { klot(P, 192, 24, 12, 10, [0xa8743c, 0xe0b47c, 0xf0d0a0, 0xfae4c0]); for (const [x, y] of [[178, 14], [184, 9], [193, 8], [202, 11]]) klot(P, x, y, 3, 2.6, [0xa8743c, 0xe0b47c, 0xf0d0a0, 0xfae4c0]); }
  // byxbenet eller tröjärmen till vänster
  if (sort !== 'nalle') { const kx = sort === 'kna' ? 62 : 40; for (let x = 0; x < kx; x++) { const a = over(x) - 4, b = under(x) + 4; for (let y = a; y <= b; y++) { const t = (y - a) / (b - a); P.px(x, y, y === a || y === b || x === kx - 1 ? T[0] : x > kx - 8 ? (x === kx - 7 ? T[0] : t < 0.3 ? T[3] : t < 0.75 ? T[2] : T[1]) : (x + y) % 23 === 0 ? T[1] : t < 0.2 ? T[3] : t < 0.72 ? T[2] : T[1]); } } }
  else { P.rect(64, over(64) - 1, 9, under(64) - over(64) + 3, KORALL[2]); P.vl(64, over(64) - 1, 32, KORALL[3]); P.vl(72, over(72) - 1, 32, KORALL[0]); }
  if (sar && !plaster) {
    const [sx, sy] = sar, R = [0xd8707a, 0xe88c8c, 0xf4aca4];
    if (sort === 'nalle') { P.line(sx - 6, sy - 3, sx + 6, sy + 3, 0x5a3418); for (let i = -2; i <= 2; i++) P.line(sx + i * 3 - 1, sy + i * 1.5 + 2, sx + i * 3 + 1, sy + i * 1.5 - 2, 0xf6ecd8); }   // en söm som gått upp
    else { for (let y = -5; y <= 5; y++) for (let x = -8; x <= 8; x++) if ((x / 8.5) ** 2 + (y / 5.5) ** 2 < 1) P.px(sx + x, sy + y, R[2], 0.75); for (const [a, b, l] of [[-5, -2, 8], [-3, 0, 9], [-4, 2, 7]]) { P.line(sx + a, sy + b, sx + a + l, sy + b - 2, R[0]); P.px(sx + a, sy + b + 1, R[1]); } }
  }
  if (sar && plaster) { P.rect(sar[0] - 15, sar[1] + 7, 31, 1, 0x000000, 0.18); ritaPlaster(P, sar[0] - 17, sar[1] - 6, plaster); }
  P.box(0, 0, w, h, 0x1a3436); P.hl(1, 1, w - 2, 0xffffff, 0.4);
  return P.flush();
}

// ---------- barnens teckningar på väggen (14 × 12 var, sparas i g.lakare) ----------
export const TECKNING_PLATS = [[316, 56], [334, 58], [352, 55], [317, 74], [335, 76], [353, 73]];
const TECKNINGAR = [
  (P) => { P.rect(4, 5, 7, 5, 0xf0bc48); for (let i = 0; i < 5; i++) P.hl(7 - i, 1 + i, i * 2 + 1, KORALL[2]); P.rect(6, 7, 2, 3, 0x5a4028); P.px(12, 2, 0xf8cc48); P.hl(1, 10, 12, 0x78bc5c); },
  (P) => { hjarta(P, 7, 5.5, 4.2); },
  (P) => { for (const [k, c] of [[0, 0xe05c5c], [1, 0xf0b040], [2, 0x5ab060], [3, 0x4a8cd0]]) for (let a = 0; a <= 16; a++) { const an = a / 16 * Math.PI; P.px(Math.round(6.5 + Math.cos(an) * (6 - k)), Math.round(9 - Math.sin(an) * (6 - k)), c); } },
  (P) => { P.rect(3, 4, 7, 4, 0x8490b4); P.rect(9, 3, 3, 3, 0x8490b4); P.vl(12, 5, 4, 0x8490b4); P.vl(4, 8, 2, 0x8490b4); P.vl(8, 8, 2, 0x8490b4); P.px(10, 4, KONTUR); },
  (P) => { P.vl(7, 5, 5, 0x3e8048); P.px(6, 7, 0x3e8048); P.px(8, 8, 0x3e8048); for (const [x, y] of [[7, 1], [5, 3], [9, 3], [7, 5], [6, 2], [8, 2], [6, 4], [8, 4]]) P.px(x, y, 0xe86a9a); P.px(7, 3, 0xf8cc48); P.px(2, 2, 0x5c90d4); P.px(11, 6, 0x5c90d4); },
  (P) => { P.rect(6, 2, 3, 3, 0xf0c09a); P.rect(5, 5, 5, 4, 0xffffff); P.box(5, 5, 5, 5, 0x94bcec); P.px(7, 6, 0xe84a62); P.vl(4, 5, 3, 0xf0c09a); P.vl(10, 5, 3, 0xf0c09a); P.hl(6, 1, 3, 0x5a4028); },
];
export function malaTeckning(k) {
  const P = new Pix(16, 14), pap = [0xfffaf0, 0xfdf2f4, 0xf2f8fc][k % 3];
  P.rect(1, 1, 15, 13, 0x000000, 0.16); P.rect(0, 0, 14, 12, pap); P.hl(0, 11, 14, mul(pap, 0.84)); P.vl(13, 0, 12, mul(pap, 0.9));
  TECKNINGAR[k % 6](P); P.rect(6, 0, 2, 1, [0xe04c50, 0x4a8cd0, 0xf0bc48][k % 3]);
  return P.flush();
}
