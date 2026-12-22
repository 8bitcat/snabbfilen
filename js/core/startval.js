// 🏠🐾 VÄLJ START – eget liv eller husdjur (apprapporten 17 dec, Utbyggnad s1; Carl: «allt i rapporterna byggt»).
// Helt nya spelare får i första rutan välja mellan:
//   • «🏠 Ett eget liv» – exakt dagens start: figurskaparen i tre steg (figursteg.js), välkomsten, husvagnen och guiden.
//   • «🐾 Ett husdjur» – rakt in i Pet mode. Utan djur börjar Pet mode i djuraffären (petaffar.js), som då genast
//     visar «Välj ditt första djur» med sex djur. Ett tryck, figuren springer till buren och adoptionen är gratis –
//     första vinsten kommer inom 30 sekunder. Figuren skapas sedan när man vill, med 🆕 Nytt spel i huvudmenyn.
// Bara för helt nya: ingen figur, ingen sparfil, inga djur i Pet mode och inget val gjort tidigare (sf_startval).
// Testrobotar får det gamla flödet, utom med ?startval i adressen. Valet mäts med stats8 (start_val, plats liv|djur),
// och husdjursstartens första djur med start_forsta_djur (plats = arten, sek = sekunder från valet).
import { openModal, closeModal, esc } from './ui.js';
import { $t } from './i18n.js';
import { play } from './sound.js';
import { drawPerson, makeLook } from './people.js';
import { listAvatars } from './avatar.js';
import { SAVE_KEY } from '../game.js';
import { SPECIES, drawPet } from '../pets/sprites.js';

const KEY = 'sf_startval';                 // 'liv' | 'djur' – valet är gjort (saknas = aldrig visat eller aldrig valt)
const PM_KEY = 'snabbfilen_petmode1';      // (js/pets/petmode-sim.js PM_KEY – läses som text för att inte ladda Pet mode vid start)
export const FORSTA_DJUR = ['katt', 'hund', 'kanin', 'hamster', 'marsvin', 'minigris'];
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* privat läge */ } },
};
const stat = (namn, falt) => { try { window.stats8?.h(namn, falt); } catch { /* 📊 js/core/stats8.js */ } };

export const startvalGjort = () => ls.get(KEY);
export function skaVisaStartval() {
  const q = new URLSearchParams(location.search);
  if (q.has('nostartval') || (navigator.webdriver && !q.has('startval'))) return false;
  if (ls.get(KEY)) return false;
  if (ls.get(SAVE_KEY)) return false;
  try { if (listAvatars().length) return false; } catch { /* ok */ }
  try { const pm = JSON.parse(ls.get(PM_KEY) || 'null'); if (pm?.djur?.length) return false; } catch { /* trasig → räknas som ny */ }
  return true;
}

// husdjursstarten: djuraffären frågar en gång (taDjurStart) och mäter tiden till första djuret (djurStartAdopterad)
let djurStart = null;   // { t: valets tid, visad: djuraffären har visat sina djur }
export function taDjurStart() { if (!djurStart || djurStart.visad) return false; djurStart.visad = true; return true; }
export function djurStartAdopterad(sp) {
  if (!djurStart) return null;
  const sek = Math.round((Date.now() - djurStart.t) / 1000);
  djurStart = null;
  stat('start_forsta_djur', { plats: sp, sek });
  return sek;
}

