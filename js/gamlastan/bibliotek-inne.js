// 📚 BIBLIOTEKET I GAMLA STAN inifrån (Carl 2026-11-18: "bibliotek … läsa sig klokare, med poäng till livsmålet
// Utbildning"; omritat 2026-12-22 – det kom inte med i omritningen och var fortfarande målat på det gamla sättet).
// Samma hantverk som museet bredvid: platta ytor med en ramp på 3–5 toner, ljuset uppifrån vänster, marmor med
// ådring (spisen, härden, fönsterbänken), fasade kanter, kastskugga på väggen under allt som hänger där, markskugga
// under allt som står på golvet och konturer i en mörkare ton av grannfärgen (aldrig svart). Inget brus på ytorna.
// Rummet är 640 px brett och rullar med figuren. Väggen (y < 72): biblioteksgrön tapet med mönster, taklist,
// bröstpanel med fyllningar, dörren UT i ett stenvalv under TYST-skylten, grundarens porträtt över kortkatalogen,
// den stora BOKVÄGGEN med fem ämnen och stegen på rälsen, anslagstavlan och stadskartan bakom Gretas disk,
// VALVFÖNSTRET med glasmålningen (stadens fyra årstider), golvuret, SAGOHYLLAN där katten Dewey sover högst upp och
// den öppna spisen i marmor. Golvet: fiskbensparkett med fogar och glans (fönstret speglar sig), den persiska mattan,
// barnhörnans runda matta, dörrmattan, härden och solstrimman. Allt stillastående målas EN gång per dag/natt
// (paintBibBg); det som rör sig (elden, pendeln och visarna, dammet i solstrimman, lampornas sken) ritas av
// ritaBibLiv varje bildruta. Möblerna på golvet är cachade småbilder som scenen (js/scenes/bibliotek.js) klistrar in.
import { Pix, SMALL, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { FARGER } from '../tassbacken/hus.js';
import { $t } from '../core/i18n.js';

const { MASS, JARN, ZINK, BLAD } = FARGER;
// ---------------------------------------------------------------- paletterna (mörk → ljus)
const GRON = [0x14301c, 0x1e4228, 0x285434, 0x336640, 0x42784e];     // väggfärgen: djup biblioteksgrön
const MAHOG = [0x2a1410, 0x4a2418, 0x6a3420, 0x8a4a2c, 0xa8643a];    // mahogny: bokväggen, uret, disken
const PARK = [0x5a3a1e, 0x7a5028, 0x9a6a36, 0xb08046, 0xc89a5c];     // parketten
const LADER = [0x3e1210, 0x6e1e1a, 0x8e2c24, 0xa8402e, 0xc45e44];    // rött läder: fåtöljerna, stolsdynorna
const GLASG = [0x0e3a24, 0x186a3c, 0x249a56, 0x48c47a, 0x8ae0a8];    // banklampornas gröna glas
const STENR = [0x6e6658, 0x8e8676, 0xaaa290, 0xc4bca8, 0xdcd6c4];    // valvets huggna sten
const MARM = [0x9a8a7a, 0xbcae9e, 0xd4c9ba, 0xe6ded2, 0xf5f0e7];     // spisens och härdens ljusa marmor
const MKANT = 0x6e5e50;
const GULD = [0x6a4a10, 0x9a7018, 0xc89a2c, 0xe8c050, 0xfce890];
const GLASM = [0x9a1a24, 0xd89a20, 0x2a8a4a, 0x2a4ab0, 0xd89a20, 0x9a1a24, 0x2a8a4a];   // glasmålningens fält
const MATTA = { falt: 0x8a2a2a, faltM: 0x6e1e22, kant: 0xd8b070, kantM: 0xb08a50, motiv: 0x2a4a8a, ljus: 0xf0d8a0 };
const SKUGGA = 0x24140e;
const KONTUR = 0x1e100c;
const BOK = [0xd84a6a, 0x3a7bd5, 0x46a35a, 0xf0c030, 0x8a5ad0, 0xf08a2a, 0x228c96, 0xf4f1ea, 0x5a3a28, 0x9a2a2a, 0x2a4a6a];

export const BIB = {
  W: 640, H: 216, WALL_Y: 72,
  DOOR: { x0: 14, x1: 46 },
  KATALOG: { x0: 58, x1: 104 },                       // kortkatalogen med lådor (under porträttet)
  HYLLOR: { x0: 112, x1: 302, n: 5 },                 // den stora bokväggen: fem ämnen, 38 px var
  STEGE: { x: 232 },                                  // stegen på rälsen
  DISK: { x: 310, y: 84, w: 70, h: 24 },              // Gretas disk (golv)
  FONSTER: { x0: 394, x1: 466, y0: 8, y1: 66, cx: 430, cy: 42, r: 34 },   // valvfönstret
  KLOCKA: { x0: 478, x1: 502, cx: 490, cy: 20 },      // golvuret mot väggen
  HYLLA2: { x0: 512, x1: 598 },                       // sagohyllan – katten sover högst upp
  ELD: { x0: 604, x1: 638, y: 100 },                  // öppna spisen i hörnet
  BORD: [{ x: 184, y: 152 }, { x: 262, y: 194 }, { x: 396, y: 150 }, { x: 452, y: 196 }],   // läsborden
  FATOLJ: [{ x: 566, y: 146 }, { x: 604, y: 192 }],   // läsfåtöljerna framför elden
  BARN: { x0: 56, x1: 148, y0: 150, y1: 210, cx: 102, cy: 184 },        // barnhörnan
  GLOB: { x: 168, y: 118 },
  TIDNING: { x: 70, y: 120 },                         // tidningsstället
  VAGN: { x: 338, y: 128 },                           // bokvagnen med återlämnade böcker
  VAXT: { x: 498, y: 116 },
  KRONOR: [240, 430],                                 // taklamporna ovanför bilden (bara skenet syns, om natten)
  KATT: { x: 556, y: 14 },                            // Dewey på sagohyllan
  SOL: { x0: 380, x1: 486 },                          // solstrimman på golvet
};
const { W, H, WALL_Y, DOOR, KATALOG, HYLLOR, STEGE, FONSTER, KLOCKA, HYLLA2, ELD, BARN, KRONOR, SOL, DISK } = BIB;

// ämnena och böckerna: id, titel och det man lär sig (visas som tanke när boken är utläst)
export const AMNEN = [
  { id: 'historia', namn: $t('HISTORIA'), ik: '🏛️' }, { id: 'natur', namn: $t('NATUR'), ik: '🌿' }, { id: 'teknik', namn: $t('TEKNIK'), ik: '⚙️' },
  { id: 'konst', namn: $t('KONST'), ik: '🎨' }, { id: 'sagor', namn: $t('SAGOR'), ik: '🧚' },
];
export const BOCKER = {
  historia: [
    { id: 'hist1', titel: $t('Pixelstaden – från fiskeläge till storstad'), fakta: $t('Visste du att Pixelstaden började som tre fiskestugor vid Sjöboden?') },
    { id: 'hist2', titel: $t('Stadsporten 1699'), fakta: $t('Klockan i Stadsporten har aldrig stått still. Nyckeln förvaras här på Biblioteket.') },
    { id: 'hist3', titel: $t('Gamla stans gränder'), fakta: $t('Den smalaste gränden är bara 90 centimeter bred. Två katter får knappt plats i bredd.') },
  ],
  natur: [
    { id: 'nat1', titel: $t('Fåglarna på Pixelberg'), fakta: $t('Korpen på Pixelberg kan härma berg-och-dalbanans tjut. Den gör det varje morgon.') },
    { id: 'nat2', titel: $t('Skärgårdens fiskar'), fakta: $t('Abborren vid Solön känner igen den som matar den. Fiskarna kallar honom Bosse.') },
    { id: 'nat3', titel: $t('Den stora trädgårdsboken'), fakta: $t('Tomater vill ha sol och vatten – men inte för mycket av något. Precis som vi.') },
  ],
  teknik: [
    { id: 'tek1', titel: $t('Så funkar en dator'), fakta: $t('En dator kan bara räkna till ett. Men den gör det väldigt, väldigt snabbt.') },
    { id: 'tek2', titel: $t('Rymdraketer för nybörjare'), fakta: $t('En raket flyger inte för att den trycker mot luften – utan för att den kastar bränsle bakåt.') },
    { id: 'tek3', titel: $t('Bygg din egen radio'), fakta: $t('Radiovågor går rakt genom väggar. Därför hörs Pixelradion även inne i husvagnen.') },
  ],
  konst: [
    { id: 'kon1', titel: $t('Konstens historia i bilder'), fakta: $t('Den äldsta målningen i staden är en katt på Stadsportens vägg – från 1699.') },
    { id: 'kon2', titel: $t('Måla med pixlar'), fakta: $t('Allt i Pixelstaden är gjort av små rutor. Titta riktigt nära – då ser du dem.') },
    { id: 'kon3', titel: $t('Teaterns mästare'), fakta: $t('Teatern har en lönnlucka i scengolvet. Bara Regissör Rut vet var den är.') },
  ],
  sagor: [
    { id: 'sag1', titel: $t('Tummelisa'), fakta: $t('Tummelisa var inte större än en tumme – men hon vågade mer än de flesta.') },
    { id: 'sag2', titel: $t('Husvagnen som ville bli villa'), fakta: $t('Husvagnen fick aldrig något staket. Men den fick hjul, och det var bättre.') },
    { id: 'sag3', titel: $t('Spöket på Pixelberg'), fakta: $t('Spöket var rädd för mörkret – tills någon gav det en lykta från Lyktmakaren.') },
  ],
};
export const bokAv = (id) => Object.values(BOCKER).flat().find((b) => b.id === id) || null;

// ---------------------------------------------------------------- pennorna
const fyll = (P, x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } };
const spr = (P, x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c != null) P.px(x + i, y + j, c); } });
const ramp = (c) => [mix(mul(c, 0.5), 0x1a1426, 0.2), mix(mul(c, 0.74), 0x2a1f3a, 0.12), c, mix(mul(c, 1.12), 0xfff4e0, 0.12), mix(c, 0xfff4e0, 0.42)];
function kloss(P, x, y, w, h, pal, kant = pal[0]) {
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    let c = pal[2];
    if (Y === y) c = pal[4]; else if (Y === y + h - 1) c = pal[1]; else if (X === x) c = pal[3]; else if (X === x + w - 1) c = pal[1];
    P.px(X, Y, c);
  }
  if (kant != null) P.box(x - 1, y - 1, w + 2, h + 2, kant);
}
const vskugga = (P, x, y, w, h, f = 0.8) => { P.darken(x + w, y + 2, 1, h - 1, f); P.darken(x + 2, y + h, w - 1, 1, f); P.darken(x + w + 1, y + 3, 1, h - 1, 0.9); };
function markskugga(P, cx, cy, rx, ry, a = 0.32) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, SKUGGA, a);
}
// marmorådring (som i museet): slingrande linjer snett nedåt, klippta till ytan
function adra(P, x0, y0, w, h, seed, c1, c2) {
  P.clip(x0, y0, x0 + w, y0 + h);
  for (let k = 0; k < 2; k++) {
    let x = x0 + ((hash(seed, k, 32) * w) | 0), y = y0, i = 0;
    const dir = hash(seed, k, 33) < 0.5 ? -1 : 1;
    while (y < y0 + h && i < 400) {
      P.px(x, y, k === 0 && hash(x, y, 34) < 0.12 ? c2 : c1);
      if (k > 0 && y > y0 + (h >> 1)) break;
      const r = hash(seed * 7 + k, i++, 35);
      if (r < 0.5) { x += dir; y++; } else if (r < 0.78) y++; else x += dir;
      if (x < x0 - 1) x = x0 + w - 1; else if (x > x0 + w) x = x0;
    }
  }
  P.clip();
}
// en rad böcker på ett hyllplan: ryggar med ramp, titelband, ibland en lutande bok, en lucka eller ett bokstöd
function bokrad(P, x, y, w, s = 1) {
  let bx = x, i = 0;
  while (bx < x + w - 2) {
    const hv = hash(i, s, 11), bw = 2 + ((hash(i, s, 12) * 2.2) | 0), bh = 8 + ((hash(i, s, 13) * 4) | 0);
    if (bx + bw > x + w) break;
    if (hv > 0.94 && bx + 5 < x + w) { bx += 3; i++; continue; }   // en lucka (någon har lånat)
    const c = ramp(BOK[(i * 3 + s) % BOK.length]);
    if (hv > 0.9 && hv < 0.925 && bx + 7 < x + w) {   // en bok som lutar åt höger
      for (let j = 0; j < 9; j++) { const X = bx + Math.round(j * 0.5); P.px(X, y - 1 - j, c[3]); P.px(X + 1, y - 1 - j, c[2]); P.px(X + 2, y - 1 - j, c[1]); }
      P.px(bx + 4, y - 10, c[4]); P.px(bx + 5, y - 10, c[4]); bx += 7; i++; continue;
    }
    fyll(P, bx, y - bh, bx + bw - 1, y - 1, (X, Y) => (Y === y - bh ? c[4] : X === bx ? c[3] : X === bx + bw - 1 ? c[1] : (Y === y - bh + 2 || Y === y - 3) ? (hash(i, s, 14) > 0.5 ? GULD[3] : c[4]) : c[2]));
    P.px(bx + bw, y - bh + 1, MAHOG[0]);
    bx += bw + (hash(i, s, 15) > 0.82 ? 1 : 0); i++;
  }
}
// en bokhylla: ram i mahogny med fas, mörkt inre, hyllplan med framkant och skugga under
function hyllskap(P, x0, x1, y0, y1, hyllplan) {
  P.darken(x1 + 1, y0 + 2, 1, y1 - y0, 0.78); P.darken(x1 + 2, y0 + 3, 1, y1 - y0, 0.9);
  fyll(P, x0, y0, x1, y1, (X, Y) => (X === x0 || Y === y0) ? MAHOG[4] : X === x1 ? MAHOG[0] : (X === x0 + 1 || X === x1 - 1) ? MAHOG[2] : Y === y0 + 1 ? MAHOG[3] : MAHOG[0]);
  for (let Y = y0 + 2; Y <= y1; Y++) for (let X = x0 + 2; X < x1 - 1; X++) P.px(X, Y, Y === y0 + 2 ? KONTUR : Y === y0 + 3 ? MAHOG[0] : MAHOG[1]);
  for (const hy of hyllplan) { P.hl(x0 + 2, hy, x1 - x0 - 3, MAHOG[4]); P.hl(x0 + 2, hy + 1, x1 - x0 - 3, MAHOG[3]); P.hl(x0 + 2, hy + 2, x1 - x0 - 3, MAHOG[0]); P.hl(x0 + 2, hy + 3, x1 - x0 - 3, KONTUR); if (hy + 4 <= y1) P.hl(x0 + 2, hy + 4, x1 - x0 - 3, MAHOG[0]); }
}

