// 🏨 PIXEL HOTELLS GRAFIK (js/scenes/hotell.js) – tre plan: LOBBYN (receptionen, hissen, brasan, flygeln och
// frukostmatsalen), TAKPOOLEN under glastaket och RUMMET (dubbelrum eller svit).
// Samma stil som resten av staden: platta ytor med en ramp på 4–5 toner, ljuset uppifrån vänster, markskugga under allt
// som står på golvet, kanter i en mörkare ton av grannfärgen och inget brus. Allt stillastående målas EN gång per plan
// och tid på dygnet (dag, kväll, natt); möblerna är cachade bilder med foten i (0, 0); elden, vattnet, hissen och
// lamporna ritas levande av scenen.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { malaVatten, krusningar, KANT_MORK } from '../arenan/simhall-vatten.js';
import { $t } from '../core/i18n.js';

const SKUGGA = 0x1c0e16;
const GRADD = [0x9c8058, 0xc8aa7c, 0xe4cda0, 0xf4e4c0, 0xfff6e0];
const VIN = [0x2e0c18, 0x4a1424, 0x6e1e34, 0x922c46, 0xb84a62];
const GULD = [0x5a3a14, 0x8a6020, 0xc89a3a, 0xf0d070, 0xfff0b0];
const VALNOT = [0x2a160e, 0x44261a, 0x643a26, 0x865236, 0xa87048];
const MARM = [0xa89884, 0xc8b8a2, 0xdccfbc, 0xece2d2, 0xfbf6ec];
const GRON = [0x123230, 0x1a4642, 0x265c56, 0x36766c, 0x5a9a8c];
const SALVIA = [0x6a8468, 0x8aa486, 0xa8c0a2, 0xc2d6bc, 0xdeeada];
const BLAD = [0x1e4a26, 0x2c6832, 0x3f8a3e, 0x62ac50, 0x92d070];
const LINNE = [0xa8a4a8, 0xccc8c8, 0xe4e0dc, 0xf4f1ea, 0xffffff];
const STAL = [0x3a3e48, 0x5a606c, 0x8a909a, 0xc0c4d0, 0xe8ecf4];
const SVART = [0x0c0a10, 0x18161e, 0x26242e, 0x3a3846, 0x5a5868];
const MARIN = [0x16203c, 0x22305a, 0x324678, 0x48629a, 0x7a94c4];
const KAKEL = [0x7ca0b0, 0xa4c4d0, 0xc4dce4, 0xdeeef2, 0xf6fcfc];
const TEAK = [0x5a3420, 0x7e4c2c, 0xa46a3e, 0xc48a56, 0xe0ac78];

export const LOBBY = {
  W: 690, H: 216, WALL_Y: 80, DOOR: { x0: 16, x1: 48 },
  DISK: { x0: 104, x1: 214, top: 106, y: 112, fy: 132 },
  HISS: { x0: 250, x1: 282 }, BRASA: { x: 336 }, FAT: [{ x: 304, y: 138, dir: 'right' }, { x: 368, y: 138, dir: 'left' }],
  PIANO: { x: 430, y: 146 }, PALL: { x: 398, y: 146 }, VAGN: { x: 232, y: 98 },
  BUFFE: { x0: 482, x1: 610, y: 110 }, MATSAL: 462,
  BORD: [[500, 160], [566, 194], [614, 158]], MITT: { x: 160, y: 180 },
};
export const POOL = {
  W: 620, H: 216, WALL_Y: 72, HISS: { x0: 16, x1: 48 }, BAD: { x0: 120, y0: 104, x1: 420, y1: 178 },
  STEGE: { x: 140, y: 180 }, TRAMP: { x: 432, y: 142 }, BUBBEL: { x: 502, y: 160, rx: 30, ry: 15 },
  STOLAR: [[196, 92], [256, 92], [316, 92]], STALL: { x: 78, y: 84 },
};
export const RUMMET = {
  W: 480, H: 216, WALL_Y: 80, DOOR: { x0: 14, x1: 44 }, GARD: { x: 70, y: 90 }, SANG: { x: 144, y: 146 }, NATT: [[98, 100], [190, 100]],
  FONSTER: { x0: 216, y0: 14, x1: 316, y1: 66 }, FAT: [{ x: 234, y: 128, dir: 'right' }, { x: 300, y: 128, dir: 'left' }], BORD: { x: 267, y: 128 },
  SKRIV: { x: 350, y: 98 }, TV: { x: 404, y: 96 }, BADRUM: { x0: 436, x1: 464 }, KAR: { x: 344, y: 188 }, VAGN: { x: 214, y: 178 },
};

const S = new Map();
function bild(key, w, h, ax, ay, fn) {
  let s = S.get(key);
  if (!s) { const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay }; S.set(key, s); }
  return s;
}
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
// platt markskugga: två rader, lite åt höger (ljuset uppifrån vänster)
const mark = (P, x0, x1, y = 0) => { P.rect(x0 + 1, y, x1 - x0, 2, SKUGGA, 0.34); P.rect(x0 + 3, y + 2, x1 - x0 - 3, 1, SKUGGA, 0.2); };
// en låda i en ramp: ljus överkant och vänsterkant, mörk högerkant och nederkant
function lada(P, x, y, w, h, C, bas = 2) { P.rect(x, y, w, h, C[bas]); P.hl(x, y, w, C[Math.min(4, bas + 2)]); P.vl(x, y + 1, h - 1, C[Math.min(4, bas + 1)]); P.vl(x + w - 1, y + 1, h - 1, C[Math.max(0, bas - 1)]); P.hl(x + 1, y + h - 1, w - 1, C[Math.max(0, bas - 2)]); }
function fyll(P, x0, y0, x1, y1, fn) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c !== null && c !== undefined) P.px(x, y, c); } }
const oval = (P, cx, cy, rx, ry, fn) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d <= 1) { const c = fn(x, y, d); if (c !== null) P.px(cx + x, cy + y, c); } } };
// ett sken i tre platta ringar (läggs med 'lighter')
const SKEN = new Map();
export function sken(ctx, x, y, r, c, a) {
  const k = `${r}|${c}`; let s = SKEN.get(k);
  if (!s) { const P = new Pix(r * 2, r * 2); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = Math.hypot((i + 0.5 - r) / r, (j + 0.5 - r) / r) + (bayer(i, j) - 0.5) * 0.06; if (d < 1) P.px(i, j, c, d < 0.35 ? 1 : d < 0.68 ? 0.6 : 0.28); } s = P.flush(); SKEN.set(k, s); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(s, Math.round(x - r), Math.round(y - r)); ctx.restore();
}

// ================= väggar och golv =================
function taklist(P, x0, x1) {
  P.rect(x0, 0, x1 - x0, 9, GRADD[3]); P.hl(x0, 0, x1 - x0, GRADD[1]); P.hl(x0, 1, x1 - x0, GRADD[4]);
  for (let x = x0; x < x1; x++) { P.px(x, 5, (x - x0) % 6 < 3 ? GRADD[4] : GRADD[1]); P.px(x, 6, (x - x0) % 6 < 3 ? GRADD[2] : GRADD[0]); }
  P.hl(x0, 8, x1 - x0, GULD[2]); P.hl(x0, 9, x1 - x0, GULD[0]);
}
// panelvägg: fält med inramade speglar i C, bröstpanel i D under en guldlist
function vagg(P, x0, x1, wy, C, D, bredd = 44) {
  P.rect(x0, 10, x1 - x0, wy - 10, C[2]);
  P.rect(x0, 10, x1 - x0, 2, C[1]);                                      // taklistens skugga
  const by = wy - 24;
  for (let x = x0; x < x1; x += bredd) {
    const w = Math.min(bredd, x1 - x);
    if (w < 16) continue;
    P.box(x + 5, 16, w - 10, by - 20, C[1]); P.hl(x + 5, 16, w - 10, C[1]); P.hl(x + 6, by - 5, w - 11, C[4]); P.vl(x + w - 6, 17, by - 21, C[4]);
    P.rect(x + 7, 18, w - 14, by - 24, C[3]); P.hl(x + 7, 18, w - 14, C[2]);
  }
  P.hl(x0, by, x1 - x0, GULD[3]); P.hl(x0, by + 1, x1 - x0, GULD[1]); P.hl(x0, by + 2, x1 - x0, D[0]);
  P.rect(x0, by + 3, x1 - x0, wy - by - 3, D[2]);
  for (let x = x0; x < x1; x += bredd / 2) { const w = Math.min(bredd / 2, x1 - x); if (w < 8) continue; P.box(x + 3, by + 6, w - 6, 12, D[1]); P.hl(x + 3, by + 6, w - 6, D[0]); P.hl(x + 4, by + 17, w - 7, D[4]); P.vl(x + w - 4, by + 7, 11, D[3]); }
  P.hl(x0, wy - 3, x1 - x0, D[3]); P.rect(x0, wy - 2, x1 - x0, 2, D[0]);
}
function marmorgolv(P, x0, x1, y0, y1) {
  // schackrutig marmor sedd snett uppifrån: gräddvita och mörkgröna plattor 24 × 12, tunn fog och en glans tvärs över
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const r = ((y - y0) / 12) | 0, k = (x / 24) | 0, ix = x % 24, iy = (y - y0) % 12, C = (r + k) & 1 ? GRON : MARM;
    let t = C === GRON ? 2 : 3;
    const ad = (ix * 2 + iy * 3 + ((hash(k, r, 5) * 20) | 0)) % 31;        // ådringen: en tunn slingrande linje per platta
    if (ad === 7 && hash(k, r, 6) > 0.35) t = C === GRON ? 3 : 2;
    const g = ((x + y * 2) % 96 + 96) % 96;
    if (g < 7 || g === 9) t = Math.min(4, t + 1);                            // glansen
    if (iy === 0 || ix === 0) t = Math.min(4, t + 1);
    if (iy === 11 || ix === 23) t = Math.max(0, t - 1);
    P.px(x, y, C[t]);
  }
  vaggskugga(P, x0, x1, y0);
}
function vaggskugga(P, x0, x1, y0) { P.darken(x0, y0, x1 - x0, 2, 0.62); P.darken(x0, y0 + 2, x1 - x0, 2, 0.78); P.darken(x0, y0 + 4, x1 - x0, 1, 0.9); }
function parkett(P, x0, x1, y0, y1, C) {
  // fiskbensparkett i två toner med ljus kant på varje stav
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const kol = (x / 10) | 0, ix = x % 10, u = (y - y0) + (kol & 1 ? ix : 9 - ix), st = (u / 5) | 0, iu = u % 5, v = hash(kol, st, 21);
    let t = v > 0.66 ? 3 : 2;
    if (iu === 4 || ix === 0) t = 1; else if (iu === 0) t = Math.min(4, t + 1);
    P.px(x, y, C[t]);
  }
  vaggskugga(P, x0, x1, y0);
}
function matta(P, x0, y0, x1, y1, C, B = GULD) {
  // vävd matta med guldbård, medaljonger i ett rutmönster och skugga mot golvet
  P.rect(x0 + 1, y1, x1 - x0, 1, SKUGGA, 0.36); P.vl(x1, y0 + 1, y1 - y0, SKUGGA, 0.36);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ex = Math.min(x - x0, x1 - 1 - x), ey = Math.min(y - y0, y1 - 1 - y), e = Math.min(ex, ey);
    let c;
    if (e === 0) c = C[0]; else if (e === 1) c = B[3]; else if (e === 2) c = B[1]; else if (e === 3) c = C[1];
    else if (e < 7) c = ((x + y) & 3) === 0 ? B[2] : C[3];
    else if (e === 7) c = B[1];
    else { const u = ((x + y) % 14 + 14) % 14, v = ((x - y) % 14 + 14) % 14; c = u === 0 && v === 0 ? B[3] : u === 0 || v === 0 ? C[1] : u === 7 && v === 7 ? B[2] : C[2]; }
    P.px(x, y, c);
  }
}

