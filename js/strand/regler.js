// 🏖️ PIXELSTRANDENS REGLER – det som sparas (g.strand), dagens snäckor, kioskens meny och betygen. Inget ritas här.
//   g.strand = { dag, tagna: [plats-index], snackor: { typ: antal }, samling, slott: { dag, del: [1–3 × 5] }, bast, volley }
// Belöningarna är små och har tak per dag (g.glad med nyckel), som på de andra platserna.
import { hash } from '../core/floor-pix.js';
import { SNACKPLATSER } from './karta.js';
import { $t } from '../core/i18n.js';

export const OPPET = [9, 21];                                                    // kiosken
export const SNACKOR = [                                                         // vikt = hur ofta den spolas upp
  { id: 'mussla', namn: $t('Hjärtmussla'), vikt: 30 }, { id: 'bla', namn: $t('Blåmussla'), vikt: 26 }, { id: 'strand', namn: $t('Strandsnäcka'), vikt: 20 },
  { id: 'horn', namn: $t('Tornsnäcka'), vikt: 12 }, { id: 'stjarna', namn: $t('Sjöstjärna'), vikt: 8 }, { id: 'parla', namn: $t('Pärlemorsnäcka'), vikt: 4 },
];
export const MENY = [
  { id: 'glass', icon: '🍦', namn: $t('Jordgubbsglass i strut'), pris: 20, hunger: 10, glad: 1, hand: 'glass' },
  { id: 'melon', icon: '🍉', namn: $t('En skiva vattenmelon'), pris: 12, hunger: 8, energi: 4, glad: 1, hand: 'melon' },
  { id: 'saft', icon: '🧃', namn: $t('Iskall hallonsaft'), pris: 14, hunger: 2, energi: 6, glad: 1 },
  { id: 'macka', icon: '🥪', namn: $t('Räkmacka med citron'), pris: 45, hunger: 34, glad: 1 },
];
export const DELAR = [                                                           // slottets fem byggsteg
  { id: 'mur', namn: $t('MUREN') }, { id: 'torn', namn: $t('TORNEN') }, { id: 'borg', namn: $t('BORGEN') }, { id: 'grav', namn: $t('VALLGRAVEN') }, { id: 'flagga', namn: $t('FLAGGAN') },
];
export const HOPP = [
  { id: 'bomb', icon: '💣', namn: $t('Bomben'), rad: $t('Knäna upp – störst plask vinner'), hojd: 26, tid: 0.95, plask: 1.7 },
  { id: 'svan', icon: '🦢', namn: $t('Svanhoppet'), rad: $t('Armarna ut och rakt ner i vattnet'), hojd: 34, tid: 1.1, plask: 0.7 },
  { id: 'salto', icon: '🤸', namn: $t('Saltot'), rad: $t('Ett helt varv i luften'), hojd: 44, tid: 1.3, plask: 1.1 },
];
export const VOLLEYSET = 3;                                                      // först till tre bollar

const heltal = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? Math.floor(+v) : a));
// läser in sparfilen tåligt: gamla sparfiler saknar fältet, trasiga värden rättas
export function stadaStrand(p) {
  const s = p && typeof p === 'object' && !Array.isArray(p) ? p : {}, snackor = {};
  for (const { id } of SNACKOR) { const n = heltal(s.snackor?.[id], 0, 999); if (n) snackor[id] = n; }
  const q = s.slott && typeof s.slott === 'object' ? s.slott : {};
  return {
    dag: heltal(s.dag, 0, 1e6), tagna: [...new Set((Array.isArray(s.tagna) ? s.tagna : []).map((i) => heltal(i, 0, SNACKPLATSER.length - 1)))],
    snackor, samling: s.samling === true, slott: { dag: heltal(q.dag, 0, 1e6), del: (Array.isArray(q.del) ? q.del : []).slice(0, DELAR.length).map((d) => heltal(d, 1, 3)) },
    bast: heltal(s.bast, 0, DELAR.length * 3), volley: heltal(s.volley, 0, 9999),
  };
}
export function strandOf(g) {
  if (!g.strand) g.strand = stadaStrand(null);
  if (g.strand.dag !== g.day) { g.strand.dag = g.day; g.strand.tagna = []; }     // nya snäckor varje morgon
  if (g.strand.slott.dag !== g.day) g.strand.slott = { dag: g.day, del: [] };    // tidvattnet tar slottet på natten
  return g.strand;
}
// dagens fem snäckor: [{ i, x, y, typ }] – samma hela dagen, andra platser nästa dag
export function dagensSnackor(dag) {
  const kvar = SNACKPLATSER.map((_, i) => i), ut = [], sum = SNACKOR.reduce((a, s) => a + s.vikt, 0);
  for (let k = 0; k < 5; k++) {
    const i = kvar.splice(Math.floor(hash(dag, k, 811) * kvar.length), 1)[0];
    let r = hash(dag, k, 812) * sum, typ = SNACKOR[0].id;
    for (const s of SNACKOR) { r -= s.vikt; if (r <= 0) { typ = s.id; break; } }
    ut.push({ i, x: SNACKPLATSER[i][0], y: SNACKPLATSER[i][1], typ });
  }
  return ut;
}
// byggmätaren: visaren far fram och tillbaka (0–1), mitten är bäst
export const byggLage = (t, steg) => 0.5 - 0.5 * Math.cos(t * (2.1 + steg * 0.42));
export const byggBetyg = (u) => { const d = Math.abs(u - 0.5); return d < 0.075 ? 3 : d < 0.19 ? 2 : 1; };
export const slottStjarnor = (del) => { const s = del.reduce((a, d) => a + d, 0); return s >= 13 ? 3 : s >= 9 ? 2 : 1; };
// volleybollen: u = bollens väg till en (1 = framme). Slå när ringen är grön.
export const TRAFF = [0.8, 1.04], PRICK = [0.88, 0.98];
export const slagTyp = (u) => (u < TRAFF[0] || u > TRAFF[1] ? 'miss' : u >= PRICK[0] && u <= PRICK[1] ? 'prick' : 'ok');
export const bollTid = (n) => Math.max(0.85, 1.5 - n * 0.09);
