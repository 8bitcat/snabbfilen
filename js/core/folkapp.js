// 👥 FOLK I STAN – rutorna: personkortet, samtalet, presenten, «stunderna räcker inte» och appen i mobilen.
// Reglerna finns i js/core/folk.js, siffrorna i js/data/folk-balans.js, replikerna i js/data/invanare-prat.js.
//   openPerson(A, id, { nara, sag, vanta, slapp, bjud })  personkortet. nara = man står bredvid personen (i staden
//       eller i en annan scen). sag(text) = personen säger det i sin bubbla. Från steget Kompis kan man ringa från appen.
//   openFolk(A)       appen «Folk i stan»: vilka man känner, dagens tips och 💬 stunderna
//   openBrist(A, id, akt)  rutan när stunderna inte räcker (Carl 2026-12-25: «se till att erbjudandet dyker upp om man inte
//       har nog med poäng»): vad det kostar, sova, Kompisgodis, kursen, något billigare, och «Inte nu». Den kommer bara
//       när spelaren själv har tryckt på något, och priset visas först när App Store har svarat.
// En sak man gör ihop (bänken, fika, middag …) spelas upp i scenen js/scenes/stund.js: A.go('stund', { id, akt, res }).
import { $t } from './i18n.js';
import { openModal, closeModal, toast, esc } from './ui.js';
import { play } from './sound.js';
import { portrait } from './people.js';
import { ikonURL } from './pixikon.js';
import './folk-ikoner.js';
import { fmt } from '../game.js';
import { INVANARE, BERATTELSER, invanare } from '../data/invanare.js';
import { STEG, AKT, PRESENTER, BANK } from '../data/folk-balans.js';
import * as F from './folk.js';
import * as P from '../data/invanare-prat.js';
import { butikFinns, kopaGodis, godisPris } from './kop.js';
import { visaVagen, dagensTips } from './folkplats.js';   // 📍 var folk finns, 🧭 och dagens tips
import { karlekDel, karlekKlick } from './folkkarlek.js';   // 💕 kär, ihop, flytta ihop, gifta sig

const st8 = (n, f) => { try { window.stats8?.h(n, f); } catch { /* 📊 */ } };
export const STEG_NAMN = () => [$t('Främling'), $t('Bekant'), $t('Kompis'), $t('God vän'), $t('Nära vän'), $t('Bästa vän')];
export const STEG_HJARTA = ['🤍', '💙', '💚', '💛', '🧡', '❤️'];
export const AKT_NAMN = () => ({ prata: $t('Prata'), present: $t('Ge en present'), bank: $t('Sitt i parken'), fika: $t('Ta en fika'), middag: $t('Ät middag ute'), bio: $t('Gå på bio'), hemma: $t('Häng hemma'), klubb: $t('Gå på Neonklubben') });
const PRES_NAMN = () => ({ blomma: $t('En bukett blommor'), bulle: $t('En påse bullar'), bok: $t('En bok'), skiva: $t('En skiva'), pussel: $t('Ett pussel'), gosedjur: $t('Ett gosedjur'), verktyg: $t('En pysselask'), boll: $t('En boll') });
const EMOJI = { prata: '💬', present: '🎁', bank: '🌳', fika: '☕', middag: '🍽️', bio: '🎬', hemma: '🏠', klubb: '🪩' };
const ik = (namn, reserv = '') => { const u = ikonURL(namn); return u ? `<img class="folk-ik" src="${u}" alt="">` : reserv; };
const stundText = (n) => (n === 1 ? $t('1 stund') : $t`${n} stunder`);

