// DISCOT – discokväll i Musikpaviljongen i parken, kl 19–23 (spelarönskemål 18 dec: «a club: music
// club or disco night»). På dagen spelar musikkåren i paviljongen; på kvällen hängs sammetsdraperier
// upp, DJ:n ställer fram sitt bord och dansgolvet lyser.
//
// 480 px bred, kameran följer figuren. Från vänster: öppningen UT mot den mörka parken, högtalaren,
// DJ-bordet med DJ Disco-Dani under DISCO-skylten och discokulan i taket, den andra högtalaren och
// SAFTBAREN med Sonja till höger. I mitten DANSGOLVET (8 × 4 lysande plattor) där parkens folk dansar.
//
// Klicka på dansgolvet → figuren dansar. DANSBATTLE (DJ:n eller knappen på dansgolvet) är en
// härma-spel: DJ:n visar en följd danssteg (⬅️ 🙌 🔄 ➡️), du gör samma följd, och den blir ett steg
// längre för varje runda. Rekordet sparas i g.disco.best; första battlen varje dag ger 10 kr per runda
// (högst 150), glädje en gång om dagen och vid 7 rundor meriten Discostjärna. Saftbaren ger energi.
//
// _debug-API för tools/disco-test.mjs.
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { toast, openModal, closeModal } from '../core/ui.js';
import { play, toner } from '../core/sound.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech } from './walkable.js';
import { $t } from '../core/i18n.js';

const W = 480, H = 216, WALL_Y = 72;
const DOOR = { x0: 16, x1: 52 };
const FLOOR = { x0: 152, y0: 100, cols: 8, rows: 4, tw: 22, th: 12 };   // dansgolvet: x 152–328, y 100–148
const DJ = { x: 212, y: 64, w: 56, h: 22 };                              // DJ-bordet (framkant y 86)
const SPEAKERS = [168, 312];
const BAR = { x: 388, y: 84, w: 80, h: 24 };                             // saftbarens disk
const BALL = { x: 240, y: 26 };
const BEAT = 0.5;                                                         // 120 slag i minuten
const MERIT_RUNDOR = 7;
const PRIS_RUNDA = 10, PRIS_MAX = 150;
const OPEN = [19, 23];
const BORD = [[92, 178], [392, 182], [240, 196]];                     // runda småbord med pallar (fot-y)

const BASE = { skin: '#eec3a0', style: 'short', hair: '#3b2619', beard: false, glasses: false, phones: false, bag: null, blush: false, hat: null, top: 'tee', shirt: '#f4f1ea', accent: '#f4f1ea', bottom: 'jeans', pants: '#3f5f8f', shoes: '#1c1c1c', cap: '#d9433b', build: 5 };
const look = (o) => ({ ...BASE, ...o });
const DANI = look({ skin: '#8a5a3a', style: 'buzz', hair: '#1d1714', phones: true, glasses: 'sun', top: 'hoodie', shirt: '#7a3ad1', accent: '#ff4fa3', bottom: 'joggers', pants: '#1d1d22' });
const SONJA = look({ skin: '#f6d7bf', style: 'ponytail', hair: '#d0702a', top: 'tee', shirt: '#46c8b0', bottom: 'jeans', blush: true, build: 4 });
const DANSARE = [
  { x: 178, y: 118, fas: 0, look: look({ skin: '#f6d7bf', style: 'long', hair: '#ecd489', top: 'tee', shirt: '#ff4fa3', bottom: 'skirt', pants: '#2b2b30', build: 4 }) },
  { x: 304, y: 120, fas: 1, look: look({ skin: '#c68a5c', style: 'messy', hair: '#1d1714', top: 'hoodie', shirt: '#4fd8ff', bottom: 'joggers', pants: '#2d3a5c' }) },
  { x: 204, y: 144, fas: 2, look: look({ skin: '#744a2d', style: 'bun', hair: '#1d1714', top: 'tee', shirt: '#ffe14f', bottom: 'leggings', pants: '#7a3ad1', build: 4 }) },
  { x: 282, y: 146, fas: 3, look: look({ skin: '#eec3a0', style: 'side', hair: '#a8743e', top: 'jacket', shirt: '#2f8f46', accent: '#ffe14f', bottom: 'pants', pants: '#3a2a1a' }) },
];
const LJUS = ['#ff4fa3', '#4fd8ff', '#ffe14f', '#7cff6b', '#b06bff'];
const STEG = [
  { k: 'v', ikon: '⬅️', hz: 392 },
  { k: 'u', ikon: '🙌', hz: 523 },
  { k: 's', ikon: '🔄', hz: 659 },
  { k: 'h', ikon: '➡️', hz: 784 },
];
const DRYCK = [
  { id: 'saft', namn: $t('🧃 Jordgubbssaft'), pris: 15, energi: 6, mat: 2 },
  { id: 'smoothie', namn: $t('🥤 Mangosmoothie'), pris: 25, energi: 10, mat: 8 },
  { id: 'glitter', namn: $t('✨ Glitterläsk'), pris: 20, energi: 8, mat: 0, glad: 1 },
];
const DANI_SAY = [
  $t('Välkommen till discot! 🪩 Ställ dig på dansgolvet och kör!'),
  $t('Våga en dansbattle mot mig! Jag visar stegen – du gör likadant.'),
  $t('Sju rundor i battlen och du är en riktig Discostjärna. ⭐'),
  $t('Nästa låt är en önskelåt … från mig själv. 😎'),
  $t('Törstig? Sonja i saftbaren har de bästa smoothiesarna i stan.'),
];

