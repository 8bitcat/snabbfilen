// KATTCAFÉ KURR i Tassbacken – fika bland katterna som bor här (Carl 2026-10-12: "bygg allting inklusive
// stadsdelarna"; 2026-10-13: "jättetomt kafé – kan vi lägga till mycket mer saker?"). 640 px brett kafé som rullar
// med figuren – inredningen målas i js/tassbacken/kafe-inne.js. Från vänster: dörren UT, kapphyllan, katt-tältet,
// KLÖSTRÄDET (tre hyllor, två katter), DISKEN med Kerstin, bakelserna och espressomaskinen, akvariet på skåpet
// (Måns stirrar på fiskarna), golvskylten, soffan med Nisse, fyra bord med stolar (gäster vid två av dem), korgarna,
// tygtunneln (Sessan tittar ut), det stora FÖNSTRET med fönsterbänken där katterna solar och sughängmattan,
// bokhyllan (Tigge högst upp), kakelugnen (Gösta sover framför) och KATTUNGEHAGEN med Knut och Kotte. Högt uppe
// längs väggen går KATTGÅNGEN med hängmatta och tunnel – Sotis promenerar fram och tillbaka. Elin går runt med
// brickan. Klicka på en katt: gå fram och klappa (den spinner). Köp FIKA vid disken och sätt dig vid ett bord – då
// kommer en katt och lägger sig på bordet. Köper man ett FJÄDERSPÖ springer golvkatterna efter det dit man klickar.
//
// _debug-API för tools/kattcafe-test.mjs.
import { drawPerson, makeLook } from '../core/people.js';
import { SMALL, ctxText, textW } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, WALK_SEQ } from './walkable.js';
import { drawPet } from '../pets/sprites.js';
import { KAFE, paintKafeBg, ritaKafeLiv, ritaAkvarium, ritaTunnel, ritaTalt, ritaHageBak, ritaHageFram, ritaGolvskylt, ritaTrad, ritaDisk, ritaBord, ritaSoffa, ritaVaxt, ritaGolvlampa, ritaKorg, ritaGarn, ritaFonsterbank } from '../tassbacken/kafe-inne.js';
import { $t } from '../core/i18n.js';

