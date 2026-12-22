// 🛁 DOCKSKÅPETS BADRUM (rum 4) – omritat från grunden 2026-12-22 (Carl: «dockskap-4 … måste göras om», «gör om hela
// nya bilden»). Förut låg room.js-badrummets kakel kvar med brus i varje platta och schackrutigt golv i små rutor. Nu
// målas hela rummet här i stadens stil: platta ytor med 3–5 toner, ljuset uppifrån vänster, fogar och kanter i en
// mörkare ton av grannfärgen (aldrig svart) och lugna, större plattor.
//   • väggen per kakelstil: målad överdel med taklist och kakelkant (Blått), kakel med ljus överkant och skuggad underkant,
//     bård, listell eller mässingslist, och en kaklad sockel; fönstren får en målad karm, frostat glas i platta band och
//     en kaklad fönsterbänk
//   • golvet per kakelstil: stora gräddvita plattor med blå insatser (Blått), grå plattor, marmor med en mjuk åder,
//     skiffer i förband, brunt 70-tal eller slitna plattor – och en golvbrunn
//   • på väggen (bakgrund, inget att trycka på): ventilen, taklampan, handdukarna på sina stänger, glashyllan med
//     tandborstmugg och flaskor, krokarna med morgonrocken och handdukstorken; i det slitna badrummet fuktfläck och spindelväv
// Utsikten i fönstren väljs fortfarande i Teman: det frostade glaset målas här, andra utsikter kommer från room.js buildBg.
// Allt målas EN gång per (kakelstil, dag/kväll/natt) och cachas som bild, precis som de andra rummen.
import { Pix, mix, mul, hash } from '../core/floor-pix.js';
import { FW, FH, WALL_Y } from './room.js';

const GRADDE = 0xfff8ec;           // gräddvitt i stället för vitt
const WIN_Y = [17, 49];
const KROM = [0x5e6470, 0x8a919c, 0xb8bec6, 0xdfe3e8, 0xf6f7f8];   // krom/stål mörk → ljus
const MASS = [0x7a5a1c, 0xa87e2a, 0xd8a830, 0xf4d060];             // mässing
// kakelstilarna (samma id som dockskap.js KAKEL och room.js BATH). tw × th = väggplattan, ox = förband (förskjutning
// varannan rad), val = hur plattorna växlar ton, halv = kaklat upp till den höjden (ovanför målad vägg i färgen mal),
// golv/fw × fh/fox = golvets slag och plattmått, handduk = handdukarnas färger, rock = morgonrockens färg
const STIL = {
  bla: { tw: 12, th: 12, ox: 0, val: 'rutor', halv: 38, mal: 0xf2efe6, bard: true, golv: 'cabochon', fw: 24, fh: 16, handduk: [0xf0c020, 0xf4f1ea], rock: 0xec9ab4 },
  vit: { tw: 16, th: 8, ox: 8, val: 'en', listell: 0x3a7bd5, golv: 'platta', fw: 16, fh: 16, handduk: [0x3a7bd5, 0xf4f1ea], rock: 0x8ab8e8 },
  marmor: { tw: 32, th: 20, ox: 0, val: 'rutor', ader: 0xb0a898, guld: true, golv: 'marmor', fw: 32, fh: 24, handduk: [0x2f6a64, 0xd8b24a], rock: 0x8a5a9a },
  skiffer: { tw: 24, th: 12, ox: 12, val: 'hash', guld: true, mork: true, golv: 'skiffer', fw: 32, fh: 16, fox: 16, handduk: [0xf4f1ea, 0x8a6a4a], rock: 0x9a7650 },
  '70tal': { tw: 12, th: 12, ox: 0, val: 'rutor', blommor: true, golv: 'platta', fw: 16, fh: 16, handduk: [0xe07a2e, 0x46a35a], rock: 0x46a35a },
  sliten: { tw: 10, th: 10, ox: 0, val: 'hash', sliten: true, golv: 'sliten', fw: 12, fh: 10, handduk: [0xc9423a, 0xd8ccb0], rock: null },
};
const ramp4 = (c) => [mul(c, 0.62), mul(c, 0.82), c, mix(c, GRADDE, 0.35)];
const ytor = (x0, y0, x1, y1, ax0, ay0, ax1, ay1) => x0 < ax1 && x1 > ax0 && y0 < ay1 && y1 > ay0;