// ================= utsikten över staden (rummet och takpoolen) =================
export function utsikt(P, x0, y0, x1, y1, tid, skala = 1) {
  // himlen i platta band, sedan tre lager hus: längst bort blågrå, närmare mörkare, med fönster som lyser på kvällen
  const natt = tid === 'natt', kvall = tid === 'kvall', h = y1 - y0;
  const HIM = natt ? [0x0c1230, 0x141c44, 0x202a5a, 0x343a70] : kvall ? [0x5a4a8a, 0xa85a80, 0xe88a6a, 0xf8c080] : [0x6ab0e8, 0x8ac4f0, 0xaad8f6, 0xcdeafa];
  fyll(P, x0, y0, x1 - 1, y1 - 1, (x, y) => { const v = ((y - y0) / h) * 4.4; let i = Math.floor(v); if (v - i > 0.8 && (x + y) & 1) i++; return HIM[Math.min(3, i)]; });
  if (natt) for (let k = 0; k < (x1 - x0) * h / 170; k++) P.px(x0 + hash(k, 1, 31) * (x1 - x0), y0 + hash(k, 2, 31) * h * 0.55, k % 4 ? 0xb8c8f0 : 0xfff6d8);
  if (natt) oval(P, x1 - 22, y0 + 10, 5, 5, (x, y) => (Math.hypot(x - 3, y + 2) < 4.6 ? null : x + y < -2 ? 0xfffbe0 : 0xf0e4b0));
  if (tid === 'dag') for (const [u, v, w] of [[0.12, 0.16, 22], [0.5, 0.1, 30], [0.8, 0.26, 20]]) { const cx = Math.round(x0 + (x1 - x0) * u), cy = Math.round(y0 + h * v); const m = (a, b, l, hh, c) => { const a0 = Math.max(x0, a), a1 = Math.min(x1, a + l), b0 = Math.max(y0, b); if (a1 > a0 && b + hh > b0) P.rect(a0, b0, a1 - a0, b + hh - b0, c); }; m(cx, cy, w, 3, 0xf6fbff); m(cx + 4, cy - 2, w - 10, 2, 0xffffff); m(cx + 2, cy + 3, w - 5, 1, 0xd4e8f6); }
  const LAGER = natt ? [[0x1e2850, 0x283460], [0x18203e, 0x222c50], [0x10162c, 0x1a2240]] : kvall ? [[0x9a5a86, 0xb8708e], [0x6a4070, 0x84507c], [0x40284e, 0x583660]] : [[0x9cc0da, 0xb4d2e6], [0x7298b8, 0x8cb0cc], [0x4a6c8e, 0x6286a6]];
  LAGER.forEach(([m, l], n) => {
    let x = x0 - 4, k = n * 40;
    while (x < x1) {
      const w = Math.round((9 + hash(k, 1, 33) * 12) * skala), hh = Math.round(h * ([0.42, 0.34, 0.22][n] + hash(k, 2, 33) * 0.24)), t = y1 - hh;
      const a = Math.max(x0, x), b = Math.min(x1, x + w);
      if (b > a) {
        P.rect(a, t, b - a, hh, m); P.vl(a, t, hh, l); P.hl(a, t, b - a, l);
        const typ = (hash(k, 3, 33) * 4) | 0;
        if (typ === 0 && b - a > 6) { const c = (a + b) >> 1; P.vl(c, Math.max(y0, t - 6), 6, m); if (natt) P.px(c, Math.max(y0, t - 7), 0xff5040); }
        else if (typ === 1 && b - a > 8) { P.rect(a + 2, Math.max(y0, t - 3), b - a - 4, 3, m); P.hl(a + 2, Math.max(y0, t - 3), b - a - 4, l); }
        for (let y = t + 3; y < y1 - 1; y += 4) for (let xx = a + 2; xx < b - 1; xx += 3) {
          const on = hash(xx, y, 35 + n);
          if (natt || kvall) { if (on > (natt ? 0.5 : 0.66)) { P.vl(xx, y, 2, on > 0.85 ? 0xfff0b0 : 0xf0b858); } else P.vl(xx, y, 2, mul(m, 0.8)); }
          else P.vl(xx, y, 2, on > 0.7 ? 0xe4f4fc : mul(m, 0.86));
        }
      }
      x += w + (hash(k, 4, 33) > 0.7 ? 2 : 0); k++;
    }
  });
}

// ================= hissen (lobbyn och takpoolen) =================
function hissram(P, H, wy, skylt) {
  const { x0, x1 } = H, w = x1 - x0;
  // marmorkarm med guldlist, visartavlan med våningarna ovanför och knappen på sidan
  P.rect(x0 - 7, 24, w + 14, wy - 24, MARM[2]); P.vl(x0 - 7, 24, wy - 24, MARM[4]); P.hl(x0 - 7, 24, w + 14, MARM[4]); P.vl(x1 + 6, 25, wy - 25, MARM[0]);
  P.box(x0 - 4, 27, w + 8, wy - 27, MARM[1]);
  P.rect(x0 - 2, 29, w + 4, wy - 29, GULD[1]); P.vl(x0 - 2, 29, wy - 29, GULD[3]); P.hl(x0 - 2, 29, w + 4, GULD[3]);
  const cx = (x0 + x1) >> 1;
  oval(P, cx, 24, 13, 11, (x, y, d) => (y > 0 ? null : d > 0.86 ? (x < 0 ? GULD[3] : GULD[1]) : d > 0.72 ? GULD[0] : MARM[4]));
  P.hl(cx - 13, 24, 27, GULD[2]); P.hl(cx - 13, 25, 27, GULD[0]);
  for (let k = 0; k < 5; k++) { const a = Math.PI * (0.12 + k * 0.19); P.px(cx - Math.cos(a) * 8, 24 - Math.sin(a) * 7, VIN[2]); }
  P.rect(x1 + 9, 52, 4, 8, GULD[2]); P.box(x1 + 9, 52, 4, 8, GULD[0]); P.px(x1 + 10, 54, 0xfff0b0); P.px(x1 + 11, 57, 0xfff0b0);
  if (skylt) { const tw = textW(SMALL, skylt); P.rect(cx - (tw >> 1) - 3, 3, tw + 7, 9, VIN[1]); P.box(cx - (tw >> 1) - 3, 3, tw + 7, 9, GULD[2]); text(P, SMALL, skylt, cx - (tw >> 1) + 1, 5, 0xffe9b0); }
}
export function ritaHiss(ctx, H, wy, oppen, t) {
  // dörrarna glider åt sidorna; innanför: spegel, sammet och en lampa
  const { x0, x1 } = H, w = x1 - x0, h = wy - 31, lb = w / 2;
  put(ctx, bild(`hisskorg|${w}|${h}`, w, h, 0, 0, (P) => {
    P.rect(0, 0, w, h, VIN[1]); for (let x = 2; x < w; x += 6) P.vl(x, 0, h, VIN[2]);
    P.rect(5, 6, w - 10, 20, 0x9ab4c4); P.box(5, 6, w - 10, 20, GULD[2]); P.line(8, 23, 18, 8, 0xd4e6f0); P.line(10, 23, 20, 8, 0xc0d6e2);
    P.hl(2, 29, w - 4, GULD[3]); P.hl(2, 30, w - 4, GULD[1]);
    P.rect(0, h - 8, w, 8, VALNOT[2]); P.hl(0, h - 8, w, VALNOT[0]); P.rect((w >> 1) - 5, 1, 11, 2, 0xfff6d8);
  }), x0, 31);
  const d = Math.round(oppen * (lb - 3));
  const blad = bild(`hissblad|${lb}|${h}`, lb, h, 0, 0, (P) => {
    P.rect(0, 0, lb, h, GULD[2]); P.vl(0, 0, h, GULD[4]); P.vl(1, 0, h, GULD[3]); P.vl(lb - 1, 0, h, GULD[0]);
    for (let r = 0; r < 4; r++) P.box(3 + r * 0, 4 + r * 11, lb - 6, 9, r & 1 ? GULD[1] : GULD[3]);
    for (let k = 0; k < lb - 5; k++) { P.px(3 + k, 12 - (k >> 1), GULD[4]); P.px(3 + k, 34 - (k >> 1), GULD[1]); }
  });
  ctx.save(); ctx.beginPath(); ctx.rect(x0, 31, w, h); ctx.clip();
  ctx.drawImage(blad.img, x0 - d, 31);
  ctx.translate(x1 + d, 31); ctx.scale(-1, 1); ctx.drawImage(blad.img, 0, 0);
  ctx.restore();
  // visaren
  const cx = (x0 + x1) >> 1, a = Math.PI * (0.5 + 0.38 * Math.sin(t * 0.5));
  for (let k = 0; k < 6; k++) R(ctx, '#922c46', cx - Math.cos(a) * k, 23 - Math.sin(a) * k);
}

