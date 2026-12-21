// Downtown: FINANSTORGETS stenläggning (omritad 2026-12-21, Carl: «gör om allting så det blir fint»).
// Förr: samma ljusa platta om och om igen med granitbrus. Nu ett ritat torg i platta toner (ramper om 5):
//   · fält av ljusa granithällar 16 × 8 i halvförband (två sorters sten, ljus överkant, mörk underkant),
//     med en ram av kvadratiska hällar 8 × 8 innanför varje fält,
//   · ett rutnät av band i mörk smågatsten (4 × 4) som delar torget i rum, kantsten runt om,
//   · axeln i polerad svart diabas med mässingslist, tvärbandet i rödgranit genom fontänerna och tjuren,
//   · kompassrosen kring tjuren och stenringarna under fontänerna med ljus sida uppe till vänster,
//   · brunnslock i rutnätets korsningar, dagvattenrännor vid kanten och skuggor under planteringslådorna.
// pen = { put, get, shade, grate, manhole } målar i ground.js buffert (världskoordinater).
import { hash, bayer } from '../core/floor-pix.js';

const LJ = [0x9e978a, 0xb8b1a3, 0xcbc4b6, 0xd9d3c6, 0xe9e4d9];    // ljus granit
const LJ2 = [0x948b7c, 0xaea594, 0xc1b8a6, 0xcfc7b5, 0xe0d9c8];   // varmare granit
const MG = [0x55524c, 0x6e6a63, 0x88847c, 0xa29e95, 0xbdb9b0];    // mörkgrå granit (smågatsten, kantsten)
const DIA = [0x222428, 0x30333a, 0x40434a, 0x575b64, 0x8c929c];   // polerad diabas
const RG = [0x6e4436, 0x8c5a48, 0xa8705a, 0xbf8670, 0xd8a48c];    // rödgranit
const LJG = [0x958f86, 0xaea89e, 0xc2bdb3, 0xd2cdc4, 0xe2ded6];   // gråare granit
const FOG = 0xa29c90;
const mod = (a, n) => ((a % n) + n) % n;

