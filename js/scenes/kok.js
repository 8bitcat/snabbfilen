// KÖKET HEMMA (Carl 2026-10-01: "laga mat hemma … man får lära sig recept i en bok. man har en
// recept bok som ligger vid spisen när man börjar spelet" + "gör bilder på maten i recept boken").
//   openKok(A, 'laga')  spisen: rätterna man kan, portionerna (vanlig/storkok ×5/megakok ×10), vad
//                       som finns hemma och kocknivån – Laga → köket (koket.js), steg för steg
//   openKok(A, 'bok')   receptboken: alla recept med en pixelbild av rätten, läs och lär dig
//   dishCanvas(id)      bilden av rätten (DW × DH spelpixlar, cachad) – visas i 3× i boken
// Råvarorna, recepten och matlagningen räknas i game.js (RAVAROR, RECEPT, cook, learnRecipe);
// råvarorna köps i mataffären (shop-mat.js). Spisen och boken är startmöbler (room.js KOK).
//
// Bilderna (omritade 2026-12-22, Carl: «rita om allt i köket»): målade pixel för pixel enligt
// docs/PIXELGRAFIK.md – rätten i sitt eget kärl (tallrik, djup skål, glas, träbricka, wokpanna,
// pajform) sedd snett uppifrån, ljuset uppifrån vänster, rampar med 5 toner och Bayer-dither,
// varma högdagrar och blålila skuggor. Varje lager mat får en färgad kontur (sel-out) mot det
// under och en liten skugga nedåt höger; hela rätten en mörk, färgad kontur (aldrig svart).
// Varma rätter har ånga. På duken faller en mjuk, dithrad slagskugga under kärlet.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { RECEPT, ravaraOf, receptOf, kockStjarnor, KOCK_STEG, RECEPT_LAS_MIN, PORTIONER, portionOf, KOCK_TITLAR, KOCK_NIVA_P, VECKO_BONUS } from '../game.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { kdAktiv, dagensRatt, duellFlikHtml, duellFlikKoppla } from '../core/kockduell.js';   // 🏆 Kockduellen (rapportförslag s4)

export const DW = 48, DH = 32;
const PURP = 0x2a1f3a, WARM = 0xfff4e0, INK = 0x3a2c34;

// ================= målarverktyg =================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const tone = (pal, v, x, y) => {
  const t = clamp(v, 0, 0.999) * (pal.length - 1), i = Math.floor(t);
  return pal[Math.min(pal.length - 1, i + (t - i > bayer(x, y) ? 1 : 0))];
};
// en ramp med 5 toner ur en basfärg: skuggorna mot blålila, ljuset mot varmt vitt (PIXELGRAFIK §3)
const R5 = (c) => [mix(mul(c, 0.42), PURP, 0.35), mix(mul(c, 0.7), PURP, 0.14), c, mix(mul(c, 1.14), WARM, 0.2), mix(mul(c, 1.3), WARM, 0.55)];
// ljuset: uppifrån vänster och lite framifrån (normaliserad riktning)
const LX = -0.52, LY = -0.62, LZ = 0.59;
function lit(nx, ny, flat = 1) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * flat, l = Math.hypot(nx, ny, nz) || 1;
  return (LX * nx + LY * ny + LZ * nz) / l;
}
const wob = (a, s) => Math.sin(a * 3 + s * 1.7) * 0.5 + Math.sin(a * 5 + s * 0.9) * 0.3 + Math.sin(a * 7 - s * 2.3) * 0.2;
// mjukt brus (värdebrus) för fläckiga ytor: ost, guacamole, smul, gröt
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// en upplyst klump (ellips): ljus uppe till vänster, mörk kant nere till höger, en glansprick
function lump(P, cx, cy, rx, ry, pal, o = {}) {
  const { seed = 0, rough = 0.08, flat = 1, spec = 0.95, rim = true, wobble = 0, lift = 0, gain = 0.8 } = o;
  const R = 1 + Math.abs(wobble);
  for (let y = Math.floor(cy - ry * R); y <= Math.ceil(cy + ry * R); y++) for (let x = Math.floor(cx - rx * R); x <= Math.ceil(cx + rx * R); x++) {
    let nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    if (wobble) { const k = 1 + wob(Math.atan2(ny, nx), seed) * wobble; nx /= k; ny /= k; }
    const d = nx * nx + ny * ny;
    if (d > 1) continue;
    const l = lit(nx, ny, flat);
    let v = 0.14 + gain * Math.max(0, l) + lift + (hash(x, y, seed) - 0.5) * rough;
    if (rim && Math.sqrt(d) > 1 - 1.1 / Math.min(rx, ry) && l < 0.3) v = Math.min(v, 0.12);
    if (spec && l > spec) v = 1;
    P.px(x, y, tone(pal, v, x, y));
  }
}
// en liten sprite: rader med tecken, map = { tecken: färg } ('.' = genomskinligt)
function spr(P, x, y, rows, map, flip = false) {
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const ch = rows[j][flip ? rows[j].length - 1 - i : i];
    if (ch !== '.' && map[ch] !== undefined) P.px(x + i, y + j, map[ch]);
  }
}
const pm = (pal, k = '') => Object.fromEntries(pal.map((c, i) => [k ? k[i] : String(i), c]));
// en fylld triangel med ljus från vänster (chips, tårtbitar)
function tri(P, pts, pal, seed, v0 = 0.6) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const side = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const sg = Math.sign(side(pts[0], pts[1], pts[2][0], pts[2][1]));
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
    const px = x + 0.5, py = y + 0.5;
    if (sg * side(pts[0], pts[1], px, py) < 0 || sg * side(pts[1], pts[2], px, py) < 0 || sg * side(pts[2], pts[0], px, py) < 0) continue;
    P.px(x, y, tone(pal, v0 - (x - xs[0]) * 0.02 - (y - ys[0]) * 0.02 + (hash(x, y, seed) - 0.5) * 0.3, x, y));
  }
}
// ett lager ovanpå: målas för sig, får en färgad kontur mot det under (mörk nere/höger, ljusare
// uppe/vänster) och en liten skugga nedåt höger – så går varje bit att läsa även i 1×
function layer(P, fn, o = {}) {
  const { contour = true, shade = 0.3 } = o;
  const F = new Pix(DW, DH);
  fn(F);
  const fa = (x, y) => (x < 0 || y < 0 || x >= DW || y >= DH ? 0 : F.d[(y * DW + x) * 4 + 3]);
  const pa = (x, y) => (x < 0 || y < 0 || x >= DW || y >= DH ? 0 : P.d[(y * DW + x) * 4 + 3]);
  const ops = [];
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    if (fa(x, y) || !pa(x, y)) continue;
    let c = -1, dark = false;
    if (fa(x - 1, y) > 128) { c = F.get(x - 1, y); dark = true; } else if (fa(x, y - 1) > 128) { c = F.get(x, y - 1); dark = true; } else if (fa(x + 1, y) > 128) c = F.get(x + 1, y); else if (fa(x, y + 1) > 128) c = F.get(x, y + 1);
    if (c >= 0 && contour === 'soft') { if (dark) ops.push([x, y, mix(mul(c, 0.66), PURP, 0.12), 1]); }   // mjuk kontur: bara skuggsidan, för små bitar
    else if (c >= 0 && contour) ops.push([x, y, dark ? mix(mul(c, 0.46), PURP, 0.3) : mix(mul(c, 0.68), P.get(x, y), 0.4), 1]);
    else if (shade && (fa(x - 1, y - 1) > 128 || fa(x - 2, y - 1) > 128 || fa(x - 1, y - 2) > 128)) ops.push([x, y, PURP, shade]);
  }
  for (const [x, y, c, a] of ops) P.px(x, y, c, a);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { const a = fa(x, y); if (a) P.px(x, y, F.get(x, y), a / 255); }
}
// den yttre konturen runt hela rätten: en mörk, färgad ton av grannpixeln (sel-out, aldrig svart)
function outline(P) {
  const a = (x, y) => (x < 0 || y < 0 || x >= DW || y >= DH ? 0 : P.d[(y * DW + x) * 4 + 3]);
  const ops = [];
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    if (a(x, y)) continue;
    let c = -1, dark = false;
    if (a(x - 1, y) > 128) { c = P.get(x - 1, y); dark = true; } else if (a(x, y - 1) > 128) { c = P.get(x, y - 1); dark = true; } else if (a(x + 1, y) > 128) c = P.get(x + 1, y); else if (a(x, y + 1) > 128) c = P.get(x, y + 1);
    if (c >= 0) ops.push([x, y, dark ? mix(mul(c, 0.34), PURP, 0.5) : mix(mul(c, 0.46), PURP, 0.4)]);
  }
  for (const [x, y, c] of ops) P.px(x, y, c);
}
// ånga: tunna slingor som tunnas ut uppåt med dither (målas efter konturen)
function steam(P, x0, y0, h, seed) {
  for (let i = 0; i < h; i++) {
    const f = 1 - i / h, y = y0 - i, x = Math.round(x0 + Math.sin(i * 0.62 + seed) * 1.3);
    if (bayer(x, y) > f + 0.25) continue;
    P.px(x, y, 0xfffaf2, 0.4 + f * 0.4);
    if (f > 0.55 && bayer(x + 1, y) < f - 0.3) P.px(x + 1, y, 0xfffaf2, 0.3);
  }
}

// ================= kärlen =================
let FEET = [];   // skuggfötterna för rätten som målas: [cx, cy, rx, ry] på duken
const PLATE = [0x6e7090, 0xa2a6bc, 0xcacede, 0xe8eaf2, 0xfffaf0];
// tallriken: vit med blå rand, kant som reser sig, en grop i mitten och tjocklek under
function plate(P, cx = 24, cy = 20, rx = 20, ry = 9, o = {}) {
  const { pal = PLATE, line = 0x4a72c0, well = 0.62 } = o;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry + 2); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
    const uy = (y + 0.5 - cy - 1.6) / (ry - 0.2), ux = (x + 0.5 - cx) / (rx - 0.8);
    if (d > 1) { if (ux * ux + uy * uy <= 1) P.px(x, y, tone(pal, 0.3 - ux * 0.25, x, y)); continue; }   // undersidan
    const s = Math.sqrt(d);
    let c;
    if (s > Math.sqrt(well)) {   // kanten
      let v = 0.72 - nx * 0.26 - ny * 0.36;
      if (s > 0.94) v = ny > -0.15 ? 0.32 - nx * 0.1 : 0.98;
      c = tone(pal, v, x, y);
      if (line && s > 0.8 && s < 0.875) c = ny > 0.35 ? mul(line, 0.78) : nx < -0.3 && ny < 0 ? mix(line, WARM, 0.3) : line;
    } else {                     // gropen
      let v = 0.76 - nx * 0.1 - ny * 0.12;
      if (s > Math.sqrt(well) - 0.09) v += nx * 0.5 + ny < 0 ? -0.24 : 0.12;
      c = tone(pal, v, x, y);
    }
    P.px(x, y, c);
  }
  FEET.push([cx + 2, cy + 2.5, rx + 1, ry + 0.8]);
}
// en djup skål: kroppen under kanten, kanten, insidan; returnerar ytan där maten ligger
function bowl(P, cx, cy, rx, ry, depth, glaze, o = {}) {
  const { inner = glaze, rimW = 0.82, foot = true, band = null, fluted = false, gloss = true, lift = 0 } = o;
  if (foot) for (let y = Math.floor(cy + depth - 2); y <= Math.ceil(cy + depth + 1.6); y++) for (let x = Math.floor(cx - rx * 0.5); x <= Math.ceil(cx + rx * 0.5); x++) {
    const nx = (x + 0.5 - cx) / (rx * 0.48), ny = (y + 0.5 - cy - depth) / 1.6;
    if (nx * nx + ny * ny <= 1) P.px(x, y, tone(glaze, 0.3 - nx * 0.2, x, y));
  }
  for (let y = Math.floor(cy); y <= Math.ceil(cy + depth); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / depth;
    if (nx * nx + ny * ny > 1) continue;
    let v = 0.12 + lift + (0.82 - lift) * Math.max(0, lit(nx, ny * 0.75 - 0.05, 0.85));
    if (ny > 0.72) v += 0.1;   // ljus som studsar upp från bordet
    let pal = glaze;
    if (band && ny > band[0] && ny < band[1]) pal = band[2];
    if (gloss && nx > -0.7 && nx < -0.52 && ny > 0.12 && ny < 0.58) v = 1;   // glasyrens blänk
    P.px(x, y, tone(pal, v, x, y));
  }
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
    if (d > 1) continue;
    const s = Math.sqrt(d);
    if (s > rimW) {   // kanten ovanifrån
      let v = ny < 0 ? 0.9 - nx * 0.2 : 0.74 - nx * 0.3;
      if (fluted && Math.sin(Math.atan2(ny, nx) * 16) > 0.2) v -= 0.28;
      if (nx < -0.4 && ny < -0.2) v = 1;
      P.px(x, y, tone(glaze, v, x, y));
    } else P.px(x, y, tone(inner, 0.34 + nx * 0.3 - ny * 0.06, x, y));   // insidan: höger innervägg får ljuset
  }
  FEET.push([cx + 2, cy + depth + 0.5, rx * 0.86, ry * 0.85]);
  const sry = ry * rimW * 0.76;
  return { x: cx, y: cy + ry * rimW - sry - 0.3, rx: rx * rimW * 0.97, ry: sry };
}
// ytan i en skål (soppa, gröt, chili): fylld ellips med en ljus rand längst bak
function surface(P, S, pal, o = {}) {
  const { seed = 0, rough = 0.1, base = 0.56, tex = null } = o;
  for (let y = Math.floor(S.y - S.ry); y <= Math.ceil(S.y + S.ry); y++) for (let x = Math.floor(S.x - S.rx); x <= Math.ceil(S.x + S.rx); x++) {
    const nx = (x + 0.5 - S.x) / S.rx, ny = (y + 0.5 - S.y) / S.ry, d = nx * nx + ny * ny;
    if (d > 1) continue;
    let v = base - nx * 0.14 - ny * 0.1 + (hash(x, y, seed) - 0.5) * rough + (tex ? tex(x, y) : 0);
    if (ny < 0 && Math.sqrt(d) > 0.84) v = Math.max(v, 0.82);   // menisken mot bakre kanten
    P.px(x, y, tone(pal, v, x, y));
  }
}
// rund träbricka med tjocklek (pizzan)
const TRA = R5(0xb07840);
function board(P, cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry + 2); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
    if (d > 1) { const uy = (y + 0.5 - cy - 2) / ry; if (nx * nx + uy * uy <= 1) P.px(x, y, tone(TRA, 0.2 - nx * 0.15, x, y)); continue; }
    const grain = Math.sin((y + Math.sin(x * 0.21 + y * 0.1) * 1.3) * 1.9) * 0.08 + (hash(x >> 2, y, 71) - 0.5) * 0.1;
    let v = 0.58 - nx * 0.14 - ny * 0.16 + grain;
    if (Math.sqrt(d) > 0.93) v = ny < 0 ? 0.88 : 0.3;
    P.px(x, y, tone(TRA, v, x, y));
  }
  FEET.push([cx + 2, cy + 3, rx + 0.5, ry + 0.5]);
}

