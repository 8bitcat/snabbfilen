// FOODTRUCKEN – passet i luckan (eget företag, game.js TRUCK_*, js/core/foretag.js). Man står inne i
// trucken och ser ut genom den uppfällda luckan: platsen där trucken står (parken med fontänen,
// Tjurtorget i downtown, parkeringen i förorten) syns utanför. Kunderna ställer sig vid luckan och
// beställer (bubblan: rätterna + tålamodet). Man lagar vid stationerna inne i trucken – korvgrillen,
// stora grillen (hamburgare), tacobaren, glassfrysen och dryckeskylen (de man har uppgraderat till) –
// det färdiga hamnar på hyllan i luckan. Klicka på det på hyllan och sedan på kunden. Rätt = kunden
// betalar (priset efter priserna man valt), fel = det åker i soporna. Tröttnar kunden går hen arg.
// Det man säljer går direkt till en (g.truckPass) – passet är 4 timmar (75 s).
//   makeJobbTruck(A, { onDone })  onDone({ sald: [rätt-id], fel, arga, ok })
import { Pix, SMALL, BIG, ctxText, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { drawPerson, makeLookRich } from '../core/people.js';
import { openModal, closeModal } from '../core/ui.js';
import { play } from '../core/sound.js';
import { TRUCK_MENY, TRUCK_PRISER, truckRattOf, fmt } from '../game.js';
import { drawShiftHud, drawTimeUp, makePops } from './shift.js';
import { $t } from '../core/i18n.js';
import { markVerktyg } from '../landet/karta.js';
import { propKit } from '../city/props.js';

const FW = 384, FH = 216;
export const TRUCK_DUR = 75;
const OUT_Y = 140;          // luckans underkant (hyllan)
const SHELF = { y0: 140, y1: 152 };
const SLOTS = [52, 112, 172, 232, 292];          // platser på hyllan (mitt)
const BIN = { x0: 330, x1: 360 };                // soptunnan längst till höger på hyllan
const SPOTS = [92, 192, 292];                    // där kunderna står vid luckan
const FEET = 152;                                // kundernas fötter (dolda bakom disken – huvud och överkropp syns)
const BENCH_Y = 162;
// stationerna inne i trucken (rätt-id, x-intervall)
const STATIONS = [
  { id: 'korv', x0: 6, x1: 82, namn: $t('KORVGRILL') },
  { id: 'burgare', x0: 86, x1: 164, namn: $t('STORA GRILLEN') },
  { id: 'taco', x0: 168, x1: 236, namn: $t('TACOBAR') },
  { id: 'glass', x0: 240, x1: 306, namn: $t('GLASSFRYS') },
  { id: 'dricka', x0: 310, x1: 378, namn: $t('DRYCKESKYL') },
];

// ---------------------------------------------------------------- bilderna på rätterna (12×12)
const ICON = new Map();
export function truckIcon(id) {
  if (ICON.has(id)) return ICON.get(id);
  const P = new Pix(12, 12);
  const o = 0x2a1e1a;
  if (id === 'korv') {
    for (let x = 1; x < 11; x++) { P.px(x, 7, 0xd8a050); P.px(x, 8, 0xc08838); P.px(x, 9, 0x9a6828); }
    for (let x = 2; x < 10; x++) { P.px(x, 5, 0xb8402a); P.px(x, 6, 0x8a2a1a); }
    P.px(1, 6, 0xb8402a); P.px(10, 6, 0xb8402a);
    for (let x = 2; x < 10; x += 2) { P.px(x, 4, 0xf0d030); P.px(x + 1, 5, 0xf0d030); }
    P.px(0, 7, o); P.px(11, 7, o); for (let x = 1; x < 11; x++) P.px(x, 10, o);
  } else if (id === 'burgare') {
    for (let x = 2; x < 10; x++) P.px(x, 2, 0xd8902a);
    for (let x = 1; x < 11; x++) { P.px(x, 3, 0xe8a040); P.px(x, 4, 0xc8802a); }
    P.px(3, 3, 0xfff0c0); P.px(6, 2, 0xfff0c0); P.px(8, 3, 0xfff0c0);
    for (let x = 0; x < 12; x++) P.px(x, 5, x % 2 ? 0x4aa83a : 0x6ac84a);
    for (let x = 1; x < 11; x++) P.px(x, 6, 0xf0c030);
    for (let x = 1; x < 11; x++) { P.px(x, 7, 0x6a3a1e); P.px(x, 8, 0x4a2814); }
    for (let x = 1; x < 11; x++) P.px(x, 9, 0xd8902a); for (let x = 2; x < 10; x++) P.px(x, 10, o);
  } else if (id === 'taco') {
    for (let y = 3; y < 11; y++) for (let x = 1; x < 11; x++) { const d = Math.hypot(x - 5.5, (y - 10) * 1.2); if (d < 6 && d > 4.2) P.px(x, y, y < 6 ? 0xf0c048 : 0xd8a030); }
    for (let x = 3; x < 9; x++) { P.px(x, 5, 0x5ab83a); P.px(x, 6, 0x8a4a2a); }
    P.px(4, 4, 0xd8302a); P.px(7, 4, 0xd8302a); P.px(5, 5, 0xf0e0a0);
  } else if (id === 'glass') {
    for (let y = 1; y < 6; y++) for (let x = 2; x < 10; x++) if (Math.hypot(x - 5.5, y - 4) < 4) P.px(x, y, y < 3 ? 0xffd0e0 : 0xf08ab0);
    P.px(5, 0, 0xd8202a); P.px(6, 0, 0xd8202a);
    for (let y = 6; y < 12; y++) { const w = Math.max(0, 4 - ((y - 6) * 0.7) | 0); for (let x = 6 - w; x < 6 + w; x++) P.px(x, y, (x + y) % 3 ? 0xd8a050 : 0xa87028); }
  } else if (id === 'dricka') {
    for (let y = 3; y < 12; y++) { const w = y < 10 ? 4 : 3; for (let x = 6 - w; x < 6 + w; x++) P.px(x, y, (y === 6 || y === 7) ? 0xf4f1ea : 0xd8302a); }
    for (let x = 1; x < 11; x++) P.px(x, 2, 0xf4f1ea); P.px(8, 0, 0x3a7bd5); P.px(7, 1, 0x3a7bd5);
  }
  const cv = P.flush();
  ICON.set(id, cv);
  return cv;
}

// ---------------------------------------------------------------- utsikten genom luckan
// Parken målas som Landet (js/landet/karta.js markVerktyg): stadens parkgräs med strån och blommor, en
// grusgång till fontänen, stadens träd/bänk/lykta (propKit) och folk i bakgrunden. Allt målas EN gång per
// plats och ljusläge och cachas; truckens ram (markisen, stolparna, disken med stationerna) målas för sig
// en gång och läggs ovanpå.
const BG = new Map();
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// tonramp med Bayer-övergång mellan stegen (som Landets deko.js)
function tone(pal, v, x, y) {
  const f = clamp01(v) * 0.999 * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
const ST = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];   // rostfritt (Landets STAL)
const JR = [0x101216, 0x1e2228, 0x30363e, 0x4a525c, 0x6e7884];   // gjutjärn och skåpen
const STEN = [0x4c4840, 0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const BLAD = [0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
const LACK = [0x4a4438, 0x8a8274, 0xb4ac9a, 0xd8d0bc, 0xece4d0, 0xfff8ec];   // truckens gräddvita lack
const EMALJ = [0x8a8478, 0xb8b0a0, 0xdcd4c4, 0xf0e8d8, 0xfff8ec];

// ---- stadsparken (plats 'parken')
const HOR = 60, FX = 242, FY = 95;                 // horisonten och fontänens mitt
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp01(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)); };
const STIGAR = [
  [[[118, 142], [146, 124], [182, 110], [212, 101]], 6.5],            // från luckan upp till fontänen
  [[[206, 93], [164, 86], [104, 79], [40, 75], [-4, 73]], 4.5],       // västerut bakom bänken
  [[[280, 93], [326, 85], [390, 80]], 4.5],                           // österut
];
function paintPark(P, kvall) {
  const M = markVerktyg;
  M.use(P);
  const { put, shade, vnoise } = M;
  const lit = [];                                  // fönster som tänds på kvällen (läggs efter mörkret)
  // himlen: fem platta band med Bayer-kant
  const SKY = [0x5a9edc, 0x6aaae2, 0x80b8e8, 0x9cc8ee, 0xbcdaf2];
  for (let y = 0; y < HOR; y++) for (let x = 0; x < FW; x++) put(x, y, SKY[Math.max(0, Math.min(4, Math.floor((y / HOR) * 5 + (bayer(x, y) - 0.5) * 0.4)))]);
  // moln: runda bollar, ljus ovansida, platt skuggad undersida
  for (const [cx, cy, w] of [[66, 30, 26], [292, 24, 34], [190, 40, 14]]) {
    const balls = [[-w * 0.55, 2, w * 0.38], [0, -2, w * 0.5], [w * 0.5, 1, w * 0.36], [w * 0.2, -4, w * 0.3]];
    for (let y = cy - 16; y < cy + 6; y++) for (let x = cx - w - 4; x < cx + w + 4; x++) {
      let best = 9, by = 0;
      for (const [bx, bby, r] of balls) { const t = Math.hypot((x - cx - bx) / r, (y - cy - bby) / (r * 0.62)); if (t < best) { best = t; by = (y - cy - bby) / (r * 0.62) + (x - cx - bx) / r * 0.4; } }
      if (best >= 1 || y > cy + 4) continue;
      put(x, y, y >= cy + 3 ? 0xc8d8ea : by < -0.35 ? 0xfff8ec : by < 0.3 ? 0xeef2f6 : 0xd8e4f0);
    }
  }
  // Pixelstaden långt bort: blåa hus i diset ovanför trädraden
  for (let i = 0, x = -4; x < FW; i++) {
    const w = 14 + Math.round(hash(i, 1, 801) * 22), h = (i % 4 === 2 ? 26 : 8) + Math.round(hash(i, 2, 801) * 14), top = HOR - 4 - h;
    for (let y = top; y < HOR; y++) for (let xx = x; xx < x + w; xx++) {
      const lx = xx - x, ly = y - top;
      let c = lx < 2 ? 0xc2d4e4 : lx > w - 5 ? 0x9ab4cc : 0xaec4d8;
      if (ly === 0) c = 0xd0dcea;
      else if (ly > 2 && ly % 4 === 2 && lx % 4 === 2 && lx > 1 && lx < w - 2) { c = 0x8aa2bc; if (kvall && hash(xx, y, 802) > 0.55) lit.push([xx, y]); }
      put(xx, y, c);
    }
    if (i % 4 === 2) for (let y = top - 6; y < top; y++) put(x + (w >> 1), y, 0x9ab4cc);    // antennen
    x += w + 1 + Math.round(hash(i, 3, 801) * 6);
  }
  // trädraden längst bort: runda kronor i diset, mörk kant nere till höger
  const FT = [0x3e6a4e, 0x4e7c58, 0x62905e, 0x7aa46c];
  for (let k = 0, x = -6; x < FW + 8; k++) {
    const r = 5 + hash(k, 1, 803) * 4, cy = HOR - 6 + hash(k, 2, 803) * 3;
    for (let y = Math.floor(cy - r); y <= HOR + 2; y++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) {
      const dx = (xx + 0.5 - x) / r, dy = (y + 0.5 - cy) / r, t = Math.hypot(dx, dy);
      if (t >= 1 && y < cy) continue;
      if (y >= cy && Math.abs(dx) >= 1) continue;
      const l = -dx * 0.5 - dy * 0.9;
      put(xx, y, t > 0.84 && dx + dy > 0.2 ? FT[0] : l > 0.45 ? FT[3] : l > 0 ? FT[2] : FT[1]);
    }
    x += 7 + hash(k, 3, 803) * 5;
  }
  // gräsmattan: stadens parkgräs (Landets grassPx) med klippta ränder, disig mot horisonten
  const sD = (x, y) => {
    let d = 99;
    for (const [pts, w] of STIGAR) for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, segD(x, y, pts[i], pts[i + 1]) - w);
    d = Math.min(d, (Math.hypot((x - FX) / 44, (y - FY - 4) / 12) - 1) * 11);
    return d + (vnoise(x, y, 4, 880) - 0.5) * 1.8;
  };
  const Y1 = SHELF.y0 + 2;
  const stig = new Uint8Array(FW * Y1);
  for (let y = HOR; y < Y1; y++) for (let x = 0; x < FW; x++) {
    const s = sD(x, y) < 0;
    stig[y * FW + x] = s ? 1 : 0;
    if (s) { put(x, y, M.rampPx(x, y, M.SAND, 830, 0.04, 0.5)); continue; }
    const rand = Math.floor((x + y * 0.6) / 18) & 1;
    let c = M.grassPx(x, y, rand ? 0.05 : -0.02, 0, 0.7);
    if (y < HOR + 12) c = mix(c, 0x8cb4a0, (1 - (y - HOR) / 12) * 0.32);
    put(x, y, c);
  }
  const isS = (x, y) => x >= 0 && x < FW && y >= HOR && y < Y1 && stig[y * FW + x] === 1;
  for (let x = 0; x < FW; x++) { shade(x, HOR, 0.78); if (bayer(x, 0) < 0.5) shade(x, HOR + 1, 0.88); }   // trädradens skugga
  // gångens kanter: gräset står högre (ljus kant ovanför, skugga in på gruset nedanför) och småsten
  for (let y = HOR + 1; y < Y1 - 1; y++) for (let x = 1; x < FW - 1; x++) {
    if (isS(x, y)) {
      if (!isS(x, y - 1)) { shade(x, y, 0.8); if (hash(x, y, 831) > 0.6) shade(x, y + 1, 0.9); }
      else if (hash(x, y, 832) > 0.985) { put(x, y, [0xe8dcc0, 0xd4c4a4, 0xa89478][(hash(x, y, 833) * 3) | 0]); shade(x, y + 1, 0.82); }
    } else if (isS(x, y + 1)) { put(x, y, M.GR[hash(x, y, 834) > 0.5 ? 1 : 0]); if (hash(x, y, 835) > 0.6) put(x, y - 1, M.GR[2]); }
    else if (isS(x, y - 1)) { if (hash(x, y, 836) > 0.3) put(x, y, M.GR[hash(x, y, 837) > 0.5 ? 5 : 4]); }
  }
  // strån, klöver och blommor i gräset (som Landets paintGrassDeko, glesare i fjärran)
  for (let y = HOR + 6; y < Y1; y++) for (let x = 2; x < FW - 2; x++) {
    if (isS(x, y) || isS(x, y - 1) || isS(x, y - 2)) continue;
    const h = hash(x, y, 840);
    if (h > 0.9 - (y - HOR) * 0.001) {
      const lean = hash(x, y, 841) < 0.3 ? -1 : hash(x, y, 841) > 0.7 ? 1 : 0;
      put(x, y, M.GR[1]); put(x, y - 1, M.GR[3]);
      if (hash(x, y, 842) > 0.4) put(x + lean, y - 2, M.GR[hash(x, y, 843) > 0.6 ? 5 : 4]);
    } else if (h < 0.004 && vnoise(x, y, 30, 844) > 0.45) {
      const q = hash(x, y, 845);
      if (q < 0.4) { put(x, y + 1, 0x3e7a34); put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); }   // prästkrage
      else if (q < 0.65) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }                                                                 // maskros
      else if (q < 0.8) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }                                                                  // blåklocka
      else { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }                                                                               // rödklöver
    } else if (h > 0.0045 && h < 0.0062 && y > HOR + 14) M.tuft(x, y, 846, hash(x, y, 847) > 0.6);
  }
  // rabatten nere till vänster: mylla med tulpaner och en stenkant
  const RX = 34, RY = 123;
  M.ellipse(RX + 2, RY + 3, 21, 7, (x, y) => shade(x, y, 0.78));
  M.ellipse(RX, RY, 20, 6.5, (x, y, t) => {
    if (t > 0.82) { const l = -(x - RX) / 20 - (y - RY) / 6.5; put(x, y, l > 0.4 ? STEN[4] : l > -0.3 ? STEN[3] : STEN[1]); return; }
    put(x, y, M.rampPx(x, y, M.EARTH, 850, -0.1, 0.4));
  });
  for (let k = 0; k < 26; k++) {
    const x = RX - 15 + (k % 9) * 3.6 + (((k / 9) | 0) & 1) * 1.8, y = RY - 3 + ((k / 9) | 0) * 3;
    const col = [[0xd8342c, 0xa82420], [0xf6d23a, 0xc49a22], [0xf08ab0, 0xc85a88]][((k / 9) | 0) % 3];
    put(x, y + 1, 0x3e7a34); put(x, y, col[1]); put(x, y - 1, col[0]); put(x + 1, y - 1, col[1]); put(x + 1, y, 0x2e6a3a);
  }
  // buskar längs bakkanten: runda, ljus uppe till vänster, mörk kant, skugga
  for (const [bx, by, r] of [[84, 72, 8], [96, 74, 6], [228, 72, 7], [326, 76, 6]]) {
    M.ellipse(bx + 2, by + 1, r + 1, 2.4, (x, y) => shade(x, y, 0.72));
    M.ellipse(bx, by - r * 0.55, r, r * 0.65, (x, y, t) => {
      const l = -((x + 0.5 - bx) / r) * 0.5 - ((y + 0.5 - (by - r * 0.55)) / (r * 0.65)) * 0.8;
      put(x, y, t > 0.86 && l < 0.1 ? BLAD[0] : l > 0.5 ? BLAD[4] : l > 0.05 ? BLAD[3] : l > -0.45 ? BLAD[2] : BLAD[1]);
    });
  }
  // fontänen: stenkar med vatten, pelare med skål och strålar
  M.ellipse(FX + 5, FY + 6, 28, 7.5, (x, y) => shade(x, y, 0.72));
  const RXB = 26, RYB = 8;
  for (let x = FX - RXB; x <= FX + RXB; x++) {                                        // karets framsida
    const dx = (x + 0.5 - FX) / RXB, yE = Math.round(FY + RYB * Math.sqrt(Math.max(0, 1 - dx * dx)));
    for (let j = 0; j < 5; j++) {
      let c = j === 4 ? STEN[0] : dx < -0.45 ? STEN[3] : dx < 0.35 ? STEN[2] : STEN[1];
      if (j === 0) c = dx < 0.35 ? STEN[4] : STEN[3];
      else if (j < 4 && ((x - FX + (j > 1 ? 4 : 0) + 64) % 8 === 0)) c = STEN[0];
      else if (j === 2) c = mul(c, 0.92);
      put(x, yE + j, c);
    }
  }
  M.ellipse(FX, FY, RXB, RYB, (x, y, t) => {
    const dx = (x + 0.5 - FX) / RXB, dy = (y + 0.5 - FY) / RYB, inner = Math.hypot((x + 0.5 - FX) / (RXB - 3), (y + 0.5 - FY) / (RYB - 2));
    if (inner >= 1) { const l = -dx * 0.5 - dy * 0.8; put(x, y, l > 0.3 ? STEN[4] : l > -0.2 ? STEN[3] : STEN[2]); return; }
    // vattnet: platt med skugga under bortre kanten, krusningar och glitter
    let c = M.WAT[2];
    if (dy < -0.5 && inner > 0.62) c = M.WAT[1];
    else if (Math.abs(Math.hypot(dx * 2.4, dy * 1.4) - 0.9) < 0.12 && hash(x >> 1, y, 860) > 0.3) c = M.WAT[3];
    else if (hash(x >> 2, y, 861) > 0.86 && (x & 3) < 3) c = M.WAT[4];
    if (x > FX + 3 && x < FX + 9 && y < FY + 2 && y > FY - 3) c = M.WAT[1];          // pelarens skugga
    if (hash(x, y, 862) > 0.985) c = M.WAT[5];
    put(x, y, c);
  });
  for (let y = FY - 12; y <= FY + 1; y++) for (let i = 0; i < 7; i++) put(FX - 3 + i, y, y === FY + 1 ? STEN[0] : [STEN[4], STEN[3], STEN[2], STEN[2], STEN[2], STEN[1], STEN[0]][i]);
  for (let i = -1; i < 8; i++) put(FX - 3 + i, FY, i < 1 ? STEN[3] : i > 5 ? STEN[0] : STEN[2]);   // foten
  M.ellipse(FX, FY - 13, 10, 3, (x, y, t) => {                                        // övre skålen
    const dy = (y + 0.5 - (FY - 13)) / 3, dx = (x + 0.5 - FX) / 10;
    put(x, y, t < 0.62 ? (dy < 0 ? M.WAT[3] : M.WAT[4]) : dy > 0.2 ? (dx < 0 ? STEN[2] : STEN[1]) : dx < 0.2 ? STEN[4] : STEN[3]);
  });
  for (let x = FX - 9; x <= FX + 9; x++) put(x, FY - 10, Math.abs(x - FX) > 6 ? STEN[0] : STEN[1]);
  for (const sx of [FX - 10, FX + 10]) for (let y = FY - 12; y <= FY + 2; y++) put(sx, y, (y + sx) & 1 ? M.WAT[4] : M.WAT[5]);
  for (const sx of [FX - 11, FX + 11]) { put(sx, FY + 2, 0xeaf8ff); put(sx + (sx < FX ? -1 : 1), FY + 1, M.WAT[5]); }
  for (let y = FY - 24; y < FY - 13; y++) { put(FX, y, y & 1 ? 0xeaf8ff : M.WAT[4]); if (y > FY - 20) put(FX - 1, y, M.WAT[5]); }
  for (const [dx, dy] of [[-3, -24], [-2, -26], [2, -25], [3, -23], [-1, -27], [1, -27], [-4, -21], [4, -21]]) put(FX + dx, FY + dy, (dx + dy) & 1 ? 0xeaf8ff : M.WAT[4]);
  const cv = P.flush();
  // stadens träd, bänk, lykta och papperskorg (propKit) och folk i parken – y-sorterade efter fötterna
  const ctx = cv.getContext('2d'), K = propKit();
  const folk = [[66, 80, 'right', 2], [136, 92, 'right', 0], [154, 92, 'left', 0], [336, 88, 'left', 1]].map(([x, y, dir, fr]) => ({ y, draw: () => drawPerson(ctx, x, y, makeLookRich(), dir, fr) }));
  const saker = [
    { y: 80, draw: () => K.tree(ctx, 'lind', 30, 80) },
    { y: 70, draw: () => K.tree(ctx, 'bjork', 118, 70) },
    { y: 72, draw: () => K.tree(ctx, 'lonn', 300, 72) },
    { y: 80, draw: () => K.tree(ctx, 'lind', 364, 80) },
    { y: 74, draw: () => K.bench(ctx, 108, 74, false) },
    { y: 86, draw: () => K.lamp(ctx, 200, 86, 1) },
    { y: 90, draw: () => K.bin(ctx, 290, 90) },
    ...folk,
  ].sort((a, b) => a.y - b.y);
  for (const s of saker) s.draw();
  if (kvall) {
    ctx.fillStyle = 'rgba(40,56,104,.36)'; ctx.fillRect(0, 0, FW, FH);
    ctx.fillStyle = '#f8d878'; for (const [x, y] of lit) ctx.fillRect(x, y, 1, 1);
    K.lampGlow(ctx, 200, 86, 0.9, 1); K.lampLit(ctx, 200, 86, 1);
  }
  return cv;
}

