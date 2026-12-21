// 🦁 DJURPARKENS PENNOR – samma teknik som Landet efter omritningen (js/landet/karta.js, djur.js, deko.js), samlad här
// så att marken, djuren, staketen och rekvisitan i Djurparken målas likadant: ett pixelkorn, tonramper [mörk … ljus]
// med Bayer-dither i övergångarna (inga mjuka gradienter), ljuset uppifrån vänster, kontur i en mörkare varm ton av
// grannfärgen (aldrig svart) och markskugga under allt som står på marken. Allt målas en gång och cachas.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';

export const INK = 0x2a1c1e, GRADDE = 0xfff8ec, OGA = 0x1a1216;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const pick = (a, v) => a[Math.max(0, Math.min(a.length - 1, v | 0))];

// ---------- paletter (mörk → ljus) ----------
export const P_TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
export const P_GRA = [0x3a342e, 0x5a5146, 0x7c7262, 0x9e9480, 0xbeb49e, 0xd8d0ba];     // grånat trä
export const P_VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
export const P_JARN = [0x101216, 0x1e2228, 0x30363e, 0x4a525c, 0x6e7884];
export const P_STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
export const P_STEN = [0x4c4840, 0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
export const P_KLIPPA = [0x5a4632, 0x7a6044, 0x9c7e58, 0xbc9e70, 0xd8bc8c, 0xecd6a8];   // savannens sandsten
export const P_BLAD = [0x10260f, 0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
export const P_HACK = [0x15301a, 0x204a22, 0x2e652c, 0x427f36, 0x5c9a42, 0x7cb452];
export const P_FALU = [0x4a1410, 0x6e1d16, 0x92281e, 0xae3626, 0xc85440];
export const P_TAK = [0x2a2a30, 0x3c3c44, 0x50505a, 0x686874, 0x84848e];
export const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];       // stadens parkgräs
export const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
export const STONE = [0x9a968c, 0xa8a296, 0x8c8c88, 0xb0a898, 0x8e8478];
export const SAND = [0xb89e72, 0xcbb287, 0xdac59a, 0xe6d4ac, 0xf0e2c0];
export const HSAND = [0x9a7c4c, 0xb08e58, 0xc4a26a, 0xd4b47e, 0xe0c694];
export const SAVANN = [0x9a7a3e, 0xb49248, 0xc8a656, 0xd8b968, 0xe6cc82];
export const EARTH = [0x5a462e, 0x705a3a, 0x867048, 0x988258, 0xac9668];
export const SOIL = [0x46301f, 0x5a3e28, 0x705032, 0x86633e, 0x9c7a50];
export const LERA = [0x3c2a1a, 0x523a24, 0x684a2e, 0x7e5c3a, 0x947048];
export const IS = [0x7e9cb8, 0x9ab8d0, 0xbcd4e6, 0xd8e8f2, 0xeef6fb, 0xfbfdff];
export const WAT = [0x245a80, 0x2f6f9a, 0x3d86b6, 0x55a0cc, 0x7cbee0, 0xc4e8f4];

// tonen i en ramp: v 0..1, Bayer-dither i steget mellan två toner (som deko.js i Landet)
export function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
// rampton för djuren (som djur.js i Landet): u 0..1, ditherstyrka d
export const ton = (pal, u, x, y, d = 0.7) => { const n = pal.length - 1; return pal[Math.max(0, Math.min(n, Math.round(u * n + (bayer(x, y) - 0.5) * d)))]; };

// ---------- brus ----------
export function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// samma brus, men minns senaste rutan (marken målas rad för rad)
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
export const fbm = (x, y, s, seed) => vnoise(x, y, s, seed) * 0.58 + vnoise(x, y, s / 2.3, seed + 1) * 0.28 + vnoise(x, y, s / 5.1, seed + 2) * 0.14;
export function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}

// ---------- bildbufferten (marken): put/get/shade/blend på den aktiva bilden ----------
let D = null, GW = 0, GH = 0, OX = 0, OY = 0;
export const use = (P) => { D = P.d; GW = P.w; GH = P.h; OX = P.ox; OY = P.oy; };
export function put(x, y, c) {
  x = (x | 0) - OX; y = (y | 0) - OY;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255;
}
export function get(x, y) {
  x = (x | 0) - OX; y = (y | 0) - OY;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return 0;
  const i = (y * GW + x) << 2;
  return (D[i] << 16) | (D[i + 1] << 8) | D[i + 2];
}
export function shade(x, y, f) {
  x = (x | 0) - OX; y = (y | 0) - OY;
  if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  const i = (y * GW + x) << 2;
  if (!D[i + 3]) return;
  D[i] *= f; D[i + 1] *= f; D[i + 2] *= f;
}
export const blend = (x, y, c, a) => put(x, y, mix(get(x, y), c, a));

