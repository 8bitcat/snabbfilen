// 💒 BRÖLLOPET I SÖDERKYRKAN – meddelandena (Carl 2026-12-21: «Sen kan man gifta sig i kyrkorna. Väljer man det kommer
// man till kyrkan, båda två måste spela samtidigt och initiera detta … Spelare ska kunna gå på bröllopet: det går ut en
// förfrågan till alla som är inne när man trycker. Trycker de ja hamnar de i publiken i kyrkan»). Upplägget:
// docs/RELATIONER.md. Scenen och grafiken: js/scenes/kyrka.js + js/kyrka/kyrka-art.js.
//
// Ett tunt lager ovanpå jobbkanalen i js/net/world.js (sendJob/onJob: världens värd reläar allt till alla, här
// filtreras på k = 'bro'). Den som friar är VÄRD för bröllopet: hen delar ut bänkplatserna och styr faserna, alla
// andra följer värdens faser med sin egen klocka (fasens tid räknas från att meddelandet kom).
//   { t: 'fria', to, namn }                       värden → partnern: vill du gifta dig med mig nu?
//   { t: 'friasvar', to, ja }                     partnern → värden
//   { t: 'inbjudan', bid, vard, par, pid }        värden → ALLA (om var 15:e s medan gästerna samlas): par = namnen,
//                                                 pid = parets spelar-id – partnern går in som brud/brudgum, alla andra
//                                                 får frågan «vill du komma på bröllopet?»
//   { t: 'kommer', to, bid }                      gästen → värden: jag kommer!
//   { t: 'plats', to, bid, nr, fas, el }          värden → gästen: din bänkplats (och var i ceremonin vi är)
//   { t: 'fas', bid, fas }                        värden → alla: samling → fram → loften → kyss → ut → konfetti → slut
//   { t: 'framme', to, bid }                      partnern → värden: jag står framme hos prästen
//   { t: 'gar', to, bid }                         en gäst eller partnern lämnade kyrkan
//   { t: 'avbryt', bid }                          värden → alla: det blev inget bröllop (någon i paret försvann)
// ?brfart=4 i adressen spelar ceremonin fyra gånger så fort (testerna) – alla i bröllopet behöver samma värde.
import { onJob, sendJob, worldInfo, playersList } from './world.js';
import { openModal, closeModal, modalOpen, esc, toast } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { gifta } from '../core/relation.js';
import { BUILDINGS_S, doorCenter } from '../city/map.js';

export const BRO_K = 'bro';
export const FASER = ['samling', 'fram', 'loften', 'kyss', 'ut', 'konfetti', 'slut'];
export const FART = (() => { try { return Math.max(1, Math.min(20, +new URLSearchParams(location.search).get('brfart') || 1)); } catch { return 1; } })();
// fasernas längd i sekunder (i ceremonins egen tid – delas med FART). samling och fram tar slut tidigare: när värden
// trycker «Börja vigseln» respektive när båda står framme hos prästen.
export const FASTID = { samling: 45, fram: 60, loften: 27, kyss: 13, ut: 6.5, konfetti: 11, slut: 6 };
export const ANTAL_PLATSER = 40;
const BID_RE = /^[a-z0-9]{4,12}$/;
const namnAv = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 16);

let A0 = null;
let B = null;            // bröllopet jag är med i: { bid, vard, par: [{ id, namn }, …], roll: 'par' | 'gast', idx, nr, fas, t0, … }
let aktivt = null;       // senaste inbjudan jag har fått (också om jag sa nej): { bid, vard, par, t, slut }
let friar = null;        // jag har friat och väntar på svar: { to, timer }
const visade = new Set();   // inbjudningar (bid) som redan har visats
const lyss = new Set();
const send = (m) => sendJob({ k: BRO_K, ...m });
const minId = () => worldInfo().myId || null;
const nu = () => performance.now();
const kyrkdorr = () => { const b = BUILDINGS_S.find((x) => x.id === 'kyrka'); if (!b) return null; const dc = doorCenter(b); return [dc.x, dc.y + 4]; };
function satt(b) { B = b; if (A0) A0.brollop = b; }
const hand = (h, ...a) => { for (const cb of lyss) { try { cb(h, ...a); } catch (e) { console.error('bröllopet:', e); } } };

