// STARTBOSTÄDERNA INNE – husvagnen, Lilla rummet och Förortsettan (Carl 2026-12-22: «de glömda» – det nya spelare
// ser först). Omritade i samma hantverk som de finare hemmen (js/scenes/hem-inne.js) och staden: platta ytor med en
// tonramp på 3–5 toner, ljuset uppifrån vänster (ljus kant uppe/vänster, mörk nere/höger), fogar och konturer i en
// mörkare ton av grannfärgen (aldrig svart), inget brus och ingen dither. Startbostäderna ska fortfarande se enklare
// och slitnare ut än de finare hemmen – men slitaget är ritat: nötta gångstråk med en tydlig kant, fläckar i två
// platta toner, spruckna plattor, rost, tejp, flagnande färg.
//
// Allt målas en gång in i rummets bakgrund (room.js buildBg cachar bilden per dag/kväll/natt). Möblerna, dörrarnas
// och fönstrens lägen, klickytorna och gånghindren ändras inte – det här är bara bakgrunden.
import { mix, mul, hash } from '../core/floor-pix.js';
import { ramp } from './hem-inne.js';

const CREAM = 0xfff4e0, INK = 0x2a1c1e;
const KROM = [0x5e6470, 0x8a919c, 0xb8bec6, 0xdfe3e8, 0xf6f7f8];
const ROST = [0x5a2a12, 0x7a3a18, 0x9a5226, 0xb86a34];
// konturen: en mörk ton av grannfärgen, dragen mot det varma bläcket
export const kont = (c) => mix(mul(c, 0.55), INK, 0.35);

// ---------------------------------------------------------------- små pennor
const fyll = (P, x0, y0, x1, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } };
export function sken(P, cx, cy, rx, ry, c, a) {   // ljus i två platta steg (inga övergångar)
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) P.px(x, y, c, t < 0.55 ? a : a * 0.5);
  }
}
function spr(P, x, y, rows, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if (k !== '.') P.px(x + i, y + j, pal[k]); } }); }
// en fläck i två platta toner (mörkare kant), med en ojämn kant i 2×2-block; ok(x, y) = får måla där
export function flack(P, cx, cy, rx, ry, seed, c, a, ok = null) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (ok && !ok(x, y)) continue;
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.3;
    if (d < 1) P.px(x, y, c, d > 0.78 ? a * 1.6 : a);
  }
}
// rostrand som rinner ner från en skruv: två toner, bredast upptill
function rostrand(P, x, y, len, seed, D) {
  P.px(x, y, D(ROST[1])); P.px(x + 1, y, D(ROST[2]));
  for (let i = 1; i < len; i++) {
    const xx = x + (hash(i >> 2, seed, 73) > 0.7 ? 1 : 0);
    P.px(xx, y + i, D(i < len * 0.5 ? ROST[2] : ROST[3]), i < len * 0.7 ? 0.75 : 0.45);
    if (i < len * 0.35) P.px(xx + 1, y + i, D(ROST[3]), 0.5);
  }
}
// ljuset från fönstret och skuggan längs väggen på golvet (platta band, som de finare hemmen)
export function golvLjus(P, wins, night, WALL_Y, RIGHT, skip) {
  if (!night) for (const [wx0, wx1] of wins) for (let y = WALL_Y + 3; y < WALL_Y + 30; y++) {
    const s = Math.round((y - WALL_Y) * 0.5), a = y < WALL_Y + 16 ? 0.12 : 0.06;
    for (let x = wx0 + s; x < wx1 + s && x < RIGHT; x++) P.px(x, y, 0xfff6dc, a);
  }
  for (let x = 0; x < RIGHT; x++) {
    if (skip && x >= skip[0] && x < skip[1]) continue;
    P.darken(x, WALL_Y, 1, 1, 0.72); P.darken(x, WALL_Y + 1, 1, 1, 0.84); P.darken(x, WALL_Y + 2, 1, 1, 0.93);
  }
}

// ================================================================ HUSVAGNEN
// Golvet: linoleum i stora rutor (12 px) i två platta toner, ljus kant efter fogen och en glansvinkel. Slitaget:
// ett nött gångstråk mitt i (en ljusare ton med en ojämn kant), fläckar på några rutor, ett par brännmärken och
// en ruta vars hörn har släppt.
export function vagnGolv(def) {
  const A = def.floorA, B = def.floorB, TS = 12;
  const T = [mix(A, B, 0.2), mix(A, B, 0.78)];
  const L = T.map((c) => mix(c, CREAM, 0.16)), SK = T.map((c) => mul(c, 0.92)), GL = T.map((c) => mix(c, CREAM, 0.3));
  const N1 = T.map((c) => mix(c, 0xd4c8aa, 0.3)), N2 = T.map((c) => mix(c, 0xdcd0b4, 0.48));   // nött, mer nött
  const fog = mul(B, 0.74), fogN = mul(B, 0.82);
  return (x, fy) => {
    const tx = Math.floor(x / TS), ty = Math.floor(fy / TS), lx = x - tx * TS, ly = fy - ty * TS;
    const i = (tx + ty) & 1;
    // nötningen räknas per ruta (rutans mitt), så att gångstråket följer plattorna: två platta steg
    const w = 1 - Math.hypot((tx * TS + 6 - 72) / 66, (ty * TS + 6 - 50) / 42) + (hash(tx, ty, 65) - 0.5) * 0.2;
    const nott = w > 0.5 ? 2 : w > 0.22 ? 1 : 0;
    if (lx === 0 || ly === 0) return nott ? fogN : fog;
    const h = hash(tx, ty, 63);
    // rutan vars hörn har släppt: hörnet böjer upp (ljust), skuggan under
    if (h > 0.975 && lx + ly < 6) return lx + ly === 5 ? mul(T[i], 0.7) : mix(T[i], CREAM, 0.34);
    let c = nott === 1 ? N1[i] : T[i];
    if (nott === 2) { // mest nött: mönstret är bortslitet i mitten av rutan
      const ox = hash(tx, ty, 66) * 3 - 1.5, dx = lx - 6.5 - ox, dy = ly - 6.5;
      c = dx * dx * 0.8 + dy * dy < 15 ? N2[i] : N1[i];
    }
    if (ly === 1 || lx === 1) c = nott ? mix(c, CREAM, 0.1) : L[i];
    else if (ly === TS - 1 || lx === TS - 1) c = SK[i];
    else if (!nott && i === 0 && lx - ly === 2 && lx >= 3 && lx <= 4 && hash(tx, ty, 67) > 0.4) c = GL[i];
    // gamla fläckar: en mörkare blaffa i två toner på några rutor
    if (h > 0.9 && h <= 0.975) {
      const d = Math.hypot(lx - 6.5, ly - 6) / 4.2 + (hash(x >> 1, fy >> 1, 64) - 0.5) * 0.4;
      if (d < 1) c = mul(c, d < 0.6 ? 0.84 : 0.91);
    }
    // brännmärken från cigaretter
    if (h < 0.035 && ly === 6 && (lx === 6 || lx === 7)) c = lx === 6 ? 0x3e2c22 : 0x5a4434;
    else if (h < 0.035 && ((ly === 5 || ly === 7) && (lx === 6 || lx === 7) || ly === 6 && (lx === 5 || lx === 8))) c = mul(c, 0.82);
    return c;
  };
}

