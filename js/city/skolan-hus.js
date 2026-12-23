// 🏫 PIXELSKOLAN på Äppelvägen 7 i Villaområdet (Nanis önskan 22 dec: «more jobs like doctor and teacher»).
// Samma skola som barnet går i (js/core/barn.js, bilden i js/core/barn-art.js): tegel i två våningar, vita fönster
// med barnens papperspynt, gaveln med klockan (visar speltiden) och en grön dubbeldörr under skylten. Här bor
// också skolgården: hagen med rutorna 1–8, basketkorgen och eleverna på rast. Inne: lärarjobbet (js/jobs/jobb-larare.js).
//   skolaArt(pennor)   → { paint, glow } till BUILDING_ART (pennorna är villornas egna, js/city/buildings-villa.js)
//   HAGE, paintHage, paintKorg, ritaRast → skolgården (js/city/props.js)
import { Pix, SMALL, text, textW } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { ART_OVER as O, artBox, baseOf } from './map.js';
import { drawPerson } from '../core/people.js';
import { $t } from '../core/i18n.js';

const { fyll, passa } = PENNOR;
const { VIT, MASS, STEN, ZINK } = FARGER;
const TEGEL = [0x5e2218, 0x8c3a2c, 0xa84a3a, 0xba5a46, 0xd07c62];
const PYNT = [0xf0c030, 0xe04848, 0x4a8de0, 0x52b464, 0xf06aa0, 0x9a5ad8];   // papperspyntet i fönstren
const META = {};

// tegel i löpförband: skift om 3 px (fogen ett halvt steg mörkare, så att väggen läses som en yta)
function tegel(P, x0, y0, x1, y1) {
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const r = Math.floor((y1 - Y) / 3), ry = (y1 - Y) % 3, bx = (X - x0 + (r & 1) * 4 + 80) % 8;
    if (ry === 0 || bx === 7) return TEGEL[2];
    const k = (Math.floor((X - x0 + (r & 1) * 4) / 8) * 7 + r * 5) % 11;
    return k === 0 ? TEGEL[2] : k === 4 ? TEGEL[4] : TEGEL[3];
  });
}
// hörnkedjan: ljusa stenar, varannan lång
function hornkedja(P, x, y0, y1, hoger) {
  for (let y = y1, n = 0; y > y0; y -= 6, n++) {
    const w = n & 1 ? 4 : 6, xx = hoger ? x - w + 1 : x, h = Math.min(6, y - y0);
    fyll(P, xx, y - h + 1, xx + w - 1, y, (X, Y) => (Y === y ? STEN[1] : Y === y - h + 1 ? STEN[4] : X === xx + w - 1 ? STEN[2] : STEN[3]));
  }
}
// papperspynt på rutan: en blomma, en stjärna eller ett hjärta, 5×5
const FIG = [['.#.#.', '##o##', '.ooo.', '##o##', '.#.#.'], ['..#..', '#####', '.###.', '.###.', '#...#'], ['.#.#.', '#####', '#####', '.###.', '..#..']];
function pynt(P, x, y, n) {
  const c = PYNT[n % PYNT.length], f = FIG[n % FIG.length];
  f.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') P.px(x + i, y + j, ch === 'o' ? 0xfff08a : c); }));
}

