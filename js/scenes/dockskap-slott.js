// 🏰 SLOTTSVÅNINGEN – Dockskåpets andra köpbara rum (v0.173). En tronsal: stenvalv med två höga bågfönster, röd matta
// över ett schackrutigt marmorgolv och guldlist längs väggen. Sakerna ritas här (Pix) som i trädgården
// (dockskap-ute.js): tronen (säte), kristallkronan (hänger i taket, lyser), rustningen, banderollen, kronan på sin
// kudde, fontänen (vattnet rör sig), himmelssängen (säte), facklorna (tänds och släcks, fladdrar på natten), draken
// (ryker ur näsborrarna) och riddarskölden. Låst (🔒) tills Slottsvåningen är köpt (kop.js 'dock.slott', 39 kr).
//
// Omritat helt 2026-12-22 (Carl: «dockskåp 6 måste göras om, det är nästan ingen skillnad»), i Pixelcitys stil som
// trädgården och Landet: varje material har en ramp i 4–6 toner och platta ytor, ljuset kommer uppifrån vänster,
// sakerna har en kontur i en mörkare ton av grannfärgen (aldrig svart) och en markskugga. Bakgrunden: kvaderstenar
// med fasade kanter under en tandsnittslist, pelare med kapitäl och bas, två djupa bågfönster med blyinfattat glas och
// utsikt (kullar och ett slott i fjärran; på natten månen och stjärnorna), ett rött draperi med kronan bakom tronen,
// en sockel med fält och guldlist, och ett lugnt marmorgolv i perspektiv (stora plattor, få ådror) med solljus från
// fönstren och en röd matta med guldbård och en medaljong.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t, $n } from '../core/i18n.js';

export const FW = 384, FH = 216, WALL_Y = 86;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// dithrad ton (bara i mjuka övergångar som himlen) och platt ton (allt annat)
const tone = (pal, v, x, y) => { const t = clamp(v, 0, 0.999) * (pal.length - 1), i = Math.floor(t); return pal[Math.min(pal.length - 1, i + (t - i > bayer(x, y) ? 1 : 0))]; };
const tq = (pal, v) => pal[clamp(Math.round(v * (pal.length - 1)), 0, pal.length - 1)];

export const SLOTT_RUM = { id: 'slott', ik: '🏰', name: $n('SLOTTSVÅNINGEN'), ute: true, kop: 'slott', wall: 0xb8b0a0, wallDk: 0x8a8278, floorA: 0xf0ece4, floorB: 0x3a3438, windows: [], view: 'sky' };

// ---------- paletterna (mörk → ljus) ----------
const STEN = [0x4a4038, 0x685c50, 0x887a68, 0xa69880, 0xc2b59a, 0xddd2b8];   // väggens kvadersten
const PEL = [0x5e5446, 0x82766a, 0xa69a86, 0xc6bca4, 0xe0d8c2, 0xf4eedc];    // pelare, fönsteromfattning (ljusare kalksten)
const GULD = [0x5a3c0c, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];
const ROD = [0x3e0812, 0x6a101c, 0x9a1a26, 0xc42c36, 0xe85a5a];
const LJ = [0x9e8e76, 0xc0b29a, 0xd8ccb6, 0xe8e0cc, 0xf6f0e2];               // ljus marmor
const MO = [0x1e1a22, 0x2c262e, 0x3c343e, 0x4e4550, 0x645a64];               // mörk marmor
const STAL = [0x343a46, 0x515a68, 0x7a8492, 0xa8b2be, 0xd2dae2, 0xf4f8fc];
const TRA = [0x2e1a10, 0x4a2c18, 0x6a4024, 0x8c5a32, 0xb07a48];
const JARN = [0x18161c, 0x28252e, 0x3a3640, 0x524c58];
const BLY = 0x3a3440;
const FJ = [0x2e2a34, 0x464050, 0x5e5868, 0x7a7484];   // facklans smide (ljusare än JARN så att det syns mot stenen)

// ---------- bakgrunden ----------
// golvet i perspektiv: flyktpunkt långt ovanför bilden; Z = djup (0 vid väggen, växer framåt), U = sidled i plattor
const VY = -300, KZ = 8424, SU = 12.9, CX = 192;
const D = (y) => y - VY;
const Z0 = KZ / D(WALL_Y);
const golvZ = (y) => Z0 - KZ / D(y);
const golvU = (x, y) => (x - CX) * SU / D(y);
const platta = (x, y) => [Math.floor(golvU(x, y) + 0.5), Math.floor(golvZ(y))];
const MATTA_U = 1.5;    // mattans halva bredd i plattor (kanterna ligger i fogarna)

// fönstrens öppning: rundbåge med radien w/2 ovanpå raka sidor
const FONSTER = [{ x: 92, y: 12, w: 36, h: 56, vy: 'borg' }, { x: 256, y: 12, w: 36, h: 56, vy: 'sjo' }];
function iBage(f, x, y, r) {   // r = hur långt ut från öppningens kant (negativt = inåt)
  const cx = f.x + f.w / 2, R = f.w / 2 + r, ys = f.y + f.w / 2;
  if (y > f.y + f.h + Math.max(0, r) || Math.abs(x + 0.5 - cx) > R) return false;
  if (y + 0.5 >= ys) return true;
  return Math.hypot(x + 0.5 - cx, y + 0.5 - ys) <= R;
}

// borgen i fjärran (vänstra fönstret): två torn med spetsiga tak, en mur med tinnar och ett fönster, en flagga.
// Ger 0 = ingenting, 1 = ljus sida, 2 = skuggsida, 3 = tak, 4 = fönster, 5 = flaggan
function borg(lx, ly, hor) {
  const gy = hor - 3, rad = gy - ly;
  if (lx >= 4 && lx <= 6) { if (rad >= 0 && rad <= 10) return lx <= 5 ? 1 : 2; if (rad === 11 && lx >= 3) return 3; if (rad === 12 || (rad === 13 && lx === 5)) return 3; }
  if (lx === 3 && rad === 11) return 3; if (lx === 7 && rad === 11) return 3;
  if (lx >= 7 && lx <= 12) { if (lx === 10 && (rad === 3 || rad === 4)) return 4; if (rad >= 0 && rad <= 6) return lx <= 9 ? 1 : 2; if (rad === 7 && lx % 2) return lx <= 9 ? 1 : 2; }
  if (lx >= 13 && lx <= 15) { if (rad >= 0 && rad <= 12) return lx <= 14 ? 1 : 2; if (rad === 14 || (rad === 15 && lx === 14)) return 3; if (lx === 14 && (rad === 16 || rad === 17)) return 3; if (lx === 15 && rad === 17) return 5; }
  if ((lx === 12 || lx === 16) && rad === 13) return 3; if (lx >= 13 && lx <= 15 && rad === 13) return 3;
  return 0;
}
// utsikten genom ett fönster: himmel, moln, kullar, ett slott i fjärran (vänster) eller en sjö med skog (höger)
function utsikt(f, x, y, night) {
  const lx = x - f.x, ly = y - f.y, hor = 38;   // horisonten
  const kulle1 = hor - 3 - Math.round(4 * Math.sin(lx * 0.16 + (f.vy === 'borg' ? 0.5 : 2.2)) + 2 * Math.sin(lx * 0.41));
  const kulle2 = hor + 5 - Math.round(3 * Math.sin(lx * 0.12 + 1.4));
  if (night) {
    if (ly >= kulle2) return ly === kulle2 ? 0x24304a : 0x161e30;
    if (ly >= kulle1) return ly === kulle1 ? 0x30405e : 0x1e2840;
    if (f.vy === 'borg') { const b = borg(lx, ly, hor); if (b) return b === 4 ? 0xffd27a : b === 1 ? 0x2c3654 : 0x222a44; }   // borgen i fjärran med ett tänt fönster
    if (f.vy === 'sjo') { const mx = f.x + 23, my = f.y + 14, d = Math.hypot(x + 0.5 - mx, y + 0.5 - my); if (d < 4) return Math.hypot(x + 1.5 - mx, y - 0.5 - my) < 3.4 ? 0xfaf2d0 : 0xd8cca0; if (d < 6) return mix(0x1c2a52, 0x6070a0, 0.35); }
    if (hash(x, y, 77) > 0.975) return hash(x, y, 78) > 0.5 ? 0xfff6d8 : 0xc8d4ff;
    return tone([0x0c1028, 0x121a3a, 0x1a2650, 0x263666], ly / hor, x, y);
  }
  if (ly >= kulle2) {   // den närmaste kullen: gräs med träd
    if (f.vy === 'sjo' && ly >= kulle2 + 3 && ly <= kulle2 + 6 && lx > 4 && lx < 30) return ly === kulle2 + 3 ? 0xd6ecf8 : 0x7ab4dc;   // sjön
    return ly === kulle2 ? 0x8ac060 : ly < kulle2 + 3 ? 0x6aa24e : 0x5a8e44;
  }
  if (ly >= kulle1) return ly === kulle1 ? 0xb4cede : 0x94b4c8;   // kullarna i fjärran, blåa av luften
  if (f.vy === 'borg') { const b = borg(lx, ly, hor); if (b) return [0, 0xc6d0dc, 0x9eaabe, 0x7484a6, 0x5a6884, 0xd04040][b]; }
  if (f.vy === 'sjo' && ly < kulle2 && ly >= kulle2 - 4 && (lx % 4 === 1 || lx % 4 === 2) && lx > 14) return ly === kulle2 - 4 ? null : lx % 4 === 1 ? 0x4a7e48 : 0x3a6a3c;   // granarna
  const moln = (mx, my, w) => { const dx = lx - mx, dy = ly - my; return dy >= 0 && dy < 3 && dx >= -dy && dx < w - dy ? (dy === 2 ? 0xd6e4f0 : 0xfafcff) : null; };
  const m = moln(f.vy === 'borg' ? 4 : 14, 13, 10) || moln(f.vy === 'borg' ? 20 : 3, 24, 8);
  if (m) return m;
  return tone([0x5a94d4, 0x72a8e0, 0x8cbcea, 0xa8d0f2, 0xc8e2f8], ly / hor, x, y);
}

