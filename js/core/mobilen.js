// 📱 MOBILEN – Carl 2026-10-10 valde förslag A ur "Pixelstadens nya meny" (artefakten ES3Fk9MpgCJSxZpbAMncEn):
// "nu är det för många knappar högst uppe … kanske gömda bakom en knapp … ljud och sånt hör ju till
// inställningarna". I stället för 12–15 knappar i raden överst samlas allt i figurens mobil nere till höger.
//
//   • Raden överst visar bara mätarna. De gamla knapparna (#hud .hud-btns) finns kvar men är dolda – de är
//     mobilens "motor": varje app trycker på sin gamla knapp, så karta, taxi, kompisar, chatt, röst,
//     livsmål, veckan, dagboken och nyheterna fungerar precis som förut.
//   • 🎁 Presenter (js/core/presenter.js, Carl 2026-10-12): en present om dagen, var sjunde stor – röd prick på mobilen.
//   • 🎄 Julkalender (js/core/julkalender.js, Carl 2026-12-01): syns i december – siffran = luckor som väntar.
//   • 💛 Vänner (js/core/vannerapp.js, Carl 2026-10-12): ens vänner, vilka som är i stan nu (siffran på appen).
//   • 💬 SMS (js/core/smsapp.js, Carl 2026-10-13): meddelanden till vännerna – siffran = olästa, röd prick på mobilen.
//   • 💕 Dejter (js/core/dejtapp.js, Carl 2026-12-21): bjuda en vän på dejt, bli ihop – siffran = obesvarade inbjudningar
//     + dejter i dag, röd prick när en inbjudan väntar.
//   • 🐾 djurNET (js/core/djurnetapp.js, Carl 2026-10-13): köpa och sälja djur – siffran = nya bud och hälsningar.
//   • 📷 Kamera och 🖼️ Bilder (js/core/foto.js): fotoläget med filter, ramar och poser, och albumet.
//   • 🔍 Mysteriet (js/core/mysterium.js): anteckningsboken – NY när ett nytt kapitel väntar (ett om dagen).
//   • 💼 Jobb (alla jobb, närmast först, 🧭 Visa vägen) och 🏠 Hem (pilen hem) – js/core/jobben.js, Carl 2026-10-11.
//     Startguiden lär ut dem första dagen: knappen och appen pulserar (guidePeka i js/core/startguide.js).
//   • Inställningar öppnar spelmenyn med inställningarna utfällda (ljud, musik, zoom, språk, mätare,
//     notiser, startguiden). Där finns också Nytt spel, figurerna och versionen.
//   • Knapparna som bara gäller där man är – 🚲 åka/gå, 🎉 fest, 🎭 dräktens rörelse – står som
//     snabbknappar ovanför mobilen (#hud-snabb) och syns när de passar, som förut.
//   • En grön siffra på mobilen = kompisar i Pixelstaden, en röd prick = en ny version eller nyheter.
//   • Esc eller ett tryck utanför stänger mobilen.
import { $t } from './i18n.js';
import { play } from './sound.js';
import { ikonURL } from './pixikon.js';
import { mobilRam } from './mobil-ram.js';   // 📱 ramen, kamerahålet, knapparna och skärmens tapet i pixlar (grafikgranskningen 21 dec)
import { openMenu, isMenuOpen } from './menu.js';
import { modalOpen } from './ui.js';
import { clock } from '../game.js';
import { openJobben, visaHem } from './jobben.js';   // 💼 jobben och 🏠 vägen hem (Carl 2026-10-11)
import { guidePeka } from './startguide.js';
import { openKbkApp, kbkAppSyns, lagInne } from './kbklag.js';   // ⚽ KBK-appen (Carl 2026-10-11)
import { openVannerApp, vanInneAntal } from './vannerapp.js';   // 💛 Vänner (Carl 2026-10-12)
import { openPresenter, presenterVantar } from './presenter.js';
import { openSmsApp, smsOlast } from './smsapp.js';   // 💬 SMS till vännerna (Carl 2026-10-13)
import { openDejtApp, dejtBadge, dejtInbjudningar, dejtStart } from './dejtapp.js';   // 💕 dejter och att vara ihop (Carl 2026-12-21)
import { openFolk, folkBadge } from './folkapp.js';   // 👥 Folk i stan (Carl 2026-12-25)
import { openFamilj, barnBadge, barnStart } from './barnapp.js';   // 👶 Familj: Familjecentralen och barnet i huset (del s7)
import './barn-art.js';   // (appikonen «familj» läggs in i pixikonernas karta)
import { openKamera, openBilder } from './foto.js';   // 📷 fotoläget och 🖼️ albumet
import { openMysteriet, mysteriumStart, kapitelVantar } from './mysterium.js';   // 🕵️ mysteriet i kapitel
import { openDjurnet, djurnetBadge, djurnetStart } from './djurnetapp.js';   // 🐾 djurNET – köpa och sälja djur
import { openJulkalender, julkalenderSyns, luckorVantar } from './julkalender.js';   // 🎄 julkalendern (december)
import { openKockduell, kdAktiv, kdVantar } from './kockduell.js';   // 🏆 Kockduellen (23 dec–24 jan, sedan varje helg)
import { openKortApp } from './kortapp.js';   // 🃏 pixelkortsalbumet (Carl 2026-10-12)   // 🎁 presenterna (Carl 2026-10-12)
import { tidningOlast } from './tidning.js';   // 📰 Pixelposten (Carl 2026-12-19) – öppnas överst i appen Nyheter
import { openButik, butikFinns } from './kop.js';   // 🛍️ Butiken – köp i appen (bara i iOS-appen, 2026-11-18)

