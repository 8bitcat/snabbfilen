// Villaområdets och Villaparkens markdetaljer (omritade i Landets kvalitet, Carl 2026-12-21: «gör om allting så
// det blir fint»). Pennorna målar i ground.js buffert via pen = { put, get, shade } (världskoordinater).
// Samma hantverk som nya Landet (js/landet/karta.js): platta ytor med en ramp på 3–5 toner, ljuset uppifrån
// vänster (ljus överkant/vänsterkant, mörk underkant/högerkant), skugga under det som står på marken, inget brus.
import { mix, mul, hash, bayer } from '../core/floor-pix.js';

export function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const inR = (x, y, r) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3];

// ramperna (mörk → ljus)
export const GRASV = [0x2f6428, 0x3f7a32, 0x4c8c3a, 0x5a9e44, 0x6aae4c, 0x84c45c];   // klippt gräsmatta
const SOIL = [0x3a2618, 0x4e3420, 0x64442a, 0x7a5636, 0x906a44];                      // mull
const BUX = [0x173a1c, 0x22502a, 0x2e6a36, 0x48884a, 0x6aa65e];                       // buxbomskanten
const LEAF = [0x24521c, 0x387628, 0x52983a, 0x72b24c];                                // bladen i rabatterna
const SAND = [0xb89e72, 0xcbb287, 0xdac59a, 0xe6d4ac, 0xf0e2c0];
const GRUS = [0x8a7a5c, 0xa69472, 0xbcaa86, 0xd0c09c, 0xe4d8b8];
const SLAB = [0x8e8878, 0xa8a292, 0xbeb8a8, 0xd0cabb, 0xe2ddd0];                      // kalksten
const WOOD = [0x4a2e18, 0x6a4424, 0x8a5c32, 0xa87842, 0xc49458];
const BLOM = [   // [blomma, blommans skugga, ljus mitt]
  [0xe0383c, 0xa82228, 0xff8a7a], [0xf06aa0, 0xc0487c, 0xffc0d8], [0xf6f2e6, 0xc8c2b4, 0xf2c830],
  [0xf0c030, 0xc08a1a, 0xfff08a], [0x9a5ad8, 0x6a3aa8, 0xd0a8f8], [0xf08a2a, 0xc0601a, 0xffc070], [0x5a8ae0, 0x3a5ab0, 0xb0d0ff],
];

// ---------- gräsmattans detaljer: strån, klöverfläckar, tusenskönor och maskrosor ----------
// ok(x, y) = gräs här. o.strå (andel), o.klöver, o.blommor (täthet), o.äng (vippor och smörblommor)
export function grassDeko(pen, r, ok, seed, o = {}) {
  const { put } = pen, G = GRASV;
  const stra = o.stra ?? 0.04, blom = o.blommor ?? 0.002, klo = o.klover ?? 0.03;
  for (let y = r[1] + 3; y < r[3] - 1; y++) for (let x = r[0] + 1; x < r[2] - 2; x++) {
    if (!ok(x, y) || !ok(x, y - 3)) continue;
    const h = hash(x, y, seed + 10);
    if (h < stra) {                                                              // strå: mörk fot, ljus topp, lutar ibland
      const lean = hash(x, y, seed + 11) < 0.3 ? -1 : hash(x, y, seed + 11) > 0.7 ? 1 : 0;
      put(x, y, G[1]); put(x, y - 1, G[3]); put(x + lean, y - 2, G[hash(x, y, seed + 12) > 0.6 ? 5 : 4]);
      if (o.ang && hash(x, y, seed + 13) > 0.55) put(x + lean, y - 3, hash(x, y, seed + 14) > 0.7 ? 0xf6e070 : 0xd8d890);
      continue;
    }
    if (h > 1 - klo && vnoise(x, y, 16, seed + 20) > 0.66 && ok(x + 1, y + 1)) {   // klöver: fyrklöver i två toner
      put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a);
      if (o.kloverblom && hash(x, y, seed + 21) > 0.85) put(x, y - 1, 0xf2e6f0);
      continue;
    }
    const f = hash(x, y, seed + 30);
    if (f > 1 - blom * (vnoise(x, y, 30, seed + 31) > 0.55 ? 3 : 0.6) && ok(x + 1, y + 1)) {
      const q = hash(x, y, seed + 32);
      put(x, y + 1, G[1]);
      if (q < 0.45) { put(x - 1, y, 0xfaf6ec); put(x, y, 0xf2c830); put(x + 1, y, 0xe6e0d0); put(x, y - 1, 0xfaf6ec); }   // tusensköna
      else if (q < 0.7) { put(x, y, 0xf6d23a); put(x + 1, y, 0xc49a22); }                                                  // maskros
      else if (q < 0.85) { put(x, y, 0xe07aa2); put(x + 1, y, 0xb85a88); }                                                 // rödklöver
      else { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }                                                               // blåklocka
    }
  }
}

