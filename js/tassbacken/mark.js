// 🐾 TASSBACKENS MARK (omritad 2026-12-21, Carl: «gör om allting så det blir fint»). Målas EN gång till en
// cachad canvas (TW × TH) av paintGround i js/tassbacken/karta.js, med samma teknik som nya Landet
// (js/landet/karta.js: gräsrampen, tuvorna, blommorna, stigarna, kanterna) och staden (js/city/ground.js:
// trottoarplattorna, smågatstenen, kantstenen, rännstenarna, asfalten med lagningar, sprickor och brunnar).
// Ett pixelkorn, platta ytor med tonramper, ljuset uppifrån vänster och skuggor nedåt/åt höger.
//
//   paintMark(L) → canvas   L = layouten ur karta.js (T, HUS, RASTGARD, DAMM, PARK, GRIND, TORG, …)
//
// Ordningen: backen och muren bakom husen → gatan (trottoarer, kantsten, rännstenar, asfalt) → en mask över
// parken söder om gatan (gräs, grus, sand, vatten, strand, torg, rabatter) → varje material för sig →
// kanterna (gräset står högre än grus och sand) → detaljerna (strån, klöver, blommor, stenar, stigar,
// dammens stenkant, vass och näckrosor, bryggan, torgets gatsten och tassmosaik, tassavtryck i sanden).
// Inget här ändrar var man kan gå – gånghindren står i karta.js (hinder()).
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';

// ---------------------------------------------------------------- pixelverktyg (som i Landet och staden)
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
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
const pick = (a, v) => a[Math.max(0, Math.min(a.length - 1, v | 0))];
function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// samma brus, men minns senaste rutan (marken målas rad för rad)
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
function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}

// ---------------------------------------------------------------- material (mörk → ljus)
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];      // stadens parkgräs (som Landet)
const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
const STONE = [0x9a968c, 0xa8a296, 0x8c8c88, 0xb0a898, 0x8e8478];
const SAND = [0xb89e72, 0xcbb287, 0xdac59a, 0xe6d4ac, 0xf0e2c0];
const EARTH = [0x5a462e, 0x705a3a, 0x867048, 0x988258, 0xac9668];
const SOIL = [0x46301f, 0x5a3e28, 0x705032, 0x86633e, 0x9c7a50];
const WAT = [0x245a80, 0x2f6f9a, 0x3d86b6, 0x55a0cc, 0x7cbee0, 0xc4e8f4];
const TRA = [0x4a3220, 0x6a4628, 0x8e6238, 0xa87848, 0xc0965e];
const SLAB = [0xb4ac9e, 0xaca598, 0xbab3a6, 0xa9a59d, 0xb8ae9e, 0xb0a99b];   // stadens trottoarplattor
const SETT = [0x9e9890, 0xa9a298, 0x958f87, 0xaea496, 0x9a948d];            // smågatsten
const ASPH = 0x46484f;

// gräs: fläckigt i flera skalor, små tuvor med ljus ovansida (Landets grassPx). sort 0 park, 1 äng vid vattnet, 2 hundparkens slitna
const gA = cn(30, 101), gB = cn(30 / 2.3, 102), gC = cn(30 / 5.1, 103), gD = cn(9, 102), gE = cn(3.4, 105), gF = cn(3.4, 105), gG = cn(11, 151), gH = cn(17, 152), gJ = cn(90, 160);
function grassPx(x, y, bias, sort) {
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = (gA(x, y) * 0.58 + gB(x, y) * 0.28 + gC(x, y) * 0.14) * 0.6 + gD(x, y) * 0.24 + emb * (sort === 2 ? 0.5 : 0.85) + (hash(x, y, 103) - 0.5) * 0.12 + 0.08 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
  if (sort === 1) c = mix(c, 0x9aa850, 0.12 + gG(x, y) * 0.16);
  else if (sort === 2) c = mix(c, 0x94b04e, 0.16 + gH(x, y) * 0.2);
  else { const dry = gJ(x, y); if (dry > 0.6) c = mix(c, 0x9aa850, (dry - 0.6) * 0.5); }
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
// sand/jord med ramp: mjuka fläckar och små gropar med ljus kant
function rampPx(x, y, ramp, seed, bias = 0, tuv = 0.6) {
  const emb = vnoise(x, y, 2.8, seed + 2) - vnoise(x + 0.7, y + 1.5, 2.8, seed + 2);
  const n = fbm(x, y, 34, seed) * 0.5 + vnoise(x, y, 7, seed + 1) * 0.22 + emb * tuv + (hash(x, y, seed + 3) - 0.5) * 0.06 + 0.16 + bias;
  const i = n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4;
  return mul(ramp[i], 0.97 + hash(x, y, seed + 4) * 0.05);
}
const granite = (x, y, c) => { const h = hash(x, y, 5); return h > 0.9 ? mul(c, 0.76) : h < 0.06 ? mix(c, 0xffffff, 0.3) : mul(c, 0.94 + hash(x, y, 6) * 0.1); };
const grainy = (c, x, y, amt) => mul(c, 1 - amt + hash(x, y, 3) * amt * 2);
// rund sten: ljus uppe till vänster, skugga nere till höger (och slagskugga under)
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

// ---------- stenrader (stadens rows/stones: plattor, smågatsten, rännstenar, murar) ----------
function rows(x0, x1, y0, y1, o) {
  const R = [], rowOf = new Int16Array(y1 - y0), n = x1 - x0;
  let y = y0, r = 0;
  while (y < y1) {
    const h = o.h[0] + ((hash(r, 1, o.seed) * (o.h[1] - o.h[0] + 1)) | 0);
    const k = new Int16Array(n), st = new Int32Array(n), wd = new Int16Array(n);
    let x = o.bond ? x0 - (r & 1) * (o.w[0] >> 1) - (o.shift || 0) : x0 - ((hash(r, 2, o.seed) * o.w[1]) | 0);
    for (let i = 0; x < x1; i++) {
      const w = o.w[0] + ((hash(r, i + 3, o.seed) * (o.w[1] - o.w[0] + 1)) | 0);
      for (let xx = Math.max(x, x0); xx < Math.min(x + w, x1); xx++) { k[xx - x0] = i; st[xx - x0] = x; wd[xx - x0] = w; }
      x += w;
    }
    R.push({ y, h, k, st, wd });
    for (let yy = y; yy < Math.min(y + h, y1); yy++) rowOf[yy - y0] = r;
    y += h; r++;
  }
  const S = { r: 0, k: 0, lx: 0, ly: 0, w: 0, h: 0 };
  return (x, yy) => { const ri = rowOf[yy - y0], Q = R[ri], j = x - x0; S.r = ri; S.k = Q.k[j]; S.lx = x - Q.st[j]; S.ly = yy - Q.y; S.w = Q.wd[j]; S.h = Q.h; return S; };
}
function stones(at, x0, x1, y0, y1, col, o = {}) {
  const hi = o.hi ?? 0.16, lo = o.lo ?? 0.82, jc = o.joint || (() => 0x4a443c), gr = o.grain ?? 0.06;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const s = at(x, y);
    if (s.lx === s.w - 1 || s.ly === s.h - 1) { put(x, y, jc(x, y)); continue; }
    let c = col(s, x, y);
    const L = s.lx, Tt = s.ly, Rr = s.w - 2, B = s.h - 2;
    if (o.round && (L === 0 || L === Rr) && (Tt === 0 || Tt === B)) c = mix(c, jc(x, y), 0.6);
    else if (Tt === 0) c = mix(c, 0xffffff, hi);
    else if (Tt === B) c = mul(c, lo);
    else if (L === 0) c = mix(c, 0xffffff, hi * 0.45);
    else if (L === Rr) c = mul(c, (1 + lo) / 2);
    put(x, y, grainy(c, x, y, gr));
  }
}
const slabCol = (seed) => (s, x, y) => {
  const h = hash(s.r, s.k, seed);
  let c = SLAB[(hash(s.k, s.r, seed + 1) * SLAB.length) | 0];
  if (h > 0.94) c = 0xc4c2ba; else if (h < 0.05) c = mul(c, 0.88);
  c = mul(c, 0.95 + hash(s.r, s.k, seed + 2) * 0.08);
  const gg = hash(x, y, seed + 3);
  if (gg > 0.93) c = mul(c, 0.86); else if (gg < 0.04) c = mix(c, 0xffffff, 0.25);
  return mul(c, 0.96 + vnoise(x, y, 5, seed + 4) * 0.08);
};
const settCol = (seed) => (s) => mul(SETT[(hash(s.r, s.k, seed) * SETT.length) | 0], 0.9 + hash(s.k, s.r, seed + 1) * 0.16);
const slabJoint = (x, y) => mul(0x877f73, 0.92 + hash(x, y, 4) * 0.12);