// ---- downtown (Tjurtorget) och förorten (parkeringen)
function paintStad(P, plats, kvall) {
  const sky = (top, bot) => { for (let y = 0; y < 70; y++) for (let x = 0; x < FW; x++) P.px(x, y, mix(top, bot, y / 70)); };
  if (plats === 'downtown') {
    sky(0x7ab0e0, 0xc8e0f4);
    // höga hus med fönsterrutor
    for (let i = 0, x = -10; x < FW; i++) {
      const w = 40 + hash(i, 1, 9) * 34, h = 60 + hash(i, 2, 9) * 50, top = 96 - h, glas = hash(i, 3, 9) > 0.5;
      const base = glas ? mix(0x5a7a9a, 0x8aa8c8, hash(i, 4, 9)) : mix(0x9a948a, 0xc8c0b0, hash(i, 4, 9));
      for (let y = Math.max(0, Math.round(top)); y < 96; y++) for (let xx = Math.round(x); xx < x + w; xx++) {
        const win = glas ? ((xx - x) % 6 < 4 && (y - top) % 7 < 5) : ((xx - x) % 8 > 2 && (xx - x) % 8 < 6 && (y - top) % 9 > 2 && (y - top) % 9 < 7);
        P.px(xx, y, win ? (kvall && hash(xx >> 2, y >> 3, i) > 0.6 ? 0xf8d878 : mul(base, glas ? 1.25 : 0.7)) : base);
      }
      x += w + 4;
    }
    // torgets plattor
    for (let y = 96; y < FH; y++) for (let x = 0; x < FW; x++) P.px(x, y, ((x + (y >> 3 & 1) * 6) % 12 === 0 || y % 8 === 0) ? 0xb8b0a0 : mix(0xd8d0c0, 0xc8c0b0, hash(x >> 3, y >> 3, 3)));
    // tjuren på sin sockel
    const bx = 250;
    P.rect(bx - 18, 92, 36, 10, 0x6a6a72); P.hl(bx - 18, 92, 36, 0x8a8a92);
    for (let y = 72; y < 92; y++) for (let x = bx - 20; x < bx + 20; x++) { const body = Math.hypot((x - bx) / 15, (y - 82) / 7) < 1, head = Math.hypot((x - bx - 15) / 6, (y - 77) / 5) < 1, leg = (y > 86 && [bx - 12, bx - 6, bx + 6, bx + 11].some((lx) => Math.abs(x - lx) < 2)); if (body || head || leg) P.px(x, y, mix(0x6a4a2a, 0x9a6a3a, (y - 72) / 20 + hash(x, y, 4) * 0.2)); }
    P.px(bx + 19, 72, 0xe8d8a0); P.px(bx + 20, 71, 0xe8d8a0); P.px(bx + 12, 72, 0xe8d8a0); P.px(bx + 11, 71, 0xe8d8a0);
    // kaffevagnen långt bort
    P.rect(60, 84, 22, 10, 0x2a6a4a); P.rect(58, 80, 26, 4, 0xf0e8d0); P.px(62, 95, 0x1a1a1e); P.px(78, 95, 0x1a1a1e);
  } else {
    sky(0x9aa8b8, 0xd0d8e0);
    // betonghus med balkonger
    for (let i = 0, x = -6; x < FW; i++) {
      const w = 70 + hash(i, 1, 5) * 30, h = 50 + hash(i, 2, 5) * 30, top = 92 - h;
      for (let y = Math.round(top); y < 92; y++) for (let xx = Math.round(x); xx < x + w; xx++) {
        const r = (y - top) % 10, c = (xx - x) % 14;
        let col = mix(0x9a9a92, 0xb8b4a8, hash(i, 3, 5));
        if (r > 2 && r < 7 && c > 3 && c < 11) col = kvall && hash(xx >> 2, y >> 2, i) > 0.55 ? 0xf8d070 : 0x4a5a6a;
        if (r === 8) col = mul(col, 0.8);
        P.px(xx, y, col);
      }
      x += w + 8;
    }
    // asfalt med p-rutor och en parkerad bil
    for (let y = 92; y < FH; y++) for (let x = 0; x < FW; x++) P.px(x, y, mix(0x4a4a50, 0x5a5a62, hash(x >> 1, y >> 1, 7)));
    for (let x = 20; x < FW; x += 52) for (let y = 96; y < 128; y++) P.px(x, y, 0xd8d8d0);
    P.rect(130, 98, 34, 12, 0x3a7bd5); P.rect(136, 92, 22, 7, 0x3a7bd5); P.rect(138, 93, 18, 5, 0x9ac8e8); P.rect(132, 110, 6, 4, 0x1a1a1e); P.rect(156, 110, 6, 4, 0x1a1a1e);
    // graffiti på en mur
    P.rect(300, 76, 84, 18, 0x8a8a84);
    [[0xd8302a, 304], [0xf0c030, 324], [0x3ab8a8, 344], [0xc65fa0, 362]].forEach(([c, x]) => { for (let k = 0; k < 14; k++) P.px(x + k, 82 + Math.round(Math.sin(k / 2) * 3), c); });
  }
  if (kvall) for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) P.px(x, y, 0x283868, 0.32);
  return P.flush();
}

