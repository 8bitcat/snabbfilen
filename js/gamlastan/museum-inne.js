// 🏛️ MUSEET I GAMLA STAN inifrån (Carl 2026-11-18: "Gamla stan: … museum"). Rummet är 640 px brett och rullar med
// figuren. Väggen (y < 72): dörren UT, intendentens disk med kassan, TAVELGALLERIET (tre tavlor med skyltar), den stora
// banderollen PIXELSTADENS HISTORIA, höga fönster med gardiner, ett vapensköld. På golvet (y-sorterat av scenen):
// montrarna på piedestaler – KATTSTATYNS KRONA under glas, DEN FÖRSTA BUSSEN som modell, GUNVORS FOTBOLLSSKO, SOLÖNS
// GAMLA FYRLAMPA, PIRAT-PETTERS KISTA – och mitt i salen PIXELOSAURUS, skelettet, inhägnat av sammetsrep på stolpar.
// Golvet: stora marmorplattor med ådring, glans och mörkgröna insatser, den röda löparen från dörren, skelettets platta,
// spotlightarnas ljuskäglor (målas i golvet). Montrarna står på mörkgröna piedestaler under glas med reflexer och markskuggor.
// Allt stillastående målas EN gång (paintMuseumBg); montrarna, repen, skelettet ritas av ritarna längst ner.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { dorrmatta } from '../tassbacken/inne-kit.js';
import { $t } from '../core/i18n.js';

const { tone, fyll, spr } = PENNOR;
const { VIT, MASS, JARN, STEN, TRA } = FARGER;
const GULD = [0x8a6a10, 0xb89020, 0xe0b830, 0xffe070];
const SAMMET = [0x5a0c14, 0x8a1820, 0xb8283a];
const BEN = [0xb8b0a0, 0xd8d0c0, 0xf0ece0];

export const MUS = {
  W: 640, H: 216, WALL_Y: 72,
  DOOR: { x0: 14, x1: 46 },
  DISK: { x: 56, y: 92, w: 64, h: 22 },                         // intendentens disk (golv)
  TAVLOR: [{ x0: 134, x1: 178 }, { x0: 190, x1: 234 }, { x0: 246, x1: 290 }],   // galleriet på väggen
  BANDEROLL: { x0: 300, x1: 470 },
  FONSTER: [{ x0: 482, x1: 516 }, { x0: 536, x1: 570 }],
  SKOLD: { x: 606, y: 36 },
  // montrarna på golvet (foten = piedestalens underkant)
  KRONA: { x: 170, y: 150 },
  BUSS: { x: 250, y: 196 },
  SKO: { x: 330, y: 146 },
  FYR: { x: 586, y: 150 },
  KISTA: { x: 560, y: 200 },
  DINO: { x0: 380, x1: 530, y0: 110, y1: 190, cx: 455, fy: 178 },   // skelettet och repen runt
  VAKT: { x: 540, y: 118 },
  SPOTS: [170, 250, 330, 455, 586],                               // spotlights i taket (x), skenet målas i golvet
};
const { W, H, WALL_Y, DOOR, DISK, TAVLOR, BANDEROLL, FONSTER, SKOLD } = MUS;

// föremålen: id, namn, skylttext (det man lär sig), quizfråga med tre svar (rätt först – blandas i scenen)
export const FOREMAL = [
  { id: 'tavlor', namn: $t('Tavelgalleriet'), ik: '🖼️', fakta: $t('"Pixelstaden 1699" är stadens äldsta målning – torget, brunnen och bara sju hus. Bredvid: "Hamnen i storm" och Huldas självporträtt från Solön.'), fraga: $t('Hur många hus hade Pixelstaden på den äldsta målningen?'), svar: [$t('Sju'), $t('Tolv'), $t('Tre')] },
  { id: 'krona', namn: $t('Kattstatyns krona'), ik: '👑', fakta: $t('Kronan satt på kattstatyn i parken tills den försvann en höstnatt. Den hittades i en skatas bo – av en detektiv med förstoringsglas.'), fraga: $t('Var hittades kattstatyns krona?'), svar: [$t('I ett skatbo'), $t('I brunnen'), $t('På Pixelberg')] },
  { id: 'buss', namn: $t('Den första bussen'), ik: '🚌', fakta: $t('Linje 1 gick mellan Pixeltorget och Hamnen 1931. Bussen hade 14 platser, träbänkar och en klocka som chauffören ringde i kurvorna.'), fraga: $t('Hur många platser hade den första bussen?'), svar: [$t('Fjorton'), $t('Fyrtio'), $t('Fyra')] },
  { id: 'sko', namn: $t('Gunvors fotbollssko'), ik: '👟', fakta: $t('Den vänstra skon Gunvor Pixelsson hade på sig när hon gjorde bicycletamålet i finalen 1987. Dobbarna är fortfarande leriga.'), fraga: $t('Vilket år gjorde Gunvor bicycletamålet?'), svar: [$t('1987'), $t('1965'), $t('2001')] },
  { id: 'dino', namn: $t('Pixelosaurus'), ik: '🦕', fakta: $t('Skelettet grävdes fram vid Pixelbergets fot 1954. Pixelosaurus var åtta meter lång, åt barr och hade – tror man – fyrkantiga fjäll.'), fraga: $t('Var grävdes Pixelosaurus fram?'), svar: [$t('Vid Pixelberget'), $t('På Solön'), $t('Under Pixeltorget')] },
  { id: 'fyr', namn: $t('Solöns gamla fyrlampa'), ik: '🔦', fakta: $t('Linsen lyste från Solöns fyr i 90 år. Fyrvaktaren Hulda tände den varje kväll och skrev vädret i en bok – boken ligger kvar i stugan.'), fraga: $t('Hur länge lyste den gamla fyrlampan?'), svar: [$t('90 år'), $t('9 år'), $t('900 år')] },
  { id: 'kista', namn: $t('Pirat-Petters kista'), ik: '🧰', fakta: $t('Kistan flöt i land vid piren 1848. Tom – utom en karta med ett kryss som ingen har lyckats tyda. Museet låter barnen gissa var skatten ligger.'), fraga: $t('Vad låg i Pirat-Petters kista?'), svar: [$t('En karta med ett kryss'), $t('Guldmynt'), $t('En papegoja')] },
];

