// 👶 FAMILJ – appen i mobilen för barnet i huset (del s7, reglerna i js/core/barn.js, upplägget i docs/BARN.md).
//   • Utan barn: 🏡 Familjecentralen – vad det innebär, kravet på ett hem med plats och knappen 👶 Adoptera ett barn.
//   • Adoptionen: en kort ruta där man väljer namn (eller 🎲) och utseende (hud, hår, frisyr, tröja). Inget kostar något.
//   • Med barn: barnets ruta – porträttet (vaggan för bebisen), var barnet är just nu (hemma, i Pixelskolan, sover),
//     vad det berättade om skolan, dagens 1–3 önskningar och knapparna för det man gör hemma (gosa, sjunga, leka,
//     spela, läxhjälp). Önskningarna «parken», «djuren» och «leksak» upptäcks i spelet (barnStart nedan).
//   • Varje uppfylld önskan ger familjen lycka (g.glad med nyckeln 'barn', högst GLAD_TAK om dagen).
//   • Barnet hör till den egna sparfilen. Bor man ihop med en annan spelare synkas barnet inte över nätet.
// Barnvänligt: inga köp, inga uppmaningar att köpa, och barnet säger aldrig något om att köpa.
import { $t } from './i18n.js';
import { openModal, closeModal, toast, esc } from './ui.js';
import { play } from './sound.js';
import { portrait, personSprite } from './people.js';
import { homeOf } from '../game.js';
import * as B from './barn.js';
import { vaggaBild, skolaBild } from './barn-art.js';
import { folkIhop } from './folk.js';   // 👥 partnern bland stadens invånare är med och tar hem barnet
import { invanare } from '../data/invanare.js';
import { toyBag } from '../data/toys.js';   // (g.toys saknas efter en omladdning tills toyBag hämtat det sparade)

let A = null;
const sf = () => A?.game || null;
const stats = (h, f) => { try { window.stats8?.h(h, f); } catch { /* 📊 */ } };
const hemmaNu = () => A?.sceneName === 'room' && !A.visitTarget;   // spelaren är i sitt eget hem

