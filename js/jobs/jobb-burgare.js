// Burgarbaren – servera rätt mat till rätt kund! Kunder kommer in, sätter sig
// på en stol bakom ett bord och visar en pratbubbla med vad de vill ha.
// Tallrikar med mat dyker upp på disken (på fasta platser, med egen bubbla) –
// plocka en tallrik, gå till kunden med samma önskan och servera. Fel kund blir
// sur, långsam service gör att kunder tröttnar och går. Bord och stolar är
// spelets riktiga möbelsprites; maten är små pixelsprites i skala 1 på vita
// tallrikar (cachade canvasar).
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, ctxText, textW, text, mix, mul, css, hash, bayer } from '../core/floor-pix.js';
import { schackGolv, skugga, skuggBild } from '../scenes/burgar-golv.js';
import { createWalker, selfDrawable, folkDrawables, WALK_SEQ } from '../scenes/walkable.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { makeShiftCoop } from '../net/coop.js';
import { FRAMES } from '../data/frames.js';
import { ATLAS } from '../scenes/room.js';
import { $t } from '../core/i18n.js';
import { guideStep, drawGuideHand } from '../core/startguide.js'; // 🧭 första dagen: handen visar första kunden

const FW = 384, FH = 216;
const COUNTER = { x0: 20, x1: 200, top: 58, base: 84 };
// disken: sex fasta platser med 28 px mellanrum (bubblorna är 20 px breda)
const SLOTS = [38, 66, 94, 122, 150, 178];
const SLOT_TIP = 45;            // pratbubblornas spets över disken (lådan börjar vid y 26)
const LAMPS = [52, 108, 164];   // pendellampor i glappen mellan bubblorna

// ---------- maträtterna: pixelkartor i skala 1 ----------
// Varje rätt får automatiskt en mörk kontur (tonad efter grannfärgen) och ritas
// på en liten vit tallrik med kant och skugga.
const DISHES = [
  { id: 'burgare', name: $t('BURGARE'),
    pal: { a: 0xffe2aa, b: 0xf2aa4c, c: 0xd4822c, d: 0x9c5622, s: 0xfff6dc, G: 0x3f9e34, g: 0x8edc4c, y: 0xffd23f, Y: 0xe09a1a, m: 0x8a4a2c, M: 0x5a2c1a },
    map: [
      '...abbbbb...',
      '..absbbbsb..',
      '.abbbbbbsbc.',
      '.bsbbbsbbbc.',
      '.dccccccccd.',
      'GgGgGGgGgGgG',
      '.yyyyyyyyyY.',
      '.mymmmmmmYm.',
      '.MMMMMMMMMM.',
      '.cbbbbbbbbc.',
      '..dddddddd..',
    ],
    crumbs: [0xd4822c, 0x8edc4c] },
  { id: 'pommes', name: $t('POMMES'),
    pal: { Y: 0xffe36a, y: 0xf5c03a, o: 0xcf8f1c, R: 0xe0342c, H: 0xff7060, r: 0xa82320, W: 0xfff4e6, S: 0xffd23f },
    map: [
      '...Y..Y.Y...',
      '.Y.yY.YyY.Y.',
      '.yYyYyYyYyY.',
      '.oyYoyYoyYo.',
      'HRRRyYoyRRRr',
      'HRRRRRRRRRRr',
      '.HRRRRRRRRr.',
      '.HSSSSSSSSr.',
      '..HRRRRRRr..',
      '..HRRRRRRr..',
      '...rrrrrr...',
    ],
    crumbs: [0xf5c03a, 0xe0342c] },
  { id: 'lask', name: $t('LÄSK'),
    pal: { S: 0xe8443a, s: 0xfff4ea, L: 0xf2f5f8, l: 0xb4bfcc, C: 0x3a7bd5, c: 0x25539e, h: 0x8ec0ff, W: 0xf4f1ea, r: 0xe8443a },
    map: [
      '.......sS.',
      '......S...',
      '......s...',
      '..LLLLSL..',
      'LLLLLLLLLl',
      '.llllllll.',
      '.hCCCCCCc.',
      '.hWWrrWWc.',
      '.hWrWWrWc.',
      '..hCCCCc..',
      '..hCCCCc..',
      '..cccccc..',
    ],
    crumbs: [0x8ec0ff, 0xe8443a] },
  { id: 'glass', name: $t('GLASS'),
    pal: { R: 0xc8202c, r: 0xff6a6a, q: 0xffd0e4, P: 0xff88bb, p: 0xd9548e, n: 0xd4fae6, G: 0x7fdcae, g: 0x3fae7a, K: 0xecb466, k: 0xb8742c },
    map: [
      '....Rr....',
      '...qPPP...',
      '..qPPPPp..',
      '..pPPPpp..',
      '.nGGGGGGg.',
      '.GGGGGGgg.',
      '.gGgGGgGg.',
      '..KkKkKk..',
      '..kKkKkK..',
      '...KkKk...',
      '....kK....',
      '....K.....',
    ],
    crumbs: [0xff88bb, 0xecb466] },
];

const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function pixelsToCanvas(grid, w, h) {
  const c = newCanvas(w, h), x2 = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = grid[y * w + x];
    if (v === -1) continue;
    x2.fillStyle = typeof v === 'string' ? v : css(v);
    x2.fillRect(x, y, 1, 1);
  }
  return c;
}
// pixelkarta → canvas med 1 px "sel-out"-kontur (mörkare ton av grannpixeln)
function mapSprite(map, pal) {
  const w = Math.max(...map.map((r) => r.length)) + 2, h = map.length + 2;
  const g = new Array(w * h).fill(-1);
  map.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (pal[row[x]] !== undefined) g[(y + 1) * w + x + 1] = pal[row[x]]; });
  const src = g.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (src[y * w + x] !== -1) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || src[yy * w + xx] === -1) continue;
      g[y * w + x] = mix(mul(src[yy * w + xx], 0.42), 0x1c1418, 0.4);
      break;
    }
  }
  return pixelsToCanvas(g, w, h);
}
// tallriken: 20×7 (sista raden = skugga)
const PLATE_MAP = [
  '..oooooooooooooooo..',
  '.orrwwwwwwwwwwwwrro.',
  'orwwwwwwwwwwwwwwwwro',
  '.orrrrrrrrrrrrrrrro.',
  '..ouuuuuuuuuuuuuuo..',
  '...oooooooooooooo...',
  '....ssssssssssss....',
];
const PLATE_PAL = { o: 0x6e7684, r: 0xd6dce4, w: 0xfdfcf8, u: 0xaeb6c2, s: 'rgba(30,18,34,0.32)' };
const PW = 20, PH = PLATE_MAP.length;