export function skolaArt(V) {
  function paint(b, night, opts = {}) {
    const box = artBox(b), base = baseOf(b), top = box.y;
    const P = new Pix(b.w + 2 * O, base + 4 - top), baseY = base - top, L = O, xr = L + b.w - 1;
    const lit = [], lamps = [];
    const dc = Math.round((b.door.x0 + b.door.x1) / 2 - b.x + O);
    const wh = 58, wt = baseY - wh, rh = 19, GW = 23;                      // vägghöjd, väggens överkant, taket, halva gavelns bredd
    const TAK = V.ramp(0x5a5666);
    // ---- väggen, sockeln, mellanbandet och hörnen ----
    tegel(P, L, wt, xr, baseY - 6);
    fyll(P, L, baseY - 5, xr, baseY - 1, (X, Y) => (Y === baseY - 5 ? STEN[4] : (X - L) % 14 === 13 ? STEN[0] : Y === baseY - 1 ? STEN[1] : STEN[2]));
    P.hl(L, wt + 29, b.w, VIT[4]); P.hl(L, wt + 30, b.w, VIT[2]); P.hl(L, wt + 31, b.w, TEGEL[1]);
    hornkedja(P, L, wt, baseY - 6, false); hornkedja(P, xr, wt, baseY - 6, true);
    // ---- taket i skiffergrå plåt, två skorstenar, takfoten ----
    V.skorsten(P, L + 14, wt - rh - 5, 7, 9); V.skorsten(P, xr - 20, wt - rh - 5, 7, 9);
    V.plattak(P, L - 3, xr + 3, wt - 2, rh, TAK, 11);
    V.takfot(P, L - 5, xr + 5, wt - 1);
    V.skugga(P, L, xr, wt + 1, 3);
    // ---- mittpartiet: skjuter fram en bit, med gaveln över taket ----
    const gx0 = dc - GW, gx1 = dc + GW, spets = wt - 1 - GW;
    tegel(P, gx0, wt - 1, gx1, baseY - 6);
    P.vl(gx0, wt, wh - 6, TEGEL[4]); P.vl(gx1, wt, wh - 6, TEGEL[1]); P.darken(gx1 + 1, wt + 3, 2, wh - 9, 0.76);
    P.hl(gx0, wt + 29, GW * 2 + 1, VIT[4]); P.hl(gx0, wt + 30, GW * 2 + 1, VIT[2]);
    for (let y = wt - 1; y >= spets - 1; y--) {
      const half = y - spets + 2;
      for (let x = dc - half; x <= dc + half; x++) {
        const d = half - Math.abs(x - dc);
        if (d < 1) P.px(x, y, x <= dc ? TAK[4] : TAK[1]);
        else if (d < 4) P.px(x, y, x <= dc ? (d === 1 ? VIT[4] : VIT[3]) : (d === 3 ? VIT[2] : VIT[1]));
        else if (d === 4) P.px(x, y, TEGEL[1]);
        else P.px(x, y, (wt - 1 - y) % 3 === 0 ? TEGEL[2] : TEGEL[3]);
      }
    }
    P.rect(dc - 1, spets - 5, 3, 4, MASS[2]); P.vl(dc - 1, spets - 5, 4, MASS[4]); P.px(dc, spets - 6, MASS[4]);   // knoppen
    // ---- klockan i gaveln: vit tavla i en mässingsring (visarna ritas levande i glow) ----
    const ky = wt - 6;
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      const r = Math.hypot(x, y);
      if (r < 5.6) P.px(dc + x, ky + y, x + y < -4 ? 0xfffdf7 : x + y > 5 ? 0xded8c8 : 0xf6f1e4);
      else if (r < 7.4) P.px(dc + x, ky + y, x + y < 0 ? MASS[3] : MASS[1]);
    }
    for (const [x, y] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) P.px(dc + x, ky + y, 0x6a6470);
    // ---- fönstren: två våningar, två på var sida om mitten och två smala över skylten ----
    let n = 0;
    for (const wx of [L + 9, L + 27, xr - 39, xr - 21]) for (const wy of [wt + 9, wt + 36]) {
      V.fonster(P, wx, wy, 13, 14, { gardin: null, krona: wy < wt + 20 }, night, lit);
      if (wy > wt + 20) pynt(P, wx + (n & 1 ? 2 : 6), wy + 4, n); n++;
    }
    for (const wx of [dc - 16, dc + 4]) V.fonster(P, wx, wt + 7, 13, 11, { gardin: 0xf0c860, krona: false }, night, lit);
    // ---- skylten: mörkblå emaljplåt med guldkant ----
    const s = $t('PIXELSKOLAN'), F = passa(s, 66), w = Math.min(b.w - 16, textW(F, s) + 10), sy = wt + 21;
    const sx = dc - (w >> 1);
    fyll(P, sx, sy, sx + w - 1, sy + 11, (X, Y) => (X === sx || Y === sy ? MASS[4] : X === sx + w - 1 || Y === sy + 11 ? MASS[1] : Y === sy + 1 ? 0x35599a : 0x24427c));
    P.darken(sx + 1, sy + 12, w, 2, 0.74);
    text(P, F, s, dc - (textW(F, s) >> 1), sy + (F === SMALL ? 4 : 3), 0xfff4d0);
    // ---- dubbeldörren med överljus, trappan, lyktorna ----
    V.door(P, dc - 10, baseY - 26, 21, 22, 0x2f7a56, night, lit);
    P.vl(dc, baseY - 26, 21, 0x173e2c); P.vl(dc + 1, baseY - 25, 20, 0x4c9a76);
    P.rect(dc - 3, baseY - 15, 2, 2, MASS[3]);
    V.trappa(P, dc, baseY, 22);
    V.lykta(P, dc - 17, baseY - 21, night, lit, lamps); V.lykta(P, dc + 17, baseY - 21, night, lit, lamps);
    PENNOR.kruka(P, dc - 22, baseY - 1, 0xf0c030); PENNOR.kruka(P, dc + 18, baseY - 1, 0xe04848);
    V.stupror(P, xr - 1, wt + 1, baseY - 8);
    if (opts.snow) for (let i = -4; i < b.w + 4; i++) if (Math.abs(L + i - dc) > GW - 2) { P.px(L + i, wt - rh - 1, 0xf6f8ff); P.px(L + i, wt - rh, 0xe6ecfa); }
    V.kontur(P);
    V.markskugga(P, L - 1, xr, baseY, 6);
    META[b.id] = { lit: lit.map(([x, y, w2, h]) => [x + b.x - O, y + top, w2, h]), lamps: lamps.map(([x, y]) => [x + b.x - O, y + top]), kl: [dc + b.x - O, ky + top] };
    return P.flush();
  }
  // klockans visare går med spelets klocka; på kvällen lyser fönstren och lyktorna
  function glow(ctx, b, st) {
    const m = META[b.id];
    if (!m) return;
    const h = st.hour ?? st.env?.hour ?? 12, [kx, ky] = m.kl;
    const visare = (v, len, c) => { ctx.fillStyle = c; for (let i = 0; i <= len; i++) ctx.fillRect(kx + Math.round(Math.sin(v) * i), ky - Math.round(Math.cos(v) * i), 1, 1); };
    visare((h % 1) * Math.PI * 2, 4, '#4a4452'); visare((h % 12) / 12 * Math.PI * 2, 3, '#2a1f3a');
    const k = Math.max(0, Math.min(1, (st.env?.dark ?? (st.night ? 0.5 : 0)) / 0.5));
    if (!k) return;
    const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, w, h2] of m.lit) { ctx.fillStyle = `rgba(255,200,112,${(0.3 * k).toFixed(3)})`; ctx.fillRect(x, y, w, h2); }
    for (const [x, y] of m.lamps) { ctx.fillStyle = `rgba(255,208,128,${(0.22 * k).toFixed(3)})`; ctx.fillRect(x - 6, y - 4, 13, 11); }
    ctx.globalCompositeOperation = op;
  }
  return { paint, glow };
}

