// 🐾 PET MODE – reglerna (ren logik, ingen DOM och inga texter; scenen js/scenes/petmode.js ritar och pratar).
// Carl 2026-12-02: "ett pet mode, där man kan ha husdjur ihop och lägga till flera sorters husdjur … hjärtan, hungrig
// och massa beteenden som djuren ska få så att man kan bonda med dem och förstå sitt eget djur, att det får en
// personlighet". Pet mode är ett eget läge med egen sparfil – det rör inte husdjuren i stadsspelet (sim.js).
//
//   store = { v: 1, hjartan, djur: [pet], sedd (ms), nasta (löpnummer), saker: { sakId: antal i lådan },
//             rum: [{ u (löpnummer), id (sakId), x, y, i? (u på karet saken står i) }], nastaU, sett: { flaggor } }
//   Sakerna (js/pets/petmode-saker.js) köps för hjärtan (kop), ställs ut i rummet (stall) och plockas tillbaka
//   (plocka). Djuren använder dem själva (anvand): en bädd ger mer sömn, en leksak roar, ett klösträd likaså.
//   pet = { id, namn, species, breed, sex, stage, seed, fodd (ms), drag: [två personlighetsdrag],
//           behov: { matt, vatten, energi, lek, karlek } 0–100 (100 = bra), band 0–BAND_MAX (2000), omsorg (poäng mot
//           nästa ålder), senast: { handling: ms }, x, y, delad?: { med, ver, stamp } }
//
//   behov sjunker med tiden (tick) – olika fort per drag. Det behov som är lägst och under ONSKA_UNDER blir djurets
//   ÖNSKAN (onskan) och visas som en tankebubbla. Gör man det djuret önskar växer BANDET mest; gör man det djuret
//   tycker bäst om (dragets favorit) växer det också extra. Bandet har fem nivåer (bandNiva). Humöret (humor)
//   styr vad djuret hittar på själv (valj) och hur det ser ut.
//   Ingenting dör: behoven stannar vid BOTTEN, och frånvaro räknas högst FRANVARO_MAX minuter.
import { svitSteg, svitNu, frysKvar } from '../core/svit.js';   // 🧊 sviten som förlåter (ren logik)
export const PM_KEY = 'snabbfilen_petmode1';
const DAG_RE = /^\d{4}-\d{2}-\d{2}$/;
export const ONSK_TYPER = ['promenad', 'leksak', 'bad', 'onskan', 'mata'];   // 🐾 djurets dag (js/pets/djurdag.js)
export const PM_MAX = 12;
export const PM_KOP_PLATS = 3;   // 🐴 de engångsköpta djuren (js/pets/kopdjur.js) får alltid plats, också när hemmet har PM_MAX djur
export const RUM_W = 768, GOLV_Y0 = 112, GOLV_Y1 = 204, SAKER_MAX = 220;   // rummet: två skärmar brett; golvet i y-led
export const BAND_MAX = 2000;
export const BAND_NIVAER = [0, 80, 300, 750, 1500];       // främling, bekant, kompis, bästis, själsfrände
export const ONSKA_UNDER = 55, BOTTEN = 8, FRANVARO_MAX = 8 * 60;
export const BEHOV = ['matt', 'vatten', 'energi', 'lek', 'karlek'];
// minskning per minut (ett vaket djur). Mat och vatten räcker ungefär två–tre timmar, lek och kärlek kortare.
const SJUNK = { matt: 0.28, vatten: 0.36, energi: 0.2, lek: 0.42, karlek: 0.32 };
// PERSONLIGHETSDRAG: sjunk = faktor på hur fort behovet sjunker, gillar = handlingar som ger extra band,
// vikt = vad djuret helst hittar på själv (se valj).
export const DRAG = {
  busig: { sjunk: { lek: 1.5 }, gillar: ['leka', 'godis'], vikt: { leka: 3, hoppa: 2.5, springa: 2 } },
  kelig: { sjunk: { karlek: 1.5 }, gillar: ['krama', 'gosa', 'klappa'], vikt: { gosa: 3, folja: 2 } },
  matglad: { sjunk: { matt: 1.4 }, gillar: ['mata', 'godis'], vikt: { tigga: 3, sitta: 1.5 } },
  somnig: { sjunk: { energi: 1.5, lek: 0.7 }, gillar: ['klappa', 'gosa'], vikt: { sova: 3, sitta: 2 } },
  nyfiken: { sjunk: { lek: 1.2 }, gillar: ['leka', 'klappa'], vikt: { tanka: 3, vandra: 2.5, folja: 1.5 } },
  blyg: { sjunk: { karlek: 0.8 }, gillar: ['klappa', 'mata'], vikt: { sitta: 2.5, tanka: 2, vandra: 0.6 }, blyg: true },
  modig: { sjunk: { energi: 0.8 }, gillar: ['leka', 'krama'], vikt: { springa: 3, hoppa: 2, folja: 2 } },
  envis: { sjunk: { matt: 1.1 }, gillar: ['godis', 'gosa'], vikt: { sitta: 2, vandra: 1.5, tigga: 1.5 } },
};
export const DRAG_IDS = Object.keys(DRAG);
// HANDLINGAR: vad de ger behoven, grundband, vilan mellan två (sekunder) och vilken önskan de uppfyller.
export const HANDLINGAR = {
  mata: { ger: { matt: 45 }, band: 4, vila: 20, onskan: 'mat', anim: 'eat' },
  vattna: { ger: { vatten: 55 }, band: 3, vila: 15, onskan: 'vatten', anim: 'eat' },
  godis: { ger: { matt: 8, lek: 6 }, band: 5, vila: 90, onskan: null, anim: 'happy' },
  klappa: { ger: { karlek: 14 }, band: 3, vila: 6, onskan: 'gosa', anim: 'love' },
  gosa: { ger: { karlek: 26, energi: 4 }, band: 5, vila: 25, onskan: 'gosa', anim: 'cuddle' },
  krama: { ger: { karlek: 34 }, band: 6, vila: 45, onskan: 'gosa', anim: 'hug' },
  leka: { ger: { lek: 40, energi: -10, matt: -4 }, band: 6, vila: 30, onskan: 'leka', anim: 'play' },
  natta: { ger: { energi: 60 }, band: 3, vila: 120, onskan: 'sova', anim: 'sleep' },
};
const ONSKAN_AV = { matt: 'mat', vatten: 'vatten', energi: 'sova', lek: 'leka', karlek: 'gosa' };
// OMSORG: poäng mot nästa ålder (unge → ung → vuxen)
export const VAXER_VID = { unge: 150, ung: 450 };
const NASTA = { unge: 'ung', ung: 'vuxen', vuxen: null };
const kl = (v, a = 0, b = 100) => (v < a ? a : v > b ? b : v);

