// Råvarornas små pixelbilder (12 × 12 spelpixlar): mataffären (korgen, rullbandet, skylten) och
// köket hemma (ingredienshyllan, handen, skärbrädan). Målade i spelets recept (docs/PIXELGRAFIK.md):
// 1 spelpixel = 1 pixel, ljuset uppifrån vänster, 5-toners ramper med Bayer-dither, en glans,
// en färgad mörk kontur (sel-out, aldrig svart) och en liten slagskugga. Cachade per id.
//   ravaraIcon(id)          canvas 12×12 – den hela råvaran (förpackningen för torrvaror och mejeri)
//   choppedBits(id)         canvas 12×8  – samma råvara hackad/skivad (skärbrädan, handen)
//   ravaraPal(id)           färgskalan (5 toner, mörk → ljus) – för bitar i grytan/på brädan
// Kontaktark av alla: node tools/ravara-snap.mjs (tools/out/ravara/).
import { Pix, hash, bayer, mix, mul } from './floor-pix.js';

export const IW = 12;
export const PAL = {
  applR: [0x4a080e, 0x8e1620, 0xd02c30, 0xff7a68, 0xffc8b8], applG: [0x2a5010, 0x4a8a1e, 0x80c040, 0xc4ec80, 0xf0ffd0],
  apels: [0x7a3406, 0xc8620e, 0xf49a2c, 0xffc870, 0xfff0c8], citron: [0x7a6208, 0xd0b014, 0xf6e44c, 0xfff8a0, 0xffffe8],
  lime: [0x1e4a10, 0x3a7a1a, 0x6ab030, 0xa8dc68, 0xe0ffc0], tomat: [0x560a0a, 0xa81616, 0xec3a2c, 0xff8a78, 0xffd0c8],
  paron: [0x5a5a10, 0x9a9a22, 0xd0cc48, 0xece888, 0xfffff0], kiwi: [0x2e4a10, 0x4a7a1a, 0x7ab030, 0xa8d458, 0xe0f4a8],
  avokado: [0x1e3a12, 0x3a6a1e, 0x6a9a30, 0xa8c860, 0xe4eca8], plommon: [0x220a2a, 0x4a1450, 0x7a2e82, 0xa860b0, 0xdab0e0],
  persika: [0x8a3a1a, 0xd0602a, 0xf0a060, 0xffd0a0, 0xfff0e0], granat: [0x4a0812, 0x86101e, 0xc02838, 0xe8606a, 0xffb0b0],
  potatis: [0x4a3418, 0x7a5a30, 0xb08850, 0xd4b078, 0xf0dcb0], lok: [0x5a300c, 0x9a5a1a, 0xd09040, 0xecc070, 0xfff0c8],
  rodlok: [0x2e0a26, 0x5a1848, 0x8a3070, 0xb86098, 0xe0a8cc], melon: [0x8a4a10, 0xd07a30, 0xf4a258, 0xffc88a, 0xffeccc],
  vmelon: [0x5a0e16, 0x9e1e2a, 0xe0404a, 0xff7a7a, 0xffc0b8], champ: [0x6a5a48, 0x9a8a74, 0xd0c4b0, 0xece4d4, 0xfff8ec],
  aubergine: [0x14081e, 0x2a1238, 0x4a2260, 0x6a3a88, 0xa070c0], morot: [0x7a2a06, 0xc0500e, 0xf07a1e, 0xffaa50, 0xffe0b0],
  banan: [0x5a4206, 0xb88a10, 0xf0cc30, 0xfff08a, 0xfffce0], druva: [0x240834, 0x521862, 0x86389a, 0xb870c8, 0xe6c4f0],
  ananas: [0x5a3a08, 0x9a6a14, 0xd8a030, 0xf0c860, 0xfff0b0], paprika: [0x5a0a0a, 0xa01818, 0xe03a2a, 0xff7a5a, 0xffb8a0],
  agg: [0x9a7a5a, 0xc8a888, 0xe8d0b4, 0xf6e6d4, 0xfffaf2], mjolk: [0xa8b0bc, 0xd0d6e0, 0xeef2f8, 0xf8fbff, 0xffffff],
  ost: [0xa88a20, 0xe0c040, 0xf8e070, 0xfff0a0, 0xfffbe0], smor: [0xb8a040, 0xe0cc68, 0xf4e490, 0xfaf0b8, 0xfffbe0],
  yoghurt: [0xb0b4c0, 0xd8dce4, 0xf0f2f6, 0xfafbfd, 0xffffff], brod: [0x5a3410, 0x8a5420, 0xb87a38, 0xd8a060, 0xf0c890],
  tortilla: [0x9a7434, 0xd0a860, 0xecd094, 0xf8e6bc, 0xfff8e8], pasta: [0x8a6a20, 0xc8a040, 0xe8c868, 0xf8e098, 0xfff4c8],
  ris: [0xb0aea4, 0xd8d6cc, 0xeeece4, 0xf8f6f0, 0xffffff], mjol: [0xb8b0a0, 0xdcd4c4, 0xf0eadc, 0xfaf6ee, 0xffffff],
  havre: [0x9a7a4a, 0xc8a46a, 0xe0c494, 0xf0dcb4, 0xfff4dc], krossade: [0x5a0e0a, 0x9a1e14, 0xd03a26, 0xf06a4a, 0xff9a80],
  bonor: [0x3a120a, 0x6a2414, 0x94401e, 0xb8623a, 0xd88a5e], fisk: [0x8a3a2e, 0xd0684e, 0xf0946e, 0xffbc98, 0xffe6d6],
  bar: [0x1e1438, 0x3a2a6a, 0x5a4a9a, 0x8a7ac8, 0xc0b8f0], kyckling: [0xb87a6a, 0xe0a898, 0xf4c8b8, 0xfae0d4, 0xfff4ee],
  kottfars: [0x5a0e12, 0x8e1e22, 0xc23a3a, 0xe06a62, 0xf8a8a0], bacon: [0x6a1a1a, 0xa83030, 0xd85a50, 0xf09088, 0xffe0d8],
};
export const ravaraPal = (id) => PAL[id] || PAL.potatis;

// ---- ramper för detaljerna (5 toner, mörk → ljus) ----
const LEAF = [0x163a12, 0x2a5e1a, 0x3e8a26, 0x6ab83a, 0xa8e070];
const STEM = [0x2e1c10, 0x4e3018, 0x6e4a26, 0x8e6a3a, 0xb08e5a];
const MET = [0x3a3e4c, 0x646a7a, 0x969cab, 0xc6cad6, 0xf2f2f4];
const WHITE = [0x7a8296, 0xa8b0c2, 0xd2d8e2, 0xecf0f4, 0xfffbf2];
const CREAM = [0x9a8466, 0xc8b490, 0xe6d8b8, 0xf6ecd4, 0xfffaee];
const KIWIS = [0x4a3018, 0x6e4e28, 0x9a7a48, 0xbc9c68, 0xdcc090];
const EGGW = [0x9a8a7a, 0xc8b8a4, 0xeee4d6, 0xfaf4ea, 0xfffcf6];
const MELK = [0x8a4a10, 0xd07a30, 0xf4a258, 0xffc88a, 0xffeccc];
const MELB = [0x4a5a14, 0x7a9028, 0xa8bc40, 0xd0dc70, 0xf0f4b0];
const AVOS = [0x0e1a0a, 0x1e3214, 0x2e4a1c, 0x44622a, 0x5e7e38];
const MELNET = [0x8a8448, 0xb8b070, 0xe4dca8, 0xf6f0cc, 0xfffbe8];
const VMEL = [0x0e2a10, 0x1e4a1a, 0x3a7a2a, 0x8ac070, 0xe0f4c8];
const BLOOM = [0x4a3a6a, 0x7a6a9a, 0xa898c8, 0xc8bce0, 0xe8e0f4];
const BLUSH = [0x5a1012, 0x9a2a22, 0xd8503a, 0xf08a62, 0xffc8a8];
const BLUE = [0x142a6a, 0x1e44a0, 0x2e64d0, 0x5a8ae8, 0x9ab8f8];
const RIND = [0x6a3a0a, 0xa86010, 0xd89028, 0xf0b848, 0xffe0a0];
const PAPER = [0x8e8a84, 0xbcb6ac, 0xe0dace, 0xf4f0e6, 0xfffcf4];
const GOLD = [0x6a4a08, 0xb08018, 0xe0b030, 0xf8d868, 0xfff0b0];
const PINK = [0x6a1438, 0xb02a5a, 0xe0507e, 0xf08aa8, 0xffc8d8];
const FOIL = [0x6a6e7c, 0x9aa0ae, 0xc8ccd6, 0xe8eaf0, 0xffffff];
const RISBAG = [0x6a1a10, 0xa82e1a, 0xd8482a, 0xf07a4a, 0xffb888];
const HBOX = [0x5a2a0e, 0x8a4418, 0xc0662a, 0xe08c48, 0xf8b878];
const BOWL = [0x4a5a7a, 0x7a8eaa, 0xaec0d6, 0xd6e2ee, 0xf6fbff];
const RASP = [0x5a0a22, 0x9a1a3a, 0xd83a5a, 0xf87a90, 0xffc0cc];
const SKIN = [0x2e2e3a, 0x50525e, 0x7a7e8a, 0xa8acb8, 0xd8dce4];
const BONE = [0x8a7a68, 0xc0b098, 0xe8dcc8, 0xf8f0e2, 0xfffcf4];
const TRAY = [0x7a7e90, 0xa4aabb, 0xcdd2de, 0xe8ecf2, 0xfbfcff];
const FAT = [0xb89890, 0xe0c4b8, 0xf4dcd0, 0xfcece4, 0xfff8f2];
const OUTC = 0x2a1838;                     // konturen dras mot blålila, aldrig svart

