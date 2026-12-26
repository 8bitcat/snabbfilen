// 🐾 PET MODE – SAKERNA: leksaker, möbler, akvarier, terrarier, burar och pynt (Carl 2026-12-02: "köpa massa leksaker
// till djuret och saker som man kan inreda med … möbler som djuren kan interagera med, minst 20–40 saker per typ av
// djur … vissa saker ska kunna användas av alla typer av djur"). Allt ritas i kod (FORMER) och köps för hjärtan i
// djuraffären (js/scenes/petaffar.js); hemma (js/scenes/petmode.js) ställer man ut dem och djuren använder dem själva.
//
//   sak = { id, namn, form, o (formens färger och mått), pris (hjärtan), bruk, grupper, avd, w, h, platt, vagg, fr, topp }
//   bruk: sova | leka | ata | dricka | klattra | springa | gomma | hoppa | bada | kar | pynt | aka (tågbanan)
//   grupper: bokstäver – A alla landdjur · H hund, räv, varg · K katt · G gnagare och smått · F fåglar · V akvarium (fiskar)
//            T terrarium · S stora djur · B baddjur · C klättrare
//   kar (akvarium, terrarium, bur) ritas i två lager ('bak' och 'fram') så att djur och saker kan stå inuti.
import { mix, mul } from '../core/floor-pix.js';
import { Duk, lov, kruka, galler, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, SAND, VATTEN, VATTEN2, STEN, STEN2, METALL, GULD, IS, HALM, LER } from './petmode-duk.js';
import { FORMER_A, SAKER_A } from './saker-fler-a.js';
import { FORMER_B, SAKER_B } from './saker-fler-b.js';
import { FORMER_C, SAKER_C } from './saker-fler-c.js';
import { FORMER_D, SAKER_D } from './saker-fler-d.js';
import { FORMER_E, SAKER_E } from './saker-fler-e.js';
import { FORMER_F, SAKER_F } from './saker-fler-f.js';
import { FORMER_G, SAKER_G } from './saker-fler-g.js';     // 🛝 lekplatsen     // 🚂 tågbanan
import { FORMER_H, SAKER_H } from './saker-fler-h.js';     // 🐴 till de engångsköpta djuren (kopdjur.js)
import { FORMER_H as FORMER_HJ, SAKER_H as SAKER_HJ } from './hjartpynt.js';       // 💕 Alla hjärtans dag: hjärtgosedjuret (gåva, säljs inte)
import { $t } from '../core/i18n.js';
import { TOYS, toyNamn, toyFrame } from '../data/toys.js';   // 🥟 dumplings och squishys ur leksaksaffären