// ================= LOBBYN =================
const BG = new Map();
function nyckelskap(P, x, y, w, h) {
  // facken bakom disken med rumsnycklar i mässing och några brev
  lada(P, x - 2, y - 2, w + 4, h + 4, VALNOT, 2); P.rect(x, y, w, h, VALNOT[0]);
  for (let r = 0; r < 4; r++) for (let k = 0; k < Math.floor(w / 8); k++) {
    const fx = x + k * 8, fy = y + r * 9, v = hash(k, r, 41);
    P.rect(fx + 1, fy + 1, 6, 7, VALNOT[1]); P.hl(fx + 1, fy + 1, 6, 0x1a0c08); P.hl(fx, fy + 8, 8, VALNOT[3]); P.vl(fx + 7, fy, 8, VALNOT[2]);
    if (v < 0.62) { P.px(fx + 3, fy + 2, GULD[4]); P.vl(fx + 3, fy + 3, 2, GULD[2]); P.rect(fx + 3, fy + 5, 2, 2, v < 0.3 ? 0xc83a50 : GULD[3]); } else if (v < 0.8) { P.rect(fx + 2, fy + 4, 4, 3, LINNE[3]); P.px(fx + 4, fy + 5, 0xc83a50); }
  }
}
function vaggklockor(P, x, y) {
  // tre klockor med olika tider: världen över
  for (const [i, s] of [$t('TOKYO'), $t('PIXELCITY'), $t('PARIS')].entries()) {
    const cx = x + i * 36;
    oval(P, cx, y, 7, 7, (a, b, d) => (d > 0.84 ? (a + b < 0 ? GULD[4] : GULD[1]) : 0xfbf6ec));
    P.vl(cx, y - 4, 5, SVART[1]); P.line(cx, y, cx + [-3, 3, 2][i], y + [2, 0, 3][i], VIN[3]);
    const tw = textW(SMALL, s); text(P, SMALL, s, cx - (tw >> 1), y + 10, 0x6a4a2a);
  }
}
function brasan(P, x, wy) {
  // öppna spisen: marmorhylla på pelare, svart eldstad, tavlan med Pixelcity i guldram ovanför
  P.rect(x - 24, 48, 48, wy - 48, MARM[2]); P.vl(x - 24, 48, wy - 48, MARM[4]); P.vl(x + 23, 48, wy - 48, MARM[0]);
  P.rect(x - 28, 44, 56, 5, MARM[3]); P.hl(x - 28, 44, 56, MARM[4]); P.hl(x - 28, 48, 56, MARM[0]); P.rect(x - 24, 49, 48, 1, SKUGGA, 0.3);
  for (const s of [-1, 1]) { const px = s < 0 ? x - 21 : x + 14; P.rect(px, 51, 7, wy - 53, MARM[3]); P.vl(px, 51, wy - 53, MARM[4]); P.vl(px + 6, 51, wy - 53, MARM[1]); P.vl(px + 3, 53, wy - 57, MARM[2]); P.hl(px - 1, 50, 9, MARM[4]); }
  P.rect(x - 12, 54, 24, wy - 54, SVART[1]); P.hl(x - 12, 54, 24, GULD[2]); P.vl(x - 12, 54, wy - 54, GULD[2]); P.vl(x + 11, 54, wy - 54, GULD[0]);
  fyll(P, x - 10, 56, x + 9, wy - 1, (X, Y) => (((Y - 56) % 4 === 3) || (X + (((Y - 56) >> 2) & 1) * 3) % 7 === 0 ? 0x180c0c : 0x2c1816));
  // på hyllan: klockan, två ljusstakar och en vas
  oval(P, x, 38, 5, 5, (a, b, d) => (d > 0.8 ? (a + b < 0 ? GULD[4] : GULD[1]) : 0xfbf6ec)); P.vl(x, 35, 4, SVART[1]); P.px(x + 1, 38, SVART[1]); P.rect(x - 4, 43, 9, 1, GULD[1]);
  for (const s of [-22, 20]) { P.vl(x + s, 34, 9, LINNE[3]); P.vl(x + s + 1, 34, 9, LINNE[1]); P.rect(x + s - 1, 42, 4, 2, GULD[2]); }
  P.rect(x - 14, 38, 4, 6, MARIN[3]); P.vl(x - 14, 38, 6, MARIN[4]); for (const [i, c] of [0xe8506a, 0xfff0f4, 0xf0a0b0].entries()) P.rect(x - 16 + i * 3, 34 - (i & 1), 2, 2, c); P.hl(x - 15, 36, 6, BLAD[2]);
  // tavlan
  const tx = x - 19, ty = 13;
  P.rect(tx - 2, ty - 2, 42, 20, GULD[2]); P.hl(tx - 2, ty - 2, 42, GULD[4]); P.vl(tx - 2, ty - 2, 20, GULD[3]); P.hl(tx - 2, ty + 17, 42, GULD[0]); P.vl(tx + 39, ty - 1, 19, GULD[0]);
  utsikt(P, tx, ty, tx + 38, ty + 16, 'kvall', 0.7);
}
export function paintLobby(tid) {
  const key = 'lobby|' + tid; if (BG.has(key)) return BG.get(key);
  const L = LOBBY, { W, H, WALL_Y: wy } = L, P = new Pix(W, H), M = L.MATSAL;
  vagg(P, 0, M, wy, GRADD, VIN, 44); vagg(P, M, W, wy, SALVIA, GRADD, 44); taklist(P, 0, W);
  marmorgolv(P, 0, M, wy, H); parkett(P, M, W, wy, H, VALNOT);
  // tröskeln mellan lobbyn och matsalen, och pelaren
  P.rect(M - 2, wy, 4, H - wy, GULD[1]); P.vl(M - 2, wy, H - wy, GULD[3]);
  // entrén: glasdörrar i mässing med gatan utanför
  { const D = L.DOOR, w = D.x1 - D.x0;
    P.rect(D.x0 - 5, 16, w + 10, wy - 16, GULD[1]); P.hl(D.x0 - 5, 16, w + 10, GULD[4]); P.vl(D.x0 - 5, 16, wy - 16, GULD[3]); P.vl(D.x1 + 4, 17, wy - 17, GULD[0]);
    utsikt(P, D.x0, 37, D.x1, wy - 8, tid, 0.8); P.rect(D.x0, wy - 8, w, 8, tid === 'natt' ? 0x3a3848 : 0xb8b0a4); P.hl(D.x0, wy - 8, w, tid === 'natt' ? 0x5a5868 : 0xd8d0c4);
    P.rect(D.x0 - 2, 26, w + 4, 11, VIN[2]); P.box(D.x0 - 2, 26, w + 4, 11, GULD[2]); P.rect(D.x0, 19, w, 7, GULD[2]); P.hl(D.x0, 19, w, GULD[3]); const s = $t('UT'); text(P, SMALL, s, D.x0 + (w >> 1) - (textW(SMALL, s) >> 1), 29, 0xffe9b0);
    for (const dx of [D.x0, D.x0 + (w >> 1)]) { P.box(dx, 37, w >> 1, wy - 37, GULD[2]); P.vl(dx, 37, wy - 37, GULD[3]); P.rect(dx + 1, wy - 7, (w >> 1) - 2, 6, GULD[1]); P.hl(dx + 1, wy - 7, (w >> 1) - 2, GULD[3]); }
    P.vl(D.x0 + (w >> 1) - 3, 48, 12, GULD[4]); P.vl(D.x0 + (w >> 1) + 2, 48, 12, GULD[4]);
    P.line(D.x0 + 3, 62, D.x0 + 12, 41, 0xffffff, 0.35); P.line(D.x0 + 19, 62, D.x0 + 28, 41, 0xffffff, 0.35); }
  // röda mattan från dörren fram till disken och runda mattan under blomsterbordet
  matta(P, 12, wy + 6, 52, H - 10, VIN); matta(P, 52, 146, 236, H - 10, VIN);
  P.rect(45, 154, 14, H - 172, VIN[2]);
  // receptionens vägg: nyckelfacken och klockorna
  nyckelskap(P, 124, 40, 72, 36); vaggklockor(P, 116, 20);
  hissram(P, L.HISS, wy, $t('HISS'));
  brasan(P, L.BRASA.x, wy);
  matta(P, 288, 104, 386, 152, MARIN);
  // två vägglampetter i guld
  for (const x of [388, 446]) { P.rect(x, 36, 3, 8, GULD[2]); P.px(x, 36, GULD[4]); P.rect(x - 2, 30, 7, 6, 0xfff0c0); P.hl(x - 1, 29, 5, GULD[3]); P.hl(x - 2, 36, 7, GULD[1]); }
  // tavlan över flygeln
  P.rect(398, 18, 36, 26, GULD[2]); P.hl(398, 18, 36, GULD[4]); P.vl(398, 18, 26, GULD[3]); P.hl(398, 43, 36, GULD[0]); P.vl(433, 19, 25, GULD[0]);
  P.rect(401, 21, 30, 20, 0xd8e8f0); P.rect(401, 33, 30, 8, 0x5a9ac8); for (let k = 0; k < 12; k++) P.vl(409 + k, 31 - (k < 6 ? k : 12 - k), 1 + (k < 6 ? k : 12 - k), 0xf4f1ea); P.rect(406, 32, 18, 3, VIN[3]); P.hl(402, 37, 9, 0x8ac0e0); P.hl(416, 39, 11, 0x8ac0e0);
  // matsalen: två höga fönster med gardiner, skylten FRUKOST
  for (const x of [484, 566, 636]) {
    P.rect(x - 3, 15, 48, 42, GRADD[4]); P.vl(x + 44, 16, 41, GRADD[1]); P.hl(x - 3, 56, 48, GRADD[1]);
    utsikt(P, x, 18, x + 42, 54, tid, 0.8); P.vl(x + 20, 18, 36, GRADD[4]); P.vl(x + 21, 18, 36, GRADD[2]); P.hl(x, 32, 42, GRADD[4]);
    for (const s of [0, 1]) for (let y = 14; y < 58; y++) { const b = 7 + (y > 40 ? -2 : 0) + (y > 46 ? 2 : 0); for (let i = 0; i < b; i++) P.px(s ? x + 45 - i : x - 4 + i, y, VIN[[1, 3, 4, 3, 2, 3, 2, 1][i % 8]]); }
    P.hl(x - 8, 12, 58, GULD[3]); P.hl(x - 8, 13, 58, GULD[1]); P.px(x - 9, 12, GULD[4]); P.px(x + 50, 12, GULD[4]);
    // dagsljuset på golvet
    if (tid === 'dag') for (let j = 0; j < 40; j++) P.rect(x + 4 + (j >> 1), wy + 38 + j, 34, 1, 0xfff2d0, j < 24 ? 0.13 : 0.07);
  }
  { const s = $t('FRUKOST') + ' 6-11', tw = textW(SMALL, s), x = 546 - (tw >> 1); P.rect(x - 5, 61, tw + 10, 11, VIN[1]); P.box(x - 5, 61, tw + 10, 11, GULD[3]); text(P, SMALL, s, x, 64, 0xffe9b0); }
  { const s = $t('RECEPTION'), tw = textW(SMALL, s); const x = 83 - (tw >> 1); P.rect(x - 4, 28, tw + 8, 11, VIN[1]); P.box(x - 4, 28, tw + 8, 11, GULD[3]); text(P, SMALL, s, x, 31, 0xffe9b0); }
  P.box(0, 0, W, H, 0x120a10);
  const c = P.flush(); BG.set(key, c); return c;
}
export function ritaDisk(ctx) {
  const D = LOBBY.DISK, w = D.x1 - D.x0;
  put(ctx, bild('hotelldisk', w + 12, 48, 6, 44, (P) => {
    // foten i y = fy: valnöt med fält, vinröd sammetspanel, guldstång, marmorskiva
    const t = D.top - D.fy, y = D.y - D.fy;
    mark(P, -1, w + 1);
    P.rect(0, y, w, -y, VALNOT[2]);
    for (let x = 4; x < w - 8; x += 26) { P.rect(x, y + 4, 22, 12, VIN[2]); P.box(x, y + 4, 22, 12, GULD[1]); P.hl(x, y + 4, 22, GULD[3]); P.vl(x, y + 4, 12, GULD[2]); for (const [i, j] of [[5, 4], [11, 7], [17, 4], [5, 9], [17, 9]]) { P.px(x + i, y + 4 + j, GULD[2]); P.px(x + i + 1, y + 5 + j, VIN[1]); } }
    P.vl(0, y, -y, VALNOT[4]); P.vl(w - 1, y, -y, VALNOT[0]); P.hl(0, -2, w, GULD[2]); P.hl(0, -1, w, VALNOT[0]);
    P.rect(-3, t, w + 6, y - t, MARM[3]); P.hl(-3, t, w + 6, MARM[4]); P.hl(-3, y - 2, w + 6, MARM[2]); P.hl(-3, y - 1, w + 6, MARM[0]); P.rect(0, y, w, 1, SKUGGA, 0.5);
    for (let x = 6; x < w; x += 23) P.line(x, y - 3, x + 6, t + 1, MARM[2]);
    // på disken: ringklockan, liggaren, skärmen, blommorna och skålen med karameller
    P.rect(26, t - 1, 9, 2, GULD[1]); oval(P, 30, t - 1, 4, 4, (a, b) => (b > 0 ? null : a + b < -2 ? GULD[4] : a > 1 ? GULD[1] : GULD[3])); P.px(30, t - 6, GULD[4]);
    P.rect(46, t + 1, 18, 3, VIN[1]); P.rect(47, t, 8, 3, LINNE[4]); P.rect(55, t, 8, 3, LINNE[3]); P.hl(48, t + 1, 5, LINNE[0]); P.hl(56, t + 1, 5, LINNE[0]); P.line(60, t, 64, t - 4, GULD[3]);
    P.rect(76, t - 10, 14, 10, SVART[1]); P.hl(76, t - 10, 14, SVART[4]); P.vl(76, t - 10, 10, SVART[3]); P.rect(81, t, 5, 1, SVART[2]);
    P.rect(98, t - 5, 6, 6, 0xd8ecf4); P.vl(98, t - 5, 6, 0xffffff); P.vl(103, t - 5, 6, 0x9ab8c8); for (const [i, j, c] of [[-2, -9, 0xe8506a], [2, -11, 0xffffff], [5, -8, 0xf4a0b8], [1, -7, 0xe8506a]]) { P.rect(98 + i, t + j, 3, 3, c); P.px(98 + i, t + j, mix(c, 0xffffff, 0.5)); P.px(100 + i, t + j + 2, mul(c, 0.7)); } P.hl(97, t - 5, 8, BLAD[2]);
    P.rect(8, t - 2, 10, 3, STAL[3]); P.hl(8, t - 2, 10, STAL[4]); for (const [i, c] of [0xe8506a, 0xf0c040, 0x5ab0e0, 0x62ac50].entries()) P.rect(9 + i * 2, t - 4 + (i & 1), 2, 2, c);
  }), D.x0, D.fy);
}
export function ritaBagagevagn(ctx, x, y) {
  put(ctx, bild('bagage', 34, 46, 17, 42, (P) => {
    mark(P, -13, 13);
    P.hl(-12, -2, 25, GULD[1]); P.rect(-13, -6, 26, 4, VIN[2]); P.hl(-13, -6, 26, VIN[4]); P.hl(-13, -3, 26, GULD[2]);
    for (const wx of [-10, 9]) { P.rect(wx - 1, -2, 3, 3, SVART[1]); P.px(wx, -1, STAL[3]); }
    for (const wx of [-12, 11]) { P.vl(wx, -34, 28, GULD[3]); P.vl(wx + 1, -34, 28, GULD[1]); }
    for (let i = -12; i <= 12; i++) { const h = Math.round(Math.sqrt(1 - (i / 12.6) ** 2) * 6); P.px(i, -34 - h, GULD[4]); P.px(i, -33 - h, GULD[2]); }
    // väskorna: en stor resväska, en mindre med dekaler och en hattask överst
    lada(P, -10, -18, 13, 12, [0x5a2c14, 0x7a4220, 0xa05c30, 0xc07c48, 0xdca06a], 2); P.vl(-7, -17, 10, 0x5a2c14); P.vl(-1, -17, 10, 0x5a2c14); P.rect(-6, -20, 5, 2, 0x5a2c14);
    lada(P, 3, -15, 8, 9, MARIN, 2); P.px(5, -12, 0xf0c040); P.rect(7, -10, 2, 2, 0xe8506a);
    lada(P, -7, -26, 11, 8, [0x8a3a5a, 0xb0587a, 0xd87a9a, 0xf0a0b8, 0xffd0dc], 2); P.rect(-8, -27, 13, 2, 0xf0a0b8); P.hl(-8, -27, 13, 0xffd0dc); P.vl(-2, -25, 7, LINNE[4]);
  }), x, y);
}
export function ritaFatolj(ctx, x, y, dir, C = VIN) {
  // öronfåtöljen från sidan: rygg, öra, sits och guldben – den sittande figuren ritas ovanpå
  const v = dir === 'left' ? 1 : 0, F = C === VIN ? 'vin' : C === GRON ? 'gron' : 'marin';
  put(ctx, bild(`fatolj|${v}|${F}`, 32, 38, 16, 34, (P) => {
    const X = (a) => (v ? -a : a), r = (a, b, w, h, c) => P.rect(v ? -a - w + 1 : a, b, w, h, c);
    mark(P, -11, 11);
    for (const fx of [-9, 8]) P.rect(X(fx) - (v ? 0 : 0), -3, 2, 3, GULD[1]);
    r(-12, -29, 7, 26, C[2]); r(-12, -29, 2, 26, C[3]); r(-11, -30, 5, 1, C[4]); r(-6, -27, 1, 14, C[1]);
    for (const j of [-25, -20, -15]) P.px(X(-8), j, C[0]);
    r(-6, -12, 17, 5, C[3]); r(-6, -12, 17, 1, C[4]); r(-12, -7, 23, 4, C[1]); r(-12, -4, 23, 1, C[0]); r(10, -12, 1, 8, C[1]);
    r(-9, -17, 18, 3, C[3]); r(-9, -17, 18, 1, C[4]); r(7, -14, 3, 10, C[2]); r(7, -14, 1, 10, C[3]);
  }), x, y);
}
export function ritaFatoljFram(ctx, x, y, dir, C = VIN) {
  // armstödet närmast oss: ritas ovanpå den som sitter, så att man sjunker ner i stolen
  const v = dir === 'left', F = C === VIN ? 'vin' : C === GRON ? 'gron' : 'marin';
  put(ctx, bild(`fatoljfram|${v}|${F}`, 32, 24, 16, 21, (P) => {
    const r = (a, b, w, h, c) => P.rect(v ? -a - w + 1 : a, b, w, h, c);
    r(-8, -14, 17, 11, C[2]); r(-8, -4, 17, 1, C[0]); r(-7, -12, 15, 1, C[1]);
    r(-9, -17, 19, 3, C[3]); r(-9, -17, 19, 1, C[4]); r(-9, -14, 1, 10, C[1]); r(9, -16, 1, 12, C[1]); r(6, -13, 1, 9, C[1]);
  }), x, y);
}
export function ritaFlygel(ctx, x, y, t, spelar) {
  // flygeln sedd snett framifrån: locket uppfällt, tangenterna åt vänster
  put(ctx, bild('flygel', 60, 60, 26, 54, (P) => {
    mark(P, -20, 28);
    for (const lx of [-17, 4, 25]) { P.rect(lx, -10, 3, 10, SVART[1]); P.vl(lx, -10, 10, SVART[3]); P.px(lx + 1, 0, GULD[2]); }
    // locket
    fyll(P, -12, -48, 30, -24, (X, Y) => { const top = -46 + Math.abs(X - 12) * 0.22 + (X > 18 ? (X - 18) * 0.7 : 0); if (Y < top) return null; const g = (X + Y * 2 + 200) % 40; return Y < top + 1 ? SVART[4] : g < 4 ? SVART[3] : g === 6 ? SVART[2] : SVART[1]; });
    P.vl(20, -34, 12, GULD[1]);
    // strängarna och kroppen
    P.rect(-12, -25, 42, 4, GULD[1]); for (let k = -10; k < 28; k += 3) P.line(k, -22, k + 2, -25, GULD[3]);
    P.rect(-20, -21, 50, 11, SVART[2]); P.hl(-20, -21, 50, SVART[4]); P.vl(-20, -21, 11, SVART[3]); P.vl(29, -21, 11, SVART[0]); P.hl(-20, -11, 50, SVART[0]);
    for (let k = 0; k < 7; k++) P.px(-6 + k * 5, -16, SVART[3]);
    text(P, SMALL, 'PIXEL', 2, -18, GULD[2]);
    // klaviaturen åt vänster
    P.rect(-24, -19, 7, 10, SVART[1]); P.rect(-23, -19, 4, 9, LINNE[4]); for (let j = 0; j < 9; j += 2) P.hl(-21, -19 + j, 2, SVART[0]); P.hl(-24, -10, 7, SVART[0]);
    P.rect(-16, -30, 2, 9, LINNE[4]); P.vl(-15, -29, 7, LINNE[1]);
  }), x, y);
  if (spelar) for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; R(ctx, `rgba(110,30,52,${(1 - u).toFixed(2)})`, x - 14 + k * 12 + Math.sin(t * 3 + k * 2) * 3, y - 50 - u * 18, 2, 2); R(ctx, `rgba(110,30,52,${(1 - u).toFixed(2)})`, x - 12 + k * 12 + Math.sin(t * 3 + k * 2) * 3, y - 55 - u * 18, 1, 6); }
}
export function ritaPall(ctx, x, y) { put(ctx, bild('pianopall', 18, 16, 9, 13, (P) => { mark(P, -5, 5); P.rect(-5, -7, 2, 7, SVART[1]); P.rect(4, -7, 2, 7, SVART[1]); P.rect(-6, -10, 13, 3, VIN[2]); P.hl(-6, -10, 13, VIN[4]); P.hl(-6, -7, 13, GULD[1]); }), x, y); }
export function ritaBlommor(ctx, x, y) {
  // runda bordet mitt i lobbyn med en stor bukett
  put(ctx, bild('blombord', 52, 62, 26, 58, (P) => {
    mark(P, -14, 14);
    oval(P, 0, -2, 7, 3, (a) => (a < -2 ? GULD[3] : a > 3 ? GULD[0] : GULD[2])); P.rect(-2, -14, 5, 12, GULD[2]); P.vl(-2, -14, 12, GULD[4]); P.vl(2, -14, 12, GULD[0]);
    oval(P, 0, -14, 18, 5, () => MARM[0]); oval(P, 0, -16, 18, 5, (a, b, d) => (d > 0.88 ? (b < 0 ? MARM[4] : MARM[1]) : a + b * 2 < -8 ? MARM[4] : MARM[3]));
    P.rect(-5, -28, 11, 12, MARIN[2]); P.vl(-5, -28, 12, MARIN[4]); P.vl(5, -28, 12, MARIN[0]); P.hl(-6, -29, 13, GULD[3]); P.hl(-4, -23, 9, GULD[2]);
    for (let k = 0; k < 46; k++) { const a = hash(k, 1, 51) * Math.PI * 2, r = Math.sqrt(hash(k, 2, 51)), bx = Math.round(Math.cos(a) * r * 17), by = Math.round(-40 + Math.sin(a) * r * 12); P.rect(bx, by, 3, 2, BLAD[1 + ((hash(k, 3, 51) * 3) | 0)]); }
    for (let k = 0; k < 17; k++) { const a = k * 2.4, r = Math.sqrt((k + 0.5) / 17), bx = Math.round(Math.cos(a) * r * 15), by = Math.round(-41 + Math.sin(a) * r * 11), c = [0xe8506a, 0xfff4f0, 0xf6a8bc, 0xf0c050][k % 4]; P.rect(bx - 1, by - 1, 4, 4, c); P.hl(bx - 1, by - 1, 3, mix(c, 0xffffff, 0.45)); P.vl(bx + 2, by, 3, mul(c, 0.72)); P.px(bx, by + 1, mul(c, 0.62)); }
  }), x, y);
}
export function ritaPalm(ctx, x, y, t = 0) {
  put(ctx, bild(`hotellpalm|${Math.floor(t * 0.8) & 1}`, 48, 62, 24, 58, (P) => {
    const v = Math.floor(t * 0.8) & 1;
    mark(P, -8, 8);
    P.rect(-7, -13, 15, 12, MARM[2]); P.vl(-7, -13, 12, MARM[4]); P.vl(7, -13, 12, MARM[0]); P.hl(-8, -14, 17, GULD[3]); P.hl(-8, -13, 17, GULD[1]); P.hl(-6, -7, 13, GULD[2]); P.hl(-6, -1, 13, MARM[0]);
    P.rect(-1, -34, 3, 20, TEAK[1]); P.vl(-1, -34, 20, TEAK[3]); for (let j = -32; j < -14; j += 4) P.hl(-1, j, 3, TEAK[0]);
    for (const [dx, dy, i] of [[-19, -6, 0], [-16, -18, 1], [-7, -22, 2], [6, -22, 3], [16, -17, 4], [19, -5, 5], [-11, 4, 6], [11, 5, 7]]) {
      for (let k = 0; k <= 18; k++) { const u = k / 18, bx = dx * u, by = -34 + dy * Math.sin(u * 1.75) * 1.05 + u * u * 7 + (v && i & 1 && u > 0.6 ? 1 : 0), b = u < 0.85 ? 2 : 1; P.rect(bx, by, 2, b, BLAD[2]); P.px(bx, by - 1, BLAD[4]); if (k % 2 && u > 0.2) { P.px(bx - 1, by + b, BLAD[1]); P.px(bx + 1, by + b + 1, BLAD[1]); } }
    }
  }), x, y);
}
export function ritaKrona(ctx, x, t, natt) {
  // kristallkronan: tre ringar prismor som blänker
  put(ctx, bild('krona', 62, 44, 31, 0, (P) => {
    P.vl(0, 0, 10, GULD[2]); P.vl(1, 0, 10, GULD[0]);
    for (const [y, r] of [[10, 9], [17, 17], [25, 24]]) { for (let i = -r; i <= r; i++) { const b = Math.round(Math.sqrt(1 - (i / (r + 0.5)) ** 2) * 2); P.px(i, y + b, GULD[i < 0 ? 4 : 2]); P.px(i, y + b + 1, GULD[0]); if (i % 3 === 0) { P.vl(i, y + b + 2, 3, i < 0 ? 0xf4fcff : 0xb4d4e4); P.px(i, y + b + 5, 0xffffff); } } }
    for (const i of [-20, -12, -4, 5, 13, 21]) { P.vl(i, 19, 5, LINNE[4]); P.px(i, 18, 0xffe080); P.px(i, 17, 0xfff6c0); }
    P.rect(-2, 32, 5, 4, 0xd8f0f8); P.rect(-1, 36, 3, 2, 0xf4fcff); P.px(0, 38, 0xffffff);
  }), x, 0);
  for (let k = 0; k < 4; k++) if (hash(k, Math.floor(t * 3), 61) > 0.55) { const gx = x - 20 + hash(k, Math.floor(t * 3), 62) * 40, gy = 16 + hash(k, Math.floor(t * 3), 63) * 14; R(ctx, '#ffffff', gx - 1, gy, 3, 1); R(ctx, '#ffffff', gx, gy - 1, 1, 3); }
  if (natt) sken(ctx, x, 26, 58, 0xffd890, 0.2);
}
export function ritaEld(ctx, x, wy, t) {
  R(ctx, '#4a2814', x - 8, wy - 5, 16, 3); R(ctx, '#7a4424', x - 7, wy - 6, 13, 1); R(ctx, '#ff8a30', x - 6, wy - 4, 3, 1); R(ctx, '#ff8a30', x + 2, wy - 4, 4, 1);
  for (let k = 0; k < 7; k++) { const h = 5 + Math.round(Math.sin(t * 7 + k * 1.7) * 2 + Math.sin(t * 11 + k) * 1.4 + (3 - Math.abs(k - 3))); for (let j = 0; j < h; j++) R(ctx, j < h * 0.35 ? '#fff0a0' : j < h * 0.7 ? '#ffb030' : '#f0602a', x - 7 + k * 2, wy - 7 - j, 2, 1); }
  sken(ctx, x, wy - 10, 34, 0xff8a40, 0.2 + Math.sin(t * 9) * 0.03);
}
// ---------- frukosten ----------
export function matbit(ctx, id, x, y) {
  // en liten portion på en tallrik (12 × 8, mitten x, foten y): syns på buffén, på brickan och på bordet
  put(ctx, bild('mat|' + id, 16, 16, 8, 13, (P) => {
    if (id === 'juice') { P.rect(-2, -8, 5, 9, 0xffa030); P.vl(-2, -8, 9, 0xffd080); P.vl(2, -8, 9, 0xd87818); P.hl(-2, -9, 5, 0xffffff); P.px(1, -10, 0xe8506a); P.px(2, -11, 0xe8506a); return; }
    oval(P, 0, -1, 7, 2.6, (a, b, d) => (d > 0.82 ? (b < 0 ? LINNE[4] : LINNE[1]) : LINNE[3]));
    if (id === 'pannkakor') { for (let j = 0; j < 3; j++) { P.rect(-4, -3 - j * 2, 9, 2, j === 2 ? 0xe8b060 : 0xd89848); P.hl(-4, -3 - j * 2, 9, 0xf4cc84); P.px(4, -2 - j * 2, 0xa86a28); } P.rect(-1, -9, 3, 2, 0xffe890); P.px(2, -7, 0xb8602a); P.px(-3, -6, 0xb8602a); }
    else if (id === 'agg') { oval(P, 0, -3, 5, 2.4, (a, b) => (b < 0 ? 0xffe890 : (a + b) & 1 ? 0xf8cc48 : 0xffdc68)); P.px(-2, -4, 0x5aa048); P.px(2, -3, 0x5aa048); P.rect(3, -4, 3, 1, 0xc84a38); }
    else if (id === 'croissant') { for (const [a, b] of [[-5, -2], [-3, -4], [0, -5], [3, -4], [4, -2]]) { P.rect(a, b, 3, 3, 0xd8923c); P.hl(a, b, 3, 0xf4c070); P.px(a + 2, b + 2, 0x9a5c20); } }
    else if (id === 'frukt') { for (const [a, b, c] of [[-4, -3, 0xe84a5a], [-1, -4, 0x62ac50], [2, -3, 0xf8b030], [0, -2, 0x7a4ac0], [-2, -5, 0xf8b030], [3, -5, 0xe84a5a]]) { P.rect(a, b, 3, 2, c); P.px(a, b, mix(c, 0xffffff, 0.55)); } }
    else { P.rect(-5, -5, 11, 4, MARIN[3]); P.hl(-5, -5, 11, MARIN[4]); P.vl(5, -4, 3, MARIN[1]); P.rect(-4, -6, 9, 2, LINNE[4]); P.px(-2, -6, 0xc88a40); P.px(0, -5, 0x7a4ac0); P.px(3, -6, 0xe84a5a); }
  }), x, y);
}
export function ritaBuffe(ctx, oppen, t) {
  const B = LOBBY.BUFFE, w = B.x1 - B.x0;
  put(ctx, bild('buffe|' + !!oppen, w + 12, 62, 6, 56, (P) => {
    // bordet med veckad linneduk och vinröd löpare; stängt = silverkupor över faten
    mark(P, 0, w);
    P.rect(0, -20, w, 20, LINNE[2]); for (let x = 0; x < w; x++) { const f = x % 9; const c = f < 2 ? LINNE[4] : f < 5 ? LINNE[3] : f < 7 ? LINNE[2] : LINNE[1]; P.vl(x, -19, 18, c); } P.hl(0, -1, w, LINNE[0]);
    P.rect(-1, -28, w + 2, 9, LINNE[4]); P.hl(-1, -20, w + 2, LINNE[1]); P.rect(0, -25, w, 3, VIN[3]); P.hl(0, -25, w, VIN[4]); P.hl(0, -23, w, VIN[1]);
    for (let x = 4; x < w - 16; x += 18) { P.line(x, -18, x + 9, -14, VIN[3]); P.line(x + 9, -14, x + 18, -18, VIN[3]); P.px(x, -18, GULD[3]); }
    // fatställen
    for (let k = 0; k < 6; k++) { const x = 12 + k * 21; P.rect(x - 8, -29, 17, 3, STAL[2]); P.hl(x - 8, -29, 17, STAL[4]); P.hl(x - 8, -27, 17, STAL[0]);
      if (!oppen) { oval(P, x, -29, 8, 9, (a, b) => (b > 0 ? null : a + b < -7 ? STAL[4] : a > 3 ? STAL[1] : a > 0 ? STAL[2] : STAL[3])); P.rect(x - 1, -40, 3, 2, GULD[3]); } }
    // blomman och skylten i mitten
    P.rect(w - 6, -34, 4, 6, 0xd8ecf4); P.rect(w - 8, -39, 3, 3, 0xf0c050); P.rect(w - 4, -41, 3, 3, 0xe8506a); P.hl(w - 7, -35, 6, BLAD[2]);
  }), B.x0, B.y);
  if (!oppen) return;
  ['pannkakor', 'agg', 'croissant', 'frukt', 'yoghurt', 'juice'].forEach((id, k) => { const x = B.x0 + 12 + k * 21; if (id === 'juice') { matbit(ctx, id, x - 4, B.y - 29); matbit(ctx, id, x + 3, B.y - 29); } else { matbit(ctx, id, x, B.y - 28); }
    if (k < 2) { const u = (t * 0.6 + k * 0.4) % 1; R(ctx, `rgba(255,255,255,${(0.6 * (1 - u)).toFixed(2)})`, x + Math.sin(t * 2 + k) * 2, B.y - 38 - u * 9, 1, 3); } });
}
export function ritaMatbord(ctx, x, y) {
  put(ctx, bild('matbord', 40, 36, 20, 32, (P) => {
    mark(P, -11, 11);
    oval(P, 0, -1, 6, 2, (a) => (a < 0 ? VALNOT[3] : VALNOT[1])); P.rect(-1, -14, 3, 13, VALNOT[2]); P.vl(-1, -14, 13, VALNOT[4]);
    for (let a = -15; a <= 15; a++) { const b = Math.round(Math.sqrt(1 - (a / 15.5) ** 2) * 5), f = ((a + 40) % 6); P.vl(a, -17 + b, 7 - (Math.abs(a) > 12 ? 2 : 0), f < 2 ? LINNE[4] : f < 4 ? LINNE[3] : LINNE[1]); }
    oval(P, 0, -17, 15.5, 5, (a, b, d) => (d > 0.9 ? (b < 0 ? LINNE[4] : LINNE[1]) : LINNE[3]));
    P.rect(-1, -24, 3, 6, 0xd8ecf4); P.rect(-2, -28, 4, 4, 0xf6a8bc); P.px(-2, -28, 0xffe0e8); P.px(1, -25, 0xc87088); P.vl(1, -25, 2, BLAD[2]);
  }), x, y);
}
export function ritaStol(ctx, x, y, dir) {
  const v = dir === 'left';
  put(ctx, bild('matstol|' + v, 20, 32, 10, 29, (P) => { const r = (a, b, w, h, c) => P.rect(v ? -a - w + 1 : a, b, w, h, c); mark(P, -5, 5); r(-6, -26, 2, 26, VALNOT[3]); r(-5, -26, 1, 26, VALNOT[1]); r(-6, -27, 4, 2, GULD[3]); r(4, -9, 2, 9, VALNOT[2]); r(-6, -11, 12, 3, SALVIA[1]); r(-6, -11, 12, 1, SALVIA[3]); r(-6, -8, 12, 1, VALNOT[1]); r(-4, -24, 2, 11, SALVIA[1]); }), x, y);
}

