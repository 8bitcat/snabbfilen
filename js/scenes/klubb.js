// NEONKLUBBEN – ett uteställe på Kajgatan 8 i Linnéstaden (Carl 2026-12-19: «en byggnad med en klubb som
// har lampor som ett uteställe så man kan dansa framför ett band och gå till baren och köpa dricka …
// superdetaljerat, stort dansgolv, mycket folk som dansar och går runt med glas och skålar med varandra,
// folk sitter vid baren, mörkt och neonlampor och stroboskop vid dansgolvet»).
//
// 640 px bred, kameran följer figuren. Från vänster: ENTRÉN med vakten och UT-dörren, den långa BAREN med
// spegelhyllor, lysande flaskor, två bartendrar och barpallar (folk sitter där – några pallar är lediga),
// SCENEN med bandet Neonkatterna (sång, gitarr, bas, klaviatur, trummor) framför en LED-vägg, ljusriggen med
// rörliga strålkastare och DANSGOLVET (12 × 5 lysande plattor) med dansande folk, och längst till höger
// LOUNGEN med sammetssoffor, ståbord där folk skålar, neonpalmen och neonhjärtat.
//
// Allt i baren är alkoholfritt (Pixelcity är ett spel för alla åldrar). Köper man något bär figuren glaset
// en stund – trycker man då på någon skålar man (glädje). Trycker man på bandet önskar man en låt: tempot,
// ljuset och dansen följer låten. Stroboskopet blixtrar vid låtarnas höjdpunkter, högst två gånger i
// sekunden och dämpat, och kan stängas av (av från början om telefonen vill ha mindre rörelse).
//
// _debug-API för tools/klubb-test.mjs.
import { drawPerson, makeLookRich } from '../core/people.js';
import { SMALL, BIG, ctxText, textW, mix, mul, hash } from '../core/floor-pix.js';
import { toast, openModal, closeModal } from '../core/ui.js';
import { play, toner } from '../core/sound.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, sayBubble } from './walkable.js';
import { $t } from '../core/i18n.js';
import { paintKlubbBg, paintReflexer, barSprite, pallSprite, soffSprite, stabordSprite, kulaBilder, strimma, hexInt, css } from './klubb-art.js';

const W = 640, H = 216, WALL_Y = 80;
const DOOR = { x0: 14, x1: 46 };
const BAR = { x0: 66, x1: 224, top: 104, y: 110, fy: 128 };            // bardisken: skiva y 104–110, front till y 128
const PALL_Y = 142, PALLAR = [84, 104, 124, 144, 164, 184, 204];     // barpallarna (fot-y för den som sitter)
const UPPTAGNA = [0, 1, 3, 5];                                          // pallar där stamgästerna sitter
const STAGE = { x0: 248, x1: 472, front: 94 };                          // scenkanten (golvet framför börjar y 101)
const FLOOR = { x0: 252, y0: 106, cols: 12, rows: 5, tw: 18, th: 13 };  // dansgolvet x 252–468, y 106–171
const SOFFOR = [{ x0: 490, x1: 558 }, { x0: 572, x1: 636 }];          // sammetssofforna längs väggen (sits y 112)
const SOFFA_Y = 114;
const BORD = [[520, 158], [604, 152], [566, 198]];                     // ståborden i loungen (fot-y)
const OPEN = [16, 24];
const KULOR = [[296, 26], [426, 26]];                                   // discokulorna i riggen (mitten, y)
const LJUS = ['#ff3fa8', '#3ff0ff', '#ffe14f', '#7cff6b', '#b06bff', '#ff8a2a'];

// ---------- låtarna ----------
// tempo (slag per minut), färger, bas (Hz per slag), stämning: dans, stilla (ballad: mobilljus), rock
const LATAR = [
  { id: 'neon', namn: $t('Neonnatten'), stil: $t('synthpop'), bpm: 120, farg: ['#ff3fa8', '#3ff0ff', '#b06bff'], bas: [55, 55, 82, 73], dans: 'dans' },
  { id: 'disco', namn: $t('Discofeber'), stil: $t('disco'), bpm: 124, farg: ['#ffe14f', '#ff3fa8', '#7cff6b', '#3ff0ff', '#ff8a2a'], bas: [65, 98, 65, 98], dans: 'dans' },
  { id: 'rock', namn: $t('Rocka loss'), stil: $t('rock'), bpm: 140, farg: ['#ff3b30', '#fff8ec', '#ff8a2a'], bas: [82, 82, 110, 98], dans: 'rock' },
  { id: 'ballad', namn: $t('Pixelhjärta'), stil: $t('ballad'), bpm: 76, farg: ['#ff8ab8', '#ffc870', '#b06bff'], bas: [55, 49, 65, 62], dans: 'stilla' },
];
const MELODI = { neon: [440, 0, 523, 0, 659, 0, 587, 523], disco: [523, 659, 0, 784, 0, 659, 587, 0], rock: [330, 330, 392, 0, 440, 392, 330, 0], ballad: [523, 0, 0, 0, 440, 0, 0, 0] };
const SLAG_PER_LAT = 48;

// ---------- drinkarna (alla alkoholfria) ----------
const DRYCK = [
  { id: 'mojito', namn: $t('🍓 Jordgubbsmojito (alkoholfri)'), pris: 35, energi: 6, mat: 2, c: '#ff4f7a', glas: 'hog', mynta: true },
  { id: 'lagun', namn: $t('💙 Blå lagunen (alkoholfri)'), pris: 35, energi: 6, mat: 1, c: '#3fb8ff', glas: 'cocktail' },
  { id: 'tropisk', namn: $t('🍍 Tropisk mocktail med paraply'), pris: 40, energi: 8, mat: 4, c: '#ffb02a', glas: 'hog', paraply: true },
  { id: 'cola', namn: $t('🥤 Cola med is och citron'), pris: 20, energi: 5, mat: 0, c: '#6a3a1e', glas: 'lag' },
  { id: 'glitter', namn: $t('✨ Glitterläsk'), pris: 25, energi: 5, mat: 0, c: '#c86bff', glas: 'cocktail', glitter: true },
  { id: 'ingefara', namn: $t('🫚 Ingefärsdricka'), pris: 25, energi: 7, mat: 0, c: '#e8b84a', glas: 'lag' },
];

