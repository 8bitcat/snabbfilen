// 🌿 GRÄSKLIPPNINGENS GRAFIK (js/jobs/jobb-gras.js), omritad 2026-12-21 i stadens och nya Landets kvalitet
// (Carl: «gör om allting så det blir fint»). Allt målas en gång per trädgård till cachade bilder:
//   malaTradgard()  villans fasad med verandan, rabatterna på sidorna, spjälstaketen, grusgången och det OKLIPPTA gräset
//   makeKlippLager() det klippta gräset i ränder, ruta för ruta när klipparen kör (skuggkant mot det höga gräset)
//   grasSprites()    tomten, stenen, äppelträdet, spridaren och gräsklipparen
// Samma verktyg som staden: tonramper med 3–6 toner och bayer bara i övergången, ljus uppifrån vänster,
// kontur i en mörkare ton av grannfärgen och markskugga under allt som står på marken.
import { Pix, hash, mix, mul, bayer } from '../core/floor-pix.js';
import { propKit } from '../city/props.js';

// ---------- grundverktyg (som i staden och Landet) ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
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
// En pixelbuffert utan canvas (samma penna som Pix): rabattens växter målas i den och stämplas sedan rakt in i
// bakgrundens buffert. Ett canvas per växt och drawImage gjorde varje ny trädgård fyra gånger långsammare.
class Buf {
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint8ClampedArray(w * h * 4); this.cl = null; }
  get(x, y) { return Pix.prototype.get.call(this, x, y); }
}
for (const k of ['px', 'rect', 'hl', 'vl', 'box', 'line']) Buf.prototype[k] = Pix.prototype[k];
function spr(w, h, ax, ay, fn) { const P = new Buf(w, h, -ax, -ay); fn(P); return { b: P, ax, ay }; }
// stämpla en buffert i bakgrunden med fotpunkten i (x, y)
function put(P, s, x, y) {
  const { w, h, d } = s.b, X = Math.round(x) - s.ax, Y = Math.round(y) - s.ay;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, a = d[k + 3];
    if (a) P.px(X + i, Y + j, (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], a / 255);
  }
}
const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
// kontur runt allt som är målat: hård nedtill/höger, mjukare upptill/vänster
function kontur(P, dark, soft = dark, softA = 0.6) {
  const { w, h, d } = P;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    const hard = A(x, y - 1) || A(x - 1, y), sft = A(x, y + 1) || A(x + 1, y);
    if (hard || sft) add.push(x, y, hard ? 1 : 0);
  }
  for (let i = 0; i < add.length; i += 3) P.px(add[i] + P.ox, add[i + 1] + P.oy, add[i + 2] ? dark : soft, add[i + 2] ? 1 : softA);
}
// slagskugga på marken – bara på tomma pixlar (läggs sist)
function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
// en lövkrona av överlappande klumpar, ljus snett uppifrån vänster (samma metod som stadens träd)
function krona(P, cx, cy, rx, ry, pal, seed, o = {}) {
  const R = Math.min(rx, ry), cl = [{ x: cx, y: cy + ry * 0.1, r: R * 0.68 }];
  const n = o.clumps || 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (hash(i, seed, 1) - 0.5) * 0.8, r = R * (0.36 + hash(i, seed, 3) * 0.17), k = 0.8 + hash(i, seed, 2) * 0.2;
    cl.push({ x: cx + Math.cos(a) * (rx - r) * k, y: cy + Math.sin(a) * (ry - r) * k, r });
  }
  for (let i = 0; i < (o.inner ?? 3); i++) {
    const a = hash(i, seed, 11) * Math.PI * 2, d = 0.25 + 0.3 * hash(i, seed, 13);
    cl.push({ x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d - ry * 0.12, r: R * (0.32 + hash(i, seed, 12) * 0.14) });
  }
  cl.sort((a, b) => a.y - b.y);
  const X0 = Math.floor(cx - rx - 2), Y0 = Math.floor(cy - ry - 2), W = Math.ceil(cx + rx + 2) - X0 + 1, H = Math.ceil(cy + ry + 2) - Y0 + 1;
  const own = new Int16Array(W * H).fill(-1), val = new Float32Array(W * H);
  for (let y = Y0; y < Y0 + H; y++) for (let x = X0; x < X0 + W; x++) {
    let hi = -1;
    for (let i = cl.length - 1; i >= 0; i--) { const c = cl[i]; if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < c.r + (hash(x >> 1, y >> 1, seed + i * 7) - 0.5) * 1.4) { hi = i; break; } }
    if (hi < 0) continue;
    const c = cl[hi], nx = (x + 0.5 - c.x) / c.r, ny = (y + 0.5 - c.y) / c.r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    let v = 0.47 + 0.42 * (-0.5 * nx - 0.7 * ny + 0.45 * nz) - ((y - cy) / ry) * 0.14 - ((x - cx) / rx) * 0.07 + (hash(x >> 1, y, seed + 77) - 0.5) * 0.12 + (o.lift || 0);
    own[(y - Y0) * W + x - X0] = hi; val[(y - Y0) * W + x - X0] = v;
  }
  const at = (x, y) => (x < X0 || y < Y0 || x >= X0 + W || y >= Y0 + H ? -1 : own[(y - Y0) * W + x - X0]);
  const frukt = [];
  for (let y = Y0; y < Y0 + H; y++) for (let x = X0; x < X0 + W; x++) {
    const k = (y - Y0) * W + x - X0, me = own[k];
    if (me < 0) continue;
    let v = val[k];
    const up = at(x, y - 1), ul = at(x - 1, y - 1);
    if (up > me || ul > me) v -= 0.24; else if ((up >= 0 && up < me) || (ul >= 0 && ul < me)) v += 0.1;
    P.px(x, y, tone(pal, v, x, y));
    if (o.blom && v > 0.35 && hash(x, y, seed + 21) < o.blom) frukt.push(x, y);
  }
  for (let i = 0; i < frukt.length; i += 2) o.blomFn(P, frukt[i], frukt[i + 1]);
}