// ---- skuggning ----
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const LX = -0.52, LY = -0.6, LZ = 0.6;    // ljuset uppifrån vänster, lite framifrån
const lit = (nx, ny, nz) => nx * LX + ny * LY + nz * LZ;
const val = (l, lift = 0) => 0.12 + 0.8 * Math.max(0, l) + lift;
// v (0..1) → en ton ur rampen; dither bara i ett smalt band mellan två toner (rena ytor)
function tone(pal, v, x, y, band = 0.8) {
  const n = pal.length - 1, t = clamp(v, 0, 0.999) * n, i = Math.floor(t);
  return pal[Math.min(n, i + (t - i > 0.5 + (bayer(x, y) - 0.5) * band ? 1 : 0))];
}
// tex(...) får ändra en pixel: ett tal = nytt v, [v, pal] = annan ramp, { c } = färdig färg, null = hål
function texOut(r, v, pal) {
  if (r === undefined) return [v, pal, -1];
  if (r === null) return null;
  if (typeof r === 'number') return [r, pal, -1];
  if (Array.isArray(r)) return [r[0], r[1] || pal, -1];
  return [v, pal, r.c];
}
// en skuggad ellips (rund frukt). shape(u, w) formar om den (äpple, ägg, lök), rot vrider den.
function ball(P, cx, cy, rx, ry, pal, o = {}) {
  const { seed = 0, rot = 0, lift = 0, noise = 0.05, shape, tex, shine = 1 } = o;
  const cs = Math.cos(rot), sn = Math.sin(rot), R = Math.max(rx, ry) * 1.5 + 1;
  let best = -9, bx = 0, by = 0;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    let u = (dx * cs + dy * sn) / rx, w = (-dx * sn + dy * cs) / ry;
    if (shape) [u, w] = shape(u, w);
    const d = u * u + w * w;
    if (d > 1) continue;
    const nz = Math.sqrt(1 - d), nx = u * cs - w * sn, ny = u * sn + w * cs, l = lit(nx, ny, nz);
    let v = val(l, lift) + (hash(x, y, seed + 7) - 0.5) * noise;
    if (l < 0 && d > 0.7) v += 0.07;                                  // återljus i nederkanten
    const r = texOut(tex && tex(x, y, u, w, v, l), v, pal);
    if (!r) continue;
    P.px(x, y, r[2] >= 0 ? r[2] : tone(r[1], r[0], x, y));
    if (l > best && r[2] < 0) { best = l; bx = x; by = y; }
  }
  if (shine) { P.px(bx, by, pal[4]); if (shine > 1) P.px(bx + 1, by, pal[3]); }
  return [bx, by];
}
// en form av vilken sort som helst (inside(x, y)) – normalen räknas ur hur långt det är till kanten åt
// varje håll, så att formen blir kuddig med ljus uppe till vänster
function blob(P, inside, pal, o = {}) {
  const { seed = 0, lift = 0, noise = 0.05, tex, round = 0.75, shine = 0 } = o;
  const M = (x, y) => x >= 0 && y >= 0 && x < P.w && y < P.h && inside(x, y);
  let best = -9, bx = -1, by = -1;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    if (!M(x, y)) continue;
    let l = 0, r = 0, u = 0, d = 0;
    while (M(x - l - 1, y)) l++;
    while (M(x + r + 1, y)) r++;
    while (M(x, y - u - 1)) u++;
    while (M(x, y + d + 1)) d++;
    const nx = (l - r) / (l + r + 1), ny = (u - d) / (u + d + 1), nz = Math.sqrt(Math.max(0, 1 - (nx * nx + ny * ny) * round));
    const L = lit(nx, ny, nz);
    const v = val(L, lift) + (hash(x, y, seed + 11) - 0.5) * noise;
    const q = texOut(tex && tex(x, y, nx, ny, v, L), v, pal);
    if (!q) continue;
    P.px(x, y, q[2] >= 0 ? q[2] : tone(q[1], q[0], x, y));
    if (L > best && q[2] < 0) { best = L; bx = x; by = y; }
  }
  if (shine && bx >= 0) P.px(bx, by, pal[4]);
}
// ett rör längs en kurva (banan, morot, aubergine, fiskfilé): path(t) → [x, y], rad(t) → radie
function tube(P, path, rad, pal, o = {}) {
  const { seed = 0, lift = 0, noise = 0.05, tex } = o, N = 48, S = [];
  for (let i = 0; i <= N; i++) { const t = i / N, p = path(t); S.push([p[0], p[1], t]); }
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    let k = 0, bd = 1e9;
    for (let i = 0; i <= N; i++) { const dx = x + 0.5 - S[i][0], dy = y + 0.5 - S[i][1], dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; k = i; } }
    const [sx, sy, t] = S[k], r = rad(t), dx = x + 0.5 - sx, dy = y + 0.5 - sy;
    if (Math.hypot(dx, dy) > r) continue;
    const nx = dx / r, ny = dy / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), L = lit(nx, ny, nz);
    const v = val(L, lift) + (hash(x, y, seed + 13) - 0.5) * noise;
    const q = texOut(tex && tex(x, y, t, nx, ny, v, L), v, pal);
    if (!q) continue;
    P.px(x, y, q[2] >= 0 ? q[2] : tone(q[1], q[0], x, y));
  }
}
// en plan yta (förpackningens framsida): ljusast uppe till vänster
function face(P, x, y, w, h, pal, base = 0.62, gx = 0.3, gy = 0.18) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, tone(pal, base - (w > 1 ? i / (w - 1) : 0) * gx - (h > 1 ? j / (h - 1) : 0) * gy, x + i, y + j));
}
// små detaljer pixel för pixel: rader med tecken, map tecken → färg ('.' och okända tecken hoppas över)
function spr(P, x, y, rows, map) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c !== undefined) P.px(x + i, y + j, c); } });
}
const pts = (P, list, c, a = 1) => { for (const [x, y] of list) P.px(x, y, c, a); };
const ell = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;