export function slottBg(_tema, night) {
  const P = new Pix(FW, FH), fast = new Uint8Array(FW * FH);   // fast = målat i nattens färger redan (fönstren)
  // --- taklisten med tandsnitt (y 0–8)
  for (let x = 0; x < FW; x++) {
    P.vl(x, 0, 2, 0x2a221c); P.px(x, 2, STEN[4]); P.px(x, 3, STEN[3]);
    const t = x % 6; for (let y = 4; y < 7; y++) P.px(x, y, t < 4 ? (t === 0 ? STEN[4] : y === 6 ? STEN[2] : STEN[3]) : STEN[1]);
    P.px(x, 7, STEN[5]); P.px(x, 8, STEN[1]);
  }
  // --- kvaderstenarna (y 9–71): platta block med ljus kant uppe/vänster och mörk nere/höger, fog i mörk ton
  for (let row = 0, y0 = 9; y0 < 72; row++, y0 += 9) {
    let x0 = -Math.floor(hash(row, 1, 3) * 20);
    for (let b = 0; x0 < FW; b++) {
      const w = 20 + Math.floor(hash(row, b, 4) * 10), h = Math.min(9, 72 - y0);
      let c = mix(STEN[3], STEN[2], hash(row, b, 5) * 0.45);
      const cxb = x0 + w / 2, ycb = y0 + 4;
      c = mul(c, 0.86 + 0.14 * Math.min(1, (ycb - 9) / 30));                                        // taket skuggar de översta raderna
      if (!night) for (const f of FONSTER) { const d = Math.abs(cxb - (f.x + f.w / 2)); if (d < 44) c = mix(c, 0xf0e2c4, 0.1 * (1 - d / 44)); }   // ljuset från fönstren
      const hi = mix(c, STEN[5], 0.5), lo = mul(c, 0.82), fog = STEN[1];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = x0 + i, y = y0 + j; if (x < 0 || x >= FW) continue;
        P.px(x, y, j === h - 1 || i === w - 1 ? fog : j === 0 || i === 0 ? hi : j === h - 2 || i === w - 2 ? lo : c);
      }
      if (hash(row, b, 6) > 0.86) { const sx = x0 + 4 + Math.floor(hash(row, b, 7) * (w - 10)); for (let k = 0; k < 4; k++) P.px(sx + k, y0 + 2 + (k >> 1), lo); P.px(sx + 4, y0 + 4, mul(lo, 0.9)); }   // en spricka här och där
      x0 += w;
    }
  }
  // --- draperiet bakom tronen (x 162–221): kappa med guldfrans, veck i fem toner, kronan i guld
  const DX0 = 162, DX1 = 222;
  for (let x = DX0; x < DX1; x++) {
    const u = (x - DX0) / (DX1 - DX0), v = 0.52 + 0.32 * Math.sin(u * Math.PI * 6 - 0.6) - u * 0.12;
    const c = tq(ROD, x === DX0 ? 0.85 : x === DX1 - 1 ? 0.1 : v);
    for (let y = 15; y < 69; y++) P.px(x, y, y > 64 ? mul(c, 0.9) : c);
    P.px(x, 69, GULD[x % 3 === 0 ? 1 : 2]); P.px(x, 70, x % 2 ? GULD[3] : GULD[1]); if (x % 3 === 0) P.px(x, 71, GULD[1]);   // fransen
    // kappan överst: rak list i guld och en bågad kant med tofsar
    P.px(x, 9, GULD[4]); P.px(x, 10, GULD[3]); P.px(x, 11, GULD[1]);
    const ph = (x - DX0) % 12, bot = 15 + Math.round(2 * Math.sin(ph / 12 * Math.PI));
    for (let y = 12; y <= bot; y++) P.px(x, y, y === bot ? ROD[0] : y === 12 ? ROD[4] : ROD[3]);
    P.px(x, bot + 1, ph === 6 || ph === 5 ? GULD[3] : ROD[1]); if (ph === 6) { P.px(x, bot + 2, GULD[2]); P.px(x, bot + 3, GULD[1]); } else P.darken(x, bot + 2, 1, 1, 0.82);
  }
  for (let y = 9; y < 71; y++) { P.darken(DX1, y, 1, 1, 0.66); P.darken(DX1 + 1, y, 1, 1, 0.82); }   // draperiets skugga på stenen
  kronMotiv(P, CX - 8, 49);
  // --- pelarna med kapitäl och bas
  for (const [px0, w] of [[-2, 11], [68, 12], [304, 12], [375, 11]]) pelare(P, px0, w);
  // --- bågfönstren: omfattning i kalksten med valvstenar, djup nisch, blyinfattat glas med utsikt, fönsterbänk
  for (const f of FONSTER) {
    const cx = f.x + f.w / 2, ys = f.y + f.w / 2;
    for (let y = f.y - 5; y < f.y + f.h + 1; y++) for (let x = f.x - 5; x < f.x + f.w + 5; x++) {
      if (!iBage(f, x, y, 4)) continue;
      if (iBage(f, x, y, 0)) continue;
      // omfattningen: valvstenar i bågen (fogar radiellt var 20:e grad), kvaderhörn längs sidorna
      let c;
      if (y + 0.5 < ys) {
        const a = Math.atan2(ys - y - 0.5, x + 0.5 - cx), seg = Math.floor(a / (Math.PI / 9)), fr = a / (Math.PI / 9) - seg;
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - ys) - f.w / 2;
        c = fr < 0.09 ? PEL[1] : r > 3.2 ? PEL[2] : r < 1 ? PEL[2] : (x < cx ? PEL[4] : PEL[3]);
        if (seg === 4 && fr > 0.3 && fr < 0.8 && r > 0.6 && r < 3.6) c = PEL[5];   // slutstenen
      } else {
        const k = Math.floor((y - ys) / 7), lng = k & 1, side = x < cx ? -1 : 1, i = side < 0 ? f.x - 1 - x : x - f.x - f.w;
        const ytop = (y - ys) % 7;
        c = ytop === 6 ? PEL[1] : i === 3 && !lng ? STEN[1] : i === (side < 0 ? 3 : 0) ? PEL[2] : ytop === 0 ? PEL[5] : (side < 0 ? PEL[4] : PEL[3]);
        if (!lng && i === 3) continue;   // kortare sten varannan rad
      }
      P.px(x, y, c);
    }
    for (let y = f.y; y <= f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) {
      if (!iBage(f, x, y, 0)) continue;
      const nisch = !iBage(f, x, y, -3);
      if (nisch) {   // nischen: vänstra sidan i skugga, högra i ljus, bågen ovanför i mellanton
        const c = y + 0.5 < ys ? PEL[2] : x < cx ? PEL[1] : PEL[3];
        P.px(x, y, c); continue;
      }
      const lx = x - f.x;
      // mittposten och tvärposten i sten, spröjset i bly, glaset med utsikten
      if (lx === 17 || lx === 18) { P.px(x, y, lx === 17 ? PEL[4] : PEL[2]); continue; }
      if (y === ys + 6) { P.px(x, y, JARN[2]); continue; }
      let c = utsikt(f, x, y, night);
      if (c == null) c = utsikt({ ...f, vy: 'tom' }, x, y, night);
      const a = ((lx + y) % 8 + 8) % 8, b = ((lx - y) % 8 + 8) % 8;
      if (a === 0 || b === 0) c = mix(c, BLY, night ? 0.45 : 0.3);
      else if (!night && hash(Math.floor((lx + y) / 8), Math.floor((lx - y) / 8), 31) > 0.84) c = mix(c, 0xffffff, 0.18);   // ruta som blänker
      P.px(x, y, c); fast[y * FW + x] = night ? 1 : 0;
    }
    // fönsterbänken
    const sy = f.y + f.h + 1;
    P.rect(f.x - 7, sy, f.w + 14, 1, PEL[5]); P.rect(f.x - 7, sy + 1, f.w + 14, 2, PEL[3]); P.rect(f.x - 6, sy + 3, f.w + 12, 1, PEL[1]);
    P.px(f.x - 7, sy + 1, PEL[4]); P.px(f.x + f.w + 6, sy + 1, PEL[2]);
    for (let x = f.x - 5; x < f.x + f.w + 6; x++) P.darken(x, sy + 4, 1, 1, 0.8);
  }
  // --- sockeln (y 72–85): profil, guldlist, försänkta fält, golvlist
  for (let x = 0; x < FW; x++) {
    P.px(x, 72, STEN[5]); P.px(x, 73, STEN[4]); P.px(x, 74, STEN[1]); P.px(x, 75, GULD[3]); P.px(x, 76, GULD[1]);
    for (let y = 77; y < 84; y++) P.px(x, y, STEN[3]);
    P.px(x, 84, STEN[1]); P.px(x, 85, STEN[0]);
  }
  for (let x0 = 4; x0 < FW; x0 += 32) {   // fälten: mörk kant uppe/vänster, ljus nere/höger (de ligger djupare än ramen)
    P.rect(x0, 78, 24, 5, STEN[2]); P.hl(x0, 78, 24, STEN[1]); P.vl(x0, 78, 5, STEN[1]); P.hl(x0 + 1, 82, 23, STEN[4]); P.vl(x0 + 23, 79, 4, STEN[4]);
  }
  // --- golvet: stora marmorplattor i schack, lugna (en ljus kant uppe/vänster, en mörk nere/höger, en enda åder i en del)
  for (let y = WALL_Y; y < FH; y++) for (let x = 0; x < FW; x++) {
    const [tu, tv] = platta(x, y), svart = (tu + tv) & 1, T = svart ? MO : LJ;
    const up1 = platta(x, y - 1), le1 = platta(x - 1, y), dn = platta(x, y + 1), ri = platta(x + 1, y);
    let c = T[2];
    if (up1[1] !== tv || le1[0] !== tu) c = svart ? MO[0] : LJ[0];                              // fogen
    else if (platta(x, y - 2)[1] !== tv || platta(x - 2, y)[0] !== tu) c = T[3];                 // ljus fas
    else if (dn[1] !== tv || ri[0] !== tu) c = T[1];                                             // mörk fas
    else if (hash(tu, tv, 9) < (svart ? 0.3 : 0.5)) {                                            // ådern
      const fu = golvU(x, y) + 0.5 - tu, a = hash(tu, tv, 10), b = hash(tu, tv, 11);
      const fv = (z) => z - tv, vy = 0.2 + 0.6 * (a + (b - a) * fu) + 0.05 * Math.sin(fu * 7 + tu);
      if (fv(golvZ(y)) <= vy && fv(golvZ(y + 1)) > vy) c = svart ? MO[3] : LJ[1];
    }
    P.px(x, y, c);
  }
  // --- mattan: guldkant, mörkröd bård med små guldrutor, ett rött fält med en medaljong
  for (let y = WALL_Y; y < FH; y++) {
    const s = D(y) / SU, xa = CX - MATTA_U * s, xb = CX + MATTA_U * s, rad = D(y) * D(y) / KZ;
    for (let x = Math.floor(xa); x < Math.ceil(xb); x++) {
      const pe = Math.min(x + 0.5 - xa, xb - x - 0.5), vanster = x < CX;
      if (pe < 0) continue;
      const zz = golvZ(y) * 3, fz = zz - Math.floor(zz);
      let c;
      if (pe < 1) c = ROD[0];
      else if (pe < 3) c = vanster && pe < 2 ? GULD[4] : GULD[2];
      else if (pe < 4) c = ROD[0];
      else if (pe < 10) { const dd = Math.abs(pe - 7) + Math.abs(fz - 0.5) * rad / 3; c = dd <= 0.6 ? GULD[4] : dd <= 1.7 ? GULD[2] : ROD[1]; }
      else if (pe < 11) c = GULD[2];
      else {
        c = ROD[2];
        const mx = Math.abs(x + 0.5 - CX) / 24, my = Math.abs(y - 182) / 15, m = mx + my;
        if (m < 1) c = m > 0.9 ? GULD[2] : m > 0.8 ? ROD[0] : m > 0.36 ? ROD[1] : m > 0.24 ? GULD[3] : m > 0.12 ? ROD[3] : GULD[4];
        else if (pe < 13) c = ROD[1];
      }
      P.px(x, y, c);
    }
    P.darken(Math.ceil(xb), y, 1, 1, 0.62); P.darken(Math.ceil(xb) + 1, y, 1, 1, 0.82);   // mattans tjocklek: skugga på marmorn till höger
  }
  // --- solljuset (på natten månljuset) från fönstren: en strimma snett framåt åt höger över golvet och mattan, i tre
  // platta steg som blir svagare framåt (bara en rad rutmönster mellan stegen, inga prickar i ytan)
  for (const f of FONSTER) for (let y = WALL_Y + 1; y < WALL_Y + 108; y++) {
    const dy = y - WALL_Y, xa = f.x + 6 + dy * 0.5, xb = f.x + f.w - 6 + dy * 0.8;
    const steg = dy < 36 ? 0 : dy < 72 ? 1 : 2, kant = dy === 36 || dy === 72 ? 1 : 0;
    for (let x = Math.ceil(xa); x <= xb; x++) {
      const s = kant && (x + y) & 1 ? steg - 1 : steg, k = (night ? [0.16, 0.11, 0.06] : [0.22, 0.14, 0.07])[s];
      P.px(x, y, mix(P.get(x, y), night ? 0x9ab0e0 : 0xfff2d0, k));
    }
  }
  // skuggan där golvet möter sockeln
  [0.62, 0.8, 0.92].forEach((k, j) => P.darken(0, WALL_Y + j, FW, 1, k));
  // natten: allt utom fönstren blir mörkare och blåare
  if (night) {
    const d = P.d;
    for (let i = 0; i < FW * FH; i++) {
      if (fast[i]) continue;
      const c = mix(mul((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2], 0.52), 0x141a36, 0.16);
      d[i * 4] = c >> 16; d[i * 4 + 1] = (c >> 8) & 255; d[i * 4 + 2] = c & 255;
    }
  }
  return P.flush();
}
// en pelare (kalksten) med kannelyrer, kapitäl och bas; kastar skugga på väggen till höger
function pelare(P, x0, w) {
  for (let y = 9; y < 72; y++) for (let i = 0; i < w; i++) {
    const x = x0 + i, f = i / (w - 1);
    let c = f < 0.15 ? PEL[4] : f < 0.5 ? PEL[3] : f < 0.85 ? PEL[2] : PEL[1];
    if (y > 15 && y < 65 && i > 1 && i < w - 2 && i % 3 === 0) c = f < 0.5 ? PEL[2] : PEL[1];     // kannelyren
    else if (y > 15 && y < 65 && i > 1 && i < w - 2 && i % 3 === 1 && f < 0.6) c = PEL[4];
    P.px(x, y, c);
  }
  // kapitälet: abakus, skugga, ekinus
  for (let i = -2; i < w + 2; i++) { const x = x0 + i, r = i < w / 2; P.px(x, 9, PEL[5]); P.px(x, 10, r ? PEL[4] : PEL[3]); P.px(x, 11, PEL[1]); if (i > -2 && i < w + 1) { P.px(x, 12, r ? PEL[4] : PEL[2]); P.px(x, 13, r ? PEL[3] : PEL[2]); } if (i >= 0 && i < w) P.px(x, 14, PEL[1]); }
  // basen
  for (let i = -2; i < w + 2; i++) { const x = x0 + i, r = i < w / 2; if (i >= -1 && i < w + 1) { P.px(x, 65, PEL[4]); P.px(x, 66, r ? PEL[3] : PEL[2]); } P.px(x, 67, PEL[5]); P.px(x, 68, r ? PEL[4] : PEL[3]); P.px(x, 69, r ? PEL[3] : PEL[2]); P.px(x, 70, PEL[2]); P.px(x, 71, PEL[1]); }
  for (let y = 9; y < 72; y++) { P.darken(x0 + w + (y < 15 || y > 64 ? 2 : 0), y, 1, 1, 0.7); P.darken(x0 + w + 1 + (y < 15 || y > 64 ? 2 : 0), y, 1, 1, 0.86); }
}
// kronan i guld på draperiet (16 × 13)
function kronMotiv(P, x, y) {
  const K = [
    '.......4........',
    '......434.......',
    '.4.....3.....4..',
    '434...434...434.',
    '.3...43332...3..',
    '.33.4333332.32..',
    '.3334333333322..',
    '.43333r3b3332...',
    '.433333333322...',
    '.4444444443321..',
    '.3g332r233b221..',
    '.2222222222211..',
    '..111111111111..',
  ];
  K.forEach((r, j) => [...r].forEach((ch, i) => {
    if (ch === '.') return;
    P.px(x + i, y + j, ch === 'r' ? 0xe0303a : ch === 'b' ? 0x3a7ae0 : ch === 'g' ? 0x3aa85a : GULD[+ch]);
  }));
}

