// ⚽ MATCHDAGEN PÅ PIXEL ARENA – bilden (ritas av js/scenes/matchdag.js). Vyn från läktaren: himlen efter klockan,
// strålkastarmasterna, bortre läktaren full av folk med banderoller, storbildsskärmen med ställningen och klockan,
// planen i lätt perspektiv (bredare närmast), spelarna som små figurer i lagfärgerna, bollen, den närmaste läktaren
// med supportrarnas ryggar (halsdukar, klappande händer, VÅGEN), klackledaren Kjell med megafonen och knapparna.
// Ett pixelkorn, cachad bakgrund per dagsljus.
import { Pix, SMALL, BIG, ctxText, textW, text, hash, mix } from '../core/floor-pix.js';
import { drawPerson } from '../core/people.js';
import { KBK } from './karta.js';
import { $t } from '../core/i18n.js';
import { ramp, utseende, publikBild, flaggBild, smaFolk, smaUtseende, FOT, SW, SH } from './match-publik.js';

export const FW = 384, FH = 216;
export const PLAN = { y0: 46, y1: 120, cx: 192, topp: 96, botten: 150 };   // halva bredden överst/nederst (perspektiv)
export const LAKTARE = { y0: 128, rader: [136, 154, 172], n: 22 };          // de tre raderna närmast (y = fötter), supportrar per rad
export const BTN = (i) => ({ x: 8 + i * 94, y: 194, w: 86, h: 20 });
export const KJELL = { x: 36, y: 176 };
export const JAG = { x: 192, y: 178 };
const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');

export const halva = (y) => PLAN.topp + (PLAN.botten - PLAN.topp) * ((y - PLAN.y0) / (PLAN.y1 - PLAN.y0));
// planens normerade koordinater (px −1…1 i sidled, py 0…1 uppifrån) → skärmen
export function planXY(px, py) { const y = PLAN.y0 + py * (PLAN.y1 - PLAN.y0); return { x: PLAN.cx + px * halva(y), y }; }

