// 🐾 PET MODE – fler saker: alla (För alla djur). Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { Duk, mix, mul, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';

// små hjälpare: en liten bild av tecken ('#' = färgad punkt) och omfärgning av redan målade punkter
const bild = (D, x, y, rader, c) => rader.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) if (rad[i] === '#') D.p(x + i, y + j, c); });
const farga = (D, x, y, w, h, fn) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (D.g(i, j) >= 0) { const c = fn(i, j); if (c != null) D.p(i, j, c); } };
const HJARTA = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '];
const STJARNA = ['   #   ', '   #   ', '#######', ' ##### ', '  ###  ', ' ## ## ', ' #   # '];
const KART = 0xc89a62, KART2 = 0xb48650, KART3 = 0xdcb078, MORK = 0x2a1c18, DACK = 0x3a3640;

export const FORMER_A = {
  a_fotboll: [9, 9, (D) => { D.e(4, 4, 4, 4, VIT); D.r(3, 3, 3, 2, SV); D.p(4, 5, SV); for (const [x, y] of [[1, 2], [2, 1], [6, 1], [7, 2], [1, 6], [2, 7], [6, 7], [7, 6], [0, 4], [8, 4], [4, 0], [4, 8]]) D.p(x, y, SV); }],
  a_badboll: [12, 12, (D) => { const f = [ROD, VIT, GUL, VIT, BLA, VIT]; D.e(5.5, 5.5, 5.5, 5.5, VIT); farga(D, 0, 0, 12, 12, (x, y) => f[Math.floor((Math.atan2(y - 5.5, x - 5.5) + Math.PI) / (Math.PI / 3 + 0.001)) % 6]); D.r(5, 5, 2, 2, VIT); }],
  a_pall: [12, 10, (D, o) => { const c = o.c ?? ROD; D.r(1, 3, 2, 7, TRA2); D.r(9, 3, 2, 7, TRA2); D.r(3, 6, 6, 1, TRA3); D.rr(0, 0, 12, 3, c); D.r(2, 0, 8, 1, mix(c, 0xffffff, 0.3)); }],
  a_fatolj: [22, 20, (D, o) => { const c = o.c ?? GRN; D.r(2, 17, 2, 3, TRA3); D.r(18, 17, 2, 3, TRA3); D.rr(3, 0, 16, 13, mul(c, 0.82)); D.r(6, 3, 10, 1, mul(c, 0.7)); D.p(8, 6, mul(c, 0.65)); D.p(13, 6, mul(c, 0.65)); D.rr(3, 10, 16, 7, c); D.r(5, 10, 12, 1, mix(c, 0xffffff, 0.3)); D.rr(0, 6, 5, 12, mul(c, 1.12)); D.rr(17, 6, 5, 12, mul(c, 1.12)); D.r(4, 16, 14, 2, mul(c, 0.7)); }],
  a_sackstol: [20, 14, (D, o) => { const c = o.c ?? LILA; D.e(9.5, 9, 9.5, 5, c); D.e(9.5, 5, 6.5, 5, c); D.e(9.5, 5.5, 4.5, 2.2, mul(c, 0.78)); D.l(3, 10, 8, 12, mul(c, 0.8)); D.l(16, 10, 12, 12, mul(c, 0.8)); D.p(6, 2, mix(c, 0xffffff, 0.45)); D.p(7, 1, mix(c, 0xffffff, 0.45)); }],
  a_bokhylla: [24, 36, (D, o) => {
    const c = o.c ?? TRA, f = [ROD, BLA, GUL, GRN, LILA, ORA, TURK, ROSA, VIT];
    D.r(0, 0, 24, 36, c); D.r(0, 0, 24, 1, mix(c, 0xffffff, 0.25));
    for (let i = 0; i < 4; i++) {
      const y = 2 + i * 8; D.r(2, y, 20, 7, mul(c, 0.5));
      let x = 3, k = i * 3;
      while (x < 20) { const b = 2 + (k * 7 % 2), hh = 4 + (k * 5 % 3); if (x + b > 21) break; if ((i === 1 && x > 12) || (i === 3 && x < 10)) { x += b; k++; continue; } D.r(x, y + 7 - hh, b, hh, f[k % 9]); D.p(x, y + 8 - hh, mix(f[k % 9], 0xffffff, 0.5)); x += b + (k % 4 === 3 ? 1 : 0); k++; }
    }
    D.e(17, 14, 2, 2, ROD); D.p(16, 13, VIT); D.r(4, 29, 4, 4, GULD); D.r(5, 28, 2, 1, GULD); D.r(1, 34, 3, 2, mul(c, 0.7)); D.r(20, 34, 3, 2, mul(c, 0.7));
  }],
  a_affisch: [15, 19, (D, o) => { const c = o.c ?? 0xf8e8d8, m = o.c2 ?? ROD; D.r(0, 1, 15, 18, c); D.r(1, 2, 13, 16, mix(c, m, 0.18)); D.r(0, 0, 15, 2, TRA2); D.r(0, 17, 15, 2, TRA2); D.p(7, 0, SV); if (o.motiv === 'stjarna') { bild(D, 4, 5, STJARNA, m); D.p(2, 4, VIT); D.p(12, 13, VIT); D.p(11, 4, VIT); } else { bild(D, 4, 6, HJARTA, m); D.p(5, 7, mix(m, 0xffffff, 0.6)); D.r(4, 14, 7, 1, mul(c, 0.8)); } }, { vagg: true }],
  a_speldosa: [14, 14, (D, o, f) => { const c = o.c ?? LILA; D.r(1, 0, 12, 8, mul(c, 0.8)); D.r(3, 1, 8, 5, IS); D.p(4, 2, VIT); D.r(1, 8, 12, 5, c); D.r(1, 8, 12, 1, GULD); D.r(6, 10, 2, 2, GULD); D.r(2, 13, 2, 1, GULD); D.r(10, 13, 2, 1, GULD); const x = f ? 7 : 6; D.p(x, 3, 0xf0c8a0); D.r(x, 4, 1, 2, ROSA); D.r(x - 1, 6, 3, 1, ROSA); D.r(x - 2, 7, 5, 1, VIT); D.p(x + (f ? -1 : 1), 4, 0xf0c8a0); D.r(13, 9, 1, 2, GULD); D.p(13, f ? 11 : 8, SV); }, { fr: 2 }],
  a_bubbel: [16, 22, (D, o, f) => { const c = o.c ?? TURK; D.rr(2, 12, 12, 10, c); D.r(2, 16, 12, 2, mix(c, 0xffffff, 0.45)); D.r(6, 9, 4, 3, GRA2); D.r(4, 8, 8, 1, GRA); D.e(11, 14, 1, 1, GUL); D.r(3, 21, 2, 1, GRA2); D.r(11, 21, 2, 1, GRA2); for (const [x, y, r] of f ? [[5, 3, 1.6], [12, 5, 1], [9, 1, 1], [2, 6, 0.8]] : [[4, 5, 1], [11, 2, 1.8], [7, 4, 1], [14, 6, 0.8]]) { D.e(x, y, r, r, 0xbfe8fa); D.p(x - (r > 1 ? 1 : 0), y - (r > 1 ? 1 : 0), 0xffffff); } }, { fr: 2 }],
  a_flakt: [15, 24, (D, o, f) => { const c = o.c ?? BLA; D.rr(2, 21, 11, 3, GRA2); D.r(6, 14, 3, 7, GRA); D.e(7, 7, 7, 7, METALL); D.e(7, 7, 5.6, 5.6, 0xeef4fa); if (f) { D.l(3, 3, 11, 11, c); D.l(4, 3, 11, 10, c); D.l(11, 3, 3, 11, c); D.l(10, 3, 3, 10, c); } else { D.r(7, 2, 1, 11, c); D.r(2, 7, 11, 1, c); D.r(6, 3, 1, 3, c); D.r(8, 9, 1, 3, c); D.r(9, 6, 3, 1, c); D.r(3, 8, 3, 1, c); } D.r(6, 6, 3, 3, SV); D.p(7, 7, GRA); D.p(7, 17, ROD); }, { fr: 2 }],
  a_vattenautomat: [12, 26, (D, o) => { const c = o.c ?? VIT; D.rr(2, 0, 8, 10, 0x9fd6f4); D.r(3, 3, 6, 6, VATTEN2); D.r(3, 1, 1, 6, 0xe8f8ff); D.r(4, 10, 4, 1, BLA); D.rr(1, 11, 10, 13, c); D.r(2, 14, 8, 4, mul(c, 0.82)); D.r(3, 14, 2, 2, BLA); D.r(7, 14, 2, 2, ROD); D.r(3, 17, 6, 1, GRA2); D.r(2, 20, 8, 1, mul(c, 0.82)); D.r(1, 24, 3, 2, GRA2); D.r(8, 24, 3, 2, GRA2); }],
  a_tuggpinne: [15, 5, (D, o) => { const c = o.c ?? 0xd8a070; D.rr(0, 1, 15, 3, c); for (let x = 1; x < 14; x += 3) { D.p(x, 3, mul(c, 0.65)); D.p(x + 1, 2, mul(c, 0.65)); D.p(x + 2, 1, mul(c, 0.65)); } D.r(0, 0, 2, 5, mix(c, 0xffffff, 0.35)); D.r(13, 0, 2, 5, mix(c, 0xffffff, 0.35)); }],
  a_ballong: [11, 26, (D, o) => { const c = o.c ?? ROD; D.e(5, 5.5, 5, 5.5, c); D.r(3, 2, 1, 3, mix(c, 0xffffff, 0.6)); D.p(4, 2, mix(c, 0xffffff, 0.6)); D.r(4, 12, 3, 1, mul(c, 0.8)); D.p(5, 11, c); for (let y = 13; y < 24; y++) D.p(5 + Math.round(Math.sin(y * 0.9)), y, 0xe8e8f0); D.rr(3, 23, 5, 3, GRA2); }],
  a_leklada: [22, 17, (D, o) => { const c = o.c ?? TURK; D.e(4.5, 5, 3.2, 3.2, ROD); D.r(2, 4, 6, 1, VIT); D.e(11, 4, 3, 3, TRA); D.p(8, 1, TRA); D.p(9, 1, TRA); D.p(13, 1, TRA); D.p(14, 1, TRA); D.p(10, 4, SV); D.p(12, 4, SV); D.p(11, 5, TRA3); D.r(15, 2, 5, 6, GUL); D.r(17, 3, 1, 3, BLA); D.r(16, 4, 3, 1, BLA); D.r(0, 7, 22, 10, c); D.r(0, 7, 22, 2, mix(c, 0xffffff, 0.3)); bild(D, 8, 9, ['  #  ', '#####', ' ### ', ' # # '], VIT); D.r(0, 15, 22, 2, mul(c, 0.75)); D.r(1, 11, 1, 2, GULD); D.r(20, 11, 1, 2, GULD); }],
  a_kub: [12, 12, (D, o) => { const c = o.c ?? ORA; D.r(0, 3, 9, 9, c); for (let i = 0; i < 3; i++) { D.r(1 + i, 2 - i, 9, 1, mix(c, 0xffffff, 0.4)); D.r(9 + i, 3 - i, 1, 9, mul(c, 0.7)); } bild(D, 2, 5, [' ### ', '#   #', '#####', '#   #', '#   #'], VIT); }],
  a_ringar: [14, 15, (D) => { D.r(6, 0, 2, 3, GUL); [[1, 9, 12, ROD], [2, 6, 10, ORA], [3, 3, 8, GRN], [4, 0, 6, BLA]].forEach(([x, y, w, c], i) => { if (i === 3) y = 1; D.rr(x, y, w, 3, c); D.r(x + 2, y, w - 4, 1, mix(c, 0xffffff, 0.4)); }); D.r(6, 0, 2, 1, GUL); D.rr(0, 12, 14, 3, TRA); }],
  a_gungbrada: [30, 12, (D, o, f) => { const c = o.c ?? GUL, ya = f ? 3 : 8, yb = f ? 8 : 3; D.tri(11, 11, 18, 11, 14, 6, BLA); D.tri(11, 11, 18, 11, 15, 6, BLA); for (let x = 0; x < 30; x++) { const y = Math.round(ya + (yb - ya) * x / 29); D.r(x, y, 1, 2, c); } D.r(1, ya - 1, 4, 1, ROD); D.r(25, yb - 1, 4, 1, ROD); D.r(5, ya - 3, 1, 3, ROD); D.r(24, yb - 3, 1, 3, ROD); D.r(14, 5, 2, 2, SV); }, { fr: 2 }],
  a_bollhav: [34, 15, (D, o) => { const c = o.c ?? BLA, f = [ROD, GUL, GRN, ROSA, ORA, TURK, LILA]; for (let i = 0; i < 8; i++) { D.e(3.5 + i * 3.9, 4, 2, 2, f[(i * 3 + 1) % 7]); } for (let i = 0; i < 9; i++) { const x = 2 + i * 3.7, k = f[(i * 2) % 7]; D.e(x, 6, 2, 2, k); D.p(x - 1, 5, mix(k, 0xffffff, 0.6)); } D.rr(0, 7, 34, 8, c); D.r(1, 7, 32, 2, mix(c, 0xffffff, 0.35)); for (let x = 4; x < 32; x += 6) D.e(x, 11.5, 1, 1, mix(c, 0xffffff, 0.5)); }],
  a_kartongslott: [32, 32, (D, o) => {
    const c = o.c ?? ROD;
    D.r(15, 0, 1, 8, TRA3); D.tri(16, 0, 16, 4, 21, 2, c);
    D.r(5, 12, 22, 20, KART); for (let x = 9; x < 23; x += 4) D.r(x, 10, 2, 2, KART);
    D.r(0, 6, 9, 26, KART3); D.r(23, 6, 9, 26, KART3); for (const x of [0, 3, 6, 23, 26, 29]) D.r(x, 4, 3, 2, KART3); D.del(2, 4, 1, 2); D.del(5, 4, 2, 2); D.del(25, 4, 1, 2); D.del(28, 4, 2, 2);
    D.r(3, 11, 3, 5, MORK); D.r(26, 11, 3, 5, MORK); D.rr(11, 19, 10, 13, MORK); D.r(11, 22, 10, 10, MORK); D.r(5, 12, 22, 1, KART2); D.r(0, 20, 9, 1, KART2); D.r(23, 20, 9, 1, KART2); D.r(13, 14, 2, 3, c); D.r(17, 14, 2, 3, c);
  }],
  a_varmedyna: [25, 9, (D, o) => { const c = o.c ?? ORA; D.rr(0, 0, 20, 9, c); D.rr(2, 2, 16, 5, mix(c, 0xffe080, 0.55)); for (let x = 3; x < 17; x++) D.p(x, 4 + (((x - 3) >> 1) % 2 ? 1 : -1) * ((x - 3) % 2 ? 1 : 0), ROD); D.r(3, 4, 14, 1, mix(c, 0xffe080, 0.55)); for (let x = 3; x < 17; x += 4) { D.r(x, 3, 2, 1, ROD); D.r(x + 2, 5, 2, 1, ROD); } D.r(20, 4, 3, 1, DACK); D.r(23, 3, 2, 3, DACK); }],
  a_solstol: [27, 18, (D, o) => { const c = o.c ?? BLA; D.t(3, 0, 19, 17, TRA2); D.t(24, 8, 5, 17, TRA2); D.r(18, 16, 4, 2, TRA2); D.r(3, 16, 4, 2, TRA2); for (let x = 4; x < 25; x++) { const y = Math.round(1 + Math.pow((x - 4) / 20, 0.5) * 8); D.r(x, y, 1, 3, ((x - 4) / 3 | 0) % 2 ? mix(c, 0xffffff, 0.75) : c); } D.r(2, 0, 3, 2, TRA); D.r(23, 8, 3, 2, TRA); }],
  a_golvspegel: [13, 28, (D, o) => { const c = o.c ?? GULD; D.l(2, 22, 0, 27, TRA3); D.l(10, 22, 12, 27, TRA3); D.r(1, 26, 2, 2, TRA3); D.r(10, 26, 2, 2, TRA3); D.e(6, 11.5, 6, 11.5, c); D.e(6, 11.5, 4.4, 9.8, 0xcfe8f6); D.l(4, 9, 7, 4, 0xffffff); D.l(5, 13, 8, 8, 0xeaf6fc); D.p(6, 0, mix(c, 0xffffff, 0.5)); }],
  a_radio: [18, 14, (D, o) => { const c = o.c ?? ROD; D.l(14, 4, 17, 0, METALL); D.r(4, 1, 9, 1, GRA2); D.p(4, 2, GRA2); D.p(12, 2, GRA2); D.rr(0, 3, 18, 11, c); D.r(1, 4, 16, 1, mix(c, 0xffffff, 0.3)); D.e(5, 8.5, 3.2, 3.2, DACK); D.p(4, 8, GRA); D.p(6, 8, GRA); D.p(5, 10, GRA); D.p(5, 7, GRA); D.r(10, 6, 6, 2, VIT); D.p(13, 6, ROD); D.p(13, 7, ROD); D.r(10, 10, 2, 2, GULD); D.r(14, 10, 2, 2, GULD); }],
  a_piano: [22, 13, (D, o) => { const c = o.c ?? ROD; D.r(1, 8, 2, 5, mul(c, 0.7)); D.r(19, 8, 2, 5, mul(c, 0.7)); D.rr(0, 0, 22, 9, c); D.r(2, 1, 18, 1, mix(c, 0xffffff, 0.35)); D.r(1, 4, 20, 4, VIT); for (let x = 3; x < 21; x += 3) D.r(x, 7, 1, 1, GRA); for (const x of [3, 6, 12, 15, 18]) D.r(x, 4, 1, 2, SV); D.p(9, 2, GULD); D.p(12, 2, GULD); }],
  a_matbord: [26, 12, (D, o) => { const c = o.c ?? TRA; D.r(2, 1, 9, 2, ROD); D.r(3, 3, 7, 1, ROD); D.r(3, 1, 7, 1, LER); D.r(5, 0, 3, 1, LER); D.r(15, 1, 9, 2, BLA); D.r(16, 3, 7, 1, BLA); D.r(16, 1, 7, 1, VATTEN); D.r(0, 4, 26, 2, c); D.r(0, 4, 26, 1, mix(c, 0xffffff, 0.25)); D.r(2, 6, 2, 6, mul(c, 0.75)); D.r(22, 6, 2, 6, mul(c, 0.75)); D.r(4, 8, 18, 1, mul(c, 0.6)); }],
  a_ljusslinga: [40, 9, (D, o, f) => { const k = [ROD, GUL, GRN, BLA, ROSA, ORA, TURK, LILA]; for (let x = 0; x < 40; x++) D.p(x, Math.round(3 * (1 - ((x - 19.5) / 19.5) ** 2)), DACK); for (let i = 0; i < 8; i++) { const x = 2 + i * 5, y = Math.round(3 * (1 - ((x - 19.5) / 19.5) ** 2)), c = k[i], lyser = (i + f) % 2; D.p(x, y + 1, GRA2); D.r(x - 1, y + 2, 3, 2, lyser ? mix(c, 0xffffff, 0.45) : c); D.p(x, y + 4, lyser ? mix(c, 0xffffff, 0.45) : c); if (lyser) D.p(x, y + 2, 0xffffff); } }, { fr: 2, vagg: true }],
  a_blomlada: [24, 15, (D, o) => { const c = o.c ?? TRA, k = [ROD, GUL, ROSA, LILA, ORA]; for (let i = 0; i < 5; i++) { const x = 2 + i * 5, y = 2 + (i % 2) * 2; D.r(x, y, 1, 9 - y, GRN2); lov(D, x + (i % 2 ? -2 : 2), 7, GRN); D.e(x, y, 1.7, 1.7, k[i]); D.p(x, y, i === 1 ? ORA : GUL); } D.r(0, 9, 24, 5, c); D.r(0, 9, 24, 1, mix(c, 0xffffff, 0.3)); D.r(0, 11, 24, 1, mul(c, 0.8)); D.r(2, 14, 2, 1, mul(c, 0.6)); D.r(20, 14, 2, 1, mul(c, 0.6)); }],
  a_jordglob: [13, 18, (D, o) => { D.rr(3, 15, 7, 3, TRA3); D.r(6, 12, 1, 3, GULD); D.e(6, 6, 5.6, 5.6, o.c ?? VATTEN2); D.e(3.5, 4, 2, 1.6, GRN); D.r(3, 5, 2, 3, GRN); D.p(4, 8, GRN); D.e(8.5, 6.5, 1.6, 2, GRN); D.p(8, 3, GRN); D.p(9, 9, GRN); D.p(6, 10, GRN); D.p(8, 1, VIT); D.p(4, 1, 0xd8f2ff); D.p(6, 0, GULD); }],
  a_parasoll: [27, 30, (D, o) => { const c = o.c ?? ROD; D.e(13, 10, 13, 9, c); D.del(0, 11, 27, 19); farga(D, 0, 0, 27, 11, (x, y) => (Math.floor((Math.atan2(x - 13, 16 - y) + 1.4) / 0.4) % 2 ? VIT : c)); for (let x = 2; x < 26; x += 4) D.del(x, 10, 1, 1); D.r(13, 0, 1, 2, GULD); D.r(13, 11, 1, 17, 0xe8e4d8); D.rr(9, 27, 9, 3, GRA2); }],
  a_badanka: [11, 9, (D, o) => { const c = o.c ?? GUL; D.e(4.5, 6, 4.5, 2.6, c); D.p(0, 4, c); D.p(0, 3, c); D.e(7, 2.5, 2.5, 2.5, c); D.r(9, 3, 2, 1, ORA); D.p(10, 4, ORA); D.p(8, 2, SV); D.r(3, 6, 3, 1, mul(c, 0.8)); D.p(6, 1, mix(c, 0xffffff, 0.6)); }],
  a_dragvagn: [25, 13, (D, o) => { const c = o.c ?? ROD; D.e(7, 2.5, 2.5, 2.5, GUL); D.r(5, 2, 5, 1, VIT); D.r(11, 1, 4, 4, BLA); D.r(2, 4, 16, 5, c); D.r(2, 4, 16, 1, mix(c, 0xffffff, 0.35)); D.r(3, 7, 14, 1, mul(c, 0.8)); D.l(18, 7, 23, 2, DACK); D.r(22, 1, 3, 1, DACK); D.e(5.5, 10, 2.2, 2.2, DACK); D.e(14.5, 10, 2.2, 2.2, DACK); D.p(5, 10, VIT); D.p(14, 10, VIT); }],
  a_skateboard: [18, 6, (D, o) => { const c = o.c ?? GRN; D.e(4, 4, 1.3, 1.3, 0xf0e8d0); D.e(13, 4, 1.3, 1.3, 0xf0e8d0); D.r(3, 3, 3, 1, GRA2); D.r(12, 3, 3, 1, GRA2); D.r(1, 1, 16, 2, c); D.r(0, 0, 2, 2, c); D.r(16, 0, 2, 2, c); D.r(5, 1, 8, 1, o.c2 ?? GUL); }],
  a_kon: [11, 14, (D, o) => { const c = o.c ?? ORA; for (let y = 0; y < 12; y++) { const b = Math.round(1 + y * 0.32); D.r(5 - b + 1, y, b * 2 - 1, 1, c); } D.r(3, 4, 5, 2, VIT); D.r(2, 8, 7, 2, VIT); farga(D, 0, 0, 11, 12, (x, y) => (x < 5 - Math.round(1 + y * 0.32) + 1 || x > 5 + Math.round(1 + y * 0.32) - 1 ? null : undefined)); D.rr(0, 11, 11, 3, c); }],
  a_trappa: [22, 16, (D, o) => { const c = o.c ?? TRA, m = o.c2 ?? ROD; D.r(0, 11, 22, 5, c); D.r(7, 6, 15, 5, c); D.r(14, 1, 8, 5, c); D.r(0, 10, 8, 2, m); D.r(7, 5, 8, 2, m); D.r(14, 0, 8, 2, m); D.r(0, 13, 22, 1, mul(c, 0.8)); D.r(7, 8, 15, 1, mul(c, 0.8)); D.r(14, 3, 8, 1, mul(c, 0.8)); D.r(21, 1, 1, 15, mul(c, 0.7)); }],
  a_vindsnurra: [11, 21, (D, o, f) => { D.r(5, 6, 1, 15, 0xe8e4d8); if (f) { D.tri(5, 5, 9, 1, 10, 6, ROD); D.tri(5, 5, 9, 9, 4, 10, GUL); D.tri(5, 5, 1, 9, 0, 4, BLA); D.tri(5, 5, 1, 1, 6, 0, GRN); } else { D.tri(5, 5, 5, 0, 9, 2, ROD); D.tri(5, 5, 10, 5, 8, 9, GUL); D.tri(5, 5, 5, 10, 1, 8, BLA); D.tri(5, 5, 0, 5, 2, 1, GRN); } D.p(5, 5, VIT); D.r(3, 20, 5, 1, GRA2); }, { fr: 2 }],
  a_gunghast: [25, 20, (D, o) => { const c = o.c ?? 0xc89060, m = o.c2 ?? TRA3; D.l(5, 8, 2, 13, m); D.l(4, 8, 1, 12, m); D.r(7, 11, 2, 6, mul(c, 0.8)); D.r(16, 11, 2, 6, mul(c, 0.8)); D.e(12, 9, 6.5, 3.4, c); D.tri(15, 9, 19, 9, 19, 2, c); D.r(16, 3, 4, 7, c); D.e(20.5, 3.5, 3, 2.2, c); D.r(18, 0, 2, 2, c); D.r(15, 1, 2, 7, m); D.p(17, 1, m); D.p(21, 3, SV); D.p(23, 4, m); D.r(9, 5, 6, 2, ROD); D.r(10, 7, 4, 1, mul(ROD, 0.8)); for (let x = 0; x < 25; x++) { const y = 17 - Math.round(3 * ((x - 12) / 12) ** 2); D.r(x, y, 1, 2, ROD); } }],
  a_sandlada: [30, 12, (D, o) => { const c = o.c ?? TRA; D.r(9, 0, 1, 4, TRA3); D.r(10, 0, 3, 2, ROD); D.e(9, 5.5, 5, 2.5, SAND); D.r(2, 6, 26, 2, SAND); D.p(6, 5, mul(SAND, 0.82)); D.p(12, 6, mul(SAND, 0.82)); D.r(19, 2, 6, 2, BLA); D.r(20, 4, 4, 3, BLA); D.r(19, 2, 6, 1, mix(BLA, 0xffffff, 0.45)); D.r(0, 7, 30, 5, c); D.r(0, 7, 30, 1, mix(c, 0xffffff, 0.3)); D.r(9, 8, 1, 4, mul(c, 0.75)); D.r(20, 8, 1, 4, mul(c, 0.75)); }],
  a_robot: [11, 16, (D, o) => { const c = o.c ?? BLA; D.r(5, 1, 1, 2, GRA2); D.r(4, 0, 3, 1, ROD); D.rr(2, 3, 7, 5, METALL); D.r(3, 5, 2, 2, GUL); D.r(6, 5, 2, 2, GUL); D.rr(1, 8, 9, 5, c); D.r(4, 9, 3, 2, 0xfff0a0); D.p(4, 11, ROD); D.p(6, 11, GRN); D.r(0, 9, 1, 4, GRA2); D.r(10, 9, 1, 4, GRA2); D.r(3, 13, 2, 3, GRA2); D.r(6, 13, 2, 3, GRA2); }],
  a_tag: [27, 11, (D, o) => { const c = o.c ?? ROD; D.r(0, 4, 10, 4, GUL); D.r(0, 4, 10, 1, mix(GUL, 0xffffff, 0.4)); D.r(2, 2, 3, 2, TRA); D.r(5, 1, 3, 3, GRN); D.r(10, 7, 2, 1, DACK); D.r(12, 1, 6, 7, c); D.r(11, 0, 8, 1, mul(c, 0.7)); D.r(13, 2, 3, 3, IS); D.r(18, 4, 8, 4, BLA); D.r(18, 4, 8, 1, mix(BLA, 0xffffff, 0.35)); D.r(22, 1, 2, 3, DACK); D.r(21, 0, 4, 1, DACK); D.p(26, 7, GUL); for (const x of [2.5, 7.5, 14, 22.5]) { D.e(x, 9, 1.5, 1.5, DACK); D.p(Math.round(x), 9, VIT); } }],
  a_drake: [15, 23, (D, o) => { const c = o.c ?? ROD, m = o.c2 ?? GUL; D.tri(7, 0, 1, 6, 7, 6, c); D.tri(7, 0, 13, 6, 7, 6, m); D.tri(1, 6, 7, 6, 7, 15, m); D.tri(13, 6, 7, 6, 7, 15, c); D.r(7, 0, 1, 16, TRA3); D.r(1, 6, 13, 1, TRA3); for (let y = 16; y < 23; y++) D.p(7 + Math.round(Math.sin((y - 16) * 0.9) * 2), y, GRA); D.r(8, 17, 2, 1, BLA); D.r(5, 20, 2, 1, GRN); D.r(8, 22, 2, 1, ROSA); }, { vagg: true }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]
export const SAKER_A = [
  ['alla', 'boll_pip', $t('Pipboll'), 'boll', { c: ROSA, c2: GUL }, 6, 'leka', 'A'],
  ['alla', 'fotboll', $t('Fotboll'), 'a_fotboll', {}, 8, 'leka', 'A'],
  ['alla', 'badboll', $t('Badboll'), 'a_badboll', {}, 9, 'leka', 'A'],
  ['alla', 'badanka', $t('Badanka'), 'a_badanka', {}, 6, 'leka', 'A'],
  ['alla', 'tuggpinne', $t('Tuggpinne'), 'a_tuggpinne', {}, 4, 'leka', 'A'],
  ['alla', 'ballong', $t('Ballong'), 'a_ballong', { c: ROD }, 7, 'leka', 'A'],
  ['alla', 'mjukkub', $t('Mjuk kub'), 'a_kub', { c: ORA }, 8, 'leka', 'A'],
  ['alla', 'ringtorn', $t('Ringtorn'), 'a_ringar', {}, 9, 'leka', 'A'],
  ['alla', 'leksaksrobot', $t('Leksaksrobot'), 'a_robot', { c: BLA }, 12, 'leka', 'A'],
  ['alla', 'leksakstag', $t('Leksakståg'), 'a_tag', { c: ROD }, 14, 'leka', 'A'],
  ['alla', 'vindsnurra', $t('Vindsnurra'), 'a_vindsnurra', {}, 8, 'leka', 'A'],
  ['alla', 'speldosa', $t('Speldosa'), 'a_speldosa', { c: LILA }, 16, 'leka', 'A'],
  ['alla', 'bubbelmaskin', $t('Bubbelmaskin'), 'a_bubbel', { c: TURK }, 22, 'leka', 'A'],
  ['alla', 'leksakspiano', $t('Leksakspiano'), 'a_piano', { c: ROD }, 18, 'leka', 'A'],
  ['alla', 'radio', $t('Radio'), 'a_radio', { c: ROD }, 15, 'leka', 'A'],
  ['alla', 'leksakslada', $t('Leksakslåda'), 'a_leklada', { c: TURK }, 24, 'leka', 'A'],
  ['alla', 'skateboard', $t('Skateboard'), 'a_skateboard', { c: GRN }, 12, 'springa', 'A'],
  ['alla', 'dragvagn', $t('Dragvagn'), 'a_dragvagn', { c: ROD }, 16, 'leka', 'A'],
  ['alla', 'trafikkon', $t('Trafikkon'), 'a_kon', {}, 6, 'springa', 'A'],
  ['alla', 'gunghast', $t('Gunghäst'), 'a_gunghast', {}, 28, 'leka', 'A'],
  ['alla', 'gungbrada', $t('Gungbräda'), 'a_gungbrada', { c: GUL }, 26, 'leka', 'A'],
  ['alla', 'bollhav', $t('Bollhav'), 'a_bollhav', { c: BLA }, 38, 'hoppa', 'A'],
  ['alla', 'sandlada', $t('Sandlåda'), 'a_sandlada', {}, 30, 'leka', 'A'],
  ['alla', 'kartongslott', $t('Kartongslott'), 'a_kartongslott', { c: ROD }, 48, 'gomma', 'A'],
  ['alla', 'djurtrappa', $t('Djurtrappa'), 'a_trappa', {}, 22, 'klattra', 'A', { topp: 14 }],
  ['alla', 'bokhylla', $t('Bokhylla'), 'a_bokhylla', {}, 42, 'klattra', 'A', { topp: 35 }],
  ['alla', 'pall', $t('Pall'), 'a_pall', { c: ROD }, 10, 'klattra', 'A', { topp: 9 }],
  ['alla', 'fatolj', $t('Fåtölj'), 'a_fatolj', { c: GRN }, 36, 'sova', 'A', { topp: 8 }],
  ['alla', 'sackstol', $t('Sittsäck'), 'a_sackstol', { c: LILA }, 24, 'sova', 'A', { topp: 7 }],
  ['alla', 'solstol', $t('Solstol'), 'a_solstol', { c: BLA }, 26, 'sova', 'A', { topp: 5 }],
  ['alla', 'varmedyna', $t('Värmedyna'), 'a_varmedyna', {}, 14, 'sova', 'A', { platt: true }],
  ['alla', 'parasoll', $t('Parasoll'), 'a_parasoll', { c: ROD }, 28, 'sova', 'A'],
  ['alla', 'matbord', $t('Matbord'), 'a_matbord', {}, 20, 'ata', 'A'],
  ['alla', 'vattenautomat', $t('Vattenautomat'), 'a_vattenautomat', {}, 32, 'dricka', 'A'],
  ['alla', 'golvflakt', $t('Golvfläkt'), 'a_flakt', { c: BLA }, 20, 'pynt', 'A'],
  ['alla', 'golvspegel', $t('Golvspegel'), 'a_golvspegel', {}, 22, 'leka', 'A'],
  ['alla', 'jordglob', $t('Jordglob'), 'a_jordglob', {}, 15, 'pynt', 'A'],
  ['alla', 'blomlada', $t('Blomlåda'), 'a_blomlada', {}, 14, 'pynt', 'A'],
  ['alla', 'affisch_hjarta', $t('Hjärtaffisch'), 'a_affisch', { motiv: 'hjarta', c2: ROD }, 9, 'pynt', 'AV'],
  ['alla', 'affisch_stjarna', $t('Stjärnaffisch'), 'a_affisch', { motiv: 'stjarna', c: 0x2f3f7a, c2: GUL }, 9, 'pynt', 'AV'],
  ['alla', 'ljusslinga', $t('Ljusslinga'), 'a_ljusslinga', {}, 16, 'pynt', 'AV'],
  ['alla', 'vaggdrake', $t('Drake'), 'a_drake', {}, 12, 'pynt', 'AV'],
];
