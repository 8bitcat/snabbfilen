// FOODTRUCKENS STADSUTSIKT – det man ser genom luckan när trucken står i Downtown (Finanstorget med
// glasskraporna och tjuren) och i Förorten (skivhuset, parkeringen och busskuren). Ritas i samma nivå som
// parken (jobb-truck.js paintPark): platta ytor med en ramp på 3–5 toner, ljus uppifrån vänster,
// markskugga under allt som står på marken och kontur i en mörkare ton av grannfärgen. Stadens träd,
// lyktor, bänkar och caféset (propKit) och folk (drawPerson) ställs ut ovanpå.
// Allt målas EN gång per plats och ljusläge (jobb-truck.js cachar bilden).
//   paintTruckStad(P, plats, kvall) → canvas (P = Pix 384×216)
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { drawPerson, makeLookRich } from '../core/people.js';
import { drawCar } from '../core/bil-art.js';
import { propKit } from '../city/props.js';
import { graffiti } from '../city/facade-kit.js';
import { markVerktyg } from '../landet/karta.js';

const FW = 384, FH = 216, Y1 = 142;            // Y1: hyllans överkant + lite (resten skyms av disken)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- pennan (dag / kväll)
// På kvällen mörknar allt mot blått, utom det som lyser (fönster, skyltar, lyktor) – det ritas med raw.
function penOf(P, kvall) {
  const N = kvall ? (c) => mix(mul(c, 0.56), 0x16204a, 0.4) : (c) => c;
  const px = (x, y, c, a = 1) => P.px(x, y, N(c), a);
  const raw = (x, y, c, a = 1) => P.px(x, y, c, a);
  const rect = (x, y, w, h, c, a = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c, a); };
  const rawRect = (x, y, w, h, c, a = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) raw(x + i, y + j, c, a); };
  return {
    P, kvall, N, px, raw, rect, rawRect,
    hl: (x, y, w, c, a) => rect(x, y, w, 1, c, a),
    vl: (x, y, h, c, a) => rect(x, y, 1, h, c, a),
    shade: (x, y, f) => P.darken(x, y, 1, 1, f),
    ellipse(cx, cy, rx, ry, fn) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (t < 1) fn(x, y, t);
      }
    },
  };
}
// markskugga: platt, i två steg med Bayer-kant
function markskugga(pen, cx, cy, rx, ry, f = 0.7) {
  pen.ellipse(cx, cy, rx, ry, (x, y, t) => { if (t < 0.7 || bayer(x, y) < 0.5) pen.shade(x, y, t < 0.7 ? f : (1 + f) / 2); });
}

// ---------------------------------------------------------------- material (ljus → mörk står sist i namnet)
const GRANIT = [0x2a2a30, 0x3e3e46, 0x56565e, 0x72727a, 0x9a9aa2];
const TORG = [0x6c6860, 0x8a867c, 0xa6a296, 0xbebaae, 0xd6d2c6];
const KALK = [0x6e6250, 0x9a8c74, 0xbcae94, 0xd6caae, 0xece2c8];
const BORS = [0x5c5a56, 0x86827a, 0xaaa59a, 0xc8c3b6, 0xe4dfd2];
const BRONS = [0x2a1a10, 0x4a2e1a, 0x6e4826, 0x946634, 0xbc8a4a, 0xe2b874];
const BET = [0x5e5e5a, 0x7c7b74, 0x98968c, 0xb2b0a4, 0xcac8bc];
const SOCKEL = [0x3e3c38, 0x524f4a, 0x66635c, 0x7c7970];
const TEGEL = [0x5a2a20, 0x7a3a2a, 0x96482e, 0xae5a3a];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const ASF = [0x34363c, 0x3e4046, 0x484a51, 0x53555c];
const SKY_DAG = [0x5a9edc, 0x6aaae2, 0x80b8e8, 0x9cc8ee, 0xbcdaf2];
const SKY_GRA = [0x7c9cc4, 0x8aa8cc, 0x9cb6d4, 0xb0c4dc, 0xc6d4e4];
const SKY_NATT = [0x0c1430, 0x10193a, 0x152044, 0x1a284e, 0x223258];
const LJUS = [0xf6d88a, 0xf8e0a0, 0xf0c878];      // tända fönster (varmt)
const KONTOR = 0xdce6e0;                          // kontorsljus (kallt)

// små skyltbilder (6×5) på butikernas skyltar – bilder i stället för ord
const IKON = {
  kopp: ['.#.#..', '......', '#####.', '######', '.###..'],
  giffel: ['..##..', '.####.', '######', '##..##', '#....#'],
  diamant: ['.####.', '######', '.####.', '..##..', '......'],
  pizza: ['######', '#.##.#', '.####.', '..##..', '..#...'],
  buss: ['######', '#.##.#', '######', '######', '.#..#.'],
};
function ikon(pen, namn, x, y, c, lyser = false) {
  IKON[namn].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') (lyser ? pen.raw : pen.px)(x + i, y + j, c); });
}

// ---------------------------------------------------------------- himlen och staden långt bort
function himmel(pen, H, dag, moln) {
  const pal = pen.kvall ? SKY_NATT : dag;
  for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) pen.raw(x, y, pal[clamp(Math.floor((y / H) * 5 + (bayer(x, y) - 0.5) * 0.4), 0, 4)]);
  if (pen.kvall) {
    for (let y = 0; y < H - 10; y++) for (let x = 0; x < FW; x++) { const h = hash(x, y, 77); if (h > 0.9975) pen.raw(x, y, h > 0.9993 ? 0xf4f6ff : 0x9aa8d0); }
    return;
  }
  // moln: runda bollar, ljus ovansida, platt skuggad undersida (som parken)
  for (const [cx, cy, w] of moln) {
    const balls = [[-w * 0.55, 2, w * 0.38], [0, -2, w * 0.5], [w * 0.5, 1, w * 0.36], [w * 0.2, -4, w * 0.3]];
    for (let y = cy - 16; y < cy + 6; y++) for (let x = cx - w - 4; x < cx + w + 4; x++) {
      let best = 9, by = 0;
      for (const [bx, bby, r] of balls) { const t = Math.hypot((x - cx - bx) / r, (y - cy - bby) / (r * 0.62)); if (t < best) { best = t; by = (y - cy - bby) / (r * 0.62) + (x - cx - bx) / r * 0.4; } }
      if (best >= 1 || y > cy + 4) continue;
      pen.raw(x, y, y >= cy + 3 ? 0xc8d8ea : by < -0.35 ? 0xfff8ec : by < 0.3 ? 0xeef2f6 : 0xd8e4f0);
    }
  }
}
// disiga hus långt bort, med små fönsterprickar (tända på kvällen)
function fjarran(pen, H, seed, maxH, minH = 16) {
  const D = pen.kvall ? [0x2c3c64, 0x26345a, 0x202c4e, 0x34446c] : [0xc4d4e4, 0xb0c4d8, 0x9cb4ca, 0xd4e0ec];
  for (let i = 0, x = -6; x < FW; i++) {
    const w = 12 + Math.round(hash(i, 1, seed) * 18), h = minH + Math.round(hash(i, 2, seed) * maxH), top = H - h;
    for (let y = top; y < H; y++) for (let xx = x; xx < x + w; xx++) {
      const lx = xx - x, ly = y - top;
      let c = lx < 2 ? D[0] : lx > w - 4 ? D[2] : D[1];
      if (ly === 0) c = D[3];
      else if (ly > 2 && ly % 3 === 1 && lx % 3 === 1 && lx > 1 && lx < w - 2) {
        if (pen.kvall && hash(xx, y, seed + 5) > 0.6) { pen.raw(xx, y, 0xd8bc74); continue; }
        c = D[2];
      }
      pen.raw(xx, y, c);
    }
    if (h > maxH * 0.7 + minH) for (let y = top - 7; y < top; y++) pen.raw(x + (w >> 1), y, D[2]);   // antennen
    x += w + 1 + Math.round(hash(i, 3, seed) * 4);
  }
}

// ================================================================= DOWNTOWN – Finanstorget
const DT = { base: 92, bx: 246, py: 118 };      // husens fot, tjurens sockel (mitt, framkant)

