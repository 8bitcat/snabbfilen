// LANDET – kartan och marken (Carl 2026-10-02: "bygga ut staden så att vi har landet längre ut och att
// man går förbi staket med böljande landskap med kossor och får och en traktor som kör … köpa en gård
// och bli bonde … häst att rida och hoppa runt med på en bana över hinder").
//
// Landet ligger öster om förorten: Pixelgatan fortsätter som LANDSVÄGEN på samma höjd (y 218–276,
// dikesrenar 186–218 och 276–306), så man går rakt ut ur staden förbi ortsskylten. Ett pixelkorn,
// ljuset från sydväst som i staden. Världen är LW × LH; scenen (js/scenes/landet.js) ritar
//   himlen och de bortre kullarna (parallax, drawSky) → marken (paintLand, cachad per ljusläge)
//   → husen/staketen/djuren y-sorterade → ljuset.
// Norr om vägen: kohagen, GÅRDEN (boningshus, ladugård, silo, hönsgård), fårhagen och skogsbrynet.
// Söder om vägen: vetefältet (traktorn plöjer), rapsfältet, bäcken under stenbron, STALLET med
// hästhagen och RIDBANAN med hindren. Busshållplatsen LANDET vid vägen tar en tillbaka till stan.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

export const LW = 2400, LH = 520;
export const L = {
  HORIZON: 92,                      // där kullarna möter det nära landskapet
  VERGE_N: [186, 218], ROAD: [218, 276], VERGE_S: [276, 306],
  LANES: [244, 271],
  BOTTOM: 512,
};
// hagar och fält (rektanglar [x0, y0, x1, y1]); djuren håller sig innanför
export const KOHAGE = [100, 112, 640, 182];
export const FARHAGE = [1250, 112, 1700, 182];
export const HONSGARD = [1140, 150, 1210, 182];
export const VETE = [40, 322, 520, 472];
export const RAPS = [560, 322, 900, 472];
export const HASTHAGE = [1390, 318, 1600, 470];
export const RIDBANA = [1640, 324, 2120, 488];
export const BACK_X = (y) => 982 + Math.round(Math.sin(y / 38) * 16);   // bäckens mitt i x vid höjden y (söder om vägen)
export const BACK_Y0 = 306;
// husen: dörr (x0, x1) och fasaden står på base
export const HUS = {
  gard: { id: 'gard', namn: $t('GÅRDEN'), x: 700, w: 150, base: 186, h: 62, door: { x0: 760, x1: 778 } },
  lada: { id: 'lada', namn: $t('LADUGÅRDEN'), x: 880, w: 170, base: 182, h: 74, door: { x0: 940, x1: 990 } },
  silo: { id: 'silo', x: 1070, w: 28, base: 182, h: 86 },
  stall: { id: 'stall', namn: $t('STALLET'), x: 1110, w: 250, base: 398, h: 66, door: { x0: 1220, x1: 1250 } },
  domartorn: { id: 'domartorn', x: 2130, w: 30, base: 360, h: 50 },
};
export const GRIND = { hage: [1480, 1510], bana: [1660, 1700] };   // grindarna (norrsidan, mot vägen)
export const HALLPLATS = { x: 140, y: 300 };            // busshållplatsen LANDET (södra renen)
export const ORTSSKYLT = { x: 34, y: 212 };              // PIXELSTADEN med rött streck (norra renen)
export const BRO = { x0: 952, x1: 1014 };                // stenbron där bäcken går under vägen
export const SPANG = { x0: 966, x1: 1000, y0: 420, y1: 436 };   // spången över bäcken vid stallet
// ridbanans hinder: x längs banan, typ och färg
export const HINDER = [
  { x: 1720, y: 400, typ: 'bom', c: 0xd8343c }, { x: 1800, y: 372, typ: 'oxer', c: 0x3a7bd5 }, { x: 1880, y: 430, typ: 'mur', c: 0xb85a3a },
  { x: 1960, y: 384, typ: 'bom', c: 0xf0b429 }, { x: 2040, y: 440, typ: 'oxer', c: 0x46a35a },
];
// gånghinder (fotavtryck) som marken vet om – djuren och folket läggs till av scenen
export function landHinder() {
  const o = [];
  const fence = ([x0, y0, x1, y1], gap = null) => {
    // staketen runt hagarna (en lucka = grind, på norrsidan mot vägen)
    for (const [ax, ay, bx, by] of [[x0, y0, x1, y0 + 3], [x0, y1 - 2, x1, y1 + 1], [x0, y0, x0 + 3, y1], [x1 - 3, y0, x1, y1]]) {
      if (gap && ay === y0) { o.push([ax, ay, gap[0], by], [gap[1], ay, bx, by]); } else o.push([ax, ay, bx, by]);
    }
  };
  fence(KOHAGE); fence(FARHAGE); fence(HONSGARD); fence(HASTHAGE, GRIND.hage);
  fence(RIDBANA, GRIND.bana);
  for (const k of ['gard', 'lada', 'silo', 'stall', 'domartorn']) { const h = HUS[k]; o.push([h.x, h.base - (k === 'stall' ? 40 : 30), h.x + h.w, h.base]); }
  // fälten går man inte rakt igenom (man går runt på renarna)
  o.push(VETE, RAPS);
  // bäcken (utom under bron och vid spången)
  for (let y = BACK_Y0; y < LH; y += 4) { if (y >= SPANG.y0 && y < SPANG.y1) continue; const cx = BACK_X(y); o.push([cx - 10, y, cx + 10, y + 4]); }
  // norra kanten: kullarna går man inte upp på
  o.push([0, 0, LW, L.HORIZON + 18]);
  // hinder i ridbanan (hoppas bara till häst)
  for (const h of HINDER) o.push([h.x - 12, h.y - 3, h.x + 12, h.y + 2]);
  return o;
}

// ---------------------------------------------------------------- himlen och de bortre kullarna
// Ritas i skärmrymden bakom marken med parallax (kullarna glider långsammare än marken).
const SKY = new Map();
export function skyCanvas(vw, night, dusk) {
  const key = `${vw}|${night}|${dusk}`;
  if (SKY.has(key)) return SKY.get(key);
  const P = new Pix(vw, 110);
  const top = night ? 0x141c3a : dusk ? 0x4a5a98 : 0x5aa0e0, bot = night ? 0x2a3462 : dusk ? 0xf0a070 : 0xc8e4f8;
  for (let y = 0; y < 110; y++) for (let x = 0; x < vw; x++) P.px(x, y, mix(top, bot, Math.min(1, y / 90)));
  if (night) for (let k = 0; k < vw / 6; k++) P.px((hash(k, 1, 4) * vw) | 0, (hash(k, 2, 4) * 70) | 0, 0xf8f4d8, 0.4 + hash(k, 3, 4) * 0.6);
  else for (let c = 0; c < vw / 90; c++) { const cx = hash(c, 5, 6) * vw, cy = 14 + hash(c, 6, 6) * 30, w = 26 + hash(c, 7, 6) * 30; for (let y = -6; y <= 6; y++) for (let x = -w; x <= w; x++) { const d = (x / w) ** 2 + (y / 6) ** 2 - Math.sin(x / 5) * 0.12; if (d < 1) P.px(cx + x, cy + y, y > 2 ? 0xe8eef6 : 0xffffff, d > 0.75 ? 0.6 : 0.95); } }
  const cv = P.flush(); SKY.set(key, cv); return cv;
}