const SPR = { food: [], plated: [], rest: [] };
// maten ensam (för bubblor och menytavlan)
function foodSprite(d) { return (SPR.food[d] ||= mapSprite(DISHES[d].map, DISHES[d].pal)); }
function drawPlateOn(x2, px, py) {
  PLATE_MAP.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const v = PLATE_PAL[row[x]]; if (v === undefined) continue; x2.fillStyle = typeof v === 'string' ? v : css(v); x2.fillRect(px + x, py + y, 1, 1); } });
}
// maten på sin tallrik; matens nedersta rad vilar på tallrikens rad 2
function platedSprite(d) {
  if (SPR.plated[d]) return SPR.plated[d];
  const f = foodSprite(d), plateY = f.height - 3, c = newCanvas(PW, plateY + PH), x2 = c.getContext('2d');
  drawPlateOn(x2, 0, plateY);
  x2.drawImage(f, (PW - f.width) >> 1, 0);
  return (SPR.plated[d] = c);
}
// uppäten tallrik: smulor + en skrynklig servett
function restSprite(d) {
  if (SPR.rest[d]) return SPR.rest[d];
  const c = newCanvas(PW, PH + 2), x2 = c.getContext('2d');
  drawPlateOn(x2, 0, 2);
  const [a, b] = DISHES[d].crumbs, px = (x, y, v) => { x2.fillStyle = css(v); x2.fillRect(x, y, 1, 1); };
  px(5, 4, a); px(8, 3, b); px(10, 5, a); px(7, 5, mul(a, 0.7)); px(12, 4, b);
  // servett
  px(13, 1, 0xf4f1ea); px(14, 1, 0xdcd6ca); px(12, 2, 0xf4f1ea); px(13, 2, 0xffffff); px(14, 2, 0xf4f1ea); px(15, 2, 0xb8b0a0);
  px(13, 3, 0xdcd6ca); px(14, 3, 0xb8b0a0);
  return (SPR.rest[d] = c);
}
// Pratbubbla med rundade hörn och spets nedåt i (cx, tip). Innerytan är iw×ih;
// returnerar innerytans övre vänstra hörn.
function bubble(ctx, cx, tip, iw, ih, hot = false) {
  const w = iw + 2, h = ih + 2, x0 = cx - (w >> 1), y0 = tip - 2 - h;
  const edge = hot ? '#e8b230' : '#17151a';
  ctx.fillStyle = edge;
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(cx - 1, tip - 2, 3, 2); ctx.fillRect(cx, tip, 1, 1);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillRect(cx, tip - 2, 1, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 2, y0 + 1, w - 5, 1);    // glans
  ctx.fillStyle = '#d9d0bc'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1); // skugga
  if (hot) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x0 + 1, y0 + 1, 1, h - 3); }
  return [x0 + 1, y0 + 1];
}
function bubbleFood(ctx, d, ix, iy, iw, ih) {
  const f = foodSprite(d);
  ctx.drawImage(f, ix + ((iw - f.width) >> 1), iy + ((ih - f.height) >> 1));
}

// fyra bord (spelets runda bord) med en stol bakom – kunden sitter på stolen,
// vänd mot oss, och får maten på bordet framför sig. Nedre bordet står
// förskjutet så att ingen pratbubbla hamnar över ett annat bord.
// Borden: de FYRA första är grunddinern (nybörjaren solo); för varje nivå man blivit
// van rullas ett extrabord till fram (Legendar: åtta). Jobbar man IHOP står alla tio
// framme och tempot är högre.
const TABLES = [
  { x: 48, y: 146 }, { x: 158, y: 146 }, { x: 268, y: 146 }, { x: 213, y: 200 },
  { x: 103, y: 146 }, { x: 213, y: 146 }, { x: 323, y: 146 },
  { x: 48, y: 200 }, { x: 103, y: 200 }, { x: 268, y: 200 },
].map((tb) => ({ ...tb, sx: tb.x + 11, sy: tb.y - 8 }));
const BAS_BORD = 4;
const TABLE_F = 'bordR2', CHAIR_F = 'stol2', CHAIR_LIFT = 7;
// stolsspriten (13×21): armstöden är kolumn 0–2 och 10–12 på rad 9–16
function drawChair(ctx, tb, armsOnly) {
  const f = FRAMES[CHAIR_F], x = tb.sx - (f[2] >> 1), y = tb.sy + 1 - CHAIR_LIFT - f[3];
  if (!armsOnly) { ctx.drawImage(ATLAS, f[0], f[1], f[2], f[3], x, y, f[2], f[3]); return; }
  ctx.drawImage(ATLAS, f[0], f[1] + 9, 3, 8, x, y + 9, 3, 8);
  ctx.drawImage(ATLAS, f[0] + 10, f[1] + 9, 3, 8, x + 10, y + 9, 3, 8);
}
const PLANT = { x: 356, y: 104 };
let tblSh = null, chSh = null;   // markskuggorna under bord och stol (små cachade bilder)
const tableShadow = () => (tblSh ||= skuggBild(13, 3.6));
const chairShadow = () => (chSh ||= skuggBild(7, 2));
const ENTRY_Y = 160;   // kunderna går in i gången mellan bordsraderna

