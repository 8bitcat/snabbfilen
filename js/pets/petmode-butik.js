// 🛍️ PET MODE OCH BUTIKEN – «köpet där man ser varan» (apprapporten 17 dec, p4 och p6, Carls val 22 dec):
//  • ❤️-saldot uppe till höger, hemma och i djuraffären, öppnar Butikens hjärtan när spelaren trycker på det. Ett litet
//    gult + i rutan visar att det går att trycka.
//  • I djuraffären står en skylt bredvid hjärtana: Djurvännens paket (köpet finns redan, priset rörs inte), startpaket i
//    Butiken. Trycket öppnar Butiken på fliken Djur med paketet först. Skylten syns när man har sitt första (gratis) djur
//    och försvinner när paketet är köpt en gång.
// Bara i appen (A.butikFinns). Ingen ruta dyker upp, ingen nedräkning och ingen figur säger «köp» (regeln i core/kop.js).
// Ett eget litet tillägg, så att djuraffärens grafik (petaffar.js) kan ritas om utan att skylten följer med i bråket.
import { BIG, SMALL, ctxText, textW } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { harKopt } from '../core/kop.js';

export const HJ_VAROR = ['djur-hj100', 'djur-hj500', 'djur-hj1500'];
export const START_VARA = 'djur-start';
const finns = (A) => { try { return !!A?.openButik && !!A.butikFinns?.(); } catch { return false; } };

// tryck på ❤️-saldot: Butikens hjärtan (plats = varifrån, till stats8). Svar: true om Butiken öppnades.
export function hjTryck(A, plats) {
  if (!finns(A)) return false;
  A.openButik({ bara: 'djur', visa: HJ_VAROR, plats });
  return true;
}
// det gula + i hjärtrutan r = { x, y, w, h } (bara när det får plats efter siffrorna)
export function hjPlus(ctx, A, r, n) {
  if (!r || !finns(A) || 14 + textW(BIG, String(n)) + 9 > r.w) return;
  const x = r.x + r.w - 8, y = r.y + 5;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 3, y + 1, 1, 5); ctx.fillRect(x + 1, y + 3, 5, 1);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 2, y, 1, 5); ctx.fillRect(x, y + 2, 5, 1);
}

// ---- skylten i djuraffären, till vänster om hjärtrutan hj
let txt = null;
const texter = () => {
  const t1 = $t('Djurvännens paket'), t2 = $t('Startpaket i Butiken');   // (språket kan bytas medan spelet går)
  if (!txt || txt.t1 !== t1 || txt.t2 !== t2) txt = { t1, t2, w: Math.max(textW(SMALL, t1), textW(SMALL, t2)) };
  return txt;
};
export function skyltYta(A, hj, antalDjur, minX = 0) {
  if (!hj || !finns(A) || !(antalDjur > 0) || harKopt(START_VARA)) return null;
  const T = texter(), w = T.w + 21, x = hj.x - 4 - w;
  return x < minX ? null : { x, y: hj.y, w, h: 16 };
}
export function skyltTryck(A, r, x, y) {
  if (!r || x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) return false;
  A.openButik({ bara: 'djur', visa: START_VARA, plats: 'petaffar_skylt' });
  return true;
}
// tass (5×5) i pixlar
const TASS = ['.#.#.', '#...#', '.###.', '#####', '.###.'];
export function ritaSkylt(ctx, r) {
  if (!r) return;
  const T = texter();
  ctx.fillStyle = '#2a1c1e'; ctx.fillRect(r.x, r.y, r.w, r.h);                       // kontur
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);         // skylten
  ctx.fillStyle = '#e8dcc4'; ctx.fillRect(r.x + 1, r.y + r.h - 2, r.w - 2, 1);         // skugga nedtill
  ctx.fillStyle = '#e8436a'; ctx.fillRect(r.x + 1, r.y + 1, 13, r.h - 2);              // rosa fält med tassen
  ctx.fillStyle = '#b8284e'; ctx.fillRect(r.x + 13, r.y + 1, 1, r.h - 2);
  ctx.fillStyle = '#ff8aa8'; ctx.fillRect(r.x + 1, r.y + 1, 12, 1);
  ctx.fillStyle = '#fff8ec';
  TASS.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(r.x + 5 + i, r.y + 5 + j, 1, 1); });
  ctxText(ctx, SMALL, T.t1, r.x + 17, r.y + 3, '#2a1c1e');
  ctxText(ctx, SMALL, T.t2, r.x + 17, r.y + 9, '#c9323a');
}
