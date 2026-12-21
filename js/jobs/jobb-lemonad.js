// 🍋 LEMONADSTÅNDET – sommarjobbet vid grinden på Äppelvägen 1 i Villaområdet (Carl 2026-11-18: "jobb/minispel …
// lemonadstånd"). Barnen Berg har ställt upp ett bord med en kanna, glas, citroner, socker och is – och grannarna kommer
// i en strid ström. Varje kund visar sitt recept i en bubbla: hur många skedar SOCKER (1–3) och hur många ISBITAR (0–2).
// Man bygger glaset med knapparna (socker +, is +, töm) eller tangenterna 1/2/0 och serverar (klick på kunden eller
// mellanslag). Rätt recept = kunden strålar och lönen tickar; fel = "Blä!" (avdrag); för länge = kunden går till
// grannens stånd (missad). Fem rätt i rad på en solig dag = SOMMARENS LEMONAD (bonus). Takten följer vanan.
import { drawPerson, makeLook } from '../core/people.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { paintLemonadBg, glasBild, sockerbit, isbit } from './lemonad-art.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const PLATS = (i) => ({ x: 92 + i * 100, y: 112 });          // kundernas fötter framför bordet
const BORD = { x: 40, y: 128, w: 304, h: 30 };
const KNAPP = { socker: { x: 20, y: 184, w: 100, h: 22 }, is: { x: 142, y: 184, w: 100, h: 22 }, tom: { x: 264, y: 184, w: 100, h: 22 } };
const GLAS = { x: 192, y: 150 };
const MAX_S = 3, MAX_IS = 2;