// ---------- väggens kakel ----------
// en pixel av kaklet i (x, y): fog uppe och till vänster, ljus kant innanför fogen, skuggad underkant och högerkant och
// en liten glansvinkel uppe till vänster. Raderna räknas nerifrån (sockeln), som en plattsättare gör.
function kakelMaler(S, W, D) {
  const T = S.val === 'rutor' ? [W, mix(W, D, S.ader ? 0.1 : 0.16)] : S.val === 'hash' ? [W, mix(W, D, 0.1), mix(W, D, 0.2)] : [W];
  const ljus = S.mork ? 0.16 : 0.42;
  const L = T.map((c) => mix(c, GRADDE, ljus)), SK = T.map((c) => mix(c, D, 0.45)), GL = T.map((c) => mix(c, GRADDE, S.mork ? 0.26 : 0.7));
  const fog = S.mork ? mul(D, 0.72) : S.sliten ? mix(W, D, 0.85) : mix(W, D, 0.7);
  const V = S.ader ? T.map((c) => mix(c, S.ader, 0.4)) : null;
  const bas = WALL_Y - 4;
  return (x, y) => {
    const ly0 = y - bas + S.th * 40, row = Math.floor(ly0 / S.th), ly = ly0 - row * S.th;
    const u = x - 4 + (row & 1 ? S.ox : 0), tx = Math.floor(u / S.tw), lx = u - tx * S.tw;
    if (lx === 0 || ly === 0) return { c: fog, row, tx, lx, ly, fog: true };
    const i = S.val === 'rutor' ? (tx + row) & 1 : S.val === 'hash' ? (hash(tx, row, 701) * 3) | 0 : 0;
    let c = T[i];
    if (ly === 1 || lx === 1) c = L[i];
    else if (ly === S.th - 1 || lx === S.tw - 1) c = SK[i];
    else if ((ly === 2 && (lx === 2 || lx === 3)) || (lx === 2 && ly === 3)) c = GL[i];
    else if (V && hash(tx, row, 702) > 0.35) {   // marmorns åder: en mjuk linje snett över plattan
      const a = 3 + hash(tx, row, 703) * (S.th - 6), b = 3 + hash(tx, row, 704) * (S.th - 6);
      if (ly === Math.round(a + (b - a) * lx / S.tw + Math.sin(lx * 0.3 + tx) * 1.2)) c = V[i];
    }
    return { c, row, tx, lx, ly, i };
  };
}

// bården i Blått: smala mörkblå plattor med en gräddvit romb i mitten
function bardPx(x, y, y0, D) {
  const B = mix(D, 0x2a5a8a, 0.55), BL = mix(B, GRADDE, 0.3), BS = mul(B, 0.78), R = mix(GRADDE, B, 0.12), RS = mix(GRADDE, B, 0.4);
  const lx = (x - 4) % 12, ly = y - y0;
  if (lx === 0) return BS;
  if (ly === 0) return BL;
  if (ly === 5) return BS;
  const d = Math.abs(lx - 6) + Math.abs(ly - 2.5);
  if (d <= 1.5) return lx > 6 || ly > 3 ? RS : R;
  return B;
}
// 70-talets blomrad: gröna plattor med en gräddgul blomma (fyra kronblad och ett orange öga)
function blomPx(lx, ly, G) {
  const dx = lx - 6, dy = ly - 6, ad = Math.abs(dx) + Math.abs(dy);
  if (dx === 0 && dy === 0) return 0xe07a2e;
  if (ad <= 2 && (dx === 0 || dy === 0)) return dx < 0 || dy < 0 ? 0xf8e8b0 : 0xe8cc80;
  if (Math.abs(dx) === 1 && Math.abs(dy) === 1) return mul(G, 0.8);
  return null;
}

