// 🫧 HYGIENEN – Miris önskan 2026-12-25: "A status bar where hygiene matters. Make sure to bath, shower and brush teeth."
// Den fjärde mätaren (g.hygien 0–100): sjunker långsamt med tiden, lite extra av jobb och träning (game.js).
//   dusch +70 · badkar och bubbelpool fullt · tänderna +12 (morgon och kväll) · handfatet upp till 60
// Under SMUTSIG surrar flugor kring figuren och folk på stan kommenterar det. Man förlorar aldrig pengar eller jobb på det.
// Här ritas också det man ser när man tvättar sig (Carl 2026-12-25: "gör ett moln med schampo framför så man inte ser"):
// av figuren ritas bara HUVUDET – kroppen ritas aldrig – och framför ligger ett tätt moln av skum.
import { drawPerson } from './people.js';
import { $t } from './i18n.js';

export const SMUTSIG = 20;
export const TVATT = { dusch: 5.2, badkar: 6.4, bubbelpool: 6.4, tander: 4.2, handfat: 1.6 };   // sekunder
export const PLASKAR = new Set(['dusch', 'badkar', 'bubbelpool']);

const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
// en fylld cirkel i hela bildpunkter
function boll(c, cx, cy, r, f) {
  cx = Math.round(cx); cy = Math.round(cy); c.fillStyle = f;
  for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.8)); c.fillRect(cx - w, cy + j, w * 2 + 1, 1); }
}

// ångan: en rastrerad puff (schack, sedan var fjärde pixel) i stället för halv genomskinlighet (docs/PIXELGRAFIK.md, lag 8)
function anga(c, cx, cy, r, v) {
  cx = Math.round(cx); cy = Math.round(cy); c.fillStyle = '#f4f2fa';
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r + 1) continue; const X = cx + i, Y = cy + j; if (v < 0.45 ? (X + Y) & 1 : (X & 1) || (Y & 1)) continue; c.fillRect(X, Y, 1, 1); }
}
// Skummolnet: tätt utan hål. Fyller rektangeln (cx ± hw, y0–y1) och puffar ut runt kanten. k 0–1 = hur mycket som löddrat.
const SKUM = { kant: '#7a80b4', skugga: '#b6bce4', bas: '#e6eaf8', ljus: '#fffaf0', rosa: '#f6d6ea', bla: '#bfe6f8' };
export function ritaSkummoln(c, cx, y0, y1, hw, t, k = 1) {
  const H = Math.max(4, (y1 - y0) * k), topp = y1 - H, puffar = [];
  const rad = Math.max(2, Math.round(H / 6)), kol = Math.max(3, Math.round(hw / 3.4));
  for (let j = 0; j <= rad; j++) for (let i = 0; i <= kol; i++) {
    const n = j * 31 + i, u = i / kol * 2 - 1, v = j / rad;
    const rund = 1 - (1 - v) * 0.22 * Math.abs(u);
    puffar.push([cx + u * hw * rund + (rnd(n) - 0.5) * 2, topp + v * H + Math.abs(u) * (1 - v) * 3 + Math.sin(t * 1.7 + n * 1.9) * 0.8, 3 + Math.floor(rnd(n, 2) * 3)]);
  }
  for (const [x, y, r] of puffar) boll(c, x, y, r + 1, SKUM.kant);
  R(c, cx - hw + 2, topp + 2, hw * 2 - 4, H - 2, SKUM.bas);                 // aldrig ett hål i mitten
  for (const [x, y, r] of puffar) boll(c, x, y + 0.5, r, SKUM.skugga);
  puffar.forEach(([x, y, r]) => boll(c, x - 0.6, y - 0.6, r - 1, SKUM.bas));
  puffar.forEach(([x, y, r], n) => { if (n % 2 === 0) { R(c, x - r * 0.5, y - r * 0.6, 2, 1, SKUM.ljus); R(c, x - r * 0.5, y - r * 0.6 + 1, 1, 1, SKUM.ljus); } else if (n % 5 === 1) R(c, x, y, 2, 1, n % 3 ? SKUM.rosa : SKUM.bla); });
}
// såpbubblor som stiger och spricker
export function ritaBubblor(c, cx, y, hw, t, antal = 7, hojd = 34) {
  for (let i = 0; i < antal; i++) {
    const u = (t * (0.28 + rnd(i, 5) * 0.2) + rnd(i, 6)) % 1, x = cx + (rnd(i, 7) * 2 - 1) * hw + Math.sin(t * 2 + i * 2) * 2, by = y - u * hojd;
    if (u > 0.93) { for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) R(c, x + a, by + b, 1, 1, '#ffffff'); continue; }
    const s = i % 3 === 0 ? 2 : 1;
    if (s === 2) { R(c, x - 1, by - 2, 3, 1, '#9fd4ee'); R(c, x - 1, by + 2, 3, 1, '#9fd4ee'); R(c, x - 2, by - 1, 1, 3, '#9fd4ee'); R(c, x + 2, by - 1, 1, 3, '#e8c4ec'); R(c, x - 1, by - 1, 1, 1, '#ffffff'); }
    else { R(c, x, by - 1, 1, 1, '#ffffff'); R(c, x - 1, by, 1, 1, '#9fd4ee'); R(c, x + 1, by, 1, 1, '#e8c4ec'); R(c, x, by + 1, 1, 1, '#9fd4ee'); }
  }
}
const utanTillbehor = (L) => ({ ...L, hat: null, glasses: null, bag: null, phones: null });
// bara huvudet: allt nedanför hakan klipps bort (24 rader av figurens 39)
const HAKA = 21;
function ritaHuvud(c, x, y, look, dir = 'down') {
  c.save(); c.beginPath(); c.rect(Math.round(x) - 14, Math.round(y) - 42, 28, 42 - HAKA); c.clip();
  drawPerson(c, x, y, utanTillbehor(look), dir, 0);
  c.restore();
}
// schampot i håret: en liten tofs som växer och guppar
function ritaTofs(c, x, y, t, k) {
  if (k <= 0) return;
  const h = Math.round(1 + k * 2), g = Math.round(Math.sin(t * 6));
  for (const [dx, dy, r] of [[-5, 1, 2], [5, 1, 2], [-2, -1, 3], [3, -1, 2], [0 + g, -h, 2]]) boll(c, x + dx, y + dy, r + 1, SKUM.kant);
  for (const [dx, dy, r] of [[-5, 1, 2], [5, 1, 2], [-2, -1, 3], [3, -1, 2], [0 + g, -h, 2]]) boll(c, x + dx, y + dy, r, SKUM.bas);
  R(c, x - 3, y - 3, 2, 1, SKUM.ljus); R(c, x + g - 1, y - h - 1, 1, 1, SKUM.ljus);
}

