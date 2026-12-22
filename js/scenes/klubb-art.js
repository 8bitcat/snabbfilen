// NEONKLUBBENS GRAFIK (js/scenes/klubb.js) – ritad om i stadens stil efter omritningen (v0.199.0 tog inte med klubben).
//
// Samma stil som discot (disco-art.js): platta ytor med en ramp på 3–5 toner, ljus uppifrån vänster, markskugga under
// allt som står på golvet och konturer i en mörkare ton av grannfärgen. Inget brus. Allt stillastående målas EN gång:
//   paintKlubbBg(K)      taket med ventilationstrumma, tegelväggen, entrén, spegelbaren med hyllor och flaskor,
//                        scenens draperier, trussen, högtalartornen, scengolvet, loungens draperi och matta och det
//                        blanka golvet (plattor med fogar och glans) med dansgolvets kromram
//   paintReflexer(K)     neonets reflexer i det blanka golvet (läggs med 'lighter' innan figurerna)
//   barSprite(BAR)       bardisken: blank skiva, knappat läder, mässingsstång, sakerna på disken
//   pallSprite()         en barpall i krom med röd sits
//   soffSprite(s, y)     loungesoffan (discots sammetssoffa) med ett lågt bord och ett värmeljus
//   stabordSprite()      ståbordet i krom (LED-kanten och glasen ritas levande)
//   kulaBilder()         discokulan i fyra bildrutor (facetterna snurrar)
//   strimma(c, w, h, s)  en reflex i golvet: lodräta strimmor som tonar ut nedåt (cachas per färg)
import { Pix, SMALL, text, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { SAMMET, soffa } from './disco-art.js';
import { $t } from '../core/i18n.js';

const SKUGGA = 0x140a10;
const GOLV = [0x0e0b16, 0x171320, 0x1e1a2a, 0x2a2438, 0x403656];          // blank, mörk skiffer
const TEGEL = [0x1a0e16, 0x2a1622, 0x36202c, 0x442836, 0x563444];         // mörkt tegel
const FOG = 0x120a12;
const KROM = [0x3a3e48, 0x5a606c, 0x8a909a, 0xc0c4d0, 0xe8ecf4];
const GULD = [0x5a3a14, 0x8a6020, 0xc89a3a, 0xf0d070, 0xfff0b0];
const TRA = [0x1e100a, 0x341c12, 0x4c2a1a, 0x6a3e26, 0x8a5636];           // mörk valnöt (disken, skåpen)
const LADER = [0x12081a, 0x1e1028, 0x2c1838, 0x3c2248, 0x50305e];          // knappat plommonläder
const SCEN = [0x120818, 0x1c0e26, 0x281434, 0x341c44, 0x442656];          // scenens sammet
const SVART = [0x0a080e, 0x121018, 0x1c1a24, 0x2a2834, 0x3c3a48];         // lackerat svart (högtalare, scen)
export const NEON = [0xff3fa8, 0x3ff0ff, 0xffe14f, 0x7cff6b, 0xb06bff, 0xff8a2a];
export const hexInt = (s) => (typeof s === 'number' ? s : parseInt(String(s).slice(1), 16));
export const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');

// ================= väggarna =================
function tegel(P, x0, x1, y0, y1) {
  // stenar 12 × 5, varannan rad förskjuten; tre toner per sten, ljus överkant, mörk högerkant, fog i mörk ton
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ry = y - y0, rad = (ry / 5) | 0, iy = ry % 5, off = rad & 1 ? 6 : 0, xx = x + off, k = (xx / 12) | 0, ix = xx % 12;
    let c;
    if (iy === 4 || ix === 11) c = FOG;
    else {
      const v = hash(k, rad, 3), t = v < 0.2 ? 1 : v < 0.75 ? 2 : 3;
      c = TEGEL[t];
      if (iy === 0) c = TEGEL[Math.min(4, t + 1)];
      else if (ix === 10 || iy === 3) c = TEGEL[t - 1];
      if (hash(k, rad, 4) > 0.93 && iy === 1 && ix > 2 && ix < 7) c = TEGEL[0];     // en flisa här och där
    }
    P.px(x, y, c);
  }
  // taket skuggar de översta raderna, golvet de nedersta
  for (let i = 0; i < 4; i++) P.darken(x0, y0 + i, x1 - x0, 1, 0.55 + i * 0.12);
  for (let i = 0; i < 3; i++) P.darken(x0, y1 - 1 - i, x1 - x0, 1, 0.7 + i * 0.1);
}
function draperi(P, x0, x1, y0, y1, T, per = 14) {
  // sammet i veck: ljus från vänster, ett steg mörkare upptill (kappan skuggar) och närmast golvet
  const F = per === 14 ? [0, 1, 2, 3, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0] : [0, 1, 2, 3, 3, 2, 2, 2, 1, 1, 1, 0];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let k = F[(x - x0) % per];
    if (y < y0 + 3 || y >= y1 - 8) k = Math.max(0, k - 1);
    P.px(x, y, T[k]);
  }
  P.hl(x0, y1 - 2, x1 - x0, T[0]);
}
function tak(P, W) {
  // svart tak med en rund ventilationstrumma i plåt (ramp uppifrån) och fästen
  P.rect(0, 0, W, 11, SVART[0]);
  const R = [KROM[1], KROM[3], KROM[2], KROM[2], KROM[1], KROM[0]];
  for (let x = 0; x < W; x++) for (let j = 0; j < 6; j++) P.px(x, 1 + j, R[j]);
  for (let x = 6; x < W; x += 40) { P.vl(x, 1, 6, KROM[0]); P.vl(x + 1, 1, 6, KROM[4]); P.px(x + 1, 3, KROM[3]); }   // skarvarna
  for (let x = 26; x < W; x += 80) { P.rect(x, 7, 2, 3, SVART[3]); P.px(x, 7, SVART[4]); }                         // fästena
  P.hl(0, 7, W, SKUGGA, 0.6); P.hl(0, 10, W, SVART[2]);
}
function dorr(P, D, wallY) {
  // entrén: stålkarm, dubbeldörr i mattsvart med tryckstänger, glasruta, tröskel
  const x0 = D.x0, x1 = D.x1, w = x1 - x0;
  P.rect(x0 - 3, 22, w + 6, wallY - 22, KROM[0]);
  P.vl(x0 - 3, 22, wallY - 22, KROM[3]); P.hl(x0 - 3, 22, w + 6, KROM[3]); P.vl(x1 + 2, 23, wallY - 23, SVART[1]);
  P.vl(x0 - 2, 23, wallY - 23, KROM[2]); P.hl(x0 - 2, 23, w + 4, KROM[2]);
  for (let s = 0; s < 2; s++) {
    const dx = x0 + s * 16, dw = 16;
    for (let y = 25; y < wallY; y++) for (let x = dx; x < dx + dw; x++) {
      const ix = x - dx;
      P.px(x, y, ix === 0 ? SVART[3] : ix === dw - 1 ? SVART[0] : y === 25 ? SVART[3] : SVART[2]);
    }
    // glasrutan med kvällsljus och en reflex
    P.rect(dx + 4, 30, 8, 10, 0x141a2c); P.box(dx + 3, 29, 10, 12, SVART[0]); P.hl(dx + 4, 30, 8, 0x26304a);
    P.line(dx + 5, 38, dx + 10, 31, 0x2e3a58);
    // tryckstången
    P.rect(dx + 2, 50, 12, 2, KROM[2]); P.hl(dx + 2, 50, 12, KROM[4]); P.hl(dx + 2, 52, 12, SKUGGA, 0.5);
    P.rect(s ? dx + 11 : dx + 2, 49, 2, 4, KROM[1]);
  }
  P.vl(x0 + 15, 25, wallY - 25, SVART[0]); P.vl(x0 + 16, 25, wallY - 25, SVART[0]);
  // skylten UT ovanför (lysrören ritas levande)
  P.rect(x0 + 5, 13, 22, 8, 0x0a1a0e); P.box(x0 + 5, 13, 22, 8, 0x1e4a26); P.hl(x0 + 6, 14, 20, 0x14301a);
}
function affisch(P, x, y, w, h, c) {
  // inramad konsertaffisch: färgfält, en katt med gitarr i siluett och tre rader text
  P.rect(x - 1, y - 1, w + 2, h + 2, GULD[1]); P.hl(x - 1, y - 1, w + 2, GULD[3]); P.vl(x - 1, y, h + 1, GULD[2]); P.vl(x + w, y, h + 1, GULD[0]); P.hl(x, y + h, w + 1, GULD[0]);
  P.rect(x, y, w, h, 0x1a0e22);
  P.rect(x + 1, y + 1, w - 2, 8, mul(c, 0.55)); P.hl(x + 1, y + 1, w - 2, mul(c, 0.8));
  P.px(x + 4, y + 3, mix(c, 0xfff8ec, 0.5)); P.px(x + 6, y + 3, mix(c, 0xfff8ec, 0.5)); P.rect(x + 4, y + 4, 3, 3, mix(c, 0xfff8ec, 0.5));   // kattens huvud
  P.line(x + 7, y + 7, x + 10, y + 4, 0xffe14f);
  for (let i = 0; i < 3; i++) P.hl(x + 2, y + 11 + i * 2, w - 4 - i * 2, i ? 0x8a8296 : 0xe8e0d0);
  P.rect(x + 1, y + h, w + 1, 1, SKUGGA, 0.5);
}
function flaska(P, x, botten, hgt, c, k) {
  // en flaska: kropp i tre toner (ljus vänsterkant, mörk högerkant), etikett, hals och kork
  const top = botten - hgt, lo = mul(c, 0.55), hi = mix(c, 0xfff8ec, 0.45);
  P.rect(x, top + 3, 3, hgt - 3, c); P.vl(x, top + 3, hgt - 3, hi); P.vl(x + 2, top + 3, hgt - 3, lo);
  P.hl(x, top + 3, 3, mix(c, 0xfff8ec, 0.25));
  if (hgt > 7) { P.rect(x, top + 5 + (k & 1), 3, 2, 0xe8e0d0); P.px(x + 2, top + 5 + (k & 1), 0xa89e90); P.px(x + 2, top + 6 + (k & 1), 0xa89e90); }   // etiketten
  P.rect(x + 1, top, 1, 3, lo); P.px(x + 1, top - 1, k % 3 === 0 ? GULD[2] : KROM[2]);
}
function bakbar(P, x0, x1, y0, y1) {
  // spegelbaren: skåp i valnöt, spegel med platta reflexband, tre glashyllor med LED-list och flaskor, kylen
  P.rect(x0 - 2, y0 - 1, x1 - x0 + 4, y1 - y0 + 1, TRA[1]);
  P.hl(x0 - 2, y0 - 1, x1 - x0 + 4, TRA[3]); P.vl(x0 - 2, y0, y1 - y0, TRA[2]); P.vl(x1 + 1, y0, y1 - y0, TRA[0]);
  for (let y = y0 + 1; y < y1 - 1; y++) for (let x = x0; x < x1; x++) {
    const d = ((x - y * 0.5 - x0) % 36 + 36) % 36;
    P.px(x, y, d < 2 ? 0x2a3656 : d < 4 ? 0x223050 : d > 20 && d < 22 ? 0x1e2a48 : y < y0 + 18 ? 0x182440 : y < y0 + 36 ? 0x142038 : 0x101a30);
  }
  // hyllorna: glasskiva med ljus framkant, LED-list under (rosa sken på flaskorna nedanför)
  for (const sy of [42, 58, 74]) {
    P.hl(x0, sy, x1 - x0, KROM[4]); P.hl(x0, sy + 1, x1 - x0, KROM[2]); P.hl(x0, sy + 2, x1 - x0, 0xff6ac0); P.hl(x0, sy + 3, x1 - x0, SKUGGA, 0.45);
    for (let i = 0; i < 9; i++) P.rect(x0, sy + 4 + (i >> 1), x1 - x0, 1, 0xff3fa8, 0.08 - i * 0.008);
    for (let x = x0 + 3, k = 0; x < x1 - 4; x += 5, k++) {
      if (sy === 74 && x > x0 + 58 && x < x0 + 98) continue;            // kylen står där
      const c = NEON[(hash(x, sy, 7) * 6) | 0], hgt = 7 + ((hash(x, sy, 8) * 4) | 0);
      flaska(P, x, sy, hgt, c, k);
    }
  }
  // kylen med glasdörr i den nedre hyllan: burkar i rader, kall blå insida
  const kx = x0 + 60;
  P.rect(kx, 60, 36, 18, KROM[1]); P.hl(kx, 60, 36, KROM[3]); P.vl(kx, 60, 18, KROM[3]); P.vl(kx + 35, 61, 17, KROM[0]);
  P.rect(kx + 2, 62, 32, 14, 0x16304a); P.hl(kx + 2, 62, 32, 0x2a5a7a);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
    const c = [0xff3fa8, 0xffe14f, 0x3ff0ff, 0x7cff6b][(i + r) % 4], bx = kx + 4 + i * 4, by = 64 + r * 6;
    P.rect(bx, by, 3, 5, c); P.vl(bx, by, 5, mix(c, 0xfff8ec, 0.5)); P.vl(bx + 2, by, 5, mul(c, 0.55)); P.hl(bx, by, 3, KROM[3]);
  }
  P.line(kx + 6, 75, kx + 16, 63, 0x8ac8f0, 0.35); P.line(kx + 8, 75, kx + 18, 63, 0x8ac8f0, 0.2);
  P.rect(kx + 31, 66, 1, 6, KROM[4]);
  // menytavlan: svart tavla i ram, MOCKTAILS i gult
  const mx = x0 + 4;
  P.rect(mx - 1, 11, 42, 15, TRA[3]); P.hl(mx - 1, 11, 42, TRA[4]); P.vl(mx + 40, 12, 14, TRA[1]); P.hl(mx - 1, 25, 42, TRA[1]);
  P.rect(mx, 12, 40, 13, 0x121418);
  text(P, SMALL, $t('MOCKTAILS'), mx + 2, 15, 0xffe14f);
  P.hl(mx + 2, 22, 14, 0x8a8e9a); P.hl(mx + 20, 22, 16, 0x8a8e9a);
  P.hl(mx - 1, 26, 42, SKUGGA, 0.5);
}
function hogtalare(P, sx, y0, y1) {
  // högtalartorn: lackerat svart skåp med ljus vänsterkant, fyra baselement och en diskant överst
  P.rect(sx, y0, 12, y1 - y0, SVART[1]);
  P.vl(sx, y0, y1 - y0, SVART[3]); P.hl(sx, y0, 12, SVART[4]); P.vl(sx + 11, y0 + 1, y1 - y0 - 1, SVART[0]); P.hl(sx + 1, y1 - 1, 11, SVART[0]);
  P.rect(sx + 3, y0 + 3, 6, 3, SVART[0]); P.hl(sx + 4, y0 + 4, 4, KROM[1]); P.px(sx + 4, y0 + 4, KROM[3]);   // diskanten
  for (let k = 0; k < 4; k++) {
    const cy = y0 + 14 + k * 15;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const r = Math.hypot(i, j * 1.05);
      if (r > 5) continue;
      const c = r > 4.2 ? (i + j < 0 ? SVART[4] : SVART[0]) : r > 3.2 ? SVART[2] : r > 1.4 ? (i + j < 0 ? SVART[3] : SVART[1]) : (i + j < 0 ? KROM[2] : KROM[0]);
      P.px(sx + 6 + i, cy + j, c);
    }
    P.px(sx + 4, cy - 2, KROM[3]);
  }
  P.rect(sx - 1, y1, 14, 2, SKUGGA, 0.5);
}
function truss(P, x0, x1) {
  // ljusriggen: en trekantig truss i krom (två rör och sicksackstag)
  for (let x = x0; x < x1; x++) {
    P.px(x, 8, KROM[4]); P.px(x, 9, KROM[2]); P.px(x, 13, KROM[3]); P.px(x, 14, KROM[1]);
    const u = (x - x0) % 6, y = 10 + (u < 3 ? u : 5 - u);
    P.px(x, y, KROM[2]);
  }
  for (const x of [x0, x1 - 1]) { P.vl(x, 0, 14, KROM[1]); P.vl(x + (x === x0 ? 1 : -1), 0, 14, KROM[3]); }
}
function scenen(P, S, wallY) {
  // scengolvet: svartlackade plankor med glans, kromkant och monitorhögtalare i fronten
  for (let y = wallY - 8; y < S.front; y++) for (let x = S.x0; x < S.x1; x++) {
    const ry = y - (wallY - 8), pl = ((x - S.x0 + (((ry / 6) | 0) & 1) * 12) / 24) | 0, ix = (x - S.x0 + (((ry / 6) | 0) & 1) * 12) % 24, iy = ry % 6;
    let c = SVART[hash(pl, (ry / 6) | 0, 4) > 0.5 ? 2 : 1];
    if (iy === 5 || ix === 0) c = SVART[0];
    else if (iy === 0) c = SVART[3];
    if (((x - y * 2) % 70 + 70) % 70 < 3 && iy > 0 && iy < 5 && ix > 0) c = SVART[4];           // glansen
    P.px(x, y, c);
  }
  P.hl(S.x0, S.front - 1, S.x1 - S.x0, KROM[4]); P.hl(S.x0, S.front, S.x1 - S.x0, KROM[2]);
  P.rect(S.x0, S.front + 1, S.x1 - S.x0, 6, SVART[1]); P.hl(S.x0, S.front + 1, S.x1 - S.x0, SVART[3]);
  for (let x = S.x0 + 6; x < S.x1 - 4; x += 12) { P.rect(x, S.front + 3, 6, 3, SVART[0]); P.hl(x, S.front + 3, 6, SVART[2]); P.px(x + 1, S.front + 4, KROM[1]); P.px(x + 3, S.front + 4, KROM[1]); }
  P.rect(S.x0 - 1, S.front + 7, S.x1 - S.x0 + 2, 2, SKUGGA, 0.55);
}
function lounge(P, x0, W, wallY) {
  // loungen: vinröd sammet i veck med guldlist, två inramade bilder, mattan
  draperi(P, x0, W, 10, wallY, [SAMMET.vin[0], SAMMET.vin[1], SAMMET.vin[2], SAMMET.vin[3], SAMMET.vin[4]], 12);
  P.rect(x0, 10, 3, wallY - 10, GULD[1]); P.vl(x0, 10, wallY - 10, GULD[3]); P.vl(x0 + 2, 10, wallY - 10, GULD[0]);
  for (const [fx, fy, c] of [[596, 18, 0x3ff0ff], [620, 22, 0xffe14f]]) {
    P.rect(fx - 1, fy - 1, 16, 12, GULD[2]); P.hl(fx - 1, fy - 1, 16, GULD[4]); P.vl(fx - 1, fy, 11, GULD[3]); P.vl(fx + 14, fy, 11, GULD[0]); P.hl(fx, fy + 10, 15, GULD[0]);
    P.rect(fx, fy, 14, 10, 0x101420);
    for (let i = 0; i < 12; i++) { const yy = fy + 7 - ((i * 3) % 5); P.px(fx + 1 + i, yy, c); P.px(fx + 1 + i, yy + 1, mul(c, 0.45)); }
    P.rect(fx, fy + 11, 15, 1, SKUGGA, 0.5);
  }
}
function matta(P, x0, y0, x1, y1) {
  // loungens plyschmatta: guldbård, mörkt lila fält med ett rombmönster i två toner, skugga mot golvet
  const M = [0x1e0a1c, 0x2a1028, 0x3a1638, 0x4c2048];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ex = x - x0, ey = y - y0;
    let c;
    if (ex === 0 || ey === 0) c = GULD[3];
    else if (ex === 1 || ey === 1) c = GULD[2];
    else if (ex === 2 || ey === 2) c = GULD[0];
    else {
      const u = ((x + y) % 16 + 16) % 16, v = ((x - y) % 16 + 16) % 16;
      c = (u === 0 || v === 0) ? M[3] : (u < 8) === (v < 8) ? M[2] : M[1];
      if (u === 8 && v === 8) c = GULD[2];
    }
    P.px(x, y, c);
  }
  P.vl(x0 - 1, y0, y1 - y0, SKUGGA, 0.5); P.hl(x0, y0 - 1, x1 - x0, SKUGGA, 0.35);
}
function golv(P, W, y0, H) {
  // blank skiffer i plattor 32 × 12 (varannan rad förskjuten): platt ton per platta, mörk fog, ljus kant efter fogen
  // och glansen – två diagonala ljusband i varje platta
  const TON = new Map();   // (tonerna räknas en gång per platta)
  const ton = (k, rad) => {
    const key = k * 64 + rad;
    let o = TON.get(key);
    if (!o) { const v = hash(k, rad, 11), b = v < 0.3 ? GOLV[1] : v < 0.8 ? GOLV[2] : mix(GOLV[2], GOLV[3], 0.4); o = [b, mix(b, GOLV[3], 0.6), mix(b, GOLV[4], 0.45), mix(b, GOLV[4], 0.25), mix(b, GOLV[0], 0.5), (k * 7) % 11]; TON.set(key, o); }
    return o;
  };
  const d = P.d, w = P.w;
  for (let y = y0; y < H; y++) {
    const ry = y - y0, rad = (ry / 12) | 0, iy = ry % 12, off = rad & 1 ? 16 : 0;
    for (let x = 0; x < W; x++) {
      const xx = x + off, k = (xx / 32) | 0, ix = xx % 32, T = ton(k, rad);
      let c = T[0];
      if (iy === 0 || ix === 0) c = GOLV[0];
      else if (iy === 1 || ix === 1) c = T[1];
      else {
        const g = ((ix - iy * 2 + T[5]) % 32 + 32) % 32;
        if (g >= 3 && g < 6) c = T[2];
        else if (g === 6) c = T[3];
        else if (iy === 11 || ix === 31) c = T[4];
      }
      const o = (y * w + x) * 4;
      d[o] = c >> 16; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = 255;
    }
  }
  for (let i = 0; i < 6; i++) P.darken(0, y0 + i, W, 1, 0.5 + i * 0.09);      // väggens skugga på golvet
}
function dansram(P, F) {
  // dansgolvets kromram med svart galler mellan plattorna (plattorna ritas levande) och markskugga
  const fw = F.cols * F.tw, fh = F.rows * F.th;
  P.rect(F.x0 - 3, F.y0 + fh + 3, fw + 7, 2, SKUGGA, 0.55); P.vl(F.x0 + fw + 3, F.y0, fh + 4, SKUGGA, 0.5);
  P.rect(F.x0 - 1, F.y0 - 1, fw + 1, fh + 1, 0x08060c);
  P.rect(F.x0 - 3, F.y0 - 3, fw + 5, 2, KROM[3]); P.hl(F.x0 - 3, F.y0 - 3, fw + 5, KROM[4]);
  P.rect(F.x0 - 3, F.y0 + fh, fw + 5, 3, KROM[2]); P.hl(F.x0 - 3, F.y0 + fh + 2, fw + 5, KROM[0]);
  P.rect(F.x0 - 3, F.y0 - 1, 2, fh + 1, KROM[3]); P.vl(F.x0 - 3, F.y0 - 1, fh + 1, KROM[4]);
  P.rect(F.x0 + fw, F.y0 - 1, 2, fh + 1, KROM[1]); P.vl(F.x0 + fw + 1, F.y0 - 1, fh + 3, KROM[0]);
}