function vaggen(P, S, def, n, x1 = FW - 4) {   // x1 = väggens högra kant (hemmens smalare badrum)
  const W = def.wall, D = def.wallDk;
  const kakel = kakelMaler(S, W, D);
  const halv = S.halv || 0, bardY = halv ? halv + 2 : 0, kakelY = halv ? halv + 8 : 10;
  const M = S.mal || mix(W, GRADDE, 0.55);   // den målade överdelen och taklisten
  const taklist = [mul(M, 0.62), mix(M, GRADDE, 0.6), mix(M, GRADDE, 0.3), mul(M, 0.86), mul(M, 0.92)];
  const sockel = S.mork ? [mix(D, GRADDE, 0.14), mul(D, 0.95), mul(D, 0.86), mul(D, 0.62)] : [mix(D, GRADDE, 0.4), mix(W, D, 0.55), mix(W, D, 0.7), mul(D, 0.7)];
  const ySockel = WALL_Y - 4, yGuld = WALL_Y - 24, listRow = S.listell ? Math.floor((WALL_Y - 28 - (WALL_Y - 4) + S.th * 40) / S.th) : null;
  const blomRow = S.blommor ? Math.floor((40 - (WALL_Y - 4) + S.th * 40) / S.th) : null;
  const G70 = 0x4a8a3a;
  for (let y = 5; y < WALL_Y; y++) for (let x = 4; x < x1; x++) {
    let c;
    if (y === 5) c = mul(M, 0.55);
    else if (y < 10) c = taklist[y - 5];
    else if (y < kakelY && halv) {
      if (y < halv) c = y === 10 ? mul(M, 0.9) : M;                              // målad överdel (skugga under taklisten)
      else if (y < bardY) c = y === halv ? GRADDE : mix(GRADDE, W, 0.5);          // kakelkanten
      else c = bardPx(x, y, bardY, D);
    } else if (y >= ySockel) {                                                    // den kaklade sockeln
      c = (x - 4) % 24 === 0 ? mul(sockel[3], 0.9) : sockel[y - ySockel];
    } else if (S.guld && y >= yGuld && y < yGuld + 3) c = [MASS[3], MASS[2], MASS[0]][y - yGuld];
    else {
      const k = kakel(x, y);
      c = k.c;
      if (!k.fog && listRow != null && k.row === listRow) {                       // Vitts blå listell
        const L = S.listell;
        c = k.ly === 1 ? mix(L, GRADDE, 0.35) : k.ly === S.th - 1 ? mul(L, 0.75) : L;
      } else if (blomRow != null && k.row === blomRow && !k.fog) {                // 70-talets blomrad
        const b = blomPx(k.lx, k.ly, G70);
        c = b ?? (k.ly === 1 || k.lx === 1 ? mix(G70, GRADDE, 0.3) : k.ly === S.th - 1 || k.lx === S.tw - 1 ? mul(G70, 0.78) : G70);
      } else if (S.sliten) {                                                      // det slitna: spruckna och lagade plattor, smuts nertill
        const h = hash(k.tx, k.row, 705);
        if (h > 0.972) c = k.fog ? mul(0x8a8478, 0.9) : (k.lx + k.ly) % 5 === 0 ? 0x8a8478 : 0x9a9488;   // platta som ramlat ner, bruket syns
        else if (h > 0.94 && !k.fog && k.lx - k.ly === 1) c = mix(W, D, 0.9);
        const smuts = Math.max(0, Math.floor((y - (WALL_Y - 30)) / 9));          // tre platta steg mot golvet
        if (smuts) c = mix(c, 0x8a7a58, smuts * 0.07);
      }
    }
    P.px(x, y, n(c));
  }
  // skuggan under taklisten på kaklet och skuggan under mässingslisten
  if (!halv) for (let x = 4; x < x1; x++) P.px(x, 10, n(mix(kakel(x, 10).c, D, 0.3)));
  if (S.guld) for (let x = 4; x < x1; x++) P.px(x, yGuld + 3, n(mix(kakel(x, yGuld + 3).c, D, 0.35)));
  if (halv) for (let x = 4; x < x1; x++) P.px(x, bardY + 6, n(mix(kakel(x, bardY + 6).c, D, 0.4)));
}

// ---------- fönstren: målad karm, frostat glas, spröjs och kaklad fönsterbänk ----------
function fonstren(P, S, def, n, night, frost) {
  const [wy0, wy1] = def.winY || WIN_Y, D = def.wallDk;
  const K = [mix(0xe8e2d4, D, 0.35), 0xe2dccc, 0xf2ede2, GRADDE];   // karmen: mörk, mitten, ljus, ljusast
  const kontur = mix(D, 0x2a1c1e, 0.35);
  for (const [wx0, wx1] of def.windows || []) {
    const ww = wx1 - wx0, wh = wy1 - wy0;
    // karmen (3 px) med ljus överkant och vänsterkant och en kontur i väggens mörka ton
    for (let y = wy0 - 3; y < wy1 + 3; y++) for (let x = wx0 - 3; x < wx1 + 3; x++) {
      if (x >= wx0 && x < wx1 && y >= wy0 && y < wy1) continue;
      const top = y < wy0, lft = x < wx0, bot = y >= wy1, rgt = x >= wx1;
      let c = K[1];
      if ((top && y === wy0 - 3) || (lft && x === wx0 - 3)) c = K[3];
      else if ((bot && y === wy1 + 2) || (rgt && x === wx1 + 2)) c = K[0];
      else if (top || lft) c = K[2];
      else if (y === wy0 - 1 || x === wx0 - 1) c = K[0];                       // innerkanten mot glaset (i skugga)
      P.px(x, y, n(c));
    }
    P.box(wx0 - 4, wy0 - 4, ww + 8, wh + 7, n(kontur));
    if (frost) {   // frostat glas: tre platta band (ljusast upptill), ett rombmönster och en sned glansstrimma
      const B = night ? [0x384464, 0x2e3858, 0x262e4a] : [0xeef4f6, 0xdce8ee, 0xc8d8e2];
      for (let y = wy0; y < wy1; y++) for (let x = wx0; x < wx1; x++) {
        const t = (y - wy0) / wh, b = t < 0.34 ? 0 : t < 0.7 ? 1 : 2;
        let c = B[b];
        const mx = (x - wx0) % 6, my = (y - wy0) % 6;
        if (Math.abs(mx - 3) + Math.abs(my - 3) === 3) c = mix(c, night ? 0x5a6888 : GRADDE, night ? 0.35 : 0.6);
        const s = (((x - wx0) * 2 - (y - wy0) * 3) % 40 + 40) % 40;
        if (!night && (s < 2 || s === 4)) c = mix(c, GRADDE, 0.8);
        P.px(x, y, c);
      }
    }
    // spröjsen: ett kors i karmens färg med skugga under och till höger
    const my = (wy0 + wy1) >> 1, mx = (wx0 + wx1) >> 1;
    P.hl(wx0, my, ww, n(K[2])); P.hl(wx0, my + 1, ww, n(K[0]));
    P.vl(mx, wy0, wh, n(K[2])); P.vl(mx + 1, wy0, wh, n(K[0]));
    // fönsterbänken: kaklad, ljus ovansida, framkant och skugga på kaklet under
    const by = wy1 + 3, bx0 = wx0 - 6, bw = ww + 12, BK = ramp4(S.mork ? mix(def.wall, GRADDE, 0.2) : def.wall);
    P.hl(bx0, by, bw, n(BK[3])); P.hl(bx0, by + 1, bw, n(BK[2])); P.hl(bx0, by + 2, bw, n(BK[1]));
    for (let x = bx0; x < bx0 + bw; x += S.tw >= 16 ? 16 : 12) P.vl(x, by + 1, 2, n(BK[0]));
    P.hl(bx0, by + 3, bw, n(mix(BK[0], 0x2a1c1e, 0.3)));
    P.hl(bx0 + 1, by + 4, bw, n(mul(def.wall, S.mork ? 0.7 : 0.82)));
  }
}