// deterministisk slump ur en sträng (djurets seed/id): 0–1
export function frac01(s, salt = 0) {
  let h = 2166136261 ^ salt;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
// två olika drag ur djurets seed
export function dragAv(seed) {
  const a = Math.floor(frac01(seed, 1) * DRAG_IDS.length);
  let b = Math.floor(frac01(seed, 2) * (DRAG_IDS.length - 1));
  if (b >= a) b++;
  return [DRAG_IDS[a], DRAG_IDS[b]];
}

export function nyStore(nu = 0) { return { v: 1, hjartan: 30, djur: [], sedd: nu, nasta: 1, saker: {}, rum: [], nastaU: 1, sett: {} }; }

export function nyttDjur(S, { species, breed, sex, namn, stage = 'unge', nu = 0, seed, kop = false }) {
  if (S.djur.length >= PM_MAX + (kop ? PM_KOP_PLATS : 0)) return null;   // (ett engångsköpt djur får alltid plats)
  const id = 'pm' + S.nasta++;
  const sd = seed ?? id + ':' + species + ':' + breed + ':' + nu;
  const p = {
    id, namn: String(namn || '').slice(0, 16) || id, species, breed, sex: sex === 'hane' ? 'hane' : 'hona', stage, seed: sd, fodd: nu,
    drag: dragAv(sd), behov: { matt: 70, vatten: 70, energi: 80, lek: 60, karlek: 58 }, band: 0, omsorg: 0, senast: {},
    x: 60 + Math.floor(frac01(sd, 3) * 260), y: 130 + Math.floor(frac01(sd, 4) * 60),
  };
  S.djur.push(p);
  return p;
}
export function slapp(S, id) { const i = S.djur.findIndex((p) => p.id === id); if (i < 0) return null; return S.djur.splice(i, 1)[0]; }
export const hitta = (S, id) => S.djur.find((p) => p.id === id) || null;

// hur fort ett behov sjunker för just det här djuret
export function sjunkAv(p, behov) {
  let k = SJUNK[behov] * (p.stage === 'unge' ? 1.25 : p.stage === 'ung' ? 1.1 : 1);
  for (const d of p.drag) k *= DRAG[d]?.sjunk?.[behov] ?? 1;
  return k;
}
// tiden går: min minuter (sover = energin stiger i stället för att sjunka)
export function tick(p, min, { sover = false } = {}) {
  for (const b of BEHOV) {
    if (b === 'energi' && sover) { p.behov.energi = kl(p.behov.energi + min * 2.2, BOTTEN); continue; }
    p.behov[b] = kl(p.behov[b] - sjunkAv(p, b) * min * (sover && b !== 'matt' && b !== 'vatten' ? 0.4 : 1), BOTTEN);
  }
  // ett vanskött djur tappar lite band (aldrig under nivåns golv – det man byggt upp stannar)
  if (snitt(p) < 25) { const golv = BAND_NIVAER[bandNiva(p)]; p.band = Math.max(golv, p.band - min * 0.05); }
}
// hela stället: sedan förra gången (högst FRANVARO_MAX minuter – djuren sov och åt lite medan man var borta)
export function tickStore(S, nu) {
  const min = Math.max(0, Math.min(FRANVARO_MAX, (nu - (S.sedd || nu)) / 60000));
  S.sedd = nu;
  if (min <= 0) return 0;
  const borta = min > 10;
  for (const p of S.djur) { tick(p, borta ? min * 0.5 : min); if (borta) p.behov.energi = kl(p.behov.energi + min * 0.6, BOTTEN); }
  return min;
}
export const snitt = (p) => BEHOV.reduce((s, b) => s + p.behov[b], 0) / BEHOV.length;

// ÖNSKAN: det lägsta behovet om det är under gränsen → 'mat' | 'vatten' | 'sova' | 'leka' | 'gosa' | null
export function onskan(p) {
  let bast = null, v = ONSKA_UNDER;
  for (const b of BEHOV) if (p.behov[b] < v) { v = p.behov[b]; bast = b; }
  return bast ? ONSKAN_AV[bast] : null;
}
// HUMÖR: 'lycklig' | 'glad' | 'nojd' | 'hungrig' | 'torstig' | 'trott' | 'uttrakad' | 'ensam' | 'ledsen'
export function humor(p) {
  const s = snitt(p), o = onskan(p);
  if (s < 22) return 'ledsen';
  if (o === 'mat' && p.behov.matt < 35) return 'hungrig';
  if (o === 'vatten' && p.behov.vatten < 35) return 'torstig';
  if (o === 'sova' && p.behov.energi < 30) return 'trott';
  if (o === 'leka' && p.behov.lek < 30) return 'uttrakad';
  if (o === 'gosa' && p.behov.karlek < 30) return 'ensam';
  return s > 80 ? 'lycklig' : s > 60 ? 'glad' : 'nojd';
}
export function bandNiva(p) { let n = 0; for (let i = 0; i < BAND_NIVAER.length; i++) if (p.band >= BAND_NIVAER[i]) n = i; return n; }
export function bandDel(p) {   // 0–1 inom nivån (för mätaren)
  const n = bandNiva(p), a = BAND_NIVAER[n], b = BAND_NIVAER[n + 1] ?? BAND_MAX;
  return kl((p.band - a) / (b - a), 0, 1);
}

// GÖR NÅGOT MED DJURET. Svar: { ok, anim, band (ökning), traff (djuret önskade just detta), gillar (dragets favorit),
// vantar (sekunder kvar om det var för tätt), niva (ny bandnivå om den steg), vaxte (nytt stadium om det växte),
// hjartan (intjänade) }
export function gor(S, p, handling, nu) {
  const H = HANDLINGAR[handling];
  if (!H) return { ok: false };
  const sist = p.senast[handling] || 0, kvar = H.vila - (nu - sist) / 1000;
  if (kvar > 0 && sist) return { ok: false, vantar: Math.ceil(kvar) };
  if (handling === 'mata' && p.behov.matt > 92) return { ok: false, matt: true };
  if (handling === 'vattna' && p.behov.vatten > 92) return { ok: false, matt: true };
  if (handling === 'leka' && p.behov.energi < 15) return { ok: false, trott: true };
  const traff = !!H.onskan && onskan(p) === H.onskan;
  const gillar = p.drag.some((d) => DRAG[d].gillar.includes(handling));
  const blygt = p.drag.some((d) => DRAG[d].blyg) && bandNiva(p) < 2 && (handling === 'krama' || handling === 'gosa');
  for (const [b, v] of Object.entries(H.ger)) p.behov[b] = kl(p.behov[b] + v, BOTTEN);
  let band = H.band * (traff ? 2.5 : 1) * (gillar ? 1.5 : 1) * (blygt ? 0.4 : 1);
  band = Math.round(band * 10) / 10;
  const fore = bandNiva(p);
  p.band = Math.min(BAND_MAX, p.band + band);
  p.omsorg += band;
  p.senast[handling] = nu;
  const efter = bandNiva(p);
  const hjartan = (traff ? 2 : 1) + (efter > fore ? 10 * efter : 0);
  S.hjartan += hjartan;
  let vaxte = null;
  const grans = VAXER_VID[p.stage];
  if (grans != null && p.omsorg >= grans) { p.stage = NASTA[p.stage]; vaxte = p.stage; }
  return { ok: true, anim: blygt ? 'think' : H.anim, band, traff, gillar, blygt, niva: efter > fore ? efter : null, vaxte, hjartan };
}

// VAD DJURET HITTAR PÅ SJÄLVT. rnd() → 0–1. ctx: { andra: antal andra djur i närheten, spelare: man är hos djuret }
// Svar: { akt, anim, sek } där akt ∈ vandra, springa, hoppa, sitta, sova, tanka, tigga, folja, leka, gosa (de två
// sista med ett annat djur om det finns något – scenen väljer vilket).
export function valj(p, ctx, rnd) {
  const o = onskan(p), h = humor(p);
  const V = { vandra: 3, sitta: 2, tanka: 1, springa: 0.8, hoppa: 0.6, sova: 0.3, tigga: 0, folja: 0.5, leka: 0, gosa: 0 };
  for (const d of p.drag) for (const [a, k] of Object.entries(DRAG[d].vikt || {})) V[a] = (V[a] || 0.5) * k;
  if (ctx?.andra > 0) { V.leka += p.behov.lek < 70 ? 2.5 : 1; V.gosa += p.behov.karlek < 70 ? 1.5 : 0.5; } else { V.leka = 0; V.gosa = 0; }
  if (!ctx?.spelare) V.folja = 0;
  if (o === 'mat' || o === 'vatten') { V.tigga += 5; V.springa *= 0.4; V.hoppa *= 0.4; }
  if (o === 'sova') { for (const a of Object.keys(V)) V[a] *= 0.3; V.sova += 8; V.springa = 0; V.hoppa = 0; }
  if (o === 'leka') { V.hoppa += 2; V.springa += 2; V.leka *= 2; }
  if (o === 'gosa') { V.folja += ctx?.spelare ? 4 : 0; V.gosa *= 2; }
  if (h === 'ledsen') { V.sitta += 4; V.hoppa = 0; V.springa = 0; V.leka = 0; }
  if (h === 'lycklig') { V.hoppa += 1.5; V.springa += 1; }
  if (p.behov.energi > 85) V.sova = 0;
  const lista = Object.entries(V).filter(([, v]) => v > 0);
  let sum = 0; for (const [, v] of lista) sum += v;
  let r = rnd() * sum, akt = lista[0][0];
  for (const [a, v] of lista) { r -= v; if (r <= 0) { akt = a; break; } }
  const ANIM = { vandra: 'walk', springa: 'run', hoppa: 'jump', sitta: 'sit', sova: 'sleep', tanka: 'think', tigga: 'beg', folja: 'walk', leka: 'play', gosa: 'cuddle' };
  const SEK = { vandra: [2, 5], springa: [1.5, 3], hoppa: [1.2, 2.4], sitta: [2, 6], sova: [8, 20], tanka: [2.5, 5], tigga: [2, 4], folja: [2, 4], leka: [3, 6], gosa: [3, 6] };
  const [a0, a1] = SEK[akt];
  return { akt, anim: ANIM[akt], sek: a0 + rnd() * (a1 - a0) };
}

// ADOPTION: vad ett djur kostar i hjärtan (ur rasens pris i kronor i stadsspelet) – det första djuret är gratis
export function hjartPris(S, krPris) { return S.djur.every((p) => p.kop) ? 0 : Math.max(10, Math.min(150, Math.round(Math.sqrt(krPris) * 1.6 / 5) * 5)); }   // (ett köpt djur tar inte det första gratisdjuret)

// 🦮 PROMENAD (apprapportens s4, «samma djur i båda lägena»): djuret som följer med ut (S.ute = djurets id) går i
// koppel bredvid figuren i stadsspelet. Varje hel minut man går tillsammans ger lek, kärlek, lite trötthet, band och
// omsorg (djuret kan växa) och ett hjärta – högst PROMENAD_MAX minuter per dag (p.prom = { d: dagnyckel, m: minuter }).
// Svar: { ok, band, niva (ny bandnivå om den steg), vaxte (nytt stadium), hjartan } | { ok: false, full: true }
export const PROMENAD_MAX = 20;
export function promenad(S, p, dag) {
  if (!p.prom || p.prom.d !== dag) p.prom = { d: dag, m: 0 };
  if (p.prom.m >= PROMENAD_MAX) return { ok: false, full: true };
  p.prom.m++;
  p.behov.lek = kl(p.behov.lek + 6, BOTTEN); p.behov.karlek = kl(p.behov.karlek + 3, BOTTEN); p.behov.energi = kl(p.behov.energi - 2, BOTTEN);
  const fore = bandNiva(p), band = 2;
  p.band = Math.min(BAND_MAX, p.band + band); p.omsorg += band;
  const efter = bandNiva(p), hjartan = 1 + (efter > fore ? 10 * efter : 0);
  S.hjartan = Math.min(99999, S.hjartan + hjartan);
  let vaxte = null;
  const grans = VAXER_VID[p.stage];
  if (grans != null && p.omsorg >= grans) { p.stage = NASTA[p.stage]; vaxte = p.stage; }
  return { ok: true, band, niva: efter > fore ? efter : null, vaxte, hjartan };
}

// SPARA / LADDA (tål trasiga och gamla sparfiler; okända arter släpps av scenen, som vet vilka som finns)
export function tillText(S) { return JSON.stringify(S); }
export function franText(txt, nu = 0, finnsArt = () => true, finnsSak = () => true) {
  let o = null;
  try { o = JSON.parse(txt); } catch { /* trasig → ny */ }
  if (!o || o.v !== 1 || !Array.isArray(o.djur)) return nyStore(nu);
  const S = { v: 1, hjartan: Math.max(0, Math.min(99999, +o.hjartan || 0)), djur: [], sedd: +o.sedd || nu, nasta: Math.max(1, +o.nasta || 1), saker: {}, rum: [], nastaU: Math.max(1, +o.nastaU || 1), sett: {} };
  if (o.sett && typeof o.sett === 'object') for (const [k, v] of Object.entries(o.sett).slice(0, 40)) if (v) S.sett[String(k).slice(0, 24)] = 1;
  if (o.streak && typeof o.streak === 'object') S.streak = { n: kl(Math.floor(+o.streak.n || 0), 0, 9999), dag: +o.streak.dag || 0, bast: kl(Math.floor(+o.streak.bast || 0), 0, 9999), ...(DAG_RE.test(String(o.streak.frysV || '')) ? { frysV: String(o.streak.frysV), frys: kl(Math.floor(+o.streak.frys || 0), 0, 1) } : {}) };
  // 🐾 djurets dag (js/pets/djurdag.js): dagens tre önskningar och önskesviten med frysskydd (äldre sparfiler saknar dem)
  if (o.dagens && typeof o.dagens === 'object' && DAG_RE.test(String(o.dagens.dag || '')) && Array.isArray(o.dagens.lista)) {
    const lista = o.dagens.lista.filter((x) => ONSK_TYPER.includes(x)).slice(0, 3);
    if (lista.length === 3) S.dagens = { dag: String(o.dagens.dag), lista, klara: (Array.isArray(o.dagens.klara) ? o.dagens.klara : []).filter((x) => lista.includes(x)).slice(0, 3), prom: kl(+o.dagens.prom || 0, 0, 9999), ...(o.dagens.alla ? { alla: 1 } : {}) };
  }
  if (o.onskesvit && typeof o.onskesvit === 'object') {
    const v = o.onskesvit;
    S.onskesvit = { dagar: kl(Math.floor(+v.dagar || 0), 0, 9999), senast: DAG_RE.test(String(v.senast || '')) ? String(v.senast) : '', bast: kl(Math.floor(+v.bast || 0), 0, 9999), ...(DAG_RE.test(String(v.frysV || '')) ? { frysV: String(v.frysV), frys: kl(Math.floor(+v.frys || 0), 0, 1) } : {}), ...(DAG_RE.test(String(v.raddad || '')) ? { raddad: String(v.raddad) } : {}), ...([3, 7, 14, 30].includes(+v.fira) ? { fira: +v.fira } : {}) };
  }
  if (o.jul && typeof o.jul === 'object' && Array.isArray(o.jul.oppnade)) S.jul = { ar: +o.jul.ar || 0, oppnade: [...new Set(o.jul.oppnade.map(Number).filter((n) => n >= 1 && n <= 24))] };
  if (o.saker && typeof o.saker === 'object') for (const [id, n] of Object.entries(o.saker)) if (finnsSak(id) && +n > 0) S.saker[id] = Math.min(99, Math.floor(+n));
  if (Array.isArray(o.rum)) for (const r of o.rum.slice(0, SAKER_MAX)) {
    if (!r || !finnsSak(r.id) || !(+r.u > 0) || S.rum.some((q) => q.u === +r.u)) continue;
    S.rum.push({ u: +r.u, id: r.id, x: kl(+r.x || 0, 0, RUM_W), y: kl(+r.y || 0, 0, GOLV_Y1), ...(+r.i > 0 ? { i: +r.i } : {}) });
    S.nastaU = Math.max(S.nastaU, +r.u + 1);
  }
  for (const r of S.rum) if (r.i && !S.rum.some((q) => q.u === r.i)) delete r.i;
  for (const r of o.djur.slice(0, PM_MAX + PM_KOP_PLATS)) {
    if (!r || typeof r !== 'object' || !finnsArt(r.species, r.breed)) continue;
    const sd = String(r.seed ?? r.id ?? '');
    const drag = Array.isArray(r.drag) && r.drag.length === 2 && r.drag.every((d) => DRAG[d]) ? r.drag : dragAv(sd);
    const behov = {}; for (const b of BEHOV) behov[b] = kl(+r.behov?.[b] || 50, BOTTEN);
    const senast = {}; for (const h of Object.keys(HANDLINGAR)) if (+r.senast?.[h] > 0) senast[h] = +r.senast[h];
    S.djur.push({
      id: String(r.id || 'pm' + S.nasta++), namn: String(r.namn || '?').slice(0, 16), species: r.species, breed: r.breed, sex: r.sex === 'hane' ? 'hane' : 'hona',
      stage: NASTA[r.stage] !== undefined ? r.stage : 'vuxen', seed: sd, fodd: +r.fodd || nu, drag, behov, band: kl(+r.band || 0, 0, BAND_MAX), omsorg: Math.max(0, +r.omsorg || 0), senast,
      x: kl(+r.x || 190, 10, RUM_W - 10), y: kl(+r.y || 150, GOLV_Y0, GOLV_Y1), ...(+r.kar > 0 && S.rum.some((q) => q.u === +r.kar) ? { kar: +r.kar } : {}),
      // färdigheterna från lekplatsen: { gunga: 3, rutsch: 1 … } = hur många gånger djuret vågat
      ...(r.kan && typeof r.kan === 'object' ? { kan: Object.fromEntries(Object.entries(r.kan).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && +v > 0).slice(0, 12).map(([k, v]) => [k, Math.min(99, Math.floor(+v))])) } : {}),
      // kompisarna: { nyckel: { n (poäng), namn, art } } – nyckeln är djurets id, eller 'b:vän:namn' för djur man träffat på besök
      ...(r.vanner && typeof r.vanner === 'object' ? { vanner: Object.fromEntries(Object.entries(r.vanner).filter(([k, v]) => k.length <= 60 && v && +v.n > 0).slice(0, 30).map(([k, v]) => [k, { n: Math.min(999, Math.floor(+v.n)), namn: String(v.namn || '?').slice(0, 16), art: String(v.art || '').replace(/[^a-z]/g, '').slice(0, 16) }])) } : {}),
      ...(r.delad && typeof r.delad === 'object' && /^[0-9a-z]{6,40}$/i.test(String(r.delad.del || '')) ? { delad: { del: String(r.delad.del), med: String(r.delad.med || '').slice(0, 40), namn: String(r.delad.namn || '').slice(0, 16), ver: +r.delad.ver || 0, stamp: +r.delad.stamp || 0 } } : {}),
      // 🐴 köpets id för ett engångsköpt djur (js/pets/kopdjur.js) – så att det aldrig flyttar in två gånger
      ...(typeof r.kop === 'string' && /^djur-[a-z]{2,16}$/.test(r.kop) ? { kop: r.kop } : {}),
      // 🦮 dagens promenadminuter i staden (promenad)
      ...(r.prom && typeof r.prom === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(r.prom.d || '')) ? { prom: { d: String(r.prom.d), m: kl(Math.floor(+r.prom.m || 0), 0, PROMENAD_MAX) } } : {}),
    });
  }
  // 🦮 djuret som följer med ut i staden (finns det inte längre följer inget med)
  if (o.ute != null && S.djur.some((p) => p.id === String(o.ute))) S.ute = String(o.ute);
  return S;
}