// ---- konturen och skuggan ----
const alphaAt = (P, x, y) => (x < 0 || y < 0 || x >= P.w || y >= P.h ? 0 : P.d[(y * P.w + x) * 4 + 3]);
// sel-out: varje konturpixel är en mörk, blålila ton av färgen bredvid; på ljussidan (uppe/vänster) lite ljusare
function outline(P) {
  const { w, d } = P, out = [];
  for (let y = 0; y < P.h; y++) for (let x = 0; x < w; x++) {
    if (alphaAt(P, x, y) > 128) continue;
    let r = 0, g = 0, b = 0, n = 0, lightSide = false;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if (alphaAt(P, x + dx, y + dy) <= 128) continue;
      const i = ((y + dy) * w + x + dx) * 4;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      if (dx > 0 || dy > 0) lightSide = true;
    }
    if (!n) continue;
    const avg = (((r / n) | 0) << 16) | (((g / n) | 0) << 8) | ((b / n) | 0);
    out.push([x, y, mix(mul(avg, lightSide ? 0.5 : 0.34), OUTC, 0.4)]);
  }
  for (const [x, y, c] of out) P.px(x, y, c);
}
// slagskuggan: en genomskinlig lila-svart rad under föremålet, förskjuten åt höger (ljuset från vänster)
function contact(P) {
  const add = [];
  for (let x = 1; x < P.w; x++) {
    let b = -1;
    for (let y = P.h - 1; y >= 0; y--) if (alphaAt(P, x - 1, y) > 128) { b = y; break; }
    if (b < P.h - 4 || b >= P.h - 1 || alphaAt(P, x, b + 1)) continue;
    add.push([x, b + 1]);
  }
  for (const [x, y] of add) P.px(x, y, 0x1a0c26, 0.3);
}
// en del för sig: ritas på en egen duk, får sin egen kontur och läggs sedan ovanpå
// (bananerna i klasen, äggen, bitarna i högen på brädan) – så skiljs delarna åt av en mörk linje
function piece(P, draw, ol = true) {
  const T = new Pix(P.w, P.h);
  draw(T);
  if (ol) outline(T);
  const s = T.d;
  for (let i = 0; i < s.length; i += 4) if (s[i + 3]) P.px((i >> 2) % T.w, Math.floor((i >> 2) / T.w), (s[i] << 16) | (s[i + 1] << 8) | s[i + 2], s[i + 3] / 255);
}

// ---- återkommande delar ----
const leaf = (P, x, y) => spr(P, x, y, ['.ab', 'cd.'], { a: LEAF[3], b: LEAF[4], c: LEAF[2], d: LEAF[3] });
function apple(P, pal) {
  ball(P, 6, 6.7, 4.6, 4.1, pal, { seed: 3, shape: (u, w) => [u * (1 + 0.16 * Math.max(0, w)), w], shine: 2 });
  P.px(6, 3, pal[0]); P.px(5, 3, pal[1]); P.px(6, 4, pal[1]);      // gropen där skaftet sitter
  P.px(6, 2, STEM[1]); P.px(6, 1, STEM[2]); P.px(7, 1, STEM[1]);
  leaf(P, 7, 0);
}
// lök: rund med spets, skallinjer (meridianer), rottrådar
function onion(P, pal, roots) {
  ball(P, 6, 6.6, 4.5, 3.9, pal, {
    seed: 5, shine: 2,
    shape: (u, w) => [u / (1 + Math.min(0, w) * 0.42), w],
    tex: (x, y, u, w, v) => { const m = Math.abs(u) / Math.sqrt(Math.max(0.05, 1 - w * w)); return Math.abs(m - 0.52) < 0.12 || m < 0.08 ? v - 0.16 : v; },
  });
  P.px(6, 2, pal[1]); P.px(6, 1, pal[2]); P.px(7, 0, pal[3]);
  pts(P, [[5, 10], [7, 10]], roots);
}
// konservburk (cylinder) med etikett: label(x, y, v) ger etikettens färg eller undefined (plåt)
function can(P, label) {
  const cx = 6, rx = 3.5, top = 3, bot = 10;
  for (let y = top; y <= bot; y++) for (let x = 2; x <= 9; x++) {
    const nx = (x + 0.5 - cx) / rx;
    if (Math.abs(nx) > 1 || (y === bot && Math.abs(nx) > 0.75)) continue;
    const nz = Math.sqrt(1 - nx * nx), v = val(lit(nx, 0, nz)) + 0.05;
    const lab = label(x, y, v);
    P.px(x, y, lab !== undefined ? lab : tone(MET, y === top || y === bot - 1 ? v - 0.12 : v, x, y));
  }
}
// burkens ovansida: en plåtkant runt, inner(x, y, u, w) ritar det som syns innanför
function canTop(P, inner, ry = 1.5) {
  for (let y = 0; y <= 4; y++) for (let x = 2; x <= 9; x++) {
    const u = (x + 0.5 - 6) / 3.5, w = (y + 0.5 - 2.5) / ry, d = u * u + w * w;
    if (d > 1) continue;
    P.px(x, y, d > 0.5 ? tone(MET, 0.78 - u * 0.25 - w * 0.25, x, y) : inner(x, y, u, w));
  }
}
// en låda snett framifrån: framsida (x, y, w, h), sida (sw pixlar) och ovansida (sw rader)
function carton(P, x, y, w, h, sw, front, side, top) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, front(x + i, y + j, i / Math.max(1, w - 1), j / Math.max(1, h - 1)));
  for (let k = 0; k < sw; k++) {
    for (let j = 0; j < h; j++) P.px(x + w + k, y + j - k, side(x + w + k, y + j - k, j / Math.max(1, h - 1)));
    if (top) for (let i = 0; i < w; i++) P.px(x + i + k + 1, y - k - 1, top(x + i + k + 1, y - k - 1, i / Math.max(1, w - 1)));
  }
}

