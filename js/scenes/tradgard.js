// TRÄDGÅRDEN (Carl 2026-10-01: "vi fixar odla i trädgården"): uteplatsen bakom bostaden, dit man
// går genom ytterdörren hemma (room.js frågar: ut i stan eller ut i trädgården).
//   radhus    tegelfasad med altandörr, uteplats, rabatt, gräsmatta med trampstenar, sex odlingslådor, en björk
//   villa     vit panelfasad på stengrund, uteplats, rabatt, stor gräsmatta, åtta odlingslådor och äppelträdet
//   (ritat i Landets stil sedan 2026-12-21: Landets mark-, deko- och huspennor och stadens träd)
//   husvagn   husvagnens sida och grustomten med tre pallkragar
//   takvaning terrassen: trädäck, glasräcke, stadens tak bakom – fyra stora krukor
//   husbat    takdäcket (js/scenes/tradgard-bat.js): teak, vitt räcke, hamnbassängen bakom – fyra stora krukor
// Klick på en bädd → figuren går dit: tom = så (välj fröpåse), torr = vattna, växer = hur långt,
// mogen = skörda (till skafferiet), vissen = rensa. Redskapsbänken: vattna alla. Dörren: in igen.
// Odlingen räknas i game.js (GRODOR, TRADGARD, plant/waterGarden/harvest/growGarden).
import { Pix, SMALL, ctxText, textW, mix, mul, hash, bayer, css } from '../core/floor-pix.js';
import { toast } from '../core/ui.js';
import { grodaOf, tradgardOf } from '../game.js';
import { createWalker, selfDrawable, folkDrawables } from './walkable.js';
import { ravaraIcon, ravaraPal } from '../core/ravara-art.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { bedAction as odlaBed, waterAll } from '../core/odla.js';
import { MARKPENNOR } from '../landet/karta.js';
import { DEKOPENNOR } from '../landet/deko.js';
import { HUSPENNOR } from '../landet/hus.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { propKit } from '../city/props.js';
import { paintBatdack, batdackFram, batdackLiv, batdackFore, batdackSken, BATDACK_HINDER } from './tradgard-bat.js';   // 🛥️ husbåtens takterrass

const FW = 384, FH = 216, GROUND = 82;
// bäddarna per bostad: [x, y] = bäddens nedre vänstra hörn (fotlinjen), w × h
const BEDS = {
  radhus: [[120, 128], [176, 128], [232, 128], [120, 176], [176, 176], [232, 176]],
  villa: [[100, 124], [150, 124], [200, 124], [250, 124], [100, 172], [150, 172], [200, 172], [250, 172]],
  husvagn: [[150, 140], [204, 140], [258, 140]],
  takvaning: [[140, 150], [196, 150], [252, 150], [308, 150]],
  husbat: [[140, 150], [196, 150], [252, 150], [308, 150]],
};
const BW = 44, BH = 22;
const DOOR = { x0: 36, x1: 64 };
const BENCH = { x0: 14, x1: 70, y: 168 };
const TREE = { x: 336, y: 132 };

const r1 = (c, x, y, w, h, col) => { c.fillStyle = typeof col === 'number' ? css(col) : col; c.fillRect(Math.round(x), Math.round(y), w, h); };

// ================= pennorna (samma som Landet och staden) =================
// Gräset, jorden och stenarna målas med Landets markpennor (js/landet/karta.js), staketen och buskarna med Landets
// dekopennor (js/landet/deko.js), fasaden med Landets huspennor (js/landet/hus.js: fönster, stuprör, takfot, sockel)
// och träden med stadens träd (propKit). Tonramper mörk → ljus, ljuset uppifrån vänster, kontur i en mörk ton av
// grannfärgen och en slagskugga under allt som står på marken.
const { tone } = PENNOR;
const { VIT, ZINK, JARN, STEN, TRA, BLAD, TAKR, SKIF, MASS, TERR, BLA, BLAP, RODT, KOPP, PUTS } = FARGER;
const MK = MARKPENNOR, DK = DEKOPENNOR, HP = HUSPENNOR;
const TEG = [0x5e2a1a, 0x82391f, 0xa24a28, 0xbc6034, 0xd47c48];          // radhusets tegel
const FOG = [0x8a7e6c, 0xaa9e88, 0xc6baa2];                               // murbruket
const PLATTA = [0x66625a, 0x837f76, 0xa09c92, 0xbcb8ac, 0xd6d2c4];       // betongplattorna
const SKY5 = [0x5aa0e0, 0x7ab8ec, 0x9acef4, 0xc0e2f8, 0xe2f2fc];
const KANNA = [0x1e5236, 0x2c704a, 0x3a8a5a, 0x5aa878, 0x8ccaa2];        // vattenkannan
const HUSV = [0x8e8470, 0xb4aa94, 0xd4cab2, 0xeae2cc, 0xf8f2e0];         // husvagnens plåt
const LAV = [0x5a3a96, 0x7a5abe, 0xa486e2];                               // lavendeln
const JORDV = [0x1e140c, 0x2a1c10, 0x382616, 0x48321e];                   // vattnad jord
const JORDT = [0x5a4026, 0x725434, 0x8a6a44, 0xa28456];                   // torr jord
// glaset på dagen: tre platta band (ljusast överst, himlen speglas) och två sneda glansstrimmor
const glas = (X, Y, u) => { const s = (((X * 2 - Y * 3) % 46) + 46) % 46; return s < 3 || s === 6 ? HP.GLD[4] : HP.GLD[u < 0.34 ? 3 : u < 0.72 ? 2 : 1]; };
const tra = (P) => DK.kontur(P, mix(DK.KONTUR, TRA[0], 0.35), mix(DK.KONTUR, TRA[1], 0.5), 0.55);

// ================= bakgrunderna (målade en gång per sort) =================
// radhuset och villan: uteplats med betongplattor vid dörren, en gång av trampstenar mellan bäddarna, en rabatt längs
// husgrunden, vitt staket runt gräsmattan och ett träd. Bäddarna, bänken och dörren ligger kvar där de alltid legat.
const GARD = {
  radhus: { patio: [4, GROUND, 95, 117], steg: [[100, 122], [104, 130]], gangY: 138, gang: [112, 300], rabatt: [106, 377], stupror: [96, 300], lykta: [74, 52], trad: ['bjork', 352, 86] },
  villa: { patio: [4, GROUND, 95, 113], steg: [[100, 118], [104, 126]], gangY: 134, gang: [112, 306], rabatt: [106, 377], stupror: [92, 290], lykta: [74, 50], trad: null },
};
const STAKET_H = DK.STK.vit.H;
const BG = new Map();
function paintBg(kind) {
  const P = new Pix(FW, FH);
  MK.use(P);
  const K = { P, natt: false, M: { ljus: [], sken: [] } };
  const efter = [];   // bilder som läggs på bakgrunden när pixlarna är klara: (ctx) => …
  if (kind === 'radhus' || kind === 'villa') paintGard(P, K, kind, efter);
  else if (kind === 'husvagn') paintTomt(P, K, efter);
  else if (kind === 'husbat') paintBatdack(P);
  else { const Q = new Pix(FW, FH); paintTerrass(P, K, Q); TERRASS_FRAM = Q.flush(); }
  const cv = P.flush(), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (const f of efter) f(ctx);
  return cv;
}

