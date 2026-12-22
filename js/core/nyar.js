// 🎆 NYÅRSFESTEN I PIXELSTADEN (App Store-händelsen 28 dec 2026 – 2 jan 2027, app/tools/asc-event.mjs EVENTS.nyar).
// Den här filen har det som inte är grafik: vilka dagar festen pågår (telefonens datum), testdatumet, gåvorna från
// nyårsbordet och djuplänken pixelcity://nyar. Festen i staden (fyrverkeriet, pyntet på torget, partyhattarna på
// folket, nedräkningen vid tolvslaget) ritas av js/city/nyarsfest.js.
//
//   • Festen pågår 28 december – 2 januari, efter telefonens datum. Kvällen och natten följer spelets egen klocka.
//   • Nyårsbordet på torget: en gratis glitterpartyhatt (hat-nyar) och ett tomtebloss (bag-tomtebloss). De läggs i
//     garderoben (g.wardrobe) och ligger kvar där efter festen. Ingen köpruta och inget att betala.
//   • Testläge: ?datum=2026-12-31 (eller ?datum=2026-12-31T21:30) i adressen låtsas att telefonens klocka står där.
//     Klockan går vidare därifrån. Det sätter window.__presentNu, som julkalendern, presenterna och Tomtelandet
//     redan läser, så hela spelet tror på samma datum. Proven sätter window.__presentNu direkt (ms).
import { $t } from './i18n.js';
import { itemById, lookForItem } from '../data/wardrobe.js';
import { saveAvatar } from './avatar.js';
import { portrait } from './people.js';
import { openModal, closeModal, toast } from './ui.js';
import { play } from './sound.js';

// ---------- testdatumet ----------
export function lasTestdatum(sok = (typeof location !== 'undefined' ? location.search : '')) {
  try {
    const q = new URLSearchParams(sok).get('datum');
    const m = q && /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2})(?::(\d{2}))?)?$/.exec(q.trim());
    if (!m) return null;
    const nu = new Date();
    const d = m[4] != null ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +(m[5] || 0)) : new Date(+m[1], +m[2] - 1, +m[3], nu.getHours(), nu.getMinutes(), nu.getSeconds());
    return Number.isFinite(d.getTime()) ? d.getTime() : null;
  } catch { return null; }
}
if (typeof window !== 'undefined' && !('__presentNu' in window)) {
  const T = lasTestdatum();
  if (T) {
    const skillnad = T - Date.now();
    // klockan går vidare från testdatumet; ett prov som sätter window.__presentNu = … byter till ett fast värde
    Object.defineProperty(window, '__presentNu', {
      configurable: true, enumerable: true,
      get: () => Date.now() + skillnad,
      set(v) { Object.defineProperty(window, '__presentNu', { value: v, writable: true, configurable: true, enumerable: true }); },
    });
  }
}

