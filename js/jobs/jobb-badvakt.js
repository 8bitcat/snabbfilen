// 🛟 BADVAKTEN – jobbet i Vattenlandets badvaktstorn (Carl 2026-11-18: "Vattenlandet: … badvakt"). Man sitter i tornet
// med vågpoolen framför sig och ser badgästerna guppa. Då och då får någon kramp och viftar med armarna (HJÄLP!) – klicka
// på den så kastar du livbojen (rätt, lönen tickar). Klickar man på någon som bara simmar blir det FALSKT ALARM (avdrag),
// och väntar man för länge får Bosse hoppa i själv (missad). Barn som springer längs kanten ska visslas åt – klicka på
// dem innan de hunnit runt. När VÅGORNA kommer guppar alla mer och ropen hörs sämre. Sex räddningar i rad = GULDVISSLAN
// (bonus). Takten följer vanan (planOf → P.pace).
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, hash, mul, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { VATTEN, KROK, GLANS, DAL, malaVatten, krusningar, vattenlinje, vnoise } from '../arenan/simhall-vatten.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { ritaBadring, ritaPlask } from '../vattenlandet/deko.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const POOL = { x0: 24, y0: 42, x1: 360, y1: 172 };
const TORN = { x: 192, y: 206 };
const N_SIM = 8;
const BADFARGER = [0xe04848, 0x3a7bd5, 0xf0c030, 0x46a35a, 0xe060a0, 0xf07e24];