// Väggen: vinyltapet med små bruna blommor på paneler (26 px) med skarvar och skruvar, nikotingul upptill i platta
// band, en takvinkel som rundar av mot taket, en aluminiumlist och träimiterad plast nertill med fotlist och
// sparkmärken. E = husvagnens gamla gavel (rostfläcken och tejpen); details = false i toaskrubben.
export function vagnVagg(P, RIGHT, wall, wallDk, E, details, WALL_Y, night) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), PANEL = 26, LOW = WALL_Y - 24;
  const NIK = 0xb0985a;
  const band = [mix(W[3], NIK, 0.2), mix(W[3], NIK, 0.11), mix(W[3], NIK, 0.04)];
  const blad = band.map((c) => mix(c, 0x8a6a3a, 0.28)), hjarta = band.map((c) => mix(c, 0xc0602e, 0.34));
  const TR = ramp(wallDk);                       // träimitationen
  const AL = KROM.map(D);
  fyll(P, 4, 5, RIGHT, WALL_Y, (x, y) => {
    if (y === 5) return kont(wall);
    if (y < 10) return [W[1], W[2], W[4], W[3]][y - 6];                       // taket rundar av mot väggen
    if (y === 10) return mix(W[4], CREAM, 0.4);                                // taklisten i plast
    if (y === 11) return W[1];
    if (y < LOW) {
      const b = y < 22 ? 0 : y < 36 ? 1 : 2, sx = x % PANEL, pi = Math.floor(x / PANEL);
      let c = band[b];
      if (hash(pi, 0, 70) < 0.3) c = mul(c, 0.97);                             // panelerna är lite olika gulnade
      if (sx === 0) return mul(c, 0.8);
      if (sx === 1) return mix(c, CREAM, 0.35);
      // tapetens mönster: en liten blomma (fyra blad och ett rött hjärta) i förband, 10 × 9
      const r = Math.floor((y - 12) / 9), u = (x + (r & 1 ? 5 : 0)) % 10, v = (y - 12) % 9;
      if (u === 5 && v === 4) return hjarta[b];
      if ((u === 4 || u === 6) && v === 4 || u === 5 && (v === 3 || v === 5)) return blad[b];
      return c;
    }
    if (y < LOW + 3) return [AL[4], AL[2], AL[0]][y - LOW];                  // aluminiumlisten
    if (y >= WALL_Y - 3) return [mul(wallDk, 0.72), mul(wallDk, 0.58), mul(wallDk, 0.46)][y - (WALL_Y - 3)];   // fotlisten
    // träimiterad plast i bräder om 13 px: en ton per bräda, ådring i vågor, ljus kant efter fogen
    const pi = Math.floor(x / 13), lx = x % 13, base = hash(pi, 0, 72) < 0.35 ? 2 : 3;
    if (lx === 0) return TR[0];
    if (lx === 1) return TR[4];
    const v = (y + Math.round(Math.sin(x * 0.31 + pi * 1.7) * 1.4) + pi * 3) % 6;
    if (v === 0) return TR[base - 1];
    if (y >= WALL_Y - 9 && hash(x >> 2, y, 74) > 0.9) return TR[4];            // sparkmärken nertill
    return TR[base];
  });
  // fotlistens överkant och skuggan under aluminiumlisten
  P.hl(4, WALL_Y - 4, RIGHT - 4, mix(TR[4], CREAM, 0.2));
  P.hl(4, LOW + 3, RIGHT - 4, TR[1]);
  // skruvarna i skarvarna och längs taklisten
  for (let x = PANEL; x < RIGHT - 3; x += PANEL) for (let y = 15; y < LOW - 2; y += 10) { P.px(x + 3, y, W[1]); P.px(x + 3, y - 1, mix(W[4], CREAM, 0.5)); }
  for (let x = 9; x < RIGHT - 4; x += 12) { P.px(x, 10, W[1]); P.px(x + 1, 10, W[2]); }
  // rost som runnit från några skruvar
  rostrand(P, PANEL * 3 + 3, 15, 15, 1, D); rostrand(P, PANEL * 5 + 3, 25, 20, 2, D);
  // fuktfläck uppe vid taket på en panel
  flack(P, PANEL * 2 + 14, 14, 9, 5, 75, D(0x8a6a2a), 0.14, (x, y) => y > 11 && y < LOW);
  if (!details) return;
  // rostfläck vid fotlisten och silvertejp över en spricka i panelen
  flack(P, E - 26, WALL_Y - 7, 8, 6, 76, D(ROST[2]), 0.42, (x, y) => y > LOW + 2 && y < WALL_Y - 3);
  const tx = E - 30, ty = 24;
  for (let i = 0; i <= 15; i++) { const x = tx - 4 + Math.round(i * 7 / 15), y = ty - 6 + i; P.px(x, y, W[0]); P.px(x + 1, y, W[4]); }
  const TP = [D(0x8a8e94), D(0xb8bcc2), D(0xd0d4d8), D(0xeef0f2)];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) P.px(tx - 5 + i, ty + j, j === 0 ? TP[3] : j === 4 ? TP[0] : (i * 3 + j) % 7 === 0 ? TP[2] : TP[1]);
  for (let j = 0; j < 11; j++) for (let i = 0; i < 5; i++) P.px(tx - 2 + i, ty - 3 + j, i === 0 ? TP[3] : i === 4 ? TP[0] : j === 10 ? TP[0] : TP[2]);
  P.px(tx + 6, ty + 4, TP[3]); P.px(tx - 2, ty + 7, TP[3]);                    // hörn som släppt
  P.darken(tx + 7, ty + 1, 1, 4, 0.82); P.darken(tx + 3, ty + 8, 1, 3, 0.82);
}

// Husvagnens fönster ovanpå utsikten: gummilist med rundade hörn, en aluminiumram (ljus uppe/vänster), brunt
// akrylglas, skjutrutans list och en reflex.
export function vagnRuta(P, wx0, wx1, wy0, wy1, wall, night) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const ww = wx1 - wx0, wh = wy1 - wy0, AL = KROM.map(D), G = D(0x2e2c30);
  // gummilisten (2 px) med rundade hörn och konturen mot väggen
  P.rect(wx0 - 3, wy0 - 3, ww + 6, 2, G); P.rect(wx0 - 3, wy1 + 1, ww + 6, 2, G); P.rect(wx0 - 3, wy0 - 1, 2, wh + 2, G); P.rect(wx1 + 1, wy0 - 1, 2, wh + 2, G);
  for (const [cx, cy] of [[wx0 - 3, wy0 - 3], [wx1 + 2, wy0 - 3], [wx0 - 3, wy1 + 2], [wx1 + 2, wy1 + 2]]) P.px(cx, cy, wall);
  P.hl(wx0 - 2, wy0 - 3, ww + 4, D(0x4a484e));
  // aluminiumramen innanför
  P.hl(wx0 - 1, wy0 - 1, ww + 2, AL[4]); P.vl(wx0 - 1, wy0, wh, AL[3]); P.hl(wx0 - 1, wy1, ww + 2, AL[1]); P.vl(wx1, wy0, wh, AL[1]);
  for (const [cx, cy] of [[wx0, wy0], [wx1 - 1, wy0], [wx0, wy1 - 1], [wx1 - 1, wy1 - 1]]) P.px(cx, cy, AL[2]);
  // akrylglaset tonar bort utsikten lite (platt), skjutrutans list och reflexen
  for (let y = wy0; y < wy1; y++) for (let x = wx0; x < wx1; x++) if (!((x === wx0 || x === wx1 - 1) && (y === wy0 || y === wy1 - 1))) P.px(x, y, 0x6a4a28, 0.16);
  const ry = wy0 + Math.round(wh * 0.55);
  P.hl(wx0, ry - 1, ww, AL[3]); P.hl(wx0, ry, ww, AL[1]); P.hl(wx0, ry + 1, ww, AL[0], 0.6);
  for (let y = wy0 + 2; y < ry - 2; y++) { const x = wx0 + 4 + (ry - y) - 2; if (x < wx1 - 2) { P.px(x, y, 0xffffff, night ? 0.08 : 0.22); P.px(x + 1, y, 0xffffff, night ? 0.05 : 0.12); } }
  // haspen
  P.rect(wx0 + (ww >> 1) - 2, ry - 3, 4, 2, AL[2]); P.hl(wx0 + (ww >> 1) - 2, ry - 3, 4, AL[4]);
}

