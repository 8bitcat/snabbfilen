// 🐾 PET MODE – HEMMA hos djuren (Carl 2026-12-02: "ett pet mode, där man kan ha husdjur ihop och lägga till flera
// sorters husdjur … hjärtan, hungrig och massa beteenden … så att man kan bonda med dem och förstå sitt eget djur,
// att det får en personlighet … leksaker som går att använda och möbler som djuren kan interagera med").
// Ett eget läge från startsidan (A.openPetmode), med egen sparfil (js/pets/petmode-lager.js) – utan djur börjar man
// i djuraffären (js/scenes/petaffar.js). Reglerna (behov, önskan, band, personlighet) ligger i js/pets/petmode-sim.js.
//   • SKÖTA: tryck på ett djur = välj det (kortet uppe till vänster: namn, humör, personlighet, band, behov).
//     Knapparna nederst: mata, vatten, godis, klappa, gosa, krama, leka, natta. Tryck på det valda djuret = klappa.
//     Tankebubblan över ett djur visar vad det önskar – gör man det växer bandet mest och man får fler hjärtan.
//     Djuren hittar på saker själva: vandrar, springer, hoppar, sover i sin bädd, leker med leksakerna, klättrar i
//     klösträdet, badar, kryper in i kojan, och leker och gosar med varandra.
//   • INREDA (🧺): lådan med det man köpt ligger nederst. Dra en sak in i rummet, dra den dit den ska stå, dra den
//     tillbaka till lådan. Akvariesaker ställs i ett akvarium; tavlor och fönster hamnar på väggen.
//   • 🏬 går till affären, ⬅ till startsidan. Dra i tomrummet = se resten av rummet.
import { BIG, SMALL, ctxText, textW, css, mix, mul, hash } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { drawPerson, makeLook } from '../core/people.js';
import { loadAvatar } from '../core/avatar.js';
import { $t } from '../core/i18n.js';
import { SPECIES, drawPet, drawTanke, petSize } from '../pets/sprites.js';
import * as PM from '../pets/petmode-sim.js';
import { SAKER, sakAv, sakBild, drawSak, drawSakHel, karInre, passar } from '../pets/petmode-saker.js';
import { pmStore, pmSpara as pmSparaHem, pmKopIn, emo, hjarta, knapp, traff } from '../pets/petmode-lager.js';
import { visaStreak, visaJul, visaBesok, gavoText, pmNu } from '../pets/petmode-extra.js';
import { hemSpara } from '../net/djurhem.js';
import { fragaNotiser } from '../core/notiser.js';
import { oppnaDela, kollaInkorg } from '../pets/petmode-dela.js';
import { TAGBILAR, BIL_AVST, TAG_FART, RALS_W, RALS_H, ralsSnap, ralsNyckel, ralsBild, tagSig, byggBanor, banPos, banaFor, snapTillBana } from '../pets/petmode-tag.js';
import { delaSynk, delaAndrad } from '../net/djurdela.js';
import { dagens as djurDagens, djurdagGjort, oppen, aktiv as djurdagAktiv, visaDjurdag, DAG_IKON, PROM_MAL, onskSvit, dagIdag } from '../pets/djurdag.js';   // 🐾 djurets dag (apprapporten s2)
import { svitNu } from '../core/svit.js';
import { kanGaUt, koppelSatt } from '../pets/koppel.js';   // 🦮 djuret följer med ut i staden (förslag s4)
import { hjTryck, hjPlus } from '../pets/petmode-butik.js';   // 🛍️ ❤️-saldot öppnar Butikens hjärtan (apprapporten p4)

const FH = 216, VAGG = 104, RW = PM.RUM_W, LADA_H = 40, HANDL_H = 26, KORT_NED = 50, TANKE_H = 13;
const HANDL = [['mata', '🍖'], ['vattna', '💧'], ['godis', '🍪'], ['klappa', '✋'], ['gosa', '🥰'], ['krama', '🤗'], ['leka', '🎾'], ['natta', '🌙']];
const T = () => ({
  drag: { busig: $t('Busig'), kelig: $t('Kelig'), matglad: $t('Matglad'), somnig: $t('Sömnig'), nyfiken: $t('Nyfiken'), blyg: $t('Blyg'), modig: $t('Modig'), envis: $t('Envis') },
  humor: { lycklig: $t('Lycklig'), glad: $t('Glad'), nojd: $t('Nöjd'), hungrig: $t('Hungrig'), torstig: $t('Törstig'), trott: $t('Trött'), uttrakad: $t('Uttråkad'), ensam: $t('Vill gosa'), ledsen: $t('Ledsen') },
  band: [$t('Nya bekanta'), $t('Bekanta'), $t('Kompisar'), $t('Bästisar'), $t('Själsfränder')],
  handl: { mata: $t('Mata'), vattna: $t('Ge vatten'), godis: $t('Ge godis'), klappa: $t('Klappa'), gosa: $t('Gosa'), krama: $t('Krama'), leka: $t('Leka'), natta: $t('Natta') },
  // 🏷️ orden under skötselknapparna (apprapporten u6). Egna nycklar i gemener – pixeltypsnittet skriver dem i versaler –
  // eftersom de ska vara korta (ett ord) och versalen KLAPPA redan betyder «klappa händerna» (matchdag.js).
  etik: { mata: $t('mata'), vattna: $t('vatten'), godis: $t('godis'), klappa: $t('klappa'), gosa: $t('gosa'), krama: $t('krama'), leka: $t('leka'), natta: $t('natta') },
});