const { W, H, WALL_Y, DOOR, TRAD, DISK, BORD, KORGAR, FONSTER, GANG, SOFFA, VAXT, LAMPA, HYLLA, UGN, HAGE, AKVARIUM, TUNNEL, TALT, HANGMATTA, SKYLT } = KAFE;
const KERSTIN = { skin: '#f6d7bf', hair: '#d9a95c', style: 'bun', top: 'sweater', shirt: '#e0a030', accent: '#f4f1ea', bottom: 'pants', pants: '#5a4632', shoes: '#6b3e1e', glasses: 'round', beard: false, phones: false, bag: null, hat: null, apron: true, build: 4, blush: true, kid: false };
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const LR = lcg(4711);
const ELIN = { ...makeLook(LR), kid: false, hair: '#2a1a14', style: 'ponytail', shirt: '#46a090', top: 'tee', hat: null, apron: true };
export const FIKA = [
  { id: 'kaffe', icon: '☕', namn: $t('Kaffe'), pris: 25, hunger: 3, energi: 12, glad: 1 },
  { id: 'choklad', icon: '🍫', namn: $t('Varm choklad med grädde'), pris: 30, hunger: 8, energi: 4, glad: 2 },
  { id: 'bulle', icon: '🥐', namn: $t('Kanelbulle'), pris: 20, hunger: 15, energi: 2, glad: 1 },
  { id: 'kattkaka', icon: '🍪', namn: $t('Kattkaka (med öron!)'), pris: 35, hunger: 18, energi: 2, glad: 3 },
];
export const SPO_PRIS = 20;
const KERSTIN_SAY = [
  $t('Välkommen till Kurr! ☕ Fika vid disken – och klappa gärna katterna, de älskar det.'),
  $t('Alla katterna här kommer från Tassarnas hem. Vill du adoptera? Fråga där!'),
  $t('Sätt dig vid ett bord med din fika, så kommer det snart en katt och håller dig sällskap.'),
  $t('Ett fjäderspö kostar 20 kr – katterna blir tokiga i det!'),
  $t('Smulan är äldst. Hon sover nästan jämt i fönstret.'),
];
// katterna: namn, ras, var de håller till
//   trad0/trad1 = klösträdet · fonster · gang (kattgången) · golv · korg · hangmatta (fönstret) · hylla (bokhyllan)
//   akvarium (sitter och stirrar) · tunnel (tittar ut) · talt (sover i tältet) · ugn (sover vid kakelugnen) · soffa · hage (ungarna)
const KATTER = [
  { namn: 'Smulan', ras: 'blagra', plats: 'fonster', x: 474 }, { namn: 'Kanel', ras: 'rodkatt', plats: 'trad1' }, { namn: 'Pepparkaka', ras: 'tigrerad', plats: 'golv' },
  { namn: 'Sotis', ras: 'svart', plats: 'gang' }, { namn: 'Mysan', ras: 'skoldpadd', plats: 'korg', k: 0 }, { namn: 'Doris', ras: 'siames', plats: 'fonster', x: 526 }, { namn: 'Leo', ras: 'smoking', plats: 'golv' },
  { namn: 'Pelle', ras: 'vit', plats: 'trad0' }, { namn: 'Nisse', ras: 'blagra', plats: 'soffa' }, { namn: 'Lillan', ras: 'vit', plats: 'hangmatta' }, { namn: 'Tigge', ras: 'tigrerad', plats: 'hylla' },
  { namn: 'Måns', ras: 'svart', plats: 'akvarium' }, { namn: 'Sessan', ras: 'siames', plats: 'tunnel' }, { namn: 'Pyret', ras: 'skoldpadd', plats: 'talt' }, { namn: 'Gösta', ras: 'rodkatt', plats: 'ugn' },
  { namn: 'Knut', ras: 'rodkatt', plats: 'hage', unge: true }, { namn: 'Kotte', ras: 'skoldpadd', plats: 'hage', unge: true },
];
// gästerna: vid bord 1 och 3 (höger stol), en som väntar vid disken och ett barn vid kattungehagen
const GASTER = [
  { x: BORD[1].x + 15, y: BORD[1].y + 2, dir: 'left', sitter: true, look: makeLook(LR) },
  { x: BORD[3].x + 15, y: BORD[3].y + 2, dir: 'left', sitter: true, katt: true, look: makeLook(LR) },
  { x: DISK.x + 72, y: DISK.y + DISK.h + 14, dir: 'up', look: makeLook(LR) },
  { x: HAGE.x0 - 10, y: HAGE.y1 - 2, dir: 'right', sitter: true, kid: true, look: { ...makeLook(LR), kid: true } },
];
const KNAN = { id: 'kurr-gast-katt', name: 'Molly', species: 'katt', breed: 'vit', sex: 'hona', stage: 'vuxen', seed: 'kurrg' };