function stil() {
  if (typeof document === 'undefined' || document.getElementById('folk-stil')) return;
  const s = document.createElement('style'); s.id = 'folk-stil';
  s.textContent = `.folk-ik{width:32px;height:32px;image-rendering:pixelated;display:inline-block;vertical-align:middle}.folk-ik.liten{width:16px;height:16px}
.folk-topp{display:flex;gap:12px;align-items:flex-start;margin-bottom:8px}.folk-topp canvas{image-rendering:pixelated;border:3px solid var(--ink);flex:0 0 auto}
.folk-topp .nm{flex:1 1 auto;min-width:0;font-size:var(--f2);line-height:1.12}.folk-topp .nm b{font-family:var(--head)}.folk-topp small{color:var(--muted);font-size:var(--f2)}
.folk-matare{position:relative;height:16px;border:3px solid var(--ink);background:#f1ebe0;margin:6px 0 2px}.folk-matare i{display:block;height:100%;background:#e8607e;box-shadow:inset 0 3px 0 #ff9ab0,inset 0 -3px 0 #b83a5c;transition:width .6s steps(12)}
.folk-matare u{position:absolute;top:0;bottom:0;width:3px;background:var(--ink)}
.folk-stunder{display:flex;align-items:center;gap:3px;flex-wrap:wrap;font-size:var(--f2);background:#fff3d6;border:2px solid #c8892a;padding:4px 8px;margin:0 0 8px}.folk-stunder b{margin-right:4px}.folk-stunder .btn{margin-left:auto}
.folk-sager{position:relative;background:#fff;border:3px solid var(--ink);padding:6px 10px;margin:0 0 8px;font-size:var(--f2);line-height:1.15}
.folk-gor{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}
.folk-gor .btn{display:flex;align-items:center;gap:8px;text-align:left;font-size:var(--f2);padding:5px 8px;min-height:48px;line-height:1.05}.folk-gor .btn small{color:var(--muted);font-size:var(--f2);display:block}.folk-gor .btn .tx{flex:1 1 auto;min-width:0;white-space:normal}.folk-gor .btn-gold small{color:#5a3a10}.folk-gor .btn-go small{color:#e6ffe6}.folk-gor .btn.las{opacity:.62}
.folk-gor .btn.extra{outline:3px solid #ffd23f;outline-offset:-5px}
.folk-rubrik{font:var(--f2) var(--head);margin:10px 0 4px}.folk-minne{font-size:var(--f2);color:var(--muted);margin:2px 0}
.folk-svar .btn{display:block;width:100%;margin:6px 0;text-align:left;font-size:var(--f2);white-space:normal;line-height:1.1}
.folk-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}.folk-lista .btn{display:flex;gap:8px;align-items:center;text-align:left;font-size:var(--f2);padding:4px 6px;line-height:1.05;white-space:normal}.folk-lista canvas{image-rendering:pixelated;width:40px;height:48px;flex:0 0 auto}.folk-lista small{color:var(--muted);font-size:var(--f2);display:block}
.folk-flikar{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.folk-flikar .btn{font-size:var(--f2)}
.folk-okand{width:40px;height:48px;flex:0 0 auto;background:#b9b3ab;border:2px solid var(--ink);font:36px var(--head);text-align:center;line-height:44px;color:#f4f1ea}
.folk-val{display:grid;gap:6px}.folk-val .rad{display:grid;grid-template-columns:40px 1fr auto;gap:8px;align-items:center;background:#fff;border:2px solid var(--ink);padding:5px 8px;font-size:var(--f2);line-height:1.1}.folk-val .rad small{color:var(--muted);font-size:var(--f2)}
@media (max-height:480px) and (min-width:640px){.dlg.dlg-folk.kort{width:min(840px,96vw);max-width:none}.folk-kol{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:12px}.folk-kol>div:first-child{display:flex;flex-direction:column}.folk-kol>div:first-child>.folk-stunder{order:1}.folk-kol>div:first-child>.folk-sager{order:2}.folk-kol>div:first-child>p{order:3}.folk-kol .folk-gor{grid-template-columns:1fr 1fr}.folk-kol .folk-gor .btn{padding:4px 6px;gap:5px}}
@media (max-width:520px){.folk-gor{grid-template-columns:1fr}.folk-lista{grid-template-columns:1fr}}`;
  document.head.append(s);
}
const ansikte = (q, bredd = 80) => { const c = portrait(q.look, '#f1ebe0'); c.style.width = bredd + 'px'; c.style.height = Math.round(bredd * c.height / c.width) + 'px'; return c; };

