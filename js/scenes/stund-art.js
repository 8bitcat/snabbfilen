// 💛 STUNDENS GRAFIK (js/scenes/stund.js): bakgrunderna till parken, kaféet, restaurangen, bion, vardagsrummet, köket och
// Neonklubben, de sittande figurerna och småsakerna. Bakgrunderna målas EN gång per plats och tid på dygnet med Pix och
// cachas. Samma regler som resten av staden (docs/PIXELGRAFIK.md): ett pixelkorn, ramper, dither, färgad kontur.
// Världen är 440 × 250; scenen väljer utsnittet. De två står med fötterna runt (220, 150).
import { Pix, SMALL, text, textW, mix, mul, hash, bayer, css } from '../core/floor-pix.js';
import { personSprite } from '../core/people.js';
import { malaVatten } from '../arenan/simhall-vatten.js';
import { utsikt } from './hotell-art.js';
import { paintKlubbBg } from './klubb-art.js';
import { propKit } from '../city/props.js';
import { $t } from '../core/i18n.js';

export const BW = 440, BH = 250, MX = 220;
const SK = 0x1c0e16;
const TRA = [0x2e1a10, 0x4a2c1a, 0x6e4428, 0x94603a, 0xb88250, 0xd8a870];
const LJUST = [0x7e5a38, 0xa67c4e, 0xc89a64, 0xdcb47c, 0xeccc98];
const GRADD = [0x9c8058, 0xc8aa7c, 0xe4cda0, 0xf4e4c0, 0xfff6e0];
const VIN = [0x2e0c18, 0x4a1424, 0x6e1e34, 0x922c46, 0xb84a62];
const GULD = [0x5a3a14, 0x8a6020, 0xc89a3a, 0xf0d070, 0xfff0b0];
const GRON = [0x0e2422, 0x163634, 0x204a46, 0x2e625c, 0x4a8478];
const LINNE = [0xa8a4a8, 0xccc8c8, 0xe4e0dc, 0xf4f1ea, 0xffffff];
const STAL = [0x3a3e48, 0x5a606c, 0x8a909a, 0xc0c4d0, 0xe8ecf4];
const SVART = [0x0c0a10, 0x18161e, 0x26242e, 0x3a3846, 0x5a5868];
const BLAD = [0x1e4a26, 0x2c6832, 0x3f8a3e, 0x62ac50, 0x92d070];
const BLA = [0x1c2c48, 0x2a4468, 0x3c628e, 0x5a86b0, 0x8ab0d0];
const ROD = [0x3a0c16, 0x5e1420, 0x8a1e2c, 0xb4303a, 0xd8545a];
const TEGEL = [0x5a2c22, 0x7c3e2e, 0x9a523c, 0xb4684c, 0xcc8462];

// ================= hjälp =================
const S = new Map();
export function bild(key, w, h, ax, ay, fn) { let s = S.get(key); if (!s) { const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay }; S.set(key, s); } return s; }
export const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
export const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const mark = (P, x0, x1, y = 0) => { P.rect(x0 + 1, y, x1 - x0, 2, SK, 0.34); P.rect(x0 + 3, y + 2, x1 - x0 - 3, 1, SK, 0.2); };
const oval = (P, cx, cy, rx, ry, fn) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d <= 1) { const c = fn(x, y, d); if (c !== null) P.px(cx + x, cy + y, c); } } };
// en låda i en ramp: ljus ovankant och vänsterkant, mörk högerkant och nederkant
function lada(P, x, y, w, h, C, b = 2) { const n = C.length - 1; P.rect(x, y, w, h, C[b]); P.hl(x, y, w, C[Math.min(n, b + 2)]); P.vl(x, y + 1, h - 1, C[Math.min(n, b + 1)]); P.vl(x + w - 1, y + 1, h - 1, C[Math.max(0, b - 1)]); P.hl(x + 1, y + h - 1, w - 1, C[Math.max(0, b - 2)]); }
const BG = new Map();
const cachad = (key, fn) => { let c = BG.get(key); if (!c) { c = fn(); BG.set(key, c); } return c; };
function plankgolv(P, y0, C, s = 0) {
  // plankor 9 rader höga, varje planka i en egen ton, med ljus överkant, mörk fog och lite ådring
  for (let y = y0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const r = ((y - y0) / 9) | 0, iy = (y - y0) % 9, k = ((x + r * 37 + s) / 58) | 0, ix = (x + r * 37 + s) % 58, v = hash(k, r, 71 + s);
    let t = v < 0.3 ? 1 : v < 0.8 ? 2 : 3;
    if (iy === 8 || ix === 0) t = 0; else if (iy === 0) t = Math.min(4, t + 1); else if (hash((x / 7) | 0, y, 72 + s) > 0.9) t = Math.max(1, t - 1);
    P.px(x, y, C[t]);
  }
  vagskugga(P, y0);
}
function vagskugga(P, y0) { P.darken(0, y0, BW, 2, 0.6); P.darken(0, y0 + 2, BW, 2, 0.76); P.darken(0, y0 + 4, BW, 2, 0.88); }
function gardin(P, x, y0, w, h, C) { const F = [1, 2, 3, 4, 3, 2, 2, 1, 0]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let k = F[i % 9]; if (j < 3 || j > h - 5) k = Math.max(0, k - 1); P.px(x + i, y0 + j, C[k]); } }
// ett fönster med utsikt över staden: karm, spröjs och en glansstrimma
function fonster(P, x0, y0, x1, y1, tid, C, sprojs = 2) {
  P.rect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8, C[2]); P.hl(x0 - 4, y0 - 4, x1 - x0 + 8, C[4]); P.vl(x0 - 4, y0 - 4, y1 - y0 + 8, C[3]); P.vl(x1 + 3, y0 - 3, y1 - y0 + 7, C[1]); P.hl(x0 - 4, y1 + 3, x1 - x0 + 8, C[0]);
  utsikt(P, x0, y0, x1, y1, tid);
  P.hl(x0, y0, x1 - x0, SK, 0.5); P.vl(x0, y0, y1 - y0, SK, 0.35);
  for (let k = 1; k < sprojs; k++) { const x = Math.round(x0 + (x1 - x0) * k / sprojs); P.rect(x - 1, y0, 3, y1 - y0, C[3]); P.vl(x - 1, y0, y1 - y0, C[4]); P.vl(x + 1, y0, y1 - y0, C[1]); }
  P.rect(x0 - 7, y1 + 4, x1 - x0 + 14, 4, C[3]); P.hl(x0 - 7, y1 + 4, x1 - x0 + 14, C[4]); P.hl(x0 - 7, y1 + 7, x1 - x0 + 14, C[0]); P.hl(x0 - 6, y1 + 8, x1 - x0 + 14, SK, 0.35);
}
function kruka(P, x, y, s, C = TEGEL) {   // en växt i kruka, foten i (x, y)
  mark2(P, x - 6, x + 7, y); lada(P, x - 5, y - 9, 11, 10, C); P.hl(x - 6, y - 10, 13, C[4]); P.hl(x - 6, y - 9, 13, C[1]);
  for (let k = 0; k < 54; k++) { const a = hash(k, 1, s) * 6.283, r = Math.sqrt(hash(k, 2, s)), bx = Math.round(x + Math.cos(a) * r * 11), by = Math.round(y - 21 + Math.sin(a) * r * 11), t = by < y - 22 ? 3 : 2; P.rect(bx - 1, by, 4, 2, BLAD[t]); P.hl(bx - 1, by, 3, BLAD[t + 1]); P.px(bx + 2, by + 1, BLAD[1]); P.px(bx + 1, by + 2, BLAD[0]); }
}
const mark2 = (P, x0, x1, y) => { P.rect(x0 + 1, y, x1 - x0, 2, SK, 0.34); P.rect(x0 + 3, y + 2, x1 - x0 - 3, 1, SK, 0.2); };
function tavla(P, x, y, w, h, fn) { P.rect(x + 1, y + h, w, 1, SK, 0.35); P.vl(x + w, y + 1, h, SK, 0.35); lada(P, x, y, w, h, TRA, 3); P.rect(x + 2, y + 2, w - 4, h - 4, GRADD[4]); fn(x + 3, y + 3, w - 6, h - 6); }