// ================= TAKPOOLEN =================
export function paintPool(tid) {
  const key = 'pool|' + tid; if (BG.has(key)) return BG.get(key);
  const L = POOL, { W, H, WALL_Y: wy } = L, P = new Pix(W, H), natt = tid === 'natt';
  // panoramafönstret: staden i hela bredden, glastakets spröjs i vitlackat stål
  utsikt(P, 0, 0, W, wy - 8, tid, 1.25);
  for (let x = 56; x < W; x += 56) { P.rect(x, 0, 3, wy - 8, STAL[3]); P.vl(x, 0, wy - 8, STAL[4]); P.vl(x + 2, 0, wy - 8, STAL[1]); }
  P.rect(0, 0, W, 4, STAL[2]); P.hl(0, 0, W, STAL[4]); P.hl(0, 3, W, STAL[0]); P.rect(0, 22, W, 2, STAL[3]); P.hl(0, 23, W, STAL[1]);
  for (let x = 56; x < W; x += 56) { P.line(x + 14, 50, x + 28, 28, 0xffffff, natt ? 0.1 : 0.3); P.line(x + 17, 50, x + 31, 28, 0xffffff, natt ? 0.1 : 0.3); }
  // bröstningen: turkost kakel med guldlist
  P.rect(0, wy - 9, W, 9, GRON[3]); for (let x = 0; x < W; x += 6) for (let r = 0; r < 2; r++) { P.rect(x, wy - 7 + r * 3, 5, 2, hash(x, r, 71) > 0.6 ? GRON[4] : GRON[3]); P.px(x, wy - 7 + r * 3, 0x9ad4c4); }
  P.hl(0, wy - 9, W, GULD[3]); P.hl(0, wy - 8, W, GULD[1]); P.hl(0, wy - 1, W, GRON[0]);
  // golvet: ljusa kakelplattor med mörkare fog, teaktrall vid solstolarna
  for (let y = wy; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (x / 16) | 0, r = ((y - wy) / 8) | 0, ix = x % 16, iy = (y - wy) % 8, v = hash(k, r, 72);
    let t = v > 0.8 ? 3 : v < 0.16 ? 1 : 2; if (ix === 0 || iy === 0) t = 1; else if (ix === 1 || iy === 1) t = Math.min(4, t + 1); if (ix === 0 && iy === 0) t = 0;
    P.px(x, y, KAKEL[t]);
  }
  for (let y = wy; y < 100; y++) for (let x = 168; x < 346; x++) { const iy = (y - wy) % 5, v = hash((x + ((y - wy) / 5 | 0) * 13) / 30, (y - wy) / 5, 73); P.px(x, y, TEAK[iy === 4 ? 0 : iy === 0 ? 4 : v > 0.55 ? 3 : 2]); }
  P.vl(167, wy, 100 - wy, TEAK[0]); P.vl(346, wy, 100 - wy, TEAK[0]); P.hl(167, 100, 180, TEAK[0]);
  P.rect(168, 101, 180, 1, SKUGGA, 0.25);
  vaggskugga(P, 0, W, wy);
  // bassängen: sarg i vit sten, mosaikkant, vatten med trappa åt vänster
  const B = L.BAD;
  P.rect(B.x0 - 7, B.y0 - 7, B.x1 - B.x0 + 14, B.y1 - B.y0 + 15, MARM[3]); P.hl(B.x0 - 7, B.y0 - 7, B.x1 - B.x0 + 14, MARM[4]); P.vl(B.x0 - 7, B.y0 - 7, B.y1 - B.y0 + 15, MARM[4]); P.hl(B.x0 - 7, B.y1 + 7, B.x1 - B.x0 + 14, MARM[0]); P.vl(B.x1 + 6, B.y0 - 6, B.y1 - B.y0 + 14, MARM[1]);
  P.rect(B.x0 - 5, B.y1 + 8, B.x1 - B.x0 + 13, 2, SKUGGA, 0.25);
  for (let x = B.x0 - 2; x < B.x1 + 2; x += 14) { P.vl(x, B.y0 - 7, 4, MARM[1]); P.vl(x, B.y1 + 3, 5, MARM[1]); }
  P.rect(B.x0 - 3, B.y0 - 3, B.x1 - B.x0 + 6, B.y1 - B.y0 + 6, KANT_MORK);
  fyll(P, B.x0, B.y0 - 2, B.x1, B.y0 + 4, (x, y) => ((x >> 1) + (y >> 1)) & 1 ? 0x2b7cc0 : ((x >> 2) % 3 === 0 ? 0xf0d070 : 0x72b8e6));
  malaVatten(P, B.x0, B.y0 + 5, B.x1, B.y1, { seed: 2300, djup: (x) => Math.max(0.12, Math.min(0.9, (x - B.x0) / (B.x1 - B.x0))), steg: (x, y) => (y < B.y0 + 9 ? -1 : 0) + (Math.abs(((x - B.x0) % 60) - 30) < 1 ? -1 : 0) });
  for (let k = 0; k < 3; k++) { P.hl(B.x0, B.y1 - 24 + k * 6, 30 - k * 4, 0xaedaf4); P.hl(B.x0, B.y1 - 23 + k * 6, 30 - k * 4, 0x4598d4); }
  if (tid !== 'dag') for (const x of [B.x0 + 60, B.x0 + 150, B.x0 + 240]) P.ell(x, B.y0 + 14, 26, 12, 0xe8fcff, 0.4, 3);     // lamporna under vattnet
  // bubbelpoolen: rund sarg i trä och sten
  const J = L.BUBBEL;
  oval(P, J.x + 2, J.y + 5, J.rx + 6, J.ry + 6, () => null);
  for (let j = -J.ry - 5; j <= J.ry + 9; j++) for (let i = -J.rx - 6; i <= J.rx + 8; i++) if (Math.hypot((i - 2) / (J.rx + 6), (j - 4) / (J.ry + 5)) <= 1) P.darken(J.x + i, J.y + j, 1, 1, 0.76);
  oval(P, J.x, J.y + 3, J.rx + 6, J.ry + 5, (a) => (((a + 60) % 5) === 0 ? TEAK[0] : a < -8 ? TEAK[3] : a > 14 ? TEAK[1] : TEAK[2]));
  oval(P, J.x, J.y, J.rx + 6, J.ry + 5, (a, b, d) => (d > 0.95 ? (a + b < 0 ? MARM[4] : MARM[1]) : MARM[3]));
  oval(P, J.x, J.y, J.rx, J.ry, () => KANT_MORK);
  { const Q = new Pix(W, H); malaVatten(Q, J.x - J.rx, J.y - J.ry, J.x + J.rx, J.y + J.ry, { seed: 2500, djup: () => 0.1 }); oval(P, J.x, J.y + 1, J.rx - 1, J.ry - 1.5, (a, b) => Q.get(J.x + a, J.y + 1 + b)); }
  hissram(P, L.HISS, wy, null);
  P.rect(L.HISS.x0 - 9, 0, 1, wy, STAL[1]);
  { const s = $t('TAKPOOLEN'), tw = textW(BIG, s), x = 452; P.rect(x - 5, 28, tw + 10, 15, VIN[1]); P.box(x - 5, 28, tw + 10, 15, GULD[3]); P.hl(x - 5, 42, tw + 10, GULD[1]); text(P, BIG, s, x, 32, 0xffe9b0); }
  // våta fotspår mellan stegen och bubbelpoolen
  for (let k = 0; k < 9; k++) P.rect(156 + k * 32, 192 + (k & 1) * 4, 3, 2, KAKEL[0], 0.6);
  P.box(0, 0, W, H, 0x0e1418);
  const c = P.flush(); BG.set(key, c); return c;
}
export function ritaPoolLiv(ctx, t) { const B = POOL.BAD; krusningar(ctx, B.x0 + 1, B.y0 + 6, B.x1 - 1, B.y1 - 1, t, { seed: 2310, tat: 620 }); }
export function ritaBubblor(ctx, t) {
  const J = POOL.BUBBEL;
  for (let k = 0; k < 26; k++) { const u = (t * (0.7 + hash(k, 1, 81)) + hash(k, 2, 81)) % 1, a = hash(k, Math.floor(t * (0.7 + hash(k, 1, 81)) + hash(k, 2, 81)), 82) * 6.283, r = Math.sqrt(hash(k, 3, 81)) * 0.84, s = u < 0.5 ? 1 : 2; R(ctx, u < 0.8 ? '#e8f6fc' : '#ffffff', J.x + Math.cos(a) * J.rx * r, J.y + 1 + Math.sin(a) * J.ry * r - u * 2, s, s === 2 ? 1 : 1); }
  for (let k = 0; k < 4; k++) { const u = (t * 0.25 + k / 4) % 1; R(ctx, `rgba(255,255,255,${(0.3 * (1 - u)).toFixed(2)})`, J.x - 18 + k * 12 + Math.sin(t + k) * 3, J.y - 12 - u * 22, 3, 2); }
}
export function ritaSolstol(ctx, x, y, c = 0x2b7cc0) {
  put(ctx, bild('solstol|' + c, 46, 30, 18, 26, (P) => {
    mark(P, -14, 24);
    for (const lx of [-13, 4, 21]) P.rect(lx, -6, 2, 6, TEAK[1]);
    for (let k = 0; k < 13; k++) { P.rect(-14 + k * 0.5, -19 + k, 4, 1, TEAK[2]); }
    P.rect(-12, -8, 36, 3, TEAK[3]); P.hl(-12, -8, 36, TEAK[4]); P.hl(-12, -6, 36, TEAK[0]);
    for (let k = 0; k < 12; k++) { P.rect(-13 + Math.round(k * 0.4), -21 + k, 7, 1, k % 4 < 2 ? c : LINNE[4]); }
    for (let i = 0; i < 28; i++) P.vl(-6 + i, -11, 3, ((i >> 2) & 1) ? LINNE[4] : c); P.hl(-6, -11, 28, mix(c, 0xffffff, 0.6)); P.hl(-6, -9, 28, mul(c, 0.7));
    P.rect(-13, -22, 7, 3, LINNE[4]); P.hl(-13, -20, 7, LINNE[1]);
  }), x, y);
}
export function ritaTrampolin(ctx, x, y, bojd = 0) {
  put(ctx, bild('svikt|' + bojd, 58, 40, 36, 32, (P) => {
    mark(P, -8, 14);
    P.rect(-2, -12, 3, 12, STAL[2]); P.vl(-2, -12, 12, STAL[4]); P.rect(10, -26, 2, 26, STAL[2]); P.vl(10, -26, 26, STAL[4]); P.rect(3, -26, 2, 26, STAL[2]); P.vl(3, -26, 26, STAL[4]); for (let j = -22; j < 0; j += 5) P.hl(4, j, 7, STAL[3]); P.hl(3, -27, 9, STAL[4]);
    for (let i = -32; i < 13; i++) { const d = i < -4 ? Math.round(bojd * ((-4 - i) / 28) ** 2 * 5) : 0; P.rect(i, -15 + d, 1, 1, 0xfff6e0); P.rect(i, -14 + d, 1, 2, i % 6 === 0 ? 0xc89a3a : 0xf0c050); P.px(i, -12 + d, 0x9a6c28); }
  }), x, y);
}
export function ritaHandduksstall(ctx, x, y) {
  put(ctx, bild('handdukar', 34, 48, 17, 44, (P) => {
    mark(P, -13, 13); lada(P, -14, -40, 28, 40, TEAK, 2);
    for (let r = 0; r < 3; r++) { const yy = -37 + r * 12; P.rect(-12, yy, 24, 10, TEAK[0]); for (let k = 0; k < 3; k++) { const c = [[0xffffff, 0x72b8e6, 0xf6a8bc], [0xf0c050, 0xffffff, 0x72b8e6], [0xf6a8bc, 0xffffff, 0xf0c050]][r][k]; for (let j = 0; j < 2; j++) { P.rect(-11 + k * 8, yy + 2 + j * 4, 7, 4, c); P.hl(-11 + k * 8, yy + 2 + j * 4, 7, mix(c, 0xffffff, 0.5)); P.hl(-11 + k * 8, yy + 5 + j * 4, 7, mul(c, 0.72)); } } }
  }), x, y);
}
export function ritaStege(ctx, x, y) {
  // stegen i kromat stål över kanten: två bågar och trappstegen ner i vattnet
  put(ctx, bild('poolstege', 24, 34, 12, 26, (P) => {
    for (const s of [-7, 5]) { P.vl(s, -20, 24, STAL[4]); P.vl(s + 1, -20, 24, STAL[2]); P.hl(s, -21, 2, STAL[3]); P.vl(s + 2, 3, 2, SKUGGA, 0.3); }
    for (const j of [-10, -6]) { P.hl(-5, j, 10, STAL[3]); P.hl(-5, j + 1, 10, STAL[1]); }
  }), x, y);
}
export function ritaAnka(ctx, x, y, t, k) {
  const b = Math.round(Math.sin(t * 2.4 + k * 1.9));
  R(ctx, '#164c8a', x - 5, y + 1, 11, 1); R(ctx, '#aedaf4', x - 6 + b, y, 4, 1); R(ctx, '#aedaf4', x + 3 - b, y, 4, 1);
  put(ctx, bild('anka', 16, 14, 8, 12, (P) => {
    oval(P, 0, -3, 5.5, 3, (a, c) => (a + c * 2 < -4 ? 0xfff0a0 : c > 1 ? 0xd89a18 : 0xffd23f)); P.rect(-5, -11, 6, 6, 0xffd23f); P.hl(-4, -12, 4, 0xfff0a0); P.vl(-5, -10, 4, 0xfff0a0); P.vl(0, -10, 5, 0xe8b428);
    P.px(-3, -9, 0x2a1c1e); P.rect(-7, -8, 3, 2, 0xf07e24); P.hl(-7, -7, 3, 0xc05a14); P.px(5, -6, 0xffd23f); P.px(5, -7, 0xfff0a0); P.rect(1, -4, 3, 1, 0xe8b428);
  }), x, y + b);
}
export function ritaPlask(ctx, x, y, u, stor = 1) {
  const n = Math.round(10 + stor * 14);
  for (let k = 0; k < n; k++) { const a = Math.PI * (0.08 + 0.84 * hash(k, 1, 91)), v = (12 + hash(k, 2, 91) * 26) * (0.5 + stor * 0.75), px = x + Math.cos(a) * v * u, py = y - Math.sin(a) * v * u * 1.7 + 44 * u * u * (0.5 + stor * 0.6); if (py < y + 3) R(ctx, k % 3 ? '#aedaf4' : '#ffffff', px, py, k % 4 ? 1 : 2, 2); }
  for (const r of [u * 22 * (0.6 + stor * 0.6), u * 12]) for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; R(ctx, '#e8f6fc', x + Math.cos(a) * r, y + 1 + Math.sin(a) * r * 0.36, 2, 1); }
}