// ================= hela bakgrunden =================
export function paintKlubbBg(K) {
  const { W, H, WALL_Y, DOOR, BAR, STAGE, FLOOR } = K;
  const P = new Pix(W, H);
  tak(P, W);
  tegel(P, 0, STAGE.x0 - 16, 11, WALL_Y);
  // neonets sken på teglet: grönt runt UT, rosa över baren (platta steg med dither)
  P.ell(DOOR.x0 + 16, 17, 22, 12, 0x4fff7a, 0.12, 3);
  P.ell((BAR.x0 + BAR.x1) / 2 + 24, 18, 70, 14, 0xff3fa8, 0.14, 4);
  P.hl(0, WALL_Y - 1, STAGE.x0 - 16, SVART[0]); P.hl(0, WALL_Y - 2, STAGE.x0 - 16, TEGEL[0]);
  dorr(P, DOOR, WALL_Y);
  affisch(P, 50, 20, 12, 18, 0xff3fa8);
  bakbar(P, BAR.x0 + 2, BAR.x1 - 2, 28, WALL_Y - 2);
  // scenen: draperier runt LED-väggen, LED-väggens svarta ram, trussen, högtalartornen och scengolvet
  draperi(P, STAGE.x0 - 16, STAGE.x1 + 16, 11, WALL_Y, SCEN);
  P.rect(STAGE.x0 + 12, 12, STAGE.x1 - STAGE.x0 - 24, 56, SVART[1]); P.hl(STAGE.x0 + 12, 12, STAGE.x1 - STAGE.x0 - 24, SVART[3]); P.vl(STAGE.x0 + 12, 12, 56, SVART[3]);
  P.rect(STAGE.x0 + 13, 13, STAGE.x1 - STAGE.x0 - 26, 54, 0x050408);
  P.hl(STAGE.x0 + 12, 68, STAGE.x1 - STAGE.x0 - 24, SKUGGA, 0.6);
  scenen(P, STAGE, WALL_Y);
  for (const sx of [STAGE.x0 - 14, STAGE.x1 + 2]) hogtalare(P, sx, 30, STAGE.front);
  // loungen
  lounge(P, 484, W, WALL_Y);
  // golvet, dansgolvets ram och loungens matta
  golv(P, W, WALL_Y, H);
  P.rect(STAGE.x0 - 16, WALL_Y, STAGE.x1 - STAGE.x0 + 32, 2, SKUGGA, 0.5);
  dansram(P, FLOOR);
  matta(P, 488, 122, W, H);
  truss(P, STAGE.x0 - 4, STAGE.x1 + 4);
  P.box(0, 0, W, H, 0x050408);
  return P.flush();
}