// 💬 stunderna som prickar, och godiset om man har några bitar
export function stundRad(g) {
  const st = F.stunder(g), max = Math.max(F.bank(g), st), full = ik('stund', '💬').replace('folk-ik', 'folk-ik liten'), tom = ik('stund_tom', '·').replace('folk-ik', 'folk-ik liten');
  return `<div class="folk-stunder" data-stunder="${st}"><b>${$t`Stunder: ${st} av ${max}`}</b>${full.repeat(st)}${tom.repeat(Math.max(0, max - st))}
    ${F.godis(g) ? `<button type="button" class="btn btn-small" data-godis ${st >= F.bank(g) ? 'disabled' : ''}>${$t`🍬 Ät Kompisgodis (${F.godis(g)} kvar)`}</button>` : ''}</div>`;
}
function kopplaGodis(dlg, A, igen) {
  const b = dlg.querySelector('[data-godis]');
  if (b) b.onclick = () => { if (F.atGodis(A.game)) { A.game.save(); play('ok'); st8('folk_godis'); toast($t('🍬 Mums! Dina stunder är påfyllda.'), 'good'); igen(); } };
}

// ---------- personkortet ----------
let sist = null;   // { id, o } – kortet som visas (så att det kan ritas om efter ett val)
export function openPerson(A, id, o = {}) {
  const g = A.game, q = invanare(id); if (!g || !q) return null;
  stil(); sist = { id, o };
  const s = F.steg(g, id), r = F.poang(g, id), ny = !F.mott(g, id), ring = o.nara || s >= 2, p = F.person(g, id);
  o.vanta?.();
  if (!o.halsat) { o.halsat = P.halsning(q, { steg: s, ny, dag: g.day, humor: F.humor(g, id), sedan: p.d?.dag ? g.day - p.d.dag : null }); if (o.nara) o.sag?.(o.halsat); }
  const N = AKT_NAMN(), SN = STEG_NAMN(), nasta = s < 5 ? STEG[s + 1] : 100;
  const knapp = (akt) => {
    const a = AKT[akt]; if (q.barn && !a.barn) return '';
    const k = F.kan(g, id, akt, akt === 'present' ? { kr: 0 } : {}), pr = F.pris(g, id, akt), las = k.skal === 'steg';
    if (ny && akt !== 'prata') return '';
    if (las && a.steg > s + 1) return '';   // (bara nästa steg visas som låst)
    const info = las ? $t`${STEG_HJARTA[a.steg]} När ni är: ${SN[a.steg]}` : k.skal === 'dag' ? $t('Klart för i dag') : k.skal === 'sent' ? $t('För sent i dag') : `${stundText(pr.st)}${pr.kr ? ' · ' + fmt(pr.kr) : pr.bjuder ? ' · ' + $t('du är bjuden!') : ''}`;
    const extra = !las && k.skal !== 'dag' && (pr.bjuder || (a.stor && F.gillarIdag(g, id, akt)));
    return `<button type="button" class="btn ${las ? 'las' : k.ok ? 'btn-gold' : ''}${extra ? ' extra' : ''}" data-akt="${akt}" ${las || k.skal === 'dag' || k.skal === 'sent' ? 'disabled' : ''}>${ik('akt_' + akt, EMOJI[akt])}<span class="tx">${N[akt]}<small>${info}</small></span></button>`;
  };
  const kap = F.nyttKapitel(g, id), minne = p.minne.slice(-1)[0];
  const body = `<div class="folk-kol"><div><div class="folk-topp"><span data-ansikte></span><span class="nm"><b>${esc(q.namn)}</b>, ${esc(q.yrke)}<br><small>${ny ? $t('Ni har inte träffats än.') : esc($t`Finns oftast: ${q.plats}`)}</small>
      ${ny ? '' : `<div class="folk-matare" data-r="${r}"><i style="width:${Math.min(100, r)}%"></i>${STEG.slice(1).map((v) => `<u style="left:${v}%"></u>`).join('')}</div><span>${STEG_HJARTA[s]} <b>${SN[s]}</b>${s < 5 ? ` <small>${$t`Nästa steg: ${SN[s + 1]}`} (${Math.floor(r)}/${nasta})</small>` : ''}</span>`}</span></div>
    ${o.nara || o.svar ? `<div class="folk-sager">«${esc(o.svar || o.halsat)}»</div>` : ''}
    ${stundRad(g)}
    ${s >= 1 ? `<p class="folk-minne">${esc($t`Tycker om: ${q.gillar}`)} · ${F.humor(g, id) === 'lugn' ? $t('Vill ha det lugnt i dag') : $t('Vill hitta på något kul i dag')}</p>` : ''}</div><div>
    ${ring ? `<div class="folk-gor">${F.AKTER.map(knapp).join('')}${o.nara && o.bjud ? `<button type="button" class="btn" data-bjud>🍱<span class="tx">${$t('Bjud på en matlåda')}</span></button>` : ''}</div>`
      : `<p class="folk-minne">${$t('När ni är kompisar kan ni ringa varandra. Tills dess får du leta upp hen i stan.')}</p>`}
    ${kap ? `<div class="folk-gor" style="margin-top:6px"><button type="button" class="btn btn-go" data-kap>📖<span class="tx">${$t`${q.namn} vill berätta något`}<small>${$t`Del ${kap} av 5`}</small></span></button></div>` : ''}
    ${F.kanFaMinne(g, id) ? `<div class="folk-gor" style="margin-top:6px"><button type="button" class="btn btn-go" data-minne>🎁<span class="tx">${$t`${q.namn} har en present till dig`}</span></button></div>` : ''}
    ${karlekDel(A, id, o)}
    ${minne ? `<p class="folk-minne">${esc(P.minnesrad(q, minne, g.day - minne.dag))}</p>` : ''}</div></div>`;
  const dlg = openModal(ny ? $t('👋 Någon ny') : $t('👥 Folk i stan'), body, [
    { label: $t('🧭 Visa vägen'), hidden: !!o.nara || !q.hus, onClick: () => { closeModal(); visaVagen(A, id); } },
    { label: $t('Alla jag känner'), hidden: ny, onClick: () => { o.slapp?.(); openFolk(A); } },
    { label: $t('Hej då'), onClick: () => { closeModal(); o.slapp?.(); } },
  ]);
  dlg.classList.add('dlg-folk', 'kort'); dlg.dataset.person = id;
  dlg.querySelector('[data-ansikte]').append(ansikte(q));
  dlg.querySelectorAll('[data-akt]').forEach((b) => (b.onclick = () => valj(A, id, b.dataset.akt, o)));
  const pa = (sel, fn) => { const b = dlg.querySelector(sel); if (b) b.onclick = fn; };
  pa('[data-bjud]', () => { closeModal(); o.bjud(); });
  pa('[data-kap]', () => openKapitel(A, id, o));
  pa('[data-minne]', () => { const m = F.hamtaMinne(g, id); if (!m) return; g.save(); play('fanfare'); toast($t`🎁 Du fick en minnessak av ${q.namn}! Den ligger i förrådet hemma – tryck på 🛋️ Möblera.`, 'good'); openPerson(A, id, o); });
  karlekKlick(dlg, A, id, o);
  kopplaGodis(dlg, A, () => openPerson(A, id, o));
  return dlg;
}
export const ritaOmKortet = (A) => (sist ? openPerson(A, sist.id, sist.o) : null);