// ---------- asfalt (stadens, med hjulspåren i körfälten) ----------
const TRACKS = [[233, 236], [240, 244], [259, 262], [266, 270]];
const trackAt = (y) => { for (const t of TRACKS) if (y >= t[0] && y < t[1]) return 1; return 0; };
const aA = cn(2.4, 26), aB = cn(44, 21), aC = cn(10, 22), aD = cn(30, 28), aE = cn(5, 27), aT = cn(18, 25);
function asphalt(x, y, tone = 0, worn = 0.12) {
  const f = aA(x, y);
  let c = mul(ASPH, 1 + (aB(x, y) - 0.5) * 0.12 + (aC(x, y) - 0.5) * 0.08 + (f - 0.5) * 0.12 + tone);
  const tr = trackAt(y) * (0.6 + aT(x, y) * 0.4), h = hash(x, y, 23);
  if (h < 0.06) c = mul(c, 0.8);
  else if (h > 0.992) c = mix(c, 0xaaa49a, 0.6 * (1 - tr * 0.5));
  else if (h > 0.968) c = mix(c, 0x8e8a84, 0.36 * (1 - tr * 0.5));
  else if (h > 0.93 && f > 0.45) c = mix(c, 0x6e7078, 0.3);
  if (tr) c = mul(c, 1 - 0.07 * tr);
  if (worn > 0.02) {
    c = mix(c, mul(0x5f5e5a, 0.94 + aD(x, y) * 0.12), 0.34 * worn);
    if (aE(x, y) > 0.66 && hash(x, y, 29) > 0.6 - worn * 0.2) c = hash(x, y, 30) > 0.55 ? mix(c, 0x827d72, 0.26 * worn) : mul(c, 1 - 0.18 * worn);
  }
  return c;
}
// vägmarkering med slitage (asfalten lyser igenom där färgen nötts bort)
function mark(x, y, col, wear) {
  const h = hash(x, y, 31);
  if (h < wear) return;
  let c = mul(col, 0.9 + hash(x, y, 32) * 0.12);
  if (h < wear + 0.15) c = mix(c, get(x, y), 0.5);
  put(x, y, c);
}
// sprickor: slumpvandring. sealed = tätad med blank svart bitumen
function crack(x, y, len, seed, o) {
  let px = Math.floor(x), py = Math.floor(y);
  for (let i = 0; i < len; i++) {
    if (o.sealed) { put(px, py, 0x1d1e23); if (hash(i, seed, 1) > 0.55) put(px, py + 1, 0x26272d); if (hash(i, seed, 2) > 0.8) put(px, py - 1, 0x3c3e46); }
    else { shade(px, py, 0.55); if (hash(i, seed, 3) > 0.6) blend(px, py + 1, 0xffffff, 0.08); if (o.weeds && hash(i, seed, 7) > 1 - o.weeds) tuft(px, py, seed + i, false); }
    if (o.vert) { py += 1; if (hash(i, seed, 4) < 0.4) px += hash(i, seed, 5) < 0.5 ? -1 : 1; }
    else { px += o.dx || 1; if (hash(i, seed, 4) < 0.38) py += hash(i, seed, 5) < 0.5 ? -1 : 1; }
    py = Math.max(o.y0, Math.min(o.y1 - 1, py));
    if (o.branch && hash(i, seed, 6) > 0.93) crack(px, py, (len - i) >> 1, seed + 17 + i, { ...o, branch: false, vert: !o.vert, dx: 1 });
  }
}
function stain(cx, cy, rx, ry, a, col = 0x1c1e24) {
  ellipse(cx, cy, rx, ry, (x, y, t) => { const q = (1 - t) * 1.6 + (hash(x, y, 91) - 0.5) * 0.5; if (q > 0.2) blend(x, y, col, Math.min(1, q) * a); });
}
// dagvattengaller i rännstenen: järnram och spalter, lite rost
function grate(x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const lx = x - x0, ly = y - y0, edge = lx === 0 || ly === 0 || lx === w - 1 || ly === h - 1;
    let c = edge ? (ly === 0 ? 0x8a8984 : lx === 0 ? 0x6e6d68 : 0x3a3935) : lx % 2 === 0 ? 0x121316 : ly === 1 || lx === 1 ? 0x6e6d6a : 0x55544f;
    if (hash(x, y, 77) > 0.85) c = mix(c, 0x8a5230, 0.45);
    put(x, y, c);
  }
  for (let x = x0 + 1; x <= x0 + w; x++) shade(x, y0 + h, 0.8);
}
// brunnslock (runt, sett snett ovanifrån = ellips) med ram, halkskydd och lite rost
function manhole(cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, t = Math.hypot(dx, dy);
    if (t > 1.2) continue;
    let c;
    if (t > 1) c = 0x34332f;
    else if (t > 0.76) c = dy < -0.25 ? 0xa8a49c : dy > 0.3 ? 0x5a5852 : 0x7e7a72;
    else if (t > 0.42 && t < 0.56) c = 0x4c4a45;
    else { c = (x & 1) === 0 && (y & 1) === 0 ? 0x8c887f : 0x66625b; if (dx + dy < -0.5) c = mix(c, 0xffffff, 0.14); if (vnoise(x, y, 3, 88) > 0.7) c = mix(c, 0x8a5a36, 0.4); }
    put(x, y, c);
  }
}
// fyrkantigt gjutjärnslock i trottoaren
function lid(x0, y0, w, h) {
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
    const lx = x - x0, ly = y - y0;
    let c;
    if (lx < 0 || ly < 0) c = mul(get(x, y), 0.8);
    else if (lx === w || ly === h) c = 0x4e4b46;
    else if (ly === 0) c = 0xc2beb4;
    else if (lx === 0) c = 0xa6a298;
    else if (lx === w - 1 || ly === h - 1) c = 0x6e6a63;
    else c = (lx + ly) & 1 ? 0x7c786f : 0x908b82;
    put(x, y, c);
  }
}
function valve(cx, cy) {
  put(cx, cy - 1, 0x9c988e); put(cx + 1, cy - 1, 0xb2aea4);
  put(cx - 1, cy, 0x7a766e); put(cx, cy, 0x4a5a78); put(cx + 1, cy, 0x3e4c66); put(cx + 2, cy, 0x6a665e);
  put(cx, cy + 1, 0x55524c); put(cx + 1, cy + 1, 0x55524c);
}
// ett tassavtryck (trampdyna + fyra tår), skala 1 eller 2
const TASS = ['.#.#.', '#...#', '.###.', '#####', '.###.'];
function tassPx(x, y, s = 1) { const o = []; TASS.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) o.push([x - 2 * s + i * s + a, y - 2 * s + j * s + b]); }); return o; }
const LITEN_TASS = [[-1, -1], [1, -1], [0, 0], [-1, 1], [0, 1], [1, 1]];   // ett litet hundspår i sanden (3 × 3)