// ================= PARKEN =================
const HIMMEL = {
  dag: [0x5aa4e4, 0x72b4ec, 0x8cc4f2, 0xa8d4f6, 0xc6e4fa], kvall: [0x4e4488, 0x8a5290, 0xc86c84, 0xf09468, 0xffc878], natt: [0x0a0e28, 0x101838, 0x18224a, 0x24305e, 0x343f74],
};
export const SOL = { x: 268, y: 92 };
export const STRAND = 166;
export function parkBg(tid) {
  return cachad('park|' + tid, () => {
    const c = document.createElement('canvas'); c.width = BW; c.height = BH; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // himlen: fem band med dither emellan
    const H = new Pix(BW, 122), C = HIMMEL[tid];
    for (let j = 0; j < 122; j++) for (let i = 0; i < BW; i++) { const v = Math.max(0, (j - 44) / 66) * 4.4; let k = Math.floor(v); if (v - k > 0.55 + bayer(i, j) * 0.4) k++; H.px(i, j, C[Math.min(4, k)]); }
    if (tid === 'natt') { for (let k = 0; k < 120; k++) H.px(hash(k, 1, 5) * BW, hash(k, 2, 5) * 90, k % 5 ? 0x9cacdc : 0xfff6d8); oval(H, 268, 86, 8, 8, (a, b) => (Math.hypot(a - 4, b + 3) < 7 ? null : 0xf8ecc0)); }
    if (tid === 'kvall') { H.ell(SOL.x, SOL.y, 46, 30, 0xffe0a0, 0.5, 4); oval(H, SOL.x, SOL.y, 13, 13, (a, b, d) => (d > 0.86 ? 0xffd070 : 0xfff0b8)); }
    if (tid !== 'natt') for (const [mx, my, w] of [[96, 60, 30], [170, 78, 26], [318, 66, 34], [392, 80, 22], [30, 84, 20]]) for (let j = -4; j <= 3; j++) { const b = Math.round(w * Math.sqrt(1 - (j / 5) ** 2) * (0.7 + hash(j, w, 6) * 0.4)); H.hl(mx - b, my + j, b * 2, tid === 'dag' ? (j < 1 ? 0xffffff : 0xe0eef8) : (j > 0 ? 0xffb080 : 0xb8648c)); }
    x.drawImage(H.flush(), 0, 0);
    // marken målas för sig och tonas efter tiden
    const P = new Pix(BW, BH);
    // bortre träden: två rader kronor
    for (const [y0, r0, tn, s] of [[112, 10, 0, 11], [119, 8, 1, 12]]) for (let i = -6; i < BW + 12; i += 13) { const r = r0 + hash(i, 1, s) * 7, cy = y0 - hash(i, 2, s) * 5; oval(P, i, Math.round(cy), r, r * 0.85, (a, b) => { const l = (-a - b * 1.3) / r + (hash((i + a) >> 1, (cy + b) >> 1, s) - 0.5) * 0.9; return BLAD[Math.max(0, Math.min(3, tn + (l > 0.75 ? 2 : l > 0 ? 1 : 0)))]; }); }
    // gräset
    for (let y = 118; y < STRAND; y++) for (let i = 0; i < BW; i++) { const v = hash((i / 5) | 0, (y / 3) | 0, 13) * 0.5 + hash(i >> 1, y, 14) * 0.5; P.px(i, y, [0x3a7a38, 0x468a40, 0x529a48, 0x68b054][v < 0.25 ? 0 : v < 0.6 ? 1 : v < 0.86 ? 2 : 3]); }
    for (let k = 0; k < 170; k++) { const a = hash(k, 1, 15) * BW, b = 122 + hash(k, 2, 15) * 18; P.vl(a, b, 2, 0x7cc464); P.px(a + 1, b + 1, 0x2e6830); }
    for (let k = 0; k < 60; k++) { const a = hash(k, 1, 16) * BW, b = 122 + hash(k, 2, 16) * 16, f = [0xfff4f0, 0xf6a8bc, 0xf0c050, 0xb090e8][k % 4]; P.rect(a, b, 2, 2, f); P.px(a + 1, b + 1, mul(f, 0.75)); P.px(a, b + 2, 0x2e6830); }
    // grusgången där bänken står
    for (let y = 141; y < 160; y++) for (let i = 0; i < BW; i++) { const e = y === 141 || y === 159; if (e && hash(i >> 1, y, 17) > 0.5) continue; const v = hash(i, y, 18); P.px(i, y, e ? 0x9a8058 : v > 0.94 ? 0xf0dcb0 : v < 0.07 ? 0xa08860 : (hash(i >> 2, y >> 1, 19) > 0.5 ? 0xd2b888 : 0xc8ac7a)); }
    // strandkanten: stenar och mörk kant
    for (let i = 0; i < BW; i++) { P.vl(i, STRAND - 1, 3, 0x2a4a2c); }
    for (let i = 0; i < BW; i += 7) { const w = 5 + (hash(i, 1, 20) * 5 | 0), yy = STRAND - 2 + (hash(i, 2, 20) * 2 | 0), t = hash(i, 3, 20) > 0.5 ? 0x8a8c88 : 0x767a78; P.rect(i, yy, w, 4, t); P.hl(i, yy, w - 1, 0xb4b6ae); P.hl(i + 1, yy + 3, w - 1, 0x4a5050); }
    malaVatten(P, 0, STRAND + 3, BW - 1, BH - 1, { djup: (a, b) => Math.min(1, (b - STRAND) / 60) * 0.8 + 0.1, seed: 1810 });
    for (let i = 0; i < BW; i++) { P.px(i, STRAND + 3, 0x0e2c50); if (hash(i >> 2, 1, 21) > 0.4) P.px(i, STRAND + 5, 0xaedaf4); }
    // näckrosor
    for (const [a, b, f] of [[132, 190, 1], [146, 196, 0], [300, 200, 1], [316, 188, 0], [60, 200, 1], [380, 196, 1], [210, 226, 1], [250, 232, 0]]) { oval(P, a, b, 7, 2.6, (i, j) => (i > 0 && Math.abs(j) < 1 && i > 3 ? null : j < 0 ? 0x68b054 : 0x3f8a3e)); P.hl(a - 5, b + 3, 11, 0x0e3468); if (f) { P.rect(a - 2, b - 3, 5, 2, 0xf6a8bc); P.px(a, b - 4, 0xffe0e8); P.px(a, b - 3, 0xf0c050); } }
    const pk = document.createElement('canvas'); pk.width = BW; pk.height = BH; const p = pk.getContext('2d'); p.imageSmoothingEnabled = false; p.drawImage(P.flush(), 0, 0);
    // stadens egna träd, lyktor och bänk ur rekvisitalådan
    const kit = propKit();
    kit.tree(p, 'lind', 128, 134); kit.tree(p, 'korsbar', 322, 136); kit.tree(p, 'bjork', 40, 138); kit.tree(p, 'ek', 404, 138);
    kit.lamp(p, 172, 143, 1); kit.bin(p, 268, 148); kit.lamp(p, 356, 143, -1);
    p.fillStyle = 'rgba(20,12,30,.28)'; p.fillRect(190, 151, 62, 3);
    put(p, bild('parkbank', 72, 30, 36, 26, parkbank), MX, 151);
    // vass längst fram vid strandkanten
    for (const vx of [98, 160, 290, 344]) for (let k = 0; k < 9; k++) { const a = vx + k * 2 + (hash(k, vx, 22) * 3 | 0), hh = 12 + hash(k, vx, 23) * 14; R(p, k & 1 ? '#4a8a3e' : '#6aa850', a, 178 - hh, 1, hh); if (k % 3 === 0) { R(p, '#7a4a26', a - 1, 176 - hh, 2, 5); R(p, '#a87040', a - 1, 176 - hh, 1, 4); } }
    if (tid !== 'dag') { p.globalCompositeOperation = 'source-atop'; p.fillStyle = tid === 'kvall' ? 'rgba(168,64,60,.26)' : 'rgba(14,16,58,.58)'; p.fillRect(0, 0, BW, BH); p.globalCompositeOperation = 'source-over'; }
    x.drawImage(pk, 0, 0);
    if (tid !== 'dag') { kit.lampGlow(x, 172, 143, tid === 'natt' ? 1 : 0.6, 1); kit.lampLit(x, 182, 84, 1); kit.lampGlow(x, 356, 143, tid === 'natt' ? 1 : 0.6, -1); kit.lampLit(x, 348, 84, -1); }
    return c;
  });
}
function parkbank(P) {   // en bred parkbänk framifrån: gjutjärn och fem ribbor
  for (const x of [-29, 27]) { P.rect(x, -22, 3, 14, SVART[2]); P.vl(x, -22, 14, SVART[4]); P.rect(x, -8, 3, 9, SVART[2]); P.vl(x, -8, 9, SVART[3]); P.rect(x - 1, 0, 5, 1, SVART[1]); P.rect(x - 1, -14, 5, 2, SVART[3]); }
  for (const y of [-22, -18, -14]) { P.rect(-31, y, 62, 3, TRA[3]); P.hl(-31, y, 62, TRA[5]); P.hl(-31, y + 2, 62, TRA[1]); for (let i = -30; i < 30; i += 9) P.hl(i, y + 1, 4, TRA[2]); }
  for (const y of [-11, -8]) { P.rect(-32, y, 64, 3, TRA[4]); P.hl(-32, y, 64, TRA[5]); P.hl(-32, y + 2, 64, TRA[1]); for (let i = -28; i < 30; i += 11) P.hl(i, y + 1, 5, TRA[3]); }
  P.hl(-31, -5, 62, TRA[0]);
}
const ANKOR = {
  a: ['........ggg...', '.......gGgkg..', '.......ggggyy.', '.......wwww...', 'dd..nnnbbbb...', '.dNNNNNnbbbb..', '.nnNvvNnnbbb..', '..nnnnnnnbb...'],
  h: ['........bbb...', '.......bBbkb..', '.......bbbboo.', '.......bbbb...', 'dd..bBBbbbb...', '.dBbBBBbbBbb..', '.bbBvvBbbbbb..', '..bbbbbbbbb...'],
  u: ['...yyy..', '...ykyo.', '.yyyyy..', '.YyyyY..', '..YYYy..'],
};
const ANKF = { a: { g: 0x1e7a4a, G: 0x4ab078, k: 0x0c0a10, y: 0xf0c040, w: 0xf4f1ea, d: 0x26242e, n: 0xb8b4b0, N: 0xdcd8d0, b: 0x7a4a30, v: 0x3a5ac0 }, h: { b: 0x9a6a40, B: 0xc49460, k: 0x0c0a10, o: 0xe08a30, d: 0x5a3a20, v: 0x3a5ac0 }, u: { y: 0xf8dc60, Y: 0xc89a30, k: 0x0c0a10, o: 0xe08a30 } };
export function anka(ctx, typ, x, y, vand, t) {
  const g = ANKOR[typ], b = Math.round(Math.sin(t * 2 + x * 0.1) * 0.6), w = g[0].length;
  put(ctx, bild(`anka|${typ}|${vand}`, 18, 12, 9, 10, (P) => g.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') P.px(vand ? (w >> 1) - 1 - i : i - (w >> 1), j - g.length, ANKF[typ][q]); }))), x, y + b);
  R(ctx, '#0e3468', x - (w >> 1) + 1, y + b, w - 2, 1); R(ctx, '#aedaf4', x - (vand ? -(w >> 1) + 1 : w >> 1) - 1, y + 1, 4, 1); R(ctx, '#72b8e6', x - 4, y + 2, 8, 1);
}

// ================= KAFÉET =================
export function fikaBg(tid) {
  return cachad('fika|' + tid, () => {
    const P = new Pix(BW, BH), wy = 126;
    // tegelväggen upptill och grönmålad panel nertill
    for (let y = 0; y < wy; y++) for (let x = 0; x < BW; x++) { const r = (y / 6) | 0, iy = y % 6, xx = x + (r & 1 ? 7 : 0), k = (xx / 14) | 0, ix = xx % 14; let c; if (iy === 5 || ix === 13) c = 0xc0a084; else { const v = hash(k, r, 41); let t = v < 0.2 ? 1 : v < 0.75 ? 2 : 3; if (iy === 0) t = Math.min(4, t + 1); else if (iy === 4 || ix === 12) t--; c = TEGEL[t]; } P.px(x, y, c); }
    P.rect(0, 100, BW, wy - 100, GRON[3]); P.hl(0, 98, BW, TRA[5]); P.hl(0, 99, BW, TRA[3]); P.hl(0, 100, BW, GRON[1]);
    for (let x = 0; x < BW; x += 9) { P.vl(x, 101, wy - 101, GRON[2]); P.vl(x + 1, 101, wy - 101, GRON[4]); }
    P.rect(0, wy - 3, BW, 3, GRON[1]);
    // fönstret ut mot staden med kaféets namn målat på glaset
    fonster(P, 172, 26, 268, 88, tid, GRADD, 3);
    const s = $t('KAFÉ'); text(P, SMALL, s, MX - textW(SMALL, s), 32, 0xfff6e0, 0.92, 2);
    for (const x of [164, 262]) gardin(P, x, 18, 14, 54, [0x7a2e24, 0x9c4030, 0xb85840, 0xd07858, 0xe89a78]);
    P.rect(158, 15, 124, 3, GULD[2]); P.hl(158, 15, 124, GULD[4]); P.hl(158, 17, 124, GULD[0]);
    // menytavlan
    P.rect(292, 30, 50, 46, TRA[2]); P.hl(292, 30, 50, TRA[4]); P.vl(292, 30, 46, TRA[4]); P.rect(295, 33, 44, 40, 0x24302c);
    [$t('KAFFE'), $t('TE'), $t('BULLE'), $t('KAKA')].forEach((r, i) => { text(P, SMALL, r, 298, 37 + i * 9, [0xf4f1ea, 0xa8e0c0, 0xf6c8a0, 0xf6a8bc][i]); text(P, SMALL, ['30', '28', '25', '35'][i], 330 - 2, 37 + i * 9, 0xf0d070); });
    // disken med espressomaskin, hyllor med koppar och kakmontern
    for (const y of [36, 58]) { P.rect(66, y + 12, 84, 3, TRA[4]); P.hl(66, y + 12, 84, TRA[5]); P.hl(66, y + 14, 84, TRA[1]); P.hl(67, y + 15, 84, SK, 0.3); for (let k = 0; k < 9; k++) { const x = 69 + k * 9, c = [0xf4f1ea, 0xd87858, 0x5a9a8c, 0xf0c050][(k + (y >> 4)) % 4]; if (hash(k, y, 42) > 0.75) { P.rect(x, y + 4, 5, 8, 0x6a4028); P.hl(x, y + 4, 5, 0xc8a070); P.hl(x + 1, y + 7, 3, 0xf4e4c0); } else { P.rect(x, y + 7, 6, 5, c); P.hl(x, y + 7, 6, mix(c, 0xffffff, 0.5)); P.vl(x + 5, y + 8, 4, mul(c, 0.7)); P.px(x + 6, y + 9, mul(c, 0.85)); } } }
    P.rect(52, 102, 104, 40, TRA[2]); for (let x = 52; x < 156; x += 13) { P.box(x + 2, 110, 10, 28, TRA[1]); P.vl(x + 2, 110, 28, TRA[3]); } P.rect(50, 98, 108, 6, GRADD[3]); P.hl(50, 98, 108, GRADD[4]); P.hl(50, 103, 108, GRADD[0]); P.rect(52, 142, 106, 3, SK, 0.35);
    lada(P, 60, 78, 34, 20, STAL, 3); P.rect(63, 82, 28, 6, STAL[1]); P.rect(66, 90, 4, 6, SVART[2]); P.rect(80, 90, 4, 6, SVART[2]); P.px(65, 84, 0xe84a5a); P.px(68, 84, 0x7cff6b); P.rect(64, 74, 26, 4, STAL[2]); for (let k = 0; k < 4; k++) P.rect(65 + k * 6, 71, 4, 4, LINNE[3]);
    P.rect(104, 78, 44, 20, 0xb8d4d8); P.box(104, 78, 44, 20, STAL[3]); P.hl(104, 88, 44, STAL[4]); for (let k = 0; k < 4; k++) { P.rect(108 + k * 10, 84, 7, 4, [0xf6a8bc, 0x7a4a28, 0xf0c050, 0xd8a060][k]); P.hl(108 + k * 10, 84, 7, 0xfff6e0); P.rect(108 + k * 10, 93, 7, 4, [0xd8a060, 0xe84a5a, 0xc88a50, 0x8a5a34][k]); P.hl(108 + k * 10, 93, 7, 0xf4d8a0); } P.line(110, 95, 122, 80, 0xffffff, 0.5);
    // golvet: rutigt klinker
    for (let y = wy; y < BH; y++) for (let x = 0; x < BW; x++) { const r = ((y - wy) / 10) | 0, k = ((x + 10) / 20) | 0, iy = (y - wy) % 10, ix = (x + 10) % 20; const C = (r + k) & 1 ? [0x8a6a50, 0xa88468, 0xbc9878] : [0xc8b494, 0xe4d2b2, 0xf4e6ca]; P.px(x, y, iy === 9 || ix === 19 ? C[0] : iy === 0 || ix === 0 ? C[2] : C[1]); }
    vagskugga(P, wy);
    // väggsoffan under fönstret
    P.rect(172, 143, 98, 8, TRA[2]); P.hl(172, 143, 98, TRA[4]); P.rect(174, 151, 98, 3, SK, 0.32);
    for (let k = 0; k < 4; k++) { lada(P, 172 + k * 24, 112, 24, 22, [0x5a2018, 0x7e3024, 0xa84a34, 0xc46a4c, 0xe0906c]); P.px(184 + k * 24, 121, 0x5a2018); P.px(183 + k * 24, 120, 0xe0906c); }
    P.rect(170, 133, 100, 10, 0xb85a40); P.hl(170, 133, 100, 0xe8a07c); P.hl(170, 142, 100, 0x6a281c); P.rect(170, 137, 100, 1, 0xa84a34);
    kruka(P, 156, 150, 43); kruka(P, 288, 150, 44, BLA);
    // ett bord till på var sida
    for (const x of [96, 344, 400]) { mark2(P, x - 9, x + 9, 176); P.rect(x - 1, 160, 3, 16, SVART[3]); P.rect(x - 5, 175, 11, 2, SVART[2]); oval(P, x, 158, 18, 5, () => TRA[1]); oval(P, x, 156, 18, 5, (a, b, d) => (d > 0.9 ? TRA[5] : a + b * 3 < -8 ? TRA[5] : TRA[4])); P.rect(x - 2, 151, 5, 4, LINNE[4]); P.rect(x - 1, 146, 3, 5, BLAD[3]); P.rect(x - 1, 144, 3, 3, 0xf6a8bc); }
    ljusa(P, tid); return P.flush();
  });
}
// på kvällen och natten är det varmt och lite dunklare inne
function ljusa(P, tid) { if (tid === 'dag') return; for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const d = Math.hypot((x - MX) / 200, (y - 125) / 130) + (bayer(x, y) - 0.5) * 0.12, n = d < 0.45 ? 0 : d < 0.7 ? 0.12 : d < 0.95 ? 0.24 : 0.36; if (n) { const i = (y * BW + x) * 4; P.d[i] *= 1 - n * 0.9; P.d[i + 1] *= 1 - n * 1.1; P.d[i + 2] *= 1 - n * 0.8; } } }
export function lampa(ctx, x, y, c = 0xd87858) {
  R(ctx, '#26242e', x, 0, 1, y - 8); put(ctx, bild('taklampa|' + c, 28, 14, 14, 10, (P) => { for (let j = 0; j < 8; j++) { const w = 3 + j; P.hl(-w, -8 + j, w * 2 + 1, c); P.hl(-w, -8 + j, 2, mix(c, 0xffffff, 0.45)); P.hl(w - 2, -8 + j, 3, mul(c, 0.65)); } P.hl(-9, 0, 19, 0xfff6d0); P.rect(-3, 1, 7, 2, 0xfff0b0); }), x, y);
}
// runda kafébordet framför de två (skivans mitt i (x, y), foten 20 punkter ner)
export function kafebord(ctx, x, y) {
  put(ctx, bild('kafebord', 60, 40, 30, 12, (P) => {
    mark(P, -13, 14, 20); oval(P, 0, 19, 9, 3, (a, b) => (b < 0 ? SVART[4] : SVART[2])); P.rect(-2, 5, 4, 14, SVART[3]); P.vl(-2, 5, 14, SVART[4]);
    oval(P, 0, 3, 26, 7, () => TRA[1]); oval(P, 0, 2, 26, 7, () => TRA[2]);
    oval(P, 0, 0, 26, 7, (a, b, d) => (d > 0.93 ? (b < 0 ? TRA[5] : TRA[3]) : (Math.abs(b * 3 + Math.sin(a * 0.2) * 2) % 7) < 1 ? TRA[3] : a + b * 4 < -20 ? TRA[5] : TRA[4]));
  }), x, y);
}
export function kopp(ctx, x, y, c = 0xf4f1ea, full = true) { put(ctx, bild(`kopp|${c}|${full}`, 18, 12, 8, 9, (P) => { oval(P, 0, 0, 6, 2, (a, b) => (b > 0 ? LINNE[1] : LINNE[4])); P.rect(-3, -6, 7, 6, c); P.vl(-3, -6, 6, mix(c, 0xffffff, 0.6)); P.vl(3, -6, 6, mul(c, 0.72)); P.hl(-2, -1, 5, mul(c, 0.72)); P.hl(-3, -7, 7, mix(c, 0xffffff, 0.7)); P.hl(-2, -6, 5, full ? 0x7a4a28 : mul(c, 0.8)); P.vl(5, -5, 3, mul(c, 0.8)); P.px(4, -5, c); P.px(4, -2, mul(c, 0.8)); }), x, y); }
// den stora koppen med två sugrör och ett hjärta i skummet
export function storKopp(ctx, x, y) {
  put(ctx, bild('storkopp', 40, 34, 20, 28, (P) => {
    oval(P, 0, 0, 15, 4, (a, b, d) => (d > 0.85 ? (b < 0 ? LINNE[4] : LINNE[0]) : LINNE[2]));
    for (let j = 0; j < 12; j++) { const w = 11 - Math.round((j / 11) ** 2 * 4); P.hl(-w, -12 + j, w * 2 + 1, 0xe8788a); P.hl(-w, -12 + j, 3, 0xffb0bc); P.hl(w - 3, -12 + j, 4, 0xb84a60); }
    P.rect(12, -10, 3, 1, 0xe8788a); P.vl(15, -9, 5, 0xb84a60); P.rect(11, -4, 4, 1, 0xb84a60);
    oval(P, 0, -13, 11.5, 4.4, (a, b, d) => (d > 0.86 ? (b < 0 ? 0xffc8d0 : 0xd86074) : d > 0.72 ? 0xb07a48 : 0xf8ecd4));
    ['.##.##.', '#######', '.#####.', '..###..', '...#...'].forEach((r, j) => [...r].forEach((q, i) => q === '#' && P.px(i - 3, j - 15, 0xb8643c)));
    for (const [x0, y0, x1, c] of [[-6, -14, -12, 0xe84a5a], [6, -14, 12, 0x4a90d8]]) { P.line(x0, y0, x1, -25, c); P.line(x0 + 1, y0, x1 + 1, -25, 0xffffff); }
  }), x, y);
}
export function tarta(ctx, x, y, kvar) {   // en bit jordgubbstårta på fat, kvar = 0–5 tuggor kvar
  put(ctx, bild('tarta|' + kvar, 34, 24, 17, 19, (P) => {
    oval(P, 0, 0, 14, 4.4, (a, b, d) => (d > 0.86 ? (b < 0 ? LINNE[4] : LINNE[0]) : b < 1 ? LINNE[3] : LINNE[2]));
    const w = kvar * 3; if (w) { const x0 = -8; P.rect(x0, -9, w, 9, 0xf4d090); P.hl(x0, -9, w, 0xffe8b8); P.rect(x0, -6, w, 2, 0xe84a5a); P.hl(x0, -4, w, 0xffb0bc); P.rect(x0, -12, w, 3, 0xfff6f0); P.hl(x0, -10, w, 0xf0d0d0); P.vl(x0 + w - 1, -9, 9, 0xc89a58); P.hl(x0, 0, w, 0xa87840); if (kvar > 1) { P.rect(x0 + 1, -16, 4, 4, 0xe83a4a); P.hl(x0 + 1, -16, 3, 0xff8a90); P.px(x0 + 3, -17, 0x3f8a3e); } } else for (const [a, b] of [[-5, 0], [1, 1], [4, -1]]) P.px(a, b, 0xc89a58);
  }), x, y);
}

// ================= RESTAURANGEN =================
export function middagBg(tid) {
  return cachad('middag|' + tid, () => {
    const P = new Pix(BW, BH), wy = 124;
    P.rect(0, 0, BW, wy, VIN[2]);
    for (let y = 0; y < 92; y++) for (let x = 0; x < BW; x++) { const u = (x % 16) - 8, v = ((y + ((x / 16 | 0) & 1) * 9) % 18) - 9, d = Math.abs(u) + Math.abs(v) * 0.8; if (d < 2) P.px(x, y, VIN[4]); else if (d > 4.6 && d < 5.6) P.px(x, y, VIN[3]); }
    P.hl(0, 92, BW, GULD[3]); P.hl(0, 93, BW, GULD[1]); P.rect(0, 94, BW, wy - 94, TRA[2]); P.hl(0, 94, BW, TRA[0]);
    for (let x = 4; x < BW; x += 30) { P.box(x, 99, 24, 18, TRA[0]); P.hl(x + 1, 116, 23, TRA[4]); P.vl(x + 23, 100, 17, TRA[3]); P.rect(x + 2, 101, 20, 14, TRA[3]); P.hl(x + 2, 101, 20, TRA[1]); }
    P.rect(0, wy - 3, BW, 3, TRA[1]); P.hl(0, wy - 3, BW, TRA[4]);
    // det stora fönstret med sammetsgardiner
    fonster(P, 174, 20, 266, 82, tid === 'dag' ? 'kvall' : tid, GULD, 3);
    gardin(P, 158, 14, 20, 84, ROD); gardin(P, 262, 14, 20, 84, ROD); for (const x of [158, 262]) { P.rect(x + 1, 62, 18, 3, GULD[2]); P.hl(x + 1, 62, 18, GULD[4]); }
    for (let x = 156; x < 284; x++) { const b = Math.round(8 + Math.abs(Math.sin((x - 156) / 128 * Math.PI * 4)) * 7); P.vl(x, 10, b, ROD[(x % 6) < 2 ? 3 : (x % 6) < 4 ? 2 : 1]); P.px(x, 10 + b, GULD[2]); } P.rect(154, 7, 132, 4, GULD[2]); P.hl(154, 7, 132, GULD[4]); P.hl(154, 10, 132, GULD[0]);
    // vinställ utan vin: saftflaskor, och tavlor
    P.rect(296, 34, 44, 46, TRA[1]); P.box(296, 34, 44, 46, TRA[4]); for (let j = 0; j < 3; j++) { P.hl(298, 47 + j * 14, 40, TRA[4]); for (let k = 0; k < 7; k++) { const c = [0xc83a4a, 0xe8a030, 0x5aa048, 0x8a4ab0][(k + j) % 4], x = 299 + k * 6; P.rect(x, 40 + j * 14, 4, 7, c); P.vl(x, 40 + j * 14, 7, mix(c, 0xffffff, 0.4)); P.rect(x + 1, 37 + j * 14, 2, 3, mul(c, 0.7)); P.px(x + 1, 43 + j * 14, 0xfff6e0); } }
    tavla(P, 104, 36, 36, 28, (x, y, w, h) => { P.rect(x, y, w, h, 0x9cc8e0); P.rect(x, y + 12, w, h - 12, 0x3a78a8); P.rect(x + 12, y + 4, 1, 10, 0x5a3a14); for (let j = 0; j < 7; j++) P.hl(x + 13, y + 5 + j, j + 1, 0xfff6e0); P.rect(x + 8, y + 14, 12, 3, 0xb4303a); });
    // golvet: mörk parkett och en rund matta under bordet
    plankgolv(P, wy, TRA, 3);
    oval(P, MX, 160, 74, 24, (a, b, d) => (d > 0.96 ? VIN[0] : d > 0.9 ? GULD[2] : d > 0.86 ? VIN[1] : ((a + b * 2) % 12 + 12) % 12 === 0 || ((a - b * 2) % 12 + 12) % 12 === 0 ? VIN[1] : VIN[2]));
    kruka(P, 150, 136, 51, GULD); kruka(P, 292, 136, 52, GULD);
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const d = Math.hypot((x - MX) / 170, (y - 130) / 105) + (bayer(x, y) - 0.5) * 0.14, n = d < 0.5 ? 0.04 : d < 0.75 ? 0.18 : d < 1 ? 0.32 : 0.46, i = (y * BW + x) * 4; P.d[i] *= 1 - n * 0.9; P.d[i + 1] *= 1 - n * 1.05; P.d[i + 2] *= 1 - n * 0.9; }
    return P.flush();
  });
}
export function vagglampa(ctx, x, y) { put(ctx, bild('vagglampa', 14, 18, 7, 9, (P) => { P.rect(-1, 0, 3, 7, GULD[2]); P.px(-1, 0, GULD[4]); P.rect(-4, -7, 9, 7, 0xffe0a0); P.hl(-3, -8, 7, 0xfff6d0); P.vl(-4, -7, 7, 0xfff6d0); P.vl(4, -7, 7, 0xd8a050); P.hl(-4, 0, 9, GULD[1]); }), x, y); }
export function stol(ctx, x, y, vand) {   // stoppad stol från sidan, sitsen 10 punkter upp; vand = ryggen till höger
  put(ctx, bild('stol|' + vand, 26, 38, 13, 34, (P) => { const r = (a, b, w, h, c) => P.rect(vand ? -a - w + 1 : a, b, w, h, c); mark(P, -7, 7); r(-7, -30, 3, 30, TRA[2]); r(-7, -30, 1, 30, TRA[4]); r(-8, -31, 5, 2, GULD[2]); r(5, -9, 2, 9, TRA[2]); r(-4, -27, 2, 15, GRON[3]); r(-3, -27, 1, 15, GRON[1]); r(-7, -11, 14, 4, GRON[3]); r(-7, -11, 14, 1, GRON[4]); r(-7, -7, 14, 1, TRA[0]); }), x, y);
}
export function dukbord(ctx, x, y) {   // bordet med vit duk: skivans mitt i (x, y), golvet 18 punkter ner
  put(ctx, bild('dukbord', 64, 38, 32, 10, (P) => {
    mark(P, -19, 22, 18); P.rect(-14, 12, 3, 7, TRA[1]); P.rect(12, 12, 3, 7, TRA[1]);
    for (let a = -23; a <= 23; a++) { const b = Math.round(Math.sqrt(1 - (a / 23.6) ** 2) * 6), f = (a + 46) % 8; P.vl(a, b, 13 - (Math.abs(a) > 19 ? 3 : 0), f < 2 ? LINNE[4] : f < 5 ? LINNE[2] : LINNE[1]); P.px(a, b + 12 - (Math.abs(a) > 19 ? 3 : 0), LINNE[0]); }
    oval(P, 0, 0, 23.5, 6, (a, b, d) => (d > 0.93 ? (b < 0 ? LINNE[4] : LINNE[1]) : LINNE[3]));
  }), x, y);
}
export function ratt(ctx, x, y, typ) { put(ctx, bild('ratt|' + typ, 20, 12, 10, 8, (P) => { oval(P, 0, 0, 7, 2.6, (a, b, d) => (d > 0.8 ? (b < 0 ? 0xffffff : LINNE[0]) : LINNE[2])); if (typ === 0) { P.rect(-4, -3, 5, 3, 0xe8804a); P.hl(-4, -3, 5, 0xffb080); P.rect(1, -3, 3, 2, BLAD[3]); P.px(3, -4, BLAD[4]); P.px(-1, -4, 0xf0d050); } else if (typ === 1) { for (let k = 0; k < 7; k++) P.px(-4 + k + (k & 1), -2 - (k % 3), 0xf0d070); P.rect(-3, -2, 7, 2, 0xe8c050); P.rect(-1, -4, 4, 2, 0xc83a34); P.px(0, -5, BLAD[3]); } else { P.px(-3, 0, 0xc8804a); P.px(2, -1, 0x62ac50); P.px(1, 1, 0xc8804a); } }), x, y); }
export function glas(ctx, x, y, c = '#ff8a5a') { R(ctx, '#e8f0ff', x - 1, y - 1, 3, 1); R(ctx, '#c8d4e8', x, y - 4, 1, 3); R(ctx, c, x - 2, y - 8, 5, 3); R(ctx, c, x - 1, y - 5, 3, 1); R(ctx, '#ffffff', x - 2, y - 9, 5, 1); R(ctx, '#ffffff', x - 2, y - 8, 1, 2); }
export function vaserMedLjus(ctx, x, y, t) {   // två ljus och en vas med rosor
  put(ctx, bild('rosvas', 22, 26, 11, 24, (P) => { P.rect(-2, -8, 5, 8, 0x9cc8e0); P.vl(-2, -8, 8, 0xe8f6fc); P.vl(2, -8, 8, 0x5a90b0); P.hl(-1, 0, 4, 0x5a90b0); for (const [a, b] of [[-5, -13], [0, -16], [5, -13], [-2, -11], [3, -10]]) { P.line(0, -8, a, b + 2, BLAD[1]); P.rect(a - 2, b - 1, 4, 4, 0xd83a50); P.hl(a - 2, b - 1, 3, 0xff8a98); P.px(a, b + 1, 0x8a1a30); P.px(a + 1, b + 2, 0x8a1a30); } P.px(-6, -9, BLAD[3]); P.px(6, -9, BLAD[3]); }), x, y);
  for (const [dx, k] of [[-10, 0], [10, 2]]) { R(ctx, '#c89a3a', x + dx - 2, y, 5, 1); R(ctx, '#fff6e0', x + dx - 1, y - 9, 3, 9); R(ctx, '#d8c8a0', x + dx + 1, y - 9, 1, 9); const f = Math.sin(t * 9 + k) > 0.2 ? 1 : 0; R(ctx, '#ffb030', x + dx - 1, y - 13, 3, 3); R(ctx, '#ffb030', x + dx, y - 14 - f, 1, 2); R(ctx, '#fff8c0', x + dx, y - 12, 1, 2); }
}