// ---------- paletter (mörk → ljus) ----------
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];          // stadens/Landets parkgräs
const KL = [[0x72b450, 0x80c058, 0x8ecb62, 0xa4d872], [0x5ea446, 0x6aae4c, 0x78b854, 0x8cc462]];   // klippt: ljus och mörk rand
const VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const STEN = [0x4c4840, 0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const GRANIT = [0x5a5854, 0x7c7a74, 0xa09e96, 0xbebcb4, 0xdcdad2];
const JORD = [0x2c1c12, 0x3e2a1a, 0x523822, 0x664a2e, 0x7a5c3a];
const GRUS = [0x8a7a5c, 0xa8977a, 0xc0b090, 0xd4c6a6, 0xe6dcc0];
const BLAD = [0x10260f, 0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
const GLAS = [0x2a4058, 0x3e6486, 0x5a86aa, 0x8ab4d8, 0xc8e4f8];
const ROD = [0x4a1014, 0x7a1c22, 0xb02c32, 0xd8443c, 0xf07466, 0xffa890];
const KONTUR = 0x2a1c1e;
const FL = {
  red: [0x7a1018, 0xcc2a34, 0xff6a62], pink: [0x8a2058, 0xe0609e, 0xffb0d2], yellow: [0x9a6c0c, 0xf0c020, 0xfff088],
  white: [0x8e8e9c, 0xe6e4de, 0xfff8ec], purple: [0x40206c, 0x8446cc, 0xc49aff], orange: [0x9a420c, 0xf07e24, 0xffbe6a], blue: [0x1e347e, 0x4462d8, 0x9cb2ff],
};
// blomhuvud: 0 rund 2×2, 1 stjärna med gult öga, 2 tulpan
function blomma(P, x, y, c, kind = 0) {
  if (kind === 1) { P.px(x, y - 1, c[2]); P.px(x - 1, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y + 1, c[0]); P.px(x, y, 0xf8e070); }
  else if (kind === 2) { P.px(x, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y - 1, c[2]); P.px(x + 1, y - 1, c[1]); }
  else { P.px(x, y, c[2]); P.px(x + 1, y, c[1]); P.px(x, y + 1, c[1]); P.px(x + 1, y + 1, c[0]); }
}
// varje trädgård har sina egna färger i rabatterna och på dörren, och sitt eget träd i hörnet
const STIL = [
  { blom: ['red', 'white', 'pink'], lupin: ['purple', 'pink', 'white'], dorr: [0x1a3a2a, 0x24503a, 0x2e6a4a, 0x4a8a64], trad: 'korsbar', gardin: 0xf4ecd8 },
  { blom: ['purple', 'yellow', 'white'], lupin: ['blue', 'purple', 'white'], dorr: [0x1a2a44, 0x243a5e, 0x34507e, 0x50709e], trad: 'lonn', gardin: 0xe8f0f8 },
  { blom: ['orange', 'yellow', 'red'], lupin: ['pink', 'white', 'purple'], dorr: [0x3a1a14, 0x5a2a1e, 0x7e3c28, 0xa2563a], trad: 'bjork', gardin: 0xf8e4e0 },
  { blom: ['pink', 'blue', 'white'], lupin: ['purple', 'blue', 'pink'], dorr: [0x1e2a30, 0x2c3c44, 0x3e545e, 0x5a7480], trad: 'korsbar', gardin: 0xf4ecd8 },
];

// ---------- små sprites till rabatterna ----------
const SC = new Map();
const once = (k, fn) => { let s = SC.get(k); if (!s) { s = fn(); SC.set(k, s); } return s; };
// perenn: en rund tuva med blommor ovanpå
const buske = (rx, ry, seed) => once(`bu|${rx}|${ry}|${seed}`, () => spr(rx * 2 + 8, ry * 2 + 8, rx + 4, ry * 2 + 4, (P) => {
  krona(P, 0, -ry, rx, ry, BLAD, seed, { clumps: 5, inner: 1, lift: 0.06 });
  kontur(P, BLAD[0], mix(BLAD[0], BLAD[1], 0.5), 0.7);
  markskugga(P, 2, 0, rx + 1, 2, 0.3);
}));
// bladtuvan (cachad, samma i alla trädgårdar) och blommorna i trädgårdens färger på dess ljusa ovansida
function perenn(P, x0, y0, rx, ry, cols, seed, kind) {
  put(P, buske(rx, ry, seed % 5), x0, y0);
  const n = kind === 3 ? 0 : rx * ry * 0.3;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 + hash(i, seed, 31)), r = Math.sqrt(hash(i, seed, 32)) * 0.85;
    const x = Math.round(Math.cos(a) * rx * r - 0.5), y = Math.round(-ry + Math.sin(a) * ry * r - 1);
    blomma(P, x0 + x, y0 + y, FL[cols[(hash(i, seed, 33) * cols.length) | 0]], kind);
  }
}
// lupin: höga blomspiror med ljus vänstersida, blad nedtill
const lupin = (cols, seed) => (seed = seed % 6, once(`lup|${cols}|${seed}`, () => spr(16, 24, 8, 21, (P) => {
  krona(P, 0, -3, 5, 3, BLAD, seed, { clumps: 4, inner: 1 });
  const n = 2 + ((hash(seed, 1, 40) * 2) | 0);
  for (let k = 0; k < n; k++) {
    const x = -3 + k * 3 + ((hash(k, seed, 41) * 2) | 0), h = 9 + ((hash(k, seed, 42) * 6) | 0), c = FL[cols[(k + seed) % cols.length]];
    P.vl(x, -4, 2, BLAD[2]);
    for (let y = -4 - h; y < -4; y++) { const t = (y + 4 + h) / h, w = t < 0.25 ? 1 : 2; for (let i = 0; i < w; i++) P.px(x + i - (w > 1 ? 0 : 0), y, i === 0 ? (((y & 1) === 0) ? c[2] : c[1]) : (((y & 1) === 0) ? c[1] : c[0])); }
  }
  kontur(P, mix(KONTUR, BLAD[1], 0.5), BLAD[1], 0.55);
  markskugga(P, 2, 0, 6, 1.6, 0.28);
})));
// tulpaner i en rad
const tulpaner = (n, col, seed) => (seed = seed % 5, once(`tul|${n}|${col}|${seed}`, () => spr(n * 3 + 6, 12, 2, 9, (P) => {
  for (let k = 0; k < n; k++) {
    const x = k * 3 + ((hash(k, seed, 50) * 2) | 0), h = 4 + ((hash(k, seed, 51) * 3) | 0), c = FL[col];
    P.vl(x, -h + 1, h, BLAD[3]); P.px(x + 1, -1, BLAD[4]); P.px(x - 1, -2, BLAD[3]);
    P.px(x, -h - 1, c[2]); P.px(x + 1, -h - 1, c[1]); P.px(x, -h, c[1]); P.px(x + 1, -h, c[0]); P.px(x, -h - 2, c[1]);
  }
  kontur(P, mix(KONTUR, BLAD[1], 0.5), BLAD[1], 0.5);
})));
// fågelbad i sten och vattenkanna i zink
const fagelbad = () => once('fagelbad', () => spr(22, 26, 11, 22, (P) => {
  for (let y = -12; y <= 0; y++) { const w = y > -3 ? 3 : 2; for (let i = -w; i <= w - 1; i++) P.px(i, y, tone(STEN, 0.75 - ((i + w) / (2 * w)) * 0.45 + (y === -3 ? 0.15 : 0), i, y)); }
  for (let y = -17; y <= -12; y++) { const w = y < -15 ? 8 : 8 - (y + 15) * 1.6; for (let i = -Math.round(w); i < Math.round(w); i++) P.px(i, y, tone(STEN, 0.82 - ((i + w) / (2 * w)) * 0.4 - (y + 17) * 0.08, i, y)); }
  P.hl(-6, -17, 12, 0x3e86b6); P.hl(-5, -16, 10, 0x55a0cc); P.hl(-4, -17, 3, 0x9cd4f0); P.px(3, -16, 0xc4e8f4);
  P.px(4, -19, 0x7a5a3a); P.px(5, -19, 0x5a4030); P.px(4, -20, 0x8a6a48); P.px(3, -19, 0xf0c030);   // en liten fågel på kanten
  kontur(P, mix(KONTUR, STEN[0], 0.4), STEN[0], 0.6); markskugga(P, 2, 1, 8, 2, 0.3);
}));
const kanna = () => once('kanna', () => spr(22, 14, 9, 11, (P) => {
  for (let y = -8; y <= 0; y++) for (let x = -4; x <= 3; x++) P.px(x, y, tone([0x1c4a2a, 0x2a6a3a, 0x3e8a4c, 0x62ac68, 0x9ad09a], 0.8 - ((x + 4) / 7) * 0.5 - (y === 0 ? 0.2 : 0) + (y === -8 ? 0.15 : 0), x, y));
  P.line(4, -5, 8, -9, 0x2a6a3a); P.line(4, -4, 8, -8, 0x1c4a2a); P.hl(7, -10, 3, 0x62ac68);
  P.line(-4, -9, -2, -11, 0x2a6a3a); P.line(-2, -11, 2, -11, 0x3e8a4c); P.line(2, -11, 3, -9, 0x2a6a3a);
  kontur(P, KONTUR, 0x1c3a24, 0.5); markskugga(P, 2, 1, 7, 1.6, 0.3);
}));

