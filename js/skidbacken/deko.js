// ⛷️ SKIDBACKENS STUGOR OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/skidbacken.js): VÄRMESTUGAN (liggtimmer med
// knutar, snö på taket och istappar, ljus i fönstren, veranda med räcke och trappa, vedtrave), SKIDUTHYRNINGEN (skidor på
// väggen, skidställ och pulkor), TOPPSTUGAN (skidpatrullens röda stuga med vitt kors och akja), liftens dal- och
// toppstation (bullhjulet, korrugerad plåt), stolparna, linan och stolarna (ritas av scenen), slalomportarna, snögubben,
// eldstaden med lågor, snökanonen som sprutar, snöklädda granar, stenar, skyltarna, skidor och pulkan under åkaren,
// snöröken bakom skidorna. Cachade bilder (origo = foten), ett pixelkorn.
// Omritad 2026-12-21 (Carl: «gör om allting så det blir fint»): ramper i 4–6 toner, ljuset uppifrån vänster, kontur i en
// mörk ton av grannfärgen och blå slagskugga på snön åt höger (snokit.js), som Landet i v0.196.0.
import { Pix, SMALL, text, textW, ctxText, mix, mul, hash } from '../core/floor-pix.js';
import { VARMESTUGA, UTHYRNING, TOPPSTUGA, LIFT, SNOGUBBE, ELD, TOPPSKYLT, SKYLT, HALLPLATS, OPPETTEXT } from './karta.js';
import { SNO, IS, STENR, SKUGGA, kontur, markskugga, granPix, tom } from './snokit.js';
import { $t } from '../core/i18n.js';

// ---------- paletter (mörk → ljus) ----------
const TIMMER = [0x4a2e18, 0x6e4626, 0x8e5e32, 0xb07c44, 0xcc9a5a, 0xe2b878];
const VIT = [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7];
const FALU = [0x4a1410, 0x6e1d16, 0x92281e, 0xae3626, 0xc85440];
const TEGEL = [0x5a2620, 0x7e3428, 0xa04834, 0xbc6044];
const STAL = [0x3a4252, 0x545e72, 0x707c92, 0x8e9ab0, 0xb4bccc];
const BETONG = [0x5e6474, 0x7e8494, 0x9ea4b2, 0xc0c4ce];
const JARN = [0x1c1e28, 0x2c303c, 0x424856, 0x5e6676];
const MASS = [0x5a3c0c, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];
const ROD = [0x7a1a22, 0xa8282e, 0xd8343c, 0xf07a7a];
const BLA = [0x1c3a7a, 0x2a5aa8, 0x4a7ad0, 0x80a8ec];
const GUL = [0x8a6410, 0xc89420, 0xf0c030, 0xf8e080];
const ORANGE = [0x8a3a10, 0xc05a1a, 0xe87a2a, 0xffb060];
const LJUS = [0xa86a28, 0xe0a048, 0xf8d078, 0xfff0b8];                 // varmt ljus inifrån