// ================= BION =================
function biostol(P, x, y, C = ROD) {   // en fåtölj framifrån, foten i y
  P.rect(x - 11, y - 30, 22, 30, C[0]); lada(P, x - 10, y - 31, 20, 22, C, 2); P.rect(x - 7, y - 28, 14, 15, C[3]); P.hl(x - 7, y - 28, 14, C[4]); P.hl(x - 7, y - 14, 14, C[1]); for (const a of [-3, 3]) P.vl(x + a, y - 27, 13, C[2]);
  P.rect(x - 9, y - 10, 18, 5, C[3]); P.hl(x - 9, y - 10, 18, C[4]); P.hl(x - 9, y - 6, 18, C[1]); P.rect(x - 9, y - 5, 18, 5, C[0]);
}
export function bioBg() {
  return cachad('bio', () => {
    const P = new Pix(BW, BH);
    P.rect(0, 0, BW, BH, 0x1a1020); gardin(P, 0, 0, BW, 100, [0x1c0a16, 0x280e1c, 0x341424, 0x401a2c, 0x4c2236]);
    // projektorrummet mitt på bakväggen, och utgångsskylten
    P.rect(196, 36, 48, 22, SVART[1]); P.box(196, 36, 48, 22, GULD[0]); P.rect(202, 41, 14, 11, 0x3a3020); P.rect(224, 41, 14, 11, 0xfff6d0); P.box(223, 40, 16, 13, SVART[3]);
    const u = $t('UT'), uw = textW(SMALL, u) + 8; P.rect(320, 52, uw, 10, 0x0e3a24); P.box(320, 52, uw, 10, 0x2a7a4a); text(P, SMALL, u, 324, 55, 0x8affb0);
    // trappstegen: två rader bakom
    P.rect(0, 100, BW, 24, 0x2a1626); P.hl(0, 100, BW, 0x4a2840); for (let x = 11; x < BW + 12; x += 23) biostol(P, x, 122, [0x1e0a12, 0x2e0e18, 0x441622, 0x561e2c, 0x6a2a38]);
    P.rect(0, 122, BW, 128, 0x24121e); P.hl(0, 122, BW, 0x4a2840); for (let x = -1; x < BW + 12; x += 23) biostol(P, x, 143, [0x260a14, 0x3c101c, 0x5a1a28, 0x702634, 0x883444]);
    P.rect(0, 143, BW, 107, 0x2c1622); P.hl(0, 143, BW, 0x5a3048); for (let y = 160; y < BH; y++) for (let x = 0; x < BW; x++) if (hash(x >> 1, y >> 1, 61) > 0.86) P.px(x, y, 0x3a2030);
    return P.flush();
  });
}
export function bioRad() {   // raden de två sitter i (ritas ovanpå det mörka)
  return cachad('biorad', () => { const P = new Pix(BW, 42, 0, 130); for (let x = MX - 13 - 26 * 9; x < BW + 13; x += 26) { mark2(P, x - 11, x + 11, 166); biostol(P, x, 166); } return P.flush(); });
}
export function armstod(ctx, x, y) { R(ctx, '#18161e', x - 2, y - 15, 5, 15); R(ctx, '#5a5868', x - 2, y - 16, 5, 2); R(ctx, '#3a3846', x - 2, y - 14, 1, 13); }
export function popcorn(ctx, x, y) { put(ctx, bild('popcorn', 18, 20, 9, 18, (P) => { for (let j = 0; j < 11; j++) { const w = 5 - (j > 5 ? 1 : 0); for (let i = -w; i <= w; i++) P.px(i, -10 + j, (((i + 9) / 3) | 0) & 1 ? (i > 3 ? 0xa02430 : 0xd83a44) : i > 3 ? 0xc8c0b8 : 0xfff6ec); } for (let k = 0; k < 18; k++) { const a = -5 + (k * 2) % 10, b = -11 - ((hash(k, 1, 62) * (5 - Math.abs(a))) | 0); P.rect(a, b, 2, 2, k % 3 ? 0xffe890 : 0xfffbe0); P.px(a + 1, b + 1, 0xe0b040); } }), x, y); }
export function bioBakBg() {
  return cachad('biobak', () => {
    const P = new Pix(BW, BH);
    P.rect(0, 0, BW, BH, 0x140c18); gardin(P, 60, 8, 62, 128, ROD); gardin(P, 318, 8, 62, 128, ROD); P.rect(0, 8, 60, 128, 0x1e1020); P.rect(380, 8, 60, 128, 0x1e1020);
    for (const x of [14, 34, 394, 414]) { P.rect(x, 40, 12, 60, 0x2a1830); P.box(x, 40, 12, 60, 0x3a2440); }
    P.rect(60, 4, 320, 10, ROD[1]); for (let x = 60; x < 380; x++) { const b = 4 + Math.round(Math.abs(Math.sin((x - 60) / 26)) * 7); P.vl(x, 12, b, ROD[x % 7 < 3 ? 2 : 1]); P.px(x, 12 + b, GULD[2]); }
    P.rect(DUK.x - 3, DUK.y - 3, DUK.w + 6, DUK.h + 6, SVART[0]); P.rect(0, 136, BW, 114, 0x201020); P.hl(0, 136, BW, 0x4a2840); P.rect(90, 128, 260, 9, TRA[1]); P.hl(90, 128, 260, TRA[3]);
    return P.flush();
  });
}
export const DUK = { x: 124, y: 32, w: 192, h: 88 };
export function film(ctx, t) {   // filmen: en liten båt på väg mot en ö i solnedgången
  const { x, y, w, h } = DUK; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ['#5a4a9a', '#a85a90', '#e87a70', '#f8b070', '#ffe0a0'].forEach((c, i) => R(ctx, c, x, y + i * 11, w, 12)); for (let i = 0; i < w; i += 2) for (let k = 1; k < 5; k++) R(ctx, ['#a85a90', '#e87a70', '#f8b070', '#ffe0a0'][k - 1], x + i + (k & 1), y + k * 11 - 1, 1, 1);
  for (let j = -12; j <= 12; j++) { const b = Math.round(Math.sqrt(156 - j * j)); R(ctx, '#fff6c8', x + 128 - b, y + 44 + j, b * 2, 1); }
  for (let i = -26; i <= 26; i++) { const hh = Math.round(Math.sqrt(1 - (i / 26.5) ** 2) * 14); R(ctx, i < -6 ? '#5a4a78' : '#3e3460', x + 44 + i, y + 54 - hh, 1, hh); } R(ctx, '#2a2448', x + 44, y + 28, 2, 14); for (const [a, b] of [[-7, 2], [-5, -1], [5, -1], [7, 2], [0, -3]]) R(ctx, '#2a5a48', x + 41 + a, y + 27 + b, 8, 2);
  R(ctx, '#2a5a98', x, y + 54, w, h - 54); R(ctx, '#3a78b0', x, y + 54, w, 4); for (let k = 0; k < 40; k++) { const a = (hash(k, 1, 65) * w + t * (4 + k % 5)) % w, b = 58 + hash(k, 2, 65) * (h - 60); R(ctx, Math.abs(a - 128) < 16 ? '#ffe0a0' : '#6aa8d0', x + a, y + b, 3 + k % 4, 1); }
  const bx = x + 150 - t * 5, by = y + 66 + Math.round(Math.sin(t * 2)); R(ctx, '#7a3428', bx - 14, by, 29, 6); R(ctx, '#a84a38', bx - 14, by, 29, 2); R(ctx, '#5a241c', bx - 11, by + 6, 23, 2); R(ctx, '#3a2418', bx, by - 26, 1, 26); for (let j = 0; j < 22; j++) R(ctx, j % 7 === 6 ? '#e0d0b0' : '#fff6e0', bx - 1 - Math.round(j * 0.55), by - 25 + j, Math.round(j * 0.55) + 1, 1); for (let j = 0; j < 18; j++) R(ctx, '#e8c8a8', bx + 2, by - 21 + j, Math.round(j * 0.5) + 1, 1);
  R(ctx, 'rgba(10,8,20,.9)', x, y, w, 7); R(ctx, 'rgba(10,8,20,.9)', x, y + h - 7, w, 7); ctx.restore();
}
export function stolsrad(ctx, y, dx, C, x0 = 0) {   // ryggarna på en rad fåtöljer sedd bakifrån
  const s = bild('stolrygg|' + C, 26, 34, 13, 30, (P) => { const r = C ? ROD : [0x160810, 0x200c16, 0x2e121e, 0x3c1826, 0x502434]; P.rect(-11, -26, 22, 28, r[1]); P.hl(-9, -27, 18, r[3]); P.vl(-11, -25, 27, r[2]); P.vl(10, -25, 27, r[0]); P.rect(-7, -23, 14, 1, r[2]); P.rect(-13, -14, 3, 16, SVART[1]); P.hl(-13, -14, 3, SVART[4]); });
  for (let x = x0 + dx; x < BW + 13; x += 26) put(ctx, s, x, y);
}