// ---------- sakerna på väggen ----------
function skuggaV(P, x, y, h, f = 0.8) { P.darken(x, y, 1, h, f); }
// handdukar på en blank stång: den långa och den korta, med rand och fransar
function handdukar(P, tx, S, n) {
  const [t1, t2] = S.handduk, y = 41;
  for (const bx of [tx - 9, tx + 8]) { P.rect(bx, y - 2, 2, 5, n(KROM[1])); P.px(bx, y - 2, n(KROM[3])); skuggaV(P, bx + 2, y - 1, 5, 0.82); }
  P.hl(tx - 8, y, 16, n(KROM[3])); P.hl(tx - 8, y + 1, 16, n(KROM[1]));
  [[tx - 7, t1, 17], [tx + 1, t2, 13]].forEach(([x0, col, len]) => {
    const R = ramp4(col), K = n(mix(R[0], 0x2a1c1e, 0.3));
    P.vl(x0 - 1, y + 2, len - 1, K); P.vl(x0 + 6, y + 2, len - 1, K); P.hl(x0, y + 1 + len, 6, K);
    for (let j = 0; j < len; j++) for (let i = 0; i < 6; i++) {
      let c = i === 0 ? R[3] : i === 5 ? R[1] : i === 3 ? mix(R[2], R[1], 0.5) : R[2];
      if (j === 0) c = R[1];                                                      // över stången
      if (j >= len - 5 && j < len - 3) c = i === 0 ? GRADDE : mix(c, GRADDE, 0.6); // randen
      if (j === len - 1) c = i & 1 ? R[0] : R[1];                                // fransarna
      P.px(x0 + i, y + 1 + j, n(c));
    }
    skuggaV(P, x0 + 7, y + 3, len - 1, 0.8); P.darken(x0 + 1, y + 2 + len, 7, 1, 0.84);
  });
}
// handdukstorken: två kromrör och sex stegpinnar, en vikt handduk över en pinne
function handdukstork(P, x0, S, n, D) {
  const y0 = 30, y1 = WALL_Y - 8;
  for (let y = y0; y < y1; y++) for (const sx of [x0, x0 + 14]) { P.px(sx - 1, y, n(KROM[0])); P.px(sx, y, n(KROM[3])); P.px(sx + 1, y, n(KROM[1])); P.px(sx + 2, y, n(KROM[0])); }
  for (const sx of [x0, x0 + 14]) { P.rect(sx - 1, y0 - 1, 4, 1, n(KROM[2])); P.rect(sx - 1, y1, 4, 2, n(KROM[1])); P.px(sx - 1, y1, n(KROM[3])); P.vl(sx, y1 + 2, WALL_Y - 4 - y1 - 2, n(KROM[0])); }
  for (let y = y0 + 4; y < y1 - 2; y += 7) { P.hl(x0 + 3, y - 1, 10, n(KROM[0])); P.hl(x0 + 3, y, 10, n(KROM[3])); P.hl(x0 + 3, y + 1, 10, n(KROM[1])); P.hl(x0 + 3, y + 2, 10, n(KROM[0])); P.darken(x0 + 3, y + 3, 11, 1, 0.86); }
  skuggaV(P, x0 + 3, y0, y1 - y0, 0.86); skuggaV(P, x0 + 17, y0, y1 - y0, 0.84);
  // den vikta handduken över tredje pinnen
  const R = ramp4(S.handduk[1] === 0xf4f1ea ? S.handduk[0] : S.handduk[1]), ty = y0 + 4 + 14;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) {
    let c = i === 0 ? R[3] : i === 9 ? R[1] : R[2];
    if (j === 0) c = R[3]; if (j === 1) c = R[1];
    if (j === 8 || j === 9) c = mix(c, GRADDE, 0.55);
    if (j === 11) c = i & 1 ? R[0] : R[1];
    P.px(x0 + 3 + i, ty + j, n(c));
  }
  skuggaV(P, x0 + 13, ty + 2, 10, 0.82);
}
// glashyllan med tandborstmuggen, schampoflaskan, tvålpumpen och en liten burk
function glashylla(P, x0, y0, n) {
  const w = 34, GL = [0x8ab4c2, 0xb8dce6, 0xe0f2f6];
  // muggen med två tandborstar
  const MU = ramp4(0x5ab0e0);
  for (let y = y0 - 6; y < y0; y++) for (let i = 0; i < 5; i++) P.px(x0 + 3 + i, y, n(i === 0 ? MU[3] : i === 4 ? MU[1] : MU[2]));
  P.hl(x0 + 3, y0 - 6, 5, n(MU[0]));
  for (const [bx, c] of [[x0 + 4, 0xe8505a], [x0 + 6, 0x7ac060]]) { P.vl(bx, y0 - 11, 5, n(c)); P.rect(bx - 1 + (bx & 1), y0 - 12, 2, 2, n(GRADDE)); }
  // schampoflaskan
  const SC = ramp4(0xe86a8a);
  P.rect(x0 + 13, y0 - 12, 2, 2, n(SC[0]));
  for (let y = y0 - 10; y < y0; y++) for (let i = 0; i < 5; i++) P.px(x0 + 11 + i, y, n(i === 0 ? SC[3] : i === 4 ? SC[1] : SC[2]));
  P.hl(x0 + 12, y0 - 6, 3, n(GRADDE)); P.hl(x0 + 12, y0 - 5, 3, n(mix(GRADDE, SC[2], 0.4)));
  // tvålpumpen
  const TV = ramp4(0xf0c84a);
  P.hl(x0 + 20, y0 - 10, 3, n(KROM[2])); P.vl(x0 + 21, y0 - 9, 2, n(KROM[1]));
  for (let y = y0 - 7; y < y0; y++) for (let i = 0; i < 4; i++) P.px(x0 + 20 + i, y, n(i === 0 ? TV[3] : i === 3 ? TV[1] : TV[2]));
  // en liten rund burk (bomullstussar)
  for (let y = y0 - 4; y < y0; y++) for (let i = 0; i < 5; i++) P.px(x0 + 27 + i, y, n(y === y0 - 4 ? mix(GRADDE, 0xc8dce8, 0.2) : i === 0 ? 0xe0f2f6 : i === 4 ? 0x9ac0cc : 0xc8e0e8));
  P.px(x0 + 28, y0 - 5, n(GRADDE)); P.px(x0 + 30, y0 - 5, n(GRADDE));
  // skuggorna på väggen bakom sakerna (åt höger)
  for (const [sx, h] of [[x0 + 8, 6], [x0 + 16, 10], [x0 + 24, 7], [x0 + 32, 4]]) skuggaV(P, sx, y0 - h + 1, h - 1, 0.84);
  // glaset och kromkonsolerna
  P.hl(x0, y0, w, n(GL[2])); P.hl(x0, y0 + 1, w, n(GL[1])); P.px(x0, y0 + 1, n(GL[0])); P.px(x0 + w - 1, y0 + 1, n(GL[0]));
  P.darken(x0 + 1, y0 + 2, w, 1, 0.82);
  for (const bx of [x0 + 3, x0 + w - 5]) { P.rect(bx, y0 + 2, 2, 3, n(KROM[1])); P.px(bx, y0 + 2, n(KROM[3])); skuggaV(P, bx + 2, y0 + 3, 2, 0.84); }
}
// krokarna och morgonrocken
function morgonrock(P, x0, col, n) {
  const R = ramp4(col), y0 = 30;
  P.hl(x0 - 4, y0 - 2, 26, n(MASS[3])); P.hl(x0 - 4, y0 - 1, 26, n(MASS[1])); P.darken(x0 - 3, y0, 26, 1, 0.84);
  P.rect(x0 + 18, y0, 2, 3, n(MASS[2])); P.px(x0 + 18, y0 + 2, n(MASS[3]));      // den tomma kroken
  const cx = x0 + 8, K = n(mix(R[0], 0x2a1c1e, 0.35));
  const halvAv = (j) => (j < 4 ? 4 + j : j < 30 ? 8 : 8 + ((j - 28) >> 1));
  for (let j = 0; j < 36; j++) { const half = halvAv(j); P.px(cx - half - 1, y0 + j, K); P.px(cx + half, y0 + j, K); }
  P.hl(cx - 4, y0 - 1, 8, K); P.hl(cx - halvAv(35), y0 + 36, halvAv(35) * 2, K);
  for (let j = 0; j < 36; j++) {
    const half = halvAv(j);
    for (let i = -half; i < half; i++) {
      let c = R[2];
      if (i === -half) c = R[3];
      else if (i === half - 1) c = R[1];
      else if (i === -half + 3 && j > 4 && j < 26) c = R[1];                    // ärmens kant
      else if (i === half - 4 && j > 4 && j < 26) c = mix(R[1], R[2], 0.5);
      if (j < 16 && Math.abs(i + 0.5) <= (16 - j) * 0.3 && Math.abs(i + 0.5) > (16 - j) * 0.3 - 2) c = i < 0 ? R[3] : mix(R[3], R[2], 0.4);   // kragen (V)
      if (j === 17 || j === 18) c = j === 17 ? R[1] : R[0];                    // skärpet
      if (j === 35) c = i & 1 ? R[1] : R[0];
      P.px(cx + i, y0 + j, n(c));
    }
    P.darken(cx + half + 1, y0 + j + 1, 1, 1, 0.8);
  }
  P.vl(cx + 3, y0 + 19, 7, n(R[1])); P.vl(cx + 4, y0 + 19, 6, n(R[0]));          // skärpets knut
  for (const px of [cx - 6, cx + 2]) { P.hl(px, y0 + 22, 4, n(R[0])); P.rect(px, y0 + 23, 4, 3, n(mix(R[2], R[1], 0.5))); P.px(px, y0 + 23, n(R[2])); }   // fickorna
  for (const [ax, w] of [[cx - 8, 3], [cx + 5, 3]]) { P.hl(ax, y0 + 26, w, n(R[3])); P.hl(ax, y0 + 27, w, n(R[1])); }                      // ärmarnas muddar
  P.vl(cx - 1, y0 - 3, 2, n(MASS[1])); P.px(cx, y0 - 3, n(MASS[1]));                                                                       // hängaren
  P.darken(cx - 8, y0 + 37, 19, 1, 0.84);
}
// taklampan: en opalglaskupa på en mässingsring; tänd på kvällen (två platta ljuscirklar på väggen)
function taklampa(P, lx, lit, n) {
  if (lit) for (const [rx, ry, a] of [[46, 22, 0.07], [28, 13, 0.08]]) for (let y = 5; y < 5 + ry; y++) for (let x = lx - rx; x <= lx + rx; x++) {
    if (((x - lx) / rx) ** 2 + ((y - 5) / ry) ** 2 <= 1) P.px(x, y, 0xfff0c0, a);
  }
  P.hl(lx - 6, 5, 12, n(MASS[1])); P.hl(lx - 5, 6, 10, n(MASS[3]));
  const G = lit ? [0xf0d890, 0xfff0c0, 0xfff8e0, 0xfffcf0] : [0xb8b4a8, 0xd8d4c8, 0xeeeae0, GRADDE];
  [[7, 6], [8, 7], [9, 7], [10, 6], [11, 4]].forEach(([y, h]) => { for (let i = -h; i < h; i++) P.px(lx + i, y, n(i < -h + 2 ? G[3] : i > h - 3 ? G[0] : i < 0 ? G[2] : G[1])); });
  P.hl(lx - 2, 12, 4, n(MASS[1]));
}
// ventilen uppe till vänster
function ventil(P, D, n) {
  const x0 = 10, y0 = 13, w = 12, h = 8, V = [mix(0xdcdcd4, D, 0.5), 0xd8d6ce, 0xeeece6, GRADDE];
  P.rect(x0, y0, w, h, n(V[1])); P.hl(x0, y0, w, n(V[3])); P.vl(x0, y0, h, n(V[3])); P.hl(x0, y0 + h - 1, w, n(V[0])); P.vl(x0 + w - 1, y0, h, n(V[0]));
  for (let y = y0 + 2; y < y0 + h - 1; y += 2) { P.hl(x0 + 2, y, w - 4, n(mix(V[0], 0x2a1c1e, 0.35))); }
  P.darken(x0 + 1, y0 + h, w, 1, 0.84); P.darken(x0 + w, y0 + 1, 1, h, 0.84);
}
// det slitna badrummets fuktfläck och spindelväv
function slitet(P, def, n, R = FW) {   // R = väggens högra kant
  const W = def.wall;
  for (let y = 11; y < 24; y++) for (let x = R - 64; x < R - 26; x++) {
    const d = Math.hypot((x - (R - 45)) / 18, (y - 14) / 9) + (hash(x >> 2, y >> 2, 707) - 0.5) * 0.3;
    if (d < 1) P.px(x, y, n(mix(W, 0x8a7448, d > 0.72 ? 0.32 : 0.18)));
  }
  const col = n(mix(W, GRADDE, 0.7)), cx = R - 5, cy = 10;
  for (const a of [0.15, 0.55, 0.95, 1.35]) for (let d = 2; d < 16; d++) P.px(Math.round(cx - Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), col);
  for (const rr of [6, 11]) for (let a = 0.1; a <= 1.45; a += 0.1) P.px(Math.round(cx - Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr + Math.sin(a * 2)), col);
}