// ---------- kanten mot gräset: en mörk rand (kantskärning) och gräsets skugga över ytan ----------
export function lawnEdge(pen, r, isLawn) {
  const { shade } = pen;
  for (let x = r[0]; x < r[2]; x++) { if (isLawn(x, r[1] - 1)) shade(x, r[1], 0.8); if (isLawn(x, r[3])) shade(x, r[3] - 1, 0.9); }
  for (let y = r[1]; y < r[3]; y++) { if (isLawn(r[0] - 1, y)) shade(r[0], y, 0.82); if (isLawn(r[2], y)) shade(r[2] - 1, y, 0.92); }
}

// ---------- grusgång: krattat grus i ramp med småsten (ljus sida uppe till vänster) ----------
export function gravelPx(x, y, seed) {
  const v = vnoise(x, y, 14, seed);
  let c = GRUS[v < 0.42 ? 2 : 3];
  const h = hash(x, y, seed + 2);
  if (h > 0.972) c = GRUS[4];                                                      // sten i solen
  else if (hash(x - 1, y - 1, seed + 2) > 0.972) c = GRUS[1];                      // stenens skugga
  else if (h < 0.012) c = GRUS[1];
  return c;
}

// ---------- kalkstensplattor i halvförband (gräs i fogarna) ----------
export function slabPx(x, y, r, seed) {
  const row = Math.floor((y - r[1]) / 6), ox = row & 1 ? 5 : 0, col = Math.floor((x - r[0] + ox) / 10);
  const ly = (y - r[1]) % 6, lx = (x - r[0] + ox) % 10;
  if (ly === 5 || lx === 9) return hash(x, y, seed + 7) > 0.55 ? GRASV[2] : GRASV[1];
  const t = hash(col, row, seed) > 0.5 ? 1 : 0;                                    // två sorters sten
  if (ly === 0 || lx === 0) return SLAB[3 + t];
  if (ly === 4 || lx === 8) return SLAB[1 + t];
  return SLAB[2 + t];
}

// ---------- sandlådan/lekplatsens sand: ramp med små gropar, trä-sarg med skugga in över sanden ----------
export function sandPit(pen, r, seed, sarg = true) {
  const { put, shade } = pen;
  for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) {
    const emb = vnoise(x, y, 2.8, seed + 2) - vnoise(x + 0.7, y + 1.5, 2.8, seed + 2);
    const n = vnoise(x, y, 30, seed) * 0.5 + vnoise(x, y, 7, seed + 1) * 0.2 + emb * 0.55 + 0.18;
    let c = SAND[n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4];
    if (hash(x, y, seed + 3) > 0.985) c = SAND[4];
    put(x, y, c);
  }
  // fotspår och krattspår i sanden
  for (let k = 0; k < 14; k++) {
    const fx = r[0] + 6 + Math.floor(hash(k, 1, seed) * (r[2] - r[0] - 12)), fy = r[1] + 6 + Math.floor(hash(k, 2, seed) * (r[3] - r[1] - 12));
    put(fx, fy, SAND[1]); put(fx + 1, fy, SAND[1]); put(fx, fy + 1, SAND[0]); put(fx + 1, fy - 1, SAND[3]);
  }
  if (!sarg) return;
  for (let x = r[0] - 2; x < r[2] + 2; x++) {
    put(x, r[1] - 2, WOOD[4]); put(x, r[1] - 1, WOOD[2]);                           // övre sargen
    put(x, r[3], WOOD[3]); put(x, r[3] + 1, WOOD[1]);                               // nedre sargen
    if (x >= r[0] && x < r[2]) { shade(x, r[1], 0.8); if (bayer(x, r[1] + 1) < 0.5) shade(x, r[1] + 1, 0.88); }
    shade(x + 1, r[3] + 2, 0.78);
    if (((x - r[0]) % 24) === 23) { put(x, r[1] - 1, WOOD[0]); put(x, r[3] + 1, WOOD[0]); }
  }
  for (let y = r[1] - 2; y < r[3] + 2; y++) {
    put(r[0] - 2, y, WOOD[4]); put(r[0] - 1, y, WOOD[2]);
    put(r[2], y, WOOD[2]); put(r[2] + 1, y, WOOD[0]);
    if (y >= r[1] && y < r[3]) shade(r[0], y, 0.84);
    shade(r[2] + 2, y + 1, 0.82);
  }
}

