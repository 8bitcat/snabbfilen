// 🏖️ PIXELSTRANDEN – stadens badstrand (spelaren Nanis önskan: "fler platser att besöka, som en strand …"). Man går hit
// längs kajen i Linnéstaden (västra stadsgränsen) eller åker strandbussen från en hållplats. Kartan och marken:
// js/strand/karta.js, husen och sakerna: js/strand/deko.js, det som sparas: js/strand/regler.js.
//   • BADHYTTERNA: byt om (gratis) – utan badkläder får man bara blöta fötterna
//   • HAVET: gå rakt ut i vattnet, det blir djupare tills man simmar. Dagens dopp, och BOJEN att simma ut till
//   • BADBRYGGAN: hoppa från trampolinen – bomben, svanhoppet eller saltot
//   • SANDSLOTTET: fem delar, stoppa visaren i mitten. Slottet står kvar hela dagen (sparas), tidvattnet tar det på natten
//   • BEACHVOLLEYN mot Vera: slå när ringen är grön, först till tre
//   • HANDDUKARNA: sola en stund (energi + lycka), extra skönt med en glass i handen från STRANDKIOSKEN
//   • SNÄCKORNA: fem nya varje dag vid vattnet, sex sorter att samla. Hela samlingen ger en överraskning
// _debug-API för tools/strand-test.mjs.
import { createCityWalker } from '../city/walk.js';
import { selfDrawable, folkDrawables, folkTapAt, createSpeech, WALK_SEQ, synligRuta } from './walkable.js';
import { openSpelarkort } from '../core/vannerapp.js';
import { worldFolksHere } from '../net/world.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { busStopById, BUS_STOPS, CITY } from '../city/map.js';
import { fmt } from '../game.js';
import { drawPerson, personSprite, makeLook } from '../core/people.js';
import { drawRiktning, IKON } from '../core/riktning.js';
import { foto } from '../core/fotolage.js';
import { skyCanvas } from '../landet/karta.js';
import { kullCanvas } from '../vattenlandet/karta.js';
import { ritaBank, ritaPapperskorg, ritaPlask, ritaBadring } from '../vattenlandet/deko.js';
import { vattenlinje } from '../arenan/simhall-vatten.js';
import { TW, TH, G, KAJ_X, KIOSK, HYTTER, TORN, NAT, PLAN, SLOTT, BARNSLOTT, BRYGGA, TRAMP, BOJ, HALLPLATS, SKYLT, DUSCH, HANDDUKAR, BANKAR, LYKTOR, LYKT_Y, KORGAR, strandlinje, iVatten, djup, hinder, paintGround } from '../strand/karta.js';
import { ritaKiosk, ritaHytt, ritaTorn, ritaNat, natFot, NATBITAR, ritaStrandparasoll, ritaBoll, ritaSlott, ritaHink, ritaSpade, ritaBrygga, ritaPale, ritaBoj, ritaBadlina, ritaVagor, ritaHandduk, ritaLiggande, ritaGlass, ritaLykta, ritaSlinga, ritaDusch, ritaSkylt, ritaHallplats, ritaMas, ritaSnacka, snackBild } from '../strand/deko.js';
import { OPPET, SNACKOR, MENY, DELAR, HOPP, VOLLEYSET, strandOf, dagensSnackor, byggLage, byggBetyg, slottStjarnor, slagTyp, bollTid, TRAFF, PRICK } from '../strand/regler.js';
import { $t } from '../core/i18n.js';

const BUSS = 10, GANG = 66, SIM = 38, SOLTID = 6, GLASSTID = 60;
const BADFARGER = ['#e04848', '#3a7bd5', '#f0b428', '#2a9a8a', '#e060a0', '#f07e24', '#7a5ad0'];
const STJ = ['.....klk.....', '.....klk.....', '.....klk.....', '...kklllkk...', '.kkllllgggkk.', 'klllllggggggk', '.klllggggggk.', '..kkgggggkk..', '...kgggggk...', '..kgggggggk..', '..kggkkkggk..', '...kk...kk...'];   // stjärnan över mätaren
const LANDNING = { x: 1046, y: 432 };                                          // här plaskar man ner från trampolinen
const PRAT = [
  $t('Vattnet är 21 grader – det kittlar bara i början!'), $t('Jag hittade en pärlemorsnäcka i morse. De är jättesällsynta.'), $t('Bygg slottet långt från vattnet, annars tar vågorna det.'),
  $t('Vera har inte förlorat en enda volleybollmatch i dag.'), $t('Måsarna är ute efter min macka. Jag ser dem nog!'), $t('Kvällarna här är finast, när ljusslingan tänds.'),
];
const NOA_PRAT = [$t('Badvakten Noa: "Röd och gul flagga betyder att jag vaktar. Bada på!"'), $t('Badvakten Noa: "Simma aldrig längre ut än linan med flöten."'), $t('Badvakten Noa: "Drick vatten och ta en paus i skuggan ibland."')];
const VERA = { skin: '#c68a5c', hair: '#1d1714', style: 'ponytail', top: 'vest', shirt: '#f0b428', bottom: 'swimTrunks', pants: '#2a5ad0', shoeType: 'barefoot', shoes: '#c68a5c', glasses: false, beard: false, phones: false, bag: null, hat: null, apron: false, build: 4, kid: false };
const ALVA = { skin: '#f6d7bf', hair: '#b7392b', style: 'bun', top: 'stripes', shirt: '#2aa0b4', accent: '#f4f1ea', bottom: 'shorts', pants: '#f4f1ea', shoes: '#f2f2f2', glasses: false, beard: false, phones: false, bag: null, hat: null, apron: true, build: 4, kid: false };
const NOA = { skin: '#a06a43', hair: '#1d1714', style: 'short', top: 'vest', shirt: '#d8343c', bottom: 'swimTrunks', pants: '#d8343c', shoeType: 'barefoot', shoes: '#a06a43', glasses: 'sun', beard: false, phones: false, bag: null, hat: 'cap', cap: '#f0b428', apron: false, build: 5, kid: false };

