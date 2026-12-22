// Huvudmenyn (och pausmenyn via ☰): staden lever och rör sig bakom en pixelpanel med
// NYTT SPEL, FORTSÄTT, alla skapade figurer med porträtt och sammanfattning (pengar,
// bostad, dag), samt inställningar (ljud, musik, mätare). Varje figur har sin egen
// sparning: den aktiva ligger som vanligt i 'snabbfilen_save1', de andra parkeras under
// 'snabbfilen_save:<figurens id>'. Byte av figur = parkera nuvarande, hämta den andra, ladda om.
// Figurerna skiljs åt på id, inte namn – flera kan heta samma sak.
import { listAvatars, loadAvatar, saveAvatar, deleteAvatar, avatarPortrait, avatarColor, openAvatarEditor } from './avatar.js';
import { isMuted, toggleMute, play } from './sound.js';
import { isMusicOn, setMusic, musicTick } from './music.js';
import { hudMode, setHudMode } from './hud-pix.js';
import { openModal, closeModal, esc, toast } from './ui.js';
import { HOMES, JOBS, fmt, SAVE_KEY } from '../game.js';
import { VERSION } from '../version.js';
import { openNews, makeBackup } from './version-ui.js';
import { notiserFinns, notiserPa, slaPa, slaAv, provNotis } from './notiser.js';
import { $t, LANG, LANGS, setLang } from './i18n.js';
import { guideOn, startGuide, stopGuide } from './startguide.js'; // 🧭 startguiden igen
import { kbkNr, kbkTaBort, kbkEtikett } from '../net/kbk.js'; // ⚽ lagkompisar
import { openKbkApp } from './kbklag.js';
import { openFlerspel } from './flerspel.js'; // 🎮 Fler spel från 8bitcat
import { openTidning, tidningOlast } from './tidning.js'; // 📰 Pixelposten – går att läsa från startsidan (Carl 2026-12-19)
import { openOnskemal } from './onskemal.js'; // 💌 önskemålen: uppfyllda, kön och ett eget
import { PETS_SAVE_KEY, petStoreFrys } from '../pets/sim.js'; // 🐾 djuren följer figuren
import { borttappade, openBorttappade, skaFraga } from '../pets/aterfinna.js'; // 🐾 djur som försvann vid ett figurbyte
import { mik, loggaURL, LOGGA_W, LOGGA_H } from './menyikon.js'; // 🎨 pixelikonerna i stället för emoji och loggan PIXELCITY (grafikgranskningen 21 dec)

const SKIP = 'sf_menu_skip';
const saveKeyOf = (id) => 'snabbfilen_save:' + id;
// 🐾 Djuren följer figuren (spelarbugg 18 dec: «all my pets disappeared»). Djuren har en egen sparnyckel
// (js/pets/sim.js PETS_SAVE_KEY) som förut delades av alla figurer: ett byte till en ny figur, eller till en figur
// vars klocka låg tidigare, fick djurlagret att tro att ett nytt spel börjat, och då lades alla djur undan.
// Nu parkeras djuren under figuren (snabbfilen_pets:<id>) precis som sparfilen, och byts tillsammans med den.
const petKeyOf = (id) => 'snabbfilen_pets:' + id;
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ok */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ok */ } },
};

// Den aktiva figurens sparning speglas till dess egen nyckel, så att ett byte aldrig
// tappar något (spelet självt skriver bara till SAVE_KEY).
export function parkCurrentSave() {
  const av = loadAvatar();
  const raw = ls.get(SAVE_KEY);
  if (av.name && av.id && raw) ls.set(saveKeyOf(av.id), raw);
  const djur = ls.get(PETS_SAVE_KEY);
  if (av.name && av.id && djur) ls.set(petKeyOf(av.id), djur);
  return !!(av.name && av.id);   // true = figurens djur ligger parkerade (eller det fanns inga)
}
function summaryOf(id, isCurrent) {
  let raw = isCurrent ? ls.get(SAVE_KEY) : ls.get(saveKeyOf(id));
  if (!raw && isCurrent) raw = ls.get(saveKeyOf(id));
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    const home = HOMES.find((h) => h.id === p.home);
    const shifts = Object.values(p.jobs || {}).reduce((a, b) => a + (b | 0), 0);
    return { money: Math.round(+p.money || 0), home: home ? `${home.icon} ${$t(home.name)}` : '🏠 ' + (p.home || '?'), day: p.day | 0, shifts, won: !!p.won || (p.malKlar | 0) > 0 };   // 🏆 = livsmålen (eller gamla slutmålet)
  } catch { return null; }
}

