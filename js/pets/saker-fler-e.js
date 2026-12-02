// 🐾 PET MODE – fler saker: gard (Gård och skog). Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { Duk, mix, mul, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';

const MORK = 0x2a1c18, SNO = 0xeef6fb;
// en ring (hjul, däck): allt mellan innerradien och ytterradien
const ring = (D, cx, cy, ry, ri, c) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - ry); x <= Math.ceil(cx + ry); x++) { const d = Math.hypot(x - cx, y - cy); if (d <= ry + 0.3 && d >= ri) D.p(x, y, c); } };

export const FORMER_E = {
  e_traktor: [22, 15, (D, o) => {
    const c = o.c ?? ROD;
    D.r(8, 6, 12, 5, c); D.r(3, 1, 7, 9, c); D.r(4, 2, 5, 4, 0xbfe6f5); D.r(2, 0, 9, 1, mul(c, 0.65)); D.r(16, 2, 1, 4, GRA2); D.r(19, 7, 1, 2, GUL);
    D.e(5, 10, 4, 4, SV); D.e(5, 10, 1.6, 1.6, GUL); D.e(17, 12, 2, 2, SV); D.p(17, 12, GUL);
  }],
  e_vagnshjul: [15, 15, (D) => {
    for (let i = 0; i < 4; i++) { const v = i * Math.PI / 4; D.l(7 - Math.cos(v) * 6, 7 - Math.sin(v) * 6, 7 + Math.cos(v) * 6, 7 + Math.sin(v) * 6, TRA); }
    ring(D, 7, 7, 7, 5.4, TRA2); D.e(7, 7, 1.5, 1.5, TRA3); D.p(7, 7, GRA);
  }],
  e_brunn: [22, 26, (D, o) => {
    const c = o.c ?? ROD;
    D.r(3, 5, 2, 10, TRA2); D.r(17, 5, 2, 10, TRA2); D.r(5, 8, 12, 1, TRA3); D.r(10, 9, 1, 3, SAND); D.r(9, 11, 4, 3, GRA); D.r(9, 11, 4, 1, GRA2);
    D.tri(0, 5, 21, 5, 10, 0, c); D.tri(0, 5, 21, 5, 11, 0, c); D.r(0, 5, 22, 1, mul(c, 0.75));
    D.rr(2, 15, 18, 11, STEN); D.r(1, 14, 20, 2, mix(STEN, 0xffffff, 0.3));
    for (let y = 18; y < 26; y += 3) { D.r(2, y, 18, 1, STEN2); for (let x = 4 + (y % 2 ? 3 : 0); x < 19; x += 6) D.r(x, y - 2, 1, 2, STEN2); }
  }],
  e_fagelskramma: [20, 32, (D, o) => {
    const c = o.c ?? ROD;
    D.r(9, 10, 2, 22, TRA2); D.r(1, 12, 18, 2, TRA2);
    D.r(5, 11, 10, 9, c); D.r(2, 11, 3, 4, c); D.r(15, 11, 3, 4, c); D.r(7, 14, 2, 2, GUL); D.r(11, 16, 2, 2, BLA);
    D.r(0, 12, 2, 2, HALM); D.r(18, 12, 2, 2, HALM); for (let x = 5; x < 15; x += 2) D.r(x, 20, 1, 2, HALM);
    D.r(8, 10, 4, 1, HALM); D.e(9.5, 6.5, 3.4, 3.4, SAND); D.p(8, 6, SV); D.p(11, 6, SV); D.r(8, 8, 4, 1, TRA3); D.p(9, 7, ORA); D.p(10, 7, ORA);
    D.r(4, 3, 12, 1, TRA3); D.r(6, 0, 8, 3, TRA3); D.r(6, 2, 8, 1, GUL);
  }],
  e_pumpa: [13, 11, (D, o) => {
    const c = o.c ?? ORA;
    D.e(6, 6.5, 6, 4, c); D.e(6, 6.5, 3, 4, mix(c, 0xffffff, 0.18)); D.r(6, 3, 1, 8, mul(c, 0.8)); D.l(2, 5, 2, 8, mul(c, 0.8)); D.l(10, 5, 10, 8, mul(c, 0.8));
    D.r(6, 0, 2, 3, GRN2); D.p(8, 1, GRN); D.p(9, 2, GRN);
  }],
  e_melon: [14, 8, (D) => {
    D.e(6.5, 0, 6.5, 7.4, GRN2); D.e(6.5, 0, 5.6, 6.3, 0xd8f0c0); D.e(6.5, 0, 4.8, 5.4, 0xe8485a);
    for (const [x, y] of [[4, 1], [7, 2], [10, 1], [5, 3], [8, 4]]) D.p(x, y, SV);
  }],
  e_kal: [12, 9, (D) => {
    D.e(1.6, 6, 1.6, 2.2, GRN2); D.e(9.4, 6, 1.6, 2.2, GRN2); D.e(5.5, 4.6, 4.6, 3.9, 0x9ccf6a); D.e(5.5, 4, 2.8, 2.6, 0xc8e8a0);
    D.l(5, 2, 5, 7, 0x7ab04e); D.l(3, 4, 5, 6, 0x7ab04e); D.l(8, 4, 6, 6, 0x7ab04e);
  }],
  e_tradkoja: [30, 46, (D, o) => {
    const c = o.c ?? TRA;
    D.e(15, 8, 13, 7.5, GRN2); D.e(6, 14, 6, 5, GRN); D.e(24, 14, 6, 5, GRN); D.e(10, 5, 4, 2.4, GRN); D.e(21, 6, 4, 2.4, GRN);
    D.r(13, 24, 4, 22, TRA2); D.r(12, 41, 6, 5, TRA2); D.r(14, 28, 1, 14, TRA3);
    D.l(6, 26, 13, 33, TRA3); D.l(23, 26, 16, 33, TRA3);
    D.r(7, 13, 16, 11, c); for (let y = 15; y < 24; y += 3) D.r(7, y, 16, 1, mul(c, 0.82));
    D.tri(5, 13, 24, 13, 14, 6, ROD); D.tri(5, 13, 24, 13, 15, 6, ROD); D.r(5, 13, 20, 1, mul(ROD, 0.75));
    D.rr(9, 16, 6, 8, MORK); D.r(18, 16, 3, 3, GUL); D.r(19, 16, 1, 3, TRA3);
    D.r(3, 24, 24, 2, TRA3); D.r(3, 24, 24, 1, mix(TRA, 0xffffff, 0.2));
    D.r(4, 26, 1, 20, TRA3); D.r(8, 26, 1, 20, TRA3); for (let y = 28; y < 46; y += 3) D.r(4, y, 5, 1, SAND);
  }],
  e_repbro: [40, 20, (D) => {
    D.r(1, 1, 3, 19, TRA2); D.r(36, 1, 3, 19, TRA2); D.r(0, 0, 5, 2, TRA3); D.r(35, 0, 5, 2, TRA3);
    for (let x = 4; x < 36; x++) {
      const s = Math.round(4 * (1 - ((x - 19.5) / 16) ** 2)), y = 9 + s;
      D.p(x, 3 + s, SAND); if (x % 4 === 1) D.r(x, 4 + s, 1, 5, SAND);
      D.r(x, y, 1, 2, x % 3 ? TRA : TRA3);
    }
  }],
  e_bambulund: [24, 36, (D) => {
    D.e(11.5, 34.5, 11.5, 1.6, GRN2);
    for (const [x, hh, i] of [[2, 29, 0], [6, 23, 1], [10, 34, 0], [14, 26, 1], [18, 31, 0], [21, 21, 1]]) {
      const c = i ? 0x8cc060 : 0xa4d070; D.r(x, 35 - hh, 2, hh, c);
      for (let y = 35 - hh + 4; y < 34; y += 5) D.r(x, y, 2, 1, 0x5a8a3a);
      lov(D, x + (i ? -2 : 3), 35 - hh + 2, GRN); if (hh > 26) lov(D, x + (i ? 3 : -2), 35 - hh + 11, GRN2);
    }
  }],
  e_iskana: [38, 22, (D) => {
    D.tri(8, 6, 8, 21, 37, 21, IS); D.r(0, 6, 9, 16, SNO); D.r(0, 5, 10, 2, VIT);
    D.l(9, 7, 37, 21, 0x9fd4f0); D.l(9, 8, 35, 21, 0xbfe4f6);
    for (let y = 9; y < 21; y += 4) D.r(1, y, 5, 1, IS); D.l(14, 15, 17, 19, 0xa8d8f0); D.l(22, 17, 24, 20, 0xa8d8f0);
    D.r(3, 0, 1, 5, TRA3); D.r(4, 0, 4, 3, ROD);
  }],
  e_badtunna: [22, 18, (D, o, f) => {
    const c = o.c ?? TRA;
    D.rr(1, 5, 20, 13, c); for (let x = 4; x < 20; x += 3) D.r(x, 6, 1, 12, mul(c, 0.8));
    D.r(1, 8, 20, 1, GRA2); D.r(1, 14, 20, 1, GRA2); D.r(1, 4, 20, 2, mix(c, 0xffffff, 0.25)); D.r(2, 4, 18, 1, VATTEN); D.r(5 + f * 3, 4, 3, 1, 0xd8f2ff); D.r(14 - f * 2, 4, 2, 1, 0xd8f2ff);
    for (const [x, y] of [[6, 2], [7, 0], [12, 1], [16, 2], [15, 0]]) D.p(x, y + ((x + f) % 2), 0xffffff, 170);
  }, { fr: 2 }],
  e_stockhinder: [30, 16, (D) => {
    for (const x of [1, 23]) { D.t(x, 15, x + 4, 4, TRA2); D.t(x + 4, 15, x, 4, TRA2); }
    D.r(2, 6, 26, 3, TRA); D.r(2, 6, 2, 3, SAND); D.r(26, 6, 2, 3, SAND); for (let x = 7; x < 25; x += 5) D.r(x, 7, 2, 1, TRA3);
    D.r(4, 11, 22, 2, TRA3); D.r(4, 11, 1, 2, SAND); D.r(25, 11, 1, 2, SAND);
  }],
  e_kliborste: [13, 22, (D, o) => {
    const c = o.c ?? GUL;
    D.r(5, 2, 3, 18, TRA2); D.r(1, 20, 11, 2, TRA3); D.r(4, 0, 5, 2, ROD); D.r(4, 16, 5, 1, ROD);
    for (let y = 3; y < 16; y++) { if (y % 2) D.r(0, y, 13, 1, c); else D.r(4, y, 5, 1, mul(c, 0.6)); }
  }],
  e_bikupa: [16, 18, (D) => {
    const br = [6, 10, 12, 14, 14];
    for (let i = 0; i < 5; i++) D.rr(8 - br[i] / 2, 1 + i * 3, br[i], 3, i % 2 ? mul(GULD, 0.82) : GULD);
    D.r(7, 12, 2, 3, MORK); D.r(0, 16, 16, 1, TRA2); D.r(2, 17, 2, 1, TRA3); D.r(12, 17, 2, 1, TRA3);
    D.p(14, 3, SV); D.p(15, 3, GUL); D.p(1, 6, GUL); D.p(0, 6, SV);
  }],
  e_lykta: [9, 32, (D, o) => {
    const c = o.c ?? 0x3a3a48;
    D.r(4, 10, 1, 20, c); D.r(2, 30, 5, 2, c); D.r(3, 28, 3, 2, c);
    D.r(2, 3, 5, 6, 0xffe890); D.r(3, 4, 3, 4, 0xfff8d0); D.r(1, 2, 7, 1, c); D.r(1, 9, 7, 1, c); D.r(3, 10, 3, 1, c); D.tri(2, 2, 6, 2, 4, 0, c);
  }],
  e_vedtrave: [25, 15, (D) => {
    const ved = (x, y, i) => { D.e(x, y, 2.2, 2.2, i % 2 ? TRA2 : TRA3); D.e(x, y, 1.3, 1.3, i % 3 ? SAND : 0xd8b070); D.p(x, y, TRA2); };
    for (let i = 0; i < 5; i++) ved(2 + i * 5, 12, i);
    for (let i = 0; i < 4; i++) ved(4.5 + i * 5, 8, i + 1);
    for (let i = 0; i < 3; i++) ved(7 + i * 5, 4, i);
  }],
  e_baverdamm: [34, 14, (D) => {
    D.rr(0, 8, 16, 6, VATTEN); D.r(1, 8, 14, 1, 0xd8f2ff); D.r(3, 11, 4, 1, VATTEN2); D.r(9, 10, 3, 1, VATTEN2);
    D.e(23, 13, 11, 9, mul(TRA3, 0.8)); D.del(0, 14, 34, 10);
    D.t(12, 12, 30, 6, TRA); D.t(14, 7, 31, 12, TRA2); D.t(18, 4, 24, 13, TRA3); D.t(27, 3, 21, 12, TRA); D.l(15, 10, 28, 9, SAND); D.l(20, 12, 32, 10, TRA3);
    D.p(12, 12, SAND); D.p(18, 4, SAND); D.p(27, 3, SAND); D.p(31, 6, SAND); lov(D, 29, 4, GRN);
  }],
  e_flotte: [28, 9, (D) => {
    for (let i = 0; i < 4; i++) { const y = 1 + i * 2; D.r(i % 2, y, 26 + (i % 2), 2, i % 2 ? TRA2 : TRA); D.r(i % 2, y + 1, 26 + (i % 2), 1, mul(i % 2 ? TRA2 : TRA, 0.85)); D.r(25 + (i % 2), y, 2, 2, SAND); }
    D.r(5, 1, 1, 8, VIT); D.r(20, 1, 1, 8, VIT);
  }],
  e_fiskfat: [18, 9, (D, o) => {
    const c = o.c ?? 0x4a80b8;
    D.e(8.5, 6, 8.5, 2.6, BLA); D.e(8.5, 5.6, 7, 1.7, VIT);
    D.e(7.5, 3, 4.5, 2, c); D.tri(11, 3, 14, 0, 14, 5, c); D.r(4, 4, 6, 1, mix(c, 0xffffff, 0.6)); D.p(4, 2, SV); D.r(14, 5, 2, 2, GUL); D.p(2, 5, GRN); D.p(3, 6, GRN);
  }],
  e_kalke: [22, 11, (D, o) => {
    const c = o.c ?? ROD;
    D.r(2, 10, 17, 1, TRA3); D.p(19, 9, TRA3); D.p(20, 8, TRA3); D.p(20, 7, TRA3); D.p(19, 6, TRA3);
    D.r(4, 7, 1, 3, TRA2); D.r(14, 7, 1, 3, TRA2); D.r(1, 5, 18, 2, c); for (let x = 5; x < 18; x += 4) D.r(x, 5, 1, 2, mul(c, 0.75));
    D.l(18, 4, 21, 2, SAND); D.p(21, 3, SAND);
  }],
  e_vindsnurra: [11, 22, (D, o, f) => {
    D.r(5, 6, 1, 16, TRA2);
    const fa = [ROD, GUL, BLA, GRN];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + f * Math.PI / 4; D.tri(5, 5, Math.round(5 + Math.cos(a) * 5), Math.round(5 + Math.sin(a) * 5), Math.round(5 + Math.cos(a + 0.95) * 4), Math.round(5 + Math.sin(a + 0.95) * 4), fa[i]); }
    D.p(5, 5, VIT);
  }, { fr: 2 }],
  e_solros: [13, 30, (D) => {
    D.r(6, 10, 1, 20, GRN2); lov(D, 3, 19, GRN); lov(D, 9, 23, GRN); D.e(6, 29, 3, 0.8, GRN2);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; D.e(6 + Math.cos(a) * 4, 6 + Math.sin(a) * 4, 1.5, 1.5, i % 2 ? GUL : 0xf8d040); }
    D.e(6, 6, 3, 3, TRA3); D.p(5, 5, TRA2); D.p(7, 6, TRA2); D.p(6, 8, TRA2);
  }],
  e_barbuske: [20, 15, (D, o) => {
    const c = o.c ?? ROD;
    D.e(9.5, 9, 9.5, 5.4, GRN2); D.e(5, 6, 5, 4, GRN); D.e(14, 6, 5, 4.4, GRN); D.e(10, 4, 4, 3, 0x6cc070);
    for (const [x, y] of [[3, 6], [7, 9], [10, 5], [14, 8], [16, 5], [5, 11], [12, 11], [8, 3]]) { D.r(x, y, 2, 2, c); D.p(x, y, mix(c, 0xffffff, 0.5)); }
  }],
  e_morotsland: [26, 8, (D) => {
    D.rr(0, 3, 26, 5, LER); D.r(1, 5, 24, 1, mul(LER, 0.75)); D.r(1, 3, 24, 1, mix(LER, 0xffffff, 0.15));
    for (let x = 3; x < 25; x += 5) { D.r(x - 1, 3, 2, 2, ORA); D.l(x - 1, 2, x - 3, 0, GRN); D.l(x, 2, x + 1, 0, GRN); D.p(x - 1, 1, GRN2); D.p(x, 1, GRN2); }
  }],
  e_snoborg: [30, 20, (D) => {
    D.r(1, 6, 28, 14, SNO); for (let x = 1; x < 28; x += 6) D.r(x, 3, 4, 3, SNO);
    for (let y = 10; y < 20; y += 4) { D.r(1, y, 28, 1, IS); for (let x = 5 + (y % 8 ? 3 : 0); x < 28; x += 7) D.r(x, y - 3, 1, 3, IS); }
    D.rr(11, 10, 8, 10, 0x2a4a6e); D.r(12, 10, 6, 1, 0x3a6a96);
    D.r(14, 0, 1, 4, TRA3); D.r(15, 0, 3, 2, ROD);
  }],
  e_lagereld: [15, 14, (D, o, f) => {
    for (const [x, y] of [[1, 12], [4, 13], [10, 13], [13, 12]]) D.r(x, y - 1, 2, 2, STEN);
    D.tri(3, 11, 11, 11, 6 + f * 2, 1 + f, ORA); D.tri(4, 11, 11, 11, 9 - f * 2, 3 - f, ROD); D.tri(5, 11, 10, 11, 7 + f, 5, GUL); D.p(7, 10, 0xfff0a0); D.p(8, 9, 0xfff0a0);
    D.t(1, 12, 12, 9, TRA3); D.t(12, 12, 1, 9, TRA2);
  }, { fr: 2 }],
  e_skottkarra: [22, 13, (D, o) => {
    const c = o.c ?? GRN;
    D.e(10, 3, 5, 2.4, HALM); D.p(8, 1, mul(HALM, 0.8)); D.p(12, 2, mul(HALM, 0.8));
    for (let y = 3; y < 8; y++) { const i = y - 3; D.r(3 + Math.round(i * 0.6), y, 14 - i, 1, c); } D.r(3, 3, 14, 1, mix(c, 0xffffff, 0.3));
    D.r(0, 4, 4, 1, TRA2); D.l(6, 8, 5, 12, GRA2); D.l(13, 8, 17, 10, GRA2);
    D.e(17, 10, 2.2, 2.2, SV); D.p(17, 10, GRA);
  }],
  e_kvarn: [26, 44, (D, o, f) => {
    const c = o.c ?? VIT;
    for (let y = 14; y < 44; y++) { const hb = Math.round(5 + (y - 14) * 0.13); D.r(13 - hb, y, hb * 2, 1, c); }
    D.tri(6, 14, 19, 14, 12, 7, ROD); D.tri(6, 14, 19, 14, 13, 7, ROD);
    D.rr(11, 36, 4, 8, TRA3); D.r(11, 24, 3, 3, 0x3a5a7a); D.r(6, 31, 14, 1, mul(c, 0.85));
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + f * Math.PI / 4, cx = 12, cy = 13, dx = Math.cos(a), dy = Math.sin(a);
      for (let k = 4; k <= 12; k += 0.5) for (let j = 1; j <= 3; j += 0.5) D.p(cx + dx * k - dy * j, cy + dy * k + dx * j, Math.round(k) % 3 ? 0xf0e0b8 : TRA);
      D.l(cx, cy, cx + dx * 12, cy + dy * 12, TRA3);
    }
    D.e(12, 13, 1, 1, SV);
  }, { fr: 2 }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]
