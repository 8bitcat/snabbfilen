// 🏨 PIXEL HOTELL – reglerna och sparfältet (scenen: js/scenes/hotell.js, bilderna: js/scenes/hotell-art.js,
// fasaden: js/city/buildings-hotell.js). Nani önskade ett hotell den 20 december.
//   • RUMMET bokas i receptionen för en natt och gäller till klockan 12 dagen efter (som Röda stugan på Solön)
//   • FRUKOSTBUFFÉN (6–11) och TAKPOOLEN ingår för den som bor på hotellet, andra betalar inträde för dagen
//   • allt betalas med spelets egna kronor – inga köp med riktiga pengar
// Sparfältet game.hotell = { dag, rum, nr, frukost, pool, choklad, dusch, netter, vagn } (dagar: −1 = aldrig).
import { $t } from './i18n.js';

export const RUM = {
  rum: { id: 'rum', icon: '🛏️', namn: () => $t('Dubbelrummet'), pris: 250, vila: 10, glad: 3, nr: [204, 207, 211, 305, 308, 312] },
  svit: { id: 'svit', icon: '👑', namn: () => $t('Pixelsviten'), pris: 600, vila: 20, glad: 6, nr: [701, 702] },
};
export const FRUKOST = { pris: 75, oppet: [6, 11], max: 3 };
export const POOL_PRIS = 60;
export const UTCHECK = 12;                                  // klockan 12 dagen efter ska rummet vara tomt

// frukostbuffén: man lägger upp högst tre saker (mat = mätthet, energi = ork)
export const BUFFE = [
  { id: 'pannkakor', icon: '🥞', namn: () => $t('Pannkakor'), mat: 18, energi: 2 },
  { id: 'agg', icon: '🍳', namn: () => $t('Äggröra'), mat: 16, energi: 3 },
  { id: 'croissant', icon: '🥐', namn: () => $t('Croissant'), mat: 12, energi: 2 },
  { id: 'frukt', icon: '🍓', namn: () => $t('Fruktsallad'), mat: 9, energi: 5 },
  { id: 'yoghurt', icon: '🥣', namn: () => $t('Yoghurt med müsli'), mat: 12, energi: 4 },
  { id: 'juice', icon: '🧃', namn: () => $t('Apelsinjuice'), mat: 5, energi: 6 },
];
// rumsservicen: kocken lagar, piccolon Pim kommer upp med vagnen
export const SERVICE = [
  { id: 'burgare', icon: '🍔', namn: () => $t('Hotellburgaren med pommes'), pris: 95, mat: 45, energi: 4 },
  { id: 'soppa', icon: '🍲', namn: () => $t('Tomatsoppa med ostmacka'), pris: 65, mat: 32, energi: 4 },
  { id: 'glass', icon: '🍨', namn: () => $t('Glassdrömmen'), pris: 50, mat: 14, energi: 6 },
  { id: 'choklad', icon: '☕', namn: () => $t('Varm choklad med grädde'), pris: 35, mat: 8, energi: 8 },
];

const heltal = (v, d = -1) => (Number.isFinite(+v) ? Math.max(-1, Math.min(1e6, v | 0)) : d);
// gamla sparfiler saknar fältet, och ett trasigt fält får aldrig stoppa laddningen
export function rensaHotell(p) {
  const o = p && typeof p === 'object' ? p : {}, rum = Object.hasOwn(RUM, String(o.rum)) ? String(o.rum) : null;
  const nr = rum && RUM[rum].nr.includes(o.nr | 0) ? o.nr | 0 : rum ? RUM[rum].nr[0] : 0;
  const d = (k) => (o[k] === undefined || o[k] === null ? -1 : heltal(o[k]));
  return { dag: rum ? d('dag') : -1, rum, nr, frukost: d('frukost'), pool: d('pool'), choklad: d('choklad'), dusch: d('dusch'), netter: Math.max(0, heltal(o.netter ?? 0, 0)), vagn: SERVICE.some((q) => q.id === o.vagn) ? o.vagn : null };
}

// har man ett rum just nu? (natten man bokat, och morgonen därpå fram till utcheckningen)
export const bor = (g) => !!g.hotell?.rum && (g.hotell.dag === g.day || (g.hotell.dag === g.day - 1 && g.min < UTCHECK * 60));
// kan man sova i rummet i natt? (morgonen efter måste man boka en natt till)
export const natten = (g) => !!g.hotell?.rum && g.hotell.dag === g.day;
export function boka(g, id) {
  const R = RUM[id];
  if (!R) return { ok: false };
  if (natten(g)) return { ok: true, redan: true, nr: g.hotell.nr };
  if (g.money < R.pris) return { ok: false, msg: $t('Du har inte råd med det rummet.') };
  // bor man redan i samma sorts rum behåller man det (en natt till), annars dagens lediga nummer
  const kvar = bor(g) && g.hotell.rum === id;
  g.money -= R.pris;
  g.hotell.nr = kvar ? g.hotell.nr : R.nr[(g.day * 7 + 3) % R.nr.length];
  g.hotell.rum = id; g.hotell.dag = g.day; if (!kvar) g.hotell.vagn = null;
  g.save();
  return { ok: true, redan: false, nr: g.hotell.nr };
}

export const frukostOppen = (g) => g.min >= FRUKOST.oppet[0] * 60 && g.min < FRUKOST.oppet[1] * 60;
export const frukostPris = (g) => (bor(g) ? 0 : FRUKOST.pris);
export const atitFrukost = (g) => g.hotell.frukost === g.day;
// lägger upp tallriken och betalar (en gång om dagen) → { ok, mat, energi }
export function taFrukost(g, ids) {
  const val = ids.map((id) => BUFFE.find((q) => q.id === id)).filter(Boolean).slice(0, FRUKOST.max);
  if (!frukostOppen(g) || atitFrukost(g) || !val.length) return { ok: false };
  const pris = frukostPris(g);
  if (g.money < pris) return { ok: false, msg: $t('Du har inte råd med frukosten.') };
  g.money -= pris; g.hotell.frukost = g.day;
  const mat = val.reduce((a, q) => a + q.mat, 0), energi = val.reduce((a, q) => a + q.energi, 0);
  g.hunger = Math.min(100, (g.hunger || 0) + mat); g.energy = Math.min(100, (g.energy || 0) + energi);
  g.save();
  return { ok: true, mat, energi, val };
}

export const poolOk = (g) => bor(g) || g.hotell.pool === g.day;
export function poolbiljett(g) {
  if (poolOk(g)) return { ok: true, redan: true };
  if (g.money < POOL_PRIS) return { ok: false, msg: $t('Du har inte råd med poolbiljetten.') };
  g.money -= POOL_PRIS; g.hotell.pool = g.day; g.save();
  return { ok: true };
}
export function bestall(g, id) {
  const r = SERVICE.find((q) => q.id === id);
  if (!r || g.money < r.pris) return { ok: false, msg: $t('Du har inte råd med det.') };
  g.money -= r.pris; g.save();
  return { ok: true, ratt: r };
}
