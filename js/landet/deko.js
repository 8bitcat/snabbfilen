// LANDET – rekvisitan som står på marken och ritas y-sorterat av scenen (js/scenes/landet.js):
//   staketBitar(pen, stil, grind, sten) → [{ fy, draw(ctx) }]   hagarnas staket ('tra' = brunt trä, 'vit' = vitmålat)
//     pen = [x0, y0, x1, y1]; grind = [gx0, gx1] lucka i norra staketet; sten = södra sidan är fårhagens stenmur (marken)
//   ritaHinder(ctx, h)          ridbanans hinder (HINDER i karta.js: x, y, typ bom|oxer|mur, färg c)
//   ritaOrtsskylt(ctx)          ortsskylten PIXELSTADEN med rött streck (ORTSSKYLT)
//   ritaHallplats(ctx)          busshållplatsen LANDET med bänk (HALLPLATS)
//   ritaButik(ctx, oppen)       gårdsbutiken vid vägen (BUTIK); oppen = man äger gården (ägg och mjölk på disken)
//   ritaDomartorn(ctx)          domartornet vid ridbanan (HUS.domartorn)
//   ritaTrad(ctx, x, y, sort, t) lövträd ('lov') och granar ('gran'), fötterna i (x, y)
// Allt ritas med fotpunkten i världens koordinater (scenen har redan flyttat ctx med kameran).
import { SMALL, ctxText } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { HUS, HALLPLATS, ORTSSKYLT } from './karta.js';
import { husBild, husPos } from './hus.js';
import { drawTrad } from './djur.js';

export const BUTIK = { x: 660, y: 206 };   // gårdsbutiken vid vägen (norra renen, väster om gården)
const TRA = ['#8a5a30', '#b07a48', '#5a3a1e'], VIT = ['#e8e4d8', '#ffffff', '#a8a49a'];
export function staketBitar(pen, stil, gap = null, sten = false) {
  const color = stil === 'vit' ? VIT : TRA;
  const [x0, y0, x1, y1] = pen, out = [];
  const rail = (ctx, ax, bx, y) => { ctx.fillStyle = color[0]; ctx.fillRect(ax, y - 9, bx - ax, 2); ctx.fillRect(ax, y - 5, bx - ax, 2); ctx.fillStyle = color[1]; ctx.fillRect(ax, y - 8, bx - ax, 1); ctx.fillRect(ax, y - 4, bx - ax, 1); for (let x = ax; x < bx; x += 12) { ctx.fillStyle = color[2]; ctx.fillRect(x, y - 11, 2, 11); ctx.fillStyle = color[0]; ctx.fillRect(x, y - 11, 1, 11); } };
  if (gap) out.push({ fy: y0, draw: (ctx) => { rail(ctx, x0, gap[0], y0); rail(ctx, gap[1], x1, y0); } }); else out.push({ fy: y0, draw: (ctx) => rail(ctx, x0, x1, y0) });
  if (!sten) out.push({ fy: y1, draw: (ctx) => rail(ctx, x0, x1, y1) });
  for (const sx of [x0, x1 - 2]) out.push({ fy: y1 - 0.5, draw: (ctx) => { ctx.fillStyle = color[2]; ctx.fillRect(sx, y0 - 11, 2, y1 - y0 + 11); for (let y = y0; y < y1; y += 10) { ctx.fillStyle = color[0]; ctx.fillRect(sx - 1, y - 2, 4, 2); } } });
  return out;
}
// ridbanans hinder (färgade bommar på stöd)
export const ritaHinder = (ctx, h) => {
  const c = '#' + h.c.toString(16).padStart(6, '0');
  for (const sx of [h.x - 12, h.x + 10]) { ctx.fillStyle = '#f4f1ea'; ctx.fillRect(sx, h.y - 16, 3, 16); ctx.fillStyle = c; ctx.fillRect(sx, h.y - 16, 3, 2); ctx.fillRect(sx, h.y - 10, 3, 2); }
  if (h.typ === 'mur') { for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { ctx.fillStyle = (i + j) % 2 ? '#b85a3a' : '#a04a2e'; ctx.fillRect(h.x - 9 + i * 4 + (j % 2) * 2, h.y - 9 + j * 3, 4, 3); } }
  else for (const yy of h.typ === 'oxer' ? [12, 7] : [11]) for (let x = h.x - 9; x < h.x + 10; x += 2) { ctx.fillStyle = ((x - h.x) >> 2) & 1 ? c : '#f4f1ea'; ctx.fillRect(x, h.y - yy, 2, 2); }
};
// skyltarna: ortsskylten och busshållplatsen
export const ritaOrtsskylt = (ctx) => {
  const { x, y } = ORTSSKYLT;
  ctx.fillStyle = '#5a5e66'; ctx.fillRect(x - 1, y - 18, 2, 18);
  ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 15, y - 31, 30, 14); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 14, y - 30, 28, 12);
  ctxText(ctx, SMALL, $t('PIXEL'), x - 10, y - 28, '#1e1a24'); ctxText(ctx, SMALL, $t('STADEN'), x - 12, y - 23, '#1e1a24');
  ctx.fillStyle = '#d8343c'; for (let i = 0; i < 26; i++) ctx.fillRect(x - 13 + i, y - 19 - Math.round(i * 0.42), 2, 1);
};
export const ritaHallplats = (ctx) => {
  const { x, y } = HALLPLATS;
  ctx.fillStyle = '#5a5e66'; ctx.fillRect(x, y - 30, 2, 30);
  ctx.fillStyle = '#f0c030'; ctx.fillRect(x - 6, y - 34, 14, 10); ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 6, y - 34, 14, 1);
  ctxText(ctx, SMALL, $t('BUSS'), x - 5, y - 32, '#1e1a24');
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 6, y - 7, 18, 3); ctx.fillRect(x + 7, y - 4, 2, 4); ctx.fillRect(x + 21, y - 4, 2, 4);   // bänken
};
// gårdsbutiken: ett litet stånd med tak, lådor med ägg och mjölkflaskor och en skylt
export const ritaButik = (ctx, oppen) => {
  const { x, y } = BUTIK;
  ctx.fillStyle = 'rgba(20,12,30,.25)'; ctx.fillRect(x - 17, y - 1, 34, 3);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 15, y - 22, 2, 22); ctx.fillRect(x + 13, y - 22, 2, 22);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x - 16, y - 9, 32, 3); ctx.fillStyle = '#b07a48'; ctx.fillRect(x - 16, y - 9, 32, 1);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#d8343c' : '#f4f1ea'; ctx.fillRect(x - 18 + i * 4, y - 27, 4, 5); }
  ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 18, y - 22, 36, 1);
  if (oppen) {
    ctx.fillStyle = '#c8a870'; ctx.fillRect(x - 13, y - 13, 10, 4); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#f4ead8'; ctx.fillRect(x - 12 + i * 2, y - 14, 2, 2); }
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f4f4f0'; ctx.fillRect(x + 2 + i * 4, y - 15, 3, 6); ctx.fillStyle = '#3a7bd5'; ctx.fillRect(x + 2 + i * 4, y - 16, 3, 1); }
  }
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 13, y - 21, 26, 7); ctxText(ctx, SMALL, $t('ÄGG'), x - 10, y - 20, '#5a3a1e');
};
export const ritaDomartorn = (ctx) => { const p = husPos('domartorn'); ctx.drawImage(husBild('domartorn', false), p.x, p.y); };
export const ritaTrad = (ctx, x, y, sort, t) => drawTrad(ctx, x, y, sort, t);
