// 💕 RELATIONER – dejter, att vara ihop och att gifta sig (Carl 2026-12-21: «Bygg ut så man kan fråga en vän att gå på
// date … Om man dejtat kan man bli ett par … Sen kan man gifta sig i kyrkorna»). Hela upplägget: docs/RELATIONER.md.
//
// Den här modulen är DATAMODELLEN – det som sparas i spelfilen och reglerna som alla delar använder. Den pratar
// inte med nätet och ritar ingenting:
//   • js/net/relnat.js     – meddelandena mellan de två (jobbkanalen i world.js när båda är inne, pushservern annars)
//   • js/core/dejtapp.js   – 💕 Dejter i mobilen (bjuda, svara, påminnelser, pilen, historiken, bli ihop)
//   • js/scenes/kyrka.js   – vigseln i Söderkyrkan (js/net/brollop.js sköter bröllopets meddelanden)
//
// g.relation  = null | { vid, namn, look, status: 'par' | 'gift', sedan, giftSedan, kyrka, firat: { [nyckel]: 1 } }
//   vid = partnerns vän-id (js/net/vanner.js), sedan = ms när ni blev ihop, giftSedan = ms vid vigseln,
//   firat = vilka årsdagar spelet redan har visat ('v1' en vecka, 'm1'…'m11' månader, 'a1'… år).
// g.dejter    = [{ id, vid, namn, plats, tid, status, skapad, av, traff }]  (högst MAX_DEJTER, nyast sist)
//   status: 'fragad' (jag har frågat, väntar svar) | 'inbjuden' (jag har fått frågan) | 'bokad' | 'nej' | 'avbokad'
//           | 'traffades' (vi sågs) | 'missad' (tiden gick utan att vi sågs)
//   av = 'jag' | 'den' (vem som bjöd), tid = ms (riktig tid), traff = ms när vi sågs.
import { $t } from './i18n.js';

export const MAX_DEJTER = 60;
const VID_RE = /^[0-9a-f]{16}$/;
const ID_RE = /^[a-z0-9]{6,20}$/;
const H = 3600e3, DAG = 24 * H;

// dejtställena: husen i staden (js/city/map.js) – pilen (A.guideTo) och dörren finns för alla
export const DEJTPLATSER = [
  { id: 'kafe', hus: 'kafe', icon: '☕', namn: () => $t('Kaféet') },
  { id: 'glass', hus: 'kiosk', icon: '🍦', namn: () => $t('Glasståndet i parken') },
  { id: 'bio', hus: 'bio', icon: '🎬', namn: () => $t('Bio Pixel') },
  { id: 'pizza', hus: 'pizzeria', icon: '🍕', namn: () => $t('Pizzeria Napoli') },
  { id: 'paviljong', hus: 'paviljong', icon: '🎺', namn: () => $t('Musikpaviljongen') },
  { id: 'klubb', hus: 'ls_hus2', icon: '🪩', namn: () => $t('Neonklubben') },
];
export const platsAv = (id) => DEJTPLATSER.find((p) => p.id === id) || null;

// när en dejt räknas: från 30 min före till 90 min efter den bestämda tiden
export const DEJT_FONSTER = [-30 * 60e3, 90 * 60e3];
export const PAMINN_FORE = 15 * 60e3;   // påminnelsen kommer 15 min före (telefonen och spelet)

export const dejtId = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 16);

function cleanDejt(d) {
  if (!d || typeof d !== 'object' || !ID_RE.test(String(d.id)) || !VID_RE.test(String(d.vid)) || !platsAv(d.plats)) return null;
  const ST = ['fragad', 'inbjuden', 'bokad', 'nej', 'avbokad', 'traffades', 'missad'];
  return { id: String(d.id), vid: String(d.vid), namn: String(d.namn || '').slice(0, 16), plats: d.plats, tid: +d.tid || 0, status: ST.includes(d.status) ? d.status : 'missad', skapad: +d.skapad || 0, av: d.av === 'den' ? 'den' : 'jag', traff: +d.traff || 0 };
}
export function cleanDejter(a) { return (Array.isArray(a) ? a : []).map(cleanDejt).filter(Boolean).slice(-MAX_DEJTER); }
export function cleanRelation(r) {
  if (!r || typeof r !== 'object' || !VID_RE.test(String(r.vid))) return null;
  const firat = {};
  for (const k of Object.keys(r.firat && typeof r.firat === 'object' ? r.firat : {})) if (/^(v1|m\d{1,2}|a\d{1,3})$/.test(k)) firat[k] = 1;
  return { vid: String(r.vid), namn: String(r.namn || '').slice(0, 16), look: r.look && typeof r.look === 'object' ? r.look : null, status: r.status === 'gift' ? 'gift' : 'par', sedan: +r.sedan || Date.now(), giftSedan: r.status === 'gift' ? +r.giftSedan || Date.now() : 0, kyrka: String(r.kyrka || '').slice(0, 24), firat };
}