// ---------------------------------------------------------------- backen bakom husen och muren
function paintBacke(L) {
  const { T, TW } = L, MUR = T.BASE - 10;
  // bakom fasaderna syns marken aldrig: där räcker en enkel gräston (det sparar en tredjedel av backens målning)
  const dold = L.HUSLISTA.map((id) => L.HUS[id]).map((H) => [H.x + 2, H.x + H.w - 2, T.BASE - H.h + 2]);
  for (let y = 100; y < MUR; y++) {
    const rad = dold.filter((q) => y >= q[2]);
    for (let x = 0; x < TW; x++) {
      if (rad.some((q) => x >= q[0] && x < q[1])) { put(x, y, GR[2 + (hash(x, y, 99) > 0.5 ? 1 : 0)]); continue; }
      let bias = -0.04 - smooth(MUR - 14, MUR, y) * 0.05;   // lite skugga mot muren och husen
      if (y < 103) bias += 0.08;
      put(x, y, grassPx(x, y, bias, 0));
    }
  }
  // små trädgårdslotter: blommor och strån i backen
  for (let k = 0; k < 260; k++) { const x = (hash(k, 3, 22) * TW) | 0, y = 104 + ((hash(k, 4, 22) * (MUR - 108)) | 0); const c = [0xf6f4ec, 0xf6d23a, 0xe07aa2, 0x9a7ae0, 0xd8342c][k % 5]; put(x, y, c); put(x, y + 1, 0x3e7a34); }
  for (let k = 0; k < 500; k++) { const x = (hash(k, 5, 23) * TW) | 0, y = 104 + ((hash(k, 6, 23) * (MUR - 106)) | 0); put(x, y, GR[1]); put(x, y - 1, GR[3]); if (k & 1) put(x + 1, y - 2, GR[4]); }
  // muren längs backens fot: täckplattor i ljus granit och två skift huggen sten med fogar och mossa
  for (let x = 0; x < TW; x++) { shade(x, MUR - 1, 0.78); put(x, MUR, granite(x, MUR, 0xd8d3c9)); put(x, MUR + 1, granite(x, MUR + 1, 0xb6b1a7)); if (mod(x, 22) === 21) { put(x, MUR, 0x8a857c); put(x, MUR + 1, 0x6e6a62); } }
  const at = rows(0, TW, MUR + 2, T.BASE, { h: [4, 4], w: [7, 12], seed: 640 });
  stones(at, 0, TW, MUR + 2, T.BASE, (s, x, y) => {
    let c = mul(pick(STONE, hash(s.r, s.k, 641) * 5), 0.88 + hash(s.k, s.r, 642) * 0.14);
    if (vnoise(x, y, 6, 643) > 0.7 && hash(x, y, 644) > 0.35) c = mix(c, 0x5a7a34, 0.5);   // mossa
    return c;
  }, { hi: 0.2, lo: 0.74, grain: 0.05, joint: (x, y) => mul(0x4e4a42, 0.9 + hash(x, y, 645) * 0.2) });
  // trapporna upp i backen mellan husen: steg med ljus framkant, stenkinder, smidesräcke och krukor vid foten
  for (const sx of L.TRAPPOR) {
    for (let y = 104; y < T.BASE; y++) {
      const r = (y - 104) % 4;
      for (let x = sx; x < sx + 12; x++) put(x, y, r === 0 ? granite(x, y, 0xd4ccc0) : r === 1 ? granite(x, y, 0xb8b0a4) : r === 3 ? 0x6e685e : granite(x, y, 0xa49c90));
      put(sx - 2, y, 0x8a847a); put(sx - 1, y, granite(sx - 1, y, 0xc4bcb0)); put(sx + 12, y, 0x7a746a); put(sx + 13, y, 0x5e584f); shade(sx + 14, y, 0.8);
    }
    for (let y = 110; y < T.BASE - 2; y++) { put(sx + 1, y - 6, 0x2c323a); if ((y - 110) % 8 === 0) for (let j = 0; j < 6; j++) put(sx + 1, y - 6 + j, 0x434b56); }
    for (const kx of [sx - 4, sx + 15]) {
      for (let j = 0; j < 3; j++) for (let i = -1; i < 3; i++) put(kx + i, T.BASE - 14 + j, i < 0 ? 0xdc8048 : i === 2 ? 0x8a3e20 : 0xc0602e);
      for (let i = -2; i < 4; i++) put(kx + i, T.BASE - 15, i < 0 ? 0xf0a070 : 0xdc8048);
      for (const [i, j] of [[0, -1], [1, -2], [2, -1], [-1, -2], [1, -3], [3, -2]]) put(kx + i, T.BASE - 15 + j, j === -3 ? 0xf06aa0 : i < 1 ? 0x58a03a : 0x3e7e2a);
      shade(kx + 3, T.BASE - 12, 0.8); shade(kx + 3, T.BASE - 11, 0.8);
    }
  }
}