// Duschen: möbeln står kvar bakom, draperiet dras åt sidan, vattnet strilar och skummet växer.
// b = { x, y, w, h } (vänsterkant, fotlinje, mått). rita() ritar möbeln.
export function ritaDusch(c, b, look, t, u, rita) {
  rita();
  const cx = b.x + Math.round(b.w / 2), top = b.y - b.h;
  // kaklet innanför (draperiet är draget åt sidorna)
  const ix = b.x + 7, iw = b.w - 14, iy = top + 10, ih = b.h - 12;
  R(c, ix, iy, iw, ih, '#8fb4cc');
  for (let j = 0; j < ih; j += 5) R(c, ix, iy + j, iw, 1, '#7098b4');
  for (let i = 2; i < iw; i += 6) R(c, ix + i, iy, 1, ih, '#7ea6c0');
  R(c, ix, iy, iw, 1, '#4e7088'); R(c, ix, iy, 1, ih, '#5c809a');
  const skum = Math.min(1, u / 0.28) * (u > 0.86 ? Math.max(0.45, 1 - (u - 0.86) * 3) : 1);
  ritaHuvud(c, cx, b.y + 7, look);
  ritaTofs(c, cx, b.y - 29, t, u < 0.12 ? 0 : u > 0.78 ? Math.max(0, (0.9 - u) / 0.12) : Math.min(1, (u - 0.12) / 0.2));
  // strålarna: streck som faller från munstycket, ut åt sidorna
  for (let i = 0; i < 15; i++) {
    const v = (t * 2.6 + rnd(i, 3)) % 1, sx = (i / 14 * 2 - 1), x = cx + sx * (3 + v * 9), y = top + 7 + v * (b.h - 9);
    if (Math.abs(x - cx) < 5 && y > top + 11 && y < b.y - 13) continue;   // inte framför ansiktet
    R(c, x, y, 1, 3, i % 3 ? '#cfeeff' : '#ffffff');
  }
  // molnet täcker hela kroppen redan från första bildrutan (det växer i bredd och höjd)
  ritaSkummoln(c, cx, b.y - 9, b.y + 4, 11 + Math.round(skum * 4), t, 0.94 + skum * 0.06);
  // stänk och ånga
  for (let i = 0; i < 6; i++) { const v = (t * 1.8 + rnd(i, 9)) % 1, s = i % 2 ? 1 : -1; R(c, cx + s * (12 + v * 8), b.y + 1 - Math.sin(v * Math.PI) * 6, 1, 1, '#cfeeff'); }
  for (let i = 0; i < 4; i++) { const v = (t * 0.35 + i / 4) % 1; anga(c, cx + Math.sin(t + i * 2) * 8 + (i - 1.5) * 4, top - 2 - v * 16, 2 + Math.floor(v * 3), v); }
  ritaBubblor(c, cx, b.y - 12, 16, t, 7, 30);
}
// Badkaret och bubbelpoolen: huvudet över ett berg av skum, bubblor som stiger, en badanka som guppar.
export function ritaBad(c, b, look, t, u, rita, anka = true) {
  rita();
  const pool = b.w > 34, cx = b.x + Math.round(b.w / 2) + (pool ? 0 : 1), kant = b.y - b.h + (pool ? 12 : 7);
  const gupp = Math.round(Math.sin(t * 1.6));
  ritaHuvud(c, cx, kant + HAKA - 4 + gupp, look);
  ritaTofs(c, cx, kant + gupp - 19, t, u < 0.15 ? 0 : u > 0.85 ? Math.max(0, (0.97 - u) / 0.12) : Math.min(1, (u - 0.15) / 0.2));
  ritaSkummoln(c, cx, kant + 1 + gupp, kant + (pool ? 7 : 5), Math.round(b.w / 2) - (pool ? 7 : 3), t, 1);
  if (anka) { const ax = cx + (pool ? 14 : 9), ay = kant - 3 + Math.round(Math.sin(t * 2.4) * 1.2); R(c, ax - 3, ay - 1, 8, 5, '#8a5a10'); R(c, ax - 2, ay, 6, 3, '#ffd23f'); R(c, ax - 3, ay - 5, 6, 5, '#8a5a10'); R(c, ax - 2, ay - 4, 4, 4, '#ffe06a'); R(c, ax - 1, ay - 3, 1, 1, '#2a1c1e'); R(c, ax - 4, ay - 2, 2, 1, '#e8762a'); }
  ritaBubblor(c, cx, kant - 4, b.w / 2, t, pool ? 11 : 8, 36);
  for (let i = 0; i < 3; i++) { const v = (t * 0.3 + i / 3) % 1; anga(c, cx + (i - 1) * 9 + Math.sin(t + i) * 3, kant - 20 - v * 16, 2 + Math.floor(v * 3), v); }
}
// Tänderna: borstar mot kameran (borsten går fram och tillbaka, skum runt munnen), sköljer i handfatet, ler så det blänker.
export function ritaTander(c, x, y, look, t, u) {
  const L = { ...look, bag: null };
  if (u >= 0.68 && u < 0.86) {                                               // böjd över handfatet: sköljer
    drawPerson(c, x, y, L, 'up', 0);
    for (let i = 0; i < 6; i++) { const v = (t * 2 + i / 6) % 1; R(c, x + (i - 2.5) * 2 * (0.4 + v), y - 24 - Math.sin(v * Math.PI) * 5, 1, 2, i % 2 ? '#cfeeff' : '#ffffff'); }
    return;
  }
  drawPerson(c, x, y, L, 'down', u < 0.68 ? 11 : 0);
  const mx = Math.round(x), my = Math.round(y) - 25;
  if (u < 0.68) {
    const g = Math.round(Math.sin(t * 15) * 2), hud = look.skin || '#eec3a0';
    R(c, mx - 3, my, 6, 2, '#ffffff'); R(c, mx - 2, my + 2, 4, 1, '#dcecff'); if (u > 0.25) R(c, mx - 1, my + 3, 1, 1 + (Math.floor(t * 2) % 2), '#ffffff');   // löddret
    R(c, mx + g - 2, my - 1, 4, 3, '#1c5a9c'); R(c, mx + g - 1, my - 1, 3, 1, '#ffffff');       // borsthuvudet
    R(c, mx + g + 2, my, 7, 2, '#1c5a9c'); R(c, mx + g + 2, my, 7, 1, '#4ab4f0');                // skaftet
    R(c, mx + g + 7, my - 1, 3, 3, '#5a3a2a'); R(c, mx + g + 7, my - 1, 2, 3, hud);   // handen
    ritaBubblor(c, mx + 13, my - 2, 4, t, 3, 16); ritaBubblor(c, mx - 13, my, 3, t + 0.4, 2, 14);
  } else {                                                                    // det vita leendet
    R(c, mx - 2, my, 4, 1, '#ffffff'); R(c, mx - 1, my + 1, 2, 1, '#ffffff');
    const s = Math.floor(t * 8) % 3;
    for (const [dx, dy, q] of [[5, -2, s], [-6, 1, (s + 1) % 3], [2, 5, (s + 2) % 3]]) { R(c, mx + dx, my + dy - q, 1, 1 + 2 * q, '#ffffff'); R(c, mx + dx - q, my + dy, 1 + 2 * q, 1, '#fff2a0'); }
  }
}
// Händer och ansikte vid handfatet: stänk och lite tvål
export function ritaTvattaAv(c, x, y, look, t) {
  drawPerson(c, x, y, look, 'up', 0);
  for (let i = 0; i < 8; i++) { const v = (t * 2.2 + i / 8) % 1; R(c, x + (i - 3.5) * 2.4 * (0.4 + v), y - 22 - Math.sin(v * Math.PI) * 7, 1, i % 2 ? 2 : 1, i % 3 ? '#cfeeff' : '#ffffff'); }
  ritaBubblor(c, x, y - 24, 9, t, 4, 16);
}
// Flugorna och doften kring den som är smutsig
export function ritaFlugor(c, x, y, t) {
  for (let i = 0; i < 2; i++) { const v = (t * 0.35 + i / 2) % 1; const gles = v < 0.2 || v > 0.75; for (let j = 0; j < 7; j++) if (!gles || j % 2) R(c, x + (i ? 9 : -10) + Math.round(Math.sin(j * 0.9 + t * 3)), y - 26 - v * 14 - j, 1, 1, j % 3 ? '#8a9c3c' : '#c8dc70'); }
  for (let i = 0; i < 4; i++) {   // kroppen 2×2, ljusa vingar som slår
    const a = t * (2.4 + i * 0.6) + i * 1.7, fx = Math.round(x + Math.cos(a) * (11 + (i % 2) * 4)), fy = Math.round(y - 32 + Math.sin(a * 1.7) * 9), upp = Math.floor(t * 16 + i) % 2;
    R(c, fx - 1, fy - (upp ? 2 : 1), 1, 2, '#e8f2fa'); R(c, fx + 2, fy - (upp ? 2 : 1), 1, 2, '#e8f2fa');
    R(c, fx, fy, 2, 2, '#1c1622'); R(c, fx, fy, 1, 1, '#4a5a3a');
  }
}
// vad folk på stan säger till den som inte har tvättat sig (js/city/life.js)
const LUKTAR = [$t('Puh … vad är det som luktar?'), $t('Oj, är det flugor här?'), $t('En dusch hade varit skönt, va?'), $t('Hm, luktar det ost?')];
export const luktRad = () => ((window.SF?.game?.hygien ?? 100) <= SMUTSIG && Math.random() < 0.4 ? LUKTAR[Math.floor(Math.random() * LUKTAR.length)] : null);