// ---------- marken: gräsmatta, plattor, trampstenar och rabatt ----------
const MG = 0, MP = 1, MJ = 2, MV = 3;   // gräs, platta/sten, rabattjord, vägg
function paintGard(P, K, kind, efter) {
  const G = GARD[kind], MM = new Uint8Array(FW * FH);
  const at = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH ? MG : MM[y * FW + x]);
  MM.fill(MV, 0, GROUND * FW);
  // fasaden först (marken målas över dess fot)
  if (kind === 'radhus') fasadRadhus(P, K, G); else fasadVilla(P, K, G);
  // uteplatsen: betongplattor 14×7 i förband, fogar med mossa
  const [px0, py0, px1, py1] = G.patio;
  for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) MM[y * FW + x] = MP;
  // trampstenarna från uteplatsen till gången mellan bäddraderna
  const sten = [...G.steg];
  for (let x = G.gang[0], k = 0; x <= G.gang[1]; x += 15, k++) sten.push([x, G.gangY + (hash(k, 1, 611) > 0.6 ? 1 : 0)]);
  const iSten = (dx, dy) => dx >= -5 && dx <= 5 && dy >= -3 && dy <= 2 && !((dx === -5 || dx === 5) && (dy === -3 || dy === 2));
  for (const [cx, cy] of sten) for (let dy = -3; dy <= 2; dy++) for (let dx = -5; dx <= 5; dx++) if (iSten(dx, dy)) MM[(cy + dy) * FW + cx + dx] = MP;
  // rabatten längs husgrunden
  const [rx0, rx1] = G.rabatt;
  for (let y = GROUND; y <= GROUND + 7; y++) for (let x = rx0; x <= rx1; x++) MM[y * FW + x] = MJ;
  // gräs och jord
  for (let y = GROUND; y < FH; y++) for (let x = 0; x < FW; x++) {
    const m = MM[y * FW + x];
    if (m === MG) MK.put(x, y, MK.grassPx(x + 300, y + 260, 0.03, 0));
    else if (m === MJ) MK.put(x, y, MK.rampPx(x, y, MK.SOIL, 610, 0.06, 0.5));
  }
  // plattorna: ljus överkant och vänsterkant, mörk underkant och högerkant, en och annan grop
  for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) {
    const rad = Math.floor((y - py0) / 8), ry = (y - py0) % 8, off = rad & 1 ? 7 : 0, col = Math.floor((x - px0 + off) / 15), rx = (x - px0 + off) % 15;
    if (ry === 7 || rx === 14) { MK.put(x, y, hash(x, y, 622) > 0.6 ? MK.GR[1] : mix(PLATTA[0], 0x3a4a2a, 0.4)); continue; }
    let v = 0.56 + (hash(col, rad, 620) - 0.5) * 0.2 + (ry === 0 ? 0.24 : 0) + (rx === 0 ? 0.12 : 0) - (ry === 6 ? 0.24 : 0) - (rx === 13 ? 0.16 : 0);
    if (hash(x, y, 621) > 0.965) v -= 0.18;
    MK.put(x, y, tone(PLATTA, v, x, y));
  }
  sten.forEach(([cx, cy], k) => {
    const b = 0.56 + (hash(k, 2, 612) - 0.5) * 0.2;
    for (let dy = -3; dy <= 2; dy++) for (let dx = -5; dx <= 5; dx++) {
      if (!iSten(dx, dy)) continue;
      let v = b + (dy === -3 || (dy === -2 && (dx === -5 || dx === 5)) ? 0.24 : 0) + (dx <= -4 ? 0.1 : 0) - (dy === 2 || (dy === 1 && (dx === -5 || dx === 5)) ? 0.26 : 0) - (dx >= 4 ? 0.14 : 0);
      if (hash(cx + dx, cy + dy, 613) > 0.95) v -= 0.18;
      MK.put(cx + dx, cy + dy, tone(PLATTA, v, cx + dx, cy + dy));
    }
  });
  // kanterna: gräset står högre än plattorna och jorden (mörk kant och skugga nedåt, ljus kant uppåt)
  for (let y = GROUND + 1; y < FH - 1; y++) for (let x = 0; x < FW; x++) {
    const m = MM[y * FW + x];
    if (m !== MG) { if (at(x, y - 1) === MG) MK.shade(x, y, 0.8); continue; }
    const dn = at(x, y + 1), up = at(x, y - 1), lf = at(x - 1, y), rt = at(x + 1, y);
    if (dn === MP || dn === MJ) MK.put(x, y, MK.GR[hash(x, y, 630) > 0.5 ? 0 : 1]);
    else if (up === MP || up === MJ) { if (hash(x, y, 631) > 0.3) MK.put(x, y, MK.GR[hash(x, y, 632) > 0.5 ? 5 : 4]); }
    else if (rt === MP || rt === MJ) { if (hash(x, y, 633) > 0.4) MK.put(x, y, MK.GR[1]); MK.shade(x + 1, y, 0.86); }
    else if (lf === MP || lf === MJ) { if (hash(x, y, 634) > 0.5) MK.put(x, y, MK.GR[4]); }
  }
  // husgrunden skuggar marken närmast väggen
  for (let x = 0; x < FW; x++) { MK.shade(x, GROUND, 0.7); if (bayer(x, GROUND + 1) < 0.5) MK.shade(x, GROUND + 1, 0.86); }
  grasDeko(MM, at);
  // kantstenar framför rabatten
  for (let x = rx0 + 2, k = 0; x <= rx1 - 1; x += 5, k++) MK.stone(x, GROUND + 9, 2.4, 1.4, MK.STONE[(hash(k, 1, 640) * 5) | 0], 641 + k);
  // rabatten: lavendel, tulpaner, funkior och margeriter (inte där stupröret slutar)
  rabatt(P, rx0, rx1, G.stupror, kind === 'villa' ? 660 : 650);
  // stupröret med utkastare och en stenplatta under
  for (const sx of G.stupror) {
    for (let x = sx - 1; x <= sx + 6; x++) for (let y = GROUND + 4; y <= GROUND + 6; y++) MK.put(x, y, tone(PLATTA, (y === GROUND + 4 ? 0.85 : 0.5) - (x > sx + 4 ? 0.2 : 0), x, y));
    for (let x = sx; x <= sx + 7; x++) MK.shade(x, GROUND + 7, 0.75);
    HP.stupror(P, sx, 8, GROUND + 1, true);
  }
  // tröskelstenen framför dörren
  for (let y = GROUND; y <= GROUND + 3; y++) for (let x = DOOR.x0 - 6; x <= DOOR.x1 + 5; x++) P.px(x, y, tone(STEN, (y === GROUND ? 0.95 : 0.58 - (y - GROUND) * 0.1) + (x === DOOR.x0 - 6 ? 0.1 : 0) - (x === DOOR.x1 + 5 ? 0.3 : 0), x, y));
  for (let x = DOOR.x0 - 5; x <= DOOR.x1 + 6; x++) MK.shade(x, GROUND + 4, bayer(x, 0) < 0.5 ? 0.72 : 0.82);
  // krukor vid dörren
  PENNOR.kruka(P, DOOR.x0 - 13, GROUND + 6, 0xe04848); PENNOR.kruka(P, DOOR.x1 + 8, GROUND + 6, 0xf0c030);
  // sedan bilderna: buskar i rabatten, trädet, sidostaketen
  const busk = kind === 'radhus' ? [[150, 7, 5, 0xffb0d2], [222, 6, 4, 0], [326, 7, 5, 0xfff088]] : [[170, 7, 5, 0xffffff], [262, 6, 4, 0xffb0d2], [318, 8, 5, 0]];
  busk.forEach(([bx, rx, ry, blom], i) => {
    const s = DK.bild(`tg-buske|${kind}|${i}`, rx * 2 + 8, ry * 2 + 8, rx + 3, ry * 2 + 3, (Q) => DK.malaBuske(Q, rx, ry, i * 17 + 3, blom));
    efter.push((ctx) => DK.put(ctx, s, bx, GROUND + 7));
  });
  if (G.trad) efter.push((ctx) => propKit().tree(ctx, G.trad[0], G.trad[1], G.trad[2]));
  const h = FH - 2 - (GROUND + 3), ay = STAKET_H + 4;
  [[0, 0], [FW - 4, 1]].forEach(([sx, si]) => {
    const s = DK.bild(`tg-sida|${si}`, 14, h + ay + 8, 2, ay, (Q) => DK.malaSida(Q, h, 'vit', 90 + si * 17));
    efter.push((ctx) => DK.put(ctx, s, sx, GROUND + 3));
  });
}
// strån, klöver, ängsblommor, tuvor och några stenar i gräset
function grasDeko(MM, at) {
  const fri = (x, y) => at(x, y) === MG && at(x, y - 1) === MG && at(x, y - 2) === MG && at(x, y + 1) === MG && at(x - 1, y) === MG && at(x + 1, y) === MG;
  for (let y = GROUND + 4; y < FH; y++) for (let x = 1; x < FW - 1; x++) {
    if (!fri(x, y)) continue;
    const h = hash(x, y, 642);
    if (h > 0.92) {   // strån
      const lean = hash(x, y, 643) < 0.3 ? -1 : hash(x, y, 643) > 0.7 ? 1 : 0;
      MK.put(x, y, MK.GR[1]); MK.put(x, y - 1, MK.GR[3]);
      if (hash(x, y, 644) > 0.4) MK.put(x + lean, y - 2, MK.GR[hash(x, y, 645) > 0.6 ? 5 : 4]);
    } else if (h < 0.006 && hash(x >> 4, y >> 4, 646) > 0.4) {   // blommor (i fläckar)
      const q = hash(x, y, 647);
      if (q < 0.4) { MK.put(x, y + 1, 0x3e7a34); if (q < 0.2) { MK.put(x - 1, y, 0xf6f4ec); MK.put(x, y, 0xf2c830); MK.put(x + 1, y, 0xf6f4ec); MK.put(x, y - 1, 0xf6f4ec); } else MK.put(x, y, 0xf6f4ec); }   // prästkrage
      else if (q < 0.62) { MK.put(x, y, 0xf6d23a); MK.put(x, y + 1, 0xc49a22); }   // maskros
      else if (q < 0.76) { MK.put(x, y, 0x9a7ae0); MK.put(x, y + 1, 0x6a50b0); }   // blåklocka
      else if (q < 0.9) { MK.put(x, y, 0xe07aa2); MK.put(x + 1, y, 0xc85a88); }    // rödklöver
      else MK.put(x, y, 0xfbe45a);                                                   // smörblomma
    } else if (h > 0.5 && h < 0.504 && hash(x >> 3, y >> 3, 648) > 0.55) {   // vitklöver
      MK.put(x, y, 0x5aa662); MK.put(x + 1, y, 0x4c9658); MK.put(x, y + 1, 0x3e8048); MK.put(x + 1, y + 1, 0x2e6a3a);
      if (hash(x, y, 649) > 0.6) MK.put(x, y - 1, 0xecdcec);
    }
  }
  for (let k = 0; k < 46; k++) {   // tuvor
    const x = 6 + ((hash(k, 1, 652) * (FW - 12)) | 0), y = GROUND + 12 + ((hash(k, 2, 652) * (FH - GROUND - 16)) | 0);
    if (fri(x, y) && fri(x + 2, y) && fri(x - 2, y)) MK.tuft(x, y, 653 + k, hash(k, 3, 652) > 0.6);
  }
  for (let k = 0; k < 7; k++) {   // stenar
    const x = 10 + ((hash(k, 1, 655) * (FW - 20)) | 0), y = GROUND + 30 + ((hash(k, 2, 655) * (FH - GROUND - 40)) | 0);
    if (fri(x - 3, y) && fri(x + 3, y) && fri(x, y + 2)) MK.stone(x, y, 1.6 + hash(k, 3, 655), 1.1, MK.STONE[(hash(k, 4, 655) * 5) | 0], 656 + k);
  }
}
// rabatten: en planta i taget längs husgrunden, foten på jorden
function rabatt(P, x0, x1, skip, seed) {
  const fy = GROUND + 6;
  const bl = (x, y, v) => P.px(x, y, tone(BLAD, v, x, y));
  for (let x = x0 + 4; x < x1 - 3;) {
    if (skip.some((s) => x > s - 8 && x < s + 12)) { x += 3; continue; }
    const q = hash(x, 1, seed);
    if (q < 0.3) {   // lavendel: tuva med lila ax
      for (let i = -3; i <= 3; i++) { const h = 6 + Math.round(hash(x + i, 2, seed) * 3) - (Math.abs(i) >> 1); for (let j = 0; j < h; j++) P.px(x + i, fy - j, j < h - 3 ? tone(BLAD, 0.25 + j * 0.05 - i * 0.03, x + i, fy - j) : LAV[Math.max(0, Math.min(2, 2 - (j === h - 1 ? 0 : 1) - (i > 0 ? 1 : 0)))]); }
      x += 10;
    } else if (q < 0.52) {   // tulpaner: tre stjälkar med blad och en kopp
      const c = hash(x, 3, seed) > 0.5 ? RODT : [0x8a6a10, 0xc89a1c, 0xf0c030, 0xf8e070, 0xfff4b8];
      for (let i = -3; i <= 3; i += 3) {
        const h = 6 + Math.round(hash(x + i, 4, seed) * 2);
        for (let j = 0; j < h; j++) P.px(x + i, fy - j, BLAD[2]);
        bl(x + i - 1, fy - 1, 0.6); bl(x + i + 1, fy - 2, 0.35);
        P.px(x + i - 1, fy - h, c[3]); P.px(x + i, fy - h, c[2]); P.px(x + i + 1, fy - h, c[1]); P.px(x + i - 1, fy - h - 1, c[4]); P.px(x + i + 1, fy - h - 1, c[2]);
      }
      x += 11;
    } else if (q < 0.78) {   // funkia: en rund kudde av stora blad, ljus uppe till vänster
      for (let dy = -6; dy <= 0; dy++) for (let dx = -5; dx <= 5; dx++) {
        const d = Math.hypot(dx / 5.5, (dy + 3) / 3.6);
        if (d >= 1) continue;
        const blad = (((dx + 7) / 3) | 0) + (((dy + 7) / 3) | 0);
        bl(x + dx, fy + dy, 0.62 - dx * 0.05 - (dy + 3) * 0.07 + (blad & 1 ? -0.12 : 0.04));
      }
      x += 12;
    } else {   // margeriter: ljusgröna stjälkar och vita blommor med gult öga
      for (let i = -3; i <= 3; i += 2) {
        const h = 5 + Math.round(hash(x + i, 5, seed) * 3);
        for (let j = 0; j < h; j++) P.px(x + i, fy - j, BLAD[3]);
        P.px(x + i, fy - h, 0xf0c030); P.px(x + i - 1, fy - h, 0xfff8ec); P.px(x + i + 1, fy - h, 0xe0d8c4); P.px(x + i, fy - h - 1, 0xfff8ec);
      }
      x += 10;
    }
  }
}