let open = false, root = null, A = null, opts = {};
// 📱 I appen heter spelet Pixelcity (App Store, hemskärmen, delningslänkarna) – på webben fortfarande Snabbfilen
const APPEN = (() => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
const zoomNu = () => { try { return localStorage.getItem('snabbfilen_zoom') || 'nara'; } catch { return 'nara'; } };
export const isMenuOpen = () => open;
export function shouldShowMenuAtBoot() {
  const q = new URLSearchParams(location.search);
  let skip = null;
  try { skip = sessionStorage.getItem(SKIP); sessionStorage.removeItem(SKIP); } catch { /* ok */ }
  if (skip) return false; // vi kommer från ett figurbyte/omstart i menyn – rakt in i spelet
  if (q.has('menu')) return true;
  if (q.has('nomenu')) return false;
  return !navigator.webdriver; // testrobotarna får det gamla flödet
}
function reloadInto() {
  try { sessionStorage.setItem(SKIP, '1'); } catch { /* ok */ }
  location.reload();
}

// ---------- byten ----------
// Djuren i det gamla spelet läggs undan i stället för att raderas (sim.js hittar dem; 🐾 Borttappade djur
// i js/pets/aterfinna.js erbjuder bara dem som försvann av misstag, inte dem efter Börja om).
function lagUndanDjur() {
  const djur = ls.get(PETS_SAVE_KEY);
  if (djur) ls.set(`${PETS_SAVE_KEY}_undanlagd_omstart_${Date.now()}`, djur);
  ls.del(PETS_SAVE_KEY);
}
function switchTo(av) {
  const parkerat = parkCurrentSave();
  petStoreFrys();   // (djuren i minnet tillhör den gamla figuren – de får inte sparas över den nya)
  const raw = ls.get(saveKeyOf(av.id));
  if (raw) ls.set(SAVE_KEY, raw); else ls.del(SAVE_KEY);
  const djur = ls.get(petKeyOf(av.id));
  if (djur) ls.set(PETS_SAVE_KEY, djur); else if (parkerat) ls.del(PETS_SAVE_KEY);
  saveAvatar(av);
  reloadInto();
}
// Nytt spel = alltid en ny person med eget id och eget liv, även om namnet redan finns.
function newGame() {
  const parkerat = parkCurrentSave(); // innan redigeraren sparar den nya figuren som den aktiva
  openAvatarEditor({
    fresh: true,
    onDone: (av) => { petStoreFrys(); ls.del(SAVE_KEY); ls.del(saveKeyOf(av.id)); ls.del(petKeyOf(av.id)); if (parkerat) ls.del(PETS_SAVE_KEY); reloadInto(); },
    onCancel: () => render(),
  });
}
export const nyttSpel = () => newGame();   // 🏠 «Ett eget liv» i första rutan (js/core/startval.js) = samma som 🆕 Nytt spel
function restartCurrent(av) {
  openModal($t('🔄 Börja om från början?'), $t`<p><b>${esc(av.name)}</b> börjar om i husvagnen med startpengarna. Pengar, kläder, möbler och allt annat försvinner.</p><p>En säkerhetskopia läggs under versionsknappen om du ångrar dig.</p>`, [
    { label: $t('Avbryt'), onClick: () => closeModal() },
    { label: $t('🔄 Börja om'), cls: 'btn-red', onClick: () => { makeBackup($t`före omstart av ${av.name}`); petStoreFrys(); ls.del(SAVE_KEY); ls.del(saveKeyOf(av.id)); ls.del(petKeyOf(av.id)); lagUndanDjur(); closeModal(); reloadInto(); } },
  ]);
}
function removeAvatar(av, isCurrent) {
  openModal($t('🗑 Ta bort figuren?'), $t`<p><b>${esc(av.name)}</b> och hens spel tas bort helt.</p>`, [
    { label: $t('Avbryt'), onClick: () => closeModal() },
    { label: $t('Ta bort'), cls: 'btn-red', onClick: () => {
      makeBackup($t`före borttagning av ${av.name}`);
      ls.del(saveKeyOf(av.id));
      ls.del(petKeyOf(av.id));
      if (isCurrent) { petStoreFrys(); ls.del(SAVE_KEY); lagUndanDjur(); }
      deleteAvatar(av.id);
      closeModal();
      if (isCurrent) reloadInto(); else render();
    } },
  ]);
}

// ---------- rendering ----------
let selected = null, showSettings = false;
// ✕, Esc eller ett tryck bredvid stänger inställningsrutan – kvar står menyn (i spelet pausmenyn med Fortsätt spela, figurerna och Pet mode)
function stangInst() { showSettings = false; render(); }
function render() {
  if (!root) return;
  const list = listAvatars();
  const cur = loadAvatar();
  const curId = cur.name ? cur.id || '' : '';
  if (!selected || !list.some((a) => a.id === selected)) selected = curId || list[0]?.id || null;
  const sel = list.find((a) => a.id === selected) || null;
  const paused = !!opts.pause;
  const canContinue = !!sel;
  const selSum = sel ? summaryOf(sel.id, sel.id === curId) : null;
  const contLabel = !sel ? $t('▶ Fortsätt') : paused && sel.id === curId ? $t('▶ Fortsätt spela') : $t`▶ Fortsätt som ${esc(sel.name)}` + (selSum?.day ? ` <small class="menu-dag">· ${$t`dag ${selSum.day}`}</small>` : '');
  const cards = list.map((a) => {
    const isCur = a.id === curId;
    const s = summaryOf(a.id, isCur);
    const sum = s ? `${fmt(s.money)} · ${s.home} · ${$t`dag ${s.day}`}${s.shifts ? ` · ${$t`${s.shifts} pass`}` : ''}${s.won ? ' · 🏆' : ''}` : $t('Nytt liv – inte börjat än');
    return `<div class="menu-card ${a.id === selected ? 'on' : ''}" data-pick="${esc(a.id)}" style="--pc:${esc(avatarColor(a))}">
      <span class="menu-face" data-face="${esc(a.id)}"></span>
      <span class="menu-card-txt"><b>${esc(a.name)}${isCur ? ` <i class="nu">${$t('spelar nu')}</i>` : ''}</b><small>${sum}</small></span>
      <span class="menu-card-tools">
        <button class="btn btn-small" data-edit="${esc(a.id)}" title="${$t('Ändra utseende')}">${mik('penna')}</button>
        ${isCur ? `<button class="btn btn-small" data-restart="${esc(a.id)}" title="${$t('Börja om från början')}">${mik('omstart')}</button>` : ''}
        <button class="btn btn-small" data-del="${esc(a.id)}" title="${$t('Ta bort')}">${mik('soptunna')}</button>
      </span>
    </div>`;
  }).join('');
  root.innerHTML = `<div class="menu-panel ${paused ? 'paused' : ''}">
    <div class="menu-title"><img class="menu-logga" src="${loggaURL()}" width="${LOGGA_W * 4}" height="${LOGGA_H * 4}" alt=""><span class="menu-namn">${APPEN ? 'PIXELCITY' : $t('SNABBFILEN')}</span><small>${paused ? $t('Paus') : APPEN ? $t('Familj & husdjur') : $t('Livet i Pixelstaden')}</small></div>
    <div class="menu-btns">
      ${canContinue ? '' : `<button class="btn btn-go menu-main" data-new>${mik('nytt', $t('🆕 Nytt spel'))}</button>`}
      <button class="btn menu-main menu-fortsatt ${canContinue ? 'btn-gold' : ''}" data-continue ${canContinue ? '' : 'disabled'}>${contLabel}</button>
      <div class="menu-par">
        <button class="btn menu-main" data-petmode title="${$t('Egna husdjur att sköta om, gosa med och inreda åt – och en hel djuraffär')}">${mik('petmode', $t('🐾 Pet mode'))}</button>
        <button class="btn menu-main" data-dockskap title="${$t('Möblera ett eget hus och lek fritt – hela katalogen, gratis')}">${mik('dockskap', $t('🧸 Dockskåpet'))}</button>
        ${canContinue ? `<button class="btn menu-main" data-new>${mik('nytt', $t('🆕 Nytt spel'))}</button>` : ''}
        <button class="btn menu-main" data-settings>${mik('kugge', $t('⚙ Inställningar'))}</button>
      </div>
    </div>
    <div class="menu-set-bg ${showSettings ? '' : 'hidden'}" data-set-bg>
    <div class="menu-settings ${showSettings ? '' : 'hidden'}" role="dialog" aria-label="${$t('⚙ Inställningar')}">
      <div class="menu-set-head"><b>${mik('kugge', $t('⚙ Inställningar'))}</b><button class="btn btn-small menu-set-x" data-set-x aria-label="${$t('Stäng')}">✕</button></div>
      <div class="menu-row"><span>${mik('sprak')}${$t('Språk')}</span><select class="btn btn-small" id="menu-lang" data-lang>${LANGS.map((l) => `<option value="${l.id}" ${l.id === LANG ? 'selected' : ''}>${l.name}</option>`).join('')}</select></div>
      <div class="menu-row"><span>${mik('ljud')}${$t('Ljud')}</span><button class="btn btn-small ${isMuted() ? '' : 'btn-go'}" data-sound>${isMuted() ? $t('AV') : $t('PÅ')}</button></div>
      <div class="menu-row"><span>${mik('musik')}${$t('Musik')}</span><button class="btn btn-small ${isMusicOn() ? 'btn-go' : ''}" data-music>${isMusicOn() ? $t('PÅ') : $t('AV')}</button></div>
      ${document.getElementById('hud-zoom') ? `<div class="menu-row"><span>${mik('zoom')}${$t('Zoom')}</span><button class="btn btn-small" data-zoom>${{ nara: $t('NÄRA'), vid: $t('VID'), ram: $t('RAM') }[A?.zoomMode?.() || zoomNu()] || $t('VID')}</button></div>` : ''}
      <div class="menu-row"><span>${mik('hud')}${$t('Mätare')}</span><button class="btn btn-small" data-hud>${hudMode() === 'pix' ? $t('PIXEL uppe till vänster') : $t('RAD överst')}</button></div>
      ${opts.pause ? `<div class="menu-row"><span>${mik('kompass')}${$t('Startguiden')}</span><button class="btn btn-small ${guideOn() ? 'btn-go' : ''}" data-guide>${guideOn() ? $t('PÅ') : $t('Börja om')}</button></div>` : ''}
      ${notiserFinns() ? `<div class="menu-row"><span>${mik('notis')}${$t('Notiser')}</span><span>${notiserPa() ? `<button class="btn btn-small" data-notisprov>${$t('Prova')}</button> ` : ''}<button class="btn btn-small ${notiserPa() ? 'btn-go' : ''}" data-notiser>${notiserPa() ? $t('PÅ') : $t('AV')}</button></span></div>` : ''}
      ${A?.game?.home ? `<div class="menu-row"><span>${mik('djurnet')}${$t('Borttappade djur')}</span>${borttappade().length ? `<button class="btn btn-small btn-go" data-aterfinna>${$t`Hämta hem (${borttappade().reduce((n, x) => n + x.pets.length, 0)})`}</button>` : `<span>${$t('✓ Alla är hemma')}</span>`}</div>` : ''}
      ${cur.name && cur.id ? `<div class="menu-row"><span>${mik('kbk')}${$t('KBK')}</span>${kbkNr(cur) ? `<span><b data-kbk-nu>${esc(kbkEtikett(kbkNr(cur)))}</b> <button class="btn btn-small" data-kbk-av>${$t('Ta bort')}</button></span>` : `<button class="btn btn-small" data-kbk>${$t('Jag spelar i KBK')}</button>`}</div>` : ''}
    </div>
    </div>
    <div class="menu-sub"><span>${list.length ? $t('Vem spelar?') : $t('Inga figurer än – tryck på Nytt spel!')}</span><span style="display:flex;gap:6px"><button class="btn btn-small menu-fler${tidningOlast() ? ' tn-ny' : ''}" data-tidning title="${$t('Pixelposten – stadens egen tidning. Läs om allt nytt!')}">${mik('tidning', $t('Tidningen'))}</button><button class="btn btn-small menu-fler" data-onskemal title="${$t('💌 Önskemål')}">${mik('brev', $t('💌 Önskemål'))}</button><button class="btn btn-small menu-fler" data-flerspel title="${$t('🎮 Fler spel från 8bitcat')}">${mik('spel', $t('🎮 Fler spel'))}</button></span></div>
    <div class="menu-cards">${cards}</div>
    <div class="menu-foot"><button class="btn btn-small" data-news>v${esc(VERSION)} · ${$t('Nyheter')}</button>${paused ? `<span class="menu-hint">${$t('Esc stänger')}</span>` : ''}</div>
  </div>`;
  root.querySelectorAll('[data-face]').forEach((el) => { const a = list.find((x) => x.id === el.dataset.face); if (a) el.replaceWith(avatarPortrait(a, 56)); });
  root.querySelectorAll('.menu-card').forEach((c) => (c.onclick = (e) => { if (e.target.closest('button')) return; play('click'); if (selected === c.dataset.pick) startWith(list.find((a) => a.id === selected)); else { selected = c.dataset.pick; render(); } }));
  root.querySelector('[data-new]').onclick = () => { play('click'); newGame(); };
  root.querySelector('[data-continue]').onclick = () => { if (sel) { play('click'); startWith(sel); } };
  // ⚙ Inställningarna i en egen ruta ovanpå menyn (förr utfällda nedåt – på telefonen hamnade 10 av 12 under kanten)
  root.querySelector('[data-settings]').onclick = () => { play('click'); showSettings = !showSettings; render(); };
  root.querySelector('[data-set-x]').onclick = () => { play('click'); stangInst(); };
  root.querySelector('[data-set-bg]').onclick = (e) => { if (e.target === e.currentTarget) stangInst(); };
  // 🧸 Dockskåpet (js/scenes/dockskap.js): lekläget, utan att starta spelet
  root.querySelector('[data-dockskap]').onclick = () => { play('click'); close(); A?.openDockskap?.(); };
  // 🐾 Pet mode (js/scenes/petmode.js): djuren, hemmet och djuraffären – utan att starta spelet
  root.querySelector('[data-petmode]').onclick = () => { play('click'); close(); A?.openPetmode?.('meny'); };
  root.querySelector('[data-news]').onclick = () => openNews();
  root.querySelector('[data-flerspel]').onclick = () => { play('click'); openFlerspel(); };   // 🎮 js/core/flerspel.js
  const af = root.querySelector('[data-aterfinna]');
  if (af) af.onclick = () => { play('click'); openBorttappade(A, { namn: cur.name, klar: () => render() }); };   // 🐾 js/pets/aterfinna.js
  root.querySelector('[data-tidning]').onclick = (e) => { e.currentTarget.classList.remove('tn-ny'); openTidning(); };   // 📰 js/core/tidning.js
  root.querySelector('[data-onskemal]').onclick = () => { play('click'); openOnskemal(); };   // 💌 js/core/onskemal.js
  root.querySelector('[data-sound]')?.addEventListener('click', () => { const m = toggleMute(); musicTick(); const b = document.getElementById('hud-mute'); if (b) b.textContent = m ? '🔇' : '🔊'; render(); });
  root.querySelector('[data-music]')?.addEventListener('click', () => { setMusic(!isMusicOn()); play('click'); render(); });
  root.querySelector('[data-lang]')?.addEventListener('change', (e) => { play('click'); setLang(e.target.value); });
  root.querySelector('[data-hud]')?.addEventListener('click', () => { setHudMode(hudMode() === 'pix' ? 'rad' : 'pix'); play('click'); render(); });
  // 🔍 zoomen (förr en knapp i raden överst): samma knapp, som nu bor dold – NÄRA → VID → RAM
  root.querySelector('[data-zoom]')?.addEventListener('click', () => { play('click'); document.getElementById('hud-zoom')?.click(); render(); });
  // 🧭 startguiden: av – eller börja om första dagen (listan, Doris och handen)
  root.querySelector('[data-guide]')?.addEventListener('click', () => { play('click'); if (guideOn()) { stopGuide(); render(); } else { startGuide(A, { force: true }); close(); opts.onStart?.(); } });
  root.querySelector('[data-notiser]')?.addEventListener('click', async () => { play('click'); if (notiserPa()) await slaAv(); else await slaPa(); render(); });
  root.querySelector('[data-kbk]')?.addEventListener('click', () => { play('click'); openKbkApp(A, { av: cur, efter: render }); });
  root.querySelector('[data-kbk-av]')?.addEventListener('click', () => { play('click'); kbkTaBort(cur); render(); });
  root.querySelector('[data-notisprov]')?.addEventListener('click', async () => { play('click'); toast(await provNotis() ? $t('🔔 Notisen kommer om fem sekunder.') : $t('🔕 Notisen gick inte att skicka.'), 'good'); });
  root.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
    const a = list.find((x) => x.id === b.dataset.edit);
    if (a.id !== curId) { switchTo(a); return; } // bytet laddar om; redigera hemma i garderoben
    openAvatarEditor({ onDone: (av) => { A.avatar = av; render(); }, onCancel: () => render() });
  }));
  root.querySelectorAll('[data-restart]').forEach((b) => (b.onclick = () => restartCurrent(list.find((x) => x.id === b.dataset.restart))));
  root.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => removeAvatar(list.find((x) => x.id === b.dataset.del), b.dataset.del === curId)));
}
function startWith(av) {
  if (!av) return;
  const cur = loadAvatar();
  if (av.id !== cur.id || !cur.name) { switchTo(av); return; }
  close();
  opts.onStart?.();
}