export function makeJobbBurgare(A, { onDone }) {
  const stats = { ok: 0, fel: 0, miss: 0 };
  // passets plan (nivån: längd, kundtempo, extrabord – se shiftPlan i game.js)
  const P = planOf(A), DUR = P.seconds;
  const bordSolo = Math.min(TABLES.length, BAS_BORD + P.extra);
  const walker = createWalker({ top: COUNTER.base + 6, bottom: FH - 6, spawn: [240, 110] });
  walker.setObstacles([
    ...TABLES.slice(0, bordSolo).map((tb) => [tb.x - 4, tb.y - 16, tb.x + 26, tb.y + 2]),
    [PLANT.x - 2, PLANT.y - 8, PLANT.x + 24, PLANT.y + 1],
  ]);
  const pops = makePops();
  let customers = [], plates = [], t = 0, seq = 0, custIn = 1.5, plateIn = 2.5, carry = null;
  // 💪 gymmet (v0.138): styrkan ger fler brickor i taget (game.js gymBar) – de extra ligger i `extra` ovanpå den i
  // händerna (carry). Serverar man en kund går rätt tallrik ur bunten automatiskt. Bara när man jobbar själv – i det
  // delade passet (coop) bär alla en i taget, så att ledarens bokföring stämmer.
  let extra = [];
  const kap = () => (coop.active ? 1 : Math.max(1, A.game?.gymBar?.() || 1));
  const burna = () => [carry, ...extra].filter(Boolean);
  let done = false, doneT = 0, reported = false, sgVisar = false; // sgVisar: startguidens hand har visat vägen
  const bgCache = {};
  const bg = () => (bgCache.x ||= paintDiner());

  // ---------- jobba tillsammans (delat skift via js/net/coop.js) ----------
  // Skiftledaren (den som varit längst i scenen) kör kunderna och köket och delar
  // läget ~3 ggr/s; medarbetare ser samma diner och skickar sina handlingar som
  // önskemål. Lön och statistik räknas per person (den som serverar får betalt).
  const coop = makeShiftCoop(A, 'away:jobbburgare');
  let siktar = null;   // tallriken spelaren är på väg till (köket byter inte ut den)
  let snapIn = 0, wasLead = true, wasCoop = false, maxN = 1;
  const team = { ok: 0, fel: 0, miss: 0 }; // LAGETS räkning – delas lika vid passets slut
  const bordAktiva = () => (coop.active || maxN > 1 ? TABLES : TABLES.slice(0, bordSolo));
  const setObs = () => walker.setObstacles([
    ...bordAktiva().map((tb) => [tb.x - 4, tb.y - 16, tb.x + 26, tb.y + 2]),
    [PLANT.x - 2, PLANT.y - 8, PLANT.x + 24, PLANT.y + 1],
  ]);
  const snapAsap = () => { snapIn = 0; };
  const sendSnap = () => coop.send({
    t: 'snap',
    pl: plates.map((p) => ({ d: p.d, s: p.slot })),
    cu: customers.map((k) => ({ i: k.id, ti: TABLES.indexOf(k.table), st: k.state, w: k.wish,
      x: Math.round(k.x), y: Math.round(k.y), pa: Math.round(k.patience * 10) / 10, pm: k.pmax, lo: k.look })),
    tm: [team.ok, team.fel, team.miss],
  });
  const applySnap = (m) => {
    plates = (m.pl || []).slice(0, SLOTS.length).map((p) => ({ d: p.d | 0, slot: p.s | 0, x: SLOTS[p.s | 0] ?? SLOTS[0] }));
    const seen = new Set();
    for (const c of (m.cu || []).slice(0, TABLES.length + 4)) {
      seen.add(c.i);
      let k = customers.find((q) => q.id === c.i);
      const tb = TABLES[c.ti] || TABLES[0];
      if (!k) { k = { id: c.i, table: tb, look: c.lo || makeLook(), x: +c.x || 0, y: +c.y || 0, dir: 'down', path: [], eat: 0, patience: 26, pmax: 26 }; customers.push(k); }
      k.table = tb; k.state = c.st; k.wish = c.w | 0; k.patience = +c.pa || 0; k.pmax = +c.pm || 26;
      k.gx = +c.x || 0; k.gy = +c.y || 0; if (c.lo) k.look = c.lo;
    }
    customers = customers.filter((k) => seen.has(k.id));
    if (m.tm) { team.ok = m.tm[0] | 0; team.fel = m.tm[1] | 0; team.miss = m.tm[2] | 0; }
  };
  const tweenGuests = (dt) => { // medarbetarnas vy: kunderna glider mot ledarens lägen
    for (const k of customers) {
      const gx = k.gx ?? k.x, gy = k.gy ?? k.y;
      const dx = gx - k.x, dy = gy - k.y, d = Math.hypot(dx, dy), sp = Math.max(30, d * 4) * dt;
      k.moving = d > 1;
      if (d <= sp) { k.x = gx; k.y = gy; }
      else { k.x += dx / d * sp; k.y += dy / d * sp; k.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
    }
  };
  // ledarens dom över en servering – används både för egna och medarbetares
  const leaderServe = (custId, d, byId) => {
    const k = customers.find((q) => q.id === custId);
    const right = k && k.state === 'sit' && (d | 0) === k.wish ? 1 : 0;
    if (right) { k.state = 'eat'; k.eat = 4; }
    coop.send({ t: 'res', a: 'serve', by: byId, cust: custId, right });
    if (k) pops.add(k.x, k.y - 62, right ? $t('+10 TACK!') : $t('FEL RÄTT!'), right ? '#8ee03c' : '#ff6a6a');
    if (right) team.ok++; else team.fel++;
    if (byId === coop.myId) { if (right) { stats.ok++; play('coin'); } else { stats.fel++; play('fel'); } carry = null; }
    snapAsap();
  };
  coop.on('snap', (m) => { if (!coop.leader) applySnap(m); });
  coop.on('res', (m) => { // medarbetarens utfall från ledaren
    if (coop.leader) return;
    const mine = m.by === coop.myId;
    if (m.a === 'serve') {
      const k = customers.find((q) => q.id === m.cust);
      if (k) { if (m.right) { k.state = 'eat'; k.eat = 4; } pops.add(k.x, k.y - 62, m.right ? $t('+10 TACK!') : $t('FEL RÄTT!'), m.right ? '#8ee03c' : '#ff6a6a'); }
      if (mine) { if (m.right) { stats.ok++; play('coin'); } else { stats.fel++; play('fel'); } carry = null; }
    } else if (mine && m.a === 'take') {
      if (m.ok) { carry = { d: m.d | 0 }; play('ok'); }
      else { play('miss'); pops.add(SLOTS[m.slot] ?? 100, SLOT_TIP + 10, $t('HANN FÖRE!'), '#ff6a6a'); }
    } else if (mine && m.a === 'swap') {
      if (m.ok) { carry = { d: m.d | 0 }; play('click'); }
    } else if (mine && m.a === 'put') {
      if (m.ok) { carry = null; play('click'); }
      else { play('miss'); pops.add(SLOTS[m.slot] ?? 100, SLOT_TIP + 10, $t('FULLT PÅ DISKEN!'), '#ff6a6a'); }
    }
  });
  coop.on('take', (m, from) => { // medarbetare plockar en tallrik
    if (!coop.leader) return;
    const i = plates.findIndex((p) => p.slot === (m.slot | 0));
    if (i < 0) { coop.send({ t: 'res', a: 'take', by: from, slot: m.slot | 0, ok: 0 }); return; }
    const d = plates[i].d;
    plates.splice(i, 1);
    coop.send({ t: 'res', a: 'take', by: from, slot: m.slot | 0, ok: 1, d });
    snapAsap();
  });
  coop.on('swap', (m, from) => { // medarbetare byter rätt på en upptagen plats
    if (!coop.leader) return;
    const i = plates.findIndex((p) => p.slot === (m.slot | 0));
    if (i < 0) { coop.send({ t: 'res', a: 'take', by: from, slot: m.slot | 0, ok: 0 }); return; }
    const old = plates[i].d;
    plates[i] = { ...plates[i], d: m.d | 0 };
    coop.send({ t: 'res', a: 'swap', by: from, slot: m.slot | 0, ok: 1, d: old });
    snapAsap();
  });
  coop.on('put', (m, from) => { // medarbetare ställer ner en rätt
    if (!coop.leader) return;
    let s = m.slot | 0;
    if (plates.some((p) => p.slot === s)) s = freeSlot();
    if (s < 0 || plates.some((p) => p.slot === s)) { coop.send({ t: 'res', a: 'put', by: from, slot: m.slot | 0, ok: 0 }); return; }
    plates.push({ d: m.d | 0, slot: s, x: SLOTS[s] });
    coop.send({ t: 'res', a: 'put', by: from, slot: s, ok: 1 });
    snapAsap();
  });
  coop.on('serve', (m, from) => { if (coop.leader) leaderServe(m.cust | 0, m.d | 0, from); });

  function freeTable() { return bordAktiva().find((tb) => !customers.some((k) => k.table === tb)); }
  // ledig plats på disken – ALDRIG någon annans: är det fullt får rätten vänta i köket.
  // reservedSlot = platsen spelaren är på väg till med sin tallrik (köket rör den inte).
  let reservedSlot = -1;
  function freeSlot() {
    const i = SLOTS.findIndex((_, s) => s !== reservedSlot && !plates.some((p) => p.slot === s));
    return i >= 0 ? i : -1;
  }
  // vad kunderna väntar på som varken står på disken eller bärs (den otåligaste först) och vilka
  // tallrikar på disken (index) som ingen väntar på
  function saknas() {
    const har = plates.map((p, j) => ({ d: p.d, j })).concat(burna().map((p) => ({ d: p.d, j: -1 })));
    const fattas = [];
    for (const k of customers.filter((c) => c.state === 'sit').sort((a, b) => a.patience - b.patience)) {
      const i = har.findIndex((h) => h.d === k.wish);
      if (i >= 0) har.splice(i, 1); else fattas.push(k.wish);
    }
    return { fattas, over: new Set(har.map((h) => h.j).filter((j) => j >= 0)) };
  }
  function addPlate(d) { const slot = freeSlot(); if (slot < 0) return false; plates.push({ d, slot, x: SLOTS[slot] }); return true; }
  function leave(k) {
    k.state = 'leave';
    k.path = [[k.table.x - 8, k.table.sy], [k.table.x - 12, k.table.y + 8]];
  }

  return {
    _debug: {
      forceCustomer(wish) { const tb = freeTable(); if (!tb) return null; const k = { look: makeLook(), table: tb, x: tb.sx, y: tb.sy, state: 'sit', wish: wish ?? (Math.random() * 4) | 0, patience: 30, pmax: 30, eat: 0, path: [], dir: 'down', id: seq++ }; customers.push(k); return k.wish; },
      forcePlate(wish) { addPlate(wish ?? (Math.random() * 4) | 0); return plates.length - 1; },
      pickPlate(i = 0) { const p = plates[i]; if (!p) return null; carry = { d: p.d }; plates.splice(i, 1); return carry; },
      // klick på diskplats i (skärmkoordinater) – för test av byt/ställ ner
      counterSpot(i = 0) { return { x: SLOTS[i], y: COUNTER.base + 4 }; },
      saknas: () => saknas().fattas,   // rätter som någon väntar på men som inte finns framme
      plates: () => plates.map((p) => ({ d: p.d, slot: p.slot })),
      carrying: () => (carry ? carry.d : null),
      carried: () => burna().map((p) => p.d),   // 💪 hela bunten
      kap: () => kap(),
      serve(right = true) {
        if (!carry) return null;
        const k = customers.find((c) => c.state === 'sit' && (right ? c.wish === carry.d : c.wish !== carry.d)) || customers.find((c) => c.state === 'sit');
        if (!k) return null;
        serveTo(k);
        return stats;
      },
      stats,
      coop: () => ({ leader: coop.leader, active: coop.active, mates: coop.peers().length, settled: coop.settled, myId: coop.myId }),
      lag: () => ({ ...team, maxN, bord: bordAktiva().length }),
      customersDbg: () => customers.map((k) => ({ i: k.id, st: k.state, w: k.wish, x: Math.round(k.x), y: Math.round(k.y), ty: k.table.y })),
    },
    get worldX() { return walker.px; },
    get worldY() { return walker.py; },
    update(dt) {
      pops.update(dt);
      if (done) {
        coop.tick(); coop.resign(); // MITT pass är slut – lämna över ledningen direkt (även på lönebeskedet)
        doneT += dt;
        if (doneT > 1.2 && !reported) {
          reported = true;
          if (maxN > 1) { // jobbat ihop: laget delar lika på alltihop
            const sh = (v) => Math.round(v / maxN);
            onDone({ ok: sh(team.ok), fel: sh(team.fel), miss: sh(team.miss), delat: maxN, lagOk: team.ok, lagFel: team.fel });
          } else onDone(stats);
        }
        return;
      }
      t += dt;
      if (t >= DUR) { done = true; return; }
      walker.update(dt);
      coop.tick();
      if (coop.active) maxN = Math.max(maxN, coop.peers().length + 1);
      if (coop.active !== wasCoop) { // kompis in/ut: extraborden fram eller undan
        wasCoop = coop.active;
        setObs();
        if (wasCoop) { play('knock'); pops.add(192, 128, $t('EXTRABORDEN FRAM!'), '#8ee03c'); }
      }
      // Skiftledaren (eller solo) kör simuleringen; medarbetare följer ledarens läge
      const iLead = !coop.active || (coop.leader && coop.settled);
      if (iLead && !wasLead) {
        // JAG tar över passet: hoppa över gamla kund-id:n (inga krockar/teleporter)
        // och dra igång kön och köket snabbt så världen aldrig står still
        seq = Math.max(seq, 1 + customers.reduce((mx, k) => Math.max(mx, k.id | 0), -1));
        custIn = Math.min(custIn, 2); plateIn = Math.min(plateIn, 1);
        for (const k of customers) { k.gx = undefined; k.gy = undefined; k.moving = false; }
        snapAsap();
      }
      wasLead = iLead;
      if (iLead) {
      // nya kunder
      custIn -= dt;
      if (custIn <= 0) {
        custIn = (6 - 2.5 * Math.min(1, t / DUR) + hash(seq, 3) * 2) * P.pace * (coop.active ? 0.45 : 1); // fullt ös när man är fler
        const tb = freeTable();
        // in från vänster framför borden, upp på bordets vänstra sida och in på stolen
        if (tb) customers.push({ look: makeLook(), table: tb, x: -12, y: ENTRY_Y, state: 'walk', wish: (Math.random() * 4) | 0, patience: 26, pmax: 26, eat: 0, id: seq++, dir: 'right', path: [[tb.x - 12, ENTRY_Y], [tb.x - 8, tb.sy], [tb.sx, tb.sy]] });
      }
      for (const k of customers) {
        if (k.state === 'walk' || k.state === 'leave') {
          const sp = (k.state === 'walk' ? 34 : 40) * dt, wp = k.path[0];
          if (wp) {
            const dx = wp[0] - k.x, dy = wp[1] - k.y, d = Math.hypot(dx, dy);
            k.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
            if (d <= sp) { k.x = wp[0]; k.y = wp[1]; k.path.shift(); if (!k.path.length && k.state === 'walk') { k.state = 'sit'; k.dir = 'down'; } }
            else { k.x += dx / d * sp; k.y += dy / d * sp; }
          } else if (k.state === 'leave') { k.x -= sp; k.dir = 'left'; }
          else k.state = 'sit';
        } else if (k.state === 'sit') {
          k.patience -= dt;
          if (k.patience <= 0) { leave(k); stats.miss++; team.miss++; play('miss'); pops.add(k.x, k.y - 62, $t('GICK HEM…'), '#d8d2c0'); }
        } else if (k.state === 'eat') {
          k.eat -= dt;
          if (k.eat <= 0) leave(k);
        }
      }
      customers = customers.filter((k) => k.x > -16);
      // nya tallrikar på disken (bara rätter som någon väntar på + lite slump)
      plateIn -= dt;
      if (plateIn <= 0 && plates.length < SLOTS.length) {
        plateIn = (3.4 - 1.2 * Math.min(1, t / DUR)) * P.pace * (coop.active ? 0.75 : 1); // köket hänger med kunderna
        // först det som FATTAS (en recension 2026-11: "does not give you the food that the customers want") –
        // förut slumpades rätten bland de väntandes önskningar utan hänsyn till vad som redan stod framme
        const u = saknas();
        addPlate(u.fattas.length ? u.fattas[0] : (Math.random() * 4) | 0);
      } else if (plateIn <= 0) {
        // fullt på disken: står där något ingen väntar på medan en kund saknar sin rätt byter köket ut den
        // tallriken (aldrig den spelaren är på väg till) – annars kunde disken låsa sig med fel mat
        const u = saknas(), i = u.fattas.length ? plates.findIndex((p, j) => u.over.has(j) && p !== siktar) : -1;
        if (i >= 0) { plates[i] = { ...plates[i], d: u.fattas[0] }; plateIn = 1.2; snapAsap(); }
        else plateIn = 0.8; // köket tittar igen strax
      }
      if (coop.active) { snapIn -= dt; if (snapIn <= 0) { snapIn = 0.35; sendSnap(); coop.sentSnap(); } }
      } else {
        tweenGuests(dt);
      }
    },
    down(x, y) {
      if (done) return;
      reservedSlot = -1; // en ny order avbryter en pågående nedställningsreservation
      siktar = null;
      // disken (tallriken eller dess bubbla): plocka upp, byta mot det man bär,
      // eller ställa ner det man bär på en tom plats
      if (y >= SLOT_TIP - 22 && y < COUNTER.base + 14) {
        let best = null, bd = 1e9;
        for (const p of plates) { const d = Math.abs(p.x - x); if (d < 14 && d < bd) { best = p; bd = d; } }
        if (best) {
          siktar = best;
          walker.walkTo(best.x, COUNTER.base + 12, () => {
            siktar = null;
            if (coop.active && !coop.leader) { coop.send({ t: carry ? 'swap' : 'take', slot: best.slot, d: carry ? carry.d : 0 }); return; }
            const i = plates.indexOf(best);
            if (i < 0) return;
            if (carry) {
              if (extra.length < kap() - 1) { extra.push(carry); carry = { d: best.d }; plates.splice(i, 1); play('ok'); pops.add(walker.px, walker.py - 52, $t`${extra.length + 1} BRICKOR!`, '#9af0ff'); }   // 💪 en bricka till
              else { plates[i] = { ...best, d: carry.d }; carry = { d: best.d }; play('click'); }
            }
            else { plates.splice(i, 1); carry = { d: best.d }; play('ok'); }
            snapAsap();
          });
          return;
        }
        if (carry) {
          // närmaste LEDIGA plats, oavsett var på disken man klickar – aldrig någon annans
          let s = -1, sd = 1e9;
          SLOTS.forEach((sx, si) => { const dd = Math.abs(sx - x); if (dd < sd && !plates.some((p) => p.slot === si)) { s = si; sd = dd; } });
          if (s >= 0) {
            reservedSlot = s; // håll platsen åt spelaren tills hen är framme
            walker.walkTo(SLOTS[s], COUNTER.base + 12, () => {
              reservedSlot = -1;
              if (!carry) return;
              if (coop.active && !coop.leader) { coop.send({ t: 'put', slot: s, d: carry.d }); return; }
              // hann platsen tas under gången? ta närmaste andra lediga i stället
              let s2 = plates.some((p) => p.slot === s) ? -1 : s;
              if (s2 < 0) { let bd = 1e9; SLOTS.forEach((sx2, si) => { const dd2 = Math.abs(sx2 - SLOTS[s]); if (dd2 < bd && !plates.some((p) => p.slot === si)) { s2 = si; bd = dd2; } }); }
              if (s2 < 0) { play('miss'); pops.add(SLOTS[s], SLOT_TIP + 10, $t('FULLT PÅ DISKEN!'), '#ff6a6a'); return; }
              plates.push({ d: carry.d, slot: s2, x: SLOTS[s2] }); carry = extra.shift() || null; play('click'); snapAsap();
            });
          } else {
            play('miss');
            pops.add(x, SLOT_TIP + 10, $t('FULLT PÅ DISKEN!'), '#ff6a6a');
          }
          return;
        }
      }
      // servera en kund (klick på bubblan, kunden eller bordet)
      const k = customers.find((c) => c.state === 'sit' && Math.abs(c.x - x) < 16 && y > c.y - 60 && y < c.table.y + 4);
      if (k) {
        walker.walkTo(k.table.x + 26, k.table.y + 2, () => {
          if (!carry || k.state !== 'sit') return;
          if (coop.active) { if (coop.leader) leaderServe(k.id, carry.d, coop.myId); else coop.send({ t: 'serve', cust: k.id, d: carry.d }); }
          else serveTo(k);
        });
        return;
      }
      walker.walkTo(x, y);
    },
    key(kk) { if (kk === 'Escape' && !done) abortShift(A); },
    exit() { coop.dispose(); },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.drawImage(bg(), 0, 0);
      // markskuggor under borden som står framme (platta, ljuset uppifrån vänster)
      for (const tb of bordAktiva()) {
        const sb = tableShadow(), sc = chairShadow();
        ctx.drawImage(sc, tb.sx + 1 - (sc.width >> 1), tb.y - 15 - (sc.height >> 1));
        ctx.drawImage(sb, tb.x + 13 - (sb.width >> 1), tb.y - (sb.height >> 1));
      }
      drawSteam(ctx, t);
      // tallrikarna på disken (bubblorna ritas sist, ovanpå allt)
      for (const p of plates) { const s = platedSprite(p.d); ctx.drawImage(s, p.x - (PW >> 1), COUNTER.top + 6 - s.height); }
      const atlasOk = ATLAS && ATLAS.complete && ATLAS.naturalWidth > 0;
      const drawables = [...folkDrawables(A, t), selfDrawable(A, walker, t, { carry: !!carry })];
      // det jag bär: tallriken i händerna (bakom kroppen när jag går uppåt)
      if (carry) {
        const dir = walker.dir, ox = dir === 'left' ? -7 : dir === 'right' ? 7 : 0;
        // bunten: den i händerna underst, de extra staplade ovanpå (💪 gymmet)
        burna().forEach((p, j) => {
          const s = platedSprite(p.d);
          const x = Math.round(walker.px) + ox - (PW >> 1), y = Math.round(walker.py) - 12 - (s.height - 1) - j * 5;
          drawables.push({ fy: walker.py + (dir === 'up' ? -0.01 : 0.01) + j * 0.001, draw: () => ctx.drawImage(s, 0, 0, s.width, s.height - 1, x, y, s.width, s.height - 1) });
        });
      }
      for (const tb of bordAktiva()) {
        const k = customers.find((c) => c.table === tb);
        // stolen: ryggen bakom kunden, armstöden framför (så att stolen syns runt hen)
        if (atlasOk) {
          drawables.push({ fy: tb.sy - 0.5, draw: () => drawChair(ctx, tb, false) });
          drawables.push({ fy: tb.sy + 0.25, draw: () => drawChair(ctx, tb, true) });
        }
        drawables.push({
          fy: tb.y,
          draw: () => {
            if (atlasOk) { const f = FRAMES[TABLE_F]; ctx.drawImage(ATLAS, f[0], f[1], f[2], f[3], tb.x, tb.y - f[3], f[2], f[3]); }
            drawCondiments(ctx, tb.x + 16, tb.y - 15);
            if (k && k.state === 'eat') {
              const s = k.eat > 2 ? platedSprite(k.wish) : restSprite(k.wish);
              ctx.drawImage(s, tb.sx - (PW >> 1), tb.y - 7 - s.height);
            }
          },
        });
      }
      if (atlasOk) drawables.push({ fy: PLANT.y, draw: () => { const f = FRAMES.vaxtS0; ctx.drawImage(ATLAS, f[0], f[1], f[2], f[3], PLANT.x, PLANT.y - f[3], f[2], f[3]); } });
      for (const k of customers) drawables.push({
        fy: k.y,
        draw: () => {
          const moving = k.state === 'walk' || k.state === 'leave' || !!k.moving;
          const frame = moving ? WALK_SEQ[Math.floor(t * 8.5 + k.id * 0.37) % 4] : k.state === 'eat' ? 6 : 5;
          drawPerson(ctx, k.x, k.y, k.look, moving ? k.dir : 'down', frame);
        },
      });
      drawables.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      // pratbubblor: disken (fasta platser) + sittande kunder – aldrig ovanpå varandra
      for (const p of plates) {
        const [ix, iy] = bubble(ctx, p.x, SLOT_TIP, 18, 16);
        bubbleFood(ctx, p.d, ix, iy, 18, 16);
      }
      for (const k of customers) {
        if (k.state !== 'sit') continue;
        const hot = burna().some((p) => p.d === k.wish);
        const cx = Math.round(k.x), tip = Math.round(k.y) - 36 - (hot && (t * 4 | 0) % 2 ? 1 : 0);
        const [ix, iy] = bubble(ctx, cx, tip, 18, 19, hot);
        bubbleFood(ctx, k.wish, ix, iy, 18, 16);
        // tålamodsmätare
        const left = Math.max(0, Math.min(1, k.patience / (k.pmax || 26)));
        ctx.fillStyle = '#cfc6b2'; ctx.fillRect(ix + 2, iy + 16, 14, 2);
        ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b';
        ctx.fillRect(ix + 2, iy + 16, Math.max(1, Math.round(14 * left)), 2);
        if (k.patience < 8 && Math.sin(t * 6) > 0) {
          ctx.fillStyle = '#17151a'; ctx.fillRect(ix + 17, iy - 4, 5, 10);
          ctx.fillStyle = '#d9433b'; ctx.fillRect(ix + 18, iy - 3, 3, 5); ctx.fillRect(ix + 18, iy + 3, 3, 2);
        }
      }
      // 🧭 startguiden: handen visar första kunden – ta maten som någon vill ha, ge den till kunden –
      // och när den första är serverad: DIN TUR!
      if (!done && guideStep() === 'servera' && !stats.ok) {
        const sitting = customers.filter((k) => k.state === 'sit');
        sgVisar = true;
        if (carry) {
          const k = sitting.find((q) => q.wish === carry.d);
          if (k) drawGuideHand(ctx, Math.round(k.x), k.table.y - 10, $t('GE TILL KUNDEN'), { below: true });
        } else {
          const p = plates.find((pl) => sitting.some((k) => k.wish === pl.d));
          if (p) drawGuideHand(ctx, p.x, COUNTER.top + 2, $t('TA MATEN'), { below: true });
        }
      }
      pops.draw(ctx);
      drawShiftHud(ctx, { W: FW }, { t, dur: DUR, ok: maxN > 1 ? team.ok : stats.ok, fel: maxN > 1 ? team.fel : stats.fel, title: maxN > 1 ? $t('BURGARBAREN IHOP') : $t('BURGARBAREN') });
      if (done) drawTimeUp(ctx, { W: FW, H: FH });
    },
  };

  function serveTo(k) {
    // rätt tallrik ur bunten om den finns där (💪 flera brickor), annars den i händerna – och fel rätt går bort
    const alla = burna(), i = alla.findIndex((p) => p.d === k.wish);
    if (i >= 0) {
      stats.ok++;
      play('coin');
      pops.add(k.x, k.y - 62, $t('+10 TACK!'), '#8ee03c');
      if (sgVisar && stats.ok === 1) pops.add(FW / 2, 112, $t('BRA! NU ÄR DET DIN TUR!'), '#ffd23f'); // 🧭 startguiden släpper taget
      k.state = 'eat'; k.eat = 4;
      alla.splice(i, 1);
    } else {
      stats.fel++;
      play('fel');
      pops.add(k.x, k.y - 62, $t('FEL RÄTT!'), '#ff6a6a');
      alla.shift();
    }
    carry = alla[0] || null; extra = alla.slice(1);
  }
}