// ---------- golvet ----------
function golvMaler(S, A, B) {
  const fw = S.fw, fh = S.fh;
  if (S.golv === 'cabochon') {   // stora gräddvita plattor med små blå romber i hörnen
    const T = [A, mix(A, B, 0.05)], L = T.map((c) => mix(c, GRADDE, 0.6)), SK = T.map((c) => mix(c, B, 0.16)), fog = mix(A, B, 0.32);
    const R = [B, mix(B, GRADDE, 0.35), mul(B, 0.78)];
    return (x, yy) => {
      const tx = Math.floor(x / fw), ty = Math.floor(yy / fh), lx = x - tx * fw, ly = yy - ty * fh;
      const dx = Math.min(lx, fw - lx), dy = Math.min(ly, fh - ly);
      if (dx + dy <= 2) return dx + dy === 0 ? R[2] : lx >= fw / 2 && ly >= fh / 2 ? R[1] : lx < fw / 2 && ly < fh / 2 ? R[2] : R[0];
      if (lx === 0 || ly === 0) return fog;
      const i = (hash(tx, ty, 711) * 2) | 0;
      if (ly === 1 || lx === 1) return L[i];
      if (ly === fh - 1) return SK[i];
      return T[i];
    };
  }
  if (S.golv === 'marmor') {   // stora plattor i två toner och en mjuk åder i varannan
    const T = [A, B], L = T.map((c) => mix(c, GRADDE, 0.5)), SK = T.map((c) => mix(c, 0x8a8070, 0.14)), fog = mix(B, 0x9a9080, 0.35);
    const V = T.map((c) => mix(c, 0xa89e8c, 0.4));
    return (x, yy) => {
      const tx = Math.floor(x / fw), ty = Math.floor(yy / fh), lx = x - tx * fw, ly = yy - ty * fh, i = (tx + ty) & 1;
      if (lx === 0 || ly === 0) return fog;
      if (ly === 1 || lx === 1) return L[i];
      if (ly === fh - 1) return SK[i];
      if (hash(tx, ty, 712) > 0.45) {
        const a = 4 + hash(tx, ty, 713) * (fh - 8), b = 4 + hash(tx, ty, 714) * (fh - 8);
        if (ly === Math.round(a + (b - a) * lx / fw + Math.sin(lx * 0.22 + ty) * 1.4)) return V[i];
      }
      return T[i];
    };
  }
  // platta, skiffer och slitet: plattor i närliggande toner (skiffern i förband), ljus kant och skuggad nederkant
  const ox = S.fox || 0, n3 = S.golv === 'platta' ? 2 : 3;
  const T = n3 === 2 ? [A, mix(A, B, 0.6)] : [A, mix(A, B, 0.5), B];
  const L = T.map((c) => mix(c, S.golv === 'skiffer' ? 0x7a7e86 : GRADDE, S.golv === 'skiffer' ? 0.35 : 0.3));
  const SK = T.map((c) => mul(c, 0.88)), fog = S.golv === 'skiffer' ? mul(B, 0.66) : mul(B, 0.76);
  const flack = 0x6a6048;
  return (x, yy) => {
    const ty = Math.floor(yy / fh), o = ty & 1 ? ox : 0, tx = Math.floor((x + o) / fw), lx = x + o - tx * fw, ly = yy - ty * fh;
    if (lx === 0 || ly === 0) return S.sliten && hash(tx, ty, 715) > 0.7 ? mix(fog, 0x3a3226, 0.4) : fog;
    const i = (hash(tx, ty, 716) * n3) | 0;
    let c = T[i];
    if (ly === 1 || lx === 1) c = L[i];
    else if (ly === fh - 1) c = SK[i];
    if (S.sliten) {
      const h = hash(tx, ty, 717);
      if (h > 0.86) c = mix(c, flack, 0.2);                                       // gamla fläckar (en hel platta)
      if (h < 0.025 && lx - ly === 1) c = mul(fog, 0.9);                           // en spricka
    }
    return c;
  };
}
// golvbrunnen: ett kromgaller med slitsar och en mörk ring runt
function golvbrunn(P, cx, cy, n) {
  const w = 12, h = 8, x0 = cx - (w >> 1), y0 = cy - (h >> 1);
  P.darken(x0 - 1, y0 - 1, w + 2, h + 2, 0.86);
  P.rect(x0, y0, w, h, n(KROM[1])); P.hl(x0, y0, w, n(KROM[3])); P.vl(x0, y0, h, n(KROM[2])); P.hl(x0, y0 + h - 1, w, n(KROM[0])); P.vl(x0 + w - 1, y0, h, n(KROM[0]));
  for (let y = y0 + 2; y < y0 + h - 1; y += 2) P.hl(x0 + 2, y, w - 4, n(0x3a3e46));
}