// ================= bakgrunden (en per dag/natt) =================
const BGS = {};
export function paintBibBg(natt = false) {
  const k = natt ? 'n' : 'd';
  if (BGS[k]) return BGS[k];
  const P = new Pix(W, H);
  malaVagg(P);
  malaVaggSaker(P, natt);
  malaGolv(P, natt);
  malaSpis(P);
  if (natt) P.darken(0, 0, W, H, 0.74);
  P.box(0, 0, W, H, 0x0e0d12);
  BGS[k] = P.flush();
  return BGS[k];
}

// ---- väggen: taklist i mahogny, grön tapet med ett litet mönster, tavellist, bröstpanel med fyllningar, golvlist
function malaVagg(P) {
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 6) c = [MAHOG[0], MAHOG[4], MAHOG[3], MAHOG[2], MAHOG[1], KONTUR][y];
    else if (y === 6) c = GRON[1];
    else if (y < 9) c = GRON[3];
    else if (y === 9) c = GULD[2];
    else if (y === 10) c = GRON[1];
    else if (y < 54) {
      c = GRON[3];
      const mx = (x + (((y - 11) / 12) & 1) * 8) % 16, my = (y - 11) % 12;
      if ((mx === 8 && (my === 4 || my === 8)) || (my === 6 && (mx === 6 || mx === 10))) c = GRON[4];
      else if ((mx === 8 && (my === 5 || my === 7)) || (my === 6 && (mx === 7 || mx === 9))) c = mix(GRON[3], GRON[4], 0.5);
    }
    else if (y < 58) c = [MAHOG[4], MAHOG[3], MAHOG[2], KONTUR][y - 54];
    else if (y < 68) c = MAHOG[2];
    else c = [MAHOG[3], MAHOG[2], MAHOG[1], MAHOG[0]][y - 68];
    P.px(x, y, c);
  }
  for (let x = 1; x < W; x += 5) P.px(x, 3, MAHOG[1]);   // tandsnittet i taklisten
  for (let px0 = 2; px0 < W; px0 += 24) fyll(P, px0, 59, px0 + 21, 66, (X, Y) => (Y === 59 || X === px0) ? MAHOG[0] : (Y === 66 || X === px0 + 21) ? MAHOG[4] : (Y === 60 || X === px0 + 1) ? MAHOG[4] : (Y === 65 || X === px0 + 20) ? MAHOG[1] : MAHOG[3]);
}

