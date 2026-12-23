// BO IHOP (Carl 2026-10-02: "gör alternativ A") – två spelare flyttar ihop på riktigt: de delar
// hem, möbler och trädgård, båda sover där och hyran delas på två (game.js hyra). Det fungerar
// även när den andra inte är online – båda sparfilerna har en kopia av det delade hemmet
// (game.js samboSnap/samboAdopt) och när ni ses igen tar den äldre kopian över den nyare.
//
// Protokollet går över jobbkanalen i world.js ({ k: 'sambo', t, to, key, … }, to = mottagarens
// spelar-id, key = avsändarens fasta nyckel):
//   bjud  värden → den andra: "flytta in hos mig" (hem, hyran var)
//   ja    svaret (nej = tackade nej)
//   inflytt  värden → den inflyttade: välkommen – här är hemmet (snap)
//   synk  hemmets senaste version (ver, stamp, snap) – skickas när den andra syns online och
//         när min version ändras; mottagaren tar över om avsändarens är nyare, annars svarar den
//         med sin egen
//   ut    flytta isär (den inflyttade får tillbaka sitt gamla hem, värden bor kvar)
// Hushållets id (hu = 'sb-' + kort hash av de två nycklarna) gör att ni är i SAMMA rum hemma
// (world.js myScene) och att den som hälsar på hamnar hos er båda.
import { sendJob, onJob, worldMyId, worldMyKey, playersList } from './world.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { homeOf, fmt } from '../game.js';
import { $t } from '../core/i18n.js';
import { vanLista, vanNyNyckel } from './vanner.js';
import { vanSamboBjud, vanSamboHamta } from './vanpush.js';
import { pushPlugin } from './kbkpush.js';

export function hushOf(k1, k2) {
  const s = [String(k1), String(k2)].sort().join('|');
  let h1 = 0x811c9dc5, h2 = 0x1234567;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2654435761) >>> 0; }
  return 'sb-' + (h1.toString(36) + h2.toString(36)).slice(0, 10);
}
let A = null;
let pending = null;          // inbjudan jag skickat: { to, key, until }
let accepted = null;         // inbjudan jag tackat ja till och väntar på inflytt: { key, until }
let lastSent = { key: null, ver: -1, id: null };
const send = (m) => sendJob({ k: 'sambo', key: worldMyKey(), ...m });
// 🔑 Sambon känns igen på sin spelarnyckel – eller på hushållet (hu), om nyckeln har bytts (spelarbugg 23 dec: «it kicked
// me out the farm»). Nyckeln = webbläsarens/appens nätnyckel + figurens id (world.js myKey), och byts den hos den ena
// (ny nätnyckel, nytt figur-id) med sparfilen kvar, svarade den andra förut 'ut' på varje synk: den inflyttade kastades ut
// och värden blev kvar som sambo med en nyckel som aldrig mer syns, så att de inte kunde flytta ihop igen («upptagen»).
// Hushållets id räknas ur båda nycklarna vid inflytten och följer med i varje synk och i närvaron (world.js myHu), och
// bara de två i hushållet har det i sin sparfil. Den nya nyckeln sparas (samboNyNyckel), sedan synkas allt som vanligt.
const sammaHushall = (S, hu) => !!(S?.hu && hu && hu === S.hu);
const partner = () => {
  const S = A?.game?.sambo;
  if (!S) return null;
  const l = playersList(), jag = worldMyKey();
  const p = l.find((x) => x.key === S.key);
  if (p) return p;
  const q = l.find((x) => x.key && x.key !== jag && sammaHushall(S, x.hu));   // (närvaron: samma hushåll, ny nyckel)
  if (q) samboNyNyckel(S, q.key);
  return q || null;
};
function samboNyNyckel(S, key, namn) {
  key = String(key || '').slice(0, 64);
  if (!key || key === S.key) return;
  const gammal = S.key;
  S.key = key;
  if (namn) S.namn = String(namn).slice(0, 16);
  vanNyNyckel(A.avatar, gammal, key);   // (vännen i 💛 Vänner har samma nyckel – annars blir hen två när ni blir vänner igen)
  lastSent = { key: null, ver: -1, id: null };
  A.game.save();
}
export const samboPartnerOnline = () => !!partner();

