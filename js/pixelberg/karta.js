// 🎡 PIXELBERG – tivolit på berget ovanför staden ("bygg allting inklusive stadsdelarna" 2026-10-12; Carl 2026-10-13:
// "denna bygger du"). Kartan, marken, utsikten och de stillastående byggnaderna; allt som rör sig ritas av scenen
// (js/scenes/pixelberg.js). Ett pixelkorn, ljuset från sydväst, samma palett som staden.
//
// Från väster: BERGBUSSENS hållplats → entréporten PIXELBERGS TIVOLI → BILJETTLUCKAN → KARUSELLEN → det stora
// PARISERHJULET → stånden (SOCKERVADD & POPCORN, LYCKOHJULET) → BERG-OCH-DALBANAN med stationen → RADIOBILARNA
// (v0.126: tivolit växte österut, TW 1600 → 2440) → kast- och skjutstånden → SPÖKHUSET med spöktåget. Bakom allt:
// utsikten ner över Pixelstaden, floden och kullarna (parallax). Torget är stenlagt med en mosaik av färgade cirklar.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { MATSTAND } from './stand-mat.js';     // 🍦🍭🍿🍔 matstånden i full prakt (v0.131)
import { SPELSTAND } from './stand-spel.js';   // 🎰🥫🎯 spelstånden
import { STALL, MARKNAD_Y, DEKO } from './marknad.js';   // 🏮 marknadsgatan – tältstånden mitt på torget (v0.132) + dekorationerna
import { ENTRE, malaBergskylt, malaSlott } from './entre.js';   // 🎟️ entrén nere i vänstra hörnet (v0.135) + slottet på berget
import { fasadHinder, FASADER, MAINSTREET_Y } from './mainstreet.js';   // 🏪 Main Street-fasaderna
import { ladHinder } from './lador.js';   // 🪴 blomlådorna längs promenaden (v0.136)
import { temaHinder, malaVastern, TEMAN } from './teman.js';   // 🎭 temaländerna (saloonen och vattentornet på berget)
import { malaMonorail } from './monorail.js';   // 🚝 Pixelberg Express – balken på berget
import { PLATTA, PLATTA_SPOK, ENTREPL, GRANIT, ASFALT, GRAS, HACK, vnoise, platta, plattaTon, tegel, strak, markskugga, skugga, skuggEllips, brunn, galler, medaljong, konfettibit, popcorn, popcornstrut, biljett, glassklick } from './torgmark.js';   // 🧱 markens material och detaljer (omritningen 2026-12-21)

export const TW = 2560, TH = 480;
export const P = {
  HIMMEL: 200,             // ovanför: himmel och utsikten (genomskinligt i marken) – hjulet och banan reser sig mot himlen
  BAK: [200, 228],         // bakom torget: bergets kant med gräs och häcken (inte gåbart)
  TORG: [228, 470],        // tivolitorget
  TOP: 236, BOTTOM: 468,
};
// 🎟️ entrén (v0.135, js/pixelberg/entre.js): bussgatan längst ner till vänster, staketet längs y 380 med porten,
// entréplatsen med fontänen innanför. Hållplatsen och biljettluckan står utanför staketet på trottoaren.
export const HALLPLATS = { x: ENTRE.HALLPLATS.x, y: ENTRE.HALLPLATS.y };
export const PORT = { x: ENTRE.PORT.cx, y: ENTRE.STAKET_Y, w: ENTRE.PORT.w + 60, h: 112 };
export const BILJETT = { x: ENTRE.BILJETT.x - 31, y: ENTRE.BILJETT.y, w: 62 };   // biljettluckan (fasaden står på y)
export const KARUSELL = { x: 450, y: 344, rx: 66, ry: 22 };            // karusellens mittpunkt (golvet) – en ellips
export const HJUL = { x: 830, y: 232, r: 74, fot: 330 };               // pariserhjulet: navet, radien, fötterna
// stånden (v0.131 "Pixelberg i full prakt"): cx = mitten, y = fotlinjen – bilderna och det som rör sig: js/pixelberg/kiosk.js
// (matstånden: stand-mat.js, spelstånden: stand-spel.js). x/w = ståndets yta (hindren, platserna).
const KIOSK = Object.fromEntries([...MATSTAND, ...SPELSTAND].map((d) => [d.id, d]));
export const STAND = [
  { id: 'glass', cx: 574, y: 262 }, { id: 'sockervadd', cx: 708, y: 262 },
  { id: 'popcorn', cx: 1036, y: 262 }, { id: 'lycka', cx: 1150, y: 262 }, { id: 'hamburgare', cx: 1266, y: 262 },
  { id: 'kast', cx: 1994, y: 300 }, { id: 'skjut', cx: 2104, y: 300 },
].map((s) => { const def = KIOSK[s.id]; return { ...s, def, w: def.W, x: s.cx - (def.W >> 1), namn: def.namn, mat: !!def.meny }; });
// 🍽️ uteserveringarna framför matstånden: bord med randiga parasoller (propKit().cafe)
export const UTESERVERING = [
  { x: 562, y: 318, f: [0xee5e98, 0xfff6e8] }, { x: 640, y: 334, f: [0x70c0a8, 0xfff6e8] }, { x: 720, y: 318, f: [0x96bcea, 0xfff6e8] },
  { x: 1030, y: 320, f: [0xd4323a, 0xfff6e8] }, { x: 1112, y: 336, f: [0xeebc20, 0xfff6e8] }, { x: 1196, y: 320, f: [0x228c96, 0xfff6e8] }, { x: 1272, y: 336, f: [0xd4323a, 0xfff6e8] },
];
export const BANA = { x0: 1240, x1: 1590, station: { x: 1330, y: 270, w: 120 } };   // berg-och-dalbanan
// 🚗 radiobilarna: stålgolvet (x, y = bakkanten, w × h), bakväggen med skylten står längs y – bilarna kör inne på golvet
export const RADIO = { x: 1660, y: 300, w: 250, h: 118 };
// 👻 spökhuset: fasaden står på y (x … x + w); spöktåget går ut genom ingången till vänster, in i huset och ut genom
// utgången till höger, och tillbaka längs spåret framför huset till perrongen i mitten (js/pixelberg/spokhus.js)
export const SPOK = { x: 2180, y: 318, w: 200 };
export const SPOK_SPAR = { x0: SPOK.x + 48, x1: SPOK.x + 152, y0: SPOK.y - 4, y1: SPOK.y + 22, cx: SPOK.x + 100 };
export const BANKAR = [{ x: 620, y: 458 }, { x: 980, y: 458 }, { x: 1300, y: 458 }, { x: 1990, y: 458 }];
export const LYKTOR = [390, 516, 768, 952, 1470, 1630, 1940, 2150, 2420].map((x) => ({ x, y: P.TORG[0] + 10 }));
// lindarna: en rad längs häcken i luckan mellan berg-och-dalbanan och radiobilarna. (v0.136: de som stod mitt på
// promenaden framför stånden, och de som gömde sig bakom fasaderna, är borta – grönskan längs promenaden står i
// lådraden, lador.js. Carl 2026-10-14: "träden måste stå lite mer organiserat")
export const BUSKAR = [[1480, 252], [1560, 252]].map(([x, y]) => ({ x, y }));