// Kokvrån under fönstret (skåp i teakfolie, laminatskiva, två kokplattor, en bucklig kastrull, en liten diskho med en
// droppande kran och en kaffemugg), rutiga gardiner på ett snöre, lysröret i taket, elpanelen och jackan på kroken
// vid dörren och en almanacka från 1987.
export function vagnDetaljer(P, o) {
  const { wins, wy0, wy1, lit, hasExit, wall, E, night, WALL_Y } = o;
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall);
  const [wx0, wx1] = wins[0] || [84, 118];
  rostrand(P, wx0 - 4, wy1 + 3, 11, 5, D); rostrand(P, wx1 + 3, wy1 + 3, 16, 6, D);
  // ---- kokvrån
  const k0 = wx0 - 2, k1 = wx1 + 2, top = WALL_Y - 21;
  const TK = ramp(D(0x8a5a32)), LM = ramp(D(0xd2c8b2));
  const mid = (k0 + k1) >> 1;
  for (let y = top + 3; y < WALL_Y - 2; y++) for (let x = k0; x < k1; x++) {
    const left = x < mid, lx = left ? x - k0 : x - mid, w = left ? mid - k0 : k1 - mid;
    let c = TK[3];
    if (lx === 0) c = TK[4]; else if (lx === w - 1) c = TK[1];
    else if (y === top + 3) c = TK[1];
    else if ((x * 3 + y * 7) % 11 === 0 && lx > 1 && lx < w - 2) c = TK[2];   // folieådring
    P.px(x, y, c);
  }
  P.vl(mid + 1, top + 4, WALL_Y - top - 7, D(0x1e140c));                       // luckan står på glänt
  P.hl(k0, WALL_Y - 3, k1 - k0, D(0x2a1c14)); P.hl(k0, WALL_Y - 2, k1 - k0, D(0x3a281c));   // sockeln
  for (const hx of [mid - 4, mid + 3]) { P.vl(hx, top + 8, 4, KROM.map(D)[3]); P.vl(hx + 1, top + 8, 4, KROM.map(D)[1]); }
  P.hl(k0 - 1, top, k1 - k0 + 2, LM[4]); P.hl(k0 - 1, top + 1, k1 - k0 + 2, LM[3]); P.hl(k0 - 1, top + 2, k1 - k0 + 2, LM[1]);
  P.px(k0 - 1, top + 2, kont(LM[1])); P.px(k1, top + 2, kont(LM[1]));
  // kokplattorna och kastrullen
  const HB = [D(0x1a181c), D(0x2e2c32), D(0x4a4850), D(0x6a6870)];
  P.rect(k0 + 2, top - 2, 16, 2, HB[1]); P.hl(k0 + 2, top - 2, 16, HB[2]);
  for (const bx of [k0 + 5, k0 + 13]) { P.hl(bx - 2, top - 2, 5, HB[3]); P.hl(bx - 1, top - 1, 3, lit ? D(0xb0402a) : HB[0]); }
  const AL = KROM.map(D), px0 = k0 + 10;
  P.rect(px0, top - 8, 8, 6, AL[2]); P.vl(px0, top - 8, 6, AL[3]); P.vl(px0 + 7, top - 8, 6, AL[1]); P.hl(px0, top - 3, 8, AL[1]);
  P.px(px0 + 3, top - 6, AL[1]); P.px(px0 + 4, top - 5, AL[1]);               // bucklan
  P.hl(px0 - 1, top - 9, 10, AL[3]); P.hl(px0, top - 10, 8, AL[4]); P.px(px0 + 3, top - 11, D(0x2a2a2e)); P.px(px0 + 4, top - 11, D(0x2a2a2e));
  P.hl(px0 + 8, top - 7, 4, D(0x2a2a2e)); P.px(px0 + 11, top - 6, D(0x2a2a2e));
  // diskhon med kranen och kaffemuggen
  const sx = k1 - 12;
  P.hl(sx, top, 9, AL[1]); P.hl(sx + 1, top + 1, 7, AL[0]);
  P.vl(sx + 5, top - 6, 6, AL[3]); P.vl(sx + 6, top - 6, 6, AL[1]); P.hl(sx + 2, top - 6, 4, AL[3]); P.px(sx + 2, top - 5, AL[2]);
  if (!night) P.px(sx + 2, top - 3, D(0x9ac8e8));
  const MU = ramp(D(0xe8e0c8));
  P.rect(sx - 5, top - 4, 4, 4, MU[3]); P.vl(sx - 5, top - 4, 4, MU[4]); P.vl(sx - 2, top - 4, 4, MU[1]); P.px(sx - 1, top - 3, MU[1]); P.px(sx - 1, top - 2, MU[1]);
  P.hl(sx - 4, top - 2, 2, D(0xc9423a));
  // ---- rutiga gardiner på ett snöre, med veck och en knut en bit ner
  const sy = wy0 - 6;
  P.hl(wx0 - 9, sy, wx1 - wx0 + 18, D(0x5a5e62)); P.px(wx0 - 10, sy, AL[3]); P.px(wx1 + 9, sy, AL[3]);
  const R = ramp(D(0xc9423a)), V = [D(0xf2e8d4), D(0xd8ccb4)];
  for (const [gx0, gx1, flip] of [[wx0 - 9, wx0 + 2, 0], [wx1 - 2, wx1 + 9, 1]]) {
    const gw = gx1 - gx0;
    for (let y = sy + 1; y < wy0 + 18; y++) {
      const knyt = y > wy0 + 9, inset = knyt ? Math.min(4, Math.round((y - wy0 - 9) * 0.7)) : 0;
      for (let x = gx0; x < gx1; x++) {
        const lx = flip ? gx1 - 1 - x : x - gx0;
        if (lx >= gw - inset) continue;
        const chk = (((x - gx0) >> 1) + ((y - sy) >> 1)) & 1, veck = (x - gx0) % 4 === 3;
        let c = chk ? (veck ? R[1] : R[3]) : (veck ? V[1] : V[0]);
        if (y === sy + 1) c = chk ? R[1] : V[1];
        P.px(x, y, c);
      }
      const ex = flip ? gx1 - (gw - inset) - 1 : gx0 + (gw - inset);
      P.px(ex, y, kont(R[2]));
    }
    P.hl(flip ? gx0 + 4 : gx0, wy0 + 18, gw - 4, kont(R[2]));
    P.hl(flip ? gx0 + 4 : gx0, wy0 + 9, gw - (flip ? 4 : 4), R[0]);              // snöret som knyter upp
  }
  // ---- lysröret i taket
  const lx = Math.round(E / 2) - 10;
  if (lit) { sken(P, lx + 11, 12, 30, 12, 0xf0f8ff, 0.18); sken(P, lx + 11, WALL_Y + 14, 36, 9, 0xf0f8ff, 0.07); }
  P.rect(lx, 6, 22, 4, D(0xd8d4c8)); P.hl(lx, 6, 22, D(0xeeeae0)); P.hl(lx, 9, 22, D(0x9a968a));
  P.hl(lx + 1, 8, 20, lit ? 0xfffbe8 : D(0xf4f0e4)); P.px(lx + 3, 8, D(0x3a3228)); P.px(lx + 15, 8, D(0x3a3228));   // två döda flugor
  P.px(lx - 1, 7, kont(0xd8d4c8)); P.px(lx + 22, 7, kont(0xd8d4c8));
  // ---- elpanelen (12 V) och jackan på kroken vid dörren
  if (hasExit) {
    const ex = 67, ey = 40;
    P.rect(ex, ey, 9, 12, D(0xe8e2d0)); P.hl(ex, ey, 9, D(0xf8f4e8)); P.vl(ex, ey, 12, D(0xf8f4e8)); P.hl(ex, ey + 11, 9, D(0xa8a08a)); P.vl(ex + 8, ey, 12, D(0xa8a08a));
    P.rect(ex + 2, ey + 2, 5, 3, D(0x2a3a2e)); P.px(ex + 3, ey + 3, lit || !night ? 0x6fe08a : 0x3a6a44); P.px(ex + 5, ey + 3, D(0x6fe08a));   // batterimätaren
    P.px(ex + 2, ey + 7, D(0xc9323a)); P.px(ex + 4, ey + 7, D(0x3a3a40)); P.px(ex + 6, ey + 7, D(0x3a3a40));
    P.darken(ex + 9, ey + 1, 1, 12, 0.82); P.darken(ex + 1, ey + 12, 9, 1, 0.82);
    const jx = 12, jy = 34, J = ramp(D(0x3a5a3e));
    P.rect(jx + 4, jy - 3, 2, 3, AL[2]); P.px(jx + 4, jy - 3, AL[4]);
    for (let y = 0; y < 23; y++) {
      const w = y < 4 ? 3 + y : y < 18 ? 9 + (y > 10 ? 1 : 0) : 10, l = 5 - (w >> 1);
      for (let x = l; x < l + w; x++) {
        let c = J[3];
        if (x === l) c = J[4]; else if (x === l + w - 1) c = J[1];
        else if (x === 5 && y > 5) c = AL[3];                                   // blixtlåset
        else if (y > 12 && y < 15 && (x === l + 1 || x === l + w - 2)) c = J[1]; // fickorna
        else if (y === 22) c = J[2];                                             // muddarna
        else if (y < 5 && (x === 4 || x === 6)) c = J[2];                        // kragen
        P.px(jx + x, jy + y, c);
      }
      P.px(jx + l - 1, jy + y, kont(J[2])); P.px(jx + l + w, jy + y, kont(J[2]));
      P.darken(jx + l + w + 1, jy + y + 1, 1, 1, 0.82);
    }
  }
  // ---- almanackan från 1987 (ovanför klädskåpet)
  const ax = E - 24, ay = 16, PA = [D(0xc8c0a8), D(0xe4dcc8), D(0xf4efe0), D(0xfffaf0)];
  P.rect(ax, ay, 11, 15, PA[2]); P.hl(ax, ay + 14, 11, PA[0]); P.vl(ax + 10, ay + 4, 11, PA[1]);
  P.rect(ax, ay, 11, 4, D(0xc9323a)); P.hl(ax, ay, 11, D(0xe0584a)); P.hl(ax, ay + 3, 11, D(0x8a1a20));
  P.px(ax + 4, ay + 1, PA[3]); P.px(ax + 5, ay + 1, PA[3]); P.px(ax + 6, ay + 1, PA[3]);   // «1987»
  P.px(ax + 5, ay - 1, D(0x3a3a40)); P.px(ax + 5, ay - 2, D(0x5a5a60));
  for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) P.px(ax + 2 + q * 2, ay + 6 + r * 2, r === 2 && q === 1 ? D(0xc9323a) : D(0x8a8478));
  P.px(ax + 9, ay + 13, PA[1]); P.px(ax + 10, ay + 14, W[2]);                  // hörnet har vikt sig
  P.darken(ax + 11, ay + 1, 1, 15, 0.8); P.darken(ax + 1, ay + 15, 11, 1, 0.8);
}

