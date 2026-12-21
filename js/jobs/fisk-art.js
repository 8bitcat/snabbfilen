// 🐟 FISKMARKNADENS BILD (omritad 2026-12-21, Carl: «gör om allting så det blir fint»). Målar marknadshallen en gång
// till en cachad canvas (384 × 216) åt js/jobs/jobb-fisk.js. Bara grafik – lådorna, vågen, kunderna och texterna
// ritas levande i jobb-fisk.js på samma platser som förut.
//   Väggen: vitt kakel med ramp (ljus kant uppe/vänster, skugga nere/höger), en blå bård, taket med tre emaljlampor,
//   två fönster mot hamnen (vattnet har stadens flodramp och krusningar, js/city/bridge.js waterColor), krittavlan,
//   en uppstoppad torsk på en planka, livbojen och ett nät med flöten.
//   Hallens golv: stenplattor med ramp, pölar av havsvatten (flodens ramp), golvbrunnen, isbitar, hinken med moppen
//   och fisklådorna på hög.
//   Disken: stålskiva med omslagspapper, skärbräda med lax, citroner, dill och ringklockan.
//   Bakom disken: trätrall, slangvindan, frigolitlådan och vågens stålbord. Vågen: röd emalj, krämvit tavla.
//   Isdisken: krossad is i rutor, stålbrickor, dill och citron mellan lådorna, blå emaljfront med prisklämmor.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';

// ---------- ramper (3–5 toner, ljuset uppifrån vänster) ----------
const TILE = { hi: 0xfbfcfc, base: 0xecf1f3, mid: 0xe0e8ec, lo: 0xcbd6dc, fog: 0xb2c0c8 };
const BLUE = { hi: 0x6aa2e2, base: 0x3a7bd5, lo: 0x2a5aa8, dk: 0x1e3f7a };
const STEEL = { hi: 0xe8eef2, base: 0xbec8d0, mid: 0x9ea9b3, lo: 0x7a8692, dk: 0x525c68 };
const STONE = { hi: 0xb6bec6, base: 0xa0a9b1, mid: 0x939ca5, lo: 0x858e98, fog: 0x6c7680 };
const WOOD = { hi: 0xcc9e68, base: 0xac7e4a, lo: 0x8a5e36, dk: 0x5e4026, gap: 0x3a2a20 };
const FRAME = { hi: 0xfaf8f2, base: 0xe4e0d6, lo: 0xbcb6aa, dk: 0x8a8478 };
const RED = { hi: 0xe8645a, base: 0xc8382e, lo: 0x982822, dk: 0x681c18 };
const CREAM = { hi: 0xfdfcf6, base: 0xf6f2e4, lo: 0xe2dcc8 };
const BRASS = { hi: 0xf6e090, base: 0xd8b04a, lo: 0xa47c2c };
const LAMP = { hi: 0x5ab08a, base: 0x2e7a5a, lo: 0x1f5a43, dk: 0x153c2e };
const ICE = [0xffffff, 0xeef7fc, 0xd8ebf6, 0xbcd8ea, 0x9abcd2];
const DILL = { hi: 0x7ac05a, base: 0x4a9040, lo: 0x2e6a2c };
const LEMON = { hi: 0xfbe880, base: 0xf2cc3a, lo: 0xc89c22 };
const SHADOW = 0x1c1a24;

