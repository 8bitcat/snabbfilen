// UTSTÄLLNINGSHALLEN i Tassbacken (Carl 2026-10-12: "kan vi ha … kattutställning?"). Tegelhallen med
// valvtaket: ANMÄLAN vid dörren (Gunilla), UTSTÄLLARNA (burar med de andra djuren), RINGEN med det gröna
// mattan och domarbordet (tre domare), PRISBORDET med pokalerna och LÄKTAREN med publiken.
//
// Tre klasser: 🐈 KATTUTSTÄLLNING, 🐕 HUNDUTSTÄLLNING (bedöms i ringen) och 🐇 KANINHOPPNING
// (ett hinderlopp, js/scenes/kaninhopp.js). Varje djur får tävla en gång om dagen. Anmälan 100 kr.
// I ringen: man går ett varv med djuret, sedan POSERA – tryck när visaren är i det gröna (tre försök).
// Domarna bedömer: ✂️ päls (frisyr från trimmaren: nygjord = mest), ❤️ hälsa (mätt och glad),
// 🤝 samarbete (minnet: klappar och lekar) och ✨ posen. Placering mot fem andra djur: 1–3 ger rosett
// (sparas på djuret, pet.utst), prispengar och en POKAL i förrådet (guld/silver/brons – ställ ut hemma).
// Vinner man med minst 85 poäng blir det BEST IN SHOW (extra pengar).
//
// _debug-API för tools/utstallning-test.mjs. Poängen räknas i showPoang (exporterad, ren funktion).
import { drawPerson, makeLook, personSprite } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, WALK_SEQ } from './walkable.js';
import { drawPet } from '../pets/sprites.js';
import { petStore } from '../pets/sim.js';
import { frisyrById } from '../pets/trim.js';
import { klinikBonus } from './shop-djurklinik.js';   // 🩺 hälsokoll/vaccin senaste veckan = extra hälsopoäng
import { $t } from '../core/i18n.js';
import { tavla, anslagstavla, vaggklocka, eluttag, brandslackare, ritaLampsken, ritaKrukvaxt, ritaVattenautomat } from '../tassbacken/inne-kit.js';   // 🧰 inredningen (v0.134)
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { utstResultat, hoppPoang, utstHall, visaTopplista, tavlaRader, ritaTavlaRader } from '../pets/utstvecka.js';   // 🏆 veckans djurutställning (s6)

const W = 640, H = 216, WALL_Y = 70;
const DOOR = { x0: 14, x1: 46 };
const DISK = { x: 62, y: 84, w: 66, h: 26 };
const BURAR = { x0: 142, y: 96, n: 4, w: 26 };          // utställarburarna (två våningar)
const RING = { x: 372, y: 152, rx: 92, ry: 34 };
const DOMARBORD = { x: 332, y: 86, w: 80 };
const PRIS = { x: 494, y: 90, w: 56 };
const LAKTARE = { x0: 562, x1: 636 };
const TOPP = { x: 412, y: 34, w: 78, h: 33 };           // 🏆 tavlan med veckans topplista (js/pets/utstvecka.js)
export const ANMALAN = 100;
export const PRISPENGAR = [400, 200, 100];
export const BIS_PENGAR = 500;
export const KLASSER = [
  { id: 'katt', icon: '🐈', namn: $t('Kattutställning'), skylt: $t('KATTUTSTÄLLNING') },
  { id: 'hund', icon: '🐕', namn: $t('Hundutställning'), skylt: $t('HUNDUTSTÄLLNING') },
  { id: 'kanin', icon: '🐇', namn: $t('Kaninhoppning'), skylt: $t('KANINHOPPNING') },
];
// de andra utställarna (namnen är djurens; rasen väljs ur arten)
const RIVALER = {
  katt: [['Sir Mjau', 'skogkatt'], ['Lady Smilla', 'siames'], ['Prinsessan Tussi', 'vit'], ['Greven', 'blagra'], ['Lilla My', 'skoldpadd']],
  hund: [['Rex', 'schafer'], ['Bella', 'golden'], ['Doris', 'pudel'], ['Kapten Krok', 'tax'], ['Molly', 'corgi']],
  kanin: [['Hoppsan', 'brun'], ['Snöflingan', 'vit'], ['Raketen', 'prickig'], ['Lord Öra', 'vadur'], ['Pompom', 'lejonhuvud']],
};
const GUNILLA = { skin: '#f6d7bf', hair: '#b9b3ab', style: 'bob', top: 'jacket', shirt: '#2a4a6a', accent: '#f0c040', bottom: 'skirt', pants: '#2a4a6a', shoes: '#1c1c1c', glasses: 'round', beard: false, phones: false, bag: null, hat: null, build: 4, blush: true, kid: false };
const DOMARE = [
  { skin: '#e0a97f', hair: '#1d1714', style: 'short', top: 'jacket', shirt: '#2f3440', accent: '#d8343c', bottom: 'pants', pants: '#2b2b30', shoes: '#1c1c1c', glasses: false, beard: 'short', phones: false, bag: null, hat: null, build: 5, blush: false, kid: false },
  { skin: '#a06a43', hair: '#1d1714', style: 'bun', top: 'jacket', shirt: '#7a2e3e', accent: '#f0c040', bottom: 'pants', pants: '#2b2b30', shoes: '#1c1c1c', glasses: 'round', beard: false, phones: false, bag: null, hat: null, build: 4, blush: true, kid: false },
  { skin: '#f6d7bf', hair: '#ecd489', style: 'side', top: 'jacket', shirt: '#26605a', accent: '#f4f1ea', bottom: 'pants', pants: '#2b2b30', shoes: '#1c1c1c', glasses: false, beard: false, phones: false, bag: null, hat: null, build: 5, blush: false, kid: false },
];
const GUNILLA_SAY = [
  $t('Välkommen till utställningen! Anmäl ditt djur här vid disken – det kostar 100 kr.'),
  $t('Domarna tittar på pälsen, hälsan, hur väl ni samarbetar och posen i ringen.'),
  $t('Ett tips: gå till trimmaren först! En nygjord frisyr ger mest poäng för pälsen.'),
  $t('Ett djur som blir klappat och lekt med varje dag samarbetar bäst i ringen.'),
  $t('Kaninerna tävlar i hoppning – tryck precis innan hindret!'),
  $t('Ditt bästa resultat varje vecka kommer med på topplistan på väggen. De tio bästa får en veckopokal!'),
];

// ================= poängen (ren funktion – testerna räknar på den) =================
// pet = djuret ur petStore, day = spelets dag, pose = antal perfekta poser (0–3), r = slump 0–1
export function showPoang(pet, day, pose = 0, r = 0.5) {
  const fr = pet?.frisyr, nyss = fr && day - (fr.d | 0) <= 3;
  const pals = fr ? (nyss ? 22 : 12) : 6;
  const halsa = Math.min(22, Math.round(((+pet?.hunger || 0) + (+pet?.happy || 0)) / 200 * 18) + klinikBonus(pet, day));
  const m = pet?.minne || {}, samarbete = Math.min(22, Math.round(((m.klapp | 0) + (m.lek | 0) * 2 + (m.boll | 0)) / 3) + 4);
  const posePo = Math.min(3, pose | 0) * 8;
  const slump = Math.round((r - 0.5) * 8);
  const tot = Math.max(10, Math.min(100, 10 + pals + halsa + samarbete + posePo + slump));
  return { tot, pals, halsa, samarbete, pose: posePo };
}
// de andra utställarnas poäng: samma för alla en viss dag och klass (så att man kan försöka slå dem)
export function rivalPoang(klass, day) {
  return RIVALER[klass].map(([namn, ras], i) => ({ namn, ras, tot: 46 + Math.round(hash(i, day, klass.length * 7) * 40) + (i === 0 ? 4 : 0) }));
}
// hoppningens placering: fel och tid mot de andra kaninerna
export function hoppPlacering(day, fel, tid) {
  const andra = RIVALER.kanin.map(([namn], i) => ({ namn, fel: hash(i, day, 5) < 0.35 ? 4 : 0, tid: 21 + Math.round(hash(i, day, 6) * 70) / 10 }));
  const alla = [...andra, { namn: $t('Du'), fel, tid, du: true }].sort((a, b) => a.fel - b.fel || a.tid - b.tid);
  return { plats: alla.findIndex((x) => x.du) + 1, alla };
}
// rosetten, prispengarna och pokalen (gemensamt för ringen och hoppningen)
export function belona(g, S, pet, klass, plats, tot = 0) {
  const pris = PRISPENGAR[plats - 1] || 0, bis = plats === 1 && tot >= 85 && (klass === 'katt' || klass === 'hund');
  g.money += pris + (bis ? BIS_PENGAR : 0); g.earned = (g.earned || 0) + pris + (bis ? BIS_PENGAR : 0);
  if (plats <= 3) g.storage.push({ k: 'pokal', v: plats - 1 });
  if (plats <= 3) g.merit?.(klass, plats, { vem: pet.name });   // 🏆 till troféskåpet (js/core/meriter.js)
  if (bis) g.merit?.('bis', 1, { klass, vem: pet.name });
  const u = (pet.utst ||= {});
  u[klass] ||= [0, 0, 0];
  if (plats <= 3) u[klass][plats - 1]++;
  if (bis) u.bis = (u.bis | 0) + 1;
  u.dag = g.day;
  pet.happy = Math.min(100, (+pet.happy || 0) + (plats <= 3 ? 15 : 6));
  S.save();
  const glad = g.glad?.(plats === 1 ? 8 : plats <= 3 ? 5 : 2, $t('Utställningen i Tassbacken'), 'utstallning', 10) || 0;
  g.save();
  return { pris, bis, glad };
}