// blomlådan under fönstret: brädlåda med ramp, bladtuvor och blommor som hänger över kanten (fotpunkt mitt under)
function blomlada(P, cx, fy, w, cols, seed) {
  const x0 = cx - (w >> 1), x1 = x0 + w - 1;
  for (let i = 0; i < Math.ceil(w / 6); i++) put(P, buske(4, 3, (seed + i) % 5), x0 + 3 + i * 6, fy - 6);
  for (let i = 0; i < w - 1; i += 2) {
    if (hash(i, seed, 5) < 0.3) continue;
    blomma(P, x0 + 1 + i, fy - 11 - Math.round(hash(i, seed, 6) * 4), FL[cols[(hash(i, seed, 7) * cols.length) | 0]], hash(i, seed, 8) > 0.6 ? 1 : 0);
  }
  for (let y = fy - 7; y <= fy; y++) for (let x = x0; x <= x1; x++) {
    let v = 0.64 - ((x - x0) / w) * 0.3 + (y === fy - 7 ? 0.28 : 0) - (y === fy ? 0.3 : 0);
    if ((y - fy + 7) % 3 === 2) v -= 0.2;
    v += (hash(x >> 2, y, seed) - 0.5) * 0.14;
    if (x === x0) v += 0.14; if (x === x1) v -= 0.22;
    P.px(x, y, tone(TRA, v, x, y));
  }
  P.hl(x0 + 1, fy - 8, w - 2, JORD[2]);
  for (let i = 1; i < w - 1; i++) if (hash(i, seed, 9) > 0.8) {   // hängande revor över kanten
    const len = 1 + Math.floor(hash(i, seed, 10) * 3);
    for (let k = 0; k < len; k++) P.px(x0 + i, fy - 6 + k, k === len - 1 && hash(i, seed, 11) > 0.5 ? FL[cols[0]][1] : BLAD[4 - (k & 1)]);
  }
  for (let x = x0 - 1; x <= x1 + 1; x++) { P.px(x, fy + 1, KONTUR, 0.5); }
  for (let y = fy - 7; y <= fy; y++) { P.px(x0 - 1, y, KONTUR, 0.45); P.px(x1 + 1, y, KONTUR, 0.8); }
}