export function makeStrand(A) {
  const g = A.game, S = strandOf(g);
  let VW = 384, VH = 216;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, TW)); VH = Math.max(160, Math.min(A.H || 216, TH)); };
  syncView();
  const from = A.strandFran || null; A.strandFran = null;
  let lage = 'strand', bad = false;                    // strand (gå och bada) | sol | slott | volley | hopp
  const walker = createCityWalker({ W: TW, H: TH, left: 2, right: TW + 2, top: G.TOP, bottom: TH, spawn: from?.buss ? [HALLPLATS.x + 14, HALLPLATS.y - 4] : [TW - 18, 150] });
  walker.speed = GANG;
  walker.setObstacles(hinder(bad));
  walker.snapFree();
  const talk = createSpeech();
  let t = 0, hover = null, banner = 0, sol = null, bygge = null, match = null, hopp = null, plask = [], dusch = 0, hand = null, doppat = false, bojTagen = false, oppnaHytt = -1, hyttT = 0, sista = null, hint = 0;
  const snackor = dagensSnackor(g.day);
  const kvarSnackor = () => snackor.filter((s) => !S.tagna.includes(s.i));
  const fade = { a: 1, phase: 2, cb: null };
  const go = (cb) => { if (fade.phase === 1) return; walker.stop(); fade.phase = 1; fade.cb = cb; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // ---------- kameran: följer figuren, vid slottet och matchen det man gör ----------
  const cam = { x: 0, y: 0 };
  const fokus = () => (hopp ? hoppXY() : lage === 'volley' ? { x: NAT.x, y: 250 } : lage === 'slott' ? { x: SLOTT.x, y: SLOTT.y + 8 } : { x: walker.px, y: walker.py });
  const camTarget = () => { const Sr = synligRuta(VH), P = fokus(), u = Math.max(0, Math.min(1, (P.y - 150) / 270)); return { x: Math.max(0, Math.min(TW - VW, P.x - VW / 2)), y: Math.max(-Sr.y0, Math.min(Math.max(0, TH - Sr.y1), P.y - Sr.y0 - Sr.h * (0.74 - Math.min(1, Math.max(0, (P.y - 150) / 60)) * 0.12 + u * 0.08))) }; };
  Object.assign(cam, camTarget());
  const hour = () => g.min / 60;
  const night = () => hour() >= 21.5 || hour() < 5;
  const dusk = () => (hour() >= 19 && hour() < 21.5) || (hour() >= 5 && hour() < 6.5);
  const oppet = () => hour() >= OPPET[0] && hour() < OPPET[1];
  const badLook = () => { const L = A.avatar.look || {}, n = String(L.shirt || '').charCodeAt(2) || 0; return { ...L, top: 'vest', topPrint: null, shirt: BADFARGER[n % 7], bottom: 'swimTrunks', bottomPrint: null, pants: BADFARGER[(n + 2) % 7], shoeType: 'barefoot', shoes: L.skin || '#e0a97f', hat: null, bag: null, neck: null, phones: false, apron: false }; };
  let BL = badLook();
  const jagLook = () => (bad ? BL : A.avatar.look);
  const plus = (n, why, key, cap) => (A.attract ? 0 : g.glad?.(n, why, key, cap) || 0);
  const med = (s, h) => s + (h ? ` +${h} 😊` : '');
  if (!A.attract) { const h = plus(2, '', 'pixelstranden', 2); if (h) setTimeout(() => toast($t`🏖️ Pixelstranden – salt i luften och sand mellan tårna! +${h} 😊`, 'good'), 900); }

  // ---------- folket ----------
  const badare = (i, extra = {}) => ({ ...makeLook(), top: 'vest', bottom: 'swimTrunks', shoeType: 'barefoot', shirt: BADFARGER[i % 7], pants: BADFARGER[(i + 3) % 7], hat: null, bag: null, apron: false, ...extra });
  const flanor = [0, 1, 2, 3].map((i) => ({ look: i % 2 ? badare(i, { kid: i === 3 }) : { ...makeLook(), bag: null }, x: 180 + i * 300, y: [148, 292, 156, 286][i], dir: i % 2 ? 'left' : 'right', fart: rnd(14, 22), vila: rnd(0, 3), rad: PRAT[i], x0: 110, x1: i % 2 ? 1070 : 1360 }));
  const solare = HANDDUKAR.map((h, i) => (h.folk ? { look: badare(i + 1), h } : null)).filter(Boolean);
  const simmare = [0, 1, 2].map((i) => ({ look: badare(i + 2, { kid: i === 1 }), x: 250 + i * 270, y: 372 + (i % 2) * 34, x0: 200 + i * 270, x1: 340 + i * 270, dir: 1, f: i * 2, ring: i === 1 ? 0xf0b428 : 0 }));
  const barn = [0, 1].map((i) => ({ look: badare(i + 4, { kid: true }), x: BARNSLOTT.x + (i ? 27 : -27), y: BARNSLOTT.y + 1, dir: i ? 'left' : 'right', f: i * 1.7 }));
  const vera = { x: PLAN.hon[0], y: PLAN.hon[1] };
  const masar = [[360, 206], [1080, 206], [1290, 262]].map(([x, y], i) => ({ x, y, hx: x, hy: y, dir: i % 2 ? -1 : 1, flyg: 0 }));
  const segel = [{ x: 0, v: 3 }];
  function updLiv(dt) {
    for (const o of flanor) {
      if (o.vila > 0) { o.vila -= dt; continue; }
      o.x += (o.dir === 'right' ? 1 : -1) * o.fart * dt;
      if (o.x > o.x1) { o.dir = 'left'; o.vila = rnd(1, 3); } if (o.x < o.x0) { o.dir = 'right'; o.vila = rnd(1, 3); }
      if (Math.random() < dt * 0.05) o.vila = rnd(2, 5);
    }
    for (const s of simmare) { s.x += s.dir * 9 * dt; if (s.x > s.x1) s.dir = -1; if (s.x < s.x0) s.dir = 1; }
    for (const m of masar) {
      if (m.flyg > 0) { m.flyg += dt; m.x += m.dir * 74 * dt; m.y -= 46 * dt; if (m.flyg > 9) { m.flyg = 0; m.x = m.hx; m.y = m.hy; } continue; }
      if (Math.hypot(walker.px - m.x, walker.py - m.y) < 34 && lage === 'strand') { m.flyg = 0.01; m.dir = walker.px < m.x ? 1 : -1; play('kraa'); }
    }
    for (const q of plask) q.t += dt; plask = plask.filter((q) => q.t < 0.9);
    if (dusch > 0) dusch -= dt;
    if (hyttT > 0) { hyttT -= dt; if (hyttT <= 0) oppnaHytt = -1; }
    if (hand && (hand.t += dt) > GLASSTID) hand = null;                              // sista tuggan
    if (sol && (sol.t += dt) >= SOLTID) solKlar();
    if (hopp) updHopp(dt);
    if (bygge) bygge.t += dt;
    if (match) updMatch(dt);
  }

  // ---------- badhytterna, duschen, kiosken ----------
  function hytt(i) {
    play('door'); bad = !bad; BL = badLook(); oppnaHytt = i; hyttT = 1.6; walker.setObstacles(hinder(bad)); walker.snapFree();
    toast(bad ? $t('🩱 Ombytt! Gå rakt ut i vattnet när du vill bada.') : $t('👕 Ombytt till vanliga kläder igen.'), 'good');
  }
  function duscha() { dusch = 3; play('splash'); const e = Math.min(2, 100 - (g.energy || 0)); g.energy = Math.min(100, (g.energy || 0) + 2); toast(e > 0 ? $t('🚿 Brr, skönt! Saltet och sanden rinner av. +2 ⚡') : $t('🚿 Brr, skönt! Saltet och sanden rinner av.'), 'good'); }
  function kiosken() {
    if (!oppet()) { toast($t`🍦 Strandkiosken har öppet ${OPPET[0]}–${OPPET[1]}.`, 'bad'); return; }
    play('click');
    const rader = MENY.map((v) => `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">${v.icon}</span><span class="nm">${esc(v.namn)}<br><small class="sp">${esc(fmt(v.pris))}</small></span><button class="btn btn-small btn-go" data-vara="${v.id}" ${g.money < v.pris ? 'disabled' : ''}>${$t('Köp')}</button></div>`).join('');
    const dlg = openModal($t('🍦 Strandkiosken'), `<p style="font-size:var(--f2);margin-top:0">${$t('Alva: "Hej! Ta med glassen till en handduk, då smakar den dubbelt så bra."')}</p><div class="plist">${rader}</div>`, [{ label: $t('🐚 Visa snäckorna'), onClick: () => { closeModal(); samlingen(); } }, { label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-vara]').forEach((b) => (b.onclick = () => {
      const v = MENY.find((q) => q.id === b.dataset.vara); if (!v || g.money < v.pris) return;
      g.money -= v.pris; g.hunger = Math.min(100, (g.hunger || 0) + v.hunger); if (v.energi) g.energy = Math.min(100, (g.energy || 0) + v.energi);
      if (v.hand) hand = { typ: v.hand, t: 0 };
      const h = plus(v.glad, '', 'strandkiosk', 3); g.save(); closeModal(); play('buy');
      toast(med(`${v.icon} ${v.namn}!`, h), 'good');
    }));
  }
  // ---------- snäckorna ----------
  function plocka(s) {
    if (S.tagna.includes(s.i)) return;
    const N = SNACKOR.find((q) => q.id === s.typ), ny = !S.snackor[s.typ];
    S.tagna.push(s.i); S.snackor[s.typ] = (S.snackor[s.typ] || 0) + 1; play('pop');
    const h = plus(1, '', 'strandsnackor', 3);
    toast(med(ny ? $t`🐚 Ny i samlingen: ${N.namn}!` : `🐚 ${N.namn}!`, h), 'good');
    sista = { typ: 'snacka', id: s.typ };
    if (!S.samling && SNACKOR.every((q) => S.snackor[q.id])) { S.samling = true; const q = plus(5, '', 'snacksamling', 5); g.energy = Math.min(100, (g.energy || 0) + 10); play('fanfare'); setTimeout(() => toast(med($t('🐚 Hela snäcksamlingen är klar! Alva hänger upp en krans av snäckor på kiosken. +10 ⚡'), q), 'good'), 700); }
    g.save();
  }
  function samlingen() {
    play('click');
    const n = SNACKOR.filter((q) => S.snackor[q.id]).length;
    const ruta = SNACKOR.map((q) => { const har = S.snackor[q.id] || 0; return `<div style="text-align:center;padding:6px 4px;border:2px solid #17151a;background:${har ? '#fff6dc' : '#d8d0c0'}"><img src="${snackBild(q.id)}" alt="" style="image-rendering:pixelated;${har ? '' : 'filter:brightness(0);opacity:.25'}"><br><small>${har ? esc(q.namn) : '???'}${har > 1 ? ` ×${har}` : ''}</small></div>`; }).join('');
    openModal($t('🐚 Snäcksamlingen'), `<p style="font-size:var(--f2);margin-top:0">${$t`Du har ${n} av ${SNACKOR.length} sorter. Fem nya snäckor spolas upp vid vattnet varje dag.`}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${ruta}</div>`, [{ label: $t('Stäng'), onClick: closeModal }]);
  }
  // ---------- sola ----------
  function sola(i) {
    const h = HANDDUKAR[i]; lage = 'sol'; walker.stop(); sol = { i, t: 0, h, glass: !!hand }; play('click');
    toast(hand ? $t('😎 Du lägger dig på handduken med något gott i handen …') : $t('😎 Du sträcker ut dig på handduken. Vågorna brusar …'));
  }
  function solKlar() {
    const { h, glass } = sol; sol = null; lage = 'strand'; if (glass) hand = null;
    walker.px = h.x; walker.py = h.y + 12; walker.snapFree();
    g.energy = Math.min(100, (g.energy || 0) + 8);
    const n = plus(glass ? 3 : 1, '', 'strandsol', 3); g.save(); play('ok'); sista = { typ: 'sol', glass };
    toast(med(glass ? $t('🍦 Sol, vågor och något gott – bättre blir det inte. +8 ⚡') : $t('☀️ Varm och utvilad. +8 ⚡'), n), 'good');
  }
  // ---------- badet ----------
  const iDjupt = () => djup(walker.px, walker.py) >= 13;
  function dopp() {
    doppat = true; plask.push({ x: walker.px, y: walker.py - 8, t: 0, k: 1 }); play('splash');
    const h = plus(2, '', 'stranddopp', 2); sista = { typ: 'dopp' };
    toast(med($t('🏊 Dagens dopp! Friskt och salt.'), h), 'good');
  }
  function bojen() {
    if (bojTagen) { toast($t('🚩 Bojen guppar. Du har redan rört vid den i dag.')); return; }
    bojTagen = true; play('ding'); g.energy = Math.max(0, (g.energy || 0) - 3); const h = plus(2, '', 'strandboj', 2); g.save(); sista = { typ: 'boj' };
    toast(med($t('🚩 Du simmade ända ut till bojen! −3 ⚡'), h), 'good');
  }
  function saknarBad() { toast($t('🩱 Byt om i en badhytt först – de står i rad vid promenaden.'), 'bad'); }
  // ---------- trampolinen ----------
  function trampolinen() {
    if (!bad) { saknarBad(); return; }
    play('click');
    const rader = HOPP.map((h) => `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">${h.icon}</span><span class="nm">${esc(h.namn)}<br><small class="sp">${esc(h.rad)}</small></span><button class="btn btn-small btn-go" data-hopp="${h.id}">${$t('Hoppa')}</button></div>`).join('');
    const dlg = openModal($t('🤸 Trampolinen'), `<div class="plist">${rader}</div>`, [{ label: $t('Inte nu'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-hopp]').forEach((b) => (b.onclick = () => { closeModal(); hoppa(HOPP.find((h) => h.id === b.dataset.hopp)); }));
  }
  const SATS = 0.7;
  function hoppa(H) { lage = 'hopp'; walker.stop(); hopp = { H, t: 0, boing: false }; hand = null; }
  const hoppXY = () => {
    const { H } = hopp, sx = TRAMP.x - 14, sy = TRAMP.y - 6;
    if (hopp.t < SATS) { const u = hopp.t / SATS; return { x: TRAMP.x + 10 - u * 24, y: sy - Math.abs(Math.sin(u * Math.PI * 2)) * 7, u: 0, land: true }; }
    const u = Math.min(1, (hopp.t - SATS) / H.tid);
    return { x: sx + (LANDNING.x - sx) * u, y: sy + (LANDNING.y - sy) * u - Math.sin(u * Math.PI) * H.hojd * (1.15 - u * 0.15), u };
  };
  function updHopp(dt) {
    hopp.t += dt;
    if (!hopp.boing && hopp.t >= SATS) { hopp.boing = true; play('boing'); }
    if (hopp.t < SATS + hopp.H.tid) return;
    const H = hopp.H; hopp = null; lage = 'strand'; doppat = true;
    walker.px = LANDNING.x; walker.py = LANDNING.y; walker.stop(); walker.snapFree(); walker.dir = 'down';
    for (let k = 0; k < 3; k++) plask.push({ x: LANDNING.x + (k - 1) * 7 * H.plask, y: LANDNING.y - 8, t: -k * 0.05, k: H.plask });
    play('splash'); const n = plus(H.id === 'salto' ? 2 : 1, '', 'strandhopp-' + H.id, H.id === 'salto' ? 2 : 1); sista = { typ: 'hopp', id: H.id };
    toast(med(H.id === 'bomb' ? $t('💣 KABLASCH! Halva stranden blev blöt.') : H.id === 'svan' ? $t('🦢 Så vackert! Knappt ett plask.') : $t('🤸 Ett helt varv och rakt ner i vattnet!'), n), 'good');
  }
  // ---------- sandslottet ----------
  function slottet() {
    if (S.slott.del.length >= DELAR.length) {
      play('click');
      openModal($t('🏰 Ditt sandslott'), `<p style="font-size:var(--f2);margin-top:0">${'⭐'.repeat(slottStjarnor(S.slott.del))}<br>${$t('Slottet står kvar tills tidvattnet kommer i natt. Vill du riva det och bygga ett nytt?')}</p>`, [
        { label: $t('⛏️ Bygg ett nytt'), cls: 'btn-go', onClick: () => { closeModal(); S.slott.del = []; startaBygge(); } }, { label: $t('Låt det stå'), onClick: closeModal }]);
      return;
    }
    startaBygge();
  }
  function startaBygge() { lage = 'slott'; walker.stop(); walker.dir = 'right'; bygge = { t: 0, betyg: null, vis: 0 }; hint = 6; play('click'); }
  function byggSlag() {
    if (bygge.t < 0.25) return;                                                      // (inte samma tryck som startade)
    const steg = S.slott.del.length, b = byggBetyg(byggLage(bygge.t, steg));
    S.slott.del.push(b); bygge = { t: 0, betyg: b, vis: t }; play(b === 3 ? 'pling' : b === 2 ? 'ok' : 'bump'); g.save();
    if (S.slott.del.length < DELAR.length) return;
    const st = slottStjarnor(S.slott.del), sum = S.slott.del.reduce((a, d) => a + d, 0), rek = sum > S.bast; if (rek) S.bast = sum;
    slutaBygge(); const h = plus(st, '', 'strandslott', 3); g.save(); play('fanfare'); sista = { typ: 'slott', st };
    toast(med(`${'⭐'.repeat(st)} ` + (st === 3 ? $t('Ett slott värdigt en kung! Barnen bredvid tappar hakan.') : st === 2 ? $t('Ett fint slott! Det står säkert hela dagen.') : $t('Lite snett, men det är DITT slott.')), h), 'good');
  }
  function slutaBygge() { bygge = null; lage = 'strand'; }
  // ---------- beachvolleyn ----------
  function volleyn() {
    play('click');
    openModal($t('🏐 Beachvolley mot Vera'), `<p style="font-size:var(--f2);margin-top:0">${$t`Vera: "Först till ${VOLLEYSET}! Tryck när ringen runt dig blir grön, så slår du tillbaka bollen."`}</p>`, [
      { label: $t('🏐 Spela'), cls: 'btn-go', onClick: () => { closeModal(); lage = 'volley'; walker.stop(); [walker.px, walker.py] = PLAN.jag; walker.dir = 'right'; match = { jag: 0, hon: 0, fas: 'vanta', t: 0, u: 0, slag: 0, r: 0, text: '', textT: 0 }; } },
      { label: $t('Inte nu'), onClick: closeModal }]);
  }
  function updMatch(dt) {
    const M = match; M.t += dt; if (M.textT > 0) M.textT -= dt;
    if (M.fas === 'vanta') { if (M.t > 0.9) { M.fas = 'till'; M.t = 0; M.slag = 0; play('bump'); } return; }
    if (M.fas === 'till') { M.u = M.t / bollTid(M.slag); M.r += dt * 9; if (M.u > TRAFF[1] + 0.02) poang('hon', $t('MISS')); return; }
    if (M.fas === 'fran') {
      M.u = M.t / (M.smash ? 0.55 : 0.95); M.r -= dt * 11; if (M.u < 1) return;
      if (M.klarar) { M.fas = 'till'; M.t = 0; M.slag++; play('bump'); } else poang('jag', $t('POÄNG!'));
      return;
    }
    if (M.fas === 'slut' && M.t > 1.2) matchSlut();
  }
  function poang(vem, text) { const M = match; M[vem]++; M.text = text; M.textT = 0.9; M.t = 0; play(vem === 'jag' ? 'coin' : 'miss'); M.fas = M[vem] >= VOLLEYSET ? 'slut' : 'vanta'; }
  function slag() {
    const M = match; if (!M || M.fas !== 'till' || M.u < 0.35) return;
    const s = slagTyp(M.u);
    if (s === 'miss') { poang('hon', $t('FÖR TIDIGT')); return; }
    M.smash = s === 'prick'; M.klarar = Math.random() > (M.smash ? 0.62 : 0.3) + M.slag * 0.05; M.fas = 'fran'; M.t = 0; M.u = 0; M.sving = t;
    M.text = M.smash ? $t('PERFEKT!') : $t('BRA!'); M.textT = 0.7; play(M.smash ? 'pling' : 'boing');
  }
  function matchSlut() {
    const vann = match.jag > match.hon; match = null; lage = 'strand'; g.energy = Math.max(0, (g.energy || 0) - 4); if (vann) S.volley++;
    const h = plus(vann ? 3 : 1, '', 'strandvolley', 3); g.save(); play(vann ? 'fanfare' : 'ok'); sista = { typ: 'volley', vann };
    toast(med(vann ? $t('🏆 Du slog Vera! Hon kräver revansch. −4 ⚡') : $t('🏐 Vera vann den här gången. Bra kämpat! −4 ⚡'), h), 'good');
  }
  // ---------- bussen och vägen hem ----------
  function bussen() {
    const hem = busStopById(from?.buss) || busStopById('marknadstorget') || BUS_STOPS[0];
    openModal($t('🚌 Strandbussen'), `<p style="font-size:var(--f2);margin-top:0">${$t`Bussen går tillbaka till <b>${$t(hem.name)}</b>. Biljetten kostar ${fmt(BUSS)}.`}</p>`, [
      { label: $t('🚌 Åk till stan'), cls: 'btn-go', onClick: () => { closeModal(); if (g.money < BUSS) { toast($t('Du har inte råd med bussen.'), 'bad'); return; } g.money -= BUSS; g.passTime(15); g.save(); play('door'); go(() => { A.cityPos = [hem.x + 6, hem.y - 2]; A.go('city'); }); } },
      { label: $t('Stanna kvar'), onClick: closeModal }]);
  }
  function tillStan() { go(() => { A.cityPos = [CITY.X0 + 20, Math.max(CITY.SIDEWALK_SS[0] + 6, Math.min(CITY.WALK_BOTTOM - 6, 744))]; A.go('city'); }); }

  // ---------- platserna ----------
  const spots = () => (lage !== 'strand' ? [] : [
    ...kvarSnackor().map((s) => ({ id: 'snacka' + s.i, r: [s.x - 12, s.y - 16, s.x + 12, s.y + 8], go: [s.x - 8, s.y + 2], label: $t('EN SNÄCKA'), act: () => plocka(s) })),
    { id: 'buss', r: [HALLPLATS.x - 14, HALLPLATS.y - 46, HALLPLATS.x + 14, HALLPLATS.y + 3], go: [HALLPLATS.x + 12, HALLPLATS.y - 4], label: $t('STRANDBUSSEN TILL STAN'), act: bussen },
    { id: 'skylt', r: [SKYLT.x - 40, SKYLT.y - 46, SKYLT.x + 40, SKYLT.y - 10], go: [SKYLT.x - 6, SKYLT.y + 4], label: $t('PIXELSTRANDEN'), act: () => toast($t('🏖️ Byt om i badhytterna och bada, hoppa från trampolinen, bygg ett sandslott, spela volley, sola och samla snäckor. Kajen österut leder till stan.')) },
    { id: 'kiosk', r: [KIOSK.x, KIOSK.y - 70, KIOSK.x + KIOSK.w, KIOSK.y + 4], go: [(KIOSK.lucka.x0 + KIOSK.lucka.x1) / 2, KIOSK.y + 14], label: $t('STRANDKIOSKEN'), act: kiosken },
    ...HYTTER.map((H, i) => ({ id: 'hytt' + i, r: [H.x - 4, H.y - 58, H.x + H.w + 4, H.y + 5], go: [H.x + H.w / 2, H.y + 11], label: bad ? $t('BADHYTTEN – BYT TILLBAKA') : $t('BADHYTTEN – BYT OM'), act: () => hytt(i) })),
    { id: 'dusch', r: [DUSCH.x - 16, DUSCH.y - 60, DUSCH.x + 12, DUSCH.y + 4], go: [DUSCH.x - 11, DUSCH.y + 6], label: $t('DUSCHEN'), act: duscha },
    { id: 'badvakt', r: [TORN.x - 18, TORN.y - 90, TORN.x + 18, TORN.y + 3], go: [TORN.x - 20, TORN.y + 8], label: $t('BADVAKTEN NOA'), act: () => { play('knock'); talk.say(NOA_PRAT[Math.floor(Math.random() * NOA_PRAT.length)], () => ({ x: TORN.x, y: TORN.y - 88 }), 5, { voice: NOA }); } },
    { id: 'slott', r: [SLOTT.x - 32, SLOTT.y - 40, SLOTT.x + 32, SLOTT.y + 8], go: [SLOTT.x - 34, SLOTT.y + 4], label: S.slott.del.length >= DELAR.length ? $t('DITT SANDSLOTT') : $t('BYGG ETT SANDSLOTT'), act: slottet },
    { id: 'barnslott', r: [BARNSLOTT.x - 28, BARNSLOTT.y - 32, BARNSLOTT.x + 28, BARNSLOTT.y + 6], go: [BARNSLOTT.x - 34, BARNSLOTT.y + 4], label: $t('BARNENS SANDSLOTT'), act: () => talk.say(S.slott.del.length >= DELAR.length ? $t('Wow, ditt slott är nästan lika fint som vårt!') : $t('Vårt slott har en drake i källaren!'), () => ({ x: barn[0].x, y: barn[0].y - 30 }), 3.5, { voice: barn[0].look }) },
    { id: 'volley', r: [PLAN.x0, PLAN.y0 - 24, PLAN.x1, PLAN.y1], go: [PLAN.jag[0], PLAN.jag[1]], label: $t('BEACHVOLLEY MOT VERA'), act: volleyn },
    ...HANDDUKAR.map((h, i) => (h.folk ? null : { id: 'sol' + i, r: [h.x - 24, h.y - 14, h.x + 24, h.y + 8], go: [h.x, h.y + 12], label: $t('HANDDUKEN – SOLA EN STUND'), act: () => sola(i) })).filter(Boolean),
    { id: 'trampolin', r: [BRYGGA.plan[0] - 24, BRYGGA.plan[1] - 14, BRYGGA.plan[2], BRYGGA.plan[3] + 12], go: [BRYGGA.x0 + 10, 420], label: $t('TRAMPOLINEN – HOPPA I'), act: trampolinen },
    ...(bad ? [{ id: 'boj', r: [BOJ.x - 16, BOJ.y - 34, BOJ.x + 16, BOJ.y + 8], go: [BOJ.x - 18, BOJ.y + 2], label: $t('BOJEN – SIMMA UT'), act: bojen }] : []),
  ]);
  const inR = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
  const spotAt = (x, y) => spots().find((s) => inR(x, y, s.r));
  const folkAt = (x, y) => (lage === 'strand' ? flanor.find((o) => Math.abs(o.x - x) < 9 && y < o.y + 2 && y > o.y - 32) : null);
  const stangRuta = () => { const Sr = synligRuta(VH), sx = A.view?.safe?.x0 || 0; return [sx + 6, Sr.y0 + 6, sx + 30, Sr.y0 + 30]; };      // ✕ under slottet och matchen

  // ---------- ritning ----------
  // en figur i vattnet: sjunker med djupet, klippt vid ytan, med vattenlinjen runt kroppen
  function iVatt(ctx, x, y, d, rita, w = 7) {
    if (d <= 0) { rita(0); return; }
    const gu = d > 12 ? Math.round(Math.sin(t * 2.2 + x * 0.05)) : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 80, y - 130, 160, 130 + gu); ctx.clip(); rita(d + gu); ctx.restore();
    vattenlinje(ctx, x, y + gu, w, t);
  }
  const plaka = (ctx, s, cx, y, F = SMALL, col = '#fff6dc', bg = 'rgba(18,58,74,.9)', kant = '#7cd8dc') => { const w = textW(F, s) + 14, h = F === BIG ? 17 : 13, x = Math.round(cx - w / 2); ctx.fillStyle = kant; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); ctxText(ctx, F, s, x + 7, y + (F === BIG ? 5 : 4), col); };
  const stjarna = (ctx, x, y, fylld) => { STJ.forEach((q, j) => { for (let i = 0; i < 13; i++) if (q[i] !== '.') { ctx.fillStyle = q[i] === 'k' ? '#17303a' : fylld ? (q[i] === 'l' ? '#fff0a8' : '#f0b428') : '#5a7a84'; ctx.fillRect(x + i, y + j, 1, 1); } }); };
  function bollXY() {
    const M = match, j = PLAN.jag, h = PLAN.hon, a = [h[0] - 5, h[1] - 32], b = [j[0] + 6, j[1] - 32];
    if (M.fas === 'till') { const u = M.u; return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u - Math.sin(Math.min(1, u) * Math.PI) * 46 + Math.max(0, u - 1) * 60, my: h[1] }; }
    if (M.fas === 'fran') { const u = M.u, ut = M.klarar ? 0 : 1; return { x: b[0] + (a[0] + ut * 12 - b[0]) * u, y: b[1] + (a[1] + ut * 34 - b[1]) * u - Math.sin(u * Math.PI) * (M.smash ? 26 : 46), my: h[1] }; }
    return { x: a[0] - 1, y: a[1] + 14 - Math.abs(Math.sin(M.t * 5)) * 8, my: h[1] };
  }
  function ritaSpel(ctx) {   // mätaren vid slottet, ställningen i matchen (skärmkoordinater)
    const Sr = synligRuta(VH), q = stangRuta(), cx = VW >> 1;
    if (lage !== 'slott' && lage !== 'volley') return;
    ctx.fillStyle = '#fff6dc'; ctx.fillRect(q[0], q[1], 24, 24); ctx.fillStyle = '#c9323a'; ctx.fillRect(q[0] + 1, q[1] + 1, 22, 22); ctx.fillStyle = '#fff6dc';
    for (let k = 0; k < 10; k++) { ctx.fillRect(q[0] + 7 + k, q[1] + 7 + k, 2, 2); ctx.fillRect(q[0] + 16 - k, q[1] + 7 + k, 2, 2); }
    if (lage === 'slott' && bygge) {
      const steg = S.slott.del.length, D = DELAR[steg]; if (!D) return;
      plaka(ctx, `${steg + 1}/${DELAR.length} · ${D.namn}`, cx, Sr.y0 + 8, BIG);
      const w = 164, x0 = cx - (w >> 1), y = Sr.y1 - 34, u = byggLage(bygge.t, steg);
      ctx.fillStyle = '#fff6dc'; ctx.fillRect(x0 - 3, y - 3, w + 6, 18); ctx.fillStyle = '#123a4a'; ctx.fillRect(x0 - 2, y - 2, w + 4, 16);
      for (let x = 0; x < w; x++) { const b = byggBetyg((x + 0.5) / w); ctx.fillStyle = b === 3 ? '#4cc06a' : b === 2 ? '#f0b428' : '#d8644c'; ctx.fillRect(x0 + x, y, 1, 12); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0 + x, y, 1, 2); ctx.fillStyle = 'rgba(30,16,30,.25)'; ctx.fillRect(x0 + x, y + 10, 1, 2); }
      const mx = Math.round(x0 + u * (w - 1)); ctx.fillStyle = '#17151a'; ctx.fillRect(mx - 3, y - 6, 7, 24); ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 2, y - 5, 5, 22); ctx.fillStyle = '#ffd860'; ctx.fillRect(mx - 1, y - 5, 2, 22);
      for (let k = 0; k < DELAR.length; k++) stjarna(ctx, cx - 40 + k * 17, Sr.y0 + 28, S.slott.del[k] > 1);
      if (hint > 0) plaka(ctx, $t('TRYCK NÄR VISAREN ÄR I DET GRÖNA'), cx, y - 22);
      if (bygge.betyg && t - bygge.vis < 0.9) { const s = bygge.betyg === 3 ? $t('PERFEKT!') : bygge.betyg === 2 ? $t('BRA!') : $t('LITE SNETT'); ctxText(ctx, BIG, s, cx - (textW(BIG, s) >> 1) + 1, Sr.y0 + 43, '#123a4a'); ctxText(ctx, BIG, s, cx - (textW(BIG, s) >> 1), Sr.y0 + 42, bygge.betyg === 3 ? '#8af0a0' : '#ffe08a'); }
    }
    if (lage === 'volley' && match) {
      plaka(ctx, $t`DU ${match.jag} – ${match.hon} VERA`, cx, Sr.y0 + 8, BIG);
      if (match.textT > 0) { const s = match.text; ctxText(ctx, BIG, s, cx - (textW(BIG, s, 2) >> 1) + 1, Sr.y0 + 33, '#123a4a', 2); ctxText(ctx, BIG, s, cx - (textW(BIG, s, 2) >> 1), Sr.y0 + 32, '#ffe08a', 2); }
      else if (match.jag + match.hon === 0) plaka(ctx, $t('TRYCK NÄR RINGEN ÄR GRÖN'), cx, Sr.y1 - 22);
    }
  }
  function ring(ctx, x, y, r, c) { ctx.fillStyle = c; const n = Math.max(24, Math.round(r * 7)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } }

  return {
    viewMax: { w: TW, h: TH },
    get worldX() { return fokus().x; }, get worldY() { return fokus().y; },
    update(dt) {
      t += dt; banner += dt; if (hint > 0) hint -= dt; syncView();
      if (fade.phase === 1) { fade.a = Math.min(1, fade.a + dt * 2.6); if (fade.a >= 1) { fade.phase = 0; const cb = fade.cb; fade.cb = null; cb?.(); return; } }
      else if (fade.phase === 2) { fade.a = Math.max(0, fade.a - dt * 1.8); if (fade.a <= 0) fade.phase = 0; }
      if (lage === 'strand' && fade.phase !== 1) {
        const d = djup(walker.px, walker.py); walker.speed = d > 12 ? SIM : d > 3 ? SIM + 10 : GANG;
        walker.update(dt);
        if (bad && !doppat && iDjupt()) dopp();
        if (!A.attract && walker.px >= TW - 8 && walker.py < 262) tillStan();
      }
      updLiv(dt);
      const c = camTarget(); cam.x += (c.x - cam.x) * Math.min(1, dt * 8); cam.y += (c.y - cam.y) * Math.min(1, dt * 8);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const N = night(), D = dusk(), cx = Math.round(cam.x), cy = Math.round(cam.y);
      ctx.drawImage(skyCanvas(VW, N, D), 0, Math.min(0, Math.round(-cy * 0.3)));
      const bk = kullCanvas(N), off = -Math.round(cx * 0.5) % bk.width, by = Math.round(100 - bk.height - cy * 0.95);
      for (let x = off; x < VW; x += bk.width) ctx.drawImage(bk, x, by);
      ctx.drawImage(ground(), -cx, -cy);
      ctx.save(); ctx.translate(-cx, -cy);
      ritaVagor(ctx, cx - 2, cx + VW + 2, t, N);
      ritaBadlina(ctx, Math.max(96, cx - 10), Math.min(BRYGGA.plan[0] - 90, cx + VW + 10), G.BOTTOM + 8, t);
      ritaBrygga(ctx);
      const items = [], syns = (x, m = 90) => x > cx - m && x < cx + VW + m;
      const in_ = (x, fy, draw, m) => { if (syns(x, m)) items.push({ fy, draw }); };
      in_(KIOSK.x + 56, KIOSK.y, () => { ritaKiosk(ctx, N || D, oppet(), (c, x, y) => drawPerson(c, x, y + 4, ALVA, 'down', Math.sin(t * 1.3) > 0.8 ? 4 : 0)); if (S.samling) for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; ctx.fillStyle = ['#f8b4a8', '#fff8ec', '#f09048'][k % 3]; ctx.fillRect(Math.round(KIOSK.x + 11 + Math.cos(a) * 8) - 1, Math.round(KIOSK.y - 28 + Math.sin(a) * 8) - 1, 2, 2); } }, 120);
      HYTTER.forEach((H, i) => in_(H.x, H.y, () => ritaHytt(ctx, H, N, oppnaHytt === i)));
      in_(TORN.x, TORN.y, () => { ritaTorn(ctx, N); if (oppet()) drawPerson(ctx, TORN.x, TORN.y - 41, NOA, Math.sin(t * 0.4) > 0 ? 'down' : 'left', 5); });
      for (let k = 0; k < NATBITAR; k++) in_(NAT.x, natFot(k), () => ritaNat(ctx, k));
      for (const [i, h] of HANDDUKAR.entries()) {
        in_(h.x, h.y - 6, () => ritaHandduk(ctx, h, i));
        in_(h.x, h.y - 7.5, () => ritaStrandparasoll(ctx, h.x + 22, h.y - 8, h.p));
      }
      for (const s of solare) in_(s.h.x, s.h.y - 5, () => ritaLiggande(ctx, s.h.x, s.h.y, s.look));
      if (lage === 'sol' && sol) in_(sol.h.x, sol.h.y - 4.5, () => { ritaLiggande(ctx, sol.h.x, sol.h.y, jagLook()); if (hand) ritaGlass(ctx, sol.h.x - 2, sol.h.y - 7, hand.typ); });
      in_(SLOTT.x, SLOTT.y, () => { ritaSlott(ctx, SLOTT.x, SLOTT.y, S.slott.del); if (S.slott.del.length) { ritaHink(ctx, SLOTT.x + 41, SLOTT.y + 2); ritaSpade(ctx, SLOTT.x + 50, SLOTT.y); } });
      in_(BARNSLOTT.x, BARNSLOTT.y, () => ritaSlott(ctx, BARNSLOTT.x, BARNSLOTT.y - 1, [2, 1, 1]));
      for (const b of barn) in_(b.x, b.y + 0.1, () => drawPerson(ctx, b.x, b.y, b.look, b.dir, Math.sin(t * 3 + b.f) > 0.2 ? 5 : 6));
      for (const x of LYKTOR) in_(x, LYKT_Y, () => ritaLykta(ctx, x, N || D));
      items.push({ fy: LYKT_Y + 0.1, draw: () => ritaSlinga(ctx, cx, VW, t, N || D) });
      for (const [x, y] of BANKAR) in_(x, y, () => ritaBank(ctx, x, y));
      for (const [x, y] of KORGAR) in_(x, y, () => ritaPapperskorg(ctx, x, y));
      in_(DUSCH.x, DUSCH.y, () => ritaDusch(ctx, dusch > 0, t)); in_(SKYLT.x, SKYLT.y, () => ritaSkylt(ctx)); in_(HALLPLATS.x, HALLPLATS.y, () => ritaHallplats(ctx));
      for (let y = BRYGGA.y0 + 18; y < BRYGGA.plan[1]; y += 28) for (const x of [BRYGGA.x0 - 1, BRYGGA.x1]) in_(x, y, () => ritaPale(ctx, x, y));
      in_(BOJ.x, BOJ.y, () => ritaBoj(ctx, t, bojTagen));
      for (const s of kvarSnackor()) in_(s.x, s.y, () => ritaSnacka(ctx, s.x, s.y, s.typ, t));
      for (const m of masar) in_(m.x, m.flyg ? TH + 5 : m.y, () => ritaMas(ctx, m.x, m.y, m.dir, m.flyg > 0, t));
      for (const o of flanor) in_(o.x, o.y, () => drawPerson(ctx, o.x, o.y, o.look, o.dir, o.vila <= 0 ? WALK_SEQ[Math.floor(t * 7 + o.x * 0.05) % 4] : 0));
      for (const s of simmare) in_(s.x, s.y, () => { const d = djup(s.x, s.y); iVatt(ctx, s.x, s.y, s.look.kid ? Math.min(d, 13) : d, (k) => drawPerson(ctx, s.x, s.y + k, s.look, s.dir > 0 ? 'right' : 'left', WALK_SEQ[Math.floor(t * 3 + s.f) % 4])); if (s.ring) ritaBadring(ctx, s.x, s.y + 3, s.ring); });
      // Vera och bollen
      const M = match, honSlar = M && ((M.fas === 'till' && M.u < 0.22) || (M.fas === 'fran' && M.klarar && M.u > 0.86) || M.fas === 'vanta');
      in_(vera.x, vera.y, () => drawPerson(ctx, vera.x, vera.y - (M?.fas === 'fran' && M.u > 0.8 ? 3 : 0), VERA, 'left', honSlar ? 10 : M && M.fas === 'fran' ? WALK_SEQ[Math.floor(t * 9) % 4] : Math.sin(t * 2) > 0.6 ? 4 : 0));
      if (M) { const b = bollXY(); items.push({ fy: TH, draw: () => {
        if (M.fas === 'till') { const s = slagTyp(M.u), rr = 13 + Math.max(0, 1 - M.u) * 30; ring(ctx, PLAN.jag[0] + 4, PLAN.jag[1] - 28, 13, 'rgba(255,246,220,.55)'); ring(ctx, PLAN.jag[0] + 4, PLAN.jag[1] - 28, rr, s === 'prick' ? '#4ce07a' : s === 'ok' ? '#a8e878' : '#ffffff'); }
        ritaBoll(ctx, b.x, b.y, b.my, M.r); } }); }
      else in_(PLAN.x0 + 30, PLAN.y1 - 6, () => ritaBoll(ctx, PLAN.x0 + 26, PLAN.y1 - 11, PLAN.y1 - 6));
      // andra spelare – i vattnet sjunker de också
      const andra = worldFolksHere(A);
      items.push(...folkDrawables(A, t).map((d) => { const f = andra.find((q) => Math.abs(q.y - d.fy) < 0.6); const dj = f ? djup(f.x, f.y) : 0; return dj > 1 ? { fy: d.fy, draw: (c) => iVatt(c, f.x, f.y, dj, (k) => { c.save(); c.translate(0, k); d.draw(c); c.restore(); }) } : d; }));
      // spelaren
      if (lage === 'strand' || lage === 'slott' || lage === 'volley') {
        const L0 = A.avatar.look, dj = djup(walker.px, walker.py); if (bad) A.avatar.look = BL;
        const me = selfDrawable(A, walker, t, { folksHere: andra.length }); A.avatar.look = L0;
        items.push({ fy: me.fy, draw: () => {
          if (lage === 'volley' && M) { const sving = M.sving && t - M.sving < 0.28, redo = M.fas === 'till' && M.u > 0.55; drawPerson(ctx, walker.px, walker.py - (sving ? 4 : 0), jagLook(), 'right', sving || redo ? 10 : WALK_SEQ[Math.floor(t * 5) % 4]); return; }
          if (lage === 'slott') { drawPerson(ctx, walker.px, walker.py, jagLook(), 'right', bygge?.betyg && t - bygge.vis < 0.5 ? 10 : Math.sin(t * 6) > 0 ? 5 : 6); return; }
          iVatt(ctx, walker.px, walker.py, dj, (k) => { ctx.save(); ctx.translate(0, k); if (bad) A.avatar.look = BL; me.draw(ctx); A.avatar.look = L0; ctx.restore(); });
          if (hand && dj < 12) ritaGlass(ctx, walker.px + (walker.dir === 'left' ? -9 : 9), walker.py - 12 + dj, hand.typ);
        } });
      } else if (lage === 'hopp' && hopp) {
        const p = hoppXY(); items.push({ fy: TH + 1, draw: () => {
          if (p.land) { drawPerson(ctx, p.x, p.y, jagLook(), 'left', WALK_SEQ[Math.floor(t * 9) % 4]); return; }
          const H = hopp.H.id, varv = H === 'salto' ? -Math.floor(p.u * 5) : H === 'svan' ? (p.u < 0.45 ? 0 : p.u < 0.7 ? -1 : -2) : 0;
          const s = personSprite(jagLook(), 'left', H === 'bomb' ? 5 : 10);
          ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y) - 20); ctx.rotate(varv * Math.PI / 2); ctx.drawImage(s, -12, -20); ctx.restore();
        } });
      }
      for (const q of plask) if (q.t >= 0) items.push({ fy: q.y + 12, draw: () => { ritaPlask(ctx, q.x, q.y + 8, q.t / 0.9); if (q.k > 1.2) { ritaPlask(ctx, q.x - 9, q.y + 6, q.t / 0.9); ritaPlask(ctx, q.x + 9, q.y + 6, q.t / 0.9); } } });
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      ctx.restore();
      if (N || D) {
        ctx.fillStyle = N ? 'rgba(14,20,60,0.48)' : 'rgba(110,60,120,0.16)'; ctx.fillRect(0, 0, VW, VH);
        if (D) { ctx.fillStyle = 'rgba(255,150,80,0.15)'; ctx.fillRect(0, 0, VW, VH); }
        ctx.save(); ctx.translate(-cx, -cy); ctx.globalCompositeOperation = 'lighter';
        const sken = (x, y, r, a) => { if (!syns(x, r)) return; const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,200,120,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
        for (const x of LYKTOR) sken(x, LYKT_Y - 50, 64, N ? 0.34 : 0.16);
        sken(KIOSK.x + 56, KIOSK.y - 24, 78, N ? 0.3 : 0.14);
        ctx.restore();
      }
      ctx.save(); ctx.translate(-cx, -cy); talk.draw(ctx, { x0: cx, x1: cx + VW }); ctx.restore();
      if (foto.pa) { if (fade.a > 0) { ctx.fillStyle = `rgba(10,10,16,${fade.a.toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); } return; }
      const Sr = synligRuta(VH);
      ritaSpel(ctx);
      if (lage === 'strand' && !A.attract) { const dh = TW - walker.px; if (dh < 300 && walker.py < 262) drawRiktning(ctx, Math.min(VW - 8, TW - cx - 10), Math.max(Sr.y0 + 20, Math.min(Sr.y1 - 24, 88 - cy)), $t('PIXELSTADEN'), 1, t, '#c9323a', '#5a1018', (300 - dh) / 120, IKON.stad); }
      if (lage === 'sol' && sol) { const n = Math.ceil(SOLTID - sol.t); plaka(ctx, $t`SOLAR … ${n}`, VW >> 1, Sr.y0 + 8); }
      if (banner < 4 && lage === 'strand') { const a = banner < 0.4 ? banner / 0.4 : banner > 3.4 ? (4 - banner) / 0.6 : 1; ctx.globalAlpha = Math.max(0, a); const s = $t('PIXELSTRANDEN'), s2 = $t('BAD, SANDSLOTT, VOLLEY OCH GLASS'), w = Math.max(textW(BIG, s, 2), textW(SMALL, s2)) + 20, y = Sr.y0 + 14; ctx.fillStyle = 'rgba(18,58,74,.9)'; ctx.fillRect((VW - w) >> 1, y, w, 32); ctx.fillStyle = '#7cd8dc'; ctx.fillRect((VW - w) >> 1, y, w, 1); ctx.fillStyle = '#f0d8a4'; ctx.fillRect((VW - w) >> 1, y + 30, w, 2); ctxText(ctx, BIG, s, (VW - textW(BIG, s, 2)) >> 1, y + 4, '#ffe08a', 2); ctxText(ctx, SMALL, s2, (VW - textW(SMALL, s2)) >> 1, y + 22, '#f4f1ea'); ctx.globalAlpha = 1; }
      const s = hover && lage === 'strand' && spotAt(hover.x + cx, hover.y + cy);
      if (s) { const w = textW(SMALL, s.label) + 10, x = Math.round(Math.max(2, Math.min(VW - w - 2, hover.x - w / 2))), y = Math.max(Sr.y0 + 2, hover.y - 22); ctx.fillStyle = 'rgba(20,18,26,.9)'; ctx.fillRect(x, y, w, 11); ctxText(ctx, SMALL, s.label, x + 5, y + 3, '#ffd23f'); }
      if (fade.a > 0) { ctx.fillStyle = `rgba(10,10,16,${fade.a.toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
    },
    down(sx, sy) {
      if (fade.phase === 1 || lage === 'hopp' || lage === 'sol') return;
      if (lage === 'slott' || lage === 'volley') {
        if (inR(sx, sy, stangRuta())) { play('click'); if (lage === 'slott') slutaBygge(); else { match = null; lage = 'strand'; } return; }
        if (lage === 'slott') byggSlag(); else slag();
        return;
      }
      hover = { x: sx, y: sy };
      const x = sx + cam.x, y = sy + cam.y;
      const fk = folkTapAt(A, x, y); if (fk) { openSpelarkort(A, fk); return; }
      const s = spotAt(x, y);
      const o = !s && folkAt(x, y); if (o) { walker.walkTo(o.x + (walker.px < o.x ? -14 : 14), o.y + 2, () => { o.vila = Math.max(o.vila, 4); talk.say(o.rad, () => ({ x: o.x, y: o.y - 34 }), 3.5, { voice: o.look }); }); return; }
      if (s) { walker.walkTo(s.go[0], s.go[1], () => { if (Math.hypot(walker.px - s.go[0], walker.py - s.go[1]) < 30) s.act(); }); return; }
      if (!bad && iVatten(x, y) && y > strandlinje(x) + 10) { walker.walkTo(x, strandlinje(x) + 2, saknarBad); return; }
      if (x > KAJ_X && x > TW - 40 && y < 262) { walker.walkTo(TW - 3, Math.max(134, Math.min(250, y))); return; }
      walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx, y: sy }; },
    key(k) { if (k === ' ' && (lage === 'slott' || lage === 'volley')) { if (lage === 'slott') byggSlag(); else slag(); return true; } return false; },
    exit() { talk.clear(); g.save?.(); },
    _debug: {
      pos: () => ({ x: walker.px, y: walker.py }), cam: () => ({ ...cam }),
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); Object.assign(cam, camTarget()); },
      walkable: (x, y) => walker.walkable(x, y), spots: () => spots().map((s) => ({ id: s.id, r: s.r })),
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      prat: () => talk.text(), lage: () => lage, bad: () => bad, djup: () => djup(walker.px, walker.py), hand: () => hand?.typ || null,
      snackor: () => kvarSnackor().map((s) => ({ ...s })), stang: stangRuta, sista: () => sista, plask: () => plask.length,
      bygge: () => (bygge ? { steg: S.slott.del.length, u: byggLage(bygge.t, S.slott.del.length), t: bygge.t } : null),
      byggTill: (u) => { const w = 2.1 + S.slott.del.length * 0.42; bygge.t = Math.acos(1 - 2 * u) / w; while (bygge.t < 0.3) bygge.t += 2 * Math.PI / w; },
      match: () => (match ? { jag: match.jag, hon: match.hon, fas: match.fas, u: match.u } : null),
      matchTill: (u) => { match.t = u * bollTid(match.slag); match.u = u; }, matchMissar: () => { if (match) match.klarar = false; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) updLiv(1 / 30); }, prick: () => PRICK,
    },
  };
}
// marken målas en gång
let GROUND = null;
const ground = () => (GROUND ||= paintGround());
