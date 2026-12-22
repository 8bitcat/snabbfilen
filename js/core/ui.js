// Grund-UI utbrutet ur Pixelverkstan: toast, modal med bokstavsgenvägar och esc().
// Ingen spellogik här – bara DOM.

import { ikonURL, KARTOR } from './pixikon.js';
import './pixikon-ruta.js';   // fler ikoner för rutorna (💰 🎉 🏆 ✨ ❤️ 💔 🔥 🚌 🛒 🔔 ⭐ 💌)

const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- Lappkön (apprapporten 17 dec, Carls val 1 och 17: «en lapp åt gången») ----------
// Förut staplades lapparna: vid start kom tre inom fem sekunder, och de lade sig över livsmålsrutans rubrik
// och över Doris första mening. Nu visas en lapp i taget, i högst 3 s (kortare när fler väntar).
// En lapp som kommer av sig själv väntar medan en ruta är öppen, mobilen eller menyn är uppe eller en figur
// pratar (holdToasts, från createSpeech i walkable.js). En lapp som svarar på något spelaren just gjorde
// (tryck eller tangent inom 0,9 s) visas direkt, även över en ruta, och tränger undan en lapp som bara väntar.
// Testrobotarna (navigator.webdriver) får lapparna direkt som förut, utom med ?lappko i adressen.
const LAPP_MS = 3000, LAPP_KORT = 1700, SVAR_MS = 900;
const lappKo = [];
let lappNu = null, lappTimer = 0, holdTill = 0, senastTryck = -1e9;
const tidNu = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const kovanlig = () => {
  try { return !(navigator.webdriver && !new URLSearchParams(location.search).has('lappko')); } catch { return true; }
};
if (typeof window !== 'undefined') {
  const tryck = () => { senastTryck = tidNu(); };
  window.addEventListener('pointerdown', tryck, true);
  window.addEventListener('keydown', tryck, true);
}
// en figur pratar i en pratbubbla i sek sekunder: lappar som kommer av sig själva väntar så länge
export function holdToasts(sek) { holdTill = Math.max(holdTill, tidNu() + Math.min(8, Math.max(0, sek)) * 1000); }
const upptaget = () => {
  if (typeof document === 'undefined') return false;
  if (modalOpen()) return true;
  if (tidNu() < holdTill) return true;
  const b = document.body;
  if (b.classList.contains('menu-open')) return true;
  const mob = document.getElementById('mobilen');
  return !!mob && !mob.classList.contains('hidden');
};
function visaLapp(l) {
  const el = document.createElement('div');
  const ms = lappKo.length ? LAPP_KORT : LAPP_MS;
  el.className = 'toast ' + l.kind; el.textContent = l.text;
  el.style.animationDuration = `${ms}ms`;
  $('#toasts').append(el);
  lappNu = { ...l, el, start: tidNu(), slut: tidNu() + ms };
  clearTimeout(lappTimer);
  lappTimer = setTimeout(() => { el.remove(); lappNu = null; pumpa(); }, ms + 100);
}
// lappen som syns får gå tidigare (en ny väntar): minst 1,5 s synlig, och den tonas ut på 0,2 s
const LAPP_MIN = 1500;
function korta(l) {
  const slut = Math.max(l.start + LAPP_MIN, tidNu() + 200);
  if (slut >= l.slut - 50) return;
  l.slut = slut;
  clearTimeout(lappTimer);
  const ut = Math.max(0, slut - tidNu() - 200);
  lappTimer = setTimeout(() => {
    l.el.style.animation = 'none'; l.el.style.opacity = '1';
    void l.el.offsetWidth;
    l.el.style.transition = 'opacity 200ms'; l.el.style.opacity = '0';
    lappTimer = setTimeout(() => { l.el.remove(); if (lappNu === l) lappNu = null; pumpa(); }, 220);
  }, ut);
}
function pumpa() {
  if (lappNu || !lappKo.length) return;
  const fri = !upptaget();
  const i = lappKo.findIndex((l) => l.svar || fri);
  if (i < 0) { clearTimeout(lappTimer); lappTimer = setTimeout(pumpa, 250); return; }
  visaLapp(lappKo.splice(i, 1)[0]);
}
export function toast(text, kind = '') {
  if (typeof document === 'undefined') return;
  if (!kovanlig()) {
    const el = document.createElement('div');
    el.className = 'toast ' + kind; el.textContent = text;
    $('#toasts').append(el);
    setTimeout(() => el.remove(), 3100);
    return;
  }
  const svar = tidNu() - senastTryck < SVAR_MS;
  text = String(text);
  if (lappNu?.text === text || lappKo.some((l) => l.text === text)) return;   // samma lapp en gång till
  lappKo.push({ text, kind, svar });
  if (lappKo.length > 8) lappKo.splice(lappKo.findIndex((l) => !l.svar) >>> 0, 1);   // (aldrig en lång kö)
  // ett svar på spelarens tryck tränger undan en lapp som bara kom av sig själv
  if (svar && lappNu && !lappNu.svar) { clearTimeout(lappTimer); lappNu.el.remove(); lappNu = null; }
  // lappen som syns ger plats åt nästa (när nästa får visas)
  else if (lappNu && (svar || !upptaget())) korta(lappNu);
  pumpa();
}
// (proven: hur många lappar som väntar och vilken som syns)
export const lappLage = () => ({ ko: lappKo.map((l) => l.text), nu: lappNu?.text || null, hold: Math.max(0, holdTill - tidNu()) });