// ================= paletterna =================
const C = {
  pasta: R5(0xe8c262), carb: R5(0xf2d888), tomat: R5(0xd8301c), ragu: R5(0x983218), mince: R5(0x6e2a16),
  basil: R5(0x3a9a2c), dill: R5(0x4aa040), ost: R5(0xf6d04a), parm: [0xc8a860, 0xe8d090, 0xf8eab8, 0xfff6dc, 0xfffcf2],
  agg: R5(0xf4c63a), gula: R5(0xf8a010), stekt: R5(0xc07a2a),
  bulle: R5(0x9c5428), potatis: R5(0xecc870), lingon: R5(0xc8162a), gradd: R5(0xc89860),
  kyckling: R5(0xd8963e), skinn: R5(0xc87028), ris: [0x9c98ae, 0xcac6d0, 0xe8e6e4, 0xf8f6f0, 0xfffffa],
  fisk: [0xb0a090, 0xd8ccbc, 0xf0e8dc, 0xfaf6ee, 0xfffffa], fiskyta: R5(0xe0b070),
  citron: R5(0xf2d428), pith: [0xd8d0a8, 0xf0ead0, 0xfaf6e6, 0xfffcf2, 0xffffff],
  paprikaR: R5(0xe0261a), paprikaG: R5(0x3e9a24), paprikaY: R5(0xf0bc1c), morot: R5(0xf0781a),
  aubergin: R5(0x50246a), aubKott: R5(0xe8dcae), bonaR: R5(0x7a1a20), bonaV: R5(0xeadcc0),
  chili: R5(0x8e2a14), bchili: R5(0xc03a1e), kram: [0xb8b0b0, 0xdcd6d2, 0xf4efe8, 0xfffcf6, 0xffffff],
  champ: R5(0xc08848), champK: R5(0xf0e2bc), risotto: R5(0xecd086),
  guac: R5(0x76a634), rodlok: R5(0xb83c7c), lime: R5(0x58a62c), chips: R5(0xe8b44a),
  smula: R5(0xd8a04c), appel: R5(0xd2222a), applK: R5(0xf4e2a4), applG: R5(0x7ab83a), vanilj: R5(0xf6d468),
  banan: R5(0xf6e8a4), apels: R5(0xf88c1a), kiwi: R5(0x6ea82a), granat: R5(0xc8143a), ananas: R5(0xf6cc3a),
  melon: R5(0xf8a458), melonG: R5(0xc4dc78), hallon: R5(0xd02048), bla: R5(0x3a3a8a), mynta: R5(0x3aa648),
  grot: R5(0xe2cea0), kanel: 0x8a4a22, soppa: R5(0xf0c868), krutong: R5(0xd8963a),
  pann: R5(0xf2cc7e), pannS: R5(0xc8862e), gradde: [0xc8c0c8, 0xe4dee2, 0xf6f2f0, 0xfffcf8, 0xffffff], sylt: R5(0xc81c34),
  limpa: R5(0x8a5230), skorpa: R5(0x5e3218), smor: R5(0xf8e08a), tortilla: R5(0xecd090), taco: R5(0xeab44a),
  sallad: R5(0x6ac03a), bacon: R5(0xc4463e), smoothie: R5(0xb84a8e), pizzakant: R5(0xdc9c48), pizzaost: R5(0xf8dc78),
  wokin: [0x1c1a24, 0x2c2a36, 0x403e4c, 0x5c5a6a, 0x8a8898],
};
const PEPPAR = 0x3a2c30;
// små sprites
const S_BASIL = ['..34', '.233', '1221', '.11.'];
const S_SVAMP = ['.bccb.', 'bffffb', '.fddf.', '..fe..'];
const S_BACON = [['rRw', 'Rwr'], ['Rwr', 'rRw'], ['wRr', 'rRw']];
const S_BONA = ['.34', '122', '11.'];
const S_KUB = ['344', '233', '122'];
const svamp = (P, x, y, f) => spr(P, x, y, S_SVAMP, { a: C.champ[1], b: C.champ[2], c: C.champ[3], d: C.champK[1], e: C.champK[2], f: C.champK[4] }, f);
const basil = (P, x, y, f) => spr(P, x, y, S_BASIL, pm(C.basil), f);
const bacon = (P, x, y, k) => spr(P, x, y, S_BACON[k % 3], { r: C.bacon[2], R: C.bacon[3], w: 0xfff0e4 });
const bona = (P, x, y, pal, f) => spr(P, x, y, S_BONA, pm(pal), f);
const kub = (P, x, y, pal) => spr(P, x, y, S_KUB, pm(pal));
const sprinkle = (P, cx, cy, rx, ry, cols, n, seed) => { for (let k = 0; k < n; k++) { const a = hash(k, 5, seed) * 6.283, r = Math.sqrt(hash(k, 6, seed)); P.px(Math.round(cx + Math.cos(a) * rx * r), Math.round(cy + Math.sin(a) * ry * r), cols[k % cols.length]); } };
// spridda punkter i en ellips, sorterade bakifrån och fram (så de främre bitarna hamnar överst)
function spots(cx, cy, rx, ry, n, seed, dome = 0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = hash(k, 1, seed) * 6.283, r = Math.sqrt((k + 0.5) / n) * 0.9 + (hash(k, 2, seed) - 0.5) * 0.12;
    const ex = Math.cos(a + k * 2.4) * r, ey = Math.sin(a + k * 2.4) * r;
    out.push([cx + ex * rx, cy + ey * ry - (1 - r * r) * dome, k]);
  }
  return out.sort((p, q) => p[1] - q[1]);
}
// ett spagettibo: en kulle där trådarna ligger i en tvinnad spiral – ljus ovansida, mörk skåra under
function nest(P, cx, cy, rx, ry, pal, seed, h = 3) {
  const my = cy - h * 0.45, mry = ry + h * 0.45;
  for (let y = Math.floor(my - mry); y <= Math.ceil(my + mry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const a0 = Math.atan2((y + 0.5 - my) / mry, (x + 0.5 - cx) / rx), k = 1 + wob(a0, seed) * 0.05;
    const nx = (x + 0.5 - cx) / rx / k, ny = (y + 0.5 - my) / mry / k, d = nx * nx + ny * ny;
    if (d > 1) continue;
    const r = Math.sqrt(d), a = Math.atan2(ny, nx);
    const l = lit(nx, ny, 0.9);
    const ph = r * 4.2 + a / 6.283 + Math.sin(a * 3 + seed) * 0.12 + (hash(x >> 1, y, seed) - 0.5) * 0.1;
    const f = ph - Math.floor(ph);
    let c;
    if (f < 0.22) c = l > 0.25 ? pal[1] : mix(pal[1], pal[0], 0.55);              // skåran mellan trådarna
    else if (f < 0.5) c = l > 0.5 ? pal[4] : l > 0.1 ? pal[3] : pal[2];         // trådens blanka ovansida
    else c = tone(pal, 0.3 + 0.6 * Math.max(0, l), x, y);
    P.px(x, y, c);
  }
}
// en kapsel (klubba, filé, strimla): tjocklek r0 → r1 längs linjen, sedd snett uppifrån (sy)
function capsule(P, x0, y0, r0, x1, y1, r1, pal, o = {}) {
  const { seed = 0, sy = 0.72, spec = 0.93, rough = 0.08, flat = 1, gain = 0.8, lift = 0, rim = true } = o;
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, R = Math.max(r0, r1);
  for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.ceil(Math.max(y0, y1) + R); y++) for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.ceil(Math.max(x0, x1) + R); x++) {
    const px = x + 0.5, py = y + 0.5, t = clamp(((px - x0) * dx + (py - y0) * dy) / L2, 0, 1), r = r0 + (r1 - r0) * t;
    const ex = (px - x0 - dx * t) / r, ey = (py - y0 - dy * t) / (r * sy), d = ex * ex + ey * ey;
    if (d > 1) continue;
    const l = lit(ex, ey, flat);
    let v = 0.14 + gain * Math.max(0, l) + lift + (hash(x, y, seed) - 0.5) * rough;
    if (rim && Math.sqrt(d) > 1 - 1 / Math.max(1.2, r * sy) && l < 0.3) v = Math.min(v, 0.12);
    if (spec && l > spec) v = 1;
    P.px(x, y, tone(pal, v, x, y));
  }
}
// ris: en vit kulle med korn (korta streck med ljus ovansida)
function rice(P, cx, cy, rx, ry, seed) {   // en vit kulle av korn: 3×2-korn i förskjutna rader, skåror emellan
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
    if (d > 1) continue;
    const l = lit(nx, ny, 0.9), v = 0.3 + 0.62 * Math.max(0, l);
    const row = y >> 1, gx = (x + (row & 1 ? 2 : 0) + Math.floor(hash(row, 0, seed) * 3)) % 3;
    const gap = (y & 1) && gx === 2;
    P.px(x, y, gap ? (l > 0.3 ? C.ris[0] : mix(C.ris[0], PURP, 0.3)) : tone(C.ris, gx === 0 && !(y & 1) ? v + 0.2 : v, x, y));
  }
}
// citronskiva (ovanifrån): skal, vit hinna, fruktkött med klyftor
function slice(P, cx, cy, rx, ry, rind, pith, flesh, o = {}) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, s = Math.hypot(nx, ny);
    if (s > 1) continue;
    let c;
    if (s > 0.8) c = tone(rind, 0.6 - nx * 0.3 - ny * 0.3, x, y);
    else if (s > 0.62) c = pith[3];
    else if (o.seeds && s > 0.25 && s < 0.5 && (x + y * 2) % 3 === 0) c = o.seeds;
    else if (o.core && s < 0.22) c = o.core;
    else c = tone(flesh, 0.62 - nx * 0.2 - ny * 0.2 + ((Math.round(Math.atan2(ny, nx) * 1.9) & 1) ? 0.12 : -0.05), x, y);
    P.px(x, y, c);
  }
}
const lemonSlice = (P, cx, cy, rx = 3.2, ry = 2.2) => slice(P, cx, cy, rx, ry, C.citron, C.pith, C.citron);
const kiwiSlice = (P, cx, cy, rx = 2.6, ry = 1.9) => slice(P, cx, cy, rx, ry, R5(0x7a5a2a), [0, 0, 0, C.kiwi[3]], C.kiwi, { seeds: 0x2a2018, core: C.kiwi[4] });
// de åtta nya rätternas egna toner (rapportförslag s1, 22 dec)
const C2 = {
  tsoppa: R5(0xe0542e), grat: R5(0xf2c462), form: R5(0x2e5aa8), honung: R5(0xe09a1c), acai: R5(0x9a4a9a),
  tra: R5(0xc08850), traIn: R5(0xdcae70), grytsas: R5(0xe8a456), svsoppa: R5(0xd4b484), rodbeta: R5(0x7a1238), lok: R5(0xf0d68a),
  pytt: R5(0xd8963a), banan: R5(0xf4d468), skorpa: R5(0x9a5a2a), inkram: R5(0xe8c488), kyckling: R5(0xf0cc98),
};
const S_KUB4 = ['.443', '4432', '3321', '221.'];
const S_BANAN = ['.ccc.', 'cBBBc', 'cBdBc', '.ccc.'];
const bananSlice = (F, x, y, f) => spr(F, x, y, S_BANAN, { c: C2.banan[2], B: C2.banan[4], d: C2.banan[1] }, f);
// en skiva limpa: rundad topp, skorpa runtom, mjukt inkråm med små hål – vriden ang radianer och med tjocklek nedåt höger
function breadSlice(F, cx, cy, hw, hh, ang, seed) {
  const ca = Math.cos(ang), sa = Math.sin(ang), dome = hw * 0.75;
  const inside = (x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    if (Math.abs(u) > hw || Math.abs(v) > hh) return false;
    const top = -hh + dome;
    return v >= top || (u / hw) ** 2 + ((v - top) / dome) ** 2 <= 1;
  };
  const R = Math.ceil(Math.hypot(hw, hh)) + 2;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    if (!inside(x, y)) { if (inside(x - 1, y - 1)) F.px(x, y, tone(C2.skorpa, 0.22, x, y)); continue; }   // tjockleken
    const e1 = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const e2 = !e1 && (!inside(x - 2, y) || !inside(x, y - 2) || !inside(x + 2, y) || !inside(x, y + 2));
    const ul = !inside(x - 1, y) || !inside(x, y - 1) || !inside(x - 2, y) || !inside(x, y - 2);   // kanten mot ljuset
    if (e1 || e2) F.px(x, y, tone(C2.skorpa, (ul ? 0.82 : 0.42) - (e1 ? 0.1 : 0), x, y));
    else F.px(x, y, hash(x, y, seed) > 0.9 ? C2.inkram[1] : tone(C2.inkram, 0.62 + (hash(x, y, seed + 1) - 0.5) * 0.3, x, y));
  }
}