// ---------- bakgrunden (cachad per ljus: 0 dag, 1 kväll, 2 natt) ----------
// Platta ytor med ramper på 3–5 toner, ljus uppifrån vänster, markskugga under det som står på marken.
const BET = { nos: 0xb6b0a6, lj: 0x9e978e, bas: 0x8a837c, sk: 0x726b66, djup: 0x5a5452, fog: 0x7a746e };   // läktarbetongen
const PLAT = { lj: 0xdcd8d0, bas: 0xa8a49c, sk: 0x6c6864 };                                                 // räcken och master
const BG = new Map();
const kantV = (y) => Math.round(PLAN.cx - halva(y)) - 6, kantH = (y) => Math.round(PLAN.cx + halva(y)) + 6;   // gräsets yttre kant
export function paintMatchBg(ljus, motst) {
  const key = ljus + '|' + motst.kort;
  if (BG.has(key)) return BG.get(key);
  const P = new Pix(FW, FH);
  const bort = { troja: motst.troja ?? 0x8a8a94, byxor: motst.byxor ?? 0x3a3a42 };
  const kvall = ljus === 1, natt = ljus === 2, skymd = natt ? 0.42 : kvall ? 0.18 : 0;   // läktarna i kvällsljus
  // himlen i fyra platta band, moln på dagen, stjärnor på natten
  const SKY = ljus === 0 ? [0x5a9ee0, 0x6cace8, 0x82bcee, 0x9ccaf2] : kvall ? [0x3a3a7a, 0x6a4a8a, 0xb06a7a, 0xf09060] : [0x0a1030, 0x0e163a, 0x141e46, 0x1a2652];
  for (let y = 0; y < 46; y++) P.hl(0, y, FW, SKY[Math.min(3, (y / 5) | 0)]);
  if (ljus === 0) for (const [mx, my, mw] of [[52, 3, 22], [250, 6, 16], [338, 2, 26]]) { P.rect(mx + 3, my, mw - 6, 2, 0xfff8ec); P.rect(mx, my + 2, mw, 3, 0xf4f0ea); P.hl(mx + 1, my + 5, mw - 2, 0xcfdcea); P.px(mx + 4, my + 1, 0xffffff); }
  if (natt) for (let k = 0; k < 30; k++) P.px((hash(k, 1, 3) * FW) | 0, (hash(k, 2, 3) * 11) | 0, k % 5 ? 0xd8e0f0 : 0xfff8ec);
  // bortre läktaren (hela bredden): folket på raderna, skuggan under taket, framkanten
  for (let y = 19; y < 44; y++) for (let x = 0; x < FW; x++) { const r = (y - 19) & 3; P.px(x, y, mix(r === 0 ? 0x4a3a44 : r === 3 ? 0x2a2230 : 0x3a2c38, 0x14101e, skymd)); }
  for (let ry = 0; ry < 6; ry++) for (let x = 1; x < FW - 2; x += 4) {
    const y = 20 + ry * 4, xx = x + (ry & 1) * 2, iBort = xx > 292 && xx < 344, v = smaUtseende(xx, ry, 4, iBort ? bort : null);
    if (v.tom) { P.rect(xx - 1, y + 2, 4, 2, mix(iBort ? 0x5a5a66 : KBK.rod, 0x14101e, skymd + 0.2)); continue; }
    smaFolk(P, xx, y, v, v.lage, Math.min(0.6, skymd + (ry < 2 ? 0.28 - ry * 0.12 : 0)));
  }
  P.hl(0, 43, FW, mix(BET.lj, 0x14101e, skymd)); P.hl(0, 44, FW, mix(BET.sk, 0x14101e, skymd)); P.hl(0, 45, FW, mix(BET.djup, 0x14101e, skymd));
  // stewardernas staket mellan hemmaklacken och bortasektionen
  for (let y = 22; y < 43; y++) { P.px(292, y, PLAT.lj); P.px(293, y, PLAT.sk); }
  P.px(290, 38, 0xf0c030); P.px(291, 38, 0xf0c030); P.px(290, 39, 0xc89820); P.px(291, 39, 0xc89820); P.px(290, 37, 0xe0a97f);
  // taket: kant, korrugerad plåt med ribbor, mörk undersida med lampor
  P.hl(0, 11, FW, 0xc4c0c4); for (let y = 12; y < 16; y++) for (let x = 0; x < FW; x++) P.px(x, y, x % 6 === 0 ? 0x66626e : y === 12 ? 0x9a96a0 : 0x807c88);
  P.hl(0, 16, FW, 0x4a4652); P.hl(0, 17, FW, 0x2e2a36); P.hl(0, 18, FW, 0x221e2a);
  for (let x = 10; x < FW; x += 24) { P.px(x, 17, ljus ? 0xfff6c0 : 0xd8d4c8); P.px(x + 1, 17, ljus ? 0xf0d890 : 0xb0aca4); }
  for (const px of [36, 132, 252, 348]) { P.vl(px, 19, 24, mix(PLAT.lj, 0x14101e, skymd)); P.vl(px + 1, 19, 24, mix(PLAT.sk, 0x14101e, skymd)); P.px(px + 2, 42, 0x221e2a); }   // takpelarna
  // banderollerna med ramp och snören
  for (const [bx, s, bg] of [[70, 'KBK', KBK.rod], [240, $t('HEJA'), KBK.svart]]) {
    const w = textW(SMALL, s) + 12, [l, b, m] = bg === KBK.rod ? [KBK.rodL, KBK.rod, 0x5a1020] : [0x3a3036, 0x241c20, 0x140c10];
    P.rect(bx, 30, w, 11, b); P.hl(bx, 30, w, l); P.hl(bx, 40, w, m); P.vl(bx + w - 1, 31, 9, m);
    for (let x = bx + 6; x < bx + w - 4; x += 9) P.vl(x, 31, 9, mix(b, m, 0.5));   // vecken
    P.box(bx + 1, 31, w - 2, 9, 0xf4f1ea); text(P, SMALL, s, bx + 6, 32, 0xf4f1ea);
    P.px(bx - 1, 29, PLAT.lj); P.px(bx + w, 29, PLAT.lj); P.hl(bx, 41, w, 0x1a1420);
  }
  // strålkastarmasterna står på taket: fackverk, lamphuvud och ljusring när det är mörkt
  for (const mx of [20, 364]) {
    for (let y = 2; y < 12; y++) { P.px(mx - 1, y, PLAT.lj); P.px(mx + 1, y, PLAT.sk); P.px(mx, y, y & 1 ? PLAT.bas : PLAT.sk); }
    P.rect(mx - 10, -1, 21, 6, 0x3a3640); P.hl(mx - 10, -1, 21, 0x6a6672); P.hl(mx - 10, 4, 21, 0x24202a);
    for (let i = 0; i < 4; i++) { const on = ljus ? 0xfff6c0 : 0xd8d8e0; P.rect(mx - 9 + i * 5, 0, 4, 3, on); P.px(mx - 9 + i * 5, 0, ljus ? 0xffffff : 0xf0f0f4); P.hl(mx - 9 + i * 5, 2, 4, ljus ? 0xf0d890 : 0xa8a8b4); }
    if (ljus) { P.rect(mx - 13, 6, 27, 2, 0xfff0b0, 0.22); P.rect(mx - 11, 8, 23, 2, 0xfff0b0, 0.12); }
  }
  // storbildsskärmen: ram med ramp, svart ruta (siffrorna ritas levande), två ben
  P.rect(142, 4, 100, 34, 0x2a2a32); P.hl(142, 4, 100, 0x9a9aa4); P.vl(142, 5, 32, 0x6a6a74); P.hl(142, 37, 100, 0x16161c); P.vl(241, 5, 32, 0x1e1e24);
  P.rect(144, 6, 96, 30, 0x0a0a12); for (let x = 150; x < 236; x += 20) P.px(x, 5, 0x5a5a64);
  for (const lx of [176, 206]) { P.vl(lx, 38, 6, PLAT.lj); P.vl(lx + 1, 38, 6, PLAT.bas); P.vl(lx + 2, 38, 6, PLAT.sk); }
  // sidoläktarna längs långsidorna: trappsteg på snedden efter planens kant, folk på varje steg, gång och mur
  for (let y = 46; y < 120; y++) {
    for (const sida of [-1, 1]) {
      const kant = sida < 0 ? kantV(y) : kantH(y), mur = kant + sida * 2, gang = kant + sida * 7;
      for (let x = sida < 0 ? 0 : gang; sida < 0 ? x <= gang : x < FW; x++) {
        const d = (gang - x) * -sida;   // avstånd från gången ut i läktaren
        const r = d & 3; P.px(x, y, mix(r === 0 ? BET.nos : r === 3 ? BET.djup : r === 1 ? BET.lj : BET.sk, 0x14101e, skymd * 0.8));
      }
      for (let i = 1; i <= 4; i++) P.px(kant + sida * (i + 2), y, i === 4 ? 0x5a5452 : 0x8a837c);   // gången
      P.px(kant + sida * 1, y, sida < 0 ? BET.nos : BET.sk); P.px(kant + sida * 2, y, sida < 0 ? BET.lj : BET.djup);   // låga muren
    }
  }
  for (const sida of [-1, 1]) for (let y = 47; y < 118; y += 4) {
    const gang = (sida < 0 ? kantV(y) : kantH(y)) + sida * 7;
    if (y >= 78 && y < 84) continue;   // tvärgången
    for (let j = 0; ; j++) {
      const x = gang + sida * (2 + j * 4) - (sida < 0 ? 2 : 0); if (x < 1 || x > FW - 3) break;
      const v = smaUtseende(x, y, 9, null); if (v.tom) continue;
      smaFolk(P, x, y, v, v.lage, skymd * 0.6);
    }
  }
  for (const sida of [-1, 1]) { const g = (sida < 0 ? kantV(98) : kantH(98)) + sida * 22, gx = sida < 0 ? g - 6 : g; P.rect(gx, 94, 8, 8, 0x1a1420); P.hl(gx, 94, 8, BET.nos); P.vl(gx, 95, 7, BET.lj); P.vl(gx + 7, 95, 7, BET.djup); P.hl(gx + 1, 101, 6, 0x2a2230); }   // utgången
  // planen: klippta ränder i två platta toner, tuvor, slitna fläckar framför målen, mörkare gräs utanför linjerna
  const G = { a: 0x3e8e3a, b: 0x4aa244, ut: 0x367f34, tuva: 0x5cb452, tuvaM: 0x30722e };
  for (let y = PLAN.y0; y <= PLAN.y1; y++) {
    const h = halva(y), rand = Math.floor((y - PLAN.y0) / 7) & 1;
    for (let x = kantV(y); x <= kantH(y); x++) P.px(x, y, Math.abs(x - PLAN.cx) <= h ? (rand ? G.a : G.b) : G.ut);
  }
  for (let y = PLAN.y0 + 2; y < PLAN.y1; y += 3) for (let x = kantV(y); x < kantH(y); x += 5) {
    const hh = hash(x, y, 6); if (hh < 0.7) continue;
    const xx = x + ((hh * 40) | 0) % 4; P.px(xx, y, G.tuva); P.px(xx, y + 1, G.tuvaM);
  }
  for (const sida of [-1, 1]) {
    const m = planXY(sida * 0.86, 0.5), r = 3 + Math.round(halva(m.y) / 50);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -r - 3; dx <= r + 3; dx++) { const t = (dx * dx) / ((r + 3) * (r + 3)) + (dy * dy) / 9; if (t < 1) P.px(Math.round(m.x) + dx, Math.round(m.y) + dy, t < 0.45 ? 0x8a9a52 : 0x6aa04a); }
  }
  // skuggan av reklamskyltarna på gräset
  P.hl(PLAN.cx - PLAN.topp - 2, PLAN.y0 - 1, PLAN.topp * 2 + 2, 0x2e6a2c); P.hl(PLAN.cx - PLAN.topp - 2, PLAN.y0 - 2, PLAN.topp * 2 + 2, 0x24502a);
  const lin = 0xf4f1ea;
  for (let y = PLAN.y0; y <= PLAN.y1; y++) { const h = halva(y); P.px(Math.round(PLAN.cx - h), y, lin); P.px(Math.round(PLAN.cx + h), y, lin); P.px(PLAN.cx, y, lin); }
  for (let x = PLAN.cx - PLAN.topp; x <= PLAN.cx + PLAN.topp; x++) P.px(x, PLAN.y0, lin);
  for (let x = PLAN.cx - PLAN.botten; x <= PLAN.cx + PLAN.botten; x++) P.px(x, PLAN.y1, lin);
  for (let a = 0; a < 64; a++) { const an = a / 64 * Math.PI * 2; const y = (PLAN.y0 + PLAN.y1) / 2 + Math.sin(an) * 12; P.px(Math.round(PLAN.cx + Math.cos(an) * 26), Math.round(y), lin); }
  P.px(PLAN.cx, (PLAN.y0 + PLAN.y1) >> 1, lin);
  // straffområdena, straffpunkterna, hörnflaggorna och målen (vänster = KBK försvarar, höger = bortalagets mål)
  for (const sida of [-1, 1]) {
    const q0 = planXY(sida * 0.72, 0.25), q1 = planXY(sida * 0.72, 0.75);
    for (let y = Math.round(q0.y); y <= Math.round(q1.y); y++) P.px(Math.round(PLAN.cx + sida * 0.72 * halva(y)), y, lin);
    for (const py of [0.25, 0.75]) { const a = planXY(sida * 0.72, py), b = planXY(sida, py); for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) P.px(Math.round(x), Math.round(a.y), lin); }
    const sp = planXY(sida * 0.82, 0.5); P.px(Math.round(sp.x), Math.round(sp.y), lin);
    for (const py of [0, 1]) { const c = planXY(sida, py), x = Math.round(c.x), y = Math.round(c.y); P.vl(x, y - 5, 5, 0xe8e4dc); P.rect(x + (sida < 0 ? 1 : -2), y - 5, 2, 2, 0xf0c030); P.px(x + (sida < 0 ? 1 : -2), y - 4, 0xc89820); P.px(x + 1, y, 0x2e6a2c); }
    const m0 = planXY(sida, 0.38), m1 = planXY(sida, 0.62);
    for (let y = Math.round(m0.y); y <= Math.round(m1.y); y++) {
      const x = Math.round(PLAN.cx + sida * halva(y));
      P.px(x + sida * 2, y, (y & 1) ? 0xc8c4bc : 0x2e6a2c); P.px(x + sida * 3, y, (y & 1) ? 0x2e6a2c : 0xc8c4bc);   // nätet
      P.px(x + sida * 4, y, sida < 0 ? 0xf4f1ea : 0xc8c4bc);   // bakre stolpen
    }
    P.hl(Math.min(m0.x, m0.x + sida * 4), Math.round(m0.y), 5, 0xf4f1ea); P.hl(Math.min(m1.x, m1.x + sida * 4), Math.round(m1.y), 5, 0xf4f1ea);
    P.hl(Math.min(m1.x, m1.x + sida * 4) + 1, Math.round(m1.y) + 1, 5, 0x24502a);
  }
  // reklamskyltarna längs bortre långsidan, med ramp och en enkel logga
  for (let x = PLAN.cx - PLAN.topp - 2, k = 0; x < PLAN.cx + PLAN.topp; x += 32, k++) {
    const c = [0x2a5aa8, 0xf0c030, 0xd8343c, 0x46a35a][k % 4], [l, b, m] = ramp(c);
    P.rect(x, PLAN.y0 - 7, 30, 6, b); P.hl(x, PLAN.y0 - 7, 30, l); P.hl(x, PLAN.y0 - 2, 30, m); P.vl(x + 29, PLAN.y0 - 6, 4, m);
    P.rect(x + 4, PLAN.y0 - 5, 4, 2, 0xf4f1ea); P.px(x + 5, PLAN.y0 - 5, mix(c, 0xf4f1ea, 0.5)); P.rect(x + 10, PLAN.y0 - 5, 16, 2, mix(c, 0xffffff, 0.6)); P.hl(x + 10, PLAN.y0 - 4, 10, mix(c, 0xffffff, 0.35));
  }
  // läktaren närmast: räcket, betongmuren och trappstegen i betong (nos, steg, skugga, fog) med detaljer
  const STEG = [128, 140, 158, 176, 194, 212];
  for (let y = 120; y < FH; y++) {
    let i = 0; while (i < STEG.length - 1 && y >= STEG[i + 1]) i++;
    const d = y - STEG[i], len = (STEG[i + 1] ?? FH + 4) - STEG[i];
    const c = y < 128 ? (y < 122 ? 0x2a2632 : y === 122 ? BET.nos : y === 127 ? BET.djup : BET.lj) : d === 0 ? BET.nos : d === 1 ? BET.lj : d >= len - 1 ? BET.djup : d >= len - 3 ? BET.sk : BET.bas;
    P.hl(0, y, FW, c);
  }
  for (let i = 0; i < STEG.length - 1; i++) {
    const y0 = STEG[i], y1 = STEG[i + 1];
    for (let x = 24 + (i * 19) % 48; x < FW; x += 48) { P.vl(x, y0 + 2, y1 - y0 - 3, BET.fog); P.px(x + 1, y0 + 2, BET.lj); }   // fogarna
    for (let x = 40 + i * 31; x < FW; x += 128) { P.hl(x, y0, 8, 0xe0b030); P.hl(x, y0 + 1, 8, 0xb08820); }               // gula stegkanter
    for (let k = 0; k < 5; k++) { const h = hash(k, i, 21), x = (h * FW) | 0, y = y0 + 3 + ((hash(k, i, 22) * (y1 - y0 - 6)) | 0); P.px(x, y, BET.sk); if (h > 0.5) { P.px(x + 1, y, BET.sk); P.px(x + 1, y + 1, BET.djup); } }   // fläckar
    for (let k = 0; k < 2; k++) { const x = (hash(k, i, 23) * (FW - 8)) | 0, y = y0 + 4; P.line(x, y, x + 3, y + 2, BET.djup); P.line(x + 3, y + 2, x + 5, y + 2, BET.djup); }   // sprickor
  }
  P.rect(0, 120, FW, 2, 0x2a2632);
  for (let x = 0; x < FW; x += 48) { P.vl(x + 30, 123, 4, BET.fog); }
  // krossbarriärerna framför rad 2 och 3 (syns mellan supportrarna) och deras skuggor
  for (const ry of [LAKTARE.rader[1], LAKTARE.rader[2]]) {
    const top = ry - 16, mark = ry - 5;
    P.hl(0, top, FW, PLAT.lj); P.hl(0, top + 1, FW, PLAT.bas); P.hl(0, top + 2, FW, PLAT.sk);
    for (let x = 14; x < FW; x += 44) { P.vl(x, top + 3, mark - top - 3, PLAT.bas); P.vl(x + 1, top + 3, mark - top - 3, PLAT.sk); P.hl(x - 1, mark, 4, PLAT.sk); P.hl(x + 2, mark + 1, 3, BET.djup); }
  }
  // räcket överst: ledstång, stolpar och mittstång
  P.hl(0, 120, FW, PLAT.lj); P.hl(0, 121, FW, PLAT.sk);
  for (let x = 6; x < FW; x += 24) { P.vl(x, 122, 4, PLAT.lj); P.vl(x + 1, 122, 4, PLAT.sk); }
  // flaggor som hänger över räcket och skräp på stegen
  for (const [fx, typ] of [[58, 0], [150, 1], [266, 0], [338, 1]]) {
    for (let y = 120; y < 128; y++) for (let x = 0; x < 14; x++) { const r = typ ? ((x >> 2) & 1) : y >= 123 && y <= 124; const veck = (x % 5) === 4; P.px(fx + x, y, r ? (veck ? 0xd8d0c4 : KBK.vit) : veck ? 0x5a1020 : y === 120 ? KBK.rodL : KBK.rod); }
    P.hl(fx, 128, 14, BET.djup);
  }
  const mugg = (x, y) => { P.rect(x, y, 2, 3, 0xf4f1ea); P.px(x, y + 1, KBK.rod); P.px(x + 2, y + 2, BET.djup); P.px(x + 1, y + 3, BET.djup); };
  for (const [x, y] of [[96, 184], [300, 186], [214, 168], [22, 150], [364, 180]]) mugg(x, y);
  for (const [x, y] of [[132, 186], [248, 132]]) { P.rect(x, y, 3, 1, 0xf0e0a0); P.px(x + 1, y + 1, 0xf0e0a0); P.px(x + 3, y + 1, BET.djup); }   // popcorn
  P.rect(330, 188, 6, 2, KBK.rod); P.px(331, 188, KBK.vit); P.px(334, 188, KBK.vit); P.hl(331, 190, 6, BET.djup);   // en tappad halsduk
  P.rect(60, 190, 4, 2, 0xe8e0c8); P.px(61, 190, 0xc89820); P.hl(61, 192, 4, BET.djup);   // biljetten
  // markskuggor där supportrarna står
  for (const s of SUPP) { if (s.rad === 2 && Math.abs(s.x - JAG.x) < 14) continue; const x = Math.round(s.x); P.rect(x - 5, s.y - 1, 10, 2, 0x2a2026, 0.3); P.rect(x - 4, s.y + 1, 8, 1, 0x2a2026, 0.22); }
  const cv = P.flush(); BG.set(key, cv); return cv;
}