// ================================================================ DÖRRARNA
// Startbostädernas och badrummens dörrar (samma plats och mått som förut: x0..x1, y 28..WALL_Y, handtaget vid
// x1 − 6, y 54). typ: 'vagn' (husvagnens plastdörr med ett litet fönster), 'rum' (gammal brun fyllningsdörr med
// flagnande färg), 'etta-ut' (70-talets säkerhetsdörr i teak med titthål och brevinkast), 'etta' (slät dörr i
// teakfolie), 'bad' (vitmålad fyllningsdörr), 'bad-modern' (slät dörr i rökt ek).
export function startDorr(P, typ, x0, x1, WALL_Y, night, wall) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const y0 = 28, w = x1 - x0, h = WALL_Y - y0;
  const BAS = { vagn: 0xd8d2c0, rum: 0x7a5236, 'etta-ut': 0x8a5a34, etta: 0x9a6a40, bad: 0xeae6da, 'bad-modern': 0x5e4a3a }[typ] || 0x7a5a3c;
  const T = ramp(D(BAS));
  // karmen: en målad list runt öppningen (ljus vänster/överkant, mörk höger), kontur i väggens mörka ton
  const KB = typ === 'vagn' ? 0x4a484e : typ === 'rum' ? 0xb8ac94 : typ === 'bad-modern' ? 0x2e2a28 : typ.startsWith('etta') ? 0xd8d0bc : 0xeeeae0;
  const K = ramp(D(KB));
  P.rect(x0 - 3, y0 - 3, w + 6, h + 3, K[3]);
  P.hl(x0 - 3, y0 - 3, w + 6, K[4]); P.vl(x0 - 3, y0 - 3, h + 3, K[4]); P.vl(x0 + w + 2, y0 - 2, h + 2, K[1]); P.hl(x0 - 1, y0 - 1, w + 2, K[1]);
  P.box(x0 - 4, y0 - 4, w + 8, h + 5, kont(wall));
  if (typ === 'rum') { // färgen har flagnat på karmen
    for (const [fx, fy] of [[x0 - 3, y0 + 14], [x0 - 2, y0 + 15], [x0 + w + 1, y0 + 30], [x0 + w + 1, y0 + 31], [x0 + 6, y0 - 3]]) P.px(fx, fy, D(0x8a7458));
  }
  fyll(P, x0, y0, x1, WALL_Y, (x, y) => {
    const lx = x - x0, ly = y - y0;
    let c = T[3];
    if (lx === 0) c = T[4]; else if (lx === w - 1) c = T[1];
    else if (typ === 'vagn') {
      if (ly >= 5 && ly < 18 && lx >= 6 && lx < w - 6) { // fönstret
        const gx = lx - 6, gy = ly - 5, gw = w - 12;
        if (gy === 0 || gx === 0) return T[1];
        if (gy === 12 || gx === gw - 1) return T[4];
        return (gx + gy) % 9 < 2 ? D(0xb8d0dc) : D(0x6a8898);
      }
      if (ly >= 24 && ly < h - 6 && lx >= 4 && lx < w - 4) { // den pressade fyllningen
        if (ly === 24 || lx === 4) c = T[1]; else if (ly === h - 7 || lx === w - 5) c = T[4]; else c = T[2];
      }
      if (ly >= h - 4) c = T[2];                                                  // sparkplåten
    } else if (typ === 'rum' || typ === 'bad') {   // två speglar per dörr, ritade som de finare hemmens
      const inTop = ly >= 4 && ly < 24, inBot = ly >= 28 && ly < h - 4, inX = lx >= 4 && lx < w - 4;
      if (inX && (inTop || inBot)) {
        const py0 = inTop ? 4 : 28, py1 = inTop ? 24 : h - 4;
        if (ly === py0 || lx === 4) c = T[1]; else if (ly === py1 - 1 || lx === w - 5) c = T[4]; else c = T[2];
      }
    } else if (typ === 'etta-ut' || typ === 'etta' || typ === 'bad-modern') {   // slät dörr: fanerets ådring i långa streck
      if (lx > 1 && lx < w - 2 && (lx * 7 + (ly >> 3) * 3) % 9 === 0) c = T[2];
    }
    return c;
  });
  // flagnande färg och sparkmärken (Lilla rummet), handtaget
  if (typ === 'rum') {
    for (const [fx, fy, fw, fh] of [[x0 + 3, y0 + 40, 4, 2], [x0 + w - 9, y0 + 9, 3, 3], [x0 + 12, y0 + 51, 6, 2], [x0 + 2, y0 + 25, 2, 4]]) {
      P.rect(fx, fy, fw, fh, D(0xb8a07c)); P.hl(fx, fy + fh, fw, T[0]);
    }
    for (let i = 0; i < 9; i++) P.px(x0 + 4 + i * 3, WALL_Y - 3 - (i & 1), T[1]);
  }
  const M = typ === 'vagn' || typ === 'bad-modern' || typ.startsWith('etta') ? KROM.map(D) : [D(0x7a5a1c), D(0xa87e2a), D(0xd8a830), D(0xf4d060), D(0xfff0a0)];
  const hx = x1 - 7;
  P.rect(hx - 1, 52, 3, 6, M[1]); P.px(hx - 1, 52, M[3]);                       // skylten
  P.hl(hx - 4, 54, 5, M[3]); P.hl(hx - 4, 55, 5, M[1]);                         // trycket
  P.px(hx, 57, kont(M[1]));
  if (typ === 'etta-ut') {
    P.px(x0 + (w >> 1), 38, D(0x2a2a2e)); P.px(x0 + (w >> 1) - 1, 38, KROM.map(D)[3]); P.px(x0 + (w >> 1) + 1, 38, KROM.map(D)[1]);   // titthålet
    const bx = x0 + (w >> 1) - 7;
    P.rect(bx, 64, 14, 4, KROM.map(D)[2]); P.hl(bx, 64, 14, KROM.map(D)[4]); P.hl(bx + 1, 66, 12, D(0x1e1c20)); P.hl(bx, 67, 14, KROM.map(D)[0]);   // brevinkastet
    P.rect(x0 + 5, 44, 12, 4, D(0xe8e0c8)); P.box(x0 + 5, 44, 12, 4, D(0xa8a088)); P.hl(x0 + 7, 45, 8, D(0x5a5448));   // namnskylten
  }
  if (typ === 'bad') { P.rect(x0 + 5, 36, 3, 3, D(0x5a8ac8)); P.px(x0 + 5, 36, D(0x8ab8e8)); }   // en liten blå skylt
}
// dörrmattan framför ytterdörren: kokosmatta med ränder (Ettan: gummimatta), kontur och skugga
export function dorrmatta(P, cx, WALL_Y, typ, night) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const x0 = cx - 13, y0 = WALL_Y + 1, w = 26, h = 8;
  const M = typ === 'etta' ? ramp(D(0x4a4a50)) : typ === 'rum' ? ramp(D(0x8a6a44)) : ramp(D(0xa8824e));
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const lx = x - x0, ly = y - y0;
    let c = typ === 'etta' ? ((lx + ly) % 3 === 0 ? M[1] : M[2]) : (ly & 1 ? M[2] : M[3]);
    if (ly === 0) c = M[4]; else if (ly === h - 1 || lx === w - 1) c = M[1]; else if (lx === 0) c = M[3];
    if (typ === 'rum' && lx > w - 7 && ly > 3) c = M[1];                          // ett hörn är nött
    P.px(x, y, c);
  }
  P.box(x0 - 1, y0 - 1, w + 2, h + 2, kont(M[1]));
  P.darken(x0, y0 + h + 1, w + 1, 1, 0.84);
}

// ================================================================ LILLA RUMMET
// Golvet: gamla bräder (7 px höga) målade i en ljus ton. I gångstråken från dörrarna har färgen nötts bort längs
// ådringen så att det bara träet syns, fogarna är mörka, spikhuvudena sitter parvis vid skarvarna, en bräda har
// spruckit och en är utbytt mot en omålad.
export function rumGolv(def, RIGHT, bathX) {
  const H = 7, L = 46;
  const M = ramp(mix(def.floorA, 0x8a7a5c, 0.16)), TR = ramp(mix(def.floorA, 0xb88a52, 0.4)), NY = ramp(0xc8a878);
  // gångstråken: från ytterdörren ner i rummet och bort mot badrumsdörren (avstånd till två sträckor)
  const seg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - ax - dx * t, (py - ay - dy * t) * 1.3);
  };
  const bx2 = bathX ?? RIGHT - 30;
  return (x, fy) => {
    const r = Math.floor(fy / H), ly = fy - r * H;
    const off = Math.floor(hash(r, 3, 81) * L);
    const bi = Math.floor((x + off) / L), lx = x + off - bi * L;
    const hv = hash(bi, r, 82);
    if (ly === H - 1) return M[0];                                            // fogen mellan bräderna
    if (lx === 0) return M[1];                                                // skarven
    const utbytt = hv > 0.965;
    const T = utbytt ? NY : M;
    let base = hv < 0.12 ? 1 : hv < 0.34 ? 2 : 3;                            // några bräder är smutsigare
    // färgen nött bort längs ådringen (i bitar om 4 px längs brädan, aldrig enstaka pixlar)
    const d = Math.min(seg(x, fy, 45, 2, 56, 40), seg(x, fy, 56, 16, bx2, 6));
    const kant = 9 + (hash(x >> 2, r, 83) - 0.5) * 8;
    const bart = !utbytt && d < kant;
    const C = bart ? TR : T;
    if (ly === 0) return C[4];                                                // ljus överkant (ljuset uppifrån)
    if (ly === H - 2) return C[2];
    if (lx === 2 && (ly === 1 || ly === 4)) return C[1];                     // spikhuvudena vid skarven
    if (hv > 0.94 && hv <= 0.965 && ly === 2 + ((lx >> 3) & 1) && lx > 10 && lx < 34) return C[0];   // sprickan
    if (ly === 3 && hash(bi * 13 + (lx >> 3), r, 84) > 0.74) return C[Math.max(0, base - 1)];   // ådring
    if (ly === 2 && hash(bi * 7 + (lx >> 2), r, 92) > 0.965) return C[0];       // klackmärken
    return C[base];
  };
}

