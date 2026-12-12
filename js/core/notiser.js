// 🔔 Notiser i appen (Pixelcity): telefonen visar själv en notis på bestämda datum – ingen server,
// och ingenting lämnar telefonen. Listan HANDELSER följer med spelpaketen, så nya händelser
// (Halloween, jul …) når appen utan nytt App Store-bygge: varje gång spelet startar läggs
// spelets notiser om efter listan. Varje händelse upprepas varje år (UNCalendarNotificationTrigger),
// så de kommer även om man inte har öppnat appen på länge.
// Spelaren väljer själv: en fråga en gång (efter första dagen) och PÅ/AV under ⚙ Inställningar.
// På webben (och i app-byggen utan insticksmodulen) gör modulen ingenting.
import { openModal, closeModal, modalOpen, toast } from './ui.js';
import { $t } from './i18n.js';

// { id (1–899, ändras aldrig), datum 'MM-DD', kl (timme), titel, text, fran 'YYYY-MM-DD' (valfri: först från) }
export const HANDELSER = [
  { id: 4, datum: '10-24', kl: 17, titel: $t('Halloween-veckan! 🎃'), text: $t('Maskeradbutiken i förorten har dräkter, pumpor och skelett. Tänd en pumplykta hemma!') },
  { id: 5, datum: '10-31', kl: 16, titel: $t('Glad Halloween! 👻'), text: $t('Klä ut dig och skräm dina kompisar i Pixelstaden!') },
  { id: 1, datum: '12-01', kl: 17, titel: $t('Det är december! 🎄'), text: $t('Julvåningen i klädaffären är full av pynt – klä granen, tänd brasan och grilla marshmallows.') },
  { id: 2, datum: '12-13', kl: 8, titel: $t('Glad Lucia! 🕯️'), text: $t('Luciakläderna hänger på klädaffärens julvåning i Pixelstaden.') },
  { id: 3, datum: '12-24', kl: 10, titel: $t('God jul! 🎅'), text: $t('God jul från Pixelstaden! Tänd brasan och ha det mysigt.') },
];

