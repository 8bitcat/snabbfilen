// 🚗 SPELARENS BILAR i samma stil som trafikens bilar (js/city/traffic.js paintVehicle/paintEnd): Carl 2026-12-19
// «gör bilarna snyggare som våra vanliga bilar … det är lite för lite detaljer … bygg en cabriolet, den röda …
// bygg en sliten kombi». Samma teknik som trafiken: en mask med regioner (kaross, rutor, ram, stötfångare,
// hjulhus, tak/huv/rutor snett uppifrån), lackramp med karaktärslinje där himlen speglas upptill och gatan
// nertill, 1 px kontur i en mörkare ton, dörrfogar, handtag, speglar, lyktor, tanklock och roterande fälgar.
// Skillnaden mot trafiken: figuren i bilen är spelarens egen (people.js), så bilen målas i två lager –
// B (insidan bakom figuren: klädsel, stolar, nackstöd) och F (karossen och rutorna, halvgenomskinliga så
// att figuren syns) – och figuren klipps till kupén. Bilarna är något större än trafikens, eftersom figuren
// är i personskala. Inga riktiga märken eller loggor – modellerna är påhittade (game.js FORDON).
//
//   drawCar(ctx, id, X, Y, dir, { ph, look, color, t, moving }) – (X, Y) = mitten/marken som drawPerson
//   carLift(id) – hur högt figuren sitter (som RIDE_ART.lift)
import { Pix, mix, mul, hash, bayer, hex } from './floor-pix.js';
import { personSprite } from './people.js';

const BODY = 1, GLASS = 2, FRAME = 3, BUMP = 4, ARCH = 5, TOPB = 6, TOPR = 7, TOPG = 8, TRIM = 9, CABIN = 10;
const OX = 3, D = 3;
const SEAT = { hi: 0x5a4e46, c: 0x3a322c, lo: 0x2a2420 };            // mörk tygklädsel
const LEATHER = { hi: 0xf2e4c4, c: 0xe2cca0, lo: 0xc4a878, dk: 0x8e7650 };   // cabbens ljusa läder

// ---------------------------------------------------------------- från sidan (åt höger, x från bakänden)
// top/bot = karossens över-/underkontur [x, h]; cab = kupén, belt = fönsterlinjen; roof/ws/rw = tak,
// vindruta och bakruta sedda snett uppifrån; driver = förarens huvudmitt; lift = figurens höjd (se carLift)
export const SIDE = {
  mopedbil: {
    L: 46, r: 5, wheels: [9, 37], rim: 'white',
    top: [[0, 9], [1, 13], [2, 15], [3, 16], [4, 28], [5, 30], [7, 31], [27, 31], [29, 30], [35, 19], [37, 18], [43, 16], [45, 12]],
    bot: [[0, 5], [2, 4], [43, 4], [45, 6]],
    cab: [3, 36], belt: 17, roof: [6, 28], ws: [29, 36], rw: [3, 5], pillars: [[19, 21]],
    bump: { h0: 4, h1: 8, rear: 2, front: 2, dark: true },
    head: { x: 43, h0: 13, h1: 15 }, tail: { w: 2, h0: 11, h1: 15 },
    seams: [21, 36], handles: [[24, 15]], mirror: { x: 34, h: 19 }, crease: 11, plastic: 7, stripe: 12,
    driver: 26,
  },
  sportbil: {
    L: 66, r: 6, wheels: [13, 53], rim: 'alloy',
    top: [[0, 10], [1, 13], [2, 14], [15, 15], [21, 22], [25, 25], [37, 25], [41, 22], [48, 16], [60, 13], [64, 11], [65, 8]],
    bot: [[0, 5], [2, 3], [63, 3], [65, 5]],
    cab: [16, 47], belt: 15, roof: [22, 38], ws: [39, 47], rw: [16, 21], pillars: [[24, 25]],
    bump: { h0: 3, h1: 6, rear: 2, front: 2 },
    head: { x: 62, h0: 10, h1: 11 }, tail: { w: 2, h0: 10, h1: 12 },
    seams: [27, 47], handles: [[35, 13]], mirror: { x: 45, h: 16 }, crease: 9,
    spoiler: { x0: 1, x1: 10, h: 19 }, stripes: true, charge: { x: 7, h: 12 }, skirt: true,
    driver: 33,
  },
  cabbe: {
    L: 68, r: 6, wheels: [13, 55], rim: 'alloy',
    top: [[0, 11], [1, 14], [2, 15], [23, 16], [46, 15], [62, 12], [66, 10], [67, 8]],
    bot: [[0, 5], [2, 3], [65, 3], [67, 5]],
    open: true, cab: [24, 44], belt: 16, ws: [42, 47], wsTop: 22,
    bump: { h0: 3, h1: 6, rear: 2, front: 2 },
    head: { x: 65, h0: 6, h1: 7 }, tail: { w: 2, h0: 10, h1: 13 },
    seams: [25, 44], handles: [[39, 13]], mirror: { x: 44, h: 17 }, crease: 10,
    popup: [54, 61], tonneau: [14, 23], skirt: true, molding: true, lip: [1, 7],
    driver: 33,
  },
  kombi: {
    L: 70, r: 6, wheels: [14, 55], rim: 'rust',
    top: [[0, 9], [1, 29], [2, 31], [44, 31], [46, 30], [52, 19], [54, 18], [66, 17], [68, 15], [69, 11]],
    bot: [[0, 5], [2, 3], [67, 3], [69, 5]],
    cab: [1, 52], belt: 17, roof: [2, 45], ws: [46, 52], rw: [0, 1], pillars: [[1, 3], [16, 18], [32, 33]],
    bump: { h0: 3, h1: 7, rear: 2, front: 3, chrome: true },
    head: { x: 66, h0: 12, h1: 14 }, tail: { w: 3, h0: 10, h1: 20 },
    seams: [18, 33, 52], handles: [[20, 15], [35, 15]], mirror: { x: 49, h: 19 }, crease: 12,
    fuel: { x: 8, h: 14 }, rails: true, antenna: 6, rust: true, primer: [33, 52], dent: [58, 10], tape: true, flaps: true,
    driver: 40,
  },
};
// framifrån/bakifrån: w = bredd, roofH = takets höjd, hood = huv/baklucka som syns uppifrån, taper = hur mycket
// smalare kupén är per sida
export const ENDV = {
  mopedbil: { w: 28, roofH: 31, belt: 17, hood: 2, roof: 3, taper: 2, mirror: 18, glassTop: 30, plastic: 7 },
  sportbil: { w: 34, roofH: 25, belt: 15, hood: 3, roof: 3, taper: 5, mirror: 16, glassTop: 24, stripes: true, spoiler: 19 },
  cabbe: { w: 34, roofH: 19, belt: 13, hood: 2, roof: 0, taper: 3, mirror: 14, glassTop: 19, open: true, popup: true },
  kombi: { w: 32, roofH: 31, belt: 17, hood: 3, roof: 3, taper: 2, mirror: 19, glassTop: 30, rails: true, rust: true },
};
// figurens höjd: med tak = huvudet precis under taket (sittande huvudtopp = rad 7 i figuren, ritas py − 39);
// cabben = axlarna vid fönsterlinjen
export function carLift(id) {
  const s = SIDE[id];
  if (!s) return 0;
  if (s.open) return s.belt - 18;
  return glassTopOf(s) - 32;
}
function glassTopOf(s) { let m = 0; for (let x = s.cab[0]; x <= s.cab[1]; x++) m = Math.max(m, Math.round(interp(s.top, x)) - 1); return m; }

