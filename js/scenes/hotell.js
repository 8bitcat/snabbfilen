// 🏨 PIXEL HOTELL (Nani 20 dec: «more places to visit, like … a hotel»). Fasaden: js/city/buildings-hotell.js, bilderna:
// js/scenes/hotell-art.js, reglerna och sparfältet: js/core/hotell.js. Tre plan, var sitt A.go('hotell', { plan }):
//   • LOBBYN: Stella i receptionen (boka rum för natten), piccolon Pim, hissen, brasan, flygeln och frukostbuffén (6–11)
//   • TAKPOOLEN: simma, samla badankorna, hoppa bomben från svikten, bubbelpoolen, solstolarna (ingår för den som bor här)
//   • RUMMET: sov till i morgon (A.sleepFlow → bedtime), hoppa i sängen, chokladen på kudden, rumsservice på telefonen,
//     teven, minibaren, duschen – och badkaret med skum i Pixelsviten
// Rummet gäller natten och morgonen därpå till klockan 12. Allt betalas med spelets kronor.
// worldPlan skiljer planen åt i flerspelarvärlden (js/net/world.js). _debug-API för tools/hotell-test.mjs.
import { ritaSkummoln, ritaBubblor } from '../core/hygien.js';
import { drawPerson, makeLookRich } from '../core/people.js';
import { SMALL, ctxText, textW, hash } from '../core/floor-pix.js';
import { toast, openModal, closeModal } from '../core/ui.js';
import { play, toner } from '../core/sound.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, sayBubble, synligRuta } from './walkable.js';
import { vattenlinje } from '../arenan/simhall-vatten.js';
import { RUM, FRUKOST, POOL_PRIS, BUFFE, SERVICE, bor, natten, boka, frukostOppen, frukostPris, atitFrukost, taFrukost, poolOk, poolbiljett, bestall } from '../core/hotell.js';
import * as ART from './hotell-art.js';
import { $t, money } from '../core/i18n.js';

const { LOBBY, POOL, RUMMET } = ART;
const seeded = (str) => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const folk = (id, o = {}) => ({ ...makeLookRich(seeded('hotell-' + id)), hat: null, phones: false, bag: null, ...o });
const BASE = { skin: '#eec3a0', style: 'short', hair: '#3b2619', beard: false, glasses: false, phones: false, bag: null, blush: false, hat: null, top: 'tee', shirt: '#f4f1ea', accent: '#f4f1ea', bottom: 'pants', pants: '#17151a', shoes: '#1c1c1c', cap: '#d9433b', build: 5, kid: false };
const STELLA = { ...BASE, skin: '#c68a5c', style: 'bun', hair: '#2b1d14', top: 'jacket', shirt: '#6e1e34', accent: '#f0d070', bottom: 'skirt', pants: '#4a1424', build: 4, blush: true };
const PIM = { ...BASE, skin: '#f6d7bf', style: 'short', hair: '#c8622a', top: 'jacket', shirt: '#922c46', accent: '#f0d070', pants: '#4a1424', build: 4 };
const BAD = ['#e8506a', '#2b7cc0', '#f0a030', '#46a35a', '#8a5ac8', '#e87ab0'];
const badLook = (L) => ({ ...L, top: 'tee', shirt: BAD[(L.shirt || '').length % 6], bottom: 'shorts', pants: BAD[((L.hair || '').charCodeAt(2) || 0) % 6], hat: null, bag: null, phones: false, apron: false, shoes: L.skin || '#e0a97f' });
const LATAR = [
  [[523, 0], [659, 0.25], [784, 0.5], [1047, 0.75], [784, 1], [659, 1.25], [698, 1.5], [880, 1.75], [1047, 2], [880, 2.25], [784, 2.5], [659, 2.75], [587, 3], [523, 3.3]],
  [[392, 0], [494, 0.3], [587, 0.6], [784, 0.9], [740, 1.3], [587, 1.6], [659, 1.9], [784, 2.2], [659, 2.5], [494, 2.8], [523, 3.1], [392, 3.4]],
  [[659, 0], [622, 0.2], [659, 0.4], [622, 0.6], [659, 0.8], [494, 1], [587, 1.2], [523, 1.4], [440, 1.7], [262, 2.1], [330, 2.3], [440, 2.5], [494, 2.8], [523, 3.2]],
];
const rad = (attr, vänster, höger, av = false, go = false) => `<button class="btn${go ? ' btn-go' : ''}" ${attr} style="display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;margin:0 0 6px;text-align:left;white-space:normal" ${av ? 'disabled' : ''}><span style="flex:1;min-width:0">${vänster}</span><span style="white-space:nowrap;flex:none">${höger}</span></button>`;