// ---------------------------------------------------------------- pixelverktyg
// Samma teknik som stadens mark (js/city/ground.js): brus i flera skalor i stället för salt-och-peppar,
// tonramper, och allt skrivs rakt i bildbufferten (put/get/shade/blend på den aktiva bilden).
let D = null, GW = 0, GH = 0;
const use = (P) => { D = P.d; GW = P.w; GH = P.h; };
function put(x, y, c) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255;
}
function get(x, y) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return 0;
  const i = (y * GW + x) << 2;
  return (D[i] << 16) | (D[i + 1] << 8) | D[i + 2];
}
function shade(x, y, f) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  if (!D[i + 3]) return;
  D[i] *= f; D[i + 1] *= f; D[i + 2] *= f;
}
const blend = (x, y, c, a) => { const g = get(x, y); if (g || a >= 1) put(x, y, mix(g, c, a)); };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clampv = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function inR(x, y, r, g = 0) { return x >= r[0] - g && x < r[2] + g && y >= r[1] - g && y < r[3] + g; }
function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// samma brus, men minns senaste rutan (marken målas rad för rad, så de flesta punkter delar ruta med den förra)
function cn(s, seed) {
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; a = hash(ix, iy, seed); b = hash(ix + 1, iy, seed); c = hash(ix, iy + 1, seed); d = hash(ix + 1, iy + 1, seed); }
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
const fbm = (x, y, s, seed) => vnoise(x, y, s, seed) * 0.58 + vnoise(x, y, s / 2.3, seed + 1) * 0.28 + vnoise(x, y, s / 5.1, seed + 2) * 0.14;
// brus som går runt i x (kullarnas remsor ritas om och om igen bredvid varandra)
function vnoiseP(x, y, s, seed, w) {
  const n = Math.max(1, Math.round(w / s)), fx = (((x % w) + w) % w) / (w / n), fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const i1 = (ix + 1) % n, a = hash(ix, iy, seed), b = hash(i1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(i1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}
const pick = (a, v) => a[Math.max(0, Math.min(a.length - 1, v | 0))];

// ---------- material ----------
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];      // stadens parkgräs
const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
const STONE = [0x9a968c, 0xa8a296, 0x8c8c88, 0xb0a898, 0x8e8478];
const SAND = [0xb89e72, 0xcbb287, 0xdac59a, 0xe6d4ac, 0xf0e2c0];
const HSAND = [0x9a7c4c, 0xb08e58, 0xc4a26a, 0xd4b47e, 0xe0c694];
const EARTH = [0x5a462e, 0x705a3a, 0x867048, 0x988258, 0xac9668];
const SOIL = [0x46301f, 0x5a3e28, 0x705032, 0x86633e, 0x9c7a50];
const WHEAT = [0x7a5c22, 0xa88432, 0xc8a444, 0xdcbc5a, 0xecd078, 0xf8e49c];
const RAPSC = [0x3a6426, 0x5a8a2e, 0x9cae2c, 0xd8bc1c, 0xf0d624, 0xfbea5a, 0xfff7a0];
const WAT = [0x245a80, 0x2f6f9a, 0x3d86b6, 0x55a0cc, 0x7cbee0, 0xc4e8f4];
// landets gräs, sand och brus delas med andra scener i samma stil (agilitybanan, js/scenes/agility.js)
export { GR, WEED, STONE, HSAND, EARTH, vnoiseP };
// gräs: fläckigt i flera skalor, små tuvor med ljus ovansida. sort: 0 gräs, 1 äng (högre, gulare), 2 bete (kort), 3 skogsmark
const gA = cn(30, 101), gB = cn(30 / 2.3, 102), gC = cn(30 / 5.1, 103), gD = cn(9, 102), gE = cn(3.4, 105), gF = cn(3.4, 105), gG = cn(11, 151), gH = cn(17, 152), gI = cn(7, 153), gJ = cn(90, 160);
function grassPx(x, y, bias, sort, tuv = 0.85) {
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = (gA(x, y) * 0.58 + gB(x, y) * 0.28 + gC(x, y) * 0.14) * 0.6 + gD(x, y) * 0.24 + emb * (sort === 2 ? tuv * 0.6 : tuv) + (hash(x, y, 103) - 0.5) * 0.12 + 0.08 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
  if (sort === 1) c = mix(c, 0x9aa850, 0.2 + gG(x, y) * 0.2);
  else if (sort === 2) c = mix(c, 0x94b04e, 0.14 + gH(x, y) * 0.16);
  else if (sort === 3) c = mix(mul(c, 0.8), 0x5e4c2c, gI(x, y) > 0.5 ? 0.42 : 0.2);
  else { const dry = gJ(x, y); if (dry > 0.55) c = mix(c, 0x9aa850, (dry - 0.55) * 0.6); }
  return c;
}
function gravel(x, y, base, seed) {
  let c = mul(mix(base, mul(base, 1.1), vnoise(x, y, 7, seed)), 0.94 + hash(x, y, seed + 1) * 0.1);
  const h = hash(x, y, seed + 2);
  if (h > 0.93) c = [0xe8dcc0, 0xd4c4a4, 0xa89478, 0x9a948a][(hash(x, y, seed + 3) * 4) | 0];
  else if (hash(x, y - 1, seed + 2) > 0.93) c = mul(c, 0.8);
  else if (h < 0.05) c = mul(c, 0.82);
  return c;
}
// sand/jord med ramp: mjuka fläckar, små gropar med ljus kant (ingen brusmatta)
function rampPx(x, y, ramp, seed, bias = 0, tuv = 0.6) {
  const emb = vnoise(x, y, 2.8, seed + 2) - vnoise(x + 0.7, y + 1.5, 2.8, seed + 2);
  const n = fbm(x, y, 34, seed) * 0.5 + vnoise(x, y, 7, seed + 1) * 0.22 + emb * tuv + (hash(x, y, seed + 3) - 0.5) * 0.06 + 0.16 + bias;
  const i = n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4;
  return mul(ramp[i], 0.97 + hash(x, y, seed + 4) * 0.05);
}
// fältsten: rund, ljus uppe till vänster, skugga nere till höger
function stone(cx, cy, rx, ry, base, seed, sh = true) {
  if (sh) for (let x = Math.floor(cx - rx) + 1; x <= Math.ceil(cx + rx); x++) { shade(x, Math.round(cy + ry), 0.7); if (bayer(x, 0) < 0.5) shade(x, Math.round(cy + ry) + 1, 0.86); }
  ellipse(cx, cy, rx, ry, (x, y, t) => {
    const l = -((x + 0.5 - cx) / rx) * 0.55 - ((y + 0.5 - cy) / ry) * 0.75 + (hash(x, y, seed) - 0.5) * 0.3;
    let c = l > 0.5 ? mix(base, 0xfff8ec, 0.38) : l > 0.05 ? mix(base, 0xfff8ec, 0.12) : l > -0.45 ? mul(base, 0.84) : mul(base, 0.62);
    if (t > 0.8 && l < 0) c = mul(c, 0.82);
    put(x, y, c);
  });
}
function tuft(x, y, s, big = false) {
  put(x, y, WEED[0]); put(x, y - 1, WEED[1]);
  if (hash(x, y, s) > 0.4) put(x - 1, y - 1, WEED[2]);
  if (hash(x, y, s + 1) > 0.5) put(x + 1, y - 2, WEED[2]);
  if (big) { put(x - 1, y - 2, WEED[1]); put(x, y - 3, WEED[3]); put(x + 1, y - 1, WEED[2]); put(x + 2, y - 2, WEED[1]); put(x - 2, y - 1, WEED[2]); }
  if (hash(x, y, s + 2) > 0.86) put(x, y - (big ? 4 : 2), 0xf2d23a);
}
// Trädgården bakom bostaden (js/scenes/tradgard.js) målar sitt gräs, sin jord och sina stenar med samma pennor.
// use(P) pekar pennorna på en Pix utan förskjutning (ox = oy = 0).
export const MARKPENNOR = { use, put, get, shade, grassPx, rampPx, gravel, stone, tuft, GR, WEED, STONE, SOIL, EARTH, SAND };
// ---------- asfalt (stadens, med hjulspåren i landsvägens körfält) ----------
const ASPH = 0x46484f;
const TRACKS = [[233, 236], [240, 244], [259, 262], [266, 270]];
const trackAt = (y) => { for (const t of TRACKS) if (y >= t[0] && y < t[1]) return 1; return 0; };
const aA = cn(2.4, 26), aB = cn(44, 21), aC = cn(10, 22), aD = cn(30, 28), aE = cn(5, 27);
function asphalt(x, y, tone = 0) {
  const f = aA(x, y);
  let c = mul(ASPH, 1 + (aB(x, y) - 0.5) * 0.12 + (aC(x, y) - 0.5) * 0.08 + (f - 0.5) * 0.12 + tone);
  const tr = trackAt(y) * (0.6 + vnoise(x, y, 18, 25) * 0.4);
  const h = hash(x, y, 23);
  if (h < 0.06) c = mul(c, 0.8);
  else if (h > 0.992) c = mix(c, 0xaaa49a, 0.6 * (1 - tr * 0.5));
  else if (h > 0.968) c = mix(c, 0x8e8a84, 0.36 * (1 - tr * 0.5));
  else if (h > 0.93 && f > 0.45) c = mix(c, 0x6e7078, 0.3);
  if (tr) c = mul(c, 1 - 0.08 * tr);
  return c;
}
function asphaltW(x, y, tone, worn) {
  let c = asphalt(x, y, tone);
  c = mix(c, mul(0x67645e, 0.94 + aD(x, y) * 0.12), 0.36 * worn);
  const v = aE(x, y);
  if (v > 0.66 && hash(x, y, 29) > 0.6 - worn * 0.2) c = hash(x, y, 30) > 0.55 ? mix(c, 0x827d72, 0.26 * worn) : mul(c, 1 - 0.18 * worn);
  return c;
}
function mark(x, y, col, wear) {
  const h = hash(x, y, 31);
  if (h < wear) return;
  let c = mul(col, 0.9 + hash(x, y, 32) * 0.12);
  if (h < wear + 0.18) c = mix(c, get(x, y), 0.5);
  put(x, y, c);
}
function crack(x, y, len, seed, o = {}) {
  let px = Math.floor(x), py = Math.floor(y);
  for (let i = 0; i < len; i++) {
    if (o.sealed) {
      put(px, py, 0x1f2025);
      if (hash(i, seed, 1) > 0.55) put(px, py + 1, 0x28292f);
      if (hash(i, seed, 2) > 0.8) put(px, py - 1, 0x3c3e46);
    } else {
      shade(px, py, 0.55);
      if (hash(i, seed, 3) > 0.6) blend(px, py + 1, 0xffffff, 0.08);
      if (o.weeds && hash(i, seed, 7) > 1 - o.weeds) tuft(px, py, seed + i, hash(i, seed, 8) > 0.75);
    }
    if (o.vert) { py += o.dy || 1; if (hash(i, seed, 4) < 0.4) px += hash(i, seed, 5) < 0.5 ? -1 : 1; }
    else { px += 1; if (hash(i, seed, 4) < 0.36) py += hash(i, seed, 5) < 0.5 ? -1 : 1; }
    if (py < L.ROAD[0] + 1 || py >= L.ROAD[1] - 1) return;
    if (o.branch && hash(i, seed, 6) > 0.94) crack(px, py, (len - i) >> 1, seed + 17 + i, { ...o, branch: false, vert: !o.vert });
  }
}
function stain(cx, cy, rx, ry, a, col = 0x1c1e24) {
  ellipse(cx, cy, rx, ry, (x, y, t) => { const q = (1 - t) * 1.6 + (hash(x, y, 91) - 0.5) * 0.5; if (q > 0.2) blend(x, y, col, Math.min(1, q) * a); });
}
function pothole(cx, cy, rx, ry, seed, water) {
  for (let y = Math.floor(cy - ry * 1.6); y <= Math.ceil(cy + ry * 1.6); y++) for (let x = Math.floor(cx - rx * 1.5); x <= Math.ceil(cx + rx * 1.5); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (vnoise(x, y, 2.2, seed) - 0.5) * 0.45;
    if (t < 1) {
      const dy = (y + 0.5 - cy) / ry;
      let c = mix(0x3a3834, 0x2a2926, clamp01(dy * 0.5 + 0.5));
      if (dy < -0.45 && t > 0.62) c = mix(0x6e6a62, 0x585650, hash(x, y, seed + 1));
      else if (dy > 0.3 && t > 0.7) c = 0x1e1d1c;
      else if (water && t < 0.72) c = dy < -0.1 ? 0x6f8ea4 : 0x4f6c84;
      else { const h = hash(x, y, seed + 2); if (h > 0.8) c = mix(0x8a857a, 0x6a665e, hash(x, y, seed + 3)); else if (h < 0.08) c = 0x181716; }
      put(x, y, c);
    } else if (t < 1.35 && hash(x, y, seed + 4) < ((1.35 - t) / 0.35) * 0.8) put(x, y, hash(x, y, seed + 5) > 0.5 ? mix(get(x, y), 0x7c786e, 0.4) : mul(get(x, y), 0.72));
  }
}

// ---------------------------------------------------------------- de bortre kullarna (parallax)
// två lager som en lång remsa (x i lagrets rymd); remsan går runt i x utan skarv
const HILLS = new Map();
export function hillsCanvas(layer, night) {
  const key = `${layer}|${night}`;
  if (HILLS.has(key)) return HILLS.get(key);
  const w = layer === 0 ? 1400 : 1900, h = 70;
  const P = new Pix(w, h);
  use(P);
  const TAU = Math.PI * 2, W = [];   // tända fönster om natten
  if (layer === 0) {
    // blå berg långt bort (två åsar), granskog på krönen, bleka åkrar och en kyrka
    const cA = (x) => 70 - (50 + 9 * Math.sin(TAU * 2 * x / w + 0.6) + 5 * Math.sin(TAU * 5 * x / w + 2) + 4 * (vnoiseP(x, 0, 35, 700, w) - 0.5));
    const cB = (x) => 70 - (33 + 7 * Math.sin(TAU * 3 * x / w + 4) + 4 * Math.sin(TAU * 8 * x / w + 1) + 4 * (vnoiseP(x, 0, 28, 701, w) - 0.5));
    const FA = [0x6f93ad, 0x7fa2ba, 0x91b2c6, 0xa6c3d3], FB = [0x4f7a88, 0x5f8c94, 0x73a09e, 0x8cb4aa];
    for (let x = 0; x < w; x++) {
      const a = cA(x), b = cB(x), sa = cA(x + 3) - cA(x - 3), sb = cB(x + 3) - cB(x - 3);
      const skogA = vnoiseP(x, 0, 70, 706, w) > 0.42, skogB = vnoiseP(x, 0, 56, 707, w) > 0.4;
      const ja = skogA ? ((hash(x >> 1, 0, 708) * 3) | 0) : 0, jb = skogB ? ((hash(x >> 1, 1, 708) * 3) | 0) + ((x & 1) ? 0 : 1) : 0;
      for (let y = Math.floor(a) - ja; y < h; y++) {
        if (y < 0) continue;
        if (y < b - jb) {
          const dep = y - a;
          const t = 1.3 - sa * 0.45 + dep / 16 + (vnoiseP(x, y, 5, 705, w) - 0.5) * 1.3 + (bayer(x, y) - 0.5) * 0.7 - (dep < 1 && skogA ? 1.4 : 0);
          put(x, y, pick(FA, Math.round(t)));
        } else {
          const dep = y - b;
          let t = 1.4 - sb * 0.5 + dep / 22 + (vnoiseP(x, y, 4, 709, w) - 0.5) * 1.4 + (bayer(x, y) - 0.5) * 0.7 - (dep < 2 && skogB ? 1.5 : 0);
          let c = pick(FB, Math.round(t));
          const fld = vnoiseP(x + dep * 1.5, dep, 24, 710, w);
          if (dep > 5 && fld > 0.62) { c = mix(c, fld > 0.74 ? 0xcfd08a : 0x9cc088, 0.5); if (((x + dep * 2) | 0) % 5 === 0) c = mul(c, 0.9); }
          else if (dep > 5 && fld > 0.59) c = FB[0];                                     // häcken runt åkern
          if (dep < 1 && !skogB) c = mix(c, 0xc8dcc0, 0.4);
          put(x, y, c);
        }
      }
    }
    // kyrkan på åsen
    const kx = 430, ky = Math.round(cB(kx)) + 1;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) put(kx + i, ky - 4 + j, j === 0 ? 0x5a6c7c : i < 1 ? 0xeef0e8 : i > 7 ? 0xa8b6ba : 0xd4dad2);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 3; i++) put(kx - 3 + i, ky - 9 + j, i === 0 ? 0xeef0e8 : i === 2 ? 0xa8b6ba : 0xd4dad2);
    put(kx - 3, ky - 10, 0x5a6c7c); put(kx - 2, ky - 10, 0x4a5c6c); put(kx - 1, ky - 10, 0x4a5c6c); put(kx - 2, ky - 11, 0x5a6c7c); put(kx - 2, ky - 12, 0x4a5c6c); put(kx - 2, ky - 13, 0x4a5c6c);
    put(kx - 2, ky - 6, 0x4a5c6c); W.push([kx + 3, ky - 2], [kx + 6, ky - 2]);
  } else {
    // det gröna lapptäcket: åkrar i rader, häckar, skogsdungar, gårdar, en grusväg och väderkvarnen
    const crest = (x) => 70 - (44 + 10 * Math.sin(TAU * 3 * x / w + 1) + 6 * Math.sin(TAU * 7 * x / w) + 3 * Math.sin(TAU * 16 * x / w + 2));
    const FLD = [0x5c9444, 0x6aa24a, 0xa9b85c, 0xd2bc62, 0x8c6c48, 0x437c3a, 0xdcc83e], NC = 25, CW = w / NC;
    const typ = (id) => (id < 0.26 ? 0 : id < 0.46 ? 1 : id < 0.6 ? 2 : id < 0.73 ? 3 : id < 0.83 ? 4 : id < 0.95 ? 5 : 6);
    const lane = (x) => crest(x) + 15 + (vnoiseP(x, 0, 150, 740, w) - 0.5) * 16;
    const trees = [];
    for (let x = 0; x < w; x++) {
      const cr = crest(x), s = crest(x + 3) - crest(x - 3), lit = clampv(-s * 0.055, -0.17, 0.12), ly = Math.round(lane(x));
      for (let y = Math.max(0, Math.floor(cr)); y < h; y++) {
        const dep = y - cr, u = x + dep * 0.9, uu = u + (vnoiseP(u, 0, 211, 720, w) - 0.5) * 70;
        const cf = Math.floor(uu / CW), ci = ((cf % NC) + NC) % NC, fr = uu - cf * CW;
        const v = dep + (vnoiseP(x, 0, 136, 721, w) - 0.5) * 8 + hash(ci, 2, 722) * 9, ri = Math.floor(v / 11), fv = v - ri * 11;
        const id = hash(ci, ri, 723), ty = typ(id), dir = (hash(ci, ri, 726) * 4) | 0;
        let c = FLD[ty];
        const stripe = dir === 0 ? ((y % 3) === 0) : dir === 1 ? (((x + y) % 4) === 0) : dir === 2 ? (((x - y + 4000) % 4) === 0) : (vnoiseP(x, y, 3, 727, w) > 0.62);
        if (stripe) c = ty === 4 ? mul(c, 0.84) : ty === 3 || ty === 6 ? mix(c, 0xfff0a0, 0.3) : mul(c, 0.9);
        else if (vnoiseP(x, y, 9, 728, w) > 0.6) c = mul(c, 1.05);
        const skog = vnoiseP(x, y * 1.6, 19, 731, w) > 0.7 && dep > 3;
        if (skog) { const e = vnoiseP(x, y, 2.2, 732, w) - vnoiseP(x + 0.7, y + 1.1, 2.2, 732, w); c = e > 0.12 ? 0x4a8244 : e > -0.1 ? 0x356638 : 0x25482c; }
        else if ((fr < 1.8 || fv < 1.5) && hash(ci, ri + (fv < 1.5 ? 50 : 0), 724) > 0.22) {
          c = (fv < 0.8 && fr >= 1.8) || fr < 0.9 ? 0x3a6c2c : 0x2a4f22;
          if (hash(x >> 2, y >> 2, 725) > 0.82 && (x & 3) === 1 && (y & 3) === 1) trees.push([x, y]);
        } else if ((fr >= 1.8 && fr < 3 && fv >= 1.5) || (fv >= 1.5 && fv < 2.4)) c = mul(c, 0.86);       // häckens skugga
        if (!skog && Math.abs(y - ly) < 1) c = hash(x, 0, 741) > 0.12 ? 0xd4c6a0 : c;                    // grusvägen över kullarna
        c = mul(c, 1 + lit + (dep < 1.2 ? 0.14 : 0));
        put(x, y, mix(c, 0x9cc0d0, 0.13 + Math.max(0, 0.1 - dep * 0.01)));
      }
    }
    for (const [x, y] of trees) { put(x, y - 2, 0x5c9a46); put(x + 1, y - 2, 0x437c3a); put(x - 1, y - 1, 0x5c9a46); put(x, y - 1, 0x437c3a); put(x + 1, y - 1, 0x2a4f22); put(x, y, 0x2a4f22); shade(x + 1, y, 0.8); shade(x + 2, y, 0.86); }
    // gårdar: rött hus med vita knutar, lada och ett par träd
    for (const [fx, dy, k] of [[300, 10, 0], [820, 13, 1], [1240, 9, 2], [1716, 14, 3]]) {
      const fy = Math.round(crest(fx)) + dy;
      for (let i = -2; i < 26; i++) { shade(fx + i, fy, 0.82); if (i & 1) shade(fx + i + 1, fy + 1, 0.9); }
      for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) put(fx + i, fy - 6 + j, i === 0 ? 0xf2ece0 : i === 11 ? 0x7a2a22 : j === 0 ? 0x8a2e26 : i % 3 === 0 ? 0xa8382a : 0xb8402e);
      for (let j = 0; j < 4; j++) for (let i = -1 + j; i < 13 - j; i++) put(fx + i + (j > 1 ? 0 : 0), fy - 7 - j, j === 3 ? 0x6e6a70 : i < 3 ? 0x5e5c62 : 0x46464c);
      put(fx + 3, fy - 4, 0xf2ece0); put(fx + 8, fy - 4, 0xf2ece0); put(fx + 5, fy - 1, 0x4a3426); put(fx + 5, fy - 2, 0x4a3426); W.push([fx + 3, fy - 4], [fx + 8, fy - 4]);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) put(fx + 15 + i, fy - 5 + j, i === 0 ? 0xc0c0b8 : i === 7 ? 0x8a8a84 : 0xf0ece0);
      for (let j = 0; j < 3; j++) for (let i = -1 + j; i < 9 - j; i++) put(fx + 15 + i, fy - 6 - j, j === 2 ? 0xa85a3a : 0x8a4630);
      put(fx + 18, fy - 1, 0x5a4636); put(fx + 19, fy - 1, 0x5a4636); put(fx + 18, fy - 2, 0x5a4636); put(fx + 19, fy - 2, 0x5a4636);
      for (const tx of [fx - 5, fx + 27 + k]) ellipse(tx, fy - 4, 3.4, 4, (x, y, t) => put(x, y, (x - tx) + (y - fy + 4) < -1 ? 0x5c9a46 : t > 0.75 ? 0x2a4f22 : 0x3a6c2c));
    }
    // väderkvarnen på krönet
    const mx = 1500, mb = Math.round(crest(mx)) + 4, mt = mb - 20;
    for (let i = -6; i < 10; i++) { shade(mx + i, mb, 0.8); if (i & 1) shade(mx + i + 2, mb + 1, 0.9); }
    for (let y = mt; y < mb; y++) { const half = 3 + ((y - mt) >> 2); for (let x = mx - half; x <= mx + half; x++) put(x, y, x === mx - half ? 0xf4ecda : x < mx - half + 3 ? 0xe0d6c2 : x > mx + half - 2 ? 0x9a8e7c : 0xc4b9a4); }
    for (let j = 0; j < 5; j++) for (let i = -4 + (j < 1 ? 2 : j < 2 ? 1 : 0); i <= 4 - (j < 1 ? 2 : j < 2 ? 1 : 0); i++) put(mx + i, mt - 5 + j, i < -1 ? 0x8a6248 : i > 2 ? 0x4e3628 : 0x6a4a3a);
    put(mx, mb - 1, 0x4a3426); put(mx, mb - 2, 0x4a3426); put(mx + 1, mb - 1, 0x4a3426); put(mx + 1, mb - 2, 0x4a3426); put(mx - 1, mt + 7, 0x5a6c7c); put(mx - 1, mt + 8, 0x5a6c7c); W.push([mx - 1, mt + 7]);
    for (const [dx, dy] of [[1, -0.72], [0.72, 1], [-1, 0.72], [-0.72, -1]]) for (let k = 1; k < 17; k++) {
      const x = Math.round(mx + dx * k), y = Math.round(mt - 2 + dy * k);
      put(x, y, 0x5a4636);
      if (k > 3) { const nx = Math.round(-dy * 1.4), ny = Math.round(dx * 1.4); put(x + nx, y + ny, (k & 1) ? 0xf4ecda : 0xd8ceb8); if (k % 3 === 0) put(x + nx * 2, y + ny * 2, 0xe8dfca); }
    }
    put(mx, mt - 2, 0x3a2a22);
  }
  if (night) {
    for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { D[i] *= 0.36; D[i + 1] *= 0.42; D[i + 2] *= 0.6; }
    for (const [x, y] of W) put(x, y, 0xf8d878);
  }
  const cv = P.flush(); HILLS.set(key, cv); return cv;
}

