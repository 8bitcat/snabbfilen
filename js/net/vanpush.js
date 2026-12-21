// 💛 VÄNNER-PUSH – notis till vännernas telefoner när man hoppar in (appen 1.2+, även när den är stängd), via
// pushservern (server/kbk-push, adresserna /van/…). Spelet:
//   • vid varje start: skickar figurens vänlista till servern om den har ändrats sedan sist (/van/vanner) och – om man
//     har vänner – säger "inne" (/van/inne). Servern skickar bara till vänner åt BÅDA hållen, högst var 30:e minut.
//   • i appen: har figuren vänner och har man sagt ja till notiser registreras telefonens pushkod för figuren
//     (/van/registrera). Telefonen frågar om lov när man får sin första vän, eller via 🔔 i Vänner-appen.
//   • ändras listan (ny vän, borttagen vän) går den nya listan till servern direkt.
//   • 💬 SMS (js/core/smsapp.js): skickas via /van/sms och hämtas var 30:e sekund – och direkt när telefonen får en
//     notis medan spelet är öppet, eller när man kommer tillbaka till spelet.
// Samma server och pushmodul som KBK (js/net/kbkpush.js). Testrobotarna pratar aldrig med den riktiga servern
// (?kbkpush=<adress> pekar dem mot en låtsasserver).
import { vanEgen, vanLista, vanOnAndrad } from './vanner.js';
import { pushPost, pushPlugin } from './kbkpush.js';
import { LANG, $t } from '../core/i18n.js';
import { toast, openModal, closeModal, modalOpen, esc } from '../core/ui.js';
import { playersList, ensureWorld } from './world.js';
import { play } from '../core/sound.js';

const SYNK = 'snabbfilen_van_synk';   // { [vid]: vänlistan som servern har (fingeravtryck) }
const REG = 'snabbfilen_van_push';    // { [vid]: pushkoden som är registrerad för figuren }
const lsGet = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ok */ } };
const auth = (A) => { const e = vanEgen(A?.avatar); return e ? { vid: e.vid, hemlig: e.hemlig, namn: String(A.avatar.name || '?').slice(0, 16) } : null; };

