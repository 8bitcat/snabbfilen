// GARAGET – garagelängan i förorten (🚗 GARAGEN, js/city/map.js) är en cykel- och mopedverkstad
// (Carl 2026-10-01: "köpa cykel, elsparkcykel och moppe"). Man går in genom den uppskjutna
// rullporten till vänster.
//
// Från vänster: rullporten (dagsljuset och förortsgatan utanför), hyllan med hjälmar och
// oljedunkar, den målade skylten GARAGET, verktygstavlan med nycklar, hammare och skruvmejslar
// och arbetsbänken med skruvstycket. På golvet: oljefatet och kompressorn, fordonen i rad med
// prislappar (game.js FORDON – begagnad herrcykel, stadscykel, elsparkcykel, racer, moppe, och längst fram
// i en rad längst fram bilarna: den rostiga kombin, mopedbilen, elsportbilen och den röda cabben),
// lyften där mekanikern Kenta skruvar på en röd moppe, och däckstapeln.
//
// Klick på ett fordon → köpdialogen: stor bild med DIG på fordonet, färgerna, farten och priset.
// Köper man åker man iväg på det direkt; har man det redan kan man måla om det (OMLACK kr) eller
// välja att åka på det. 🚲-knappen i HUD:en (rideHud/openRide nedan) växlar mellan att åka och gå.
//
// _debug-API för tools/fordon-test.mjs.
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, mix, mul, hash } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { FORDON, fordonOf, fmt, OMLACK, TRUCK_PRIS } from '../game.js';
import * as SND from '../core/sound.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, WALK_SEQ } from './walkable.js';
import { drawVehicle, drawRide } from '../core/fordon-art.js';
import { openTruckKop } from '../core/foretag.js';   // 🚚 eget företag: foodtrucken säljs här
import { truckIcon } from '../jobs/jobb-truck.js';
import { $t } from '../core/i18n.js';

const play = (n) => { try { SND.play(n); } catch { /* ljud är aldrig ett krav */ } };

// ================= mått och plan =================
const FW = 384, FH = 216, WALL_Y = 80;
const DOOR = { x0: 14, x1: 74, y0: 16 };
const SHELF = { x0: 84, x1: 118 };
const SIGN = { x0: 126, x1: 262, y0: 10, y1: 40 };
const PEG = { x0: 272, x1: 368, y0: 12, y1: 52 };
const BENCH = { x0: 286, x1: 376, top: 68 };
const LIFT = { x0: 300, x1: 364, y: 150 };
const DRUM = { x: 16, y: 150 };
const TIRES = { x: 368, y: 196 };
// fordonen på golvet (mitt, marklinje)
const SHOW = [
  { id: 'begcykel', x: 106, y: 126 },
  { id: 'stadscykel', x: 150, y: 126 },
  { id: 'elspark', x: 192, y: 126 },
  { id: 'racer', x: 234, y: 126 },
  { id: 'moppe', x: 274, y: 126 },
  // 🚗 bilarna (spelarönskemål 18 dec; cabben och kombin 19 dec) i en rad längst fram – hw = halva längden
  { id: 'kombi', x: 46, y: 192, hw: 35 },
  { id: 'mopedbil', x: 116, y: 192, hw: 23 },
  { id: 'sportbil', x: 183, y: 192, hw: 33 },
  { id: 'cabbe', x: 255, y: 192, hw: 34 },
];
const KENTA = { skin: '#e0a97f', hair: '#6b4226', style: 'short', beard: 'stubble', hat: 'cap', cap: '#d9433b',
  top: 'tee', shirt: '#2d3a5c', accent: '#f0b429', bottom: 'pants', pants: '#2d3a5c', shoes: '#1c1c1c' };
const KENTA_POS = { x: 300, y: 172 };
const SKYLT = { x: 74, y: 126 };   // griffeltavlan: FOODTRUCK TILL SALU
const KENTA_SAY = [
  $t('Hej! Kolla in fordonen – klicka på det du gillar. 🔧'),
  $t('Nyhet: den röda cabben med nedfällt tak – och en rostig kombi för den som vill ha något billigt! 🚗'),
  $t('Med cykel kommer du fram nästan dubbelt så fort genom stan!'),
  $t('Moppen är snabbast. Hjälmen ingår, så klart! 🛵'),
  $t('Tryck på 🚲-knappen uppe till höger när du vill gå i stället.'),
  $t('Den begagnade gnisslar lite, men den håller i hundra år.'),
  $t('Elsparkcykeln är tyst som en mus. Perfekt i parken.'),
  $t('Har du sett tavlan? Jag säljer en foodtruck – starta ett eget företag! 🚚'),
];