// ketchup och senap på varje bord
function drawCondiments(ctx, x, y) {
  ctx.fillStyle = '#5a1414'; ctx.fillRect(x, y - 5, 3, 6);
  ctx.fillStyle = '#d9302a'; ctx.fillRect(x, y - 4, 2, 4);
  ctx.fillStyle = '#ff7a6a'; ctx.fillRect(x, y - 4, 1, 2);
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 1, y - 6, 1, 1);
  ctx.fillStyle = '#6a5010'; ctx.fillRect(x + 3, y - 5, 3, 6);
  ctx.fillStyle = '#f0c428'; ctx.fillRect(x + 3, y - 4, 2, 4);
  ctx.fillStyle = '#fff09a'; ctx.fillRect(x + 3, y - 4, 1, 2);
  ctx.fillStyle = '#d83a2a'; ctx.fillRect(x + 4, y - 6, 1, 1);
}

// ånga som stiger från grillen i köket
function drawSteam(ctx, t) {
  for (let i = 0; i < 6; i++) {
    const ph = (t * 0.7 + i * 0.29) % 1, bx = 214 + (i % 3) * 13;
    const x = bx + Math.round(Math.sin(t * 2.3 + i * 1.7) * 1.5), y = 55 - Math.round(ph * 14);
    ctx.fillStyle = `rgba(255,255,255,${(0.45 * (1 - ph)).toFixed(2)})`;
    ctx.fillRect(x, y, 1 + (ph > 0.5 ? 1 : 0), 1);
  }
}