function interp(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    if (x <= x1) { const [x0, y0] = pts[i - 1]; return x1 === x0 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  }
  return pts[pts.length - 1][1];
}
const ramp = (c, rust) => ({ hi: mix(c, 0xffffff, rust ? 0.35 : 0.55), lt: mix(c, 0xffffff, 0.24), c, md: mul(c, 0.84), dk: mul(c, 0.66), dd: mul(c, 0.5) });
const glassCol = (t, n) => mix(0x9cc0d8, 0x2c3a4e, t * 0.85 + n * 0.2);

function paintSide(id, color) {
  const s = SIDE[id], L = s.L, rust = !!s.rust;
  const ht = [], hb = [];
  for (let x = 0; x < L; x++) { ht.push(Math.round(interp(s.top, x))); hb.push(Math.round(interp(s.bot, x))); }
  const maxH = Math.max(...ht, s.wsTop || 0, s.spoiler?.h || 0, (s.driver ? s.belt + 12 : 0)) + D + 3;
  const W = L + 2 * OX, PADB = 3, H = maxH + 1 + PADB, gy = maxH;
  const M = new Uint8Array(W * H);
  const ok = (x, h) => x >= -OX && x < L + OX && h <= gy && h >= -PADB;
  const get = (x, h) => (ok(x, h) ? M[(gy - h) * W + x + OX] : 0);
  const set = (x, h, v) => { if (ok(x, h)) M[(gy - h) * W + x + OX] = v; };
  const within = (r, x) => !!r && x >= r[0] && x <= r[1];
  const inCab = (x) => within(s.cab, x);
  const pillar = (x) => (s.pillars || []).some((p) => within(p, x));
  const bump = s.bump;
  // 1) siluetten
  for (let x = 0; x < L; x++) for (let h = hb[x]; h <= ht[x]; h++) {
    let r = !s.open && inCab(x) && h > s.belt ? FRAME : BODY;
    if ((x < bump.rear || x >= L - bump.front) && h >= bump.h0 && h <= bump.h1) r = BUMP;
    set(x, h, r);
  }
  // 2) rutorna
  if (!s.open) {
    const cabAt = (x, h) => x >= 0 && x < L && inCab(x) && h > s.belt && h <= ht[x];
    for (let x = 0; x < L; x++) for (let h = s.belt + 1; h <= ht[x] - 1; h++) {
      if (!cabAt(x, h)) continue;
      if (pillar(x)) set(x, h, TRIM);
      else if (cabAt(x - 1, h) && cabAt(x + 1, h) && cabAt(x, h + 1)) set(x, h, GLASS);
    }
  }
  // 3) snett uppifrån: tak, huv, rutor – och den öppna kupén (cabben)
  for (let x = 0; x < L; x++) {
    const h0 = ht[x];
    if ((x > 0 && ht[x - 1] - h0 > D + 1) || (x < L - 1 && ht[x + 1] - h0 > D + 1)) continue;
    const r = s.open && inCab(x) ? CABIN : within(s.ws, x) || within(s.rw, x) ? (s.open ? TOPB : TOPG) : within(s.roof, x) ? TOPR : TOPB;
    for (let k = 1; k <= D; k++) if (!get(x, h0 + k)) set(x, h0 + k, r);
  }
  // 4) hjulhusen
  const ra = s.r + 1.6;
  for (const wx of s.wheels) for (let x = Math.floor(wx - ra); x <= Math.ceil(wx + ra); x++) for (let h = 0; h <= s.r + ra + 1; h++) {
    const r = get(x, h);
    if ((r === BODY || r === BUMP) && Math.hypot(x - wx, h - s.r) <= ra) set(x, h, ARCH);
  }

  // ---------- målning ----------
  const F = new Pix(W, H), B = new Pix(W, H);
  const put = (x, h, c, a = 1) => F.px(x + OX, gy - h, c, a);
  const bput = (x, h, c, a = 1) => B.px(x + OX, gy - h, c, a);
  const cur = (x, h) => F.get(x + OX, gy - h);
  const nz = (x, h) => bayer(x + OX, gy - h) - 0.5;
  const c = rust ? mix(color, 0x8a8a84, 0.25) : color;
  const R = ramp(c, rust);
  const near = (x) => s.wheels.reduce((a, w) => (Math.abs(w - x) < Math.abs(a - x) ? w : a));
  // markskuggan och mörkret under bilen
  for (let x = -1; x <= L; x++) {
    const e = Math.min(x + 1, L - x);
    put(x, -1, 0x08080e, e < 2 ? 0.18 : 0.38);
    put(x, -2, 0x08080e, e < 4 ? 0.06 : 0.16);
    if (x >= 0 && x < L) for (let h = 0; h < hb[x]; h++) if (!get(x, h)) put(x, h, 0x0e0e12, e < 2 ? 0.4 : 0.8);
  }
  // glasets höjd per kolumn (för toningen)
  const gTop = [];
  for (let x = 0; x < L; x++) { let m = s.belt; for (let h = s.belt + 1; h <= gy; h++) if (get(x, h) === GLASS) m = h; gTop.push(m); }

  for (let x = -OX; x < L + OX; x++) for (let h = -PADB; h <= gy; h++) {
    const r = get(x, h);
    if (!r) continue;
    const n = nz(x, h);
    let col = c;
    if (r === BODY || r === BUMP) {
      const topE = !s.open && inCab(x) ? s.belt : ht[x], bot = hb[x];
      if (!s.open && inCab(x) && h === s.belt) col = 0x26272c;                       // fönsterlisten
      else if (h === topE || (!s.open && inCab(x) && h === s.belt - 1)) col = R.hi;  // skuldran fångar ljuset
      else if (h === topE - 1 && (s.open || !inCab(x))) col = R.lt;
      else if (h === s.crease) col = mix(R.lt, R.hi, rust ? 0.1 : 0.35);              // karaktärslinjen
      else if (h === s.crease - 1) col = R.dk;
      else if (h > s.crease) {
        const t = (h - s.crease) / Math.max(1, topE - s.crease);
        col = mix(mix(R.c, R.lt, t * 0.7 + n * 0.35), 0xdfeaff, rust ? 0.02 : 0.05 + t * 0.06);   // himlen speglas uppe
      } else {
        const t = (s.crease - 1 - h) / Math.max(1, s.crease - 1 - bot);
        col = mix(mix(R.md, R.dd, t * 0.85 + n * 0.3), 0x3a3028, t * 0.12);           // gatan speglas nere
      }
      if (h === bot) col = R.dd;
      if (!rust && (x + (h >> 1)) % 41 < 2 && h > s.crease && h < topE - 1) col = mix(col, 0xffffff, 0.16);
      if (hash(x, h, 7) > 0.95) col = mul(col, 1.06);
      if (s.plastic && h <= s.plastic) col = mix(0x2e3036, 0x44464e, (h - bot) / Math.max(1, s.plastic - bot) + n * 0.3);   // mopedbilens plastkjol
      if (s.stripe && h === s.stripe) col = 0xf4f1ea;
      if (s.skirt && h === bot + 1) col = mix(0x1e1f24, R.dd, 0.3);
      if (r === BUMP) {
        if (bump.chrome && !rust) col = h >= bump.h1 - 1 ? 0xf2f4f8 : h > bump.h0 + 1 ? mix(0xc4c8d0, 0x8a8e96, n + 0.5) : 0x5a5e66;
        else if (bump.chrome && rust) col = h >= bump.h1 - 1 ? 0xb8b6b0 : mix(0x8a8680, 0x5a5650, n + 0.5);
        else if (bump.dark) col = h === bump.h1 ? 0x4a4c54 : mix(0x2a2b31, 0x1c1d22, n + 0.5);
        else col = h <= bump.h0 + 1 ? 0x26272c : mul(col, 0.94);
      }
      put(x, h, col);
    } else if (r === FRAME) {
      put(x, h, h === ht[x] ? mix(c, 0xffffff, 0.5) : mix(c, mix(c, 0xffffff, 0.25), 0.45 + n * 0.3));
    } else if (r === GLASS) {
      const gb = s.belt + 1, gt = gTop[x], t = (h - gb) / Math.max(1, gt - gb);
      // insidan bakom (mörk kupé) – figuren ritas mellan lagren
      bput(x, h, mix(0x2a2f3e, 0x3c4354, t * 0.8 + n * 0.2));
      let k = glassCol(t, n), a = 0.24 + t * 0.26;
      const st = (((x - h) % 23) + 23) % 23;
      if (st < 2) { k = mix(k, 0xe6f2ff, 0.7); a = 0.55; } else if (st === 2 || st === 5) { k = mix(k, 0xe6f2ff, 0.4); a += 0.12; }
      if (h === gt) { k = 0x1c2633; a = 0.8; }                                          // solskyddsranden upptill
      put(x, h, k, a);
    } else if (r === TRIM) {
      put(x, h, mix(0x18191e, 0x2a2b31, n + 0.5));
    } else if (r === TOPR) {
      const k = h - ht[x];
      put(x, h, mix(c, 0xffffff, k === 1 ? 0.46 : 0.3 - 0.05 * k + n * 0.1));
    } else if (r === TOPB) {
      const k = h - ht[x];
      put(x, h, mix(c, 0xffffff, k === 1 ? 0.42 : 0.27 - 0.05 * k + n * 0.1));
    } else if (r === TOPG) {
      const k = h - ht[x];
      let q = mix(0x6f93b6, 0xdcecff, ((k - 1) / D) * 0.8 + n * 0.25);
      if ((x * 2 + k) % 11 < 2) q = mix(q, 0xffffff, 0.35);
      put(x, h, q);
    } else if (r === CABIN) {
      // den öppna kupén snett uppifrån (bakom figuren): bortre dörrens överkant, ljus läderklädsel, mörk mattan
      const k = h - ht[x];
      bput(x, h, k === D ? R.md : k === D - 1 ? R.dd : (x >= s.driver - 11 && x <= s.driver - 4) || x < s.cab[0] + 3 ? (hash(x, h, 5) > 0.85 ? LEATHER.lo : LEATHER.c) : mix(0x3a3436, 0x2a2628, n + 0.5));
    } else if (r === ARCH) {
      put(x, h, Math.hypot(x - near(x), h - s.r) > s.r + 0.7 ? 0x202027 : 0x111115);
    }
  }
  // ---------- rost: fläckar, smuts, en omlackad dörr, buckla, sprucken ruta ----------
  if (rust) {
    for (let x = 0; x < L; x++) for (let h = 0; h <= gy; h++) {
      const r = get(x, h);
      if (r !== BODY && r !== BUMP) continue;
      const low = h < s.crease ? 1 : 0.35;
      const nn = hash(x >> 1, h >> 1, 71) * 0.7 + hash(x, h, 72) * 0.3;
      const nearArch = Math.hypot(x - near(x), h - s.r) < s.r + 4 ? 0.14 : 0;
      if (nn > 1 - 0.14 * low - nearArch - (h <= 4 ? 0.2 : 0)) put(x, h, mix(0x6e3414, 0xa8582a, hash(x, h, 73)), 0.88);
      else if (h <= 5 && hash(x, h, 74) > 0.5) put(x, h, mix(cur(x, h), 0x5a4a34, 0.5));
    }
    if (s.primer) {   // framdörren är bytt på skroten: annan färg (grå grundfärg)
      const prim = mix(color, 0x8b8f8a, 0.85);
      for (let x = s.primer[0] + 1; x < s.primer[1]; x++) for (let h = hb[x] + 1; h < s.belt; h++) if (get(x, h) === BODY) put(x, h, mix(prim, h > s.crease ? 0xb8bcb6 : 0x6a6e6a, h > s.crease ? 0.25 : 0.2 + nz(x, h) * 0.2));
    }
    if (s.dent) {     // bucklan i framskärmen: en mörk båge och ljus kant
      const [dx, dh] = s.dent;
      for (let a = 0; a < 7; a++) { const t = a / 6 * Math.PI; const x = Math.round(dx + Math.cos(t) * 3), h = Math.round(dh + Math.sin(t) * 2); if (get(x, h) === BODY) put(x, h, mul(cur(x, h), 0.62)); if (get(x, h + 1) === BODY) put(x, h + 1, mix(cur(x, h + 1), 0xffffff, 0.25)); }
    }
    if (s.ws) for (let x = s.ws[0]; x <= s.ws[1]; x++) {   // sprickan i vindrutan
      const h = s.belt + 3 + ((x * 5) % 3);
      if (get(x, h) === GLASS) put(x, h, 0xe8f2fa, 0.75);
    }
  }
  // ---------- konturen (mörkare ton av grannen, aldrig svart) ----------
  const solid = (x, h) => { const r = get(x, h); return r !== 0 && r !== CABIN; };
  for (let x = -OX; x < L + OX; x++) for (let h = 0; h <= gy; h++) {
    const r = get(x, h);
    if (!r || r === CABIN) continue;
    const u = !solid(x, h + 1), dn = !solid(x, h - 1), l = !solid(x - 1, h), rt = !solid(x + 1, h);
    if (u || dn || l || rt) {
      const k = cur(x, h);
      if (r === GLASS) continue;
      put(x, h, u && !dn ? mix(mul(k, 0.5), 0x161620, 0.4) : mix(mul(k, 0.38), 0x0a0a10, 0.5));
    } else if (r !== ARCH && r !== GLASS && (get(x, h - 1) === ARCH || get(x - 1, h) === ARCH || get(x + 1, h) === ARCH)) {
      put(x, h, mul(cur(x, h), 0.5));                                   // skuggkant mot hjulhuset
    } else if (r === BODY && get(x, h - 2) === ARCH) {
      put(x, h, mix(cur(x, h), 0xffffff, 0.22));                        // skärmkantens glans
    }
  }
  // ---------- stolarna bakom figuren ----------
  const seatBack = (x0, pal, hiH) => {
    for (let x = x0; x <= x0 + 3; x++) for (let h = s.belt + 1; h <= s.belt + 7; h++) if (s.open || get(x, h) === GLASS) bput(x, h, x === x0 ? pal.lo : x === x0 + 3 ? pal.hi : pal.c);
    for (let x = x0 + 1; x <= x0 + 3; x++) for (let h = s.belt + 8; h <= s.belt + hiH; h++) if (s.open || get(x, h) === GLASS) bput(x, h, h === s.belt + hiH ? pal.hi : pal.c);
  };
  if (s.driver) {
    if (s.open) {
      const x0 = s.driver - 10;   // stolsrygg + rundat nackstöd i ljust läder
      for (let x = x0; x <= x0 + 3; x++) for (let h = s.belt + 1; h <= s.belt + 6; h++) bput(x, h, x === x0 ? LEATHER.lo : x === x0 + 3 ? LEATHER.hi : LEATHER.c);
      for (let x = x0; x <= x0 + 3; x++) for (let h = s.belt + 7; h <= s.belt + 10; h++) { if ((x === x0 || x === x0 + 3) && h === s.belt + 10) continue; bput(x, h, h === s.belt + 10 || (x === x0 + 1 && h > s.belt + 7) ? LEATHER.hi : LEATHER.c); }
      // konturen runt läderstolen (sel-out mot den mörka kupén)
      for (let x = s.driver - 12; x <= s.driver - 7; x++) for (let h = s.belt + 1; h <= s.belt + 11; h++) {
        if (B.get(x + OX, gy - h) || !(B.get(x + 1 + OX, gy - h) || B.get(x - 1 + OX, gy - h) || B.get(x + OX, gy - h + 1))) continue;
        if (h > ht[Math.max(0, Math.min(L - 1, x))]) bput(x, h, LEATHER.dk);
      }
    } else seatBack(s.driver - 11, SEAT, 11);
  }
  if (id === 'kombi') {   // baksätets nackstöd och en kartong i bagageutrymmet
    seatBack(24, SEAT, 10);
    for (let x = 5; x <= 12; x++) for (let h = s.belt + 1; h <= s.belt + 5; h++) if (get(x, h) === GLASS) bput(x, h, h === s.belt + 5 ? 0xd8aa70 : x === 5 || x === 12 ? 0x6a4424 : 0xb58450);
  }
  // ---------- detaljer ----------
  for (const sx of s.seams || []) {             // dörrfogar
    const top = !s.open && inCab(sx) ? s.belt - 1 : ht[sx] - 2;
    for (let h = hb[sx] + 1; h <= top; h++) {
      if (get(sx, h) !== BODY) continue;
      put(sx, h, mul(cur(sx, h), 0.6));
      if (get(sx + 1, h) === BODY) put(sx + 1, h, mix(cur(sx + 1, h), 0xffffff, 0.12));
    }
  }
  for (const [hx, hh] of s.handles || []) {     // handtag
    for (let i = 0; i < 3; i++) { put(hx + i, hh, rust ? 0x9a9ea6 : 0xe6e9ee); put(hx + i, hh - 1, 0x2e3036); }
    put(hx + 3, hh, mul(c, 0.55));
  }
  if (s.mirror) {                               // backspegeln
    const { x: mx, h: mh } = s.mirror;
    for (let j = 0; j <= 2; j++) for (let i = 0; i < 3; i++) put(mx + i, mh + j, j === 2 ? R.hi : i === 2 || j === 0 ? R.dd : j === 1 ? R.lt : R.c);
    put(mx + 1, mh - 1, 0x1c1d22);
  }
  const hd = s.head;                            // strålkastare och blinkers
  for (let x = hd.x; x < L; x++) for (let h = hd.h0; h <= hd.h1; h++) {
    if (!get(x, h)) continue;
    put(x, h, h === hd.h1 ? 0xffffff : x === L - 1 ? 0xd8dde6 : 0xfff3c8);
  }
  for (let h = hd.h0; h <= hd.h1; h++) if (get(hd.x - 1, h)) put(hd.x - 1, h, 0x3a3c44);
  for (let x = hd.x; x < L; x++) if (get(x, hd.h0 - 1)) put(x, hd.h0 - 1, 0xf0a030);
  const fm = s.wheels[1] + s.r + 3;             // sidomarkering fram
  if (get(fm, s.crease + 1) === BODY) { put(fm, s.crease + 1, 0xf0a030); put(fm + 1, s.crease + 1, 0xc07818); }
  const tl = s.tail;                            // baklyktor (med backljus)
  for (let x = 0; x < tl.w; x++) for (let h = tl.h0; h <= tl.h1; h++) {
    if (!get(x, h)) continue;
    put(x, h, h === tl.h1 ? 0xff7766 : h === tl.h0 ? 0x8a1a1a : 0xd42a2a);
  }
  if (get(1, tl.h0 + 1)) put(1, tl.h0 + 1, 0xeeeef2);
  if (s.tape) for (let h = tl.h0 + 2; h <= tl.h1 - 2; h++) { put(h % 3 === 0 ? 0 : 1, h, 0xc8c4b8); if (h % 4 === 1) put(2, h, 0xa8a498); }   // silvertejp över den spruckna lyktan
  if (!s.charge) { const eh = hb[3] - 1; put(1, eh, rust ? 0x6a5a4a : 0x9a9ea6); put(2, eh, 0x4a4c54); put(3, eh, 0x2a2b30); }   // avgasröret (elbilen har inget)
  if (rust) { put(-1, 5, 0x3a3a40); put(-2, 5, 0x5a5a62); put(-2, 4, 0x2a2a30); }                                              // dragkroken
  if (s.fuel || s.charge) {                     // tanklocket / laddluckan
    const { x: fx, h: fh } = s.fuel || s.charge;
    for (let i = 0; i < 3; i++) { put(fx + i, fh, mul(cur(fx + i, fh), 0.7)); put(fx + i, fh - 2, mul(cur(fx + i, fh - 2), 0.7)); }
    put(fx, fh - 1, mul(cur(fx, fh - 1), 0.7)); put(fx + 2, fh - 1, mul(cur(fx + 2, fh - 1), 0.7));
    if (s.charge) put(fx + 1, fh - 1, 0x4ad0e0);
  }
  if (s.antenna !== undefined) {                // antennen: en böjd galge på rostbilen
    const ax = s.antenna, a0 = ht[ax] + D;
    put(ax, a0 + 1, 0x1c1d22); put(ax - 1, a0 + 2, 0x2a2b30); put(ax - 1, a0 + 3, 0x3a3b41);
    if (rust) { put(ax - 2, a0 + 3, 0x8a8e96); put(ax - 3, a0 + 2, 0x8a8e96); put(ax, a0 + 2, 0x8a8e96); }
  }
  if (s.rails) for (let x = s.roof[0] + 2; x <= s.roof[1] - 2; x++) {   // takräcket
    const h = ht[x] + D + 1;
    put(x, h, x % 3 === 0 ? 0x6a6c72 : 0x3a3b41);
    if (x === s.roof[0] + 2 || x === s.roof[1] - 2 || x % 9 === 0) put(x, h - 1, 0x1c1d22);
  }
  if (s.flaps) for (const wx of s.wheels) for (let h = 1; h <= 4; h++) { put(wx - s.r - 2, h, h === 4 ? 0x3a3a40 : 0x1a1a1e); }   // stänklappar
  if (s.stripes) for (let x = 0; x < L; x++) { const r = get(x, ht[x] + 2); if (r === TOPB || r === TOPR) { put(x, ht[x] + 2, 0xf4f1ea); } }   // racingränderna (uppifrån)
  if (s.spoiler) {                              // vingen bak på två ben
    const { x0, x1, h } = s.spoiler;
    for (const px of [x0 + 2, x1 - 2]) for (let k = ht[px] + 1; k < h; k++) { put(px, k, 0x26272c); put(px + 1, k, 0x3a3b41); }
    for (let x = x0; x <= x1; x++) { put(x, h + 1, 0x161620); put(x, h, x === x0 ? R.dd : R.hi); put(x, h - 1, x === x0 ? R.dd : R.dk); put(x, h - 2, mul(R.dd, 0.7)); }
    put(x1 + 1, h, mul(R.dd, 0.7)); put(x1 + 1, h - 1, mul(R.dd, 0.7));
  }
  if (s.tonneau) for (let x = s.tonneau[0]; x <= s.tonneau[1]; x++) {   // det nedfällda taket (svart tyg) bakom stolarna
    const top = ht[x] + 2;
    for (let h = ht[x] + 1; h <= top; h++) put(x, h, h === top ? (x === s.tonneau[0] || x === s.tonneau[1] ? 0x1c1a1e : 0x4a464e) : 0x2a282e);
    put(x, top + 1, 0x16141a, x === s.tonneau[0] || x === s.tonneau[1] ? 0 : 1);
  }
  if (s.popup) {                                // popup-lyktorna, uppfällda ur huven: lackad låda, svart front med lins
    const [p0, p1] = s.popup, b = ht[p1] + 1;
    for (let x = p0; x <= p1; x++) {
      const top = b + 3 + Math.round((x - p0) / (p1 - p0));                      // lutar lite bakåt
      for (let h = ht[x] + 1; h <= top; h++) put(x, h, h === top ? R.hi : x === p0 ? R.dd : h === top - 1 ? R.lt : R.c);
      put(x, top + 1, mix(mul(R.c, 0.38), 0x0a0a10, 0.5));
    }
    for (let h = ht[p0] + 1; h <= b + 3; h++) put(p0 - 1, h, mix(mul(R.c, 0.38), 0x0a0a10, 0.5));
    for (let h = b; h <= b + 4; h++) { put(p1 + 1, h, h === b + 4 ? 0x161620 : 0x2a2b31); put(p1 + 2, h, 0x161620); }
    put(p1 + 1, b + 2, 0xfff3c8); put(p1 + 1, b + 3, 0xffffff); put(p1 + 1, b + 1, 0xd8dde6);
  }
  if (s.molding) for (let x = s.wheels[0] + s.r + 3; x <= s.wheels[1] - s.r - 3; x++) if (get(x, s.crease - 1) === BODY) { put(x, s.crease - 1, 0x1e1f24); put(x, s.crease - 2, 0x2e3036); }   // svart skyddslist
  if (s.lip) for (let x = s.lip[0]; x <= s.lip[1]; x++) { put(x, ht[x] + 1, x === s.lip[1] ? R.dd : R.hi); put(x, ht[x] + 2, 0x161620, x === s.lip[0] ? 1 : 0.9); }   // liten läpp på bakluckan
  // cabben: vindrutan (snett i profil) med ram, och ratten framför föraren
  let wsLine = null;
  if (s.open) {
    wsLine = [];
    const [w0, w1] = s.ws, top = s.wsTop, base = ht[w1];
    for (let h = base + 1; h <= top; h++) {
      const x = Math.round(w1 - (h - base) * (w1 - w0) / (top - base));
      wsLine.push([x, h]);
      put(x, h, h === top ? 0xe4e8ee : 0x26272c); put(x + 1, h, 0x161620);
      put(x - 1, h, glassCol(0.3, 0), 0.4); put(x - 2, h, 0xdcecff, h % 4 === 0 ? 0.5 : 0.18);
    }
    for (let x = w0 - 3; x <= w0; x++) { put(x, top, 0xc4c8d0); put(x, top + 1, 0x161620); }
    const sx = s.driver + 6;
    for (let h = s.belt + 1; h <= s.belt + 5; h++) put(sx, h, h === s.belt + 5 ? 0x4a4652 : 0x1e1c22);
    put(sx - 1, s.belt + 5, 0x2a282e); put(sx + 1, s.belt + 3, 0x2a282e);
  }
  // klippytan för figuren: kupén (rutorna) – i cabben allt ovanför fönsterlinjen inom kupén
  const clip = [];
  if (s.open) {
    clip.push([s.cab[0] + OX, -40], [s.ws[1] + OX - 3, -40], [s.ws[1] + OX - 3, gy - s.belt], [s.cab[0] + OX, gy - s.belt]);
  } else {
    let first = -1, last = -1;
    for (let x = 0; x < L; x++) if (gTop[x] > s.belt) { if (first < 0) first = x; last = x; }
    for (let x = first; x <= last; x++) { const y = gy - Math.max(gTop[x], s.belt); clip.push([x + OX, y], [x + OX + 1, y]); }
    clip.push([last + OX + 1, gy - s.belt], [first + OX, gy - s.belt]);
  }
  return { W, H, gy, F, B, clip, s };
}

