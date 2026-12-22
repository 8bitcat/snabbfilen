// 👫 PET MODE: ETT DJUR IHOP (Carl 2026-12-02: "man ska kunna ha ett djur ihop och bjuda in en annan person att ha
// djuret, man får en notis, eller ett mess att ladda hem appen om man inte är vänner i appen").
// Servern (server/kbk-push /van/djurdela/…) håller djuret: { med, ver, stamp, pet }. Var och en har djuret hemma hos
// sig (pet.delad = { del, med, ver, stamp }); det man gör skickas upp (delaSynk) och den andres version hämtas ner.
//   • en vän i appen: delaBjud → vännen får en notis och en fråga nästa gång hen öppnar pet mode (delaInkorg/delaSvara)
//   • någon annan: delaKod → en kod att skicka i ett meddelande; den löses in i pet mode (delaLosa)
// Utan server (offline, testrobotar utan låtsasserver) svarar allt null och djuret är som vanligt.
import { pushPost, pushPlugin } from './kbkpush.js';
import { vanEgen } from './vanner.js';
import * as PM from '../pets/petmode-sim.js';
import { SPECIES } from '../pets/sprite-data.js';
import { pmStore, pmSpara, pmHem } from '../pets/petmode-lager.js';

const EGEN = 'snabbfilen_petmode_jag';   // { id, name } för den som inte har någon figur i spelet än
const slump = (n) => Array.from({ length: n }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 36)]).join('');
export function delaJag(A) {
  const av = A?.avatar; if (av?.id && av.name) return av;
  let e = null; try { e = JSON.parse(localStorage.getItem(EGEN) || 'null'); } catch { /* ok */ }
  if (!e?.id) { e = { id: 'pm-' + slump(10), name: '' }; try { localStorage.setItem(EGEN, JSON.stringify(e)); } catch { /* ok */ } }
  return e;
}
export function delaSattNamn(A, namn) { const e = delaJag(A); if (A?.avatar?.id && A.avatar.name) return; e.name = String(namn || '').trim().slice(0, 12); try { localStorage.setItem(EGEN, JSON.stringify(e)); } catch { /* ok */ } }
const auth = (A) => { const av = delaJag(A), e = vanEgen(av); return e && av.name ? { vid: e.vid, hemlig: e.hemlig, namn: String(av.name).slice(0, 16) } : null; };
export const delaAuth = (A) => auth(A);   // (js/net/djurhem.js)
const post = async (A, vad, data = {}) => { const a = auth(A); return a ? pushPost('/van/djurdela/' + vad, { ...a, ...data }) : null; };
const snap = (p) => ({ namn: p.namn, species: p.species, breed: p.breed, sex: p.sex, stage: p.stage, seed: p.seed, fodd: p.fodd, drag: p.drag, behov: p.behov, band: p.band, omsorg: p.omsorg });
const kl = (v, a, b) => Math.max(a, Math.min(b, +v || 0));

// serverns version in i mitt djur (ihop = jag har gjort saker sedan sist: det bästa av båda gäller)
function ta(p, r, ihop = false) {
  const q = r.pet; if (!q) return;
  const min = Math.max(0, Math.min(PM.FRANVARO_MAX, (Date.now() - (+r.stamp || Date.now())) / 60000));
  const gammal = { behov: { ...p.behov }, band: p.band, omsorg: p.omsorg, stage: p.stage };
  p.namn = String(q.namn || p.namn).slice(0, 16); p.band = kl(q.band, 0, PM.BAND_MAX); p.omsorg = Math.max(0, +q.omsorg || 0);
  if (['unge', 'ung', 'vuxen'].includes(q.stage)) p.stage = q.stage;
  for (const b of PM.BEHOV) p.behov[b] = kl(q.behov?.[b] ?? 50, PM.BOTTEN, 100);
  if (min > 1) PM.tick(p, min * 0.5);
  if (ihop) { for (const b of PM.BEHOV) p.behov[b] = Math.max(p.behov[b], gammal.behov[b]); p.band = Math.max(p.band, gammal.band); p.omsorg = Math.max(p.omsorg, gammal.omsorg); if (['unge', 'ung', 'vuxen'].indexOf(gammal.stage) > ['unge', 'ung', 'vuxen'].indexOf(p.stage)) p.stage = gammal.stage; }
  p.delad = { del: r.del, med: (r.med || []).join(', ').slice(0, 40), namn: '', ver: +r.ver || 1, stamp: +r.stamp || Date.now(), ...(ihop ? { andrad: true } : {}) };
}
// ett delat djur flyttar in hos mig (eller uppdateras om det redan bor här). Svar: djuret | null
function flyttaIn(r) {
  const S = pmStore(), q = r?.pet; if (!q || !SPECIES[q.species]?.breeds.some((b) => b.id === q.breed && !b.kop)) return null;   // (🐴 ett engångsköpt djur flyttar aldrig in från någon annan)
  let p = S.djur.find((d) => d.delad?.del === r.del);
  if (!p) {
    p = PM.nyttDjur(S, { species: q.species, breed: q.breed, sex: q.sex, namn: q.namn, stage: q.stage, nu: +q.fodd || Date.now(), seed: q.seed || undefined });
    if (!p) return null;
    if (Array.isArray(q.drag) && q.drag.length === 2 && q.drag.every((d) => PM.DRAG[d])) p.drag = q.drag;
    pmHem(p);
  }
  ta(p, r); pmSpara();
  return p;
}