// ---------- Pixelikoner i stället för emoji (grafikgranskningen 21 dec) ----------
// Telefonens emoji ser olika ut på iPhone och dator och är mjuka, så de bryter mot pixelstilen. När en ruta ritas
// byts varje emoji som har en pixelikon i js/core/pixikon.js mot ikonen – i rubriken, i knapparna och i texten.
// Översättningarna rörs inte: emojin står kvar osynlig bredvid ikonen (.pxe-t), så textContent, innerText och
// bokstavsgenvägarna är desamma som förut. Okända emoji och spelarnas egna SMS lämnas som de är.
const EMOJI_IKON = {
  '🐾': 'djurnet', '📱': 'telefon', '🗺': 'karta', '🚕': 'taxi', '🚖': 'taxi', '👥': 'kompisar', '🗨': 'chatt',
  '💬': 'sms', '🎙': 'rost', '🎤': 'rost', '🎯': 'mal', '📅': 'vecka', '📆': 'vecka', '🗓': 'vecka', '📔': 'dagbok',
  '📓': 'dagbok', '🔊': 'ljud', '🔉': 'ljud', '🎵': 'musik', '🎶': 'musik', '🔎': 'zoom', '📰': 'tidning',
  '🗞': 'nyheter', '⚙': 'kugge', '🌐': 'sprak', '🌍': 'sprak', '🎭': 'drakt', '🚲': 'cykel', '🛋': 'soffa',
  '🏠': 'hem', '🏡': 'hem', '🧭': 'kompass', '🎈': 'ballong', '🍔': 'burgare', '⚡': 'blixt', '😊': 'glad',
  '🙂': 'glad', '😀': 'glad', '🎁': 'present', '🎄': 'julkalender', '🃏': 'kort', '🔍': 'mysterium',
  '🕵': 'mysterium', '📷': 'kamera', '📸': 'kamera', '🖼': 'bilder', '🛍': 'butik', '💛': 'vanner', '💼': 'jobb',
  '✏': 'penna', '🎨': 'palett', '✅': 'bock', '✔': 'bock', '🎲': 'tarning', '💕': 'dejter', '🧸': 'dockskap',
  '👕': 'troja', '👖': 'byxor', '👟': 'skor', '🐱': 'petmode', '🐈': 'petmode',
  '💰': 'pengar', '💸': 'pengar', '🎉': 'fest', '🎊': 'fest', '🏆': 'pokal', '✨': 'glitter', '❤': 'hjarta',
  '💖': 'hjarta', '💗': 'hjarta', '💔': 'hjartaBrutet', '🔥': 'eld', '🚌': 'buss', '🛒': 'kundvagn', '🔔': 'klocka',
  '⭐': 'stjarna', '🌟': 'stjarna', '💌': 'brev', '📨': 'brev', '✉': 'brev',
};
const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const harIkon = (e) => { const n = EMOJI_IKON[e.replace(/\uFE0F/g, '')]; return n && KARTOR[n] ? n : ''; };
// (texter som ska stå som de är: formulärfält och spelarnas egna meddelanden)
const ORORD = 'input, textarea, select, option, script, style, svg, canvas, [contenteditable], .sms-b, .pxe';
// (varje ikon blir en CSS-regel en gång, så att en ruta med många ikoner inte tolkar samma bild om och om igen)
const ikonRegler = new Set();
let ikonStil = null;
function ikonRegel(namn) {
  if (ikonRegler.has(namn)) return namn;
  if (!ikonStil) { ikonStil = document.createElement('style'); ikonStil.id = 'pxe-ikoner'; document.head.append(ikonStil); }
  ikonStil.sheet.insertRule(`#modal .pxe-ik[data-ik="${namn}"] { background-image: url(${ikonURL(namn)}); }`, ikonStil.sheet.cssRules.length);
  ikonRegler.add(namn);
  return namn;
}
let mall = null;
const pxeMall = () => mall || (mall = Object.assign(document.createElement('span'), { className: 'pxe', innerHTML: '<span class="pxe-ik"></span><span class="pxe-t"></span>' }));
export function pixEmoji(rot) {
  if (!rot || typeof document === 'undefined') return;
  const tw = document.createTreeWalker(rot, NodeFilter.SHOW_TEXT);
  const noder = [];
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    EMOJI_RE.lastIndex = 0;
    if (EMOJI_RE.test(n.nodeValue) && !n.parentElement?.closest(ORORD)) noder.push(n);
  }
  for (const n of noder) {
    const txt = n.nodeValue, frag = document.createDocumentFragment();
    let last = 0, bytt = false;
    for (const m of txt.matchAll(EMOJI_RE)) {
      const namn = harIkon(m[0]);
      if (!namn) continue;
      if (m.index > last) frag.append(txt.slice(last, m.index));
      // (ikonen är en bakgrundsbild och inte en <img>, så att appernas egna bilder räknas som förut)
      const s = pxeMall().cloneNode(true);
      s.firstChild.dataset.ik = ikonRegel(namn);
      s.lastChild.textContent = m[0];
      frag.append(s); last = m.index + m[0].length; bytt = true;
    }
    if (!bytt) continue;
    if (last < txt.length) frag.append(txt.slice(last));
    n.replaceWith(frag);
  }
}

