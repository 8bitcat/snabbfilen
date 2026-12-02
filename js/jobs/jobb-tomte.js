// 🎁 TOMTENISSEN – jobbet i Tomtens verkstad i Tomtelandet (Carl 2026-12-02: "arbeta i tomtens verkstad"). Man står vid
// paketbänken. Uppe till vänster sitter en ÖNSKELAPP: barnets namn, LEKSAKEN det önskar sig och vilket PAPPER klappen
// ska ha. På bänken står tre färdiga klappar – var och en med en lapp som visar leksaken inuti. Bara en har både rätt
// leksak och rätt papper: tryck på den (eller 1/2/3) så åker den på bandet till tomtens säck. Rätt = lönen tickar,
// fel = avdrag, för långsamt = släden går utan klappen (missad). Ibland ska ROSETTEN knytas: tryck när visaren är i det
// gröna fältet. Åtta rätt i rad = GULDKLOCKAN (bonus). Takten följer vanan.
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, hash, mix } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const LAPP = { x: 12, y: 30, w: 132, h: 74 };                         // önskelappen
const PLATS = [{ x: 196, y: 150 }, { x: 262, y: 150 }, { x: 328, y: 150 }];   // de tre klapparna på bänken (fot)
const KNAPP = { rosett: { x: 12, y: 184, w: 132, h: 22 }, k0: { x: 164, y: 184, w: 64, h: 22 }, k1: { x: 230, y: 184, w: 64, h: 22 }, k2: { x: 296, y: 184, w: 64, h: 22 } };
const LEKSAKER = [
  { id: 'nalle', namn: $t('NALLE') }, { id: 'bil', namn: $t('BIL') }, { id: 'docka', namn: $t('DOCKA') },
  { id: 'boll', namn: $t('BOLL') }, { id: 'tag', namn: $t('TÅG') }, { id: 'robot', namn: $t('ROBOT') },
];
const PAPPER = [
  { id: 'rod', namn: $t('Rött').toUpperCase(), c: '#d8343c', l: '#f07a7a', band: '#f4f1ea' }, { id: 'gron', namn: $t('Grönt').toUpperCase(), c: '#2f9e5a', l: '#6ad08a', band: '#ffd23f' },
  { id: 'bla', namn: $t('Blått').toUpperCase(), c: '#3a7bd5', l: '#8ab4f0', band: '#f4f1ea' }, { id: 'gul', namn: $t('Gult').toUpperCase(), c: '#e8b84a', l: '#f8dc8a', band: '#d8343c' },
];
const NAMN = ['Ebba', 'Vilgot', 'Signe', 'Hugo', 'Tove', 'Melvin', 'Juni', 'Alvar', 'Stina', 'Love', 'Märta', 'Otto'];