// Väggen: gammal tapet (ränder och små blad) i väggens ramp, sotigare upptill och smutsigare nertill i platta
// band, våder om 27 px där en skarv har släppt, en taklist i gips, bröstpanel med flagnande färg och fotlist.
export function rumVagg(P, RIGHT, wall, wallDk, WALL_Y, night) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), PAN = WALL_Y - 19;
  const band = (y) => (y < 16 ? 0.9 : y < 46 ? 1 : 0.94);
  const BL = D(0x6a7448), RA = mix(W[3], W[1], 0.5);
  const PL = ramp(D(0xd8d0bc));                       // gipset (taklisten)
  const PN = ramp(wallDk), FA = ramp(mix(wallDk, 0x9a8a6a, 0.5));   // bröstpanelen och träet under färgen
  fyll(P, 4, 5, RIGHT, WALL_Y, (x, y) => {
    if (y === 5) return kont(PL[2]);
    if (y < 10) return [PL[1], PL[4], PL[3], PL[1]][y - 6];                  // taklisten i gips
    if (y === 10) return W[1];
    if (y < PAN - 3) {
      const k = x % 16, f = band(y);
      let c = W[3];
      if (k === 0 || k === 2) c = RA;                                         // två smala ränder
      else if (k >= 7 && k <= 9) {                                            // bladrankan mellan ränderna
        const v = (y + (Math.floor(x / 16) & 1 ? 4 : 0)) % 8;
        if ((v === 2 && k === 8) || (v === 3 && (k === 7 || k === 9)) || (v === 4 && k === 8)) c = mix(W[3], BL, 0.45);
        else if (v === 5 && k === 8) c = mix(W[3], BL, 0.25);
      }
      if (x % 27 === 0) c = W[1]; else if (x % 27 === 1) c = mix(W[3], CREAM, 0.2);   // våderna
      return f === 1 ? c : mul(c, f);
    }
    if (y < PAN) return [W[2], PN[4], PN[2]][y - (PAN - 3)];                  // bröstlisten
    if (y >= WALL_Y - 5) return [PN[4], PN[3], PN[2], PN[1], PN[0]][y - (WALL_Y - 5)];   // fotlisten
    // bröstpanelen: fyllningar om 24 px, ljus kant uppe/vänster inne i fyllningen och mörk nere/höger
    const bx = (x - 4) % 24, by = y - PAN;
    let c = PN[3];
    if (bx < 3 || by < 2 || by >= 12) c = by === 0 ? PN[4] : PN[3];
    else if (bx === 3 || by === 2) c = PN[1];
    else if (bx === 23 || by === 11) c = PN[4];
    else c = PN[2];
    // färgen har flagnat i fläckar: träet syns (en bit per panel)
    const pi = Math.floor((x - 4) / 24), fx = 5 + Math.floor(hash(pi, 1, 85) * 12), fyy = 3 + Math.floor(hash(pi, 2, 85) * 6);
    if (hash(pi, 3, 85) > 0.35 && x - 4 - pi * 24 >= fx && x - 4 - pi * 24 < fx + 4 + (by & 1) && by >= fyy && by < fyy + 3) c = by === fyy ? FA[4] : FA[3];
    return c;
  });
  // skarven som har släppt: en mörk glipa och den ljusa tapetkanten
  const sx = 27 * 4;
  for (let y = 20; y < 44; y++) { P.px(sx, y, W[0]); P.px(sx + 1, y, y < 32 ? mix(W[3], CREAM, 0.45) : W[1]); }
}

