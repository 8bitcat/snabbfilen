// 🧱 TORGMARKEN – materialen och detaljerna i Pixelbergs mark (omritningen 2026-12-21, Carl: «gör om allting så det
// blir fint»). Samma sätt som nya Landet: varje material är en ramp med 3–5 platta toner (inget brus i stället för
// toner), ljuset uppifrån vänster (ljus överkant/vänsterkant, skugga nere/höger), konturer i en mörkare ton av
// grannfärgen. Allt målas en gång in i markbilden (karta.js paintGround), aldrig per bildruta.
import { mix, mul, hash, bayer } from '../core/floor-pix.js';

// ---------- paletterna (mörk → ljus) ----------
export const PLATTA = [0xb4a690, 0xc4b8a2, 0xd6cbb4, 0xe2d8c3, 0xeee6d4];      // torgets kalkstensplattor
export const PLATTA_SPOK = [0x6e6a74, 0x86828a, 0x9a96a0, 0xaaa6ae, 0xbcb8be];  // Spökgränds gamla gatsten
export const ENTREPL = [0x9a948a, 0xb4aea2, 0xc8c2b6, 0xd6d0c4, 0xe4dfd4];     // trottoaren vid bussgatan
export const STRAK = [0x8a5e52, 0xaa7a68, 0xc49280, 0xd6a894, 0xe6c0ae];       // stråken: rosa smågatsten
export const GRANIT = [0x5e5a58, 0x7e7a76, 0x9e9a94, 0xbcb8b0, 0xd8d4cc];      // kantstenen längs stråken
export const TEGEL = [0x6e3426, 0x8e4430, 0xa8553a, 0xbe6848, 0xd4845e];       // ministadens tegel
export const FOG_TEGEL = 0x9a8676;
export const JARN = [0x3a3844, 0x56545f, 0x706e7a, 0x8c8a94, 0xb2b0b8];        // brunnslock och galler
export const ASFALT = [0x34343c, 0x40404a, 0x4a4a54, 0x585862, 0x6a6a74];
export const GRAS = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];   // samma parkgräs som staden och Landet
export const HACK = [0x1e4a1c, 0x2a5e24, 0x3a7a2e, 0x52983a, 0x78b852];
export const KONFETTI = [0xe04848, 0xf0c030, 0x3a7bd5, 0x46a35a, 0xd060a0, 0xf08a2a, 0x8a5ad0, 0x40c0c8];
const SKUGGA = 0x3a2436;   // markskuggans ton (varm, aldrig svart)

// mjukt värdebrus (för zoner, aldrig som pixelbrus)
export function vnoise(x, y, s, seed) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s);
  let tx = x / s - gx, ty = y / s - gy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(gx, gy, seed), b = hash(gx + 1, gy, seed), c = hash(gx, gy + 1, seed), d = hash(gx + 1, gy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

// ---------- plattor i förband ----------
// pw × ph stora plattor, varannan rad förskjuten en halv platta. Fogen i den mörkaste tonen, ljus överkant och vänsterkant,
// skuggad nederkant och högerkant, en platt ton per platta (tre varianter), och här och där en spricka eller en kantstött hörna.
export function platta(x, y, R, pw = 12, ph = 8, seed = 70) {
  const r = Math.floor(y / ph), off = (r & 1) * (pw >> 1), xx = x + off, k = Math.floor(xx / pw), lx = xx - k * pw, ly = y - r * ph;
  if (typeof R === 'function') R = R(k * pw - off, r * ph, k, r);   // en palett per platta (zonerna)
  return plattaTon(R, mix(R[1], R[2], 0.5), mix(R[2], R[3], 0.5), hash(k, r, seed), hash(k, r, seed + 1), lx, ly, pw, ph);
}
// en pixel i en platta: lx, ly inne i plattan, m0/m1 mellantonerna, v och d plattans två slumptal (så att en loop kan
// räkna dem en gång per platta)
export function plattaTon(R, m0, m1, v, d, lx, ly, pw, ph) {
  if (lx === 0 || ly === 0) return R[0];
  if (ly === 1) return d < 0.05 && lx === 1 ? R[1] : v > 0.9 ? R[4] : R[3];                          // överkanten fångar ljuset (och en stött hörna)
  if (lx === pw - 1 && ly === ph - 1) return R[1];                                                   // nedre högra hörnet i skugga
  if (d > 0.97 && ly < ph - 1 && lx === 2 + Math.round((ly - 2) * (pw - 5) / Math.max(1, ph - 4))) return R[1];   // spricka
  return v < 0.12 ? m0 : v > 0.9 ? m1 : R[2];
}
// smågatsten (stråken): små stenar i förband med ljus vänster/överkant
export function smasten(x, y, R, seed = 80) {
  const r = Math.floor(y / 4), off = (r & 1) * 2 + (hash(r, 0, seed) > 0.5 ? 1 : 0), xx = x + off, k = Math.floor(xx / 5), lx = xx - k * 5, ly = y - r * 4;
  if (lx === 0 || ly === 0) return R[0];
  const v = hash(k, r, seed);
  if (ly === 1 && lx < 4) return v > 0.8 ? R[4] : R[3];
  if (ly === 3 || lx === 4) return R[1];
  return v < 0.2 ? mix(R[1], R[2], 0.5) : v > 0.8 ? R[3] : R[2];
}
// tegel i halvstensförband: platta stenar i tre toner, fogen ljus, överkanten belyst och undersidan i skugga
export function tegel(x, y, seed = 57) {
  const r = Math.floor(y / 4), xx = x + (r & 1) * 4, b = Math.floor(xx / 8), lx = xx - b * 8, ly = y - r * 4;
  if (lx === 7 || ly === 3) return FOG_TEGEL;
  const v = hash(b, r, seed);
  if (ly === 0) return v > 0.7 ? TEGEL[4] : TEGEL[3];
  if (ly === 2 || lx === 6) return v < 0.3 ? TEGEL[0] : TEGEL[1];
  return v < 0.3 ? TEGEL[1] : v > 0.7 ? TEGEL[3] : TEGEL[2];
}

// ---------- stråk: rosa smågatsten med kantsten av granit ----------
export function strak(X, x0, y0, x1, y1, W) {
  for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
    const ky = y === y0 || y === y1 - 1, kx = x === x0 || x === x1 - 1;
    let c;
    if (y === y0 || x === x0) c = GRANIT[1];                       // kantstenens skuggsida mot plattorna
    else if (y === y1 - 1 || x === x1 - 1) c = GRANIT[2];
    else if (y === y0 + 1 || x === x0 + 1) c = (((x + y) >> 2) & 3) === 0 ? GRANIT[2] : GRANIT[4];   // kantstenarnas ovansida
    else if (y === y1 - 2 || x === x1 - 2) c = (((x + y) >> 2) & 3) === 0 ? GRANIT[1] : GRANIT[3];
    else c = smasten(x, y, STRAK);
    if (ky && kx) c = GRANIT[0];
    X.px(x, y, c);
  }
}

