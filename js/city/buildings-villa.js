// VILLAOMRÅDET (v5, Carl 2026-11-18: "villa området? gräsmattor, picket fence osv"): villorna – fristående hus
// på inhägnade tomter (map.js BUILDINGS_V). Samma målare för alla, med egen SPEC per hus: väggfärg (liggande
// träpanel med vita knutar och grå sockel), takform – sadeltak sett från gatan (tegelpannor eller falsad plåt,
// hängränna, stuprör, skorsten, ibland en kupa) eller gavel mot gatan (stående panel, vita vindskivor,
// vindsfönster) – fönster med spröjs, gardiner och fönsterbräda, blomlåda, ytterdörr med fönster och handtag,
// veranda med två trappsteg och skärmtak, lykta vid dörren (lyser om natten), husnummer, parabol, och på
// Äppelvägen 5 ett garage med vipport.
// Kontrakt (docs/STADEN.md): BUILDING_ART[kind] = { paint(b, night, opts) → canvas, glow(ctx, b, st) }.
// Bilden är b.w + 16 bred och står på b.base (artBox/artPos i map.js): canvas-x = världs-x − b.x + 8,
// canvas-y = världs-y − artBox(b).y. Fristående hus: bildens topp = base − d − h − 16, så huset fyller den
// nedre delen och gräsmattan bakom syns ovanför taket.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { ART_OVER, artBox, baseOf } from './map.js';
import { skolaArt } from './skolan-hus.js';   // 🏫 Pixelskolan på Äppelvägen 7