// glasfasad: spröjs och bjälklag i aluminium, glaset speglar himlen i toner (ljusare upptill, ett
// speglat grannhus nertill till vänster, ett diagonalt glansband och ett moln), persienner här och var.
// Kvällstid är glaset mörkt och kontoren lyser.
function glasTorn(pen, x0, x1, top, base, o) {
  const { glas, ram, kol = 6, van = 7, sida = 6, seed = 1 } = o;
  const fx1 = x1 - sida, H = base - top;
  for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) {
    const side = x >= fx1, lx = side ? x - fx1 : x - x0, ly = y - top, kw = side ? 3 : kol;
    const fl = ly % van, col = Math.floor(lx / kw) + (side ? 60 : 0), flo = Math.floor(ly / van);
    if (fl === 0) { pen.px(x, y, side ? ram[1] : ram[2]); continue; }
    if (fl === 1 || lx % kw === 0) { pen.px(x, y, side ? ram[0] : lx % kw === 0 && fl === 1 ? ram[0] : ram[1]); continue; }
    if (pen.kvall) {
      const on = hash(col >> 1, flo, seed) > 0.48;
      if (on) pen.raw(x, y, fl === 2 ? 0xc8a868 : hash(col >> 2, flo, seed + 1) > 0.35 ? LJUS[0] : KONTOR);
      else pen.raw(x, y, side ? 0x0a1022 : (((lx + ly + seed * 7) % 50) + 50) % 50 < 4 ? 0x1e2a4a : 0x111a34);
      continue;
    }
    let i = ly < H * 0.28 ? 3 : ly < H * 0.62 ? 2 : 1;
    if (!side && lx < (fx1 - x0) * 0.5 && ly > H * 0.5 + ((Math.floor(lx / kol) * 7) % 3) * van) i -= 1;   // speglat grannhus
    const d = (((lx + Math.floor(ly * 0.8) + seed * 17) % 64) + 64) % 64;
    if (d < 8) i += 1;
    if (d < 3) i += 1;
    if (o.moln && Math.hypot((lx - o.moln[0]) / o.moln[2], (ly - o.moln[1]) / (o.moln[2] * 0.4)) < 1) i = 4;
    if (side) i -= 2;
    let c = glas[clamp(i, 0, 4)];
    if (!side && hash(col, flo, seed + 2) > 0.86 && fl < 4) c = fl === 2 ? 0xd8d4c8 : 0xb4ae9e;   // persienner
    pen.px(x, y, c);
  }
}
// taket på ett glastorn: krön i aluminium, teknikvåning med galler, antenn med flyghinderljus
function tornKrona(pen, x0, x1, top, o) {
  const { ram, sida = 6, mast = 0 } = o;
  for (let x = x0; x < x1; x++) { const s = x >= x1 - sida; pen.px(x, top - 3, s ? ram[1] : ram[2]); pen.px(x, top - 2, s ? ram[0] : ram[1]); pen.px(x, top - 1, ram[0]); }
  const t0 = x0 + 8, t1 = x1 - sida - 10;
  for (let y = top - 10; y < top - 3; y++) for (let x = t0; x < t1; x++) {
    const ly = y - (top - 10);
    let c = ly === 0 ? STAL[4] : (ly & 1) ? STAL[2] : STAL[3];
    if (x === t0) c = STAL[4]; else if (x >= t1 - 2) c = STAL[1];
    pen.px(x, y, c);
  }
  if (mast) {
    const mx = t0 + mast;
    for (let y = top - 26; y < top - 10; y++) { pen.px(mx, y, STAL[3]); pen.px(mx + 1, y, STAL[1]); }
    for (const y of [top - 20, top - 15]) { pen.px(mx - 1, y, STAL[2]); pen.px(mx + 2, y, STAL[1]); }
    pen.raw(mx, top - 27, pen.kvall ? 0xff4a3a : 0xa82a24); if (pen.kvall) pen.raw(mx + 1, top - 27, 0xff8a6a);
  }
}
// tornens entréplan: stenpelare, höga glas in mot lobbyn, karuselldörr med skärmtak
function lobby(pen, x0, x1, base, o = {}) {
  const y0 = base - 18, cx = o.dorr ?? ((x0 + x1) >> 1), S = GRANIT;
  for (let x = x0; x < x1; x++) { pen.px(x, y0, S[4]); pen.px(x, y0 + 1, S[3]); pen.px(x, y0 + 2, S[2]); pen.px(x, base - 1, S[0]); }
  for (let y = y0 + 3; y < base - 1; y++) for (let x = x0; x < x1; x++) {
    const lx = x - x0, p = lx % 12, j = y - y0 - 3;
    if (p < 3) { pen.px(x, y, S[[4, 3, 1][p]]); continue; }
    if (pen.kvall) { pen.raw(x, y, j > 11 ? 0xc8a470 : (p === 3 || j === 0) ? 0xd8b878 : 0xf2d698); continue; }
    let c = j < 3 ? 0x8aaccc : 0x52729a;
    if ((((p * 2 - j) % 12) + 12) % 12 < 2) c = 0xa8c4dc;
    if (j > 10 && (p === 5 || p === 9) && hash(lx >> 3, 1, 4) > 0.4) c = 0x3a6a34;    // krukväxter i lobbyn
    pen.px(x, y, c);
  }
  // karusellen: valv, glasblad och mörk trumma
  for (let y = y0 + 4; y < base - 1; y++) for (let x = cx - 6; x <= cx + 6; x++) {
    const dx = x - cx, j = y - y0 - 4;
    if (j < 2 && Math.abs(dx) > 5 - j * 2) continue;
    let c = Math.abs(dx) === 6 ? STAL[3] : j === 0 ? STAL[4] : (dx + 7) % 4 === 0 ? STAL[2] : pen.kvall ? 0x6a5a40 : 0x2a3644;
    if (pen.kvall && Math.abs(dx) < 6 && (dx + 7) % 4 !== 0 && j > 0) { pen.raw(x, y, 0xe8c888); continue; }
    pen.px(x, y, c);
  }
  // skärmtaket
  for (let x = cx - 12; x <= cx + 12; x++) { pen.px(x, y0 + 3, STAL[4]); pen.px(x, y0 + 4, STAL[1]); pen.shade(x, y0 + 5, 0.72); }
}
// en butik i bottenvåningen: fasadband, skylt med bild, randig markis med flikar, skyltfönster och dörr
function butik(pen, x0, x1, base, o) {
  const gh = o.gh || 18, y0 = base - gh, V = o.vagg, [m1, m2] = o.markis;
  for (let y = y0; y < base; y++) for (let x = x0; x < x1; x++) pen.px(x, y, y === y0 ? V[2] : x === x0 ? V[2] : x === x1 - 1 ? V[0] : V[1]);
  // skylten
  const sx = ((x0 + x1) >> 1) - 7, sy = y0 + 1;
  pen.rect(sx, sy, 14, 7, o.skylt); pen.hl(sx, sy, 14, mix(o.skylt, 0xffffff, 0.3)); pen.hl(sx, sy + 6, 14, mul(o.skylt, 0.6));
  pen.vl(sx - 1, sy, 7, mul(o.skylt, 0.45)); pen.vl(sx + 14, sy, 7, mul(o.skylt, 0.45));
  ikon(pen, o.ikon, sx + 4, sy + 1, o.ikonC, pen.kvall);
  // markisen: fyra rader ränder (mörkast där den sitter fast), flikar och skugga ned på fönstret
  const ay = y0 + 8;
  for (let r = 0; r < 4; r++) for (let x = x0 + 1; x < x1 - 1; x++) {
    const s = Math.floor((x - x0 + 1) / 3) & 1;
    const c = s ? m1 : m2;
    pen.px(x, ay + r, r === 0 ? mul(c, 0.72) : r === 3 ? mul(c, 0.9) : x === x0 + 1 ? mix(c, 0xffffff, 0.2) : c);
  }
  for (let x = x0 + 1; x < x1 - 1; x++) {
    const s = Math.floor((x - x0 + 1) / 3) & 1, k = (x - x0 + 1) % 3;
    if (k !== 2) pen.px(x, ay + 4, mul(s ? m1 : m2, 0.82));
    if (k === 1) pen.px(x, ay + 5, mul(s ? m1 : m2, 0.7));
  }
  // skyltfönster och dörr
  const wy = ay + 5, dx0 = o.dorr === 'v' ? x0 + 3 : x1 - 9;
  for (let y = wy; y < base - 1; y++) for (let x = x0 + 2; x < x1 - 2; x++) {
    const j = y - wy, inDoor = x >= dx0 && x < dx0 + 6;
    if (x === x0 + 2 || x === x1 - 3 || x === dx0 - 1 || x === dx0 + 6) { pen.px(x, y, V[0]); continue; }
    if (inDoor) {
      if (x === dx0 || x === dx0 + 5) pen.px(x, y, STAL[2]);
      else if (pen.kvall) pen.raw(x, y, 0xe8c27a);
      else pen.px(x, y, j < 2 ? 0x6a8ab0 : 0x3a4a62);
      if (x === dx0 + 4 && j === 4) pen.px(x, y, STAL[4]);
      continue;
    }
    // varorna innanför: en hylla med färgprickar och en disk
    const vara = j === 3 && hash(x, 3, o.seed || 1) > 0.35 ? [0xd8483a, 0xf0c040, 0x5aa04a, 0xf4f0e4, 0x8a5a3a][(hash(x, 4, o.seed || 1) * 5) | 0] : 0;
    if (pen.kvall) { pen.raw(x, y, vara ? mul(vara, 0.85) : j === 4 ? 0xb89058 : j > 4 ? 0xd8b070 : 0xf6dc9c); continue; }
    let c = j < 2 ? 0x8aaccc : 0x587a9e;
    if (vara && j === 3) c = mix(vara, 0x587a9e, 0.35);
    if (j === 4) c = 0x46607e;
    if ((((x - j * 2) % 13) + 13) % 13 < 2 && j < 3) c = 0xb8d0e4;
    pen.px(x, y, c);
  }
  for (let y = wy; y < wy + 2; y++) for (let x = x0 + 2; x < x1 - 2; x++) if ((x - x0 + 1) % 3 !== 1 || y > wy) pen.shade(x, y, 0.78);   // markisens skugga
  for (let x = x0; x < x1; x++) pen.px(x, base - 1, V[0]);
}
// stenhuset (kalksten): kopparklätt mansardtak med takkupor, takkrön med tandsnitt, fönster med
// omfattning, fönsterbleck och frontoner på första våningen, kantpilastrar
function stenhus(pen, x0, x1, top, base, o) {
  const S = KALK, VAN = 11, BAY = 12, gh = 18, fb = base - gh;
  // mansardtaket
  const TAK = [0x2a5a4c, 0x3a7462, 0x52927c, 0x7cb8a0];
  for (let y = top - 8; y < top; y++) {
    const r = y - (top - 8), in0 = x0 + 8 - r, in1 = x1 - 8 + r;
    for (let x = in0; x < in1; x++) pen.px(x, y, r === 0 ? TAK[3] : x === in0 ? TAK[3] : x >= in1 - 2 ? TAK[0] : ((x - in0) % 4 === 0 ? TAK[1] : TAK[2]));
  }
  for (let b = 1; b < Math.floor((x1 - x0) / BAY) - 1; b += 2) {     // takkupor
    const kx = x0 + 4 + b * BAY;
    pen.rect(kx - 1, top - 7, 7, 6, TAK[3]); pen.vl(kx + 5, top - 7, 6, TAK[0]);
    pen.hl(kx, top - 8, 5, TAK[3]); pen.px(kx + 2, top - 9, TAK[3]);
    if (pen.kvall && hash(b, 9, 41) > 0.5) pen.rawRect(kx, top - 6, 4, 4, LJUS[1]); else pen.rect(kx, top - 6, 4, 4, 0x3e5878);
    pen.hl(kx, top - 6, 4, 0x9ab8d4);
  }
  // takkrönet
  for (let x = x0 - 1; x <= x1; x++) {
    pen.px(x, top, S[4]); pen.px(x, top + 1, S[3]);
    pen.px(x, top + 2, (x - x0) % 3 === 0 ? S[1] : S[4]);
    pen.px(x, top + 3, S[2]); pen.px(x, top + 4, S[1]);
  }
  // fasaden med kvaderfogar och pilastrar
  for (let y = top + 5; y < fb; y++) for (let x = x0; x < x1; x++) {
    const ly = y - top - 5, lx = x - x0, row = Math.floor(ly / 5);
    let c = S[3];
    if (ly % 5 === 4) c = S[2];
    else if ((lx + (row & 1) * 6) % 12 === 0) c = S[2];
    if (lx < 3) c = lx === 0 ? S[4] : ly % 5 === 4 ? S[3] : S[4];
    else if (x1 - x <= 3) c = x1 - x === 1 ? S[1] : S[2];
    if (ly === 0) c = mul(c, 0.86);                      // krönets skugga på fasaden
    pen.px(x, y, c);
  }
  // fönstren
  const nb = Math.floor((x1 - x0 - 6) / BAY);
  for (let f = 0; (f + 1) * VAN + top + 6 <= fb; f++) for (let b = 0; b < nb; b++) {
    const wx = x0 + 5 + b * BAY + ((x1 - x0 - 6 - nb * BAY) >> 1), wy = top + 9 + f * VAN, sd = (f * 17 + b) | 0;
    if (f === 0) { for (let r = 0; r < 3; r++) for (let i = 2 - r; i < 8 - 2 + r - 1 + 1; i++) pen.px(wx - 1 + i, wy - 4 + r, r === 2 ? S[2] : i <= 3 ? S[4] : S[3]); }
    else { pen.hl(wx - 1, wy - 2, 8, S[4]); pen.px(wx + 2, wy - 3, S[4]); pen.px(wx + 3, wy - 3, S[4]); }
    pen.hl(wx - 1, wy - 1, 8, S[1]); pen.vl(wx - 1, wy, 7, S[1]);                     // omfattningens skugga
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) {
      const X = wx + i, Y = wy + j;
      if (i === 0 || i === 5 || j === 0 || j === 6 || i === 3 || j === 2) { pen.px(X, Y, 0xe8e2d4); continue; }
      if (pen.kvall) {
        const on = hash(b, f, 33) > 0.42;
        if (on) pen.raw(X, Y, (i === 1 && hash(b, f, 34) > 0.5) ? 0xb06a40 : LJUS[hash(b, f, 35) > 0.5 ? 0 : 2]);
        else pen.px(X, Y, 0x1c2a44);
        continue;
      }
      let c = j < 2 ? 0x9abcd8 : 0x50709a;
      if ((i - j + sd) % 6 === 0 && j > 2) c = 0x88a8c8;
      pen.px(X, Y, c);
    }
    pen.hl(wx - 1, wy + 7, 8, S[4]); pen.hl(wx, wy + 8, 7, S[1]);                       // fönsterbleck + skugga
    if (f === 1 && hash(b, 5, 9) > 0.45) { for (let i = 0; i < 6; i++) pen.px(wx + i, wy + 6, [0x3a7a34, 0xd8483a, 0x5a9a42, 0xf0c040][(i + b) & 3]); }   // blomlåda
  }
}
// tornet med fönsterband: aluminiumpaneler och glasband som speglar himlen, glänsande krön med en rund emblem
function bandTorn(pen, x0, x1, top, base, o) {
  const { glas, pan, van = 7, sida = 5, seed = 3 } = o, fx1 = x1 - sida, H = base - top;
  for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) {
    const side = x >= fx1, lx = side ? x - fx1 : x - x0, ly = y - top, fl = ly % van, flo = Math.floor(ly / van);
    if (fl < 3) { const c = fl === 0 ? pan[2] : pan[1]; pen.px(x, y, side ? mul(c, 0.7) : c); continue; }
    const seg = Math.floor(lx / 8) + (side ? 40 : 0);
    if (lx % 8 === 0 && !side) { pen.px(x, y, glas[0]); continue; }
    if (pen.kvall) {
      if (hash(seg, flo, seed) > 0.45 && !side) pen.raw(x, y, fl === 3 ? 0xc8a868 : hash(seg >> 1, flo, seed + 2) > 0.4 ? KONTOR : LJUS[0]);
      else pen.raw(x, y, side ? 0x0a1022 : 0x101a32);
      continue;
    }
    let i = ly < H * 0.35 ? 3 : 2;
    if (fl === 3) i -= 1;                                // panelens skugga på glaset
    const d = (((lx * 2 + ly + seed * 11) % 70) + 70) % 70;
    if (d < 9) i += 1;
    if (side) i -= 2;
    pen.px(x, y, glas[clamp(i, 0, 4)]);
  }
  // krönet: två avtrappningar och emblemet
  const cx = (x0 + fx1) >> 1;
  for (const [w, h, y] of [[x1 - x0 - 10, 4, top - 4], [x1 - x0 - 26, 5, top - 9]]) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = cx - (w >> 1) + i; pen.px(x, y + j, j === 0 ? pan[2] : i < 2 ? pan[2] : i >= w - 3 ? pan[0] : pan[1]); }
  }
  pen.ellipse(cx, top - 14, 4.5, 4.5, (x, y, t) => {
    const l = -(x + 0.5 - cx) / 4.5 * 0.5 - (y + 0.5 - (top - 14)) / 4.5 * 0.8;
    if (pen.kvall) pen.raw(x, y, t > 0.7 ? 0x40c8b8 : t < 0.35 ? 0xf6f0c8 : 0xa0ecdc);
    else pen.px(x, y, t > 0.72 ? (l > 0 ? 0xf0d070 : 0xa87a28) : l > 0.3 ? 0x7ad8c8 : 0x3a9a8a);
  });
}
// Börsen: tempelgavel med relief, takkrön, fris, sex kolonner med kannelyr, porten i bronz och trappan
function borsen(pen, x0, x1, top, base) {
  const S = BORS, w = x1 - x0, cx = x0 + (w >> 1);
  // gaveln
  for (let y = top; y < top + 11; y++) {
    const hw = Math.round(((y - top) / 10) * (w / 2 - 1));
    for (let x = cx - hw; x <= cx + hw; x++) {
      const e = x - (cx - hw), r = (cx + hw) - x;
      pen.px(x, y, e < 2 ? S[4] : r < 2 ? S[1] : y >= top + 9 ? S[3] : S[2]);
    }
  }
  pen.ellipse(cx, top + 7, 4, 2.6, (x, y) => { const l = -(x + 0.5 - cx) * 0.5 - (y + 0.5 - top - 7) * 0.9; pen.px(x, y, l > 0.6 ? S[4] : l > -0.6 ? S[3] : S[1]); });
  for (const dx of [-14, 14]) { pen.hl(cx + dx - 3, top + 8, 6, S[3]); pen.px(cx + dx - 2, top + 7, S[4]); pen.px(cx + dx + 1, top + 7, S[3]); }
  // takkrön med tandsnitt, fris med rosetter, arkitrav
  const yk = top + 11;
  for (let x = x0 - 2; x <= x1 + 1; x++) {
    pen.px(x, yk, S[4]); pen.px(x, yk + 1, (x - x0) % 3 === 0 ? S[1] : S[4]); pen.px(x, yk + 2, S[3]); pen.px(x, yk + 3, S[1]);
  }
  for (let y = yk + 4; y < yk + 9; y++) for (let x = x0; x < x1; x++) pen.px(x, y, x - x0 < 2 ? S[4] : x1 - x <= 2 ? S[2] : y === yk + 4 ? mul(S[3], 0.88) : S[3]);
  for (let x = x0 + 6; x < x1 - 4; x += 10) { pen.px(x, yk + 6, S[4]); pen.px(x + 1, yk + 6, S[2]); pen.px(x, yk + 7, S[2]); pen.px(x - 1, yk + 6, S[4]); }
  for (let x = x0 - 1; x <= x1; x++) { pen.px(x, yk + 9, S[4]); pen.px(x, yk + 10, S[2]); }
  // pelarhallen: väggen i skugga, tre portar i brons och fönster över
  const yc = yk + 11, ys = base - 6;
  for (let y = yc; y < ys; y++) for (let x = x0; x < x1; x++) pen.px(x, y, y < yc + 2 ? 0x3e3c38 : 0x56534e);
  const n = 6, step = (w - 8) / (n - 1);
  for (let k = 0; k < n - 1; k++) {
    const mx = Math.round(x0 + 4 + step * (k + 0.5)), dw = 7, dh = 12, dy = ys - dh;
    const lit = pen.kvall;
    for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) {
      const X = mx - 3 + i, Y = dy + j;
      if (k === 0 || k === n - 2) {                     // fönster
        if (j < 4) continue;
        if (i === 0 || i === dw - 1 || j === 4 || j === dh - 1 || i === 3) pen.px(X, Y, S[3]);
        else if (lit) pen.raw(X, Y, LJUS[2]); else pen.px(X, Y, j < 6 ? 0x6a88a8 : 0x3a4c66);
        continue;
      }
      const B = [0x3a2616, 0x5a3e24, 0x7a5834, 0x9a7444];
      let c = i === 0 || j === 0 ? B[3] : i === dw - 1 ? B[0] : (i === 3) ? B[0] : (j === 4 || j === 8) ? B[1] : B[2];
      if (j < 3 && i > 0 && i < dw - 1) { if (lit) { pen.raw(X, Y, LJUS[0]); continue; } c = 0x4a6a8a; }
      pen.px(X, Y, c);
    }
  }
  for (let k = 0; k < n; k++) {                          // kolonnerna
    const kx = Math.round(x0 + 4 + step * k) - 3;
    for (let y = yc; y < ys; y++) {
      const j = y - yc;
      if (j < 2) { for (let i = -1; i < 7; i++) pen.px(kx + i, y, j === 0 ? S[4] : S[3]); continue; }
      if (y >= ys - 2) { for (let i = -1; i < 7; i++) pen.px(kx + i, y, y === ys - 2 ? S[3] : S[2]); continue; }
      [4, 3, 4, 3, 2, 1].forEach((t, i) => pen.px(kx + i, y, S[t]));
      pen.shade(kx + 6, y, 0.75); pen.shade(kx + 7, y, 0.85);
    }
  }
  // trappan
  for (let s = 0; s < 3; s++) for (let x = x0 - 2 - s * 2; x < x1 + 2 + s * 2; x++) {
    pen.px(x, ys + s * 2, S[4]); pen.px(x, ys + s * 2 + 1, x < x0 ? S[2] : S[1]);
  }
}

