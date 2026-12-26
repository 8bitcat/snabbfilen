// 💕 KÄRLEKEN MED STADENS INVÅNARE (Kyosas önskan, Carl 2026-12-26: «alla kombinationer ska funka»). Delen i personkortet
// (js/core/folkapp.js): säga att man är kär, bli ihop, flytta ihop, fria, bli en familj och göra slut. Reglerna: kanKarlek i
// js/core/folk.js, siffrorna i js/data/folk-balans.js, vigseln i js/core/folkbrollop.js, partnern hemma i js/core/folkrum.js.
// Kön frågas aldrig, nämns aldrig och styr ingenting: namnet, «hen» eller «din partner».
import { $t } from './i18n.js';
import { openModal, closeModal, toast, esc } from './ui.js';
import { play } from './sound.js';
import { portrait } from './people.js';
import { invanare } from '../data/invanare.js';
import { KARLEK } from '../data/folk-balans.js';
import * as F from './folk.js';
import { openPerson, STEG_NAMN, STEG_HJARTA } from './folkapp.js';
import { openFamilj } from './barnapp.js';
import { flyttarIn } from './folkrum.js';
import { folkVigselBorja } from './folkbrollop.js';

const st8 = (n, f) => { try { window.stats8?.h(n, f); } catch { /* 📊 */ } };
const KNAPP = () => ({ kar: ['💗', $t('Säg att du är kär')], par: ['💞', $t('Fråga om ni ska bli ihop')], flytta: ['🏠', $t('Fråga om ni ska flytta ihop')], gifta: ['💍', $t('Fria')] });
const dagar = (n) => (n < 1 ? $t('sedan i dag') : n === 1 ? $t('sedan i går') : $t`i ${n} dagar`);

function stil() {
  if (typeof document === 'undefined' || document.getElementById('folkk-stil')) return;
  const s = document.createElement('style'); s.id = 'folkk-stil';
  s.textContent = `.folkk{background:#ffe6ee;border:2px solid #c0405e;padding:6px 8px;margin:8px 0 0;font-size:var(--f2);line-height:1.12}
.folkk .folk-gor{margin-top:6px}.folkk p{margin:4px 0 0}.folkk .topp{display:flex;align-items:center;gap:8px;justify-content:space-between}
.folkk .slut{background:none;border:0;padding:4px 6px;font:inherit;color:var(--muted);text-decoration:underline;cursor:pointer}
.folkk-scen{display:flex;gap:14px;align-items:center;justify-content:center;margin:0 0 8px}
.folkk-scen canvas{image-rendering:pixelated;border:3px solid var(--ink);display:block}
.folkk-hj{font-size:44px;line-height:1;animation:folkkPuls .7s steps(4) infinite alternate}
.folkk-sager{background:#fff;border:3px solid var(--ink);padding:6px 10px;font-size:var(--f2);line-height:1.15;text-align:center}
@keyframes folkkPuls{from{transform:translateY(3px)}to{transform:translateY(-3px)}}`;
  document.head.append(s);
}

// det som saknas till nästa sak, i en kort rad
function saknas(vad, r) {
  const S = STEG_NAMN(), n = r.kvar;
  const krav = r.skal === 'steg' ? $t`när ni är ${STEG_HJARTA[r.steg]} ${S[r.steg]}`
    : r.skal === 'stunder' ? (n === 1 ? $t('när ni har gjort en sak till ihop') : $t`när ni har gjort ${n} saker till ihop`)
      : r.skal === 'dejter' ? (n === 1 ? $t('efter en dejt till') : $t`efter ${n} dejter till`)
        : r.skal === 'dagar' ? (n === 1 ? $t('om en dag') : $t`om ${n} dagar`) : '';
  return krav ? `${KNAPP()[vad][0]} ${KNAPP()[vad][1]}: ${krav}.` : '';
}

