// 💕 ALLA HJÄRTANS DAG MED DJUREN (App Store-händelsen 10–16 februari 2027, app/tools/asc-event.mjs EVENTS.hjartan).
// Byggd som nyårsfesten (js/core/nyar.js): den här filen har det som inte är stadens grafik – vilka dagar det pågår
// (telefonens datum), dagens hjärtuppdrag, gåvan och djuplänken pixelcity://hjartan. Pyntet på torget ritas av
// js/city/hjartfest.js, pyntet hemma hos djuren och hjärtgosedjuret av js/pets/hjartpynt.js.
//
//   • Pågår 10–16 februari efter telefonens datum (?datum=2027-02-14 i adressen styr testklockan, se nyar.js).
//   • HJÄRTUPPDRAGET: ett per dag, med det man redan gör i Pet mode (krama, ge godis, gosa, leka, klappa). Klart →
//     hjärtan till Pet mode (HJ, dubbelt på själva Alla hjärtans dag). Inga köp och ingen nedräkning.
//   • GÅVAN: hjärtgosedjuret (sak 'hjartgose', js/pets/hjartpynt.js) – en leksak till djuren, en gång. Den hämtas i
//     rutan och läggs i lådan 🧺, och ligger kvar där efter Alla hjärtans dag. Den säljs aldrig (avdelningen 'gava'
//     finns inte i djuraffären) och kostar ingenting.
//   • Testrobotarna (navigator.webdriver) ser inget av det här, om inte provet ställer klockan (window.__presentNu,
//     ?datum=…) eller har ?hjartan i adressen – så att de gamla proven inte ändras om de körs i februari.
// Sparas i localStorage 'pixelcity_hjartan' = { ar, dag, n, klara: [dagar i februari], gava }, på samma sätt som
// Pet modes eget ställe (det är också gemensamt för figurerna på enheten).
import { $t } from './i18n.js';
import { openModal, closeModal, toast, esc } from './ui.js';
import { play } from './sound.js';

export const HJ_START = 10, HJ_SLUT = 16, HJ = 10, GAVA = 'hjartgose';
const KEY = 'pixelcity_hjartan';
// dagens uppdrag: [handling, så många gånger] – dag 10 … 16
const UPPDRAG = { 10: ['krama', 2], 11: ['godis', 2], 12: ['gosa', 3], 13: ['leka', 2], 14: ['krama', 3], 15: ['klappa', 5], 16: ['gosa', 3] };

// ---------- dagarna ----------
export const hjartNu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
export function hjartanOppet(t = hjartNu()) { const d = new Date(t); return d.getMonth() === 1 && d.getDate() >= HJ_START && d.getDate() <= HJ_SLUT; }
const robotOk = () => {
  try { return !navigator.webdriver || !!window.__presentNu || new URLSearchParams(location.search).has('hjartan'); } catch { return true; }
};
export const hjartanAktiv = (t = hjartNu()) => hjartanOppet(t) && robotOk();
export const hjartDagen = (t = hjartNu()) => new Date(t).getDate() === 14;   // själva Alla hjärtans dag

// ---------- sparat ----------
const tom = () => ({ ar: 0, dag: 0, n: 0, klara: [], gava: 0 });
export function hjartLas(t = hjartNu()) {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* trasig → ny */ }
  const S = { ...tom(), ...(o && typeof o === 'object' ? o : {}) };
  S.klara = Array.isArray(S.klara) ? S.klara.map(Number).filter((d) => d >= HJ_START && d <= HJ_SLUT) : [];
  const ar = new Date(t).getFullYear();
  if (S.ar !== ar) { S.ar = ar; S.dag = 0; S.n = 0; S.klara = []; }   // nytt år: nya uppdrag (gåvan har man kvar)
  return S;
}
const hjartSpara = (S) => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fullt */ } vantarT = 0; };

