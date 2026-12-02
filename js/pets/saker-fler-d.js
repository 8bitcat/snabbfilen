// 🐾 PET MODE – fler saker: akvarium och terrarium. Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { Duk, mix, mul, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';

const MORK = 0x2a1c18, GLAS = 0x9fe0f0;
// ett runt hål rakt igenom (så att vattnet syns och fisken kan simma igenom)
const hal = (D, cx, cy, rx, ry) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.3), dy = (y - cy) / (ry + 0.3); if (dx * dx + dy * dy <= 1) D.del(x, y, 1, 1); } };

export const FORMER_D = {
  // ---------------------------------------------------------------- akvarium
  d_sjohast: [10, 15, (D, o) => {
    const c = o.c ?? ORA, l = mix(c, 0xffffff, 0.45), m = mul(c, 0.7);
    D.e(4.5, 2.5, 2.2, 2, c); D.r(6, 3, 4, 1, c); D.p(4, 0, m); D.p(2, 1, m); D.p(2, 3, m); D.p(5, 2, SV);
    D.r(3, 4, 3, 2, c); D.e(4.5, 7.5, 2.8, 2.6, c); D.r(5, 6, 2, 4, l); D.p(5, 7, m); D.p(5, 9, m); D.r(0, 6, 2, 3, GUL);
    D.r(3, 10, 3, 1, c); D.r(3, 11, 2, 1, c); D.r(3, 12, 2, 1, c); D.r(4, 13, 4, 1, c); D.r(7, 11, 1, 2, c); D.p(6, 11, c);
  }],
  d_fyr: [8, 16, (D, o, f) => {
    const c = o.c ?? ROD;
    D.r(3, 0, 2, 1, c); D.r(2, 1, 4, 1, c); D.r(1, 2, 6, 1, c); D.r(2, 3, 4, 2, f % 2 ? 0xfff8c0 : GUL); D.r(1, 5, 6, 1, GRA2);
    for (let y = 6; y < 16; y++) { const x = y < 11 ? 2 : 1; D.r(x, y, 8 - 2 * x, 1, ((y - 6) / 2 | 0) % 2 ? c : VIT); }
    D.r(3, 14, 2, 2, MORK); D.p(4, 8, MORK);
  }, { fr: 2 }],
  d_stenbro: [18, 9, (D, o) => {
    const c = o.c ?? STEN;
    D.e(8.5, 8, 8.5, 7.5, c); hal(D, 8.5, 8.5, 5, 4.5);
    for (const [x, y] of [[2, 6], [4, 3], [8, 2], [12, 3], [15, 6], [1, 8], [16, 8], [6, 2]]) D.p(x, y, mul(c, 0.72));
    for (const [x, y] of [[3, 5], [10, 1], [14, 5]]) D.p(x, y, mix(c, 0xffffff, 0.3));
    D.r(6, 1, 3, 1, GRN); D.p(12, 2, GRN); D.p(2, 4, GRN);
  }],
  d_tunna: [13, 10, (D, o) => {
    const c = o.c ?? TRA;
    D.e(6, 5, 6, 4.5, c); D.r(1, 3, 11, 1, mul(c, 0.82)); D.r(1, 7, 11, 1, mul(c, 0.82));
    D.r(3, 1, 1, 9, GRA2); D.r(7, 1, 1, 9, GRA2);
    D.e(10.5, 5, 1.6, 3.2, mix(c, 0xffffff, 0.3)); D.e(10.5, 5, 1, 2.4, MORK);
  }],
  d_kanon: [15, 10, (D) => {
    const j = 0x3a3a44;
    D.r(1, 8, 9, 2, TRA3);
    D.l(4, 4, 13, 1, 0x6a6a78); D.l(4, 5, 13, 2, j); D.l(4, 6, 13, 3, j); D.l(4, 7, 13, 4, j);
    D.r(13, 0, 2, 6, 0x55555f); D.p(14, 2, SV); D.p(14, 3, SV); D.e(3.5, 6, 1.8, 1.8, j);
    D.e(7, 7, 2.6, 2.6, TRA2); D.p(7, 7, GULD); D.p(7, 5, TRA3); D.p(5, 7, TRA3); D.p(9, 7, TRA3);
  }],
  d_treudd: [9, 15, (D, o) => {
    const c = o.c ?? GULD;
    D.r(4, 0, 1, 14, c); D.r(1, 5, 7, 1, c); D.r(1, 1, 1, 5, c); D.r(7, 1, 1, 5, c);
    D.p(0, 2, c); D.p(2, 2, c); D.p(6, 2, c); D.p(8, 2, c); D.p(3, 1, c); D.p(5, 1, c);
    D.r(3, 9, 3, 1, ROD); D.e(4, 14, 3.4, 1, SAND);
  }],
  d_snackhus: [12, 12, (D, o) => {
    const c = o.c ?? 0xf0a878, m = mul(c, 0.7), l = mix(c, 0xffffff, 0.45);
    D.r(6, 0, 2, 2, l); D.rr(4, 2, 6, 3, c); D.rr(2, 4, 9, 4, l); D.rr(0, 7, 12, 5, c);
    D.r(4, 4, 6, 1, m); D.r(1, 7, 10, 1, m); D.p(7, 1, m);
    D.r(5, 9, 3, 3, MORK); D.p(6, 8, MORK); D.p(2, 9, VIT); D.p(10, 10, VIT); D.p(9, 5, VIT);
  }],
  d_krabba: [13, 8, (D, o, f) => {
    const c = o.c ?? ROD;
    for (const x of [3, 5, 7, 9]) { D.p(x, 6, c); D.p(x + (f % 2 ? (x < 6 ? -1 : 1) : 0), 7, c); }
    D.e(6, 4.5, 3.6, 2.2, c); D.p(4, 2, c); D.p(8, 2, c); D.p(4, 1, VIT); D.p(8, 1, VIT);
    D.p(3, 4, c); D.p(9, 4, c); D.e(1.5, 2 + (f % 2), 1.5, 1.3, c); D.e(10.5, 3 - (f % 2), 1.5, 1.3, c);
    D.r(5, 5, 3, 1, mul(c, 0.65)); D.p(5, 3, mix(c, 0xffffff, 0.45));
  }, { fr: 2 }],
  d_blackfisk: [11, 12, (D, o, f) => {
    const c = o.c ?? 0xb07ae0;
    for (let i = 0; i < 4; i++) for (let y = 6; y < 12; y++) D.p(2 + i * 2 + ((y + i + f) % 2 ? 0 : (i < 2 ? -1 : 1)), y, y === 11 ? mix(c, 0xffffff, 0.45) : c);
    D.e(5, 3.5, 4, 3.5, c); D.r(3, 3, 2, 2, VIT); D.r(6, 3, 2, 2, VIT); D.p(4, 4, SV); D.p(6, 4, SV); D.p(5, 6, mul(c, 0.6)); D.p(3, 1, mix(c, 0xffffff, 0.5));
  }, { fr: 2 }],
  d_sjoborre: [13, 10, (D, o) => {
    const c = o.c ?? 0x4a2a6a, t = 0xc8a0f0;
    for (const [x, y] of [[0, 8], [1, 3], [6, 0], [11, 3], [12, 8], [3, 1], [9, 1]]) { D.l(6, 6, x, y, t); }
    D.e(6, 6.5, 3.6, 3, c); D.p(5, 5, mix(c, 0xffffff, 0.45)); D.p(4, 6, mix(c, 0xffffff, 0.45)); D.p(8, 8, mul(c, 0.7));
  }],
  d_anemon: [11, 10, (D, o, f) => {
    const c = o.c ?? 0xf07a9a;
    for (let i = 0; i < 5; i++) { const x1 = 1 + i * 2 + (f % 2 ? (i % 2 ? 1 : -1) : 0), y1 = 1 + (i % 2); D.l(3 + i, 6, x1, y1, c); D.p(x1, y1, mix(c, 0xffffff, 0.65)); }
    D.rr(3, 6, 5, 4, mul(c, 0.75)); D.r(4, 6, 3, 1, c);
  }, { fr: 2 }],
  d_kelp: [9, 16, (D, o, f) => {
    const c = o.c ?? 0x6a7a22, c2 = o.c2 ?? 0xa8b840;
    for (let y = 0; y < 16; y++) { const x = 4 + Math.round(Math.sin(y / 3 + f * 1.3)); D.p(x, 15 - y, c); if (y % 3 === 2) D.e(x + (y % 2 ? 2 : -2), 15 - y, 1.6, 1, c2); }
  }, { fr: 2 }],
  d_flaskpost: [13, 7, (D, o) => {
    const g = o.c ?? 0xa8e8c8;
    D.rr(0, 1, 9, 6, g, 235); D.r(9, 2, 2, 4, g, 235); D.r(11, 2, 2, 4, TRA2);
    D.r(2, 2, 5, 4, 0xf8ecc8); D.r(4, 2, 1, 4, ROD); D.p(2, 3, 0xc8b890); D.p(6, 4, 0xc8b890);
  }],
  d_dykklocka: [11, 14, (D, o) => {
    const c = o.c ?? GULD;
    D.e(5, 6, 5, 5.4, c); D.del(0, 9, 11, 5); D.r(0, 9, 11, 2, mul(c, 0.78)); D.r(4, 0, 3, 1, GRA);
    D.r(1, 11, 1, 3, GRA2); D.r(9, 11, 1, 3, GRA2);
    D.e(5, 5, 2.2, 2.2, mul(c, 0.65)); D.e(5, 5, 1.3, 1.3, GLAS); D.p(1, 9, mix(c, 0xffffff, 0.5)); D.p(5, 9, mix(c, 0xffffff, 0.5)); D.p(9, 9, mix(c, 0xffffff, 0.5));
  }],
  d_stenhuvud: [9, 14, (D, o) => {
    const c = o.c ?? 0xa8a498, l = mix(c, 0xffffff, 0.3);
    D.r(2, 12, 5, 2, mul(c, 0.75)); D.rr(1, 0, 7, 12, c); D.r(0, 4, 1, 4, c); D.r(8, 4, 1, 4, c);
    D.r(1, 3, 7, 1, mul(c, 0.6)); D.r(2, 4, 2, 1, SV); D.r(5, 4, 2, 1, SV);
    D.r(4, 4, 1, 4, l); D.r(3, 7, 3, 1, l); D.r(2, 9, 5, 1, mul(c, 0.5)); D.p(2, 0, GRN); D.p(3, 0, GRN); D.p(6, 1, GRN);
  }],
  d_pagod: [14, 16, (D, o) => {
    const t = o.c ?? ROD, t2 = mul(t, 0.75), v = 0xf0e0c0;
    D.r(6, 0, 2, 2, GULD); D.r(4, 2, 6, 1, t); D.p(3, 1, t); D.p(10, 1, t); D.r(5, 3, 4, 2, v);
    D.r(2, 5, 10, 1, t); D.r(3, 6, 8, 1, t2); D.p(1, 4, t); D.p(12, 4, t); D.r(4, 7, 6, 3, v); D.r(6, 8, 2, 1, MORK);
    D.r(0, 10, 14, 1, t); D.r(1, 11, 12, 1, t2); D.p(0, 9, t); D.p(13, 9, t); D.r(2, 12, 10, 4, v); D.r(6, 13, 2, 3, MORK); D.p(3, 13, MORK); D.p(10, 13, MORK);
  }],
  d_vattenhjul: [13, 13, (D, o, f) => {
    const c = o.c ?? TRA2;
    D.e(6, 6, 5.6, 5.6, c); hal(D, 6, 6, 3.9, 3.9);
    D.t(1, 12, 5, 6, STEN2); D.t(10, 12, 6, 6, STEN2); D.r(0, 12, 4, 1, STEN2); D.r(9, 12, 4, 1, STEN2);
    const a = f * Math.PI / 8;
    for (let i = 0; i < 4; i++) { const v = a + i * Math.PI / 4, x = Math.cos(v), y = Math.sin(v); D.l(6 - x * 5, 6 - y * 5, 6 + x * 5, 6 + y * 5, TRA); D.p(6 + x * 6, 6 + y * 6, VATTEN2); D.p(6 - x * 6, 6 - y * 6, HALM); }
    D.p(6, 6, GULD);
  }, { fr: 2 }],
  d_kristall: [10, 9, (D, o, f) => {
    const c = o.c ?? 0x8af0a8, l = mix(c, 0xffffff, 0.6);
    D.tri(0, 8, 3, 8, 2, 4, mul(c, 0.8)); D.tri(6, 8, 9, 8, 8, 3, mul(c, 0.88)); D.tri(3, 8, 7, 8, 5, 0, c);
    D.l(5, 1, 4, 7, l); D.p(2, 5, l); D.p(8, 4, l); D.r(0, 8, 10, 1, STEN2);
    if (f % 2) { D.p(5, 0, 0xffffff); D.p(1, 2, 0xffffff, 200); D.p(9, 1, 0xffffff, 200); D.l(5, 2, 5, 6, 0xffffff); }
  }, { fr: 2 }],
  d_mussla: [12, 9, (D, o, f) => {
    const c = o.c ?? 0xf0b8c8, m = mul(c, 0.7);
    if (f % 2) {
      D.e(5.5, 2.5, 5.5, 2.4, c); for (const x of [1, 3, 5.5, 8, 10]) D.l(5.5, 0, x, 4, m);
      D.r(2, 4, 8, 2, 0x7a3a50); D.e(5.5, 7, 5.5, 1.8, mul(c, 0.88)); D.e(5.5, 5, 1.3, 1.3, VIT); D.p(5, 4, 0xffffff);
    } else {
      D.e(5.5, 7, 5.5, 1.8, mul(c, 0.88)); D.e(5.5, 5, 5.5, 2.6, c); for (const x of [1, 3, 5.5, 8, 10]) D.l(5.5, 2, x, 6, m); D.r(1, 6, 10, 1, 0x7a3a50);
    }
  }, { fr: 2 }],
  d_haj: [17, 9, (D, o) => {
    const c = o.c ?? 0x8a96a6;
    D.tri(0, 1, 0, 8, 4, 5, c); D.del(0, 4, 1, 2); D.tri(7, 3, 11, 3, 8, 0, c); D.tri(7, 7, 11, 7, 8, 8, mul(c, 0.8));
    D.e(9, 5, 6.5, 2.6, c); D.r(6, 6, 9, 1, VIT); D.r(7, 7, 6, 1, VIT);
    D.p(13, 4, SV); D.r(12, 6, 3, 1, 0x8a2a2a); D.p(13, 6, VIT); D.p(10, 4, mul(c, 0.7)); D.p(10, 5, mul(c, 0.7));
  }],
  d_rorgrotta: [14, 11, (D, o) => {
    const c = o.c ?? 0x4ab070, l = mix(c, 0xffffff, 0.35);
    D.e(6.5, 10, 6.5, 9.4, c); hal(D, 6.5, 10.5, 3.2, 6);
    D.r(0, 8, 4, 3, l); D.r(10, 8, 4, 3, l); D.p(1, 9, mul(c, 0.6)); D.p(12, 9, mul(c, 0.6));
    D.l(3, 3, 5, 2, l); D.r(6, 1, 2, 1, l);
  }],
  d_ananas: [11, 16, (D, o) => {
    const c = o.c ?? 0xf0a828;
    D.tri(3, 5, 7, 5, 5, 0, GRN); D.l(1, 2, 4, 5, GRN2); D.l(9, 2, 6, 5, GRN2); D.p(1, 1, GRN2); D.p(9, 1, GRN2);
    D.e(5, 10.5, 4.6, 5.2, c);
    for (let y = 6; y < 16; y++) for (let x = 0; x < 11; x++) if (D.g(x, y) === c && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)) D.p(x, y, mul(c, 0.78));
    D.r(4, 12, 3, 4, 0x4a2a18); D.p(5, 11, 0x4a2a18); D.r(6, 8, 2, 2, 0xbfeaf8);
  }],
  d_raket: [11, 16, (D, o) => {
    const c = o.c ?? ROD;
    D.tri(0, 15, 2, 15, 2, 10, c); D.tri(10, 15, 8, 15, 8, 10, c);
    D.r(5, 0, 1, 1, c); D.r(4, 1, 3, 1, c); D.r(3, 2, 5, 2, c); D.r(3, 4, 5, 9, VIT); D.r(3, 10, 5, 1, c);
    D.r(4, 6, 3, 3, GRA2); D.r(5, 7, 1, 1, GLAS); D.p(5, 6, GLAS); D.p(4, 7, GLAS); D.p(6, 7, GLAS); D.p(5, 8, GLAS); D.r(4, 13, 3, 2, GRA2); D.p(5, 15, ORA);
  }],
  d_sandslott: [17, 12, (D, o) => {
    const c = o.c ?? 0xe8c070, m = mul(c, 0.78);
    D.r(3, 6, 11, 6, c); D.r(0, 3, 4, 9, c); D.r(13, 3, 4, 9, c); D.r(6, 2, 5, 5, mix(c, 0xffffff, 0.2));
    for (const [x, y] of [[0, 2], [3, 2], [13, 2], [6, 1], [8, 1], [10, 1]]) D.p(x, y, c);
    D.r(7, 8, 3, 4, 0x6a4a28); D.p(8, 7, 0x6a4a28); D.p(1, 5, 0x6a4a28); D.p(15, 5, 0x6a4a28); D.p(8, 4, 0x6a4a28);
    for (const [x, y] of [[4, 9], [12, 8], [2, 10], [15, 9], [5, 7], [11, 10]]) D.p(x, y, m);
    D.r(15, 0, 1, 3, TRA3); D.p(16, 0, ROD); D.p(16, 1, ROD);
  }],
  d_ratt: [13, 13, (D, o) => {
    const c = o.c ?? TRA2;
    for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4; D.l(6, 6, 6 + Math.cos(v) * 4, 6 + Math.sin(v) * 4, TRA); }
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const d = Math.hypot(x - 6, y - 6); if (d >= 3.7 && d <= 5.2) D.p(x, y, c); }
    for (const [x, y] of [[6, 0], [6, 12], [0, 6], [12, 6]]) D.p(x, y, mix(TRA, 0xffffff, 0.25));
    D.e(6, 6, 1.2, 1.2, GULD); D.p(6, 6, mul(GULD, 0.7));
  }],
  // ---------------------------------------------------------------- terrarium
  d_odlematta: [24, 14, (D, o) => {
    const c = o.c ?? 0xe8843a, c2 = o.c2 ?? 0xf8e0a0, b = 0x8cc060;
    D.r(1, 0, 2, 13, b); D.r(21, 0, 2, 13, b); for (const y of [4, 8]) { D.r(1, y, 2, 1, 0x5a8a3a); D.r(21, y, 2, 1, 0x5a8a3a); }
    D.r(0, 12, 4, 2, TRA3); D.r(20, 12, 4, 2, TRA3);
    for (let x = 3; x < 21; x++) { const u = 1 - ((x - 11.5) / 9) ** 2, y0 = 2 + Math.round(3 * u), y1 = 3 + Math.round(6 * u); D.r(x, y0, 1, y1 - y0 + 1, ((x + 1) / 3 | 0) % 2 ? c : c2); D.p(x, y1, mul(c, 0.7)); }
  }],
  d_korkror: [22, 10, (D, o) => {
    const c = o.c ?? 0xa87a50;
    D.rr(1, 1, 20, 9, c); for (let x = 6; x < 20; x += 2) D.r(x, 2 + (x * 5) % 5, 1, 2, mul(c, 0.7)); for (const [x, y] of [[9, 2], [14, 5], [17, 3], [11, 7]]) D.p(x, y, mix(c, 0xffffff, 0.3));
    D.r(19, 2, 2, 7, mul(c, 0.8)); D.e(3.5, 5.5, 2.8, 4.2, mix(c, 0xffffff, 0.4)); D.e(3.5, 5.5, 1.7, 3, MORK);
    D.r(10, 0, 4, 1, GRN); D.p(13, 1, GRN);
  }],
  d_lian: [26, 24, (D, o) => {
    const c = o.c ?? 0x6a9a3a;
    D.r(1, 2, 2, 22, TRA2); D.r(23, 2, 2, 22, TRA2); D.r(0, 22, 4, 2, TRA3); D.r(22, 22, 4, 2, TRA3); for (const y of [8, 15]) { D.p(1, y, TRA3); D.p(24, y, TRA3); }
    for (let x = 2; x < 24; x++) { const y = 3 + Math.round(8 * (1 - ((x - 12.5) / 10.5) ** 2)); D.r(x, y, 1, 2, x % 3 ? c : mul(c, 0.65)); }
    for (const [x, n] of [[6, 2], [12, 5], [18, 3]]) { const y = 5 + Math.round(8 * (1 - ((x - 12.5) / 10.5) ** 2)); D.l(x, y, x, y + n, mul(c, 0.8)); D.e(x, y + n + 1, 1.4, 1.6, GRN); D.p(x, y + n, 0x7cc850); }
    D.p(9, 9, ROSA); D.p(15, 9, ROSA); D.r(0, 1, 4, 1, GRN); D.r(22, 1, 4, 1, GRN);
  }],
  d_bromelia: [14, 12, (D, o) => {
    const c = o.c ?? 0xe8433c;
    for (const [x, y, k] of [[0, 6, 0], [13, 6, 0], [1, 10, 1], [12, 10, 1], [2, 2, 1], [11, 2, 1], [4, 0, 0], [9, 0, 0]]) D.t(6, 10, x, y, k ? GRN2 : GRN);
    D.r(5, 10, 4, 2, GRN2); D.tri(5, 8, 8, 8, 6, 2, c); D.tri(5, 8, 8, 8, 7, 2, c); D.p(6, 1, GUL); D.p(7, 1, GUL); D.p(6, 5, mix(c, 0xffffff, 0.4));
  }],
  d_orkide: [12, 18, (D, o) => {
    const c = o.c ?? 0xf8c8e0;
    D.l(5, 12, 5, 4, GRN2); D.l(5, 4, 8, 2, GRN2); D.r(4, 5, 1, 7, TRA);
    D.e(2.5, 11, 2.5, 1, GRN); D.e(8.5, 11, 2.5, 1, GRN);
    for (const [x, y] of [[9, 2], [2, 5], [8, 7]]) { D.e(x, y, 1.7, 1.7, c); D.p(x, y, LILA); D.p(x, y + 1, GUL); }
    kruka(D, 5, 18, o.kruka ?? 0x6a8ab8);
  }],
  d_dimma: [14, 12, (D, o, f) => {
    const c = o.c ?? 0x4a5a68;
    D.rr(1, 5, 10, 7, c); D.r(2, 6, 8, 1, mix(c, 0xffffff, 0.3)); D.r(6, 9, 4, 1, SV); D.r(6, 10, 4, 1, SV); D.r(3, 9, 2, 2, f % 2 ? 0x70ffd0 : 0x30a080);
    D.r(8, 3, 3, 2, GRA);
    if (f % 2) { D.e(11, 1.5, 2.2, 1.5, VIT, 190); D.p(8, 0, VIT, 150); D.p(6, 2, VIT, 150); } else { D.e(10, 2, 2, 1.5, VIT, 190); D.p(13, 1, VIT, 150); D.p(7, 1, VIT, 150); }
  }, { fr: 2 }],
  d_termo: [8, 16, (D) => {
    D.r(3, 12, 2, 4, TRA2); D.rr(1, 0, 6, 13, VIT); D.r(3, 2, 2, 8, 0xc8ccd4); D.r(3, 5, 2, 5, ROD); D.e(3.5, 10, 1.5, 1.5, ROD);
    for (const y of [2, 4, 6, 8]) D.p(6, y, GRA2); D.p(3, 10, 0xff9a90);
  }],
  d_ormgrotta: [22, 14, (D, o) => {
    const c = o.c ?? 0xc89868;
    D.e(10.5, 13, 10.5, 10.5, c); for (const [x, y] of [[3, 9], [6, 6], [16, 7], [18, 11], [13, 5], [2, 12]]) D.p(x, y, mul(c, 0.75));
    D.e(10.5, 13.5, 4.4, 6, MORK);
    for (let x = 5; x < 16; x++) D.r(x, 2 + (x === 5 || x === 15 ? 1 : 0), 1, 2, x % 3 ? 0x5ab048 : GUL);
    D.l(5, 4, 2, 8, 0x5ab048); D.p(1, 9, 0x5ab048);
    D.r(15, 0, 4, 3, 0x5ab048); D.p(17, 1, SV); D.p(19, 2, ROD); D.p(20, 1, ROD); D.p(20, 3, ROD);
  }],
  d_agave: [17, 13, (D, o) => {
    const c = o.c ?? 0x3f9a7a;
    for (const [x, y, k] of [[0, 7, 0.8], [16, 7, 0.8], [3, 2, 1], [13, 2, 1], [8, 0, 1.15]]) { D.tri(6, 12, 10, 12, x, y, mul(c, k)); D.p(x, y, 0xf0e0a0); }
    D.l(7, 11, 3, 3, mix(c, 0xffffff, 0.4)); D.l(9, 11, 13, 3, mul(c, 0.7)); D.l(8, 11, 8, 2, mix(c, 0xffffff, 0.5)); D.l(5, 11, 1, 8, mix(c, 0xffffff, 0.3));
    D.r(5, 12, 7, 1, mul(c, 0.6));
  }],
  d_lerkruka: [17, 11, (D, o) => {
    const c = o.c ?? 0xc86a48;
    for (let x = 3; x < 17; x++) { const t = Math.round(1 + (x - 3) * 2.4 / 13); D.r(x, t, 1, 11 - t, c); }
    D.r(13, 3, 1, 8, mul(c, 0.78)); D.l(8, 3, 10, 6, mul(c, 0.65)); D.p(10, 7, mul(c, 0.65));
    D.r(1, 0, 3, 11, mix(c, 0xffffff, 0.25)); D.e(2, 5.5, 1.3, 4, MORK); D.p(6, 2, mix(c, 0xffffff, 0.4)); D.p(7, 2, mix(c, 0xffffff, 0.4));
  }],
  d_pyramid: [24, 14, (D, o) => {
    const c = o.c ?? 0xe0b868;
    D.tri(0, 13, 23, 13, 11, 0, c); D.tri(0, 13, 23, 13, 12, 0, c); D.tri(12, 0, 23, 13, 12, 13, mul(c, 0.84));
    for (let y = 4; y < 13; y += 3) D.m(0, y, 24, 1, 0.86); for (let y = 2; y < 14; y++) for (let x = (y % 6 < 3 ? 2 : 4); x < 24; x += 5) if (y % 3 !== 1) D.m(x, y, 1, 1, 0.92);
    D.r(10, 9, 4, 5, MORK); D.r(9, 8, 6, 1, mul(c, 0.6)); D.r(11, 0, 2, 2, GULD);
  }],
  d_sfinx: [22, 13, (D, o) => {
    const c = o.c ?? 0xe0b868, b = 0x3a6ab8;
    D.r(0, 11, 22, 2, mul(c, 0.72)); D.rr(7, 5, 14, 6, c); D.e(17.5, 7, 3.4, 3.6, mix(c, 0xffffff, 0.12)); D.r(0, 9, 9, 2, c); D.p(0, 10, mul(c, 0.7)); D.p(2, 10, mul(c, 0.7));
    D.l(21, 6, 21, 9, c);
    D.r(2, 2, 9, 6, c); D.rr(3, 0, 7, 8, c); for (let y = 1; y < 8; y += 2) { D.r(2, y, 2, 1, b); D.r(9, y, 2, 1, b); } D.r(4, 0, 5, 1, b);
    D.r(5, 2, 3, 5, 0xd89a60); D.p(5, 3, SV); D.p(7, 3, SV); D.p(6, 5, mul(0xd89a60, 0.7)); D.p(6, 7, b); D.p(6, 8, b); D.p(6, 0, GULD);
  }],
  d_totem: [11, 24, (D, o) => {
    D.r(1, 22, 9, 2, TRA3); D.r(2, 0, 7, 2, TRA2);
    [o.c ?? ROD, TURK, GUL].forEach((c, i) => {
      const y = 2 + i * 7; D.r(2, y, 7, 7, c); D.r(2, y + 6, 7, 1, mul(c, 0.6));
      D.r(3, y + 1, 2, 2, VIT); D.r(6, y + 1, 2, 2, VIT); D.p(4, y + 2, SV); D.p(6, y + 2, SV); D.p(5, y + 3, mul(c, 0.6));
      D.r(3, y + 4, 5, 1, SV); D.p(4, y + 4, VIT); D.p(6, y + 4, VIT);
    });
    D.r(0, 3, 2, 3, GUL); D.r(9, 3, 2, 3, GUL); D.p(0, 6, ROD); D.p(10, 6, ROD); D.r(5, 4, 1, 2, GUL);
  }],
  d_bambubro: [28, 12, (D, o) => {
    const c = o.c ?? 0xe8d070, g = 0x8cc060, g2 = 0x4a7a2a;
    for (const x of [8, 19]) D.r(x, 6, 2, 6, g2);
    for (let x = 1; x < 27; x++) { const y = 6 - Math.round(2 * (1 - ((x - 13.5) / 12.5) ** 2)); D.r(x, y, 1, 3, x % 3 ? c : mul(c, 0.65)); }
    for (const x of [1, 25]) { D.r(x, 0, 2, 12, g); D.r(x, 3, 2, 1, g2); D.r(x, 8, 2, 1, g2); }
    for (let x = 3; x < 25; x++) D.p(x, 1 + Math.round(1.6 * (1 - ((x - 13.5) / 11) ** 2)), TRA2);
  }],
  d_syrsburk: [10, 12, (D, o) => {
    D.rr(1, 2, 8, 10, 0xe4f6f2, 215); D.r(2, 10, 6, 1, 0xc8a868); D.r(2, 9, 2, 1, GRN); D.p(7, 9, GRN);
    D.r(3, 7, 3, 1, SV); D.p(6, 6, SV); D.p(2, 6, SV); D.p(3, 8, SV); D.r(5, 4, 2, 1, 0x4a3020); D.p(7, 3, 0x4a3020); D.p(4, 5, 0x4a3020);
    D.r(0, 0, 10, 2, o.c ?? GRN); D.p(3, 0, SV); D.p(6, 0, SV); D.r(1, 2, 8, 1, mul(o.c ?? GRN, 0.7));
  }],
  d_maskskal: [13, 8, (D, o, f) => {
    const c = o.c ?? TURK, m = 0xf09aa8, a = f % 2;
    D.rr(0, 3, 13, 5, c); D.r(1, 3, 11, 1, mix(c, 0xffffff, 0.35)); D.r(2, 2, 9, 2, 0x4a3424);
    D.r(3, 1, 1, 2, m); D.p(a ? 2 : 4, 0, m); D.r(7, 1, 1, 2, m); D.p(a ? 8 : 6, 0, m); D.p(a ? 9 : 5, 0, m); D.r(9, 2, 2, 1, m); D.p(a ? 11 : 10, 1, m);
  }, { fr: 2 }],
  d_nackrosblad: [16, 8, (D, o) => {
    const c = o.c ?? 0x4aa848;
    D.e(7.5, 4.5, 7.5, 3, c); D.del(12, 4, 4, 1); D.p(14, 5, 0x7cc850); D.r(2, 3, 8, 1, 0x7cc850);
    D.l(8, 4, 3, 6, GRN2); D.l(8, 4, 11, 7, GRN2); D.l(8, 4, 2, 4, GRN2);
    D.e(4.5, 2, 2.2, 1.6, ROSA); D.p(3, 0, VIT); D.p(6, 0, VIT); D.p(4, 1, VIT); D.r(4, 2, 2, 1, GUL);
  }],
  d_drivved: [28, 14, (D, o) => {
    const c = o.c ?? 0xc8b8a0, m = mul(c, 0.72);
    D.t(6, 10, 4, 13, c); D.t(20, 8, 22, 13, c); D.t(13, 8, 9, 1, c); D.t(21, 6, 25, 1, c); D.t(10, 3, 7, 2, c);
    for (let k = 0; k < 3; k++) D.l(0, 10 + k, 27, 5 + k, k === 2 ? m : c);
    for (const [x, y] of [[5, 10], [11, 9], [17, 8], [23, 7], [14, 9]]) D.p(x, y, m); D.e(1, 11, 1, 1.4, mix(c, 0xffffff, 0.4)); D.p(1, 11, m);
  }],
  d_mosskoja: [20, 13, (D, o) => {
    const c = o.c ?? 0x4a8a3a;
    D.e(9.5, 12, 9.5, 11, c);
    for (let i = 0; i < 26; i++) { const x = (i * 7 + 3) % 19, y = 2 + (i * 5) % 10; if (D.g(x, y) === c) D.p(x, y, i % 3 ? 0x7cc850 : 0x2f6a2a); }
    D.e(9.5, 12.5, 3.8, 6, TRA2); D.e(9.5, 13, 2.8, 5.4, MORK);
    D.p(3, 6, ROSA); D.p(15, 4, GUL); D.p(16, 9, VIT); D.p(5, 3, VIT); lov(D, 9, 1, 0x7cc850);
  }],
  d_klatternat: [18, 22, (D, o) => {
    const c = o.c ?? HALM;
    for (let x = 4; x < 15; x += 3) D.r(x, 2, 1, 19, c); for (let y = 5; y < 20; y += 4) D.r(2, y, 14, 1, c);
    for (let x = 4; x < 15; x += 3) for (let y = 5; y < 20; y += 4) D.p(x, y, mul(c, 0.65));
    D.r(0, 0, 2, 22, TRA2); D.r(16, 0, 2, 22, TRA2); D.r(0, 0, 18, 2, TRA); D.r(0, 20, 3, 2, TRA3); D.r(15, 20, 3, 2, TRA3);
  }],
  d_solo: [24, 18, (D, o) => {
    const c = o.c ?? SAND;
    D.e(11.5, 17, 11.5, 5, c); for (const [x, y] of [[4, 15], [9, 14], [14, 16], [20, 15], [7, 16]]) D.p(x, y, mul(c, 0.8));
    D.t(16, 13, 18, 4, TRA2); for (const y of [6, 9, 12]) D.p(17, y, TRA3);
    for (const [x, y] of [[12, 3], [14, 0], [20, 0], [23, 3], [22, 7], [13, 7]]) { D.l(18, 4, x, y, GRN2); lov(D, x, y, (x + y) % 2 ? GRN : 0x7cc850); }
    D.p(18, 5, TRA3); D.p(19, 5, TRA3); D.e(5, 13, 1.4, 1, ROSA); D.p(5, 13, VIT);
  }],
  d_fruktfat: [14, 8, (D, o) => {
    const c = o.c ?? 0xf0ece0;
    D.rr(0, 5, 14, 3, c); D.r(1, 5, 12, 1, mix(c, 0xffffff, 0.5)); D.r(3, 7, 8, 1, mul(c, 0.8));
    D.e(3.5, 3, 2.2, 2.2, ROD); D.p(3, 2, 0xff9a90); D.p(4, 0, GRN2); D.p(5, 0, GRN);
    D.r(6, 3, 5, 2, GUL); D.p(11, 2, GUL); D.p(12, 1, TRA3); D.p(6, 2, GUL); D.p(5, 2, TRA3); D.r(7, 4, 3, 1, mul(GUL, 0.8));
    D.e(11.5, 4, 1.2, 1.2, 0x6a3a9a); D.p(9, 2, GRN); D.p(8, 2, GRN);
  }],
  d_stenlykta: [11, 16, (D, o, f) => {
    const c = o.c ?? STEN, m = mul(c, 0.8);
    D.r(2, 14, 7, 2, m); D.r(4, 9, 3, 5, c); D.r(2, 5, 7, 4, c); D.r(4, 6, 3, 2, f % 2 ? 0xfff8c0 : 0xffd060);
    D.r(0, 3, 11, 2, m); D.r(2, 2, 7, 1, m); D.p(0, 2, m); D.p(10, 2, m); D.r(4, 0, 3, 2, c); D.p(1, 3, GRN); D.p(2, 3, GRN); D.p(8, 14, GRN);
  }, { fr: 2 }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]