// ================= rätterna =================
// var och en målar på ett genomskinligt lager (DW × DH): kärlet, sedan maten i lager.
// Returnerar ångans startpunkter [[x, y, höjd], …] för varma rätter.
const DISHES = {
  fruktsallad(P) {   // vit skål med röd rand, äppelklyftor, bananskivor och apelsinbitar
    const S = bowl(P, 24, 15, 16, 5.6, 12, PLATE, { inner: PLATE, band: [0.16, 0.42, R5(0xd8343a)], lift: 0.2 });
    surface(P, S, C.apels, { base: 0.62, seed: 11 });
    const bit = (F, X, Y, k) => {
      if (k % 3 === 0) spr(F, X - 3, Y - 2, ['.RRRr.', 'RRrrrr', 'ffffee', '.feed.'], { R: C.appel[3], r: C.appel[2], f: C.applK[4], e: C.applK[2], d: C.applK[1] }, k & 1);   // äppelklyfta: rött skal
      else if (k % 3 === 1) spr(F, X - 2, Y - 2, ['.bbb.', 'bBBBb', 'bBdBb', '.bbc.'], { b: C.banan[2], B: C.banan[4], d: 0xb89a58, c: C.banan[1] });   // bananskiva
      else spr(F, X - 3, Y - 2, ['.oooo.', 'oOOOOo', 'ooOoo.', '.rrr..'], { o: C.apels[2], O: C.apels[3], r: C.apels[1] }, k & 1);   // apelsinbit
    };
    for (const [x, y, k] of spots(24, 13.4, 11.5, 3.2, 12, 12, 3.2)) layer(P, (F) => bit(F, Math.round(x), Math.round(y), k), { shade: 0.2 });
    layer(P, (F) => spr(F, 25, 6, ['..34', '.232', '122.', '.1..'], pm(C.mynta)));
  },
  omelett(P) {   // en fyllig, gyllene omelett (vikt till en mandelform) med ost som rinner ut ur skarven
    plate(P);
    const cx = 22.5, cy = 18.6, ang = -0.13, ca = Math.cos(ang), sa = Math.sin(ang), Lh = 14.5, Wd = 6.2;
    layer(P, (F) => {
      for (let y = 8; y < 30; y++) for (let x = 4; x < 42; x++) {
        const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / 0.78, u = (dx * ca + dy * sa) / Lh, w = -dx * sa + dy * ca;
        if (Math.abs(u) >= 1) continue;
        const W = Wd * Math.pow(1 - u * u, 0.55);
        if (Math.abs(w) > W) continue;
        const na = u * 0.5, nw = w / W, nx = na * ca - nw * sa * 0.9, ny = na * sa + nw * ca * 0.9;
        let v = 0.14 + 0.84 * Math.max(0, lit(nx, ny, 1.15)) + (hash(x, y, 21) - 0.5) * 0.08;
        let c = tone(C.agg, v, x, y);
        if (nw > 0.15 && vnoise(x * 0.7, y * 0.9, 22) > 0.64) c = tone(C.stekt, v + 0.2, x, y);   // stekytan
        if (Math.abs(nw + 0.3) < 0.16 && Math.abs(u) < 0.8) c = u > 0.1 ? C.ost[4] : C.agg[1];   // skarven – osten tittar ut till höger
        F.px(x, y, c);
      }
      for (const [x, y, h] of [[30, 17, 3], [33, 17, 2], [27, 18, 2]]) for (let j = 0; j < h; j++) { F.px(x, y + j, j === h - 1 ? C.ost[2] : C.ost[4]); F.px(x + 1, y + j, C.ost[3]); }   // osten rinner
    });
    layer(P, (F) => {   // körsbärstomater och gräslök
      for (const [x, y] of [[37, 22], [33, 24], [9, 21]]) { lump(F, x, y, 2.6, 2.2, C.tomat, { seed: x, spec: 0.86 }); F.px(x, y - 2, C.basil[3]); F.px(x + 1, y - 2, C.basil[2]); }
    });
    layer(P, (F) => { for (const [x, y] of [[14, 17], [18, 16], [22, 15], [17, 20], [21, 19], [25, 17], [13, 20], [24, 21]]) { F.px(x, y, C.basil[3]); F.px(x + 1, y, C.basil[1]); } }, { contour: false, shade: 0 });
    return [[17, 11, 9], [27, 10, 8]];
  },
  ostmacka(P) {   // två tjocka skivor limpa på en skärbräda: smör, ost och paprika
    const B = R5(0xc89058);
    for (let y = 13; y <= 29; y++) for (let x = 5; x <= 43; x++) {   // skärbrädan: ovansida + framkant
      const corner = (x < 7 || x > 41) && (y < 15 || y > 25);
      if (corner && ((x - (x < 7 ? 7 : 41)) ** 2 + (y - (y < 15 ? 15 : 25)) ** 2 > 4)) continue;
      const front = y > 26;
      const v = front ? 0.28 - (x - 24) * 0.006 : 0.6 - (x - 24) * 0.008 - (y - 19) * 0.02 + Math.sin(y * 2.1 + Math.sin(x * 0.2) * 1.4) * 0.07 + (y === 13 ? 0.3 : 0);
      P.px(x, y, tone(B, v, x, y));
    }
    FEET.push([26, 28, 21, 3.4]);
    const macka = (ox, oy, seed) => {
      const sh = (y) => (y - oy) * 0.35;   // skivan ligger lite snett
      layer(P, (F) => {   // brödskivan: skorpa runtom, limpans mjuka inkråm, tjocklek framtill
        for (let y = oy; y < oy + 11; y++) for (let x = ox; x < ox + 16; x++) {
          const lx = x - ox - sh(y), ly = y - oy;
          if (lx < 0 || lx >= 13 || ((lx < 1 || lx > 11.5) && (ly < 1 || ly > 8.5))) continue;
          const edge = lx < 1.2 || lx > 11.6 || ly < 1 || ly > 8;
          F.px(x, y, ly > 8.5 ? tone(C.skorpa, 0.42 - lx * 0.02, x, y) : edge ? tone(C.skorpa, (ly < 1 || lx < 1.2 ? 0.9 : 0.5) - lx * 0.02, x, y) : tone(C.limpa, 0.74 - lx * 0.02 - ly * 0.03 + (hash(x, y, seed) - 0.5) * 0.35, x, y));
        }
      });
      layer(P, (F) => {   // osten: en stor skiva som hänger över kanten fram, ett par hål
        for (let y = oy + 1; y < oy + 10; y++) for (let x = ox; x < ox + 16; x++) {
          const lx = x - ox - sh(y) - 1, ly = y - oy - 1;
          if (lx < 0 || lx >= 11 || ly < 0 || ly > (lx > 3 && lx < 8 ? 8 : 7)) continue;
          F.px(x, y, ly > (lx > 3 && lx < 8 ? 7 : 6) ? C.ost[1] : tone(C.ost, 0.78 - lx * 0.025 - ly * 0.035 + (lx < 1 || ly < 1 ? 0.25 : 0), x, y));
        }
        F.px(ox + 6, oy + 3, C.ost[1]); F.px(ox + 7, oy + 3, C.ost[2]); F.px(ox + 10, oy + 6, C.ost[1]);
      }, { shade: 0.45 });
      layer(P, (F) => {   // paprikaringar: en röd och en grön
        spr(F, ox + 3, oy + 2, ['.344.', '3...2', '.221.'], pm(C.paprikaR));
        spr(F, ox + 8, oy + 5, ['.34.', '3..2', '.12.'], pm(C.paprikaG));
      });
    };
    macka(6, 11, 31); macka(22, 15, 33);
  },
  pannkakor(P) {   // en trave tunna pannkakor, vispgrädde, hallon och blåbär, sylt som rinner
    plate(P);
    layer(P, (F) => {
      for (let i = 0; i < 7; i++) {
        const cy = 22 - i * 1.6, rx = 13.6 - (i & 1) * 0.4, ox = 24 + (i & 1 ? 0.5 : 0);
        for (let y = Math.floor(cy - 5.4); y <= Math.ceil(cy + 5.4); y++) for (let x = Math.floor(ox - rx - 1); x <= Math.ceil(ox + rx + 1); x++) {
          const nx = (x + 0.5 - ox) / rx, ny = (y + 0.5 - cy) / 5.2, a = Math.atan2(ny, nx), k = 1 + wob(a, i * 3) * 0.025, d = (nx * nx + ny * ny) / (k * k);
          if (d > 1) continue;
          const edge = Math.sqrt(d) > 0.86 && ny > -0.2;
          const top = i === 6;
          const v = edge ? 0.25 - nx * 0.1 : top ? 0.66 - nx * 0.12 - ny * 0.15 : 0.5;
          F.px(x, y, top && vnoise(x * 0.6, y, 41) > 0.68 ? tone(C.pannS, 0.6, x, y) : tone(edge ? C.pannS : C.pann, v, x, y));
        }
      }
    });
    layer(P, (F) => {   // grädde och sylt
      lump(F, 23, 11, 5.5, 2.6, C.gradde, { seed: 42, spec: 0.85, wobble: 0.12 });
      lump(F, 22, 9, 3, 1.6, C.gradde, { seed: 43, spec: 0.8 });
      for (const [x, h] of [[31, 6], [33, 4], [15, 3]]) for (let j = 0; j < h; j++) { F.px(x, 13 + j, j === h - 1 ? C.sylt[1] : C.sylt[2]); if (j < 2) F.px(x + 1, 13 + j, C.sylt[3]); }
      lump(F, 31, 13, 3, 1.4, C.sylt, { seed: 44, spec: 0.8 });
    });
    layer(P, (F) => {
      for (const [x, y] of [[19, 11], [27, 10], [25, 13], [16, 13]]) lump(F, x, y, 1.9, 1.6, C.hallon, { seed: x, spec: 0.85 });
      for (const [x, y] of [[22, 13], [29, 12], [20, 9], [17, 11]]) { F.px(x, y, C.bla[2]); F.px(x + 1, y, C.bla[1]); F.px(x, y - 1, C.bla[3]); F.px(x + 1, y + 1, C.bla[0]); F.px(x, y + 1, C.bla[1]); }
      spr(F, 24, 6, ['.34', '23.'], pm(C.mynta));
    });
    return [[11, 13, 8]];
  },
  grot(P) {   // blå skål, krämig gröt, rivet äpple, kanel och en äppelklyfta – skeden i
    const S = bowl(P, 23, 15, 16, 5.6, 12, R5(0x4a74c0), { inner: R5(0xeae6f0) });
    surface(P, S, C.grot, { seed: 51, tex: (x, y) => (vnoise(x * 0.7, y * 1.2, 52) - 0.5) * 0.5 });
    layer(P, (F) => {
      for (let k = 0; k < 14; k++) { const x = Math.round(25 + (hash(k, 1, 53) - 0.5) * 9), y = Math.round(14 + (hash(k, 2, 53) - 0.5) * 4); F.px(x, y, C.applK[k & 1 ? 3 : 2]); F.px(x + 1, y, C.applK[1]); }   // rivet äpple
      spr(F, 15, 12, ['.RRr', 'Rfff', '.ffe'], { R: C.appel[2], r: C.appel[1], f: C.applK[3], e: C.applK[1] });
      spr(F, 19, 14, ['RRr.', 'fffe'], { R: C.appel[3], r: C.appel[1], f: C.applK[3], e: C.applK[1] });
    });
    sprinkle(P, 25, 14.5, 6, 2.4, [C.kanel, mix(C.kanel, PURP, 0.3)], 11, 54);
    layer(P, (F) => {   // skeden: skaft snett upp åt höger
      for (let i = 0; i < 13; i++) { const x = 30 + i, y = Math.round(14 - i * 0.75); F.px(x, y, i < 9 ? 0xb4b8c8 : 0xc8ccd8); F.px(x, y + 1, 0x6a6e86); F.px(x, y - 1, i > 2 ? 0xf0f2f8 : 0xdadeea); }
    });
    return [[18, 10, 9]];
  },
  smoothie(P) {   // ett högt glas: lila bärsmoothie, skum, sugrör, hallon och bananskiva på kanten
    const cx = 22.5, top = 6, bot = 28;
    const hw = (y) => 7 - (y - top) * 0.07;
    for (let y = top; y <= bot + 1; y++) for (let x = Math.floor(cx - 8); x <= Math.ceil(cx + 8); x++) {
      const w = hw(y), dx = x + 0.5 - cx;
      if (Math.abs(dx) > w) continue;
      if (y > bot - 1 && (dx / w) ** 2 + ((y - bot + 1) / 2) ** 2 > 1) continue;
      const nx = dx / w;
      let c;
      if (Math.abs(dx) > w - 1) c = nx < 0 ? 0xeef8fc : 0x8eaec4;                                  // glasets kant
      else if (y >= bot - 2) c = tone([0x9ab8cc, 0xbcd6e4, 0xd8ecf4, 0xeef8fc, 0xffffff], 0.6 - nx * 0.4, x, y);   // tjock glasbotten
      else if (y > top + 3) c = tone(C.smoothie, 0.62 - nx * 0.34 + (y - top) * 0.004 + (hash(x, y, 61) - 0.5) * 0.08, x, y);
      else c = 0xe4f2f8;
      P.px(x, y, c);
      if (y > top + 3 && y < bot - 2 && (Math.round(dx + w) === 2 || (Math.round(dx + w) === 3 && y < top + 12))) P.px(x, y, 0xffffff, 0.6);   // blänket
      if (y > top + 5 && y < bot - 4 && Math.round(w - dx) === 2) P.px(x, y, 0xffffff, 0.25);
    }
    for (let x = Math.floor(cx - 7); x <= Math.ceil(cx + 7); x++) {   // skummet överst och glaskanten
      const nx = (x + 0.5 - cx) / 6.9; if (Math.abs(nx) > 1) continue;
      const e = Math.sqrt(1 - nx * nx) * 1.5;
      P.px(x, Math.round(top + 3 - e), C.smoothie[4]); P.px(x, Math.round(top + 3 + e * 0.6), C.smoothie[3]); P.px(x, Math.round(top + 3), C.smoothie[4]);
      P.px(x, Math.round(top - e * 0.7 + 1), 0xf4fbff);
    }
    for (let k = 0; k < 13; k++) { const x = 25 + Math.round(k * 0.55), y = top + 4 - k; P.px(x, y, (k >> 1) & 1 ? 0xf0507a : 0xfff6f4); P.px(x + 1, y, (k >> 1) & 1 ? 0xb02a58 : 0xd8c8d0); }   // sugröret
    layer(P, (F) => {
      lump(F, 17, top + 1, 2.4, 2.2, C.hallon, { seed: 63, spec: 0.85 }); F.px(16, top + 2, C.hallon[4]); F.px(18, top + 2, C.hallon[1]);
      spr(F, 15, top - 3, ['.34', '232'], pm(C.mynta));
      spr(F, 27, top - 1, ['.ee.', 'eBBe', 'ebbe', '.dd.'], { e: C.banan[2], B: C.banan[4], b: C.banan[3], d: C.banan[1] });
    });
    layer(P, (F) => {   // bär på duken bredvid glaset
      for (const [x, y] of [[35, 26], [38, 27], [33, 28]]) { lump(F, x, y, 1.8, 1.6, C.bla, { seed: x, spec: 0.8 }); }
      lump(F, 40, 25, 2, 1.8, C.hallon, { seed: 64, spec: 0.85 });
    });
    FEET.push([cx + 2, bot + 1.5, 8.5, 2.2]);
  },
  pastapomodoro(P) {   // spagetti med blank, klarröd tomatsås, riven ost och ett basilikablad
    plate(P);
    layer(P, (F) => nest(F, 24, 20, 13, 5.8, C.pasta, 71, 3));
    layer(P, (F) => {
      lump(F, 24, 15.5, 8, 3.5, C.tomat, { seed: 72, wobble: 0.16, spec: 0.86, flat: 1.2, lift: 0.22, gain: 0.66, rim: false });
      sprinkle(F, 24, 15.5, 5.5, 2.2, [C.tomat[3], 0xf0d0a0], 6, 76);   // tomatbitar och lök
    });
    layer(P, (F) => { sprinkle(F, 24, 15, 6, 2.6, C.parm.slice(2), 12, 73); basil(F, 25, 11); spr(F, 21, 12, ['.3', '21'], pm(C.basil)); });
    return [[16, 11, 9], [32, 12, 8]];
  },
  potatissoppa(P) {   // röd skål, len gul soppa med en gräddsnurra, gräslök och krutonger
    const S = bowl(P, 24, 15, 16, 5.6, 12, R5(0xc23a2a), { inner: R5(0xf0e2d0) });
    surface(P, S, C.soppa, { seed: 101, rough: 0.03, base: 0.6 });
    for (let i = 0; i < 56; i++) { const a = 3 + i * 0.16, r = 0.5 + a * 0.5, x = Math.round(23 + Math.cos(a) * r * 1.7), y = Math.round(15 + Math.sin(a) * r * 0.5); P.px(x, y, Math.sin(a) < 0 ? C.kram[4] : C.kram[3]); }   // gräddsnurran: en tunn spiral
    layer(P, (F) => { for (const [x, y] of [[16, 14], [30, 15], [27, 13]]) kub(F, x, y, C.krutong); });
    for (const [x, y] of [[17, 13], [29, 14], [21, 17], [26, 16], [31, 16]]) { P.px(x, y, C.dill[3]); P.px(x + 1, y, C.dill[1]); }
    sprinkle(P, 24, 15, 8, 2.4, [PEPPAR], 3, 104);
    return [[17, 11, 10], [28, 10, 9]];
  },
  tacos(P) {   // tre hårda tacoskal: köttfärs, sallad, tomat och riven ost
    plate(P);
    const taco = (tx, ty, seed) => {
      const R = 6.4, top = ty - R;
      layer(P, (F) => {   // det bakre skalet: en båge som syns ovanför fyllningen
        for (let x = tx - R; x <= tx + R; x++) { const nx = (x + 0.5 - tx) / R, y = Math.round(top - 2.6 * Math.sqrt(Math.max(0, 1 - nx * nx))); F.px(x, y, C.taco[3]); F.px(x, y + 1, C.taco[1]); }
      }, { shade: 0 });
      layer(P, (F) => {   // fyllningen: köttfärs i botten, sallad, tomat och riven ost som väller upp
        capsule(F, tx - 4.4, top - 0.6, 1.8, tx + 4.4, top - 0.6, 1.8, C.mince, { seed, rough: 0.4, spec: 0 });
        for (let x = tx - 5; x <= tx + 5; x++) { const y = top - 2 - ((x + seed) % 3 === 0 ? 1 : 0); F.px(x, y, C.sallad[3]); F.px(x, y + 1, C.sallad[2]); if ((x + seed) % 3 === 0) F.px(x, y - 1, C.sallad[4]); }
        for (const dx of [-3, 1, 4]) { F.px(tx + dx, top - 2, C.tomat[2]); F.px(tx + dx + 1, top - 2, C.tomat[1]); F.px(tx + dx, top - 3, C.tomat[3]); }
        for (const dx of [-4, -1, 2, 3]) { F.px(tx + dx, top - 3 - (dx & 1), C.ost[4]); F.px(tx + dx + 1, top - 3, C.ost[2]); }
      }, { shade: 0 });
      layer(P, (F) => {   // det främre skalet: en halvcirkel med rostade fläckar och en ljus kant
        for (let y = Math.floor(top); y <= ty; y++) for (let x = Math.floor(tx - R); x <= Math.ceil(tx + R); x++) {
          const nx = (x + 0.5 - tx) / R, ny = (y + 0.5 - top) / R;
          if (nx * nx + ny * ny > 1) continue;
          let v = 0.16 + 0.8 * Math.max(0, lit(nx * 0.9, ny * 0.7 - 0.3)) + (hash(x, y, seed) - 0.5) * 0.12;
          if (vnoise(x * 0.8, y * 0.8, seed) > 0.7) v -= 0.22;
          if (y === Math.floor(top)) v = 1;
          F.px(x, y, tone(C.taco, v, x, y));
        }
      });
    };
    taco(14, 22, 111); taco(33, 22, 113); taco(24, 27, 112);
    layer(P, (F) => spr(F, 38, 24, ['.ggg.', 'gGGGg', 'wwfww'], { g: C.lime[1], G: C.lime[2], w: C.lime[4], f: C.lime[3] }));
  },
  kottbullar(P) {   // köttbullar i gräddsås, kokt potatis med dill och lingon
    plate(P);
    layer(P, (F) => lump(F, 17, 20, 9, 4.6, C.gradd, { seed: 120, flat: 2, spec: 0.9, wobble: 0.1, rim: false }), { shade: 0.15 });
    for (const [x, y] of [[14, 17], [19, 16.5], [24, 17.5], [11.5, 20.5], [16.5, 20], [21.5, 21], [14, 23.5], [19, 24]]) layer(P, (F) => lump(F, x, y, 2.6, 2.2, C.bulle, { seed: 121 + x * y, spec: 0.8, rough: 0.12, lift: 0.06 }), { shade: 0.4 });
    for (const [x, y] of [[31, 16], [36, 18], [30, 21]]) layer(P, (F) => lump(F, x, y, 3.8, 2.7, C.potatis, { seed: x, spec: 0.88, flat: 1.1, lift: 0.16, gain: 0.7 }));
    layer(P, (F) => {
      for (const [x, y] of [[30, 15], [35, 17], [31, 20]]) { F.px(x, y, C.dill[3]); F.px(x + 1, y, C.dill[2]); }
      for (const [x, y] of spots(25, 24, 3.2, 1.4, 10, 127)) { const X = Math.round(x), Y = Math.round(y); F.px(X, Y, C.lingon[2]); F.px(X + 1, Y, C.lingon[1]); F.px(X, Y - 1, C.lingon[4]); }
    });
    return [[14, 12, 9], [32, 11, 7]];
  },
  kottfarssas(P) {   // spagetti med mörk, bitig köttfärssås, parmesan och basilika
    plate(P);
    layer(P, (F) => nest(F, 24, 20, 13, 5.8, C.pasta, 81, 3));
    layer(P, (F) => {
      lump(F, 24, 15.8, 9.2, 3.8, C.ragu, { seed: 82, wobble: 0.26, spec: 0, flat: 1.6, rough: 0.55, lift: 0.14, gain: 0.6, rim: false });
      for (const [x, y] of [[20, 14], [27, 15], [23, 17]]) { F.px(x, y, C.ragu[4]); F.px(x + 1, y, C.ragu[3]); }   // blanka fläckar
      for (const [x, y, k] of spots(24, 15.2, 6.5, 2.6, 14, 83, 0.6)) { const X = Math.round(x), Y = Math.round(y); F.px(X, Y, C.mince[k & 1 ? 1 : 2]); F.px(X + 1, Y, C.mince[0]); if (k % 3 === 0) F.px(X, Y - 1, C.mince[3]); }
    });
    layer(P, (F) => { sprinkle(F, 24, 15, 6, 2.4, C.parm.slice(2), 10, 84); basil(F, 27, 11); });
    return [[16, 11, 9], [32, 12, 8]];
  },
  chili(P) {   // lerskål med chili con carne: bönor och färs, gräddfil, koriander – och en chilifrukt
    const S = bowl(P, 22, 15, 15.5, 5.4, 12, R5(0xb05a30), { inner: R5(0x8a4a2a) });
    surface(P, S, C.chili, { seed: 131, rough: 0.25 });
    layer(P, (F) => {
      for (const [x, y, k] of spots(22, 14.6, 11, 3, 18, 132, 0.8)) { const X = Math.round(x), Y = Math.round(y); if (k % 3) bona(F, X, Y, C.bonaR, k & 1); else { F.px(X, Y, C.mince[2]); F.px(X + 1, Y, C.mince[1]); F.px(X, Y - 1, C.mince[3]); } }
    }, { contour: false, shade: 0.25 });
    layer(P, (F) => { lump(F, 25, 12.6, 3.6, 1.9, C.kram, { seed: 133, spec: 0.85, wobble: 0.12 }); spr(F, 24, 10, ['.3.3', '2321'], pm(C.basil)); });
    layer(P, (F) => {   // en röd chilifrukt på duken
      for (let i = 0; i < 9; i++) { const x = 37 + i, y = Math.round(27 - Math.sin(i * 0.33) * 2.4); F.px(x, y, i > 6 ? C.paprikaR[1] : C.paprikaR[2]); F.px(x, y - 1, C.paprikaR[3]); if (i < 7) F.px(x, y + 1, C.paprikaR[1]); }
      F.px(37, 27, C.paprikaR[1]); spr(F, 34, 24, ['3...', '22..', '.12.'], pm(C.paprikaG));
    });
    FEET.push([42, 28.5, 5, 1.2]);
    return [[17, 10, 9], [27, 9, 8]];
  },
  kycklingris(P) {   // ris med persilja, stekt kyckling i blank sås med röd och grön paprika
    plate(P);
    layer(P, (F) => rice(F, 16, 19, 8.6, 4.8, 151));
    layer(P, (F) => { for (const [x, y] of [[13, 16], [17, 18], [15, 20], [19, 15]]) { F.px(x, y, C.dill[3]); F.px(x + 1, y, C.dill[2]); F.px(x, y + 1, C.dill[1]); } }, { contour: false, shade: 0 });
    for (const [x, y, k] of spots(30.5, 18.5, 6.6, 3.4, 7, 152, 1.6)) layer(P, (F) => {
      const X = Math.round(x), Y = Math.round(y);
      lump(F, X, Y, 3.2, 2.2, C.kyckling, { seed: 153 + k, spec: 0.84, flat: 1.2, lift: 0.06 });   // kycklingbit med stekrand
      F.px(X - 1, Y, C.skinn[1]); F.px(X, Y, C.skinn[2]); F.px(X + 1, Y + 1, C.skinn[1]);
    }, { shade: 0.3 });
    for (const [x, y, k] of spots(30.5, 18, 6, 3, 4, 158, 2)) layer(P, (F) => spr(F, Math.round(x) - 2, Math.round(y), ['.344', '22..'], pm(k & 1 ? C.paprikaG : C.paprikaR), k & 2), { contour: 'soft', shade: 0.25 });   // paprikastrimlor
    return [[14, 12, 8], [30, 11, 9]];
  },
  ugnskyckling(P) {   // gyllene kycklingklubba, potatisklyftor, citronklyfta, smör och timjan
    plate(P);
    layer(P, (F) => {   // klubban: benknopp längst ut, smalt skaft, tjock gyllene överdel
      for (const [x, y] of [[9, 23], [10, 25]]) lump(F, x, y, 1.7, 1.5, C.kram, { seed: x, spec: 0.8, rim: false });
      capsule(F, 11, 23.5, 1.4, 14, 22.5, 1.6, C.kram, { seed: 160, spec: 0, lift: 0.1 });
      capsule(F, 15, 22, 2.4, 21, 18.2, 5.6, C.skinn, { seed: 161, spec: 0.9, rough: 0.22, sy: 0.78 });
      for (const [x, y] of [[19, 16], [22, 19], [17, 20], [24, 17], [20, 21]]) { F.px(x, y, C.stekt[1]); F.px(x + 1, y, C.skinn[1]); }   // krispiga fläckar
      for (const [x, y] of [[18, 15], [16, 17]]) F.px(x, y, C.skinn[4]);
    });
    for (const [x, y, f] of [[31, 15, 0], [37, 17, 1], [30, 20, 1], [36, 22, 0]]) layer(P, (F) => {   // potatisklyftor: halvmånar med gyllene skal
      spr(F, x - 4, y - 2, ['..ssss..', '.sPPPPs.', 'sPpppppS', '.pppppS.'], { s: C.stekt[3], S: C.stekt[1], P: C.potatis[4], p: C.potatis[3] }, f);
      F.px(x - 1 + f, y, C.dill[2]);
    }, { shade: 0.3 });
    layer(P, (F) => spr(F, 32, 18, ['44', '32'], pm(C.smor)), { shade: 0.2 });
    layer(P, (F) => {   // citronklyfta och timjan
      spr(F, 21, 23, ['..yyy..', '.yYYYy.', 'wwwwwww', '.fffff.'], { y: C.citron[1], Y: C.citron[3], w: C.pith[3], f: C.citron[3] });
      spr(F, 13, 14, ['.3.3', '3231', '.1..'], pm(C.dill));
    });
    return [[16, 11, 9], [32, 11, 8]];
  },
  kycklingwrap(P) {   // två wraphalvor med grillränder: snittytan visar kyckling, tomat, sallad och ost
    plate(P);
    for (const [cx, cy, s] of [[17, 18, 1], [32, 20, -1]]) layer(P, (F) => {
      for (let k = 8; k >= 1; k--) lump(F, cx + s * k * 0.9, cy - k * 0.6, 5.2, 4.6, C.tortilla, { seed: cx + k, spec: 0, flat: 0.9 });
      for (let k = 2; k <= 8; k += 3) for (let j = -3; j <= 3; j++) F.px(Math.round(cx + s * (k * 0.9 + j * 0.3)), Math.round(cy - k * 0.6 - 3.2 + j * 0.2 + Math.abs(j) * 0.1), C.stekt[1]);   // grillränderna
      lump(F, cx, cy, 5.2, 4.6, C.tortilla, { seed: cx + 9, spec: 0, flat: 1.6, lift: 0.1 });
      lump(F, cx, cy, 4, 3.5, C.kyckling, { seed: cx + 1, spec: 0, flat: 1.4 });
      for (const [x, y, k] of spots(cx, cy, 3.2, 2.6, 9, cx + 2)) F.px(Math.round(x), Math.round(y), [C.tomat[2], C.sallad[3], C.ost[3], C.kyckling[4]][k % 4]);
      for (let a = 0; a < 22; a++) F.px(Math.round(cx + Math.cos(a / 3.4) * (0.8 + a * 0.15)), Math.round(cy + Math.sin(a / 3.4) * (0.7 + a * 0.13)), C.tortilla[3]);   // spiralen
    });
  },
  carbonara(P) {   // krämig spagetti med knaprig bacon, äggula, svartpeppar och ost
    plate(P);
    layer(P, (F) => nest(F, 24, 20, 13.4, 6, C.carb, 91, 3.4));
    for (const [x, y, k] of spots(24, 17.6, 10.5, 4.2, 11, 93, 2.6)) if (Math.hypot(x - 24, (y - 14.5) * 2) > 5) layer(P, (F) => bacon(F, Math.round(x) - 1, Math.round(y) - 1, k), { shade: 0.25 });
    layer(P, (F) => {   // äggulan i en liten grop mitt i
      lump(F, 24, 14.6, 3.4, 2.5, C.gula, { seed: 94, spec: 0.8, flat: 1.1, lift: 0.06 });
    });
    sprinkle(P, 24, 17.5, 10, 4, [PEPPAR, 0x4a3a3e], 16, 95);
    layer(P, (F) => { for (const [x, y] of spots(24, 17.5, 9.5, 3.8, 7, 96)) { F.px(Math.round(x), Math.round(y), C.parm[4]); F.px(Math.round(x) + 1, Math.round(y), C.parm[2]); } }, { contour: false, shade: 0.2 });
    return [[15, 11, 9], [32, 12, 8]];
  },
  bonchili(P) {   // grön skål: tomatröd bönchili med röda och vita bönor, paprika och koriander
    const S = bowl(P, 24, 15, 16, 5.6, 12, R5(0x3a8a5a), { inner: R5(0xe6e0cc) });
    surface(P, S, C.bchili, { seed: 141, rough: 0.2 });
    layer(P, (F) => {
      for (const [x, y, k] of spots(24, 14.6, 11.5, 3, 22, 142, 1)) {
        const X = Math.round(x), Y = Math.round(y);
        if (k % 4 === 3) kub(F, X, Y - 1, [C.paprikaY, C.paprikaG, C.paprikaR][k % 3]);
        else bona(F, X, Y, k % 4 === 1 ? C.bonaV : C.bonaR, k & 1);
      }
    }, { contour: false, shade: 0.25 });
    layer(P, (F) => { spr(F, 20, 11, ['.3.3', '2321', '.1..'], pm(C.basil)); spr(F, 29, 12, ['3.3', '232'], pm(C.basil)); });
    return [[18, 10, 9], [28, 9, 8]];
  },
  hempizza(P) {   // hel pizza på träbricka: smält ost, tomatsås, champinjoner och basilika – en bit utdragen
    board(P, 24, 20, 21, 9.4);
    layer(P, (F) => {
      const cx = 23, cy = 19, rx = 17.4, ry = 7.8;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, s = Math.hypot(nx, ny);
        if (s > 1) continue;
        const a = Math.atan2(ny, nx);
        let c;
        if (s > 0.82) {   // kanten: en rundad, gyllene ring med brända prickar
          const nr = clamp((s - 0.91) / 0.09, -1, 1);
          let v = 0.16 + 0.82 * Math.max(0, lit(Math.cos(a) * nr * 0.85, Math.sin(a) * nr * 0.85)) + (hash(x, y, 171) - 0.5) * 0.12;
          if (hash(x, y, 172) > 0.9) v -= 0.3;
          c = tone(C.pizzakant, v, x, y);
        } else {
          const n = vnoise(x * 0.32, y * 0.55, 173);
          if (n > 0.32) c = vnoise(x * 0.5, y * 0.9, 174) > 0.76 ? tone(C.stekt, 0.62, x, y) : tone(C.pizzaost, 0.45 + (n - 0.36) * 1.1 - nx * 0.1 - ny * 0.1, x, y);
          else c = tone(C.tomat, 0.4 + n * 0.5 - nx * 0.1, x, y);
          if (s > 0.76) c = tone(C.tomat, 0.3, x, y);   // såsen mot kanten
        }
        F.px(x, y, c);
      }
      for (const [x, y, k] of spots(cx, cy, 12, 4.8, 8, 175)) { svamp(F, Math.round(x) - 3, Math.round(y) - 2, k & 1); F.hl(Math.round(x) - 2, Math.round(y) + 2, 4, C.champ[1]); }
      for (const [x, y, k] of spots(cx, cy, 11, 4.4, 4, 176)) basil(F, Math.round(x), Math.round(y) - 1, k & 1);
      sprinkle(F, cx, cy, 12, 5, [0x4a7a2a, 0x5a3a20], 14, 177);
      // skären + en bit som är utdragen mot oss
      for (const ang of [-2.4, -1.2, 2.5]) for (let r = 0; r < 1; r += 0.06) F.px(Math.round(cx + Math.cos(ang) * r * rx), Math.round(cy + Math.sin(ang) * r * ry), C.tomat[0], 0.5);
      const copy = new Uint8ClampedArray(F.d), inW = (x, y) => { const a = Math.atan2((y + 0.5 - cy) / ry, (x + 0.5 - cx) / rx); return a > 0.42 && a < 1.32; };
      for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (inW(x, y)) F.d[(y * DW + x) * 4 + 3] = 0;
      for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
        const i = (y * DW + x) * 4;
        if (!inW(x, y) || !copy[i + 3]) continue;
        const X = x + 3, Y = y + 1; if (X >= DW || Y >= DH) continue;
        const j = (Y * DW + X) * 4; F.d[j] = copy[i]; F.d[j + 1] = copy[i + 1]; F.d[j + 2] = copy[i + 2]; F.d[j + 3] = 255;
      }
      for (const [x, y] of [[cx + 3, cy + 2], [cx + 4, cy + 2], [cx + 2, cy + 4], [cx + 3, cy + 4]]) F.px(Math.round(x), Math.round(y), C.pizzaost[3]);   // osttrådar
    });
    return [[16, 10, 8], [30, 10, 7]];
  },
  fiskpotatis(P) {   // ugnsbakad fiskfilé med citronskiva och dill i smör, kokt potatis bredvid
    plate(P);
    layer(P, (F) => lump(F, 20, 21.5, 10, 3.2, C.smor, { seed: 180, flat: 3, spec: 0.8, rim: false, wobble: 0.1, lift: 0.2 }), { shade: 0.1 });   // smält smör
    layer(P, (F) => {   // filén: en tjock skiva – gyllene ugnsyta ovanpå, vit flagig sida fram, smalare mot stjärten
      const ax = 9, ay = 17.5, bx = 30, by = 18.5, L = Math.hypot(bx - ax, by - ay);
      const inside = (x, y) => { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * (bx - ax) + py * (by - ay)) / (L * L), w = (-px * (by - ay) + py * (bx - ax)) / L; if (u < 0 || u > 1) return null; const W = 3.6 * Math.sqrt(1 - (2 * u - 1) ** 2) * (1 - Math.max(0, u - 0.4) * 0.6) + 0.6; return Math.abs(w) <= W ? { u, n: w / W } : null; };
      for (let y = 12; y < 26; y++) for (let x = 6; x < 33; x++) {
        const t = inside(x, y), sd = !t && inside(x, y - 2);
        if (sd) F.px(x, y, (x * 2 + y) % 5 === 0 ? C.fisk[1] : tone(C.fisk, 0.55 - (sd.u - 0.5) * 0.4, x, y));   // sidan med flagor
        else if (t) {
          let v = 0.5 + 0.4 * Math.max(0, lit(t.u * 2 - 1, t.n, 1.6)) + (hash(x, y, 181) - 0.5) * 0.1;
          let c = vnoise(x * 0.5, y * 0.9, 182) > 0.45 ? tone(C.fiskyta, v, x, y) : tone(C.fisk, v + 0.1, x, y);
          if ((x - Math.round(y * 1.5)) % 4 === 0 && t.n > -0.6) c = mul(c, 0.86);   // flaklinjer
          F.px(x, y, c);
        }
      }
    });
    layer(P, (F) => { lemonSlice(F, 16, 16.5, 3.8, 2.6); spr(F, 21, 14, ['3.3.3', '23232', '.1.1.'], pm(C.dill)); });
    for (const [x, y] of [[34, 16], [37, 20], [32, 21]]) layer(P, (F) => { lump(F, x, y, 3.4, 2.6, C.potatis, { seed: x + 182, spec: 0.88, flat: 1.1, lift: 0.16, gain: 0.7 }); F.px(x, y - 1, C.dill[2]); });
    return [[15, 11, 8], [33, 11, 7]];
  },
  svamprisotto(P) {   // djup tallrik med krämig risotto, gyllene champinjoner, parmesanflagor och persilja
    plate(P, 24, 20, 20, 9, { line: 0x3a8a5a, well: 0.52 });
    layer(P, (F) => {   // krämigt ris: en låg kulle med korn
      lump(F, 24, 19, 12.5, 5.4, C.risotto, { seed: 191, flat: 1.2, spec: 0, wobble: 0.08, rough: 0.1, gain: 0.5, lift: 0.18, rim: false });
      for (let k = 0; k < 70; k++) { const a = hash(k, 1, 192) * 6.283, r = Math.sqrt(hash(k, 2, 192)) * 0.88, x = Math.round(24 + Math.cos(a) * 12 * r), y = Math.round(19 + Math.sin(a) * 5 * r), l = lit(Math.cos(a) * r, Math.sin(a) * r, 1.5); F.px(x, y, C.risotto[l > 0.6 ? 4 : 3]); F.px(x + 1, y + 1, C.risotto[l > 0.6 ? 2 : 1]); }
    });
    for (const [x, y, k] of spots(24, 18, 8, 2.8, 6, 193, 1.2)) layer(P, (F) => svamp(F, Math.round(x) - 3, Math.round(y) - 2, k & 1), { contour: 'soft', shade: 0.3 });
    layer(P, (F) => { for (const [x, y] of spots(24, 18.5, 9.5, 3.8, 6, 194)) spr(F, Math.round(x), Math.round(y), ['443', '.32'], pm(C.parm)); });
    layer(P, (F) => { for (const [x, y] of spots(24, 18.5, 10, 4, 9, 195)) { F.px(Math.round(x), Math.round(y), C.basil[3]); F.px(Math.round(x) + 1, Math.round(y), C.basil[2]); F.px(Math.round(x), Math.round(y) + 1, C.basil[1]); } }, { contour: false, shade: 0.2 });
    return [[16, 11, 9], [31, 11, 8]];
  },
  wok(P) {   // svart wokpanna med skaft: paprika, morot och aubergine som knastrar på riset
    const S = bowl(P, 21, 14, 16.5, 6, 9, [0x14121c, 0x24222e, 0x3a3848, 0x585668, 0x8a8898], { inner: C.wokin, foot: false, rimW: 0.9 });
    layer(P, (F) => {   // skaftet: stål och sedan trä
      for (let i = 0; i < 11; i++) { const x = 37 + i, y = Math.round(13 - i * 0.45); const wood = i > 4; F.px(x, y, wood ? 0x8a5a34 : 0x4a4858); F.px(x, y + 1, wood ? 0x5a3420 : 0x24222e); F.px(x, y - 1, wood ? 0xb07a48 : 0x6a687a); }
    });
    layer(P, (F) => {   // blank sås i botten, riset syns i kanten
      surface(F, S, R5(0x8a4a1c), { seed: 200, rough: 0.2 });
      for (let k = 0; k < 16; k++) { const a = hash(k, 1, 201) * 6.283, x = Math.round(S.x + Math.cos(a) * S.rx * 0.85), y = Math.round(S.y + Math.sin(a) * S.ry * 0.8); F.px(x, y, C.ris[4]); F.px(x + 1, y, C.ris[2]); }
    }, { contour: false, shade: 0 });
    for (const [x, y, k] of spots(S.x, S.y - 0.5, S.rx * 0.8, S.ry * 0.85, 17, 202, 2.2)) layer(P, (F) => {
      const X = Math.round(x), Y = Math.round(y);
      switch (k % 4) {
        case 0: spr(F, X - 2, Y - 1, ['34444.', '.12221'], pm(k & 4 ? C.paprikaY : C.paprikaR), k & 1); break;   // paprikastrimla
        case 1: slice(F, X, Y, 2.2, 1.6, C.morot, [0, 0, 0, C.morot[4]], C.morot); break;                         // morotsslant
        case 2: spr(F, X - 1, Y - 1, ['ddd', 'fff', 'eee'], { d: C.aubergin[3], f: C.aubKott[4], e: C.aubKott[2] }); break;   // auberginetärning
        default: spr(F, X - 2, Y - 1, ['.344.', '1222.'], pm(C.paprikaG), k & 1);
      }
    }, { shade: 0.3 });
    sprinkle(P, 21, 13, 10, 3, [0xfff4d8, 0xf0e0b8], 12, 203);   // sesamfrön
    return [[14, 9, 8], [22, 7, 7], [29, 9, 7]];
  },
  guacamole(P) {   // lerskål med grov guacamole, tomat, rödlök och limeklyfta – tortillachips bredvid
    layer(P, (F) => {   // chipsen bakom skålen
      for (const [pts, s] of [[[[30, 13], [44, 12], [38, 22]], 211], [[[33, 18], [46, 20], [36, 27]], 212], [[[26, 22], [38, 21], [33, 30]], 213]]) tri(F, pts, C.chips, s);
    });
    const S = bowl(P, 18, 15, 13, 5, 11, R5(0xc06a34), { inner: R5(0x9a5a30) });
    surface(P, S, C.guac, { seed: 214, rough: 0.2, tex: (x, y) => (vnoise(x * 0.8, y * 1.3, 215) - 0.5) * 0.7 });
    layer(P, (F) => {
      for (const [x, y, k] of spots(S.x, S.y, S.rx * 0.8, S.ry * 0.8, 12, 216, 0.5)) { const X = Math.round(x), Y = Math.round(y); if (k % 3 === 0) { F.px(X, Y, C.tomat[2]); F.px(X + 1, Y, C.tomat[1]); F.px(X, Y - 1, C.tomat[3]); } else if (k % 3 === 1) { F.px(X, Y, C.rodlok[3]); F.px(X + 1, Y, C.rodlok[2]); } else F.px(X, Y, C.basil[3]); }
    }, { contour: false, shade: 0 });
    layer(P, (F) => { tri(F, [[20, 7], [27, 11], [21, 14]], C.chips, 217, 0.7); spr(F, 6, 10, ['.ggg.', 'gGGGg', 'wwfww'], { g: C.lime[1], G: C.lime[2], w: C.lime[4], f: C.lime[3] }); });
    layer(P, (F) => tri(F, [[34, 23], [45, 25], [38, 31]], C.chips, 218, 0.75));
    FEET.push([40, 28, 7, 2.5]);
  },
  appelkaka(P) {   // röd pajform: gyllene smultäcke över äppelklyftor – vaniljsåsen i en kanna bredvid
    const S = bowl(P, 19, 17, 16.5, 7.4, 5, R5(0xb83a2c), { inner: C.smula, rimW: 0.86, fluted: true, foot: false });
    layer(P, (F) => {   // smultäcket: knöliga, gyllene smulor med skuggor emellan
      for (let y = Math.floor(S.y - S.ry - 1); y <= Math.ceil(S.y + S.ry); y++) for (let x = Math.floor(S.x - S.rx); x <= Math.ceil(S.x + S.rx); x++) {
        const nx = (x + 0.5 - S.x) / S.rx, ny = (y + 0.5 - S.y) / S.ry;
        if (nx * nx + ny * ny > 1) continue;
        const n = vnoise(x * 0.55, y * 0.9, 221), l = lit(nx * 0.6, ny * 0.6, 1);
        F.px(x, y, n > 0.42 ? tone(C.smula, 0.36 + (n - 0.42) * 1.3 + 0.4 * l, x, y) : tone(C.smula, 0.12 + n * 0.3, x, y));
      }
      sprinkle(F, S.x, S.y, S.rx * 0.9, S.ry * 0.85, [0xfff6e0], 12, 225);   // florsocker
    });
    for (const [x, y, k] of spots(S.x, S.y - 0.5, S.rx * 0.62, S.ry * 0.6, 6, 224)) layer(P, (F) => spr(F, Math.round(x) - 3, Math.round(y) - 1, ['..ffe.', '.ffffe', 'gGGg..'], { f: C.applK[4], e: C.applK[2], G: C.applG[3], g: C.applG[1] }, k & 1), { contour: 'soft', shade: 0.3 });   // äppelklyftorna sticker upp
    layer(P, (F) => {   // vaniljsåskannan: vit kanna med pip, öra och blå rand
      const cx = 40, top = 16, bot = 28;
      for (let y = top; y <= bot; y++) for (let x = cx - 6; x <= cx + 6; x++) {
        const k = (y - top) / (bot - top), w = 2.8 + k * 1.8 - (k > 0.85 ? (k - 0.85) * 6 : 0), nx = (x + 0.5 - cx) / w;
        if (Math.abs(nx) > 1) continue;
        F.px(x, y, y === top + 3 || y === top + 4 ? (nx < -0.3 ? 0x7a9ad8 : 0x4a6ab8) : tone(C.kram, 0.2 + 0.8 * Math.max(0, lit(nx, 0.1, 0.9)), x, y));
      }
      for (let x = cx - 2; x <= cx + 2; x++) { F.px(x, top, C.kram[4]); F.px(x, top + 1, C.vanilj[x < cx ? 3 : 2]); }
      spr(F, cx - 5, top - 2, ['ww..', 'wvw.', '.vv.'], { w: C.kram[4], v: C.vanilj[3] });   // pipen med sås
      for (let y = top + 2; y < top + 9; y++) F.px(cx + 3 + (y > top + 3 && y < top + 8 ? 2 : 1), y, y < top + 5 ? C.kram[2] : C.kram[1]);   // örat
      F.px(cx - 4, top + 1, C.vanilj[2]); F.px(cx - 4, top + 2, C.vanilj[1]);   // en droppe vid pipen
    });
    FEET.push([42, 29, 5, 1.6]);
    return [[14, 9, 7], [25, 8, 7]];
  },
  tropisk(P) {   // turkos skål: ananas, melon, kiwi och granatäppelkärnor – och ett litet parasoll
    const S = bowl(P, 23, 15, 16, 5.6, 12, R5(0x2aa8a0), { inner: R5(0xe8f4ee) });
    surface(P, S, C.melonG, { base: 0.5, seed: 231 });
    layer(P, (F) => {   // parasollet (bakom frukten)
      for (let i = 0; i < 9; i++) F.px(31 - Math.round(i * 0.3), 4 + i, 0xe8d8b0);
      for (let y = 0; y < 5; y++) for (let x = -6; x <= 6; x++) { if (Math.abs(x) > 1.5 + y * 1.1) continue; F.px(32 + x, 1 + y, ((x + 6) >> 1) & 1 ? (y > 3 ? 0xc02a6a : 0xf0508a) : y > 3 ? 0xd8a010 : 0xf8d040); }
    }, { shade: 0 });
    for (const [x, y, k] of spots(23, 13.6, 11.5, 3.2, 13, 232, 3)) layer(P, (F) => {
      const X = Math.round(x), Y = Math.round(y);
      if (k % 3 === 0) spr(F, X - 2, Y - 2, ['4443', '3332', '3332', '2221'], pm(C.ananas));   // ananasbit
      else if (k % 3 === 1) lump(F, X, Y, 2.3, 2, k & 2 ? C.melon : C.melonG, { seed: k, spec: 0.85 });   // melonkula
      else kiwiSlice(F, X, Y, 3, 2.2);
    }, { shade: 0.2 });
    layer(P, (F) => { for (const [x, y] of spots(23, 13, 10, 3, 9, 233, 2)) { F.px(Math.round(x), Math.round(y), C.granat[2]); F.px(Math.round(x), Math.round(y) - 1, C.granat[4]); } }, { contour: false });
  },
  // ---- de åtta nya rätterna (rapportförslag s1, 22 dec) ----
  lasagne(P) {   // en tjock bit lasagne: lager av pasta, köttfärssås och mjölksås, gyllene ost med brynta fläckar på toppen
    plate(P);
    layer(P, (F) => lump(F, 31, 24, 7.5, 2.2, C.ragu, { seed: 241, flat: 2.5, spec: 0.85, wobble: 0.22, rim: false, lift: 0.12 }), { shade: 0.15 });   // såsen som runnit ut
    layer(P, (F) => {
      const x0 = 12, x1 = 31, yt = 9, yf = 15, yb = 25;
      const LAG = [1, 2, 3, 3, 1, 2, 3, 3, 2], pal = [C.pizzaost, C.kram, C.pasta, C.ragu];   // under osten: mjölksås, pasta, köttfärssås …
      const face = (x, y, v) => {
        const r = y - yf + Math.round(Math.sin(x * 0.8 + y * 0.3) * 0.55);
        const k = r < 2 ? 0 : LAG[Math.min(LAG.length - 1, r - 2)];
        let c = tone(pal[k], v + (hash(x, y, 242) - 0.5) * 0.16, x, y);
        if (k === 3 && hash(x, y, 243) > 0.72) c = C.mince[hash(x, y, 244) > 0.5 ? 1 : 2];   // färsbitar
        return c;
      };
      for (let y = yf; y <= yb; y++) for (let x = x0; x <= x1; x++) F.px(x, y, face(x, y, y === yb ? 0.28 : x === x0 ? 0.8 : 0.6 - (x - x0) * 0.008));   // snittytan fram
      for (let k = 1; k <= 3; k++) for (let y = yf - 2 * k; y <= yb - 2 * k; y++) F.px(x1 + k, y, face(x1 + k, y + 2 * k, 0.26));   // högra sidan i skugga
      for (let y = yt; y < yf; y++) {   // toppen: smält ost som lutar bakåt
        const o = (yf - y) * 0.5;
        for (let x = Math.round(x0 + o); x <= Math.round(x1 + o); x++) {
          const n = vnoise(x * 0.55, y * 0.95, 245), v = 0.56 - (x - x0) * 0.008 + (y === yt ? 0.3 : 0) + (x === Math.round(x0 + o) ? 0.2 : 0);
          F.px(x, y, n > 0.64 ? tone(C.stekt, 0.45 + (n - 0.64), x, y) : tone(C.pizzaost, v + (hash(x, y, 246) - 0.5) * 0.12, x, y));
        }
      }
      for (const [x, h] of [[15, 3], [21, 2], [27, 4]]) for (let j = 0; j < h; j++) F.px(x, yf + j, j === h - 1 ? C.pizzaost[2] : C.pizzaost[3]);   // osten rinner över kanten
    });
    layer(P, (F) => { basil(F, 20, 8); spr(F, 26, 10, ['.3', '21'], pm(C.basil)); });
    sprinkle(P, 23, 12, 7, 1.8, [0x5a7a2a, PEPPAR], 7, 247);
    return [[16, 7, 7], [29, 6, 6]];
  },
  tomatsoppa(P) {   // gräddvit skål med grön rand: len tomatsoppa med gräddsnurra och basilika – två skivor limpa bredvid
    layer(P, (F) => breadSlice(F, 37.5, 13, 4.4, 6.2, 0.36, 291));
    layer(P, (F) => breadSlice(F, 41, 20.5, 4.4, 6.2, 0.55, 292));
    FEET.push([42, 27, 5, 1.6]);
    const S = bowl(P, 19, 15, 15, 5.4, 12, R5(0xf2ead8), { inner: R5(0xf6f0e2), band: [0.2, 0.44, R5(0x3e8a3a)] });
    surface(P, S, C2.tsoppa, { seed: 293, rough: 0.05, base: 0.58 });
    for (let i = 0; i < 34; i++) { const a = 3 + i * 0.18, r = 0.5 + a * 0.34, x = Math.round(18 + Math.cos(a) * r * 1.6), y = Math.round(15 + Math.sin(a) * r * 0.5); P.px(x, y, Math.sin(a) < 0 ? C.kram[4] : C.kram[3]); }   // gräddsnurran
    layer(P, (F) => { basil(F, 22, 11); spr(F, 13, 13, ['.3', '21'], pm(C.basil)); });
    sprinkle(P, 19, 15, 8, 2.2, [PEPPAR], 4, 294);
    return [[13, 10, 9], [24, 9, 8]];
  },
  pyttipanna(P) {   // pyttipanna: gyllene potatistärningar, lök och bacon – ett stekt ägg på toppen och rödbetor bredvid
    plate(P);
    layer(P, (F) => lump(F, 22, 19.5, 13, 5.2, C2.pytt, { seed: 251, flat: 1.6, spec: 0, rough: 0.2, lift: 0.22, rim: false, wobble: 0.12 }), { shade: 0.2 });
    for (const [x, y, k] of spots(22, 18.8, 11.5, 4.4, 24, 252, 2.2)) layer(P, (F) => {
      const X = Math.round(x), Y = Math.round(y);
      if (k % 5 === 0) bacon(F, X - 1, Y - 1, k);
      else if (k % 5 === 1) spr(F, X - 1, Y - 1, ['43', '21'], pm(C2.lok));   // lök
      else spr(F, X - 2, Y - 2, S_KUB4, pm(k & 1 ? C.potatis : C2.pytt));      // potatistärning
    }, { contour: 'soft', shade: 0.25 });
    layer(P, (F) => {   // det stekta ägget: vitan med lite krispig kant, gulan blank
      lump(F, 23.5, 15, 7.2, 3.3, C.kram, { seed: 253, flat: 2, spec: 0.9, rim: false, wobble: 0.2, lift: 0.22 });
      for (const [x, y] of [[17, 15], [30, 14], [28, 17]]) F.px(x, y, C.stekt[3]);
      lump(F, 23, 14.4, 2.7, 2, C.gula, { seed: 254, spec: 0.78, lift: 0.08 });
    });
    for (const [x, y] of [[37, 20], [40, 22], [36, 23]]) layer(P, (F) => spr(F, x, y, S_KUB4, pm(C2.rodbeta)), { shade: 0.25 });   // rödbetor
    layer(P, (F) => { for (const [x, y] of [[13, 17], [30, 18], [18, 21], [27, 21]]) { F.px(x, y, C.dill[3]); F.px(x + 1, y, C.dill[1]); } }, { contour: false, shade: 0 });
    sprinkle(P, 23, 13.6, 4, 1.4, [PEPPAR], 3, 255);
    return [[14, 11, 8], [30, 10, 8]];
  },
  fiskgratang(P) {   // blå gratängform med öron: bubblig, gyllene ost över fisk och potatis – dill och en citronskiva
    layer(P, (F) => { for (const s of [-1, 1]) lump(F, 24 + s * 17.6, 16.5, 2.4, 1.4, C2.form, { seed: 260 + s, spec: 0.9, flat: 1.2, lift: 0.1 }); });   // öronen
    const S = bowl(P, 24, 15, 17, 7, 6, C2.form, { inner: C2.grat, rimW: 0.86, foot: false });
    layer(P, (F) => {   // ostytan: gyllene med brynta fläckar och små bubblor
      for (let y = Math.floor(S.y - S.ry); y <= Math.ceil(S.y + S.ry); y++) for (let x = Math.floor(S.x - S.rx); x <= Math.ceil(S.x + S.rx); x++) {
        const nx = (x + 0.5 - S.x) / S.rx, ny = (y + 0.5 - S.y) / S.ry;
        if (nx * nx + ny * ny > 1) continue;
        const n = vnoise(x * 0.55, y * 1.1, 261), l = lit(nx * 0.5, ny * 0.5, 1);
        let c = n > 0.56 ? tone(C.stekt, 0.3 + (n - 0.56) * 1.6, x, y) : tone(C2.grat, 0.32 + 0.42 * l + (hash(x, y, 262) - 0.5) * 0.12, x, y);
        if (n <= 0.56 && hash(x, y, 263) > 0.94) c = C2.grat[4];
        F.px(x, y, c);
      }
    }, { contour: false, shade: 0 });
    for (const [x, y, k] of spots(S.x, S.y, S.rx * 0.7, S.ry * 0.6, 6, 264)) layer(P, (F) => {   // potatisskivor och fiskbitar som tittar fram
      const X = Math.round(x), Y = Math.round(y);
      if (k & 1) spr(F, X - 2, Y - 1, ['.44.', '4332', '.21.'], pm(C.potatis));
      else spr(F, X - 2, Y - 1, ['.443', '4432', '.32.'], pm(C.fisk));
      F.px(X, Y - 1, C2.grat[3]);   // osten rinner över
    }, { contour: 'soft', shade: 0.25 });
    layer(P, (F) => lemonSlice(F, 31, 13.5, 3, 2));
    layer(P, (F) => { for (const [x, y] of [[20, 13], [26, 17], [17, 17], [35, 16], [24, 12]]) { F.px(x, y, C.dill[3]); F.px(x + 1, y, C.dill[1]); } }, { contour: false, shade: 0 });
    return [[15, 9, 8], [27, 8, 8]];
  },
  bananpannkakor(P) {   // en trave tjocka pannkakor med bananskivor, honung som rinner och ett myntablad
    plate(P);
    layer(P, (F) => {
      for (let i = 0; i < 5; i++) {   // fem tjocka pannkakor: ljus ovansida överst, brynt kant på varje
        const cy = 22 - i * 2.1, rx = 12 - (i & 1) * 0.4, ox = 24 + (i & 1 ? 0.5 : 0), top = i === 4;
        for (let y = Math.floor(cy - 5); y <= Math.ceil(cy + 5); y++) for (let x = Math.floor(ox - rx - 1); x <= Math.ceil(ox + rx + 1); x++) {
          const nx = (x + 0.5 - ox) / rx, ny = (y + 0.5 - cy) / 4.8, k = 1 + wob(Math.atan2(ny, nx), i * 3 + 7) * 0.025, d = (nx * nx + ny * ny) / (k * k);
          if (d > 1) continue;
          const s = Math.sqrt(d), edge = s > 0.8 && ny > -0.2;
          const v = edge ? 0.3 - nx * 0.1 + (s > 0.94 ? -0.12 : 0.06) : top ? 0.66 - nx * 0.12 - ny * 0.15 : 0.5;
          F.px(x, y, top && !edge && vnoise(x * 0.6, y, 301) > 0.72 ? tone(C.pannS, 0.62, x, y) : tone(edge ? C.pannS : C.pann, v, x, y));
        }
      }
    });
    layer(P, (F) => lump(F, 24, 12.6, 4.6, 1.9, C2.honung, { seed: 303, flat: 2, spec: 0.84, wobble: 0.16, rim: false, lift: 0.14 }), { shade: 0.15 });   // honungen i mitten
    for (const [x, y, f] of [[16, 12, 0], [19.5, 15, 1], [28.5, 15, 0], [32, 12, 1], [20.5, 10, 0], [28, 9.6, 1]]) layer(P, (F) => bananSlice(F, Math.round(x) - 2, Math.round(y) - 2, f), { shade: 0.3 });   // bananskivor
    layer(P, (F) => {   // honungen rinner över kanten
      for (const [x, y0, h] of [[30, 16, 5], [18, 17, 4], [25, 15, 3]]) for (let j = 0; j < h; j++) { F.px(x, y0 + j, j === h - 1 ? C2.honung[1] : C2.honung[2]); if (j < 2) F.px(x + 1, y0 + j, C2.honung[3]); }
    }, { contour: 'soft', shade: 0 });
    layer(P, (F) => spr(F, 23, 8, ['.34', '232', '1..'], pm(C.mynta)));
    return [[11, 12, 8]];
  },
  smoothiebowl(P) {   // skål i ljust trä: tjock lila smoothie med rader av banan, havregryn och bär – mynta överst
    const S = bowl(P, 24, 15, 18, 6.4, 11, C2.tra, { inner: C2.traIn, gloss: false, rimW: 0.88 });
    for (let y = 18; y <= 26; y++) for (let x = 8; x <= 40; x++) if (P.d[(y * DW + x) * 4 + 3] && Math.sin(y * 1.9 + Math.sin(x * 0.18) * 1.6) > 0.82) P.px(x, y, mix(P.get(x, y), C2.tra[0], 0.35));   // träets ådring
    surface(P, S, C2.acai, { seed: 311, rough: 0.12, base: 0.55 });
    for (const [x, y, k] of [[S.x - 10, S.y - 1.5, 0], [S.x - 8, S.y + 1.5, 1], [S.x - 5.5, S.y - 1, 0]]) layer(P, (F) => bananSlice(F, Math.round(x) - 2, Math.round(y) - 2, k), { shade: 0.3 });   // bananskivor
    layer(P, (F) => { for (const [x, y, k] of spots(S.x, S.y, 2.8, S.ry * 0.85, 14, 313)) { const X = Math.round(x), Y = Math.round(y); F.px(X, Y, C.grot[k & 1 ? 4 : 3]); F.px(X + 1, Y, C.grot[k & 1 ? 3 : 2]); } }, { contour: 'soft', shade: 0.3 });   // havregryn
    for (const [x, y, k] of spots(S.x + 8.5, S.y, 3.6, S.ry * 0.7, 6, 314)) layer(P, (F) => lump(F, Math.round(x), Math.round(y), 1.8, 1.6, k % 3 ? C.bla : C.hallon, { seed: k + 315, spec: 0.8 }));   // blåbär och hallon
    layer(P, (F) => spr(F, 23, 9, ['.34', '232', '1..'], pm(C.mynta)));
    sprinkle(P, 24, 15, 12, 2.6, [0x2a2028], 6, 316);   // chiafrön
  },
  kycklinggryta(P) {   // djup tallrik: krämig kycklinggryta med paprika bredvid en kulle ris med persilja
    plate(P, 24, 20, 20, 9, { line: 0xd0782a, well: 0.56 });
    layer(P, (F) => rice(F, 14, 18.5, 7.6, 4.4, 321));
    layer(P, (F) => { for (const [x, y] of [[11, 16], [15, 17], [13, 19], [17, 15]]) { F.px(x, y, C.dill[3]); F.px(x + 1, y, C.dill[2]); F.px(x, y + 1, C.dill[1]); } }, { contour: false, shade: 0 });
    layer(P, (F) => lump(F, 30, 20, 10.5, 4.6, C2.grytsas, { seed: 322, flat: 2.2, spec: 0.86, wobble: 0.14, rim: false, lift: 0.14, gain: 0.66 }), { shade: 0.2 });   // såsen
    for (const [x, y, k] of spots(30.5, 19.5, 6.6, 3, 6, 323, 1)) layer(P, (F) => {
      const X = Math.round(x), Y = Math.round(y);
      lump(F, X, Y, 2.7, 1.9, C2.kyckling, { seed: 324 + k, spec: 0.84, flat: 1.2, lift: 0.08 });
      F.px(X - 1, Y + 1, C2.grytsas[3]); F.px(X, Y + 1, C2.grytsas[2]);   // såsen över biten
    }, { shade: 0.3 });
    for (const [x, y, k] of spots(30.5, 19, 6, 2.8, 4, 325, 1.4)) layer(P, (F) => spr(F, Math.round(x) - 2, Math.round(y), ['.344', '22..'], pm(k & 1 ? C.paprikaG : C.paprikaR), k & 2), { contour: 'soft', shade: 0.25 });   // paprikastrimlor
    layer(P, (F) => { for (const [x, y] of [[26, 17], [34, 19], [29, 22]]) F.px(x, y, C2.grytsas[4]); }, { contour: false, shade: 0 });
    return [[13, 12, 8], [30, 11, 9]];
  },
  svampsoppa(P) {   // skifferblå skål: krämig svampsoppa med skivade champinjoner och persilja – två svampar på duken
    const S = bowl(P, 21, 15, 15.5, 5.4, 12, R5(0x56689a), { inner: R5(0xe8e4dc) });
    surface(P, S, C2.svsoppa, { seed: 331, rough: 0.1, tex: (x, y) => (vnoise(x * 0.6, y * 1.2, 332) - 0.5) * 0.3 });
    for (let i = 0; i < 36; i++) { const a = 3 + i * 0.19, r = 0.5 + a * 0.4, x = Math.round(23 + Math.cos(a) * r * 1.5), y = Math.round(15 + Math.sin(a) * r * 0.45); P.px(x, y, Math.sin(a) < 0 ? C.kram[4] : C.kram[3]); }   // gräddsnurran
    for (const [x, y, k] of spots(20, 14.4, 9, 2.6, 5, 333, 0.6)) layer(P, (F) => svamp(F, Math.round(x) - 3, Math.round(y) - 2, k & 1), { contour: 'soft', shade: 0.3 });
    layer(P, (F) => { for (const [x, y] of [[15, 14], [26, 13], [19, 16], [29, 15]]) { F.px(x, y, C.basil[3]); F.px(x + 1, y, C.basil[1]); } }, { contour: false, shade: 0 });
    sprinkle(P, 21, 15, 8, 2.2, [PEPPAR], 4, 334);
    for (const [x, y] of [[42, 20], [38, 26]]) layer(P, (F) => {   // hela champinjoner på duken: vit fot under en brun, rundad hatt
      for (let j = 1; j <= 3; j++) { F.px(x - 1, y + j, C.champK[4]); F.px(x, y + j, C.champK[3]); F.px(x + 1, y + j, C.champK[1]); }
      for (let yy = y - 3; yy <= y; yy++) for (let xx = x - 4; xx <= x + 4; xx++) {
        const nx = (xx - x) / 4.4, ny = (yy - y - 0.4) / 3.6;
        if (nx * nx + ny * ny > 1) continue;
        F.px(xx, yy, yy === y ? tone(C.champK, 0.35 - nx * 0.2, xx, yy) : tone(C.champ, 0.18 + 0.86 * Math.max(0, lit(nx, ny, 1)) + (hash(xx, yy, 335) - 0.5) * 0.1, xx, yy));
      }
    });
    FEET.push([42, 28, 5, 1.4]);
    return [[15, 10, 9], [26, 9, 8]];
  },
  _(P) { plate(P); layer(P, (F) => lump(F, 24, 18, 10, 4.6, C.potatis, { seed: 999 })); },
};