const APPAR = [
  { id: 'karta', src: 'hud-map', ik: 'karta', namn: $t('Karta') },
  { id: 'jobb', fn: (A) => openJobben(A), ik: 'jobb', namn: $t('Jobb') },
  { id: 'hem', fn: (A) => visaHem(A), ik: 'hem', namn: $t('Hem') },
  { id: 'presenter', fn: (A) => openPresenter(A), ik: 'present', namn: $t('Presenter') },
  { id: 'julkalender', fn: (A) => openJulkalender(A), ik: 'julkalender', namn: $t('Julkalender'), syns: () => julkalenderSyns() },   // 🎄 bara i december
  { id: 'kockduell', fn: (A) => openKockduell(A), ik: 'pokal', namn: $t('Kockduellen'), syns: () => kdAktiv() },   // 🏆 bara när duellen är öppen
  { id: 'mysterium', fn: (A) => openMysteriet(A), ik: 'mysterium', namn: $t('Mysteriet') },
  { id: 'kort', fn: (A) => openKortApp(A), ik: 'kort', namn: $t('Pixelkort') },
  { id: 'djurnet', fn: (A) => openDjurnet(A), ik: 'djurnet', namn: 'djurNET' },
  { id: 'kamera', fn: (A) => openKamera(A), ik: 'kamera', namn: $t('Kamera') },
  { id: 'bilder', fn: (A) => openBilder(A), ik: 'bilder', namn: $t('Bilder') },
  { id: 'kbk', fn: (A) => openKbkApp(A), ik: 'kbk', namn: 'KBK', syns: (A) => kbkAppSyns(A?.avatar) },
  { id: 'taxi', src: 'hud-taxi', ik: 'taxi', namn: $t('Taxi') },
  { id: 'kompisar', src: 'hud-friends', ik: 'kompisar', namn: $t('Kompisar') },
  { id: 'vanner', fn: (A) => openVannerApp(A), ik: 'vanner', namn: $t('Vänner') },
  { id: 'folk', fn: (A) => openFolk(A), ik: 'folk', namn: $t('Folk i stan') },   // 👥
  { id: 'sms', fn: (A) => openSmsApp(A), ik: 'sms', namn: $t('SMS') },
  { id: 'dejter', fn: (A) => openDejtApp(A), ik: 'dejter', namn: $t('Dejter') },   // 💕
  { id: 'familj', fn: (A) => openFamilj(A), ik: 'familj', namn: $t('Familj') },   // 👶
  { id: 'chatt', src: 'hud-chat', ik: 'chatt', namn: $t('Chatt') },
  { id: 'rost', src: 'hud-voice', ik: 'rost', namn: $t('Röst') },
  { id: 'mal', src: 'hud-goals', ik: 'mal', namn: $t('Livsmål') },
  { id: 'vecka', src: 'hud-week', ik: 'vecka', namn: $t('Veckan') },
  { id: 'dagbok', src: 'hud-diary', ik: 'dagbok', namn: $t('Dagboken') },
  { id: 'nyheter', src: 'hud-version', ik: 'nyheter', namn: $t('Nyheter') },
  { id: 'petmode', fn: (A) => A.openPetmode?.('mobil'), ik: 'petmode', namn: $t('Pet mode') },   // 🐾 djuren – tillbaka hit när man lämnar
  { id: 'dockskap', fn: (A) => A.openDockskap?.(), ik: 'dockskap', namn: $t('Dockskåp') },   // 🧸 lekläget
  { id: 'butik', fn: (A) => openButik(A), ik: 'butik', namn: $t('Butik'), syns: () => butikFinns() },   // bara i appen
  { id: 'installningar', ik: 'kugge', namn: $t('Inställningar') },
];
// 📱 apprapporten 17 dec (Carls val 6): de fyra man använder mest i en fast rad längst ner, som på en riktig telefon,
// och ⚙ uppe i mobilens topp – resten i fem kolumner, så att allt får plats utan att rulla
const DOCKAN = ['karta', 'jobb', 'hem', 'butik'];
const appKnapp = (a) => `<button type="button" class="mob-app" data-app="${a.id}"><span class="mob-ruta"><img class="pix-ik" src="${ikonURL(a.ik)}" alt=""><span class="mob-badge hidden" data-badge="${a.id}"></span></span><span class="mob-namn">${a.namn}</span></button>`;
const SNABB = ['hud-fordon', 'hud-fest', 'hud-djur', 'hud-drakt'];   // knapparna som byts efter platsen