// ---------- fasaderna ----------
// takfoten: nedersta pannraden och hängrännan, skuggan under takfoten på väggen
function takkant(P, pal) {
  for (let y = 0; y <= 4; y++) for (let x = 0; x < FW; x++) {
    const k = (x + 64) % 6, panna = Math.floor((x + 64) / 6);
    let v = 0.55 + (hash(panna, 0, 710) - 0.5) * 0.18 - (y >= 3 ? 0.1 : 0);
    if (k === 0) v -= 0.25; else if (k === 2 || k === 3) v += 0.14; else if (k === 5) v -= 0.08;
    P.px(x, y, tone(pal, v, x, y));
  }
  HP.takfot(P, 5, FW - 6, 7);
}
// fönsterblecket: zink med droppkant och en skugga under på väggen
function bleck(P, x, y, w) {
  P.hl(x - 3, y, w + 6, ZINK[4]); P.hl(x - 3, y + 1, w + 6, ZINK[2]); P.hl(x - 2, y + 2, w + 5, ZINK[0]);
  P.px(x - 3, y + 1, ZINK[3]); P.px(x + w + 2, y, ZINK[3]); P.px(x + w + 2, y + 1, ZINK[1]);
  P.darken(x - 2, y + 3, w + 6, 1, 0.72);
  for (let i = -1; i < w + 4; i++) if (bayer(x + i, y + 4) < 0.5) P.darken(x + i, y + 4, 1, 1, 0.86);
}
function fasadRadhus(P, K, G) {
  // tegelväggen: stenar 7×3 i halvstensförband med ljus ovankant, murbruk i fogarna
  for (let y = 8; y <= 69; y++) for (let x = 0; x < FW; x++) {
    const rad = Math.floor((y - 8) / 4), ry = (y - 8) % 4, off = rad & 1 ? 4 : 0, bx = (x + off) % 8, col = Math.floor((x + off) / 8);
    if (ry === 3 || bx === 7) { P.px(x, y, tone(FOG, ry === 3 && bx !== 7 ? 0.6 : 0.3, x, y)); continue; }
    let v = 0.5 + (hash(col, rad, 700) - 0.5) * 0.34 + (ry === 0 ? 0.16 : 0) - (bx === 6 ? 0.14 : 0);
    if (hash(col, rad, 701) > 0.94) v -= 0.18;
    P.px(x, y, tone(TEG, v, x, y));
  }
  takkant(P, TAKR);
  HP.skugga(P, 0, FW - 1, 8, 3);
  // sockeln: slätputsad betong med sockelbleck
  for (let y = 71; y < GROUND; y++) for (let x = 0; x < FW; x++) P.px(x, y, tone(STEN, 0.56 - (y - 71) * 0.022 + ((x + 20) % 64 === 0 ? -0.22 : 0) + (y === 71 ? -0.2 : 0), x, y));
  P.hl(0, 69, FW, ZINK[4]); P.hl(0, 70, FW, ZINK[1]);
  // fönstren: rollskift i tegel ovanför, gardiner och en kruka, fönsterbleck under
  [[110, 0xf6f0dc, 0xe04848], [230, 0xf4c8d0, null]].forEach(([wx, gardin, kruka]) => {
    for (let y = 15; y <= 20; y++) for (let x = wx - 4; x <= wx + 53; x++) {
      const k = (x - wx + 4) % 4, b = hash(((x - wx + 4) / 4) | 0, 3, 730) > 0.5 ? 2 : 3;
      P.px(x, y, y === 15 || y === 20 || k === 3 ? FOG[y === 20 ? 0 : 1] : TEG[Math.max(1, Math.min(4, b + (y === 16 ? 1 : 0) - (k === 2 ? 1 : 0)))]);
    }
    HP.fonster(K, wx, 22, 50, 36, { sp: [2, 2], gardin, kruka, krona: false, glas });
    bleck(P, wx, 60, 50);
  });
  door_(P, DOOR.x0, 30, DOOR.x1 - DOOR.x0, GROUND - 30, 0xf4f1ea, true, ZINK);
  HP.vagglykta(P, G.lykta[0], G.lykta[1], false, K.M);
}
function fasadVilla(P, K, G) {
  // liggande panel: ljus överkant och skuggad underkant på varje bräda, annars platt
  for (let y = 8; y <= 69; y++) { const r = (y - 8) % 4; for (let x = 0; x < FW; x++) P.px(x, y, VIT[r === 3 ? 1 : r === 0 ? 4 : hash((y - 8) >> 2, x >> 5, 5) > 0.75 ? 2 : 3]); }
  takkant(P, SKIF);
  HP.skugga(P, 0, FW - 1, 8, 3);
  P.hl(0, 70, FW, VIT[4]); P.hl(0, 71, FW, VIT[1]);   // vattbrädan
  HP.natursten(P, 0, FW - 1, 72, GROUND - 1, 21, 5);
  [[100, 0xf6f0dc, 0xf06aa0], [190, 0xcfe4d8, null]].forEach(([wx, gardin, kruka]) => {
    HP.fonster(K, wx, 20, 60, 40, { sp: [3, 2], ram: BLAP, gardin, kruka, glas });
    bleck(P, wx, 62, 60);
  });
  door_(P, DOOR.x0, 28, DOOR.x1 - DOOR.x0, GROUND - 28, 0x2a5a8a, true, VIT);
  HP.vagglykta(P, G.lykta[0], G.lykta[1], false, K.M);
}
// dörren: foder i ram-färgen, dörrbladet i en ramp av col, glasruta med spegling och skugga från karmen, mässingshandtag
function door_(P, x, y, w, h, col, glass, ram = VIT) {
  const D = [mul(col, 0.52), mul(col, 0.7), mul(col, 0.86), col, mix(col, 0xfff8ec, 0.3)];
  P.rect(x - 3, y - 3, w + 6, h + 3, mul(ram[0], 0.6));
  for (let j = -2; j < h; j++) for (let i = -2; i < w + 2; i++) {
    if (i >= 0 && i < w && j >= 0) continue;
    P.px(x + i, y + j, tone(ram, i < 0 ? 0.92 : i >= w ? 0.4 : 0.8, x + i, y + j));
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j;
    if (glass && j > 4 && j < h - 9 && i > 3 && i < w - 4) {
      P.px(X, Y, glas(X, Y, (j - 5) / (h - 14)));
      continue;
    }
    P.px(X, Y, D[i === 0 ? 4 : i >= w - 1 ? 1 : j >= h - 8 || i >= w - 3 ? 2 : 3]);
  }
  if (glass) { P.hl(x + 4, y + 5, w - 8, D[0]); P.vl(x + 4, y + 6, h - 15, D[1]); P.hl(x + 4, y + h - 9, w - 8, D[4]); }
  const hy = y + (h >> 1);
  P.rect(x + w - 6, hy, 3, 2, MASS[2]); P.px(x + w - 6, hy, MASS[4]); P.px(x + w - 4, hy + 1, MASS[1]); P.px(x + w - 5, hy + 2, D[0]);
}

// ---------- husvagnen på grustomten ----------
function paintTomt(P, K, efter) {
  // himlen, en gräsremsa och träd bakom staketet
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < FW; x++) P.px(x, y, tone(SKY5, 0.2 + (y / GROUND) * 0.7, x, y));
  for (let y = 58; y < GROUND; y++) for (let x = 0; x < FW; x++) MK.put(x, y, MK.grassPx(x + 900, y + 300, 0.02 + (y < 61 ? 0.1 : 0), 2));
  // gruset (och gräs som tar sig in i kanterna)
  for (let y = GROUND; y < FH; y++) for (let x = 0; x < FW; x++) {
    const kant = x >= 200 && y - GROUND < 2 + (hash(x >> 1, 0, 801) > 0.6 ? 1 : 0);   // gräset vid staketets fot
    MK.put(x, y, kant ? MK.grassPx(x + 900, y + 300, -0.02, 2) : MK.gravel(x, y, 0xb0a286, 800));
  }
  for (let k = 0; k < 40; k++) { const x = 4 + ((hash(k, 1, 803) * (FW - 8)) | 0), y = GROUND + 6 + ((hash(k, 2, 803) * (FH - GROUND - 8)) | 0); MK.tuft(x, y, 804 + k, hash(k, 3, 803) > 0.7); }
  for (let k = 0; k < 6; k++) MK.stone(20 + hash(k, 1, 805) * (FW - 40), GROUND + 20 + hash(k, 2, 805) * (FH - GROUND - 30), 1.6 + hash(k, 3, 805), 1.1, MK.STONE[(hash(k, 4, 805) * 5) | 0], 806 + k);
  // husvagnen: krämvit plåt med blå rand, rundad bakkant, fönster, dörr och hjulet
  const X1 = 199, Y0 = 14, Y1 = GROUND - 7;
  for (let y = Y0; y <= Y1; y++) for (let x = 0; x <= X1; x++) {
    const rund = X1 - x < 4 && (y - Y0 < 4 - (X1 - x) || Y1 - y < 4 - (X1 - x));
    if (rund) continue;
    if (y >= 41 && y <= 45) { P.px(x, y, BLA[y === 41 ? 4 : y === 45 ? 1 : 2]); continue; }
    let i = y === Y0 ? 4 : y < 41 ? 3 : y < Y1 - 3 ? 2 : 1;
    if (X1 - x < 3) i = Math.max(0, i - 2); else if (X1 - x < 6) i = Math.max(0, i - 1);
    if (x % 40 === 39) i = Math.max(0, i - 1);   // skarvarna i plåten
    P.px(x, y, HUSV[i]);
  }
  P.hl(0, Y0 - 2, X1 - 3, ZINK[4]); P.hl(0, Y0 - 1, X1 - 2, ZINK[2]);   // takkanten
  P.hl(0, Y1 + 1, X1 - 3, HUSV[0]);                                     // underkanten
  HP.fonster(K, 110, 20, 44, 18, { sp: [2, 1], gardin: 0xf4c8d0, krona: false, glas });
  door_(P, DOOR.x0, 22, DOOR.x1 - DOOR.x0, GROUND - 28, 0xe8e0c8, false, ZINK);
  // trappsteget under dörren
  P.rect(DOOR.x0 - 2, GROUND - 4, DOOR.x1 - DOOR.x0 + 4, 2, ZINK[3]); P.hl(DOOR.x0 - 2, GROUND - 4, DOOR.x1 - DOOR.x0 + 4, ZINK[4]); P.hl(DOOR.x0 - 2, GROUND - 2, DOOR.x1 - DOOR.x0 + 4, ZINK[0]);
  // skuggan under vagnen på gruset
  for (let y = GROUND - 6; y <= GROUND + 3; y++) for (let x = 2; x <= X1 + 4; x++) if (y >= GROUND - 2 || (x > 6 && x < X1 - 6)) { if (y < GROUND + 2 || bayer(x, y) < 0.5) MK.shade(x, y, y < GROUND ? 0.55 : 0.75); }
  // hjulet: hjulhuset, däcket och navkapseln
  for (let j = -8; j <= 0; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j <= 64) P.px(170 + i, GROUND - 6 + j, HUSV[0]);
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const d = i * i + j * j;
    if (d > 36) continue;
    P.px(170 + i, GROUND - 6 + j, d <= 9 ? (d <= 2 ? ZINK[4] : tone(ZINK, 0.5 - i * 0.05 - j * 0.05, i, j)) : tone(JARN, d > 28 ? 0.15 : 0.5 - i * 0.04 - j * 0.04, i, j));
  }
  // staketet bakom tomten (gärdsgård som på Landet) och träden bakom det
  efter.push((ctx) => {
    for (const [k, x, y] of [['lind', 232, 74], ['korsbar', 298, 70], ['lind', 360, 76]]) propKit().tree(ctx, k, x, y);
    const w = FW - 196, s = DK.bild('tg-tomtstaket', w + 12, DK.STK.tra.H + 14, 2, DK.STK.tra.H + 6, (Q) => DK.malaLopa(Q, w, 'tra', 41, null));
    DK.put(ctx, s, 198, GROUND);
  });
}

// ---------- takterrassen ----------
// (omritad 2026-12-22, Carl: «snygga till utsikten från terassen, den är inte tillräckligt detaljerad».) Takvåningens
// fasad med skjutdörren, träpanelen och ett golvfönster till vänster, glasräcket med stolpar i rostfritt, ett trädäck i
// plankor med skarvar och skruvar, planteringslådor och ett olivträd. Utsikten över Pixelstaden i lager, längst bort
// först: himlen med moln, stadssiluetten i dis med TV-tornet, Finanstornet i glas, gamla stans husrad vid ån med
// trappgavlar och kopparspira, kajgatan, ån, vår kaj med lindar och grannhusens tak nedanför (plåt, koppar och en
// takterrass med parasoll). Ljuset uppifrån vänster, en ramp per material. Bilden målas i två lager: bakgrunden
// (himlen, staden, ån) och förgrunden (kajen, taken, räcket, fasaden, däcket). Mellan dem rör sig bilarna och bussen
// på kajgatan, båten på ån och måsarna (terrassLiv). Fönstren, lyktorna och ljusslingan tänds på kvällen och tornens
// flyglampor blinkar (terrassSken).
const TR = { HZ: 38, KAJ: 46, GATA: 48, KAJ2: 58, RACKE: 60, FAS: 96 };
const SKYB = [0x5294da, 0x6eaae4, 0x90c2ee, 0xb6d8f4, 0xdcedf8];
const MOLN = [0xa4bad2, 0xc8d8e8, 0xe6eef6, 0xffffff];
const DIS = [0x8aa0ba, 0x9cb2c8, 0xb0c2d6, 0xc6d4e2];                    // stan långt bort
const GLT = [0x3e5a78, 0x587694, 0x7894b2, 0x9fbad2, 0xcadcea];         // glastornen
const VATTEN = [0x234e7a, 0x2f6698, 0x4682b6, 0x6aa2d0, 0xb4dcf2];
const DACK = [0x4e321e, 0x6c482a, 0x8a6038, 0xa87848, 0xc4945e];         // terrassens trädäck
const OLIV = [0x34402a, 0x4e5c36, 0x6c7c48, 0x90a064, 0xb6c48c];
const ANTR = [0x1e2226, 0x2c3238, 0x3c444c, 0x525c66, 0x6e7a84];         // planteringslådorna i antracit
const HUSF = [                                                           // gamla stans fasader
  [0x8a5a26, 0xb07838, 0xcc9448, 0xe2b064, 0xf2cc8a],
  [0x6a2a1e, 0x8a3c2c, 0xa85038, 0xc46a4c, 0xdc8a6a],
  [0x8e765a, 0xb89c78, 0xd2b892, 0xe8d2aa, 0xf6e6c6],
  [0x9a6a66, 0xc08a84, 0xd8a69e, 0xecc4ba, 0xf8dcd2],
  [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7],
  [0x7a5410, 0xa87c20, 0xd0a238, 0xeec254, 0xf8de8c],
];
const TERRASS_LJUS = [];   // [x, y, w, h, färg] – tänds efter klockan (fönster, lyktor, ljusslingan)
const TERRASS_LAMPOR = []; // [x, y] – tornens röda flyglampor
const TERRASS_GLOD = [];  // [x, y, w, h] – glasen som lyser varmt inifrån på kvällen
let TERRASS_FRAM = null, TERRASS_FRAM_D = null;   // förgrunden (genomskinlig där bakgrunden syns) och dess punkter
// det man inte kan gå igenom på terrassen: planteringslådorna och olivträdet vid räcket
const TERRASS_HINDER = [[98, GROUND, 148, GROUND + 12], [248, GROUND, 298, GROUND + 12], [352, GROUND, 382, GROUND + 15]];

