// 💒 VIGSELN MED EN INVÅNARE – samma vigsel i Söderkyrkan som när två spelare gifter sig (js/net/brollop.js), men helt utan
// nät: ingen inbjudan skickas och ingen annan spelare är med. Den här modulen har samma läge och faser som nätets bröllop,
// så att scenen js/scenes/kyrka.js kan läsa endera (lokalVigsel). Gästerna är invånarna man känner bäst.
import { $t } from './i18n.js';
import { openModal, closeModal, modalOpen, toast, esc } from './ui.js';
import { play } from './sound.js';
import { FASTID as NAT_FASTID, FART, FASER } from '../net/brollop.js';
import { BUILDINGS_S, doorCenter } from '../city/map.js';
import { INVANARE, invanare } from '../data/invanare.js';
import * as F from './folk.js';
import * as B0 from './barn.js';

const FASTID = { ...NAT_FASTID, samling: 14 };   // (ingen att vänta på: gästerna sitter redan)
const GASTER = 16;
let B = null, A0 = null, klocka = null;
const nu = () => performance.now();
const tid = () => (B ? (nu() - B.t0) / 1000 * FART : 0);

// har partnern sagt ja och går det att gifta sig nu? → invånaren
export function vantarVigsel(g) { const k = g && F.karleken(g); return k?.fria && F.kanKarlek(g, k.id, 'gifta').ok ? invanare(k.id) : null; }

// gästerna, längst fram först: barnet hemma, sedan de man känner bäst, sedan andra från stan
function gaster(g, id) {
  const L = INVANARE.filter((q) => q.id !== id).map((q, i) => [q, F.poang(g, q.id), (i * 37 + g.day * 11) % 60]).sort((a, b) => b[1] - a[1] || a[2] - b[2]);
  const ut = L.slice(0, GASTER).map(([q]) => ({ namn: q.namn, look: q.look }));
  if (g.barn && B0.stegAv(g.barn, g.day) !== 'bebis') ut.unshift({ namn: g.barn.namn, look: B0.lookFor(g.barn, g.day) });
  return ut;
}

export function folkVigselBorja(A) {
  const g = A.game, q = vantarVigsel(g); if (!q || B || A.brollop) return false;
  let hinder = null; try { hinder = A.scene?.leaveBlock?.() || null; } catch { hinder = null; }
  if (/^jobb/.test(A.sceneName || '')) hinder = $t('Du jobbar just nu. Gift er efter passet!');
  if (hinder) { toast(String(hinder), 'bad'); return false; }
  A0 = A;
  if (modalOpen()) closeModal();
  B = { bid: 'f' + Date.now().toString(36), lokal: true, roll: 'par', idx: 0, nr: -1, par: [{ id: 'jag', namn: A.avatar?.name || '' }, { id: 'inv', namn: q.namn }], inv: q, gaster: gaster(g, q.id), fas: 'samling', t0: nu(), framme: false };
  A.brollop = B;                              // (världen ger bröllopet en egen scen, så ingen annan spelare syns i kyrkan)
  const hus = BUILDINGS_S.find((x) => x.id === 'kyrka'); if (hus) { const d = doorCenter(hus); A.cityPos = [d.x, d.y + 4]; }
  A.visitTarget = null;
  clearInterval(klocka); klocka = setInterval(tick, 100);
  play('fanfare'); A.go('kyrka');
  return true;
}
function byt(f) {
  B.fas = f; B.t0 = nu();
  if (f !== 'slut') return;
  const g = A0.game; if (!F.karlek(g, B.inv.id, 'gifta').ok) return;
  try { g.glad?.(20, $t('Bröllopet'), 'brollop', 20); } catch { /* ok */ }
  g.save(); try { window.stats8?.h('folk_karlek', { text: 'gifta' }); } catch { /* 📊 */ }
}
function tick() {
  if (!B || B.fas === 'slut') return;
  const t = tid();
  if (t >= FASTID[B.fas] || (B.fas === 'fram' && B.framme && t > 0.8)) byt(FASER[FASER.indexOf(B.fas) + 1]);
}
function lamna() {
  if (!B) return;
  const klart = B.fas === 'slut'; B = null; clearInterval(klocka);
  if (A0) A0.brollop = null;
  if (!klart) toast($t('💒 Vigseln blev inte klar. Ni kan komma tillbaka till Söderkyrkan när ni vill.'));
}
// samma namn som exporten i js/net/brollop.js
const LOKAL = { FASTID, brollopLage: () => B, brollopTid: tid, brollopBorja: () => { if (B?.fas !== 'samling') return false; byt('fram'); return true; }, brollopFramme: () => { if (B?.fas === 'fram') B.framme = true; }, brollopLamna: lamna, onBrollop: () => () => {} };
export const lokalVigsel = () => (B ? LOKAL : null);

// den tysta kyrkan: prästen frågar när partnern har sagt ja
export function folkVidPorten(A) {
  const q = vantarVigsel(A.game); if (!q || B || modalOpen()) return false;
  openModal($t('💒 Söderkyrkan'), `<p style="font-size:var(--f2);margin-top:0">${$t`Prästen ler mot dig: "Du och ${esc(q.namn)} ska ju gifta er. Ska vi ha bröllopet nu?"`}</p>`, [
    { label: $t('💒 Ja, nu gifter vi oss'), cls: 'btn-go', onClick: () => { closeModal(); folkVigselBorja(A); } },
    { label: $t('Bara titta'), onClick: closeModal },
  ]);
  return true;
}