// ---------- markskugga: ljuset uppifrån vänster → skuggan faller åt höger och neråt ----------
// ett band under foten (gy) som glider åt höger, och en kil vid högerkanten. Platt ton, ett rutmönster bara i yttersta raden.
export function markskugga(X, x0, x1, gy, d = 6, band = 4, t = 0.42) {
  for (let y = gy - d; y <= gy + band; y++) for (let x = x0; x <= x1 + d + 2; x++) {
    const k = x - x1;
    const under = y >= gy && y <= gy + band && x >= x0 + (y - gy) + 1 && x <= x1 + d - (gy + band - y);
    const kil = k >= 1 && k <= d && y >= gy - d + k && y < gy;
    if (!under && !kil) continue;
    const rand = y === gy + band || (kil && (y === gy - d + k || k === d));
    if (rand && bayer(x, y) >= 0.5) continue;
    skugga(X, x, y, t);
  }
}
export const skugga = (X, x, y, t = 0.3) => X.px(x, y, mix(X.get(x, y), SKUGGA, t));
// rund markskugga (karusellen, brunnar): ellips förskjuten åt höger
export function skuggEllips(X, cx, cy, rx, ry, t = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const e = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (e >= 1 || (e > 0.9 && bayer(x, y) >= 0.5)) continue;
    skugga(X, x, y, t);
  }
}

// ---------- brunnar ----------
// runt brunnslock i perspektiv: mörk ring (konturen), en upphöjd kant ljus uppe till vänster, rutmönstrat lock
export function brunn(X, cx, cy, r = 6) {
  const ry = r * 0.62;
  skuggEllips(X, cx + 1, cy + 1, r + 1, ry + 1, 0.25);
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = (x + 0.5 - cx) / (r + 1), dy = (y + 0.5 - cy) / (ry + 1), e = Math.hypot(dx, dy);
    if (e >= 1) continue;
    const ljus = -dx - dy * 1.3;
    let c;
    if (e > 0.84) c = JARN[0];                                          // kanten mot stenen
    else if (e > 0.66) c = ljus > 0.25 ? JARN[4] : ljus > -0.3 ? JARN[3] : JARN[1];   // ramen
    else c = ((x + y) & 1) === 0 && ((x - y) & 3) === 0 ? JARN[3] : ljus > 0.4 ? JARN[3] : JARN[2];   // locket med knoppar
    X.px(x, y, c);
  }
  X.px(cx - 1, cy, JARN[1]); X.px(cx, cy, JARN[1]); X.px(cx + 1, cy, JARN[1]);   // greppspåret
}
// avloppsgaller: en rektangel med ribbor (ljus vänsterkant, mörk springa)
export function galler(X, x, y, w = 10, h = 5) {
  for (let i = 0; i < w + 2; i++) { skugga(X, x + 1 + i, y + h + 1, 0.25); }
  for (let j = 0; j < h + 2; j++) skugga(X, x + w + 2, y + 1 + j, 0.25);
  for (let j = 0; j < h + 2; j++) for (let i = 0; i < w + 2; i++) {
    const kant = i === 0 || j === 0 || i === w + 1 || j === h + 1;
    X.px(x + i, y + j, kant ? (i === 0 || j === 0 ? JARN[4] : JARN[2]) : (i % 2 ? JARN[0] : j === 1 ? JARN[4] : JARN[3]));
  }
}