// ================= reflexerna i golvet =================
const STRIMMOR = new Map();
function strimmaPa(P, c, x0, y0, w, h, s, styrka) {
  // en spegling i det blanka golvet: vågräta rader i ljusets färg som glesnar och blir svagare nedåt (först varje rad,
  // sedan varannan, sedan var tredje) och smalnar av lite – som en reflex i en blank yta, utan mjuka övergångar
  const ljus = mix(c, 0xfff8ec, 0.4);
  for (let y = 0; y < h; y++) {
    const u = y / h, pa = y < 2 || (u < 0.5 ? y % 2 === 0 : y % 3 === 0);
    if (!pa) continue;
    const a = styrka * (u < 0.2 ? 0.7 : u < 0.5 ? 0.45 : 0.25), ind = Math.round(u * w * 0.18);
    for (let x = ind; x < w - ind; x++) {
      if (y > 1 && hash((x + s) >> 1, y, 61) < 0.12 + u * 0.3) continue;       // krusningen: luckor i raderna
      P.px(x0 + x, y0 + y, y === 0 ? ljus : c, a);
    }
  }
}
export function strimma(c, w, h, s = 0, styrka = 1) {
  const key = `${c}|${w}|${h}|${s}|${styrka}`;
  let cv = STRIMMOR.get(key);
  if (!cv) { const P = new Pix(w, h); strimmaPa(P, c, 0, 0, w, h, s, styrka); cv = P.flush(); STRIMMOR.set(key, cv); }
  return cv;
}
export function paintReflexer(K) {
  // de fasta neonreflexerna: UT-skylten under dörren, BAR-skylten bakom disken, loungens lysrör
  const { W, H, WALL_Y, DOOR, BAR } = K;
  const P = new Pix(W, H);
  strimmaPa(P, 0x4fff7a, DOOR.x0 + 6, WALL_Y + 2, 20, 14, 1, 0.7);
  for (let x = BAR.x0 + 6; x < BAR.x1 - 8; x += 24) strimmaPa(P, 0xff3fa8, x, WALL_Y + 2, 16, 18, x, 0.6);
  for (let x = 492; x < W - 6; x += 30) strimmaPa(P, 0x3ff0ff, x, WALL_Y + 2, 22, 10, x, 0.5);
  return P.flush();
}