// ---------- bakgrunden (målas en gång, delas av alla pass) ----------
const { tone, fyll } = PENNOR;
const { VIT, RODT } = FARGER;
const PLATTA = [0xb29c76, 0xc4b08c, 0xd6c4a2, 0xe4d6b8, 0xf2e8d0];
const FOG = 0xa08c6a;
const STEN = [0x8a949a, 0xacb4b8, 0xcacfd0, 0xe2e4e0, 0xf6f6f0];
const STAL = [0x444e5a, 0x66727c, 0x909ca6, 0xbac4ca, 0xe0e6ea];
const HACK = [0x1e4a26, 0x2c6434, 0x3e8044, 0x5a9c56, 0x86bc70];
const GULR = [0x8a5e08, 0xc89018, 0xe8b428, 0xf8d050, 0xfff0a0];
const BLAR = [0x163a78, 0x22509e, 0x3070c4, 0x4a8cdc, 0x7cb0ec];
const GRONR = [0x1e5a34, 0x2a7a46, 0x3c9a5a, 0x62b878, 0x9ad4a8];
const TERR = [0x6a2e1a, 0x944428, 0xbc5e34, 0xd8804c, 0xeca878];
const SKIN = [0xa86a44, 0xc88a5e, 0xe0a97f, 0xf0c8a0];
const SKUGGA = 0x2a2014;
function markskugga(P, cx, cy, rx, ry, a = 0.28) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, SKUGGA, a); }
// solstol sedd från sidan: ryggstödet uppfällt till vänster, dynan randig; badgäst eller handduk
function solstol(P, x, y, pal, gast) {
  markskugga(P, x + 20, y + 11, 18, 2.5);
  for (const lx of [x + 4, x + 30]) { P.vl(lx, y + 6, 5, VIT[1]); P.vl(lx + 1, y + 6, 5, VIT[0]); }
  fyll(P, x + 2, y + 4, x + 34, y + 6, (X, Y) => (Y === y + 4 ? VIT[4] : Y === y + 6 ? VIT[1] : VIT[3]));      // ramen
  fyll(P, x, y - 6, x + 8, y + 4, (X, Y) => { const n = X - x; if (Y < y - 6 + Math.max(0, 4 - n)) return null; return (n + Y) % 4 === 0 ? 0xf6f6f0 : tone(pal, 0.66 - n * 0.03 + (Y === y - 6 + Math.max(0, 4 - n) ? 0.2 : 0), X, Y); });   // ryggstödet
  fyll(P, x + 9, y + 1, x + 34, y + 3, (X, Y) => ((X - x) % 5 === 0 ? 0xf6f6f0 : tone(pal, Y === y + 1 ? 0.82 : 0.56, X, Y)));   // dynan
  if (gast) {
    const [hud, drakt, har] = gast;
    fyll(P, x + 3, y - 6, x + 7, y - 2, (X, Y) => (Y <= y - 5 || X === x + 3 ? har : tone(hud, 0.6 - (X - x - 3) * 0.06, X, Y)));   // huvudet mot ryggstödet
    P.px(x + 6, y - 3, 0x2a1a14);
    fyll(P, x + 7, y - 2, x + 18, y + 0, (X, Y) => tone(drakt, Y === y - 2 ? 0.8 : 0.55, X, Y));                // baddräkten
    fyll(P, x + 19, y - 1, x + 32, y + 0, (X, Y) => tone(hud, Y === y - 1 ? 0.75 : 0.45, X, Y));                // benen
    fyll(P, x + 8, y - 4, x + 14, y - 3, (X, Y) => tone(hud, Y === y - 4 ? 0.8 : 0.55, X, Y));                  // armen bakom huvudet
  } else {
    fyll(P, x + 20, y - 1, x + 31, y + 2, (X, Y) => ((X - x) % 3 === 0 ? 0xf6f6f0 : tone(BLAR, Y === y - 1 ? 0.8 : 0.5, X, Y)));   // hopvikt handduk
  }
}
function parasoll(P, cx, foty, palA, palB) {
  const top = foty - 38, ry = 11, rx = 19;
  markskugga(P, cx + 9, foty + 1, 15, 3.5, 0.22);
  P.vl(cx, top + 4, foty - top - 4, VIT[3]); P.vl(cx + 1, top + 4, foty - top - 4, VIT[1]);
  P.rect(cx - 3, foty - 1, 8, 2, STAL[1]); P.hl(cx - 3, foty - 1, 8, STAL[3]);
  for (let y = top; y <= top + ry + 2; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (top + ry - y) / ry;
    if (dy < 0) { if (y <= top + ry + 1 && Math.abs(dx) <= 1 && ((x - cx + 40) % 6) < 4 - (y - top - ry)) P.px(x, y, mul((((x - cx + 40) / 6) | 0) % 2 ? palA[1] : palB[1], 0.9)); continue; }   // de bågiga flikarna
    if (dx * dx + dy * dy > 1) continue;
    const seg = Math.floor((Math.atan2(dy, dx) / Math.PI) * 6), pal = seg % 2 ? palA : palB;
    P.px(x, y, tone(pal, 0.75 - dx * 0.25 - (1 - dy) * 0.15, x, y));
  }
  P.rect(cx, top - 2, 2, 3, VIT[4]);
}
function livboj(P, cx, cy, r = 6) {
  for (let y = cy - r - 1; y <= cy + r + 1; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d > r + 0.5 || d < r * 0.45) continue;
    if (d > r - 0.5) { P.px(x, y, RODT[0]); continue; }
    const an = Math.atan2(y - cy, x - cx), q = ((an + Math.PI) / (Math.PI / 2)) | 0, lys = -(Math.cos(an) + Math.sin(an)) * 0.18;
    P.px(x, y, q % 2 ? tone(RODT, 0.55 + lys, x, y) : tone(VIT, 0.7 + lys, x, y));
  }
}
let BGc = null;
function badvaktBg() {
  if (BGc) return BGc;
  const P = new Pix(FW, FH), { x0, y0, x1, y1 } = POOL;
  // sandstensplattor i förband: ljus överkant och vänsterkant, fogar, några blöta plattor nära kanten
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const rad = (y / 16) | 0, xo = x + (rad & 1) * 16, lx = xo % 32, ly = y % 16;
    if (lx === 31 || ly === 15) { P.px(x, y, FOG); continue; }
    const px = (xo / 32) | 0, nara = (y > y1 + 6 && y < y1 + 22) || x < x0 - 4 || x > x1 + 4;
    let i = 3 - (hash(px, rad, 3) < 0.3 ? 1 : 0) - (nara && hash(px, rad, 4) < 0.22 ? 1 : 0);   // platta toner per platta (blöta plattor ett steg mörkare)
    if (lx === 0 || ly === 0) i += 1; else if (ly === 14) i -= 1;
    P.px(x, y, PLATTA[Math.max(0, Math.min(4, i))]);
  }
  // häcken och den låga muren bakom vågmaskinen (överst, under passets remsa)
  for (let y = 4; y < 22; y++) for (let x = 0; x < FW; x++) {
    const kant = 8 + Math.round(vnoise(x, 0, 5, 31) * 4);
    if (y < kant) continue;
    const blad = vnoise(x * 0.9, y * 0.9, 3, 32);
    P.px(x, y, y === kant ? HACK[4] : tone(HACK, 0.62 - (y - kant) * 0.035 + (blad - 0.5) * 0.5, x, y));
  }
  for (let x = 0; x < FW; x++) { P.px(x, 20, STEN[4]); P.px(x, 21, STEN[2]); }
  // vågmaskinen: betonghus med fyra galler och varningsrand
  fyll(P, x0 - 6, 22, x1 + 6, 35, (X, Y) => {
    if (Y <= 23) return Y === 22 ? STEN[4] : STEN[3];
    if (Y >= 34) return ((X + Y) >> 2) & 1 ? 0x2a2620 : GULR[2];
    const g = (X - x0 + 400) % 84, gx = g - 12;
    if (gx >= 0 && gx < 60 && Y >= 26 && Y <= 32) {
      if (Y === 26 || gx === 0) return mul(STEN[0], 0.7);
      return gx % 5 === 2 ? STAL[2] : Y > 30 ? VATTEN[0] : 0x1a222c;
    }
    return tone(STEN, 0.55 - (X - x0) / (x1 - x0) * 0.15 + (Y === 24 ? 0.25 : 0), X, Y);
  });
  P.vl(x0 - 7, 22, 14, mul(STEN[0], 0.7)); P.vl(x1 + 7, 22, 14, mul(STEN[0], 0.7)); P.darken(x1 + 8, 23, 2, 13, 0.82);
  // kantstenen med ränna runt poolen och dess skugga på plattorna
  for (let y = y0 - 6; y <= y1 + 7; y++) for (let x = x0 - 7; x <= x1 + 7; x++) {
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
    const e = Math.max(x0 - x, x - x1, y0 - y, y - y1), hor = y < y0 || y > y1;
    if (e === 7) { if (y > y1 || x > x1) P.darken(x, y, 1, 1, 0.8); continue; }
    if (e === 1) { P.px(x, y, (hor ? x : y) % 3 === 0 ? 0x5a6c7c : 0x2a3846); continue; }
    const fog = (hor ? x - x0 + 600 : y - y0 + 600) % 14 === 0;
    const v = e === 6 ? (y < y0 || x < x0 ? 0.95 : 0.2) : e === 5 ? 0.82 : e === 2 ? 0.42 : 0.62;
    P.px(x, y, fog ? STEN[1] : tone(STEN, v, x, y));
  }
  // vattnet: djupt vid vågmaskinen, grunt mot trappan; flytlinan som håller badgästerna borta från gallren
  const LINA = y0 + 12;
  malaVatten(P, x0, y0, x1, y1, {
    seed: 2200,
    djup: (x, y) => 1 - (y - y0) / (y1 - y0) * 0.85,
    steg: (x, y) => {
      const d = Math.min(x - x0, x1 - x, y1 - y), dt = y - y0;
      if (d === 0 || dt === 0) return -4;
      if (d === 1 || dt <= 3) return -2;
      return y === LINA + 2 || y === LINA + 3 ? -1 : 0;
    },
  });
  for (let x = x0 + 2; x < x1 - 1; x++) { const pal = (x >> 2) & 1 ? RODT : VIT; if ((x & 3) === 3) { P.px(x, LINA, mul(pal[1], 0.8)); P.px(x, LINA + 1, mul(pal[0], 0.9)); continue; } P.px(x, LINA, pal[pal === VIT ? 4 : 3]); P.px(x, LINA + 1, pal[pal === VIT ? 2 : 1]); }
  // trappan under vattnet i sydvästra hörnet och dess räcken
  const tx0 = x0 + 4, tx1 = x0 + 36;
  for (let k = 0; k < 3; k++) {
    const sy0 = y1 - 6 * (k + 1) + 1, sy1 = y1 - 6 * k - (k === 0 ? 1 : 0);
    fyll(P, tx0, sy0, tx1, sy1, (X, Y) => (Y === sy0 ? VATTEN[6 - k] : Y === sy1 && k > 0 ? VATTEN[2] : X === tx1 ? VATTEN[3] : VATTEN[5 - k]));
  }
  for (const rx of [tx0 - 2, tx1 + 2]) { for (let y = y1 - 17; y <= y1 + 4; y++) { P.px(rx, y, y < y1 - 3 ? VATTEN[6] : STAL[4]); P.px(rx + 1, y, y < y1 - 3 ? VATTEN[3] : STAL[2]); } P.px(rx, y1 - 18, STAL[4]); }
  // badvaktstornets plattform (man står på den och ser ut över poolen): vitmålade plankor, räcket i rött och vitt
  const T0 = TORN.x - 40, T1 = TORN.x + 40, TY = 188;
  for (let x = T1 + 1; x < T1 + 6; x++) for (let y = TY + 2; y < FH; y++) if (bayer(x, y) < 0.9 - (x - T1) * 0.14) P.darken(x, y, 1, 1, 0.78);
  fyll(P, T0, TY, T1, FH - 1, (X, Y) => { const ly = (Y - TY) % 6; return X === T0 ? VIT[4] : X === T1 ? VIT[0] : ly === 5 ? VIT[1] : tone(VIT, 0.7 - (X - T0) / 80 * 0.25 + (ly === 0 ? 0.2 : 0), X, Y); });
  fyll(P, T0 - 3, TY - 3, T1 + 3, TY - 1, (X, Y) => (Y === TY - 3 ? RODT[3] : Y === TY - 1 ? RODT[0] : RODT[2]));
  for (let x = T0; x <= T1; x += 10) { P.rect(x, TY - 1, 2, 4, VIT[4]); P.px(x + 1, TY + 2, VIT[1]); }
  P.vl(T0 - 4, TY - 3, FH - TY + 3, mul(PLATTA[1], 0.6)); P.vl(T1 + 4, TY - 3, FH - TY + 3, mul(PLATTA[1], 0.6));
  livboj(P, T1 - 8, TY + 6); fyll(P, T0 + 3, TY + 2, T0 + 6, TY + 16, (X, Y) => tone(RODT, 0.7 - (X - T0 - 3) * 0.1 + (Y === TY + 2 ? 0.2 : 0), X, Y)); P.hl(T0 + 3, TY + 5, 4, VIT[4]); P.hl(T0 + 3, TY + 13, 4, VIT[4]);
  // solstolar med badgäster och parasoll längs nedre kanten
  solstol(P, 12, 194, RODT, [SKIN, BLAR, 0x3b2619]);
  solstol(P, 64, 194, GULR, null);
  parasoll(P, 112, 198, RODT, VIT);
  parasoll(P, 262, 198, BLAR, VIT);
  solstol(P, 282, 194, BLAR, [[0x7a4a2e, 0x9a643e, 0xb8805a, 0xd4a07a], RODT, 0x1a1210]);
  solstol(P, 332, 194, GRONR, null);
  // på sidorna: livbojen på sin stolpe och en kruka med en palm
  markskugga(P, 12, 132, 6, 2); P.vl(8, 104, 28, STAL[3]); P.vl(9, 104, 28, STAL[1]); livboj(P, 9, 110);
  markskugga(P, 379, 134, 7, 2.5);
  fyll(P, 369, 122, 381, 133, (X, Y) => tone(TERR, 0.66 - (X - 369) * 0.04 + (Y === 122 ? 0.24 : 0), X, Y)); P.hl(368, 121, 15, TERR[4]);
  for (let k = 0; k < 7; k++) { const an = -Math.PI * (0.1 + k / 6 * 0.8); for (let r = 2; r < 13; r++) { const lx = Math.round(375 + Math.cos(an) * r), ly = Math.round(120 + Math.sin(an) * r * 0.9 + (r * r) / 22); P.px(lx, ly, r < 5 ? GRONR[1] : GRONR[k % 2 ? 2 : 3]); if (r > 4) P.px(lx, ly + 1, GRONR[0]); } }
  BGc = P.flush(); return BGc;
}