// en leksak, ungefär 16×14 px med foten i (x, y)
export function ritaLeksak(ctx, id, x, y) {
  const R = (c, dx, dy, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + dx), Math.round(y + dy), w, h); };
  if (id === 'nalle') { R('#9a6a36', -5, -9, 10, 9); R('#b88448', -4, -15, 8, 7); R('#9a6a36', -5, -16, 3, 3); R('#9a6a36', 2, -16, 3, 3); R('#e8c89a', -2, -11, 4, 3); R('#1c1a20', -2, -13, 1, 1); R('#1c1a20', 1, -13, 1, 1); R('#1c1a20', -1, -10, 2, 1); R('#9a6a36', -7, -8, 2, 5); R('#9a6a36', 5, -8, 2, 5); R('#d8343c', -2, -8, 4, 2); }
  else if (id === 'bil') { R('#d8343c', -8, -7, 16, 5); R('#d8343c', -4, -11, 9, 4); R('#a8d0f0', -3, -10, 3, 3); R('#a8d0f0', 1, -10, 3, 3); R('#1c1a20', -6, -3, 4, 3); R('#1c1a20', 3, -3, 4, 3); R('#8a8a94', -5, -2, 2, 1); R('#8a8a94', 4, -2, 2, 1); R('#ffd23f', 7, -6, 1, 2); }
  else if (id === 'docka') { R('#f1c7a3', -3, -15, 6, 6); R('#e8c040', -4, -16, 8, 3); R('#e8c040', -4, -13, 1, 5); R('#e8c040', 3, -13, 1, 5); R('#1c1a20', -2, -12, 1, 1); R('#1c1a20', 1, -12, 1, 1); R('#d85a9a', -4, -9, 8, 7); R('#d85a9a', -5, -4, 10, 2); R('#f1c7a3', -6, -8, 2, 4); R('#f1c7a3', 4, -8, 2, 4); R('#f1c7a3', -2, -2, 1, 2); R('#f1c7a3', 1, -2, 1, 2); }
  else if (id === 'boll') { for (let j = -6; j <= 6; j++) { const w = Math.round(6.5 * Math.sqrt(1 - (j / 6.6) ** 2)); R(j < -1 ? '#3a7bd5' : j < 2 ? '#f4f1ea' : '#d8343c', -w, -7 + j, w * 2, 1); } R('#ffffff', -3, -11, 2, 2); }
  else if (id === 'tag') { R('#2f9e5a', -8, -9, 11, 7); R('#1c1a20', 3, -6, 5, 4); R('#2f9e5a', -8, -13, 6, 4); R('#a8d0f0', -7, -12, 3, 3); R('#1c1a20', 0, -13, 3, 4); R('#d8343c', -1, -14, 5, 1); R('#1c1a20', -7, -2, 4, 3); R('#1c1a20', -1, -2, 4, 3); R('#1c1a20', 4, -2, 3, 3); R('#ffd23f', 7, -5, 1, 1); R('#e0e4ea', 1, -17, 2, 2); }
  else { R('#8a8a94', -4, -15, 8, 6); R('#6ad0ff', -3, -13, 2, 2); R('#6ad0ff', 1, -13, 2, 2); R('#d8343c', -1, -18, 2, 3); R('#a8a8b2', -5, -9, 10, 7); R('#ffd23f', -3, -7, 2, 2); R('#d8343c', 1, -7, 2, 2); R('#8a8a94', -7, -8, 2, 5); R('#8a8a94', 5, -8, 2, 5); R('#6a6a72', -4, -2, 3, 2); R('#6a6a72', 1, -2, 3, 2); }
}
// en inslagen klapp med foten i (x, y)
export function ritaKlapp(ctx, pap, x, y, w = 26, h = 20) {
  const X = Math.round(x - w / 2), Y = Math.round(y - h);
  ctx.fillStyle = 'rgba(20,12,30,.25)'; ctx.fillRect(X + 1, Math.round(y) - 1, w, 3);
  ctx.fillStyle = pap.c; ctx.fillRect(X, Y, w, h); ctx.fillStyle = pap.l; ctx.fillRect(X, Y, w, 2); ctx.fillRect(X, Y, 2, h);
  ctx.fillStyle = pap.band; ctx.fillRect(X + (w >> 1) - 2, Y, 4, h); ctx.fillRect(X, Y + (h >> 1) - 2, w, 4);
  ctx.fillRect(X + (w >> 1) - 6, Y - 4, 5, 4); ctx.fillRect(X + (w >> 1) + 1, Y - 4, 5, 4);   // rosetten
}