// ---------- Modal ----------
export function openModal(title, bodyHtml, buttons = [], { closable = true } = {}) {
  const m = $('#modal');
  // (lappkön: en lapp som kom av sig själv ligger inte över rutan – den visas igen när rutan stängs)
  if (lappNu && !lappNu.svar && kovanlig()) { clearTimeout(lappTimer); lappNu.el.remove(); lappKo.unshift({ text: lappNu.text, kind: lappNu.kind, svar: false }); lappNu = null; }
  // samma dialog igen (omritning): stå kvar där man var i innehållet (det är innehållet som rullar)
  const keepScroll = m.querySelector('.dlg')?.dataset.title === title ? m.querySelector('.dlg-body')?.scrollTop : 0;
  m.innerHTML = `<div class="dlg"><div class="dlg-head"><h2>${title}</h2>${closable ? '<button class="btn btn-small x" data-close>✕</button>' : ''}</div>
    <div class="dlg-body">${bodyHtml}</div><div class="dlg-foot"></div></div>`;
  const foot = m.querySelector('.dlg-foot');
  for (const b of buttons) {
    if (b.hidden) continue;
    const el = document.createElement('button');
    el.className = 'btn ' + (b.cls || ''); el.innerHTML = b.label; el.disabled = !!b.disabled;
    el.onclick = () => b.onClick?.();
    foot.append(el);
  }
  const x = m.querySelector('[data-close]');
  if (x) x.onclick = closeModal;
  m.onclick = (e) => { if (e.target === m && closable) closeModal(); };
  m.classList.remove('hidden');
  const dlg = m.querySelector('.dlg');
  dlg.dataset.title = title;
  // (ikonernas storlek rundas till hela skärmpixlar per bildpunkt: 16 skärmpixlar = 16/dpr CSS-pixlar)
  m.style.setProperty('--pxe-u', (16 / (window.devicePixelRatio || 1)) + 'px');
  pixEmoji(dlg);   // 🐾 pixelikoner i stället för emoji (rubriken, knapparna och texten)
  if (keepScroll) dlg.querySelector('.dlg-body').scrollTop = keepScroll;
  assignKeys(dlg);
  return dlg;
}
export function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; setTimeout(pumpa, 350); }

