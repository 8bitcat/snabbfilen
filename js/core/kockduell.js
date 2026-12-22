// 🏆 KOCKDUELLEN – matlagningsrapportens förslag s4 (en spelare önskade «More events»): en händelse där man lagar
// samma rätt som de andra spelarna mot klockan och får 1–3 stjärnor. Inga köp, inget att betala.
//   • Öppen varje dag 23 december 2026 – 24 januari 2027 och sedan varje helg (fredag–söndag), efter telefonens datum
//     (som nyårsfesten, js/core/nyar.js: ?datum=2027-01-07 i adressen styr testklockan). Den har ingen egen plats i
//     staden, så den krockar inte med julen, nyårsfesten eller Alla hjärtans dag på torget. Testrobotarna
//     (navigator.webdriver) ser den bara om provet ställer klockan (window.__presentNu, ?datum=…) eller har ?kockduell
//     i adressen – så att de gamla proven inte ändras de dagar duellen är öppen.
//   • DAGENS RÄTT är samma för alla spelare (DUELL_RATTER, en ny varje dag). Råvarorna står duellen för – inget går
//     åt hemma och man behöver inte kunna receptet. Fliken «🏆 Kockduellen» i spisrutan (js/scenes/kok.js) startar.
//   • KLOCKAN (js/scenes/koket.js): 3-2-1, sedan räknar den. Varje fel («inte nu») lägger till FEL_S sekunder.
//     Stjärnorna räknas bara på min egen tid mot rättens mål (duellPar i koket.js): högst målet = ★★★, högst
//     1,5 × målet = ★★, klar = ★. En spelare som är ensam får alltså också stjärnor.
//   • MOTSTÅNDAREN, asynkront över kanaler som redan finns (ingen ändring på servern):
//       1. jobbkanalen i Pixelstaden (js/net/world.js): när duellen är klar skickas tiden till alla som är inne
//          ({ k: 'kd', t: 'tid' }), och när man öppnar duellen frågar man de som är inne ({ t: 'fraga' }) – den som
//          har lagat dagens rätt tidigare i dag svarar med sin tid. Tiderna sparas över dagen.
//       2. 📱 Utmana en vän: ett vanligt SMS till vännen (js/net/vanpush.js, /van/sms) med tiden och en kort
//          märkning (#kd:<rätt>:<tiondelar>:<fel>). Vännens spel läser märkningen när SMS:et hämtas och sparar tiden,
//          även om vännen var offline när det skickades.
//     Partnern (💕 ihop) går först, sedan vänner, sedan andra i staden – den snabbaste i den gruppen. Finns ingen
//     riktig tid i dag möter man KOCKEN PIXEL, en spöktid nära rättens mål (samma för alla samma dag).
//   • BELÖNINGEN: lycka (2 per stjärna, högst KD_GLAD_TAK om dagen) och stjärnorna räknas ihop under händelsen.
// Sparas i g.kockduell (js/core/kockduell-spar.js).
import { $t } from './i18n.js';
import { openModal, closeModal, modalOpen, toast, esc } from './ui.js';
import { play } from './sound.js';
import { receptOf } from '../game.js';
import { sendJob, onJob, worldMyId, worldMyKey } from '../net/world.js';
import { vanLista, vanEgen, arVan } from '../net/vanner.js';
import { vanSmsSkicka, vanSmsOnNytt } from '../net/vanpush.js';
import { duellPar } from '../scenes/koket.js';
import { tvatta, isBlockedKey } from '../net/skydd.js';
import { tomKockduell, KD_MAX_MOT, KD_MARK_RE, utanMarkning } from './kockduell-spar.js';

export const FEL_S = 3, KD_GLAD_TAK = 6;
// en ny rätt varje duelldag (23 december → den första …), samma för alla spelare
export const DUELL_RATTER = ['pannkakor', 'omelett', 'tacos', 'fruktsallad', 'grot', 'pastapomodoro', 'smoothie', 'kycklingwrap', 'chili', 'potatissoppa', 'hempizza', 'bananpannkakor', 'carbonara', 'guacamole'];

