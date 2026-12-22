// 🏬 PIXELGALLERIAN – köpcentrumet på Betongvägen 5 (spelarönskemål från Nani 2026-12-22: «more places to visit, like
// a beach, a hotel and a shopping mall»).
//
// 1000 px bred, kameran följer figuren. Från vänster: ENTRÉN och INFORMATIONEN med Ines, KLÄDER och SKOR,
// LJUSGÅRDEN med önskebrunnen, LEKSAKER och ELEKTRONIK, MATTORGET med tre kök och fem bord, och PIXELARKADEN
// med klomaskinen, Kittelmullvaden och vinstdisken.
//
//   • Butikerna är stadens vanliga butiker: går man in från gången (A.galleriaFran) kommer man ut i gången igen
//     (galleriaVag i js/kopcentrum/regler.js, anropas av main.js A.go).
//   • Fontänen: en önskan om dagen för 5 kr – den slår in nästa speldag man kommer hit.
//   • Mattorget: köp en rätt, bär brickan till ett ledigt bord och ät. Hungern fylls när maten är slut.
//   • Galleriakortet: fyra stämplar om dagen (butik, önskan, mat, spel) = 25 kr. Första fulla kortet ger också ett
//     gosedjur. Tills dess pekar en pil på nästa stämpel (guiden) – den kan stängas av hos Ines eller på kortet.
//
// Regler: js/kopcentrum/regler.js · mått: karta.js · konst: konst.js · spelen: spel.js · test: tools/kopcentrum-test.mjs
import { drawPerson, makeLookRich } from '../core/people.js';
import { SMALL, ctxText, textW, hash } from '../core/floor-pix.js';
import { toast, openModal, closeModal, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { addToy, toyOf, toyNamn } from '../data/toys.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech, sayBubble } from './walkable.js';
import { $t } from '../core/i18n.js';
import * as K from '../kopcentrum/karta.js';
import * as R from '../kopcentrum/regler.js';
import * as M from '../kopcentrum/konst.js';
import { openKlo, openKittel, openVinster } from '../kopcentrum/spel.js';

const { W, H, WALL_Y, FONTAN: F } = K;

// ---------- maten ----------
const RATTER = {
  nudlar: [
    { id: 'nudelsoppa', namn: $t('🍜 Nudelsoppa'), pris: 45, mat: 32, energi: 0 },
    { id: 'dumplings', namn: $t('🥟 Dumplings'), pris: 35, mat: 24, energi: 0 },
    { id: 'riswok', namn: $t('🍚 Riswok med grönsaker'), pris: 50, mat: 38, energi: 0 },
  ],
  tacos: [
    { id: 'tacos', namn: $t('🌮 Två tacos'), pris: 45, mat: 32, energi: 0 },
    { id: 'burrito', namn: $t('🌯 Burrito'), pris: 55, mat: 42, energi: 0 },
    { id: 'nachos', namn: $t('🧀 Nachos med salsa'), pris: 30, mat: 18, energi: 0 },
  ],
  smoothie: [
    { id: 'jordgubb', namn: $t('🍓 Jordgubbssmoothie'), pris: 30, mat: 8, energi: 8 },
    { id: 'mango', namn: $t('🥭 Mangosmoothie'), pris: 30, mat: 8, energi: 8 },
    { id: 'yoghurt', namn: $t('🍦 Fryst yoghurt'), pris: 35, mat: 14, energi: 4 },
  ],
};
const ALLA_RATTER = Object.values(RATTER).flat();
const KOKNAMN = { nudlar: $t('NUDLAR'), tacos: $t('TACOS'), smoothie: $t('SMOOTHIES') };
const BUTIKNAMN = { klader: $t('KLÄDER'), skor: $t('SKOR'), leksaker: $t('LEKSAKER'), elektronik: $t('ELEKTRONIK') };
const STAMPELNAMN = { butik: $t('Gå in i en butik'), onskan: $t('Önska i fontänen'), mat: $t('Ät på mattorget'), spel: $t('Spela i arkaden') };

// ---------- folket ----------
const seeded = (str) => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const folk = (id, o = {}) => ({ ...makeLookRich(seeded('galleria-' + id)), ...o });
const BASE = { skin: '#eec3a0', style: 'short', hair: '#3b2619', beard: false, glasses: false, phones: false, bag: null, blush: false, hat: null, top: 'tee', shirt: '#f4f1ea', accent: '#f4f1ea', bottom: 'jeans', pants: '#3f5f8f', shoes: '#1c1c1c', cap: '#d9433b', build: 5, kid: false };
const look = (o) => ({ ...BASE, ...o });
const INES = look({ skin: '#c68a5c', style: 'bun', hair: '#2b1d14', glasses: 'round', top: 'jacket', shirt: '#229090', accent: '#fff8ec', bottom: 'pants', pants: '#26242c', build: 4, blush: true });
const KOCKAR = {
  nudlar: look({ skin: '#f0d0a8', style: 'short', hair: '#1d1714', shirt: '#a83a30', accent: '#fff8ec', bottom: 'pants', pants: '#26242c' }),
  tacos: look({ skin: '#b87a4a', style: 'messy', hair: '#1d1714', beard: 'stubble', shirt: '#43822e', accent: '#ffdc70', bottom: 'pants', pants: '#26242c' }),
  smoothie: look({ skin: '#8a5a3a', style: 'afro', hair: '#1d1714', shirt: '#5e3a94', accent: '#ffb0c4', bottom: 'pants', pants: '#26242c', build: 4 }),
};
const ARKADVARD = look({ skin: '#f6d7bf', style: 'side', hair: '#c0532a', phones: true, shirt: '#ffb02a', accent: '#3c2262', bottom: 'pants', pants: '#26242c' });
const stolPlats = (b, s) => { const [x, y] = K.BORD[b]; return { x: x + (s ? K.STOL : -K.STOL), y: y - 1, dir: s ? 'left' : 'right' }; };
const LEDIG = new Set(K.LEDIGA.map(([b, s]) => b + ':' + s));
// de som redan sitter och äter: varje stol som inte är ledig
const ATANDE = K.BORD.flatMap((_, b) => [0, 1].filter((s) => !LEDIG.has(b + ':' + s)).map((s, i) => ({ b, s, ...stolPlats(b, s), look: folk(`bord${b}${s}`, b === 2 && s ? { kid: true } : {}), ratt: ALLA_RATTER[(b * 4 + s * 3 + i) % 9].id, fas: b * 1.7 + s * 2.9 })));
// de som strosar i gången med påsar: punkterna de går mellan
const PUNKTER = [[70, 170], [192, 112], [250, 160], [316, 112], [334, 200], [482, 200], [528, 112], [604, 112], [660, 176], [860, 200], [968, 150], [140, 200]];
const GRANNAR = [[1, 11], [0, 2], [1, 3, 11], [2, 4], [3, 5], [4, 6, 8], [5, 7], [6, 8], [7, 9, 5], [8, 10], [9], [0, 2]];
const PASAR = ['#d85a48', '#229090', '#e8a02c', '#3a68a0', '#8a5ed0', '#f078b0'];
const nyVandrare = () => [11, 2, 4, 7, 8, 10, 3].map((p, i) => ({ mal: p, x: PUNKTER[p][0], y: PUNKTER[p][1], vila: 1 + i * 0.9, dir: 'down', pase: i % 7 === 5 ? null : PASAR[i % PASAR.length], look: folk('strosare' + i, i === 6 ? { kid: true } : {}) }));
const SNACK = [$t('Vilken fin fontän!'), $t('Jag ska bara titta … kanske.'), $t('Nudlarna luktar gott!'), $t('Har du testat klomaskinen?'), $t('Tre påsar och inte klar än.'), $t('Vi ses vid fontänen!')];
const ATSNACK = [$t('Mums!'), $t('Vill du smaka?'), $t('Bästa bordet i hela gallerian.')];
const INES_SAY = [$t('Välkommen till Pixelgallerian!'), $t('Fyll galleriakortet i dag, så får du en liten present.'), $t('Mattorget och arkaden ligger längst bort till höger.')];

let BG = null, FBAK = null;

export function makeKopcentrum(A) {
  const g = A.game, G = () => R.galleriaAv(g);
  if (!BG) { BG = M.paintGalleria(); M.vinstHyllor(BG.getContext('2d'), K.VINST.x0, K.VINST.x1 - K.VINST.x0); FBAK = M.fontanBak(); }
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const safe = () => { const s = A.view?.safe; return s && s.x1 > s.x0 ? { x0: Math.max(0, s.x0), x1: Math.min(VW, s.x1), y0: Math.max(0, s.y0 | 0), y1: Math.min(H, s.y1 || H) } : { x0: 0, x1: VW, y0: 0, y1: H }; };

  // kommer man ut ur en butik står man framför dess skyltfönster
  const fran = A.galleriaFran && K.BUTIK.find((b) => b.id === A.galleriaFran.butik);
  A.galleriaFran = null;
  const start = fran ? [(fran.d[0] + fran.d[1]) / 2, WALL_Y + 16] : [(K.ENTRE.x0 + K.ENTRE.x1) / 2, WALL_Y + 18];
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: start });
  walker.speed = 78;
  walker.setObstacles([
    [K.INFO.x0 - 2, 0, K.INFO.x1 + 2, K.INFO.fy + 2],
    [F.cx - F.rx - 1, F.cy - 8, F.cx + F.rx + 1, F.cy + F.ry + F.vagg + 1],
    [K.KOK[0].x0 - 1, 0, K.KOK[2].x1 + 2, K.DISK.fy + 2],
    ...K.BORD.map(([x, y]) => [x - K.STOL - 5, y - 8, x + K.STOL + 5, y + 1]),
    [K.KLO.x0 - 1, 0, K.KLO.x1 + 1, K.KLO.fy + 2], [K.KITTEL.x0 - 1, 0, K.KITTEL.x1 + 1, K.KITTEL.fy + 2], [K.VINST.x0 - 1, 0, W, K.VINST.fy + 2],
    ...K.BANKAR.map((b) => [b.x - 25, b.y - 9, b.x + 25, b.y + 1]),
    ...K.PALMER.map(([x, y]) => [x - 7, y - 5, x + 7, y + 1]),
  ]);
  walker.snapFree();

  let t = 0, hover = null, hoverT = 0, lockedCam = null, halsat = !!fran, stanger = false, sayIdx = 0;
  let bricka = ALLA_RATTER.find((q) => q.id === G().mat) || null;                     // rätten man bär på eller äter
  let sitter = null, ater = 0;                                                        // { x, y, dir, id, b } · sekunder kvar av måltiden
  let kast = null, stjarnor = [];                                                     // myntet på väg ner i fontänen · gnistor
  const AT_TID = 5;
  const talk = createSpeech(), bubblor = [], VANDRARE = nyVandrare();
  const prata = (x, y, s, sek = 2.4) => bubblor.push({ x, y, s, until: t + sek });
  const ines = (s, sek = 3.5) => talk.say(s, () => ({ x: 104, y: K.INFO.top - 40 }), sek, { voice: INES });
  const gnista = (x, y, n = 10) => { for (let i = 0; i < n; i++) stjarnor.push({ x, y, vx: Math.cos(i * 2.4) * (14 + (i * 7) % 22), vy: -20 - (i * 11) % 30, t: 0 }); };
  syncView();
  const camMal = () => { const s = safe(), mitt = (s.x0 + s.x1) / 2; return lockedCam ?? Math.max(-s.x0, Math.min(W - s.x1, walker.px - mitt)); };
  const klamp = (x) => Math.max(0, Math.min(W - VW, x));
  const cam = { x: klamp(camMal()) };

  // ---------- galleriakortet och guiden ----------
  function stampel(typ) {
    const r = R.stampla(g, typ);
    if (!r) return;
    play('ding');
    if (!r.fullt) { toast($t`🎫 Stämpel i galleriakortet: ${STAMPELNAMN[typ]} (${R.dagensKort(g).length}/4)`, 'good'); return; }
    const h = g.glad?.(3, '', 'galleria-kort', 3) || 0;
    let extra = '';
    if (r.forsta && toyOf('plysch-hoa')) { addToy(g, 'plysch-hoa', 1); extra = ' ' + $t`Första kortet: ${toyNamn(toyOf('plysch-hoa'))} ligger i leksakslådan hemma! 🎁`; }
    g.save(); play('fanfare'); gnista(walker.px, walker.py - 30, 16);
    toast($t`🎫 Kortet är fullt! +${fmt(R.KORT_KR)}${h ? ` +${h} 😊` : ''}` + extra, 'good');
  }
  function openKort() {
    const st = R.dagensKort(g), nasta = R.STAMPLAR.find((s) => !st.includes(s)), IK = { butik: '🛍️', onskan: '⛲', mat: '🍜', spel: '🕹️' };
    const rutor = R.STAMPLAR.map((s) => `<div style="border:2px solid ${st.includes(s) ? '#229090' : 'rgba(120,100,80,.5)'};background:${st.includes(s) ? 'rgba(74,184,176,.25)' : 'transparent'};padding:8px 4px;text-align:center"><div style="font-size:24px;${st.includes(s) ? '' : 'opacity:.45'}">${st.includes(s) ? '✅' : IK[s]}</div><div style="font-size:var(--f1)">${esc(STAMPELNAMN[s])}</div></div>`).join('');
    openModal($t('🎫 Galleriakortet'), `<p style="margin-top:0">${esc($t`Gör fyra saker i gallerian samma dag, så får du ${fmt(R.KORT_KR)} och glädje.`)}</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${rutor}</div><p style="font-size:var(--f1);margin-bottom:0">${esc(nasta ? $t('Nytt kort varje dag.') : $t('Kortet är fullt för i dag. Nytt kort i morgon!'))}</p>`, [
      ...(G().kort === 0 ? [{ label: G().guide ? $t('Dölj pilen') : $t('Visa pilen'), onClick: () => { G().guide = !G().guide; g.save(); closeModal(); } }] : []),
      { label: $t('Stäng'), onClick: closeModal }]);
  }
  const GUIDEMAL = { butik: [192, 58], onskan: [F.cx, F.cy - 54], mat: [761, 72], spel: [922, 44] };
  function guideMal() {
    const s = R.guideSteg(g);
    if (!s) return null;
    if (s === 'mat' && bricka) { if (sitter?.b !== undefined) return null; const p = stolPlats(...K.LEDIGA[0]); return [p.x, p.y - 26]; }
    return GUIDEMAL[s];
  }

  // ---------- butikerna och utgången ----------
  function inButik(id) {
    A.galleriaFran = { butik: id }; g.passTime?.(2); play('door'); stampel('butik'); A.go(id);
  }
  function ut() { play('door'); A.go('city'); }
  function kollaStangt() {
    if (stanger || R.galleriaOppen(g)) return;
    stanger = true; closeModal();
    toast($t('🏬 Gallerian stänger nu. Välkommen tillbaka i morgon kl 10!'), 'good');
    setTimeout(() => { if (A.sceneName === 'kopcentrum') ut(); }, 1200);
  }

  // ---------- informationen ----------
  function openInfo() {
    const mal = [['butik', $t('👕 Butikerna'), [192, 108]], ['onskan', $t('⛲ Önskebrunnen'), [F.cx, F.cy + F.ry + F.vagg + 8]], ['mat', $t('🍜 Mattorget'), [761, 128]], ['spel', $t('🕹️ Arkaden'), [922, 124]]];
    const dlg = openModal($t('🏬 Informationen'), `<p style="margin-top:0">${esc($t('Hej! Jag heter Ines. Vart vill du gå? Jag visar vägen.'))}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${mal.map(([id, namn]) => `<button class="btn" data-vag="${id}">${namn}</button>`).join('')}</div><p style="font-size:var(--f1);margin-bottom:0">${esc($t('Öppet varje dag kl 10–21.'))}</p>`, [{ label: $t('🎫 Galleriakortet'), cls: 'btn-go', onClick: openKort }, { label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-vag]').forEach((b) => (b.onclick = () => { const m = mal.find((q) => q[0] === b.dataset.vag)[2]; closeModal(); resUpp(); walker.walkTo(m[0], m[1]); }));
  }

  // ---------- fontänen ----------
  function openOnska() {
    if (!R.kanOnska(g)) { toast($t('⛲ Du har redan önskat i dag. Önskan slår in när du kommer hit i morgon!')); return; }
    const VAL = { lycka: $t('😊 Jag önskar mig en lycklig dag'), kraft: $t('⚡ Jag önskar mig massor av kraft'), fynd: $t('🪙 Jag önskar att jag hittar pengar') };
    const dlg = openModal($t('⛲ Önskebrunnen'), `<p style="margin-top:0">${esc($t`Kasta ett mynt (${fmt(R.MYNT)}) och önska dig något. Kom tillbaka i morgon, så slår önskan in!`)}</p>${R.ONSKNINGAR.map((o) => `<button class="btn" data-onska="${o}" style="width:100%;margin:0 0 6px" ${g.money < R.MYNT ? 'disabled' : ''}>${VAL[o]}</button>`).join('')}`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-onska]').forEach((b) => (b.onclick = () => onska(b.dataset.onska)));
  }
  function onska(typ) {
    if (!R.onska(g, typ)) return false;
    closeModal(); play('coin'); walker.dir = 'up';
    kast = { t: 0, x0: walker.px, y0: walker.py - 24, x1: F.cx + (walker.px < F.cx ? -20 : 20), y1: F.cy + 5 };
    return true;
  }
  function infria() {
    const r = R.infria(g);
    if (!r) return;
    play('fanfare'); gnista(F.cx, F.cy - 40, 18);
    toast(r.typ === 'fynd' ? $t`⛲ Din önskan slog in! Du hittade ${fmt(r.n)}.` : r.typ === 'kraft' ? $t`⛲ Din önskan slog in! +${r.n} ⚡` : $t`⛲ Din önskan slog in! +${r.n} 😊`, 'good');
  }

  // ---------- mattorget ----------
  function openKok(id) {
    if (bricka) { toast($t('🍽️ Ät upp maten på brickan först. Sätt dig vid ett ledigt bord!')); return; }
    const rad = RATTER[id].map((d) => `<button class="btn" data-ratt="${d.id}" style="display:flex;justify-content:space-between;gap:8px;width:100%;margin:0 0 6px" ${g.money < d.pris ? 'disabled' : ''}><span>${d.namn}</span><span>${fmt(d.pris)} · +${d.mat} 🍽️${d.energi ? ` +${d.energi} ⚡` : ''}</span></button>`).join('');
    const dlg = openModal(KOKNAMN[id], `<p style="margin-top:0">${esc($t('Ta brickan till ett ledigt bord och ät i lugn och ro.'))}</p>${rad}`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-ratt]').forEach((b) => (b.onclick = () => kop(b.dataset.ratt)));
  }
  function kop(id) {
    const d = ALLA_RATTER.find((q) => q.id === id);
    if (!d || bricka || g.money < d.pris) return false;
    g.money -= d.pris; bricka = d; G().mat = d.id; g.save(); play('coin'); closeModal();
    const q = K.KOK.find((k) => RATTER[k.id].includes(d));
    talk.say($t('Varsågod! Smaklig måltid!'), () => ({ x: (q.x0 + q.x1) / 2, y: K.DISK.top - 38 }), 2.4, { voice: KOCKAR[q.id] });
    return true;
  }
  function mata() {                                                                   // maten är uppäten (eller tas med när man går)
    const d = bricka; if (!d) return;
    bricka = null; ater = 0; G().mat = null;
    g.hunger = Math.min(100, (g.hunger || 0) + d.mat); g.energy = Math.min(100, (g.energy || 0) + d.energi);
    const h = g.glad?.(1, '', 'galleria-mat', 2) || 0;
    g.save(); return h;
  }
  function klarMat() { const d = bricka, h = mata(); g.passTime?.(15); play('pling'); toast(`${d.namn} · +${d.mat} 🍽️${d.energi ? ` +${d.energi} ⚡` : ''}${h ? ` +${h} 😊` : ''}`, 'good'); stampel('mat'); kollaStangt(); }
  function sattBord(b, s) {
    const p = stolPlats(b, s); sitter = { ...p, id: `stol${b}${s}`, b, s }; walker.stop(); play('click');
    if (bricka) ater = AT_TID; else toast($t('🪑 Skön stol. Köp något gott vid diskarna så kan du äta här.'));
  }
  function sattBank(k) { const b = K.BANKAR[k]; sitter = { x: b.x, y: b.y - 1, dir: 'down', id: b.id }; walker.stop(); play('click'); const h = g.glad?.(1, '', 'galleria-bank', 1) || 0; if (h) { toast($t`🪑 Skönt att vila benen. +${h} 😊`, 'good'); g.save(); } }
  function resUpp() { if (!sitter) return; sitter = null; ater = 0; walker.snapFree(); }

  // ---------- arkaden ----------
  const spela = (fn, min) => { if (fn(A)) { g.passTime?.(min); stampel('spel'); } };

  // ---------- det man kan trycka på ----------
  const SPOTS = [
    { id: 'ut', r: [K.ENTRE.x0 - 4, 26, K.ENTRE.x1 + 4, WALL_Y + 6], go: [36, WALL_Y + 14], label: $t('UT TILL STADEN'), act: ut },
    { id: 'info', r: [K.INFO.x0 - 2, 62, K.INFO.x1 + 2, K.INFO.fy + 2], go: [104, K.INFO.fy + 12], label: $t('INFORMATIONEN'), act: () => { play('click'); ines(INES_SAY[sayIdx++ % INES_SAY.length]); openInfo(); } },
    ...K.BUTIK.map((b) => ({ id: 'butik-' + b.id, r: [b.x0, 26, b.x1, WALL_Y + 4], go: [(b.d[0] + b.d[1]) / 2, WALL_Y + 12], label: BUTIKNAMN[b.id] + ' · ' + $t('GÅ IN'), act: () => inButik(b.id) })),
    { id: 'fontan', r: [F.cx - F.rx, F.cy - 50, F.cx + F.rx, F.cy + F.ry + F.vagg], go: [F.cx - 26, F.cy + F.ry + F.vagg + 8], label: $t('ÖNSKEBRUNNEN'), act: () => { play('click'); openOnska(); } },
    ...K.KOK.map((k) => ({ id: 'kok-' + k.id, r: [k.x0, 26, k.x1, K.DISK.fy], go: [(k.x0 + k.x1) / 2, K.DISK.fy + 9], label: KOKNAMN[k.id] + ' · ' + $t('BESTÄLL'), act: () => { play('click'); openKok(k.id); } })),
    ...K.LEDIGA.map(([b, s]) => { const p = stolPlats(b, s); return { id: `stol${b}${s}`, r: [p.x - 12, p.y - 22, p.x + 12, p.y + 6], go: [p.x, p.y + 10], label: $t('LEDIG STOL'), act: () => sattBord(b, s) }; }),
    ...K.BANKAR.map((b, k) => ({ id: b.id, r: [b.x - 26, b.y - 22, b.x + 26, b.y + 2], go: [b.x, b.y + 10], label: $t('BÄNK · SÄTT DIG'), act: () => sattBank(k) })),
    { id: 'klo', r: [K.KLO.x0 - 3, 48, K.KLO.x1 + 3, K.KLO.fy + 2], go: [876, K.KLO.fy + 10], label: $t('KLOMASKINEN') + ` · ${R.KLO_PRIS} KR`, act: () => spela(openKlo, 3) },
    { id: 'kittel', r: [K.KITTEL.x0 - 3, 48, K.KITTEL.x1 + 3, K.KITTEL.fy + 2], go: [922, K.KITTEL.fy + 10], label: $t('KITTELMULLVADEN') + ` · ${R.KITTEL_PRIS} KR`, act: () => spela(openKittel, 3) },
    { id: 'vinst', r: [K.VINST.x0 - 2, 44, W, K.VINST.fy + 2], go: [970, K.VINST.fy + 9], label: $t('VINSTDISKEN'), act: () => { play('click'); openVinster(A); } },
  ];
  const spotAt = (x, y) => SPOTS.find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length || sitter) return null;
    let bast = null, bd = 22;
    for (const s of SPOTS) { const d = Math.hypot(s.go[0] - walker.px, (s.go[1] - walker.py) * 1.3); if (d < bd) { bd = d; bast = s; } }
    return bast;
  };
  const gastAt = (x, y) => [...VANDRARE, ...ATANDE].find((q) => Math.abs(q.x - x) <= 11 && y > q.y - 34 && y <= q.y + 3);

  // ---------- kortet i hörnet ----------
  const kortRuta = () => { const s = safe(); return { x: s.x0 + 4, y: s.y0 + 4, w: 66, h: 22 }; };
  function drawKort(ctx, cx) {
    const q = kortRuta(), x = cx + q.x, y = q.y, st = R.dagensKort(g), f = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    f('rgba(28,18,34,.35)', 1, 2, q.w, q.h); f('#7a2420', 0, 0, q.w, q.h); f('#fffaec', 1, 1, q.w - 2, q.h - 2); f('#d85a48', 1, 1, q.w - 2, 7); f('#f07e66', 1, 1, q.w - 2, 1);
    const s = $t('KORT'); ctxText(ctx, SMALL, s, x + 4, y + 2, '#fff8ec'); const n = `${st.length}/4`; ctxText(ctx, SMALL, n, x + q.w - textW(SMALL, n) - 4, y + 2, '#ffdc70');
    R.STAMPLAR.forEach((id, i) => {
      const a = 3 + i * 15, pa = st.includes(id); f(pa ? '#229090' : '#e2d0ae', a, 9, 14, 11); f(pa ? '#4ab8b0' : '#f4e8cc', a + 1, 10, 12, 9);
      const c = pa ? '#fffaec' : '#8e7658', p = (u, v, w, h) => f(c, a + u, 9 + v, w, h);
      if (id === 'butik') { p(4, 4, 6, 5); p(5, 2, 1, 2); p(8, 2, 1, 2); p(6, 2, 2, 1); } else if (id === 'onskan') { p(3, 7, 8, 2); p(6, 3, 2, 4); p(4, 3, 1, 2); p(9, 3, 1, 2); p(5, 2, 1, 1); p(8, 2, 1, 1); } else if (id === 'mat') { p(3, 5, 8, 2); p(4, 7, 6, 2); p(5, 2, 1, 2); p(8, 2, 1, 2); } else { p(4, 7, 7, 2); p(7, 4, 1, 3); p(6, 2, 3, 2); }
    });
  }

  // ---------- det levande ----------
  function drawFontan(ctx) {
    ctx.drawImage(FBAK.c, FBAK.x, FBAK.y);
    const f = (c, x, y, w, h, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    // strålarna: fyra bågar från skålen ner i bassängen och droppar längs kanten
    for (const [dx, y1] of [[-26, 3], [-13, 8], [13, 8], [26, 3]]) for (let k = 0; k < 12; k++) {
      const u = (k / 12 + t * 0.9 + Math.abs(dx) * 0.01) % 1, x = F.cx + dx * (0.55 + u * 0.45), y = F.cy - 29 + (29 + y1) * u * u;
      f(k % 3 ? '#a8e4f4' : '#ffffff', x, y, 1, u > 0.5 ? 3 : 2, 0.9);
    }
    for (const [dx, y1] of [[-26, 3], [-13, 8], [13, 8], [26, 3]]) { const u = (t * 1.6 + dx * 0.1) % 1, b = Math.round(2 + (u < 0 ? u + 1 : u) * 5); f('#d8f4fc', F.cx + dx - b, F.cy + y1, 2, 1, 0.8); f('#d8f4fc', F.cx + dx + b - 1, F.cy + y1, 2, 1, 0.8); f('#ffffff', F.cx + dx - 1, F.cy + y1 - 1, 3, 1, 0.9); }
    // glitter på vattnet
    for (let k = 0; k < 9; k++) if (Math.floor(t * 2.4 + k * 1.7) % 3 === 0) { const a = k * 2.1, r = 0.45 + (k % 3) * 0.12; f('#ffffff', F.cx + Math.cos(a) * F.rx * r, F.cy + Math.sin(a) * F.ry * r, 2, 1, 0.8); }
    if (Math.floor(t * 1.3) % 4 === 0) { f('#ffffff', F.cx - 4, F.cy - 44, 1, 3); f('#ffffff', F.cx - 5, F.cy - 43, 3, 1); }
    ctx.globalAlpha = 1;
  }
  const paseBild = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x - 3, y, 7, 7); ctx.fillStyle = '#fffaec'; ctx.fillRect(x - 1, y + 2, 3, 2); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 3, y, 1, 7); ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - 2, y - 2, 1, 2); ctx.fillRect(x + 2, y - 2, 1, 2); ctx.fillRect(x - 1, y - 3, 3, 1); };
  function drawVandrare(ctx, v) {
    const gar = v.vila <= 0, fr = gar ? [1, 3, 2, 3][Math.floor(t * 7) % 4] : 0, hx = v.x + (v.dir === 'left' ? -3 : v.dir === 'right' ? 3 : 8);
    if (v.pase && v.dir === 'up') paseBild(ctx, Math.round(hx), Math.round(v.y - 11), v.pase);
    drawPerson(ctx, v.x, v.y, v.look, v.dir, fr);
    if (v.pase && v.dir !== 'up') paseBild(ctx, Math.round(hx), Math.round(v.y - 11), v.pase);
  }
  function drawBord(ctx, b) {
    const [x, y] = K.BORD[b]; ctx.drawImage(M.bordSprite(), x - 14, y - 21);
    for (const q of ATANDE) if (q.b === b) { const kvar = 1 - ((t * 0.035 + q.fas * 0.3) % 1); M.bricka(ctx, x + (q.s ? 6 : -6), y - 12); M.ratt(ctx, q.ratt, x + (q.s ? 6 : -6), y - 14, Math.max(0.3, kvar)); }
    if (sitter?.b === b && bricka) { const dx = sitter.s ? 6 : -6; M.bricka(ctx, x + dx, y - 12); M.ratt(ctx, bricka.id, x + dx, y - 14, ater / AT_TID); }
  }
  function drawArkadljus(ctx) {
    // neonramen runt skylten, blinkande lampor på maskinerna och skenet på mattan
    const c = ['#ff4fa8', '#3fd8e8', '#ffd84f'], x0 = K.ARKAD.x0;
    for (let i = 0; i < 18; i++) { ctx.fillStyle = c[(i + Math.floor(t * 3)) % 3]; ctx.fillRect(x0 + 6 + i * 8, 44, 3, 1); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [q, k] of [[K.KLO, '#e04898'], [K.KITTEL, '#e8b840'], [K.VINST, '#8a5ed0']]) { ctx.fillStyle = k; for (let j = 0; j < 4; j++) { ctx.globalAlpha = 0.16 - j * 0.03; ctx.fillRect(q.x0 - j * 2, q.fy + 2 + j * 3, q.x1 - q.x0 + j * 4, 3); } }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function arkadText(ctx) { const s = $t('PIXELARKADEN'), pa = Math.floor(t * 1.5) % 6 !== 0; M.neonText(ctx, s, (K.ARKAD.x0 + K.ARKAD.x1) / 2, 31, pa ? '#ffb8dc' : '#e04898'); }
  function pil(ctx, x, y) { const b = Math.round(Math.abs(Math.sin(t * 4)) * 4), f = (c, a, d, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y - b + d, w, h); }; f('#7a5214', -3, -13, 7, 8); f('#7a5214', -7, -6, 15, 2); f('#7a5214', -5, -4, 11, 2); f('#7a5214', -3, -2, 7, 2); f('#7a5214', -1, 0, 3, 2); f('#ffdc70', -2, -12, 5, 7); f('#ffdc70', -5, -6, 11, 1); f('#ffdc70', -4, -5, 9, 1); f('#ffdc70', -3, -4, 7, 1); f('#ffdc70', -2, -3, 5, 1); f('#ffdc70', -1, -2, 3, 1); f('#ffdc70', 0, -1, 1, 1); f('#fff2b0', -2, -12, 1, 6); }
  function kantpil(ctx, x, y, h) { const b = Math.round(Math.abs(Math.sin(t * 4)) * 3) * (h ? 1 : -1), s = h ? 1 : -1; for (const [c, n] of [['#7a5214', 8], ['#ffdc70', 6]]) { ctx.fillStyle = c; for (let i = 0; i < n; i++) ctx.fillRect(x + b + s * (i - (n === 8 ? 1 : 0)), y - (n - 1 - i), 1, (n - 1 - i) * 2 + 1); ctx.fillRect(Math.min(x + b, x + b - s * 7) - (n === 8 ? 1 : 0), y - (n === 8 ? 4 : 3), n === 8 ? 9 : 7, n === 8 ? 9 : 7); } }
  function label(ctx, s, cx) {
    if (!s) return;
    const sf = safe(), txt = s.id === 'fontan' && !R.kanOnska(g) ? s.label + ' · ' + $t('I MORGON') : s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + sf.x0 + 2, Math.min(cx + sf.x1 - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(sf.y0 + 28, s.r[1] - 13);
    ctx.fillStyle = 'rgba(42,24,30,.94)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#f07e66'; ctx.fillRect(x, y + 10, w, 1); ctxText(ctx, SMALL, txt, x + 5, y + 3, '#fff2b0');
  }

  let nastaPrat = 4;
  function updFolk(dt) {
    for (const v of VANDRARE) {
      if (v.vander && t < v.vander) { v.dir = walker.px < v.x - 6 ? 'left' : walker.px > v.x + 6 ? 'right' : 'down'; continue; }
      if (v.vila > 0) { v.vila -= dt; if (v.vila <= 0) { const n = GRANNAR[v.mal]; v.mal = n[(Math.random() * n.length) | 0]; v.vag = walker.findPath(v.x, v.y, ...PUNKTER[v.mal]); } continue; }
      const m = v.vag?.[0];
      if (!m) { v.vila = 2 + Math.random() * 5; v.dir = v.y < 116 ? 'up' : 'down'; continue; }
      const dx = m[0] - v.x, dy = m[1] - v.y, d = Math.hypot(dx, dy), s = 24 * dt;
      if (d <= s) { v.x = m[0]; v.y = m[1]; v.vag.shift(); continue; }
      v.x += dx / d * s; v.y += dy / d * s; v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
    nastaPrat -= dt;
    if (nastaPrat <= 0) { nastaPrat = 6 + Math.random() * 6; const syns = [...VANDRARE, ...ATANDE].filter((q) => q.x > cam.x + 30 && q.x < cam.x + VW - 30); const q = syns[(Math.random() * syns.length) | 0]; if (q) prata(q.x, q.y - 42, q.ratt ? ATSNACK[(Math.random() * 3) | 0] : SNACK[(Math.random() * SNACK.length) | 0]); }
    for (let i = bubblor.length - 1; i >= 0; i--) if (t > bubblor[i].until) bubblor.splice(i, 1);
  }
  let nastaKoll = 1.2;

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt)); t += dt; syncView();
      if (!sitter) walker.update(dt);
      if (!halsat && t > 0.7) { halsat = true; ines(INES_SAY[0]); }
      nastaKoll -= dt; if (nastaKoll <= 0) { nastaKoll = 1; infria(); kollaStangt(); }
      if (kast) { kast.t += dt; if (kast.t > 0.7) { gnista(kast.x1, kast.y1, 8); play('splash'); kast = null; toast($t('⛲ Plums! Kom tillbaka i morgon, så slår önskan in.'), 'good'); stampel('onskan'); } }
      if (sitter && bricka && sitter.b !== undefined) { const f = Math.floor(ater / 1.6); ater -= dt; if (Math.floor(ater / 1.6) !== f && ater > 0.3) play('pop'); if (ater <= 0) klarMat(); }
      for (const s of stjarnor) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; } stjarnor = stjarnor.filter((s) => s.t < 0.9);
      updFolk(dt);
      cam.x += (klamp(camMal()) - cam.x) * (lockedCam !== null ? 1 : Math.min(1, dt * 6));
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x), syns = (x, b = 40) => x > cx - b && x < cx + VW + b;
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      const fokus = focusSpot(), ljus = (id, x, y, w, h) => { if (fokus?.id === id) { ctx.fillStyle = 'rgba(255,242,176,.3)'; ctx.fillRect(x, y, w, h); } };
      for (const b of K.BUTIK) ljus('butik-' + b.id, b.d[0], 46, b.d[1] - b.d[0], WALL_Y - 46);
      ljus('ut', K.ENTRE.x0, 41, K.ENTRE.x1 - K.ENTRE.x0, WALL_Y - 41);
      if (syns(920, 100)) { drawArkadljus(ctx); arkadText(ctx); }
      const L = [...folkDrawables(A, t)], add = (fy, draw) => L.push({ fy, draw });
      add(K.INFO.top + 1, () => drawPerson(ctx, 104, K.INFO.top + 3, INES, walker.px > 150 ? 'right' : 'down', Math.sin(t * 1.4) > 0.9 ? 4 : 0));
      add(K.INFO.fy, () => { const s = M.infoSprite(); ctx.drawImage(s.c, s.x, s.y); });
      K.KOK.forEach((q, k) => { const mx = (q.x0 + q.x1) / 2 + Math.round(Math.sin(t * 0.5 + k * 2) * 5); add(K.DISK.top + 1, () => drawPerson(ctx, mx, K.DISK.top + 3, KOCKAR[q.id], 'down', Math.floor(t * 2 + k) % 5 === 0 ? 9 : 0)); add(K.DISK.fy, () => { const s = M.kokSprite(k); ctx.drawImage(s.c, s.x, s.y); if (q.id === 'nudlar') { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; ctx.fillRect(Math.round(q.x0 + 11 + Math.sin(u * 6 + i) * 2), Math.round(73 - u * 12), 2, 2); } ctx.globalAlpha = 1; } }); });
      add(F.cy + F.ry - 2, () => drawFontan(ctx));
      for (const [x, y] of K.PALMER) if (syns(x)) add(y, () => ctx.drawImage(M.palmSprite(), x - 20, y - 54));
      for (const b of K.BANKAR) add(b.y - 0.5, () => { ctx.drawImage(M.bankSprite(), b.x - 26, b.y - 26); ljus(b.id, b.x - 15, b.y - 11, 30, 4); });
      K.BORD.forEach(([, y], b) => { for (const s of [0, 1]) { const p = stolPlats(b, s); add(y - 2, () => { ctx.drawImage(M.stolSprite(s), p.x - 8, y - 21); ljus(`stol${b}${s}`, p.x - 6, y - 9, 12, 3); }); } add(y + 0.5, () => drawBord(ctx, b)); });
      for (const q of ATANDE) add(q.y, () => drawPerson(ctx, q.x, q.y, q.look, q.dir, Math.sin(t * 1.1 + q.fas) > 0.5 ? 6 : 5));
      add(K.KLO.fy, () => { ctx.drawImage(M.kloSprite(), K.KLO.x0, K.KLO.fy - 62); ljus('klo', K.KLO.x0 + 2, K.KLO.fy - 50, 28, 29); });
      add(K.KITTEL.fy, () => ctx.drawImage(M.kittelSprite(), K.KITTEL.x0, K.KITTEL.fy - 62));
      add(K.VINST.top + 1, () => drawPerson(ctx, 986, K.VINST.top + 3, ARKADVARD, walker.px < 940 ? 'left' : 'down', Math.sin(t) > 0.8 ? 4 : 0));
      add(K.VINST.fy, () => { const s = M.vinstSprite(); ctx.drawImage(s.c, s.x, s.y); });
      for (const v of VANDRARE) if (syns(v.x)) add(v.y, () => drawVandrare(ctx, v));
      if (sitter) add(sitter.y + 0.1, () => drawPerson(ctx, sitter.x, sitter.y, A.avatar.look, sitter.dir, sitter.b !== undefined && bricka ? (Math.floor(t * 2.4) % 2 ? 6 : 5) : 5));
      else { const jag = selfDrawable(A, walker, t, { carry: !!bricka }); add(jag.fy ?? walker.py, () => { const bak = walker.dir === 'up', bx = walker.px + (walker.dir === 'left' ? -8 : walker.dir === 'right' ? 8 : 0), rita = () => { M.bricka(ctx, Math.round(bx), Math.round(walker.py - 11)); M.ratt(ctx, bricka.id, Math.round(bx), Math.round(walker.py - 13)); }; if (bricka && bak) rita(); jag.draw(ctx); if (bricka && !bak) rita(); }); }
      L.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      if (kast) { const u = kast.t / 0.7, x = Math.round(kast.x0 + (kast.x1 - kast.x0) * u), y = Math.round(kast.y0 + (kast.y1 - kast.y0) * u - Math.sin(u * Math.PI) * 34), w = [4, 2, 1, 2][Math.floor(t * 16) % 4]; ctx.fillStyle = '#7a5214'; ctx.fillRect(x - (w >> 1) - 1, y - 3, w + 2, 6); ctx.fillStyle = '#ffdc70'; ctx.fillRect(x - (w >> 1), y - 2, w, 4); }
      for (const s of stjarnor) { ctx.fillStyle = (Math.floor(s.t * 12) & 1) ? '#ffffff' : '#ffdc70'; ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y), 3, 1); ctx.fillRect(Math.round(s.x), Math.round(s.y) - 1, 1, 3); }
      const mal = guideMal(), sf = safe();
      if (mal) { if (mal[0] < cx + sf.x0 + 12) kantpil(ctx, cx + sf.x0 + 14, 128, false); else if (mal[0] > cx + sf.x1 - 12) kantpil(ctx, cx + sf.x1 - 15, 128, true); else pil(ctx, mal[0], Math.max(sf.y0 + 18, mal[1])); }
      label(ctx, fokus, cx);
      for (const b of bubblor) sayBubble(ctx, b.x, b.y, b.s, { voice: false, x0: cx + sf.x0, x1: cx + sf.x1 });
      talk.draw(ctx, { x0: cx + sf.x0, x1: cx + sf.x1 });
      drawKort(ctx, cx);
    },
    down(sx, sy) {
      const q = kortRuta();
      if (sx >= q.x - 2 && sx <= q.x + q.w + 2 && sy >= q.y - 4 && sy <= q.y + q.h + 4) { play('click'); openKort(); return; }
      const x = sx + cam.x, y = sy; hover = null;
      if (kast) return;
      const s = spotAt(x, y), gast = s ? null : gastAt(x, y);   // en butik eller en maskin går före den som råkar stå framför
      if (gast) { if (VANDRARE.includes(gast)) gast.vander = t + 3; prata(gast.x, gast.y - 42, gast.ratt ? ATSNACK[(hash(gast.x | 0, t | 0) * 3) | 0] : SNACK[(hash(gast.x | 0, t | 0) * SNACK.length) | 0]); play('chirp'); return; }
      if (s) { if (sitter?.id === s.id) return; resUpp(); walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) { resUpp(); walker.walkTo(x, y); }
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { mata(); talk.clear(); sitter = null; },
    _debug: {
      spots: () => SPOTS.map((s) => s.id),
      spot: (id) => { const s = SPOTS.find((q) => q.id === id); if (!s) return null; const x = (s.r[0] + s.r[2]) / 2; cam.x = klamp(x - VW / 2); return { x: Math.round(x - cam.x), y: Math.round((s.r[1] + s.r[3]) / 2) }; },
      ruta: (id) => SPOTS.find((q) => q.id === id)?.r.slice() || null,
      act: (id) => { const s = SPOTS.find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      lockCam: (x) => { lockedCam = x === null || x === undefined ? null : klamp(x); cam.x = klamp(camMal()); },
      teleport: (x, y) => { sitter = null; walker.stop(); walker.px = x; walker.py = y; walker.snapFree(); cam.x = klamp(camMal()); },
      nara: () => SPOTS.filter((s) => !walker.walkable(...walker.nearestFree(...s.go))).map((s) => s.id),
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py), dir: walker.dir }), kortRuta,
      state: () => ({ sitter: sitter?.id || null, bricka: bricka?.id || null, ater, kast: !!kast, guide: R.guideSteg(g), mal: guideMal(), cam: cam.x, vw: VW, safe: safe(), folk: VANDRARE.length + ATANDE.length }),
      kop, onska, resUpp,
    },
  };
}