// den rutiga duken (röd/vit) bakom rätten – tygstruktur och ljus uppifrån vänster
function cloth(P) {
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    const bx = (x >> 2) & 1, by = (y >> 2) & 1;
    let c = bx && by ? 0xc4404a : bx || by ? 0xe89c9c : 0xfaf0e4;
    if (((x + y) & 1) && (bx || by)) c = mul(c, 0.96);   // vävens trådar
    const light = 0.05 - (x / DW) * 0.06 - (y / DH) * 0.06 + (bayer(x, y) - 0.5) * 0.04;
    P.px(x, y, light >= 0 ? mix(c, WARM, light * 2) : mix(c, PURP, -light * 1.6));
  }
}
// ================= garneringen (rapportförslag s5, «Garnera tallriken») =================
// Efter sista steget i köket väljer man en garnering som läggs ovanpå rätten; den senaste per recept
// sparas (Game.garnering) och syns i resultatrutan, på spisen och i receptboken. Målas som rätterna:
// upplysta klumpar med rampar, kontur mot maten och en liten skugga nedåt höger. s = storleken
// (1 på rätten, 2 på knapparna i köket – omritad i den större storleken, aldrig förstorad).
export const GARN = ['persilja', 'citron', 'bar', 'basilika'];
const okGarn = (k) => (GARN.includes(k) ? k : '');
const PERS = R5(0x5cb83a);   // persiljan: ljusare och gulare grön än basilikan
// var på rätten garneringen ligger (mitten, i rättens pixlar) – ovanpå maten, inte på kanten
const GARN_AT = {
  fruktsallad: [30, 10], omelett: [27, 13], ostmacka: [37, 18], pannkakor: [31, 12], grot: [22, 13], smoothie: [26, 10],
  pastapomodoro: [31, 13], potatissoppa: [28, 13], tacos: [35, 13], kottbullar: [21, 14], kottfarssas: [27, 12], chili: [20, 14],
  kycklingris: [20, 16], ugnskyckling: [27, 15], kycklingwrap: [24, 17], carbonara: [28, 15], bonchili: [22, 14], hempizza: [29, 18],
  fiskpotatis: [25, 17], svamprisotto: [27, 16], wok: [16, 14], guacamole: [14, 15], appelkaka: [16, 17], tropisk: [16, 13],
};
// ett spetsigt blad från (x0, y0) i vinkeln a (radianer), längd L och halva bredden W: välvt (ljus på
// den övre halvan, mörkare under), en mörk mittnerv och en blank prick nära basen
function leaf(P, x0, y0, a, L, W, pal, seed) {
  const ca = Math.cos(a), sa = Math.sin(a), R = L + W;
  for (let y = Math.floor(y0 - R); y <= Math.ceil(y0 + R); y++) for (let x = Math.floor(x0 - R); x <= Math.ceil(x0 + R); x++) {
    const dx = x + 0.5 - x0, dy = y + 0.5 - y0, u = (dx * ca + dy * sa) / L, v = -dx * sa + dy * ca;
    if (u < 0 || u > 1) continue;
    const w = W * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.75);
    if (Math.abs(v) > w + 0.15) continue;
    const up = v * Math.sign(-ca || 1) < 0;   // halvan som vetter mot ljuset (uppåt)
    let val = (up ? 0.72 : 0.42) - u * 0.12 + (hash(x, y, seed) - 0.5) * 0.12;
    if (Math.abs(v) < 0.5 && u > 0.12 && u < 0.85) val = 0.22;                   // mittnerven
    else if (up && u > 0.28 && u < 0.5 && Math.abs(v) > w * 0.35 && Math.abs(v) < w * 0.75) val = 0.97;   // glansen
    P.px(x, y, tone(pal, val, x, y));
  }
}
function drawGarn(P, kind, x, y, s = 1) {
  if (kind === 'persilja') {   // krusig persilja: fem små tussar på en kort stjälk
    for (let i = 0; i <= s + 1; i++) P.px(Math.round(x + 0.5 + i * 0.5), Math.round(y + 1.4 * s + i), C.dill[i ? 1 : 2]);
    for (const [dx, dy, r, k] of [[-1.9, 0.4, 1.25, 1], [1.8, 0.6, 1.2, 2], [-0.6, -1.2, 1.3, 3], [1, -1, 1.15, 5], [0.1, 0.9, 1.1, 4]]) lump(P, x + dx * s, y + dy * s, r * s, r * s * 0.9, PERS, { seed: 300 + k, spec: 0.84, rough: 0.35, wobble: s > 1 ? 0.25 : 0, lift: 0.12 });
  } else if (kind === 'citron') {   // en citronklyfta som ligger på sidan: fruktköttet uppåt, skalet i bågen under
    const rx = (s > 1 ? 3.3 : 3.7) * s, ry = (s > 1 ? 2.4 : 3) * s, top = y - ry * 0.45;
    for (let py = Math.floor(top); py <= Math.ceil(top + ry); py++) for (let px = Math.floor(x - rx); px <= Math.ceil(x + rx); px++) {
      const nx = (px + 0.5 - x) / rx, ny = (py + 0.5 - top) / ry, d = Math.hypot(nx, ny);
      if (ny < 0 || d > 1) continue;
      let c;
      if (d > 0.74) c = tone(C.citron, 0.62 - nx * 0.28 - ny * 0.25, px, py);   // skalet
      else if (d > 0.56) c = C.pith[3];                                          // den vita hinnan
      else c = tone(C.citron, 0.8 - nx * 0.15 + ((Math.round(Math.atan2(ny, nx) * (s > 1 ? 2.2 : 1.3)) & 1) ? 0.12 : -0.08), px, py);   // klyftorna
      if (py === Math.floor(top) && d <= 0.56) c = mix(c, WARM, 0.45);                  // den blanka snittytan
      P.px(px, py, c);
    }
  } else if (kind === 'bar') {      // ett hallon och två blåbär med ett myntablad
    lump(P, x + 1.4 * s, y - 1.5 * s, 1.5 * s, 0.9 * s, C.mynta, { seed: 311, spec: 0.8, lift: 0.1 });
    lump(P, x + 1.5 * s, y + 0.7 * s, 1.25 * s, 1.15 * s, C.bla, { seed: 312, spec: 0.82 });
    lump(P, x + 0.2 * s, y + 1.4 * s, 1.15 * s, 1.05 * s, C.bla, { seed: 313, spec: 0.82 });
    lump(P, x - 1.2 * s, y - 0.1 * s, 1.7 * s, 1.6 * s, C.hallon, { seed: 314, spec: 0.8, rough: 0.35 });
    if (s > 1) for (const [dx, dy] of [[-2, -1], [0, -1], [-1, 1], [-3, 1]]) P.px(Math.round(x - 1.2 * s + dx), Math.round(y + dy), C.hallon[4]);   // kärnorna
  } else if (kind === 'basilika') { // tre blanka, spetsiga basilikablad ur en punkt, med mittnerv
    const bx = x + 0.3 * s, by = y + 1.2 * s;
    leaf(P, bx, by, -2.6, 4.6 * s, 1.3 * s, C.basil, 321);   // bladet åt vänster
    leaf(P, bx, by, -0.55, 4.4 * s, 1.25 * s, C.basil, 322);  // bladet åt höger
    leaf(P, bx, by, -1.6, 4 * s, 1.2 * s, C.basil, 323);  // det lilla bladet rakt upp
  }
}
// garneringen som knappbild i köket (s = 2, med kontur) – en liten canvas med sin mittpunkt
export function garnIcon(kind) {
  const k = 'gi:' + kind;
  let cv = FOOD.get(k);
  if (cv) return cv;
  const P = new Pix(DW, DH);
  drawGarn(P, kind, 24, 16, 2);
  outline(P);
  const src = P.flush(), w = 22, h = 20;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(src, 24 - (w >> 1), 16 - (h >> 1), w, h, 0, 0, w, h);
  FOOD.set(k, cv);
  return cv;
}
// var garneringen ligger på rätten (för gnistorna i köket)
export const garnAt = (id) => GARN_AT[id] || [24, 15];

