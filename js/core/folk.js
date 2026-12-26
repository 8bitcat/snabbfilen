// 👥 FOLK I STAN – spelarens egen relation med varje invånare, och 💬 stunderna som bestämmer hur mycket man hinner
// umgås (Carl 2026-12-25). Den här modulen är REGLERNA: ingen skärm, inget nät, inga ljud. Upplägget: docs/INVANARE.md.
//   • siffrorna: js/data/folk-balans.js · personerna: js/data/invanare.js · replikerna: js/data/invanare-prat.js
//   • rutorna (personkortet, appen, «stunderna räcker inte»): js/core/folkapp.js · scenen man går till: js/scenes/stund.js
//
// g.folk = { v: 1, st, vaken, godis, godisKo, p: { [id]: P }, karlek, bjuden, tack }
//   st = stunder kvar i dag · vaken = spelminuter vaken sedan mätaren fylldes senast · godis = bitar Kompisgodis
//   P = { r: poäng 0–100, s: högsta steget 0–5, m: dagen ni möttes, d: { dag, prata, pres, stor }, n: { [akt]: antal },
//         kap: läst i berättelsen, sak: 1 om minnessaken är hämtad, minne: [{ dag, akt, v }] (de senaste), prat: nästa samtal }
//   karlek = null | { id, status: 'kar' | 'par' | 'gift', sedan: dag, dejter, bor: 0|1, gift: dag }
//     (fria: 1 = har svarat ja på frieriet, vigseln i Söderkyrkan är kvar)
//   bjuden = null | { id, akt, dag } – en bästa vän (eller partnern) hör av sig och bjuder just den dagen
import { STEG, BANK, BONUS_GLAD, VAKEN_MIN, GODIS_ANTAL, AKT, TAKT, FORSTA_MOTET, SVAR, HUMOR_BONUS, GILLAR_BONUS, PRESENTER, KARLEK } from '../data/folk-balans.js';
import { INVANARE, BERATTELSER, invanare } from '../data/invanare.js';

export const KURSER = ['social1', 'social2', 'social3'];   // Socialiseringskursens tre delar (js/game.js COURSES)
export const AKTER = Object.keys(AKT);
const heltal = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
const tiondel = (v) => Math.max(0, Math.min(100, Math.round((+v || 0) * 10) / 10));
const h32 = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 15)) >>> 0; };
const stegFor = (r) => { let s = 0; for (let i = 1; i < STEG.length; i++) if (r >= STEG[i]) s = i; return s; };

// ---------- sparfilen ----------
export const tomFolk = () => ({ v: 1, st: BANK[0], vaken: 0, godis: 0, p: {}, karlek: null, bjuden: null });
function cleanP(p) {
  if (!p || typeof p !== 'object') return null;
  const r = tiondel(p.r), n = {};
  for (const k of AKTER) if ((p.n?.[k] | 0) > 0) n[k] = heltal(p.n[k], 0, 99999);
  return { ...p, r, s: Math.max(stegFor(r), heltal(p.s, 0, 5)), m: heltal(p.m, 0, 1e7), n, kap: heltal(p.kap, 0, 9), sak: p.sak ? 1 : 0, prat: heltal(p.prat, 0, 1e6),
    d: { dag: heltal(p.d?.dag, 0, 1e7), prata: p.d?.prata ? 1 : 0, pres: p.d?.pres ? 1 : 0, stor: p.d?.stor ? 1 : 0 },
    minne: (Array.isArray(p.minne) ? p.minne : []).filter((m) => m && AKT[m.akt]).slice(-6).map((m) => ({ dag: heltal(m.dag, 0, 1e7), akt: m.akt, v: String(m.v || 'van').slice(0, 5) })) };
}
export function cleanFolk(f) {
  if (!f || typeof f !== 'object') return tomFolk();
  const p = {};
  // (okända id – en person från en nyare version – följer med orörda)
  for (const [id, x] of Object.entries(f.p && typeof f.p === 'object' ? f.p : {})) { if (!invanare(id)) { p[id] = x; continue; } const c = cleanP(x); if (c) p[id] = c; }
  const k = f.karlek, vem = k && invanare(k.id);
  const karlek = vem && !vem.barn && !vem.baraVan && p[k.id] && ['kar', 'par', 'gift'].includes(k.status)
    ? { id: k.id, status: k.status, sedan: heltal(k.sedan, 0, 1e7), dejter: heltal(k.dejter, 0, 9999), bor: k.bor ? 1 : 0, gift: k.status === 'gift' ? heltal(k.gift, 0, 1e7) : 0, ...(k.fria && k.status === 'par' ? { fria: 1 } : {}) } : null;
  const b = f.bjuden && invanare(f.bjuden.id) && AKT[f.bjuden.akt] ? { id: f.bjuden.id, akt: f.bjuden.akt, dag: heltal(f.bjuden.dag, 0, 1e7) } : null;
  return { ...f, v: 1, st: heltal(f.st, 0, BANK[3] + 1), vaken: heltal(f.vaken, 0, 1e7), godis: heltal(f.godis, 0, 9999), p, karlek, bjuden: b };
}
export function folkOf(g) { if (!g.folk) g.folk = tomFolk(); return g.folk; }