// ett moln med platt botten: puffar (dx, dy, r) runt (cx, by), ljust upptill till vänster och skuggat nertill
function moln(P, cx, by, puffar) {
  const top = Math.min(...puffar.map(([, dy, r]) => by + dy - r)), x0 = Math.min(...puffar.map(([dx, , r]) => cx + dx - r)), x1 = Math.max(...puffar.map(([dx, , r]) => cx + dx + r));
  for (let y = top; y <= by; y++) for (let x = x0; x <= x1; x++) {
    let inne = false, kant = 9;
    for (const [dx, dy, r] of puffar) { const q = ((x - cx - dx) ** 2 + ((y - by - dy) * 1.5) ** 2) / (r * r); if (q <= 1) { inne = true; kant = Math.min(kant, q); } }
    if (!inne) continue;
    const u = (y - top) / Math.max(1, by - top), s = (x - x0) / Math.max(1, x1 - x0);
    let v = 0.95 - u * 0.62 - s * 0.16;
    if (y === by) v = 0.12;
    P.px(x, y, tone(MOLN, v, x, y));
  }
}

function paintTerrass(P, K, Q) {
  const L = TERRASS_LJUS, { HZ, KAJ, GATA, KAJ2, RACKE, FAS } = TR;
  L.length = 0; TERRASS_LAMPOR.length = 0;
  const fonsterRuta = (x, y, seed) => { P.px(x, y, hash(x, y, seed) > 0.8 ? 0x8eb2d6 : 0x3a5274); if (hash(x, y, seed + 1) > 0.5) L.push([x, y, 1, 1, hash(x, y, seed + 2) > 0.85 ? 0xb8d0ff : 0xffd47a]); };

  // 1. himlen: band från djupblått till ljust vid horisonten, och moln
  for (let y = 0; y < KAJ; y++) for (let x = 0; x < FW; x++) P.px(x, y, tone(SKYB, 0.06 + Math.min(1, y / HZ) * 0.92, x, y));
  moln(P, 140, 15, [[0, 0, 8], [9, -3, 7], [18, 0, 6], [-8, 1, 5], [26, 1, 4]]);
  moln(P, 268, 8, [[0, 0, 5], [7, -2, 5], [13, 0, 4]]);
  moln(P, 350, 22, [[0, 0, 6], [8, -2, 6], [15, 0, 4], [-6, 1, 3]]);
  moln(P, 40, 7, [[0, 0, 4], [6, -1, 4], [11, 0, 3]]);

  // 2. stan långt bort i dis: platta kroppar, ljus vänsterkant, skuggad högerkant, fönsterband och en och annan antenn
  for (let x = FAS - 10, i = 0; x < FW; i++) {
    const w = 5 + Math.floor(hash(i, 1, 901) * 10), h = 4 + Math.floor(hash(i, 2, 901) ** 1.4 * 15), top = HZ - h, bas = hash(i, 3, 901) > 0.5 ? 1 : 2;
    for (let y = top; y < HZ + 4; y++) for (let xx = x; xx < x + w; xx++) {
      let c = DIS[bas];
      if (xx === x) c = DIS[3]; else if (xx === x + w - 1) c = DIS[0];
      if (y === top) c = DIS[3];
      else if ((y - top) % 3 === 2 && xx > x && xx < x + w - 1 && y < HZ + 2) c = DIS[bas - 1];
      P.px(xx, y, c);
    }
    if (h > 12 && hash(i, 4, 901) > 0.5) P.vl(x + (w >> 1), top - 3, 3, DIS[0]);
    x += w + (hash(i, 5, 901) > 0.75 ? 1 : 0);
  }
  // TV-tornet: smalt skaft som vidgas mot foten, korgen med fönsterbandet och masten med flyglampan
  const TX = 334;
  for (let y = 12; y < HZ + 2; y++) {
    const half = y > HZ - 7 ? 2 + ((y - HZ + 7) >> 2) : 1;
    for (let i = -half; i <= half; i++) P.px(TX + i, y, i === -half ? 0xd6e0ea : i === half ? 0x8296ac : 0xb0c0d0);
  }
  for (let y = 13; y <= 18; y++) { const half = y === 13 || y === 18 ? 4 : 5; for (let i = -half; i <= half; i++) P.px(TX + i, y, y === 13 ? 0xe2eaf2 : y === 16 ? 0x5a6e86 : i < -2 ? 0xd2dce6 : i > 2 ? 0x8a9eb4 : 0xb8c6d6); }
  P.hl(TX - 3, 19, 7, 0x8296ac);
  P.vl(TX, 3, 10, 0x9aaabc); P.px(TX - 1, 8, 0x9aaabc); P.px(TX + 1, 8, 0x9aaabc);
  TERRASS_LAMPOR.push([TX, 2]);
  // Finanstornet i glas: fronten i band med spröjs, sidan i skugga, en ljusreflex på snedden, trappad krona med spira
  const FX = 204, FW2 = 13, FT = 9;
  for (let y = FT; y < KAJ; y++) for (let x = FX; x < FX + FW2 + 3; x++) {
    const sida = x >= FX + FW2, lx = x - FX, ly = y - FT;
    let v = sida ? 0.18 : 0.5 + (lx === 0 ? 0.3 : 0) - ly * 0.004;
    if (!sida && (((lx - ly * 0.7) % 17) + 17) % 17 < 3) v += 0.3;
    let c = tone(GLT, v, x, y);
    if (!sida && lx % 3 === 2) c = GLT[1];
    if (ly % 3 === 0) c = sida ? GLT[0] : mix(c, GLT[0], 0.35);
    P.px(x, y, c);
    if (!sida && lx % 3 !== 2 && ly % 3 === 1 && hash(x, y, 905) > 0.55) L.push([x, y, 1, 1, 0xfff0c0]);
  }
  for (let j = 0; j < 4; j++) { const ins = 1 + j * 2; P.hl(FX + ins, FT - 1 - j, FW2 - ins * 2 + 2, j === 3 ? GLT[4] : j % 2 ? GLT[3] : GLT[2]); P.px(FX + FW2 - ins + 1, FT - 1 - j, GLT[0]); }
  P.vl(FX + 6, FT - 11, 7, GLT[1]); P.px(FX + 5, FT - 6, GLT[1]);
  TERRASS_LAMPOR.push([FX + 6, FT - 12]);
  // tvillingtornet bredvid med snett tak
  for (let y = 18; y < KAJ; y++) for (let x = 226; x < 238; x++) {
    if (y < 18 + Math.floor((x - 226) / 2.4)) continue;
    const sida = x >= 235, lx = x - 226, ly = y - 18;
    let c = sida ? GLT[1] : lx === 0 ? GLT[3] : lx % 3 === 2 ? GLT[1] : (ly % 4 === 0 ? GLT[1] : GLT[2]);
    if (!sida && (((lx + ly) % 13) + 13) % 13 < 2) c = GLT[3];
    P.px(x, y, c);
    if (!sida && lx % 3 !== 2 && ly % 4 === 2 && hash(x, y, 906) > 0.5) L.push([x, y, 1, 1, 0xfff0c0]);
  }

  // 3. gamla stans husrad vid ån: trappgavlar, sadeltak i plåt och koppar, kopparspiran, fönsterrader och portar
  for (let x = FAS - 6, i = 0; x < FW;) {
    const w = 9 + Math.floor(hash(i, 1, 911) * 9), h = 10 + Math.floor(hash(i, 2, 911) * 9), pal = HUSF[Math.floor(hash(i, 3, 911) * HUSF.length)];
    const tak = hash(i, 4, 911), top = KAJ - h;
    for (let y = top; y < KAJ; y++) for (let xx = x; xx < x + w; xx++) {
      const lx = xx - x, ly = y - top;
      let c = pal[lx === 0 ? 4 : lx === w - 1 ? 1 : 3];
      if (ly === 0) c = pal[4];
      if (ly === 1) c = pal[2];   // takfotens skugga
      if (y >= KAJ - 3) c = lx === 0 ? pal[3] : pal[1];   // bottenvåningen i skugga
      P.px(xx, y, c);
    }
    for (let wy = top + 3; wy < KAJ - 4; wy += 3) for (let wx = x + 2; wx < x + w - 2; wx += 3) fonsterRuta(wx, wy, 912 + i);
    const port = x + 2 + Math.floor(hash(i, 5, 911) * (w - 5));
    P.rect(port, KAJ - 3, 2, 3, mul(pal[0], 0.7)); P.px(port, KAJ - 3, pal[0]);
    if (hash(i, 9, 911) > 0.6) { P.hl(x + 1, KAJ - 4, w - 2, [0xc83a32, 0x2a6a4a, 0x2a4a8a][i % 3]); P.hl(x + 1, KAJ - 3, w - 2, [0xf4f1ea, 0x4a8a6a, 0x4a6aaa][i % 3]); }   // markis
    if (tak < 0.34) {
      // trappgavel: tre steg mot mitten, en rund glugg
      const mid = x + (w >> 1);
      for (let s = 0; s < 3; s++) { const ins = 1 + s * Math.max(1, Math.floor(w / 7)); P.rect(x + ins, top - 2 - s * 2, w - ins * 2, 2, s === 2 ? pal[4] : pal[3]); P.px(x + ins, top - 2 - s * 2, pal[4]); P.px(x + w - ins - 1, top - 2 - s * 2, pal[1]); }
      P.px(mid, top - 3, 0x3a5274);
    } else {
      // sadeltak: plåt (svart) eller koppar (ärggrönt), ljus nock, takkupa ibland
      const TP = tak < 0.7 ? SKIF : KOPP;
      for (let j = 0; j < 4; j++) for (let xx = x - 1 + j; xx <= x + w - j; xx++) P.px(xx, top - 1 - j, j === 3 ? TP[4] : (xx - x) % 2 ? TP[2] : TP[3]);
      if (w > 12 && hash(i, 6, 911) > 0.4) { const kx = x + (w >> 1) - 1; P.rect(kx, top - 4, 3, 3, pal[3]); P.px(kx + 1, top - 3, 0x3a5274); P.hl(kx - 1, top - 5, 5, TP[4]); }
    }
    if (hash(i, 7, 911) > 0.55) { const sx = x + w - 4; P.rect(sx, top - 6, 2, 3, TEG[2]); P.px(sx, top - 6, TEG[4]); P.hl(sx - 1, top - 7, 4, STEN[2]); }   // skorsten
    x += w; i++;
  }
  // kyrkan med kopparspiran och den gyllene klockan
  const KX = 168;
  for (let y = 22; y < KAJ; y++) for (let x = KX; x < KX + 8; x++) P.px(x, y, HUSF[2][x === KX ? 4 : x === KX + 7 ? 1 : y < 24 ? 4 : 3]);
  for (let y = 30; y < KAJ - 3; y += 4) { P.rect(KX + 3, y, 2, 2, 0x3a3048); P.px(KX + 3, y, 0x5a5070); }
  P.rect(KX + 3, 25, 2, 2, MASS[3]); P.px(KX + 3, 25, MASS[4]);
  for (let j = 0; j < 14; j++) { const half = Math.max(0, 4 - Math.floor(j / 3)); for (let i = -half; i <= half + 1; i++) P.px(KX + 3 + i, 21 - j, i <= -half + 1 ? KOPP[4] : i >= half ? KOPP[1] : KOPP[2 + ((j & 1) && i < 0 ? 1 : 0)]); }
  P.vl(KX + 4, 4, 4, MASS[3]); P.px(KX + 3, 5, MASS[3]); P.px(KX + 5, 5, MASS[3]);

  // 4. kajgatan framför husen (bilarna kör här, se terrassLiv), kajkanten och ån med husens spegling och glitter
  for (let x = FAS - 6; x < FW; x++) {
    P.px(x, KAJ, STEN[1]); P.px(x, KAJ + 1, STEN[2]); P.px(x, GATA, (x % 9) < 4 ? STEN[3] : STEN[2]);
    P.px(x, GATA + 1, STEN[4]); P.px(x, GATA + 2, STEN[2]); P.px(x, GATA + 3, STEN[0]);
  }
  for (let lx = FAS + 4; lx < FW; lx += 26) { P.vl(lx, KAJ - 6, 6, JARN[2]); P.rect(lx - 1, KAJ - 8, 3, 2, JARN[3]); P.px(lx, KAJ - 7, 0xf0e8c8); L.push([lx - 1, KAJ - 7, 3, 1, 0xfff0b0]); }
  for (let y = GATA + 4; y < KAJ2; y++) for (let x = FAS - 6; x < FW; x++) {
    const d = y - GATA - 4, sp = P.get(x, 2 * (GATA + 3) - y - 6);
    let c = d < 3 ? mix(sp, VATTEN[1], 0.5 + d * 0.12) : VATTEN[d < 5 ? 2 : 1];
    if (d === 0) c = mix(c, VATTEN[0], 0.4);
    if ((((x * 3 + d * 11) % 23) + 23) % 23 < 2 && d > 1) c = VATTEN[3];
    if (hash(x >> 1, y, 921) > 0.93) c = VATTEN[4];
    P.px(x, y, c);
  }
  // en ångbåt förtöjd vid kajen: vitt skrov, svart vattenlinje, däckshus och skorsten
  { const bx = 236, by = GATA + 6;
    for (let x = bx; x < bx + 26; x++) { const fore = x > bx + 21 ? x - bx - 21 : 0; P.px(x, by, VIT[4]); P.px(x, by + 1, fore > 3 ? VATTEN[1] : VIT[3]); if (fore < 3) P.px(x, by + 2, JARN[2]); }
    P.rect(bx + 4, by - 3, 14, 3, VIT[3]); P.hl(bx + 4, by - 3, 14, VIT[4]); P.hl(bx + 3, by - 4, 16, 0x8a3c2c);
    for (let x = bx + 6; x < bx + 17; x += 2) { P.px(x, by - 2, 0x3a5274); L.push([x, by - 2, 1, 1, 0xffd47a]); }
    P.rect(bx + 10, by - 8, 2, 4, JARN[1]); P.hl(bx + 10, by - 6, 2, 0xd8433a); P.px(bx + 10, by - 8, JARN[3]);
    P.vl(bx + 2, by - 6, 6, TRA[1]); P.vl(bx + 23, by - 5, 5, TRA[1]); P.px(bx + 23, by - 5, 0xf0c020);
    for (let x = bx; x < bx + 26; x++) P.px(x, by + 3, mix(VATTEN[0], VIT[2], 0.25));
  }

  // --- förgrunden: allt härifrån målas i ett eget lager ovanpå bilarna, båten och måsarna ---
  P = Q; K.P = Q;
  const nBak = L.length;
  // 5. kajen på vår sida: kantsten, lindarna i rad och en gatlykta
  for (let x = FAS - 6; x < FW; x++) { P.px(x, KAJ2, STEN[4]); P.px(x, KAJ2 + 1, STEN[2]); P.px(x, KAJ2 + 2, STEN[1]); for (let y = KAJ2 + 3; y < RACKE + 6; y++) P.px(x, y, STEN[1]); }
  for (let k = 0; k < 6; k++) {
    const tx = 118 + k * 50 + Math.round(hash(k, 1, 931) * 8), ty = KAJ2 - 4, rx = 7, ry = 5;
    for (let y = ty; y < KAJ2 + 1; y++) { P.px(tx, y, TRA[2]); P.px(tx + 1, y, TRA[0]); }   // stammen
    P.darken(tx - 3, KAJ2 + 1, 8, 1, 0.7);
    for (let y = ty - ry * 2; y <= ty; y++) for (let x = tx - rx; x <= tx + rx; x++) {
      const q = ((x - tx) / rx) ** 2 + ((y - ty + ry) / ry) ** 2 + (hash(x, y, 932) - 0.5) * 0.25;
      if (q > 1) continue;
      const lj = -(x - tx) / rx * 0.4 - (y - ty + ry) / ry * 0.45;
      P.px(x, y, tone(BLAD, 0.5 + lj * 0.55 + (q > 0.75 ? -0.15 : 0), x, y));
    }
  }

  // 6. grannhusens tak nedanför: svart falsad plåt, ärgad koppar med en takkupa och en takterrass med parasoll
  const grannTak = (x0, x1, y0, TP, seed) => {
    for (let y = y0; y < GROUND; y++) for (let x = x0; x < x1; x++) {
      const lx = x - x0, ly = y - y0;
      let v = 0.62 - ly * 0.012 + (hash(lx >> 2, 0, seed) - 0.5) * 0.06;
      if (lx % 4 === 0) v += 0.22; else if (lx % 4 === 1) v -= 0.12;
      if (ly === 0) v = 0.95; else if (ly === 1) v = 0.25;
      P.px(x, y, tone(TP, v, x, y));
    }
  };
  grannTak(FAS - 6, 192, RACKE + 1, SKIF, 941);
  grannTak(196, 290, RACKE + 3, KOPP, 942);
  for (let y = RACKE + 1; y < GROUND; y++) { P.rect(192, y, 4, 1, JARN[2]); P.px(192, y, JARN[3]); P.rect(290, y, 3, 1, JARN[2]); }   // ljusgårdarna mellan husen
  // skorstenar i tegel med plåthuv
  for (const [sx, sy, sw] of [[126, RACKE + 4, 6], [218, RACKE + 7, 5]]) {
    for (let y = sy; y < sy + 12; y++) for (let x = sx; x < sx + sw; x++) { const r = (y - sy) % 3, o = ((y - sy) / 3 | 0) & 1 ? 1 : 0; P.px(x, y, r === 2 || (x - sx + o) % 3 === 2 ? FOG[0] : x === sx ? TEG[4] : x === sx + sw - 1 ? TEG[1] : TEG[3]); }
    P.hl(sx - 1, sy - 1, sw + 2, ZINK[4]); P.hl(sx - 1, sy, sw + 2, ZINK[1]);
  }
  // takfönster och en takkupa
  for (const tx of [150, 168]) { P.rect(tx, RACKE + 8, 9, 6, ZINK[3]); P.hl(tx, RACKE + 8, 9, ZINK[4]); P.rect(tx + 1, RACKE + 9, 7, 4, HP.GLD[2]); P.hl(tx + 1, RACKE + 9, 7, HP.GLD[4]); P.px(tx + 7, RACKE + 12, HP.GLD[1]); }
  { const kx = 240, ky = RACKE + 4; P.rect(kx, ky, 14, 10, VIT[3]); P.vl(kx, ky, 10, VIT[4]); P.vl(kx + 13, ky, 10, VIT[1]); P.rect(kx + 3, ky + 3, 8, 6, HP.GLD[2]); P.hl(kx + 3, ky + 3, 8, HP.GLD[4]); P.vl(kx + 7, ky + 3, 6, VIT[3]); fonsterRuta(kx + 4, ky + 6, 950); for (let j = 0; j < 5; j++) P.hl(kx - 1 + j, ky - 1 - j, 16 - j * 2, j === 4 ? KOPP[4] : KOPP[2 + (j & 1)]); }
  // takterrassen hos grannen: plank, däck, parasoll, två stolar, buxbom och en fläkt
  for (let y = RACKE + 2; y < GROUND; y++) for (let x = 293; x < FW; x++) P.px(x, y, (y - RACKE) % 3 === 0 ? DACK[1] : tone(DACK, 0.62 - (y - RACKE) * 0.01, x, y));
  P.hl(293, RACKE + 1, FW - 293, VIT[4]); P.hl(293, RACKE + 2, FW - 293, VIT[2]);
  { const px = 322, py = RACKE + 1; for (let j = 0; j < 4; j++) for (let i = -10 + j * 2; i <= 10 - j * 2; i++) P.px(px + i, py - j, ((i + 20) >> 2) & 1 ? 0xf4f1ea : 0xd8433a); P.hl(px - 10, py + 1, 21, 0xa8302a); P.vl(px, py + 2, 12, ZINK[2]); P.px(px, py - 4, ZINK[3]); for (let i = -9; i <= 9; i++) P.darken(px + i, py + 13, 1, 1, 0.75); }
  for (const cx of [312, 330]) { P.rect(cx, RACKE + 11, 5, 2, 0xf4f1ea); P.vl(cx + (cx < 320 ? 0 : 4), RACKE + 7, 4, 0xe4e0d8); P.px(cx, RACKE + 13, ZINK[1]); P.px(cx + 4, RACKE + 13, ZINK[1]); }
  P.rect(316, RACKE + 10, 11, 1, TRA[3]); P.vl(321, RACKE + 11, 3, TRA[1]);   // bordet
  for (const bx of [300, 346]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y * 1.4 <= 16) P.px(bx + x, RACKE + 12 + y, y > 2 ? TERR[2] : tone(BLAD, 0.6 - x * 0.06 - y * 0.08, bx + x, y));
  P.rect(360, RACKE + 6, 12, 9, ZINK[3]); P.vl(360, RACKE + 6, 9, ZINK[4]); P.vl(371, RACKE + 6, 9, ZINK[1]); for (let y = RACKE + 8; y < RACKE + 14; y += 2) P.hl(362, y, 8, ZINK[1]);

  // 7. glasräcket: rostfria stolpar, glas med grön kant och reflexer, ledstång och bottenprofil
  const stolpar = [];
  for (let x = FAS + 2; x < FW - 4; x += 48) stolpar.push(x);
  for (let y = RACKE + 3; y < GROUND - 3; y++) for (let x = FAS; x < FW; x++) {
    const s = (((x - y * 0.6) % 31) + 31) % 31;
    P.px(x, y, 0xd8eef4, 0.2);
    if (s < 2 || s === 4) P.px(x, y, 0xffffff, 0.32);
  }
  for (const sx of stolpar) for (let y = RACKE + 3; y < GROUND - 3; y++) { P.px(sx + 3, y, 0x9cc8bc, 0.7); P.px(sx - 1, y, 0x9cc8bc, 0.7); }
  P.hl(FAS, RACKE + 3, FW - FAS, 0xeef8fa, 0.5);
  for (const sx of stolpar) for (let y = RACKE; y < GROUND; y++) { P.px(sx, y, ZINK[4]); P.px(sx + 1, y, ZINK[2]); P.px(sx + 2, y, ZINK[1]); }
  P.hl(FAS, RACKE, FW - FAS, ZINK[4]); P.hl(FAS, RACKE + 1, FW - FAS, ZINK[3]); P.hl(FAS, RACKE + 2, FW - FAS, ZINK[1]);
  P.hl(FAS, GROUND - 3, FW - FAS, ZINK[3]); P.hl(FAS, GROUND - 2, FW - FAS, ZINK[2]); P.hl(FAS, GROUND - 1, FW - FAS, JARN[3]);
  // stolpen till ljusslingan längst till höger
  for (let y = 12; y < GROUND; y++) { P.px(FW - 4, y, ZINK[4]); P.px(FW - 3, y, ZINK[2]); P.px(FW - 2, y, ZINK[0]); }
  P.hl(FW - 5, 11, 5, ZINK[3]);

  // 8. takvåningens fasad: attika i zink, puts, träpanel kring skjutdörren, golvfönstret och vägglyktan
  for (let y = 12; y < GROUND; y++) for (let x = 0; x < FAS; x++) {
    let v = 0.68 + (hash(x >> 3, y >> 2, 951) - 0.5) * 0.06;
    if (x >= FAS - 2) v = x === FAS - 1 ? 0.2 : 0.4;
    P.px(x, y, tone(PUTS, v, x, y));
  }
  for (let y = 15; y < GROUND - 4; y++) for (let x = 28; x <= 70; x++) {   // träpanelen: stående ribbor med springor
    const r = (x - 28) % 4;
    P.px(x, y, r === 3 ? TRA[0] : tone(TRA, (r === 0 ? 0.78 : r === 1 ? 0.58 : 0.46) - (y - 15) * 0.002 + (hash((x - 28) >> 2, 0, 952) - 0.5) * 0.08, x, y));
  }
  P.hl(0, 12, FAS, ZINK[4]); P.hl(0, 13, FAS, ZINK[3]); P.hl(0, 14, FAS, ZINK[1]); P.px(FAS - 1, 13, ZINK[1]);
  HP.skugga(P, 0, FAS - 1, 15, 3);
  for (let y = GROUND - 4; y < GROUND; y++) for (let x = 0; x < FAS; x++) P.px(x, y, tone(STEN, y === GROUND - 4 ? 0.85 : 0.45 - (y - GROUND + 3) * 0.08, x, y));
  door_(P, DOOR.x0, 26, DOOR.x1 - DOOR.x0, GROUND - 26, 0x30343a, true, ZINK);
  HP.fonster(K, 76, 22, 16, 52, { sp: [1, 3], ram: ZINK, gardin: 0xeae4d4, krona: false, glas });
  // spaljén med murgröna till vänster om dörren
  for (let y = 20; y < GROUND - 5; y++) for (let x = 4; x <= 24; x++) if ((x - 4) % 5 === 0 || (y - 20) % 6 === 0) P.px(x, y, (x - 4) % 5 === 0 ? TRA[2] : TRA[3]);
  for (let k = 0; k < 70; k++) {
    const lx = 3 + Math.round(hash(k, 1, 955) * 22), ly = GROUND - 6 - Math.round(hash(k, 2, 955) ** 0.7 * 54);
    if (lx > 12 && lx < 22 && ly > 32 && ly < 42) continue;   // lyktan
    P.px(lx, ly, BLAD[2]); P.px(lx + 1, ly, BLAD[3]); P.px(lx, ly - 1, BLAD[4]); P.px(lx + 1, ly + 1, BLAD[1]);
  }
  HP.vagglykta(P, 18, 36, false, K.M);
  L.push([17, 39, 3, 2, 0xffe0a0]);
  // takvåningens eget ljus inifrån (skjutdörrens glas och golvfönstret) på kvällen
  TERRASS_GLOD.length = 0;
  TERRASS_GLOD.push([DOOR.x0 + 4, 31, DOOR.x1 - DOOR.x0 - 8, GROUND - 26 - 14], [78, 24, 12, 48]);

  // 9. ljusslingan: en sladd i båge från fasadens hörn till stolpen, glödlampor var tionde punkt
  for (let x = FAS - 1; x <= FW - 3; x++) {
    const u = (x - FAS + 1) / (FW - 2 - FAS), y = Math.round(16 + u * -4 + Math.sin(u * Math.PI) * 10);
    P.px(x, y, JARN[3]);
    if ((x - FAS + 5) % 10 === 0) { P.px(x, y + 1, JARN[1]); P.px(x, y + 2, 0xf4ecd0); P.px(x, y + 3, 0xd8cca8); L.push([x, y + 2, 1, 2, 0xffe6a0]); }
  }

  // 10. trädäcket: plankor i platta toner (ljus överkant, mörk underkant, springa), förskjutna skarvar med ljus
  // ändträkant, skruvpar vid skarvarna och en och annan ådring – lugnt, utan brus
  const PH = 6;
  for (let y = GROUND; y < FH; y++) {
    const b = Math.floor((y - GROUND) / PH), r = (y - GROUND) % PH, off = Math.floor(hash(b, 1, 961) * 96);
    for (let x = 0; x < FW; x++) {
      const seg = Math.floor((x + off) / 96), sx = (x + off) % 96, mork = hash(seg, b, 962) > 0.62;
      let c = DACK[mork ? 2 : 3];
      if (r === PH - 1 || sx === 0) c = DACK[0];
      else if (r === 0) c = DACK[mork ? 3 : 4];
      else if (r === PH - 2) c = DACK[mork ? 1 : 2];
      else if (sx === 1) c = DACK[4];
      else if (r === 2 && hash(seg, b, 963) > 0.6 && sx > 24 + hash(seg, b, 964) * 20 && sx < 54 + hash(seg, b, 965) * 30) c = DACK[mork ? 1 : 2];   // ådringen
      else if ((r === 1 || r === 3) && (sx === 4 || sx === 92)) c = DACK[1];   // skruvarna
      P.px(x, y, c);
    }
  }
  for (let y = GROUND; y < GROUND + 4; y++) P.darken(0, y, FW, 1, [0.62, 0.74, 0.86, 0.94][y - GROUND]);   // räckets och fasadens skugga
  // dörrmattan
  for (let y = GROUND + 3; y < GROUND + 9; y++) for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) P.px(x, y, y === GROUND + 3 ? ANTR[3] : y === GROUND + 8 ? ANTR[0] : (x + y) % 4 === 0 ? ANTR[2] : ANTR[1]);
  for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) P.darken(x, GROUND + 9, 1, 1, 0.8);
  PENNOR.kruka(P, DOOR.x0 - 13, GROUND + 6, 0xe04848); PENNOR.kruka(P, DOOR.x1 + 8, GROUND + 6, 0xf0c030);

  // 11. planteringslådorna vid räcket (prydnadsgräs och lavendel, buxbomsklot) och olivträdet i hörnet
  const lada = (x0, x1, fyll) => {
    for (let y = GROUND - 1; y <= GROUND + 10; y++) for (let x = x0; x <= x1; x++) {
      if (y === GROUND - 1) { P.px(x, y, ANTR[4]); continue; }
      P.px(x, y, tone(ANTR, (x === x0 ? 0.85 : x === x1 ? 0.15 : 0.5) - (y - GROUND) * 0.02 + (y === GROUND ? 0.2 : 0), x, y));
    }
    for (let x = x0 - 1; x <= x1 + 2; x++) { P.darken(x, GROUND + 11, 1, 1, 0.66); if (bayer(x, 0) < 0.5) P.darken(x, GROUND + 12, 1, 1, 0.82); }
    fyll(x0, x1);
  };
  lada(100, 146, (x0, x1) => {
    for (let x = x0 + 1; x < x1; x++) {   // prydnadsgräset i tuvor, ljusare toppar mot ljuset
      const tuva = Math.sin((x - x0) / 3.2) * 0.5 + 0.5, h = 6 + Math.round(tuva * 10 + hash(x, 1, 971) * 3);
      for (let j = 0; j < h; j++) { const X = x + Math.round((j / h) ** 2 * (x % 3 - 1) * 3); P.px(X, GROUND - 1 - j, j === h - 1 ? 0xd8d0a0 : tone(BLAD, 0.35 + j / h * 0.5, X, j)); }
    }
    for (let k = 0; k < 6; k++) { const lx = x0 + 4 + k * 8; for (let j = 0; j < 7; j++) P.px(lx, GROUND - 2 - j, j > 3 ? (j & 1 ? 0x9a7ad8 : 0x7a5abe) : BLAD[2]); }
  });
  lada(250, 296, (x0, x1) => {
    for (let k = 0; k < 4; k++) {   // klippta buxbomsklot
      const cx = x0 + 7 + k * 11, cy = GROUND - 5;
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const q = (x * x + y * y) / 26; if (q > 1) continue; P.px(cx + x, cy + y, tone(BLAD, 0.62 - x * 0.06 - y * 0.07 + (hash(cx + x, cy + y, 972) - 0.5) * 0.16, cx + x, cy + y)); }
    }
  });
  // olivträdet: kruka i antracit, en vriden stam och en silvergrön krona som når upp över räcket
  { const ox = 366, oy = GROUND + 14;
    for (let y = oy - 12; y < oy; y++) for (let x = ox - 12; x <= ox + 12; x++) P.px(x, y, tone(ANTR, (x === ox - 12 ? 0.85 : x === ox + 12 ? 0.15 : 0.5) + (y === oy - 12 ? 0.35 : 0), x, y));
    for (let x = ox - 13; x <= ox + 13; x++) { P.darken(x, oy, 1, 1, 0.66); P.darken(x, oy + 1, 1, 1, 0.84); }
    for (let y = oy - 13; y > 44; y--) { const sx = ox + Math.round(Math.sin(y / 6) * 2); P.px(sx, y, TRA[1]); P.px(sx + 1, y, TRA[0]); if (y < 62 && y % 7 === 0) P.line(sx, y, sx + (y % 14 ? -6 : 6), y - 5, TRA[1]); }
    for (const [cx, cy, rx, ry] of [[358, 50, 10, 6], [374, 46, 9, 6], [366, 38, 9, 5], [352, 42, 6, 4], [378, 56, 6, 4]])
      for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
        const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (hash(x, y, 973) - 0.5) * 0.45;
        if (q > 1) continue;
        P.px(x, y, tone(OLIV, 0.55 - (x - cx) / rx * 0.22 - (y - cy) / ry * 0.3 + (hash(x >> 1, y, 974) > 0.8 ? 0.25 : 0), x, y));
      }
    for (let k = 0; k < 7; k++) P.px(350 + hash(k, 1, 975) * 30, 38 + hash(k, 2, 975) * 20, 0x3a2a4a);   // oliverna
  }
  // bakgrundens ljus som förgrunden täcker (fasaden, olivträdet, taken) ska inte lysa igenom på kvällen
  const bak = L.splice(0, nBak).filter(([x, y]) => Q.d[((y * FW + x) << 2) + 3] === 0);
  L.unshift(...bak);
  TERRASS_FRAM_D = Q.d;
}
// det som rör sig i utsikten, mellan bakgrunden och förgrunden: bilarna och bussen på kajgatan (två körfält),
// motorbåten på ån och måsarna. FORDON ger läget så att kvällsljuset kan tända deras lyktor på samma ställe.
const FORDON = [   // [fart (punkter/s, minus = åt vänster), start, längd, färg, buss]
  [11, 0.1, 5, 0xd8433a, 0], [-9, 0.35, 5, 0xf4f1ea, 0], [13, 0.62, 5, 0x3a7bd5, 0], [-7, 0.8, 11, 0xf0c020, 1], [8, 0.9, 5, 0x2a2e36, 0], [-12, 0.12, 5, 0x46a35a, 0],
];
function fordonLage(f, t) {
  const [v, s0, len] = f, span = FW - TR.FAS + 24, u = ((s0 * span + t * Math.abs(v)) % span + span) % span;
  return { x: Math.round(v > 0 ? TR.FAS - 12 + u : FW + 12 - u - len), y: TR.GATA + (v > 0 ? 1 : 0), dir: v > 0 ? 1 : -1 };
}
const batLage = (t) => ({ x: Math.round(TR.FAS - 20 + ((t * 5 + 140) % (FW - TR.FAS + 40))), y: TR.KAJ2 - 2 });
function terrassLiv(ctx, t) {
  for (const f of FORDON) {
    const { x, y, dir } = fordonLage(f, t), [, , len, col, buss] = f, lj = mix(col, 0xffffff, 0.35), mo = mul(col, 0.7);
    if (buss) {
      r1(ctx, x, y - 3, len, 3, col); r1(ctx, x, y - 3, len, 1, lj); r1(ctx, x, y, len, 1, mo);
      for (let i = 1; i < len - 1; i += 2) r1(ctx, x + i, y - 2, 1, 1, 0x3a5274);
    } else {
      r1(ctx, x, y - 1, len, 2, col); r1(ctx, x, y, len, 1, mo); r1(ctx, x + 1, y - 2, len - 2, 1, lj);
      r1(ctx, x + (dir > 0 ? len - 2 : 1), y - 2, 1, 1, 0x8eb2d6);
    }
    r1(ctx, x + 1, y + 1, 1, 1, 0x1e2226); r1(ctx, x + len - 2, y + 1, 1, 1, 0x1e2226);
  }
  // motorbåten med en vit plym av skum bakom sig
  const b = batLage(t);
  r1(ctx, b.x, b.y, 8, 1, 0xfffdf7); r1(ctx, b.x + 1, b.y + 1, 6, 1, 0xb6b2a8); r1(ctx, b.x + 2, b.y - 1, 3, 1, 0x3a5274); r1(ctx, b.x + 2, b.y - 2, 2, 1, 0xd8d4ca);
  for (let i = 1; i < 9; i++) if ((i + Math.floor(t * 6)) % 3) r1(ctx, b.x - i, b.y + 1 - (i > 4 ? 0 : 0), 1, 1, i < 4 ? 0xf4f8fa : 0x9cc4e2);
  // måsarna
  for (let k = 0; k < 3; k++) {
    const x = Math.round(TR.FAS + 10 + ((t * (6 + k * 2) + k * 97) % (FW - TR.FAS))), y = 18 + k * 6 + Math.round(Math.sin(t * 0.7 + k) * 3);
    if (x > FW - 6) continue;
    const upp = Math.floor(t * 4 + k) % 2, c = 0x3a4250;
    r1(ctx, x, y, 1, 1, c); r1(ctx, x - 1, y - upp, 1, 1, c); r1(ctx, x + 1, y - upp, 1, 1, c); r1(ctx, x - 2, y - 1 + upp, 1, 1, c); r1(ctx, x + 2, y - 1 + upp, 1, 1, c);
  }
}
// takvåningens glas lyser varmt inifrån på kvällen (ritas före figuren, så att den går framför dörren)
function terrassGlod(ctx, dusk) {
  if (!(dusk > 0)) return;
  ctx.globalAlpha = dusk * 0.6;
  for (const [x, y, w, h] of TERRASS_GLOD) { r1(ctx, x, y, w, h, 0xffcf7a); r1(ctx, x, y + h - (h >> 2), w, h >> 2, 0xffe2a8); }
  ctx.globalAlpha = 1;
}
// syns punkten genom förgrunden? (lyktorna i utsikten ska inte lysa genom fasaden eller olivträdet)
const fri = (x, y) => { const d = TERRASS_FRAM_D; return !d || x < 0 || y < 0 || x >= FW || y >= FH || d[((y * FW + x) << 2) + 3] === 0; };
// kvällen (efter mörkläggningen): tända fönster, lyktor och ljusslingan, billyktor och båtens lanternor, flyglamporna
function terrassSken(ctx, t, dusk) {
  if (dusk > 0) {
    ctx.globalAlpha = Math.min(1, dusk * 1.2);
    for (const [x, y, w, h, c] of TERRASS_LJUS) r1(ctx, x, y, w, h, c);
    ctx.globalAlpha = dusk * 0.28;
    for (const [x, y, w, h, c] of TERRASS_LJUS) if (w > 1 || h > 1) r1(ctx, x - 1, y - 1, w + 2, h + 2, c);
    ctx.globalAlpha = dusk;
    const lykta = (x, y, c) => { if (fri(x, y)) r1(ctx, x, y, 1, 1, c); };
    for (const f of FORDON) {
      const { x, y, dir } = fordonLage(f, t), len = f[2];
      lykta(dir > 0 ? x + len - 1 : x, y - 1, 0xfff6c0); lykta(dir > 0 ? x : x + len - 1, y - 1, 0xff3a2a);
    }
    const b = batLage(t);
    lykta(b.x + 7, b.y - 1, 0x6aff7a); lykta(b.x + 3, b.y - 3, 0xfff6c0);
    ctx.globalAlpha = 1;
  }
  if ((t % 1.6) < 0.55) for (const [x, y] of TERRASS_LAMPOR) { r1(ctx, x, y, 1, 1, 0xff4a3a); if (dusk > 0) { ctx.globalAlpha = 0.3 * dusk + 0.1; r1(ctx, x - 1, y - 1, 3, 3, 0xff4a3a); ctx.globalAlpha = 1; } }
}