// ================= bakgrunden =================
// Omritad 21 dec (som Landet i 0.196.0): platta ytor med tonramper i stället för brus, ljus uppifrån
// vänster, konturer i en mörkare ton av grannfärgen och fler saker på väggen och golvet.
// Golvet: betongplattor med ramp, fogar, slitage där man kör, oljefläckar, däckspår från porten,
// målade linjer (vita bilplatser, gul verkstadsruta, varningsrand under lyften) och en uppfartsramp.
// Väggen: lättbetongblock med ramp, elrör, brandsläckare, hjul och slangar på krokar, affisch,
// slangvinda, sopkvast, verktygsvagn, dunk och hink vid väggfoten.
let BG = null;
const RAMP_WALL = [0x5c6e63, 0x718477, 0x85978a, 0x97a99b, 0xaabbac];    // målade blocken
const RAMP_SOCK = [0x3e4c44, 0x4b5b51, 0x57695e, 0x66796d, 0x7a8c80];    // sockeln
const RAMP_FLOOR = [0x6b6a64, 0x7f7d76, 0x918f87, 0xa2a097, 0xb3b1a7];   // betongen
const RAMP_STEEL = [0x3a3e46, 0x535862, 0x6e7480, 0x8e95a0, 0xb4bac4];
const RAMP_WOOD = [0x4e3422, 0x6a4a2e, 0x8a623c, 0xa87c4c, 0xc49a64];
const RAMP_RED = [0x6e1e1c, 0x9a2a26, 0xc23a32, 0xde5a4a, 0xf08a74];
const RAMP_RUB = [0x141318, 0x1e1d24, 0x2a2932, 0x3a3944, 0x4e4d5a];     // gummi (däck, slangar)
const R = (ramp, i) => ramp[Math.max(0, Math.min(ramp.length - 1, i))];
// mjukt värdebrus (för fläckar i flera skalor – kvantiseras alltid till rampen, aldrig rått)
function vn(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// en sak med ramp: fyllning, ljus kant uppe/vänster, skugga nere/höger, kontur i mörkaste tonen
function slab(P, x, y, w, h, ramp, o = {}) {
  const b = o.base ?? 2;
  P.rect(x, y, w, h, R(ramp, b));
  P.hl(x + 1, y + 1, w - 2, R(ramp, b + 1)); P.vl(x + 1, y + 1, h - 2, R(ramp, b + 1));
  P.hl(x + 1, y + h - 2, w - 2, R(ramp, b - 1)); P.vl(x + w - 2, y + 2, h - 3, R(ramp, b - 1));
  if (o.edge !== false) P.box(x, y, w, h, R(ramp, 0));
}
// markskugga: en platt, halvgenomskinlig ellips i två steg (inget brus)
function groundShadow(P, cx, cy, rx, ry, a = 0.32) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) P.px(x, y, 0x24201e, t < 0.65 ? a : a * 0.55);
  }
}
// oljefläck: oregelbunden kant, tre platta toner och en kall glans uppe till vänster
function oilStain(P, cx, cy, r, seed, flat = 0.45) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r * 1.4); x <= cx + r * 1.4; x++) {
    const dx = (x + 0.5 - cx) / (r * 1.3), dy = (y + 0.5 - cy) / (r * flat * 1.3);
    const t = Math.hypot(dx, dy) + (vn(x, y, 3, seed) - 0.5) * 0.55;
    if (t >= 1) continue;
    P.px(x, y, 0x26242a, t < 0.45 ? 0.72 : t < 0.75 ? 0.5 : 0.26);
    if (t < 0.5 && dx < -0.05 && dy < -0.1 && hash(x, y, seed + 3) > 0.55) P.px(x, y, hash(x, y, seed + 4) > 0.5 ? 0x5a6a8c : 0x6a5a7c, 0.55);
  }
}
// målad linje med slitage (bitar där färgen nötts bort och betongen syns)
function paintLine(P, x, y, w, h, col, seed, wear = 0.12) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = vn(x + i, y + j, 4, seed);
    if (n < wear) continue;
    P.px(x + i, y + j, n < wear + 0.1 ? mix(col, P.get(x + i, y + j), 0.5) : (j === 0 && h > 1) || (i === 0 && w > 1 && w < h) ? mix(col, 0xfff8ec, 0.2) : col);
  }
}
// ett cykelhjul på en krok (platt fälg, däck i två toner, ekrar)
function hangWheel(P, cx, cy, r) {
  P.vl(cx, cy - r - 3, 3, R(RAMP_STEEL, 1)); P.px(cx, cy - r - 4, R(RAMP_STEEL, 3));
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const d = Math.hypot(x, y);
    if (d > r + 0.5) continue;
    if (d > r - 1.5) P.px(cx + x, cy + y, x + y < -2 ? R(RAMP_RUB, 3) : R(RAMP_RUB, 1));
    else if (d > r - 2.5) P.px(cx + x, cy + y, x + y < 0 ? R(RAMP_STEEL, 4) : R(RAMP_STEEL, 2));
    else if ((x === 0 || y === 0 || Math.abs(x) === Math.abs(y)) && d > 1) P.px(cx + x, cy + y, R(RAMP_STEEL, 3));
  }
  P.rect(cx - 1, cy - 1, 3, 3, R(RAMP_STEEL, 1)); P.px(cx - 1, cy - 1, R(RAMP_STEEL, 4));
  P.vl(cx + r + 1, cy - r + 3, 2 * r - 4, 0x4e5c54, 0.5);   // skuggan på väggen
}
function paintBg() {
  const P = new Pix(FW, FH);
  // ---- taket: stålbalk med lysrörsarmaturer
  P.rect(0, 0, FW, 8, 0x26262c); P.hl(0, 1, FW, 0x34343c); P.rect(0, 2, FW, 3, 0x2e2e36); P.hl(0, 5, FW, 0x40404a); P.hl(0, 6, FW, 0x34343c); P.hl(0, 7, FW, 0x1c1c22);
  for (let x = 30; x < FW; x += 64) { P.vl(x, 2, 5, 0x40404a); P.px(x, 3, 0x56565e); }   // balkens förstärkningar
  for (const x of [60, 190, 320]) {
    P.rect(x - 25, 1, 50, 6, 0x5a5e66); P.hl(x - 25, 1, 50, 0x7a7e88); P.hl(x - 25, 6, 50, 0x3a3e46);
    P.rect(x - 22, 3, 44, 3, 0xe8f4ea); P.hl(x - 22, 3, 44, 0xfff8ec); P.hl(x - 22, 5, 44, 0xc8dcd2);
    for (const e of [x - 25, x + 23]) { P.rect(e, 2, 2, 5, 0x6a6e78); P.px(e, 2, 0x8a8e98); }
  }
  // ---- väggen: målade lättbetongblock (16×8, förskjutna rader) med ramp per block, mörkare sockel
  const lamp = (x, y) => { let k = 0; for (const lx of [60, 190, 320]) k = Math.max(k, 1 - Math.hypot((x - lx) / 46, (y - 8) / 30)); return k; };
  for (let y = 8; y < WALL_Y; y++) for (let x = 0; x < FW; x++) {
    const sockel = y >= WALL_Y - 16;
    const ry = sockel ? y - (WALL_Y - 16) : y - 8, row = ry >> 3, rx = x + (row & 1) * 8;
    const by = ry % 8, bx = rx % 16, blk = Math.floor(rx / 16);
    const ramp = sockel ? RAMP_SOCK : RAMP_WALL;
    let i = 2 + (hash(blk, row + (sockel ? 40 : 0), 3) > 0.86 ? -1 : 0);
    if (!sockel) { if (y < 24 && lamp(x, y) > 0.5) i += 1; if (y > WALL_Y - 30 && vn(x, y, 9, 4) > 0.72) i -= 1; }   // ljuset och lite smuts längst ner
    let c;
    if (by === 7 || bx === 15) c = R(ramp, 0);                          // fogen
    else if (by === 0 || bx === 0) c = R(ramp, i + 1);                  // blockets ljusa kant uppe/vänster
    else if (by === 6 || bx === 14) c = R(ramp, i - 1);                 // och den mörka nere/höger
    else c = R(ramp, i);
    P.px(x, y, c);
  }
  P.hl(0, WALL_Y - 17, FW, R(RAMP_WALL, 4)); P.hl(0, WALL_Y - 16, FW, R(RAMP_SOCK, 0));   // sockelns överkant
  // skrapmärken på sockeln: ljusa repor och svart gummi från styren och däck
  for (let k = 0; k < 26; k++) {
    const x = (hash(k, 1, 71) * FW) | 0, y = WALL_Y - 13 + ((hash(k, 2, 71) * 9) | 0), len = 2 + ((hash(k, 3, 71) * 6) | 0);
    if (x > DOOR.x0 - 4 && x < DOOR.x1 + 4) continue;
    P.hl(x, y, len, hash(k, 4, 71) > 0.5 ? R(RAMP_SOCK, 4) : 0x2a2a30, 0.6);
  }
  // elröret under taket med klammer och en dosa vid porten
  P.hl(0, 9, FW, R(RAMP_STEEL, 3)); P.hl(0, 10, FW, R(RAMP_STEEL, 2)); P.hl(0, 11, FW, 0x4e5c54);
  for (let x = 12; x < FW; x += 40) { P.rect(x, 8, 2, 4, R(RAMP_STEEL, 1)); }
  P.vl(80, 11, 22, R(RAMP_STEEL, 3)); P.vl(81, 11, 22, R(RAMP_STEEL, 2)); P.vl(82, 12, 22, 0x4e5c54);
  slab(P, 77, 32, 8, 9, RAMP_STEEL, { base: 3 }); P.rect(79, 35, 2, 3, 0xd9433b); P.px(79, 35, 0xf08a74);   // strömbrytaren
  // ---- rullporten: uppskjuten, dagsljus och förortsgatan utanför (platta band, inga övertoningar)
  for (let y = DOOR.y0; y < WALL_Y; y++) for (let x = DOOR.x0; x < DOOR.x1; x++) {
    let c;
    if (y < DOOR.y0 + 10) c = 0x8cc6ec; else if (y < DOOR.y0 + 20) c = 0xa8d4f0; else if (y < DOOR.y0 + 30) c = 0xc6e2f4;
    else if (y < DOOR.y0 + 36) c = 0x9aae9a;                                   // gräsremsan
    else if (y < DOOR.y0 + 40) c = y === DOOR.y0 + 36 ? 0xc8c4b8 : 0xb0aca0;     // trottoaren
    else c = y < DOOR.y0 + 42 ? 0x4a4c54 : 0x5a5c64;                             // gatan
    P.px(x, y, c);
  }
  // höghusen i fjärran (förorten) och buskarna
  for (const [hx, hw, hh] of [[DOOR.x0 + 2, 14, 18], [DOOR.x0 + 20, 10, 12], [DOOR.x0 + 34, 16, 20], [DOOR.x0 + 54, 12, 14]]) {
    const top = DOOR.y0 + 30 - hh;
    P.rect(hx, top, hw, hh, 0xb4c4d4); P.vl(hx + hw - 1, top, hh, 0x9aaabc); P.hl(hx, top, hw, 0xcad6e2);
    for (let wy = top + 3; wy < DOOR.y0 + 28; wy += 4) for (let wx = hx + 2; wx < hx + hw - 2; wx += 3) P.px(wx, wy, 0x8a9cb0);
  }
  for (let x = DOOR.x0; x < DOOR.x1; x++) {                                    // häcken framför
    const top = DOOR.y0 + 27 + ((vn(x, 0, 4, 12) * 4) | 0);
    for (let y = top; y < DOOR.y0 + 34; y++) P.px(x, y, y === top ? 0x8ab06a : y < top + 3 ? 0x6e9a56 : 0x557e44);
  }
  for (let x = DOOR.x0 + 2; x < DOOR.x1; x += 5) { P.vl(x, DOOR.y0 + 30, 6, 0x7a7e74); P.px(x, DOOR.y0 + 30, 0x9a9e94); }   // staketet
  P.hl(DOOR.x0, DOOR.y0 + 32, DOOR.x1 - DOOR.x0, 0x7a7e74);
  for (let x = DOOR.x0 + 3; x < DOOR.x1; x += 14) P.rect(x, WALL_Y - 7, 6, 1, 0xe8e4d8);   // vägmarkeringen
  // rullen (porten uppskjuten) och karmen
  P.rect(DOOR.x0 - 4, DOOR.y0 - 7, DOOR.x1 - DOOR.x0 + 8, 9, R(RAMP_STEEL, 2));
  for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) { P.px(x, DOOR.y0 - 7, R(RAMP_STEEL, 0)); P.px(x, DOOR.y0 - 6, R(RAMP_STEEL, 4)); if (x % 3 === 0) P.vl(x, DOOR.y0 - 5, 6, R(RAMP_STEEL, 1)); P.px(x, DOOR.y0 + 1, R(RAMP_STEEL, 0)); }
  for (const kx of [DOOR.x0 - 4, DOOR.x1]) { P.rect(kx, DOOR.y0 + 2, 4, WALL_Y - DOOR.y0 - 2, R(RAMP_STEEL, 2)); P.vl(kx, DOOR.y0 + 2, WALL_Y - DOOR.y0 - 2, R(RAMP_STEEL, kx < DOOR.x0 ? 4 : 3)); P.vl(kx + 3, DOOR.y0 + 2, WALL_Y - DOOR.y0 - 2, R(RAMP_STEEL, 0)); }
  P.rect(DOOR.x0, DOOR.y0 + 2, DOOR.x1 - DOOR.x0, 1, 0x6a8aa8);                   // porten kastar skugga på himlen
  P.rect(DOOR.x0, WALL_Y - 2, DOOR.x1 - DOOR.x0, 2, 0xe0b830);                   // gula tröskeln med svarta ränder
  for (let x = DOOR.x0; x < DOOR.x1; x += 6) P.rect(x, WALL_Y - 2, 3, 2, 0x3a2e1e);
  // brandsläckaren mellan porten och hyllan
  P.rect(78, 56, 7, 1, R(RAMP_STEEL, 1));
  slab(P, 78, 58, 6, 16, RAMP_RED, { base: 2 }); P.rect(79, 63, 4, 4, 0xfff8ec); P.px(80, 64, R(RAMP_RED, 1)); P.px(81, 65, R(RAMP_RED, 1));
  P.rect(79, 55, 4, 3, R(RAMP_STEEL, 1)); P.px(79, 55, R(RAMP_STEEL, 3)); P.vl(84, 57, 10, R(RAMP_RUB, 2)); P.px(85, 67, R(RAMP_RUB, 2));
  P.vl(84, 59, 15, 0x4e5c54, 0.5);
  // ---- hyllan: hjälmar och oljedunkar
  for (const y of [30, 50]) {
    P.rect(SHELF.x0, y, SHELF.x1 - SHELF.x0, 3, R(RAMP_WOOD, 2)); P.hl(SHELF.x0, y, SHELF.x1 - SHELF.x0, R(RAMP_WOOD, 4)); P.hl(SHELF.x0, y + 2, SHELF.x1 - SHELF.x0, R(RAMP_WOOD, 0));
    for (const bx of [SHELF.x0 + 3, SHELF.x1 - 5]) { P.vl(bx, y + 3, 5, R(RAMP_STEEL, 2)); P.line(bx + 1, y + 3, bx + 1, y + 6, R(RAMP_STEEL, 1)); }
    P.hl(SHELF.x0 + 1, y + 3, SHELF.x1 - SHELF.x0 - 1, 0x5c6e63, 0.6);         // hyllans skugga på väggen
  }
  [[88, 0xd9433b], [100, 0xf4f1ea], [112, 0x3a7bd5]].forEach(([x, c]) => {         // hjälmarna
    for (let j = 0; j < 7; j++) for (let i = -5; i <= 5; i++) { const k = Math.hypot(i / 5.5, (6 - j) / 7); if (k <= 1) P.px(x + i, 23 + j, k > 0.82 ? mul(c, 0.6) : (i < -1 && j < 4 ? mix(c, 0xffffff, 0.4) : i > 2 ? mul(c, 0.84) : c)); }
    P.rect(x + 1, 27, 4, 2, 0x2a3a4e); P.px(x + 1, 27, 0x5a6a80);
  });
  [[86, 0x2a6ab8], [93, 0xe0a02a], [100, 0x3a8a4a], [107, 0xd9433b]].forEach(([x, c], i) => {   // oljedunkarna
    P.rect(x, 40, 6, 10, c); P.vl(x, 40, 10, mix(c, 0xffffff, 0.35)); P.vl(x + 5, 40, 10, mul(c, 0.65)); P.hl(x, 49, 6, mul(c, 0.55)); P.rect(x + 4, 38, 2, 2, mul(c, 0.4)); P.rect(x + 1, 44, 4, 3, 0xf4f1ea); P.px(x + 2, 45, mul(c, 0.7));
    if (i === 1) P.px(x + 1, 39, 0xffd23f);
  });
  // ---- skylten GARAGET (handmålad på plåt): platt gul med ramp, nitar och lite rost i kanten
  const SY = [0xb08a1c, 0xd8b028, 0xf0c838, 0xf8dc6a];
  P.rect(SIGN.x0, SIGN.y0, SIGN.x1 - SIGN.x0, SIGN.y1 - SIGN.y0, SY[2]);
  P.hl(SIGN.x0 + 1, SIGN.y0 + 1, SIGN.x1 - SIGN.x0 - 2, SY[3]); P.vl(SIGN.x0 + 1, SIGN.y0 + 1, SIGN.y1 - SIGN.y0 - 2, SY[3]);
  P.hl(SIGN.x0 + 1, SIGN.y1 - 2, SIGN.x1 - SIGN.x0 - 2, SY[1]); P.vl(SIGN.x1 - 2, SIGN.y0 + 2, SIGN.y1 - SIGN.y0 - 3, SY[1]);
  P.box(SIGN.x0, SIGN.y0, SIGN.x1 - SIGN.x0, SIGN.y1 - SIGN.y0, 0x5a4410);
  P.hl(SIGN.x0 + 1, SIGN.y1, SIGN.x1 - SIGN.x0, 0x4e5c54, 0.55); P.vl(SIGN.x1, SIGN.y0 + 1, SIGN.y1 - SIGN.y0, 0x4e5c54, 0.55);   // skuggan på väggen
  for (const [x, y] of [[SIGN.x0 + 3, SIGN.y0 + 3], [SIGN.x1 - 4, SIGN.y0 + 3], [SIGN.x0 + 3, SIGN.y1 - 4], [SIGN.x1 - 4, SIGN.y1 - 4]]) { P.px(x, y, 0x8a7a5a); P.px(x - 1, y - 1, 0xfff8ec); P.px(x + 1, y + 1, 0x8a6418); }
  for (const [x, y, n] of [[SIGN.x0 + 2, SIGN.y1 - 3, 5], [SIGN.x1 - 9, SIGN.y0 + 2, 4], [SIGN.x1 - 3, SIGN.y0 + 12, 3]]) for (let k = 0; k < n; k++) P.px(x + (k % 3), y + (k >> 1) * (y > SIGN.y0 + 10 ? -1 : 1), k & 1 ? 0xa86a2a : 0xc8843a);   // rost
  const title = $t('GARAGET'), tw = textW(BIG, title, 2);
  text(P, BIG, title, Math.round((SIGN.x0 + SIGN.x1 - tw) / 2) + 1, SIGN.y0 + 6, SY[0], 1, 2);
  text(P, BIG, title, Math.round((SIGN.x0 + SIGN.x1 - tw) / 2), SIGN.y0 + 5, 0x2a1c1e, 1, 2);
  const sub = $t('CYKLAR - SPARKCYKLAR - MOPEDER'), sw = textW(SMALL, sub);
  text(P, SMALL, sub, Math.round((SIGN.x0 + SIGN.x1 - sw) / 2), SIGN.y1 - 9, 0xb83a2a);
  // ---- under skylten: reservhjul på krokar, slangar, en mopedaffisch och slangvindan
  P.hl(SIGN.x0 + 4, 42, 52, R(RAMP_STEEL, 2)); P.hl(SIGN.x0 + 4, 43, 52, R(RAMP_STEEL, 0));   // krokskenan
  hangWheel(P, 140, 55, 9); hangWheel(P, 160, 56, 8);
  for (const [tx, r] of [[175, 6], [180, 7]]) {                                 // innerslangarna i öglor
    P.vl(tx, 44, 3, R(RAMP_STEEL, 1));
    for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2, x = Math.round(tx + Math.sin(t) * (r * 0.55)), y = Math.round(47 + r - Math.cos(t) * r); P.px(x, y, a < 20 ? R(RAMP_RUB, 3) : R(RAMP_RUB, 1)); }
  }
  slab(P, 190, 44, 24, 20, [0x8a8470, 0xc8c0a4, 0xe8e0c4, 0xf4eed8, 0xfff8ec], { base: 2 });   // affischen
  P.rect(192, 46, 20, 9, 0x8cc6ec); P.rect(192, 52, 20, 3, 0xe0a050);            // himmel och väg i solnedgång
  P.rect(197, 49, 9, 3, 0xd9433b); P.hl(197, 49, 9, 0xf08a74); P.px(205, 48, 0x3a3a42);   // en moppe i profil
  for (const wx of [197, 205]) { P.rect(wx - 1, 52, 3, 3, 0x2a2932); P.px(wx, 53, 0xb4bac4); }
  P.rect(192, 57, 20, 2, 0xd9433b); P.rect(195, 60, 14, 1, 0x8a8470);              // affischens rubrikband
  P.px(191, 45, 0xc8c0a4); P.px(212, 45, 0xc8c0a4);                                // häftstiften
  P.vl(214, 45, 19, 0x4e5c54, 0.5);
  // slangvindan (gul luftslang)
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
    const d = Math.hypot(x, y);
    if (d > 8.4) continue;
    P.px(250 + x, 52 + y, d > 7.4 ? R(RAMP_STEEL, 0) : d > 3 ? ((Math.round(d) & 1) ? (x + y < 0 ? 0xf8d84a : 0xe0b830) : (x + y < 0 ? 0xd8a820 : 0xb08a1c)) : d > 1.5 ? R(RAMP_STEEL, 3) : R(RAMP_STEEL, 1));
  }
  P.line(255, 59, 258, 70, 0xb08a1c); P.line(258, 70, 256, 78, 0xb08a1c); P.rect(255, 78, 3, 2, R(RAMP_STEEL, 2));
  P.vl(259, 46, 13, 0x4e5c54, 0.5);
  // ---- verktygstavlan (perforerad masonit med verktygens konturer)
  slab(P, PEG.x0, PEG.y0, PEG.x1 - PEG.x0, PEG.y1 - PEG.y0, RAMP_WOOD, { base: 3 });
  P.hl(PEG.x0 + 1, PEG.y1, PEG.x1 - PEG.x0, 0x4e5c54, 0.55); P.vl(PEG.x1, PEG.y0 + 1, PEG.y1 - PEG.y0, 0x4e5c54, 0.55);
  for (let y = PEG.y0 + 3; y < PEG.y1 - 2; y += 4) for (let x = PEG.x0 + 3; x < PEG.x1 - 2; x += 4) P.px(x, y, R(RAMP_WOOD, 1));
  // nycklar i storleksordning
  for (let k = 0; k < 6; k++) {
    const x = PEG.x0 + 6 + k * 5, len = 10 + k * 2, y = PEG.y0 + 4;
    P.vl(x, y + 3, len - 3, 0xa8b0ba); P.vl(x + 1, y + 3, len - 3, 0x7a828c);
    P.rect(x - 1, y, 4, 3, 0xa8b0ba); P.px(x, y, 0xb08a5a); P.px(x + 1, y + 1, 0xb08a5a);
    P.rect(x - 1, y + len, 4, 2, 0xa8b0ba);
  }
  // hammaren, skruvmejslarna, tången
  P.rect(PEG.x0 + 42, PEG.y0 + 6, 3, 18, 0x9a6a3a); P.rect(PEG.x0 + 38, PEG.y0 + 4, 11, 4, 0x5a5e66); P.hl(PEG.x0 + 38, PEG.y0 + 4, 11, 0x8a8e96);
  [[0xd9433b, 0], [0xf0b429, 6], [0x3a7bd5, 12]].forEach(([c, dx]) => { const x = PEG.x0 + 56 + dx; P.rect(x, PEG.y0 + 5, 3, 7, c); P.vl(x, PEG.y0 + 5, 7, mix(c, 0xffffff, 0.4)); P.vl(x + 1, PEG.y0 + 12, 9, 0xb8c0ca); });
  const tx = PEG.x0 + 78;
  P.line(tx, PEG.y0 + 6, tx + 4, PEG.y0 + 16, 0x5a5e66); P.line(tx + 6, PEG.y0 + 6, tx + 2, PEG.y0 + 16, 0x5a5e66);
  P.line(tx + 4, PEG.y0 + 16, tx + 3, PEG.y0 + 26, 0xd9433b); P.line(tx + 2, PEG.y0 + 16, tx + 1, PEG.y0 + 26, 0xd9433b);
  // en kalender från mopedklubben
  P.rect(PEG.x0 + 4, PEG.y0 + 30, 26, 18, 0xf4f1ea); P.rect(PEG.x0 + 4, PEG.y0 + 30, 26, 8, 0x3a7bd5);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) P.rect(PEG.x0 + 6 + i * 5, PEG.y0 + 40 + j * 4, 3, 2, i === 3 && j === 0 ? 0xd9433b : 0xb8b8b8);
  P.rect(PEG.x0 + 10, PEG.y0 + 32, 14, 4, 0xe0a02a); P.px(PEG.x0 + 11, PEG.y0 + 36, 0x1a1a1a); P.px(PEG.x0 + 22, PEG.y0 + 36, 0x1a1a1a);
  // klockan
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d <= 5.4) P.px(PEG.x0 + 48 + i, PEG.y0 + 40 + j, d > 4.4 ? 0x3a2a22 : (i < -1 && j < -1 ? 0xfff8ec : 0xf4f1ea)); }
  P.vl(PEG.x0 + 48, PEG.y0 + 36, 4, 0x2a1c1e); P.hl(PEG.x0 + 48, PEG.y0 + 40, 3, 0x2a1c1e);
  // ---- golvet: betongplattor med ramp (platta fläckar i flera skalor), fogar och slitage
  const FL = WALL_Y, wornAt = (x, y) => {                                     // där man kör: från porten och genom gången
    const a = Math.max(0, 1 - Math.hypot((x - 46) / 40, (y - 96) / 16));
    const b = Math.max(0, 1 - Math.abs(y - 151) / 9) * (x > 20 && x < 290 ? 1 : 0);
    return Math.max(a, b * 0.8);
  };
  for (let y = FL; y < FH; y++) for (let x = 0; x < FW; x++) {
    const sx = Math.floor(x / 96), sy = Math.floor((y - FL) / 46);
    let n = vn(x, y, 38, 51) * 0.55 + vn(x, y, 13, 52) * 0.33 + (hash(sx, sy, 54) - 0.5) * 0.16 + 0.1;
    if (y < 162) n += wornAt(x, y) * 0.16;                                                    // nött ljusare där däcken rullar
    if (y < FL + 3) n -= (FL + 3 - y) * 0.09;                                     // skuggan där väggen möter golvet
    const i = n < 0.3 ? 1 : n < 0.5 ? 2 : n < 0.68 ? 3 : 4;                       // mest två grannsteg, smuts och nött i kanterna
    let c = R(RAMP_FLOOR, i);
    const jx = x % 96, jy = (y - FL) % 46;
    if (jx === 0 || jy === 45) c = R(RAMP_FLOOR, 0);                              // fogen (skuggad kant uppe/vänster)
    else if ((jx === 1 && y > FL + 2) || jy === 0 && y > FL + 2) c = R(RAMP_FLOOR, Math.min(4, i + 1));   // och ljus kant på andra sidan
    else { const h = hash(x, y, 55); if (h > 0.992) c = R(RAMP_FLOOR, Math.min(4, i + 1)); else if (h < 0.008) c = R(RAMP_FLOOR, Math.max(0, i - 1)); }   // enstaka ballastkorn
    P.px(x, y, c);
  }
  // uppfartsramp av plåt under porten (räfflad, ljus överkant, snedskurna sidor)
  for (let y = FL; y < FL + 9; y++) {
    const ext = (y - FL) >> 1, x0 = DOOR.x0 - 4 - ext, x1 = DOOR.x1 + 4 + ext;
    for (let x = x0; x < x1; x++) {
      let c = (y - FL) % 2 === 0 ? R(RAMP_STEEL, 3) : R(RAMP_STEEL, 2);
      if (y === FL) c = R(RAMP_STEEL, 4); else if (x <= x0 + 1) c = R(RAMP_STEEL, 3); else if (x >= x1 - 2) c = R(RAMP_STEEL, 1);
      if ((y - FL) % 2 === 1 && (x + y) % 6 === 0) c = R(RAMP_STEEL, 4);           // halkskyddets knoppar
      P.px(x, y, c);
    }
    P.px(x0 - 1, y, R(RAMP_FLOOR, 0)); P.px(x1, y, R(RAMP_FLOOR, 0));
  }
  P.hl(DOOR.x0 - 8, FL + 9, DOOR.x1 - DOOR.x0 + 16, R(RAMP_STEEL, 0)); P.hl(DOOR.x0 - 8, FL + 10, DOOR.x1 - DOOR.x0 + 16, R(RAMP_FLOOR, 1));
  // däckspåren från porten: två mörka gummistråk som svänger in mot gången och bleknar
  for (const off of [-7, 7]) for (let k = 0; k < 120; k++) {
    const t = k / 120, x = Math.round(44 + off * (1 - t * 0.4) + t * t * 70), y = Math.round(FL + 11 + t * 54);
    if (hash(k, off, 61) < 0.2 + t * 0.6) continue;
    P.px(x, y, 0x2a2830, 0.32 * (1 - t)); P.px(x + 1, y, 0x2a2830, 0.24 * (1 - t));
  }
  // målade linjer: vita bilplatser för bilraden, gul verkstadsruta, vit gånglinje
  for (const bx of [6, 86, 145, 218]) paintLine(P, bx, 162, 2, FH - 162, 0xe8e4d8, 62 + bx, 0.16);
  paintLine(P, 6, FH - 3, 282, 2, 0xe8e4d8, 63, 0.2);
  paintLine(P, 287, 92, 2, FH - 92, 0xe8c030, 64, 0.14);                          // verkstadsrutan
  paintLine(P, 287, 92, FW - 287, 2, 0xe8c030, 65, 0.14);
  for (let x = 24; x < 280; x += 12) paintLine(P, x, 143, 6, 1, 0xe8e4d8, 66 + x, 0.3);   // gånglinjen mellan raderna
  // oljefläckar (där fordonen stått och läckt) och en droppbana mot brunnen
  for (const [ox, oy, r, s] of [[50, 160, 7, 71], [196, 152, 5, 72], [118, 101, 6, 73], [250, 99, 5, 74], [336, 168, 9, 75], [354, 204, 6, 76], [322, 112, 4, 77], [232, 210, 4, 78]]) oilStain(P, ox, oy, r, s);
  for (let k = 0; k < 9; k++) P.px(214 + k * 2, 154 - (k > 5 ? 1 : 0), 0x26242a, 0.4);
  // golvbrunnen i gången (galler med ramp och mörk kant)
  { const gx = 222, gy = 147; P.rect(gx - 1, gy - 1, 16, 10, R(RAMP_FLOOR, 0)); slab(P, gx, gy, 14, 8, RAMP_STEEL, { base: 2 }); for (let x = gx + 2; x < gx + 12; x += 2) P.vl(x, gy + 2, 4, R(RAMP_RUB, 1)); }
  // ---- verkstaden: varningsrand runt lyftens fot, droppkar, mekanikerbräda, trasa och skruvar
  for (let y = LIFT.y - 9; y < LIFT.y + 8; y++) for (let x = LIFT.x0 - 5; x < LIFT.x1 + 5; x++) {
    const inner = x >= LIFT.x0 - 2 && x < LIFT.x1 + 2 && y >= LIFT.y - 6 && y < LIFT.y + 5;
    if (inner) continue;
    P.px(x, y, ((x + y) >> 2) & 1 ? 0xe8c030 : 0x3a2e1e);
  }
  slab(P, 344, 160, 14, 6, RAMP_RUB, { base: 2 }); P.hl(346, 162, 10, 0x3a3a4e); P.px(349, 162, 0x5a6a8c);   // droppkaret
  groundShadow(P, 343, 118, 15, 3);
  slab(P, 329, 112, 28, 6, [0x1e2a40, 0x2a3a5a, 0x3a5078, 0x5a7098, 0x8aa0c0], { base: 2 });   // mekanikerbrädan (ligger på golvet)
  for (const wx of [331, 353]) { P.px(wx, 118, R(RAMP_RUB, 3)); P.px(wx + 1, 118, R(RAMP_RUB, 1)); }
  P.rect(333, 113, 6, 4, R(RAMP_RUB, 2));                                         // nackstödet
  slab(P, 368, 128, 9, 5, RAMP_RED, { base: 3, edge: false }); P.px(370, 130, R(RAMP_RED, 1)); P.px(374, 129, R(RAMP_RED, 4));   // trasan
  for (const [bx, by] of [[308, 124], [312, 126], [304, 128], [372, 140]]) { P.px(bx, by, R(RAMP_STEEL, 4)); P.px(bx + 1, by, R(RAMP_STEEL, 2)); P.px(bx, by + 1, R(RAMP_STEEL, 1)); }   // skruvar och muttrar
  P.line(296, 132, 306, 128, R(RAMP_STEEL, 3)); P.rect(294, 132, 3, 3, R(RAMP_STEEL, 2)); P.px(294, 133, R(RAMP_STEEL, 0)); P.rect(306, 127, 2, 2, R(RAMP_STEEL, 2));   // en nyckel
  // ---- väggfoten: sopkvast, hink, verktygsvagn och dunk (står på golvet bakom gången)
  groundShadow(P, 132, FL + 3, 10, 2.5);
  P.line(123, FL + 2, 129, FL - 30, R(RAMP_WOOD, 3)); P.line(124, FL + 2, 130, FL - 30, R(RAMP_WOOD, 1));   // kvastskaftet
  P.rect(119, FL - 1, 12, 4, R(RAMP_WOOD, 0)); P.hl(119, FL - 1, 12, R(RAMP_WOOD, 2));
  for (let x = 120; x < 130; x += 2) P.vl(x, FL + 3, 2, 0x6a5a3e);
  // hinken
  slab(P, 134, FL - 8, 10, 10, [0x1e4a7a, 0x2a6ab8, 0x3a7bd5, 0x5a9ae0, 0x8abcf0], { base: 2 }); P.hl(134, FL - 9, 10, R(RAMP_STEEL, 3)); P.line(135, FL - 9, 139, FL - 13, R(RAMP_STEEL, 2)); P.line(139, FL - 13, 143, FL - 9, R(RAMP_STEEL, 2));
  // verktygsvagnen (röd, tre lådor, hjul)
  groundShadow(P, 234, FL + 4, 14, 3);
  slab(P, 222, FL - 20, 24, 22, RAMP_RED, { base: 2 });
  for (let k = 0; k < 3; k++) { const dy = FL - 17 + k * 6; P.hl(224, dy + 4, 20, R(RAMP_RED, 0)); P.rect(230, dy + 1, 8, 1, R(RAMP_STEEL, 4)); }
  P.rect(221, FL - 23, 26, 3, R(RAMP_STEEL, 2)); P.hl(221, FL - 23, 26, R(RAMP_STEEL, 4)); P.hl(221, FL - 21, 26, R(RAMP_STEEL, 0));
  for (const wx of [224, 242]) { P.rect(wx, FL + 2, 3, 3, R(RAMP_RUB, 1)); P.px(wx, FL + 2, R(RAMP_RUB, 3)); }
  P.rect(226, FL - 26, 6, 3, 0xe8c030); P.px(226, FL - 26, 0xf8dc6a); P.line(234, FL - 24, 240, FL - 27, R(RAMP_STEEL, 3));   // tejp och en skiftnyckel ovanpå
  // dunken (grön bensindunk)
  groundShadow(P, 262, FL + 3, 7, 2);
  slab(P, 256, FL - 12, 11, 14, [0x1e4a2a, 0x2e6a3a, 0x3a8a4a, 0x5aaa62, 0x8acc88], { base: 2 });
  P.rect(258, FL - 15, 3, 3, R(RAMP_STEEL, 1)); P.rect(262, FL - 14, 3, 2, 0x2e6a3a); P.line(258, FL - 9, 264, FL - 3, 0x2e6a3a); P.line(264, FL - 9, 258, FL - 3, 0x2e6a3a);
  // ---- arbetsbänken med skruvstycket, verktygslådan och lampan
  groundShadow(P, (BENCH.x0 + BENCH.x1) / 2, WALL_Y + 7, (BENCH.x1 - BENCH.x0) / 2 + 2, 3);
  P.rect(BENCH.x0, BENCH.top + 4, BENCH.x1 - BENCH.x0, WALL_Y + 6 - BENCH.top - 4, R(RAMP_WOOD, 1));
  P.vl(BENCH.x0, BENCH.top + 4, WALL_Y + 6 - BENCH.top - 4, R(RAMP_WOOD, 0)); P.vl(BENCH.x1 - 1, BENCH.top + 4, WALL_Y + 6 - BENCH.top - 4, R(RAMP_WOOD, 0)); P.hl(BENCH.x0, WALL_Y + 5, BENCH.x1 - BENCH.x0, R(RAMP_WOOD, 0));
  for (let x = BENCH.x0 + 4; x < BENCH.x1 - 4; x += 22) { slab(P, x, BENCH.top + 6, 18, 7, RAMP_WOOD, { base: 2 }); P.rect(x + 7, BENCH.top + 8, 4, 2, R(RAMP_STEEL, 4)); P.hl(x + 7, BENCH.top + 9, 4, R(RAMP_STEEL, 1)); }
  P.rect(BENCH.x0, BENCH.top, BENCH.x1 - BENCH.x0, 4, R(RAMP_WOOD, 3)); P.hl(BENCH.x0, BENCH.top, BENCH.x1 - BENCH.x0, R(RAMP_WOOD, 4)); P.hl(BENCH.x0, BENCH.top + 3, BENCH.x1 - BENCH.x0, R(RAMP_WOOD, 0));
  for (let x = BENCH.x0 + 3; x < BENCH.x1 - 3; x += 9) P.px(x + ((hash(x, 1, 81) * 4) | 0), BENCH.top + 1 + ((hash(x, 2, 81) * 2) | 0), R(RAMP_WOOD, 2));   // märken i skivan
  // skruvstycket
  slab(P, BENCH.x0 + 6, BENCH.top - 6, 10, 6, RAMP_STEEL, { base: 1 }); slab(P, BENCH.x0 + 4, BENCH.top - 9, 14, 3, RAMP_STEEL, { base: 2, edge: false }); P.rect(BENCH.x0 + 16, BENCH.top - 5, 7, 2, R(RAMP_STEEL, 3)); P.px(BENCH.x0 + 22, BENCH.top - 6, R(RAMP_STEEL, 4)); P.px(BENCH.x0 + 22, BENCH.top - 3, R(RAMP_STEEL, 1));
  // verktygslådan
  slab(P, BENCH.x0 + 40, BENCH.top - 9, 18, 9, RAMP_RED, { base: 2 }); P.hl(BENCH.x0 + 41, BENCH.top - 5, 16, R(RAMP_RED, 0)); P.rect(BENCH.x0 + 46, BENCH.top - 12, 6, 3, R(RAMP_STEEL, 1)); P.hl(BENCH.x0 + 47, BENCH.top - 11, 4, R(RAMP_RED, 2)); P.rect(BENCH.x0 + 48, BENCH.top - 6, 2, 2, R(RAMP_STEEL, 4));
  // en burk med penslar och en kaffekopp
  P.rect(BENCH.x0 + 26, BENCH.top - 6, 5, 6, R(RAMP_STEEL, 3)); P.vl(BENCH.x0 + 30, BENCH.top - 6, 6, R(RAMP_STEEL, 1)); P.vl(BENCH.x0 + 27, BENCH.top - 10, 4, R(RAMP_WOOD, 3)); P.vl(BENCH.x0 + 29, BENCH.top - 9, 3, 0xd9433b);
  P.rect(BENCH.x0 + 64, BENCH.top - 4, 4, 4, 0xfff8ec); P.vl(BENCH.x0 + 67, BENCH.top - 4, 4, 0xc8c0a4); P.px(BENCH.x0 + 68, BENCH.top - 3, 0xc8c0a4); P.hl(BENCH.x0 + 64, BENCH.top - 4, 4, 0x6a4a2e);
  // lampan
  P.line(BENCH.x1 - 12, BENCH.top, BENCH.x1 - 16, BENCH.top - 14, R(RAMP_STEEL, 1)); P.line(BENCH.x1 - 16, BENCH.top - 14, BENCH.x1 - 8, BENCH.top - 20, R(RAMP_STEEL, 1));
  P.rect(BENCH.x1 - 14, BENCH.top - 1, 5, 1, R(RAMP_STEEL, 0));
  P.rect(BENCH.x1 - 10, BENCH.top - 22, 7, 4, 0x3a7a5a); P.hl(BENCH.x1 - 10, BENCH.top - 22, 7, 0x5a9a72); P.hl(BENCH.x1 - 9, BENCH.top - 18, 5, 0xfff0b0);
  for (let y = BENCH.top - 17; y < BENCH.top; y++) { const w = ((y - (BENCH.top - 17)) >> 1) + 2; P.hl(BENCH.x1 - 6 - w, y, w * 2, 0xfff0b0, 0.1); }   // ljuskäglan ner på skivan
  // ---- lyften (plattform) – mopeden och Kenta ritas ovanpå
  groundShadow(P, (LIFT.x0 + LIFT.x1) / 2, LIFT.y + 3, 34, 3.5, 0.36);
  P.rect(LIFT.x0, LIFT.y - 6, LIFT.x1 - LIFT.x0, 6, R(RAMP_RED, 2)); P.hl(LIFT.x0, LIFT.y - 6, LIFT.x1 - LIFT.x0, R(RAMP_RED, 4)); P.hl(LIFT.x0, LIFT.y - 5, LIFT.x1 - LIFT.x0, R(RAMP_RED, 3)); P.hl(LIFT.x0, LIFT.y - 1, LIFT.x1 - LIFT.x0, R(RAMP_RED, 0));
  P.vl(LIFT.x0, LIFT.y - 6, 6, R(RAMP_RED, 0)); P.vl(LIFT.x1 - 1, LIFT.y - 6, 6, R(RAMP_RED, 0));
  for (let x = LIFT.x0 + 2; x < LIFT.x1 - 2; x += 5) P.px(x, LIFT.y - 3, R(RAMP_RED, 1));
  for (const fx of [LIFT.x0 + 8, LIFT.x1 - 14]) { P.rect(fx, LIFT.y, 6, 3, R(RAMP_STEEL, 2)); P.hl(fx, LIFT.y, 6, R(RAMP_STEEL, 3)); P.vl(fx + 5, LIFT.y, 3, R(RAMP_STEEL, 0)); }
  return P.flush();
}
// oljefatet, kompressorn och däckstapeln (står på golvet – sorteras med figurerna)
function drawDrum(ctx) {
  const { x, y } = DRUM;
  ctx.fillStyle = 'rgba(20,12,28,.25)'; ctx.fillRect(x - 1, y - 1, 16, 3);
  ctx.fillStyle = '#2a6ab8'; ctx.fillRect(x, y - 22, 14, 22);
  ctx.fillStyle = '#5a9ae0'; ctx.fillRect(x, y - 22, 3, 22);
  ctx.fillStyle = '#1a4a8a'; ctx.fillRect(x + 11, y - 22, 3, 22); ctx.fillRect(x, y - 15, 14, 1); ctx.fillRect(x, y - 7, 14, 1);
  ctx.fillStyle = '#3a7ac8'; ctx.fillRect(x, y - 24, 14, 2);
  ctx.fillStyle = '#1a1a1e'; ctx.fillRect(x + 9, y - 24, 3, 1);
  // kompressorn bredvid
  ctx.fillStyle = 'rgba(20,12,28,.25)'; ctx.fillRect(x + 18, y - 1, 16, 2);
  ctx.fillStyle = '#c83a32'; ctx.fillRect(x + 18, y - 10, 16, 8);
  ctx.fillStyle = '#e86a5a'; ctx.fillRect(x + 18, y - 10, 16, 1);
  ctx.fillStyle = '#3a3a42'; ctx.fillRect(x + 20, y - 15, 6, 5); ctx.fillRect(x + 19, y - 2, 3, 2); ctx.fillRect(x + 30, y - 2, 3, 2);
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 28, y - 14, 4, 4); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x + 30, y - 13, 1, 2);
  ctx.fillStyle = '#e8c838'; for (let k = 0; k < 7; k++) ctx.fillRect(x + 34 + k, y - 6 + (k & 1), 1, 1);   // slangen
}
// griffeltavlan vid porten: en liten truck i krita, rätterna och priset (SÅLD när man köpt den)
function drawSkylt(ctx, sald) {
  const { x, y } = SKYLT;
  ctx.fillStyle = 'rgba(20,12,28,.25)'; ctx.fillRect(x - 12, y - 1, 24, 3);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 11, y - 26, 2, 26); ctx.fillRect(x + 9, y - 26, 2, 26);
  ctx.fillStyle = '#26342a'; ctx.fillRect(x - 10, y - 27, 20, 20); ctx.fillStyle = '#8a6a3e'; ctx.fillRect(x - 11, y - 28, 22, 1); ctx.fillRect(x - 11, y - 7, 22, 1);
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(x - 7, y - 23, 10, 6); ctx.fillRect(x + 3, y - 21, 4, 4);
  ctx.fillStyle = '#26342a'; ctx.fillRect(x - 6, y - 22, 6, 3);
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(x - 6, y - 16, 2, 2); ctx.fillRect(x + 3, y - 16, 2, 2);
  ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(truckIcon('korv'), 0, 0, 12, 12, x - 9, y - 14, 7, 7); ctx.drawImage(truckIcon('dricka'), 0, 0, 12, 12, x + 2, y - 14, 7, 7); ctx.restore();
  if (sald) { ctx.save(); ctx.translate(x, y - 17); ctx.rotate(-0.4); ctx.fillStyle = '#d9433b'; ctx.fillRect(-11, -3, 22, 6); ctx.restore(); ctxText(ctx, SMALL, $t('SÅLD'), x - 8, y - 20, '#f4f1ea'); return; }
  // prislappen som på fordonen
  const lbl = String(TRUCK_PRIS), w = textW(SMALL, lbl) + 6, lx = Math.round(x - w / 2), ly = y + 5;
  ctx.fillStyle = '#f0d048'; ctx.fillRect(lx, ly, w, 9); ctx.fillStyle = '#8a6a2a'; ctx.fillRect(lx, ly + 8, w, 1);
  ctxText(ctx, SMALL, lbl, lx + 3, ly + 2, '#3a2a10');
}
// däckstapeln: fyra däck med ramp (ljus slitbana uppe till vänster, mönster, rundade kanter),
// det översta sett lite uppifrån med fälghålet. Ritas en gång till en egen bild.
let TIRE_IMG = null;
function paintTires() {
  const W = 28, H = 42, cx = 14, by = 40, P = new Pix(W, H);
  groundShadow(P, cx + 1, by, 13, 2.5, 0.34);
  for (let k = 0; k < 4; k++) {
    const ty = by - 7 - k * 7;
    for (let j = 0; j < 7; j++) for (let i = -11; i <= 10; i++) {
      if ((j === 0 || j === 6) && (i === -11 || i === 10)) continue;              // rundade hörn
      let c = j === 0 ? 3 : j === 6 ? 0 : 2;
      if (i === -11 || (i === -10 && j > 0 && j < 6)) c = j < 3 ? 4 : 3;           // ljuset från vänster
      else if (i >= 9) c = 1;
      if (j >= 2 && j <= 4 && i > -10 && i < 9 && ((i + k * 2) % 4 === 0)) c = Math.max(0, c - 2);   // slitbanans mönster
      if (j === 3 && i > -9 && i < 8 && (i + k) % 4 === 2) c = Math.min(4, c + 1);
      P.px(cx + i, ty + j, R(RAMP_RUB, c));
    }
    P.hl(cx - 9, ty + 6, 18, R(RAMP_RUB, 0));
  }
  // översta däcket uppifrån: ring med hål
  const top = by - 28;
  for (let j = -3; j <= 2; j++) for (let i = -11; i <= 10; i++) {
    const d = Math.hypot((i + 0.5) / 11, (j + 0.5) / 3.4);
    if (d > 1) continue;
    P.px(cx + i, top + j, d < 0.45 ? R(RAMP_RUB, 0) : d < 0.6 ? R(RAMP_RUB, 1) : (i < 0 && j < 0) ? R(RAMP_RUB, 4) : R(RAMP_RUB, 3));
  }
  P.px(cx - 6, top - 2, 0x6a6878); P.px(cx - 4, top - 3, 0x6a6878);               // glans på gummit
  return P.flush();
}
function drawTires(ctx) {
  if (!TIRE_IMG) TIRE_IMG = paintTires();
  ctx.drawImage(TIRE_IMG, TIRES.x - 14, TIRES.y - 40);
}