// kar: glaslåda på ett skåp. botten = hur högt över golvet sanden ligger
function karBild(D, o, lager, w, h) {
  const st = o.stall ?? 9, gy = h - st, vatten = o.vatten;
  if (lager === 'bak') {
    if (st) { D.r(1, gy, w - 2, st, o.skap ?? TRA2); D.r(0, gy, w, 2, mul(o.skap ?? TRA2, 1.25)); D.r(3, gy + 3, (w - 8) / 2 | 0, st - 4, mul(o.skap ?? TRA2, 0.85)); D.r(w / 2 + 1 | 0, gy + 3, (w - 8) / 2 | 0, st - 4, mul(o.skap ?? TRA2, 0.85)); }
    D.r(1, 2, w - 2, gy - 2, vatten ? VATTEN : o.bak ?? 0xdfe9d8);
    if (vatten) { for (let y = 2; y < gy; y++) D.m(1, y, w - 2, 1, 1 - (y / gy) * 0.22); D.r(1, 2, w - 2, 1, 0xd8f2ff); }
    else if (o.bild === 'oken') { D.r(1, gy - 12, w - 2, 9, 0xf0d8a8); for (let x = 4; x < w - 6; x += 13) D.tri(x, gy - 4, x + 6, gy - 13, x + 12, gy - 4, 0xd8a868); }
    else if (o.bild === 'djungel') { for (let x = 2; x < w - 3; x += 5) D.r(x, 3 + (x * 7) % 5, 3, gy - 8, x % 2 ? 0x8cc878 : 0x6cb060); }
    D.r(1, gy - 4, w - 2, 4, o.botten ?? SAND); for (let x = 2; x < w - 2; x += 3) D.p(x, gy - 3 + (x % 2), mul(o.botten ?? SAND, 0.82));
  } else {
    const k = o.ram ?? SV;
    D.r(0, 1, w, 1, k); D.r(0, gy - 1, w, 1, k); D.r(0, 1, 1, gy - 1, k); D.r(w - 1, 1, 1, gy - 1, k);
    if (o.lock) { D.r(0, 0, w, 2, o.lock); if (o.nat) for (let x = 1; x < w - 1; x += 2) D.p(x, 1, mul(o.lock, 0.6)); }
    for (let i = 0; i < Math.min(9, gy - 6); i++) { D.p(3 + i, gy - 6 - i, 0xffffff, 110); if (w > 40) D.p(7 + i, gy - 6 - i, 0xffffff, 70); }
    if (o.stanger) for (let x = 3; x < w - 1; x += 3) D.r(x, 2, 1, gy - 3, o.stanger, 200);
  }
}
const FORMER = {
  boll: [8, 8, (D, o) => { D.e(3.5, 3.5, 3.4, 3.4, o.c); D.r(1, 3, 6, 2, o.c2 ?? mix(o.c, 0xffffff, 0.45)); D.p(2, 1, 0xffffff); if (o.stjarna) { D.p(4, 3, o.c); D.p(3, 4, o.c); } }],
  nystan: [11, 8, (D, o) => { D.e(4, 3.6, 3.4, 3.4, o.c); D.l(1, 2, 6, 5, mul(o.c, 0.75)); D.l(2, 6, 7, 2, mul(o.c, 0.75)); D.l(7, 6, 10, 7, o.c); D.p(10, 6, o.c); }],
  kudde: [16, 7, (D, o) => { D.rr(0, 1, 16, 6, o.c); D.r(2, 2, 12, 1, mix(o.c, 0xffffff, 0.3)); D.p(8, 4, o.c2 ?? GULD); D.p(0, 1, o.c2 ?? GULD); D.p(15, 1, o.c2 ?? GULD); }],
  sang: [22, 11, (D, o, f, l, w, h) => { const cx = (w - 1) / 2; D.e(cx, h - 5, w / 2 - 0.5, 5, o.c); D.e(cx, h - 6, w / 2 - 3, 3.2, o.c2 ?? VIT); D.r(3, h - 3, w - 6, 2, mul(o.c, 0.85)); if (o.flatad) for (let x = 2; x < w - 2; x += 2) D.p(x, h - 4 + (x / 2 & 1), mul(o.c, 0.7)); if (o.tass) { D.p(cx, h - 2, VIT); D.p(cx - 1, h - 3, VIT); D.p(cx + 1, h - 3, VIT); } }],
  skal: [12, 6, (D, o) => { D.rr(0, 2, 12, 4, o.c); D.r(1, 1, 10, 2, mul(o.c, 1.2)); D.r(2, 1, 8, 1, o.i ?? LER); if (o.ben) { D.r(4, 3, 4, 1, VIT); } }],
  filt: [22, 8, (D, o) => { D.rr(0, 0, 22, 8, o.c); for (let x = 2; x < 20; x += 4) D.r(x, 1, 2, 6, o.c2 ?? mix(o.c, 0xffffff, 0.3)); D.r(0, 3, 22, 1, mul(o.c, 0.85)); }],
  matta: [36, 13, (D, o) => { if (o.rund) { D.e(17.5, 6, 17.5, 6, o.c); D.e(17.5, 6, 13.5, 4, o.c2 ?? mix(o.c, 0xffffff, 0.3)); D.e(17.5, 6, 8, 2.2, o.c); } else { D.r(0, 0, 36, 13, o.c); D.r(2, 2, 32, 9, o.c2 ?? mix(o.c, 0xffffff, 0.3)); D.r(4, 4, 28, 5, o.c); for (let x = 0; x < 36; x += 2) { D.p(x, 0, VIT); D.p(x, 12, VIT); } } if (o.tass) { D.e(17.5, 7, 3, 2, VIT); D.p(14, 4, VIT); D.p(17, 3, VIT); D.p(18, 3, VIT); D.p(21, 4, VIT); } }],
  vaxt: [15, 26, (D, o, f, l, w, h) => {
    const cx = 7;
    if (o.typ === 'kaktus') { D.rr(cx - 2, h - 20, 5, 15, GRN); D.r(cx - 6, h - 15, 2, 6, GRN); D.r(cx - 5, h - 11, 3, 2, GRN); D.r(cx + 5, h - 17, 2, 7, GRN); D.r(cx + 3, h - 12, 3, 2, GRN); for (let y = h - 19; y < h - 6; y += 3) D.p(cx, y, VIT); D.p(cx, h - 21, ROSA); }
    else if (o.typ === 'palm') { D.r(cx, h - 20, 2, 15, TRA2); for (const [dx, dy] of [[-6, -1], [6, -1], [-5, -5], [5, -5], [0, -7], [-3, 2], [4, 2]]) { D.l(cx, h - 20, cx + dx, h - 20 + dy, GRN); lov(D, cx + dx, h - 20 + dy, GRN); } }
    else if (o.typ === 'blomma') { for (const [dx, dy] of [[-4, -15], [0, -19], [4, -15], [-2, -11], [3, -10]]) { D.l(cx, h - 6, cx + dx, h + dy, GRN2); D.e(cx + dx, h + dy, 2, 2, o.c2 ?? ROSA); D.p(cx + dx, h + dy, GUL); } lov(D, cx - 3, h - 8, GRN); lov(D, cx + 3, h - 8, GRN); }
    else if (o.typ === 'kattgras') { for (let x = -5; x <= 5; x++) D.l(cx + x * 0.6, h - 6, cx + x, h - 13 - ((x * x * 7) % 5), x % 2 ? GRN : 0x7cc850); }
    else { D.r(cx, h - 16, 1, 10, TRA2); for (const [dx, dy] of [[-4, -12], [4, -13], [-5, -17], [5, -18], [0, -21], [-2, -8], [3, -9], [-1, -16]]) lov(D, cx + dx, h + dy, (dx + dy) % 2 ? GRN : GRN2); }
    kruka(D, cx, h, o.c ?? 0xc86a48);
  }],
  lampa: [11, 30, (D, o) => { D.r(3, 28, 5, 2, GRA2); D.r(5, 9, 1, 19, GRA2); D.tri(1, 9, 9, 9, 5, 1, o.c); D.r(1, 8, 9, 2, mul(o.c, 1.15)); D.r(4, 10, 3, 1, 0xfff0a0); }],
  tunnel: [30, 12, (D, o) => { D.rr(2, 1, 26, 11, o.c); for (let x = 6; x < 26; x += 6) D.r(x, 1, 2, 11, o.c2 ?? mix(o.c, 0xffffff, 0.4)); D.e(3.5, 6.5, 3, 5, mul(o.c, 0.3)); D.e(26, 6.5, 2.4, 4.6, mul(o.c, 0.55)); }],
  gose: [10, 11, (D, o) => { D.e(4.5, 7.5, 3.6, 3, o.c); D.e(4.5, 3.5, 3, 2.8, o.c); if (o.typ === 'kanin') { D.r(2, 0, 2, 3, o.c); D.r(6, 0, 2, 3, o.c); } else { D.p(1, 1, o.c); D.p(2, 1, o.c); D.p(7, 1, o.c); D.p(8, 1, o.c); } D.p(3, 3, SV); D.p(6, 3, SV); D.p(4, 5, mul(o.c, 0.6)); D.e(4.5, 8, 1.6, 1.4, mix(o.c, 0xffffff, 0.45)); D.r(0, 7, 2, 2, o.c); D.r(8, 7, 2, 2, o.c); }],
  rep: [16, 6, (D, o) => { for (let x = 2; x < 14; x++) D.r(x, 2, 1, 2, x % 2 ? o.c : o.c2 ?? VIT); D.e(2, 2.5, 2, 2.2, o.c); D.e(13, 2.5, 2, 2.2, o.c); D.p(0, 5, o.c2 ?? VIT); D.p(15, 5, o.c2 ?? VIT); }],
  frisbee: [11, 4, (D, o) => { D.e(5, 1.6, 5, 1.6, o.c); D.r(3, 1, 5, 1, mix(o.c, 0xffffff, 0.5)); }],
  ben: [13, 6, (D, o) => { D.r(3, 2, 7, 2, o.c ?? VIT); for (const [x, y] of [[1, 1], [1, 4], [11, 1], [11, 4]]) D.e(x, y, 1.2, 1.2, o.c ?? VIT); }],
  kong: [8, 10, (D, o) => { D.e(3.5, 7, 3.5, 2.6, o.c); D.e(3.5, 4, 2.8, 2, o.c); D.e(3.5, 1.5, 1.8, 1.4, o.c); D.p(3, 8, SV); D.p(4, 8, SV); }],
  pinne: [16, 5, (D) => { D.t(0, 3, 15, 1, TRA2); D.l(9, 2, 12, 0, TRA2); D.p(13, 0, GRN); }],
  soffa: [30, 17, (D, o) => { D.rr(0, 2, 30, 10, mul(o.c, 0.85)); D.rr(3, 8, 24, 6, o.c); D.rr(0, 6, 4, 9, mul(o.c, 1.1)); D.rr(26, 6, 4, 9, mul(o.c, 1.1)); D.r(14, 8, 1, 5, mul(o.c, 0.8)); D.r(2, 15, 2, 2, TRA3); D.r(26, 15, 2, 2, TRA3); if (o.kudde) D.rr(5, 5, 6, 5, o.kudde); }],
  tipi: [24, 26, (D, o) => { D.tri(1, 25, 22, 25, 11, 2, o.c); for (let y = 6; y < 25; y += 5) D.l(11 - (y - 2) * 0.42, y, 12 + (y - 2) * 0.42, y, o.c2 ?? mix(o.c, 0xffffff, 0.4)); D.tri(8, 25, 15, 25, 11, 12, mul(o.c, 0.3)); D.l(11, 0, 9, 4, TRA3); D.l(12, 0, 14, 4, TRA3); }],
  kartong: [18, 14, (D, o) => { D.r(1, 4, 16, 10, 0xc89a62); D.tri(1, 4, 5, 0, 6, 4, 0xb48650); D.tri(17, 4, 13, 0, 12, 4, 0xb48650); D.rr(5, 7, 8, 7, 0x4a3424); D.r(2, 5, 14, 1, 0xdcb078); if (o.c) D.r(13, 9, 3, 3, o.c); }],
  trampolin: [26, 10, (D, o) => { D.e(12.5, 3, 12.5, 3, o.c); D.e(12.5, 3, 9.5, 2, SV); D.r(3, 5, 1, 5, GRA2); D.r(22, 5, 1, 5, GRA2); D.r(12, 6, 1, 4, GRA2); }],
  pool: [38, 13, (D, o, f) => { D.e(18.5, 7, 18.5, 5.6, o.c); D.e(18.5, 6, 16, 4, VATTEN); D.e(18.5, 6.6, 13, 2.6, VATTEN2); for (let i = 0; i < 4; i++) D.r(8 + i * 7 + (f % 2) * 2, 5 + (i % 2), 3, 1, 0xd8f2ff); if (o.c2) for (let x = 2; x < 36; x += 6) D.r(x, 8 + (Math.abs(x - 18) < 10 ? 3 : 1), 3, 2, o.c2); }, { fr: 2 }],
  fontan: [15, 14, (D, o, f) => { D.rr(0, 8, 15, 6, o.c); D.r(2, 8, 11, 2, VATTEN); D.r(6, 3, 3, 6, mul(o.c, 1.15)); D.r(7, 1 + (f % 2), 1, 3, VATTEN); D.p(5, 4 + (f % 2), VATTEN); D.p(9, 5 - (f % 2), VATTEN); }, { fr: 2 }],
  burk: [9, 12, (D, o) => { D.rr(1, 3, 7, 9, 0xd8eef8, 200); D.r(2, 6, 5, 5, o.c); D.p(3, 7, mix(o.c, 0xffffff, 0.5)); D.p(5, 9, mul(o.c, 0.7)); D.r(1, 1, 7, 2, ROD); D.r(3, 0, 3, 1, ROD); }],
  koja: [32, 30, (D, o) => { D.r(3, 12, 26, 18, o.c); for (let y = 15; y < 30; y += 4) D.r(3, y, 26, 1, mul(o.c, 0.85)); D.tri(0, 13, 31, 13, 15, 0, o.c2 ?? ROD); D.tri(1, 13, 30, 13, 16, 0, o.c2 ?? ROD); for (let y = 4; y < 13; y += 3) D.l(15 - y * 1.15, y, 16 + y * 1.15, y, mul(o.c2 ?? ROD, 0.8)); D.rr(10, 17, 12, 13, 0x2a1c18); D.r(12, 14, 8, 2, VIT); D.p(15, 9, VIT); }],
  hinder: [26, 14, (D, o) => { D.r(1, 2, 2, 12, VIT); D.r(23, 2, 2, 12, VIT); D.r(0, 12, 4, 2, o.c); D.r(22, 12, 4, 2, o.c); for (let x = 3; x < 23; x += 4) { D.r(x, 5, 2, 2, o.c); D.r(x + 2, 5, 2, 2, VIT); } D.r(1, 1, 2, 2, o.c); D.r(23, 1, 2, 2, o.c); }],
  slalom: [30, 15, (D, o) => { D.r(0, 13, 30, 2, GRA2); for (let i = 0; i < 6; i++) { D.r(2 + i * 5, 1, 2, 12, i % 2 ? o.c : VIT); D.r(2 + i * 5, 4, 2, 3, i % 2 ? VIT : o.c); } }],
  spridare: [12, 12, (D, o, f) => { D.r(4, 8, 4, 4, o.c ?? GRN); D.r(5, 6, 2, 2, GRA); for (const [dx, dy] of [[-4, -3], [-2, -5], [0, -6], [2, -5], [4, -3]]) D.p(5.5 + dx + (f % 2 ? Math.sign(dx) : 0), 6 + dy + (f % 2), VATTEN); }, { fr: 2 }],
  automat: [12, 18, (D, o) => { D.rr(1, 0, 10, 12, 0xd8eef8, 210); D.r(2, 4, 8, 7, o.i ?? LER); D.r(0, 0, 12, 2, o.c); D.rr(0, 12, 12, 6, o.c); D.r(2, 14, 8, 2, o.i ?? LER); }],
  klostrad: [28, 46, (D, o, f, l, w, h) => {
    const n = o.n ?? 3, sis = 0xd8b888, c = o.c;
    D.r(2, h - 3, w - 4, 3, c);
    for (let i = 0; i < n; i++) { const y = h - 3 - (i + 1) * 13, x = i % 2 ? w - 9 : 5; D.r(x, y + 3, 4, 13, sis); for (let yy = y + 4; yy < y + 16; yy += 2) D.r(x, yy, 4, 1, mul(sis, 0.8)); D.rr(i % 2 ? w - 17 : 0, y, 17, 3, c); if (i === n - 1) { D.rr(i % 2 ? w - 15 : 2, y - 2, 13, 2, mix(c, 0xffffff, 0.35)); } }
    if (n > 1) { D.rr(w - 13, h - 12, 11, 9, mul(c, 0.9)); D.e(w - 7.5, h - 7, 3, 3, 0x2a1c18); }
    D.l(n % 2 ? 9 : w - 10, h - 3 - n * 13 + 3, n % 2 ? 11 : w - 12, h - 3 - n * 13 + 9, GRA2); D.e(n % 2 ? 11 : w - 12, h - 3 - n * 13 + 10, 1.4, 1.4, o.c2 ?? ROD);
  }],
  klosbrada: [9, 20, (D, o) => { D.r(0, 18, 9, 2, o.c); D.r(2, 2, 5, 16, 0xd8b888); for (let y = 3; y < 18; y += 2) D.r(2, y, 5, 1, 0xb89868); D.rr(1, 0, 7, 3, o.c); }],
  fjader: [12, 20, (D, o) => { D.r(0, 18, 7, 2, GRA2); D.l(3, 18, 5, 6, GRA2); D.l(5, 6, 9, 3, GRA2); D.e(10, 3, 1.6, 2.6, o.c); D.p(10, 0, o.c2 ?? GUL); D.p(11, 5, o.c2 ?? GUL); D.p(9, 6, o.c); }],
  mus: [9, 6, (D, o) => { D.e(3.5, 3.5, 3.2, 2, o.c); D.p(6, 1, ROSA); D.p(5, 1, o.c); D.p(6, 3, SV); D.p(7, 4, ROSA); D.p(0, 4, ROSA); D.p(0, 5, ROSA); D.p(1, 5, ROSA); }],
  fisklek: [11, 6, (D, o) => { D.e(4.5, 2.5, 3.8, 2.3, o.c); D.tri(8, 2, 10, 0, 10, 5, o.c); D.p(2, 2, SV); D.r(4, 1, 1, 4, mix(o.c, 0xffffff, 0.4)); D.r(6, 1, 1, 4, mix(o.c, 0xffffff, 0.4)); }],
  iglo: [20, 14, (D, o) => { D.e(9.5, 13, 9.5, 12.5, o.c); D.del(0, 14, 20, 20); D.e(9.5, 13, 4.6, 7, mul(o.c, 0.28)); D.del(0, 14, 20, 20); D.e(9.5, 3, 5, 1.2, mix(o.c, 0xffffff, 0.35)); if (o.oron) { D.tri(3, 3, 6, 0, 7, 3, o.c); D.tri(12, 3, 13, 0, 16, 3, o.c); } }],
  hangmatta: [26, 15, (D, o) => { D.r(1, 2, 2, 13, TRA2); D.r(23, 2, 2, 13, TRA2); D.r(0, 13, 5, 2, TRA3); D.r(21, 13, 5, 2, TRA3); for (let x = 3; x < 23; x++) { const y = 4 + Math.round(4 * (1 - ((x - 13) / 10) ** 2)); D.r(x, y, 1, 2, (x >> 1) % 2 ? o.c : o.c2 ?? VIT); } }],
  bollbana: [20, 7, (D, o) => { D.e(9.5, 3.5, 9.5, 3.2, o.c); D.e(9.5, 3.5, 6, 1.6, mul(o.c, 0.4)); D.e(4, 3, 1.5, 1.5, o.c2 ?? GUL); D.r(12, 1, 5, 1, mul(o.c, 0.6)); }],
  laser: [10, 14, (D, o, f) => { D.r(1, 11, 6, 3, GRA2); D.rr(2, 4, 4, 8, o.c ?? SV); D.p(4, 5, ROD); D.p(6 + f, 3 - f % 2, ROD); D.p(8, 1 + f, 0xff8080); }, { fr: 2 }],
  bur: [34, 28, (D, o, f, lager, w, h) => {
    if (lager === 'bak') { D.rr(0, h - 6, w, 6, o.c); D.r(1, h - 7, w - 2, 2, mul(o.c, 1.2)); D.r(2, h - 9, w - 4, 3, o.botten ?? HALM); for (let x = 3; x < w - 3; x += 2) D.p(x, h - 9 + (x % 3 ? 0 : 1), mul(o.botten ?? HALM, 0.8)); D.r(2, 3, w - 4, h - 12, 0xf2efe6, 90); }
    else { galler(D, 1, 1, w - 3, h - 8, o.galler ?? METALL); D.rr(3, 0, w - 6, 2, o.c); D.r(w / 2 - 2 | 0, 0, 4, 1, mul(o.c, 0.7)); }
  }, { kar: true }],
  hjul: [15, 16, (D, o, f) => { D.r(2, 14, 11, 2, o.c); D.l(4, 14, 7, 7, mul(o.c, 0.8)); D.l(10, 14, 7, 7, mul(o.c, 0.8)); D.e(7, 7, 6.6, 6.6, o.c); D.e(7, 7, 5, 5, 0xf2efe6); const a = f * 0.52; for (let i = 0; i < 3; i++) { const v = a + i * Math.PI / 3; D.l(7 - Math.cos(v) * 5, 7 - Math.sin(v) * 5, 7 + Math.cos(v) * 5, 7 + Math.sin(v) * 5, mul(o.c, 0.85)); } D.p(7, 7, SV); }, { fr: 2 }],
  trahus: [16, 13, (D, o) => { D.r(1, 5, 14, 8, o.c ?? TRA); D.tri(0, 5, 15, 5, 7, 0, o.c2 ?? TRA2); D.tri(0, 5, 15, 5, 8, 0, o.c2 ?? TRA2); D.rr(5, 7, 6, 6, 0x2a1c18); D.r(12, 7, 2, 2, 0x2a1c18); }],
  flaska: [6, 14, (D, o) => { D.rr(1, 0, 4, 10, 0xd8eef8, 220); D.r(2, 3, 2, 6, VATTEN); D.r(1, 0, 4, 2, o.c ?? BLA); D.l(3, 10, 5, 13, METALL); D.p(5, 13, VATTEN); }],
  hohack: [12, 13, (D) => { D.r(1, 4, 10, 8, TRA); for (let x = 2; x < 11; x += 2) D.r(x, 4, 1, 8, TRA3); D.r(0, 3, 12, 1, TRA2); for (let x = 1; x < 11; x++) D.r(x, 1 + (x * 7 % 3), 1, 3, x % 2 ? HALM : 0xc8a848); D.r(1, 12, 2, 1, TRA3); D.r(9, 12, 2, 1, TRA3); }],
  sandbad: [16, 7, (D, o) => { D.rr(0, 2, 16, 5, o.c ?? 0x7ab0d8); D.r(1, 1, 14, 2, 0xf0e0b8); D.p(4, 1, 0xd8c498); D.p(9, 2, 0xd8c498); D.p(12, 1, 0xd8c498); }],
  bro: [22, 10, (D, o) => { for (let x = 0; x < 22; x++) { const y = 6 - Math.round(4 * (1 - ((x - 10.5) / 10.5) ** 2)); D.r(x, y, 1, 2, x % 3 ? o.c ?? TRA : TRA3); if (x === 1 || x === 20) D.r(x, y + 2, 1, 10 - y - 2, TRA2); } }],
  labyrint: [28, 15, (D, o) => { D.rr(0, 3, 28, 12, o.c); D.r(1, 4, 26, 10, 0xf0e8d0); for (const [x, y, w, h] of [[5, 4, 1, 6], [10, 8, 1, 6], [15, 4, 1, 7], [20, 7, 1, 7], [5, 9, 3, 1], [15, 10, 3, 1], [23, 6, 3, 1]]) D.r(x, y, w, h, o.c); D.r(12, 0, 4, 3, o.c2 ?? GUL); }],
  gunga: [12, 18, (D, o) => { D.r(0, 0, 12, 2, o.c2 ?? TRA2); D.r(2, 2, 1, 11, GRA); D.r(9, 2, 1, 11, GRA); D.rr(1, 13, 10, 2, o.c); D.p(5, 16, GULD); D.p(6, 16, GULD); D.p(5, 15, GRA); }],
  lekboll: [11, 11, (D, o) => { D.e(5, 5, 5, 5, o.c, 150); D.e(5, 5, 3.4, 3.4, 0xffffff, 90); D.l(1, 5, 9, 5, mul(o.c, 0.7)); D.p(3, 2, 0xffffff); for (const [x, y] of [[5, 1], [2, 7], [8, 7]]) D.p(x, y, mul(o.c, 0.5)); }],
  morot: [11, 7, (D, o) => { D.tri(0, 4, 8, 1, 8, 6, o.c ?? ORA); D.r(8, 2, 1, 4, o.c ?? ORA); D.l(9, 3, 10, 0, GRN); D.l(9, 4, 10, 6, GRN); D.p(10, 3, GRN); D.p(4, 3, mul(o.c ?? ORA, 0.8)); }],
  gnagsten: [9, 7, (D, o) => { D.rr(0, 1, 9, 6, o.c ?? 0xe8e0d0); D.p(2, 3, mul(o.c ?? 0xe8e0d0, 0.8)); D.p(6, 4, mul(o.c ?? 0xe8e0d0, 0.8)); D.r(3, 0, 3, 1, o.c2 ?? TRA2); }],
  kokos: [13, 11, (D) => { D.e(6, 10, 6, 9.5, 0x8a5a34); D.del(0, 11, 13, 12); D.e(6, 10, 3, 5, 0x2a1c18); D.del(0, 11, 13, 12); for (const [x, y] of [[2, 4], [9, 3], [6, 2], [10, 7]]) D.p(x, y, 0x6b4426); }],
  fagelbur: [22, 40, (D, o, f, lager, w, h) => {
    if (lager === 'bak') { D.r(10, h - 12, 2, 10, GRA2); D.r(5, h - 2, 12, 2, GRA2); D.rr(1, h - 15, 20, 3, o.c); D.r(2, 6, 18, h - 21, 0xf2efe6, 80); D.r(4, h - 22, 14, 1, TRA2); D.r(6, 13, 10, 1, TRA2); }
    else { galler(D, 1, 6, 19, h - 21, o.galler ?? GULD); D.e(10.5, 6, 9.5, 5, o.galler ?? GULD); D.del(0, 7, 22, h); galler(D, 1, 6, 19, h - 21, o.galler ?? GULD); D.r(10, 0, 2, 2, o.c); for (let x = 3; x < 19; x += 3) D.l(x, 6, 10.5, 1, o.galler ?? GULD); }
  }, { kar: true }],
  pinnstall: [20, 28, (D, o) => { D.r(9, 4, 2, 22, TRA2); D.r(4, 26, 12, 2, TRA3); D.r(1, 6, 18, 2, TRA); D.r(4, 15, 12, 2, TRA); D.e(2, 9, 1.4, 1.4, o.c ?? ROD); D.r(2, 8, 1, 1, GRA); D.p(17, 9, GULD); D.p(17, 10, GULD); D.r(8, 2, 4, 2, o.c ?? ROD); }],
  spegel: [8, 11, (D, o) => { D.e(3.5, 4, 3.5, 4, o.c ?? GULD); D.e(3.5, 4, 2.4, 2.9, 0xd8eef8); D.p(2, 2, 0xffffff); D.r(3, 8, 2, 3, o.c ?? GULD); }],
  bjallra: [7, 10, (D, o) => { D.r(3, 0, 1, 3, GRA); D.e(3, 6, 3, 3, o.c ?? GULD); D.r(1, 7, 5, 1, mul(o.c ?? GULD, 0.7)); D.p(3, 9, SV); D.p(2, 4, 0xffffff); }],
  fagelbad: [17, 14, (D, o, f) => { D.r(7, 6, 3, 6, o.c ?? STEN); D.r(4, 12, 9, 2, mul(o.c ?? STEN, 0.85)); D.e(8, 4, 8, 3, o.c ?? STEN); D.e(8, 3.4, 6, 1.6, VATTEN); D.r(5 + (f % 2) * 3, 3, 2, 1, 0xd8f2ff); }, { fr: 2 }],
  stege: [9, 20, (D, o) => { D.r(0, 0, 2, 20, o.c ?? TRA); D.r(7, 0, 2, 20, o.c ?? TRA); for (let y = 2; y < 20; y += 4) D.r(2, y, 5, 1, o.c2 ?? TRA2); }],
  lekstall: [32, 32, (D, o) => { D.r(0, 30, 32, 2, TRA3); D.r(3, 4, 2, 26, TRA2); D.r(27, 8, 2, 22, TRA2); D.r(1, 4, 24, 2, TRA); D.r(12, 14, 19, 2, TRA); D.r(14, 6, 1, 8, o.c ?? ROD); D.r(18, 6, 1, 5, o.c ?? ROD); D.rr(16, 11, 5, 2, GUL); for (let y = 17; y < 30; y += 3) D.r(20, y, 6, 1, o.c2 ?? BLA); D.r(20, 16, 1, 14, o.c2 ?? BLA); D.r(25, 16, 1, 14, o.c2 ?? BLA); D.e(8, 9, 1.6, 1.6, GULD); D.r(8, 6, 1, 2, GRA); }],
  holk: [13, 17, (D, o) => { D.r(1, 6, 11, 10, o.c ?? TRA); D.tri(0, 6, 12, 6, 6, 0, o.c2 ?? ROD); D.e(6, 10, 2, 2, 0x2a1c18); D.r(5, 14, 3, 1, TRA3); D.r(6, 16, 1, 1, TRA3); }],
  hirs: [6, 14, (D) => { D.r(2, 0, 1, 3, GRA); D.rr(1, 3, 4, 10, 0xe0b850); for (let y = 4; y < 13; y += 2) { D.p(1 + (y / 2 & 1) * 2, y, 0xc09030); D.p(3, y + 1, 0xc09030); } }],
  akvarium: [44, 32, (D, o, f, lager, w, h) => karBild(D, { vatten: true, lock: o.c ?? SV, ...o }, lager, w, h), { kar: true }],
  terrarium: [44, 30, (D, o, f, lager, w, h) => karBild(D, { lock: o.c ?? TRA3, nat: true, botten: o.botten ?? SAND, ...o }, lager, w, h), { kar: true }],
  sjogras: [7, 16, (D, o, f) => { for (let i = 0; i < 3; i++) for (let y = 0; y < 14 - i * 3; y++) D.p(1 + i * 2 + Math.round(Math.sin(y / 2.5 + i + f * 1.2) * 1), 15 - y, i % 2 ? o.c : o.c2 ?? mix(o.c, 0xffffff, 0.3)); }, { fr: 2 }],
  slott: [16, 18, (D, o) => { D.r(1, 8, 14, 10, o.c ?? STEN); D.r(0, 4, 5, 14, o.c ?? STEN); D.r(11, 4, 5, 14, o.c ?? STEN); for (const x of [0, 2, 4, 11, 13, 15]) D.p(x, 3, o.c ?? STEN); D.r(6, 5, 4, 3, o.c ?? STEN); D.tri(5, 5, 10, 5, 7, 0, o.c2 ?? ROD); D.rr(6, 12, 4, 6, 0x2a2a40); D.p(2, 8, 0x2a2a40); D.p(13, 8, 0x2a2a40); D.p(8, 0, GUL); }],
  kista: [11, 9, (D, o, f) => { D.r(0, 4, 11, 5, TRA2); D.r(0, 4, 1, 5, GULD); D.r(10, 4, 1, 5, GULD); D.r(5, 5, 1, 2, GULD); if (f % 2) { D.rr(0, 0, 11, 3, TRA); D.r(2, 3, 7, 1, GULD); D.p(4, 2, 0xffffff, 180); } else D.rr(0, 2, 11, 3, TRA); }, { fr: 2 }],
  dykare: [8, 12, (D, o) => { D.e(3.5, 2.5, 3, 2.5, o.c ?? GULD); D.r(2, 2, 3, 2, 0x88c8e8); D.r(2, 5, 4, 4, o.c2 ?? ORA); D.r(1, 9, 2, 3, o.c2 ?? ORA); D.r(5, 9, 2, 3, o.c2 ?? ORA); D.p(0, 6, o.c2 ?? ORA); D.p(7, 6, o.c2 ?? ORA); D.r(1, 11, 2, 1, SV); D.r(5, 11, 2, 1, SV); }],
  stengrotta: [18, 11, (D, o) => { D.e(8.5, 10, 8.5, 9.5, o.c ?? STEN); D.del(0, 11, 18, 12); D.e(8.5, 10, 4, 5, mul(o.c ?? STEN, 0.25)); D.del(0, 11, 18, 12); for (const [x, y] of [[3, 5], [13, 4], [8, 2], [15, 8]]) D.p(x, y, mul(o.c ?? STEN, 0.75)); if (o.mossa) { D.r(4, 1, 5, 1, GRN); D.r(11, 3, 3, 1, GRN); } }],
  korall: [12, 12, (D, o) => { D.r(5, 5, 2, 7, o.c); for (const [x0, y0, x1, y1] of [[5, 8, 1, 3], [6, 7, 10, 2], [5, 5, 4, 0], [6, 9, 9, 6], [1, 3, 0, 1], [10, 2, 11, 0]]) D.t(x0, y0, x1, y1, o.c); for (const [x, y] of [[1, 3], [10, 2], [4, 0], [9, 6]]) D.p(x, y, mix(o.c, 0xffffff, 0.5)); }],
  snacka: [8, 6, (D, o) => { D.e(3.5, 4, 3.5, 2.6, o.c ?? 0xf0c8b0); for (let x = 1; x < 7; x += 2) D.l(3.5, 5, x, 1, mul(o.c ?? 0xf0c8b0, 0.78)); D.p(3, 5, VIT); }],
  bubbelsten: [8, 14, (D, o, f) => { D.rr(1, 11, 6, 3, STEN2); for (let i = 0; i < 4; i++) D.p(2 + (i * 3 + f) % 4, 9 - ((i * 3 + f * 2) % 9), 0xd8f2ff, 220); D.p(4, 10, 0xd8f2ff); }, { fr: 3 }],
  vrak: [26, 16, (D, o) => { D.tri(1, 9, 24, 9, 20, 15, TRA2); D.r(3, 9, 18, 6, TRA2); D.r(1, 8, 24, 2, TRA); for (let x = 4; x < 20; x += 5) D.e(x, 12, 1, 1, 0x2a2a40); D.r(10, 0, 1, 9, TRA3); D.tri(11, 1, 11, 6, 17, 5, 0xd8d0b8); D.del(6, 13, 3, 3); D.r(21, 5, 1, 4, TRA3); D.p(22, 5, ROD); }],
  amfora: [8, 10, (D, o) => { D.e(3.5, 6, 3.5, 3.6, o.c ?? 0xc8744a); D.r(2, 0, 4, 3, o.c ?? 0xc8744a); D.r(1, 0, 6, 1, mul(o.c ?? 0xc8744a, 1.2)); D.p(0, 3, o.c ?? 0xc8744a); D.p(7, 3, o.c ?? 0xc8744a); D.r(1, 5, 6, 1, o.c2 ?? SV); }],
  ruin: [12, 16, (D, o) => { D.r(1, 3, 3, 13, o.c ?? 0xd8d4c8); D.r(8, 7, 3, 9, o.c ?? 0xd8d4c8); D.r(0, 1, 5, 2, o.c ?? 0xd8d4c8); D.r(0, 14, 12, 2, mul(o.c ?? 0xd8d4c8, 0.85)); D.p(9, 6, o.c ?? 0xd8d4c8); for (let y = 5; y < 14; y += 3) { D.p(2, y, mul(o.c ?? 0xd8d4c8, 0.75)); D.p(9, y + 3, mul(o.c ?? 0xd8d4c8, 0.75)); } D.p(5, 13, GRN); D.p(6, 12, GRN); }],
  sjostjarna: [9, 8, (D, o) => { for (let i = 0; i < 5; i++) { const v = -Math.PI / 2 + i * Math.PI * 2 / 5; D.t(4, 4, 4 + Math.cos(v) * 3.6, 4 + Math.sin(v) * 3.6, o.c ?? ORA); } D.p(4, 4, mix(o.c ?? ORA, 0xffffff, 0.5)); }],
  ankare: [10, 12, (D, o) => { D.r(4, 2, 2, 9, o.c ?? GRA2); D.e(4.5, 1.5, 1.6, 1.6, o.c ?? GRA2); D.p(4, 1, VATTEN); D.r(2, 4, 6, 1, o.c ?? GRA2); for (let x = 0; x < 10; x++) D.p(x, 10 - Math.round(2 * ((x - 4.5) / 4.5) ** 2) + 1, o.c ?? GRA2); D.p(0, 8, o.c ?? GRA2); D.p(9, 8, o.c ?? GRA2); }],
  ubat: [16, 10, (D, o) => { D.e(7.5, 6, 7.5, 3.6, o.c ?? GUL); D.r(6, 1, 4, 3, o.c ?? GUL); D.r(7, 0, 1, 1, GRA); D.r(7, 0, 3, 1, GRA); for (const x of [4, 8, 12]) D.e(x, 6, 1, 1, 0x88c8e8); D.r(0, 4, 1, 5, ROD); }],
  vulkan: [16, 12, (D, o, f) => { D.tri(0, 11, 15, 11, 7, 2, 0x5a4a48); D.tri(1, 11, 14, 11, 8, 2, 0x5a4a48); D.r(6, 2, 4, 2, ORA); D.l(7, 4, 5, 8, ORA); D.l(9, 4, 10, 7, ROD); D.p(7 + f, 0, 0xd8f2ff, 200); D.p(9 - f, 1, 0xd8f2ff, 200); }, { fr: 2 }],
  skalle: [9, 8, (D) => { D.e(4, 3, 4, 3.2, 0xe8e4d8); D.r(2, 5, 5, 3, 0xe8e4d8); D.r(2, 3, 2, 2, SV); D.r(5, 3, 2, 2, SV); D.p(4, 5, SV); D.p(3, 7, SV); D.p(5, 7, SV); }],
  mossboll: [7, 6, (D) => { D.e(3, 3, 3, 2.8, 0x4a8a3a); D.p(2, 1, 0x7cc850); D.p(4, 3, 0x2f6a2a); D.p(1, 4, 0x2f6a2a); }],
  svamphus: [12, 15, (D, o) => { D.rr(3, 7, 6, 8, 0xf0e0c0); D.e(5.5, 5, 5.5, 4.4, o.c ?? ROD); D.del(0, 8, 3, 2); D.del(9, 8, 3, 2); for (const [x, y] of [[3, 3], [7, 2], [9, 5], [1, 5]]) D.p(x, y, VIT); D.rr(5, 10, 3, 5, TRA3); D.p(4, 9, 0x88c8e8); }],
  skylt: [10, 12, (D, o) => { D.r(4, 5, 2, 7, TRA3); D.rr(0, 0, 10, 6, o.c ?? TRA); D.r(2, 2, 6, 1, SV); D.r(3, 4, 4, 1, SV); }],
  varmelampa: [10, 14, (D, o, f) => { D.r(4, 0, 1, 4, SV); D.tri(0, 8, 9, 8, 4, 3, o.c ?? ROD); D.r(1, 8, 8, 1, mul(o.c ?? ROD, 0.7)); D.r(3, 9, 3, 2, f % 2 ? 0xffe890 : 0xffd060); for (let y = 11; y < 14; y++) D.r(3 - (y - 11), y, 3 + (y - 11) * 2, 1, 0xffe890, 70 - (y - 11) * 20); }, { fr: 2 }],
  sten: [16, 9, (D, o) => { D.e(7.5, 6, 7.5, 5); D.e(7.5, 6, 7.5, 5, o.c ?? STEN); D.del(0, 9, 16, 4); D.e(5, 4, 3, 1.6, mix(o.c ?? STEN, 0xffffff, 0.25)); D.p(11, 6, mul(o.c ?? STEN, 0.75)); if (o.platt) D.r(2, 2, 12, 1, mix(o.c ?? STEN, 0xffffff, 0.3)); }],
  gren: [26, 18, (D, o) => { D.t(1, 17, 12, 8, o.c ?? TRA2); D.t(12, 8, 24, 3, o.c ?? TRA2); D.t(12, 8, 8, 1, o.c ?? TRA2); D.t(17, 6, 20, 12, o.c ?? TRA2); if (o.lov) for (const [x, y] of [[8, 1], [24, 2], [20, 12], [5, 3]]) lov(D, x, y, GRN); }],
  halvstock: [18, 9, (D, o) => { D.e(8.5, 8, 8.5, 7.6, o.c ?? TRA2); D.del(0, 9, 18, 10); D.e(8.5, 8, 5.5, 4.6, 0x2a1c18); D.del(0, 9, 18, 10); for (let x = 2; x < 16; x += 3) D.p(x, 2 + (x % 2), mul(o.c ?? TRA2, 0.7)); if (o.mossa) D.r(5, 0, 6, 1, GRN); }],
  damm: [24, 9, (D, o, f, l, w, h) => { const cx = (w - 1) / 2, cy = (h - 1) / 2 + 0.5; D.e(cx, cy, cx, cy - 0.3, o.c ?? STEN); D.e(cx, cy, cx - 2, cy - 1.5, VATTEN2); D.r(cx - 5 + f * 2, cy - 1, 3, 1, VATTEN); D.r(cx + 2 - f, cy + 1, 3, 1, VATTEN); if (w > 30) { D.r(cx - 12 + f, cy + 2, 4, 1, VATTEN); D.r(cx + 9, cy - 2, 3, 1, VATTEN); } if (o.nackros) { D.e(cx + 5, cy, 2, 1, GRN); D.p(cx + 5, cy - 1, ROSA); } }, { fr: 2 }],
  vattenfall: [16, 18, (D, o, f) => { D.e(7.5, 9, 7.5, 9, o.c ?? STEN); D.r(0, 15, 16, 3, o.c ?? STEN); D.r(5, 2, 4, 12, VATTEN2); for (let y = 2 + f; y < 14; y += 3) D.r(5 + (y % 2), y, 2, 1, 0xd8f2ff); D.e(7, 15, 5, 1.6, VATTEN); D.p(2, 5, GRN); D.p(12, 7, GRN); D.p(13, 3, GRN); }, { fr: 3 }],
  bambu: [12, 30, (D, o) => { for (const [x, h] of [[2, 28], [6, 22], [9, 26]]) { D.r(x, 30 - h, 2, h - 5, 0x8cc060); for (let y = 30 - h + 3; y < 25; y += 5) D.r(x, y, 2, 1, 0x5a8a3a); lov(D, x + 3, 30 - h + 1, GRN); lov(D, x - 1, 30 - h + 4, GRN2); } kruka(D, 6, 30, o.c ?? 0x4a6a8a); }],
  stenhog: [18, 12, (D, o) => { D.e(5, 8, 5, 4, o.c ?? STEN); D.e(13, 9, 4.5, 3, mul(o.c ?? STEN, 0.9)); D.e(9, 4, 4.5, 3.4, mix(o.c ?? STEN, 0xffffff, 0.12)); D.p(8, 3, mix(o.c ?? STEN, 0xffffff, 0.4)); }],
  tempel: [18, 16, (D, o) => { D.r(0, 13, 18, 3, o.c ?? 0xc8b890); D.r(2, 10, 14, 3, o.c ?? 0xc8b890); D.r(4, 4, 10, 6, mul(o.c ?? 0xc8b890, 0.92)); D.r(3, 2, 12, 2, o.c ?? 0xc8b890); D.rr(7, 6, 4, 7, 0x2a1c18); D.p(5, 6, GRN); D.p(13, 9, GRN); D.p(14, 3, GRN); }],
  mossa: [14, 5, (D) => { D.e(6.5, 3, 6.5, 2.4, 0x4a8a3a); D.p(3, 1, 0x7cc850); D.p(8, 2, 0x7cc850); D.p(11, 3, 0x2f6a2a); D.p(6, 0, ROSA); }],
  hobal: [18, 13, (D, o) => { D.rr(0, 1, 18, 12, o.c ?? HALM); for (let y = 3; y < 12; y += 2) for (let x = 1 + (y % 4 ? 0 : 2); x < 17; x += 4) D.r(x, y, 2, 1, mul(o.c ?? HALM, 0.8)); D.r(5, 1, 1, 12, ROD); D.r(12, 1, 1, 12, ROD); }],
  lerpol: [26, 8, (D, o, f) => { D.e(12.5, 4, 12.5, 3.8, 0x6a4a30); D.e(12.5, 4, 10, 2.4, 0x8a6442); D.r(7 + f * 3, 3, 3, 1, 0xa87e58); D.p(16, 5, 0xa87e58); }, { fr: 2 }],
  stock: [30, 10, (D, o) => { D.rr(2, 1, 26, 9, o.c ?? TRA2); D.e(3, 5, 2.6, 4.4, 0xe0b880); D.e(3, 5, 1.2, 2.2, TRA); for (let x = 8; x < 26; x += 5) D.r(x, 3 + (x % 2), 3, 1, mul(o.c ?? TRA2, 0.75)); if (o.mossa) { D.r(12, 0, 7, 1, GRN); D.r(21, 0, 3, 1, GRN); } D.l(20, 1, 22, -1, TRA2); }],
  stubbe: [13, 11, (D, o) => { D.r(1, 3, 11, 8, o.c ?? TRA2); D.e(6, 3, 5.6, 2.4, 0xe0b880); D.e(6, 3, 2.6, 1, TRA); D.r(0, 9, 2, 2, o.c ?? TRA2); D.r(11, 9, 2, 2, o.c ?? TRA2); D.r(4, 6, 1, 4, mul(o.c ?? TRA2, 0.75)); D.r(8, 7, 1, 3, mul(o.c ?? TRA2, 0.75)); }],
  hydda: [34, 20, (D, o) => { D.e(16.5, 19, 16.5, 18); D.e(16.5, 19, 16.5, 18, o.c ?? TRA3); D.del(0, 20, 34, 20); for (let i = 0; i < 26; i++) { const x = 2 + (i * 11) % 30, y = 4 + (i * 7) % 14; D.l(x, y, x + 3 + i % 3, y - 1 + i % 2, i % 2 ? TRA : TRA2); } D.e(16.5, 19, 5, 7, 0x1a1210); D.del(0, 20, 34, 20); }],
  isflak: [28, 9, (D, o) => { D.rr(0, 2, 28, 7, IS); D.r(1, 1, 26, 2, 0xffffff); D.r(2, 7, 24, 2, 0xa8d0e8); D.p(8, 4, 0xb8dcf0); D.p(19, 5, 0xb8dcf0); }],
  isiglo: [28, 20, (D, o) => { D.e(13.5, 19, 13.5, 18); D.e(13.5, 19, 13.5, 18, IS); D.del(0, 20, 28, 20); for (let y = 5; y < 20; y += 4) { const hw = Math.sqrt(1 - ((y - 19) / 18) ** 2) * 13; D.l(13.5 - hw, y, 13.5 + hw, y, 0xa8d0e8); for (let x = (y % 8 ? 3 : 6); x < 28; x += 6) if (Math.abs(x - 13.5) < hw) D.r(x, y, 1, 4, 0xa8d0e8); } D.e(13.5, 19, 5, 8, 0x28405a); D.del(0, 20, 28, 20); }],
  hink: [10, 11, (D, o) => { D.r(1, 3, 8, 8, o.c ?? METALL); D.r(0, 2, 10, 2, mul(o.c ?? METALL, 1.1)); D.l(1, 2, 5, 0, GRA2); D.l(5, 0, 8, 2, GRA2); if (o.fisk) { D.r(2, 2, 6, 1, VATTEN); D.e(4, 1, 2, 1.2, 0x5a88b8); D.tri(6, 1, 8, 0, 8, 2, 0x5a88b8); D.p(3, 1, SV); } else D.r(2, 2, 6, 1, o.i ?? VATTEN); }],
  rutschkana: [34, 24, (D, o) => { D.r(26, 2, 2, 22, o.c2 ?? GRA2); D.r(31, 2, 2, 22, o.c2 ?? GRA2); for (let y = 6; y < 24; y += 4) D.r(28, y, 3, 1, o.c2 ?? GRA2); D.r(24, 2, 10, 2, o.c2 ?? GRA2); for (let x = 0; x < 26; x++) { const y = 21 - Math.round((x / 25) ** 1.4 * 17); D.r(x, y, 1, 3, o.c); D.p(x, y, mix(o.c, 0xffffff, 0.4)); } D.r(0, 22, 4, 2, o.c); }],
  trad: [26, 48, (D, o, f, l, w, h) => {
    const b = o.bark ?? TRA2, g = o.c ?? GRN;
    if (o.typ === 'gran') { D.r(12, h - 12, 3, 8, b); for (let i = 0; i < 5; i++) { const y = 4 + i * 7, hw = 4 + i * 2; D.tri(13 - hw, y + 8, 13 + hw, y + 8, 13, y - 3, i % 2 ? g : mul(g, 1.15)); } D.p(13, 0, GUL); kruka(D, 13, h, 0xc86a48); return; }
    D.r(11, 14, 4, h - 14, b); D.r(9, h - 3, 8, 3, b); D.t(12, 26, 4, 18, b); D.t(13, 22, 21, 14, b); for (let y = 18; y < h - 3; y += 4) D.p(12 + (y % 3), y, mul(b, 0.7));
    for (const [x, y, r] of [[13, 8, 7], [6, 13, 5], [20, 11, 5], [3, 18, 3], [22, 15, 3]]) { D.e(x, y, r, r * 0.8, g); D.e(x - 1, y - 1, r * 0.5, r * 0.4, mix(g, 0xffffff, 0.18)); }
    if (o.frukt) for (const [x, y] of [[8, 10], [17, 6], [21, 13], [5, 16]]) D.p(x, y, o.frukt);
    if (o.plattform) { D.r(3, 28, 20, 2, TRA); D.r(4, 30, 1, 3, TRA3); D.r(21, 30, 1, 3, TRA3); }
  }],
  dackgunga: [18, 28, (D, o) => { D.r(1, 0, 2, 28, TRA2); D.r(0, 26, 5, 2, TRA3); D.r(1, 1, 16, 2, TRA2); D.r(12, 3, 1, 12, 0xd8c8a0); D.e(12, 19, 4.4, 4.4, SV); D.e(12, 19, 2, 2, 0x8a8a92, 0); D.del(11, 18, 3, 3); }],
  korg: [13, 10, (D, o) => { D.rr(1, 4, 11, 6, 0xc8a060); for (let x = 2; x < 11; x += 2) D.r(x, 5, 1, 4, 0xa07840); D.l(2, 4, 6, 0, 0xa07840); D.l(6, 0, 10, 4, 0xa07840); for (const [x, y] of [[3, 3], [6, 2], [9, 3], [5, 4], [8, 4]]) D.e(x, y, 1.2, 1.2, o.c ?? ROD); }],
  saltsten: [9, 10, (D, o) => { D.r(4, 0, 1, 3, GRA); D.rr(1, 3, 7, 7, o.c ?? 0xf0d8d8); D.p(3, 5, VIT); D.p(5, 7, mul(o.c ?? 0xf0d8d8, 0.8)); }],
  foderhack: [22, 17, (D, o) => { D.r(1, 5, 20, 2, TRA); D.r(2, 7, 1, 10, TRA2); D.r(19, 7, 1, 10, TRA2); for (let x = 3; x < 19; x += 3) D.l(x, 7, x + 1, 13, TRA3); D.r(3, 13, 16, 1, TRA2); for (let x = 2; x < 20; x++) D.r(x, 1 + (x * 5 % 3), 1, 4, x % 2 ? HALM : 0xc8a848); }],
  staket: [26, 13, (D, o) => { for (let x = 1; x < 26; x += 6) { D.r(x, 2, 3, 11, o.c ?? VIT); D.p(x + 1, 1, o.c ?? VIT); } D.r(0, 5, 26, 2, o.c ?? VIT); D.r(0, 9, 26, 2, o.c ?? VIT); }],
  ho: [24, 10, (D, o) => { D.rr(0, 2, 24, 6, o.c ?? TRA2); D.r(1, 2, 22, 2, o.i ?? VATTEN); D.r(4, 2, 4, 1, 0xd8f2ff); D.r(2, 8, 2, 2, TRA3); D.r(20, 8, 2, 2, TRA3); }],
  halm: [26, 8, (D, o) => { D.e(12.5, 5, 12.5, 3.4, o.c ?? HALM); for (let i = 0; i < 14; i++) D.l(2 + i * 1.7, 5 - (i % 3), 4 + i * 1.7, 2 + (i % 2), mul(o.c ?? HALM, i % 2 ? 0.8 : 1.12)); }],
  skjul: [36, 32, (D, o) => { D.r(2, 10, 32, 22, o.c ?? ROD); for (let x = 5; x < 34; x += 4) D.r(x, 10, 1, 22, mul(o.c ?? ROD, 0.82)); D.tri(0, 11, 35, 11, 17, 0, 0x4a4a52); D.tri(0, 11, 35, 11, 18, 0, 0x4a4a52); D.rr(11, 16, 14, 16, 0x2a1c18); D.r(10, 15, 16, 1, VIT); D.r(10, 15, 1, 17, VIT); D.r(25, 15, 1, 17, VIT); D.r(13, 28, 10, 4, HALM); D.e(17.5, 6, 2, 2, VIT); }],
  balja: [18, 11, (D, o, f) => { D.rr(0, 3, 18, 8, o.c ?? METALL); D.r(1, 2, 16, 2, mul(o.c ?? METALL, 1.15)); D.r(2, 2, 14, 2, VATTEN); D.e(5 + f, 1, 1.5, 1.2, 0xffffff, 200); D.e(11 - f, 0.6, 1, 1, 0xffffff, 200); D.r(0, 6, 18, 1, mul(o.c ?? METALL, 0.8)); }, { fr: 2 }],
  lovhog: [20, 9, (D) => { D.e(9.5, 6, 9.5, 4.4, 0xd88a2a); for (let i = 0; i < 16; i++) D.p(2 + (i * 7) % 17, 3 + (i * 5) % 6, [0xc8442a, 0xf0b429, 0x9a5a1a, 0xe87a2a][i % 4]); D.p(9, 1, 0xc8442a); }],
  snogubbe: [11, 18, (D) => { D.e(5, 13, 5, 4.6, VIT); D.e(5, 6.5, 3.4, 3.2, VIT); D.p(4, 6, SV); D.p(6, 6, SV); D.r(5, 7, 3, 1, ORA); D.r(3, 1, 5, 3, SV); D.r(2, 3, 7, 1, SV); D.r(2, 9, 7, 1, ROD); D.p(5, 12, SV); D.p(5, 14, SV); }],
  notter: [12, 8, (D) => { D.rr(0, 3, 12, 5, 0xc8a060); for (const [x, y] of [[2, 2], [5, 1], [8, 2], [4, 3], [7, 3]]) { D.e(x, y, 1.2, 1.2, 0x9a6a3a); D.p(x, y - 1, 0x6b4426); } }],
  svamp: [10, 10, (D, o) => { D.r(3, 5, 4, 5, 0xf0e8d8); D.e(4.5, 3.5, 4.5, 3.2, o.c ?? ROD); D.del(0, 6, 3, 2); D.del(7, 6, 3, 2); D.p(2, 2, VIT); D.p(6, 1, VIT); D.p(7, 4, VIT); }],
  // väggsaker
  tavla: [16, 13, (D, o) => { D.r(0, 0, 16, 13, o.ram ?? TRA2); D.r(2, 2, 12, 9, o.c ?? 0xd8eef8); if (o.motiv === 'tass') { D.e(8, 7.5, 2.4, 1.8, SV); for (const [x, y] of [[5, 5], [7, 3], [9, 3], [11, 5]]) D.p(x, y, SV); } else if (o.motiv === 'fisk') { D.e(7, 6.5, 3, 2, ORA); D.tri(10, 6, 12, 4, 12, 9, ORA); D.p(5, 6, SV); } else if (o.motiv === 'ben') { D.r(5, 6, 6, 1, VIT); D.p(4, 5, VIT); D.p(4, 7, VIT); D.p(11, 5, VIT); D.p(11, 7, VIT); } else { D.r(2, 8, 12, 3, GRN); D.e(10, 4, 1.6, 1.6, GUL); D.tri(3, 8, 6, 4, 9, 8, GRN2); } }, { vagg: true }],
  hylla: [22, 11, (D, o) => { D.r(0, 8, 22, 2, o.c ?? TRA); D.r(2, 10, 1, 1, TRA3); D.r(19, 10, 1, 1, TRA3); D.r(3, 2, 4, 6, GULD); D.r(2, 2, 6, 1, GULD); D.r(4, 7, 2, 1, TRA3); D.e(13, 5.5, 2.4, 2.4, ROD); D.r(17, 3, 3, 5, GRN); D.p(18, 2, ROSA); }, { vagg: true }],
  klocka: [11, 11, (D, o) => { D.e(5, 5, 5, 5, o.c ?? TRA2); D.e(5, 5, 3.6, 3.6, VIT); D.l(5, 5, 5, 2, SV); D.l(5, 5, 7, 6, SV); D.tri(1, 1, 3, 0, 2, 3, o.c ?? TRA2); D.tri(9, 1, 7, 0, 8, 3, o.c ?? TRA2); }, { vagg: true }],
  girlang: [42, 9, (D, o) => { const C = [ROD, GUL, GRN, BLA, ROSA, LILA]; for (let x = 0; x < 42; x++) { const y = Math.round(3 * (1 - ((x - 20.5) / 20.5) ** 2)); D.p(x, y, GRA2); if (x % 6 === 2) D.tri(x - 2, y + 1, x + 2, y + 1, x, y + 5, C[(x / 6 | 0) % 6]); } }, { vagg: true }],
  fonster: [24, 22, (D, o) => { D.r(0, 0, 24, 22, VIT); D.r(2, 2, 20, 17, 0x9ad0f0); D.r(2, 12, 20, 7, 0x7cc878); D.e(17, 6, 2, 2, 0xfff0a0); D.r(11, 2, 2, 17, VIT); D.r(2, 10, 20, 1, VIT); D.r(0, 19, 24, 3, mul(VIT, 0.9)); if (o.c) { D.r(2, 2, 4, 14, o.c); D.r(18, 2, 4, 14, o.c); } }, { vagg: true }],
};

