// 🐾 PET MODE – rutorna för 🔥 sviten, 🎄 julkalendern och 🏠 hälsa på (reglerna ligger i petmode-sim.js,
// servern för besöken i js/net/djurhem.js).
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import * as PM from './petmode-sim.js';
import { SAKER, sakIkon } from './petmode-saker.js';
import { pmStore, pmSpara } from './petmode-lager.js';
import { hemLista, hemHamta, hemKan } from '../net/djurhem.js';

export const pmNu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
const sakNamn = (id) => SAKER[id]?.namn || '';
const ikonHtml = (id, px = 36) => { const cv = sakIkon(id, px); return cv ? `<img alt="" src="${cv.toDataURL()}" style="image-rendering:pixelated;vertical-align:middle;max-height:${px}px">` : '🎁'; };
// det man fick, som text: "15 hjärtan, Girlang"
export const gavoText = (g) => [g.hj ? $t`${g.hj} hjärtan` : '', ...(g.saker || []).map((x) => sakNamn(Array.isArray(x) ? x[0] : x) + (Array.isArray(x) && x[1] > 1 ? ' ×' + x[1] : ''))].filter(Boolean).join(', ');

// ---------------------------------------------------------------- 🔥 sviten
export function visaStreak() {
  const S = pmStore(), nu = pmNu(), n = PM.streakNu(S, nu), klar = PM.streakKlar(S, nu);
  const kommande = Object.keys(PM.STREAK_GAVOR).map(Number).filter((d) => d > n).slice(0, 3);
  openModal($t('🔥 Din svit'), `<p style="font-size:2em;margin:.2em 0">🔥 <b>${n}</b> ${n === 1 ? $t('dag') : $t('dagar')}</p>
    <p>${klar ? $t('Dagens omsorg är räknad. Kom tillbaka i morgon så växer sviten!') : n ? $t('Sköt om ett djur i dag så fortsätter sviten.') : $t('Sköt om ett djur varje dag. För varje dag i rad får du fler hjärtan.')}</p>
    <p>${$t`I morgon: ${PM.streakHjartan((klar ? n : Math.max(0, n)) + 1)} hjärtan.`} ${S.streak?.bast > n ? $t`Din längsta svit: ${S.streak.bast} dagar.` : ''}</p>
    <p><small>${PM.streakFrys(S, nu) ? $t('🧊 Frysskydd: 1. Missar du en dag räddar det sviten. Du får ett nytt varje vecka.') : $t('🧊 Veckans frysskydd är använt. Ett nytt kommer på måndag.')}</small></p>
    ${kommande.length ? `<h3>${$t('Presenter på vägen')}</h3>${kommande.map((d) => `<p>${ikonHtml(PM.STREAK_GAVOR[d], 30)} <b>${$t`Dag ${d}`}</b>: ${esc(sakNamn(PM.STREAK_GAVOR[d]))}</p>`).join('')}` : ''}`,
  [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
}

// ---------------------------------------------------------------- 🎄 julkalendern
const ORDNING = [7, 19, 2, 14, 22, 10, 16, 4, 12, 23, 1, 18, 9, 21, 6, 13, 3, 17, 11, 20, 8, 15, 5, 24];
export function visaJul(klar) {
  const S = pmStore();
  function rita() {
    const nu = pmNu(), L = PM.julLage(nu);
    if (!L) { toast($t('Julkalendern öppnar den 1 december.')); return; }
    PM.julVantar(S, nu);   // (nytt år → tom kalender)
    const o = S.jul.oppnade;
    const rutor = ORDNING.map((n) => {
      const oppen = o.includes(n), gar = n <= L.dag && !oppen, g = PM.JUL_LUCKOR[n];
      const inne = oppen ? (g.saker?.length ? ikonHtml(g.saker[0], 26) : '❤️') : `<b>${n}</b>`;
      return `<button data-lucka="${n}" ${gar ? '' : 'disabled'} style="aspect-ratio:1;border:2px solid ${gar ? '#ffd23f' : oppen ? '#3a7a4a' : '#5a2a2a'};background:${oppen ? '#1e3a28' : n % 2 ? '#a82a34' : '#1f6a3c'};color:#fff;font-size:${n === 24 ? 1.5 : 1.1}em;border-radius:6px;opacity:${gar || oppen ? 1 : 0.55};${gar ? 'box-shadow:0 0 0 2px rgba(255,210,63,.35)' : ''}">${inne}</button>`;
    }).join('');
    const dlg = openModal($t('🎄 Djurens julkalender'), `<p style="margin-top:0">${$t('En lucka om dagen fram till julafton. Missar du en dag kan du öppna den i efterhand.')}</p><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:5px">${rutor}</div>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
    dlg.querySelectorAll('[data-lucka]').forEach((b) => (b.onclick = () => {
      const n = +b.dataset.lucka, g = PM.julOppna(S, n, pmNu()); if (!g) return;
      pmSpara(); play(n === 24 ? 'fanfare' : 'ok'); klar?.();
      openModal($t`🎁 Lucka ${n}`, `<p style="text-align:center">${(g.saker || []).map((id) => ikonHtml(id, 64)).join(' ')}${g.hj ? ' <span style="font-size:2em">❤️</span>' : ''}</p><p style="text-align:center"><b>${esc(gavoText(g))}</b></p><p style="text-align:center"><small>${g.saker?.length ? $t('Sakerna ligger i lådan. Tryck på 🧺 för att ställa ut dem.') : ''}</small></p>`, [{ label: $t('Tack!'), cls: 'btn-go', onClick: () => { closeModal(); rita(); } }]);
    }));
  }
  rita();
}

// ---------------------------------------------------------------- 🏠 hälsa på hos en vän
// p = djuret som följer med (eller null). ga({ namn, hem }) när hemmet är hämtat.
export async function visaBesok(A, p, ga) {
  if (!hemKan(A)) { openModal($t('🏠 Hälsa på'), `<p>${$t('Här hälsar du på hemma hos dina vänner, med din figur och ett av dina djur.')}</p><p>${$t('Du behöver en figur i spelet och vänner i appen. Lägg till vänner under 👫 Vänner i mobilen i Pixelstaden.')}</p>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]); return; }
  const dlg0 = openModal($t('🏠 Hälsa på'), `<p>${$t('Letar efter dina vänners djur …')}</p>`, [{ label: $t('Stäng'), onClick: closeModal }]);
  const L = await hemLista(A);
  if (!dlg0.isConnected) return;
  const med = p ? `<p>🐾 ${$t`${esc(p.namn)} följer med dig.`}</p>` : `<p><small>${$t('Fiskar stannar hemma. Välj ett annat djur om du vill ta med ett.')}</small></p>`;
  const rader = !L ? `<p>${$t('Det gick inte att nå servern just nu. Försök igen om en stund.')}</p>`
    : !L.length ? `<p>${$t('Ingen av dina vänner har djur i Pet mode än. Tipsa dem!')}</p>`
      : L.map((v) => `<p><button class="btn btn-small btn-go" data-hos="${esc(v.vid)}">${$t('Hälsa på')}</button> <b>${esc(v.namn || '?')}</b> <small>${v.djur === 1 ? $t('1 djur') : $t`${v.djur} djur`}</small></p>`).join('');
  const dlg = openModal($t('🏠 Hälsa på'), `<p style="margin-top:0">${$t('Gå hem till en vän med din figur och ditt djur. Djuren kan leka med varandra och med allt som står där.')}</p>${med}${rader}`, [{ label: $t('Stäng'), onClick: closeModal }]);
  let upptagen = false;
  dlg.querySelectorAll('[data-hos]').forEach((b) => (b.onclick = async () => {
    if (upptagen) return; upptagen = true; play('click');
    const r = await hemHamta(A, b.dataset.hos, p?.namn || '');
    upptagen = false;
    if (r?.ok && r.hem?.djur?.length) { closeModal(); play('door'); ga({ namn: r.namn || '?', hem: r.hem }); }
    else toast(!r ? $t('Det gick inte att nå servern just nu. Försök igen om en stund.') : r.fel === 'inte vänner' ? $t('Ni måste vara vänner åt båda hållen först.') : $t('Det gick inte att hälsa på just nu.'), 'bad');
  }));
}