// Bokstavsgenvägar: varje knapp i dialogens fot får en bokstav ur sin egen text (visas som
// en liten tangent), flikarna får siffror. Knappar som redan har data-key behåller sin.
function assignKeys(dlg) {
  const used = new Set([...dlg.querySelectorAll('[data-key]')].map((b) => b.dataset.key));
  const foot = [...dlg.querySelectorAll('.dlg-foot .btn')].sort((a, b) => b.classList.contains('btn-go') - a.classList.contains('btn-go'));
  for (const el of foot) {
    if (el.dataset.key) continue;
    const txt = el.textContent.toUpperCase(), ok = (c) => /[A-ZÅÄÖÁÀÂÃÉÈÊËÍÌÎÏÑŃÓÒÔÕŚŹŻÚÙÛÜŸÝĄĘŁ]/.test(c) && !used.has(c);
    const ch = txt.split(/[^A-ZÅÄÖÁÀÂÃÉÈÊËÍÌÎÏÑŃÓÒÔÕŚŹŻÚÙÛÜŸÝĄĘŁ]+/).map((w) => w[0]).find((c) => c && ok(c)) || [...txt].find(ok);
    if (!ch) continue;
    used.add(ch); el.dataset.key = ch; el.insertAdjacentHTML('beforeend', ` <kbd>${ch}</kbd>`);
  }
  [...dlg.querySelectorAll('[data-tab]')].slice(0, 9).forEach((t, i) => { if (t.dataset.key) return; t.dataset.key = String(i + 1); t.insertAdjacentHTML('beforeend', ` <kbd>${i + 1}</kbd>`); });
}
const typingNow = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || !!document.activeElement?.isContentEditable;
window.addEventListener('keydown', (e) => {
  if (!modalOpen() || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const m = $('#modal');
  let el = null;
  // ett inre lager i dialogen (t.ex. namnrutan i redigeraren) kan fånga Escape med data-esc
  if (e.key === 'Escape') el = m.querySelector('[data-esc]') || m.querySelector('[data-close]');
  else if (typingNow()) return;
  else if (e.key === 'Enter') { const go = [...m.querySelectorAll('.dlg-foot .btn-go:not(:disabled)')]; if (go.length === 1) el = go[0]; }
  else if (typeof e.key === 'string' && e.key.length === 1) {
    const k = e.key.toUpperCase();
    el = [...m.querySelectorAll('[data-key]')].find((b) => b.dataset.key === k && !b.disabled) || null;
  }
  if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation();
  el.click();
}, true);
export const modalOpen = () => !$('#modal').classList.contains('hidden');