// ================= bänken, kannan och bäddarna (bilder målade en gång) =================
// redskapsbänken: bakbräda med en spade och en kratta, skiva, hylla med krukor; fröpåsarna och kannan står på skivan
const bankBild = () => DK.bild('tg-bank', 72, 46, 7, 37, (P) => {
  const w = BENCH.x1 - BENCH.x0;
  for (let y = -32; y <= -15; y++) for (let x = 4; x < w - 4; x++) { const k = (x - 4) % 6; P.px(x, y, tone(TRA, 0.5 + (k === 0 ? -0.2 : k === 1 ? 0.12 : 0) - (y + 32) * 0.01 + (y === -32 ? 0.32 : 0), x, y)); }
  for (const x of [3, w - 5]) DK.stolpe(P, x, -33, -15, 2, TRA, x);
  // spaden och krattan på var sin krok
  P.px(26, -31, JARN[3]); P.vl(26, -30, 5, TRA[3]); P.vl(27, -30, 5, TRA[1]); P.rect(25, -25, 4, 4, ZINK[3]); P.vl(25, -25, 4, ZINK[4]); P.vl(28, -25, 4, ZINK[1]); P.hl(25, -21, 4, ZINK[1]);
  P.px(45, -31, JARN[3]); P.hl(40, -30, 11, JARN[3]); P.hl(40, -29, 11, JARN[1]); for (let x = 40; x <= 50; x += 2) P.px(x, -28, JARN[2]); P.vl(45, -27, 6, TRA[3]);
  // skivan och benen
  DK.brada(P, 0, -14, w, 3, TRA, 3, 0.08);
  P.hl(1, -11, w - 2, TRA[1]);
  for (const x of [2, w - 5]) DK.stolpe(P, x, -10, 0, 3, TRA, x + 5);
  DK.brada(P, 5, -5, w - 10, 2, TRA, 7, -0.04);
  // krukor och en jordsäck på hyllan
  for (const kx of [8, 14, 20]) { for (let j = -9; j <= -6; j++) { const ins = j > -8 ? 1 : 0; for (let i = ins; i < 5 - ins; i++) P.px(kx + i, j, tone(TERR, 0.72 - i * 0.12 + (j === -9 ? 0.2 : 0), kx + i, j)); } }
  for (let j = -11; j <= -6; j++) for (let i = 0; i < 9; i++) P.px(36 + i, j, tone([0x2a4a22, 0x3a6a2c, 0x52883a, 0x6ea84a], 0.7 - i * 0.06 - (j + 11) * 0.05 + (j === -11 ? 0.2 : 0), i, j));
  P.hl(38, -9, 5, 0xf4f1ea); P.hl(38, -8, 3, 0xd84a3a);
  // fröpåsarna
  for (let k = 0; k < 4; k++) {
    const x = 30 + k * 6, c = [0xe8b230, 0x6ab83a, 0xd84a3a, 0x8a5ad8][k];
    P.rect(x, -22, 5, 8, c); P.hl(x, -22, 5, mix(c, 0xfff8ec, 0.35)); P.vl(x + 4, -21, 7, mul(c, 0.72));
    P.rect(x + 1, -20, 3, 3, 0xf4f1ea); P.px(x + 2, -19, mul(c, 0.8));
  }
  tra(P);
  DK.markskugga(P, (w >> 1) + 3, 1, (w >> 1) + 4, 3, 0.3);
});
const kannaBild = () => DK.bild('tg-kanna', 20, 15, 3, 6, (P) => {
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) P.px(i, j, tone(KANNA, 0.72 - i * 0.06 - j * 0.05 + (j === 0 ? 0.22 : 0) + (i === 0 ? 0.12 : 0), i, j));
  P.line(8, 4, 11, 1, KANNA[2]); P.line(8, 5, 11, 2, KANNA[1]); P.rect(12, -1, 2, 3, KANNA[3]); P.px(13, 1, KANNA[1]);
  P.hl(2, -3, 4, KANNA[3]); P.px(1, -2, KANNA[3]); P.px(1, -1, KANNA[2]); P.px(6, -2, KANNA[2]); P.px(6, -1, KANNA[1]);
  P.px(1, 1, KANNA[4]); P.px(2, 1, KANNA[4]);
  DK.kontur(P, mix(DK.KONTUR, KANNA[0], 0.45), KANNA[0], 0.5);
});
const PALLK = [0x4a3a2a, 0x6e5a42, 0x947c5c, 0xb69c76, 0xd2bc94];   // pallkragens obehandlade trä
// bädden: odlingslåda (radhus/villa), pallkrage med gångjärn (husvagnen) eller terrakottakruka (terrassen).
// Lådan ses snett uppifrån: bakre kanten, jorden, den ljusa framkanten och framsidan i plankor.
// wet: jorden är mörk när den är vattnad i dag, ljus och sprucken när den är torr
function baddBild(kind, wet) {
  const pot = kind === 'takvaning' || kind === 'husbat', pall = kind === 'husvagn';
  return DK.bild(`tg-badd|${kind}|${wet ? 1 : 0}`, BW + 14, BH + 18, 4, BH + 10, (P) => {
    const J = wet ? JORDV : JORDT;
    const jord = (x, y) => { let v = 0.5 + (hash(x >> 1, y, 760) - 0.5) * 0.5 + (hash(x, y, 761) > 0.9 ? 0.3 : 0) - (y === -BH - 4 ? 0.3 : 0); if (!wet && hash(x, y >> 1, 762) > 0.92) v = 0; P.px(x, y, tone(J, v, x, y)); };
    if (pot) {
      for (let j = 0; j < BH - 3; j++) {
        const y = -BH + 3 + j, ins = 1 + Math.round((j / (BH - 3)) * 4);
        for (let x = ins; x < BW - ins; x++) { const f = (x - ins) / (BW - ins * 2); P.px(x, y, TERR[Math.max(0, (f < 0.12 ? 4 : f < 0.62 ? 3 : f < 0.9 ? 2 : 1) - (j === 6 || j === 7 ? 1 : 0) + (j === 5 && f < 0.9 ? 1 : 0) - (j === 5 && f < 0.12 ? 1 : 0))]); }
      }
      for (let x = -1; x <= BW; x++) { P.px(x, -BH, tone(TERR, 0.95 - (x / BW) * 0.2, x, -BH)); P.px(x, -BH + 1, tone(TERR, 0.6 - (x / BW) * 0.3, x, -BH + 1)); P.px(x, -BH + 2, tone(TERR, 0.4 - (x / BW) * 0.25, x, -BH + 2)); }
      for (let x = 1; x < BW - 1; x++) P.px(x, -BH - 5, tone(TERR, 0.5, x, -BH - 5));
      for (let y = -BH - 4; y <= -BH - 1; y++) { P.px(0, y, TERR[3]); P.px(BW - 1, y, TERR[1]); for (let x = 1; x < BW - 1; x++) jord(x, y); }
      DK.kontur(P, mix(DK.KONTUR, TERR[0], 0.4), TERR[0], 0.5);
      DK.markskugga(P, (BW >> 1) + 3, 0, (BW >> 1) - 1, 2.6, 0.3);
      return;
    }
    const pal = pall ? PALLK : TRA, s = pall ? 770 : 771, ph = pall ? 10 : 7;
    // framsidan: liggande plankor, hörnstolpar (lådan) eller hörnbeslag (pallkragen)
    for (let y = -BH + 2; y <= -1; y++) for (let x = 0; x < BW; x++) {
      const j = y + BH - 2, pl = Math.floor(j / ph), r = j % ph;
      if (r === ph - 1) { P.px(x, y, pal[0]); continue; }
      let v = 0.6 + (hash(pl, 0, s) - 0.5) * 0.14 - (r / (ph - 1)) * 0.14 + (r === 0 ? 0.14 : 0) - (x > BW - 8 ? 0.08 : 0);
      if (hash(x >> 2, y, s + 1) > 0.93) v -= 0.16;
      if (!pall && (x < 3 || x > BW - 4)) v = (x === 0 ? 0.9 : x === 1 || x === BW - 3 ? 0.62 : x === BW - 1 ? 0.3 : 0.48) - j * 0.006;
      P.px(x, y, tone(pal, v, x, y));
    }
    // ovansidan: bakre kanten, sidorna och den ljusa framkanten runt jorden
    for (let x = 0; x < BW; x++) { P.px(x, -BH - 6, tone(pal, 0.86 - (x / BW) * 0.2, x, -BH - 6)); P.px(x, -BH - 5, tone(pal, 0.4, x, -BH - 5)); P.px(x, -BH, tone(pal, 0.95 - (x / BW) * 0.2, x, -BH)); P.px(x, -BH + 1, tone(pal, 0.62 - (x / BW) * 0.2, x, -BH + 1)); }
    for (let y = -BH - 4; y <= -BH - 1; y++) { P.px(0, y, pal[4]); P.px(1, y, pal[2]); P.px(BW - 2, y, pal[3]); P.px(BW - 1, y, pal[1]); for (let x = 2; x < BW - 2; x++) jord(x, y); }
    if (pall) for (const hx of [0, BW - 3]) for (let pl = 0; pl < 2; pl++) { const y0 = -BH + 2 + pl * ph + 2; P.rect(hx, y0, 3, 4, ZINK[2]); P.vl(hx, y0, 4, ZINK[4]); P.px(hx + 1, y0 + 1, ZINK[0]); P.px(hx + 1, y0 + 3, ZINK[0]); }
    tra(P);
    DK.markskugga(P, (BW >> 1) + 3, 1, (BW >> 1) + 3, 3, 0.32);
  });
}

