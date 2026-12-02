// 🐾 PET MODE – fler saker: hund och katt. Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { Duk, mix, mul, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';

const SIS = 0xd8b888, MORK = 0x2a1c18, PAPP = 0xc89a62, PAPP2 = 0xb48650, KEX = 0xc89a52, TENNIS = 0xc8e040;
// sisalrep runt en stolpe
const sisal = (D, x, y, w, h, c = SIS) => { D.r(x, y, w, h, c); for (let yy = y + 1; yy < y + h; yy += 2) D.r(x, yy, w, 1, mul(c, 0.8)); };
// en ring (c2 = varannan bit i en annan färg)
const ring = (D, cx, cy, ro, ri, c, c2) => {
  for (let y = Math.floor(cy - ro); y <= Math.ceil(cy + ro); y++) for (let x = Math.floor(cx - ro); x <= Math.ceil(cx + ro); x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d <= ro + 0.3 && d >= ri) D.p(x, y, c2 && Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 2 ? c2 : c);
  }
};
// ett litet ben som står upp (x = vänsterkant på skaftet, y = toppen)
const benUpp = (D, x, y, h, c = VIT) => { D.r(x, y, 2, h, c); D.p(x - 1, y, c); D.p(x + 2, y, c); };

export const FORMER_B = {
  // ------------------------------------------------------------ hund, räv och varg
  b_tuggring: [12, 12, (D, o) => { const c = o.c ?? GRN; ring(D, 5.5, 5.5, 5.5, 3, c); for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4 + 0.4; D.p(5.5 + Math.cos(v) * 4.3, 5.5 + Math.sin(v) * 4.3, mix(c, 0xffffff, 0.5)); } }],
  b_pipanka: [13, 10, (D, o) => { const c = o.c ?? GUL; D.e(5, 6.5, 4.8, 3, c); D.p(0, 4, c); D.p(1, 4, c); D.p(0, 5, c); D.e(8.5, 3, 2.7, 2.7, c); D.r(11, 3, 2, 2, ORA); D.p(9, 2, SV); D.e(4.5, 6.5, 2.2, 1.2, mul(c, 0.82)); }],
  b_bollkastare: [20, 16, (D, o, f) => {
    const c = o.c ?? BLA;
    for (let k = 0; k < 4; k++) D.l(5 + k, 10, 12 + k, 3, GRA);
    D.l(6, 10, 13, 3, GRA2);
    D.rr(0, 8, 12, 8, c); D.r(1, 10, 10, 1, mix(c, 0xffffff, 0.4)); D.r(2, 12, 2, 2, ROD); D.r(6, 12, 4, 2, mul(c, 0.6));
    D.e(f ? 18 : 16.5, f ? 1.5 : 3, 1.4, 1.4, TENNIS);
  }, { fr: 2 }],
  b_fatolj: [20, 18, (D, o) => { const c = o.c ?? 0x5a9a6a; D.rr(2, 0, 16, 13, mul(c, 0.82)); D.rr(3, 8, 14, 7, c); D.rr(0, 6, 4, 10, mul(c, 1.15)); D.rr(16, 6, 4, 10, mul(c, 1.15)); D.r(2, 16, 2, 2, TRA3); D.r(16, 16, 2, 2, TRA3); D.r(8, 3, 4, 2, VIT); for (const [x, y] of [[7, 2], [7, 5], [12, 2], [12, 5]]) D.p(x, y, VIT); D.r(7, 3, 1, 2, VIT); D.r(12, 3, 1, 2, VIT); }],
  b_badkar: [30, 17, (D, o) => {
    const c = o.c ?? TURK, lodder = 0xeef8ff;
    D.r(26, 0, 2, 6, METALL); D.r(23, 0, 4, 2, METALL); D.p(23, 2, VATTEN); D.p(23, 3, VATTEN);
    for (const [x, y, rx, ry] of [[6, 4, 3, 2.2], [11, 3, 3, 2.6], [16, 4, 3, 2.2], [20.5, 4.5, 2, 1.6]]) D.e(x, y, rx, ry, lodder);
    D.p(9, 0, lodder); D.p(15, 1, lodder);
    D.rr(1, 6, 28, 9, c); D.r(0, 5, 30, 2, mix(c, 0xffffff, 0.45)); D.r(4, 10, 22, 1, mix(c, 0xffffff, 0.3));
    D.r(4, 14, 3, 3, GULD); D.r(23, 14, 3, 3, GULD);
  }],
  b_dummy: [16, 6, (D, o) => { const c = o.c ?? ORA; D.rr(3, 0, 10, 6, c); D.r(5, 0, 2, 6, VIT); D.r(9, 0, 2, 6, VIT); D.r(0, 2, 3, 2, SAND); D.r(13, 2, 2, 2, SAND); D.p(15, 1, SAND); D.p(15, 4, SAND); }],
  b_slickmatta: [18, 11, (D, o) => { const c = o.c ?? TURK; D.rr(0, 0, 18, 11, c); for (let y = 2; y < 10; y += 2) for (let x = 2; x < 17; x += 2) D.p(x, y, mix(c, 0xffffff, 0.45)); D.e(6, 5, 3, 2, KEX); D.e(12, 6.5, 2.4, 1.4, KEX); D.p(5, 4, mix(KEX, 0xffffff, 0.4)); }],
  b_nosmatta: [22, 11, (D) => { const f = [ROD, GUL, BLA, ORA, LILA]; D.rr(0, 1, 22, 10, GRN2); for (let y = 0; y < 10; y += 2) for (let x = 1; x < 21; x += 2) D.r(x + (y >> 1 & 1), y, 1, 2, f[((x >> 1) * 2 + (y >> 1) * 3) % 5]); D.r(6, 5, 2, 1, KEX); D.r(14, 7, 2, 1, KEX); }],
  b_hoppring: [22, 26, (D, o) => { const c = o.c ?? ROD; D.r(1, 1, 2, 23, BLA); D.r(19, 1, 2, 23, BLA); D.r(1, 1, 20, 2, BLA); D.r(0, 24, 5, 2, GRA2); D.r(17, 24, 5, 2, GRA2); D.r(10, 3, 2, 2, GRA); D.p(3, 12, GRA); D.p(18, 12, GRA); ring(D, 10.5, 12, 7.2, 5, c, VIT); }],
  b_balansbom: [38, 12, (D, o) => {
    const c = o.c ?? GUL;
    D.r(10, 5, 2, 7, BLA); D.r(26, 5, 2, 7, BLA); D.r(8, 10, 6, 2, BLA); D.r(24, 10, 6, 2, BLA);
    for (let k = 0; k < 2; k++) { D.l(0, 10 + k, 9, 3 + k, c); D.l(28, 3 + k, 37, 10 + k, c); }
    D.r(9, 3, 20, 2, c); D.r(9, 3, 3, 2, ROD); D.r(26, 3, 3, 2, ROD);
    for (let k = 0; k < 2; k++) { D.l(0, 10 + k, 2, 8 + k, ROD); D.l(35, 8 + k, 37, 10 + k, ROD); }
  }],
  b_gravlada: [30, 14, (D, o) => { D.e(10, 5.5, 6, 3.2, SAND); D.r(2, 6, 26, 3, SAND); for (const [x, y] of [[8, 4], [12, 5], [17, 6], [25, 6]]) D.p(x, y, mul(SAND, 0.8)); benUpp(D, 21, 1, 6); D.r(5, 0, 1, 4, TRA3); D.r(4, 3, 3, 4, o.c ?? ROD); D.rr(0, 7, 30, 7, TRA); D.r(0, 10, 30, 1, TRA2); D.r(9, 7, 1, 7, TRA2); D.r(20, 7, 1, 7, TRA2); }],
  b_kylmatta: [24, 10, (D, o) => { const c = o.c ?? 0x7ac4ee; D.rr(0, 0, 24, 10, c); D.r(2, 2, 20, 6, IS); D.r(8, 2, 1, 6, mul(IS, 0.88)); D.r(15, 2, 1, 6, mul(IS, 0.88)); for (const [x, y] of [[4, 4], [19, 5]]) { D.r(x - 1, y, 3, 1, BLA); D.r(x, y - 1, 1, 3, BLA); } D.r(10, 4, 4, 2, BLA); D.r(11, 3, 2, 4, BLA); D.p(9, 2, BLA); D.p(14, 2, BLA); D.p(9, 7, BLA); D.p(14, 7, BLA); }],
  b_brandpost: [12, 17, (D, o) => { const c = o.c ?? ROD; D.r(5, 0, 2, 1, c); D.r(4, 1, 4, 2, c); D.rr(2, 3, 8, 3, mul(c, 1.12)); D.r(3, 6, 6, 9, c); D.r(0, 8, 3, 3, c); D.r(9, 8, 3, 3, c); D.p(0, 9, GULD); D.p(11, 9, GULD); D.e(5.5, 10, 1.3, 1.3, GULD); D.r(3, 13, 6, 1, mul(c, 0.8)); D.rr(1, 15, 10, 2, mul(c, 0.85)); D.r(4, 6, 1, 7, mix(c, 0xffffff, 0.35)); }],
  b_repboll: [17, 9, (D, o) => { const c = o.c ?? ORA; for (let x = 7; x < 14; x++) D.r(x, 4, 1, 2, x % 2 ? VIT : BLA); D.e(14, 4.5, 1.7, 2.2, BLA); D.p(16, 3, VIT); D.p(16, 6, VIT); D.e(4, 4.5, 3.8, 3.8, c); D.r(1, 4, 7, 1, mix(c, 0xffffff, 0.5)); D.p(2, 2, 0xffffff); }],
  b_lya: [36, 22, (D, o) => {
    const c = o.c ?? 0x8a6a48;
    D.e(17.5, 21, 17.5, 19.5, GRN); D.e(17.5, 23, 16.5, 18, c); D.e(17.5, 22, 7.5, 11, MORK); D.e(17.5, 22, 5, 8, 0x140e0c);
    for (const [x, y] of [[5, 13], [8, 17], [28, 12], [30, 17], [12, 8], [24, 8]]) D.p(x, y, mul(c, 0.72));
    D.e(4, 20, 2.4, 1.6, STEN); D.e(31, 20, 2.8, 1.8, STEN); D.l(12, 6, 13, 10, TRA3); D.l(23, 5, 22, 9, TRA3);
    D.p(9, 4, GUL); D.p(26, 4, VIT); D.p(17, 0, 0x7cc850); D.p(20, 0, 0x7cc850);
  }],
  b_kottben: [16, 9, (D) => { const k = 0xb8443a; D.r(1, 4, 14, 2, VIT); for (const [x, y] of [[1, 3], [1, 6], [14, 3], [14, 6]]) D.e(x, y, 1.2, 1.2, VIT); D.e(7.5, 4.5, 4.2, 3.8, k); D.r(5, 2, 4, 1, 0xe07868); D.r(9, 6, 2, 1, mul(k, 0.75)); D.p(10, 3, 0xf0d8c8); }],
  b_hundglass: [10, 14, (D, o) => { const c = o.c ?? BLA; benUpp(D, 4, 0, 5, KEX); D.e(3, 6, 2.6, 2.6, 0xf0a8c0); D.e(6.5, 5.5, 2.6, 2.6, 0xf6ecc8); D.p(2, 5, 0xffffff); D.p(6, 4, 0xffffff); D.tri(1, 8, 8, 8, 2, 13, c); D.tri(8, 8, 7, 13, 2, 13, c); D.r(0, 7, 10, 2, mix(c, 0xffffff, 0.35)); D.r(4, 10, 2, 2, VIT); }],
  b_resebur: [28, 20, (D, o) => {
    const c = o.c ?? BLA, ov = 0xe6e2d6;
    D.r(10, 0, 8, 2, GRA2); D.del(12, 1, 4, 1); D.rr(0, 2, 28, 10, ov); D.rr(0, 11, 28, 9, c); D.r(0, 11, 28, 1, mul(c, 0.7));
    D.r(2, 5, 4, 1, GRA2); D.r(2, 7, 4, 1, GRA2); D.r(22, 5, 4, 1, GRA2); D.r(22, 7, 4, 1, GRA2);
    D.r(8, 5, 12, 13, MORK); galler(D, 8, 5, 11, 13, METALL, 3); D.r(8, 11, 12, 1, METALL); D.r(19, 10, 2, 3, GRA2);
  }],
  b_benkorg: [16, 14, (D, o) => { const c = o.c ?? TRA; benUpp(D, 3, 0, 7); benUpp(D, 8, 1, 6, 0xf0e0c0); benUpp(D, 12, 2, 5); D.rr(1, 6, 14, 8, c); for (let y = 8; y < 13; y++) for (let x = 2 + (y % 2); x < 14; x += 2) D.p(x, y, TRA3); D.r(0, 5, 16, 2, mix(c, 0xffffff, 0.3)); }],
  b_tuggsko: [15, 9, (D, o) => { const c = o.c ?? ROD; D.rr(0, 1, 7, 6, c); D.rr(4, 3, 11, 4, c); D.r(1, 0, 5, 2, MORK); D.r(0, 7, 15, 2, VIT); D.r(0, 8, 4, 1, mul(VIT, 0.7)); D.p(7, 3, VIT); D.p(9, 4, VIT); D.p(8, 5, VIT); D.del(13, 3, 2, 1); D.del(11, 3, 1, 1); D.r(11, 4, 4, 1, mul(c, 0.7)); }],
  b_gungbrada: [34, 12, (D, o) => { const c = o.c ?? GUL; D.tri(12, 11, 21, 11, 16, 5, BLA); D.tri(12, 11, 21, 11, 17, 5, BLA); for (let k = 0; k < 2; k++) D.l(0, 9 + k, 33, 1 + k, c); for (let k = 0; k < 2; k++) { D.l(0, 9 + k, 4, 8 + k, ROD); D.l(29, 2 + k, 33, 1 + k, ROD); } D.e(16.5, 6, 1.2, 1.2, GRA); }],

  // ------------------------------------------------------------ katt
  b_klostunna: [16, 26, (D, o) => { const c = o.c ?? TURK; D.r(0, 24, 16, 2, c); sisal(D, 2, 4, 12, 20); D.r(2, 4, 2, 20, mul(SIS, 0.9)); D.rr(1, 1, 14, 3, c); D.rr(3, 0, 10, 2, mix(c, 0xffffff, 0.4)); D.e(8, 10, 3, 3, MORK); D.e(8, 19, 2.4, 2.4, MORK); }],
  b_kaktus: [20, 28, (D, o) => {
    const c = o.c ?? 0x5ab060;
    D.rr(7, 3, 6, 22, c); D.rr(1, 9, 3, 9, c); D.r(3, 15, 5, 3, c); D.rr(16, 5, 3, 10, c); D.r(12, 12, 5, 3, c);
    for (let y = 4; y < 25; y += 2) D.m(0, y, 20, 1, 0.82);
    D.e(9.5, 1.5, 2, 1.5, ROSA); D.p(9, 1, GUL); D.p(10, 1, GUL); D.p(2, 8, ROSA); D.l(17, 15, 17, 19, GRA2); D.e(17, 20.5, 1.5, 1.5, ROD);
    D.rr(2, 25, 16, 3, o.c2 ?? 0xc86a48);
  }],
  b_klosvag: [26, 9, (D, o) => { const c = o.c ?? ROD; for (let x = 0; x < 26; x++) { const y = 3 - Math.round(3 * Math.sin((x + 3) * Math.PI * 2 / 26)); D.r(x, y, 1, 9 - y, x % 2 ? PAPP : PAPP2); D.r(x, y, 1, 1, 0xe8c890); } D.r(0, 7, 26, 2, c); D.r(0, 0, 2, 9, c); D.r(24, 0, 2, 9, c); }],
  b_palm: [32, 40, (D, o) => {
    const c = o.c ?? SAND;
    for (let y = 10; y < 37; y++) D.r(14 + Math.round(1.6 * Math.sin((y - 10) / 6)), y, 4, 1, y % 2 ? SIS : mul(SIS, 0.78));
    for (const [dx, dy, g] of [[-14, 3, GRN2], [14, 3, GRN2], [-12, -4, GRN], [12, -4, GRN], [-6, -8, GRN2], [7, -8, GRN2], [0, -9, GRN]]) {
      D.t(16, 9, 16 + dx, 9 + dy, g); D.t(16, 10, 16 + dx, 10 + dy, g); lov(D, 16 + dx * 0.6, 9 + dy * 0.6 + 1, g); D.p(16 + dx + (dx < 0 ? 0 : 1), 11 + dy, g);
    }
    D.e(14, 11, 1.5, 1.5, TRA3); D.e(18.5, 11.5, 1.5, 1.5, TRA3);
    D.rr(5, 21, 22, 3, c); D.rr(7, 20, 18, 1, mix(c, 0xffffff, 0.4)); D.l(8, 24, 8, 28, GRA2); D.e(8, 29, 1.5, 1.5, ROD);
    D.rr(7, 37, 18, 3, c);
  }],
  b_kattorn: [26, 40, (D, o) => {
    const c = o.c ?? 0x5aa878;
    sisal(D, 3, 4, 4, 33); sisal(D, 19, 4, 4, 33);
    D.rr(7, 17, 12, 9, mul(c, 0.85)); D.e(12.5, 21.5, 2.7, 2.7, MORK);
    D.rr(0, 26, 26, 3, c); D.rr(0, 14, 26, 3, c); D.rr(1, 2, 24, 3, c); D.rr(3, 0, 20, 2, mix(c, 0xffffff, 0.4));
    D.l(13, 29, 13, 32, GRA2); D.e(13, 33.5, 1.5, 1.5, GUL); D.r(0, 37, 26, 3, c);
  }],
  b_slott: [36, 40, (D, o) => {
    const c = o.c ?? 0xb4b2be, c2 = mul(c, 0.86);
    D.r(5, 0, 1, 6, TRA3); D.r(6, 0, 3, 2, ROD); D.r(31, 0, 1, 6, TRA3); D.r(32, 0, 3, 2, BLA);
    D.r(8, 16, 20, 24, c2); for (let x = 10; x < 27; x += 4) D.r(x, 13, 2, 3, c2);
    D.r(0, 8, 10, 32, c); D.r(26, 8, 10, 32, c);
    for (const x of [0, 4, 8, 26, 30, 34]) D.r(x, 5, 2, 3, c);
    sisal(D, 1, 24, 8, 12); sisal(D, 27, 24, 8, 12);
    D.r(4, 13, 2, 5, MORK); D.r(30, 13, 2, 5, MORK); D.p(4, 13, c); D.p(31, 13, c);
    D.e(17.5, 30, 4.6, 4.6, MORK); D.r(13, 30, 10, 10, MORK);
    for (const [x, y] of [[10, 20], [22, 19], [9, 31], [24, 33], [15, 21], [2, 10], [6, 20], [29, 10], [33, 21]]) D.r(x, y, 2, 1, mul(c, 0.72));
    D.r(0, 38, 36, 2, mul(c, 0.8));
  }],
  b_fjaderboll: [13, 14, (D, o) => { const c = o.c ?? TURK; D.l(3, 5, 5, 8, ROSA); D.l(6, 5, 6, 8, GUL); D.l(10, 5, 7, 8, LILA); D.e(2, 2.5, 1.5, 2.6, ROSA); D.e(6, 2, 1.5, 2.6, GUL); D.e(10, 2.5, 1.5, 2.6, LILA); D.p(2, 2, mix(ROSA, 0xffffff, 0.5)); D.p(6, 2, mix(GUL, 0xffffff, 0.5)); D.p(10, 2, mix(LILA, 0xffffff, 0.5)); D.e(6, 10, 3.4, 3.4, c); D.r(3, 10, 7, 1, mix(c, 0xffffff, 0.5)); D.p(5, 8, 0xffffff); }],
  b_myntasack: [12, 13, (D, o) => { const c = o.c ?? 0xdccba0; D.r(3, 0, 6, 2, c); D.p(2, 0, c); D.p(9, 0, c); D.r(4, 2, 4, 2, c); D.rr(1, 4, 10, 9, c); D.r(3, 3, 6, 1, ROD); D.p(2, 4, ROD); D.p(9, 4, ROD); D.e(5.5, 8.5, 2.8, 2, GRN); D.l(3, 10, 8, 7, GRN2); D.p(9, 6, GRN); }],
  b_metspo: [20, 18, (D, o, f) => {
    const c = o.c ?? ORA, x = 15 + (f ? 1 : -1);
    D.rr(0, 15, 9, 3, GRA2); D.t(3, 15, 5, 6, TRA2); D.l(6, 6, 15, 1, TRA2); D.l(6, 5, 14, 1, TRA2); D.r(4, 11, 3, 2, ROD);
    D.l(15, 1, x, 9, GRA); D.e(x, 11.5, 2.4, 1.6, c); D.tri(x - 1, 14, x + 1, 14, x, 12, c); D.r(x - 2, 15, 5, 1, c); D.p(x - 1, 11, SV); D.r(x + 1, 11, 1, 2, mix(c, 0xffffff, 0.5));
  }, { fr: 2 }],
  b_kattlada: [22, 15, (D, o) => { const c = o.c ?? 0x5a8ad8; D.rr(1, 0, 20, 10, mix(c, 0xffffff, 0.55)); D.r(9, 1, 4, 1, GRA); D.rr(0, 8, 22, 7, c); D.r(0, 8, 22, 1, mul(c, 0.75)); D.rr(6, 3, 10, 10, MORK); D.r(6, 11, 10, 2, SAND); D.p(8, 11, mul(SAND, 0.8)); D.p(12, 12, mul(SAND, 0.8)); D.p(14, 11, mul(SAND, 0.8)); }],
  b_blomfontan: [14, 14, (D, o, f) => {
    const c = o.c ?? 0xe8e4d8, b = o.c2 ?? ROSA;
    D.r(6, 5, 2, 5, GRN); D.e(3.5, 3, 1.5, 1.5, b); D.e(9.5, 3, 1.5, 1.5, b); D.e(6.5, 0.8, 1.5, 1.3, b); D.e(6.5, 5, 1.5, 1.3, b); D.e(6.5, 3, 1.4, 1.4, GUL);
    D.p(2, 6 + f, VATTEN); D.p(11, 7 - f, VATTEN); D.p(4, 7 - f, VATTEN2); D.p(10, 6 + f, VATTEN2);
    D.rr(0, 8, 14, 6, c); D.r(1, 8, 12, 2, VATTEN); D.r(3 + f * 4, 8, 3, 1, 0xd8f2ff); D.r(2, 12, 10, 1, mul(c, 0.85));
  }, { fr: 2 }],
  b_tonfisk: [14, 9, (D, o) => { const c = o.c ?? BLA; D.rr(0, 2, 14, 7, METALL); D.r(0, 4, 14, 4, c); D.e(5.5, 5.6, 2.5, 1.1, VIT); D.p(8, 6, VIT); D.r(9, 5, 1, 3, VIT); D.p(10, 4, VIT); D.p(10, 7, VIT); D.p(4, 5, c); D.e(6.5, 2, 6.5, 2, 0xe4e8ee); D.e(6.5, 2, 5, 1.1, 0xe88c7c); D.p(5, 2, 0xf4c0b4); D.p(9, 2, 0xc87060); }],
  b_mjolkskal: [14, 7, (D, o) => { const c = o.c ?? 0x8e7ad8; D.rr(1, 2, 12, 5, c); D.e(6.5, 2, 6.5, 2, mix(c, 0xffffff, 0.35)); D.e(6.5, 2, 5.2, 1.1, 0xffffff); D.r(5, 5, 4, 1, mix(c, 0xffffff, 0.6)); D.p(4, 4, mix(c, 0xffffff, 0.6)); D.p(9, 4, mix(c, 0xffffff, 0.6)); }],
  b_papperspase: [19, 13, (D, o) => { D.rr(3, 1, 16, 12, PAPP); D.r(5, 1, 13, 1, 0xe0b880); D.l(9, 2, 10, 12, PAPP2); D.l(14, 2, 13, 12, PAPP2); D.tri(18, 1, 18, 12, 15, 7, PAPP2); D.e(4.5, 7, 4, 5.6, 0xe0b880); D.e(4.5, 7.2, 3, 4.6, MORK); D.r(10, 6, 3, 2, o.c ?? ROD); D.p(11, 8, o.c ?? ROD); }],
  b_munkbadd: [24, 10, (D, o) => { const c = o.c ?? ROSA, deg = 0xd8a868; D.e(11.5, 5.5, 11.5, 4.3, deg); D.e(11.5, 4.2, 10.6, 3.3, c); D.e(11.5, 4.4, 4.4, 1.5, mul(deg, 0.62)); const f = [VIT, GUL, BLA, GRN, VIT, LILA]; [[3, 4], [5, 2], [8, 6], [10, 1], [14, 1], [16, 6], [18, 2], [20, 4], [6, 5], [18, 5], [12, 7], [2, 5]].forEach(([x, y], i) => D.p(x, y, f[i % 6])); }],
  b_robotmus: [15, 10, (D, o, f) => { const c = o.c ?? METALL; D.l(3, 6, 0, 3 - f, GRA2); D.p(0, 2 - f, GUL); D.e(8, 2, 1.8, 1.8, BLA); D.e(8, 7, 5.4, 4.6, c); D.del(0, 8, 15, 2); D.tri(12, 4, 14, 6, 12, 7, c); D.p(14, 6, ROSA); D.r(2, 7, 12, 1, GRA2); D.r(5, 4, 3, 2, 0x30d8ff); D.r(10, 4, 1, 2, ROD); D.p(4, 6, GUL); D.e(5, 8, 1.3, 1.3, SV); D.e(11, 8, 1.3, 1.3, SV); D.p(5 + f, 8, GRA); D.p(11 + f, 8, GRA); }, { fr: 2 }],
  b_fjaril: [17, 22, (D, o, f) => {
    const c = o.c ?? ORA;
    D.rr(0, 19, 10, 3, o.c2 ?? LILA); D.l(5, 19, 6, 9, GRA2); D.l(6, 9, 9, 4, GRA2); D.l(9, 4, 13, 3, GRA2);
    if (f) { D.r(12, 3, 1, 5, c); D.r(14, 3, 1, 5, c); } else { D.e(10.5, 4, 2, 2.2, c); D.e(15.5, 4, 2, 2.2, c); D.e(11, 7.5, 1.4, 1.4, mix(c, GUL, 0.6)); D.e(15, 7.5, 1.4, 1.4, mix(c, GUL, 0.6)); D.p(10, 4, VIT); D.p(16, 4, VIT); }
    D.r(13, 2, 1, 7, SV); D.p(12, 1, SV); D.p(14, 1, SV);
  }, { fr: 2 }],
  b_papphus: [28, 26, (D, o) => {
    D.r(19, 2, 3, 7, PAPP2); D.r(2, 11, 24, 15, PAPP); D.tri(0, 11, 27, 11, 13, 0, PAPP2); D.tri(0, 11, 27, 11, 14, 0, PAPP2);
    for (let y = 3; y < 11; y += 3) D.l(13 - y * 1.1, y, 14 + y * 1.1, y, mul(PAPP2, 0.82));
    D.r(2, 11, 24, 1, 0xe0b880); D.e(9.5, 19, 4, 4, MORK); D.r(6, 19, 8, 7, MORK);
    D.r(18, 14, 5, 5, MORK); D.r(20, 14, 1, 5, 0xe0b880); D.r(18, 16, 5, 1, 0xe0b880);
    const h = o.c ?? ROD; D.r(18, 21, 2, 2, h); D.r(21, 21, 2, 2, h); D.r(19, 22, 3, 2, h); D.p(20, 24, h); D.r(11, 5, 4, 1, 0xf0e0c0);
  }],
  b_vipp: [10, 13, (D, o) => { const c = o.c ?? ORA; D.e(2, 1.5, 1.4, 1.4, GRA); D.e(7, 1.5, 1.4, 1.4, GRA); D.p(2, 2, ROSA); D.p(7, 2, ROSA); D.e(4.5, 4, 3, 2.8, 0xc8ccd4); D.e(4.5, 9, 4.4, 3.6, c); D.r(1, 8, 8, 1, VIT); D.r(1, 10, 8, 1, mul(c, 0.75)); D.p(3, 4, SV); D.p(6, 4, SV); D.p(4, 5, ROSA); D.p(5, 5, ROSA); }],
  b_blomtrad: [30, 38, (D, o) => {
    const c = o.c ?? ROSA, s = 0x9ac878;
    sisal(D, 13, 7, 4, 28, s);
    D.e(7, 25, 6.5, 1.8, GRN); D.r(2, 25, 11, 1, GRN2); D.e(23, 17, 6.5, 1.8, GRN); D.r(18, 17, 11, 1, GRN2);
    for (const [x, y, rx, ry] of [[3.5, 5, 3.3, 2.8], [25.5, 5, 3.3, 2.8], [8.5, 2.5, 3.4, 2.4], [20.5, 2.5, 3.4, 2.4], [14.5, 1.6, 3.4, 1.6], [9, 7, 3.4, 2], [20, 7, 3.4, 2]]) D.e(x, y, rx, ry, c);
    D.e(14.5, 5, 9, 3, mul(c, 0.85)); D.e(14.5, 4.5, 6.5, 2.2, GUL); D.p(12, 4, ORA); D.p(16, 5, ORA); D.p(14, 3, ORA);
    D.rr(6, 35, 18, 3, GRN2);
  }],
  b_utkik: [22, 30, (D, o) => {
    const c = o.c ?? 0xd8885a;
    sisal(D, 9, 8, 4, 19); D.e(10.5, 2, 10.5, 6.5, c); D.e(10.5, 1, 8.5, 4.4, mix(c, 0xffffff, 0.55)); D.del(0, 0, 22, 1);
    D.r(1, 5, 1, 1, mul(c, 0.8)); D.rr(2, 27, 18, 3, c);
  }],
  b_svamp: [26, 26, (D, o) => {
    const c = o.c ?? ROD, st = 0xf0e8d0;
    D.e(12.5, 10, 12.5, 9.6, c); D.del(0, 11, 26, 15); D.r(2, 10, 22, 1, st);
    for (const [x, y, rx, ry] of [[5, 6, 1.6, 1.3], [12, 3, 2, 1.5], [19.5, 6, 1.7, 1.3], [9, 8, 1, 0.7], [16, 8, 1, 0.7]]) D.e(x, y, rx, ry, VIT);
    sisal(D, 10, 11, 6, 12, st); D.rr(4, 23, 18, 3, GRN); D.p(7, 22, 0x7cc850); D.p(19, 22, 0x7cc850);
  }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]