// ---- trucken runt luckan: markisen, stolparna, hyllan, väggen och disken med stationerna (samma överallt)
let RAM = null;
function paintRam() {
  if (RAM) return RAM;
  const P = new Pix(FW, FH);
  // markisen: röda och vita våder med veck, kappan med rundade flikar och skugga ut över utsikten
  const MR = [0x6a1820, 0x9a242c, 0xc82e36, 0xe0484c], MV = [0xa8a090, 0xd0c8b8, 0xece4d4, 0xfff8ec];
  for (let x = 0; x < FW; x++) {
    const pal = ((x >> 4) & 1) ? MR : MV, lx = x & 15;
    for (let y = 0; y < 16; y++) P.px(x, y, pal[lx === 0 ? 3 : lx === 15 ? 1 : y < 2 ? 1 : 2]);
    const d = Math.round(Math.sqrt(Math.max(0, 1 - ((lx - 7.5) / 8) ** 2)) * 5);
    for (let j = 0; j < d; j++) P.px(x, 16 + j, j === d - 1 ? pal[0] : lx < 3 ? pal[3] : lx > 12 ? pal[1] : pal[2]);
    for (let j = 0; j < 3; j++) if (j < 2 || bayer(x, j) < 0.5) P.px(x, 16 + d + j, 0x0a0c18, 0.26 - j * 0.06);
  }
  P.hl(0, 15, FW, 0x4a1418, 0.5);
  // stolparna: lackad plåt, falsen in mot luckan, nitar
  for (let y = 16; y < SHELF.y0; y++) {
    for (let x = 0; x < 14; x++) P.px(x, y, x === 0 ? LACK[5] : x < 10 ? LACK[4] : x < 12 ? LACK[2] : x === 12 ? LACK[1] : LACK[0]);
    for (let x = FW - 14; x < FW; x++) { const i = x - (FW - 14); P.px(x, y, i === 0 ? LACK[0] : i < 3 ? LACK[5] : i < 13 ? LACK[4] : LACK[3]); }
  }
  for (let y = 28; y < SHELF.y0; y += 22) for (const x of [5, FW - 6]) { P.px(x, y, LACK[2]); P.px(x - 1, y - 1, LACK[5]); P.px(x + 1, y + 1, LACK[3]); }
  // hyllan i luckan: rostfri, ovansidan speglar himlen i snedränder, rundad framkant
  for (let x = 0; x < FW; x++) for (let y = SHELF.y0; y < SHELF.y1; y++) {
    const j = y - SHELF.y0;
    let c;
    if (j === 0) c = ST[4];
    else if (j < 5) c = ((x + j * 3) % 46 < 4 || (x + j * 3) % 46 === 9) ? ST[4] : j === 4 ? ST[2] : ST[3];
    else if (j === 5) c = ST[4];
    else if (j < 10) c = (hash(x >> 4, j, 870) > 0.75 && j === 7) ? ST[3] : ST[2];
    else if (j === 10) c = ST[1];
    else c = ST[0];
    P.px(x, y, c);
  }
  // soptunnan på hyllan: grön plast med lock, ljus från vänster, skugga på hyllan
  const GB = [0x1a3424, 0x2c5a3e, 0x3a6e4c, 0x5a9a6a, 0x84c08e];
  for (let y = SHELF.y0; y < SHELF.y0 + 4; y++) for (let x = BIN.x1; x < BIN.x1 + 5 - (y - SHELF.y0); x++) P.darken(x, y, 1, 1, 0.78);
  for (let x = BIN.x0 + 2; x < BIN.x1 + 2; x++) P.darken(x, SHELF.y0, 1, 1, 0.8);
  for (let y = SHELF.y0 - 10; y < SHELF.y0; y++) for (let x = BIN.x0 + 1; x < BIN.x1 - 1; x++) {
    const i = x - BIN.x0 - 1, w = BIN.x1 - BIN.x0 - 2;
    let c = i === 0 ? GB[1] : i < 3 ? GB[4] : i < w * 0.6 ? GB[3] : i < w - 1 ? GB[2] : GB[0];
    if ((i % 6 === 5) && y > SHELF.y0 - 9) c = GB[1];
    if (y === SHELF.y0 - 1) c = GB[0];
    P.px(x, y, c);
  }
  for (let x = BIN.x0; x < BIN.x1; x++) { const i = x - BIN.x0; P.px(x, SHELF.y0 - 12, i === 0 || i === BIN.x1 - BIN.x0 - 1 ? GB[0] : GB[4]); P.px(x, SHELF.y0 - 11, i === 0 ? GB[1] : i === BIN.x1 - BIN.x0 - 1 ? GB[0] : i < 10 ? GB[3] : GB[2]); }
  for (let x = BIN.x0 + 10; x < BIN.x0 + 20; x++) { P.px(x, SHELF.y0 - 14, x === BIN.x0 + 10 ? GB[1] : GB[3]); P.px(x, SHELF.y0 - 13, GB[0]); }
  for (let x = BIN.x0 + 4; x < BIN.x0 + 9; x++) P.px(x, SHELF.y0 - 12, GB[0]);                      // springan i locket
  for (const [dx, dy] of [[0, 0], [1, -1], [2, 0], [-1, 1], [3, 1], [1, 2]]) P.px(BIN.x0 + 14 + dx, SHELF.y0 - 7 + dy, 0xe6f0e0);   // pilen
  // väggen under hyllan: rostfri bakvägg i paneler, skuggan från hyllan överst
  for (let y = SHELF.y1; y < BENCH_Y; y++) for (let x = 0; x < FW; x++) {
    const j = y - SHELF.y1;
    P.px(x, y, j === 0 ? JR[1] : j === 1 ? ST[0] : x % 48 === 0 ? ST[0] : x % 48 === 1 ? ST[2] : (x % 48 === 24 && j === 5) ? ST[3] : ST[1]);
  }
  // arbetsbänken: bänkskiva, ytan bakom stationerna och skåpen under (där namnen står)
  for (let x = 0; x < FW; x++) {
    P.px(x, BENCH_Y, ST[4]); P.px(x, BENCH_Y + 1, ST[3]); P.px(x, BENCH_Y + 2, ST[3]); P.px(x, BENCH_Y + 3, ST[2]);
    for (let y = BENCH_Y + 4; y < BENCH_Y + 34; y++) P.px(x, y, ((x + y * 2) % 52 < 3) ? ST[3] : ST[2]);
    P.px(x, BENCH_Y + 34, ST[0]); P.px(x, BENCH_Y + 35, JR[3]);
    for (let y = BENCH_Y + 36; y < FH - 4; y++) P.px(x, y, JR[2]);
    for (let y = FH - 4; y < FH; y++) P.px(x, y, y === FH - 4 ? JR[0] : (y === FH - 3 || y === FH - 2) && x % 5 < 3 ? JR[0] : JR[1]);
  }
  for (const S of STATIONS) {                                                       // en skåplucka per station
    for (let y = BENCH_Y + 36; y < FH - 4; y++) { P.px(S.x0, y, JR[3]); P.px(S.x1, y, JR[1]); }
    P.hl(S.x0, FH - 5, S.x1 - S.x0 + 1, JR[1]);
  }
  for (const S of STATIONS) paintStation(P, S);
  RAM = P.flush();
  return RAM;
}
// en station: x0..x1, BENCH_Y+4 .. BENCH_Y+34 (30 hög). Ovansidan (kokytan) ner till y0+17, framsidan under.
function paintStation(P, S) {
  const x0 = S.x0, x1 = S.x1, w = x1 - x0, y0 = BENCH_Y + 4, yF = y0 + 17, y1 = y0 + 30;
  for (let y = y0 + 2; y < y1; y++) { P.darken(x1, y, 1, 1, 0.72); P.darken(x1 + 1, y, 1, 1, 0.86); }   // skuggan på bänken
  const fram = (pal) => {                                                         // framsidan med kant
    for (let y = yF; y < y1; y++) for (let x = x0; x < x1; x++) {
      const j = y - yF;
      P.px(x, y, y === y1 - 1 ? pal[0] : j === 0 ? pal[4] : j === 1 ? pal[3] : x === x0 ? pal[3] : x === x1 - 1 ? pal[0] : j > 10 ? pal[1] : pal[2]);
    }
  };
  const ram = (pal) => {                                                          // ovansidans ram
    for (let y = y0; y < yF; y++) for (let x = x0; x < x1; x++) P.px(x, y, y === y0 ? pal[4] : x === x0 ? pal[3] : x === x1 - 1 ? pal[0] : y === y0 + 1 ? pal[3] : pal[2]);
  };
  const ratt = (x, y) => { P.rect(x, y, 3, 3, JR[1]); P.px(x, y, JR[3]); P.px(x + 1, y + 1, JR[2]); P.px(x + 2, y + 2, JR[0]); };
  if (S.id === 'korv') {
    // korvgrillen: blanka rullar över glöden, korvar som rullar längs kanterna
    ram(ST);
    for (let y = y0 + 2; y < yF - 1; y++) for (let x = x0 + 3; x < x1 - 3; x++) {
      const j = y - y0 - 2;
      let c = j < 2 ? JR[1] : (j - 2) % 3 === 0 ? ST[4] : (j - 2) % 3 === 1 ? ST[1] : JR[0];
      if (x === x0 + 3) c = JR[2];
      if (y === yF - 2) c = (x >> 1) % 3 === 0 ? 0xf08a2a : (x >> 1) % 3 === 1 ? 0xc8401a : 0x8a2a14;
      P.px(x, y, c);
    }
    for (const [sx, r] of [[x0 + 5, 1], [x0 + 8, 2], [x1 - 17, 1], [x1 - 20, 3], [x0 + 6, 3], [x1 - 16, 2]]) {
      const ry = y0 + 4 + r * 3;
      for (let i = 0; i < 12; i++) {
        P.px(sx + i, ry - 1, i === 0 || i === 11 ? 0x5a1a10 : i % 4 === 2 ? 0x8a2a1a : 0xd8644a);
        P.px(sx + i, ry, i === 0 || i === 11 ? 0x5a1a10 : 0x9a321e);
      }
    }
    fram(ST);
    ratt(x0 + 6, yF + 3); ratt(x1 - 9, yF + 3);
    P.px(x0 + 12, yF + 4, 0xd8302a); P.px(x0 + 12, yF + 3, 0xff8a6a);
  } else if (S.id === 'burgare') {
    // stora grillen: gjutjärnsgaller över lågorna, två burgare på kanterna
    ram(ST);
    const FLAM = [2, 4, 3, 5, 2, 3, 4, 2, 5, 3];
    for (let y = y0 + 2; y < yF - 1; y++) for (let x = x0 + 3; x < x1 - 3; x++) {
      const fh = FLAM[((x * 3) >> 2) % FLAM.length], up = yF - 2 - y;
      let c = up === 0 ? ((x % 3) ? 0xd8502a : 0x8a2a14) : up <= fh ? (up === fh ? 0xc8401a : up > fh - 2 ? 0xf07a2a : 0xffc040) : JR[0];
      const g = (y - y0 - 3) % 3;
      if (y < yF - 2 && g === 0) c = JR[4];
      else if (y < yF - 2 && g === 1) c = JR[2];
      if ((x - x0) % 12 === 6 && y < yF - 2) c = JR[3];
      if (x === x0 + 3) c = JR[2];
      P.px(x, y, c);
    }
    for (const bx of [x0 + 6, x1 - 18]) for (let y = y0 + 5; y < y0 + 11; y++) for (let x = bx; x < bx + 12; x++) {
      const j = y - y0 - 5, edge = (j === 0 || j === 5) && (x === bx || x === bx + 11);
      if (edge) continue;
      let c = j === 0 ? 0x8a5634 : j < 3 ? 0x6a3c22 : j < 5 ? 0x4e2a18 : 0x2a160c;
      if (j > 0 && j < 5 && (x - bx + j) % 4 === 0) c = 0x2a160c;
      P.px(x, y, c);
    }
    fram(ST);
    ratt(x0 + 6, yF + 3); ratt(x0 + 12, yF + 3); ratt(x1 - 9, yF + 3);
  } else if (S.id === 'taco') {
    // tacobaren: fyra kantiner i en rostfri ho (sallad, köttfärs, tomat, ost)
    ram(ST);
    const FYLL = [[0x2e6a2a, 0x4aa83a, 0x86d060], [0x4a2414, 0x7a4426, 0xa0643a], [0x8a1e1a, 0xd8302a, 0xf47a62], [0xb08418, 0xf0c838, 0xfff0a0]];
    FYLL.forEach((pal, i) => {
      const bx = x0 + 4 + i * 16;
      for (let y = y0 + 3; y < y0 + 15; y++) for (let x = bx; x < bx + 13; x++) {
        const j = y - y0 - 3, k = x - bx;
        let c;
        if (j === 0) c = k === 12 ? ST[2] : ST[4];
        else if (j === 11) c = ST[0];
        else if (k === 0) c = ST[3];
        else if (k === 12) c = ST[1];
        else if (j === 1) c = pal[0];
        else c = ((k * 5 + j * 3) % 7 === 0 || (k * 5 + j * 3) % 7 === 3 && j % 2) ? pal[2] : (k * 3 + j * 5) % 11 === 0 ? pal[0] : pal[1];
        P.px(x, y, c);
      }
    });
    fram(ST);
    P.rect(x1 - 16, yF + 3, 10, 4, JR[0]);
    for (const dx of [1, 2, 4, 5, 7]) P.px(x1 - 16 + dx, yF + 4, 0x46b964);
  } else if (S.id === 'glass') {
    // glassfrysen: vit emalj, glaslock med reflexer över fyra baljor glass
    ram(EMALJ);
    const GL = [[0xc85a80, 0xf0a0c0, 0xffd6e6], [0xc8b680, 0xf0e0b0, 0xfff6dc], [0x4a2c1a, 0x8a5a3a, 0xb0845c], [0x5a965a, 0xa0d8a0, 0xd4f2d4]];
    for (let y = y0 + 2; y < yF - 1; y++) for (let x = x0 + 3; x < x1 - 3; x++) P.px(x, y, y === y0 + 2 ? ST[1] : 0xc4dcf0);
    GL.forEach((pal, i) => {
      const bx = x0 + 6 + i * 14;
      for (let y = y0 + 4; y < yF - 2; y++) for (let x = bx; x < bx + 10; x++) {
        const j = y - y0 - 4, k = x - bx;
        let c = k === 0 || k === 9 ? ST[2] : j === 0 ? ST[3] : j === 1 && (k === 1 || k === 8) ? ST[3] : j < 3 && k > 1 && k < 5 ? pal[2] : j < 7 ? pal[1] : pal[0];
        if (j === 1 && k > 4 && k < 8) c = pal[1];
        P.px(x, y, c);
      }
    });
    for (let y = y0 + 2; y < yF - 1; y++) for (let x = x0 + 3; x < x1 - 3; x++) {
      const r = (x - (y - y0) * 2 + 400) % 23;
      if (r < 2) P.px(x, y, 0xffffff, 0.45); else P.px(x, y, 0xb8d8f0, 0.18);
    }
    fram(EMALJ);
    for (let x = x0 + 1; x < x1 - 1; x++) { P.px(x, yF + 6, 0xf08ab0); P.px(x, yF + 7, 0xc85a88); }
  } else {
    // dryckeskylen: glasdörr med lampa, två hyllor med flaskor och burkar, handtaget till höger
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) P.px(x, y, y === y0 ? EMALJ[4] : x === x0 ? EMALJ[3] : x === x1 - 1 || y === y1 - 1 ? EMALJ[0] : y > y1 - 4 ? EMALJ[1] : EMALJ[2]);
    const ix0 = x0 + 3, ix1 = x1 - 6, iy0 = y0 + 2, iy1 = y1 - 4;
    for (let y = iy0; y < iy1; y++) for (let x = ix0; x < ix1; x++) P.px(x, y, y === iy0 ? 0xc8f0ff : y === iy0 + 1 ? 0x4a7a8a : 0x1e2a36);
    const DR = [[0x8a1a18, 0xd8302a, 0xf47a62], [0x1e4a8a, 0x3a7bd5, 0x8ab8f0], [0x245a2e, 0x46a35a, 0x8ad08a], [0x9a6a10, 0xf0b429, 0xffe08a]];
    for (let i = 0; i * 7 + 4 < ix1 - ix0; i++) {
      const pal = DR[i % 4], bx = ix0 + 2 + i * 7;
      for (let y = iy0 + 3; y < iy0 + 12; y++) for (let k = 0; k < 4; k++) {            // flaskan
        const j = y - iy0 - 3;
        if (j < 3 && (k === 0 || k === 3)) continue;
        P.px(bx + k, y, j === 0 ? 0xe6ecf0 : j < 3 ? (k === 1 ? pal[2] : pal[1]) : k === 0 ? pal[2] : k === 3 ? pal[0] : (j === 5 || j === 6) ? 0xf4f1ea : pal[1]);
      }
      const cb = bx + 1, pc = DR[(i + 2) % 4];
      for (let y = iy0 + 14; y < iy1 - 1; y++) for (let k = 0; k < 4; k++) {           // burken
        const j = y - iy0 - 14;
        P.px(cb + k - 1, y, j === 0 ? ST[3] : k === 0 ? pc[2] : k === 3 ? pc[0] : pc[1]);
      }
    }
    for (const yy of [iy0 + 12, iy1 - 1]) for (let x = ix0; x < ix1; x++) { P.px(x, yy, ST[3]); }
    for (let y = iy0; y < iy1; y++) for (let x = ix0; x < ix1; x++) if ((x - (y - iy0) * 2 + 400) % 29 < 2) P.px(x, y, 0xffffff, 0.35);
    for (let y = y0 + 6; y < y1 - 6; y++) { P.px(x1 - 4, y, ST[4]); P.px(x1 - 3, y, ST[1]); }
  }
}
function paintOut(plats, kvall) {
  const key = plats + (kvall ? ':k' : '');
  if (BG.has(key)) return BG.get(key);
  const P = new Pix(FW, FH);
  const cv = plats === 'downtown' || plats === 'fororten' ? paintStad(P, plats, kvall) : paintPark(P, kvall);
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(paintRam(), 0, 0);
  BG.set(key, cv);
  return cv;
}