// torget: granithällar i perspektiv i halvförband, ett mörkt band var sjätte rad och en mörk ring av
// smågatsten runt tjuren
const VPX = 192, VPY = 30;
function torget(pen) {
  const { base, bx, py } = DT;
  // trottoaren vid husen
  for (let x = 0; x < FW; x++) {
    pen.px(x, base, GRANIT[1]);
    for (let y = base + 1; y < base + 4; y++) pen.px(x, y, (x % 9 === 0) ? TORG[2] : y === base + 1 ? TORG[4] : TORG[3]);
    pen.px(x, base + 4, TORG[1]);
  }
  const rowOf = (y) => Math.floor((520 / (y - VPY)) * 2.2);
  for (let y = base + 5; y < Y1; y++) {
    const dy = y - VPY, row = rowOf(y), top = rowOf(y - 1) !== row, band = row % 6 === 0;
    for (let x = 0; x < FW; x++) {
      const u = ((x - VPX) / dy) * 7 + (row & 1) * 0.5, col = Math.floor(u), joint = Math.floor(((x - 1 - VPX) / dy) * 7 + (row & 1) * 0.5) !== col;
      const ring = Math.hypot((x + 0.5 - bx) / 46, (y + 0.5 - py - 1) / 10);
      let c;
      if (ring < 1) {
        // smågatsten i ringen: små kullriga stenar i mörk granit, ljusare innerfält
        const su = Math.floor(((x - VPX) / dy) * 22 + (Math.floor((520 / dy) * 6.6) & 1) * 0.5), sr = Math.floor((520 / dy) * 6.6);
        const P0 = ring > 0.8 ? GRANIT : TORG, sh = hash(su, sr, 71);
        const sj = Math.floor(((x - 1 - VPX) / dy) * 22 + (sr & 1) * 0.5) !== su || Math.floor((520 / (dy - 1)) * 6.6) !== sr;
        c = ring > 0.8 ? (sj ? GRANIT[1] : GRANIT[sh > 0.6 ? 3 : 2]) : (sj ? TORG[1] : TORG[sh > 0.7 ? 3 : 2]);
        if (ring > 0.8 && ring < 0.835) c = TORG[4];
      } else if (top || joint) c = band ? GRANIT[2] : TORG[1];
      else {
        const h = hash(col, row, 61);
        let i = band ? 1 : h > 0.75 ? 4 : h > 0.3 ? 3 : 2;
        if (rowOf(y - 2) !== row && !band) i = Math.min(4, i + 1);           // stenens ljusa överkant
        c = band ? GRANIT[h > 0.5 ? 4 : 3] : TORG[i];
        if (!band && hash(x, y, 62) > 0.994) c = TORG[i - 1];                 // korn i graniten
      }
      pen.px(x, y, c);
    }
  }
}
// tjuren: brons i sex toner på en sockel i granit med en mässingsplakett. Hornen och mulen är blankslitna.
function tjuren(pen) {
  const { bx, py } = DT, S = [0x4a4a50, 0x6a6a70, 0x8c8c90, 0xb0b0b4, 0xd4d4d6];
  markskugga(pen, bx + 5, py + 1, 34, 4.5, 0.66);
  const pw = 27, ph = 12, ty = py - ph;
  // sockelns fot (en sten bredare), framsidan och ovansidan
  for (let x = bx - pw - 2; x < bx + pw + 2; x++) { pen.px(x, py - 2, x < bx - pw + 1 ? S[4] : S[3]); pen.px(x, py - 1, x > bx + pw - 2 ? S[0] : S[1]); }
  for (let y = ty; y < py - 2; y++) for (let x = bx - pw; x < bx + pw; x++) {
    const lx = x - bx + pw, r = bx + pw - 1 - x;
    pen.px(x, y, y === ty ? S[4] : lx === 0 ? S[4] : lx === 1 ? S[3] : r < 3 ? S[1] : (y - ty) === 5 ? S[1] : S[2]);
  }
  for (let y = ty - 3; y < ty; y++) for (let x = bx - pw + 1; x < bx + pw - 1; x++) pen.px(x, y, y === ty - 1 ? S[4] : S[3]);
  const pl = bx - 8;                                    // plaketten i mässing
  pen.rect(pl, ty + 6, 16, 4, BRONS[3]); pen.hl(pl, ty + 6, 16, BRONS[5]); pen.hl(pl, ty + 9, 16, BRONS[1]); pen.vl(pl + 15, ty + 6, 4, BRONS[1]);
  for (let x = pl + 2; x < pl + 14; x++) if (x % 3 !== 1) pen.px(x, ty + 8, BRONS[1]);
  // själva tjuren (vänd åt vänster, sänkt huvud, upprest svans) – formen av ellipser, tonerna av formens lutning.
  // Formen ritas i en mindre rymd och förstoras k gånger.
  const k = 1.3, by = ty - 2, cx = bx + 3;
  const E = [[0, -12, 13, 6.4], [-7, -14.8, 8.2, 7], [9, -13.2, 6.6, 6.2], [-14, -11, 5.2, 5.2], [-19, -7.6, 4.4, 3.9], [-22.2, -5.2, 2.7, 2.3], [-11, -9, 4, 4]];
  const legs = [[-12, -8, -16.5, 1.9], [-6.5, -8, -8.5, 1.8], [7, -9, 10.5, 2.1], [11.5, -9, 15.5, 1.9]];   // [x överst, y överst, x nederst, halv tjocklek]
  const tail = [[13.5, -15], [15.5, -17.5], [16.5, -20], [16, -22.5], [14.8, -24]], horns = [[[-20.5, -10.5], [-22.5, -12], [-23.6, -14], [-23, -16]], [[-16.5, -12], [-17.4, -14.2], [-16.6, -15.8]]];
  const segD = (X, Y, pts) => { let d = 99; for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx2, by2] = pts[i + 1], dx = bx2 - ax, dy = by2 - ay, t = clamp(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = Math.min(d, Math.hypot(X - ax - dx * t, Y - ay - dy * t)); } return d; };
  const W = 76, H = 40, ox = cx - 42, oy = by - 38, M = new Int8Array(W * H), L = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = (i + ox - cx + 0.5) / k, Y = (j + oy - by + 0.5) / k;
    if (Y > 0) continue;
    let best = 9, l = 0, lab = 0;
    for (const [ex, ey, rx, ry] of E) { const dx = (X - ex) / rx, dy = (Y - ey) / ry, t = Math.hypot(dx, dy); if (t < 1 && t < best) { best = t; l = -dx * 0.5 - dy * 0.85; lab = 1; } }
    for (const [lx, ly, lb, hw] of legs) if (Y > ly) { const f = (Y - ly) / -ly, xm = lx + (lb - lx) * f, w = hw * (1 - f * 0.25); if (Math.abs(X - xm) < w) { best = 0; l = X < xm - w * 0.3 ? 0.35 : X > xm + w * 0.4 ? -0.5 : -0.05; lab = 1; } }
    if (!lab && segD(X, Y, tail) < 0.75) { lab = 3; l = 0.1; }
    if (!lab && Math.hypot(X - 14.6, Y + 24.6) < 1.3) { lab = 3; l = -0.2; }
    for (const h of horns) if (segD(X, Y, h) < 0.8) { lab = 2; l = Y < -13.5 ? 1 : 0.5; }
    if (lab) { M[j * W + i] = lab; L[j * W + i] = l; }
  }
  const inn = (i, j) => i >= 0 && j >= 0 && i < W && j < H && M[j * W + i] > 0;
  // rundningen: formens normal ur hur mycket av grannskapet (radie 5) som är tjur – utan sömmar mellan ellipserna
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (M[j * W + i] !== 1) continue;
    let gx = 0, gy = 0;
    for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (a * a + b * b <= 25 && !inn(i + a, j + b)) { gx += a; gy += b; }
    const n = Math.hypot(gx, gy), g = n < 0.5 ? 0 : (-(gx / n) * 0.55 - (gy / n) * 0.85) * Math.min(1, n / 14);
    L[j * W + i] = g * 0.75 + L[j * W + i] * 0.4;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!inn(i, j)) continue;
    const l = L[j * W + i];
    if (M[j * W + i] === 2) { pen.px(i + ox, j + oy, l > 0.8 ? 0xf2d898 : 0xd0a860); continue; }   // blankslitna horn
    let t = l > 0.62 ? 5 : l > 0.28 ? 4 : l > -0.08 ? 3 : l > -0.45 ? 2 : 1;
    const edgeLo = !inn(i, j + 1) || !inn(i + 1, j), edgeHi = !inn(i, j - 1) || !inn(i - 1, j);
    if (edgeLo) t = Math.max(0, Math.min(t, 2) - 1); else if (edgeHi) t = Math.max(1, t - 1);
    let c = BRONS[t];
    if (t === 2 && !edgeLo && !edgeHi && hash(i >> 1, j >> 1, 91) > 0.93) c = 0x557a62;           // lite ärg i vecken
    pen.px(i + ox, j + oy, c);
  }
  const P2 = (X, Y) => [Math.round(cx + X * k), Math.round(by + Y * k)];
  const [ex, ey] = P2(-20, -9.2); pen.px(ex, ey, 0x1a100a); pen.px(ex + 1, ey, 0x3a2414);  // ögat
  const [nx, ny] = P2(-24.2, -5); pen.px(nx, ny, 0x2a1a10);                           // näsborren
  const [mx, my] = P2(-22.5, -6.4); pen.px(mx, my, 0xf2d898); pen.px(mx + 1, my, 0xe2b874); pen.px(mx, my + 1, 0xe2b874);   // blank mule
  for (const [hx, hy] of [[-9, -20.5], [-8, -20.8], [-6, -21.2], [-4, -20.9]]) { const [x, y] = P2(hx, hy); pen.px(x, y, BRONS[5]); }
  if (pen.kvall) {                                       // strålkastare i marken lyser upp tjuren
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (inn(i, j) && L[j * W + i] > 0) pen.raw(i + ox, j + oy, 0xf0c070, 0.22);
    pen.raw(bx - 22, py + 2, 0xfff0c0); pen.raw(bx + 22, py + 2, 0xfff0c0);
  }
}