// ---------- frågor om läget ----------
export const ihopMed = (g, vid) => !!(g?.relation && (!vid || g.relation.vid === vid));
export const giftMed = (g, vid) => ihopMed(g, vid) && g.relation.status === 'gift';
export const traffadeDejter = (g, vid) => (g?.dejter || []).filter((d) => d.status === 'traffades' && (!vid || d.vid === vid));
// man kan fråga om att bli ihop när man har träffats på minst en dejt och ingen av er är ihop med någon annan
export const kanFragaIhop = (g, vid) => !g?.relation && traffadeDejter(g, vid).length > 0;
// bokade dejter som inte har passerat (närmast först)
export function kommandeDejter(g, nu = Date.now()) {
  return (g?.dejter || []).filter((d) => (d.status === 'bokad' || d.status === 'fragad' || d.status === 'inbjuden') && d.tid + DEJT_FONSTER[1] > nu).sort((a, b) => a.tid - b.tid);
}
// dejten som pågår just nu (inom fönstret), om någon
export const pagaendeDejt = (g, nu = Date.now()) => (g?.dejter || []).find((d) => d.status === 'bokad' && nu >= d.tid + DEJT_FONSTER[0] && nu <= d.tid + DEJT_FONSTER[1]) || null;
// bokade dejter vars fönster har gått ut blir 'missad' (anropas när spelet startar och då och då)
export function stadaDejter(g, nu = Date.now()) {
  let n = 0;
  for (const d of g?.dejter || []) {
    if ((d.status === 'bokad' || d.status === 'fragad' || d.status === 'inbjuden') && nu > d.tid + DEJT_FONSTER[1]) { d.status = d.status === 'bokad' ? 'missad' : 'avbokad'; n++; }
  }
  return n;
}
export function laggTillDejt(g, d) {
  const x = cleanDejt(d); if (!x) return null;
  g.dejter = [...(g.dejter || []).filter((q) => q.id !== x.id), x].slice(-MAX_DEJTER);
  return x;
}
export const dejtById = (g, id) => (g?.dejter || []).find((d) => d.id === id) || null;

// ---------- att vara ihop ----------
export function blivIhop(g, v, nu = Date.now()) {
  g.relation = cleanRelation({ vid: v.vid, namn: v.namn, look: v.look, status: 'par', sedan: nu, firat: {} });
  return g.relation;
}
export function gifta(g, kyrka, nu = Date.now()) {
  if (!g.relation) return null;
  g.relation.status = 'gift'; g.relation.giftSedan = nu; g.relation.kyrka = String(kyrka || 'soderkyrkan');
  return g.relation;
}
export function slutaIhop(g) { const r = g.relation; g.relation = null; return r; }

// hur länge ni har varit ihop, i ord ("3 dagar", "2 månader", "1 år och 4 månader")
export function hurLange(fran, nu = Date.now()) {
  const d = Math.max(0, Math.floor((nu - fran) / DAG));
  if (d < 1) return $t('sedan i dag');
  if (d < 14) return d === 1 ? $t('1 dag') : $t`${d} dagar`;
  const m = manaderMellan(fran, nu);
  if (m < 2) { const v = Math.floor(d / 7); return $t`${v} veckor`; }
  if (m < 12) return $t`${m} månader`;
  const ar = Math.floor(m / 12), rest = m % 12;
  const as = ar === 1 ? $t('1 år') : $t`${ar} år`;
  return rest ? (rest === 1 ? $t`${as} och 1 månad` : $t`${as} och ${rest} månader`) : as;
}
export function manaderMellan(fran, nu = Date.now()) {
  const a = new Date(fran), b = new Date(nu);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) m--;
  return Math.max(0, m);
}
// årsdagarna: en vecka, varje månad det första året och sedan varje år – { nyckel, tid, text }
export function arsdagar(r, antal = 24) {
  if (!r) return [];
  const bas = r.status === 'gift' && r.giftSedan ? r.giftSedan : r.sedan, gift = r.status === 'gift' && r.giftSedan;
  const out = [];
  if (!gift) out.push({ nyckel: 'v1', tid: bas + 7 * DAG, text: $t`💕 En vecka sedan ni blev ihop, du och ${r.namn}!` });
  const d0 = new Date(bas);
  for (let m = 1; m <= 11 && out.length < antal; m++) {
    const t = new Date(d0.getFullYear(), d0.getMonth() + m, d0.getDate(), d0.getHours(), d0.getMinutes()).getTime();
    out.push({ nyckel: 'm' + m, tid: t, text: gift ? $t`💍 ${m} månader sedan bröllopet med ${r.namn}!` : m === 1 ? $t`💕 En månad tillsammans med ${r.namn}!` : $t`💕 ${m} månader tillsammans med ${r.namn}!` });
  }
  for (let a = 1; a <= 50 && out.length < antal; a++) {
    const t = new Date(d0.getFullYear() + a, d0.getMonth(), d0.getDate(), d0.getHours(), d0.getMinutes()).getTime();
    out.push({ nyckel: 'a' + a, tid: t, text: gift ? (a === 1 ? $t`💍 Ett år sedan ni gifte er, du och ${r.namn}! Grattis på bröllopsdagen!` : $t`💍 ${a} år sedan ni gifte er, du och ${r.namn}! Grattis på bröllopsdagen!`) : (a === 1 ? $t`💕 Ett år tillsammans med ${r.namn}! Grattis!` : $t`💕 ${a} år tillsammans med ${r.namn}! Grattis!`) });
  }
  return out;
}
// årsdagen som ska firas nu (har passerat men inte visats) – den senaste, och alla äldre markeras som firade
export function arsdagAttFira(g, nu = Date.now()) {
  const r = g?.relation; if (!r) return null;
  const pass = arsdagar(r, 80).filter((a) => a.tid <= nu && !r.firat[a.nyckel]);
  if (!pass.length) return null;
  for (const a of pass) r.firat[a.nyckel] = 1;
  const sista = pass[pass.length - 1];
  return nu - sista.tid < 3 * DAG ? sista : null;   // (en gammal årsdag som man missade visas inte i efterhand)
}
// text till namnskylten / spelarkortet
export function relationText(r) {
  if (!r) return '';
  return r.status === 'gift' ? $t`💍 Gift med ${r.namn}` : $t`💕 Ihop med ${r.namn}`;
}