// ---------- storbildsskärmen (levande) ----------
export function drawTavla(ctx, S, motst, minut, info) {
  const x = 144, y = 6;
  ctxText(ctx, SMALL, 'KBK', x + 6, y + 4, '#f4f1ea');
  ctxText(ctx, SMALL, motst.kort, x + 96 - 6 - textW(SMALL, motst.kort), y + 4, '#f4f1ea');
  const s = `${S.kbk} – ${S.gast}`; ctxText(ctx, BIG, s, x + 48 - (textW(BIG, s) >> 1), y + 3, '#ffd23f');
  const m = `${minut}'`; ctxText(ctx, SMALL, m, x + 48 - (textW(SMALL, m) >> 1), y + 16, '#8ae08a');
  if (info) { ctx.fillStyle = '#ffd23f'; const w = Math.min(92, textW(SMALL, info)); ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 22, 92, 8); ctx.clip(); ctxText(ctx, SMALL, info, x + 48 - (w >> 1), y + 23, '#ffd23f'); ctx.restore(); }
}

// ---------- spelarna på planen ----------
export function drawSpelare(ctx, p, farg, skala = 1) {
  const { x, y } = planXY(p.x, p.y), s = 0.7 + p.y * 0.6;   // större ju närmare
  const h = Math.round(6 * s * skala), w = Math.max(2, Math.round(3 * s));
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y), w + 2, 1);
  ctx.fillStyle = css(farg.byxor); ctx.fillRect(Math.round(x - w / 2), Math.round(y - h * 0.4), w, Math.round(h * 0.4));
  ctx.fillStyle = css(farg.troja); ctx.fillRect(Math.round(x - w / 2), Math.round(y - h * 0.8), w, Math.round(h * 0.4) + 1);
  ctx.fillStyle = css(farg.hud); ctx.fillRect(Math.round(x - w / 2) + (w > 2 ? 1 : 0), Math.round(y - h), Math.max(1, w - (w > 2 ? 2 : 0)), Math.max(1, Math.round(h * 0.25)));
  if (p.jubel) { ctx.fillStyle = css(farg.hud); ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y - h - 2), 1, 2); ctx.fillRect(Math.round(x + w / 2), Math.round(y - h - 2), 1, 2); }
}
export function drawBoll(ctx, b) {
  const { x, y } = planXY(b.x, b.y), h = b.h || 0;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(x) - 1, Math.round(y), 2, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y - 2 - h), 2, 2); ctx.fillStyle = '#1a1414'; ctx.fillRect(Math.round(x), Math.round(y - 2 - h), 1, 1);
}