// ---------------------------------------------------------------- katalogen
// Avdelningarna i affären (ordningen = från vänster till höger). 'djur' är djurhörnan (adoption).
export const AVDELNINGAR = [
  { id: 'alla', namn: $t('För alla djur'), ikon: '🧸', c: 0xe8b84a },
  { id: 'lek', namn: $t('Lekplats'), ikon: '🛝', c: 0x2aa3c8 },
  { id: 'mys', namn: $t('Dumplings och squishys'), ikon: '🥟', c: 0xe87aa8 },
  { id: 'hund', namn: $t('Hund, räv och varg'), ikon: '🐕', c: 0xd8433c },
  { id: 'katt', namn: $t('Katt'), ikon: '🐈', c: 0x8e5bd1 },
  { id: 'sma', namn: $t('Smådjur'), ikon: '🐹', c: 0xe87a2a },
  { id: 'fagel', namn: $t('Fågel'), ikon: '🦜', c: 0x2aa39a },
  { id: 'akvarium', namn: $t('Akvarium'), ikon: '🐠', c: 0x3a7bd5 },
  { id: 'terrarium', namn: $t('Terrarium'), ikon: '🦎', c: 0x4aa35a },
  { id: 'gard', namn: $t('Gård och skog'), ikon: '🌲', c: 0x8c5c36 },
];
// arternas grupper (A = alla landdjur får de själva, fisken bara V)
export const ART_GRUPP = {
  hund: 'H', rav: 'H', varg: 'H', katt: 'K', kanin: 'G', hamster: 'G', marsvin: 'G', ekorre: 'GC', igelkott: 'G', iller: 'G', surikat: 'G',
  undulat: 'F', papegoja: 'F', fisk: 'V', skoldpadda: 'TB', salamander: 'TB', groda: 'TB', orm: 'T', kameleont: 'TC',
  capybara: 'SB', minigris: 'S', alpacka: 'S', miniren: 'S', utter: 'B', baver: 'B', anka: 'B', pingvin: 'B', koala: 'C', sengangare: 'C', axolotl: 'TB', minipanda: 'C', tvattbjorn: 'CB', ponny: 'S',
};
// små djur som ryms i smådjursprylarna (hjul, rör, små hus)
const LISTA = [];
const S = (avd, id, namn, form, o, pris, bruk, grupper, extra = {}) => LISTA.push({ avd, id, namn, form, o: o || {}, pris, bruk, grupper, ...extra });