const DISH = new Map(), FOOD = new Map(), FOOTS = new Map();
// bara rätten (med sin tallrik/skål, utan duk) – köket lägger den på bänken när den är klar.
// garn = garneringen ovanpå (GARN), eller ingen
export function dishFood(id, garn = '') {
  garn = okGarn(garn);
  const key = garn ? id + ':' + garn : id;
  let cv = FOOD.get(key);
  if (cv) return cv;
  const food = new Pix(DW, DH);
  FEET = [];
  const ang = (DISHES[id] || DISHES._)(food) || [];
  if (garn) { const [gx, gy] = garnAt(id); layer(food, (F) => drawGarn(F, garn, gx, gy), { shade: 0.35 }); }
  outline(food);
  ang.forEach(([x, y, h], i) => steam(food, x, y, h, i * 2.1 + x));
  FOOTS.set(id, FEET);
  cv = food.flush();
  FOOD.set(key, cv);
  return cv;
}
export function dishCanvas(id, garn = '') {
  garn = okGarn(garn);
  const key = garn ? id + ':' + garn : id;
  let cv = DISH.get(key);
  if (cv) return cv;
  const food = dishFood(id, garn);
  const bg = new Pix(DW, DH);
  cloth(bg);
  // slagskuggan under kärlet: mjuk och dithrad, förskjuten nedåt höger (ljuset uppifrån vänster)
  for (const [cx, cy, rx, ry] of FOOTS.get(id) || []) { bg.ell(cx, cy, rx + 1.5, ry + 1.2, PURP, 0.34, 4); bg.ell(cx - 1, cy - 1, rx * 0.92, ry * 0.8, PURP, 0.22, 3); }
  cv = bg.flush();
  cv.getContext('2d').drawImage(food, 0, 0);
  DISH.set(key, cv);
  return cv;
}