// Det som gör rummet slitet: sprickor, fuktfläckar i två toner, en tapetflik som hänger ner (gipset syns bakom), en
// riven bit där den gamla gröna tapeten under syns, spindelväv i hörnen, glödlampan, ett eluttag med en sladd,
// strömbrytaren, musfläcken vid fotlisten och repor och en fläck på golvet.
export function rumDetaljer(P, o) {
  const { RIGHT, wall, wallDk, lit, hasExit, windows, subDoors, night, WALL_Y, FH, DOOR } = o;
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall);
  const crackDk = W[0], crackLt = mix(W[3], CREAM, 0.25);
  const crack = (x, y, len, seed, drift = 0) => {
    for (let i = 0; i < len; i++) {
      const h = hash(i, seed, 31);
      x += h < 0.3 ? -1 : h > 0.72 ? 1 : 0;
      x += drift && i % 3 === 0 ? drift : 0;
      y += hash(i, seed, 32) > 0.25 ? 1 : 0;
      if (y >= WALL_Y - 22 || x < 5 || x > RIGHT - 5) break;
      P.px(x, y, crackDk); P.px(x + 1, y, crackLt);
      if (h > 0.9 && i > 3) { P.px(x - 1, y + 1, crackDk); P.px(x - 2, y + 2, crackDk); }
    }
  };
  crack(RIGHT - 60, 11, 30, 1); crack(RIGHT - 58, 22, 10, 5, 1);
  crack(12, 11, 22, 2);
  if (hasExit) crack(DOOR.x1 + 6, 11, 16, 4);
  // fuktfläckar
  const tak = (x, y) => y > 10 && y < WALL_Y - 22 && x > 4 && x < RIGHT - 4;
  flack(P, RIGHT - 30, 16, 14, 7, 41, D(0x5a4a28), 0.2, tak); flack(P, RIGHT - 24, 40, 8, 11, 42, D(0x5a4a28), 0.16, tak);
  flack(P, 70, 60, 8, 4, 43, D(0x5a4a28), 0.16, tak);
  // den gamla tapeten under: en riven bit (grön med gräddvita prickar), den rivna kanten är ljus
  const gx = 128, gy = 50, G = ramp(D(0x5e7a5a));
  for (let y = gy; y < gy + 12; y++) for (let x = gx; x < gx + 16; x++) {
    const r = Math.abs(x - gx - 8) / 8 + Math.abs(y - gy - 6) / 6 + (hash(x >> 1, y >> 1, 86) - 0.5) * 0.5;
    if (r > 1.1) continue;
    P.px(x, y, r > 0.9 ? mix(CREAM, W[3], 0.3) : (x + y * 2) % 6 === 0 ? G[4] : G[3]);
  }
  // tapetflik i övre högra hörnet som hänger ner: gipset syns bakom, fliken har en ljus baksida
  const fx0 = RIGHT - 22, fy0 = 11, GI = ramp(D(0xc8c0ac));
  for (let i = 0; i < 11; i++) for (let x = fx0 + i; x < RIGHT - 5; x++) P.px(x, fy0 + i, x === fx0 + i ? GI[1] : GI[3]);
  for (let i = 0; i < 10; i++) {
    const y = fy0 + 11 + i, x0 = fx0 + i, x1 = fx0 + 11 + Math.max(0, 5 - i);
    for (let x = x0; x <= x1 && x < RIGHT - 5; x++) P.px(x, y, x === x0 || i === 9 ? D(0x8a7a58) : x === x1 ? D(0xc8bc9c) : D(0xe6dcc0));
    P.darken(Math.min(x1 + 1, RIGHT - 6), y + 1, 1, 1, 0.8);
  }
  // spindelväv i övre hörnen
  webb(P, 5, 11, 1, 18, wall, RIGHT); webb(P, RIGHT - 5, 11, -1, 15, wall, RIGHT);
  // glödlampan på sladd – bredvid fönstret och dörrarna, inte framför dem
  const clear = (x) => x > 12 && x < RIGHT - 12 && !windows.some(([a, b]) => x + 5 > a - 4 && x - 5 < b + 4) && !(hasExit && x + 5 > DOOR.x0 - 3 && x - 5 < DOOR.x1 + 3)
    && !subDoors.some((sd) => x + 5 > sd.x0 - 3 && x - 5 < sd.x1 + 3);
  glodlampa(P, [Math.round(RIGHT * 0.5) + 8, 70, RIGHT - 40, 20].find(clear) ?? Math.round(RIGHT * 0.5), 24, lit, night, WALL_Y);
  // eluttaget med en tejpad sladd, strömbrytaren vid dörren
  const ux = 66, uy = WALL_Y - 14, U = ramp(D(0xe0d8c0));
  P.rect(ux, uy, 6, 6, U[3]); P.hl(ux, uy, 6, U[4]); P.vl(ux, uy, 6, U[4]); P.hl(ux, uy + 5, 6, U[1]); P.vl(ux + 5, uy, 6, U[1]);
  P.px(ux + 2, uy + 2, U[0]); P.px(ux + 3, uy + 3, U[0]);
  for (let i = 0; i < 9; i++) P.px(ux + 3 + (i >> 2), uy + 6 + i, D(0x2a2420));
  P.rect(ux + 3, uy + 8, 3, 2, D(0x3a3a40)); P.px(ux + 3, uy + 8, D(0x5a5a62));    // eltejpen
  if (hasExit) { const sx = DOOR.x1 + 6; P.rect(sx, 46, 5, 7, U[3]); P.hl(sx, 46, 5, U[4]); P.vl(sx + 4, 46, 7, U[1]); P.hl(sx, 52, 5, U[1]); P.rect(sx + 1, 48, 2, 3, U[2]); P.px(sx + 1, 48, U[4]); flack(P, sx + 2, 50, 5, 6, 87, D(0x3a3226), 0.08); }
  // musfläcken vid fotlisten (ett hål med en mörk kant och smulor)
  P.rect(9, WALL_Y - 5, 5, 5, D(0x1a1418)); P.hl(10, WALL_Y - 6, 3, D(0x1a1418)); P.px(9, WALL_Y - 6, mix(D(0x1a1418), wallDk, 0.5)); P.px(13, WALL_Y - 6, mix(D(0x1a1418), wallDk, 0.5));
  P.px(15, WALL_Y, D(0xd8c8a0)); P.px(17, WALL_Y + 1, D(0xd8c8a0)); P.px(11, WALL_Y + 1, D(0xc8b890));
  // repor i golvet och en gammal fläck
  const scratch = mul(o.floorA, 0.7);
  for (let i = 0; i < 9; i++) {
    const sx = 14 + ((hash(i, 3, 51) * (RIGHT - 40)) | 0), sy = WALL_Y + 12 + ((hash(i, 7, 52) * (FH - WALL_Y - 24)) | 0);
    const len = 4 + ((hash(i, 9, 53) * 8) | 0), dx = hash(i, 11, 54) > 0.5 ? 1 : -1;
    for (let j = 0; j < len; j++) P.px(sx + j * dx, sy + (j >> 2), scratch, 0.6);
  }
  flack(P, RIGHT - 32, FH - 21, 14, 8, 55, D(0x4a3a24), 0.22);
}
// spindelväv i ett hörn: strålar och hängande bågar i väggens ljusaste ton (dirX = 1 åt höger, -1 åt vänster)
export function webb(P, cx, cy, dirX, r, wall, RIGHT) {
  const col = mix(wall, CREAM, 0.6), dim = mix(wall, CREAM, 0.35);
  for (const a of [0, 0.3, 0.62, 0.95, 1.27, 1.57]) for (let d = 1; d < r; d++) {
    const x = Math.round(cx + Math.cos(a) * d * dirX), y = Math.round(cy + Math.sin(a) * d);
    if (y >= cy && x > 4 && x < RIGHT - 4) P.px(x, y, d > r * 0.7 ? dim : col);
  }
  for (const rr of [5, 9, 13, 17]) {
    if (rr >= r) break;
    for (let a = 0; a <= 1.57; a += 0.07) {
      const x = Math.round(cx + Math.cos(a) * rr * dirX), y = Math.round(cy + Math.sin(a) * rr + Math.sin(a * 2) * 1.5);
      if (y >= cy && x > 4 && x < RIGHT - 4) P.px(x, y, dim);
    }
  }
}
// naken glödlampa på sladd från taket: sockeln, glaset med högdager och glödtråd (lit = tänd, sken i två steg)
export function glodlampa(P, bx, by, lit, night, WALL_Y) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  if (lit) { sken(P, bx, by + 1, 30, 18, 0xffe9a0, 0.16); sken(P, bx, by, 10, 8, 0xfff6c8, 0.3); sken(P, bx, WALL_Y + 14, 34, 9, 0xfff3d0, 0.09); }
  for (let y = 5; y < by - 5; y++) P.px(bx, y, D(0x2a2420));
  P.px(bx + 1, 8, D(0x4a4440));                                                 // en fluga på sladden
  const S = [D(0x2a2622), D(0x4a4540), D(0x6a6560)];
  P.rect(bx - 1, by - 5, 3, 3, S[1]); P.px(bx - 1, by - 5, S[2]); P.vl(bx + 1, by - 5, 3, S[0]);
  const G = lit ? [0xd8b050, 0xf4d878, 0xfff0b0, 0xfffcf0] : [D(0xa8a08a), D(0xccc4ac), D(0xe4dec8), D(0xfaf6ea)];
  spr(P, bx - 2, by - 2, ['.121.', '12221', '12321', '12221', '.111.'], [null, G[0], G[1], G[2]]);
  P.px(bx - 1, by - 1, G[3]);
  P.px(bx, by, lit ? 0xfff8e0 : D(0x8a7a5a)); P.px(bx + 1, by, lit ? 0xfff8e0 : D(0x8a7a5a));   // glödtråden
  P.px(bx, by + 3, G[0]);
}
// utsikten från Lilla rummet: en bit himmel ovanför bakgårdshusets tegelvägg med ett fönster, ett stuprör och en
// antenn på taket (platta toner; på kvällen lyser fönstret mittemot)
export function rumUtsikt(P, x0, x1, y0, y1, night) {
  const H = y1 - y0, tak = y0 + Math.round(H * 0.36);
  const SKY = night ? [0x141a3a, 0x1c2246, 0x262c52] : [0x8ec8e4, 0xa8d6ea, 0xc4e4f0];
  const TG = night ? [0x3a2420, 0x48302a, 0x563a30, 0x644636] : [0x7a3a26, 0x96482e, 0xae5a38, 0xc07048];
  const FOG = night ? 0x4a4440 : 0xb8a894;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y < tak - 2) {
      const t = (y - y0) / (tak - y0);
      c = SKY[t < 0.4 ? 0 : t < 0.75 ? 1 : 2];
      if (!night && y >= y0 + 3 && y <= y0 + 5 && x > x0 + 14 && x < x0 + 30 && !(y === y0 + 3 && (x < x0 + 18 || x > x0 + 26))) c = y === y0 + 5 ? 0xe0eef4 : 0xfaf8f0;   // ett moln
      if (night && hash(x, y, 88) > 0.975) c = 0xe8ecff;
    } else if (y < tak) c = night ? 0x3a3e46 : [0x6a7078, 0x9aa2aa][y - (tak - 2)];   // plåten på takfoten
    else {
      const r = Math.floor((y - tak) / 3), ly = (y - tak) % 3, o = r & 1 ? 3 : 0, bx = Math.floor((x - x0 + o) / 7), lx = (x - x0 + o) % 7;
      if (ly === 2 || lx === 6) c = FOG;
      else { const k = hash(bx, r, 89); c = TG[k < 0.2 ? 0 : k < 0.6 ? 1 : k < 0.92 ? 2 : 3]; if (ly === 0 && k > 0.5) c = TG[3]; }
      if (y === tak) c = night ? 0x1a1418 : 0x3a2a24;                         // skuggan under takfoten
    }
    P.px(x, y, c);
  }
  // fönstret mittemot (vitmålad karm, lyser varmt på kvällen) och stupröret
  const fx = x0 + Math.round((x1 - x0) * 0.58), fy = tak + 5, fw = 9, fh = Math.min(10, y1 - fy - 2);
  if (fh > 4) {
    P.rect(fx - 1, fy - 1, fw + 2, fh + 2, night ? 0x8a8478 : 0xe8e2d4);
    P.rect(fx, fy, fw, fh, night ? 0xf0c070 : 0x3a4a5a); P.vl(fx + (fw >> 1), fy, fh, night ? 0xb08a4a : 0xd8d2c4);
    if (!night) { P.px(fx + 1, fy + 1, 0x8aa8c0); P.px(fx + 2, fy + 1, 0x6a88a0); }
    P.hl(fx - 2, fy + fh + 1, fw + 4, night ? 0x6a645a : 0xc8c0b0);
  }
  const px = x0 + 6;
  for (let y = tak - 2; y < y1; y++) { P.px(px, y, night ? 0x4a5058 : 0x8a929a); P.px(px + 1, y, night ? 0x2e3238 : 0x5a6068); }
  P.hl(px - 1, tak + 9, 4, night ? 0x3a3e44 : 0x6a7078);
  // antennen på taket
  const ax = x0 + Math.round((x1 - x0) * 0.28), A = night ? 0x2a2e38 : 0x4a4e58;
  P.vl(ax, y0 + 2, tak - y0 - 3, A); P.hl(ax - 4, y0 + 4, 9, A); P.hl(ax - 3, y0 + 7, 7, A); P.hl(ax - 2, y0 + 10, 5, A);
}
// det klassiska fönstret i startbostäderna, ovanpå utsikten: målad karm (3 px, ljus uppe/vänster, mörk nere/höger),
// spröjs med skugga, en fönsterbänk med kant och skugga. typ 'rum': flagnande färg, en spricka i rutan och smuts;
// 'etta': flottiga strimmor.
export function klassiskRuta(P, wx0, wx1, wy0, wy1, wall, night, typ) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const ww = wx1 - wx0, wh = wy1 - wy0;
  const K = ramp(D(typ === 'rum' ? 0xd8d0bc : 0xe2ddcc));
  // smuts och strimmor på glaset (platta, genomskinliga)
  if (typ === 'rum') {
    for (let y = wy0; y < wy1; y++) for (let x = wx0; x < wx1; x++) {
      const d = (y - wy0) / wh;
      if (d > 0.7 && hash(x >> 2, 0, 90) > 0.3) P.px(x, y, 0x9a9070, d > 0.85 ? 0.3 : 0.18);   // smuts nertill
    }
    P.line(wx0 + 4, wy0 + 2, wx0 + 11, wy0 + 12, 0xe8f0f8); P.line(wx0 + 11, wy0 + 12, wx0 + 9, wy0 + 19, 0xe8f0f8);   // sprickan
    P.line(wx0 + 5, wy0 + 2, wx0 + 12, wy0 + 12, 0x5a6470, 0.4);
  } else {
    for (let y = wy0; y < wy1; y++) for (let x = wx0; x < wx1; x++) {
      const s = ((x - wx0) * 2 + (y - wy0)) % 23;
      if (s < 3 && hash(Math.floor(((x - wx0) * 2 + (y - wy0)) / 23), 0, 91) > 0.4) P.px(x, y, 0xb8b09a, 0.22);   // flottiga strimmor
    }
  }
  // karmen
  for (let y = wy0 - 3; y < wy1 + 3; y++) for (let x = wx0 - 3; x < wx1 + 3; x++) {
    if (x >= wx0 && x < wx1 && y >= wy0 && y < wy1) continue;
    const top = y < wy0, lft = x < wx0, bot = y >= wy1, rgt = x >= wx1;
    let c = K[3];
    if ((top && y === wy0 - 3) || (lft && x === wx0 - 3)) c = K[4];
    else if ((bot && y === wy1 + 2) || (rgt && x === wx1 + 2)) c = K[1];
    else if (y === wy0 - 1 || x === wx0 - 1) c = K[1];
    P.px(x, y, c);
  }
  P.box(wx0 - 4, wy0 - 4, ww + 8, wh + 8, kont(wall));
  // spröjsen
  const my = (wy0 + wy1) >> 1, mx = (wx0 + wx1) >> 1;
  P.hl(wx0, my, ww, K[3]); P.hl(wx0, my + 1, ww, K[1]); P.vl(mx, wy0, wh, K[3]); P.vl(mx + 1, wy0, wh, K[1]);
  // fönsterbänken
  const by = wy1 + 3, bx0 = wx0 - 6, bw = ww + 12;
  P.hl(bx0, by, bw, K[4]); P.hl(bx0, by + 1, bw, K[3]); P.hl(bx0, by + 2, bw, K[1]); P.hl(bx0, by + 3, bw, kont(K[1]));
  P.hl(bx0 + 1, by + 4, bw, mul(wall, 0.82));
  if (typ === 'rum') { // färgen har flagnat på karmen och bänken
    for (const [fx, fy] of [[wx0 - 2, wy0 + 6], [wx0 - 2, wy0 + 7], [wx1 + 1, wy0 + 15], [wx0 + 9, by + 1], [wx0 + 10, by + 1], [wx1 - 4, wy0 - 2]]) P.px(fx, fy, D(0x8a7a5c));
    // en gammal filt som gardin, spikad i karmen till höger och halvt nerriven
    const C = ramp(D(0x6a5a7a)), gx1 = wx1 + 9;
    for (let y = wy0 - 4; y < wy1 + 1; y++) {
      const w = y < wy0 + 4 ? 9 : Math.max(2, 9 - Math.round((y - wy0 - 4) * 0.35));
      for (let i = 0; i < w; i++) P.px(gx1 - 1 - i, y, i === 0 ? C[1] : i === w - 1 ? C[4] : (i + (y >> 2)) % 4 === 0 ? C[2] : C[3]);
      P.px(gx1 - 1 - w, y, kont(C[2])); P.darken(gx1, y + 1, 1, 1, 0.82);
    }
    P.px(gx1 - 2, wy0 - 3, D(0x9aa0a8)); P.px(gx1 - 8, wy0 - 3, D(0x9aa0a8));     // spikarna
    P.hl(gx1 - 9, wy0 - 4, 9, C[4]);
  }
}