// ---- FÖR ALLA DJUR (A)
S('alla', 'boll_rod', $t('Röd boll'), 'boll', { c: ROD }, 5, 'leka', 'A');
S('alla', 'boll_bla', $t('Blå boll'), 'boll', { c: BLA, c2: VIT }, 5, 'leka', 'A');
S('alla', 'boll_stjarna', $t('Stjärnboll'), 'boll', { c: GUL, c2: ORA, stjarna: 1 }, 8, 'leka', 'A');
S('alla', 'gose_nalle', $t('Nalle'), 'gose', { c: 0xb9824e }, 10, 'leka', 'A');
S('alla', 'gose_kanin', $t('Gosekanin'), 'gose', { c: 0xf0c8d8, typ: 'kanin' }, 10, 'leka', 'A');
S('alla', 'rep', $t('Knutrep'), 'rep', { c: BLA }, 8, 'leka', 'A');
S('alla', 'tunnel_gron', $t('Lektunnel'), 'tunnel', { c: GRN }, 20, 'gomma', 'A');
S('alla', 'kartong', $t('Kartong att krypa i'), 'kartong', { c: ROD }, 6, 'gomma', 'A');
S('alla', 'tipi', $t('Tipi'), 'tipi', { c: 0xf0e0c0, c2: ROD }, 35, 'gomma', 'A');
S('alla', 'trampolin', $t('Studsmatta'), 'trampolin', { c: BLA }, 30, 'hoppa', 'A');
S('alla', 'kudde_rod', $t('Röd kudde'), 'kudde', { c: ROD }, 8, 'sova', 'A');
S('alla', 'kudde_bla', $t('Blå kudde'), 'kudde', { c: BLA }, 8, 'sova', 'A');
S('alla', 'sang_liten', $t('Liten bädd'), 'sang', { c: 0x8a6a9a, c2: 0xf0e0f0 }, 12, 'sova', 'A', { w: 18, h: 10 });
S('alla', 'sang_mjuk', $t('Mjuk bädd'), 'sang', { c: TURK, c2: VIT, tass: 1 }, 20, 'sova', 'A');
S('alla', 'filt', $t('Rutig filt'), 'filt', { c: ROD, c2: 0xf0d0c8 }, 10, 'sova', 'A', { platt: true });
S('alla', 'soffa', $t('Djursoffa'), 'soffa', { c: 0x5a8ab8, kudde: GUL }, 45, 'sova', 'A', { topp: 6 });
S('alla', 'skal_mat', $t('Matskål'), 'skal', { c: ROD, i: LER }, 6, 'ata', 'A');
S('alla', 'skal_vatten', $t('Vattenskål'), 'skal', { c: BLA, i: VATTEN }, 6, 'dricka', 'A');
S('alla', 'fontan', $t('Dricksfontän'), 'fontan', { c: 0xd8dce4 }, 30, 'dricka', 'A');
S('alla', 'godisburk', $t('Godisburk'), 'burk', { c: 0xb9824e }, 15, 'ata', 'A');
S('alla', 'pool', $t('Plaskdamm'), 'pool', { c: 0x4a8ad8, c2: GUL }, 40, 'bada', 'A', { platt: true });
S('alla', 'matta_rund', $t('Rund matta'), 'matta', { c: 0xc85a5a, rund: 1 }, 15, 'pynt', 'A', { platt: true });
S('alla', 'matta_tass', $t('Tassmatta'), 'matta', { c: 0x4a7ab8, c2: 0x6a9ad8, tass: 1 }, 18, 'pynt', 'A', { platt: true });
S('alla', 'vaxt_fikus', $t('Fikus'), 'vaxt', {}, 12, 'pynt', 'AV');
S('alla', 'vaxt_palm', $t('Palm'), 'vaxt', { typ: 'palm', c: 0x4a6a8a }, 16, 'pynt', 'A');
S('alla', 'vaxt_blomma', $t('Blomkruka'), 'vaxt', { typ: 'blomma', c: 0xf0e0c0 }, 10, 'pynt', 'A');
S('alla', 'lampa', $t('Golvlampa'), 'lampa', { c: 0xf0d890 }, 18, 'pynt', 'A');
S('alla', 'tavla_tass', $t('Tasstavla'), 'tavla', { motiv: 'tass', c: 0xf0e0c8 }, 10, 'pynt', 'AV');
S('alla', 'tavla_ang', $t('Tavla med äng'), 'tavla', { ram: GULD }, 12, 'pynt', 'AV');
S('alla', 'hylla', $t('Prishylla'), 'hylla', {}, 22, 'pynt', 'AV');
S('alla', 'klocka', $t('Kattklocka'), 'klocka', { c: SV }, 14, 'pynt', 'AV');
S('alla', 'girlang', $t('Vimpelgirlang'), 'girlang', {}, 12, 'pynt', 'AV');
S('alla', 'fonster', $t('Fönster med gardiner'), 'fonster', { c: ROD }, 25, 'pynt', 'AV');
// ---- HUND, RÄV OCH VARG (H)
S('hund', 'ben', $t('Tuggben'), 'ben', {}, 6, 'leka', 'H');
S('hund', 'ben_stort', $t('Jätteben'), 'ben', { c: 0xf0e0c0 }, 12, 'leka', 'HS', { w: 13, h: 6 });
S('hund', 'tennisboll', $t('Tennisboll'), 'boll', { c: 0xc8e040, c2: VIT }, 5, 'leka', 'HK');
S('hund', 'frisbee', $t('Frisbee'), 'frisbee', { c: ORA }, 8, 'leka', 'H');
S('hund', 'kong', $t('Godisgömma'), 'kong', { c: ROD }, 10, 'leka', 'H');
S('hund', 'pinne', $t('Apportpinne'), 'pinne', {}, 4, 'leka', 'HS');
S('hund', 'dragrep', $t('Dragkampsrep'), 'rep', { c: ROD, c2: GUL }, 9, 'leka', 'H');
S('hund', 'hundkorg', $t('Hundkorg'), 'sang', { c: 0xb9824e, c2: ROD, flatad: 1 }, 22, 'sova', 'HK', { w: 26, h: 12 });
S('hund', 'hundbadd_stor', $t('Stor hundbädd'), 'sang', { c: 0x4a5a8a, c2: 0xd8dcf0, tass: 1 }, 30, 'sova', 'HS', { w: 32, h: 13 });
S('hund', 'koja_rod', $t('Röd hundkoja'), 'koja', { c: 0xd8b888, c2: ROD }, 60, 'gomma', 'H');
S('hund', 'koja_bla', $t('Blå hundkoja'), 'koja', { c: 0xe8e4d8, c2: BLA }, 60, 'gomma', 'H');
S('hund', 'hinder', $t('Hopphinder'), 'hinder', { c: ROD }, 25, 'hoppa', 'HS');
S('hund', 'slalom', $t('Slalompinnar'), 'slalom', { c: BLA }, 25, 'springa', 'H');
S('hund', 'agilitytunnel', $t('Agilitytunnel'), 'tunnel', { c: BLA, c2: GUL }, 30, 'gomma', 'HG');
S('hund', 'spridare', $t('Vattenspridare'), 'spridare', {}, 28, 'bada', 'HS');
S('hund', 'matautomat', $t('Foderautomat'), 'automat', { c: ROD }, 35, 'ata', 'HK');
S('hund', 'skal_ben', $t('Skål med ben på'), 'skal', { c: 0xd8dce4, i: LER, ben: 1 }, 9, 'ata', 'H');
S('hund', 'tavla_ben', $t('Tavla med ben'), 'tavla', { motiv: 'ben', c: 0x4a7ab8 }, 10, 'pynt', 'H');
// ---- KATT (K)
S('katt', 'klostrad_litet', $t('Litet klösträd'), 'klostrad', { c: 0xb89878, n: 1 }, 25, 'klattra', 'K', { h: 20, topp: 15 });
S('katt', 'klostrad', $t('Klösträd'), 'klostrad', { c: 0x7a9ab8, n: 2 }, 45, 'klattra', 'KC', { h: 33, topp: 28 });
S('katt', 'klostrad_stort', $t('Jätteklösträd'), 'klostrad', { c: 0xc87a8a, n: 3 }, 80, 'klattra', 'KC', { topp: 41 });
S('katt', 'klosbrada', $t('Klösstolpe'), 'klosbrada', { c: 0x8a6a4a }, 12, 'leka', 'K');
S('katt', 'fjadervippa', $t('Fjädervippa'), 'fjader', { c: ROSA }, 10, 'leka', 'K');
S('katt', 'mus', $t('Leksaksmus'), 'mus', { c: GRA }, 5, 'leka', 'K');
S('katt', 'nystan', $t('Garnnystan'), 'nystan', { c: 0xd85a8a }, 5, 'leka', 'K');
S('katt', 'fisklek', $t('Kattmyntefisk'), 'fisklek', { c: 0x4ab8d8 }, 7, 'leka', 'K');
S('katt', 'laser', $t('Laserleksak'), 'laser', {}, 22, 'leka', 'K');
S('katt', 'bollbana', $t('Bollbana'), 'bollbana', { c: LILA }, 16, 'leka', 'KG');
S('katt', 'kattgrotta', $t('Kattgrotta'), 'iglo', { c: 0x8a8ab8, oron: 1 }, 28, 'gomma', 'KG');
S('katt', 'hangmatta', $t('Hängmatta'), 'hangmatta', { c: 0xe8a84a }, 26, 'sova', 'KGC', { topp: 7 });
S('katt', 'kattgras', $t('Kattgräs'), 'vaxt', { typ: 'kattgras', c: 0xf0e0c0 }, 8, 'ata', 'KG', { h: 14 });
S('katt', 'kattsoffa', $t('Kattsoffa'), 'soffa', { c: 0xc86a8a, kudde: VIT }, 45, 'sova', 'K', { topp: 6 });
S('katt', 'katt_tunnel', $t('Prasseltunnel'), 'tunnel', { c: 0xd85a8a, c2: LILA }, 18, 'gomma', 'KG');
S('katt', 'tavla_fisk', $t('Fisktavla'), 'tavla', { motiv: 'fisk' }, 10, 'pynt', 'K');
// ---- SMÅDJUR (G)
S('sma', 'bur_liten', $t('Liten smådjursbur'), 'bur', { c: BLA }, 15, 'kar', 'G', { hem: 'gnagarbur' });
S('sma', 'bur_stor', $t('Stor smådjursbur'), 'bur', { c: GRN }, 50, 'kar', 'G', { w: 48, h: 32, hem: 'gnagarbur' });
S('sma', 'hjul', $t('Springhjul'), 'hjul', { c: ROD }, 15, 'springa', 'G');
S('sma', 'hjul_bla', $t('Tyst springhjul'), 'hjul', { c: BLA }, 20, 'springa', 'G');
S('sma', 'trahus', $t('Litet trähus'), 'trahus', {}, 12, 'gomma', 'G');
S('sma', 'kokos', $t('Kokosgrotta'), 'kokos', {}, 12, 'gomma', 'GF');
S('sma', 'ror', $t('Kryprör'), 'tunnel', { c: GUL, c2: ORA }, 12, 'gomma', 'G', { w: 22, h: 9 });
S('sma', 'labyrint', $t('Labyrint'), 'labyrint', { c: TRA }, 30, 'leka', 'G');
S('sma', 'lekboll', $t('Springboll'), 'lekboll', { c: 0x4ab8e8 }, 14, 'springa', 'G');
S('sma', 'bro', $t('Träbro'), 'bro', {}, 10, 'klattra', 'GT', { topp: 5 });
S('sma', 'gunga', $t('Gunga'), 'gunga', { c: GRN }, 12, 'leka', 'GF');
S('sma', 'gnagsten', $t('Gnagsten'), 'gnagsten', {}, 4, 'leka', 'G');
S('sma', 'gnagpinne', $t('Gnagpinne'), 'pinne', {}, 4, 'leka', 'G');
S('sma', 'morot', $t('Morotsleksak'), 'morot', {}, 6, 'leka', 'GS');
S('sma', 'hohack', $t('Höhäck'), 'hohack', {}, 10, 'ata', 'GS');
S('sma', 'flaska', $t('Vattenflaska'), 'flaska', {}, 6, 'dricka', 'G');
S('sma', 'sandbad', $t('Sandbad'), 'sandbad', {}, 10, 'bada', 'G');
S('sma', 'notter', $t('Nötfat'), 'notter', {}, 8, 'ata', 'GC');
// ---- FÅGEL (F)
S('fagel', 'fagelbur', $t('Fågelbur'), 'fagelbur', { c: TURK }, 15, 'kar', 'F', { hem: 'fagelbur' });
S('fagel', 'fagelbur_stor', $t('Stor guldbur'), 'fagelbur', { c: 0x8a3a4a, galler: GULD }, 55, 'kar', 'F', { w: 30, h: 46, hem: 'fagelbur' });
S('fagel', 'pinnstall', $t('Sittpinne'), 'pinnstall', {}, 18, 'klattra', 'F', { topp: 22 });
S('fagel', 'lekstall', $t('Lekställning'), 'lekstall', {}, 45, 'klattra', 'F', { topp: 28 });
S('fagel', 'fagelgunga', $t('Fågelgunga'), 'gunga', { c: ROD, c2: GULD }, 10, 'leka', 'F');
S('fagel', 'spegel', $t('Spegel'), 'spegel', {}, 8, 'leka', 'F');
S('fagel', 'bjallra', $t('Bjällra'), 'bjallra', {}, 6, 'leka', 'FK');
S('fagel', 'fagelbad', $t('Fågelbad'), 'fagelbad', {}, 22, 'bada', 'F', { topp: 10 });
S('fagel', 'stege', $t('Stege'), 'stege', {}, 8, 'klattra', 'FG', { topp: 16 });
S('fagel', 'holk', $t('Fågelholk'), 'holk', {}, 16, 'gomma', 'F');
S('fagel', 'hirs', $t('Hirskolv'), 'hirs', {}, 5, 'ata', 'FG');
S('fagel', 'froautomat', $t('Fröautomat'), 'automat', { c: GRN, i: 0xe0c060 }, 20, 'ata', 'F', { w: 12, h: 18 });
S('fagel', 'gren', $t('Sittgren'), 'gren', { lov: 1 }, 14, 'klattra', 'FC', { topp: 14 });
S('fagel', 'bjallerboll', $t('Bjällerboll'), 'boll', { c: 0xe8e8f0, c2: GULD }, 6, 'leka', 'FK');
S('fagel', 'fagelrep', $t('Klätterrep'), 'rep', { c: 0xd8c8a0, c2: GRN }, 8, 'leka', 'F');
// ---- AKVARIUM (V) – allt utom karen ställs i ett akvarium
S('akvarium', 'akvarium_litet', $t('Litet akvarium'), 'akvarium', {}, 15, 'kar', 'V', { hem: 'akvarium' });
S('akvarium', 'akvarium', $t('Akvarium'), 'akvarium', { c: 0x2a4a6a, skap: 0x4a3a2a }, 50, 'kar', 'V', { w: 64, h: 38, hem: 'akvarium' });
S('akvarium', 'akvarium_stort', $t('Jätteakvarium'), 'akvarium', { c: 0x3a3a48, skap: 0xe8e4d8 }, 110, 'kar', 'V', { w: 96, h: 46, hem: 'akvarium' });
S('akvarium', 'sjogras', $t('Sjögräs'), 'sjogras', { c: GRN }, 4, 'pynt', 'V', { i: 'V' });
S('akvarium', 'rodvaxt', $t('Röd vattenväxt'), 'sjogras', { c: 0xc84a5a }, 5, 'pynt', 'V', { i: 'V' });
S('akvarium', 'langvaxt', $t('Lång vattenväxt'), 'sjogras', { c: 0x2f7a44, c2: 0x7cc850 }, 6, 'pynt', 'V', { i: 'V', h: 20 });
S('akvarium', 'mossboll', $t('Mossboll'), 'mossboll', {}, 3, 'leka', 'V', { i: 'V' });
S('akvarium', 'slott', $t('Sjunket slott'), 'slott', {}, 25, 'gomma', 'V', { i: 'V' });
S('akvarium', 'slott_rosa', $t('Sjöjungfruslott'), 'slott', { c: 0xf0b8d0, c2: LILA }, 30, 'gomma', 'V', { i: 'V' });
S('akvarium', 'kista', $t('Skattkista'), 'kista', {}, 18, 'leka', 'V', { i: 'V' });
S('akvarium', 'dykare', $t('Dykare'), 'dykare', {}, 14, 'pynt', 'V', { i: 'V' });
S('akvarium', 'stengrotta', $t('Stengrotta'), 'stengrotta', { mossa: 1 }, 12, 'gomma', 'VT', { i: 'VT' });
S('akvarium', 'korall_rod', $t('Röd korall'), 'korall', { c: 0xe85a6a }, 8, 'pynt', 'V', { i: 'V' });
S('akvarium', 'korall_bla', $t('Blå korall'), 'korall', { c: 0x5a8ae8 }, 8, 'pynt', 'V', { i: 'V' });
S('akvarium', 'korall_gul', $t('Gul korall'), 'korall', { c: 0xf0c040 }, 8, 'pynt', 'V', { i: 'V' });
S('akvarium', 'snacka', $t('Snäcka'), 'snacka', {}, 4, 'pynt', 'V', { i: 'V' });
S('akvarium', 'bubbelsten', $t('Bubbelsten'), 'bubbelsten', {}, 10, 'leka', 'V', { i: 'V' });
S('akvarium', 'vrak', $t('Skeppsvrak'), 'vrak', {}, 35, 'gomma', 'V', { i: 'V' });
S('akvarium', 'amfora', $t('Amfora'), 'amfora', {}, 9, 'gomma', 'V', { i: 'V' });
S('akvarium', 'ruin', $t('Ruinpelare'), 'ruin', {}, 14, 'pynt', 'VT', { i: 'VT' });
S('akvarium', 'sjostjarna', $t('Sjöstjärna'), 'sjostjarna', {}, 5, 'pynt', 'V', { i: 'V' });
S('akvarium', 'ankare', $t('Ankare'), 'ankare', {}, 10, 'pynt', 'V', { i: 'V' });
S('akvarium', 'ubat', $t('Gul ubåt'), 'ubat', {}, 16, 'leka', 'V', { i: 'V' });
S('akvarium', 'vulkan', $t('Bubbelvulkan'), 'vulkan', {}, 20, 'leka', 'V', { i: 'V' });
S('akvarium', 'skalle', $t('Dödskalle'), 'skalle', {}, 8, 'gomma', 'VT', { i: 'VT' });
S('akvarium', 'svamphus', $t('Svamphus'), 'svamphus', {}, 15, 'gomma', 'V', { i: 'V' });
S('akvarium', 'skylt', $t('Skylten Fiska inte'), 'skylt', {}, 6, 'pynt', 'V', { i: 'V' });
// ---- TERRARIUM (T)
S('terrarium', 'terrarium_litet', $t('Litet terrarium'), 'terrarium', {}, 15, 'kar', 'T', { hem: 'terrarium' });
S('terrarium', 'terrarium_oken', $t('Ökenterrarium'), 'terrarium', { bild: 'oken', bak: 0xb8dcf0, c: 0x4a3a2a }, 50, 'kar', 'T', { w: 64, h: 36, hem: 'terrarium' });
S('terrarium', 'terrarium_djungel', $t('Djungelterrarium'), 'terrarium', { bild: 'djungel', botten: 0x6a4a30, c: 0x2f5a3a }, 90, 'kar', 'T', { w: 90, h: 44, hem: 'terrarium' });
S('terrarium', 'varmelampa', $t('Värmelampa'), 'varmelampa', {}, 15, 'sova', 'T');
S('terrarium', 'solsten', $t('Solsten'), 'sten', { platt: 1, c: 0xa89888 }, 8, 'sova', 'TB', { topp: 6 });
S('terrarium', 'klattergren', $t('Klättergren'), 'gren', { c: 0x9a6a40 }, 12, 'klattra', 'TC', { topp: 14 });
S('terrarium', 'halvstock', $t('Barkgömsle'), 'halvstock', { mossa: 1 }, 10, 'gomma', 'TG');
S('terrarium', 'kaktus', $t('Kaktus'), 'vaxt', { typ: 'kaktus', c: 0xd89a5a }, 10, 'pynt', 'TA');
S('terrarium', 'damm', $t('Liten damm'), 'damm', { nackros: 1 }, 18, 'bada', 'TB', { platt: true });
S('terrarium', 'vattenfall', $t('Vattenfall'), 'vattenfall', {}, 35, 'dricka', 'TB');
S('terrarium', 'bambu', $t('Bambu'), 'bambu', {}, 14, 'pynt', 'TC');
S('terrarium', 'stenhog', $t('Stenhög'), 'stenhog', {}, 8, 'klattra', 'TG', { topp: 8 });
S('terrarium', 'tempel', $t('Tempelruin'), 'tempel', {}, 28, 'gomma', 'T');
S('terrarium', 'mossa', $t('Mosskudde'), 'mossa', {}, 5, 'sova', 'TG', { platt: true });
S('terrarium', 'sandsten', $t('Sandsten'), 'sten', { c: 0xd8b078 }, 6, 'pynt', 'T');
S('terrarium', 'stenskal', $t('Stenskål'), 'skal', { c: STEN, i: VATTEN }, 8, 'dricka', 'TB');
S('terrarium', 'insektsskal', $t('Insektsskål'), 'skal', { c: 0x9a6a40, i: 0x4a3424 }, 8, 'ata', 'T');
S('terrarium', 'djungelgren', $t('Djungelgren'), 'gren', { lov: 1, c: 0x6b4426 }, 14, 'klattra', 'TC', { topp: 14 });
S('terrarium', 'svamp', $t('Flugsvamp'), 'svamp', {}, 7, 'pynt', 'TG');
S('terrarium', 'kranie', $t('Ökenskalle'), 'skalle', {}, 8, 'gomma', 'T');
// ---- GÅRD OCH SKOG (S stora, B baddjur, C klättrare)
S('gard', 'hobal', $t('Höbal'), 'hobal', {}, 10, 'klattra', 'SGH', { topp: 12 });
S('gard', 'halmbadd', $t('Halmbädd'), 'halm', {}, 10, 'sova', 'SBCG', { platt: true });
S('gard', 'lerpol', $t('Lerpöl'), 'lerpol', {}, 15, 'bada', 'S', { platt: true });
S('gard', 'stordamm', $t('Stor damm'), 'damm', { c: 0x7a8a72 }, 45, 'bada', 'SB', { w: 44, h: 15, platt: true });
S('gard', 'stock', $t('Mossig stock'), 'stock', { mossa: 1 }, 14, 'klattra', 'BCGT', { topp: 8 });
S('gard', 'stubbe', $t('Stubbe'), 'stubbe', {}, 8, 'klattra', 'SBCG', { topp: 9 });
S('gard', 'baverhydda', $t('Bäverhydda'), 'hydda', {}, 40, 'gomma', 'B');
S('gard', 'isflak', $t('Isflak'), 'isflak', {}, 15, 'sova', 'B', { topp: 6 });
S('gard', 'isiglo', $t('Iglo'), 'isiglo', {}, 40, 'gomma', 'BS');
S('gard', 'fiskhink', $t('Hink med fisk'), 'hink', { fisk: 1 }, 10, 'ata', 'B');
S('gard', 'vattenhink', $t('Vattenhink'), 'hink', {}, 8, 'dricka', 'SB');
S('gard', 'rutschkana', $t('Rutschkana'), 'rutschkana', { c: 0x4ab8e8 }, 55, 'leka', 'BC', { topp: 20 });
S('gard', 'eukalyptus', $t('Eukalyptusträd'), 'trad', { c: 0x8ab8a0, bark: 0xc8c0b0 }, 50, 'klattra', 'C', { topp: 24 });
S('gard', 'klattertrad', $t('Klätterträd'), 'trad', { plattform: 1 }, 60, 'klattra', 'CK', { topp: 20 });
S('gard', 'appeltrad', $t('Äppelträd'), 'trad', { frukt: ROD }, 45, 'ata', 'SC', { topp: 24 });
S('gard', 'bambukruka', $t('Bambukruka'), 'bambu', { c: 0xc86a48 }, 16, 'ata', 'C');
S('gard', 'dackgunga', $t('Däckgunga'), 'dackgunga', {}, 35, 'leka', 'C', { topp: 9 });
S('gard', 'appelkorg', $t('Äppelkorg'), 'korg', {}, 9, 'ata', 'SC');
S('gard', 'morotskorg', $t('Morotskorg'), 'korg', { c: ORA }, 9, 'ata', 'SG');
S('gard', 'saltsten', $t('Saltsten'), 'saltsten', {}, 8, 'ata', 'S');
S('gard', 'foderhack', $t('Foderhäck'), 'foderhack', {}, 22, 'ata', 'S');
S('gard', 'staket', $t('Vitt staket'), 'staket', {}, 8, 'pynt', 'SBH');
S('gard', 'vattenho', $t('Vattenho'), 'ho', {}, 16, 'dricka', 'SBH');
S('gard', 'skjul', $t('Rött skjul'), 'skjul', {}, 75, 'gomma', 'S');
S('gard', 'tvattbalja', $t('Tvättbalja'), 'balja', {}, 16, 'bada', 'CB');
S('gard', 'lovhog', $t('Lövhög'), 'lovhog', {}, 6, 'hoppa', 'SBCGH', { platt: true });
S('gard', 'snogubbe', $t('Snögubbe'), 'snogubbe', {}, 14, 'leka', 'SB');
S('gard', 'grotta', $t('Berggrotta'), 'stengrotta', { c: 0x7a7a82 }, 30, 'gomma', 'BCH', { w: 18, h: 11 });
S('gard', 'gran', $t('Gran i kruka'), 'trad', { c: GRN2, typ: 'gran' }, 35, 'pynt', 'SBC');

