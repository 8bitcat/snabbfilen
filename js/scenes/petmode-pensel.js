// 🖌️ Pennorna till Pet mode-hemmet (petmode.js) och djuraffären (petaffar.js), omritade 2026-12-21 i samma stil som
// nya Landet och Söderkyrkan: tonramper med 5 toner och Bayer-dither i övergångarna, ljuset uppifrån vänster,
// konturer i en mörkare ton av grannfärgen (aldrig svart) och mjuka, dithrade markskuggor. Allt målas en gång till
// en cachad bild; bara markskuggorna under sakerna ritas varje bildruta, ur färdiga bilder.
import { Pix, mix, mul, bayer } from '../core/floor-pix.js';

export const KANT = 0x2a1c1e;
// en ramp [mörk, skugga, bas, ljus, högdager] ur en basfärg
export const ramp = (c, ljus = 0xfff8ec) => [mul(c, 0.62), mul(c, 0.8), c, mix(c, ljus, 0.32), mix(c, ljus, 0.6)];
// tonen v (0–1) ur rampen, med Bayer-dither mellan två toner (samma penna som Söderkyrkan och Tassbacken)
export function ton(pal, v, x, y) {
  const f = (v < 0 ? 0 : v > 0.999 ? 0.999 : v) * (pal.length - 1);
  let i = f | 0;
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[i < pal.length ? i : pal.length - 1];
}
// en platt ton ur rampen (ingen dither): till ytor som ska vara jämna, med tydliga steg mellan tonerna
export const flat = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.round(v * (pal.length - 1))))];
// fyll en rektangel pixel för pixel rakt i bilddatan (fn ger färg eller null) – snabbare än P.px när ytan är stor
export function fyll(P, x0, y0, x1, y1, fn) {
  const d = P.d, W = P.w, H = P.h;
  for (let y = y0; y <= y1; y++) {
    const yy = y - P.oy; if (yy < 0 || yy >= H) continue;
    const a = Math.max(x0, P.ox), b = Math.min(x1, P.ox + W - 1);
    for (let x = a; x <= b; x++) {
      const c = fn(x, y); if (c == null) continue;
      const i = (yy * W + x - P.ox) * 4;
      d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
    }
  }
}
// en rektangel i en färg, rakt i bilddatan (klipps mot bilden)
export function rekt(P, x, y, w, h, c) {
  const d = P.d, W = P.w, r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const x0 = Math.max(0, x - P.ox), x1 = Math.min(W, x + w - P.ox), y0 = Math.max(0, y - P.oy), y1 = Math.min(P.h, y + h - P.oy);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0, i = (yy * W + x0) * 4; xx < x1; xx++, i += 4) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
}
// mörka en pixel (skuggor på det som redan är målat)
export function morka(P, x, y, f) {
  const xx = x - P.ox, yy = y - P.oy; if (xx < 0 || yy < 0 || xx >= P.w || yy >= P.h) return;
  const i = (yy * P.w + xx) * 4, d = P.d; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f;
}
// ljus som faller på en yta: dithrat, starkast där nivå är hög
export function ljusa(P, x, y, niva, c = 0xfff2c8, a = 0.28) { if (bayer(x, y) < niva) P.px(x, y, c, a); }
// markskugga målad i bilden: en dithrad ellips som mörkar det som ligger under
export function skuggaPix(P, cx, cy, rx, ry, f = 0.74) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1 && (t < 0.7 || bayer(x, y) < (1 - t) / 0.3)) morka(P, x, y, f);
  }
}
// markskugga under en sak som står på golvet (ritas varje bildruta ur en cachad bild; foten i (x, y))
const SK = new Map();
export function markskugga(ctx, x, y, rx, ry = 2.5, a = 0.26) {
  rx = Math.max(2, Math.round(rx)); ry = Math.max(1.5, Math.round(ry * 2) / 2);
  const k = rx + '|' + ry + '|' + a;
  let cv = SK.get(k);
  if (!cv) {
    const P = new Pix(rx * 2 + 2, Math.ceil(ry * 2) + 2);
    for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) {
      const t = Math.hypot((i + 0.5 - P.w / 2) / rx, (j + 0.5 - P.h / 2) / ry);
      if (t < 1 && (t < 0.7 || bayer(i, j) < (1 - t) / 0.3)) P.px(i, j, 0x2a1820, a);
    }
    cv = P.flush(); SK.set(k, cv);
  }
  ctx.drawImage(cv, Math.round(x) - (cv.width >> 1) + 1, Math.round(y) - (cv.height >> 1));   // (lite åt höger: ljuset kommer uppifrån vänster)
}
// ett litet tassavtryck (mörkar det som ligger under): trampdyna 3×2 och tre tår
export function tass(P, x, y, f = 0.84) {
  for (const [dx, dy] of [[0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3], [-1, 0], [1, -1], [3, 0]]) morka(P, x + dx, y + dy, f);
}