const ART = {
  applR: (P) => apple(P, PAL.applR),
  applG: (P) => apple(P, PAL.applG),
  apels: (P) => {
    ball(P, 6, 6.6, 4.6, 4.5, PAL.apels, { seed: 2, shine: 2, tex: (x, y, u, w, v, l) => (hash(x, y, 31) > 0.8 && l < 0.85 ? v - 0.1 : v) });
    P.px(6, 2, LEAF[1]); P.px(5, 2, LEAF[2]);
    spr(P, 7, 1, ['ab', 'c.'], { a: LEAF[3], b: LEAF[4], c: LEAF[2] });
  },
  banan: (P) => {
    // en böjd banan: ljus ovansida, en kant längs ryggen, brun spets och grön-brun stjälk
    tube(P, (t) => [1.7 + 7.8 * t, 3.4 + 4.6 * Math.sin(Math.PI * t * 0.94)], (t) => 0.55 + 1.75 * Math.pow(Math.sin(Math.PI * t), 0.55), PAL.banan, {
      seed: 5, lift: 0.1,
      tex: (x, y, t, nx, ny, v) => (ny > 0.3 && ny < 0.62 && t > 0.12 && t < 0.88 ? v - 0.16 : v),
    });
    pts(P, [[1, 3], [1, 4]], 0x3a2a10);
    pts(P, [[9, 3], [10, 2]], 0x7a6420); P.px(10, 1, 0x5a4a18);
  },
  citron: (P) => {
    ball(P, 6, 6.3, 4.4, 3.3, PAL.citron, { rot: -0.4, seed: 6, shine: 2, tex: (x, y, u, w, v, l) => (hash(x, y, 9) > 0.82 && l < 0.85 ? v - 0.08 : v) });
    P.px(1, 8, PAL.citron[1]); P.px(10, 3, PAL.citron[2]); P.px(10, 2, PAL.citron[1]);
  },
  lime: (P) => {
    // en halv lime med snittet framåt: grönt skal (syns också som en kant bakom), vit kant, klyftor med vita ekrar
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const dx = x + 0.5 - 5.6, dy = y + 0.5 - 5.8, d = Math.hypot(dx / 4.6, dy / 4.5);
      if (d > 1) { if (ell(x, y, 6.4, 6.6, 4.6, 4.5) <= 1) P.px(x, y, tone(PAL.lime, 0.22 - (x - 6) * 0.02, x, y)); continue; }
      const spoke = [0, Math.PI / 3, Math.PI * 2 / 3].some((a) => Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) < 0.5);
      let c;
      if (d > 0.84) c = tone(PAL.lime, 0.42 - dx * 0.05 - dy * 0.05, x, y);
      else if (d > 0.7 || d < 0.15 || (spoke && d > 0.15)) c = 0xf2fae0;
      else c = tone(PAL.lime, 0.66 - dx * 0.04 - dy * 0.04, x, y);
      P.px(x, y, c);
    }
    P.px(3, 4, PAL.lime[4]);
  },
  druva: (P) => {
    const G = [[3.4, 4.2], [6.1, 3.9], [8.7, 4.3], [2.4, 6.6], [5, 6.5], [7.6, 6.6], [3.8, 8.8], [6.4, 8.9], [5.1, 10.6]];
    G.forEach(([x, y], i) => ball(P, x, y, 1.65, 1.65, PAL.druva, { seed: i * 5, noise: 0.02 }));
    P.px(6, 2, STEM[1]); P.px(6, 1, STEM[2]);
    spr(P, 7, 0, ['ab', 'c.'], { a: LEAF[3], b: LEAF[4], c: LEAF[2] });
  },
  paron: (P) => {
    const inn = (x, y) => ell(x, y, 6, 7.7, 3.9, 3.2) < 1 || ell(x, y, 6.4, 4.2, 2.2, 2.3) < 1 || (y >= 4 && y <= 6 && Math.abs(x + 0.5 - 6.2) < 2.4 + (y - 4) * 0.5);
    blob(P, inn, PAL.paron, { seed: 8, shine: 1, tex: (x, y, nx, ny, v) => (hash(x, y, 4) > 0.86 ? v - 0.12 : v) });
    P.px(4, 5, PAL.paron[4]);
    P.px(7, 1, STEM[1]); P.px(7, 0, STEM[2]);
    spr(P, 8, 0, ['ab', 'c.'], { a: LEAF[3], b: LEAF[4], c: LEAF[2] });
  },
  kiwi: (P) => {
    // en hel, ludden kiwi bakom och en halv framför: grönt kött, svarta kärnor, ljus mitt
    piece(P, (T) => ball(T, 7.8, 5.0, 3.2, 3.0, KIWIS, { shine: 0, noise: 0.08, seed: 3, lift: 0.08 }));
    piece(P, (T) => {
      for (let y = 2; y < 12; y++) for (let x = 0; x < 10; x++) {
        const dx = x + 0.5 - 4.6, dy = y + 0.5 - 7.2, d = Math.hypot(dx / 3.7, dy / 3.5);
        if (d > 1) continue;
        let c;
        if (d > 0.84) c = KIWIS[2];
        else if (d < 0.24) c = 0xf4f0c8;
        else if (Math.abs(d - 0.46) < 0.1 && (x + y) % 2) c = 0x2a1a10;
        else c = tone(PAL.kiwi, 0.86 - (dx + dy) * 0.05 - d * 0.2, x, y);
        T.px(x, y, c);
      }
    });
  },
  avokado: (P) => {
    const inn = (x, y) => ell(x, y, 6, 7.4, 4.3, 3.5) < 1 || ell(x, y, 6, 3.9, 2.8, 2.8) < 1;
    blob(P, inn, AVOS, { seed: 2 });
    // snittytan: gul-grönt kött inuti skalet, den bruna kärnan i den nedre delen
    const in2 = (x, y) => ell(x, y, 6, 7.4, 3.3, 2.6) < 1 || ell(x, y, 6, 4.2, 1.9, 2) < 1;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      if (!in2(x, y)) continue;
      const e = !in2(x - 1, y) || !in2(x + 1, y) || !in2(x, y - 1) || !in2(x, y + 1);
      P.px(x, y, e ? PAL.avokado[2] : tone(PAL.avokado, 0.92 - (y - 3) * 0.03, x, y));
    }
    ball(P, 6, 7.6, 1.9, 1.9, STEM, { seed: 1, lift: 0.14 });
  },
  tomat: (P) => {
    ball(P, 6, 6.9, 4.8, 4.0, PAL.tomat, { seed: 3, shine: 2, tex: (x, y, u, w, v) => (w < -0.2 && Math.abs(Math.abs(u) - 0.42) < 0.1 ? v - 0.12 : v) });
    spr(P, 4, 2, ['..a..', 'bcdcb', '.e.e.'], { a: LEAF[3], b: LEAF[2], c: LEAF[3], d: LEAF[1], e: LEAF[1] });
  },
  paprika: (P) => {
    const inn = (x, y) => {
      const u = (x + 0.5 - 6) / 4.4, w = (y + 0.5 - 6.9) / 3.9;
      return Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(w), 2.6) <= 1 && !(y === 10 && (x === 4 || x === 7));
    };
    blob(P, inn, PAL.paprika, { seed: 4, round: 0.6, tex: (x, y, nx, ny, v) => ((x === 4 || x === 7) && y > 4 ? v - 0.18 : v) });
    pts(P, [[3, 5], [3, 6]], PAL.paprika[4]); P.px(6, 5, PAL.paprika[3]);
    spr(P, 4, 1, ['...ab', '..cd.', '.eccf'], { a: LEAF[3], b: LEAF[2], c: LEAF[2], d: LEAF[3], e: LEAF[1], f: LEAF[1] });
  },
  melon: (P) => {
    // en halv nätmelon med snittet uppåt: grönt nät på skalet, orange kött, kärnorna i mitten
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const top = ell(x, y, 6, 5.2, 5.3, 2.7), dome = ell(x, y, 6, 5.4, 5.3, 5.2);
      if (top <= 1) {
        let c;
        if (top > 0.78) c = 0xd8e8a0;
        else if (top < 0.3) c = (x + y) % 2 ? 0xb87838 : 0xf4d8a0;
        else c = tone(MELK, 0.86 - (x - 6) * 0.04 - (y - 5) * 0.06 - top * 0.25, x, y);
        P.px(x, y, c);
      } else if (dome <= 1 && y > 5) {
        const u = (x + 0.5 - 6) / 5.3, nz = Math.sqrt(Math.max(0, 1 - dome)), v = val(lit(u, 0.4, nz)) + 0.05;
        P.px(x, y, (x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? tone(MELNET, v - 0.1, x, y) : tone(MELB, v, x, y));
      }
    }
  },
  vmelon: (P) => {
    // en halvmåneformad skiva: rött fruktkött, svarta kärnor, vit och grön kant
    for (let y = 2; y < 12; y++) for (let x = 0; x < 12; x++) {
      const dx = x + 0.5 - 6, dy = y + 0.5 - 3.2, d = Math.hypot(dx / 5.3, dy / 6.4);
      if (dy < 0 || d > 1) continue;
      let c;
      if (d > 0.88) c = tone(VMEL, 0.3 - dx * 0.03, x, y);
      else if (d > 0.76) c = tone(VMEL, 0.82 - dx * 0.03, x, y);
      else c = tone(PAL.vmelon, 0.78 - dy * 0.05 - dx * 0.03, x, y);
      P.px(x, y, c);
    }
    for (const [x, y] of [[3, 4], [6, 5], [9, 4], [5, 7], [7, 7]]) P.px(x, y, 0x2a1418);
    P.hl(1, 3, 10, PAL.vmelon[3]);
  },
  ananas: (P) => {
    ball(P, 6, 7.7, 3.6, 3.4, PAL.ananas, {
      seed: 4, shine: 0,
      tex: (x, y, u, w, v) => { const a = (x + y) % 3, b = (x - y + 30) % 3; return a === 0 || b === 0 ? v - 0.2 : a === 1 && b === 1 ? v + 0.14 : v; },
    });
    spr(P, 3, 0, ['...a...', '.b.ac.d', '..bec..', '.bbeec.', '..f.f..'], { a: LEAF[4], b: LEAF[3], c: LEAF[2], d: LEAF[1], e: LEAF[2], f: LEAF[1] });
  },
  potatis: (P) => {
    ball(P, 6, 6.8, 4.9, 3.6, PAL.potatis, {
      seed: 4, rot: 0.18, shine: 1, noise: 0.1,
      shape: (u, w) => { const a = Math.atan2(w, u), k = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 5) * 0.04; return [u * k, w * k]; },
      tex: (x, y, u, w, v) => (hash(x, y, 77) > 0.9 ? v - 0.14 : v),
    });
    for (const [x, y] of [[4, 6], [8, 5], [7, 8]]) { P.px(x, y, PAL.potatis[1]); P.px(x + 1, y + 1, PAL.potatis[3]); }
  },
  lok: (P) => onion(P, PAL.lok, 0xd8c8a0),
  rodlok: (P) => onion(P, PAL.rodlok, 0xe0c8d0),
  morot: (P) => {
    tube(P, (t) => [2 + 5.8 * t, 10 - 6.4 * t], (t) => 0.5 + 1.75 * Math.pow(t, 0.7), PAL.morot, {
      seed: 5,
      tex: (x, y, t, nx, ny, v) => (((x * 3 + y * 2) % 5 === 0) && nx > -0.4 && t > 0.15 ? v - 0.18 : v),
    });
    spr(P, 6, 0, ['a.b..', '.cbd.', '..cd.'], { a: LEAF[3], b: LEAF[3], c: LEAF[2], d: LEAF[1] });
    spr(P, 9, 1, ['ab', 'c.'], { a: LEAF[3], b: LEAF[4], c: LEAF[2] });
  },
  plommon: (P) => {
    ball(P, 6, 6.9, 4.2, 4.1, PAL.plommon, {
      seed: 5, shine: 2, rot: 0.15,
      tex: (x, y, u, w, v) => (Math.abs(u - 0.3 * Math.sqrt(Math.max(0, 1 - w * w))) < 0.1 && w < 0.5 ? v - 0.2 : (w < -0.2 && bayer(x, y) < 0.3 ? [v + 0.12, BLOOM] : v)),
    });
    P.px(6, 2, STEM[1]); P.px(7, 1, STEM[2]);
  },
  persika: (P) => {
    ball(P, 6, 6.9, 4.7, 4.3, PAL.persika, {
      seed: 6, shine: 2,
      tex: (x, y, u, w, v) => { if (Math.abs(u + 0.12 + w * 0.1) < 0.08 && w < 0.4) return v - 0.18; return u + w * 0.3 + (hash(x, y, 2) - 0.5) * 0.4 > 0.05 ? [v, BLUSH] : v; },
    });
    P.px(6, 2, STEM[1]);
    spr(P, 7, 1, ['abb', 'cd.'], { a: LEAF[2], b: LEAF[3], c: LEAF[1], d: LEAF[2] });
  },
  granat: (P) => {
    ball(P, 6, 7.1, 4.7, 4.2, PAL.granat, { seed: 8, shine: 2, tex: (x, y, u, w, v, l) => (hash(x, y, 6) > 0.84 && l < 0.85 ? v + 0.08 : v) });
    spr(P, 4, 1, ['a.b.c', '.ddd.', '.ede.'], { a: PAL.granat[2], b: PAL.granat[3], c: PAL.granat[1], d: PAL.granat[1], e: PAL.granat[0] });
    P.px(5, 2, PAL.granat[2]);
  },
  champ: (P) => {
    // två champinjoner: hatt (kupol), mörk skiva under hatten, fot
    const one = (T, cx, cy, r, s) => {
      face(T, Math.round(cx - 1), Math.round(cy + 1), r > 3 ? 3 : 2, Math.round(r * 1.1) + 1, CREAM, 0.72, 0.45, 0.2);
      for (let y = Math.floor(cy - r); y <= cy + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const u = (x + 0.5 - cx) / r, w = (y + 0.5 - cy) / (r * 0.78);
        if (u * u + w * w > 1 || w > 0.35) continue;
        const nz = Math.sqrt(Math.max(0, 1 - u * u - w * w));
        T.px(x, y, w > 0.08 ? 0x8a7258 : tone(PAL.champ, val(lit(u, w, nz)) + (hash(x, y, s) - 0.5) * 0.06, x, y));
      }
    };
    piece(P, (T) => one(T, 8.2, 5, 2.4, 2));
    piece(P, (T) => { one(T, 4.6, 6, 3.6, 1); T.px(3, 4, PAL.champ[4]); });
  },
  aubergine: (P) => {
    tube(P, (t) => [2.6 + 5.4 * t, 8.6 - 4.6 * t], (t) => 2.4 - 1.0 * t, PAL.aubergine, { seed: 3, tex: (x, y, t, nx, ny, v, L) => (L > 0.86 ? { c: PAL.aubergine[4] } : v) });
    spr(P, 6, 1, ['...ab', '.cdd.', 'c.ed.', '..c..'], { a: STEM[2], b: STEM[3], c: LEAF[2], d: LEAF[3], e: LEAF[1] });
  },
  agg: (P) => {
    // två ägg: ett brunt bakom och ett gräddvitt framför, var för sig med egen kontur
    const egg = (T, cx, cy, pal, s) => ball(T, cx, cy, 2.7, 3.5, pal, { seed: s, shine: 2, lift: 0.06, shape: (u, w) => [u * (1 - Math.min(0, w) * 0.22), w] });
    piece(P, (T) => egg(T, 7.7, 5.3, PAL.agg, 2));
    piece(P, (T) => egg(T, 4.3, 7.1, EGGW, 1));
  },
  mjolk: (P) => {
    // ett mjölkpaket med gaveltak: vit framsida med ett blått band, sidan i skugga
    carton(P, 2, 4, 6, 7, 2,
      (x, y, i, j) => (y >= 7 && y <= 9 ? tone(BLUE, 0.72 - i * 0.3 - (y - 7) * 0.1, x, y) : tone(WHITE, 0.84 - i * 0.25 - j * 0.12, x, y)),
      (x, y, j) => (y >= 7 - (x - 8) && y <= 9 - (x - 8) ? tone(BLUE, 0.22, x, y) : tone(WHITE, 0.36 - j * 0.1, x, y)));
    spr(P, 2, 1, ['..aaaa..', '.bbbbbbc', 'bbbbbbcc'], { a: WHITE[3], b: WHITE[4], c: WHITE[1] });   // taket och kammen
    P.hl(2, 3, 6, WHITE[3]);
    pts(P, [[3, 6], [4, 5]], 0xffffff);                       // glans
    pts(P, [[3, 8], [4, 8]], BLUE[4]);                         // en vit droppe i bandet
  },
  ost: (P) => {
    // en ostbit: ovansidan, den skurna framsidan med hål och kanten (skorpan) till höger
    for (let x = 1; x <= 10; x++) {
      const top = Math.round(7.2 - (x - 1) * 0.48);
      for (let y = top; y <= 10; y++) {
        let c;
        if (x >= 9) c = tone(RIND, y <= top + 1 ? 0.7 : 0.4 - (x - 9) * 0.2, x, y);
        else if (y <= top + 1) c = tone(PAL.ost, 0.92 - x * 0.02, x, y);
        else c = tone(PAL.ost, 0.62 - x * 0.025 - (y - top) * 0.02, x, y);
        P.px(x, y, c);
      }
    }
    for (const [x, y, w] of [[3, 8, 2], [6, 6, 1], [5, 9, 1], [7, 9, 1]]) { P.hl(x, y, w, PAL.ost[0]); P.px(x + w - 1, y + 1, PAL.ost[3]); }
    P.px(5, 4, PAL.ost[1]);
  },
  smor: (P) => {
    // ett smörpaket snett framifrån: papperet om vänstra delen, smöret syns till höger
    const paper = (x, y) => x <= 5 + Math.max(0, 5 - y);
    carton(P, 1, 5, 8, 4, 2,
      (x, y, i, j) => (paper(x, y) ? (y === 7 ? tone(GOLD, 0.62 - i * 0.2, x, y) : tone(PAPER, 0.72 - i * 0.3 - j * 0.1, x, y)) : tone(PAL.smor, 0.6 - i * 0.2 - j * 0.12, x, y)),
      (x, y, j) => tone(PAL.smor, 0.3 - j * 0.12, x, y),
      (x, y, i) => (paper(x, y) ? tone(PAPER, 0.95 - i * 0.2, x, y) : tone(PAL.smor, 0.92 - i * 0.15, x, y)));
    pts(P, [[6, 5], [7, 4], [8, 3]], PAPER[1]);               // papperskanten
    pts(P, [[2, 4], [3, 3]], 0xffffff);
  },
  yoghurt: (P) => {
    // en yoghurtbägare: folielock på en vit kant, vit bägare som smalnar nedåt, rosa etikett med ett jordgubbsmärke
    const rows = [[2, 9], [2, 9], [2, 9], [3, 8], [3, 8], [3, 8], [4, 7]];
    rows.forEach(([x0, x1], j) => {
      const y = 4 + j;
      for (let x = x0; x <= x1; x++) {
        const u = (x + 0.5 - 6) / ((x1 - x0 + 1) / 2), v = val(lit(u, 0, Math.sqrt(Math.max(0, 1 - u * u)))) + 0.1;
        P.px(x, y, y >= 5 && y <= 7 ? tone(PINK, v, x, y) : tone(WHITE, v + 0.08, x, y));
      }
    });
    spr(P, 1, 1, ['..aaaaaa..', '.abbbbbbc.', 'dddddddeef'], { a: FOIL[3], b: FOIL[4], c: FOIL[2], d: WHITE[4], e: WHITE[3], f: WHITE[1] });
    P.px(3, 2, 0xffffff);
    spr(P, 5, 5, ['.a', 'bb', 'bc'], { a: LEAF[4], b: 0xfff2f6, c: PINK[3] });
  },
  brod: (P) => {
    // en limpa: rundad ovansida med tre snitt, mörkare sida
    const inn = (x, y) => (ell(x, y, 6, 6.2, 5.2, 3.6) < 1 && y <= 7) || (y >= 6 && y <= 9 && x >= 1 && x <= 10 && !((x === 1 || x === 10) && y === 9));
    blob(P, inn, PAL.brod, { seed: 3, noise: 0.1, round: 0.65, tex: (x, y, nx, ny, v) => (y >= 8 ? v - 0.18 : v) });
    for (const x of [3, 6, 9]) { P.px(x - 1, 5, PAL.brod[4]); P.px(x, 4, PAL.brod[4]); P.px(x - 1, 6, PAL.brod[1]); P.px(x, 5, PAL.brod[1]); P.px(x + 1, 4, PAL.brod[1]); }
    pts(P, [[2, 4], [4, 3]], PAL.brod[3]);
  },
  tortilla: (P) => {
    // två tortillabröd: det undre syns som en kant, det övre platt och runt med bruna stekfläckar
    const disc = (T, cx, cy, s, spots) => {
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
        const f = ell(x, y, cx, cy, 5.2, 2.6), e = ell(x, y - 1, cx, cy, 5.2, 2.6);
        if (f <= 1) {
          const v = 0.86 - (x + 0.5 - cx) * 0.05 - (y + 0.5 - cy) * 0.07 - f * 0.1;
          T.px(x, y, spots && hash(x >> 1, y, s) > 0.8 && f < 0.75 ? (hash(x, y, s + 1) > 0.5 ? PAL.tortilla[0] : 0xb88a48) : tone(PAL.tortilla, v, x, y));
        } else if (e <= 1) T.px(x, y, tone(PAL.tortilla, 0.32 - (x - cx) * 0.03, x, y));
      }
    };
    piece(P, (T) => disc(T, 6.4, 7.6, 1, false));
    piece(P, (T) => disc(T, 5.6, 5.8, 3, true));
  },
  pasta: (P) => {
    // ett knippe spaghetti på snedden: fem strån i olika längd (raka ränder), ett blått pappersband om mitten
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const k = 10 - y, s = x - 1 - (k >> 1);                 // steg k längs knippet, strå s (0..4)
      if (s < 0 || s > 4) continue;
      const k0 = [1, 0, 0, 1, 2][s], k1 = [9, 10, 9, 10, 8][s];
      if (k < k0 || k > k1) continue;
      if (k >= 4 && k <= 5) { P.px(x, y, s === 0 ? BLUE[4] : tone(BLUE, 0.74 - s * 0.1, x, y)); continue; }
      P.px(x, y, s === 0 ? PAL.pasta[4] : s === 4 ? PAL.pasta[1] : s & 1 ? PAL.pasta[2] : PAL.pasta[3]);
    }
    P.px(3, 6, 0xffffff);
  },
  ris: (P) => {
    // en påse ris: svetsad tandad överkant, röd påse, ett fönster där de vita kornen syns
    for (let y = 1; y <= 10; y++) for (let x = 2; x <= 9; x++) {
      if (y === 10 && (x === 2 || x === 9)) continue;
      let c;
      if (y === 1) c = x & 1 ? RISBAG[3] : RISBAG[2];
      else if (y === 2) c = RISBAG[1];
      else c = tone(RISBAG, 0.74 - (x - 2) * 0.05 - (y - 3) * 0.035 + (x === 3 ? 0.12 : 0), x, y);
      P.px(x, y, c);
    }
    for (let y = 4; y <= 8; y++) for (let x = 4; x <= 7; x++) {
      if ((y === 4 || y === 8) && (x === 4 || x === 7)) continue;
      P.px(x, y, (x * 2 + y * 3) % 5 === 0 ? 0xc8c0b0 : (x + y) % 3 === 0 ? 0xece6d8 : 0xfffbf2);
    }
    P.px(4, 5, 0xffffff);
    P.hl(3, 9, 6, RISBAG[4]);
  },
  mjol: (P) => {
    // en papperspåse mjöl: vikt överkant, ett vetax och ett blått band
    face(P, 2, 3, 7, 8, PAPER, 0.84, 0.3, 0.15);
    face(P, 9, 3, 1, 8, PAPER, 0.38, 0, 0.12);
    spr(P, 2, 1, ['.aaaaaa', 'bbbbbbbc'], { a: PAPER[4], b: PAPER[2], c: PAPER[1] });
    P.hl(2, 3, 7, PAPER[1]);
    spr(P, 4, 4, ['.a.', 'aba', '.a.', 'aba', '.c.', '.c.'], { a: GOLD[2], b: GOLD[3], c: LEAF[2] });
    P.hl(2, 10, 7, BLUE[2]); P.px(9, 10, BLUE[1]);
    pts(P, [[4, 0], [7, 0]], 0xffffff, 0.6);
  },
  havre: (P) => {
    // ett paket havregryn: orange kartong snett framifrån, en ljus etikett med flingor
    carton(P, 2, 4, 6, 7, 2,
      (x, y, i, j) => tone(HBOX, 0.74 - i * 0.25 - j * 0.15, x, y),
      (x, y, j) => tone(HBOX, 0.3 - j * 0.1, x, y),
      (x, y, i) => tone(HBOX, 0.94 - i * 0.12, x, y));
    for (let y = 5; y <= 9; y++) for (let x = 3; x <= 6; x++) if (!((y === 5 || y === 9) && (x === 3 || x === 6))) P.px(x, y, CREAM[3]);
    for (const [x, y] of [[3, 6], [5, 6], [4, 7], [3, 8], [5, 8]]) { P.px(x, y, PAL.havre[2]); P.px(x + 1, y, PAL.havre[1]); }
  },
  krossade: (P) => {
    can(P, (x, y, v) => (y >= 4 && y <= 8 ? (y === 4 || y === 8 ? tone(PAL.krossade, v - 0.1, x, y) : tone(CREAM, v + 0.05, x, y)) : undefined));
    canTop(P, (x, y, u) => tone(MET, 0.62 - u * 0.2, x, y), 1.4);
    pts(P, [[5, 2], [6, 2]], MET[1]); P.px(7, 2, MET[0]);      // ringen att dra i
    spr(P, 4, 5, ['.ab.', 'cddc', '.cc.'], { a: LEAF[3], b: LEAF[2], c: PAL.krossade[1], d: PAL.krossade[2] });
    P.px(4, 6, PAL.krossade[3]);
  },
  bonor: (P) => {
    // en öppen burk: bönorna syns i öppningen, grön etikett med en böna
    can(P, (x, y, v) => (y >= 4 && y <= 8 ? (y === 4 || y === 8 ? tone(LEAF, v - 0.05, x, y) : tone(CREAM, v + 0.05, x, y)) : undefined));
    canTop(P, (x, y, u, w) => { const b = (x + (y & 1) * 2) % 3; return b === 0 ? PAL.bonor[1] : b === 1 ? PAL.bonor[3] : PAL.bonor[2]; }, 1.9);
    pts(P, [[4, 2], [7, 3]], PAL.bonor[4]);
    spr(P, 4, 6, ['abb.', '.cca'], { a: PAL.bonor[3], b: PAL.bonor[2], c: PAL.bonor[1] });
  },
  fisk: (P) => {
    // en laxfilé: orangerosa med vita fettränder, silvrig skinnkant under
    tube(P, (t) => [1.8 + 8 * t, 7.8 - 3.6 * t], (t) => 2.5 - 1.6 * t * t, PAL.fisk, {
      seed: 2,
      tex: (x, y, t, nx, ny, v) => (ny > 0.62 ? [v * 0.7, SKIN] : (t * 7.5) % 1 < 0.22 && t < 0.9 ? v + 0.26 : v),
    });
  },
  bar: (P) => {
    // en skål med frysta blåbär och hallon, lite frost
    for (let y = 6; y <= 10; y++) for (let x = 1; x <= 10; x++) { const u = (x + 0.5 - 6) / 5, w = (y + 0.5 - 6.2) / 4.4; if (u * u + w * w > 1 || w < 0) continue; P.px(x, y, tone(BOWL, 0.75 - u * 0.25 - w * 0.3, x, y)); }
    const B = [[3.2, 5.6], [5.4, 4.6], [7.8, 5.2], [4.4, 6.6], [6.6, 6.4], [8.8, 6.8], [2.6, 7.2]];
    B.forEach(([x, y], i) => ball(P, x, y, 1.5, 1.5, PAL.bar, { seed: i, noise: 0.02 }));
    ball(P, 6.4, 3.6, 1.6, 1.5, RASP, { seed: 9, tex: (x, y, u, w, v) => ((x + y) % 2 ? v + 0.1 : v - 0.05) });
    pts(P, [[4, 4], [8, 3], [2, 6], [9, 5]], 0xf0f8ff);
    P.hl(2, 7, 8, BOWL[4]); P.hl(1, 7, 1, BOWL[3]);
  },
  kyckling: (P) => {
    // en rå kycklingklubba: ljusrosa kött och benet med knopp
    piece(P, (T) => {
      tube(T, (t) => [6.4 + 2.6 * t, 6.6 + 2.6 * t], () => 0.9, BONE, { lift: 0.08 });
      ball(T, 8.8, 9.9, 1.1, 1.1, BONE, { shine: 0 }); ball(T, 9.9, 8.8, 1.1, 1.1, BONE, { shine: 0 });
    });
    piece(P, (T) => ball(T, 5, 5.2, 4, 3.1, PAL.kyckling, { rot: 0.65, seed: 3, shine: 2, tex: (x, y, u, w, v) => (hash(x, y, 8) > 0.86 ? v + 0.08 : v) }));
  },
  kottfars: (P) => {
    // ett vitt tråg med köttfärs och plastfilm
    for (let y = 6; y <= 10; y++) for (let x = 1; x <= 10; x++) {
      if (y === 10 && (x === 1 || x === 10)) continue;
      P.px(x, y, y === 6 ? TRAY[4] : tone(TRAY, x >= 9 ? 0.3 : 0.62 - (y - 7) * 0.08, x, y));
    }
    const inn = (x, y) => ell(x, y, 6, 6.4, 4.5, 3.4) < 1 && y <= 7;
    blob(P, inn, PAL.kottfars, { seed: 4, noise: 0.1, round: 0.7, tex: (x, y, nx, ny, v) => { const h = hash(x >> 0, y, 5); return h > 0.8 ? v + 0.25 : h < 0.25 ? v - 0.18 : v; } });
    pts(P, [[3, 4], [4, 3]], 0xffffff, 0.7); P.px(7, 3, 0xffffff, 0.5);
  },
  bacon: (P) => {
    // två vågiga baconskivor: kött, fettrand, kött
    const strip = (T, y0, ph) => {
      for (let x = 1; x <= 10; x++) {
        const y = y0 + Math.round(Math.sin(x * 0.8 + ph) * 0.9);
        T.px(x, y, tone(PAL.bacon, 0.8 - x * 0.02, x, y));
        T.px(x, y + 1, FAT[3]);
        T.px(x, y + 2, tone(PAL.bacon, 0.45 - x * 0.01, x, y + 2));
      }
    };
    piece(P, (T) => strip(T, 2, 0));
    piece(P, (T) => strip(T, 6, 2));
  },
};

