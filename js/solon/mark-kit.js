// 🖌️ SOLÖNS MARKPENNOR – samma teknik som nya Landet (js/landet/karta.js, v0.196.0) och stadens mark (js/city/ground.js):
// brus i flera skalor i stället för salt-och-peppar, tonramper med 4–6 platta toner, och allt skrivs rakt i bildbufferten
// (put/get/shade/blend på den aktiva bilden, use(P) väljer bild). Funktionerna är kopior av Landets (de är inte exporterade
// där) så att Solön ritas i exakt samma stil: gräset, sanden, gruset, fältstenarna och tuvorna.
import { mix, mul, hash, bayer } from '../core/floor-pix.js';

let D = null, GW = 0, GH = 0;
export const use = (P) => { D = P.d; GW = P.w; GH = P.h; };
export function put(x, y, c) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255;
}
export function get(x, y) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return 0;
  const i = (y * GW + x) << 2;
  return (D[i] << 16) | (D[i + 1] << 8) | D[i + 2];
}
export function shade(x, y, f) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  if (!D[i + 3]) return;
  D[i] *= f; D[i + 1] *= f; D[i + 2] *= f;
}
export const blend = (x, y, c, a) => { const g = get(x, y); if (g || a >= 1) put(x, y, mix(g, c, a)); };
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// samma brus, men minns senaste rutan (marken målas rad för rad, så de flesta punkter delar ruta med den förra)
export function cn(s, seed) {
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; a = hash(ix, iy, seed); b = hash(ix + 1, iy, seed); c = hash(ix, iy + 1, seed); d = hash(ix + 1, iy + 1, seed); }
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
export function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}
export const pick = (a, v) => a[Math.max(0, Math.min(a.length - 1, v | 0))];

// ---------- material (Landets ramper, mörk → ljus) ----------
export const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];      // stadens parkgräs
export const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
export const STONE = [0x9a968c, 0xa8a296, 0x8c8c88, 0xb0a898, 0x8e8478];
export const EARTH = [0x5a462e, 0x705a3a, 0x867048, 0x988258, 0xac9668];
export const WAT = [0x245a80, 0x2f6f9a, 0x3d86b6, 0x55a0cc, 0x7cbee0, 0xc4e8f4];
// strandsanden: varmare och ljusare än Landets grus-sand (fem toner, ljusast överst på vindvågorna)
export const BSAND = [0xb8965e, 0xd0b07a, 0xe2c794, 0xeed8a8, 0xf8eac4];
export const VSAND = [0x8e7450, 0xa88c62, 0xbca076, 0xcdb388];                        // våt sand vid vattnet
// trä (bryggan och spängerna): fem toner, gråblekt av sol och salt
export const PLANKA = [0x4a3220, 0x6e4c30, 0x92693e, 0xb08452, 0xcaa06a];

