// 🏨 PIXEL HOTELL i downtown (kontor2, x 2304–2384 – förr BÖRSHUSET): ett grandhotell i gräddvit puts med skiffertak,
// tre takkupor, franska balkonger, en lodrät neonskylt mitt på fasaden, en vinröd baldakin med glödlampor och hotellets
// namn, varm lobby bakom glaset, karuselldörr i mässing, röd matta och en portier. Öppet dygnet runt.
// Samma kontrakt och verktyg som downtowns andra hus (DT i buildings-downtown.js): paint målas en gång per (natt, snö),
// lobbyn, dörren och portieren ritas av liveOffice och ljuset av glowOffice. Här läggs glödlamporna och neonet till.
import { SMALL, BIG, textW, eachTextPixel, mix, mul } from '../core/floor-pix.js';
import { DT } from './buildings-downtown.js';
import { baseOf } from './map.js';
import { $t } from '../core/i18n.js';

const PUTS = 0xf0e4cc, PUTS_LJUS = 0xfff6e4, PUTS_MORK = 0xc8b494, VIN = 0x7a1e36, VIN_LJUS = 0xa83450, VIN_MORK = 0x4a1022, GULD = 0xe8bc54, GULD_LJUS = 0xfff0b0, GULD_MORK = 0x9a6c28;
const SKIFFER = [0x232c3c, 0x303c50, 0x40506a, 0x566886, 0x7488a8];
const TAK = { y0: 13, y1: 39 }, VAN = { y0: 45, h: 22, n: 4 }, BALD = { y0: 134, h: 13 };
const NEON = { x0: 41, x1: 55, y0: 48, y1: 124 };                       // den lodräta skylten (canvas-x: huset börjar på 8)