// ---------------------------------------------------------------- 💞 kompisar: djuren lär känna varandra
// Varje gång två djur leker (1 poäng) eller gosar (2 poäng) med varandra växer vänskapen åt båda hållen.
// Carl 2026-12-02: "i början ska djuren morra och fräsa på varandra för att de inte känner varandra … i mittenfasen
// luktar de på varandra och beter sig lite skyggt … leker du med båda djuren på samma gång blir de vänner snabbare,
// annars ska det ta ett tag". Nivåerna: 0 främlingar (morrar, fräser, kan ryka ihop), 1 nyfikna (luktar, skygga),
// 2 kompisar (leker och gosar), 3 bästisar, 4 själsfränder. Ett möte ger 1 poäng, gos 2, lek ihop med människan 3.
export const VAN_NIVAER = [6, 15, 30, 60];
export const vanNiva = (n) => { let k = 0; for (const g of VAN_NIVAER) if (n >= g) k++; return k; };
// a har träffat b (nyckel = hur a minns b). Svar: ny nivå om den steg, annars 0
export function traffas(a, b, nyckel, poang = 1) {
  a.vanner = a.vanner || {};
  const v = a.vanner[nyckel] || (a.vanner[nyckel] = { n: 0, namn: b.namn, art: b.species });
  const fore = vanNiva(v.n); v.n = Math.min(999, v.n + poang); v.namn = b.namn; v.art = b.species;
  const efter = vanNiva(v.n);
  return efter > fore ? efter : 0;
}
export const basteVan = (p) => Object.entries(p.vanner || {}).sort((x, y) => y[1].n - x[1].n);