// ---------- villan överst ----------
function malaHus(P, T, S, FW) {
  const h = T.hus, PAN = [mul(h, 0.5), mul(h, 0.66), mul(h, 0.8), mul(h, 0.9), h, mix(h, 0xfff8ec, 0.45)];
  const tk = T.tak, TAK = [mul(tk, 0.45), mul(tk, 0.65), mul(tk, 0.82), tk, mix(tk, 0xfff8ec, 0.25)];
  // taket sett nedifrån kanten: falsad plåt eller tegel, vindskiva och takfot
  for (let y = 0; y < 6; y++) for (let x = 0; x < FW; x++) {
    const fals = x % 7 === 0, fl = x % 7 === 1;
    P.px(x, y, tone(TAK, (fals ? 0.85 : fl ? 0.25 : 0.55) - y * 0.05 + (hash(x >> 2, y, 3) - 0.5) * 0.1, x, y));
  }
  for (let x = 0; x < FW; x++) { P.px(x, 6, VIT[5]); P.px(x, 7, VIT[3]); P.px(x, 8, VIT[1]); }
  // väggen: liggande panel, 4 px per bräda (ljus överkant, skugglinje under), skarvar här och där
  for (let y = 9; y < 40; y++) {
    const r = (y - 9) % 4, bord = ((y - 9) >> 2);
    for (let x = 0; x < FW; x++) {
      let v = r === 0 ? 0.92 : r === 3 ? 0.32 : 0.7 - r * 0.06;
      v += (hash((x + bord * 23) >> 4, bord, 7) - 0.5) * 0.1;
      if (y < 12) v -= (12 - y) * 0.14;   // takfotens skugga
      const skarv = (x + bord * 37) % 61 === 0;
      P.px(x, y, skarv ? PAN[1] : tone(PAN, v, x, y));
    }
  }
  // stuprör med fästen
  for (const sx of [168, 372]) {
    for (let y = 6; y < 44; y++) { P.px(sx, y, STAL[3]); P.px(sx + 1, y, STAL[2]); P.px(sx + 2, y, STAL[1]); P.px(sx + 3, y, mul(PAN[1], 0.9)); }
    for (const fy of [14, 26, 37]) { P.hl(sx - 1, fy, 5, STAL[0]); P.px(sx, fy - 1, STAL[4]); }
    P.hl(sx - 1, 43, 6, STAL[1]); P.hl(sx - 1, 42, 5, STAL[3]);
  }
  // fönstren: vit karm med ramp, glas med himmel och snedljus, mittpost, gardiner och fönsterbleck
  for (const wx of [110, 200, 290]) {
    for (let y = 12; y < 33; y++) for (let x = wx - 2; x < wx + 22; x++) {
      const kx = x - (wx - 2), ky = y - 12;
      P.px(x, y, tone(VIT, ky === 0 || kx === 0 ? 0.95 : kx === 23 || ky === 20 ? 0.45 : 0.78, x, y));
    }
    for (let y = 14; y < 31; y++) for (let x = wx; x < wx + 20; x++) {
      const d = (x - wx) + (y - 14);
      let v = 0.35 + (y - 14) * 0.025 + ((d > 6 && d < 10) || (d > 13 && d < 15) ? 0.4 : 0);
      if (y === 14 || x === wx) v -= 0.25;
      P.px(x, y, tone(GLAS, v, x, y));
    }
    for (const gx of [wx, wx + 17]) for (let y = 14; y < 31; y++) { const w = y < 18 ? 3 : 2 + ((y - 18) >> 3); for (let i = 0; i < w; i++) P.px(gx + (gx === wx ? i : 2 - i), y, i === 0 ? mul(S.gardin, 0.86) : S.gardin); }
    P.vl(wx + 9, 14, 17, VIT[4]); P.vl(wx + 10, 14, 17, VIT[2]); P.hl(wx, 22, 20, VIT[4]); P.hl(wx, 23, 20, VIT[2]);
    P.hl(wx - 3, 33, 26, VIT[5]); P.hl(wx - 3, 34, 26, VIT[2]); P.hl(wx - 2, 35, 24, mul(PAN[1], 0.85));
  }
  // verandan: indragen, i skugga, med vita stolpar, dörren och räcket
  for (let y = 9; y < 40; y++) for (let x = 20; x < 76; x++) P.px(x, y, mul(P.get(x, y), y < 13 ? 0.62 : 0.78));
  for (let x = 18; x < 78; x++) { P.px(x, 9, VIT[5]); P.px(x, 10, VIT[4]); P.px(x, 11, VIT[2]); P.px(x, 12, mul(PAN[1], 0.7)); }
  for (const px of [18, 74]) for (let y = 10; y < 40; y++) { P.px(px, y, VIT[5]); P.px(px + 1, y, VIT[4]); P.px(px + 2, y, VIT[2]); P.px(px + 3, y, mul(PAN[1], 0.75)); }
  const D = S.dorr;
  for (let y = 15; y < 40; y++) for (let x = 39; x < 56; x++) {
    const kx = x - 39, ky = y - 15;
    if (kx === 0 || kx === 16 || ky === 0) { P.px(x, y, kx === 16 ? VIT[2] : VIT[4]); continue; }
    let v = 0.62 - (kx / 16) * 0.22;
    const panel = (ky >= 13 && ky <= 22) && ((kx >= 3 && kx <= 7) || (kx >= 9 && kx <= 13));
    if (panel) v += (ky === 13 || kx === 3 || kx === 9) ? -0.25 : (ky === 22 || kx === 7 || kx === 13) ? 0.25 : 0;
    P.px(x, y, tone(D, v, x, y));
  }
  for (let y = 18; y < 26; y++) for (let x = 42; x < 53; x++) P.px(x, y, tone(GLAS, 0.4 + (x - 42 + y - 18 > 5 && x - 42 + y - 18 < 9 ? 0.4 : 0), x, y));
  P.box(41, 17, 13, 10, VIT[4]); P.px(52, 30, 0xf0c030); P.px(52, 31, 0xb08020); P.px(51, 30, 0xf8e070);
  // vägglyktan bredvid dörren och husnumret 5
  P.rect(60, 18, 4, 6, JORD[1]); P.rect(61, 19, 2, 4, 0xf8e070); P.px(61, 19, 0xfff8ec); P.hl(59, 17, 6, JORD[0]); P.px(61, 24, JORD[0]);
  P.rect(60, 27, 5, 7, VIT[5]); P.box(60, 27, 5, 7, VIT[2]); P.hl(61, 28, 3, 0x2a2a32); P.px(61, 29, 0x2a2a32); P.hl(61, 30, 3, 0x2a2a32); P.px(63, 31, 0x2a2a32); P.hl(61, 32, 3, 0x2a2a32);
  // trädäcket och trappan framför dörren
  for (let y = 38; y < 44; y++) for (let x = 16; x < 80; x++) { const r = (y - 38) % 3; P.px(x, y, tone(TRA, (r === 0 ? 0.82 : r === 2 ? 0.38 : 0.62) + (hash((x + y * 7) >> 3, y, 9) - 0.5) * 0.12 - (y > 41 ? 0.12 : 0), x, y)); }
  for (let y = 44; y < 48; y++) for (let x = 34; x < 60; x++) P.px(x, y, tone(TRA, y === 44 ? 0.85 : y === 47 ? 0.3 : 0.6, x, y));
  // räcket med spjälor, öppet vid trappan
  for (const [a, b] of [[20, 37], [57, 74]]) {
    for (let x = a; x < b; x++) { P.px(x, 30, VIT[5]); P.px(x, 31, VIT[3]); P.px(x, 32, mul(VIT[1], 0.8)); }
    for (let x = a + 1; x < b; x += 3) for (let y = 33; y < 38; y++) { P.px(x, y, VIT[4]); P.px(x + 1, y, VIT[2]); }
    P.hl(a, 38, b - a, mul(TRA[1], 0.9));
  }
  // sockeln: puts med kant, sedan stenplattor ner mot gräset
  for (let y = 40; y < 44; y++) for (let x = 0; x < FW; x++) { if (x >= 16 && x < 80) continue; P.px(x, y, tone(GRANIT, y === 40 ? 0.9 : 0.55 - (y - 41) * 0.12 + (hash(x >> 3, y, 12) - 0.5) * 0.08, x, y)); }
  for (let y = 44; y < 48; y++) for (let x = 0; x < FW; x++) {
    if (x >= 34 && x < 60) continue;
    const off = 0, w = 13, sx = (x + off) % w, nr = ((x + off) / w) | 0;
    let v = y === 44 ? 0.9 : y === 47 ? 0.35 : 0.66 - (y - 45) * 0.08;
    v += (hash(nr, 1, 13) - 0.5) * 0.14;
    P.px(x, y, sx === 0 ? GRANIT[0] : sx === 1 ? GRANIT[4] : tone(GRANIT, v, x, y));
  }
}