function malaVaggSaker(P, natt) {
  // ---- dörren UT: stenvalv i huggna block, ekdörr med plankor och järnbeslag, fönster, UT-skylt, mässingshandtag
  const dcx = (DOOR.x0 + DOOR.x1) / 2, dr = (DOOR.x1 - DOOR.x0) / 2 + 4;
  P.darken(DOOR.x1 + 4, 12, 2, WALL_Y - 12, 0.78);
  fyll(P, DOOR.x0 - 4, 10, DOOR.x1 + 3, WALL_Y - 1, (X, Y) => {
    const dy = Y - 10 - dr;
    if (Y < 10 + dr && Math.hypot(X + 0.5 - dcx, dy) > dr) return null;
    const ang = Y < 10 + dr ? Math.atan2(-dy, X + 0.5 - dcx) : -1, blk = ang >= 0 ? Math.floor(ang / (Math.PI / 7)) : Math.floor((Y - 10 - dr) / 8);
    const fog = ang >= 0 ? Math.abs((ang / (Math.PI / 7)) % 1) < 0.08 : (Y - 10 - dr) % 8 === 0;
    if (fog) return STENR[0];
    return (blk & 1) ? STENR[3] : STENR[2];
  });
  fyll(P, DOOR.x0 - 1, 13, DOOR.x1, WALL_Y - 1, (X, Y) => {
    const r = (DOOR.x1 - DOOR.x0) / 2 + 1;
    if (Y < 13 + r && Math.hypot(X + 0.5 - dcx, Y - 13 - r) > r) return null;
    if (Y < 13 + r && Math.hypot(X + 0.5 - dcx, Y - 13 - r) > r - 1.2) return KONTUR;
    const m = (X - DOOR.x0 + 1) % 8;
    return X === DOOR.x0 - 1 ? KONTUR : m === 0 ? MAHOG[0] : m === 1 ? MAHOG[3] : m === 7 ? MAHOG[1] : MAHOG[2];
  });
  for (const by of [22, 58]) { P.hl(DOOR.x0, by, DOOR.x1 - DOOR.x0, JARN[3]); P.hl(DOOR.x0, by + 1, DOOR.x1 - DOOR.x0, JARN[1]); for (let x = DOOR.x0 + 2; x < DOOR.x1; x += 7) P.px(x, by, JARN[4]); }
  fyll(P, DOOR.x0 + 7, 26, DOOR.x0 + 24, 39, (X, Y) => (X === DOOR.x0 + 7 || Y === 26) ? MASS[1] : (X === DOOR.x0 + 24 || Y === 39) ? MASS[4] : natt ? 0x1a2440 : Y < 31 ? 0xa8d4f0 : Y < 35 ? 0xc8e4f6 : 0xb4aea4);
  P.vl(DOOR.x0 + 16, 27, 12, MASS[2]); if (!natt) { P.line(DOOR.x0 + 9, 28, DOOR.x0 + 13, 36, 0xffffff, 0.45); }
  P.rect(DOOR.x0 + 6, 43, 20, 9, 0x1d2b1f); P.box(DOOR.x0 + 5, 42, 22, 11, MASS[2]); P.hl(DOOR.x0 + 5, 42, 22, MASS[4]); text(P, SMALL, $t('UT'), DOOR.x0 + 12, 45, 0x6fe08a);
  P.rect(DOOR.x1 - 5, 46, 2, 3, MASS[3]); P.px(DOOR.x1 - 5, 46, MASS[4]); P.px(DOOR.x1 - 4, 48, MASS[1]);
  { const s = $t('TYST'), tw = textW(SMALL, s), x0 = 30 - (tw >> 1) - 3; vskugga(P, x0 - 1, 0, tw + 8, 11); kloss(P, x0, 1, tw + 6, 9, GULD, MASS[0]); text(P, SMALL, s, 30 - (tw >> 1), 4, GULD[4]); text(P, SMALL, s, 30 - (tw >> 1), 3, 0x2a1a0c); }

  // ---- grundarens porträtt i oval guldram över kortkatalogen
  P.darken(81 - 13, 41, 30, 1, 0.78);
  fyll(P, 65, 11, 97, 41, (X, Y) => {
    const d = Math.hypot((X + 0.5 - 81) / 15.5, (Y + 0.5 - 26) / 14.5);
    if (d > 1.06) return null;
    if (d > 1) return KONTUR;
    if (d > 0.84) { const l = (81 - X) + (26 - Y); return d > 0.93 ? (l > 4 ? GULD[4] : l > -4 ? GULD[3] : GULD[1]) : (l > 0 ? GULD[2] : GULD[1]); }
    return Y > 32 ? 0x2a2418 : (X - 81) + (Y - 26) * 0.5 < -4 ? 0x5a4830 : 0x463826;
  });
  spr(P, 76, 17, ['.hhhhh.', 'hhhhhhh', 'hsssssh', 'skssksh', '.sssss.', '..sms..', '.kkkkk.', 'kkwwwkk', 'kkwwwkk', 'kkkwkkk'], { h: 0xd8d8d0, s: 0xe8c0a0, k: 0x2a2a30, m: 0xb07060, w: 0xf4f1ea });
  P.px(77, 19, 0xffffff); P.px(77, 20, 0xf4c8a8);
  kloss(P, 75, 37, 13, 3, GULD, null);   // namnplåten
  // ---- kortkatalogen: skåp i mahogny med fas, lådor i tre rader med mässingsgrepp och lappar
  P.darken(KATALOG.x1 + 1, 46, 1, WALL_Y - 44, 0.78);
  kloss(P, KATALOG.x0, 44, KATALOG.x1 - KATALOG.x0 + 1, WALL_Y - 41, MAHOG, KONTUR);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const lx = KATALOG.x0 + 3 + c * 11, ly = 47 + r * 8;
    fyll(P, lx, ly, lx + 8, ly + 5, (X, Y) => (Y === ly || X === lx) ? MAHOG[4] : (Y === ly + 5 || X === lx + 8) ? MAHOG[0] : MAHOG[3]);
    P.rect(lx + 3, ly + 1, 3, 2, 0xf4ecd8); P.px(lx + 5, ly + 2, 0xc8c0aa); P.hl(lx + 3, ly + 4, 3, MASS[2]); P.px(lx + 3, ly + 4, MASS[4]);
  }

  // ---- den stora bokväggen: fem sektioner med namnplåtar i mässing, fem hyllplan fulla av böcker
  hyllskap(P, HYLLOR.x0 - 3, HYLLOR.x1 + 3, 6, WALL_Y + 3, [20, 32, 44, 56, 68]);
  const sw = (HYLLOR.x1 - HYLLOR.x0) / HYLLOR.n;
  for (let s = 0; s < HYLLOR.n; s++) {
    const sx = Math.round(HYLLOR.x0 + s * sw) + 2, ex = Math.round(HYLLOR.x0 + (s + 1) * sw) - 2;
    for (const hy of [20, 32, 44, 56, 68]) bokrad(P, sx + 1, hy, ex - sx - 1, s * 7 + hy);
  }
  for (let s = 0; s <= HYLLOR.n; s++) { const sx = Math.round(HYLLOR.x0 + s * sw); P.vl(sx - 2, 8, WALL_Y - 4, KONTUR); P.vl(sx - 1, 8, WALL_Y - 4, MAHOG[4]); P.vl(sx, 8, WALL_Y - 4, MAHOG[3]); P.vl(sx + 1, 8, WALL_Y - 4, MAHOG[1]); }
  for (let s = 0; s < HYLLOR.n; s++) {
    const sx = Math.round(HYLLOR.x0 + s * sw) + 2, ex = Math.round(HYLLOR.x0 + (s + 1) * sw) - 2;
    const nm = AMNEN[s].namn, tw = Math.min(textW(SMALL, nm), ex - sx - 4);
    kloss(P, sx + 1, 10, ex - sx - 2, 8, GULD, MASS[0]);
    P.clip(sx + 2, 10, ex - 2, 18); text(P, SMALL, nm, Math.round((sx + ex) / 2 - tw / 2), 12, 0x2a1a0c); P.clip();
  }
  // rälsen och stegen (två ekstänger, sju pinnar, hjulhuset på rälsen)
  P.hl(HYLLOR.x0 - 1, 18, HYLLOR.x1 - HYLLOR.x0 + 2, MASS[4]); P.hl(HYLLOR.x0 - 1, 19, HYLLOR.x1 - HYLLOR.x0 + 2, MASS[1]);
  const LTRA = [0x5e3a20, 0x86562e, 0xae7640, 0xd29a5c, 0xe8b878];
  for (let j = 0; j < 52; j++) { const lx = STEGE.x + Math.round(j * 0.14); P.px(lx - 1, 20 + j, KONTUR); P.px(lx, 20 + j, LTRA[3]); P.px(lx + 1, 20 + j, LTRA[1]); P.px(lx + 7, 20 + j, LTRA[3]); P.px(lx + 8, 20 + j, LTRA[1]); P.px(lx + 9, 20 + j, KONTUR); }
  for (let r = 0; r < 7; r++) { const ry = 25 + r * 7, lx = STEGE.x + Math.round((ry - 20) * 0.14); P.hl(lx + 2, ry, 5, LTRA[4]); P.hl(lx + 2, ry + 1, 5, LTRA[1]); P.hl(lx + 2, ry + 2, 5, KONTUR, 0.5); }
  fyll(P, STEGE.x - 1, 16, STEGE.x + 9, 19, (X, Y) => Y === 16 ? MASS[4] : Y === 19 ? MASS[0] : X === STEGE.x - 1 ? MASS[3] : MASS[2]); P.px(STEGE.x + 1, 18, JARN[1]); P.px(STEGE.x + 7, 18, JARN[1]);

  // ---- bakom disken: anslagstavlan i kork med lappar och stadskartan i ram
  vskugga(P, 305, 13, 42, 32);
  kloss(P, 306, 14, 40, 30, MAHOG, KONTUR);
  fyll(P, 308, 16, 343, 41, (X, Y) => (X === 308 || Y === 16) ? 0xa87c52 : hash(X, Y, 4) > 0.88 ? 0xc29466 : 0xd6ac7e);
  for (const [lx, ly, lw, lh, c, nal] of [[311, 19, 10, 9, 0xfaf8f2, 0xd8343c], [324, 18, 9, 8, 0xf8f0a0, 0x3a7bd5], [335, 20, 7, 10, 0xd8ecf8, 0x46a35a], [312, 30, 12, 9, 0xf8d0e0, 0xf0c030], [327, 29, 13, 10, 0xfaf8f2, 0xd8343c]]) {
    P.darken(lx + 1, ly + lh, lw, 1, 0.8); P.darken(lx + lw, ly + 1, 1, lh, 0.8);
    P.rect(lx, ly, lw, lh, c); P.hl(lx, ly + lh - 1, lw, mul(c, 0.88));
    for (let j = 3; j < lh - 1; j += 2) P.hl(lx + 2, ly + j, lw - 4 - (j % 4), mul(c, 0.6));
    P.px(lx + (lw >> 1), ly, nal); P.px(lx + (lw >> 1), ly + 1, mul(nal, 0.6));
  }
  vskugga(P, 349, 13, 32, 26);
  kloss(P, 350, 14, 30, 24, MAHOG, KONTUR);
  fyll(P, 352, 16, 377, 35, (X, Y) => (X === 352 || Y === 16) ? 0xc8bc9c : 0xe8dcc0);
  for (const [dx, dy, w, h, c] of [[4, 5, 6, 4, 0x9ad860], [12, 4, 8, 5, 0xe07a5a], [5, 12, 9, 5, 0x8ab4d8], [16, 11, 7, 6, 0xf0c030]]) { const r = ramp(c); P.rect(350 + dx, 14 + dy, w, h, r[2]); P.hl(350 + dx, 14 + dy, w, r[3]); P.hl(350 + dx, 14 + dy + h - 1, w, r[1]); }
  for (let x = 354; x < 377; x++) { const y = 33 - Math.round(Math.sin(x / 4) * 1); P.px(x, y, 0x5890e8); P.px(x, y + 1, 0x3a6ab8); }
  P.px(363, 24, 0xd4323a); P.px(364, 24, 0xd4323a); P.px(363, 25, 0xd4323a); P.px(364, 25, 0x9a1a24);   // "här är du"

  // ---- valvfönstret: stenomfattning i block med slutsten, glasmålning i bågen, glas med utsikt nertill, stenbänk
  const F = FONSTER, half = (Y) => (Y < F.cy ? Math.sqrt(Math.max(0, F.r * F.r - (F.cy - Y) * (F.cy - Y))) : F.r);
  P.darken(F.x1 + 5, F.y0, 2, F.y1 - F.y0 + 4, 0.78);
  fyll(P, F.x0 - 5, F.y0 - 5, F.x1 + 5, F.y1 + 4, (X, Y) => {
    const dx = X + 0.5 - F.cx, R = F.r + 5, hw = Y < F.cy ? Math.sqrt(Math.max(0, R * R - (F.cy - Y) ** 2)) : R;
    if (Math.abs(dx) > hw) return null;
    if (Math.abs(dx) > hw - 1) return KONTUR;
    const ang = Y < F.cy ? Math.atan2(F.cy - Y, dx) : -1;
    const blk = ang >= 0 ? Math.floor(ang / (Math.PI / 9)) : Math.floor((Y - F.cy) / 7);
    const fog = ang >= 0 ? Math.abs(((ang / (Math.PI / 9)) % 1)) < 0.07 : (Y - F.cy) % 7 === 0;
    if (fog) return STENR[0];
    const l = -dx * 0.3 + (F.cy - Y) * 0.2;
    return (blk & 1) ? (l > 4 ? STENR[4] : STENR[3]) : (l > 4 ? STENR[3] : STENR[2]);
  });
  fyll(P, F.x0, F.y0, F.x1, F.y1, (X, Y) => {
    const dx = X + 0.5 - F.cx, hw = half(Y);
    if (Math.abs(dx) > hw) return null;
    if (Math.abs(dx) > hw - 1) return 0x2a2a30;
    if (Y < F.cy) {   // glasmålningen: sju fält i bågen, en gul sol i mitten, blyinfattning
      const d = Math.hypot(dx, F.cy - Y), a = Math.atan2(F.cy - Y, dx);
      if (d < 11) { if (d > 9.5) return 0x2a2a30; const c = d < 4 ? 0xfff0a0 : (((Math.round(a * 4) + Math.round(d)) % 3) ? 0xf0c030 : 0xf8e070); return natt ? mul(c, 0.55) : c; }
      const fa = a / (Math.PI / 7), sek = Math.min(6, Math.floor(fa)), fr = fa % 1;
      if (Math.abs(fr - 0.5) > 0.46 || Math.abs(d - 22) < 0.7) return 0x2a2a30;
      const c = GLASM[sek], ljus = (fr > 0.82 && d < 22) || (d > 22 && d < 24.5) || (d > 11 && d < 13.5);
      const cc = ljus ? mix(c, 0xffffff, 0.35) : (fr < 0.2 ? mul(c, 0.82) : c);
      return natt ? mul(cc, 0.5) : cc;
    }
    const yy = Y - F.cy;
    if (natt) return yy < 8 ? 0x0e1626 : yy < 16 ? 0x16203a : 0x22324e;
    return yy < 6 ? 0x9ccaee : yy < 12 ? 0xb4d8f2 : yy < 18 ? 0xcce4f6 : 0xe0f0f8;
  });
  P.clip(F.x0 + 1, F.cy, F.x1 - 1, F.y1);
  if (!natt) for (let x = F.x0 + 2; x < F.x1 - 2; x += 18) {   // gaveltaken på andra sidan torget
    const hh = 9 + ((hash(x, 1, 3) * 4) | 0), c = ramp([0xe07a5a, 0xf0c030, 0xc87a5a, 0xb8a080][((x / 18) | 0) % 4]), yb = F.y1 - 9, yt = yb - hh;
    fyll(P, x, yt, x + 12, yb, (X) => X === x ? c[3] : X === x + 12 ? c[1] : c[2]);
    for (let j = 0; j < 5; j++) P.hl(x - 1 + j, yt - 5 + j, 15 - j * 2, j === 0 ? 0x8a4a3a : 0x6a3a30);
    for (let i = 0; i < 3; i++) { P.vl(x + 2 + i * 4, yt + 2, 2, 0x3a5a7a); P.px(x + 2 + i * 4, yt + 2, 0xd8f0ff); }
  } else { P.px(F.cx + 14, F.cy + 6, 0xfff6d0); P.px(F.cx - 10, F.cy + 10, 0xfff6d0); P.px(F.cx + 4, F.cy + 16, 0xffffff, 0.7); for (let x = F.x0 + 6; x < F.x1 - 6; x += 16) P.rect(x + 3, F.y1 - 8, 2, 2, 0xffd880); }
  for (let k = 0; k < 6; k++) {   // trädkronorna i rader
    const cx = F.x0 + 6 + k * 13, cy = F.y1 - 2, r = 6 + ((hash(k, 4, 9) * 3) | 0);
    fyll(P, cx - r, cy - r, cx + r, F.y1, (X, Y) => { const d = Math.hypot((X + 0.5 - cx) / r, (Y + 0.5 - cy) / (r * 0.8)); if (d > 1 && Y < cy) return null; const l = (cx - X) * 0.5 + (cy - Y); const t = natt ? [0x0c1a10, 0x10241a, 0x163020, 0x1c3a28] : [BLAD[1], BLAD[2], BLAD[3], BLAD[4]]; return d > 0.88 && Y < cy ? t[0] : l > r * 0.5 ? t[3] : l > 0 ? t[2] : t[1]; });
  }
  P.clip();
  P.vl(F.cx, F.cy, F.y1 - F.cy, 0x2a2a30); P.hl(F.x0, F.cy, F.x1 - F.x0, 0x2a2a30); P.hl(F.x0 + 1, F.cy + 12, F.x1 - F.x0 - 2, 0x3a3a44);   // spröjs
  if (!natt) for (const [x, y] of [[F.x0 + 6, F.cy + 10], [F.x0 + 9, F.cy + 10], [F.cx + 6, F.cy + 10], [F.cx + 9, F.cy + 10]]) for (let k = 0; k < 7; k++) P.px(x + k, y - k, 0xffffff, 0.5);
  kloss(P, F.cx - 4, F.y0 - 7, 8, 6, STENR, KONTUR);   // slutstenen
  // fönsterbänken i marmor med två krukor
  fyll(P, F.x0 - 7, F.y1 + 3, F.x1 + 7, F.y1 + 6, (X, Y) => Y === F.y1 + 3 ? MARM[4] : Y === F.y1 + 4 ? MARM[3] : Y === F.y1 + 5 ? MARM[2] : MARM[0]);
  P.hl(F.x0 - 8, F.y1 + 2, F.x1 - F.x0 + 16, MKANT); P.darken(F.x0 - 6, F.y1 + 7, F.x1 - F.x0 + 14, 1, 0.75);
  for (const [bx, c] of [[F.x0 + 6, 0xe04848], [F.x1 - 14, 0x8a5ad0]]) {
    fyll(P, bx, F.y1 - 3, bx + 7, F.y1 + 2, (X, Y) => { const w = Y === F.y1 + 2 ? 3 : 4; if (Math.abs(X - bx - 3.5) > w) return null; return Y === F.y1 - 3 ? 0xf0a870 : X <= bx + 1 ? 0xdc8048 : X >= bx + 6 ? 0x9a4020 : 0xc0602e; });
    spr(P, bx, F.y1 - 9, ['.g..g.', 'gcggcg', '.gggg.', '..gg..', '..g...', '..g...'], { g: BLAD[3], c });
  }

  // ---- golvuret: sockel, midja med glasdörr (pendeln i ritaBibLiv), huv med urtavla, krön och spira
  const K = KLOCKA;
  P.darken(K.x1 + 3, 6, 2, WALL_Y, 0.78);
  fyll(P, K.x0, 58, K.x1, WALL_Y + 6, (X, Y) => (Y === 58 || X === K.x0) ? MAHOG[4] : X === K.x1 ? MAHOG[0] : X === K.x0 + 1 ? MAHOG[3] : (Y === WALL_Y + 6) ? MAHOG[0] : MAHOG[2]);
  fyll(P, K.x0 + 4, 62, K.x1 - 4, WALL_Y + 2, (X, Y) => (Y === 62 || X === K.x0 + 4) ? MAHOG[1] : (Y === WALL_Y + 2 || X === K.x1 - 4) ? MAHOG[4] : MAHOG[3]);
  P.hl(K.x0 - 1, 57, K.x1 - K.x0 + 3, MAHOG[4]); P.box(K.x0 - 1, 57, K.x1 - K.x0 + 3, WALL_Y - 50, KONTUR);
  fyll(P, K.x0 + 3, 34, K.x1 - 3, 57, (X, Y) => (X === K.x0 + 3) ? MAHOG[3] : (X === K.x1 - 3) ? MAHOG[0] : (X > K.x0 + 5 && X < K.x1 - 5 && Y > 36 && Y < 56) ? 0x0c0a10 : MAHOG[2]);
  P.box(K.x0 + 6, 37, K.x1 - K.x0 - 11, 19, GULD[2]); P.vl(K.x0 + 6, 37, 19, GULD[3]); P.vl(K.x0 + 8, 38, 6, 0xffffff, 0.3); P.vl(K.x0 + 9, 39, 4, 0xffffff, 0.2);
  P.vl(K.x0 + 2, 34, 24, KONTUR); P.vl(K.x1 - 2, 34, 24, KONTUR);
  fyll(P, K.x0 - 2, 8, K.x1 + 2, 34, (X, Y) => (X === K.x0 - 2 || Y === 8) ? MAHOG[4] : X === K.x1 + 2 ? MAHOG[0] : Y === 34 ? MAHOG[1] : X === K.x0 - 1 ? MAHOG[3] : MAHOG[2]);
  P.box(K.x0 - 3, 7, K.x1 - K.x0 + 7, 28, KONTUR);
  for (let j = 0; j < 4; j++) P.hl(K.x0 - 2 + j * 2, 6 - j, K.x1 - K.x0 + 5 - j * 4, j === 3 ? GULD[3] : j === 0 ? MAHOG[1] : MAHOG[3]);
  P.rect(K.cx - 1, 1, 2, 2, GULD[3]); P.px(K.cx, 0, GULD[4]); P.px(K.cx - 1, 1, GULD[4]);
  fyll(P, K.cx - 10, K.cy - 10, K.cx + 10, K.cy + 10, (X, Y) => { const d = Math.hypot(X + 0.5 - K.cx, Y + 0.5 - K.cy); if (d > 10) return null; if (d > 9.2) return KONTUR; if (d > 7.8) { const l = (K.cx - X) + (K.cy - Y); return l > 3 ? GULD[4] : l > -3 ? GULD[3] : GULD[1]; } return d > 7 ? 0xd8d0bc : 0xfaf6ea; });
  for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0], [4, -4], [-4, -4], [4, 4], [-4, 4]]) P.px(K.cx + dx, K.cy + dy, 0x3a3a42);
  P.px(K.x0, 10, GULD[3]); P.px(K.x1, 10, GULD[3]);

  // ---- sagohyllan: två sektioner, bilderböcker nertill, en nalle och en lykta, Dewey sover högst upp (scenen)
  hyllskap(P, HYLLA2.x0 - 3, HYLLA2.x1 + 3, 8, WALL_Y + 3, [30, 44, 58, 70]);
  P.hl(HYLLA2.x0 - 3, 8, HYLLA2.x1 - HYLLA2.x0 + 7, MAHOG[4]);
  bokrad(P, HYLLA2.x0 + 2, 30, 40, 31); bokrad(P, 558, 30, 38, 32);
  for (const [bx, hy, n, s] of [[HYLLA2.x0 + 2, 44, 7, 3], [558, 44, 6, 4], [HYLLA2.x0 + 2, 58, 6, 5], [566, 58, 5, 6]]) for (let i = 0; i < n; i++) {
    const c = ramp(BOK[(i + s) % BOK.length]), x = bx + i * 6, bh = 7 + (i % 2);
    fyll(P, x, hy - bh, x + 4, hy - 1, (X, Y) => Y === hy - bh ? c[4] : X === x ? c[3] : X === x + 4 ? c[1] : c[2]);
    spr(P, x + 1, hy - bh + 2, ['ww.', '.y.'], { w: 0xffffff, y: GULD[3] });
  }
  P.vl(555, 10, WALL_Y - 8, KONTUR); P.vl(556, 10, WALL_Y - 8, MAHOG[4]); P.vl(557, 10, WALL_Y - 8, MAHOG[2]);
  spr(P, 559, 49, ['.n...n.', 'nnn.nnn', '.nnnnn.', 'nknnnkn', 'nnnmnnn', '.nnnnn.', 'nnlnlnn', 'nnnnnnn', 'n.n.n.n'], { n: 0xb07a40, k: 0x1a1414, m: 0x5a3a1e, l: 0xd8a060 });
  fyll(P, HYLLA2.x0 + 26, 61, HYLLA2.x0 + 30, 69, (X, Y) => (Y === 61 || Y === 69) ? GULD[2] : X === HYLLA2.x0 + 26 || X === HYLLA2.x0 + 30 ? GULD[1] : natt ? 0xffe8a0 : 0xd8e8f0); P.px(HYLLA2.x0 + 28, 60, GULD[3]);
  P.hl(HYLLA2.x0 - 2, 10, HYLLA2.x1 - HYLLA2.x0 + 5, MAHOG[4]); P.hl(HYLLA2.x0 - 2, 11, HYLLA2.x1 - HYLLA2.x0 + 5, MAHOG[2]); P.hl(HYLLA2.x0 - 2, 12, HYLLA2.x1 - HYLLA2.x0 + 5, MAHOG[0]);
}