// ================= RUMMET =================
const TEMA = {
  rum: { vagg: [0x5a7488, 0x7c98ac, 0x9ab4c4, 0xb4cad6, 0xd4e4ea], panel: LINNE, golv: TEAK, tyg: MARIN, matta: MARIN },
  svit: { vagg: [0x4a1c34, 0x68304c, 0x844262, 0x9c587a, 0xc084a0], panel: GRADD, golv: VALNOT, tyg: VIN, matta: VIN },
};
export function paintRummet(tid, typ) {
  const key = `rum|${tid}|${typ}`; if (BG.has(key)) return BG.get(key);
  const L = RUMMET, T = TEMA[typ] || TEMA.rum, { W, H, WALL_Y: wy } = L, P = new Pix(W, H), svit = typ === 'svit';
  vagg(P, 0, W, wy, T.vagg, T.panel === LINNE ? [0x8a8a90, 0xb4b2b4, 0xd4d0cc, 0xe8e4de, 0xfbf8f2] : GRADD, 48); taklist(P, 0, W);
  // ett litet mönster på tapeten: liljor (svit) eller små rutor (rum)
  for (let y = 18; y < wy - 28; y += 8) for (let x = 10 + ((y >> 3) & 1) * 6; x < W - 6; x += 12) { P.px(x, y, T.vagg[4]); P.px(x, y + 1, svit ? GULD[2] : T.vagg[4]); if (svit) { P.px(x - 1, y + 1, GULD[1]); P.px(x + 1, y + 1, GULD[1]); } }
  parkett(P, 0, W, wy, H, T.golv);
  // dörren till korridoren med rumsnumret
  { const D = L.DOOR, w = D.x1 - D.x0; P.rect(D.x0 - 4, 18, w + 8, wy - 18, GRADD[3]); P.vl(D.x0 - 4, 18, wy - 18, GRADD[4]); P.vl(D.x1 + 3, 18, wy - 18, GRADD[1]); P.hl(D.x0 - 4, 18, w + 8, GRADD[4]);
    lada(P, D.x0, 22, w, wy - 22, VALNOT, 2); for (const [y, h] of [[26, 20], [50, 24]]) { P.box(D.x0 + 5, y, w - 10, h, VALNOT[1]); P.hl(D.x0 + 6, y + h - 1, w - 11, VALNOT[4]); P.rect(D.x0 + 7, y + 2, w - 14, h - 4, VALNOT[3]); } P.rect(D.x1 - 6, 47, 3, 2, GULD[4]); P.px(D.x1 - 6, 49, GULD[1]);
    P.rect(D.x0 + 11, 30, 8, 10, 0xc83a50); P.px(D.x0 + 14, 29, GULD[3]); P.hl(D.x0 + 12, 33, 6, LINNE[4]); P.hl(D.x0 + 12, 36, 4, LINNE[4]); }
  // fönstret: hela staden, tunga gardiner i två veck och en guldstång
  const F = L.FONSTER;
  P.rect(F.x0 - 5, F.y0 - 3, F.x1 - F.x0 + 10, F.y1 - F.y0 + 7, GRADD[3]); P.hl(F.x0 - 5, F.y0 - 3, F.x1 - F.x0 + 10, GRADD[4]); P.vl(F.x1 + 4, F.y0 - 2, F.y1 - F.y0 + 6, GRADD[1]); P.hl(F.x0 - 7, F.y1 + 4, F.x1 - F.x0 + 14, GRADD[4]); P.hl(F.x0 - 7, F.y1 + 5, F.x1 - F.x0 + 14, GRADD[0]);
  utsikt(P, F.x0, F.y0, F.x1, F.y1, tid, 1);
  for (const x of [F.x0 + 33, F.x0 + 66]) { P.vl(x, F.y0, F.y1 - F.y0, GRADD[4]); P.vl(x + 1, F.y0, F.y1 - F.y0, GRADD[1]); }
  P.line(F.x0 + 40, F.y1 - 8, F.x0 + 56, F.y0 + 6, 0xffffff, 0.22); P.line(F.x0 + 43, F.y1 - 8, F.x0 + 59, F.y0 + 6, 0xffffff, 0.22);
  P.hl(F.x0 - 14, 10, F.x1 - F.x0 + 28, GULD[3]); P.hl(F.x0 - 14, 11, F.x1 - F.x0 + 28, GULD[1]); for (const x of [F.x0 - 16, F.x1 + 14]) P.rect(x, 9, 3, 4, GULD[3]);
  for (const s of [0, 1]) for (let y = 12; y < wy - 2; y++) { const smal = y > 46 && y < 54, b = smal ? 11 : 17; for (let i = 0; i < b; i++) { const x = s ? F.x1 + 12 - i : F.x0 - 12 + i; P.px(x, y, smal && y > 48 && y < 52 ? GULD[y === 49 ? 3 : 1] : T.tyg[[1, 2, 3, 4, 3, 2, 1, 2, 3, 3, 2, 1, 2, 3, 4, 2, 1][i]]); } }
  if (tid === 'dag') for (let j = 0; j < 60; j++) for (const k of [0, 1, 2]) P.rect(F.x0 + 2 + k * 34 + (j >> 1), wy + 6 + j, 28, 1, 0xfff2d0, j < 36 ? 0.14 : 0.07);
  // mattan under sängen och vid fåtöljerna
  matta(P, 88, 122, 206, 172, T.matta); matta(P, 220, 114, 316, 140, svit ? GRON : VIN);
  // badrumsdörren med frostat glas
  { const D = L.BADRUM, w = D.x1 - D.x0; P.rect(D.x0 - 4, 18, w + 8, wy - 18, GRADD[3]); P.vl(D.x0 - 4, 18, wy - 18, GRADD[4]); P.vl(D.x1 + 3, 18, wy - 18, GRADD[1]); P.hl(D.x0 - 4, 18, w + 8, GRADD[4]); lada(P, D.x0, 22, w, wy - 22, GRADD, 3); P.rect(D.x0 + 5, 27, w - 10, 26, 0xb8dce8); P.box(D.x0 + 5, 27, w - 10, 26, GRADD[1]); for (let k = 0; k < 9; k++) P.vl(D.x0 + 7 + k * 2, 28, 24, k & 1 ? 0xd4ecf4 : 0xa4ccdc); P.rect(D.x0 + 4, 57, 3, 2, GULD[4]);
    const s = $t('BAD'), tw = textW(SMALL, s); P.rect(D.x0 + (w >> 1) - (tw >> 1) - 2, 62, tw + 4, 8, MARIN[2]); text(P, SMALL, s, D.x0 + (w >> 1) - (tw >> 1), 64, 0xffffff); }
  // tavlan över sängen
  { const x = 124, y = 14; P.rect(x, y, 40, 22, GULD[2]); P.hl(x, y, 40, GULD[4]); P.vl(x, y, 22, GULD[3]); P.hl(x, y + 21, 40, GULD[0]); P.vl(x + 39, y + 1, 21, GULD[0]); if (svit) { P.rect(x + 3, y + 3, 34, 16, 0xf4e4c0); for (const [a, b, c] of [[8, 9, 0xe8506a], [16, 6, 0xf0a030], [24, 10, 0xe8506a], [30, 7, 0xf6a8bc]]) { P.rect(x + a, y + b, 5, 5, c); P.px(x + a + 1, y + b + 1, mix(c, 0xffffff, 0.6)); P.vl(x + a + 2, y + b + 5, 17 - b, BLAD[1]); } } else { P.rect(x + 3, y + 3, 34, 16, 0xf0a870); P.rect(x + 3, y + 12, 34, 7, 0x3a6a94); oval(P, x + 20, y + 11, 5, 5, (a, b) => (b > 0 ? null : 0xfff0a0)); for (let k = 0; k < 5; k++) P.hl(x + 6 + k * 6, y + 14 + (k & 1) * 2, 4, 0x8ab8d8); } }
  if (svit) { for (let j = -16; j <= 16; j++) { const b = Math.round(Math.sqrt(1 - (j / 16.5) ** 2) * 46); P.darken(L.KAR.x + 1 - b, L.KAR.y + 3 + j, b * 2, 1, 0.7); } oval(P, L.KAR.x, L.KAR.y + 1, 46, 16, (a, b, d) => (d > 0.93 ? GULD[2] : d > 0.86 ? LINNE[1] : ((a >> 2) + (b >> 1)) & 1 ? LINNE[3] : LINNE[2])); }
  P.box(0, 0, W, H, 0x120a10);
  const c = P.flush(); BG.set(key, c); return c;
}
export function ritaSang(ctx, x, y, typ, lage, look, drawPerson, t) {
  // dubbelsängen (foten i y, 78 bred): stoppad gavel, två kuddar per sida, täcke med bård. lage: null | 'sover'
  const T = TEMA[typ] || TEMA.rum, C = T.tyg, svit = typ === 'svit';
  put(ctx, bild(`hotellsang|${typ}`, 100, 112, 50, 104, (P) => {
    mark(P, -39, 40);
    const gt = svit ? -88 : -80;
    P.rect(-42, gt, 84, 40, VALNOT[1]); P.hl(-42, gt, 84, GULD[3]); P.vl(-42, gt, 40, GULD[2]); P.vl(41, gt + 1, 39, GULD[0]);
    fyll(P, -40, gt + 2, 39, gt + 36, (X, Y) => { const u = (X + 40) % 13, v = (Y - gt - 2) % 11; return (u === 0 && v === 0) ? GULD[3] : u === 0 || v === 0 ? C[1] : u < 4 && v < 4 ? C[4] : u > 9 || v > 8 ? C[2] : C[3]; });
    P.rect(-38, -52, 76, 50, LINNE[2]); P.vl(-38, -52, 50, LINNE[4]); P.vl(37, -52, 50, LINNE[0]);
    for (const kx of [-34, 4]) { P.rect(kx, -56, 30, 13, LINNE[3]); P.hl(kx + 1, -57, 28, LINNE[4]); P.vl(kx, -55, 11, LINNE[4]); P.hl(kx, -43, 30, LINNE[0]); P.vl(kx + 29, -55, 12, LINNE[1]); P.rect(kx + 7, -52, 16, 8, C[3]); P.hl(kx + 7, -52, 16, C[4]); P.hl(kx + 7, -45, 16, C[1]); P.px(kx + 15, -48, GULD[3]); }
    P.rect(-39, -36, 78, 5, LINNE[4]); P.hl(-39, -32, 78, LINNE[1]);
    fyll(P, -40, -31, 39, -3, (X, Y) => (X === -40 ? C[4] : X === 39 ? C[0] : Y > -11 && Y < -6 ? (Y === -10 ? GULD[3] : Y === -7 ? GULD[1] : C[1]) : ((X + Y + 100) % 16 === 0 || (X - Y + 100) % 16 === 0) ? C[1] : C[2]));
    P.hl(-40, -31, 80, C[4]); P.hl(-40, -3, 80, C[0]); P.rect(-40, -2, 80, 2, VALNOT[1]); P.rect(-39, 0, 4, 2, GULD[1]); P.rect(35, 0, 4, 2, GULD[1]);
  }), x, y);
  if (lage === 'sover' && look) {
    // figuren under täcket: huvudet på den vänstra kudden, täcket andas
    ctx.save(); ctx.beginPath(); ctx.rect(x - 34, y - 64, 30, 28); ctx.clip(); drawPerson(ctx, x - 19, y - 24, look, 'down', 4); ctx.restore();
    const b = Math.sin(t * 1.6) > 0 ? 1 : 0; R(ctx, '#f4f1ea', x - 35, y - 38 - b, 32, 4 + b); R(ctx, '#ffffff', x - 35, y - 38 - b, 32, 1); R(ctx, `#${C[3].toString(16).padStart(6, '0')}`, x - 32, y - 33 - b, 27, 20); R(ctx, `#${C[4].toString(16).padStart(6, '0')}`, x - 32, y - 33 - b, 27, 1); R(ctx, `#${C[1].toString(16).padStart(6, '0')}`, x - 5, y - 32 - b, 1, 19);
  }
}
export function ritaChokladbit(ctx, x, y) { R(ctx, '#4a2814', x + 14, y - 59, 7, 5); R(ctx, '#f0d070', x + 14, y - 59, 7, 1); R(ctx, '#c89a3a', x + 17, y - 59, 1, 5); R(ctx, '#ffffff', x + 14, y - 60, 1, 1); }
export function ritaNattbord(ctx, x, y, tand, typ) {
  put(ctx, bild(`nattbord|${tand}|${typ}`, 26, 52, 13, 48, (P) => {
    mark(P, -9, 9); lada(P, -9, -20, 19, 20, VALNOT, 2); P.rect(-10, -22, 21, 3, VALNOT[3]); P.hl(-10, -22, 21, VALNOT[4]); P.box(-6, -16, 13, 6, VALNOT[1]); P.rect(0, -14, 2, 2, GULD[3]); P.box(-6, -8, 13, 6, VALNOT[1]); P.rect(0, -6, 2, 2, GULD[3]);
    P.rect(-2, -24, 5, 2, GULD[1]); P.vl(0, -31, 7, GULD[3]); P.vl(1, -31, 7, GULD[1]);
    for (let j = 0; j < 10; j++) { const b = 4 + (j >> 1); P.hl(-b, -41 + j, b * 2 + 1, tand ? (j < 3 ? 0xfff6d0 : 0xffe09a) : (j < 3 ? LINNE[4] : LINNE[2])); P.px(b, -41 + j, tand ? 0xe8b858 : LINNE[1]); } P.hl(-8, -32, 17, GULD[2]);
  }), x, y);
  if (tand) sken(ctx, x, y - 34, 28, 0xffc870, 0.24);
}
export function ritaGarderob(ctx, x, y) {
  put(ctx, bild('hotellgarderob', 42, 76, 20, 72, (P) => {
    mark(P, -16, 16); lada(P, -17, -68, 34, 68, VALNOT, 2); P.rect(-18, -70, 36, 3, VALNOT[3]); P.hl(-18, -70, 36, GULD[3]);
    // vänster dörr stängd, höger öppen med badrockar och kassaskåpet
    P.box(-14, -64, 14, 56, VALNOT[1]); P.rect(-12, -62, 10, 52, VALNOT[3]); P.vl(-12, -62, 52, VALNOT[4]); P.rect(-3, -38, 2, 5, GULD[3]);
    P.rect(2, -64, 12, 56, VALNOT[0]); P.hl(2, -61, 12, STAL[3]); for (const [i, c] of [[3, LINNE], [8, [0x9a5a70, 0xc07a90, 0xe4a0b4, 0xf4c0d0, 0xffe0e8]]]) { P.rect(i, -59, 5, 30, c[3]); P.vl(i, -59, 30, c[4]); P.vl(i + 4, -59, 30, c[1]); P.hl(i, -46, 5, c[0]); }
    P.rect(3, -24, 10, 9, STAL[2]); P.hl(3, -24, 10, STAL[4]); P.rect(6, -21, 3, 3, SVART[1]); P.px(10, -20, 0x62e080); P.rect(3, -12, 4, 3, LINNE[4]); P.rect(8, -12, 4, 3, LINNE[4]); P.hl(3, -9, 9, 0x140a08);
  }), x, y);
}
export function ritaRumsbord(ctx, x, y) {
  put(ctx, bild('rumsbord', 30, 30, 15, 26, (P) => { mark(P, -8, 8); oval(P, 0, -1, 5, 2, () => GULD[1]); P.vl(0, -12, 11, GULD[3]); P.vl(1, -12, 11, GULD[1]); oval(P, 0, -12, 12, 4, () => VALNOT[0]); oval(P, 0, -13, 12, 4, (a, b, d) => (d > 0.86 ? (b < 0 ? VALNOT[4] : VALNOT[1]) : VALNOT[3])); P.rect(-7, -17, 9, 3, STAL[3]); P.hl(-7, -17, 9, STAL[4]); for (const [i, c] of [0xe84a5a, 0x92d070, 0xf8b030].entries()) { P.rect(-6 + i * 3, -20 + (i & 1), 3, 3, c); P.px(-6 + i * 3, -20 + (i & 1), mix(c, 0xffffff, 0.6)); } P.rect(4, -15, 6, 2, LINNE[4]); P.hl(4, -14, 6, LINNE[1]); }), x, y);
}
export function ritaSkrivbord(ctx, x, y, ring) {
  // skrivbordet med spegel, lampa och telefonen till rumsservicen
  put(ctx, bild('hotellskriv', 62, 82, 31, 78, (P) => {
    mark(P, -25, 25);
    oval(P, 0, -56, 15, 19, (a, b, d) => (d > 0.9 ? (a + b < 0 ? GULD[4] : GULD[1]) : d > 0.82 ? GULD[0] : ((a * 2 + b + 80) % 30) < 5 ? 0xe4f2f8 : a + b < 0 ? 0xb4d0de : 0x94b4c6));
    P.rect(-26, -30, 53, 4, VALNOT[3]); P.hl(-26, -30, 53, VALNOT[4]); P.hl(-26, -27, 53, VALNOT[0]); P.rect(-25, -26, 51, 8, VALNOT[2]); for (const k of [-22, -5, 12]) { P.box(k, -25, 13, 6, VALNOT[1]); P.rect(k + 6, -23, 2, 2, GULD[3]); }
    for (const k of [-24, 22]) { P.rect(k, -18, 3, 18, VALNOT[2]); P.vl(k, -18, 18, VALNOT[4]); }
    // telefonen: röd med lur
    P.rect(8, -36, 13, 6, 0xb02a3a); P.hl(8, -36, 13, 0xe05a68); P.hl(8, -31, 13, 0x6a1420); oval(P, 14, -34, 3, 2, () => LINNE[3]); P.rect(6, -40, 17, 3, 0xc83a4a); P.hl(6, -40, 17, 0xf07a86); P.rect(6, -38, 3, 3, 0xb02a3a); P.rect(20, -38, 3, 3, 0x8a1c2a);
    P.rect(-20, -31, 12, 2, LINNE[4]); P.hl(-20, -30, 12, LINNE[1]); P.line(-12, -31, -7, -35, MARIN[3]);
  }), x, y);
  if (ring) for (let k = 0; k < 2; k++) { const d = 3 + k * 3; R(ctx, '#ffe9b0', x + 5 - d, y - 42 - d, 1, 3); R(ctx, '#ffe9b0', x + 23 + d, y - 42 - d, 1, 3); }
}
export function ritaTv(ctx, x, y, kanal, t) {
  put(ctx, bild('hotelltv', 60, 72, 30, 68, (P) => {
    mark(P, -24, 24); lada(P, -25, -26, 50, 26, VALNOT, 2); P.rect(-26, -28, 52, 3, VALNOT[3]); P.hl(-26, -28, 52, VALNOT[4]);
    P.box(-22, -22, 20, 19, VALNOT[1]); P.rect(-5, -14, 2, 3, GULD[3]);
    // minibaren med glasdörr
    P.rect(1, -23, 21, 20, STAL[1]); P.hl(1, -23, 21, STAL[3]); P.rect(3, -21, 17, 16, 0x1c4058); for (let r = 0; r < 2; r++) { for (let k = 0; k < 5; k++) { const c = [0xffa030, 0xe84a5a, 0x62ac50, 0x5ab0e0, 0xf0d070][(k + r * 2) % 5]; P.rect(4 + k * 3, -19 + r * 8, 2, 5, c); P.px(4 + k * 3, -19 + r * 8, 0xffffff); } P.hl(3, -14 + r * 8, 17, STAL[3]); } P.vl(20, -16, 7, STAL[4]);
    P.rect(-22, -60, 44, 28, SVART[1]); P.hl(-22, -60, 44, SVART[4]); P.vl(-22, -60, 28, SVART[3]); P.hl(-22, -33, 44, SVART[0]); P.rect(-20, -58, 40, 24, 0x141a24); P.line(-14, -38, -2, -56, 0x26303e); P.rect(-5, -32, 11, 2, SVART[2]); P.rect(-9, -30, 19, 2, SVART[1]); P.px(18, -33, 0xc83a50);
  }), x, y);
  if (kanal < 0) return;
  const X = x - 20, Y = y - 58;
  if (kanal === 0) { R(ctx, '#3f8a3e', X, Y, 40, 24); R(ctx, '#62ac50', X, Y + 6, 40, 5); R(ctx, '#62ac50', X, Y + 17, 40, 5); R(ctx, '#e8f4e0', X + 20, Y, 1, 24); for (let k = 0; k < 5; k++) { const px = X + 5 + ((k * 9 + Math.sin(t * 1.3 + k * 2) * 6 + 40) % 32), py = Y + 5 + ((k * 7) % 15); R(ctx, k & 1 ? '#e84a5a' : '#f4f1ea', px, py, 2, 3); } R(ctx, '#ffffff', X + 20 + Math.sin(t * 1.7) * 15, Y + 12 + Math.sin(t * 2.9) * 7, 1, 1); }
  else if (kanal === 1) { R(ctx, '#7ac4f0', X, Y, 40, 24); R(ctx, '#62ac50', X, Y + 17, 40, 7); const kx = X + ((t * 9) % 48) - 6; ctx.save(); ctx.beginPath(); ctx.rect(X, Y, 40, 24); ctx.clip(); R(ctx, '#f07e24', kx, Y + 12, 7, 4); R(ctx, '#f07e24', kx + 5, Y + 9, 4, 4); R(ctx, '#f07e24', kx + 5, Y + 8, 1, 1); R(ctx, '#f07e24', kx + 8, Y + 8, 1, 1); R(ctx, '#f07e24', kx - 2, Y + 9, 2, 1); const f = Math.floor(t * 8) & 1; R(ctx, '#c05a14', kx + 1 + f, Y + 16, 1, 2); R(ctx, '#c05a14', kx + 5 - f, Y + 16, 1, 2); R(ctx, '#ffffff', X + 28, Y + 3, 8, 2); ctx.restore(); }
  else { R(ctx, '#22305a', X, Y, 40, 24); R(ctx, '#7a94c4', X + 2, Y + 3, 14, 13); R(ctx, '#e0a97f', X + 27, Y + 6, 5, 5); R(ctx, '#3b2619', X + 26, Y + 5, 7, 2); R(ctx, '#c83a50', X + 24, Y + 11, 11, 7); R(ctx, '#ffffff', X, Y + 19, 40, 4); R(ctx, '#c83a50', X + 2 + ((t * 7) % 24), Y + 20, 10, 1); R(ctx, '#f0d070', X + 7, Y + 7, 5, 5); }
  R(ctx, 'rgba(255,255,255,.18)', X, Y, 40, 1);
}
export function ritaServicevagn(ctx, x, y, ratt, t) {
  put(ctx, bild('servicevagn', 40, 40, 20, 34, (P) => {
    mark(P, -14, 14); for (const k of [-12, 11]) { P.rect(k - 1, -2, 3, 3, SVART[1]); P.px(k, -1, STAL[3]); P.vl(k, -20, 18, GULD[3]); } P.hl(-13, -7, 26, GULD[2]); P.hl(-13, -6, 26, GULD[0]);
    for (let i = -14; i <= 14; i++) { const f = (i + 28) % 6; P.vl(i, -20, 9 + (Math.abs(i) % 7 < 3 ? 2 : 0), f < 2 ? LINNE[4] : f < 4 ? LINNE[3] : LINNE[1]); } P.rect(-15, -24, 31, 5, LINNE[4]); P.hl(-15, -20, 31, LINNE[1]); P.vl(16, -25, 6, GULD[2]); P.rect(-13, -30, 2, 6, 0xd8ecf4); P.rect(-14, -33, 4, 3, 0xe8506a);
  }), x, y);
  if (ratt) ritaRatt(ctx, ratt, x + 1, y - 22, t);
}
export function ritaRatt(ctx, id, x, y, t) {
  put(ctx, bild('ratt|' + id, 24, 24, 12, 20, (P) => {
    oval(P, 0, -1, 10, 3, (a, b, d) => (d > 0.86 ? (b < 0 ? LINNE[4] : LINNE[1]) : LINNE[3]));
    if (id === 'burgare') { P.rect(-7, -10, 9, 3, 0xe09848); P.hl(-6, -11, 7, 0xf4c070); P.px(-4, -11, 0xfff6e0); P.px(-1, -10, 0xfff6e0); P.hl(-7, -7, 9, 0x62ac50); P.hl(-7, -6, 9, 0xf8d040); P.rect(-7, -5, 9, 2, 0x6a3a1c); P.rect(-7, -3, 9, 2, 0xd08838); for (let k = 0; k < 4; k++) P.vl(4 + k, -5 - (k & 1) * 2, 4 + (k & 1) * 2, k & 1 ? 0xf8d868 : 0xe8b038); }
    else if (id === 'soppa') { P.rect(-7, -6, 11, 5, MARIN[3]); P.hl(-7, -6, 11, MARIN[4]); P.vl(3, -5, 4, MARIN[1]); P.rect(-6, -7, 9, 2, 0xe85030); P.px(-3, -7, 0xffffff); P.px(-1, -7, 0x62ac50); P.rect(5, -5, 5, 3, 0xe0a858); P.hl(5, -5, 5, 0xf4cc84); P.hl(5, -3, 5, 0xf8d040); }
    else if (id === 'glass') { P.rect(-2, -5, 5, 4, 0xd8ecf4); P.rect(-5, -8, 11, 3, 0xe8f6fc); P.hl(-5, -8, 11, 0xffffff); for (const [a, b, c] of [[-4, -12, 0xf6a8bc], [1, -12, 0xfff0c0], [-2, -15, 0x8a5030]]) { P.rect(a, b, 5, 5, c); P.hl(a, b, 4, mix(c, 0xffffff, 0.5)); P.vl(a + 4, b + 1, 4, mul(c, 0.78)); } P.rect(0, -17, 2, 2, 0xe02a3a); P.line(4, -13, 7, -18, 0xd8a050); }
    else { P.rect(-5, -9, 9, 8, LINNE[4]); P.vl(3, -8, 7, LINNE[1]); P.box(4, -7, 4, 5, LINNE[2]); P.rect(-4, -11, 7, 2, 0xffffff); P.rect(-2, -12, 4, 1, 0xffffff); P.px(-1, -11, 0x8a5030); P.px(1, -12, 0x8a5030); P.rect(-4, -6, 6, 2, 0xc83a50); }
  }), x, y);
  if (id === 'soppa' || id === 'choklad') for (let k = 0; k < 2; k++) { const u = (t * 0.6 + k * 0.5) % 1; R(ctx, `rgba(255,255,255,${(0.6 * (1 - u)).toFixed(2)})`, x - 3 + k * 4 + Math.sin(t * 2 + k), y - 12 - u * 9, 1, 3); }
}
export function ritaKar(ctx, x, y, fram = false) {
  // badkaret på lejonfötter: bakre delen ritas bakom den som badar, den främre framför
  put(ctx, bild('kar|' + fram, 76, 42, 38, 36, (P) => {
    if (!fram) { mark(P, -28, 28); for (const k of [-24, 21]) { P.rect(k, -5, 4, 6, GULD[2]); P.px(k, -5, GULD[4]); P.hl(k - 1, 0, 6, GULD[1]); } oval(P, 0, -23, 33, 8, (a, b, d) => (d > 0.9 ? (b < 0 ? LINNE[4] : LINNE[2]) : d > 0.8 ? LINNE[1] : 0x98d0e8)); P.rect(27, -34, 2, 10, GULD[2]); P.rect(22, -35, 7, 2, GULD[3]); P.px(22, -33, GULD[1]); return; }
    fyll(P, -33, -23, 33, -3, (X, Y) => { const u = (Y + 23) / 20, b = 33 - u * u * 9, k = Math.sqrt(Math.max(0, 1 - (X / 33) ** 2)) * 8; if (Math.abs(X) > b || Y < -23 + k - 2) return null; return Y < -21 + k ? LINNE[4] : X < -20 ? LINNE[4] : X > 20 ? LINNE[1] : X > 8 ? LINNE[2] : LINNE[3]; });
    P.hl(-20, -9, 41, GULD[2]); P.hl(-20, -8, 41, GULD[0]);
  }), x, y);
}
export function ritaSkum(ctx, x, y, t, mycket) {
  for (let k = 0; k < (mycket ? 34 : 16); k++) { const a = (hash(k, 1, 95) - 0.5) * 56, b = (hash(k, 2, 95) - 0.5) * 8, r = 2 + ((hash(k, 3, 95) * 3) | 0); if (mycket && Math.abs(a) < 7) continue; const yy = y - 24 + b - (mycket ? 1 : 0) + Math.round(Math.sin(t * 1.5 + k) * 0.6); R(ctx, '#ffffff', x + a, yy, r, r - 1); R(ctx, '#d0e8f4', x + a, yy + r - 1, r, 1); }
  if (mycket) for (let k = 0; k < 4; k++) { const u = (t * 0.3 + k / 4) % 1; const px = x - 20 + k * 13 + Math.sin(t * 1.2 + k * 2) * 4, py = y - 32 - u * 34; R(ctx, `rgba(200,236,250,${(0.8 * (1 - u)).toFixed(2)})`, px, py, 3, 3); R(ctx, `rgba(255,255,255,${(1 - u).toFixed(2)})`, px, py, 1, 1); }
}
export { GRON as TYG_GRON, MARIN as TYG_MARIN, VIN as TYG_VIN };