export function makeHotell(A, opts) {
  const g = A.game;
  let plan = opts?.plan || 'lobby';
  if ((plan === 'rum' && !bor(g)) || (plan === 'pool' && !poolOk(g))) plan = 'lobby';
  const M = { lobby: LOBBY, pool: POOL, rum: RUMMET }[plan], { W, H, WALL_Y } = M;
  const minne = A.hotellMinne || (A.hotellMinne = {});          // en gång om dagen: bubbelpoolen, minibaren, badkaret
  const forsta = (k) => { const n = `${k}:${g.day}`; if (minne[n]) return false; minne[n] = true; return true; };
  const ork = (n) => { g.energy = Math.min(100, (g.energy || 0) + n); g.save(); };
  const tid = () => { const h = g.min / 60; return h >= 20 || h < 6 ? 'natt' : h >= 18 || h < 7.5 ? 'kvall' : 'dag'; };
  const plus = (h) => (h ? ` +${h} 😊` : '');

  let VW = 384, t = 0, hover = null, hoverT = 0, lockedCam = null, hiss = null, fade = 1, borta = false;
  let hissOppen = opts?.fran ? 1 : 0;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const talk = createSpeech(), bubblor = [];
  const prata = (x, y, s, voice = false, secs = 2.8) => bubblor.push({ x, y, s, voice, until: t + secs });
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [100, 150] });
  walker.speed = 72;
  let P = null;                                                    // planets egna delar (sätts nedan)
  const jag = () => P.jag?.() || { x: walker.px, y: walker.py };
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, jag().x - VW / 2));

  // ---------- hissen: dörrarna glider upp, ut ur bild, nästa plan ----------
  function akHiss(till) {
    if (hiss || borta) return;
    closeModal(); walker.stop(); play('ding'); hiss = { t: 0, till };
  }
  function byt(till) { borta = true; A.go('hotell', { plan: till, fran: plan }); }
  function openHiss() {
    const R = g.hotell.rum && RUM[g.hotell.rum], hem = bor(g), pool = poolOk(g);
    const rader = [];
    if (plan !== 'pool') rader.push(rad('data-till="pool"', $t('🏊 Takpoolen – högst upp'), pool ? $t('Ingår') : money(POOL_PRIS), !pool && g.money < POOL_PRIS));
    if (plan !== 'rum') rader.push(rad('data-till="rum"', hem ? $t`🔑 Ditt rum – nummer ${g.hotell.nr}` : $t('🔑 Ditt rum'), hem ? R.namn() : $t('Boka i receptionen'), !hem, hem));
    if (plan !== 'lobby') rader.push(rad('data-till="lobby"', $t('🛎️ Lobbyn'), $t('Bottenplan')));
    const dlg = openModal($t('🛗 Hissen'), `<p style="margin-top:0">${$t('Vart vill du åka?')}</p>${rader.join('')}`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-till]').forEach((b) => (b.onclick = () => valjVaning(b.dataset.till)));
  }
  function valjVaning(till) {
    if (till === 'rum' && !bor(g)) return false;
    if (till === 'pool' && !poolOk(g)) { const r = poolbiljett(g); if (!r.ok) { toast(r.msg, 'bad'); return false; } play('coin'); toast($t`🎟️ Dagbiljett till takpoolen. −${POOL_PRIS} kr`, 'good'); }
    akHiss(till);
    return true;
  }

  // ================= LOBBYN =================
  function lobbyn() {
    const { DOOR, DISK, HISS, BRASA, FAT, PIANO, PALL, VAGN, BUFFE: B, BORD, MITT } = LOBBY;
    const start = opts?.fran ? [(HISS.x0 + HISS.x1) / 2, WALL_Y + 14] : [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 16];
    const PALMER = [[300, 98], [94, 100], [472, 100], [16, 206], [446, 206], [678, 204]];
    walker.setObstacles([
      [DISK.x0 - 4, 0, DISK.x1 + 4, DISK.fy + 1], [VAGN.x - 14, VAGN.y - 10, VAGN.x + 14, VAGN.y + 1], [BRASA.x - 26, 0, BRASA.x + 26, WALL_Y + 6],
      ...FAT.map((f) => [f.x - 12, f.y - 10, f.x + 12, f.y + 1]), [PIANO.x - 24, PIANO.y - 20, PIANO.x + 30, PIANO.y + 1], [PALL.x - 6, PALL.y - 5, PALL.x + 6, PALL.y + 1],
      [B.x0 - 2, 0, B.x1 + 2, B.y + 1], ...BORD.map(([x, y]) => [x - 25, y - 9, x + 25, y + 2]), [MITT.x - 18, MITT.y - 8, MITT.x + 18, MITT.y + 2],
      ...PALMER.map(([x, y]) => [x - 8, y - 6, x + 8, y + 1]), [60, 94, 74, 104],
    ]);
    [walker.px, walker.py] = start; walker.snapFree();
    let sitter = null, ater = null, spelar = 0, valda = new Set(), stellaVink = 0, halsad = false;
    // gästerna: alla har något att säga
    const GAST = [
      { id: 'pim', x: 67, y: 102, dir: 'down', look: PIM, sag: [$t('Hej! Jag heter Pim. Jag bär väskorna och kommer upp med rumsservicen!'), $t('Psst … i takpoolen simmar det fem badankor. Hittar du alla?'), $t('Frukosten är öppen mellan sex och elva. Ta pannkakorna!')] },
      { id: 'blom', x: FAT[1].x, y: FAT[1].y - 4, dir: 'left', sitt: true, look: folk('blom', { style: 'side', hair: '#c9c5bd', glasses: 'round', top: 'jacket', shirt: '#265c56', kid: false }), sag: [$t('Jag har bott här i elva år. Brasan är bäst klockan nio på kvällen.'), $t('Spela något på flygeln, är du snäll! Den låter så ensam.')] },
      { id: 'barn', x: MITT.x + 32, y: MITT.y + 10, dir: 'left', look: folk('barn', { kid: true, top: 'tee', shirt: '#f0c050', bottom: 'shorts' }), sag: [$t('Jag har åkt hissen fjorton gånger i dag!'), $t('Vi bor på sjunde våningen. Man ser HELA stan!')] },
    ];
    const FRUKOSTGAST = [[BORD[0][0] - 17, BORD[0][1], 'right', 'f1'], [BORD[0][0] + 17, BORD[0][1], 'left', 'f2'], [BORD[2][0] - 17, BORD[2][1], 'right', 'f3']].map(([x, y, dir, id], i) => ({ id, x, y, dir, sitt: true, ater: true, look: folk(id, { kid: false }), sag: [[$t('Croissanterna är nybakade. Jag har tagit fyra.')], [$t('God morgon! Sov du lika gott som jag?')], [$t('Jag är här på jobbresa. Pannkakor räknas som jobb.')]][i] }));
    // en gäst med resväska går mellan dörren, disken och hissen
    const VAG = [[32, 104], [84, 146], [200, 146], [266, 98], [266, 150], [84, 150]];
    const resenar = { id: 'resenar', x: 200, y: 146, i: 2, vila: 2, dir: 'down', gar: false, look: folk('resenar', { kid: false, top: 'jacket' }), sag: [$t('Ursäkta, var är hissen? Jaha, där. Den med gulddörrarna!'), $t('Det här är det finaste hotellet i hela Pixelcity.')] };
    const gaster = () => [...GAST, resenar, ...(frukostOppen(g) ? FRUKOSTGAST : [])];

    function reception() {
      play('ding'); stellaVink = t + 1.6; walker.dir = 'up';
      const R = g.hotell.rum && RUM[g.hotell.rum], hem = bor(g), nu = natten(g);
      const intro = nu ? $t`Du bor i rum ${g.hotell.nr}. Ta hissen upp – sängen är bäddad.` : hem ? $t`Du bor i rum ${g.hotell.nr} till klockan 12. Vill du stanna en natt till?` : $t('Välkommen till Pixel Hotell! Rummet är ditt till klockan 12 i morgon. Frukosten och takpoolen ingår.');
      const rader = nu ? '' : Object.values(RUM).map((q) => rad(`data-rum="${q.id}"`, `${q.icon} <b>${q.namn()}</b><br><small>${q.id === 'svit' ? $t('Badkar med skum, fin utsikt och extra god sömn') : $t('Mjuk säng, utsikt över stan och god sömn')} · +${q.vila} ⚡ +${q.glad} 😊</small>`, money(q.pris), g.money < q.pris)).join('');
      const pool = poolOk(g) ? '' : rad('data-pool="1"', $t('🏊 Dagbiljett till takpoolen'), money(POOL_PRIS), g.money < POOL_PRIS);
      const dlg = openModal($t('🛎️ Receptionen'), `<p style="margin-top:0">${intro}</p>${rader}${pool}${nu ? rad('data-upp="1"', $t`🔑 Åk upp till rum ${g.hotell.nr}`, R.namn(), false, true) : ''}`, [{ label: $t('Stäng'), onClick: closeModal }]);
      dlg.querySelectorAll('[data-rum]').forEach((b) => (b.onclick = () => bokaRum(b.dataset.rum)));
      const p = dlg.querySelector('[data-pool]'); if (p) p.onclick = () => { const r = poolbiljett(g); closeModal(); if (!r.ok) toast(r.msg, 'bad'); else { play('coin'); toast($t`🎟️ Dagbiljett till takpoolen. −${POOL_PRIS} kr`, 'good'); stella($t('Hissen går ända upp. Badkläder får du låna!')); } };
      const u = dlg.querySelector('[data-upp]'); if (u) u.onclick = () => { closeModal(); walker.walkTo((HISS.x0 + HISS.x1) / 2, WALL_Y + 12, () => valjVaning('rum')); };
    }
    const stella = (s, secs = 4) => talk.say(s, () => ({ x: 160, y: 62 }), secs, { voice: STELLA });
    function bokaRum(id) {
      const r = boka(g, id);
      if (!r.ok) { toast(r.msg, 'bad'); return false; }
      closeModal(); play('coin'); stellaVink = t + 2;
      toast($t`🔑 ${RUM[id].namn()} nummer ${r.nr} är ditt till klockan 12 i morgon. −${RUM[id].pris} kr`, 'good');
      stella($t`Här är nyckeln till rum ${r.nr}. Hissen är till höger. Sov gott!`, 5);
      return true;
    }
    function buffe() {
      walker.dir = 'up';
      if (atitFrukost(g)) { toast($t('🥐 Du har redan ätit frukost här i dag. Mätt och belåten!')); return; }
      if (!frukostOppen(g)) { toast($t('🥐 Frukostbuffén är öppen mellan 6 och 11. Välkommen i morgon bitti!')); return; }
      valda = new Set(); ritaBuffeRuta();
    }
    function ritaBuffeRuta() {
      const pris = frukostPris(g), rader = BUFFE.map((q) => { const p = valda.has(q.id); return rad(`data-mat="${q.id}"`, `${p ? '✅' : q.icon} ${q.namn()}`, `+${q.mat} 🍔 +${q.energi} ⚡`, !p && valda.size >= FRUKOST.max, p); }).join('');
      const dlg = openModal($t('🥐 Frukostbuffén'), `<p style="margin-top:0">${$t`Välj upp till ${FRUKOST.max} saker till din tallrik (${valda.size} valda).`} ${pris ? $t`Frukosten kostar ${pris} kr. Den ingår om du bor här.` : $t('Frukosten ingår i ditt rum.')}</p>${rader}`, [
        { label: $t('Inte nu'), onClick: closeModal },
        { label: pris ? $t`Ät frukost · ${pris} kr` : $t('Ät frukost'), cls: 'btn-go', disabled: !valda.size || g.money < pris, onClick: () => at([...valda]) },
      ]);
      dlg.querySelectorAll('[data-mat]').forEach((b) => (b.onclick = () => { const id = b.dataset.mat; if (valda.has(id)) valda.delete(id); else if (valda.size < FRUKOST.max) valda.add(id); play('pop'); ritaBuffeRuta(); }));
    }
    function at(ids) {
      const r = taFrukost(g, ids);
      if (!r.ok) { if (r.msg) toast(r.msg, 'bad'); return false; }
      closeModal(); play('ok');
      walker.walkTo(BORD[1][0] - 30, BORD[1][1], () => { sitter = { id: 'frukost', x: BORD[1][0] - 17, y: BORD[1][1], dir: 'right' }; ater = { t: 0, val: r.val, mat: r.mat, energi: r.energi }; });
      return true;
    }
    function klarMedMaten() {
      const h = g.glad?.(2, '', 'hotellfrukost', 2) || 0, a = ater; ater = null; sitter = null;
      toast($t`🥐 Vilken frukost! +${a.mat} 🍔 +${a.energi} ⚡` + plus(h), 'good');
      g.passTime?.(20); g.save();
    }
    function flygel() {
      walker.dir = 'right'; sitter = { id: 'flygel', x: PALL.x, y: PALL.y - 1, dir: 'right' }; spelar = t + 4.4;
      const L = LATAR[Math.floor(Math.random() * LATAR.length)];
      try { toner(L.map(([f, at]) => [f, at, 0.42]), { type: 'triangle', vol: 0.09 }); toner(L.filter((_, i) => i % 3 === 0).map(([f, at]) => [f / 4, at, 0.7]), { type: 'sine', vol: 0.08 }); } catch { /* ljudet är av */ }
    }
    const res = () => { if (ater) klarMedMaten(); sitter = null; spelar = 0; };
    return {
      spots: () => [
        { id: 'ut', r: [DOOR.x0 - 4, 14, DOOR.x1 + 4, WALL_Y + 4], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT TILL STAN'), act: () => { play('door'); borta = true; A.go('city'); } },
        { id: 'reception', r: [DISK.x0 - 2, 58, DISK.x1 + 2, DISK.fy + 2], go: [160, DISK.fy + 8], label: $t('RECEPTIONEN – BOKA RUM'), act: reception },
        { id: 'hiss', r: [HISS.x0 - 6, 12, HISS.x1 + 12, WALL_Y + 4], go: [(HISS.x0 + HISS.x1) / 2, WALL_Y + 10], label: $t('HISSEN'), act: openHiss },
        { id: 'brasa', r: [BRASA.x - 24, 44, BRASA.x + 24, WALL_Y + 6], go: [BRASA.x, WALL_Y + 16], label: $t('BRASAN'), act: () => { walker.dir = 'up'; const h = g.glad?.(1, '', 'hotellbrasa', 1) || 0; toast($t('🔥 Brasan sprakar. Du värmer händerna en stund.') + plus(h), 'good'); } },
        { id: 'fatolj', r: [FAT[0].x - 14, FAT[0].y - 32, FAT[0].x + 14, FAT[0].y + 2], go: [FAT[0].x + 16, FAT[0].y + 6], label: $t('SÄTT DIG I FÅTÖLJEN'), act: () => { sitter = { id: 'fatolj', x: FAT[0].x, y: FAT[0].y - 4, dir: 'right' }; const h = g.glad?.(1, '', 'hotellfatolj', 1) || 0; toast($t('🛋️ Så mjuk! Du sjunker ner och tittar på elden.') + plus(h), 'good'); } },
        { id: 'flygel', r: [PALL.x - 8, PIANO.y - 48, PIANO.x + 30, PIANO.y + 2], go: [PALL.x - 10, PALL.y + 4], label: $t('FLYGELN – SPELA EN LÅT'), act: flygel },
        { id: 'buffe', r: [B.x0 - 2, B.y - 44, B.x1 + 2, B.y + 2], go: [(B.x0 + B.x1) / 2, B.y + 10], label: frukostOppen(g) ? $t('FRUKOSTBUFFÉN') : $t('FRUKOST KL 6-11'), act: buffe },
      ],
      gaster,
      sitter: () => sitter, res, start,
      update(dt) {
        if (!halsad && t > 0.9) { halsad = true; if (!opts?.fran) { stellaVink = t + 2.4; stella(bor(g) ? $t('Välkommen tillbaka! Din nyckel ligger redo.') : $t('Välkommen till Pixel Hotell! Kom fram till disken så hittar vi ett rum.'), 5); } }
        if (ater) { ater.t += dt; if (ater.t > 5) klarMedMaten(); }
        if (spelar && t > spelar) { spelar = 0; sitter = null; walker.px = PALL.x - 10; walker.py = PALL.y + 4; const h = g.glad?.(2, '', 'hotellflygel', 2) || 0; play('fanfare'); prata(FAT[1].x, FAT[1].y - 44, $t('Bravo! 👏'), GAST[1].look); prata(MITT.x + 32, MITT.y - 24, $t('En gång till!'), GAST[2].look); toast($t('🎹 Hela lobbyn applåderar!') + plus(h), 'good'); }
        const v = resenar;
        if (v.vila > 0) { v.vila -= dt; v.gar = false; if (v.vila <= 0) { v.i = (v.i + 1) % VAG.length; } }
        else { const [mx, my] = VAG[v.i], dx = mx - v.x, dy = my - v.y, d = Math.hypot(dx, dy), s = 30 * dt; v.gar = true; if (d <= s) { v.x = mx; v.y = my; v.vila = 2 + hash(v.i, g.day, 3) * 4; v.dir = 'down'; } else { v.x += dx / d * s; v.y += dy / d * s; v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; } }
      },
      bg: (ctx) => { ctx.drawImage(ART.paintLobby(tid()), 0, 0); ART.ritaHiss(ctx, HISS, WALL_Y, hissOppen, t); ART.ritaEld(ctx, BRASA.x, WALL_Y, t); },
      items(ctx, list) {
        list.push({ fy: DISK.top + 2, draw: () => drawPerson(ctx, 160, DISK.top + 4, STELLA, 'down', t < stellaVink ? (Math.floor(t * 5) % 2 ? 11 : 0) : Math.sin(t * 2) > 0.9 ? 4 : 0) });
        list.push({ fy: DISK.fy, draw: () => ART.ritaDisk(ctx) }, { fy: VAGN.y, draw: () => ART.ritaBagagevagn(ctx, VAGN.x, VAGN.y) });
        FAT.forEach((f, i) => { const C = i ? ART.TYG_GRON : ART.TYG_VIN; list.push({ fy: f.y - 5, draw: () => ART.ritaFatolj(ctx, f.x, f.y, f.dir, C) }, { fy: f.y - 1, draw: () => ART.ritaFatoljFram(ctx, f.x, f.y, f.dir, C) }); });
        list.push({ fy: PIANO.y - 2, draw: () => ART.ritaFlygel(ctx, PIANO.x, PIANO.y, t, !!spelar) }, { fy: PALL.y - 2, draw: () => ART.ritaPall(ctx, PALL.x, PALL.y) }, { fy: MITT.y, draw: () => ART.ritaBlommor(ctx, MITT.x, MITT.y) });
        for (const [x, y] of PALMER) list.push({ fy: y, draw: () => ART.ritaPalm(ctx, x, y, t + x) });
        list.push({ fy: B.y, draw: () => ART.ritaBuffe(ctx, frukostOppen(g), t) });
        BORD.forEach(([x, y], i) => { for (const s of [-1, 1]) list.push({ fy: y - 1, draw: () => ART.ritaStol(ctx, x + s * 18, y, s < 0 ? 'right' : 'left') });
          list.push({ fy: y + 1, draw: () => { ART.ritaMatbord(ctx, x, y); if (i !== 1 && frukostOppen(g)) { ART.matbit(ctx, i ? 'croissant' : 'pannkakor', x - 8, y - 15); if (!i) ART.matbit(ctx, 'frukt', x + 8, y - 15); } if (i === 1 && ater) ater.val.forEach((q, k) => { if (ater.t < 1.6 + k * 1.6) ART.matbit(ctx, q.id, x - 9 + k * 9, y - 14 - (k & 1) * 2); }); } }); });
        if (resenar.gar || resenar.vila > 0) list.push({ fy: resenar.y - 0.2, draw: () => vaska(ctx, resenar) });
      },
      over(ctx) { ART.ritaKrona(ctx, 226, t, tid() !== 'dag'); if (tid() !== 'dag') for (const x of [389, 447]) ART.sken(ctx, x, 33, 24, 0xffd890, 0.22); },
      debug: { boka: bokaRum, at, sitter: () => sitter?.id || null, ater: () => !!ater, spelar: () => !!spelar, snabb: () => { if (ater) ater.t = 5.1; if (spelar) spelar = t; } },
    };
  }
  function vaska(ctx, v) { const x = Math.round(v.x + (v.dir === 'left' ? 11 : -15)), y = Math.round(v.y); ctx.fillStyle = 'rgba(28,14,22,.34)'; ctx.fillRect(x, y, 9, 2); ctx.fillStyle = '#22305a'; ctx.fillRect(x, y - 11, 8, 11); ctx.fillStyle = '#48629a'; ctx.fillRect(x, y - 11, 8, 1); ctx.fillRect(x, y - 11, 1, 11); ctx.fillStyle = '#c0c4d0'; ctx.fillRect(x + 2, y - 17, 1, 6); ctx.fillRect(x + 5, y - 17, 1, 6); ctx.fillRect(x + 2, y - 18, 4, 1); ctx.fillStyle = '#e8506a'; ctx.fillRect(x + 3, y - 7, 2, 2); }

  // ================= TAKPOOLEN =================
  function takpoolen() {
    const { HISS, BAD: V, STEGE, TRAMP, BUBBEL, STOLAR, STALL } = POOL;
    const PALMER = [[104, 96], [364, 92], [560, 96], [606, 98], [18, 204], [604, 204]];
    walker.setObstacles([
      [V.x0 - 5, V.y0 - 7, V.x1 + 5, V.y1 + 4], [BUBBEL.x - BUBBEL.rx - 5, BUBBEL.y - BUBBEL.ry - 4, BUBBEL.x + BUBBEL.rx + 5, BUBBEL.y + BUBBEL.ry + 7],
      ...STOLAR.map(([x, y]) => [x - 15, y - 8, x + 25, y + 1]), [STALL.x - 15, STALL.y - 10, STALL.x + 15, STALL.y + 1], [TRAMP.x - 4, TRAMP.y - 6, TRAMP.x + 13, TRAMP.y + 1],
      ...PALMER.map(([x, y]) => [x - 8, y - 6, x + 8, y + 1]),
    ]);
    walker.px = (HISS.x0 + HISS.x1) / 2; walker.py = WALL_Y + 14; walker.snapFree();
    const sim = createWalker({ W, H, left: V.x0 + 8, right: V.x1 - 8, top: V.y0 + 14, bottom: V.y1 - 1, spawn: [STEGE.x, V.y1 - 8] });
    sim.speed = 46;
    let lage = 'torr', plask = [], svikt = null, hopp = null, bojd = 0, sol = null, simmat = 0;
    const ANKOR = [[212, 124], [292, 160], [348, 122], [248, 146], [396, 168]].map(([x, y], i) => ({ i, x, y, tagen: false }));
    const antal = () => ANKOR.filter((a) => a.tagen).length;
    const SIMMARE = [{ y: 128, v: 24, fas: 0, id: 's1' }, { y: 154, v: 19, fas: 140, id: 's2' }].map((s) => ({ ...s, look: badLook(folk(s.id, { kid: false })) }));
    const simX = (s) => { const L = 230, u = (t * s.v + s.fas) % (L * 2); return { x: V.x0 + 34 + (u < L ? u : L * 2 - u), dir: u < L ? 'right' : 'left' }; };
    const SOLARE = { id: 'solare', x: STOLAR[1][0] + 3, y: STOLAR[1][1] - 4, ligger: true, sitt: true, look: badLook(folk('solare', { kid: false, glasses: 'sun' })), sag: [$t('Det här är livet. Utsikt, sol och ett glas saft.'), $t('Prova bomben från svikten! Tryck när pilen är mitt i det gröna.')] };
    const BUBBLARE = { id: 'bubblare', x: BUBBEL.x + 13, y: BUBBEL.y - 2, bubbel: true, look: badLook(folk('bubblare', { kid: false })), sag: [$t('Trettioåtta grader. Jag går aldrig upp.')] };
    const mig = () => badLook(A.avatar.look);
    const plaska = (x, y, stor = 0.4) => { plask.push({ x, y, stor, t: 0 }); play('splash'); };
    function iVattnet(cb) { lage = 'sim'; sim.px = STEGE.x; sim.py = V.y1 - 8; plaska(sim.px, sim.py - 4); if (!simmat) { simmat = 1; const h = g.glad?.(2, '', 'hotellsim', 2) || 0; toast($t('🏊 Skönt i vattnet! Tryck i poolen för att simma – och samla badankorna.') + plus(h), 'good'); } cb?.(); }
    function uppUr(cb) { if (lage !== 'sim') { lage = 'torr'; cb?.(); return; } sim.walkTo(STEGE.x, V.y1 - 6, () => { lage = 'torr'; walker.px = STEGE.x; walker.py = STEGE.y + 10; walker.snapFree(); cb?.(); }); }
    function taAnka(a) { if (a.tagen) return; a.tagen = true; play('squeak'); if (antal() === ANKOR.length) { const h = g.glad?.(3, '', 'hotellankor', 3) || 0; play('fanfare'); toast($t('🦆 Alla fem badankorna! De kvackar i kör.') + plus(h), 'good'); } else toast($t`🦆 Badanka ${antal()} av ${ANKOR.length}!`, 'good'); }
    const simTill = (x, y, cb) => { if (lage === 'sim') sim.walkTo(x, y, cb); else { torr(); walker.walkTo(STEGE.x, STEGE.y + 8, () => iVattnet(() => sim.walkTo(x, y, cb))); } };
    // bara upp ur bubblet/solstolen (inte ur poolen)
    function torr() { if (lage === 'bubbel') { walker.px = BUBBEL.x - 20; walker.py = BUBBEL.y + BUBBEL.ry + 14; walker.snapFree(); } if (lage === 'bubbel' || lage === 'svikt') lage = 'torr'; svikt = null; sol = null; }
    function uppPaSvikt() { lage = 'svikt'; svikt = { t: 0 }; toast($t('💦 Tryck när pilen är mitt i det gröna!')); }
    function hoppa() {
      if (!svikt || svikt.t < 0.35) return;
      const u = Math.sin(svikt.t * 3.1), p = Math.max(1, Math.round(10 - Math.abs(u) * 9.4)); svikt = null; lage = 'hopp'; hopp = { t: 0, p }; bojd = 1; play('boing');
    }
    function landa() {
      const p = hopp.p; hopp = null; lage = 'sim'; sim.px = 372; sim.py = 146; sim.snapFree(); plaska(372, 144, 0.3 + p / 10);
      const h = p >= 6 ? g.glad?.(p === 10 ? 2 : 1, '', 'hotellbomb', 3) || 0 : 0; if (p === 10) play('fanfare');
      toast((p === 10 ? $t('💦 EN TIA! Hela poolen applåderar!') : p >= 7 ? $t`💦 Vilken bomb! ${p} poäng av 10.` : $t`💦 Plask! ${p} poäng av 10. Prova igen!`) + plus(h), p >= 6 ? 'good' : undefined);
      if (p >= 8) for (const s of SIMMARE) prata(simX(s).x, s.y - 34, p === 10 ? $t('WOW! 10!') : $t('Snyggt!'), s.look, 2);
    }
    const jagXY = () => (sol ? sol : lage === 'sim' ? { x: sim.px, y: sim.py } : lage === 'bubbel' ? { x: BUBBEL.x - 10, y: BUBBEL.y } : lage === 'svikt' ? { x: 408, y: TRAMP.y - 15 } : lage === 'hopp' ? { x: 408 - 36 * Math.min(1, hopp.t / 0.95), y: TRAMP.y - 15 + 20 * Math.min(1, hopp.t / 0.95) - Math.sin(Math.min(1, hopp.t / 0.95) * Math.PI) * 38 } : { x: walker.px, y: walker.py });
    const ligg = (ctx, x, y, L) => { ctx.save(); ctx.translate(x - 1, y - 8); ctx.rotate(-Math.PI / 2); drawPerson(ctx, 0, 18, L, 'down', 0); ctx.restore(); };
    const simmande = (ctx, x, y, look, dir, frame, dy = 0) => { ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - 60, 40, 50 + dy); ctx.clip(); drawPerson(ctx, x, y + 10 + dy, look, dir, frame); ctx.restore(); vattenlinje(ctx, x, y - 10 + dy, look.kid ? 5 : 6, t); };
    return {
      jag: jagXY, bad: true,
      spots: () => [
        { id: 'hiss', r: [HISS.x0 - 6, 12, HISS.x1 + 12, WALL_Y + 4], go: [(HISS.x0 + HISS.x1) / 2, WALL_Y + 10], label: $t('HISSEN'), act: openHiss },
        { id: 'handduk', r: [STALL.x - 15, STALL.y - 42, STALL.x + 15, STALL.y + 2], go: [STALL.x, STALL.y + 10], label: $t('HANDDUKAR'), act: () => { walker.dir = 'up'; toast($t('🧺 En varm, fluffig handduk. Ahh.')); } },
        ...ANKOR.filter((a) => !a.tagen).map((a) => ({ id: 'anka' + a.i, r: [a.x - 11, a.y - 16, a.x + 11, a.y + 6], vatten: [a.x - 9, a.y + 5], label: $t('BADANKA'), act: () => taAnka(a) })),
        { id: 'svikt', r: [TRAMP.x - 14, TRAMP.y - 32, TRAMP.x + 16, TRAMP.y + 3], go: [TRAMP.x + 8, TRAMP.y + 9], label: $t('SVIKTEN – HOPPA BOMBEN'), act: uppPaSvikt },
        { id: 'bubbel', r: [BUBBEL.x - BUBBEL.rx, BUBBEL.y - BUBBEL.ry - 4, BUBBEL.x + BUBBEL.rx, BUBBEL.y + BUBBEL.ry + 4], go: [BUBBEL.x - 20, BUBBEL.y + BUBBEL.ry + 14], label: $t('BUBBELPOOLEN'), act: () => { lage = 'bubbel'; plaska(BUBBEL.x - 10, BUBBEL.y - 4, 0.2); if (forsta('bubbel')) { ork(6); const h = g.glad?.(1, '', 'hotellbubbel', 1) || 0; toast($t('🫧 Bubblorna masserar hela ryggen. +6 ⚡') + plus(h), 'good'); } else toast($t('🫧 Varmt och bubbligt. Du sitter kvar en stund.')); } },
        ...[0, 2].map((i) => ({ id: 'sol' + i, r: [STOLAR[i][0] - 15, STOLAR[i][1] - 24, STOLAR[i][0] + 25, STOLAR[i][1] + 2], go: [STOLAR[i][0] + 31, STOLAR[i][1] - 5], label: $t('SOLSTOLEN'), act: () => { sol = { x: STOLAR[i][0] + 3, y: STOLAR[i][1] - 4 }; const h = g.glad?.(1, '', 'hotellsol', 1) || 0; toast((tid() === 'dag' ? $t('😎 Du lutar dig tillbaka i solstolen. Hela stan ligger nedanför.') : $t('🌃 Stan glittrar nedanför. Du räknar fönster som lyser.')) + plus(h), 'good'); } })),
      ],
      gaster: () => [SOLARE, BUBBLARE],
      sitter: () => (sol || lage !== 'torr' ? { dold: true } : null),
      res: torr,
      tryck(x, y, s) {
        // vattnet och svikten går före allt annat → true = klart
        if (lage === 'hopp') return true;
        if (lage === 'svikt') { hoppa(); return true; }
        if (s?.vatten) { simTill(s.vatten[0], s.vatten[1], s.act); return true; }
        if (!s && x > V.x0 - 2 && x < V.x1 + 2 && y > V.y0 && y < V.y1 + 2) { simTill(Math.max(V.x0 + 10, Math.min(V.x1 - 10, x)), Math.max(V.y0 + 16, Math.min(V.y1 - 2, y + 6))); return true; }
        if (lage === 'sim') { uppUr(() => { if (s) walker.walkTo(s.go[0], s.go[1], s.act); else if (y > WALL_Y) walker.walkTo(x, y); }); return true; }
        return false;
      },
      update(dt) {
        if (lage === 'sim') { sim.update(dt); for (const a of ANKOR) if (!a.tagen && Math.hypot(sim.px - a.x, sim.py - 4 - a.y) < 11) taAnka(a); }
        if (svikt) svikt.t += dt;
        if (hopp) { hopp.t += dt; bojd = hopp.t < 0.25 ? 1 - hopp.t * 4 : 0; if (hopp.t > 0.95) landa(); }
        for (const p of plask) p.t += dt; plask = plask.filter((p) => p.t < 0.9);
      },
      bg: (ctx) => { ctx.drawImage(ART.paintPool(tid()), 0, 0); ART.ritaHiss(ctx, HISS, WALL_Y, hissOppen, t); ART.ritaPoolLiv(ctx, t); ART.ritaBubblor(ctx, t); if (tid() === 'natt') { ctx.fillStyle = 'rgba(16,14,52,.34)'; ctx.fillRect(0, WALL_Y, W, V.y0 - WALL_Y - 3); ctx.fillRect(0, V.y0 - 3, V.x0 - 3, V.y1 - V.y0 + 6); ctx.fillRect(V.x1 + 3, V.y0 - 3, W - V.x1 - 3, V.y1 - V.y0 + 6); ctx.fillRect(0, V.y1 + 3, W, H - V.y1 - 3); ART.sken(ctx, BUBBEL.x, BUBBEL.y, 34, 0x60b0e0, 0.3); } },
      items(ctx, list) {
        list.push({ fy: STALL.y, draw: () => ART.ritaHandduksstall(ctx, STALL.x, STALL.y) });
        STOLAR.forEach(([x, y], i) => list.push({ fy: y - 5, draw: () => ART.ritaSolstol(ctx, x, y, [0x2b7cc0, 0xe8506a, 0xf0a030][i]) }));
        for (const [x, y] of PALMER) list.push({ fy: y, draw: () => ART.ritaPalm(ctx, x, y, t + x) });
        list.push({ fy: TRAMP.y, draw: () => ART.ritaTrampolin(ctx, TRAMP.x, TRAMP.y, lage === 'svikt' ? 1 : Math.round(bojd)) });
        list.push({ fy: V.y1 + 6, draw: () => ART.ritaStege(ctx, STEGE.x, STEGE.y) });
        for (const a of ANKOR) if (!a.tagen) list.push({ fy: a.y, draw: () => ART.ritaAnka(ctx, a.x, a.y, t, a.i) });
        for (const s of SIMMARE) { const p = simX(s); list.push({ fy: s.y, draw: () => simmande(ctx, p.x, s.y, s.look, p.dir, [1, 2][Math.floor(t * 4 + s.fas) % 2], Math.round(Math.sin(t * 2 + s.fas))) }); }
        list.push({ fy: BUBBLARE.y, draw: () => simmande(ctx, BUBBLARE.x, BUBBLARE.y, BUBBLARE.look, 'down', 0, 2) });
        list.push({ fy: SOLARE.y + 0.2, draw: () => ligg(ctx, SOLARE.x, SOLARE.y, SOLARE.look) });
        const m = jagXY();
        if (sol) list.push({ fy: m.y + 0.3, draw: () => ligg(ctx, m.x, m.y, mig()) });
        if (lage === 'sim') list.push({ fy: m.y + 0.1, draw: () => simmande(ctx, Math.round(m.x), Math.round(m.y), mig(), sim.dir, sim.path.length ? [1, 2][Math.floor(t * 6) % 2] : 0, Math.round(Math.sin(t * 2.5))) });
        if (lage === 'bubbel') list.push({ fy: m.y + 0.5, draw: () => simmande(ctx, m.x, m.y, mig(), 'down', 0, 2) });
        if (lage === 'svikt') list.push({ fy: TRAMP.y + 0.5, draw: () => drawPerson(ctx, m.x, m.y + 3, mig(), 'left', Math.floor(t * 3) % 2 ? 4 : 0) });
        if (lage === 'hopp') list.push({ fy: 300, draw: () => drawPerson(ctx, Math.round(m.x), Math.round(m.y), mig(), 'down', hopp.t < 0.3 ? 10 : 5) });
        for (const p of plask) list.push({ fy: p.y + 2, draw: () => ART.ritaPlask(ctx, p.x, p.y, p.t / 0.9, p.stor) });
      },
      over(ctx) {
        if (svikt) {
          // tajmingen: rött – gult – grönt – gult – rött med en pil som svänger
          const x = TRAMP.x - 58, y = TRAMP.y - 74, u = Math.sin(svikt.t * 3.1);
          ctx.fillStyle = 'rgba(20,18,26,.92)'; ctx.fillRect(x - 3, y - 7, 66, 18);
          [['#e04848', 0, 60], ['#f0c030', 12, 36], ['#46a35a', 24, 12]].forEach(([c, a, w]) => { ctx.fillStyle = c; ctx.fillRect(x + a, y, w, 7); });
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 29, y, 2, 7); const px = Math.round(x + 30 + u * 29); ctx.fillStyle = '#ffd23f'; ctx.fillRect(px - 2, y - 5, 5, 2); ctx.fillRect(px - 1, y - 3, 3, 2); ctx.fillRect(px, y - 1, 1, 10);
        }
      },
      hud: () => (lage === 'sim' || antal() ? $t`BADANKOR ${antal()}/${ANKOR.length}` : null),
      debug: { lage: () => lage, ankor: antal, hoppa: (u) => { if (!svikt) return false; svikt.t = u ?? Math.PI / 3.1; hoppa(); return true; }, simTill: (x, y) => simTill(x, y), sim: () => ({ x: sim.px, y: sim.py }), anka: (i) => taAnka(ANKOR[i]) },
    };
  }

  // ================= RUMMET =================
  function rummet() {
    const { DOOR, GARD, SANG, NATT, FONSTER: F, FAT, BORD, SKRIV, TV, BADRUM, KAR, VAGN } = RUMMET, typ = g.hotell.rum, svit = typ === 'svit', nr = g.hotell.nr;
    walker.setObstacles([
      [GARD.x - 17, 0, GARD.x + 17, GARD.y + 1], [SANG.x - 41, SANG.y - 52, SANG.x + 41, SANG.y + 1], ...NATT.map(([x, y]) => [x - 10, y - 10, x + 10, y + 1]),
      ...FAT.map((f) => [f.x - 12, f.y - 10, f.x + 12, f.y + 1]), [BORD.x - 11, BORD.y - 7, BORD.x + 11, BORD.y + 1], [SKRIV.x - 26, 0, SKRIV.x + 26, SKRIV.y + 1], [TV.x - 25, 0, TV.x + 25, TV.y + 1],
      ...(svit ? [[KAR.x - 34, KAR.y - 14, KAR.x + 34, KAR.y + 2]] : []), [VAGN.x - 15, VAGN.y - 9, VAGN.x + 15, VAGN.y + 1], [12, 200, 28, 207], [454, 134, 470, 141],
    ]);
    walker.px = (DOOR.x0 + DOOR.x1) / 2; walker.py = WALL_Y + 14; walker.snapFree();
    let seq = null, hoppar = null, sitter = null, kanal = -1, ring = 0, pim = null, ater = 0, dusch = 0, badar = false, halsad = false;
    const stang = () => { hoppar = null; sitter = null; badar = false; };
    function bedtime(onWake) {
      if (seq || !natten(g)) return false;
      g.min = Math.min(g.min, 24 * 60 - 2);
      stang(); walker.stop(); kanal = -1; seq = { t: 0, onWake }; play('sleep');
      return true;
    }
    function vakna() {
      if (!seq) return;
      const R = RUM[typ] || RUM.rum, cb = seq.onWake; seq = null;
      const h = g.glad?.(R.glad, '', 'hotellnatt', R.glad) || 0;
      g.hotell.netter++;
      walker.px = SANG.x + 48; walker.py = SANG.y - 4; walker.snapFree(); walker.dir = 'down';
      cb?.();
      ork(R.vila);
      setTimeout(() => { play('morning'); toast($t`🌅 God morgon i rum ${nr}! Du sov som på moln. +${R.vila} ⚡` + plus(h), 'good'); }, 700);
    }
    function sangen() {
      walker.dir = 'left';
      const kan = natten(g);
      openModal($t('🛏️ Hotellsängen'), `<p style="margin-top:0">${kan ? $t('Nybäddad, med fyra kuddar. Vad vill du göra?') : $t('Du har redan sovit här. Boka en natt till i receptionen om du vill sova kvar.')}</p>`, [
        { label: $t('🤸 Hoppa i sängen'), onClick: () => { closeModal(); hoppaISang(); } },
        { label: $t('😴 Sov till i morgon'), cls: 'btn-go', disabled: !kan, onClick: () => { closeModal(); A.sleepFlow(); } },
      ]);
    }
    function hoppaISang() { stang(); hoppar = { t: 0, n: 0 }; const h = g.glad?.(2, '', 'hotellhopp', 2) || 0; toast($t('🤸 Boing! Tryck på golvet när du vill hoppa ner.') + plus(h), 'good'); }
    function service() {
      walker.dir = 'up';
      if (g.hotell.vagn) { toast($t('🛎️ Din mat står redan på vagnen. Ät den först!')); return; }
      if (pim) { toast($t('🛎️ Pim är på väg upp!')); return; }
      play('click'); ring = t + 1.2;
      const dlg = openModal($t('📞 Rumsservice'), `<p style="margin-top:0">${$t('Vad får det lov att vara? Pim kommer upp med vagnen.')}</p>${SERVICE.map((r) => rad(`data-ratt="${r.id}"`, `${r.icon} ${r.namn()}`, `+${r.mat} 🍔 +${r.energi} ⚡ · ${money(r.pris)}`, g.money < r.pris)).join('')}`, [{ label: $t('Lägg på'), onClick: closeModal }]);
      dlg.querySelectorAll('[data-ratt]').forEach((b) => (b.onclick = () => bestallMat(b.dataset.ratt)));
    }
    function bestallMat(id) {
      if (pim || g.hotell.vagn) return false;
      const r = bestall(g, id);
      if (!r.ok) { toast(r.msg, 'bad'); return false; }
      closeModal(); play('coin'); toast($t`📞 ${r.ratt.namn()} är på väg! −${r.ratt.pris} kr`, 'good');
      pim = { fas: 'vantar', t: 0, id, x: (DOOR.x0 + DOOR.x1) / 2, y: WALL_Y + 14, dir: 'down', i: 0 };
      return true;
    }
    // Pims väg: från dörren nedanför sängen till vagnens plats, och tillbaka
    const VAG = [[52, 122], [70, 182], [VAGN.x - 22, VAGN.y + 2]];
    function updPim(dt) {
      if (!pim) return;
      pim.t += dt;
      if (pim.fas === 'vantar') { if (pim.t > 3) { play('knock'); pim.fas = 'knackar'; pim.t = 0; } return; }
      if (pim.fas === 'knackar') { if (pim.t > 1.1) { play('door'); pim.fas = 'in'; pim.i = 0; } return; }
      if (pim.fas === 'sager') { if (pim.t > 1.8) { pim.fas = 'ut'; pim.i = VAG.length - 2; } return; }
      const [mx, my] = pim.i < 0 ? [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] : VAG[pim.i], dx = mx - pim.x, dy = my - pim.y, d = Math.hypot(dx, dy), s = 62 * dt;
      if (d > s) { pim.x += dx / d * s; pim.y += dy / d * s; pim.dir = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; return; }
      pim.x = mx; pim.y = my;
      if (pim.fas === 'in') { if (++pim.i >= VAG.length) { pim.fas = 'sager'; pim.t = 0; pim.dir = 'down'; g.hotell.vagn = pim.id; g.save(); play('ding'); prata(pim.x, pim.y - 44, $t('Rumsservice! Smaklig måltid!'), PIM, 2.6); } }
      else if (--pim.i < -1) { play('door'); pim = null; }
    }
    function atVagn() {
      const r = SERVICE.find((q) => q.id === g.hotell.vagn);
      if (!r) return;
      walker.dir = 'left'; ater = 2.4; ratt = r; play('ok');
    }
    let ratt = null;
    function klarAt() { const r = ratt; ater = 0; ratt = null; if (!r) return; g.hotell.vagn = null; g.hunger = Math.min(100, (g.hunger || 0) + r.mat); ork(r.energi); const h = g.glad?.(1, '', 'hotellservice', 2) || 0; toast($t`${r.icon} Mums! +${r.mat} 🍔 +${r.energi} ⚡` + plus(h), 'good'); }
    const chokladKvar = () => natten(g) && g.hotell.choklad !== g.day;
    return {
      bedtime, sover: () => !!seq, upptagen: () => !!seq || dusch > 0,
      jag: () => (hoppar ? { x: SANG.x, y: SANG.y } : badar ? { x: KAR.x, y: KAR.y } : { x: walker.px, y: walker.py }),
      spots: () => [
        { id: 'dorr', r: [DOOR.x0 - 4, 16, DOOR.x1 + 4, WALL_Y + 4], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('DÖRREN – TILL HISSEN'), act: openHiss },
        { id: 'garderob', r: [GARD.x - 17, 20, GARD.x + 17, GARD.y + 2], go: [GARD.x, GARD.y + 10], label: $t('GARDEROBEN'), act: () => { walker.dir = 'up'; play('slide'); toast($t('👘 Två badrockar, tofflor och ett litet kassaskåp. Koden är visst 1234.')); } },
        ...(chokladKvar() ? [{ id: 'choklad', r: [SANG.x + 5, SANG.y - 70, SANG.x + 31, SANG.y - 46], go: [SANG.x + 48, SANG.y - 40], label: $t('CHOKLAD PÅ KUDDEN'), act: () => { walker.dir = 'left'; if (!chokladKvar()) return; g.hotell.choklad = g.day; g.hunger = Math.min(100, (g.hunger || 0) + 4); const h = g.glad?.(1, '', 'hotellchoklad', 1) || 0; g.save(); play('pop'); toast($t('🍫 En chokladbit på kudden! +4 🍔') + plus(h), 'good'); } }] : []),
        { id: 'sang', r: [SANG.x - 41, SANG.y - 56, SANG.x + 41, SANG.y + 2], go: [SANG.x + 48, SANG.y - 8], label: natten(g) ? $t('SÄNGEN – SOV TILL I MORGON') : $t('SÄNGEN'), act: sangen },
        { id: 'fonster', r: [F.x0 - 14, F.y0 - 2, F.x1 + 14, WALL_Y + 2], go: [(F.x0 + F.x1) / 2, WALL_Y + 12], label: $t('UTSIKTEN'), act: () => { walker.dir = 'up'; const h = g.glad?.(1, '', 'hotellutsikt', 1) || 0; toast((tid() === 'natt' ? $t('🌃 Hela Pixelcity lyser. Någonstans där nere är ditt hem.') : $t('🏙️ Härifrån ser du hela Pixelcity. Bilarna är små som myror.')) + plus(h), 'good'); } },
        ...FAT.map((f, i) => ({ id: 'fatolj' + i, r: [f.x - 14, f.y - 32, f.x + 14, f.y + 2], go: [f.x + (i ? 6 : -6), f.y + 7], label: $t('FÅTÖLJEN'), act: () => { sitter = { id: 'fatolj', x: f.x, y: f.y - 4, dir: f.dir }; } })),
        { id: 'telefon', r: [SKRIV.x - 26, SKRIV.y - 74, SKRIV.x + 26, SKRIV.y + 2], go: [SKRIV.x + 6, SKRIV.y + 10], label: $t('TELEFONEN – RUMSSERVICE'), act: service },
        { id: 'tv', r: [TV.x - 24, TV.y - 62, TV.x + 24, TV.y - 27], go: [TV.x - 6, TV.y + 12], label: $t('TEVEN'), act: () => { walker.dir = 'up'; kanal = kanal >= 2 ? -1 : kanal + 1; play('tv'); toast([$t('📺 Fotboll! KBK leder med ett mål.'), $t('📺 Ett naturprogram om katter på promenad.'), $t('📺 Nyheterna: «Nytt hotell gör succé i Pixelcity.»')][kanal] || $t('📺 Du stänger av teven.')); } },
        { id: 'minibar', r: [TV.x - 1, TV.y - 26, TV.x + 25, TV.y + 3], go: [TV.x + 12, TV.y + 10], label: $t('MINIBAREN'), act: () => { walker.dir = 'up'; if (forsta('minibar')) { ork(5); play('pop'); toast($t('🧃 En kall juice ur minibaren – den ingår. +5 ⚡'), 'good'); } else toast($t('🧃 Minibaren fylls på i morgon.')); } },
        { id: 'bad', r: [BADRUM.x0 - 4, 16, BADRUM.x1 + 4, WALL_Y + 4], go: [(BADRUM.x0 + BADRUM.x1) / 2, WALL_Y + 10], label: $t('BADRUMMET – DUSCHA'), act: () => { if (g.hotell.dusch === g.day) { toast($t('🚿 Du har redan duschat i dag. Skinande ren!')); return; } play('door'); dusch = 2.6; setTimeout(() => play('shower'), 200); } },
        ...(svit ? [{ id: 'kar', r: [KAR.x - 34, KAR.y - 36, KAR.x + 34, KAR.y + 2], go: [KAR.x - 42, KAR.y], label: $t('BADKARET – SKUMBAD'), act: () => { badar = true; g.tvattaSig('badkar'); play('splash'); if (forsta('kar')) { ork(8); const h = g.glad?.(2, '', 'hotellkar', 2) || 0; toast($t('🛁 Ett skumbad med utsikt. +8 ⚡') + plus(h), 'good'); } else toast($t('🛁 Skummet doftar jordgubbe.')); } }] : []),
        ...(g.hotell.vagn && !ratt ? [{ id: 'vagn', r: [VAGN.x - 17, VAGN.y - 38, VAGN.x + 17, VAGN.y + 3], go: [VAGN.x + 22, VAGN.y + 2], label: $t('ÄT MATEN'), act: atVagn }] : []),
      ].reverse(),                                                              // det som ligger överst först
      gaster: () => [],
      sitter: () => (sitter || (hoppar || badar || seq || dusch > 0 ? { dold: true } : null)),
      res: stang,
      update(dt) {
        if (seq) { seq.t += dt; if (seq.t >= 4.2) vakna(); return; }
        if (!halsad && t > 0.8) { halsad = true; if (chokladKvar()) toast($t('🍫 Någon har lagt choklad på kudden!')); }
        if (hoppar) { hoppar.t += dt; const n = Math.floor(hoppar.t / 0.62); if (n !== hoppar.n) { hoppar.n = n; play('boing'); } }
        if (dusch > 0) { dusch -= dt; if (dusch <= 0) { dusch = 0; g.hotell.dusch = g.day; ork(6); g.tvattaSig('dusch'); play('door'); toast($t('🚿 Varm dusch, stor handduk och hotelltvål. +6 ⚡'), 'good'); } }
        if (ater > 0) { ater -= dt; if (ater <= 0) klarAt(); }
        updPim(dt);
        if (!bor(g) && !borta) { closeModal(); if (g.hotell.vagn) g.hotell.vagn = null; toast($t('🧳 Klockan är 12 – dags att checka ut. Tack för att du bodde hos oss!'), 'good'); byt('lobby'); }
      },
      bg: (ctx) => { ctx.drawImage(ART.paintRummet(tid(), typ), 0, 0); },
      items(ctx, list) {
        const N = tid() !== 'dag';
        list.push({ fy: GARD.y, draw: () => ART.ritaGarderob(ctx, GARD.x, GARD.y) });
        list.push({ fy: hoppar ? SANG.y - 1 : SANG.y, draw: () => { ART.ritaSang(ctx, SANG.x, SANG.y, typ, seq ? 'sover' : null, A.avatar.look, drawPerson, t); if (chokladKvar() && !seq && !hoppar) ART.ritaChokladbit(ctx, SANG.x, SANG.y); } });
        for (const [x, y] of NATT) list.push({ fy: y, draw: () => ART.ritaNattbord(ctx, x, y, N && !seq, typ) });
        FAT.forEach((f) => { const C = svit ? ART.TYG_GRON : ART.TYG_MARIN; list.push({ fy: f.y - 5, draw: () => ART.ritaFatolj(ctx, f.x, f.y, f.dir, C) }, { fy: f.y - 1, draw: () => ART.ritaFatoljFram(ctx, f.x, f.y, f.dir, C) }); });
        list.push({ fy: BORD.y, draw: () => ART.ritaRumsbord(ctx, BORD.x, BORD.y) }, { fy: SKRIV.y, draw: () => ART.ritaSkrivbord(ctx, SKRIV.x, SKRIV.y, t < ring) }, { fy: TV.y, draw: () => ART.ritaTv(ctx, TV.x, TV.y, kanal, t) });
        if (g.hotell.vagn) list.push({ fy: VAGN.y, draw: () => ART.ritaServicevagn(ctx, VAGN.x, VAGN.y, ratt && ater < 0.8 ? null : g.hotell.vagn, t) });
        if (pim && ['in', 'ut', 'sager'].includes(pim.fas)) { const p = pim, gar = p.fas !== 'sager'; if (p.fas === 'in') list.push({ fy: p.y + 1, draw: () => ART.ritaServicevagn(ctx, p.x + (p.dir === 'left' ? -20 : 20), p.y + 1, p.id, t) }); list.push({ fy: p.y, draw: () => drawPerson(ctx, Math.round(p.x), Math.round(p.y), PIM, p.dir, gar ? (p.fas === 'in' ? [7, 9, 8, 9] : [1, 3, 2, 3])[Math.floor(t * 8) % 4] : 11) }); }
        if (hoppar) { const u = (hoppar.t % 0.62) / 0.62, y = SANG.y - 14 - Math.sin(u * Math.PI) * 26; list.push({ fy: SANG.y + 1, draw: () => { ctx.fillStyle = 'rgba(28,14,22,.3)'; ctx.fillRect(SANG.x - 8, SANG.y - 15, 16, 2); drawPerson(ctx, SANG.x, Math.round(y), A.avatar.look, 'down', u > 0.15 && u < 0.85 ? 10 : 0); } }); }
        for (const [x, y] of [[20, 206], [462, 140]]) list.push({ fy: y, draw: () => ART.ritaPalm(ctx, x, y, t + x) });
        if (svit) { list.push({ fy: KAR.y - 1, draw: () => ART.ritaKar(ctx, KAR.x, KAR.y, false) }); list.push({ fy: KAR.y, draw: () => { if (badar) { ctx.save(); ctx.beginPath(); ctx.rect(KAR.x - 20, KAR.y - 70, 40, 47); ctx.clip(); drawPerson(ctx, KAR.x, KAR.y - 6, badLook(A.avatar.look), 'down', 0); ctx.restore(); } ART.ritaSkum(ctx, KAR.x, KAR.y, t, badar); ART.ritaKar(ctx, KAR.x, KAR.y, true); if (badar) { ritaSkummoln(ctx, KAR.x, KAR.y - 31, KAR.y - 17, 27, t); ritaBubblor(ctx, KAR.x, KAR.y - 34, 26, t, 6, 30); } } }); }
      },
      over(ctx) {
        const n = tid();
        if (n === 'natt') { ctx.fillStyle = 'rgba(10,8,34,.24)'; ctx.fillRect(0, 0, W, H); for (const [x, y] of NATT) if (!seq) { ART.sken(ctx, x, y - 32, 46, 0xffc870, 0.2); } if (kanal >= 0) ART.sken(ctx, TV.x, TV.y - 44, 40, 0x80b0f0, 0.18); }
        else if (n === 'kvall') { ctx.fillStyle = 'rgba(255,150,80,.07)'; ctx.fillRect(0, 0, W, H); }
        if (dusch > 0) for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6) % 1; ctx.fillStyle = `rgba(255,255,255,${(0.5 * (1 - u)).toFixed(2)})`; ctx.fillRect(BADRUM.x0 + 2 + k * 4 + Math.round(Math.sin(t * 2 + k) * 2), 24 - Math.round(u * 18), 4, 3); }
        if (ater > 0 && ratt && Math.floor(t * 4) % 2) { ctx.fillStyle = '#f4f1ea'; ctx.fillRect(Math.round(walker.px) - 7, Math.round(walker.py) - 26, 2, 2); }
      },
      natten: () => seq,
      debug: { service: bestallMat, vagn: () => g.hotell.vagn || null, pim: () => pim?.fas || null, hoppar: () => !!hoppar, hoppaISang, badar: () => badar, kanal: () => kanal, sover: () => !!seq, natt: () => { if (!seq) return false; vakna(); return true; }, choklad: chokladKvar, snabb: () => { if (pim?.fas === 'vantar') pim.t = 3; if (ater > 0) ater = 0.01; if (dusch > 0) dusch = 0.01; } },
    };
  }

  P = { lobby: lobbyn, pool: takpoolen, rum: rummet }[plan]();
  syncView();
  const cam = { x: camTarget() };

  // ================= gemensamt: gästerna, trycken, ritningen =================
  const gastSpots = () => P.gaster().filter((q) => q.sag).map((q) => ({ id: 'gast-' + q.id, gast: q, r: [q.x - 11, q.y - (q.look.kid ? 28 : 40), q.x + 11, q.y + 2], label: '', go: nara(q), act: () => { q.n = ((q.n ?? -1) + 1) % q.sag.length; q.vand = t + 3; talk.say(q.sag[q.n], () => ({ x: q.x, y: q.y - (q.look.kid ? 32 : 44) }), undefined, { voice: q.look }); } }));
  function nara(q) { for (const [dx, dy] of [[-20, 4], [20, 4], [0, 14], [-28, 8], [28, 8], [0, 26], [-34, 0], [0, -14]]) if (walker.walkable(q.x + dx, q.y + dy)) return [q.x + dx, q.y + dy]; return walker.nearestFree(q.x, q.y + 12); }
  const inne = (s, x, y) => { const px = Math.max(0, 11 - (s.r[2] - s.r[0]) / 2), py = Math.max(0, 11 - (s.r[3] - s.r[1]) / 2); return x >= s.r[0] - px && x <= s.r[2] + px && y >= s.r[1] - py && y <= s.r[3] + py; };
  const spotAt = (x, y) => gastSpots().find((s) => inne(s, x, y)) || P.spots().find((s) => inne(s, x, y)) || null;
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length || P.sitter()) return null;
    return P.spots().find((s) => s.go && !['ut', 'dorr'].includes(s.id) && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };
  function label(ctx, s, cx) {
    if (!s?.label) return;
    const S = synligRuta(H), w = textW(SMALL, s.label) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(S.y0 + 2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(42,12,22,.94)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#c89a3a'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, s.label, x + 5, y + 3, '#ffe9b0');
  }
  const upptagen = () => !!hiss || borta || !!P.upptagen?.();
  function ritaGast(ctx, q) {
    if (q.bubbel || q.ligger) return;
    const dir = q.vand > t && !q.sitt ? (jag().x < q.x - 8 ? 'left' : jag().x > q.x + 8 ? 'right' : 'down') : q.dir;
    const fr = q.sitt ? (q.ater && Math.sin(t * 1.4 + q.x) > 0.3 ? 6 : 5) : q.gar ? [1, 3, 2, 3][Math.floor(t * 7) % 4] : Math.sin(t * 2 + q.x) > 0.9 ? 4 : 0;
    drawPerson(ctx, Math.round(q.x), Math.round(q.y), q.look, dir, fr);
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return jag().x; }, get worldY() { return jag().y; },
    get worldPlan() { return plan === 'rum' ? 'r' + g.hotell.nr : plan; },
    bedtime: P.bedtime || (() => false),
    get asleep() { return !!P.sover?.(); },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt)); t += dt; syncView();
      if (borta) return;
      if (hiss) { hiss.t += dt; hissOppen = Math.min(1, hiss.t / 0.5); fade = Math.max(0, Math.min(1, (hiss.t - 0.6) / 0.35)); if (hiss.t > 1) { byt(hiss.till); return; } }
      else { fade = Math.max(0, fade - dt * 3); if (t > 0.7) hissOppen = Math.max(0, hissOppen - dt * 1.8); }
      if (!P.sitter() && !upptagen()) walker.update(dt);
      P.update(dt);
      if (borta) return;
      for (let i = bubblor.length - 1; i >= 0; i--) if (t > bubblor[i].until) bubblor.splice(i, 1);
      cam.x += (camTarget() - cam.x) * (lockedCam !== null ? 1 : Math.min(1, dt * 6));
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0); ctx.imageSmoothingEnabled = false;
      P.bg(ctx);
      const focus = focusSpot(), list = [...folkDrawables(A, t)];
      P.items(ctx, list);
      for (const q of P.gaster()) list.push({ fy: q.y + (q.sitt ? 0.2 : 0), draw: () => ritaGast(ctx, q) });
      const s = P.sitter();
      if (s && !s.dold) list.push({ fy: s.y + 0.3, draw: () => drawPerson(ctx, s.x, s.y, P.bad ? badLook(A.avatar.look) : A.avatar.look, s.dir, s.id === 'frukost' && Math.floor(t * 2.4) % 2 ? 6 : 5) });
      else if (!s) {
        const L0 = A.avatar.look, L = P.bad ? badLook(L0) : L0;
        A.avatar.look = L; const me = selfDrawable(A, walker, t); A.avatar.look = L0;
        list.push({ fy: me.fy, draw: () => { A.avatar.look = L; try { me.draw(ctx); } finally { A.avatar.look = L0; } } });
      }
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      P.over(ctx);
      const n = P.natten?.();
      if (n) { const a = n.t < 1.6 ? n.t / 1.6 : n.t < 3.2 ? 1 : Math.max(0, 4.2 - n.t); ctx.fillStyle = `rgba(6,6,18,${(a * 0.93).toFixed(2)})`; ctx.fillRect(cx, 0, VW, H); if (n.t > 1.3 && n.t < 3.5) { const txt = $t('God natt på Pixel Hotell …'); ctxText(ctx, SMALL, txt, cx + ((VW - textW(SMALL, txt)) >> 1), 104, '#ffe9b0'); } }
      for (const b of bubblor) sayBubble(ctx, b.x, b.y, b.s, { voice: b.voice, x0: cx, x1: cx + VW });
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
      const hud = P.hud?.();
      if (hud) { const S = synligRuta(H), w = textW(SMALL, hud) + 10, x = cx + ((VW - w) >> 1); ctx.fillStyle = 'rgba(42,12,22,.92)'; ctx.fillRect(x, S.y1 - 16, w, 11); ctxText(ctx, SMALL, hud, x + 5, S.y1 - 13, '#ffe9b0'); }
      if (fade > 0) { ctx.fillStyle = `rgba(10,6,12,${fade.toFixed(2)})`; ctx.fillRect(cx, 0, VW, H); }
    },
    down(sx, sy) {
      if (upptagen()) return;
      const x = sx + cam.x, y = sy, s = spotAt(x, y);
      hover = null;
      if (P.tryck?.(x, y, s)) return;
      const sitt = P.sitter();
      if (sitt?.id && s && s.id === sitt.id) return;
      P.res();
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); borta = true; },
    _debug: {
      plan: () => plan,
      spots: () => [...P.spots(), ...gastSpots()].map((s) => ({ id: s.id, w: s.r[2] - s.r[0], h: s.r[3] - s.r[1], go: s.go || s.vatten })),
      spot: (id) => { const s = [...P.spots(), ...gastSpots()].find((q) => q.id === id); if (!s) return null; const x = (s.r[0] + s.r[2]) / 2; if (lockedCam === null && (x - cam.x < 8 || x - cam.x > VW - 8)) cam.x = Math.max(0, Math.min(W - VW, x - VW / 2)); return { x: Math.round(x - cam.x), y: Math.round((s.r[1] + s.r[3]) / 2) }; },
      act: (id) => { const s = [...P.spots(), ...gastSpots()].find((q) => q.id === id); if (!s) return false; P.res(); if (s.go) { walker.stop(); [walker.px, walker.py] = s.go; } s.act(); return true; },
      nabar: () => [...P.spots(), ...gastSpots()].filter((s) => s.go).filter((s) => { const v = walker.findPath(walker.px, walker.py, s.go[0], s.go[1]); const e = v[v.length - 1]; return !e || Math.hypot(e[0] - s.go[0], e[1] - s.go[1]) > 9; }).map((s) => s.id),
      lockCam: (x) => { lockedCam = x === null || x === undefined ? null : Math.max(0, Math.min(W - VW, x)); cam.x = camTarget(); },
      teleport: (x, y) => { P.res(); walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(jag().x), y: Math.round(jag().y) }),
      prat: () => talk.text?.() ?? null, hiss: valjVaning, sitter: () => P.sitter()?.id || null, vy: () => VW,
      ...P.debug,
    },
  };
}