let A = null, knapp = null, panel = null, skugga = null, snabb = null, oppen = false;

export const mobilOppen = () => oppen;
// 📱 apprapporten 17 dec (Carls val 19): mobilen glider upp ur knappen på 0,15 s och ner igen när den stängs.
// .hidden sätts direkt (det är läget), och .glid-ut håller den synlig medan den glider ner.
let glidT = 0;
export function openMobil() {
  if (!panel || oppen) return; oppen = true; play('click'); uppdatera();
  clearTimeout(glidT); panel.classList.remove('hidden', 'glid-ut'); panel.classList.add('glid-in');
  glidT = setTimeout(() => panel.classList.remove('glid-in'), 170);
  skugga.classList.remove('hidden'); knapp.classList.add('on');
}
export function closeMobil() {
  if (!oppen) return; oppen = false;
  clearTimeout(glidT); panel.classList.remove('glid-in'); panel.classList.add('hidden', 'glid-ut');
  glidT = setTimeout(() => panel.classList.remove('glid-ut'), 160);
  skugga.classList.add('hidden'); knapp.classList.remove('on');
}

function app(a) {
  closeMobil();
  if (a.id === 'installningar') { openMenu(A, { pause: true, settings: true, onStart: () => {} }); return; }
  if (a.fn) { a.fn(A); return; }
  document.getElementById(a.src)?.click();
}

export function mountMobilen(app0) {
  A = app0;
  if (knapp || typeof document === 'undefined') return;
  knapp = document.createElement('button');
  knapp.id = 'hud-mobil'; knapp.className = 'btn'; knapp.type = 'button';
  knapp.title = $t('Mobilen: karta, jobben, vägen hem, kompisar, chatt, livsmål och inställningar');
  knapp.innerHTML = `<img class="pix-ik" src="${ikonURL('telefon')}" alt=""><span class="mob-badge kompis hidden"></span><span class="mob-badge ny hidden">!</span>`;
  knapp.onclick = () => (oppen ? closeMobil() : openMobil());
  skugga = document.createElement('div');
  skugga.id = 'mobilen-skugga'; skugga.className = 'hidden';
  skugga.onclick = closeMobil;
  panel = document.createElement('div');
  panel.id = 'mobilen'; panel.className = 'hidden';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', $t('Mobilen'));
  mobilRam(panel);
  panel.innerHTML = `<div class="mob-topp"><span class="mob-status"><span data-mob="klocka"></span><span data-mob="dag"></span></span><button type="button" class="mob-kugge" data-app="installningar" title="${$t('Inställningar')}"><img class="pix-ik" src="${ikonURL('kugge')}" alt=""><span>${$t('Inställningar')}</span></button></div>
    <div class="mob-skarm"><div class="mob-rull"><div class="mob-appar">${APPAR.filter((a) => a.id !== 'installningar' && !DOCKAN.includes(a.id)).map(appKnapp).join('')}</div><div class="mob-mer" aria-hidden="true">▼</div></div>
    <div class="mob-docka">${DOCKAN.map((id) => appKnapp(APPAR.find((a) => a.id === id))).join('')}</div></div>
    <div class="mob-hem"></div>`;
  panel.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => app(APPAR.find((a) => a.id === b.dataset.app))));
  snabb = document.createElement('div');
  snabb.id = 'hud-snabb';
  document.body.append(skugga, panel, snabb, knapp);
  window.addEventListener('keydown', (e) => { if (oppen && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMobil(); } }, true);
  setInterval(uppdatera, 400);
  uppdatera();
  mysteriumStart(A);
  djurnetStart(A);
  dejtStart(A);   // 💕 påminnelserna, träffen vid dörren och årsdagarna
  barnStart(A);   // 👶 barnet växer, och önskningarna som uppfylls ute i spelet
}