// ---- golvet: fiskbensparkett med fogar och glans, härden, mattorna, solstrimman
function malaGolv(P, natt) {
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const col = x >> 3, lx = x & 7, v = (col & 1) ? y - lx + 1000 : y + lx, s = (v / 4) | 0, ls = v % 4, hv = hash(col, s, 9);
    let c = hv < 0.34 ? PARK[2] : hv < 0.8 ? PARK[3] : mix(PARK[3], PARK[4], 0.4);
    if (ls === 0) c = PARK[1];
    else if (ls === 1) c = mix(c, PARK[4], 0.35);
    else if (lx === 0 && (col & 1)) c = mix(c, PARK[1], 0.5);
    P.px(x, y, c);
  }
  for (const [i, f] of [[0, 0.6], [1, 0.72], [2, 0.83], [3, 0.92]]) P.darken(0, WALL_Y + i, W, 1, f);
  // fönstret speglar sig i den blanka parketten: valvets form, ljusare stavar
  if (!natt) for (let y = WALL_Y + 4; y < WALL_Y + 34; y++) { const u = (y - WALL_Y - 4) / 30, hw = 30 * (1 - u * 0.25); for (let x = Math.round(FONSTER.cx - hw); x <= FONSTER.cx + hw; x++) { const lx = x & 7, v = ((x >> 3) & 1) ? y - lx + 1000 : y + lx; if (v % 4 === 0) continue; P.px(x, y, 0xfff6e0, Math.abs(x - FONSTER.cx) < 2 ? 0 : (u < 0.5 ? 0.2 : 0.12)); } }
  // härden framför spisen: marmorplattor med fasad kant
  for (let k = 0; k < 3; k++) {
    const x0 = ELD.x0 - 4 + k * 13, x1 = Math.min(ELD.x1 + 1, x0 + 12), y0 = WALL_Y + 4, y1 = WALL_Y + 14;
    fyll(P, x0, y0, x1, y1, (X, Y) => (Y === y0 || X === x0) ? MARM[4] : (Y === y1 || X === x1) ? MARM[1] : MARM[3]);
    adra(P, x0 + 1, y0 + 1, x1 - x0 - 1, y1 - y0 - 1, k + 5, MARM[2], MARM[1]);
  }
  P.hl(ELD.x0 - 5, WALL_Y + 15, ELD.x1 - ELD.x0 + 7, MKANT); P.darken(ELD.x0 - 4, WALL_Y + 16, ELD.x1 - ELD.x0 + 6, 1, 0.75);
  // den persiska mattan vid läsborden: rött fält, krämig bård med mönster, medaljong, små motiv, fransar och tjocklek
  { const x0 = 334, x1 = 486, y0 = 122, y1 = 208, cx = 410, cy = 165;
    P.darken(x0 + 2, y1, x1 - x0, 2, 0.7); P.darken(x1, y0 + 2, 2, y1 - y0 - 2, 0.75);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y);
      let c = e < 1 ? MATTA.kantM : e < 2 ? MATTA.kant : e < 7 ? ((((x + y) >> 1) & 1) ? MATTA.motiv : MATTA.kant) : e < 8 ? MATTA.kantM : MATTA.falt;
      if (e >= 8) { const d = Math.abs(x - cx) / 36 + Math.abs(y - cy) / 20; if (d < 1 && d > 0.88) c = MATTA.kant; else if (d <= 0.88 && d > 0.5) c = ((x + y) & 3) === 0 ? MATTA.ljus : MATTA.motiv; else if (d <= 0.5 && d > 0.42) c = MATTA.kant; else if (d <= 0.42) c = (x + y) & 1 ? MATTA.falt : MATTA.motiv; else if (((x - x0) % 24 === 12 || (x - x0) % 24 === 13) && ((y - y0) % 16 === 8 || (y - y0) % 16 === 9)) c = MATTA.ljus; else if (e === 8) c = MATTA.faltM; }
      P.px(x, y, c);
    }
    for (let x = x0; x < x1; x += 2) { P.px(x, y0 - 1, 0xf4ead4); P.px(x, y0 - 2, 0xd8c8a8); P.px(x, y1, 0xf4ead4); P.px(x, y1 + 1, 0xd8c8a8); }
  }
  // barnhörnans runda matta: ringar i blått och gult med ljus överkant och tjocklek
  { const rr = [ramp(0x3a7bd5), ramp(0xf0c030)];
    for (let y = -23; y <= 23; y++) for (let x = -45; x <= 45; x++) {
      const d = Math.hypot(x / 44, y / 22);
      if (d > 1.05) continue;
      if (d > 1) { if (y > 0) P.px(BARN.cx + x, BARN.cy + y, rr[0][0]); continue; }
      const ring = Math.floor(d * 5), r = rr[ring % 2], ed = d * 5 - ring;
      P.px(BARN.cx + x, BARN.cy + y, ed < 0.16 && y < 0 ? r[3] : ed > 0.84 && y > 0 ? r[1] : r[2]);
    }
    P.darken(BARN.cx - 30, BARN.cy + 24, 64, 1, 0.75); }
  // dörrmattan
  for (let y = 78; y < 90; y++) for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) { const e = y === 78 || y === 89 || x === DOOR.x0 - 4 || x === DOOR.x1 + 3; P.px(x, y, e ? (y === 78 ? 0x7a4a2a : 0x2a1810) : ((x + (y >> 1)) & 1) ? 0x6a4424 : 0x4e301a); }
  P.darken(DOOR.x0 - 2, 90, DOOR.x1 - DOOR.x0 + 6, 1, 0.72);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, -2], [1, -3], [3, -2], [-2, 0], [3, 0]]) P.px(29 + dx, 84 + dy, MASS[3]);
  // solstrimman från valvfönstret, i två steg
  if (!natt) for (let y = WALL_Y + 6; y < WALL_Y + 52; y++) for (let x = SOL.x0 - 10; x < SOL.x1 + 10; x++) { const k = (x - SOL.x0) - (y - WALL_Y) * 0.5, L = SOL.x1 - SOL.x0; if (k > 0 && k < L) P.px(x, y, 0xfff4c8, k > 8 && k < L - 8 && y < WALL_Y + 44 ? 0.16 : 0.08); }
}

