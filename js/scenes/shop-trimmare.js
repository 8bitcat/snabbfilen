// DJURTRIMMAREN KLIPP & KLO i Tassbacken (Carl 2026-10-12: "kan vi ha olika frisyrer för våra katter").
// 560 px bred salong som rullar med figuren. Från vänster: dörren UT, väntbänken (en hundkund väntar)
// under FRISYRVÄGGEN (sex inramade bilder: en katt med varje frisyr), disken med PRISLISTAN och
// klockan, TRIMBORDET med trimarmen där trimmaren Tova står, fönen på stativ, BADKARET med
// duschslangen och handdukshyllan, och hyllan med schampo och rosetter.
//
// Så går det till: klicka på trimbordet (eller Tova eller frisyrväggen) → välj djur, frisyr och färg
// med förhandsbild → betala → ditt djur står på trimbordet: 🛁 bad (bubblor), 💨 fön, ✂️ klipp
// (pälstussar som faller) och ✨ Tadaa! Frisyren sparas på djuret (petStore().trim, js/pets/trim.js)
// och syns överallt – hemma, på promenaden och (snart) på utställningen. När ingen kund är där
// trimmar Tova salongens egen hund.
//
// _debug-API för tools/trimmare-test.mjs.
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, mix, mul, hash } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech } from './walkable.js';
import { drawPet } from '../pets/sprites.js';
import { petStore } from '../pets/sim.js';
import { FRISYRER, FARGER, NATUR_PRIS, frisyrById, fargById, trimPris } from '../pets/trim.js';
import { $t } from '../core/i18n.js';
import { tavla, affisch, eluttag, brandslackare, ljusslinga, taklampa, vaggklocka, hyllplan, leksaker, ritaLjusslinga, ritaKrukvaxt, ritaPapperskorg } from '../tassbacken/inne-kit.js';   // 🧰 inredningen (v0.134)
import { PENNOR, FARGER as HUSF } from '../tassbacken/hus.js';

const W = 560, H = 216, WALL_Y = 74;
const DOOR = { x0: 14, x1: 46 };
const BANK = { x0: 58, x1: 138, y: 104 };
const BOK = { x: 60, y: 10, cw: 26, ch: 24 };      // frisyrväggen: 3 × 2 ramar
const DISK = { x: 166, y: 82, w: 62, h: 28 };
const BORD = { x: 296, y: 128 };                   // trimbordets mitt (bordsskivan i y−18)
const FON = { x: 342, y: 132 };
const BAD = { x0: 392, x1: 470, y: 112 };
const HYLLA = { x0: 488, x1: 548 };
const TOVA = { skin: '#eec3a0', hair: '#c65fa0', style: 'ponytail', top: 'tee', shirt: '#62c8a0', accent: '#62c8a0', bottom: 'pants', pants: '#2d3a5c', shoes: '#f2f2f2', glasses: false, beard: false, phones: false, bag: null, hat: null, apron: true, build: 4, blush: true, kid: false };
const KUND = { skin: '#c68a5c', hair: '#1d1714', style: 'short', top: 'jacket', shirt: '#3a7bd5', accent: '#2a5aa8', bottom: 'jeans', pants: '#3f5f8f', shoes: '#1c1c1c', glasses: 'round', beard: false, phones: false, bag: null, hat: null, build: 5, blush: false, kid: false };
const TOVA_SAY = [
  $t('Välkommen till Klipp & Klo! ✂️ Klicka på trimbordet så fixar vi ditt djur.'),
  $t('Lejonklipp är populärt på katter i sommar – kort på kroppen och en stor man!'),
  $t('Pompoms på svansen? Absolut! Det funkar på kaniner också.'),
  $t('Färgen är helt ofarlig – den tvättas ur med tiden. Rosa är min favorit!'),
  $t('Snart blir det utställning i hallen. Ett nytrimmat djur får extra poäng av domarna!'),
];
const FASER = [[0, 1.8, 'bad', $t('🛁 Bad och schampo …')], [1.8, 3.4, 'fon', $t('💨 Fönen …')], [3.4, 5.6, 'klipp', $t('✂️ Klipp klipp …')], [5.6, 8, 'klar', $t('✨ Tadaa!')]];
const SEQ_LEN = 8;
// salongens egen hund som Tova trimmar när ingen kund är där
const HUSHUND = { id: 'tr-hus', species: 'hund', breed: 'pudel', sex: 'hona', stage: 'vuxen', seed: 'trimhund' };
const KUNDHUND = { id: 'tr-kund', species: 'hund', breed: 'golden', sex: 'hane', stage: 'vuxen', seed: 'trimkund' };
const BOKKATT = { id: 'tr-bok', species: 'katt', breed: 'blagra', sex: 'hona', stage: 'vuxen', seed: 'trimbok' };

// ================= bakgrunden =================
// Omritad i stadens nivå (v0.197, Carl: «gör om allting så det blir fint»): platta ytor med en ramp på 3–6 toner,
// ljuset uppifrån vänster, markskugga under allt som står på golvet och konturer i en mörkare ton av grannfärgen.
// Allt stillastående målas EN gång i BG; möblerna som y-sorteras mot figurerna är cachade bilder (bild/put).
const { fyll } = PENNOR;
const { VIT, ROSP, MINP, MASS, ZINK, JARN, TRA, SAND } = HUSF;
const KANT = 0x3a1c2a;                                                         // ramens kontur (plommon, aldrig svart)
const VAGG = [0xc0607e, 0xe0889e, 0xf0aabb, 0xf8c4d0, 0xfde0e6, 0xfff0f2];      // tapeten
const RIB = [0x7a1e4a, 0xa83068, 0xd84a8a, 0xf07ab0, 0xffb0d0];                // salongens starka rosa (band, bänk, matta)
const MINT = [0x4e826c, 0x80b49c, 0xa8d8c2, 0xc4ead8, 0xdaf4e6, 0xeefcf4];      // golvets mintplattor
const CREM = [0x9a968a, 0xc8c4b8, 0xe0dcd0, 0xf0ede4, 0xfbf9f2, 0xfffdf8];      // golvets gräddvita plattor
const DORR = [0x24684c, 0x348a66, 0x4ab088, 0x62c8a0, 0x8ae0c0];
const EMALJ = [0x9aa4b0, 0xbcc6d0, 0xdce4ea, 0xf0f4f6, 0xfdfeff];
const TAVLA = [0x141c1c, 0x1c2828, 0x243434, 0x2e4242, 0x3c5454];
const SPEGEL = [0x7a9cb8, 0x9cbcd4, 0xbcd6e8, 0xd8ecf6, 0xf0f8fc];
const KAKEL = [0x8a9aa0, 0xb4c2c6, 0xd6e0e2, 0xecf2f2, 0xfafcfc];
const at = (pal, i) => pal[i < 0 ? 0 : i >= pal.length ? pal.length - 1 : i];
const LAMPOR = [100, 296, 430];
const TASS = ['..#.#..', '#.....#', '..###..', '.#####.', '.#####.', '..###..'];
const bokRam = (i) => ({ x: BOK.x + (i % 3) * (BOK.cw + 2), y: BOK.y + 2 + Math.floor(i / 3) * (BOK.ch + 4) });
// markskugga: band som förskjuts åt höger nedåt (ljuset kommer uppifrån vänster)
const markskugga = (P, x0, x1, y, n = 3) => { for (let i = 0; i < n; i++) P.darken(x0 + 1 + i, y + i, x1 - x0 - 1 - i, 1, 0.72 + i * 0.08); };
// en ram: kontur ytterst, ljus kant uppe/vänster och mörk nere/höger
const ram = (P, x0, y0, x1, y1, pal, w, inne) => fyll(P, x0, y0, x1, y1, (X, Y) => {
  const e = Math.min(X - x0, Y - y0, x1 - X, y1 - Y);
  if (e === 0) return pal[0];
  if (e < w) { const lys = X - x0 === e || Y - y0 === e; return lys ? pal[pal.length - 1 - (e - 1)] : pal[1 + Math.min(e - 1, 1)]; }
  return inne ? inne(X, Y, e) : null;
});
// en präglad tass (ljus med skugga nere till höger)
function tass(P, x, y, lj, sk) {
  TASS.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { if (TASS[j + 1]?.[i + 1] !== '#') P.px(x + i + 1, y + j + 1, sk); } });
  TASS.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') P.px(x + i, y + j, lj); });
}