// ett tryck på något man vill göra
function valj(A, id, akt, o) {
  const g = A.game, k = F.kan(g, id, akt, akt === 'present' ? { kr: 0 } : {});
  if (k.skal === 'stunder') { play('click'); openBrist(A, id, akt, o); return; }
  if (k.skal === 'pengar') { play('fel'); toast($t`💸 Det kostar ${fmt(k.kostar)}. Du har ${fmt(g.money)}.`, 'bad'); return; }
  if (!k.ok) { play('fel'); return; }
  play('click');
  if (akt === 'prata') openSamtal(A, id, o);
  else if (akt === 'present') openPresent(A, id, o);
  else gorIhop(A, id, akt, o);
}
// efter något man har gjort: siffrorna, lyckan och ett nytt steg
function efter(A, id, akt, res) {
  const g = A.game, q = invanare(id);
  g.passTime(res.min); g.glad?.(res.plus > 0 ? 1 : 0, '', 'folk', 6); g.save();
  st8('folk_' + akt, { text: res.v });
  if (res.forsta) st8('folk_mott', { text: String(F.antalMotta(g)) });
  if (res.nyttSteg) { st8('folk_steg', { text: String(res.nyttSteg) }); play('fanfare'); toast($t`${STEG_HJARTA[res.nyttSteg]} Du och ${q.namn} är nu: ${STEG_NAMN()[res.nyttSteg]}!`, 'good'); }
  return res;
}
function openSamtal(A, id, o) {
  const g = A.game, q = invanare(id), T = P.samtal(q, { nr: F.person(g, id).prat, steg: F.steg(g, id), dag: g.day }), svar = T.svar.map((x, i) => ({ x, i }));
  for (let i = svar.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [svar[i], svar[j]] = [svar[j], svar[i]]; }
  if (o.nara) o.sag?.(T.q);
  const dlg = openModal($t`💬 ${esc(q.namn)}`, `<div class="folk-topp"><span data-ansikte></span><div class="folk-sager" style="flex:1 1 auto">«${esc(T.q)}»</div></div>
    <div class="folk-svar">${svar.map(({ x, i }) => `<button type="button" class="btn" data-svar="${i}">${esc(x[0])}</button>`).join('')}</div>`, [{ label: $t('Inte nu'), onClick: () => openPerson(A, id, o) }]);
  dlg.classList.add('dlg-folk'); dlg.querySelector('[data-ansikte]').append(ansikte(q));
  dlg.querySelectorAll('[data-svar]').forEach((b) => (b.onclick = () => {
    const ton = T.svar[+b.dataset.svar][1], res = F.gor(g, id, 'prata', { svar: ton });
    if (!res.ok) { openPerson(A, id, o); return; }
    efter(A, id, 'prata', res); if (!res.nyttSteg) play(ton === 'dryg' ? 'fel' : 'ok');
    const rad = ton === 'bra' && T.tack ? T.tack : P.reaktion(q, ton);
    if (o.nara) o.sag?.(rad);
    openPerson(A, id, { ...o, svar: rad });
  }));
}
function openPresent(A, id, o) {
  const g = A.game, q = invanare(id), N = PRES_NAMN(), kand = F.steg(g, id) >= 1;
  const dlg = openModal($t`🎁 En present till ${esc(q.namn)}`, `<p class="folk-minne" style="margin-top:0">${kand ? esc($t`Tycker om: ${q.gillar}`) : ''} · 💰 ${fmt(g.money)}</p><div class="folk-gor">${PRESENTER.map((p) => `<button type="button" class="btn ${g.money >= p.kr ? 'btn-gold' : ''}" data-pres="${p.id}" ${g.money >= p.kr ? '' : 'disabled'}>${ik('pres_' + p.id, '🎁')}<span class="tx">${N[p.id]}<small>${fmt(p.kr)}</small></span></button>`).join('')}</div>`,
    [{ label: $t('Inte nu'), onClick: () => openPerson(A, id, o) }]);
  dlg.classList.add('dlg-folk');
  dlg.querySelectorAll('[data-pres]').forEach((b) => (b.onclick = () => {
    const res = F.gor(g, id, 'present', { present: b.dataset.pres }); if (!res.ok) { openPerson(A, id, o); return; }
    efter(A, id, 'present', res); if (!res.nyttSteg) play('coin');
    const rad = P.reaktion(q, res.gillade ? 'presbra' : 'pres'); if (o.nara) o.sag?.(rad);
    openPerson(A, id, { ...o, svar: rad });
  }));
}
// bänken, fika, middag, bio, hemma, klubben: scenen spelar upp stunden (redan bokförd, så inget tappas om appen stängs)
export function gorIhop(A, id, akt, o = {}) {
  const g = A.game, res = F.gor(g, id, akt); if (!res.ok) return res;
  o.slapp?.(); closeModal();
  const visa = !!A.hasScene?.('stund'), tillbaka = A.sceneName;
  g.passTime(res.min); g.glad?.(2, '', 'folk', 6); g.save();
  st8('folk_' + akt, { text: res.v });
  if (visa) A.go('stund', { id, akt, res, tillbaka }); else stundKlar(A, id, res);
  return res;
}
// scenen anropar den här när den är klar (och har gått tillbaka dit man var)
export function stundKlar(A, id, res) {
  const q = invanare(id);
  if (res.nyttSteg) { st8('folk_steg', { text: String(res.nyttSteg) }); play('fanfare'); toast($t`${STEG_HJARTA[res.nyttSteg]} Du och ${q.namn} är nu: ${STEG_NAMN()[res.nyttSteg]}!`, 'good'); }
  else toast($t`💛 Du och ${q.namn} hade en fin stund.`, 'good');
}
function openKapitel(A, id, o) {
  const g = A.game, q = invanare(id), k = F.nyttKapitel(g, id), T = k && P.kapitel(id, k); if (!T) return;
  let i = 0;
  const visa = () => {
    const sista = i >= T.rader.length - 1;
    const dlg = openModal(`📖 ${esc(T.titel)}`, `<div class="folk-topp"><span data-ansikte></span><div class="folk-sager" style="flex:1 1 auto">${esc(T.rader[i])}</div></div>`, [{ label: sista ? $t('Tack för att du berättade') : $t('Och sen?'), cls: 'btn-go', onClick: () => {
      play('click'); if (!sista) { i++; visa(); return; }
      F.lastKapitel(g, id); g.save(); st8('folk_kapitel', { text: id + k }); openPerson(A, id, { ...o, svar: T.slut || o.svar });
    } }]);
    dlg.classList.add('dlg-folk'); dlg.querySelector('[data-ansikte]').append(ansikte(q));
  };
  play('click'); visa();
}

