// 👶 BARN I HUSET – apprapportens del s7 («Familjen: barn i huset»). Sambo och relationer finns (docs/RELATIONER.md);
// nästa steg är ett barn som växer, går i skolan och har egna önskningar.
//
// Upplägget (rekommenderat, se docs/BARN.md):
//   • Barnet kommer genom adoption hos 🏡 Familjecentralen (appen «Familj» i mobilen). Ingen graviditet – det är
//     barnvänligt och fungerar lika för ensamstående och par. Inget kostar något, och inget går att köpa.
//   • Kräver ett hem med plats (HEM_MED_PLATS: Lägenheten och större – inte husvagnen, Förortsettan eller Lilla rummet).
//     Flyttar man till något mindre efteråt följer barnet ändå med.
//   • Barnet växer efter speldagar: bebis → barn (STEG.barn dagar) → tonåring (STEG.tonaring dagar).
//   • Barn och tonåringar går i Pixelskolan på vardagar 8–15 och är borta då. När de kommer hem berättar de något.
//   • 1–3 egna önskningar per speldag (som djurets dag i js/pets/djurdag.js). Varje uppfylld önskan ger familjen lycka.
//   • Barnet hör till den egna sparfilen. Är man sambo med en annan spelare synkas barnet inte över nätet.
//
// Den här modulen är bara REGLERNA och datan (ingen DOM, inga texter), så att den går att prova i Node:
//   • js/core/barnapp.js – Familjecentralen, barnets ruta och önskningarna som upptäcks i spelet
//   • js/core/barn-rum.js – barnet hemma (figuren, vaggan, pratbubblorna)
//   • js/core/barn-art.js – vaggan, skolan och appikonen i pixlar
//
// g.barn = null | { v: 1, namn, look: { skin, hair, style, shirt, pants }, fodd, steg, dag, berattat, berattelse, glada }
//   fodd = speldagen då barnet kom hem (g.day), steg = senast visade steget (för «har vuxit»-firandet),
//   dag = { dag, lista, klara, leks } dagens önskningar (leks = antal leksaker när dagen började),
//   berattat = speldagen då barnet senast berättade om skolan (berattelse = vilken historia), glada = uppfyllda önskningar totalt.

export const STEG = { bebis: 0, barn: 5, tonaring: 20 };   // speldagar hemma innan steget börjar
export const STEG_ORDNING = ['bebis', 'barn', 'tonaring'];
export const HEM_MED_PLATS = ['lagenhet', 'radhus', 'husbat', 'villa', 'gard', 'takvaning'];
export const SKOLA = [8 * 60, 15 * 60];   // vardagar 08:00–15:00
export const SOVER = { bebis: [20 * 60, 7 * 60], barn: [21 * 60, 7 * 60], tonaring: [22 * 60, 7 * 60] };   // [lägger sig, vaknar]
export const ONSK_GLAD = 3, ALLA_GLAD = 3, GLAD_TAK = 12, SKOLA_GLAD = 1;   // lycka (g.glad med nyckeln 'barn')
// önskningarna per steg. Läxhjälpen kommer till på vardagar (skolbarn).
export const POOL = { bebis: ['gosa', 'sjunga', 'parken'], barn: ['leka', 'parken', 'djuren', 'leksak'], tonaring: ['spela', 'parken', 'djuren'] };
export const ANTAL = { bebis: 2, barn: 3, tonaring: 2 };
// önskningarna man uppfyller hemma, i barnets ruta (minuter på spelklockan)
export const HEMMA = { gosa: 15, sjunga: 15, leka: 30, spela: 30, laxor: 30 };
// scenerna där «djuren» räknas (djur att titta på eller klappa)
export const DJURSCENER = ['tassbacken', 'djurparken', 'petmode', 'petaffar', 'djur', 'landet', 'kattcafe', 'djurhem', 'utstallning', 'kaninhopp', 'agility'];
// parkerna i staden (världens x/y): stadsparken i centrum och Villaparken – lekplatserna ligger i dem
export const PARKER = [[0, 306, 1700, 462], [4000, 306, 5280, 462], [3310, 334, 3450, 452]];
export const iPark = (x, y) => PARKER.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);