let BG = null;
function paintBg() {
  const P = new Pix(W, H), PANEL = WALL_Y - 18;
  // ---- tapeten: ljusa ränder med skuggkant, lampornas sken i ett steg, mörkare upp mot taklisten ----
  const sken = (x, y) => LAMPOR.some((lx) => y > 31 && ((x - lx) / 30) ** 2 + ((y - 33) / 21) ** 2 < 1);
  for (let y = 0; y < PANEL; y++) for (let x = 0; x < W; x++) {
    const r = x % 12;
    let i = r < 2 ? 4 : r === 2 ? 2 : 3;
    if (y < 9) i--;
    if (sken(x, y)) i++;
    P.px(x, y, at(VAGG, i));
  }
  for (let y = 13; y < PANEL - 6; y += 14) for (let x = 0; x < W; x += 24) {
    const ox = x + (((y / 14) | 0) % 2 ? 12 : 0) + 4;
    ['.#.#.', '#...#', '.###.', '.###.'].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') P.px(ox + i, y + j, at(VAGG, sken(ox + i, y + j) ? 5 : 4)); });
  }
  // taklisten
  P.hl(0, 0, W, VAGG[0]); P.hl(0, 1, W, VIT[4]); P.hl(0, 2, W, VIT[3]); P.hl(0, 3, W, VIT[2]); P.hl(0, 4, W, VAGG[1]);
  // ---- bröstpanelen: vita speglar med mintgrön list och sockel ----
  for (let y = PANEL; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    const k = y - PANEL;
    let c;
    if (k <= 3) c = [MINP[4], MINP[3], MINP[2], MINP[1]][k];
    else if (k >= 14) c = [VIT[4], DORR[2], DORR[1], KANT][k - 14];
    else {
      const u = x % 20, v = k - 4;
      if (u < 2 || u > 17 || v === 0 || v === 9) c = v === 0 && u >= 2 && u <= 17 ? VIT[2] : VIT[4];
      else if (u === 2 || v === 1) c = VIT[1];
      else if (u === 17 || v === 8) c = VIT[4];
      else c = VIT[3];
    }
    P.px(x, y, c);
  }
  // ---- golvet: mint- och gräddvita plattor med fasad överkant och skugga från väggen ----
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const fy = y - WALL_Y, tx = (x / 16) | 0, ty = (fy / 10) | 0, u = x % 16, v = fy % 10, pal = (tx + ty) & 1 ? MINT : CREM;
    let i = 3;
    if (fy < 2) i -= 2; else if (fy < 5) i -= 1;
    let c;
    if (u === 15 || v === 9) c = at(CREM, i - 2);
    else if (u === 0 || v === 0) c = at(pal, i + 1);
    else if (v === 8) c = at(pal, i - 1);
    else { const h = hash(tx, ty, 17); c = h < 0.3 ? pal[i] : mix(pal[i], pal[i - 1], h < 0.75 ? 0.18 : 0.32); }   // plattorna skiftar lite i ton
    P.px(x, y, c);
  }
  for (let ty = 0; ty < 15; ty++) for (let tx = 0; tx < 35; tx++) {                                             // fläckar och slitna plattor
    if (hash(tx, ty, 21) > 0.16) continue;
    const x = tx * 16 + 3 + ((hash(tx, ty, 22) * 8) | 0), y = WALL_Y + ty * 10 + 2 + ((hash(tx, ty, 23) * 4) | 0);
    P.darken(x, y, 2 + ((hash(tx, ty, 24) * 2) | 0), 1, 0.93); P.darken(x + 1, y + 1, 2, 1, 0.93);
  }
  ljusslinga(P, W, 6);
  for (const lx of [100, 296]) taklampa(P, lx, 5, 24, [0x7a2a4a, 0xb8406a, 0xe0608a, 0xf090b0, 0xffc0d8]);
  // ---- dörren UT: vit karm, mintgrönt dörrblad med glasruta, spegel och sparkplåt ----
  const D0 = DOOR.x0, D1 = DOOR.x1 - 1;
  fyll(P, D0 - 4, 16, D1 + 4, WALL_Y - 1, (X, Y) => {
    if (X === D0 - 4 || X === D1 + 4 || Y === 16) return VAGG[1];
    if (X >= D0 && X <= D1 && Y >= 20) return null;
    if (X === D0 - 3 || Y === 17) return VIT[4];
    if (X === D1 + 3) return VIT[1];
    if (X === D0 - 1 || Y === 19) return VIT[1];
    if (X === D1 + 1) return VIT[4];
    return VIT[3];
  });
  fyll(P, D0, 20, D1, WALL_Y - 1, (X, Y) => {
    if (Y >= WALL_Y - 6) return Y === WALL_Y - 6 ? ZINK[4] : Y === WALL_Y - 1 ? ZINK[0] : X === D0 ? ZINK[4] : ZINK[3];   // sparkplåten
    if (X === D0 || X === D0 + 1) return DORR[4];
    if (X >= D1 - 1) return X === D1 ? DORR[0] : DORR[2];
    if (Y >= 56 && Y <= 64 && X >= D0 + 5 && X <= D1 - 5) return X === D0 + 5 || Y === 56 ? DORR[2] : X === D1 - 5 || Y === 64 ? DORR[4] : DORR[3];
    return DORR[3];
  });
  ram(P, D0 + 5, 25, D0 + 26, 42, [DORR[0], VIT[2], VIT[4]], 2, (X, Y) => {
    const u = X - D0 - 7, v = Y - 27, d = (u - v + 40) % 22;
    if (d < 3 || d === 6) return SPEGEL[4];
    return u + v > 26 ? SPEGEL[2] : SPEGEL[3];
  });
  fyll(P, D0 + 8, 46, D0 + 23, 52, (X, Y) => (Y === 46 ? DORR[1] : Y === 52 ? DORR[2] : DORR[0]));
  text(P, SMALL, $t('UT'), DOOR.x0 + 12, 47, 0xfff8ec);
  P.rect(D0 + 26, 52, 2, 5, MASS[2]); P.px(D0 + 26, 52, MASS[4]); P.px(D0 + 27, 56, MASS[0]);
  for (const hy of [24, 62]) { P.vl(D1, hy, 4, MASS[2]); P.px(D1, hy, MASS[4]); }
  // ---- frisyrväggen: rubrikbandet och ramarna (katterna ritas live) ----
  const fl = $t('FRISYRER'), fw = textW(SMALL, fl) + 8, fx = Math.round(BOK.x + 40 - fw / 2);
  for (const [tx, s] of [[fx - 4, 1], [fx + fw, -1]]) fyll(P, tx, 3, tx + 3, 9, (X, Y) => { const i = s > 0 ? X - tx : tx + 3 - X; if (Math.abs(Y - 6) < 2 - i) return null; return Y === 9 ? RIB[0] : Y === 3 ? RIB[2] : RIB[1]; });
  fyll(P, fx, 2, fx + fw - 1, 9, (X, Y) => (Y === 2 ? RIB[3] : Y === 9 ? RIB[0] : X === fx ? RIB[3] : X === fx + fw - 1 ? RIB[1] : RIB[2]));
  text(P, SMALL, fl, BOK.x + 44 - fw / 2, 3, 0xfff8ec);
  for (let i = 0; i < 6; i++) {
    const { x, y } = bokRam(i), x1 = x + BOK.cw - 1, y1 = y + BOK.ch - 1;
    P.darken(x + 1, y1 + 1, BOK.cw, 1, 0.84); P.darken(x1 + 1, y + 1, 1, BOK.ch, 0.84);
    ram(P, x, y, x1, y1, [MASS[0], MASS[1], MASS[2], MASS[3], MASS[4]], 2, (X, Y, e) => (e === 2 && (X === x + 2 || Y === y + 2) ? 0xf4dce4 : 0xfff4f8));
  }
  // ---- prislistan: svarta tavlan i träram med kritrännan ----
  const px0 = DISK.x - 2, pw = DISK.w + 4, px1 = px0 + pw - 1;
  P.darken(px1 + 1, 15, 1, 45, 0.82);
  ram(P, px0, 14, px1, 57, [TRA[0], TRA[1], TRA[2], TRA[3], TRA[4]], 3, (X, Y) => {
    const u = X - px0, v = Y - 14;
    if (Y > 50 && hash(X >> 1, Y, 4) < 0.25) return TAVLA[3];                        // kritdamm nertill
    return u + v < 22 ? TAVLA[3] : TAVLA[2];
  });
  for (let k = 0; k < 4; k++) { const sx = px0 + 8 + ((hash(k, 1, 8) * 44) | 0), sy = 48 + k % 3; P.hl(sx, sy, 3 + ((hash(k, 2, 8) * 5) | 0), TAVLA[4]); }   // utsuddade kritstreck
  P.hl(px0 + 2, 58, pw - 4, TRA[3]); P.hl(px0 + 2, 59, pw - 4, TRA[1]);
  P.rect(px0 + 10, 57, 4, 1, 0xfff8ec); P.rect(px0 + 18, 57, 3, 1, RIB[4]); P.rect(px0 + pw - 14, 56, 6, 2, MINP[3]); P.hl(px0 + pw - 14, 56, 6, MINP[4]);   // kritorna och sudden
  text(P, SMALL, $t('PRISLISTA'), px0 + 6, 17, 0xf8d860);
  FRISYRER.slice(0, 6).forEach((f, i) => { const lbl = `${f.pris}:-`; P.rect(px0 + 5, 25 + i * 5, 2, 2, [0xfff8ec, 0xf8d860, 0xf07ab8, 0x8ae0c0, 0xe0484a, 0xa87ae8][i]); text(P, SMALL, lbl, px0 + pw - 6 - textW(SMALL, lbl), 24 + i * 5, 0xfff8ec); });
  // klockan
  P.darken(251, 23, 9, 1, 0.85); P.darken(259, 24, 1, 14, 0.85);
  vaggklocka(P, 250, 30, 8, MASS);
  // ---- sminkspegeln med lampor och glashyllan under ----
  P.darken(267, 52, 60, 1, 0.82); P.darken(326, 13, 1, 40, 0.82);
  ram(P, 266, 12, 325, 51, [MASS[0], MASS[1], MASS[2], MASS[3], MASS[4]], 3, (X, Y) => {
    const u = X - 269, v = Y - 15, d = (u - v + 60) % 40;
    if (d < 4 || d === 7) return SPEGEL[4];
    if (v > 25) return mix(SPEGEL[1], VAGG[2], 0.35);                                // rummet som syns i spegeln
    return u + v < 22 ? SPEGEL[3] : SPEGEL[2];
  });
  for (let x = 271; x < 322; x += 8) for (const y of [12, 50]) { P.rect(x, y, 2, 2, 0xfff0b0); P.px(x, y, 0xfff8ec); }
  for (let y = 19; y < 46; y += 8) for (const x of [266, 324]) { P.rect(x, y, 2, 2, 0xfff0b0); P.px(x, y, 0xfff8ec); }
  P.hl(268, 53, 56, ZINK[4]); P.hl(268, 54, 56, ZINK[2]); P.darken(269, 55, 56, 1, 0.84);
  P.rect(274, 49, 3, 4, MINP[3]); P.px(274, 49, MINP[4]); P.px(275, 48, ZINK[2]);                                // sprayflaskan
  P.hl(282, 51, 9, VIT[4]); for (let x = 282; x < 291; x += 2) P.px(x, 52, VIT[2]);                             // kammen
  P.rect(300, 50, 6, 2, TRA[3]); P.hl(300, 50, 6, TRA[4]); P.hl(301, 49, 4, JARN[3]);                             // borsten
  P.rect(312, 49, 4, 4, RIB[3]); P.px(312, 49, RIB[4]); P.px(315, 52, RIB[1]);                                   // burken
  // ---- verktygstavlan: sax, kam, borste och trimmer ----
  P.darken(344, 23, 1, 29, 0.82); P.darken(330, 51, 14, 1, 0.82);
  fyll(P, 329, 22, 343, 50, (X, Y) => (X === 343 || Y === 50 ? SAND[0] : X === 329 || Y === 22 ? SAND[4] : (X - 329) % 3 === 1 && (Y - 22) % 3 === 1 ? SAND[1] : SAND[3]));
  P.line(331, 25, 335, 31, ZINK[4]); P.line(335, 25, 331, 31, ZINK[2]); P.box(330, 31, 3, 3, RIB[2]); P.box(333, 31, 3, 3, RIB[1]);   // saxen
  P.rect(338, 25, 2, 10, VIT[4]); for (let y = 25; y < 35; y += 2) P.px(340, y, VIT[2]);                           // kammen
  P.rect(331, 38, 2, 8, TRA[3]); P.px(331, 38, TRA[4]); P.rect(330, 46, 4, 3, JARN[3]); P.hl(330, 46, 4, JARN[4]);  // borsten
  P.rect(337, 38, 4, 7, DORR[3]); P.vl(337, 38, 7, DORR[4]); P.vl(340, 38, 7, DORR[1]); P.hl(337, 37, 4, ZINK[3]); for (let y = 45; y < 50; y++) P.px(339 + (y & 1), y, JARN[3]);   // trimmern
  affisch(P, 346, 24, 20, 30, 'klipp'); tavla(P, 372, 24, 16, 14, 'hund', 0xf8e4a0); tavla(P, 372, 42, 16, 14, 'katt', 0xb8e0d0);
  // stora skylten
  bigSign(P, $t('KLIPP & KLO'), 380, 6, 0xfff8ec, 0xd84a8a);
  // ---- badhörnan: kakel bakom karet, handdukshyllan, duschslangen ----
  fyll(P, BAD.x0, 35, BAD.x1 - 1, WALL_Y - 5, (X, Y) => {
    const u = (X - BAD.x0) % 8, v = (Y - 35) % 8;
    if (u === 7 || v === 7) return KAKEL[1];
    if (u === 0 || v === 0) return KAKEL[4];
    if (u === 6 || v === 6) return KAKEL[2];
    return KAKEL[3];
  });
  P.hl(BAD.x0 - 1, 34, BAD.x1 - BAD.x0 + 2, KAKEL[4]); P.hl(BAD.x0 - 1, 33, BAD.x1 - BAD.x0 + 2, KAKEL[2]);
  P.vl(BAD.x0 - 1, 34, WALL_Y - 38, KAKEL[0]); P.vl(BAD.x1, 34, WALL_Y - 38, KAKEL[0]);
  hyllplan(P, BAD.x0 + 4, 30, BAD.x1 - BAD.x0 - 8, TRA);
  for (let i = 0; i < 6; i++) {
    const pal = [VIT, MINP, ROSP][i % 3], x = BAD.x0 + 10 + i * 11;
    fyll(P, x, 22, x + 8, 29, (X, Y) => {
      const u = X - x, v = Y - 22;
      if ((u === 0 || u === 8) && (v === 0 || v === 7)) return null;
      const d = Math.hypot(u - 4, v - 3.5);
      if (d < 1.2) return pal[1];
      if (d > 1.9 && d < 2.6) return pal[2];
      return u === 8 || v === 7 ? pal[1] : u === 0 || v === 0 ? pal[4] : pal[3];
    });
  }
  const dx0 = BAD.x1 - 18;
  P.rect(dx0, 38, 6, 3, ZINK[3]); P.hl(dx0, 38, 6, ZINK[4]); P.hl(dx0, 40, 6, ZINK[1]);
  P.rect(dx0 - 2, 35, 5, 3, ZINK[3]); P.hl(dx0 - 2, 35, 5, ZINK[4]); P.hl(dx0 - 1, 37, 3, ZINK[1]);                // duschhandtaget
  for (let k = 0; k < 18; k++) { const hx = dx0 + 3 + Math.round(Math.sin(k / 3) * 2); P.px(hx, 41 + k, k % 3 ? ZINK[2] : ZINK[4]); P.px(hx + 1, 41 + k, ZINK[0]); }
  // ---- schampohyllan med flaskor, borstar och rosetter ----
  hyllplan(P, HYLLA.x0, 24, HYLLA.x1 - HYLLA.x0, TRA); hyllplan(P, HYLLA.x0, 44, HYLLA.x1 - HYLLA.x0, TRA);
  for (let i = 0; i < 7; i++) {
    const c = [0xf07ab8, 0x62c8a0, 0x6ab4f0, 0xf0c040, 0xa87ae8, 0xf4f1ea, 0xe0484a][i], x = HYLLA.x0 + 3 + i * 8;
    const pal = [mul(c, 0.55), mul(c, 0.78), c, mix(c, 0xffffff, 0.4)];
    fyll(P, x, 14, x + 4, 23, (X) => (X === x ? pal[3] : X === x + 4 ? pal[1] : pal[2]));
    P.rect(x + 1, 17, 3, 3, 0xfff8ec); P.px(x + 3, 19, VIT[2]);
    P.rect(x + 1, 11, 3, 3, pal[1]); P.px(x + 1, 11, pal[2]); P.px(x + 3, 13, pal[0]);
  }
  for (let i = 0; i < 4; i++) { const x = HYLLA.x0 + 6 + i * 15; P.px(x + 1, 28, ZINK[3]); P.vl(x + 1, 29, 4, TRA[3]); P.px(x + 1, 29, TRA[4]); P.rect(x, 33, 3, 4, i % 2 ? JARN[3] : RIB[2]); P.vl(x, 33, 4, i % 2 ? JARN[4] : RIB[3]); }   // borstar på krokar
  for (let i = 0; i < 6; i++) {
    const c = FARGER[1 + i].c, x = HYLLA.x0 + 4 + i * 9, lj = mix(c, 0xffffff, 0.35), sk = mul(c, 0.7);
    fyll(P, x, 40, x + 6, 43, (X, Y) => { const u = X - x; if (u === 3) return Y === 41 || Y === 42 ? sk : null; if ((u === 0 || u === 6) && (Y === 40 || Y === 43)) return null; return u === 0 || Y === 40 ? lj : u === 6 || Y === 43 ? sk : c; });
  }
  // ---- det låga skåpet under hyllan: korgar med handdukar och leksaker ----
  const K0 = HYLLA.x0, K1 = HYLLA.x1 - 1;
  fyll(P, K0, 62, K1, 65, (X, Y) => (Y === 62 ? VIT[4] : Y === 65 ? VIT[1] : X === K0 ? VIT[4] : VIT[3]));
  fyll(P, K0, 66, K1, 87, (X, Y) => (X === K1 || Y === 87 ? VIT[0] : X === K0 ? VIT[4] : X >= K1 - 2 ? VIT[2] : VIT[3]));
  for (let k = 0; k < 3; k++) {
    const cx0 = K0 + 3 + k * 19, cx1 = cx0 + 16;
    fyll(P, cx0, 68, cx1, 85, (X, Y) => (Y === 68 || X === cx0 ? VIT[1] : VIT[2]));                                // facket
    fyll(P, cx0 + 1, 74, cx1 - 1, 85, (X, Y) => { if (Y === 74) return SAND[4]; if (Y === 85) return TRA[1]; const lj = X < cx0 + 4; return (X - cx0) % 3 === 0 ? (lj ? SAND[3] : SAND[1]) : (Y + (X - cx0) / 3 | 0) % 2 ? SAND[lj ? 4 : 3] : SAND[2]; });   // korgen
    const c = [ROSP, MINP, VIT][k];
    fyll(P, cx0 + 3, 71, cx1 - 3, 73, (X, Y) => (Y === 71 ? c[4] : X === cx1 - 3 ? c[1] : c[3]));                  // det som sticker upp
  }
  // ---- mattorna ----
  const matt = (x0, y0, x1, y1, fn) => fyll(P, x0, y0, x1, y1, (X, Y) => { const e = Math.min(X - x0, Y - y0, x1 - X, y1 - Y); return fn(X, Y, e, X - x0 === e || Y - y0 === e); });
  // dörrmattan i kokos
  matt(DOOR.x0 - 4, 78, DOOR.x1 + 3, 87, (X, Y, e, lys) => (e === 0 ? SAND[0] : e === 1 ? (lys ? SAND[4] : SAND[1]) : (X + Y * 2) % 4 === 0 ? SAND[2] : SAND[3]));
  P.darken(DOOR.x0 - 3, 88, DOOR.x1 - DOOR.x0 + 7, 1, 0.82);
  tass(P, (DOOR.x0 + DOOR.x1) / 2 - 3, 80, TRA[2], SAND[1]);
  // löparen under väntbänken: randig med fransar
  matt(58, 112, 137, 141, (X, Y, e, lys) => (e === 0 ? MINT[0] : e === 1 ? (lys ? MINT[3] : MINT[1]) : e === 2 ? RIB[2] : ((Y - 112) >> 2) & 1 ? MINT[3] : CREM[4]));
  for (let y = 113; y < 141; y += 2) for (const [fx, d] of [[56, 1], [138, 0]]) { P.px(fx, y, d ? CREM[3] : CREM[2]); P.px(fx + 1, y, CREM[4]); }
  P.darken(59, 142, 80, 1, 0.82); P.darken(138, 113, 2, 29, 0.9);
  // tassmattan framför trimbordet (gummi med präglade tassar)
  matt(BORD.x - 44, 150, BORD.x + 43, 175, (X, Y, e, lys) => (e === 0 ? RIB[0] : e === 1 ? (lys ? RIB[4] : RIB[1]) : e === 2 ? (lys ? RIB[3] : RIB[2]) : ROSP[3]));
  for (let k = 0; k < 5; k++) tass(P, BORD.x - 37 + k * 17, 155, ROSP[4], ROSP[2]);
  for (let k = 0; k < 4; k++) tass(P, BORD.x - 29 + k * 17, 165, ROSP[4], ROSP[2]);
  P.darken(BORD.x - 43, 176, 88, 1, 0.8); P.darken(BORD.x + 44, 151, 1, 26, 0.84);
  // ---- saker på golvet: vattenpölar vid karet, golvbrunnen, skålarna, pälstussar och blöta tassavtryck ----
  const pol = (cx, cy, rx, ry) => fyll(P, cx - rx, cy - ry, cx + rx, cy + ry, (X, Y) => {
    const d = ((X + 0.5 - cx) / rx) ** 2 + ((Y + 0.5 - cy) / ry) ** 2;
    if (d > 1) return null;
    if (d < 0.2 && X < cx) return 0xf4fcff;
    return mix(P.get(X, Y), d > 0.55 && Y >= cy ? 0x4a88c0 : 0x7ab8e8, 0.3);
  });
  matt(414, 115, 446, 125, (X, Y, e, lys) => (e === 0 ? MINT[1] : e === 1 ? (lys ? 0xfffdf8 : MINT[2]) : ((X - 414) >> 2) & 1 ? MINT[4] : 0xfffdf8));   // badmattan
  P.darken(415, 126, 32, 1, 0.84); P.darken(447, 116, 1, 10, 0.88);
  pol(404, 118, 8, 2.6); pol(450, 122, 11, 3); pol(477, 116, 5, 2); pol(426, 127, 4, 1.6);
  fyll(P, 426, 130, 435, 134, (X, Y) => (Y === 134 || X === 435 ? ZINK[0] : Y === 130 || X === 426 ? ZINK[4] : (X & 1) ? JARN[3] : ZINK[2]));
  const skal = (x, y, pal, inne) => fyll(P, x, y, x + 7, y + 3, (X, Y) => {
    const u = X - x, v = Y - y;
    if ((u === 0 || u === 7) && (v === 0 || v === 3)) return null;
    if (v === 1 && u > 1 && u < 6) return inne[(u + v) % inne.length];
    return v === 0 ? pal[3] : v === 3 ? pal[0] : u === 0 ? pal[3] : u === 7 ? pal[1] : pal[2];
  });
  skal(146, 114, [ZINK[0], ZINK[2], ZINK[3], ZINK[4]], [0x8ac8f0, 0xb8e0f8]);
  skal(156, 116, [RIB[0], RIB[1], RIB[2], RIB[3]], [MASS[2], MASS[1], TRA[3]]);
  P.darken(147, 118, 8, 1, 0.82); P.darken(157, 120, 8, 1, 0.82);
  leksaker(P, [[66, 136, 'boll'], [124, 132, 'ben'], [196, 150, 'mus']]);
  const PALS = [0xe8dcc8, 0xcfc0a8, 0x9aa0aa, 0xc89a6a, 0xf4ecd8];
  for (let k = 0; k < 14; k++) {
    const x = BORD.x - 40 + ((hash(k, 1, 31) * 80) | 0), y = BORD.y + 4 + ((hash(k, 2, 31) * 40) | 0), c = PALS[(hash(k, 3, 31) * PALS.length) | 0];
    P.px(x, y, c); P.px(x + 1, y - 1, c); P.px(x + 2, y - 1, c); P.px(x + 3, y, mul(c, 0.8)); P.px(x + 1, y, mul(c, 0.85));
  }
  for (let k = 0; k < 7; k++) {                                                                                  // blöta tassar från karet mot trimbordet
    const x = 396 - k * 8, y = 121 + k * 3 + (k & 1 ? 3 : 0);
    P.darken(x, y, 2, 2, 0.88); P.darken(x - 1, y - 2, 1, 1, 0.88); P.darken(x + 1, y - 2, 1, 1, 0.88); P.darken(x + 3, y - 1, 1, 1, 0.88);
  }
  // ---- markskuggorna under möblerna (möblerna själva ritas live, y-sorterade) ----
  markskugga(P, BANK.x0, BANK.x1 + 1, BANK.y, 3);
  markskugga(P, DISK.x, DISK.x + DISK.w + 2, DISK.y + DISK.h, 3);
  markskugga(P, BORD.x - 12, BORD.x + 14, BORD.y + 1, 2);
  markskugga(P, FON.x - 8, FON.x + 9, FON.y + 1, 2);
  markskugga(P, BAD.x0, BAD.x1 + 3, BAD.y + 1, 3);
  markskugga(P, HYLLA.x0, HYLLA.x1 + 2, 88, 2);
  markskugga(P, 462, 480, 185, 2);
  // lampan över badhörnan hänger framför handdukshyllan
  for (const lx of [430]) taklampa(P, lx, 5, 24, [0x7a2a4a, 0xb8406a, 0xe0608a, 0xf090b0, 0xffc0d8]);
  eluttag(P, 240, 62); eluttag(P, 478, 62); brandslackare(P, 482, 54);
  P.box(0, 0, W, H, KANT);
  return P.flush();
}
function bigSign(P, lbl, cx, y, board, fg) {
  const tw = textW(BIG, lbl), w = tw + 16, x0 = Math.round(cx - w / 2), h = 13, x1 = x0 + w - 1, y1 = y + h - 1;
  for (const kx of [x0 + 5, x1 - 5]) for (let yy = 1; yy < y; yy++) P.px(kx, yy, yy & 1 ? ZINK[3] : ZINK[1]);   // kedjorna
  P.darken(x0 + 2, y1 + 1, w - 1, 1, 0.8); P.darken(x1 + 1, y + 2, 1, h - 1, 0.8);
  fyll(P, x0, y, x1, y1, (X, Y) => {
    const e = Math.min(X - x0, Y - y, x1 - X, y1 - Y);
    if (e === 0) return mul(fg, 0.55);
    if (e === 1) return X === x0 + 1 || Y === y + 1 ? mix(fg, 0xffffff, 0.3) : mul(fg, 0.8);
    return X - x0 < 4 || Y - y < 3 ? board : mix(board, fg, 0.08);
  });
  text(P, BIG, lbl, x0 + 9, y + 4, mul(fg, 0.6), 0.5);
  text(P, BIG, lbl, x0 + 8, y + 3, fg);
}

