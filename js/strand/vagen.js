// 🏖️ VÄGEN TILL PIXELSTRANDEN – allt staden behöver (js/scenes/city.js, js/city/map.js och js/city/citymap.js har bara
// korta krokar hit): platsen på kartan (kajens västra ände i Linnéstaden, inget hus tas), skylten på kajen, den blinkande
// pilen, zonen där man går över till stranden och raden för strandbussen i hållplatsdialogen.
import { BIG, ctxText, textW } from '../core/floor-pix.js';
import { drawRiktning } from '../core/riktning.js';
import { $t } from '../core/i18n.js';

const X0 = -1200, Y = [731, 774];                         // västra stadsgränsen, kajen + Södergatans bortre trottoar (map.js CITY.X0/SIDEWALK_SS/QUAY)
export const PARASOLL = ['.###.', '#####', '..#..', '..#..', '#####'];   // 5×5-ikonen
// kartplatsen: ser ut som ett hus för kartan, pilen (A.guideTo) och taxin – men står inte i ALL_BUILDINGS
export const STRANDPLATS = { id: 'strand', district: 'LINNÉSTADEN', icon: '🏖️', sign: $t('PIXELSTRANDEN'), row: 's', x: X0, w: 40, h: 1, d: 1, base: 742, door: { x0: X0 + 4, x1: X0 + 32, type: 'swing' }, enter: 'strand' };
export const SKYLTPUNKT = { x: X0 + 14, y: 752 };
// framme vid kanten: gå över till stranden
export const vidStranden = (x, y) => x <= X0 + 8 && y >= Y[0] && y <= Y[1];
// klick på skylten eller längst ut på kajen
export const strandKlick = (x, y) => x <= X0 + 96 && y >= SKYLTPUNKT.y - 54 && y <= Y[1] + 4 && !(y < Y[0] - 4 && x > X0 + 14 + skyltBredd());
export const strandGa = (y) => [X0 + 5, Math.max(Y[0] + 4, Math.min(Y[1] - 6, y))];
const skyltBredd = () => textW(BIG, $t('STRANDEN')) + 28;

export function drawStrandSkylt(ctx) {
  const { x, y } = SKYLTPUNKT, s = $t('STRANDEN'), w = skyltBredd(), top = y - 50;
  const R = (c, a, b, ww, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, ww, h); };
  R('rgba(20,12,30,.25)', x - 3, y - 1, w + 6, 2);
  for (const sx of [x + 4, x + w - 8]) { R('#6e4c30', sx, top + 18, 3, y - top - 18); R('#b08452', sx, top + 18, 1, y - top - 18); }
  R('#123a4a', x - 1, top - 1, w + 2, 22); for (let j = 0; j < 11; j++) R('#123a4a', x - 11 + j, top + 10 - j, 11 - j, j * 2 + 1);
  R('#2aa0b4', x, top, w, 20); for (let j = 0; j < 10; j++) R('#2aa0b4', x - 10 + j, top + 10 - j, 10 - j, j * 2);
  R('#7cd8dc', x, top, w, 2); R('#1c7488', x, top + 18, w, 2);
  for (let k = 0; k < w; k++) R('#f0d89a', x + k, top + 16 + (Math.sin(k / 5) > 0 ? 0 : 1), 1, 4 - (Math.sin(k / 5) > 0 ? 0 : 1));      // en sandrand nertill
  ctxText(ctx, BIG, s, x + 5, top + 6, '#0e4656'); ctxText(ctx, BIG, s, x + 4, top + 5, '#fffdf2');
  PARASOLL.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') R(j < 2 ? '#ffd23f' : '#fffdf2', x + w - 13 + i * 1, top + 5 + j, 1, 1); });
}
// den blinkande pilen (samma som ← TASSBACKEN) när man går på kajen nära kanten
export function drawStrandPil(ctx, walker, cam, VW, VH, t) {
  if (walker.py < Y[0] - 14) return;
  const dv = walker.px - X0;
  if (dv < 420) drawRiktning(ctx, Math.max(8, X0 - cam.x + 10), Math.max(30, Math.min(VH - 30, Y[0] - 56 - cam.y)), $t('STRANDEN'), -1, t, '#2aa0b4', '#0e4656', (420 - dv) / 140, PARASOLL);
}
// raden i hållplatsdialogen (samma biljett som de andra utflyktsbussarna)
export const strandRad = (harRad, knapp) => `<div class="prow shoprow"><span style="font-size:28px;text-align:center">🏖️</span><span class="nm">${$t('PIXELSTRANDEN')}<br><small class="sp">${$t('Strandbussen till baden, sandslotten och volleybollen')}</small></span><button class="btn btn-small ${harRad ? 'btn-go' : ''}" data-strand ${harRad ? '' : 'disabled'}>${knapp}</button></div>`;
