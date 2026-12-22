// 🐴 PET MODE – sakerna till de engångsköpta djuren (apprapportens s8, js/pets/kopdjur.js): ponnystallet, hoppbommarna
// och morotshinken till ponnyn, maskrosängen till blomstersköldpaddan. De följer med köpet och går också att köpa för
// hjärtan i djuraffären (Gård och skog, Terrarium), eftersom de passar fler djur. Formerna och raderna läggs in i
// katalogen av js/pets/petmode-saker.js.
import { $t } from '../core/i18n.js';
import { mix, mul, VIT, SV, TRA, TRA2, TRA3, GRA, GRA2, ROD, BLA, GUL, GRN, GRN2, ORA, HALM } from './petmode-duk.js';

export const FORMER_H = {
  // ponnystallet: plankväggar, rött sadeltak, halvdörr med kryss, hö i luckan och en hästsko över dörren
  h_ponnystall: [40, 30, (D, o) => {
    const c = o.c ?? TRA, tak = o.tak ?? ROD;
    D.r(2, 11, 36, 19, c);
    for (let x = 5; x < 38; x += 4) D.r(x, 11, 1, 19, mul(c, 0.8));
    D.r(2, 28, 36, 2, mul(c, 0.7));
    D.tri(0, 12, 20, 1, 39, 12, tak);
    for (let x = 0; x < 40; x++) { const y = Math.round(12 - Math.min(x, 39 - x) * 0.55); D.p(x, y, mix(tak, 0xffffff, 0.35)); }
    D.r(0, 12, 40, 2, mul(tak, 0.7));
    D.e(20, 7, 2, 2, mul(tak, 0.55)); D.p(20, 7, 0x2a1c18);                   // ventilen i gaveln
    D.r(12, 15, 16, 15, TRA3); D.r(13, 16, 14, 14, 0x2a1c18);                 // dörrkarmen och mörkret inne
    D.r(15, 19, 6, 2, HALM); D.p(16, 18, HALM); D.p(19, 18, mul(HALM, 0.85));  // hö i luckan
    D.r(13, 22, 14, 8, mul(c, 1.08)); D.l(13, 22, 26, 29, mul(c, 0.7)); D.l(26, 22, 13, 29, mul(c, 0.7)); D.r(13, 22, 14, 1, mul(c, 1.25));
    D.p(25, 25, GRA);                                                          // haspen
    D.p(18, 13, GRA); D.p(18, 14, GRA2); D.p(19, 14, GRA2); D.p(20, 14, GRA2); D.p(21, 14, GRA2); D.p(21, 13, GRA);   // hästskon
  }],
  // hoppbommar: två kryssbockar med en randig bom, och en bom på marken
  h_hoppbom: [28, 12, (D, o) => {
    const c = o.c ?? ROD, c2 = o.c2 ?? BLA;
    for (const x of [3, 24]) { D.l(x - 2, 11, x + 2, 3, TRA2); D.l(x + 2, 11, x - 2, 3, TRA2); }
    for (let x = 1; x < 27; x++) D.r(x, 4, 1, 2, Math.floor((x - 1) / 4) % 2 ? VIT : c);
    for (let x = 6; x < 22; x++) D.p(x, 10, Math.floor(x / 4) % 2 ? VIT : c2);
  }],
  // morotshink: en zinkhink full med morötter
  h_morotshink: [11, 12, (D) => {
    for (const [x, h] of [[2, 4], [4, 5], [6, 3], [8, 4]]) { D.r(x, 5 - h + 2, 1, h, GRN); D.p(x + (x % 4 ? 1 : -1), 6 - h + 2, GRN2); }
    for (const x of [2, 4, 6, 8]) { D.r(x - 1 + (x % 4 ? 0 : 1), 6, 2, 2, ORA); }
    D.r(1, 7, 9, 5, GRA); D.r(0, 7, 11, 1, mix(GRA, 0xffffff, 0.4)); D.r(2, 8, 1, 3, mix(GRA, 0xffffff, 0.3)); D.r(1, 11, 9, 1, GRA2);
    D.p(0, 6, GRA2); D.p(10, 6, GRA2); D.r(1, 5, 1, 1, GRA2); D.r(9, 5, 1, 1, GRA2);
  }],
  // maskrosäng: en tuva gräs med maskrosor och två bollar att blåsa på
  h_maskrosor: [20, 8, (D) => {
    D.e(9.5, 5, 9.5, 2.6, GRN); D.e(9, 4.4, 7, 1.6, mix(GRN, 0xffffff, 0.15));
    for (let x = 1; x < 19; x += 2) D.p(x, 3 + (x % 3 === 0 ? 0 : 1), GRN2);
    for (const [x, y] of [[4, 3], [9, 2], [14, 3], [7, 5], [12, 5]]) { D.e(x, y, 1.2, 1.0, GUL); D.p(x, y, mix(GUL, ORA, 0.4)); }
    for (const [x, y] of [[17, 2], [2, 2]]) { D.p(x, y + 1, GRN2); D.e(x, y - 1, 1.4, 1.4, VIT); D.p(x, y - 1, mix(VIT, SV, 0.15)); }
  }],
};
// [avdelning, id, namn, form, o, pris (hjärtan), bruk, grupper, extra]
export const SAKER_H = [
  ['gard', 'ponnystall', $t('Ponnystall'), 'h_ponnystall', {}, 70, 'gomma', 'S', { hus: true }],   // (hus: kar som flyttar in ställs inte framför det – petmode-lager.js)
  ['gard', 'hoppbom', $t('Hoppbommar'), 'h_hoppbom', {}, 24, 'hoppa', 'SH'],
  ['gard', 'morotshink', $t('Morotshink'), 'h_morotshink', {}, 9, 'ata', 'SG'],
  ['terrarium', 'maskrosor', $t('Maskrosäng'), 'h_maskrosor', {}, 8, 'ata', 'TBG', { platt: true }],
];
