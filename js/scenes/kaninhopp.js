// KANINHOPPNING i utställningshallen (js/scenes/utstallning.js). Sidovy som hinderbanan i landet: kaninen
// skuttar av sig själv längs banan och man trycker (klick/mellanslag) för att hoppa – precis före hindret.
// För tidigt eller för sent = bommen ramlar (4 fel). Tid och fel räknas mot de andra kaninerna
// (utstallning.js hoppPlacering).
//   makeKaninhopp(A, { petId, onDone(res) })   res = { fel, tid, rivna }
import { SMALL, BIG, ctxText, textW, hash } from '../core/floor-pix.js';
import { drawPerson, makeLook } from '../core/people.js';
import { play } from '../core/sound.js';
import { drawPet } from '../pets/sprites.js';
import { petStore } from '../pets/sim.js';
import { $t } from '../core/i18n.js';
import { kaninBak, kaninGolv, KANIN_GOLV_Y, hinderStod, hinderBom, malFlaggor, sattUt } from './hopp-art.js';

const FW = 384, FH = 216, GY = 170;       // marken (kaninens tassar)
const RX = 110;                             // kaninens plats på skärmen
const FARG = [0xd8343c, 0x3a7bd5, 0xf0b429, 0x46a35a, 0xc65fa0, 0xe87a2a];
// hoppets fysik: höjd h(t) = V·t − G·t²/2 (topp ≈ 14 px efter 0,2 s)
const V = 140, G = 700;
export const KANIN_TOPP_S = V / G;
const FART = 74;

// grafiken (hallen, läktaren med publik, gräsmattan, hindren) målas en gång i js/scenes/hopp-art.js
let BG = null, GOLV = null;
function paintBg() {
  BG = kaninBak(FW, FH);
  GOLV = kaninGolv(FW, KANIN_GOLV_Y, GY);
  return BG;
}