// ---------- stenen (omritad 2026-12-21: marmor med ådring och glans, montrar i glas med markskuggor) ----------
// Ljuset kommer uppifrån vänster: ljus överkant och vänsterkant, mörk underkant och högerkant, skuggan faller åt höger.
const MC = [0x9a8a7a, 0xbcae9e, 0xd4c9ba, 0xe6ded2, 0xf5f0e7];         // golvets ljusa marmor
const MC_KANT = 0x6e5e50;                                            // konturen runt ljus marmor
const VERDE = [0x1c2824, 0x2c3c34, 0x40544a, 0x58705f, 0x7a927e];       // mörkgrön marmor (insatser, piedestaler, list)
const VAGG = [0x5e3a3c, 0x7e5052, 0x9a6866, 0xb07e7c, 0xc4948e, 0xdcb4aa];   // dammrosa väggen (platta toner)
const RODM = [0x4a0a10, 0x6a121a, 0x8a1c24, 0xa82a32, 0xc84048];       // löparen
const SKUGGA = 0x3a2420;                                             // varm skugga på golvet
const GLAS = { lys: 0xf4fbff, topp: 0xcfe6f0, kant: 0xa8c8d8, mork: 0x86a6b6, list: 0x5a6670 };

// markskugga åt höger nedåt (ljuset uppifrån vänster): x0..x1 är föremålets fot, y = foten
function markskugga(P, x0, x1, y, a = 0.32) {
  P.rect(x1 + 1, y - 3, 3, 3, SKUGGA, a);                            // bredvid sockeln
  P.rect(x0 + 2, y, x1 - x0 + 3, 1, SKUGGA, a);
  P.rect(x0 + 4, y + 1, x1 - x0, 1, SKUGGA, a * 0.75);
  P.rect(x0 + 7, y + 2, Math.max(1, x1 - x0 - 5), 1, SKUGGA, a * 0.5);
}
// marmorådring: slingrande linjer snett nedåt, klippta till ytan
function adra(P, x0, y0, w, h, seed, c1, c2, n = 1 + (hash(seed, 1, 31) < 0.5 ? 1 : 0)) {
  P.clip(x0, y0, x0 + w, y0 + h);
  for (let k = 0; k < n; k++) {
    let x = x0 + ((hash(seed, k, 32) * w) | 0), y = y0, i = 0;
    const dir = hash(seed, k, 33) < 0.5 ? -1 : 1;
    while (y < y0 + h && i < 400) {
      P.px(x, y, k === 0 && hash(x, y, 34) < 0.1 ? c2 : c1);
      if (k > 0 && y > y0 + (h >> 1)) break;                           // den andra ådern är kortare
      const r = hash(seed * 7 + k, i++, 35);
      if (r < 0.5) { x += dir; y++; } else if (r < 0.78) y++; else x += dir;
      if (x < x0 - 1) x = x0 + w - 1; else if (x > x0 + w) x = x0;
    }
  }
  P.clip();
}
// sockel i marmor: list upptill, kropp, fotlist – x0/y0 = kroppens övre vänstra hörn, foten på y0 + h - 1
function sockel(P, x0, y0, w, h, pal, kant, seed = 1) {
  const x1 = x0 + w - 1, y1 = y0 + h - 1;
  markskugga(P, x0 - 2, x1 + 2, y1 + 1);
  fyll(P, x0, y0, x1, y1, (X) => (X <= x0 + 1 ? pal[3] : X >= x1 - 1 ? pal[1] : pal[2]));
  if (h > 9) adra(P, x0 + 2, y0 + 3, w - 4, h - 6, seed, pal[3], pal[1], 1);
  P.hl(x0, y0 + 3, w, pal[1]);                                       // listens skugga på kroppen
  // listen upptill (bredare): ljus ovansida, framkant, mörk underkant
  P.hl(x0 - 2, y0, w + 4, pal[4]); P.hl(x0 - 2, y0 + 1, w + 4, pal[3]); P.hl(x0 - 2, y0 + 2, w + 4, pal[2]); P.px(x1 + 2, y0 + 1, pal[2]); P.px(x1 + 2, y0 + 2, pal[1]);
  // fotlisten
  P.hl(x0 - 2, y1 - 2, w + 4, pal[3]); P.hl(x0 - 2, y1 - 1, w + 4, pal[2]); P.hl(x0 - 2, y1, w + 4, pal[1]); P.px(x1 + 2, y1 - 1, pal[1]);
  // kontur i en mörkare ton
  P.hl(x0 - 2, y0 - 1, w + 4, kant); P.vl(x0 - 3, y0, 3, kant); P.vl(x1 + 3, y0, 3, kant); P.vl(x0 - 1, y0 + 3, h - 6, kant); P.vl(x1 + 1, y0 + 3, h - 6, kant);
  P.vl(x0 - 3, y1 - 2, 3, kant); P.vl(x1 + 3, y1 - 2, 3, kant); P.hl(x0 - 2, y1 + 0, w + 4, kant, 0.55);
}
const PSTEN = (P, x, y, w, h) => sockel(P, x, y, w, h, MC, MC_KANT, x * 3 + w);