// ================================================================ FÖRORTSETTAN
// Golvet: plastmatta med tryckta plattor (23 × 15) i två toner, tryckta fogar och små flisor i trycket, ljus kant
// efter fogen. Ett nött gångstråk från dörren in i rummet (trycket bortnött, kanten ojämn längs 4 px-bitar),
// repor, brännmärken och en skarv i mattan som har släppt.
export function ettaGolv(def, DOOR) {
  const TW = 23, TH = 15;
  const T = [mix(def.floorA, def.floorB, 0.15), mix(def.floorA, def.floorB, 0.7)];
  const L = T.map((c) => mix(c, CREAM, 0.14)), SK = T.map((c) => mul(c, 0.94)), F = T.map((c) => mul(c, 0.86));
  const IN = T.map((c) => mul(c, 0.965));                                    // tryckets inre ram
  const NT = T.map((c) => mix(c, 0xd8ccb0, 0.24)), NF = T.map((c) => mix(mul(c, 0.86), 0xd8ccb0, 0.2));
  return (x, fy) => {
    const tx = Math.floor(x / TW), ty = Math.floor(fy / TH), lx = x - tx * TW, ly = fy - ty * TH, i = (tx + ty) & 1;
    // gångstråket: från dörren snett in mot rummets mitt
    const p = Math.hypot((x - DOOR.cx - fy * 0.9) / 24, (fy - 44) / 58);
    const nott = p < 0.8 + (hash(x >> 2, fy, 24) - 0.5) * 0.24;
    if (x === 150 && fy > 30 && fy < 96) return mix(T[i], CREAM, 0.3);       // skarven som släppt: ljus kant och skugga
    if (x === 151 && fy > 30 && fy < 96) return mul(T[i], 0.72);
    if (nott) return lx === 0 || ly === 0 ? NF[i] : NT[i];
    if (lx === 0 || ly === 0) return F[i];
    if (ly === 1 || lx === 1) return L[i];
    if (ly === TH - 1 || lx === TW - 1) return SK[i];
    if ((lx === 4 || lx === TW - 5) && ly >= 4 && ly <= TH - 5 || (ly === 4 || ly === TH - 5) && lx >= 4 && lx <= TW - 5) return IN[i];
    // brännmärken och repor
    const t = hash(tx, ty, 94);
    if (t > 0.94 && ly === 7 && (lx === 11 || lx === 12)) return lx === 11 ? 0x3e2c22 : 0x5a4434;
    if (t < 0.08 && ly - 3 === ((lx - 4) >> 2) && lx > 4 && lx < 18) return SK[i];
    return T[i];
  };
}

// Väggen: 70-talstapet i breda ränder – en ljus rand med korta streck och en orangebrun med ringar – solblekt
// upptill och smutsig nertill i platta band, våder om 48 px och en tapetvåd som släppt, en målad taklist, en sockel
// och ljusa fläckar där tavlor har hängt.
const RING = ['..ooo..', '.o...o.', 'o..c..o', 'o.ccc.o', 'o..c..o', '.o...o.', '..ooo..'];
export function ettaVagg(P, RIGHT, wall, wallDk, E, WALL_Y, night) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), SKIRT = WALL_Y - 5;
  const LJ = mix(wall, 0xe8dcc0, 0.25), OR = mix(wall, 0xb8844a, 0.34);
  const band = (y) => (y < 20 ? 1.06 : y < 52 ? 1 : y < 66 ? 0.95 : 0.9);
  const ringO = mix(OR, 0x8a4a22, 0.45), ringC = mix(OR, 0xd8703a, 0.45), streck = mix(LJ, 0x9a7a4a, 0.3);
  const TL = ramp(D(0xe8e2d4)), SO = ramp(wallDk);
  fyll(P, 4, 5, RIGHT, WALL_Y, (x, y) => {
    if (y === 5) return kont(TL[2]);
    if (y < 9) return [TL[4], TL[3], TL[1]][y - 6];                          // taklisten
    if (y >= SKIRT) return [SO[4], SO[3], SO[3], SO[1], SO[0]][y - SKIRT];    // sockeln
    const b = Math.floor(x / 12) & 1, bx = x % 12;
    let c = b ? OR : LJ;
    if (b) {
      const cy = (y - 9) % 14, cx = bx - 2;
      if (cx >= 0 && cx < 7 && cy >= 3 && cy < 10) { const k = RING[cy - 3][cx]; if (k === 'o') c = ringO; else if (k === 'c') c = ringC; }
      if (bx === 0) c = mul(OR, 0.9);
    } else if ((bx === 5 || bx === 6) && ((y - 9) % 7) < 2) c = streck;
    if (x % 48 === 47) c = mix(c, CREAM, 0.4);                                // våderna
    const f = band(y);
    c = f > 1 ? mix(c, 0xf0e6d0, 0.18) : f < 1 ? mul(c, f) : c;
    if (y === 9) c = mul(c, 0.86);                                            // skuggan under taklisten
    return c;
  });
  // ljusa rektanglar där tavlor har hängt, med spikhålen kvar
  for (const [gx, gy, gw, gh] of [[E - 42, 20, 16, 13], [130, 24, 10, 12]]) {
    for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) P.px(x, y, mix(P.get(x, y), 0xf0e6d0, 0.3));
    P.px(gx + (gw >> 1), gy - 2, D(0x3a3228)); P.px(gx + (gw >> 1) + 1, gy - 2, D(0xb8a888));
  }
  // en tapetvåd har släppt i överkanten: fliken hänger ner, gipset syns bakom
  const sx = 95, GI = ramp(D(0xd8d0c0));
  for (let i = 0; i < 9; i++) for (let x = sx - i; x <= sx; x++) P.px(x, 9 + i, x === sx - i ? GI[1] : GI[3]);
  for (let i = 0; i < 8; i++) for (let x = sx + 1; x < sx + 9 - i; x++) P.px(x, 10 + i, i === 7 || x === sx + 8 - i ? D(0x8a7a58) : x === sx + 1 ? D(0xd0c4a8) : D(0xe6dcc6));
  P.darken(sx + 2, 18, 6, 1, 0.84);
  // fuktfläcken i taket
  flack(P, E - 16, 14, 13, 8, 82, D(0x6a5430), 0.14, (x, y) => y > 8 && y < SKIRT);
}