// ---------------------------------------------------------------- framifrån / bakifrån
function paintEnd(id, color, rear) {
  const e = ENDV[id], w = e.w, hb = e.roofH, tp = e.taper, rust = !!e.rust;
  const EX = 3, W = w + 2 * EX, H = hb + e.roof + 14, gy = H - 4;
  const M = new Uint8Array(W * H);
  const ok = (x, h) => x >= -EX && x < w + EX && h >= -3 && h <= gy;
  const get = (x, h) => (ok(x, h) ? M[(gy - h) * W + x + EX] : 0);
  const set = (x, h, v) => { if (ok(x, h)) M[(gy - h) * W + x + EX] = v; };
  for (const wx0 of [2, w - 6]) for (let x = wx0; x < wx0 + 4; x++) for (let h = 0; h <= 6; h++) set(x, h, ARCH);
  for (let x = 0; x < w; x++) for (let h = 3; h <= 7; h++) if (!(h === 3 && (x === 0 || x === w - 1))) set(x, h, BUMP);
  for (let x = 0; x < w; x++) for (let h = 8; h <= e.belt; h++) set(x, h, BODY);
  const hood = rear ? Math.min(2, e.hood) : e.hood, hoodTop = e.belt + hood;
  for (let x = 1; x < w - 1; x++) for (let h = e.belt + 1; h <= hoodTop; h++) set(x, h, rear ? BODY : TOPB);
  if (!e.open) {
    for (let x = tp; x < w - tp; x++) for (let h = hoodTop + 1; h <= hb - 1; h++) {
      const edge = x === tp || x === w - 1 - tp;
      set(x, h, h > e.glassTop - 1 ? BODY : edge ? TRIM : GLASS);
    }
    for (let x = tp + 1; x < w - 1 - tp; x++) for (let h = hb; h < hb + e.roof; h++) set(x, h, TOPR);
  }
  for (const mx of [-2, w + 1]) { set(mx, e.mirror, BODY); set(mx, e.mirror + 1, BODY); }
  set(-1, e.mirror + 1, TRIM); set(w, e.mirror + 1, TRIM);

  const F = new Pix(W, H), B = new Pix(W, H);
  const put = (x, h, c, a = 1) => F.px(x + EX, gy - h, c, a);
  const bput = (x, h, c, a = 1) => B.px(x + EX, gy - h, c, a);
  const cur = (x, h) => F.get(x + EX, gy - h);
  const nz = (x, h) => bayer(x + EX, gy - h) - 0.5;
  const c = rust ? mix(color, 0x8a8a84, 0.25) : color;
  const R = ramp(c, rust);
  for (let x = -1; x <= w; x++) { put(x, -1, 0x08080e, x < 1 || x > w - 2 ? 0.2 : 0.4); put(x, -2, 0x08080e, 0.16); for (const h of [1, 2]) if (!get(x, h)) put(x, h, 0x0e0e12, x > 5 && x < w - 6 ? 0.8 : 0.3); }
  for (let x = -EX; x < w + EX; x++) for (let h = 0; h <= gy; h++) {
    const r = get(x, h);
    if (!r) continue;
    const n = nz(x, h);
    let col = c;
    if (r === BODY) {
      const t = Math.max(0, Math.min(1, (h - 8) / Math.max(1, e.belt - 8)));
      col = rear ? mix(R.dd, R.md, t * 0.9 + n * 0.3) : mix(R.md, R.lt, t * 0.9 + n * 0.3);
      if (h === e.belt) col = rear ? R.lt : R.hi;
      if (h === 8) col = R.dd;
      if (h > e.belt) col = mix(R.md, R.lt, 0.4 + n * 0.3);
      if (e.plastic && h <= e.plastic + 2) col = mix(0x2e3036, 0x44464e, n + 0.5);
      if (x === 0) col = mix(col, 0xffffff, 0.22); else if (x === w - 1) col = mul(col, 0.7);
      if (hash(x, h, 7) > 0.95) col = mul(col, 1.06);
    } else if (r === BUMP) {
      if (rust) col = h === 7 ? 0xb8b6b0 : mix(0x8a8680, 0x5a5650, n + 0.5);
      else if (e.plastic) col = h === 7 ? 0x4a4c54 : mix(0x2a2b31, 0x1c1d22, n + 0.5);
      else col = h <= 4 ? 0x26272c : mul(c, 0.94);
    } else if (r === TOPB) {
      const k = h - e.belt;
      col = mix(c, 0xffffff, k === hood ? 0.42 : 0.26 + 0.04 * k + n * 0.1);
    } else if (r === TOPR) {
      const k = h - hb;
      col = mix(c, 0xffffff, k === e.roof - 1 ? 0.46 : 0.32 + 0.04 * k + n * 0.1);
    } else if (r === GLASS) {
      const t = (h - hoodTop) / Math.max(1, e.glassTop - 1 - hoodTop);
      bput(x, h, mix(0x2a2f3e, 0x3c4354, t * 0.8 + n * 0.2));
      let k = rear ? mix(0x6a8aa6, 0x2c3d52, t * 0.7) : glassCol(t, n), a = 0.24 + t * 0.26;
      const st = (((x - h) % 13) + 13) % 13;
      if (st < 2) { k = mix(k, 0xe6f2ff, 0.7); a = 0.55; } else if (st === 3) { k = mix(k, 0xe6f2ff, 0.4); a += 0.1; }
      if (h === e.glassTop - 1) { k = 0x1c2633; a = 0.8; }
      put(x, h, k, a);
      continue;
    } else if (r === TRIM) col = mix(0x18191e, 0x2a2b31, n + 0.5);
    else if (r === ARCH) {
      col = h === 0 ? 0x0a0a0c : h === 6 ? 0x26262c : (x === 2 || x === w - 6) && h > 1 ? 0x3a3a42 : 0x151518;
      if ((h === 2 || h === 4) && (x === 3 || x === w - 4)) col = 0x4a4e56;
    }
    put(x, h, col);
  }
  if (rust) for (let x = 0; x < w; x++) for (let h = 3; h <= hoodTop; h++) {
    const r = get(x, h);
    if (r !== BODY && r !== BUMP && r !== TOPB) continue;
    const nn = hash(x >> 1, h >> 1, 71) * 0.7 + hash(x, h, 72) * 0.3;
    if (nn > 1 - (h < 11 ? 0.24 : 0.1)) put(x, h, mix(0x6e3414, 0xa8582a, hash(x, h, 73)), 0.88);
  }
  // stolarna bakom figuren (nackstöden syns genom rutan)
  const mid = w >> 1;
  if (!e.open) for (const x0 of [mid - 9, mid + 4]) for (let x = x0; x < x0 + 5; x++) for (let h = hoodTop + 1; h <= hoodTop + 8; h++) if (get(x, h) === GLASS && (h < hoodTop + 6 || (x > x0 && x < x0 + 4))) bput(x, h, h === hoodTop + 8 ? SEAT.hi : SEAT.c);
  if (e.open) {   // cabben: stolsryggarna och nackstöden i ljust läder, mörk kupé
    for (let x = tp + 1; x < w - tp - 1; x++) for (let h = hoodTop + 1; h <= hoodTop + 2; h++) bput(x, h, mix(0x3a3436, 0x2a2628, nz(x, h) + 0.5));
    for (const x0 of [mid - 10, mid + 3]) for (let x = x0; x < x0 + 7; x++) for (let h = hoodTop + 1; h <= hoodTop + 9; h++) {
      if (h > hoodTop + 6 && (x < x0 + 2 || x > x0 + 4)) continue;
      const edge = x === x0 || x === x0 + 6 || h === hoodTop + 9 || (h === hoodTop + 6 && (x < x0 + 2 || x > x0 + 4));
      bput(x, h, edge ? LEATHER.dk : h === hoodTop + 8 || x === x0 + 1 ? LEATHER.hi : LEATHER.c);
    }
  }
  // kontur
  const solid = (x, h) => get(x, h) !== 0;
  for (let x = -EX; x < w + EX; x++) for (let h = 0; h <= gy; h++) {
    const r = get(x, h);
    if (!r || r === GLASS) continue;
    const u = !solid(x, h + 1), dn = !solid(x, h - 1), l = !solid(x - 1, h), rt = !solid(x + 1, h);
    if (u || dn || l || rt) { const k = cur(x, h); put(x, h, u && !dn ? mix(mul(k, 0.5), 0x161620, 0.4) : mix(mul(k, 0.38), 0x0a0a10, 0.5)); }
  }
  // lyktor, grill, skylt / baklyktor, avgasrör
  if (!rear) {
    if (e.popup) {   // cabben: popup-lyktorna uppfällda på huven, smal grill och blinkers i stötfångaren
      // (lådorna står uppfällda på huvens framkant: lackad ovansida, svart ram och linsen framåt)
      for (const x0 of [2, w - 9]) for (let x = x0; x < x0 + 7; x++) {
        for (let h = e.belt - 2; h <= e.belt + 2; h++) {
          const edge = x === x0 || x === x0 + 6;
          put(x, h, h === e.belt + 2 ? R.hi : h === e.belt + 1 ? R.lt : edge || h === e.belt - 2 ? 0x1e1f24 : h === e.belt ? (x === x0 + 1 ? 0xffffff : 0xfff3c8) : 0xd8dde6);
        }
        put(x, e.belt + 3, 0x161620);
      }
      for (let x = mid - 7; x <= mid + 6; x++) put(x, 10, 0x1a1b20);
      for (const x of [3, 4, w - 5, w - 4]) put(x, 5, 0xf0a030);
      for (let x = mid - 3; x <= mid + 2; x++) { put(x, 4, 0xeeeef2); put(x, 5, x === mid - 3 || x === mid + 2 ? 0x1a1b20 : 0xdcdee2); }
    } else {
      const lw = e.plastic ? 4 : rust ? 6 : 5, lh = rust ? 3 : e.stripes ? 1 : 2, l0 = e.stripes ? 12 : 11;
      for (const x0 of [2, w - 2 - lw]) for (let x = x0; x < x0 + lw; x++) for (let h = l0; h < l0 + lh + 1; h++) put(x, h, h === l0 + lh ? 0xffffff : x === x0 || x === x0 + lw - 1 ? 0xd8dde6 : 0xfff3c8);
      for (const x of [1, w - 2]) put(x, l0 - 1, 0xf0a030);
      if (rust) {   // bred grill med vågräta ribbor och kromram (inget märke)
        for (let x = 9; x < w - 9; x++) for (let h = 10; h <= 14; h++) put(x, h, x === 9 || x === w - 10 || h === 10 || h === 14 ? 0xb8bcc4 : h % 2 ? 0x1a1b20 : 0x6a6e76);
        put(9, 14, 0x8a8e96); put(w - 10, 10, 0x8a8e96);
      } else if (e.stripes) {
        for (let x = mid - 7; x <= mid + 6; x++) for (let h = 9; h <= 10; h++) put(x, h, 0x1a1b20);
      } else for (let x = mid - 4; x <= mid + 3; x++) for (let h = 10; h <= 12; h++) put(x, h, h % 2 ? 0x1a1b20 : 0x34363c);
      for (let x = mid - 3; x <= mid + 2; x++) { put(x, 5, 0xeeeef2); put(x, 6, x === mid - 3 || x === mid + 2 ? 0x1a1b20 : 0xdcdee2); }
    }
  } else {
    if (e.open) {   // cabben: tvärgående baklyktsband
      for (let x = 1; x < w - 1; x++) for (let h = 10; h <= 12; h++) put(x, h, x > mid - 5 && x < mid + 4 ? (h === 12 ? 0x3a1a1a : 0x2a1416) : h === 12 ? 0xff7766 : h === 10 ? 0x8a1a1a : 0xd42a2a);
    } else if (rust) {   // höga baklyktor längs stolparna, den ena tejpad
      for (const x0 of [0, w - 3]) for (let x = x0; x < x0 + 3; x++) for (let h = 10; h <= 20; h++) put(x, h, h === 20 ? 0xff7766 : h === 10 ? 0x8a1a1a : h % 4 === 0 ? 0xeeeef2 : 0xd42a2a);
      for (let h = 12; h <= 18; h++) { put(h % 2 ? 0 : 1, h, 0xc8c4b8); put(h % 2 ? 2 : 1, h - 1, 0xa8a498); }
    } else {
      const lw = e.stripes ? w - 2 : 4;
      if (e.stripes) for (let x = 1; x < w - 1; x++) put(x, 11, x > mid - 4 && x < mid + 3 ? 0x2a1416 : 0xff3a2a);
      else for (const x0 of [1, w - 5]) for (let x = x0; x < x0 + lw; x++) for (let h = 9; h <= 11; h++) put(x, h, h === 11 ? 0xff7766 : h === 9 ? 0x8a1a1a : 0xd42a2a);
    }
    for (let x = mid - 3; x <= mid + 2; x++) { put(x, 6, 0xeeeef2); put(x, 7, x === mid - 3 || x === mid + 2 ? 0x1a1b20 : 0xdcdee2); }
    if (!e.stripes) { put(4, 2, rust ? 0x6a5a4a : 0x8a8e96); put(5, 2, 0x4a4c54); }
    if (rust) { put(mid - 1, 2, 0x3a3a40); put(mid, 2, 0x3a3a40); }
  }
  if (e.stripes) for (let h = 8; h <= hb + e.roof; h++) for (const x of [mid - 3, mid - 2, mid + 1, mid + 2]) { const r = get(x, h); if (r === BODY || r === TOPB || r === TOPR) put(x, h, 0xf4f1ea, 0.9); }
  if (e.spoiler && rear) {
    for (let x = 0; x < w; x++) { put(x, e.spoiler, x === 0 || x === w - 1 ? R.dd : R.hi); put(x, e.spoiler - 1, R.dk); put(x, e.spoiler + 1, 0x161620); }
    for (const x of [4, w - 5]) for (let h = e.belt + 1; h < e.spoiler - 1; h++) put(x, h, 0x26272c);
  }
  if (e.rails) for (const x of [tp + 2, w - tp - 3]) { put(x, hb + e.roof, 0x3a3b41); put(x, hb + e.roof + 1, 0x6a6c72); }
  if (e.open && !rear) {   // vindrutan framför figuren: ram och halvgenomskinligt glas
    for (let x = tp; x < w - tp; x++) for (let h = hoodTop + 1; h <= e.glassTop; h++) {
      const edge = x === tp || x === w - 1 - tp, top = h === e.glassTop;
      if (edge || top) { put(x, h, top ? 0xc4c8d0 : 0x26272c); continue; }
      const st = (((x - h) % 13) + 13) % 13;
      put(x, h, st < 2 ? 0xe6f2ff : glassCol((h - hoodTop) / (e.glassTop - hoodTop), 0), st < 2 ? 0.45 : 0.18);
    }
    for (let x = tp; x < w - tp; x++) put(x, e.glassTop + 1, 0x161620);
  }
  const clip = e.open
    ? [[tp + EX, -40], [w - tp + EX, -40], [w - tp + EX, gy - hoodTop], [tp + EX, gy - hoodTop]]
    : [[tp + 1 + EX, gy - e.glassTop + 1], [w - tp - 1 + EX, gy - e.glassTop + 1], [w - tp - 1 + EX, gy - hoodTop], [tp + 1 + EX, gy - hoodTop]];
  return { W, H, gy, F, B, clip };
}