const O = ART_OVER;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rgba = (c, a) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${clamp(a, 0, 1).toFixed(3)})`;
const seedOf = (id) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) & 0xffff, 7);

// wall = panelens färg · roof 'tegel' | 'plat' (+ roofCol) · form 'sadel' | 'gavel' · kupa = takkupa · box = blomlåda
// curtain = gardinernas färg · door = dörrens färg · num = husnumret · chimney = skorstenens läge (0–1 av bredden)
const SPEC = {
  v_hus1: { wall: 0xc9a24a, roof: 'tegel', form: 'sadel', kupa: true, box: true, curtain: 0xd04848, door: 0x2f5a44, num: '2', chimney: 0.22 },
  v_hus2: { wall: 0x5a86b8, roof: 'plat', form: 'gavel', curtain: 0xf4f4ee, door: 0xf4f4ee, num: '4', chimney: 0.7, dish: true },
  v_villan: { wall: 0xdcc9a4, roof: 'tegel', form: 'sadel', kupa: true, box: true, curtain: 0xe8a0b8, door: 0x2a5aa8, num: '6', chimney: 0.2 },
  v_hus3: { wall: 0xb53a2e, roof: 'plat', roofCol: 0x3e4250, form: 'sadel', curtain: 0xf4f4ee, door: 0xf4f4ee, num: '8', chimney: 0.76, box: true },
  v_hus4: { wall: 0xf0d050, roof: 'tegel', form: 'gavel', curtain: 0x4a8ad0, door: 0x4a2a14, num: '10', chimney: 0.3, box: true },
  v_hus5: { wall: 0xb53a2e, roof: 'tegel', form: 'sadel', kupa: true, curtain: 0xf4f4ee, door: 0xf4f4ee, num: '1', chimney: 0.72 },
  v_hus6: { wall: 0xece4d4, roof: 'plat', roofCol: 0x4a5a56, form: 'sadel', curtain: 0x7ab06a, door: 0x2f5a44, num: '3', chimney: 0.3, box: true, dish: true },
  v_hus7: { wall: 0xf2f2ec, roof: 'tegel', form: 'sadel', garage: true, curtain: 0x8a9ab8, door: 0x1c1a20, num: '5', chimney: 0.25 },
  v_hus8: { wall: 0x6a9a5a, roof: 'plat', roofCol: 0x3e4250, form: 'gavel', curtain: 0xf4f4ee, door: 0x2a5aa8, num: '7', chimney: 0.7, box: true },
  v_hus9: { wall: 0xe8a0b8, roof: 'tegel', form: 'sadel', kupa: true, curtain: 0xf4f4ee, door: 0xf4f4ee, num: '9', chimney: 0.3, box: true },
};
const META = {};   // b.id → { lit: [[x, y, w, h] …], lamps: [[x, y] …] } i världskoordinater (glow)

// ---------- (omritat 2026-12-21, Carl: «gör om allting så det blir fint») ----------
// Villorna målas nu med samma hantverk som Gården på Landet (js/landet/hus.js): ramper om fem toner med
// platta ytor, ljuset uppifrån vänster, vita knutar och foder, grund i natursten, tegel- eller plåttak med
// hängränna och skorsten i tegel, fönster med foder, spröjs, gardiner och blomlådor, en spegeldörr under ett
// skärmtak, stentrappa med krukor, lykta, stuprör och regntunna, kontur i en mörk ton av grannfärgen (aldrig
// svart) och en markskugga åt höger.
const { tone, fyll, kruka, blomlada } = PENNOR;
const { VIT, TAKR, ZINK, JARN, STEN, MASS, TRA, BLAD, BLOMMOR } = FARGER;
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
const MURT = [0x4e1e14, 0x74301e, 0x96462c, 0xb46040, 0xcc7e5a];  // skorstenens tegel
const SKU = 0x2a1c1e;                                             // skuggans och konturens grundton
// en ramp om fem toner (mörk → ljus) ur en färg
const ramp = (c) => [mix(mul(c, 0.42), SKU, 0.3), mul(c, 0.66), mul(c, 0.84), c, mix(c, 0xfff8ec, 0.3)];
const skugga = (P, x0, x1, y, n, f = 0.09) => { for (let i = 0; i < n; i++) P.darken(x0, y + i, x1 - x0 + 1, 1, 1 - (n - i) * f); };

// ---------- material ----------
// liggande panel: bräder om 4 px – ljus överkant, mörk skuggfog, skarvar här och där
function liggpanel(P, x0, y0, x1, y1, R, s) {
  for (let y = y0; y <= y1; y++) {
    const r = (y - y0) % 4, rad = Math.floor((y - y0) / 4), skarv = x0 + 6 + Math.floor(hash(rad, 1, s) * (x1 - x0 - 12));
    for (let x = x0; x <= x1; x++) P.px(x, y, r === 0 ? R[4] : r === 3 ? R[1] : (x === skarv && r !== 0) ? R[2] : R[3]);
  }
}
// stående lockpanel (gavelfältet)
const lock = (R, x, X) => { const k = (((X - x) % 6) + 6) % 6; return k === 4 ? R[4] : k === 5 ? R[2] : k === 0 ? R[1] : R[3]; };
// vita knutbrädor (3 px, ljus vänsterkant)
function knut(P, x, y0, y1) { P.vl(x, y0, y1 - y0 + 1, VIT[4]); P.vl(x + 1, y0, y1 - y0 + 1, VIT[3]); P.vl(x + 2, y0, y1 - y0 + 1, VIT[1]); }
// grund i natursten: rundade fältstenar i förband, mörka fogar, mossa längst ner
function natursten(P, x0, x1, y0, y1, s, rh = 3) {
  const rader = new Map();
  const sten = (rad, x) => {
    if (!rader.has(rad)) { const g = []; let X = x0 - Math.floor(hash(rad, 0, s) * 5); let n = 0; while (X <= x1) { g.push(X); X += 5 + Math.floor(hash(rad, ++n, s + 1) * 6); } g.push(X); rader.set(rad, g); }
    const g = rader.get(rad); let i = 0; while (i + 1 < g.length && g[i + 1] <= x) i++;
    return [i, x - g[i], g[i + 1] - 1 - x];
  };
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const rad = Math.floor((y - y0) / rh), ry = (y - y0) % rh, [i, a, b] = sten(rad, x);
    if (b === 0 || ry === rh - 1) return STEN[0];
    const k = hash(i, rad, s + 2);
    let c = ry === 0 ? STEN[4] : a === 0 ? STEN[3] : b === 1 ? STEN[1] : k > 0.5 ? STEN[3] : STEN[2];
    if (k > 0.82 && ry !== 0) c = mix(c, 0xb08a60, 0.25);
    if (y === y1 && hash(x >> 1, y, s + 5) > 0.7) c = BLAD[2];
    return c;
  });
}
// tegeltak: pannrader om 4 px (skugga under överlappet), var panna 6 bred med ljus rygg och mörk ränna, nocken överst
function tegeltak(P, xl, xr, yb, rows, R, s) {
  for (let j = 0; j < rows; j++) {
    const Y = yb - j, c = Math.floor(j / 4), r = j % 4;
    for (let X = xl; X <= xr; X++) {
      const k = (((X + (c & 1) * 3) % 6) + 6) % 6, panna = Math.floor((X + (c & 1) * 3) / 6);
      let i = k === 0 ? 1 : k === 2 || k === 3 ? 3 : 2;
      if (r === 3) i = Math.max(0, i - 2); else if (r === 0 && i === 3) i = 4;
      if (j >= rows - 2) i = j === rows - 1 ? 4 : ((X - xl) % 7 === 0 ? 0 : 1);   // nockpannorna
      if (i === 2 && hash(panna, c, s) > 0.9) i = 1;
      let col = R[i];
      P.px(X, Y, col);
    }
    P.px(xl - 1, Y, VIT[4]); P.px(xl, Y, VIT[2]); P.px(xr, Y, VIT[2]); P.px(xr + 1, Y, VIT[1]);   // vindskivorna
  }
}
// falsat plåttak: ståndfalsar var 6:e pixel (ljus fals, mörk skugga), tvärskarvar, nocken överst
function plattak(P, xl, xr, yb, rows, R, s) {
  for (let j = 0; j < rows; j++) {
    const Y = yb - j;
    for (let X = xl; X <= xr; X++) {
      const k = (((X - xl) % 6) + 6) % 6, bana = Math.floor((X - xl) / 6);
      let i = k === 0 ? 4 : k === 1 ? 1 : 2;
      if (i === 2 && j < rows * 0.45) i = 2; else if (i === 2) i = 3;                // ljusare upp mot nocken
      if ((j + (bana % 3) * 5) % 14 === 0 && k > 1) i = 1;
      if (j === rows - 1) i = 4; else if (j === rows - 2) i = 0;
      P.px(X, Y, R[i]);
    }
    P.px(xl - 1, Y, VIT[4]); P.px(xl, Y, VIT[2]); P.px(xr, Y, VIT[2]); P.px(xr + 1, Y, VIT[1]);
  }
}
// hängrännan och takfotsbrädan
function takfot(P, x0, x1, y) {
  P.hl(x0, y - 1, x1 - x0 + 1, ZINK[4]); P.hl(x0, y, x1 - x0 + 1, ZINK[2]); P.hl(x0 + 1, y + 1, x1 - x0 - 1, ZINK[0]);
  P.px(x0, y, ZINK[3]); P.px(x1, y - 1, ZINK[2]);
}
function stupror(P, x, y0, y1) {
  for (let y = y0; y <= y1; y++) { P.px(x, y, ZINK[4]); P.px(x + 1, y, ZINK[2]); P.px(x + 2, y, ZINK[0]); }
  P.rect(x - 1, y0 - 1, 5, 2, ZINK[2]); P.hl(x - 1, y0 - 1, 5, ZINK[4]);
  for (let y = y0 + 8; y < y1 - 3; y += 12) { P.hl(x - 1, y, 5, JARN[2]); P.px(x - 1, y, JARN[4]); }
  P.rect(x, y1 + 1, 3, 1, ZINK[2]); P.rect(x + 1, y1 + 2, 3, 1, ZINK[1]);
}
// skorsten i tegel med krage av sten och plåthuv, skugga åt höger på taket
function skorsten(P, x, y0, w, h) {
  fyll(P, x, y0, x + w - 1, y0 + h - 1, (X, Y) => {
    const rad = Math.floor((Y - y0) / 3), ry = (Y - y0) % 3, bx = (X - x + (rad & 1) * 3) % 6;
    if (ry === 2 || bx === 5) return MURT[0];
    return X === x ? MURT[4] : X === x + w - 1 ? MURT[1] : ry === 0 ? MURT[4] : hash(Math.floor((X - x + (rad & 1) * 3) / 6), rad, 7) > 0.7 ? MURT[2] : MURT[3];
  });
  P.rect(x - 1, y0 - 3, w + 2, 3, STEN[2]); P.hl(x - 1, y0 - 3, w + 2, STEN[4]); P.hl(x - 1, y0 - 1, w + 2, STEN[0]);
  P.rect(x + 1, y0 - 5, w - 2, 2, JARN[1]); P.hl(x + 1, y0 - 5, w - 2, JARN[3]);
  P.hl(x - 1, y0 + h - 1, w + 2, ZINK[3]);
  for (let i = 0; i < 4; i++) P.darken(x + w + i, y0 + h - 5 + i, 1, 5 - i, 0.72);
}
// fönster med foder, spröjs, gardiner, krönlist, fönsterbräda och ev. blomlåda eller kruka
function fonster(P, x, y, w, h, o, night, lit) {
  const R = VIT;
  P.rect(x - 1, y - 1, w + 2, h + 2, R[0]);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => (X === x || Y === y ? R[4] : X === x + w - 1 || Y === y + h - 1 ? R[1] : R[3]));
  const gx0 = x + 2, gy0 = y + 2, gx1 = x + w - 3, gy1 = y + h - 3, gw = gx1 - gx0 + 1, gh = gy1 - gy0 + 1;
  fyll(P, gx0, gy0, gx1, gy1, (X, Y) => {
    const u = (Y - gy0) / Math.max(1, gh - 1);
    if (night) return u < 0.3 ? GLN[4] : u < 0.7 ? GLN[3] : GLN[2];
    if ((((X * 2 - Y * 3) % 17) + 17) % 17 < 2) return GLD[4];                         // spegling
    return u < 0.35 ? GLD[3] : u < 0.75 ? GLD[2] : GLD[1];
  });
  if (o.gardin != null) {
    const G = night ? mix(o.gardin, 0xffd890, 0.3) : o.gardin, G1 = mul(G, 0.78);
    P.hl(gx0, gy0, gw, G1); P.hl(gx0, gy0 + 1, gw, G);
    for (let Y = gy0 + 2; Y <= gy1; Y++) { const u = (Y - gy0) / gh, b = Math.max(1, Math.round(1 + Math.abs(u - 0.55) * 2.6)); for (let i = 0; i < b; i++) { P.px(gx0 + i, Y, i === b - 1 ? G1 : G); P.px(gx1 - i, Y, i === b - 1 ? G1 : mix(G, 0xffffff, 0.2)); } }
  }
  if (o.kruka) kruka(P, gx0 + ((gw - 4) >> 1), gy1, o.kruka);
  P.darken(gx0, gy0, gw, 1, 0.8);
  const S = night ? R.map((c) => mul(c, 0.55)) : R;
  P.vl(gx0 + (gw >> 1), gy0, gh, S[3]); P.hl(gx0, gy0 + (gh >> 1), gw, S[3]);          // spröjsen
  P.hl(x - 2, y + h, w + 4, R[4]); P.hl(x - 2, y + h + 1, w + 4, R[1]); P.darken(x - 1, y + h + 2, w + 2, 1, 0.76);   // fönsterbrädan
  if (o.krona !== false) { P.hl(x - 2, y - 3, w + 4, R[4]); P.hl(x - 2, y - 2, w + 4, R[2]); P.darken(x - 1, y - 1, w + 2, 1, 0.9); }   // krönlisten
  if (o.lada) blomlada(P, x - 1, y + h + 1, w + 2, o.lada);
  if (night) lit.push([gx0, gy0, gw, gh]);
}
// ytterdörren: spegeldörr med glasruta, vita foder, mässingshandtag och tröskel
function door(P, x, y, w, h, col, night, lit) {
  const R = ramp(col);
  fyll(P, x - 2, y - 2, x + w + 1, y + h - 1, (X, Y) => (X < x || X >= x + w || Y < y) ? (X < x ? VIT[4] : X >= x + w ? VIT[1] : VIT[3]) : (X === x ? R[4] : X === x + w - 1 ? R[1] : R[3]));
  const rx0 = x + 3, rx1 = x + w - 4, ry0 = y + 2, ry1 = y + 7;
  fyll(P, rx0, ry0, rx1, ry1, (X, Y) => night ? (Y < ry0 + 2 ? GLN[4] : GLN[3]) : ((((X * 2 - Y * 3) % 13) + 13) % 13 < 2 ? GLD[4] : Y < ry0 + 3 ? GLD[3] : GLD[2]));
  P.hl(rx0 - 1, ry0 - 1, rx1 - rx0 + 3, R[0]); P.vl(rx0 - 1, ry0, ry1 - ry0 + 1, R[0]); P.hl(rx0 - 1, ry1 + 1, rx1 - rx0 + 3, R[4]); P.vl(rx1 + 1, ry0, ry1 - ry0 + 1, R[4]);
  P.vl(x + (w >> 1), ry0, ry1 - ry0 + 1, night ? R[1] : R[2]);
  const py0 = ry1 + 3, py1 = y + h - 3;
  for (const [a, b] of [[x + 2, x + (w >> 1) - 1], [x + (w >> 1) + 1, x + w - 3]]) { P.hl(a, py0, b - a + 1, R[1]); P.vl(a, py0, py1 - py0 + 1, R[1]); P.hl(a + 1, py1, b - a, R[4]); P.vl(b, py0 + 1, py1 - py0, R[4]); }
  P.rect(x + w - 4, y + (h >> 1), 2, 2, MASS[2]); P.px(x + w - 4, y + (h >> 1), MASS[4]);
  P.hl(x - 1, y + h - 1, w + 2, STEN[3]);
  if (night) lit.push([rx0, ry0, rx1 - rx0 + 1, ry1 - ry0 + 1]);
}
// skärmtaket över dörren: litet sadeltak i takets ramp på två svängda konsoler, vit takfotsbräda
function skarmtak(P, cx, y, w, R) {
  const x0 = cx - (w >> 1), x1 = x0 + w - 1;
  for (let j = 0; j < 4; j++) { const ins = j; for (let X = x0 + ins; X <= x1 - ins; X++) P.px(X, y - j, j === 3 ? R[4] : X - x0 < w / 2 ? R[3 - (j & 1)] : R[2 - (j & 1)]); }
  P.hl(x0 - 1, y + 1, w + 2, VIT[4]); P.hl(x0 - 1, y + 2, w + 2, VIT[1]);
  skugga(P, x0 + 1, x1 - 1, y + 3, 3, 0.1);
  for (const [sx, s] of [[x0 + 1, 1], [x1 - 1, -1]]) for (let i = 0; i < 4; i++) { P.px(sx + s * i, y + 3 + (3 - i), VIT[3]); P.px(sx, y + 3 + i, VIT[3]); }
}
// stentrappa i två steg (ljus ovansida, skuggad framkant), dörrmatta
function trappa(P, cx, baseY, w) {
  fyll(P, cx - (w >> 1) - 2, baseY - 4, cx + (w >> 1) + 1, baseY - 3, (X, Y) => (Y === baseY - 4 ? STEN[4] : ((X - cx + 40) % 8 === 0 ? STEN[1] : STEN[2])));
  fyll(P, cx - (w >> 1) - 5, baseY - 2, cx + (w >> 1) + 4, baseY - 1, (X, Y) => (Y === baseY - 2 ? STEN[4] : ((X - cx + 41) % 9 === 0 ? STEN[1] : STEN[2])));
  P.px(cx + (w >> 1) + 2, baseY - 3, STEN[0]); P.px(cx + (w >> 1) + 5, baseY - 1, STEN[0]);
}
// vägglykta på smidd arm (tänd på kvällen)
function lykta(P, x, y, night, lit, lamps) {
  P.hl(x - 1, y - 2, 4, JARN[2]); P.px(x + 2, y - 3, JARN[3]);
  P.hl(x - 2, y - 1, 5, JARN[1]); P.px(x, y - 2, JARN[4]);
  fyll(P, x - 1, y, x + 1, y + 3, (X, Y) => (night ? (X === x - 1 ? GLN[4] : GLN[3]) : X === x - 1 ? 0xf4f6ee : Y > y + 1 ? 0xb8c2bc : 0xdce2d6));
  P.vl(x - 2, y, 4, JARN[3]); P.vl(x + 2, y, 4, JARN[0]); P.hl(x - 2, y + 4, 5, JARN[1]); P.px(x, y + 5, JARN[3]);
  if (night) { lit.push([x - 1, y, 3, 4]); lamps.push([x, y + 1]); }
}
function numberPlate(P, x, y, num) {
  const w = textW(SMALL, num) + 4;
  P.rect(x, y, w, 7, VIT[4]); P.box(x, y, w, 7, JARN[3]); P.hl(x + 1, y + 6, w - 2, VIT[1]);
  text(P, SMALL, num, x + 2, y + 1, JARN[1]);
}
// regntunnan i trä med järnband och vatten överst
function tunna(P, x, y) {
  fyll(P, x, y - 10, x + 7, y - 1, (X, Y) => { const a = X - x; if ((a === 0 || a === 7) && (Y === y - 10 || Y === y - 1)) return null; return (Y === y - 8 || Y === y - 3) ? (a < 3 ? JARN[3] : JARN[1]) : a === 0 ? TRA[4] : a === 7 ? TRA[0] : a % 3 === 2 ? TRA[1] : TRA[3]; });
  P.hl(x + 1, y - 10, 6, 0x6a9ac0); P.hl(x + 2, y - 10, 2, 0xb6d8ee);
}
// klätterros på en vit spaljé
function klatterros(P, x, y0, y1, s) {
  fyll(P, x, y0, x + 6, y1, (X, Y) => {
    const a = X - x, b = Y - y0, kant = Math.abs(a - 3) + (b < 5 ? 5 - b : 0) * 0.7 + (hash(Y, 3, s) - 0.5) * 2;
    if (kant < 3 && hash(X, Y, s + 1) > 0.25) return hash(X, Y, s + 2) > 0.84 ? (hash(X, Y, s + 3) > 0.5 ? 0xf06aa0 : 0xffb0d0) : BLAD[a < 3 ? 3 : 2];
    return ((a + b) % 4 === 0 || (a - b + 80) % 4 === 0) ? VIT[2] : null;
  });
}
// takkupan: liten gavel i takfallet med panel, vindskivor och ett fönster
function dormer(P, cx, rt, rh, R, roofR, night, lit, s) {
  const w = 18, y0 = rt + 7, y1 = rt + rh - 2;
  liggpanel(P, cx - (w >> 1), y0, cx + (w >> 1) - 1, y1, R, s + 3);
  knut(P, cx - (w >> 1), y0, y1); knut(P, cx + (w >> 1) - 3, y0, y1);
  fonster(P, cx - 4, y0 + 3, 9, 8, { krona: false }, night, lit);
  for (let k = 0; k < 7; k++) { const hw = (w >> 1) + 2 - k * 2; if (hw < 0) break; P.hl(cx - hw, y0 - 1 - k, hw * 2, k === 0 ? VIT[3] : roofR[k & 1 ? 2 : 3]); P.px(cx - hw, y0 - 1 - k, VIT[4]); P.px(cx + hw - 1, y0 - 1 - k, VIT[1]); }
  skugga(P, cx - (w >> 1) + 1, cx + (w >> 1) - 2, y0, 2, 0.1);
}
// parabolen: grå skål på en arm vid takfoten
function dish(P, x, y) {
  for (let j = 0; j < 5; j++) { const hw = j === 0 || j === 4 ? 1 : 2; for (let i = -hw; i <= hw; i++) P.px(x + i, y + j, i < 0 ? ZINK[4] : i === hw ? ZINK[1] : ZINK[3]); }
  P.px(x + 3, y + 2, JARN[3]); P.px(x + 4, y + 3, JARN[3]); P.px(x + 2, y + 2, JARN[1]);
}
// garaget (Äppelvägen 5): lägre längd med egen takbit och en vit vipport med fönsterremsa
function garage(P, x, baseY, gw, roofR, R, spec, s) {
  const wh = 24, wt = baseY - wh, rh = 10;
  liggpanel(P, x, wt, x + gw - 1, baseY - 5, R, s + 5);
  natursten(P, x, x + gw - 1, baseY - 4, baseY - 1, s + 6);
  knut(P, x + gw - 3, wt, baseY - 5);
  (spec.roof === 'tegel' ? tegeltak : plattak)(P, x - 1, x + gw + 2, wt - 2, rh, roofR, s + 6);
  takfot(P, x - 2, x + gw + 3, wt - 1);
  skugga(P, x, x + gw - 1, wt + 1, 3);
  const px = x + 6, pw = gw - 12, py = baseY - 19;
  P.box(px - 1, py - 1, pw + 2, 20, VIT[0]);
  for (let j = 0; j < 19; j++) for (let i = 0; i < pw; i++) P.px(px + i, py + j, j % 5 === 4 ? VIT[1] : j % 5 === 0 ? VIT[4] : i === pw - 1 ? VIT[2] : VIT[3]);
  P.hl(px + 2, py + 6, pw - 4, GLD[3]); P.hl(px + 2, py + 7, pw - 4, GLD[2]);
  for (let i = px + 5; i < px + pw - 3; i += 6) { P.px(i, py + 6, VIT[3]); P.px(i, py + 7, VIT[3]); }
  P.hl(px + (pw >> 1) - 2, py + 14, 4, JARN[2]);
  skugga(P, px, px + pw - 1, py, 2, 0.12);
}
// kontur: en pixel runt siluetten i en mörk ton av grannfärgen (som husen på Landet – aldrig ren svart)
function kontur(P) {
  const W = P.w, HH = P.h, d = P.d, kant = [];
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    if (d[(y * W + x) * 4 + 3]) continue;
    for (const [ax, ay] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + ax, yy = y + ay;
      if (xx < 0 || yy < 0 || xx >= W || yy >= HH || !d[(yy * W + xx) * 4 + 3]) continue;
      kant.push([x, y, mix(mul(P.get(xx, yy), 0.34), SKU, 0.5)]); break;
    }
  }
  for (const [x, y, c] of kant) P.px(x, y, c);
}
// markskugga: band under foten och en kil vid högra gaveln (ljuset uppifrån vänster), bara på tomma pixlar
function markskugga(P, x0, x1, gy, d) {
  const W = P.w, c = 0x14240e, tom = (x, y) => x >= 0 && y >= 0 && x < W && y < P.h && !P.d[(y * W + x) * 4 + 3];
  for (let y = gy - d; y <= gy + 3; y++) for (let x = x0; x <= Math.min(W - 1, x1 + d); x++) {
    const k = x - x1, under = y >= gy && x >= x0 + (y - gy) + 1, kil = k >= 1 && y >= gy - d + k * 2;
    if (!(under || kil) || !tom(x, y)) continue;
    const rand = y === gy + 3 || (kil && y < gy - d + k * 2 + 2);
    if (!rand || bayer(x, y) < 0.5) P.px(x, y, c, 0.32);
  }
}

function paintVilla(b, night, opts = {}) {
  const spec = SPEC[b.id] || SPEC.v_hus1, box = artBox(b), top = box.y, base = baseOf(b);
  const CW = b.w + 2 * O, CH = base + 4 - top, P = new Pix(CW, CH), s = seedOf(b.id);
  const baseY = base - top, L = O, W = b.w;
  const lit = [], lamps = [];
  const gw = spec.garage ? 40 : 0, hw = W - gw;                 // huset (utan garaget) till vänster
  const wh = 34, rh = spec.form === 'gavel' ? 26 : 22, wallTop = baseY - wh;
  const R = ramp(spec.wall);
  const roofR = spec.roof === 'tegel' ? (spec.roofCol ? ramp(spec.roofCol) : TAKR) : ramp(mix(spec.roofCol || 0x3e4250, 0xa8b0bc, 0.22));   // plåten lite ljusare än förr, så falsarna syns
  const xr = L + hw - 1;
  // ---- panelen, vattbrädan, grunden, knutarna ----
  liggpanel(P, L, wallTop, xr, baseY - 7, R, s);
  P.hl(L - 1, baseY - 6, hw + 2, VIT[4]); P.hl(L - 1, baseY - 5, hw + 2, VIT[1]);
  natursten(P, L, xr, baseY - 4, baseY - 1, s + 1);
  knut(P, L, wallTop, baseY - 7); knut(P, xr - 2, wallTop, baseY - 7);
  // ---- taket ----
  const cx = L + (hw >> 1);
  if (spec.form === 'gavel') {
    // gaveln mot gatan: stående panel, vita vindskivor och takets kant utanför, vindsfönster, skorsten bakom
    const ridge = wallTop - rh;
    chimneyBehind();
    for (let y = wallTop - 1; y >= ridge; y--) {
      const t = (wallTop - 1 - y) / (rh - 1), half = Math.round(((hw >> 1) + 3) * (1 - t));
      for (let x = cx - half; x <= cx + half; x++) {
        const d = half - Math.abs(x - cx);
        if (d < 2) P.px(x, y, d === 0 ? (x < cx ? roofR[4] : roofR[1]) : roofR[2]);          // takets kant
        else if (d < 4) P.px(x, y, x < cx ? (d === 2 ? VIT[4] : VIT[3]) : (d === 2 ? VIT[1] : VIT[2]));   // vindskivorna
        else P.px(x, y, lock(R, L, x));
      }
    }
    P.hl(cx - 1, ridge - 1, 3, VIT[4]); P.px(cx, ridge - 2, VIT[3]);
    takfot(P, L - 3, xr + 3, wallTop);
    skugga(P, L, xr, wallTop + 2, 3);
    skugga(P, cx - (hw >> 1) + 4, cx + (hw >> 1) - 4, wallTop - 1, 1, 0.2);
    fonster(P, cx - 4, wallTop - 15, 9, 9, { krona: false }, night, lit);
  } else {
    const rt = wallTop - rh;
    chimneyBehind();
    (spec.roof === 'tegel' ? tegeltak : plattak)(P, L - 4, xr + 4, wallTop - 2, rh - 1, roofR, s);
    takfot(P, L - 5, xr + 5, wallTop - 1);
    skugga(P, L, xr, wallTop + 1, 3);
    if (spec.kupa) dormer(P, cx + (spec.garage ? 0 : 16), rt, rh, R, roofR, night, lit, s);
    if (opts.snow) for (let i = -4; i <= hw + 4; i++) { P.px(L + i, rt + 1, 0xf6f8ff); P.px(L + i, rt + 2, 0xe6ecfa); if (hash(i, 9, s) > 0.5) P.px(L + i, rt + 3, 0xf6f8ff); }
  }
  function chimneyBehind() {
    if (spec.form === 'gavel') skorsten(P, cx + 9, wallTop - rh + 4, 7, 10);
    else skorsten(P, L + Math.round(hw * spec.chimney), wallTop - rh - 6, 7, 10);
  }
  // stupröret vid högra knuten och regntunnan under
  stupror(P, xr + 1, wallTop + 1, baseY - 12);
  if (!spec.garage && hash(s, 2, 9) > 0.35) tunna(P, xr - 9, baseY);
  // ---- fönster, dörr, skärmtak, trappa ----
  const dc = Math.round((b.door.x0 + b.door.x1) / 2 - b.x + O), dw = 14, dh = 19;
  const lada = spec.box ? [BLOMMOR.rod, BLOMMOR.rosa, BLOMMOR.gul, BLOMMOR.lila][s % 4] : null;
  const wy = wallTop + 7, ww = 13, whh = 13;
  const wins = [dc - (dw >> 1) - 25 - 2, dc + (dw >> 1) + 12];
  const extraL = wins[0] - 28, extraR = wins[1] + 28;
  if (extraL - 3 > L + 4) wins.push(extraL);
  if (extraR + ww + 3 < xr - 3) wins.push(extraR);
  for (const wx of wins) {
    if (wx - 3 <= L + 3 || wx + ww + 3 >= xr - 3) continue;
    fonster(P, wx, wy, ww, whh, { gardin: spec.curtain, lada, kruka: lada ? null : [0xe04848, 0xf06aa0, 0xf0c030][(wx + s) % 3] }, night, lit);
  }
  if (hash(s, 4, 9) > 0.5 && wins[0] - 12 > L + 4) klatterros(P, wins[0] - 11, wy - 2, baseY - 8, s);
  door(P, dc - (dw >> 1), baseY - dh - 4, dw, dh, spec.door, night, lit);
  skarmtak(P, dc, baseY - dh - 9, dw + 10, roofR);
  trappa(P, dc, baseY, dw);
  kruka(P, dc - (dw >> 1) - 10, baseY - 1, [0xe04848, 0xf06aa0, 0xf0c030][s % 3]); kruka(P, dc + (dw >> 1) + 6, baseY - 1, [0xf0c030, 0xe04848, 0x9a5ad8][s % 3]);
  lykta(P, dc + (dw >> 1) + 5, baseY - dh - 1, night, lit, lamps);
  numberPlate(P, dc - (dw >> 1) - 5 - textW(SMALL, spec.num), baseY - dh, spec.num);
  if (gw) garage(P, L + hw, baseY, gw, roofR, R, spec, s);
  if (spec.dish) dish(P, xr - 12, wallTop - 6);
  kontur(P);
  markskugga(P, L - 1, L + hw + gw - 1, baseY, Math.min(O - 2, 6));
  META[b.id] = { lit: lit.map(([x, y, w, h]) => [x + b.x - O, y + top, w, h]), lamps: lamps.map(([x, y]) => [x + b.x - O, y + top]) };
  return P.flush();
}
function glow(ctx, b, st) {
  const m = META[b.id], k = clamp((st.env?.dark ?? (st.night ? 0.5 : 0)) / 0.5, 0, 1);
  if (!m || k <= 0 || !m.lit.length) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, w, h] of m.lit) {
    ctx.fillStyle = rgba(0xffc870, 0.34 * k); ctx.fillRect(x, y, w, h);
    ctx.fillStyle = rgba(0xff9a40, 0.1 * k); ctx.fillRect(x - 2, y - 1, w + 4, h + 4);
  }
  for (const [x, y] of m.lamps) { ctx.fillStyle = rgba(0xffd080, 0.22 * k); ctx.fillRect(x - 6, y - 4, 13, 11); ctx.fillStyle = rgba(0xffe8a0, 0.5 * k); ctx.fillRect(x - 1, y - 1, 3, 4); }
  ctx.globalCompositeOperation = 'source-over';
}

const art = { paint: paintVilla, glow };
export const BUILDING_ART = Object.fromEntries(Object.keys(SPEC).map((k) => [k, art]));
BUILDING_ART.v_hus8 = skolaArt({ ramp, skugga, skorsten, plattak, takfot, stupror, fonster, door, trappa, lykta, kontur, markskugga });   // 🏫 (egen målare med villornas pennor)
export const _SPEC = SPEC;
export const _meta = (id) => META[id] || null;   // (för testerna)