// ---------- rabatterna på sidorna ----------
function malaJord(P, x0, y0, x1, y1, seed) {
  const nA = cn(2.4, seed), nB = cn(2.4, seed), nC = cn(16, seed + 1);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const emb = nA(x, y) - nB(x + 0.8, y + 1.4);
    const n = nC(x, y) * 0.45 + emb * 0.7 + (hash(x, y, seed + 2) - 0.5) * 0.06 + 0.32;
    P.px(x, y, JORD[n < 0.24 ? 0 : n < 0.42 ? 1 : n < 0.62 ? 2 : n < 0.78 ? 3 : 4]);
  }
}
// spjälstaketet längs gräsmattans sida (går mot betraktaren: spjälorna står på rad och skymmer varandra)
function malaStaket(P, fx, y0, y1) {
  // spjälorna ritas uppifrån och ner: den närmare (lägre) skymmer kroppen på den bakom, så varje spjäla syns som en spetsig topp
  const KOL = [5, 4, 3, 1];
  for (let y = y0 + 6; y <= y1; y += 5) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
      const yy = y - 7 + j;
      if (j === 0 && (i === 0 || i === 3)) { P.px(fx + i, yy, VIT[1]); continue; }   // spetsen: hörnen visar spjälan bakom i skugga
      P.px(fx + i, yy, VIT[Math.max(0, KOL[i] - (j > 4 ? 1 : 0) + (j === 1 ? 1 : 0))] ?? VIT[5]);
    }
  }
  for (let y = y0; y <= y1; y++) { P.px(fx + 4, y, 0x0a0c18, 0.34); P.px(fx + 5, y, 0x0a0c18, 0.2); if (bayer(fx + 6, y) < 0.5) P.px(fx + 6, y, 0x0a0c18, 0.12); }   // skuggan åt höger
  P.rect(fx, y1 + 1, 4, 1, VIT[0]);
}
function malaSidor(P, LAWN, seed) {
  // jorden och en kantsten mot gräset
  malaJord(P, 0, 48, LAWN.x0, LAWN.y1, seed);
  malaJord(P, LAWN.x1, 48, 384, LAWN.y1, seed + 5);
  for (let y = 48; y < LAWN.y1; y++) { P.px(LAWN.x0 - 1, y, mul(P.get(LAWN.x0 - 1, y), 0.9)); P.px(LAWN.x1, y, mul(P.get(LAWN.x1, y), 0.6)); P.px(LAWN.x1 + 1, y, mul(P.get(LAWN.x1 + 1, y), 0.8)); }
  for (let y = 48; y < 52; y++) for (let x = 0; x < 384; x++) if (x < LAWN.x0 || x >= LAWN.x1) P.px(x, y, mul(P.get(x, y), 0.62 + (y - 48) * 0.09));   // sockelns skugga
}
function placeraRabatt(P, S, side, LAWN, seed, extra = []) {
  // en uppsättning växter per sida: lupiner bakom, perenner i mitten, låga blommor och tulpaner fram
  const x0 = side ? LAWN.x1 + 12 : 4, x1 = side ? 380 : LAWN.x0 - 12;
  const items = extra.filter((e) => e.d).map((e) => ({ y: e.y, d: () => e.d(P) }));
  const fri = (x, y) => !extra.some((e) => Math.abs(x - e.x) < e.rx && y > e.y - e.ry && y < e.y + 6);
  for (let k = 0, x = x0 + 4; x < x1 - 3; k++, x += 7 + ((hash(k, seed, 60) * 3) | 0)) fri(x, 62) && items.push({ y: 62 + ((hash(k, seed, 61) * 4) | 0), d: () => put(P, lupin(S.lupin, seed + k), x, 62 + ((hash(k, seed, 61) * 4) | 0)) });
  const rader = [76, 88, 100, 112, 124, 136, 148, 157];
  rader.forEach((ry, r) => {
    for (let k = 0, x = x0 + 5 + (r & 1) * 6; x < x1 - 3; k++, x += 11 + ((hash(k, r, seed + 62) * 4) | 0)) {
      const yy = ry + ((hash(k, r, seed + 63) * 4) | 0) - 2, rx = 6 + ((hash(k, r, seed + 64) * 2) | 0);
      if (!fri(x, yy)) continue;
      if (r >= 6 && hash(k, r, seed + 65) > 0.45) items.push({ y: yy, d: () => put(P, tulpaner(3, S.blom[(k + r) % 3], seed + k * 3 + r), x - 3, yy) });
      else items.push({ y: yy, d: () => perenn(P, x, yy, rx, 4, [S.blom[(k + r) % 3], S.blom[(k + r + 1) % 3]], seed + k * 5 + r * 17, [0, 1, 3, 0, 1][(k * 2 + r) % 5]) });
    }
  });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
}

// ---------- grusgången nederst ----------
function malaGrus(P, x0, y0, x1, y1, seed) {
  const nA = cn(7, seed);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let c = tone(GRUS, 0.56 + (nA(x, y) - 0.5) * 0.3 + (hash(x, y, seed + 1) - 0.5) * 0.12, x, y);
    const h = hash(x, y, seed + 2);
    if (h > 0.94) c = [0xf0e6cc, 0xd4c4a4, 0xa89478, 0x9a948a][(hash(x, y, seed + 3) * 4) | 0];
    else if (hash(x, y - 1, seed + 2) > 0.94) c = GRUS[1];
    P.px(x, y, c);
  }
}