// duvor på torget
function duva(pen, x, y, h) {
  const v = h > 0.5;
  pen.shade(x - 1, y + 1, 0.75); pen.shade(x, y + 1, 0.75); pen.shade(x + 1, y + 1, 0.75);
  pen.px(x - 1, y, 0x6a6c74); pen.px(x, y, 0x8a8c96); pen.px(x + 1, y, 0x7a7c86);
  pen.px(x, y - 1, 0x9a9ca6); pen.px(v ? x - 1 : x + 1, y - 1, 0xa8aab4);
  pen.px(v ? x - 2 : x + 2, y - 1, 0x4a6a6a); pen.px(v ? x - 2 : x + 2, y - 2, 0x5a5c66);
  pen.px(v ? x - 3 : x + 3, y - 2, 0xc8a060);
}

function paintDowntown(P, kvall) {
  const pen = penOf(P, kvall), B = DT.base;
  himmel(pen, B, SKY_DAG, [[120, 20, 18], [292, 30, 22]]);
  fjarran(pen, B - 18, 811, 46, 20);
  // husen, från vänster
  const GL1 = [0x3e5e86, 0x5a7ea6, 0x7aa0c4, 0x9cc0de, 0xd2e6f4], RAM1 = [0x3a4450, 0x6a7684, 0xaab6c2];
  glasTorn(pen, -4, 80, 30, B - 18, { glas: GL1, ram: RAM1, kol: 6, van: 7, sida: 7, seed: 2, moln: [30, 16, 18] });
  tornKrona(pen, -4, 80, 30, { ram: RAM1, sida: 7, mast: 30 });
  lobby(pen, -4, 80, B, { dorr: 46 });
  stenhus(pen, 82, 158, 44, B, {});
  butik(pen, 82, 158, B, { vagg: [0x5a4c3c, 0x7a6a54, 0x9a8a70], markis: [0x2e7a4a, 0xf0ead8], skylt: 0x2e5a3e, ikon: 'kopp', ikonC: 0xf4ecd8, dorr: 'h', seed: 3 });
  const GL2 = [0x204a5a, 0x2e6476, 0x44849a, 0x68a8bc, 0xa8d4e0], PAN = [0x4a525c, 0x8a949e, 0xc4ccd4];
  bandTorn(pen, 160, 236, 26, B - 18, { glas: GL2, pan: PAN, van: 7, sida: 6, seed: 5 });
  butik(pen, 160, 236, B, { vagg: [0x3a3e46, 0x565c66, 0x7a828c], markis: [0xc23a32, 0xf4ecdc], skylt: 0x8a2a24, ikon: 'giffel', ikonC: 0xf2c060, dorr: 'v', seed: 7 });
  borsen(pen, 240, 322, 44, B);
  const GL3 = [0x2e5a62, 0x467a80, 0x62989c, 0x88b8b8, 0xc4e0dc], RAM3 = [0x34403e, 0x627270, 0xa0b2ae];
  glasTorn(pen, 324, 392, 22, B - 18, { glas: GL3, ram: RAM3, kol: 5, van: 6, sida: 0, seed: 9, moln: [40, 24, 14] });
  tornKrona(pen, 324, 392, 22, { ram: RAM3, sida: 0, mast: 18 });
  butik(pen, 324, 392, B, { vagg: [0x2a2a30, 0x44444c, 0x6a6a74], markis: [0x2a4a8a, 0xe8e4d8], skylt: 0x1e2e5a, ikon: 'diamant', ikonC: 0x9ae0f0, dorr: 'v', seed: 11 });
  // husens fot: skuggan där fasaden möter trottoaren
  torget(pen);
  for (let x = 0; x < FW; x++) pen.shade(x, B + 1, 0.82);
  tjuren(pen);
  for (const [x, y] of [[128, 124], [133, 126], [138, 123], [226, 134], [340, 126], [346, 128], [156, 136]]) duva(pen, x, y, hash(x, y, 5));
  // brunnslock i gjutjärn och fallna löv under träden
  pen.ellipse(150, 134, 8, 2.8, (x, y, t) => pen.px(x, y, t > 0.8 ? GRANIT[0] : t > 0.66 ? GRANIT[3] : ((x + y) & 1) ? GRANIT[2] : GRANIT[1]));
  for (let k = 0; k < 26; k++) {
    const tx = k < 13 ? 24 : 362, x = Math.round(tx + (hash(k, 1, 98) - 0.5) * 50), y = Math.round(DT.base + 8 + hash(k, 2, 98) * 26);
    pen.px(x, y, [0xc8a03a, 0xa8782a, 0x8a9a3a][(hash(k, 3, 98) * 3) | 0]); if (hash(k, 4, 98) > 0.5) pen.px(x + 1, y, 0x9a6a22);
  }
  return [
    { y: 104, draw: (c, K) => K.tree(c, 'lind', 24, 104, { grate: true }) },
    { y: 108, draw: (c, K) => K.tree(c, 'lonn', 362, 108, { grate: true }) },
    { y: 99, draw: (c, K) => K.cafe(c, 106, 99, [0x2e7a4a, 0xf0ead8]) },
    { y: 101, draw: (c, K) => K.cafe(c, 142, 101, [0xf0ead8, 0x2e7a4a]) },
    { y: 100, draw: (c, K) => K.lamp(c, 120, 100, 1), lampa: [120, 100, 1] },
    { y: 102, draw: (c, K) => K.lamp(c, 300, 102, -1), lampa: [300, 102, -1] },
    { y: 105, draw: (c, K) => K.bench(c, 330, 105, false) },
    { y: 101, draw: (c, K) => K.bin(c, 214, 101) },
    { y: 100, draw: (c, K) => K.flowerBox(c, 62, 100, 18, ['red', 'yellow', 'white'], 'svart') },
    { y: 99, draw: (c, K) => K.flowerBox(c, 178, 99, 16, ['pink', 'white'], 'svart') },
    { y: 110, folk: [52, 110, 'right', 2] },
    { y: 102, folk: [160, 102, 'down', 0] },
    { y: 103, folk: [312, 103, 'left', 1] },
    { y: 106, folk: [352, 106, 'left', 0] },
  ];
}

