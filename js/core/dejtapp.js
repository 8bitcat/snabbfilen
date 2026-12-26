// 💕 DEJTER i mobilen (Carl 2026-12-21: «Bygg ut så man kan fråga en vän att gå på date. Då bestämmer man vart och en
// tid. Sen får man en notis när dejten närmar sig på telefonen och inne i spelet. Man får en plats och en pil dit så man
// kan ses … Om man dejtat kan man bli ett par … Spelet ska komma ihåg dejterna … hur länge man varit ihop och skicka
// notiser på anniversary»). Hela upplägget: docs/RELATIONER.md. Datamodellen: js/core/relation.js, meddelandena mellan
// de två: js/net/relnat.js.
//   • 💕 Bjud på dejt: välj vän (💛 Vänner), ställe (DEJTPLATSER – hus i staden), dag (i dag/i morgon/i övermorgon) och
//     tid (snabbknappar, «om 30 min» eller ◀ ▶ en kvart i taget). Vännen svarar Ja eller Nej tack.
//   • Kommande dejter: plats, tid, 🧭 Visa vägen (samma gula pil som kartan, A.guideTo) och Avboka.
//   • Påminnelser: en ruta i spelet 15 min före och när det är dags (en gång per dejt), och i appen en notis i telefonen
//     (notiser.js setExtraNotiser 'dejt', id 170–187: 170+2i / 171+2i per dejt, 186–187 årsdagarna).
//   • Träffen: står båda vid ställets dörr i staden inom fönstret (relation.js pagaendeDejt) blir dejten 'traffades' –
//     hjärtan stiger över båda (city.js ritar A.ritaHjartan), en lapp och lite glädje.
//   • Bli ihop: efter en dejt där ni sågs (kanFragaIhop). Ihop: «💕 Ihop med X i 3 månader», 💒 Gifta oss
//     (js/net/brollop.js brollopStarta) och 💔 Göra slut. Årsdagarna visas i spelet med hjärtan (arsdagAttFira).
//   • Historiken «Våra dejter»: ställe, datum och om ni sågs.
// Siffran på appen = obesvarade inbjudningar + dejter i dag (dejtBadge).
import { $t, LANG } from './i18n.js';
import { openModal, closeModal, modalOpen, toast, esc } from './ui.js';
import { play } from './sound.js';
import { KARTOR } from './pixikon.js';
import { avatarPortrait } from './avatar.js';
import { setExtraNotiser, planera } from './notiser.js';
import { vanLista } from '../net/vanner.js';
import { playersList, worldFolksHere, sendEmote } from '../net/world.js';
import { bakgrundsnotis } from '../net/kbk.js';
import { buildingById, doorCenter } from '../city/map.js';
import { relInit, relSkicka, relOnAndrad, relKrokar, relFragaIhop, harFragatIhop, relLyssnaPaTryck } from '../net/relnat.js';
import { DEJTPLATSER, platsAv, kommandeDejter, pagaendeDejt, stadaDejter, laggTillDejt, dejtId, kanFragaIhop, blivIhop,
  slutaIhop, hurLange, arsdagar, arsdagAttFira, PAMINN_FORE } from './relation.js';
import { folkIhop, karleken, slutaTraffas } from './folk.js';   // 👥 är man ihop med en invånare i staden går det inte att bli ihop med en spelare
import { invanare } from '../data/invanare.js';
import { openPerson } from './folkapp.js';

let A = null;
const NARA = 70;   // så nära dörren båda ska stå (världens bildpunkter)

// 💕 appens ikon: två hjärtan, ett rött och ett rosa (pixikon.js-stil)
KARTOR.dejter = [
  '................',
  '.kkkk..kkkk.....',
  'krrrrkkrrrrk....',
  'krWWrrrrrrRk....',
  'krWrrrrrrrRk....',
  'krrrrrrrrrRk....',
  '.krrrrrrrRk.....',
  '..krrrrrRk......',
  '...krrrRk.kk.kk.',
  '....krRk.kppkppk',
  '.....kk..kpWpppk',
  '.........kpppPPk',
  '..........kpPPk.',
  '...........kPk..',
  '............k...',
  '................',
];

// ---------- tider i ord ----------
const kl = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const datum = (ms, ar = false) => { try { return new Date(ms).toLocaleDateString(LANG, { day: 'numeric', month: 'short', ...(ar ? { year: 'numeric' } : {}) }); } catch { return new Date(ms).toISOString().slice(0, 10); } };
const midnatt = (ms = Date.now()) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
function dagText(ms) {
  const n = Math.round((midnatt(ms) - midnatt()) / 864e5);
  return n === 0 ? $t('i dag') : n === 1 ? $t('i morgon') : n === 2 ? $t('i övermorgon') : n === -1 ? $t('i går') : datum(ms);
}
const tidText = (ms) => $t`${dagText(ms)} kl. ${kl(ms)}`;
const platsText = (id) => { const p = platsAv(id); return p ? `${p.icon} ${p.namn()}` : '?'; };
const ihopText = (r) => {
  const nyss = Date.now() - (r.status === 'gift' ? r.giftSedan : r.sedan) < 864e5;
  if (r.status === 'gift') return nyss ? $t`💍 Gift med ${r.namn} sedan i dag` : $t`💍 Gift med ${r.namn} i ${hurLange(r.giftSedan)}`;
  return nyss ? $t`💕 Ihop med ${r.namn} sedan i dag` : $t`💕 Ihop med ${r.namn} i ${hurLange(r.sedan)}`;
};