// ---------- hjälpare ----------
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function vnoise(x, y, s, seed) {                                     // samma värdebrus som js/city/bridge.js
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// stadens flod (js/city/bridge.js waterColor): samma ramp, strömfåror och avlånga krusningar; djupet i fyra steg
function waterColor(x, y, depth) {
  const f = Math.floor(clamp01(depth) * 4) / 4;
  let c = mix(0x3f7b8f, 0x1f4d68, f * 0.8 + vnoise(x, y, 70, 1701) * 0.2);
  const band = vnoise(x * 0.7, y * 0.06, 12, 1702);
  c = mix(c, band > 0.5 ? 0x3a7890 : 0x173a52, Math.abs(band - 0.5) * 0.55);
  const r = vnoise(x * 0.3, y * 1.6, 3, 1703) * 0.7 + vnoise(x * 0.1, y, 6, 1704) * 0.3;
  if (r > 0.7) c = mix(c, 0x9ac4dc, 0.28 + (r - 0.7) * 0.9);
  else if (r < 0.28) c = mul(c, 0.86);
  const s = vnoise(x * 0.5, y * 0.14, 5, 1705);
  if (s > 0.74) c = mix(c, 0x5a98b0, (s - 0.74) * 0.9);
  return c;
}
function area(P, x, y, w, h, fn) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = fn(x + i, y + j, i, j); if (c != null) P.px(x + i, y + j, c); }
}
function spr(P, x, y, rows, pal) {
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (c !== undefined) P.px(x + i, y + j, c); }
}
// kontur runt allt i en sprite: en mörkare ton av grannfärgen (aldrig svart)
function outline(P, dark) {
  const { w, h, d } = P, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) continue;
    let best = -1;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = (yy * w + xx) * 4;
      if (src[j + 3] > 200) { best = j; break; }
    }
    if (best < 0) continue;
    const o = mix(dark, (src[best] << 16) | (src[best + 1] << 8) | src[best + 2], 0.3);
    d[i] = (o >> 16) & 255; d[i + 1] = (o >> 8) & 255; d[i + 2] = o & 255; d[i + 3] = 255;
  }
}
// en sprite i världens koordinater (x0, y0 = övre vänstra hörnet), med kontur; läggs på hallen efteråt
function sprite(x0, y0, w, h, dark, fn) {
  const S = new Pix(w, h, x0, y0);
  fn(S);
  outline(S, dark);
  return { img: S.flush(), x: x0, y: y0 };
}
// krossad is: små bitar (3 × 3) i en ramp, ljus kant uppe/vänster på varje bit
function iceAt(x, y, lift = 0) {
  const row = Math.floor(y / 3), off = (hash(row, 7, 811) * 3) | 0, col = Math.floor((x + off) / 3);
  const u = (x + off) % 3, v = y % 3, k = hash(col, row, 812);
  let t = k > 0.78 ? 1 : k > 0.4 ? 2 : k > 0.12 ? 3 : 4;
  t = Math.max(0, t - lift);
  if (u === 0 && v === 0 && t < 4) t = Math.max(0, t - 1);
  else if (u === 2 && v === 2) t = Math.min(4, t + 1);
  return ICE[t];
}
// en fisk sedd från sidan: rygg, flank och buk i toner, fena, stjärt, öga; huvudet åt vänster
function fishSide(P, x, y, len, hgt, pal) {
  const cy = y + hgt / 2;
  for (let i = 0; i < len; i++) {
    const u = i / len, half = (hgt / 2) * (u < 0.25 ? 0.55 + u * 1.8 : 1 - (u - 0.25) * 0.9);
    for (let j = Math.floor(cy - half); j < Math.ceil(cy + half); j++) {
      const v = (j - (cy - half)) / (2 * half);
      let c = v < 0.3 ? pal.back : v < 0.62 ? pal.side : pal.belly;
      if (v < 0.3 && j === Math.floor(cy - half)) c = mul(pal.back, 0.86);
      if (v >= 0.3 && v < 0.4 && i > 3 && i < len - 4) c = pal.hi;                  // ljusstrimman längs sidan
      if (pal.spot && v < 0.5 && hash(x + i, j, 931) > 0.86) c = pal.spot;
      P.px(x + i, j, c);
    }
  }
  const tx = x + len;                                                              // stjärten
  for (let k = 0; k < Math.ceil(hgt * 0.6); k++) { P.px(tx + (k >> 1), Math.round(cy) - 1 - k, pal.fin); P.px(tx + (k >> 1), Math.round(cy) + k, pal.fin); }
  P.vl(tx, Math.round(cy) - 1, 2, pal.fin);
  for (let k = 0; k < Math.max(2, len >> 3); k++) P.px(x + Math.round(len * 0.4) + k, Math.floor(cy - hgt / 2) - 1, pal.fin);   // ryggfenan
  P.px(x + 2, Math.round(cy) - 1, 0xf4f1ea); P.px(x + 2, Math.round(cy) - 2, 0x2a2626);                                     // ögat
  P.vl(x + 4, Math.round(cy - hgt / 4), Math.max(1, Math.round(hgt / 2)), mul(pal.side, 0.78));                          // gälen
}
const TORSK = { back: 0x5a6a4a, side: 0x8a9a7a, belly: 0xd8dcc8, hi: 0xb8c4a8, fin: 0x6a7a5a, spot: 0x4a5a3a };
const LAX = { back: 0x5a6a80, side: 0xc8d0dc, belly: 0xf0f2f4, hi: 0xe8eef4, fin: 0x7a8aa0, spot: 0x3a4a60 };
const SILL = { back: 0x3a5a80, side: 0xb8c8d8, belly: 0xeef2f6, hi: 0xe0e8f0, fin: 0x6a7a90 };

