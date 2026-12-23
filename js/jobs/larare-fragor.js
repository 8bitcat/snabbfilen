// Elevernas frågor på lärarjobbet (js/jobs/jobb-larare.js): räknetal, klockan, hur många, vad kommer sen och
// allmänbildning för alla åldrar. nyFraga(rnd, niva, sedda) → { typ, q, svar: [3 st], ratt (index), bild }.
// Svaren är texter eller { figur, farg } (mönstren). De flesta frågorna har siffror som svar, så de är lika på alla språk.
import { rakna, nara, blanda } from '../core/larare.js';
import { $t } from '../core/i18n.js';

const GRON = $t('GRÖN'), LILA = $t('LILA'), ORANGE = $t('ORANGE'), GUL = $t('GUL'), BLA = $t('BLÅ'), ROD = $t('RÖD');
// [fråga, rätt svar, fel, fel]
export const KUNSKAP = [
  [$t('Hur många ben har en spindel?'), '8', '6', '4'],
  [$t('Hur många ben har en myra?'), '6', '8', '4'],
  [$t('Hur många armar har en bläckfisk?'), '8', '5', '10'],
  [$t('Hur många dagar är det på en vecka?'), '7', '5', '10'],
  [$t('Hur många månader har ett år?'), '12', '10', '7'],
  [$t('Hur många minuter är en timme?'), '60', '100', '24'],
  [$t('Hur många timmar har ett dygn?'), '24', '12', '60'],
  [$t('Hur många hörn har en triangel?'), '3', '4', '5'],
  [$t('Hur många planeter har solsystemet?'), '8', '12', '5'],
  [$t('Hur många hjul har två cyklar?'), '4', '2', '6'],
  [$t('Hur många år är ett sekel?'), '100', '10', '1000'],
  [$t('Vad blir blått och gult ihop?'), GRON, LILA, ORANGE],
  [$t('Vad blir rött och gult ihop?'), ORANGE, GRON, LILA],
  [$t('Vad blir rött och blått ihop?'), LILA, ORANGE, GRON],
  [$t('Vilken färg har en mogen banan?'), GUL, BLA, ROD],
  [$t('Vilken planet bor vi på?'), $t('JORDEN'), $t('MARS'), $t('SATURNUS')],
  [$t('Vad är störst?'), $t('ELEFANTEN'), $t('MUSEN'), $t('KATTEN')],
  [$t('Vad blir vatten när det fryser?'), $t('IS'), $t('ÅNGA'), $t('SAND')],
  [$t('Vem gör honung?'), $t('BIET'), $t('MYRAN'), $t('KATTEN')],
  [$t('Vad kommer efter vintern?'), $t('VÅREN'), $t('HÖSTEN'), $t('SOMMAREN')],
];
export const FIGURER = ['stjarna', 'hjarta', 'blomma', 'fisk', 'mane', 'glad'];
export const FARGER = ['rod', 'bla', 'gul', 'gron'];
const val = (rnd, a) => a[Math.floor(rnd() * a.length)];
const klockslag = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

const TYPER = {
  tal(rnd, niva) { const r = rakna(rnd, niva); return { q: `${r.text} = ?`, ok: String(r.s), fel: nara(rnd, r.s).map(String) }; },
  kunskap(rnd, niva, sedda) {
    let i, n = 0; do i = Math.floor(rnd() * KUNSKAP.length); while (sedda.has('k' + i) && ++n < 60); sedda.add('k' + i);
    const [q, ok, ...fel] = KUNSKAP[i]; return { q, ok, fel };
  },
  klocka(rnd, niva) {
    const h = 1 + Math.floor(rnd() * 12), m = niva <= 1 ? val(rnd, [0, 30]) : val(rnd, [0, 15, 30, 45]);
    const h2 = (h % 12) + 1, h3 = ((h + 3) % 12) + 1;
    return { q: $t('Vad är klockan?'), ok: klockslag(h, m), fel: [klockslag(h2, m), klockslag(h3, m ? 0 : 30)], bild: { typ: 'klocka', h, m } };
  },
  antal(rnd, niva) {
    const n = 4 + Math.floor(rnd() * (niva <= 1 ? 5 : 8)), figur = val(rnd, FIGURER), farg = val(rnd, FARGER);
    return { q: $t('Hur många ser du?'), ok: String(n), fel: nara(rnd, n).map(String), bild: { typ: 'antal', n, figur, farg } };
  },
  monster(rnd) {
    const [a, b, c] = blanda(rnd, FIGURER), fa = val(rnd, FARGER), fb = val(rnd, FARGER), fc = val(rnd, FARGER);
    const A = { figur: a, farg: fa }, B = { figur: b, farg: fb }, C = { figur: c, farg: fc };
    const [serie, ok, fel] = val(rnd, [[[A, B, A, B], A, [B, C]], [[A, A, B, A, A], B, [A, C]], [[A, B, C, A, B], C, [A, B]]]);
    return { q: $t('Vad kommer sen?'), ok, fel, bild: { typ: 'monster', serie } };
  },
};
export const FRAGETYPER = Object.keys(TYPER);
export function nyFraga(rnd, niva = 1, sedda = new Set(), typ = null) {
  const t = TYPER[typ] ? typ : val(rnd, ['tal', 'tal', 'kunskap', 'kunskap', 'klocka', 'antal', 'monster']);
  const f = TYPER[t](rnd, niva, sedda), svar = blanda(rnd, [f.ok, ...f.fel]);
  return { typ: t, q: f.q, svar, ratt: svar.indexOf(f.ok), bild: f.bild || null };
}