export function paintTorg(pen, L, planters = []) {
  const { put, shade } = pen;
  const [x0, y0, x1, y1] = L.plaza, ax = L.axis, ST = L.statue, FO = L.fountains || [];
  const cyB = ST ? ST.y : (y0 + y1) >> 1;
  const GX = [ax - 224, ax - 112, ax + 112, ax + 224].filter((x) => x > x0 + 20 && x < x1 - 20);   // rutnätets lodräta band (6 px)
  const GY = [340, 440].filter((y) => y > y0 + 10 && y < y1 - 14);                                  // och vågräta
  const E = 6;                                                                                      // kantstenens bredd
  const inGX = (x) => GX.some((g) => x >= g - 3 && x < g + 3), inGY = (y) => GY.some((g) => y >= g - 3 && y < g + 3);
  const distBand = (x, y) => {   // avstånd till närmaste band/kant (för hällramen)
    let d = Math.min(x - (x0 + E), x1 - E - 1 - x, y1 - E - 1 - y, y - y0 + 2);
    for (const g of GX) d = Math.min(d, Math.abs(x + 0.5 - g) - 3);
    for (const g of GY) d = Math.min(d, Math.abs(y + 0.5 - g) - 3);
    if (Math.abs(x + 0.5 - ax) < 7) d = -1;
    if (Math.abs(y + 0.5 - cyB) < 5) d = Math.min(d, Math.abs(y + 0.5 - cyB) - 5);
    return d;
  };
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const edgeW = x < x0 + E, edgeE = x >= x1 - E, edgeS = y >= y1 - E;
    const axisB = Math.abs(x + 0.5 - ax) < 7, cross = Math.abs(y + 0.5 - cyB) < 5;
    let c;
    if (edgeW || edgeE || edgeS) {
      // kantsten: långa block (20) med ljus överkant, solbelyst framsida och skuggad fot
      const u = edgeS ? x - x0 : y - y0, lu = mod(u, 20), lv = edgeS ? y - (y1 - E) : edgeW ? x - x0 : x - (x1 - E);
      const blk = Math.floor(u / 20) + (edgeS ? 0 : 50);
      if (lu === 19) c = MG[0];
      else if (edgeS) c = lv === 0 ? MG[4] : lv === 1 ? MG[3] : lv === E - 1 ? MG[1] : (hash(blk, 1, 1511) > 0.5 ? MG[2] : MG[3]);
      else c = lv === 0 ? MG[4] : lv === E - 1 ? MG[1] : lu === 0 ? MG[4] : (hash(blk, 1, 1511) > 0.5 ? MG[2] : MG[3]);
    } else if (axisB) {
      // axeln: polerad diabas i hällar om 12 med en inlagd mässingslist i mitten
      const ly = mod(y - y0, 12), lx = Math.round(Math.abs(x + 0.5 - ax)), slab = Math.floor((y - y0) / 12);
      if (lx === 0) c = ly === 0 ? 0xf2d488 : ly === 11 ? 0x8a6a30 : 0xd0a850;
      else if (ly === 11 || lx === 6) c = DIA[0];
      else {
        const t = hash(slab, x > ax ? 1 : 0, 1508) > 0.5 ? 1 : 0;
        c = ly === 0 ? DIA[3] : ly === 10 ? DIA[1] : DIA[1 + t];
        if (ly > 1 && ly < 9 && ((x - ly * 2 + 400) % 23) === 0) c = DIA[3];                   // spegling (diagonal strimma)
        if (hash(x, y, 1509) > 0.994) c = DIA[4];
      }
    } else if (cross) {
      // tvärbandet: långa hällar i rödgranit (20 × 10)
      const u = x - x0, lu = mod(u, 20), lv = Math.floor(y + 0.5 - (cyB - 5)), blk = Math.floor(u / 20);
      if (lu === 19 || lv === 9) c = RG[0];
      else { const t = hash(blk, 2, 1510) > 0.55 ? 1 : 0; c = lv === 0 || lu === 0 ? RG[3] : lv === 8 || lu === 18 ? RG[1] : RG[2 - t]; }
    } else if (inGX(x) || inGY(y)) {
      // rutnätets band: långa hällar (16) i mörkgrå granit, ljus kant uppe/vänster och mörk kant nere/höger
      const gx = GX.find((g) => x >= g - 3 && x < g + 3), gy = GY.find((g) => y >= g - 3 && y < g + 3);
      if (gx !== undefined && gy !== undefined) {
        const lx = x - (gx - 3), ly = y - (gy - 3);
        c = lx === 0 || ly === 0 ? MG[4] : lx === 5 || ly === 5 ? MG[1] : MG[3];
      } else {
        const vert = gx !== undefined, u = vert ? y - y0 : x - x0, lu = mod(u, 16), lv = vert ? x - (gx - 3) : y - (gy - 3);
        const t = hash(Math.floor(u / 16), vert ? gx : gy, 1512) > 0.5 ? 1 : 0;
        c = lu === 15 ? MG[0] : lv === 0 ? MG[4] : lv === 5 ? MG[1] : lu === 0 ? MG[3] : MG[2 + t];
      }
    } else if (distBand(x, y) < 8) {
      // hällramen: kvadratiska hällar 8 × 8 i schack (varm och grå granit) längs banden och kanterna
      const lx = mod(x - x0, 8), ly = mod(y - y0, 8), P = ((Math.floor((x - x0) / 8) + Math.floor((y - y0) / 8)) & 1) ? LJ2 : LJG;
      c = lx === 7 || ly === 7 ? FOG : ly === 0 || lx === 0 ? P[4] : ly === 6 || lx === 6 ? P[2] : P[3];
    } else {
      // fältet: stora hällar 24 × 12 i halvförband, tre sorters sten, ljus överkant och vänsterkant, mörk underkant
      const row = Math.floor((y - y0) / 12), u = x - x0 + (row & 1) * 12, lx = mod(u, 24), ly = mod(y - y0, 12), k = Math.floor(u / 24);
      if (lx === 23 || ly === 11) c = FOG;
      else {
        const h = hash(k, row, 1503), P = h > 0.82 ? LJ2 : h > 0.68 ? LJG : LJ;
        c = ly === 0 || lx === 0 ? P[4] : ly === 10 || lx === 22 ? P[2] : P[3];
        // ett par korn i varannan häll (inte brus: 2 px på bestämd plats)
        if (h > 0.5 && ly === 3 + ((k + row) % 5) && (lx === 5 + (k % 11) || lx === 6 + (k % 11))) c = P[2];
      }
    }
    put(x, y, c);
  }
  // kompassrosen kring tjuren: ljus skiva, mörk ring med ljus överkant och en åttauddig stjärna i diabas
  if (ST) for (let y = ST.y - 23; y <= ST.y + 23; y++) for (let x = ST.x - 41; x <= ST.x + 41; x++) {
    const dx = (x + 0.5 - ST.x) / 40, dy = (y + 0.5 - ST.y) / 22, t = Math.hypot(dx, dy);
    if (t >= 1) continue;
    const a = Math.atan2(dy, dx), pt = Math.abs(Math.cos(a * 4)) ** 6 * (1 - t) > 0.18 && t > 0.3;
    let c;
    if (t > 0.9) c = dy < -0.2 ? MG[2] : MG[0];
    else if (t > 0.82) c = dy < -0.3 ? MG[4] : MG[3];
    else if (pt) c = Math.sin(a * 4) * (dx < 0 ? 1 : -1) > 0 ? DIA[3] : DIA[1];                // uddarna: ljus fasett mot vänster
    else c = (dx + dy < -0.5) ? LJ[4] : LJ[3];
    put(x, y, c);
  }
  // stenringar under fontänerna (bassängen ritas av rekvisitan): radiella setts, ljusa uppe till vänster
  for (const f of FO) for (let y = f.y - 19; y <= f.y + 19; y++) for (let x = f.x - 35; x <= f.x + 35; x++) {
    const dx = (x + 0.5 - f.x) / 34, dy = (y + 0.5 - f.y) / 18, t = Math.hypot(dx, dy);
    if (t >= 1 || t < 0.72) continue;
    const u = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * 32, k = Math.floor(u), fu = u - k, lit = dx + dy < -0.2;
    let c;
    if (t > 0.93) c = dy < 0 ? MG[2] : MG[0];                                                   // ytterkanten
    else if (fu < 0.09 || Math.abs(t - 0.83) < 0.02) c = MG[0];                                 // fogarna
    else c = lit ? MG[3 + (k & 1)] : MG[2 + (k & 1)];
    put(x, y, c);
  }
  // brunnslock i rutnätets korsningar (inte under rekvisitan) och dagvattenrännor längs södra kanten
  for (const gx of GX) for (const gy of GY) if (Math.abs(gx - ax) > 20) pen.manhole(gx, gy, 4, 2.5, 0.05);
  for (let x = x0 + 40; x < x1 - 30; x += 96) if (Math.abs(x - ax) > 16) pen.grate(x, y1 - E - 4, 10, 3, true, 0.12);
  // skuggor under planteringslådorna (props.js: planterTree, låda 22 × 10) – åt höger och ner, rutad kant
  for (const [px, py] of planters) {
    for (let y = py - 1; y <= py + 6; y++) for (let x = px - 12; x <= px + 22; x++) {   // trädkronans skugga på stenen
      const t = Math.hypot((x + 0.5 - px - 5) / 17, (y + 0.5 - py - 2) / 4.5);
      if (t < 1 && (t < 0.7 || bayer(x, y) < 0.5)) shade(x, y, 0.86);
    }
    for (let y = py - 9; y <= py + 3; y++) for (let x = px - 9; x <= px + 16; x++) {
      const inBox = x >= px - 11 && x <= px + 11 && y >= py - 10 && y <= py;
      if (inBox) continue;
      const q = (x > px + 11 ? 1 : 0) + (y > py ? 1 : 0);
      if (!q) continue;
      const far = x >= px + 15 || y >= py + 3;
      if (!far || bayer(x, y) < 0.5) shade(x, y, 0.8);
    }
  }
  // lite liv: tuggummi och en och annan fläck – finanskvarteret sopas varje morgon
  for (let i = 0; i < 40; i++) { const x = x0 + 10 + Math.floor(hash(i, 1, 1506) * (x1 - x0 - 20)), y = y0 + 6 + Math.floor(hash(i, 2, 1506) * (y1 - y0 - 16)); put(x, y, 0x77726a); if (hash(i, 3, 1506) > 0.6) put(x + 1, y, 0x8a857c); }
}
