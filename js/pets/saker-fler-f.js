// 🚂 PET MODE – tågbanan: den färdiga ovalen, räls att bygga med, lok, vagnar, tunnel och station.
// Hur tågen går står i js/pets/petmode-tag.js. Formerna och raderna läggs in i katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { mix, mul, lov, VIT, SV, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, STEN, STEN2, METALL, GULD } from './petmode-duk.js';

const hjul = (D, x, y) => { D.e(x, y, 1.6, 1.6, SV); D.p(x, y, GULD); };
export const FORMER_F = {
  // rak rälsbit (i rummet ritas biten efter sina grannar – se ralsBild)
  f_rals: [24, 12, (D) => { for (let x = 1; x < 24; x += 4) D.r(x, 2, 2, 8, 0x7a4f2c); D.r(0, 3, 24, 1, 0xd8dce4); D.r(0, 8, 24, 1, 0xa4aab4); }],
  // den färdiga ovalen
  f_tagbana: [92, 30, (D) => {
    const cx = 45.5, cy = 14.5;
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); D.l(cx + c * 36, cy + s * 7.4, cx + c * 45, cy + s * 14, 0x7a4f2c); }
    for (let i = 0; i < 720; i++) { const a = i / 720 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); D.p(cx + c * 43.5, cy + s * 13, s < 0 ? 0xd8dce4 : 0xa4aab4); D.p(cx + c * 37.5, cy + s * 8.4, s < 0 ? 0xd8dce4 : 0xa4aab4); }
    D.e(cx, cy, 20, 4, 0x8cc878); for (const [x, y, c] of [[-12, -1, ROD], [-3, 1, GUL], [6, -1, VIT], [13, 1, 0xe88ab0]]) D.p(cx + x, cy + y, c);
  }],
  // loket (nosen åt höger)
  f_lok: [18, 14, (D, o) => {
    const c = o.c ?? ROD;
    D.r(1, 2, 7, 9, mul(c, 0.86)); D.r(0, 1, 9, 1, SV); D.r(3, 4, 3, 3, 0xbfe3f5); D.p(3, 4, VIT);
    D.r(8, 6, 9, 5, c); D.r(8, 8, 9, 1, GULD); D.r(13, 2, 2, 4, SV); D.r(12, 1, 4, 1, SV); D.r(10, 4, 2, 2, GULD);
    D.p(17, 7, GUL); D.r(1, 11, 17, 1, SV); D.tri(15, 11, 17, 11, 17, 13, GRA2);
    hjul(D, 4, 12); hjul(D, 9, 12); hjul(D, 14, 12);
  }],
  // öppen vagn
  f_vagn: [16, 9, (D, o) => {
    const c = o.c ?? ROD;
    D.r(1, 2, 14, 5, c); D.r(1, 2, 14, 1, mix(c, 0xffffff, 0.45)); D.r(2, 3, 12, 1, mul(c, 0.6)); D.r(4, 4, 1, 3, mul(c, 0.8)); D.r(8, 4, 1, 3, mul(c, 0.8)); D.r(11, 4, 1, 3, mul(c, 0.8));
    D.p(0, 5, SV); D.p(15, 5, SV); hjul(D, 4, 7); hjul(D, 11, 7);
  }],
  // kartong med räls (och ett lok på bilden om det är ett tågset)
  f_tagpaket: [22, 15, (D, o) => {
    const c = o.c ?? 0xc89a5a;
    D.r(0, 3, 22, 12, c); D.r(0, 3, 22, 2, mix(c, 0xffffff, 0.3)); D.r(10, 3, 2, 12, mul(c, 0.8)); D.r(2, 6, 18, 7, VIT);
    if (o.lok) { D.r(4, 8, 4, 3, ROD); D.r(8, 9, 5, 2, ROD); D.r(11, 7, 1, 2, SV); D.p(5, 11, SV); D.p(8, 11, SV); D.p(11, 11, SV); D.r(14, 9, 4, 2, BLA); D.p(15, 11, SV); D.p(17, 11, SV); D.r(3, 12, 16, 1, GRA); }
    else { for (let x = 4; x < 18; x += 3) D.r(x, 7, 1, 5, 0x7a4f2c); D.r(3, 8, 16, 1, GRA2); D.r(3, 10, 16, 1, GRA2); }
    D.r(8, 0, 6, 3, GUL); D.r(10, 0, 2, 3, mul(GUL, 0.8));
  }],
  // bergtunnel som tåget (och djuren) kan gömma sig i
  f_tunnel: [30, 21, (D) => {
    D.e(14.5, 13, 14.5, 12, STEN); D.del(0, 21, 30, 6); D.r(0, 19, 30, 2, STEN2);
    D.e(14.5, 15, 8, 8.5, 0x2a1c18); D.r(7, 15, 16, 6, 0x2a1c18);
    for (const [x, y] of [[4, 9], [24, 8], [9, 3], [20, 4], [26, 14], [3, 15]]) D.p(x, y, STEN2);
    lov(D, 8, 2, GRN); lov(D, 15, 1, GRN); lov(D, 22, 3, GRN); D.p(12, 0, 0xe88ab0); D.p(19, 1, GUL);
  }],
  // liten station med perrong och klocka
  f_station: [28, 25, (D) => {
    D.r(4, 10, 20, 12, 0xf0e0b0); D.tri(1, 10, 26, 10, 13, 2, ROD); D.tri(2, 10, 27, 10, 14, 2, ROD); D.r(1, 10, 26, 1, mul(ROD, 0.75));
    D.r(12, 14, 5, 8, TRA2); D.p(15, 18, GULD); D.r(6, 13, 4, 4, 0xbfe3f5); D.r(19, 13, 4, 4, 0xbfe3f5); D.r(8, 13, 1, 4, VIT); D.r(21, 13, 1, 4, VIT);
    D.e(14, 7, 2, 2, VIT); D.p(14, 7, SV); D.p(14, 6, SV); D.p(15, 7, SV);
    D.r(0, 22, 28, 3, GRA); D.r(0, 22, 28, 1, GUL); D.r(1, 17, 1, 5, TRA3); D.r(0, 15, 3, 2, GRN);
  }],
  // signal med bom
  f_signal: [9, 20, (D, o, f) => {
    D.r(4, 4, 1, 15, GRA2); D.r(2, 18, 5, 2, SV); D.r(2, 0, 5, 9, SV); D.e(4, 2, 1.2, 1.2, f ? ROD : mul(ROD, 0.4)); D.e(4, 6, 1.2, 1.2, f ? mul(GRN, 0.4) : GRN);
    D.r(5, 12, 4, 1, VIT); D.p(6, 12, ROD); D.p(8, 12, ROD);
  }, { fr: 2 }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra]   (ger = det som faktiskt hamnar i lådan när man köper paketet)