const NYCKEL = 'snabbfilen_notiser';   // 'pa' | 'av' (saknas = inte frågat än)
const BAS = 7000, PROV = 7999;         // spelets notis-id:n: BAS + händelsens id, PROV = provnotisen
const ls = {
  get() { try { return localStorage.getItem(NYCKEL); } catch { return null; } },
  set(v) { try { localStorage.setItem(NYCKEL, v); } catch { /* ok */ } },
};
// fler notiser utöver HANDELSER: (nu) → [{ id 100–199, title, body, schedule }] – en källa per nyckel
// ('presenter' = morgonnotiserna i js/core/presenter.js, 'fest' = lördagsfesten i js/city/fest.js)
const extras = new Map();
export const setExtraNotiser = (fn, nyckel = 'presenter') => { if (typeof fn === 'function') extras.set(nyckel, fn); else extras.delete(nyckel); };
const plugin = () => {
  const C = window.Capacitor;
  return C?.isNativePlatform?.() ? C.Plugins?.LocalNotifications || null : null;
};
export const notiserFinns = () => !!plugin();
// (js/net/kbkpush.js: telefonen anmäls till – eller tas bort från – utskicken om nyheter när notiserna slås på/av)
export const notisKrokar = { pa: null, av: null };
// 💛 "Vi saknar dig" (Carl 2026-12-09: "notiser som drar spelarna in"): har man inte öppnat spelet på tre dagar säger
// telefonen till, och efter sju dagar en gång till. Tiden räknas från senaste gången notiserna lades om (start, och
// när appen läggs i bakgrunden) – öppnar man spelet flyttas de fram. En välkommen tillbaka-present väntar då i mobilen
// (js/core/presenter.js, typ 'ater'). Inte på en dag som har en egen händelse. Notis-id 160–161.
export const SAKNAD_DAGAR = [3, 7];
function saknadNotiser(nu) {
  return SAKNAD_DAGAR.map((dagar, i) => {
    const at = new Date(nu); at.setDate(at.getDate() + dagar); at.setHours(16, 0, 0, 0);
    const md = `${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
    if (HANDELSER.some((h) => h.datum === md)) return null;
    return { id: BAS + 160 + i, title: 'Pixelcity', body: i ? $t('🎁 En STOR välkommen tillbaka-present väntar på dig i Pixelstaden. Kom och öppna den!') : $t('💛 Pixelstaden saknar dig! En välkommen tillbaka-present väntar i mobilen.'), schedule: { at } };
  }).filter(Boolean);
}
export const notiserPa = () => notiserFinns() && ls.get() === 'pa';

// tillåtelsen i telefonen: 'granted' | 'denied' | 'prompt'
async function tillatelse(fraga) {
  const P = plugin();
  if (!P) return 'denied';
  try {
    let r = await P.checkPermissions();
    if (fraga && r.display !== 'granted' && r.display !== 'denied') r = await P.requestPermissions();
    return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt';
  } catch { return 'denied'; }
}

async function rensa() {
  const P = plugin();
  if (!P) return;
  try {
    const { notifications = [] } = await P.getPending();
    const vara = notifications.filter((n) => +n.id >= BAS && +n.id <= PROV).map((n) => ({ id: +n.id }));
    if (vara.length) await P.cancel({ notifications: vara });
  } catch { /* ok */ }
}

// lägg om alla spelets notiser efter HANDELSER (anropas vid start och när man slår på)
export async function planera(nu = new Date()) {
  const P = plugin();
  if (!P || ls.get() !== 'pa') return 0;
  if (await tillatelse(false) !== 'granted') return 0;
  await rensa();
  const idag = nu.toISOString().slice(0, 10);
  const lista = HANDELSER.filter((h) => !h.fran || h.fran <= idag).map((h) => {
    const [month, day] = h.datum.split('-').map(Number);
    return { id: BAS + h.id, title: h.titel, body: h.text, schedule: { on: { month, day, hour: h.kl ?? 17, minute: 0 } } };
  });
  lista.push(...saknadNotiser(nu));
  for (const fn of extras.values()) { try { for (const n of fn(nu) || []) if (n && +n.id >= 100 && +n.id < 200) lista.push({ ...n, id: BAS + +n.id }); } catch { /* ok */ } }
  if (!lista.length) return 0;
  try { await P.schedule({ notifications: lista }); return lista.length; } catch { return 0; }
}

export async function slaPa() {
  const t = await tillatelse(true);
  try { window.stats8?.h(t === 'granted' ? 'notis_ja' : 'notis_nej'); } catch { /* 📊 statistiken (js/core/stats8.js) */ }
  if (t !== 'granted') {
    ls.set('av');
    toast($t('🔕 Telefonen tillåter inga notiser från Pixelcity. Slå på dem under Inställningar → Notiser → Pixelcity.'), 'wrap');
    return false;
  }
  ls.set('pa');
  await planera();
  try { notisKrokar.pa?.(); } catch { /* ok */ }
  return true;
}
export async function slaAv() {
  ls.set('av');
  await rensa();
  try { notisKrokar.av?.(); } catch { /* ok */ }
}

// en provnotis om fem sekunder – så man ser att det funkar
export async function provNotis() {
  const P = plugin();
  if (!P || await tillatelse(false) !== 'granted') return false;
  try {
    await P.schedule({ notifications: [{ id: PROV, title: 'Pixelcity', body: $t('🔔 Så här ser det ut när det händer något i Pixelstaden!'), schedule: { at: new Date(Date.now() + 5000) } }] });
    return true;
  } catch { return false; }
}

// Frågan (Carl 2026-10-13: "har man inte sagt ja till notiser så ska man få frågan efter man har öppnat en present"):
// efter en öppnad present (presenter.js) och vid start – bara i appen, bara om notiserna inte är på, högst en gång om dagen.
const FRAGAD = 'snabbfilen_notiser_fragad';   // dagen (YYYY-MM-DD) frågan senast visades
export function fragaNotiser(A) {
  if (!notiserFinns() || ls.get() === 'pa' || modalOpen()) return false;
  const idag = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(FRAGAD) === idag) return false; localStorage.setItem(FRAGAD, idag); } catch { /* ok */ }
  openModal($t('🔔 Vill du få notiser?'), `<p style="font-size:var(--f2);margin-top:0">${$t('Pixelcity kan säga till när en ny present väntar på dig – en på morgonen och en på kvällen – och när det händer något i Pixelstaden.')}</p><p style="font-size:var(--f2)">${$t('Högst två notiser om dagen. Du kan ändra dig under ⚙ Inställningar.')}</p>`, [
    { label: $t('Nej tack'), onClick: () => { ls.set('av'); closeModal(); try { window.stats8?.h('notis_nej'); } catch { /* 📊 */ } } },
    { label: $t('🔔 Ja tack'), cls: 'btn-go', onClick: async () => { closeModal(); if (await slaPa()) toast($t('🔔 Notiserna är på! Mobilen säger till kl. 7 och kl. 19.'), 'good'); } },
  ], { closable: false });
  return true;
}
// 🔔 Påminnelsen vid start (Carl 2026-10-14: "en påminnelse om att slå på notiser när man loggar in om det inte är
// påslaget – nu måste man ändra i inställningarna inne i appen"). Bara i appen, högst en gång om dagen (samma dagslås
// som frågan), och inte alls om spelaren har tryckt "Påminn mig inte". Tre lägen:
//   • sagt nej förut (eller telefonen nekade då) → "Notiserna är av" med knappen Slå på (telefonen frågar om lov)
//   • på i spelet men telefonen släpper inte igenom (avstängt i iOS-inställningarna) → hänvisning dit
//   • på och tillåtet → ingenting
const TYST = 'snabbfilen_notiser_tyst';   // '1' = påminn inte mer (⚙ Inställningar finns kvar)
const PA_TEXT = () => $t('🔔 Notiserna är på! Mobilen säger till kl. 7 och kl. 19.');
export async function paminnNotiser() {
  if (!notiserFinns() || modalOpen()) return false;
  try { if (localStorage.getItem(TYST)) return false; } catch { /* ok */ }
  const t = await tillatelse(false);
  if (ls.get() === 'pa' && t === 'granted') return false;
  const idag = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(FRAGAD) === idag) return false; localStorage.setItem(FRAGAD, idag); } catch { /* ok */ }
  if (modalOpen()) return false;
  const nekad = t === 'denied';
  const text = nekad
    ? $t('Telefonen släpper inte igenom några notiser från Pixelcity just nu. Slå på dem i telefonens Inställningar → Notiser → Pixelcity, så säger mobilen till när en present väntar och när en vän hoppar in.')
    : $t('Notiserna är av. Slå på dem så säger mobilen till när en present väntar på dig (kl. 7 och kl. 19), när något händer i Pixelstaden och när en vän hoppar in.');
  const slaPaNu = async () => { closeModal(); if (await slaPa()) toast(PA_TEXT(), 'good'); };
  openModal($t('🔔 Notiserna är av'), `<p style="font-size:var(--f2);margin-top:0">${text}</p>`, [
    { label: $t('Inte nu'), onClick: closeModal },
    { label: $t('Påminn mig inte'), onClick: () => { try { localStorage.setItem(TYST, '1'); } catch { /* ok */ } closeModal(); } },
    nekad ? { label: $t('Jag har slagit på dem'), cls: 'btn-go', onClick: slaPaNu } : { label: $t('🔔 Slå på'), cls: 'btn-go', onClick: slaPaNu },
  ]);
  return true;
}
// Vid start: lägg om notiserna, och när spelaren är inne i stan eller hemma (och har öppnat sin första present eller
// levt en dag): aldrig frågat → frågan; annars → påminnelsen om notiserna inte är på och tillåtna.
export function startNotiser(A) {
  if (!notiserFinns()) return;
  planera();
  const koll = setInterval(() => {
    if (((A.game?.day | 0) < 2 && !(A.game?.presenter?.antal > 0)) || modalOpen() || A.attract || !/^(room|city)$/.test(A.sceneName || '')) return;
    clearInterval(koll);
    if (!ls.get()) fragaNotiser(A);   // (har man sagt nej frågar spelet igen först efter nästa öppnade present – och påminner vid start)
    else paminnNotiser().catch(() => {});
  }, 5000);
}