// utseendet: barnet väljer hud, hår, frisyr och tröjans färg (byxorna följer med)
export const HUD = ['#f6d7bf', '#eec3a0', '#e0a97f', '#c68a5c', '#a06a43', '#744a2d', '#553522'];
export const HAR = ['#1d1714', '#3b2619', '#6b4226', '#a5692f', '#d9a95c', '#ecd489', '#b7392b', '#e6e2da'];
export const FRISYR = ['short', 'long', 'ponytail', 'curly', 'afro', 'bun', 'spiky', 'bob', 'buzz', 'side'];
export const TROJA = ['#d9433b', '#3a7bd5', '#46a35a', '#f0b429', '#8e5bd1', '#e07a2e', '#2aa39a', '#b83d7a'];
export const BYXOR = ['#3f5f8f', '#2d3a5c', '#5a4632', '#556b3a', '#7a2e2e', '#6f7c8a'];
const HEX = /^#[0-9a-f]{6}$/i;
const ur = (lista, v, fb) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fb);
export const NAMN_MAX = 12;
export function rensaNamn(v) {
  const s = Array.from(String(v ?? '')).filter((ch) => { const c = ch.codePointAt(0); return c >= 32 && c !== 127 && ch !== '<' && ch !== '>'; }).join('').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, NAMN_MAX).join('').trim();
}
export function rensaLook(l) {
  const o = l && typeof l === 'object' ? l : {};
  return { skin: ur(HUD, o.skin, HUD[1]), hair: ur(HAR, o.hair, HAR[1]), style: FRISYR.includes(o.style) ? o.style : 'short', shirt: ur(TROJA, o.shirt, TROJA[1]), pants: ur(BYXOR, o.pants, BYXOR[0]) };
}
export function slumpLook(rng = Math.random) {
  const p = (a) => a[Math.floor(rng() * a.length) % a.length];
  return { skin: p(HUD), hair: p(HAR.slice(0, 7)), style: p(FRISYR), shirt: p(TROJA), pants: p(BYXOR) };
}

// ett barn som liknar två vuxna: huden och håret från den ena eller den andra (närmaste färg på barnens kartor)
export function liknarLook(a, b, rng = Math.random) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16));
  const nara = (lista, c, fb) => (typeof c === 'string' && HEX.test(c) ? lista.reduce((m, x) => (rgb(x).reduce((s, v, i) => s + (v - rgb(c)[i]) ** 2, 0) < rgb(m).reduce((s, v, i) => s + (v - rgb(c)[i]) ** 2, 0) ? x : m)) : fb);
  const L = slumpLook(rng), v = () => (rng() < 0.5 ? a : b) || a || b || {};
  const s = v().style;
  return { ...L, skin: nara(HUD, v().skin, L.skin), hair: nara(HAR.slice(0, 7), v().hair, L.hair), style: FRISYR.includes(s) ? s : L.style };
}

// gamla sparfiler (före barnen) har inget fält: null. Okända steg/önskningar rensas bort.
export function cleanBarn(b) {
  if (!b || typeof b !== 'object') return null;
  const namn = rensaNamn(b.namn);
  if (!namn) return null;
  const ALLA = new Set([...Object.values(POOL).flat(), 'laxor']);
  const d = b.dag && typeof b.dag === 'object' ? b.dag : null;
  const dag = d && (d.dag | 0) > 0 ? { dag: d.dag | 0, lista: (Array.isArray(d.lista) ? d.lista : []).filter((x) => ALLA.has(x)).slice(0, 3), klara: (Array.isArray(d.klara) ? d.klara : []).filter((x) => ALLA.has(x)).slice(0, 3), leks: Math.max(0, d.leks | 0), ...(d.alla ? { alla: 1 } : {}) } : null;
  return {
    v: 1, namn, look: rensaLook(b.look), fodd: Math.max(1, b.fodd | 0),
    steg: STEG_ORDNING.includes(b.steg) ? b.steg : 'bebis',
    dag, berattat: Math.max(0, b.berattat | 0), berattelse: Math.max(0, b.berattelse | 0), glada: Math.max(0, b.glada | 0),
  };
}
export const nyttBarn = ({ namn, look }, dag) => cleanBarn({ namn, look, fodd: dag, steg: 'bebis' });
export const harPlats = (home) => HEM_MED_PLATS.includes(home);