// ---------------------------------------------------------------- marken (målas en gång, 2400 × 520)
// Först en mask över vad marken är på varje punkt (kanterna är ojämna, aldrig raka linjer), sedan
// målas varje material för sig och till sist detaljerna: strån, blommor, sprickor, stenar, skuggor.
const G = 0, RD = 1, VG = 2, YD = 3, HS = 4, WH = 5, RP = 6, SO = 7, WA = 8, BK = 9, HD = 10, AR = 11, PA = 12, HIMMEL = 13, CC = 14, DI = 15;
const CXS = BACK_X(BACK_Y0);                                    // bäckens mitt där den kommer ut ur kulverten
const brookHW = (y) => 7 + vnoise(0, y, 13, 330) * 2.2;         // bäckens halva bredd
const PATHS = [[1090, 298, 1090, 406, 6], [1090, 406, 1236, 406, 6], [1495, 298, 1495, 324, 6], [1680, 298, 1680, 330, 7], [866, 188, 866, 214, 9], [769, 188, 769, 213, 3.6]];
const SKOG = [[1764, 102, 1964, 174], [2164, 316, 2362, 456]];
function landMask() {
  const M = new Uint8Array(LW * LH), K = new Uint8Array(LW * LH);
  const rg = new Float32Array(LW), f2 = new Float32Array(LW), rn = new Int16Array(LW), rs = new Int16Array(LW), gn = new Float32Array(LW), gs = new Float32Array(LW);
  for (let x = 0; x < LW; x++) {
    rg[x] = L.HORIZON - 6 + Math.sin(x / 90) * 8 + Math.sin(x / 31) * 3 + (vnoise(x, 0, 11, 300) - 0.5) * 3;
    f2[x] = Math.max(rg[x] + 6, 95 + Math.sin(x / 57 + 2) * 4 + Math.sin(x / 23) * 2);
    const bro = x >= BRO.x0 - 4 && x < BRO.x1 + 4;
    const nib = (s) => (x < 64 || bro ? 0 : Math.max(0, Math.round((vnoise(x, 0, 7, s) - 0.6) * 8)));
    rn[x] = L.ROAD[0] + nib(310); rs[x] = L.ROAD[1] - nib(311);
    gn[x] = 4 + vnoise(x, 0, 22, 312) * 5 + vnoise(x, 0, 5, 313) * 2.5; gs[x] = 4 + vnoise(x, 0, 22, 314) * 5 + vnoise(x, 0, 5, 315) * 2.5;
  }
  const pens = [KOHAGE, FARHAGE, HONSGARD, HASTHAGE, RIDBANA], mA = cn(6, 361), mB = cn(40, 360), mC = cn(9, 362), mD = cn(12, 363);
  const row = (y) => {                  // en rad i taget (en liten funktion blir snabbt optimerad)
    const bcx = y >= 302 ? BACK_X(Math.max(y, BACK_Y0)) : 0, bhw = y >= 302 ? brookHW(y) * (y < 306 ? 0.8 : 1) : 0;
    const radPens = pens.filter((p) => y >= p[1] - 5 && y <= p[3] + 5), falt = y >= 310 && y < 482, hage = y >= 112 && y < 182, ren = y >= 186 && y < 309;
    for (let x = 0; x < LW; x++) {
      const i = y * LW + x;
      if (y < rg[x]) { M[i] = HIMMEL; continue; }
      let m = G;
      if (y >= 186 && y < 306) {
        if (y >= rn[x] && y < rs[x]) m = RD;
        else {
          const d = y < 240 ? rn[x] - y : y - rs[x] + 1, gw = y < 240 ? gn[x] : gs[x];
          if (x < 62) {
            const sx = (x / 12) | 0, sy = ((y - (y < 240 ? 186 : 276)) / 8) | 0;
            if (hash(sx, sy + (y < 240 ? 0 : 9), 350) > (sx * 12 - 8) / 44) m = CC;
            else if (x + (vnoise(x, y, 6, 351) - 0.5) * 16 < 46 || d + (hash(x, y, 316) - 0.5) * 2.2 < gw) m = VG;
          } else if (d + (hash(x, y, 316) - 0.5) * 2.2 < gw) m = VG;
        }
      } else if (y >= 306) {
        if (y >= 318 && inR(x, y, VETE, 2)) { const e = Math.min(x - VETE[0], VETE[2] - 1 - x, y - VETE[1], VETE[3] - 1 - y); m = e >= 4 ? WH : e >= 0 || vnoise(x, y, 3, 317) > 0.5 ? SO : G; }
        else if (y >= 318 && inR(x, y, RAPS, 2)) { const e = Math.min(x - RAPS[0], RAPS[2] - 1 - x, y - RAPS[1], RAPS[3] - 1 - y); m = e >= 4 ? RP : e >= 0 || vnoise(x, y, 3, 318) > 0.5 ? SO : G; }
        else if (inR(x, y, RIDBANA)) m = AR;
        else if (inR(x, y, HASTHAGE)) {
          const e = Math.min(x - HASTHAGE[0], HASTHAGE[2] - 1 - x, y - HASTHAGE[1], HASTHAGE[3] - 1 - y);
          const gate = Math.max(0, 1 - Math.hypot(x - 1495, (y - HASTHAGE[1]) * 1.3) / 46);
          if (fbm(x, y, 22, 340) * 0.9 + (vnoise(x, y, 5, 341) - 0.5) * 0.2 < 0.3 + smooth(2, 26, e) * 0.3 + gate * 0.5) m = HD;
        }
      } else if (y >= 150 && inR(x, y, HONSGARD)) m = HS;
      if (y >= 302) { const d = Math.abs(x + 0.5 - bcx); if (d < bhw) m = WA; else if (d < bhw + 4 && d < bhw + 2.3 + vnoise(x, y, 4, 331) * 1.6) m = BK; }
      if (m === G && y >= 172 && y < 198 && x > 680 && x < 1120) {
        const dx = Math.max(695 - x, 0, x - 1105), dy = Math.max(180 - y, 0, y - 189);
        if (Math.hypot(dx, dy) + (vnoise(x, y, 5, 320) - 0.5) * 3 < 3) m = YD;
      }
      if ((m === G || m === VG) && y > 180 && y < 416 && x > 760 && x < 1700) for (let pi = 0; pi < PATHS.length; pi++) {
        const q = PATHS[pi], ax = q[0], ay = q[1], bx = q[2], by = q[3], wd = q[4];
        if (x < Math.min(ax, bx) - wd - 2 || x > Math.max(ax, bx) + wd + 2 || y < Math.min(ay, by) - wd - 2 || y > Math.max(ay, by) + wd + 2) continue;
        const ll = (bx - ax) ** 2 + (by - ay) ** 2, t = clamp01(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ll);
        if (Math.hypot(x - (ax + (bx - ax) * t), y - (ay + (by - ay) * t)) + (vnoise(x, y, 5, 322) - 0.5) * 2.6 < wd) { m = PA; break; }
      }
      M[i] = m;
      if (m !== G) continue;
      // gräsets sort
      let k = 0;
      const nz = mA(x, y) * 3;
      if (hage && ((x >= KOHAGE[0] && x < KOHAGE[2]) || (x >= FARHAGE[0] && x < FARHAGE[2]))) k = 2;
      if (x > 1750) for (let si = 0; si < 2; si++) { const s = SKOG[si]; if (inR(x, y, s, 8)) { const e = Math.min(x - s[0], s[2] - x, y - s[1], s[3] - y); if (e + (mD(x, y) - 0.5) * 22 > 2) k = 3; } }
      if (k !== 3) {
        if (y < 115 - nz || (ren && y >= 187 + nz && y < 305 - nz)) k = 1;
        else if (y >= 300 && Math.abs(x - bcx) < bhw + 7 + nz * 2) k = 1;
        else if (falt && x < 910 && ((inR(x, y, VETE, 4 + nz) && !inR(x, y, VETE)) || (inR(x, y, RAPS, 4 + nz) && !inR(x, y, RAPS)))) k = 1;
        else {
          for (let pi = 0; pi < radPens.length; pi++) { const p = radPens[pi]; if (x < p[0] - 5 || x > p[2] + 5) continue; if (inR(x, y, p, 2 + nz) && !inR(x, y, p, -1.5 - nz * 0.8)) { k = 1; break; } }
          if (k === 0 && mB(x, y) + mC(x, y) * 0.2 > 0.8) k = 1;
        }
      }
      K[i] = k;
    }
  };
  for (let y = 0; y < LH; y++) row(y);
  return { M, K, rg, f2, rn, rs };
}