// värden bjuder in någon i 👥-listan
export function inviteSambo(p) {
  const g = A.game;
  if (g.sambo) { toast($t`🏠 Du bor redan ihop med ${g.sambo.namn}.`, 'bad'); return false; }
  if (!p?.key) { toast($t('🏠 Den spelaren har en för gammal version – be hen ladda om sidan.'), 'bad'); return false; }
  pending = { to: p.id, key: p.key, until: Date.now() + 120000 };
  send({ t: 'bjud', to: p.id, namn: String(A.avatar?.name || '').slice(0, 16), hem: g.home, hyra: Math.ceil(g.homeInfo.rent / 2), full: g.homeInfo.rent });
  const vem = p.av?.name || $t('kompisen');
  toast($t`🏠 Du har frågat ${vem} om ni ska flytta ihop. Väntar på svar …`, 'good');
  return true;
}
// 📲 FRÅGA EN VÄN SOM INTE ÄR INNE (v0.187, 2026-12-07): förut gick det bara att flytta ihop med någon som råkade stå
// i 👥-listan just då. Nu har varje vän i 💛 Vänner knappen 🏠. Är vännen inne går frågan direkt (inviteSambo). Annars
// får vännens telefon en notis (servern, /van/sambo) och frågan sparas här i ett dygn: så fort vännen syns i
// Pixelstaden ställer mitt spel den av sig självt (samboInit). Vännen ser under tiden en ruta om att frågan väntar.
const VANTAR = 'snabbfilen_sambofraga';   // { mig (min nyckel), key, vid, namn, until }
const vantarGet = () => { try { const v = JSON.parse(localStorage.getItem(VANTAR) || 'null'); return v && v.mig === worldMyKey() && Date.now() < v.until ? v : null; } catch { return null; } };
const vantarSet = (v) => { try { if (v) localStorage.setItem(VANTAR, JSON.stringify(v)); else localStorage.removeItem(VANTAR); } catch { /* ok */ } };
export const samboVantar = () => vantarGet();
// v = vännen ur vanLista ({ vid, key, namn })
export async function samboFragaVan(v) {
  const g = A?.game;
  if (!g || !v) return false;
  if (g.sambo) { toast($t`🏠 Du bor redan ihop med ${g.sambo.namn}.`, 'bad'); return false; }
  const p = playersList().find((x) => (v.key && x.key === v.key) || (v.vid && x.vi === v.vid));
  if (p) return inviteSambo(p);
  const r = await vanSamboBjud(A, v.vid);
  if (!r) { toast($t('🏠 Det gick inte att skicka frågan just nu – försök igen om en stund.'), 'bad'); return false; }
  if (!r.ok) { toast(r.fel === 'för många frågor i dag' ? $t('🏠 Du har frågat många gånger i dag – vänta till i morgon.') : $t('🏠 Det gick inte att skicka frågan just nu – försök igen om en stund.'), 'bad'); return false; }
  vantarSet({ mig: worldMyKey(), key: v.key || null, vid: v.vid, namn: String(v.namn || '').slice(0, 16), until: Date.now() + 24 * 3600000 });
  play('pling');
  toast($t`📲 ${v.namn} har fått frågan om ni ska flytta ihop. Den visas så fort ni båda är i Pixelstaden.`, 'good');
  return true;
}
// frågor till MIG som väntar på servern: är avsändaren inne kommer den riktiga frågan av sig själv, annars en ruta
const hanterade = new Set();
let kollar = false;
export async function samboKollaFragor() {
  if (kollar || !A?.avatar?.name || !A.game || A.game.sambo || !vanLista(A.avatar).length) return;
  kollar = true;
  try {
    const nya = (await vanSamboHamta(A)).filter((x) => x && !hanterade.has(String(x.id)));
    nya.forEach((x) => hanterade.add(String(x.id)));
    const x = nya.at(-1);
    if (!x || playersList().some((p) => p.vi === x.fvid)) return;
    const van = vanLista(A.avatar).find((q) => q.vid === x.fvid), namn = esc(String(x.fran || $t('En vän')).slice(0, 16));
    play('knock');
    openModal($t('🏠 Flytta ihop?'), `<p style="font-size:var(--f2);margin-top:0">${$t`<b>${namn}</b> vill flytta ihop med dig! Ni delar hem, möbler och trädgård, och hyran delas på två.`}</p>
      <p style="font-size:var(--f2)">${$t`${namn} är inte i Pixelstaden just nu. Frågan kommer av sig själv så fort ni båda är här samtidigt.`}</p>`, [
      ...(van ? [{ label: $t('💬 Skriv ett SMS'), onClick: async () => { closeModal(); try { (await import('../core/smsapp.js')).openSamtal(A, van); } catch { /* ok */ } } }] : []),
      { label: $t('Okej'), cls: 'btn-go', onClick: closeModal },
    ]);
  } catch { /* offline */ } finally { kollar = false; }
}
// flytta isär (från 👥-rutan)
export function splitSambo() {
  const g = A.game, S = g.sambo;
  if (!S) return;
  const p = partner();
  if (p) send({ t: 'ut', to: p.id, hu: S.hu, namn: String(A.avatar?.name || '').slice(0, 16) });
  const was = g.flyttaIsar();
  lastSent = { key: null, ver: -1, id: null };
  play('door');
  const hem = $t(homeOf(g.home).name), ut = was?.namn || $t('Kompisen');
  toast(was?.roll === 'inflyttad' ? $t`🏠 Du flyttade isär från ${was.namn} – välkommen hem till ${hem}!` : $t`🏠 Ni har flyttat isär. ${ut} flyttar ut – ${hem} är ditt igen.`, 'good');
  reloadHome();
}
// rummet ritas om när hemmet ändrats (inte mitt i Möblera eller sömnen)
function reloadHome() {
  if (!A || (A.sceneName !== 'room' && A.sceneName !== 'city')) return;
  if (A.sceneName === 'room' && (A.scene?.asleep || document.body.classList.contains('decor-on'))) return;
  if (A.sceneName === 'room') A.go('room');
}
function sendSynk(p) {
  const g = A.game, S = g.sambo;
  if (!S || !p) return;
  lastSent = { key: S.key, ver: S.ver, id: p.id };
  send({ t: 'synk', to: p.id, ver: S.ver, stamp: S.stamp, hem: S.hem, hu: S.hu, namn: String(A.avatar?.name || '').slice(0, 16), snap: g.samboSnap() });
}