// berg-och-dalbanans spår som en sluten kurva (x, y) i världen – tåget följer den (scenen)
export const SPAR = (() => {
  const pts = [];
  const k = [[1290, 214], [1340, 214], [1376, 120], [1410, 96], [1440, 150], [1468, 206], [1500, 160], [1530, 112], [1560, 140], [1572, 196], [1540, 214], [1470, 222], [1400, 222], [1330, 222], [1290, 214]];
  for (let i = 0; i < k.length - 1; i++) { const [ax, ay] = k[i], [bx, by] = k[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let j = 0; j < n; j++) { const u = j / n, s = (1 - Math.cos(u * Math.PI)) / 2; pts.push([ax + (bx - ax) * u, ay + (by - ay) * s]); } }
  return pts;
})();

export function hinder() {
  const o = [];
  o.push([0, 0, TW, P.TOP - 2]);                                                           // bakom torget
  // 🎟️ entrén: staketet (med öppningen i porten), den lodräta delen ner till bussgatan, bussgatan själv och sakerna utanför
  const E = ENTRE, pw = E.PORT.w >> 1;
  o.push([0, E.STAKET_Y - 6, E.PORT.cx - pw, E.STAKET_Y + 1], [E.PORT.cx + pw, E.STAKET_Y - 6, E.STAKET_X1 + 4, E.STAKET_Y + 1]);
  o.push([E.PORT.cx - pw - 14, E.STAKET_Y - 8, E.PORT.cx - pw + 2, E.STAKET_Y + 1], [E.PORT.cx + pw - 2, E.STAKET_Y - 8, E.PORT.cx + pw + 14, E.STAKET_Y + 1]);   // pelarna
  o.push([E.STAKET_X1 - 2, E.STAKET_Y, E.STAKET_X1 + 4, TH]);
  o.push(...fasadHinder(), ...temaHinder(), ...ladHinder());
  o.push([0, E.GATA[0], E.STAKET_X1, TH]);                                               // bussgatan (man står på trottoaren)
  o.push([E.KUR.x - 33, E.KUR.y - 6, E.KUR.x + 34, E.KUR.y + 2], [E.KARTA.x - 20, E.KARTA.y - 8, E.KARTA.x + 20, E.KARTA.y + 1], [E.BILJETT.x - 31, E.BILJETT.y - 20, E.BILJETT.x + 31, E.BILJETT.y - 1]);
  for (const [px, py] of E.PLANTERINGAR) o.push([px - 15, py - 6, px + 15, py + 1]);
  o.push([E.FONTAN.x - 40, E.FONTAN.y - 12, E.FONTAN.x + 40, E.FONTAN.y + 13]);
  for (const [tx, ty] of E.TOPIARY) o.push([tx - 9, ty - 4, tx + 9, ty + 1]);
  for (const [lx, ly] of E.LYKTOR) o.push([lx - 2, ly - 2, lx + 3, ly + 1]);
  for (const [bx, by] of E.BANKAR) o.push([bx - 15, by - 4, bx + 16, by + 1]);
  for (const fx of E.FLAGGOR) o.push([fx - 1, E.STAKET_Y - 10, fx + 3, E.STAKET_Y - 6]);
  for (let y = KARUSELL.y - KARUSELL.ry; y < KARUSELL.y + KARUSELL.ry; y += 3) {             // karusellen (ellipsen)
    const w = KARUSELL.rx * Math.sqrt(Math.max(0, 1 - ((y + 1.5 - KARUSELL.y) / KARUSELL.ry) ** 2));
    if (w > 2) o.push([KARUSELL.x - w, y, KARUSELL.x + w, y + 3]);
  }
  o.push([HJUL.x - 50, HJUL.fot - 6, HJUL.x + 50, HJUL.fot + 4]);                           // hjulets fot och plattform
  for (const s of STAND) {
    o.push([s.x, P.TOP - 2, s.x + s.w, s.y - 1]);
    if (s.mat) o.push([s.x - 14, s.y - 4, s.x - 4, s.y], [s.x + s.w + 4, s.y - 4, s.x + s.w + 16, s.y]);   // blomkrukan och krittavlan
  }
  for (const u of UTESERVERING) o.push([u.x - 15, u.y - 4, u.x + 16, u.y + 2]);
  for (const s of STALL) o.push([s.x + 1, s.y - 13, s.x + s.w - 1, s.y]);   // tältstånden (man går i gränden bakom och på promenaden framför)
  for (const p of DEKO.portaler) o.push([p.x0, p.y - 2, p.x0 + 3, p.y + 1], [p.x1 - 3, p.y - 2, p.x1, p.y + 1]);
  const { tekopp: K, fontan: F, bubbel: B, konfetti: KF } = DEKO;
  o.push([K.x - 40, K.y - 8, K.x + 40, K.y + 12], [F.x - 24, F.y - 6, F.x + 24, F.y + 9], [B.x - 6, B.y - 5, B.x + 7, B.y], [KF.x - 3, KF.y - 4, KF.x + 4, KF.y]);
  for (const l of DEKO.lyktor) o.push([l.x - 2, l.y - 2, l.x + 4, l.y + 1]);
  o.push([BANA.station.x, BANA.station.y - 18, BANA.station.x + BANA.station.w, BANA.station.y - 1]);
  o.push([RADIO.x - 4, P.TOP - 2, RADIO.x + RADIO.w + 4, RADIO.y + RADIO.h + 2]);                // radiobilarnas bana (man åker, går inte)
  o.push([SPOK.x, P.TOP - 2, SPOK.x + SPOK.w, SPOK.y + 1]);                                       // spökhuset
  o.push([SPOK_SPAR.x0 - 6, SPOK.y, SPOK_SPAR.x1 + 7, SPOK_SPAR.y1 + 5]);                         // spöktågets spår (perrongen framför går man på)
  for (const b of BANKAR) o.push([b.x - 15, b.y - 4, b.x + 16, b.y + 1]);
  for (const l of LYKTOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const b of BUSKAR) o.push([b.x - 9, b.y - 4, b.x + 10, b.y + 1]);
  o.push([HALLPLATS.x - 2, HALLPLATS.y - 3, HALLPLATS.x + 4, HALLPLATS.y + 1]);
  return o;
}

