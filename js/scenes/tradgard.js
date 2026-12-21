// TRÄDGÅRDEN (Carl 2026-10-01: "vi fixar odla i trädgården"): uteplatsen bakom bostaden, dit man
// går genom ytterdörren hemma (room.js frågar: ut i stan eller ut i trädgården).
//   radhus    tegelfasad med altandörr, uteplats, rabatt, gräsmatta med trampstenar, sex odlingslådor, en björk
//   villa     vit panelfasad på stengrund, uteplats, rabatt, stor gräsmatta, åtta odlingslådor och äppelträdet
//   (ritat i Landets stil sedan 2026-12-21: Landets mark-, deko- och huspennor och stadens träd)
//   husvagn   husvagnens sida och grustomten med tre pallkragar
//   takvaning terrassen: trädäck, glasräcke, stadens tak bakom – fyra stora krukor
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

const FW = 384, FH = 216, GROUND = 82;
// bäddarna per bostad: [x, y] = bäddens nedre vänstra hörn (fotlinjen), w × h
const BEDS = {
  radhus: [[120, 128], [176, 128], [232, 128], [120, 176], [176, 176], [232, 176]],
  villa: [[100, 124], [150, 124], [200, 124], [250, 124], [100, 172], [150, 172], [200, 172], [250, 172]],
  husvagn: [[150, 140], [204, 140], [258, 140]],
  takvaning: [[140, 150], [196, 150], [252, 150], [308, 150]],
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
const { VIT, ZINK, JARN, STEN, TRA, BLAD, TAKR, SKIF, MASS, TERR, BLA, BLAP, RODT } = FARGER;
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
  else paintTerrass(P);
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
function paintTerrass(P) {
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < FW; x++) P.px(x, y, tone(SKY5, 0.2 + (y / GROUND) * 0.7, x, y));
  for (let y = GROUND; y < FH; y++) for (let x = 0; x < FW; x++) { const b = Math.floor((y - GROUND) / 7); P.px(x, y, ((y - GROUND) % 7 === 6) ? 0x6a4626 : mix(0xb07a46, 0x9a6a3c, hash(Math.floor((x + b * 23) / 40), b, 5) * 0.6)); }
  // stadens tak bakom glasräcket
  for (let x = 0, i = 0; x < FW; i++) { const w = 18 + hash(i, 1, 21) * 30, h = 18 + hash(i, 2, 21) * 40; for (let y = Math.round(GROUND - h); y < GROUND; y++) for (let xx = x; xx < x + w; xx++) P.px(xx, y, (y % 6 === 2 && xx % 5 === 2) ? 0xf8e0a0 : mix(0x6a7a8e, 0x8a9aac, hash(i, 3, 21))); x += w + 2; }
  for (let y = GROUND - 30; y < GROUND; y++) for (let x = 0; x < FW; x++) P.px(x, y, 0xc8e8f8, 0.35);   // glaset
  P.rect(0, GROUND - 32, FW, 2, 0xd8dce4); P.rect(0, GROUND - 1, FW, 2, 0x8a909a);
  for (let x = 0; x < FW; x += 48) P.rect(x, GROUND - 32, 2, 32, 0xb8bcc6);
  door_(P, DOOR.x0, 26, DOOR.x1 - DOOR.x0, GROUND - 26, 0x2a2a32, true, ZINK);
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
  const pot = kind === 'takvaning', pall = kind === 'husvagn';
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