// =====================================================================
// VÄGGEN (y 0–61): taket, kaklet, den blå bården
// =====================================================================
function paintWall(P) {
  // taket: bräder och en stålbalk
  area(P, 0, 0, 384, 6, (X, Y, i, j) => (j === 5 ? 0x3a4450 : j === 4 ? 0x5a6672 : X % 32 === 0 ? 0x3e4854 : X % 32 === 1 ? 0x6a7682 : 0x4e5a66));
  area(P, 0, 6, 384, 3, (X, Y, i, j) => (j === 0 ? STEEL.mid : j === 1 ? STEEL.lo : STEEL.dk));
  for (let x = 6; x < 384; x += 24) P.px(x, 7, STEEL.hi);                                                     // nitarna
  // kaklet (12 × 12): ramp per platta, ljus kant uppe/vänster, skugga nere/höger, fogar
  for (let y = 9; y < 56; y++) for (let x = 0; x < 384; x++) {
    const u = x % 12, v = (y - 9 + 12) % 12, tx = Math.floor(x / 12), ty = Math.floor((y - 9 + 12) / 12), k = hash(tx, ty, 41);
    let c = k > 0.85 ? TILE.hi : k > 0.3 ? TILE.base : TILE.mid;
    if (u === 11 || v === 11) c = TILE.fog;
    else if (u === 0 || v === 0) c = TILE.hi;
    else if (u === 10 || v === 10) c = TILE.lo;
    else if (k < 0.08 && u > 5 && v > 5) c = TILE.lo;                                                       // en sprucken platta här och där
    if (y < 12 && bayer(x, y) < (12 - y) / 4) c = mul(c, 0.86);                                              // takets skugga
    P.px(x, y, c);
  }
  // den blå bården
  area(P, 0, 56, 384, 6, (X, Y, i, j) => {
    if (X % 12 === 11) return BLUE.dk;
    return j === 0 ? BLUE.hi : j === 4 ? BLUE.lo : j === 5 ? BLUE.dk : X % 12 === 0 ? BLUE.hi : BLUE.base;
  });
}
// fönstren mot hamnen: himmel i band, holmar med bodar, vattnet med flodens ramp, båtar och måsar
function paintWindow(P, wx, seed) {
  const x0 = wx, x1 = wx + 60, y0 = 12, y1 = 50, hz = 32;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y < hz) c = y < 18 ? 0x86c6ec : y < 24 ? 0xa2d4f2 : 0xbee2f6;                                       // himlen i tre band
    else c = waterColor(x + seed * 40, (y - hz) * 2, (y - hz) / (y1 - hz));
    P.px(x, y, c);
  }
  // molnen
  for (const [cx, cy, w] of [[x0 + 8 + (seed % 17), 16, 14], [x0 + 38 - (seed % 9), 21, 10]]) {
    for (let i = 0; i < w; i++) { const hh = i < 2 || i > w - 3 ? 1 : i < 4 || i > w - 5 ? 2 : 3; for (let j = 0; j < hh; j++) P.px(cx + i, cy - j, j === hh - 1 ? 0xfafcfd : 0xe8f2f8); P.px(cx + i, cy + 1, 0xcfe2ee); }
  }
  // holmarna vid horisonten
  for (let x = x0; x < x1; x++) {
    const hgt = Math.round(1 + vnoise(x + seed, 0, 9, 1710) * 4);
    for (let j = 0; j < hgt; j++) P.px(x, hz - 1 - j, j === hgt - 1 ? 0x7aa48c : j === 0 ? 0x4a7262 : 0x5e8a76);
  }
  for (const bx of [x0 + 12 + (seed % 7), x0 + 44 - (seed % 5)]) { P.rect(bx, hz - 4, 4, 3, 0xb8382c); P.hl(bx - 1, hz - 5, 6, 0xe8e4dc); P.px(bx + 1, hz - 2, 0xf4f0e6); }   // röda bodar
  P.hl(x0, hz, 60, 0x9ac4dc);                                                                                  // glittret vid horisonten
  // en fiskebåt med spegling
  const bx = x0 + 22 + (seed % 11), by = 42;
  for (let j = 0; j < 4; j++) for (let i = j; i < 18 - (j >> 1); i++) P.px(bx + i, by + j, j === 0 ? 0xf4f1ea : j === 3 ? 0x982822 : j === 2 ? 0xc8382e : 0xdcd8ce);
  P.rect(bx + 6, by - 4, 6, 4, 0xe4e0d6); P.hl(bx + 6, by - 5, 6, 0x3a7bd5); P.px(bx + 7, by - 3, 0x5a8ab0); P.px(bx + 9, by - 3, 0x5a8ab0); P.vl(bx + 10, by - 4, 4, 0xbcb6aa);
  P.vl(bx + 3, by - 10, 10, 0x6a5038); P.px(bx + 3, by - 11, 0xd8382e);
  for (let i = 1; i < 17; i++) if (bayer(bx + i, by + 4) < 0.5) P.px(bx + i, by + 4, 0x1f4d68);
  for (let i = 2; i < 16; i += 2) P.px(bx + i, by + 5, 0x9a4a40, 0.6);
  // måsarna
  for (const [gx, gy] of [[x0 + 6 + (seed % 13), 20], [x0 + 50 - (seed % 6), 15]]) { P.px(gx, gy, 0x5a6a78); P.px(gx + 1, gy + 1, 0x5a6a78); P.px(gx + 2, gy, 0x5a6a78); }
  // reflexen i glaset
  for (let k = 0; k < 14; k++) { P.px(x0 + 4 + k, y0 + 16 - k, 0xffffff, 0.35); P.px(x0 + 5 + k, y0 + 16 - k, 0xffffff, 0.2); P.px(x0 + 34 + k, y0 + 14 - k, 0xffffff, 0.3); }
  // karmen: vitmålat trä med ramp, spröjs och tvärpost, fönsterbleck
  area(P, x0 - 4, y0 - 4, 68, y1 - y0 + 8, (X, Y, i, j) => {
    const e = Math.min(i, j, 67 - i, y1 - y0 + 7 - j);
    if (e >= 4) return null;
    if (e === 0) return FRAME.dk;
    if (e === 3) return FRAME.lo;                                                                              // djupet in mot glaset
    return i < 4 || j < 4 ? FRAME.hi : FRAME.base;
  });
  P.rect(x0 + 29, y0, 2, y1 - y0, FRAME.base); P.vl(x0 + 29, y0, y1 - y0, FRAME.hi); P.vl(x0 + 31, y0, y1 - y0, FRAME.lo);
  P.rect(x0, 30, 60, 2, FRAME.base); P.hl(x0, 30, 60, FRAME.hi); P.hl(x0, 32, 60, FRAME.lo);
  area(P, x0 - 6, y1 + 4, 72, 3, (X, Y, i, j) => (j === 0 ? FRAME.hi : j === 1 ? FRAME.base : FRAME.dk));
  P.darken(x0 - 5, y1 + 7, 72, 1, 0.82);
}
// taklamporna: grön emaljskärm med ramp, glödlampan och ett dithrat ljus på kaklet
function paintLamp(P, lx, len) {
  P.vl(lx, 9, len, 0x3a4450);
  const top = 9 + len;
  for (let j = 0; j < 7; j++) {
    const half = 2 + j + (j >> 1);
    for (let i = -half; i <= half; i++) {
      const s = (i + half) / (2 * half);
      P.px(lx + i, top + j, j === 0 ? LAMP.dk : s < 0.25 ? LAMP.hi : s < 0.7 ? LAMP.base : s < 0.9 ? LAMP.lo : LAMP.dk);
    }
  }
  P.hl(lx - 11, top + 7, 23, 0xf4f1ea); P.hl(lx - 10, top + 8, 21, LAMP.dk);
  P.rect(lx - 2, top + 7, 5, 2, 0xfff6c8); P.px(lx - 1, top + 7, 0xffffff);
  P.ell(lx, top + 16, 26, 10, 0xfff4c8, 0.22, 4);
}
// krittavlan (texten DAGENS FÅNGST och priserna ritas levande ovanpå)
function paintBoard(P) {
  const x0 = 148, y0 = 20, w = 88, h = 36;
  P.darken(x0 + 2, y0 + h, w, 2, 0.8); P.darken(x0 + w, y0 + 2, 2, h, 0.8);
  area(P, x0, y0, w, h, (X, Y, i, j) => {
    if (i < 3 || j < 3 || i >= w - 3 || j >= h - 3) {
      if (i === 0 || j === 0 || i === w - 1 || j === h - 1) return WOOD.dk;
      if (i === 1 || j === 1) return WOOD.hi;
      if (i === w - 2 || j === h - 2) return WOOD.lo;
      return (X + Y) % 9 === 0 ? WOOD.lo : WOOD.base;
    }
    let c = 0x2c3432;
    if (j === 3 || i === 3) c = 0x222a28;                                                                      // ramens skugga på tavlan
    const sm = vnoise(X, Y, 7, 1730);
    if (sm > 0.68 && j > 3) c = 0x37403e;                                                                      // utsuddad krita
    return c;
  });
  P.rect(x0 + 6, y0 + h, w - 12, 2, WOOD.base); P.hl(x0 + 6, y0 + h, w - 12, WOOD.hi);                     // krithyllan
  P.rect(x0 + 14, y0 + h - 1, 5, 1, 0xf4f1ea); P.rect(x0 + 24, y0 + h - 1, 3, 1, 0xffd23f); P.rect(x0 + 70, y0 + h - 1, 4, 1, 0xf09aa0);
}
// planka med en uppstoppad torsk
function plaque() {
  return sprite(84, 30, 62, 24, WOOD.dk, (S) => {
    area(S, 86, 33, 58, 18, (X, Y, i, j) => {
      if ((i < 2 || i > 55) && (j < 2 || j > 15)) return null;                                                 // rundade hörn
      if (j === 0 || i === 0) return WOOD.hi;
      if (j === 17 || i === 57) return WOOD.lo;
      return Math.floor(j / 4) % 2 ? WOOD.base : mix(WOOD.base, WOOD.hi, 0.35);
    });
    S.px(90, 36, BRASS.base); S.px(139, 36, BRASS.base); S.px(90, 47, BRASS.base); S.px(139, 47, BRASS.base);
    fishSide(S, 92, 37, 38, 10, TORSK);
    S.rect(108, 49, 14, 2, BRASS.base); S.hl(108, 49, 14, BRASS.hi);                                          // mässingsskylten
  });
}
// livbojen
function lifeRing() {
  return sprite(240, 30, 24, 24, RED.dk, (S) => {
    const cx = 251.5, cy = 41.5;
    for (let y = 30; y < 54; y++) for (let x = 240; x < 264; x++) {
      const r = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy - 0.5);
      if (r < 5 || r > 10) continue;
      const an = Math.atan2(y - cy, x - cx), seg = Math.floor(((an + Math.PI) / (Math.PI / 2)) + 0.5) % 2;
      const lit = (x - cx) + (y - cy) < -3 && r > 7.5 ? 1 : (x - cx) + (y - cy) > 4 && r > 7 ? -1 : 0;
      const ramp = seg ? [RED.lo, RED.base, RED.hi] : [CREAM.lo, CREAM.base, CREAM.hi];
      S.px(x, y, ramp[lit + 1]);
    }
    for (const [a, b] of [[244, 34], [258, 34], [244, 49], [258, 49]]) { S.px(a, b, 0xd8c8a0); S.px(a + 1, b, 0xb8a47a); }   // repet
  });
}
// nätet med flöten
function paintNet(P) {
  for (let y = 26; y < 58; y++) for (let x = 266; x < 296; x++) {
    const sag = Math.round(Math.sin((x - 266) / 30 * Math.PI) * 3);
    if (y < 26 + sag || y > 54 + (x & 1)) continue;
    if ((x + y) % 5 === 0 || (x - y + 500) % 5 === 0) P.px(x, y, y < 40 ? 0x9a8460 : 0x7a6648, 0.9);
  }
  P.hl(265, 26, 32, 0x7a6648); P.px(265, 25, STEEL.lo); P.px(296, 25, STEEL.lo);
  for (const [fx, fy, c] of [[270, 32, 0xf08a2a], [282, 36, 0x3a9a7a], [292, 31, 0xf08a2a], [276, 46, 0x3a8ab0], [289, 50, 0xf08a2a]]) {
    P.rect(fx - 2, fy - 2, 5, 5, c); P.px(fx - 2, fy - 2, TILE.fog); P.px(fx + 2, fy - 2, TILE.fog); P.px(fx - 2, fy + 2, TILE.fog); P.px(fx + 2, fy + 2, TILE.fog);
    P.px(fx - 1, fy - 1, mix(c, 0xffffff, 0.5)); P.hl(fx - 1, fy + 2, 3, mul(c, 0.7)); P.vl(fx + 2, fy - 1, 3, mul(c, 0.7));
  }
}
// =====================================================================
// HALLENS GOLV (y 62–113): stenplattor, pölar, brunnen, hinken och fisklådorna
// =====================================================================
const PUDDLES = [[34, 104, 16, 5], [140, 96, 22, 6], [236, 108, 13, 4], [316, 84, 18, 5], [92, 76, 10, 3]];
function inPuddle(x, y) {
  for (const [cx, cy, rx, ry] of PUDDLES) {
    if (Math.abs(x - cx) > rx * 1.4 || Math.abs(y - cy) > ry * 1.4) continue;
    const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x, y, 5, 1740) - 0.5) * 0.7;
    if (e < 1) return e;
  }
  return 2;
}
function paintFloor(P) {
  for (let y = 62; y < 114; y++) for (let x = 0; x < 384; x++) {
    const u = x % 16, v = (y - 62) % 10, tx = x >> 4, ty = Math.floor((y - 62) / 10), k = hash(tx, ty, 51);
    let c = k > 0.82 ? STONE.hi : k > 0.35 ? STONE.base : k > 0.1 ? STONE.mid : STONE.lo;
    if (u === 15 || v === 9) c = STONE.fog;
    else if (u === 0 || v === 0) c = mix(c, STONE.hi, 0.6);
    else if (u === 14 || v === 8) c = mul(c, 0.94);
    if (y < 66 && bayer(x, y) < (66 - y) / 4) c = mul(c, 0.8);                                                // väggens skugga
    const e = inPuddle(x, y);
    if (e < 1) {
      c = mix(c, waterColor(x, y, 0.3), 0.62);                                                         // havsvatten med flodens ramp och krusningar
      if (e > 0.72) c = mul(c, 0.9);
    } else if (e < 1.35) c = mul(c, 0.9);                                                                     // den blöta kanten
    P.px(x, y, c);
  }
  // ljuset från lamporna på golvet
  for (const lx of [112, 192, 272]) P.ell(lx, 82, 30, 9, 0xfff4c8, 0.16, 3);
  // golvbrunnen
  area(P, 212, 88, 14, 8, (X, Y, i, j) => (i === 0 || j === 0 ? STEEL.dk : i === 13 || j === 7 ? STEEL.hi : i % 3 === 1 ? STEEL.lo : 0x2e3640));
  for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2, x = Math.round(219 + Math.cos(an) * 10), y = Math.round(92 + Math.sin(an) * 6); P.darken(x, y, 1, 1, 0.88); }
  // isbitar och en tappad räka
  for (const [x, y] of [[124, 108], [128, 110], [202, 106], [266, 110], [50, 92], [306, 102]]) { P.rect(x, y, 2, 2, ICE[1]); P.px(x, y, 0xffffff); P.px(x + 1, y + 1, ICE[3]); }
  spr(P, 176, 108, ['.rr.', 'rRrr', '..rr'], { r: 0xe07a6a, R: 0xffb0a0 });
  // skuggor under sakerna som står på golvet
  P.ell(27, 101, 11, 3, SHADOW, 0.4, 3);
  P.ell(346, 112, 28, 3, SHADOW, 0.42, 3);
}
function bucket() {
  return sprite(8, 70, 28, 33, 0x3a2a10, (S) => {
    // moppen lutad mot väggen
    S.line(28, 72, 20, 92, WOOD.base); S.line(29, 72, 21, 92, WOOD.lo);
    // hinken: gul plast med ramp
    area(S, 12, 88, 20, 13, (X, Y, i, j) => {
      const ins = j < 3 ? 0 : Math.floor((j - 3) / 4);
      if (i < ins || i > 19 - ins) return null;
      if (j === 0) return 0xfbe880;
      if (j < 3) return i < 2 || i > 17 ? 0xd8aa28 : 0x4a7a90;                                                 // kanten och vattnet
      const s = (i - ins) / (19 - 2 * ins);
      return s < 0.25 ? 0xfbe070 : s < 0.75 ? 0xf2c838 : 0xc89a20;
    });
    S.px(15, 89, 0x9ac4dc); S.px(24, 90, 0x9ac4dc);
    for (let i = 0; i < 6; i++) S.px(19 + i, 86 + (i < 2 || i > 3 ? 0 : -1), 0xa8a8b0);                       // moppens huvud
    S.rect(18, 87, 8, 2, 0xd8d0b8); S.px(18, 87, 0xf4f0e0);
    S.line(12, 90, 9, 84, STEEL.mid); S.line(31, 90, 34, 84, STEEL.mid); S.line(9, 84, 34, 84, STEEL.mid);  // bygeln
  });
}
function crates() {
  return sprite(324, 78, 58, 36, 0x16304a, (S) => {
    const crate = (x0, y0, w, h, top) => {
      area(S, x0, y0, w, h, (X, Y, i, j) => {
        if (j === 0) return 0x7ab0e8;
        if (i === 0) return 0x5a94d8;
        if (i === w - 1 || j === h - 1) return 0x24538e;
        if (j === 1 && top) return 0x3a74b8;
        if (Math.abs(i - (w >> 1)) < 4 && j > 3 && j < 6) return 0x1e4478;                                  // handtaget
        return j % 5 === 4 ? 0x2e64a8 : 0x3a7bd0;
      });
    };
    crate(326, 100, 52, 12, false);
    crate(328, 88, 48, 12, false);
    // islagret i den översta lådan med sill
    area(S, 329, 82, 46, 6, (X, Y, i, j) => (j === 5 ? 0x2e64a8 : i === 0 ? 0x5a94d8 : i === 45 ? 0x24538e : iceAt(X, Y, 1)));
    for (const [fx, fy] of [[332, 82], [344, 83], [356, 81], [364, 84]]) fishSide(S, fx, fy, 10, 3, SILL);
  });
}