// ---------- möblerna (cachade bilder, origo = foten; ritas y-sorterade varje bildruta) ----------
const SPR = new Map();
function bild(key, w, h, ax, ay, fn) { let s = SPR.get(key); if (s) return s; const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay }; SPR.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
// väntbänken: rosa dyna med knappar på en ekram (origo = vänstra foten)
const bankBild = () => bild('bank', BANK.x1 - BANK.x0 + 2, 16, 0, 15, (P) => {
  const w = BANK.x1 - BANK.x0;
  for (const lx of [2, w - 5]) fyll(P, lx, -6, lx + 2, 0, (X, Y) => (Y === 0 ? TRA[0] : X === lx ? TRA[4] : X === lx + 2 ? TRA[1] : TRA[2]));
  fyll(P, 0, -7, w - 1, -6, (X, Y) => (X === w - 1 ? TRA[0] : Y === -7 ? TRA[3] : TRA[1]));
  fyll(P, 0, -13, w - 1, -8, (X, Y) => {
    if ((X === 0 || X === w - 1) && (Y === -13 || Y === -8)) return null;
    if (Y === -8 || X === w - 1) return RIB[0];
    if (Y === -13) return RIB[4];
    if (X === 0 || Y === -12) return RIB[3];
    return Y === -9 ? RIB[1] : RIB[2];
  });
  for (let X = 7; X < w - 4; X += 11) { P.px(X, -11, RIB[1]); P.px(X + 1, -11, RIB[0]); P.px(X - 1, -12, RIB[2]); P.px(X + 2, -12, RIB[2]); }
});
// disken: vit pärlspont med rosa band, kassaapparat, godisburk och ringklocka (origo = övre vänstra hörnet)
const diskBild = () => bild('disk', DISK.w + 2, DISK.h + 8, 0, 7, (P) => {
  const w = DISK.w, h = DISK.h;
  fyll(P, 0, 5, w - 1, h - 1, (X, Y) => {
    if (X === w - 1 || Y === h - 1) return VIT[0];
    if (Y === 5) return VIT[2];
    if (Y <= 7) return X === 0 ? VIT[4] : VIT[4];
    if (Y === 8) return RIB[3];
    if (Y <= 10) return RIB[2];
    if (Y === 11) return RIB[1];
    if (Y >= h - 4) return Y === h - 4 ? MINP[3] : X === 0 ? MINP[3] : MINP[2];
    if (X === 0) return VIT[4];
    if (X >= w - 3) return VIT[1];
    return X % 6 === 5 ? VIT[2] : X % 6 === 0 ? VIT[4] : VIT[3];
  });
  for (let k = 0; k < 4; k++) { const cx = 10 + k * 14; [[0, 0], [3, 0]].forEach(([dx]) => { P.rect(cx + dx, 15, 2, 2, RIB[3]); }); P.rect(cx, 18, 5, 3, RIB[3]); P.hl(cx, 20, 5, RIB[2]); P.px(cx + 4, 18, RIB[2]); }
  // kassaapparaten
  fyll(P, 40, 0, 53, 6, (X, Y) => (Y === 6 ? JARN[3] : Y === 0 ? ZINK[4] : X === 40 ? ZINK[4] : X === 53 ? ZINK[1] : ZINK[3]));
  for (let x = 42; x < 52; x += 2) { P.px(x, 2, ZINK[1]); P.px(x, 4, ZINK[1]); }
  fyll(P, 44, -5, 51, -1, (X, Y) => (X === 51 || Y === -1 ? JARN[1] : X === 44 || Y === -5 ? JARN[4] : JARN[3]));
  P.rect(45, -4, 5, 2, DORR[4]); P.px(46, -3, DORR[1]); P.px(48, -3, DORR[1]);
  // godisburken med hundkex
  fyll(P, 8, -3, 16, 5, (X, Y) => {
    if (Y === 5) return SPEGEL[1];
    if (X === 8) return 0xf4fcff;
    if (X === 16) return SPEGEL[1];
    if (Y >= 0) return (X + Y) % 3 === 0 ? MASS[1] : (X + Y) % 3 === 1 ? MASS[3] : MASS[2];
    return SPEGEL[3];
  });
  P.vl(9, -2, 5, 0xffffff); fyll(P, 9, -5, 15, -4, (X, Y) => (Y === -5 ? RIB[3] : X === 15 ? RIB[1] : RIB[2]));
  // ringklockan och broschyrerna
  P.px(29, 2, MASS[2]); P.rect(28, 3, 4, 2, MASS[3]); P.px(28, 3, MASS[4]); P.hl(27, 5, 6, MASS[1]);
  fyll(P, 20, 1, 24, 5, (X, Y) => (X === 24 || Y === 5 ? ROSP[1] : Y === 1 ? ROSP[4] : (Y & 1 ? VIT[4] : ROSP[3])));
});
// trimbordet: gummimatta på stålskiva, hydraulpelaren med pedal och trimarmen med öglan (origo = bordets mitt på golvet)
const bordBild = () => bild('bord', 48, 52, 24, 48, (P) => {
  fyll(P, -10, -2, 10, 0, (X, Y) => { if (Y === -2 && (X === -10 || X === 10)) return null; return Y === 0 ? ZINK[0] : Y === -2 ? ZINK[4] : X < -4 ? ZINK[3] : ZINK[2]; });
  P.rect(6, -4, 5, 2, JARN[3]); P.hl(6, -4, 5, JARN[4]);
  fyll(P, -3, -10, 2, -3, (X) => (X === -3 ? ZINK[4] : X === 2 ? ZINK[0] : X === -2 ? ZINK[3] : ZINK[2]));
  P.hl(-3, -10, 6, ZINK[4]);
  fyll(P, -1, -16, 0, -11, (X) => (X === -1 ? 0xf4f8fc : ZINK[2]));
  fyll(P, -21, -20, 20, -16, (X, Y) => {
    if ((X === -21 || X === 20) && (Y === -20 || Y === -16)) return null;
    if (Y === -20) return JARN[4];
    if (Y === -19) return (X & 1) ? JARN[3] : JARN[4];
    if (Y === -18) return X === -21 ? ZINK[4] : ZINK[3];
    if (Y === -17) return ZINK[2];
    return ZINK[0];
  });
  fyll(P, 15, -46, 17, -21, (X) => (X === 15 ? ZINK[4] : X === 16 ? ZINK[3] : ZINK[1]));
  fyll(P, 14, -22, 18, -20, (X, Y) => (Y === -22 ? JARN[4] : X === 18 ? JARN[1] : JARN[3]));
  fyll(P, 2, -47, 17, -45, (X, Y) => (Y === -47 ? ZINK[4] : Y === -46 ? ZINK[3] : ZINK[1]));
  P.rect(1, -47, 2, 3, JARN[3]); P.px(1, -47, JARN[4]);
  P.vl(3, -44, 8, RIB[2]); P.vl(4, -44, 8, RIB[1]); P.box(2, -36, 4, 4, RIB[2]); P.px(2, -36, RIB[3]);
});
// fönen på stativ: mintgrön kåpa, munstycke, pelare och femarmad fot (origo = foten)
const fonBild = () => bild('fon', 24, 40, 16, 37, (P) => {
  fyll(P, -6, -1, 6, 0, (X, Y) => (Y === 0 ? ZINK[0] : X < 0 ? ZINK[3] : ZINK[2]));
  for (const cx of [-6, 0, 6]) P.px(cx, 1, JARN[3]);
  P.vl(-1, -30, 29, ZINK[4]); P.vl(0, -30, 29, ZINK[1]);
  P.rect(-2, -27, 4, 3, JARN[3]); P.hl(-2, -27, 4, JARN[4]);
  fyll(P, -10, -35, 2, -27, (X, Y) => {
    if ((X === -10 || X === 2) && (Y === -35 || Y === -27)) return null;
    if (Y === -27 || X === 2) return DORR[0];
    if (Y === -35) return DORR[4];
    if (Y === -28) return DORR[1];
    if (X === -10) return DORR[4];
    return Y === -34 ? DORR[3] : (Y === -31 && X > -8 && X < 0 && (X & 1)) ? DORR[1] : DORR[3];
  });
  fyll(P, -14, -34, -11, -28, (X, Y) => (Y === -34 ? JARN[4] : Y === -28 ? JARN[1] : X === -14 ? JARN[2] : JARN[3]));
  P.px(-5, -29, RIB[2]); P.px(-4, -29, RIB[3]);
  for (let k = 0; k < 7; k++) P.px(1 + (k & 1), -26 + k * 3, JARN[3]);                                         // sladden runt pelaren
});
// badkaret: mintgrönt på guldfötter med vit emaljkant och vatten (origo = vänstra kanten på golvet)
const badBild = () => bild('bad', BAD.x1 - BAD.x0 + 4, 32, 2, 29, (P) => {
  const w = BAD.x1 - BAD.x0;
  for (const fx of [4, w - 8]) fyll(P, fx - 1, -9, fx + 4, 0, (X, Y) => {
    const u = X - fx;
    if (Y < -2 && (u < 0 || u > 3)) return null;
    if (Y >= -4 && Y < -1 && (u < 1 || u > 2)) return null;
    return Y === 0 ? MASS[0] : u <= 0 ? MASS[4] : u >= 3 ? MASS[1] : MASS[3 - (u > 1 ? 1 : 0)];
  });
  fyll(P, 0, -27, w - 1, -9, (X, Y) => {
    const r = Math.min(X, w - 1 - X), b = -9 - Y;
    if (r < 3 && b < 3 - r) return null;                                                                        // rundade hörn nertill
    if (Y === -27) return (X < 2 || X > w - 3) ? null : EMALJ[1];
    if (Y === -26) return EMALJ[4];
    if (Y === -25) return EMALJ[3];
    if (Y >= -24 && Y <= -22 && X >= 3 && X <= w - 4) return Y === -24 ? 0x6aa8d8 : (X + Y) % 9 === 0 ? 0xe0f4ff : 0x8ac8f0;
    if (Y >= -24 && Y <= -22) return EMALJ[2];
    if (Y === -21) return EMALJ[4];
    if (Y === -20) return EMALJ[2];
    if (b === 0 || X === w - 1 || (r === 0 && X > 0)) return DORR[0];
    if (X <= 1) return DORR[4];
    if (b === 1) return DORR[1];
    return X > w - 10 ? DORR[2] : DORR[3];
  });
  tass(P, (w >> 1) - 3, -18, DORR[4], DORR[2]);
});
const korgBild = () => bild('korg', 18, 12, 1, 10, (P) => {
  for (let x = 1; x < 13; x++) { const yy = -9 + Math.round(Math.abs(x - 6.5) / 3); P.px(x, yy, x < 7 ? SAND[3] : SAND[1]); }
  fyll(P, 0, -7, 13, -1, (X, Y) => (Y === -7 ? SAND[4] : Y === -1 ? TRA[1] : X === 13 ? TRA[2] : X % 3 === 0 ? (X < 4 ? SAND[3] : TRA[3]) : (Y + X) % 2 ? SAND[3] : SAND[2]));
});

