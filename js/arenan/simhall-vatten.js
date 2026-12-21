// 💧 BASSÄNGVATTEN i stadens stil – delas av simhallen (js/arenan/simhall-inne.js) och badvaktsjobbet
// (js/jobs/jobb-badvakt.js). Samma uppbyggnad som floden i js/city/bridge.js (waterColor + riverLive): en ramp av
// platta toner (djupt → grunt), breda strömstråk, liggande krusningar där krönet är ett steg ljusare och dalen under
// ett steg mörkare, och glitter. Allt kvantiseras till rampens toner (ingen alfa, ingen gradient) och målas en gång;
// bara krönen som driver och glittret ritas levande (krusningar()).
import { hash, bayer } from '../core/floor-pix.js';

// bassängblå ramp, mörkast först (djupet) → ljusast (krön och glitter)
export const VATTEN = [0x0e3468, 0x164c8a, 0x1f63a6, 0x2b7cc0, 0x4598d4, 0x72b8e6, 0xaedaf4, 0xe8f6fc];
export const KANT_MORK = 0x0a2448;                                             // vattnets mörka kant mot bassängkanten
export const KROK = '#aedaf4', GLANS = '#e8f6fc', DAL = '#164c8a';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export function vnoise(x, y, s, seed) {
  const X = Math.floor(x / s), Y = Math.floor(y / s), fx = x / s - X, fy = y / s - Y;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(X, Y, seed), b = hash(X + 1, Y, seed), c = hash(X, Y + 1, seed), d = hash(X + 1, Y + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// tonindex ur ett värde 0..1 – dithrar bara i en smal remsa mellan två toner (som PENNOR.tone)
function idx(v, x, y, lo, hi) {
  const f = lo + clamp01(v) * (hi - lo);
  let i = Math.floor(f);
  if (f - i > 0.4 + bayer(x, y) * 0.2) i++;
  return i;
}
// krusningsvärdet: liggande streck (som flodens r)
const krusV = (x, y, s) => vnoise(x * 0.3, y * 1.6, 3, s) * 0.7 + vnoise(x * 0.1, y, 6, s + 1) * 0.3;

// Målar vattnet i rektangeln [x0,x1]×[y0,y1] (inklusive).
//   djup(x, y) → 0 (grunt) … 1 (djupt)
//   steg(x, y) → heltal som flyttar tonen (+1 solljus, −1 linjer på botten, skuggor …); null/0 = inget
export function malaVatten(P, x0, y0, x1, y1, { djup = () => 0.5, steg = null, seed = 1700, strom = 'x' } = {}) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = djup(x, y);
    const band = strom === 'x' ? vnoise(x * 0.06, y * 0.7, 12, seed) : vnoise(x * 0.7, y * 0.06, 12, seed);   // strömstråk längs flödet
    let i = idx(0.82 - d * 0.62 + (band - 0.5) * 0.3, x, y, 1, 5);
    const r = krusV(x, y, seed + 3);
    if (r > 0.72) i += r > 0.8 ? 2 : 1;                                          // krönet
    else if (r < 0.27) i -= 1;                                                    // dalen
    if (steg) i += steg(x, y) | 0;
    i = i < 0 ? 0 : i > 6 ? 6 : i;
    let c = VATTEN[i];
    if (r > 0.8 && hash(x, y, seed + 9) > 0.93) c = VATTEN[7];                    // glitter i krönen
    P.px(x, y, c);
  }
}

// Levande krön som driver och vaggar + solglitter (efter riverLive). Solida pixlar i rampens ljusa toner.
//   dir: 'x' (simhallen, vattnet gungar fram och tillbaka) eller 'y' (vågpoolen, vågorna rullar söderut)
export function krusningar(ctx, x0, y0, x1, y1, t, { tat = 700, seed = 2100, dir = 'x', styrka = 0 } = {}) {
  const W = x1 - x0, H = y1 - y0;
  const n = Math.round((W * H) / tat * (1 + styrka));
  for (let i = 0; i < n; i++) {
    let bx = x0 + hash(i, 1, seed) * W, by = y0 + hash(i, 3, seed) * H;
    const sp = 3 + hash(i, 2, seed) * 4;
    if (dir === 'y') by = y0 + ((by - y0 + t * sp * (1 + styrka * 2)) % H);
    else bx = x0 + ((bx - x0 + Math.sin(t * 0.5 + i) * 3 + W) % W);
    const l = Math.max(1, Math.round((2 + Math.floor(hash(i, 4, seed) * 4)) * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.7)) * (1 + styrka)));
    const x = Math.round(bx + Math.sin(t * 0.7 + i) * 1.5), y = Math.floor(by);
    if (x + l > x1 || y + 1 > y1) continue;
    ctx.fillStyle = DAL; ctx.fillRect(x + 1, y + 1, Math.max(1, l - 1), 1);
    ctx.fillStyle = KROK; ctx.fillRect(x, y, l, 1);
  }
  const cyc = Math.floor(t * 5), ng = Math.round((W * H) / 1600);
  for (let i = 0; i < ng; i++) {
    if (hash(i, cyc, seed + 10) < 0.5) continue;
    const x = x0 + Math.floor(hash(i, cyc, seed + 11) * W), y = y0 + Math.floor(hash(i, cyc, seed + 12) * H);
    ctx.fillStyle = hash(i, cyc, seed + 13) > 0.5 ? '#ffffff' : GLANS;
    ctx.fillRect(x, y, 1, 1);
    if (hash(i, cyc, seed + 14) > 0.8) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); }
  }
}

// vattenlinjen runt någon som står eller simmar i vattnet: ljusa krön på sidorna, mörk dal under
export function vattenlinje(ctx, x, y, w = 8, t = 0) {
  const o = Math.round(Math.sin(t * 3 + x * 0.1));
  ctx.fillStyle = DAL; ctx.fillRect(Math.round(x - w - 1), Math.round(y) + 1, 4, 1); ctx.fillRect(Math.round(x + w - 2), Math.round(y) + 1, 4, 1);
  ctx.fillStyle = KROK; ctx.fillRect(Math.round(x - w - 2 + o), Math.round(y), 4, 1); ctx.fillRect(Math.round(x + w - 2 - o), Math.round(y), 4, 1);
  ctx.fillStyle = GLANS; ctx.fillRect(Math.round(x - w + 1 + o), Math.round(y), 1, 1);
}