// ---------- dagarna ----------
export const kdNu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
const dagNr = (y, m, d) => Math.round(Date.UTC(y, m, d) / 864e5);   // (hela dygn, oberoende av sommartid)
const KD_START = dagNr(2026, 11, 23), KD_SLUT = dagNr(2027, 0, 24), HELG1 = dagNr(2027, 0, 29);   // (HELG1 = första helgens fredag)
// Vilken duelldag i ordningen det är (0 = 23 december 2026, sedan räknas bara dagarna då duellen är öppen), annars -1
export function duellDag(t = kdNu()) {
  const d = new Date(t), n = dagNr(d.getFullYear(), d.getMonth(), d.getDate());
  if (n < KD_START) return -1;
  if (n <= KD_SLUT) return n - KD_START;
  const v = Math.floor((n - HELG1) / 7), i = n - HELG1 - v * 7;   // (i = 0 fredag, 1 lördag, 2 söndag)
  return v >= 0 && i <= 2 ? KD_SLUT - KD_START + 1 + v * 3 + i : -1;
}
export const kdOppet = (t = kdNu()) => duellDag(t) >= 0;
export const kdVarjeDag = (t = kdNu()) => { const i = duellDag(t); return i >= 0 && i <= KD_SLUT - KD_START; };   // första perioden
const robotOk = () => {
  try { return !navigator.webdriver || !!window.__presentNu || new URLSearchParams(location.search).has('kockduell'); } catch { return true; }
};
export const kdAktiv = (t = kdNu()) => kdOppet(t) && robotOk();
export const kdDag = (t = kdNu()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hashStr = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const dagensRatt = (t = kdNu()) => DUELL_RATTER[Math.max(0, duellDag(t)) % DUELL_RATTER.length];

// ---------- tiden och stjärnorna ----------
export const total = (sek, fel) => Math.round((Math.max(0, +sek || 0) + FEL_S * Math.max(0, fel | 0)) * 10) / 10;
export const malTid = (r) => duellPar(r);
export function stjarnor(s, r) { const par = malTid(r); return s <= par ? 3 : s <= par * 1.5 ? 2 : 1; }
export const stjarnRad = (n) => '⭐'.repeat(n) + '☆'.repeat(3 - n);
export const tidText = (s) => { const n = Math.max(0, Math.floor(+s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
// Kocken Pixel: en spöktid lite över målet, samma för alla samma dag (så att den går att slå)
export function spoke(r, dag = kdDag()) {
  const h = hashStr(dag + ':' + r), par = malTid(r), fel = h % 3;
  return { namn: $t('Kocken Pixel'), slag: 'spoke', s: Math.round((par * (1.02 + ((h >>> 3) % 21) / 100) + FEL_S * fel) * 10) / 10, fel };
}

// ---------- sparat ----------
const KD = (g) => { if (!g.kockduell || typeof g.kockduell !== 'object') g.kockduell = tomKockduell(); const k = g.kockduell; k.dagar ||= {}; k.mot ||= []; k.utmanat ||= {}; return k; };
export const minTid = (g, dag = kdDag()) => KD(g).dagar[dag] || null;
// alla stjärnor i Kockduellen (bästa duellen varje dag; arkiv = dagarna som har åkt ut ur sparfilen)
export const stjarnorTotalt = (g) => Object.values(KD(g).dagar).reduce((a, v) => a + (v.st | 0), KD(g).arkiv | 0);
const RANG = { ihop: 0, van: 1, stad: 2 };
// dagens motståndare: partnern, vänner, andra i staden (den snabbaste i den första gruppen som finns), annars spöket
export function motstandare(g, r = dagensRatt(), dag = kdDag()) {
  const L = KD(g).mot.filter((m) => m.dag === dag && m.r === r).sort((a, b) => RANG[a.slag] - RANG[b.slag] || a.s - b.s);
  return L[0] || spoke(r, dag);
}
export const dagensKockar = (g, r = dagensRatt(), dag = kdDag()) => KD(g).mot.filter((m) => m.dag === dag && m.r === r).sort((a, b) => a.s - b.s);

// Sparar en duell. sek = klockans sekunder utan straff. Svar: { s, fel, st, mot, vann, lika, ny, glad, basta }
export function sparaDuell(g, r, sek, fel, { mot = null, dag = kdDag() } = {}) {
  const s = total(sek, fel), st = stjarnor(s, r), K = KD(g), forr = K.dagar[dag];
  const ny = !forr || forr.r !== r || s < forr.s;
  const stFore = forr && forr.r === r ? forr.st : 0;
  if (ny) K.dagar[dag] = { r, s, fel: fel | 0, st: Math.max(st, stFore) };
  const glad = st > stFore ? g.glad(2 * (st - stFore), '', 'kockduell', KD_GLAD_TAK) : 0;
  g.save?.();
  const M = mot || motstandare(g, r, dag);
  try { window.stats8?.h('kockduell', { text: `${r}:${st}` }); } catch { /* 📊 */ }
  return { s, fel: fel | 0, st, mot: M, vann: s < M.s, lika: s === M.s, ny, glad, basta: K.dagar[dag] };
}

// En annan spelares tid (jobbkanalen eller SMS:et). Bara dagens rätt och dagens datum, och en rimlig tid
// (minst en tredjedel av målet – snabbare än så går inte att laga). Svar: true om den sparades.
export function taEmotTid(g, A, m, { kalla = 'stad' } = {}) {
  if (!g || !m || m.dag !== kdDag() || m.r !== dagensRatt()) return false;
  const s = Math.round(+m.s * 10) / 10;
  if (!Number.isFinite(s) || s < malTid(m.r) / 3 || s > 3600) return false;
  const vi = /^[0-9a-f]{16}$/.test(String(m.vi || '')) ? m.vi : '', key = typeof m.key === 'string' ? m.key.slice(0, 40) : '';
  if (vi && vi === vanEgen(A?.avatar)?.vid) return false;   // (min egen tid, tillbaka från en annan flik)
  if (key && isBlockedKey(key)) return false;   // (blockerade spelare syns inte här heller)
  const slag = vi && g.relation?.vid === vi ? 'ihop' : arVan(A?.avatar, { vi, key }) || kalla === 'van' ? 'van' : 'stad';
  const K = KD(g), namn = tvatta(String(m.namn || '?').slice(0, 16));
  const i = K.mot.findIndex((x) => x.dag === m.dag && x.r === m.r && ((vi && x.vi === vi) || (key && x.key === key) || (!vi && !key && x.namn === namn)));
  if (i >= 0) { if (K.mot[i].s <= s) return false; K.mot.splice(i, 1); }
  K.mot.push({ dag: m.dag, r: m.r, namn, vi, key, s, fel: Math.max(0, Math.min(999, m.fel | 0)), slag, t: Date.now() });
  // bara dagens tider sparas (gamla dagar ut), högst KD_MAX_MOT
  K.mot = K.mot.filter((x) => x.dag === m.dag).slice(-KD_MAX_MOT);
  g.save?.();
  return true;
}

// ---------- jobbkanalen (alla som är inne i Pixelstaden) ----------
let A0 = null;
const jag = (A) => ({ namn: String(A?.avatar?.name || '?').slice(0, 16), vi: vanEgen(A?.avatar)?.vid || '', key: worldMyKey() });
export function kdKoppla(A) { A0 = A; setInterval(() => kdTips(A), 4000); }
// 🏆 på mobilen: dagens duell är inte lagad än
export const kdVantar = (A) => !!A?.game && kdAktiv() && !minTid(A.game);
// En lapp i veckan när duellen är öppen – märket på mobilen räcker däremellan, och i december och på nyår finns det
// redan lappar från julen och nyårsfesten (hemma eller i staden, aldrig första speldagen då startguiden pågår).
const lappNyss = (dag) => !!dag && Math.abs(Date.parse(kdDag()) - Date.parse(dag)) < 7 * 864e5;
export function kdTips(A) {
  const g = A?.game;
  if (!kdVantar(A) || A.attract || g.day < 2 || !/^(room|city)$/.test(A.sceneName || '') || modalOpen() || lappNyss(KD(g).tips)) return false;
  KD(g).tips = kdDag(); g.save?.();
  toast($t`🏆 Kockduellen pågår! Dagens rätt: ${receptOf(dagensRatt())?.name || ''}. Öppna 🏆 i mobilen eller gå till spisen.`, 'good');
  return true;
}
// appen 🏆 Kockduellen i mobilen (js/core/mobilen.js) – hemma eller i staden
export function openKockduell(A) {
  if (!/^(room|city)$/.test(A?.sceneName || '')) { toast($t('🏆 Kockduellen startar du hemma eller i staden.')); return; }
  import('../scenes/kok.js').then((x) => x.openKok(A, 'duell')).catch(() => {});
}
// fråga de som är inne efter deras tid för dagens rätt
export function fragaTider(A) {
  A0 = A;
  if (!kdAktiv()) return false;
  return sendJob({ k: 'kd', t: 'fraga', dag: kdDag(), r: dagensRatt() });
}
export function skickaTid(A, b, dag = kdDag()) {
  A0 = A;
  if (!b) return false;
  return sendJob({ k: 'kd', t: 'tid', dag, r: b.r, s: b.s, fel: b.fel, ...jag(A) });
}
// (exporteras för proven: samma väg som ett riktigt meddelande från jobbkanalen)
export function kdJobb(ev) {
  const A = A0, g = A?.game, m = ev?.m;
  if (!g || m?.k !== 'kd' || !kdAktiv()) return;
  if (m.to && m.to !== worldMyId()) return;
  if (m.t === 'fraga') {
    const b = minTid(g);
    if (b && m.dag === kdDag() && m.r === b.r && ev.from) sendJob({ k: 'kd', t: 'tid', to: ev.from, dag: kdDag(), r: b.r, s: b.s, fel: b.fel, ...jag(A) });
    return;
  }
  if (m.t === 'tid') taEmotTid(g, A, m);
}
onJob(kdJobb);

// ---------- 📱 utmana en vän med SMS ----------
const SMS_MAX = 120;
export const markning = (b) => `#kd:${b.r}:${Math.round(b.s * 10)}:${b.fel | 0}`;
// (servern kortar SMS:et till 120 tecken – märkningen sist får alltid plats, texten före kortas vid behov)
export function utmaningsText(b) {
  const mark = markning(b), plats = SMS_MAX - mark.length - 1;
  let text = $t`🍳 Kockduellen: ${receptOf(b.r)?.name || b.r} på ${tidText(b.s)} ${stjarnRad(b.st)} – slår du mig?`;
  if ([...text].length > plats) text = [...text].slice(0, plats - 1).join('') + '…';
  return `${text} ${mark}`;
}
// läser ett SMS: { r, s, fel } eller null
export function lasMarkning(text) {
  const m = KD_MARK_RE.exec(String(text || ''));
  return m ? { r: m[1], s: (+m[2]) / 10, fel: +m[3] } : null;
}
// SMS:en från vännerna (vanpush.js hämtar dem; smsapp.js sparar dem – det här läser bara)
export function kdSms(A, lista) {
  const g = A?.game;
  if (!g || !kdAktiv() || !Array.isArray(lista)) return false;
  for (const x of lista) {
    const k = lasMarkning(x?.text);
    if (!k || (x.t && kdDag(+x.t) !== kdDag())) continue;
    const v = vanLista(A.avatar).find((q) => q.vid === x.fvid);   // (bara en vän som inte är blockerad)
    if (v && !isBlockedKey(v.key)) taEmotTid(g, A, { dag: kdDag(), r: k.r, s: k.s, fel: k.fel, namn: v.namn || x.fran, vi: v.vid, key: v.key }, { kalla: 'van' });
  }
  return false;
}
vanSmsOnNytt(kdSms);
export const kanUtmana = (A) => vanLista(A?.avatar).filter((v) => /^[0-9a-f]{16}$/.test(String(v.vid || '')));
export function openUtmana(A, b, klar = null) {
  const g = A?.game, K = g && KD(g), vanner = kanUtmana(A), dag = kdDag();
  if (!g || !b || !vanner.length) return;
  const rader = vanner.map((v) => `<button type="button" class="btn btn-small ${K.utmanat[v.vid] === dag ? '' : 'btn-gold'}" data-utmana="${esc(v.vid)}" ${K.utmanat[v.vid] === dag ? 'disabled' : ''}>${esc((K.utmanat[v.vid] === dag ? '✓ ' : '📱 ') + String(v.namn || '?').slice(0, 16))}</button>`).join(' ');
  openModal($t('📱 Utmana en vän'), `<p style="font-size:var(--f2);margin-top:0">${$t('Vännen får ett SMS med din tid. När hen lagar dagens rätt ser ni vem som var snabbast.')}</p>
    <p class="kd-sms" style="font-size:var(--f2)">«${esc(utanMarkning(utmaningsText(b)))}»</p><p>${rader}</p>`, [{ label: $t('Klar'), cls: 'btn-go', onClick: () => { closeModal(); klar?.(); } }], { closable: !klar });
  document.querySelectorAll('#modal [data-utmana]').forEach((el) => (el.onclick = async () => {
    const vid = el.dataset.utmana, namn = vanner.find((v) => v.vid === vid)?.namn || '?';
    el.disabled = true;
    let r = null;
    try { r = await vanSmsSkicka(A, vid, utmaningsText(b)); } catch { r = null; }
    if (r?.ok) { K.utmanat[vid] = dag; g.save?.(); play('sms'); el.textContent = `✓ ${namn}`; toast($t`📱 ${namn} är utmanad!`, 'good'); }
    else { el.disabled = false; play('fel'); toast(r ? $t('📱 SMS:et gick inte iväg – försök igen senare.') : $t('📱 Ingen kontakt just nu – försök igen senare.'), 'bad'); }
  }));
}

// ---------- fliken i spisrutan (js/scenes/kok.js) ----------
const slagText = (m) => (m.slag === 'ihop' ? $t('💕 din partner') : m.slag === 'van' ? $t('💛 vän') : m.slag === 'stad' ? $t('🏙️ i Pixelstaden') : $t('👻 spöktid'));
export function duellFlikHtml(A) {
  const g = A.game, r = dagensRatt(), R = receptOf(r), par = malTid(r), b = minTid(g), mot = motstandare(g, r);
  const egen = b && b.r === r ? b : null;
  const kockar = dagensKockar(g, r);
  const lista = [...(egen ? [{ namn: A.avatar?.name || $t('Du'), s: egen.s, du: true }] : []), ...kockar, ...(kockar.length ? [] : [{ ...spoke(r), spok: true }])].sort((a, c) => a.s - c.s).slice(0, 8);
  return `<div class="kd-flik">
    <p class="kok-note" style="margin-top:0">${kdVarjeDag() ? $t('🏆 <b>Kockduellen</b> har en ny rätt varje dag till och med 24 januari, och sedan varje helg (fredag–söndag).') : $t('🏆 <b>Kockduellen</b> är öppen varje helg, fredag–söndag, med en ny rätt varje dag.')} ${$t`Laga dagens rätt mot klockan. Varje fel ger +${FEL_S} sekunder. Råvarorna står duellen för – inget går åt hemma.`}</p>
    <div class="kok-row ready kd-dagens"><canvas class="kok-dish" data-dish="${r}" width="96" height="64"></canvas>
      <div class="kok-txt"><b>${$t`Dagens rätt: ${R?.icon || ''} ${esc(R?.name || r)}`}</b>
        <div class="kd-mal">${$t`⭐⭐⭐ på högst ${tidText(par)} · ⭐⭐ på högst ${tidText(par * 1.5)} · ⭐ när du är klar`}</div>
        <div class="kd-mot">${$t`Din motståndare: <b>${esc(mot.namn)}</b> (${slagText(mot)}) – ${tidText(mot.s)}`}</div>
        ${egen ? `<div class="kd-egen">${$t`Din bästa tid i dag: <b>${tidText(egen.s)}</b> ${stjarnRad(egen.st)}`}</div>` : ''}</div>
      <button class="btn btn-small btn-go" data-duell="${r}">${egen ? $t('🍳 Försök igen') : $t('🍳 Starta duellen')}</button></div>
    <p class="kok-note kd-kockar"><b>${$t('Dagens kockar:')}</b> ${lista.map((m) => `${m.du ? '<b>' : ''}${m.spok ? '👻 ' : ''}${esc(m.namn)} ${tidText(m.s)}${m.du ? '</b>' : ''}`).join(' · ')}</p>
    <p class="kok-note kd-totalt">${$t`Dina stjärnor i Kockduellen: <b>${stjarnorTotalt(g)}</b> ⭐. När kompisar som är inne i Pixelstaden har lagat dagens rätt dyker deras tider upp här.`}</p></div>`;
}
export function duellFlikKoppla(A, dlg) {
  fragaTider(A);
  dlg.querySelectorAll('[data-duell]').forEach((el) => (el.onclick = () => {
    if (!kdAktiv()) return;
    play('ok');
    closeModal();
    A.kokPlan = { id: el.dataset.duell, n: 1, duell: true };
    A.go('koket');
  }));
}

// ---------- resultatrutan (js/scenes/koket.js anropar när duellen är klar och garnerad) ----------
export function duellResultat(A, { r, sek, fel, garn, mot = null, dag = kdDag(), dishCanvas, DW, DH, slut }) {
  const g = A.game, R = receptOf(r);   // (mot och dag = de som gällde när duellen startade, även om en ny tid kom in eller klockan slog tolv)
  mot ||= motstandare(g, r, dag);
  const res = sparaDuell(g, r, sek, fel, { mot, dag });
  const gGlad = garn ? g.garnera(r, garn) : 0;
  skickaTid(A, res.basta, dag);
  const utfall = res.lika ? $t`Lika snabbt som ${mot.namn}!` : res.vann ? $t`Du slog ${mot.namn}! 🎉` : $t`${mot.namn} vann den här gången.`;
  const vanner = kanUtmana(A).length;
  openModal($t`🏆 Kockduellen – ${R?.icon || ''} ${R?.name || r}`, `<div class="kok-res kd-res">
      <div class="kd-res-bild"><canvas class="kok-dish" data-dish="${r}" width="${DW * 3}" height="${DH * 3}"></canvas>
        <p class="kd-stjarnor">${stjarnRad(res.st)}</p></div>
      <div class="kd-res-text"><p>${$t`Din tid: <b>${tidText(res.s)}</b>`}${res.fel ? ` ${$t`(${res.fel} fel = +${res.fel * FEL_S} s)`}` : ` ${$t('(inga fel!)')}`}</p>
      <p>${esc(mot.namn)}: ${tidText(mot.s)} (${slagText(mot)})</p>
      <p><b>${esc(utfall)}</b></p>
      ${res.glad ? `<p>${$t`Domaren smakade och log: <b>+${res.glad} 😊</b>`}</p>` : ''}
      ${gGlad ? `<p>${$t`🌿 Snyggt garnerat: <b>+${gGlad} 😊</b>`}</p>` : ''}
      ${!res.ny ? `<p>${$t`Din bästa tid i dag är fortfarande ${tidText(res.basta.s)}.`}</p>` : ''}
      <p>${$t`Dina stjärnor i Kockduellen: <b>${stjarnorTotalt(g)}</b> ⭐`}</p></div></div>`,
  [...(vanner ? [{ label: $t('📱 Utmana en vän'), cls: 'btn-gold', onClick: () => { closeModal(); openUtmana(A, res.basta, slut); } }] : []),
    { label: $t('🍽️ Tack!'), cls: 'btn-go', onClick: () => { closeModal(); slut?.(); } }], { closable: false });
  const cv = document.querySelector('#modal canvas[data-dish]');
  if (cv) { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(dishCanvas(r, garn), 0, 0, DW, DH, 0, 0, cv.width, cv.height); }
  play(res.st === 3 || res.vann ? 'fanfare' : 'ok');
  return res;
}

// ---------- 🔗 pixelcity://kockduell ----------
// När duellen är öppen: spisrutan med fliken Kockduellen (hemma). Annars: hem, och en rad om när den öppnar.
export function kdLank(A) {
  let varv = 0;
  const iv = setInterval(() => {   // vänta tills spelaren står i rummet eller staden utan en ruta öppen (högst tio minuter)
    if (++varv > 800) { clearInterval(iv); return; }
    if (!A?.game || A.attract || !/^(room|city)$/.test(A.sceneName || '') || document.querySelector('#modal:not(.hidden)')) return;
    clearInterval(iv);
    if (A.sceneName !== 'room') A.go('room');
    if (kdAktiv()) setTimeout(() => import('../scenes/kok.js').then((x) => x.openKok(A, 'duell')).catch(() => {}), 600);
    else if (!kdOppet()) toast($t('🏆 Kockduellen öppnar igen på fredag.'));
  }, 750);
}
