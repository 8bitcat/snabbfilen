// 🐾 DJURETS DAG – apprapporten 17 dec (s2, «Djurets dag: tre små önskningar»), Carl vill ha allt i rapporterna byggt.
// Varje morgon (från kl. 6, som presenterna) har djuren i Pet mode tre önskningar. De klaras genom att göra sådant
// som redan finns i spelet:
//   🦮 en promenad  – gå omkring i rummet så följer det valda djuret med (PROM_MAL punkter), hälsa på en vän med
//                     djuret (🏡), eller gå ut med ett djur i staden (js/pets/sim.js walkEnd)
//   🧸 en ny leksak – köp en leksak i djuraffären (js/scenes/petaffar.js)
//   🛁 ett bad      – välj djuret och tryck på ett bad i rummet (Plaskdamm, Badkar, Sandbad …)
// Har man inget bad som passar djuren blir den tredje önskningen «det i tankebubblan» (gör det djuret önskar sig),
// och har man bara fiskar blir promenaden «mat». Listan bestäms när dagen börjar och ändras inte under dagen.
// Varje önskan ger ONSK_HJ hjärtan, alla tre ALLA_HJ till och en dag i ⭐ önskesviten. Sviten har samma frysskydd
// som presentsviten (js/core/svit.js): ett per vecka, och firande med konfetti och pixelpokal vid 3, 7, 14 och 30
// dagar. Inga köp, ingen nedräkning: önskningarna syns i Pet mode (raden under djurets kort) och i rutan ⭐.
// Sparas i Pet modes sparfil (petmode-sim.js franText): S.dagens = { dag, lista, klara, prom, alla? },
// S.onskesvit = { dagar, senast, frys, frysV, bast, raddad? }.
import { $t } from '../core/i18n.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { SPECIES } from './sprite-data.js';
import { sakAv, passar } from './petmode-saker.js';
import { pmStore, pmSpara } from './petmode-lager.js';
import { dagNyckel, svitSteg, svitNu, frysKvar, nastaFirande, firaSvit } from '../core/svit.js';

export const ONSK_HJ = 5, ALLA_HJ = 15, PROM_MAL = 260, NY_DAG_KL = 6;
// testrobotarna ser det gamla läget (deras hjärtsummor räknar inte med önskningarna) – ?djurdag tar fram det nya,
// som ?petzoom och ?toning (HANDOVER.md 17 dec)
export const aktiv = () => { try { return !navigator.webdriver || new URLSearchParams(location.search).has('djurdag'); } catch { return true; } };
const nuT = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
export const dagIdag = (t = nuT()) => dagNyckel(t, NY_DAG_KL);
const landdjur = (S) => S.djur.filter((p) => !SPECIES[p.species]?.vatten);
const LEK_BRUK = new Set(['leka', 'aka', 'springa', 'hoppa', 'klattra']);
// är saken en leksak? (paket räknas om något i dem är en leksak)
export const arLeksak = (id, djup = 0) => { const s = sakAv(id); return !!s && (LEK_BRUK.has(s.bruk) || !!s.lek || (djup < 2 && (s.ger || []).some(([g]) => arLeksak(g, djup + 1)))); };
// baden som passar något av djuren: { rum: [utställda], lada: [sakId i lådan] }
export function badFor(S) {
  const L = landdjur(S), ok = (id) => { const s = sakAv(id); return s?.bruk === 'bada' && L.some((p) => passar(s, p.species)); };
  return { rum: S.rum.filter((r) => !r.i && ok(r.id)), lada: Object.keys(S.saker || {}).filter((id) => S.saker[id] > 0 && ok(id)) };
}
export function valjOnskningar(S) {
  const land = landdjur(S).length > 0, b = badFor(S);
  return [land ? 'promenad' : 'mata', 'leksak', land && (b.rum.length || b.lada.length) ? 'bad' : 'onskan'];
}
// dagens önskningar (en ny lista när dagen är ny)
export function dagens(S, t = nuT()) {
  const dag = dagIdag(t);
  if (!S.dagens || S.dagens.dag !== dag) S.dagens = { dag, lista: valjOnskningar(S), klara: [], prom: 0 };
  return S.dagens;
}
export const onskSvit = (S) => S.onskesvit || (S.onskesvit = { dagar: 0, senast: '' });
export const oppen = (S, vad, t = nuT()) => { if (!S?.djur?.length) return false; const D = dagens(S, t); return D.lista.includes(vad) && !D.klara.includes(vad); };
// en önskan är uppfylld (ren logik). Svar: { vad, hjartan, alla, svit (svitSteg-svaret när alla tre blev klara) } | null
export function markera(S, vad, t = nuT()) {
  if (!S?.djur?.length || !oppen(S, vad, t)) return null;
  const D = dagens(S, t);
  D.klara.push(vad);
  let hjartan = ONSK_HJ, svit = null;
  const alla = D.klara.length >= D.lista.length && !D.alla;
  if (alla) {
    D.alla = 1; hjartan += ALLA_HJ;
    svit = svitSteg(onskSvit(S), D.dag);
    if (svit?.raddad) S.onskesvit.raddad = D.dag;
  }
  S.hjartan = Math.min(99999, (S.hjartan | 0) + hjartan);
  return { vad, hjartan, alla, svit };
}