// ---------- rabatt: mull i ramp, buxbomskant runt om (ljus uppe till vänster), plantor i små tuvor med blommor ----------
// kind 'oval' (cx, cy, rx, ry) eller 'rect' ([x0, y0, x1, y1]). o.farger = index i BLOM, o.plantor = täthet, o.kant 'bux' | 'sten'
export function flowerBed(pen, shape, seed, o = {}) {
  const { put, shade } = pen;
  const oval = shape.length === 4 && o.oval;
  const [a, b, c, d] = shape;
  const box = oval ? [Math.floor(a - c) - 2, Math.floor(b - d) - 2, Math.ceil(a + c) + 3, Math.ceil(b + d) + 3] : [a - 2, b - 2, c + 2, d + 2];
  const t = (x, y) => (oval ? Math.hypot((x + 0.5 - a) / c, (y + 0.5 - b) / d) : Math.max(Math.abs(x + 0.5 - (a + c) / 2) / ((c - a) / 2), Math.abs(y + 0.5 - (b + d) / 2) / ((d - b) / 2)));
  const ins = (x, y) => t(x, y) < 1;
  const edgeW = oval ? 2.2 / Math.min(c, d * 2) : 0;
  const kant = o.kant || 'bux';
  // skuggan under kanten (söder och öster)
  for (let y = box[1]; y < box[3] + 2; y++) for (let x = box[0]; x < box[2] + 2; x++) if (!ins(x, y) && ins(x - 1, y - 2) && bayer(x, y) < 0.75) shade(x, y, 0.8);
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) {
    if (!ins(x, y)) continue;
    const ring = !ins(x - 2, y) || !ins(x + 2, y) || !ins(x, y - 1) || !ins(x, y + 1) || (oval && t(x, y) > 1 - edgeW);
    if (ring) {
      const top = !ins(x, y - 1) || !ins(x - 2, y), bot = !ins(x, y + 1) || !ins(x + 2, y);
      if (kant === 'sten') put(x, y, top ? SLAB[4] : bot ? SLAB[1] : ((x + y) % 5 === 0 ? SLAB[1] : SLAB[3]));
      else put(x, y, top ? BUX[4] : bot ? BUX[1] : (hash(x, y, seed) > 0.6 ? BUX[3] : BUX[2]));
      continue;
    }
    const v = vnoise(x, y, 4, seed + 1);
    put(x, y, SOIL[v < 0.3 ? 1 : v < 0.7 ? 2 : 3]);
    if (!ins(x, y - 2)) put(x, y, SOIL[0]);                                       // kanten skuggar mullen
  }
  // plantorna: tuvor (3 × 3 blad, ljus uppe till vänster) med 1–3 blommor ovanpå
  const far = o.farger || [0, 1, 2];
  const step = o.tat ? 4 : 5;
  for (let y = box[1] + 3; y < box[3] - 1; y += 3) for (let x = box[0] + 2 + ((y >> 1) & 1) * 2; x < box[2] - 2; x += step) {
    const px = x + Math.floor(hash(x, y, seed + 2) * 2), py = y;
    if (!ins(px - 2, py) || !ins(px + 2, py) || !ins(px, py - 2) || !ins(px, py + 2)) continue;
    if (hash(px, py, seed + 3) < 0.12) continue;
    put(px - 1, py, LEAF[2]); put(px, py, LEAF[1]); put(px + 1, py, LEAF[0]);
    put(px - 1, py - 1, LEAF[3]); put(px, py - 1, LEAF[2]); put(px + 1, py - 1, LEAF[1]);
    put(px, py + 1, LEAF[0]);
    const B = BLOM[far[Math.floor(hash(px, py, seed + 4) * far.length)]];
    put(px, py - 2, B[0]); put(px - 1, py - 2, B[0]); put(px, py - 3, B[2]); put(px + 1, py - 2, B[1]);
    if (hash(px, py, seed + 5) > 0.5) { put(px + 1, py - 1, B[0]); put(px + 2, py - 1, B[1]); }
  }
}

// ---------- kronans skugga på marken: ett rutat (dithrat) skuggband under trädet, lite åt höger ----------
export function crownShadow(pen, x, y, rx, ry, f = 0.8) {
  const { shade } = pen;
  for (let yy = Math.floor(y - ry); yy <= y + ry; yy++) for (let xx = Math.floor(x - rx); xx <= x + rx; xx++) {
    const t = Math.hypot((xx + 0.5 - x) / rx, (yy + 0.5 - y) / ry);
    if (t >= 1) continue;
    if (t < 0.72 || bayer(xx, yy) < 0.5) shade(xx, yy, f);
  }
}

// ---------- tusenskönor och smörblommor tätt på ängen ----------
export function meadowFlowers(pen, r, ok, seed) {
  const { put } = pen;
  for (let y = r[1] + 2; y < r[3] - 2; y++) for (let x = r[0] + 2; x < r[2] - 2; x++) {
    if (!ok(x, y) || hash(x, y, seed) < 0.988) continue;
    const q = hash(x, y, seed + 1), B = BLOM[q < 0.35 ? 2 : q < 0.6 ? 3 : q < 0.75 ? 4 : q < 0.88 ? 0 : 6];
    put(x, y + 1, GRASV[1]); put(x, y, B[0]); put(x + 1, y, B[1]); put(x, y - 1, B[2]);
  }
}
export { inR, SLAB, SOIL, BUX };