// ================================================================= FÖRORTEN – skivhuset och parkeringen
const FO = { base: 84 };
const BALK = [[0xd8a840, 0xb08428], [0x5aa0a0, 0x3e8080], [0xc0584a, 0x9a4036], [0x8ab0d0, 0x6a90b0]];
const GARDIN = [0xc84a5a, 0x4a7ac8, 0xe0b040, 0x6ab06a, 0xf0e8d8, 0xb07ac0];
function litetFonster(pen, x, y, sd, w = 6, h = 5) {
  pen.hl(x - 1, y - 1, w + 2, BET[1]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j;
    if (i === 0 || i === w - 1 || j === 0 || j === h - 1 || i === (w >> 1)) { pen.px(X, Y, 0xe6e2d6); continue; }
    const gard = (i === 1 || i === w - 2) && hash(sd, 1, 21) > 0.45 ? GARDIN[(hash(sd, 2, 21) * GARDIN.length) | 0] : 0;
    if (pen.kvall) {
      const on = hash(sd, 3, 21) > 0.4, tv = hash(sd, 4, 21) > 0.85;
      if (on) pen.raw(X, Y, gard ? mul(gard, 0.8) : tv ? 0x9ab8f0 : LJUS[j === 1 ? 1 : 0]);
      else pen.px(X, Y, gard ? mul(gard, 0.6) : 0x1c2a44);
      continue;
    }
    pen.px(X, Y, gard ? gard : j === 1 ? 0x9abcd8 : 0x4e6e96);
  }
  pen.hl(x - 1, y + h, w + 2, 0xd8d4c8);
  if (hash(sd, 5, 21) > 0.75) { pen.px(x + 1, y + h - 1, 0x3e8a3a); pen.px(x + 2, y + h - 2, 0x5aaa4a); pen.px(x + 2, y + h - 1, 0x2e6a2a); }   // krukväxt
}
// skivhuset: betongelement med fogar, loggior med färgade fronter (paraboler, tvätt, blommor),
// trapphus i glas, entréer med skärmtak och lampa, en sockel med klotter och teknik på taket
function skivhus(pen, x0, x1, top, base) {
  const GH = 12, VAN = 9, BAY = 16, fb = base - GH, nb = Math.floor((x1 - x0) / BAY);
  top = fb - Math.floor((fb - top - 4) / VAN) * VAN - 4;          // våningarna går jämnt upp mot sockeln
  const fy0 = top + 4;
  const trapp = new Set([4, 10]);
  // taket: ventilationshuvar, hissmaskinrum, antenner och en parabol
  for (const [tx, tw, th] of [[x0 + 30, 14, 6], [x0 + 112, 22, 9], [x0 + 186, 10, 5]]) {
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) pen.px(tx + i, top - th + j, j === 0 ? BET[4] : i === 0 ? BET[4] : i >= tw - 2 ? BET[1] : (j % 2 ? BET[2] : BET[3]));
  }
  for (const ax of [x0 + 74, x0 + 150]) { for (let y = top - 14; y < top; y++) pen.px(ax, y, STAL[1]); for (const [w, y] of [[7, top - 13], [5, top - 10], [3, top - 7]]) pen.hl(ax - (w >> 1), y, w, STAL[2]); }
  pen.ellipse(x0 + 96, top - 4, 3.5, 3, (x, y, t) => pen.px(x, y, t > 0.75 ? 0x9a9ca0 : 0xe8e8e4)); pen.px(x0 + 99, top - 2, STAL[1]);
  // takkanten
  for (let x = x0; x < x1; x++) { pen.px(x, top, BET[4]); pen.px(x, top + 1, BET[3]); pen.px(x, top + 2, BET[3]); pen.px(x, top + 3, BET[0]); }
  // väggen: element med fogar, ljus överkant
  for (let y = fy0; y < fb; y++) for (let x = x0; x < x1; x++) {
    const ly = y - fy0, lx = x - x0, pl = ly % VAN, bx = lx % BAY;
    let c = pl === VAN - 1 || bx === BAY - 1 ? BET[1] : pl === 0 ? BET[4] : BET[3];
    if (pl > 2 && pl < VAN - 1 && hash(lx, 0, 31) > 0.95 && hash(lx >> 4, ly >> 3, 32) > 0.6) c = BET[2];   // regnränder
    pen.px(x, y, c);
  }
  for (let b = 0; b < nb; b++) {
    const bxs = x0 + b * BAY, stack = (hash(b, 0, 41) * BALK.length) | 0;
    if (trapp.has(b)) {                                   // trapphuset
      for (let y = fy0; y < fb; y++) for (let x = bxs + 4; x < bxs + 12; x++) {
        const ly = (y - fy0) % VAN, i = x - bxs - 4;
        if (i === 0 || i === 7) { pen.px(x, y, BET[2]); continue; }
        const trappa = (ly + i) % VAN === 6 || (ly + i) % VAN === 7;
        if (pen.kvall) pen.raw(x, y, trappa ? 0xb8c0a8 : 0xe6eee0);
        else pen.px(x, y, trappa ? 0x3a4a5e : ly < 3 ? 0x8aaccc : 0x5a7a9e);
      }
      continue;
    }
    const balkong = b % 3 !== 1;
    for (let f = 0; f < Math.floor((fb - fy0) / VAN); f++) {
      const fy = fy0 + f * VAN, sd = b * 31 + f * 7;
      if (!balkong) { litetFonster(pen, bxs + 2, fy + 2, sd); litetFonster(pen, bxs + 9, fy + 2, sd + 1); continue; }
      // loggian: mörk nisch, balkongdörr och fönster, räcke, färgad front, plattans kant
      for (let y = fy; y < fy + 4; y++) for (let x = bxs + 1; x < bxs + 15; x++) pen.px(x, y, y === fy ? BET[0] : 0x5a5852);
      for (let y = fy + 1; y < fy + 4; y++) {
        for (let x = bxs + 3; x < bxs + 7; x++) { if (pen.kvall && hash(sd, 9, 3) > 0.45) pen.raw(x, y, x === bxs + 3 ? 0xd0a868 : LJUS[0]); else pen.px(x, y, x === bxs + 3 ? 0xd8d4c8 : 0x3e5672); }
        for (let x = bxs + 9; x < bxs + 13; x++) { if (pen.kvall && hash(sd, 10, 3) > 0.5) pen.raw(x, y, LJUS[2]); else pen.px(x, y, (x === bxs + 9 || x === bxs + 12) ? 0xd8d4c8 : 0x4e6e96); }
      }
      const [c1, c2] = BALK[stack];
      for (let x = bxs + 1; x < bxs + 15; x++) {
        pen.px(x, fy + 4, STAL[3]);
        for (let y = fy + 5; y < fy + 8; y++) pen.px(x, y, x === bxs + 1 ? mix(c1, 0xffffff, 0.25) : x === bxs + 14 ? mul(c2, 0.8) : (x & 1) ? c1 : c2);
        pen.px(x, fy + 8, BET[4]);
      }
      pen.hl(bxs + 1, fy + 9, 14, 0x000000, 0.22);
      // saker på balkongen
      const h = hash(sd, 11, 3);
      if (h < 0.22) {                                    // parabol
        pen.ellipse(bxs + 11, fy + 2, 2.6, 2.4, (x, y, t) => pen.px(x, y, t > 0.7 ? 0x9a9ca0 : 0xf0f0ec));
        pen.px(bxs + 9, fy + 3, STAL[1]); pen.px(bxs + 8, fy + 3, STAL[2]);
      } else if (h < 0.5) {                              // tvätt på linan
        pen.hl(bxs + 2, fy + 1, 12, 0xd0d0cc);
        for (let k = 0; k < 4; k++) { const cx = bxs + 3 + k * 3, col = GARDIN[(hash(sd, k, 13) * GARDIN.length) | 0]; pen.rect(cx, fy + 2, 2, 2 + (k & 1), col); pen.px(cx, fy + 2, mix(col, 0xffffff, 0.3)); }
      } else if (h < 0.75) {                             // blommor på räcket
        for (let x = bxs + 2; x < bxs + 14; x += 2) { pen.px(x, fy + 3, 0x3e8a3a); pen.px(x + 1, fy + 3, [0xe04a5a, 0xf0c040, 0xf4f0e4][(x >> 1) % 3]); }
      } else if (h < 0.85) { pen.rect(bxs + 10, fy + 2, 3, 2, 0x4a8ad0); pen.px(bxs + 10, fy + 1, 0x6aa8e8); }   // en stol
    }
  }
  // sockeln med entréerna
  for (let y = fb; y < base; y++) for (let x = x0; x < x1; x++) {
    const j = y - fb;
    pen.px(x, y, j === 0 ? SOCKEL[3] : j % 4 === 0 ? SOCKEL[1] : x % 24 === 0 ? SOCKEL[1] : SOCKEL[2]);
  }
  // klotter på sockeln (stadens taggar) – målas på ett eget lager och läggs på med pennan
  const T = new Pix(FW, FH); graffiti(T, x0 + 2, x0 + 54, fb + 2, base - 2, 7, 2); graffiti(T, x0 + 180, x1 - 6, fb + 2, base - 2, 19, 2);
  for (let y = fb; y < base; y++) for (let x = Math.max(0, x0); x < Math.min(FW, x1); x++) { const i = (y * FW + x) * 4; if (T.d[i + 3] > 100) pen.px(x, y, (T.d[i] << 16) | (T.d[i + 1] << 8) | T.d[i + 2]); }
  for (let b = 0; b < nb; b++) {
    const bxs = x0 + b * BAY;
    if (trapp.has(b)) {                                   // entrén
      const dx = bxs + 4;
      for (let y = fb + 3; y < base; y++) for (let x = dx; x < dx + 8; x++) {
        const i = x - dx;
        if (i === 0 || i === 7 || i === 4 || y === fb + 3) { pen.px(x, y, STAL[2]); continue; }
        if (pen.kvall) pen.raw(x, y, 0xe8d8a8); else pen.px(x, y, y < fb + 6 ? 0x7a9aba : 0x3a4a5e);
      }
      for (let x = dx - 3; x < dx + 11; x++) { pen.px(x, fb + 1, BET[4]); pen.px(x, fb + 2, BET[1]); pen.shade(x, fb + 3, 0.7); }
      pen.rect(dx + 9, fb + 4, 2, 2, pen.kvall ? 0 : 0xe8e0b0); if (pen.kvall) pen.rawRect(dx + 9, fb + 4, 2, 2, 0xfff0b0);
      pen.rect(dx - 3, fb + 4, 3, 2, 0x2a5aa8); pen.px(dx - 2, fb + 4, 0xf4f4f0);
    } else if (b % 5 === 2) {                             // cykelrummets dörr
      const dx = bxs + 5;
      for (let y = fb + 3; y < base; y++) for (let x = dx; x < dx + 7; x++) pen.px(x, y, x === dx ? 0x5a8a6a : x === dx + 6 ? 0x2a4a34 : (y - fb) % 3 === 0 ? 0x3a6a4a : 0x467a56);
      pen.px(dx + 5, fb + 8, 0xd0d4d8);
    } else {                                              // källarfönster med galler
      const wx = bxs + 4;
      pen.rect(wx, fb + 4, 8, 4, 0x2a3442); pen.hl(wx, fb + 4, 8, 0x5a7090);
      for (let x = wx + 1; x < wx + 8; x += 2) pen.vl(x, fb + 4, 4, 0x6a6e74);
      if (pen.kvall && b % 4 === 0) pen.rawRect(wx + 2, fb + 5, 1, 2, 0xd8c080);
    }
  }
}
// tegelhuset (lamellhus): tegel i halvförband, fönster med vita bågar, små balkonger, tak med pannor och skorsten
function tegelhus(pen, x0, x1, top, base, gh) {
  const fb = base - gh, VAN = 8;
  const TAK = [0x2e2626, 0x423636, 0x584848, 0x6e5c5a];
  for (let y = top - 8; y < top; y++) {
    const r = y - (top - 8), in0 = x0 + 10 - r, in1 = x1 + 2;
    for (let x = in0; x < in1; x++) pen.px(x, y, r === 0 || x === in0 ? TAK[3] : (r % 2 === 0) ? TAK[1] : ((x + r) % 4 === 0 ? TAK[1] : TAK[2]));
  }
  for (let y = top - 14; y < top - 6; y++) for (let x = x0 + 30; x < x0 + 36; x++) pen.px(x, y, y === top - 14 ? 0xc8a890 : x === x0 + 30 ? TEGEL[3] : x === x0 + 35 ? TEGEL[0] : TEGEL[2]);
  for (let x = x0 - 1; x < x1 + 2; x++) { pen.px(x, top, 0x3a3a40); pen.px(x, top + 1, 0x5a5a62); }
  for (let y = top + 2; y < fb; y++) for (let x = x0; x < x1; x++) {
    const row = Math.floor((y - top - 2) / 3), ry = (y - top - 2) % 3, xx = x + (row & 1) * 3, col = Math.floor(xx / 6);
    let c;
    if (ry === 2 || xx % 6 === 5) c = 0xa89a86;
    else { const h = hash(col, row, 51); c = TEGEL[h > 0.7 ? 3 : h > 0.2 ? 2 : 1]; if (ry === 0 && h > 0.5) c = TEGEL[3]; }
    if (x === x0) c = TEGEL[3]; else if (x === x1 - 1) c = TEGEL[0];
    pen.px(x, y, c);
  }
  pen.hl(x0, top + 2, x1 - x0, 0x000000, 0.25);
  for (let f = 0; f < Math.floor((fb - top - 2) / VAN); f++) for (let wx = x0 + 6; wx + 7 < x1; wx += 14) {
    const wy = top + 4 + f * VAN, sd = wx * 3 + f * 11;
    litetFonster(pen, wx, wy, sd, 7, 5);
    if (f > 0 && ((wx - x0) / 14 | 0) % 2 === 1) { pen.hl(wx - 2, wy + 5, 11, STAL[3]); pen.hl(wx - 2, wy + 6, 11, STAL[1]); for (let x = wx - 2; x < wx + 9; x += 2) pen.px(x, wy + 4, STAL[2]); }
  }
}
// busskuren: bakvägg i glas, tak, bänk, reklamskylt som lyser på kvällen och hållplatsskylten
function busskur(pen, x0, foot) {
  const x1 = x0 + 46, top = foot - 28;
  markskugga(pen, (x0 + x1) >> 1, foot + 1, 26, 2.5, 0.72);
  for (let y = top + 3; y < foot; y++) for (let x = x0 + 2; x < x1 - 14; x++) {
    const s = x + Math.round((y - top) * 0.7);
    pen.raw(x, y, pen.kvall ? 0xa8c0d8 : 0xd8eef8, pen.kvall ? 0.12 : 0.3);
    if (s % 23 === 0 || s % 23 === 1) pen.raw(x, y, 0xffffff, pen.kvall ? 0.12 : 0.35);
  }
  for (let x = x0 + 2; x < x1 - 14; x += 2) pen.px(x, top + 14, 0xf0f4f8);
  // reklamlådan: sol och hav
  const ax = x1 - 13;
  for (let y = top + 3; y < foot - 1; y++) for (let x = ax; x < ax + 11; x++) {
    const j = y - top - 3, i = x - ax;
    let c = i === 0 || i === 10 || j === 0 || y === foot - 2 ? STAL[1] : j < 12 ? (j < 6 ? 0x6ab4e8 : 0x8ccaf0) : j < 16 ? 0x2a7ac0 : 0xf0d890;
    if (Math.hypot(i - 6.5, j - 6.5) < 2.4 && i > 0 && i < 10) c = 0xfff0a0;
    if (pen.kvall && i > 0 && i < 10 && j > 0 && y < foot - 2) pen.raw(x, y, mix(c, 0xffffff, 0.15)); else pen.px(x, y, c);
  }
  // stolpar och tak
  for (const x of [x0, x0 + 1, ax - 1, x1 - 1]) for (let y = top; y < foot; y++) pen.px(x, y, x === x0 || x === ax - 1 ? STAL[3] : STAL[1]);
  for (let x = x0 - 2; x < x1 + 2; x++) { pen.px(x, top, STAL[4]); pen.px(x, top + 1, STAL[2]); pen.px(x, top + 2, STAL[0]); }
  if (pen.kvall) for (let x = x0 + 3; x < ax - 2; x++) pen.raw(x, top + 3, 0xf8f0c8);
  // bänken
  for (let x = x0 + 4; x < ax - 3; x++) { pen.px(x, foot - 8, 0xb07a44); pen.px(x, foot - 7, 0x8a5a30); }
  for (const x of [x0 + 6, ax - 6]) pen.vl(x, foot - 6, 6, STAL[1]);
  // hållplatsskylten på stolpe
  const sx = x0 - 8;
  for (let y = foot - 30; y < foot; y++) { pen.px(sx, y, STAL[3]); pen.px(sx + 1, y, STAL[1]); }
  pen.rect(sx - 5, foot - 38, 12, 9, 0xf0c820); pen.hl(sx - 5, foot - 38, 12, 0xfff080); pen.hl(sx - 5, foot - 30, 12, 0xb89010);
  pen.vl(sx - 6, foot - 38, 9, 0x6a5a10); pen.vl(sx + 7, foot - 38, 9, 0x6a5a10);
  ikon(pen, 'buss', sx - 2, foot - 36, 0x1e3a6a);
  pen.rect(sx + 2, foot - 24, 5, 7, 0xf0f0ea); pen.hl(sx + 2, foot - 24, 5, 0x2a5aa8); for (let y = foot - 22; y < foot - 18; y += 2) pen.hl(sx + 3, y, 3, 0x8a929a);
  markskugga(pen, sx + 1, foot + 1, 4, 1.4);
}
// cykelställ med cyklar (som stadens, sedda från sidan)
function cykel(pen, x, y, col, flip) {
  const X = (d) => x + (flip ? 13 - d : d);
  for (const cx of [X(0), X(13)]) pen.ellipse(cx + 0.5, y - 4.5, 4.6, 4.6, (px, py, t) => { if (t > 0.7) pen.px(px, py, t > 0.85 && py < y - 5 ? 0x4a4a54 : 0x16161a); else if (t < 0.18) pen.px(px, py, 0xd0d6dc); });
  const hi = mix(col, 0xffffff, 0.35), line = (a, b, c, d, k) => { const n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let i = 0; i <= n; i++) pen.px(Math.round(a + ((c - a) * i) / n), Math.round(b + ((d - b) * i) / n), k); };
  line(X(0), y - 4, X(5), y - 4, col); line(X(0), y - 4, X(4), y - 10, col); line(X(5), y - 4, X(4), y - 10, hi);
  line(X(4), y - 10, X(11), y - 10, hi); line(X(5), y - 4, X(11), y - 10, col); line(X(11), y - 10, X(13), y - 4, mul(col, 0.7));
  pen.hl(Math.min(X(3), X(5)), y - 11, 3, 0x2a1e18); pen.hl(Math.min(X(10), X(13)), y - 12, 4, STAL[3]);
}
function cykelstall(pen, x0, foot) {
  markskugga(pen, x0 + 22, foot + 1, 26, 2.2, 0.75);
  for (let x = x0; x < x0 + 44; x++) { pen.px(x, foot - 7, STAL[3]); pen.px(x, foot - 6, STAL[1]); }
  for (let x = x0 + 2; x < x0 + 44; x += 10) { for (let y = foot - 7; y < foot; y++) { pen.px(x, y, STAL[3]); pen.px(x + 1, y, STAL[1]); } }
  cykel(pen, x0 - 2, foot, 0xc83838, false); cykel(pen, x0 + 14, foot, 0x2a8a9a, true); cykel(pen, x0 + 29, foot, 0xe0c030, false);
}
function soptunna(pen, x, foot, C) {
  markskugga(pen, x + 1, foot + 1, 6, 1.6);
  for (let y = foot - 13; y < foot; y++) for (let i = -5; i < 5; i++) {
    const j = y - foot + 13;
    pen.px(x + i, y, j < 2 ? (i < 0 ? C[4] : C[3]) : i === -5 ? C[3] : i >= 3 ? C[0] : (i === -2 || i === 1) ? C[1] : C[2]);
  }
  pen.hl(x - 5, foot - 14, 10, C[4]); pen.rect(x - 1, foot - 9, 2, 2, 0xe8e8e0);
  pen.px(x - 4, foot, 0x1a1a1e); pen.px(x + 3, foot, 0x1a1a1e);
}