// ---------------------------------------------------------------- gatan: trottoarer, kantsten, rännstenar, asfalt
function paintStreet(L) {
  const { T, TW, HUS, HUSLISTA, OVERGANG, HALLPLATS } = L;
  const SN = T.SIDEWALK_N[0], A = T.ROAD[0], B = T.ROAD[1], SS = T.SIDEWALK_S[0], SE = T.SIDEWALK_S[1];
  const cw = (x, pad = 0) => OVERGANG.some((ox) => x >= ox - 16 - pad && x < ox + 16 + pad);
  // norra trottoaren: plattor i halvstensförband, ett band smågatsten, kantstenens framsida mot gatan
  stones(rows(0, TW, SN, SN + 18, { h: [9, 9], w: [18, 18], seed: 700, bond: true }), 0, TW, SN, SN + 18, slabCol(701), { hi: 0.1, lo: 0.9, grain: 0.04, joint: slabJoint });
  stones(rows(0, TW, SN + 18, SN + 25, { h: [3, 4], w: [3, 5], seed: 702 }), 0, TW, SN + 18, SN + 25, settCol(703), { round: true, hi: 0.2, lo: 0.8, grain: 0.06, joint: () => 0x6c665d });
  const k = SN + 25;
  for (let x = 0; x < TW; x++) {
    put(x, k, 0x5b564f);
    const low = cw(x), C = low ? [0xc6c1b7, 0xb3aea4, 0xaea99f, 0xa9a49a, 0xa29d94, 0x77736c] : [0xd8d3c9, 0xb6b1a7, 0xafaaa0, 0xc6c1b7, 0x9a958c, 0x76716a];
    for (let j = 0; j < 6; j++) put(x, k + 1 + j, j === 5 && low ? C[j] : granite(x, k + 1 + j, C[j]));
    if (mod(x, 24) === 0) for (let y = k + 2; y < k + 7; y++) put(x, y, 0x5c5750);
  }
  // södra trottoaren: kantstenens ovansida, smågatsten, plattor och en låg kant mot parken
  const busX0 = HALLPLATS.x - 44, busX1 = HALLPLATS.x + 44;
  for (let x = 0; x < TW; x++) {
    const low = cw(x), bus = x >= busX0 && x < busX1;
    put(x, SS, granite(x, SS, low ? 0xc8c3b9 : bus ? 0xe2ddd3 : 0xdad5cb)); put(x, SS + 1, granite(x, SS + 1, low ? 0xaca79d : bus ? 0xc6c1b7 : 0xb6b1a7));
    put(x, SS + 2, granite(x, SS + 2, 0xa9a49a)); put(x, SS + 3, 0x5c5750);
    if (mod(x, 24) === 12) for (let y = SS; y < SS + 3; y++) put(x, y, 0x5c5750);
  }
  stones(rows(0, TW, SS + 4, SS + 10, { h: [3, 3], w: [3, 5], seed: 704 }), 0, TW, SS + 4, SS + 10, settCol(705), { round: true, hi: 0.2, lo: 0.8, grain: 0.06, joint: () => 0x6c665d });
  stones(rows(0, TW, SS + 10, SE - 2, { h: [9, 9], w: [18, 18], seed: 706, bond: true, shift: 5 }), 0, TW, SS + 10, SE - 2, slabCol(707), { hi: 0.1, lo: 0.9, grain: 0.04, joint: slabJoint });
  const lagt = (x) => [[412, 428], [1002, 1034], [1438, 1462]].some(([a, b]) => x >= a - 2 && x < b + 2);   // lägre där grusgångarna börjar
  for (let x = 0; x < TW; x++) { put(x, SE - 2, granite(x, SE - 2, lagt(x) ? 0xbcb7ad : 0xcfcac0)); put(x, SE - 1, granite(x, SE - 1, lagt(x) ? 0xb2ada3 : 0x928d85)); }
  // hållplatsen: ljusa plattor och den vita ledlinjen
  for (let y = SS + 4; y < SS + 10; y++) for (let x = busX0; x < busX1; x++) {
    let c = granite(x, y, 0xc6c0b4);
    if ((x - busX0) % 12 === 11 || y === SS + 9) c = 0x8e887e;
    if ((y === SS + 5 || y === SS + 6) && mod(x, 3) !== 2) c = 0xf0ece4; else if (y === SS + 5 || y === SS + 6) c = 0xb4b0a6;
    put(x, y, c);
  }
  // kännbara plattor vid övergångsställena
  for (const ox of OVERGANG) for (const [ya, yb] of [[SN + 18, SN + 25], [SS + 4, SS + 10]]) for (let y = ya; y < yb; y++) for (let x = ox - 13; x < ox + 13; x++) {
    const lx = (x - ox + 13) % 7, ly = y - ya;
    put(x, y, lx === 6 ? 0x9a958b : (lx === 1 || lx === 4) && ly % 3 === 1 ? 0xf4f0e8 : (lx === 1 || lx === 4) && ly % 3 === 2 ? 0xa9a59b : granite(x, y, 0xd8d4ca));
  }
  // rännstenarna (gatsten) och asfalten
  const gutter = (ya, seed) => stones(rows(0, TW, ya, ya + 3, { h: [3, 3], w: [4, 6], seed }), 0, TW, ya, ya + 3, (s) => mul(0x6f6b65, 0.86 + hash(s.r, s.k, seed + 1) * 0.26), { hi: 0.14, lo: 0.8, joint: (x, y) => mul(0x3a3733, 0.9 + hash(x, y, 1) * 0.2) });
  gutter(A, 710); gutter(B - 4, 712);
  for (let x = 0; x < TW; x++) { put(x, B - 1, 0x2a2b30); shade(x, A + 2, 0.8); }
  for (let y = A + 3; y < B - 4; y++) for (let x = 0; x < TW; x++) put(x, y, asphalt(x, y, 0, 0.1 + vnoise(x, y, 80, 715) * 0.12));
  // några prydliga lagningar med tätade skarvar (ingen fläckruta)
  for (const [px, py, pw, ph, tone] of [[180, 226, 46, 9, -0.06], [760, 252, 30, 12, -0.07], [1236, 224, 64, 8, 0.05], [1490, 254, 26, 14, -0.06]]) {
    for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) {
      const e = x === px || y === py || x === px + pw - 1 || y === py + ph - 1, c = asphalt(x, y, tone, 0.04);
      put(x, y, e && hash(x, y, 405) > 0.3 ? mul(c, 0.8) : c);
    }
  }
  // vägmarkeringen: streckad mittlinje och tassarna i övergångsställena (färgen nöts i hjulspåren)
  const MID = (A + B) >> 1;
  for (let x = 0; x < TW; x++) if (!cw(x, 4) && mod(x, 24) < 12) for (const y of [MID - 1, MID]) mark(x, y, 0xe8e4d6, 0.05 + vnoise(x, y, 7, 33) * 0.22);
  const BIG = ['..##..##..', '..##..##..', '##......##', '##.####.##', '..######..', '.########.', '.########.', '..######..'];
  for (const ox of OVERGANG) for (let y = A + 8, n = 0; y < B - 6; y += 12, n++) BIG.forEach((r, j) => { for (let i = 0; i < 10; i++) if (r[i] === '#') { const X = ox - 9 + i + (n & 1) * 8, Y = y + j - 4; mark(X, Y, 0xf2efe6, 0.04 + trackAt(Y) * 0.25 + vnoise(X, Y, 6, 36) * 0.2); } });
  // sprickor (mest tätade – en välskött gata), oljedropp i körfälten, sand och löv längs kantstenen
  for (let i = 0; i < 12; i++) { const x = 40 + hash(i, 1, 720) * (TW - 80); if (cw(x, 10)) continue; crack(x, A + 6 + hash(i, 2, 720) * (B - A - 14), 8 + hash(i, 3, 720) * 20, 721 + i * 3, { sealed: i < 8, branch: i % 4 === 0, dx: hash(i, 4, 720) > 0.5 ? 1 : -1, y0: A + 3, y1: B - 4 }); }
  crack(860, MID + 1, 46, 760, { sealed: true, y0: MID, y1: MID + 3 }); crack(1500, MID + 1, 38, 761, { sealed: true, y0: MID, y1: MID + 3 });
  for (let i = 0; i < 26; i++) stain(hash(i, 1, 730) * TW, (i & 1 ? A + 45.5 : A + 19.5) + (hash(i, 2, 730) - 0.5) * 3, 2 + hash(i, 3, 730) * 3, 1 + hash(i, 4, 730), 0.2);
  for (let x = 0; x < TW; x++) {
    for (let dd = 0; dd < 4; dd++) for (const y of [A + 3 + dd, B - 5 - dd]) if (hash(x, y, 409) < (0.2 - dd * 0.05) * (0.4 + vnoise(x, y, 20, 411))) put(x, y, mix(mix(0xa09682, 0x7e766a, hash(x, y, 412)), get(x, y), 0.3));
    if (hash(x, 1, 413) > 0.965) { const y = hash(x, 2, 413) > 0.5 ? A + 1 : B - 3, q = hash(x, 3, 413), lc = q < 0.35 ? 0xf4b8d0 : q < 0.7 ? 0x6a9a3a : 0xd8b040; put(x, y, lc); if (q > 0.3) put(x + 1, y, mul(lc, 0.8)); }   // körsbärsblad och löv
  }
  // brunnarna: galler i rännstenarna och lock i körfälten och på trottoarerna
  for (const gx of [146, 470, 776, 1300, 1560]) grate(gx, A, 9, 3);
  for (const gx of [236, 530, 870, 1194, 1480]) grate(gx, B - 4, 9, 3);
  for (const [mx, my] of [[352, A + 13], [962, B - 15], [1404, A + 14], [1644, B - 14]]) manhole(mx, my, 5, 2.3);
  for (const lx of [92, 712, 1274]) lid(lx - 4, SN + 11, 8, 5);
  for (const lx of [444, 1206]) lid(lx - 4, SS + 17, 8, 5);
  for (const vx of [522, 1152]) valve(vx, SN + 22);
  for (const vx of [306, 996]) valve(vx, SS + 7);
  // trottoarernas slitage: tuggummi, små sprickor och fläckar
  for (const [ya, yb, sd] of [[SN + 2, SN + 17, 740], [SS + 11, SE - 3, 742]]) {
    for (let y = ya; y < yb; y++) for (let x = 0; x < TW; x++) if (hash(x, y, sd) > 0.998) { put(x, y, 0x6e6a64); put(x + 1, y, 0x7c7872); }
    for (let i = 0; i < 22; i++) crack(hash(i, 1, sd) * TW, ya + 2 + hash(i, 2, sd) * (yb - ya - 4), 3 + hash(i, 3, sd) * 6, sd + i, { dx: hash(i, 4, sd) > 0.5 ? 1 : -1, y0: ya, y1: yb });
    for (let i = 0; i < 10; i++) stain(hash(i, 5, sd) * TW, ya + 3 + hash(i, 6, sd) * (yb - ya - 6), 2 + hash(i, 7, sd) * 3, 1.3, 0.1, 0x3a3026);
  }
  // Tassbackens kännetecken: en stig av tassavtryck i plattorna (inlagd ljus sten), på båda trottoarerna
  for (let x = 30, n = 0; x < TW; x += 26, n++) for (const [X, Y] of tassPx(x, SN + 6 + (n & 1) * 6)) put(X, Y, mix(get(X, Y), 0xe8d6a8, 0.6));
  for (let x = 43, n = 0; x < TW; x += 26, n++) for (const [X, Y] of tassPx(x, SS + 15 + (n & 1) * 6)) put(X, Y, mix(get(X, Y), 0xe8d6a8, 0.6));
  // husens fot: kontaktskugga under fasaden och blankslitet framför dörrarna
  for (const id of HUSLISTA) {
    const h = HUS[id];
    for (let x = h.x - 8; x < h.x + h.w + 8; x++) { shade(x, T.BASE + 4, 0.76); if (bayer(x, T.BASE + 5) < 0.5) shade(x, T.BASE + 5, 0.9); }
    ellipse((h.door.x0 + h.door.x1) / 2, T.BASE + 11, (h.door.x1 - h.door.x0) / 2 + 8, 6, (x, y, t) => { if (bayer(x, y) < (1 - t) * 0.9) blend(x, y, 0xffffff, 0.08); });
  }
}