// ================= möblerna (cachade bilder) =================
let BAR_C = null;
export function barSprite(B) {
  // disken (x B.x0…B.x1, skivan y B.top…B.y, fronten till B.fy): blank skiva i valnöt med kant, LED-kanal (lyser
  // levande), knappat läder i romber, mässingsstång på fästen, sparkplåt, markskugga – och sakerna på disken
  if (BAR_C) return BAR_C;
  const { x0, x1, top, y, fy } = B, w = x1 - x0;
  const P = new Pix(w + 8, fy - top + 22, x0 - 4, top - 16);
  P.rect(x0 - 2, fy, w + 4, 2, SKUGGA, 0.55); P.rect(x0, fy + 2, w, 1, SKUGGA, 0.3);
  // skivan: ljus bakkant, blank yta med glansband och flaskornas färgade reflexer, rundad framkant
  for (let yy = top; yy < y; yy++) for (let x = x0; x < x1; x++) {
    let c = yy === top ? TRA[4] : yy === y - 1 ? TRA[4] : yy === y - 2 ? TRA[3] : TRA[2];
    if (yy > top && yy < y - 2 && ((x - yy * 3) % 46 + 46) % 46 < 4) c = TRA[3];
    if (yy === top + 1 && hash(x >> 2, 3, 71) > 0.7) c = mix(TRA[2], NEON[(x >> 2) % 6], 0.35);
    P.px(x, yy, c);
  }
  P.vl(x0, top, y - top, TRA[4]); P.vl(x1 - 1, top, y - top, TRA[1]);
  P.hl(x0, y, w, 0x0a060c);                                                                   // LED-kanalen
  // fronten: knappat läder (romber med knapp), ljus uppe till vänster i varje romb
  for (let yy = y + 1; yy < fy - 4; yy++) for (let x = x0; x < x1; x++) {
    const u = ((x - x0) + (yy - y) * 1) % 10, v = ((x - x0) - (yy - y) * 1 + 1000) % 10;
    let c = u < 5 ? (v < 5 ? LADER[3] : LADER[2]) : (v < 5 ? LADER[2] : LADER[1]);
    if (u === 0 || v === 0) c = LADER[0];
    if (u === 0 && v === 0) c = LADER[4];
    P.px(x, yy, c);
  }
  P.hl(x0, y + 1, w, LADER[4]);
  for (let x = x0 + 2; x < x1 - 1; x += 4) P.px(x, y + 2, GULD[3]);                         // mässingsnitar under kanten
  // sidorna: ljus vänstergavel, mörk högergavel
  P.rect(x0, y + 1, 2, fy - y - 1, LADER[3]); P.vl(x0, y + 1, fy - y - 1, LADER[4]);
  P.rect(x1 - 2, y + 1, 2, fy - y - 1, LADER[0]);
  // mässingsstången med fästen och sparkplåten
  P.hl(x0 + 2, fy - 5, w - 4, GULD[4]); P.hl(x0 + 2, fy - 4, w - 4, GULD[2]); P.hl(x0 + 2, fy - 3, w - 4, GULD[0]);
  for (let x = x0 + 10; x < x1 - 4; x += 36) { P.rect(x, fy - 6, 2, 4, GULD[1]); P.px(x, fy - 6, GULD[3]); }
  P.rect(x0, fy - 2, w, 2, SVART[1]); P.hl(x0, fy - 2, w, KROM[1]);
  // på disken: läsktorn i krom med tre kranar, kassan med skärm, en skål med citroner och lime, sugrör
  const tx = x0 + 58;
  P.rect(tx, top - 9, 5, 9, KROM[2]); P.vl(tx, top - 9, 9, KROM[4]); P.vl(tx + 4, top - 9, 9, KROM[0]); P.hl(tx - 1, top - 10, 7, KROM[3]);
  for (const [dx, c] of [[-1, 0xff3fa8], [2, 0xffe14f], [5, 0x3ff0ff]]) { P.rect(tx + dx, top - 6, 1, 3, KROM[1]); P.px(tx + dx, top - 7, c); }
  P.rect(tx - 2, top, 9, 1, SKUGGA, 0.4);
  const kx = x1 - 17;
  P.rect(kx, top - 4, 12, 4, SVART[2]); P.hl(kx, top - 4, 12, SVART[4]); P.vl(kx + 11, top - 3, 3, SVART[0]);
  P.rect(kx + 2, top - 9, 8, 5, SVART[1]); P.box(kx + 2, top - 9, 8, 5, SVART[3]); P.rect(kx + 3, top - 8, 6, 3, 0x1e7a8a); P.hl(kx + 3, top - 8, 6, 0x3ff0ff); P.px(kx + 4, top - 6, 0xe8ffff);
  P.rect(kx - 1, top, 14, 1, SKUGGA, 0.4);
  const sx = x0 + 92;
  P.rect(sx - 1, top - 2, 9, 2, KROM[2]); P.hl(sx - 1, top - 3, 9, KROM[4]); P.px(sx + 7, top - 2, KROM[0]);
  for (const [dx, c] of [[0, 0xffe14f], [3, 0x7cff6b], [5, 0xffe14f]]) { P.rect(sx + dx, top - 5, 2, 2, c); P.px(sx + dx, top - 5, mix(c, 0xfff8ec, 0.6)); P.px(sx + dx + 1, top - 4, mul(c, 0.6)); }
  P.rect(sx - 1, top, 10, 1, SKUGGA, 0.4);
  const rx = x0 + 128;
  P.rect(rx, top - 5, 4, 5, KROM[3]); P.vl(rx + 3, top - 5, 5, KROM[1]);
  for (const [dx, c] of [[0, 0xff3fa8], [1, 0x3ff0ff], [2, 0xffe14f]]) P.vl(rx + dx, top - 9 + (dx & 1), 4, c);
  BAR_C = { c: P.flush(), x: x0 - 4, y: top - 16 };
  return BAR_C;
}
let PALL_C = null;
export function pallSprite() {
  // barpallen (ritas med foten i x, y): rund röd sits sedd snett ovanifrån, kromstång, fotring och fotplatta
  if (PALL_C) return PALL_C;
  const P = new Pix(15, 18, -7, -14);
  const R = [0x5a0a1a, 0x8a1428, 0xc8203a, 0xf04a5a, 0xff8a8a];
  for (let j = -2; j <= 1; j++) for (let i = -5; i <= 5; i++) if ((i * i) / 30 + (j * j) / 4 <= 1) P.px(i, 1 + j, KROM[i < 0 ? 3 : 1]);   // fotplattan
  P.rect(-4, 1, 9, 1, SKUGGA, 0.5); P.px(-6, 1, SKUGGA, 0.35); P.px(6, 1, SKUGGA, 0.35);
  P.vl(0, -9, 10, KROM[4]); P.vl(1, -9, 10, KROM[1]);
  P.hl(-3, -4, 7, KROM[3]); P.hl(-3, -3, 7, KROM[1]); P.px(-3, -4, KROM[4]);                                          // fotringen
  // sitsen: ovansida i två toner med glans, sidan mörkare, kant under
  for (let j = -3; j <= 1; j++) for (let i = -5; i <= 5; i++) {
    if ((i * i) / 30 + (j * j) / 3.5 > 1) continue;
    P.px(i, -11 + j, j < -1 ? (i < 0 ? R[3] : R[2]) : R[2]);
  }
  P.rect(-5, -10, 11, 2, R[1]); P.hl(-5, -8, 11, R[0]); P.px(-5, -10, R[2]); P.px(5, -10, R[0]);
  P.px(-2, -13, R[4]); P.px(-3, -12, R[4]);
  PALL_C = P.flush();
  return PALL_C;
}
const SOFFOR = new Map();
export function soffSprite(s, y) {
  // loungesoffan: discots sammetssoffa (rygg med knappning, dynor, armstöd, guldben) och ett lågt bord med ljus
  const key = s.x0 + '|' + y;
  if (SOFFOR.has(key)) return SOFFOR.get(key);
  const w = s.x1 - s.x0, P = new Pix(w + 12, 40, s.x0 - 6, y - 26);
  soffa(P, s.x0 + 2, s.x1 - 2, y, SAMMET.rosa);
  const bx = (s.x0 + s.x1) >> 1;
  P.rect(bx - 10, y + 10, 21, 2, SKUGGA, 0.5);
  P.vl(bx - 7, y + 7, 4, KROM[3]); P.vl(bx + 7, y + 7, 4, KROM[1]);
  P.rect(bx - 10, y + 5, 21, 3, SVART[2]); P.hl(bx - 9, y + 5, 19, SVART[4]); P.hl(bx - 10, y + 7, 21, SVART[0]); P.px(bx - 10, y + 5, SVART[3]);
  P.rect(bx - 1, y + 2, 3, 3, 0xf4ecd8); P.vl(bx + 1, y + 2, 3, 0xc8bca4); P.hl(bx - 1, y + 2, 3, 0xfff8ec);       // värmeljuset
  const o = { c: P.flush(), x: s.x0 - 6, y: y - 26 };
  SOFFOR.set(key, o);
  return o;
}
let BORD_C = null;
export function stabordSprite() {
  // ståbordet (foten i 0, 0): rund fotplatta, kromstång, rund svart skiva sedd snett ovanifrån (LED-kanten ritas levande)
  if (BORD_C) return BORD_C;
  const P = new Pix(22, 22, -11, -19);
  for (let j = -1; j <= 1; j++) for (let i = -9; i <= 9; i++) if ((i * i) / 81 + (j * j) / 2 <= 1) P.px(i, j + 1, SKUGGA, 0.45);
  for (let j = -1; j <= 1; j++) for (let i = -4; i <= 4; i++) if ((i * i) / 16 + j * j <= 1) P.px(i, j, KROM[i < 0 ? 3 : 1]);
  P.vl(0, -15, 15, KROM[4]); P.vl(1, -15, 15, KROM[1]);
  for (let j = -2; j <= 1; j++) for (let i = -8; i <= 8; i++) if ((i * i) / 64 + (j * j) / 4 <= 1) P.px(i, -17 + j, j < 0 ? (i < -2 ? SVART[4] : SVART[3]) : SVART[2]);
  P.hl(-8, -16, 17, SVART[1]);
  BORD_C = P.flush();
  return BORD_C;
}
let KULA = null;
export function kulaBilder() {
  // discokulan, r 6: speglar i rutor som snurrar (fyra bildrutor), ljus uppe till vänster, blå skugga nere till höger
  if (KULA) return KULA;
  KULA = [0, 1, 2, 3].map((f) => {
    const P = new Pix(15, 15, -7, -7);
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
      const r = Math.hypot(i, j);
      if (r > 6.3) continue;
      const lon = Math.floor(((Math.asin(Math.max(-1, Math.min(1, i / Math.sqrt(Math.max(1, 40 - j * j))))) / Math.PI) * 8 + f * 0.5 + 8)), lat = Math.floor((j + 7) / 2);
      const l = (-i - j) / 9 + 0.35;
      let c = l > 0.85 ? KROM[4] : l > 0.45 ? KROM[3] : l > 0.05 ? KROM[2] : l > -0.3 ? 0x6a7090 : 0x40466a;
      if ((lon + lat) % 2 === 0) c = mix(c, 0x2a2e44, 0.28);
      if (r > 5.6) c = mix(c, 0x1e2032, 0.45);
      P.px(i, j, c);
    }
    for (const [i, j] of [[-3, -3], [1, -4], [-4, 1], [2, 0]]) if (((i + j + f) & 3) === 0) { P.px(i, j, 0xffffff); P.px(i + 1, j, 0xfff8ec, 0.6); P.px(i, j + 1, 0xfff8ec, 0.6); }
    P.px(-2, -4, 0xffffff);
    return P.flush();
  });
  return KULA;
}