// ================= bakgrunden =================
// Målas EN gång (BG) med samma pennor som Tassbackens hus och Söderkyrkan (js/tassbacken/hus.js, js/kyrka/kyrka-art.js):
// platta ytor med en ramp på 3–8 toner, ljuset uppifrån vänster, konturer i en mörk varm ton (aldrig svart) och
// markskugga under det som står på golvet. Väggen: puts, takstolar med snedsträvor, tegel med fogar och en sockel.
// Golvet: ekplankor med ändfogar, ådring, kvistar och glans. Ringen: vit kant med framsida, klippt gräs i ränder,
// tuvor och posermärket i kritan. Läktaren: fyra bänkrader i trä med stålgavel och ryggräcke (publiken sitter där).
const KANT = 0x2a1c1e;                                                          // konturen
const PUTS_U = [0xa89a86, 0xc4b8a4, 0xdcd2c0, 0xece4d6, 0xf8f2e6];             // putsen under taket
const TEGEL = [0x5e2a1c, 0x7c3a28, 0x9a4e36, 0xb46446, 0xca7e5c];
const FOG = [0xa49482, 0xc2b4a2, 0xd6cab8];
const GOLV = [0x4e2c16, 0x6e4222, 0x8a562c, 0xa06836, 0xb47a42, 0xc68c50, 0xd6a062, 0xe4b47a];   // ekgolvet (fog → glans)
const GRON = [0x1e4a22, 0x2a6230, 0x387a3a, 0x4a9246, 0x62aa54, 0x82c46a];                       // ringens gräs
const ROD = [0x4e0c14, 0x7a1620, 0xa4222c, 0xc83a3c, 0xe46a5c];
const GULD = [0x7a5a10, 0xa88420, 0xd8b030, 0xf4d458, 0xfff0a8];
const NAVY = [0x0e1c30, 0x14283e, 0x1e3a5a, 0x2a4a6a, 0x3a5e82, 0x5a7ea2];
const GUMMI = [0x22382c, 0x2c4a3a, 0x3a5e4a, 0x4a725a, 0x5e8a6e];               // gummimattan under burarna
const { TRA, ZINK, JARN, VIT } = FARGER;
const { tone, fyll } = PENNOR;
const LAK_SITS = (r) => 40 + r * 13;                                            // läktarens sitsar (översta raden först)
const ellD = (x, y, cx, cy, rx, ry) => Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
function vn(x, y, s, seed) {   // mjukt brus (bara för att välja platta fläckar, aldrig som yta)
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const pal = (a, i) => a[Math.max(0, Math.min(a.length - 1, i))];
// ett tassavtryck målat på golvet (dörren → anmälan → löparen)
function tass(P, x, y, c, ck) {
  P.px(x - 1, y + 1, c); P.px(x + 1, y, c); P.px(x + 3, y + 1, c);               // tårna
  P.rect(x, y + 3, 3, 1, c); P.hl(x, y + 4, 3, ck); P.px(x + 1, y + 5, ck);        // trampdynan
}
// en ram (tavlor och anslag): ljus överkant/vänster, mörk underkant/höger, kontur runt och skugga under
function ram(P, x, y, w, h, R, inner) {
  P.rect(x, y, w, h, inner);
  P.hl(x, y, w, R[3]); P.vl(x, y, h, R[3]); P.hl(x, y + h - 1, w, R[1]); P.vl(x + w - 1, y + 1, h - 1, R[1]);
  P.hl(x + 1, y + 1, w - 2, R[2]); P.vl(x + 1, y + 1, h - 2, R[2]); P.hl(x + 1, y + h - 2, w - 2, R[2]); P.vl(x + w - 2, y + 1, h - 2, R[2]);
  P.box(x - 1, y - 1, w + 2, h + 2, KANT, 0.7);
  P.darken(x + 1, y + h + 1, w, 1, 0.72); P.darken(x + 2, y + h + 2, w - 1, 1, 0.88);
}
let BG = null;
function paintBg() {
  const P = new Pix(W, H);
  // ---- väggen: puts under taket ----
  fyll(P, 0, 0, W - 1, 26, (X, Y) => tone(PUTS_U, 0.76 - Math.max(0, 5 - Y) * 0.07 - (Y > 23 ? 0.12 : 0), X, Y));
  // takstolarna: stående balkar med snedsträvor, och skuggan på putsen till höger
  for (let x = 20; x < W; x += 80) {
    P.darken(x + 5, 0, 2, 27, 0.86);
    for (const d of [-1, 1]) for (let k = 0; k < 7; k++) { const bx = d < 0 ? x - 1 - k : x + 4 + k, by = 19 + k; P.px(bx, by, TRA[d < 0 ? 3 : 2]); P.px(bx, by + 1, TRA[1]); P.px(bx, by + 2, KANT, 0.45); }
    fyll(P, x, 0, x + 3, 26, (X) => TRA[[4, 3, 2, 1][X - x]]);
    P.vl(x - 1, 0, 27, KANT, 0.55); P.vl(x + 4, 0, 27, KANT, 0.7);
    P.rect(x + 1, 22, 2, 2, JARN[3]); P.px(x + 1, 22, JARN[4]);                   // bulten
  }
  // hammarbandet (den liggande balken) med bultar
  [TRA[4], TRA[3], TRA[2], TRA[2], TRA[1]].forEach((c, j) => P.hl(0, 27 + j, W, c));
  P.hl(0, 32, W, KANT, 0.75);
  for (let x = 40; x < W; x += 40) { P.px(x, 29, JARN[4]); P.px(x + 1, 29, JARN[2]); P.px(x, 30, JARN[2]); }
  // teglet: 9×3 med fogar, ljus överkant, mörkare höger nederhörn, några brända stenar
  for (let y = 33; y < 65; y++) for (let x = 0; x < W; x++) {
    const r = Math.floor((y - 33) / 4), ry = (y - 33) % 4, xx = x + (r & 1) * 5, rx = xx % 10;
    let c;
    if (ry === 3) c = FOG[1];
    else if (rx === 9) c = FOG[ry === 0 ? 2 : 0];
    else {
      const h = hash(Math.floor(xx / 10), r, 2), b = h < 0.16 ? 1 : h > 0.88 ? 3 : 2;
      c = TEGEL[ry === 0 ? b + 1 : (ry === 2 && rx >= 6) || rx === 8 ? b - 1 : b];
    }
    P.px(x, y, c);
  }
  P.darken(0, 33, W, 1, 0.7); P.darken(0, 34, W, 1, 0.86);                       // balkens skugga på teglet
  // sockeln längs golvet
  [TRA[4], TRA[3], TRA[3], TRA[2], TRA[1]].forEach((c, j) => P.hl(0, 65 + j, W, c));
  P.hl(0, 64, W, KANT, 0.35);
  for (let x = 30; x < W; x += 64) P.vl(x, 66, 3, TRA[1]);
  // girlangerna: snöre och vimplar med ljus vänsterkant
  const FL = [0xd8343c, 0xf4f1ea, 0x3a7bd5, 0xf0c040, 0x46a35a];
  const gy = (x) => 8 + Math.round(Math.sin(x / 40) * 3 + 3);
  for (let x = 0; x < W; x++) P.px(x, gy(x) - 1, 0x6a5a4a);
  for (let x = 0; x < W; x += 6) {
    const y = gy(x), c = FL[(x / 6) % FL.length | 0], lj = mix(c, 0xfff8ec, 0.4), mo = mul(c, 0.7);
    P.hl(x, y, 5, c); P.px(x, y, lj); P.px(x + 1, y, lj); P.px(x + 4, y, mo);
    P.hl(x + 1, y + 1, 3, c); P.px(x + 1, y + 1, lj); P.px(x + 3, y + 1, mo);
    P.px(x + 2, y + 2, mo); P.px(x + 2, y + 3, KANT, 0.18);
  }
  // ---- dörren UT: karm i trä, två dörrblad med glas, speglar och handtag ----
  fyll(P, DOOR.x0 - 3, 18, DOOR.x1 + 2, WALL_Y - 1, (X, Y) => tone(TRA, X < DOOR.x0 - 1 ? 0.86 : X > DOOR.x1 ? 0.3 : Y < 20 ? 0.9 : 0.6, X, Y));
  P.box(DOOR.x0 - 4, 17, DOOR.x1 - DOOR.x0 + 8, WALL_Y - 17, KANT, 0.85);
  for (const [a, b] of [[DOOR.x0, DOOR.x0 + 15], [DOOR.x0 + 17, DOOR.x1 - 1]]) {
    fyll(P, a, 20, b, WALL_Y - 2, (X) => (X === a ? NAVY[4] : X === b ? NAVY[1] : NAVY[3]));
    fyll(P, a + 3, 37, b - 3, 42, (X, Y) => (Y === 37 || X === a + 3 ? 0x26364e : X + (Y - 37) === a + 6 || X + (Y - 37) === a + 7 ? 0xcce2f4 : 0x5a7ca4));   // glaset
    P.box(a + 3, 46, b - a - 5, 18, NAVY[1]); P.hl(a + 4, 63, b - a - 7, NAVY[5]); P.vl(b - 3, 47, 16, NAVY[5]);   // spegeln (insänkt)
  }
  P.vl(DOOR.x0 + 16, 20, WALL_Y - 22, KANT);
  P.rect(DOOR.x0 + 13, 50, 2, 3, GULD[2]); P.px(DOOR.x0 + 13, 50, GULD[4]); P.rect(DOOR.x0 + 18, 50, 2, 3, GULD[1]); P.px(DOOR.x0 + 18, 50, GULD[3]);
  P.hl(DOOR.x0 - 3, WALL_Y - 1, DOOR.x1 - DOOR.x0 + 6, VIT[1]);                   // tröskeln
  P.rect(DOOR.x0 + 6, 26, 20, 9, 0x1d2b1f); P.box(DOOR.x0 + 5, 25, 22, 11, KANT); P.hl(DOOR.x0 + 6, 26, 20, 0x2e4a32);
  text(P, SMALL, $t('UT'), DOOR.x0 + 12, 28, 0x6fe08a);
  // skyltarna
  sign(P, $t('ANMÄLAN'), DISK.x + DISK.w / 2, 38, 0x1e3a5a, 0xf8d860);
  sign(P, $t('UTSTÄLLARNA'), BURAR.x0 + 52, 38, 0x1e3a5a, 0xf4f1ea);
  sign(P, $t('UTSTÄLLNINGSHALLEN'), RING.x, 14, 0x1e3a5a, 0xf8d860, true);
  sign(P, $t('PRISBORDET'), PRIS.x + PRIS.w / 2, 38, 0x6a2a3a, 0xf8d860);
  // strålkastarna i takstolarna
  for (const sx of [300, 372, 444]) {
    P.vl(sx, 18, 4, JARN[2]);
    fyll(P, sx - 4, 22, sx + 3, 28, (X, Y) => (Y === 22 ? JARN[4] : X < sx - 2 ? JARN[3] : X > sx + 1 ? JARN[1] : JARN[2]));
    P.box(sx - 5, 21, 10, 9, KANT, 0.7);
    P.rect(sx - 3, 29, 6, 2, 0xfff0a0); P.hl(sx - 2, 29, 3, 0xfffbe0);
  }
  anslagstavla(P, 60, 8, 64, 26, 5); vaggklocka(P, 134, 18, 6);
  // rosettväggen (guldram) och resultattavlan (stålram)
  ram(P, 254, 34, 72, 32, GULD, NAVY[2]); P.hl(256, 36, 68, NAVY[3]);
  [[0xf0c030, 0xfff0a0], [0xc8ccd4, 0xf4f6f8], [0xc06a2a, 0xe8a060], [0xd8343c, 0xf07a7a], [0x3a7bd5, 0x8ab8f0], [0x46a35a, 0x9ad87a]].forEach(([c, l], i) => { const rx = 262 + (i % 3) * 22, ry = 40 + Math.floor(i / 3) * 14; for (let a = 0; a < 12; a++) P.px(Math.round(rx + Math.cos(a / 12 * 6.283) * 4), Math.round(ry + Math.sin(a / 12 * 6.283) * 4), a % 2 ? c : l); P.rect(rx - 1, ry - 1, 3, 3, l); P.px(rx, ry, c); P.rect(rx - 2, ry + 4, 2, 5, c); P.rect(rx + 1, ry + 4, 2, 5, c); P.px(rx - 2, ry + 8, mul(c, 0.7)); P.px(rx + 2, ry + 8, mul(c, 0.7)); });
  ram(P, 340, 42, 64, 24, ZINK, 0x14283e);
  for (let i = 0; i < 3; i++) { P.rect(344, 46 + i * 6, 3, 3, [0xf0c030, 0xc8ccd4, 0xc06a2a][i]); for (let k = 0; k < 6; k++) P.px(350 + k * 3, 47 + i * 6, k < 4 - i ? 0xf8d860 : 0x3a5a7a); P.rect(390, 46 + i * 6, 10, 3, 0x3a5a7a); for (let k = 0; k < 2; k++) P.px(392 + k * 4, 47 + i * 6, 0xf8d860); }
  topptavla(P);
  for (let i = 0; i < 4; i++) tavla(P, 496 + i * 14, 50, 12, 12, ['katt', 'hund', 'kanin', 'hjarta'][i], [0xf4c8d0, 0xc8d4f4, 0xf8e4a0, 0xf4f1ea][i], [0xc8a040, 0xe0c060, 0xf0d880, 0xf8e8a0, 0xfff4c0]);
  brandslackare(P, 52, 66); eluttag(P, 250, 62); eluttag(P, 556, 62);

  // ---- golvet: ekplankor 6 px höga med ändfogar, ådring, kvistar och glans ----
  for (let y = WALL_Y; y < H; y++) {
    const row = ((y - WALL_Y) / 6) | 0, k = (y - WALL_Y) % 6, off = (hash(row, 1, 7) * 50) | 0;
    for (let x = 0; x < W; x++) {
      const xo = x + off, pi = (xo / 50) | 0, e = xo % 50, hb = hash(pi, row, 9), b = hb < 0.18 ? 3 : hb < 0.8 ? 4 : 5;
      const g1 = 1 + ((hash(pi, row, 71) * 3) | 0), g2 = g1 + 2;
      let i = b;
      if (k === 5) i = 1;
      else if (e === 0) i = 2;
      else {
        if (k === 0 || e === 1) i = b + 1;
        else if (k === g1 && vn(x, row * 5, 8, 70) > 0.4) i = b - 1;
        else if (k === g2 && vn(x + 17, row * 5, 13, 72) > 0.62) i = b - 1;
        if (((x - y * 2) % 96 + 96) % 96 < 7 && y > WALL_Y + 6) i++;                 // glansen
      }
      if (y - WALL_Y < 2) i -= 2; else if (y - WALL_Y < 5) i -= 1;                     // väggens skugga
      P.px(x, y, pal(GOLV, i));
    }
    // kvistarna
    if (k === 2) for (let pi = 0; pi < 15; pi++) if (hash(pi, row, 73) < 0.22) {
      const kx = pi * 50 - off + 10 + ((hash(pi, row, 74) * 30) | 0), hb = hash(pi, row, 9), b = hb < 0.18 ? 3 : hb < 0.8 ? 4 : 5;
      P.px(kx, y, GOLV[b - 2]); P.px(kx + 1, y, GOLV[b - 2]); P.px(kx - 1, y, GOLV[b - 1]); P.px(kx + 2, y, GOLV[b - 1]); P.px(kx, y - 1, GOLV[b - 1]); P.px(kx + 1, y + 1, GOLV[b + 1]);
    }
  }
  // dörrmattan
  fyll(P, DOOR.x0 - 4, 74, DOOR.x1 + 3, 83, (X, Y) => (Y === 74 || X === DOOR.x0 - 4 ? NAVY[3] : Y === 83 || X === DOOR.x1 + 3 ? NAVY[0] : (Y & 1) ? NAVY[1] : NAVY[2]));
  P.darken(DOOR.x0 - 3, 84, DOOR.x1 - DOOR.x0 + 8, 1, 0.75);
  tass(P, (DOOR.x0 + DOOR.x1) / 2 - 1, 76, GULD[3], GULD[1]);
  // gummimattan där burarna står, och domarnas matta
  fyll(P, BURAR.x0 - 4, 88, BURAR.x0 + BURAR.n * BURAR.w + 2, 103, (X, Y) => (Y === 88 || X === BURAR.x0 - 4 ? GUMMI[4] : Y === 103 || X === BURAR.x0 + BURAR.n * BURAR.w + 2 ? GUMMI[0] : (X + Y) % 3 === 0 ? GUMMI[1] : GUMMI[2]));
  P.darken(BURAR.x0 - 3, 104, BURAR.n * BURAR.w + 6, 1, 0.72);
  fyll(P, DOMARBORD.x - 8, 80, DOMARBORD.x + DOMARBORD.w + 8, 104, (X, Y) => {
    const e = Math.min(X - DOMARBORD.x + 8, DOMARBORD.x + DOMARBORD.w + 8 - X, Y - 80, 104 - Y);
    return e === 0 ? NAVY[0] : e === 1 ? (Y === 81 || X === DOMARBORD.x - 7 ? GULD[3] : GULD[1]) : e === 2 ? NAVY[1] : NAVY[(X - Y) % 6 === 0 ? 2 : 3];
  });
  P.darken(DOMARBORD.x - 7, 105, DOMARBORD.w + 16, 1, 0.72);
  // markskuggan under borden (de ritas varje bildruta ovanpå)
  P.darken(DISK.x + 2, DISK.y + DISK.h, DISK.w, 1, 0.62); P.darken(DISK.x + 3, DISK.y + DISK.h + 1, DISK.w - 1, 1, 0.8); P.darken(DISK.x + 4, DISK.y + DISK.h + 2, DISK.w - 3, 1, 0.9);
  P.darken(DOMARBORD.x + 2, DOMARBORD.y + 12, DOMARBORD.w, 1, 0.62); P.darken(DOMARBORD.x + 3, DOMARBORD.y + 13, DOMARBORD.w - 1, 1, 0.8);
  P.darken(PRIS.x + 2, PRIS.y + 12, PRIS.w, 1, 0.62); P.darken(PRIS.x + 3, PRIS.y + 13, PRIS.w - 1, 1, 0.8);

  // ---- ringen: markskugga, vit kant med framsida, klippt gräs i ränder ----
  const { x: cx, y: cy, rx, ry } = RING, rxi = rx - 4, ryi = ry - 3;
  for (let y = cy - ry - 2; y <= cy + ry + 7; y++) for (let x = cx - rx - 2; x <= cx + rx + 6; x++) {
    const d = ellD(x, y, cx, cy, rx, ry);
    if (d <= 1) {
      const di = ellD(x, y, cx, cy, rxi, ryi);
      if (di > 1) {                                                                       // kantens ovansida
        const ut = ellD(x - 1, y - 1, cx, cy, rx, ry) > 1 || ellD(x + 1, y + 1, cx, cy, rx, ry) > 1;
        const inn = ellD(x - 1, y - 1, cx, cy, rxi, ryi) <= 1 || ellD(x + 1, y + 1, cx, cy, rxi, ryi) <= 1;
        const tl = (x - cx) / rx + (y - cy) / ry < 0;                                     // uppe till vänster
        P.px(x, y, ut ? (tl ? VIT[4] : VIT[1]) : inn ? (tl ? VIT[1] : VIT[4]) : VIT[3]);
      } else {                                                                            // gräset
        let i = 2 + (Math.floor((x - y * 1.5 + 600) / 12) & 1);
        const n = vn(x, y, 9, 90);
        if (n < 0.2) i--; else if (n > 0.86) i++;
        if (ellD(x - 2, y - 2, cx, cy, rxi, ryi) > 1) i -= 2;                             // kantens skugga
        else if (ellD(x - 3, y - 3, cx, cy, rxi, ryi) > 1) i -= 1;
        P.px(x, y, pal(GRON, i));
      }
    } else if (ellD(x, y - 2, cx, cy, rx, ry) <= 1) {                                    // kantens framsida
      P.px(x, y, ellD(x, y - 1, cx, cy, rx, ry) > 1 ? mul(VIT[0], 0.8) : x < cx - rx * 0.4 ? VIT[2] : VIT[1]);
    } else if (ellD(x - 3, y - 4, cx, cy, rx, ry) <= 1) P.darken(x, y, 1, 1, ellD(x - 2, y - 3, cx, cy, rx, ry) <= 1 ? 0.66 : 0.82);   // markskuggan
  }
  // tuvor i gräset och posermärket i kritan
  for (let k = 0; k < 90; k++) {
    const x = cx - rxi + ((hash(k, 1, 60) * rxi * 2) | 0), y = cy - ryi + ((hash(k, 2, 60) * ryi * 2) | 0);
    if (ellD(x, y, cx, cy, rxi - 4, ryi - 3) > 1) continue;
    P.px(x, y, GRON[1]); P.px(x, y - 1, GRON[3]); P.px(x - 1, y - 1, GRON[5]);
    if (hash(k, 3, 60) > 0.5) { P.px(x + 1, y - 2, GRON[4]); P.px(x + 1, y - 1, GRON[2]); }
  }
  for (let a = 0; a < 40; a++) { if (a % 5 === 4) continue; const an = a / 40 * Math.PI * 2; P.px(Math.round(cx + Math.cos(an) * 12), Math.round(cy + 3 + Math.sin(an) * 4), Math.sin(an) < 0 ? 0xe8eee0 : 0xd0dcc8); }
  P.hl(cx - 2, cy + 3, 5, 0xe8eee0); P.vl(cx, cy + 1, 5, 0xe8eee0);

  // ---- löparen från dörren till ringen: guldkant, rutmönster, fransar och skugga ----
  const L0 = 50, L1 = RING.x - RING.rx + 4, Y0 = 150, Y1 = 161;
  P.darken(L0 + 1, Y1 + 1, L1 - L0, 1, 0.66); P.darken(L0 + 2, Y1 + 2, L1 - L0 - 1, 1, 0.84);
  fyll(P, L0, Y0, L1, Y1, (X, Y) => {
    const e = Math.min(X - L0, L1 - X, Y - Y0, Y1 - Y);
    if (e === 0) return ROD[0];
    if (e === 1) return Y === Y0 + 1 ? GULD[4] : GULD[2];
    if (e === 2) return ROD[1];
    const m = Math.abs(((X - L0) % 14) - 7) + Math.abs(Y - (Y0 + Y1) / 2 + 0.5);   // en rad små romber i guld längs mitten
    if (m <= 1.5) return m < 1 ? GULD[3] : GULD[1];
    return Y < Y0 + 5 ? ROD[4] : Y > Y1 - 4 ? ROD[2] : ROD[3];
  });
  for (let y = Y0 + 1; y < Y1; y += 2) { P.px(L0 - 1, y, VIT[3]); P.px(L0 - 2, y, VIT[2]); }
  P.darken(L1 - 1, Y0, 2, Y1 - Y0 + 1, 0.8);                                             // mattan viker sig över ringkanten
  // tassavtrycken: från dörrmattan ner till löparen
  [[24, 92], [34, 100], [24, 110], [34, 118], [24, 126], [34, 134], [26, 142]].forEach(([x, y]) => tass(P, x, y, GULD[3], GULD[1]));
  // konfetti på golvet (två pixlar, ljus och mörk ton)
  for (let k = 0; k < 30; k++) { const x = 70 + ((hash(k, 1, 31) * 500) | 0), y = 172 + ((hash(k, 2, 31) * 38) | 0), c = [0xd8343c, 0xf0c030, 0x3a7bd5, 0xf4f1ea][k % 4]; if (ellD(x, y, cx, cy, rx + 2, ry + 4) <= 1) continue; P.px(x, y, c); P.px(x + (k & 1 ? 1 : 0), y + (k & 1 ? 0 : 1), mul(c, 0.7)); }

  // ---- läktaren: ryggräcke, fyra bänkrader i ek och en stålgavel ----
  const LX0 = LAKTARE.x0, LX1 = LAKTARE.x1, LW = LX1 - LX0;
  P.darken(LX0 - 2, 92, LW + 2, 1, 0.58); P.darken(LX0 - 1, 93, LW + 1, 1, 0.72); P.darken(LX0, 94, LW, 1, 0.86);   // markskuggan
  P.hl(LX0, 30, LW, ZINK[4]); P.hl(LX0, 31, LW, ZINK[2]); P.hl(LX0, 32, LW, KANT, 0.5);
  P.hl(LX0, 35, LW, ZINK[3]); P.hl(LX0, 36, LW, ZINK[1]);
  for (let x = LX0 + 4; x < LX1; x += 12) { P.vl(x, 32, 8, ZINK[3]); P.vl(x + 1, 32, 8, ZINK[1]); }
  for (let r = 0; r < 4; r++) {
    const S = LAK_SITS(r);
    fyll(P, LX0, S, LX1 - 1, S + 3, (X, Y) => {
      const k = Y - S, s = (X - LX0 + r * 7) % 24;
      if (s === 0) return TRA[1];
      if (k === 0) return TRA[4];
      if (k === 3) return TRA[2];
      return k === 1 + (hash((X + r * 7) / 24 | 0, r, 50) * 2 | 0) && vn(X, r * 9, 6, 51) > 0.5 ? TRA[2] : TRA[3];   // ådringen
    });
    P.hl(LX0, S + 4, LW, KANT, 0.6);
    fyll(P, LX0, S + 5, LX1 - 1, S + 12, (X, Y) => {
      const k = Y - S - 5, v = (X - LX0) % 8;
      if (k < 2) return k === 0 ? TRA[0] : TRA[1];                                         // sitsens skugga
      return v === 0 ? TRA[0] : v === 1 ? TRA[2] : TRA[1];
    });
    for (let x = LX0 + 11; x < LX1 - 4; x += 24) { P.vl(x, S + 5, 8, ZINK[3]); P.vl(x + 1, S + 5, 8, ZINK[1]); P.px(x, S + 7, ZINK[4]); P.px(x, S + 10, ZINK[4]); }
  }
  // stålgaveln till vänster (ljus mot fönstret)
  fyll(P, LX0 - 4, 30, LX0 - 1, 91, (X) => ZINK[[4, 3, 2, 1][X - LX0 + 4]]);
  P.vl(LX0 - 5, 30, 62, KANT, 0.8); P.hl(LX0 - 5, 29, 5, KANT, 0.6);
  for (let r = 0; r < 4; r++) { const S = LAK_SITS(r); P.rect(LX0 - 3, S + 1, 2, 2, ZINK[0]); P.px(LX0 - 3, S + 1, ZINK[4]); }
  P.box(0, 0, W, H, 0x0e0d12);
  return P.flush();
}
// 🏆 tavlan med veckans topplista: träram, guldband med rubriken och en mörkblå tavla (raderna ritas varje bildruta)
function topptavla(P) {
  const { x, y, w, h } = TOPP;
  ram(P, x, y, w, h, TRA, NAVY[1]);
  // tavlan: mörkblå med svaga radlinjer och lite ljus i övre vänstra hörnet
  fyll(P, x + 2, y + 10, x + w - 3, y + h - 3, (X, Y) => ((Y - y - 10) % 7 === 6 ? NAVY[0] : X - x + (Y - y) < 18 && (X + Y) % 2 ? NAVY[2] : NAVY[1]));
  // guldbandet med rubriken
  fyll(P, x + 2, y + 2, x + w - 3, y + 9, (X, Y) => (Y === y + 2 ? GULD[4] : Y === y + 9 ? GULD[0] : X === x + 2 ? GULD[3] : X === x + w - 3 ? GULD[1] : GULD[2]));
  let lbl = $t('VECKANS TOPP 10');
  if (textW(SMALL, lbl) > w - 8) lbl = $t('TOPP 10');
  const tw = textW(SMALL, lbl), tx = Math.round(x + w / 2 - tw / 2);
  text(P, SMALL, lbl, tx, y + 4, 0x3a2408);
  // små pokaler på båda sidor om rubriken när det finns plats
  if (tx - (x + 3) >= 8) for (const px of [x + 4, x + w - 9]) {
    P.hl(px, y + 3, 5, GULD[4]); P.rect(px + 1, y + 4, 3, 2, 0xfff8ec); P.px(px + 3, y + 4, GULD[3]); P.px(px, y + 4, GULD[0]); P.px(px + 4, y + 4, GULD[0]);
    P.px(px + 2, y + 6, GULD[0]); P.hl(px + 1, y + 7, 3, GULD[0]);
  }
  // mässingsskruvarna i hörnen
  for (const [sx, sy] of [[x + 1, y + 1], [x + w - 2, y + 1], [x + 1, y + h - 2], [x + w - 2, y + h - 2]]) { P.px(sx, sy, GULD[3]); }
}
function sign(P, lbl, cx, y, bg, fg, big = false) {
  const F = big ? BIG : SMALL, tw = textW(F, lbl), w = tw + 10, x0 = Math.round(cx - w / 2), h = F.h + 5;
  const lj = mix(bg, 0xffffff, 0.35), mo = mul(bg, 0.62);
  if (big) for (const kx of [x0 + 6, x0 + w - 7]) for (let yy = 0; yy < y; yy++) P.px(kx, yy, yy % 3 === 2 ? JARN[1] : JARN[3]);   // kedjorna i taket
  P.rect(x0, y, w, h, bg); P.hl(x0 + 1, y + 1, w - 2, mix(bg, 0xffffff, 0.14));
  P.hl(x0, y, w, lj); P.vl(x0, y, h, lj); P.hl(x0, y + h - 1, w, mo); P.vl(x0 + w - 1, y + 1, h - 1, mo);
  P.box(x0 - 1, y - 1, w + 2, h + 2, KANT, 0.75);
  P.darken(x0 + 1, y + h + 1, w, 1, 0.7); P.darken(x0 + 2, y + h + 2, w - 1, 1, 0.88);
  text(P, F, lbl, x0 + 5, y + 3, fg);
}

// ================= scenen =================
export function makeUtstallning(A, opts = {}) {
  const g = A.game, S = petStore();
  if (!BG) BG = paintBg();
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: opts.fran === 'hopp' ? [DISK.x + DISK.w / 2, DISK.y + DISK.h + 12] : [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  walker.setObstacles([
    [DISK.x, DISK.y, DISK.x + DISK.w, DISK.y + DISK.h],
    [BURAR.x0, BURAR.y - 6, BURAR.x0 + BURAR.n * BURAR.w, BURAR.y + 2],
    [DOMARBORD.x, DOMARBORD.y, DOMARBORD.x + DOMARBORD.w, DOMARBORD.y + 12],
    [PRIS.x, PRIS.y, PRIS.x + PRIS.w, PRIS.y + 12],
    [LAKTARE.x0, WALL_Y, LAKTARE.x1, WALL_Y + 22],
    [544, 108, 560, 118], [126, 118, 138, 128], [292, 190, 308, 200], [246, 196, 274, 208],   // palmen, vattenautomaten, fotografen, de som står och tittar
  ]);
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, lockedCam = null, sayIdx = 0, greeted = false;
  const talk = createSpeech();
  const gSay = (s, secs = 4) => talk.say(s, () => ({ x: DISK.x + 30, y: DISK.y - 30 }), secs, { voice: GUNILLA });
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };
  utstHall(A);   // 🏆 veckans topplista och förra veckans pokal
  const egna = () => (S.pets || []).filter((p) => p && p.species);
  // publiken sitter på läktarens bänkrader (fötterna framför sättet, rumpan på sitsen), några platser står tomma
  const publik = [];
  for (let r = 0; r < 4; r++) for (let x = LAKTARE.x0 + 9 + (r & 1) * 7; x <= LAKTARE.x1 - 8; x += 15) {
    if (hash(x, r, 57) < 0.4) continue;
    const i = publik.length; let n = 0;
    publik.push({ look: makeLook(() => hash(i, n++, 41)), x, y: LAK_SITS(r) + 8 });
  }
  // 📸 fotografen vid ringen (blixtar då och då) och två som står och tittar
  const FOTOGRAF = makeLook(() => hash(9, 3, 41)), STAENDE = [{ look: makeLook(() => hash(10, 3, 41)), x: 252, y: 206 }, { look: { ...makeLook(() => hash(11, 3, 41)), kid: true }, x: 268, y: 208 }];
  const burdjur = (klass) => RIVALER[klass === 'kanin' ? 'katt' : klass].slice(0, 4).map(([namn, ras], i) => ({ id: `rv-${klass}-${i}`, name: namn, species: klass === 'kanin' ? 'katt' : klass, breed: ras, sex: i % 2 ? 'hona' : 'hane', stage: 'vuxen', seed: `rv${i}`, ...(i === 1 ? { frisyr: { s: 'rosett', f: 'rosa' } } : i === 3 ? { frisyr: { s: 'fluff', f: 'natur' } } : {}) }));
  let dagensKlass = KLASSER[g.day % 2].id;    // burarna: katter eller hundar varannan dag
  const iBurar = () => burdjur(dagensKlass);

  // ---------- utställningen i ringen ----------
  let show = null;   // { pet, klass, fas, ft, varv, pose: [..], visare, resultat }
  const tavlade = (p) => p.utst?.dag === g.day;
  function anmalan() {
    if (show) return;
    const djur = egna();
    play('click');
    if (!djur.length) { gSay($t('Du har inget djur att ställa ut! Djuraffären i stan har katter, hundar och kaniner.'), 4); return; }
    const emo = { katt: '🐈', hund: '🐕', kanin: '🐇' };
    const ros = (p) => { const u = p.utst || {}, s = ['katt', 'hund', 'kanin'].map((k) => u[k]).filter(Boolean).reduce((a, r) => [a[0] + r[0], a[1] + r[1], a[2] + r[2]], [0, 0, 0]); return s.some(Boolean) || u.bis ? ` · 🥇${s[0]} 🥈${s[1]} 🥉${s[2]}${u.bis ? ` · 🏆 BIS ${u.bis}` : ''}` : ''; };
    const rader = djur.map((p) => {
      const K = KLASSER.find((k) => k.id === p.species), fr = p.frisyr ? frisyrById(p.frisyr.s) : null, klar = tavlade(p);
      return `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">${emo[p.species] || '🐾'}</span><span class="nm"><b>${esc(p.name)}</b> – ${esc(K?.namn || '')}<br><small class="sp">${fr ? `${fr.icon} ${esc(fr.namn)}` : $t('ingen frisyr')}${ros(p)}</small></span><button class="btn btn-small btn-go" data-anmal="${esc(p.id)}" ${klar || g.money < ANMALAN ? 'disabled' : ''}>${klar ? $t('Tävlat i dag') : $t`Anmäl · ${fmt(ANMALAN)}`}</button></div>`;
    }).join('');
    const dlg = openModal($t('🏆 Anmälan – utställningen'), `<p style="font-size:var(--f2);margin-top:0">${$t('Katter och hundar visas i ringen – gå ett varv och posera när domarna tittar. Kaniner tävlar i hoppning. Varje djur får tävla en gång om dagen.')}</p><div class="plist">${rader}</div>
      <p style="font-size:var(--f2);margin-bottom:0">${$t`🥇 ${fmt(PRISPENGAR[0])} + guldpokal · 🥈 ${fmt(PRISPENGAR[1])} + silverpokal · 🥉 ${fmt(PRISPENGAR[2])} + bronspokal`}<br>${$t`💰 Du har <b>${fmt(g.money)}</b>`}</p>`, [{ label: $t('Inte nu'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-anmal]').forEach((b) => (b.onclick = () => {
      const p = djur.find((q) => q.id === b.dataset.anmal);
      if (!p || tavlade(p)) return;
      if (g.money < ANMALAN) { toast($t('Du har inte råd med anmälan.'), 'bad'); return; }
      g.money -= ANMALAN; g.save(); closeModal(); play('coin');
      if (p.species === 'kanin') { gSay($t`${p.name} hoppar! Lycka till på banan!`, 2); setTimeout(() => A.go('kaninhopp', { petId: p.id, onDone: (res) => efterHopp(A, p.id, res) }), 700); return; }
      starta(p);
    }));
  }
  function starta(p) {
    dagensKlass = p.species;
    show = { pet: p, klass: p.species, fas: 'in', ft: 0, varv: 0, pose: [], visare: 0, forsok: 0, svar: null };
    walker.stop(); walker.px = RING.x - RING.rx - 6; walker.py = RING.y + 2;
    lockedCam = Math.max(0, Math.min(W - VW, RING.x - VW / 2));
    gSay($t`Nästa utställare: ${p.name}! Gå ett varv i ringen.`, 3);
  }
  const ringPos = (u) => ({ x: RING.x - Math.cos(u * Math.PI * 2) * (RING.rx - 14), y: RING.y + Math.sin(u * Math.PI * 2) * (RING.ry - 8) });
  function poseKlick() {
    if (!show || show.fas !== 'pose' || show.svar) return;
    const v = Math.abs(Math.sin(show.visare)), bra = v < 0.14, ok = v < 0.4;
    show.pose.push(bra ? 2 : ok ? 1 : 0);
    show.svar = { txt: bra ? $t('PERFEKT POSE!') : ok ? $t('BRA!') : $t('MISS'), c: bra ? '#7ee07e' : ok ? '#ffd23f' : '#ff9a7a', t: 0 };
    play(bra ? 'ok' : ok ? 'click' : 'fel');
  }
  function bedom() {
    const p = show.pet, perfekta = show.pose.filter((x) => x === 2).length + (show.pose.filter((x) => x === 1).length >= 2 ? 1 : 0);
    const mitt = showPoang(p, g.day, perfekta, hash(g.day, p.id.length, 3));
    const alla = [...rivalPoang(show.klass, g.day).map((r) => ({ ...r })), { namn: p.name, tot: mitt.tot, du: true }].sort((a, b) => b.tot - a.tot);
    const plats = alla.findIndex((x) => x.du) + 1;
    show.resultat = { mitt, alla, plats };
    show.kort = [0, 1, 2].map((i) => Math.max(1, Math.min(10, Math.round(mitt.tot / 10 + (hash(i, g.day, 9) - 0.5) * 1.6))));
  }
  function avsluta() {
    const R = show.resultat, p = show.pet;
    const b = belona(g, S, p, show.klass, R.plats, R.mitt.tot);
    b.vecka = utstResultat(A, p, R.mitt.tot, S);   // 🏆 veckans djurutställning
    visaResultat(p.name, KLASSER.find((k) => k.id === show.klass), R.plats, R.alla.map((x) => `${x.du ? `<b>${esc(x.namn)}</b>` : esc(x.namn)}`), R.alla.map((x) => $t`${x.tot} p`), b, R.mitt);
    show = null; lockedCam = null;
  }

  // ---------- platserna ----------
  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 18, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.tassFran = { hall: true }; A.go('tassbacken'); } },
    { id: 'anmalan', r: [DISK.x, DISK.y - 30, DISK.x + DISK.w, DISK.y + DISK.h], go: [DISK.x + DISK.w / 2, DISK.y + DISK.h + 10], label: $t('ANMÄLAN – STÄLL UT DITT DJUR'), act: anmalan },
    { id: 'gunilla', r: [DISK.x + 18, DISK.y - 34, DISK.x + 42, DISK.y], go: [DISK.x + DISK.w / 2, DISK.y + DISK.h + 10], label: $t('GUNILLA'), act: () => gSay(GUNILLA_SAY[sayIdx++ % GUNILLA_SAY.length]) },
    { id: 'burar', r: [BURAR.x0, BURAR.y - 52, BURAR.x0 + BURAR.n * BURAR.w, BURAR.y], go: [BURAR.x0 + 52, BURAR.y + 12], label: $t('DE ANDRA UTSTÄLLARNA'), act: () => { const d = iBurar()[Math.floor(Math.random() * 4)]; talk.say(d.species === 'hund' ? $t('VOFF!') : $t('Mjau!'), () => ({ x: BURAR.x0 + 52, y: BURAR.y - 50 }), 2, { animal: true, silent: true }); toast($t`🏆 ${d.name} tävlar också i dag. Slå ${d.name} om du kan!`); } },
    { id: 'domare', r: [DOMARBORD.x, DOMARBORD.y - 30, DOMARBORD.x + DOMARBORD.w, DOMARBORD.y + 12], go: [DOMARBORD.x + 40, DOMARBORD.y + 22], label: $t('DOMARNA'), act: () => talk.say($t('Vi bedömer pälsen, hälsan, samarbetet och posen. Lycka till!'), () => ({ x: DOMARBORD.x + 40, y: DOMARBORD.y - 30 }), 3.5, { voice: DOMARE[1] }) },
    { id: 'pris', r: [PRIS.x, PRIS.y - 24, PRIS.x + PRIS.w, PRIS.y + 12], go: [PRIS.x + PRIS.w / 2, PRIS.y + 22], label: $t('PRISBORDET'), act: () => toast($t`🏆 Ettan får ${fmt(PRISPENGAR[0])} och en guldpokal, tvåan ${fmt(PRISPENGAR[1])} och silver, trean ${fmt(PRISPENGAR[2])} och brons. Pokalerna ställer du ut hemma!`, 'wrap') },
    { id: 'topplista', r: [TOPP.x, TOPP.y - 4, TOPP.x + TOPP.w, TOPP.y + TOPP.h + 2], go: [TOPP.x + TOPP.w / 2, WALL_Y + 14], label: $t('VECKANS TOPPLISTA'), act: () => visaTopplista(A) },
    { id: 'laktare', r: [LAKTARE.x0, 30, LAKTARE.x1, WALL_Y + 22], go: [LAKTARE.x0 + 30, WALL_Y + 30], label: $t('LÄKTAREN'), act: () => { play('fanfare'); talk.say($t('HEJA HEJA! 👏'), () => ({ x: LAKTARE.x0 + 36, y: 20 }), 2); } },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    if (show) return null;
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };

  // ---------- ritning ----------
  const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  function drawDisk(ctx) {
    drawPerson(ctx, DISK.x + 30, DISK.y + 12, GUNILLA, 'down', Math.sin(t * 1.6) > 0.93 ? 4 : 0);
    const d = DISK;
    // disken: guldlist överst, marinblå front med tre speglar (ljus uppifrån vänster) och mörk kontur
    R(ctx, d.x - 1, d.y + 5, d.w + 2, d.h - 4, '#2a1c1e'); R(ctx, d.x, d.y + 6, d.w, d.h - 7, '#1e3a5a');
    R(ctx, d.x, d.y + 6, d.w, 1, '#fff0a8'); R(ctx, d.x, d.y + 7, d.w, 1, '#d8b030'); R(ctx, d.x, d.y + 8, d.w, 1, '#a88420');
    R(ctx, d.x, d.y + 9, 1, d.h - 10, '#3a5e82'); R(ctx, d.x + d.w - 1, d.y + 9, 1, d.h - 10, '#14283e'); R(ctx, d.x, d.y + d.h - 2, d.w, 1, '#0e1c30');
    for (let k = 0; k < 3; k++) { const px = d.x + 4 + k * 20, pw = 18, py = d.y + 12, ph = d.h - 17; R(ctx, px, py, pw, ph, '#22426a'); R(ctx, px, py, pw, 1, '#14283e'); R(ctx, px, py, 1, ph, '#14283e'); R(ctx, px, py + ph, pw + 1, 1, '#3a5e82'); R(ctx, px + pw, py, 1, ph, '#3a5e82'); }
    R(ctx, d.x + 31, d.y + 15, 3, 2, '#d8b030'); R(ctx, d.x + 30, d.y + 13, 1, 1, '#d8b030'); R(ctx, d.x + 32, d.y + 12, 1, 1, '#d8b030'); R(ctx, d.x + 34, d.y + 13, 1, 1, '#d8b030');   // tassen
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(d.x + 6, d.y + 2, 14, 5); ctx.fillStyle = '#8a929c'; for (let k = 0; k < 3; k++) ctx.fillRect(d.x + 7, d.y + 3 + k, 12, 1);   // anmälningslistan
    for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#3a7bd5', '#d8343c', '#f0c040'][k]; ctx.fillRect(d.x + 44 + k * 6, d.y + 1, 4, 4); ctx.fillRect(d.x + 45 + k * 6, d.y + 5, 2, 3); }   // rosetterna
  }
  function drawBurar(ctx) {
    const djur = iBurar();
    for (let i = 0; i < BURAR.n; i++) {
      const x = BURAR.x0 + i * BURAR.w, y = BURAR.y;
      ctx.fillStyle = 'rgba(20,12,30,.25)'; ctx.fillRect(x, y - 1, BURAR.w - 2, 3);
      R(ctx, x - 1, y - 31, BURAR.w, 32, '#2a1c1e');
      R(ctx, x, y - 30, BURAR.w - 2, 2, '#8e98a2'); R(ctx, x, y - 30, BURAR.w - 2, 1, '#d8dee4'); R(ctx, x, y - 2, BURAR.w - 2, 2, '#4a5058');
      R(ctx, x, y - 30, 2, 30, '#b4bcc4'); R(ctx, x, y - 30, 1, 30, '#d8dee4'); R(ctx, x + BURAR.w - 4, y - 30, 2, 30, '#6a727c'); R(ctx, x + BURAR.w - 3, y - 30, 1, 30, '#4a5058');
      ctx.fillStyle = ['#f4c4d0', '#c8d4f4', '#f8e4a0', '#b8e0d0'][i]; ctx.fillRect(x + 2, y - 28, BURAR.w - 6, 26);
      ctx.fillStyle = ['#dca0b0', '#a4b4dc', '#e0c478', '#90c4b0'][i]; ctx.fillRect(x + 2, y - 28, BURAR.w - 6, 2); ctx.fillRect(x + 2, y - 7, BURAR.w - 6, 5);   // skuggan uppe och bädden
      drawPet(ctx, x + BURAR.w / 2 - 1, y - 3, djur[i], i % 2 ? 'sit' : 'idle', t, i % 2 ? 'down' : 'right');
      ctx.fillStyle = 'rgba(200,204,212,.8)'; for (let k = x + 4; k < x + BURAR.w - 4; k += 4) ctx.fillRect(k, y - 28, 1, 26);
      ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 4, y - 38, BURAR.w - 10, 6); ctxText(ctx, SMALL, String(i + 1), x + 10, y - 37, '#1e1a24');
    }
  }
  function drawDomare(ctx) {
    DOMARE.forEach((L, i) => drawPerson(ctx, DOMARBORD.x + 14 + i * 26, DOMARBORD.y + 6, L, 'down', show?.fas === 'domare' ? 11 : Math.sin(t * 1.3 + i) > 0.94 ? 4 : 0));
    const d = DOMARBORD;
    // bordet: vit duk överst, guldbård och en marinblå kjol med veck
    R(ctx, d.x - 1, d.y - 1, d.w + 2, 14, '#2a1c1e');
    R(ctx, d.x, d.y, d.w, 1, '#fffaf0'); R(ctx, d.x, d.y + 1, d.w, 1, '#f2eee4'); R(ctx, d.x, d.y + 2, d.w, 1, '#c8c2b4');
    R(ctx, d.x, d.y + 3, d.w, 9, '#1e3a5a'); R(ctx, d.x, d.y + 3, d.w, 1, '#f4d458'); R(ctx, d.x, d.y + 4, d.w, 1, '#a88420');
    for (let k = 4; k < d.w; k += 8) { R(ctx, d.x + k, d.y + 5, 1, 7, '#14283e'); R(ctx, d.x + k + 1, d.y + 5, 1, 7, '#2a4a6a'); }
    R(ctx, d.x, d.y + 5, 1, 7, '#3a5e82'); R(ctx, d.x + d.w - 1, d.y + 5, 1, 7, '#0e1c30');
    ctxText(ctx, SMALL, $t('DOMARE'), d.x + d.w / 2 - textW(SMALL, $t('DOMARE')) / 2, d.y + 5, '#f8d860');
    // poängkorten när domarna visar dem
    if (show?.fas === 'domare' && show.kort) show.kort.forEach((n, i) => { if (show.ft < 0.5 + i * 0.4) return; const x = d.x + 8 + i * 26, y = d.y - 40; ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 1, y - 1, 14, 12); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, 12, 10); ctxText(ctx, SMALL, String(n), x + (n >= 10 ? 1 : 4), y + 3, '#d8343c'); ctx.fillStyle = '#8a929c'; ctx.fillRect(x + 5, y + 10, 2, 6); });
  }
  function drawPris(ctx) {
    const d = PRIS;
    // bordet: guldkant, vinröd duk med ljus vänstersida och fransar; pokalerna med mörk högersida
    R(ctx, d.x - 1, d.y - 1, d.w + 2, 14, '#2a1c1e'); R(ctx, d.x, d.y, d.w, 12, '#6a2a3a');
    R(ctx, d.x, d.y, d.w, 1, '#fff0a8'); R(ctx, d.x, d.y + 1, d.w, 1, '#d8b030');
    R(ctx, d.x, d.y + 2, 1, 10, '#8a3a4a'); R(ctx, d.x + d.w - 1, d.y + 2, 1, 10, '#4a1a28'); R(ctx, d.x, d.y + 10, d.w, 2, '#4a1a28');
    for (let k = 1; k < d.w - 1; k += 3) R(ctx, d.x + k, d.y + 11, 1, 2, '#d8b030');
    for (const [i, c, m, h] of [[0, '#f0c040', '#a88420', 16], [1, '#c8ccd4', '#8a929c', 13], [2, '#c87a3a', '#8a4a20', 11]]) {
      const x = d.x + 8 + i * 16, y = d.y;
      R(ctx, x - 3, y - h, 14, 5, '#2a1c1e'); R(ctx, x - 1, y - h, 10, h - 4, '#2a1c1e'); R(ctx, x, y - 3, 8, 4, '#2a1c1e');   // konturen
      ctx.fillStyle = c; ctx.fillRect(x, y - h, 8, h - 5); ctx.fillRect(x + 2, y - 5, 4, 3); ctx.fillRect(x + 1, y - 2, 6, 2); ctx.fillRect(x - 2, y - h + 1, 2, 4); ctx.fillRect(x + 8, y - h + 1, 2, 4);
      ctx.fillStyle = m; ctx.fillRect(x + 6, y - h + 1, 2, h - 6); ctx.fillRect(x + 4, y - 5, 2, 3); ctx.fillRect(x + 5, y - 2, 2, 2); ctx.fillRect(x + 9, y - h + 1, 1, 4); ctx.fillRect(x, Math.min(y - 6, y - h + 10), 8, 1);   // foten på skålen
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 1, y - h + 1, 1, h - 7);
    }
  }
  function drawRingPosts(ctx, fram) {
    // rep och stolpar runt ringen (bakre halvan före djuren, främre halvan efter)
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, x = RING.x + Math.cos(a) * (RING.rx + 3), y = RING.y + Math.sin(a) * (RING.ry + 3);
      if ((Math.sin(a) > 0) !== fram) continue;
      if (Math.abs(x - (RING.x - RING.rx)) < 8 && Math.abs(y - RING.y) < 8) continue;   // ingången från löparen
      const X = Math.round(x), Y = Math.round(y);
      ctx.fillStyle = 'rgba(30,16,24,.3)'; ctx.fillRect(X - 1, Y, 4, 1);
      R(ctx, X - 1, Y - 12, 1, 12, '#f4d458'); R(ctx, X, Y - 12, 1, 12, '#a88420'); R(ctx, X - 2, Y - 14, 3, 2, '#d8b030'); R(ctx, X - 2, Y - 14, 2, 1, '#fff0a8'); R(ctx, X - 2, Y - 1, 4, 1, '#7a5a10');
      const b = (k + 1) / 16 * Math.PI * 2, x2 = RING.x + Math.cos(b) * (RING.rx + 3), y2 = RING.y + Math.sin(b) * (RING.ry + 3);
      ctx.fillStyle = '#b8283a'; for (let s = 1; s < 8; s++) { const u = s / 8; ctx.fillRect(Math.round(x + (x2 - x) * u), Math.round(y - 9 + (y2 - y) * u + Math.sin(u * Math.PI) * 2), 1, 1); }
    }
  }
  function drawShow(ctx) {
    if (!show) return;
    const p = show.pet;
    let dp;
    if (show.fas === 'varv') { const u = Math.min(1, show.ft / 6); dp = ringPos(u + 0.04); }
    else if (show.fas === 'in') dp = { x: RING.x - RING.rx + 10, y: RING.y + 2 };
    else dp = { x: RING.x, y: RING.y + 2 };
    const anim = show.fas === 'varv' || show.fas === 'in' ? 'walk' : show.fas === 'pose' ? (show.svar && show.pose[show.pose.length - 1] === 2 ? 'happy' : 'sit') : 'happy';
    const dir = show.fas === 'varv' ? (Math.sin((show.ft / 6) * Math.PI * 2 + 0.25) > 0 ? 'left' : 'right') : 'down';
    drawPet(ctx, dp.x, dp.y, p, anim, t, dir);
    if (show.fas === 'klar') for (let k = 0; k < 8; k++) { if (Math.sin(t * 6 + k * 2) < 0.2) continue; const an = t + k; ctx.fillStyle = k % 2 ? '#ffd23f' : '#ffffff'; ctx.fillRect(Math.round(dp.x + Math.cos(an) * 16), Math.round(dp.y - 10 + Math.sin(an) * 10), 2, 2); }
  }
  function drawPoseMeter(ctx, cx) {
    if (!show || show.fas !== 'pose') return;
    const w = 150, x0 = Math.round(cx + VW / 2 - w / 2), y0 = 44;
    const lbl = $t`POSERA! TRYCK NÄR VISAREN ÄR I DET GRÖNA (${show.forsok + 1}/3)`, bw = Math.max(w, textW(SMALL, lbl)) + 12;
    ctx.fillStyle = 'rgba(20,18,26,.9)'; ctx.fillRect(Math.round(cx + VW / 2 - bw / 2), y0 - 16, bw, 34);
    ctxText(ctx, SMALL, lbl, Math.round(cx + VW / 2 - textW(SMALL, lbl) / 2), y0 - 12, '#f4f1ea');
    ctx.fillStyle = '#d8343c'; ctx.fillRect(x0, y0, w, 10); ctx.fillStyle = '#f0c040'; ctx.fillRect(x0 + w * 0.3, y0, w * 0.4, 10); ctx.fillStyle = '#46c85a'; ctx.fillRect(x0 + w * 0.43, y0, w * 0.14, 10);
    const pos = x0 + w / 2 + Math.sin(show.visare) * (w / 2 - 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(pos) - 1, y0 - 3, 3, 16); ctx.fillStyle = '#1e1a24'; ctx.fillRect(Math.round(pos), y0 - 2, 1, 14);
    if (show.svar) { const s = show.svar, tw = textW(BIG, s.txt); ctxText(ctx, BIG, s.txt, Math.round(cx + VW / 2 - tw / 2), y0 + 20 - Math.round(s.t * 6), s.c); }
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(20,26,40,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#f0c040'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView();
      if (show) {
        show.ft += dt;
        if (show.fas === 'in' && show.ft > 1.6) { show.fas = 'varv'; show.ft = 0; play('fanfare'); }
        else if (show.fas === 'varv') { const P0 = ringPos(Math.min(1, show.ft / 6)); walker.px = P0.x; walker.py = P0.y + 4; walker.dir = Math.sin((show.ft / 6) * Math.PI * 2) > 0 ? 'left' : 'right'; if (show.ft > 6) { show.fas = 'pose'; show.ft = 0; walker.px = RING.x - 18; walker.py = RING.y + 6; walker.dir = 'right'; gSay($t('Nu posera! Tryck när visaren är i det gröna.'), 2.5); } }
        else if (show.fas === 'pose') {
          show.visare += dt * (2.4 + show.forsok * 0.7);
          if (show.svar) { show.svar.t += dt; if (show.svar.t > 1.1) { show.svar = null; show.forsok++; if (show.forsok >= 3) { show.fas = 'domare'; show.ft = 0; bedom(); play('slide'); } } }
        } else if (show.fas === 'domare' && show.ft > 2.6) { show.fas = 'klar'; show.ft = 0; play(show.resultat.plats <= 3 ? 'fanfare' : 'ok'); }
        else if (show.fas === 'klar' && show.ft > 1.4) avsluta();
      } else walker.update(dt);
      if (!greeted && t > 0.8 && !opts.fran) { greeted = true; gSay(GUNILLA_SAY[0], 5); sayIdx = 1; }
      const k = lockedCam !== null ? Math.min(1, dt * 4) : Math.min(1, dt * 6);
      cam.x += (camTarget() - cam.x) * k;
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      ritaLampsken(ctx, [300, 372, 444], 32, '255,240,200');
      ritaTavlaRader(ctx, TOPP.x, TOPP.y + 9, TOPP.w, tavlaRader(A), { SMALL, textW, ctxText });   // 🏆 de tre första den här veckan
      const focus = focusSpot();
      // banderollen för dagens klass under takstolarna
      const K = KLASSER.find((k) => k.id === (show?.klass || dagensKlass)), bl = `${K.skylt}`, bw = textW(SMALL, bl) + 12;
      ctx.fillStyle = '#d8343c'; ctx.fillRect(RING.x - bw / 2, 30, bw, 9); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(RING.x - bw / 2, 30, bw, 1); ctxText(ctx, SMALL, bl, RING.x - bw / 2 + 6, 32, '#f4f1ea');
      // (utan markskugga – de sitter; när ringen jublar ställer de sig upp med armarna i luften, annars vinkar någon ibland)
      publik.forEach((p, i) => ctx.drawImage(personSprite(p.look, 'down', show && (show.fas === 'klar' || show.fas === 'varv') ? (Math.floor(t * 4 + i) % 2 ? 10 : 5) : Math.sin(t * 0.9 + i * 1.7) > 0.97 ? 11 : 5), p.x - 12, p.y - 39 - (p.look.kid ? 3 : 0)));
      drawRingPosts(ctx, false);
      // under utställningen går figuren varvet med riktiga steg (walker styrs av scenen, inte av en väg)
      const jag = show ? { fy: walker.py, draw: () => drawPerson(ctx, walker.px, walker.py, A.avatar.look, walker.dir, show.fas === 'varv' ? WALK_SEQ[Math.floor(t * 8.5) % 4] : 0) } : selfDrawable(A, walker, t);
      const list = [...folkDrawables(A, t), jag];
      list.push({ fy: DISK.y + DISK.h, draw: () => drawDisk(ctx) });
      list.push({ fy: BURAR.y, draw: () => drawBurar(ctx) });
      list.push({ fy: DOMARBORD.y + 12, draw: () => drawDomare(ctx) });
      list.push({ fy: PRIS.y + 12, draw: () => drawPris(ctx) });
      list.push({ fy: 118, draw: () => ritaKrukvaxt(ctx, 552, 118, 'palm') }, { fy: 128, draw: () => ritaVattenautomat(ctx, 132, 128) });
      list.push({ fy: 200, draw: () => { drawPerson(ctx, 300, 200, FOTOGRAF, 'up', 9); ctx.fillStyle = '#2a2a30'; ctx.fillRect(296, 184, 8, 5); ctx.fillStyle = '#8ad8ff'; ctx.fillRect(299, 185, 2, 2); if (show && Math.floor(t * 3) % 5 === 0) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(292, 178, 16, 6); } } });
      for (const q of STAENDE) list.push({ fy: q.y, draw: () => drawPerson(ctx, q.x, q.y, q.look, 'up', show && show.fas === 'klar' ? (Math.floor(t * 4) % 2 ? 10 : 0) : Math.sin(t * 1.4 + q.x) > 0.9 ? 4 : 0) });
      if (show) { const fy = show.fas === 'varv' ? ringPos(Math.min(1, show.ft / 6) + 0.04).y : RING.y + 2; list.push({ fy, draw: () => drawShow(ctx) }); }
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      drawRingPosts(ctx, true);
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
      drawPoseMeter(ctx, cx);
    },
    down(sx, sy) {
      if (show) { poseKlick(); return; }
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    key(k) { if (show && (k === ' ' || k === 'Enter')) poseKlick(); },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); },
    _debug: {
      spots: () => spots().map((s) => s.id),
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
      show: () => (show ? { fas: show.fas, ft: show.ft, pose: [...show.pose], forsok: show.forsok, plats: show.resultat?.plats ?? null, tot: show.resultat?.mitt?.tot ?? null } : null),
      // testerna: hoppa fram till posen / lägg visaren mitt i det gröna
      tillPose: () => { if (show && (show.fas === 'in' || show.fas === 'varv')) { show.fas = 'varv'; show.ft = 6.01; } },
      centrera: () => { if (show) show.visare = Math.PI * Math.round(show.visare / Math.PI); },
      tova: () => talk.text?.() ?? null,
      tavla: () => tavlaRader(A),
    },
  };
}