// ---------------------------------------------------------------- parken söder om gatan
const G = 0, PA = 1, YD = 2, SD = 3, WA = 4, BK = 5, TG = 6, RB = 7, ST = 8;
const loose = (m) => m === PA || m === YD || m === SD || m === BK || m === RB || m === TG;
let MM = null, KK = null, MW = 0, MH = 0;
const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? ST : MM[(y | 0) * MW + (x | 0)]);
const isG = (x, y) => at(x, y) === G;

function parkMask(L) {
  const { TW, TH, T, RASTGARD: R, DAMM, PARK, TORG, RABATTER } = L, Y0 = T.SIDEWALK_S[1];
  const M = new Uint8Array(TW * TH).fill(ST), K = new Uint8Array(TW * TH);
  const segs = L.STIGAR;
  const nA = cn(4, 301), nB = cn(5, 322), nC = cn(16, 31), nD = cn(12, 33);
  // (en rad i taget och utan Math.hypot – masken är det tyngsta steget)
  const SG = segs.map(([ax, ay, bx, by, wd]) => ({ ax, ay, bx, by, wd, x0: Math.min(ax, bx) - wd - 2, x1: Math.max(ax, bx) + wd + 2, y0: Math.min(ay, by) - wd - 2, y1: Math.max(ay, by) + wd + 2, ll: (bx - ax) ** 2 + (by - ay) ** 2 }));
  const sq = (v) => v * v, TR2 = TORG.r * TORG.r;
  const row = (y) => {
    const dy = (y + 0.5 - DAMM.y) / DAMM.ry, dy2 = dy * dy, naraDamm = dy2 < 1.3, ky2 = sq((y - DAMM.y) / (DAMM.ry + 10)), ty2 = sq((y + 0.5 - TORG.y) * 1.4);
    const iPark = y >= PARK[1] && y < PARK[3], iRast = y >= R[1] && y < R[3], radSeg = SG.filter((g) => y >= g.y0 && y <= g.y1), radRab = RABATTER.filter((r) => Math.abs(y + 0.5 - r.y) < 5.5);
    for (let x = 0; x < TW; x++) {
      let m = G, k = 0;
      const dx = (x + 0.5 - DAMM.x) / DAMM.rx, dd = naraDamm && dx * dx < 1.3 ? Math.sqrt(dx * dx + dy2) + (nA(x, y) - 0.5) * 0.05 : 9;
      if (dd < 0.91) m = WA;
      else if (dd < 1.035) m = BK;
      else if (iRast && x >= R[0] && x < R[2]) m = YD;
      else if (sq(x + 0.5 - TORG.x) + ty2 < TR2) m = TG;
      else if (iPark && x >= PARK[0] && x < PARK[2]) {
        // agilityplanen: sand med mjuka, ojämna kanter; gräset runt om kort och slitet
        const inre = Math.min(x - 770, 1250 - x, (y - 352) * 2, (470 - y) * 2) / 40;
        if (inre + (nC(x, y) - 0.5) * 0.9 + (bayer(x, y) - 0.5) * 0.08 > 0.1) m = SD; else k = 2;
      }
      if (m === G || m === BK) for (let i = 0; i < radSeg.length; i++) {
        const g = radSeg[i];
        if (x < g.x0 || x > g.x1) continue;
        const t = clamp01(((x - g.ax) * (g.bx - g.ax) + (y - g.ay) * (g.by - g.ay)) / g.ll), ex = x - (g.ax + (g.bx - g.ax) * t), ey = y - (g.ay + (g.by - g.ay) * t);
        const w = g.wd - (nB(x, y) - 0.5) * 2.4;
        if (w > 0 && ex * ex + ey * ey < w * w) { m = PA; break; }
      }
      if (m === G) for (let i = 0; i < radRab.length; i++) { const r = radRab[i]; if (sq((x + 0.5 - r.x) / 12.5) + sq((y + 0.5 - r.y) / 5.5) < 1) m = RB; }
      if (m === G && k === 0 && ky2 < 1 && sq((x - DAMM.x) / (DAMM.rx + 14)) + ky2 < 1 && nD(x, y) > 0.45) k = 1;   // högre gräs vid vattnet
      M[y * TW + x] = m; K[y * TW + x] = k;
    }
  };
  for (let y = Y0; y < TH; y++) row(y);
  return { M, K };
}

// dammen: djupt i mitten, grunt mot kanten, strandbrinkens skugga i norr, ljuskanten och glittret i söder
function waterPx(L, x, y) {
  const { DAMM } = L, dx = (x + 0.5 - DAMM.x) / DAMM.rx, dy = (y + 0.5 - DAMM.y) / DAMM.ry, d = Math.hypot(dx, dy);
  const g = Math.hypot(dx / DAMM.rx, dy / DAMM.ry) / Math.max(d, 0.01), e = (0.91 - d) / g;   // avståndet till stranden i pixlar
  const s = vnoise(x * 0.3, y * 1.6, 2.2, 380);
  let t = e > 12 ? 1 : e > 5 ? 2 : 3;
  t += dy < -0.3 ? 0.5 : 0;                                                                   // himlen speglar sig i bortre halvan
  t += s > 0.84 ? 2 : s > 0.7 ? 1 : s < 0.18 ? -0.7 : 0;
  if (dy < 0 && e < 2.2) t = e < 1.2 ? -1 : 0;                                                // brinkens skugga i vattnet (norra stranden)
  let c = t < 0 ? 0x1c4462 : pick(WAT, Math.round(t));
  if (dy > 0.2 && e < 4 && e >= 1.2) c = mix(c, 0x9ab49a, 0.22);                              // grunt över sandbotten
  if (dy > 0 && e < 1.2 && bayer(x, y) < 0.8 - dx * dx * 0.4) c = WAT[5];                       // ljuskanten mot stranden
  if (hash(x, y, 390) > 0.985 && s > 0.55 && e > 3) c = 0xeaf8ff;                               // glitter
  return c;
}