// ---------- det oklippta gräset ----------
function oklippt(P, LAWN, seed) {
  const { x0, y0, x1, y1 } = LAWN;
  const nA = cn(2.6, seed), nB = cn(2.6, seed), nC = cn(34, seed + 6), nD = cn(9, seed + 2), nE = cn(40, seed + 7);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const emb = nA(x, y) - nB(x + 0.7, y + 1.6);
    const big = nC(x, y);
    const n = big * 0.5 + nD(x, y) * 0.2 + emb * 0.75 + (hash(x, y, seed + 3) - 0.5) * 0.08 - 0.04;
    let c = GR[n < 0.22 ? 0 : n < 0.4 ? 1 : n < 0.6 ? 2 : n < 0.76 ? 3 : 4];
    const dry = nE(x, y);
    if (dry > 0.62) c = mix(c, 0x9aa850, Math.round((dry - 0.62) * 8) / 8 * 0.9);   // torrare fläckar, som i Landet
    P.px(x, y, c);
  }
  // höga strån: mörk fot, ljus topp som lutar
  for (let y = y0 + 3; y < y1; y++) for (let x = x0 + 1; x < x1 - 1; x++) {
    const h = hash(x, y, seed + 4);
    if (h < 0.86) continue;
    const lean = h > 0.97 ? 1 : h > 0.94 ? -1 : 0;
    P.px(x, y, GR[1]); P.px(x, y - 1, GR[2]); P.px(x + lean, y - 2, GR[h > 0.92 ? 4 : 3]);
    if (hash(x, y, seed + 5) > 0.7) P.px(x + lean, y - 3, GR[5]);
  }
  // klöverfläckar, maskrosor och tusensköna i det höga gräset (klipparen tar dem)
  for (let k = 0; k < 70; k++) {
    const x = x0 + 3 + ((hash(k, 1, seed + 6) * (x1 - x0 - 6)) | 0), y = y0 + 4 + ((hash(k, 2, seed + 6) * (y1 - y0 - 6)) | 0), q = hash(k, 3, seed + 6);
    if (q < 0.3) { P.px(x, y, 0x5aa662); P.px(x + 1, y, 0x4c9658); P.px(x, y + 1, 0x3e8048); P.px(x + 1, y + 1, 0x2e6a3a); }
    else if (q < 0.6) { P.px(x, y + 1, GR[1]); P.px(x, y, 0xf6d23a); P.px(x + 1, y, 0xc49a22); }
    else if (q < 0.85) { P.px(x, y + 1, GR[1]); P.px(x, y, 0xf6f4ec); P.px(x - 1, y, 0xe6e4de); P.px(x + 1, y, 0xe6e4de); P.px(x, y - 1, 0xf6f4ec); }
    else { P.px(x, y, 0x9a7ae0); P.px(x, y + 1, 0x6a50b0); }
  }
  // kanterna: gräsmattan ligger högre än jorden (ljus kant mot vänster, skugga på jorden till höger)
  for (let y = y0; y < y1; y++) { P.px(x0, y, GR[4]); P.px(x1 - 1, y, GR[1]); }
}

// rabatten i gräsmattan: träkant, jord och växter
function malaRabatt(P, h, seed) {
  malaJord(P, h.x, h.y, h.x + h.w, h.y + h.h, seed);
  for (let x = h.x - 2; x < h.x + h.w + 2; x++) { P.px(x, h.y - 2, tone(TRA, 0.9, x, 0)); P.px(x, h.y - 1, tone(TRA, 0.5, x, 1)); P.px(x, h.y + h.h, tone(TRA, 0.78, x, 0)); P.px(x, h.y + h.h + 1, TRA[1]); P.px(x, h.y + h.h + 2, 0x0a0c18, 0.3); }
  for (let y = h.y - 1; y < h.y + h.h + 1; y++) { P.px(h.x - 2, y, TRA[4]); P.px(h.x - 1, y, TRA[2]); P.px(h.x + h.w, y, TRA[3]); P.px(h.x + h.w + 1, y, TRA[1]); P.px(h.x + h.w + 2, y, 0x0a0c18, 0.3); }
  for (let x = h.x; x < h.x + h.w; x++) P.px(x, h.y, mul(P.get(x, h.y), 0.7));
}
function plantera(P, h, S, seed) {
  const items = [];
  for (let ry = h.y + 6, r = 0; ry < h.y + h.h + 3; ry += 6, r++) {
    for (let k = 0, x = h.x + 4 + (r & 1) * 3; x < h.x + h.w - 2; k++, x += 6 + ((hash(k, r, seed + 70) * 2) | 0)) {
      const yy = Math.min(h.y + h.h - 1, ry);
      if ((k + r) % 3 === 2) items.push({ y: yy, d: () => put(P, tulpaner(2, S.blom[(k + r) % 3], seed + k + r * 9), x - 2, yy) });
      else items.push({ y: yy, d: () => perenn(P, x, yy, 3, 2, [S.blom[(k + r) % 3], S.blom[(k + 2) % 3]], seed + k * 7 + r * 3, k & 1) });
    }
  }
  items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
}

// ---------- marken (samma i alla trädgårdar, målas en gång): jorden, gången, kantstenen och det oklippta gräset ----------
let MARK = null;
function marken(LAWN, FW, FH) {
  if (MARK) return MARK;
  const P = new Pix(FW, FH), seed = 300;
  malaSidor(P, LAWN, seed);
  malaGrus(P, 0, LAWN.y1, FW, 176, seed + 9);
  // kantsten mellan gräset och gången
  for (let x = 0; x < FW; x++) { const n = (x / 11) | 0, sx = x % 11; P.px(x, LAWN.y1, sx === 0 ? GRANIT[1] : GRANIT[4]); P.px(x, LAWN.y1 + 1, sx === 0 ? GRANIT[0] : tone(GRANIT, 0.62 + (hash(n, 2, 5) - 0.5) * 0.2, x, 1)); P.px(x, LAWN.y1 + 2, GRANIT[1]); P.px(x, LAWN.y1 + 3, 0x0a0c18, 0.3); }
  oklippt(P, LAWN, seed + 20);
  return (MARK = P);
}

// ---------- hela bakgrunden för en trädgård ----------
export function malaTradgard(T, lawnNr, hinder, LAWN, FW, FH) {
  const S = STIL[lawnNr % STIL.length], seed = 300 + (lawnNr % 4) * 41;
  const P = new Pix(FW, FH);
  P.d.set(marken(LAWN, FW, FH).d);
  malaHus(P, T, S, FW);
  for (const h of hinder) if (h.t === 'rabatt') malaRabatt(P, h, seed + h.x);
  // spjälstaketen och deras skugga
  malaStaket(P, LAWN.x0 - 9, 48, LAWN.y1);
  malaStaket(P, LAWN.x1 + 6, 48, LAWN.y1);
  for (let y = 176; y < FH; y++) P.hl(0, y, FW, 0x17151a);   // HUD-remsan nederst
  // växterna i rabatterna, fågelbadet och kannan (stämplas i bufferten), sedan trädet i högra hörnet och blomlådorna under fönstren
  const by = 122 + (lawnNr & 1) * 14, kx = LAWN.x1 + 20 + (lawnNr & 1) * 26;
  placeraRabatt(P, S, 0, LAWN, seed + 1, [{ x: 40, y: by, rx: 14, ry: 22, d: (Q) => put(Q, fagelbad(), 40, by) }]);
  placeraRabatt(P, S, 1, LAWN, seed + 2, [
    { x: 352, y: 150, rx: 12, ry: 30 },   // trädet (ritas nedan, platsen hålls fri)
    { x: kx, y: 157, rx: 10, ry: 12, d: (Q) => put(Q, kanna(), kx, 157) },
  ]);
  for (const h of hinder) if (h.t === 'rabatt') plantera(P, h, S, seed + h.y);
  for (const wx of [110, 200, 290]) blomlada(P, wx + 10, 40, 26, S.blom, wx);
  const cv = P.flush(), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  propKit().tree(ctx, S.trad, 352, 150);
  return cv;
}