// ---------------------------------------------------------------- skolgården
// hagen: målade rutor 1–8 på en sandfärgad plan (origo = nedre vänstra hörnet)
export const HAGE = { w: 62, h: 19 };
export function paintHage(P) {
  const G = [0xa89470, 0xc8b48c, 0xd8c69e, 0xe6d8b4], VITA = 0xfdf8ea;
  fyll(P, 0, -HAGE.h, HAGE.w - 1, -1, (X, Y) => {
    if ((X === 0 || X === HAGE.w - 1) && (Y === -HAGE.h || Y === -1)) return null;
    if (Y === -1 || X === HAGE.w - 1) return G[0];
    if (Y === -HAGE.h || X === 0) return G[3];
    return (X * 7 + Y * 13) % 29 === 0 ? G[1] : G[2];
  });
  const ruta = (x, y, n, c) => { fyll(P, x, y, x + 9, y + 7, () => c); P.box(x, y, 10, 8, VITA); text(P, SMALL, String(n), x + (textW(SMALL, String(n)) > 2 ? 4 : 5), y + 2, 0x4a3a34); };
  const F = [0xf0a0b8, 0x9ad0f0, 0xf6dc78, 0xa8dc9a];
  ruta(3, -14, 1, F[0]); ruta(12, -14, 2, F[1]); ruta(21, -18, 3, F[2]); ruta(21, -10, 4, F[3]); ruta(30, -14, 5, F[0]); ruta(39, -18, 6, F[1]); ruta(39, -10, 7, F[2]); ruta(48, -14, 8, F[3]);
}
// basketkorgen: stolpe, vit platta med röd ruta, orange ring och nät (origo = stolpens fot)
export function paintKorg(P) {
  P.rect(-3, -2, 7, 3, STEN[2]); P.hl(-3, -2, 7, STEN[4]); P.hl(-3, 0, 7, STEN[0]);
  for (let y = -44; y < -2; y++) { P.px(0, y, ZINK[4]); P.px(1, y, ZINK[2]); P.px(2, y, ZINK[0]); }
  fyll(P, -10, -58, 12, -42, (X, Y) => (X === -10 || Y === -58 ? VIT[4] : X === 12 || Y === -42 ? VIT[0] : VIT[3]));
  P.box(-4, -52, 11, 7, 0xd4323a);
  P.hl(-4, -43, 11, 0xf08a2a); P.hl(-4, -42, 11, 0xb8501a);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2 === 0 && i >= (j >> 1) && i < 9 - (j >> 1)) P.px(-3 + i, -41 + j, 0xeef0f0);
  for (const [x, y] of [[-10, -58], [12, -58], [-10, -42], [12, -42]]) P.erase(x, y, 1, 1);
}
// eleverna på rast (vardagar 9–15 när det inte är snö eller mörkt): en hoppar hage, en tittar på
const ELEV = [
  { skin: '#a0643c', hair: '#1e1a24', style: 'bun', top: 'tee', shirt: '#f0b429', pants: '#2d3a5c', shoes: '#c23b3b', kid: true, build: 4 },
  { skin: '#f6d7bf', hair: '#d9a95c', style: 'short', top: 'stripes', shirt: '#3a7bd5', accent: '#f4f1ea', pants: '#7a2e2e', shoes: '#f2f2f2', kid: true, build: 4 },
];
export const rast = (env) => { const h = env?.hour ?? 0, d = Math.max(1, env?.day | 0); return h >= 9 && h < 15 && (d - 1) % 7 < 5 && !(env?.weather?.snowCover > 0.5); };
const HOPP = [[8, -8], [17, -8], [26, -8], [35, -8], [44, -8], [53, -8]];
export function ritaRast(ctx, env, x, y) {
  if (!rast(env)) return;
  const T = (env.t || 0) * 1.7, n = Math.floor(T) % 12, k = T % 1, i = n < 6 ? n : 11 - n, j = n < 5 ? i + 1 : n === 5 ? 5 : n < 11 ? i - 1 : 0;
  const a = HOPP[i], b = HOPP[j], f = k < 0.45 ? 0 : (k - 0.45) / 0.55;
  const px = Math.round(x + a[0] + (b[0] - a[0]) * f), lyft = Math.round(Math.sin(f * Math.PI) * 5);
  ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(px - 4, y - 8, 9, 2);
  drawPerson(ctx, px, y - 7 - lyft, ELEV[0], n < 6 ? 'right' : 'left', f > 0 ? 3 : 0);
  ctx.fillStyle = 'rgba(20,12,30,.28)'; ctx.fillRect(x + 59, y - 1, 9, 2);
  drawPerson(ctx, x + 63, y, ELEV[1], 'left', n === 5 ? 10 : 0);
}