// fler saker (Carl 2026-12-02: "dubblera antalet saker du kan köpa … många fler, inte fler av samma sak")
for (const [F2, L2] of [[FORMER_A, SAKER_A], [FORMER_B, SAKER_B], [FORMER_C, SAKER_C], [FORMER_D, SAKER_D], [FORMER_E, SAKER_E], [FORMER_F, SAKER_F], [FORMER_G, SAKER_G], [FORMER_H, SAKER_H], [FORMER_HJ, SAKER_HJ]]) {
  for (const k of Object.keys(F2)) { if (FORMER[k]) throw new Error('dubbel form: ' + k); FORMER[k] = F2[k]; }
  for (const rad of L2) S(...rad);
}

// 🥟 DUMPLINGS OCH SQUISHYS (Carl 2026-12-02: "ge djuret också tillgång till dumplings och squishys i djuraffären"):
// samma leksaker som i leksaksaffären i stan (js/data/toys.js). Bilden kommer därifrån, och när ett djur leker med
// en squishy kläms den ihop (bildruta 1).
FORMER.toy = [18, 13, () => {}, { fr: 2 }];
for (const T of TOYS) {
  if (T.kategori !== 'squishy' && T.kategori !== 'plysch') continue;
  S('mys', 'sq_' + T.id.replace(/-/g, '_'), toyNamn(T), 'toy', {}, Math.max(8, Math.round(T.pris / 4)), T.grupp === 'korg' ? 'gomma' : T.kategori === 'plysch' ? 'sova' : 'leka', 'A', { w: T.bw + 4, h: T.bh + 5, toy: T.id });
}