// ================= bäddarna och plantorna =================
function drawBed(c, kind, x, y, b, st, t) {
  // lådan och jorden (en bild per sort och fukt)
  DK.put(c, baddBild(kind, st === 'vattnad' || st === 'mogen'), x, y);
  if (!b) return;
  const G = grodaOf(b.g);
  if (!G) return;
  const k = Math.min(1, b.v / G.dagar), ripe = st === 'mogen', dead = st === 'vissen';
  const leaf = dead ? [0x5a4a20, 0x7a6a30, 0x9a8a4a] : [0x2e6a26, 0x4a9a3a, 0x7ac85a];
  const n = 4;
  for (let p = 0; p < n; p++) {
    const px = x + 6 + p * 10, base = y - BH - 2;
    const h = dead ? 4 : Math.round(3 + k * 12) + (Math.sin(t * 2 + p) > 0.6 ? 1 : 0);
    // stjälken och bladen (sorten styr formen)
    if (G.id === 'lok' || G.id === 'rodlok') { for (let s = 0; s < 3; s++) for (let q = 0; q < h; q++) r1(c, px + s * 2 - 2 + (dead ? q >> 2 : 0), base - q, 1, 1, leaf[q % 3]); if (k > 0.5 || ripe) { const pal = ravaraPal(G.id); r1(c, px - 2, base - 1, 5, 3, pal[2]); r1(c, px - 1, base - 2, 3, 1, pal[3]); } }
    else if (G.id === 'morot') { for (let q = 0; q < h; q++) { r1(c, px + (q % 2 ? 1 : -1) * (q >> 2), base - q, 1, 1, leaf[(q + p) % 3]); r1(c, px, base - q, 1, 1, leaf[1]); } if (ripe || k > 0.6) r1(c, px - 1, base, 3, 2, 0xf07a1e); }
    else if (G.id === 'potatis') { for (let q = 0; q < h; q++) r1(c, px + Math.round(Math.sin(q) * 1.5), base - q, 1, 1, leaf[1]); for (let q = 2; q < h; q += 3) { r1(c, px - 2, base - q, 2, 2, leaf[2]); r1(c, px + 1, base - q - 1, 2, 2, leaf[0]); } if (ripe) r1(c, px, base - h - 1, 2, 2, 0xf4f1ea); }
    else { // tomat och paprika: buske med frukter
      for (let q = 0; q < h; q++) r1(c, px, base - q, 1, 1, leaf[0]);
      for (let q = 3; q < h; q += 3) { r1(c, px - 3, base - q, 3, 2, leaf[1]); r1(c, px + 1, base - q + 1, 3, 2, leaf[2]); }
      if (ripe || k > 0.7) { const pal = ravaraPal(G.id); for (let f = 0; f < (ripe ? 3 : 1); f++) { const fy = base - 4 - f * 4; r1(c, px + (f & 1 ? 2 : -3), fy, 3, 3, ripe ? pal[2] : 0x6ab83a); r1(c, px + (f & 1 ? 2 : -3), fy, 1, 1, ripe ? pal[4] : 0xa8e070); } }
    }
  }
  // en skylt med grödan, en droppe om den är torr, gnistor när den är mogen
  c.drawImage(ravaraIcon(G.id), x + BW - 13, y - BH + 6);
  if (st === 'torr') { const bob = Math.round(Math.sin(t * 4) * 1.5); r1(c, x + BW / 2 - 2, y - BH - 26 + bob, 5, 6, 0x3a8ae0); r1(c, x + BW / 2 - 1, y - BH - 28 + bob, 3, 2, 0x3a8ae0); r1(c, x + BW / 2 - 1, y - BH - 25 + bob, 1, 2, 0xc8e8ff); }
  if (ripe && Math.floor(t * 3) % 2) for (const [dx, dy] of [[4, -24], [BW - 6, -20], [BW / 2, -28]]) { r1(c, x + dx, y - BH + dy, 1, 3, 0xfff6a0); r1(c, x + dx - 1, y - BH + dy + 1, 3, 1, 0xfff6a0); }
}
// äppelträdet: stadens lönnkrona med markskugga, äpplena (tre toner och en glans) inne i kronan
function drawTree(c, ripe) {
  const { x, y } = TREE;
  propKit().tree(c, 'lonn', x, y);
  if (ripe) for (let k = 0; k < 9; k++) {
    const a = hash(k, 1, 43) * Math.PI * 2, r = 0.25 + Math.sqrt(hash(k, 2, 43)) * 0.55, ax = Math.round(x + Math.cos(a) * r * 20) - 1, ay = Math.round(y - 58 + Math.sin(a) * r * 15) - 1;
    r1(c, ax, ay, 3, 3, RODT[2]); r1(c, ax, ay, 2, 1, RODT[3]); r1(c, ax, ay, 1, 1, RODT[4]); r1(c, ax + 2, ay + 1, 1, 2, RODT[1]); r1(c, ax + 1, ay + 2, 1, 1, RODT[1]); r1(c, ax + 1, ay - 1, 1, 1, 0x5a3a1a);
  }
}
const drawCan = (c, x, y) => DK.put(c, kannaBild(), x, y);   // vattenkannan (i handen eller på bänken)
const staketBild = () => DK.bild('tg-staket', FW + 20, STAKET_H + 14, 2, STAKET_H + 6, (P) => DK.malaLopa(P, FW + 8, 'vit', 77, null));

