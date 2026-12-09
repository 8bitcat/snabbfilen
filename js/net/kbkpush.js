// ⚽ KBK-PUSH i spelet – Carl 2026-10-11: "XXX har precis hoppat in i Pixelcity, så alla KBK-spelare kan få en notis."
// Servern (server/kbk-push, kbk.8bitcat.io) skickar pushnotisen via Apple till lagets telefoner – även när appen är
// stängd. Spelet gör två saker:
//   • i appen (1.2+, @capacitor/push-notifications): har figuren stämt av sig i KBK-appen frågar telefonen om lov
//     att visa notiser, och pushkoden registreras hos servern med numret och förnamnet (servern stämmer av mot laget)
//   • när en avstämd KBK-spelare startar spelet – i appen eller på webben – säger spelet "inne" till servern, en gång
//     per start (servern spärrar dessutom samma nummer i 30 minuter)
// "Inte jag – ta bort" i KBK-appen avregistrerar telefonen. Testrobotarna pratar aldrig med den riktiga servern
// (?kbkpush=<adress> pekar dem mot en låtsasserver).
import { kbkNr } from './kbk.js';
import { KUNGS_PLAYERS } from '../data/kbk.js';
import { LANG } from '../core/i18n.js';
import { notiserPa, notisKrokar } from '../core/notiser.js';

const robot = () => typeof navigator !== 'undefined' && !!navigator.webdriver;
const SERVER = () => {
  try { const q = new URLSearchParams(location.search).get('kbkpush'); if (q) return q.replace(/\/+$/, ''); } catch { /* ok */ }
  return robot() ? null : 'https://kbk.8bitcat.io';
};
const PUSH = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.PushNotifications || null : null; } catch { return null; } };
const namnFor = (nr) => KUNGS_PLAYERS.find(([n]) => n === nr)?.[1] || '';
const NYCKEL = 'snabbfilen_kbk_push';   // { token, nr } – telefonens registrerade pushkod
const ls = {
  get() { try { return JSON.parse(localStorage.getItem(NYCKEL) || 'null'); } catch { return null; } },
  set(v) { try { if (v) localStorage.setItem(NYCKEL, JSON.stringify(v)); else localStorage.removeItem(NYCKEL); } catch { /* ok */ } },
};
async function post(path, data) {
  const s = SERVER();
  if (!s) return null;
  try {
    const r = await fetch(s + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    return await r.json().catch(() => null);
  } catch { return null; }   // offline – nästa start försöker igen
}

// (vännernas push, js/net/vanpush.js, använder samma server och samma pushmodul)
export const pushPost = post;
// GET (🗽 statyn i parken, js/city/fest.js) – null offline / för robotar utan låtsasserver
export async function pushGet(path) {
  const s = SERVER();
  if (!s) return null;
  try { const r = await fetch(s + path); return await r.json().catch(() => null); } catch { return null; }
}
export const pushPlugin = PUSH;

// 📣 UTSKICK TILL ALLA (v0.189, Carl 2026-12-09: "att de får notis när vi släpper nya saker"): har spelaren sagt ja till
// notiser (js/core/notiser.js) anmäls telefonens pushkod till servern (/alla/registrera) med språket – inget namn och
// ingen figur. Då kan en nyhet skickas till alla, också till dem som inte har öppnat appen (app/tools/utskick.mjs).
// Slår man av notiserna tas telefonen bort. Anmälan förnyas när pushkoden eller språket ändras, och var 30:e dag.
const ALLA = 'snabbfilen_alla_push';   // { token, lang, d }
const allaGet = () => { try { return JSON.parse(localStorage.getItem(ALLA) || 'null'); } catch { return null; } };
const allaSet = (v) => { try { if (v) localStorage.setItem(ALLA, JSON.stringify(v)); else localStorage.removeItem(ALLA); } catch { /* ok */ } };
let allaLyssnar = false;
export async function allaPushRegistrera() {
  const P = PUSH();
  if (!P || !notiserPa()) return false;
  try {
    if ((await P.checkPermissions()).receive !== 'granted') return false;
    if (!allaLyssnar) {
      allaLyssnar = true;
      await P.addListener('registration', async ({ value } = {}) => {
        if (!value || !notiserPa()) return;
        const s = allaGet(), idag = new Date().toISOString().slice(0, 10);
        if (s && s.token === value && s.lang === LANG && Date.now() - Date.parse(s.d || 0) < 30 * 864e5) return;   // (redan anmäld)
        const r = await post('/alla/registrera', { token: value, lang: LANG });
        if (r?.ok) allaSet({ token: value, lang: LANG, d: idag });
      });
    }
    await P.register();
    return true;
  } catch { return false; }
}
export async function allaPushAv() {
  const s = allaGet();
  if (s?.token) await post('/alla/avregistrera', { token: s.token });
  allaSet(null);
}
notisKrokar.pa = () => { allaPushRegistrera(); };
notisKrokar.av = () => { allaPushAv(); };

let A0 = null, lyssnar = false;
// Telefonen: lov att visa notiser + pushkoden till servern. fraga = visa telefonens fråga om man inte svarat än.
export async function kbkPushRegistrera(A, { fraga = true } = {}) {
  A0 = A;
  const P = PUSH(), nr = kbkNr(A?.avatar);
  if (!P || !nr) return false;
  try {
    let perm = await P.checkPermissions();
    if (perm.receive !== 'granted' && perm.receive !== 'denied' && fraga) perm = await P.requestPermissions();
    if (perm.receive !== 'granted') return false;
    if (!lyssnar) {
      lyssnar = true;
      await P.addListener('registration', async ({ value } = {}) => {
        const nu = kbkNr(A0?.avatar);
        if (!nu || !value) return;
        const r = await post('/registrera', { token: value, nr: nu, namn: namnFor(nu), lang: LANG });
        if (r?.ok) ls.set({ token: value, nr: nu });
      });
    }
    await P.register();
    return true;
  } catch { return false; }
}
// "Inte jag – ta bort": telefonen ska inte få lagets notiser längre
export async function kbkPushAv() {
  const s = ls.get();
  if (s?.token) await post('/avregistrera', { token: s.token });
  ls.set(null);
}
// En KBK-spelare har hoppat in i Pixelstaden (en gång per start)
let sagt = false;
export async function kbkPushInne(A) {
  const nr = kbkNr(A?.avatar);
  if (!nr || sagt) return;
  sagt = true;
  await post('/inne', { nr, namn: namnFor(nr), token: ls.get()?.token || '' });
}