// ================= spisen och boken =================
const ingChip = (g, id, n = 1) => { const r = ravaraOf(id), har = g.skafferi?.[id] | 0, have = har >= n; return `<span class="kok-ing ${have ? 'ok' : 'no'}" title="${esc(r?.name || id)}">${r?.icon || '?'} ${esc(r?.name || id)}${n > 1 ? ` ${Math.min(har, n)}/${n}` : have ? '' : ' ✗'}</span>`; };
const stars = (n) => '★'.repeat(kockStjarnor(n)) + '☆'.repeat(3 - kockStjarnor(n));
function bindDishes(dlg) {
  dlg.querySelectorAll('canvas[data-dish]').forEach((cv) => {
    const src = dishCanvas(cv.dataset.dish, cv.dataset.garn), x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, DW, DH, 0, 0, cv.width, cv.height);
  });
}
const dishTag = (id, s = 3, garn = '') => `<canvas class="kok-dish" data-dish="${id}"${garn ? ` data-garn="${garn}"` : ''} width="${DW * s}" height="${DH * s}"></canvas>`;
// ⭐ veckans recept (Pixelposten, game.js veckansRecept): märket på rätten och vad bonusen ger i dag
const VECKO_PROC = Math.round(VECKO_BONUS.fill * 100);
const veckoMarke = () => `<span class="kok-vecka" title="${esc($t`Veckans recept i Pixelposten: +${VECKO_PROC} % mätthet och +${VECKO_BONUS.glad} 😊, en gång om dagen.`)}">${$t('⭐ Veckans recept')}</span>`;
const veckoRad = (g, id) => `<div class="kok-vecka-rad">${g.veckoBonusKvar(id) ? $t`⭐ Laga den i dag: +${VECKO_PROC} % mätthet och +${VECKO_BONUS.glad} 😊 extra` : $t('⭐ Dagens extra är redan använd – i morgon kan du få den igen')}</div>`;