// ---------- utsikten (parallax): kullar, floden och Pixelstaden långt där nere ----------
// (omritad 2026-12-21: klara toner i stället för disiga övergångar – blå fjäll med belysta sluttningar, gröna åsar med
// skogsdungar och åkrar, floden och staden med tak och fönster. Platta ytor, en ramp per material, ljuset från vänster.)
const UTSIKT = new Map();
export function utsiktCanvas(natt) {
  const key = String(natt);
  if (UTSIKT.has(key)) return UTSIKT.get(key);
  const W = 1200, H = 96, X = new Pix(W, H), TAU = Math.PI * 2;
  const FJ = [0x3e6482, 0x4e7898, 0x608cac, 0x7aa4c2, 0x9cbed6];
  const AS = [0x2a5a2e, 0x3a7034, 0x4c8a3c, 0x62a248, 0x82bc58];
  const AKER = [0xc8bc5c, 0x8cbc52, 0xa8c45c, 0xd8c868, 0x9a7a4c];
  const ljusVid = (f, x) => f(x + 3) - f(x - 3);                       // > 0: sluttningen vetter mot vänster (ljuset)
  const fjall = (x) => 50 + Math.sin(TAU * 1 * x / W + 0.3) * 9 + Math.sin(TAU * 4 * x / W + 2) * 5 + Math.sin(TAU * 11 * x / W) * 2;
  const as = (x) => 30 + Math.sin(TAU * 3 * x / W + 2) * 6 + Math.sin(TAU * 8 * x / W + 1) * 2;
  const flod = (x) => Math.round(H - 14 + Math.sin(TAU * 3 * x / W) * 4);
  for (let x = 0; x < W; x++) {
    // fjällen långt bort: krönet ljust, sluttningen mot ljuset en ton ljusare, foten i skugga
    const a = Math.round(H - fjall(x)), sa = ljusVid((u) => -fjall(u), x);
    const fot = 18 + Math.round(Math.sin(x / 7) * 2 + Math.sin(x / 17) * 3);
    for (let y = a; y < H; y++) {
      const dep = y - a;
      let i = sa < -0.6 ? 3 : sa < 0.4 ? 2 : 1;
      if (dep === 0) i = 4; else if (dep === 1 && i === 3) i = 4; else if (dep > fot) i = Math.max(1, i - 1);   // ljus kam, mörkare fot
      X.px(x, y, FJ[i]);
    }
    // de gröna åsarna: skogsdungar som buktar upp över krönet, åkrar i rader längre ner
    const skog = vnoise(x, 0, 14, 802), bula = skog > 0.5 ? Math.round((skog - 0.5) * 8 * Math.abs(Math.sin(x * 0.7))) : 0;
    const b = Math.round(H - as(x)), sb = ljusVid((u) => -as(u), x);
    for (let y = b - bula; y < H; y++) {
      const dep = y - b;
      let c;
      if (dep < 0) c = dep === -bula ? AS[2] : AS[1];                 // trädtopparna
      else if (dep === 0) c = skog > 0.5 ? AS[1] : AS[4];
      else if (dep < 5) c = AS[sb < -0.3 ? 3 : 2];
      else {
        const rad = Math.floor((dep - 5) / 5), lx = x + dep * 2, cell = Math.floor(lx / 34);
        const ty = hash(cell, rad, 803);
        c = ty < 0.45 ? AS[sb < -0.3 ? 3 : 2] : AKER[(ty * 7 | 0) % AKER.length];
        if ((dep - 5) % 5 === 0 || lx % 34 === 0) c = AS[1];        // häckarna mellan åkrarna
        if (ty > 0.45 && ((lx + dep) % 3 === 0)) c = mul(c, 0.88);  // plogfårorna
      }
      X.px(x, y, c);
    }
    // floden: mörk strand, vattnet i två toner och glitter
    const fy = flod(x);
    X.px(x, fy - 1, AS[1]);
    for (let y = fy; y < fy + 3; y++) X.px(x, y, y === fy ? 0x3d86b6 : y === fy + 1 ? ((x % 17) < 3 ? 0xd8f0fa : 0x55a0cc) : 0x7cbee0);
    X.px(x, fy + 3, AS[2]);
  }
  // staden: hus med ljus vänsterkant, skuggad högerkant, tak och fönsterrader
  const TAK = [0xb84a3a, 0x5a6a7a, 0x4a8a7a, 0x8a5a4a];
  const fonster = [];
  for (let k = 0; k < 90; k++) {
    const x = 140 + Math.floor(hash(k, 1, 51) * 900), w = 4 + Math.floor(hash(k, 2, 51) * 7), hog = hash(k, 4, 51) > 0.85, h = 5 + Math.floor(hash(k, 3, 51) * (hog ? 22 : 10));
    const c = [0xe4d2b0, 0xd0bca0, 0xbcd0e0, 0xf0d6c4, 0xb4bccc][k % 5], y0 = H - 8 - h - Math.round(Math.sin(TAU * 3 * x / W) * 3);
    for (let y = y0; y < y0 + h; y++) for (let i = 0; i < w; i++) {
      let col = i === 0 ? mix(c, 0xffffff, 0.35) : i === w - 1 ? mul(c, 0.74) : c;
      if (y === y0 + h - 1) col = mul(c, 0.66);
      if ((y - y0) % 3 === 1 && i % 2 === 1 && i < w - 1 && y < y0 + h - 1) { col = 0x46587a; fonster.push([x + i, y]); }
      X.px(x + i, y, col);
    }
    if (hog) { X.hl(x - 0, y0 - 1, w, mul(c, 0.6)); if (h > 14) X.px(x + (w >> 1), y0 - 2, 0x8a8a9a); }
    else { const t = TAK[k % TAK.length]; X.hl(x - 1, y0 - 1, w + 2, t); X.hl(x, y0 - 2, w, mix(t, 0xffffff, 0.25)); X.px(x - 1, y0 - 1, mul(t, 0.7)); }
  }
  if (natt) {
    const d = X.d;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] *= 0.3; d[i + 1] *= 0.38; d[i + 2] *= 0.62; }
    for (const [fx, fy] of fonster) if (hash(fx, fy, 52) > 0.45) X.px(fx, fy, 0xffd870);
  }
  const cv = X.flush(); UTSIKT.set(key, cv); return cv;
}