export function karlekDel(A, id) {
  const g = A.game, q = invanare(id); if (!g || !q || q.barn) return '';
  const k = F.karleken(g), min = k?.id === id, N = KNAPP();
  if (!min && F.steg(g, id) < KARLEK.kar.steg) return '';
  stil();
  const ram = (x) => `<div class="folkk" data-karlek="${min ? k.status : ''}">${x}</div>`;
  const kn = (vad, ikon, text) => `<button type="button" class="btn btn-go" data-karl="${vad}"><span>${ikon}</span><span class="tx">${text}</span></button>`;
  if (!min) {
    if (g.relation) return ram(esc($t`💕 Du är ihop med ${g.relation.namn}, så du och ${q.namn} är vänner.`));
    if (k) return ram(esc(k.status === 'kar' ? $t`💗 Du är kär i ${invanare(k.id).namn}, så du och ${q.namn} är vänner.` : $t`💕 Du är ihop med ${invanare(k.id).namn}, så du och ${q.namn} är vänner.`));
    if (F.person(g, id).vanSvar) return ram(esc($t`💛 ${q.namn} vill vara din vän.`));
    const r = F.kanKarlek(g, id, 'kar');
    // (den som bara vill vara vänner ser likadan ut tills man har frågat, och har samma krav)
    const s = r.skal === 'baravan' && F.saker(g, id) < KARLEK.kar.stunder ? { skal: 'stunder', kvar: KARLEK.kar.stunder - F.saker(g, id) } : r;
    return ram(s.ok || s.skal === 'baravan' ? `<div class="folk-gor" style="margin-top:0">${kn('kar', ...N.kar)}</div>` : esc(saknas('kar', s)));
  }
  const lage = k.status === 'gift' ? $t`💍 Gift med ${q.namn} ${dagar(g.day - k.gift)}` : k.status === 'par' ? $t`💕 Ihop med ${q.namn} ${dagar(g.day - k.sedan)}` : $t`💗 Du och ${q.namn} är kära`;
  const nasta = k.status === 'kar' ? ['par'] : ['flytta', 'gifta'], knappar = [], rader = [];
  for (const vad of nasta) {
    const r = F.kanKarlek(g, id, vad);
    if (r.ok) knappar.push(vad === 'gifta' && k.fria ? kn('kyrkan', '💒', $t('Gift er i Söderkyrkan')) : kn(vad, ...N[vad]));
    else if (r.skal !== 'klart') { const t = saknas(vad, r); if (t) rader.push(t); }
  }
  if (k.status !== 'kar' && k.bor) { if (g.barn) rader.push($t`👶 ${g.barn.namn} bor hemma hos er.`); else knappar.push(kn('barn', '👶', $t('Bli en familj'))); }
  return ram(`<div class="topp"><b>${esc(lage)}${k.bor ? ' · ' + esc($t('🏠 Ni bor ihop')) : ''}</b><button type="button" class="slut" data-karl="slut">${$t('Gör slut')}</button></div>
    ${knappar.length ? `<div class="folk-gor">${knappar.join('')}</div>` : ''}${rader.map((t) => `<p>${esc(t)}</p>`).join('')}`);
}

// personens svar: båda porträtten, hjärtat och repliken
function svar(A, q, titel, rad, hjarta, knappar, extra = '') {
  stil();
  const dlg = openModal(titel, `<div class="folkk-scen"><span data-jag></span><span class="folkk-hj">${hjarta}</span><span data-hen></span></div><div class="folkk-sager">«${esc(rad)}»</div>${extra ? `<p style="font-size:var(--f2);text-align:center;margin:8px 0 0">${extra}</p>` : ''}`, knappar);
  dlg.classList.add('dlg-folk'); dlg.dataset.karleksvar = q.id;
  for (const [sel, L] of [['[data-jag]', A.avatar?.look], ['[data-hen]', q.look]]) { const c = portrait(L || {}, '#ffe6ee'); c.style.width = '80px'; c.style.height = Math.round(80 * c.height / c.width) + 'px'; dlg.querySelector(sel).append(c); }
  return dlg;
}

