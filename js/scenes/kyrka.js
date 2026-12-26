// ⛪ SÖDERKYRKAN – och 💒 BRÖLLOPET (Carl 2026-12-21: «Man kommer till kyrkan, det står en präst längst fram, man går
// fram dit, ingen exakt ruta, utan bara fram till prästen så ställer sig gubbarna rätt, prästen läser era vows. Sen är
// det you may kiss <spelarens namn> … en kyss utdelas med ett smack och ett stort hjärta och alla i publiken som sitter
// i stolarna i kyrkan emotar massa, säger vad fint, tårögd emoji, hjärtan emoji … sen går man ut och då står alla
// utanför och det kommer massa konfetti som personerna utanför kastar … Trycker de ja hamnar de i publiken i kyrkan,
// man ser att de sitter där, för man ser deras namnskylt»). Upplägget: docs/RELATIONER.md.
//
// Scenen har två lägen:
//   • TYST KYRKA (ingen vigsel): man går runt och tittar – prästen pratar, orgeln spelar en trudelutt, porten leder ut.
//     Är man ihop och partnern är inne erbjuder prästen «💒 Gifta er här» (js/net/brollop.js brollopVidPorten).
//   • VIGSELN: js/net/brollop.js har delat ut rollerna (A.brollop: paret eller gäst med bänkplats) och värden styr
//     faserna. samling (gästerna sätter sig, paret står vid porten) → fram (paret går själva fram mot prästen) →
//     loften (figurerna glider till sina platser, prästen läser löftena) → kyss (SMACK, det stora hjärtat, publiken
//     emotar) → ut (paret går ut längs mittgången) → konfetti (kyrktrappan: alla står på var sida och kastar konfetti,
//     paret går mellan dem) → slut («Grattis, ni är gifta!», sparat hos båda, tillbaka ut i staden vid kyrkan).
// Två bilder (js/kyrka/kyrka-art.js): INNE och UTE på 384×288. Världen får y + UTE_Y när man står ute, så att ingen
// som hänger efter ritas i fel bild. Alla i samma bröllop delar scen-nyckel (world.js myScene: away:kyrka.<bid>).
// _debug-API för tools/brollop-test.mjs.
import { drawPerson, makeLook } from '../core/people.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { toast } from '../core/ui.js';
import { play, toner } from '../core/sound.js';
import { createWalker, nameTag, emoteBubble, sayBubble, createSpeech, WALK_SEQ, synligRuta } from './walkable.js';
import { worldFolksHere, worldMyEmote, worldMySay } from '../net/world.js';
import { KY, UTE, PLATSER, utePlats, paintKyrkaInne, paintKyrkaUte, ritaAltare, ritaStake, ritaBage, ritaPredikstol, ritaBank, ritaUrna, ritaHjarta, ritaLaga, KONFETTI } from '../kyrka/kyrka-art.js';
import * as NAT from '../net/brollop.js';
import { lokalVigsel, folkVidPorten } from '../core/folkbrollop.js';   // 💒 vigseln med en invånare: samma faser, utan nät
import { $t } from '../core/i18n.js';