function skiffertak(P, K, L, R) {
  // mansardtaket: skiffer i fjäll, brant fall med ljusa kanter åt vänster, järnkrön och tre kupor med runda fönster
  const { y0, y1 } = TAK;
  for (let y = y0; y < y1; y++) {
    const inn = Math.round((y1 - y) * 0.22), rad = ((y - y0) / 4) | 0, iy = (y - y0) % 4;
    for (let x = L + inn; x < R - inn; x++) {
      const ix = (x + (rad & 1 ? 3 : 0)) % 6, v = ((x * 7 + rad * 13) >> 2) % 5;
      let t = v === 0 ? 1 : v === 3 ? 3 : 2;
      if (iy === 3 || (ix === 0 && iy > 0)) t = Math.max(0, t - 1);
      if (iy === 0 && ix > 1 && ix < 4) t = Math.min(4, t + 1);
      if (x < L + inn + 2) t = 4; else if (x >= R - inn - 3) t = 0;
      P.px(x, y, SKIFFER[t]);
    }
  }
  const a = L + 6, b = R - 6;
  P.rect(a, y0 - 2, b - a, 2, GULD_MORK); P.hl(a, y0 - 2, b - a, GULD);
  for (let x = a + 1; x < b - 1; x += 4) { P.vl(x, y0 - 5, 3, GULD_MORK); P.px(x, y0 - 6, GULD); }
  K.ledges.push([a, y0 - 3, b - a, 1]);
  // kuporna
  for (const cx of [L + 15, L + 40, L + 65]) {
    const mitt = cx === L + 40, w = mitt ? 15 : 11, x0 = cx - (w >> 1), yT = mitt ? 15 : 19, yB = y1 - 2;
    P.darken(x0 + w, yT + 3, 2, yB - yT - 3, 0.6);
    P.rect(x0, yT + 4, w, yB - yT - 4, PUTS); P.vl(x0, yT + 4, yB - yT - 4, PUTS_LJUS); P.vl(x0 + w - 1, yT + 4, yB - yT - 4, PUTS_MORK);
    for (let j = 0; j < 5; j++) { const hw = Math.round((w / 2 + 1) * (j + 1) / 5); P.hl(cx - hw, yT + j, hw * 2 + 1, j === 4 ? VIN_MORK : SKIFFER[3]); P.px(cx - hw, yT + j, SKIFFER[4]); P.px(cx + hw, yT + j, SKIFFER[1]); }
    P.px(cx, yT - 1, GULD); P.px(cx, yT - 2, GULD_LJUS);
    const r = mitt ? 4 : 3, wy = yT + 6 + r;
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
      const d = Math.hypot(i, j);
      if (d > r + 1.2) continue;
      P.px(cx + i, wy + j, d > r + 0.2 ? (i + j < 0 ? PUTS_LJUS : PUTS_MORK) : i === 0 || j === 0 ? PUTS : K.night ? 0xffd890 : i + j < -1 ? 0xb8d8f0 : i + j < 2 ? 0x7a9cc0 : 0x4a6484);
    }
    if (K.night) K.glows.push([cx - r, wy - r, r * 2 + 1, r * 2 + 1, 0xffc870, 0.22]);
    K.ledges.push([x0, yT + 3, w, 1]);
  }
}
function neonskylt(P, K) {
  // skylten: vinröd plåtlåda i guldram på två fästen, bokstäverna under varandra (neonet tänds i glow)
  const { x0, x1, y0, y1 } = NEON, s = [...$t('HOTELL')].slice(0, 7), w = x1 - x0;
  P.darken(x1, y0 + 2, 3, y1 - y0, 0.7);
  P.rect(x0, y0, w, y1 - y0, VIN_MORK); P.rect(x0 + 1, y0 + 1, w - 2, y1 - y0 - 2, GULD_MORK); P.hl(x0, y0, w, GULD_LJUS); P.vl(x0, y0, y1 - y0, GULD); P.hl(x0, y1 - 1, w, GULD_MORK);
  P.rect(x0 + 2, y0 + 2, w - 4, y1 - y0 - 4, VIN); P.vl(x0 + 2, y0 + 2, y1 - y0 - 4, VIN_MORK); P.hl(x0 + 2, y0 + 2, w - 4, VIN_MORK); P.vl(x1 - 3, y0 + 3, y1 - y0 - 5, VIN_LJUS);
  // solen överst på skylten
  const cx = (x0 + x1) >> 1;
  for (let k = -3; k <= 3; k++) P.vl(cx + k, y0 - 4 + Math.abs(k), 4 - Math.abs(k), k & 1 ? GULD : GULD_LJUS);
  const steg = Math.floor((y1 - y0 - 8) / s.length), yy = y0 + 4 + ((y1 - y0 - 8 - steg * s.length + steg - 7) >> 1), ut = [];
  s.forEach((ch, i) => {
    const tx = cx - (textW(BIG, ch) >> 1), ty = yy + i * steg;
    eachTextPixel(BIG, ch, tx + 1, ty + 1, 1, (px, py) => P.px(px, py, VIN_MORK));
    eachTextPixel(BIG, ch, tx, ty, 1, (px, py) => P.px(px, py, 0xfff2d8));
    K.texts.push([...DT.textGlow(BIG, ch, 1, 0xffb060, K.wx(tx), K.wy(ty)), 0.75]);
    ut.push([K.wx(tx), K.wy(ty), ch]);
  });
  K.ledges.push([x0, y0 - 1, w, 1]);
}
function paintHotell(b, night, opts) {
  const K = DT.begin(b, night, opts), P = K.P, { L, R, baseY } = K, W = b.w;
  skiffertak(P, K, L, R);
  DT.corniceBand(P, K, L, TAK.y1, W, PUTS);
  // putsen: gräddvit med hörnkedjor i sten och en list mellan våningarna
  const top = TAK.y1 + 5, bot = BALD.y0;
  P.rect(L, top, W, bot - top, PUTS);
  P.darken(L, top, W, 2, 0.84);
  for (let y = top; y < bot; y += 6) for (const [x, w] of [[L, (((y - top) / 6) | 0) & 1 ? 5 : 3], [R - ((((y - top) / 6) | 0) & 1 ? 5 : 3), (((y - top) / 6) | 0) & 1 ? 5 : 3]]) {
    P.rect(x, y, w, 5, x === L ? PUTS_LJUS : mul(PUTS, 0.88)); P.hl(x, y + 5, w, PUTS_MORK);
  }
  for (let f = 1; f < VAN.n; f++) { const y = VAN.y0 + f * VAN.h - 2; P.hl(L, y, W, PUTS_LJUS); P.hl(L, y + 1, W, PUTS_MORK); }
  // fönstren: två på var sida om skylten, vinröda gardiner, franska balkonger på våning 2 och 4, blomlådor på 1 och 3
  const cols = [L + 6, L + 20, L + 49, L + 63];
  for (let f = 0; f < VAN.n; f++) cols.forEach((x, k) => {
    const y = VAN.y0 + f * VAN.h + 3;
    // en vit båge med slutsten ovanför
    P.hl(x - 1, y - 2, 13, PUTS_LJUS); P.px(x + 5, y - 2, GULD); P.px(x + 5, y - 3, PUTS_LJUS);
    DT.upperWindow(K, x, y, 11, 14, { frame: 0xfff8ec, seed: 2, gid: f * 10 + k, juliet: f % 2 === 0, flowers: f % 2 === 1 });
  });
  neonskylt(P, K);
  // bottenvåningen: mörkröd marmor, två höga lobbyfönster och karuselldörren
  const gT = BALD.y0 + BALD.h, dx0 = K.dx0, dx1 = K.dx1;
  DT.granite(P, L, gT, W, baseY - gT, 0x5a2a34, 5, 0.12);
  P.rect(L, baseY - 5, W, 5, 0x2e1a24); P.hl(L, baseY - 5, W, 0x6a4450);
  const panes = [[L + 3, gT + 3, dx0 - 7 - L - 3, baseY - gT - 9], [dx1 + 7, gT + 3, R - 3 - dx1 - 7, baseY - gT - 9]];
  for (const [i, [x, y, w, h]] of panes.entries()) {
    P.rect(x - 2, y - 2, w + 4, h + 4, GULD_MORK); P.hl(x - 2, y - 2, w + 4, GULD_LJUS); P.vl(x - 2, y - 1, h + 3, GULD); P.hl(x - 2, y + h + 1, w + 4, VIN_MORK);
    DT.paintLobby(P, x, y, w, h, night, i * 7 + 3, { wall: 0xf4dcb4 });
    // sammetsgardinerna i lobbyfönstren
    for (let j = 0; j < h; j++) { const d = j < 4 ? 4 - (j >> 1) : j > h - 6 ? 2 : 1; P.hl(x, y + j, d, j & 1 ? VIN : VIN_LJUS); P.hl(x + w - d, y + j, d, j & 1 ? VIN_MORK : VIN); }
    K.lit.push([x, y, w, h, 0.12, true]);
  }
  // baldakinen: vinröd med guldkant, namnet och två rader glödlampor (tänds i live/glow)
  const by = BALD.y0, bh = BALD.h;
  P.rect(L - 3, by, W + 6, bh, VIN); P.hl(L - 3, by, W + 6, GULD_LJUS); P.hl(L - 3, by + 1, W + 6, GULD_MORK); P.hl(L - 3, by + bh - 2, W + 6, GULD); P.hl(L - 3, by + bh - 1, W + 6, GULD_MORK);
  P.vl(L - 3, by, bh, VIN_LJUS); P.vl(R + 2, by, bh, VIN_MORK);
  for (let x = L - 2; x < R + 2; x += 4) { P.px(x, by + bh, VIN_LJUS); P.px(x + 1, by + bh, VIN); P.px(x + 2, by + bh, VIN); }
  P.darken(L, by + bh + 1, W, 3, 0.66);
  K.ledges.push([L - 3, by - 1, W + 6, 1]);
  const namn = $t('PIXEL HOTELL'), F = textW(BIG, namn) <= W + 1 ? BIG : SMALL, nx = DT.centerX(F, namn, (L + R) / 2), ny = by + (F === BIG ? 3 : 4);
  DT.signText(P, F, namn, nx, ny, 0xffe9b0, { shadow: VIN_MORK, hi: 0xfffbe8, lo: 0xe8bc54 });
  K.texts.push([...DT.textGlow(F, namn, 1, 0xffd070, K.wx(nx), K.wy(ny), false), 0.6]);
  // mässingspelarna vid dörren, lyktorna och röda mattan ut på trottoaren
  for (const x of [dx0 - 5, dx1 + 3]) { P.rect(x, gT + 1, 2, baseY - gT - 1, GULD); P.vl(x + 1, gT + 1, baseY - gT - 1, GULD_MORK); P.px(x, gT + 1, GULD_LJUS); }
  P.rect(dx0 - 2, baseY, dx1 - dx0 + 4, 4, 0xa02038); P.hl(dx0 - 2, baseY, dx1 - dx0 + 4, 0xc83a50); P.vl(dx0 - 2, baseY, 4, GULD); P.vl(dx1 + 1, baseY, 4, GULD_MORK);
  DT.footShadow(K, L, dx0 - 4 - L); DT.footShadow(K, dx1 + 4, R - dx1 - 4);
  return DT.finish(K, { doorKit: { steel: 0xc89a44, trim: GULD_LJUS, wall0: 0xf8e4bc, wall1: 0xd8a870, floor: 0x6a2434 }, lobby: DT.lobbyOf(K, panes, { n: 2, doorman: dx1 + 11 }) });
}
// glödlamporna längs baldakinen: var tredje lyser starkt och ljuset vandrar
function lampor(ctx, b, st, a) {
  const y = baseOf(b) - 190 + 4 + BALD.y0, t = Math.floor((st.t || 0) * 3);
  for (let x = b.x - 1, i = 0; x < b.x + b.w + 2; x += 4, i++) {
    const pa = (i + t) % 3 === 0;
    ctx.fillStyle = pa ? `rgba(255,248,216,${a})` : `rgba(240,188,96,${a * 0.75})`;
    ctx.fillRect(x, y + 1, 2, 1); ctx.fillRect(x, y + BALD.h - 2, 2, 1);
    if (pa && a < 1) { ctx.fillStyle = `rgba(255,210,120,${a * 0.25})`; ctx.fillRect(x - 1, y, 4, 3); ctx.fillRect(x - 1, y + BALD.h - 3, 4, 3); }
  }
}
export const BUILDING_ART = {
  hotell: {
    paint: paintHotell,
    live(ctx, b, st) { DT.liveOffice(ctx, b, st); lampor(ctx, b, st, 1); },
    glow(ctx, b, st) {
      DT.glowOffice(ctx, b, st);
      const k = Math.max(0, Math.min(1, (st.env?.dark ?? (st.night ? 0.5 : 0)) / 0.5));
      if (k <= 0.02) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      lampor(ctx, b, st, 0.8 * k);
      // neonskyltens sken på putsen: en ram i två steg
      const X = b.x - 8, Y = baseOf(b) - 186, { x0, x1, y0, y1 } = NEON;
      for (const [m, a] of [[2, 0.12], [5, 0.06]]) { ctx.fillStyle = `rgba(255,120,60,${(a * k).toFixed(3)})`; ctx.fillRect(X + x0 - m, Y + y0 - m, x1 - x0 + m * 2, y1 - y0 + m * 2); }
      ctx.restore();
    },
  },
};