// ---------- väggen och golvet (en gång) ----------
let BGc = null;
export function paintMuseumBg() {
  if (BGc) return BGc;
  const P = new Pix(W, H);
  // väggen: dammrosa puts med ett tapetmönster, taklist, bröstlist med fält under, mörk marmorlist mot golvet
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    let c = VAGG[3];
    const mx = (x + ((y / 12) & 1) * 8) % 16, my = y % 12;
    if (y < 54 && ((mx === 8 && (my === 4 || my === 6)) || (my === 5 && (mx === 7 || mx === 9)))) c = VAGG[4];
    else if (y < 54 && mx === 8 && my === 5) c = VAGG[2];
    P.px(x, y, c);
  }
  for (let x = 0; x < W; x++) {
    P.px(x, 0, VAGG[1]); P.px(x, 1, VAGG[5]); P.px(x, 2, VAGG[4]); P.px(x, 3, VAGG[2]); P.px(x, 4, VAGG[0]); P.px(x, 5, VAGG[2]);   // taklisten
    P.px(x, 53, VAGG[4]); P.px(x, 54, VAGG[5]); P.px(x, 55, VAGG[2]); P.px(x, 56, VAGG[0]);                                     // bröstlisten
    P.px(x, 67, VERDE[0]); P.px(x, 68, VERDE[4]); P.px(x, 69, VERDE[3]); P.px(x, 70, VERDE[2]); P.px(x, 71, VERDE[1]);          // golvlisten
  }
  for (let px0 = 2; px0 < W; px0 += 42) {                                                                                      // bröstpanelens fält
    fyll(P, px0, 57, px0 + 39, 66, (X, Y) => (Y === 58 || X === px0 + 1 ? VAGG[1] : Y === 65 || X === px0 + 38 ? VAGG[4] : Y === 57 || Y === 66 || X === px0 || X === px0 + 39 ? VAGG[2] : VAGG[3]));
    P.hl(px0 + 2, 59, 36, VAGG[2]);
  }
  for (let x = 0; x < W; x += 8) P.px(x, 69, VERDE[2]);
  // dörren UT: karm med ljus vänsterkant, två dörrblad med speglar
  P.rect(DOOR.x0 - 3, 10, DOOR.x1 - DOOR.x0 + 6, WALL_Y - 10, TRA[1]); P.vl(DOOR.x0 - 3, 10, WALL_Y - 10, TRA[3]); P.hl(DOOR.x0 - 3, 10, DOOR.x1 - DOOR.x0 + 6, TRA[3]); P.vl(DOOR.x1 + 2, 11, WALL_Y - 11, TRA[0]); P.hl(DOOR.x0 - 4, 9, DOOR.x1 - DOOR.x0 + 8, TRA[0]);
  P.rect(DOOR.x0, 14, DOOR.x1 - DOOR.x0, WALL_Y - 14, 0x4a2a14); P.vl((DOOR.x0 + DOOR.x1) >> 1, 16, WALL_Y - 18, 0x2a1a0c);
  for (const bx of [DOOR.x0 + 3, ((DOOR.x0 + DOOR.x1) >> 1) + 3]) for (const [by, bh] of [[18, 20], [42, 22]]) { const bw = ((DOOR.x1 - DOOR.x0) >> 1) - 6; P.rect(bx, by, bw, bh, 0x5a3418); P.hl(bx, by, bw, 0x2a1a0c); P.vl(bx, by, bh, 0x2a1a0c); P.hl(bx + 1, by + bh - 1, bw - 1, 0x7a4a24); P.vl(bx + bw - 1, by + 1, bh - 1, 0x7a4a24); }
  P.hl(DOOR.x0, 14, DOOR.x1 - DOOR.x0, 0x2a1a0c);
  P.px(DOOR.x1 - 5, 44, GULD[3]); P.px(DOOR.x0 + 4, 44, GULD[3]); P.px(DOOR.x1 - 5, 45, GULD[1]); P.px(DOOR.x0 + 4, 45, GULD[1]);
  const ut = $t('UT'), uw = textW(SMALL, ut); P.rect(DOOR.x0 + ((DOOR.x1 - DOOR.x0 - uw - 6) >> 1), 2, uw + 6, 9, 0x2a3a2a); text(P, SMALL, ut, DOOR.x0 + ((DOOR.x1 - DOOR.x0 - uw) >> 1), 4, 0x8ae08a);
  // tavlorna i galleriet: guldramar, motiv och små skyltar
  TAVLOR.forEach((T, i) => {
    const w = T.x1 - T.x0, h = 30, y0 = 12;
    P.rect(T.x0 - 3, y0 - 3, w + 6, h + 6, GULD[1]); P.box(T.x0 - 3, y0 - 3, w + 6, h + 6, GULD[0]); P.box(T.x0 - 2, y0 - 2, w + 4, h + 4, GULD[3]);
    if (i === 0) { for (let y = y0; y < y0 + h; y++) for (let x = T.x0; x < T.x0 + w; x++) P.px(x, y, y < y0 + 12 ? mix(0x9ab8d8, 0xd8e4ec, (y - y0) / 12) : mix(0x6a8a4a, 0x4a6a3a, hash(x, y, 4))); for (let k = 0; k < 7; k++) { const hx = T.x0 + 3 + k * 6, hh = 6 + (k % 3) * 2; P.rect(hx, y0 + 18 - hh, 4, hh, [0xd8a060, 0xc87a4a, 0xf0e0c0][k % 3]); P.rect(hx - 1, y0 + 16 - hh, 6, 2, 0x8a3a2a); } P.rect(T.x0 + 18, y0 + 20, 8, 4, 0x4a4a52); }
    else if (i === 1) { for (let y = y0; y < y0 + h; y++) for (let x = T.x0; x < T.x0 + w; x++) P.px(x, y, y < y0 + 14 ? mix(0x3a3a52, 0x6a6a80, hash(x >> 2, y >> 1, 5) * 0.5) : mix(0x1e4a66, 0x3a7a9a, Math.sin(x * 0.4 + y) * 0.3 + 0.5)); for (let x = T.x0; x < T.x0 + w; x += 3) P.px(x, y0 + 14 + Math.round(Math.sin(x * 0.5) * 2), 0xf4f1ea); P.rect(T.x0 + 16, y0 + 12, 10, 5, 0x5a3a20); P.vl(T.x0 + 20, y0 + 4, 9, 0x5a3a20); P.rect(T.x0 + 21, y0 + 5, 5, 5, 0xf4f1ea); }
    else { for (let y = y0; y < y0 + h; y++) for (let x = T.x0; x < T.x0 + w; x++) P.px(x, y, mix(0x8a6a4a, 0x6a4a3a, hash(x >> 2, y >> 2, 6) * 0.4)); P.rect(T.x0 + 16, y0 + 8, 12, 12, 0xf0cfae); P.rect(T.x0 + 15, y0 + 6, 14, 5, 0xb8b4ac); P.rect(T.x0 + 12, y0 + 20, 20, 10, 0x4a6a8a); P.px(T.x0 + 19, y0 + 13, 0x1a1a1a); P.px(T.x0 + 24, y0 + 13, 0x1a1a1a); P.rect(T.x0 + 19, y0 + 7, 6, 2, 0xd8d4cc); }
    P.rect(T.x0 + (w >> 1) - 10, y0 + h + 6, 20, 6, GULD[2]); P.hl(T.x0 + (w >> 1) - 10, y0 + h + 6, 20, GULD[3]); P.hl(T.x0 + (w >> 1) - 8, y0 + h + 9, 16, GULD[0]);
  });
  // banderollen: röd duk med guldtext, veck
  for (let y = 8; y < 44; y++) for (let x = BANDEROLL.x0; x < BANDEROLL.x1; x++) P.px(x, y, tone(SAMMET, 0.5 + Math.sin(x * 0.25) * 0.15 + (y > 40 && ((x >> 2) & 1) ? -0.2 : 0), x, y));
  for (let x = BANDEROLL.x0; x < BANDEROLL.x1; x += 4) P.rect(x, 42, 2, 4, GULD[2]);
  const b1 = $t('MUSEET'), b2 = $t('PIXELSTADENS HISTORIA'), bc = (BANDEROLL.x0 + BANDEROLL.x1) >> 1;
  text(P, SMALL, b1, bc - (textW(SMALL, b1) >> 1), 13, GULD[3]); text(P, SMALL, b2, bc - (textW(SMALL, b2) >> 1), 26, GULD[3]);
  P.hl(BANDEROLL.x0 - 6, 6, BANDEROLL.x1 - BANDEROLL.x0 + 12, GULD[1]); P.rect(BANDEROLL.x0 - 8, 4, 4, 4, GULD[2]); P.rect(BANDEROLL.x1 + 4, 4, 4, 4, GULD[2]);
  // fönstren med gardiner, dagsljus
  for (const F of FONSTER) {
    P.rect(F.x0 - 2, 8, F.x1 - F.x0 + 4, 44, VIT[3]); P.vl(F.x0 - 2, 8, 44, VIT[4]); P.hl(F.x0 - 2, 8, F.x1 - F.x0 + 4, VIT[4]); P.vl(F.x1 + 1, 9, 43, VIT[1]);
    for (let y = 10; y < 50; y++) for (let x = F.x0; x < F.x1; x++) P.px(x, y, y < 18 ? 0x9ccaee : y < 30 ? 0xb4d8f2 : y < 42 ? 0xcce4f6 : 0xe0f0f8);   // himlen i fyra platta band
    for (let k = 0; k < 7; k++) { P.px(F.x0 + 3 + k, 22 - k, 0xf4fbff); P.px(F.x0 + 3 + k, 46 - k, 0xf4fbff); if (k < 4) P.px(F.x0 + 3 + k, 26 - k, 0xf4fbff); }   // reflexer i rutorna
    P.vl((F.x0 + F.x1) >> 1, 10, 40, VIT[3]); P.vl(((F.x0 + F.x1) >> 1) + 1, 10, 40, VIT[1]); P.hl(F.x0, 30, F.x1 - F.x0, VIT[3]); P.hl(F.x0, 31, F.x1 - F.x0, VIT[1]);
    P.rect(F.x0 - 4, 50, F.x1 - F.x0 + 8, 3, VIT[3]); P.hl(F.x0 - 4, 50, F.x1 - F.x0 + 8, VIT[4]); P.hl(F.x0 - 4, 53, F.x1 - F.x0 + 8, VAGG[1]);   // fönsterbrädan
 for (const gx of [F.x0 - 8, F.x1 + 1]) for (let y = 6; y < 54; y++) for (let k = 0; k < 7; k++) P.px(gx + k, y, tone(SAMMET, 0.5 + ((k + (y >> 2)) % 3 === 0 ? -0.2 : 0.1), gx + k, y)); P.hl(F.x0 - 10, 5, F.x1 - F.x0 + 20, GULD[1]); }
  // vapenskölden
  spr(P, SKOLD.x - 8, SKOLD.y - 12, ['gggggggggggggggg', 'grrrrrrrbbbbbbbg', 'grrrrrrrbbbbbbbg', 'grrrryrrbbbybbbg', 'grrrrrrrbbbbbbbg', 'gbbbbbbbrrrrrrrg', 'gbbbybbbrrryrrrg', 'gbbbbbbbrrrrrrrg', '.gbbbbbbrrrrrrg.', '..gbbbbbrrrrrg..', '...ggbbbrrrgg...', '.....gggggg.....'], { g: GULD[2], r: SAMMET[1], b: 0x2a4a9a, y: GULD[3] });
  // golvet: stora plattor i ljus marmor med ådring, fasad kant och glans, mörkgröna insatser i hörnen
  const TW = 32, TH = 24;
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = x % TW, ty = (y - WALL_Y) % TH;
    let c;
    if (tx === 0 || ty === 0) c = MC[1];                                                     // fogen
    else if (ty === 1 || tx === 1) c = MC[4];                                                // ljus fas uppe och till vänster
    else if (ty === TH - 1 || tx === TW - 1) c = MC[2];                                      // mörk fas nere och till höger
    else if ((tx + ty === 7 && tx >= 3 && tx <= 5) || (tx + ty === 10 && tx >= 3 && tx <= 4)) c = MC[4];   // glansen
    else c = MC[3];
    P.px(x, y, c);
  }
  for (let iy = 0; iy < (H - WALL_Y) / TH; iy++) for (let ix = 0; ix < W / TW; ix++) adra(P, ix * TW + 2, WALL_Y + iy * TH + 2, TW - 3, TH - 3, ix * 31 + iy * 7 + 3, MC[2], MC[1]);
  const insats = (cx, cy, r, pal, kant) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.abs(dx) + Math.abs(dy); if (d > r) continue; P.px(cx + dx, cy + dy, d === r ? kant : dx + dy < -1 ? pal[3] : dx + dy > 1 ? pal[1] : pal[2]); } P.px(cx - 1, cy - 1, pal[4]); };
  for (let iy = 1; iy <= (H - WALL_Y) / TH; iy++) for (let ix = 0; ix <= W / TW; ix++) insats(ix * TW, WALL_Y + iy * TH, 4, VERDE, VERDE[0]);
  // mitt i salen: skelettets platta i mörkgrön marmor med guldkant, så att benen syns
  const MD = { x0: 378, x1: 532, y0: 86, y1: 192 };
  fyll(P, MD.x0, MD.y0, MD.x1, MD.y1, (X, Y) => {
    const e = Math.min(X - MD.x0, MD.x1 - X, Y - MD.y0, MD.y1 - Y), ovre = e === Y - MD.y0 || e === X - MD.x0;
    if (e === 0) return VERDE[0]; if (e === 1) return ovre ? GULD[3] : GULD[1]; if (e === 2) return GULD[2]; if (e === 3) return GULD[0];
    if (e === 4) return VERDE[3]; if (e === 7) return MC[2];
    return VERDE[1];
  });
  adra(P, MD.x0 + 8, MD.y0 + 8, MD.x1 - MD.x0 - 15, MD.y1 - MD.y0 - 15, 77, VERDE[2], VERDE[3], 3);
  for (const [cx, cy] of [[MD.x0 + 7, MD.y0 + 7], [MD.x1 - 7, MD.y0 + 7], [MD.x0 + 7, MD.y1 - 7], [MD.x1 - 7, MD.y1 - 7]]) insats(cx, cy, 3, MC, MC[0]);
  // glansen: fönstren och banderollen speglar sig i det blanka golvet, spotlightarnas ljuskäglor
  // ljus på golvet: på den mörka marmorn ett steg upp i rampen (platt), på den ljusa en svag blandning
  const ljus = (x, y, c, a) => { const i = VERDE.indexOf(P.get(x, y)); if (i >= 0) { if (a >= 0.15 && i < 3) P.px(x, y, VERDE[i + 1]); } else P.px(x, y, c, a); };
  const band = (x0, x1, y0, steg, c) => steg.forEach(([n, a], j) => { const y = y0 + steg.slice(0, j).reduce((q, s) => q + s[0], 0); for (let Y = y; Y < y + n; Y++) for (let X = x0; X < x1; X++) ljus(X, Y, c, a); });
  for (const F of FONSTER) { const mx = (F.x0 + F.x1) >> 1; for (const [a0, a1] of [[F.x0 + 1, mx], [mx + 2, F.x1 - 1]]) { band(a0, a1, WALL_Y + 4, [[9, 0.3], [10, 0.2], [12, 0.12]], 0xffffff); band(a0, a1, WALL_Y + 37, [[10, 0.08]], 0xffffff); } }
  band(BANDEROLL.x0 + 2, BANDEROLL.x1 - 2, WALL_Y + 4, [[4, 0.2], [5, 0.12]], SAMMET[2]);
  for (const T of TAVLOR) band(T.x0 - 1, T.x1 + 1, WALL_Y + 4, [[3, 0.18], [3, 0.1]], GULD[2]);
  // spotlightarnas ljuskäglor: två platta ellipser
  const pool = (cx, cy, rx, ry, a) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) ljus(x, y, 0xfff2d0, a); };
  for (const sx of MUS.SPOTS) { pool(sx, WALL_Y + 62, 50, 26, 0.1); pool(sx, WALL_Y + 62, 30, 15, 0.16); }
  // väggens skugga på golvet
  for (let i = 0; i < 4; i++) P.darken(0, WALL_Y + i, W, 1, 0.7 + i * 0.08);
  // golvgaller i mässing längs väggen
  for (const gx of [92, 300, 612]) { P.rect(gx, WALL_Y + 6, 14, 5, GULD[0]); for (let k = 0; k < 6; k++) P.vl(gx + 1 + k * 2, WALL_Y + 7, 3, VERDE[0]); P.hl(gx, WALL_Y + 6, 14, GULD[3]); P.vl(gx, WALL_Y + 6, 5, GULD[2]); }
  // den röda löparen från dörren: guldbård och rutmönster
  const L0 = DOOR.x0 - 10, L1 = DOOR.x1 + 9;
  fyll(P, L0, WALL_Y, L1, H - 1, (X, Y) => {
    const e = Math.min(X - L0, L1 - X);
    if (e === 0) return RODM[0]; if (e === 1) return X === L0 + 1 ? GULD[3] : GULD[1]; if (e === 2) return RODM[1]; if (e === 3) return GULD[2]; if (e === 4) return RODM[1];
    const u = (X - L0 + Y) % 12, v = (X - L0 - Y + 1200) % 12;
    if (u === 0 && v === 0) return GULD[2];
    if (u === 0 || v === 0) return RODM[1];
    return (u + v) % 12 === 6 && Math.abs(u - v) < 3 ? RODM[3] : RODM[2];
  });
  P.darken(L1 + 1, WALL_Y, 1, H - WALL_Y, 0.82);
  for (let i = 0; i < 3; i++) P.darken(L0, WALL_Y + i, L1 - L0 + 1, 1, 0.7 + i * 0.1);
  dorrmatta(P, (DOOR.x0 + DOOR.x1) >> 1, WALL_Y + 4, 30, 8);
  BGc = P.flush(); return BGc;
}