export function makeJobbLemonad(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 5147 + 2024) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 11;
  const kunder = [null, null, null];   // { look, socker, is, t, dur, st: in|vantar|glad|sur|ut, k }
  let glas = { socker: 0, is: 0 }, streak = 0, nextT = 1.5, auto = true, skak = 0;
  const BARN = [{ look: { ...makeLook(), kid: true, hat: 'cap', cap: '#f0c030' }, x: 330, y: 160 }];
  const patience = () => Math.max(4, 7.5 / (P.pace || 1));
  const gap = () => (1.5 + rnd() * 1.4) / (P.pace || 1);
  function nyKund(socker = null, is = null) {
    const lediga = kunder.map((k, i) => (k ? -1 : i)).filter((i) => i >= 0);
    if (!lediga.length) return -1;
    const i = lediga[(rnd() * lediga.length) | 0];
    kunder[i] = { look: { ...makeLook(), kid: rnd() < 0.35 }, socker: socker ?? 1 + ((rnd() * MAX_S) | 0), is: is ?? ((rnd() * (MAX_IS + 1)) | 0), t: patience(), dur: patience(), st: 'in', k: 0 };
    play('click');
    return i;
  }
  function lagg(vad) { if (done) return; if (vad === 'socker' && glas.socker < MAX_S) { glas.socker++; play('click'); } else if (vad === 'is' && glas.is < MAX_IS) { glas.is++; play('click'); } else if (vad === 'tom') { glas = { socker: 0, is: 0 }; play('slide'); } skak = 0.3; }
  function servera(i) {
    if (done) return null;
    const K = kunder[i];
    if (!K || K.st !== 'vantar') return null;
    if (K.socker === glas.socker && K.is === glas.is) {
      stats.ok++; streak++; K.st = 'glad'; K.k = 1.3; glas = { socker: 0, is: 0 };
      pops.add(PLATS(i).x, 56, $t('MUMS!'), '#8ae08a'); pops.add(PLATS(i).x, 68, `+${wage} kr`, '#ffd23f'); play('ok');
      if (streak % 5 === 0) { stats.boxes++; pops.add(FW / 2, 36, $t('SOMMARENS LEMONAD!'), '#ffd23f'); play('fanfare'); }
      return 'ok';
    }
    stats.fel++; streak = 0; K.st = 'sur'; K.k = 1.2; glas = { socker: 0, is: 0 }; play('miss');
    pops.add(PLATS(i).x, 56, K.socker > glas.socker ? $t('FÖR SURT!') : $t('BLÄ – FEL!'), '#ff6a6a');
    return 'fel';
  }
  function serveraNasta() { const i = kunder.findIndex((K) => K && K.st === 'vantar'); return i >= 0 ? servera(i) : null; }
  function update(dt) {
    pops.update(dt);
    if (skak > 0) skak -= dt;
    for (let i = 0; i < kunder.length; i++) {
      const K = kunder[i]; if (!K) continue;
      if (K.st === 'in') { K.k += dt * 2; if (K.k >= 1) { K.k = 1; K.st = 'vantar'; } continue; }
      if (K.st === 'glad' || K.st === 'sur') { K.k -= dt; if (K.k <= 0) { K.st = 'ut'; K.k = 1; } continue; }
      if (K.st === 'ut') { K.k -= dt * 2; if (K.k <= 0) kunder[i] = null; continue; }
      if (done) continue;
      K.t -= dt;
      if (K.t <= 0) { stats.miss++; streak = 0; K.st = 'ut'; K.k = 1; play('miss'); pops.add(PLATS(i).x, 56, $t('GICK TILL GRANNENS STÅND …'), '#ff6a6a'); }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; play('fanfare'); return; }
    if (auto && (nextT -= dt) <= 0) { nyKund(); nextT = gap(); }
  }

  // ---------- bilden ----------
  // bakgrunden (huset, trädgården, trottoaren och ståndet) och glaset målas i lemonad-art.js
  let BG = null;
  function paintBg() {
    if (BG) return BG;
    BG = paintLemonadBg({ FW, FH, BORD, skylt: $t('LEMONAD 5 KR') });
    return BG;
  }
  function drawKund(ctx, i) {
    const K = kunder[i]; if (!K) return;
    const Pp = PLATS(i), dy = K.st === 'in' ? Math.round((1 - K.k) * 40) : K.st === 'ut' ? Math.round((1 - K.k) * 40) : 0;
    const frame = K.st === 'glad' ? 10 : K.st === 'sur' ? 4 : 0;
    drawPerson(ctx, Pp.x, Pp.y - dy, K.look, 'down', frame);
    if (K.st !== 'vantar') return;
    const w = 14 + K.socker * 7 + 10 + K.is * 7 + 10, x = Pp.x - (w >> 1), y = Pp.y - 62;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 16); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 14); ctx.fillRect(x + w, y + 1, 1, 14); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 16, w - 2, 1);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + (w >> 1) - 2, y + 16, 4, 2); ctx.fillRect(x + (w >> 1) - 1, y + 18, 2, 2);
    for (let k = 0; k < K.socker; k++) sockerbit(ctx, x + 4 + k * 7, y + 5);   // sockerbitar
    const ix = x + 6 + K.socker * 7 + 8;
    ctxText(ctx, SMALL, '+', ix - 8, y + 5, '#1c1a20');
    if (K.is === 0) ctxText(ctx, SMALL, $t('0 IS'), ix, y + 5, '#1c1a20');
    for (let k = 0; k < K.is; k++) isbit(ctx, ix + k * 7, y + 5);
    const k = Math.max(0, K.t / K.dur);
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 20, w, 3); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(x, y + 20, Math.round(w * k), 3);
  }
  function drawGlas(ctx) {
    const { x, y } = GLAS, sk = skak > 0 ? Math.round(Math.sin(t * 40) * 1) : 0;
    const G = glasBild(glas.socker, glas.is); ctx.drawImage(G.img, x - G.ax + sk, y - G.ay);
    const s = $t`SOCKER ${glas.socker} · IS ${glas.is}`; ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect(x - (textW(SMALL, s) >> 1) - 4, y + 2, textW(SMALL, s) + 8, 11); ctxText(ctx, SMALL, s, x - (textW(SMALL, s) >> 1), y + 5, '#ffd23f');
  }
  function drawKnappar(ctx) {
    const rita = (B, txt, nr, c) => { ctx.fillStyle = '#2a2436'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = c; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h); ctxText(ctx, BIG, txt, B.x + 10, B.y + 7, '#f4f1ea'); ctxText(ctx, SMALL, nr, B.x + B.w - 8, B.y + 3, '#8a8a92'); };
    rita(KNAPP.socker, $t('+ SOCKER'), '1', '#f0c030'); rita(KNAPP.is, $t('+ IS'), '2', '#8ab4d8'); rita(KNAPP.tom, $t('TÖM'), '0', '#d8343c');
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 104, '#ffd23f'); }
    const h = $t('BYGG GLASET · KLICKA PÅ KUNDEN ELLER MELLANSLAG'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, 178, '#8a8a92');
  }
  function drawJag(ctx) {
    const look = A.avatar?.look || makeLook();
    drawPerson(ctx, 150, 170, { ...look, apron: true }, 'up', skak > 0 ? 7 : 0);
    drawPerson(ctx, BARN[0].x, BARN[0].y, BARN[0].look, 'up', Math.sin(t * 2) > 0.9 ? 10 : 0);
  }

  return {
    get worldX() { return 150; }, get worldY() { return 170; },
    update,
    down(x, y) {
      if (done) return;
      for (const [id, B] of Object.entries(KNAPP)) if (x >= B.x && x <= B.x + B.w && y >= B.y - 2 && y <= B.y + B.h + 2) { lagg(id); return; }
      for (let i = 0; i < kunder.length; i++) { const Pp = PLATS(i); if (kunder[i] && Math.abs(x - Pp.x) < 30 && y > Pp.y - 70 && y < Pp.y + 8) { servera(i); return; } }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (k === '1') lagg('socker'); else if (k === '2') lagg('is'); else if (k === '0') lagg('tom'); else if (k === ' ' || k === 'Enter') serveraNasta();
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      for (let i = 0; i < kunder.length; i++) drawKund(ctx, i);
      drawJag(ctx);
      drawGlas(ctx);
      drawKnappar(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('LEMONADSTÅNDET') });
      if (done) { ctx.fillStyle = 'rgba(200,180,40,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, glas: { ...glas }, kunder: kunder.map((K) => (K ? { socker: K.socker, is: K.is, st: K.st, t: +K.t.toFixed(1) } : null)) }),
      force: (socker, is) => { const i = nyKund(socker, is); if (i >= 0) { kunder[i].st = 'vantar'; kunder[i].k = 1; } return i; },
      auto: (on) => { auto = !!on; },
      lagg: (vad) => { lagg(vad); return { ...glas }; },
      servera: (i) => servera(i),
      knapp: (id) => { const B = KNAPP[id]; return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      kundSpot: (i) => { const Pp = PLATS(i); return { x: Pp.x, y: Pp.y - 20 }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