let A0 = null, lyssnar = false;   // (smsKoll/smsHamtar: längre ner)
// vänlistan till servern (bara när den har ändrats sedan sist)
export async function vanPushSynka(A) {
  const a = auth(A);
  if (!a) return;
  const vanner = vanLista(A.avatar).map((v) => v.vid).sort(), avtryck = vanner.join(',');
  const s = lsGet(SYNK);
  if (s[a.vid] === avtryck || (!vanner.length && s[a.vid] === undefined)) return;   // (aldrig haft vänner – inget att säga)
  const r = await pushPost('/van/vanner', { ...a, vanner });
  if (r?.ok) lsSet(SYNK, { ...lsGet(SYNK), [a.vid]: avtryck });
}
// Telefonen: lov att visa notiser + pushkoden till servern. fraga = visa telefonens fråga om man inte svarat än.
export async function vanPushRegistrera(A, { fraga = false } = {}) {
  A0 = A;
  const P = pushPlugin();
  if (!P || !vanLista(A?.avatar).length) return false;
  try {
    let perm = await P.checkPermissions();
    if (perm.receive !== 'granted' && perm.receive !== 'denied' && fraga) perm = await P.requestPermissions();
    if (perm.receive !== 'granted') return false;
    if (!lyssnar) {
      lyssnar = true;
      // en notis medan spelet är öppet (ett SMS eller en present) → hämta direkt
      await P.addListener('pushNotificationReceived', () => { if (A0) { vanSmsHamta(A0); vanPresentHamta(A0); hamtaAndra(); } });
      await P.addListener('registration', async ({ value } = {}) => {
        const a = auth(A0);
        if (!a || !value || !vanLista(A0.avatar).length || lsGet(REG)[a.vid] === value) return;   // (redan registrerad)
        const r = await pushPost('/van/registrera', { ...a, token: value, lang: LANG });
        if (r?.ok) lsSet(REG, { ...lsGet(REG), [a.vid]: value });
      });
    }
    await P.register();
    return true;
  } catch { return false; }
}
// 'granted' | 'denied' | 'prompt' … eller null när det inte är appen
export async function vanPushLage() {
  const P = pushPlugin();
  if (!P) return null;
  try { return (await P.checkPermissions()).receive; } catch { return null; }
}
// ---------- 🎁 vänskapspresenter (Carl 2026-10-12: "vänskapspresenter … notiser om man skickar en vänskapspresent") ----------
// Skicka: servern lägger presenten i vännens brevlåda och skickar en pushnotis. Svar { ok } eller { ok:false, fel } (null = offline).
export async function vanPresentSkicka(A, till, { fri = false, gavor = [] } = {}) {
  const a = auth(A);
  if (!a) return null;
  await vanPushSynka(A);   // (servern måste veta att vi är vänner)
  return pushPost('/van/present', { ...a, till, fri, gavor, look: A.avatar?.look || null });   // (utseendet: 🗽 statyn för veckans snällaste)
}
// Hämta: presenterna i brevlådan hamnar i 🎁 Presenter (g.presenter.ko, typ 'van') – sedan töms brevlådan
let hamtar = false;
export async function vanPresentHamta(A) {
  const a = auth(A), G = A?.game;
  if (!a || !G || hamtar || !vanLista(A.avatar).length) return 0;
  hamtar = true;
  try {
    const r = await pushPost('/van/hamta', a);
    const lista = Array.isArray(r?.presenter) ? r.presenter.slice(0, 30) : [];
    if (!lista.length) return 0;
    if (!G.presenter || typeof G.presenter !== 'object') G.presenter = { dag: '', antal: 0, ko: [] };
    const ko = G.presenter.ko, nya = [];
    for (const x of lista) {
      if (!x || typeof x.id !== 'string' || ko.some((k) => k.id === x.id)) continue;
      ko.push({ typ: 'van', id: x.id.slice(0, 24), fran: String(x.fran || '?').slice(0, 16), fri: !!x.fri, gavor: Array.isArray(x.gavor) ? x.gavor.slice(0, 3) : [] });
      nya.push(String(x.fran || '?').slice(0, 16));
    }
    while (ko.length > 10) ko.shift();
    G.save();
    await pushPost('/van/kvittera', { ...a, ids: lista.map((x) => x?.id).filter(Boolean) });
    if (nya.length) {
      play('knock');
      toast(nya.length === 1 ? $t`🎁 ${nya[0]} har skickat en present till dig! Öppna den i mobilen 📱` : $t`🎁 Du har fått ${nya.length} presenter från dina vänner! Öppna dem i mobilen 📱`, 'good');
    }
    return nya.length;
  } finally { hamtar = false; }
}
// ---------- 💛 ett tryck på notisen "din vän har hoppat in" (v0.189) ----------
// Notisen bär vännens vän-id (servern: data.van). Trycker man på den öppnas spelet, världen kopplas upp och så fort
// vännen syns där (högst en minut) frågar spelet om man vill gå dit eller åka hem till hen – samma val som i 💛 Vänner.
let letar = null;
export function vanNotisTryck(A, vid, namn0) {
  if (!A || !/^[0-9a-f]{16}$/.test(String(vid || '')) || !vanLista(A.avatar).some((v) => v.vid === vid)) return;
  if (letar) clearInterval(letar);
  const t0 = Date.now();
  letar = setInterval(() => {
    if (Date.now() - t0 > 60000) { clearInterval(letar); letar = null; return; }
    if (!A.game || A.attract || !/^(room|city)$/.test(A.sceneName || '') || modalOpen()) return;   // (kallstart: vänta tills man är inne)
    ensureWorld(A);
    const p = playersList().find((x) => x.vi === vid);
    if (!p) return;
    clearInterval(letar); letar = null;
    const namn = String(p.av?.name || namn0 || '').slice(0, 16);
    play('knock');
    openModal($t('💛 Din vän är här!'), `<p style="font-size:var(--f2);margin-top:0">${$t`<b>${esc(namn)}</b> är i Pixelstaden just nu. Vill du hälsa på?`}</p>`, [
      { label: $t('Inte nu'), onClick: closeModal },
      ...(p.scene === 'city' && A.followTo ? [{ label: $t('🚶 Gå dit'), onClick: () => { closeModal(); A.followTo(p.id); } }] : []),
      { label: $t('🚗 Åk hem till'), cls: 'btn-go', onClick: () => { closeModal(); A.visitTo?.(p.id); } },
    ]);
  }, 700);
}
let tryckLyssnar = false;
function lyssnaPaTryck(A) {
  if (tryckLyssnar) return;
  const P = pushPlugin();
  if (!P) return;
  tryckLyssnar = true;
  try { P.addListener('pushNotificationActionPerformed', (e) => { const d = e?.notification?.data || {}; if (d.van) vanNotisTryck(A0 || A, String(d.van), String(d.namn || '')); })?.catch?.(() => {}); } catch { /* ok */ }
}