// en kvarglömd kundvagn: trådkorg, handtag och små hjul
function kundvagn(pen, x, foot) {
  markskugga(pen, x + 7, foot + 1, 9, 1.6);
  for (let y = foot - 10; y < foot - 3; y++) for (let i = 0; i < 14 - ((y - foot + 10) >> 2); i++) {
    const X = x + 1 + i + ((y - foot + 10) >> 2), j = y - foot + 10;
    pen.px(X, y, j === 0 ? STAL[4] : (X + j) % 3 === 0 || j % 3 === 0 ? STAL[2] : STAL[1], (X + j) % 3 === 0 || j % 3 === 0 || j === 0 ? 1 : 0.25);
  }
  for (let y = foot - 13; y < foot - 9; y++) pen.px(x, y, STAL[3]); pen.hl(x - 2, foot - 13, 3, 0xc83a32);
  pen.hl(x + 3, foot - 2, 11, STAL[2]);
  for (const wx of [x + 3, x + 13]) { pen.px(wx, foot - 1, 0x1a1a1e); pen.px(wx, foot, 0x2a2a30); }
}

function paintFororten(P, kvall) {
  const pen = penOf(P, kvall), B = FO.base, M = markVerktyg;
  himmel(pen, B, SKY_GRA, [[60, 12, 20], [330, 16, 26]]);
  fjarran(pen, B - 6, 913, 54, 24);
  skivhus(pen, -6, 234, 24, B);
  tegelhus(pen, 252, 392, 46, B, 16);
  butik(pen, 252, 312, B, { gh: 16, vagg: [0x3e3430, 0x5a4a42, 0x7a665a], markis: [0xc8302a, 0xf4ecdc], skylt: 0x2a6a3a, ikon: 'pizza', ikonC: 0xf4c040, dorr: 'v', seed: 13 });
  // gräsremsan framför husen, med gångar till entréerna, buskar och maskrosor
  M.use(P);
  for (let y = B; y < B + 6; y++) for (let x = 0; x < FW; x++) {
    const gang = [58, 154].some((g) => x >= g + 2 && x < g + 14);
    if (gang) { pen.px(x, y, y === B ? BET[1] : (x - 2) % 6 === 0 ? BET[2] : BET[3]); continue; }
    let c = M.grassPx(x, y + 300, -0.02, 2, 0.6);
    if (y === B) c = mul(c, 0.7);
    pen.px(x, y, c);
  }
  for (let x = 2; x < FW - 2; x++) {
    const h = hash(x, 7, 81);
    if (h > 0.93) { pen.px(x, B + 3, 0x2a5a22); pen.px(x, B + 2, 0x3e7a34); if (h > 0.985) pen.px(x, B + 1, 0xf6d23a); }
  }
  for (const [bx, r] of [[20, 6], [34, 5], [118, 6], [206, 7], [222, 5], [244, 5]]) {     // buskar längs fasaden
    const by = B + 2, BL = [0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
    pen.ellipse(bx + 1, by + 1, r + 1, 1.8, (x, y) => pen.shade(x, y, 0.72));
    pen.ellipse(bx, by - r * 0.5, r, r * 0.7, (x, y, t) => {
      const l = -((x + 0.5 - bx) / r) * 0.5 - ((y + 0.5 - (by - r * 0.5)) / (r * 0.7)) * 0.8;
      pen.px(x, y, t > 0.86 && l < 0.1 ? BL[0] : l > 0.5 ? BL[4] : l > 0.05 ? BL[3] : l > -0.45 ? BL[2] : BL[1]);
    });
  }
  // trottoaren: betongplattor, sedan kantsten
  for (let y = B + 6; y < B + 13; y++) for (let x = 0; x < FW; x++) {
    const j = y - B - 6;
    let c = j === 0 ? BET[4] : (x % 12 === 0 || j === 3) ? BET[2] : BET[3];
    if (hash(x >> 2, y >> 1, 83) > 0.96) c = BET[2];
    pen.px(x, y, c);
  }
  for (let x = 0; x < FW; x++) { pen.px(x, B + 13, 0xd0ccc0); pen.px(x, B + 14, 0x8a8880); pen.px(x, B + 15, 0x3a3a3e); }
  // parkeringen: asfalt med lagade fält, sprickor, oljefläckar, brunnslock och slitna p-linjer i perspektiv
  const AY = B + 16;
  for (let y = AY; y < Y1; y++) for (let x = 0; x < FW; x++) {
    const v = M.vnoise(x, y * 1.8, 26, 85);
    let c = ASF[v > 0.62 ? 2 : v < 0.3 ? 0 : 1];
    if (hash(x, y, 86) > 0.985) c = ASF[3];
    pen.px(x, y, c);
  }
  for (const [px0, py0, pw, ph] of [[34, 116, 30, 9], [212, 104, 24, 7], [318, 124, 34, 12]]) {   // lagade fält
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) pen.px(x, y, (y === py0 || x === px0) && hash(x, y, 94) > 0.3 ? ASF[0] : ASF[2]);
  }
  for (let k = 0; k < 9; k++) {                           // sprickor med ogräs i
    let x = hash(k, 1, 87) * FW, y = AY + 2 + hash(k, 2, 87) * (Y1 - AY - 4);
    for (let s = 0; s < 14; s++) {
      pen.px(x, y, 0x26282c);
      if (s % 5 === 2 && hash(k, s, 95) > 0.4) { pen.px(x, y - 1, 0x3a6c2c); pen.px(x + 1, y - 2, 0x528a38); pen.px(x - 1, y - 1, 0x2a4f22); }
      x += (hash(k, s, 88) - 0.5) * 3; y += hash(k, s, 89) * 1.4;
    }
  }
  for (let k = 0; k < 14; k++) {                          // skräp: burkar, kvitton och löv
    const x = Math.round(hash(k, 5, 96) * FW), y = Math.round(AY + 3 + hash(k, 6, 96) * (Y1 - AY - 6)), q = hash(k, 7, 96);
    if (q < 0.3) { pen.px(x, y, 0xc83a32); pen.px(x + 1, y, 0xd8d8dc); pen.px(x, y + 1, 0x000000, 0.3); }
    else if (q < 0.6) { pen.px(x, y, 0xecebe4); pen.px(x + 1, y, 0xd8d6cc); }
    else { pen.px(x, y, 0xc88a2a); pen.px(x + 1, y - 1, 0xa86a1e); }
  }
  // kantstenens ogräs och en gul markering vid hållplatsen
  for (let x = 0; x < FW; x++) if (hash(x, 9, 97) > 0.94) { pen.px(x, AY, 0x3a6c2c); pen.px(x, AY - 1, 0x528a38); }
  for (let x = 316; x < 372; x++) if ((x >> 2) & 1) pen.px(x, AY, 0xe0c030);
  const lineX = (X0, y) => VPX + (X0 - VPX) * ((y - 30) / (AY + 2 - 30));
  const LX = [-60, -6, 48, 102, 156, 210, 264, 318, 372, 426];
  for (let y = AY + 2; y < Y1; y++) for (const X0 of LX) {
    const x = Math.round(lineX(X0, y)), w = y > 124 ? 2 : 1;
    for (let i = 0; i < w; i++) if (hash(x + i, y, 90) > 0.12) pen.px(x + i, y, hash(x, y >> 1, 91) > 0.25 ? 0xd8d6cc : 0x9a9a94);
  }
  for (let x = 0; x < FW; x++) if (hash(x, 0, 92) > 0.1) pen.px(x, AY + 2, 0xc8c6bc);
  for (let i = 0; i + 1 < LX.length; i++) {               // hjulstopp och oljefläckar i rutorna
    const m = (LX[i] + LX[i + 1]) / 2, sx = Math.round(lineX(m, AY + 6));
    pen.rect(sx - 4, AY + 4, 8, 2, BET[3]); pen.hl(sx - 4, AY + 4, 8, BET[4]); pen.hl(sx - 4, AY + 6, 8, 0x000000, 0.35);
    const ox = Math.round(lineX(m, 128));
    if (hash(i, 3, 93) > 0.4) pen.ellipse(ox, 128, 6 + hash(i, 4, 93) * 3, 2.2, (x, y, t) => pen.px(x, y, t < 0.5 ? 0x24262a : 0x2c2e33));
  }
  pen.ellipse(236, 136, 7, 2.6, (x, y, t) => pen.px(x, y, t > 0.8 ? 0x2a2c30 : ((x + y) & 1) ? 0x5a5c62 : 0x46484e));   // brunnslocket
  // sakerna på trottoaren
  cykelstall(pen, 18, B + 11);
  soptunna(pen, 128, B + 11, [0x123a1e, 0x1e5a2e, 0x2e7a40, 0x4a9a5a, 0x74bc80]);
  soptunna(pen, 141, B + 11, [0x22262c, 0x3a4048, 0x545c66, 0x747e8a, 0x9aa4ae]);
  busskur(pen, 324, B + 11);
  kundvagn(pen, 166, B + 11);
  // en skata i gräset
  pen.px(186, B + 3, 0x1a1a22); pen.px(187, B + 3, 0x1a1a22); pen.px(185, B + 2, 0x1a1a22); pen.px(187, B + 2, 0xf0f0ea); pen.px(188, B + 3, 0x22304a); pen.px(189, B + 3, 0x22304a);
  return [
    { y: 86, draw: (c, K) => K.tree(c, 'bjork', 242, 86) },
    { y: 96, draw: (c, K) => K.lamp(c, 106, 96, 1), lampa: [106, 96, 1] },
    { y: 96, draw: (c, K) => K.lamp(c, 270, 96, -1), lampa: [270, 96, -1] },
    { y: 126, draw: (c) => drawCar(c, 'kombi', 140, 126, 'right', { color: '#c8a040' }) },
    { y: 99, folk: [64, 99, 'right', 2] },
    { y: 95, folk: [210, 95, 'left', 1] },
    { y: 94, folk: [338, 94, 'down', 0] },
  ];
}