// ---------------------------------------------------------------- tiden
export const dagarHemma = (b, dag) => Math.max(0, (dag | 0) - (b?.fodd | 0));
export function stegAv(b, dag) {
  const d = dagarHemma(b, dag);
  return d >= STEG.tonaring ? 'tonaring' : d >= STEG.barn ? 'barn' : 'bebis';
}
// dagar kvar till nästa steg (null för tonåringen)
export function dagarTillNasta(b, dag) {
  const s = stegAv(b, dag), d = dagarHemma(b, dag);
  if (s === 'bebis') return STEG.barn - d;
  if (s === 'barn') return STEG.tonaring - d;
  return null;
}
export const vardag = (dag) => ((Math.max(1, dag | 0) - 1) % 7) < 5;   // dag 1 = måndag (game.js DAY_NAMES)
export function iSkolan(b, dag, min) {
  if (!b || stegAv(b, dag) === 'bebis' || !vardag(dag)) return false;
  return min >= SKOLA[0] && min < SKOLA[1];
}
export function sover(b, dag, min) {
  if (!b) return false;
  const [ner, upp] = SOVER[stegAv(b, dag)];
  return min >= ner || min < upp;
}
// vaken och hemma (inte i skolan) – då syns barnet hemma och önskningarna går att uppfylla
export const hemma = (b, dag, min) => !!b && !sover(b, dag, min) && !iSkolan(b, dag, min);
// har barnet varit i skolan i dag och är hemma igen (då berättar det något)
export const hemFranSkolan = (b, dag, min) => !!b && stegAv(b, dag) !== 'bebis' && vardag(dag) && min >= SKOLA[1] && !sover(b, dag, min);

// ---------------------------------------------------------------- önskningarna
// ett eget, stabilt slumptal per dag och barn (samma lista om spelet laddas om)
function rngFor(b, dag) {
  let h = 2166136261 ^ (dag * 7919) ^ ((b.fodd | 0) * 31);
  for (const ch of String(b.namn)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export function valjOnskningar(b, dag) {
  const s = stegAv(b, dag), rng = rngFor(b, dag), pool = [...POOL[s]];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const skol = s !== 'bebis' && vardag(dag);
  return [...(skol ? ['laxor'] : []), ...pool].slice(0, ANTAL[s]);
}
// dagens önskningar (en ny lista när speldagen är ny). leks = hur många leksaker man har just nu.
export function dagens(b, dag, leks = 0) {
  if (!b.dag || b.dag.dag !== dag) b.dag = { dag, lista: valjOnskningar(b, dag), klara: [], leks: Math.max(0, leks | 0) };
  return b.dag;
}
export const oppen = (b, vad, dag) => !!b && dagens(b, dag).lista.includes(vad) && !b.dag.klara.includes(vad);
// en önskan är uppfylld (ren logik). Svar: { vad, alla } | null
export function markera(b, vad, dag) {
  if (!oppen(b, vad, dag)) return null;
  const D = b.dag;
  D.klara.push(vad);
  b.glada = (b.glada | 0) + 1;
  const alla = D.klara.length >= D.lista.length && !D.alla;
  if (alla) D.alla = 1;
  return { vad, alla };
}
export const leksakerAv = (toys) => Object.values(toys && typeof toys === 'object' ? toys : {}).reduce((a, v) => a + Math.max(0, v | 0), 0);
// kan önskan uppfyllas i barnets ruta just nu? (hemma, vaken, inte i skolan; läxan först efter skolan)
export function kanGoraHemma(b, vad, dag, min) {
  if (!(vad in HEMMA) || !hemma(b, dag, min)) return false;
  if (vad === 'laxor' && vardag(dag) && min < SKOLA[1]) return false;
  return true;
}

// ---------------------------------------------------------------- utseendet per steg (js/core/people.js)
// bebisen ritas i vaggan (barn-art.js); barnet är en liten figur (kid), tonåringen en smal vuxen figur
export function lookFor(b, dag) {
  const L = rensaLook(b?.look), s = stegAv(b, dag);
  const bas = { skin: L.skin, hair: L.hair, style: L.style, shirt: L.shirt, accent: '#f4f1ea', pants: L.pants, shoes: '#c23b3b', glasses: false, beard: false, phones: false, bag: null, hat: null, blush: true };
  if (s === 'tonaring') return { ...bas, kid: false, build: 4, top: 'hoodie', bottom: 'jeans', shoes: '#f2f2f2' };
  return { ...bas, kid: true, build: 4, top: 'tee', bottom: 'pants' };
}