export const SAKER_B = [
  // ---- hund, räv och varg
  ['hund', 'hund_tuggring', $t('Tuggring'), 'b_tuggring', { c: GRN }, 6, 'leka', 'H'],
  ['hund', 'hund_pipanka', $t('Pipanka'), 'b_pipanka', { c: GUL }, 8, 'leka', 'HB'],
  ['hund', 'hund_repboll', $t('Boll på rep'), 'b_repboll', { c: ORA }, 9, 'leka', 'H'],
  ['hund', 'hund_apportrulle', $t('Apportrulle'), 'b_dummy', { c: ORA }, 7, 'leka', 'H'],
  ['hund', 'hund_tuggsko', $t('Tuggsko'), 'b_tuggsko', { c: ROD }, 6, 'leka', 'H'],
  ['hund', 'hund_bollkastare', $t('Bollkastare'), 'b_bollkastare', { c: BLA }, 32, 'leka', 'H'],
  ['hund', 'hund_nosmatta', $t('Nosmatta'), 'b_nosmatta', {}, 14, 'leka', 'HG', { platt: true }],
  ['hund', 'hund_kottben', $t('Köttben'), 'b_kottben', {}, 8, 'ata', 'H'],
  ['hund', 'hund_glass', $t('Hundglass'), 'b_hundglass', { c: BLA }, 7, 'ata', 'H'],
  ['hund', 'hund_slickmatta', $t('Slickmatta'), 'b_slickmatta', { c: TURK }, 10, 'ata', 'HK', { platt: true }],
  ['hund', 'hund_benkorg', $t('Korg med tuggben'), 'b_benkorg', { c: TRA }, 18, 'ata', 'H'],
  ['hund', 'hund_fatolj', $t('Hundfåtölj'), 'b_fatolj', { c: 0x5a9a6a }, 38, 'sova', 'HK', { topp: 7 }],
  ['hund', 'hund_kylmatta', $t('Kylmatta'), 'b_kylmatta', {}, 16, 'sova', 'HS', { platt: true }],
  ['hund', 'hund_badkar', $t('Badkar'), 'b_badkar', { c: TURK }, 45, 'bada', 'HB'],
  ['hund', 'hund_hoppring', $t('Hoppring'), 'b_hoppring', { c: ROD }, 28, 'hoppa', 'H'],
  ['hund', 'hund_balansbom', $t('Balansbom'), 'b_balansbom', { c: GUL }, 34, 'springa', 'H'],
  ['hund', 'hund_timmerkoja', $t('Timmerkoja'), 'koja', { c: TRA, c2: TRA3 }, 65, 'gomma', 'H'],
  ['hund', 'hund_lya', $t('Lya'), 'b_lya', {}, 55, 'gomma', 'H'],
  ['hund', 'hund_resebur', $t('Resebur'), 'b_resebur', { c: BLA }, 30, 'gomma', 'HK'],
  ['hund', 'hund_brandpost', $t('Brandpost'), 'b_brandpost', { c: ROD }, 20, 'pynt', 'H'],
  // ---- katt
  ['katt', 'katt_klostunna', $t('Klöstunna'), 'b_klostunna', { c: TURK }, 38, 'klattra', 'KC', { topp: 24 }],
  ['katt', 'katt_palm', $t('Palmklösträd'), 'b_palm', { c: SAND }, 70, 'klattra', 'KC', { topp: 20 }],
  ['katt', 'katt_torn', $t('Klättertorn'), 'b_kattorn', { c: 0x5aa878 }, 75, 'klattra', 'KC', { topp: 37 }],
  ['katt', 'katt_slott', $t('Kattslott'), 'b_slott', {}, 90, 'klattra', 'KC', { topp: 24 }],
  ['katt', 'katt_blomtrad', $t('Blomklösträd'), 'b_blomtrad', { c: ROSA }, 60, 'klattra', 'KC', { topp: 33 }],
  ['katt', 'katt_svamp', $t('Svampklösträd'), 'b_svamp', { c: ROD }, 42, 'klattra', 'KC', { topp: 25 }],
  ['katt', 'katt_utkik', $t('Utkiksbädd'), 'b_utkik', { c: 0xd8885a }, 35, 'klattra', 'KC', { topp: 26 }],
  ['katt', 'katt_kaktus', $t('Klöskaktus'), 'b_kaktus', {}, 24, 'leka', 'K'],
  ['katt', 'katt_klosvag', $t('Klösvåg'), 'b_klosvag', { c: ROD }, 14, 'leka', 'K'],
  ['katt', 'katt_fjaderboll', $t('Fjäderboll'), 'b_fjaderboll', { c: TURK }, 6, 'leka', 'K'],
  ['katt', 'katt_myntasack', $t('Kattmyntepåse'), 'b_myntasack', {}, 6, 'leka', 'K'],
  ['katt', 'katt_metspo', $t('Lekmetspö'), 'b_metspo', { c: ORA }, 12, 'leka', 'K'],
  ['katt', 'katt_robotmus', $t('Robotmus'), 'b_robotmus', {}, 15, 'leka', 'K'],
  ['katt', 'katt_fjaril', $t('Fjäril på pinne'), 'b_fjaril', { c: ORA }, 12, 'leka', 'K'],
  ['katt', 'katt_vippmus', $t('Vippmus'), 'b_vipp', { c: ORA }, 8, 'leka', 'KG'],
  ['katt', 'katt_tonfisk', $t('Tonfiskburk'), 'b_tonfisk', { c: BLA }, 8, 'ata', 'K'],
  ['katt', 'katt_mjolk', $t('Skål med mjölk'), 'b_mjolkskal', { c: 0x8e7ad8 }, 7, 'dricka', 'KG'],
  ['katt', 'katt_blomfontan', $t('Blomfontän'), 'b_blomfontan', {}, 26, 'dricka', 'KG'],
  ['katt', 'katt_munkbadd', $t('Munkbädd'), 'b_munkbadd', { c: ROSA }, 24, 'sova', 'KG'],
  ['katt', 'katt_papperspase', $t('Papperspåse'), 'b_papperspase', { c: ROD }, 5, 'gomma', 'KG'],
  ['katt', 'katt_papphus', $t('Papphus'), 'b_papphus', { c: ROD }, 22, 'gomma', 'KG'],
  ['katt', 'katt_lada', $t('Kattlåda med tak'), 'b_kattlada', { c: 0x5a8ad8 }, 20, 'gomma', 'K'],
];