// ---------------------------------------------------------------- utseendet
let stil = false;
function injectStyle() {
  if (stil || typeof document === 'undefined') return;
  stil = true;
  const st = document.createElement('style');
  st.id = 'sv-style';
  st.textContent = `
.dlg.dlg-startval { width: min(720px, 100%); }
.sv-val { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sv-kort { display: grid; justify-items: center; align-content: start; gap: 8px; padding: 10px 10px 12px; border: 3px solid var(--ink); background: var(--paper2); color: var(--ink); cursor: pointer; box-shadow: 4px 4px 0 #000; font: var(--f2) var(--font); line-height: 1.15; text-align: center; }
.sv-kort:hover { background: #fff6d8; }
.sv-kort:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0 #000; }
.sv-kort canvas { image-rendering: pixelated; display: block; border: 3px solid var(--ink); }
.sv-kort b { font: var(--f3) var(--head); line-height: 1; }
.sv-kort.sv-liv b { color: #8a5a10; }
.sv-kort.sv-djur b { color: #b8325a; }
.sv-kort small { font: var(--f2) var(--font); color: var(--muted); }
.sv-fot { font: var(--f2) var(--font); color: var(--muted); margin: 12px 0 0; text-align: center; }
.sv-text { font: var(--f2) var(--font); margin: 0 0 10px; }
.sv-djurlista { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.sv-art { display: grid; justify-items: center; gap: 4px; padding: 6px 4px 8px; border: 3px solid var(--ink); background: #fff; cursor: pointer; box-shadow: 3px 3px 0 #000; font: var(--f2) var(--font); color: var(--ink); }
.sv-art:hover { background: #fff6d8; }
.sv-art canvas { image-rendering: pixelated; display: block; }
.sv-art small { color: #2f8a46; }
@media (max-height: 470px), (max-width: 620px) {
  .sv-val { gap: 10px; }
  .sv-kort { gap: 5px; padding: 6px 6px 8px; }
  .sv-fot { margin-top: 8px; }
  .sv-djurlista { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
  .sv-art { padding: 4px 2px 6px; }
}`;
  document.head.appendChild(st);
}
const kompakt = () => innerHeight < 470 || innerWidth < 620;
// en duk i spelets egna pixlar: w×h bildpunkter, förstorad med heltal (s) och utan utjämning
function duk(w, h, s) {
  const k = Math.max(1, Math.round(devicePixelRatio || 1));
  const cv = document.createElement('canvas');
  cv.width = w * s * k; cv.height = h * s * k; cv.style.width = w * s + 'px'; cv.style.height = h * s + 'px';
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(s * k, 0, 0, s * k, 0, 0);
  return { cv, g };
}
const rc = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const husdjur = (sp, n = 0, stage = 'ung') => { const S = SPECIES[sp]; return S ? { id: 'sv-' + sp, species: sp, breed: S.breeds[n % S.breeds.length].id, stage, sex: 'hona' } : null; };
// 🏠 ett eget liv: husvagnen i förorten och figuren framför den
function ritaLiv(g, look, t) {
  rc(g, 0, 0, 64, 30, '#bfe3f5'); rc(g, 46, 4, 6, 6, '#fff3b0'); rc(g, 45, 5, 8, 4, '#fff3b0');
  rc(g, 0, 30, 64, 16, '#7cc464'); rc(g, 0, 30, 64, 1, '#a6dc84'); for (let x = 2; x < 64; x += 7) rc(g, x, 34 + (x % 3), 1, 2, '#5aa24a');
  // husvagnen
  rc(g, 4, 15, 30, 18, '#4a3a30'); rc(g, 5, 16, 28, 16, '#f2e8d6'); rc(g, 5, 16, 28, 2, '#fffdf4'); rc(g, 5, 26, 28, 2, '#d8433c');
  rc(g, 8, 19, 8, 5, '#4a3a30'); rc(g, 9, 20, 6, 3, '#aed8f0'); rc(g, 9, 20, 2, 1, '#e8f6ff');
  rc(g, 22, 19, 7, 12, '#4a3a30'); rc(g, 23, 20, 5, 11, '#c89a5a'); rc(g, 27, 25, 1, 1, '#ffd23f');
  rc(g, 9, 32, 7, 4, '#2a2530'); rc(g, 11, 33, 3, 2, '#8a8490'); rc(g, 33, 30, 5, 1, '#4a3a30');
  rc(g, 40, 41, 16, 2, 'rgba(60,40,30,.25)');
  drawPerson(g, 48, 42, look, 'down', t % 2 ? 4 : 0);
}
// 🐾 ett husdjur: djuraffärens golv med en kattunge och en valp
function ritaDjur(g, t) {
  rc(g, 0, 0, 64, 26, '#f6e0e6'); for (let x = 0; x < 64; x += 8) rc(g, x, 2, 1, 24, '#efd2da');
  rc(g, 0, 22, 64, 4, '#e88aa6'); rc(g, 0, 26, 64, 1, '#b8325a');
  for (let x = 0; x < 64; x += 8) for (let y = 27; y < 46; y += 8) rc(g, x, y, 8, 8, ((x >> 3) + (y >> 3)) & 1 ? '#e9dfcc' : '#dccfb8');
  // hjärtan ovanför
  const hj = (x, y, c) => { rc(g, x + 1, y, 2, 1, c); rc(g, x + 4, y, 2, 1, c); rc(g, x, y + 1, 7, 2, c); rc(g, x + 1, y + 3, 5, 1, c); rc(g, x + 2, y + 4, 3, 1, c); rc(g, x + 3, y + 5, 1, 1, c); };
  hj(28, 6 - (t % 2), '#ff5a7a'); hj(14, 10, '#ff9ab0'); hj(44, 9 + (t % 2), '#ff9ab0');
  const katt = husdjur('katt', 0, 'vuxen'), hund = husdjur('hund', 0, 'vuxen'), kanin = husdjur('kanin', 0, 'vuxen');
  rc(g, 7, 41, 14, 2, 'rgba(60,40,30,.22)'); rc(g, 24, 41, 18, 2, 'rgba(60,40,30,.22)'); rc(g, 46, 41, 14, 2, 'rgba(60,40,30,.22)');
  if (katt) drawPet(g, 14, 42, katt, t % 2 ? 'happy' : 'sit', t, 'right');
  if (hund) drawPet(g, 33, 42, hund, t % 2 ? 'sit' : 'happy', t, 'right');
  if (kanin) drawPet(g, 53, 42, kanin, t % 2 ? 'sit' : 'happy', t, 'left');
}