const { brollopVidPorten, FART } = NAT;
const { W, H, WALL_Y, KOR_Y, GANG, ALTARE, PRAST, PAR, STAKAR, PREDIK, RADER, BANK, ORGEL } = KY;
const UTE_Y = 600;                                   // världens y för dem som står på kyrktrappan
const PRASTEN = { skin: '#eec3a0', hair: '#b9b3ab', style: 'side', top: 'sweater', shirt: '#22222c', accent: '#22222c', bottom: 'pants', pants: '#22222c', shoes: '#1c1c1c', glasses: 'round', beard: false, phones: false, bag: null, hat: null, apron: false, build: 5, blush: true, kid: false };
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const hsh = (a, b) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const strH = (s) => { let h = 7; for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
const EMOTES = ['🥹', '😭', '💕', '❤️', '💍', '👏', '🥰', '💖'];
const ROP = [$t('Vad fint!'), $t('Grattis!'), $t('Åh …'), $t('Så vackert!'), $t('Hurra!'), $t('Jag gråter!'), $t('Bravo!')];
const PRAST_TYST = [
  $t('Välkommen till Söderkyrkan. Här är det alltid tyst och svalt.'),
  $t('Vill två som är ihop gifta sig? Kom hit samtidigt, så ordnar jag vigseln – och hela staden blir bjuden.'),
  $t('Orgeln är från 1887. Tryck på den, så får du höra.'),
];
// låtarna (fria att spela: Wagners brudkör 1850 och Mendelssohns bröllopsmarsch 1842)
const B4 = 0.5;
const BRUDKOR = [[262, 0, 0.45], [349, B4, 0.36], [349, B4 * 1.75, 0.12], [349, B4 * 2, 0.9], [262, B4 * 4, 0.45], [392, B4 * 5, 0.36], [330, B4 * 5.75, 0.12], [349, B4 * 6, 0.9]];
const MARSCH = [[523, 0, 0.1], [523, 0.13, 0.1], [523, 0.26, 0.1], [523, 0.39, 0.5], [659, 0.95, 0.1], [659, 1.08, 0.1], [659, 1.21, 0.1], [659, 1.34, 0.5], [784, 1.9, 0.1], [784, 2.03, 0.1], [784, 2.16, 0.1], [1047, 2.29, 0.9], [784, 2.29, 0.9], [659, 2.29, 0.9]];
const TRUDELUTT = [[392, 0, 0.3], [440, 0.3, 0.3], [494, 0.6, 0.3], [523, 0.9, 0.6], [392, 0.9, 0.6], [330, 0.9, 0.6]];

export function makeKyrka(A) {
  const g = A.game;
  const { brollopLage, brollopTid, brollopBorja, brollopFramme, brollopLamna, onBrollop, FASTID } = lokalVigsel() || NAT;
  const vigsel = !!brollopLage();                    // byggd för en vigsel? (annars den tysta kyrkan)
  const B0 = brollopLage();
  let VW = 384, VH = 216;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); VH = Math.max(160, Math.min(A.H || 216, H)); };
  syncView();
  const start = B0?.roll === 'par' ? [B0.idx === 0 ? 184 : 200, 272] : [192, 270];
  const walker = createWalker({ W, H, left: 10, right: W - 10, top: WALL_Y + 3, bottom: H - 3, spawn: start });
  walker.speed = 66;
  const hinder = [
    [ALTARE.x - 32, WALL_Y, ALTARE.x + 32, ALTARE.y + 2],
    [PREDIK.x - 15, PREDIK.y - 12, PREDIK.x + 15, PREDIK.y + 2],
    [ORGEL.x0 + 12, WALL_Y, ORGEL.x1 - 12, WALL_Y + 6],
    ...STAKAR.map((s) => [s.x - 6, s.y - 4, s.x + 6, s.y + 2]),
    [PRAST.x - 6, PRAST.y - 5, PRAST.x + 6, PRAST.y + 1],
    [KY.BAGE.x0 - 3, KY.BAGE.y - 3, KY.BAGE.x0 + 4, KY.BAGE.y + 1], [KY.BAGE.x1 - 3, KY.BAGE.y - 3, KY.BAGE.x1 + 4, KY.BAGE.y + 1],
    ...BANK.flatMap((b) => RADER.map((ry) => [b.x0 - 2, ry - 12, b.x1 + 2, ry + 5])),
  ];
  walker.setObstacles(hinder);
  walker.snapFree();
  let t = 0, hover = null, kollatPorten = false, sayIdx = 0, klar = false;
  let bild = 'inne';                                 // 'inne' | 'ute'
  let fasSedd = null, startPos = [null, null];
  const sagt = new Set();                            // replikerna och ljuden som redan har gått i den här fasen
  const talk = createSpeech();
  const konfetti = [], hjartan = [];
  const cam = { y: 0 };
  const fade = { a: 1, phase: 2, cb: null };
  function go(cb) { if (fade.phase === 1) return; fade.phase = 1; fade.cb = cb; }
  const pSay = (s, secs = 5) => talk.say(s, () => ({ x: PRAST.x, y: PRAST.y - 44 }), secs, { voice: PRASTEN });
  const INNEbg = paintKyrkaInne();
  let UTEbg = null;

  // ---------- publiken: påhittade gäster så att kyrkan inte är tom (bara när det är vigsel) ----------
  const NPC = [];
  const hen = B0?.lokal ? { x: 200, y: 270, dir: 'up', gar: false, look: B0.inv.look, av: { name: B0.inv.namn, look: B0.inv.look, color: '#ffb3c4' } } : null;   // invånaren man gifter sig med
  if (hen) B0.gaster.forEach((q, nr) => NPC.push({ nr, look: q.look, i: nr + 100 }));   // de man känner bäst sitter längst fram
  else if (vigsel) {
    const R = lcg(strH(B0.bid) || 1848), tagna = new Set();
    for (let k = 0; k < 15; k++) {
      let nr; do { nr = 3 + ((R() * 37) | 0); } while (tagna.has(nr));
      tagna.add(nr);
      const look = makeLook(R); if (k % 5 === 4) look.kid = true;
      NPC.push({ nr, look, i: k + 100 });
    }
  } else {
    const R = lcg(1887);                                 // den tysta kyrkan: ett par besökare i bänkarna
    for (const nr of [9, 22, 30]) NPC.push({ nr, look: makeLook(R), i: nr + 100 });
  }

  // ---------- vigselns läge ----------
  const Bz = () => (vigsel ? brollopLage() : null);
  const fasNu = () => Bz()?.fas || null;
  const skriptad = (f) => f === 'loften' || f === 'kyss' || f === 'ut' || f === 'konfetti' || f === 'slut';
  const names = () => { const b = Bz() || B0; return [b?.par?.[0]?.namn || '?', b?.par?.[1]?.namn || '?']; };
  // var paret står i de skriptade faserna: { x, y, dir, gar }
  function parPos(idx, f, tt) {
    const s = idx === 0 ? -1 : 1, slot = PAR[idx];
    if (f === 'loften') {
      const p0 = startPos[idx] || { x: slot.x, y: slot.y + 40 }, k = Math.min(1, tt / 1.4), e = k * k * (3 - 2 * k);
      return { x: p0.x + (slot.x - p0.x) * e, y: p0.y + (slot.y - p0.y) * e, dir: k < 1 ? (Math.abs(slot.x - p0.x) > Math.abs(slot.y - p0.y) ? (slot.x < p0.x ? 'left' : 'right') : slot.y < p0.y ? 'up' : 'down') : tt > 22 ? (idx === 0 ? 'right' : 'left') : 'up', gar: k < 1 };
    }
    if (f === 'kyss') {
      const lut = Math.max(0, Math.min(1, (tt - 3) / 0.8)), ater = tt > 9 ? Math.min(1, (tt - 9) / 0.6) : 0;
      return { x: slot.x - s * 8 * (lut - ater) , y: slot.y, dir: idx === 0 ? 'right' : 'left', gar: false, kyss: lut >= 1 && !ater };
    }
    if (f === 'ut') {
      const gx = 192 + s * 8;
      if (tt < 0.7) return { x: slot.x, y: slot.y, dir: 'down', gar: false };
      const d = (tt - 0.7) * 30, k = Math.min(1, d / 14);
      return { x: slot.x + (gx - slot.x) * k, y: Math.min(H + 6, slot.y + d), dir: 'down', gar: true };
    }
    // ute på trappan: från porten ner längs grusgången mellan gästerna
    const gx = 192 + s * 9, y1 = 250;
    if (f === 'konfetti') { const y = Math.min(y1, UTE.PORT.y + 2 + tt * 12.5); return { x: gx, y, dir: y >= y1 && tt > 9.6 ? (idx === 0 ? 'right' : 'left') : 'down', gar: y < y1 }; }
    return { x: gx, y: y1, dir: idx === 0 ? 'right' : 'left', gar: false };
  }
  // fasen byttes (eller scenen byggdes mitt i en fas)
  function nyFas(f) {
    const b = Bz(); if (!b) return;
    sagt.clear(); talk.clear();
    if (f === 'loften') {
      const folk = worldFolksHere(A);
      for (let i = 0; i < 2; i++) {
        if (b.roll === 'par' && b.idx === i) startPos[i] = { x: walker.px, y: walker.py };
        else if (hen) startPos[i] = { x: hen.x, y: hen.y };
        else { const q = folk.find((x) => x.id === b.par[i].id); startPos[i] = q && q.y < UTE_Y - 100 ? { x: q.x, y: q.y } : { x: PAR[i].x, y: PAR[i].y + 30 }; }
      }
      walker.stop();
    }
    if (f === 'konfetti' || f === 'slut') { if (bild !== 'ute') { bild = 'ute'; UTEbg = UTEbg || paintKyrkaUte(); fade.a = 1; fade.phase = 2; cam.y = 0; } }
    if (f === 'slut') {
      play('fanfare');
      const [n1, n2] = names();
      toast(b.roll === 'par' ? $t('💍 Grattis, ni är gifta!') : $t`💍 ${n1} och ${n2} är gifta! Grattis!`, 'good');
    }
  }
  // en gång per fas: repliker och ljud som går vid en viss tid
  const vid = (nyckel, tid, tt, fn) => { if (tt >= tid && !sagt.has(nyckel)) { sagt.add(nyckel); if (tt < tid + 4) fn(); } };
  function ceremoni(b, f, tt) {
    const [n1, n2] = names();
    if (f === 'samling') vid('s0', 0.6, tt, () => pSay(b.roll === 'par' ? $t('Välkomna! Vi väntar en liten stund medan gästerna sätter sig.') : $t('Välkommen! Sätt dig, vi börjar strax.'), 4.5 / FART + 1));
    if (f === 'fram') {
      vid('f0', 0.2, tt, () => { toner(BRUDKOR, { type: 'triangle', vol: 0.1 }); toner(BRUDKOR.map(([hz, a, d]) => [hz / 2, a, d]), { type: 'sine', vol: 0.08 }); });
      vid('f1', 0.4, tt, () => pSay($t`Kom fram, ${n1} och ${n2}!`, 4 / FART + 1));
    }
    if (f === 'loften') {
      const L = (k, tid, s, len = 5) => vid(k, tid, tt, () => pSay(s, len / FART + 0.6));
      L('l1', 1.5, $t`Kära vänner! Vi är här i dag för att viga ${n1} och ${n2}.`);
      L('l2', 7, $t`${n1}, lovar du att älska ${n2} i regn och i solsken, och att alltid dela med dig av sista glassen?`, 5.3);
      vid('j1', 12.5, tt, () => play('ok'));
      L('l3', 14.5, $t`${n2}, lovar du att älska ${n1} i vått och torrt, och att aldrig somna osams?`, 5.3);
      vid('j2', 20, tt, () => play('ok'));
      L('l4', 22, $t('Då förklarar jag er nu för gifta!'), 4.6);
      vid('l5', 22.2, tt, () => play('ding'));
    }
    if (f === 'kyss') {
      vid('k0', 0.1, tt, () => pSay($t`Du får nu kyssa ${n2}!`, 3 / FART + 0.6));
      vid('k1', 3.8, tt, () => { play('pop'); toner([[1400, 0, 0.05], [900, 0.05, 0.09], [1800, 0.16, 0.05]], { type: 'sine', vol: 0.14 }); for (let k = 0; k < 10; k++) hjartan.push({ x: 192 + (Math.random() - 0.5) * 30, y: PAR[0].y - 30, vx: (Math.random() - 0.5) * 26, vy: -18 - Math.random() * 26, liv: 2.4 + Math.random() * 1.5, r: 3 + ((Math.random() * 3) | 0) }); });
      vid('k2', 4.6, tt, () => play('fanfare'));
      if (tt > 4 && Math.random() < 0.05) hjartan.push({ x: 192 + (Math.random() - 0.5) * 60, y: PAR[0].y - 20, vx: (Math.random() - 0.5) * 14, vy: -14 - Math.random() * 16, liv: 2.5, r: 3 });
    }
    if (f === 'ut') vid('u0', 0.3, tt, () => { toner(MARSCH, { type: 'square', vol: 0.06 }); toner(MARSCH.map(([hz, a, d]) => [hz / 2, a, d]), { type: 'triangle', vol: 0.08 }); });
    if (f === 'ut' && tt > FASTID.ut - 1 && fade.phase !== 1) { fade.phase = 1; fade.cb = null; }      // tona ner inför trappan
    if (f === 'konfetti') {
      vid('c0', 0.2, tt, () => play('fanfare'));
      if (Math.floor(tt * 2.2) !== Math.floor((tt - 0.05) * 2.2) && Math.random() < 0.6) play('shake');
    }
  }
  // konfettin: kastas i bågar från gästerna in över gången, och singlar ner
  function kasta(dt, f, tt) {
    if (f === 'konfetti' || (f === 'slut' && tt < 3.5)) {
      const kastare = uteGaster();
      for (const q of kastare) if (Math.random() < dt * 5) {
        const mot = q.x < 192 ? 1 : -1;
        for (let k = 0; k < 5; k++) konfetti.push({ x: q.x + mot * 4, y: q.y - 30, z: 0, vx: mot * (18 + Math.random() * 46), vy: -(40 + Math.random() * 50), c: KONFETTI[(Math.random() * KONFETTI.length) | 0], liv: 2.2 + Math.random() * 1.6, fas: Math.random() * 6, w: Math.random() < 0.35 ? 2 : 1 });
      }
      for (let k = 0; k < 3; k++) if (Math.random() < dt * 30) konfetti.push({ x: 110 + Math.random() * 164, y: cam.y - 4, vx: (Math.random() - 0.5) * 20, vy: 20 + Math.random() * 20, c: KONFETTI[(Math.random() * KONFETTI.length) | 0], liv: 5, fas: Math.random() * 6, w: Math.random() < 0.35 ? 2 : 1, regn: true });
    }
    for (let i = konfetti.length - 1; i >= 0; i--) {
      const p = konfetti[i];
      p.liv -= dt; p.fas += dt * 9;
      p.vy = Math.min(34, p.vy + (p.regn ? 0 : 120) * dt); p.vx *= 1 - dt * 1.6;
      p.x += (p.vx + Math.sin(p.fas) * 10) * dt; p.y += p.vy * dt;
      if (p.liv <= 0 || p.y > H + 4) konfetti.splice(i, 1);
    }
    if (konfetti.length > 900) konfetti.splice(0, konfetti.length - 900);
    for (let i = hjartan.length - 1; i >= 0; i--) { const p = hjartan[i]; p.liv -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - dt * 0.5; if (p.liv <= 0) hjartan.splice(i, 1); }
  }
  // alla som står på trappan (påhittade + riktiga + jag själv om jag är gäst): var de står
  function uteGaster() {
    const b = Bz(), out = NPC.map((n) => utePlats(n.nr));
    if (b?.roll === 'gast') out.push(utePlats(b.nr));
    for (const q of worldFolksHere(A)) if (q.y >= UTE_Y - 100 && !b?.par?.some((p) => p.id === q.id)) out.push({ x: q.x, y: q.y - UTE_Y });
    return out;
  }
  // invånaren går bredvid en fram till prästen (i mittgången, aldrig in i bänkarna)
  function foljMed(dt) {
    const sida = walker.py > KOR_Y + 16 ? Math.max(GANG.x0 + 6, Math.min(GANG.x1 - 6, walker.px + 16)) : walker.px + 16;
    const tx = Math.abs(sida - walker.px) < 9 ? walker.px - 14 : sida, dx = tx - hen.x, dy = walker.py - hen.y, d = Math.hypot(dx, dy), s = 66 * dt;
    hen.gar = d > (hen.gar ? 1 : 5);
    if (!hen.gar) { hen.dir = walker.path.length ? walker.dir : 'up'; return; }
    hen.x += dx / d * Math.min(s, d); hen.y += dy / d * Math.min(s, d);
    hen.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }
  // publikens emotes i omgångar: vem som visar vad just nu (i = personens nummer) → { e } | { s } | null
  function publik(i, f, tt) {
    const jubel = (f === 'kyss' && tt > 3.9) || f === 'ut' || f === 'konfetti' || f === 'slut';
    if (!jubel) { if (f === 'loften' && tt > 22.5) { const o = Math.floor(tt / 1.4); return hsh(i, o) < 0.25 ? { e: ['🥹', '💕'][o % 2] } : null; } return null; }
    const o = Math.floor((t + (i % 7) * 0.23) / 1.5), v = hsh(i, o + 31);
    if ((t + (i % 7) * 0.23) % 1.5 > 1.25) return null;                    // (en liten paus mellan omgångarna)
    if (v < 0.09) return { s: ROP[(hsh(i, o + 7) * ROP.length) | 0] };
    if (v < 0.62) return { e: EMOTES[(hsh(i, o + 3) * EMOTES.length) | 0] };
    return null;
  }

  // ---------- den tysta kyrkan: platserna man kan trycka på ----------
  function ut() { play('door'); go(() => A.go('city')); }
  const spots = () => (vigsel ? [] : [
    { id: 'prast', r: [PRAST.x - 9, PRAST.y - 40, PRAST.x + 9, PRAST.y + 2], go: [PRAST.x, PRAST.y + 14], label: $t('PRÄSTEN'), act: () => { play('knock'); if (folkVidPorten(A)) return; const r = g?.relation; if (r?.status === 'par') { brollopVidPorten(A); if (!document.querySelector('#modal:not(.hidden)')) pSay($t`När du och ${r.namn} är inne samtidigt kan jag viga er. Kom hit då!`); } else if (r?.status === 'gift') pSay($t`Vad roligt att se dig! Hälsa ${r.namn} så gott.`); else pSay(PRAST_TYST[sayIdx++ % PRAST_TYST.length]); } },
    { id: 'orgel', r: [ORGEL.x0, 10, ORGEL.x1, WALL_Y], go: [(ORGEL.x0 + ORGEL.x1) / 2, WALL_Y + 12], label: $t('ORGELN'), act: () => { toner(TRUDELUTT, { type: 'square', vol: 0.06 }); toner(TRUDELUTT.map(([hz, a, d]) => [hz / 2, a, d]), { type: 'triangle', vol: 0.09 }); toast($t('🎹 Orgeln brusar genom kyrkan.')); } },
    { id: 'ljus', r: [STAKAR[1].x - 8, STAKAR[1].y - 48, STAKAR[1].x + 8, STAKAR[1].y + 2], go: [STAKAR[1].x, STAKAR[1].y + 10], label: $t('LJUSEN'), act: () => { play('ding'); toast($t('🕯️ Ljusen fladdrar stilla. Det är fridfullt här.')); } },
    { id: 'ut', r: [GANG.x0 - 14, H - 16, GANG.x1 + 14, H], go: [192, H - 6], label: $t('UT TILL STADEN'), act: ut },
  ]);
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  // värdens knapp «Börja vigseln» (i skärmens koordinater)
  const knapp = () => { const b = Bz(); if (!b || b.fas !== 'samling' || b.idx !== 0 || b.roll !== 'par') return null; const s = $t('BÖRJA VIGSELN'), S = synligRuta(VH), w = textW(SMALL, s) + 24; return { x: (VW - w) >> 1, y: S.y1 - 24, w, h: 15, s }; };

  const av = unsub();
  function unsub() {
    if (!vigsel) return () => {};
    return onBrollop((h) => {
      if (h === 'avbrutet' && A.scene === scen && !klar) { klar = true; A.go('city'); }
    });
  }

  // ---------- ritarna ----------
  // en figur med namnskylt, emote och pratbubbla
  function figur(ctx, x, y, look, dir, frame, o = {}) {
    drawPerson(ctx, x, y, look, dir, frame);
    if (o.av) nameTag(ctx, x, y - (o.sitter ? 47 : 50), o.av);
    const lyft = o.av ? 58 : 46;
    if (o.say) sayBubble(ctx, x, y - lyft - 2, o.say, { voice: o.rost ?? look, w: 64 });
    else if (o.emote) emoteBubble(ctx, x, y - lyft, o.emote);
  }
  // prästkragen och stolan ovanpå den svarta kaftanen
  function prast(ctx, pratar) {
    const x = PRAST.x, y = PRAST.y;
    drawPerson(ctx, x, y, PRASTEN, 'down', pratar ? (Math.floor(t * 5) % 2 ? 11 : 0) : (Math.sin(t * 1.4) > 0.9 ? 4 : 0));
    ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - 1, y - 24, 3, 1);
    ctx.fillStyle = '#e8c040'; ctx.fillRect(x - 4, y - 23, 2, 11); ctx.fillRect(x + 3, y - 23, 2, 11);
    ctx.fillStyle = '#a88420'; ctx.fillRect(x - 3, y - 23, 1, 11); ctx.fillRect(x + 4, y - 23, 1, 11);
    ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - 4, y - 14, 2, 1); ctx.fillRect(x + 3, y - 14, 2, 1);
  }
  const gangFrame = (gar, s = 0) => (gar ? WALK_SEQ[Math.floor(t * 8.5) % 4] : (Math.sin(t * 2 + s) > 0.9 ? 4 : 0));

  const scen = {
    viewMax: { w: W, h: H },
    get worldX() { return bild === 'ute' ? jagUte().x : jagPos().x; },
    get worldY() { return bild === 'ute' ? jagUte().y + UTE_Y : jagPos().y; },
    get worldSit() { const b = Bz(); return b?.roll === 'gast' && bild === 'inne' ? 'up' : null; },
    update(dt) {
      t += dt; syncView();
      if (fade.phase === 1) { fade.a = Math.min(1, fade.a + dt * 2.6); if (fade.a >= 1) { fade.phase = 0; const cb = fade.cb; fade.cb = null; if (cb) { cb(); return; } } }
      else if (fade.phase === 2) { fade.a = Math.max(0, fade.a - dt * 1.8); if (fade.a <= 0) fade.phase = 0; }
      const b = Bz();
      if (vigsel && !b) { if (!klar) { klar = true; A.go('city'); } return; }
      if (b) {
        const f = b.fas, tt = brollopTid();
        if (f !== fasSedd) { fasSedd = f; nyFas(f); }
        ceremoni(b, f, tt);
        kasta(dt, f, tt);
        if (b.roll === 'par') {
          if (skriptad(f)) { const p = parPos(b.idx, f, tt); if (bild === 'inne') { walker.px = p.x; walker.py = Math.min(H - 3, p.y); } walker.path = []; walker.dir = p.dir; }
          else {
            walker.update(dt);
            if (hen) foljMed(dt);
            if (f === 'fram' && walker.py < KOR_Y + 24 && Math.abs(walker.px - 192) < 72) brollopFramme();
          }
        }
        if (f === 'slut' && tt > FASTID.slut && !klar) { klar = true; go(() => { brollopLamna(); A.go('city'); }); }
      } else {
        walker.update(dt);
        if (!kollatPorten && t > 0.9 && !A.attract) { kollatPorten = true; brollopVidPorten(A); folkVidPorten(A); }
      }
      // kameran: följer det man ska titta på (sig själv, paret eller altaret)
      const S = synligRuta(VH), fy = fokusY();
      const mal = Math.max(0, Math.min(H - VH + (VH - S.y1), fy - S.y0 - S.h * 0.62));
      cam.y += (mal - cam.y) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const cy = Math.round(cam.y), ox = (VW - W) >> 1;
      ctx.fillStyle = '#1a1216'; ctx.fillRect(0, 0, VW, VH);
      ctx.save(); ctx.translate(ox, -cy);
      const b = Bz(), f = b?.fas || null, tt = b ? brollopTid() : 0;
      const items = [];
      const folk = worldFolksHere(A);
      const parId = b ? b.par.map((p) => p.id) : [];
      if (bild === 'inne') {
        ctx.drawImage(INNEbg, 0, 0);
        // ljusens sken
        ctx.globalCompositeOperation = 'lighter';
        for (const [lx, ly, r] of [[ALTARE.x - 16, ALTARE.y - 40, 26], [ALTARE.x + 16, ALTARE.y - 40, 26], [STAKAR[0].x, STAKAR[0].y - 46, 30], [STAKAR[1].x, STAKAR[1].y - 46, 30]]) { const k = 0.2 + Math.sin(t * 5 + lx) * 0.03, gr = ctx.createRadialGradient(lx, ly, 1, lx, ly, r); gr.addColorStop(0, `rgba(255,220,140,${k.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = gr; ctx.fillRect(lx - r, ly - r, r * 2, r * 2); }
        ctx.globalCompositeOperation = 'source-over';
        items.push({ fy: ALTARE.y, draw: () => ritaAltare(ctx, t) });
        items.push({ fy: PRAST.y, draw: () => prast(ctx, !!talk.text()) });
        items.push({ fy: KY.BAGE.y, draw: () => ritaBage(ctx) });
        STAKAR.forEach((s, i) => items.push({ fy: s.y, draw: () => ritaStake(ctx, s.x, s.y, t, i * 3) }));
        items.push({ fy: PREDIK.y, draw: () => ritaPredikstol(ctx) });
        for (let s = 0; s < 2; s++) for (const ry of RADER) items.push({ fy: ry + 3, draw: () => ritaBank(ctx, s, ry) });
        // publiken i bänkarna (påhittade gäster ger plats åt riktiga på samma plats)
        const upptagna = folk.filter((q) => q.y < UTE_Y - 100).map((q) => [q.tx ?? q.x, q.ty ?? q.y]);
        if (b?.roll === 'gast') upptagna.push([PLATSER[b.nr].x, PLATSER[b.nr].y]);
        for (const n of NPC) {
          const p = PLATSER[n.nr];
          if (upptagna.some(([x, y]) => Math.abs(x - p.x) < 12 && Math.abs(y - p.y) < 6)) continue;
          const e = publik(n.i, f, tt);
          items.push({ fy: p.y, draw: () => figur(ctx, p.x, p.y - 1, n.look, 'up', 5, { emote: e?.e, say: e?.s }) });
        }
      } else {
        ctx.drawImage(UTEbg, 0, 0);
        items.push({ fy: UTE.MARK_Y + 2, draw: () => { ritaUrna(ctx, 136, UTE.MARK_Y + 2); ritaUrna(ctx, 248, UTE.MARK_Y + 2); } });
        const upptagna = folk.filter((q) => q.y >= UTE_Y - 100).map((q) => [q.tx ?? q.x, (q.ty ?? q.y) - UTE_Y]);
        if (b?.roll === 'gast') { const p = utePlats(b.nr); upptagna.push([p.x, p.y]); }
        for (const n of NPC) {
          const p = utePlats(n.nr);
          if (upptagna.some(([x, y]) => Math.abs(x - p.x) < 8 && Math.abs(y - p.y) < 6)) continue;
          const e = publik(n.i, f, tt), kastar = Math.sin(t * 6 + n.i) > 0.2;
          items.push({ fy: p.y, draw: () => figur(ctx, p.x, p.y, n.look, p.sida === 0 ? 'right' : 'left', kastar ? 10 : 0, { emote: e?.e, say: e?.s }) });
        }
      }
      // paret (i de skriptade faserna står båda där skriptet säger – annars där de själva går)
      const ritaPar = (idx, av2, look, mig) => {
        const p = parPos(idx, f, tt);
        if ((bild === 'ute') !== (f === 'konfetti' || f === 'slut')) return;
        const ja = f === 'loften' && ((idx === 0 && tt > 12.5 && tt < 14.4) || (idx === 1 && tt > 20 && tt < 21.9));
        const glad = (f === 'kyss' && tt > 9.5) || f === 'slut';
        items.push({ fy: p.y + (idx ? 0.1 : 0), draw: () => figur(ctx, p.x, p.y, look, p.dir, glad && Math.sin(t * 7 + idx) > 0 ? 10 : gangFrame(p.gar, idx), { av: av2, say: ja ? $t('JA!') : (mig ? worldMySay() : null), emote: mig ? worldMyEmote() : null, rost: mig ? 'self' : look }) });
      };
      for (const q of folk) {
        const pi = parId.indexOf(q.id);
        if (pi >= 0 && skriptad(f)) { ritaPar(pi, q.av, q.av.look, false); continue; }
        const ute = q.y >= UTE_Y - 100;
        if (ute !== (bild === 'ute')) continue;
        const y = ute ? q.y - UTE_Y : q.y;
        const gast = b && pi < 0, e = gast && !q.emote && !q.say ? publik(strH(q.id) & 1023, f, tt) : null;
        if (ute) { const kastar = Math.sin(t * 6 + q.x) > 0.2; items.push({ fy: y, draw: () => figur(ctx, q.x, y, q.av.look, q.x < 192 ? 'right' : 'left', kastar ? 10 : 0, { av: q.av, emote: q.emote || e?.e, say: q.say || e?.s }) }); }
        else if (q.sit && !q.walking) items.push({ fy: y, draw: () => figur(ctx, q.x, y - 1, q.av.look, 'up', 5, { av: q.av, sitter: true, emote: q.emote || e?.e, say: q.say || e?.s }) });
        else items.push({ fy: y, draw: () => figur(ctx, q.x, y, q.av.look, 'down', gangFrame(q.walking, q.x), { av: q.av, emote: q.emote, say: q.say }) });
      }
      if (hen && b) {   // invånaren jag gifter mig med
        if (skriptad(f)) ritaPar(1, hen.av, hen.look, false);
        else items.push({ fy: hen.y, draw: () => figur(ctx, hen.x, hen.y, hen.look, hen.dir, gangFrame(hen.gar, 1), { av: hen.av }) });
      }
      // jag själv
      if (b?.roll === 'par' && skriptad(f)) ritaPar(b.idx, A.avatar, A.avatar.look, true);
      else if (b?.roll === 'gast') {
        const e = !worldMyEmote() && !worldMySay() ? publik(977, f, tt) : null;
        if (bild === 'inne') { const p = PLATSER[b.nr]; items.push({ fy: p.y, draw: () => figur(ctx, p.x, p.y - 1, A.avatar.look, 'up', 5, { av: A.avatar, sitter: true, emote: worldMyEmote() || e?.e, say: worldMySay() || e?.s, rost: 'self' }) }); }
        else { const p = utePlats(b.nr), kastar = Math.sin(t * 6) > 0.2; items.push({ fy: p.y, draw: () => figur(ctx, p.x, p.y, A.avatar.look, p.sida === 0 ? 'right' : 'left', kastar ? 10 : 0, { av: A.avatar, emote: worldMyEmote() || e?.e, say: worldMySay() || e?.s, rost: 'self' }) }); }
      } else if (bild === 'inne') {
        const visaNamn = folk.length > 0 || !!b;
        items.push({ fy: walker.py, draw: () => figur(ctx, walker.px, walker.py, A.avatar.look, walker.dir, gangFrame(walker.path.length > 0), { av: visaNamn ? A.avatar : null, emote: worldMyEmote(), say: worldMySay(), rost: 'self' }) });
      }
      items.sort((a, z) => a.fy - z.fy).forEach((d) => d.draw());
      // «gå fram»-pilen över koret
      if (b?.roll === 'par' && f === 'fram' && walker.py > KOR_Y + 24) { const py = KOR_Y + 8 + Math.round(Math.sin(t * 5) * 2); ctx.fillStyle = '#2a1c1e'; ctx.fillRect(188, py - 1, 9, 9); for (let k = 0; k < 5; k++) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(192 - k, py + k, k * 2 + 1, 1); } ctx.fillStyle = '#ffd23f'; ctx.fillRect(191, py + 5, 3, 3); }
      // kyssen: SMACK och det stora hjärtat som pulserar
      if (f === 'kyss' && tt > 3.8 && bild === 'inne') {
        const k = tt - 3.8, puls = 13 + Math.round(Math.sin(k * 6) * 2) + Math.min(4, k * 14 | 0);
        ritaHjarta(ctx, 192, PAR[0].y - 62 - Math.min(6, k * 3), k < 0.3 ? 4 + k * 40 : puls);
        if (k < 2.2) { const s = $t('SMACK!'), sw = textW(BIG, s, 2), sx = 192 - (sw >> 1) + Math.round(Math.sin(k * 30) * (k < 0.5 ? 2 : 0)), sy = PAR[0].y - 36; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 2], [2, 2]]) ctxText(ctx, BIG, s, sx + dx, sy + dy, '#5a0c1c', 2); ctxText(ctx, BIG, s, sx, sy, '#fff8ec', 2); }
      }
      for (const p of hjartan) { ctx.globalAlpha = Math.min(1, p.liv); ritaHjarta(ctx, p.x, p.y, p.r); } ctx.globalAlpha = 1;
      if (bild === 'ute') for (const p of konfetti) { ctx.fillStyle = p.c; const bred = Math.sin(p.fas) > 0 ? p.w + 1 : p.w; ctx.fillRect(Math.round(p.x), Math.round(p.y), bred, Math.sin(p.fas) > 0 ? p.w : p.w + 1); }
      if (bild === 'inne') talk.draw(ctx, { x0: 0, x1: W });
      ctx.restore();
      // ---------- skyltarna (skärmen) ----------
      const S = synligRuta(VH);
      const skylt = (s, y, c = '#f4f1ea', s2 = null) => { const w = Math.max(textW(SMALL, s), s2 ? textW(SMALL, s2) : 0) + 14, x = (VW - w) >> 1; ctx.fillStyle = 'rgba(30,18,26,.86)'; ctx.fillRect(x, y, w, s2 ? 21 : 11); ctx.fillStyle = '#e8c040'; ctx.fillRect(x, y, w, 1); ctxText(ctx, SMALL, s, (VW - textW(SMALL, s)) >> 1, y + 3, c); if (s2) ctxText(ctx, SMALL, s2, (VW - textW(SMALL, s2)) >> 1, y + 12, '#ffd23f'); };
      if (b) {
        const [n1, n2] = names(), par = `${n1} & ${n2}`.toUpperCase();
        if (f === 'samling') skylt(par, S.y0 + 4, '#f4f1ea', b.roll === 'gast' ? $t('GÄSTERNA SAMLAS – VIGSELN BÖRJAR STRAX') : b.idx === 0 ? $t('GÄSTERNA SAMLAS') : $t('GÄSTERNA SAMLAS – SNART BÖRJAR DET'));
        else if (f === 'fram') skylt(par, S.y0 + 4, '#f4f1ea', b.roll === 'par' ? $t('GÅ FRAM TILL PRÄSTEN') : $t('BRUDPARET KOMMER'));
        else if (f === 'slut') {
          const s = b.roll === 'par' ? $t('GRATTIS, NI ÄR GIFTA!') : $t('GRATTIS!'), sw = textW(BIG, s, 1), bw = Math.max(sw, textW(SMALL, par)) + 28, bx = (VW - bw) >> 1, by = S.y0 + 14;
          ctx.fillStyle = 'rgba(30,18,26,.9)'; ctx.fillRect(bx, by, bw, 36); ctx.fillStyle = '#e8c040'; ctx.fillRect(bx, by, bw, 1); ctx.fillRect(bx, by + 35, bw, 1);
          ctxText(ctx, BIG, s, (VW - sw) >> 1, by + 6, '#ffd23f', 1); ctxText(ctx, SMALL, par, (VW - textW(SMALL, par)) >> 1, by + 24, '#f4f1ea');
          ritaHjarta(ctx, bx + 9, by + 27, 4); ritaHjarta(ctx, bx + bw - 10, by + 27, 4);
        }
        const kn = knapp();
        if (kn) { const kvar = Math.max(0, Math.ceil((FASTID.samling - tt) / FART)), s = `${kn.s} (${kvar})`, w = textW(SMALL, s) + 16, x = (VW - w) >> 1; kn.w = w; kn.x = x; ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x - 1, kn.y - 1, w + 2, kn.h + 2); ctx.fillStyle = Math.sin(t * 4) > 0 ? '#3a9a4a' : '#46a35a'; ctx.fillRect(x, kn.y, w, kn.h); ctx.fillStyle = '#8ad88a'; ctx.fillRect(x, kn.y, w, 1); ctx.fillStyle = '#1e6a2e'; ctx.fillRect(x, kn.y + kn.h - 2, w, 2); ctxText(ctx, SMALL, s, x + 8, kn.y + 4, '#fff8ec'); }
      } else {
        const s = hover && spotAt(hover.x - ox, hover.y + cy);
        if (s) { const w = textW(SMALL, s.label) + 10, x = Math.round(Math.max(2, Math.min(VW - w - 2, hover.x - w / 2))), y = Math.max(2, hover.y - 22); ctx.fillStyle = 'rgba(20,18,26,.9)'; ctx.fillRect(x, y, w, 11); ctxText(ctx, SMALL, s.label, x + 5, y + 3, '#ffd23f'); }
      }
      if (fade.a > 0) { ctx.fillStyle = `rgba(10,10,16,${fade.a.toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
    },
    down(sx, sy) {
      if (fade.phase === 1) return;
      hover = { x: sx, y: sy };
      const kn = knapp();
      if (kn && sx >= kn.x - 4 && sx <= kn.x + kn.w + 4 && sy >= kn.y - 6 && sy <= kn.y + kn.h + 6) { play('click'); brollopBorja(); return; }
      const b = Bz();
      if (b && (b.roll !== 'par' || skriptad(b.fas))) return;          // gästerna sitter, och i ceremonin står paret där de ska
      const x = sx - ((VW - W) >> 1), y = sy + cam.y;
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx, y: sy }; },
    exit() { talk.clear(); av(); klar = true; if (vigsel) brollopLamna(); },
    _debug: {
      pos: () => ({ x: walker.px, y: walker.py }),
      cam: () => ({ x: -((VW - W) >> 1), y: cam.y }),
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); },
      gaTill: (x, y) => walker.walkTo(x, y),
      spots: () => spots().map((s) => s.id),
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      prat: () => talk.text(),
      borja: () => brollopBorja(),
      knapp: () => knapp(),
      lage: () => { const b = Bz(); return { vigsel, fas: b?.fas || null, tid: b ? brollopTid() : 0, bild, roll: b?.roll || null, idx: b?.idx ?? -1, nr: b?.nr ?? -1, sitter: scen.worldSit, npc: NPC.length, konfetti: konfetti.length, hjartan: hjartan.length, folk: worldFolksHere(A).map((q) => ({ namn: q.av?.name, x: Math.round(q.x), y: Math.round(q.y), sit: q.sit })), par: b && skriptad(b.fas) ? [0, 1].map((i) => parPos(i, b.fas, brollopTid())) : null }; },
      fade: () => fade.phase,
    },
  };
  // var jag är (det världen får veta)
  function jagPos() { const b = Bz(); if (b?.roll === 'gast') return PLATSER[b.nr]; return { x: walker.px, y: walker.py }; }
  function jagUte() { const b = Bz(); if (b?.roll === 'gast') return utePlats(b.nr); if (b?.roll === 'par') return parPos(b.idx, b.fas, brollopTid()); return { x: 192, y: 200 }; }
  function fokusY() {
    const b = Bz(); if (!b) return walker.py;
    const f = b.fas, tt = brollopTid();
    if (f === 'loften' || f === 'kyss') return KOR_Y + 6;
    if (skriptad(f)) return parPos(0, f, tt).y + (bild === 'ute' ? 8 : 0);
    if (b.roll === 'par') return walker.py;
    const q = worldFolksHere(A).filter((x) => b.par.some((p) => p.id === x.id) && x.y < UTE_Y - 100);
    return q.length ? q.reduce((s, x) => s + x.y, 0) / q.length : PLATSER[b.nr].y;
  }
  if (vigsel) { fasSedd = B0.fas; nyFas(B0.fas); if (B0.fas === 'konfetti' || B0.fas === 'slut') bild = 'ute'; }
  else if (!A.attract && g) { try { const h = g.glad?.(1, '', 'kyrkan', 2); if (h) setTimeout(() => toast($t`⛪ Söderkyrkan – tyst och svalt. +${h} 😊`, 'good'), 900); } catch { /* ok */ } }
  cam.y = Math.max(0, Math.min(H - VH, fokusY() - VH * 0.62));
  void ritaLaga;
  return scen;
}