// =====================================================================
// DISKEN (y 114–131) och BAKOM DISKEN (y 132–169)
// =====================================================================
function paintCounter(P) {
  area(P, 0, 114, 384, 11, (X, Y, i, j) => {
    if (j === 0) return STEEL.hi;
    if (j === 10) return STEEL.lo;
    if (j === 3 || j === 7) return mix(STEEL.base, STEEL.hi, 0.45);                                         // borstat stål
    return STEEL.base;
  });
  area(P, 0, 125, 384, 6, (X, Y, i, j) => {
    if (j === 0) return STEEL.dk;
    if (X % 64 === 0) return STEEL.dk;
    if (X % 64 === 1) return STEEL.mid;
    return j === 5 ? STEEL.dk : STEEL.lo;
  });
  for (let x = 32; x < 384; x += 64) { P.px(x, 127, STEEL.base); P.px(x, 129, STEEL.base); }
}
function counterThings() {
  return sprite(4, 104, 316, 22, 0x2a2430, (S) => {
    // omslagspappret på rulle
    area(S, 8, 111, 34, 7, (X, Y, i, j) => (j === 0 ? CREAM.hi : j < 4 ? CREAM.base : j < 6 ? CREAM.lo : 0xc8c0a8));
    for (const x of [6, 42]) { S.rect(x, 112, 2, 5, RED.base); S.px(x, 112, RED.hi); S.px(x + 1, 116, RED.lo); }
    area(S, 14, 118, 22, 3, (X, Y, i, j) => (j === 0 ? CREAM.base : CREAM.lo));                               // ett avrivet ark
    // skärbrädan med en hel lax och kniven
    area(S, 112, 112, 40, 9, (X, Y, i, j) => (j === 0 || i === 0 ? WOOD.hi : j === 8 || i === 39 ? WOOD.lo : (j === 4 ? mix(WOOD.base, WOOD.lo, 0.4) : WOOD.base)));
    fishSide(S, 116, 113, 24, 6, LAX);
    S.hl(143, 114, 7, STEEL.hi); S.hl(143, 115, 7, STEEL.mid); S.rect(150, 114, 4, 2, WOOD.dk);
    // citronerna i en skål
    area(S, 232, 116, 18, 4, (X, Y, i, j) => (Math.abs(i - 8.5) > 9 - j * 1.5 ? null : j === 0 ? STEEL.hi : j === 3 ? STEEL.lo : STEEL.base));
    for (const [lx, ly] of [[235, 112], [240, 111], [245, 112]]) { S.rect(lx, ly, 4, 4, LEMON.base); S.px(lx, ly, LEMON.hi); S.px(lx + 1, ly, LEMON.hi); S.px(lx + 3, ly + 3, LEMON.lo); S.px(lx + 2, ly + 3, LEMON.lo); }
    // dillen i en burk
    area(S, 258, 112, 6, 8, (X, Y, i, j) => (i === 0 ? 0xdcecf4 : i === 5 ? 0x8ab0c4 : j === 0 ? 0xcfe2ee : 0xb4d2e2));
    for (const [a, b] of [[257, 108], [259, 106], [261, 107], [263, 105], [265, 108], [260, 110], [262, 109]]) { S.px(a, b, DILL.base); S.px(a, b + 1, DILL.lo); S.px(a + 1, b, DILL.hi); }
    // ringklockan
    spr(S, 296, 113, ['...p...', '...b...', '..hbb..', '.hbbbl.', '.hbbbl.', 'lllllll', '.sssss.'], { p: BRASS.lo, b: BRASS.base, h: BRASS.hi, l: BRASS.lo, s: STEEL.lo });
  });
}
function paintBack(P) {
  // trätrallen: brädor på tvären med springor, skarvar på olika ställen
  for (let y = 131; y < 165; y++) for (let x = 0; x < 384; x++) {
    const row = Math.floor((y - 131) / 5), v = (y - 131) % 5, off = (hash(row, 3, 61) * 60) | 0, b = Math.floor((x + off) / 72), k = hash(b, row, 62);
    let c = k > 0.8 ? mix(WOOD.base, WOOD.hi, 0.5) : k > 0.25 ? WOOD.base : mix(WOOD.base, WOOD.lo, 0.5);
    if (v === 4) c = WOOD.gap;
    else if (v === 0) c = mix(c, WOOD.hi, 0.6);
    else if (v === 3) c = mix(c, WOOD.lo, 0.6);
    if ((x + off) % 72 === 0 && v !== 4) c = WOOD.dk;
    if ((x + off) % 72 === 4 && v === 2) c = WOOD.dk;                                                          // spiken
    if (y < 135 && bayer(x, y) < (135 - y) / 4) c = mul(c, 0.7);                                               // diskens skugga
    P.px(x, y, c);
  }
  // rännan med galler framför isdisken
  area(P, 0, 165, 384, 5, (X, Y, i, j) => (j === 0 ? STEEL.lo : j === 4 ? STEEL.dk : X % 3 === 0 ? STEEL.dk : j === 1 ? STEEL.base : STEEL.mid));
  // blöta fläckar på trallen
  for (const [cx, cy, rx] of [[96, 150, 14], [232, 158, 10], [176, 140, 8]]) for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / 3.5) ** 2 + (vnoise(x, y, 4, 1750) - 0.5) * 0.6 < 1 && (y - 131) % 5 !== 4) P.px(x, y, mul(P.get(x, y), 0.82));
  }
  // skuggor: slangvindan, frigolitlådan, vågens bord
  P.ell(28, 162, 14, 3, SHADOW, 0.42, 3);
  P.ell(60, 164, 12, 2.5, SHADOW, 0.4, 3);
  P.ell(346, 169, 30, 2.5, SHADOW, 0.45, 3);
}
function hoseAndBox() {
  return sprite(4, 136, 62, 30, 0x16301e, (S) => {
    // slangvindan: grön slang i varv, en röd ratt
    for (let y = 138; y < 164; y++) for (let x = 6; x < 34; x++) {
      const r = Math.hypot(x - 19.5, (y - 151) * 1.15);
      if (r > 12.5 || r < 3) continue;
      const ring = Math.floor(r) % 3, lit = (x - 19.5) + (y - 151) < -4;
      S.px(x, y, ring === 2 ? 0x1e5a2e : lit ? 0x6ac06a : ring === 0 ? 0x3a9a48 : 0x2e7a3a);
    }
    S.rect(18, 149, 4, 4, RED.base); S.px(18, 149, RED.hi); S.px(21, 152, RED.lo);
    S.line(30, 158, 38, 163, 0x2e7a3a); S.line(30, 159, 38, 164, 0x1e5a2e);
    // frigolitlådan med is
    area(S, 42, 150, 22, 13, (X, Y, i, j) => {
      if (j < 4) return i === 0 || i === 21 || j === 0 ? 0xf8f8f4 : iceAt(X, Y, 1);
      return i === 0 ? 0xf8f8f4 : i === 21 || j === 12 ? 0xc8c8c0 : j === 4 ? 0xb8b8b0 : 0xe8e8e2;
    });
    S.rect(46, 156, 12, 3, 0xd8382e); S.hl(46, 156, 12, 0xe8645a);                                          // tejpen med märket
  });
}
// vågen på sitt stålbord: röd emalj, krämvit tavla med skala, mässingsskylt, skålen
function scale(V) {
  const { x: cx, y: cy, r } = V;
  return sprite(cx - r - 14, cy - r - 3, 2 * r + 30, r + 22, RED.dk, (S) => {
    // bordet
    area(S, cx - 28, cy + 11, 57, 4, (X, Y, i, j) => (j === 0 ? STEEL.hi : j === 3 ? STEEL.lo : STEEL.base));
    for (const lx of [cx - 25, cx + 24]) { S.rect(lx, cy + 15, 2, 3, STEEL.lo); S.px(lx, cy + 15, STEEL.mid); }
    // tavlan och ramen (halvcirkel)
    for (let y = cy - r - 1; y <= cy; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r + 1) continue;
      let c;
      if (d >= r - 2) {                                                                                         // emaljramen
        const lit = (x - cx) * 0.7 + (y - cy) < -r * 0.55;
        c = d >= r + 0.4 ? RED.lo : lit ? RED.hi : (x - cx) > r * 0.5 ? RED.lo : RED.base;
      } else if (d >= r - 3) c = (x - cx) + (y - cy) < 0 ? CREAM.lo : CREAM.base;                                // tavlans skugga under ramen
      else c = CREAM.hi;
      S.px(x, y, c);
    }
    for (let k = 0; k <= 10; k++) {                                                                            // skalan
      const an = Math.PI + k / 10 * Math.PI, big = k % 2 === 0;
      for (let rr = r - (big ? 6 : 5); rr <= r - 5; rr++) S.px(Math.round(cx + Math.cos(an) * rr), Math.round(cy + Math.sin(an) * rr), big ? 0x3a2e2a : 0x9a8a7a);
    }
    // foten: emaljlist, mässingsskylt, halsen och skålen
    area(S, cx - r - 2, cy, 2 * r + 5, 4, (X, Y, i, j) => (j === 0 ? RED.hi : j === 3 ? RED.lo : RED.base));
    S.rect(cx - 5, cy + 1, 11, 2, BRASS.base); S.hl(cx - 5, cy + 1, 11, BRASS.hi);
    area(S, cx - 3, cy + 4, 7, 4, (X, Y, i) => (i === 0 ? STEEL.hi : i === 6 ? STEEL.lo : STEEL.base));
    area(S, cx - 16, cy + 8, 33, 3, (X, Y, i, j) => (j === 0 ? (i < 4 ? STEEL.hi : STEEL.hi) : j === 1 ? STEEL.base : STEEL.lo));
  });
}