// gräs: fläckigt i flera skalor, små tuvor med ljus ovansida (Landets grassPx, sort 0 och 1)
const gA = cn(30, 101), gB = cn(30 / 2.3, 102), gC = cn(30 / 5.1, 103), gD = cn(9, 102), gE = cn(3.4, 105), gF = cn(3.4, 105), gG = cn(11, 151), gJ = cn(90, 160);
export function grassPx(x, y, bias, sort, tuv = 0.85) {
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = (gA(x, y) * 0.58 + gB(x, y) * 0.28 + gC(x, y) * 0.14) * 0.6 + gD(x, y) * 0.24 + emb * tuv + (hash(x, y, 103) - 0.5) * 0.12 + 0.08 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
  if (sort === 1) c = mix(c, 0x9aa850, 0.2 + gG(x, y) * 0.2);
  else { const dry = gJ(x, y); if (dry > 0.55) c = mix(c, 0x9aa850, (dry - 0.55) * 0.6); }
  return c;
}
// sand med ramp: mjuka fläckar och små gropar med ljus kant (ingen brusmatta)
const sA = cn(34, 61), sB = cn(34 / 2.3, 62), sC = cn(7, 63), sE = cn(2.8, 64), sF = cn(2.8, 64);
export function sandIdx(x, y, bias = 0, tuv = 0.55) {
  const emb = sE(x, y) - sF(x + 0.7, y + 1.5);
  const n = (sA(x, y) * 0.66 + sB(x, y) * 0.34) * 0.5 + sC(x, y) * 0.22 + emb * tuv + (hash(x, y, 65) - 0.5) * 0.06 + 0.16 + bias;
  return n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4;
}
export const sandPx = (x, y, ramp, bias = 0, tuv = 0.55) => mul(ramp[Math.min(ramp.length - 1, sandIdx(x, y, bias, tuv))], 0.98 + hash(x, y, 66) * 0.03);
// ett bandindex med smal dithrad övergång (platta band, ingen gradient): v = 0..n-1
export function band(v, x, y) { const i = Math.floor(v), f = v - i; return f > 0.7 && bayer(x, y) < (f - 0.7) / 0.3 ? i + 1 : i; }
export function gravel(x, y, base, seed) {
  let c = mul(mix(base, mul(base, 1.1), vnoise(x, y, 7, seed)), 0.94 + hash(x, y, seed + 1) * 0.1);
  const h = hash(x, y, seed + 2);
  if (h > 0.93) c = [0xe8dcc0, 0xd4c4a4, 0xa89478, 0x9a948a][(hash(x, y, seed + 3) * 4) | 0];
  else if (hash(x, y - 1, seed + 2) > 0.93) c = mul(c, 0.8);
  else if (h < 0.05) c = mul(c, 0.82);
  return c;
}
// fältsten: rund, ljus uppe till vänster, skugga nere till höger
export function stone(cx, cy, rx, ry, base, seed, sh = true) {
  if (sh) for (let x = Math.floor(cx - rx) + 1; x <= Math.ceil(cx + rx); x++) { shade(x, Math.round(cy + ry), 0.7); if (bayer(x, 0) < 0.5) shade(x, Math.round(cy + ry) + 1, 0.86); }
  ellipse(cx, cy, rx, ry, (x, y, t) => {
    const l = -((x + 0.5 - cx) / rx) * 0.55 - ((y + 0.5 - cy) / ry) * 0.75 + (hash(x, y, seed) - 0.5) * 0.3;
    let c = l > 0.5 ? mix(base, 0xfff8ec, 0.38) : l > 0.05 ? mix(base, 0xfff8ec, 0.12) : l > -0.45 ? mul(base, 0.84) : mul(base, 0.62);
    if (t > 0.8 && l < 0) c = mul(c, 0.82);
    put(x, y, c);
  });
}
export function tuft(x, y, s, big = false) {
  put(x, y, WEED[0]); put(x, y - 1, WEED[1]);
  if (hash(x, y, s) > 0.4) put(x - 1, y - 1, WEED[2]);
  if (hash(x, y, s + 1) > 0.5) put(x + 1, y - 2, WEED[2]);
  if (big) { put(x - 1, y - 2, WEED[1]); put(x, y - 3, WEED[3]); put(x + 1, y - 1, WEED[2]); put(x + 2, y - 2, WEED[1]); put(x - 2, y - 1, WEED[2]); }
  if (hash(x, y, s + 2) > 0.86) put(x, y - (big ? 4 : 2), 0xf2d23a);
}
// strandråg: en tuva grågröna strån som böjer sig i vinden, mörk fot och ljusa toppar, skugga snett ner till höger
const RAG = [0x4e6a3a, 0x6a8a4c, 0x8aa868, 0xaec488, 0xd0dca8];
export function strandrag(x, y, s, n = 5) {
  for (let k = 0; k <= n + 2; k++) shade(x - 1 + k, y + 1, 0.86);
  for (let j = 0; j < n; j++) {
    const dx = Math.round((hash(j, s, 1) - 0.5) * 6), h = 4 + ((hash(j, s, 2) * 6) | 0), lean = hash(j, s, 3) > 0.35 ? 1 : -1;
    for (let q = 0; q < h; q++) {
      const u = q / h, xx = x + dx + (u > 0.55 ? lean : 0) + (u > 0.85 ? lean : 0);
      put(xx, y - q, RAG[q === 0 ? 0 : u < 0.35 ? 1 : u < 0.7 ? 2 : u < 0.9 ? 3 : 4]);
    }
  }
}
// en snäcka (musslor och strandsnäckor), ljus uppe till vänster och en skuggpixel under
export function snacka(x, y, typ) {
  if (typ === 0) { put(x, y, 0xfce4dc); put(x + 1, y, 0xf0bcb0); put(x, y + 1, 0xe8a898); put(x + 1, y + 1, 0xc88878); shade(x + 2, y + 1, 0.8); shade(x, y + 2, 0.85); shade(x + 1, y + 2, 0.85); }   // rosa hjärtmussla
  else if (typ === 1) { put(x, y, 0x5a6a8a); put(x + 1, y, 0x3a4868); put(x + 2, y + 1, 0x2a3450); put(x, y + 1, 0x4a5878); put(x + 1, y + 1, 0x3a4868); shade(x + 1, y + 2, 0.8); shade(x + 2, y + 2, 0.8); }   // blåmussla
  else if (typ === 2) { put(x, y, 0xfff8ec); put(x + 1, y, 0xe8dcc4); put(x + 1, y - 1, 0xfff8ec); shade(x + 2, y, 0.82); shade(x + 1, y + 1, 0.82); }   // vit strandsnäcka
  else { put(x, y, 0xe8c890); put(x + 1, y, 0xc8a060); put(x + 2, y, 0xa87840); put(x + 1, y - 1, 0xf4dcb0); shade(x + 1, y + 1, 0.8); shade(x + 2, y + 1, 0.8); }   // gul snäcka
}