// ================= bakgrunden =================
let BG = null;
function paintBg() {
  const P = new Pix(W, H);
  // draperierna: mörklila sammet i veck
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    const v = (x % 14) / 14, fold = 0.75 + 0.35 * Math.sin(v * Math.PI);
    let c = mul(0x3a1a52, fold);
    c = mix(c, 0x000000, (bayer(x, y) - 0.5) * 0.06);
    P.px(x, y, c);
  }
  // paviljongens tak: röd plåthuv med vit list
  P.rect(0, 0, W, 8, 0x5a1a14); P.hl(0, 8, W, 0xa4402c); P.hl(0, 9, W, 0xf4f1ea); P.hl(0, 10, W, 0x6a5a4e);
  // vita stolpar
  for (const sx of [6, 120, 356, 470]) { P.rect(sx - 3, 10, 6, WALL_Y - 10, 0xe8e3d6); P.vl(sx - 3, 10, WALL_Y - 10, 0xfff8ec); P.vl(sx + 2, 10, WALL_Y - 10, 0xa8a090); }
  // öppningen UT: parken i kvällsmörker med stjärnor och en parklykta
  for (let y = 12; y < WALL_Y; y++) for (let x = DOOR.x0; x < DOOR.x1; x++) P.px(x, y, mix(0x10183a, 0x1e3050, (y - 12) / 60));
  for (let i = 0; i < 9; i++) P.px(DOOR.x0 + 2 + ((hash(i, 2, 5) * (DOOR.x1 - DOOR.x0 - 4)) | 0), 14 + ((hash(i, 7, 3) * 30) | 0), 0xfff8ec, 0.8);
  for (let x = DOOR.x0; x < DOOR.x1; x++) for (let y = WALL_Y - 10; y < WALL_Y; y++) P.px(x, y, mix(0x1a3a22, 0x24502c, hash(x >> 1, y >> 1, 9) * 0.5));
  P.vl(DOOR.x0 + 26, 34, WALL_Y - 34, 0x2a2a34); P.rect(DOOR.x0 + 24, 31, 5, 4, 0xffe6a8); P.ell(DOOR.x0 + 26, 33, 8, 6, 0xffc870, 0.18, 3);
  P.box(DOOR.x0 - 1, 11, DOOR.x1 - DOOR.x0 + 2, WALL_Y - 11, 0x1a0a24);
  P.rect(DOOR.x0 + 7, 16, 22, 9, 0x1d2b1f); text(P, SMALL, $t('UT'), DOOR.x0 + 13, 18, 0x6fe08a);
  // DISCO-skylten ovanför DJ-bordet
  bigSign(P, $t('DISCO'), DJ.x + DJ.w / 2, 14, 0x1a0a24, 0xff4fa3, 0xffc0e0);
  bigSign(P, $t('SAFTBAR'), BAR.x + BAR.w / 2, 24, 0x1a0a24, 0x46c8b0, 0xc8fff0);
  // golvet: paviljongens trägolv i varma plankor
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const row = ((y - WALL_Y) / 7) | 0, off = (hash(row, 1, 7) * 40) | 0, pin = (x + off) % 40;
    let c = mul(0x6a4428, 0.9 + hash(((x + off) / 40) | 0, row, 9) * 0.12);
    if ((y - WALL_Y) % 7 === 6) c = mul(c, 0.72); else if (pin === 0) c = mul(c, 0.8);
    P.px(x, y, c);
  }
  for (let i = 0; i < 5; i++) P.darken(0, WALL_Y + i, W, 1, 0.7 + i * 0.06);
  // dansgolvets ram (plattorna ritas levande)
  const f = FLOOR, fw = f.cols * f.tw, fh = f.rows * f.th;
  P.rect(f.x0 - 3, f.y0 - 3, fw + 6, fh + 6, 0x1a0a24); P.box(f.x0 - 3, f.y0 - 3, fw + 6, fh + 6, 0xc0c4d0); P.hl(f.x0 - 2, f.y0 - 2, fw + 4, 0xfff8ec);
  // saftbarens hylla med flaskor på väggen
  P.rect(BAR.x + 4, 46, BAR.w - 8, 3, 0xc89a60); P.hl(BAR.x + 4, 46, BAR.w - 8, 0xe8c080); P.hl(BAR.x + 4, 49, BAR.w - 8, 0x5a3a20);
  for (let i = 0; i < 9; i++) { const bx = BAR.x + 8 + i * 8, col = [0xff4fa3, 0xffe14f, 0x7cff6b, 0x4fd8ff, 0xff9d0e][i % 5]; P.rect(bx, 38, 4, 8, col); P.rect(bx + 1, 35, 2, 3, mul(col, 0.7)); P.px(bx, 39, 0xfff8ec, 0.6); }
  P.box(0, 0, W, H, 0x0e0d12);
  return P.flush();
}
function bigSign(P, lbl, cx, y, board, trim, neon) {
  const tw = textW(BIG, lbl), w = tw + 16, x0 = Math.round(cx - w / 2), h = 13;
  P.ell(cx, y + h / 2, w * 0.7, h, trim, 0.18, 4);
  P.rect(x0, y, w, h, board); P.box(x0, y, w, h, trim);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(P, BIG, lbl, x0 + 8 + dx, y + 3 + dy, trim, 0.35);
  text(P, BIG, lbl, x0 + 8, y + 3, neon);
}