// ================= scenen =================
export function makeShopKattcafe(A) {
  const g = A.game;
  const BG = paintKafeBg();
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  walker.setObstacles([
    [TRAD.x - 16, TRAD.y - 8, TRAD.x + 16, TRAD.y + 2],
    [DISK.x, DISK.y, DISK.x + DISK.w, DISK.y + DISK.h],
    ...BORD.map((b) => [b.x - 10, b.y - 6, b.x + 10, b.y + 1]),
    [FONSTER.x0 - 4, WALL_Y, FONSTER.x1 + 4, FONSTER.y + 4],
    [SOFFA.x - 3, WALL_Y, SOFFA.x + 67, SOFFA.y + 1], [VAXT.x - 7, VAXT.y - 6, VAXT.x + 7, VAXT.y + 1], [LAMPA.x - 5, LAMPA.y - 4, LAMPA.x + 5, LAMPA.y + 1],
    [HYLLA.x0 - 2, WALL_Y, HYLLA.x1 + 2, WALL_Y + 6], [UGN.x0 - 2, WALL_Y, UGN.x1 + 2, UGN.y + 2],
    [HAGE.x0 - 2, HAGE.y0 - 4, HAGE.x1 + 2, HAGE.y1 + 2], [AKVARIUM.x - (AKVARIUM.w >> 1) - 1, AKVARIUM.y - 14, AKVARIUM.x + (AKVARIUM.w >> 1) + 1, AKVARIUM.y + 1],
    [TUNNEL.x - 24, TUNNEL.y - 14, TUNNEL.x + 24, TUNNEL.y + 1], [TALT.x - 15, TALT.y - 10, TALT.x + 15, TALT.y + 1], [SKYLT.x - 7, SKYLT.y - 4, SKYLT.x + 7, SKYLT.y + 1],
    ...KORGAR.map((k) => [k.x - 10, k.y - 6, k.x + 10, k.y + 1]),
    ...GASTER.map((q) => [q.x - 5, q.y - 4, q.x + 5, q.y + 1]),
  ]);
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, lockedCam = null, sayIdx = 0, greeted = false;
  let sitter = null, spo = false, spoMal = null, fika = null;   // sitter = bordets index; spoMal = { x, y, t }
  const talk = createSpeech();
  const kSay = (s, secs = 4) => talk.say(s, () => ({ x: DISK.x + 38, y: DISK.y - 30 }), secs, { voice: KERSTIN });
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };

  // ---------- katterna ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const golv = () => [rnd(224, 440), rnd(118, 206)];
  const katter = KATTER.map((K, i) => {
    const pet = { id: `kurr-${i}`, name: K.namn, species: 'katt', breed: K.ras, sex: i % 3 ? 'hona' : 'hane', stage: K.unge ? 'unge' : 'vuxen', seed: `kurr${i}` };
    const k = { ...K, pet, i, state: 'sitt', tm: rnd(1, 5), dir: i % 2 ? 'left' : 'right', klapp: 0 };
    if (K.plats === 'fonster') Object.assign(k, { x: K.x, y: FONSTER.y - 4, state: 'sov' });
    else if (K.plats === 'trad1') Object.assign(k, { x: TRAD.x + 8, y: TRAD.y - 44, state: 'sitt', dir: 'left' });
    else if (K.plats === 'trad0') Object.assign(k, { x: TRAD.x - 10, y: TRAD.y - 18, state: 'sov', dir: 'right' });
    else if (K.plats === 'gang') Object.assign(k, { x: GANG.x0 + 20, y: GANG.y, state: 'ga', tx: GANG.x1 - 10, ty: GANG.y });
    else if (K.plats === 'korg') Object.assign(k, { x: KORGAR[K.k].x, y: KORGAR[K.k].y - 2, state: 'sov' });
    else if (K.plats === 'soffa') Object.assign(k, { x: SOFFA.x + 44, y: SOFFA.y - 10, state: 'sov', dir: 'left' });
    else if (K.plats === 'hangmatta') Object.assign(k, { x: HANGMATTA.x, y: HANGMATTA.y + 3, state: 'sov', dir: 'right' });
    else if (K.plats === 'hylla') Object.assign(k, { x: HYLLA.x0 + 18, y: 9, state: 'sitt', dir: 'down' });
    else if (K.plats === 'akvarium') Object.assign(k, { x: AKVARIUM.x + 6, y: AKVARIUM.y + 7, state: 'sitt', dir: 'up' });
    else if (K.plats === 'tunnel') Object.assign(k, { x: TUNNEL.x - 14, y: TUNNEL.y - 2, state: 'sitt', dir: 'left' });
    else if (K.plats === 'talt') Object.assign(k, { x: TALT.x, y: TALT.y - 2, state: 'sov', dir: 'right' });
    else if (K.plats === 'ugn') Object.assign(k, { x: UGN.x0 - 8, y: UGN.y + 8, state: 'sov', dir: 'right' });
    else if (K.plats === 'hage') Object.assign(k, { x: rnd(HAGE.x0 + 10, HAGE.x1 - 10), y: rnd(HAGE.y0 + 6, HAGE.y1 - 4), state: 'ga', tx: HAGE.x0 + 20, ty: HAGE.y0 + 8 });
    else { const [x, y] = golv(); Object.assign(k, { x, y }); }
    return k;
  });
  function updKatter(dt) {
    for (const k of katter) {
      k.tm -= dt; if (k.klapp > 0) k.klapp -= dt;
      if (k.plats === 'gang') {
        const dx = k.tx - k.x, step = 12 * dt;
        if (k.state === 'ga') { k.dir = dx < 0 ? 'left' : 'right'; if (Math.abs(dx) <= step) { k.x = k.tx; k.state = 'sitt'; k.tm = rnd(2, 5); } else k.x += Math.sign(dx) * step; }
        else if (k.tm <= 0) { k.tx = k.x > (GANG.x0 + GANG.x1) / 2 ? GANG.x0 + 10 : GANG.x1 - 10; k.state = 'ga'; }
        continue;
      }
      if (k.plats === 'hage') {   // kattungarna tumlar runt i hagen
        if (k.klapp > 0) continue;
        const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy), step = 20 * dt;
        if (k.state === 'ga') { if (Math.abs(dx) > 0.5) k.dir = dx < 0 ? 'left' : 'right'; if (d <= step) { k.x = k.tx; k.y = k.ty; k.state = Math.random() < 0.5 ? 'lek' : 'sitt'; k.tm = rnd(1, 3); } else { k.x += dx / d * step; k.y += dy / d * step; } }
        else if (k.tm <= 0) { k.tx = rnd(HAGE.x0 + 8, HAGE.x1 - 8); k.ty = rnd(HAGE.y0 + 5, HAGE.y1 - 4); k.state = 'ga'; }
        continue;
      }
      if (k.plats !== 'golv' || k.klapp > 0) continue;
      // fjäderspöet: golvkatterna springer dit och leker
      if (spoMal && t - spoMal.t < 4) { k.tx = spoMal.x + (k.i % 2 ? -8 : 8); k.ty = spoMal.y + 2; k.state = 'ga'; k.spring = true; }
      if (k.state === 'ga') {
        const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy), step = (k.spring ? 48 : 16) * dt;
        if (Math.abs(dx) > 0.5) k.dir = dx < 0 ? 'left' : 'right';
        if (d <= step) { k.x = k.tx; k.y = k.ty; k.state = k.spring ? 'lek' : Math.random() < 0.4 ? 'sov' : 'sitt'; k.spring = false; k.tm = rnd(2, 7); }
        else { k.x += dx / d * step; k.y += dy / d * step; }
      } else if (k.tm <= 0) {
        // sitter man vid ett bord: en katt kommer och lägger sig på bordet bredvid
        if (sitter !== null && !katter.some((q) => q.paBord)) { const B = BORD[sitter]; k.tx = B.x + 6; k.ty = B.y - 2; k.state = 'ga'; k.paBord = true; continue; }
        [k.tx, k.ty] = golv(); k.state = 'ga'; k.paBord = false;
      }
    }
  }
  const VAGG = new Set(['gang', 'fonster', 'trad0', 'trad1', 'hangmatta', 'hylla', 'soffa']);
  const kattAt = (x, y) => katter.find((k) => Math.abs(k.x - x) < 9 && y < k.y + 3 && y > k.y - 14);
  function klappa(k) {
    k.klapp = 2.5; if (k.plats !== 'hage') k.state = 'sitt'; k.tm = 3;
    talk.say(Math.random() < 0.5 ? $t('Purrr … ❤️') : (k.unge ? $t('Mjiii! 🐾') : $t('Mjau! 😺')), () => ({ x: k.x, y: k.y - (VAGG.has(k.plats) ? 18 : 16) }), 2.2, { animal: true, silent: true });
    play('click');
    const h = g.glad?.(1, $t('Kattcaféet'), 'kattcafe', 3); if (h) toast(`😊 +${h}`);
  }
  // Elin går runt med brickan: från disken till borden och tillbaka
  const ELINV = [[DISK.x + 100, DISK.y + DISK.h + 10], [BORD[2].x - 20, BORD[2].y + 6], [BORD[3].x - 24, BORD[3].y + 4], [BORD[1].x - 22, BORD[1].y + 6], [DISK.x + 100, DISK.y + DISK.h + 10]];
  const elin = { x: ELINV[0][0], y: ELINV[0][1], i: 1, vila: 2, dir: 'right' };
  function updElin(dt) {
    if (elin.vila > 0) { elin.vila -= dt; return; }
    const [tx, ty] = ELINV[elin.i], dx = tx - elin.x, dy = ty - elin.y, d = Math.hypot(dx, dy), step = 26 * dt;
    if (Math.abs(dx) > 0.5) elin.dir = dx < 0 ? 'left' : 'right';
    if (d <= step) { elin.x = tx; elin.y = ty; elin.vila = rnd(2, 5); elin.i = (elin.i + 1) % ELINV.length; return; }
    elin.x += dx / d * step; elin.y += dy / d * step;
  }

  // ---------- fika och fjäderspöet ----------
  function meny() {
    play('click');
    const rader = FIKA.map((f) => `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">${f.icon}</span><span class="nm">${esc(f.namn)}<br><small class="sp">${fmt(f.pris)}</small></span><button class="btn btn-small btn-go" data-fika="${f.id}" ${g.money < f.pris ? 'disabled' : ''}>${$t('Köp')}</button></div>`).join('')
      + `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">🪶</span><span class="nm">${$t('Fjäderspö – lek med katterna')}<br><small class="sp">${spo ? $t('Du har ett!') : fmt(SPO_PRIS)}</small></span><button class="btn btn-small" data-spo ${spo || g.money < SPO_PRIS ? 'disabled' : ''}>${$t('Köp')}</button></div>`;
    const dlg = openModal($t('☕ Kattcafé Kurr'), `<p style="font-size:var(--f2);margin-top:0">${$t('Sätt dig vid ett bord med fikat – då kommer en katt och håller dig sällskap.')}</p><div class="plist">${rader}</div>`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-fika]').forEach((b) => (b.onclick = () => {
      const f = FIKA.find((q) => q.id === b.dataset.fika);
      if (!f || g.money < f.pris) return;
      g.money -= f.pris;
      g.hunger = Math.min(100, (g.hunger || 0) + f.hunger); g.energy = Math.min(100, (g.energy || 0) + f.energi);
      const h = g.glad?.(f.glad, $t('Fika på kattcaféet'), 'kattfika', 4) || 0;
      g.save(); closeModal(); play('coin');
      fika = { f, t: 0 };
      toast($t`${f.icon} ${f.namn}! Sätt dig vid ett bord, så kommer en katt.` + (h ? ` +${h} 😊` : ''), 'good');
    }));
    const sb = dlg.querySelector('[data-spo]');
    if (sb) sb.onclick = () => { if (spo || g.money < SPO_PRIS) return; g.money -= SPO_PRIS; g.save(); spo = true; closeModal(); play('coin'); toast($t('🪶 Fjäderspöet! Klicka på golvet så springer katterna dit.'), 'good'); };
  }
  function sattDig(i) {
    const B = BORD[i];
    if (sitter === i) { sitter = null; katter.forEach((k) => (k.paBord = false)); return; }
    walker.walkTo(B.x - 14, B.y + 2, () => { sitter = i; walker.dir = 'right'; for (const k of katter) if (k.plats === 'golv' && k.state !== 'ga') k.tm = Math.min(k.tm, 1.2); });
  }

  // ---------- platserna ----------
  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 18, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.tassFran = { kafe: true }; A.go('tassbacken'); } },
    { id: 'disk', r: [DISK.x, DISK.y - 34, DISK.x + DISK.w, DISK.y + DISK.h], go: [DISK.x + DISK.w / 2 - 14, DISK.y + DISK.h + 10], label: $t('DISKEN – FIKA'), act: meny },
    ...BORD.map((B, i) => ({ id: 'bord' + i, r: [B.x - 12, B.y - 14, B.x + 12, B.y + 2], go: [B.x - 14, B.y + 2], label: sitter === i ? $t('RES DIG') : $t('SÄTT DIG'), act: () => sattDig(i) })),
    { id: 'trad', r: [TRAD.x - 16, TRAD.y - 60, TRAD.x + 16, TRAD.y], go: [TRAD.x + 20, TRAD.y + 8], label: $t('KLÖSTRÄDET'), act: () => toast($t('🐈 Pelle och Kanel har de bästa platserna i klösträdet.')) },
    { id: 'fonster', r: [FONSTER.x0, 8, FONSTER.x1, FONSTER.y + 2], go: [(FONSTER.x0 + FONSTER.x1) / 2, FONSTER.y + 14], label: $t('FÖNSTERBÄNKEN'), act: () => toast($t('☀️ Smulan och Doris solar i fönstret. Smulan är äldst och sover nästan jämt.')) },
    { id: 'adoptera', r: [290, 12, 326, 60], go: [308, WALL_Y + 12], label: $t('ADOPTERA EN KATT'), act: () => kSay(KERSTIN_SAY[1]) },
    { id: 'akvarium', r: [AKVARIUM.x - 22, AKVARIUM.y - 36, AKVARIUM.x + 22, AKVARIUM.y], go: [AKVARIUM.x + 30, AKVARIUM.y + 2], label: $t('AKVARIET'), act: () => toast($t('🐟 Måns sitter här varje dag och stirrar på fiskarna. De heter Guld, Rand och Lilla Fenan.')) },
    { id: 'hage', r: [HAGE.x0, HAGE.y0 - 12, HAGE.x1, HAGE.y1], go: [HAGE.x0 - 10, HAGE.y0 + 4], label: $t('KATTUNGARNA'), act: () => { toast($t('🐾 Knut och Kotte är åtta veckor. De bor här tills de är stora nog att adopteras från Tassarnas hem.')); for (const k of katter) if (k.plats === 'hage') { k.state = 'lek'; k.tm = 3; } } },
    { id: 'hylla', r: [HYLLA.x0, 8, HYLLA.x1, WALL_Y], go: [(HYLLA.x0 + HYLLA.x1) / 2, WALL_Y + 12], label: $t('BOKHYLLAN'), act: () => toast($t('📚 Kattböcker, serier och en katt som heter Tigge högst upp. Låna gärna – men lämna tillbaka!')) },
    { id: 'ugn', r: [UGN.x0, 6, UGN.x1, UGN.y], go: [UGN.x0 - 12, UGN.y + 10], label: $t('KAKELUGNEN'), act: () => { toast($t('🔥 Kakelugnen är varm. Gösta har bästa platsen framför den.')); const h = g.glad?.(1, '', 'kakelugn', 1); if (h) toast(`😊 +${h}`); } },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };

  // ---------- ritning av möblerna ----------
  const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  // (möblerna är cachade bilder i js/tassbacken/kafe-inne.js – här ritas bara det som rör sig ovanpå dem)
  function drawDisk(ctx) {
    drawPerson(ctx, DISK.x + 38, DISK.y + 12, KERSTIN, 'down', Math.sin(t * 1.6) > 0.93 ? 4 : 0);
    ritaDisk(ctx);
    const d = DISK;
    if (Math.floor(t * 2) % 3 === 0) { R(ctx, 'rgba(255,255,255,.5)', d.x + 52, d.y - 12 - (Math.floor(t * 4) % 3), 1, 2); R(ctx, 'rgba(255,255,255,.4)', d.x + 59, d.y - 11 - (Math.floor(t * 5) % 3), 1, 2); }
  }
  function drawBord(ctx, B, i) {
    ritaBord(ctx, B);
    if (sitter === i && fika) { R(ctx, '#f4f1ea', B.x - 8, B.y - 16, 4, 3); R(ctx, '#c8c4bc', B.x - 8, B.y - 14, 4, 1); R(ctx, fika.f.id === 'kaffe' ? '#5a3a28' : fika.f.id === 'choklad' ? '#7a4a2a' : '#d89a4a', B.x - 7, B.y - 16, 2, 1); if (Math.floor(t * 2) % 2) R(ctx, 'rgba(255,255,255,.5)', B.x - 6, B.y - 19, 1, 2); }
    const gast = GASTER.find((q) => q.sitter && Math.abs(q.x - B.x - 15) < 2 && Math.abs(q.y - B.y - 2) < 2);
    if (gast) { R(ctx, '#f4f1ea', B.x + 2, B.y - 16, 4, 3); R(ctx, '#c8c4bc', B.x + 2, B.y - 14, 4, 1); R(ctx, '#5a3a28', B.x + 3, B.y - 16, 2, 1); R(ctx, '#d89a4a', B.x + 7, B.y - 15, 3, 2); R(ctx, '#f0c890', B.x + 7, B.y - 15, 3, 1); if (Math.floor(t * 2 + 1) % 2) R(ctx, 'rgba(255,255,255,.5)', B.x + 4, B.y - 19, 1, 2); }
  }
  function drawSpo(ctx) {
    if (!spo) return;
    const m = spoMal && t - spoMal.t < 4 ? spoMal : null, hx = walker.px + (walker.dir === 'left' ? -5 : 5), hy = walker.py - 14;
    const ex = m ? m.x + Math.round(Math.sin(t * 9) * 3) : hx + (walker.dir === 'left' ? -10 : 10), ey = m ? m.y - 6 + Math.round(Math.cos(t * 7) * 2) : hy + 6;
    ctx.fillStyle = '#8a5a30'; for (let k = 0; k <= 10; k++) { const u = k / 10; ctx.fillRect(Math.round(hx + (ex - hx) * u), Math.round(hy + (ey - hy) * u - Math.sin(u * Math.PI) * 4), 1, 1); }
    R(ctx, '#e0484a', ex - 1, ey, 3, 2); R(ctx, '#6ab4f0', ex, ey + 2, 2, 2); R(ctx, '#f0c040', ex + 2, ey + 1, 2, 2);
  }
  function drawGast(ctx, q) {
    const fr = q.sitter ? (q.kid ? 5 : (Math.sin(t * 1.4 + q.x) > 0.5 ? 6 : 5)) : (Math.sin(t * 2 + q.x) > 0.92 ? 4 : 0);
    drawPerson(ctx, q.x, q.y, q.look, q.dir, fr);
    if (q.katt) drawPet(ctx, q.x - 2, q.y - 8, KNAN, 'sleep', t, 'left');
  }
  const anim = (k) => (k.klapp > 0 ? 'love' : k.state === 'ga' ? (k.spring ? 'run' : 'walk') : k.state === 'lek' ? 'play' : k.state === 'sov' ? 'sleep' : 'sit');
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(40,26,20,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#e0a030'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView();
      if (sitter === null) walker.update(dt);
      if (fika) fika.t += dt;
      updKatter(dt); updElin(dt);
      if (!greeted && t > 0.8) { greeted = true; kSay(KERSTIN_SAY[0], 5); sayIdx = 1; }
      const k = lockedCam !== null ? 1 : Math.min(1, dt * 6);
      cam.x += (camTarget() - cam.x) * k;
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      ritaKafeLiv(ctx, t);
      const focus = focusSpot();
      // katterna mot väggen: kattgången, bokhyllan, hängmattan i fönstret, fönsterbänken
      for (const k of katter) if (k.plats === 'gang' || k.plats === 'hylla' || k.plats === 'hangmatta') drawPet(ctx, k.x, k.y, k.pet, k.klapp > 0 ? 'love' : k.state === 'ga' ? 'walk' : k.state === 'sov' ? 'sleep' : 'sit', t, k.dir);
      ritaFonsterbank(ctx);   // fönsterbänken med sittdynorna
      for (const k of katter) if (k.plats === 'fonster') drawPet(ctx, k.x, k.y, k.pet, k.klapp > 0 ? 'love' : 'sleep', t, 'left');
      const sitDraw = sitter !== null ? { fy: BORD[sitter].y + 2, draw: () => drawPerson(ctx, walker.px, walker.py, A.avatar.look, 'right', fika && Math.floor(t * 1.6) % 3 === 1 ? 6 : 5) } : selfDrawable(A, walker, t);
      const list = [...folkDrawables(A, t), sitDraw];
      list.push({ fy: TRAD.y, draw: () => ritaTrad(ctx) });
      for (const k of katter) if (k.plats === 'trad0' || k.plats === 'trad1') list.push({ fy: TRAD.y + 0.5, draw: () => drawPet(ctx, k.x, k.y, k.pet, anim(k), t, k.dir) });
      list.push({ fy: DISK.y + DISK.h, draw: () => drawDisk(ctx) });
      BORD.forEach((B, i) => list.push({ fy: B.y, draw: () => drawBord(ctx, B, i) }));
      for (const K of KORGAR) list.push({ fy: K.y, draw: () => ritaKorg(ctx, K) });
      list.push({ fy: 196, draw: () => ritaGarn(ctx, 300 + Math.round(Math.sin(t * 0.3) * 30), 196, t) });
      list.push({ fy: SOFFA.y, draw: () => ritaSoffa(ctx) }, { fy: VAXT.y, draw: () => ritaVaxt(ctx, VAXT.x, VAXT.y) }, { fy: LAMPA.y, draw: () => ritaGolvlampa(ctx, LAMPA.x, LAMPA.y) });
      for (const k of katter) if (k.plats === 'soffa') list.push({ fy: SOFFA.y + 0.5, draw: () => drawPet(ctx, k.x, k.y, k.pet, anim(k), t, k.dir) });
      list.push({ fy: AKVARIUM.y, draw: () => ritaAkvarium(ctx, AKVARIUM, t) }, { fy: SKYLT.y, draw: () => ritaGolvskylt(ctx, SKYLT) });
      list.push({ fy: TUNNEL.y, draw: () => ritaTunnel(ctx, TUNNEL) });
      for (const k of katter) if (k.plats === 'tunnel') list.push({ fy: TUNNEL.y + 0.5, draw: () => { ctx.save(); ctx.beginPath(); ctx.rect(TUNNEL.x - 28, TUNNEL.y - 15, 12, 15); ctx.clip(); drawPet(ctx, k.x, k.y, k.pet, anim(k), t, 'left'); ctx.restore(); } });
      list.push({ fy: TALT.y, draw: () => ritaTalt(ctx, TALT) });
      for (const k of katter) if (k.plats === 'talt') list.push({ fy: TALT.y + 0.5, draw: () => { ctx.save(); ctx.beginPath(); ctx.rect(TALT.x - 5, TALT.y - 13, 11, 13); ctx.clip(); drawPet(ctx, k.x, k.y, k.pet, anim(k), t, k.dir); ctx.restore(); } });
      list.push({ fy: HAGE.y0, draw: () => ritaHageBak(ctx, HAGE) }, { fy: HAGE.y1 + 0.5, draw: () => ritaHageFram(ctx, HAGE) });
      for (const k of katter) if (k.plats === 'golv' || k.plats === 'korg' || k.plats === 'akvarium' || k.plats === 'ugn' || k.plats === 'hage') list.push({ fy: k.paBord && k.state !== 'ga' ? BORD[sitter ?? 0].y + 1 : k.y, draw: () => drawPet(ctx, k.x, k.paBord && k.state !== 'ga' ? k.y - 12 : k.y, k.pet, anim(k), t, k.dir) });
      for (const q of GASTER) list.push({ fy: q.y + (q.sitter ? 0.6 : 0), draw: () => drawGast(ctx, q) });
      list.push({ fy: elin.y, draw: () => drawPerson(ctx, elin.x, elin.y, ELIN, elin.dir, elin.vila > 0 ? 9 : [7, 8, 7, 9][Math.floor(t * 7) % 4]) });
      list.push({ fy: walker.py + 0.1, draw: () => drawSpo(ctx) });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (sitter !== null && !(s && s.id === 'bord' + sitter)) { sitter = null; katter.forEach((k) => (k.paBord = false)); }
      const k = kattAt(x, y);
      if (k && !(s && (s.id === 'disk' || s.id.startsWith('bord')))) {
        const gy = VAGG.has(k.plats) ? Math.max(WALL_Y + 10, Math.min(FONSTER.y + 14, k.y + 30)) : k.plats === 'hage' ? HAGE.y0 + 4 : k.plats === 'tunnel' ? k.y + 2 : k.y + 6;
        const gx = k.plats === 'hage' ? HAGE.x0 - 10 : k.plats === 'tunnel' ? TUNNEL.x - 34 : k.plats === 'ugn' ? UGN.x0 - 22 : k.x + (walker.px < k.x ? -12 : 12);
        walker.walkTo(gx, Math.max(WALL_Y + 8, gy), () => klappa(k)); return;
      }
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) { if (spo) spoMal = { x, y, t }; walker.walkTo(x, y); }
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); },
    _debug: {
      spots: () => spots().map((s) => s.id),
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
      katter: () => katter.map((k) => ({ namn: k.namn, plats: k.plats, x: Math.round(k.x), y: Math.round(k.y), state: k.state, paBord: !!k.paBord, klapp: k.klapp > 0 })),
      klappa: (namn) => { const k = katter.find((q) => q.namn === namn); if (!k) return false; klappa(k); return true; },
      sitter: () => sitter,
      cam: () => cam.x,
      spo: () => spo,
      kattSkarm: (namn) => { const k = katter.find((q) => q.namn === namn); return k ? { x: Math.round(k.x - cam.x), y: Math.round(k.y - 6) } : null; },
      tova: () => talk.text?.() ?? null,
    },
  };
}