// ================= scenen =================
export function makeTradgard(A) {
  const g = A.game, kind = tradgardOf(g.home) ? g.home : 'radhus', T = tradgardOf(kind);
  if (!BG.has(kind)) BG.set(kind, paintBg(kind));
  const beds = BEDS[kind];
  const walker = createWalker({ W: FW, H: FH, left: 6, right: FW - 6, top: GROUND + 4, bottom: FH - 4, spawn: [DOOR.x0 + 14, GROUND + 10] });
  const obst = beds.map(([x, y]) => [x - 1, y - BH - 4, x + BW + 1, y + 1]);
  obst.push([BENCH.x0, BENCH.y - 10, BENCH.x1, BENCH.y]);
  if (T.trad) obst.push([TREE.x - 5, TREE.y - 6, TREE.x + 6, TREE.y + 1]);
  if (kind === 'takvaning') obst.push(...TERRASS_HINDER);
  if (kind === 'husbat') obst.push(...BATDACK_HINDER);
  walker.setObstacles(obst); walker.snapFree();
  walker.speed = 70;
  let t = 0, hover = null, watering = 0;
  const drops = [];
  const gd = () => g.garden();
  const stateOf = (i) => g.bedState(gd().beds[i]);

  // bäddarna och kannan: samma odling som husvagnens krukor i staden (js/core/odla.js)
  const waterAt = (i) => () => { const [x, y] = beds[i]; water(x + BW / 2, y - BH); };
  const bedAction = (i) => odlaBed(A, i, { water: waterAt(i) });
  function water(x, y) { watering = 1.2; play('slide'); for (let k = 0; k < 18; k++) drops.push({ x: x + (Math.random() - 0.5) * 30, y: y - 20 - Math.random() * 6, vy: 30 + Math.random() * 30, life: 0.6 }); }
  const benchAction = () => waterAll(A, { water: () => water((BENCH.x0 + BENCH.x1) / 2 + 60, BENCH.y - 30) });
  function treeAction() {
    if (g.treeReady()) { const r = g.harvestTree(); play('ok'); toast($t`🍎 ${r.n} äpplen till skafferiet!${r.glad ? ` +${r.glad} 😊` : ''}`, 'good'); }
    else { const kvar = Math.max(1, 3 - (g.day - (gd().trad.skord | 0))); toast(kvar === 1 ? $t`🍎 Äpplena mognar om ${kvar} dag.` : $t`🍎 Äpplena mognar om ${kvar} dagar.`); }
  }
  function goIn() { play('door'); A.roomSub = 0; A.go('room'); }
  function spots() {
    const L = beds.map(([x, y], i) => ({ id: 'badd' + i, r: [x - 2, y - BH - 30, x + BW + 2, y + 2], go: [x + BW / 2, y + 8], act: () => bedAction(i) }));
    L.push({ id: 'bank', r: [BENCH.x0, BENCH.y - 26, BENCH.x1, BENCH.y], go: [(BENCH.x0 + BENCH.x1) / 2, BENCH.y + 8], act: benchAction });
    L.push({ id: 'dorr', r: [DOOR.x0 - 4, 20, DOOR.x1 + 4, GROUND + 6], go: [(DOOR.x0 + DOOR.x1) / 2, GROUND + 6], act: goIn });
    if (T.trad) L.push({ id: 'trad', r: [TREE.x - 32, TREE.y - 88, TREE.x + 32, TREE.y + 2], go: [TREE.x - 12, TREE.y + 8], act: treeAction });
    return L;
  }
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  function label(ctx) {
    const s = hover && spotAt(hover.x, hover.y);
    if (!s) return;
    let txt = '';
    if (s.id.startsWith('badd')) { const i = +s.id.slice(4), b = gd().beds[i], st = stateOf(i), G = b && grodaOf(b.g); txt = st === 'tom' ? $t('TOM BÄDD - SÅ NÅGOT') : st === 'torr' ? $t`${G.name.toUpperCase()} - BEHÖVER VATTEN` : st === 'vattnad' ? $t`${G.name.toUpperCase()} - DAG ${b.v}/${G.dagar}` : st === 'mogen' ? $t`${G.name.toUpperCase()} - MOGEN! SKÖRDA` : $t('VISSNAD - RENSA'); }
    else txt = { bank: $t('VATTENKANNAN - VATTNA ALLT'), dorr: $t('IN IGEN'), trad: g.treeReady() ? $t('ÄPPELTRÄDET - PLOCKA ÄPPLEN') : $t('ÄPPELTRÄDET') }[s.id];
    const w = textW(SMALL, txt) + 10, x = Math.round(Math.max(2, Math.min(FW - w - 2, hover.x - w / 2))), y = Math.max(2, hover.y - 24);
    r1(ctx, x, y, w, 11, 'rgba(20,18,26,.9)'); ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      t += dt; walker.update(dt);
      if (watering > 0) watering -= dt;
      for (const d of drops) { d.y += d.vy * dt; d.life -= dt; }
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].life <= 0) drops.splice(i, 1);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG.get(kind), 0, 0);
      // kvällsljus (gult → blått) efter klockan
      const h = (g.min / 60) % 24, dusk = h >= 19 ? Math.min(1, (h - 19) / 3) : h < 6 ? 1 : 0;
      if (kind === 'takvaning') { terrassLiv(ctx, t); ctx.drawImage(TERRASS_FRAM, 0, 0); terrassGlod(ctx, dusk); }
      if (kind === 'husbat') { batdackLiv(ctx, t); ctx.drawImage(batdackFram(), 0, 0); batdackFore(ctx, t); }
      const items = [];
      beds.forEach(([x, y], i) => items.push({ fy: y, draw: () => drawBed(ctx, kind, x, y, gd().beds[i], stateOf(i), t) }));
      if (T.trad) items.push({ fy: TREE.y, draw: () => drawTree(ctx, g.treeReady()) });
      items.push({ fy: BENCH.y - 1.5, draw: () => DK.put(ctx, bankBild(), BENCH.x0, BENCH.y) });
      if (!(watering > 0)) items.push({ fy: BENCH.y - 1, draw: () => drawCan(ctx, BENCH.x0 + 8, BENCH.y - 20) });
      if (GARD[kind]) items.push({ fy: FH - 2, draw: () => DK.put(ctx, staketBild(), -4, FH - 2) });
      items.push(...folkDrawables(A, t), selfDrawable(A, walker, t));
      if (watering > 0) items.push({ fy: walker.py + 0.1, draw: () => drawCan(ctx, walker.px + (walker.dir === 'left' ? -14 : 4), walker.py - 22) });
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      for (const d of drops) r1(ctx, d.x, d.y, 1, 2, 0x8ac8ff);
      if (dusk > 0) { ctx.fillStyle = `rgba(20,24,60,${(0.45 * dusk).toFixed(2)})`; ctx.fillRect(0, 0, FW, FH); }
      if (kind === 'takvaning') terrassSken(ctx, t, dusk);
      if (kind === 'husbat') batdackSken(ctx, t, dusk);
      // namnet på platsen
      const name = $t(T.namn).toUpperCase(); r1(ctx, 4, 4, textW(SMALL, name) + 10, 11, 'rgba(20,18,26,.85)'); ctxText(ctx, SMALL, name, 9, 7, '#8edc4c');
      label(ctx);
    },
    down(x, y) {
      hover = { x, y };
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > GROUND) walker.walkTo(x, y);
    },
    move(x, y) { hover = { x, y }; },
    exit() {},
    _debug: {
      beds: () => gd().beds.map((b, i) => ({ i, st: stateOf(i), b: b ? { ...b } : null })),
      spot: (id) => { const s = spots().find((x) => x.id === id); return s ? { x: Math.round((s.r[0] + s.r[2]) / 2), y: Math.round((s.r[1] + s.r[3]) / 2), go: s.go } : null; },
      act: (id) => { const s = spots().find((x) => x.id === id); if (!s) return false; s.act(); return true; },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); },
      kind: () => kind,
    },
  };
}