// ---------------------------------------------------------------- första rutan
// liv(): dagens start (figurskaparen). djur(): Pet mode. Båda får rutan stängd först.
export function openStartval({ liv, djur } = {}) {
  injectStyle();
  const s = kompakt() ? 2 : 3, look = makeLook();
  const dlg = openModal($t('Vad vill du börja med?'), `<div class="sv-val">
      <button type="button" class="sv-kort sv-liv" data-val="liv"><span data-bild></span><b>${esc($t('🏠 Ett eget liv'))}</b><small>${esc($t('Skapa din figur, flytta in i husvagnen och jobba dig uppåt i Pixelstaden.'))}</small></button>
      <button type="button" class="sv-kort sv-djur" data-val="djur"><span data-bild></span><b>${esc($t('🐾 Ett husdjur'))}</b><small>${esc($t('Gå direkt till djuraffären och välj ditt första djur. Det är gratis!'))}</small></button>
    </div>
    <p class="sv-fot">${esc($t('Du kan göra båda. Det andra finns kvar i menyn.'))}</p>`, [], { closable: false });
  dlg.classList.add('dlg-startval');
  const dukar = [...dlg.querySelectorAll('[data-bild]')].map((el) => { const d = duk(64, 46, s); el.replaceWith(d.cv); return d.g; });
  let t = 0;
  const rita = () => { ritaLiv(dukar[0], look, t); ritaDjur(dukar[1], t); };
  rita();
  const iv = setInterval(() => { if (!dlg.isConnected || !dlg.querySelector('.sv-val')) { clearInterval(iv); return; } t++; rita(); }, 700);
  dlg.querySelectorAll('[data-val]').forEach((b) => (b.onclick = () => {
    const val = b.dataset.val;
    clearInterval(iv);
    ls.set(KEY, val);
    stat('start_val', { plats: val });
    play('click');
    closeModal();
    if (val === 'djur') { djurStart = { t: Date.now(), visad: false }; djur?.(); } else liv?.();
  }));
  return dlg;
}

// ---------------------------------------------------------------- djuraffären: «Välj ditt första djur»
// onVal(sp): djuraffären låter figuren springa till buren och öppnar adoptionsrutan (petaffar.js oppnaArt)
export function openForstaDjur({ onVal } = {}) {
  injectStyle();
  const arter = FORSTA_DJUR.filter((sp) => SPECIES[sp]);
  const s = kompakt() ? 3 : 4;
  const dlg = openModal($t('🐾 Välj ditt första djur'), `<p class="sv-text">${esc($t('Det första djuret är gratis. Tryck på det du vill ha!'))}</p>
    <div class="sv-djurlista">${arter.map((sp) => `<button type="button" class="sv-art" data-sp="${sp}"><span data-bild="${sp}"></span><span>${esc(SPECIES[sp].namn)}</span><small>${esc($t('Gratis'))}</small></button>`).join('')}</div>`,
  [{ label: $t('Titta runt i affären först'), onClick: closeModal }]);
  dlg.classList.add('dlg-startval');
  const dukar = arter.map((sp) => { const d = duk(28, 19, s); dlg.querySelector(`[data-bild="${sp}"]`)?.replaceWith(d.cv); return [sp, d.g]; });
  let t = 0;
  const rita = () => { for (const [sp, g] of dukar) { g.clearRect(0, 0, 28, 19); rc(g, 6, 16, 16, 2, 'rgba(60,40,30,.2)'); drawPet(g, 14, 16, husdjur(sp, 0), t % 2 ? 'happy' : 'sit', t, 'right'); } };
  rita();
  const iv = setInterval(() => { if (!dlg.isConnected || !dlg.querySelector('.sv-djurlista')) { clearInterval(iv); return; } t++; rita(); }, 700);
  dlg.querySelectorAll('[data-sp]').forEach((b) => (b.onclick = () => { clearInterval(iv); play('click'); closeModal(); onVal?.(b.dataset.sp); }));
  return dlg;
}