// ---------------------------------------------------------------- scenen
export function makeJobbTruck(A, { onDone }) {
  const g = A.game, T = g.truck;
  const meny = g.truckMeny();
  const har = new Set(meny.map((m) => m.id));
  const pr = TRUCK_PRISER[T?.priser] || TRUCK_PRISER.vanlig;
  const plats = T?.plats || 'parken';
  const kvall = g.min >= 18 * 60 || g.min < 6 * 60;
  const takt = { parken: 1, downtown: 0.8, fororten: 1.25 }[plats] || 1;
  const pops = makePops();
  const stats = { sald: [], fel: 0, arga: 0, ok: 0, kr: 0 };
  let t = 0, done = false, doneT = 0, reported = false, seq = 0, spawnIn = 1.2, sel = -1, flash = null;
  const shelf = SLOTS.map(() => null);           // rätt-id på hyllan
  const cooking = STATIONS.map(() => null);      // { id, t, dur } per station
  const kunder = [];                             // { id, look, x, spot, state, order: [id], tal, max, dir }

  const free = () => shelf.indexOf(null);
  const spotFree = (i) => !kunder.some((k) => k.spot === i && k.state !== 'gar');
  function newKund() {
    const i = [0, 1, 2].filter(spotFree)[Math.floor(Math.random() * 3)] ?? [0, 1, 2].find(spotFree);
    if (i === undefined) return;
    const ratter = meny.filter((m) => m.id !== 'dricka');
    if (!ratter.length) return;   // (ingen rätt på menyn än – ingen kund, i stället för ett fel varje bildruta)
    const order = [ratter[Math.floor(Math.random() * ratter.length)].id];
    if (Math.random() < 0.3 && ratter.length) order.push(ratter[Math.floor(Math.random() * ratter.length)].id);
    if (har.has('dricka') && Math.random() < 0.45) order.push('dricka');
    const fromLeft = Math.random() < 0.5;
    const max = 24 - Math.min(8, t * 0.06);
    kunder.push({ id: seq++, look: makeLookRich(), x: fromLeft ? -20 : FW + 20, spot: i, state: 'in', order, tal: max, max, dir: fromLeft ? 'right' : 'left' });
  }
  function startCook(si) {
    const S = STATIONS[si];
    if (!har.has(S.id)) { pops.add((S.x0 + S.x1) / 2, BENCH_Y - 4, $t('UPPGRADERA!'), '#ffd23f'); play('fel'); return; }
    if (cooking[si]) return;
    const R = truckRattOf(S.id);
    if (!R.tid) { if (!toShelf(S.id)) return; play('click'); return; }
    cooking[si] = { id: S.id, t: 0, dur: R.tid };
    play('click');
  }
  function toShelf(id) {
    const f = free();
    if (f < 0) { pops.add(FW / 2, SHELF.y0 - 8, $t('HYLLAN ÄR FULL'), '#ff6a5a'); play('fel'); return false; }
    shelf[f] = id;
    return true;
  }
  function serve(k) {
    if (sel < 0 || !shelf[sel]) return;
    const id = shelf[sel];
    shelf[sel] = null; sel = -1;
    const at = k.order.indexOf(id);
    if (at < 0) { stats.fel++; k.tal = Math.max(1, k.tal - k.max * 0.3); pops.add(k.x, FEET - 60, $t('FEL!'), '#ff6a5a'); play('fel'); return; }
    k.order.splice(at, 1);
    const kr = Math.round(truckRattOf(id).pris * pr.mult);
    stats.sald.push(id); stats.kr += kr;
    pops.add(k.x, FEET - 60, $t`+${kr} KR`, '#7ee07e');
    play('ok');
    if (!k.order.length) { k.state = 'gar'; k.dir = k.x < FW / 2 ? 'left' : 'right'; stats.ok++; play('coin'); }
  }
  function finish() { if (!done) { done = true; doneT = 0; } }
  const kundAt = (x, y) => kunder.find((k) => k.state === 'vantar' && Math.abs(k.x - x) < 14 && y > FEET - 52 && y < SHELF.y0);

  return {
    update(dt) {
      pops.update(dt);
      if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone(stats); } return; }
      t += dt;
      if (t >= TRUCK_DUR) { finish(); return; }
      spawnIn -= dt;
      if (spawnIn <= 0) { spawnIn = (5.2 - Math.min(2, t * 0.03)) * takt * (pr.kunder ? 1 / pr.kunder : 1) * (0.8 + Math.random() * 0.4); newKund(); }
      // det som steker: klart → till hyllan (är hyllan full väntar det på grillen tills det finns plats)
      cooking.forEach((c, i) => {
        if (!c) return;
        if (c.t < c.dur) { c.t = Math.min(c.dur, c.t + dt); if (c.t >= c.dur && free() < 0) pops.add((STATIONS[i].x0 + STATIONS[i].x1) / 2, BENCH_Y - 4, $t('HYLLAN ÄR FULL'), '#ff6a5a'); }
        if (c.t >= c.dur && free() >= 0) { shelf[free()] = c.id; cooking[i] = null; play('ok'); }
      });
      for (const k of kunder) {
        const tx = k.state === 'gar' ? (k.dir === 'left' ? -30 : FW + 30) : SPOTS[k.spot];
        if (k.state === 'in' || k.state === 'gar') {
          const d = tx - k.x, step = 48 * dt;
          k.dir = d < 0 ? 'left' : 'right';
          if (Math.abs(d) <= step) { k.x = tx; if (k.state === 'in') { k.state = 'vantar'; k.dir = 'down'; } } else k.x += Math.sign(d) * step;
        } else if (k.state === 'vantar') {
          k.tal -= dt;
          if (k.tal <= 0) { k.state = 'gar'; k.arg = true; k.dir = k.x < FW / 2 ? 'left' : 'right'; stats.arga++; pops.add(k.x, FEET - 60, $t('SUCK…'), '#ff9a5a'); play('fel'); }
        }
      }
      for (let i = kunder.length - 1; i >= 0; i--) if (kunder[i].state === 'gar' && (kunder[i].x < -24 || kunder[i].x > FW + 24)) kunder.splice(i, 1);
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
    },
    down(x, y) {
      if (done) return;
      // stäng luckan i förtid (skylten på högra stolpen)
      if (x > FW - 14 && y > 40 && y < 80) { askClose(); return; }
      // hyllan: välj det som ska lämnas ut
      if (y >= SHELF.y0 - 14 && y < SHELF.y1) {
        if (x >= BIN.x0 && x <= BIN.x1) { if (sel >= 0) { shelf[sel] = null; sel = -1; play('slide'); } return; }
        const i = SLOTS.findIndex((sx) => Math.abs(sx - x) <= 14);
        if (i >= 0 && shelf[i]) { sel = sel === i ? -1 : i; play('click'); return; }
      }
      // en kund vid luckan
      const k = kundAt(x, y);
      if (k) { if (sel >= 0) serve(k); else { pops.add(k.x, FEET - 60, k.order.map((id) => truckRattOf(id).namn.split(' ')[0].toUpperCase()).join(' + '), '#f4f1ea'); } return; }
      // stationerna
      if (y >= BENCH_Y) { const si = STATIONS.findIndex((S) => x >= S.x0 && x <= S.x1); if (si >= 0) startCook(si); }
    },
    key(k) { if (k === 'Escape' && !done) askClose(); },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintOut(plats, kvall), 0, 0);
      // kunderna (bakom hyllan – fötterna döljs av väggen nedanför)
      ctx.save(); ctx.beginPath(); ctx.rect(14, 16, FW - 28, SHELF.y0 - 16); ctx.clip();
      for (const k of [...kunder].sort((a, b) => a.id - b.id)) drawPerson(ctx, k.x, FEET, k.look, k.dir, k.state === 'vantar' ? 0 : [1, 3, 2, 3][Math.floor(t * 8 + k.id) % 4]);
      ctx.restore();
      // bubblorna: beställningen och tålamodet
      for (const k of kunder) {
        if (k.state !== 'vantar') continue;
        const n = k.order.length, w = n * 14 + 6, x = Math.round(k.x - w / 2), y = FEET - 66;
        ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 1, y - 1, w + 2, 22);
        ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 20);
        k.order.forEach((id, i) => ctx.drawImage(truckIcon(id), x + 3 + i * 14, y + 2));
        const f = Math.max(0, k.tal / k.max);
        ctx.fillStyle = '#3a3a42'; ctx.fillRect(x + 2, y + 16, w - 4, 2);
        ctx.fillStyle = f > 0.5 ? '#46b964' : f > 0.25 ? '#f0b429' : '#d9433b'; ctx.fillRect(x + 2, y + 16, Math.round((w - 4) * f), 2);
        ctx.fillStyle = '#f4f1ea'; ctx.fillRect(Math.round(k.x) - 1, y + 20, 3, 2);
      }
      // det som står på hyllan
      shelf.forEach((id, i) => {
        if (!id) return;
        const x = SLOTS[i] - 6, y = SHELF.y0 - 12 - (sel === i ? 3 : 0);
        if (sel === i) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 2, y - 2, 16, 16); }
        ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 1, SHELF.y0 - 1, 14, 2);
        ctx.drawImage(truckIcon(id), x, y);
      });
      // stationerna: namnet, ikonen, låset och det som steker
      STATIONS.forEach((S, i) => {
        const cx = (S.x0 + S.x1) / 2, ok = har.has(S.id), c = cooking[i];
        ctxText(ctx, SMALL, S.namn, Math.round(cx - textW(SMALL, S.namn) / 2), FH - 13, ok ? '#f4f1ea' : '#8a8e96');
        if (!ok) { ctx.fillStyle = 'rgba(20,20,26,.55)'; ctx.fillRect(S.x0, BENCH_Y + 4, S.x1 - S.x0, 30); ctxText(ctx, SMALL, $t('LÅST'), Math.round(cx - textW(SMALL, $t('LÅST')) / 2), BENCH_Y + 14, '#ffd23f'); return; }
        if (c) {
          ctx.drawImage(truckIcon(c.id), Math.round(cx - 6), BENCH_Y + 8);
          ctx.fillStyle = '#1e1a24'; ctx.fillRect(S.x0 + 6, BENCH_Y + 26, S.x1 - S.x0 - 12, 4);
          ctx.fillStyle = c.t >= c.dur ? '#ffd23f' : '#46b964'; ctx.fillRect(S.x0 + 6, BENCH_Y + 26, Math.round((S.x1 - S.x0 - 12) * Math.min(1, c.t / c.dur)), 4);
          if (S.id === 'korv' || S.id === 'burgare') for (let k = 0; k < 3; k++) { const u = (t * 1.5 + k / 3) % 1; ctx.fillStyle = `rgba(220,220,230,${(0.5 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(cx - 6 + k * 5), Math.round(BENCH_Y + 6 - u * 14), 2, 2); }
        } else ctx.drawImage(truckIcon(S.id), Math.round(cx - 6), BENCH_Y - 8 + 18);
      });
      // STÄNG-skylten på högra stolpen
      ctx.fillStyle = '#d9433b'; ctx.fillRect(FW - 13, 46, 12, 30);
      const stang = $t('STÄNG');
      for (let i = 0; i < stang.length; i++) ctxText(ctx, SMALL, stang[i], FW - 10, 49 + i * 5.4 | 0, '#f4f1ea');
      pops.draw(ctx);
      drawShiftHud(ctx, { W: FW }, { t, dur: TRUCK_DUR, ok: stats.ok, fel: stats.fel + stats.arga, title: $t`FOODTRUCKEN ${fmt(stats.kr).toUpperCase()}` });
      if (done) drawTimeUp(ctx, { W: FW, H: FH });
    },
    exit() {},
    _debug: {
      stats: () => ({ ...stats, sald: [...stats.sald] }),
      kunder: () => kunder.map((k) => ({ id: k.id, x: Math.round(k.x), st: k.state, order: [...k.order], spot: k.spot })),
      shelf: () => [...shelf],
      meny: () => [...har],
      force: (order) => { const i = [0, 1, 2].find(spotFree); if (i === undefined) return null; kunder.push({ id: seq++, look: makeLookRich(), x: SPOTS[i], spot: i, state: 'vantar', order: [...order], tal: 30, max: 30, dir: 'down' }); return i; },
      cook: (id) => { const si = STATIONS.findIndex((S) => S.id === id); if (si < 0) return false; startCook(si); return true; },
      fastCook: () => { cooking.forEach((c, i) => { if (c) { c.t = c.dur; } }); },
      pick: (i) => { sel = i; },
      serveTo: (spot) => { const k = kunder.find((q) => q.spot === spot && q.state === 'vantar'); if (k) serve(k); return !!k; },
      slot: (i) => ({ x: SLOTS[i], y: SHELF.y0 - 6 }),
      station: (id) => { const S = STATIONS.find((q) => q.id === id); return S ? { x: (S.x0 + S.x1) / 2, y: BENCH_Y + 16 } : null; },
      spot: (i) => ({ x: SPOTS[i], y: FEET - 30 }),
      end: () => finish(),
    },
  };
  function askClose() {
    openModal($t('🚚 Stänga luckan?'), `<p style="font-size:var(--f2);margin-top:0">${$t`Stänger du nu får du det du sålt hittills (${fmt(stats.kr)}).`}</p>`, [
      { label: $t('Fortsätt sälja'), cls: 'btn-go', onClick: closeModal },
      { label: $t('Stäng luckan'), onClick: () => { closeModal(); finish(); } },
    ]);
  }
}