// ---------- dagens uppdrag ----------
const IKON = { krama: '🤗', godis: '🍪', gosa: '🥰', leka: '🎾', klappa: '✋' };
export function dagensUppdrag(t = hjartNu()) {
  if (!hjartanOppet(t)) return null;
  const dag = new Date(t).getDate(), [h, mal] = UPPDRAG[dag];
  return { dag, h, mal, hj: hjartDagen(t) ? HJ * 2 : HJ, ikon: IKON[h] };
}
// hela meningar per handling (ordföljden skiljer sig mellan språken, så verbet sätts inte ihop med resten)
const UPPDRAG_TEXT = { krama: (n) => $t`Krama ditt djur ${n} gånger`, godis: (n) => $t`Ge ditt djur godis ${n} gånger`, gosa: (n) => $t`Gosa med ditt djur ${n} gånger`, leka: (n) => $t`Lek med ditt djur ${n} gånger`, klappa: (n) => $t`Klappa ditt djur ${n} gånger` };
export const uppdragText = (U) => UPPDRAG_TEXT[U.h](U.mal);
export function hjartLage(t = hjartNu()) {
  const U = dagensUppdrag(t), S = hjartLas(t);
  if (!U) return { U: null, n: 0, klar: false, gava: !!S.gava, klara: S.klara };
  const n = S.dag === U.dag ? S.n : 0;
  return { U, n: Math.min(n, U.mal), klar: S.klara.includes(U.dag), gava: !!S.gava, klara: S.klara };
}
// rött märke på 💕-knappen i Pet mode: dagens uppdrag eller gåvan väntar
let vantarT = 0, vantarV = false;   // (Pet mode frågar varje bildruta – läs sparfilen högst två gånger i sekunden)
export const hjartVantar = (t = hjartNu()) => {
  const nu = Date.now();
  if (nu - vantarT > 500) { vantarT = nu; const L = hjartLage(t); vantarV = !!L.U && (!L.klar || !L.gava); }
  return vantarV;
};

// Pet modes hjärtan (laddas först när de behövs, så att stadens moduler inte drar in Pet mode)
async function petLager() { return import('../pets/petmode-lager.js'); }

// Pet mode (js/scenes/petmode.js gor): man har gjort h med ett djur. Svar: { n, mal, klar, hj } | null
export async function hjartGjort(h, { tyst = false } = {}) {
  if (!hjartanAktiv()) return null;
  const t = hjartNu(), U = dagensUppdrag(t);
  if (!U || U.h !== h) return null;
  const S = hjartLas(t);
  if (S.klara.includes(U.dag)) return null;
  if (S.dag !== U.dag) { S.dag = U.dag; S.n = 0; }
  S.n++;
  const klar = S.n >= U.mal;
  if (klar) S.klara.push(U.dag);
  hjartSpara(S);
  if (klar) {
    try { const L = await petLager(), P = L.pmStore(); P.hjartan = Math.min(99999, (P.hjartan | 0) + U.hj); L.pmSpara(); } catch { /* utan Pet mode */ }
    try { window.stats8?.h('hjartan_uppdrag', { antal: S.klara.length }); } catch { /* 📊 */ }
  }
  if (!tyst) {
    if (klar) { play('fanfare'); toast($t`💕 Dagens hjärtuppdrag är klart! Du får ${U.hj} hjärtan.`, 'good'); }
    else toast($t`💕 Hjärtuppdraget: ${S.n} av ${U.mal}`);
  }
  return { n: S.n, mal: U.mal, klar, hj: klar ? U.hj : 0 };
}

// gåvan: hjärtgosedjuret i Pet modes låda (en gång). Svar: true om den lades dit nu
export async function hamtaHjartgavan() {
  const S = hjartLas();
  if (S.gava) return false;
  try {
    const L = await petLager(), P = L.pmStore();
    P.saker[GAVA] = Math.min(99, (P.saker[GAVA] || 0) + 1);
    L.pmSpara();
  } catch { return false; }
  S.gava = 1; hjartSpara(S);
  try { window.stats8?.h('hjartan_gava', {}); } catch { /* 📊 */ }
  return true;
}