// ---------- marken (en gång) ----------
// (omritad 2026-12-21: «marken ska få mönster och markskuggor under stånden». Plattor i förband med ljus överkant,
// rosa stråk av smågatsten med kantsten, medaljonger i korsningarna, brunnslock och galler, konfetti där det firas,
// popcorn vid popcornståndet och markskuggor under allt som står. Materialen: js/pixelberg/torgmark.js.)
const M_PLATTA = 1, M_STRAK = 2, M_TEGEL = 3, M_ANNAT = 4;
export function paintGround() {
  const X = new Pix(TW, TH), MAT = new Uint8Array(TW * TH);
  const D = X.d;   // (direkt i bilddatan: marken är ogenomskinlig, ingen blandning behövs)
  const satt = (x, y, c, m) => { if (x < 0 || y < 0 || x >= TW || y >= TH) return; const i = y * TW + x, k = i << 2; D[k] = (c >> 16) & 255; D[k + 1] = (c >> 8) & 255; D[k + 2] = c & 255; D[k + 3] = 255; MAT[i] = m; };
  // bergets topp: en klippkant mot utsikten, gräs i fläckar med tuvor, en klippt häck längs torgets bakkant
  const BERG = [0x5a544c, 0x766e62, 0x948a7a, 0xb0a692];
  for (let x = 0; x < TW; x++) {
    const kant = P.HIMMEL + 6 + Math.round(Math.sin(x / 37) * 3 + Math.sin(x / 11) * 1.5);
    const sten = Math.floor((x + Math.round(Math.sin(x / 5) * 2)) / 7), sx = (x + Math.round(Math.sin(x / 5) * 2)) - sten * 7;
    for (let y = kant - 4; y < kant; y++) { const j = y - kant + 4; satt(x, y, j === 0 ? BERG[3] : sx === 0 ? BERG[0] : sx === 1 || j === 1 ? BERG[2] : j === 3 ? BERG[0] : BERG[1], M_ANNAT); }
    for (let y = kant; y < P.TORG[0] - 6; y++) {
      const n = vnoise(x, y, 11, 811) * 0.6 + vnoise(x, y, 4, 812) * 0.4;
      satt(x, y, y === kant ? GRAS[1] : GRAS[n < 0.38 ? 2 : n < 0.62 ? 3 : 4], M_ANNAT);
    }
    for (let y = kant + 2; y < P.TORG[0] - 10; y++) {
      const h = hash(x, y, 813);
      if (h > 0.93) { X.px(x, y, GRAS[1]); X.px(x, y - 1, GRAS[5]); }                              // tuvor: ett strå med ljus topp
      else if (h < 0.0025) { const f = [0xf6f4ec, 0xf6d23a, 0xe07aa2, 0x9a7ae0][(hash(x, y, 814) * 4) | 0]; X.px(x, y, f); X.px(x + 1, y, mul(f, 0.8)); X.px(x, y + 1, GRAS[1]); }   // blommor
    }
  }
  // häcken: rundade buskar om nio pixlar, ljus ovansida och vänstersida, löv med skugga under, mörk fot
  for (let x = 0; x < TW; x++) {
    const u = ((x % 9) + 9) % 9, top = P.TORG[0] - 10 + Math.round(1.6 - Math.sin((u + 0.5) / 9 * Math.PI) * 1.8);
    for (let y = top; y < P.TORG[0]; y++) {
      const j = y - top;
      let c = j === 0 ? (u < 5 ? HACK[4] : HACK[3]) : j < 3 ? (u < 4 ? HACK[3] : HACK[2]) : y >= P.TORG[0] - 2 ? HACK[1] : HACK[2];
      if (u === 8 && j > 1) c = HACK[1];
      if (y === P.TORG[0] - 1) c = HACK[0];
      satt(x, y, c, M_ANNAT);
    }
    for (let y = top + 2; y < P.TORG[0] - 2; y++) if (hash(x >> 1, y >> 1, 815) > 0.72 && !(x & 1) && !(y & 1)) { X.px(x, y, HACK[3]); X.px(x + 1, y + 1, HACK[1]); }   // löven
  }
  // torget: plattor i förband (Spökgränd har gamla grå gatsten med mossa i fogarna)
  const PM = [mix(PLATTA[1], PLATTA[2], 0.5), mix(PLATTA[2], PLATTA[3], 0.5)], SM = [mix(PLATTA_SPOK[1], PLATTA_SPOK[2], 0.5), mix(PLATTA_SPOK[2], PLATTA_SPOK[3], 0.5)];
  for (let y = P.TORG[0]; y < TH; y++) {
    const r = y >> 3, off = (r & 1) * 6, ly = y - r * 8;
    let sist = -1, R = PLATTA, v = 0, d = 0, m0 = 0, m1 = 0;
    for (let x = 0; x < TW; x++) {
      const xx = x + off, k = (xx / 12) | 0, lx = xx - k * 12;
      if (k !== sist) { sist = k; const px = k * 12 - off; R = px > 2135 && px + hash(px, r * 8, 816) * 30 > 2165 ? PLATTA_SPOK : PLATTA; v = hash(k, r, 70); d = hash(k, r, 71); m0 = R === PLATTA ? PM[0] : SM[0]; m1 = R === PLATTA ? PM[1] : SM[1]; }
      let c = plattaTon(R, m0, m1, v, d, lx, ly, 12, 8);
      if (c === PLATTA_SPOK[0] && hash(x >> 1, y, 817) > 0.7) c = 0x5a6a4a;
      satt(x, y, c, M_PLATTA);
    }
  }
  // 🌸 stråken: rosa smågatsten med kantsten – längs stånden, från porten upp till fontänen och ner mot gränderna
  const strakM = (x0, y0, x1, y1) => { strak(X, x0, y0, x1, y1, TW); for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(TW, x1); x++) MAT[y * TW + x] = M_STRAK; };
  strakM(200, 289, 1656, 304);                      // huvudstråket framför stånden
  strakM(200, 289, 241, ENTRE.STAKET_Y + 1);        // från porten upp till fontänen
  strakM(1914, 340, 2172, 355);                     // förbi kast- och skjutstånden
  for (const sx of [672, 983, 1421]) strakM(sx, 300, sx + 17, MARKNAD_Y - 46);   // ner mot Ballonggatan, Tekoppstorget och Fontäntorget
  // 🧱 ministadens gator (v0.132): tegelpromenaden framför marknadsgatan, gången bakom den och tvärgränderna mellan
  // grupperna av tältstånd – tegel i halvstensförband, kantsten av granit mot torgets plattor
  const gata = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(TW, x1); x++) {
      const c = y === y0 || x === x0 || y === y1 - 1 || x === x1 - 1 ? GRANIT[1] : y === y0 + 1 ? GRANIT[3] : y === y1 - 2 ? GRANIT[2] : tegel(x, y);
      satt(x, y, c, M_TEGEL);
    }
  };
  gata(ENTRE.STAKET_X1 + 6, MARKNAD_Y + 6, TW, TH - 6);                   // promenaden framför (börjar innanför entréstaketet)
  gata(ENTRE.STAKET_X1 + 6, MARKNAD_Y - 46, TW, MARKNAD_Y - 14);          // gången bakom tältstånden
  const sorterade = [...STALL].sort((a, b) => a.x - b.x);
  for (let i = 0; i < sorterade.length - 1; i++) { const a = sorterade[i], b = sorterade[i + 1], x0 = a.x + a.w + 3, x1 = b.x - 3; if (x1 - x0 >= 14) gata(x0, MARKNAD_Y - 46, x1, MARKNAD_Y + 7); }
  // medaljongerna: i stråkens korsningar och längs promenaden
  const MF = [[0xe04848, 0xf0c030], [0x3a7bd5, 0xf4f1ea], [0x46a35a, 0xf0c030], [0xd060a0, 0xf4f1ea], [0x228c96, 0xf0c030]];
  [[220, 350, 15], [679, 296, 15], [991, 296, 15], [1429, 296, 15], [540, 446, 20], [1004, 446, 20], [1436, 446, 20], [1890, 446, 20], [2290, 446, 18]]
    .forEach(([cx, cy, r], i) => medaljong(X, cx, cy, r, MF[i % MF.length][0], MF[i % MF.length][1], i));
  // 🎟️ entrén: bussgatan längst ner (asfalt med lagningar och sprickor, kantsten och en gul linje), trottoaren av plattor
  // utanför staketet, entréplatsen innanför med rabatten runt fontänen – och PIXELBERG-bokstäverna + slottet uppe på berget
  const E = ENTRE;
  for (let y = E.GATA[0]; y < TH; y++) for (let x = 0; x < E.STAKET_X1 + 2; x++) {
    const n = vnoise(x, y, 18, 818);
    let c = ASFALT[n < 0.32 ? 1 : n < 0.7 ? 2 : 3];
    if (hash(x >> 2, y >> 1, 819) > 0.985) c = ASFALT[4];
    if (y === E.GATA[0]) c = GRANIT[4]; else if (y === E.GATA[0] + 1) c = GRANIT[2]; else if (y === E.GATA[0] + 2) c = GRANIT[0]; else if (y === E.GATA[0] + 3) c = ASFALT[0];
    if (y === E.GATA[0] + 18 && (x % 16) < 8) c = 0xf0d060; else if (y === E.GATA[0] + 19 && (x % 16) < 8) c = 0xb8a048;
    satt(x, y, c, M_ANNAT);
  }
  for (const [cx0, cy0, len] of [[40, 448, 26], [196, 458, 18], [270, 445, 14]]) for (let i = 0; i < len; i++) { const cx = cx0 + i, cy = cy0 + Math.round(Math.sin(i * 0.9 + cx0) * 1.3 + i * 0.12); X.px(cx, cy, ASFALT[0]); X.px(cx, cy - 1, ASFALT[4]); }   // sprickorna
  for (let y = E.STAKET_Y + 2; y < E.GATA[0]; y++) for (let x = 0; x < E.STAKET_X1; x++) satt(x, y, platta(x, y, ENTREPL, 10, 10, 58), M_PLATTA);
  for (let x = 0; x < E.STAKET_X1; x++) X.px(x, E.STAKET_Y + 1, GRANIT[2]);
  galler(X, 146, E.GATA[0] + 4, 12, 4);
  // rabatterna: kantsten av granit, gräs och blommor i klungor (ljus ovansida, blad under)
  const rab = (cx, cy, rx, ry) => {
    for (let y = -ry - 3; y <= ry + 3; y++) for (let x = -rx - 3; x <= rx + 3; x++) {
      const d = Math.hypot(x / (rx + 3), y / (ry + 3)); if (d > 1 || Math.hypot(x / rx, y / ry) < 0.72) continue;
      let c;
      if (d > 0.9) c = x + y < 0 ? GRANIT[3] : GRANIT[1];
      else if (d > 0.84) c = GRANIT[0];
      else { const n = vnoise(cx + x, cy + y, 5, 820); c = GRAS[n < 0.4 ? 2 : n < 0.7 ? 3 : 4]; }
      satt(cx + x, cy + y, c, M_ANNAT);
    }
    for (let y = -ry; y <= ry; y += 3) for (let x = -rx; x <= rx; x += 3) {
      const e = Math.hypot(x / rx, y / ry), d = Math.hypot(x / (rx + 3), y / (ry + 3)); if (e < 0.8 || d > 0.8) continue;
      if (hash(cx + x, cy + y, 821) < 0.35) continue;
      const f = [0xe0383c, 0xf0c030, 0xf06aa0, 0xf6f4ec, 0x9a7ae0][(hash(cx + x, cy + y, 822) * 5) | 0], px = cx + x + ((hash(x, y, 823) * 2) | 0), py = cy + y;
      X.px(px, py, mix(f, 0xffffff, 0.35)); X.px(px + 1, py, f); X.px(px, py + 1, f); X.px(px + 1, py + 1, mul(f, 0.7)); X.px(px + 1, py + 2, GRAS[0]);
    }
  };
  rab(E.FONTAN.x, E.FONTAN.y, 46, 20);
  for (const [px, py] of [[52, 300], [278, 300]]) rab(px, py, 12, 6);
  malaBergskylt(X, 166, 196); malaSlott(X, 680, 204); malaVastern(X, 1760, 206); malaMonorail(X, TW);
  // radiobilarnas golv: stålplattor med nitar och en blank strimma – bilarna lämnar inga spår
  for (let y = RADIO.y; y < RADIO.y + RADIO.h; y++) for (let x = RADIO.x; x < RADIO.x + RADIO.w; x++) {
    const lx = x - RADIO.x, ly = y - RADIO.y, px = lx % 25, py = ly % 17;
    let c = hash(Math.floor(lx / 25), Math.floor(ly / 17), 58) > 0.5 ? 0x50545e : 0x4a4e58;
    if (px === 0 || py === 0) c = 0x363a44; else if (px === 1 || py === 1) c = 0x62666f;
    if ((px === 3 || px === 22) && (py === 3 || py === 14)) c = 0x7a7e88;
    if (Math.abs((lx - ly * 1.6) % 90) < 2) c = 0x6a707c;
    satt(x, y, c, M_ANNAT);
  }
  // 🪦 kyrkogården i Spökgränd: vissnat gräs i fläckar och en grusgång mellan gravarna
  const KG = TEMAN.KYRKOGARD, VISSEN = [0x3e4632, 0x4e5638, 0x5e6440, 0x70744c];
  for (let y = KG.y0 - 2; y < KG.y1 + 2; y++) for (let x = KG.x0; x < Math.min(TW, KG.x1); x++) {
    const n = vnoise(x, y, 7, 824);
    let c = VISSEN[n < 0.3 ? 0 : n < 0.55 ? 1 : n < 0.8 ? 2 : 3];
    if (Math.abs(y - 281 - Math.round(Math.sin(x / 19) * 2)) < 2) c = y % 2 ? 0x8a8070 : 0x9a9080;
    if (hash(x, y, 825) > 0.94) { c = VISSEN[3]; X.px(x, y - 1, 0x8a8a5a); }
    satt(x, y, c, M_ANNAT);
  }
  // spöktågets spår (en U-sväng framför spökhuset) och perrongen av gamla plankor
  const { x0, x1, y1, cx } = SPOK_SPAR;
  const sliper = (x, y, ligg) => { if (ligg) { X.rect(x - 4, y, 9, 2, 0x5a4a3a); X.hl(x - 4, y, 9, 0x7a6450); } else { X.rect(x, y - 4, 2, 9, 0x5a4a3a); X.vl(x, y - 4, 9, 0x7a6450); } };
  for (let y = SPOK.y; y <= y1; y += 4) { sliper(x0 - 1, y, true); sliper(x1 - 1, y, true); }
  for (let x = x0; x <= x1; x += 4) sliper(x, y1 - 1, false);
  for (const [ax, ay, bx, by] of [[x0, SPOK.y, x0, y1], [x1, SPOK.y, x1, y1], [x0, y1, x1, y1]]) {
    if (ax === bx) for (let y = ay; y <= by + 3; y++) { X.px(ax - 3, y, 0x8a8a98); X.px(ax + 3, y, 0x8a8a98); X.px(ax - 2, y, 0xb8b8c4); X.px(ax + 4, y, 0x5a5a66); }
    else for (let x = ax - 3; x <= bx + 3; x++) { X.px(x, ay - 3, 0x8a8a98); X.px(x, ay + 3, 0x8a8a98); X.px(x, ay - 4, 0xb8b8c4); X.px(x, ay + 4, 0x5a5a66); }
  }
  for (let y = y1 + 6; y < y1 + 14; y++) for (let x = cx - 26; x < cx + 26; x++) {
    const p = (x - cx + 26) % 9;
    satt(x, y, y === y1 + 6 ? 0xc89a68 : p === 0 ? 0x6a4a2a : p === 1 ? 0xb88a58 : hash(Math.floor((x - cx) / 9), y >> 2, 60) > 0.5 ? 0xa87a48 : 0x98683a, M_ANNAT);
  }
  // 🕳️ brunnslock och avloppsgaller
  for (const [bx, by] of [[118, 250], [560, 352], [905, 346], [1182, 358], [1540, 318], [2060, 347], [2120, 262], [760, 262]]) brunn(X, bx, by, 6);
  for (const [gx, gy] of [[760, 305], [1100, 305], [1560, 305], [1990, 356], [470, 305], [300, 372]]) galler(X, gx, gy, 10, 4);
  // 🎉 konfetti: lite överallt, mycket vid karusellen, porten, gränderna och torgen
  const fest = [[KARUSELL.x, KARUSELL.y, 120, 0.16], [DEKO.konfetti.x, DEKO.konfetti.y, 80, 0.3], [PORT.x, ENTRE.STAKET_Y - 20, 80, 0.18], [DEKO.tekopp.x, DEKO.tekopp.y, 70, 0.12], [DEKO.fontan.x, DEKO.fontan.y, 70, 0.12], [HJUL.x, HJUL.fot + 10, 80, 0.1],
    ...DEKO.portaler.map((p) => [(p.x0 + p.x1) / 2, p.y, 60, 0.08])];
  const festKol = [];   // (per kolumn: de festplatser som når dit – så att loopen bara räknar på dem)
  for (let gx = 0; gx < TW; gx += 4) festKol.push(fest.filter(([fx, , r]) => Math.abs(gx + 1 - fx) < r + 3));
  for (let gy = P.TORG[0] + 2; gy < TH - 4; gy += 4) for (let gx = 0; gx < TW - 2; gx += 4) {
    const x = gx + ((hash(gx, gy, 830) * 3) | 0), y = gy + ((hash(gx, gy, 831) * 3) | 0), m = MAT[y * TW + x];
    if (m === 0 || m === M_ANNAT) continue;
    let p = 0.012;
    const nara = festKol[gx >> 2];
    for (let i = 0; i < nara.length; i++) { const [fx, fy, r, a] = nara[i]; const dx = x - fx, dy = (y - fy) * 1.6; if (dx > r || dx < -r) continue; const d = Math.sqrt(dx * dx + dy * dy); if (d < r) p += a * (1 - d / r); }
    if (hash(gx, gy, 832) < p) konfettibit(X, x, y, (hash(gx, gy, 833) * 64) | 0);
  }
  // 🍿 popcorn som spillts framför popcornståndet och vid borden, en vält strut, glass och biljettstumpar
  const pc = STAND.find((s) => s.id === 'popcorn');
  if (pc) for (let y = pc.y + 2; y < pc.y + 72; y += 3) for (let x = pc.cx - 70; x < pc.cx + 70; x += 3) {
    const d = Math.hypot((x - pc.cx - 6) / 70, (y - pc.y - 14) / 50);
    if (d < 1 && hash(x, y, 834) < 0.34 * (1 - d) ** 1.4) popcorn(X, x + ((hash(x, y, 835) * 2) | 0), y, hash(x, y, 836) > 0.5);
  }
  for (const u of UTESERVERING.slice(3)) for (let k = 0; k < 7; k++) popcorn(X, u.x - 18 + Math.floor(hash(u.x, k, 837) * 36), u.y + 2 + Math.floor(hash(u.y, k, 838) * 8), k & 1);
  if (pc) popcornstrut(X, pc.cx + 22, pc.y + 36);
  const gl = STAND.find((s) => s.id === 'glass'), sv = STAND.find((s) => s.id === 'sockervadd');
  if (gl) { glassklick(X, gl.cx + 18, gl.y + 14); glassklick(X, gl.cx - 30, gl.y + 50, 0xf4ecd8); }
  if (sv) for (let k = 0; k < 9; k++) { const x = sv.cx - 30 + Math.floor(hash(k, 1, 839) * 60), y = sv.y + 6 + Math.floor(hash(k, 2, 839) * 22); X.px(x, y, 0xffd2e6); X.px(x + 1, y, 0xf898c0); X.px(x, y + 1, 0xd8a8c8); }   // sockervaddstussar
  for (const [bx, by] of [[168, 404], [244, 414], [300, 396], [236, 330], [420, 300], [1350, 290]]) biljett(X, bx, by);
  // 🌑 markskuggorna: ljuset uppifrån vänster – under och till höger om allt som står på marken
  for (const s of STAND) markskugga(X, s.x, s.x + s.w - 1, s.y, 7, 5);
  for (const Fa of FASADER) markskugga(X, Fa.x - 2, Fa.x + Fa.w + 1, MAINSTREET_Y, 6, 4);
  for (const s of STALL) markskugga(X, s.x, s.x + s.w - 1, s.y, 5, 3);
  markskugga(X, BILJETT.x, BILJETT.x + BILJETT.w - 1, BILJETT.y, 5, 3);
  markskugga(X, BANA.station.x, BANA.station.x + BANA.station.w - 1, BANA.station.y, 6, 4);
  markskugga(X, SPOK.x, SPOK.x + SPOK.w - 1, SPOK.y, 8, 5);
  markskugga(X, RADIO.x, RADIO.x + RADIO.w - 1, RADIO.y, 4, 4);
  markskugga(X, HJUL.x - 50, HJUL.x + 50, HJUL.fot, 4, 3);
  skuggEllips(X, KARUSELL.x + 6, KARUSELL.y + 4, KARUSELL.rx + 4, KARUSELL.ry + 3);
  for (let x = 0; x < TW; x++) { skugga(X, x, P.TORG[0]); if (bayer(x, P.TORG[0] + 1) < 0.5) skugga(X, x, P.TORG[0] + 1); }   // häckens skugga på plattorna
  return X.flush();
}