// =====================================================================
// ISDISKEN (y 170–215): krossad is, stålbrickorna, dill och citron, emaljfronten
// =====================================================================
function paintDisplay(P, LADA) {
  area(P, 0, 170, 384, 4, (X, Y, i, j) => [STEEL.hi, STEEL.base, STEEL.lo, STEEL.dk][j]);
  for (let y = 174; y < 206; y++) for (let x = 0; x < 384; x++) {
    let c = iceAt(x, y);
    if (y < 176) c = mul(c, 0.86);                                                                            // kantens skugga på isen
    P.px(x, y, c);
  }
  for (let i = 0; i < 6; i++) {
    const L = LADA(i);
    P.darken(L.x + 1, L.y + L.h, L.w, 1, 0.84); P.darken(L.x + L.w, L.y + 1, 1, L.h, 0.84);                   // brickans skugga i isen
    area(P, L.x, L.y, L.w, L.h, (X, Y, a, b) => {
      if (b === 0 || a === 0) return STEEL.hi;
      if (b === L.h - 1 || a === L.w - 1) return STEEL.lo;
      if (b === 1 || a === 1) return ICE[3];                                                                  // brickans kant skuggar isen
      return iceAt(X, Y, 1);
    });
  }
  // dill och citronklyftor mellan lådorna och längs fronten
  const sprig = (x, y) => spr(P, x - 1, y, ['h.h.h', '.hbb.', 'b.b.l', '.bbl.', 'l.l.l', '..l..'], { h: DILL.hi, b: DILL.base, l: DILL.lo });
  const lemon = (x, y) => { P.hl(x + 1, y, 3, LEMON.hi); P.hl(x, y + 1, 5, LEMON.base); P.hl(x, y + 2, 5, LEMON.lo); P.px(x + 2, y + 1, 0xfff6c0); P.hl(x + 1, y + 3, 3, 0xe8e4d0); };
  for (let i = 0; i < 5; i++) { const L = LADA(i), gx = L.x + L.w; sprig(gx + 1, 178); lemon(gx, 186); sprig(gx + 1, 193); }
  for (let x = 12; x < 368; x += 21) { if (hash(x, 5, 71) > 0.5) lemon(x, 200); else sprig(x + 1, 199); }
  // fronten: stålkant, blå emalj, prisklämmor
  area(P, 0, 206, 384, 10, (X, Y, i, j) => (j === 0 ? STEEL.hi : j === 1 ? STEEL.base : j === 2 ? BLUE.hi : j < 6 ? BLUE.base : j === 6 ? BLUE.lo : j === 7 ? STEEL.lo : STEEL.dk));
  for (let i = 0; i < 6; i++) { const L = LADA(i), mx = L.x + (L.w >> 1); P.rect(mx - 4, 209, 9, 3, CREAM.base); P.hl(mx - 4, 209, 9, CREAM.hi); P.hl(mx - 2, 210, 5, 0x9a8a7a); }
}

// =====================================================================
export function paintFiskHall(FW, FH, { LADA, VAG }) {
  const P = new Pix(FW, FH);
  paintWall(P);
  paintWindow(P, 20, 3);
  paintWindow(P, 300, 14);
  for (const lx of [112, 192, 272]) paintLamp(P, lx, lx === 192 ? 2 : 6);
  paintBoard(P);
  paintNet(P);
  paintFloor(P);
  paintCounter(P);
  paintBack(P);
  paintDisplay(P, LADA);
  const cv = P.flush(), ctx = cv.getContext('2d');
  // (sakerna står minst 8 punkter från kanterna: på telefonen fortsätter banden på sidorna väggens och golvets mönster)
  for (const [s, dx] of [[plaque(), 0], [lifeRing(), 0], [bucket(), 5], [crates(), -6], [counterThings(), 6], [hoseAndBox(), 8], [scale(VAG), 0]]) ctx.drawImage(s.img, s.x + dx, s.y);
  return cv;
}