const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------- penslarna ----------
// liggtimmer: varje stock 6 rader – ljus ovansida, ådring, skuggad undersida och mörk dyvling mellan stockarna
function stockvagg(P, x0, y0, x1, y1, seed) {
  for (let y = y0; y <= y1; y++) {
    const j = (((y1 - y) % 6) + 6) % 6, r = 5 - j;                       // r = rad i stocken uppifrån
    for (let x = x0; x <= x1; x++) {
      let c;
      if (r === 5) c = TIMMER[0];
      else if (r === 0) c = TIMMER[4];
      else if (r === 4) c = TIMMER[1];
      else {
        const g = hash(x >> 3, (y1 - y) / 6 | 0, seed) - 0.5, adr = hash(x >> 2, y, seed + 1) > 0.86;
        c = adr ? TIMMER[2] : g > 0.2 ? TIMMER[4] : g < -0.25 ? TIMMER[2] : TIMMER[3];
        if (r === 3 && hash(x >> 1, y, seed + 2) > 0.7) c = TIMMER[2];
      }
      if (hash(x >> 1, (y1 - y) / 6 | 0, seed + 3) > 0.985 && r > 0 && r < 4) c = TIMMER[1];   // kvistar
      P.px(x, y, c);
    }
  }
}
// knutarna: stockändarna sticker ut i hörnen, med årsringar
function knutar(P, x, y0, y1) {
  for (let y = y1 - 2; y >= y0 + 1; y -= 6) {
    for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
      const t = Math.hypot(i / 3.4, j / 2.6);
      if (t >= 1) continue;
      P.px(x + i, y + j, t > 0.75 ? (i < 0 || j < 0 ? TIMMER[3] : TIMMER[1]) : t > 0.4 ? TIMMER[5] : t > 0.2 ? TIMMER[3] : TIMMER[4]);
    }
  }
}
// snötak sett framifrån: från nocken (y0) ner till takfoten; bredast nere (x0..x1). Knöliga drivor, ljus vänstergavel,
// blå högergavel, överhäng, vindskiva och istappar.
function snotak(P, x0, x1, y0, rh, seed, istappar = true) {
  const ind = Math.round(rh * 0.5);
  for (let j = 0; j < rh; j++) {
    const k = Math.round(ind * (1 - j / Math.max(1, rh - 1))), a = x0 + k, b = x1 - k, y = y0 + j;
    for (let x = a; x <= b; x++) {
      const e = Math.sin((x + seed * 7) / 6 + j * 0.9) * 0.5 + (hash(x >> 1, j, seed) - 0.5) * 0.35;
      let c = e > 0.3 ? SNO[5] : e < -0.38 ? SNO[3] : SNO[4];
      if (j === 0) c = SNO[5];
      if (x <= a + 1) c = SNO[5]; else if (x >= b - 1) c = SNO[2];
      if (j === rh - 2) c = x <= a + 1 ? SNO[5] : x >= b - 1 ? SNO[3] : SNO[4];
      if (j === rh - 1) c = x >= b - 2 ? SNO[1] : SNO[2];
      P.px(x, y, c);
    }
  }
  const yf = y0 + rh;
  for (let x = x0 + 2; x <= x1 - 2; x++) { P.px(x, yf, TIMMER[2]); P.px(x, yf + 1, TIMMER[0]); }      // vindskivan
  for (let x = x0; x <= x1; x++) if (hash(x >> 2, 9, seed) > 0.62) { P.px(x, yf, SNO[3]); if (hash(x, 10, seed) > 0.5) P.px(x, yf + 1, SNO[2]); }   // snön som hänger över kanten
  if (istappar) for (let x = x0 + 3; x <= x1 - 3; x++) if (hash(x, 5, seed) > 0.74) {
    const n = 1 + Math.floor(hash(x, 6, seed) * 4);
    for (let i = 0; i < n; i++) P.px(x, yf + 2 + i, i === n - 1 ? IS[1] : i === 0 ? IS[3] : IS[2]);
  }
}
// fönster med karm, spröjs, gardiner och varmt ljus inifrån; fönsterbläcket har snö på
function fonster(P, x, y, w, h, natt, luckor = null) {
  if (luckor) for (const lx of [x - 6, x + w + 1]) for (let j = -1; j <= h; j++) for (let i = 0; i < 5; i++) P.px(lx + i, y + j, i === 0 ? luckor[3] : i === 4 ? luckor[0] : (j + i) % 6 === 0 ? luckor[1] : luckor[2]);
  P.rect(x - 1, y - 1, w + 2, h + 2, VIT[3]); P.vl(x - 1, y - 1, h + 2, VIT[4]); P.vl(x + w, y - 1, h + 2, VIT[1]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ref = !natt && i + j < 6 && (i + j) % 3 !== 2;                              // himlen speglas i övre vänstra hörnet
    let c = natt ? (j < h / 2 ? LJUS[3] : LJUS[2]) : ref ? 0xc8dcf0 : j < 3 ? LJUS[1] : hash(i >> 1, j >> 1, 7) > 0.7 ? LJUS[3] : LJUS[2];
    if (i < 2 || i >= w - 2) c = (j % 3 === 0) ? 0xe07070 : 0xc04848;                  // rutiga gardiner
    P.px(x + i, y + j, c);
  }
  P.vl(x + (w >> 1), y, h, VIT[3]); P.hl(x, y + (h >> 1), w, VIT[3]);
  P.hl(x - 2, y + h + 1, w + 4, VIT[2]); P.hl(x - 2, y + h + 2, w + 4, VIT[1]);           // bläcket
  for (let i = -2; i < w + 2; i++) if (hash(i, y, 8) > 0.2) P.px(x + i, y + h, i < w / 2 ? SNO[5] : SNO[4]);
}
// slagskuggan från ett hus: ett band under foten och en kil åt höger
function husSkugga(P, x0, x1, d = 8) {
  for (let y = -2 * d; y <= 5; y++) for (let x = x0; x <= x1 + d + 2; x++) {
    const k = x - x1, under = y >= 1 && y <= 5 && x >= x0 + y + 1 && x <= x1 + d - (5 - y);
    const kil = k >= 1 && k <= d && y >= -2 * (d - k) && y <= 5;
    if (!(under || kil) || !tom(P, x, y)) continue;
    const rand = y === 5 || (kil && y === -2 * (d - k));
    if (!rand || (x + y) % 2 === 0) P.px(x, y, SKUGGA, 0.3);
  }
}
const stolpe = (P, x, y0, y1, pal) => { for (let y = y0; y <= y1; y++) { P.px(x, y, pal[pal.length - 1]); P.px(x + 1, y, pal[pal.length - 2]); P.px(x + 2, y, pal[1]); } };