// var fjärde tiondels sekund: snabbknapparna på plats, siffrorna, klockan – och stäng när något annat öppnas
function uppdatera() {
  if (!knapp) return;
  for (const id of SNABB) { const b = document.getElementById(id); if (b && b.parentElement !== snabb) snabb.append(b); }
  if (oppen && (modalOpen() || isMenuOpen() || A?.attract)) closeMobil();
  // kompisar: #hud-friends visar "👥 N" (N = alla online, en själv inräknad)
  const n = Math.max(0, (parseInt((document.getElementById('hud-friends')?.textContent || '').replace(/\D+/g, ''), 10) || 1) - 1);
  const ny = !!document.getElementById('hud-version')?.classList.contains('ny');
  const rost = document.getElementById('hud-voice');
  const rostPa = !!rost && (rost.classList.contains('voice-on') || rost.classList.contains('voice-muted'));
  const sk = knapp.querySelector('.kompis');
  sk.classList.toggle('hidden', !n); if (n && sk.textContent !== String(n)) sk.textContent = String(n);
  const pres = presenterVantar(A);   // 🎁 en present väntar → röd prick på mobilen
  const sms = smsOlast(A);   // 💬 olästa SMS → också röd prick
  const djur = djurnetBadge(A);   // 🐾 nya bud och hälsningar på djurNET
  const jul = luckorVantar(A);   // 🎄 luckor som väntar i julkalendern
  const kd = kdVantar(A);   // 🏆 dagens duell är inte lagad
  const dejt = dejtInbjudningar(A);   // 💕 en dejtinbjudan väntar på svar
  knapp.querySelector('.ny').classList.toggle('hidden', !ny && !pres && !sms && !djur && !jul && !dejt && !kd);
  // 🧭 startguiden lär ut mobilen: knappen och appen pulserar (Jobb → Burgarbaren, Hem på kvällen)
  const peka = A?.attract ? null : guidePeka();
  knapp.classList.toggle('sg-pulse', !!peka && !oppen);
  panel.querySelectorAll('[data-app]').forEach((b) => b.classList.toggle('sg-pulse', !!peka && b.dataset.app === peka.app));
  if (!oppen) return;
  const rull = panel.querySelector('.mob-rull');
  if (rull) panel.querySelector('.mob-mer').classList.toggle('syns', rull.scrollHeight - rull.clientHeight - rull.scrollTop > 6);
  panel.querySelectorAll('[data-app]').forEach((b) => { const a = APPAR.find((x) => x.id === b.dataset.app); if (a?.syns) b.hidden = !a.syns(A); });
  const badge = (id, txt) => { const el = panel.querySelector(`[data-badge="${id}"]`); if (!el) return; el.classList.toggle('hidden', !txt); if (txt && el.textContent !== txt) el.textContent = txt; };
  badge('kompisar', n ? String(n) : '');
  const lag = lagInne().length;
  badge('kbk', lag ? String(lag) : '');
  const van = vanInneAntal(A);   // 💛 vänner i Pixelstaden nu
  badge('vanner', van ? String(van) : '');
  badge('presenter', pres ? String(pres) : '');
  badge('julkalender', jul ? String(jul) : '');
  badge('kockduell', kd ? '!' : '');
  badge('sms', sms ? String(sms) : '');
  const dj = dejtBadge(A);
  badge('dejter', dj ? String(dj) : '');
  const fb = folkBadge(A); badge('folk', fb ? String(fb) : '');
  const bn = barnBadge(A);
  badge('familj', bn ? String(bn) : '');
  badge('djurnet', djur ? String(djur) : '');
  badge('mysterium', kapitelVantar(A) ? $t('NY') : '');
  badge('nyheter', ny || tidningOlast() ? $t('NY') : '');   // (📰 ett oläst nummer av Pixelposten räknas som nyheter)
  badge('rost', rostPa ? $t('PÅ') : '');
  const g = A?.game;
  if (g) {
    panel.querySelector('[data-mob="klocka"]').textContent = clock(g.min);
    panel.querySelector('[data-mob="dag"]').textContent = $t`${g.dayName} · dag ${g.day}`;
  }
}