export function makeJobbBadvakt(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 2741 + 9001) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 12;
  const simmare = Array.from({ length: N_SIM }, (_, i) => ({ look: { ...makeLook(), kid: i % 3 === 0, hat: null, top: 'tee', shirt: '#' + BADFARGER[i % 6].toString(16).padStart(6, '0'), bottom: 'shorts' }, x: POOL.x0 + 30 + ((i % 4) * 80) + (rnd() - 0.5) * 20, y: POOL.y0 + 30 + Math.floor(i / 4) * 60 + (rnd() - 0.5) * 20, f: i * 1.3, ring: i % 2 ? BADFARGER[(i + 2) % 6] : null, st: 'lugn', t: 0, dur: 0 }));   // st: lugn | nod | raddad | sjunker
  let streak = 0, nextT = 2.5, auto = true, boj = null, vagT = 20, visselT = 0, lopare = null, plask = [];
  const patience = () => Math.max(3.2, 6 / (P.pace || 1));
  const gap = () => (2.2 + rnd() * 2.2) / (P.pace || 1);
  const vagor = () => (vagT % 60) >= 42;
  const vagStyrka = () => { if (!vagor()) return 0; const u = ((vagT % 60) - 42) / 18; return Math.sin(u * Math.PI); };
  function nod(i = -1) {
    const lediga = simmare.map((s, k) => (s.st === 'lugn' ? k : -1)).filter((k) => k >= 0);
    if (!lediga.length) return -1;
    if (i < 0 || simmare[i]?.st !== 'lugn') i = lediga[(rnd() * lediga.length) | 0];
    simmare[i].st = 'nod'; simmare[i].t = patience(); simmare[i].dur = patience();
    return i;
  }
  function spring() { if (lopare) return false; lopare = { x: POOL.x0 - 10, y: POOL.y1 + 10, v: 70 / (P.pace || 1) * 1.1, look: { ...makeLook(), kid: true, hat: null, top: 'tee', bottom: 'shorts' } }; return true; }
  function radda(i) {
    if (done || boj) return null;
    const s = simmare[i]; if (!s) return null;
    if (s.st === 'nod') { boj = { i, t: 0, x0: TORN.x, y0: TORN.y - 30, x1: s.x, y1: s.y }; play('slide'); return 'boj'; }
    if (s.st === 'lugn') { stats.fel++; streak = 0; play('miss'); pops.add(s.x, s.y - 30, $t('FALSKT ALARM!'), '#ff6a6a'); return 'fel'; }
    return null;
  }
  function bojFram() {
    const s = simmare[boj.i]; boj = null;
    if (!s || s.st !== 'nod') return;
    s.st = 'raddad'; s.t = 1.6; stats.ok++; streak++;
    pops.add(s.x, s.y - 30, $t('RÄDDAD!'), '#8ae08a'); pops.add(s.x, s.y - 42, `+${wage} kr`, '#ffd23f'); play('ok');
    plask.push({ x: s.x, y: s.y + 2, t: 0 });
    if (streak % 6 === 0) { stats.boxes++; pops.add(FW / 2, 28, $t('GULDVISSLAN!'), '#ffd23f'); play('fanfare'); }
  }
  function vissla() {
    if (done) return false;
    visselT = 0.6; play('pling');
    if (lopare) { stats.ok++; streak++; pops.add(lopare.x, lopare.y - 30, $t('SPRING INTE!'), '#8ae08a'); pops.add(lopare.x, lopare.y - 42, `+${wage} kr`, '#ffd23f'); lopare = null; if (streak % 6 === 0) { stats.boxes++; pops.add(FW / 2, 28, $t('GULDVISSLAN!'), '#ffd23f'); play('fanfare'); } return true; }
    return false;
  }
  function update(dt) {
    pops.update(dt); vagT += dt;
    if (visselT > 0) visselT -= dt;
    for (const p of plask) p.t += dt; plask = plask.filter((p) => p.t < 0.8);
    const st = vagStyrka();
    for (const s of simmare) {
      if (s.st === 'lugn' || s.st === 'nod') { s.x += Math.sin(t * 0.4 + s.f) * (3 + st * 6) * dt; s.y += Math.cos(t * 0.3 + s.f) * (2 + st * 4) * dt; s.x = Math.max(POOL.x0 + 16, Math.min(POOL.x1 - 16, s.x)); s.y = Math.max(POOL.y0 + 18, Math.min(POOL.y1 - 10, s.y)); }
      if (s.st === 'nod' && !done) { s.t -= dt; if (s.t <= 0) { s.st = 'sjunker'; s.t = 1.4; stats.miss++; streak = 0; play('miss'); pops.add(s.x, s.y - 30, $t('BOSSE FICK HOPPA I …'), '#ff6a6a'); if (boj && boj.i === simmare.indexOf(s)) boj = null; } }
      else if (s.st === 'raddad' || s.st === 'sjunker') { s.t -= dt; if (s.t <= 0) s.st = 'lugn'; }
    }
    if (boj) { boj.t += dt; if (boj.t >= 0.5) bojFram(); }
    if (lopare) { lopare.x += lopare.v * dt; if (lopare.x > POOL.x1 + 10) { lopare = null; if (!done) { stats.miss++; streak = 0; play('miss'); pops.add(POOL.x1, POOL.y1 - 10, $t('HALKADE – AJ!'), '#ff6a6a'); } } }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; boj = null; play('fanfare'); return; }
    if (auto && (nextT -= dt) <= 0) { if (rnd() < 0.25) spring(); else nod(); nextT = gap(); }
  }

  // ---------- bilden ----------
  // Omritad 2026-12-21 i stadens stil (som Landet i v0.196.0): sandstensplattor med ramp, kantsten med ränna, vattnet
  // med flodens ramp och krusningar (js/arenan/simhall-vatten.js), vågmaskinens galler, trappan under vattnet,
  // solstolar med badgäster, parasoll och badvaktstornets plattform – allt med ljus uppifrån vänster och markskugga.
  function paintBg() { return badvaktBg(); }
  function ritaVagor(ctx, st) {
    const x0 = POOL.x0 + 5, x1 = POOL.x1 - 5, y0 = POOL.y0 + 6, y1 = POOL.y1 - 3;
    krusningar(ctx, x0, y0, x1, y1, vagT, { tat: 640, seed: 2300, dir: 'y', styrka: st });
    if (st < 0.05) return;
    // vågfronterna rullar från vågmaskinen mot trappan: krön ett steg ljusare, dalen under ett steg mörkare
    const n = 6, krona = [], dal = [], skum = [];
    for (let k = 0; k < n; k++) {
      const u = ((vagT * (0.08 + st * 0.12) + k / n) % 1), y = y0 + 2 + u * (y1 - y0 - 6);
      for (let x = x0; x < x1 - 1; x += 2) {
        if (hash(x >> 3, k * 13 + Math.floor(vagT * 0.5), 91) > 0.25 + st * 0.7) continue;
        const yy = Math.round(y + Math.sin(x / 18 + vagT * 2 + k) * (1.5 + st * 3));
        if (yy < y0 || yy > y1 - 2) continue;
        krona.push(x, yy); dal.push(x, yy + 1);
        if (st > 0.55 && hash(x >> 1, k + Math.floor(vagT * 4), 92) > 0.8) skum.push(x, yy - 1);
        if (st > 0.4) dal.push(x, yy + 2);
      }
    }
    ctx.fillStyle = DAL; for (let i = 0; i < dal.length; i += 2) ctx.fillRect(dal[i], dal[i + 1], 2, 1);
    ctx.fillStyle = KROK; for (let i = 0; i < krona.length; i += 2) ctx.fillRect(krona[i], krona[i + 1], 2, 1);
    ctx.fillStyle = GLANS; for (let i = 0; i < skum.length; i += 2) ctx.fillRect(skum[i], skum[i + 1], 2, 1);
  }
  const gupp = (f) => Math.round(Math.sin(vagT * (2 + vagStyrka() * 3) + f) * (1 + vagStyrka() * 3));
  function ritaSimmare(ctx, s, i) {
    const dy = gupp(s.f);
    if (s.st === 'sjunker') { const u = 1 - s.t / 1.4; ctx.save(); ctx.beginPath(); ctx.rect(s.x - 20, s.y - 60, 40, 50 + dy - u * 14); ctx.clip(); drawPerson(ctx, s.x, s.y + 10 + dy + u * 14, s.look, 'down', 10); ctx.restore(); for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(s.x - 6 + k * 5, s.y - 4 - ((vagT * 20 + k * 7) % 12), 2, 2); } return; }
    ctx.save(); ctx.beginPath(); ctx.rect(s.x - 20, s.y - 60, 40, (s.look.kid ? 56 : 50) + dy); ctx.clip();   // vattenlinjen vid midjan (barnen är kortare)
    const frame = s.st === 'nod' ? ((Math.floor(t * 8) & 1) ? 10 : 11) : s.st === 'raddad' ? 10 : 0;
    drawPerson(ctx, s.x, s.y + 10 + dy, s.look, 'down', frame);
    ctx.restore();
    if (!s.ring && s.st !== 'raddad') vattenlinje(ctx, s.x, s.y + dy + (s.look.kid ? -4 : -10), s.look.kid ? 5 : 6, vagT);
    if (s.ring || s.st === 'raddad') ritaBadring(ctx, s.x, s.y + dy + 2, s.st === 'raddad' ? 0xd8343c : s.ring);
    if (s.st === 'nod') {
      const st = vagStyrka(), hjalp = s.dur - s.t > 0.5 - st * 0.3;
      if (hjalp) { const txt = $t('HJÄLP!'), w = textW(SMALL, txt) + 8, x = s.x - (w >> 1), y = s.y - 50 + dy; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 9); ctx.fillRect(x + w, y + 1, 1, 9); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 11, w - 2, 1); ctxText(ctx, SMALL, txt, x + 4, y + 3, '#d8343c'); }
      const k = Math.max(0, s.t / s.dur); ctx.fillStyle = '#2a2430'; ctx.fillRect(s.x - 10, s.y - 36 + dy, 20, 3); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(s.x - 10, s.y - 36 + dy, Math.round(20 * k), 3);
      for (let k2 = 0; k2 < 4; k2++) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(Math.round(s.x - 12 + k2 * 8 + Math.sin(t * 9 + k2) * 2), Math.round(s.y - 2 + dy + Math.cos(t * 7 + k2) * 2), 2, 1); }   // plaskande
    }
    void i;
  }
  function ritaBoj(ctx) {
    if (!boj) return;
    const u = boj.t / 0.5, x = boj.x0 + (boj.x1 - boj.x0) * u, y = boj.y0 + (boj.y1 - boj.y0) * u - Math.sin(u * Math.PI) * 30;
    ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(TORN.x, TORN.y - 28); ctx.lineTo(x, y); ctx.stroke();
    ritaBadring(ctx, x, y + 6, 0xd8343c);
  }
  function ritaLopare(ctx) {
    if (!lopare) return;
    drawPerson(ctx, lopare.x, lopare.y, lopare.look, 'right', [1, 3, 2, 3][Math.floor(t * 10) % 4]);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(120,160,200,.6)'; ctx.fillRect(Math.round(lopare.x - 8 - k * 5), lopare.y - 1, 2, 1); }
  }
  function ritaTorn(ctx) {
    const look = A.avatar?.look || makeLook();
    drawPerson(ctx, TORN.x, TORN.y, { ...look, hat: 'cap', cap: '#f4f1ea', top: 'tee', shirt: '#d8343c' }, 'up', visselT > 0 ? 10 : 0);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(TORN.x - 6, TORN.y - 30, 12, 3); ctx.fillStyle = '#d8343c'; ctx.fillRect(TORN.x - 4, TORN.y - 30, 2, 3); ctx.fillRect(TORN.x + 1, TORN.y - 30, 2, 3);
    if (visselT > 0) { ctxText(ctx, BIG, $t('PRRRIIIT!'), TORN.x + 14, TORN.y - 44, '#ffd23f'); }
    const h = $t('KLICKA PÅ DEN SOM BEHÖVER HJÄLP · VISSLA ÅT DEN SOM SPRINGER'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, FH - 10, '#8a8a92');
  }

  return {
    get worldX() { return TORN.x; }, get worldY() { return TORN.y; },
    update,
    down(x, y) {
      if (done) return;
      if (lopare && Math.abs(x - lopare.x) < 14 && y > lopare.y - 34 && y < lopare.y + 6) { vissla(); return; }
      let best = -1, bd = 1e9;
      simmare.forEach((s, i) => { const d = Math.hypot(x - s.x, y - (s.y - 10)); if (d < 16 && d < bd) { bd = d; best = i; } });
      if (best >= 0) { radda(best); return; }
      if (y >= POOL.y1 + 2) vissla();
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (k === ' ' || k === 'Enter') vissla();
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      const st = vagStyrka();
      ritaVagor(ctx, st);
      const items = simmare.map((s, i) => ({ fy: s.y, draw: () => ritaSimmare(ctx, s, i) }));
      for (const p of plask) items.push({ fy: p.y + 1, draw: () => ritaPlask(ctx, p.x, p.y, p.t / 0.8) });
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
      ritaLopare(ctx);
      ritaBoj(ctx);
      ritaTorn(ctx);
      if (st > 0.2) { const s = $t('VÅGORNA ÄR IGÅNG'); ctx.fillStyle = 'rgba(20,60,120,.8)'; ctx.fillRect((FW - textW(SMALL, s)) / 2 - 5, 22, textW(SMALL, s) + 10, 11); ctxText(ctx, SMALL, s, (FW - textW(SMALL, s)) >> 1, 25, '#ffffff'); }
      if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 34, '#ffd23f'); }
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('BADVAKTEN') });
      if (done) { ctx.fillStyle = 'rgba(20,60,120,.5)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, boj: !!boj, lopare: lopare ? { x: Math.round(lopare.x) } : null, vagor: vagor(), simmare: simmare.map((s) => ({ st: s.st, x: Math.round(s.x), y: Math.round(s.y), t: +s.t.toFixed(1) })) }),
      auto: (on) => { auto = !!on; },
      nod: (i) => nod(i),
      spring: () => spring(),
      radda: (i) => radda(i),
      vissla: () => vissla(),
      simSpot: (i) => ({ x: simmare[i].x, y: simmare[i].y - 10 }),
      loparSpot: () => (lopare ? { x: lopare.x, y: lopare.y - 14 } : null),
      vagT: (v) => { if (v != null) vagT = v; return vagT; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