// torget: koncentriska ringar av gatsten med fogar, ljus ovankant, kantsten av granit och en tassmosaik
function torgCell(L, x, y) {
  const { TORG } = L, dx = x + 0.5 - TORG.x, dy = (y + 0.5 - TORG.y) * 1.4, d = Math.hypot(dx, dy);
  if (d >= TORG.r - 4) return -1;
  const ring = Math.floor(d / 5), n = 6 + ring * 5, a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * n + ring * 0.37;
  return ring * 1000 + mod(Math.floor(a), n);
}
function paintTorg(L) {
  const { TORG } = L, paw = new Set();
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; for (const [X, Y] of tassPx(Math.round(TORG.x + Math.cos(a) * 46), Math.round(TORG.y + Math.sin(a) * 32), 2)) paw.add(X * 4096 + Y); }
  for (let y = TORG.y - 50; y <= TORG.y + 50; y++) for (let x = TORG.x - TORG.r; x <= TORG.x + TORG.r; x++) {
    if (at(x, y) !== TG) continue;
    const id = torgCell(L, x, y);
    let c;
    if (id < 0) {                                                                              // kantstenen runt torget
      const dx = x + 0.5 - TORG.x, dy = (y + 0.5 - TORG.y) * 1.4, d = Math.hypot(dx, dy);
      if (d >= TORG.r - 1) c = dy > 0 ? 0x77736c : 0x8e8a82;
      else if (d < TORG.r - 3) c = 0x5c5750;
      else c = granite(x, y, dx + dy < 0 ? 0xdad5cb : 0xb6b1a7);
      if (mod(Math.round(Math.atan2(dy, dx) * 30), 9) === 0 && d < TORG.r - 1 && d >= TORG.r - 3) c = 0x6e6a62;
    } else if (torgCell(L, x + 1, y) !== id || torgCell(L, x, y + 1) !== id) c = mul(0x6c665d, 0.9 + hash(x, y, 801) * 0.2);
    else {
      c = mul(SETT[(hash(id, 1, 802) * SETT.length) | 0], 0.9 + hash(id, 2, 802) * 0.16);
      if (paw.has(x * 4096 + y)) c = mul(0xa8705a, 0.9 + hash(id, 3, 802) * 0.15);           // tassarna i rödaktig granit
      if (torgCell(L, x, y - 1) !== id) c = mix(c, 0xffffff, 0.22);
      else if (torgCell(L, x - 1, y) !== id) c = mix(c, 0xffffff, 0.08);
      else if (torgCell(L, x, y + 2) !== id) c = mul(c, 0.86);
      c = grainy(c, x, y, 0.05);
    }
    put(x, y, c);
  }
  // torget är blanknött där folk går runt fontänen
  ellipse(TORG.x, TORG.y + 2, 42, 24, (x, y, t) => { if (at(x, y) === TG && t > 0.55 && bayer(x, y) < (1 - Math.abs(t - 0.78) * 4) * 0.5) blend(x, y, 0xffffff, 0.08); });
}

function paintPark(L) {
  const { TW, TH, T, DAMM, RABATTER } = L, Y0 = T.SIDEWALK_S[1];
  const { M, K } = parkMask(L);
  MM = M; KK = K; MW = TW; MH = TH;
  // ---- grunden: varje material för sig
  for (let y = Y0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x, m = M[i];
    let c;
    if (m === G) c = grassPx(x, y, y < Y0 + 3 ? -0.12 : 0, K[i]);
    else if (m === PA) c = gravel(x, y, 0xc6b490, 630);
    else if (m === YD) { c = gravel(x, y, 0xbca984, 640); if (vnoise(x, y, 14, 641) > 0.6) c = mul(c, 0.92); }
    else if (m === SD) { const yy = (y + Math.round(Math.sin(x / 46) * 1.5)) & 3; c = rampPx(x, y, SAND, 470, -0.04 + (yy === 0 ? -0.035 : yy === 1 ? 0.03 : 0), 0.3); }   // krattad sand
    else if (m === WA) c = waterPx(L, x, y);
    else if (m === BK) c = rampPx(x, y, EARTH, 480, -0.1, 0.4);
    else if (m === RB) c = rampPx(x, y, SOIL, 490, 0.02, 0.5);
    else continue;
    put(x, y, c);
  }
  paintTorg(L);
  // ---- kanterna: gräset står högre än grus, sand och jord (ljus kant uppåt, skugga nedåt)
  for (let y = Y0 + 1; y < TH - 2; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * TW + x, m = M[i];
    if (m === G) {
      if (loose(M[i + TW])) { put(x, y, GR[hash(x, y, 500) > 0.5 ? 0 : 1]); shade(x, y + 1, 0.8); if (hash(x, y, 501) > 0.72) { put(x, y + 1, GR[1]); shade(x, y + 2, 0.86); } }
      else if (loose(M[i - TW])) { if (hash(x, y, 502) > 0.3) put(x, y, GR[hash(x, y, 503) > 0.5 ? 5 : 4]); if (hash(x, y, 504) > 0.72 && M[i - TW] !== TG) put(x, y - 1, GR[3]); }
      else if (loose(M[i - 1])) { if (hash(x, y, 505) > 0.5) put(x, y, GR[4]); }
      else if (loose(M[i + 1])) { if (hash(x, y, 505) > 0.4) put(x, y, GR[1]); shade(x + 1, y, 0.86); }
    } else if ((m === PA || m === YD) && (M[i - TW] === PA || M[i - TW] === YD) && M[i + TW] === G) shade(x, y, 0.9);
  }
  // den låga kanten mot trottoaren kastar en skugga på gräset
  for (let x = 0; x < TW; x++) { if (M[Y0 * TW + x] === G) { shade(x, Y0, 0.78); if (bayer(x, Y0 + 1) < 0.5) shade(x, Y0 + 1, 0.9); } if (hash(x, 1, 506) > 0.93 && M[(Y0 + 2) * TW + x] === G) tuft(x, Y0 + 2, 507, hash(x, 2, 506) > 0.6); }
  paintGrassDeko(L);
  paintPond(L);
  paintRabatter(L);
  paintDetaljer(L);
  MM = KK = null;
}

function paintGrassDeko(L) {
  const { TW, TH, T } = L, Y0 = T.SIDEWALK_S[1] + 2, M = MM, K = KK;
  // strån
  for (let y = Y0; y < TH; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * TW + x;
    if (M[i] !== G) continue;
    const k = K[i];
    if (hash(x, y, 110) < (k === 1 ? 0.86 : k === 2 ? 0.95 : 0.91) || M[i - TW] !== G || M[i - 2 * TW] !== G) continue;
    const lean = hash(x, y, 111) < 0.3 ? -1 : hash(x, y, 111) > 0.7 ? 1 : 0;
    put(x, y, GR[1]); put(x, y - 1, GR[3]);
    if (hash(x, y, 112) > 0.4 && isG(x + lean, y - 2)) put(x + lean, y - 2, GR[hash(x, y, 113) > 0.6 ? 5 : 4]);
    if (k === 1 && hash(x, y, 114) > 0.5 && isG(x + lean, y - 3)) put(x + lean, y - 3, hash(x, y, 115) > 0.86 ? 0xd0cc84 : 0xa8b860);
  }
  // klöverfläckar
  for (let y = Y0; y < TH - 2; y++) for (let x = 1; x < TW - 2; x++) {
    const i = y * TW + x;
    if (M[i] !== G || hash(x, y, 121) < 0.95 || K[i] === 2 || M[i + 1] !== G || M[i + TW] !== G || vnoise(x, y, 14, 120) < 0.66) continue;
    put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a);
    if (hash(x, y, 122) > 0.86) put(x, y - 1, 0xecdcec);
  }
  // blommor i dungar: prästkrage, maskros, blåklocka, rödklöver, smörblomma
  for (let y = Y0; y < TH - 1; y++) for (let x = 1; x < TW - 3; x++) {
    const i = y * TW + x;
    if (M[i] !== G) continue;
    const h = hash(x, y, 131), k = K[i];
    if (h < 0.97 || M[i + 2] !== G || M[i + TW] !== G) continue;
    const mv = vnoise(x, y, 34, 130) + (k === 1 ? 0.14 : k === 2 ? -0.2 : 0);
    if (!(mv > 0.56 ? h > 0.993 - (mv - 0.56) * 0.03 : h > 0.9993)) continue;
    const q = hash(x, y, 132);
    if (q < 0.4) { put(x, y + 1, 0x3e7a34); if (q < 0.2) { put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); } else put(x, y, 0xf6f4ec); }
    else if (q < 0.62) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }
    else if (q < 0.76) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }
    else if (q < 0.9) { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }
    else put(x, y, 0xfbe45a);
  }
  // stenar i gräset (få – det är en park)
  for (let k = 0; k < 40; k++) {
    const x = 20 + ((hash(k, 1, 170) * (TW - 40)) | 0), y = Y0 + 6 + ((hash(k, 2, 170) * (TH - Y0 - 12)) | 0), r = 1.2 + hash(k, 3, 170) * 1.6;
    let ok = true;
    for (let dy = -4; dy <= 4 && ok; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (!isG(x + dx, y + dy)) { ok = false; break; }
    if (!ok) continue;
    stone(x, y, r + 0.4, r * 0.7 + 0.3, pick(STONE, hash(k, 4, 170) * 5), 171 + k);
    if (hash(k, 5, 170) > 0.5) { put(x - r - 1, y + 1, GR[1]); put(x - r - 1, y, GR[4]); put(x + r + 1, y, GR[3]); }
  }
}