onJob((ev) => {
  const m = ev?.m;
  if (!A || m?.k !== 'sambo' || m.to !== worldMyId()) return;
  const g = A.game, from = ev.from, S = g.sambo;
  const namn = esc(String(m.namn || $t('En kompis')).slice(0, 16));
  const kompis = String(m.namn || $t('kompisen'));
  if (m.t === 'bjud') {
    if (S) { send({ t: 'nej', to: from, namn: A.avatar?.name, why: 'upptagen' }); return; }
    const H = homeOf(m.hem);
    play('knock');
    openModal($t('🏠 Flytta ihop?'), `<p style="font-size:var(--f2);margin-top:0">${$t`<b>${namn}</b> vill att du flyttar in i ${esc(H.icon)} <b>${esc($t(H.name))}</b>!`}</p>
      <p style="font-size:var(--f2)">${$t`Ni delar hem, möbler och trädgård och kan sova där båda två. Hyran delas: <b>${fmt(m.hyra | 0)}</b> var i veckan (i stället för ${fmt(m.full | 0)}). Ditt eget hem sparas – flyttar ni isär får du tillbaka det.`}</p>`, [
      { label: $t('🏠 Flytta in!'), cls: 'btn-go', onClick: () => { closeModal(); accepted = { key: m.key, until: Date.now() + 120000 }; send({ t: 'ja', to: from, namn: String(A.avatar?.name || '').slice(0, 16) }); toast($t`🏠 Du flyttar in hos ${kompis} …`, 'good'); } },
      { label: $t('Nej tack'), onClick: () => { closeModal(); send({ t: 'nej', to: from, namn: A.avatar?.name }); } },
    ]);
    return;
  }
  if (m.t === 'nej') {
    if (pending?.to === from) { pending = null; toast(m.why === 'upptagen' ? $t`🏠 ${namn} bor redan ihop med någon.` : $t`🏠 ${namn} vill inte flytta ihop just nu.`); }
    return;
  }
  if (m.t === 'ja') {
    if (!pending || pending.to !== from || pending.key !== m.key || Date.now() > pending.until || S) return;
    pending = null;
    const hu = hushOf(worldMyKey(), m.key);
    g.flyttaIhop({ key: m.key, namn: m.namn, hem: g.home, roll: 'vard', hu });
    send({ t: 'inflytt', to: from, namn: String(A.avatar?.name || '').slice(0, 16), hem: g.home, hu, snap: g.samboSnap() });
    lastSent = { key: m.key, ver: g.sambo.ver, id: from };
    play('fanfare');
    toast($t`🏠 ${namn} flyttar in hos dig! Ni delar hem och hyra – ${fmt(g.hyra)} var i veckan.`, 'good');
    return;
  }
  if (m.t === 'inflytt') {
    if (!accepted || accepted.key !== m.key || Date.now() > accepted.until || S) return;
    accepted = null;
    g.flyttaIhop({ key: m.key, namn: m.namn, hem: m.hem, roll: 'inflyttad', hu: m.hu, snap: m.snap });
    lastSent = { key: m.key, ver: g.sambo.ver, id: from };
    play('fanfare');
    toast($t`🏠 Välkommen hem till ${$t(homeOf(g.home).name)} – du bor nu ihop med ${kompis}! Hyran: ${fmt(g.hyra)} i veckan.`, 'good');
    if (A.sceneName === 'room') { A.roomSub = 0; A.go('room'); }
    return;
  }
  if (m.t === 'synk') {
    // någon som tror att vi bor ihop – men det gör vi inte (längre): säg det
    // (min sambo med en ny nyckel – samma hushåll: spara nyckeln och synka vidare)
    if (S && S.key !== m.key && sammaHushall(S, m.hu)) samboNyNyckel(S, m.key, m.namn);
    if (!S || S.key !== m.key) { send({ t: 'ut', to: from, namn: String(A.avatar?.name || '').slice(0, 16) }); return; }
    const newer = (m.ver | 0) > (S.ver | 0) || ((m.ver | 0) === (S.ver | 0) && (+m.stamp || 0) > (S.stamp || 0));
    // 🚜 har jag bara en platshållare för Gården (game.js bondeStart, auto) tar jag värdens gårdsdjur oavsett version
    if (!newer && g.bonde?.auto && m.snap?.bonde) { g.samboAdopt({ ...g.samboSnap(), bonde: m.snap.bonde }, S.ver, S.stamp); reloadHome(); return; }
    if (newer) {
      g.samboAdopt(m.snap, m.ver, m.stamp);
      lastSent = { key: S.key, ver: S.ver, id: from };
      reloadHome();
    } else if ((m.ver | 0) < (S.ver | 0) || (+m.stamp || 0) < (S.stamp || 0)) sendSynk({ id: from });   // min är nyare
    return;
  }
  if (m.t === 'ut') {
    // (hu bara när avsändaren själv flyttade isär från vårt hushåll – svaret på en synk har inget, så en främling som
    // fått en synk med fel adress kan aldrig flytta isär oss)
    if (!S || (S.key !== m.key && !sammaHushall(S, m.hu))) return;
    const was = g.flyttaIsar();
    lastSent = { key: null, ver: -1, id: null };
    const hem = $t(homeOf(g.home).name), dinSambo = $t('Din sambo');
    toast(was?.roll === 'inflyttad' ? $t`🏠 ${namn || dinSambo} och du har flyttat isär – du är tillbaka i ${hem}.` : $t`🏠 ${String(was?.namn || dinSambo)} har flyttat ut. ${hem} är ditt igen.`);
    reloadHome();
  }
});