// Radiatorn under vänstra fönstret (med en strumpa på tork), pentryt under det högra (laminatskåp, skiva, spis med
// ugnslucka, diskho med kran, diskställ och en mugg), plafonden i taket med döda flugor, porttelefonen och
// strömbrytaren vid dörren och ett eluttag.
export function ettaDetaljer(P, o) {
  const { RIGHT, wins, lit, hasExit, wall, night, WALL_Y, DOOR } = o;
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), AL = KROM.map(D);
  const [a, b] = [wins[0], wins[1] || null];
  if (a) { // panelradiatorn
    const r0 = a[0] + 3, r1 = a[1] - 3, rt = WALL_Y - 20, rb = WALL_Y - 8, E = ramp(D(0xe6e2d8));
    for (let y = rt; y < rb; y++) for (let x = r0; x < r1; x++) {
      const k = (x - r0) % 3;
      let c = k === 0 ? E[4] : k === 1 ? E[3] : E[2];
      if (y === rt) c = E[4]; else if (y === rb - 1) c = E[1];
      if (hash(x, y, 83) > 0.975) c = D(0x9a6a3a);                            // rostprickar
      P.px(x, y, c);
    }
    P.vl(r0 - 1, rt + 1, rb - rt - 2, E[1]); P.vl(r1, rt + 1, rb - rt - 2, E[0]); P.vl(r1 + 1, rt + 2, rb - rt - 1, W[1]);
    P.vl(r0 + 2, rb, WALL_Y - 5 - rb, E[2]); P.vl(r0 + 3, rb, WALL_Y - 5 - rb, E[1]);   // röret
    P.rect(r0 - 4, rt + 7, 3, 4, D(0xc9323a)); P.px(r0 - 4, rt + 7, D(0xe8585a)); P.px(r0 - 2, rt + 10, D(0x8a1a20));   // ventilratten
    P.darken(r0, rb, r1 - r0 + 1, 1, 0.8);
    const s = r0 + 8, SK = ramp(D(0xf0c020));                                  // strumpan
    P.rect(s, rt - 1, 4, 6, SK[3]); P.vl(s, rt - 1, 6, SK[4]); P.vl(s + 3, rt - 1, 6, SK[1]); P.hl(s, rt + 1, 4, D(0xd9433b));
    P.rect(s + 1, rt + 5, 4, 2, SK[3]); P.px(s + 4, rt + 6, D(0xd9433b)); P.darken(s + 4, rt, 1, 5, 0.82);
  }
  if (b) { // pentryt
    const k0 = b[0] - 2, k1 = b[1] + 2, top = WALL_Y - 24, LO = ramp(D(0xd8843a)), SK = ramp(D(0x8a5a32));
    for (let y = top + 3; y < WALL_Y - 3; y++) for (let x = k0; x < k1; x++) {
      const lx = (x - k0) % 12;
      let c = SK[3];
      if (lx === 0) c = SK[4]; else if (lx === 11) c = SK[1]; else if (y === top + 3) c = SK[1]; else if (lx === 6 && y > top + 6) c = SK[2];
      P.px(x, y, c);
    }
    for (let x = k0 + 4; x < k1 - 2; x += 12) { P.hl(x, top + 7, 4, D(0xe8b040)); P.hl(x, top + 8, 4, D(0xa87420)); }   // greppen
    P.hl(k0, WALL_Y - 3, k1 - k0, D(0x2a1c14)); P.hl(k0, WALL_Y - 2, k1 - k0, D(0x3a281c));
    P.hl(k0 - 1, top, k1 - k0 + 2, LO[4]); P.hl(k0 - 1, top + 1, k1 - k0 + 2, LO[3]); P.hl(k0 - 1, top + 2, k1 - k0 + 2, LO[1]);
    P.px(k0 - 1, top + 2, kont(LO[1])); P.px(k1, top + 2, kont(LO[1]));
    // spisen: vit emalj, två plattor och ugnsluckan
    const SP = ramp(D(0xeeeae0));
    P.rect(k0 + 1, top - 2, 17, 2, D(0x2a2a2e)); P.hl(k0 + 1, top - 2, 17, D(0x4a4a52));
    for (const px of [k0 + 5, k0 + 13]) { P.hl(px - 2, top - 2, 5, D(0x5a5a62)); P.hl(px - 1, top - 3, 3, D(0x3a3a40)); }
    for (let y = top + 3; y < WALL_Y - 3; y++) for (let x = k0 + 1; x < k0 + 18; x++) P.px(x, y, x === k0 + 1 ? SP[4] : x === k0 + 17 ? SP[1] : y === top + 3 ? SP[1] : SP[3]);
    for (let i = 0; i < 4; i++) P.px(k0 + 4 + i * 4, top + 5, D(0x2a2a2e));
    P.rect(k0 + 3, top + 8, 13, 9, D(0x2a2a30)); P.hl(k0 + 3, top + 8, 13, D(0x4a4a52)); P.px(k0 + 4, top + 9, D(0x6a6a74)); P.hl(k0 + 3, top + 7, 13, SP[1]);
    P.hl(k0 + 4, top + 7, 11, AL[3]);
    // diskhon med kran, diskstället och muggen
    const sx = k1 - 16;
    P.hl(sx, top, 12, AL[1]); P.hl(sx + 1, top + 1, 10, AL[0]);
    P.vl(sx + 6, top - 6, 6, AL[3]); P.vl(sx + 7, top - 6, 6, AL[1]); P.hl(sx + 4, top - 6, 3, AL[3]); P.px(sx + 4, top - 5, AL[2]);
    if (!night) P.px(sx + 4, top - 3, D(0x9ac8e8));
    P.rect(sx - 10, top - 1, 8, 1, AL[2]);
    for (const [dx, h] of [[1, 5], [3, 6], [5, 5]]) { P.vl(sx - 10 + dx, top - h - 1, h, D(0xf6f4ee)); P.px(sx - 10 + dx, top - h - 1, D(0xd8d4ca)); }
    P.rect(sx - 3, top - 4, 3, 3, D(0xd9433b)); P.vl(sx - 3, top - 4, 3, D(0xf06a5a)); P.px(sx, top - 3, D(0xa82a28));
  }
  // plafonden i taket (med döda flugor i), lyser i två platta steg på kvällen
  const px = a && b ? Math.round((a[1] + b[0]) / 2) : Math.round(RIGHT / 2);
  if (lit) { sken(P, px, 12, 34, 14, 0xfff0c0, 0.2); sken(P, px, WALL_Y + 18, 40, 10, 0xfff3d0, 0.08); }
  const PL = lit ? [0xe8d8a8, 0xf8ecc4, 0xfffae4] : [D(0xc8c4b8), D(0xe4e0d4), D(0xf6f4ec)];
  P.rect(px - 6, 6, 12, 2, D(0xd8d4c8)); P.hl(px - 6, 6, 12, D(0xeeeae0));
  spr(P, px - 5, 8, ['1222222221', '.11111111.'], [null, PL[0], PL[1]]); P.px(px - 3, 8, PL[2]);
  P.px(px - 2, 8, D(0x3a3228)); P.px(px + 2, 8, D(0x3a3228));
  if (hasExit) { // porttelefonen och strömbrytaren bredvid dörren, med smuts runt omkring
    const ix = DOOR.x1 + 6, U = ramp(D(0xe0d8c0));
    flack(P, ix + 3, 50, 7, 9, 95, D(0x3a3226), 0.08);
    P.rect(ix, 34, 7, 10, U[3]); P.hl(ix, 34, 7, U[4]); P.vl(ix, 34, 10, U[4]); P.hl(ix, 43, 7, U[1]); P.vl(ix + 6, 34, 10, U[1]);
    for (let y = 36; y < 40; y += 1) for (let x = ix + 2; x < ix + 5; x += 2) P.px(x, y, D(0x5a5448));
    P.px(ix + 3, 41, D(0xc9323a)); P.darken(ix + 7, 35, 1, 10, 0.82);
    P.rect(ix + 1, 48, 5, 7, U[3]); P.hl(ix + 1, 48, 5, U[4]); P.vl(ix + 5, 48, 7, U[1]); P.hl(ix + 1, 54, 5, U[1]); P.rect(ix + 2, 50, 2, 3, U[2]); P.px(ix + 2, 50, U[4]);
  }
  // eluttaget nere vid sockeln
  const ox = a ? a[1] + 2 : 110, U = ramp(D(0xe8e2cc));
  P.rect(ox, WALL_Y - 13, 6, 5, U[3]); P.hl(ox, WALL_Y - 13, 6, U[4]); P.hl(ox, WALL_Y - 9, 6, U[1]); P.vl(ox + 5, WALL_Y - 13, 5, U[1]);
  P.px(ox + 1, WALL_Y - 11, U[0]); P.px(ox + 4, WALL_Y - 11, U[0]);
}