// ---------- markens material (Landets) ----------
const gA = cn(30, 101), gB = cn(30 / 2.3, 102), gC = cn(30 / 5.1, 103), gD = cn(9, 102), gE = cn(3.4, 105), gF = cn(3.4, 105), gG = cn(11, 151), gH = cn(17, 152), gI = cn(7, 153), gJ = cn(90, 160);
// gräs: fläckigt i flera skalor, små tuvor med ljus ovansida. sort: 0 gräs, 1 äng, 2 bete (kort), 3 skogsmark
export function grassPx(x, y, bias = 0, sort = 0, tuv = 0.85) {
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = (gA(x, y) * 0.58 + gB(x, y) * 0.28 + gC(x, y) * 0.14) * 0.6 + gD(x, y) * 0.24 + emb * (sort === 2 ? tuv * 0.6 : tuv) + (hash(x, y, 103) - 0.5) * 0.12 + 0.08 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
  if (sort === 1) c = mix(c, 0x9aa850, 0.2 + gG(x, y) * 0.2);
  else if (sort === 2) c = mix(c, 0x94b04e, 0.14 + gH(x, y) * 0.16);
  else if (sort === 3) c = mix(mul(c, 0.8), 0x5e4c2c, gI(x, y) > 0.5 ? 0.42 : 0.2);
  else if (sort === 4) c = mix(mul(c, 0.84), 0x2a5a30, 0.3);   // djungel: mörkare och blågrönare
  else { const dry = gJ(x, y); if (dry > 0.55) c = mix(c, 0x9aa850, (dry - 0.55) * 0.6); }
  return c;
}
export function gravel(x, y, base, seed) {
  let c = mul(mix(base, mul(base, 1.1), vnoise(x, y, 7, seed)), 0.94 + hash(x, y, seed + 1) * 0.1);
  const h = hash(x, y, seed + 2);
  if (h > 0.93) c = [0xe8dcc0, 0xd4c4a4, 0xa89478, 0x9a948a][(hash(x, y, seed + 3) * 4) | 0];
  else if (hash(x, y - 1, seed + 2) > 0.93) c = mul(c, 0.8);
  else if (h < 0.05) c = mul(c, 0.82);
  return c;
}
// sand/jord med ramp: mjuka fläckar, små gropar med ljus kant
export function rampPx(x, y, ramp, seed, bias = 0, tuv = 0.6) {
  const emb = vnoise(x, y, 2.8, seed + 2) - vnoise(x + 0.7, y + 1.5, 2.8, seed + 2);
  const n = fbm(x, y, 34, seed) * 0.5 + vnoise(x, y, 7, seed + 1) * 0.22 + emb * tuv + (hash(x, y, seed + 3) - 0.5) * 0.06 + 0.16 + bias;
  const k = ramp.length;
  const i = k === 6 ? (n < 0.26 ? 0 : n < 0.38 ? 1 : n < 0.5 ? 2 : n < 0.62 ? 3 : n < 0.76 ? 4 : 5) : (n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4);
  return mul(ramp[i], 0.97 + hash(x, y, seed + 4) * 0.05);
}
// fältsten: rund, ljus uppe till vänster, skugga nere till höger (med slagskugga på marken)
export function stone(cx, cy, rx, ry, base, seed, sh = true) {
  if (sh) for (let x = Math.floor(cx - rx) + 1; x <= Math.ceil(cx + rx) + 1; x++) { shade(x, Math.round(cy + ry), 0.7); if (bayer(x, 0) < 0.5) shade(x, Math.round(cy + ry) + 1, 0.86); }
  ellipse(cx, cy, rx, ry, (x, y, t) => {
    const l = -((x + 0.5 - cx) / rx) * 0.55 - ((y + 0.5 - cy) / ry) * 0.75 + (hash(x, y, seed) - 0.5) * 0.3;
    let c = l > 0.5 ? mix(base, GRADDE, 0.38) : l > 0.05 ? mix(base, GRADDE, 0.12) : l > -0.45 ? mul(base, 0.84) : mul(base, 0.62);
    if (t > 0.8 && l < 0) c = mul(c, 0.82);
    put(x, y, c);
  });
}
export function tuft(x, y, s, big = false, pal = WEED) {
  put(x, y, pal[0]); put(x, y - 1, pal[1]);
  if (hash(x, y, s) > 0.4) put(x - 1, y - 1, pal[2]);
  if (hash(x, y, s + 1) > 0.5) put(x + 1, y - 2, pal[2]);
  if (big) { put(x - 1, y - 2, pal[1]); put(x, y - 3, pal[3]); put(x + 1, y - 1, pal[2]); put(x + 2, y - 2, pal[1]); put(x - 2, y - 1, pal[2]); }
}
// en mjuk dithrad skugga på marken (multiplicerar det som finns)
export function markSkugga(cx, cy, rx, ry, f = 0.72) {
  ellipse(cx, cy, rx, ry, (x, y, t) => { if (t < 0.7 || bayer(x, y) < (1 - t) / 0.3) shade(x, y, f); });
}