// ---------- rutan 💕 (Pet mode-knappen, hjärtbordet på torget och länken) ----------
export async function openHjartan(A, { klar } = {}) {
  const t = hjartNu(), L = hjartLage(t), U = L.U;
  let ikon = '';
  try { const { sakIkon } = await import('../pets/petmode-saker.js'); const c = sakIkon(GAVA, 56); ikon = c ? c.toDataURL() : ''; } catch { /* utan bild */ }
  if (!U) {
    openModal($t('💕 Alla hjärtans dag med djuren'), `<p style="font-size:var(--f2)">${$t('Alla hjärtans dag med djuren firas 10–16 februari.')}</p>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
    return;
  }
  const pet = A?.sceneName === 'petmode' || A?.sceneName === 'petaffar';
  const dagar = [];
  for (let d = HJ_START; d <= HJ_SLUT; d++) {
    const k = L.klara.includes(d), idag = d === U.dag;
    dagar.push(`<span class="hj-dag${k ? ' hj-klar' : ''}" data-dag="${d}" style="display:inline-flex;flex-direction:column;align-items:center;min-width:34px;padding:3px 2px;border:2px solid ${idag ? '#ff8ab0' : 'rgba(255,255,255,.18)'};background:${k ? 'rgba(232,67,106,.28)' : 'rgba(255,255,255,.05)'}"><span style="font-size:18px;line-height:1.1;${k ? '' : 'opacity:.35'}">${k ? '💖' : '🤍'}</span><small>${d}/2</small></span>`);
  }
  const rad = L.klar
    ? `<b>${esc(uppdragText(U))}</b> <span class="hj-bock">✓ ${$t('Klart!')}</span><br><small>${esc($t`Du fick ${U.hj} hjärtan. Ett nytt uppdrag kommer i morgon.`)}</small>`
    : `<b>${esc(uppdragText(U))}</b><br><small>${esc($t`${L.n} av ${U.mal} – ger ${U.hj} hjärtan.`)} ${esc(pet ? $t('Knapparna finns längst ner i rummet.') : $t('Uppdragen gör du hemma hos djuren i 🐾 Pet mode.'))}</small>`;
  const gava = L.gava
    ? $t('Hjärtgosedjuret är ert! Det ligger i lådan 🧺 hemma hos djuren – också efter Alla hjärtans dag.')
    : $t('En present till djuren: ett hjärtgosedjur att leka med. Det kostar ingenting och ligger kvar i lådan 🧺 efter Alla hjärtans dag.');
  const knappar = [{ label: $t('Stäng'), onClick: closeModal }];
  if (!pet && A?.openPetmode) knappar.push({ label: $t('🐾 Till djuren'), onClick: () => { closeModal(); A.openPetmode('hjartan'); } });
  if (!L.gava) knappar.push({ label: $t('🎁 Ta hjärtgosedjuret'), cls: 'btn-go', onClick: async () => {
    const ny = await hamtaHjartgavan();
    closeModal(); play(ny ? 'fanfare' : 'ok');
    if (ny) toast($t('💝 Hjärtgosedjuret ligger i lådan 🧺. Ställ ut det i rummet så kan djuren leka med det!'), 'good');
    klar?.();
  } });
  else knappar[0].cls = 'btn-go';
  openModal($t('💕 Alla hjärtans dag med djuren'), `<p style="margin-top:0">${$t('Djuren firar Alla hjärtans dag 10–16 februari. Varje dag finns ett nytt hjärtuppdrag.')}</p>
    <div class="hj-uppdrag" style="display:flex;gap:10px;align-items:center;margin:6px 0;padding:6px 8px;background:${L.klar ? 'rgba(70,163,90,.22)' : 'rgba(255,255,255,.06)'};border:2px solid ${L.klar ? '#46a35a' : '#ff8ab0'}"><span style="font-size:26px">${U.ikon}</span><span>${rad}</span></div>
    <div class="hj-veckan" style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin:8px 0">${dagar.join('')}</div>
    <div class="hj-gava" style="display:flex;gap:10px;align-items:center;margin-top:8px">${ikon ? `<img alt="" src="${ikon}" style="width:56px;height:auto;image-rendering:pixelated;flex:none">` : ''}<p style="margin:0">${esc(gava)}</p></div>`, knappar);
}

// ---------- 🔗 pixelcity://hjartan ----------
// Till djuren (Pet mode – eller djuraffären om man inte har något djur). Under Alla hjärtans dag öppnas rutan där.
export function hjartLank(A) {
  if (!A?.openPetmode) return;
  if (!['petmode', 'petaffar'].includes(A.sceneName)) A.openPetmode('lank');
  if (!hjartanAktiv()) return;
  let varv = 0;
  const iv = setInterval(() => {   // vänta tills Pet mode står där utan en ruta öppen (högst en minut)
    if (++varv > 80) { clearInterval(iv); return; }
    if (!['petmode', 'petaffar'].includes(A.sceneName) || document.querySelector('#modal:not(.hidden)')) return;
    clearInterval(iv);
    openHjartan(A);
  }, 750);
}