// ---------- folket ----------
const seeded = (str) => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const folk = (id, o = {}) => ({ ...makeLookRich(seeded('klubb-' + id)), ...o });
const BASE = { skin: '#eec3a0', style: 'short', hair: '#3b2619', beard: false, glasses: false, phones: false, bag: null, blush: false, hat: null, top: 'tee', shirt: '#f4f1ea', accent: '#f4f1ea', bottom: 'jeans', pants: '#3f5f8f', shoes: '#1c1c1c', cap: '#d9433b', build: 5, kid: false };
const look = (o) => ({ ...BASE, ...o });
const VAKTEN = look({ skin: '#6a4028', style: 'buzz', hair: '#1d1714', glasses: 'sun', top: 'jacket', shirt: '#17151a', accent: '#2a2830', bottom: 'pants', pants: '#17151a', build: 6, beard: 'stubble' });
const MIRA = look({ skin: '#f6d7bf', style: 'bun', hair: '#2b1d14', top: 'tee', shirt: '#17151a', accent: '#ff3fa8', bottom: 'pants', pants: '#17151a', build: 4, blush: true });
const LEO = look({ skin: '#c68a5c', style: 'messy', hair: '#1d1714', top: 'tee', shirt: '#17151a', accent: '#3ff0ff', bottom: 'pants', pants: '#17151a' });
const BANDET = [
  { roll: 'klaviatur', x: 280, y: 88, look: look({ skin: '#eec3a0', style: 'long', hair: '#b06bff', top: 'tee', shirt: '#3ff0ff', bottom: 'skirt', pants: '#17151a', build: 4 }) },
  { roll: 'gitarr', x: 322, y: 91, look: look({ skin: '#8a5a3a', style: 'afro', hair: '#1d1714', top: 'jacket', shirt: '#ff3fa8', accent: '#17151a', bottom: 'jeans', pants: '#26242c' }) },
  { roll: 'sang', x: 362, y: 93, look: look({ skin: '#f6d7bf', style: 'ponytail', hair: '#ff8a2a', top: 'tee', shirt: '#ffe14f', accent: '#17151a', bottom: 'leggings', pants: '#17151a', build: 4, blush: true }) },
  { roll: 'bas', x: 404, y: 91, look: look({ skin: '#d9a77c', style: 'side', hair: '#ecd489', glasses: 'round', top: 'hoodie', shirt: '#7cff6b', bottom: 'joggers', pants: '#2d3a5c' }) },
  { roll: 'trummor', x: 446, y: 84, look: look({ skin: '#744a2d', style: 'buzz', hair: '#1d1714', top: 'tee', shirt: '#b06bff', bottom: 'pants', pants: '#17151a', build: 6 }) },
];
// dansarna på golvet (fot-y); mitten (x 360, y 140) lämnas fri åt en själv
const DANSARE = [
  [266, 118], [296, 114], [326, 120], [392, 116], [424, 120], [452, 114],
  [276, 146], [312, 152], [410, 150], [446, 146], [292, 168], [336, 170], [386, 168], [432, 170],
].map(([x, y], i) => ({ x, y, fas: (i * 3) % 8, look: folk('dans' + i) }));
const BARGASTER = UPPTAGNA.map((k, i) => ({ k, x: PALLAR[k], y: PALL_Y, fas: i * 1.7, look: folk('bar' + i) }));
const SOFFGASTER = [[502, 0], [532, 2], [584, 1], [622, 3]].map(([x, c], i) => ({ x, y: SOFFA_Y, fas: i * 2.3, c, look: folk('soffa' + i) }));
// ståborden: två (eller tre) personer per bord som pratar och skålar
const BORDGASTER = BORD.flatMap(([bx, by], b) => [
  { x: bx - 16, y: by + 2, dir: 'right', bord: b, c: (b * 2) % DRYCK.length, look: folk(`bord${b}a`) },
  { x: bx + 16, y: by + 2, dir: 'left', bord: b, c: (b * 2 + 1) % DRYCK.length, look: folk(`bord${b}b`) },
  ...(b === 2 ? [{ x: bx, y: by + 12, dir: 'up', bord: b, c: 4, look: folk('bord2c') }] : []),
]);
// de som går runt med glas: punkterna de går mellan (en gång längs golvets framkant och in i loungen)
const PUNKTER = [[40, 150], [150, 156], [238, 198], [360, 204], [482, 192], [482, 132], [556, 134], [626, 196]];
const GRANNAR = [[1], [0, 2], [1, 3], [2, 4], [3, 5, 7], [4, 6], [5, 7], [4, 6]];
const VANDRARE = [0, 2, 4, 6, 3].map((p, i) => ({ id: 'vandrare' + i, p, mal: p, x: PUNKTER[p][0], y: PUNKTER[p][1], vila: 1 + i * 1.3, dir: 'down', c: i % DRYCK.length, look: folk('vandrare' + i) }));

const SNACK = [
  $t('Bandet är grymt i kväll!'), $t('Har du smakat Blå lagunen? Alkoholfri och supergod!'), $t('Kom och dansa!'),
  $t('Jag älskar den här låten!'), $t('Vilket ljus – det är som i en film!'), $t('Önska en låt hos bandet!'),
];
const VAKT_SAY = [$t('Välkommen till Neonklubben! 🪩'), $t('Ha en fin kväll – och dansa mycket!'), $t('Baren till vänster, bandet rakt fram.')];
const BAR_SAY = [$t('Hej! Vad får det lov att vara? 🍹'), $t('Allt här är alkoholfritt – och kallt!'), $t('Mojiton är kvällens favorit.')];

// ================= bakgrunden =================
// (målas en gång i js/scenes/klubb-art.js: väggarna, baren bakom disken, scenen, loungen och det blanka golvet)
const K = { W, H, WALL_Y, DOOR, BAR, STAGE, FLOOR };
let BG = null, REFLEX = null;