// ---------- det scenen (js/scenes/kyrka.js) och apparna läser ----------
export const brollopLage = () => B;
export const brollopAktivt = () => (aktivt && !aktivt.slut && Date.now() - aktivt.t < 6 * 60e3 ? aktivt : null);
export const onBrollop = (cb) => { lyss.add(cb); return () => lyss.delete(cb); };
// fasens tid i ceremonins sekunder
export const brollopTid = () => (B ? (nu() - B.t0) / 1000 * FART : 0);
// partnern, om hen är inne i världen just nu (spelaren med samma vän-id som g.relation.vid)
export function brollopPartner(A = A0) {
  const r = A?.game?.relation;
  if (!r?.vid) return null;
  return playersList().find((p) => p.vi === r.vid) || null;
}
// kan man gifta sig just nu? { ok, partner } eller { ok: false, varfor }
export function brollopKan(A = A0) {
  const r = A?.game?.relation;
  if (!r) return { ok: false, varfor: $t('💒 Man gifter sig med den man är ihop med – bli ihop med någon först (💕 i mobilen).') };
  if (r.status === 'gift') return { ok: false, varfor: $t`💍 Du och ${r.namn} är redan gifta!` };
  if (!worldInfo().open) return { ok: false, varfor: $t('💒 Du är inte ute i världen just nu – prova igen om en liten stund.') };
  const p = brollopPartner(A);
  if (!p) return { ok: false, varfor: $t`💒 ${r.namn} är inte inne just nu – ni måste spela samtidigt båda två för att gifta er.` };
  if (B) return { ok: false, varfor: $t('💒 Bröllopet är redan i gång!') };
  return { ok: true, partner: p };
}