// ---------- siffran på appen ----------
export function dejtInbjudningar(A0) { return (kommandeDejter(A0?.game) || []).filter((d) => d.status === 'inbjuden').length; }
export function dejtBadge(A0) {
  const g = A0?.game; if (!g) return 0;
  const idag = midnatt(), imorgon = idag + 864e5;
  return kommandeDejter(g).filter((d) => d.status === 'inbjuden' || (d.status === 'bokad' && d.tid >= idag && d.tid < imorgon)).length;
}

// ---------- stilen (en gång) ----------
function stil() {
  if (typeof document === 'undefined' || document.getElementById('dejt-stil')) return;
  const s = document.createElement('style'); s.id = 'dejt-stil';
  s.textContent = `.dejt-kort{display:flex;gap:10px;align-items:center;background:#ffe6ee;border:2px solid #c0405e;padding:6px 8px;margin:0 0 8px}
.dejt-kort .nm{font-size:var(--f2);line-height:1.15}.dejt-kort small{color:var(--muted);font-size:var(--f2)}
.btn.dejt-chip{font-size:var(--f2);padding:4px 8px}
.dejt-rubrik{font:var(--f2) var(--head);margin:10px 0 4px}.dejt-tom{font-size:var(--f2);color:var(--muted);margin:2px 0}
.dejt-rad{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;background:#fff;border:2px solid var(--ink);padding:4px 8px;margin:0 0 5px;font-size:var(--f2)}
.dejt-rad.ny{background:#fff3d6}.dejt-rad .kn{display:flex;gap:5px;flex-wrap:wrap}.dejt-rad small{color:var(--muted)}
.dejt-sum{font-size:var(--f2);background:#ffe6ee;border:2px dashed #c0405e;padding:5px 8px;margin-top:8px}
.dejt-tid{display:inline-flex;gap:4px;align-items:center;margin-left:4px}.dejt-tid b{min-width:52px;text-align:center;font-size:var(--f2)}
.dejt-hjarta{font-size:64px;text-align:center;line-height:1;animation:dejtPuls .7s ease-in-out infinite alternate}
@keyframes dejtPuls{from{transform:scale(.85)}to{transform:scale(1.12)}}`;
  document.head.append(s);
}