export const SAKER_E = [
  ['gard', 'e_traktor', $t('Leksakstraktor'), 'e_traktor', {}, 18, 'leka', 'SBCH'],
  ['gard', 'e_vagnshjul', $t('Vagnshjul'), 'e_vagnshjul', {}, 9, 'pynt', 'SBH'],
  ['gard', 'e_brunn', $t('Brunn'), 'e_brunn', {}, 35, 'dricka', 'SBH'],
  ['gard', 'e_fagelskramma', $t('Fågelskrämma'), 'e_fagelskramma', {}, 22, 'pynt', 'SBCH'],
  ['gard', 'e_pumpa', $t('Pumpa'), 'e_pumpa', {}, 7, 'ata', 'SBC'],
  ['gard', 'e_melon', $t('Melonbit'), 'e_melon', {}, 6, 'ata', 'SBC'],
  ['gard', 'e_kal', $t('Kålhuvud'), 'e_kal', {}, 5, 'ata', 'SG'],
  ['gard', 'e_tradkoja', $t('Trädkoja'), 'e_tradkoja', {}, 80, 'gomma', 'C', { topp: 22 }],
  ['gard', 'e_repbro', $t('Repbro'), 'e_repbro', {}, 38, 'klattra', 'CH', { topp: 8 }],
  ['gard', 'e_bambulund', $t('Bambulund'), 'e_bambulund', {}, 32, 'ata', 'C'],
  ['gard', 'e_iskana', $t('Iskana'), 'e_iskana', {}, 48, 'springa', 'B', { topp: 15 }],
  ['gard', 'e_badtunna', $t('Badtunna'), 'e_badtunna', {}, 34, 'bada', 'BC'],
  ['gard', 'e_gult_stall', $t('Gult stall'), 'skjul', { c: 0xe8b83a }, 75, 'gomma', 'S'],
  ['gard', 'e_stockhinder', $t('Stockhinder'), 'e_stockhinder', {}, 20, 'hoppa', 'SH'],
  ['gard', 'e_kliborste', $t('Kliborste'), 'e_kliborste', {}, 16, 'leka', 'S'],
  ['gard', 'e_bikupa', $t('Bikupa'), 'e_bikupa', {}, 14, 'pynt', 'SBCH'],
  ['gard', 'e_lykta', $t('Lyktstolpe'), 'e_lykta', {}, 18, 'pynt', 'SBCH'],
  ['gard', 'e_vedtrave', $t('Vedtrave'), 'e_vedtrave', {}, 15, 'klattra', 'BCH', { topp: 12 }],
  ['gard', 'e_baverdamm', $t('Bäverdamm'), 'e_baverdamm', {}, 36, 'bada', 'B'],
  ['gard', 'e_flotte', $t('Flotte'), 'e_flotte', {}, 20, 'sova', 'B', { platt: true }],
  ['gard', 'e_fiskfat', $t('Fiskfat'), 'e_fiskfat', {}, 10, 'ata', 'BH'],
  ['gard', 'e_kalke', $t('Kälke'), 'e_kalke', {}, 18, 'leka', 'SB'],
  ['gard', 'e_solros', $t('Solros'), 'e_solros', {}, 9, 'pynt', 'SBCH'],
  ['gard', 'e_barbuske', $t('Bärbuske'), 'e_barbuske', {}, 14, 'ata', 'SCH'],
  ['gard', 'e_blabarsbuske', $t('Blåbärsbuske'), 'e_barbuske', { c: 0x4a5ad0 }, 14, 'ata', 'BCH'],
  ['gard', 'e_morotsland', $t('Morotsland'), 'e_morotsland', {}, 12, 'ata', 'SG', { platt: true }],
  ['gard', 'e_snoborg', $t('Snöborg'), 'e_snoborg', {}, 42, 'gomma', 'B'],
  ['gard', 'e_lagereld', $t('Lägereld'), 'e_lagereld', {}, 16, 'pynt', 'SBCH'],
  ['gard', 'e_skottkarra', $t('Skottkärra'), 'e_skottkarra', {}, 20, 'pynt', 'SBCH'],
  ['gard', 'e_kvarn', $t('Väderkvarn'), 'e_kvarn', {}, 70, 'pynt', 'SBCH'],
];
