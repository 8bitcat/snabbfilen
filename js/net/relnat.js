// 💕 RELATIONERNAS MEDDELANDEN – dejterna och att vara ihop (Carl 2026-12-21, docs/RELATIONER.md). Två vänner skickar
// små meddelanden { k: 'rel', t, … } till varandra:
//   • är vännen inne i världen (playersList() har en spelare med vi === vännens vän-id) går de över jobbkanalen i
//     world.js (sendJob/onJob, to = spelar-id) – direkt, ingen server
//   • annars via pushservern: POST /van/rel (vännens brevlåda vr:<vid> + en pushnotis), som spelet hämtar i samma
//     slinga som SMS:en (js/net/vanpush.js vanOnHamta) och kvitterar med /van/rel/kvittera
//   { t: 'dejt', id, plats, tid, namn }  inbjudan       { t: 'dejtsvar', id, svar: 'ja' | 'nej' }   { t: 'avboka', id }
//   { t: 'traff', id }  vi sågs vid dörren               { t: 'ihop', namn }  vill du bli ihop med mig?
//   { t: 'ihopsvar', svar, sedan }                       { t: 'slut' }  jag har gjort slut
// Varje meddelande har ett eget id (mid). Samma meddelande två gånger (båda vägarna, eller en brevlåda som inte hann
// kvitteras) gör ingenting andra gången – och alla svar kollar dessutom att dejten/frågan är i rätt läge.
// Det som tas emot uppdaterar g.dejter / g.relation (js/core/relation.js), sparas och visas som en ruta eller en lapp.
// Rutorna och 💕-appen ligger i js/core/dejtapp.js (relOnAndrad = rita om, relKrokar = rutorna).
import { sendJob, onJob, worldMyId, playersList } from './world.js';
import { vanEgen, vanLista, VID_RE } from './vanner.js';
import { pushPost, pushPlugin } from './kbkpush.js';
import { vanPushSynka, vanOnHamta } from './vanpush.js';
import { dejtById, laggTillDejt, platsAv, blivIhop, slutaIhop, ihopMed, dejtId } from '../core/relation.js';
import { folkIhop, slutaTraffas } from '../core/folk.js';   // 👥 ihop med en invånare i staden

let A = null;
export const relInit = (A0) => { A = A0; };
const MID_RE = /^[a-z0-9]{6,24}$/, ID_RE = /^[a-z0-9]{6,20}$/;
const TYPER = ['dejt', 'dejtsvar', 'avboka', 'traff', 'ihop', 'ihopsvar', 'slut'];
const jagNamn = () => String(A?.avatar?.name || '?').slice(0, 16);
const auth = () => { const e = vanEgen(A?.avatar); return e ? { vid: e.vid, hemlig: e.hemlig, namn: jagNamn() } : null; };