// ---------- det klippta gräset: ränder, ruta för ruta ----------
let KTEX = null;   // det klippta gräsets textur (samma i alla trädgårdar)
export function makeKlippLager(LAWN) {
  const W = LAWN.x1 - LAWN.x0, H = LAWN.y1 - LAWN.y0, C = LAWN.cell, COLS = W / C, ROWS = H / C;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), img = cx.createImageData(W, H), d = img.data;
  let src = null, vis = null, dirty = false;
  function textur(seed) {
    const t = new Uint8ClampedArray(W * H * 4), nA = cn(3, seed), nB = cn(3, seed), nC = cn(14, seed + 1);
    for (let y = 0; y < H; y++) {
      const R = KL[((y >> 4) & 1)];
      for (let x = 0; x < W; x++) {
        const X = x + LAWN.x0, Y = y + LAWN.y0;
        const emb = nA(X, Y) - nB(X + 0.8, Y + 1.2);
        let n = nC(X, Y) * 0.4 + emb * 0.35 + (hash(X >> 1, Y, seed + 2) - 0.5) * 0.12 + 0.36;
        let c = R[n < 0.3 ? 0 : n < 0.55 ? 1 : n < 0.76 ? 2 : 3];
        if (hash(X, Y, seed + 3) > 0.985) c = 0xa8d070;                       // klippt gräs som ligger kvar
        if ((y & 15) === 0) c = mul(c, 0.94);                                  // randens kant
        const i = (y * W + x) * 4; t[i] = c >> 16; t[i + 1] = (c >> 8) & 255; t[i + 2] = c & 255; t[i + 3] = 255;
      }
    }
    return t;
  }
  // en ruta: kopiera texturen, skugga och strån från det höga gräset uppe/vänster, stråtoppar in nerifrån
  function ruta(c, r, cells, tex) {
    const m = (cc, rr) => cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS && cells[rr * COLS + cc] === 1;
    const upp = !m(c, r - 1) && r > 0, vanster = !m(c - 1, r) && c > 0, ner = !m(c, r + 1) && r < ROWS - 1, hoger = !m(c + 1, r) && c < COLS - 1;
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = c * C + i, y = r * C + j, k = (y * W + x) * 4, X = x + LAWN.x0, Y = y + LAWN.y0;
      let f = 1;
      if (upp && j === 0) f = 0.72; else if (upp && j === 1) f = 0.86;
      if (vanster && i === 0) f = Math.min(f, 0.8);
      let rr = tex[k], gg = tex[k + 1], bb = tex[k + 2];
      if (upp && j === 0 && hash(X, Y, 81) > 0.55) { rr = GR[1] >> 16; gg = (GR[1] >> 8) & 255; bb = GR[1] & 255; f = 1; }   // stråtoppar som hänger över
      if (ner && j === C - 1 && hash(X, Y, 82) > 0.6) { const g = hash(X, Y, 83) > 0.5 ? GR[3] : GR[2]; rr = g >> 16; gg = (g >> 8) & 255; bb = g & 255; f = 1; }
      if (hoger && i === C - 1 && hash(X, Y, 84) > 0.7) { rr = GR[2] >> 16; gg = (GR[2] >> 8) & 255; bb = GR[2] & 255; f = 1; }
      d[k] = rr * f; d[k + 1] = gg * f; d[k + 2] = bb * f; d[k + 3] = 255;
    }
  }
  return {
    draw(ctx, cells, lawnNr) {
      if (!KTEX) KTEX = textur(500);
      const tex = KTEX;
      if (cells !== src) { src = cells; vis = new Uint8Array(cells.length); d.fill(0); dirty = true; }
      const nya = [];
      for (let i = 0; i < cells.length; i++) if ((cells[i] === 1) !== (vis[i] === 1)) { vis[i] = cells[i] === 1 ? 1 : 0; nya.push(i); }
      if (nya.length) {
        const om = new Set();
        for (const i of nya) { const c = i % COLS, r = (i / COLS) | 0; for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const cc = c + dc, rr = r + dr; if (cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS) om.add(rr * COLS + cc); } }
        for (const i of om) { const c = i % COLS, r = (i / COLS) | 0; if (cells[i] === 1) ruta(c, r, cells, tex); }
        dirty = true;
      }
      if (dirty) { cx.putImageData(img, 0, 0); dirty = false; }
      ctx.drawImage(cv, LAWN.x0, LAWN.y0);
    },
  };
}