// ---------- 💬 stunderna räcker inte ----------
export function openBrist(A, id, akt, o = {}) {
  stil();
  const g = A.game, q = invanare(id), N = AKT_NAMN(), pr = F.pris(g, id, akt), har = F.stunder(g), delar = F.kursDelar(g);
  st8('folk_brist', { plats: akt });
  const billigare = F.AKTER.filter((a) => a !== akt && F.kan(g, id, a, a === 'present' ? { kr: 0 } : {}).ok).sort((a, b) => F.pris(g, id, b).st - F.pris(g, id, a).st)[0];
  const rad = (ikon, tx, knapp) => `<div class="rad"><span>${ikon}</span><span>${tx}</span>${knapp || '<span></span>'}</div>`;
  const kn = (d, t, cls = '', av = false) => `<button type="button" class="btn btn-small ${cls}" data-${d} ${av ? 'disabled' : ''}>${t}</button>`;
  const body = `<p style="font-size:var(--f2);margin:0 0 8px">${esc($t`${N[akt]} med ${q.namn}: ${stundText(pr.st)}. Du har ${stundText(har)} kvar i dag.`)}</p>${stundRad(g)}<div class="folk-val">
    ${rad(ik('akt_sova', '😴'), `${$t('Sov en natt')}<br><small>${$t`I morgon har du ${stundText(F.bank(g))} igen.`}</small>`)}
    ${billigare ? rad(ik('akt_' + billigare, EMOJI[billigare]), `${N[billigare]}<br><small>${stundText(F.pris(g, id, billigare).st)}</small>`, kn('billig', $t('Gör det'), 'btn-go')) : ''}
    ${delar < 3 ? rad(ik('akt_kurs', '🎓'), `${$t('Socialiseringskursen')}<br><small>${$t`På Pixelhögskolan. Nästa del ger ${stundText(BANK[delar + 1])} om dagen.`}</small>`, kn('kurs', $t('🧭 Visa vägen'))) : ''}
    ${butikFinns() && !F.godis(g) ? rad(ik('godis', '🍬'), `${$t('Kompisgodis, 10 bitar')}<br><small>${$t('Varje bit fyller på alla stunder.')}</small>`, kn('kop', '…', '', true)) : ''}</div>`;
  const igen = () => openPerson(A, id, o);
  const dlg = openModal($t('💬 Stunderna räcker inte'), body, [{ label: $t('Inte nu'), onClick: igen }]);
  dlg.classList.add('dlg-folk'); dlg.dataset.brist = akt;
  const pa = (sel, fn) => { const b = dlg.querySelector(sel); if (b) b.onclick = fn; return b; };
  pa('[data-billig]', () => { igen(); valj(A, id, billigare, o); });
  pa('[data-kurs]', () => { closeModal(); o.slapp?.(); A.guideTo?.('kontor3'); });
  kopplaGodis(dlg, A, igen);
  const kop = pa('[data-kop]', async () => { kop.disabled = true; if (await kopaGodis(A) && F.atGodis(g)) { g.save(); igen(); } else if (kop.isConnected) kop.disabled = false; });
  if (kop) godisPris('stunder').then((p) => { if (p && kop.isConnected) { kop.textContent = p; kop.disabled = false; } else kop.closest('.rad')?.remove(); });   // (inget pris från App Store: ingen rad)
  return dlg;
}