export function makeJobbTomte(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 6151 + 2412) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 12;
  let lapp = null, streak = 0, nextT = 1.4, auto = true, rosett = null, bandU = 0, ivag = [];
  const nils = { ...makeLook(), kid: true, hat: 'santa', cap: '#2f9e5a', shirt: '#2f9e5a', pants: '#3a3a42', glasses: 'round', bag: null };
  const patience = () => Math.max(4.5, 8.5 / (P.pace || 1));
  const gap = () => (0.9 + rnd() * 0.9) / (P.pace || 1);
  const val = (arr, inte) => { let v; do { v = arr[(rnd() * arr.length) | 0]; } while (v === inte); return v; };
  // en ny önskelapp och tre klappar: den rätta, en med rätt leksak i fel papper, en med fel leksak (ibland i rätt papper)
  function nyLapp(tvinga = null) {
    if (lapp) return null;
    const lek = tvinga?.lek ? LEKSAKER.find((l) => l.id === tvinga.lek) : val(LEKSAKER), pap = tvinga?.pap ? PAPPER.find((p) => p.id === tvinga.pap) : val(PAPPER);
    const alt = [{ lek, pap, ratt: true }, { lek, pap: val(PAPPER, pap), ratt: false }, { lek: val(LEKSAKER, lek), pap: rnd() < 0.7 ? pap : val(PAPPER, pap), ratt: false }];
    for (let i = alt.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [alt[i], alt[j]] = [alt[j], alt[i]]; }
    lapp = { namn: NAMN[(rnd() * NAMN.length) | 0], lek, pap, alt, t: patience(), dur: patience(), st: 'in', k: 0 };
    play('click');
    return lapp;
  }
  const rattIndex = () => (lapp ? lapp.alt.findIndex((a) => a.ratt) : -1);
  const bonus = () => { if (streak % 8 === 0) { stats.boxes++; pops.add(FW / 2, 30, $t('GULDKLOCKAN!'), '#ffd23f'); play('fanfare'); } };
  function skicka(i) { const a = lapp.alt[i]; ivag.push({ pap: a.pap, x: PLATS[i].x, y: PLATS[i].y, k: 0 }); }
  function beslut(i) {
    if (done || !lapp || lapp.st !== 'vantar' || rosett) return null;
    const a = lapp.alt[i]; if (!a) return null;
    if (a.ratt) {
      if (rnd() < 0.3) { lapp.st = 'rosett'; lapp.vald = i; rosett = { u: 0, fart: 0.9 * (P.pace || 1), dir: 1, t: 0 }; pops.add(PLATS[i].x, 96, $t('RÄTT KLAPP – KNYT ROSETTEN!'), '#f4f1ea'); play('ok'); return 'rosett'; }
      stats.ok++; streak++; pops.add(PLATS[i].x, 96, $t`TILL ${lapp.namn.toUpperCase()}!`, '#8ae08a'); pops.add(PLATS[i].x, 108, `+${wage} kr`, '#ffd23f'); play('ok'); bonus();
      skicka(i); lapp.st = 'ut'; lapp.k = 0.7;
      return 'ratt';
    }
    stats.fel++; streak = 0; play('miss');
    pops.add(PLATS[i].x, 96, a.lek !== lapp.lek ? $t('FEL LEKSAK!') : $t('FEL PAPPER!'), '#ff6a6a');
    lapp.st = 'ut'; lapp.k = 0.7;
    return 'fel';
  }
  function knyt() {
    if (done || !rosett || !lapp) return null;
    const u = rosett.u, i = lapp.vald; rosett = null;
    if (u >= 0.38 && u <= 0.62) { stats.ok++; streak++; pops.add(PLATS[i].x, 96, $t('PERFEKT ROSETT!'), '#8ae08a'); pops.add(PLATS[i].x, 108, `+${wage} kr`, '#ffd23f'); play('ok'); bonus(); skicka(i); lapp.st = 'ut'; lapp.k = 0.7; return 'ratt'; }
    stats.fel++; streak = 0; pops.add(PLATS[i].x, 96, u < 0.38 ? $t('FÖR LÖST – ROSETTEN GICK UPP!') : $t('FÖR HÅRT – SNÖRET GICK AV!'), '#ff6a6a'); play('miss'); lapp.st = 'ut'; lapp.k = 0.7; return 'fel';
  }
  function update(dt) {
    pops.update(dt); bandU = (bandU + dt * 0.8) % 1;
    for (const p of ivag) p.k += dt; ivag = ivag.filter((p) => p.k < 1.4);
    if (rosett) { rosett.u += rosett.dir * rosett.fart * dt; if (rosett.u >= 1) { rosett.u = 1; rosett.dir = -1; } if (rosett.u <= 0) { rosett.u = 0; rosett.dir = 1; } rosett.t += dt; if (rosett.t > 6 && !done) { rosett = null; stats.miss++; streak = 0; if (lapp) { lapp.st = 'ut'; lapp.k = 0.7; } pops.add(FW / 2, 96, $t('SLÄDEN GICK UTAN KLAPPEN …'), '#ff6a6a'); play('miss'); } }
    if (lapp) {
      const L = lapp;
      if (L.st === 'in') { L.k += dt * 3; if (L.k >= 1) { L.k = 1; L.st = 'vantar'; } }
      else if (L.st === 'ut') { L.k -= dt; if (L.k <= 0) { lapp = null; nextT = gap(); } }
      else if (L.st === 'vantar' && !done) { L.t -= dt; if (L.t <= 0) { stats.miss++; streak = 0; L.st = 'ut'; L.k = 0.7; pops.add(FW / 2, 96, $t('SLÄDEN GICK UTAN KLAPPEN …'), '#ff6a6a'); play('miss'); } }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; rosett = null; play('fanfare'); return; }
    if (auto && !lapp && (nextT -= dt) <= 0) nyLapp();
  }

  // ---------- bilden ----------
  let BG = null;
  function paintBg() {
    if (BG) return BG;
    const Pz = new Pix(FW, FH);
    // timmerväggen, golvet, fönstret med snö utanför, hyllor med leksaker, girlangen, bänken och bandet till säcken
    for (let y = 0; y < 150; y++) for (let x = 0; x < FW; x++) Pz.px(x, y, (y % 12) === 11 ? 0x5a3a1e : mix(0x9a6a36, 0xb88448, hash(x >> 4, (y / 12) | 0, 3) * 0.5));
    for (let y = 150; y < 176; y++) for (let x = 0; x < FW; x++) Pz.px(x, y, (x + ((y / 8) | 0) * 13) % 40 === 0 ? 0x4a3020 : mix(0x7a5028, 0x8a5c30, hash(x >> 3, y >> 3, 4)));
    Pz.rect(286, 22, 70, 50, 0xf4f1ea); Pz.rect(289, 25, 64, 44, 0x24365c); for (let k = 0; k < 26; k++) Pz.px(290 + ((k * 37) % 62), 26 + ((k * 23) % 42), 0xffffff); Pz.vl(320, 25, 44, 0xf4f1ea); Pz.hl(289, 46, 64, 0xf4f1ea); Pz.rect(284, 70, 74, 4, 0xf4f8fc);
    for (let x = 289; x < 353; x++) { const h = 6 + Math.round(Math.sin(x / 9) * 3); for (let j = 0; j < h; j++) Pz.px(x, 68 - j, 0xe4eef8); }
    for (const sy of [58, 92]) { Pz.rect(156, sy, 118, 3, 0x5a3a1e); Pz.hl(156, sy, 118, 0x8a6236); }
    for (let x = 0; x < FW; x += 6) { const y = 10 + Math.round(Math.sin(x / 22) * 4); Pz.px(x, y, 0x2f9e5a); Pz.px(x + 1, y, 0x2f9e5a); Pz.px(x + 3, y + 1, [0xff5a5a, 0xffd23f, 0x6ab0ff][(x / 6 | 0) % 3]); }
    Pz.rect(150, 150, 234, 4, 0xd0a060); Pz.rect(150, 154, 234, 14, 0x7a5028); Pz.hl(150, 150, 234, 0xe8c080);          // bänken
    Pz.rect(360, 120, 24, 32, 0x7a5028); Pz.rect(360, 118, 24, 3, 0x9a6a36);                                              // tomtens säck till höger
    for (let y = 176; y < FH; y++) Pz.hl(0, y, FW, 0x17151a);
    BG = Pz.flush(); return BG;
  }
  function drawHyllor(ctx) { ['nalle', 'bil', 'docka', 'boll', 'tag', 'robot'].forEach((id, k) => ritaLeksak(ctx, id, 170 + (k % 3) * 44 + (k > 2 ? 8 : 0), k > 2 ? 92 : 58)); }
  function drawLapp(ctx) {
    if (!lapp || lapp.st === 'ut') return;
    const L = lapp, K = LAPP, dy = L.st === 'in' ? Math.round((1 - L.k) * -20) : 0;
    ctx.fillStyle = '#fbf3dc'; ctx.fillRect(K.x, K.y + dy, K.w, K.h); ctx.fillStyle = '#c9323a'; ctx.fillRect(K.x, K.y + dy, K.w, 12);
    ctx.fillStyle = '#1c1a20'; ctx.fillRect(K.x - 1, K.y - 1 + dy, K.w + 2, 1); ctx.fillRect(K.x - 1, K.y + K.h + dy, K.w + 2, 1); ctx.fillRect(K.x - 1, K.y + dy, 1, K.h); ctx.fillRect(K.x + K.w, K.y + dy, 1, K.h);
    ctxText(ctx, SMALL, $t('ÖNSKELAPP') + ' · ' + L.namn.toUpperCase(), K.x + 4, K.y + 3 + dy, '#f4f1ea');
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(K.x + 6, K.y + 18 + dy, 26, 24); ritaLeksak(ctx, L.lek.id, K.x + 19, K.y + 40 + dy);
    ctxText(ctx, SMALL, $t('ÖNSKAR SIG:'), K.x + 38, K.y + 18 + dy, '#8a6a4a'); ctxText(ctx, BIG, L.lek.namn, K.x + 38, K.y + 28 + dy, '#1c1a20');
    ctx.fillStyle = L.pap.c; ctx.fillRect(K.x + 6, K.y + 48 + dy, 26, 16); ctx.fillStyle = L.pap.band; ctx.fillRect(K.x + 17, K.y + 48 + dy, 4, 16);
    ctxText(ctx, SMALL, $t('PAPPER:'), K.x + 38, K.y + 48 + dy, '#8a6a4a'); ctxText(ctx, BIG, L.pap.namn, K.x + 38, K.y + 57 + dy, '#1c1a20');
    if (L.st === 'vantar' || L.st === 'rosett') { const kk = Math.max(0, L.t / L.dur); ctx.fillStyle = '#2a2430'; ctx.fillRect(K.x, K.y + K.h + 4, K.w, 3); ctx.fillStyle = kk > 0.5 ? '#46a35a' : kk > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(K.x, K.y + K.h + 4, Math.round(K.w * kk), 3); }
  }
  function drawKlappar(ctx) {
    for (const p of ivag) { const u = Math.min(1, p.k / 1.2), x = p.x + (372 - p.x) * u, y = p.y - Math.sin(u * Math.PI) * 16 - u * 20; ritaKlapp(ctx, p.pap, x, y, 26 - u * 8, 20 - u * 6); }
    if (!lapp || lapp.st === 'ut' || lapp.st === 'in') return;
    lapp.alt.forEach((a, i) => {
      const Pl = PLATS[i], vald = lapp.st === 'rosett' && lapp.vald === i;
      if (lapp.st === 'rosett' && !vald) ctx.globalAlpha = 0.35;
      ritaKlapp(ctx, a.pap, Pl.x, Pl.y - (vald ? 3 : 0));
      // lappen som visar leksaken i klappen
      ctx.fillStyle = '#fbf3dc'; ctx.fillRect(Pl.x - 13, Pl.y - 56, 26, 24); ctx.fillStyle = '#1c1a20'; ctx.fillRect(Pl.x - 14, Pl.y - 57, 28, 1); ctx.fillRect(Pl.x - 14, Pl.y - 32, 28, 1); ctx.fillRect(Pl.x - 14, Pl.y - 56, 1, 24); ctx.fillRect(Pl.x + 13, Pl.y - 56, 1, 24); ctx.fillRect(Pl.x, Pl.y - 32, 1, 6);
      ritaLeksak(ctx, a.lek.id, Pl.x, Pl.y - 35);
      ctx.globalAlpha = 1;
    });
  }
  function drawRosett(ctx) {
    if (!rosett) return;
    const x = 164, y = 112, w = 196;
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y, w, 8); ctx.fillStyle = '#46a35a'; ctx.fillRect(x + Math.round(w * 0.38), y, Math.round(w * 0.24), 8);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + Math.round(w * rosett.u) - 2, y - 3, 4, 14);
    const s = $t('KNYT ROSETTEN – TRYCK I DET GRÖNA'); ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect(x + (w >> 1) - (textW(SMALL, s) >> 1) - 3, y - 15, textW(SMALL, s) + 6, 10); ctxText(ctx, SMALL, s, x + (w >> 1) - (textW(SMALL, s) >> 1), y - 13, '#ffd23f');
  }
  function drawKnappar(ctx) {
    const aktiv = !!lapp && lapp.st === 'vantar' && !rosett, ro = !!rosett;
    const rita = (B, txt, nr, c, on) => { ctx.fillStyle = on ? '#2a2436' : '#1e1a26'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = on ? c : '#3a3a42'; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h); ctxText(ctx, BIG, txt, B.x + 8, B.y + 7, on ? '#f4f1ea' : '#6a6a72'); ctxText(ctx, SMALL, nr, B.x + B.w - 8, B.y + 3, '#8a8a92'); };
    rita(KNAPP.rosett, $t('KNYT ROSETTEN'), '4', '#f0c030', ro);
    for (let i = 0; i < 3; i++) rita(KNAPP['k' + i], $t('KLAPP'), String(i + 1), '#46a35a', aktiv);
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 22, '#ffd23f'); }
    const h = $t('RÄTT LEKSAK I RÄTT PAPPER – VILKEN KLAPP ÄR DET?'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, 177, '#8a8a92');
  }
  function drawFolk(ctx) {
    const look = A.avatar?.look || makeLook();
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, FW, 150); ctx.clip();
    drawPerson(ctx, 158, 166, { ...look, hat: 'santa', cap: '#c9323a' }, 'right', 0);
    drawPerson(ctx, 372, 160, nils, 'left', Math.sin(t * 2) > 0.7 ? 10 : 0);
    ctx.restore();
  }
  function drawBand(ctx) { for (let k = 0; k < 12; k++) { ctx.fillStyle = '#5a3a1e'; ctx.fillRect(152 + Math.round(((k + bandU) % 12) * 19), 151, 2, 2); } }

  return {
    get worldX() { return 190; }, get worldY() { return 130; },
    update,
    down(x, y) {
      if (done) return;
      if (rosett) { if (y < 176 || (x >= KNAPP.rosett.x && x <= KNAPP.rosett.x + KNAPP.rosett.w)) knyt(); return; }
      for (let i = 0; i < 3; i++) { const B = KNAPP['k' + i], Pl = PLATS[i]; if ((x >= B.x && x <= B.x + B.w && y >= B.y - 2 && y <= B.y + B.h + 2) || (Math.abs(x - Pl.x) <= 20 && y >= Pl.y - 60 && y <= Pl.y + 4)) { beslut(i); return; } }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (k === '1') beslut(0); else if (k === '2') beslut(1); else if (k === '3') beslut(2); else if (k === '4' || k === ' ' || k === 'Enter') knyt();
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      drawHyllor(ctx);
      drawFolk(ctx);
      drawBand(ctx);
      drawKlappar(ctx);
      drawLapp(ctx);
      drawRosett(ctx);
      drawKnappar(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('TOMTENISSEN') });
      if (done) { ctx.fillStyle = 'rgba(160,40,40,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, rosett: rosett ? { u: +rosett.u.toFixed(2) } : null, lapp: lapp ? { namn: lapp.namn, lek: lapp.lek.id, pap: lapp.pap.id, st: lapp.st, t: +lapp.t.toFixed(1), alt: lapp.alt.map((a) => ({ lek: a.lek.id, pap: a.pap.id, ratt: a.ratt })) } : null }),
      force: (lek, pap) => { lapp = null; rosett = null; nyLapp({ lek, pap }); if (lapp) { lapp.st = 'vantar'; lapp.k = 1; } return rattIndex(); },
      auto: (on) => { auto = !!on; },
      ratt: () => rattIndex(),
      beslut: (i) => beslut(i),
      knyt: () => knyt(),
      fonster: (u) => { if (rosett) rosett.u = u; return rosett ? rosett.u : null; },
      startRosett: () => { if (lapp) { lapp.st = 'rosett'; lapp.vald = rattIndex(); rosett = { u: 0, fart: 0.9, dir: 1, t: 0 }; } return !!rosett; },
      knapp: (id) => { const B = KNAPP[id]; return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