// ---------------------------------------------------------------- rummet (målas en gång)
let BG = null;
const rc = (ctx, x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
function malaRum() {
  const cv = document.createElement('canvas'); cv.width = RW; cv.height = FH;
  const ctx = cv.getContext('2d');
  rc(ctx, 0, 0, RW, VAGG, 0xf4e6c8);
  for (let x = 0; x < RW; x += 16) { rc(ctx, x, 0, 8, VAGG, 0xf0dfbc); for (let y = 6; y < VAGG - 22; y += 18) { const yy = y + ((x >> 4) & 1) * 9; rc(ctx, x + 11, yy + 1, 2, 1, 0xe8b8a0); rc(ctx, x + 10, yy, 1, 1, 0xe8b8a0); rc(ctx, x + 13, yy, 1, 1, 0xe8b8a0); rc(ctx, x + 11, yy - 1, 2, 1, 0xe8b8a0); } }
  rc(ctx, 0, VAGG - 22, RW, 22, 0xfbf6ea); rc(ctx, 0, VAGG - 22, RW, 2, 0xd8c8a8); for (let x = 0; x < RW; x += 24) rc(ctx, x, VAGG - 18, 1, 14, 0xe8dcc4);
  rc(ctx, 0, VAGG - 4, RW, 4, 0xc8a878); rc(ctx, 0, VAGG - 4, RW, 1, 0xe8d0a8);
  for (let y = VAGG; y < FH; y += 14) for (let x = -((y / 14 | 0) % 2) * 30; x < RW; x += 60) { rc(ctx, x, y, 60, 14, mix(0xd8a868, 0xc8944e, hash(x / 60 | 0, y / 14 | 0, 3) * 0.9)); rc(ctx, x, y, 1, 14, 0xa87a40); }
  for (let y = VAGG; y < FH; y += 14) rc(ctx, 0, y, RW, 1, 0xb0824a);
  rc(ctx, 0, VAGG, RW, 4, 'rgba(60,40,20,.2)');
  // dörren till affären längst till vänster
  rc(ctx, 14, 30, 36, VAGG - 30, 0x5a3a28); rc(ctx, 17, 33, 30, VAGG - 33, 0xa86a3c); rc(ctx, 20, 37, 24, 26, 0xb87a48); rc(ctx, 20, 68, 24, 30, 0xb87a48); rc(ctx, 41, 66, 3, 3, 0xe8c040);
  const sk = $t('AFFÄREN'), sw = textW(SMALL, sk) + 8; rc(ctx, 32 - sw / 2 | 0, 19, sw, 10, 0xd8433c); ctxText(ctx, SMALL, sk, (32 - sw / 2 | 0) + 4, 21, '#fffdf4');
  rc(ctx, 12, VAGG + 2, 40, 9, 0x8a5a3a); rc(ctx, 14, VAGG + 4, 36, 5, 0xc89a62);
  return cv;
}
// tankebubblans ikon (7×5)
const IKON = {
  mat: (c, x, y) => { rc(c, x + 1, y + 2, 5, 3, '#c84a3c'); rc(c, x, y + 2, 7, 1, '#e86a5a'); rc(c, x + 2, y, 3, 2, '#8a5a3a'); },
  vatten: (c, x, y) => { rc(c, x + 3, y, 1, 1, '#3a8fd0'); rc(c, x + 2, y + 1, 3, 1, '#3a8fd0'); rc(c, x + 1, y + 2, 5, 2, '#3a8fd0'); rc(c, x + 2, y + 4, 3, 1, '#3a8fd0'); rc(c, x + 2, y + 2, 1, 1, '#d8f2ff'); },
  sova: (c, x, y) => { rc(c, x + 1, y, 5, 1, '#5a5ab8'); rc(c, x + 4, y + 1, 1, 1, '#5a5ab8'); rc(c, x + 3, y + 2, 1, 1, '#5a5ab8'); rc(c, x + 2, y + 3, 1, 1, '#5a5ab8'); rc(c, x + 1, y + 4, 5, 1, '#5a5ab8'); },
  leka: (c, x, y) => { rc(c, x + 2, y, 3, 5, '#e8a020'); rc(c, x + 1, y + 1, 5, 3, '#e8a020'); rc(c, x + 1, y + 2, 5, 1, '#fff0a0'); },
  gosa: (c, x, y) => { rc(c, x + 1, y, 2, 1, '#e8436a'); rc(c, x + 4, y, 2, 1, '#e8436a'); rc(c, x, y + 1, 7, 2, '#e8436a'); rc(c, x + 1, y + 3, 5, 1, '#e8436a'); rc(c, x + 3, y + 4, 1, 1, '#e8436a'); },
};

export function makePetmode(A, opts = {}) {
  const MIN = pmStore(), BES = opts.besok?.hem ? opts.besok : null;
  // utan djur börjar man i affären (handlaren hälsar och pekar mot Djurhörnan)
  if (!MIN.djur.length) return { dockskap: true, update() { A.go('petaffar', { forsta: true }); }, draw() {} };
  // 🏠 PÅ BESÖK hos en vän (Carl 2026-12-02: "så man kan ta sitt djur till andras hus"): S är en kopia av vännens hem
  // (js/net/djurhem.js) med mitt djur som gäst. Ingenting där sparas. Mitt djurs behov och färdigheter är samma
  // objekt som hemma; band, ålder och hjärtana jag tjänar förs tillbaka till mitt eget ställe (tillbaka).
  let gast = null, gastMin = null, h0 = 0;
  const S = BES ? (() => {
    const B = PM.franText(JSON.stringify({ v: 1, hjartan: MIN.hjartan, djur: BES.hem.djur.map((q, i) => ({ ...q, id: 'v' + i })), rum: BES.hem.rum }), Date.now(), (sp, br) => !!SPECIES[sp]?.breeds?.some((b) => b.id === br), (id) => !!SAKER[id]);
    gastMin = MIN.djur.find((q) => q.id === opts.med && !SPECIES[q.species]?.vatten) || null;
    if (gastMin) { gastMin.kan = gastMin.kan || {}; gastMin.vanner = gastMin.vanner || {}; gast = { ...gastMin, id: 'g' + gastMin.id, x: 96, y: 176 }; delete gast.kar; delete gast.delad; B.djur.push(gast); }
    h0 = B.hjartan; return B;
  })() : MIN;
  function tillbaka() {
    if (!BES) return;
    if (gast) { gastMin.band = gast.band; gastMin.omsorg = gast.omsorg; gastMin.stage = gast.stage; }
    MIN.hjartan = Math.min(99999, MIN.hjartan + S.hjartan - h0); h0 = S.hjartan; MIN.sedd = Date.now();
  }
  const pmSpara = () => { tillbaka(); pmSparaHem(); };
  if (!S.djur.length) return { dockskap: true, update() { A.go('petmode', {}); }, draw() {} };
  if (!BG) BG = malaRum();
  const TX = T();
  const vw = () => A.W || 384, vh = () => A.H || FH;
  const safe = () => A.view?.safe || { x0: 0, x1: vw(), y0: 0, y1: vh() };
  // 🔍 apprapporten 17 dec (Carls val 15 och 16): djuret var 25×10 punkter i ett tomt rum. Med 1–3 djur går kameran
  // två – och sedan u6 tre – gånger närmare (heltal – grafiken förstoras, ritas inte om, se zoomFor) och följer det valda
  // djuret, så att skålen, hjärtana och sömnen syns. Inreda-läget visar hela rummet som förut. Testrobotarna får det
  // gamla läget utan ?petzoom.
  const DJURDAG = djurdagAktiv(), djurOppen = (S0, vad) => DJURDAG && oppen(S0, vad);   // 🐾 djurets dag (robotarna: ?djurdag)
  const ZOOM_OK = (() => { try { return !navigator.webdriver || new URLSearchParams(location.search).has('petzoom'); } catch { return true; } })();
  let Z = 1, camY = 0, folj = 0;
  const vwW = () => vw() / Z, vhW = () => vh() / Z;
  const V = (x, y) => ({ x: x / Z, y: y / Z + Math.round(camY) });   // skärmens punkt → scenens (före kameran i x)
  let t = 0, cam = 0, lage = 'skota', vald = gast?.id || opts.nytt || S.djur[0].id, kopT = 0, sparT = 0, ladaX = 0, tips = null, synkT = 40, lever = true;
  // 👫 delade djur: hämta den andres version (och skicka min) – nu, var 45:e sekund och strax efter att jag gjort något
  const synka = () => { if (BES) return; delaSynk(A).then((n) => { if (n && lever) { if (!valt()) vald = S.djur[0]?.id; } }).catch(() => {}); };
  const rt = new Map(), flyt = [];
  let tryck = null, dra = null, senast = { x: 190, y: 160, t: 0 };
  const arFisk = (p) => !!SPECIES[p.species]?.vatten;
  const karAv = (u) => S.rum.find((r) => r.u === u) || null;
  const R = (p) => {
    let r = rt.get(p.id);
    if (!r) { r = { akt: 'sitta', anim: 'idle', kvar: 0.5 + Math.random() * 2, tx: null, ty: 0, dir: Math.random() < 0.5 ? 'left' : 'right', sak: 0, bruk: null, lyft: 0, gomd: false, med: null, spel: null, iKar: 0, fx: 0, fy: 8, sx: 0, sy: 0, vid: null, fart: 24 }; rt.set(p.id, r); }
    return r;
  };
  // fiskar utan akvarium (karet plockades bort på annat sätt) får det första som finns
  for (const p of S.djur) if (arFisk(p) && !karAv(p.kar)) { const k = S.rum.find((r) => sakAv(r.id)?.hem === 'akvarium'); if (k) p.kar = k.u; }
  PM.tickStore(S, Date.now());

  // ---------------------------------------------------------------- 🛝 lekplatsen: rörelser, att våga och färdigheter
  // Sakerna med `lek` rör djuret på sitt eget sätt. De med `vaga` är läskiga första gångerna: djuret står bredvid och
  // skakar, och man klappar och peppar det tills modet (r.pepp, 0–100) är fullt – då åker det en gång. Varje åk gör att
  // modet börjar 25 högre nästa gång; efter fyra åk kan djuret det (p.kan[k] ≥ 4) och åker när det självt vill.
  const KAN_MAL = 4, PEPP_STEG = 13;
  const bas = (p, k) => Math.min(100, (p.kan?.[k] || 0) * 25);
  const SKILL = () => ({ gunga: $t('Gunga'), rutsch: $t('Åka rutschkana'), vipp: $t('Gunga gungbräda'), karusell: $t('Åka karusell'), fjader: $t('Rida fjädergunga') });
  function lekRorelse(k, T) {
    if (k === 'gunga') { const a = Math.sin(T * 2.8); return { ox: a * 6, oy: 8 + Math.abs(a) * 2, anim: 'sit', fr: a < -0.35 ? 0 : a > 0.35 ? 2 : 1 }; }
    if (k === 'rutsch') {
      const u = T % 3.6, H = 20;
      if (u < 1.3) return { ox: -12, oy: u / 1.3 * H, anim: 'walk', dir: 'right' };
      if (u < 1.8) return { ox: -9, oy: H, anim: 'sit', dir: 'right' };
      if (u < 2.6) { const f = (u - 1.8) / 0.8; return { ox: -6 + f * 21, oy: H * (1 - f) + 2, anim: 'happy', dir: 'right' }; }
      return { ox: 15 - (u - 2.6) * 27, oy: 0, anim: 'walk', dir: 'left' };
    }
    if (k === 'vipp') { const upp = Math.sin(T * 3.2) > 0; return { ox: -10, oy: upp ? 9 : 3, anim: 'sit', dir: 'right', fr: upp ? 0 : 1 }; }
    if (k === 'karusell') return { ox: Math.cos(T * 2.6) * 8, oy: 5, anim: 'sit', dir: Math.sin(T * 2.6) > 0 ? 'left' : 'right', fr: Math.floor(T * 5) % 2 };
    if (k === 'fjader') { const n = Math.floor(T * 5) % 2; return { ox: -n, oy: 9 - n, anim: 'sit', dir: 'right', fr: n }; }
    if (k === 'fontan') return { ox: 0, oy: 3, anim: 'play', fr: Math.floor(T * 4) % 2 };
    return null;
  }
  // man ber det valda djuret att leka på saken: kan det (eller är saken inte läskig) går det dit och åker, annars blir det rädd
  function be(p, it) {
    const s = it && sakAv(it.id); if (!p || !s?.lek || arFisk(p)) return false;
    const r = R(p);
    if ([...rt.values()].some((q) => q !== r && q.sak === it.u)) { toast($t('Där leker redan någon. Vänta lite.')); return true; }
    nyttVal(p, r); r.akt = 'leka';
    const sida = p.x < it.x ? -1 : 1;
    if (!s.vaga || bas(p, s.lek) >= 100) { r.tx = it.x; r.ty = it.y + 0.4; r.fart = 46; r.vid = { sak: it.u, bruk: s.bruk, anim: 'sit', sek: 9, lyft: 0, lekk: s.lek, modig: !!s.vaga }; }
    else { r.tx = it.x + sida * (s.w / 2 + 9); r.ty = it.y + 1; r.fart = 46; r.vid = { anim: 'idle', sek: 25, lyft: 0, dir: sida < 0 ? 'right' : 'left', vaga: { u: it.u, k: s.lek } }; }
    jag.tx = Math.max(64, r.tx - sida * 18); jag.ty = Math.max(PM.GOLV_Y0 + 4, Math.min(PM.GOLV_Y1, it.y + 3));
    play('click'); return true;
  }
  // klappa och peppa ett rätt djur: modet fylls, figuren och djuret hoppar – är det fullt vågar djuret
  function peppa(p, r) {
    if (!r.radd || !r.vaga) return;
    r.pepp = Math.min(100, r.pepp + PEPP_STEG); r.hopp = 0.55; r.kvar = 25; jag.hopp = 0.55;
    if (Math.hypot(jag.x - p.x, jag.y - p.y) > 40) { jag.tx = p.x + (r.dir === 'left' ? 18 : -18); jag.ty = p.y; }
    p.behov.karlek = Math.min(100, p.behov.karlek + 2);
    flyt.push({ x: p.x, y: p.y - 26, t: 0, txt: $t('HEJA!') });
    if (r.pepp < 100) { play('chirp'); return; }
    const it = karAv(r.vaga.u), s = it && sakAv(it.id); if (!s) { r.kvar = 0; return; }
    play('ok'); r.radd = false; r.tx = it.x; r.ty = it.y + 0.4; r.fart = 40;
    r.vid = { sak: it.u, bruk: s.bruk, anim: 'sit', sek: 9, lyft: 0, lekk: s.lek, modig: true };
  }
  // djuret har åkt klart på något läskigt: ett steg närmare att kunna det
  function vagat(p, r) {
    const k = r.lekk; r.modig = false; if (!k || !SKILL()[k]) return;
    p.kan = p.kan || {}; const n = (p.kan[k] = Math.min(99, (p.kan[k] || 0) + 1));
    S.hjartan += 2; flyt.push({ x: p.x, y: p.y - 22, t: 0, txt: '+2', hj: true });
    if (n === KAN_MAL) { play('fanfare'); toast($t`⭐ ${p.namn} har lärt sig något nytt: ${SKILL()[k]}!`, 'good'); }
    else if (n < KAN_MAL) toast(n === 1 ? $t`🎉 ${p.namn} vågade! Nästa gång är det lite lättare.` : $t`💪 ${p.namn} blir modigare för varje gång.`, 'good');
    pmSpara();
  }
  // 💞 två djur har lekt eller gosat med varandra: vänskapen växer åt båda hållen (petmode-sim.js traffas)
  const VANTX = () => [$t('Främlingar'), $t('Nyfikna på varandra'), TX.band[2], TX.band[3], TX.band[4]];
  const braker = [];   // slagsmålsmoln: { a, b (djurens id), x, y, t, sek }
  const morr = (p) => (p.species === 'katt' ? $t('FRÄS!') : SPECIES[p.species]?.hem === 'fagelbur' ? $t('KRAX!') : $t('GRRR!'));
  // två djur möts (nv = hur väl de kände varandra före mötet): främlingar morrar och kan ryka ihop, nyfikna luktar skyggt
  function mote(p, q, r, rq, nv) {
    if (nv >= 2) { if (Math.random() < 0.5) r.bub = { e: '💛', txt: nv >= 3 ? $t('BÄSTIS!') : $t('KOMPIS!'), t: 2 }; return; }
    r.bruk = rq.bruk = null;
    if (nv === 0) {
      r.anim = rq.anim = 'idle'; r.arg = rq.arg = 2.6; r.kvar = rq.kvar = 2.8;
      r.bub = { e: '💢', txt: morr(p), t: 2.4 }; rq.bub = { e: '💢', txt: morr(q), t: 2.4 };
      if (Math.random() < 0.35 && !braker.length) { const sek = 2.6; braker.push({ a: p.id, b: q.id, x: (p.x + q.x) / 2, y: Math.max(p.y, q.y), t: 0, sek, ljud: 0 }); r.brak = rq.brak = sek; r.kvar = rq.kvar = sek + 1.4; r.bub = rq.bub = null; }
      if (!S.sett.morr) { S.sett.morr = 1; toast($t`💢 ${p.namn} och ${q.namn} känner inte varandra än. Det tar ett tag – lek med en av dem när den andra är nära, så går det fortare.`); }
    } else {
      r.anim = 'think'; rq.anim = 'sit'; r.kvar = rq.kvar = 3;
      r.bub = { e: '👃', txt: $t('VEM ÄR DU?'), t: 2.6 }; rq.bub = { e: '🙈', txt: Math.random() < 0.5 ? $t('HM …') : $t('LUKTAR OKEJ'), t: 2.6 };
    }
  }
  // pixelskiva och slagsmålsmolnet (Carl: "ryka ihop i en boll som i tecknat när djur slåss … fast pixlat")
  const skiva = (ctx, x, y, rad, c) => { ctx.fillStyle = c; for (let dy = -rad; dy <= rad; dy++) { const w = Math.round(Math.sqrt(rad * rad - dy * dy)); ctx.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1); } };
  function ritaBrak(ctx, f, sx) {
    const y = Math.round(f.y) - 14, fr = Math.floor(f.t * 9), a = S.djur.find((d) => d.id === f.a), b = S.djur.find((d) => d.id === f.b);
    // taggarna bakom molnet
    for (let i = 0; i < 12; i++) {
      const v = i / 12 * 6.283 + (fr % 2) * 0.26, L = 24 + ((i * 5 + fr) % 4) * 3;
      for (let k = 8; k < L; k++) { const w = Math.max(1, Math.round(6 * (1 - k / L))); ctx.fillStyle = k > L - 3 ? '#e8402a' : i % 2 ? '#ffd23f' : '#ff9a2a'; ctx.fillRect(Math.round(sx + Math.cos(v) * k * 1.15) - (w >> 1), Math.round(y + Math.sin(v) * k * 0.8) - (w >> 1), w, w); }
    }
    // djuren far runt och sticker ut ur molnet
    const va = f.t * 9;
    if (a) drawPet(ctx, Math.round(sx + Math.cos(va) * 19), Math.round(y + 12 + Math.sin(va) * 10), a, 'jump', t, Math.cos(va) > 0 ? 'left' : 'right');
    if (b) drawPet(ctx, Math.round(sx - Math.cos(va) * 19), Math.round(y + 12 - Math.sin(va) * 10), b, 'jump', t + 0.3, Math.cos(va) > 0 ? 'right' : 'left');
    // molnet: mörk kant, vita bollar, grå skugga
    const B = []; for (let i = 0; i < 10; i++) { const v = i / 10 * 6.283 + hash(i, fr >> 1, 7) * 0.5, d = 0.75 + hash(i, fr >> 1, 11) * 0.35; B.push([sx + Math.cos(v) * 15 * d, y + Math.sin(v) * 10 * d, 5 + Math.round(hash(i, fr >> 1, 3) * 3)]); }
    B.push([sx - 4, y + 1, 9], [sx + 5, y - 1, 8]);
    for (const [x, yy, rad] of B) skiva(ctx, x, yy, rad + 1, '#2a2530');   // (hela molnets kant)
    for (const [x, yy, rad] of B) { skiva(ctx, x, yy, rad, '#8f93a6'); skiva(ctx, x, yy, rad - 1, '#d5d7e2'); skiva(ctx, x - 1, yy - 1, rad - 2, '#ffffff'); }   // (varje boll för sig, så att de syns som bollar)
    // stjärnor som flyger
    for (let i = 0; i < 4; i++) { const v = hash(i, fr, 5) * 6.283, d = 24 + hash(i, fr, 9) * 8, x = Math.round(sx + Math.cos(v) * d), yy = Math.round(y + Math.sin(v) * d * 0.7); ctx.fillStyle = '#fff4a8'; ctx.fillRect(x - 1, yy, 3, 1); ctx.fillRect(x, yy - 1, 1, 3); }
  }
  const vanNyckel = (q) => (BES ? (q === gast ? gastMin.id : 'b:' + String(BES.namn).slice(0, 16) + ':' + q.namn) : q.id);
  function blirVanner(p, q, akt) {
    const poang = akt === 'ihop' ? 3 : akt === 'gosa' ? 2 : 1, n1 = PM.traffas(p, q, vanNyckel(q), poang), n2 = PM.traffas(q, p, vanNyckel(p), poang), niva = Math.max(n1, n2);
    if (PM.vanNiva(p.vanner[vanNyckel(q)].n) >= 2) { flyt.push({ x: (p.x + q.x) / 2, y: Math.min(p.y, q.y) - 20, t: 0, txt: '+1', hj: true }); S.hjartan += 1; }
    if (niva) { play(niva >= 3 ? 'fanfare' : 'pling'); S.hjartan += niva * 3; toast($t`💞 ${p.namn} och ${q.namn} är nu: ${VANTX()[niva]}!`, 'good'); }
  }
  const kompisRader = (p) => {
    const L = PM.basteVan(p).slice(0, 8);
    if (!L.length) return `<p><small>${$t('Inga kompisar än. Djur som bor ihop eller hälsar på varandra leker och gosar, och blir kompisar med tiden.')}</small></p>`;
    return L.map(([k, v]) => { const niva = PM.vanNiva(v.n), hemma = MIN.djur.find((q) => q.id === k); return `<p>${'❤️'.repeat(niva)}${'🤍'.repeat(4 - niva)} <b>${esc(hemma?.namn || v.namn)}</b> <small>${esc(SPECIES[v.art]?.namn || '')} · ${VANTX()[niva]}${k.startsWith('b:') ? ' · ' + esc($t`bor hos ${k.split(':')[1]}`) : ''}</small></p>`; }).join('');
  };
  function visaInfo(p) {
    const N = SKILL(), rader = Object.keys(N).map((k) => { const n = Math.min(KAN_MAL, p.kan?.[k] || 0); return `<p>${n >= KAN_MAL ? '⭐' : n ? '💪' : '▫️'} <b>${N[k]}</b> ${'●'.repeat(n)}${'○'.repeat(KAN_MAL - n)} <small>${n >= KAN_MAL ? $t('Kan det!') : n ? $t('Övar') : $t('Har inte vågat än')}</small></p>`; }).join('');
    openModal(`🐾 ${esc(p.namn)}`, `<p>${esc(SPECIES[p.species]?.namn || '')}</p><h3>${$t('Det här kan jag')}</h3>${rader}<h3>${$t('Mina kompisar')}</h3>${kompisRader(p)}<p><small>${$t('Välj djuret och tryck på en sak från lekplatsen, så går det dit. Är det rädd klappar och peppar du tills modet är fullt.')}</small></p>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
  }

  // ---------------------------------------------------------------- 🚂 tågen
  let banor = [], tagSigNu = null, ralsRutor = new Set();
  let rent = false, fryst = false;   // bilder till App Store: scenen utan knappar och paneler (_debug.rent)
  const jag = { x: 104, y: 168, tx: null, ty: 0, dir: 'down', gar: false, hopp: 0 };   // spelarens figur går dit man trycker
  // vännen som bor här går omkring hemma hos sig
  const vard = BES ? { x: 250, y: 160, tx: null, ty: 0, dir: 'down', gar: false, vila: 2, look: { ...makeLook(() => 0.61), ...(BES.hem.look || {}) } } : null;
  // 🛍️ paket köpta i appens butik lämnas ut här
  function kopIn() { for (const v of pmKopIn(A.kopDjur?.() || [])) { play('fanfare'); toast($t`🎁 ${v.namn}: ${gavoText(v)}`, 'good'); } }
  let jagAker = null;          // { key, i } när man själv åker med ("du kan också åka")
  const jagLook = (A.avatar?.look && Object.keys(A.avatar.look).length ? A.avatar.look : null) || loadAvatar()?.look || makeLook(() => 0.37);
  // vagnen man tryckte på (i skärmens mått): hoppa upp om den är ledig, hoppa av om man redan sitter där
  function tryckTag(x, y) {
    tagKoll(); const cx = Math.round(cam);
    for (const b of banor) {
      if (b.still) continue;
      for (let i = 0; i < b.bilar.length; i++) {
        const c = bilPos(b.key, i); if (!c || Math.abs(x - (c.x - cx)) > 10 || y > c.y + 3 || y < c.y - 30) continue;
        if (jagAker && jagAker.key === b.key && jagAker.i === i) { jagAker = null; play('click'); return true; }
        if ([...rt.values()].some((q) => q.aker && q.aker.key === b.key && q.aker.i === i)) continue;   // (där sitter redan ett djur → tryck gäller djuret)
        jagAker = { key: b.key, i }; play('pling'); toast($t('🚂 Tuut tuut! Tryck på vagnen igen för att hoppa av.'), 'good'); return true;
      }
    }
    return false;
  }
  const tagLage = new Map();   // bana → { s (pixlar in på banan), dir }
  const tagKoll = () => { const sig = tagSig(S); if (sig === tagSigNu) return; tagSigNu = sig; banor = byggBanor(S); ralsRutor = new Set(S.rum.filter((it) => it.id === 'rals').map(ralsNyckel)); };
  // var bil nr i på banan är just nu: { x, y, dir } – null om banan är borta, står still eller om man inreder
  function bilPos(key, i) {
    if (lage !== 'skota') return null;
    const b = banor.find((q) => q.key === key); if (!b || b.still || i >= b.bilar.length) return null;
    const st = tagLage.get(key) || { s: 0, dir: 1 }, q = banPos(b, st.s + (b.bilar.length - 1 - i) * BIL_AVST);
    return { x: q.x, y: q.y + 4, dir: Math.abs(q.dx) < 0.01 ? (st.vant || 'right') : ((st.vant = q.dx * st.dir < 0 ? 'left' : 'right')) };
  }
  function tagTick(dt) {
    tagKoll();
    for (const b of banor) {
      if (b.still) continue;
      let st = tagLage.get(b.key); if (!st) tagLage.set(b.key, st = { s: 0, dir: 1 });
      st.s += TAG_FART * dt * st.dir;
      if (b.sluten) st.s %= b.len;
      else { const max = Math.max(0, b.len - (b.bilar.length - 1) * BIL_AVST); if (st.s >= max) { st.s = max; st.dir = -1; } else if (st.s <= 0) { st.s = 0; st.dir = 1; } }
    }
  }
  // djuret springer ikapp en ledig vagn på banan som saken hör till och hoppar upp. false = inget tåg att åka med
  function tillTag(p, r, it, v) {
    tagKoll();
    const b = banaFor(banor, it); if (!b || b.still) return false;
    const tagna = new Set([...[...rt.values()].map((q) => q.aker || q.vid?.aker), jagAker].filter((a) => a && a.key === b.key).map((a) => a.i));
    const lediga = b.bilar.map((_, i) => i).filter((i) => !tagna.has(i)); if (!lediga.length) return false;
    const i = lediga[Math.floor(Math.random() * lediga.length)], c = bilPos(b.key, i); if (!c) return false;
    r.tx = c.x; r.ty = c.y + 0.3; r.fart = 64;
    r.vid = { anim: 'sit', sek: 10 + Math.random() * 9, lyft: b.bilar[i].id === 'lok' ? 9 : 4, bruk: 'aka', aker: { key: b.key, i } };
    return true;
  }
  function ritaBil(ctx, id, x, y, dir) {
    const s = sakAv(id), cv = sakBild(id); if (!cv) return;
    if (dir === 'left') { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(cv, -(s.w >> 1) - 1, Math.round(y) - s.h - 1); ctx.restore(); }
    else ctx.drawImage(cv, Math.round(x) - (s.w >> 1) - 1, Math.round(y) - s.h - 1);
    if (id === 'lok') { const k = Math.floor(t * 4) % 3, rx = Math.round(x) + (dir === 'left' ? -5 : 4); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(rx - k, Math.round(y) - 17 - k * 2, 2 + (k > 1 ? 1 : 0), 2); if (k) ctx.fillRect(rx + 1 - k * 2, Math.round(y) - 20 - k * 2, 2, 2); }
  }

  // ---------------------------------------------------------------- djurens egna påhitt
  const friaSaker = (p, bruk) => S.rum.filter((it) => { const s = sakAv(it.id); return s && bruk.includes(s.bruk) && !s.vagg && !s.kar && passar(s, p.species) && (!it.i || it.i === p.kar); });
  function tillSak(p, r, it, v) {
    const s = sakAv(it.id), sida = p.x < it.x ? -1 : 1, b = s.bruk;
    if (s.lek) {   // lekplatsen: det djuret kan (eller inte är rädd för) gör det självt, annars tittar det bara längtansfullt
      if (!s.vaga || bas(p, s.lek) >= 100) { r.tx = it.x; r.ty = it.y + 0.4; r.fart = 30; r.vid = { sak: it.u, bruk: s.bruk, anim: 'sit', sek: 8, lyft: 0, lekk: s.lek }; }
      else { r.tx = it.x + sida * (s.w / 2 + 9); r.ty = it.y + 1; r.fart = 26; r.vid = { anim: 'think', sek: 3, lyft: 0, dir: sida < 0 ? 'right' : 'left' }; }
      return;
    }
    if (b === 'aka') { if (tillTag(p, r, it, v)) return; r.tx = it.x + sida * (s.w / 2 + 9); r.ty = it.y + 1; r.fart = 26; r.vid = { anim: 'think', sek: 2.5, lyft: 0, dir: sida < 0 ? 'right' : 'left' }; return; }   // (inget tåg går där: djuret tittar bara)
    const pa = b === 'sova' || b === 'hoppa' || b === 'klattra' || b === 'bada' || (b === 'springa' && (s.form === 'hjul' || s.form === 'lekboll'));
    const inne = b === 'gomma';
    r.tx = pa || inne ? it.x : it.x + sida * (s.w / 2 + 7); r.ty = inne ? it.y - 1 : pa ? it.y + (s.platt ? -Math.round(s.h / 2) : 0.4) : it.y + 1;
    r.fart = v.akt === 'springa' ? 60 : 26;
    r.vid = { sak: it.u, bruk: b, lyft: pa && !s.platt ? (s.topp || (b === 'sova' ? 2 : 3)) : 0, gomd: inne, sek: v.sek * (b === 'sova' ? 1.6 : 1.2),
      anim: { sova: 'sleep', leka: 'play', hoppa: 'jump', springa: 'run', klattra: v.akt === 'sova' ? 'sleep' : 'sit', gomma: v.akt === 'sova' ? 'sleep' : 'sit', bada: 'play', ata: 'eat', dricka: 'eat', pynt: 'think' }[b] || 'idle', dir: pa || inne ? null : (sida < 0 ? 'right' : 'left') };
  }
  function nyttVal(p, r) {
    if (r.modig) vagat(p, r);
    r.sak = 0; r.bruk = null; r.lyft = 0; r.gomd = false; r.med = null; r.vid = null; r.iKar = 0; r.tx = null;
    r.lekk = null; r.ox = 0; r.oy = 0; r.radd = false; r.vaga = null; r.modig = false; r.arg = 0; r.brak = 0;
    if (r.aker) { r.aker = null; p.y = Math.max(PM.GOLV_Y0 + 2, Math.min(PM.GOLV_Y1, p.y + 3)); }
    if (arFisk(p)) { const o = PM.onskan(p); r.akt = o === 'sova' ? 'sova' : 'simma'; r.anim = o === 'sova' ? 'sleep' : 'walk'; r.kvar = 2 + Math.random() * 4; const k = karAv(p.kar), I = k && karInre(sakAv(k.id)); if (I) { r.mx = I.x0 + 7 + Math.random() * (I.x1 - I.x0 - 14); r.my = o === 'sova' ? 3 : 4 + Math.random() * Math.max(2, I.tak - I.golv - 12); } return; }
    const andra = S.djur.filter((q) => q !== p && !arFisk(q) && !R(q).iKar && !R(q).spel);
    const v = PM.valj(p, { andra: andra.length, spelare: Date.now() - senast.t < 15000 }, Math.random);
    r.akt = v.akt; r.anim = v.anim; r.kvar = v.sek; r.fart = v.akt === 'springa' ? 60 : 26;
    if ((v.akt === 'leka' || v.akt === 'gosa') && andra.length) {
      const kar = Math.random() < 0.6 ? PM.basteVan(p).map(([k]) => andra.find((d) => vanNyckel(d) === k)).find(Boolean) : null;
      const q = kar || andra[Math.floor(Math.random() * andra.length)]; r.med = q.id; r.tx = q.x + (p.x < q.x ? -13 : 13); r.ty = q.y; r.fart = 44;
      r.vid = { anim: v.anim, sek: v.sek, lyft: 0, med: q.id }; return;
    }
    if (v.akt === 'folja') { r.tx = senast.x + (Math.random() - 0.5) * 30; r.ty = senast.y + (Math.random() - 0.5) * 12; r.vid = { anim: 'sit', sek: 2, lyft: 0 }; return; }
    // en sak som passar det djuret har lust med
    const bruk = PM.AKT_BRUK[v.akt], chans = { sova: 0.95, tigga: 0.5, vandra: 0.3, tanka: 0.45 }[v.akt] ?? 0.8;
    if (bruk && Math.random() < chans) {
      if (v.akt === 'sova' && p.kar && !arFisk(p) && karAv(p.kar) && Math.random() < 0.6) { const k = karAv(p.kar); r.tx = k.x; r.ty = k.y + 2; r.vid = { anim: 'sleep', sek: v.sek * 1.5, lyft: 0, iKar: k.u, bruk: 'sova' }; return; }
      const L = friaSaker(p, bruk).filter((it) => ![...rt.values()].some((q) => q !== r && q.sak === it.u));
      if (L.length) { L.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)); tillSak(p, r, L[Math.floor(Math.random() * Math.min(3, L.length))], v); return; }
    }
    if (v.akt === 'vandra' || v.akt === 'springa') { r.tx = Math.max(60, Math.min(RW - 20, p.x + (Math.random() - 0.5) * (v.akt === 'springa' ? 320 : 170))); r.ty = PM.GOLV_Y0 + 8 + Math.random() * (PM.GOLV_Y1 - PM.GOLV_Y0 - 12); r.vid = { anim: 'idle', sek: 0.6 + Math.random(), lyft: 0 }; }
    if (v.anim === 'think' && PM.onskan(p)) r.anim = 'sit';
  }
  function uppdatera(p, dt) {
    const r = R(p);
    if (r.dorr) {   // (val 20: det nya djuret väntar bakom dörren tills rutorna är stängda – sedan springer det in)
      if (document.querySelector('#modal:not(.hidden)')) return;
      r.dorr = false; r.tx = jag.x + (jag.x > 60 ? -15 : 15); r.ty = jag.y; r.fart = 72; play('door');
      r.vid = { anim: 'happy', sek: 2.6, dir: r.tx < jag.x ? 'right' : 'left', halsa: true };
    }
    PM.tick(p, dt / 60, { sover: r.anim === 'sleep' });
    if (r.spel) { r.spel.kvar -= dt; if (r.spel.kvar <= 0) { r.spel = null; r.kvar = 0.4; } return; }
    if (arFisk(p)) {
      r.kvar -= dt; if (r.kvar <= 0 || r.mx == null) nyttVal(p, r);
      const dx = (r.mx ?? 0) - r.fx, dy = (r.my ?? 6) - r.fy, fart = r.anim === 'sleep' ? 3 : 11;
      if (Math.abs(dx) > 0.5) { r.fx += Math.sign(dx) * Math.min(Math.abs(dx), fart * dt); r.dir = dx < 0 ? 'left' : 'right'; }
      if (Math.abs(dy) > 0.3) r.fy += Math.sign(dy) * Math.min(Math.abs(dy), fart * 0.5 * dt);
      return;
    }
    if (r.tx != null && r.vid?.aker) { const c = bilPos(r.vid.aker.key, r.vid.aker.i); if (!c) { r.tx = null; r.vid = null; r.kvar = 0; return; } r.tx = c.x; r.ty = c.y + 0.3; }   // (vagnen rullar – sikta om)
    if (r.tx == null && r.aker) {
      const c = bilPos(r.aker.key, r.aker.i);
      if (!c) { r.kvar = 0; } else { p.x = c.x; p.y = c.y + 0.3; r.dir = c.dir; r.anim = 'sit'; }
    }
    if (r.tx != null) {
      if (r.med) { const q = S.djur.find((d) => d.id === r.med); if (!q) { r.tx = null; r.kvar = 0; return; } r.tx = q.x + (p.x < q.x ? -13 : 13); r.ty = q.y; }
      const dx = r.tx - p.x, dy = r.ty - p.y, d = Math.hypot(dx, dy), steg = r.fart * dt;
      if (d <= steg + 0.5) {
        p.x = r.tx; p.y = r.ty; r.tx = null;
        const v = r.vid || { anim: 'idle', sek: 1, lyft: 0 };
        r.anim = v.anim; r.kvar = v.sek; r.lyft = v.lyft || 0; r.gomd = !!v.gomd; r.sak = v.sak || 0; r.bruk = v.bruk || null; r.iKar = v.iKar || 0; if (v.dir) r.dir = v.dir; r.aker = v.aker || null; if (r.aker) play('pling');
        r.lekk = v.lekk || null; r.lekT = 0; r.modig = !!v.modig; r.vaga = v.vaga || null;
        if (v.mittBad && (!BES || p === gast)) { flyt.push({ x: p.x, y: p.y - 20, t: 0, txt: '♥', hj: true }); djurdagGjort('bad'); }
        if (v.halsa) { r.fart = 24; r.vid = null; r.hopp = 1.1; jag.hopp = 0.55; jag.dir = r.dir === 'right' ? 'left' : 'right'; flyt.push({ x: p.x, y: p.y - 22, t: 0, txt: '♥', hj: true }); play('chirp'); }
        if (r.vaga) { r.radd = true; r.pepp = bas(p, r.vaga.k); if (!S.sett.radd) { S.sett.radd = 1; toast($t`😨 ${p.namn} är rädd. Klappa och peppa, så vågar ${p.namn} snart!`); } }
        if (v.med) { const q = S.djur.find((x) => x.id === v.med), rq = q && R(q); if (rq && !rq.spel) { const nv = PM.vanNiva(p.vanner?.[vanNyckel(q)]?.n || 0); blirVanner(p, q, r.akt); rq.tx = null; rq.anim = v.anim; rq.kvar = v.sek; rq.akt = r.akt; rq.lyft = 0; rq.gomd = false; rq.sak = 0; rq.iKar = 0; rq.dir = q.x < p.x ? 'right' : 'left'; r.dir = q.x < p.x ? 'left' : 'right'; r.bruk = rq.bruk = r.akt === 'gosa' ? 'gomma' : 'leka'; mote(p, q, r, rq, nv); } }
      } else {
        p.x += dx / d * steg; p.y += dy / d * steg;
        if (r.vid?.prom) promSteg(steg);
        r.dir = Math.abs(dy) > Math.abs(dx) * 1.6 ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right');
        r.anim = r.fart > 40 ? 'run' : 'walk';
      }
      return;
    }
    if (r.lekk) { r.lekT += dt; const m = karAv(r.sak) && lekRorelse(r.lekk, r.lekT); if (!m) r.kvar = 0; else { r.ox = m.ox; r.oy = m.oy; r.anim = m.anim; if (m.dir) r.dir = m.dir; r.lekFr = m.fr || 0; } }
    if (r.radd) r.anim = r.hopp > 0 ? 'jump' : 'idle';
    if (r.hopp > 0) r.hopp -= dt;
    if (r.bub) { r.bub.t -= dt; if (r.bub.t <= 0) r.bub = null; }
    if (r.arg > 0) r.arg -= dt;
    if (r.brak > 0) { r.brak -= dt; if (r.brak <= 0) { r.brak = 0; r.arg = 0; r.hopp = 0.5; r.anim = 'sit'; r.bub = { e: '💫', txt: $t('OJ!'), t: 1.6 }; } }
    if (r.bruk) PM.anvand(p, r.bruk, dt / 60);
    r.kvar -= dt;
    if (r.kvar <= 0) nyttVal(p, r);
  }

  // ---------------------------------------------------------------- det man gör med djuret
  const valt = () => S.djur.find((p) => p.id === vald) || (S.djur[0] ? S.djur.find((p) => p.id === (vald = S.djur[0].id)) : null);   // (val 15: alltid ett valt djur)
  function gor(h) {
    const p = valt(); if (!p) { toast($t('🐾 Tryck på ett djur först.')); return; }
    if ((h === 'klappa' || h === 'gosa' || h === 'krama') && R(p).radd) { peppa(p, R(p)); return; }   // (ett rätt djur peppar man)
    const res = PM.gor(S, p, h, Date.now()), r = R(p);
    if (!res.ok) {
      play('miss');
      toast(res.vantar ? $t`⏳ ${p.namn} vill vänta ${res.vantar} s till.` : res.matt ? $t`😋 ${p.namn} är mätt och belåten.` : res.trott ? $t`😴 ${p.namn} är för trött för att leka. Natta hen först.` : $t('Det gick inte just nu.'));
      return;
    }
    const sek = h === 'natta' ? 7 : h === 'leka' ? 3.6 : 2.6;
    r.spel = { anim: res.anim, kvar: sek, h, prop: h === 'mata' ? 'skal_mat' : h === 'vattna' ? 'skal_vatten' : h === 'godis' ? 'ben' : h === 'leka' ? (lekSak(p) || 'boll_rod') : null };
    r.tx = null; r.gomd = false; if (r.iKar && h !== 'natta') { r.iKar = 0; r.lyft = 0; } if (!arFisk(p) && h !== 'natta') { r.lyft = 0; r.sak = 0; }
    flyt.push({ x: p.x, y: p.y - 22, t: 0, txt: '+' + res.hjartan, hj: true });
    if (p.delad) { delaAndrad(p); synkT = Math.max(synkT, 40); }
    play(res.niva ? 'fanfare' : res.traff ? 'pling' : h === 'mata' || h === 'godis' ? 'ok' : 'chirp');
    if (res.niva) toast($t`💞 Bandet med ${p.namn} har vuxit: ${TX.band[res.niva]}!`, 'good');
    else if (res.vaxte) toast($t`🎂 ${p.namn} har vuxit och är nu ${SPECIES[p.species][res.vaxte]}.`, 'good');
    else if (res.blygt) toast($t`🙈 ${p.namn} är blyg än. Klappa försiktigt tills ni känner varandra.`);
    else if (res.traff) toast($t`💭 Precis det ${p.namn} önskade sig!`, 'good');
    else if (res.gillar && Math.random() < 0.4) toast($t`😊 ${p.namn} tycker extra mycket om det där.`);
    if (!BES || p === gast) { if (res.traff) djurdagGjort('onskan'); if (h === 'mata') djurdagGjort('mata'); }   // 🐾 djurets dag
    // leker man med ett djur när ett annat är nära lär de känna varandra fortare
    if (h === 'leka' && !arFisk(p)) {
      const q = S.djur.filter((d) => d !== p && !arFisk(d) && !R(d).iKar && Math.hypot(d.x - p.x, d.y - p.y) < 80).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (q) { blirVanner(p, q, 'ihop'); R(q).bub = { e: '🎾', txt: $t('FÅR JAG VARA MED?'), t: 2.2 }; if (!S.sett.ihop) { S.sett.ihop = 1; toast($t('🎾 När du leker med ett djur och ett annat är nära lär de känna varandra fortare.')); } }
    }
    // 🔥 sviten: dagens första omsorg räknas (också när man är på besök)
    if (BES) tillbaka();
    const st = PM.streakTick(MIN, pmNu());
    if (st) {
      if (BES) { S.hjartan = MIN.hjartan; h0 = S.hjartan; }
      flyt.push({ x: p.x, y: p.y - 34, t: 0, txt: '+' + st.hjartan, hj: true });
      if (st.raddad) setTimeout(() => toast($t`🧊 Frysskyddet räddade din svit! 🔥 ${st.n} dagar i rad.`, 'good'), 1200);
      toast(st.gava ? $t`🔥 ${st.n} dagar i rad! Du får ${st.hjartan} hjärtan och en present: ${sakAv(st.gava)?.namn || ''}.` : st.n > 1 ? $t`🔥 ${st.n} dagar i rad! Du får ${st.hjartan} hjärtan.` : $t`🔥 Dagens omsorg är räknad: ${st.hjartan} hjärtan. Kom tillbaka i morgon så växer sviten!`, 'good');
      if (st.n >= 2) setTimeout(() => { if (lever) fragaNotiser(A); }, 2500);   // (appen: vill du ha notiser om hur djuren mår?)
    }
    pmSpara();
  }
  // 🐾 djurets dag (apprapporten s2): 🛁 välj djuret och tryck på ett bad → det går dit och badar
  function bada(p, it) {
    const s = sakAv(it.id); if (!p || !s || arFisk(p)) return false;
    if (!passar(s, p.species)) { toast($t`${p.namn} vill inte bada där.`); play('miss'); return true; }
    const r = R(p);
    if ([...rt.values()].some((q) => q !== r && q.sak === it.u)) { toast($t('Där leker redan någon. Vänta lite.')); return true; }
    nyttVal(p, r); tillSak(p, r, it, { akt: 'vandra', sek: 5 }); r.fart = 46; if (r.vid) r.vid.mittBad = true;
    play('click'); return true;
  }
  // 🦮 promenaden: medan önskan är öppen följer djuret med när figuren går i rummet
  function foljMed(p, x, y) {
    if (!p || arFisk(p)) return;
    const r = R(p); if (r.spel || r.radd || r.aker || r.dorr || r.brak > 0) return;
    nyttVal(p, r);
    const sida = x < p.x ? 1 : -1;   // (djuret stannar bredvid figuren, på sidan det kom från)
    r.tx = Math.max(60, Math.min(RW - 20, x + sida * 15)); r.ty = Math.max(PM.GOLV_Y0 + 4, Math.min(PM.GOLV_Y1, y)); r.fart = 72;
    r.vid = { anim: 'happy', sek: 1.8, lyft: 0, dir: sida > 0 ? 'left' : 'right', prom: true };
    if (!MIN.sett.prom) { MIN.sett.prom = 1; toast($t`🦮 ${p.namn} följer med på promenaden! Gå omkring i rummet.`, 'good'); }
  }
  function promSteg(d) {
    if (BES || !djurOppen(MIN, 'promenad')) return;
    const D = djurDagens(MIN); D.prom = (D.prom || 0) + d;
    if (D.prom >= PROM_MAL) djurdagGjort('promenad');
  }
  const lekSak = (p) => { const L = [...Object.keys(S.saker), ...S.rum.map((q) => q.id)].filter((id) => { const s = sakAv(id); return s && s.bruk === 'leka' && s.w <= 16 && passar(s, p.species); }); return L.length ? L[Math.floor(Math.random() * L.length)] : null; };
  function visaIntro() {
    if (S.sett.intro) return; S.sett.intro = 1; pmSpara();
    openModal($t('🐾 Välkommen hem!'), `<p>${$t('Tryck på ditt djur för att välja det. Knapparna längst ner är det du kan göra: mata, ge vatten, klappa, gosa, krama, leka och natta.')}</p>
      <p>${$t('Tankebubblan visar vad djuret önskar sig. Gör du just det växer bandet mellan er snabbast.')}</p>
      <p>${$t('Varje gång du sköter om ditt djur får du hjärtan. För dem köper du leksaker, möbler och fler djur i affären.')}</p>`, [{ label: $t('Jag förstår'), cls: 'btn-go', onClick: closeModal }]);
  }

  // ---------------------------------------------------------------- inreda
  const ladan = () => Object.keys(S.saker).filter((id) => S.saker[id] > 0 && SAKER[id]);
  const karVid = (wx, wy, hem) => S.rum.find((k) => { const s = sakAv(k.id); return s?.kar && (!hem || s.hem === hem) && Math.abs(wx - k.x) <= s.w / 2 && wy <= k.y + 2 && wy >= k.y - s.h - 2; }) || null;
  // var en sak får stå: { x, y, i } eller { fel }
  function platsFor(s, wx, wy) {
    if (s.i) {
      const k = karVid(wx, wy, s.i === 'V' ? 'akvarium' : null) || (s.i !== 'V' ? karVid(wx, wy, 'terrarium') : null);
      if (k && (s.i !== 'VT' || ['akvarium', 'terrarium'].includes(sakAv(k.id).hem)) && (s.i !== 'V' || sakAv(k.id).hem === 'akvarium')) { const I = karInre(sakAv(k.id)); return { x: Math.round(Math.max(k.x + I.x0 + s.w / 2, Math.min(k.x + I.x1 - s.w / 2, wx))), y: k.y, i: k.u }; }
      if (s.i === 'V') return { fel: $t('🐠 Den här ska stå i ett akvarium. Dra den dit.') };
    }
    if (s.id === 'rals') return ralsSnap(wx, wy);
    if (TAGBILAR.has(s.id)) { tagKoll(); const q = snapTillBana(banor, wx, wy); if (q) return q; }
    if (s.vagg) return { x: Math.round(Math.max(60 + s.w / 2, Math.min(RW - 6 - s.w / 2, wx))), y: Math.round(Math.max(s.h + 14, Math.min(VAGG - 26, wy))) };
    return { x: Math.round(Math.max(58 + s.w / 2, Math.min(RW - 6 - s.w / 2, wx))), y: Math.round(Math.max(PM.GOLV_Y0 + (s.kar ? 6 : 0), Math.min(PM.GOLV_Y1, wy))) };
  }
  const sakY = (it) => { if (!it.i) return it.y; const k = karAv(it.i); return k ? k.y - karInre(sakAv(k.id)).golv : it.y; };
  function sakVid(wx, wy) {
    const L = [...S.rum].sort((a, b) => (a.i ? 1 : 0) - (b.i ? 1 : 0) || (sakAv(a.id).platt ? 0 : 1) - (sakAv(b.id).platt ? 0 : 1) || a.y - b.y).reverse();
    return L.find((it) => { const s = sakAv(it.id), y = sakY(it); return Math.abs(wx - it.x) <= Math.max(s.w / 2, 5) && wy <= y + 2 && wy >= y - Math.max(s.h, 7) - 1; }) || null;
  }
  function flytta(it, pos) {
    const dx = pos.x - it.x, dy = pos.y - it.y;
    for (const q of S.rum) if (q.i === it.u) { q.x += dx; q.y = pos.y; }
    for (const p of S.djur) if (p.kar === it.u) { p.x += dx; p.y += dy; }
    it.x = pos.x; it.y = pos.y; if (pos.i) it.i = pos.i; else delete it.i;
  }
  function tillLadan(it) {
    if (S.djur.some((p) => p.kar === it.u)) { toast($t('🏠 Någon bor där. Det hemmet får stå kvar.')); play('miss'); return false; }
    PM.plocka(S, it.u); for (const r of rt.values()) if (r.sak === it.u) { r.sak = 0; r.lyft = 0; r.gomd = false; r.kvar = 0; }
    play('box'); pmSpara(); return true;
  }

  // ---------------------------------------------------------------- knapparna
  function ytor() {
    const sf = safe(), y = (sf.y0 || 0) + 2, w = vw(), yb = (sf.y1 || vh());
    const Y = { meny: { x: sf.x0 + 2, y, w: 18, h: 16 }, affar: { x: sf.x0 + 22, y, w: 18, h: 16 }, inreda: { x: sf.x0 + 42, y, w: 18, h: 16 }, dela: { x: sf.x0 + 62, y, w: 18, h: 16 }, hj: { x: sf.x1 - 44, y, w: 42, h: 16 }, handl: [], lada: null, kort: null, djur: [] };
    if (BES) { Y.affar = Y.inreda = Y.dela = null; Y.bes = { x: sf.x0 + 2, y: y + 18 }; }
    else { Y.streak = { x: sf.x1 - 44, y: y + 18, w: 22, h: 14 }; Y.besok = { x: sf.x1 - 44, y: y + 34, w: 22, h: 16 }; if (PM.julLage(pmNu())) Y.jul = { x: sf.x1 - 44, y: y + 52, w: 22, h: 16 }; }
    if (lage === 'skota') {
      // 🏷️ u6: ikon med ordet under – knappen är så bred som det längsta ordet på spelarens språk (minst 24, och alla
      // åtta får plats i bredd), och 26 hög i stället för 18
      const lw = Math.max(...HANDL.map(([h]) => textW(SMALL, TX.etik[h]))), ledigt = Math.floor((sf.x1 - sf.x0 - 4) / HANDL.length);
      const bw = Math.max(Math.min(24, ledigt), Math.min(ledigt, lw + 6)), x0 = Math.round((sf.x0 + sf.x1) / 2 - HANDL.length * bw / 2);
      Y.handl = HANDL.map(([h, ikon], i) => ({ h, ikon, etikett: TX.etik[h], r: { x: x0 + i * bw, y: yb - HANDL_H - 2, w: bw - 1, h: HANDL_H } }));
      if (valt()) Y.kort = { x: sf.x0 + 84, y, w: 124, h: 47 };   // (bredvid knapparna, så att dörren till affären syns)
      if (!BES && DJURDAG) Y.dag = { x: sf.x0 + 84, y: y + 49, w: 70, h: 14 };   // 🐾 djurets dag: de tre önskningarna under kortet
      if (!BES && valt()) Y.ut = { x: sf.x0 + 62, y: y + 18, w: 18, h: 16 };   // 🦮 följ med ut (under 👫)
      // djurväljaren till höger: ett litet ansikte per djur
      S.djur.forEach((p, i) => Y.djur.push({ id: p.id, r: { x: sf.x1 - 20, y: y + 19 + i * 15, w: 18, h: 14 } }));
    } else Y.lada = { x: sf.x0, y: yb - LADA_H, w: sf.x1 - sf.x0, h: LADA_H };
    return Y;
  }
  const byt = () => { if (BES) return; lage = lage === 'skota' ? 'inreda' : 'skota'; play('click'); dra = null; if (lage === 'inreda' && !ladan().length && !S.rum.length) toast($t('🧺 Lådan är tom. Köp leksaker och möbler i affären.')); };
  const tillAffaren = () => { play('door'); pmSpara(); A.go('petaffar', {}); };
  const lamna = () => { pmSpara(); if (BES) { play('door'); A.go('petmode', {}); } else A.leavePetmode?.(); };
  // 🦮 SAMMA DJUR I BÅDA LÄGENA (apprapporten, förslag s4): det valda djuret följer med i koppel när man går ut i
  // stadsspelet – i staden, till Tassbacken och hem till vänner (js/pets/koppel.js). Ett djur åt gången.
  function koppelKnapp(p) {
    if (!p) return;
    const u = ytor().ut; if (u) tips = { txt: $t('Följ med ut'), x: u.x + 9, y: u.y + 18, t: 0 };
    if (!kanGaUt(p)) { play('miss'); toast($t`🏠 ${p.namn} trivs bäst hemma. Fiskar och fåglar följer inte med ut.`); return; }
    if (S.ute === p.id) { koppelSatt(null); play('click'); toast($t`🏠 ${p.namn} stannar hemma.`); return; }
    koppelSatt(p.id); play('ok');
    toast($t`🦮 ${p.namn} följer med dig ut i staden, till Tassbacken och hem till vänner.`, 'good');
  }
  const medDjur = () => { const pv = valt(); return pv && !arFisk(pv) ? pv : S.djur.find((q) => !arFisk(q)) || null; };

  function ner(x, y) {
    const Y = ytor();
    if (traff(Y.meny, x, y)) { play('click'); lamna(); return; }
    if (traff(Y.streak, x, y)) { play('click'); visaStreak(); return; }
    if (traff(Y.besok, x, y)) { play('click'); const m = medDjur(); visaBesok(A, m, (b) => { pmSpara(); A.go('petmode', { besok: b, med: m?.id }); }); return; }
    if (traff(Y.jul, x, y)) { play('click'); visaJul(); return; }
    if (traff(Y.affar, x, y)) { tillAffaren(); return; }
    if (traff(Y.inreda, x, y)) { byt(); return; }
    if (lage === 'skota' && traff(Y.kort, x, y) && valt()) { play('click'); visaInfo(valt()); return; }
    if (lage === 'skota' && traff(Y.dag, x, y)) { play('click'); visaDjurdag(); return; }
    if (traff(Y.dela, x, y)) { play('click'); oppnaDela(A, valt(), (ny) => { if (ny) vald = ny.id; }); return; }
    if (traff(Y.ut, x, y)) { koppelKnapp(valt()); return; }
    if (traff(Y.hj, x, y) && hjTryck(A, 'pet_hjartan')) return;   // ❤️-saldot → Butikens hjärtan (bara i appen)
    for (const b of Y.handl) if (traff(b.r, x, y)) { gor(b.h); tips = { txt: TX.handl[b.h], x: b.r.x + b.r.w / 2, y: b.r.y - 9, t: 0 }; return; }
    for (const d of Y.djur) if (traff(d.r, x, y)) { vald = d.id; play('click'); const p = valt(); if (p) cam = Math.max(0, Math.min(RW - vwW(), p.x - vwW() / 2)); return; }
    if (Y.lada && traff(Y.lada, x, y)) {
      const L = ladan(), i = Math.floor((x - Y.lada.x - 4 + ladaX) / 36);
      if (L[i]) { dra = { ny: L[i], x, y, x0: x, y0: y }; play('click'); } else tryck = { x, y, lada: true, ladaX };
      return;
    }
    const wx = V(x, y).x + cam;
    if (lage === 'inreda') { const it = sakVid(wx, y); if (it) { dra = { it, x, y, x0: x, y0: y, ox: it.x - wx, oy: it.y - y }; return; } }
    tryck = { x, y, cam, flyttat: false };
  }
  function flyttaPek(x, y) {
    if (dra) { dra.x = x; dra.y = y; return; }
    if (!tryck) return;
    if (tryck.lada) { ladaX = Math.max(0, Math.min(Math.max(0, ladan().length * 36 - vw() + 20), tryck.ladaX - (x - tryck.x))); return; }
    if (Math.abs(x - tryck.x) > 4) tryck.flyttat = true;
    if (tryck.flyttat) { cam = Math.max(0, Math.min(RW - vwW(), tryck.cam - (x - tryck.x) / Z)); folj = 3; }   // (man drar själv: kameran följer inte djuret på 3 s)
  }
  function upp(x, y) {
    const Y = ytor();
    if (dra) {
      const d = dra; dra = null;
      const overLada = Y.lada && y >= Y.lada.y, wx = x + cam;
      if (d.ny) {
        if (overLada) return;
        const s = sakAv(d.ny), pos = platsFor(s, wx, y + (s.vagg ? s.h / 2 : 0));
        if (pos.fel) { toast(pos.fel); play('miss'); return; }
        if (PM.stall(S, d.ny, pos.x, pos.y, pos.i || 0)) { play('knock'); pmSpara(); } else toast($t('Det får inte plats fler saker i rummet.'));
        return;
      }
      if (Math.hypot(x - d.x0, y - d.y0) < 3) { const s = sakAv(d.it.id); openModal(esc(s.namn), `<p>${$t('Dra saken dit du vill ha den, eller lägg tillbaka den i lådan.')}</p>`, [{ label: $t('🧺 Lägg i lådan'), onClick: () => { tillLadan(d.it); closeModal(); } }, { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]); return; }
      if (overLada) { tillLadan(d.it); return; }
      const s = sakAv(d.it.id), pos = platsFor(s, wx + d.ox, y + d.oy);
      if (pos.fel) { toast(pos.fel); play('miss'); return; }
      flytta(d.it, pos); play('knock'); pmSpara();
      return;
    }
    const tr = tryck; tryck = null;
    if (!tr || tr.lada || tr.flyttat) return;
    ({ x, y } = V(x, y));   // (resten räknar i scenens punkter – med zoomen är skärmen en förstoring)
    const wx = x + cam;
    if (wx < 54 && y > 30 && y < VAGG + 12) { tillAffaren(); return; }
    if (lage !== 'skota') return;
    if (tryckTag(x, y)) return;
    // ett djur? (det som står längst fram först)
    const L = S.djur.map((p) => ({ p, r: R(p) })).sort((a, b) => b.r.sy - a.r.sy);
    const hit = L.find(({ p, r }) => { const sz = petSize(p); return Math.abs(x - r.sx) <= Math.max(8, sz.w / 2 + 2) && y <= r.sy + 3 && y >= r.sy - Math.max(12, sz.h) - 2; });
    if (hit) { const rh = R(hit.p); if (rh.radd) { vald = hit.p.id; peppa(hit.p, rh); } else if (vald === hit.p.id) gor('klappa'); else { vald = hit.p.id; play('chirp'); } return; }
    { const it = sakVid(wx, y), pv = valt(); if (it && sakAv(it.id).lek && pv && be(pv, it)) return; if (DJURDAG && it && sakAv(it.id).bruk === 'bada' && pv && bada(pv, it)) return; }
    if (y > VAGG) { jag.tx = Math.max(64, wx); jag.ty = Math.max(PM.GOLV_Y0 + 4, Math.min(PM.GOLV_Y1, y)); senast = { x: wx, y: Math.max(PM.GOLV_Y0, Math.min(PM.GOLV_Y1, y)), t: Date.now() }; flyt.push({ x: wx, y, t: 0, ring: true }); if (!BES && djurOppen(MIN, 'promenad')) foljMed(medDjur(), jag.tx, jag.ty); }
  }

  // ---------------------------------------------------------------- rita
  function ritaDjur(ctx, p, sx, sy) {
    const r = R(p), sp = r.spel, anim = sp ? sp.anim : r.anim, sz = petSize(p), dir = r.dir;
    r.sx = sx; r.sy = sy;
    if (p.id === vald && lage === 'skota') { ctx.fillStyle = 'rgba(255,210,63,.85)'; const w = Math.max(10, sz.w); ctx.fillRect(Math.round(sx - w / 2), Math.round(sy) + 1, w, 1); ctx.fillRect(Math.round(sx - w / 2) - 1, Math.round(sy), 1, 1); ctx.fillRect(Math.round(sx + w / 2), Math.round(sy), 1, 1); }
    if (sp?.prop) { const fram = dir === 'left' ? -1 : 1; if (sp.h === 'leka') drawSakHel(ctx, sp.prop, sx + fram * (sz.w / 2 + 5), sy - Math.abs(Math.sin(t * 7)) * 7, 0); else drawSakHel(ctx, sp.prop, sx + fram * (sz.w / 2 + 6), sy + 1, 0); }
    drawPet(ctx, sx, sy, p, anim, t + (p.fodd % 7), dir);
    const o = PM.onskan(p);
    if (o && !sp && anim !== 'sleep' && !r.gomd) drawTanke(ctx, sx + (dir === 'left' ? -6 : 6), sy - sz.h - 1, t + (p.fodd % 5), IKON[o]);
  }
  function rita(ctx) {
    ctx.setTransform(A.pxs * Z, 0, 0, A.pxs * Z, 0, -Math.round(camY) * A.pxs * Z); ctx.imageSmoothingEnabled = false;
    const w = vw(), cx = Math.round(cam), f = Math.floor(t * 5);
    ctx.drawImage(BG, -cx, 0);
    const anvands = new Set([...rt.values()].filter((r) => r.sak && r.tx == null).map((r) => r.sak));
    const lekare = new Map(); for (const q of rt.values()) if (q.lekk && q.sak && q.tx == null) lekare.set(q.sak, q);
    const bild = (it) => { const s = sakAv(it.id); if (s.lek) { const q = lekare.get(it.u); return q ? (q.lekFr || 0) : s.lek === 'fontan' ? f % s.fr : s.lek === 'gunga' ? 1 : 0; } return s.fr > 1 ? ((s.form === 'hjul' || s.form === 'lekboll') ? (anvands.has(it.u) ? Math.floor(t * 12) : 0) : f) : 0; };
    tagKoll();
    const ralsMask = (it) => { const [gx, gy] = ralsNyckel(it).split(',').map(Number); return (ralsRutor.has(gx + ',' + (gy - 1)) ? 1 : 0) | (ralsRutor.has((gx + 1) + ',' + gy) ? 2 : 0) | (ralsRutor.has(gx + ',' + (gy + 1)) ? 4 : 0) | (ralsRutor.has((gx - 1) + ',' + gy) ? 8 : 0); };
    const synlig = (it) => it.x - cx > -60 && it.x - cx < w + 60 && !(dra?.it === it);
    for (const it of S.rum) if (sakAv(it.id).vagg && synlig(it)) drawSak(ctx, it.id, it.x - cx, it.y, 0);
    for (const it of S.rum.filter((q) => sakAv(q.id).platt && !q.i).sort((a, b) => a.y - b.y)) if (synlig(it)) { if (it.id === 'rals') ctx.drawImage(ralsBild(ralsMask(it)), it.x - cx - RALS_W / 2, it.y - RALS_H); else drawSak(ctx, it.id, it.x - cx, it.y, bild(it)); }
    // allt som står på golvet, längst bak först; kar ritas med innehåll mellan sina två lager
    const L = [], paTag = new Set();
    if (!jagAker) L.push({ y: jag.y, gubbe: true });
    if (vard) L.push({ y: vard.y, vard: true });
    for (const f of braker) L.push({ y: f.y + 1, brak: f });
    if (lage === 'skota') for (const b of banor) if (!b.still) b.bilar.forEach((c, i) => { if (c.u) paTag.add(c.u); const q = bilPos(b.key, i); if (q && q.x - cx > -30 && q.x - cx < w + 30) L.push({ y: q.y, bil: c.id, q, jag: !!jagAker && jagAker.key === b.key && jagAker.i === i }); });
    if (jagAker && !bilPos(jagAker.key, jagAker.i)) jagAker = null;
    for (const it of S.rum) { const s = sakAv(it.id); if (!s.vagg && !s.platt && !it.i && synlig(it) && !paTag.has(it.u)) L.push({ y: it.y, it }); }
    for (const p of S.djur) { const r = R(p); if (arFisk(p) || r.iKar || r.brak > 0 || r.dorr) continue; L.push({ y: p.y + (r.gomd ? -0.6 : r.lyft ? 0.5 : 0), p }); }
    L.sort((a, b) => a.y - b.y);
    for (const q of L) {
      if (q.p) { const rr = R(q.p); ritaDjur(ctx, q.p, q.p.x - cx + (rr.ox || 0) + ((rr.radd || rr.arg > 0) && !(rr.hopp > 0) ? Math.round(Math.sin(t * 38)) : 0), q.p.y - rr.lyft - (rr.oy || 0) - (rr.hopp > 0 ? Math.abs(Math.sin(rr.hopp * 11)) * 5 : 0)); continue; }
      if (q.brak) { ritaBrak(ctx, q.brak, Math.round(q.brak.x - cx)); continue; }
      if (q.vard) { const vx = Math.round(vard.x - cx), vy = Math.round(vard.y), nm = String(BES.namn).toUpperCase().slice(0, 12), nw = textW(SMALL, nm); drawPerson(ctx, vx, vy, vard.look, vard.dir, vard.gar ? (Math.floor(t * 7) % 2 ? 1 : 2) : 0); rc(ctx, vx - (nw >> 1) - 2, vy - 42, nw + 4, 8, 'rgba(23,21,26,.75)'); ctxText(ctx, SMALL, nm, vx - (nw >> 1), vy - 41, '#9ad8ff'); continue; }
      if (q.gubbe) { drawPerson(ctx, Math.round(jag.x - cx), Math.round(jag.y - (jag.hopp > 0 ? Math.abs(Math.sin(jag.hopp * 11)) * 6 : 0)), jagLook, jag.dir, jag.hopp > 0 ? 11 : jag.gar ? (Math.floor(t * 9) % 2 ? 1 : 2) : 0); continue; }
      if (q.bil) { ritaBil(ctx, q.bil, q.q.x - cx, q.q.y, q.q.dir); if (q.jag) drawPerson(ctx, Math.round(q.q.x - cx), Math.round(q.q.y) - (q.bil === 'lok' ? 9 : 4), jagLook, q.q.dir, 0); continue; }
      const it = q.it, s = sakAv(it.id);
      if (!s.kar) { drawSak(ctx, it.id, it.x - cx, it.y, bild(it)); continue; }
      const I = karInre(s), gy = it.y - I.golv;
      drawSak(ctx, it.id, it.x - cx, it.y, 0, 'bak');
      for (const k of S.rum.filter((c) => c.i === it.u && dra?.it !== c).sort((a, b) => sakAv(b.id).h - sakAv(a.id).h)) drawSak(ctx, k.id, k.x - cx, gy, f);
      for (const p of S.djur) { const r = R(p); if (p.kar !== it.u || !(arFisk(p) || r.iKar === it.u)) continue; if (arFisk(p)) ritaDjur(ctx, p, it.x + r.fx - cx, gy - r.fy); else ritaDjur(ctx, p, it.x - cx, gy); }
      drawSak(ctx, it.id, it.x - cx, it.y, 0, 'fram');
    }
    // pratbubblor: vad djuren tänker om varandra
    for (const p of S.djur) {
      const r = R(p), b = r.bub; if (!b || r.brak > 0 || r.radd || arFisk(p) || r.iKar) continue;
      const sx = Math.round(p.x - cx + (r.ox || 0)), topp = Math.round(p.y - r.lyft - (r.oy || 0)) - petSize(p).h - 4, bw = textW(SMALL, b.txt) + 17, bx = Math.max(1, sx - (bw >> 1));
      ctx.globalAlpha = Math.min(1, b.t * 3);
      ctx.fillStyle = '#2a2530'; ctx.fillRect(bx - 1, topp - 14, bw + 2, 13); ctx.fillStyle = '#fffdf4'; ctx.fillRect(bx, topp - 13, bw, 11); ctx.fillRect(sx - 1, topp - 2, 3, 2);
      emo(ctx, b.e, bx + 2, topp - 12, 8); ctxText(ctx, SMALL, b.txt, bx + 13, topp - 10, '#2a2530');
      ctx.globalAlpha = 1;
    }
    // rädda djur: pratbubblan, modmätaren (fem rutor) och handen som visar att man ska klappa
    for (const p of S.djur) {
      const r = R(p); if (!r.radd) continue;
      const sx = Math.round(p.x - cx), topp = Math.round(p.y) - petSize(p).h - 5, txt = $t('RÄDD'), bw = textW(SMALL, txt) + 17, bx = sx - (bw >> 1);
      ctx.fillStyle = '#2a2530'; ctx.fillRect(bx - 1, topp - 25, bw + 2, 13); ctx.fillStyle = '#fffdf4'; ctx.fillRect(bx, topp - 24, bw, 11); ctx.fillRect(sx - 1, topp - 13, 3, 2);
      emo(ctx, '😨', bx + 2, topp - 23, 8); ctxText(ctx, SMALL, txt, bx + 13, topp - 21, '#2a2530');
      ctx.fillStyle = 'rgba(23,21,26,.85)'; ctx.fillRect(sx - 23, topp - 9, 46, 8); emo(ctx, '💪', sx - 22, topp - 9, 6);
      for (let i = 0; i < 5; i++) { const fy = Math.max(0, Math.min(1, (r.pepp - i * 20) / 20)); ctx.fillStyle = '#4a4458'; ctx.fillRect(sx - 13 + i * 7, topp - 7, 6, 4); if (fy > 0) { ctx.fillStyle = fy >= 1 ? '#ffd23f' : '#c89a2a'; ctx.fillRect(sx - 13 + i * 7, topp - 7, Math.max(1, Math.round(6 * fy)), 4); } }
      emo(ctx, '✋', sx + 9, Math.round(p.y) - petSize(p).h + 2 + Math.round(Math.abs(Math.sin(t * 5)) * 4), 9);
    }
    // det man drar
    if (dra) {
      const id = dra.ny || dra.it.id, s = sakAv(id), wx = dra.x + cam + (dra.ox || 0), wy = dra.y + (dra.oy || 0) + (dra.ny && s.vagg ? s.h / 2 : 0);
      const pos = platsFor(s, wx, wy);
      ctx.globalAlpha = pos.fel ? 0.45 : 0.85;
      if (pos.fel) drawSakHel(ctx, id, dra.x, dra.y + s.h / 2, 0); else drawSakHel(ctx, id, pos.x - cx, pos.i ? karAv(pos.i).y - karInre(sakAv(karAv(pos.i).id)).golv : pos.y, 0);
      ctx.globalAlpha = 1;
    }
    // hjärtan och ringar som flyger
    for (const q of flyt) {
      const a = Math.max(0, 1 - q.t / 1.3); ctx.globalAlpha = a;
      if (q.ring) { ctx.fillStyle = '#fffdf4'; const rr = 2 + q.t * 9; ctx.fillRect(q.x - cx - rr, q.y, 1, 1); ctx.fillRect(q.x - cx + rr, q.y, 1, 1); ctx.fillRect(q.x - cx, q.y - rr / 2, 1, 1); ctx.fillRect(q.x - cx, q.y + rr / 2, 1, 1); }
      else { const yy = Math.round(q.y - q.t * 16); hjarta(ctx, Math.round(q.x - cx) - 9, yy); ctxText(ctx, BIG, q.txt, Math.round(q.x - cx), yy - 1, '#fffdf4'); }
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
    if (!rent) ritaUI(ctx);
  }
  function matare(ctx, x, y, w, v, c) { rc(ctx, x, y, w, 3, 'rgba(255,255,255,.18)'); rc(ctx, x, y, Math.max(1, Math.round(w * v / 100)), 3, v < 30 ? '#ff6a5a' : c); }
  function ritaUI(ctx) {
    const Y = ytor(), p = valt();
    knapp(ctx, Y.meny, BES ? '🏠' : '⬅');
    if (BES) { const s = $t`HOS ${String(BES.namn).toUpperCase().slice(0, 10)}`, bw = textW(SMALL, s) + 6; rc(ctx, Y.bes.x, Y.bes.y, bw, 10, 'rgba(23,21,26,.82)'); ctxText(ctx, SMALL, s, Y.bes.x + 3, Y.bes.y + 2, '#9ad8ff'); }
    else {
      knapp(ctx, Y.affar, '🏬'); knapp(ctx, Y.inreda, '🧺', { on: lage === 'inreda' }); knapp(ctx, Y.dela, '👫', { on: !!p?.delad });
      if (Y.ut) knapp(ctx, Y.ut, '🦮', { on: !!p && S.ute === p.id, dim: !kanGaUt(p) });
      const nuT = pmNu(), sn = String(PM.streakNu(S, nuT)), sk = PM.streakKlar(S, nuT);
      rc(ctx, Y.streak.x, Y.streak.y, Y.streak.w, Y.streak.h, 'rgba(23,21,26,.82)'); ctx.globalAlpha = sk ? 1 : 0.5; emo(ctx, '🔥', Y.streak.x + 1, Y.streak.y + 2, 8); ctx.globalAlpha = 1; ctxText(ctx, SMALL, sn, Y.streak.x + 12, Y.streak.y + 4, sk ? '#ffd23f' : '#c8c4d4');
      knapp(ctx, Y.besok, '🏡');
      if (Y.jul) { knapp(ctx, Y.jul, '🎄'); if (PM.julVantar(S, nuT)) rc(ctx, Y.jul.x + Y.jul.w - 5, Y.jul.y + 1, 4, 4, '#ff5a7a'); }
    }
    rc(ctx, Y.hj.x, Y.hj.y, Y.hj.w, Y.hj.h, 'rgba(23,21,26,.82)'); hjarta(ctx, Y.hj.x + 4, Y.hj.y + 5); ctxText(ctx, BIG, String(S.hjartan), Y.hj.x + 14, Y.hj.y + 4, '#fffdf4');
    hjPlus(ctx, A, Y.hj, S.hjartan);
    if (lage === 'skota') {
      for (const d of Y.djur) { const q = S.djur.find((z) => z.id === d.id); rc(ctx, d.r.x, d.r.y, d.r.w, d.r.h, d.id === vald ? '#ffd23f' : 'rgba(23,21,26,.7)'); ctx.save(); ctx.beginPath(); ctx.rect(d.r.x + 1, d.r.y + 1, d.r.w - 2, d.r.h - 2); ctx.clip(); drawPet(ctx, d.r.x + 9, d.r.y + 13, q, 'idle', 0, 'right'); ctx.restore(); if (PM.onskan(q)) rc(ctx, d.r.x + d.r.w - 4, d.r.y + 1, 3, 3, '#ff5a7a'); }
      if (p && Y.kort) {
        const k = Y.kort, Sp = SPECIES[p.species], niva = PM.bandNiva(p);
        rc(ctx, k.x, k.y, k.w, k.h, 'rgba(23,21,26,.84)'); rc(ctx, k.x, k.y, k.w, 1, 'rgba(255,255,255,.25)');
        ctxText(ctx, BIG, p.namn.toUpperCase(), k.x + 4, k.y + 3, '#ffd23f');
        const art = `${(Sp[p.stage] || Sp.namn).toUpperCase()} ${p.sex === 'hane' ? '♂' : '♀'}`.replace(/[♂♀]/g, ''), aw = textW(SMALL, art);
        ctxText(ctx, SMALL, art, k.x + k.w - aw - 4, k.y + 5, '#c8c4d4');
        ctxText(ctx, SMALL, `${TX.humor[PM.humor(p)].toUpperCase()}`, k.x + 4, k.y + 14, '#9ae8a8');
        const dr = p.drag.map((d) => TX.drag[d].toUpperCase()).join(' + '); ctxText(ctx, SMALL, dr, k.x + k.w - textW(SMALL, dr) - 4, k.y + 14, '#ffb8d0');
        for (let i = 0; i < 5; i++) hjarta(ctx, k.x + 4 + i * 8, k.y + 23, i <= niva ? '#ff5a7a' : 'rgba(255,255,255,.22)');
        rc(ctx, k.x + 46, k.y + 25, k.w - 50, 3, 'rgba(255,255,255,.18)'); rc(ctx, k.x + 46, k.y + 25, Math.round((k.w - 50) * PM.bandDel(p)), 3, '#ff5a7a');
        const bn = TX.band[niva].toUpperCase(); ctxText(ctx, SMALL, bn, k.x + 4, k.y + 31, '#fffdf4');
        if (p.delad?.med) { const dm = p.delad.med.toUpperCase().slice(0, 14), dw = textW(SMALL, dm); emo(ctx, '👫', k.x + k.w - dw - 15, k.y + 30, 7); ctxText(ctx, SMALL, dm, k.x + k.w - dw - 4, k.y + 31, '#9ad8ff'); }
        const B = [['matt', '#f0a040'], ['vatten', '#4aa8e8'], ['energi', '#b890f0'], ['lek', '#f0d040'], ['karlek', '#ff6a8a']], bw = Math.floor((k.w - 8) / 5);
        B.forEach(([b, c], i) => { const bx = k.x + 4 + i * bw; IKON[{ matt: 'mat', vatten: 'vatten', energi: 'sova', lek: 'leka', karlek: 'gosa' }[b]](ctx, bx, k.y + 39); matare(ctx, bx + 9, k.y + 40, bw - 12, p.behov[b], c); });
      }
      if (Y.dag) {   // 🐾 djurets dag: tre rutor (grön = klar) och ⭐ önskesviten. Tryck = rutan med vad djuret önskar
        const g = Y.dag, D = djurDagens(MIN), sn = String(svitNu(onskSvit(MIN), D.dag));
        rc(ctx, g.x, g.y, g.w, g.h, 'rgba(23,21,26,.84)'); rc(ctx, g.x, g.y, g.w, 1, 'rgba(255,255,255,.25)');
        D.lista.forEach((vad, i) => {
          const klar = D.klara.includes(vad), cx = g.x + 2 + i * 15;
          rc(ctx, cx, g.y + 2, 13, 10, klar ? '#2f7a3e' : 'rgba(255,255,255,.10)');
          if (!klar && Math.floor(t * 2) % 2 && i === D.lista.findIndex((v) => !D.klara.includes(v))) rc(ctx, cx, g.y + 11, 13, 1, '#ffd23f');   // (nästa önskan blinkar svagt)
          ctx.globalAlpha = klar ? 0.55 : 1; DAG_IKON[vad]?.(ctx, cx + 3, g.y + 4); ctx.globalAlpha = 1;
          if (klar) { rc(ctx, cx + 8, g.y + 7, 1, 2, '#fff8ec'); rc(ctx, cx + 9, g.y + 8, 1, 2, '#fff8ec'); rc(ctx, cx + 10, g.y + 5, 1, 4, '#fff8ec'); rc(ctx, cx + 11, g.y + 4, 1, 2, '#fff8ec'); }   // (bocken)
        });
        emo(ctx, '⭐', g.x + 48, g.y + 3, 8); ctxText(ctx, SMALL, sn, g.x + 59, g.y + 5, D.alla ? '#ffd23f' : '#c8c4d4');
      }
      const nu = Date.now();
      for (const b of Y.handl) {
        const H = PM.HANDLINGAR[b.h], kvar = p ? Math.max(0, H.vila - (nu - (p.senast[b.h] || 0)) / 1000) : 0, onsk = p && H.onskan && PM.onskan(p) === H.onskan;
        knapp(ctx, b.r, b.ikon, { px: 11, dim: kvar > 0 || !p, etikett: b.etikett });
        if (onsk && !kvar) { ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ffd23f' : '#ff9a3f'; ctx.fillRect(b.r.x, b.r.y - 2, b.r.w, 2); }
        if (kvar > 0) { rc(ctx, b.r.x, b.r.y + b.r.h - 2, Math.round(b.r.w * (1 - kvar / H.vila)), 2, '#7ee07e'); const s = String(Math.ceil(kvar)); ctxText(ctx, SMALL, s, b.r.x + b.r.w - textW(SMALL, s) - 1, b.r.y + 1, '#fffdf4'); }
      }
      if (tips) { const tw = textW(SMALL, tips.txt.toUpperCase()) + 6, tx = Math.max(2, Math.min(vw() - tw - 2, Math.round(tips.x - tw / 2))); ctx.globalAlpha = Math.max(0, 1 - tips.t / 1.4); rc(ctx, tx, tips.y, tw, 9, 'rgba(23,21,26,.9)'); ctxText(ctx, SMALL, tips.txt.toUpperCase(), tx + 3, tips.y + 2, '#fffdf4'); ctx.globalAlpha = 1; }
    } else if (Y.lada) {
      const l = Y.lada, L = ladan();
      rc(ctx, l.x, l.y, l.w, l.h, 'rgba(23,21,26,.9)'); rc(ctx, l.x, l.y, l.w, 1, '#ffd23f');
      if (!L.length) { const s1 = $t('LÅDAN ÄR TOM'), s2 = $t('KÖP SAKER I AFFÄREN'); ctxText(ctx, BIG, s1, Math.round(l.x + l.w / 2 - textW(BIG, s1) / 2), l.y + 8, '#fffdf4'); ctxText(ctx, SMALL, s2, Math.round(l.x + l.w / 2 - textW(SMALL, s2) / 2), l.y + 24, '#c8c4d4'); }
      ctx.save(); ctx.beginPath(); ctx.rect(l.x, l.y + 1, l.w, l.h - 1); ctx.clip();
      L.forEach((id, i) => {
        const x = l.x + 4 + i * 36 - ladaX; if (x < l.x - 40 || x > l.x + l.w) return;
        const s = sakAv(id), sc = Math.min(1, 30 / (s.w + 2), 30 / (s.h + 2));
        rc(ctx, x, l.y + 4, 34, 33, 'rgba(255,255,255,.10)');
        if (sc >= 1) drawSakHel(ctx, id, x + 17, l.y + 4 + 16 + Math.round(s.h / 2), 0);
        else { const lager = s.kar ? ['bak', 'fram'] : ['']; for (const lg of lager) { const cv = sakBild(id, 0, lg); ctx.drawImage(cv, x + 17 - cv.width * sc / 2, l.y + 20 - cv.height * sc / 2, cv.width * sc, cv.height * sc); } }
        if (S.saker[id] > 1) { const n = 'x' + S.saker[id]; ctxText(ctx, SMALL, n, x + 33 - textW(SMALL, n), l.y + 30, '#ffd23f'); }
      });
      ctx.restore();
    }
  }

  // 🔍 u6 (apprapporten 17 dec: «tre gånger närmare»): 3× när det valda djuret och tankebubblan ryms mellan kortet
  // uppe och knapparna nere på den del av bilden som syns, och minst 120 punkter av rummet syns i bredd. Annars 2× som
  // förut. Telefonen (812×375) visar bara rad 31–203 av 216, så där är 92 rader fria: djur upp till 17 punkter höga
  // (katt, hund, hamster, kanin …) får 3×, de högre (capybara, minipanda, pingvin 18, papegoja 20, alpacka 24, miniren
  // 25) och fiskarna i sina akvarier 2×, annars skulle huvudet hamna under kortet. Datorn har 136 fria rader: alla 3×.
  const friYta = () => { const sf = safe(); return { y0: (sf.y0 || 0) + KORT_NED, y1: (sf.y1 || vh()) - HANDL_H - 4 }; };
  function zoomFor(p) {
    const f = friYta(), kar = p && arFisk(p) ? karAv(p.kar) : null;
    const h = kar ? sakAv(kar.id).h : p ? petSize(p).h : 16;
    for (const z of [3, 2]) if ((h + TANKE_H) * z <= f.y1 - f.y0 && vw() / z >= 120) return z;
    return 2;
  }
  function kamera(dt) {
    const p = valt();
    const z = ZOOM_OK && lage === 'skota' && !dra && S.djur.length >= 1 && S.djur.length <= 3 ? zoomFor(p) : 1;
    const snap = z !== Z;
    Z = z;
    if (folj > 0) folj -= dt;
    if (Z === 1) { camY = 0; cam = Math.max(0, Math.min(RW - vwW(), cam)); return; }
    const r = p ? R(p) : null, px = p ? p.x + (r?.ox || 0) : cam + vwW() / 2, py = p ? p.y - (r?.lyft || 0) : FH;
    // fötterna långt ner i den fria ytan, så att huvudet och tankebubblan går fria från kortet; kameran stannar vid
    // rummets kanter räknat på det som syns (safe), inte på hela duken
    const sf = safe(), f = friYta(), fot = f.y0 + (f.y1 - f.y0) * 0.85;
    const tx = Math.max(0, Math.min(RW - vwW(), px - vwW() / 2)), ty = Math.max(-(sf.y0 || 0) / Z, Math.min(FH - (sf.y1 || vh()) / Z, py - fot / Z));
    const k = snap ? 1 : Math.min(1, dt * 4);
    if (folj <= 0) cam += (tx - cam) * k; else cam = Math.max(0, Math.min(RW - vwW(), cam));
    camY += (ty - camY) * k;
  }

  return {
    dockskap: true,
    viewMax: { w: RW, h: FH },   // (telefonen: bilden fyller hela bredden – i dag 76 % med svarta kanter)
    enter() {
      document.body.classList.add('dock-on');
      // 🏃 val 20 (rapporten 17 dec): det nya djuret kommer in genom dörren från affären, springer fram till en och hoppar
      const ny = opts.nytt && !BES ? S.djur.find((q) => q.id === opts.nytt) : null;
      if (ny && !arFisk(ny)) { ny.x = 32; ny.y = PM.GOLV_Y0 + 2; Object.assign(R(ny), { dorr: true, tx: null, iKar: 0, lyft: 0, gomd: false, sak: 0, bruk: null, spel: null, dir: 'right' }); }
      const p = valt(); if (p) cam = Math.max(0, Math.min(RW - vwW(), p.x - vwW() / 2)); if (BES) { toast($t`🏠 Välkommen hem till ${BES.namn}!`, 'good'); if (gast) setTimeout(() => { if (lever) djurdagGjort('promenad'); }, 1500); return; } kopIn(); hemSpara(A, jagLook).catch(() => {}); visaIntro(); synka(); kollaInkorg(A, (ny) => { if (ny && lever) vald = ny.id; }).catch(() => {}); },
    exit() { lever = false; document.body.classList.remove('dock-on'); S.sedd = Date.now(); pmSpara(); if (!BES) { delaSynk(A).catch(() => {}); hemSpara(A, jagLook).catch(() => {}); } A.planeraNotiser?.(); },
    update(dt) {
      if (fryst) return;
      dt = Math.min(0.1, Math.max(0, dt)); t += dt;
      kamera(dt);
      tagTick(dt);
      if (jag.hopp > 0) jag.hopp -= dt;
      if (jag.tx != null) {
        const dx = jag.tx - jag.x, dy = jag.ty - jag.y, d = Math.hypot(dx, dy), st = 84 * dt;
        if (d <= st) { jag.x = jag.tx; jag.y = jag.ty; jag.tx = null; jag.gar = false; jag.dir = 'down'; }
        else { jag.x += dx / d * st; jag.y += dy / d * st; jag.gar = true; jag.dir = Math.abs(dy) > Math.abs(dx) * 1.5 ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right'; }
      }
      if (vard) {
        if (vard.tx == null) { vard.vila -= dt; if (vard.vila <= 0) { vard.tx = 70 + Math.random() * (RW - 140); vard.ty = PM.GOLV_Y0 + 8 + Math.random() * (PM.GOLV_Y1 - PM.GOLV_Y0 - 10); } }
        else { const dx = vard.tx - vard.x, dy = vard.ty - vard.y, d = Math.hypot(dx, dy), st = 30 * dt; if (d <= st) { vard.tx = null; vard.gar = false; vard.dir = 'down'; vard.vila = 3 + Math.random() * 6; } else { vard.x += dx / d * st; vard.y += dy / d * st; vard.gar = true; vard.dir = Math.abs(dy) > Math.abs(dx) * 1.5 ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right'; } }
      }
      if (!BES) { kopT += dt; if (kopT > 2) { kopT = 0; kopIn(); } }
      for (let i = braker.length - 1; i >= 0; i--) { const f = braker[i]; f.t += dt; if (f.t > f.ljud) { f.ljud += 0.45; play('knock'); } if (f.t >= f.sek) braker.splice(i, 1); }
      for (const p of S.djur) uppdatera(p, dt);
      for (const q of flyt) q.t += dt; for (let i = flyt.length - 1; i >= 0; i--) if (flyt[i].t > 1.3) flyt.splice(i, 1);
      if (tips) { tips.t += dt; if (tips.t > 1.4) tips = null; }
      sparT += dt; if (sparT > 6) { sparT = 0; S.sedd = Date.now(); pmSpara(); }
      synkT += dt; if (synkT > 45) { synkT = 0; synka(); }
    },
    down: ner, move: flyttaPek, up: upp,
    key(k) {
      if (k === 'Escape') lamna();
      else if (k === 'ArrowLeft') { cam = Math.max(0, cam - 40); folj = 3; } else if (k === 'ArrowRight') { cam = Math.min(RW - vwW(), cam + 40); folj = 3; }
      else if (k >= '1' && k <= '8' && lage === 'skota') gor(HANDL[+k - 1][0]);
      else if (k === 'i' || k === 'I') byt();
    },
    draw: rita,
    _debug: {
      mote: (a, b) => { const p = S.djur.find((q) => q.id === a), q = S.djur.find((x) => x.id === b), nv = PM.vanNiva(p.vanner?.[vanNyckel(q)]?.n || 0); blirVanner(p, q, 'leka'); mote(p, q, R(p), R(q), nv); return nv; },
      brak: (a, b) => { const p = S.djur.find((q) => q.id === a), q = S.djur.find((x) => x.id === b); braker.push({ a, b, x: (p.x + q.x) / 2, y: Math.max(p.y, q.y), t: 0, sek: 2.6, ljud: 0 }); R(p).brak = R(q).brak = 2.6; R(p).kvar = R(q).kvar = 4; },
      blirVanner: (a, b, akt) => blirVanner(S.djur.find((q) => q.id === a), S.djur.find((q) => q.id === b), akt), visaInfo: (id) => visaInfo(S.djur.find((q) => q.id === id)),
      besok: () => (BES ? { namn: BES.namn, gast: gast?.id || null, djur: S.djur.map((q) => q.id), min: MIN.hjartan } : null), min: () => MIN, kopIn,
      be: (pid, u) => be(S.djur.find((q) => q.id === pid), S.rum.find((q) => q.u === u)),
      peppa: (pid) => { const p = S.djur.find((q) => q.id === pid), r = R(p); peppa(p, r); return { radd: !!r.radd, pepp: r.pepp }; },
      lek: (pid) => { const p = S.djur.find((q) => q.id === pid), r = R(p); return { radd: !!r.radd, pepp: r.pepp || 0, lekk: r.lekk || null, gar: r.tx != null, kvar: r.kvar, kan: p.kan || {} }; },
      slutaLeka: (pid) => { R(S.djur.find((q) => q.id === pid)).kvar = 0; }, jag: () => ({ ...jag }),
      tag: () => { tagKoll(); return banor.map((b) => ({ key: b.key, sluten: b.sluten, len: Math.round(b.len), still: b.still, bilar: b.bilar.map((c) => c.id), s: Math.round(tagLage.get(b.key)?.s || 0) })); },
      akare: () => S.djur.filter((p) => R(p).aker).map((p) => p.namn), tillTag: (pid, u) => { const p = S.djur.find((q) => q.id === pid) || S.djur[0], r = R(p), it = S.rum.find((q) => q.u === u); nyttVal(p, r); r.kvar = 99; return !!it && tillTag(p, r, it, { akt: 'leka', sek: 8 }); },
      jagAker: () => jagAker, tryckTag: (key, i) => { const c = bilPos(key, i); return c ? tryckTag(c.x - Math.round(cam), c.y - 4) : false; },
      djurdag: () => ({ ...djurDagens(MIN), svit: { ...onskSvit(MIN) }, idag: dagIdag() }), bada: (pid, u) => bada(S.djur.find((q) => q.id === pid), S.rum.find((q) => q.u === u)),
      store: () => S, lage: () => lage, byt, vald: () => vald, valj: (id) => { vald = id; }, gor,
      rt: (id) => { const r = rt.get(id); return r ? { ...r, spel: r.spel ? { ...r.spel } : null } : null; },
      stall: (id, x, y) => { PM.ge(S, id); const s = sakAv(id), pos = platsFor(s, x, y); return pos.fel ? null : PM.stall(S, id, pos.x, pos.y, pos.i || 0); },
      zoom: () => ({ Z, cam, camY, vw: vw(), fri: friYta() }), koppelKnapp: () => koppelKnapp(valt()),
      cam: (x) => { if (x != null) cam = Math.max(0, Math.min(RW - vwW(), x)); return cam; },
      lat: (id, akt, sakU) => { const p = S.djur.find((q) => q.id === id), r = R(p), it = S.rum.find((q) => q.u === sakU); nyttVal(p, r); if (it) { r.med = null; tillSak(p, r, it, { akt, sek: 30 }); p.x = r.tx; p.y = r.ty; } return { ...r }; },
      ytor, rent: (v) => { rent = !!v; }, tid: (v) => { if (v != null) t = v; return t; }, frys: (v) => { fryst = !!v; }, stilla: (id, dir) => { const r = R(S.djur.find((q) => q.id === id)); r.tx = null; r.hopp = 0; r.ox = 0; r.oy = 0; r.dir = dir; r.kvar = 9; }, jagTill: (x, y, dir) => { jag.x = x; jag.y = y; jag.tx = null; jag.gar = false; jag.dir = dir || 'down'; },
    },
  };
}