// ---------- stunderna ----------
export const kursDelar = (g) => KURSER.filter((id) => g?.edu?.[id]?.klar).length;
export const bank = (g) => BANK[kursDelar(g)];
export const stunder = (g) => folkOf(g).st;
// morgonen: fylls på om man har varit vaken länge nog sedan sist (en tupplur räknas inte). Svar: { fylld, bonus, st }
export function vakna(g, vakenMin) {
  const f = folkOf(g);
  f.vaken += Math.max(0, Math.round(vakenMin || 0));
  if (f.vaken < VAKEN_MIN) return { fylld: false, bonus: false, st: f.st };
  const bonus = (g.lycka ?? 0) >= BONUS_GLAD.lycka && (g.hygien ?? 0) >= BONUS_GLAD.hygien;
  f.vaken = 0; f.st = bank(g) + (bonus ? BONUS_GLAD.stunder : 0);
  valjBjuden(g);
  return { fylld: true, bonus, st: f.st };
}
export const godis = (g) => folkOf(g).godis;
export function kopteGodis(g, antal = GODIS_ANTAL) { folkOf(g).godis += antal; return g.folk.godis; }
export function atGodis(g) {
  const f = folkOf(g), max = bank(g);
  if (f.godis < 1 || f.st >= max) return false;
  f.godis -= 1; f.st = max; return true;
}

// ---------- relationen ----------
const TOM = Object.freeze({ r: 0, s: 0, m: 0, d: { dag: 0 }, n: {}, kap: 0, sak: 0, minne: [], prat: 0 });
export const person = (g, id) => folkOf(g).p[id] || TOM;
export const poang = (g, id) => person(g, id).r;
export const steg = (g, id) => person(g, id).s | 0;
export const mott = (g, id) => person(g, id).m > 0;
export const antalMotta = (g) => INVANARE.filter((q) => mott(g, q.id)).length;
export const saker = (g, id) => { const n = person(g, id).n; return AKTER.reduce((s, k) => s + (AKT[k].stor ? n[k] | 0 : 0), 0); };
// humöret i dag: 'lugn' eller 'kul' (oftast personens eget, ibland tvärtom)
export function humor(g, id) { const q = invanare(id); if (!q) return 'lugn'; return h32(id + ':' + (g.day | 0)) % 10 < 3 ? (q.humor === 'kul' ? 'lugn' : 'kul') : q.humor; }
const HUMOR_AKT = { lugn: ['bank', 'fika', 'hemma'], kul: ['middag', 'bio', 'klubb'] };
export const gillarIdag = (g, id, akt) => HUMOR_AKT[humor(g, id)].includes(akt);
// hur man gör saken ihop: 'van' (vänner) · 'nara' (god vän och uppåt) · 'par' (kärleken i ens liv)
export function variant(g, id) { const k = folkOf(g).karlek; if (k && k.id === id) return 'par'; return steg(g, id) >= 3 ? 'nara' : 'van'; }