// ---------------------------------------------------------------- 🔥 streak (Carl 2026-12-02: "streaks mode för djurdelen")
// En dag räknas när man har skött om ett djur (första lyckade handlingen den dagen). Dag efter dag växer sviten:
// fler hjärtan för varje dag (högst 25) och en sak vissa dagar (STREAK_GAVOR). 🧊 Apprapporten 17 dec (s3): en missad
// dag börjar inte längre om – ett frysskydd i veckan räddar sviten (samma regler som presenterna, js/core/svit.js).
// S.streak = { n, dag (ÅÅÅÅMMDD i telefonens tid), bast, frys?, frysV? }
export function dagNr(ms) { const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
const nrNyckel = (nr) => (nr > 0 ? `${Math.floor(nr / 10000)}-${String(Math.floor(nr / 100) % 100).padStart(2, '0')}-${String(nr % 100).padStart(2, '0')}` : '');
const somSvit = (s) => ({ dagar: s.n | 0, senast: nrNyckel(s.dag), frys: s.frys, frysV: s.frysV, bast: s.bast | 0 });
export const STREAK_GAVOR = { 3: 'sq_dumpling_rosa', 7: 'fjadergunga', 14: 'lekrutsch', 21: 'sq_glitter_guld', 30: 'tagset', 50: 'lekkarusell', 100: 'katt_slott' };
export const streakNu = (S, nu) => (S.streak ? svitNu(somSvit(S.streak), nrNyckel(dagNr(nu))) : 0);
export const streakKlar = (S, nu) => S.streak?.dag === dagNr(nu);
export const streakFrys = (S, nu) => frysKvar(S.streak ? somSvit(S.streak) : null, nrNyckel(dagNr(nu)));
export const streakHjartan = (n) => Math.min(25, 3 + n * 2);
export function streakTick(S, nu) {
  const idag = dagNr(nu), s = S.streak || (S.streak = { n: 0, dag: 0, bast: 0 });
  if (s.dag === idag) return null;
  const v = somSvit(s), st = svitSteg(v, nrNyckel(idag));
  s.n = v.dagar; s.dag = idag; s.bast = Math.max(s.bast || 0, v.bast, s.n); s.frys = v.frys; s.frysV = v.frysV;
  const hjartan = streakHjartan(s.n), gava = STREAK_GAVOR[s.n] || null;
  S.hjartan += hjartan; if (gava) ge(S, gava);
  return { n: s.n, hjartan, gava, raddad: st?.raddad || 0 };
}

// ---------------------------------------------------------------- 🎄 julkalendern (Carl 2026-12-02: "en julkalender för pet mode")
// 24 luckor, 1–24 december i telefonens tid. Dagens och alla tidigare luckor går att öppna hela december.
// S.jul = { ar, oppnade: [1, 2 …] } – nytt år börjar om.
export const JUL_LUCKOR = {
  1: { hj: 10, saker: ['girlang'] }, 2: { saker: ['sq_jul_tomteluva'] }, 3: { hj: 15 }, 4: { saker: ['snogubbe'] }, 5: { hj: 5, saker: ['boll_stjarna'] }, 6: { saker: ['sq_jul_renhorn'] },
  7: { saker: ['ljusslinga'] }, 8: { hj: 20 }, 9: { saker: ['c_pepparkak'] }, 10: { saker: ['sq_jul_mossa'] }, 11: { saker: ['gran'] }, 12: { hj: 25 },
  13: { saker: ['e_lykta', 'sq_jul_ljusslinga'] }, 14: { saker: ['speldosa'] }, 15: { saker: ['sq_jul_halsduk'] }, 16: { hj: 30 }, 17: { saker: ['e_snoborg'] }, 18: { saker: ['sq_jul_jarnek'] },
  19: { saker: ['varmedyna'] }, 20: { hj: 35 }, 21: { saker: ['isiglo'] }, 22: { saker: ['sq_glitter_rod'] }, 23: { saker: ['tagset'] },
  24: { hj: 100, saker: ['lekkarusell', 'sq_glitter_guld', 'e_lagereld'] },
};
export function julLage(nu) { const d = new Date(nu); return d.getMonth() === 11 ? { ar: d.getFullYear(), dag: d.getDate() } : null; }
const julAv = (S, ar) => { if (!S.jul || S.jul.ar !== ar || !Array.isArray(S.jul.oppnade)) S.jul = { ar, oppnade: [] }; return S.jul; };
export function julVantar(S, nu) {
  const L = julLage(nu); if (!L) return 0;
  const o = julAv(S, L.ar).oppnade; let n = 0;
  for (let i = 1; i <= Math.min(24, L.dag); i++) if (!o.includes(i)) n++;
  return n;
}
// öppna lucka n → { hj, saker } (det man fick) | null (låst, redan öppnad eller inte december)
export function julOppna(S, n, nu) {
  const L = julLage(nu), g = JUL_LUCKOR[n]; if (!L || !g || n > L.dag) return null;
  const J = julAv(S, L.ar); if (J.oppnade.includes(n)) return null;
  J.oppnade.push(n); S.hjartan += g.hj || 0; for (const id of g.saker || []) ge(S, id);
  return { hj: g.hj || 0, saker: [...(g.saker || [])] };
}

// ---------------------------------------------------------------- 🔔 när behöver djuren mig? (notiserna)
// Medan man är borta sjunker behoven i halv takt (tickStore) i högst FRANVARO_MAX minuter. Svar: de tider (minuter
// från nu) då något djur först blir hungrigt, leksuget eller vill gosa: [{ vad: 'mat' | 'leka' | 'gosa', min, namn }]
export function narBehovs(S) {
  const GRANS = { matt: ['mat', 35], lek: ['leka', 30], karlek: ['gosa', 30] }, ut = [];
  for (const [b, [vad, g]] of Object.entries(GRANS)) {
    let bast = null;
    for (const p of S.djur) {
      const min = p.behov[b] <= g ? 0 : (p.behov[b] - g) / (sjunkAv(p, b) * 0.5);
      if (min <= FRANVARO_MAX && (!bast || min < bast.min)) bast = { vad, min: Math.round(min), namn: p.namn };
    }
    if (bast) ut.push(bast);
  }
  return ut.sort((a, c) => a.min - c.min);
}

// ---------------------------------------------------------------- sakerna
export const antalSaker = (S, id) => (S.saker[id] || 0) + S.rum.filter((r) => r.id === id).length;
// KÖP en sak för hjärtan → lådan. Svar: { ok } | { ok: false, rad: hjärtan som fattas }
export function kop(S, id, pris) {
  pris = Math.max(0, Math.round(+pris || 0));
  if (S.hjartan < pris) return { ok: false, rad: pris - S.hjartan };
  S.hjartan -= pris; S.saker[id] = Math.min(99, (S.saker[id] || 0) + 1);
  return { ok: true };
}
export function ge(S, id, n = 1) { S.saker[id] = Math.min(99, (S.saker[id] || 0) + n); }
// STÄLL UT en sak ur lådan (i = u på karet den står i). Svar: det utställda föremålet eller null.
export function stall(S, id, x, y, i = 0) {
  if (!(S.saker[id] > 0) || S.rum.length >= SAKER_MAX) return null;
  if (--S.saker[id] <= 0) delete S.saker[id];
  const r = { u: S.nastaU++, id, x: Math.round(x), y: Math.round(y), ...(i ? { i } : {}) };
  S.rum.push(r); return r;
}
// PLOCKA tillbaka en sak till lådan (det som står i ett kar följer med ner i lådan). Kar med djur i går inte att ta bort.
export function plocka(S, u) {
  const r = S.rum.find((q) => q.u === u); if (!r) return false;
  if (S.djur.some((p) => p.kar === u)) return false;
  for (const q of S.rum.filter((q) => q.i === u || q.u === u)) ge(S, q.id);
  S.rum = S.rum.filter((q) => q.u !== u && q.i !== u);
  return true;
}
// ADOPTERA för hjärtan (det första djuret är gratis – se hjartPris). Svar: djuret | null
export function adoptera(S, val, pris) {
  pris = Math.max(0, Math.round(+pris || 0));
  if (S.hjartan < pris || S.djur.length >= PM_MAX) return null;
  const p = nyttDjur(S, val); if (p) S.hjartan -= pris;
  return p;
}
// DJURET ANVÄNDER EN SAK själv i min minuter: behoven stiger lite (aldrig över 85 – resten är människans jobb).
const BRUK_GER = { sova: { energi: 5 }, leka: { lek: 9 }, aka: { lek: 9, karlek: 1 }, klattra: { lek: 6 }, springa: { lek: 8, energi: -2 }, hoppa: { lek: 8, energi: -2 }, bada: { lek: 7, karlek: 1 }, gomma: { energi: 2, karlek: 2 }, ata: { matt: 4 }, dricka: { vatten: 10 }, pynt: { lek: 1 } };
export function anvand(p, bruk, min) {
  for (const [b, v] of Object.entries(BRUK_GER[bruk] || {})) { if (v > 0 && p.behov[b] >= 85) continue; p.behov[b] = kl(p.behov[b] + v * min, BOTTEN, v > 0 ? 85 : 100); }
}
// vilket bruk passar det djuret just hittar på? (valj → akt) – scenen letar upp en utställd sak med det bruket
export const AKT_BRUK = { sova: ['sova', 'gomma'], leka: ['leka', 'aka'], hoppa: ['hoppa', 'leka', 'aka'], springa: ['springa', 'aka'], sitta: ['klattra', 'gomma', 'sova', 'aka'], tanka: ['pynt', 'klattra'], vandra: ['bada', 'klattra', 'aka'], tigga: ['ata', 'dricka'] };