// ---------- 👥 appen ----------
let flik = 'kanda';
export const folkBadge = (A) => { const g = A?.game; if (!g?.folk) return 0; return (F.bjudenIdag(g) ? 1 : 0) + BERATTELSER.filter((id) => F.nyttKapitel(g, id)).length; };
export function openFolk(A) {
  const g = A.game; if (!g) return null; stil(); sist = null;
  const SN = STEG_NAMN(), kanda = INVANARE.filter((q) => F.mott(g, q.id)).sort((a, b) => F.poang(g, b.id) - F.poang(g, a.id)), nya = INVANARE.filter((q) => !F.mott(g, q.id)), tips = dagensTips(g), bj = F.bjudenIdag(g);
  if (!kanda.length) flik = 'nya';
  const rad = (q) => { const k = F.karleken(g); return `<button type="button" class="btn" data-pers="${q.id}"><span data-f="${q.id}"></span><span>${esc(q.namn)}<small>${STEG_HJARTA[F.steg(g, q.id)]} ${SN[F.steg(g, q.id)]}${k?.id === q.id ? ' 💕' : ''}${F.nyttKapitel(g, q.id) ? ' 📖' : ''}</small></span></button>`; };
  const okand = (q) => `<button type="button" class="btn" data-vag="${q.id}"><span class="folk-okand">?</span><span>${esc(q.yrke)}<small>${esc(q.plats)}</small></span></button>`;
  const bn = bj && invanare(bj.id);
  const body = `${stundRad(g)}<p style="font-size:var(--f2);margin:0 0 6px">${$t`Du har träffat ${kanda.length} av ${INVANARE.length} invånare.`}</p>
    ${bn ? `<div class="folk-sager">${esc($t`${bn.namn} hör av sig: «Hej! Jag bjuder i dag. ${AKT_NAMN()[bj.akt]}?»`)} <button type="button" class="btn btn-small btn-go" data-pers="${bn.id}">${$t('Svara')}</button></div>` : ''}
    ${tips ? `<div class="folk-sager">${esc($t`Dagens tips: någon ny att lära känna. ${tips.yrke}, ${tips.plats}.`)} <button type="button" class="btn btn-small" data-vag="${tips.id}">${$t('🧭 Visa vägen')}</button></div>` : ''}
    <div class="folk-flikar"><button type="button" class="btn btn-small ${flik === 'kanda' ? 'btn-gold' : ''}" data-folkflik="kanda">${$t`Känner (${kanda.length})`}</button><button type="button" class="btn btn-small ${flik === 'nya' ? 'btn-gold' : ''}" data-folkflik="nya">${$t`Inte träffat (${nya.length})`}</button></div>
    <div class="folk-lista">${(flik === 'kanda' ? kanda.map(rad) : nya.map(okand)).join('') || `<p class="folk-minne">${$t('Tryck på någon ute i stan och säg hej.')}</p>`}</div>`;
  const dlg = openModal($t('👥 Folk i stan'), body, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.classList.add('dlg-folk');
  dlg.querySelectorAll('[data-f]').forEach((el) => el.append(ansikte(invanare(el.dataset.f), 40)));
  dlg.querySelectorAll('[data-pers]').forEach((b) => (b.onclick = () => { play('click'); openPerson(A, b.dataset.pers); }));
  dlg.querySelectorAll('[data-vag]').forEach((b) => (b.onclick = () => { closeModal(); visaVagen(A, b.dataset.vag); }));
  dlg.querySelectorAll('[data-folkflik]').forEach((b) => (b.onclick = () => { flik = b.dataset.folkflik; play('click'); openFolk(A); }));
  kopplaGodis(dlg, A, () => openFolk(A));
  return dlg;
}
