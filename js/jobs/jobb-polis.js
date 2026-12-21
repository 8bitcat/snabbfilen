// 👮 POLISEN – konfrontationen på polisstationen på Kajgatan i Linnéstaden (spelarönskemål 18 dec: «a police
// job»). Fem personer ställer sig framför mätstickan på väggen. Nertill står vittnets SIGNALEMENT: hatten
// (ingen, keps eller mössa), tröjans färg, hårets färg och glasögon eller inte. Peka ut den som stämmer på
// allt (klick eller tangenterna 1–5). Rätt = «Det var jag … förlåt!» och lönen tickar; fel person = avdrag
// (fallet fortsätter); för länge = tjuven smet (missad). Fem rätt i rad = GULDSTJÄRNAN (bonus). Med vanan blir
// de andra i raden mer lika den rätta och tiden kortare.
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { fyll, STAL } from './jobb-rum.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const N = 5;
const PLATS = (i) => ({ x: 88 + i * 56, y: 150 });
const STRIP = 176;
const TROJOR = [['#d9433b', $t('RÖD')], ['#3a7bd5', $t('BLÅ')], ['#46a35a', $t('GRÖN')], ['#f0c030', $t('GUL')], ['#8e5bd1', $t('LILA')], ['#e8762a', $t('ORANGE')]];
const HAR = [['#1d1714', $t('SVART')], ['#ecd489', $t('BLONT')], ['#8a5a30', $t('BRUNT')], ['#e0602a', $t('RÖTT')]];
const HATTAR = [[null, $t('INGEN')], ['cap', $t('KEPS')], ['beanie', $t('MÖSSA')]];
const FRISYRER = ['short', 'long', 'messy', 'bun', 'side', 'wavy', 'ponytail'];
const BROTT = [$t('VEM SNODDE GLASSEN?'), $t('VEM TOG CYKELN?'), $t('VEM MÅLADE PÅ MUREN?'), $t('VEM ÅT UPP TÅRTAN?'), $t('VEM SLÄPPTE UT HUNDEN?'), $t('VEM GÖMDE NYCKLARNA?')];
const ATTR = ['hatt', 'troja', 'har', 'glas'];
const WALK = [1, 3, 2, 3];