// ---------------------------------------------------------------- texterna
export const ONSK_NAMN = () => ({ promenad: $t('En promenad'), leksak: $t('En ny leksak'), bad: $t('Ett bad'), onskan: $t('Det i tankebubblan'), mata: $t('Mat') });
// (samma önskningar mitt i en mening, i notisen)
const ONSK_LITEN = () => ({ promenad: $t('en promenad'), leksak: $t('en ny leksak'), bad: $t('ett bad'), onskan: $t('det i tankebubblan'), mata: $t('mat') });
const vemNamn = (S) => (S.djur.length === 1 ? S.djur[0].namn : null);
function hur(S, vad) {
  const n = vemNamn(S) || $t('djuret');
  if (vad === 'promenad') return $t`Gå omkring i rummet så följer ${n} med. Det räknas också när ni hälsar på en vän, eller när du går ut med ett djur i staden.`;
  if (vad === 'leksak') return $t('Köp en ny leksak i djuraffären 🏬.');
  if (vad === 'bad') return badFor(S).rum.length ? $t`Välj ${n} och tryck på badet i rummet.` : $t('Ställ ut badet från lådan 🧺 och tryck på det.');
  if (vad === 'onskan') return $t('Gör det som djuret tänker på i tankebubblan.');
  return $t('Ge djuret mat med 🍖.');
}

// ---------------------------------------------------------------- små pixelikoner (7×5, som tankebubblornas i petmode.js)
const rc = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
export const DAG_IKON = {
  promenad: (c, x, y) => { rc(c, x + 1, y, 1, 1, '#c8844a'); rc(c, x + 3, y, 1, 1, '#c8844a'); rc(c, x + 5, y, 1, 1, '#c8844a'); rc(c, x + 2, y + 2, 3, 1, '#c8844a'); rc(c, x + 1, y + 3, 5, 1, '#c8844a'); rc(c, x + 2, y + 4, 3, 1, '#a8643a'); },   // tassen
  leksak: (c, x, y) => { rc(c, x + 2, y, 3, 5, '#e8a020'); rc(c, x + 1, y + 1, 5, 3, '#e8a020'); rc(c, x + 1, y + 2, 5, 1, '#fff0a0'); },   // bollen
  bad: (c, x, y) => { rc(c, x, y + 2, 7, 2, '#3a8fd0'); rc(c, x + 1, y + 4, 5, 1, '#2a6aa8'); rc(c, x + 1, y + 2, 2, 1, '#d8f2ff'); rc(c, x + 2, y, 1, 1, '#d8f2ff'); rc(c, x + 4, y + 1, 1, 1, '#d8f2ff'); },   // badkaret med bubblor
  onskan: (c, x, y) => { rc(c, x + 1, y, 5, 3, '#fff8ec'); rc(c, x, y + 1, 7, 1, '#fff8ec'); rc(c, x + 1, y + 4, 1, 1, '#fff8ec'); rc(c, x + 2, y + 1, 1, 1, '#e8436a'); rc(c, x + 4, y + 1, 1, 1, '#e8436a'); },   // tankebubblan
  mata: (c, x, y) => { rc(c, x + 1, y + 2, 5, 3, '#c84a3c'); rc(c, x, y + 2, 7, 1, '#e86a5a'); rc(c, x + 2, y, 3, 2, '#8a5a3a'); },   // skålen
};
const ikonHtml = (vad, k = 5) => {
  try { const c = document.createElement('canvas'); c.width = 7; c.height = 5; DAG_IKON[vad]?.(c.getContext('2d'), 0, 0); return `<img alt="" src="${c.toDataURL()}" style="width:${7 * k}px;height:${5 * k}px;image-rendering:pixelated;vertical-align:middle">`; } catch { return ''; }
};

// ---------------------------------------------------------------- en önskan blev uppfylld (alla delar av spelet)
// tyst: ingen lapp och inget firande (testerna). Svar som markera().
export function djurdagGjort(vad, { tyst = false } = {}) {
  if (!aktiv()) return null;
  let S;
  try { S = pmStore(); } catch { return null; }
  const r = markera(S, vad);
  if (!r) return null;
  pmSpara();
  try { window.stats8?.h('djurdag_onskan', { text: vad }); } catch { /* 📊 statistiken (js/core/stats8.js) */ }
  if (r.alla) try { window.stats8?.h('djurdag_klar', { antal: S.onskesvit?.dagar | 0 }); if (r.svit?.raddad) window.stats8?.h('svit_frys', { plats: 'djurdag', antal: S.onskesvit.dagar | 0 }); } catch { /* 📊 */ }
  if (tyst) return r;
  play(r.alla ? 'fanfare' : 'pling');
  toast($t`✨ Önskan uppfylld: ${ONSK_NAMN()[vad]}! Du får ${r.hjartan} hjärtan.`, 'good');
  if (r.alla) setTimeout(() => firaDagen(S, r), 700);
  return r;
}
// alla tre klara: konfetti (och pokalen vid 3, 7, 14 och 30 dagar i rad)
export function firaDagen(S, r) {
  const n = S.onskesvit?.dagar | 0, m = nastaFirande(n), pokal = !!r?.svit?.firande;
  if (r?.svit?.raddad) setTimeout(() => toast($t`🧊 Frysskyddet räddade din önskesvit! ⭐ ${n} dagar i rad.`, 'good'), 1600);
  if (pokal) try { window.stats8?.h('svit_fira', { plats: 'djurdag', antal: n }); } catch { /* 📊 */ }
  return firaSvit({ dagar: n, pokal, text: pokal ? $t`⭐ ${n} dagar i rad med alla önskningar!` : $t('🐾 Djurets dag är klar!'), under: pokal ? (m ? $t`🏆 Nästa pokal vid ${m} dagar.` : $t('Alla pokaler är dina!')) : (n > 1 ? $t`Alla tre önskningarna är uppfyllda. ⭐ ${n} dagar i rad.` : $t('Alla tre önskningarna är uppfyllda. ⭐ Din önskesvit har börjat!')) });
}