export const SAKER_D = [
  ['akvarium', 'sjohast', $t('Sjöhäst'), 'd_sjohast', {}, 10, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'fyr', $t('Fyr'), 'd_fyr', {}, 16, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'stenbro', $t('Stenbro'), 'd_stenbro', {}, 12, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'tunna', $t('Tunna'), 'd_tunna', {}, 9, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'kanon', $t('Kanon'), 'd_kanon', {}, 14, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'treudd', $t('Treudd'), 'd_treudd', {}, 8, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'snackhus', $t('Snäckhus'), 'd_snackhus', {}, 13, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'krabba', $t('Krabba'), 'd_krabba', {}, 9, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'blackfisk', $t('Leksaksbläckfisk'), 'd_blackfisk', {}, 10, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'sjoborre', $t('Sjöborre'), 'd_sjoborre', {}, 5, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'anemon', $t('Anemon'), 'd_anemon', {}, 7, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'kelp', $t('Tång'), 'd_kelp', {}, 5, 'ata', 'V', { i: 'V' }],
  ['akvarium', 'flaskpost', $t('Flaskpost'), 'd_flaskpost', {}, 6, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'dykklocka', $t('Dykarklocka'), 'd_dykklocka', {}, 18, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'stenhuvud', $t('Stenhuvud'), 'd_stenhuvud', {}, 15, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'pagod', $t('Pagod'), 'd_pagod', {}, 24, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'vattenhjul', $t('Vattenhjul'), 'd_vattenhjul', {}, 18, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'kristall', $t('Lysande kristall'), 'd_kristall', {}, 12, 'pynt', 'V', { i: 'V' }],
  ['akvarium', 'mussla', $t('Mussla med pärla'), 'd_mussla', {}, 12, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'leksakshaj', $t('Leksakshaj'), 'd_haj', {}, 14, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'rorgrotta', $t('Rörgrotta'), 'd_rorgrotta', {}, 11, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'ananashus', $t('Ananashus'), 'd_ananas', {}, 20, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'akvarieraket', $t('Raket'), 'd_raket', {}, 15, 'leka', 'V', { i: 'V' }],
  ['akvarium', 'sandslott', $t('Sandslott'), 'd_sandslott', {}, 16, 'gomma', 'V', { i: 'V' }],
  ['akvarium', 'skeppsratt', $t('Skeppsratt'), 'd_ratt', {}, 9, 'pynt', 'V', { i: 'V' }],

  ['terrarium', 'odlematta', $t('Ödlehängmatta'), 'd_odlematta', {}, 16, 'sova', 'TC', { topp: 6 }],
  ['terrarium', 'korkror', $t('Korkrör'), 'd_korkror', {}, 12, 'gomma', 'TG'],
  ['terrarium', 'lian', $t('Lian'), 'd_lian', {}, 22, 'klattra', 'TC', { topp: 13 }],
  ['terrarium', 'bromelia', $t('Djungelblomma'), 'd_bromelia', {}, 9, 'pynt', 'T'],
  ['terrarium', 'orkide', $t('Orkidé'), 'd_orkide', {}, 12, 'pynt', 'T'],
  ['terrarium', 'dimmaskin', $t('Dimmaskin'), 'd_dimma', {}, 24, 'dricka', 'TB'],
  ['terrarium', 'termometer', $t('Termometer'), 'd_termo', {}, 6, 'pynt', 'T'],
  ['terrarium', 'ormgrotta', $t('Ormgrotta'), 'd_ormgrotta', {}, 20, 'gomma', 'T'],
  ['terrarium', 'agave', $t('Agave'), 'd_agave', {}, 8, 'pynt', 'T'],
  ['terrarium', 'lerkruka', $t('Vält lerkruka'), 'd_lerkruka', {}, 9, 'gomma', 'TG'],
  ['terrarium', 'pyramid', $t('Pyramid'), 'd_pyramid', {}, 28, 'gomma', 'T'],
  ['terrarium', 'sfinx', $t('Sfinx'), 'd_sfinx', {}, 26, 'pynt', 'T'],
  ['terrarium', 'totempale', $t('Totempåle'), 'd_totem', {}, 22, 'klattra', 'TC', { topp: 24 }],
  ['terrarium', 'bambubro', $t('Bambubro'), 'd_bambubro', {}, 18, 'klattra', 'TC', { topp: 8 }],
  ['terrarium', 'syrsburk', $t('Syrsburk'), 'd_syrsburk', {}, 8, 'ata', 'T'],
  ['terrarium', 'maskskal', $t('Maskskål'), 'd_maskskal', {}, 9, 'ata', 'TB'],
  ['terrarium', 'nackrosblad', $t('Näckrosblad'), 'd_nackrosblad', {}, 6, 'sova', 'TB', { platt: true }],
  ['terrarium', 'drivved', $t('Drivved'), 'd_drivved', {}, 14, 'klattra', 'TBC', { topp: 6 }],
  ['terrarium', 'mosskoja', $t('Mosskoja'), 'd_mosskoja', {}, 15, 'gomma', 'TG'],
  ['terrarium', 'solo', $t('Solö med palm'), 'd_solo', {}, 26, 'sova', 'TB', { topp: 5 }],
  ['terrarium', 'fruktfat', $t('Fruktfat'), 'd_fruktfat', {}, 10, 'ata', 'TB'],
  ['terrarium', 'stenlykta', $t('Stenlykta'), 'd_stenlykta', {}, 14, 'pynt', 'T'],
  ['terrarium', 'uvlampa', $t('UV-lampa'), 'varmelampa', { c: LILA }, 18, 'sova', 'T'],
];