// ---------------------------------------------------------------- sätta ihop: marken + sakerna och folket
export function paintTruckStad(P, plats, kvall) {
  const saker = plats === 'downtown' ? paintDowntown(P, kvall) : paintFororten(P, kvall);
  const cv = P.flush(), ctx = cv.getContext('2d'), K = propKit();
  // sakerna ritas på ett eget lager så att kvällen kan mörka dem utan att släcka fönstren bakom
  const O = document.createElement('canvas'); O.width = FW; O.height = FH;
  const o = O.getContext('2d'); o.imageSmoothingEnabled = false;
  for (const s of [...saker].sort((a, b) => a.y - b.y)) {
    if (s.folk) { const [x, y, dir, fr] = s.folk; drawPerson(o, x, y, makeLookRich(), dir, fr); } else s.draw(o, K);
  }
  if (kvall) {
    o.globalCompositeOperation = 'source-atop';
    o.fillStyle = 'rgba(0,0,0,.36)'; o.fillRect(0, 0, FW, FH);
    o.fillStyle = 'rgba(22,32,74,.34)'; o.fillRect(0, 0, FW, FH);
    o.globalCompositeOperation = 'source-over';
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(O, 0, 0);
  if (kvall) for (const s of saker) if (s.lampa) { const [x, y, d] = s.lampa; K.lampGlow(ctx, x, y, 0.9, d); K.lampLit(ctx, x, y, d); }
  return cv;
}