// ---- öppna spisen i marmor: omfattning med ådring och fas, spiselhylla i mahogny, ljusstakar, vas, eldstad i tegel
function malaSpis(P) {
  const x0 = ELD.x0, x1 = ELD.x1 + 1, cx = (ELD.x0 + ELD.x1) / 2, r = (ELD.x1 - ELD.x0) / 2 - 6;
  P.darken(x0 - 2, 24, 2, WALL_Y - 22, 0.78);
  fyll(P, x0, 24, x1, WALL_Y + 4, (X, Y) => (X === x0) ? MARM[4] : X === x0 + 1 ? MARM[3] : Y >= WALL_Y + 2 ? MARM[1] : MARM[3]);
  adra(P, x0 + 2, 25, x1 - x0 - 3, WALL_Y - 22, 11, MARM[2], MARM[1]);
  P.vl(x0 - 1, 22, WALL_Y - 18, MKANT);
  for (const px of [x0 + 2, x1 - 4]) fyll(P, px, 30, px + 2, WALL_Y, (X) => X === px ? MARM[4] : X === px + 2 ? MARM[1] : MARM[2]);   // pilastrarna
  fyll(P, x0 + 6, 38, x1 - 6, WALL_Y + 2, (X, Y) => {   // eldstaden: valvöppning med tegel inuti
    if (Y < 40 + r && Math.hypot(X + 0.5 - cx, Y - 40 - r) > r + 1.5) return null;
    if (Y < 40 + r && Math.hypot(X + 0.5 - cx, Y - 40 - r) > r) return MKANT;
    if (X === x0 + 6 || X === x1 - 6) return MKANT;
    const by = (Y - 40) % 4, bx = (X + (((Y - 40) >> 2) & 1) * 3) % 6;
    return Y > WALL_Y - 4 ? 0x140a08 : (by === 0 || bx === 0) ? 0x1e0e0a : 0x3a1a12;
  });
  P.rect(x0 + 8, WALL_Y - 6, x1 - x0 - 16, 2, 0x4a2a14); P.hl(x0 + 8, WALL_Y - 6, x1 - x0 - 16, 0x6a4024); P.rect(x0 + 10, WALL_Y - 4, x1 - x0 - 20, 2, 0x5a3a1e); P.hl(x0 + 10, WALL_Y - 4, x1 - x0 - 20, 0x7a5030);   // vedträna
  fyll(P, x0 - 2, 20, x1 + 2, 23, (X, Y) => Y === 20 ? MAHOG[4] : Y === 21 ? MAHOG[3] : Y === 22 ? MAHOG[2] : MAHOG[0]);   // spiselhyllan
  P.hl(x0 - 3, 19, x1 - x0 + 6, KONTUR); P.darken(x0 - 1, 24, x1 - x0 + 2, 1, 0.72);
  for (const [vx, h] of [[x0 + 4, 6], [x0 + 9, 8], [x1 - 9, 7]]) { P.rect(vx, 20 - h, 2, h, 0xf4f1ea); P.vl(vx + 1, 20 - h, h, 0xd8d0c0); P.rect(vx - 1, 19, 4, 1, GULD[2]); P.px(vx - 1, 19, GULD[4]); }   // ljusen (lågorna i ritaBibLiv)
  { const vx = x1 - 17; fyll(P, vx - 3, 10, vx + 4, 19, (X, Y) => { const w = Y < 12 ? 2 : 3.5 + Math.sin((Y - 10) / 3) * 0.6; if (Math.abs(X + 0.5 - vx - 0.5) > w) return null; return Y < 12 ? 0x2a4a8a : X <= vx - 2 ? 0x7aa6e4 : X >= vx + 2 ? 0x26478a : 0x3a7bd5; }); P.px(vx - 1, 8, 0xe0383c); P.px(vx + 1, 7, 0xf06aa0); P.px(vx, 9, BLAD[3]); P.px(vx + 2, 8, BLAD[2]); }
}