// ================= scenen =================
export function makeDisco(A) {
  const g = A.game;
  if (!BG) BG = paintBg();
  if (!g.disco || typeof g.disco !== 'object') g.disco = { best: 0, dag: 0 };
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  walker.setObstacles([
    [DJ.x - 2, DJ.y + 6, DJ.x + DJ.w + 2, DJ.y + DJ.h],
    ...SPEAKERS.map((x) => [x - 10, WALL_Y - 4, x + 10, WALL_Y + 10]),
    [BAR.x, BAR.y, BAR.x + BAR.w, BAR.y + BAR.h],
    ...DANSARE.map((d) => [d.x - 6, d.y - 4, d.x + 6, d.y + 2]),
    ...BORD.map(([x, y]) => [x - 18, y - 8, x + 18, y + 2]),
  ]);
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, lockedCam = null, sayIdx = 0, greeted = false;
  let dansar = false, steg = null, tema = 0, battle = null;
  const talk = createSpeech();
  const dSay = (s, secs = 4) => talk.say(s, () => ({ x: DJ.x + DJ.w / 2, y: DJ.y - 26 }), secs, { voice: DANI });
  const sSay = (s, secs = 3) => talk.say(s, () => ({ x: BAR.x + 40, y: BAR.y - 34 }), secs, { voice: SONJA });
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };
  const floorMid = [FLOOR.x0 + (FLOOR.cols * FLOOR.tw) / 2, FLOOR.y0 + (FLOOR.rows * FLOOR.th) / 2 + 2];

  const stangt = () => { const h = g.min / 60; return h >= OPEN[1] || h < OPEN[0]; };
  function kollaStangt() {
    if (!stangt()) return false;
    closeModal(); dansar = false;
    toast($t('🪩 Discot stänger för i kväll – DJ:n packar ihop. Välkommen tillbaka i morgon kl 19!'), 'good');
    setTimeout(() => { if (A.sceneName === 'disco') { play('door'); A.go('city'); } }, 900);
    return true;
  }

  // ---------- dansbattlen ----------
  function openBattle() {
    dansar = true; walker.stop();
    battle = { runda: 0, seq: [], pos: 0, visar: true };
    const best = () => g.disco.best | 0;
    const html = `<div style="text-align:center">
      <p style="margin:0 0 6px;font-size:var(--f2)" data-db-info>${$t('Titta på DJ:n och gör samma steg!')}</p>
      <div data-db-show style="font-size:44px;line-height:64px;height:64px">🪩</div>
      <p style="margin:4px 0 10px" data-db-runda></p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${STEG.map((s) => `<button class="btn" data-mv="${s.k}" style="font-size:28px;padding:10px 0">${s.ikon}</button>`).join('')}</div>
      <p style="margin:10px 0 0;opacity:.8">${$t`Ditt rekord: ${best()} rundor`} · ${$t`${MERIT_RUNDOR} rundor = ⭐ Discostjärna`}</p></div>`;
    const dlg = openModal($t('🪩 Dansbattle'), html, [{ label: $t('Sluta dansa'), onClick: () => { closeModal(); } }]);
    const $ = (s) => dlg.querySelector(s);
    const knappar = [...dlg.querySelectorAll('[data-mv]')];
    const lever = () => dlg.isConnected && battle;
    const lås = (on) => knappar.forEach((b) => { b.disabled = on; });
    const visaRunda = () => { $('[data-db-runda]').textContent = $t`Runda ${battle.runda + 1} · ${battle.seq.length} steg`; };
    const lys = (k) => { knappar.forEach((b) => { b.style.outline = b.dataset.mv === k ? '3px solid #ffe14f' : ''; }); };
    function nyRunda() {
      if (!lever()) return;
      battle.seq.push(STEG[(Math.random() * 4) | 0].k);
      if (battle.seq.length === 1) battle.seq.push(STEG[(Math.random() * 4) | 0].k, STEG[(Math.random() * 4) | 0].k);
      battle.pos = 0; battle.visar = true; lås(true); visaRunda();
      $('[data-db-info]').textContent = $t('Titta på DJ:n …');
      const fart = Math.max(0.38, 0.62 - battle.runda * 0.03);
      battle.seq.forEach((k, i) => setTimeout(() => {
        if (!lever()) return;
        const s = STEG.find((q) => q.k === k);
        $('[data-db-show]').textContent = s.ikon; lys(k); djSteg = { k, until: t + fart * 0.85 };
        toner([[s.hz, 0, 0.16]], { type: 'square', vol: 0.06 });
        setTimeout(() => { if (lever()) { lys(null); $('[data-db-show]').textContent = '·'; } }, fart * 800);
      }, (i * fart + 0.5) * 1000));
      setTimeout(() => {
        if (!lever()) return;
        battle.visar = false; lås(false); lys(null);
        $('[data-db-show]').textContent = '👉'; $('[data-db-info]').textContent = $t('Din tur – gör samma steg!');
      }, (battle.seq.length * fart + 0.6) * 1000);
    }
    function trampa(k) {
      if (!lever() || battle.visar) return;
      const s = STEG.find((q) => q.k === k);
      steg = { k, until: t + 0.45 };
      $('[data-db-show]').textContent = s.ikon;
      if (k !== battle.seq[battle.pos]) { slut(); return; }
      toner([[s.hz, 0, 0.14]], { type: 'triangle', vol: 0.1 });
      battle.pos++;
      if (battle.pos >= battle.seq.length) {
        battle.runda++; battle.visar = true; lås(true);
        play('ok'); $('[data-db-info]').textContent = $t`✓ Runda ${battle.runda} klar!`;
        setTimeout(nyRunda, 900);
      }
    }
    function slut() {
      play('miss'); lås(true); battle.visar = true;
      const r = battle.runda;
      const res = belona(r);
      $('[data-db-show]').textContent = r >= MERIT_RUNDOR ? '⭐' : r >= 3 ? '🕺' : '😅';
      $('[data-db-info]').innerHTML = `${$t`Fel steg! Du klarade ${r} rundor.`}${res.rekord ? `<br>${$t('🏆 Nytt rekord!')}` : ''}${res.pris ? `<br>${$t`💰 +${res.pris} kr i prispengar`}` : ''}${res.merit ? `<br>${$t('⭐ Du är en Discostjärna!')}` : ''}`;
      const foot = dlg.querySelector('.dlg-foot');
      foot.innerHTML = '';
      const igen = document.createElement('button'); igen.className = 'btn btn-go'; igen.textContent = $t('🔁 En gång till'); igen.onclick = () => { closeModal(); if (!kollaStangt()) openBattle(); };
      const klar = document.createElement('button'); klar.className = 'btn'; klar.textContent = $t('Klar'); klar.onclick = () => { closeModal(); kollaStangt(); };
      foot.append(klar, igen);
      battle = null;
    }
    knappar.forEach((b) => (b.onclick = () => trampa(b.dataset.mv)));
    dlg._db = { trampa, seq: () => battle?.seq.slice() || null, visar: () => !!battle?.visar, runda: () => battle?.runda ?? null };
    debugDlg = dlg;
    setTimeout(nyRunda, 300);
  }
  function belona(r) {
    const out = { rekord: false, pris: 0, merit: false };
    g.passTime?.(15);
    g.energy = Math.max(0, (g.energy || 0) - 3);
    if (r > (g.disco.best | 0)) { out.rekord = r > 0; g.disco.best = Math.min(99, r); }
    if (r > 0 && g.disco.dag !== g.day) { g.disco.dag = g.day; out.pris = Math.min(PRIS_MAX, r * PRIS_RUNDA); g.money += out.pris; g.earned = (g.earned || 0) + out.pris; }
    if (r >= 2) g.glad?.(r >= 5 ? 3 : 2, $t('Dansbattle på discot'), 'discobattle', 3);
    if (r >= MERIT_RUNDOR && !(g.meriter || []).some((m) => m.typ === 'disco')) { g.merit?.('disco', 1); out.merit = true; play('fanfare'); }
    else if (out.rekord) play('disco');
    g.save();
    return out;
  }
  let djSteg = null, debugDlg = null;

  // ---------- saftbaren ----------
  function openBar() {
    const rows = DRYCK.map((d) => `<button class="btn" data-dryck="${d.id}" style="display:flex;justify-content:space-between;width:100%;margin:0 0 6px" ${g.money < d.pris ? 'disabled' : ''}><span>${d.namn}</span><span>${d.pris} kr · +${d.energi} ⚡</span></button>`).join('');
    const dlg = openModal($t('🥤 Saftbaren'), `<p style="margin-top:0">${$t('Sonja blandar – allt är alkoholfritt och kallt.')}</p>${rows}`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-dryck]').forEach((b) => (b.onclick = () => kop(b.dataset.dryck)));
  }
  function kop(id) {
    const d = DRYCK.find((q) => q.id === id);
    if (!d || g.money < d.pris) { toast($t('Du har inte råd med det.'), 'bad'); return false; }
    g.money -= d.pris;
    g.energy = Math.min(100, (g.energy || 0) + d.energi);
    g.hunger = Math.min(100, (g.hunger || 0) + d.mat);
    const h = d.glad ? g.glad?.(d.glad, $t('Glitterläsk på discot'), 'discodricka', 1) || 0 : 0;
    g.passTime?.(5); g.save(); play('coin'); closeModal();
    toast(`${d.namn} · +${d.energi} ⚡` + (h ? ` +${h} 😊` : ''), 'good');
    sSay($t('Skål – och dansa vidare! 🥤'), 2.5);
    kollaStangt();
    return true;
  }

  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 12, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.go('city'); } },
    { id: 'dj', r: [DJ.x, DJ.y - 30, DJ.x + DJ.w, DJ.y + DJ.h], go: [DJ.x + DJ.w / 2, DJ.y + DJ.h + 8], label: $t('DJ DISCO-DANI · DANSBATTLE'), act: () => { play('click'); dSay(DANI_SAY[sayIdx++ % DANI_SAY.length], 3); openBattle(); } },
    { id: 'dansgolv', r: [FLOOR.x0, FLOOR.y0, FLOOR.x0 + FLOOR.cols * FLOOR.tw, FLOOR.y0 + FLOOR.rows * FLOOR.th], go: floorMid, label: $t('DANSGOLVET'), act: () => dansa() },
    ...SPEAKERS.map((x, i) => ({ id: 'hogtalare' + i, r: [x - 10, WALL_Y - 30, x + 10, WALL_Y + 8], go: [x, WALL_Y + 18], label: $t('HÖGTALAREN · BYT LJUS'), act: () => { tema = (tema + 1) % 3; play('disco'); toast($t('🪩 DJ:n byter ljusshow!'), 'good'); } })),
    { id: 'bar', r: [BAR.x, BAR.y - 34, BAR.x + BAR.w, BAR.y + BAR.h], go: [BAR.x + BAR.w / 2, BAR.y + BAR.h + 8], label: $t('SAFTBAREN'), act: () => { play('click'); sSay($t('Hej! Vad vill du ha? 🥤'), 2); openBar(); } },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length || dansar) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };
  function dansa() {
    dansar = true; walker.stop();
    const h = g.glad?.(1, $t('Dansade på discot'), 'discodans', 1) || 0;
    if (!h) toast($t('🕺 Du dansar! Klicka på DJ:n för en dansbattle.'), 'good');
  }

  // ---------- ritning ----------
  const beat = () => Math.floor(t / BEAT);
  const puls = () => 1 - ((t % BEAT) / BEAT);
  function tileOn(i, j) {
    const b = beat();
    if (tema === 0) return (i + j + b) % 2 === 0;
    if (tema === 1) return Math.abs(((b % 8) - i)) < 2 || Math.abs(((b % 8) - (7 - i))) < 1;
    return hash(i, j, b) > 0.55;
  }
  function drawFloor(ctx) {
    const f = FLOOR, b = beat();
    for (let j = 0; j < f.rows; j++) for (let i = 0; i < f.cols; i++) {
      const x = f.x0 + i * f.tw, y = f.y0 + j * f.th, on = tileOn(i, j);
      const c = LJUS[(i + j * 2 + b + tema) % LJUS.length];
      ctx.fillStyle = on ? c : '#2a2238'; ctx.fillRect(x, y, f.tw - 1, f.th - 1);
      ctx.fillStyle = on ? 'rgba(255,248,236,.55)' : 'rgba(255,255,255,.07)'; ctx.fillRect(x, y, f.tw - 1, 1);
      ctx.fillStyle = 'rgba(14,8,20,.5)'; ctx.fillRect(x, y + f.th - 2, f.tw - 1, 1);
    }
  }
  function drawBall(ctx) {
    const { x, y } = BALL;
    ctx.fillStyle = '#c0c4d0'; ctx.fillRect(x, 10, 1, y - 18);
    for (let j = -7; j <= 7; j++) {
      const w = Math.round(Math.sqrt(49 - j * j));
      for (let i = -w; i <= w; i++) {
        const k = (((i + Math.floor(t * 6)) >> 1) + (j >> 1)) & 3;
        ctx.fillStyle = ['#e8ecf4', '#a8b0c0', '#fff8ec', '#7a8294'][k];
        if (i < -w + 2 || j > 4) ctx.fillStyle = '#6a7080';
        ctx.fillRect(x + i, y + j, 1, 1);
      }
    }
    if (Math.floor(t * 4) % 3 === 0) { ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - 3, y - 4, 2, 2); }
  }
  function drawSpots(ctx, cx) {
    // ljusfläckarna från discokulan sveper över draperierna och golvet
    for (let k = 0; k < 16; k++) {
      const a = t * 0.6 + k * 0.39, r = 50 + (k % 4) * 46;
      const x = Math.round(BALL.x + Math.cos(a) * r * 1.4), y = Math.round(BALL.y + 40 + Math.sin(a * 1.3) * 22 + (k % 3) * 34);
      if (x < cx - 4 || x > cx + VW + 4 || y < 12 || y > H - 4) continue;
      ctx.fillStyle = LJUS[(k + tema) % LJUS.length]; ctx.globalAlpha = 0.45; ctx.fillRect(x, y, 3, 2); ctx.globalAlpha = 0.2; ctx.fillRect(x - 1, y - 1, 5, 4); ctx.globalAlpha = 1;
    }
  }
  function drawLights(ctx) {
    // ljusslingan under taklisten
    for (let x = 8; x < W - 4; x += 10) {
      const k = ((x / 10) | 0) + beat();
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(x, 11 + ((x / 10) % 2), 1, 2);
      ctx.fillStyle = LJUS[k % LJUS.length]; ctx.globalAlpha = k % 2 ? 1 : 0.45; ctx.fillRect(x - 1, 13 + ((x / 10) % 2), 3, 2); ctx.globalAlpha = 1;
    }
  }
  function drawSpeaker(ctx, x) {
    const p = puls(), bump = p > 0.75 ? 1 : 0;
    const y0 = WALL_Y - 30;
    ctx.fillStyle = 'rgba(10,6,14,.35)'; ctx.fillRect(x - 10, WALL_Y + 8, 20, 2);
    ctx.fillStyle = '#17151a'; ctx.fillRect(x - 10, y0, 20, 38);
    ctx.fillStyle = '#2a2830'; ctx.fillRect(x - 9, y0 + 1, 18, 1); ctx.fillRect(x - 10, y0, 1, 38);
    ctx.fillStyle = '#3a3842'; ctx.fillRect(x - 3, y0 + 4, 6, 6); ctx.fillStyle = '#0e0d12'; ctx.fillRect(x - 1, y0 + 6, 2, 2);
    const r = 6 + bump;
    for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); ctx.fillStyle = Math.abs(j) > r - 2 ? '#3a3842' : '#24222a'; ctx.fillRect(x - w, y0 + 22 + j, w * 2, 1); }
    ctx.fillStyle = '#4a4852'; ctx.fillRect(x - 2, y0 + 20, 4, 4);
    ctx.fillStyle = LJUS[(beat() + (x > 240 ? 2 : 0)) % LJUS.length]; ctx.fillRect(x - 8, y0 + 35, 2, 1);
  }
  function drawDJ(ctx) {
    const b = beat(), mv = djSteg && t < djSteg.until ? djSteg : null;
    const dir = mv?.k === 'v' ? 'left' : mv?.k === 'h' ? 'right' : mv?.k === 's' ? ['down', 'right', 'up', 'left'][Math.floor(t * 10) % 4] : 'down';
    const fr = mv ? (mv.k === 'u' ? 10 : 11) : (b % 4 === 0 ? 11 : b % 4 === 2 ? 0 : (Math.sin(t * 1.7) > 0.93 ? 4 : 0));
    drawPerson(ctx, DJ.x + DJ.w / 2, DJ.y + 12 - (puls() > 0.8 && !mv ? 1 : 0), DANI, dir, fr);
    // bordet: svart med rosa neonkant, två skivspelare och mixern
    ctx.fillStyle = '#17151a'; ctx.fillRect(DJ.x, DJ.y + 6, DJ.w, DJ.h - 6);
    ctx.fillStyle = '#ff4fa3'; ctx.fillRect(DJ.x, DJ.y + 6, DJ.w, 1); ctx.fillRect(DJ.x, DJ.y + DJ.h - 1, DJ.w, 1);
    ctx.fillStyle = '#2a2830'; ctx.fillRect(DJ.x + 2, DJ.y + 9, DJ.w - 4, DJ.h - 12);
    for (const sx of [DJ.x + 10, DJ.x + DJ.w - 10]) {
      ctx.fillStyle = '#0e0d12'; ctx.fillRect(sx - 6, DJ.y + 2, 12, 5); ctx.fillStyle = '#3a3842'; ctx.fillRect(sx - 5, DJ.y + 3, 10, 3);
      ctx.fillStyle = '#ff4fa3'; ctx.fillRect(sx - 1 + (Math.floor(t * 8) % 3) - 1, DJ.y + 4, 2, 1);
    }
    ctx.fillStyle = '#4a4852'; ctx.fillRect(DJ.x + 23, DJ.y + 3, 10, 4);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = LJUS[(i + b) % LJUS.length]; ctx.fillRect(DJ.x + 24 + i * 2, DJ.y + 4, 1, 1 + ((b + i) % 2)); }
    // lysande DJ-bokstäverna på framsidan
    ctxText(ctx, SMALL, 'DJ', DJ.x + DJ.w / 2 - 4, DJ.y + 12, LJUS[b % LJUS.length]);
  }
  function drawBar(ctx) {
    drawPerson(ctx, BAR.x + 40, BAR.y + 8, SONJA, 'down', Math.sin(t * 1.3) > 0.94 ? 4 : 0);
    ctx.fillStyle = '#1a2a2a'; ctx.fillRect(BAR.x, BAR.y + 4, BAR.w, BAR.h - 4);
    ctx.fillStyle = '#46c8b0'; ctx.fillRect(BAR.x, BAR.y + 4, BAR.w, 2);
    ctx.fillStyle = '#24403c'; ctx.fillRect(BAR.x + 2, BAR.y + 10, BAR.w - 4, BAR.h - 13);
    for (let x = BAR.x + 6; x < BAR.x + BAR.w - 4; x += 12) { ctx.fillStyle = LJUS[((x / 12) | 0) % LJUS.length]; ctx.fillRect(x, BAR.y + 16, 6, 2); }
    // glasen på disken
    const gl = [['#ff4fa3', 10], ['#ffe14f', 22], ['#7cff6b', 58], ['#4fd8ff', 68]];
    for (const [c, dx] of gl) { ctx.fillStyle = '#e8ecf4'; ctx.fillRect(BAR.x + dx, BAR.y - 2, 5, 6); ctx.fillStyle = c; ctx.fillRect(BAR.x + dx + 1, BAR.y, 3, 3); ctx.fillStyle = '#fff8ec'; ctx.fillRect(BAR.x + dx + 3, BAR.y - 5, 1, 4); }
  }
  function drawDansare(ctx, d) {
    const b = beat() + d.fas, sek = b % 8;
    const fr = [0, 11, 0, 10, 0, 11, 10, 10][sek];
    const dir = sek === 5 ? 'left' : sek === 1 ? 'right' : sek === 6 ? ['down', 'right', 'up', 'left'][Math.floor(t * 8) % 4] : 'down';
    const hopp = puls() > 0.7 ? 1 : 0;
    ctx.fillStyle = 'rgba(10,6,14,.3)'; ctx.fillRect(d.x - 5, d.y - 1, 10, 2);
    drawPerson(ctx, d.x, d.y - hopp, d.look, dir, fr);
  }
  function drawBord(ctx, x, y) {
    // runt ståbord i krom med neonkant och ett glas, en pall på var sida
    ctx.fillStyle = 'rgba(10,6,14,.32)'; ctx.fillRect(x - 17, y - 1, 34, 3);
    for (const sx of [x - 13, x + 13]) {
      ctx.fillStyle = '#8a909a'; ctx.fillRect(sx, y - 8, 1, 8); ctx.fillRect(sx - 2, y - 1, 5, 1);
      ctx.fillStyle = '#ff4fa3'; ctx.fillRect(sx - 3, y - 10, 7, 2); ctx.fillStyle = '#ffc0e0'; ctx.fillRect(sx - 3, y - 10, 7, 1);
    }
    ctx.fillStyle = '#c0c4d0'; ctx.fillRect(x, y - 14, 2, 14); ctx.fillStyle = '#6a7080'; ctx.fillRect(x - 3, y - 1, 8, 1);
    ctx.fillStyle = '#2a2830'; ctx.fillRect(x - 8, y - 17, 18, 3);
    ctx.fillStyle = LJUS[(Math.floor(x / 50) + beat()) % LJUS.length]; ctx.fillRect(x - 8, y - 14, 18, 1);
    ctx.fillStyle = '#3a3842'; ctx.fillRect(x - 7, y - 17, 16, 1);
    ctx.fillStyle = '#e8ecf4'; ctx.fillRect(x + 3, y - 22, 3, 5); ctx.fillStyle = LJUS[(Math.floor(x / 30)) % LJUS.length]; ctx.fillRect(x + 3, y - 20, 3, 2);
  }
  function drawMe(ctx) {
    const mv = steg && t < steg.until ? steg : null;
    let dir = 'down', fr = 0;
    if (mv) { dir = mv.k === 'v' ? 'left' : mv.k === 'h' ? 'right' : mv.k === 's' ? ['down', 'right', 'up', 'left'][Math.floor(t * 10) % 4] : 'down'; fr = mv.k === 'u' ? 10 : 11; }
    else { const sek = beat() % 4; fr = [0, 11, 0, 10][sek]; dir = sek === 1 ? 'right' : sek === 3 ? 'down' : 'down'; }
    const hopp = puls() > 0.7 ? 1 : 0;
    ctx.fillStyle = 'rgba(10,6,14,.3)'; ctx.fillRect(walker.px - 5, walker.py - 1, 10, 2);
    drawPerson(ctx, walker.px, walker.py - hopp, A.avatar.look, dir, fr);
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(20,12,26,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#ff4fa3'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffe14f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView(); walker.update(dt);
      if (walker.path.length && dansar && !battle) dansar = false;
      if (!greeted && t > 0.8) { greeted = true; dSay(DANI_SAY[0], 5); sayIdx = 1; }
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
      drawLights(ctx);
      drawFloor(ctx);
      if (focus?.id === 'dansgolv') { ctx.fillStyle = 'rgba(255,225,79,.25)'; ctx.fillRect(FLOOR.x0, FLOOR.y0, FLOOR.cols * FLOOR.tw, FLOOR.rows * FLOOR.th); }
      const list = [...folkDrawables(A, t)];
      const me = selfDrawable(A, walker, t);
      list.push(dansar && !walker.path.length ? { fy: walker.py, draw: () => drawMe(ctx) } : me);
      for (const x of SPEAKERS) list.push({ fy: WALL_Y + 8, draw: () => { if (focus?.id === 'hogtalare' + SPEAKERS.indexOf(x)) { ctx.fillStyle = 'rgba(255,225,79,.35)'; ctx.fillRect(x - 12, WALL_Y - 32, 24, 42); } drawSpeaker(ctx, x); } });
      list.push({ fy: DJ.y + DJ.h, draw: () => { if (focus?.id === 'dj') { ctx.fillStyle = 'rgba(255,225,79,.3)'; ctx.fillRect(DJ.x - 2, DJ.y - 30, DJ.w + 4, DJ.h + 32); } drawDJ(ctx); } });
      list.push({ fy: BAR.y + BAR.h, draw: () => { if (focus?.id === 'bar') { ctx.fillStyle = 'rgba(255,225,79,.3)'; ctx.fillRect(BAR.x - 2, BAR.y - 34, BAR.w + 4, BAR.h + 36); } drawBar(ctx); } });
      for (const d of DANSARE) list.push({ fy: d.y, draw: () => drawDansare(ctx, d) });
      for (const [x, y] of BORD) list.push({ fy: y, draw: () => drawBord(ctx, x, y) });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      drawBall(ctx);
      drawSpots(ctx, cx);
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (s) { if (s.id === 'dansgolv' && dansar) return; walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) { dansar = false; walker.walkTo(x, y); }
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); battle = null; dansar = false; },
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
      dansar: () => dansar,
      tema: () => tema,
      battle: () => (debugDlg?.isConnected ? debugDlg._db : null),
      belona: (r) => belona(r),
      kop: (id) => kop(id),
      ljus: () => FLOOR,
    },
  };
}