// ---------------------------------------------------------------- texterna
export const STEG_NAMN = () => ({ bebis: $t('Bebis'), barn: $t('Barn'), tonaring: $t('Tonåring') });
export function onskNamn(vad, steg) {
  if (vad === 'parken') return steg === 'bebis' ? $t('En promenad i parken') : steg === 'tonaring' ? $t('Hänga i parken') : $t('Gå till parken');
  return ({ gosa: $t('Gosa'), sjunga: $t('En godnattvisa'), leka: $t('Leka tillsammans'), spela: $t('Spela ett spel ihop'), laxor: $t('Hjälp med läxan'), djuren: $t('Hälsa på djuren'), leksak: $t('En ny leksak') })[vad] || vad;
}
const IKON = { gosa: '🤗', sjunga: '🎵', parken: '🌳', djuren: '🐾', leksak: '🧸', leka: '🪀', spela: '🎲', laxor: '📚' };
const KNAPP = () => ({ gosa: $t('🤗 Gosa'), sjunga: $t('🎵 Sjung'), leka: $t('🪀 Leka'), spela: $t('🎲 Spela'), laxor: $t('📚 Hjälp till') });
function hur(b, vad, dag, min) {
  const n = b.namn;
  if (vad === 'parken') return $t`Gå till en park i stan, så följer ${n} med.`;
  if (vad === 'djuren') return $t`Gå till Tassbacken, Djurparken, djuraffären eller dina djur i Pet mode, så följer ${n} med.`;
  if (vad === 'leksak') return $t`En ny leksak från Leksakslådan gör ${n} glad.`;
  if (vad === 'laxor' && B.vardag(dag) && min < B.SKOLA[1]) return $t('Efter skolan, från kl 15.');
  return $t('Tryck på knappen när ni är hemma.');
}
// pratbubblorna hemma (barnet säger aldrig något om att köpa)
export function pratLinje(steg) {
  const L = steg === 'bebis' ? [$t('Ba-ba!'), $t('Hihi!'), $t('Gaa!'), $t('Mamma? Pappa?')]
    : steg === 'tonaring' ? [$t('Kan vi ta en promenad sen?'), $t('Du är faktiskt rätt bra.'), $t('Jag lär mig ett nytt trick på skateboard.'), $t('Får jag läsa en stund?')]
      : [$t('Kan vi leka?'), $t('Titta vad jag kan!'), $t('Jag tycker om dig!'), $t('Vet du vad jag drömde i natt?'), $t('Jag ritade en teckning till dig!')];
  return L[Math.floor(Math.random() * L.length)];
}
export const hejLinje = (steg) => (steg === 'bebis' ? $t('Hihi! 💛') : steg === 'tonaring' ? $t('Tjena!') : $t('Hej! 💛'));
const BERATT = () => ({
  barn: [$t('Vi målade med vattenfärg i dag!'), $t('Jag fick en ny kompis på rasten.'), $t('Vi lärde oss om rymden. Solen är en stjärna!'), $t('Läraren läste en spännande bok för oss.'), $t('Jag hoppade hopprep tjugo gånger i rad!'), $t('Vi planterade frön i små krukor.'), $t('Vi sjöng en ny sång på musiken.')],
  tonaring: [$t('Vi hade prov i matte. Det gick bra, tror jag!'), $t('Vi gör ett grupparbete om Pixelstadens historia.'), $t('Jag spelade trummor i skolans band.'), $t('Vi lärde oss programmera ett litet spel.'), $t('Vi spelade innebandy på idrotten.'), $t('Vi läste en bok om en drake på engelskan.')],
});
const berattelseText = (b, dag) => { const L = BERATT()[B.stegAv(b, dag) === 'tonaring' ? 'tonaring' : 'barn']; return L[(b.berattelse | 0) % L.length]; };
// barnet kommer hem från skolan och berättar (en gång per skoldag) – anropas av js/core/barn-rum.js
export function berattaSkolan(A0) {
  A = A0 || A; const g = sf(), b = g?.barn;
  if (!b || !B.hemFranSkolan(b, g.day, g.min) || b.berattat === g.day) return null;
  b.berattat = g.day; b.berattelse = Math.floor(Math.random() * 1000);
  const text = berattelseText(b, g.day);
  const d = g.glad(B.SKOLA_GLAD, '', 'barnskola', B.SKOLA_GLAD);
  g.save();
  toast($t`🎒 ${b.namn} är hemma från skolan: «${text}»` + (d ? ` +${d} 😊` : ''), 'good');
  return text;
}

// ---------------------------------------------------------------- en önskan är uppfylld
export function barnGjort(A0, vad, { tyst = false } = {}) {
  A = A0 || A; const g = sf(), b = g?.barn;
  if (!b) return null;
  const r = B.markera(b, vad, g.day);
  if (!r) return null;
  let d = g.glad(B.ONSK_GLAD, '', 'barn', B.GLAD_TAK);
  if (r.alla) d += g.glad(B.ALLA_GLAD, '', 'barn', B.GLAD_TAK);
  g.save();
  stats('barn_onskan', { text: vad });
  if (tyst) return { ...r, lycka: d };
  play(r.alla ? 'fanfare' : 'ok');
  const steg = B.stegAv(b, g.day);
  toast($t`✨ ${b.namn} blev glad: ${onskNamn(vad, steg)}!` + (d ? ` +${d} 😊` : ''), 'good');
  if (r.alla) setTimeout(() => toast($t`🎉 Alla önskningar är uppfyllda i dag! ${b.namn} är jätteglad.`, 'good'), 900);
  try { window.dispatchEvent(new CustomEvent('barn-sag', { detail: r.alla ? $t('Bästa dagen! 💛') : hejLinje(steg) })); } catch { /* ok */ }
  return { ...r, lycka: d };
}
// gör något hemma i barnets ruta (tar en stund på spelklockan)
function gorHemma(vad) {
  const g = sf(), b = g?.barn; if (!b) return;
  if (!hemmaNu()) { toast($t`🏠 Gå hem till ${b.namn} först.`, 'bad'); return; }
  if (!B.kanGoraHemma(b, vad, g.day, g.min)) { toast(B.iSkolan(b, g.day, g.min) ? $t`🎒 ${b.namn} är i skolan till kl 15.` : B.sover(b, g.day, g.min) ? $t`😴 ${b.namn} sover.` : $t('Efter skolan, från kl 15.'), 'bad'); return; }
  g.passTime(B.HEMMA[vad]);
  barnGjort(A, vad);
  openBarn(A);
}