// ---------- verktyg för sakerna ----------
const F = new Map();
const frames = (k, n, fn) => { let a = F.get(k); if (!a) { a = Array.from({ length: n }, (_, i) => { const P = new Pix(SLOTT[k].w, SLOTT[k].h); fn(P, i); return P.flush(); }); F.set(k, a); } return a; };
// kontur i en mörk ton av grannfärgen (aldrig svart): hel uppe/vänster, något mjukare nere/höger
function kontur(P, f = 0.42) {
  const { w, h, d } = P, add = [];
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  const C = (x, y) => { const i = (y * w + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    const n = A(x, y + 1) ? [x, y + 1, 1] : A(x + 1, y) ? [x + 1, y, 1] : A(x, y - 1) ? [x, y - 1, 0] : A(x - 1, y) ? [x - 1, y, 0] : null;
    if (n) add.push(x, y, mix(mul(C(n[0], n[1]), f), 0x2a1c1e, 0.35), n[2]);
  }
  for (let i = 0; i < add.length; i += 4) P.px(add[i], add[i + 1], add[i + 2], add[i + 3] ? 1 : 0.8);
}
// markskugga: bara på tomma pixlar, förskjuten åt höger (ljuset uppifrån vänster), läggs sist
function markskugga(P, cx, cy, rx, ry, a = 0.34) {
  const d = P.d;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (x < 0 || y < 0 || x >= P.w || y >= P.h || d[(y * P.w + x) * 4 + 3]) continue;
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (t >= 1) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x1a1020, a * (0.45 + 0.55 * q));
  }
}
// ett skuggat klot/ellips: ljus uppe till vänster, platta toner
function klot(P, cx, cy, rx, ry, pal, o = {}) {
  const v0 = o.v ?? 0.55, glans = o.glans ?? true;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, e = dx * dx + dy * dy;
    if (e > 1) continue;
    let v = v0 - dx * 0.3 - dy * 0.34 - (e > 0.72 && (dx > 0 || dy > 0) ? 0.14 : 0);
    if (glans && Math.hypot(dx + 0.4, dy + 0.45) < 0.22) v = 1;
    P.px(x, y, tq(pal, v));
  }
}
// en låda med fas: ljus kant uppe/vänster, mörk nere/höger
function kloss(P, x, y, w, h, pal, b = 2) {
  const n = pal.length - 1;
  P.rect(x, y, w, h, pal[b]);
  P.hl(x, y, w, pal[Math.min(n, b + 1)]); P.vl(x, y, h, pal[Math.min(n, b + 1)]);
  P.hl(x + 1, y + h - 1, w - 1, pal[Math.max(0, b - 1)]); P.vl(x + w - 1, y + 1, h - 1, pal[Math.max(0, b - 1)]);
}

