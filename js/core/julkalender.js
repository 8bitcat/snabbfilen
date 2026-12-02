// 🎄 JULKALENDERN – Carl 2026-12-01: "en julkalender nedräkning i appen, så man får olika saker i spelet".
//   • 24 luckor, en om dagen 1–24 december (riktig tid, telefonens datum). Dagens lucka och alla tidigare går att
//     öppna – en missad lucka kan öppnas i efterhand hela december. Luckor för kommande dagar är låsta.
//   • Bakom varje lucka ligger en bestämd julklapp (LUCKOR): julpynt till förrådet, julkläder, pengar, kortpaket –
//     och på julafton den stora: julpyntad spis, pengar, kortpaket och en guldpokal. Har man redan plagget får man
//     pengar i stället.
//   • En öppnad lucka blir ett paket i presentkön (presenter.js, typ 'jul') och packas upp med samma uppackning som
//     presenterna. Stänger man mitt i ligger paketet kvar i 🎁 Presenter – ingenting går förlorat.
//   • Mobilen: appen 🎄 Julkalender syns hela december, med siffran = luckor som väntar (js/core/mobilen.js).
//   • Länken pixelcity://julkalender (js/core/djuplank.js) öppnar kalendern – App Store-händelsen "Julkalendern"
//     (app/tools/asc-event.mjs). Kommer länken innan spelet har startat öppnas kalendern så fort man är inne.
// Sparas i spelet: g.julkalender = { ar, oppnade: [1, 2 …] } (game.js) – nytt år börjar om. Testerna styr klockan
// med window.__presentNu (ms), som presenterna.
import { $t } from './i18n.js';
import { openModal, closeModal, toast, modalOpen } from './ui.js';
import { play } from './sound.js';
import { katalogOf } from '../game.js';
import { itemById } from '../data/wardrobe.js';
import { draPaket } from './pixelkort.js';

const ANTAL = 24;
const nu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
// december? → { ar, dag (1–31) }, annars null
export function julLage(t = nu()) { const d = new Date(t); return d.getMonth() === 11 ? { ar: d.getFullYear(), dag: d.getDate() } : null; }
const J = (G) => {
  const ar = julLage()?.ar || new Date(nu()).getFullYear();
  if (!G.julkalender || typeof G.julkalender !== 'object' || G.julkalender.ar !== ar || !Array.isArray(G.julkalender.oppnade)) G.julkalender = { ar, oppnade: [] };
  return G.julkalender;
};
// luckorna som går att öppna nu och inte är öppnade
export function luckorVantar(A) {
  const G = A?.game, L = julLage();
  if (!G || !L || A.attract) return 0;
  const o = J(G).oppnade; let n = 0;
  for (let i = 1; i <= Math.min(L.dag, ANTAL); i++) if (!o.includes(i)) n++;
  return n;
}
export const julkalenderSyns = () => !!julLage();

// ---------- innehållet: en bestämd julklapp per lucka ----------
const M = (k) => ({ slag: 'mobel', k });            // (varianten slumpas när luckan öppnas)
const K = (id, kr) => ({ slag: 'plagg', id, kr });  // (kr = pengarna man får om man redan har plagget)
const KR = (n) => ({ slag: 'pengar', n });
const PAKET = { slag: 'kortpaket' };
const LUCKOR = {
  1: [M('julkalender'), KR(100)], 2: [KR(150)], 3: [M('julstrumpa')], 4: [PAKET], 5: [M('snogubbe')], 6: [K('hat-santa', 100)],
  7: [M('julljus')], 8: [KR(200)], 9: [M('pepparkakshus')], 10: [M('girlang')], 11: [PAKET], 12: [M('adventsstjarna')],
  13: [K('bottom-lucia', 200), M('adventsljus')], 14: [KR(250)], 15: [M('julbock')], 16: [M('julklapp')], 17: [PAKET], 18: [K('top-college-xmas', 200)],
  19: [M('minigran')], 20: [M('ljusgirlang')], 21: [KR(400)], 22: [K('top-santa', 350)], 23: [M('kulgran')],
  24: [M('julspis'), KR(1000), PAKET, { slag: 'mobel', k: 'pokal', v: 0 }],
};
// symbolen på en öppnad lucka
const symbol = (n) => { const g = LUCKOR[n]?.[0]; return !g ? '🎁' : g.slag === 'mobel' ? katalogOf(g.k)?.icon || '🎁' : g.slag === 'plagg' ? itemById(g.id)?.icon || '👕' : g.slag === 'pengar' ? '💰' : '🃏'; };
// gåvorna i lucka n (presenter.js rulla 'jul')
export function luckaGavor(G, n) {
  return (LUCKOR[n] || [KR(100)]).map((g) => {
    if (g.slag === 'mobel') { const k = katalogOf(g.k); return k ? { slag: 'mobel', k: g.k, v: g.v ?? Math.floor(Math.random() * Math.max(1, k.vars | 0)) } : KR(150); }
    if (g.slag === 'plagg') return itemById(g.id) && !G.ownsWardrobe(g.id) ? { slag: 'plagg', id: g.id } : KR(g.kr);
    if (g.slag === 'kortpaket') return { slag: 'kortpaket', ids: draPaket(3) };
    return { ...g };
  });
}

