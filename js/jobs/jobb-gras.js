// 🌿 GRÄSKLIPPNING I VILLAOMRÅDET – sommarjobbet hos Vivi på Äppelvägen 5 (Carl 2026-11-18: "jobb/minispel klippa gräs").
// Ett minispel sett uppifrån: en gräsmatta i rutor om 8 px, gräsklipparen klipper där den kör (ljusa ränder), och
// man styr med klick (klipparen kör rakt dit) eller pilarna/WASD (kör åt det hållet tills kanten). Trädgårdstomtar,
// rabatter, träd och stenar står i vägen – kör man på dem välter tomten, klipparen stannar och det blir ett avdrag.
// Var fjärdedel av mattan ger lön, hela mattan KLIPPT ger nästa trädgård (nya hinder, nytt hus), tre trädgårdar utan
// en skråma = TRÄDGÅRDSMÄSTARE (bonus). Vivi står på verandan och hejar. Passets längd från planOf (shift.js).
import { drawPerson } from '../core/people.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { malaTradgard, makeKlippLager, grasSprites } from './gras-art.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
export const LAWN = { x0: 80, y0: 48, x1: 304, y1: 160, cell: 8 };
const COLS = (LAWN.x1 - LAWN.x0) / LAWN.cell, ROWS = (LAWN.y1 - LAWN.y0) / LAWN.cell;
const FART = 72, SVEP = 9;
// trädgårdarna: husets färg, hindren (i gräsmattans px, från LAWN.x0/y0)
const TRADGARDAR = [
  { hus: 0xf4f1ea, tak: 0x8a3a2a, hinder: [{ t: 'tomte', x: 40, y: 30 }, { t: 'rabatt', x: 120, y: 20, w: 40, h: 18 }, { t: 'trad', x: 180, y: 70 }, { t: 'sten', x: 60, y: 88 }] },
  { hus: 0xf0c030, tak: 0x3a3a42, hinder: [{ t: 'tomte', x: 170, y: 24 }, { t: 'tomte', x: 60, y: 76 }, { t: 'rabatt', x: 20, y: 24, w: 36, h: 16 }, { t: 'spridare', x: 120, y: 60 }, { t: 'sten', x: 190, y: 90 }] },
  { hus: 0x8ab4d8, tak: 0x5a3a20, hinder: [{ t: 'trad', x: 40, y: 40 }, { t: 'rabatt', x: 90, y: 80, w: 50, h: 18 }, { t: 'tomte', x: 150, y: 30 }, { t: 'tomte', x: 196, y: 60 }, { t: 'sten', x: 110, y: 20 }] },
  { hus: 0xe0a0b0, tak: 0x4a4a52, hinder: [{ t: 'rabatt', x: 30, y: 60, w: 30, h: 30 }, { t: 'trad', x: 120, y: 30 }, { t: 'tomte', x: 100, y: 90 }, { t: 'spridare', x: 190, y: 40 }, { t: 'sten', x: 170, y: 92 }] },
];
const RUTA = (h) => h.t === 'tomte' ? [h.x - 4, h.y - 10, h.x + 4, h.y + 1] : h.t === 'trad' ? [h.x - 6, h.y - 6, h.x + 6, h.y + 3] : h.t === 'sten' ? [h.x - 7, h.y - 4, h.x + 7, h.y + 3] : h.t === 'spridare' ? [h.x - 3, h.y - 3, h.x + 3, h.y + 2] : [h.x, h.y, h.x + h.w, h.y + h.h];
const VIVI_SAY = [$t('Fint! Glöm inte hörnen!'), $t('Akta tomten Gösta – han är ömtålig.'), $t('Raka ränder, så som pappa klippte.'), $t('Lemonad på verandan när du är klar!')];