// En gång per start: listan (om ändrad), "inne" om man har vänner, telefonens registrering (utan att fråga) och
// brevlådan – sedan tittar spelet i brevlådan var 90:e sekund
let sagt = false, koll = null;
export async function vanPushStart(A) {
  A0 = A;
  lyssnaPaTryck(A);
  await vanPushSynka(A);
  if (!sagt && vanLista(A?.avatar).length) { sagt = true; const a = auth(A); if (a) await pushPost('/van/inne', a); }
  await vanPushRegistrera(A, { fraga: false });
  await vanPresentHamta(A);
  if (!koll) koll = setInterval(() => { if (A0 && !A0.attract) vanPresentHamta(A0); }, 90000);
  await vanSmsHamta(A);
  hamtaAndra();
  if (!smsKoll) {
    smsKoll = setInterval(() => { if (A0 && !A0.attract && !document.hidden) { vanSmsHamta(A0); hamtaAndra(); } }, 30000);
    document.addEventListener('visibilitychange', () => { if (A0 && !document.hidden) { vanSmsHamta(A0); vanPresentHamta(A0); hamtaAndra(); } });
  }
}
// fler brevlådor som hämtas i samma slinga som SMS:en (💕 js/net/relnat.js – dejterna och att vara ihop)
const andraHamtare = new Set();
export const vanOnHamta = (f) => andraHamtare.add(f);
function hamtaAndra() { andraHamtare.forEach((f) => { try { Promise.resolve(f(A0)).catch(() => {}); } catch { /* ok */ } }); }

// ---------- 💬 SMS mellan vänner (Carl 2026-10-13: "skicka sms till sina kompisar via mobiltelefonen i spelet") ----------
// Skicka: { ok, id, text } (text = som servern sparade det – länkar och telefonnummer bortstrukna) eller { ok:false, fel } (null = offline)
export async function vanSmsSkicka(A, till, text) {
  const a = auth(A);
  if (!a) return null;
  await vanPushSynka(A);   // (servern måste veta att vi är vänner)
  return pushPost('/van/sms', { ...a, till, text });
}
// Hämta: SMS:en går till smsapp.js (vanSmsOnNytt) – först när de är sparade töms brevlådan på servern
const smsLyssnare = new Set();
export const vanSmsOnNytt = (f) => smsLyssnare.add(f);
let smsKoll = null, smsHamtar = false;
export async function vanSmsHamta(A) {
  const a = auth(A);
  if (!a || smsHamtar || !vanLista(A.avatar).length || !smsLyssnare.size) return 0;
  smsHamtar = true;
  try {
    const r = await pushPost('/van/sms/hamta', a);
    const lista = Array.isArray(r?.sms) ? r.sms.slice(0, 60) : [];
    if (!lista.length) return 0;
    let sparat = false;
    smsLyssnare.forEach((f) => { try { if (f(A, lista)) sparat = true; } catch { /* ok */ } });
    if (sparat) await pushPost('/van/sms/kvittera', { ...a, ids: lista.map((x) => x?.id).filter(Boolean) });
    return lista.length;
  } finally { smsHamtar = false; }
}
// ---------- 🧸 inbjudan till dockhuset (Carl 2026-11-24: "när man bjuder in en kompis så skickas det en notis för dem
// som sedan tar dem rätt in i deras hus så kan de bygga tillsammans") ----------
// Skicka: servern sparar inbjudan i 20 minuter och skickar en pushnotis med mitt vän-id (js/net/dockdela.js tar emot).
export async function vanDockBjud(A, till) {
  const a = auth(A);
  if (!a) return null;
  await vanPushSynka(A);   // (servern måste veta att vi är vänner)
  return pushPost('/van/dock', { ...a, till });
}
// Hämta inbjudningar som väntar (webben och appen när man inte tryckte på notisen): [{ id, fran, fvid, t }]
export async function vanDockHamta(A) {
  const a = auth(A);
  if (!a || !vanLista(A.avatar).length) return [];
  const r = await pushPost('/van/dock/hamta', a);
  return Array.isArray(r?.inbjudningar) ? r.inbjudningar.slice(0, 5) : [];
}

// ---------- 🏠 flytta ihop med en vän som inte är inne (2026-12-07) ----------
// Skicka: servern sparar frågan i ett dygn och skickar en pushnotis (js/net/sambo.js ställer själva frågan när båda är inne).
export async function vanSamboBjud(A, till) {
  const a = auth(A);
  if (!a) return null;
  await vanPushSynka(A);   // (servern måste veta att vi är vänner)
  return pushPost('/van/sambo', { ...a, till });
}
// Hämta frågor som väntar: [{ id, fran, fvid, t }]
export async function vanSamboHamta(A) {
  const a = auth(A);
  if (!a || !vanLista(A.avatar).length) return [];
  const r = await pushPost('/van/sambo/hamta', a);
  return Array.isArray(r?.fragor) ? r.fragor.slice(0, 5) : [];
}

// listan ändrades → till servern direkt (lite fördröjt, så att flera ändringar blir ett anrop)
let vantar = null;
vanOnAndrad(() => { if (!A0) return; clearTimeout(vantar); vantar = setTimeout(() => vanPushSynka(A0), 600); });