const CACHE = new Map();
export function ravaraIcon(id) {
  let cv = CACHE.get(id);
  if (cv) return cv;
  const P = new Pix(IW, IW);
  (ART[id] || ((Q) => ball(Q, 6, 6.5, 4.5, 4.5, ravaraPal(id))))(P);
  outline(P);
  contact(P);
  cv = P.flush();
  CACHE.set(id, cv);
  return cv;
}

// ---- hackat: 12 × 8, en liten hög bitar (skärbrädan i 2×, handen i 1×) ----
// Bitarna är små ritade figurer (tecken → färg) som läggs i en hög, var och en med egen kontur.
const flipV = (rows) => rows.slice().reverse();
const SH = {
  klyfta: ['.sss.', 'sfffs', 'fflff'],                     // äppel-/päronklyfta: skal i bågen, kött under
  tomat: ['.sss.', 'sfcfs', 'fcfcf'],                      // tomatklyfta med kärnor
  citrus: ['.sss.', 'swwws', 'fwfwf'],                     // apelsinklyfta: skal, vit kant, klyftor
  slant: ['.rrr.', 'rfcfr', '.rrr.', '.sss.'],             // en skiva (morot, banan, citron) med kant under
  kiwi: ['.gggg.', 'gsccsg', '.gggg.', '.bbbb.'],         // kiwiskiva: svarta kärnor vid den ljusa mitten, brunt skal under
  hjul: ['.rrr.', 'rfcfr', '.rrr.'],                       // citrusskiva / bananslant utan kant
  ring: ['.aaaaa.', 'b.....b', 'b.....b', '.ccccc.'],     // lökring
  strimla: ['ssss.', '.ffff'],                             // paprikastrimla
  tarning: ['ttt', 'ffs', 'ffs'],                          // tärning: ovansida, framsida, mörk sida
  champ: ['.bbb.', 'bcccb', '.cdc.', '..c..'],             // champinjonskiva
  bona: ['.ab', 'acb', 'bc.'],
  bacon: ['aaaa', 'ffff', 'bbbb'],
  skiva: ['.cccc.', 'cffffc', 'cfhflc', 'cffffc', '.cccc.'],   // brödskiva: skorpa runt, ljus inkråm med hål
};
const LAY = [[6, 1], [1, 1], [8, 4], [3, 4]];              // fyra bitar: bakre raden först
const LAY3 = [[7, 2], [1, 2], [4, 4]];
const LAYT = [[5, 1], [1, 2], [8, 3], [3, 4], [6, 4]];      // fem tärningar
function bits(P, shape, map, lay = LAY, alt) {
  lay.forEach(([x, y], i) => piece(P, (T) => spr(T, x, y, alt && i % 2 ? alt : shape, map)));
}
const tarn = (P, top, front, side, extra) => bits(P, SH.tarning, { t: top, f: front, s: side, g: 0xb8d070, k: 0x2a1418 }, LAYT, extra);
const CHOP = {
  applR: (P) => bits(P, SH.klyfta, { s: PAL.applR[2], f: 0xfff2d8, l: 0xfffcf0 }, LAY, flipV(SH.klyfta)),
  applG: (P) => bits(P, SH.klyfta, { s: PAL.applG[2], f: 0xfff6dc, l: 0xfffcf0 }, LAY, flipV(SH.klyfta)),
  paron: (P) => bits(P, SH.klyfta, { s: PAL.paron[2], f: 0xfffbe4, l: 0xffffff }, LAY, flipV(SH.klyfta)),
  persika: (P) => bits(P, SH.klyfta, { s: BLUSH[2], f: PAL.persika[3], l: PAL.persika[4] }, LAY, flipV(SH.klyfta)),
  plommon: (P) => bits(P, SH.klyfta, { s: PAL.plommon[2], f: 0xf0c850, l: 0xf8e488 }, LAY, flipV(SH.klyfta)),
  tomat: (P) => bits(P, SH.tomat, { s: PAL.tomat[2], f: PAL.tomat[3], c: 0xe8d060 }, LAY, flipV(SH.tomat)),
  apels: (P) => bits(P, SH.citrus, { s: PAL.apels[1], w: 0xfff0c8, f: PAL.apels[3] }, LAY, flipV(SH.citrus)),
  citron: (P) => bits(P, SH.slant, { r: PAL.citron[2], f: PAL.citron[4], c: 0xffffff, s: PAL.citron[1] }, LAY),
  lime: (P) => bits(P, SH.slant, { r: PAL.lime[2], f: PAL.lime[4], c: 0xffffff, s: PAL.lime[1] }, LAY),
  banan: (P) => bits(P, SH.hjul, { r: 0xf4e0a0, f: 0xfff8dc, c: 0xc0a058 }, [[6, 1], [1, 2], [8, 4], [3, 4], [5, 3]]),
  morot: (P) => bits(P, SH.slant, { r: PAL.morot[2], f: PAL.morot[3], c: PAL.morot[4], s: PAL.morot[1] }, LAY),
  aubergine: (P) => bits(P, SH.slant, { r: PAL.aubergine[3], f: 0xf4e8c4, c: 0xc8b078, s: PAL.aubergine[1] }, LAY),
  kiwi: (P) => bits(P, SH.kiwi, { g: PAL.kiwi[3], s: 0x2a1a10, c: 0xf4f0c8, b: KIWIS[1] }, [[6, 1], [1, 1], [4, 3]]),
  druva: (P) => bits(P, ['.rr.', 'rffr', '.rr.'], { r: PAL.druva[2], f: 0xe0c8e8 }, [[6, 1], [2, 2], [8, 4], [4, 4]]),
  lok: (P) => bits(P, SH.ring, { a: 0xfff8e8, b: 0xf0e4c8, c: 0xd8c8a0 }, [[5, 0], [1, 1], [3, 3]]),
  rodlok: (P) => bits(P, SH.ring, { a: PAL.rodlok[3], b: PAL.rodlok[2], c: 0xe8d0e0 }, [[5, 0], [1, 1], [3, 3]]),
  paprika: (P) => bits(P, SH.strimla, { s: PAL.paprika[2], f: PAL.paprika[3] }, [[6, 1], [1, 2], [7, 4], [2, 5], [4, 3]], SH.strimla.map((r) => [...r].reverse().join(''))),
  champ: (P) => bits(P, SH.champ, { b: 0x9a8468, c: 0xf6ecd8, d: 0xd8ccb4 }, LAY3),
  bacon: (P) => bits(P, SH.bacon, { a: PAL.bacon[2], f: FAT[3], b: PAL.bacon[1] }, LAYT),
  bonor: (P) => bits(P, SH.bona, { a: PAL.bonor[4], b: PAL.bonor[2], c: PAL.bonor[1] }, [[6, 1], [2, 2], [9, 3], [4, 4], [7, 4]]),
  brod: (P) => bits(P, SH.skiva, { c: PAL.brod[2], f: 0xf0dcb0, l: 0xfaf0d8, h: 0xd8b880 }, [[5, 1], [1, 2]]),
  avokado: (P) => tarn(P, PAL.avokado[4], PAL.avokado[3], PAL.avokado[2]),
  melon: (P) => tarn(P, MELK[4], MELK[3], MELK[1], ['ttt', 'ffs', 'ggs']),
  vmelon: (P) => tarn(P, 0xff9a90, PAL.vmelon[2], PAL.vmelon[1], ['ttt', 'fks', 'ffs']),
  ananas: (P) => tarn(P, 0xfff4b0, 0xf4d458, 0xc8a020),
  potatis: (P) => tarn(P, 0xfff4d8, 0xecd498, 0xc8a860),
  kyckling: (P) => tarn(P, PAL.kyckling[4], PAL.kyckling[3], PAL.kyckling[1]),
  fisk: (P) => tarn(P, PAL.fisk[4], PAL.fisk[3], PAL.fisk[1]),
  ost: (P) => tarn(P, PAL.ost[4], PAL.ost[2], PAL.ost[1]),
  smor: (P) => bits(P, ['tttt', 'fffs', 'fffs'], { t: PAL.smor[4], f: PAL.smor[2], s: PAL.smor[1] }, LAY3),
  granat: (P) => piece(P, (T) => { for (let k = 0; k < 16; k++) { const x = 1 + Math.floor(hash(k, 1, 51) * 9), y = 1 + Math.floor(hash(k, 2, 51) * 5); T.rect(x, y, 2, 2, PAL.granat[2]); T.px(x, y, PAL.granat[4]); T.px(x + 1, y + 1, PAL.granat[1]); } }),
  bar: (P) => { for (const [x, y, k] of [[2, 4, 0], [5, 3, 1], [8, 4, 0], [4, 5.5, 0], [7, 5.5, 1], [10, 5.5, 0], [6.5, 2, 0]]) piece(P, (T) => ball(T, x, y, 1.4, 1.4, k ? RASP : PAL.bar, { noise: 0.02 })); },
  agg: (P) => {
    piece(P, (T) => coin(T, 5.6, 4, 4, 2.6, (d) => (d < 0.42 ? (d < 0.2 ? 0xffe070 : 0xf8b820) : d < 0.8 ? 0xfffcf4 : 0xe8e8ec)));
    piece(P, (T) => spr(T, 0, 3, ['.a.', 'abc', '.c.'], { a: PAL.agg[3], b: PAL.agg[1], c: PAL.agg[2] }));
    piece(P, (T) => spr(T, 9, 2, ['ab.', 'bcc'], { a: PAL.agg[3], b: PAL.agg[2], c: PAL.agg[1] }));
  },
  tortilla: (P) => { for (const [x, y, f] of [[1, 5, 0], [4, 2, 1], [7, 5, 0], [8, 1, 1]]) piece(P, (T) => { for (let j = 0; j < 3; j++) for (let i = 0; i <= 2 * j; i++) T.px(x + i - j + 1, f ? y + 2 - j : y + j - 1, tone(PAL.tortilla, 0.75 - j * 0.1, i, j)); T.px(x + 1, f ? y : y + 1, PAL.tortilla[0]); }); },
  pasta: (P) => bits(P, ['..a', '.bc', 'bc.', 'c..'], { a: PAL.pasta[4], b: PAL.pasta[3], c: PAL.pasta[1] }, [[6, 1], [2, 2], [9, 3], [4, 3], [7, 4]]),
  mjolk: (P) => piece(P, (T) => coin(T, 6, 4.4, 5, 2.4, (d, u, w, x, y) => (d < 0.4 && u < 0 && w < 0 ? 0xffffff : tone(PAL.mjolk, 0.75 - u * 0.2 - w * 0.2, x, y)))),
  yoghurt: (P) => piece(P, (T) => ball(T, 6, 4.2, 4.6, 2.8, PAL.yoghurt, { shine: 2 })),
  ris: (P) => piece(P, (T) => { blob(T, (x, y) => ell(x, y, 6, 5.5, 5, 3.6) < 1 && y <= 6, PAL.ris, { round: 0.6 }); for (let k = 0; k < 9; k++) T.px(2 + Math.floor(hash(k, 1, 7) * 8), 3 + Math.floor(hash(k, 2, 7) * 4), 0xc8c4b4); }),
  mjol: (P) => piece(P, (T) => blob(T, (x, y) => ell(x, y, 6, 6, 5, 4.6) < 1 && y <= 6, PAL.mjol, { round: 0.7, shine: 1 })),
  havre: (P) => piece(P, (T) => { blob(T, (x, y) => ell(x, y, 6, 5.8, 5, 4) < 1 && y <= 6, PAL.havre, { round: 0.6 }); for (let k = 0; k < 10; k++) { const x = 2 + Math.floor(hash(k, 1, 9) * 7), y = 3 + Math.floor(hash(k, 2, 9) * 3); T.px(x, y, PAL.havre[4]); T.px(x + 1, y, PAL.havre[1]); } }),
  krossade: (P) => piece(P, (T) => { blob(T, (x, y) => ell(x, y, 6, 5, 5.2, 2.6) < 1, PAL.krossade, { round: 0.6, noise: 0.3 }); pts(T, [[3, 4], [7, 3], [5, 5], [8, 5]], PAL.krossade[4]); T.px(6, 4, LEAF[3]); }),
  kottfars: (P) => piece(P, (T) => { for (let k = 0; k < 14; k++) { const x = 1 + Math.floor(hash(k, 1, 61) * 9), y = 1 + Math.floor(hash(k, 2, 61) * 5); T.rect(x, y, 2, 2, PAL.kottfars[1 + (k % 3)]); T.px(x, y, PAL.kottfars[3]); } }),
};
// en platt rund sak (en pöl mjölk, ett knäckt ägg): fn(d, u, w, x, y) ger färgen
function coin(P, cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const u = (x + 0.5 - cx) / rx, w = (y + 0.5 - cy) / ry, d = u * u + w * w;
    if (d <= 1) P.px(x, y, fn(Math.sqrt(d), u, w, x, y));
  }
}
export function choppedBits(id) {
  const k = 'hack:' + id;
  let cv = CACHE.get(k);
  if (cv) return cv;
  const P = new Pix(IW, 8), pal = ravaraPal(id);
  if (CHOP[id]) CHOP[id](P);
  else tarn(P, pal[4], pal[2], pal[1]);
  cv = P.flush();
  CACHE.set(k, cv);
  return cv;
}