// trampstig över gräset (folk och hundar tar genvägar)
function trail(ax, ay, bx, by, wd, seed, dens = 1.2) {
  const ll = (bx - ax) ** 2 + (by - ay) ** 2;
  for (let y = Math.floor(Math.min(ay, by) - wd - 2); y < Math.max(ay, by) + wd + 2; y++) for (let x = Math.floor(Math.min(ax, bx) - wd - 2); x < Math.max(ax, bx) + wd + 2; x++) {
    if (!isG(x, y)) continue;
    const t = clamp01(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ll);
    const q = 1 - (Math.hypot(x - (ax + (bx - ax) * t), y - (ay + (by - ay) * t)) + (vnoise(x, y, 4, seed) - 0.5) * 2) / wd;
    if (q <= 0) continue;
    if (bayer(x, y) < q * dens) put(x, y, mix(0x9a8458, 0x7e6a44, hash(x, y, seed + 1)));
    else put(x, y, mix(get(x, y), 0xa8a860, 0.35));
  }
}
// sliten fläck (framför bänkarna, vid grinden): jord som tunnar ut i gräset
function wear(cx, cy, rx, ry, seed, ramp = EARTH, ok = isG) {
  ellipse(cx, cy, rx, ry, (x, y, t) => {
    if (!ok(x, y)) return;
    const q = 1 - t + (vnoise(x, y, 4, seed) - 0.5) * 0.5;
    if (q > 0.4 || bayer(x, y) < q * 2) put(x, y, rampPx(x, y, ramp, seed + 1, 0.05)); else if (q > 0) put(x, y, mix(get(x, y), 0xa8a860, 0.3));
  });
}
// vass och kaveldun
function reeds(bx, by, n, seed) {
  for (let j = 0; j < n; j++) {
    const x = Math.round(bx + (hash(j, 1, seed) - 0.5) * 10), y0 = Math.round(by + (hash(j, 2, seed) - 0.5) * 4), hgt = 5 + ((hash(j, 3, seed) * 6) | 0), lean = hash(j, 4, seed) > 0.6 ? 1 : hash(j, 4, seed) < 0.25 ? -1 : 0;
    shade(x + 1, y0 + 1, 0.8);
    for (let q = 0; q < hgt; q++) put(x + (q > hgt * 0.6 ? lean : 0), y0 - q, q < 2 ? 0x2f5a2a : q < hgt - 2 ? 0x4c8236 : 0x9ab050);
    if (hash(j, 5, seed) > 0.55) { put(x + lean, y0 - hgt, 0x6a4426); put(x + lean, y0 - hgt - 1, 0x543218); put(x + lean, y0 - hgt - 2, 0x8a9a48); }
  }
}

function paintPond(L) {
  const { DAMM } = L, BRYGGA = L.BRYGGA;
  // stenkanten: rundade stenar tätt runt stranden (luckor där gräset når vattnet), mossa på några
  for (let a = 0, k = 0; a < Math.PI * 2; k++) {
    const rx = 2 + hash(k, 1, 600) * 2, ry = 1.5 + hash(k, 2, 600) * 1.1;
    const x = DAMM.x + Math.cos(a) * DAMM.rx * 0.975, y = DAMM.y + Math.sin(a) * DAMM.ry * 0.975;
    const brygga = x > BRYGGA[0] - 6 && x < BRYGGA[2] + 6 && y < DAMM.y;
    if (!brygga && hash(k, 3, 600) > 0.1) {
      stone(x, y, rx, ry, pick(STONE, hash(k, 4, 600) * 5), 601 + k);
      if (hash(k, 5, 600) > 0.65) { put(x - 1, y - ry + 0.5, 0x6a8a3a); put(x, y - ry + 0.5, 0x5a7a34); }
    } else if (!brygga) for (let i = -2; i <= 2; i++) if (hash(i, k, 602) > 0.4) tuft(x + i, y + 1, 603 + k, false);
    a += (rx * 1.7) / Math.hypot(DAMM.rx * Math.sin(a), DAMM.ry * Math.cos(a));
  }
  // vass och kaveldun i vikarna (inte vid bryggan eller där man står och matar änderna i söder)
  for (const [a, n] of [[Math.PI, 9], [Math.PI * 0.86, 6], [Math.PI * 1.12, 7], [0.06, 8], [-0.22, 6], [Math.PI * 1.32, 5], [Math.PI * 1.75, 6], [0.35, 5]]) {
    const x = DAMM.x + Math.cos(a) * DAMM.rx * 0.93, y = DAMM.y + Math.sin(a) * DAMM.ry * 0.93;
    reeds(x, y + 2, n, 610 + Math.round(a * 100));
  }
  // näckrosblad med blommor
  for (const [lx, ly, b] of [[380, 380, 1], [520, 420, 0], [470, 372, 1], [404, 430, 0], [548, 386, 0], [360, 418, 1]]) {
    for (let x = lx + 1; x < lx + 7; x++) shade(x, ly + 3, 0.82);
    ellipse(lx, ly, 5, 3, (x, y, t) => { if (x === lx + 1 && y < ly) return; const l = -(x - lx) * 0.2 - (y - ly) * 0.4; put(x, y, t > 0.78 ? 0x2a6a2a : l > 0.3 ? 0x6aae4a : 0x4a8e3a); });
    put(lx + 1, ly - 1, 0x2a5a26);
    if (b) { put(lx - 1, ly - 1, 0xf8c8d8); put(lx, ly - 2, 0xfff8ec); put(lx - 2, ly - 2, 0xf0a8c0); put(lx - 1, ly - 2, 0xf8d8e0); put(lx - 1, ly - 3, 0xfff8ec); }
  }
  // ringar på vattnet där änderna simmat
  for (const [rx0, ry0] of [[420, 398], [500, 410], [470, 430]]) for (let i = -4; i <= 4; i++) { if (Math.abs(i) < 2) continue; put(rx0 + i, ry0 + (Math.abs(i) > 3 ? 1 : 0), mix(get(rx0 + i, ry0), 0xc4e8f4, 0.5)); }
  // bryggan: plankor på stolpar, nött i mitten, slagskugga på vattnet
  const [bx0, by0, bx1, by1] = BRYGGA;
  for (let y = by0 + 1; y < by1 + 3; y++) { shade(bx1 + 1, y, 0.66); shade(bx1 + 2, y, bayer(bx1 + 2, y) < 0.5 ? 0.78 : 0.9); }
  for (let x = bx0 + 1; x < bx1 + 2; x++) { shade(x, by1 + 1, 0.66); shade(x, by1 + 2, 0.82); }
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
    const pk = ((y - by0) / 3) | 0, ly = (y - by0) % 3, b = TRA[2 + ((hash(pk, 1, 620) * 3) | 0) % 3];
    let c = ly === 2 ? TRA[0] : ly === 0 ? mix(b, 0xfff8ec, 0.14) : mul(b, 0.94 + vnoise(x, y, 3, 621) * 0.1);
    if (x === bx0) c = ly === 2 ? TRA[0] : mix(c, 0xfff8ec, 0.1); else if (x === bx1) c = TRA[ly === 2 ? 0 : 1];
    if (ly !== 2 && Math.abs(x - (bx0 + bx1) / 2) < 3 && hash(x, y, 622) > 0.45) c = mix(c, 0xd8b888, 0.22);
    if (ly !== 2 && (x === bx0 + 2 || x === bx1 - 2) && ly === 1) c = 0x3a2a1e;               // spikarna
    put(x, y, c);
  }
  for (const [px, py] of [[bx0, by1 - 13], [bx1, by1 - 13], [bx0, by1], [bx1, by1]]) { put(px, py + 1, TRA[0]); put(px, py + 2, 0x3a2414); put(px, py + 3, mix(0x3a2414, WAT[1], 0.5)); }
}