export const SAKER_F = [
  ['alla', 'tagbana', $t('Tågbana'), 'f_tagbana', {}, 60, 'aka', 'A', { platt: true }],
  ['alla', 'tagset', $t('Tågset'), 'f_tagpaket', { lok: 1 }, 55, 'pynt', 'A', { ger: [['rals', 12], ['lok', 1], ['tagvagn', 1]] }],
  ['alla', 'ralspaket', $t('Rälspaket'), 'f_tagpaket', { c: 0x9ab8d8 }, 15, 'pynt', 'A', { ger: [['rals', 8]] }],
  ['alla', 'rals', $t('Räls'), 'f_rals', {}, 3, 'aka', 'A', { platt: true }],
  ['alla', 'lok', $t('Lok'), 'f_lok', {}, 30, 'aka', 'A'],
  ['alla', 'tagvagn', $t('Röd tågvagn'), 'f_vagn', { c: ROD }, 14, 'aka', 'A'],
  ['alla', 'tagvagn_bla', $t('Blå tågvagn'), 'f_vagn', { c: BLA }, 14, 'aka', 'A'],
  ['alla', 'tagvagn_gul', $t('Gul tågvagn'), 'f_vagn', { c: GUL }, 14, 'aka', 'A'],
  ['alla', 'tagtunnel', $t('Tågtunnel'), 'f_tunnel', {}, 22, 'gomma', 'A'],
  ['alla', 'tagstation', $t('Station'), 'f_station', {}, 28, 'pynt', 'A'],
  ['alla', 'tagsignal', $t('Tågsignal'), 'f_signal', {}, 12, 'pynt', 'A'],
];