// ---------- stugorna (fasaden står på y) ----------
function stugBild(H, typ, natt) {
  return bild(`stuga|${typ}|${natt}`, H.w + 44, H.h + 82, 22, H.h + 66, (P) => {
    const w = H.w, h = H.h, cx = w >> 1, dw = H.door.x1 - H.door.x0, dx = H.door.x0 - H.x;
    const seed = typ === 'varme' ? 1 : typ === 'uthyr' ? 2 : 3;
    if (typ === 'varme' || typ === 'uthyr') {
      const RH = typ === 'varme' ? 22 : 18;
      stockvagg(P, 0, -h, w - 1, -1, seed);
      // skorstenen (där röken stiger) bakom takets överkant
      const kx = typ === 'varme' ? w - 46 : w - 36, ky = -h - RH - 9;
      snotak(P, -7, w + 6, -h - RH + 1, RH, seed);
      for (let y = ky; y <= -h - 6; y++) for (let x = kx; x < kx + 10; x++) P.px(x, y, (y - ky) % 4 === 3 ? 0xb8aea4 : x === kx ? TEGEL[3] : x === kx + 9 ? TEGEL[0] : ((x + ((y - ky) >> 2) * 2) % 5 === 0) ? 0xb8aea4 : TEGEL[2]);
      for (let x = kx - 1; x <= kx + 10; x++) { P.px(x, ky - 1, SNO[5]); P.px(x, ky - 2, x < kx + 6 ? SNO[5] : SNO[4]); P.px(x, ky, x < kx + 4 ? SNO[4] : SNO[3]); }
      for (let i = 0; i < 4; i++) { P.px(kx - 2 - i, -h - 6 - i + 2, SNO[5]); P.px(kx + 10 + i, -h - 6 - i + 2, SNO[3]); }
      knutar(P, -1, -h, -1); knutar(P, w, -h, -1);
      // dörren: plankdörr med Z-regel och ett hjärta som lyser inifrån
      for (let y = -32; y <= -1; y++) for (let x = dx; x < dx + dw; x++) { const pl = (x - dx) % 6; P.px(x, y, pl === 0 ? TIMMER[3] : pl === 5 ? TIMMER[0] : y < -30 ? TIMMER[2] : TIMMER[1]); }
      P.hl(dx, -33, dw, TIMMER[4]); P.vl(dx - 1, -33, 33, TIMMER[2]); P.vl(dx + dw, -33, 33, TIMMER[0]);
      for (const ry of [-26, -8]) P.hl(dx + 1, ry, dw - 2, TIMMER[3]);
      for (let i = 0; i < dw - 2; i++) P.px(dx + 1 + i, -9 - Math.round((i / (dw - 3)) * 16), TIMMER[3]);
      const hx = dx + (dw >> 1) - 1; for (const [i, j] of [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) P.px(hx + i, -22 + j, natt ? LJUS[3] : LJUS[2]);
      P.px(dx + dw - 4, -16, MASS[4]); P.px(dx + dw - 4, -15, MASS[2]);
      // verandan: trätrall, stolpar, räcke, förstukvistens tak och en trappa ner
      const vx0 = dx - (typ === 'varme' ? 15 : 12), vx1 = dx + dw + (typ === 'varme' ? 14 : 11);
      for (let y = 0; y <= 3; y++) for (let x = vx0; x <= vx1; x++) P.px(x, y, (x - vx0 < 3 || vx1 - x < 3) && y < 2 ? (x < cx ? SNO[5] : SNO[4]) : y % 2 === 0 ? TIMMER[4] : TIMMER[3]);
      P.hl(vx0, 4, vx1 - vx0 + 1, TIMMER[1]); P.hl(vx0, 5, vx1 - vx0 + 1, TIMMER[0]);
      for (let s = 0; s < 2; s++) { const y = 6 + s * 3, a = dx - 3 + s, b = dx + dw + 2 - s; P.hl(a, y, b - a + 1, TIMMER[4]); P.hl(a, y + 1, b - a + 1, TIMMER[2]); P.hl(a, y + 2, b - a + 1, TIMMER[0]); P.px(a - 1, y, SNO[5]); P.px(b + 1, y, SNO[4]); }
      for (const px of [vx0, vx1 - 2]) stolpe(P, px, -39, 3, TIMMER);
      for (const [a, b] of [[vx0 + 3, dx - 2], [dx + dw + 1, vx1 - 3]]) {
        for (let x = a; x <= b; x++) { P.px(x, -15, SNO[x < cx ? 5 : 4]); P.px(x, -14, TIMMER[4]); P.px(x, -13, TIMMER[2]); P.px(x, -2, TIMMER[2]); }
        for (let x = a + 1; x < b; x += 3) for (let y = -12; y <= -3; y++) { P.px(x, y, TIMMER[3]); P.px(x + 1, y, TIMMER[1]); }
      }
      snotak(P, vx0 - 4, vx1 + 4, -48, 7, seed + 4);
      // lyktan vid dörren
      const lx = dx + dw + 4; P.rect(lx, -31, 5, 1, JARN[2]); P.rect(lx, -30, 5, 6, JARN[1]); P.rect(lx + 1, -29, 3, 4, natt ? LJUS[3] : LJUS[2]); P.px(lx + 1, -29, 0xffffff); P.hl(lx - 1, -24, 7, JARN[2]); P.px(lx + 2, -32, JARN[3]);
      if (typ === 'varme') {
        fonster(P, 16, -h + 22, 22, 18, natt, [0x2a4a6a, 0x3a6088, 0x4e78a0, 0x6e94b8]); fonster(P, w - 40, -h + 22, 22, 18, natt, [0x2a4a6a, 0x3a6088, 0x4e78a0, 0x6e94b8]);
        P.rect(12, -h + 43, 30, 3, TIMMER[2]); P.hl(12, -h + 43, 30, TIMMER[4]); P.hl(12, -h + 45, 30, TIMMER[0]);
        for (let k = 0; k < 7; k++) { P.px(14 + k * 4, -h + 42, [0xe04848, 0xc03850, 0xf06a8a][k % 3]); P.px(15 + k * 4, -h + 41, [0xf06a8a, 0xe04848, 0xd83a6a][k % 3]); P.px(15 + k * 4, -h + 42, 0x3a6a3a); }   // blomlådan med vinterljung
        // vedtraven under vänstra fönstret: stockändar med årsringar och snö ovanpå
        for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
          const ox = 6 + c * 5 + (r & 1) * 2, oy = -3 - r * 4;
          if (ox > 40) continue;
          for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { if (Math.abs(i) === 2 && j !== 0) continue; P.px(ox + i, oy + j, Math.abs(i) === 2 || Math.abs(j) === 1 && Math.abs(i) === 1 ? TIMMER[1] : i === 0 && j === 0 ? TIMMER[3] : 0xe0b070); }
        }
        for (let x = 4; x <= 42; x++) { P.px(x, -19, SNO[x < 24 ? 5 : 4]); if (hash(x >> 1, 1, 61) > 0.4) P.px(x, -20, SNO[5]); }
        // skidor lutade mot väggen
        for (const [sx, c] of [[106, ROD], [110, BLA]]) for (let i = 0; i < 30; i++) { const x = sx + Math.round(i / 10); P.px(x, -1 - i, i > 27 ? c[3] : c[2]); P.px(x + 1, -1 - i, c[1]); }
        const s = $t('VÄRMESTUGAN'), tw = textW(SMALL, s); P.rect(cx - (tw >> 1) - 5, -h + 4, tw + 10, 10, 0xf4f1ea); P.box(cx - (tw >> 1) - 5, -h + 4, tw + 10, 10, 0x8a3a2a); P.hl(cx - (tw >> 1) - 4, -h + 5, tw + 8, 0xfffdf7); text(P, SMALL, s, cx - (tw >> 1), -h + 6, 0x8a3a2a);
        P.hl(cx - (tw >> 1) - 5, -h + 3, tw + 10, SNO[5]);
        const sp = (x, y, rows, pal) => rows.forEach((rr, j) => { for (let i = 0; i < rr.length; i++) if (pal[rr[i]]) P.px(x + i, y + j, pal[rr[i]]); });
        sp(cx - (tw >> 1) - 15, -h + 4, ['..k..', '.kKk.', 'kKKKk', '.kKk.', '..k..', '..j..'], { k: MASS[2], K: MASS[4], j: JARN[2] });   // en liten lykta
        P.rect(w - 24, -14, 10, 14, 0xf4f1ea); P.rect(w - 23, -13, 8, 12, 0x8a3a2a); P.hl(w - 23, -13, 8, 0xa84a3a); text(P, SMALL, '!', w - 20, -11, 0xf4f1ea);   // skylt: varm choklad
        P.vl(w - 25, -14, 15, TIMMER[3]); P.vl(w - 14, -14, 15, TIMMER[1]); P.hl(w - 24, -15, 10, SNO[5]);
      } else {
        for (let k = 0; k < 4; k++) { const c = [ROD, BLA, GUL, [0x1e5a2c, 0x2e7a3e, 0x46a35a, 0x8ad89a]][k], x = 12 + k * 7; for (let y = -h + 17; y <= -h + 50; y++) { P.px(x, y, c[2]); P.px(x + 1, y, c[1]); } P.px(x, -h + 16, c[3]); P.px(x + 1, -h + 15, c[3]); P.px(x, -h + 30, JARN[2]); P.px(x + 1, -h + 30, JARN[1]); P.px(x, -h + 31, JARN[3]); }   // skidor på väggen med uppböjda spetsar och bindningar
        for (let k = 0; k < 2; k++) { const x = w - 44 + k * 18, y = -h + 22; P.rect(x, y, 14, 6, ROD[2]); P.hl(x, y, 14, ROD[3]); P.hl(x, y + 5, 14, ROD[1]); P.vl(x + 13, y, 6, ROD[0]); P.rect(x - 1, y + 6, 16, 2, TIMMER[2]); P.hl(x - 1, y + 6, 16, TIMMER[4]); }   // pulkor på hyllan
        P.rect(w - 40, -h + 40, 30, 2, TIMMER[1]); P.hl(w - 40, -h + 40, 30, TIMMER[4]); for (let k = 0; k < 5; k++) { const c = [JARN, ROD, BLA, JARN, GUL][k]; P.rect(w - 38 + k * 6, -h + 34, 3, 6, c[1]); P.vl(w - 38 + k * 6, -h + 34, 6, c[2] ?? c[3]); P.px(w - 38 + k * 6, -h + 34, c[3]); }   // pjäxor på hyllan
        // skidstället utanför (höger) och pulkorna i en trave (vänster)
        for (let x = 80; x <= 104; x++) { P.px(x, -14, TIMMER[4]); P.px(x, -13, TIMMER[2]); P.px(x, -15, SNO[5]); }
        for (const px of [80, 102]) for (let y = -16; y <= 1; y++) { P.px(px, y, TIMMER[3]); P.px(px + 1, y, TIMMER[1]); }
        for (let k = 0; k < 6; k++) { const c = [ROD, BLA, GUL, ROD, [0x1e5a2c, 0x2e7a3e, 0x46a35a, 0x8ad89a], BLA][k], x = 83 + k * 3; for (let y = -26 + (k & 1) * 2; y <= 0; y++) P.px(x, y, y < -24 + (k & 1) * 2 ? c[3] : c[2]); P.px(x + 1, -10, JARN[2]); }
        for (let k = 0; k < 3; k++) { const y = -3 - k * 4; P.rect(4 + k, y, 24, 3, ROD[2]); P.hl(4 + k, y, 24, ROD[3]); P.hl(4 + k, y + 2, 24, ROD[1]); P.px(3 + k, y + 1, ROD[2]); }
        for (let x = 6; x <= 30; x++) P.px(x, -15, SNO[x < 18 ? 5 : 4]);
        const s = $t('SKIDUTHYRNING'), tw = textW(SMALL, s); P.rect(cx - (tw >> 1) - 5, -h + 4, tw + 10, 10, 0x2a5aa8); P.box(cx - (tw >> 1) - 5, -h + 4, tw + 10, 10, 0xf4f1ea); P.hl(cx - (tw >> 1) - 4, -h + 5, tw + 8, 0x4a7ad0); text(P, SMALL, s, cx - (tw >> 1), -h + 6, 0xf4f1ea);
        P.hl(cx - (tw >> 1) - 5, -h + 3, tw + 10, SNO[5]);
      }
    } else {
      const RH = 16;
      for (let y = -h; y <= -1; y++) for (let x = 0; x < w; x++) { const b = x % 7; P.px(x, y, b === 0 ? FALU[4] : b === 6 ? FALU[0] : b === 5 ? FALU[2] : hash(x >> 1, y >> 3, 4) > 0.8 ? FALU[2] : FALU[3]); }   // stående panel
      for (const [a, c] of [[0, [VIT[4], VIT[3], VIT[2]]], [w - 3, [VIT[3], VIT[2], VIT[1]]]]) for (let y = -h; y <= -1; y++) for (let i = 0; i < 3; i++) P.px(a + i, y, c[i]);   // vita knutbrädor
      snotak(P, -6, w + 5, -h - RH + 1, RH, seed);
      P.rect(cx - 10, -h + 14, 20, 20, 0xf4f1ea); P.hl(cx - 10, -h + 14, 20, 0xfffdf7); P.hl(cx - 10, -h + 33, 20, VIT[1]); P.rect(cx - 3, -h + 16, 6, 16, ROD[2]); P.rect(cx - 8, -h + 21, 16, 6, ROD[2]); P.vl(cx - 3, -h + 16, 16, ROD[3]); P.hl(cx - 8, -h + 21, 16, ROD[3]);   // vita korset
      fonster(P, 10, -h + 30, 14, 12, natt); fonster(P, w - 24, -h + 30, 14, 12, natt);
      for (let y = -28; y <= -1; y++) for (let x = dx; x < dx + dw; x++) P.px(x, y, x - dx < 2 || dx + dw - x <= 2 || y < -26 ? VIT[x - dx < 2 || y < -26 ? 4 : 2] : (x - dx) % 5 === 2 ? JARN[1] : JARN[2]);
      P.px(dx + dw - 5, -14, MASS[4]); P.px(dx + dw - 5, -13, MASS[2]);
      snotak(P, dx - 5, dx + dw + 4, -36, 5, seed + 4);
      const s = $t('SKIDPATRULLEN'), tw = textW(SMALL, s); P.rect(cx - (tw >> 1) - 4, -h + 38, tw + 8, 9, 0xf4f1ea); P.hl(cx - (tw >> 1) - 4, -h + 46, tw + 8, VIT[1]); text(P, SMALL, s, cx - (tw >> 1), -h + 40, ROD[2]);
      P.vl(w - 6, -h - 34, 22, JARN[2]); P.vl(w - 7, -h - 34, 22, JARN[3]); P.px(w - 6, -h - 35, MASS[4]);
      P.rect(w - 5, -h - 33, 10, 7, GUL[2]); P.hl(w - 5, -h - 33, 10, GUL[3]); P.vl(w + 4, -h - 33, 7, GUL[1]); P.rect(w - 5, -h - 30, 10, 2, JARN[1]);   // flaggan
      // akjan (räddningspulkan) mot väggen och ett par korsade skidor
      for (let y = -21; y <= -1; y++) for (let x = w - 22; x <= w - 9; x++) { const e = Math.abs(x - (w - 15.5)) / 7 + Math.max(0, (-16 - y) / 5); if (e > 1) continue; P.px(x, y, e > 0.82 ? (x < w - 15 ? ORANGE[3] : ORANGE[0]) : x < w - 16 ? ORANGE[2] : ORANGE[1]); }
      P.hl(w - 19, -11, 8, JARN[2]); P.hl(w - 19, -5, 8, JARN[2]);
      for (let i = 0; i < 21; i++) { P.px(8 + Math.round(i * 0.6), -1 - i, ROD[2]); P.px(9 + Math.round(i * 0.6), -1 - i, ROD[1]); P.px(24 - Math.round(i * 0.6), -1 - i, BLA[2]); P.px(25 - Math.round(i * 0.6), -1 - i, BLA[1]); }
      for (let x = -2; x <= w + 1; x++) if (hash(x >> 1, 2, 62) > 0.35) P.px(x, -1, x < cx ? SNO[5] : SNO[4]);   // snö som blåst mot väggen
    }
    kontur(P);
    husSkugga(P, -2, w + 2, 9);
  });
}
export function ritaStuga(ctx, H, typ, natt) { put(ctx, stugBild(H, typ, natt), H.x + 10, H.y + 4); }
export function ritaRok(ctx, x, y, t) { for (let k = 0; k < 6; k++) { const u = ((t * 0.3 + k / 6) % 1); R(ctx, `rgba(220,226,236,${(0.6 * (1 - u)).toFixed(2)})`, x + Math.round(Math.sin(u * 5 + k) * 5) + u * 10, y - u * 40, 3 + Math.round(u * 5), 2); } }