// ================= scenen =================
export function makeKlubb(A) {
  const g = A.game;
  if (!BG) { BG = paintKlubbBg(K); REFLEX = paintReflexer(K); }
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 8, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 14] });
  walker.speed = 72;
  walker.setObstacles([
    [BAR.x0 - 2, 0, BAR.x1 + 2, BAR.fy + 2],                                  // disken och personalen bakom
    ...PALLAR.map((x) => [x - 5, PALL_Y - 5, x + 5, PALL_Y + 2]),            // pallarna
    [STAGE.x0 - 16, 0, STAGE.x1 + 16, STAGE.front + 8],                        // scenen och högtalartornen
    [486, 0, W, SOFFA_Y + 4],                                                  // sofforna
    ...BORD.map(([x, y]) => [x - 10, y - 6, x + 10, y + 2]),
    ...DANSARE.map((d) => [d.x - 5, d.y - 3, d.x + 5, d.y + 2]),
    ...BORDGASTER.map((p) => [p.x - 5, p.y - 3, p.x + 5, p.y + 2]),
    [52, WALL_Y, 64, WALL_Y + 22],                                             // vakten
  ]);
  walker.snapFree();

  let t = 0, hover = null, hoverT = 0, lockedCam = null, greeted = false;
  let dansar = false, sitter = null, dryck = null, skalT = 0, slagNu = -1, sayIdx = 0;
  let lat = 0, latStart = 0, slagI = 0, stroboT = -9;
  let strobo = (() => { try { const v = localStorage.getItem('snabbfilen_strobe'); if (v !== null) return v === '1'; } catch { /* ok */ } try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } })();
  const talk = createSpeech();
  const bubblor = [];                                                         // småprat och skål bland gästerna
  const prata = (x, y, s, secs = 2.4) => { bubblor.push({ x, y, s, until: t + secs }); };
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };
  const floorMid = [360, 140];
  const LAT = () => LATAR[lat];
  const slag = () => 60 / LAT().bpm;

  const stangt = () => { const h = g.min / 60; return h >= OPEN[1] || h < OPEN[0]; };
  function kollaStangt() {
    if (!stangt()) return false;
    closeModal(); dansar = false;
    toast($t('🪩 Neonklubben stänger – bandet packar ihop. Välkommen tillbaka i morgon kl 16!'), 'good');
    setTimeout(() => { if (A.sceneName === 'klubb') { play('door'); A.go('city'); } }, 900);
    return true;
  }

  // ---------- baren ----------
  function openBar() {
    const rows = DRYCK.map((d) => `<button class="btn" data-dryck="${d.id}" style="display:flex;justify-content:space-between;gap:8px;width:100%;margin:0 0 6px" ${g.money < d.pris ? 'disabled' : ''}><span>${d.namn}</span><span>${d.pris} kr · +${d.energi} ⚡</span></button>`).join('');
    const dlg = openModal($t('🍹 Baren'), `<p style="margin-top:0">${$t('Mira och Leo blandar. Allt i baren är alkoholfritt. Med ett glas i handen kan du skåla med folk – tryck på någon!')}</p>${rows}`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-dryck]').forEach((b) => (b.onclick = () => kop(b.dataset.dryck)));
  }
  function kop(id) {
    const d = DRYCK.find((q) => q.id === id);
    if (!d || g.money < d.pris) { toast($t('Du har inte råd med det.'), 'bad'); return false; }
    g.money -= d.pris;
    g.energy = Math.min(100, (g.energy || 0) + d.energi);
    g.hunger = Math.min(100, (g.hunger || 0) + d.mat);
    g.glad?.(1, $t('En drink på Neonklubben'), 'klubbdricka', 1);
    g.passTime?.(5); g.save(); play('coin'); closeModal();
    dryck = { d, until: t + 150 };
    toast(`${d.namn} · +${d.energi} ⚡ · ${$t('Tryck på någon för att skåla!')}`, 'good');
    talk.say($t('Varsågod! Skål! 🥂'), () => ({ x: 150, y: BAR.top - 40 }), 2.5, { voice: MIRA });
    kollaStangt();
    return true;
  }

  // ---------- bandet ----------
  function openBand() {
    const rows = LATAR.map((l, i) => `<button class="btn${i === lat ? ' btn-go' : ''}" data-lat="${i}" style="display:flex;justify-content:space-between;width:100%;margin:0 0 6px"><span>🎵 ${l.namn}</span><span style="opacity:.75">${l.stil} · ${l.bpm} bpm</span></button>`).join('');
    const dlg = openModal($t('🎸 Neonkatterna'), `<p style="margin-top:0">${$t('Önska en låt – bandet spelar den direkt, och ljuset och dansen följer med.')}</p>${rows}
      <button class="btn" data-strobo style="width:100%;margin-top:6px">${strobo ? $t('⚡ Stroboskop: på') : $t('⚡ Stroboskop: av')}</button>`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-lat]').forEach((b) => (b.onclick = () => { closeModal(); onska(+b.dataset.lat); }));
    dlg.querySelector('[data-strobo]').onclick = (e) => { setStrobo(!strobo); e.currentTarget.textContent = strobo ? $t('⚡ Stroboskop: på') : $t('⚡ Stroboskop: av'); };
  }
  function setStrobo(on) { strobo = !!on; try { localStorage.setItem('snabbfilen_strobe', strobo ? '1' : '0'); } catch { /* ok */ } play('click'); }
  function onska(i) {
    lat = Math.max(0, Math.min(LATAR.length - 1, i | 0)); latStart = t; slagI = 0;
    play('ok');
    talk.say($t`Tack! Nästa låt heter «${LATAR[lat].namn}» – den här är till dig! 🎤`, () => ({ x: 362, y: 46 }), 3.5, { voice: BANDET[2].look });
    g.glad?.(1, $t('Önskade en låt på Neonklubben'), 'klubblat', 1);
  }

  // ---------- platser man kan trycka på ----------
  const fria = () => PALLAR.map((x, k) => ({ x, k })).filter((p) => !UPPTAGNA.includes(p.k));
  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 12, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12], label: $t('UT'), act: () => { play('door'); A.go('city'); } },
    { id: 'bar', r: [BAR.x0, 24, BAR.x1, BAR.fy], go: [148, PALL_Y + 10], label: $t('BAREN · KÖP DRICKA'), act: () => { play('click'); talk.say(BAR_SAY[sayIdx++ % BAR_SAY.length], () => ({ x: 150, y: BAR.top - 40 }), 2.2, { voice: MIRA }); openBar(); } },
    ...fria().map((p) => ({ id: 'pall' + p.k, r: [p.x - 7, PALL_Y - 26, p.x + 7, PALL_Y + 4], go: [p.x, PALL_Y + 8], label: $t('BARPALL · SÄTT DIG'), act: () => satt({ x: p.x, y: PALL_Y, dir: 'up', id: 'pall' + p.k }) })),
    { id: 'band', r: [STAGE.x0, 14, STAGE.x1, STAGE.front + 6], go: [362, STAGE.front + 14], label: $t('NEONKATTERNA · ÖNSKA EN LÅT'), act: () => { play('click'); openBand(); } },
    { id: 'dansgolv', r: [FLOOR.x0, FLOOR.y0, FLOOR.x0 + FLOOR.cols * FLOOR.tw, FLOOR.y0 + FLOOR.rows * FLOOR.th], go: floorMid, label: $t('DANSGOLVET'), act: () => dansa() },
    ...[[516, 1], [606, 4]].map(([x, c], i) => ({ id: 'soffa' + i, r: [x - 9, SOFFA_Y - 26, x + 9, SOFFA_Y + 4], go: [x, SOFFA_Y + 12], label: $t('SOFFAN · SÄTT DIG'), act: () => satt({ x, y: SOFFA_Y, dir: 'down', id: 'soffa' + i, c }) })),
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length || dansar || sitter) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };
  function dansa() {
    sitter = null; dansar = true; walker.stop();
    const h = g.glad?.(1, $t('Dansade på Neonklubben'), 'klubbdans', 2) || 0;
    if (!h) toast($t('🕺 Du dansar! Tryck på bandet för att önska en låt.'), 'good');
  }
  function satt(s) { dansar = false; walker.stop(); sitter = s; walker.px = s.x; walker.py = s.y; walker.dir = s.dir; }
  const resUpp = () => { if (!sitter) return; const s = sitter; sitter = null; walker.px = s.x; walker.py = s.y + (s.dir === 'up' ? 8 : 12); walker.snapFree(); };

  // ---------- gästerna man kan trycka på ----------
  const allaGaster = () => [
    ...DANSARE.map((d) => ({ x: d.x, y: d.y, p: d, typ: 'dans' })),
    ...BARGASTER.map((d) => ({ x: d.x, y: d.y, p: d, typ: 'bar' })),
    ...SOFFGASTER.map((d) => ({ x: d.x, y: d.y, p: d, typ: 'soffa' })),
    ...BORDGASTER.map((d) => ({ x: d.x, y: d.y, p: d, typ: 'bord' })),
    ...VANDRARE.map((d) => ({ x: d.x, y: d.y, p: d, typ: 'vandrare' })),
  ];
  const gastAt = (x, y) => allaGaster().filter((q) => Math.abs(x - q.x) < 7 && y > q.y - 34 && y < q.y + 3).sort((a, b) => b.y - a.y)[0] || null;
  function nara(q) {
    // en ledig plats bredvid gästen att gå till
    for (const [dx, dy] of [[-12, 2], [12, 2], [0, 10], [-10, 10], [10, 10], [0, -8]]) { const x = q.x + dx, y = q.y + dy; if (walker.walkable(x, y)) return [x, y]; }
    return null;
  }
  function tilltala(q) {
    const st = q.p;
    st.vander = t + 2.6;
    if (dryck && t < dryck.until) {
      st.skal = t + 1.2; skalT = t + 1.2; play('ok');
      toner([[1568, 0, 0.07], [2093, 0.05, 0.14]], { type: 'sine', vol: 0.07 });
      prata(q.x, q.y - 40, $t('Skål! 🥂'), 2);
      g.glad?.(1, $t('Skålade på Neonklubben'), 'klubbskal', 3);
    } else prata(q.x, q.y - 40, SNACK[(Math.random() * SNACK.length) | 0], 2.6);
  }

  // ---------- musiken: bas, trumma och en liten melodi på varje slag ----------
  function spelaSlag(i) {
    const L = LAT(), b = L.bas[(i >> 1) % L.bas.length], v = L.dans === 'stilla' ? 0.035 : 0.05;
    const s = slag();
    try {
      toner([[b, 0, s * 0.45]], { type: 'triangle', vol: v * 1.4 });
      if (L.dans !== 'stilla' && i % 2 === 1) toner([[180, 0, 0.04], [2600, 0, 0.02]], { type: 'square', vol: 0.012 });
      const m = MELODI[L.id][i % 8];
      if (m) toner([[m, s * 0.5, s * (L.dans === 'stilla' ? 1.6 : 0.35)]], { type: L.dans === 'rock' ? 'sawtooth' : 'square', vol: L.dans === 'rock' ? 0.014 : 0.018 });
    } catch { /* ljud är aldrig värt en krasch */ }
  }
  const hojd = () => LAT().dans !== 'stilla' && (slagI % 16) >= 12;     // låtens höjdpunkt: sista 4 slagen av 16

  // ================= ritning =================
  const puls = () => { const s = slag(); return 1 - (((t - latStart) % s) / s); };
  const farg = (k) => LAT().farg[((k % LAT().farg.length) + LAT().farg.length) % LAT().farg.length];
  function neonText(ctx, s, x, y, c, F = BIG, flimmer = 1) {
    ctx.globalAlpha = 0.35 * flimmer;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctxText(ctx, F, s, x + dx, y + dy, c);
    ctx.globalAlpha = flimmer; ctxText(ctx, F, s, x, y, '#fff8ec'); ctx.globalAlpha = 0.55 * flimmer; ctxText(ctx, F, s, x, y, c); ctx.globalAlpha = 1;
  }
  function glod(ctx, x, y, w, h, c, a) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.fillRect(x - 2, y + 1, w + 4, h - 2); ctx.globalAlpha = 1; }
  function drawSkyltar(ctx) {
    const fl = (k) => (hash(Math.floor(t * 9), k, 3) > 0.97 ? 0.35 : 1);
    // UT (grön), BAR (rosa), NEONKLUBBEN-loggan, palmen och hjärtat i loungen
    neonText(ctx, $t('UT'), DOOR.x0 + 16 - (textW(SMALL, $t('UT')) >> 1), 15, '#4fff7a', SMALL);
    const bar = $t('BAR'); neonText(ctx, bar, Math.round((BAR.x0 + BAR.x1) / 2 + 24 - textW(BIG, bar) / 2), 13, '#ff3fa8', BIG, fl(1));
    neonRor(ctx, BAR.x0 + 4, 24, BAR.x1 - BAR.x0 - 8, '#ff3fa8', 0.9);
    neonRor(ctx, 488, 24, 148, '#3ff0ff', fl(2));
    palm(ctx, 512, 34, fl(3)); hjarta(ctx, 560, 40, fl(4));
    const sk = $t('SKÅL!'); neonText(ctx, sk, 590, 40, '#ffe14f', SMALL, fl(5));
    neonText(ctx, $t('LIVE'), 58, 12, '#ff8a2a', SMALL, Math.floor(t * 2) % 2 ? 1 : 0.5);
  }
  function neonRor(ctx, x, y, w, c, a) { ctx.globalAlpha = 0.25 * a; ctx.fillStyle = c; ctx.fillRect(x, y - 1, w, 3); ctx.globalAlpha = a; ctx.fillStyle = '#fff8ec'; ctx.fillRect(x, y, w, 1); ctx.globalAlpha = 0.6 * a; ctx.fillStyle = c; ctx.fillRect(x, y, w, 1); ctx.globalAlpha = 1; }
  function linje(ctx, pts, c, a) {
    for (const [x0, y0, x1, y1] of pts) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) {
        const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
        ctx.globalAlpha = 0.3 * a; ctx.fillStyle = c; ctx.fillRect(x - 1, y - 1, 3, 3);
        ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }
  function palm(ctx, x, y, a) {
    linje(ctx, [[x, y + 30, x + 2, y + 6], [x + 2, y + 6, x - 9, y + 10], [x + 2, y + 6, x + 13, y + 9], [x + 2, y + 6, x - 6, y], [x + 2, y + 6, x + 10, y], [x + 2, y + 6, x + 3, y - 3]], '#7cff6b', a);
    linje(ctx, [[x - 8, y + 31, x + 12, y + 31]], '#3ff0ff', a);
  }
  function hjarta(ctx, x, y, a) {
    const p = Math.floor(t / slag()) % 2 ? 1 : 0;
    linje(ctx, [[x, y + 4 - p, x + 4, y - p], [x + 4, y - p, x + 8, y + 3 - p], [x + 8, y + 3 - p, x + 12, y - p], [x + 12, y - p, x + 16, y + 4 - p], [x + 16, y + 4 - p, x + 8, y + 13], [x + 8, y + 13, x, y + 4 - p]], '#ff3fa8', a);
  }
  function drawLedVagg(ctx) {
    const x0 = STAGE.x0 + 14, x1 = STAGE.x1 - 14, y0 = 14, y1 = 66, p = puls();
    const L = LAT(), bars = 26;
    for (let i = 0; i < bars; i++) {
      const bx = x0 + 4 + i * ((x1 - x0 - 8) / bars);
      const hgt = Math.round((8 + 30 * Math.abs(Math.sin(t * (L.bpm / 40) + i * 0.7)) * (0.5 + 0.5 * p)) * (L.dans === 'stilla' ? 0.4 : 1));
      for (let y = y1 - 3; y > y1 - 3 - hgt; y -= 2) { ctx.fillStyle = farg(i + (y >> 3)); ctx.globalAlpha = 0.55; ctx.fillRect(Math.round(bx), y, 3, 1); }
    }
    ctx.globalAlpha = 1;
    // bandets namn som lyser på LED-väggen
    const s = $t('NEONKATTERNA'), w = textW(BIG, s);
    neonText(ctx, s, Math.round((x0 + x1) / 2 - w / 2), 20, farg(Math.floor(t / slag() / 4)), BIG, 1);
    // pixelraster ovanpå
    ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let y = y0; y < y1; y += 2) ctx.fillRect(x0, y, x1 - x0, 1);
  }
  function tileOn(i, j) {
    const b = slagI, L = LAT();
    if (L.dans === 'stilla') return (hash(i, j, Math.floor((t - latStart) / 2)) > 0.6);
    if (L.id === 'rock') return (i + b) % 4 === 0 || (j + b) % 5 === 0;
    if (L.id === 'disco') return (i + j + b) % 2 === 0;
    return Math.abs(((b % 12) - i)) < 2 || Math.abs(((b % 5) - j)) < 1;
  }
  // plattornas toner per färg: kant (mörk), bas, inre (ljusare), glans – räknas en gång per färg
  const TONER = new Map();
  const toner = (c) => { let o = TONER.get(c); if (!o) { const n = hexInt(c); o = { lo: css(mul(n, 0.55)), bas: c, in: css(mix(n, 0xfff8ec, 0.3)), hi: css(mix(n, 0xfff8ec, 0.7)) }; TONER.set(c, o); } return o; };
  function drawGolv(ctx) {
    // dansgolvets plattor: tänd = ljus kärna och glans uppe till vänster, mörk kant nere till höger; släckt = mörkt glas
    const f = FLOOR, w = f.tw - 1, h = f.th - 1;
    for (let j = 0; j < f.rows; j++) for (let i = 0; i < f.cols; i++) {
      const x = f.x0 + i * f.tw, y = f.y0 + j * f.th;
      if (tileOn(i, j)) {
        const T = toner(farg(i + j * 2 + slagI));
        ctx.fillStyle = T.lo; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = T.bas; ctx.fillRect(x, y, w - 1, h - 1);
        ctx.fillStyle = T.in; ctx.fillRect(x + 3, y + 3, w - 7, h - 7);
        ctx.fillStyle = T.hi; ctx.fillRect(x + 1, y + 1, w - 3, 1); ctx.fillRect(x + 1, y + 2, 1, 2);
      } else {
        ctx.fillStyle = '#16111f'; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#231c30'; ctx.fillRect(x, y, w - 1, 1); ctx.fillRect(x, y + 1, 1, h - 2);
        ctx.fillStyle = '#0e0a14'; ctx.fillRect(x + 1, y + h - 1, w - 1, 1);
        ctx.fillStyle = '#3a3048'; ctx.fillRect(x + 2, y + 2, 2, 1);
      }
    }
  }
  function golvReflex(ctx, cx) {
    // reflexerna i det blanka golvet (under figurerna): de fasta neonskyltarna, LED-listen under disken,
    // dansgolvets främsta rad och LED-väggen i scengolvet
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(REFLEX, cx, 0, VW, H, cx, 0, VW, H);
    const led = farg(Math.floor(t * 0.5));
    for (let x = BAR.x0; x < BAR.x1 - 12; x += 20) ctx.drawImage(strimma(hexInt(led), 18, 12, x, 1), x, BAR.fy + 2);
    const f = FLOOR, yb = f.y0 + f.rows * f.th + 3;
    for (let i = 0; i < f.cols; i++) if (tileOn(i, f.rows - 1)) ctx.drawImage(strimma(hexInt(farg(i + (f.rows - 1) * 2 + slagI)), f.tw - 1, 12, i, 1), f.x0 + i * f.tw, yb);
    ctx.globalAlpha = 0.5;
    for (let x = STAGE.x0 + 14; x < STAGE.x1 - 20; x += 24) ctx.drawImage(strimma(hexInt(farg(Math.floor(t / slag() / 4) + (x >> 5))), 20, 8, x, 0.6), x, WALL_Y - 7);
    ctx.restore();
  }
  function golvSken(ctx) {
    const f = FLOOR;
    for (let j = 0; j < f.rows; j++) for (let i = 0; i < f.cols; i++) {
      if (!tileOn(i, j)) continue;
      ctx.globalAlpha = 0.32; ctx.fillStyle = farg(i + j * 2 + slagI); ctx.fillRect(f.x0 + i * f.tw, f.y0 + j * f.th, f.tw - 1, f.th - 1);
    }
    // skenet från baren: LED-listen och flaskorna
    ctx.globalAlpha = 0.5; ctx.fillStyle = farg(Math.floor(t * 0.5)); ctx.fillRect(BAR.x0, BAR.y, BAR.x1 - BAR.x0, 1);
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffd0f0'; ctx.fillRect(BAR.x0 + 2, 28, BAR.x1 - BAR.x0 - 4, 48);
    ctx.globalAlpha = 1;
  }
  function drawKulor(ctx) {
    // två discokulor i riggen (snurrar på takten) och ljusprickarna de kastar över väggarna och golvet
    const K = kulaBilder(), f = Math.floor(t * (LAT().dans === 'stilla' ? 3 : 6)) & 3;
    for (const [kx, ky] of KULOR) {
      ctx.fillStyle = '#8a8e9a'; ctx.fillRect(kx, 13, 1, ky - 19);
      ctx.drawImage(K[f], kx - 7, ky - 7);
    }
  }
  function prickar(ctx, cx) {
    // ljusprickarna (efter mörkret, med 'lighter'): små plustecken som vandrar runt rummet när kulorna snurrar
    const n = 34, v = t * (LAT().dans === 'stilla' ? 0.08 : 0.18);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < n; k++) {
      const a = k * 2.399 + v * (k & 1 ? 1 : -1), r = 0.35 + hash(k, 1, 91) * 0.65;
      const x = Math.round(360 + Math.cos(a) * 300 * r), y = Math.round(118 + Math.sin(a * 1.3 + k) * 92 * r);
      if (x < cx - 2 || x > cx + VW + 2 || y < 12 || y > H - 2) continue;
      const c = k % 5 === 0 ? farg(k) : '#fff8ec';
      ctx.globalAlpha = 0.5; ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
      ctx.globalAlpha = 0.22; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
    }
    ctx.restore();
  }
  function ledSken(ctx) {
    const x0 = STAGE.x0 + 14, x1 = STAGE.x1 - 14;
    ctx.globalAlpha = 0.14; ctx.fillStyle = farg(Math.floor(t / slag() / 4)); ctx.fillRect(x0, 14, x1 - x0, 20);
    ctx.globalAlpha = 0.08; ctx.fillRect(x0, 34, x1 - x0, 32);
    ctx.globalAlpha = 1;
  }
  function drawBar(ctx) {
    // disken (cachad bild), LED-listen under kanten i låtens färg och glasen på disken
    const { x0, top, y } = BAR, B = barSprite(BAR);
    ctx.drawImage(B.c, B.x, B.y);
    ctx.fillStyle = farg(Math.floor(t * 0.5)); ctx.globalAlpha = 0.9; ctx.fillRect(x0 + 1, y, BAR.x1 - x0 - 2, 1); ctx.globalAlpha = 1;
    for (const [dx, k] of [[18, 0], [40, 2], [76, 4], [112, 1], [140, 3]]) glasPa(ctx, x0 + dx, top + 1, DRYCK[k]);
  }
  function glasPa(ctx, x, y, d, lyft = 0) {
    // ett glas med dricka (fot-y = y): högt glas, cocktailglas eller lågt glas
    y -= lyft;
    if (d.glas === 'cocktail') {
      ctx.fillStyle = '#c8d4e8'; ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 3, 1, 2);
      ctx.fillStyle = d.c; ctx.fillRect(x - 2, y - 6, 5, 2); ctx.fillRect(x - 1, y - 4, 3, 1);
      ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x - 3, y - 7, 7, 1);
      if (d.glitter && Math.floor(t * 6 + x) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y - 6, 1, 1); }
    } else if (d.glas === 'lag') {
      ctx.fillStyle = '#c8d4e8'; ctx.fillRect(x - 2, y - 4, 1, 4); ctx.fillRect(x + 2, y - 4, 1, 4); ctx.fillRect(x - 2, y - 1, 5, 1);
      ctx.fillStyle = d.c; ctx.fillRect(x - 1, y - 3, 3, 2); ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x - 1, y - 3, 1, 1);
      ctx.fillStyle = '#ffe14f'; ctx.fillRect(x + 2, y - 5, 2, 1);
    } else {
      ctx.fillStyle = '#c8d4e8'; ctx.fillRect(x - 2, y - 7, 1, 7); ctx.fillRect(x + 2, y - 7, 1, 7); ctx.fillRect(x - 2, y - 1, 5, 1);
      ctx.fillStyle = d.c; ctx.fillRect(x - 1, y - 6, 3, 5); ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x - 1, y - 6, 1, 2);
      if (d.mynta) { ctx.fillStyle = '#4fd86a'; ctx.fillRect(x, y - 8, 2, 1); }
      ctx.fillStyle = '#ff3fa8'; ctx.fillRect(x + 1, y - 10, 1, 4);
      if (d.paraply) { ctx.fillStyle = '#ff3fa8'; ctx.fillRect(x - 3, y - 11, 5, 1); ctx.fillStyle = '#ffe14f'; ctx.fillRect(x - 2, y - 12, 3, 1); }
    }
  }
  // glaset i handen: var handen är beror på hållet och om man skålar (armen uppe, ruta 11)
  function iHanden(ctx, x, y, dir, d, upp) {
    if (dir === 'up') return;                                                   // handen syns inte bakifrån
    const hx = dir === 'left' ? x - 6 : dir === 'right' ? x + 6 : x + 7;
    glasPa(ctx, hx, upp ? y - 27 : y - 12, d);
    if (upp && Math.floor(t * 10) % 2 === 0) { ctx.fillStyle = '#fff8ec'; ctx.fillRect(hx - 1, y - 38, 3, 1); ctx.fillRect(hx, y - 39, 1, 3); }
  }
  function drawPall(ctx, x, y) { ctx.drawImage(pallSprite(), x - 7, y - 14); }
  function drawSoffa(ctx, s) {
    const S = soffSprite(s, SOFFA_Y), bx = (s.x0 + s.x1) >> 1;
    ctx.drawImage(S.c, S.x, S.y);
    ctx.fillStyle = Math.floor(t * 8 + bx) % 3 ? '#ffc040' : '#ff9a30'; ctx.fillRect(bx, SOFFA_Y + 1, 1, 1);
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff0b0'; ctx.fillRect(bx, SOFFA_Y, 1, 1); ctx.globalAlpha = 1;
  }
  function drawStabord(ctx, x, y) {
    ctx.drawImage(stabordSprite(), x - 11, y - 19);
    ctx.fillStyle = farg(Math.floor(x / 40) + slagI); ctx.fillRect(x - 7, y - 16, 15, 1);
    glasPa(ctx, x - 4, y - 17, DRYCK[(x >> 3) % DRYCK.length]); glasPa(ctx, x + 4, y - 17, DRYCK[((x >> 3) + 2) % DRYCK.length]);
  }
  function drawBandet(ctx, d) {
    const L = LAT(), b = slagI, p = puls(), stilla = L.dans === 'stilla';
    const nick = !stilla && p > 0.7 ? 1 : 0;
    if (d.roll === 'trummor') {
      drawPerson(ctx, d.x, d.y - nick, d.look, 'down', (b % 2) ? 10 : 0);
      // trumsetet framför: bastrumman med bandets katt, virvel, pukor och cymbaler
      ctx.fillStyle = '#17151a'; ctx.fillRect(d.x - 9, d.y - 10, 18, 11); ctx.fillStyle = '#e8ecf4'; ctx.fillRect(d.x - 8, d.y - 9, 16, 9);
      ctx.fillStyle = farg(1); ctx.fillRect(d.x - 3, d.y - 7, 7, 4); ctx.fillStyle = '#17151a'; ctx.fillRect(d.x - 3, d.y - 8, 1, 1); ctx.fillRect(d.x + 3, d.y - 8, 1, 1); ctx.fillRect(d.x - 1, d.y - 5, 3, 1);
      for (const [dx, dy] of [[-13, -12], [13, -12]]) { ctx.fillStyle = '#c0303a'; ctx.fillRect(d.x + dx - 3, d.y + dy, 7, 4); ctx.fillStyle = '#e8ecf4'; ctx.fillRect(d.x + dx - 3, d.y + dy, 7, 1); }
      for (const [dx, dy] of [[-18, -22], [18, -24]]) { ctx.fillStyle = '#8a8e9a'; ctx.fillRect(d.x + dx, d.y + dy, 1, 22); const sk = (b % 2 && dx > 0) || (!(b % 2) && dx < 0) ? 1 : 0; ctx.fillStyle = '#e8c050'; ctx.fillRect(d.x + dx - 4, d.y + dy - sk, 9, 1); ctx.fillStyle = '#fff0a0'; ctx.fillRect(d.x + dx - 2, d.y + dy - sk, 4, 1); }
      return;
    }
    if (d.roll === 'sang') {
      const fr = stilla ? (Math.sin(t) > 0 ? 11 : 0) : [0, 11, 0, 10][b % 4];
      // mikrofonstativet
      ctx.fillStyle = '#8a8e9a'; ctx.fillRect(d.x + 5, d.y - 22, 1, 22); ctx.fillRect(d.x + 3, d.y, 5, 1); ctx.fillStyle = '#2a2830'; ctx.fillRect(d.x + 3, d.y - 24, 3, 3);
      drawPerson(ctx, d.x, d.y - (stilla ? 0 : nick), d.look, 'down', fr);
      return;
    }
    if (d.roll === 'klaviatur') {
      drawPerson(ctx, d.x, d.y - nick, d.look, b % 4 === 1 ? 'right' : 'down', 0);
      ctx.fillStyle = '#8a8e9a'; ctx.fillRect(d.x - 8, d.y - 10, 1, 10); ctx.fillRect(d.x + 8, d.y - 10, 1, 10);
      ctx.fillStyle = '#17151a'; ctx.fillRect(d.x - 10, d.y - 14, 21, 5); ctx.fillStyle = '#fff8ec'; ctx.fillRect(d.x - 9, d.y - 12, 19, 2);
      for (let i = 0; i < 19; i += 2) { ctx.fillStyle = '#17151a'; ctx.fillRect(d.x - 9 + i, d.y - 12, 1, 1); }
      ctx.fillStyle = farg(b); ctx.fillRect(d.x - 9, d.y - 14, 2, 1); ctx.fillRect(d.x + 7, d.y - 14, 2, 1);
      return;
    }
    // gitarr och bas: kroppen i en vinkel framför magen, halsen ut åt sidan
    const v = d.roll === 'bas' ? -1 : 1, fr = stilla ? 0 : (b % 2 ? 4 : 0);
    drawPerson(ctx, d.x, d.y - nick, d.look, 'down', fr);
    const gc = d.roll === 'bas' ? '#3ff0ff' : '#ff3b30', yy = d.y - 14 - nick;
    ctx.fillStyle = '#17151a'; ctx.fillRect(d.x - 4, yy - 1, 8, 6); ctx.fillStyle = gc; ctx.fillRect(d.x - 3, yy, 6, 4); ctx.fillStyle = '#fff8ec'; ctx.fillRect(d.x - 1, yy + 1, 2, 2);
    for (let i = 0; i < 11; i++) { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(d.x + v * (4 + i), yy + 1 - Math.round(i * 0.45), 1, 2); }
    ctx.fillStyle = '#c8a050'; ctx.fillRect(d.x + v * 15, yy - 5, 2, 2);
    // förstärkaren bakom
  }
  function drawForstarkare(ctx, x, y) {
    ctx.fillStyle = '#17151a'; ctx.fillRect(x - 7, y - 12, 14, 12); ctx.fillStyle = '#2a2830'; ctx.fillRect(x - 6, y - 9, 12, 8);
    ctx.fillStyle = '#c8a050'; ctx.fillRect(x - 6, y - 11, 12, 1); ctx.fillStyle = farg(2); ctx.fillRect(x + 4, y - 11, 1, 1);
  }
  function drawDansare(ctx, d) {
    const L = LAT(), sek = (slagI + d.fas) % 8, p = puls();
    if (d.skal && t < d.skal) { drawPerson(ctx, d.x, d.y, d.look, 'down', 11); iHanden(ctx, d.x, d.y, 'down', DRYCK[d.fas % DRYCK.length], true); return; }
    if (d.vander && t < d.vander) { const dx = walker.px - d.x; drawPerson(ctx, d.x, d.y, d.look, Math.abs(dx) < 6 ? 'down' : dx < 0 ? 'left' : 'right', 0); return; }
    let fr, dir;
    if (L.dans === 'stilla') { fr = 11; dir = ['down', 'down', 'left', 'down', 'right', 'down', 'down', 'down'][sek]; }   // ballad: mobilljuset upp
    else if (L.dans === 'rock') { fr = [10, 0, 10, 4][sek % 4]; dir = 'down'; }
    else { fr = [0, 11, 0, 10, 0, 11, 10, 10][sek]; dir = sek === 5 ? 'left' : sek === 1 ? 'right' : sek === 6 ? ['down', 'right', 'up', 'left'][Math.floor(t * 8) % 4] : 'down'; }
    const hopp = L.dans !== 'stilla' && p > 0.7 ? (L.dans === 'rock' ? 2 : 1) : 0;
    drawPerson(ctx, d.x, d.y - hopp, d.look, dir, fr);
    if (L.dans === 'stilla' && dir === 'down') { ctx.fillStyle = '#fff8ec'; ctx.fillRect(d.x + 6, d.y - 38, 2, 3); ctx.globalAlpha = 0.25; ctx.fillRect(d.x + 4, d.y - 41, 6, 6); ctx.globalAlpha = 1; }
  }
  function drawVandrare(ctx, v) {
    const gar = v.vila <= 0, fr = gar ? [7, 9, 8, 9][Math.floor(t * 7) % 4] : (v.skal && t < v.skal ? 11 : 7);
    drawPerson(ctx, v.x, v.y, v.look, v.dir, fr);
    if (v.dir !== 'up') glasPa(ctx, v.dir === 'left' ? v.x - 5 : v.dir === 'right' ? v.x + 5 : v.x + 1, (v.skal && t < v.skal) ? v.y - 27 : v.y - 13, DRYCK[v.c]);
  }
  function drawBordgast(ctx, q) {
    const skal = q.skal && t < q.skal;
    drawPerson(ctx, q.x, q.y, q.look, q.vander && t < q.vander ? (walker.px < q.x ? 'left' : 'right') : q.dir, skal ? 11 : (Math.sin(t * 1.3 + q.x) > 0.92 ? 4 : 0));
    if (q.dir !== 'up') iHanden(ctx, q.x, q.y, q.dir, DRYCK[q.c], skal);
  }
  function drawSittande(ctx, q, dir) {
    const sipp = Math.sin(t * 0.7 + q.fas * 3) > 0.85;
    if (q.skal && t < q.skal) { drawPerson(ctx, q.x, q.y, q.look, 'down', 11); iHanden(ctx, q.x, q.y, 'down', DRYCK[(q.c ?? q.k ?? 0) % DRYCK.length], true); return; }
    drawPerson(ctx, q.x, q.y, q.look, dir, sipp && dir === 'down' ? 6 : 5);
    if (dir === 'down' && !sipp) glasPa(ctx, q.x + 6, q.y - 9, DRYCK[q.c ?? 0]);
  }
  function drawJag(ctx) {
    const L = LAT(), sek = slagI % 4, p = puls(), skal = t < skalT;
    let fr = 0, dir = 'down';
    if (skal) fr = 11;
    else if (L.dans === 'stilla') fr = Math.sin(t * 1.2) > 0 ? 11 : 0;
    else { fr = L.dans === 'rock' ? [10, 0, 10, 4][sek] : [0, 11, 0, 10][sek]; dir = sek === 1 && L.dans !== 'rock' ? 'right' : 'down'; }
    const hopp = L.dans !== 'stilla' && p > 0.7 ? 1 : 0;
    drawPerson(ctx, walker.px, walker.py - hopp, A.avatar.look, dir, fr);
    if (dryck && t < dryck.until) iHanden(ctx, walker.px, walker.py - hopp, dir, dryck.d, skal);
  }
  function drawStralar(ctx, cx) {
    // de rörliga strålkastarna i riggen: koner av färgat ljus ner mot dansgolvet + ljusfläckar på golvet
    const L = LAT(), n = 7, stilla = L.dans === 'stilla';
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < n; k++) {
      const hx = STAGE.x0 + 10 + k * ((STAGE.x1 - STAGE.x0 - 20) / (n - 1)), hy = 15;
      const sv = Math.sin(t * (stilla ? 0.35 : 0.9) + k * 1.3), tx = 360 + sv * 120 + (k - 3) * 14, ty = FLOOR.y0 + 30 + Math.cos(t * 0.7 + k) * 26;
      if (tx < cx - 60 || tx > cx + VW + 60) continue;
      const c = farg(k + Math.floor(t / slag() / 4)), bred = 10;
      ctx.globalAlpha = stilla ? 0.07 : 0.1;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(hx - 1, hy); ctx.lineTo(hx + 1, hy); ctx.lineTo(tx + bred, ty); ctx.lineTo(tx - bred, ty); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.22; ctx.fillRect(Math.round(tx - bred), Math.round(ty - 3), bred * 2, 6); ctx.globalAlpha = 0.18; ctx.fillRect(Math.round(tx - bred + 3), Math.round(ty - 5), bred * 2 - 6, 10);
      // själva lampan i riggen
      ctx.globalAlpha = 1; ctx.fillStyle = '#2a2830'; ctx.fillRect(Math.round(hx) - 2, 13, 5, 4); ctx.fillStyle = c; ctx.fillRect(Math.round(hx) - 1, 16, 3, 1);
    }
    ctx.restore();
  }
  function drawDimma(ctx, cx) {
    // rökmaskinens dis som driver över golvet
    for (let k = 0; k < 10; k++) {
      const x = ((k * 97 + t * (6 + k)) % (W + 120)) - 60, y = 96 + (k % 4) * 22 + Math.sin(t * 0.4 + k) * 6;
      if (x < cx - 80 || x > cx + VW + 20) continue;
      ctx.globalAlpha = 0.045; ctx.fillStyle = '#c8b0ff'; ctx.fillRect(Math.round(x), Math.round(y), 70, 10); ctx.fillRect(Math.round(x) + 10, Math.round(y) - 4, 50, 18);
    }
    ctx.globalAlpha = 1;
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(14,8,20,.94)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#ff3fa8'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffe14f');
  }

  // ---------- de som går runt ----------
  function updVandrare(dt) {
    for (const v of VANDRARE) {
      if (v.vander && t < v.vander) { v.dir = walker.px < v.x ? 'left' : 'right'; continue; }
      if (v.vila > 0) { v.vila -= dt; if (v.vila <= 0) { const nn = GRANNAR[v.mal]; v.fran = v.mal; v.mal = nn[(Math.random() * nn.length) | 0]; } continue; }
      const [mx, my] = PUNKTER[v.mal], dx = mx - v.x, dy = my - v.y, d = Math.hypot(dx, dy), s = 24 * dt;
      if (d <= s) { v.x = mx; v.y = my; v.vila = 2 + Math.random() * 5; v.dir = 'down'; if (Math.random() < 0.4) { v.skal = t + 1; prata(v.x, v.y - 40, Math.random() < 0.5 ? $t('Skål! 🥂') : SNACK[(Math.random() * SNACK.length) | 0], 2); } continue; }
      v.x += dx / d * s; v.y += dy / d * s;
      v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
  }
  // ståborden skålar ibland, stamgästerna i baren pratar
  let nastaSkal = 3, nastaPrat = 6;
  function updGaster(dt) {
    nastaSkal -= dt;
    if (nastaSkal <= 0) {
      nastaSkal = 4 + Math.random() * 5;
      const b = (Math.random() * BORD.length) | 0, vid = BORDGASTER.filter((q) => q.bord === b);
      for (const q of vid) q.skal = t + 1.1;
      prata(BORD[b][0], BORD[b][1] - 44, Math.random() < 0.6 ? $t('Skål! 🥂') : $t('Skål för helgen!'), 1.8);
      if (BORD[b][0] > cam.x && BORD[b][0] < cam.x + VW) toner([[1760, 0, 0.06], [2349, 0.04, 0.1]], { type: 'sine', vol: 0.03 });
    }
    nastaPrat -= dt;
    if (nastaPrat <= 0) { nastaPrat = 5 + Math.random() * 6; const q = BARGASTER[(Math.random() * BARGASTER.length) | 0]; prata(q.x, q.y - 40, [$t('Vilket band!'), $t('En till mojito, tack!'), $t('Ska vi dansa sen?'), $t('Jag älskar neonljuset här.')][(Math.random() * 4) | 0], 2.4); }
    for (let i = bubblor.length - 1; i >= 0; i--) if (t > bubblor[i].until) bubblor.splice(i, 1);
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView();
      if (!sitter) walker.update(dt);
      if (walker.path.length && dansar) dansar = false;
      if (!greeted && t > 0.8) { greeted = true; talk.say(VAKT_SAY[0], () => ({ x: 58, y: WALL_Y + 22 - 44 }), 4, { voice: VAKTEN }); }
      // takten: ett nytt slag → musiken, golvet och stroboskopet
      const nu = Math.floor((t - latStart) / slag());
      if (nu !== slagNu) {
        slagNu = nu; slagI = nu;
        if (nu >= SLAG_PER_LAT) { lat = (lat + 1) % LATAR.length; latStart = t; slagNu = 0; slagI = 0; }
        spelaSlag(slagI);
        if (strobo && hojd() && slagI % 2 === 0) stroboT = t;                  // högst en blixt varannat slag (≤ 2 per sekund)
      }
      updVandrare(dt); updGaster(dt);
      if (dryck && t > dryck.until) { dryck = null; toast($t('🥤 Glaset är tomt.')); }
      const k = lockedCam !== null ? 1 : Math.min(1, dt * 6);
      cam.x += (camTarget() - cam.x) * k;
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      const focus = focusSpot();
      drawLedVagg(ctx);
      drawKulor(ctx);
      drawGolv(ctx);
      golvReflex(ctx, cx);
      if (focus?.id === 'dansgolv') { ctx.fillStyle = 'rgba(255,225,79,.22)'; ctx.fillRect(FLOOR.x0, FLOOR.y0, FLOOR.cols * FLOOR.tw, FLOOR.rows * FLOOR.th); }
      const list = [...folkDrawables(A, t)];
      // personalen och bandet
      list.push({ fy: BAR.top + 2, draw: () => { const u = Math.sin(t * 0.4); drawPerson(ctx, 110 + u * 30, BAR.top + 2, MIRA, Math.abs(Math.cos(t * 0.4)) < 0.2 ? 'down' : Math.cos(t * 0.4) > 0 ? 'right' : 'left', Math.abs(Math.cos(t * 0.4)) < 0.2 ? 0 : [1, 3, 2, 3][Math.floor(t * 6) % 4]); } });
      list.push({ fy: BAR.top + 1, draw: () => { const sk = Math.floor(t / 6) % 2 === 0; drawPerson(ctx, 186, BAR.top + 1, LEO, 'down', sk ? (Math.floor(t * 8) % 2 ? 10 : 0) : 0); if (sk) { ctx.fillStyle = '#c0c4d0'; ctx.fillRect(186 + (Math.floor(t * 8) % 2 ? 4 : 6), BAR.top - (Math.floor(t * 8) % 2 ? 37 : 14), 2, 5); } } });
      list.push({ fy: BAR.fy, draw: () => { if (focus?.id === 'bar') { ctx.fillStyle = 'rgba(255,225,79,.25)'; ctx.fillRect(BAR.x0 - 2, BAR.top - 28, BAR.x1 - BAR.x0 + 4, BAR.fy - BAR.top + 30); } drawBar(ctx); } });
      for (const ax of [300, 424]) list.push({ fy: WALL_Y - 4, draw: () => drawForstarkare(ctx, ax, WALL_Y - 4) });
      for (const d of BANDET) list.push({ fy: d.y, draw: () => drawBandet(ctx, d) });
      if (focus?.id === 'band') list.push({ fy: STAGE.front + 7, draw: () => { ctx.fillStyle = 'rgba(255,225,79,.18)'; ctx.fillRect(STAGE.x0, 14, STAGE.x1 - STAGE.x0, STAGE.front - 8); } });
      PALLAR.forEach((x, k) => list.push({ fy: PALL_Y - 0.5, draw: () => { drawPall(ctx, x, PALL_Y); if (focus?.id === 'pall' + k) { ctx.fillStyle = 'rgba(255,225,79,.4)'; ctx.fillRect(x - 5, PALL_Y - 12, 11, 4); } } }));
      for (const q of BARGASTER) list.push({ fy: q.y, draw: () => drawSittande(ctx, q, 'up') });
      for (const s of SOFFOR) list.push({ fy: SOFFA_Y - 0.5, draw: () => drawSoffa(ctx, s) });
      for (const q of SOFFGASTER) list.push({ fy: q.y, draw: () => drawSittande(ctx, q, 'down') });
      for (const [x, y] of BORD) list.push({ fy: y, draw: () => drawStabord(ctx, x, y) });
      for (const q of BORDGASTER) list.push({ fy: q.y, draw: () => drawBordgast(ctx, q) });
      for (const d of DANSARE) list.push({ fy: d.y, draw: () => drawDansare(ctx, d) });
      for (const v of VANDRARE) list.push({ fy: v.y, draw: () => drawVandrare(ctx, v) });
      list.push({ fy: WALL_Y + 22, draw: () => drawPerson(ctx, 58, WALL_Y + 22, VAKTEN, 'right', 0) });
      // en själv: sittande, dansande eller gående (med glaset)
      if (sitter) list.push({ fy: sitter.y + 0.1, draw: () => { drawPerson(ctx, sitter.x, sitter.y, A.avatar.look, sitter.dir, 5); if (dryck && sitter.dir === 'down') glasPa(ctx, sitter.x + 6, sitter.y - 9, dryck.d); } });
      else if (dansar && !walker.path.length) list.push({ fy: walker.py, draw: () => drawJag(ctx) });
      else { const me = selfDrawable(A, walker, t); list.push({ fy: me.fy ?? walker.py, draw: () => { me.draw(ctx); if (dryck && t < dryck.until) iHanden(ctx, walker.px, walker.py, walker.dir, dryck.d, t < skalT); } }); }
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      drawDimma(ctx, cx);
      // mörkret: allt utom ljuset dämpas lite, sedan lyser strålkastarna ovanpå
      ctx.fillStyle = 'rgba(6,2,16,.46)'; ctx.fillRect(cx, 0, VW, H);
      // det som lyser lyser genom mörkret: dansgolvet, LED-väggen, neonskyltarna, ljusen i baren
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      golvSken(ctx); ledSken(ctx);
      ctx.restore();
      drawSkyltar(ctx);
      drawStralar(ctx, cx);
      prickar(ctx, cx);
      // stroboskopet: en kort, dämpad blixt (högst två i sekunden, kan stängas av hos bandet)
      if (strobo && t - stroboT < 0.06) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(cx, 0, VW, H); }
      for (const b of bubblor) sayBubble(ctx, b.x, b.y, b.s, { voice: false, x0: cx, x1: cx + VW });
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      // gästerna först (stamgästerna sitter framför baren, dansarna står på dansgolvet)
      const q = gastAt(x, y);
      const s = q ? null : spotAt(x, y);
      if (q) { resUpp(); dansar = false; const p = nara(q); if (!p) { tilltala(q); return; } walker.walkTo(p[0], p[1], () => tilltala(q)); return; }
      if (s) { if (s.id === 'dansgolv' && dansar) return; if (sitter && sitter.id === s.id) return; resUpp(); walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) { resUpp(); dansar = false; walker.walkTo(x, y); }
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); dansar = false; sitter = null; },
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
      teleport: (x, y) => { sitter = null; walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
      state: () => ({ dansar, sitter: sitter?.id || null, dryck: dryck?.d.id || null, lat: LATAR[lat].id, strobo, gaster: allaGaster().length }),
      kop: (id) => kop(id), onska: (i) => onska(i), strobo: (on) => setStrobo(on),
      gast: (i) => { const q = allaGaster()[i]; return q ? { x: Math.round(q.x - cam.x), y: Math.round(q.y - 14), typ: q.typ } : null; },
      tid: (s) => { t += s; },
      blixt: () => t - stroboT < 0.06,
    },
  };
}