// ---------- läktaren närmast: supportrarnas ryggar (stadens figurer i mindre skala, js/arenan/match-publik.js) ----------
const SUPP = Array.from({ length: LAKTARE.rader.length * LAKTARE.n }, (_, i) => {
  const rad = (i / LAKTARE.n) | 0, k = i % LAKTARE.n, h1 = hash(k, rad, 11);
  return { i, rad, k, x: 4 + k * 17.6 + (rad % 2) * 8 + Math.round((h1 - 0.5) * 4), y: LAKTARE.rader[rad], u: utseende(k, rad) };
});
export function drawLaktare(ctx, { t, klapp, vag, jubel, suck, hoppa }) {
  for (const s of SUPP) {
    if (s.rad === 2 && Math.abs(s.x - JAG.x) < 14) continue;   // platsen där man själv står
    let upp = 0, vagTopp = false;
    if (vag != null) { const d = Math.abs(s.k / LAKTARE.n - vag); if (d < 0.14) upp = Math.round(Math.cos(d / 0.14 * Math.PI / 2) * 6); vagTopp = d < 0.07; }
    if (jubel > 0) upp = Math.max(upp, ((Math.floor(t * 8) + s.k) & 1) ? 5 : 2);
    if (hoppa) upp = Math.max(upp, Math.round(Math.abs(Math.sin(t * 6 + s.k)) * 4));
    const klappar = klapp > 0 && ((s.k * 3 + Math.floor(t * 9)) % 3 !== 0);
    let pose = s.u.flagga ? 'flagga' : 'rest';
    if (jubel > 0 || vagTopp) pose = 'jubel';
    else if (suck > 0 && (s.k % 4 === 0)) pose = 'suck';
    else if (klappar && !s.u.flagga) pose = ((Math.floor(t * 6) + s.k) & 1) ? 'klappB' : 'klappA';
    const bild = publikBild(s.i, s.u, pose), x = Math.round(s.x) - 9, y = s.y - upp - FOT;
    ctx.drawImage(bild.c, bild.sx, 0, SW, SH, x, y, SW, SH);
    if (s.u.flagga && bild.hand) ctx.drawImage(flaggBild(s.u.flagga, (Math.floor(t * 3) + s.k) & 1), x + bild.hand.x - 1, y + bild.hand.y - 26);
  }
}
// man själv: ryggen mot kameran med KBK-halsduk, klappar/jublar/vågar
export function drawJag(ctx, look, { t, pose, vagUpp }) {
  let frame = 0, dy = 0;
  if (pose === 'klappa') frame = (Math.floor(t * 8) & 1) ? 10 : 0;
  else if (pose === 'heja') { frame = 10; dy = -Math.round(Math.abs(Math.sin(t * 10)) * 3); }
  else if (pose === 'vagen') { frame = 10; dy = -vagUpp; }
  else if (pose === 'sjung') { frame = 11; dy = -Math.round(Math.abs(Math.sin(t * 5)) * 2); }
  drawPerson(ctx, JAG.x, JAG.y + dy, look, 'up', frame);
  ctx.fillStyle = css(KBK.vit); ctx.fillRect(JAG.x - 6, JAG.y + dy - 30, 12, 3); ctx.fillStyle = css(KBK.rod); ctx.fillRect(JAG.x - 4, JAG.y + dy - 30, 2, 3); ctx.fillRect(JAG.x + 1, JAG.y + dy - 30, 2, 3);   // halsduken
}
export function drawKjell(ctx, look, cue, chants) {
  drawPerson(ctx, KJELL.x, KJELL.y, look, 'right', cue ? 11 : 0);
  ctx.fillStyle = '#e8c050'; ctx.fillRect(KJELL.x + 6, KJELL.y - 24, 6, 4); ctx.fillStyle = '#1c1a20'; ctx.fillRect(KJELL.x + 4, KJELL.y - 23, 2, 2);
  if (!cue) return;
  const ch = chants.find((q) => q.id === cue.id), txt = cue.text, w = textW(SMALL, txt) + 22, x = KJELL.x + 14, y = KJELL.y - 62;
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 18); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 16); ctx.fillRect(x + w, y + 1, 1, 16); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 18, w - 2, 1);
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 2, y + 12, 2, 2); ctx.fillRect(x - 4, y + 14, 2, 2);
  ch.ikon.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'k') { ctx.fillStyle = '#1c1a20'; ctx.fillRect(x + 4 + i, y + 3 + j, 1, 1); } });
  ctxText(ctx, SMALL, txt, x + 15, y + 4, '#1c1a20');
  const k = Math.max(0, cue.t / cue.dur);
  ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 19, w, 3); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(x, y + 19, Math.round(w * k), 3);
}
export function drawKnappar(ctx, chants, pose, streak) {
  chants.forEach((ch, i) => {
    const B = BTN(i), het = pose === ch.id;
    ctx.fillStyle = het ? '#f0c030' : '#2a2436'; ctx.fillRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = het ? '#fff0a0' : '#a8303e'; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h);
    ch.ikon.forEach((r, j) => { for (let k = 0; k < 7; k++) if (r[k] === 'k') { ctx.fillStyle = het ? '#1c1a20' : '#f4f1ea'; ctx.fillRect(B.x + 8 + k * 2, B.y + 3 + j * 2, 2, 2); } });
    ctxText(ctx, BIG, ch.namn, B.x + 28, B.y + 6, het ? '#1c1a20' : '#f4f1ea');
    ctxText(ctx, SMALL, String(i + 1), B.x + B.w - 8, B.y + 2, het ? '#1c1a20' : '#8a8a92');
  });
  if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 130, '#ffd23f'); }
}
// stämningsmätaren uppe till höger
export function drawStamning(ctx, v) {
  const x = FW - 96, y = 6, w = 88;
  ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect(x - 4, y - 2, w + 8, 20);
  ctxText(ctx, SMALL, $t('STÄMNING'), x, y, '#f4f1ea');
  ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 10, w, 5);
  ctx.fillStyle = v > 66 ? '#46a35a' : v > 33 ? '#f0c030' : '#e04848'; ctx.fillRect(x, y + 10, Math.round(w * v / 100), 5);
  for (let k = 1; k < 4; k++) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + Math.round(w * k / 4), y + 10, 1, 5); }
}