// börja dela (första gången får djuret ett id på servern). Svar: { ok } | null
export async function delaBorja(A, p) {
  if (p.delad?.del) return { ok: true };
  if (p.kop) return { ok: false, fel: 'kop' };   // 🐴 de engångsköpta djuren följer köparens Apple-konto och delas inte (js/pets/kopdjur.js)
  const del = slump(14), r = await post(A, 'ny', { del, pet: snap(p) });
  if (r?.ok) { p.delad = { del, med: '', namn: '', ver: r.ver || 1, stamp: r.stamp || Date.now() }; pmSpara(); }
  return r;
}
export async function delaBjud(A, p, till) { const b = await delaBorja(A, p); if (!b?.ok) return b; return post(A, 'bjud', { del: p.delad.del, till }); }
export async function delaKod(A, p) { const b = await delaBorja(A, p); if (!b?.ok) return b; return post(A, 'kod', { del: p.delad.del }); }
export async function delaLosa(A, kod) { const r = await post(A, 'losa', { kod }); return r?.ok ? { ...r, p: flyttaIn(r) } : r; }
export async function delaInkorg(A) { const r = await post(A, 'hamta'); return r?.ok ? r.inbjudningar || [] : []; }
export async function delaSvara(A, del, ja) { const r = await post(A, 'svara', { del, ja }); return r?.ok && ja ? { ...r, p: flyttaIn(r) } : r; }
export async function delaSluta(A, p) { const del = p.delad?.del; if (!del) return; delete p.delad; pmSpara(); await post(A, 'lamna', { del }); }
export const delaAndrad = (p) => { if (p?.delad) p.delad.andrad = true; };
// synka alla delade djur: skicka det jag gjort, ta emot det den andra gjort. Svar: antal djur som ändrades hos mig
let synkar = false;
export async function delaSynk(A) {
  const S = pmStore(), L = S.djur.filter((p) => p.delad?.del);
  if (!L.length || synkar || !auth(A)) return 0;
  synkar = true; let n = 0;
  try {
    for (const p of L) {
      const d = p.delad, skickar = !!d.andrad;
      const r = await post(A, 'synk', { del: d.del, ver: d.ver, ...(skickar ? { pet: snap(p) } : {}) });
      if (!r) continue;
      if (!r.ok) { if (r.fel === 'finns inte' || r.fel === 'inte ditt djur') { delete p.delad; n++; } continue; }
      if (r.sparat) { d.ver = r.ver; d.stamp = r.stamp; d.med = (r.med || []).join(', ').slice(0, 40); delete d.andrad; }
      else if (r.ver !== d.ver || skickar) { ta(p, r, skickar); n++; }
      else d.med = (r.med || []).join(', ').slice(0, 40);
    }
    if (n) pmSpara();
  } finally { synkar = false; }
  return n;
}
// notisen "X vill ha husdjuret Y ihop med dig": öppna pet mode (frågan visas där)
export function djurDelaInit(A) {
  try { pushPlugin()?.addListener?.('pushNotificationActionPerformed', (e) => { if (e?.notification?.data?.djurdela && !['petmode', 'petaffar'].includes(A.sceneName)) A.openPetmode?.('djurdela'); }); } catch { /* ingen push på webben */ }
}