export function karlekKlick(dlg, A, id, o = {}) {
  dlg.querySelectorAll('[data-karl]').forEach((b) => (b.onclick = () => { play('click'); GOR[b.dataset.karl]?.(A, id, o); }));
}
const kortet = (A, id, o, rad) => ({ label: $t('💛 Vad fint!'), cls: 'btn-go', onClick: () => openPerson(A, id, rad ? { ...o, svar: rad } : o) });
// steget är taget: spara, fira och låt personen svara
function steget(A, id, o, vad, titel, rad, hjarta, lycka, extra) {
  const g = A.game, q = invanare(id), r = F.karlek(g, id, vad); if (!r.ok) { openPerson(A, id, o); return; }
  g.glad?.(lycka, '', 'folkkarlek', 12); g.save(); st8('folk_karlek', { text: vad });
  play('fanfare'); if (o.nara) o.sag?.(rad);
  svar(A, q, titel, rad, hjarta, [kortet(A, id, o, rad)], extra);
}
const GOR = {
  kar(A, id, o) {
    const g = A.game, q = invanare(id);
    if (q.baraVan) {
      if (F.kanKarlek(g, id, 'kar').skal !== 'baravan') return;
      F.folkOf(g).p[id].vanSvar = 1; g.save(); play('ok');
      const rad = $t('Vad fint att du säger det! Jag vill gärna vara din vän, och det är jag jätteglad för.');
      if (o.nara) o.sag?.(rad);
      svar(A, q, $t`💛 ${esc(q.namn)}`, rad, '💛', [kortet(A, id, o, rad)]); return;
    }
    steget(A, id, o, 'kar', $t('💗 Ni är kära!'), $t('Åh! Jag tycker om dig också. Jättemycket!'), '💗', 5, esc($t`Gå på ${KARLEK.par.dejter} dejter, så kan ni bli ihop. En dejt är att fika, sitta i parken, gå på bio och sådant.`));
  },
  par: (A, id, o) => steget(A, id, o, 'par', $t('💞 Ni är ihop!'), $t('Ja! Det har jag hoppats att du skulle fråga.'), '💞', 10),
  flytta: (A, id, o) => { if (A.sceneName === 'room' && !A.visitTarget) flyttarIn(); return steget(A, id, o, 'flytta', $t('🏠 Ni flyttar ihop!'), $t('Ja, gärna! Jag packar min väska på en gång.'), '🏠', 8, esc($t`${invanare(id).namn} bor hemma hos dig nu.`)); },
  gifta(A, id, o) {
    const g = A.game, q = invanare(id); if (!F.kanKarlek(g, id, 'gifta').ok) { openPerson(A, id, o); return; }
    F.karleken(g).fria = 1; g.glad?.(8, '', 'folkkarlek', 12); g.save(); st8('folk_karlek', { text: 'fria' }); play('fanfare');
    const rad = $t('Ja! Ja, det vill jag! Vi gifter oss!'); if (o.nara) o.sag?.(rad);
    svar(A, q, $t('💍 Ja!'), rad, '💍', [
      { label: $t('💒 Till Söderkyrkan nu'), cls: 'btn-go', onClick: () => GOR.kyrkan(A, id, o) },
      { label: $t('Lite senare'), onClick: () => openPerson(A, id, { ...o, svar: rad }) },
    ], esc($t('Era vänner i stan kommer på bröllopet.')));
  },
  kyrkan(A, id, o) { if (folkVigselBorja(A)) o.slapp?.(); },
  barn(A, id, o) { o.slapp?.(); closeModal(); openFamilj(A); },
  slut(A, id, o) {
    const g = A.game, q = invanare(id), k = F.karleken(g); if (k?.id !== id) return;
    const dlg = openModal($t('💔 Göra slut?'), `<p style="font-size:var(--f2);margin-top:0">${$t`Vill du verkligen göra slut med <b>${esc(q.namn)}</b>? Ni är kvar som vänner.`}${k.bor ? ' ' + esc($t`${q.namn} flyttar ut.`) : ''}${k.bor && g.barn ? ' ' + esc($t`${g.barn.namn} bor kvar hos dig.`) : ''}</p>`, [
      { label: $t('Nej, ångra'), cls: 'btn-go', onClick: () => openPerson(A, id, o) },
      { label: $t('💔 Ja, gör slut'), cls: 'btn-red', onClick: () => {
        F.slutaTraffas(g); g.save(); st8('folk_karlek', { text: 'slut' }); play('miss');
        toast($t`💔 Du och ${q.namn} är vänner nu.`);
        openPerson(A, id, { ...o, svar: $t('Jag förstår. Jag är glad att vi är vänner.') });
      } },
    ]);
    dlg.classList.add('dlg-folk');
  },
};