// ================= scenen =================
export function makeShopFordon(A) {
  const g = A.game;
  if (!BG) BG = paintBg();
  const walker = createWalker({ W: FW, H: FH, left: 6, right: FW - 6, top: WALL_Y + 6, bottom: FH - 4, spawn: [44, WALL_Y + 12] });
  const obst = SHOW.map((s) => [s.x - (s.hw || 17), s.y - 6, s.x + (s.hw || 17), s.y + 2]);
  obst.push([SKYLT.x - 11, SKYLT.y - 4, SKYLT.x + 11, SKYLT.y + 1], [BENCH.x0, WALL_Y, BENCH.x1, WALL_Y + 6], [LIFT.x0, LIFT.y - 8, LIFT.x1, LIFT.y + 2], [DRUM.x - 1, DRUM.y - 6, DRUM.x + 36, DRUM.y + 1], [TIRES.x - 12, TIRES.y - 6, TIRES.x + 12, TIRES.y + 1]);
  walker.setObstacles(obst); walker.snapFree();
  walker.speed = 64;
  let t = 0, hover = null, kentaLook = 'right', greeted = false;
  const talkK = createSpeech(), talkMe = createSpeech();
  const kSay = (s, secs) => talkK.say(s, () => ({ x: KENTA_POS.x, y: KENTA_POS.y - 44 }), secs, { voice: KENTA });
  let sayIdx = 0, sayT = 6;

  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, DOOR.y0, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.go('city'); } },
    ...SHOW.map((s) => ({ id: s.id, r: [s.x - (s.hw || 17) - 1, s.y - 34, s.x + (s.hw || 17) + 1, s.y + 12], go: [s.x, s.y + 12], label: fordonOf(s.id).name.toUpperCase(), act: () => openFordon(A, s.id) })),
    { id: 'kenta', r: [KENTA_POS.x - 9, KENTA_POS.y - 34, KENTA_POS.x + 9, KENTA_POS.y + 2], go: [KENTA_POS.x - 14, KENTA_POS.y + 6], label: $t('KENTA'), act: () => { kentaLook = 'left'; kSay(KENTA_SAY[sayIdx++ % KENTA_SAY.length], 4); } },
    { id: 'foodtruck', r: [SKYLT.x - 13, SKYLT.y - 28, SKYLT.x + 13, SKYLT.y + 2], go: [SKYLT.x, SKYLT.y + 10], label: g.truck ? $t('DIN FOODTRUCK') : $t('FOODTRUCK TILL SALU'), act: () => openTruckKop(A) },
    { id: 'hjalmar', r: [SHELF.x0, 18, SHELF.x1, 56], go: [(SHELF.x0 + SHELF.x1) / 2, WALL_Y + 10], label: $t('HJÄLMAR'), act: () => kSay($t('Hjälmarna? En följer med moppen – säkerheten först! ⛑️'), 4) },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);

  function drawShow(ctx, s) {
    const F = fordonOf(s.id), own = g.hasFordon(s.id), c = own ? g.fordonFarg(s.id) : F.colors[0];
    // en gummimatta under, fordonet, prislappen på en liten skylt
    const hw = (s.hw || 17) + 1; ctx.fillStyle = 'rgba(40,40,46,.35)'; ctx.fillRect(s.x - hw, s.y - 3, hw * 2, 6);
    drawVehicle(ctx, s.id, s.x, s.y, 'right', c, 0);
    const lbl = own ? $t('DIN') : String(F.price), w = textW(SMALL, lbl) + 6, lx = Math.round(s.x - w / 2), ly = s.y + 5;
    ctx.fillStyle = '#3a3a42'; ctx.fillRect(s.x, ly - 2, 1, 2);
    ctx.fillStyle = own ? '#46a35a' : '#f0d048'; ctx.fillRect(lx, ly, w, 9);
    ctx.fillStyle = own ? '#2a6a3a' : '#8a6a2a'; ctx.fillRect(lx, ly + 8, w, 1);
    ctxText(ctx, SMALL, lbl, lx + 3, ly + 2, own ? '#f4f1ea' : '#3a2a10');
  }
  function drawKenta(ctx) {
    // Kenta skruvar på den röda moppen på lyften (vänder sig mot en när man kommer nära)
    drawVehicle(ctx, 'moppe', (LIFT.x0 + LIFT.x1) / 2 + 6, LIFT.y - 6, 'left', '#d9433b', 0);
    const near = Math.hypot(walker.px - KENTA_POS.x, walker.py - KENTA_POS.y) < 70;
    const dir = near ? 'left' : kentaLook === 'left' && talkK.active() ? 'left' : 'up';
    const frame = !near && Math.floor(t * 2) % 2 ? 4 : 0;
    drawPerson(ctx, KENTA_POS.x, KENTA_POS.y, KENTA, dir, frame);
    if (!near && Math.floor(t * 2) % 2) { ctx.fillStyle = '#b8c0ca'; ctx.fillRect(KENTA_POS.x + 4, KENTA_POS.y - 24, 4, 1); ctx.fillStyle = '#fff6c0'; if (Math.floor(t * 6) % 3 === 0) ctx.fillRect(KENTA_POS.x + 8, KENTA_POS.y - 25, 1, 1); }
  }
  function label(ctx) {
    const s = hover && spotAt(hover.x, hover.y);
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(2, Math.min(FW - w - 2, hover.x - w / 2))), y = Math.max(2, hover.y - 22);
    ctx.fillStyle = 'rgba(20,18,26,.9)'; ctx.fillRect(x, y, w, 11); ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      t += dt; walker.update(dt);
      const near = Math.hypot(walker.px - KENTA_POS.x, walker.py - KENTA_POS.y) < 70;
      if (!greeted && t > 0.8) { greeted = true; kSay(g.fordon.length ? $t('Välkommen tillbaka! Allt rullar som det ska? 🔧') : KENTA_SAY[0], 4); }
      if (near && !talkK.active()) { sayT -= dt; if (sayT <= 0) { sayT = 9; kSay(KENTA_SAY[1 + (sayIdx++ % (KENTA_SAY.length - 1))], 4); } }
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, 0, 0);
      const items = SHOW.map((s) => ({ fy: s.y, draw: () => drawShow(ctx, s) }));
      items.push({ fy: KENTA_POS.y, draw: () => drawKenta(ctx) });
      items.push({ fy: DRUM.y, draw: () => drawDrum(ctx) }, { fy: TIRES.y, draw: () => drawTires(ctx) }, { fy: SKYLT.y, draw: () => drawSkylt(ctx, !!g.truck) });
      items.push(...folkDrawables(A, t), selfDrawable(A, walker, t));
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      talkK.draw(ctx); talkMe.draw(ctx);
      label(ctx);
    },
    down(x, y) {
      hover = { x, y };
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(x, y) { hover = { x, y }; },
    exit() { talkK.clear(); talkMe.clear(); },
    _debug: {
      spot: (id) => { const s = spots().find((q) => q.id === id); return s ? { x: Math.round((s.r[0] + s.r[2]) / 2), y: Math.round((s.r[1] + s.r[3]) / 2) } : null; },
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      kenta: () => talkK.text(),
    },
  };
}