// ---------- 💕 appen ----------
const ar = (v) => vanLista(A?.avatar).find((x) => x.vid === v) || null;
export function openDejtApp(A0) {
  A = A0; relInit(A); stil();
  const g = A.game; if (!g) return;
  if (stadaDejter(g)) g.save();
  const r = g.relation, vanner = vanLista(A.avatar);
  const kommande = kommandeDejter(g), inbj = kommande.filter((d) => d.status === 'inbjuden'), mina = kommande.filter((d) => d.status !== 'inbjuden');
  const gjorda = (g.dejter || []).filter((d) => !kommande.includes(d)).sort((a, b) => b.tid - a.tid).slice(0, 10);
  // vänner man har träffats med på en dejt och kan fråga om att bli ihop (en gång per vän, och bara om de är kvar som vänner)
  const ihopVid = [...new Set((g.dejter || []).filter((d) => d.status === 'traffades').map((d) => d.vid))].filter((v) => ar(v) && kanFragaIhop(g, v));
  const kort = r ? `<div class="dejt-kort"><span data-dface></span><span class="nm"><b>${esc(ihopText(r))}</b><br><small>${r.status === 'gift' ? esc($t`Gifte er ${datum(r.giftSedan, true)}`) : esc($t`Ihop sedan ${datum(r.sedan, true)}`)}</small></span></div>` : '';
  const radInbj = (d, i) => `<div class="dejt-rad ny"><span>${$t`<b>${esc(d.namn)}</b> vill gå på dejt med dig!`}<br><small>${esc(platsText(d.plats))} · ${esc(tidText(d.tid))}</small></span>
    <span class="kn"><button class="btn btn-small btn-go" data-dja="${i}">${$t('💕 Ja, gärna!')}</button><button class="btn btn-small" data-dnej="${i}">${$t('Nej tack')}</button></span></div>`;
  const radMin = (d, i) => `<div class="dejt-rad"><span>${$t`${esc(platsText(d.plats))} med <b>${esc(d.namn)}</b>`}<br><small>${esc(tidText(d.tid))}${d.status === 'fragad' ? ' · ' + esc($t('väntar på svar …')) : pagaendeDejt(g) === d ? ' · ' + esc($t('nu!')) : ''}</small></span>
    <span class="kn">${d.status === 'bokad' ? `<button class="btn btn-small btn-gold" data-dvag="${i}">${$t('🧭 Visa vägen')}</button>` : ''}<button class="btn btn-small" data-davboka="${i}">${$t('Avboka')}</button></span></div>`;
  const STATUS = { traffades: () => $t('✅ Ni sågs'), missad: () => $t('😢 Ni missade varandra'), nej: () => $t('Nej tack'), avbokad: () => $t('Avbokad') };
  const radGjord = (d) => `<div class="dejt-rad"><span>${$t`${esc(platsText(d.plats))} med <b>${esc(d.namn)}</b>`}<br><small>${esc(datum(d.tid))} · ${esc(STATUS[d.status]?.() || '')}</small></span></div>`;
  const ihopRad = (v, i) => harFragatIhop(v)
    ? `<div class="dejt-rad"><span>${$t`💕 Du har frågat <b>${esc(ar(v).namn)}</b> om ni ska bli ihop – väntar på svar.`}</span></div>`
    : `<div class="dejt-rad ny"><span>${$t`Du och <b>${esc(ar(v).namn)}</b> har varit på dejt!`}</span><span class="kn"><button class="btn btn-small btn-go" data-dihop="${i}">${$t('💕 Fråga om ni ska bli ihop')}</button></span></div>`;
  const fk = !r && karleken(g), fq = fk && invanare(fk.id);   // 👥 kärleken med en invånare: personkortet har resten
  const folkRad = fq ? `<div class="dejt-kort"><span class="nm"><b>${esc(fk.status === 'gift' ? $t`💍 Gift med ${fq.namn}` : fk.status === 'par' ? $t`💕 Ihop med ${fq.namn}` : $t`💗 Kär i ${fq.namn}`)}</b></span><button class="btn btn-small btn-go" data-dfolk>${$t('Visa')}</button></div>` : '';
  const body = !vanner.length && !(g.dejter || []).length && !r && !fq
    ? `<p style="font-size:var(--f2);margin-top:0">${$t('Du behöver en vän först! Träffar du någon i Pixelstaden: öppna 👥 Kompisar och tryck 💛 Bli vänner. Sedan kan du bjuda hen på dejt härifrån.')}</p>`
    : `${kort}${folkRad}
      ${inbj.length ? `<div class="dejt-rubrik">${$t('💌 Inbjudningar')}</div>${inbj.map(radInbj).join('')}` : ''}
      ${ihopVid.length && !r ? ihopVid.map(ihopRad).join('') : ''}
      <div class="dejt-rubrik">${$t('📅 Kommande dejter')}</div>${mina.length ? mina.map(radMin).join('') : `<p class="dejt-tom">${$t('Inga dejter inbokade. Tryck 💕 Bjud på dejt!')}</p>`}
      ${gjorda.length ? `<div class="dejt-rubrik">${$t('💞 Våra dejter')}</div>${gjorda.map(radGjord).join('')}` : ''}`;
  const knappar = [];
  if (vanner.length) knappar.push({ label: $t('💕 Bjud på dejt'), cls: 'btn-go', onClick: () => openBjud(A) });
  if (r?.status === 'par') knappar.push({ label: $t('💒 Gifta oss'), cls: 'btn-gold', onClick: () => gifta() });
  if (r) knappar.push({ label: $t('💔 Göra slut'), onClick: () => gorSlut() });
  knappar.push({ label: $t('Stäng'), onClick: closeModal });
  play('click');
  const dlg = openModal($t('💕 Dejter'), body, knappar);
  const fv = dlg.querySelector('[data-dfolk]'); if (fv) fv.onclick = () => { play('click'); openPerson(A, fk.id); };
  const f = dlg.querySelector('[data-dface]');
  if (f && r) { const p = playersList().find((x) => x.vi === r.vid); f.replaceWith(avatarPortrait({ name: r.namn, look: p?.av?.look || ar(r.vid)?.look || r.look || {}, color: p?.av?.color }, 40)); }
  dlg.querySelectorAll('[data-dja]').forEach((b) => (b.onclick = () => { svara(inbj[+b.dataset.dja], true); openDejtApp(A); }));
  dlg.querySelectorAll('[data-dnej]').forEach((b) => (b.onclick = () => { svara(inbj[+b.dataset.dnej], false); openDejtApp(A); }));
  dlg.querySelectorAll('[data-dvag]').forEach((b) => (b.onclick = () => { closeModal(); visaVagen(mina[+b.dataset.dvag]); }));
  dlg.querySelectorAll('[data-davboka]').forEach((b) => (b.onclick = () => avboka(mina[+b.dataset.davboka])));
  dlg.querySelectorAll('[data-dihop]').forEach((b) => (b.onclick = async () => {
    const v = ar(ihopVid[+b.dataset.dihop]);
    if (!folkFri(v, () => { openDejtApp(A); document.querySelector(`#modal [data-dihop="${b.dataset.dihop}"]`)?.click(); })) return;
    b.disabled = true;
    const svar = await relFragaIhop(v.vid);
    if (!svar?.ok) { toast(felText(svar, v.namn), 'bad'); b.disabled = false; return; }
    play('ok'); toast($t`💕 Du har frågat ${v.namn} om ni ska bli ihop. Väntar på svar …`, 'good'); openDejtApp(A);
  }));
}
// kärleken med en invånare: är man ihop går det inte, är man bara kär får man välja först. true = fritt fram
function folkFri(v, sen) {
  const g = A.game, p = folkIhop(g), k = karleken(g);
  if (!k) return true;
  const namn = invanare(k.id)?.namn || '', tillbaka = () => openDejtApp(A);
  if (p) openModal($t('💕 Du är redan ihop'), `<div class="dejt-hjarta">💕</div><p style="font-size:var(--f2);text-align:center">${$t`Du är ihop med <b>${esc(namn)}</b>. Du och ${esc(v.namn)} kan vara vänner.`}</p>`, [{ label: $t('OK'), cls: 'btn-go', onClick: tillbaka }]);
  else openModal($t('💗 Vem vill du vara med?'), `<div class="dejt-hjarta">💗</div><p style="font-size:var(--f2);text-align:center">${$t`Du är kär i <b>${esc(namn)}</b>. Vill du sluta träffa ${esc(namn)} och fråga ${esc(v.namn)} i stället? Du och ${esc(namn)} är kvar som vänner.`}</p>`, [
    { label: $t`💕 Fråga ${esc(v.namn)}`, cls: 'btn-go', onClick: () => { slutaTraffas(g); g.save(); sen(); } },
    { label: $t('Nej, ångra'), onClick: tillbaka },
  ]);
  return false;
}
const felText = (r, namn) => (r === null ? $t('💕 Det kom inte iväg – prova igen när du har internet.') : r?.fel?.includes('inte vänner') ? $t`💕 ${namn} måste ha dig som vän också – fråga hen igen i 👥 Kompisar.` : r?.fel?.includes('många') ? $t('💕 Du har skickat så många i dag – prova i morgon!') : $t('💕 Det gick inte just nu – prova igen om en stund.'));

