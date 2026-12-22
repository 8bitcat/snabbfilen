// Förortsettans trapphus på våning 7 (ritas utanför lägenhetsväggen, se outside: 'trapphus' i room.js).
// Ett 70-talstrapphus i stadens stil: ljus puts upptill, grönmålad bröstning med list och stensockel,
// terrazzogolv med lugn grund och glesa flingor i tre toner, hissen i borstat stål med karm, våningsvisare
// och knappanel (och lappen TRASIG), anslagstavlan med lappar, trappautomaten, plafonden i taket och
// trappan ner mot våning 6: steg med nos, ljus ovansida och mörkt sättsteg, ett trapphusöga med räcke
// i trä på metallstolpar och en handledare på väggen. Allt har markskugga, konturerna är en mörkare ton av
// grannfärgen och ljuset kommer uppifrån vänster. Kvällen är mörkare och lampan i taket lyser.
// Ritas en gång per läge i rummets cachade bakgrund (room.js bgFor) – inget här ritas varje bildruta.
// Bredden varierar: rummet lämnar 100 px (x0 = 284), badrummet 188 px (x0 = 196) – då får trapphuset
// också grannens dörr med dörrmatta.
import { SMALL, textW, text, mix, mul, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

// rampar (mörkast → ljusast)
const PUTS = [0x9c9380, 0xb3aa95, 0xc8c0aa, 0xd6cfba, 0xe4dece];
const GRON = [0x34503f, 0x44624f, 0x557660, 0x678a71, 0x82a48a];
const STEN = [0x5e5a52, 0x7a766c, 0x9e998c, 0xb7b1a3, 0xc9c4b7, 0xe2ddd0]; // terrazzo/sockel
const STAL = [0x4c525a, 0x6a7078, 0x8a9098, 0xa3a9b0, 0xbec3c9, 0xdadee2];
const TRA = [0x5a3418, 0x7a4a22, 0x9c6230, 0xbc7e42, 0xd8a066];
const KORK = [0x6a4a2a, 0x8a643a, 0xa47c4a, 0xb88e58];
const PAPP = [0x8a6a40, 0xb08a58, 0xc8a474, 0xe0c294];
const VAGN = [0x1e2a3a, 0x2c3e56, 0x3c5676, 0x52709a]; // barnvagnens blå sufflett
const MORK = 0x1e1a22; // trapphusögat

export function paintTrapphus(P, x0, night, { FW, FH, WALL_Y }) {
  const W = FW - x0, wide = W > 150;
  const sh = (c) => (night ? mix(mul(c, 0.62), 0x1a2040, 0.12) : c);
  const px = (x, y, c, a) => P.px(x, y, sh(c), a);
  const rect = (x, y, w, h, c, a) => P.rect(x, y, w, h, sh(c), a);
  const hl = (x, y, w, c, a) => P.hl(x, y, w, sh(c), a);
  const vl = (x, y, h, c, a) => P.vl(x, y, h, sh(c), a);
  const skugga = (cx, cy, rx, ry, a = 0.32) => P.ell(cx, cy, rx, ry, 0x1a1418, a, 3);
  const GRN = WALL_Y - 30;              // bröstningens överkant
  const SOCK = WALL_Y - 4;              // stensockeln

  // ---------- väggen ----------
  for (let y = 5; y < WALL_Y; y++) for (let x = x0; x < FW; x++) {
    let c;
    if (y < GRN) c = PUTS[3];
    else if (y < SOCK) c = GRON[2];
    else c = y === SOCK ? STEN[3] : y === WALL_Y - 1 ? STEN[1] : STEN[2];
    P.px(x, y, sh(c));
  }
  // taklisten och skuggan under den
  hl(x0, 5, W, PUTS[1]); hl(x0, 6, W, PUTS[4]); hl(x0, 7, W, PUTS[2]);
  // putsen: några lugna lagningar i en ljusare och en mörkare ton (inga slumpprickar)
  for (let i = 0; i < Math.ceil(W / 40); i++) {
    const lx = x0 + 6 + i * 40 + Math.round(hash(i, 1, 201) * 20), ly = 12 + Math.round(hash(i, 2, 201) * 30);
    const lw = 4 + Math.round(hash(i, 3, 201) * 5);
    hl(lx, ly, lw, PUTS[4]); hl(lx + 1, ly + 1, lw - 1, PUTS[2]); if (hash(i, 4, 201) > 0.5) px(lx + lw - 1, ly + 2, PUTS[2]);
  }
  // bröstningslisten: ljus ovankant, mörk underkant, skugga ner på den gröna färgen
  hl(x0, GRN - 1, W, PUTS[1]);
  hl(x0, GRN, W, GRON[4]); hl(x0, GRN + 1, W, GRON[3]); hl(x0, GRN + 2, W, GRON[0]); hl(x0, GRN + 3, W, GRON[1]);
  // den gröna färgen: en ljus rand under listen och avskavda fläckar där puts syns igenom (få, formade)
  for (let i = 0; i < Math.ceil(W / 22); i++) {
    const fx = x0 + 4 + i * 22 + Math.round(hash(i, 5, 202) * 12), fy = GRN + 8 + Math.round(hash(i, 6, 202) * 14);
    if (hash(i, 7, 202) < 0.55) continue;
    hl(fx, fy, 3, PUTS[2]); hl(fx + 1, fy + 1, 2, PUTS[1]); px(fx - 1, fy + 1, GRON[1]);
  }
  // skoskrap nertill på bröstningen
  for (let i = 0; i < Math.ceil(W / 30); i++) {
    const fx = x0 + 10 + i * 30 + Math.round(hash(i, 8, 203) * 14);
    hl(fx, SOCK - 2, 4, GRON[1]); hl(fx + 2, SOCK - 3, 3, GRON[1]);
  }
  // stensockeln: fogar
  for (let x = x0 + 14; x < FW; x += 32) { vl(x, SOCK + 1, 3, STEN[1]); px(x + 1, SOCK + 1, STEN[4]); }

  // ---------- golvet: terrazzo ----------
  const FALT_X = 48, FALT_Y = 34; // fälten mellan skarvlisterna
  for (let y = WALL_Y; y < FH; y++) for (let x = x0; x < FW; x++) {
    const fx = Math.floor((x - x0 + 20) / FALT_X), fy = Math.floor((y - WALL_Y + 6) / FALT_Y);
    let c = (fx + fy) & 1 ? STEN[3] : mix(STEN[3], STEN[4], 0.35); // fälten har var sin ton
    if ((x - x0 + 20) % FALT_X === 0 || (y - WALL_Y + 6) % FALT_Y === 0) c = mix(STEN[2], 0xb09a6a, 0.3); // skarvlist (mässing)
    P.px(x, y, sh(c));
  }
  // flingorna: en kandidat per 4×4-ruta, glest och jämnt fördelat, i tre toner
  for (let gy = WALL_Y; gy < FH; gy += 4) for (let gx = x0 - (x0 & 3); gx < FW; gx += 4) {
    const h = hash(gx, gy, 204);
    if (h > 0.3) continue;
    const x = gx + Math.floor(hash(gx, gy, 205) * 3), y = gy + Math.floor(hash(gx, gy, 206) * 3);
    if (x < x0) continue;
    const k = hash(gx, gy, 207);
    const c = k < 0.5 ? STEN[2] : k < 0.72 ? STEN[1] : k < 0.86 ? 0x9a6c58 : STEN[5];
    px(x, y, c);
    if (h < 0.08) px(x + 1, y, c); // några större flingor
  }
  // skuggan där golvet möter väggen
  P.darken(x0, WALL_Y, W, 1, 0.72); P.darken(x0, WALL_Y + 1, W, 1, 0.84); P.darken(x0, WALL_Y + 2, W, 1, 0.93);

  // ---------- hissen ----------
  const hx = x0 + 12, hw = 34, ht = 24;
  // karmen: målad stålram med ljus ovankant/vänsterkant och mörk kontur
  rect(hx - 4, ht - 4, hw + 8, WALL_Y - ht + 4, STAL[1]);
  hl(hx - 4, ht - 4, hw + 8, STAL[0]); vl(hx - 4, ht - 4, WALL_Y - ht + 4, STAL[0]); vl(hx + hw + 3, ht - 4, WALL_Y - ht + 4, STAL[0]);
  hl(hx - 3, ht - 3, hw + 6, STAL[3]); vl(hx - 3, ht - 3, WALL_Y - ht + 3, STAL[3]);
  hl(hx - 2, ht - 1, hw + 4, STAL[0]); vl(hx - 1, ht - 1, WALL_Y - ht + 1, STAL[0]); vl(hx + hw, ht - 1, WALL_Y - ht + 1, STAL[2]);
  // dörrbladen: borstat stål i lodräta strimmor, mittfogen och ljus från vänster
  for (let y = ht; y < WALL_Y; y++) for (let x = hx; x < hx + hw; x++) {
    const i = x - hx, half = i < hw / 2 ? i : i - hw / 2;
    let c = (i * 7) % 5 === 0 ? STAL[4] : (i * 3) % 7 === 2 ? STAL[2] : STAL[3];
    if (half === 0) c = STAL[5];
    if (i === (hw >> 1) - 1) c = STAL[0];
    if (i === hw - 1) c = STAL[1];
    if (y === ht) c = STAL[5];
    if (y >= WALL_Y - 2) c = STAL[1];
    P.px(x, y, sh(c));
  }
  // våningsvisaren ovanför dörren: svart ruta med en tänd pil (hissen står still)
  rect(hx + 11, ht - 3, 12, 2, 0x1a1c22); px(hx + 16, ht - 3, 0xe85a3a); px(hx + 17, ht - 3, 0xe85a3a); px(hx + 16, ht - 2, 0x8a2a1a);
  // knappanelen till höger om karmen
  const kx = hx + hw + 5, ky = ht + 30; // (under anslagstavlan, i handhöjd)
  rect(kx, ky, 5, 13, STAL[3]); hl(kx, ky, 5, STAL[5]); vl(kx, ky, 13, STAL[4]); vl(kx + 4, ky + 1, 12, STAL[1]); hl(kx + 1, ky + 12, 4, STAL[1]);
  P.darken(kx + 5, ky + 1, 1, 13, 0.8); P.darken(kx + 1, ky + 13, 5, 1, 0.8);
  rect(kx + 2, ky + 3, 2, 2, STAL[0]); px(kx + 2, ky + 3, 0xe0e4e8);
  rect(kx + 2, ky + 7, 2, 2, STAL[0]); P.px(kx + 2, ky + 7, night ? 0xff8a3a : 0xd86a2a); // anropsknappen lyser orange
  if (night) P.ell(kx + 3, ky + 8, 4, 3, 0xff8a3a, 0.35, 3);
  // tröskeln i stål på golvet och skuggan framför dörren
  hl(hx - 2, WALL_Y, hw + 4, STAL[4]); hl(hx - 2, WALL_Y + 1, hw + 4, STAL[2]); hl(hx - 2, WALL_Y + 2, hw + 4, STAL[1]);
  // HISS-skylten: grön emaljplåt med ljus kant
  const hs = $t('HISS'), hsw = textW(SMALL, hs) + 6, hsx = hx + ((hw - hsw) >> 1);
  rect(hsx, ht - 13, hsw, 9, GRON[0]); P.box(hsx, ht - 13, hsw, 9, sh(0x0e1a12));
  hl(hsx + 1, ht - 12, hsw - 2, GRON[2]);
  P.darken(hsx + 1, ht - 4, hsw, 1, 0.8);
  text(P, SMALL, hs, hsx + 3, ht - 11, night ? 0xb8a860 : 0xffd23f);
  // lappen TRASIG: tejpad snett över mittfogen, med skugga och två tejpbitar
  const nx = hx + 4, ny = ht + 22, nw = textW(SMALL, $t('TRASIG')) + 6;
  P.darken(nx + 1, ny + 1, nw, 12, 0.78);
  for (let j = 0; j < 11; j++) hl(nx + (j > 5 ? 1 : 0), ny + j, nw, j === 0 ? 0xfffbf0 : j === 10 ? 0xd8d0bc : 0xf4efe0);
  rect(nx - 1, ny - 1, 4, 2, 0xe8e4d4, 0.85); rect(nx + nw - 3, ny - 1, 4, 2, 0xe8e4d4, 0.85);
  text(P, SMALL, $t('TRASIG'), nx + 3, ny + 3, sh(0xc9323a));
  hl(nx + 3, ny + 9, nw - 6, 0xc9323a, 0.7);

  // ---------- 7 TR och anslagstavlan ----------
  text(P, SMALL, $t('7 TR'), x0 + 59, 17, sh(PUTS[4]));
  text(P, SMALL, $t('7 TR'), x0 + 58, 16, sh(GRON[0]));
  const ax = x0 + 56, ay = 28, aw = 34, ah = 24;
  P.darken(ax + 1, ay + ah, aw, 1, 0.82); P.darken(ax + aw, ay + 1, 1, ah, 0.82);
  rect(ax, ay, aw, ah, TRA[1]);
  hl(ax, ay, aw, TRA[3]); vl(ax, ay, ah, TRA[3]); hl(ax + 1, ay + ah - 1, aw - 1, TRA[0]); vl(ax + aw - 1, ay + 1, ah - 1, TRA[0]);
  rect(ax + 2, ay + 2, aw - 4, ah - 4, KORK[2]);
  hl(ax + 2, ay + 2, aw - 4, KORK[0]); vl(ax + 2, ay + 3, ah - 5, KORK[1]);
  for (let j = 0; j < ah - 6; j += 3) for (let i = (j % 2) * 2; i < aw - 6; i += 4) px(ax + 4 + i, ay + 4 + j, KORK[3]);
  const lapp = (dx, dy, w, h, c, nal, rader = true) => {
    P.darken(ax + dx + 1, ay + dy + 1, w, h, 0.8);
    rect(ax + dx, ay + dy, w, h, c); hl(ax + dx, ay + dy + h - 1, w, mul(c, 0.86));
    if (rader) for (let l = 2; l < h - 1; l += 2) hl(ax + dx + 1, ay + dy + l, w - 3 - (l & 2 ? 1 : 0), 0x8a8478);
    px(ax + dx + (w >> 1), ay + dy + 1, nal); px(ax + dx + (w >> 1), ay + dy, mul(nal, 0.6));
  };
  lapp(4, 4, 9, 12, 0xf4efe0, 0xc9323a);
  lapp(16, 4, 12, 8, 0xf2e28a, 0x3a7bd5);
  // avrivningslappen: remsor nertill, en redan riven
  lapp(15, 13, 14, 6, 0xf4efe0, 0x46a35a, false);
  hl(ax + 17, ay + 15, 9, 0x8a8478);
  for (let i = 0; i < 6; i++) if (i !== 3) { vl(ax + 15 + i * 2 + 1, ay + 19, 3, 0xf4efe0); px(ax + 15 + i * 2 + 1, ay + 19, 0x8a8478); }

  // ---------- trappautomaten ----------
  const tx = Math.min(x0 + 100, FW - 14), ty = 56; // (smalt trapphus: automaten får plats ändå)
  P.darken(tx + 1, ty + 9, 7, 1, 0.8); P.darken(tx + 7, ty + 1, 1, 8, 0.8);
  rect(tx, ty, 7, 9, PUTS[4]); hl(tx, ty, 7, 0xfffaee); vl(tx + 6, ty + 1, 8, PUTS[2]); hl(tx + 1, ty + 8, 6, PUTS[1]);
  rect(tx + 2, ty + 2, 3, 4, PUTS[2]);
  P.rect(tx + 2, ty + 3, 3, 2, night ? 0xffa040 : 0xc08030);
  if (night) P.ell(tx + 3, ty + 4, 7, 6, 0xffa040, 0.3, 3);

  // ---------- grannens dörr (bara i det breda trapphuset) ----------
  if (wide) {
    const dx = x0 + 112, dw = 28, dt = 30;
    rect(dx - 3, dt - 3, dw + 6, WALL_Y - dt + 3, PUTS[1]); hl(dx - 3, dt - 3, dw + 6, PUTS[0]); vl(dx - 3, dt - 3, WALL_Y - dt + 3, PUTS[0]);
    vl(dx + dw + 2, dt - 2, WALL_Y - dt + 2, PUTS[2]);
    for (let y = dt; y < WALL_Y; y++) for (let x = dx; x < dx + dw; x++) {
      let c = TRA[2];
      if ((x - dx) % 7 === 3) c = TRA[1];      // fanérens ådring i lodräta band
      if (x === dx) c = TRA[3];
      if (x === dx + dw - 1 || y === WALL_Y - 1) c = TRA[0];
      if (y === dt) c = TRA[4];
      P.px(x, y, sh(c));
    }
    // titthålet, namnskylten (blank mässing), brevinkastet och handtaget
    px(dx + 14, dt + 10, 0x1a1c22); px(dx + 13, dt + 10, STAL[4]);
    rect(dx + 9, dt + 15, 11, 3, 0xd8b860); hl(dx + 9, dt + 15, 11, 0xf0d890); hl(dx + 9, dt + 17, 11, 0x9a7a30);
    rect(dx + 8, dt + 30, 13, 3, 0xc8a850); hl(dx + 9, dt + 31, 11, 0x3a2a14); hl(dx + 8, dt + 30, 13, 0xe8cc80);
    rect(dx + dw - 6, dt + 26, 4, 2, 0xd8b860); px(dx + dw - 6, dt + 26, 0xf0d890); px(dx + dw - 3, dt + 27, 0x9a7a30);
    // dörrmattan
    skugga(dx + dw / 2, WALL_Y + 6, dw / 2 + 3, 3, 0.25);
    for (let y = WALL_Y + 2; y < WALL_Y + 9; y++) for (let x = dx - 2; x < dx + dw + 2; x++) {
      let c = ((x + y) & 3) === 0 ? 0x6a4a2a : 0x8a643a;
      if (y === WALL_Y + 2) c = 0xa47c4a; if (y === WALL_Y + 8 || x === dx + dw + 1) c = 0x4a321c;
      px(x, y, c);
    }
  }

  // ---------- plafonden i taket ----------
  const lx = x0 + 66;
  rect(lx - 7, 8, 14, 1, PUTS[1]);
  P.rect(lx - 6, 9, 12, 2, night ? 0xfff6d8 : sh(0xf0ece0)); P.hl(lx - 5, 11, 10, night ? 0xf0e0b0 : sh(0xd8d2c4)); P.hl(lx - 3, 12, 6, night ? 0xe0c890 : sh(0xc4beb0));
  if (!night) P.hl(lx - 4, 9, 3, 0xffffff);

  // ---------- barnvagnen under anslagstavlan ----------
  const bx = x0 + 60, by = 114; // by = hjulens fotlinje
  skugga(bx + 11, by + 1, 15, 3, 0.35);
  // ritad ur en liten bild: sufflett till vänster, korg med vit list, kromat handtag och fyra hjul (två syns)
  const BILD = [
    '....kkkkk.................',
    '...kllllmk................',
    '..kllmdmmdk............kk.',
    '..klmmdmmmdk..........kSk.',
    '.klmmmdmmmmdk........kSk..',
    '.klmmmmdmmmmdkkkkkkkkSk...',
    'klmmmmmdmmmmwwwwwwwwwSk...',
    'klmmmmmmmmmmmmmmmmmmmdk...',
    'kmmmmmmmmmmmmmmmmmmmmdk...',
    'kdmmmmmmmmmmmmmmmmmmddk...',
    '.kdddddddddddddddddddk....',
    '..kkkkkkkkkkkkkkkkkkk.....',
    '....S.............S.......',
    '...S.S...........S.S......',
    '..ttttt.........ttttt.....',
    '.ttgggtt.......ttgggtt....',
    '.ttghgtt.......ttghgtt....',
    '.ttgggtt.......ttgggtt....',
    '..ttttt.........ttttt.....',
  ];
  const BF = { k: VAGN[0], d: VAGN[1], m: VAGN[2], l: VAGN[3], w: 0xe8e4dc, S: STAL[2], t: 0x24242a, g: 0x3a3a42, h: STAL[4] };
  BILD.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) if (BF[rad[i]] !== undefined) px(bx + i, by - BILD.length + 1 + j, BF[rad[i]]); });

  // ---------- pizzakartonger vid hissen ----------
  const pkx = x0 + 5, pky = 102;
  skugga(pkx + 10, pky + 2, 12, 3, 0.35);
  for (let i = 0; i < 3; i++) {
    const yy = pky - i * 5, xx = pkx + (i & 1);
    rect(xx, yy - 4, 19, 5, PAPP[2]); hl(xx, yy - 4, 19, PAPP[3]); hl(xx, yy, 19, PAPP[0]); vl(xx + 18, yy - 3, 3, PAPP[1]);
    px(xx + 4, yy - 2, 0xc9323a); px(xx + 5, yy - 2, 0xc9323a); px(xx + 8, yy - 2, 0x46a35a); hl(xx + 11, yy - 2, 4, PAPP[1]);
    if (i === 0) { px(xx + 14, yy - 3, 0xa07a48); px(xx + 15, yy - 3, 0xa07a48); } // en fettfläck
  }
  // ett tappat reklamblad på golvet
  const rx0 = x0 + 5, ry0 = 162;
  P.darken(rx0 + 1, ry0 + 1, 9, 6, 0.85);
  rect(rx0, ry0, 9, 6, 0xf4efe0); rect(rx0 + 1, ry0 + 1, 4, 3, 0xd9433b); hl(rx0 + 6, ry0 + 1, 2, 0x8a8478); hl(rx0 + 6, ry0 + 3, 2, 0x8a8478); hl(rx0, ry0 + 5, 9, 0xd8d0bc);

  // ---------- trappan ner mot våning 6 ----------
  // Öppningen i golvet: trappan går ner mot betraktaren. Till vänster trapphusögat (mörkt, med räcket),
  // till höger väggen i schaktet som syns allt mer ju längre ner trappan går.
  const L = FW - 82, R = FW - 8, T = 128, STEG = 11;
  const xl = (y) => L + 3 + Math.round(Math.max(0, y - T) * 0.32); // stegens vänsterkant (ögat vidgas nedåt)
  const xr = (y) => R - Math.round(Math.max(0, y - T) * 0.13);     // stegens högerkant (väggen syns)
  // golvkanten runt öppningen: skugga på golvet ovanför och kantlisten
  for (let y = T; y < FH; y++) {
    const s = Math.floor((y - T - 3) / STEG), d = y - T - 3 - s * STEG, f = Math.max(0.35, 1 - Math.max(0, s) * 0.085);
    const a = xl(y), b = xr(y);
    for (let x = L; x < R; x++) {
      let c;
      if (y < T + 3) c = y === T ? STEN[5] : y === T + 1 ? STEN[2] : STEN[1]; // landningens kant (nosen)
      else if (x < a) { // ögat: mörkt, med en skymt av trappan längre ner
        c = MORK;
        if (y < T + 6) c = mix(MORK, STEN[1], 0.35);
        else if ((y - T) % 9 === 0 && x < a - 2) c = mix(MORK, STEN[1], 0.18);
        if (x === a - 1) c = mix(MORK, STEN[1], 0.4); // stegens vänstra kant (vangen)
      } else if (x >= b) { // schaktväggen: puts upptill, grön bröstning längre ner, skuggad
        c = y - T < 44 ? PUTS[1] : GRON[1];
        if (y - T === 44) c = GRON[3];
        if (x === b) c = mul(c, 0.7); // hörnet där stegen möter väggen
        c = mul(c, 0.92 - (y - T) * 0.002);
      } else { // steget: ovansida (6 rader) med halkskydd och nos, sedan sättsteget (5 rader)
        if (d === 0) c = STEN[2];                    // skuggan där ovansidan möter sättsteget ovanför
        else if (d < 5) c = STEN[4];                 // ovansidan
        else if (d === 5) c = STEN[5];               // nosen fångar ljuset
        else if (d === 6) c = STEN[0];               // skuggan under nosen
        else c = d === STEG - 1 ? STEN[0] : STEN[1]; // sättsteget, mörkt
        if (x === b - 1 && d < 6) c = mix(c, STEN[1], 0.5);
        c = mul(c, f);
      }
      P.px(x, y, sh(c));
    }
  }
  // glesa flingor i stegens ovansida
  for (let s = 0; s * STEG + T + 3 < FH; s++) {
    const yy = T + 3 + s * STEG;
    for (let k = 0; k < 6; k++) {
      const x = xl(yy) + 2 + Math.floor(hash(s, k, 208) * (xr(yy) - xl(yy) - 4)), y = yy + 1 + Math.floor(hash(s, k, 209) * 3);
      if (y >= FH) continue;
      px(x, y, mul(hash(s, k, 210) > 0.5 ? STEN[2] : STEN[5], 1 - s * 0.085));
    }
  }
  // handledaren på schaktväggen: trä på små konsoler, följer trappan ner
  for (let y = T + 4; y < FH; y++) {
    const x = xr(y) + Math.round((R - xr(y)) * 0.45);
    if (R - xr(y) < 6) continue;
    px(x, y, TRA[2]); px(x + 1, y, TRA[0]);
    P.darken(x + 2, y + 1, 1, 1, 0.8);
    if ((y - T) % 18 === 8) { px(x + 1, y + 1, STAL[1]); px(x + 2, y + 2, STAL[1]); }
  }
  // räcket längs ögat: metallstolpar på varje steg och en ledstång i trä ovanpå, med skugga på stegen
  const HOJD = 18;
  const ledx = (y) => xl(y + HOJD); // ledstången ligger rakt över stegens kant
  for (let y = T - HOJD + 3; y < FH; y++) {
    const x = ledx(y);
    if (y >= T + 2) for (let k = 0; k < 2; k++) { // skuggan från ledstången faller snett ner till höger på stegen
      const sx = x + 4 + k, sy = y + 3;
      if (sy < FH && sx >= xl(sy) && sx < xr(sy)) P.darken(sx, sy, 1, 1, 0.78);
    }
  }
  for (let s = 0; T + 3 + s * STEG + 5 < FH + HOJD; s++) {
    const base = T + 3 + s * STEG + 4, x = xl(base);
    if (base < FH) { // stolpens skugga på steget
      for (let i = 1; i < 4; i++) if (base - 1 < FH) P.darken(x + 1 + i, base - 1 + (i >> 1), 1, 1, 0.8);
    }
    for (let y = base - HOJD + 1; y < Math.min(base, FH); y++) { px(x, y, STAL[4]); px(x + 1, y, STAL[1]); }
    if (base < FH) { px(x - 1, base, STAL[0]); px(x + 2, base, STAL[0]); } // fästet
  }
  for (let y = T - HOJD + 3; y < FH; y++) {
    const x = ledx(y);
    px(x - 1, y, TRA[3]); px(x, y, TRA[2]); px(x + 1, y, TRA[0]);
  }
  // stolpen överst vid landningen (räckets början) med markskugga och ändknopp
  const nx0 = ledx(T - HOJD + 3);
  skugga(nx0 + 1, T + 1, 4, 1.5, 0.35);
  for (let y = T - HOJD - 1; y < T + 1; y++) { px(nx0 - 1, y, STAL[4]); px(nx0, y, STAL[3]); px(nx0 + 1, y, STAL[1]); px(nx0 + 2, y, STAL[0]); }
  rect(nx0 - 2, T - HOJD - 3, 5, 3, TRA[2]); hl(nx0 - 2, T - HOJD - 3, 5, TRA[4]); hl(nx0 - 1, T - HOJD - 1, 4, TRA[0]);

  // ---------- ljuset ----------
  if (night) {
    // plafonden lyser: ett varmt sken på väggen och en ljuspöl på golvet (platta steg)
    P.ell(lx, 16, 36, 18, 0xfff0c0, 0.3, 4);
    P.ell(lx, WALL_Y + 22, 50, 16, 0xfff0c8, 0.16, 3);
    P.rect(x0, 5, W, FH - 5, 0x0a0f2a, 0.08);
  } else {
    // dagsljus från ett fönster en trappa ner: ögat ljusnar lite nertill
    P.ell(xl(FH) - 6, FH - 4, 10, 8, 0xf0e8d8, 0.08, 3);
  }
}