// ---------- redan sedda meddelanden (per figur, de 200 senaste) ----------
const SETT = 'snabbfilen_rel_sett';
const settGet = () => { try { const v = JSON.parse(localStorage.getItem(SETT) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
function redanSett(mid) {
  const id = A?.avatar?.id; if (!id || !mid) return false;
  const alla = settGet(), lista = Array.isArray(alla[id]) ? alla[id] : [];
  if (lista.includes(mid)) return true;
  alla[id] = [...lista, mid].slice(-200);
  try { localStorage.setItem(SETT, JSON.stringify(alla)); } catch { /* ok */ }
  return false;
}
// ---------- frågan om att bli ihop: vem jag har frågat (ett svar räknas bara då), 14 dagar ----------
const FRAGAT = 'snabbfilen_rel_fragat';
const fragatGet = () => { try { const v = JSON.parse(localStorage.getItem(FRAGAT) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const fragatNyckel = (vid) => `${A?.avatar?.id || ''}:${vid}`;
export const harFragatIhop = (vid) => (fragatGet()[fragatNyckel(vid)] || 0) > Date.now() - 14 * 864e5;
function satFragat(vid, pa) {
  const f = fragatGet(); if (pa) f[fragatNyckel(vid)] = Date.now(); else delete f[fragatNyckel(vid)];
  try { localStorage.setItem(FRAGAT, JSON.stringify(f)); } catch { /* ok */ }
}

// ---------- lyssnare: 💕-appen ritar om, dejtapp.js visar rutorna ----------
const lyssnare = new Set();
export const relOnAndrad = (f) => lyssnare.add(f);
const andrat = () => { try { A?.game?.save?.(); } catch { /* ok */ } lyssnare.forEach((f) => { try { f(); } catch { /* ok */ } }); };
// dejtapp.js fyller i: inbjudan(d), svar(d, ja), avbokad(d), traff(d), ihopFraga(v), ihopJa(v), ihopNej(v), slut(namn)
export const relKrokar = {};
const krok = (namn, ...a) => { try { relKrokar[namn]?.(...a); } catch (e) { console.error('relationer:', e); } };

// ---------- skicka ----------
// m = { t, … }. Är vännen inne: jobbkanalen. Annars servern. Svar: { ok, via } eller { ok: false, fel } (null = offline).
export async function relSkicka(vid, m) {
  if (!A?.avatar || !VID_RE.test(String(vid || '')) || !TYPER.includes(m?.t)) return { ok: false, fel: 'fel' };
  const e = vanEgen(A.avatar); if (!e) return { ok: false, fel: 'fel' };
  const ut = { ...m, mid: dejtId() + Math.random().toString(36).slice(2, 6) };
  const p = playersList().find((x) => x.vi === vid);
  if (p && worldMyId() && sendJob({ k: 'rel', to: p.id, fv: e.vid, namn: jagNamn(), m: ut })) return { ok: true, via: 'varld' };
  await vanPushSynka(A);   // (servern måste veta att vi är vänner)
  const r = await pushPost('/van/rel', { ...auth(), till: vid, m: ut });
  return r ? { ...r, via: 'post' } : null;
}

// ---------- ta emot ----------
// fv = avsändarens vän-id, namn = som servern/kanalen säger, m = meddelandet
export function relTaEmot(fv, namn0, m) {
  const g = A?.game;
  if (!g || !m || typeof m !== 'object' || !TYPER.includes(m.t) || !VID_RE.test(String(fv || ''))) return false;
  const v = vanLista(A.avatar).find((x) => x.vid === fv);
  if (!v) return false;                                            // bara vänner
  if (m.mid !== undefined && (!MID_RE.test(String(m.mid)) || redanSett(String(m.mid)))) return false;
  const namn = String(namn0 || v.namn || '?').slice(0, 16), nu = Date.now();
  const d = ID_RE.test(String(m.id || '')) ? dejtById(g, String(m.id)) : null;
  const minDejt = d && d.vid === fv;
  switch (m.t) {
    case 'dejt': {
      if (d || !ID_RE.test(String(m.id || '')) || !platsAv(m.plats)) return false;
      const tid = +m.tid || 0;
      if (tid < nu - 90 * 60e3 || tid > nu + 8 * 864e5) return false;   // (en gammal eller orimlig inbjudan)
      const ny = laggTillDejt(g, { id: m.id, vid: fv, namn, plats: m.plats, tid, status: 'inbjuden', skapad: nu, av: 'den' });
      andrat(); krok('inbjudan', ny); return true;
    }
    case 'dejtsvar':
      if (!minDejt || d.status !== 'fragad') return false;
      d.status = m.svar === 'ja' ? 'bokad' : 'nej';
      andrat(); krok('svar', d, m.svar === 'ja'); return true;
    case 'avboka':
      if (!minDejt || !['bokad', 'fragad', 'inbjuden'].includes(d.status)) return false;
      d.status = 'avbokad';
      andrat(); krok('avbokad', d); return true;
    case 'traff':
      if (!minDejt || d.status !== 'bokad') return false;
      d.status = 'traffades'; d.traff = nu;
      relSkicka(fv, { t: 'traff', id: d.id });   // (den andra får bekräftelsen – hen ignorerar den om hen redan vet)
      andrat(); krok('traff', d); return true;
    case 'ihop':
      if (ihopMed(g, fv)) { relSkicka(fv, { t: 'ihopsvar', svar: 'ja', sedan: g.relation.sedan }); return true; }   // (redan ihop: säg ja igen)
      if (g.relation) { relSkicka(fv, { t: 'ihopsvar', svar: 'nej' }); return true; }   // man kan bara vara ihop med en
      krok('ihopFraga', { ...v, namn }); return true;
    case 'ihopsvar':
      if (!harFragatIhop(fv)) return false;
      satFragat(fv, false);
      if (m.svar === 'ja' && !g.relation && folkIhop(g)) { relSkicka(fv, { t: 'slut' }); krok('ihopForSent', { ...v, namn }); return true; }   // (jag hann bli ihop med en invånare)
      if (m.svar === 'ja' && !g.relation) {
        if (g.folk?.karlek) slutaTraffas(g);
        const sedan = +m.sedan > nu - 30 * 864e5 && +m.sedan <= nu + 60e3 ? +m.sedan : nu;
        blivIhop(g, { vid: fv, namn, look: v.look }, sedan);
        andrat(); krok('ihopJa', { ...v, namn }); return true;
      }
      if (m.svar !== 'ja') krok('ihopNej', { ...v, namn });
      return true;
    case 'slut':
      if (!ihopMed(g, fv)) return false;
      slutaIhop(g);
      andrat(); krok('slut', namn); return true;
  }
  return false;
}

// jobbkanalen: bara meddelanden till mig, och avsändaren måste vara den spelare som har vän-id:t
onJob((ev) => {
  const x = ev?.m;
  if (!A || x?.k !== 'rel' || x.to !== worldMyId() || !x.m) return;
  const p = playersList().find((q) => q.id === ev.from);
  if (!p || p.vi !== x.fv) return;
  relTaEmot(x.fv, String(p.av?.name || x.namn || ''), x.m);
});

// ---------- brevlådan hos servern (vännen var inte inne) ----------
let hamtar = false;
export async function relHamta() {
  const a = auth();
  if (!a || !A?.game || hamtar || !vanLista(A.avatar).length) return 0;
  hamtar = true;
  try {
    const r = await pushPost('/van/rel/hamta', a);
    const lista = Array.isArray(r?.rel) ? r.rel.slice(0, 50) : [];
    if (!lista.length) return 0;
    for (const x of lista.sort((p, q) => (p?.t || 0) - (q?.t || 0))) { if (x && typeof x === 'object') relTaEmot(String(x.fvid || ''), String(x.fran || ''), x.m); }
    await pushPost('/van/rel/kvittera', { ...a, ids: lista.map((x) => x?.id).filter(Boolean) });
    return lista.length;
  } finally { hamtar = false; }
}
vanOnHamta(() => relHamta());
// ett tryck på en 💕-notis (servern: data.rel = vännens vän-id) → hämta direkt och öppna 💕 Dejter
let tryck = false;
export function relLyssnaPaTryck() {
  const P = pushPlugin();
  if (!P || tryck) return;
  tryck = true;
  try { P.addListener('pushNotificationActionPerformed', (e) => { if (e?.notification?.data?.rel) relHamta().then(() => krok('oppna')); })?.catch?.(() => {}); } catch { /* ok */ }
}
// fråga om att bli ihop (svaret kommer som 'ihopsvar')
export async function relFragaIhop(vid) {
  satFragat(vid, true);
  const r = await relSkicka(vid, { t: 'ihop', namn: jagNamn() });
  if (!r?.ok) satFragat(vid, false);
  return r;
}