// ---------- fria ----------
export function brollopStarta(A = A0) {
  A0 = A0 || A;
  const k = brollopKan(A);
  if (!k.ok) { toast(k.varfor, B ? '' : 'bad'); return false; }
  if (friar) { toast($t`💒 Du har redan frågat ${A.game.relation.namn} – vänta på svaret.`); return false; }
  const namn = namnAv(A.avatar?.name);
  if (!send({ t: 'fria', to: k.partner.id, namn })) { toast($t('💒 Det gick inte att fråga just nu – prova igen om en liten stund.'), 'bad'); return false; }
  play('ding');
  toast($t`💒 Du har friat till ${A.game.relation.namn}! Väntar på svaret …`, 'good');
  friar = { to: k.partner.id, timer: setTimeout(() => { if (!friar) return; friar = null; toast($t`💒 ${A.game.relation?.namn || $t('Din partner')} svarade inte – prova igen när ni båda har tid.`); }, 45000) };
  return true;
}
function friad(from, m) {
  const A = A0, r = A?.game?.relation;
  if (!A || m.to !== minId() || !r || r.status !== 'par' || B) return;
  const p = playersList().find((x) => x.id === from);
  if (!p || p.vi !== r.vid) return;                                   // (bara den man är ihop med kan fria)
  const svara = (ja) => { send({ t: 'friasvar', to: from, ja: ja ? 1 : 0 }); };
  if (A.attract || String(A.sceneName || '').startsWith('jobb')) { svara(false); toast($t`💒 ${r.namn} ville gifta sig nu – men du var upptagen. Fråga hen när du är ledig!`); return; }
  if (modalOpen()) closeModal();
  play('ding');
  const namn = esc(namnAv(m.namn) || r.namn);
  openModal($t('💒 Ett frieri!'), `<p style="font-size:var(--f2);margin-top:0">${$t`💒 ${namn} vill gifta sig med dig i Söderkyrkan nu – ja?`}</p><p style="font-size:var(--f2);opacity:.75">${$t('Ni går till kyrkan båda två, och alla som är inne just nu blir bjudna på bröllopet.')}</p>`, [
    { label: $t('💍 Ja!'), cls: 'btn-go', onClick: () => { closeModal(); svara(true); toast($t('💒 Ja! Nu bär det av till Söderkyrkan …'), 'good'); } },
    { label: $t('Inte nu'), onClick: () => { closeModal(); svara(false); } },
  ], { closable: false });
}
function friasvar(from, m) {
  const A = A0;
  if (!A || !friar || m.to !== minId() || from !== friar.to) return;
  clearTimeout(friar.timer); friar = null;
  const r = A.game?.relation, p = playersList().find((x) => x.id === from);
  if (!m.ja || !r || !p) { toast($t`💒 ${r?.namn || $t('Din partner')} vill vänta lite med bröllopet. Fråga igen en annan gång!`); return; }
  // ja! Jag är värd: bröllopet börjar, alla som är inne blir bjudna
  const bid = (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(-10);
  satt({ bid, vard: minId(), par: [{ id: minId(), namn: namnAv(A.avatar?.name) }, { id: from, namn: namnAv(p.av?.name || r.namn) }], roll: 'par', idx: 0, nr: -1, fas: 'samling', t0: nu(), gaster: new Map(), framme: [false, false], bjod: 0 });
  bjudAlla();
  play('fanfare');
  gaTillKyrkan();
}
function bjudAlla() {
  if (!B || B.vard !== minId()) return;
  B.bjod = nu();
  send({ t: 'inbjudan', bid: B.bid, vard: B.vard, par: B.par.map((p) => p.namn), pid: B.par.map((p) => p.id) });
}
function gaTillKyrkan() {
  const A = A0; if (!A) return;
  if (modalOpen()) closeModal();
  const d = kyrkdorr(); if (d) A.cityPos = d;                         // (efteråt står man vid kyrkporten i staden)
  A.visitTarget = null;
  if (A.sceneName === 'kyrka' && A.scene?.borjaBrollop) A.scene.borjaBrollop();
  else A.go('kyrka');
}

// ---------- inbjudan till alla ----------
function inbjudan(from, m) {
  const A = A0;
  if (!A || !BID_RE.test(String(m.bid)) || from !== m.vard || !Array.isArray(m.par) || !Array.isArray(m.pid)) return;
  const par = [namnAv(m.par[0]), namnAv(m.par[1])];
  if (m.pid[1] === minId()) {                                         // jag är den andra i paret
    if (B) return;
    const r = A.game?.relation, p = playersList().find((x) => x.id === from);
    if (!r || r.status !== 'par' || !p || p.vi !== r.vid) return;
    satt({ bid: m.bid, vard: from, par: [{ id: from, namn: par[0] }, { id: minId(), namn: namnAv(A.avatar?.name) }], roll: 'par', idx: 1, nr: -1, fas: 'samling', t0: nu() });
    play('fanfare');
    gaTillKyrkan();
    return;
  }
  if (!aktivt || aktivt.bid !== m.bid) aktivt = { bid: m.bid, vard: from, par, pid: [String(m.pid[0] || ''), String(m.pid[1] || '')], t: Date.now(), slut: false };
  if (B || A.brollop || visade.has(m.bid) || !A.avatar?.name || A.attract) return;
  if (modalOpen()) return;                                            // stör inte mitt i en dialog – inbjudan kommer igen om en stund
  visade.add(m.bid);
  play('ding');
  openModal($t('💒 Bröllop!'), `<p style="font-size:var(--f2);margin-top:0">${$t`💒 ${esc(par[0])} och ${esc(par[1])} gifter sig i Söderkyrkan! Vill du komma på bröllopet?`}</p>`, [
    { label: $t('💒 Ja, jag kommer!'), cls: 'btn-go', onClick: () => { closeModal(); brollopKom(A); } },
    { label: $t('Nej tack'), onClick: closeModal },
  ]);
}
// gå på bröllopet som pågår (från inbjudan, eller från kyrkporten i staden)
let vantarPlats = null;
export function brollopKom(A = A0) {
  const a = brollopAktivt();
  if (!A || !a || B) return false;
  let why = null; try { why = A.scene?.leaveBlock?.() || null; } catch { why = null; }
  if (why) { toast(`😋 ${String(why)}`, 'bad'); return false; }
  if (!playersList().some((p) => p.id === a.vard) || !send({ t: 'kommer', to: a.vard, bid: a.bid })) { aktivt.slut = true; toast($t('💒 Bröllopet är redan över – men brudparet blir säkert glada för ett grattis!')); return false; }
  clearTimeout(vantarPlats);
  vantarPlats = setTimeout(() => { vantarPlats = null; if (!B) toast($t('💒 Bröllopet är redan över – men brudparet blir säkert glada för ett grattis!')); }, 6000);
  return true;
}
function kommer(from, m) {
  if (!B || B.vard !== minId() || m.to !== minId() || m.bid !== B.bid || B.fas === 'slut') return;
  let nr = B.gaster.get(from);
  if (nr === undefined) {
    const tagna = new Set(B.gaster.values());
    nr = 0; while (tagna.has(nr) && nr < ANTAL_PLATSER) nr++;
    if (nr >= ANTAL_PLATSER) nr = (Math.random() * ANTAL_PLATSER) | 0;   // (fullsatt: man får dela bänk)
    B.gaster.set(from, nr);
  }
  send({ t: 'plats', to: from, bid: B.bid, nr, fas: B.fas, el: Math.round((nu() - B.t0) / 100) / 10 });
  hand('gast', from, nr);
}
function plats(from, m) {
  const A = A0, a = aktivt;
  if (!A || m.to !== minId() || B || !a || a.bid !== m.bid || from !== a.vard || !FASER.includes(m.fas)) return;
  clearTimeout(vantarPlats); vantarPlats = null;
  satt({ bid: a.bid, vard: a.vard, par: [{ id: a.vard, namn: a.par[0] }, { id: a.pid[1], namn: a.par[1] }], roll: 'gast', idx: -1, nr: Math.max(0, Math.min(ANTAL_PLATSER - 1, m.nr | 0)), fas: m.fas, t0: nu() - Math.max(0, +m.el || 0) * 1000 });
  gaTillKyrkan();
}

// ---------- faserna ----------
function fas(from, m) {
  if (!FASER.includes(m.fas)) return;
  if (aktivt && aktivt.bid === m.bid && from === aktivt.vard && m.fas === 'slut') aktivt.slut = true;
  if (!B || m.bid !== B.bid || from !== B.vard || B.vard === minId()) return;
  if (FASER.indexOf(m.fas) <= FASER.indexOf(B.fas)) return;
  bytFas(m.fas);
}
function bytFas(f) {
  if (!B) return;
  B.fas = f; B.t0 = nu();
  if (f === 'slut' && B.roll === 'par') vigda();
  hand('fas', f);
}
function vigda() {
  const A = A0, g = A?.game;
  if (!g?.relation || B.vigd) return;
  B.vigd = true;
  gifta(g, 'soderkyrkan');
  try { g.glad?.(20, $t('Bröllopet'), 'brollop', 20); } catch { /* ok */ }
  g.save();
}
// värdens klocka: faserna går vidare av sig själva, och försvinner någon i paret blir det inget bröllop
function vardTick() {
  if (!B) return;
  const jag = minId(), tid = brollopTid();
  if (B.vard !== jag) {
    // gäst eller partner: finns värden kvar? (annars hänger ceremonin – gå vänligt därifrån)
    if (jag && !playersList().some((p) => p.id === B.vard) && B.fas !== 'slut') { B.borta = (B.borta || 0) + 1; if (B.borta > 12) avbruten(); } else B.borta = 0;
    if (B.fas === 'slut' && tid > FASTID.slut + 20) lamna();        // (scenen brukar lämna själv – det här är livlinan)
    return;
  }
  if (!jag) { B.offline = (B.offline || 0) + 1; if (B.offline > 20) avbruten(); return; }
  B.offline = 0;
  if (B.fas !== 'slut' && !playersList().some((p) => p.id === B.par[1].id)) { B.borta = (B.borta || 0) + 1; if (B.borta > 10) { send({ t: 'avbryt', bid: B.bid }); avbruten(); return; } } else B.borta = 0;
  for (const id of [...B.gaster.keys()]) if (!playersList().some((p) => p.id === id)) { B.gaster.delete(id); hand('gastgick', id); }   // gäster som gick: platsen blir ledig
  if (B.fas === 'samling' && nu() - B.bjod > 15000) bjudAlla();
  const nasta = FASER[FASER.indexOf(B.fas) + 1];
  let klar = tid >= FASTID[B.fas];
  if (B.fas === 'fram' && B.framme[0] && B.framme[1] && tid > 0.8) klar = true;
  if (B.fas === 'slut') { if (tid > FASTID.slut + 20) lamna(); return; }
  if (klar && nasta) vardFas(nasta);
}
function vardFas(f) {
  if (!B || B.vard !== minId()) return;
  send({ t: 'fas', bid: B.bid, fas: f });
  bytFas(f);
}
// värden: «Börja vigseln» (gästerna har samlats)
export function brollopBorja() { if (B && B.vard === minId() && B.fas === 'samling') { vardFas('fram'); return true; } return false; }
// paret: jag står framme hos prästen (scenen säger till – ingen exakt ruta, nära altaret räcker)
export function brollopFramme() {
  if (!B || B.roll !== 'par' || B.fas !== 'fram' || B.sagtFramme) return;
  B.sagtFramme = true;
  if (B.vard === minId()) B.framme[0] = true; else send({ t: 'framme', to: B.vard, bid: B.bid });
}
function framme(from, m) { if (B && B.vard === minId() && m.bid === B.bid && from === B.par[1].id) B.framme[1] = true; }

// ---------- lämna och avbryta ----------
// scenen stängs (man gick därifrån) eller ceremonin är klar
export function brollopLamna() { lamna(); }
function lamna() {
  if (!B) return;
  const b = B, jag = minId();
  if (b.fas !== 'slut') {
    if (b.vard === jag) send({ t: 'avbryt', bid: b.bid });
    else send({ t: 'gar', to: b.vard, bid: b.bid });
  }
  if (aktivt && aktivt.bid === b.bid && (b.fas === 'slut' || b.vard === jag)) aktivt.slut = true;
  satt(null);
  hand('over');
}
function gar(from, m) {
  if (!B || B.vard !== minId() || m.bid !== B.bid) return;
  if (from === B.par[1].id && B.fas !== 'slut') { send({ t: 'avbryt', bid: B.bid }); avbruten(); return; }
  if (B.gaster.delete(from)) hand('gastgick', from);
}
function avbryt(from, m) {
  if (aktivt && aktivt.bid === m.bid && from === aktivt.vard) aktivt.slut = true;
  if (B && m.bid === B.bid && from === B.vard && B.vard !== minId()) avbruten();
}
function avbruten() {
  if (!B) return;
  const par = B.roll === 'par';
  if (aktivt && aktivt.bid === B.bid) aktivt.slut = true;
  satt(null);
  toast(par ? $t('💒 Bröllopet blev avbrutet – någon av er försvann ur världen. Prova igen när ni båda är inne!') : $t('💒 Bröllopet blev avbrutet – brudparet försöker säkert igen snart.'), 'bad');
  hand('avbrutet');
}

onJob(({ from, m }) => {
  if (!m || m.k !== BRO_K || !A0) return;
  if (m.t === 'fria') friad(from, m);
  else if (m.t === 'friasvar') friasvar(from, m);
  else if (m.t === 'inbjudan') inbjudan(from, m);
  else if (m.t === 'kommer') kommer(from, m);
  else if (m.t === 'plats') plats(from, m);
  else if (m.t === 'fas') fas(from, m);
  else if (m.t === 'framme') framme(from, m);
  else if (m.t === 'gar') gar(from, m);
  else if (m.t === 'avbryt') avbryt(from, m);
});

export function brollopInit(A) {
  A0 = A;
  A.brollop = null;
  A.brollopStarta = () => brollopStarta(A);
  setInterval(vardTick, 250);
}

// ---------- kyrkporten i staden ----------
// Går man in i kyrkan när ett bröllop pågår som man är bjuden till får man frågan igen; är man ihop och partnern är
// inne erbjuds «💒 Gifta er här». Annars är kyrkan tyst och sval. (Anropas av scenen när man kommit in.)
export function brollopVidPorten(A = A0) {
  if (!A || B || A.attract || modalOpen()) return;
  const a = brollopAktivt();
  if (a && playersList().some((p) => p.id === a.vard)) {
    openModal($t('💒 Bröllop!'), `<p style="font-size:var(--f2);margin-top:0">${$t`💒 ${esc(a.par[0])} och ${esc(a.par[1])} gifter sig här just nu! Vill du sätta dig i bänkarna och vara med?`}</p>`, [
      { label: $t('💒 Ja, jag kommer!'), cls: 'btn-go', onClick: () => { closeModal(); brollopKom(A); } },
      { label: $t('Nej tack'), onClick: closeModal },
    ]);
    return;
  }
  const r = A.game?.relation;
  if (r?.status === 'par' && brollopPartner(A) && !friar) {
    openModal($t('💒 Söderkyrkan'), `<p style="font-size:var(--f2);margin-top:0">${$t`Prästen ler mot dig: "Du och ${esc(r.namn)} är ju ihop – och ${esc(r.namn)} är inne just nu. Ska vi ordna ett bröllop?"`}</p><p style="font-size:var(--f2);opacity:.75">${$t('Alla som är inne just nu blir bjudna och får sitta i bänkarna.')}</p>`, [
      { label: $t('💒 Gifta er här'), cls: 'btn-go', onClick: () => { closeModal(); brollopStarta(A); } },
      { label: $t('Bara titta'), onClick: closeModal },
    ]);
  }
}