function visaVagen(d) {
  const p = d && platsAv(d.plats);
  if (!p) return;
  play('click');
  A.guideTo?.(p.hus);   // (står man inte i staden säger guideTo att pilen kommer när man går ut)
}
function svara(d, ja) {
  if (!d || d.status !== 'inbjuden') return;
  d.status = ja ? 'bokad' : 'nej';
  A.game.save(); planeraOm();
  relSkicka(d.vid, { t: 'dejtsvar', id: d.id, svar: ja ? 'ja' : 'nej' });
  if (ja) { play('ok'); toast($t`💕 Ni ses ${tidText(d.tid)} vid ${platsText(d.plats)}! Du får en påminnelse innan.`, 'good'); }
}
function avboka(d) {
  if (!d) return;
  openModal($t('Avboka dejten?'), `<p style="font-size:var(--f2);margin-top:0">${$t`Vill du avboka dejten med <b>${esc(d.namn)}</b> ${esc(tidText(d.tid))}? Hen får veta det.`}</p>`, [
    { label: $t('Ja, avboka'), cls: 'btn-red', onClick: () => { d.status = 'avbokad'; A.game.save(); planeraOm(); relSkicka(d.vid, { t: 'avboka', id: d.id }); toast($t`Dejten med ${d.namn} är avbokad.`); openDejtApp(A); } },
    { label: $t('Nej'), onClick: () => openDejtApp(A) },
  ]);
}
async function gifta() {
  closeModal();
  let m = null;
  try { m = await import('../net/brollop.js'); } catch { m = null; }
  if (typeof m?.brollopStarta === 'function') { m.brollopStarta(A); return; }
  toast($t('💒 Bröllopen i Söderkyrkan kommer snart!'), 'good');
}
function gorSlut() {
  const r = A.game.relation; if (!r) return;
  openModal($t('💔 Göra slut?'), `<p style="font-size:var(--f2);margin-top:0">${$t`Vill du verkligen göra slut med <b>${esc(r.namn)}</b>? Ni är kvar som vänner, men inte ihop längre. Hen får veta det.`}</p>`, [
    { label: $t('💔 Ja, gör slut'), cls: 'btn-red', onClick: () => { const gammal = slutaIhop(A.game); A.game.save(); planeraOm(); if (gammal) relSkicka(gammal.vid, { t: 'slut' }); play('miss'); toast($t`💔 Du och ${gammal?.namn || ''} är inte ihop längre.`); openDejtApp(A); } },
    { label: $t('Nej, ångra'), cls: 'btn-go', onClick: () => openDejtApp(A) },
  ]);
}