// ---------- spritarna ----------
let SPR = null;
export function grasSprites() {
  if (SPR) return SPR;
  // målas med 1 px marginal runt om för konturen (ingen getImageData – den läser tillbaka från grafikkortet och är långsam)
  const mk = (w, h, fn, dark, soft) => { const P = new Pix(w + 2, h + 2, -1, -1); fn(P); kontur(P, dark, soft, 0.6); return P.flush(); };
  // gräsklipparen från sidan (åt höger): röd kåpa med ramp, svart motorhuv, handtaget bakåt, hjul med nav
  const sida = mk(18, 12, (P) => {
    for (let y = 4; y < 9; y++) for (let x = 2; x < 15; x++) { const t = x === 2 || x === 14 ? 1 : 0; if (y === 4 && t) continue; P.px(x, y, tone(ROD, 0.9 - (y - 4) * 0.16 - (x / 14) * 0.12, x, y)); }
    P.hl(3, 4, 11, ROD[5]);
    for (let y = 2; y < 5; y++) for (let x = 5; x < 11; x++) P.px(x, y, tone([0x14141a, 0x24242c, 0x3a3a44, 0x5a5a66], 0.8 - (y - 2) * 0.25 - (x - 5) * 0.05, x, y));
    P.px(6, 2, 0x8a8a94); P.hl(11, 3, 3, 0x3a3a44);
    P.line(14, 4, 17, 0, STAL[1]); P.line(15, 4, 17, 1, STAL[2]);
    for (const wx of [2, 11]) { P.rect(wx, 8, 4, 4, 0x1a1418); P.rect(wx + 1, 9, 2, 2, 0x3a3640); P.px(wx + 1, 9, 0x8a8a94); }
    P.rect(0, 5, 2, 2, STAL[2]); P.px(0, 5, STAL[4]);
  }, 0x2a1418, 0x4a1c20);
  // framifrån/bakifrån
  const fram = mk(14, 12, (P) => {
    for (let y = 2; y < 9; y++) for (let x = 1; x < 13; x++) P.px(x, y, tone(ROD, 0.9 - (y - 2) * 0.1 - ((x - 1) / 11) * 0.4, x, y));
    P.hl(1, 2, 12, ROD[5]); P.hl(2, 8, 10, ROD[1]);
    P.rect(4, 0, 6, 2, 0x3a3a44); P.hl(4, 0, 6, 0x5a5a66);
    for (const wx of [0, 11]) { P.rect(wx, 8, 3, 4, 0x1a1418); P.px(wx + 1, 9, 0x6a6a74); }
    P.rect(5, 9, 4, 2, 0x2a2430); P.hl(5, 9, 4, 0x3a3640);
  }, 0x2a1418, 0x4a1c20);
  // tomten: röd luva, vitt skägg, blå rock, bruna stövlar – med ljus från vänster
  const tomte = mk(12, 15, (P) => {
    for (let y = 0; y < 6; y++) { const w = 1 + (y >> 1); for (let i = -w; i <= w - 1; i++) P.px(6 + i, y, tone(ROD, 0.85 - ((i + w) / (2 * w)) * 0.55, 6 + i, y)); }
    P.px(5, 0, ROD[5]);
    P.rect(3, 6, 6, 2, 0xf1c7a3); P.px(3, 6, 0xf8dcc0); P.px(8, 7, 0xd8a888); P.px(6, 7, 0xe07a6a);
    P.hl(3, 6, 6, 0xd8a888); P.px(4, 6, 0x2a1c1e); P.px(7, 6, 0x2a1c1e);
    for (let y = 8; y < 12; y++) { const w = 3 + (y > 9 ? 1 : 0); for (let i = -w; i < w; i++) P.px(6 + i, y, tone([0x1e347e, 0x2c4aa0, 0x4462d8, 0x6a86e8], 0.75 - ((i + w) / (2 * w)) * 0.5, 6 + i, y)); }
    for (let y = 8; y < 11; y++) { const w = 2 - (y > 9 ? 1 : 0); for (let i = -w; i < w; i++) P.px(6 + i, y, tone(VIT, 0.95 - ((i + w) / (2 * w)) * 0.45, 6 + i, y)); }
    P.hl(2, 11, 8, 0x3a2a1a); P.px(6, 11, 0xf0c030);
    P.rect(3, 12, 2, 2, TRA[1]); P.rect(7, 12, 2, 2, TRA[1]); P.px(3, 12, TRA[3]); P.px(7, 12, TRA[3]);
  }, KONTUR, 0x3a2420);
  // tomten har vält (ligger på sidan)
  const tomteValt = mk(16, 9, (P) => {
    for (let x = 0; x < 5; x++) { const w = 1 + (x >> 1); for (let j = -w; j < w; j++) P.px(x, 4 + j, tone(ROD, 0.85 - ((j + w) / (2 * w)) * 0.55, x, 4 + j)); }
    P.rect(5, 2, 2, 5, 0xf1c7a3); P.px(5, 2, 0xf8dcc0);
    P.rect(7, 2, 3, 5, VIT[4]); P.px(9, 6, VIT[2]);
    for (let x = 8; x < 13; x++) for (let y = 1; y < 8; y++) P.px(x, y, tone([0x1e347e, 0x2c4aa0, 0x4462d8, 0x6a86e8], 0.75 - (y - 1) * 0.08, x, y));
    P.rect(13, 2, 2, 2, TRA[1]); P.rect(13, 5, 2, 2, TRA[1]);
  }, KONTUR, 0x3a2420);
  // stenen: rundad, ljus uppe till vänster, mossa, kontur och skugga
  const sten = (() => { const P = new Pix(18, 11, -9, -9); for (let y = -8; y <= 0; y++) for (let x = -8; x <= 7; x++) { const t = Math.hypot((x + 0.5) / 8, (y + 4.5) / 4.6); if (t >= 1) continue; P.px(x, y, tone(STEN, 0.7 - (x / 8) * 0.25 - ((y + 4) / 4) * 0.3 + (hash(x, y, 91) - 0.5) * 0.12, x, y)); } P.px(-6, -1, 0x5a7a34); P.px(-5, -2, 0x6e9a3e); P.px(-4, -1, 0x5a7a34); P.px(-1, -6, STEN[4]); P.px(0, -6, STEN[4]); kontur(P, mix(KONTUR, STEN[0], 0.4), STEN[0], 0.6); markskugga(P, 2, 0, 9, 1.6, 0.3); return P.flush(); })();
  // äppelträdet (Äppelvägen): stadens krona med röda äpplen, stam med barkramp, markskugga
  const trad = (() => {
    const P = new Pix(32, 38, -16, -34);
    for (let y = -14; y <= 0; y++) { const w = y > -2 ? 6 : 4; for (let i = 0; i < w; i++) { const x = -(w >> 1) + i; P.px(x, y, tone([0x2a1c14, 0x46301f, 0x664830, 0x88684a], 0.85 - (i / (w - 1)) * 0.7 + (hash(x, y >> 1, 92) - 0.5) * 0.16, x, y)); } }
    P.line(0, -12, -6, -18, 0x46301f); P.line(1, -12, 6, -19, 0x46301f);
    krona(P, 0, -21, 13, 10, BLAD, 93, { clumps: 9, inner: 3, blom: 0.035, blomFn: (Q, x, y) => { Q.px(x, y, ROD[3]); Q.px(x + 1, y, ROD[2]); Q.px(x, y + 1, ROD[1]); Q.px(x, y - 1, ROD[5]); } });
    kontur(P, BLAD[0], mix(BLAD[0], BLAD[1], 0.5), 0.7);
    markskugga(P, 3, 1, 12, 2.6, 0.32);
    P.px(-9, 1, ROD[3]); P.px(-8, 1, ROD[1]); P.px(7, 2, ROD[3]); P.px(8, 2, ROD[2]);   // nedfallna äpplen
    return P.flush();
  })();
  // spridaren: grå fot, munstycke, slangkoppling
  const spridare = mk(10, 9, (P) => {
    P.rect(1, 6, 8, 2, STAL[1]); P.hl(1, 6, 8, STAL[3]); P.px(8, 7, STAL[0]);
    P.rect(4, 2, 2, 4, STAL[2]); P.px(4, 2, STAL[4]); P.px(5, 4, STAL[1]);
    P.rect(2, 0, 6, 2, STAL[3]); P.hl(2, 0, 6, STAL[4]); P.px(7, 1, STAL[1]); P.px(3, 0, 0x9cd4f0);
  }, 0x24282e, 0x3a3e46);
  SPR = {
    sida, fram, tomte, tomteValt, sten, trad, spridare,
  };
  return SPR;
}
