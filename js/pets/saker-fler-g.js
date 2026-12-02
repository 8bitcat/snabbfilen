// 🛝 PET MODE – LEKPLATSEN (Carl 2026-12-02: "lekparksgrejer: rutschkana, gungbräda, liten fontän att tvätta sig i
// och gungställning, massa saker som finns på en lekplats"). Sakerna med `lek` har en egen rörelse när djuret
// använder dem (js/scenes/petmode.js lekRorelse), och de med `vaga` måste djuret först våga: man peppar det.
import { $t } from '../core/i18n.js';
import { mix, mul, lov, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ROSA, LILA, TURK, ORA, VATTEN, STEN, STEN2, METALL } from './petmode-duk.js';

export const FORMER_G = {
  // gungställning: tre bildrutor – sitsen bak, mitt och fram
  g_gunga: [30, 30, (D, o, f) => {
    const c = o.c ?? BLA, dx = (f - 1) * 6;
    D.t(2, 29, 7, 2, c); D.t(26, 29, 21, 2, c); D.t(11, 29, 8, 2, mul(c, 0.8)); D.t(17, 29, 20, 2, mul(c, 0.8)); D.r(6, 1, 18, 2, mul(c, 1.15));
    D.l(12, 3, 12 + dx, 21, GRA2); D.l(17, 3, 17 + dx, 21, GRA2); D.r(10 + dx, 21, 10, 2, o.c2 ?? ROD);
  }, { fr: 3 }],
  // rutschkana med stege
  g_rutsch: [36, 27, (D, o) => {
    const c = o.c ?? GUL;
    D.r(3, 7, 1, 20, GRA2); D.r(8, 7, 1, 20, GRA2); for (let y = 10; y < 26; y += 4) D.r(3, y, 6, 1, GRA);
    D.r(2, 6, 11, 2, ROD); D.r(2, 1, 1, 5, ROD); D.r(12, 1, 1, 5, ROD); D.r(2, 1, 11, 1, ROD);
    for (let i = 0; i < 4; i++) D.l(12, 7 + i, 33, 22 + i, i === 0 ? mix(c, 0xffffff, 0.5) : i === 3 ? mul(c, 0.75) : c);
    D.r(31, 24, 5, 2, c); D.r(20, 16, 1, 11, GRA2); D.r(13, 9, 1, 18, GRA2);
  }],
  // gungbräda: två bildrutor – vänster sida uppe, vänster sida nere
  g_vipp: [32, 13, (D, o, f) => {
    const c = o.c ?? GRN, y0 = f ? 9 : 3, y1 = f ? 3 : 9;
    D.tri(12, 12, 19, 12, 15, 6, GRA2); D.tri(13, 12, 20, 12, 16, 6, GRA2);
    D.t(1, y0, 30, y1, c); D.l(1, y0 + 1, 30, y1 + 1, mul(c, 0.75));
    D.r(5, y0 - 3 + (f ? -1 : 1), 1, 3, ROD); D.r(26, y1 - 3 + (f ? 1 : -1), 1, 3, ROD); D.p(1, y0 - 1, GUL); D.p(30, y1 - 1, GUL);
  }, { fr: 2 }],
  // karusell: snurrskiva med handtag
  g_karusell: [26, 17, (D, o, f) => {
    const c = o.c ?? ROD;
    D.e(12.5, 13, 12.5, 3.2, c); D.e(12.5, 12.4, 10, 2, mix(c, 0xffffff, 0.35)); D.r(12, 3, 2, 10, GRA2); D.tri(8, 4, 17, 4, 12, 0, GUL); D.tri(9, 4, 18, 4, 13, 0, GUL);
    for (const x of f ? [4, 12, 21] : [8, 17]) { D.r(x, 7, 1, 6, BLA); D.r(x - 1, 7, 3, 1, BLA); }
    for (let x = f ? 2 : 5; x < 24; x += 6) D.p(x, 14, VIT);
  }, { fr: 2 }],
  // fjädergunga: en liten häst på en fjäder
  g_fjader: [15, 15, (D, o, f) => {
    const c = o.c ?? ORA, k = f ? 1 : 0;
    D.r(4, 13, 7, 2, GRA2); for (let y = 9 + k; y < 13; y += 2) { D.r(5, y, 5, 1, GRA); D.p(5 + ((y + k) & 1) * 4, y + 1, GRA); }
    D.rr(2 - k, 5 + k, 11, 4, c); D.r(10 - k, 2 + k, 3, 4, c); D.r(12 - k, 2 + k, 2, 2, c); D.p(13 - k, 2 + k, SV); D.r(9 - k, 3 + k, 3, 1, VIT); D.r(1 - k, 4 + k, 2, 3, mul(c, 0.7)); D.r(6 - k, 4 + k, 3, 1, ROD);
  }, { fr: 2 }],
  // liten fontän att tvätta sig i (två bildrutor vatten)
  g_fontan: [20, 17, (D, o, f) => {
    const c = o.c ?? STEN;
    D.rr(0, 11, 20, 6, c); D.r(1, 10, 18, 2, mul(c, 1.2)); D.r(2, 10, 16, 2, VATTEN); D.r(9, 5, 2, 6, mul(c, 0.9)); D.r(8, 4, 4, 1, mul(c, 1.2));
    for (const s of [-1, 1]) { const x = 10 + s * (f ? 5 : 4); D.l(10, 3, x, f ? 1 : 2, 0xd8f2ff); D.l(x, f ? 1 : 2, x + s * 2, 9, VATTEN); D.p(x + s * 3, 8 - f, 0xffffff); }
    D.p(10, f ? 0 : 1, 0xffffff); D.p(4 + f * 2, 10, 0xffffff); D.p(14 - f * 2, 10, 0xffffff);
  }, { fr: 2 }],
  // klätterställning med rep och utkik
  g_klatter: [32, 31, (D, o) => {
    const c = o.c ?? ROD;
    for (const x of [2, 15, 29]) D.r(x, 4, 2, 27, c);
    D.r(2, 8, 29, 2, GUL); D.r(2, 19, 15, 2, BLA); D.r(15, 14, 16, 2, GRN);
    for (let x = 18; x < 29; x += 3) D.l(x, 16, x, 30, TRA); for (let y = 19; y < 30; y += 4) D.r(17, y, 12, 1, TRA);
    D.tri(0, 5, 18, 5, 9, 0, mul(c, 0.8)); D.l(8, 21, 8, 29, TRA2); D.r(6, 29, 5, 1, TRA2);
  }],
  // lekstuga
  g_lekstuga: [27, 27, (D, o) => {
    const c = o.c ?? 0xf0d890;
    D.r(3, 11, 21, 16, c); for (let y = 14; y < 27; y += 4) D.r(3, y, 21, 1, mul(c, 0.86));
    D.tri(0, 12, 26, 12, 13, 1, o.c2 ?? TURK); D.tri(1, 12, 27, 12, 14, 1, o.c2 ?? TURK); D.r(0, 11, 27, 1, mul(o.c2 ?? TURK, 0.75));
    D.rr(10, 16, 7, 11, 0x2a1c18); D.r(4, 15, 4, 4, 0xbfe3f5); D.r(19, 15, 4, 4, 0xbfe3f5); D.r(4, 19, 4, 1, ROD); D.r(19, 19, 4, 1, ROD); D.p(5, 20, ROSA); D.p(21, 20, GUL);
  }],
  // klättervägg med grepp
  g_vagg: [20, 29, (D, o) => {
    const c = o.c ?? 0x9ab8d8;
    D.rr(1, 0, 18, 29, c); D.r(1, 27, 18, 2, mul(c, 0.75));
    for (const [x, y, k] of [[4, 4, ROD], [12, 6, GUL], [8, 10, GRN], [15, 12, LILA], [4, 15, ORA], [11, 17, ROD], [15, 21, GUL], [6, 22, BLA], [10, 25, GRN]]) D.e(x, y, 1.3, 1.1, k);
  }],
  // parkbänk
  g_bank: [24, 12, (D, o) => {
    const c = o.c ?? TRA;
    D.r(1, 1, 22, 2, c); D.r(1, 4, 22, 2, c); D.r(0, 7, 24, 2, mul(c, 1.1)); D.r(2, 0, 1, 12, SV); D.r(21, 0, 1, 12, SV); D.r(1, 9, 1, 3, SV); D.r(22, 9, 1, 3, SV);
  }],
  // hopphage ritad på marken
  g_hage: [34, 11, (D) => {
    for (const [x, y] of [[0, 3], [7, 3], [14, 0], [14, 6], [21, 3], [28, 0], [28, 6]]) { D.r(x, y, 6, 5, 0xd8d8d0); D.r(x + 1, y + 1, 4, 3, 0xb8b8b0); }
    D.p(3, 5, ROD); D.p(10, 5, BLA); D.p(17, 2, GUL); D.p(17, 8, GRN); D.p(24, 5, ROD);
  }],
  // krypröret
  g_ror: [28, 14, (D, o) => {
    const c = o.c ?? ORA;
    D.rr(2, 1, 24, 12, c); for (let x = 7; x < 24; x += 5) D.r(x, 1, 1, 12, mul(c, 0.8)); D.e(4, 7, 3.4, 5.4, 0x2a1c18); D.e(24.5, 7, 2.4, 5, mul(c, 0.6)); D.r(4, 2, 18, 1, mix(c, 0xffffff, 0.4));
  }],
};
// lek = rörelsen djuret får · vaga = djuret måste våga först (man peppar det) · topp = hur högt djuret sitter
export const SAKER_G = [
  ['lek', 'gungstallning', $t('Gungställning'), 'g_gunga', {}, 45, 'leka', 'A', { lek: 'gunga', vaga: true, topp: 8 }],
  ['lek', 'lekrutsch', $t('Stor rutschkana'), 'g_rutsch', {}, 50, 'leka', 'A', { lek: 'rutsch', vaga: true, topp: 20 }],
  ['lek', 'vippbrada', $t('Stor gungbräda'), 'g_vipp', {}, 30, 'leka', 'A', { lek: 'vipp', vaga: true, topp: 4 }],
  ['lek', 'lekkarusell', $t('Snurrkarusell'), 'g_karusell', {}, 40, 'leka', 'A', { lek: 'karusell', vaga: true, topp: 5 }],
  ['lek', 'fjadergunga', $t('Fjädergunga'), 'g_fjader', {}, 22, 'leka', 'A', { lek: 'fjader', vaga: true, topp: 9 }],
  ['lek', 'tvattfontan', $t('Tvättfontän'), 'g_fontan', {}, 28, 'bada', 'A', { lek: 'fontan' }],
  ['lek', 'klatterstallning', $t('Klätterställning'), 'g_klatter', {}, 55, 'klattra', 'A', { topp: 22 }],
  ['lek', 'lekstuga', $t('Lekstuga'), 'g_lekstuga', {}, 40, 'gomma', 'A'],
  ['lek', 'klattervagg', $t('Klättervägg'), 'g_vagg', {}, 32, 'klattra', 'A', { topp: 27 }],
  ['lek', 'parkbank', $t('Parkbänk'), 'g_bank', {}, 18, 'sova', 'A', { topp: 5 }],
  ['lek', 'hopphage', $t('Hopphage'), 'g_hage', {}, 8, 'hoppa', 'A', { platt: true }],
  ['lek', 'krypror', $t('Kryprör'), 'g_ror', {}, 20, 'gomma', 'A'],
  ['lek', 'gungstallning_rod', $t('Röd gungställning'), 'g_gunga', { c: ROD, c2: GUL }, 45, 'leka', 'A', { lek: 'gunga', vaga: true, topp: 8 }],
];
