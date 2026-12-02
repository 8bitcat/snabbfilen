// 🐾 PET MODE – fler saker: sma (Smådjur) och fagel (Fågel). Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { Duk, mix, mul, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';

const MORK = 0x2a1c18, LJUSGRN = 0x7cc850, REPF = 0xd8c8a0;
// ett runt hål rakt igenom (genomskinligt)
const hal = (D, cx, cy, rx, ry) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.3), dy = (y - cy) / (ry + 0.3); if (dx * dx + dy * dy <= 1) D.del(x, y, 1, 1); } };
// en lutad oval (k = lutning per pixel i x-led)
const skev = (D, cx, cy, rx, ry, k, c) => { for (let y = Math.floor(-ry); y <= Math.ceil(ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.3), dy = y / (ry + 0.3); if (dx * dx + dy * dy <= 1) D.p(x, cy + y + (x - cx) * k, c); } };

export const FORMER_C = {
  // ------------------------------------------------------------ smådjur
  c_tefat: [20, 14, (D, o, f) => {
    const c = o.c ?? TURK;
    D.rr(5, 12, 10, 2, GRA2); D.r(9, 7, 2, 5, GRA);
    skev(D, 9.5, 6, 9.5, 3, -0.2, mul(c, 0.7)); skev(D, 9.5, 5, 9.2, 2.6, -0.2, c); skev(D, 9.5, 5, 6, 1.5, -0.2, mix(c, 0xffffff, 0.5)); skev(D, 9.5, 5, 2.4, 0.5, -0.2, c);
    D.p(9, 5, SV); D.p(10, 5, SV);
    for (const x of f ? [2, 7, 12, 17] : [4, 9, 14]) D.p(x, 7 - Math.round((x - 9.5) * 0.2) + (Math.abs(x - 9.5) > 6 ? -1 : 0), VIT);
  }, { fr: 2 }],
  c_hangkoj: [18, 11, (D, o) => {
    const c = o.c ?? ORA;
    D.r(0, 1, 2, 9, TRA2); D.r(16, 1, 2, 9, TRA2); D.r(0, 10, 4, 1, TRA3); D.r(14, 10, 4, 1, TRA3);
    for (let x = 2; x < 16; x++) { const y = 3 + Math.round(3 * (1 - ((x - 8.5) / 7) ** 2)); D.r(x, y, 1, 2, (x >> 1) % 2 ? c : o.c2 ?? VIT); }
  }],
  c_svamphus: [16, 16, (D, o) => {
    const c = o.c ?? ROD;
    D.e(7.5, 8, 7.5, 7.5, c); D.del(0, 9, 16, 7); D.r(1, 8, 14, 1, mul(c, 0.7));
    D.r(4, 9, 8, 7, 0xf0e6d0); D.r(4, 9, 8, 1, 0xd8ccb0);
    D.e(4, 4, 1, 1, VIT); D.e(10, 3, 1.2, 1.2, VIT); D.p(7, 6, VIT); D.p(13, 6, VIT); D.p(2, 7, VIT); D.p(7, 1, VIT);
    D.rr(6, 11, 4, 5, TRA3); D.p(8, 13, GULD);
  }],
  c_pepparkak: [18, 17, (D) => {
    const b = 0xa8642c, t = 0x8c4a20;
    D.r(2, 8, 14, 9, b); D.tri(0, 8, 17, 8, 8, 0, t); D.tri(0, 8, 17, 8, 9, 0, t);
    D.l(8, 0, 0, 8, VIT); D.l(9, 0, 17, 8, VIT); D.r(1, 8, 16, 1, VIT); for (let x = 2; x < 16; x += 2) D.p(x, 9, VIT);
    D.p(8, 3, ROD); D.p(9, 3, ROD); D.p(6, 6, GRN); D.p(11, 6, GUL); D.p(8, 6, ROSA);
    D.rr(7, 11, 4, 6, 0x4a2a16); D.p(9, 14, VIT); D.r(3, 11, 2, 2, VIT); D.r(13, 11, 2, 2, VIT); D.p(4, 15, ROD); D.p(13, 15, GRN);
  }],
  c_rutsch: [24, 15, (D, o) => {
    const c = o.c ?? ROD;
    D.r(1, 3, 1, 12, TRA2); D.r(6, 3, 1, 12, TRA2); for (let y = 6; y < 15; y += 3) D.r(2, y, 4, 1, TRA3);
    D.r(13, 9, 1, 6, TRA2);
    for (let x = 7; x < 22; x++) { const y = 3 + Math.round((x - 7) * 10 / 15); D.r(x, y, 1, 2, c); D.p(x, y - 1, mix(c, 0xffffff, 0.5)); }
    D.r(21, 13, 3, 2, c); D.r(0, 3, 8, 2, TRA); D.r(0, 0, 1, 3, GUL); D.r(7, 0, 1, 3, GUL);
  }],
  c_gungbrada: [20, 9, (D, o) => {
    const c = o.c ?? BLA;
    D.tri(7, 8, 12, 8, 9, 4, TRA3); D.tri(7, 8, 12, 8, 10, 4, TRA3);
    for (let x = 0; x < 20; x++) { const y = 6 - Math.round(x * 4 / 19); D.r(x, y, 1, 2, c); }
    D.r(2, 3, 1, 3, GUL); D.r(1, 3, 3, 1, GUL); D.r(17, 0, 1, 3, GUL); D.r(16, 0, 3, 1, GUL);
  }],
  c_grasbo: [15, 10, (D, o) => {
    const c = o.c ?? 0x8cb04a;
    D.e(7, 9, 7, 8.4, c);
    for (let y = 2; y < 10; y += 2) for (let x = 0; x < 15; x++) if (D.g(x, y) >= 0 && (x + y) % 3) D.p(x, y, mul(c, 0.8));
    D.l(2, 4, 6, 1, HALM); D.l(8, 1, 12, 4, HALM); D.l(1, 8, 3, 5, HALM); D.l(13, 8, 11, 5, HALM);
    D.e(7, 9, 3, 4.2, 0x2a2a18); D.p(6, 0, HALM); D.p(9, 0, c);
  }],
  c_hoboll: [10, 10, (D) => {
    D.e(4.5, 5, 4, 4, HALM);
    D.l(1, 3, 8, 7, 0xb08828); D.l(1, 7, 8, 3, 0xb08828); D.l(4, 1, 5, 9, 0xf4e090); D.l(1, 5, 8, 5, 0xf4e090);
    D.p(0, 2, HALM); D.p(9, 1, HALM); D.p(9, 8, HALM); D.p(2, 0, HALM); D.p(0, 8, 0xb08828);
  }],
  c_sallad: [13, 8, (D) => {
    D.e(6, 4, 5.6, 3, LJUSGRN); for (const [x, y] of [[1, 1], [4, 0], [8, 0], [11, 1], [12, 4], [10, 7], [6, 7], [2, 7], [0, 4]]) D.p(x, y, GRN);
    D.l(1, 5, 11, 3, 0xd0f0a8); D.l(4, 4, 3, 2, 0xd0f0a8); D.l(7, 4, 7, 2, 0xd0f0a8); D.l(5, 5, 6, 6, 0xd0f0a8); D.l(9, 4, 10, 5, 0xd0f0a8);
    D.p(3, 6, GRN); D.p(9, 2, GRN);
  }],
  c_appel: [9, 9, (D, o) => {
    const c = o.c ?? ROD;
    D.e(4, 5, 4, 3.4, c); D.e(4, 5.2, 2.8, 2.4, 0xf8f0d0); D.p(3, 5, TRA3); D.p(5, 5, TRA3); D.p(4, 3, 0xe8dcb0);
    D.p(4, 1, TRA3); D.p(4, 0, TRA3); D.p(5, 0, GRN); D.p(6, 0, GRN); D.p(6, 1, GRN);
  }],
  c_majs: [14, 6, (D) => {
    D.rr(0, 1, 10, 4, GUL); D.p(0, 2, GUL); D.p(0, 3, GUL);
    for (let x = 1; x < 10; x++) for (let y = 1; y < 5; y++) if ((x + y) % 2) D.p(x, y, 0xd89818);
    D.tri(7, 0, 13, 1, 9, 3, GRN); D.tri(7, 5, 13, 4, 9, 2, GRN2); D.r(8, 2, 3, 2, GRN);
  }],
  c_gnagring: [10, 10, (D) => {
    D.e(4.5, 4.5, 4.5, 4.5, TRA); hal(D, 4.5, 4.5, 1.8, 1.8);
    for (const [x, y] of [[1, 3], [7, 1], [8, 6], [3, 8], [5, 1]]) D.p(x, y, TRA2);
    D.p(2, 1, 0xd8a870); D.p(1, 6, TRA3); D.p(8, 3, TRA3);
  }],
  c_gravlada: [19, 11, (D, o) => {
    const j = 0x5a3c24;
    D.r(1, 4, 16, 3, j); D.e(5, 4, 3.4, 2, j); D.e(12, 4.4, 3, 1.4, j); D.p(4, 3, 0x7a5a3c); D.p(11, 4, 0x7a5a3c); D.p(7, 5, 0x3a2414); D.p(14, 5, 0x7a5a3c);
    D.r(0, 6, 18, 5, o.c ?? TRA); D.r(0, 8, 18, 1, TRA2); D.r(0, 6, 1, 5, TRA3); D.r(17, 6, 1, 5, TRA3); D.r(8, 6, 1, 5, TRA2);
    D.r(15, 0, 1, 4, ROD); D.r(14, 0, 3, 1, ROD); D.r(14, 3, 3, 2, METALL);
  }],
  c_karusell: [18, 19, (D, o, f) => {
    const c = o.c ?? ROD;
    D.rr(1, 16, 16, 3, BLA); D.r(2, 15, 14, 1, VIT); D.r(8, 5, 2, 10, GULD);
    D.tri(0, 6, 17, 6, 8, 1, c); D.tri(0, 6, 17, 6, 9, 1, c); D.l(8, 1, 4, 6, VIT); D.l(9, 1, 13, 6, VIT); D.r(8, 2, 2, 5, VIT);
    D.r(0, 6, 18, 1, GUL); D.p(8, 0, GUL); D.p(9, 0, GUL);
    const xa = 3 + f * 2, xb = 14 - f * 2;
    D.r(xa, 7, 1, 4, GRA); D.rr(xa - 1, 11, 3, 3, f ? GRN : GUL); D.r(xb, 7, 1, 4, GRA); D.rr(xb - 1, 11, 3, 3, f ? GUL : GRN);
  }, { fr: 2 }],
  c_rorbana: [27, 17, (D, o) => {
    const c = o.c ?? GUL, c2 = o.c2 ?? BLA;
    D.rr(0, 11, 21, 6, c); D.r(4, 12, 3, 1, mix(c, 0xffffff, 0.6)); D.r(9, 12, 3, 1, mix(c, 0xffffff, 0.6));
    D.r(14, 4, 6, 8, c2); D.rr(14, 0, 13, 6, c2); D.r(17, 1, 3, 1, mix(c2, 0xffffff, 0.5));
    D.r(13, 10, 8, 1, ORA); D.r(13, 6, 8, 1, ORA); D.r(6, 11, 1, 6, ORA);
    D.e(1.6, 13.6, 1.4, 2.2, MORK); D.e(25, 2.6, 1.4, 2.2, MORK);
  }],
  c_utkik: [15, 25, (D, o) => {
    D.r(2, 9, 1, 16, TRA2); D.r(12, 9, 1, 16, TRA2); D.l(3, 23, 11, 11, TRA3); D.l(11, 23, 3, 11, TRA3); D.r(2, 17, 11, 1, TRA3);
    D.r(0, 8, 15, 2, TRA); D.r(0, 5, 1, 3, TRA2); D.r(14, 5, 1, 3, TRA2); D.r(7, 5, 1, 3, TRA2); D.r(0, 4, 15, 1, TRA2);
    D.r(14, 0, 1, 4, GRA2); D.r(11, 0, 3, 2, o.c ?? ROD); D.p(10, 0, o.c ?? ROD);
  }],
  c_lerkruka: [16, 11, (D, o) => {
    const c = o.c ?? 0xc86a48;
    D.e(9.5, 5.5, 6, 4.6, c); D.r(8, 2, 1, 8, mul(c, 0.85)); D.r(12, 3, 1, 6, mul(c, 0.85));
    D.e(3.5, 5.5, 3.2, 5, mul(c, 1.2)); D.e(3.5, 5.5, 2, 3.6, MORK);
  }],
  c_sovsack: [18, 8, (D, o) => {
    const c = o.c ?? BLA;
    D.rr(0, 1, 6, 5, VIT); D.rr(2, 2, 16, 6, c); D.r(16, 3, 2, 4, c); D.del(17, 2, 1, 1); D.del(17, 7, 1, 1);
    D.tri(3, 2, 10, 2, 3, 6, GUL); D.r(3, 2, 8, 1, GUL); D.e(3.4, 4, 1.6, 1.6, MORK);
    for (let x = 8; x < 17; x += 3) D.r(x, x < 11 ? 4 : 2, 1, x < 11 ? 4 : 6, mul(c, 0.78));
    for (let x = 6; x < 17; x += 2) D.p(x, 7, VIT);
  }],
  c_klosstorn: [11, 15, (D) => {
    D.r(0, 10, 5, 5, ROD); D.r(6, 10, 5, 5, BLA); D.r(2, 5, 7, 5, GUL); D.tri(2, 4, 8, 4, 5, 0, GRN);
    D.r(2, 12, 1, 1, VIT); D.r(8, 12, 1, 1, VIT); D.r(5, 7, 1, 1, ORA); D.r(4, 7, 3, 1, ORA); D.p(5, 6, ORA); D.p(5, 8, ORA);
  }],
  c_lovbo: [18, 10, (D) => {
    D.e(8.5, 7, 8.5, 4.6, 0xb8742c);
    for (const [x, y, c] of [[3, 5, 0xb84a2a], [8, 2, GUL], [13, 4, ORA], [15, 7, 0xb84a2a], [2, 8, GUL], [5, 3, ORA], [11, 2, 0xb84a2a], [15, 8, 0x8c5c36]]) lov(D, x, y, c);
    D.e(8.5, 8, 3, 2.6, 0x3a2414); D.p(1, 3, ORA); D.p(16, 3, GUL);
  }],
  c_ekollon: [7, 10, (D) => {
    D.e(3, 6, 2.6, 3, 0xd0a050); D.p(3, 9, 0xd0a050); D.p(2, 5, 0xecc880);
    D.rr(0, 2, 7, 3, TRA3); D.p(1, 3, TRA2); D.p(3, 2, TRA2); D.p(5, 3, TRA2); D.r(3, 0, 1, 2, TRA3);
  }],
  c_kotte: [8, 11, (D) => {
    D.e(3.5, 6, 3.2, 4.6, TRA2); D.r(3, 0, 2, 2, TRA3);
    for (let y = 2; y < 11; y += 2) for (let x = 0; x < 8; x++) if (D.g(x, y) >= 0) D.p(x, y, (x + (y >> 1)) % 2 ? TRA3 : TRA);
  }],
  // ------------------------------------------------------------ fågel
  c_fagelbord: [20, 24, (D, o) => {
    const c = o.c ?? 0xb84a3a;
    D.r(9, 11, 2, 11, TRA2); D.r(5, 22, 10, 2, TRA3); D.r(1, 10, 18, 2, TRA);
    for (let x = 4; x < 16; x++) D.p(x, 9, x % 3 ? HALM : 0xb08828);
    D.r(3, 5, 1, 5, TRA2); D.r(16, 5, 1, 5, TRA2);
    D.tri(0, 5, 19, 5, 9, 0, c); D.tri(0, 5, 19, 5, 10, 0, c); D.r(0, 5, 20, 1, mul(c, 0.75));
  }],
  c_talgboll: [9, 14, (D) => {
    D.r(4, 0, 1, 5, GRA2); D.e(4, 9, 4, 4, 0xf4eeda);
    D.l(1, 6, 7, 12, GRN); D.l(7, 6, 1, 12, GRN); D.l(4, 5, 4, 13, GRN); D.l(0, 9, 8, 9, GRN);
    D.p(2, 8, TRA2); D.p(6, 10, TRA2); D.p(3, 11, TRA2); D.p(5, 7, SV);
  }],
  c_fruktspett: [8, 20, (D) => {
    D.r(3, 0, 2, 1, METALL); D.r(5, 1, 1, 1, METALL); D.r(3, 1, 1, 18, METALL);
    D.e(3.5, 5, 3.2, 2.2, ORA); D.r(2, 4, 3, 1, 0xf8b060);
    D.e(3.5, 10, 3.2, 2.4, ROD); D.p(2, 9, 0xf09080); D.p(5, 8, GRN);
    D.e(3.5, 15, 3, 2, LJUSGRN); D.p(3, 15, 0xf0f0c0); D.p(2, 15, SV); D.p(5, 15, SV);
    D.r(3, 18, 2, 2, GULD);
  }],
  c_ringgunga: [14, 20, (D, o) => {
    const c = o.c ?? LILA;
    D.r(0, 0, 14, 2, TRA2); D.r(6, 2, 2, 4, GRA);
    D.e(6.5, 13, 6.2, 6.2, c); hal(D, 6.5, 13, 3.8, 3.8);
    for (const [x, y] of [[1, 10], [11, 10], [1, 15], [11, 15], [6, 7], [6, 18]]) D.r(x, y, 2, 2, o.c2 ?? GUL);
  }],
  c_klatternat: [20, 20, (D, o) => {
    for (let y = 5; y < 20; y += 4) D.r(2, y, 16, 1, REPF); for (let x = 5; x < 16; x += 4) D.r(x, 2, 1, 18, REPF);
    for (let y = 5; y < 20; y += 4) for (let x = 5; x < 16; x += 4) D.p(x, y, 0xa89868);
    D.r(0, 0, 2, 20, TRA2); D.r(18, 0, 2, 20, TRA2); D.r(0, 0, 20, 2, o.c ?? TRA); D.r(0, 18, 3, 2, TRA3); D.r(17, 18, 3, 2, TRA3);
  }],
  c_klossar: [8, 20, (D) => {
    D.r(3, 0, 2, 19, GRA); D.r(2, 0, 4, 1, METALL);
    D.r(1, 2, 6, 4, ROD); D.e(3.5, 8.5, 3, 1.8, GUL); D.r(1, 11, 6, 4, BLA); D.e(3.5, 17, 2.6, 2, GRN);
    D.p(2, 3, 0xf09080); D.p(2, 12, 0x80b0f0); D.r(3, 19, 2, 1, GULD);
  }],
  c_lektrad: [26, 30, (D, o) => {
    D.rr(5, 27, 16, 3, o.c ?? GRN2); D.r(12, 5, 2, 22, TRA2);
    D.r(1, 8, 24, 2, TRA); D.r(4, 18, 9, 2, TRA); D.t(13, 23, 21, 15, TRA); D.r(20, 14, 5, 2, TRA);
    D.r(4, 10, 1, 3, GRA); D.e(4, 14, 1.6, 1.6, ROD); D.r(21, 10, 1, 2, GRA); D.r(20, 12, 3, 2, GULD);
    D.rr(2, 15, 4, 3, METALL); D.r(3, 15, 2, 1, HALM);
    lov(D, 13, 3, GRN); lov(D, 10, 5, LJUSGRN); lov(D, 16, 5, LJUSGRN);
  }],
  c_tpinne: [14, 21, (D, o) => {
    const c = o.c ?? BLA;
    D.rr(2, 18, 10, 3, c); D.r(6, 4, 2, 14, TRA2); D.r(0, 2, 14, 2, TRA); D.r(0, 2, 1, 2, c); D.r(13, 2, 1, 2, c); D.r(5, 4, 4, 1, TRA3);
  }],
  c_fontan: [20, 17, (D, o, f) => {
    const c = o.c ?? STEN;
    D.r(6, 15, 8, 2, mul(c, 0.8)); D.r(8, 9, 4, 6, c); D.e(9.5, 8, 9.5, 2.6, c); D.e(9.5, 7.4, 7.6, 1.4, VATTEN);
    D.r(9, 3, 2, 5, mul(c, 1.1)); D.r(8, 3, 4, 1, c);
    D.r(9, f, 2, 3 - f, VATTEN); D.p(7, 2 + f, VATTEN); D.p(12, 3 - f, VATTEN); D.p(6, 4 + f, 0xd8f2ff); D.p(13, 5 - f, 0xd8f2ff); D.r(4 + f * 9, 7, 2, 1, 0xd8f2ff);
  }, { fr: 2 }],
  c_bo: [16, 9, (D) => {
    D.e(7.5, 6.5, 7.5, 4, TRA2); D.e(7.5, 4, 5.4, 1.8, 0x3a2414);
    D.e(5, 3, 1.6, 2, 0xbfeaf4); D.e(10, 3, 1.6, 2, 0xbfeaf4); D.p(5, 2, VIT); D.p(10, 2, VIT); D.p(4, 4, 0x8cc4d4); D.p(11, 4, 0x8cc4d4);
    D.l(1, 6, 6, 8, HALM); D.l(8, 8, 14, 6, TRA); D.l(3, 7, 12, 7, TRA3); D.l(10, 6, 13, 8, HALM); D.p(0, 3, TRA2); D.p(15, 2, HALM); D.p(15, 3, TRA2);
  }],
  c_pussel: [18, 9, (D, o) => {
    D.rr(0, 4, 18, 5, o.c ?? TRA); D.r(1, 4, 16, 1, 0xd8a870); D.r(2, 8, 2, 1, TRA3); D.r(14, 8, 2, 1, TRA3);
    [ROD, 0, BLA].forEach((c, i) => { const x = 1 + i * 6; if (c) { D.rr(x, 2, 4, 3, c); D.r(x + 1, 0, 2, 2, VIT); } else { D.r(x, 4, 4, 3, MORK); D.p(x, 6, HALM); D.p(x + 2, 6, HALM); D.p(x + 3, 5, HALM); D.p(x + 1, 5, GUL); } });
    D.rr(9, 0, 4, 2, GRN); D.r(12, 1, 1, 3, GRN);
  }],
  c_snurra: [13, 21, (D, o, f) => {
    D.r(3, 19, 7, 2, GRA2); D.r(6, 7, 1, 12, TRA2);
    [ROD, GUL, BLA, GRN].forEach((c, i) => { const a = i * Math.PI / 2 + f * Math.PI / 4, b = a + 0.95; D.tri(6, 6, Math.round(6 + Math.cos(a) * 6), Math.round(6 + Math.sin(a) * 6), Math.round(6 + Math.cos(b) * 4.6), Math.round(6 + Math.sin(b) * 4.6), c); });
    D.p(6, 6, VIT);
  }, { fr: 2 }],
  c_nabbsten: [8, 15, (D) => {
    D.e(4, 7.5, 2.8, 7, 0xf6f0e2); D.r(4, 2, 1, 11, 0xd4ccb8); D.p(3, 5, 0xe4dcc8); D.p(5, 9, 0xe4dcc8);
    D.r(0, 6, 8, 2, BLA); D.r(0, 5, 1, 4, BLA);
  }],
  c_ankdamm: [34, 12, (D, o, f) => {
    D.e(16.5, 6, 16.5, 5.6, 0x6aa84a); D.e(16.5, 5.6, 14.6, 4.2, VATTEN); D.e(17, 6.2, 10.5, 2.6, VATTEN2);
    D.e(9, 5, 2.4, 1.2, GRN2); D.p(9, 4, ROSA); D.p(10, 4, VIT); D.e(24, 8, 2, 1, GRN2);
    D.e(3, 9, 1.6, 1, STEN); D.e(30, 2.6, 1.6, 1, STEN); D.e(27, 10, 1.4, 0.8, STEN2);
    D.r(14 + f * 2, 3, 3, 1, 0xd8f2ff); D.r(18 - f * 2, 8, 3, 1, 0xd8f2ff); D.r(4, 2, 1, 2, LJUSGRN); D.r(6, 1, 1, 2, LJUSGRN);
  }, { fr: 2 }],
  c_vass: [18, 25, (D) => {
    D.e(8.5, 23, 8.5, 1.6, VATTEN2);
    for (const [x0, x1, y1, k] of [[2, 0, 11, 0], [4, 3, 5, 1], [6, 6, 9, 0], [9, 9, 2, 1], [11, 12, 10, 0], [13, 14, 6, 1], [15, 17, 12, 0], [7, 5, 14, 0], [12, 15, 15, 0]]) {
      D.l(x0, 23, x1, y1, k ? GRN2 : (x0 % 2 ? LJUSGRN : GRN));
      if (k) { D.r(x1 - 0.5, y1, 2, 6, TRA3); D.p(x1, y1 - 1, GRN2); D.p(x1, y1 + 1, 0x8c5c36); }
    }
  }],
  c_brod: [10, 8, (D) => {
    const k = 0xc0803c, i = 0xf6e4b8;
    D.e(2.6, 2.4, 2.6, 2.2, k); D.e(6.4, 2.4, 2.6, 2.2, k); D.r(1, 3, 8, 5, k);
    D.e(3, 2.8, 1.6, 1.2, i); D.e(6, 2.8, 1.6, 1.2, i); D.r(2, 3, 6, 4, i); D.p(3, 4, 0xe0c890); D.p(6, 5, 0xe0c890); D.p(4, 6, 0xe0c890);
  }],
  c_papper: [10, 18, (D) => {
    D.r(4, 0, 2, 3, GRA); D.rr(2, 2, 6, 4, TRA);
    [ROD, GUL, GRN, BLA, ROSA].forEach((c, i) => { const x = i * 2, n = [9, 12, 10, 12, 8][i]; D.r(x, 6, 1, n, c); D.p(x + (i % 2 ? 1 : 0), 6 + n - 1, c); D.r(x + 1, 6, 1, 3, mul(c, 0.8)); });
  }],
  c_badanka: [10, 9, (D, o) => {
    const c = o.c ?? GUL;
    D.e(4, 6, 4.2, 2.6, c); D.e(6, 2.6, 2.3, 2.3, c); D.r(8, 3, 2, 1, ORA); D.p(6, 2, SV); D.p(0, 4, c);
    D.r(2, 6, 3, 1, mul(c, 0.8)); D.p(4, 7, mul(c, 0.8));
  }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]
export const SAKER_C = [
  ['sma', 'c_tefat', $t('Springtefat'), 'c_tefat', { c: TURK }, 18, 'springa', 'G'],
  ['sma', 'c_hangkoj', $t('Liten hängmatta'), 'c_hangkoj', { c: ORA }, 14, 'sova', 'G'],
  ['sma', 'c_svamphus', $t('Svampstuga'), 'c_svamphus', { c: ROD }, 22, 'gomma', 'G'],
  ['sma', 'c_pepparkak', $t('Pepparkakshus'), 'c_pepparkak', {}, 26, 'gomma', 'G'],
  ['sma', 'c_rutsch', $t('Minirutsch'), 'c_rutsch', { c: ROD }, 28, 'klattra', 'G', { topp: 12 }],
  ['sma', 'c_grasbo', $t('Gräsbo'), 'c_grasbo', {}, 10, 'sova', 'GF'],
  ['sma', 'c_hoboll', $t('Höboll'), 'c_hoboll', {}, 5, 'ata', 'GS'],
  ['sma', 'c_sallad', $t('Salladsblad'), 'c_sallad', {}, 4, 'ata', 'G'],
  ['sma', 'c_appel', $t('Äppelbit'), 'c_appel', { c: ROD }, 5, 'ata', 'GF'],
  ['sma', 'c_majs', $t('Majskolv'), 'c_majs', {}, 6, 'ata', 'GF'],
  ['sma', 'c_gnagring', $t('Gnagring'), 'c_gnagring', {}, 5, 'leka', 'G'],
  ['sma', 'c_karusell', $t('Karusell'), 'c_karusell', { c: ROD }, 35, 'leka', 'G'],
  ['sma', 'c_rorbana', $t('Rörbana'), 'c_rorbana', { c: GUL, c2: BLA }, 30, 'gomma', 'G'],
  ['sma', 'c_utkik', $t('Utkikstorn'), 'c_utkik', { c: ROD }, 24, 'klattra', 'GC', { topp: 17 }],
  ['sma', 'c_lerkruka', $t('Lerkruka'), 'c_lerkruka', {}, 9, 'gomma', 'G'],
  ['sma', 'c_sovsack', $t('Sovsäck'), 'c_sovsack', { c: BLA }, 12, 'sova', 'G'],
  ['sma', 'c_klosstorn', $t('Klosstorn'), 'c_klosstorn', {}, 9, 'leka', 'G'],
  ['sma', 'c_lovbo', $t('Lövbo'), 'c_lovbo', {}, 10, 'sova', 'G'],
  ['sma', 'c_ekollon', $t('Ekollon'), 'c_ekollon', {}, 4, 'ata', 'GC'],
  ['sma', 'c_kotte', $t('Tallkotte'), 'c_kotte', {}, 4, 'leka', 'GC'],

  ['fagel', 'holk_rod', $t('Röd holk'), 'holk', { c: ROD, c2: VIT }, 18, 'gomma', 'F'],
  ['fagel', 'c_fagelbord', $t('Fågelbord'), 'c_fagelbord', {}, 26, 'ata', 'F'],
  ['fagel', 'c_talgboll', $t('Talgboll'), 'c_talgboll', {}, 6, 'ata', 'F'],
  ['fagel', 'c_fruktspett', $t('Fruktspett'), 'c_fruktspett', {}, 8, 'ata', 'F'],
  ['fagel', 'c_ringgunga', $t('Ringgunga'), 'c_ringgunga', { c: LILA, c2: GUL }, 12, 'leka', 'F'],
  ['fagel', 'c_klatternat', $t('Klätternät'), 'c_klatternat', {}, 20, 'klattra', 'F', { topp: 20 }],
  ['fagel', 'c_klossar', $t('Klossleksak'), 'c_klossar', {}, 8, 'leka', 'F'],
  ['fagel', 'c_lektrad', $t('Lekträd'), 'c_lektrad', {}, 40, 'klattra', 'F', { topp: 22 }],
  ['fagel', 'c_tpinne', $t('T-pinne'), 'c_tpinne', { c: BLA }, 14, 'klattra', 'F', { topp: 19 }],
  ['fagel', 'c_fontan', $t('Fågelfontän'), 'c_fontan', {}, 32, 'bada', 'FB', { topp: 10 }],
  ['fagel', 'c_bo', $t('Fågelbo'), 'c_bo', {}, 12, 'sova', 'F'],
  ['fagel', 'c_pussel', $t('Fröpussel'), 'c_pussel', {}, 14, 'leka', 'F'],
  ['fagel', 'c_nabbsten', $t('Näbbsten'), 'c_nabbsten', {}, 5, 'leka', 'F'],
  ['fagel', 'c_ankdamm', $t('Ankdamm'), 'c_ankdamm', {}, 36, 'bada', 'FB', { platt: true }],
  ['fagel', 'c_vass', $t('Vassrugge'), 'c_vass', {}, 16, 'gomma', 'FB'],
  ['fagel', 'c_brod', $t('Brödbit'), 'c_brod', {}, 4, 'ata', 'FB'],
  ['fagel', 'c_papper', $t('Pappersleksak'), 'c_papper', {}, 7, 'leka', 'F'],
];