export function makeJobbGras(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  const wage = 14;
  let seed = ((g?.day || 1) * 7919 + 31337) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const VIVI = { x: 44, y: 44, look: { skin: '#f1c7a3', hair: '#d8a040', style: 'bun', top: 'tee', shirt: '#46a35a', bottom: 'skirt', pants: '#f4f1ea', hat: 'straw', glasses: false, kid: false } };
  let lawnNr = 0, cells = null, klippta = 0, total = 0, kvart = 0, ren = true, rena = 0, hinder = [], saying = null, sayT = 0, nextSay = 4, klipp = [], hitT = 0, bytT = 0;
  let BG = null;   // bakgrunden målas om för varje trädgård (nyTradgard nollar den)
  const mower = { x: LAWN.x0 + 12, y: LAWN.y1 - 12, dir: 'right', mal: null, kor: null, rull: 0 };
  function nyTradgard() {
    const T = TRADGARDAR[lawnNr % TRADGARDAR.length];
    hinder = T.hinder.map((h) => ({ ...h, x: h.x + LAWN.x0, y: h.y + LAWN.y0, valt: false }));
    cells = new Uint8Array(COLS * ROWS); klippta = 0; total = 0; kvart = 0; ren = true; BG = null;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cx = LAWN.x0 + c * 8 + 4, cy = LAWN.y0 + r * 8 + 4;
      const block = hinder.some((h) => { const R = RUTA(h); return cx > R[0] - 2 && cx < R[2] + 2 && cy > R[1] - 2 && cy < R[3] + 2; });
      cells[r * COLS + c] = block ? 2 : 0; if (!block) total++;
    }
    mower.x = LAWN.x0 + 12; mower.y = LAWN.y1 - 12; mower.dir = 'right'; mower.mal = null; mower.kor = null;
  }
  nyTradgard();
  const procent = () => (total ? klippta / total : 0);
  function blockerad(x, y) {
    if (x < LAWN.x0 + 6 || x > LAWN.x1 - 6 || y < LAWN.y0 + 6 || y > LAWN.y1 - 4) return 'kant';
    for (const h of hinder) { const R = RUTA(h); if (x + 7 > R[0] && x - 7 < R[2] && y + 5 > R[1] && y - 5 < R[3]) return h; }
    return null;
  }
  function smell(h) {
    if (hitT > 0) return;
    hitT = 1; stats.fel++; ren = false; mower.mal = null; mower.kor = null;
    if (h.t === 'tomte') { h.valt = true; pops.add(mower.x, mower.y - 20, $t('OJ! TOMTEN!'), '#ff6a6a'); }
    else if (h.t === 'rabatt') pops.add(mower.x, mower.y - 20, $t('INTE RABATTEN!'), '#ff6a6a');
    else pops.add(mower.x, mower.y - 20, $t('KLONK!'), '#ff6a6a');
    play('miss');
  }
  function klippHar() {
    const c0 = Math.floor((mower.x - SVEP - LAWN.x0) / 8), c1 = Math.floor((mower.x + SVEP - LAWN.x0) / 8), r0 = Math.floor((mower.y - 8 - LAWN.y0) / 8), r1 = Math.floor((mower.y + 8 - LAWN.y0) / 8);
    for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
      const i = r * COLS + c; if (cells[i] !== 0) continue;
      const cx = LAWN.x0 + c * 8 + 4, cy = LAWN.y0 + r * 8 + 4;
      // (två rutor på höjden – klipparen är 16 px bred)
      if (Math.abs(cx - mower.x) <= SVEP && Math.abs(cy - mower.y) <= 8) { cells[i] = 1; klippta++; if (rnd() < 0.5) klipp.push({ x: cx + (rnd() - 0.5) * 6, y: cy + (rnd() - 0.5) * 6, t: 0, vx: (rnd() - 0.5) * 30, vy: -20 - rnd() * 20 }); }
    }
    const p = procent();
    while (kvart < 3 && p >= (kvart + 1) * 0.25) { kvart++; stats.ok++; pops.add(mower.x, mower.y - 22, `+${wage} kr`, '#ffd23f'); play('ok'); }
    if (p >= 0.97 && kvart === 3) { kvart = 4; stats.ok++; klar(); }
  }
  function klar() {
    pops.add(FW / 2, 100, $t('KLIPPT!'), '#8ae08a'); play('fanfare');
    if (ren) { rena++; if (rena % 3 === 0) { stats.boxes++; pops.add(FW / 2, 84, $t('TRÄDGÅRDSMÄSTARE!'), '#ff8ac8'); } } else rena = 0;
    bytT = 1.4; mower.mal = null; mower.kor = null;
  }
  function styr(dir) { if (done || bytT > 0) return; mower.kor = dir; mower.mal = null; mower.dir = dir; }
  function dit(x, y) { if (done || bytT > 0) return; mower.mal = { x: Math.max(LAWN.x0 + 6, Math.min(LAWN.x1 - 6, x)), y: Math.max(LAWN.y0 + 6, Math.min(LAWN.y1 - 4, y)) }; mower.kor = null; }
  function update(dt) {
    pops.update(dt);
    for (const k of klipp) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 80 * dt; }
    while (klipp.length && klipp[0].t > 0.7) klipp.shift();
    if (klipp.length > 80) klipp.splice(0, klipp.length - 80);
    if (hitT > 0) hitT -= dt;
    if (sayT > 0) { sayT -= dt; if (sayT <= 0) saying = null; }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; play('fanfare'); return; }
    if ((nextSay -= dt) <= 0) { saying = VIVI_SAY[(rnd() * VIVI_SAY.length) | 0]; sayT = 3.2; nextSay = 9 + rnd() * 8; }
    if (bytT > 0) { bytT -= dt; if (bytT <= 0) { lawnNr++; nyTradgard(); play('click'); } return; }
    if (hitT > 0) return;
    let vx = 0, vy = 0;
    if (mower.mal) { const dx = mower.mal.x - mower.x, dy = mower.mal.y - mower.y, d = Math.hypot(dx, dy); if (d < 2) { mower.mal = null; } else { vx = dx / d; vy = dy / d; mower.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); } }
    else if (mower.kor) { vx = mower.kor === 'right' ? 1 : mower.kor === 'left' ? -1 : 0; vy = mower.kor === 'down' ? 1 : mower.kor === 'up' ? -1 : 0; }
    if (!vx && !vy) return;
    const nx = mower.x + vx * FART * dt, ny = mower.y + vy * FART * dt;
    const b = blockerad(nx, ny);
    if (b === 'kant') { mower.kor = null; mower.mal = null; return; }
    if (b) { smell(b); return; }
    mower.x = nx; mower.y = ny; mower.rull += dt * 10;
    klippHar();
  }

  // ---------- bilden ----------
  // bilden målas en gång per trädgård (gras-art.js): villan, rabatterna, staketen, gången och det oklippta gräset
  function paintBg() {
    if (BG) return BG;
    BG = malaTradgard(TRADGARDAR[lawnNr % TRADGARDAR.length], lawnNr, hinder, LAWN, FW, FH);
    return BG;
  }
  const sprites = grasSprites;
  const KLIPPT = makeKlippLager(LAWN);
  function drawLawn(ctx) {
    // klippta rutor: ljusa och mörka ränder, kortklippt; det höga gräset skuggar kanten (cachat lager, bara nya rutor ritas)
    KLIPPT.draw(ctx, cells, lawnNr);
    for (const k of klipp) { ctx.fillStyle = k.t < 0.4 ? '#a8d070' : '#6daf4b'; ctx.fillRect(Math.round(k.x), Math.round(k.y), 1, 1); }
  }
  // markskugga: en platt oval i två steg (ljuset uppifrån vänster lägger den lite åt höger)
  function skugga(ctx, x, y, rx) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = 'rgba(10,12,24,.22)'; ctx.fillRect(x - rx, y - 1, rx * 2 + 1, 3); ctx.fillRect(x - rx + 2, y - 2, rx * 2 - 3, 5);
    ctx.fillStyle = 'rgba(10,12,24,.12)'; ctx.fillRect(x - rx + 2, y - 1, rx * 2 - 3, 3);
  }
  function drawHinder(ctx) {
    const S = sprites();
    const items = hinder.filter((h) => h.t !== 'rabatt').map((h) => ({ fy: h.y, draw: () => {
      if (h.t === 'tomte') { skugga(ctx, h.x + 1, h.y + 1, 5); if (h.valt) ctx.drawImage(S.tomteValt, h.x - 8, h.y - 7); else ctx.drawImage(S.tomte, h.x - 7, h.y - 14); }
      else if (h.t === 'sten') ctx.drawImage(S.sten, h.x - 9, h.y - 8);
      else if (h.t === 'trad') ctx.drawImage(S.trad, h.x - 16, h.y - 34);
      else if (h.t === 'spridare') { skugga(ctx, h.x + 1, h.y + 2, 4); ctx.drawImage(S.spridare, h.x - 6, h.y - 7); const a = t * 2.4; for (let k = 0; k < 8; k++) { const u = (k / 8 + t * 0.5) % 1, r = 6 + u * 18; ctx.fillStyle = `rgba(200,230,255,${(0.9 - u * 0.8).toFixed(2)})`; ctx.fillRect(Math.round(h.x + Math.cos(a) * r), Math.round(h.y - 3 + Math.sin(a) * r * 0.5 - Math.sin(u * Math.PI) * 6), 1, 1); } }
    } }));
    return items;
  }
  function drawMower(ctx) {
    const S = sprites(), sida = mower.dir === 'left' || mower.dir === 'right';
    const px = mower.dir === 'left' ? mower.x + 10 : mower.dir === 'right' ? mower.x - 10 : mower.x, py = mower.dir === 'up' ? mower.y + 12 : mower.dir === 'down' ? mower.y - 10 : mower.y + 3;
    const rorlig = (mower.mal || mower.kor) && hitT <= 0 && bytT <= 0, frame = rorlig ? [1, 3, 2, 3][Math.floor(t * 7) % 4] : 0;
    const look = A.avatar?.look || VIVI.look;
    if (mower.dir === 'up') { skugga(ctx, mower.x + 1, mower.y + 2, 8); ctx.drawImage(S.fram, mower.x - 8, mower.y - 9); drawPerson(ctx, px, py, look, 'up', frame); }
    else { drawPerson(ctx, px, py, look, mower.dir, frame); skugga(ctx, mower.x + 1, mower.y + 2, 9); if (sida) { ctx.save(); if (mower.dir === 'left') { ctx.translate(Math.round(mower.x) + 10, 0); ctx.scale(-1, 1); ctx.drawImage(S.sida, 0, Math.round(mower.y) - 9); } else ctx.drawImage(S.sida, Math.round(mower.x) - 10, Math.round(mower.y) - 9); ctx.restore(); } else ctx.drawImage(S.fram, mower.x - 8, mower.y - 9); }
    if (hitT > 0 && (Math.floor(t * 10) & 1)) { ctxText(ctx, SMALL, '!', mower.x + 10, mower.y - 22, '#ff6a6a'); }
  }
  function drawVivi(ctx) {
    drawPerson(ctx, VIVI.x, VIVI.y, VIVI.look, 'down', saying ? 11 : (Math.sin(t * 1.5) > 0.9 ? 4 : 0));
    if (!saying) return;
    const w = textW(SMALL, saying) + 10, x = Math.min(FW - w - 2, VIVI.x + 14), y = 20;   // bubblan till höger om Vivi, under passets rubrik
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 12); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 10); ctx.fillRect(x + w, y + 1, 1, 10); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 12, w - 2, 1);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 2, y + 8, 2, 2); ctx.fillRect(x - 4, y + 10, 2, 2);
    ctxText(ctx, SMALL, saying, x + 5, y + 3, '#1c1a20');
  }
  function drawStrip(ctx) {
    const p = Math.round(procent() * 100), s = $t`TRÄDGÅRD ${lawnNr + 1} · ${p} % KLIPPT`;
    ctxText(ctx, SMALL, s, 8, 182, '#f4f1ea');
    ctx.fillStyle = '#2a2430'; ctx.fillRect(8, 192, 180, 6); ctx.fillStyle = p >= 97 ? '#8ae08a' : '#58b050'; ctx.fillRect(8, 192, Math.round(180 * procent()), 6);
    for (let k = 1; k < 4; k++) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(8 + 45 * k, 192, 1, 6); }
    const h = $t('KLICKA DÄR DU VILL KLIPPA · PILARNA STYR'); ctxText(ctx, SMALL, h, FW - textW(SMALL, h) - 8, 182, '#8a8a92');
    if (rena > 0) { const r = $t`${rena} UTAN SKRÅMA`; ctxText(ctx, SMALL, r, FW - textW(SMALL, r) - 8, 194, '#ffd23f'); }
    if (bytT > 0) { const n = $t('NÄSTA TRÄDGÅRD …'); ctxText(ctx, BIG, n, (FW - textW(BIG, n)) >> 1, 100, '#ffd23f'); }
  }

  return {
    get worldX() { return mower.x; }, get worldY() { return mower.y; },
    update,
    down(x, y) { if (done) return; if (y >= LAWN.y0 - 8 && y <= LAWN.y1 + 8 && x >= LAWN.x0 - 8 && x <= LAWN.x1 + 8) dit(x, y); },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' }[k];
      if (d) styr(d);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      drawLawn(ctx);
      const items = drawHinder(ctx);
      items.push({ fy: mower.y + 0.5, draw: () => drawMower(ctx) });
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
      drawVivi(ctx);
      drawStrip(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('GRÄSKLIPPNING') });
      if (done) { ctx.fillStyle = 'rgba(30,80,30,.5)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, lawn: lawnNr, procent: +procent().toFixed(3), kvart, ren, rena, mower: { x: Math.round(mower.x), y: Math.round(mower.y), dir: mower.dir, mal: mower.mal, kor: mower.kor }, hinder: hinder.map((h) => ({ t: h.t, x: h.x, y: h.y, valt: h.valt })) }),
      dit: (x, y) => dit(x, y),
      styr: (d) => styr(d),
      flytta: (x, y) => { mower.x = x; mower.y = y; mower.mal = null; mower.kor = null; },
      klipp: (andel) => { for (let i = 0; i < cells.length && procent() < andel; i++) if (cells[i] === 0) { cells[i] = 1; klippta++; } const p = procent(); while (kvart < 3 && p >= (kvart + 1) * 0.25) { kvart++; stats.ok++; } if (p >= 0.97 && kvart === 3) { kvart = 4; stats.ok++; klar(); } return procent(); },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