// ---------------------------------------------------------------- rutan ⭐ Djurets dag
export function visaDjurdag() {
  const S = pmStore(), D = dagens(S), N = ONSK_NAMN(), sv = onskSvit(S), dag = D.dag, n = svitNu(sv, dag), fk = frysKvar(sv, dag), m = nastaFirande(n);
  const vem = vemNamn(S);
  const rader = D.lista.map((vad) => {
    const klar = D.klara.includes(vad), prom = vad === 'promenad' && !klar ? Math.min(99, Math.floor((D.prom || 0) / PROM_MAL * 100)) : 0;
    return `<div class="dd-rad${klar ? ' dd-klar' : ''}" data-onskan="${vad}" style="display:flex;gap:10px;align-items:center;margin:6px 0;padding:6px 8px;background:${klar ? 'rgba(70,163,90,.22)' : 'rgba(255,255,255,.06)'};border:2px solid ${klar ? '#46a35a' : 'rgba(255,255,255,.18)'}">
      <span style="flex:0 0 auto;background:#2a2530;padding:8px 6px;line-height:0">${ikonHtml(vad)}</span>
      <span style="flex:1 1 auto"><b>${esc(N[vad])}</b>${klar ? ` <span class="dd-bock">✓ ${$t('Klar!')}</span>` : ''}<br><small>${esc(klar ? $t`Du fick ${ONSK_HJ} hjärtan.` : hur(S, vad))}${prom ? ' ' + esc($t`(${prom} % av promenaden)`) : ''}</small></span></div>`;
  }).join('');
  const alla = D.klara.length >= D.lista.length;
  const svitRad = n > 1 ? $t`⭐ Önskesvit: ${n} dagar i rad.` : n === 1 ? $t('⭐ Önskesvit: 1 dag.') : $t('⭐ Uppfyll alla tre önskningar så börjar en önskesvit.');
  openModal($t('🐾 Djurets dag'), `<p style="margin-top:0">${esc(vem ? $t`${vem} har tre önskningar i dag:` : $t('Djuren har tre önskningar i dag:'))}</p>${rader}
    <p class="dd-svit">${alla ? $t('🎉 Alla tre är uppfyllda i dag! Nya önskningar kommer i morgon bitti.') + '<br>' : ''}${svitRad} ${m ? $t`🏆 Nästa pokal vid ${m} dagar.` : ''}</p>
    <p class="dd-frys"><small>${sv.raddad === dag ? $t('🧊 Frysskyddet räddade din svit i dag!') + ' ' : ''}${fk ? $t('🧊 Frysskydd: 1. Missar du en dag räddar det sviten. Du får ett nytt varje vecka.') : $t('🧊 Veckans frysskydd är använt. Ett nytt kommer på måndag.')}</small></p>
    <p><small>${$t`Varje önskan ger ${ONSK_HJ} hjärtan, och alla tre ger ${ALLA_HJ} till.`}${D.lista.includes('onskan') ? ' ' + $t('Köp ett bad i affären, så kan djuret önska sig ett bad.') : ''}</small></p>`,
  [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
}

// ---------------------------------------------------------------- notisen på morgonen (js/pets/petmode-notiser.js)
// S = en kopia av sparfilen, t = nu. Svar: { at, body } för nästa morgon kl. 8 – eller null
export function morgonNotis(S, t) {
  if (!S?.djur?.length || !aktiv()) return null;
  const at = new Date(t); at.setHours(8, 0, 0, 0);
  if (at.getTime() <= t + 60000) at.setDate(at.getDate() + 1);
  const dag = dagIdag(at.getTime());
  if (S.dagens?.dag === dag && S.dagens.klara?.length >= 3) return null;
  const lista = (S.dagens?.dag === dag ? S.dagens.lista : valjOnskningar(S)).map((v) => ONSK_LITEN()[v]).join(', ');
  const vem = vemNamn(S);
  return { at, body: vem ? $t`🐾 ${vem} har tre önskningar i dag: ${lista}.` : $t`🐾 Djuren har tre önskningar i dag: ${lista}.` };
}