// ================= scenen =================
export function makeShopTrimmare(A) {
  const g = A.game, S = petStore();
  if (!BG) BG = paintBg();
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  walker.setObstacles([
    [BANK.x0, BANK.y - 10, BANK.x1, BANK.y + 2],
    [DISK.x, DISK.y, DISK.x + DISK.w, DISK.y + DISK.h],
    [BORD.x - 22, BORD.y - 8, BORD.x + 22, BORD.y + 2],
    [FON.x - 6, FON.y - 4, FON.x + 6, FON.y + 2],
    [BAD.x0, BAD.y - 26, BAD.x1, BAD.y + 2],
    [HYLLA.x0, WALL_Y, HYLLA.x1, WALL_Y + 14],
    [538, 116, 554, 126], [242, 106, 254, 116], [470, 176, 494, 186],   // palmen, papperskorgen, barnet med kaninen
  ]);
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, lockedCam = null, sayIdx = 0, greeted = false;
  let seq = null;            // { pet, s, f, t, klar }
  let husT = 0;              // salongens egen hund: byter frisyr var åttonde sekund
  const tussar = [];         // pälstussar som faller (och ligger kvar på golvet)
  const talk = createSpeech();
  const tSay = (s, secs = 4) => talk.say(s, () => ({ x: BORD.x - 30, y: BORD.y - 40 }), secs, { voice: TOVA });
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };
  const egna = () => (S.pets || []).filter((p) => p && p.species);

  // 🐇 ett barn som väntar med sin kanin i en korg
  const BARN = { ...makeLook(() => hash(5, 6, 7)), kid: true, hat: null }, BARNKANIN = { id: 'tr-bk', species: 'kanin', breed: 'vadur', sex: 'hona', stage: 'vuxen', seed: 'trbk' };

  // ---------- dialogen: välj djur, frisyr och färg ----------
  let val = { id: null, s: 'lejon', f: 'natur' };
  function oppna() {
    const djur = egna();
    if (!djur.length) { tSay($t('Du har inget husdjur än! Djuraffären i stan säljer katter, hundar och kaniner – kom tillbaka sen så gör vi dem fina. 🐾'), 5); return; }
    if (seq && !seq.klar) { tSay($t('Ett ögonblick – jag är mitt i en klippning!'), 2.5); return; }
    if (!djur.some((p) => p.id === val.id)) val.id = (djur.find((p) => p.out) || djur[0]).id;
    play('click');
    rita();
  }
  function rita() {
    const djur = egna(), pet = djur.find((p) => p.id === val.id) || djur[0];
    const F = frisyrById(val.s), pris = trimPris(val.s, val.s ? val.f : 'natur'), maste = F?.maste;
    if (maste && val.f === 'natur') val.f = 'rosa';
    const emo = { katt: '🐈', hund: '🐕', kanin: '🐇' };
    const nu = pet.frisyr ? `${frisyrById(pet.frisyr.s)?.icon || ''} ${esc(frisyrById(pet.frisyr.s)?.namn || '')}${pet.frisyr.f !== 'natur' ? ` · ${esc(fargById(pet.frisyr.f).namn.toLowerCase())}` : ''}` : $t('naturlig');
    const valj = djur.length > 1 ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">${djur.map((p) => `<button class="btn btn-small ${p.id === pet.id ? 'btn-gold' : ''}" data-pet="${esc(p.id)}">${emo[p.species] || '🐾'} ${esc(p.name)}</button>`).join('')}</div>` : '';
    const rader = [...FRISYRER.map((f) => ({ id: f.id, icon: f.icon, namn: f.namn, text: f.text, pris: f.pris })), { id: '', icon: '🌿', namn: $t('Naturlig'), text: $t('Klipp bort frisyren och färgen – tillbaka som förut.'), pris: NATUR_PRIS }]
      .map((f) => `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:20px">${f.icon}</span><span class="nm">${esc(f.namn)} <small class="sp">${fmt(f.pris)}</small><br><small class="sp">${esc(f.text)}</small></span><button class="btn btn-small ${(val.s || '') === f.id ? 'btn-gold' : ''}" data-stil="${f.id}">${(val.s || '') === f.id ? '✓' : $t('Välj')}</button></div>`).join('');
    const farger = val.s ? `<span class="fb-lbl">${$t('Färg')} <small class="sp">${$t`(+${fmt(80)})`}</small></span><div style="display:flex;flex-wrap:wrap;gap:4px">${FARGER.filter((c) => !(maste && c.id === 'natur')).map((c) => `<button class="btn btn-small ${c.id === val.f ? 'btn-gold' : ''}" data-farg="${c.id}" style="${c.c ? `box-shadow:inset 0 -6px 0 #${c.c.toString(16).padStart(6, '0')}` : ''}">${esc(c.namn)}</button>`).join('')}</div>` : '';
    const dlg = openModal($t('✂️ Klipp & Klo'), `${valj}<div class="fd"><canvas class="fd-big" width="96" height="56"></canvas><div class="fd-side" style="font-size:var(--f2)"><b>${esc(pet.name)}</b><span>${$t`Nu: ${nu}`}</span>${farger}</div></div>
      <div class="plist">${rader}</div>
      <p style="font-size:var(--f2);margin-bottom:0">${$t`💰 Du har <b>${fmt(g.money)}</b> · Pris <b>${fmt(pris)}</b>`}</p>`, [
      { label: $t`✂️ Trimma · ${fmt(pris)}`, cls: 'btn-go', onClick: () => betala(pet, pris) },
      { label: $t('Stäng'), onClick: closeModal },
    ]);
    // förhandsbilden: från sidan och framifrån
    const c = dlg.querySelector('.fd-big').getContext('2d');
    c.fillStyle = '#fbe4ec'; c.fillRect(0, 0, 96, 56); c.fillStyle = '#d8f0e4'; c.fillRect(0, 44, 96, 12); c.fillStyle = '#62c8a0'; c.fillRect(0, 44, 96, 1);
    const prov = { ...pet, frisyr: val.s ? { s: val.s, f: val.f, d: g.day } : undefined };
    drawPet(c, 32, 50, prov, 'idle', 0, 'right'); drawPet(c, 70, 50, prov, 'idle', 0, 'down');
    dlg.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => { val.id = b.dataset.pet; play('click'); rita(); }));
    dlg.querySelectorAll('[data-stil]').forEach((b) => (b.onclick = () => { val.s = b.dataset.stil || null; if (frisyrById(val.s)?.maste && val.f === 'natur') val.f = 'rosa'; play('click'); rita(); }));
    dlg.querySelectorAll('[data-farg]').forEach((b) => (b.onclick = () => { val.f = b.dataset.farg; play('click'); rita(); }));
  }
  function betala(pet, pris) {
    if (g.money < pris) { toast($t('Du har inte råd med det här just nu.'), 'bad'); play('fel'); return; }
    g.money -= pris; g.save();
    closeModal(); play('coin');
    seq = { pet, s: val.s, f: val.s ? val.f : 'natur', t: 0, klar: false, fore: pet.frisyr ? { ...pet.frisyr } : null };
    tussar.length = 0;
    tSay($t`${pet.name}! Upp på bordet med dig. Först ett bad …`, 2.4);
  }
  function klart() {
    const sq = seq; if (!sq || sq.klar) return;
    sq.klar = true;
    S.trim(sq.pet.id, sq.s, sq.f, g.day);
    const F = frisyrById(sq.s), namn = sq.pet.name;
    const h = g.glad?.(3, $t('Ditt djur blev fint i trimmaren'), 'trimmare', 3) || 0;
    play('fanfare');
    tSay(sq.s ? $t`Tadaa! ${namn} är jättefin!` : $t`Tadaa! ${namn} är sig själv igen.`, 3);
    toast((sq.s ? $t`✨ ${namn} fick ${F.icon} ${F.namn}${sq.f !== 'natur' ? ` (${fargById(sq.f).namn.toLowerCase()})` : ''}! Frisyren syns hemma, på promenaden och på utställningen.` : $t`🌿 ${namn} är naturlig igen.`) + (h ? ` +${h} 😊` : ''), 'good');
  }

  // ---------- platserna ----------
  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 18, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.tassFran = { trim: true }; A.go('tassbacken'); } },
    { id: 'bord', r: [BORD.x - 24, BORD.y - 40, BORD.x + 24, BORD.y + 4], go: [BORD.x, BORD.y + 14], label: $t('TRIMBORDET – TRIMMA DITT DJUR'), act: oppna },
    { id: 'tova', r: [BORD.x - 42, BORD.y - 34, BORD.x - 24, BORD.y + 2], go: [BORD.x - 30, BORD.y + 14], label: $t('TRIMMAREN TOVA'), act: () => { if (!egna().length || (seq && !seq.klar)) return oppna(); tSay(TOVA_SAY[sayIdx++ % TOVA_SAY.length]); } },
    { id: 'bok', r: [BOK.x - 2, BOK.y, BOK.x + 3 * (BOK.cw + 2), BOK.y + 2 * (BOK.ch + 4) + 2], go: [BOK.x + 40, WALL_Y + 12], label: $t('FRISYRVÄGGEN'), act: oppna },
    { id: 'bad', r: [BAD.x0, BAD.y - 30, BAD.x1, BAD.y + 2], go: [(BAD.x0 + BAD.x1) / 2, BAD.y + 12], label: $t('BADKARET'), act: () => tSay($t('Badet ingår alltid! Varmt vatten och schampo som luktar äpple. 🍏'), 3) },
    { id: 'hylla', r: [HYLLA.x0, 8, HYLLA.x1, WALL_Y], go: [(HYLLA.x0 + HYLLA.x1) / 2, WALL_Y + 18], label: $t('SCHAMPO OCH ROSETTER'), act: () => tSay($t('Rosetterna finns i sex färger – välj Rosett vid trimbordet!'), 3) },
    { id: 'kund', r: [BANK.x0 + 36, BANK.y - 26, BANK.x0 + 70, BANK.y + 4], go: [BANK.x0 + 56, BANK.y + 14], label: $t('EN KUND SOM VÄNTAR'), act: () => { play('click'); talk.say($t('VOFF!'), () => ({ x: BANK.x0 + 58, y: BANK.y - 24 }), 2, { animal: true, silent: true }); } },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };

  // ---------- ritning ----------
  const fasOf = (tt) => FASER.find(([a, b]) => tt >= a && tt < b)?.[2] || 'klar';
  function bordsDjur() {
    if (seq) {
      const f = fasOf(seq.t), ny = seq.klar || seq.t >= 5.2;
      const fr = ny ? (seq.s ? { s: seq.s, f: seq.f, d: g.day } : undefined) : seq.fore || undefined;
      return { pet: { ...seq.pet, frisyr: fr }, anim: f === 'klar' || f === 'fon' ? 'happy' : 'idle', fas: f };
    }
    // salongens egen pudel: ny frisyr var åttonde sekund
    const k = Math.floor(husT / 8) % FRISYRER.length, F = FRISYRER[k];
    return { pet: { ...HUSHUND, frisyr: { s: F.id, f: FARGER[1 + (k % 6)].id } }, anim: 'idle', fas: (husT % 8) < 2.4 ? 'klipp' : null };
  }
  function drawBord(ctx) {
    const { x, y } = BORD;
    // bordet: gummimatta på stålskiva, hydraulpelaren och trimarmen med öglan (cachad bild, skuggan ligger i BG)
    put(ctx, bordBild(), x, y);
    const B = bordsDjur(), bx = x - 2, by = y - 20;
    drawPet(ctx, bx, by, B.pet, B.anim, t, 'right');
    // effekterna: bubblor, fönens luft, saxen och tussarna, gnistor
    if (B.fas === 'bad') for (let k = 0; k < 9; k++) { const u = (t * 0.8 + k / 9) % 1, ex = bx - 10 + ((k * 7) % 22), ey = by - 4 - u * 18; ctx.fillStyle = `rgba(255,255,255,${(0.9 - u * 0.6).toFixed(2)})`; ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2); ctx.fillStyle = 'rgba(140,200,240,.6)'; ctx.fillRect(Math.round(ex) + 1, Math.round(ey) + 1, 1, 1); }
    if (B.fas === 'fon') for (let k = 0; k < 6; k++) { const u = (t * 2.2 + k / 6) % 1; ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(FON.x - 8 - u * 26), Math.round(FON.y - 30 + (k % 3) * 3 - u * 2), 4, 1); }
    if (B.fas === 'klipp') {
      const sx = bx + Math.round(Math.sin(t * 3) * 6), sy = by - 16 + Math.round(Math.cos(t * 2.3) * 3), open = Math.floor(t * 10) % 2;
      ctx.fillStyle = '#c8ccd4'; ctx.fillRect(sx, sy, 5, 1); ctx.fillRect(sx, sy + (open ? 2 : 1), 5, 1); ctx.fillStyle = '#d84a8a'; ctx.fillRect(sx - 3, sy - 1, 3, 2); ctx.fillRect(sx - 3, sy + (open ? 2 : 1), 3, 2);
      if (Math.random() < 0.15 && tussar.length < 40) tussar.push({ x: bx - 8 + Math.random() * 16, y: by - 10, vy: 6 + Math.random() * 8, c: B.pet.species === 'hund' ? '#e8dcc8' : '#9aa0aa', y1: y + 2 + Math.random() * 10 });
    }
    if (B.fas === 'klar') for (let k = 0; k < 6; k++) { const an = t * 2 + k; if (Math.sin(t * 7 + k * 2) < 0.3) continue; ctx.fillStyle = k % 2 ? '#ffd23f' : '#ffffff'; const px = Math.round(bx + Math.cos(an) * 14), py = Math.round(by - 10 + Math.sin(an) * 9); ctx.fillRect(px, py, 1, 3); ctx.fillRect(px - 1, py + 1, 3, 1); }
    // Tova vid bordet
    drawPerson(ctx, x - 30, y + 2, TOVA, 'right', B.fas === 'klipp' ? (Math.floor(t * 4) % 2 ? 11 : 9) : B.fas === 'bad' || B.fas === 'fon' ? 9 : Math.sin(t * 1.7) > 0.93 ? 4 : 0);
  }
  function drawFon(ctx) {
    put(ctx, fonBild(), FON.x, FON.y);
  }
  function drawBad(ctx) {
    const { x0, x1, y } = BAD;
    put(ctx, badBild(), x0, y);
    // skum (vitt med blåskugga) och en gul badanka
    for (let k = 0; k < 8; k++) { const fx = x0 + 6 + k * 9 + Math.round(Math.sin(t * 2 + k) * 1), fy = y - 25 - (k % 2); ctx.fillStyle = '#fdfeff'; ctx.fillRect(fx, fy, 4, 2); ctx.fillStyle = '#bcd6e8'; ctx.fillRect(fx + 1, fy + 1, 3, 1); }
    const dx = x0 + 30 + Math.round(Math.sin(t * 0.9) * 10);
    ctx.fillStyle = '#c08c10'; ctx.fillRect(dx, y - 26, 5, 1); ctx.fillRect(dx + 3, y - 29, 3, 1);
    ctx.fillStyle = '#f0c040'; ctx.fillRect(dx, y - 28, 5, 2); ctx.fillRect(dx + 3, y - 30, 3, 1); ctx.fillStyle = '#ffde5c'; ctx.fillRect(dx, y - 28, 2, 1); ctx.fillRect(dx + 3, y - 30, 1, 1);
    ctx.fillStyle = '#e07a2a'; ctx.fillRect(dx + 6, y - 29, 1, 1); ctx.fillStyle = '#2a1c1e'; ctx.fillRect(dx + 4, y - 30, 1, 1);
  }
  function drawDisk(ctx) {
    put(ctx, diskBild(), DISK.x, DISK.y);
  }
  function drawBank(ctx) {
    put(ctx, bankBild(), BANK.x0, BANK.y);
  }
  function drawBok(ctx, on) {
    for (let i = 0; i < 6; i++) {
      const { x, y } = bokRam(i), F = FRISYRER[i];
      ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, BOK.cw - 4, BOK.ch - 4); ctx.clip();
      drawPet(ctx, x + BOK.cw / 2, y + BOK.ch - 3, { ...BOKKATT, frisyr: { s: F.id, f: FARGER[1 + i].id } }, 'sit', 0.5, 'down');
      ctx.restore();
    }
    if (on) { ctx.fillStyle = 'rgba(255,210,63,.25)'; ctx.fillRect(BOK.x - 2, BOK.y, 3 * (BOK.cw + 2) + 2, 2 * (BOK.ch + 4) + 2); }
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(40,16,30,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#d84a8a'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; husT += dt; syncView(); walker.update(dt);
      if (seq && !seq.klar) {
        const f0 = fasOf(seq.t);
        seq.t += dt;
        const f1 = fasOf(seq.t);
        if (f1 !== f0) { const F = FASER.find((q) => q[2] === f1); if (F && f1 !== 'klar') tSay(F[3], 1.6); play(f1 === 'fon' ? 'slide' : 'click'); }
        if (seq.t >= 5.6) klart();
      }
      for (const q of tussar) if (q.y < q.y1) q.y = Math.min(q.y1, q.y + q.vy * dt);
      if (!greeted && t > 0.8) { greeted = true; tSay(egna().length ? TOVA_SAY[0] : $t('Välkommen till Klipp & Klo! Har du ett husdjur så gör vi det jättefint här. ✂️'), 5); sayIdx = 1; }
      const k = lockedCam !== null ? 1 : Math.min(1, dt * 6);
      cam.x += (camTarget() - cam.x) * k;
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      ritaLjusslinga(ctx, t, W, 7);
      const focus = focusSpot();
      drawBok(ctx, focus?.id === 'bok');
      for (const q of tussar) { ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 1); }
      const list = [...folkDrawables(A, t), selfDrawable(A, walker, t)];
      list.push({ fy: BANK.y, draw: () => { drawBank(ctx); drawPerson(ctx, BANK.x0 + 22, BANK.y - 2, KUND, 'down', 5); drawPet(ctx, BANK.x0 + 56, BANK.y + 6, KUNDHUND, 'sit', t, 'left'); } });
      list.push({ fy: DISK.y + DISK.h, draw: () => drawDisk(ctx) });
      list.push({ fy: BORD.y, draw: () => drawBord(ctx) });
      list.push({ fy: FON.y, draw: () => drawFon(ctx) });
      list.push({ fy: BAD.y, draw: () => drawBad(ctx) });
      list.push({ fy: 126, draw: () => ritaKrukvaxt(ctx, 546, 126, 'palm') }, { fy: 116, draw: () => ritaPapperskorg(ctx, 248, 116, 0xd84a8a) });
      list.push({ fy: 186, draw: () => { drawPerson(ctx, 482, 186, BARN, 'left', Math.sin(t * 1.5) > 0.9 ? 4 : 0); put(ctx, korgBild(), 464, 185); drawPet(ctx, 471, 181, BARNKANIN, 'idle', t, 'left'); } });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); },
    _debug: {
      spots: () => spots().map((s) => s.id),
      spot: (id) => {
        const s = spots().find((q) => q.id === id);
        if (!s) return null;
        const x = (s.r[0] + s.r[2]) / 2;
        if (lockedCam === null && (x - cam.x < 8 || x - cam.x > VW - 8)) cam.x = Math.max(0, Math.min(W - VW, x - VW / 2));
        return { x: Math.round(x - cam.x), y: Math.round((s.r[1] + s.r[3]) / 2) };
      },
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      lockCam: (x) => { lockedCam = x === null || x === undefined ? null : Math.max(0, Math.min(W - VW, x)); cam.x = camTarget(); },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
      seq: () => (seq ? { t: seq.t, klar: seq.klar, s: seq.s, f: seq.f, pet: seq.pet.id } : null),
      snabba: () => { if (seq && !seq.klar) { seq.t = 5.59; } },
      tova: () => talk.text?.() ?? null,
    },
  };
}