// ---------- kalendern ----------
let oppnaPresent = null;   // presenter.js oppna(A, i) – kopplas in därifrån (ingen import åt det hållet: cirkel)
export const julKoppla = (fn) => { oppnaPresent = fn; };
// luckornas plats på kalendern (huller om buller, som på en riktig) – julafton sist och störst
const ORDNING = [7, 19, 2, 14, 22, 10, 16, 4, 12, 23, 1, 18, 9, 21, 6, 13, 3, 17, 11, 20, 8, 15, 5, 24];
const FARG = ['r', 'g', 'y', 'b'];
export function openJulkalender(A) {
  const G = A?.game, L = julLage();
  if (!G) return false;
  if (!L) { openModal($t('🎄 Julkalendern'), `<p style="font-size:var(--f2);margin-top:0">${$t('🎄 Julkalendern öppnar den 1 december. Välkommen tillbaka då!')}</p>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]); return true; }
  const j = J(G), idag = Math.min(L.dag, ANTAL);
  const lucka = (n, i) => {
    const op = j.oppnade.includes(n), last = n > L.dag;
    return `<button type="button" class="jk-lucka jk-${FARG[i % FARG.length]}${op ? ' jk-oppnad' : ''}${last ? ' jk-last' : ''}${!op && !last && n === L.dag ? ' jk-idag' : ''}${n === ANTAL ? ' jk-julafton' : ''}" data-lucka="${n}"><b>${n}</b><span>${op ? symbol(n) : last ? '' : '🎁'}</span></button>`;
  };
  const alla = j.oppnade.length >= ANTAL;
  const dlg = openModal($t('🎄 Julkalendern'), `<p class="jk-info" style="font-size:var(--f2);margin-top:0">${alla ? $t('🎅 God jul! Alla 24 luckorna är öppnade.') : $t('Öppna en lucka om dagen fram till julafton – bakom varje lucka ligger en julklapp till dig. En lucka du har missat kan du öppna i efterhand.')}</p>
    <div class="jk-grid">${ORDNING.map(lucka).join('')}</div>
    <p class="sp jk-antal" style="font-size:var(--f2);margin-bottom:0">${$t`🎁 ${j.oppnade.length} av 24 luckor öppnade.`}</p>`,
  [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
  dlg.classList.add('jk-dlg');
  dlg.querySelectorAll('[data-lucka]').forEach((b) => (b.onclick = () => {
    const n = +b.dataset.lucka;
    if (j.oppnade.includes(n)) return;
    if (n > idag || n > L.dag) { play('click'); toast($t`🔒 Lucka ${n} öppnas den ${n} december.`, 'wrap'); return; }
    // luckan är öppnad i samma stund som paketet läggs i presentkön – uppackningen ger sedan gåvorna
    j.oppnade.push(n);
    const ko = G.presenter?.ko;
    if (!Array.isArray(ko) || !oppnaPresent) { j.oppnade.pop(); return; }
    ko.push({ typ: 'jul', lucka: n });
    G.save();
    play('ok');
    oppnaPresent(A, ko.length - 1);
  }));
  return true;
}

// ---------- start: hälsningen om dagens lucka, och länken som kom innan spelet var igång ----------
let startad = false, halsad = '';
export function julLank(A) {   // pixelcity://julkalender
  if (A?.game && !A.attract && !modalOpen()) return openJulkalender(A);
  if (A) A.julLank = true;
  return true;
}
export function startJulkalender(A) {
  if (startad) return;
  startad = true;
  const halsa = () => {
    const L = julLage();
    if (!L || L.dag > ANTAL || !A.game || A.attract || modalOpen()) return;
    const nyckel = `${L.ar}-${L.dag}`;
    if (halsad === nyckel) return;
    halsad = nyckel;
    if (J(A.game).oppnade.includes(L.dag)) return;
    play('ok'); toast($t`🎄 Lucka ${L.dag} väntar i julkalendern! Öppna den i mobilen 📱`, 'good');
  };
  setTimeout(halsa, 9500);   // (efter presentens hälsning)
  setInterval(() => {
    if (A.julLank && A.game && !A.attract && !modalOpen() && /^(room|city)$/.test(A.sceneName || '')) { A.julLank = false; openJulkalender(A); return; }
    if (new Date(nu()).getMinutes() === 0) halsa();   // (ny dag medan spelet står öppet)
  }, 1500);
}