// ---------------------------------------------------------------- räknaren på appen och de önskningar som upptäcks i spelet
export function barnBadge(A0) {
  const g = A0?.game, b = g?.barn;
  if (!b || !B.hemma(b, g.day, g.min)) return 0;
  const D = B.dagens(b, g.day, B.leksakerAv(toyBag(g)));
  return D.lista.length - D.klara.length;
}
let startad = false;
export function barnStart(A0) {
  A = A0;
  if (startad || typeof window === 'undefined') return;
  startad = true;
  setInterval(() => { try { barnTick(); } catch (e) { console.error('barnet:', e); } }, 1000);
}
export function barnTick() {
  const g = sf(), b = g?.barn;
  if (!b || A.attract) return;
  const steg = B.stegAv(b, g.day);
  if (steg !== b.steg) {   // barnet har vuxit (en gång per steg)
    const vaxt = B.STEG_ORDNING.indexOf(steg) > B.STEG_ORDNING.indexOf(b.steg);
    b.steg = steg; g.save();
    if (vaxt) { play('fanfare'); toast(steg === 'tonaring' ? $t`🎂 ${b.namn} har vuxit och är tonåring nu!` : $t`🎂 ${b.namn} har vuxit och är inte bebis längre! På vardagarna går ${b.namn} i Pixelskolan.`, 'good'); stats('barn_vaxt', { text: steg }); }
  }
  B.dagens(b, g.day, B.leksakerAv(toyBag(g)));
  if (!B.hemma(b, g.day, g.min)) return;
  if (B.oppen(b, 'parken', g.day) && A.sceneName === 'city' && B.iPark(A.scene?.worldX, A.scene?.worldY)) barnGjort(A, 'parken');
  if (B.oppen(b, 'djuren', g.day) && B.DJURSCENER.includes(A.sceneName)) barnGjort(A, 'djuren');
  if (B.oppen(b, 'leksak', g.day) && B.leksakerAv(toyBag(g)) > b.dag.leks) barnGjort(A, 'leksak');
}

// ---------------------------------------------------------------- stilen
function stil() {
  if (typeof document === 'undefined' || document.getElementById('barn-stil')) return;
  const s = document.createElement('style'); s.id = 'barn-stil';
  s.textContent = `.barn-kort{display:flex;gap:10px;align-items:center;background:#fff3d6;border:2px solid #c8892a;padding:6px 8px;margin:0 0 8px;font-size:var(--f2);line-height:1.2}
.barn-kort canvas{image-rendering:pixelated;flex:0 0 auto;background:#f1ebe0;border:2px solid var(--ink)}
.barn-kort small,.barn-not{color:var(--muted);font-size:var(--f2)}
.barn-rubrik{font:var(--f2) var(--head);margin:8px 0 4px}
.barn-rad{display:flex;gap:8px;align-items:center;margin:5px 0;padding:5px 8px;background:#fff;border:2px solid var(--ink);font-size:var(--f2)}
.barn-rad.klar{background:#dff2e2;border-color:#2f8f46}.barn-rad .ik{flex:0 0 auto;font-size:20px;width:28px;text-align:center}
.barn-rad .tx{flex:1 1 auto}.barn-rad .tx b{font-weight:normal}.barn-rad small{color:var(--muted)}
.barn-skola{display:flex;gap:10px;align-items:center;font-size:var(--f2);margin:4px 0 6px}.barn-skola canvas{image-rendering:pixelated;border:2px solid var(--ink)}
.barn-lista{margin:4px 0 8px;padding-left:18px;font-size:var(--f2)}
.barn-val{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;font-size:var(--f2)}
.barn-val .forh{display:flex;gap:6px;align-items:flex-end}.barn-val canvas{image-rendering:pixelated;background:#f1ebe0;border:2px solid var(--ink)}
.barn-val .falt{flex:1 1 260px;min-width:0}.barn-val input{font:inherit;font-size:var(--f2);padding:4px 6px;width:150px;border:2px solid var(--ink)}
.barn-farg{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px}
.barn-farg button{width:26px;height:26px;border:2px solid var(--ink);padding:0;cursor:pointer}.barn-farg button.on{outline:3px solid #ffd23f;outline-offset:1px}
.barn-farg button.stil{width:34px;height:30px;background:#f1ebe0}.barn-farg button.stil canvas{border:0;background:none;width:30px;height:26px}`;
  document.head.append(s);
}
const skala = (src, k) => { const c = document.createElement('canvas'); c.width = src.width * k; c.height = src.height * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height); return c; };
function bildAv(b, dag, sover = false) {
  if (B.stegAv(b, dag) === 'bebis') { const v = vaggaBild(B.rensaLook(b.look), sover); return v ? skala(v, 2) : document.createElement('canvas'); }
  const p = portrait(B.lookFor(b, dag), '#f1ebe0'); p.style.width = '56px'; p.style.height = '67px'; return p;
}