// ---------- byggnaderna (cachade bilder) ----------
const CACHE = new Map();
function bild(nyckel, w, h, fn) { if (CACHE.has(nyckel)) return CACHE.get(nyckel); const X = new Pix(w, h); fn(X); const c = X.flush(); CACHE.set(nyckel, c); return c; }
// biljettluckan: rödvitrandig kiosk med kupoltak, luckan och skylten BILJETTER
export function biljettBild(natt) {
  const W = BILJETT.w, H = 46;
  return bild(`biljett${natt}`, W, H + 18, (X) => {
    const Y0 = 18;
    for (let y = 0; y < 18; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((17 - y) / 18) ** 2)) * (W / 2)); for (let x = -w; x < w; x++) X.px((W >> 1) + x, y, (Math.floor((x + 40) / 5) % 2) ? 0xe04848 : 0xf4f1ea); }
    X.vl(W >> 1, 0, 3, 0xf0c030); X.px(W >> 1, 0, 0xffe080);
    for (let y = Y0; y < Y0 + H; y++) for (let x = 0; x < W; x++) X.px(x, y, Math.floor(x / 6) % 2 ? 0xd8343c : 0xf4f1ea);
    X.rect(10, Y0 + 12, W - 20, 18, natt ? 0xf0c868 : 0x2a2830); X.rect(10, Y0 + 28, W - 20, 3, 0xd4a874);
    X.rect(26, Y0 + 15, 10, 13, 0xf4f1ea); X.rect(27, Y0 + 9, 8, 7, 0xd89a72); X.rect(26, Y0 + 7, 10, 3, 0x3a7bd5); X.px(29, Y0 + 12, 0x1e1a24); X.px(32, Y0 + 12, 0x1e1a24);
    const s = $t('BILJETTER'), sw = textW(SMALL, s);
    X.rect((W - sw >> 1) - 3, Y0 + 2, sw + 6, 9, 0xfff8e0); text(X, SMALL, s, (W - sw) >> 1, Y0 + 4, 0xd8343c);
    X.rect(0, Y0 + H - 4, W, 4, 0x8a2a2e);
  });
}
// berg-och-dalbanans station med skylten
export function stationBild(natt) {
  const W = BANA.station.w, H = 34;
  return bild(`station${natt}`, W, H + 16, (X) => {
    const Y0 = 16;
    for (let y = 0; y < 16; y++) { const ind = Math.round((16 - y) * 1.2); X.hl(ind, y, W - ind * 2, y % 3 ? 0x3a3a46 : 0x5a5a66); }
    for (let y = Y0; y < Y0 + H; y++) for (let x = 0; x < W; x++) X.px(x, y, x % 10 < 2 ? 0x8a2a2e : 0xd8343c);
    X.rect(8, Y0 + 8, W - 16, 16, natt ? 0xf0c868 : 0x2a2830);
    const s = $t('BERG-OCH-DALBANAN'), sw = textW(SMALL, s);
    X.rect((W - sw >> 1) - 3, Y0 + 1, sw + 6, 9, 0xfff8e0); text(X, SMALL, s, (W - sw) >> 1, Y0 + 3, 0xd8343c);
    X.rect(0, Y0 + H - 3, W, 3, 0x5a2a2e);
  });
}
// berg-och-dalbanans ställning och spår (stillastående – tåget ritas av scenen)
export function banaBild() {
  return bild('bana', TW, TH, (X) => {
    for (let i = 0; i < SPAR.length; i += 9) {                                                     // stolparna ner till marken
      const [x, y] = SPAR[i]; if (y > 214) continue;
      for (let yy = Math.round(y) + 3; yy < 226; yy++) { X.px(Math.round(x), yy, 0xa8a8b4); X.px(Math.round(x) + 1, yy, 0x7a7a88); }
      if (i % 27 === 0) for (let yy = Math.round(y) + 8; yy < 226; yy += 10) X.hl(Math.round(x) - 4, yy, 9, 0x8a8a98);
    }
    for (let i = 0; i < SPAR.length; i++) {                                                        // rälsen
      const [x, y] = SPAR[i]; X.px(x, y, 0xe04848); X.px(x, y + 1, 0xb8343c); X.px(x, y + 2, 0x7a7a88);
    }
  });
}
// entréporten framifrån: två randiga pelare, en välvd skylt PIXELBERGS TIVOLI med glödlampor (natt = de lyser)
export function portBild(natt) {
  const W = PORT.w, H = PORT.h;
  return bild(`port${natt}`, W, H, (X) => {
    for (const px of [0, W - 14]) {
      for (let y = 30; y < H; y++) for (let x = 0; x < 14; x++) X.px(px + x, y, x < 2 ? 0xf8a0a0 : x > 11 ? 0x8a2a2e : Math.floor((y - x * 0.5) / 6) % 2 ? 0xd8343c : 0xf4f1ea);
      X.rect(px - 1, H - 4, 16, 4, 0x6a645c); X.rect(px - 1, 26, 16, 5, 0xf0c030); X.hl(px - 1, 26, 16, 0xffe080);
      X.rect(px + 3, 18, 8, 8, 0xf0c030); X.px(px + 6, 15, 0xe04848); X.rect(px + 5, 16, 4, 2, 0xe04848);
    }
    for (let x = 0; x < W; x++) {   // skylten: en båge
      const top = 4 + Math.round(Math.pow((x - W / 2) / (W / 2), 2) * 10);
      for (let y = top; y < top + 16; y++) X.px(x, y, y === top ? 0xffe080 : y === top + 15 ? 0x8a6a1a : 0x2a5aa8);
      if (x % 6 === 3) X.px(x, top + 1, natt ? 0xfff6c0 : 0xf0c030);
    }
    const s = $t('PIXELBERGS TIVOLI'), sw = textW(SMALL, s);
    text(X, SMALL, s, (W - sw) >> 1, 13, 0xffe080);
  });
}
// 👻 spökhuset framifrån: ett gammalt lila trähus med två torn, brant skiffertak, sned skorsten, välvda fönster
// (gröngula på kvällen), en sned skylt SPÖKHUSET, spindelväv i hörnen, pumpor vid dörrarna; ingången till vänster
// är en gapande mun med tänder och ögon ovanför, utgången till höger. Spöket i vindsfönstret och fladdermössen ritas av scenen.
export const SPOK_H = 136;
export const SPOK_VINDSFONSTER = { x: 100, y: 34 };   // (i bilden – spöket tittar ut här)
export function spokBild(natt) {
  const W = SPOK.w, H = SPOK_H;
  return bild(`spok${natt}`, W, H, (X) => {
    const vagg = (x, y) => { const p = Math.floor(x / 6); const c = (x % 6 === 0) ? 0x2a2038 : mix(0x4a3a5e, 0x3e3050, hash(p, y >> 3, 61)); return x % 6 === 1 ? mix(c, 0xffffff, 0.08) : c; };
    const tak = (x, y, kant) => (kant ? 0x1e1828 : ((y >> 2) % 2 ? mix(0x3a3050, 0x2e2640, hash(x >> 2, y >> 2, 62)) : mix(0x2e2640, 0x262034, hash((x + 2) >> 2, y >> 2, 62))));
    // tornen: kropp + spetsigt tak
    for (const [tx, tw, ty, spets] of [[4, 32, 40, 6], [164, 32, 50, 18]]) {
      for (let y = ty; y < H; y++) for (let x = tx; x < tx + tw; x++) X.px(x, y, vagg(x, y));
      const mx = tx + (tw >> 1);
      for (let y = spets; y < ty + 2; y++) { const half = Math.round((y - spets) / (ty + 2 - spets) * (tw / 2 + 4)); for (let x = mx - half; x <= mx + half; x++) X.px(x, y, tak(x, y, x === mx - half || x === mx + half)); }
      X.vl(mx, spets - 6, 6, 0x5a5a66); X.px(mx + 1, spets - 6, 0x5a5a66); X.px(mx + 2, spets - 5, 0x5a5a66);   // flöjeln
    }
    // huvudhuset och gaveltaket
    for (let y = 54; y < H; y++) for (let x = 30; x < 170; x++) X.px(x, y, vagg(x, y));
    for (let y = 14; y < 56; y++) { const half = Math.round((y - 14) / 42 * 78); for (let x = 100 - half; x <= 100 + half; x++) { if (x < 22 || x > 178) continue; const kant = Math.abs(x - 100) >= half - 1; if (kant && hash(x, y, 63) > 0.7) continue; X.px(x, y, tak(x, y, kant)); } }
    for (let y = 52; y < 56; y++) for (let x = 22; x < 179; x++) X.px(x, y, y === 52 ? 0x4a4060 : 0x1e1828);   // takfoten
    for (let y = 16; y < 40; y++) { const l = Math.floor((40 - y) / 10); for (let x = 128 + l; x < 138 + l; x++) X.px(x, y, (x + y) % 5 === 0 ? 0x3a2a2a : mix(0x5a3a3a, 0x4a2e2e, hash(x, y >> 1, 64))); }   // skorstenen (sned)
    X.rect(126 + 2, 14, 14, 3, 0x2a1e1e);
    // fönstren
    const ljus = natt ? 0xd8f070 : 0x5a4a7a, ljus2 = natt ? 0xa8c850 : 0x4a3a68;
    const fonster = (fx, fy, fw, fh) => {
      for (let y = fy - 2; y < fy + fh + 2; y++) for (let x = fx - 2; x < fx + fw + 2; x++) { const top = fy + Math.round(Math.pow((x - fx - fw / 2) / (fw / 2 + 2), 2) * 4); if (y >= top - 2) X.px(x, y, 0x1e1828); }
      for (let y = fy; y < fy + fh; y++) for (let x = fx; x < fx + fw; x++) { const top = fy + Math.round(Math.pow((x - fx - fw / 2) / (fw / 2), 2) * 4); if (y < top) continue; X.px(x, y, (x - fx === (fw >> 1) || y - fy === (fh >> 1)) ? 0x1e1828 : (y - fy) < 3 ? ljus2 : ljus); }
    };
    fonster(50, 62, 16, 20); fonster(134, 62, 16, 20); fonster(14, 54, 12, 16); fonster(174, 62, 12, 16);
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d <= 8) X.px(100 + x, 34 + y, d > 6.5 ? 0x1e1828 : ljus); }   // vindsfönstret (runt)
    for (let k = 0; k < 14; k++) X.px(146 + Math.round(k * 0.5), 60 + k, 0x2a1e30), X.px(147 + Math.round(k * 0.5), 60 + k, 0x5a3a5e);   // en lucka som hänger snett
    // skylten SPÖKHUSET – ett snett bräde
    const s = $t('SPÖKHUSET'), sw = textW(BIG, s), bw = Math.min(W - 70, Math.max(70, sw + 14)), bx = (W - bw) >> 1;
    for (let x = bx; x < bx + bw; x++) { const o = Math.round((x - bx) / bw * 3); for (let y = 86 + o; y < 100 + o; y++) X.px(x, y, y === 86 + o ? 0xb88a58 : (x - bx) % 23 === 0 ? 0x5a3a1e : mix(0x8a5a2e, 0x7a4e26, hash(x >> 3, y, 65))); }
    text(X, BIG, s, (W - sw) >> 1, 91, 0x1e3a1e); text(X, BIG, s, (W - sw) >> 1, 90, natt ? 0xa8ff78 : 0x78d850);
    for (const dx of [bx + 3, bx + bw - 4]) X.px(dx, 89 + Math.round((dx - bx) / bw * 3), 0xd8d8e0);
    for (let k = 0; k < 3; k++) { const dx = (W >> 1) - 18 + k * 17; X.vl(dx, 98, 2 + k % 2 * 2, natt ? 0xa8ff78 : 0x78d850); }   // färgen som rinner
    // dörrarna: ingången (munnen) och utgången
    for (const [dx, mun] of [[36, true], [140, false]]) {
      for (let y = H - 34; y < H; y++) for (let x = dx - 3; x < dx + 27; x++) { const top = H - 34 + Math.round(Math.pow((x - dx - 12) / 15, 2) * 8); if (y >= top) X.px(x, y, (x < dx || x >= dx + 24 || y < top + 2) ? 0x6a4a3a : 0x0e0a14); }
      if (mun) {
        for (let k = 0; k < 6; k++) { const tx = dx + 1 + k * 4; for (let j = 0; j < 4 - Math.abs(k % 2); j++) for (let i = j; i < 4 - j; i++) X.px(tx + i, H - 30 + j + Math.round(Math.pow((tx + 2 - dx - 12) / 15, 2) * 8), 0xf4f1ea); }
        for (const ex of [dx + 5, dx + 16]) { X.rect(ex, H - 46, 5, 5, natt ? 0xfff070 : 0xf0c030); X.rect(ex + 2, H - 44, 2, 2, 0x1e1a24); X.px(ex, H - 46, 0x3e3050); X.px(ex + 4, H - 46, 0x3e3050); }
      } else { X.rect(dx + 6, H - 46, 12, 7, 0x8a5a2e); X.hl(dx + 6, H - 46, 12, 0xb88a58); text(X, SMALL, $t('UT'), dx + 12 - (textW(SMALL, $t('UT')) >> 1), H - 45, 0xf4f1ea); }
    }
    // spindelväv i hörnen under takfoten
    for (const [wx, sx] of [[31, 1], [169, -1]]) for (let k = 0; k < 4; k++) { const v = k * Math.PI / 8; for (let j = 0; j < 14; j++) X.px(wx + Math.round(Math.cos(v) * j) * sx, 56 + Math.round(Math.sin(v) * j), 0xd8d8e8, 0.7); for (const r of [5, 10]) for (let j = 0; j <= 6; j++) { const u = j / 6 * Math.PI / 2; X.px(wx + Math.round(Math.cos(u) * r) * sx, 56 + Math.round(Math.sin(u) * r), 0xd8d8e8, 0.6); } }
    // pumporna vid dörrarna
    for (const px of [70, 124]) {
      for (let y = -5; y <= 5; y++) for (let x = -7; x <= 7; x++) if ((x / 7) ** 2 + (y / 5) ** 2 <= 1) X.px(px + x, H - 6 + y, Math.abs(x) % 4 === 0 ? 0xc85a10 : x < -2 ? 0xf8a040 : 0xe87a20);
      X.rect(px - 1, H - 13, 2, 3, 0x4a7a2a);
      const o = natt ? 0xfff070 : 0x3a1e0a; X.px(px - 3, H - 8, o); X.px(px - 2, H - 8, o); X.px(px + 2, H - 8, o); X.px(px + 3, H - 8, o); X.hl(px - 3, H - 4, 7, o); X.px(px - 1, H - 5, o); X.px(px + 1, H - 5, o);
    }
  });
}
// 🚗 radiobilarnas bakvägg: två randiga stolpar med strömnätet emellan, den stora skylten RADIOBILAR med glödlampor,
// en mörkblå vägg med blixtar och ett rutigt racingband, och den stoppade gummikanten nederst (står på RADIO.y)
export const RADIO_H = 78;
export function radioBild(natt) {
  const W = RADIO.w, H = RADIO_H;
  return bild(`radio${natt}`, W, H, (X) => {
    const V0 = 32;
    for (let y = V0; y < H - 6; y++) for (let x = 6; x < W - 6; x++) {
      let c = (x - 6) % 30 === 0 ? 0x1a2244 : y === V0 ? 0x3a4888 : mix(0x26325e, 0x202a52, hash(Math.floor(x / 30), y >> 2, 59));
      if (y >= V0 + 4 && y < V0 + 8) c = ((x >> 2) + ((y - V0 - 4) >> 1)) % 2 ? 0xf4f1ea : 0x1e1a24;   // racingbandet
      X.px(x, y, c);
    }
    for (let k = 0; k < 5; k++) {   // blixtarna
      const bx = 24 + k * 50, by = V0 + 14;
      const B = ['..###', '.###.', '####.', '..##.', '.##..', '##...', '#....'];
      B.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') X.px(bx + i, by + j * 2, natt ? 0xfff070 : 0xf0c030), X.px(bx + i, by + j * 2 + 1, natt ? 0xffe050 : 0xd8a820); });
    }
    for (const px of [0, W - 6]) {   // stolparna
      for (let y = 6; y < H - 2; y++) for (let x = 0; x < 6; x++) X.px(px + x, y, x === 0 ? 0xf8a0a0 : x === 5 ? 0x8a2a2e : Math.floor((y - x * 0.5) / 5) % 2 ? 0xd8343c : 0xf4f1ea);
      X.rect(px - 1, 2, 8, 5, 0xf0c030); X.hl(px - 1, 2, 8, 0xffe080);
    }
    X.hl(6, 4, W - 12, 0x8a8a98); X.hl(6, 5, W - 12, 0x5a5a66);   // strömnätet (taket man inte ser)
    const s = $t('RADIOBILAR'), sw = textW(BIG, s), bw = Math.min(W - 24, Math.max(96, sw + 20)), bx = (W - bw) >> 1;
    X.rect(bx, 9, bw, 22, 0xf0c030); X.rect(bx + 2, 11, bw - 4, 18, 0xd8343c); X.hl(bx + 2, 11, bw - 4, 0xe85860);
    text(X, BIG, s, (W - sw) >> 1, 17, 0x8a1a1e); text(X, BIG, s, (W - sw) >> 1, 16, 0xfff6c0);
    for (let x = bx + 3; x < bx + bw - 2; x += 5) { X.px(x, 10, natt ? 0xfff6c0 : 0xc89a20); X.px(x, 29, natt ? 0xfff6c0 : 0xc89a20); }
    for (let y = 14; y < 28; y += 5) { X.px(bx + 1, y, natt ? 0xfff6c0 : 0xc89a20); X.px(bx + bw - 2, y, natt ? 0xfff6c0 : 0xc89a20); }
    for (let x = 0; x < W; x++) {   // gummikanten
      const r = Math.floor(x / 10) % 2;
      X.px(x, H - 6, r ? 0xf8a0a0 : 0xffffff); X.px(x, H - 5, r ? 0xd8343c : 0xf4f1ea); X.px(x, H - 4, r ? 0xd8343c : 0xf4f1ea); X.px(x, H - 3, r ? 0xb02a30 : 0xd8d4c8); X.px(x, H - 2, 0x2a2830); X.px(x, H - 1, 0x2a2830);
    }
  });
}