// ================= det som rör sig (varje bildruta) =================
// klockMin = spelets klocka i minuter sedan midnatt (visarna på golvuret)
const LJUS = {};
function ljusflack(key, rx, ry, c, a) { if (!LJUS[key]) { const P = new Pix(rx * 2 + 2, ry * 2 + 2); P.ell(rx + 1, ry + 1, rx, ry, c, a, 4); LJUS[key] = P.flush(); } return LJUS[key]; }
export function ritaBibLiv(ctx, t, natt, klockMin = 0) {
  const R = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  // det varma skenet från taklamporna ovanför bilden (själva lamporna hänger utanför rutan)
  if (natt) { const g = ljusflack('krona', 70, 60, 0xffd678, 0.32); for (const kx of KRONOR) ctx.drawImage(g, kx - 71, -67); }
  // elden i spisen: flammor, glöd, gnistor och skenet över härden
  const ux = (ELD.x0 + ELD.x1) >> 1, uy = WALL_Y - 7;
  for (let k = 0; k < 7; k++) { const ph = t * 7 + k * 1.3, h = 5 + Math.round(Math.sin(ph) * 2.5 + Math.sin(ph * 2.3) * 1.5), x = ux - 7 + k * 2; for (let j = 0; j < h; j++) R(j < h - 3 ? '#ffe060' : j < h - 1 ? '#ff8a20' : '#d83a1a', x, uy - j, 2, 1); }
  R('#ff6a20', ux - 8, uy + 1, 16, 1); if (Math.floor(t * 9) % 4 === 0) R('#fff0a0', ux - 3 + (Math.floor(t * 5) % 5), uy - 12 - (Math.floor(t * 3) % 4), 1, 1);
  ctx.globalAlpha = (natt ? 1 : 0.8) + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04;
  ctx.drawImage(ljusflack('eld', 38, 34, 0xff9a40, natt ? 0.5 : 0.36), ux - 39, uy - 39); ctx.globalAlpha = 1;
  // ljusen på spiselhyllan
  for (const [vx, h] of [[ELD.x0 + 4, 6], [ELD.x0 + 9, 8], [ELD.x1 - 8, 7]]) { const f = Math.sin(t * 8 + vx) > 0.3 ? 1 : 0; R('#ffe060', vx, 20 - h - 2 - f, 2, 2 + f); R('#fff6d0', vx, 20 - h - 1, 1, 1); }
  // golvuret: pendeln svänger, visarna går efter spelets klocka
  const K = KLOCKA, a = Math.sin(t * Math.PI) * 0.3;
  for (let j = 0; j < 16; j++) R(j === 15 ? '#e8c050' : '#c89a2c', K.cx + Math.sin(a) * j, 38 + Math.cos(a) * j, 1, 1);
  R('#c89a2c', K.cx + Math.sin(a) * 16 - 1, 38 + Math.cos(a) * 16 - 1, 3, 3); R('#fce890', K.cx + Math.sin(a) * 16 - 1, 38 + Math.cos(a) * 16 - 1, 1, 1);
  const hh = ((klockMin / 60) % 12) / 12 * Math.PI * 2, mm = (klockMin % 60) / 60 * Math.PI * 2;
  for (let j = 0; j < 4; j++) R('#1c1a20', K.cx + Math.sin(hh) * j, K.cy - Math.cos(hh) * j, 1, 1);
  for (let j = 0; j < 6; j++) R('#1c1a20', K.cx + Math.sin(mm) * j, K.cy - Math.cos(mm) * j, 1, 1);
  R('#d8343c', K.cx, K.cy, 1, 1);
  // dammet som dansar i solstrimman (bara på dagen)
  if (!natt) for (let k = 0; k < 14; k++) { const u = (t * 0.05 + hash(k, 2, 9)) % 1, x = SOL.x0 + 6 + hash(k, 1, 9) * (SOL.x1 - SOL.x0 - 12) - u * 20, y = WALL_Y + 8 + u * 40 + Math.sin(t * 1.3 + k) * 2; if (x - SOL.x0 - (y - WALL_Y) * 0.5 > 0) R(`rgba(255,246,210,${(0.35 + Math.sin(t * 2 + k) * 0.2).toFixed(2)})`, x, y, 1, 1); }
}

// ================= golvsaker (cachade bilder, origo = foten) =================
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);