// Målningen är uppdelad i flera funktioner: en enda jättefunktion blir för stor för att webbläsaren ska hinna optimera den.
let MM = null;
const at = (x, y) => (x < 0 || y < 0 || x >= LW || y >= LH ? G : MM[(y | 0) * LW + (x | 0)]);
const isG = (x, y) => at(x, y) === G;
const isRD = (x, y) => at(x, y) === RD;
const loose = (m) => m === VG || m === YD || m === PA || m === HS || m === HD || m === AR || m === SO;
const SX = Math.min(SPANG.x0, BACK_X(SPANG.y0 + 8) - 15);            // spångens västra ände
const R0 = L.ROAD[0], R1 = L.ROAD[1], MID = (R0 + R1) >> 1;
function paintBase(M, K, rg, f2, rn, rs) {
  // ---- grunden: varje material för sig
  const hill = (x, y, k) => {
    const xa = Math.max(3, Math.min(LW - 4, x));
    if (y < f2[x]) {                                                    // bakre sluttningen: lapptäcke med häckar
      const dep = y - rg[x], low = f2[x] - y;
      let bias = clampv(-(rg[xa + 3] - rg[xa - 3]) * 0.07, -0.16, 0.14);
      if (dep < 1.2) bias += 0.2; else if (dep < 2.4 && bayer(x, y) < 0.5) bias += 0.12;
      if (low < 5) bias -= 0.2 * (1 - low / 5) + (bayer(x, y) - 0.5) * 0.08;
      const u = x + dep * 0.7, uu = u + vnoise(u, 0, 50, 370) * 46, ci = Math.floor(uu / 58), fr = uu - ci * 58, ty = hash(ci, 1, 371);
      if (fr < 2.2 && dep > 1.5) return fr < 0.9 ? WEED[1] : hash(x, y, 373) > 0.6 ? WEED[2] : WEED[0];
      let c = grassPx(x, y, bias - 0.03, 0, 0.45);
      if (fr < 3.6 && dep > 1.5) c = mul(c, 0.82);
      if (ty < 0.42) return c;
      if (ty < 0.62) { c = mix(c, 0xb6b85c, 0.42); return ((dep | 0) % 3) === 0 ? mul(c, 0.92) : c; }
      if (ty < 0.88) { c = mix(c, 0x3f7a34, 0.5); return ((x + (dep | 0)) % 3) === 0 ? mul(c, 0.86) : c; }
      const s = mix(0x7a5a38, 0x94704a, vnoise(x, y, 7, 372));
      return mul(s, (((dep | 0) % 2) === 0 ? 0.86 : 1) * (1 + bias));
    }
    const dep = y - f2[x], fade = 1 - smooth(104, 120, y);
    let bias = clampv(-(f2[xa + 3] - f2[xa - 3]) * 0.08, -0.14, 0.14);
    if (dep < 1.2) bias += 0.2; else if (dep < 2.5 && bayer(x, y) < 0.5) bias += 0.1;
    return grassPx(x, y, bias * fade, k);
  };
  const dn0 = (x) => 200 + vnoise(x, 0, 30, 390) * 4, ds0 = (x) => 292 + vnoise(x, 0, 30, 391) * 4;
  const edgeG = (x, y) => isG(x - 1, y) || isG(x + 1, y) || isG(x, y - 1) || isG(x, y + 1);
  const row = (y) => { for (let x = 0; x < LW; x++) {
    const i = y * LW + x, m = M[i];
    if (m === HIMMEL) continue;
    let c;
    if (m === G) {
      if (y < 122) c = hill(x, y, K[i]);
      else {
        let bias = 0;
        if (y >= 186 && y < 306) { const dy = y - (y < 240 ? dn0(x) : ds0(x)); bias = dy > -5 && dy < 0 ? -0.05 - (5 + dy) * 0.03 : dy >= 0 && dy < 4 ? 0.1 - dy * 0.02 : 0; }   // dikets svacka
        c = grassPx(x, y, bias, K[i]);
      }
    } else if (m === RD) {
      const worn = 0.3 + 0.55 * smooth(0, 260, x), bro = x >= BRO.x0 && x < BRO.x1;
      c = asphaltW(x, y, bro ? 0.05 : 0, worn);
      const e = Math.min(y - rn[x], rs[x] - 1 - y);
      if (e < 3 && x > 64) { const h = hash(x, y, 420); if (h < 0.2 - e * 0.05) c = mix(c, 0x8a857a, 0.4); else if (h > 0.86 + e * 0.04) c = mul(c, 0.7); }   // kanten smular sönder
      if (y === rn[x]) c = mix(c, 0x9a968e, 0.2);
    } else if (m === VG) {
      const d = y < 240 ? rn[x] - y : y - rs[x] + 1;
      c = gravel(x, y, 0xa69c86, 620);
      if (d <= 2) c = mix(c, 0x5c5b5c, 0.32);
      else if (edgeG(x, y)) c = hash(x, y, 421) > 0.72 ? GR[2] : mul(c, 0.88);
      else if (vnoise(x, y, 4, 422) > 0.74 && hash(x, y, 423) > 0.5) c = mix(GR[2], GR[3], hash(x, y, 424));   // gräs som vandrar in i gruset
    } else if (m === CC) {
      const yy = y - (y < 240 ? 186 : 276), lx = x % 12, ly = yy % 8, id = hash((x / 12) | 0, ((yy / 8) | 0) + (y < 240 ? 0 : 9), 352);
      if (lx === 11 || ly === 7) c = hash(x, y, 353) > 0.6 ? mix(0x4a5a30, 0x5e7a3a, hash(x, y, 354)) : mul(0x6e6a62, 0.9 + hash(x, y, 355) * 0.16);
      else { c = mix(0xb0aca2, 0xa2a096, id); if (id > 0.85) c = mul(c, 0.88); if (ly === 0) c = mix(c, 0xffffff, 0.12); else if (ly === 6) c = mul(c, 0.9); if (lx === 0) c = mix(c, 0xffffff, 0.05); c = mul(c, 0.94 + hash(x, y, 356) * 0.1); c = mix(c, 0x8a8274, 0.1 + vnoise(x, y, 14, 357) * 0.25); }
    } else if (m === YD || m === PA) {
      c = gravel(x, y, m === YD ? 0xc2b08c : 0xc6b490, 630);
      if (edgeG(x, y)) c = hash(x, y, 425) > 0.8 ? GR[3] : mul(c, 0.88);
      else if (isG(x - 2, y) || isG(x + 2, y) || isG(x, y - 2) || isG(x, y + 2)) c = mul(c, 0.94);
    } else if (m === HS) c = rampPx(x, y, HSAND, 460, 0, 0.4);
    else if (m === AR) {
      const hx = (RIDBANA[0] + RIDBANA[2]) / 2, hy = (RIDBANA[1] + RIDBANA[3]) / 2;
      const tr = Math.hypot((x - hx) / ((RIDBANA[2] - RIDBANA[0]) / 2 - 20), (y - hy) / ((RIDBANA[3] - RIDBANA[1]) / 2 - 16)) + (vnoise(x, y, 9, 471) - 0.5) * 0.05;
      const spar = Math.max(0, 1 - Math.abs(tr - 1) / 0.1), yy = y + Math.round(Math.sin(x / 46) * 1.5);
      const e = Math.min(x - RIDBANA[0], RIDBANA[2] - 1 - x, y - RIDBANA[1], RIDBANA[3] - 1 - y);
      c = rampPx(x, y, SAND, 470, (spar > 0 ? -0.2 * Math.min(1, spar * 1.6) - (vnoise(x, y, 2.4, 472) > 0.62 ? 0.12 * spar : 0) : ((yy & 3) === 0 ? -0.035 : (yy & 3) === 1 ? 0.03 : 0)) - (e < 2 ? 0.14 : e < 4 ? 0.06 : 0), 0.26);
    } else if (m === HD) {
      c = rampPx(x, y, EARTH, 480, Math.max(0, 1 - Math.hypot(x - 1495, (y - HASTHAGE[1]) * 1.3) / 34) * -0.2, 0.42);
      if (edgeG(x, y) && hash(x, y, 481) > 0.5) c = mix(c, GR[1], 0.6);
    } else if (m === WH) {
      const rel = y - VETE[1] + 1, ly = rel % 6, row = (rel / 6) | 0, wind = fbm(x, y * 1.6, 60, 440);
      const ph = (x + ((hash(row, 7, 442) * 3) | 0) + ((vnoise(x, row, 9, 443) * 2.99) | 0)) % 3;
      let t = ly === 0 ? [5, 4, 3][ph] : ly === 1 ? [4, 3, 4][ph] : ly === 2 ? (ph === 2 ? 2 : 3) : ly === 3 ? 2 : ly === 4 ? ((x & 1) ? 1 : 2) : (hash(x, y, 444) > 0.8 ? 1 : 0);
      if (ly > 0 && ly < 5) t += wind > 0.58 ? 1 : wind < 0.4 ? -1 : 0;
      c = pick(WHEAT, t);
    } else if (m === RP) {
      // blommande raps uppifrån: tuvor av gula blommor (ljusa uppåt vänster), gröna glipor mellan dem, svaga rader
      const rel = y - RAPS[1] + 1, yy = y * 1.25, n = vnoise(x, yy, 2.4, 450), e = n - vnoise(x + 0.9, yy + 1.1, 2.4, 450), w = fbm(x, y * 1.6, 50, 451);
      let t = n < 0.18 ? 0 : n < 0.3 ? 1 : n < 0.37 ? 2 : 4 + (e > 0.07 ? 1 : e < -0.07 ? -1 : 0) + (n > 0.72 ? 1 : 0);
      if (t >= 3 && w < 0.36) t -= 1;
      if (rel % 7 === 6 && n < 0.52) t = Math.min(t, 1);
      if (t >= 4 && hash(x, y, 453) > 0.985) t = 6;
      c = pick(RAPSC, t);
    } else if (m === SO) {
      const r = y >= VETE[1] - 2 && x < 540 ? VETE : RAPS, e = Math.min(x - r[0], r[2] - 1 - x, y - r[1], r[3] - 1 - y);
      const t = 1.6 + ((e & 1) ? 0.9 : -0.5) + (vnoise(x, y, 5, 455) - 0.5) * 1.6 + (hash(x, y, 456) > 0.9 ? 1.4 : 0);
      c = mul(pick(SOIL, Math.round(t)), 0.96 + hash(x, y, 457) * 0.07);
    } else if (m === WA || m === DI) {
      if (y < 300) c = WAT[m === DI ? (hash(x, y, 382) > 0.9 ? 3 : vnoise(x, y, 3, 383) > 0.6 ? 1 : 0) : (y < 206 ? 1 : vnoise(x, y, 3, 383) > 0.6 ? 3 : 2)];
      else {
        const cx = BACK_X(Math.max(y, BACK_Y0)), dn = (x + 0.5 - cx) / brookHW(y), s = vnoise((x - cx) * 3.2, y * 0.45, 3, 380);
        let t = dn < -0.66 ? 0.6 : dn > 0.7 ? 3 : 1 - Math.abs(dn) < 0.45 ? 2 : 1.6;
        t += s > 0.86 ? 2 : s > 0.66 ? 1 : s < 0.22 ? -0.7 : 0;
        c = pick(WAT, Math.round(t));
        if (dn > 0.72 && hash(x, y, 381) > 0.5) c = mix(c, 0x9ab49a, 0.35);          // grunt över sandbottnen
      }
    } else if (m === BK && y < 300 && Math.abs(x - CXS) > 12) c = mix(0x43382a, 0x5a4c34, hash(x, y, 388));       // dikets leriga kant
    else if (m === BK) {
      const v = vnoise(x, y, 2.6, 385);
      c = v > 0.56 ? mul(pick(STONE, hash((x / 3) | 0, (y / 3) | 0, 386) * 5), 0.8 + v * 0.35) : v < 0.34 ? mix(0x4e4230, 0x66563a, hash(x, y, 387)) : mix(GR[1], 0x54502e, 0.4);
    }
    put(x, y, c);
  } };
  for (let y = 0; y < LH; y++) row(y);

}
function paintHillDeko(rg, f2) {
  // ---- kullarna: buskar och träd långt bort, en stengärdsgård längs vecket
  for (let k = 0; k < 110; k++) {
    const x = (hash(k, 1, 374) * LW) | 0, sp = f2[x] - rg[x];
    if (sp < 7) continue;
    const y = Math.round(rg[x] + 2 + hash(k, 2, 374) * (sp - 4)), r = 1.8 + hash(k, 3, 374) * 1.8;
    if (y > 99) continue;
    for (let dx = -1; dx < r * 2 + 2; dx++) { shade(x + dx, y + 1, 0.74); if (dx & 1) shade(x + dx + 1, y + 2, 0.88); }
    ellipse(x, y - r, r + 0.6, r + 0.4, (px, py, t) => { const l = -(px - x) * 0.5 - (py - (y - r)) * 0.7 + (hash(px, py, 375) - 0.5); put(px, py, l > 0.9 ? WEED[3] : l > 0 ? WEED[2] : t > 0.8 ? WEED[0] : WEED[1]); });
  }
  for (let x = 0; x < LW; x++) {
    if (vnoise(x, 0, 90, 376) < 0.5 || f2[x] > 98.5 || f2[x] - rg[x] < 7) continue;
    const y = Math.round(f2[x]) - 2, st = (x / 3) | 0, b = pick(STONE, hash(st, 0, 377) * 5);
    if (hash(st, 1, 377) < 0.1) continue;                                                    // raserad bit
    put(x, y, x % 3 === 0 ? mix(b, 0xfff8ec, 0.4) : mix(b, 0xfff8ec, 0.2)); put(x, y + 1, x % 3 === 2 ? mul(b, 0.6) : mul(b, 0.82));
    shade(x + 1, y + 2, 0.74);
  }

}
function paintGrassDeko(M, K) {
  // ---- gräset: strån, klöver, blommor, ormbunkar
  const grassy = (x, y) => at(x, y) === G;
  for (let y = 100; y < LH; y++) for (let x = 1; x < LW - 1; x++) {
    const i = y * LW + x;
    if (M[i] !== G) continue;
    const k = K[i];
    if (hash(x, y, 110) < (k === 1 ? 0.86 : k === 2 ? 0.95 : 0.9) || M[i - LW] !== G || M[i - 2 * LW] !== G) continue;
    const lean = hash(x, y, 111) < 0.3 ? -1 : hash(x, y, 111) > 0.7 ? 1 : 0;
    if (k === 3) { if (hash(x, y, 116) > 0.6) { put(x, y, 0x2a4f22); put(x - 1, y - 1, 0x3a6c2c); put(x + 1, y - 1, 0x3a6c2c); put(x - 2, y - 1, 0x528a38); put(x + 2, y - 1, 0x528a38); put(x, y - 1, 0x2a4f22); } else if (hash(x, y, 117) > 0.992) { put(x, y, 0xe8dcc8); put(x, y - 1, 0xc8382e); put(x - 1, y - 1, 0xc8382e); put(x + 1, y - 1, 0xa82a24); } else put(x, y, hash(x, y, 118) > 0.5 ? 0x7a6238 : 0x4e4026); continue; }
    put(x, y, GR[1]); put(x, y - 1, GR[3]);
    if (hash(x, y, 112) > 0.4 && grassy(x + lean, y - 2)) put(x + lean, y - 2, GR[hash(x, y, 113) > 0.6 ? 5 : 4]);
    if (k === 1 && hash(x, y, 114) > 0.5 && grassy(x + lean, y - 3)) put(x + lean, y - 3, hash(x, y, 115) > 0.86 ? 0xd0cc84 : 0xa8b860);
  }
  for (let y = 114; y < LH - 2; y++) for (let x = 1; x < LW - 2; x++) {
    const i = y * LW + x;
    if (M[i] !== G || hash(x, y, 121) < 0.955 || K[i] === 3 || M[i + 1] !== G || M[i + LW] !== G || vnoise(x, y, 14, 120) < 0.7) continue;
    put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a);
    if (hash(x, y, 122) > 0.88) put(x, y - 1, 0xecdcec);
  }
  for (let y = 104; y < LH - 1; y++) for (let x = 1; x < LW - 3; x++) {
    const i = y * LW + x;
    if (M[i] !== G) continue;
    const h = hash(x, y, 131), k = K[i];
    if (h < 0.975 || k === 3 || M[i + 2] !== G || M[i + LW] !== G) continue;
    const mv = vnoise(x, y, 34, 130) + (k === 1 ? 0.14 : k === 2 ? -0.12 : 0);
    if (!(mv > 0.6 ? h > 0.994 - (mv - 0.6) * 0.022 : h > 0.9996)) continue;
    const q = hash(x, y, 132);
    if (q < 0.42) { put(x, y + 1, 0x3e7a34); if (q < 0.2) { put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); } else put(x, y, 0xf6f4ec); }   // prästkrage
    else if (q < 0.64) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }                       // maskros
    else if (q < 0.76) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }                       // blåklocka
    else if (q < 0.88) { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }                       // rödklöver
    else if (q < 0.94 && k === 1) { put(x, y, 0xd8342c); put(x + 1, y, 0xb02620); put(x, y + 1, 0x3e7a34); }   // vallmo i dikesrenen
    else put(x, y, 0xfbe45a);                                                                 // smörblomma
  }
  // trampstigar och traktorspår (bara över gräs)
  const trail = (ax, ay, bx, by, wd, seed = 140, dens = 1.4) => {
    const ll = (bx - ax) ** 2 + (by - ay) ** 2;
    for (let y = Math.floor(Math.min(ay, by) - wd - 2); y < Math.max(ay, by) + wd + 2; y++) for (let x = Math.floor(Math.min(ax, bx) - wd - 2); x < Math.max(ax, bx) + wd + 2; x++) {
      if (!isG(x, y)) continue;
      const t = clamp01(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ll);
      const q = 1 - (Math.hypot(x - (ax + (bx - ax) * t), y - (ay + (by - ay) * t)) + (vnoise(x, y, 4, seed) - 0.5) * 2) / wd;
      if (q <= 0) continue;
      if (bayer(x, y) < q * dens) put(x, y, mix(0x9a8458, 0x7e6a44, hash(x, y, seed + 1)));
      else put(x, y, mix(get(x, y), 0xa8a860, 0.35));
    }
  };
  trail(1084, 411, 1040, 424, 3); trail(1040, 424, SPANG.x1, 428, 3); trail(SX, 428, 930, 436, 3); trail(930, 436, 908, 482, 2.6, 142, 1.1); trail(908, 482, 870, 496, 2.2, 143, 0.8);
  trail(140, 306, 150, 318, 2.6, 144, 1); trail(1236, 412, 1300, 440, 2.4, 145, 0.9); trail(1300, 440, 1392, 430, 2.2, 146, 0.7);
  for (let y = 300; y < 478; y++) for (const rx of [548, 556]) {                              // traktorvägen mellan fälten: två hjulspår
    const x = rx + Math.round(Math.sin(y / 37) * 2);
    for (let d = -1; d <= 1; d++) { if (!isG(x + d, y)) continue; if (d === 0 || hash(x + d, y, 147) > 0.45) put(x + d, y, mul(pick(EARTH, 1 + vnoise(x + d, y, 5, 148) * 2.6), d === 0 ? 0.9 : 1)); else put(x + d, y, mix(get(x + d, y), 0xa8a860, 0.3)); }
  }
  for (let x = 80; x < 560; x++) for (const ry of [479, 486]) {                               // och vändtegen söder om vetet (tunnar ut västerut)
    const y = ry + Math.round(Math.sin(x / 41) * 1.6);
    if (hash(x, ry, 149) > smooth(80, 420, x) * 0.9 + 0.05) continue;
    for (let d = 0; d <= 1; d++) if (isG(x, y + d)) put(x, y + d, mul(pick(EARTH, 1 + vnoise(x, y + d, 5, 148) * 2.6), d ? 1 : 0.9));
  }
  // stenar i gräset och mullvadshögar
  for (let k = 0; k < 150; k++) {
    const x = 20 + ((hash(k, 1, 170) * (LW - 40)) | 0), y = 118 + ((hash(k, 2, 170) * (LH - 126)) | 0), r = 1.3 + hash(k, 3, 170) * 2.2;
    let ok = true;
    for (let dy = -4; dy <= 4 && ok; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (!isG(x + dx, y + dy)) { ok = false; break; }
    if (!ok || K[y * LW + x] === 2) continue;
    if (k % 9 === 0) { ellipse(x, y, 3.5, 2, (px, py, t) => put(px, py, py < y - 0.5 ? (t < 0.5 ? 0x8a6c4c : 0x72563a) : 0x5a4230)); for (let dx = -3; dx < 5; dx++) shade(x + dx, y + 2, 0.8); continue; }
    stone(x, y, r + 0.4, r * 0.7 + 0.3, pick(STONE, hash(k, 4, 170) * 5), 171 + k);
    if (hash(k, 5, 170) > 0.5) { put(x - r - 1, y + 1, GR[1]); put(x - r - 1, y, GR[4]); put(x + r + 1, y, GR[3]); }
    if (hash(k, 6, 170) > 0.7) put(x - 1, y - 1, 0x6a8a3a);                                   // mossa
  }

}
function paintEdges(M) {
  // ---- kanter: gräset står högre än grus, sand och jord (ljus kant uppåt, skugga nedåt)
  for (let y = 112; y < LH - 2; y++) for (let x = 1; x < LW - 1; x++) {
    const i = y * LW + x, m = M[i];
    if (m === G) {
      if (loose(M[i + LW])) { put(x, y, GR[hash(x, y, 500) > 0.5 ? 0 : 1]); shade(x, y + 1, 0.8); if (hash(x, y, 501) > 0.72) { put(x, y + 1, GR[1]); shade(x, y + 2, 0.86); } }
      else if (loose(M[i - LW])) { if (hash(x, y, 502) > 0.3) put(x, y, GR[hash(x, y, 503) > 0.5 ? 5 : 4]); if (hash(x, y, 504) > 0.72) put(x, y - 1, GR[3]); }
      else if (loose(M[i - 1])) { if (hash(x, y, 505) > 0.5) put(x, y, GR[4]); }
      else if (loose(M[i + 1])) { if (hash(x, y, 505) > 0.4) put(x, y, GR[1]); shade(x + 1, y, 0.86); }
    } else if (m === RD) {
      if (M[i + LW] !== RD && x > 60) { shade(x, y + 1, 0.74); if (bayer(x, y) < 0.5) shade(x, y + 2, 0.9); }
    } else if (m === SO) {
      const up = M[i - LW], lf = M[i - 1];
      if (up === WH || up === RP) shade(x, y, 0.66); else if (M[i - 2 * LW] === WH || M[i - 2 * LW] === RP) { if (bayer(x, y) < 0.6) shade(x, y, 0.82); }
      else if (lf === WH || lf === RP) shade(x, y, 0.74);
    } else if ((m === WH || m === RP) && M[i - 1] === SO) put(x, y, mix(get(x, y), 0xfff8d0, 0.25));
  }
  // åkerogräs i vetekanten: vallmo och blåklint
  for (let k = 0; k < 260; k++) {
    const side = hash(k, 1, 510), e = 4 + ((hash(k, 2, 510) ** 2 * 26) | 0);
    const x = side < 0.7 ? VETE[0] + 6 + ((hash(k, 3, 510) * (VETE[2] - VETE[0] - 12)) | 0) : side < 0.85 ? VETE[0] + e : VETE[2] - 1 - e;
    const y = side < 0.45 ? VETE[1] + e : side < 0.7 ? VETE[3] - 1 - e : VETE[1] + 6 + ((hash(k, 3, 510) * (VETE[3] - VETE[1] - 12)) | 0);
    if (at(x, y) !== WH) continue;
    if (k % 3) { put(x, y, 0xd8342c); if (k % 2) put(x + 1, y, 0xb02620); } else put(x, y, 0x4a6ad8);
  }

}
function paintPens() {
  // ---- hagarna
  // kohagen: en slingrande kostig, nötta fläckar, upptrampat längs södra staketet, komockor
  const wear = (cx, cy, rx, ry, seed, ramp = EARTH) => ellipse(cx, cy, rx, ry, (x, y, t) => {
    if (!isG(x, y)) return;
    const q = 1 - t + (vnoise(x, y, 4, seed) - 0.5) * 0.5;
    if (q > 0.35 || bayer(x, y) < q * 2.2) put(x, y, rampPx(x, y, ramp, seed + 1, 0.05)); else if (q > 0) put(x, y, mix(get(x, y), 0xa8a860, 0.3));
  });
  const [kx0, ky0, kx1, ky1] = KOHAGE;
  for (let x = kx0 + 14; x < kx1 - 14; x++) {
    const yc = 148 + Math.sin(x / 62) * 13 + Math.sin(x / 23) * 4;
    for (let d = -2; d <= 2; d++) { const y = Math.round(yc + d), q = 1 - Math.abs(d) / 2.6 + (vnoise(x, y, 5, 520) - 0.5) * 0.6; if (isG(x, y) && bayer(x, y) < q * 1.1) put(x, y, mix(0x9a8458, 0x7e6a44, hash(x, y, 521))); }
  }
  wear(300, 128, 15, 5, 522); wear(520, 168, 18, 6, 524); wear(168, 170, 14, 5, 526); wear(604, 130, 11, 5, 528);
  for (const [x0, , x1, y1, s] of [[...KOHAGE, 530], [...FARHAGE, 532]]) for (let x = x0 + 4; x < x1 - 4; x++) for (let y = y1 - 9; y < y1 - 3; y++) if (isG(x, y) && bayer(x, y) < (vnoise(x, y, 22, s) - 0.42) * 3.2 - Math.abs(y - (y1 - 6 + Math.sin(x / 19) * 1.5)) * 0.3) put(x, y, mix(0x9a8458, 0x7e6a44, hash(x, y, s + 1)));
  for (let k = 0; k < 9; k++) { const x = kx0 + 20 + ((hash(k, 1, 534) * (kx1 - kx0 - 40)) | 0), y = ky0 + 8 + ((hash(k, 2, 534) * (ky1 - ky0 - 20)) | 0); if (!isG(x, y)) continue; put(x, y, 0x4a3a24); put(x + 1, y, 0x5a4830); put(x + 2, y, 0x4a3a24); put(x + 1, y - 1, 0x6a5636); shade(x + 1, y + 1, 0.82); }
  // fårhagen: nött vid muren, stenar, och stengärdsgården mot vägen (två skift fältsten, mossa, slagskugga)
  const [fx0, fy0, fx1, fy1] = FARHAGE;
  wear(1300, 166, 16, 5, 536); wear(1560, 140, 13, 5, 538); wear(1660, 168, 12, 4, 540);
  for (let k = 0; k < 14; k++) { const x = fx0 + 10 + ((hash(k, 1, 542) * (fx1 - fx0 - 20)) | 0), y = fy0 + 8 + ((hash(k, 2, 542) * (fy1 - fy0 - 24)) | 0); if (isG(x, y) && isG(x + 3, y + 2) && isG(x - 3, y - 2)) stone(x, y, 1.6 + hash(k, 3, 542) * 1.6, 1.2 + hash(k, 3, 542), pick(STONE, hash(k, 4, 542) * 5), 543 + k); }
  for (let x = fx0; x < fx1; x++) { for (let y = fy1 - 6; y <= fy1; y++) put(x, y, 0x4a443c); shade(x + 1, fy1 + 1, 0.66); shade(x + 1, fy1 + 2, bayer(x, 0) < 0.5 ? 0.8 : 0.9); }
  for (let x = fx0, k = 0; x < fx1; k++) { const w = 4 + ((hash(k, 1, 545) * 5) | 0); stone(x + w / 2, fy1 - 1.4, w / 2 + 0.3, 2.3, pick(STONE, hash(k, 2, 545) * 5), 546 + k, false); x += w; }
  for (let x = fx0 + 2, k = 0; x < fx1 - 2; k++) { const w = 3 + ((hash(k, 1, 547) * 5) | 0); if (hash(k, 3, 547) > 0.07) stone(x + w / 2, fy1 - 5.2, w / 2 + 0.3, 2, pick(STONE, hash(k, 2, 547) * 5), 548 + k, false); x += w; }
  for (let x = fx0; x < fx1; x++) { if (vnoise(x, 0, 9, 549) > 0.66 && hash(x, 1, 549) > 0.35) put(x, fy1 - 7 + ((hash(x, 2, 549) * 2) | 0), hash(x, 3, 549) > 0.5 ? 0x6a8a3a : 0x52742e); if (hash(x, 4, 549) > 0.88) tuft(x, fy1 + 1, 550); }
  // hönsgården: krafsspår, sandbad, korn och fjädrar
  const [hx0, hy0, hx1, hy1] = HONSGARD;
  for (const [cx, cy] of [[hx0 + 16, hy0 + 20], [hx1 - 18, hy0 + 12]]) { ellipse(cx, cy, 5.5, 2.8, (x, y, t) => put(x, y, t > 0.72 ? (y < cy ? HSAND[0] : HSAND[4]) : HSAND[1])); }
  for (let k = 0; k < 46; k++) { const x = hx0 + 4 + ((hash(k, 1, 552) * (hx1 - hx0 - 10)) | 0), y = hy0 + 5 + ((hash(k, 2, 552) * (hy1 - hy0 - 9)) | 0), d = hash(k, 3, 552) > 0.5 ? 1 : -1; for (let j = 0; j < 3; j++) put(x + j * d, y + j, HSAND[0]); put(x + 3 * d, y + 2, HSAND[4]); }
  for (let k = 0; k < 60; k++) { const a = hash(k, 1, 554) * 6.28, r = hash(k, 2, 554) ** 1.5 * 12, x = Math.round((k % 2 ? hx0 + 40 : hx0 + 22) + Math.cos(a) * r), y = Math.round((k % 2 ? hy0 + 22 : hy0 + 9) + Math.sin(a) * r * 0.5); if (at(x, y) === HS) put(x, y, hash(k, 3, 554) > 0.4 ? 0xe8c84a : 0xc89a30); }
  for (let k = 0; k < 9; k++) { const x = hx0 + 5 + ((hash(k, 1, 556) * (hx1 - hx0 - 10)) | 0), y = hy0 + 5 + ((hash(k, 2, 556) * (hy1 - hy0 - 8)) | 0); put(x, y, 0xf4efe2); put(x + 1, y - 1, 0xfff8ec); shade(x + 1, y, 0.86); }
  for (let x = hx0; x < hx1; x++) for (let j = 0; j < 2; j++) { shade(x, hy0 + j, 0.86); shade(x, hy1 - 1 - j, 0.9); }
  // hästhagen: hovavtryck, lera vid grinden, hö och hästbollar
  const hoof = (x, y, ramp, d) => { put(x, y, ramp[0]); put(x + 1, y, ramp[0]); put(x + (d > 0 ? 1 : 0), y + 1, ramp[4]); };
  for (let k = 0; k < 190; k++) { const x = HASTHAGE[0] + 5 + ((hash(k, 1, 560) * (HASTHAGE[2] - HASTHAGE[0] - 10)) | 0), y = HASTHAGE[1] + 4 + ((hash(k, 2, 560) * (HASTHAGE[3] - HASTHAGE[1] - 8)) | 0); if (at(x, y) === HD && at(x + 1, y + 1) === HD) hoof(x, y, EARTH, k & 1); }
  ellipse(1497, HASTHAGE[1] + 10, 11, 4, (x, y, t) => { if (at(x, y) === HD && bayer(x, y) < (1 - t) * 2.4) put(x, y, hash(x, y, 561) > 0.8 ? 0x6a5a44 : hash(x, y, 561) < 0.3 ? 0x3e3020 : 0x4a3a28); });
  for (let k = 0; k < 70; k++) { const a = hash(k, 1, 562) * 6.28, r = hash(k, 2, 562) * 11, x = Math.round(1566 + Math.cos(a) * r), y = Math.round(346 + Math.sin(a) * r * 0.5), c = hash(k, 3, 562) > 0.5 ? 0xe0c870 : 0xc4a850; put(x, y, c); put(x + (k & 1 ? 1 : -1), y + (k % 3 ? 0 : 1), mul(c, 0.86)); }
  for (const [x, y] of [[1420, 380], [1548, 420], [1470, 452], [1580, 386]]) { put(x, y, 0x4a3a24); put(x + 1, y, 0x5a4830); put(x + 2, y, 0x4a3a24); put(x, y - 1, 0x6a5636); put(x + 1, y - 1, 0x5a4830); shade(x + 1, y + 1, 0.8); shade(x + 2, y + 1, 0.8); }
  // ridbanan: hovspår runt banan och uppsparkad sand vid hindren
  {
    const hx = (RIDBANA[0] + RIDBANA[2]) / 2, hy = (RIDBANA[1] + RIDBANA[3]) / 2, rx = (RIDBANA[2] - RIDBANA[0]) / 2 - 20, ry = (RIDBANA[3] - RIDBANA[1]) / 2 - 16;
    for (let k = 0; k < 230; k++) { const a = k / 230 * 6.283, o = (k & 1 ? 2.5 : -2.5) + (hash(k, 1, 570) - 0.5) * 6; hoof(Math.round(hx + Math.cos(a) * (rx + o)), Math.round(hy + Math.sin(a) * (ry + o * 0.7)), SAND, k & 2); }
    for (const h of HINDER) for (const sx of [-15, 15]) {
      ellipse(h.x + sx, h.y + 1, 9, 4, (x, y, t) => { if (at(x, y) === AR && bayer(x, y) < (1 - t) * 1.3) put(x, y, SAND[hash(x, y, 571) > 0.6 ? 0 : 1]); });
      for (let k = 0; k < 5; k++) hoof(h.x + sx + ((hash(k, h.x, 572) * 14 - 7) | 0), h.y - 2 + ((hash(k, h.x + sx, 573) * 6) | 0), SAND, k & 1);
    }
  }
  // gårdsplanen: hjulspår i gruset ut mot vägen, lite halm och en oljefläck vid ladan
  for (let y = 184; y < 218; y++) for (const rx of [862, 870]) { const x = rx + Math.round(Math.sin(y / 9) * 0.6); if ((at(x, y) === PA || at(x, y) === YD || at(x, y) === VG) && hash(x, y, 580) > 0.2) { shade(x, y, 0.86); if (hash(x, y, 581) > 0.5) shade(x + 1, y, 0.93); } }
  for (let x = 700; x < 1100; x++) for (const ry of [186, 189]) { const y = ry + Math.round(Math.sin(x / 33)); if (at(x, y) === YD && hash(x, y, 582) > 0.3) shade(x, y, 0.9); }
  for (let k = 0; k < 40; k++) { const x = 936 + ((hash(k, 1, 584) * 60) | 0), y = 184 + ((hash(k, 2, 584) * 7) | 0); if (at(x, y) === YD) { put(x, y, 0xe0c870); put(x + 1, y, 0xc4a850); } }

}
function paintBrook() {
  // ---- bäcken: glitter, stenar, vass; kulvertens mynning; diket norr om vägen
  for (let y = 308; y < LH; y++) {
    const cx = BACK_X(y), hw = brookHW(y);
    for (let x = Math.ceil(cx - hw); x < cx + hw - 1; x++) if (at(x, y) === WA && at(x + 1, y) === WA && hash(x, y, 590) > 0.975 && vnoise(x, y, 9, 591) > 0.4) { put(x, y, 0xeaf8ff); put(x + 1, y, WAT[5]); }
    if (at(Math.floor(cx - hw) - 1, y) === BK) shade(Math.floor(cx - hw), y, 0.8);                // västra bankens skugga i vattnet
  }
  for (let k = 0, y = 310; y < LH - 4; k++) {
    const cx = BACK_X(y), hw = brookHW(y), side = hash(k, 1, 592) > 0.5 ? 1 : -1, big = hash(k, 2, 592);
    if (!(y > SPANG.y0 - 6 && y < SPANG.y1 + 5)) {
      if (big > 0.78) { const x = cx + (hash(k, 3, 592) - 0.5) * hw; stone(x, y, 2.6, 1.8, pick(STONE, hash(k, 4, 592) * 5), 593 + k, false); for (let dx = -3; dx <= 3; dx++) if (at(x + dx, y + 2) === WA) put(x + dx, y + 2, dx & 1 ? WAT[5] : WAT[4]); put(x - 3, y + 1, WAT[5]); put(x + 3, y + 1, WAT[4]); }
      else stone(cx + side * (hw + 1.6), y, 1.8 + big * 2.2, 1.4 + big * 1.4, pick(STONE, hash(k, 4, 592) * 5), 593 + k);
    }
    y += 5 + ((hash(k, 5, 592) * 9) | 0);
  }
  const reeds = (bx, by, n, seed) => {
    for (let j = 0; j < n; j++) {
      const x = Math.round(bx + (hash(j, 1, seed) - 0.5) * 9), y0 = Math.round(by + (hash(j, 2, seed) - 0.5) * 4), hgt = 5 + ((hash(j, 3, seed) * 6) | 0), lean = hash(j, 4, seed) > 0.6 ? 1 : hash(j, 4, seed) < 0.25 ? -1 : 0;
      shade(x + 1, y0 + 1, 0.8);
      for (let q = 0; q < hgt; q++) put(x + (q > hgt * 0.6 ? lean : 0), y0 - q, q < 2 ? 0x2f5a2a : q < hgt - 2 ? 0x4c8236 : 0x9ab050);
      if (hash(j, 5, seed) > 0.55) { put(x + lean, y0 - hgt, 0x6a4426); put(x + lean, y0 - hgt - 1, 0x543218); put(x + lean, y0 - hgt - 2, 0x8a9a48); }
    }
  };
  for (let k = 0, y = 316; y < LH - 2; k++) { if (!(y > SPANG.y0 - 12 && y < SPANG.y1 + 14)) { const side = k & 1 ? 1 : -1; reeds(BACK_X(y) + side * (brookHW(y) + 1), y, 5 + ((hash(k, 1, 596) * 5) | 0), 597 + k * 7); } y += 13 + ((hash(k, 2, 596) * 16) | 0); }
  // kulvertens mynning söder om vägen: huggen sten med valv, bäcken rinner ut ur mörkret
  for (let y = 293; y < 304; y++) for (let x = CXS - 14; x <= CXS + 14; x++) {
    const j = y - 293, lx = (x - CXS + 14 + (((j - 2) / 3 | 0) & 1) * 3) % 6, b = pick(STONE, hash(((x + (((j - 2) / 3 | 0) & 1) * 3) / 6) | 0, (j - 2) / 3 | 0, 600) * 5);
    const arch = Math.hypot((x + 0.5 - CXS) / 7.5, (y + 0.5 - 304) / 7);
    if (Math.abs(x - CXS) > 14 - (j < 2 ? 0 : 0) || (Math.abs(x - CXS) > 11 && j > 6)) continue;
    let c = j < 2 ? mix(b, 0xfff8ec, j === 0 ? 0.4 : 0.22) : (j - 2) % 3 === 2 || lx === 5 ? 0x4e4a42 : (j - 2) % 3 === 0 ? mix(b, 0xfff8ec, 0.12) : mul(b, 0.84);
    if (arch < 1) c = arch > 0.8 ? 0x2a2c30 : y > 301 ? WAT[0] : 0x16181c; else if (arch < 1.3 && j >= 2) c = mix(b, 0xfff8ec, (x < CXS ? 0.28 : 0.08));
    put(x, y, c);
  }
  for (let x = CXS - 14; x <= CXS + 14; x++) { if (at(x, 304) !== WA) { shade(x + 1, 304, 0.68); if (x & 1) shade(x + 1, 305, 0.86); } else { shade(x, 304, 0.7); shade(x, 305, 0.82); } if (hash(x, 9, 601) > 0.8) put(x, 293, 0x6a8a3a); }
}
function paintRoad(rn, rs) {
  // ---- landsvägen
  // markeringar: sliten mittlinje och streckade kantlinjer (färgen nöts bort i hjulspåren och mot kanten)
  for (let x = 0; x < LW; x++) {
    const w0 = 0.04 + 0.1 * smooth(0, 300, x);
    if (x % 24 < 12) for (const y of [MID - 1, MID]) mark(x, y, 0xdcd8c8, w0 + vnoise(x, y, 7, 33) * 0.3 + (vnoise(x, 0, 60, 34) > 0.7 ? 0.35 : 0));
    if (x % 6 < 3) for (const y of [R0 + 2, R1 - 3]) if (isRD(x, y)) mark(x, y, 0xd0ccbc, w0 + 0.04 + vnoise(x, y, 9, 35) * 0.4);
  }
  // lagningar: nyare, mörkare asfalt med skarpa kanter och tätad fog
  const patch = (x0, y0, w, h, tone, seed) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (!isRD(x, y) || y < R0 + 1 || y > R1 - 2) continue;
      const kant = x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1;
      if (kant) put(x, y, hash(x, y, seed) > 0.22 ? 0x232429 : mul(get(x, y), 0.72));
      else { let c = asphalt(x, y, tone); if (y === y0 + 1) c = mix(c, 0x8a8a8a, 0.12); put(x, y, c); }
    }
    for (let x = x0 + 1; x < x0 + w + 1; x++) if (isRD(x, y0 + h)) shade(x, y0 + h, 0.88);
  };
  for (let k = 0; k < 17; k++) {
    const x = 90 + k * 136 + ((hash(k, 1, 400) * 70) | 0), w = 12 + ((hash(k, 2, 400) * 34) | 0), h = 6 + ((hash(k, 3, 400) * 10) | 0);
    const y = hash(k, 4, 400) < 0.5 ? R0 + 3 + ((hash(k, 5, 400) * 8) | 0) : R1 - 4 - h - ((hash(k, 5, 400) * 8) | 0);
    if (x + w > BRO.x0 - 6 && x < BRO.x1 + 6) continue;
    patch(x, y, w, h, hash(k, 6, 400) < 0.65 ? -0.14 - hash(k, 7, 400) * 0.1 : 0.1, 401 + k);
  }
  patch(1296, R0, 6, R1 - R0, -0.18, 440); patch(1718, 263, 150, 4, -0.16, 441);
  // sprickor: tvärs över (tjälsprickor), längs mittskarven och i kanterna
  for (let k = 0; k < 9; k++) {
    const x = 70 + k * 262 + ((hash(k, 1, 405) * 60) | 0), up = hash(k, 2, 405) > 0.5;
    if (x > BRO.x0 - 8 && x < BRO.x1 + 8) continue;
    crack(x, up ? R1 - 2 : R0 + 1, 10 + ((hash(k, 3, 405) * 22) | 0), 406 + k * 31, { vert: true, dy: up ? -1 : 1, sealed: hash(k, 4, 405) > 0.6, branch: true, weeds: 0.04 });
  }
  for (let k = 0; k < 7; k++) {
    const x = 60 + ((hash(k, 1, 407) * (LW - 200)) | 0), y = [MID + 1, MID - 2, R0 + 5, R1 - 6, 238, 264][(hash(k, 2, 407) * 6) | 0];
    crack(x, y, 18 + ((hash(k, 3, 407) * 40) | 0), 408 + k * 29, { sealed: hash(k, 4, 407) > 0.5, branch: false });
  }
  for (let k = 0; k < 5; k++) {                                                              // krackelering vid kanterna
    const x = 120 + ((hash(k, 1, 409) * (LW - 240)) | 0), y = hash(k, 2, 409) > 0.5 ? R0 + 4 : R1 - 6;
    if (x > BRO.x0 - 20 && x < BRO.x1 + 8) continue;
    for (let j = 0; j < 6; j++) crack(x + ((hash(j, k, 410) * 14) | 0), y + ((hash(j, k, 411) * 5 - 2) | 0), 4 + ((hash(j, k, 412) * 6) | 0), 413 + k * 7 + j, { vert: j % 2 === 0 });
  }
  pothole(1562, R1 - 9, 4.2, 2.3, 414, true); pothole(424, R0 + 8, 3.6, 2, 416, false); pothole(2080, MID + 6, 3, 1.8, 418, false);
  for (const [x, y, rx, ry, a] of [[214, 263, 7, 2.6, 0.3], [692, 237, 6, 2.2, 0.28], [1150, 265, 8, 2.4, 0.26], [1840, 240, 6, 2.2, 0.3], [2260, 262, 7, 2.5, 0.26]]) stain(x, y, rx, ry, a);
  // lera från traktorn ut på vägen, grus från gårdens infart, halmstrån från skörden
  for (let k = 0; k < 180; k++) {
    const t = hash(k, 1, 430) ** 1.6, wheel = k & 1 ? 0 : 8, bx = 548 + wheel + t * 190, by = R1 - 2 - Math.min(1, t * 5) * (10 + wheel * 0.9) + (hash(k, 2, 430) - 0.5) * 2.4;
    if (!isRD(bx, by)) continue;
    const c = hash(k, 3, 430) > 0.5 ? 0x6a5236 : 0x54402a;
    put(bx, by, c); if (t < 0.3 && hash(k, 4, 430) > 0.4) { put(bx + 1, by, mul(c, 1.15)); shade(bx + 1, by + 1, 0.8); }
  }
  for (let k = 0; k < 150; k++) { const x = 866 + (hash(k, 1, 432) - 0.5) * 34, y = R0 + 1 + hash(k, 2, 432) ** 2.2 * 12; if (isRD(x, y)) { put(x, y, [0xd4c4a4, 0xb8a888, 0x9a948a][(hash(k, 3, 432) * 3) | 0]); if (hash(k, 4, 432) > 0.6) shade(x, y + 1, 0.8); } }
  // ogräs i asfaltkanten
  for (let x = 66; x < LW; x++) { if (hash(x, 1, 436) > 0.955 && isRD(x, rn[x])) tuft(x, rn[x] + 1, 437, hash(x, 2, 436) > 0.7); if (hash(x, 3, 436) > 0.955 && isRD(x, rs[x] - 1)) tuft(x, rs[x] - 1, 438, hash(x, 4, 436) > 0.7); }
  // stadens kantsten som tar slut (trottoaren löses upp i grus och gräs)
  for (let x = 0; x < 58; x++) {
    const st = (x / 9) | 0;
    if (hash(st, 1, 358) < (x - 22) / 40) continue;
    const j = x % 9 === 8;
    put(x, R0 - 2, j ? 0x6e6a62 : mul(0xd6d1c7, 0.94 + hash(x, 2, 358) * 0.1)); put(x, R0 - 1, j ? 0x5e5a54 : mul(0xa29d94, 0.94 + hash(x, 3, 358) * 0.1));
    put(x, R1, j ? 0x6e6a62 : mul(0xd6d1c7, 0.94 + hash(x, 4, 358) * 0.1)); put(x, R1 + 1, j ? 0x5e5a54 : mul(0xa29d94, 0.94 + hash(x, 5, 358) * 0.1)); shade(x, R1 + 2, 0.8);
  }
  for (let k = 0; k < 26; k++) { const x = 4 + ((hash(k, 1, 359) * 56) | 0), y = (k & 1 ? 190 : 280) + ((hash(k, 2, 359) * 22) | 0); if (at(x, y) === CC && hash(k, 3, 359) > x / 80) continue; if (at(x, y) === CC || at(x, y) === VG) tuft(x, y, 360 + k, hash(k, 4, 359) > 0.6); }

}
function paintBridge() {
  // ---- stenbron: räcken av huggen sten på båda sidor, slagskugga åt sydost
  const parapet = (yt, seed) => {
    const x0 = BRO.x0 - 2, x1 = BRO.x1 + 2;
    for (let x = x0 + 1; x < x1 + 2; x++) { shade(x, yt + 7, 0.62); shade(x, yt + 8, bayer(x, 0) < 0.5 ? 0.76 : 0.88); }
    for (let x = x0; x < x1; x++) {
      const pil = x < x0 + 5 || x >= x1 - 5;
      for (let j = pil ? -1 : 0; j < 7; j++) {
        const y = yt + j, row = j < 2 ? 0 : j < 5 ? 1 : 2, off = row === 1 ? 4 : 0, bw = row === 0 ? 9 : 8, lx = (x - x0 + off) % bw;
        const b = pil ? 0xb0a898 : pick(STONE, hash(((x - x0 + off) / bw) | 0, row, seed) * 5);
        let c;
        if (j < 2) c = lx === bw - 1 && !pil ? mul(b, 0.74) : mix(b, 0xfff8ec, j <= 0 ? 0.42 : 0.24);          // ovansidan i ljuset
        else if (!pil && (lx === bw - 1 || j === 4)) c = 0x4e4a42;                                         // fogar
        else c = mul(b, j === 2 ? 0.92 : j === 6 ? 0.66 : 0.8);
        if (pil && (x === x0 + 4 || x === x1 - 1)) c = mul(c, 0.72); else if (pil && (x === x0 || x === x1 - 5) && j > 1) c = mix(c, 0xfff8ec, 0.12);
        c = mul(c, 0.95 + hash(x, y, seed + 1) * 0.08);
        if (j > 1 && vnoise(x, y, 5, seed + 2) > 0.72 && hash(x, y, seed + 3) > 0.4) c = mix(c, 0x5a7a34, 0.55);   // mossa
        put(x, y, c);
      }
    }
  };
  parapet(R0 - 7, 610); parapet(R1 - 1, 614);
  // ---- spången: plankor på två bärlinor, skugga på vattnet
  {
    const x0 = SX, x1 = SPANG.x1, y0 = SPANG.y0, y1 = SPANG.y1;
    for (let x = x0 + 1; x < x1 + 1; x++) for (let j = 0; j < 3; j++) { const m = at(x, y1 + j); if (m === WA || m === BK) shade(x, y1 + j, j === 2 ? 0.84 : 0.68); else if (j === 0) shade(x, y1, 0.8); }
    for (let x = x0; x < x1; x++) {
      const pk = ((x - x0) / 4) | 0, lx = (x - x0) % 4, b = [0x9a6c3e, 0xa87848, 0x8e6238, 0xb08454][(hash(pk, 1, 620) * 4) | 0], sk = hash(pk, 2, 620) > 0.8 ? 1 : 0;
      for (let y = y0 - sk; y < y1 + (hash(pk, 3, 620) > 0.8 ? 1 : 0); y++) {
        let c = lx === 3 ? 0x4a3220 : lx === 0 ? mix(b, 0xfff8ec, 0.16) : mul(b, 0.94 + vnoise(x, y, 3, 621) * 0.12);
        if (lx !== 3 && Math.abs(y - (y0 + y1) / 2 + Math.sin(x / 7)) < 3 && hash(x, y, 622) > 0.4) c = mix(c, 0xd8b888, 0.25);       // nött där man går
        if (lx !== 3 && (y === y0 + 2 || y === y1 - 3)) c = lx === 1 ? 0x3a2a1e : mul(c, 0.86);                                     // spikar längs bärlinorna
        if (y >= y1 - 1) c = mul(c, 0.7);
        put(x, y, c);
      }
    }
  }
}
export function paintLand() {
  const P = new Pix(LW, LH);
  use(P);
  const { M, K, rg, f2, rn, rs } = landMask();
  MM = M;
  paintBase(M, K, rg, f2, rn, rs); paintHillDeko(rg, f2); paintGrassDeko(M, K); paintEdges(M); paintPens(); paintBrook(); paintRoad(rn, rs); paintBridge();
  MM = null;
  return P.flush();
}

// ---------------------------------------------------------------- markverktygen för andra scener
// Samma gräs, grus, stenar och tuvor som Landet, för scener som målar en egen bit mark (foodtruckens park,
// js/jobs/jobb-truck.js). use(P) gör P till den aktiva bilden (Pix utan förskjutning), sedan skriver
// put/shade/grassPx … rakt i den. paintLand och hillsCanvas tar själva tillbaka sin bild med use.
export const markVerktyg = { use, put, get, shade, blend, grassPx, gravel, rampPx, stone, tuft, ellipse, vnoise, pick, GR, WEED, STONE, SAND, EARTH, WAT };