export function pris(g, id, akt) {
  const a = AKT[akt], b = folkOf(g).bjuden, bjuder = !!(b && b.id === id && b.akt === akt && b.dag === g.day);
  return { st: Math.max(1, a.st - (bjuder ? 1 : 0)), kr: bjuder ? 0 : a.kr, bjuder };
}
// går det just nu? { ok } eller { ok: false, skal: 'barn' | 'steg' | 'dag' | 'stunder' | 'pengar', … }
export function kan(g, id, akt, { kr = null } = {}) {
  const a = AKT[akt], q = invanare(id);
  if (!a || !q) return { ok: false, skal: 'finnsinte' };
  if (q.barn && !a.barn) return { ok: false, skal: 'barn' };
  if (steg(g, id) < a.steg) return { ok: false, skal: 'steg', steg: a.steg };
  const d = person(g, id).d, idag = d.dag === g.day;
  if (idag && ((akt === 'prata' && d.prata) || (akt === 'present' && d.pres) || (a.stor && d.stor))) return { ok: false, skal: 'dag' };
  if ((g.min | 0) + a.min >= 24 * 60) return { ok: false, skal: 'sent' };   // (man hinner inte före midnatt)
  const p = pris(g, id, akt), betala = kr ?? p.kr;
  if (stunder(g) < p.st) return { ok: false, skal: 'stunder', kostar: p.st, har: stunder(g) };
  if (g.money < betala) return { ok: false, skal: 'pengar', kostar: betala };
  return { ok: true, st: p.st, kr: betala, bjuder: p.bjuder };
}
// gör saken: tar stunder och pengar, ger poäng och bokför dagen. Tiden (min) räknas i svaret men dras av den som anropar.
// o = { svar: 'bra' | 'ok' | 'dryg' } för prata, { present: id } för presenten
export function gor(g, id, akt, o = {}) {
  const pres = akt === 'present' ? PRESENTER.find((x) => x.id === o.present) || PRESENTER[0] : null;
  const chk = kan(g, id, akt, pres ? { kr: pres.kr } : {});
  if (!chk.ok) return chk;
  const f = folkOf(g), q = invanare(id), a = AKT[akt], ny = !f.p[id] || !f.p[id].m;
  const P = f.p[id] || (f.p[id] = cleanP({}));
  if (ny) P.m = Math.max(1, g.day | 0);
  if (P.d.dag !== g.day) P.d = { dag: g.day, prata: 0, pres: 0, stor: 0 };
  const v = variant(g, id), innan = P.r, stegInnan = P.s;
  let plus = a.p;
  if (akt === 'prata') plus += (SVAR[o.svar] ?? 0) + (ny ? FORSTA_MOTET + (o.svar === 'dryg' ? -SVAR.dryg : 0) : 0);
  if (pres && pres.sort === q.sort) plus += GILLAR_BONUS;
  if (a.stor && gillarIdag(g, id, akt)) plus += HUMOR_BONUS;
  if (plus > 0) plus *= TAKT[P.s];
  f.st -= chk.st; g.money -= chk.kr;
  if (akt === 'prata') { P.d.prata = 1; P.prat += 1; } else if (akt === 'present') P.d.pres = 1; else P.d.stor = 1;
  P.n[akt] = (P.n[akt] | 0) + 1;
  P.r = Math.max(STEG[P.s], tiondel(P.r + plus));            // (ett steg man har nått försvinner aldrig)
  P.s = Math.max(P.s, stegFor(P.r));
  if (a.stor) { P.minne = [...P.minne, { dag: g.day, akt, v }].slice(-6); if (f.karlek?.id === id) f.karlek.dejter += 1; }
  if (chk.bjuder) f.bjuden = null;
  return { ok: true, plus: tiondel(Math.max(0, P.r - innan)), r: P.r, forsta: ny, nyttSteg: P.s > stegInnan ? P.s : 0, v, min: a.min, st: chk.st, kr: chk.kr, gillade: pres ? pres.sort === q.sort : a.stor ? gillarIdag(g, id, akt) : false };
}

// berättelserna (sex personer): kapitel k öppnas på steg k
export const harBerattelse = (id) => BERATTELSER.includes(id);
export const nyttKapitel = (g, id) => (harBerattelse(id) && person(g, id).kap < Math.min(5, steg(g, id)) ? person(g, id).kap + 1 : 0);
export function lastKapitel(g, id) { const k = nyttKapitel(g, id); if (k) folkOf(g).p[id].kap = k; return k; }
// minnessaken från en bästa vän (en möbel): de sex har egna, alla andra ger ett inramat foto på er två
export const minnessak = (id) => (harBerattelse(id) ? { k: 'minne_' + id, v: 0 } : { k: 'vanfoto', v: INVANARE.findIndex((q) => q.id === id) });
export const kanFaMinne = (g, id) => steg(g, id) >= 5 && !person(g, id).sak;
export function hamtaMinne(g, id) { if (!kanFaMinne(g, id)) return null; folkOf(g).p[id].sak = 1; const s = minnessak(id); (g.storage || (g.storage = [])).push({ ...s }); return s; }