// ---------- mosaik: en rund medaljong med en åttauddig stjärna ----------
export function medaljong(X, cx, cy, r, f1, f2, seed = 0) {
  const ry = r * 0.62;
  const F1 = [mul(f1, 0.62), f1, mix(f1, 0xffffff, 0.35)], F2 = [mul(f2, 0.62), f2, mix(f2, 0xffffff, 0.35)];
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / ry, e = Math.hypot(dx, dy);
    if (e > 1.06) continue;
    let c;
    if (e > 0.94) c = GRANIT[1];                                                     // yttre ring av granit
    else if (e > 0.84) c = dx + dy < -0.6 ? GRANIT[4] : GRANIT[3];
    else if (e > 0.76) c = PLATTA[4];                                                 // en vit marmorring
    else {
      const v = Math.atan2(dy, dx), spets = Math.abs(Math.cos(v * 4));                // åtta uddar
      const stj = e < 0.2 + spets * 0.5;
      const sida = Math.sin(v * 8 + 0.4) > 0;                                        // uddens ljusa och mörka sida
      if (e < 0.16) c = PLATTA[4];
      else if (stj) c = (Math.cos(v * 4) > 0 ? F1 : F2)[sida ? 2 : 1];
      else c = (((Math.round(v * 8 / Math.PI) + 16) & 1) ? F2[0] : mix(F1[0], PLATTA[1], 0.4));
    }
    X.px(x, y, c);
  }
}

// ---------- konfetti, popcorn och annat som tappats ----------
// en konfettibit: två pixlar i en färg, den ena i skugga (pappret ligger snett)
export function konfettibit(X, x, y, i) {
  const c = KONFETTI[i % KONFETTI.length], ligg = (i >> 3) & 1;
  X.px(x, y, mix(c, 0xffffff, 0.18)); X.px(x + (ligg ? 1 : 0), y + (ligg ? 0 : 1), mul(c, 0.7));
}
// ett popcorn: ljus ovansida, gul mitt, en brun skuggpixel nere till höger
export function popcorn(X, x, y, stor) {
  X.px(x, y, 0xfffbe8); if (stor) { X.px(x + 1, y, 0xf4e2a0); X.px(x, y + 1, 0xf4e2a0); X.px(x + 1, y + 1, 0xc89a50); X.px(x + 2, y + 1, mix(X.get(x + 2, y + 1), SKUGGA, 0.25)); }
  else X.px(x + 1, y + 1, mix(X.get(x + 1, y + 1), SKUGGA, 0.25));
}
// en vält popcornstrut: rödvitrandig, liggande, med popcorn som rullat ut
export function popcornstrut(X, x, y) {
  for (let i = 0; i < 9; i++) skugga(X, x + 1 + i, y + 5, 0.3);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) {
    const hw = 1 + Math.round(i * 0.25); if (Math.abs(j - 2) > hw) continue;
    const c = (i >> 1) & 1 ? 0xd4323a : 0xf4f1ea;
    X.px(x + i, y + j, j === 2 - hw ? mix(c, 0xffffff, 0.3) : j === 2 + hw ? mul(c, 0.72) : c);
  }
  for (const [dx, dy, s] of [[10, 1, 1], [12, 3, 1], [11, 5, 0], [14, 2, 0], [15, 5, 1], [18, 4, 0], [13, 7, 0]]) popcorn(X, x + dx, y + dy, s);
}
// en biljettstump (gul, med perforering)
export function biljett(X, x, y) {
  for (let i = 0; i < 6; i++) skugga(X, x + 1 + i, y + 3, 0.25);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) X.px(x + i, y + j, i === 4 ? 0xc89a20 : j === 0 ? 0xfff0a0 : j === 2 ? 0xd8a820 : 0xf0c030);
  X.px(x + 1, y + 1, 0xd4323a);
}
// en glassklick som smält (rosa med ljus kant och en glansprick)
export function glassklick(X, x, y, c = 0xf898c0) {
  for (const [i, j] of [[0, 1], [1, 0], [2, 0], [3, 1], [1, 1], [2, 1], [4, 2], [0, 2], [1, 2], [2, 2], [3, 2]]) X.px(x + i, y + j, j === 0 ? mix(c, 0xffffff, 0.4) : j === 2 ? mul(c, 0.78) : c);
  X.px(x + 1, y + 1, 0xffffff);
  X.px(x + 3, y - 1, 0xd8a868); X.px(x + 4, y - 2, 0xd8a868); X.px(x + 5, y - 2, 0xa8743c);   // en bit av struten
}