for (const s of LISTA) {
  const F = FORMER[s.form];
  if (!F) throw new Error('okänd form: ' + s.form);
  s.w ??= F[0]; s.h ??= F[1];
  s.fr = F[3]?.fr || 1; s.kar = !!F[3]?.kar; s.vagg = !!F[3]?.vagg; s.platt = !!s.platt;
}
export const SAKER = Object.fromEntries(LISTA.map((s) => [s.id, s]));
export const SAK_LISTA = LISTA;
if (Object.keys(SAKER).length !== LISTA.length) throw new Error('dubbla sak-id:n');
export const sakAv = (id) => SAKER[id] || null;
export const sakerI = (avd) => LISTA.filter((s) => s.avd === avd);
// passar saken arten? (fisken använder bara V-saker; landdjur A-saker och sina egna grupper)
export function passar(sak, species) {
  const g = ART_GRUPP[species] || '';
  if (g.includes('V')) return sak.grupper.includes('V');
  if (sak.i === 'V') return false;
  if (sak.grupper.includes('A')) return true;
  for (const ch of g) if (sak.grupper.includes(ch)) return true;
  return false;
}
export const sakerFor = (species) => LISTA.filter((s) => passar(s, species));
// det hem arten behöver (gratis första gången): id på minsta karet
export const HEM_SAK = { gnagarbur: 'bur_liten', fagelbur: 'fagelbur', akvarium: 'akvarium_litet', terrarium: 'terrarium_litet' };
// karets insida, räknat från sakens fot (x mitt, y nederkant): { x0, x1, golv (pixlar över foten), tak }
export function karInre(sak) {
  const st = sak.form === 'bur' ? 6 : sak.form === 'fagelbur' ? 16 : (sak.o.stall ?? 9);
  return { x0: -(sak.w >> 1) + 4, x1: (sak.w >> 1) - 4, golv: st + (sak.form === 'bur' || sak.form === 'fagelbur' ? 1 : 2), tak: sak.h - 5 };
}