// ---------- öppna/stänga ----------
export function openMenu(app, o = {}) {
  A = app; opts = o;
  if (!root) {
    root = document.createElement('div');
    root.id = 'menu';
    document.body.append(root);
    window.addEventListener('keydown', (e) => { if (open && showSettings && e.key === 'Escape') { e.stopImmediatePropagation(); stangInst(); return; } if (open && opts.pause && e.key === 'Escape') { e.stopImmediatePropagation(); close(); opts.onStart?.(); } }, true);
  }
  open = true;
  showSettings = !!o.settings;   // (mobilens Inställningar-app öppnar menyn med inställningarna utfällda)
  selected = loadAvatar().id || null;
  document.body.classList.add('menu-open');
  document.body.classList.toggle('menu-boot', !o.pause);
  root.classList.remove('hidden');
  render();
  // 🐾 djur som försvann vid ett figurbyte (förr): fråga en gång om de ska hem igen
  try { if (A?.game?.home && skaFraga()) setTimeout(() => { if (open) openBorttappade(A, { namn: loadAvatar().name, klar: () => render() }); }, 500); } catch (e) { console.error('borttappade djur', e); }
}
export function close() {
  open = false;
  document.body.classList.remove('menu-open', 'menu-boot');
  root?.classList.add('hidden');
}
export function mountMenuButton(app) {
  const host = document.querySelector('#hud .hud-btns');
  if (!host || document.getElementById('hud-menu')) return;
  const b = document.createElement('button');
  b.id = 'hud-menu'; b.className = 'btn btn-small'; b.title = $t('Meny');
  b.textContent = '☰';
  b.onclick = () => { if (open) { close(); return; } openMenu(app, { pause: true, onStart: () => {} }); };
  host.prepend(b);
}
// spegla sparningen regelbundet och innan sidan lämnas
setInterval(parkCurrentSave, 15000);
window.addEventListener('pagehide', parkCurrentSave);
window.addEventListener('sf:before-reload', parkCurrentSave);