// ================= köpdialogen =================
// Stor bild med DIG på fordonet (från sidan, på rutigt golv), färgrutorna, farten och priset.
export function openFordon(A, id) {
  const g = A.game, F = fordonOf(id);
  if (!F) return;
  play('click');
  let col = g.hasFordon(id) ? g.fordonFarg(id) : F.colors[0];
  const draw = () => {
    const own = g.hasFordon(id), aker = g.akerMed === id;
    const swatches = F.colors.map((c) => `<button class="fd-sw${c === col ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
    const info = `<p style="font-size:var(--f2);margin:0 0 6px">${esc(F.blurb)}</p>
      <p style="font-size:var(--f1);margin:0">⚡ ${$t`<b>${F.fart.toLocaleString('sv-SE')} × så fort</b> som att gå`} · 💰 ${$t`Du har <b>${fmt(g.money)}</b>`}${own ? ` · ✅ ${$t('<b>Din!</b>')}${aker ? ` ${$t('Du åker på den.')}` : ''}` : ` · ${$t`Pris <b>${fmt(F.price)}</b>`}`}</p>`;
    const btns = [];
    if (!own) btns.push({ label: $t`🛒 Köp · ${fmt(F.price)}`, cls: 'btn-go', onClick: () => {
      const r = g.buyFordon(id, col);
      if (!r.ok) { toast(r.msg, 'bad'); play('fel'); return; }
      play('ok'); rideHud(A, true);
      toast($t`${F.icon} Grattis till ${F.den}! Du åker på den när du går ut – 🚲-knappen uppe till höger växlar mellan att åka och gå.${r.glad ? ` +${r.glad} 😊` : ''}`, 'good');
      draw();
    } });
    else {
      if (col !== g.fordonFarg(id)) btns.push({ label: $t`🎨 Måla om · ${fmt(OMLACK)}`, cls: 'btn-gold', onClick: () => { const r = g.paintFordon(id, col); if (!r.ok) { toast(r.msg, 'bad'); return; } play('ok'); toast($t('🎨 Nymålad och fin!'), 'good'); draw(); } });
      if (!aker) btns.push({ label: $t`${F.icon} Åk på den`, cls: 'btn-go', onClick: () => { g.setAker(id); rideHud(A, true); A.scene?.rideChanged?.(); play('ok'); toast($t`${F.icon} Du åker ${F.den} när du går ut.`, 'good'); draw(); } });
    }
    btns.push({ label: $t('Stäng'), onClick: closeModal });
    const dlg = openModal(`${F.icon} ${F.name}`, `<div class="fd"><canvas class="fd-big" width="96" height="56"></canvas>
      <div class="fd-side"><span class="fb-lbl">${$t('Färg')}</span><div class="fd-sws">${swatches}</div></div></div>${info}`, btns);
    const cv = dlg.querySelector('.fd-big'), c = cv.getContext('2d');
    // rutigt golv och du på fordonet
    for (let y = 0; y < 56; y += 8) for (let x = 0; x < 96; x += 8) { c.fillStyle = ((x + y) >> 3) & 1 ? '#e8e4da' : '#f4f1ea'; c.fillRect(x, y, 8, 8); }
    c.fillStyle = '#b8b2a4'; c.fillRect(0, 50, 96, 1);
    drawRide(c, id, 46, 50, 'right', 0, false, A.avatar.look, col);
    dlg.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { col = b.dataset.c; play('click'); draw(); }));
  };
  draw();
}

// ================= 🚲-knappen i HUD:en =================
// Syns när man har ett fordon. Ikonen = det man åker på (🚶 = går). Ett fordon: tryck = växla
// mellan att åka och gå. Flera: välj i en liten ruta.
let hudKey = '';
export function rideHud(A, force = false) {
  const b = typeof document !== 'undefined' && document.getElementById('hud-fordon');
  if (!b) return;
  const g = A.game, own = g.ownedFordon(), F = g.aker;
  const key = `${own.length}|${F?.id || ''}`;
  if (key === hudKey && !force) return;
  hudKey = key;
  b.classList.toggle('hidden', !own.length);
  b.textContent = F ? F.icon : '🚶';
  b.title = F ? $t`Du åker ${F.den} – tryck för att gå` : $t('Du går – tryck för att åka');
}
export function openRide(A) {
  const g = A.game, own = g.ownedFordon();
  if (!own.length) { toast($t('🚲 Köp en cykel, elsparkcykel eller moppe i GARAGET i förorten!')); return; }
  const set = (id) => {
    g.setAker(id);
    rideHud(A, true);
    A.scene?.rideChanged?.();
    play('click');
    const F = g.aker;
    toast(F ? $t`${F.icon} Du tar ${F.den} – ${F.fart.toLocaleString('sv-SE')} × så fort genom stan!` : $t('🚶 Du går. (Fordonet står parkerat tills du vill åka igen.)'), 'good');
  };
  if (own.length === 1) { set(g.akerMed ? null : own[0].id); return; }
  const rows = own.map((F) => `<button class="btn ${g.akerMed === F.id ? 'btn-gold' : 'btn-go'}" data-f="${F.id}" style="display:block;width:100%;margin:4px 0">${F.icon} ${esc(F.name)} · ${F.fart.toLocaleString('sv-SE')} ×${g.akerMed === F.id ? ` (${$t('nu')})` : ''}</button>`).join('');
  const dlg = openModal($t('🚲 Åka eller gå?'), `<p style="font-size:var(--f2);margin-top:0">${$t('Vad vill du ta genom stan?')}</p>${rows}
    <button class="btn" data-f="" style="display:block;width:100%;margin:4px 0">🚶 ${$t('Gå')}${g.akerMed ? '' : ` (${$t('nu')})`}</button>`, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { closeModal(); set(b.dataset.f || null); }));
}