// 🗄️ Gretas disk i mahogny: fyllningar, bänkskiva med grön läderinläggning, stämpeln, böcker, banklampan, lånekorten
// och en kopp te (Greta ritas av scenen innan, så att hon står bakom disken)
export function ritaDisk(ctx) {
  const d = DISK;
  put(ctx, bild('disk', d.w + 10, d.h + 22, 4, 16, (P) => {
    markskugga(P, d.w / 2 + 3, d.h, d.w / 2 + 2, 3);
    fyll(P, 0, 10, d.w - 1, d.h - 4, (X, Y) => X === 0 ? MAHOG[3] : X === d.w - 1 ? MAHOG[0] : Y === 10 ? MAHOG[0] : MAHOG[2]);
    for (let px = 3; px < d.w - 10; px += 17) fyll(P, px, 13, px + 14, d.h - 7, (X, Y) => (Y === 13 || X === px) ? MAHOG[0] : (Y === d.h - 7 || X === px + 14) ? MAHOG[4] : (Y === 14 || X === px + 1) ? MAHOG[4] : (Y === d.h - 8 || X === px + 13) ? MAHOG[1] : MAHOG[3]);
    fyll(P, 0, d.h - 3, d.w - 1, d.h - 1, (X, Y) => Y === d.h - 3 ? MAHOG[3] : Y === d.h - 1 ? KONTUR : MAHOG[1]);
    P.hl(-3, 5, d.w + 6, KONTUR); P.hl(-2, 6, d.w + 4, MAHOG[4]); P.hl(-2, 7, d.w + 4, MAHOG[3]); P.hl(-2, 8, d.w + 4, MAHOG[2]); P.hl(-2, 9, d.w + 4, KONTUR);
    for (const y of [6, 7, 8]) { P.px(-3, y, KONTUR); P.px(d.w + 2, y, KONTUR); }
    P.vl(-1, 10, d.h - 10, KONTUR); P.vl(d.w, 10, d.h - 10, KONTUR);
    P.hl(8, 6, d.w - 16, GLASG[1]); P.hl(8, 7, d.w - 16, GLASG[0]);   // läderinläggningen
    // stämpeln, bokstapeln, en kopp te, lånekorten, banklampan
    spr(P, 5, -1, ['.kk.', '.kk.', 'kkkk', 'ssss', '....', 'ppppppp'], { k: 0x3a2a2a, s: 0x8a8a94, p: 0xf4ecd8 });
    kloss(P, 16, 3, 10, 3, ramp(0xd84a6a), KONTUR); kloss(P, 17, 0, 9, 2, ramp(0x3a7bd5), KONTUR); kloss(P, 18, -3, 7, 2, ramp(0xf0c030), KONTUR);
    spr(P, 34, 1, ['wwww.', 'wttww', 'wwwww', '.www.'], { w: 0xf4f0e6, t: 0xa0602a }); P.px(38, 2, 0xf4f0e6);
    P.rect(d.w - 34, 3, 9, 4, 0xf4ecd8); P.rect(d.w - 33, 2, 9, 4, 0xf8e080); P.hl(d.w - 33, 2, 9, 0xfff0b0); P.hl(d.w - 31, 3, 4, 0x2a2a30);
    P.rect(d.w - 18, 3, 5, 3, GULD[2]); P.hl(d.w - 18, 3, 5, GULD[4]); P.vl(d.w - 16, -6, 9, GULD[3]);
    for (let j = 0; j < 4; j++) P.hl(d.w - 16 - 5 - j, -9 + j, 11 + j * 2, j === 3 ? GLASG[1] : j === 0 ? GLASG[4] : GLASG[2 + (j & 1)]);
    P.hl(d.w - 21, -10, 11, GLASG[0]); P.hl(d.w - 20, -5, 9, 0xfff6c0);
  }), d.x, d.y);
}
// 🪑 läsbordet: ekbord med banklampa (grönt glas, mässing), en bokstapel, två stolar med röda dynor.
// o.lampa = tänd (natt), o.bok = en bok ligger uppslagen på bordet, o.progress 0–1 ritar läsmätaren ovanför
export function ritaBord(ctx, B, o = {}) {
  put(ctx, bild('bordskugga', 48, 6, 22, 3, (P) => markskugga(P, 3, 0, 21, 2.5)), B.x, B.y);
  for (const s of [-1, 1]) put(ctx, bild('stol|' + s, 14, 22, 7, 20, (P) => {
    fyll(P, -4, -18, 3, -10, (X, Y) => (Y === -18 ? MAHOG[4] : X === -4 ? MAHOG[3] : X === 3 ? MAHOG[0] : (Y + 18) % 3 === 0 ? MAHOG[1] : MAHOG[2]));
    P.box(-5, -19, 10, 10, KONTUR);
    fyll(P, -5, -10, 4, -8, (X, Y) => Y === -10 ? LADER[4] : Y === -9 ? LADER[3] : LADER[1]); P.px(-5, -10, KONTUR); P.px(4, -10, KONTUR);
    P.hl(-4, -7, 8, MAHOG[1]);
    P.vl(-4, -6, 6, MAHOG[3]); P.vl(-3, -6, 6, MAHOG[1]); P.vl(3, -6, 6, MAHOG[1]); P.vl(2, -6, 6, MAHOG[2]);
  }), B.x + s * 16, B.y + 2);
  put(ctx, bild('bord', 44, 36, 22, 34, (P) => {
    P.rect(-2, -14, 4, 14, MAHOG[2]); P.vl(-2, -14, 14, MAHOG[3]); P.vl(1, -14, 14, MAHOG[0]); P.hl(-8, -2, 16, MAHOG[3]); P.hl(-8, -1, 16, MAHOG[0]);   // foten
    fyll(P, -18, -18, 17, -14, (X, Y) => (Y === -18 ? MAHOG[4] : Y === -17 ? MAHOG[3] : Y === -14 ? MAHOG[0] : MAHOG[2]));
    P.hl(-17, -19, 34, KONTUR); P.vl(-19, -18, 4, KONTUR); P.vl(18, -18, 4, KONTUR); P.hl(-12, -13, 24, MAHOG[0], 0.6);
    // banklampan: mässingsfot och stång, grön glasskärm med ljus undersida
    P.rect(8, -21, 5, 3, MASS[2]); P.hl(8, -21, 5, MASS[4]); P.vl(10, -28, 7, MASS[3]); P.vl(11, -28, 7, MASS[1]);
    for (let j = 0; j < 4; j++) { const x0 = 10 - 6 - j, w = 12 + j * 2; for (let i = 0; i < w; i++) P.px(x0 + i, -31 + j, j === 3 ? GLASG[1] : i < 3 ? GLASG[4] : i > w - 4 ? GLASG[1] : GLASG[2 + (j === 0 ? 1 : 0)]); }
    P.hl(3, -32, 14, KONTUR); P.hl(5, -33, 10, GLASG[0]); P.hl(4, -27, 12, 0xfff6c0);
    // bokstapeln och en penna
    kloss(P, -15, -21, 9, 3, ramp(0xd84a6a), KONTUR); kloss(P, -14, -24, 8, 2, ramp(0x3a7bd5), KONTUR); kloss(P, -15, -26, 7, 1, ramp(0x46a35a), KONTUR);
    P.hl(-4, -19, 6, 0xf0c030); P.px(2, -19, 0x2a2a30); P.px(-4, -19, 0xf8e080);
  }), B.x, B.y);
  if (o.bok) { ctx.fillStyle = '#3a2418'; ctx.fillRect(B.x - 8, B.y - 22, 16, 7); ctx.fillStyle = '#f8f4e8'; ctx.fillRect(B.x - 7, B.y - 21, 6, 5); ctx.fillRect(B.x + 1, B.y - 21, 6, 5); ctx.fillStyle = '#d8d0bc'; ctx.fillRect(B.x - 1, B.y - 21, 2, 5); ctx.fillStyle = '#9a9a8a'; ctx.fillRect(B.x - 6, B.y - 20, 4, 1); ctx.fillRect(B.x + 2, B.y - 20, 4, 1); ctx.fillRect(B.x - 6, B.y - 18, 3, 1); ctx.fillRect(B.x + 2, B.y - 18, 4, 1); }
  if (o.lampa) ctx.drawImage(ljusflack('banklampa', 26, 22, 0xffeca0, 0.45), B.x + 10 - 27, B.y - 26 - 23);
  if (o.progress != null) { const w = 34, x = B.x - 17, y = B.y - 44; ctx.fillStyle = 'rgba(20,12,30,.8)'; ctx.fillRect(x - 1, y - 1, w + 2, 6); ctx.fillStyle = '#5a3a28'; ctx.fillRect(x, y, w, 4); ctx.fillStyle = '#f0c030'; ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, o.progress))), 4); ctx.fillStyle = '#fff6d0'; ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, o.progress))), 1); }
}
// 📖 en uppslagen bok i händerna på den som sitter och läser (bladen vänds)
export function ritaBokIHand(ctx, x, y, t, dir = 'right') {
  const X = Math.round(x) + (dir === 'left' ? -9 : 1), Y = Math.round(y) - 15, flip = Math.floor(t * 1.5) % 4 === 0;
  ctx.fillStyle = '#3a2418'; ctx.fillRect(X - 1, Y - 1, 11, 7); ctx.fillStyle = '#f8f4e8'; ctx.fillRect(X, Y, 4, 5); ctx.fillRect(X + 5, Y, 4, 5);
  ctx.fillStyle = '#d8d0bc'; ctx.fillRect(X + 4, Y, 1, 5); ctx.fillRect(X, Y + 4, 4, 1);
  ctx.fillStyle = '#9a9a8a'; ctx.fillRect(X + 1, Y + 1, 2, 1); ctx.fillRect(X + 6, Y + 1, 2, 1); ctx.fillRect(X + 1, Y + 3, 2, 1); ctx.fillRect(X + 6, Y + 3, 2, 1);
  if (flip) { ctx.fillStyle = '#ffffff'; ctx.fillRect(X + 4, Y - 2, 1, 6); ctx.fillRect(X + 5, Y - 3, 2, 1); }
}
// 🛋️ läsfåtöljen i rött läder (chesterfield med knappar), sedd framifrån, och ett litet sidobord med kopp och bok
export function ritaFatolj(ctx, F, natt) {
  put(ctx, bild('fatolj', 46, 38, 21, 33, (P) => {
    markskugga(P, 3, 1, 19, 3);
    fyll(P, -13, -30, 12, -12, (X, Y) => (Y === -30 ? LADER[4] : Y === -29 ? LADER[3] : X === -13 ? LADER[3] : X === 12 ? LADER[1] : Y > -16 ? LADER[1] : LADER[2]));   // ryggen
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const bx = -10 + c * 5 + (r & 1 ? 2 : 0), by = -27 + r * 4; if (bx < 11) { P.px(bx, by, LADER[0]); P.px(bx - 1, by - 1, LADER[3]); } }
    for (let i = -11; i <= 10; i += 3) P.px(i, -30, MASS[3]);
    for (const [ax, s] of [[-16, -1], [10, 1]]) fyll(P, ax, -16, ax + 5, -2, (X, Y) => (Y === -16 ? LADER[4] : Y === -15 ? LADER[3] : (s < 0 ? X === ax : X === ax + 5) ? (s < 0 ? LADER[3] : LADER[1]) : Y > -5 ? LADER[1] : LADER[2]));   // armstöden
    fyll(P, -11, -12, 10, -4, (X, Y) => (Y === -12 ? LADER[4] : Y === -11 ? LADER[3] : Y > -7 ? LADER[1] : LADER[2]));   // sittdynan
    P.rect(-11, -4, 22, 3, LADER[0]); P.hl(-11, -4, 22, LADER[1]);
    P.box(-17, -31, 34, 31, KONTUR); P.erase(-17, -31, 1, 1); P.erase(16, -31, 1, 1);
    P.rect(-14, -1, 3, 2, MAHOG[1]); P.rect(10, -1, 3, 2, MAHOG[1]); P.px(-14, -1, MAHOG[3]); P.px(10, -1, MAHOG[3]);
    kloss(P, -9, -24, 6, 5, ramp(0xf0c030), 0x6a4a10);   // en kudde
  }), F.x, F.y);
  put(ctx, bild('sidobord', 18, 26, 9, 24, (P) => {
    markskugga(P, 1, 0, 7, 1.5);
    P.rect(-1, -14, 2, 14, MAHOG[2]); P.vl(-1, -14, 14, MAHOG[3]); P.hl(-5, -1, 10, MAHOG[1]); P.hl(-5, 0, 10, KONTUR);
    fyll(P, -7, -17, 6, -14, (X, Y) => (Y === -17 ? MAHOG[4] : Y === -14 ? MAHOG[0] : MAHOG[2])); P.hl(-7, -18, 14, KONTUR);
    spr(P, -5, -21, ['www.', 'wttw', 'www.'], { w: 0xf4f0e6, t: 0x6a3a20 }); P.px(-2, -20, 0xf4f0e6);
    kloss(P, 0, -20, 6, 2, ramp(0x3a7bd5), KONTUR);
  }), F.x + 24, F.y + 2);
  if (natt) ctx.drawImage(ljusflack('fatolj', 20, 18, 0xffc878, 0.16), F.x - 20, F.y - 34);
}
// 🌍 jordgloben på sitt stativ (snurrar sakta – fortare när man snurrat på den)
export function ritaGlob(ctx, G, t, fart = 1) {
  put(ctx, bild('globstativ', 26, 38, 13, 35, (P) => {
    markskugga(P, 2, 0, 8, 2);
    P.rect(-1, -16, 2, 14, MAHOG[2]); P.vl(-1, -16, 14, MAHOG[3]);
    fyll(P, -6, -3, 5, -1, (X, Y) => Y === -3 ? MAHOG[4] : Y === -1 ? KONTUR : X === -6 ? MAHOG[3] : MAHOG[2]);
    for (let j = 0; j < 22; j++) { const a = (j / 21) * Math.PI, X = Math.round(-Math.sin(a) * 11), Y = Math.round(-19 - Math.cos(a) * 11); P.px(X, Y, j < 11 ? GULD[3] : GULD[1]); P.px(X - 1, Y, GULD[0]); }
    P.rect(-1, -32, 2, 3, GULD[3]); P.px(-1, -32, GULD[4]); P.rect(-1, -9, 2, 2, GULD[2]);
  }), G.x, G.y);
  const cx = G.x, cy = G.y - 19, rot = t * 0.4 * fart;
  for (let j = -8; j <= 8; j++) { const r = Math.sqrt(Math.max(0, 64 - j * j)); for (let i = -r; i <= r; i++) { const X = Math.round(cx + i), Y = cy + j, lon = Math.asin(Math.max(-1, Math.min(1, i / (r || 1)))) + rot, land = Math.sin(lon * 2.1 + j * 0.5) + Math.cos(lon * 1.3 - j * 0.3) > 0.6; ctx.fillStyle = land ? (j > 5 || j < -6 ? '#f4f1ea' : '#4a9a4a') : '#2a6ab8'; if (i > r - 2.5) ctx.fillStyle = land ? '#2e6a2e' : '#1a4a8a'; if (i < -r + 1.5) ctx.fillStyle = land ? '#8ad88a' : '#6aa8e8'; ctx.fillRect(X, Y, 1, 1); } }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 4, cy - 6, 1, 1); ctx.fillRect(cx - 5, cy - 5, 1, 1); ctx.fillRect(cx - 4, cy - 5, 1, 1);
}
// 📰 tidningsstället: en ställning i trä med dagens tidningar
export function ritaTidningar(ctx, T) {
  put(ctx, bild('tidningar', 24, 32, 12, 29, (P) => {
    markskugga(P, 2, 0, 10, 2);
    P.vl(-9, -27, 27, KONTUR); P.vl(-8, -26, 26, MAHOG[3]); P.vl(7, -26, 26, MAHOG[1]); P.vl(8, -27, 27, KONTUR); P.hl(-8, -1, 16, MAHOG[0]);
    P.hl(-9, -27, 18, KONTUR); P.hl(-8, -26, 16, MAHOG[4]);
    for (let r = 0; r < 3; r++) {
      const ry = -22 + r * 8;
      P.hl(-8, ry, 16, MAHOG[4]); P.hl(-8, ry + 1, 16, MAHOG[1]);
      fyll(P, -7, ry - 6, 6, ry - 1, (X, Y) => (Y === ry - 6 ? 0xffffff : X === -7 ? 0xe8e4dc : X === 6 ? 0xc8c4bc : 0xf4f1ea));
      P.hl(-5, ry - 5, 10, 0x2a2a30); P.hl(-5, ry - 3, 4, 0x8a8a94); P.hl(-5, ry - 2, 4, 0x8a8a94);
      P.rect(1, ry - 3, 4, 2, [0xd84a6a, 0x3a7bd5, 0x46a35a][r]);
    }
  }), T.x, T.y);
}
// 🛒 bokvagnen med återlämnade böcker
export function ritaVagn(ctx, V) {
  put(ctx, bild('vagn', 30, 30, 15, 27, (P) => {
    markskugga(P, 2, 0, 13, 2);
    for (const sy of [-14, -6]) { P.hl(-12, sy, 24, ZINK[4]); P.hl(-12, sy + 1, 24, ZINK[2]); P.hl(-12, sy + 2, 24, ZINK[0]); }
    P.vl(-12, -23, 22, ZINK[3]); P.vl(-13, -23, 22, ZINK[0]); P.vl(11, -23, 22, ZINK[1]); P.vl(12, -23, 22, ZINK[0]); P.hl(-13, -24, 26, ZINK[0]); P.hl(-12, -23, 24, ZINK[4]);
    for (const wx of [-11, 8]) { P.rect(wx, -1, 3, 2, 0x1c1a20); P.px(wx + 1, -1, 0x646e7a); }
    for (let i = 0; i < 6; i++) { const c = ramp(BOK[(i + 2) % BOK.length]), h = 6 + (i % 3), x = -10 + i * 3; fyll(P, x, -14 - h, x + 2, -15, (X, Y) => (Y === -14 - h ? c[4] : X === x ? c[3] : X === x + 2 ? c[1] : c[2])); }
    kloss(P, -9, -12, 12, 4, ramp(0xd84a6a), KONTUR); kloss(P, -7, -9, 8, 2, ramp(0x3a7bd5), null);
  }), V.x, V.y);
}
// 🧸 barnhörnans saker: två små stolar, ett lågt bord med kritor, bilderböcker på golvet, en bönsäck och en nalle
export function ritaBarnmobler(ctx, Bh) {
  const { cx, cy } = Bh;
  put(ctx, bild('litetbord', 26, 16, 13, 13, (P) => {
    markskugga(P, 1, 0, 11, 1.5);
    const Y = ramp(0xf0c030);
    fyll(P, -10, -10, 9, -7, (X, Yy) => (Yy === -10 ? Y[4] : Yy === -7 ? Y[1] : X === -10 ? Y[3] : Y[2])); P.box(-11, -11, 22, 5, 0x8a6418);
    P.vl(-8, -6, 6, MAHOG[3]); P.vl(-7, -6, 6, MAHOG[1]); P.vl(6, -6, 6, MAHOG[3]); P.vl(7, -6, 6, MAHOG[1]);
    P.rect(-4, -12, 2, 2, 0xd8343c); P.rect(-1, -12, 2, 2, 0x3a7bd5); P.rect(2, -12, 2, 2, 0x46a35a); P.px(-4, -12, 0xf08a8a); P.px(-1, -12, 0x8ab4e8); P.px(2, -12, 0x8ad8a0);
  }), cx, cy - 4);
  for (const [sx, c] of [[cx - 22, 0xd84a6a], [cx + 22, 0x3a7bd5]]) put(ctx, bild('litenstol|' + c, 12, 16, 6, 14, (P) => {
    const r = ramp(c); markskugga(P, 1, 0, 4, 1);
    fyll(P, -3, -12, 2, -7, (X, Y) => (Y === -12 ? r[4] : X === -3 ? r[3] : X === 2 ? r[1] : r[2])); P.box(-4, -13, 8, 7, r[0]);
    P.hl(-3, -6, 6, r[3]); P.hl(-3, -5, 6, r[1]); P.vl(-3, -4, 4, r[1]); P.vl(2, -4, 4, r[0]);
  }), sx, cy + 2);
  put(ctx, bild('bonsack', 24, 16, 12, 13, (P) => {
    markskugga(P, 1, 0, 11, 2);
    const G = ramp(0x62b858);
    for (let j = 0; j < 12; j++) { const r = Math.round(10 * Math.sqrt(Math.max(0, 1 - ((j - 8) / 9) ** 2))); for (let i = -r; i <= r; i++) P.px(i, -12 + j, i === -r || i === r || j === 11 ? G[0] : j < 3 ? G[4] : (i < -r + 3 && j < 8) ? G[3] : j > 8 ? G[1] : G[2]); }
    P.hl(-4, -10, 5, 0xd8f8d0); P.px(3, -6, G[1]); P.px(4, -5, G[1]);
  }), cx - 30, cy + 20);
  put(ctx, bild('nalle', 14, 16, 7, 13, (P) => { markskugga(P, 1, 0, 5, 1); spr(P, -4, -12, ['.n...n.', 'nlnnnln', 'nknnnkn', 'nnnmnnn', '.nnnnn.', 'nnrrrnn', 'nnnnnnd', 'nlnnndd', 'n.n.n.d'], { n: 0xb07a40, l: 0xd8a060, k: 0x1a1414, m: 0x5a3a1e, r: 0xd8343c, d: 0x7a4a20 }); }), cx + 34, cy + 16);
  for (const [bx, by, c] of [[cx - 8, cy + 18, 0xd84a6a], [cx + 6, cy + 22, 0xf0c030], [cx + 14, cy + 12, 0x8a5ad0]]) put(ctx, bild('bilderbok|' + c, 12, 9, 1, 1, (P) => {
    const r = ramp(c); fyll(P, 0, 0, 8, 5, (X, Y) => (Y === 0 ? r[4] : Y === 5 ? r[0] : X === 0 ? r[3] : X === 8 ? r[1] : r[2])); P.hl(1, 1, 7, 0xf8f4e8); P.rect(2, 3, 3, 1, 0xffffff); P.hl(1, 6, 9, SKUGGA, 0.3);
  }), bx, by);
}
// 🪧 golvskylten LÅNA · LÄS · LÄMNA vid disken
export function ritaDiskSkylt(ctx, x, y) {
  put(ctx, bild('diskskylt', 20, 26, 9, 23, (P) => {
    markskugga(P, 2, 0, 8, 2);
    for (let j = 0; j < 20; j++) { const half = 5 + Math.round(j * 0.2); P.px(-half - 1, -20 + j, MAHOG[3]); P.px(half, -20 + j, MAHOG[0]); for (let i = -half; i < half; i++) P.px(i, -20 + j, i === -half ? 0x2c3a2c : 0x1e2a1e); }
    P.hl(-6, -21, 12, MAHOG[4]); P.hl(-6, -20, 12, MAHOG[2]);
    for (const [dy, w] of [[-17, 8], [-14, 6], [-11, 9], [-7, 7]]) P.hl(-4, dy, w, 0xe8e4dc);
    P.hl(-3, -4, 2, 0xf0c030); P.hl(1, -4, 3, 0x6fe08a);
  }), x, y);
}
// 🌴 palmen i kruka vid golvuret: terrakottakruka med kant och bågade blad i tre toner
export function ritaPalm(ctx, x, y) {
  put(ctx, bild('palm', 40, 46, 20, 43, (P) => {
    markskugga(P, 2, 0, 9, 2);
    const T = [0x6a2a14, 0x9a4020, 0xc0602e, 0xdc8048, 0xf0a870];
    fyll(P, -6, -11, 5, -1, (X, Y) => { const w = Y > -4 ? 5 : 6; if (X < -w || X > w - 1) return null; return Y === -11 ? T[4] : Y === -10 ? T[3] : X <= -w + 1 ? T[3] : X >= w - 2 ? T[1] : Y > -4 ? T[1] : T[2]; });
    P.hl(-7, -12, 14, T[0]); P.vl(-7, -11, 8, T[0]); P.vl(6, -11, 8, T[0]); P.hl(-5, -1, 10, T[0]);
    P.vl(0, -34, 22, 0x8a5a30); P.vl(1, -32, 20, 0x5e3a1e); for (let j = -32; j < -12; j += 3) P.px(0, j, 0xb07a40);
    for (let k = 0; k < 8; k++) {
      const a = Math.PI + (k + 0.5) * (Math.PI / 8);
      for (let s = 0; s < 17; s++) {
        const X = Math.round(Math.cos(a) * s * 1.15), Y = Math.round(-34 + Math.sin(a) * s * 0.55 + s * s * 0.035);
        P.px(X, Y, s > 12 ? BLAD[4] : s > 5 ? BLAD[3] : BLAD[2]); P.px(X, Y + 1, BLAD[1]);
        if (s > 3 && s % 2 === 0) P.px(X, Y + 2, BLAD[0]);
      }
    }
  }), x, y);
}