// ---------------------------------------------------------------- appen
export function openFamilj(A0) {
  A = A0; stil();
  const g = sf(); if (!g) return;
  if (g.barn) openBarn(A); else openFamiljecentralen(A);
}
// 🏡 Familjecentralen (inget barn än)
export function openFamiljecentralen(A0) {
  A = A0 || A; stil();
  const g = sf(); if (!g) return;
  const plats = B.harPlats(g.home), hem = homeOf(g.home);
  const sambo = !!(g.sambo || g.relation), partner = folkIhop(g);
  const body = `<p style="margin-top:0;font-size:var(--f2)">${partner ? esc($t`Välkomna, du och ${partner.namn}! Här kan ni adoptera ett barn som flyttar hem till er.`) : $t('Välkommen till Familjecentralen! Här kan du adoptera ett barn som flyttar hem till dig.')}</p>
    <ul class="barn-lista"><li>${$t('Barnet växer från bebis till barn och sedan tonåring.')}</li><li>${$t('Barn går i Pixelskolan på vardagarna och berättar om dagen när de kommer hem.')}</li>
    <li>${$t('Varje dag har barnet 1–3 små önskningar. Uppfyll dem, så blir hela familjen gladare.')}</li><li>${$t('Det kostar ingenting.')}</li></ul>
    ${plats ? '' : `<p class="barn-rad" data-bplats>${esc($t`Ett barn behöver ett eget hörn. Du bor i ${$t(hem.name)} – flytta till Lägenheten eller något större på Bostadsbyrån först.`)}</p>`}
    ${sambo ? `<p class="barn-not">${$t('Barnet bor i ditt hem och hör till ditt eget spel.')}</p>` : ''}`;
  play('click');
  openModal($t('🏡 Familjecentralen'), body, [
    { label: $t('👶 Adoptera ett barn'), cls: 'btn-go', hidden: !plats, onClick: () => openValj(A) },
    { label: $t('🔑 Bostadsbyrån'), cls: 'btn-gold', hidden: plats || !A.openHousing, onClick: () => { closeModal(); A.openHousing(); } },
    { label: $t('Stäng'), onClick: closeModal },
  ]);
}