// ---------- sprites ----------
// kontur: varje tom pixel intill motivet får en mörkare, varm ton av grannens färg (aldrig ren svart)
export function kontur(P, styrka = 0.4, mot = 0.5) {
  const { w, h, d } = P, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) continue;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const xx = x + dx, yy = y + dy, k = (yy * w + xx) * 4;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || src[k + 3] < 160) continue;
      const c = mix(mul((src[k] << 16) | (src[k + 1] << 8) | src[k + 2], styrka), INK, mot);
      d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
      break;
    }
  }
}
export const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
export const fylld = (P, x, y) => { x = Math.floor(x) - P.ox; y = Math.floor(y) - P.oy; return x >= 0 && y >= 0 && x < P.w && y < P.h && P.d[(y * P.w + x) * 4 + 3] > 0; };
// slagskugga inne i en sprite – bara på tomma pixlar (läggs sist)
export function spriteSkugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
export const skuggpx = (P, x, y, a) => { if (tom(P, x, y)) P.px(x, y, 0x0a0c18, a); };
// liggande bräda/slana: h rader, ljus ovansida → skuggad undersida, ådring längs med
export function brada(P, x, y, w, h, pal, seed = 0, lyft = 0) {
  for (let i = 0; i < w; i++) {
    const g = (hash((x + i) >> 2, y + seed, 5) - 0.5) * 0.16 + (hash(x + i, y, seed + 9) > 0.93 ? -0.18 : 0) + lyft;
    for (let j = 0; j < h; j++) P.px(x + i, y + j, tone(pal, (h === 1 ? 0.7 : 0.92 - (j / (h - 1)) * 0.5) + g, x + i, y + j));
  }
}
// stående stolpe: ljus vänsterkant, skuggad högerkant, ljus topp
export function stolpe(P, x, y0, y1, w, pal, seed = 0) {
  for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) {
    let v = (w === 1 ? 0.62 : 0.86 - (i / (w - 1)) * 0.52) + (hash(x + i, y >> 1, seed) - 0.5) * 0.14 - ((y - y0) / Math.max(1, y1 - y0)) * 0.1;
    if (y === y0) v += 0.2;
    P.px(x + i, y, tone(pal, v, x + i, y));
  }
}
// en yta med plank (lodräta brädor): bredd bw per bräda, ljus mot vänster
export function plank(P, x0, y0, x1, y1, pal, bw = 4, seed = 0, ljus = 0) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = Math.floor((x - x0) / bw), i = (x - x0) % bw;
    let v = 0.62 + ljus - ((x - x0) / Math.max(1, x1 - x0)) * 0.12 + (hash(k, 0, seed) - 0.5) * 0.14 + (hash(x, y >> 2, seed + 1) - 0.5) * 0.08;
    if (i === 0) v -= 0.3; else if (i === 1) v += 0.12;
    if (hash(k, y >> 3, seed + 2) > 0.94 && i === 2) v -= 0.18;   // kvist
    P.px(x, y, tone(pal, v, x, y));
  }
}
const CACHE = new Map();
// en cachad bild: målaren ritar med origo i fotpunkten; (ax, ay) = var origo ligger i bilden
export function bild(key, w, h, ax, ay, fn) { let s = CACHE.get(key); if (s) return s; const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay, w, h }; CACHE.set(key, s); return s; }
export const satt = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
export function spegla(cv) { const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; const c = m.getContext('2d'); c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0); return m; }
// markskuggan som bild: en mjuk, dithrad ellips under fötterna (lite förskjuten från ljuset)
export function skugga(ctx, x, y, rx, ry = 2.5, a = 0.3) {
  const k = `sk|${rx}|${ry}|${a}`;
  let s = CACHE.get(k);
  if (!s) {
    const P = new Pix(Math.ceil(rx * 2) + 2, Math.ceil(ry * 2) + 2);
    for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) {
      const t = Math.hypot((i + 0.5 - P.w / 2) / rx, (j + 0.5 - P.h / 2) / ry);
      if (t < 1 && (t < 0.72 || bayer(i, j) < (1 - t) / 0.28)) P.px(i, j, 0x1a1420, a);
    }
    s = { img: P.flush() }; CACHE.set(k, s);
  }
  ctx.drawImage(s.img, Math.round(x - s.img.width / 2) + 1, Math.round(y - s.img.height / 2));
}
