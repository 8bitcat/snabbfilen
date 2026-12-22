// 🏬 PIXELGALLERIAN på Betongvägen 5 (förorten, norra raden) – köpcentrumets fasad (spelarönskemål 2026-12-22).
// Kontraktet är stadens (docs/STADEN.md avsnitt 4): BUILDING_ART.kopcentrum = { paint(b, night, opts) → canvas, live, glow }.
//
// Huset: ett platt plåttak med ett välvt glastak över ljusgården, gräddvit fasad med korallröda band, husnamnet i stora
// bokstäver på en mörk skylt med rinnande glödlampor, fyra skyltfönster (kläder, skor, leksaker, arkaden) under randiga
// markiser och en hög glasentré i mitten där man ser fontänen. Platta ytor med ramp i 3–5 toner, inget brus.
//
// Bildens koordinater: bredd b.w + 16 (8 px överhäng), canvas-y = världens y (norra raden). Marken (b.base) är y 186.
import { Pix, SMALL, text, textW, eachTextPixel, BIG, mix, mul } from '../core/floor-pix.js';
import { artBox, baseOf } from './map.js';
import { $t } from '../core/i18n.js';

const WHITE = 0xffffff, SKUGGA = 0x1a1422;
const GRADD = [0x9a8468, 0xc8b492, 0xe6d6b6, 0xf6ead0, 0xfff8e8];      // putsen
const KORALL = [0x7a2420, 0xa83a30, 0xd85a48, 0xf07e66, 0xffb09a];     // banden och entrén
const STAL = [0x3a424e, 0x5a6472, 0x8a96a4, 0xbcc6d0, 0xeaf0f4];
const PLOMMON = [0x1c1026, 0x2a1838, 0x3a224c, 0x4e3064];              // skylten
const TEAL = [0x0e4a4e, 0x16686a, 0x229090, 0x4ab8b0, 0x9ae4d8];
const GULD = [0x7a5214, 0xb8842a, 0xe8b840, 0xffdc70, 0xfff2b0];
const GLAS = [0xc4e6f4, 0x8ec4e0, 0x5a98c0, 0x3a6e98];
const GLASN = [0x6a6a86, 0x3e4464, 0x2a3050, 0x1c2140];
const L = 8, TAK = 40, FT = 62, SK0 = 70, SK1 = 95, FON0 = 134, FON1 = 178, BY = 186;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rgba = (c, a) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${clamp(a, 0, 1).toFixed(3)})`;
const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');

// ---------- stora bokstäver: Scale2x (EPX) så att diagonalerna rundas – samma pixelkorn som resten ----------
function storText(s) {
  const w = textW(BIG, s), up = 4, h = BIG.h + up + 3, on = (x, y) => (x >= 0 && y >= 0 && x < w && y < h && M[y * w + x] ? 1 : 0), M = new Uint8Array(w * h);
  eachTextPixel(BIG, s, 0, up, 1, (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) M[y * w + x] = 1; });
  const ut = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = on(x, y), a = on(x, y - 1), b = on(x + 1, y), c = on(x - 1, y), d = on(x, y + 1);
    const q = [c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p, d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p];
    q.forEach((v, i) => { if (v) ut.push([x * 2 + (i & 1), (y - up) * 2 + (i >> 1)]); });
  }
  return { px: ut, w: w * 2 };
}

// ---------- taket ----------
function taket(P, W, snow, night) {
  // plåt i breda våder, ljusare mot gatan; bortre sargen, ventilation och skylightens skugga
  for (let y = TAK; y < FT; y++) for (let x = L; x < L + W; x++) {
    const i = (x - L) % 8, k = y < TAK + 2 ? 1 : y < TAK + 10 ? 2 : 3;
    P.px(x, y, i === 0 ? STAL[Math.min(4, k + 1)] : i === 1 ? STAL[k - 1] : snow ? mix(STAL[k], WHITE, 0.6) : STAL[k]);
  }
  P.hl(L, TAK - 2, W, STAL[4]); P.hl(L, TAK - 1, W, STAL[1]);
  const flakt = (x, y) => {
    P.rect(x + 18, y + 2, 2, 11, SKUGGA, 0.35);
    P.rect(x, y, 18, 5, STAL[4]); P.hl(x, y, 18, WHITE); P.rect(x, y + 5, 18, 7, STAL[3]); P.hl(x, y + 11, 18, STAL[1]); P.vl(x + 17, y + 5, 7, STAL[2]);
    for (let k = 0; k < 2; k++) { P.rect(x + 2 + k * 8, y + 1, 6, 3, STAL[0]); P.px(x + 4 + k * 8, y + 2, STAL[3]); P.px(x + 5 + k * 8, y + 2, STAL[3]); }
    for (let k = x + 2; k < x + 16; k += 2) P.vl(k, y + 6, 4, STAL[1]);
  };
  const ror = (x, y) => { P.rect(x, y, 4, 9, STAL[3]); P.vl(x, y, 9, STAL[4]); P.vl(x + 3, y, 9, STAL[1]); P.rect(x - 1, y - 2, 6, 2, STAL[4]); P.hl(x - 1, y - 1, 6, STAL[2]); P.rect(x + 4, y + 2, 2, 7, SKUGGA, 0.3); };
  flakt(L + 10, TAK + 3); ror(L + 38, TAK + 8); flakt(L + W - 32, TAK + 3); ror(L + W - 44, TAK + 8);
  // glasvalvet över ljusgården: spröjs i stål, ljust uppe till vänster, ett band av himmel
  const gx0 = L + 58, gx1 = L + W - 58, gw = gx1 - gx0, topp = 28, G = night ? GLASN : GLAS;
  P.rect(gx1, topp + 14, 3, FT - topp - 14, SKUGGA, 0.35);
  for (let x = gx0; x < gx1; x++) {
    const u = (x - gx0 + 0.5) / gw * 2 - 1, y0 = Math.round(FT - 2 - (FT - 2 - topp) * Math.sqrt(1 - Math.min(1, u * u * 0.82)));
    for (let y = y0; y < FT - 1; y++) {
      const d = (x - gx0) * 2 + (y - topp) * 3, band = d < 60 ? 0 : d < 128 ? 1 : 2, i = (x - gx0) % 11;
      let c = G[band];
      if (((d % 74) + 74) % 74 < 6) c = G[Math.max(0, band - 1)];
      if (y === y0) c = STAL[4]; else if (y === y0 + 1) c = STAL[2];
      else if (i === 0) c = STAL[4]; else if (i === 1) c = STAL[1];
      else if ((y - topp) % 9 === 8) c = STAL[3];
      if (night && i > 1 && (y - topp) % 9 !== 8 && y > y0 + 1) c = mix(c, 0xffd890, 0.45 - band * 0.08);
      P.px(x, y, c);
    }
    if (snow) { P.px(x, y0 - 1, WHITE); P.px(x, y0, WHITE); if (x % 3) P.px(x, y0 + 1, 0xe4ecf8); }
  }
}

// ---------- fasaden ----------
function vaggen(P, W, snow) {
  for (let y = FT; y < BY; y++) for (let x = L; x < L + W; x++) {
    const i = x - L, pan = i % 46;
    let c = GRADD[3];
    if (y < FT + 14 || i < 3) c = GRADD[3];
    if (y > 120) c = GRADD[2];
    if (pan === 0) c = GRADD[1]; else if (pan === 1) c = GRADD[4];
    if (i === 0) c = GRADD[4]; if (i >= W - 2) c = GRADD[1];
    P.px(x, y, c);
  }
  // taklisten: korallband med guldkant
  P.rect(L - 2, FT - 2, W + 4, 6, KORALL[2]); P.hl(L - 2, FT - 2, W + 4, snow ? WHITE : KORALL[4]); P.hl(L - 2, FT - 1, W + 4, snow ? WHITE : KORALL[3]); P.hl(L - 2, FT + 2, W + 4, KORALL[1]); P.hl(L - 2, FT + 3, W + 4, KORALL[0]);
  P.hl(L, FT + 4, W, GRADD[1]); P.hl(L, FT + 5, W, GRADD[2]);
}
function skylten(P, W, R, namn) {
  // plommonfärgad skylt med guldram och glödlampor; namnet i gräddvitt med korallröd skugga
  const x = L + 5, w = W - 10, y = SK0, h = SK1 - SK0;
  P.rect(x + 2, y + h, w, 2, SKUGGA, 0.35); P.vl(x + w, y + 2, h, SKUGGA, 0.35);
  P.rect(x, y, w, h, GULD[2]); P.hl(x, y, w, GULD[4]); P.vl(x, y, h, GULD[3]); P.hl(x, y + h - 1, w, GULD[0]); P.vl(x + w - 1, y + 1, h - 1, GULD[1]);
  P.rect(x + 3, y + 3, w - 6, h - 6, PLOMMON[1]); P.hl(x + 3, y + 3, w - 6, PLOMMON[0]); P.vl(x + 3, y + 3, h - 6, PLOMMON[0]); P.rect(x + 4, y + h - 8, w - 8, 4, PLOMMON[2]);
  R.lampor = [];
  for (let k = x + 4; k < x + w - 3; k += 6) { R.lampor.push([k, y + 1], [k, y + h - 2]); }
  for (let k = y + 6; k < y + h - 4; k += 5) { R.lampor.push([x + 1, k], [x + w - 2, k]); }
  const T = storText(namn), stor = T.w <= w - 14;
  if (stor) {
    const tx = Math.round(x + w / 2 - T.w / 2), ty = y + 6;
    for (const [i, j] of T.px) P.px(tx + i + 1, ty + j + 1, KORALL[1]);
    for (const [i, j] of T.px) P.px(tx + i, ty + j, j < 4 ? 0xffffff : j > 10 ? GULD[3] : 0xfff2d8);
    R.namn = { px: T.px, x: tx, y: ty };
  } else {
    const tx = Math.round(x + w / 2 - textW(BIG, namn) / 2), ty = y + 9; R.namn = { px: [], x: tx, y: ty };
    eachTextPixel(BIG, namn, tx, ty, 1, (i, j) => { P.px(i, j, 0xfff2d8); R.namn.px.push([i - tx, j - ty]); });
  }
}
function mellanvaning(P, W, night, R) {
  // andra våningen: fyra panoramafönster mellan korallpelarna – man ser galleriet med gäster och lampor
  const F = [[L + 6, 36], [L + 48, 17], [L + W - 65, 17], [L + W - 42, 36]];
  F.forEach(([x, w], n) => {
    const y = 101, h = 22;
    P.rect(x - 2, y - 2, w + 4, h + 4, STAL[0]); P.hl(x - 2, y - 2, w + 4, STAL[3]); P.vl(x - 2, y - 2, h + 4, STAL[2]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, night ? (j < 7 ? 0xffe2a0 : j < 15 ? 0xf4c878 : 0xd8a058) : (j < 7 ? 0xd8e8ec : j < 15 ? 0xbcd4dc : 0x9cbac6));
    // taklampor, räcket och hyllor med påsar
    for (let i = 5; i < w; i += 9) { P.vl(x + i, y, 3, STAL[1]); P.rect(x + i - 1, y + 3, 3, 2, 0xfff2b0); }
    P.hl(x, y + 14, w, STAL[3]); for (let i = 1; i < w; i += 4) P.vl(x + i, y + 15, h - 15, STAL[2]);
    // gäster bakom räcket (huvud och axlar)
    const FOLK = [[0x3a2418, 0xe8b88a, 0xd85a48], [0xe8c060, 0xf6d7bf, 0x229090], [0x1c1418, 0x8a5a3a, 0xe8b840], [0xa84a28, 0xeec3a0, 0x5a78c8]];
    for (let k = 0; k < (w > 30 ? 2 : 1); k++) { const [har, hud, tr] = FOLK[(n + k * 2) % 4], fx = x + 7 + k * 15; P.rect(fx, y + 6, 5, 2, har); P.rect(fx, y + 8, 5, 3, hud); P.px(fx + 1, y + 9, SKUGGA); P.px(fx + 3, y + 9, SKUGGA); P.rect(fx - 1, y + 11, 7, 3, tr); P.vl(fx - 1, y + 11, 3, mix(tr, WHITE, 0.3)); }
    for (let j = 0; j < h; j++) { P.px(x + 3 + ((h - j) >> 1), y + j, WHITE, 0.35); P.px(x + 4 + ((h - j) >> 1), y + j, WHITE, 0.35); }
    P.vl(x + (w >> 1), y, h, STAL[1]);
    P.hl(x - 2, y + h + 2, w + 4, GRADD[4]); P.hl(x - 2, y + h + 3, w + 4, GRADD[1]);
    R.ljus.push([x, y, w, h, 0xffc870, 0.24]);
  });
}
// markis: randig, faller ut över fönstret, med vågig kant och skugga under
function markis(P, x, w, y, C, snow) {
  P.rect(x + 1, y + 10, w - 2, 3, SKUGGA, 0.4);
  for (let j = 0; j < 9; j++) for (let i = 0; i < w; i++) {
    const r = ((i / 4) | 0) & 1, bas = r ? GRADD[4] : C[2];
    P.px(x + i, y + j, j === 0 ? mix(bas, WHITE, 0.5) : j < 5 ? bas : r ? GRADD[3] : C[1]);
  }
  for (let i = 0; i < w; i++) { const r = ((i / 4) | 0) & 1; if (i % 4 !== 0 && i % 4 !== 3) P.px(x + i, y + 9, r ? GRADD[2] : C[0]); else P.px(x + i, y + 8, r ? GRADD[1] : C[0]); }
  if (snow) { P.rect(x, y - 1, w, 3, WHITE); for (let i = 1; i < w; i += 3) P.px(x + i, y + 2, 0xdce8f6); }
}
function fonster(P, x, w, night, R, rum) {
  const y = FON0, h = FON1 - FON0;
  P.rect(x - 2, y - 2, w + 4, h + 4, STAL[0]); P.vl(x - 2, y - 2, h + 4, STAL[2]); P.hl(x - 2, y + h + 1, w + 4, STAL[1]);
  P.clip(x, y, x + w, y + h);
  rum(P, x, y, w, h, night);
  // glaset: två sneda reflexer
  for (let j = 0; j < h; j++) { const d = Math.round((h - j) * 0.5); P.px(x + d - 4, y + j, WHITE, 0.3); P.px(x + d - 3, y + j, WHITE, 0.3); P.px(x + d + 1, y + j, WHITE, 0.18); }
  P.clip();
  // sockeln i korall under fönstret
  P.rect(x - 2, FON1 + 2, w + 4, BY - FON1 - 2, KORALL[1]); P.hl(x - 2, FON1 + 2, w + 4, KORALL[3]); P.hl(x - 2, BY - 1, w + 4, KORALL[0]);
  R.ljus.push([x, y, w, h, 0xffc870, 0.22]);
}
const rygg = (P, x, y, w, h, a, b, golv) => { P.rect(x, y, w, h, a); P.rect(x, y + 14, w, h - 14, b); P.rect(x, y + h - 9, w, 9, golv); P.hl(x, y + h - 9, w, mix(golv, WHITE, 0.4)); };
function rumKlader(P, x, y, w, h, night) {
  rygg(P, x, y, w, h, night ? 0xffeccc : 0xf8e4e0, night ? 0xf8d8b4 : 0xecccc8, 0xb88a64);
  P.hl(x, y + 12, w, STAL[2]);
  const docka = (cx, C, kjol) => {
    const by = y + h - 4; P.hl(cx - 4, by, 9, STAL[1]); P.vl(cx, by - 8, 8, STAL[2]);
    P.rect(cx - 1, by - 32, 3, 4, 0xf4dcc4); P.px(cx + 1, by - 31, 0xd0ae90); P.vl(cx, by - 28, 2, 0xd0ae90);
    P.rect(cx - 3, by - 26, 7, 9, C[2]); P.vl(cx - 3, by - 26, 9, C[3]); P.vl(cx + 3, by - 26, 9, C[1]); P.vl(cx - 4, by - 25, 7, C[2]); P.vl(cx + 4, by - 25, 7, C[1]);
    if (kjol) { for (let j = 0; j < 9; j++) { const b = 3 + (j >> 1); P.hl(cx - b, by - 17 + j, b * 2 + 1, C[2]); P.px(cx - b, by - 17 + j, C[3]); P.px(cx + b, by - 17 + j, C[0]); if (j > 1) { P.px(cx - 1, by - 17 + j, C[1]); P.px(cx + 2, by - 17 + j, C[1]); } } P.hl(cx - 3, by - 18, 7, GULD[2]); }
    else { P.rect(cx - 3, by - 17, 3, 11, 0x3a5a94); P.rect(cx + 1, by - 17, 3, 11, 0x2c4678); P.vl(cx - 3, by - 17, 11, 0x5a7ab4); }
  };
  docka(x + 9, KORALL, true); docka(x + w - 10, TEAL, false);
  for (let k = 0; k < 4; k++) { const c = [KORALL[3], GULD[2], TEAL[3], 0xb06bff][k]; P.rect(x + (w >> 1) - 6 + k * 3, y + 13, 2, 8, c); P.vl(x + (w >> 1) - 6 + k * 3, y + 13, 8, mix(c, WHITE, 0.4)); }
}
function rumSkor(P, x, y, w, h, night) {
  rygg(P, x, y, w, h, night ? 0xfff0d0 : 0xe8f2ee, night ? 0xf4dcae : 0xd0e2dc, 0x6a8a84);
  const sko = (sx, sy, c) => { P.rect(sx, sy - 3, 3, 3, c); P.rect(sx + 3, sy - 2, 4, 2, c); P.px(sx, sy - 3, mix(c, WHITE, 0.5)); P.px(sx + 4, sy - 2, mix(c, WHITE, 0.5)); P.hl(sx, sy, 7, 0xfff8ec); P.hl(sx, sy + 1, 7, 0xa8a090); };
  const C = [0xe04848, 0x3a7bd5, 0xe8b840, 0x46a35a, 0xb06bff, 0xff8a2a, 0x2a2a34, 0xf078b0];
  for (let r = 0; r < 3; r++) { const hy = y + 12 + r * 9; P.rect(x + 1, hy + 2, w - 2, 1, STAL[4]); P.rect(x + 1, hy + 3, w - 2, 1, STAL[2]); for (let k = 0; k * 9 + 9 < w; k++) sko(x + 2 + k * 9, hy, C[(r * 3 + k) % 8]); }
  // skokartonger på golvet
  for (const [bx, c] of [[4, KORALL[2]], [15, TEAL[2]]]) { P.rect(x + bx, y + h - 9, 9, 5, c); P.hl(x + bx, y + h - 9, 9, mix(c, WHITE, 0.4)); P.hl(x + bx, y + h - 7, 9, mul(c, 0.7)); }
}
function rumLeksaker(P, x, y, w, h, night) {
  rygg(P, x, y, w, h, night ? 0xffeeb8 : 0xdcecf8, night ? 0xf8d890 : 0xbcd8ee, 0x8ab46a);
  // nallen
  const nx = x + 9, by = y + h - 5, N = [0x6a3e1c, 0xa06a34, 0xc88a4a, 0xe8b476];
  P.rect(nx - 5, by - 9, 11, 9, N[2]); P.vl(nx - 5, by - 8, 7, N[3]); P.vl(nx + 5, by - 8, 8, N[1]); P.rect(nx - 2, by - 7, 5, 5, N[3]);
  P.rect(nx - 4, by - 17, 9, 8, N[2]); P.hl(nx - 3, by - 17, 7, N[3]); P.rect(nx - 6, by - 19, 3, 3, N[2]); P.rect(nx + 4, by - 19, 3, 3, N[1]); P.px(nx - 5, by - 18, N[3]);
  P.px(nx - 2, by - 14, 0x1a1014); P.px(nx + 2, by - 14, 0x1a1014); P.rect(nx - 1, by - 12, 3, 2, 0xf4d8a8); P.px(nx, by - 12, 0x1a1014); P.hl(nx - 3, by - 9, 7, KORALL[2]); P.px(nx, by - 8, KORALL[1]);
  P.rect(nx - 6, by - 2, 4, 3, N[1]); P.rect(nx + 3, by - 2, 4, 3, N[1]);
  // klossar och boll
  const kl = (kx, ky, c) => { P.rect(kx, ky, 6, 6, c); P.hl(kx, ky, 6, mix(c, WHITE, 0.5)); P.vl(kx + 5, ky + 1, 5, mul(c, 0.7)); P.rect(kx + 2, ky + 2, 2, 2, 0xfff8ec); };
  kl(x + w - 14, by - 5, 0xe04848); kl(x + w - 8, by - 5, 0x3a7bd5); kl(x + w - 11, by - 11, 0xe8b840);
  // hylla med tåg och moln i taket
  P.rect(x + w - 19, y + 21, 18, 1, 0xd8a870); P.rect(x + w - 19, y + 22, 18, 1, 0x8a5a2e);
  P.rect(x + w - 17, y + 17, 6, 3, 0xe04848); P.rect(x + w - 17, y + 14, 3, 3, 0xe04848); P.px(x + w - 12, y + 15, 0x2a2a34); P.px(x + w - 12, y + 16, 0x2a2a34); P.rect(x + w - 9, y + 17, 6, 3, 0x46a35a); for (const k of [16, 13, 8, 5]) P.px(x + w - k, y + 20, 0x1a1a22);
}
function rumArkad(P, x, y, w, h) {
  rygg(P, x, y, w, h, 0x241440, 0x34185a, 0x1a1030);
  for (let k = 0; k < 7; k++) P.px(x + 3 + (k * 11) % (w - 4), y + 13 + (k * 7) % 12, [0xffe14f, 0x3ff0ff, 0xff3fa8][k % 3]);
  for (let k = 0; k < 2; k++) { // två spelskåp
    const ax = x + 2 + k * 15, c = k ? 0x229090 : 0xd83a80, top = y + 13;
    P.rect(ax, top, 13, h - 17, c); P.vl(ax, top, h - 17, mix(c, WHITE, 0.4)); P.vl(ax + 12, top, h - 17, mul(c, 0.6)); P.hl(ax, top, 13, mix(c, WHITE, 0.6));
    P.rect(ax + 2, top + 2, 9, 3, 0xffe14f); P.rect(ax + 2, top + 7, 9, 8, 0x0a0a18); P.rect(ax + 1, top + 17, 11, 3, mul(c, 0.75)); P.px(ax + 3, top + 17, 0xff4a4a); P.px(ax + 7, top + 17, 0x7cff6b); P.px(ax + 9, top + 17, 0xffe14f); P.rect(ax + 4, top + 22, 5, 3, mul(c, 0.5));
  }
}
function entren(P, b, night, R) {
  // hög glasentré: korallram med guldlist, fönster med fontänen, dörröppningen under (dörrbladen ritas levande)
  const dx0 = b.door.x0 - b.x + L, dx1 = b.door.x1 - b.x + L, x0 = dx0 - 5, x1 = dx1 + 5, w = x1 - x0, y0 = 99;
  P.rect(x1, y0 + 4, 3, BY - y0 - 4, SKUGGA, 0.3);
  P.rect(x0, y0, w, BY - y0, KORALL[2]); P.vl(x0, y0, BY - y0, KORALL[4]); P.vl(x0 + 1, y0, BY - y0, KORALL[3]); P.vl(x1 - 1, y0, BY - y0, KORALL[0]); P.vl(x1 - 2, y0, BY - y0, KORALL[1]); P.hl(x0, y0, w, KORALL[4]); P.hl(x0, y0 + 1, w, GULD[3]); P.hl(x0, y0 + 2, w, GULD[1]);
  // valvet: solfjäder i glas
  const cx = (dx0 + dx1) / 2, vy = 136, G = night ? [0xffe8b0, 0xf4c878, 0xd89a50] : [0xd4eef8, 0xa4d0e6, 0x78acd0];
  for (let y = y0 + 4; y < vy; y++) for (let x = dx0; x < dx1; x++) {
    const i = x + 0.5 - cx, j = vy - y, r = Math.hypot(i, j * 0.62), a = Math.atan2(j * 0.62, i) / Math.PI * 6;
    let c = r > 17.6 ? KORALL[1] : G[(x - dx0) + (y - y0) < 24 ? 0 : (x - dx0) + (y - y0) < 48 ? 1 : 2];
    if (r > 16.6 && r <= 17.6) c = GULD[2];
    else if (r <= 16.6 && (Math.abs(a - Math.round(a)) < 0.09 + 0.6 / Math.max(3, r) * 0.6 || (r > 6.4 && r < 7.5))) c = STAL[4];
    if (r <= 5) c = GULD[3];
    P.px(x, y, c);
  }
  R.ljus.push([dx0, y0 + 8, dx1 - dx0, vy - y0 - 8, 0xffd080, 0.2]);
  P.rect(dx0 - 2, vy, dx1 - dx0 + 4, 4, STAL[3]); P.hl(dx0 - 2, vy, dx1 - dx0 + 4, STAL[4]); P.hl(dx0 - 2, vy + 3, dx1 - dx0 + 4, STAL[1]);
  // gången innanför dörren: ljust golv i perspektiv och fontänen långt in
  const dy = vy + 4;
  P.rect(dx0, dy, dx1 - dx0, BY - dy, night ? 0xffe6b4 : 0xf4e6cc); P.rect(dx0, dy + 12, dx1 - dx0, 12, night ? 0xf0c888 : 0xdcc8a8);
  for (let y = dy + 24; y < BY; y++) P.hl(dx0, y, dx1 - dx0, (y & 3) === 0 ? 0xc8a888 : 0xe8d2b4);
  const fx = Math.round(cx), fy = dy + 28;
  P.rect(fx - 9, fy - 3, 19, 4, STAL[3]); P.hl(fx - 9, fy - 3, 19, STAL[4]); P.hl(fx - 8, fy - 2, 17, 0x5ac0e0); P.hl(fx - 9, fy, 19, STAL[1]);
  P.rect(fx - 1, fy - 12, 3, 9, STAL[3]); P.hl(fx - 4, fy - 9, 9, STAL[4]); for (const [i, j] of [[-3, -11], [3, -11], [-5, -7], [5, -7], [0, -15], [-2, -14], [2, -14], [-6, -5], [6, -5]]) P.px(fx + i, fy + j, 0xb8ecfc);
  R.dorr = [dx0, dy, dx1 - dx0, BY - dy];
  // tröskeln och mattan
  P.rect(dx0 - 3, BY - 1, dx1 - dx0 + 6, 2, STAL[2]); P.hl(dx0 - 3, BY - 1, dx1 - dx0 + 6, STAL[4]);
}

const META = new Map();
const nyckel = (b, night) => b.id + ':' + !!night;
function paint(b, night, opts = {}) {
  const W = b.w, box = artBox(b), P = new Pix(box.w, box.h), snow = opts.snow > 0.35 || opts.snow === 1;
  const R = { ljus: [], ox: box.x, oy: box.y };
  taket(P, W, snow, night); vaggen(P, W, snow);
  skylten(P, W, R, String(b.sign || $t('PIXELGALLERIAN')).toUpperCase());
  mellanvaning(P, W, night, R);
  const dx0 = b.door.x0 - b.x + L, dx1 = b.door.x1 - b.x + L;
  const vw = dx0 - 9 - (L + 6), w1 = Math.floor((vw - 6) / 2), RU = [rumKlader, rumSkor, rumLeksaker, rumArkad], MC = [KORALL, TEAL, GULD, [0x3a1a5a, 0x5a2a8a, 0x8a4ac8, 0xb06bff]];
  const X = [L + 6, L + 6 + w1 + 6, dx1 + 9, dx1 + 9 + w1 + 6];
  X.forEach((x, k) => { fonster(P, x, w1, night, R, RU[k]); markis(P, x - 3, w1 + 6, FON0 - 8, MC[k], snow); });
  R.arkad = [X[3], FON0, w1];
  entren(P, b, night, R);
  // två buxbomsklot i kruka vid entrén, markskuggan
  for (const kx of [dx0 - 8, dx1 + 7]) {
    P.rect(kx - 4, BY - 1, 10, 3, SKUGGA, 0.3); P.rect(kx - 3, BY - 7, 7, 7, 0x4a5662); P.vl(kx - 3, BY - 7, 7, 0x8a96a4); P.hl(kx - 3, BY - 7, 7, 0xbcc6d0); P.vl(kx + 3, BY - 6, 6, 0x2e3844);
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const r = Math.hypot(i, j); if (r > 5.2) continue; P.px(kx + i, BY - 12 + j, r > 4.4 ? (i + j < -2 ? 0x3e7a34 : 0x1c4020) : i + j < -3 ? 0x8ac05a : i + j < 1 ? 0x5a9a44 : 0x3a7436); if (snow && j < -2) P.px(kx + i, BY - 12 + j, WHITE); }
  }
  P.hl(L, BY, W, SKUGGA, 0.34); P.hl(L, BY + 1, W, SKUGGA, 0.18);
  META.set(nyckel(b, night), R);
  return P.flush();
}
const meta = (b, st) => { const k = nyckel(b, st.night); if (!META.has(k)) paint(b, !!st.night, { snow: 0 }); return META.get(k); };

function lampor(ctx, R, t, oppet, bara) {
  R.lampor.forEach(([x, y], i) => {
    const pa = oppet && (i + Math.floor(t * 4)) % 3 !== 0;
    if (bara && !pa) return;
    ctx.fillStyle = pa ? '#fff6c0' : '#a8762a'; ctx.fillRect(R.ox + x, R.oy + y, 1, 1);
  });
}
function arkadLjus(ctx, R, t) {
  // spelskåpens skärmar: små figurer som hoppar
  const [x, y] = R.arkad, C = ['#7cff6b', '#3ff0ff', '#ffe14f', '#ff3fa8'];
  for (let k = 0; k < 2; k++) {
    const ax = R.ox + x + 4 + k * 15, ay = R.oy + y + 20, f = Math.floor(t * 5 + k * 3);
    ctx.fillStyle = C[(k + (f >> 3)) % 4]; ctx.fillRect(ax + (f % 7), ay + 4 - (f % 4 === 1 ? 2 : 0), 2, 2);
    ctx.fillStyle = C[(k + 2) % 4]; ctx.fillRect(ax + ((f * 3) % 8), ay + 1, 1, 1); ctx.fillRect(ax, ay + 7, 9, 1);
  }
}
const oppen = (b, st) => { const h = st.hour ?? 12; return !b.open || (h >= b.open[0] && h < b.open[1]); };
function live(ctx, b, st) {
  const R = meta(b, st), t = st.t || 0, [dx, dy, dw, dh] = R.dorr, x = R.ox + dx, y = R.oy + dy, half = dw >> 1, off = Math.round((st.doorOpen || 0) * (half - 3));
  // skjutdörrarna: två glasblad som glider isär bakom karmen
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, dw, dh); ctx.clip();
  for (const s of [0, 1]) {
    const px = s ? x + half + off : x - off;
    ctx.fillStyle = st.night ? 'rgba(255,220,150,.22)' : 'rgba(190,226,244,.42)'; ctx.fillRect(px, y, half, dh);
    ctx.fillStyle = 'rgba(255,255,255,.45)'; for (let j = 0; j < 22; j++) ctx.fillRect(px + 3 + (j >> 1), y + 26 - j, 2, 1);
    ctx.fillStyle = css(STAL[3]); ctx.fillRect(px, y, 1, dh); ctx.fillRect(px + half - 1, y, 1, dh); ctx.fillRect(px, y, half, 1); ctx.fillStyle = css(STAL[1]); ctx.fillRect(px, y + dh - 3, half, 2);
    ctx.fillStyle = css(KORALL[2]); ctx.fillRect(px + 1, y + 22, half - 2, 2); ctx.fillStyle = css(GULD[3]); ctx.fillRect(s ? px + 2 : px + half - 3, y + 19, 1, 8);
  }
  ctx.restore();
  // skylten ÖPPET/STÄNGT i dörrens överkant
  const s = oppen(b, st) ? $t('ÖPPET') : $t('STÄNGT'), cv = lapp(s, oppen(b, st));
  ctx.drawImage(cv, Math.round(x + dw / 2 - cv.width / 2), y + 1);
  lampor(ctx, R, t, oppen(b, st), false);
  arkadLjus(ctx, R, t);
}
const LAPP = new Map();
function lapp(s, on) {
  const k = s + on; let c = LAPP.get(k);
  if (!c) { const w = textW(SMALL, s) + 6, P = new Pix(w, 9); P.rect(0, 0, w, 9, on ? 0x1c5a34 : 0x7a2420); P.box(0, 0, w, 9, 0xfff2d8); text(P, SMALL, s, 3, 2, 0xffffff); c = P.flush(); LAPP.set(k, c); }
  return c;
}
let NAMNGLOD = null;
function glow(ctx, b, st) {
  const k = clamp((st.env?.dark ?? (st.night ? 0.5 : 0)) * 2, 0, 1);
  if (k <= 0.02) return;
  const R = meta(b, st), t = st.t || 0, pa = oppen(b, st) ? 1 : 0.3;
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, w, h, c, a] of R.ljus) { ctx.fillStyle = rgba(c, a * k * pa); ctx.fillRect(R.ox + x, R.oy + y, w, h); }
  // namnet lyser, med ett platt sken runt bokstäverna
  if (!NAMNGLOD || NAMNGLOD.R !== R) {
    const px = R.namn.px, w = Math.max(...px.map((q) => q[0])) + 5, h = Math.max(...px.map((q) => q[1])) + 5, P = new Pix(w, h + 4), T = new Set(px.map(([i, j]) => i + ',' + j));
    for (const [i, j] of px) for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!T.has((i + a) + ',' + (j + c)) && !P.get(i + a + 2, j + c + 4)) P.px(i + a + 2, j + c + 4, 0xff7a5a, 0.35);
    for (const [i, j] of px) P.px(i + 2, j + 4, 0xffe8b8, 0.8);
    NAMNGLOD = { R, c: P.flush() };
  }
  ctx.globalAlpha = k * (pa < 1 ? 0.5 : 1); ctx.drawImage(NAMNGLOD.c, R.ox + R.namn.x - 2, R.oy + R.namn.y - 4); ctx.globalAlpha = 1;
  ctx.fillStyle = rgba(0xffb060, 0.14 * k * pa); ctx.fillRect(R.ox + L + 58, R.oy + 40, b.w - 116, 20);        // glasvalvet lyser inifrån
  const [dx, dy, dw, dh] = R.dorr, base = baseOf(b), o = 0.16 + (st.doorOpen || 0) * 0.2;
  ctx.fillStyle = rgba(0xffd890, o * k * pa); ctx.fillRect(R.ox + dx, R.oy + dy, dw, dh);
  for (let r = 0; r < 14; r++) { ctx.fillStyle = rgba(0xffd890, o * 0.7 * k * pa * (1 - r / 14)); ctx.fillRect(R.ox + dx - r, base + r, dw + r * 2, 1); }
  if (pa === 1) { ctx.globalAlpha = k; lampor(ctx, R, t, true, true); arkadLjus(ctx, R, t); ctx.globalAlpha = 1; }
  ctx.globalCompositeOperation = 'source-over';
}
export const BUILDING_ART = { kopcentrum: { paint, live, glow } };