// ---------- golvets saker (ritas y-sorterat av scenen) ----------
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
// piedestalen: mörkgrön marmor med list och fotlist, markskugga åt höger
function piedestal(P, w, h) { sockel(P, -(w >> 1), -h, w, h, VERDE, VERDE[0], w * 13 + h); }
// glasmontern i två steg: bakre rutan och listen före föremålet, ramen och reflexerna efter (reflexerna bara där föremålet inte syns)
function glasBak(P, x0, y0, x1, y1) {
  P.rect(x0 + 1, y0 + 4, x1 - x0 - 1, y1 - y0 - 4, GLAS.topp, 0.2);
  P.hl(x0 + 2, y0 + 4, x1 - x0 - 3, GLAS.kant, 0.5);                // bakre överkanten
  P.hl(x0, y1, x1 - x0 + 1, GLAS.list); P.hl(x0, y1 - 1, x1 - x0 + 1, GLAS.mork, 0.6);
}
const tom = (P, x, y) => { const X = x - P.ox, Y = y - P.oy; return X >= 0 && Y >= 0 && X < P.w && Y < P.h && P.d[(Y * P.w + X) * 4 + 3] < 250; };
function glasFram(P, x0, y0, x1, y1) {
  P.hl(x0, y0, x1 - x0 + 1, GLAS.lys); P.rect(x0 + 1, y0 + 1, x1 - x0 - 1, 2, GLAS.topp, 0.5); P.hl(x0, y0 + 3, x1 - x0 + 1, GLAS.kant);   // locket
  P.vl(x0, y0, y1 - y0, GLAS.lys); P.vl(x1, y0, y1 - y0, GLAS.mork);                                                              // kanterna
  P.px(x0 + 2, y0 + 1, 0xffffff);
  const streck = (ax, ay, n, a) => { for (let k = 0; k < n; k++) if (tom(P, ax + k, ay - k)) P.px(ax + k, ay - k, 0xffffff, a); };
  streck(x0 + 2, y0 + 12, 7, 0.75); streck(x0 + 2, y0 + 16, 4, 0.5); streck(x1 - 7, y1 - 3, 5, 0.3);                               // reflexerna
  for (let y = y0 + 6; y < y1 - 4; y++) if (tom(P, x1 - 2, y)) P.px(x1 - 2, y, 0xffffff, 0.22);
}
function skylt(P, s, cx, y) { const w = textW(SMALL, s) + 6; P.rect(cx - (w >> 1), y, w, 9, GULD[2]); P.hl(cx - (w >> 1) + 1, y + 1, w - 2, GULD[3]); P.box(cx - (w >> 1), y, w, 9, GULD[0]); text(P, SMALL, s, cx - (w >> 1) + 3, y + 2, 0x2a1a0c); }
export function ritaKrona(ctx, x, y, t) {
  put(ctx, bild('krona', 40, 70, 20, 66, (P) => { piedestal(P, 26, 26); glasBak(P, -11, -56, 11, -27); spr(P, -7, -48, ['g.g.g.g.g.g.g', 'ggggggggggggg', 'gbgggrgggbggg', 'ggggggggggggg', '.ggggggggggg.'], { g: GULD[2], b: 0x2a4ab0, r: SAMMET[2] }); P.hl(-6, -43, 13, GULD[3]); P.rect(-8, -41, 17, 2, SAMMET[1]); glasFram(P, -11, -56, 11, -27); skylt(P, $t('KRONAN'), 0, -26 + 4); }), x, y);
  if (Math.floor(t * 2) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4 + Math.floor(t) % 7, y - 50, 1, 1); }
}
export function ritaBussModell(ctx, x, y) {
  put(ctx, bild('bussm', 60, 56, 30, 52, (P) => { piedestal(P, 50, 20); glasBak(P, -25, -49, 25, -21); P.rect(-22, -42, 44, 18, 0xd8343c); P.hl(-22, -42, 44, 0xf07a7a); P.rect(-22, -34, 44, 2, 0xf4f1ea); for (let k = 0; k < 5; k++) P.rect(-18 + k * 8, -40, 6, 5, 0x8ab4d8); P.rect(-23, -28, 46, 3, 0x1a1414); P.rect(-16, -26, 6, 4, 0x1a1414); P.rect(10, -26, 6, 4, 0x1a1414); P.px(-21, -30, GULD[3]); P.px(20, -30, GULD[3]); glasFram(P, -25, -49, 25, -21); skylt(P, $t('LINJE 1 · 1931'), 0, -18); }), x, y);
}
export function ritaSko(ctx, x, y) {
  put(ctx, bild('sko', 40, 66, 20, 62, (P) => { piedestal(P, 26, 26); glasBak(P, -11, -52, 11, -27); P.rect(-8, -36, 14, 6, 0x1a1414); P.rect(-8, -40, 8, 5, 0x1a1414); P.hl(-7, -39, 6, 0xf4f1ea); P.rect(-8, -31, 16, 2, 0x8a6a40); for (let k = 0; k < 4; k++) P.px(-6 + k * 3, -29, 0x6a4a20); P.rect(0, -38, 2, 1, 0xf4f1ea); glasFram(P, -11, -52, 11, -27); skylt(P, $t('GUNVOR 1987'), 0, -22); }), x, y);
}
export function ritaFyrlampa(ctx, x, y, t) {
  put(ctx, bild('fyrl', 44, 76, 22, 72, (P) => { piedestal(P, 30, 24); glasBak(P, -14, -64, 14, -25); P.rect(-10, -48, 20, 24, JARN[1]); P.vl(-10, -48, 24, JARN[3]); for (let j = -46; j < -26; j += 4) P.hl(-8, j, 16, 0xe0f0f8); for (let j = -44; j < -26; j += 4) P.hl(-8, j, 16, 0xb8d8e8); P.rect(-12, -50, 24, 3, JARN[2]); P.rect(-4, -56, 8, 6, JARN[2]); P.px(0, -58, GULD[3]); glasFram(P, -14, -64, 14, -25); skylt(P, $t('SOLÖNS FYR'), 0, -20); }), x, y);
  const a = 0.25 + Math.sin(t * 1.5) * 0.15; ctx.fillStyle = `rgba(255,240,160,${a.toFixed(2)})`; ctx.fillRect(x - 6, y - 44, 12, 14);
}
export function ritaKista(ctx, x, y) {
  put(ctx, bild('kista', 46, 40, 23, 36, (P) => { PSTEN(P, -20, -8, 40, 8); fyll(P, -17, -28, 16, -9, (X, Y) => tone(TRA, 0.5 + ((Y + 28) % 5 === 4 ? -0.2 : 0) + (hash(X >> 2, Y >> 2, 11) - 0.5) * 0.1, X, Y)); for (let j = 0; j < 6; j++) P.hl(-17 + j, -34 + j, 34 - j * 2, j < 2 ? TRA[3] : TRA[1]); P.rect(-17, -22, 34, 2, JARN[2]); P.rect(-2, -24, 5, 6, GULD[2]); P.px(0, -22, 0x1a1a1a); P.vl(-12, -28, 19, JARN[2]); P.vl(11, -28, 19, JARN[2]); P.rect(-10, -31, 20, 2, 0xe8d8b0); P.rect(-4, -31, 3, 1, 0xd8343c); skylt(P, $t('PIRAT-PETTER 1848'), 0, -6); }), x, y);
}
// skelettet: ryggrad med revben, hals upp till huvudet, svans, fyra ben – allt på en låg sockel, repen runt
export function ritaDino(ctx) {
  const D = MUS.DINO;
  put(ctx, bild('dino', 180, 100, 90, 96, (P) => {
    PSTEN(P, -80, -14, 160, 14);
    const b = (x0, y0, x1, y1) => P.line(x0, y0, x1, y1, BEN[1]);
    // ryggrad från svansspets till nacke
    const rygg = [[-76, -40], [-60, -50], [-40, -56], [-20, -58], [0, -58], [20, -56], [40, -52], [52, -50]];
    for (let i = 0; i < rygg.length - 1; i++) { b(...rygg[i], ...rygg[i + 1]); P.px(rygg[i][0], rygg[i][1] - 1, BEN[2]); }
    for (let k = 0; k < 7; k++) { const x = -34 + k * 10, y = -56 + Math.abs(k - 3); b(x, y, x - 4, y + 22); b(x - 4, y + 22, x - 1, y + 26); b(x - 4, y + 22 - 10, x + 2, y + 22 - 8); }   // revben
    b(52, -50, 60, -70); b(60, -70, 64, -84);   // halsen
    P.rect(58, -96, 22, 12, BEN[1]); P.rect(70, -92, 12, 8, BEN[2]); P.rect(74, -90, 3, 3, 0x1a1a1a); for (let k = 0; k < 5; k++) P.px(62 + k * 4, -84, BEN[0]);   // huvudet med öga och tänder
    for (const lx of [-30, 30]) { b(lx, -40, lx - 6, -24); b(lx - 6, -24, lx - 2, -14); b(lx + 6, -40, lx + 10, -24); b(lx + 10, -24, lx + 6, -14); P.rect(lx - 6, -15, 8, 2, BEN[0]); P.rect(lx + 4, -15, 8, 2, BEN[0]); }   // benen
    for (let k = 0; k < 4; k++) P.rect(-74 + k * 12, -41 + k, 2, 2, BEN[0]);
    const s = $t('PIXELOSAURUS'); P.rect(-(textW(SMALL, s) >> 1) - 4, -12, textW(SMALL, s) + 8, 9, GULD[2]); text(P, SMALL, s, -(textW(SMALL, s) >> 1), -10, 0x2a1a0c);
  }), D.cx, D.fy);
}
// sammetsrepen på mässingsstolpar: ritas en gång till en bild i rummets koordinater
export function ritaRep(ctx) {
  const D = MUS.DINO;
  put(ctx, bild('rep', 178, 84, -366, -118, (P) => {
    const pts = [[D.x0, D.y1], [D.cx, D.y1 + 4], [D.x1, D.y1], [D.x1 + 6, D.y0 + 30], [D.x0 - 6, D.y0 + 30]];
    for (const [x, y] of pts) { P.rect(x - 2, y, 8, 1, SKUGGA, 0.32); P.rect(x, y + 1, 5, 1, SKUGGA, 0.2); }   // stolparnas skuggor
    const rep = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 8;
      for (let k = 0; k <= 240; k++) { const u = k / 240, v = 1 - u; rep.push([Math.round(v * v * x0 + 2 * v * u * cx + u * u * x1), Math.round(v * v * (y0 - 14) + 2 * v * u * (cy) + u * u * (y1 - 14))]); }
    }
    for (const [x, y] of rep) { P.px(x, y + 1, RODM[0]); P.px(x + 1, y, RODM[1]); }
    for (const [x, y] of rep) P.px(x, y, RODM[3]);
    for (const [x, y] of pts) {
      P.vl(x - 1, y - 18, 17, GULD[3]); P.vl(x, y - 18, 17, GULD[2]); P.vl(x + 1, y - 18, 17, GULD[0]);                       // stången
      P.hl(x - 1, y - 21, 3, GULD[3]); P.px(x - 2, y - 20, GULD[3]); P.hl(x - 1, y - 20, 3, GULD[2]); P.px(x + 2, y - 20, GULD[0]); P.hl(x - 1, y - 19, 3, GULD[1]); P.px(x - 1, y - 21, 0xfff4c0);   // knoppen
      P.hl(x - 3, y - 2, 7, GULD[2]); P.px(x - 3, y - 2, GULD[3]); P.hl(x - 3, y - 1, 7, GULD[0]);                             // foten
    }
  }), 0, 0);
}
export function ritaDisk(ctx) {
  const { x, y, w, h } = DISK;
  put(ctx, bild('disk', w + 4, h + 30, 2, h + 26, (P) => {
    markskugga(P, 0, w - 1, 1);
    fyll(P, 0, -h, w - 1, 0, (X, Y) => (X <= 1 ? TRA[3] : X >= w - 2 ? TRA[1] : (Y + h) % 6 === 0 ? TRA[1] : TRA[2]));
    for (let k = 0; k < 3; k++) { const px0 = 4 + k * ((w - 8) / 3 | 0), pw = ((w - 8) / 3 | 0) - 3; P.box(px0, -h + 4, pw, h - 7, TRA[1]); P.hl(px0 + 1, -h + 5, pw - 2, TRA[3]); P.vl(px0 + 1, -h + 5, h - 9, TRA[3]); P.hl(px0 + 1, -4, pw - 2, TRA[0]); }   // fyllningarna
    P.hl(0, 0, w, TRA[0]); P.vl(-1, -h, h + 1, 0x2a1a0c); P.vl(w, -h, h + 1, 0x2a1a0c);
    P.rect(-2, -h - 3, w + 4, 4, TRA[3]); P.hl(-2, -h - 3, w + 4, TRA[4]); P.hl(-2, -h, w + 4, TRA[1]); P.hl(-2, -h - 4, w + 4, 0x2a1a0c);
    P.rect(6, -h - 12, 14, 9, 0x2a2a30); P.rect(7, -h - 11, 12, 6, 0x8ae08a); P.rect(w - 22, -h - 8, 12, 5, 0xf4f1ea); for (let k = 0; k < 3; k++) P.hl(w - 20, -h - 7 + k * 2, 8, 0x8a8a94);
    skylt(P, $t('ENTRÉ'), w >> 1, -h + 6);
  }), x + 2, y + h + 4);
}
export { W as MUS_W, H as MUS_H };