// ================= HEMMA: vardagsrummet och köket =================
export function hemBg(tid, kok) {
  return cachad(`hem|${tid}|${kok}`, () => {
    const P = new Pix(BW, BH), wy = 124;
    const V = kok ? [0xb8b090, 0xd8d0b0, 0xe8e2c6, 0xf4f0da] : [0x4e6a78, 0x688694, 0x7e9ca8, 0x98b4bc];
    for (let y = 0; y < wy; y++) for (let x = 0; x < BW; x++) { const u = x % 18, v = (y + ((x / 18 | 0) & 1) * 9) % 18; P.px(x, y, kok ? (u === 0 ? V[1] : V[2]) : u === 0 ? V[1] : Math.abs(u - 9) + Math.abs(v - 9) < 2 ? V[3] : V[2]); }
    P.rect(0, 0, BW, 5, LINNE[3]); P.hl(0, 5, BW, LINNE[0]); P.rect(0, 6, BW, 2, V[0], 0.6);
    P.rect(0, wy - 7, BW, 7, LINNE[3]); P.hl(0, wy - 7, BW, LINNE[4]); P.hl(0, wy - 1, BW, LINNE[0]);
    plankgolv(P, wy, LJUST, 9);
    if (kok) {
      // rutigt kakel, överskåp, fönster, kylskåp, spis och bänk längs väggen
      for (let y = 62; y < 98; y++) for (let x = 60; x < 380; x++) { const iy = (y - 62) % 9, ix = x % 9; P.px(x, y, iy === 8 || ix === 8 ? 0xc0d0d0 : iy === 0 || ix === 0 ? 0xffffff : hash(x / 9 | 0, y / 9 | 0, 81) > 0.88 ? 0x9accc4 : 0xeaf4f2); }
      fonster(P, 192, 24, 248, 76, tid, LINNE, 2); for (const x of [184, 246]) gardin(P, x, 18, 12, 30, [0xb84a48, 0xd06058, 0xe88478, 0xf4a898, 0xffd0c0]);
      const T = [0x2e5a58, 0x3e7672, 0x54928c, 0x70aca4, 0x9cccc4];
      for (const [x, n] of [[62, 4], [270, 4]]) for (let k = 0; k < n; k++) { const a = x + k * 27; lada(P, a, 14, 27, 40, T); P.box(a + 3, 18, 21, 32, T[1]); P.hl(a + 4, 49, 20, T[4]); P.rect(a + (k & 1 ? 5 : 20), 42, 2, 5, GULD[3]); P.rect(a, 54, 27, 2, SK, 0.35); }
      P.rect(60, 96, 320, 5, TRA[4]); P.hl(60, 96, 320, TRA[5]); P.hl(60, 100, 320, TRA[1]); for (let k = 0; k < 11; k++) { const a = 62 + k * 29; if (a > 350) continue; lada(P, a, 101, 29, 29, T); P.box(a + 3, 106, 23, 20, T[1]); P.hl(a + 11, 108, 7, GULD[3]); }
      lada(P, 296, 95, 34, 35, STAL, 3); P.rect(300, 108, 26, 16, SVART[2]); P.hl(301, 110, 24, SVART[4]); for (let k = 0; k < 4; k++) { P.rect(300 + k * 7, 101, 3, 3, SVART[2]); } P.hl(300, 106, 26, STAL[1]); P.rect(300, 88, 12, 7, 0xd8604a); P.hl(299, 87, 14, 0xf09a80); P.rect(296, 90, 4, 2, SVART[3]);
      lada(P, 20, 38, 38, 94, LINNE, 3); P.hl(20, 70, 38, LINNE[0]); P.rect(50, 50, 3, 14, STAL[2]); P.rect(50, 76, 3, 22, STAL[2]); P.rect(28, 78, 8, 8, 0xf0c050); P.rect(30, 80, 4, 3, 0xe84a5a); P.rect(28, 50, 7, 5, 0x5aa048);
      for (const [a, c] of [[110, 0xe84a5a], [120, 0xf0c050], [130, 0x5aa048]]) { P.rect(a, 86, 8, 10, c); P.vl(a, 86, 10, mix(c, 0xffffff, 0.4)); P.vl(a + 7, 86, 10, mul(c, 0.7)); P.hl(a, 85, 8, TRA[4]); }
      kruka(P, 262, 96, 82); P.rect(0, 130, BW, 3, SK, 0.22);
    } else {
      fonster(P, 178, 22, 262, 84, tid === 'dag' ? 'kvall' : tid, LINNE, 3); for (const x of [162, 260]) gardin(P, x, 16, 20, 88, [0xb08a50, 0xc8a468, 0xdcc08a, 0xecd8ac, 0xf8ecd0]); P.rect(156, 13, 130, 3, TRA[3]); P.hl(156, 13, 130, TRA[5]);
      // bokhyllan
      P.rect(296, 34, 54, 92, TRA[1]); lada(P, 294, 32, 56, 94, TRA, 3); P.rect(298, 36, 48, 86, TRA[1]);
      for (let j = 0; j < 4; j++) { const by = 55 + j * 22; let x = 300; while (x < 342) { const w = 3 + (hash(x, j, 83) * 3 | 0), h = 11 + (hash(x, j, 84) * 5 | 0), c = [0xb4303a, 0x3c628e, 0xe0a840, 0x4a8478, 0x8a5ab0, 0xe8ded0][(hash(x, j, 85) * 6) | 0]; if (hash(x, j, 86) > 0.12) { P.rect(x, by - h, w, h, c); P.vl(x, by - h, h, mix(c, 0xffffff, 0.35)); P.hl(x, by - h + 3, w, GULD[3]); } x += w + (hash(x, j, 87) > 0.85 ? 4 : 0); } P.rect(298, by, 48, 3, TRA[4]); P.hl(298, by, 48, TRA[5]); P.hl(298, by + 3, 48, TRA[0]); }
      tavla(P, 100, 34, 26, 32, (x, y, w, h) => { P.rect(x, y, w, h, 0xf0c8a0); oval(P, x + 10, y + 12, 7, 7, () => 0xe87a5a); P.rect(x, y + 17, w, h - 17, 0x3a7a78); });
      tavla(P, 132, 48, 20, 20, (x, y, w, h) => { P.rect(x, y, w, h, 0xbcd8e8); P.rect(x + 4, y + 5, 7, 7, 0x3a3846); P.rect(x + 4, y + 3, 2, 2, 0x3a3846); P.rect(x + 9, y + 3, 2, 2, 0x3a3846); P.px(x + 5, y + 7, 0xffe14f); P.px(x + 9, y + 7, 0xffe14f); });
      lada(P, 62, 92, 60, 36, TRA, 3); P.rect(66, 97, 25, 26, TRA[4]); P.rect(94, 97, 25, 26, TRA[4]); P.box(66, 97, 25, 26, TRA[1]); P.box(94, 97, 25, 26, TRA[1]); P.rect(88, 108, 2, 4, GULD[3]); P.rect(95, 108, 2, 4, GULD[3]); P.rect(62, 128, 62, 3, SK, 0.35); P.rect(70, 82, 16, 10, 0xc8604a); P.hl(70, 82, 16, 0xe89a80); P.rect(73, 84, 6, 6, SVART[2]); P.rect(100, 84, 8, 8, 0xf4f1ea); P.rect(98, 76, 12, 8, BLAD[3]); P.hl(98, 76, 10, BLAD[4]);
      kruka(P, 276, 138, 88);
      // mattan
      oval(P, MX, 170, 96, 24, (a, b, d) => (d > 0.97 ? 0x7a3a3a : d > 0.88 ? 0xf0dcb8 : d > 0.84 ? 0xb85a50 : d > 0.55 && d < 0.6 ? 0xf0dcb8 : (a + b * 2 & 3) === 0 ? 0xc86a5c : 0xd47a68));
    }
    ljusa(P, tid); return P.flush();
  });
}
const SOFFTYG = [0x5a3a14, 0x9a6420, 0xc88a30, 0xe4aa4c, 0xf8cc7c];
export function soffa(ctx, x, y, del) {   // gul soffa framifrån; del 0 = ryggen och sitsen, 1 = armstöden (framför figurerna)
  if (!del) put(ctx, bild('soffa0', 110, 42, 55, 36, (P) => { P.rect(-48, 1, 100, 3, SK, 0.34); lada(P, -40, -32, 40, 24, SOFFTYG); lada(P, 0, -32, 40, 24, SOFFTYG); for (const a of [-20, 20]) { P.px(a, -22, SOFFTYG[0]); P.px(a - 1, -23, SOFFTYG[4]); P.hl(a - 6, -21, 5, SOFFTYG[1]); P.hl(a + 2, -21, 5, SOFFTYG[1]); } lada(P, -40, -12, 40, 8, SOFFTYG, 3); lada(P, 0, -12, 40, 8, SOFFTYG, 3); P.rect(-42, -4, 84, 4, SOFFTYG[1]); P.hl(-42, -4, 84, SOFFTYG[0]); P.rect(-40, 0, 4, 3, TRA[1]); P.rect(36, 0, 4, 3, TRA[1]); lada(P, -38, -24, 13, 13, [0x2a4a48, 0x3a6a66, 0x4a8880, 0x68a89c, 0x98d0c4]); }), x, y);
  else put(ctx, bild('soffa1', 110, 42, 55, 36, (P) => { for (const a of [-50, 39]) { lada(P, a, -22, 11, 24, SOFFTYG); P.rect(a + 1, -23, 9, 2, SOFFTYG[4]); P.rect(a + 3, -17, 5, 16, SOFFTYG[3]); } }), x, y);
}
export function golvlampa(ctx, x, y) { put(ctx, bild('golvlampa', 30, 74, 15, 70, (P) => { mark(P, -6, 7); oval(P, 0, 0, 7, 2, (a, b) => (b < 0 ? GULD[3] : GULD[1])); P.rect(0, -52, 2, 52, GULD[2]); P.vl(0, -52, 52, GULD[4]); for (let j = 0; j < 15; j++) { const w = 6 + Math.round(j * 0.4); P.hl(-w, -66 + j, w * 2 + 2, 0xffe0a0); P.hl(-w, -66 + j, 3, 0xfff6d8); P.hl(w - 2, -66 + j, 4, 0xe0a858); } P.hl(-12, -51, 26, GULD[1]); }), x, y); }
export function soffbord(ctx, x, y) { put(ctx, bild('soffbord', 70, 28, 35, 18, (P) => { mark(P, -28, 29); for (const a of [-27, 24]) { P.rect(a, -9, 3, 9, TRA[2]); P.vl(a, -9, 9, TRA[4]); } P.rect(-31, -14, 62, 6, TRA[4]); P.hl(-31, -14, 62, TRA[5]); P.hl(-31, -10, 62, TRA[2]); P.hl(-31, -9, 62, TRA[1]); for (let i = -28; i < 28; i += 12) P.hl(i, -12, 7, TRA[3]); }), x, y); }
export function tvBak(ctx, x, y) { put(ctx, bild('tvbak', 60, 40, 30, 34, (P) => { mark(P, -22, 23); P.rect(-5, -5, 10, 4, SVART[2]); P.rect(-12, -2, 24, 2, SVART[3]); lada(P, -25, -31, 50, 27, SVART, 2); P.rect(-14, -25, 28, 15, SVART[1]); P.box(-14, -25, 28, 15, SVART[3]); for (let k = 0; k < 6; k++) P.hl(-10, -22 + k * 2, 20, SVART[3]); }), x, y); }
export function filt(ctx, x, y, up) {   // rutig filt över bådas knän; up = 0–1 hur högt den dragits
  const h = 14 + Math.round(up * 5);
  put(ctx, bild('filt|' + h, 60, 28, 30, 24, (P) => { for (let j = 0; j < h; j++) for (let i = -23; i <= 23; i++) { const k = Math.abs(i) > 20 && (j < 2 || j > h - 2) ? null : 1; if (!k) continue; const v = ((i + 40) % 10) < 3, u = ((j + 2) % 8) < 3; let c = v && u ? 0x8a1e2c : v || u ? 0xb4404a : 0xd8706a; if (j === 0) c = 0xf4b0a0; if (Math.abs(i) === 23 || j === h - 1) c = 0x6a1824; if (Math.abs(i) < 2 && j > 3) c = mul(c, 0.8); P.px(i, j - h, c); } for (let i = -22; i <= 22; i += 3) P.vl(i, 0, 2, 0xf4d0b0); }), x, y);
}
export function koksO(ctx, x, y) {   // köksön framför de två: skivans överkant i y
  put(ctx, bild('kokso', 130, 50, 65, 4, (P) => { const T = [0x2e5a58, 0x3e7672, 0x54928c, 0x70aca4, 0x9cccc4]; P.rect(-56, 38, 116, 4, SK, 0.34); P.rect(-56, 9, 112, 30, T[2]); for (let k = 0; k < 4; k++) { lada(P, -56 + k * 28, 10, 28, 28, T); P.box(-53 + k * 28, 14, 22, 20, T[1]); P.hl(-52 + k * 28, 33, 21, T[4]); P.hl(-46 + k * 28, 17, 8, GULD[3]); } P.hl(-56, 9, 112, T[0]); P.rect(-60, 0, 120, 9, TRA[4]); P.hl(-60, 0, 120, TRA[5]); P.rect(-60, 7, 120, 2, TRA[2]); for (let i = -56; i < 56; i += 17) { P.hl(i, 2 + (i & 1) * 2, 9, TRA[3]); } }), x, y);
}
export function gryta(ctx, x, y, t) { R(ctx, '#26242e', x - 11, y - 1, 23, 3); R(ctx, Math.sin(t * 6) > 0 ? '#ff6a30' : '#e0502a', x - 9, y - 1, 19, 1); put(ctx, bild('gryta', 34, 22, 17, 18, (P) => { P.rect(-9, -11, 19, 11, 0xc8483c); P.vl(-9, -11, 11, 0xf08a74); P.vl(-8, -11, 11, 0xe06654); P.vl(8, -11, 11, 0x8a2a24); P.vl(9, -11, 11, 0x6a1e1c); P.hl(-8, -1, 17, 0x6a1e1c); P.rect(-13, -9, 4, 2, 0x8a2a24); P.rect(10, -9, 4, 2, 0x8a2a24); oval(P, 0, -11, 9.5, 3, (a, b, d) => (d > 0.84 ? (b < 0 ? 0xf0a090 : 0xa03a30) : (a * 3 + b * 5 & 7) === 0 ? 0x62ac50 : (a * 5 - b * 3 & 7) === 1 ? 0xffe090 : 0xe8903a)); }), x, y); }
export function skarbrada(ctx, x, y, k) { R(ctx, '#94603a', x - 10, y - 2, 21, 4); R(ctx, '#ecc890', x - 10, y - 3, 21, 3); for (let i = 0; i < 6; i++) { R(ctx, i % 2 ? '#e86a2a' : '#5aa048', x - 8 + i * 2, y - 4 - (i % 3 === 0 ? 1 : 0), 2, 2); } const u = k ? 3 : 0; R(ctx, '#3a2418', x + 7, y - 6 - u, 5, 2); R(ctx, '#e8ecf4', x - 1, y - 6 - u, 8, 3); R(ctx, '#8a909a', x - 1, y - 4 - u, 8, 1); }
export function handkontroll(ctx, x, y, c) { R(ctx, '#18161e', x - 5, y - 1, 11, 4); R(ctx, c, x - 4, y - 1, 9, 3); R(ctx, '#ffffff', x - 3, y, 1, 1); R(ctx, '#ffe14f', x + 3, y, 1, 1); }