// ---------------------------------------------------------------- bilderna (cache per sak, bildruta och lager)
const CACHE = new Map();
export function sakBild(id, f = 0, lager = '') {
  const s = SAKER[id]; if (!s) return null;
  const fr = f % s.fr, k = id + ':' + fr + ':' + lager;
  let cv = CACHE.get(k);
  if (!cv && s.toy) {   // (leksakens egen bild, med foten mitt i nederkanten; bildruta 1 = klämd)
    const T = toyFrame(s.toy, fr ? 4 : 0);
    cv = document.createElement('canvas'); cv.width = s.w + 2; cv.height = s.h + 2;
    if (T) cv.getContext('2d').drawImage(T.c, (s.w >> 1) + 1 + T.x0, s.h - 1 + T.y0);
    CACHE.set(k, cv);
  }
  if (!cv) {
    const D = new Duk(s.w + 2, s.h + 2), F = FORMER[s.form];
    // (formen målar i en ruta w×h; duken har en pixels marginal åt kanten)
    const I = new Duk(s.w, s.h); F[2](I, s.o, fr, lager || (s.kar ? 'bak' : ''), s.w, s.h);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = I.c[y * s.w + x]; if (v >= 0) D.p(x + 1, y + 1, v, I.a[y * s.w + x]); }
    D.klar(!(s.platt && s.form !== 'pool') && lager !== 'fram');
    cv = D.canvas(); CACHE.set(k, cv);
  }
  return cv;
}
// rita saken med foten i (x, y) – x mitten, y nederkanten
export function drawSak(ctx, id, x, y, f = 0, lager = '') {
  const s = SAKER[id], cv = sakBild(id, f, lager); if (!cv) return;
  ctx.drawImage(cv, Math.round(x) - (s.w >> 1) - 1, Math.round(y) - s.h - 1);
}
// hela saken i ett svep (kar: bak + fram) – till hyllor, lådan och ikoner
export function drawSakHel(ctx, id, x, y, f = 0) {
  const s = SAKER[id]; if (!s) return;
  if (s.kar) { drawSak(ctx, id, x, y, f, 'bak'); drawSak(ctx, id, x, y, f, 'fram'); } else drawSak(ctx, id, x, y, f);
}
// ikon som <canvas> till DOM-rutor (skalad med heltal så att den ryms i px×px)
export function sakIkon(id, px = 48) {
  const s = SAKER[id]; if (!s) return null;
  const sc = Math.max(1, Math.floor(px / Math.max(s.w + 2, s.h + 2)));
  const cv = document.createElement('canvas'); cv.width = (s.w + 2) * sc; cv.height = (s.h + 2) * sc;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  const lager = s.kar ? ['bak', 'fram'] : [''];
  for (const l of lager) x.drawImage(sakBild(id, 0, l), 0, 0, cv.width, cv.height);
  cv.style.imageRendering = 'pixelated';
  return cv;
}