// ---------- 💕 Bjud på dejt ----------
const SNABB_TID = [15 * 60, 17 * 60, 19 * 60, 20 * 60];
const vald = (val) => (val.om30 ? Math.ceil((Date.now() + 30 * 60e3) / 60e3) * 60e3 : (() => { const d = new Date(); d.setDate(d.getDate() + val.dag); d.setHours(Math.floor(val.min / 60), val.min % 60, 0, 0); return d.getTime(); })());
export function openBjud(A0, val = {}) {
  A = A0; relInit(A); stil();
  const g = A.game, r = g?.relation;
  const vanner = [...vanLista(A.avatar)].sort((a, b) => (b.vid === r?.vid) - (a.vid === r?.vid) || (b.sett || 0) - (a.sett || 0));
  if (!vanner.length) { openDejtApp(A); return; }
  val = { vid: vanner.length === 1 ? vanner[0].vid : null, plats: null, dag: 0, min: 19 * 60, om30: false, ...val };
  const tid = vald(val), forSent = tid < Date.now() + 60e3, v = vanner.find((x) => x.vid === val.vid);
  const chip = (attr, v2, label, on, dis = false) => `<button type="button" class="btn btn-small dejt-chip${on ? ' btn-gold' : ''}" data-${attr}="${v2}"${dis ? ' disabled' : ''}>${label}</button>`;
  const dagar = [$t('I dag'), $t('I morgon'), $t('I övermorgon')];
  const tidLabel = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const body = `
    <div class="bl-lbl">${$t('1. Vem vill du bjuda?')}</div>
    <div class="bl-opts">${vanner.map((x, i) => chip('bvan', i, `${x.vid === r?.vid ? (r.status === 'gift' ? '💍 ' : '💕 ') : ''}${esc(x.namn)}`, x.vid === val.vid)).join('')}</div>
    <div class="bl-lbl">${$t('2. Var ska ni ses?')}</div>
    <div class="bl-opts">${DEJTPLATSER.map((p) => chip('bplats', p.id, `${p.icon} ${esc(p.namn())}`, p.id === val.plats)).join('')}</div>
    <div class="bl-lbl">${$t('3. Vilken dag?')}</div>
    <div class="bl-opts">${dagar.map((d, i) => chip('bdag', i, esc(d), !val.om30 && val.dag === i)).join('')}</div>
    <div class="bl-lbl">${$t('4. Vilken tid?')}</div>
    <div class="bl-opts">${SNABB_TID.map((m) => chip('btid', m, tidLabel(m), !val.om30 && val.min === m, val.dag === 0 && vald({ ...val, om30: false, min: m }) < Date.now() + 60e3)).join('')}${chip('bom30', 1, esc($t('⏱️ Om 30 min')), val.om30)}
      <span class="dejt-tid">${chip('bminus', 1, '◀', false, val.om30)}<b>${val.om30 ? kl(tid) : tidLabel(val.min)}</b>${chip('bplus', 1, '▶', false, val.om30)}</span></div>
    <div class="dejt-sum">${v && val.plats ? (forSent ? esc($t('Den tiden har redan varit – välj en senare tid.')) : $t`💕 ${esc(platsText(val.plats))} med <b>${esc(v.namn)}</b> ${esc(tidText(tid))}`) : esc($t('Välj vän och ställe.'))}</div>`;
  const dlg = openModal($t('💕 Bjud på dejt'), body, [
    { label: $t('💕 Skicka inbjudan'), cls: 'btn-go', disabled: !v || !val.plats || forSent, onClick: () => skicka(v, val.plats, tid) },
    { label: $t('Tillbaka'), onClick: () => openDejtApp(A) },
  ]);
  const om = (ny) => { play('click'); openBjud(A, { ...val, ...ny }); };
  dlg.querySelectorAll('[data-bvan]').forEach((b) => (b.onclick = () => om({ vid: vanner[+b.dataset.bvan].vid })));
  dlg.querySelectorAll('[data-bplats]').forEach((b) => (b.onclick = () => om({ plats: b.dataset.bplats })));
  dlg.querySelectorAll('[data-bdag]').forEach((b) => (b.onclick = () => om({ dag: +b.dataset.bdag, om30: false })));
  dlg.querySelectorAll('[data-btid]').forEach((b) => (b.onclick = () => om({ min: +b.dataset.btid, om30: false })));
  dlg.querySelector('[data-bom30]')?.addEventListener('click', () => om({ om30: !val.om30, dag: 0 }));
  dlg.querySelector('[data-bminus]')?.addEventListener('click', () => om({ min: (val.min + 24 * 60 - 15) % (24 * 60) }));
  dlg.querySelector('[data-bplus]')?.addEventListener('click', () => om({ min: (val.min + 15) % (24 * 60) }));
}
async function skicka(v, plats, tid) {
  const g = A.game;
  if (kommandeDejter(g).filter((d) => d.status !== 'inbjuden').length >= 6) { toast($t('💕 Du har redan sex dejter inbokade – vänta tills några har varit.'), 'bad'); return; }
  const id = dejtId();
  laggTillDejt(g, { id, vid: v.vid, namn: v.namn, plats, tid, status: 'fragad', skapad: Date.now(), av: 'jag' });
  g.save();
  closeModal();
  const r = await relSkicka(v.vid, { t: 'dejt', id, plats, tid });
  if (!r?.ok) {
    g.dejter = (g.dejter || []).filter((d) => d.id !== id); g.save();
    toast(felText(r, v.namn), 'bad');
    return;
  }
  planeraOm();
  play('ok');
  toast($t`💌 Inbjudan är skickad till ${v.namn}! Du får veta när hen svarar.`, 'good');
}