// ================= NEONKLUBBEN (samma lokal som js/scenes/klubb.js) =================
export const KLUBB = { W: 640, H: 216, WALL_Y: 80, DOOR: { x0: 14, x1: 46 }, BAR: { x0: 66, x1: 224, top: 104, y: 110, fy: 128 }, STAGE: { x0: 248, x1: 472, front: 94 }, FLOOR: { x0: 252, y0: 106, cols: 12, rows: 5, tw: 18, th: 13 } };
export function klubbBg() {   // golvet fortsätter nedåt under lokalens 216 rader (stora skärmar ser mer)
  return cachad('klubb', () => { const b = paintKlubbBg(KLUBB), c = document.createElement('canvas'); c.width = 640; c.height = 250; const x = c.getContext('2d'); x.drawImage(b, 0, 0); for (let y = 214; y < 250; y += 24) x.drawImage(b, 0, 190, 640, 24, 0, y, 640, 24); return c; });
}

// ================= figurerna =================
// Stadens egna figurer (personSprite): huvudet, överkroppen och benen kan komma från olika hållningar, så att någon kan
// sitta framåt med huvudet vänt mot den andra, skåla sittande eller sitta från sidan med böjda knän.
const FIG = new WeakMap();
const matt = (L) => (L?.kid ? { t: 26, h: 32 } : { t: 19, h: 28 });      // sittande: halsens rad och höftens rad i figurbilden
export const huvudTopp = (L, sitt) => (L?.kid ? 25 : 33) + (sitt ? 0 : 1);
function minne(L, key, fn) { let m = FIG.get(L); if (!m) FIG.set(L, (m = new Map())); let c = m.get(key); if (!c) m.set(key, (c = fn())); return c; }
const ny = () => { const c = document.createElement('canvas'); c.width = 48; c.height = 48; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
// framifrån: { sitt, kd, kf = överkroppens håll och ruta, hd = huvudets håll, hx, hy = huvudets förskjutning }
export function figur(ctx, x, y, L, { sitt = true, kd = 'down', kf = null, hd = null, hx = 0, hy = 0, skugga = true } = {}) {
  kf ??= sitt ? 5 : 0;
  const c = minne(L, `f|${sitt}|${kd}|${kf}|${hd}|${hx}|${hy}`, () => {
    const [cv, q] = ny(), M = matt(L), bt = sitt ? M.t : M.t - 1, bh = sitt ? M.h : M.h - 1, B = personSprite(L, kd, sitt ? 5 : 0), U = personSprite(L, kd, kf);
    const us = kf === 5 || kf === 6, ut = us ? M.t : M.t - 1, dy = bt - ut, upp = kf === 10 || kf === 11;
    q.drawImage(B, 0, bh, 24, 40 - bh, 12, 8 + bh, 24, 40 - bh);
    q.drawImage(U, 0, upp ? 0 : ut, 24, (upp ? ut : 0) + M.h - M.t, 12, 8 + (upp ? dy : bt), 24, (upp ? ut : 0) + M.h - M.t);
    const hs = hd || us ? M.t : M.t - 1, hl = hs + Math.max(0, -hy);              // (lyfts huvudet följer halsens rad med, så att det inte blir en glipa)
    if (!upp || hd) q.drawImage(personSprite(L, hd || kd, hd ? 5 : us ? kf : 0), 0, 0, 24, hl, 12 + hx, 8 + hy + bt - hs, 24, hl);
    return cv;
  });
  if (skugga) { R(ctx, 'rgba(20,12,30,.28)', x - 5, y - 1, 10, 2); R(ctx, 'rgba(20,12,30,.28)', x - 4, y + 1, 8, 1); }
  ctx.drawImage(c, Math.round(x) - 24, Math.round(y) - 47);
}
// från sidan på en stol: låret fram, underbenet ner. kf = 5 vila, 6 äter, 9 armen fram
export function sidosits(ctx, x, y, L, dir, kf = 5, hy = 0) {
  const c = minne(L, `s|${dir}|${kf}|${hy}`, () => {
    const [cv, q] = ny(), M = matt(L), K = !!L?.kid, us = kf === 5 || kf === 6, U = personSprite(L, 'right', kf), N = personSprite(L, 'right', 0), dy = us ? 0 : 1, lt = K ? 32 : 29, v = dir === 'left';
    if (v) { q.translate(48, 0); q.scale(-1, 1); }
    const d = N.getContext('2d').getImageData(0, 0, 24, 40).data, f = (a, b) => { const i = (b * 24 + a) * 4; return `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; };
    const kn = lt + (K ? 2 : 3);
    q.drawImage(N, 8, kn, 12, 40 - kn, 12 + 8 + 6, 8 + kn, 12, 40 - kn);                              // underbenet och skon, sex punkter fram
    q.fillStyle = f(10, lt + 1); q.fillRect(12 + 10, 8 + lt - 1, 11, K ? 4 : 5);                       // låret: kontur, bas, ljus ovankant
    q.fillStyle = f(12, lt + 1); q.fillRect(12 + 10, 8 + lt, 10, K ? 2 : 3); q.fillStyle = f(13, lt + 1); q.fillRect(12 + 11, 8 + lt, 9, 1);
    q.drawImage(U, 0, M.t - dy, 24, lt - M.t, 12, 8 + M.t, 24, lt - M.t);
    const hl = M.t - dy + Math.max(0, -hy); q.drawImage(U, 0, 0, 24, hl, 12, 8 + dy + hy, 24, hl);
    return cv;
  });
  ctx.drawImage(c, Math.round(x) - 24, Math.round(y) - 47);
}
// en utsträckt arm från axeln till handen (skålen över bordet)
export function arm(ctx, x0, y0, x1, y1, L) {
  const n = Math.max(1, Math.abs(Math.round(x1 - x0))), kort = Math.round(n * 0.55);
  for (let p = 0; p < 2; p++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (!p) R(ctx, '#2a1428', x - 1, y - 1, 3, 5); else { R(ctx, i < kort ? L.shirt || '#3a7bd5' : L.skin || '#eec3a0', x, y, 1, 3); R(ctx, 'rgba(255,255,255,.22)', x, y, 1, 1); R(ctx, 'rgba(30,8,40,.22)', x, y + 2, 1, 1); } }
}
// tryckaren: två från sidan tätt ihop, armarna om varandra och kinden mot kinden
export function tryckare(ctx, x, y, V, H) {
  ctx.drawImage(personSprite(H, 'left', 9), x + 5 - 12, y - 39);
  ctx.drawImage(personSprite(V, 'right', 9), x - 5 - 12, y - 39);
  // den högras arm om den vänstras rygg
  const by = y - 39 + (H.kid ? 28 : 21), hud = H.skin || '#eec3a0', arm = H.shirt || '#3a7bd5';
  R(ctx, '#2a1428', x - 9, by - 1, 13, 5); R(ctx, arm, x - 4, by, 8, 3); R(ctx, hud, x - 8, by, 4, 3); R(ctx, 'rgba(255,255,255,.25)', x - 8, by, 12, 1); R(ctx, 'rgba(30,8,40,.3)', x - 8, by + 2, 12, 1);
}
export function hjarta(ctx, x, y, c = '#e8446a', stor = true) {
  const g = stor ? ['.kk.kk.', 'khhkcck', 'khccccd', 'kccccdk', '.kccdk.', '..kdk..', '...k...'] : ['h.c', 'ccd', '.d.'];
  const F = { k: '#5a1430', h: '#ffc0cc', c, d: '#a82850' }; g.forEach((r, j) => [...r].forEach((q, i) => q !== '.' && R(ctx, F[q], x + i - (g[0].length >> 1), y + j)));
}
export { css };