// ---------------------------------------------------------------- hjulen (som trafikens, åtta vridlägen)
const NF = 8, RIMN = { alloy: 5, white: 6, rust: 6 };
const WC = new Map();
function wheelArt(r, style, f) {
  const key = `${r}|${style}|${f}`;
  if (WC.has(key)) return WC.get(key);
  const n = RIMN[style], rot = (f / NF) * ((Math.PI * 2) / n);
  const S = 2 * r + 1, P = new Pix(S, S), rimR = r - 2;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = i - r, dy = j - r, d = Math.hypot(dx, dy);
    if (d > r + 0.4) continue;
    const a = Math.atan2(dy, dx), lit = -(dx + dy) / (2 * r);
    let k;
    if (d > rimR + 0.45) {
      k = d > r - 0.5 ? 0x121215 : d < rimR + 1.4 ? 0x2b2b31 : 0x1c1c21;
      if (d > r - 1.3 && Math.cos(2 * n * (a - rot)) > 0.55) k = mix(k, 0x3a3a42, 0.5);
      if (lit > 0.42 && d > r - 1.6) k = 0x46464e;
    } else if (d > rimR - 0.6) {
      k = style === 'rust' ? (lit > 0.1 ? 0x8a8078 : 0x4a4640) : lit > 0.1 ? 0xe4e8ee : lit < -0.2 ? 0x7a7e86 : 0xb0b4bc;
    } else if (style === 'alloy') {
      const spoke = Math.cos(n * (a - rot)) > 0.2;
      k = d < 0.8 ? 0x4a4e56 : d < 1.3 ? 0x8a8e96 : spoke ? mix(0xd2d6de, 0x8a9098, 0.5 - lit) : 0x26282e;
    } else if (style === 'rust') {
      k = mix(0x6a5a4a, 0x3a3230, 0.5 - lit);
      if (Math.abs(d - rimR * 0.6) < 0.75 && Math.cos(n * (a - rot)) > 0.5) k = 0x241e1a;
      if (d < 1.2) k = 0x8a7a6a;
    } else {
      k = mix(0xf0f0ec, 0xbcbcb6, 0.5 - lit);
      if (Math.abs(d - rimR * 0.62) < 0.75 && Math.cos(n * (a - rot)) > 0.55) k = 0x24262a;
      if (d < 1.2) k = 0xd8dce2;
      if (d < 0.5) k = 0x8a8e96;
    }
    P.px(i, j, k);
  }
  const cv = P.flush();
  WC.set(key, cv);
  return cv;
}