// ---------- när något kommer från vännen (js/net/relnat.js) ----------
const ko = [];   // rutor som väntar på att ingen annan ruta är öppen
const kanVisa = () => !!A?.game && !A.attract && !modalOpen() && !/^jobb/.test(A.sceneName || '');
function visaNarDetGar(f) { if (kanVisa()) f(); else ko.push(f); }
const lapp = (text, kind = 'good') => { toast(text, kind); bakgrundsnotis(text, 'dejt'); };
relKrokar.inbjudan = (d) => {
  play('knock');
  lapp($t`💕 ${d.namn} vill gå på dejt med dig! Svara i 💕 Dejter i mobilen.`);
  visaNarDetGar(() => {
    if (d.status !== 'inbjuden') return;
    openModal($t('💕 Dejt?'), `<div class="dejt-hjarta">💌</div><p style="font-size:var(--f2)">${$t`<b>${esc(d.namn)}</b> vill gå på dejt med dig!`}</p><p style="font-size:var(--f2)"><b>${esc(platsText(d.plats))}</b> · ${esc(tidText(d.tid))}</p>`, [
      { label: $t('💕 Ja, gärna!'), cls: 'btn-go', onClick: () => { closeModal(); svara(d, true); } },
      { label: $t('Nej tack'), onClick: () => { closeModal(); svara(d, false); } },
      { label: $t('Senare'), onClick: closeModal },
    ]);
  });
};
relKrokar.svar = (d, ja) => {
  planeraOm();
  if (ja) { play('ok'); lapp($t`💕 ${d.namn} sa ja! Ni ses ${tidText(d.tid)} vid ${platsText(d.plats)}.`); }
  else lapp($t`${d.namn} kan inte gå på dejten den gången.`, '');
};
relKrokar.avbokad = (d) => { planeraOm(); lapp($t`${d.namn} har avbokat dejten ${tidText(d.tid)}.`, ''); };
relKrokar.traff = (d) => traffades(d);
relKrokar.ihopFraga = (v) => {
  play('knock');
  lapp($t`💕 ${v.namn} vill bli ihop med dig!`);
  visaNarDetGar(() => {
    if (A.game.relation) return;
    const fp = folkIhop(A.game), kar = !fp && invanare(karleken(A.game)?.id);
    if (fp) {   // 👥 ihop med en invånare: ett vänligt nej (samma svar som knappen Nej tack)
      openModal($t('💕 Bli ihop?'), `<div class="dejt-hjarta">💕</div><p style="font-size:var(--f2);text-align:center">${$t`<b>${esc(v.namn)}</b> vill bli ihop med dig, men du är ihop med <b>${esc(fp.namn)}</b>.`}</p>`, [
        { label: $t('Svara snällt nej'), cls: 'btn-go', onClick: () => { closeModal(); relSkicka(v.vid, { t: 'ihopsvar', svar: 'nej' }); } }], { closable: false });
      return;
    }
    openModal($t('💕 Bli ihop?'), `<div class="dejt-hjarta">💕</div><p style="font-size:var(--f2);text-align:center">${$t`<b>${esc(v.namn)}</b> frågar: vill du bli ihop med mig?`}</p>${kar ? `<p style="font-size:var(--f2);text-align:center">${$t`Säger du ja slutar du träffa ${esc(kar.namn)}, men ni är kvar som vänner.`}</p>` : ''}`, [
      { label: $t('💕 Ja!'), cls: 'btn-go', onClick: () => {
        closeModal();
        if (A.game.relation) return;
        if (kar) slutaTraffas(A.game);
        const r = blivIhop(A.game, v); A.game.save(); planeraOm();
        relSkicka(v.vid, { t: 'ihopsvar', svar: 'ja', sedan: r.sedan });
        fanfar(v.namn);
      } },
      { label: $t('Nej tack'), onClick: () => { closeModal(); relSkicka(v.vid, { t: 'ihopsvar', svar: 'nej' }); } },
    ], { closable: false });
  });
};
relKrokar.ihopJa = (v) => {
  planeraOm();
  // jag frågade från 💕 Dejter och har appen öppen: svaret tar dess plats direkt (annars dyker rutan upp långt senare)
  if (A?.game && modalOpen() && document.querySelector('#modal .dlg')?.dataset.title === $t('💕 Dejter')) closeModal();
  if (!kanVisa()) lapp($t`💕 ${v.namn} sa ja – ni är ihop nu!`);
  visaNarDetGar(() => fanfar(v.namn));
};
relKrokar.ihopForSent = (v) => lapp($t`💕 ${v.namn} sa ja, men du är redan ihop med ${folkIhop(A.game)?.namn || ''}.`, '');
relKrokar.ihopNej = (v) => lapp($t`${v.namn} vill vara vänner just nu.`, '');
relKrokar.slut = (namn) => { planeraOm(); play('miss'); lapp($t`💔 ${namn} har gjort slut.`, 'bad'); };
relKrokar.oppna = () => { if (A && kanVisa()) openDejtApp(A); };
relOnAndrad(() => { if (document.querySelector('#modal .dlg')?.dataset.title === $t('💕 Dejter')) openDejtApp(A); });