// ---------- sakerna ----------
export const SLOTT = {
  tron: { icon: '👑', name: $t('Tronen'), w: 30, h: 40, solidH: 10, seat: { up: 8 }, re: { anim: 'boing', dur: 0.6, ljud: 'fanfare', fx: { slag: 'gnista', n: 6, o: { col: ['#f4d060', '#ffffff'], upp: 8, fart: 16, g: 0, dur: 0.8, hojd: 20 } } }, bilder: () => frames('tron', 1, (P) => {
    // ryggen: förgylld ram med en rundad krön och en liten krona, sammet med knappar i romber
    for (let y = 3; y < 28; y++) for (let x = 5; x < 25; x++) {
      const dx = (x + 0.5 - 15) / 10, top = 3 + Math.round(5 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx))));
      if (y < top) continue;
      const kant = x < 7 || x > 22 || y < top + 2;
      P.px(x, y, kant ? (x < 7 || (y < top + 1 && x < 15) ? GULD[3] : x > 22 ? GULD[1] : GULD[2]) : tq(ROD, 0.72 - (x - 7) / 16 * 0.45 - (y - 8) / 40));
    }
    for (const [x, y] of [[11, 13], [18, 13], [14, 17], [11, 21], [18, 21], [15, 10]]) { P.px(x, y, GULD[3]); P.px(x + 1, y + 1, ROD[0]); P.px(x - 1, y + 1, ROD[1]); }   // knapparna och vecken
    P.px(15, 0, GULD[4]); P.rect(13, 1, 5, 2, GULD[2]); P.px(13, 1, GULD[4]); P.px(15, 1, GULD[4]); P.px(17, 1, GULD[4]); P.px(15, 2, 0xe0303a);   // kronan på krönet
    for (const x of [3, 25]) { P.rect(x, 4, 2, 30, x < 15 ? GULD[3] : GULD[1]); P.px(x + (x < 15 ? 0 : 1), 4, GULD[4]); klot(P, x + 1, 3, 1.6, 1.6, GULD); }   // stolparna med kulor
    // armstöden: förgyllda med röd dyna och en snäcka längst fram
    for (const [x0, s] of [[0, 1], [25, -1]]) {
      kloss(P, x0, 21, 5, 4, GULD, s > 0 ? 3 : 1); P.hl(x0 + 1, 20, 3, ROD[3]); P.hl(x0, 21, 5, s > 0 ? ROD[3] : ROD[2]);
      P.rect(x0 + 1, 25, 3, 7, s > 0 ? GULD[3] : GULD[1]); P.vl(x0 + (s > 0 ? 1 : 3), 25, 7, s > 0 ? GULD[4] : GULD[2]);
      klot(P, x0 + 2.5, 22.5, 2, 2, GULD, { v: s > 0 ? 0.7 : 0.45 });
    }
    // sitsen: dyna i sammet och en förgylld sarg med ett snidat mittparti
    for (let y = 25; y < 30; y++) for (let x = 4; x < 26; x++) P.px(x, y, y === 25 ? ROD[4] : tq(ROD, 0.75 - (x - 4) / 22 * 0.4 - (y - 25) * 0.08));
    kloss(P, 3, 30, 24, 4, GULD, 2); P.hl(4, 30, 22, GULD[4]); P.rect(13, 31, 4, 2, GULD[3]); P.px(14, 31, GULD[4]); P.px(15, 32, GULD[1]);
    // benen med lejontassar
    for (const [x, s] of [[4, 1], [23, -1], [13, 0]]) { if (s === 0) continue; P.rect(x, 34, 3, 3, GULD[2]); P.vl(x, 34, 3, s > 0 ? GULD[3] : GULD[2]); P.rect(x - 1, 37, 5, 1, GULD[1]); P.px(x - 1, 37, GULD[3]); P.px(x + 1, 37, GULD[3]); }
    kontur(P); markskugga(P, 17, 38.6, 13, 1.5, 0.4);
  }) },
  kristallkrona: { icon: '💎', name: $t('Kristallkronan'), w: 34, h: 30, wall: true, glow: true, re: { anim: 'sway', dur: 1, ljud: 'pling', fx: { slag: 'gnista', n: 8, o: { col: ['#ffffff', '#f4d060', '#c8e8ff'], upp: 6, fart: 22, g: 2, dur: 0.9, hojd: 10, dy: 14 } } }, bilder: () => frames('kristallkrona', 2, (P, f) => {
    const KR = [0x6a8ab0, 0x9ab8d8, 0xc8e0f4, 0xeef8ff, 0xffffff];
    for (let y = 0; y < 6; y++) { P.px(17, y, y % 2 ? GULD[1] : GULD[3]); if (y % 2 === 0) P.px(16, y, GULD[2]); }      // kedjan
    klot(P, 17, 6.5, 3.5, 1.5, GULD, { glans: false });                                                        // taket
    for (let y = 8; y < 15; y++) { P.px(16, y, GULD[3]); P.px(17, y, GULD[2]); P.px(18, y, GULD[1]); }        // stammen
    klot(P, 17.5, 11, 2.2, 1.4, GULD, { v: 0.6 });                                                              // knoppen
    // armarna: S-svängar från skålen ut till ljusmanschetterna
    const CUP = [[4, 14], [10, 13], [25, 13], [31, 14]];
    for (const [cx, cy] of CUP) {
      const n = Math.abs(cx - 17);
      for (let k = 0; k <= n; k++) { const t = k / n, x = Math.round(17 + (cx - 17) * t), y = Math.round(17 + (cy - 17) * t + Math.sin(t * Math.PI) * 2.2); P.px(x, y, cx < 17 ? GULD[3] : GULD[2]); P.px(x, y + 1, GULD[1]); }
    }
    klot(P, 17.5, 17.5, 5, 2.8, GULD, { v: 0.6 });                                                             // skålen
    P.hl(14, 20, 8, GULD[1]); P.px(17, 21, GULD[2]); P.px(18, 21, GULD[1]);
    // ljusen med manschetter och lågor (fladdrar mellan bildrutorna)
    for (const [cx, cy] of CUP) {
      P.rect(cx - 1, cy, 4, 1, GULD[3]); P.px(cx + 2, cy, GULD[1]); P.hl(cx, cy + 1, 2, GULD[1]);
      P.rect(cx, cy - 4, 2, 4, 0xfff8ec); P.vl(cx + 1, cy - 4, 4, 0xe4d8c4);
      const hf = (cx + f) % 2;
      P.px(cx, cy - 5, 0xff9a2a); P.px(cx + 1, cy - 5, 0xffd23f); P.px(cx + hf, cy - 6, 0xfff6c0); if (hf) P.px(cx, cy - 7, 0xffd23f); else P.px(cx + 1, cy - 7, 0xffd23f);
    }
    // girlanger av kristallpärlor mellan ljusen och prismor som hänger under dem (blänker växelvis)
    const parla = (x, y, i) => P.px(x, y, (i + f) % 4 === 0 ? KR[4] : i % 2 ? KR[3] : KR[1]);
    for (const [a, b] of [[CUP[0], CUP[1]], [CUP[1], [17, 20]], [[18, 20], CUP[2]], [CUP[2], CUP[3]]]) {
      const n = Math.abs(b[0] - a[0]);
      for (let k = 1; k < n; k++) { const t = k / n, x = Math.round(a[0] + (b[0] - a[0]) * t) + (a[0] < 17 ? 1 : 0), y = Math.round(a[1] + 2 + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 4); parla(x, y, k); }
    }
    for (const [cx, cy] of CUP) { const x = cx + (cx < 17 ? 1 : 0); P.px(x, cy + 2, KR[2]); P.px(x, cy + 3, KR[3]); P.px(x, cy + 4, (cx + f) % 2 ? KR[4] : KR[2]); P.px(x, cy + 5, KR[0]); }
    // den stora droppen under skålen
    P.px(17, 22, KR[2]); P.px(17, 23, KR[3]);
    for (let j = 0; j < 6; j++) { const w = j < 3 ? j : 5 - j; for (let i = -w; i <= w; i++) P.px(17 + i, 24 + j, tq(KR, 0.75 - i * 0.22 - j * 0.07 + (f && j === 2 && i === -1 ? 0.5 : 0))); }
    kontur(P, 0.5);
  }) },
  rustning: { icon: '🛡️', name: $t('Rustningen'), w: 22, h: 44, solidH: 6, re: { anim: 'wiggle', dur: 0.5, ljud: 'knock' }, bilder: () => frames('rustning', 1, (P) => {
    const st = (x, y, v) => P.px(x, y, tq(STAL, v));
    // sockeln i sten
    kloss(P, 2, 38, 17, 2, PEL, 4); kloss(P, 3, 40, 15, 4, PEL, 2); P.hl(3, 40, 15, PEL[1]);
    // hellebarden bakom, till höger: träskaft, yxblad och spets
    for (let y = 1; y < 39; y++) { P.px(18, y, TRA[3]); P.px(19, y, TRA[1]); }
    for (let y = 0; y < 4; y++) P.px(18 + (y > 1 ? 1 : 0), y, STAL[4 - y]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 3 - Math.abs(j - 3) * 0.6; i++) P.px(20 + i, 4 + j, tq(STAL, 0.8 - i * 0.25));
    P.rect(16, 6, 2, 3, STAL[2]); P.px(16, 6, STAL[4]);
    // benen: skenor med knäskydd och skor
    for (const x0 of [6, 11]) {
      for (let y = 28; y < 36; y++) for (let i = 0; i < 4; i++) st(x0 + i, y, 0.78 - i * 0.2 - (y > 32 ? 0.05 : 0));
      klot(P, x0 + 2, 29.5, 2.2, 1.8, STAL, { v: 0.62 });
      for (let i = -1; i < 5; i++) { st(x0 + i, 36, 0.7 - i * 0.12); st(x0 + i, 37, 0.35 - i * 0.05); }
    }
    // fjäderkjolen i lameller och bältet
    for (let y = 22; y < 28; y++) for (let x = 5 - ((y - 22) >> 2); x < 16 + ((y - 22) >> 2); x++) st(x, y, (y - 22) % 2 ? 0.4 - (x - 5) * 0.02 : 0.72 - (x - 5) * 0.035);
    P.hl(5, 21, 11, TRA[1]); P.px(10, 21, GULD[3]); P.px(11, 21, GULD[2]);
    // bröstharnesket: välvt, ljus fläck uppe till vänster och en ås i mitten
    for (let y = 11; y < 21; y++) for (let x = 5; x < 16; x++) {
      const dx = (x + 0.5 - 10.5) / 5.5, dy = (y - 15) / 6, e = dx * dx + dy * dy * 0.5;
      if (e > 1.05) continue;
      let v = 0.66 - dx * 0.34 - dy * 0.12;
      if (x === 10) v += 0.12; if (Math.hypot(dx + 0.45, dy + 0.35) < 0.28) v = 1;
      st(x, y, v);
    }
    // armarna, axelskydden och handskarna
    for (const [x0, s] of [[2, 1], [16, -1]]) {
      for (let y = 14; y < 24; y++) for (let i = 0; i < 3; i++) st(x0 + i, y, (s > 0 ? 0.72 : 0.45) - i * 0.14 - ((y - 14) % 4 === 3 ? 0.18 : 0));
      klot(P, x0 + 1.5, 24.5, 1.8, 1.6, STAL, { v: s > 0 ? 0.5 : 0.35, glans: false });
      klot(P, x0 + 2, 12.5, 3.2, 2.6, STAL, { v: s > 0 ? 0.68 : 0.5 }); P.hl(x0, 14, 4, STAL[1]);
    }
    // hjälmen: kupa med visir och springor, en röd plym
    klot(P, 10.5, 6.5, 4.5, 4.6, STAL, { v: 0.62 });
    P.rect(7, 6, 8, 4, STAL[3]); P.hl(7, 6, 8, STAL[4]); P.hl(8, 7, 6, JARN[1]); P.hl(8, 9, 6, JARN[1]); P.vl(14, 6, 4, STAL[1]);
    P.hl(7, 10, 8, STAL[1]);
    for (let k = 0; k < 6; k++) { P.px(10 + k, 2 - (k >> 1), k < 2 ? ROD[3] : ROD[2]); P.px(10 + k, 3 - (k >> 1), ROD[1]); if (k > 2) P.px(10 + k, 4 - (k >> 1), ROD[1]); }
    P.px(10, 1, ROD[4]); P.px(11, 1, ROD[4]);
    kontur(P, 0.45);
  }) },
  banderoll: { icon: '🚩', name: $t('Banderollen'), w: 20, h: 40, wall: true, re: { anim: 'sway', dur: 0.8, ljud: 'shake' }, bilder: () => frames('banderoll', 1, (P) => {
    // stången med knoppar, tyget i mjuka veck, guldkant, kronan och en svalstjärt med tofsar
    for (let y = 3; y < 40; y++) for (let x = 2; x < 18; x++) {
      const tail = y > 31 ? (y - 31) : 0, mid = Math.abs(x + 0.5 - 10);
      if (tail && mid < tail * 0.9) continue;
      const fold = 0.56 + 0.26 * Math.sin((x - 2) / 16 * Math.PI * 3 + 0.4) - (x - 2) / 16 * 0.18 - (y < 6 ? 0.12 : 0);
      const kant = x === 3 || x === 16 || y >= 37 - 0 && !tail || (tail && mid < tail * 0.9 + 1.2);
      P.px(x, y, kant ? (x < 10 ? GULD[3] : GULD[2]) : x === 2 || x === 17 ? ROD[1] : tq(ROD, fold));
    }
    for (let x = 0; x < 20; x++) { P.px(x, 1, x < 10 ? GULD[3] : GULD[2]); P.px(x, 2, GULD[1]); }
    klot(P, 1, 1.5, 1.5, 1.5, GULD); klot(P, 19, 1.5, 1.5, 1.5, GULD);
    // kronan
    const K = ['3..3..3', '33.3.33', '3333332', '3r33b32', '2222221'];
    K.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') P.px(7 + i, 13 + j, ch === 'r' ? 0xe0303a : ch === 'b' ? 0x3a7ae0 : GULD[+ch + 1] ?? GULD[4]); }));
    P.px(7, 12, GULD[4]); P.px(10, 12, GULD[4]); P.px(13, 12, GULD[4]);
    P.hl(5, 21, 10, GULD[2]); P.hl(5, 22, 10, ROD[1]);
    for (const x of [3, 16]) { P.px(x, 39, GULD[3]); P.px(x, 38, GULD[2]); }
    kontur(P, 0.45);
  }) },
  kronkudde: { icon: '👑', name: $t('Kronan'), w: 20, h: 30, solidH: 8, re: { anim: 'hopp', dur: 0.5, ljud: 'coin', fx: { slag: 'gnista', n: 6, o: { col: ['#f4d060', '#ffffff'], upp: 10, fart: 14, g: 0, dur: 0.8 } } }, bilder: () => frames('kronkudde', 1, (P) => {
    // piedestalen i kalksten: kapitäl, räfflad stam och bas
    kloss(P, 4, 16, 12, 2, PEL, 4);
    for (let y = 18; y < 26; y++) for (let i = 0; i < 8; i++) P.px(6 + i, y, i % 3 === 2 ? PEL[1] : tq(PEL, 0.85 - i * 0.09));
    kloss(P, 4, 26, 12, 1, PEL, 3); kloss(P, 3, 27, 14, 2, PEL, 2);
    // kudden i sammet med guldtofsar i hörnen
    for (let y = 10; y < 16; y++) for (let x = 2; x < 18; x++) {
      const dx = (x + 0.5 - 10) / 8, dy = (y + 0.5 - 13) / 3.2; if (dx * dx * dx * dx + dy * dy > 1) continue;
      P.px(x, y, tq(ROD, 0.62 - dx * 0.28 - dy * 0.3));
    }
    for (const x of [2, 17]) { P.px(x, 15, GULD[3]); P.px(x, 16, GULD[2]); P.px(x, 17, GULD[1]); }
    // kronan: band med stenar, tre uddar med pärlor, röd sammet inuti
    const KRONA = [
      '.w...w...w.',
      '.4..R4R..3.',
      '.43RR3RR32.',
      '.333333322.',
      '44444444332',
      '3r33b33g221',
      '22222222111',
    ];
    KRONA.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; P.px(4 + i, 3 + j, ch === 'w' ? (i < 5 ? 0xfffcf4 : 0xe4dcd0) : ch === 'R' ? (i < 5 ? ROD[3] : ROD[2]) : ch === 'r' ? 0xe0303a : ch === 'b' ? 0x3a7ae0 : ch === 'g' ? 0x3aa85a : GULD[+ch]); }));
    kontur(P);
  }) },
  fontan: { icon: '⛲', name: $t('Fontänen'), w: 52, h: 40, solidH: 12, re: { anim: 'wiggle', dur: 0.5, ljud: 'splash', fx: { slag: 'bubbla', n: 8, o: { upp: 24, fart: 16, g: -2, dur: 1.2, bredd: 20, dy: 6 } } }, bilder: () => frames('fontan', 3, (P, f) => {
    const VAT = [0x1e5a94, 0x2a76b4, 0x3a92d0, 0x5cb2e6, 0x9ad6f6, 0xe4f6fe];
    const cx = 26, cy = 29, rx = 25, ry = 6.5;
    // bassängens kant framtill (sten) och ovansidan av kanten
    for (let x = 1; x < 51; x++) {
      const dx = (x + 0.5 - cx) / rx; if (Math.abs(dx) >= 1) continue;
      const yb = Math.floor(cy + ry * Math.sqrt(1 - dx * dx));
      for (let j = 1; j <= 7; j++) P.px(x, yb + j, j === 1 ? PEL[1] : tq(PEL, 0.78 - (dx + 1) * 0.28 - (j > 5 ? 0.18 : 0)));
    }
    for (let y = 21; y <= 37; y++) for (let x = 0; x < 52; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, e = Math.sqrt(dx * dx + dy * dy);
      if (e >= 1) continue;
      if (e > 0.86) { P.px(x, y, tq(PEL, 0.84 - dx * 0.24 - dy * 0.28 + (e > 0.95 ? -0.2 : 0))); continue; }
      // vattnet: skugga närmast kanten upptill, ringar som vandrar ut från mitten
      let v = 0.5 - dy * 0.1;
      if (dy < 0 && e > 0.7) v -= 0.18;
      const ring = Math.hypot(dx * 2.6, dy * 1.4) * 6 - f * 2;
      if (((Math.floor(ring) % 4) + 4) % 4 === 0 && e > 0.2) v += 0.2;
      P.px(x, y, tq(VAT, v));
    }
    // stammen och den övre skålen
    for (let y = 12; y < 31; y++) for (let i = 0; i < 6; i++) P.px(23 + i, y, tq(PEL, 0.92 - i * 0.15 - (y > 26 ? 0.1 : 0)));
    klot(P, 26, 22, 4, 2, PEL, { v: 0.6, glans: false });
    for (let x = 16; x < 37; x++) { const dx = (x + 0.5 - 26) / 10.5; if (Math.abs(dx) >= 1) continue; const yb = Math.round(11 + 2 * Math.sqrt(1 - dx * dx)); P.px(x, yb, PEL[1]); P.px(x, yb - 1, tq(PEL, 0.8 - (dx + 1) * 0.25)); P.px(x, yb - 2, tq(PEL, 0.95 - (dx + 1) * 0.2)); }
    for (let x = 18; x < 35; x++) P.px(x, 9, x < 20 || x > 32 ? PEL[4] : VAT[3]);
    // strålen i mitten och vattnet som rinner över skålens kant ner i bassängen
    for (let y = 1; y < 9; y++) { P.px(25, y, (y + f) % 3 ? VAT[4] : VAT[5]); P.px(26, y, (y + f + 1) % 3 ? VAT[3] : VAT[5]); }
    P.px(24, 1, VAT[4]); P.px(27, 1, VAT[4]); P.px(23, 2, VAT[3]); P.px(28, 2, VAT[3]);
    for (const [x, s] of [[16, -1], [36, 1]]) for (let y = 12; y < 28; y++) { const xx = x + s * Math.round(Math.sqrt(y - 12) * 0.8); if ((y + f * 2) % 4 !== 0) P.px(xx, y, (y + f) % 2 ? VAT[4] : VAT[3], 0.9); }
    for (const [x, y] of [[14, 28], [38, 28], [12, 27], [40, 27]]) if ((x + f) % 3) P.px(x, y - (f & 1), VAT[5]);
    for (const [x, y] of [[22, 0], [29, 0], [21, 3], [30, 3]]) if ((x + y + f) % 2) P.px(x, y, VAT[5], 0.85);
    kontur(P, 0.45); markskugga(P, 28, 38.4, 24, 1.6, 0.4);
  }) },
  himmelssang: { icon: '🛏️', name: $t('Himmelssängen'), w: 56, h: 50, solidH: 16, seat: { up: 0 }, re: { anim: 'boing', dur: 0.6, ljud: 'boing', hopp: true }, bilder: () => frames('himmelssang', 1, (P) => {
    // stolparna i mörkt trä med guldknoppar
    for (const x of [1, 51]) { for (let y = 3; y < 47; y++) { P.px(x, y, TRA[4]); P.px(x + 1, y, TRA[3]); P.px(x + 2, y, TRA[1]); } P.rect(x, 20, 3, 1, GULD[2]); P.rect(x, 33, 3, 1, GULD[2]); }
    // gaveln: snidad båge i trä med ett rött fält
    for (let y = 12; y < 30; y++) for (let x = 4; x < 51; x++) {
      const dx = (x + 0.5 - 27.5) / 23.5, top = 12 + Math.round(5 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx))));
      if (y < top) continue;
      const ram = y < top + 2 || x < 6 || x > 48;
      P.px(x, y, ram ? (y < top + 1 ? TRA[4] : x > 48 ? TRA[1] : TRA[3]) : tq(ROD, 0.42 - (x - 6) / 42 * 0.2));
    }
    // kuddarna och madrassen
    for (const x0 of [8, 30]) for (let y = 23; y < 30; y++) for (let x = x0; x < x0 + 17; x++) { const dx = (x + 0.5 - x0 - 8.5) / 8.5, dy = (y + 0.5 - 26.5) / 3.5; if (dx * dx * dx * dx + dy * dy * dy * dy > 1) continue; P.px(x, y, tq([0xa8a0a8, 0xd8d2d4, 0xf2eeea, 0xfffcf6], 0.72 - dx * 0.25 - dy * 0.3)); }
    P.rect(4, 30, 47, 3, 0xf2eeea); P.hl(4, 30, 47, 0xfffcf6);
    // täcket: rött med guldrutor, nedvikt vit kant, sidan i skugga
    for (let y = 33; y < 43; y++) for (let x = 4; x < 51; x++) {
      let c = y < 35 ? (y === 33 ? 0xfffcf6 : 0xd8d2d4) : tq(ROD, 0.7 - (x - 4) / 47 * 0.25 - (y > 40 ? 0.22 : 0));
      if (y >= 35 && y < 41 && ((x - 4) % 8 === 4) && ((y - 35) % 6 === 2)) c = GULD[3];
      if (y === 42) c = ROD[0];
      P.px(x, y, c);
    }
    // ramen framtill och fötterna
    kloss(P, 3, 43, 50, 3, TRA, 3); P.hl(4, 43, 48, GULD[3]);
    for (const x of [3, 50]) { P.rect(x, 46, 3, 2, TRA[1]); P.px(x, 46, TRA[3]); }
    // baldakinen med guldfrans och draperier som är uppknutna vid stolparna
    for (let x = 0; x < 56; x++) { P.px(x, 0, ROD[4]); P.px(x, 1, ROD[3]); P.px(x, 2, ROD[3]); P.px(x, 3, ROD[2]); P.px(x, 4, GULD[3]); const s = x % 8; P.px(x, 5, s < 6 ? ROD[1] : GULD[2]); if (s > 0 && s < 5) P.px(x, 6, ROD[1]); if (s === 6) P.px(x, 6, GULD[1]); }
    for (const [x0, s] of [[3, 1], [44, -1]]) for (let y = 7; y < 36; y++) {
      const knut = 24, w = y < knut ? 9 - Math.floor((y - 7) / 3) : y < knut + 2 ? 2 : Math.min(6, 2 + (y - knut - 2) >> 1);
      for (let i = 0; i < w; i++) { const x = s > 0 ? x0 + i : x0 + 9 - i; P.px(x, y, tq(ROD, (i % 3 === 0 ? 0.75 : i % 3 === 1 ? 0.5 : 0.3) - (s < 0 ? 0.1 : 0))); }
      if (y === knut || y === knut + 1) { const x = s > 0 ? x0 : x0 + 8; P.rect(x, y, 2, 1, GULD[y === knut ? 3 : 1]); }
    }
    kontur(P); markskugga(P, 30, 48.6, 26, 1.5, 0.4);
  }) },
  fackla: { icon: '🔥', name: $t('Facklan'), w: 10, h: 24, wall: true, re: { anim: 'none', ljud: 'ok', toggle: 'lit', fx: { slag: 'gnista', n: 4, o: { col: ['#ff9d3a', '#ffd23f'], upp: 10, fart: 6, g: -4, dur: 0.6 } } }, bilder: () => frames('fackla', 2, (P, f) => {
    // väggfästet i järn, skaftet i trä och en järnkorg
    P.rect(3, 15, 4, 7, FJ[2]); P.vl(3, 15, 7, FJ[3]); P.px(4, 17, FJ[0]); P.px(4, 20, FJ[0]);
    for (let y = 9; y < 21; y++) { P.px(4, y, TRA[4]); P.px(5, y, TRA[2]); }
    P.rect(2, 11, 6, 1, FJ[3]); P.rect(2, 7, 6, 3, FJ[2]); P.hl(2, 7, 6, FJ[3]); P.px(2, 8, FJ[3]); P.px(7, 8, FJ[1]); P.px(4, 10, FJ[1]); P.px(5, 10, FJ[1]);
    if (f) {   // tänd: låga i fyra toner
      const L = [[3, 6, 4, 0xd85a1a], [3, 3, 4, 0xff9a2a], [4, 1, 2, 0xffd23f]];
      for (const [x, y, w, c] of L) P.rect(x, y, w, 7 - y - (c === 0xd85a1a ? 1 : 0), c);
      P.px(4, 0, 0xffd23f); P.px(5, 5, 0xfff6c0); P.px(4, 4, 0xfff6c0); P.px(6, 2, 0xff9a2a); P.px(2, 5, 0xd85a1a);
    } else {   // släckt: lindad trasa med en sotig topp
      P.rect(3, 4, 4, 3, 0x6a4a32); P.hl(3, 5, 4, 0x4e3624); P.px(3, 4, 0x8a6444); P.px(6, 6, 0x4e3624);
      P.rect(3, 3, 4, 1, 0x3a2a26); P.px(4, 2, 0x2e2224); P.px(5, 2, 0x4a3a32);
    }
    kontur(P, 0.5);
  }) },
  drake: { icon: '🐉', name: $t('Draken'), w: 40, h: 44, solidH: 8, re: { anim: 'wiggle', dur: 0.7, ljud: 'bu', fx: { slag: 'rok', n: 6, o: { col: ['#9a9aa4', '#d8d8e0'], upp: 14, fart: 10, g: -5, glapp: 0.1, dur: 1.2, bredd: 6, dy: 12 } } }, bilder: () => frames('drake', 1, (P) => {
    const G = [0x1a4426, 0x2a6234, 0x3e8442, 0x5aa652, 0x84c868, 0xb4e490], B = [0x8a6a2a, 0xb89444, 0xdcbc66, 0xf2dc94, 0xfcf0c4];
    const ORA = [0x9a2a14, 0xd2501e, 0xf08a2a, 0xffc04a];
    // svansen ringlar runt fötterna åt höger, med en spadformad spets
    for (let k = 0; k < 22; k++) { const t = k / 21, x = 28 + t * 9 - Math.sin(t * 3) * 2, y = 38 - Math.sin(t * Math.PI) * 6 - t * 2, r = 3 - t * 1.6; klot(P, x, y, r, r, G, { v: 0.5, glans: false }); }
    for (let j = 0; j < 5; j++) for (let i = -2 + Math.abs(j - 2); i <= 2 - Math.abs(j - 2); i++) P.px(37 + i, 27 + j, ORA[j < 2 ? 2 : 1]);
    // vingarna (vikta på ryggen): mörk kant och ljusare segelhud
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12 - j * 0.6; i++) { const x = 25 + i, y = 12 + j - Math.round(i * 0.5); P.px(x, y, i === 0 || j === 0 ? G[1] : (i % 4 === 3 ? G[2] : G[4])); }
    // kroppen: ett päron med ljus mage
    klot(P, 22, 30, 10, 10, G, { v: 0.52, glans: false });
    for (let y = 22; y < 39; y++) for (let x = 13; x < 25; x++) {
      const dx = (x + 0.5 - 18) / 5.5, dy = (y + 0.5 - 31) / 8.5; if (dx * dx + dy * dy > 1) continue;
      P.px(x, y, (y - 22) % 3 === 2 ? B[1] : tq(B, 0.72 - dx * 0.25 - dy * 0.15));
    }
    // ryggtaggarna
    for (let k = 0; k < 5; k++) { const x = 21 + k * 3, y = 20 + Math.round(k * k * 0.25); P.px(x, y, ORA[3]); P.px(x + 1, y, ORA[2]); P.px(x, y - 1, ORA[2]); P.px(x + 1, y + 1, ORA[1]); }
    // benen: framben och bakben med klor
    for (const [x, y, w] of [[13, 37, 6], [24, 37, 8]]) { for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, tq(G, 0.62 - i / w * 0.35 - j * 0.06)); for (let i = 0; i < w; i += 2) P.px(x + i, y + 5, B[4]); }
    // huvudet: runt med nos, stora ögon, horn och näsborrar
    klot(P, 12, 15, 7.5, 6.5, G, { v: 0.6 });
    for (let y = 15; y < 21; y++) for (let x = 1; x < 10; x++) { const dx = (x + 0.5 - 5.5) / 4.6, dy = (y + 0.5 - 18) / 3; if (dx * dx + dy * dy > 1) continue; P.px(x, y, tq(G, 0.68 - dx * 0.2 - dy * 0.3)); }
    P.hl(3, 20, 6, G[1]); P.px(2, 17, G[0]); P.px(5, 17, G[0]);                                  // munnen och näsborrarna
    P.rect(10, 12, 4, 4, 0xfff8ec); P.rect(11, 13, 2, 3, 0x1e1a24); P.px(11, 13, 0xfff8ec); P.px(13, 15, 0xd8d0c8);   // ögat
    P.hl(9, 11, 5, G[1]);
    for (const [x, y] of [[15, 9], [18, 11]]) { P.px(x, y, B[3]); P.px(x + 1, y - 1, B[3]); P.px(x + 2, y - 2, B[4]); P.px(x + 1, y, B[1]); }   // hornen
    P.px(6, 14, G[5]); P.px(9, 9, G[5]);
    kontur(P, 0.45); markskugga(P, 24, 42.6, 16, 1.4, 0.4);
  }) },
  riddarskold: { icon: '⚔️', name: $t('Riddarskölden'), w: 24, h: 28, wall: true, re: { anim: 'sway', dur: 0.6, ljud: 'knock' }, bilder: () => frames('riddarskold', 1, (P) => {
    // svärden i kors bakom skölden: blad med ljus och mörk egg, parerstång och knapp i guld
    for (const s of [1, -1]) {
      const x0 = s > 0 ? 3 : 20, x1 = s > 0 ? 21 : 2;
      for (let k = 0; k <= 22; k++) { const t = k / 22, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(24 - 22 * t); P.px(x, y, STAL[s > 0 ? 4 : 3]); P.px(x + 1, y, STAL[s > 0 ? 2 : 1]); if (k > 20) P.px(x, y, STAL[5]); }
      const gx = s > 0 ? 5 : 18; P.px(gx - 2, 20, GULD[3]); P.px(gx - 1, 21, GULD[2]); P.px(gx + 1, 23, GULD[2]); P.px(gx + 2, 24, GULD[1]); P.px(gx, 22, GULD[3]);
      const kx = s > 0 ? 1 : 22; P.px(kx, 26, GULD[3]); P.px(kx + (s > 0 ? 1 : -1), 25, TRA[2]);
    }
    // skölden: fyrdelad i rött och blått, guldkant, en guldkrona i mitten, välvd (ljus till vänster)
    for (let y = 4; y < 26; y++) {
      const w = y < 15 ? 15 : Math.round(15 - (y - 15) * 1.35), x0 = Math.round(12 - w / 2);
      for (let x = x0; x < x0 + w; x++) {
        const kant = x === x0 || x === x0 + w - 1 || y === 4 || y === 25 || (y > 15 && (x === x0 + 1 || x === x0 + w - 2) && false);
        const rod = (x < 12) === (y < 14), sk = (x - x0) / Math.max(1, w - 1);
        let c = kant ? (sk < 0.5 ? GULD[3] : GULD[1]) : rod ? tq(ROD, 0.7 - sk * 0.4) : tq([0x14285a, 0x1e3e86, 0x2e5ab4, 0x4a80d8], 0.75 - sk * 0.45);
        if (!kant && (x === 12 || y === 14)) c = GULD[2];
        P.px(x, y, c);
      }
    }
    P.px(6, 5, GULD[4]); P.px(7, 5, 0xfff8ec, 0.6);
    P.rect(10, 12, 5, 4, GULD[3]); P.px(10, 11, GULD[4]); P.px(12, 11, GULD[4]); P.px(14, 11, GULD[3]); P.hl(10, 15, 5, GULD[1]); P.px(12, 13, 0xe0303a);
    kontur(P, 0.45);
  }) },
};
export const SLOTT_SEED = [{ k: 'tron', x: 176, y: 140 }, { k: 'kristallkrona', x: 175, y: 44 }, { k: 'banderoll', x: 40, y: 70 }, { k: 'banderoll', x: 330, y: 70 }, { k: 'rustning', x: 60, y: 150 }, { k: 'fontan', x: 290, y: 196 }, { k: 'kronkudde', x: 230, y: 150 }, { k: 'fackla', x: 150, y: 60 }, { k: 'fackla', x: 226, y: 60 }, { k: 'drake', x: 24, y: 206 }];
export const slottBild = (k, f = 0) => { const a = SLOTT[k]?.bilder(); return a ? a[Math.min(f, a.length - 1)] : null; };