// namnen att slumpa bland (samma som festgästerna i js/core/fest.js – redan översatta)
const NAMNEN = () => [$t('Alva'), $t('Leo'), $t('Saga'), $t('Elias'), $t('Wilma'), $t('Hugo'), $t('Maja'), $t('Noah'), $t('Ebba'), $t('Liam'), $t('Freja'), $t('Oscar'), $t('Ella'), $t('Viggo'), $t('Astrid'), $t('Malte'), $t('Signe'), $t('Melvin')];
const slumpNamn = () => { const L = NAMNEN(); return L[Math.floor(Math.random() * L.length)]; };
// rutan där man väljer namn och utseende (adoptionen, och ✏️ Ändra senare)
export function openValj(A0, { andra = false } = {}) {
  A = A0 || A; stil();
  const g = sf(); if (!g) return;
  const partner = invanare(folkIhop(g)?.id), likt = () => B.liknarLook(A.avatar?.look, partner.look);
  const val = { namn: andra && g.barn ? g.barn.namn : slumpNamn(), look: andra && g.barn ? B.rensaLook(g.barn.look) : partner ? likt() : B.slumpLook() };
  const farg = (falt, lista) => lista.map((c) => `<button type="button" data-bfarg="${falt}" data-v="${c}" style="background:${c}" title="${c}"></button>`).join('');
  const body = `<div class="barn-val"><div class="forh"><span data-bvagga></span><span data-bbarn></span></div>
    <div class="falt"><label>${$t('Namn')} <input data-bnamn maxlength="${B.NAMN_MAX}" value="${esc(val.namn)}" autocomplete="off"></label>
      <button type="button" class="btn btn-small" data-bslump>${$t('🎲 Slumpa')}</button>${partner ? ` <button type="button" class="btn btn-small" data-blik>${$t`💞 Lik dig och ${esc(partner.namn)}`}</button>` : ''}
      <div class="barn-rubrik">${$t('Hud')}</div><div class="barn-farg">${farg('skin', B.HUD)}</div>
      <div class="barn-rubrik">${$t('Hår')}</div><div class="barn-farg">${farg('hair', B.HAR)}</div>
      <div class="barn-rubrik">${$t('Frisyr')}</div><div class="barn-farg">${B.FRISYR.map((s) => `<button type="button" class="stil" data-bstil="${s}"></button>`).join('')}</div>
      <div class="barn-rubrik">${$t('Tröja')}</div><div class="barn-farg">${farg('shirt', B.TROJA)}</div></div></div>
    <p class="barn-not">${andra ? '' : $t('Barnet kommer hem som bebis och växer sedan för varje speldag.')}</p>`;
  const dlg = openModal(andra ? $t('✏️ Ändra') : $t('👶 Adoptera ett barn'), body, [
    { label: andra ? $t('✓ Spara') : $t('💛 Välkommen hem!'), cls: 'btn-go', onClick: () => klar() },
    { label: $t('Avbryt'), onClick: () => (andra ? openBarn(A) : openFamiljecentralen(A)) },
  ]);
  const ritaForh = () => {
    const tmp = { namn: 'x', look: val.look, fodd: 1 };
    const v = vaggaBild(val.look, false), p = portrait(B.lookFor(tmp, 1 + B.STEG.barn), '#f1ebe0');
    p.style.width = '64px'; p.style.height = '77px';
    dlg.querySelector('[data-bvagga]').replaceChildren(v ? skala(v, 2) : '');
    dlg.querySelector('[data-bbarn]').replaceChildren(p);
    dlg.querySelectorAll('[data-bfarg]').forEach((x) => x.classList.toggle('on', val.look[x.dataset.bfarg] === x.dataset.v));
    dlg.querySelectorAll('[data-bstil]').forEach((x) => {
      x.classList.toggle('on', val.look.style === x.dataset.bstil);
      const s = personSprite(B.lookFor({ namn: 'x', look: { ...val.look, style: x.dataset.bstil }, fodd: 1 }, 1 + B.STEG.barn), 'down', 0);
      const c = document.createElement('canvas'); c.width = 15; c.height = 13; const cx = c.getContext('2d'); cx.drawImage(s, 5, 8, 15, 13, 0, 0, 15, 13);
      x.replaceChildren(c);
    });
  };
  dlg.querySelectorAll('[data-bfarg]').forEach((x) => (x.onclick = () => { val.look[x.dataset.bfarg] = x.dataset.v; play('click'); ritaForh(); }));
  dlg.querySelectorAll('[data-bstil]').forEach((x) => (x.onclick = () => { val.look.style = x.dataset.bstil; play('click'); ritaForh(); }));
  dlg.querySelector('[data-bslump]').onclick = () => { val.look = B.slumpLook(); dlg.querySelector('[data-bnamn]').value = slumpNamn(); play('click'); ritaForh(); };
  const lk = dlg.querySelector('[data-blik]'); if (lk) lk.onclick = () => { val.look = likt(); play('click'); ritaForh(); };
  ritaForh();
  function klar() {
    const namn = B.rensaNamn(dlg.querySelector('[data-bnamn]').value) || slumpNamn();
    if (andra && g.barn) { g.barn.namn = namn; g.barn.look = B.rensaLook(val.look); g.save(); play('ok'); openBarn(A); return; }
    if (!B.harPlats(g.home)) { openFamiljecentralen(A); return; }
    g.barn = B.nyttBarn({ namn, look: val.look }, g.day);
    B.dagens(g.barn, g.day, B.leksakerAv(toyBag(g)));
    g.save();
    stats('barn_adopterat', { text: g.home });
    closeModal(); play('fanfare');
    toast(partner ? $t`👶 ${namn} har flyttat hem till dig och ${partner.namn}! Välkommen hem!` : $t`👶 ${namn} har flyttat hem till dig! Välkommen hem!`, 'good');
    if (!hemmaNu()) setTimeout(() => toast($t`🏠 Gå hem och hälsa på ${namn}.`), 1400);
  }
}