// varannan sekund: syns min sambo online och har mitt hem ändrats sedan jag skickade det?
export function samboInit(a) {
  A = a;
  // ett tryck på notisen (också när appen startas av trycket) → titta efter frågan direkt
  try { pushPlugin()?.addListener('pushNotificationActionPerformed', (e) => { if (e?.notification?.data?.sambo) setTimeout(samboKollaFragor, 1500); })?.catch?.(() => {}); } catch { /* ok */ }
  setTimeout(samboKollaFragor, 8000);
  setInterval(() => { if (!document.hidden) samboKollaFragor(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(samboKollaFragor, 2000); });
  setInterval(() => {
    try {
      const S = A?.game?.sambo;
      if (!S) {
        // 📲 en vän jag frågat med notis har kommit in → ställ frågan nu
        const v = !pending && vantarGet();
        if (v) { const q = playersList().find((x) => (v.key && x.key === v.key) || (v.vid && x.vi === v.vid)); if (q?.key) { vantarSet(null); inviteSambo(q); } }
        return;
      }
      if (vantarGet()) vantarSet(null);
      const p = partner();
      if (!p) { if (lastSent.id) lastSent = { key: S.key, ver: -1, id: null }; return; }
      if (lastSent.key !== S.key || lastSent.id !== p.id || lastSent.ver !== S.ver) sendSynk(p);
    } catch { /* nätet är aldrig ett krav */ }
  }, 2000);
}