// ---------- hela bakgrunden ----------
// def = rummets utseende (dockskap.js rumDef med kakelstilen), bas = buildBg(...) för samma rum (utsikten när den inte
// är frostat glas). Ger (night) => canvas, cachad per dag/kväll/natt.
export function dockBadBg(def, bas) {
  const S = STIL[def.tiles] || STIL.bla;
  const frost = (def.view || 'frost') === 'frost';
  const [wy0, wy1] = def.winY || WIN_Y;
  const golvF = golvMaler(S, def.floorA, def.floorB);
  const wins = def.windows || [];
  // vad som hänger var: lampan där taket är fritt, handdukstorken längst till höger, rocken till vänster och hyllan
  // mellan dem – bara där inget fönster eller handduksstång är i vägen
  const towels = def.towels || [];
  const fri = (x0, x1) => x0 >= 6 && x1 <= FW - 6 && !wins.some(([a, b]) => ytor(x0, 0, x1, 1, a - 7, 0, b + 7, 1)) && !towels.some((t) => ytor(x0, 0, x1, 1, t - 11, 0, t + 11, 1));
  const lampX = [Math.round(FW * 0.3), Math.round(FW * 0.45), Math.round(FW * 0.2), 40].find((x) => !wins.some(([a, b]) => x + 12 > a - 4 && x - 12 < b + 4)) ?? 40;
  const torkX = [FW - 40, FW - 70, 200].find((x) => fri(x - 2, x + 18));
  const rockX = [30, 44].find((x) => fri(x - 5, x + 22));
  const hyllaX = [64, 70, 90].find((x) => fri(x, x + 34) && (rockX == null || x > rockX + 26));
  const cache = {};
  return (night) => {
    const key = night === 'dark' ? 'o' : night ? 'n' : 'd';
    if (cache[key]) return cache[key];
    const lit = !!night && night !== 'dark';
    const n = (c) => (night ? mul(c, 0.8) : c);
    const P = new Pix(FW, FH);
    // golvet (inte ramen runt bilden)
    for (let y = WALL_Y; y < FH - 2; y++) for (let x = 2; x < FW - 2; x++) P.px(x, y, n(golvF(x, y - WALL_Y)));
    [0.7, 0.82, 0.92].forEach((f, j) => P.darken(2, WALL_Y + j, FW - 4, 1, f));
    golvbrunn(P, 172, WALL_Y + 88, n);
    // väggen och fönstren (glaset lämnas genomskinligt när utsikten inte är frostat glas – då syns buildBg)
    vaggen(P, S, def, n);
    for (const [wx0, wx1] of wins) P.erase(wx0, wy0, wx1 - wx0, wy1 - wy0);
    fonstren(P, S, def, n, !!night, frost);
    // solfläckarna under fönstren på dagen
    if (!night) for (const [wx0, wx1] of wins) {
      const h = Math.round((wy1 - wy0) * 0.75), my = WALL_Y + 3 + (h >> 1), mx = (wx0 + wx1) >> 1;
      for (let y = WALL_Y + 3; y < WALL_Y + 3 + h; y++) {
        const s = Math.round((y - WALL_Y) * 0.5);
        if (y === my) continue;
        for (let x = wx0 + s; x < wx1 + s; x++) if (x !== mx + s) P.px(x, y, 0xfff6dc, 0.1);
      }
    }
    ventil(P, def.wallDk, n);
    for (const tx of towels) handdukar(P, tx, S, n);
    if (torkX != null) handdukstork(P, torkX, S, n, def.wallDk);
    if (rockX != null && S.rock) morgonrock(P, rockX, S.rock, n);
    if (hyllaX != null) glashylla(P, hyllaX, 58, n);
    if (S.sliten) slitet(P, def, n);
    taklampa(P, lampX, lit, n);
    const c = document.createElement('canvas');
    c.width = FW; c.height = FH;
    const ctx = c.getContext('2d');
    ctx.drawImage(bas(night), 0, 0); ctx.drawImage(P.flush(), 0, 0);
    cache[key] = c;
    return c;
  };
}

// Bitarna används också av hemmens badrum (js/scenes/hem-bad.js), så att de ser ut som dockskåpets.
export { STIL as BAD_STIL, ramp4, vaggen, fonstren, handdukar, handdukstork, glashylla, morgonrock, taklampa, ventil, slitet, golvMaler, golvbrunn };