// barnets ruta
export function openBarn(A0) {
  A = A0 || A; stil();
  const g = sf(), b = g?.barn; if (!b) { openFamiljecentralen(A); return; }
  const dag = g.day, min = g.min, steg = B.stegAv(b, dag), D = B.dagens(b, dag, B.leksakerAv(toyBag(g))), N = STEG_NAMN();
  const skola = B.iSkolan(b, dag, min), sov = B.sover(b, dag, min);
  const lage = skola ? $t('I Pixelskolan till kl 15.') : sov ? $t('Sover.') : hemmaNu() ? $t('Hemma, här med dig.') : $t('Hemma.');
  const kvar = B.dagarTillNasta(b, dag);
  const vaxer = kvar == null ? '' : steg === 'bebis' ? (kvar === 1 ? $t('Blir ett barn i morgon.') : $t`Blir ett barn om ${kvar} dagar.`) : (kvar === 1 ? $t('Blir tonåring i morgon.') : $t`Blir tonåring om ${kvar} dagar.`);
  const dagar = B.dagarHemma(b, dag);
  const kort = `<div class="barn-kort"><span data-bbild></span><span><b>${esc(b.namn)}</b> · ${esc(N[steg])}<br><small>${esc(dagar === 0 ? $t('Kom hem i dag.') : dagar === 1 ? $t('Hemma i 1 dag.') : $t`Hemma i ${dagar} dagar.`)} ${esc(vaxer)}</small><br>${esc(lage)}</span></div>`;
  const skolRad = skola ? `<div class="barn-skola"><span data-bskola></span><span>${esc($t`${b.namn} är i Pixelskolan och kommer hem kl 15 med något att berätta.`)}</span></div>` : '';
  const beratt = b.berattat === dag && !skola ? `<p class="barn-rad"><span class="ik">🎒</span><span class="tx">${esc($t`${b.namn} berättade om skolan: «${berattelseText(b, dag)}»`)}</span></p>` : '';
  const K = KNAPP();
  const rader = D.lista.map((vad) => {
    const klar = D.klara.includes(vad), kan = vad in B.HEMMA && !klar;
    const ok = kan && hemmaNu() && B.kanGoraHemma(b, vad, dag, min);
    return `<div class="barn-rad${klar ? ' klar' : ''}" data-bonskan="${vad}"><span class="ik">${IKON[vad] || '💛'}</span><span class="tx"><b>${esc(onskNamn(vad, steg))}</b>${klar ? ` <span>✓ ${$t('Klar!')}</span>` : ''}<br><small>${esc(klar ? $t`${b.namn} blev glad.` : hur(b, vad, dag, min))}</small></span>
      ${kan ? `<button type="button" class="btn btn-small btn-go" data-bgor="${vad}"${ok ? '' : ' disabled'}>${K[vad]}</button>` : ''}</div>`;
  }).join('');
  const alla = D.klara.length >= D.lista.length;
  const body = `${kort}${skolRad}${beratt}
    <div class="barn-rubrik">${esc(D.lista.length === 1 ? $t`${b.namn} önskar sig en sak i dag:` : $t`${b.namn} önskar sig ${D.lista.length} saker i dag:`)}</div>${rader}
    <p class="barn-not">${alla ? $t('🎉 Alla önskningar är uppfyllda! Nya kommer i morgon.') + ' ' : ''}${$t('Varje uppfylld önskan gör familjen gladare.')}${g.sambo || g.relation ? ' ' + esc($t`${b.namn} hör till ditt eget spel.`) : ''}</p>`;
  const dlg = openModal($t('👶 Familj'), body, [
    { label: $t('✏️ Ändra'), onClick: () => openValj(A, { andra: true }) },
    { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal },
  ]);
  dlg.querySelector('[data-bbild]')?.replaceChildren(bildAv(b, dag, sov));
  const sk = dlg.querySelector('[data-bskola]'); if (sk) { const s = skolaBild(B.rensaLook(b.look)); if (s) sk.replaceChildren(skala(s, 2)); }
  dlg.querySelectorAll('[data-bgor]').forEach((x) => (x.onclick = () => gorHemma(x.dataset.bgor)));
}