// ---------------------------------------------------------------- cache och ritning
const CACHE = new Map();
function mirrorCanvas(cv) {
  const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height;
  const c = m.getContext('2d'); c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0);
  return m;
}
function sprite(id, color, dir) {
  const key = `${id}|${color}|${dir}`;
  let sp = CACHE.get(key);
  if (sp) return sp;
  if (CACHE.size > 120) CACHE.delete(CACHE.keys().next().value);
  const col = hex(color, 0xd9433b);
  const side = dir === 'left' || dir === 'right';
  const P = side ? paintSide(id, col) : paintEnd(id, col, dir === 'up');
  let back = P.B.flush(), front = P.F.flush(), clip = P.clip;
  const s = SIDE[id];
  let pdx = 0, wheels = [];
  if (side) {
    const mid = P.W >> 1;
    pdx = OX + s.driver - mid;
    wheels = s.wheels.map((wx) => OX + wx);
    if (dir === 'left') {
      back = mirrorCanvas(back); front = mirrorCanvas(front);
      clip = clip.map(([x, y]) => [P.W - x, y]);
      pdx = P.W - 1 - (OX + s.driver) - mid;
      wheels = wheels.map((x) => P.W - 1 - x);
    }
  }
  sp = { back, front, clip, W: P.W, H: P.H, gy: P.gy, pdx, wheels, side };
  CACHE.set(key, sp);
  return sp;
}