export function makeKaninhopp(A, { petId, onDone } = {}) {
  if (!BG) paintBg();
  const pet = petStore().petById(petId) || { id: 'kanin', species: 'kanin', breed: 'brun', stage: 'vuxen' };
  const hinder = [];
  let x = 300;
  for (let i = 0; i < 9; i++) { hinder.push({ x, h: 6 + (i % 3) * 2 + (i > 5 ? 1 : 0), c: FARG[i % FARG.length], nr: i + 1, rivit: false, klar: false, fall: 0 }); x += 112 + ((i * 29) % 46); }
  const mal = x + 30;
  const st = { fel: 0, tid: 0, rivna: 0 };
  let t = 0, dist = 0, hoppT = -1, hojd = 0, start = 2.4, slut = false, slutT = 0, reported = false, puff = null;
  const publik = Array.from({ length: 3 }, (_, i) => makeLook(() => hash(i, 9, 5)));
  const pop = (txt, c) => { puff = { txt, c, t: 0 }; };
  function hoppa() { if (start > 0 || slut || hoppT >= 0) return; hoppT = 0; play('slide'); }
  return {
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt;
      if (puff) { puff.t += dt; if (puff.t > 1.1) puff = null; }
      for (const h of hinder) if (h.rivit && h.fall < 1) h.fall = Math.min(1, h.fall + dt * 3);
      if (start > 0) { start -= dt; if (start <= 0) play('fanfare'); return; }
      if (slut) { slutT += dt; if (slutT > 1.4 && !reported) { reported = true; onDone?.({ fel: st.fel, tid: Math.round(st.tid * 10) / 10, rivna: st.rivna }); } return; }
      st.tid += dt;
      dist += FART * dt;
      if (hoppT >= 0) { hoppT += dt; hojd = Math.max(0, V * hoppT - G * hoppT * hoppT / 2); if (hoppT > 2 * V / G) { hoppT = -1; hojd = 0; } }
      for (const h of hinder) {
        if (!h.klar && h.x - dist <= 0) {
          h.klar = true;
          if (hojd < h.h - 1) { h.rivit = true; st.fel += 4; st.rivna++; pop($t('RIV! +4'), '#ff6a5a'); play('fel'); }
          else { pop(hojd - h.h > 5 ? $t('PERFEKT!') : $t('BRA!'), '#7ee07e'); play('ok'); }
        }
      }
      if (dist >= mal) { slut = true; play('coin'); }
    },
    down() { hoppa(); },
    key(k) { if (k === ' ' || k === 'Enter' || k === 'ArrowUp') hoppa(); },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const off = -Math.round(dist * 0.5) % FW;
      ctx.drawImage(BG, off, 0); ctx.drawImage(BG, off + FW * 2, 0);
      const off2 = -Math.round(dist) % FW;   // gräsmattan rullar med kaninen
      ctx.drawImage(GOLV, off2, KANIN_GOLV_Y); ctx.drawImage(GOLV, off2 + FW * 2, KANIN_GOLV_Y);
      for (const h of hinder) {
        const sx = Math.round(RX + h.x - dist);
        if (sx < -30 || sx > FW + 30) continue;
        const top = GY - h.h;
        sattUt(ctx, hinderStod('bom', h.c, h.h, true), sx, GY);
        const fall = h.rivit ? h.fall : 0, yy = Math.round(top + (GY - 1 - top) * fall);
        sattUt(ctx, hinderBom(h.c, true), sx - 4, yy);
        ctxText(ctx, SMALL, String(h.nr), sx - 2, top - 12, '#1e1a24');
      }
      const mx = Math.round(RX + mal - dist);
      if (mx < FW + 30) { sattUt(ctx, malFlaggor(24), mx, GY); ctxText(ctx, SMALL, $t('MÅL'), mx - 6, GY - 34, '#1e1a24'); }
      // kaninen: skuttar (run) på marken, i luften med lyft
      const anim = start > 0 ? 'idle' : slut ? 'happy' : 'run';
      ctx.fillStyle = 'rgba(20,12,30,.25)'; ctx.fillRect(RX - 6, GY - 1, 12, 2);
      drawPet(ctx, RX, GY - Math.round(hojd), pet, anim, t, 'right');
      publik.forEach((L, i) => drawPerson(ctx, 290 + i * 22 - ((dist * 0.5) % 40), 140, L, 'down', Math.floor(t * 3 + i) % 2 ? 10 : 0));
      if (puff) { const w = textW(BIG, puff.txt) + 10, y = 70 - Math.round(puff.t * 10); ctx.globalAlpha = Math.max(0, 1 - puff.t / 1.1); ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect(RX - w / 2 | 0, y, w, 13); ctxText(ctx, BIG, puff.txt, (RX - w / 2 | 0) + 5, y + 3, puff.c); ctx.globalAlpha = 1; }
      ctx.fillStyle = 'rgba(23,21,26,0.85)'; ctx.fillRect(0, 0, FW, 18);
      ctxText(ctx, BIG, `${$t('KANINHOPPNING')} - ${String(pet.name || '').toUpperCase()}`, 4, 5, '#f4f1ea');
      const s = $t`TID ${st.tid.toFixed(1).replace('.', ',')}  FEL ${st.fel}`;
      ctxText(ctx, BIG, s, FW - textW(BIG, s) - 6, 5, st.fel ? '#ff9a7a' : '#7ee07e');
      if (start > 0) {
        const n = Math.ceil(start - 0.6), txt = n > 0 ? String(n) : $t('KÖR!'), w = textW(BIG, txt, 3);
        ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect((FW - w) / 2 - 10 | 0, 60, w + 20, 34); ctxText(ctx, BIG, txt, (FW - w) / 2 | 0, 66, '#ffd23f', 3);
        const tip = $t('TRYCK FÖR ATT HOPPA - PRECIS FÖRE HINDRET!'), tw = textW(SMALL, tip) + 10;
        ctx.fillRect((FW - tw) / 2 | 0, 100, tw, 11); ctxText(ctx, SMALL, tip, (FW - tw) / 2 + 5 | 0, 103, '#f4f1ea');
      }
      if (slut) { const txt = st.fel ? $t`${st.fel} FEL` : $t('FELFRITT!'), w = textW(BIG, txt, 3); ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect((FW - w) / 2 - 10 | 0, 60, w + 20, 34); ctxText(ctx, BIG, txt, (FW - w) / 2 | 0, 66, st.fel ? '#ff9a7a' : '#7ee07e', 3); }
    },
    exit() {},
    _debug: {
      st: () => ({ ...st, dist: Math.round(dist), start, slut }),
      nasta: () => { const h = hinder.find((q) => !q.klar); return h ? h.x - dist : null; },
      hoppa: () => hoppa(),
      skipStart: () => { start = 0.01; },
      fart: () => FART,
    },
  };
}