export function makeJobbPolis(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 7919 + 1312) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const ri = (n) => (rnd() * n) | 0;
  const wage = 13;
  let fall = null, streak = 0, auto = true, nr = 0;
  const patience = () => Math.max(6, 12 / (P.pace || 1));
  const likhet = () => ((P.pace || 1) > 1.15 ? 1 : rnd() < 0.5 ? 1 : 2);   // hur många drag de andra skiljer sig på

  const lika = (a, b) => ATTR.every((k) => a[k] === b[k]);
  function personLook(d) {
    const L = makeLook(rnd);
    return { ...L, kid: false, bag: null, phones: false, beard: false, top: rnd() < 0.5 ? 'tee' : 'hoodie', shirt: TROJOR[d.troja][0], accent: TROJOR[d.troja][0],
      hair: HAR[d.har][0], style: FRISYRER[ri(FRISYRER.length)], hat: HATTAR[d.hatt][0], cap: '#3a3a44', glasses: d.glas ? 'square' : false };
  }
  function nyttFall(force = null) {
    const tjuv = force || { hatt: ri(3), troja: ri(TROJOR.length), har: ri(HAR.length), glas: rnd() < 0.5 };
    const rad = [tjuv];
    let varv = 0;
    while (rad.length < N && varv++ < 200) {
      const d = { ...tjuv }, n = likhet();
      const drag = [...ATTR].sort(() => rnd() - 0.5).slice(0, n);
      for (const k of drag) {
        if (k === 'hatt') d.hatt = (d.hatt + 1 + ri(2)) % 3;
        else if (k === 'troja') d.troja = (d.troja + 1 + ri(TROJOR.length - 1)) % TROJOR.length;
        else if (k === 'har') d.har = (d.har + 1 + ri(HAR.length - 1)) % HAR.length;
        else d.glas = !d.glas;
      }
      if (!rad.some((q) => lika(q, d))) rad.push(d);
    }
    for (let i = rad.length - 1; i > 0; i--) { const j = ri(i + 1); [rad[i], rad[j]] = [rad[j], rad[i]]; }
    fall = { tjuv, rad: rad.map((d) => ({ d, look: personLook(d), sa: null, saT: 0 })), svar: rad.findIndex((d) => d === tjuv), t: patience(), dur: patience(), st: 'in', k: 0, brott: BROTT[(nr++ + ri(3)) % BROTT.length] };
    play('door');
  }
  function pekaUt(i) {
    if (done || !fall || fall.st !== 'vantar') return null;
    const p = fall.rad[i]; if (!p) return null;
    const Pp = PLATS(i);
    if (i === fall.svar) {
      stats.ok++; streak++; fall.st = 'loste'; fall.k = 1.4;
      p.sa = $t('DET VAR JAG … FÖRLÅT!'); p.saT = 1.4;
      pops.add(Pp.x, 70, $t('RÄTT!'), '#8ae08a'); pops.add(Pp.x, 82, `+${wage} kr`, '#ffd23f'); play('ok');
      if (streak % 5 === 0) { stats.boxes++; pops.add(FW / 2, 36, $t('GULDSTJÄRNAN!'), '#ffd23f'); play('fanfare'); }
      return 'ok';
    }
    stats.fel++; streak = 0; play('miss');
    p.sa = $t('INTE JAG!'); p.saT = 1.1;
    pops.add(Pp.x, 70, $t('FEL PERSON'), '#ff6a6a');
    return 'fel';
  }
  function update(dt) {
    pops.update(dt);
    if (fall) {
      for (const p of fall.rad) if (p.saT > 0) p.saT -= dt;
      if (fall.st === 'in') { fall.k += dt * 1.6; if (fall.k >= 1) { fall.k = 1; fall.st = 'vantar'; } }
      else if (fall.st === 'loste' || fall.st === 'smet') { fall.k -= dt; if (fall.k <= 0) { fall.st = 'ut'; fall.k = 1; } }
      else if (fall.st === 'ut') { fall.k -= dt * 1.6; if (fall.k <= 0) fall = null; }
      else if (fall.st === 'vantar' && !done) {
        fall.t -= dt;
        if (fall.t <= 0) { stats.miss++; streak = 0; fall.st = 'smet'; fall.k = 1.2; play('miss'); pops.add(FW / 2, 60, $t('TJUVEN SMET …'), '#ff6a6a'); }
      }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) {
      done = true; play('fanfare');
      // 🚨 efter passet väntar ett larm ute i staden: en tjuv att jaga (js/city/tjuvjakt.js)
      if (stats.ok > 0 && g.polis) { g.polis.larm = g.day | 0; g.save?.(); }
      return;
    }
    if (auto && !fall && t > 0.6) nyttFall();
  }

  // ---------- bilden ----------
  // Omritad 21 dec («gör om allting så det blir fint»): vi ser konfrontationsrummet genom spegelrutan. Väggen är
  // målade betongblock, mätstickan en stor tavla med mörk överlist, och fem spotlights i taket lyser var och en
  // ner på sin plats (ljuskäglor i två platta toner på tavlan och ljusa fläckar på golvet). Till höger dörren
  // som de misstänkta kommer in genom, med nödutgångsskylt och kamera. Nertill spegelrutans tätningslist och
  // fönsterbänken i stål som jag står vid. Platta toner med ramp (js/jobs/jobb-rum.js), ljuset uppifrån.
  let BG = null;
  function paintBg() {
    if (BG) return BG;
    const Pz = new Pix(FW, FH);
    const TAK_Y = 19, TV = { x0: 38, x1: 335, y0: 22, y1: 142 }, GOLV_Y = 147, BANK_Y = 170;   // (fötterna står på y 150)
    const LAMPOR = [0, 1, 2, 3, 4].map((i) => PLATS(i).x);
    const BET = [0x3e434c, 0x525862, 0x666d78, 0x7a828c, 0x8e96a0];            // målade betongblock
    const TAK = [0x1a1d24, 0x23272f, 0x2d323b, 0x3a404a, 0x4a515c];
    const TAVLA = [0x6c7480, 0x848c98, 0x9aa2ac, 0xb0b8c0, 0xc6ccd2];
    const LIST = [0x141a28, 0x1c2434, 0x262f44, 0x364260];
    const GOLV = [0x22252c, 0x2c3038, 0x363b44, 0x41474f, 0x4e555e];
    const DORR = [0x26344a, 0x34486a, 0x46608a, 0x5a78a4, 0x7894bc];
    // ---- väggen: block 24×12 i förband (ljus kant uppe/vänster, fog nere/höger) ----
    fyll(Pz, 0, TAK_Y, FW - 1, GOLV_Y - 1, (X, Y) => {
      const j = Y - TAK_Y, r = Math.floor(j / 12), ry = j - r * 12, rx = (X + (r & 1) * 12) % 24;
      if (ry === 11 || rx === 23) return BET[1];
      if (ry === 0 || rx === 0) return BET[4];
      if (ry === 10 || rx === 22) return BET[2];
      return BET[3];
    });
    // ---- taket: akustikplattor och listen med fem spotlights ----
    fyll(Pz, 0, 0, FW - 1, TAK_Y - 4, (X, Y) => ((X % 48) === 47 || (Y % 8) === 7 ? TAK[1] : TAK[2]));
    Pz.hl(0, TAK_Y - 3, FW, TAK[4]); Pz.hl(0, TAK_Y - 2, FW, TAK[3]); Pz.hl(0, TAK_Y - 1, FW, TAK[0]);
    for (let i = 0; i < 3; i++) Pz.darken(0, TAK_Y + i, FW, 1, 0.7 + i * 0.1);
    // ---- mätstickan: tavlan med mörk överlist ----
    fyll(Pz, TV.x0, TV.y0, TV.x1, 31, (X, Y) => (Y === TV.y0 ? LIST[3] : Y === 31 ? LIST[0] : X === TV.x0 ? LIST[2] : LIST[1]));
    for (const x of [TV.x0 + 4, TV.x1 - 4]) { Pz.px(x, 26, STAL[3]); Pz.px(x, 27, STAL[1]); }
    fyll(Pz, TV.x0, 32, TV.x1, TV.y1, (X, Y) => {
      if (X === TV.x0) return TAVLA[4];
      if (X === TV.x1 || Y === TV.y1) return TAVLA[0];
      let k = 2;
      for (const lx of LAMPOR) {
        const d = Math.abs(X - lx), f = (Y - 32) / (TV.y1 - 32);
        if (d <= 4 + f * 7) { k = 4; break; }
        if (d <= 9 + f * 13) k = 3;
      }
      return TAVLA[k];
    });
    Pz.vl(TV.x1 + 1, TV.y0 + 1, TV.y1 - TV.y0 + 1, 0x000000, 0.3); Pz.vl(TV.x0 - 1, TV.y0, TV.y1 - TV.y0 + 1, BET[0]);
    for (let cm = 0; cm <= 9; cm++) {
      const y = 140 - cm * 12;
      if (cm === 9) { Pz.hl(TV.x0, y, TV.x1 - TV.x0 + 1, 0x2a3040); continue; }
      if (cm % 5 === 0) { Pz.hl(TV.x0 + 1, y, TV.x1 - TV.x0 - 1, 0x2a3040); Pz.hl(TV.x0 + 1, y + 1, TV.x1 - TV.x0 - 1, 0x000000, 0.18); }
      else Pz.hl(TV.x0 + 1, y, TV.x1 - TV.x0 - 1, TAVLA[0]);
      for (const x of [TV.x0 + 1, TV.x1 - 5]) Pz.hl(x, y + 6, 4, TAVLA[0]);                    // halvstrecken vid kanterna
      if (cm % 2 === 0 && cm) {                                                             // skyltarna med längden
        const w = textW(SMALL, String(150 + cm * 6)) + 4;
        Pz.rect(14, y - 4, w, 8, 0x2a3040); Pz.hl(14, y - 4, w, 0x3c4660); Pz.hl(14, y + 3, w, 0x1c2230);
        Pz.hl(14, y + 4, w, 0x000000, 0.3); Pz.px(TV.x0 - 2, y, 0x2a3040); Pz.px(TV.x0 - 3, y, 0x2a3040);
      }
    }
    // ---- högtalaren (vänster) och kameran (höger) ----
    fyll(Pz, 16, 24, 28, 33, (X, Y) => (X === 16 || Y === 24 ? STAL[3] : X === 28 || Y === 33 ? STAL[0] : (X + Y) % 2 ? STAL[1] : STAL[2]));
    Pz.px(26, 26, 0xe04848); Pz.hl(17, 34, 12, 0x000000, 0.3);
    fyll(Pz, 356, 40, 370, 45, (X, Y) => (Y === 40 ? 0xeef0f0 : Y === 45 ? 0x8a9098 : X === 370 ? 0x9aa0a8 : 0xc8ccd0));
    Pz.rect(353, 41, 3, 4, 0x1e2028); Pz.px(354, 42, 0x6a8ad8); Pz.px(368, 42, 0xe04848);
    Pz.rect(371, 38, 2, 5, STAL[1]); Pz.rect(373, 36, 3, 9, STAL[2]); Pz.vl(373, 36, 9, STAL[3]); Pz.hl(356, 46, 15, 0x000000, 0.3);
    // ---- dörren där de misstänkta kommer in, med nödutgångsskylten ----
    const D = { x0: 344, x1: 371, y0: 96 };
    fyll(Pz, D.x0, D.y0, D.x1, GOLV_Y - 1, (X, Y) => {
      if (Y === D.y0) return STAL[4];
      if (X === D.x0) return STAL[3];
      if (X === D.x1) return STAL[0];
      if (Y === D.y0 + 1 || X === D.x0 + 1) return STAL[2];
      if (X === D.x1 - 1) return STAL[1];
      if (Y === GOLV_Y - 1) return 0x14161c;                                                 // springan under
      if (Y >= GOLV_Y - 10) return Y === GOLV_Y - 10 ? STAL[4] : Y === GOLV_Y - 2 ? STAL[1] : STAL[2];   // sparkplåten
      return X === D.x0 + 2 ? DORR[3] : X === D.x1 - 2 ? DORR[1] : DORR[2];
    });
    Pz.vl(D.x1 + 1, D.y0 + 1, GOLV_Y - D.y0 - 1, 0x000000, 0.25);
    fyll(Pz, 351, 103, 364, 117, (X, Y) => {                                                // trådglaset
      if (X === 351 || Y === 103) return DORR[0];
      if (X === 364 || Y === 117) return DORR[4];
      if ((X - Y + 64) % 9 < 2 && X - 351 + (Y - 103) < 14) return 0x4a5c78;                 // ljusreflex
      return (X - 351) % 3 === 0 || (Y - 103) % 3 === 0 ? 0x34445c : 0x1e2a3e;
    });
    Pz.rect(347, 124, 2, 5, STAL[2]); Pz.hl(347, 126, 6, STAL[4]); Pz.hl(348, 127, 5, STAL[1]);   // handtaget
    fyll(Pz, 350, 86, 365, 93, (X, Y) => (X === 350 || Y === 86 ? 0x6ad88a : X === 365 || Y === 93 ? 0x145a32 : 0x1e8a4a));
    Pz.hl(353, 90, 7, 0xfff8ec); Pz.px(358, 89, 0xfff8ec); Pz.px(358, 91, 0xfff8ec); Pz.px(357, 88, 0xfff8ec); Pz.px(357, 92, 0xfff8ec);
    Pz.rect(361, 88, 2, 5, 0xfff8ec); Pz.hl(351, 94, 15, 0x000000, 0.3);
    // ---- golvlisten och golvet (vinylplattor, ljusa fläckar under spotlightsen) ----
    for (let x = 0; x < FW; x++) {
      if (x >= D.x0 && x <= D.x1) continue;
      Pz.px(x, GOLV_Y - 4, 0x4a505a); Pz.px(x, GOLV_Y - 3, 0x30343c); Pz.px(x, GOLV_Y - 2, 0x30343c); Pz.px(x, GOLV_Y - 1, 0x22252b);
    }
    fyll(Pz, 0, GOLV_Y, FW - 1, BANK_Y - 2, (X, Y) => {
      const j = Y - GOLV_Y, r = j < 9 ? 0 : 1, ry = r ? j - 9 : j, rx = (X + r * 12) % 24;
      const lj = LAMPOR.some((lx) => ((X - lx) / 19) ** 2 + ((Y - 153) / 6) ** 2 < 1) ? 1 : 0;
      if (ry === 8 || rx === 23) return GOLV[1 + lj];
      if (ry === 0) return GOLV[3 + lj];
      return GOLV[2 + lj];
    });
    for (let i = 0; i < 3; i++) Pz.darken(0, GOLV_Y + i, FW, 1, 0.6 + i * 0.13);
    for (let x = TV.x0; x <= TV.x1; x++) { const g = ((x >> 3) & 1) ? 0xc89a28 : 0xf0c040; Pz.px(x, 166, g); Pz.px(x, 167, 0x8a6414); }   // linjen man står bakom
    // ---- spegelrutans tätningslist och fönsterbänken i stål ----
    Pz.hl(0, BANK_Y - 1, FW, 0x1c1e26);
    Pz.hl(0, BANK_Y, FW, STAL[4]); Pz.hl(0, BANK_Y + 1, FW, STAL[3]); Pz.rect(0, BANK_Y + 2, FW, 2, STAL[2]); Pz.hl(0, BANK_Y + 4, FW, STAL[1]); Pz.hl(0, BANK_Y + 5, FW, 0x1e2028);
    // ---- spotlightsen (målas sist, över taklisten) ----
    for (const lx of LAMPOR) {
      Pz.rect(lx - 6, TAK_Y - 3, 13, 3, STAL[1]); Pz.hl(lx - 6, TAK_Y - 3, 13, STAL[3]); Pz.hl(lx - 6, TAK_Y - 1, 13, STAL[0]);
      Pz.hl(lx - 4, TAK_Y, 9, 0xfff2cc); Pz.hl(lx - 3, TAK_Y + 1, 7, 0xffe6a8, 0.6);
    }
    // remsan med signalementet (oförändrad)
    for (let y = STRIP; y < FH; y++) Pz.hl(0, y, FW, 0x17151a);
    Pz.hl(0, STRIP, FW, 0x2d5aa8); Pz.hl(0, STRIP + 1, FW, 0xf0d040);
    BG = Pz.flush(); return BG;
  }
  function etiketter(ctx) {
    for (let cm = 2; cm <= 9; cm += 2) { const y = 140 - cm * 12, s = String(150 + cm * 6); ctxText(ctx, SMALL, s, 16, y - 3, '#c8d0dc'); }
  }
  function drawPersoner(ctx) {
    if (!fall) return;
    const ink = fall.st === 'in' ? 1 - fall.k : 0, ut = fall.st === 'ut' ? 1 - fall.k : 0;
    fall.rad.forEach((p, i) => {
      const Pp = PLATS(i);
      const x = Math.round(Pp.x + ink * (FW - Pp.x + 30) - ut * (Pp.x + 30));
      const moving = ink > 0 || ut > 0;
      const tjuven = i === fall.svar;
      let dir = moving ? (ink > 0 ? 'left' : 'left') : 'down', fr = moving ? WALK[Math.floor(t * 8.5 + i) % 4] : (Math.sin(t * 1.6 + i) > 0.93 ? 4 : 0);
      if (fall.st === 'loste' && tjuven) fr = 4;
      if (fall.st === 'loste' && !tjuven) fr = 10;
      if (fall.st === 'smet' && tjuven) { dir = 'right'; fr = WALK[Math.floor(t * 12) % 4]; }
      const sx = fall.st === 'smet' && tjuven ? x + Math.round((1.2 - fall.k) * 200) : x;
      ctx.fillStyle = 'rgba(10,10,20,.25)'; ctx.fillRect(sx - 6, Pp.y - 1, 12, 2);
      drawPerson(ctx, sx, Pp.y, p.look, dir, fr);
      if (!moving) {
        // nummerlappen
        ctx.fillStyle = '#17151a'; ctx.fillRect(x - 6, Pp.y + 4, 12, 10); ctx.fillStyle = '#f6f2ea'; ctx.fillRect(x - 5, Pp.y + 5, 10, 8);
        ctxText(ctx, BIG, String(i + 1), x - 3, Pp.y + 6, '#17151a');
      }
      if (p.saT > 0 && p.sa) {
        const w = textW(SMALL, p.sa) + 8, bx = Math.round(Math.max(2, Math.min(FW - w - 2, sx - w / 2))), by = Pp.y - 66;
        ctx.fillStyle = '#17151a'; ctx.fillRect(bx - 1, by - 1, w + 2, 13); ctx.fillStyle = '#f6f2ea'; ctx.fillRect(bx, by, w, 11);
        ctx.fillRect(sx - 1, by + 11, 3, 2);
        ctxText(ctx, SMALL, p.sa, bx + 4, by + 3, '#17151a');
      }
    });
  }
  // signalementet: små bilder av hatten, tröjan, håret och glasögonen
  function drawSignalement(ctx) {
    const y = STRIP + 4;
    ctxText(ctx, SMALL, $t('SIGNALEMENT'), 6, y, '#f0d040');
    if (!fall) { const s = $t('NÄSTA FALL KOMMER …'); ctxText(ctx, SMALL, s, (FW - textW(SMALL, s)) >> 1, y + 16, '#8a8a92'); return; }
    ctxText(ctx, SMALL, fall.brott, FW - textW(SMALL, fall.brott) - 6, y, '#f6f2ea');
    const d = fall.tjuv, cw = 90, cy = y + 9;
    const kort = (i, rubrik, namn, rita) => {
      const x = 8 + i * (cw + 4);
      ctx.fillStyle = '#2a2436'; ctx.fillRect(x, cy, cw, 22); ctx.fillStyle = '#56627a'; ctx.fillRect(x, cy, cw, 1);
      rita(x + 4, cy + 3);
      ctxText(ctx, SMALL, rubrik, x + 24, cy + 4, '#8a8a92');
      ctxText(ctx, SMALL, namn, x + 24, cy + 12, '#f6f2ea');
    };
    kort(0, $t('HATT'), HATTAR[d.hatt][1], (x, y0) => {
      if (d.hatt === 0) { ctx.fillStyle = '#e04848'; for (let k = 0; k < 14; k++) { ctx.fillRect(x + k, y0 + 2 + k, 2, 1); ctx.fillRect(x + 13 - k, y0 + 2 + k, 2, 1); } return; }
      ctx.fillStyle = '#5a5a66';
      if (d.hatt === 1) { ctx.fillRect(x + 2, y0 + 4, 11, 7); ctx.fillRect(x + 1, y0 + 6, 13, 5); ctx.fillRect(x + 11, y0 + 10, 6, 2); }
      else { ctx.fillRect(x + 2, y0 + 3, 12, 9); ctx.fillRect(x + 6, y0 + 1, 4, 2); ctx.fillStyle = '#7a7a86'; ctx.fillRect(x + 1, y0 + 10, 14, 3); }
    });
    kort(1, $t('TRÖJA'), TROJOR[d.troja][1], (x, y0) => { ctx.fillStyle = TROJOR[d.troja][0]; ctx.fillRect(x + 3, y0 + 2, 10, 13); ctx.fillRect(x, y0 + 3, 16, 5); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 6, y0 + 2, 4, 2); });
    kort(2, $t('HÅR'), HAR[d.har][1], (x, y0) => { ctx.fillStyle = HAR[d.har][0]; ctx.fillRect(x + 2, y0 + 2, 12, 6); ctx.fillRect(x + 1, y0 + 4, 3, 10); ctx.fillRect(x + 12, y0 + 4, 3, 10); ctx.fillStyle = '#e0a97f'; ctx.fillRect(x + 4, y0 + 6, 8, 8); });
    kort(3, $t('GLASÖGON'), d.glas ? $t('JA') : $t('NEJ'), (x, y0) => {
      ctx.fillStyle = '#e0a97f'; ctx.fillRect(x + 2, y0 + 2, 12, 12);
      if (d.glas) { ctx.fillStyle = '#17151a'; ctx.fillRect(x + 2, y0 + 6, 5, 4); ctx.fillRect(x + 9, y0 + 6, 5, 4); ctx.fillRect(x + 7, y0 + 7, 2, 1); ctx.fillStyle = '#c8e8f8'; ctx.fillRect(x + 3, y0 + 7, 3, 2); ctx.fillRect(x + 10, y0 + 7, 3, 2); }
      else { ctx.fillStyle = '#17151a'; ctx.fillRect(x + 4, y0 + 7, 2, 2); ctx.fillRect(x + 10, y0 + 7, 2, 2); }
    });
    if (fall.st === 'vantar') {
      const k = Math.max(0, fall.t / fall.dur);
      ctx.fillStyle = '#2a2430'; ctx.fillRect(8, FH - 4, FW - 16, 2); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(8, FH - 4, Math.round((FW - 16) * k), 2);
    }
  }
  function drawJag(ctx) {
    // jag i polisuniform vid glaset till vänster
    const look = A.avatar?.look || makeLook();
    drawPerson(ctx, 28, 172, { ...look, top: 'police', shirt: '#2d3a5c', accent: '#f0b429', hat: 'cap', cap: '#1e2a48', bag: null }, 'right', 0);
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 22, '#ffd23f'); }
    const h = $t('PEKA UT RÄTT PERSON · KLICKA ELLER 1–5'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, 26, '#e8eef6');
  }

  return {
    get worldX() { return 28; }, get worldY() { return 172; },
    update,
    down(x, y) {
      if (done || !fall) return;
      for (let i = 0; i < fall.rad.length; i++) { const Pp = PLATS(i); if (Math.abs(x - Pp.x) < 24 && y > Pp.y - 70 && y < Pp.y + 16) { pekaUt(i); return; } }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (/^[1-5]$/.test(k)) pekaUt(+k - 1);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      etiketter(ctx);
      drawPersoner(ctx);
      drawJag(ctx);
      // glaset: en svag reflex över rummet
      ctx.fillStyle = 'rgba(200,220,255,.06)'; ctx.fillRect(48, 12, FW - 60, 140);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 3; k++) ctx.fillRect(70 + k * 110, 14, 2, 130);
      drawSignalement(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('POLISEN') });
      if (done) { ctx.fillStyle = 'rgba(40,70,160,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, fall: fall ? { st: fall.st, svar: fall.svar, tjuv: { ...fall.tjuv }, rad: fall.rad.map((p) => ({ ...p.d })), t: +fall.t.toFixed(1) } : null }),
      force: (d) => { nyttFall(d || null); fall.st = 'vantar'; fall.k = 1; return fall.svar; },
      auto: (on) => { auto = !!on; },
      pekaUt: (i) => pekaUt(i),
      personSpot: (i) => { const Pp = PLATS(i); return { x: Pp.x, y: Pp.y - 20 }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