// ---------- dagarna ----------
export const nyarNu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
// 28 december – 2 januari (telefonens datum)
export function nyarOppet(t = nyarNu()) { const d = new Date(t), m = d.getMonth(), dag = d.getDate(); return (m === 11 && dag >= 28) || (m === 0 && dag <= 2); }
export const nyarsafton = (t = nyarNu()) => { const d = new Date(t); return d.getMonth() === 11 && d.getDate() === 31; };
// året man firar in: 2027 både 28 december 2026 och 2 januari 2027
export const nyaAret = (t = nyarNu()) => { const d = new Date(t); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); };
export const nyarDag = (t = nyarNu()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// ---------- gåvorna på nyårsbordet ----------
export const NYAR_GAVOR = ['hat-nyar', 'bag-tomtebloss'];
export const harGavorna = (g) => NYAR_GAVOR.every((id) => g?.ownsWardrobe?.(id));
export const barGavorna = (A) => { const L = A?.avatar?.look || {}; return L.hat === 'nyar' && L.bag === 'tomtebloss'; };
// lägger hatten och blosset i garderoben (en gång – de är gratis och ligger kvar efter festen)
export function hamtaGavorna(g) {
  if (!g || !Array.isArray(g.wardrobe)) return false;
  let ny = false;
  for (const id of NYAR_GAVOR) if (itemById(id) && !g.wardrobe.includes(id)) { g.wardrobe.push(id); ny = true; }
  if (ny) { g.glad?.(3, $t('Nyårsfesten'), 'nyar', 3); g.save?.(); }
  return ny;
}
const medGavorna = (L) => NYAR_GAVOR.reduce((l, id) => lookForItem(itemById(id), l, { colors: true }), { ...(L || {}) });
export function taPaGavorna(A) {
  if (!A?.avatar) return;
  A.avatar = saveAvatar({ ...A.avatar, look: medGavorna(A.avatar.look) });
}

// Nyårsbordet: klick på bordet på torget (js/city/nyarsfest.js)
export function openNyarsbordet(A) {
  const g = A?.game;
  if (!g) return;
  const har = harGavorna(g), bar = barGavorna(A);
  const text = har
    ? (bar ? $t('Du har på dig din glitterpartyhatt och ditt tomtebloss. Gott nytt år!') : $t('Du har redan hämtat din glitterpartyhatt och ditt tomtebloss. De ligger i garderoben – ta på dem när du vill!'))
    : $t('Gott nytt år! Här får alla en glitterpartyhatt och ett tomtebloss att hålla i – gratis. De finns kvar i garderoben efter festen.');
  const dlg = openModal($t('🥳 Nyårsbordet'), `<div style="display:flex;gap:12px;align-items:center"><span class="nyar-bild"></span><p style="font-size:var(--f2);margin:0">${text}</p></div>`, [
    { label: har && bar ? $t('Tack!') : $t('Inte nu'), cls: har && bar ? 'btn-go' : '', onClick: closeModal },
    { label: har ? $t('🥳 Ta på dem') : $t('🥳 Ta hatten och tomteblosset'), cls: 'btn-go', hidden: har && bar, onClick: () => {
      closeModal();
      const ny = hamtaGavorna(g);
      taPaGavorna(A);
      play(ny ? 'fanfare' : 'ok');
      toast(ny ? $t('🥳 Glitterpartyhatten och tomteblosset är dina! De ligger i garderoben – även efter festen.') : $t('🥳 Nu har du på dig hatten och tomteblosset.'), 'good');
    } },
  ]);
  // så här ser man ut med dem på sig (porträttet ur figuren)
  try { const c = portrait(medGavorna(A.avatar?.look), '#2a2f5c'); c.style.cssText = 'width:80px;height:96px;image-rendering:pixelated;border-radius:6px;flex:none'; dlg?.querySelector('.nyar-bild')?.append(c); } catch { /* utan bild */ }
}

// ---------- 🔗 pixelcity://nyar ----------
// Under festen: till torget i stadsparken (vid nyårsbordet). Annars: bara staden, som vanligt.
export const NYAR_PLATS = { x: 918, y: 338 };   // på gången nordväst om fontänen, framför nyårsbordet (js/city/nyarsfest.js)
export function nyarLank(A) {
  let varv = 0;
  const iv = setInterval(() => {   // vänta tills spelaren har valt sin figur i huvudmenyn och står i rummet eller staden utan en ruta öppen (högst tio minuter)
    if (++varv > 800) { clearInterval(iv); return; }
    if (!A?.game || A.attract || !/^(room|city)$/.test(A.sceneName || '') || document.querySelector('#modal:not(.hidden)')) return;
    clearInterval(iv);
    const fest = nyarOppet();
    if (A.sceneName === 'city') {
      if (fest) A.scene?.stallTill?.(NYAR_PLATS.x, NYAR_PLATS.y);
    } else {
      if (fest) { A.cityPos = [NYAR_PLATS.x, NYAR_PLATS.y]; A.leftHome = false; }
      A.go('city');
    }
    if (fest) setTimeout(() => toast($t('🎆 Nyårsfest på torget! Hämta en gratis partyhatt och ett tomtebloss vid nyårsbordet.'), 'good'), 900);
  }, 750);
}
