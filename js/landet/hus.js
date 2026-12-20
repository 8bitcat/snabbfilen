// LANDET – husen (Gården, ladugården, silon, stallet, domartornet). Ritas av scenen y-sorterat:
//   husBild(id, natt) → canvas, husPos(id) → bildens övre vänstra hörn i världen.
//   husNatt(ctx, cx, cy, VW) ritar fönstrens sken och stallets lykta ovanpå nattmörkret (skärmrymd, kameran cx/cy).
// Måtten och dörrarna står i HUS i karta.js (spelet räknar med dem: dörrarna, hindren, klickytorna).
import { Pix, SMALL, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { HUS } from './karta.js';

const HUSBILD = new Map();
function wood(P, x0, y0, w, h, base, plank = 4) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const p = (x - x0) % plank, c = p === 0 ? mul(base, 0.72) : p === 1 ? mix(base, 0xffffff, 0.12) : mix(base, mul(base, 0.9), hash(x >> 1, y >> 2, 41));
    P.px(x, y, c);
  }
}
function windowW(P, x, y, w, h, night, white = 0xf4f1ea) {
  P.rect(x - 1, y - 1, w + 2, h + 2, white);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, night ? (hash(x, y, 3) > 0.4 ? 0xf8d878 : 0x2a3448) : mix(0x6aa8d8, 0x2a5a8a, j / h));
  P.vl(x + (w >> 1), y, h, white); P.hl(x, y + (h >> 1), w, white);
}
export function husBild(id, night) {
  const key = `${id}|${night}`;
  if (HUSBILD.has(key)) return HUSBILD.get(key);
  const H = HUS[id], W = H.w + 16, HH = H.h + 40;
  const P = new Pix(W, HH);
  const ox = 8, gy = HH - 4;                         // bildens markrad
  const FALU = 0xa8382a, VIT = 0xf4f1ea;
  if (id === 'gard') {
    // falurött boningshus i två våningar med vita knutar, tegeltak och farstukvist
    const top = gy - H.h;
    wood(P, ox, top + 18, H.w, H.h - 18, FALU);
    for (const x of [ox, ox + H.w - 3]) P.rect(x, top + 18, 3, H.h - 18, VIT);
    for (let j = 0; j < 22; j++) { const inset = Math.round(j * 0.9); P.hl(ox - 4 + inset, top + 18 - j, H.w + 8 - inset * 2, j % 3 === 0 ? 0x6a2a20 : mix(0x8a3a2a, 0xa84a32, hash(j, 1, 3))); }
    P.rect(ox + 22, top - 8, 8, 12, 0x8a8a86); P.rect(ox + 21, top - 9, 10, 2, 0x6a6a66);   // skorstenen
    for (const wx of [ox + 12, ox + 40, ox + 96, ox + 124]) { windowW(P, wx, top + 24, 10, 12, night); windowW(P, wx, top + 44, 10, 12, night); }
    // farstukvisten och dörren
    const dx = H.door.x0 - H.x + ox;
    P.rect(dx - 6, gy - 22, (H.door.x1 - H.door.x0) + 12, 3, VIT); P.rect(dx - 5, gy - 19, 2, 19, VIT); P.rect(dx + (H.door.x1 - H.door.x0) + 3, gy - 19, 2, 19, VIT);
    P.rect(dx, gy - 18, H.door.x1 - H.door.x0, 18, 0x3a5a3a); P.rect(dx + 2, gy - 16, H.door.x1 - H.door.x0 - 4, 6, night ? 0xf8d878 : 0x6aa8d8); P.px(dx + H.door.x1 - H.door.x0 - 3, gy - 8, 0xd8b040);
    P.rect(dx - 4, gy - 2, (H.door.x1 - H.door.x0) + 8, 2, 0x8a8a86);
    // pelargoner i fönstren och en postlåda
    for (const wx of [ox + 12, ox + 40, ox + 96, ox + 124]) { P.px(wx + 2, top + 54, 0xd8304a); P.px(wx + 6, top + 54, 0xd8304a); P.hl(wx + 1, top + 55, 8, 0x3a8a2a); }
  } else if (id === 'lada') {
    // stora röda ladugården med vitt kryssade portar och höskulle
    const top = gy - H.h;
    wood(P, ox, top + 22, H.w, H.h - 22, 0xb03a2a, 5);
    for (let j = 0; j < 30; j++) { const inset = Math.round(j * 1.6); if (H.w + 8 - inset * 2 <= 0) break; P.hl(ox - 4 + inset, top + 22 - j, H.w + 8 - inset * 2, j % 4 === 0 ? 0x3a3a3e : mix(0x5a5a62, 0x6a6a72, hash(j, 2, 3))); }
    const px0 = H.door.x0 - H.x + ox, pw = H.door.x1 - H.door.x0;
    P.rect(px0, gy - 40, pw, 40, 0x8a2a20); P.box(px0, gy - 40, pw, 40, VIT); P.vl(px0 + (pw >> 1), gy - 40, 40, VIT);
    for (const [a, b] of [[px0, px0 + (pw >> 1)], [px0 + (pw >> 1), px0 + pw]]) { P.line(a, gy - 40, b - 1, gy - 1, VIT); P.line(b - 1, gy - 40, a, gy - 1, VIT); }
    P.rect(ox + (H.w >> 1) - 10, top + 6, 20, 14, 0x6a2a20); P.box(ox + (H.w >> 1) - 10, top + 6, 20, 14, VIT);    // höluckan
    for (const wx of [ox + 14, ox + H.w - 26]) windowW(P, wx, gy - 34, 12, 9, false);
    for (let k = 0; k < 6; k++) P.px(ox + (H.w >> 1) - 6 + k * 2, top + 18 + (k % 2), 0xe8c858);   // hö som sticker ut
  } else if (id === 'silo') {
    const top = gy - H.h;
    for (let y = top + 8; y < gy; y++) for (let x = 0; x < H.w; x++) { const k = x / H.w; P.px(ox + x, y, ((y - top) % 10 === 0) ? 0x7a7e86 : mix(0xb8bcc4, 0x7a7e86, Math.abs(k - 0.3) * 1.4)); }
    for (let j = 0; j < 9; j++) { const half = Math.round(Math.sqrt(Math.max(0, 1 - ((8 - j) / 9) ** 2)) * (H.w / 2)); P.hl(ox + (H.w >> 1) - half, top + j, half * 2, mix(0x9aa0aa, 0xd8dce4, j / 9)); }
    P.vl(ox + H.w - 4, top + 10, H.h - 12, 0x5a5e66); for (let y = top + 12; y < gy - 4; y += 4) P.hl(ox + H.w - 6, y, 4, 0x5a5e66);
  } else if (id === 'stall') {
    // stallet: brunt trä, vita fönsterkarmar, boxdörrar med hästhuvuden, väderflöjel
    const top = gy - H.h;
    wood(P, ox, top + 18, H.w, H.h - 18, 0x7a4a2a, 5);
    for (let j = 0; j < 22; j++) { const inset = Math.round(j * 1.2); P.hl(ox - 4 + inset, top + 18 - j, H.w + 8 - inset * 2, j % 3 === 0 ? 0x3a3a3e : mix(0x4a5058, 0x5a6068, hash(j, 5, 3))); }
    P.rect(ox + (H.w >> 1) - 2, top - 10, 4, 8, 0x6a6a66); P.line(ox + (H.w >> 1) - 6, top - 12, ox + (H.w >> 1) + 6, top - 12, 0x2a2a2e);   // väderflöjeln
    for (let i = 0; i < 6; i++) {
      const bx = ox + 10 + i * 40; if (bx + 22 > ox + H.w - 8) break;
      if (Math.abs(bx + 11 - (H.door.x0 - H.x + ox + 15)) < 26) continue;
      P.rect(bx, gy - 30, 22, 30, 0x5a3a1e); P.box(bx, gy - 30, 22, 30, VIT); P.line(bx, gy - 15, bx + 21, gy - 1, VIT); P.line(bx + 21, gy - 15, bx, gy - 1, VIT); P.hl(bx, gy - 15, 22, VIT);
      P.rect(bx + 3, gy - 28, 16, 12, 0x2a1e14);
    }
    const dx = H.door.x0 - H.x + ox;
    P.rect(dx, gy - 34, H.door.x1 - H.door.x0, 34, 0x4a2a14); P.box(dx, gy - 34, H.door.x1 - H.door.x0, 34, VIT);
    // skylten
    const s = $t('STALLET'), tw = textW(SMALL, s) + 8; P.rect(ox + (H.w >> 1) - (tw >> 1), top + 22, tw, 10, 0xf4f1ea); text(P, SMALL, s, ox + (H.w >> 1) - (tw >> 1) + 4, top + 24, 0x5a3a1e);
  } else if (id === 'domartorn') {
    const top = gy - H.h;
    for (const lx of [ox + 2, ox + H.w - 4]) P.rect(lx, top + 20, 2, H.h - 20, 0xf4f1ea);
    wood(P, ox, top + 4, H.w, 18, 0xf4f1ea, 4); P.rect(ox + 3, top + 8, H.w - 6, 8, 0x2a3a4a);
    P.rect(ox - 2, top, H.w + 4, 4, 0x3a7bd5); P.hl(ox - 2, top, H.w + 4, 0x6aa8e8);
    for (let k = 0; k < 4; k++) P.line(ox + 4, top + 22 + k * 8, ox + H.w - 4, top + 26 + k * 8, 0xd8d4c8);
  }
  // mörk kontur
  const out = new Pix(W, HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    if (P.d[(y * W + x) * 4 + 3]) { out.px(x, y, P.get(x, y)); continue; }
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < HH && P.d[(yy * W + xx) * 4 + 3]; })) out.px(x, y, 0x1e1a24);
  }
  const cv = out.flush();
  HUSBILD.set(key, cv);
  return cv;
}
// husbildens övre vänstra hörn i världen
export const husPos = (id) => { const H = HUS[id]; return { x: H.x - 8, y: H.base + 4 - (H.h + 40) }; };

// kvällen och natten: tända fönster i boningshuset och lyktan vid stallets dörr (efter mörkret, skärmrymd)
export function husNatt(ctx, cx, cy, VW) {
  const gp = husPos('gard'), top = gp.y + (HUS.gard.h + 40) - 4 - HUS.gard.h;
  for (const wx of [20, 48, 104, 132]) for (const wy of [24, 44]) {
    const x = gp.x + wx - cx, y = top + wy - cy;
    if (x < -20 || x > VW + 20) continue;
    ctx.fillStyle = 'rgba(255,214,120,0.16)'; ctx.fillRect(x - 3, y - 3, 16, 18);
    ctx.fillStyle = '#f8d878'; ctx.fillRect(x, y, 10, 12); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 5, y, 1, 12); ctx.fillRect(x, y + 6, 10, 1);
  }
  const sp = { x: HUS.stall.door.x0 - 6 - cx, y: HUS.stall.base - 38 - cy };
  ctx.fillStyle = 'rgba(255,214,120,0.22)'; ctx.fillRect(sp.x - 5, sp.y - 5, 12, 12); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(sp.x, sp.y, 3, 3);
}