// resultatet (ringen och hoppningen): placeringslistan, rosetten, pengarna och pokalen
export function visaResultat(namn, K, plats, rader, poang, b, delar = null) {
  const ros = [$t('🥇 1:a plats – blå rosett och guldpokal!'), $t('🥈 2:a plats – röd rosett och silverpokal!'), $t('🥉 3:e plats – gul rosett och bronspokal!')][plats - 1] || $t`${plats}:e plats`;
  const lista = rader.map((r, i) => `<div style="display:flex;justify-content:space-between;font-size:var(--f2)"><span>${i + 1}. ${r}</span><b>${poang[i]}</b></div>`).join('');
  const del = delar ? `<p style="font-size:var(--f2);margin:6px 0 0">${$t`✂️ Päls ${delar.pals} · ❤️ Hälsa ${delar.halsa} · 🤝 Samarbete ${delar.samarbete} · ✨ Pose ${delar.pose}`}</p>` : '';
  const V = b.vecka, vecka = V ? `<p class="uv-resultat" style="font-size:var(--f2);margin:6px 0 0">${$t`🏆 Veckans djurutställning: ${V.show} + 🧼 ${V.skotsel} + 🎩 ${V.tricks} = <b>${V.p} p</b>`}${V.ny ? ` – ${$t('ditt bästa i veckan!')}` : ` (${$t`ditt bästa i veckan: ${V.bast} p`})`}</p>` : '';
  setTimeout(() => openModal(`${K.icon} ${esc(namn)}: ${ros}`, `${b.bis ? `<p style="font-size:var(--f3);margin:0 0 6px;text-align:center"><b>${$t('🏆✨ BEST IN SHOW! ✨🏆')}</b></p>` : ''}${lista}${del}${vecka}
    <div style="border-top:3px dashed var(--ink);margin:8px 0"></div>
    <p style="font-size:var(--f2);margin:0">${b.pris ? $t`💰 Prispengar: <b>${fmt(b.pris)}</b>` : $t('Ingen pall den här gången – försök igen i morgon!')}${b.bis ? ` ${$t`+ ${fmt(BIS_PENGAR)} för Best in Show!`}` : ''}${plats <= 3 ? `<br>${$t('🏆 Pokalen ligger i förrådet – ställ ut den hemma med 🛋️ Möblera!')}` : ''}${b.glad ? ` +${b.glad} 😊` : ''}</p>`,
  [{ label: $t('🎉 Härligt!'), cls: 'btn-go', onClick: closeModal }]), 300);
  play(plats === 1 ? 'fanfare' : 'ok');
}
// tillbaka från kaninhoppningen (js/scenes/kaninhopp.js)
function efterHopp(A, petId, res) {
  const g = A.game, S = petStore(), p = S.petById(petId);
  A.go('utstallning', { fran: 'hopp' });
  if (!p || !res) return;
  const { plats, alla } = hoppPlacering(g.day, res.fel, res.tid);
  const b = belona(g, S, p, 'kanin', plats);
  b.vecka = utstResultat(A, p, hoppPoang(res.fel, res.tid), S);   // 🏆 veckans djurutställning
  visaResultat(p.name, KLASSER[2], plats, alla.map((x) => (x.du ? `<b>${esc(p.name)}</b>` : esc(x.namn))), alla.map((x) => $t`${x.fel} fel · ${x.tid.toFixed(1).replace('.', ',')} s`), b);
}