// en bästa vän eller partnern hör av sig och bjuder (väljs på morgonen, samma svar hela dagen)
function valjBjuden(g) {
  const f = folkOf(g), L = INVANARE.filter((q) => steg(g, q.id) >= 5 || f.karlek?.id === q.id);
  f.bjuden = null;
  if (!L.length || h32('bjud' + g.day) % 10 >= 6) return;
  const q = L[h32('vem' + g.day) % L.length], A = HUMOR_AKT[humor(g, q.id)].concat('fika').filter((a) => AKT[a].steg <= steg(g, q.id) && (!q.barn || AKT[a].barn));
  f.bjuden = { id: q.id, akt: A[h32('vad' + g.day) % A.length], dag: g.day };
}
export const bjudenIdag = (g) => { const b = folkOf(g).bjuden; return b && b.dag === g.day ? b : null; };
// dagens tips: någon man inte har träffat än
export function dagensNya(g) { const L = INVANARE.filter((q) => !mott(g, q.id)); return L.length ? L[h32('ny' + g.day) % L.length] : null; }

// ---------- kärleken: samma regler för alla, oavsett kön ----------
export const karleken = (g) => folkOf(g).karlek;
const nej = (skal, x = {}) => ({ ok: false, skal, ...x });
// vad = 'kar' | 'par' | 'flytta' | 'gifta'. skal: 'barn', 'baravan', 'upptagen' (ihop med någon annan), 'steg', 'stunder' (gör mer ihop), 'dejter', 'dagar', 'klart'
export function kanKarlek(g, id, vad) {
  const q = invanare(id), k = folkOf(g).karlek, K = KARLEK[vad];
  if (!q || !K) return nej('finnsinte');
  if (q.barn) return nej('barn');
  if (q.baraVan) return nej('baravan');
  if (g.relation) return nej('upptagen', { namn: g.relation.namn });
  if (k && k.id !== id) return nej('upptagen', { namn: invanare(k.id).namn });
  if (vad === 'kar' ? k : vad === 'par' ? k && k.status !== 'kar' : vad === 'flytta' ? k?.bor : k?.status === 'gift') return nej('klart');
  if (vad !== 'kar' && !k) return nej('kar');
  if ((vad === 'flytta' || vad === 'gifta') && k.status === 'kar') return nej('par');
  if (steg(g, id) < K.steg) return nej('steg', { steg: K.steg });
  if (vad === 'kar' && saker(g, id) < K.stunder) return nej('stunder', { kvar: K.stunder - saker(g, id) });
  if (vad === 'par' && k.dejter < K.dejter) return nej('dejter', { kvar: K.dejter - k.dejter });
  if (vad === 'gifta' && g.day - k.sedan < K.dagar) return nej('dagar', { kvar: K.dagar - (g.day - k.sedan) });
  return { ok: true };
}
export function karlek(g, id, vad) {
  const r = kanKarlek(g, id, vad); if (!r.ok) return r;
  const f = folkOf(g);
  if (vad === 'kar') f.karlek = { id, status: 'kar', sedan: g.day, dejter: 0, bor: 0, gift: 0 };
  else if (vad === 'par') { f.karlek.status = 'par'; f.karlek.sedan = g.day; }
  else if (vad === 'flytta') f.karlek.bor = 1;
  else { f.karlek.status = 'gift'; f.karlek.gift = g.day; delete f.karlek.fria; }
  return { ok: true, karlek: f.karlek };
}
export function slutaTraffas(g) { const k = folkOf(g).karlek; g.folk.karlek = null; return k; }   // (vänskapen finns kvar)
// är man ihop på riktigt ('par' eller 'gift')? Då går det inte att bli ihop med en spelare (js/core/dejtapp.js)
export const folkIhop = (g) => { const k = g?.folk?.karlek; return k && k.status !== 'kar' ? { ...k, namn: invanare(k.id)?.namn || '' } : null; };
// var partnern som bor hos en är just nu: 'jobb' (vardagar, sju timmar från 8, 9 eller 10), 'sover' eller 'hemma'. null = bor inte ihop
export const PARTNER_SOVER = [22 * 60 + 30, 6 * 60 + 30];
export function partnerJobb(g, id) { const fran = (8 + h32('jobb' + id) % 3) * 60; return ((Math.max(1, g.day | 0) - 1) % 7) < 5 ? [fran, fran + 7 * 60] : null; }
export function partnerLage(g) {
  const q = partnerHemma(g); if (!q) return null;
  const m = g.min, J = partnerJobb(g, q.id);
  if (m >= PARTNER_SOVER[0] || m < PARTNER_SOVER[1]) return 'sover';
  return J && m >= J[0] && m < J[1] ? 'jobb' : 'hemma';
}
export const partnerHemma = (g) => { const k = folkOf(g).karlek; return k?.bor ? invanare(k.id) : null; };