function paintRabatter(L) {
  // rabatterna runt torget: jord med en kant av gatsten och tulpaner i rader
  for (const r of L.RABATTER) {
    for (let y = r.y - 6; y <= r.y + 6; y++) for (let x = r.x - 13; x <= r.x + 13; x++) {
      const dx = (x + 0.5 - r.x) / 12.5, dy = (y + 0.5 - r.y) / 5.5, d = Math.hypot(dx, dy);
      if (d > 1) continue;
      if (d > 0.8) put(x, y, granite(x, y, dx + dy < -0.2 ? 0xd2ccc0 : dy > 0.3 ? 0x8e887e : 0xb0aa9e));
      else if (d > 0.68 && dy < 0) shade(x, y, 0.8);                                         // kantens skugga på jorden
    }
  }
  const F = [[0xe0383c, 0xff7a6a], [0xf0c030, 0xfff08a], [0xf06aa0, 0xffb0d0], [0xfff8ec, 0xfff6e0]];
  L.RABATTER.forEach((r, i) => { for (let y = r.y - 2; y <= r.y + 3; y += 2) for (let x = r.x - 9 + ((y - r.y) & 2 ? 1 : 0); x <= r.x + 8; x += 3) { if (Math.hypot((x - r.x) / 10, (y - r.y) / 4.2) > 1) continue; const [a, b] = F[(i + ((x - r.x + 30) / 3 | 0)) % 4]; put(x, y, 0x3e7e2a); put(x, y - 1, 0x2e6a26); put(x + 1, y - 1, 0x58a03a); put(x, y - 2, a); put(x + 1, y - 2, b); put(x, y - 3, a); put(x + 1, y - 3, mul(a, 0.85)); shade(x + 1, y, 0.85); } });
}

function paintDetaljer(L) {
  const { RASTGARD: R, PARK, GRIND, BANKAR, TRAD, AGILITY } = L;
  // trampstigar: genvägar över gräset
  trail(290, 470, 240, 516, 3.6, 144); trail(680, 470, 714, 516, 3.4, 145, 1); trail(1384, 384, 1340, 440, 4.6, 146, 0.75); trail(1516, 380, 1600, 420, 4.6, 147, 0.75);
  // slitet framför bänkarna och vid hundparkens grind
  for (const b of BANKAR) if (b.y > L.T.SIDEWALK_S[1]) wear(b.x, b.y + 4, 13, 3.4, 150 + b.x);
  wear((GRIND[0] + GRIND[1]) / 2, PARK[1] + 10, 18, 6, 152, SAND, (x, y) => isG(x, y) || at(x, y) === SD);
  // hundparken: tassavtryck i sanden, upptrampade spår mellan hindren och tennisbollar
  const sand = (x, y) => at(x, y) === SD;
  for (let k = 0; k < 110; k++) { const x = PARK[0] + 10 + ((hash(k, 1, 160) * (PARK[2] - PARK[0] - 20)) | 0), y = PARK[1] + 8 + ((hash(k, 2, 160) * (PARK[3] - PARK[1] - 16)) | 0); if (!sand(x - 2, y - 2) || !sand(x + 2, y + 2)) continue; for (const [X, Y] of tassPx(x, y)) shade(X, Y, 0.86); }
  for (const a of AGILITY) ellipse(a.x, a.y + 1, 17, 6, (x, y, t) => { if (sand(x, y) && bayer(x, y) < (1 - t) * 1.1) put(x, y, mul(get(x, y), 0.9)); });   // upptrampat runt hindren
  for (const [cx, cy, rx, ry] of [[1100, 350, 14, 5], [1048, 323, 10, 4], [760, 340, 12, 6], [1270, 480, 14, 6], [900, 488, 18, 4]]) wear(cx, cy, rx, ry, 154 + cx, SAND, (x, y) => isG(x, y) && x > PARK[0] && x < PARK[2] && y > PARK[1] && y < PARK[3]);
  for (let k = 0; k < 7; k++) { const x = 780 + ((hash(k, 1, 66) * 480) | 0), y = 340 + ((hash(k, 2, 66) * 140) | 0); shade(x + 1, y + 2, 0.7); shade(x + 2, y + 2, 0.8); put(x, y, 0xf8ff98); put(x + 1, y, 0xd8e848); put(x, y + 1, 0xd8e848); put(x + 1, y + 1, 0xa8b830); }
  // rastgården: upptrampad mitt, tassavtryck, ett grävt hål och gräs längs staketet
  const yd = (x, y) => at(x, y) === YD;
  ellipse((R[0] + R[2]) / 2, (R[1] + R[3]) / 2 + 6, 70, 34, (x, y, t) => { if (yd(x, y) && bayer(x, y) < (1 - t) * 0.8) put(x, y, mul(get(x, y), 0.9)); });
  for (let k = 0; k < 90; k++) { const x = R[0] + 6 + ((hash(k, 1, 162) * (R[2] - R[0] - 12)) | 0), y = R[1] + 6 + ((hash(k, 2, 162) * (R[3] - R[1] - 12)) | 0); if (yd(x, y) && yd(x + 2, y + 2)) for (const [dx, dy] of LITEN_TASS) shade(x + dx, y + dy, 0.8); }
  ellipse(R[0] + 120, R[3] - 22, 5, 2.4, (x, y, t) => put(x, y, y < R[3] - 22 ? 0x4a3a24 : t > 0.6 ? 0x7a6040 : 0x5a4630));
  for (let k = 0; k < 14; k++) { const a = hash(k, 1, 163) * 6.28, x = Math.round(R[0] + 120 + Math.cos(a) * 7), y = Math.round(R[3] - 22 + Math.sin(a) * 3.4); if (yd(x, y)) put(x, y, hash(k, 2, 163) > 0.5 ? 0x86633e : 0x705032); }
  for (let x = R[0] + 3; x < R[2] - 3; x++) for (const y of [R[1] + 3, R[3] - 3]) if (hash(x, y, 164) > 0.82 && yd(x, y)) tuft(x, y, 165, hash(x, y, 166) > 0.7);
  // körsbärsblad under körsbärsträden
  for (const t of TRAD) if (t.kind === 'korsbar') for (let k = 0; k < 40; k++) {
    const a = hash(k, 1, t.x) * 6.28, r = Math.sqrt(hash(k, 2, t.x)) * 18, x = Math.round(t.x + Math.cos(a) * r), y = Math.round(t.y - 2 + Math.sin(a) * r * 0.5);
    if (at(x, y) === G || at(x, y) === PA) { put(x, y, hash(k, 3, t.x) > 0.4 ? 0xf8c8d8 : 0xf0a8c0); if (k & 1) put(x + 1, y, 0xfde0ea); }
  }
  // picknickfilten (rutig) vid torget: veck, kant och skugga
  for (let y = 414; y < 425; y++) for (let x = 1306; x < 1331; x++) { let c = (((x - 1306) >> 2) + ((y - 414) >> 2)) % 2 ? 0xd8343c : 0xf4f1ea; if (y === 414) c = mix(c, 0xffffff, 0.2); else if (y === 424 || x === 1330) c = mul(c, 0.8); if (x === 1318) c = mul(c, 0.9); put(x, y, c); }
  for (let x = 1307; x < 1332; x++) shade(x, 425, 0.72); for (let y = 415; y < 426; y++) shade(1331, y, 0.78);
}

export function paintMark(L) {
  const P = new Pix(L.TW, L.TH);
  use(P);
  paintBacke(L);
  paintStreet(L);
  paintPark(L);
  return P.flush();
}