// Bakgrunden målas en gång (cachad): platta ytor med en ramp på 3–5 toner, ljuset uppifrån vänster
// – mintgrönt kakel med fogar och glaserad överkant, röd vinylpanel, disken i laminat och plisserad
// röd front, köket i vitt kakel och schackgolvet från Burgarbaren (js/scenes/burgar-golv.js) med
// glans, slitage och markskuggor. Borden står olika många per pass, så deras skuggor ritas för sig
// (skuggBild) under möblerna varje bildruta.
const MINT_T = [0x5ea89a, 0x6cb8a9, 0x7cc8b8, 0x8ad6c6, 0xa8e6d8];
function paintDiner() {
  const P = new Pix(FW, FH);
  const B = COUNTER.base;
  const lampGlow = (x, y, rx, ry) => LAMPS.some((lx) => Math.hypot((x - lx - 0.5) / rx, (y - 36) / ry) < 1);
  // ---------- väggen ----------
  for (let y = 0; y < B; y++) for (let x = 0; x < FW; x++) {
    let c;
    if (y < 20) c = y < 12 ? 0x2a2230 : 0x342a38;                                         // tak (under rubriken)
    else if (y < 22) c = y === 20 ? 0xe8eef2 : 0x8e98a4;                                   // kromlist
    else if (y < 44) {                                                                      // mintgrönt kakel
      const ty = (y - 22) % 11, tx = x % 16;   // (16 breda och ränderna var 32:a: samma period som golvets rutor, så att banden på breda skärmar fortsätter väggen)
      let t = y < 29 ? 3 : y < 37 ? 2 : 1;                                                  // ljusare upptill
      if (lampGlow(x, y, 15, 9)) t++;                                                       // lampskenet på väggen
      if (ty === 0) t = Math.min(4, t + 1);                                                 // glaserad överkant
      c = MINT_T[t];
      if (tx === 15 || ty === 10) c = MINT_T[Math.max(0, t - 2)];                           // fogarna
      else if (tx === 0 && ty > 0) c = MINT_T[Math.min(4, t + 1)];
    }
    else if (y < 46) c = y === 44 ? 0xeef3f6 : 0x98a2ae;
    else if (y < 52) {                                                                      // schackbård
      const sv = (((x >> 2) + (((y - 46) / 3) | 0)) & 1);
      c = sv ? ((y - 46) % 3 === 0 ? 0xfffaf0 : 0xe8e3d6) : ((y - 46) % 3 === 2 ? 0x0e0d12 : 0x221e26);
    }
    else if (y < 54) c = y === 52 ? 0xeef3f6 : 0x98a2ae;
    else if (y < 80) {                                                                      // röd vinylpanel
      c = y < 55 ? 0x7a1820 : y < 63 ? 0xc0343c : y < 72 ? 0xa82c34 : 0x92242c;
      const k = x % 32;
      if (k === 0) c = 0x6e161c; else if (k === 1) c = 0xd8505a; else if (k === 16) c = mul(c, 0.86);
    } else c = y === 80 ? 0xe8eef2 : y === 81 ? 0x8e98a4 : y === 82 ? 0x4a3240 : 0x3a2230; // golvlist
    P.px(x, y, c);
  }
  // ---------- pendellampor med röda emaljskärmar ----------
  for (const lx of LAMPS) {
    P.vl(lx, 20, 6, 0x2a2430);
    P.rect(lx - 1, 26, 3, 1, 0x7a1a22);
    P.rect(lx - 2, 27, 5, 1, 0xc8323a); P.px(lx - 1, 27, 0xff6a6a);
    P.rect(lx - 3, 28, 7, 2, 0xc8323a); P.px(lx - 3, 28, 0xff6a6a); P.px(lx - 2, 28, 0xff8a8a); P.hl(lx - 3, 29, 7, 0x9a2028);
    P.rect(lx - 1, 30, 3, 1, 0xfff2b0); P.px(lx, 31, 0xffe07a);
  }
  // ---------- köket (höger om disken) ----------
  const KX = 206, KW = 76;
  for (let y = 22; y < 58; y++) for (let x = KX; x < KX + KW; x++) {                    // vitt kakel
    const lx = (x - KX) % 5, ly = (y - 22) % 4;
    let c;
    if (lx === 4 || ly === 3) c = 0xb8bebc;
    else {
      const v = hash((x - KX) / 5 | 0, (y - 22) >> 2, 9);
      c = y < 40 ? (v < 0.7 ? 0xf4f6f2 : 0xe8ece6) : (v < 0.7 ? 0xe6eae4 : 0xdaded6);
      if (lx === 0 && ly === 0) c = 0xffffff;
    }
    P.px(x, y, c);
  }
  // fettstänk på kaklet bakom grillen
  for (const [fx, fy] of [[KX + 9, 47], [KX + 14, 49], [KX + 22, 46], [KX + 31, 48], [KX + 27, 50]]) { P.px(fx, fy, 0xc8b48a); P.px(fx + 1, fy, 0xd8caa4); }
  P.box(KX - 1, 21, KW + 2, 38, 0x5a646e);
  // köksfläkt i borstat stål (fyra platta band)
  for (let y = 22; y < 31; y++) { const ins = Math.max(0, 30 - y - 4); P.hl(KX + 2 + ins, y, KW - 4 - ins * 2, y === 22 ? 0xe8eef2 : y < 25 ? 0xc4ccd4 : y < 28 ? 0xaab4be : 0x8e98a4); }
  P.vl(KX + 2, 25, 6, 0xd8e0e6);
  P.hl(KX + 2, 31, KW - 4, 0x5a646e);
  P.rect(KX + KW / 2 - 10, 24, 21, 7, 0x17151a);
  text(P, SMALL, $t('KÖK'), KX + KW / 2 - 5, 25, 0xffd23f);
  // orderlist med lappar
  P.hl(KX + 4, 35, KW - 8, 0x98a2ae); P.hl(KX + 4, 34, KW - 8, 0xeef3f6);
  for (const [lx, lh] of [[KX + 8, 7], [KX + 18, 6], [KX + 44, 8], [KX + 60, 6]]) {
    P.rect(lx, 36, 7, lh, 0xfffdf4); P.vl(lx + 6, 36, lh, 0xe8e2d2); P.hl(lx, 36 + lh, 7, 0xc8c2b2);
    P.px(lx + 3, 36, 0xd9433b);                                                             // nålen
    for (let r = 38; r < 35 + lh; r += 2) P.hl(lx + 1, r, 3 + ((r + lx) % 3), 0x8a8478);
  }
  // grillen (plattan) och fritösen
  P.rect(KX + 2, 52, 44, 6, 0x4a4e56); P.hl(KX + 2, 52, 44, 0x7a808a); P.hl(KX + 2, 53, 44, 0x5a5e66); P.hl(KX + 2, 57, 44, 0x2a2d33);
  for (let i = 0; i < 3; i++) { const px = KX + 6 + i * 13; P.rect(px, 53, 8, 3, 0x6a3a22); P.hl(px + 1, 53, 6, 0x8e5230); P.px(px + 1, 53, 0xb0703c); P.px(px, 55, 0x4a2414); P.px(px + 7, 55, 0x4a2414); }
  P.rect(KX + 50, 50, 24, 8, 0x8e98a4); P.box(KX + 50, 50, 24, 8, 0x5a646e); P.hl(KX + 51, 50, 22, 0xb8c2cc);
  P.rect(KX + 52, 52, 20, 3, 0xe0a030); P.hl(KX + 52, 52, 20, 0xffd060); P.hl(KX + 52, 54, 20, 0xb87a20);
  for (const bx of [KX + 54, KX + 63]) { P.rect(bx, 46, 1, 6, 0x2a2d33); P.rect(bx - 1, 45, 3, 1, 0x17151a); P.rect(bx + 1, 51, 5, 2, 0xc8c8c8); P.hl(bx + 1, 51, 5, 0xe8e8e8); }
  // skåpen under: borstat stål i tre band, luckor med skuggfog och handtag
  for (let y = 58; y < B; y++) for (let x = KX - 1; x < KX + KW + 1; x++) {
    let c = y < 60 ? (y === 58 ? 0xeef3f6 : 0x8e98a4) : y < 66 ? 0xc4ccd4 : y < 74 ? 0xb2bcc6 : 0x9aa4ae;
    const k = (x - KX) % 25;
    if (y >= 60 && k === 0) c = 0x5a646e; else if (y >= 60 && k === 1) c = 0xdce2e8;
    if (y >= 81) c = y === 81 ? 0x6a747e : 0x2a2d33;
    P.px(x, y, c);
  }
  for (let i = 0; i < 3; i++) { P.rect(KX + 10 + i * 25, 66, 5, 2, 0x5a646e); P.hl(KX + 10 + i * 25, 66, 5, 0xeef3f6); }
  // ---------- menytavlan: griffeltavla i träram ----------
  const MX = 288, MY = 22, MW = 92, MH = 35;
  P.rect(MX, MY, MW, MH, 0x6a4424); P.box(MX, MY, MW, MH, 0x3a2414);
  P.hl(MX + 1, MY + 1, MW - 2, 0xa8743c); P.vl(MX + 1, MY + 1, MH - 2, 0x8a5a30);
  P.hl(MX + 1, MY + MH - 2, MW - 2, 0x4a2e16); P.vl(MX + MW - 2, MY + 1, MH - 2, 0x4a2e16);
  for (let y = MY + 2; y < MY + MH - 2; y++) for (let x = MX + 2; x < MX + MW - 2; x++) P.px(x, y, y < MY + 4 ? 0x16201b : 0x1e2a24);
  // kritdamm: korta torkade streck i en ljusare ton, oregelbundet över hela tavlan
  for (let y = MY + 3; y < MY + MH - 3; y++) for (let k = 0; k < 3; k++) {
    const sx = MX + 3 + ((hash(k, y, 57) * (MW - 14)) | 0), sw = 2 + ((hash(k, y, 58) * 7) | 0);
    P.hl(sx, y, sw, hash(k, y, 59) < 0.5 ? 0x24302a : 0x2a3830);
  }
  // träramens ådring och kvistar
  for (let x = MX + 1; x < MX + MW - 1; x++) {
    if (hash(x, 1, 61) < 0.18) P.px(x, MY + 1, 0x8a5a30);
    if (hash(x, 2, 61) < 0.18) P.px(x, MY + MH - 2, 0x5a3a20);
    if (hash(x, 3, 61) < 0.12) P.px(x, MY, 0x4a2e16);
    if (hash(x, 4, 61) < 0.12) P.px(x, MY + MH - 1, 0x4a2e16);
  }
  text(P, SMALL, $t('MENY'), MX + (MW >> 1) - (textW(SMALL, $t('MENY')) >> 1), MY + 4, 0xffd23f);
  for (let x = MX + 8; x < MX + MW - 8; x += 2) P.px(x, MY + 11, 0x5a6a60);
  // ---------- disken ----------
  const { x0, x1, top } = COUNTER;
  for (let y = top; y < B; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y === top) c = 0xfffaf0;
    else if (y < top + 5) {                                                                            // laminat med bumeranger
      c = y < top + 3 ? 0xf2eadb : 0xe4dac8;
      if (hash(x >> 2, y, 101) > 0.88) c = 0xd8c8b0;
      if (lampGlow(x, y + 30, 17, 14) && y < top + 3) c = 0xfff6e4;                                    // lampans blänk
    }
    else if (y === top + 5) c = 0xeef3f6;
    else if (y === top + 6) c = 0x8e98a4;
    else if (y >= B - 3) c = y === B - 3 ? 0xd8b24a : y === B - 2 ? 0x7a5a24 : 0x2a1a1e;              // sparklist
    else if (y === top + 13 || y === top + 14) c = y === top + 13 ? 0xeef3f6 : 0x98a2ae;              // kromband
    else {
      c = y < top + 10 ? 0xc0262e : y < top + 13 ? 0xae222a : y < top + 19 ? 0xa01e26 : 0x8e1a22;    // rödplisserad front
      const k = (x - x0) % 8;   // (var 8:e: går i takt med golvets rutor, så att banden på breda skärmar fortsätter disken)
      if (k === 0) c = mul(c, 0.7); else if (k === 1) c = mix(c, 0xffffff, 0.18);
    }
    if (x === x0) c = mul(c, 0.82); else if (x === x1 - 1) c = mul(c, 0.66);
    P.px(x, y, c);
  }
  // ---------- schackrutigt golv ----------
  schackGolv(P, {
    y0: B, x1: FW, y1: FH, tw: 16, th: 12, takt: true,
    // rampen går i höjdled (golvet ska gå i takt i sidled, se schackGolv): mörkt vid väggen, ljust i
    // mitten där borden står, mörkare igen längst fram
    ljus: (x, y, mx, my) => {
      let L = my < B + 12 ? 2 : my < B + 36 ? 3 : my < B + 96 ? 4 : my < B + 120 ? 3 : 2;
      if (y < B + 2) L -= 2; else if (y < B + 5) L -= 1;                                     // skugga under disken och väggen
      return L;
    },
  });
  skugga(P, PLANT.x + 13, PLANT.y, 10, 2.6);               // krukväxten
  P.box(0, 0, FW, FH, 0x0e0d12);
  const cv = P.flush(), c2 = cv.getContext('2d');
  // rätterna på menytavlan (samma sprites som på tallrikarna)
  for (let d = 0; d < DISHES.length; d++) {
    const f = foodSprite(d), cx = MX + 13 + d * 22;
    c2.drawImage(f, cx - (f.width >> 1), MY + 26 - f.height);
    ctxText(c2, SMALL, $t('10:-'), cx - (textW(SMALL, $t('10:-')) >> 1), MY + 28, '#f4f1ea');
  }
  return cv;
}

// borden ritas ovanpå bg varje frame (sprites) – exporteras för ev. andra vyer
export function drawTables(ctx) {
  if (!ATLAS || !ATLAS.complete) return;
  for (const tb of TABLES) {
    const f = FRAMES[TABLE_F];
    drawChair(ctx, tb, false);
    ctx.drawImage(ATLAS, f[0], f[1], f[2], f[3], tb.x, tb.y - f[3], f[2], f[3]);
  }
}

// Menyn utåt: Burgarbarens fasad i staden (js/city/buildings-work.js) visar samma
// rätter och priser som menytavlan här inne. sprite = rätten med kontur (samma
// canvas som på tavlan och i pratbubblorna), map/pal = pixelkartan för egna
// varianter. Priset är det som paintDiner skriver på tavlan ('10:-') – ändras
// det där ska det ändras här också.
export function burgarMeny() {
  return {
    title: $t('MENY'),
    dishes: DISHES.map((d, i) => ({ id: d.id, name: d.name, price: 10, label: $t('10:-'), sprite: foodSprite(i), map: d.map, pal: d.pal })),
  };
}
