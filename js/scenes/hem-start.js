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