// ---------- liften ----------
// stationen: betongsockel, korrugerad plåt, manöverhyttens fönster, snötak, bullhjulet ovanpå och trissorna där linan går
export function ritaLiftstation(ctx, x, y, topp, natt) {
  put(ctx, bild('liftst|' + topp + natt, 96, 92, 46, 84, (P) => {
    for (let yy = -6; yy <= 0; yy++) for (let xx = -24; xx <= 23; xx++) P.px(xx, yy, yy === -6 ? BETONG[3] : xx === 23 ? BETONG[0] : hash(xx >> 1, yy, 71) > 0.85 ? BETONG[1] : BETONG[2]);
    for (let yy = -38; yy <= -7; yy++) for (let xx = -20; xx <= 19; xx++) P.px(xx, yy, xx === -20 ? STAL[4] : xx === 19 ? STAL[0] : (xx & 1) ? STAL[2] : STAL[3]);   // korrugerad plåt
    const s = topp ? $t('TOPPEN') : $t('DALSTATIONEN'), tw = textW(SMALL, s);
    P.rect(-(tw >> 1) - 3, -36, tw + 6, 9, 0xf4f1ea); P.hl(-(tw >> 1) - 3, -28, tw + 6, VIT[1]); text(P, SMALL, s, -(tw >> 1), -34, 0x2a5aa8);
    P.rect(-10, -24, 20, 14, VIT[3]); P.vl(-10, -24, 14, VIT[4]);
    for (let yy = -23; yy <= -12; yy++) for (let xx = -9; xx <= 8; xx++) P.px(xx, yy, natt ? (yy < -18 ? LJUS[3] : LJUS[2]) : (xx - yy) % 7 === 0 || (xx - yy) % 7 === 1 ? 0xc8dcf0 : yy < -18 ? 0x8ab4d8 : 0x6a94c0);
    P.vl(0, -23, 12, VIT[3]); P.hl(-11, -10, 22, VIT[2]); P.hl(-11, -9, 22, SNO[5]);
    snotak(P, -27, 26, -46, 7, topp ? 8 : 9);
    // bullhjulet (sett snett ovanifrån) på en pelare, trissorna överst där linan kommer in
    for (let yy = -46; yy <= -40; yy++) for (let xx = -2; xx <= 1; xx++) P.px(xx, yy, xx === -2 ? STAL[3] : xx === 1 ? STAL[0] : STAL[1]);
    for (let yy = -53; yy <= -45; yy++) for (let xx = -16; xx <= 16; xx++) {
      const t = Math.hypot(xx / 16, (yy + 49) / 4.3);
      if (t >= 1) continue;
      P.px(xx, yy, t > 0.78 ? (yy < -49 ? STAL[4] : STAL[1]) : t > 0.6 ? JARN[1] : (Math.abs(xx) % 5 === 0 || yy === -49) ? STAL[2] : JARN[0]);
    }
    for (let yy = -63; yy <= -52; yy++) { P.px(-1, yy, STAL[3]); P.px(0, yy, STAL[1]); }
    for (let xx = -11; xx <= 10; xx++) { P.px(xx, -65, SNO[5]); P.px(xx, -64, STAL[3]); P.px(xx, -63, STAL[1]); }
    for (const sx of [-6, 6]) { P.rect(sx - 2, -62, 4, 2, JARN[2]); P.hl(sx - 2, -62, 4, STAL[3]); }
    kontur(P);
    markskugga(P, 6, 1, 32, 4.5, 0.32);
  }), x, y);
}
export function ritaLiftstolpe(ctx, x, y) {
  put(ctx, bild('liftstolpe', 36, 84, 17, 78, (P) => {
    for (let yy = -3; yy <= 0; yy++) for (let xx = -4; xx <= 4; xx++) P.px(xx, yy, yy === -3 ? SNO[5] : xx === 4 ? BETONG[0] : BETONG[2]);
    for (let yy = -70; yy <= -4; yy++) {
      const half = yy > -30 ? 3 : 2;
      for (let xx = -half; xx < half; xx++) P.px(xx, yy, xx === -half ? STAL[4] : xx === half - 1 ? STAL[0] : (yy % 14 === 0 ? STAL[1] : STAL[2]));
      if (yy % 3 === 0 && yy < -8) { P.px(half, yy, STAL[1]); P.px(half + 1, yy, STAL[2]); }   // stegen
    }
    for (let yy = -70; yy < -8; yy++) P.px(half2(yy) + 2, yy, STAL[1]);
    for (let xx = -12; xx <= 12; xx++) { P.px(xx, -73, SNO[5]); P.px(xx, -72, STAL[3]); P.px(xx, -71, STAL[2]); P.px(xx, -70, STAL[0]); }
    for (const sx of [-6, 6]) { for (let yy = -69; yy <= -65; yy++) P.px(sx, yy, STAL[1]); P.rect(sx - 3, -64, 7, 2, JARN[2]); P.hl(sx - 3, -64, 7, STAL[3]); }   // trissorna
    kontur(P);
    markskugga(P, 7, 1, 13, 3, 0.3);
  }), x, y);
}
const half2 = (yy) => (yy > -30 ? 3 : 2);
export function ritaLina(ctx, x0, y0, x1, y1) { ctx.strokeStyle = '#2a2a32'; ctx.lineWidth = 1; for (const d of [-6, 6]) { ctx.beginPath(); ctx.moveTo(x0 + d, y0 - 62); ctx.lineTo(x1 + d, y1 - 62); ctx.stroke(); } }
// en liftstol på linan: stång, säte, skyddsbygel; rider = { look, dir } ritas av scenen
export function ritaStol(ctx, x, y, upp) {
  R(ctx, '#3a3e4c', x, y - 62, 1, 22); R(ctx, '#8e9ab0', x - 1, y - 62, 1, 3);
  R(ctx, '#d8343c', x - 7, y - 40, 15, 3); R(ctx, '#f07a7a', x - 7, y - 40, 15, 1); R(ctx, '#a8282e', x - 7, y - 37, 15, 2); R(ctx, '#7a1a22', x + 7, y - 39, 1, 3);
  R(ctx, '#d8343c', x - 7, y - 50, 2, 10); R(ctx, '#f07a7a', x - 7, y - 50, 1, 10); R(ctx, '#d8343c', x + 6, y - 50, 2, 10); R(ctx, '#a8282e', x + 7, y - 50, 1, 10);
  R(ctx, '#8e9ab0', x - 8, y - 46, 17, 1); R(ctx, '#545e72', x - 8, y - 45, 17, 1);
  void upp;
}
// ---------- backen ----------
export function ritaPort(ctx, x, y, rod) {
  put(ctx, bild('port|' + rod, 48, 32, 22, 26, (P) => {
    const c = rod ? ROD : BLA;
    for (const dx of [-13, 13]) {
      for (let yy = -22; yy <= 0; yy++) P.px(dx, yy, yy < -20 ? JARN[3] : JARN[2]);
      for (let j = 0; j < 9; j++) for (let i = 1; i <= 9; i++) {
        if (j > 6 && i > 5) continue;
        if (j === 8 && i > 3) continue;
        P.px(dx + i, -22 + j, j === 0 || i === 1 ? c[3] : i === 9 || (j >= 6 && i === 5) ? c[0] : i === 5 && j < 6 ? c[1] : c[2]);
      }
      for (let i = -2; i <= 2; i++) P.px(dx + i, 1, i < 0 ? SNO[5] : SNO[3]); P.px(dx, 0, SNO[4]);
    }
    kontur(P);
    for (const dx of [-13, 13]) markskugga(P, dx + 3, 1.5, 5, 2, 0.26);
  }), x, y);
}
export function ritaSnogubbe(ctx, t) {
  const { x, y } = SNOGUBBE;
  put(ctx, bild('snogubbe', 40, 58, 20, 51, (P) => {
    const klot = (cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r - 1; i <= r + 1; i++) { const t2 = Math.hypot(i / (r + 0.5), j / (r + 0.4)); if (t2 >= 1) continue; const l = -(i / r) * 0.55 - (j / r) * 0.75; P.px(i, cy + j, t2 > 0.84 && l < -0.1 ? SNO[1] : l > 0.55 ? SNO[5] : l > 0.05 ? SNO[4] : l > -0.45 ? SNO[3] : SNO[2]); } };
    klot(-9, 9); klot(-24, 7); klot(-35, 5);
    const hatt = [0x22263a, 0x323854, 0x4a5272];
    P.rect(-6, -42, 12, 2, hatt[1]); P.hl(-6, -42, 12, hatt[2]); P.rect(-4, -48, 8, 6, hatt[1]); P.vl(-4, -48, 6, hatt[2]); P.vl(3, -48, 6, hatt[0]); P.hl(-4, -44, 8, ROD[2]);
    for (const [i, j] of [[-2, -36], [2, -36], [-1, -32], [1, -32], [0, -31]]) P.px(i, j, 0x2a2832);
    P.px(0, -34, ORANGE[3]); P.px(1, -34, ORANGE[2]); P.px(2, -34, ORANGE[2]); P.px(3, -34, ORANGE[1]); P.px(1, -33, ORANGE[1]);
    for (let j = 0; j < 3; j++) { P.px(0, -27 + j * 4, 0x2a2832); P.px(-1, -28 + j * 4, SNO[5]); }
    P.rect(-7, -30, 14, 3, ROD[2]); P.hl(-7, -30, 14, ROD[3]); P.hl(-7, -28, 14, ROD[1]); P.rect(5, -28, 3, 8, ROD[2]); P.vl(7, -28, 8, ROD[1]); P.px(5, -21, ROD[3]); P.px(7, -21, ROD[3]);
    for (let i = 0; i < 9; i++) P.px(-10 - i, -24 + Math.round(i * 0.4), i === 6 ? TIMMER[0] : TIMMER[1]); P.px(-16, -24, TIMMER[1]);
    for (let i = 0; i < 9; i++) P.px(10 + i, -26 - Math.round(i * 0.4), TIMMER[1]); P.px(17, -30, TIMMER[1]);
    kontur(P);
    markskugga(P, 4, 1, 13, 3.2, 0.32);
  }), x, y);
  void t;
}
// glöden runt elden: tre kvantiserade ringar (ingen mjuk gradient)
const GLOD = new Map();
function glod(r) { if (GLOD.has(r)) return GLOD.get(r); const P = new Pix(r * 2 + 2, r * 2 + 2, -r - 1, -r - 1); P.ell(0, 0, r, r * 0.85, 0xffa040, 0.32, 3); const c = P.flush(); GLOD.set(r, c); return c; }
export function ritaEld(ctx, t) {
  const { x, y } = ELD;
  for (const [dx, dy, w] of [[-8, -2, 9], [0, -3, 10], [6, -1, 8]]) { ctx.fillStyle = '#4a2e18'; ctx.fillRect(x + dx - (w >> 1), y + dy, w, 3); ctx.fillStyle = '#8e5e32'; ctx.fillRect(x + dx - (w >> 1), y + dy, w, 1); ctx.fillStyle = '#e0b070'; ctx.fillRect(x + dx - (w >> 1), y + dy, 1, 2); }
  for (let k = 0; k < 7; k++) { const ph = t * 7 + k * 1.3, h = 5 + Math.round(Math.sin(ph) * 2.5 + Math.sin(ph * 2.3) * 1.5), fx = x - 7 + k * 2; for (let j = 0; j < h; j++) R(ctx, j < h - 3 ? '#ffe060' : j < h - 1 ? '#ff8a20' : '#d83a1a', fx, y - 4 - j, 2, 1); }
  if (Math.floor(t * 9) % 4 === 0) R(ctx, '#fff0a0', x - 3 + (Math.floor(t * 5) % 6), y - 16 - (Math.floor(t * 3) % 5), 1, 1);
  ctx.drawImage(glod(36), x - 37, y - 6 - 37);
}
export function ritaSnokanon(ctx, x, y, t) {
  put(ctx, bild('snokanon', 40, 40, 16, 34, (P) => {
    for (let yy = -8; yy <= -1; yy++) for (let xx = -8; xx <= 7; xx++) P.px(xx, yy, yy === -8 ? GUL[3] : xx === -8 ? GUL[3] : xx === 7 || yy === -1 ? GUL[0] : GUL[2]);
    for (const wx of [-7, 4]) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) P.px(wx + i, -3 + j, (i === 0 || j === 0) ? JARN[2] : JARN[0]); P.px(wx + 1, -2, STAL[3]); }
    P.rect(-4, -14, 8, 6, JARN[2]); P.vl(-4, -14, 6, JARN[3]);
    for (let i = 0; i < 14; i++) { const xx = 2 + Math.round(i * 0.7); P.hl(xx, -14 - i, 6, STAL[2]); P.px(xx, -14 - i, STAL[4]); P.px(xx + 5, -14 - i, STAL[0]); }
    P.rect(10, -29, 9, 4, JARN[2]); P.hl(10, -29, 9, JARN[3]); for (let i = 0; i < 9; i++) P.px(10 + i, -30, SNO[5]);
    for (let i = -8; i <= 7; i++) P.px(i, -9, SNO[i < 0 ? 5 : 4]);
    kontur(P);
    markskugga(P, 3, 1, 12, 3, 0.3);
  }), x, y);
  for (let k = 0; k < 10; k++) { const u = ((t * 1.3 + k / 10) % 1); ctx.fillStyle = `rgba(255,255,255,${(0.8 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(x + 14 + u * 36 + Math.sin(k) * 3), Math.round(y - 30 - u * 18 + k * 1.5 + u * u * 20), 2, 2); }
}
// granen: snöig gran med våningar (snokit.js); s = storlek (1 = 40 px barr)
const GRANB = new Map();
export function ritaGran(ctx, x, y, s = 1) {
  const seed = Math.floor(hash(x, y, 63) * 4), H = Math.round(40 * s), Rr = Math.round(15 * s), key = `${H}|${Rr}|${seed}`;
  let b = GRANB.get(key);
  if (!b) { const P = granPix(H, Rr, seed + 10); b = { img: P.flush(), ax: -P.ox, ay: -P.oy }; GRANB.set(key, b); }
  put(ctx, b, x, y);
}
export function ritaSten(ctx, x, y) {
  put(ctx, bild('sten', 34, 22, 15, 16, (P) => {
    for (let yy = -12; yy <= 0; yy++) for (let xx = -11; xx <= 11; xx++) {
      const u = (yy + 12) / 12, half = 6 + u * 5 + (hash(xx >> 2, 1, 5) - 0.5) * 2;
      if (Math.abs(xx) > half) continue;
      const l = -(xx / half) * 0.6 - (1 - u) * 0.5;
      P.px(xx, yy, l > 0.25 ? STENR[4] : l > -0.1 ? STENR[3] : l > -0.5 ? STENR[2] : STENR[1]);
      if (hash(xx >> 1, yy >> 1, 6) > 0.88) P.px(xx, yy, STENR[1]);
    }
    for (let xx = -7; xx <= 7; xx++) { P.px(xx, -12, xx < 2 ? SNO[5] : SNO[4]); P.px(xx, -11, xx < 0 ? SNO[5] : SNO[3]); if (Math.abs(xx) < 5) P.px(xx, -13, SNO[5]); }
    for (let xx = -13; xx <= 13; xx++) if (hash(xx, 3, 7) > 0.3) P.px(xx, 0, xx < 0 ? SNO[5] : SNO[4]);
    kontur(P);
    markskugga(P, 5, 1, 13, 3, 0.3);
  }), x, y);
}
// en skylt på stolpe: stolpen (ljus vänsterkant), tavlan med kant i en mörkare ton och snö på överkanten
function skyltBild(key, w, hT, stolpH, bg, kant, lyft = 2) {
  return bild(key, w + 12, hT + stolpH + 10, (w >> 1) + 6, hT + stolpH + 5, (P) => {
    for (let yy = -stolpH; yy <= 0; yy++) { P.px(-1, yy, TIMMER[4]); P.px(0, yy, TIMMER[2]); P.px(1, yy, TIMMER[0]); }
    const x0 = -(w >> 1), y0 = -stolpH - hT + lyft;
    P.rect(x0, y0, w, hT, bg); P.hl(x0, y0, w, kant); P.hl(x0, y0 + hT - 1, w, kant); P.hl(x0 + 1, y0 + 1, w - 2, mix(bg, 0xffffff, 0.5));
    P.vl(x0, y0, hT, mix(kant, 0xffffff, 0.2)); P.vl(x0 + w - 1, y0, hT, mul(kant, 0.75));
    for (let xx = x0 - 1; xx <= x0 + w; xx++) { P.px(xx, y0 - 1, xx < 0 ? SNO[5] : SNO[4]); if (hash(xx >> 1, 1, 64) > 0.45) P.px(xx, y0 - 2, SNO[5]); }
    for (let xx = -3; xx <= 3; xx++) P.px(xx, 1, xx < 0 ? SNO[5] : SNO[3]);
    kontur(P);
    markskugga(P, 4, 1.5, 8, 2.4, 0.3);
  });
}
export function ritaToppskylt(ctx) {
  const { x, y } = TOPPSKYLT, s = $t('UTSIKTEN'), w = textW(SMALL, s) + 14;
  put(ctx, skyltBild('toppskylt|' + w, w, 13, 24, 0xf4f1ea, 0x8a3a2a, 1), x, y);
  ctxText(ctx, SMALL, s, x - (w >> 1) + 7, y - 33, '#8a3a2a'); R(ctx, '#8a3a2a', x + (w >> 1), y - 32, 5, 5); R(ctx, '#f4f1ea', x + (w >> 1) + 1, y - 31, 3, 3);
}
export function ritaSkylt(ctx) {
  const { x, y } = SKYLT, s1 = $t('SKIDBACKEN'), s2 = OPPETTEXT(), w = Math.max(textW(SMALL, s1), textW(SMALL, s2)) + 10;
  put(ctx, skyltBild('skylt|' + w, w, 20, 26, 0xf4ecd8, 0x2a5aa8), x, y);
  ctxText(ctx, SMALL, s1, x - (w >> 1) + 5, y - 41, '#2a5aa8'); ctxText(ctx, SMALL, s2, x - (w >> 1) + 5, y - 33, '#5a4632');
}
export function ritaHallplats(ctx) {
  const { x, y } = HALLPLATS;
  put(ctx, bild('hallplats', 30, 48, 12, 42, (P) => {
    for (let yy = -26; yy <= 0; yy++) { P.px(0, yy, STAL[3]); P.px(1, yy, STAL[1]); }
    P.rect(-6, -34, 14, 9, BLA[1]); P.hl(-6, -34, 14, BLA[3]); P.vl(7, -34, 9, BLA[0]); P.rect(-5, -33, 12, 7, 0xf4ecd8); P.hl(-5, -33, 12, 0xfffdf7);
    P.hl(-3, -31, 8, BLA[1]); P.hl(-3, -29, 6, BLA[1]); P.hl(-3, -28, 8, BLA[1]); P.px(-2, -27, JARN[1]); P.px(3, -27, JARN[1]);
    P.hl(-7, -36, 16, SNO[5]); P.hl(-7, -35, 16, SNO[4]);
    for (let xx = -3; xx <= 4; xx++) P.px(xx, 1, xx < 1 ? SNO[5] : SNO[3]);
    kontur(P);
    markskugga(P, 4, 1.5, 8, 2.4, 0.3);
  }), x, y);
}
// skidor och pulka under åkaren
export function ritaSkidor(ctx, x, y, styr = 0, bar = false) {
  if (bar) { R(ctx, '#d8343c', x + 4, y - 30, 2, 34); R(ctx, '#f07a7a', x + 4, y - 30, 1, 34); R(ctx, '#d8343c', x + 7, y - 28, 2, 34); R(ctx, '#a8282e', x + 8, y - 28, 1, 34); return; }
  const dx = styr * 3;
  R(ctx, '#d8343c', x - 5 - dx, y - 6, 2, 12); R(ctx, '#d8343c', x + 3 - dx, y - 6, 2, 12); R(ctx, '#f07a7a', x - 5 - dx, y - 6, 2, 1); R(ctx, '#f07a7a', x + 3 - dx, y - 6, 2, 1); R(ctx, '#3a3a42', x - 6 - dx, y + 6, 4, 1); R(ctx, '#3a3a42', x + 2 - dx, y + 6, 4, 1);
  R(ctx, '#8a8a94', x - 9, y - 10, 1, 12); R(ctx, '#8a8a94', x + 9, y - 10, 1, 12);   // stavarna
}
export function ritaPulka(ctx, x, y, bar = false) {
  if (bar) { R(ctx, '#d8343c', x + 5, y - 28, 6, 14); R(ctx, '#f07a7a', x + 5, y - 28, 6, 1); R(ctx, '#8a5a30', x + 4, y - 14, 8, 2); return; }
  R(ctx, 'rgba(38,56,110,.22)', x - 8, y, 20, 2); R(ctx, '#d8343c', x - 9, y - 7, 18, 6); R(ctx, '#f07a7a', x - 9, y - 7, 18, 1); R(ctx, '#a8282e', x - 9, y - 2, 18, 1); R(ctx, '#8a5a30', x - 11, y - 1, 22, 2); R(ctx, '#8a5a30', x + 9, y - 9, 2, 8); R(ctx, '#f4f1ea', x - 6, y - 10, 1, 3); R(ctx, '#f4f1ea', x - 12, y - 12, 7, 1);
}
export function ritaSnorok(ctx, x, y, t) { for (let k = 0; k < 6; k++) { const u = (t * 2 + k / 6) % 1; ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(x - 6 + k * 2 + Math.sin(k) * 2), Math.round(y - 2 - u * 10), 2, 2); } }
export function ritaUtsikt(ctx, cx, VW, N) { void cx; void VW; void N; }
export const _p = { put, bild, LIFT, VARMESTUGA, UTHYRNING, TOPPSTUGA };
// penslarna och paletterna för Liftvärdens kur (js/jobs/jobb-lift.js)
export const PENSLAR = { stockvagg, knutar, snotak, fonster, stolpe, TIMMER, VIT, STAL, JARN, ROD, BLA, LJUS };