function fanfar(namn) {
  play('fanfare');
  A.game.glad?.(10, '', 'ihop', 10);
  hjartanPa(A.game.relation?.vid);
  openModal($t('💕 Ni är ihop!'), `<div class="dejt-hjarta">❤️</div><p style="font-size:var(--f2);text-align:center">${$t`Du och <b>${esc(namn)}</b> är ihop nu! Det syns vid era namn i hela Pixelstaden.`}</p>`, [{ label: $t('💕 Härligt!'), cls: 'btn-go', onClick: closeModal }]);
}

// ---------- träffen vid dörren ----------
let hjartan = null;   // { t0, vid } – hjärtan som stiger över mig och vännen (city.js anropar A.ritaHjartan)
function hjartanPa(vid) { hjartan = { t0: performance.now(), vid }; }
function traffades(d) {
  hjartanPa(d.vid);
  play('fanfare');
  try { sendEmote(A, '😍'); } catch { /* ok */ }
  const glad = A.game.glad?.(8, '', 'dejt', 8) || 0;
  lapp(`${$t`💕 Du och ${d.namn} träffades på dejten vid ${platsText(d.plats)}!`}${glad ? ` +${glad} 😊` : ''}`);
  planeraOm();
  if (kanFragaIhop(A.game, d.vid)) setTimeout(() => toast($t`💕 Vill du bli ihop med ${d.namn}? Fråga i 💕 Dejter i mobilen.`, 'good'), 3500);
}
const HJ = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrRk', '.krrRk.', '..kRk..', '...k...'];
const HJ_F = { k: '#17151a', r: '#e0405a', R: '#a02040', w: '#ffd0da' };
function ritaHjarta(ctx, x, y, a) {
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  HJ.forEach((rad, j) => { for (let i = 0; i < 7; i++) { const f = HJ_F[rad[i]]; if (f) { ctx.fillStyle = f; ctx.fillRect(x + i, y + j, 1, 1); } } });
  ctx.globalAlpha = 1;
}
function ritaHjartan(ctx) {
  if (!hjartan) return;
  const s = (performance.now() - hjartan.t0) / 1000;
  if (s > 6) { hjartan = null; return; }
  const pos = [];
  if (A.cityPos) pos.push(A.cityPos);
  const p = hjartan.vid && playersList().find((q) => q.vi === hjartan.vid);
  const f = p && worldFolksHere(A).find((q) => q.id === p.id);
  if (f) pos.push([f.x, f.y]);
  for (const [x, y] of pos) for (let i = 0; i < 7; i++) {
    const u = (s * 0.55 + i / 7) % 1, x0 = x + (i - 3) * 4 + Math.sin(i * 2.3 + s * 3) * 4;
    ritaHjarta(ctx, Math.round(x0 - 3), Math.round(y - 44 - u * 46), (1 - u) * Math.min(1, (6 - s) * 1.5));
  }
}