// bilen (och figuren i den om look finns). ph = hjulfasen 0–3, t = tiden (avgaserna)
export function drawCar(ctx, id, x, y, dir, { ph = 0, look = null, color = '#d9433b', t = 0, moving = false } = {}) {
  const s = SIDE[id];
  if (!s) return false;
  if (!['down', 'up', 'left', 'right'].includes(dir)) dir = 'down';
  const sp = sprite(id, color, dir), X = Math.round(x), Y = Math.round(y);
  const left = X - (sp.W >> 1), top = Y - 1 - sp.gy;
  ctx.drawImage(sp.back, left, top);
  if (look) {
    const py = Y - carLift(id) - (look.kid ? 8 : 0);   // (barnen sitter på en kudde)
    ctx.save();
    ctx.beginPath();
    sp.clip.forEach(([cx, cy], i) => (i ? ctx.lineTo(left + cx, top + cy) : ctx.moveTo(left + cx, top + cy)));
    ctx.closePath(); ctx.clip();
    ctx.drawImage(personSprite(look, dir, 5), X + sp.pdx - 12, py - 39);
    ctx.restore();
  }
  ctx.drawImage(sp.front, left, top);
  if (sp.side) {
    const f = (ph & 3) * 2, img = wheelArt(s.r, s.rim, dir === 'left' ? (NF - f) % NF : f);
    for (const wx of sp.wheels) ctx.drawImage(img, left + wx - s.r, Y - 1 - 2 * s.r);
  }
  // den rostiga kombin ryker: blågrå avgaser bakåt (mer när den rullar)
  if (id === 'kombi' && dir !== 'down') {
    const n = moving ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const u = ((t * (moving ? 1.8 : 0.8) + k / n) % 1);
      ctx.globalAlpha = (moving ? 0.5 : 0.3) * (1 - u);
      ctx.fillStyle = k % 2 ? '#b8bcc8' : '#9aa0b0';
      const r = 1 + Math.round(u * 3);
      const ex = dir === 'up' ? X - (sp.W >> 1) + 7 - Math.round(u * 3) : dir === 'right' ? left + OX - 2 - u * 14 : left + sp.W - OX + 1 + u * 14;
      const ey = dir === 'up' ? Y - 3 + u * 4 : Y - 4 - u * 6;
      ctx.fillRect(Math.round(ex) - r, Math.round(ey) - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
  return true;
}