export function openKok(A, tab = 'laga') {
  const g = A.game;
  const duell = kdAktiv();   // 🏆 Kockduellen: en egen flik medan händelsen pågår
  if (tab === 'duell' && !duell) tab = 'laga';
  const tabs = `<div class="kok-tabs"><button class="av-tab ${tab === 'laga' ? 'on' : ''}" data-tab="laga">${$t('🍳 Spisen')}</button><button class="av-tab ${tab === 'bok' ? 'on' : ''}" data-tab="bok">${$t('📖 Receptboken')}</button>${duell ? `<button class="av-tab kd-tab ${tab === 'duell' ? 'on' : ''}" data-tab="duell">${$t('🏆 Kockduellen')}</button>` : ''}</div>`;
  let body;
  if (tab === 'duell') {
    body = `<div class="kok-top">${tabs}</div>${duellFlikHtml(A)}`;
  } else if (tab === 'laga') {
    const N = portionOf(A.kokN || 1).n;
    const known = RECEPT.filter((r) => g.knowsRecipe(r.id));
    const vid = g.veckansRecept?.id;
    known.sort((a, b) => g.missingFor(a.id, N).length - g.missingFor(b.id, N).length || (b.id === vid) - (a.id === vid));   // veckans recept först bland de lika lagningsbara
    const rows = known.map((r) => {
      const miss = g.missingFor(r.id, N), n = g.kockat?.[r.id] | 0, vecka = r.id === vid;
      return `<div class="kok-row ${miss.length ? '' : 'ready'}${vecka ? ' vecka' : ''}">${dishTag(r.id, 2, g.garnering?.[r.id])}
        <div class="kok-txt">${vecka ? veckoMarke() : ''}<b>${r.icon} ${esc(r.name)}</b> <span class="kok-stars" title="${$t`Kockvana: ${n} portioner`}">${stars(n)}</span>
          <div class="kok-ings">${r.ing.map((x) => ingChip(g, x, N)).join('')}</div>
          <small>${$t`${Math.round(r.min * portionOf(N).tid)} min · +${g.portionFill(r.id)} mätt`}${r.glad ? ` · +${r.glad} 😊` : ''}${r.energi ? ` · +${r.energi} ⚡` : ''}${N > 1 ? ` · ${$t`${N - 1} matlådor`}` : ''}</small>${vecka ? veckoRad(g, r.id) : ''}</div>
        <button class="btn btn-small ${miss.length ? '' : 'btn-go'}" data-laga="${r.id}" ${miss.length ? 'disabled' : ''}>${$t('🍳 Laga')}</button></div>`;
    }).join('');
    const unknown = RECEPT.length - known.length;
    const niva = g.kockNiva, nasta = KOCK_NIVA_P[niva];
    const chips = PORTIONER.map((p) => `<button class="lm-chip ${p.n === N ? 'on' : ''}" data-port="${p.n}">${p.icon} ${p.name}${p.n > 1 ? ` ×${p.n}` : ''}</button>`).join('');
    const kdRad = duell ? `<p class="kok-note kd-banner">${$t`🏆 <b>Kockduellen</b> pågår! Dagens rätt: ${esc(receptOf(dagensRatt())?.name || '')}`} <button class="btn btn-small btn-gold" data-tab="duell">${$t('Till duellen')}</button></p>` : '';
    body = `<div class="kok-top">${tabs}<div class="kok-port">${chips}</div></div>${kdRad}<p class="kok-note">👩‍🍳 ${$t`<b>${KOCK_TITLAR[niva - 1]}</b> – ${g.kockPortioner | 0} lagade portioner`}${nasta ? ` (${$t`${KOCK_TITLAR[niva]} vid ${nasta}`})` : ''}. ${N > 1 ? $t`${portionOf(N).name}: råvarorna ×${N}, en portion äter du direkt och resten blir matlådor i kylen.` : $t('Storkok och megakok blir matlådor i kylen.')}${unknown ? ` ${$t`<b>${unknown}</b> recept till står i receptboken.`}` : ''}</p><div class="kok-list">${rows || `<p>${$t('Läs ett recept i receptboken först!')}</p>`}</div>`;
  } else {
    const vid = g.veckansRecept?.id;
    const rows = RECEPT.map((r, i) => {
      const kan = g.knowsRecipe(r.id), n = g.kockat?.[r.id] | 0, vecka = r.id === vid;
      return `<div class="kok-page ${kan ? 'kan' : ''}${vecka ? ' vecka' : ''}"${vecka ? ' data-vecka' : ''}><div class="kok-pic">${dishTag(r.id, 3, kan ? g.garnering?.[r.id] : '')}<span class="kok-no">${$t`s. ${i + 1}`}</span></div>
        <div class="kok-txt">${vecka ? veckoMarke() : ''}<b>${r.icon} ${esc(r.name)}</b>${kan ? ` <span class="kok-stars">${stars(n)}</span>` : ''}
          <p>${esc(r.blurb)}</p>
          <div class="kok-ings">${r.ing.map((x) => ingChip(g, x)).join('')}</div>
          <small>${$t`${r.min} min vid spisen · +${r.fill} mätt`}${r.glad ? ` · +${r.glad} 😊` : ''}${r.energi ? ` · +${r.energi} ⚡` : ''}</small>
          ${vecka ? veckoRad(g, r.id) : ''}
          ${kan ? `<div class="kok-kan">${$t('✓ Du kan den')}${n ? ` – ${n === 1 ? $t`lagad ${n} gång` : $t`lagad ${n} gånger`}` : ''}</div>` : `<button class="btn btn-small btn-gold" data-las="${r.id}">${$t`📖 Läs och lär dig (${RECEPT_LAS_MIN} min)`}</button>`}</div></div>`;
    }).join('');
    body = `<div class="kok-top">${tabs}<p class="kok-note">${$t`📖 <b>Pixelstadens kokbok</b> – läs ett recept så kan du laga det vid spisen. Lagar du samma rätt ${KOCK_STEG[0]} och ${KOCK_STEG[1]} gånger blir den godare (★★, ★★★).`}${vid ? ` ${$t`⭐ Veckans recept i Pixelposten: <b>${esc(receptOf(vid)?.name || '')}</b> (s. ${RECEPT.findIndex((r) => r.id === vid) + 1}).`}` : ''}</p></div><div class="kok-book">${rows}</div>`;
  }
  const dlg = openModal(tab === 'laga' ? $t('🍳 Laga mat') : tab === 'duell' ? $t('🏆 Kockduellen') : $t('📖 Receptboken'), body, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
  dlg.classList.add('dlg-kok');
  bindDishes(dlg);
  dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { play('click'); openKok(A, b.dataset.tab); }));
  if (tab === 'duell') duellFlikKoppla(A, dlg);
  dlg.querySelectorAll('[data-las]').forEach((b) => (b.onclick = () => {
    const res = g.learnRecipe(b.dataset.las);
    if (!res.ok) { toast(res.msg, 'bad'); return; }
    play('ok');
    toast($t`📖 Nu kan du ${res.recipe.name.toLowerCase()}! Laga den vid spisen.`, 'good');
    openKok(A, 'bok');
  }));
  dlg.querySelectorAll('[data-port]').forEach((b) => (b.onclick = () => { A.kokN = +b.dataset.port; play('click'); openKok(A, 'laga'); }));
  // Laga: till köket (js/scenes/koket.js) – där guidar spelet steg för steg, Game.cook räknar när man är klar
  dlg.querySelectorAll('[data-laga]').forEach((b) => (b.onclick = () => {
    const N = portionOf(A.kokN || 1).n, chk = g.canCook(b.dataset.laga, N);
    if (!chk.ok) { play('fel'); toast(chk.msg, 'bad'); return; }
    play('ok');
    closeModal();
    A.kokPlan = { id: b.dataset.laga, n: N };
    A.go('koket');
  }));
  return dlg;
}