// ---------- varje sekund: träffen, påminnelserna, rutor som väntar, årsdagen ----------
const PAMINT = 'snabbfilen_dejt_pamint';   // { [dejt-id]: 'f' (15 min före visad) | 'n' (dags visad) }
const pamintGet = () => { try { const v = JSON.parse(localStorage.getItem(PAMINT) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const pamintSet = (id, v) => { const p = pamintGet(); p[id] = v; const k = Object.keys(p); for (const x of k.slice(0, Math.max(0, k.length - 60))) delete p[x]; try { localStorage.setItem(PAMINT, JSON.stringify(p)); } catch { /* ok */ } };
let sistStad = 0, sistArsdag = 0, framme = '';
function paminn(d, nu) {
  const p = pamintGet()[d.id] || '', mins = Math.max(1, Math.round((d.tid - nu) / 60e3));
  const dags = nu >= d.tid;
  if (dags ? p === 'n' : p) return;
  if (!dags && nu < d.tid - PAMINN_FORE) return;
  if (dags && nu > d.tid + 45 * 60e3) { pamintSet(d.id, 'n'); return; }   // (långt efteråt: ingen ruta)
  const text = dags ? $t`💕 Dags för dejt med ${d.namn} vid ${platsText(d.plats)}!` : $t`💕 Om ${mins} minuter: dejt med ${d.namn} vid ${platsText(d.plats)}!`;
  if (document.hidden) bakgrundsnotis(text, 'dejt');
  if (!kanVisa()) { if (/^jobb/.test(A.sceneName || '') && !modalOpen()) { pamintSet(d.id, dags ? 'n' : 'f'); toast(text, 'good'); } return; }
  pamintSet(d.id, dags ? 'n' : 'f');
  play('knock');
  openModal($t('💕 Dejt!'), `<div class="dejt-hjarta">⏰</div><p style="font-size:var(--f2);text-align:center">${esc(text)}</p><p style="font-size:var(--f2);text-align:center">${esc($t('Gå till dörren – när ni båda står där räknas dejten.'))}</p>`, [
    { label: $t('🧭 Visa vägen'), cls: 'btn-go', onClick: () => { closeModal(); visaVagen(d); } },
    { label: $t('OK'), onClick: closeModal },
  ]);
}
function tick() {
  const g = A?.game;
  if (!g || A.attract || !A.avatar) return;
  const nu = Date.now();
  if (nu - sistStad > 30000) { sistStad = nu; if (stadaDejter(g, nu)) { g.save(); planeraOm(); } }
  // träffen: båda vid dörren i staden
  const d = pagaendeDejt(g, nu);
  if (d && A.sceneName === 'city' && A.cityPos) {
    const b = buildingById(platsAv(d.plats)?.hus);
    if (b) {
      const dc = doorCenter(b), jag = Math.hypot(A.cityPos[0] - dc.x, A.cityPos[1] - dc.y) < NARA;
      const p = playersList().find((q) => q.vi === d.vid && q.scene === 'city');
      if (jag && p && Math.hypot(p.x - dc.x, p.y - dc.y) < NARA) {
        d.status = 'traffades'; d.traff = nu; g.save();
        relSkicka(d.vid, { t: 'traff', id: d.id });
        traffades(d);
      } else if (jag && framme !== d.id) { framme = d.id; toast($t`💕 Du är framme! Väntar på ${d.namn} …`, 'good'); }
    }
  }
  for (const x of kommandeDejter(g, nu)) if (x.status === 'bokad') paminn(x, nu);
  if (ko.length && kanVisa()) ko.shift()();
  // årsdagen (en gång i minuten, när man är hemma eller i staden och ingen ruta är öppen)
  if (g.relation && nu - sistArsdag > 60000 && kanVisa() && /^(room|city)$/.test(A.sceneName || '')) {
    sistArsdag = nu;
    const a = arsdagAttFira(g, nu);
    if (a) {
      g.save(); planeraOm();
      play('fanfare'); hjartanPa(g.relation.vid);
      openModal($t('💕 Grattis!'), `<div class="dejt-hjarta">💞</div><p style="font-size:var(--f2);text-align:center"><b>${esc(a.text)}</b></p><p style="font-size:var(--f2);text-align:center">${esc(ihopText(g.relation))}</p>`, [{ label: $t('💕 Härligt!'), cls: 'btn-go', onClick: closeModal }]);
    }
  }
}

// ---------- notiserna i telefonen (appen) ----------
function notiser(nu) {
  const g = A?.game; if (!g) return [];
  const ut = [], t0 = +nu;
  kommandeDejter(g, t0).filter((d) => d.status === 'bokad').slice(0, 8).forEach((d, i) => {
    const f = d.tid - PAMINN_FORE;
    if (f > t0) ut.push({ id: 170 + i * 2, title: 'Pixelcity', body: $t`💕 Om 15 minuter: dejt med ${d.namn} vid ${platsText(d.plats)}!`, schedule: { at: new Date(f) } });
    if (d.tid > t0) ut.push({ id: 171 + i * 2, title: 'Pixelcity', body: $t`💕 Dags för dejt med ${d.namn} vid ${platsText(d.plats)}!`, schedule: { at: new Date(d.tid) } });
  });
  if (g.relation) arsdagar(g.relation).filter((a) => a.tid > t0 && !g.relation.firat[a.nyckel]).slice(0, 2).forEach((a, i) => {
    const at = new Date(a.tid); if (at.getHours() < 9 || at.getHours() >= 21) at.setHours(17, 0, 0, 0);
    if (+at > t0) ut.push({ id: 186 + i, title: 'Pixelcity', body: a.text, schedule: { at } });
  });
  return ut;
}
let planT = 0;
function planeraOm() { clearTimeout(planT); planT = setTimeout(() => planera().catch(() => {}), 600); }

// startas av mobilen (js/core/mobilen.js) när spelet startar
let startad = false;
export function dejtStart(A0) {
  A = A0; relInit(A); stil();
  if (startad) return;
  startad = true;
  A.ritaHjartan = ritaHjartan;
  setExtraNotiser(notiser, 'dejt');
  relLyssnaPaTryck();
  setInterval(tick, 1000);
}
