// 🏠 PARTNERN HEMMA – invånaren man har flyttat ihop med (js/core/folk.js partnerHemma). Rummet (js/scenes/room.js) skapar
// createPartnerRoom(A, geo) per rum, som barnet (js/core/barn-rum.js), men partnern är EN person i hela bostaden (P nedan):
//   • på dagen går hen runt, sätter sig i soffan, säger något ibland och följer efter när man byter rum (aldrig in i badrummet)
//   • på vardagarna går hen till jobbet och kommer hem igen genom ytterdörren (partnerLage: 'jobb' | 'hemma' | 'sover')
//   • på natten sover hen bredvid: på andra halvan av dubbelsängen, eller på en madrass bredvid en smal säng
//   • tryck på hen → personkortet. Ibland pratar hen med barnet.
import { $t } from './i18n.js';
import { play } from './sound.js';
import { toast } from './ui.js';
import { drawPerson } from './people.js';
import { createSpeech, WALK_SEQ } from '../scenes/walkable.js';
import { partnerHemma, partnerLage, karleken } from './folk.js';
import * as B from './barn.js';
import { openPerson } from './folkapp.js';

// P = { id, sub, x, y, dir, path, wait, sitt: { p, dir } | null, vill: 'sang' | 'ut' | null, sover, sang: { sub, k, decoIdx } | null }
let P = null, rum = new Map(), forra = null;   // rum = de rum som är byggda just nu (sub → geo)
const SITTBAR = { soffa: 9, kuddsoffa: 9, fatolj: 7 };   // möblerna hen sitter i
const FART = 40;

const rader = (q, g) => {
  const m = g.min, L = [$t('Vad mysigt vi har det.'), $t('Jag är glad att vi bor ihop.'), $t('Ska vi hitta på något i dag?'), $t('Hur mår du?'), $t('Du är fin, vet du det?'), $t('Jag drömde om dig i natt.'), $t`Jag tänker på ${q.gillar}.`];
  if (m < 10 * 60) L.push($t('God morgon!'), $t('Sov du gott?')); else if (m >= 19 * 60) L.push($t('Vilken fin kväll.'), $t('Snart är det dags att sova.'));
  if (karleken(g)?.status === 'gift') L.push($t('Kommer du ihåg vårt bröllop?'));
  return L;
};
const barnPrat = (b, bebis) => (bebis ? [[$t`Titta, ${b.namn} log mot oss!`, $t('Hihi!')], [$t`Hej lilla ${b.namn}!`, $t('Ba-ba!')]]
  : [[$t`${b.namn}, ska vi läsa en bok ihop?`, $t('Ja! Den om draken!')], [$t`Vad har du ritat, ${b.namn}?`, $t('Det är vi tre!')], [$t`Vill du hjälpa mig med maten, ${b.namn}?`, $t('Ja, jag kan röra!')]]);
const slump = (L) => L[Math.floor(Math.random() * L.length)];

// geo = { sub, right, wallY, bottom, visit, active(), sides: { L, R }, door, walkable, findPath, badrum(i), props(), decoList(), sangar(),
//         decorOn(), ritaMadrass(ctx, x, y, look), vagga() }
export function createPartnerRoom(A, geo) {
  const talk = createSpeech(), g = () => A.game;
  const hen = () => (geo.visit ? null : partnerHemma(g()));
  if (!geo.visit) { if (rum.has(geo.sub)) { rum = new Map(); P = null; } rum.set(geo.sub, geo); }
  let t = 0, pratT = 8 + Math.random() * 10, svarT = 0, svarRad = '', hjarta = 0, sovText = 0, medBarn = false, sagPos = { x: 0, y: 0 };   // (bubblan stannar där hen sist stod, om hen har gått)
  const GO_Y = 150, dorr = () => ({ x: Math.round((geo.door.x0 + geo.door.x1) / 2), y: geo.wallY + 10 });
  const har = () => P && P.sub === geo.sub;
  const mittRum = () => { let i = A.roomSub | 0; while (i > 0 && geo.badrum(i)) i--; return i; };   // rummet hen vill vara i
  const spot = (nara) => {
    const v = geo.vagga?.();
    for (let k = 0; k < 50; k++) {
      const x = nara ? nara.x + (Math.random() - 0.5) * 150 : 30 + Math.random() * (geo.right - 60), y = geo.wallY + 16 + Math.random() * (geo.bottom - geo.wallY - 26);
      if (x > 14 && x < geo.right - 14 && geo.walkable(x, y) && (!v || Math.hypot(x - v.x, y - v.y) > 20)) return [Math.round(x), Math.round(y)];
    }
    return nara ? [nara.x, nara.y] : [dorr().x, dorr().y + 8];
  };
  const ga = (x, y, sen = null) => { P.sitt = null; P.path = geo.findPath(P.x, P.y, x, y); if (!P.path.length) P.path = [[x, y]]; P.sen = sen; };
  const sag = (text, secs = 3) => { if (har() && text && geo.active()) talk.say(text, () => { if (har() && P.x != null) sagPos = { x: P.x, y: P.y - (P.sitt ? 40 : 44) }; return sagPos; }, secs, { voice: hen()?.look }); };

  // ---------- natten ----------
  // sängen hen sover i: den man själv ligger i, annars en dubbelsäng, annars den säng som finns
  function valjSang(egen) {
    const alla = [...rum.entries()].flatMap(([sub, r]) => r.sangar().map((s) => ({ sub, ...s })));
    return (egen && alla.find((s) => s.sub === egen.sub && s.k === egen.k && s.decoIdx === egen.decoIdx)) || alla.find((s) => s.dubbel) || alla[0] || null;
  }
  // madrassen bredvid en smal säng: närmaste lediga fläck på golvet
  function madrassPlats(s) {
    const fri = (x, y) => { for (let dx = 2; dx <= 34; dx += 4) for (const dy of [0, -5, -10]) if (!geo.walkable(x + dx, y + dy)) return false; return true; };
    let bast = null;
    for (let y = geo.wallY + 20; y <= geo.bottom - 2; y += 3) for (let x = 10; x < geo.right - 44; x += 3) {
      const d = Math.max(0, s.x - (x + 34), x - (s.x + s.w)) + Math.abs(y - s.y) * 1.2;
      if ((!bast || d < bast.d) && fri(x, y)) bast = { x, y, d };
    }
    return bast || { x: Math.max(10, Math.min(geo.right - 44, s.x + s.w + 3)), y: s.y };
  }
  function somna(s) { P.sover = true; P.sang = s; P.sub = s ? s.sub : P.sub; P.path = []; P.sitt = null; P.vill = null; P.madrass = null; }
  function vakna() {
    const s = P.sang; P.sover = false; P.sang = null; P.madrass = null; P.wait = 1;
    if (s) { P.x = s.x + s.w / 2; P.y = s.y + 8; P.klev = true; }
  }

  // ---------- varje bildruta (bara rummet hen är i räknar) ----------
  function skapa(lage) {
    const id = hen().id, till = mittRum();
    P = { id, sub: till, x: null, y: 0, dir: 'down', path: [], wait: 1 + Math.random() * 3, sitt: null, vill: null, sover: false, sang: null, t: 0, foljT: 0 };
    if (lage === 'sover') somna(valjSang());
  }
  function update(dt) {
    t += dt; hjarta = Math.max(0, hjarta - dt); sovText = Math.max(0, sovText - dt);
    const q = hen(), G = g();
    if (!q) { if (!geo.visit && geo.active()) { P = null; forra = null; } return; }
    if (P && P.id !== q.id) P = null;
    const lage = partnerLage(G), nu = `${q.id}|${lage}`;
    if (geo.active()) {   // (det rum man står i sköter klockan)
      if (!P && lage !== 'jobb') {
        const nyss = forra === q.id + '|jobb' || forra === 'nyss';
        skapa(lage);
        if (nyss && !P.sover) { P.sub = 0; P.in = true; }
      } else if (P && lage === 'jobb' && !P.vill) { if (P.sover) vakna(); P.vill = 'ut'; P.path = []; P.sitt = null; if (har()) sag($t('Nu går jag till jobbet. Vi ses sen!')); }
      else if (P && lage === 'sover' && !P.sover && P.vill !== 'sang') { P.vill = 'sang'; P.path = []; P.sitt = null; if (har()) sag($t('Jag går och lägger mig. God natt!')); }
      else if (P && lage === 'hemma' && P.sover && !P.vaka) vakna();
      else if (P && lage === 'hemma' && P.vill) P.vill = null;
      forra = nu;
    }
    if (!har()) return;
    P.t += dt;
    // (sängen flyttades eller såldes i Möblera-läget: ta den som finns nu)
    if (P.sover && P.sang) { const s = geo.sangar().find((x) => x.k === P.sang.k && x.decoIdx === P.sang.decoIdx); if (!s) somna(valjSang()); else if (s.x !== P.sang.x || s.y !== P.sang.y) { P.sang = { sub: geo.sub, ...s }; P.madrass = null; } if (!har()) return; }
    if (P.sover) { if (P.sang && !P.sang.dubbel && !P.madrass) P.madrass = madrassPlats(P.sang); if (P.sang) { P.x = P.sang.x + P.sang.w / 2; P.y = P.sang.y; } return; }
    if (P.in) { const d = dorr(); P.x = d.x; P.y = d.y; P.in = false; play('door'); ga(...spot(d)); sag($t('Hej, jag är hemma!')); }
    else if (P.fran) { P.x = P.fran === 'L' ? 12 : geo.right - 12; P.y = GO_Y; P.fran = null; ga(...spot({ x: P.x + (P.x < 40 ? 60 : -60), y: GO_Y })); }
    else if (P.x == null) [P.x, P.y] = spot();
    else if (P.klev) { P.klev = false; ga(...spot({ x: P.x, y: P.y })); const [x, y] = P.path[0]; if (!geo.walkable(P.x, P.y)) { P.x = x; P.y = y; P.path.shift(); } }
    if (geo.decorOn() && P.sitt) { P.sitt = null; [P.x, P.y] = spot({ x: P.x, y: P.y }); }
    if (P.sitt && !geo.props().some((p) => p.k === P.sitt.k && p.decoIdx === P.sitt.i)) { P.sitt = null; [P.x, P.y] = spot({ x: P.x, y: P.y }); }

    // vart hen är på väg: till sängen, ut genom dörren, eller till rummet där man är
    let mal = geo.sub, sang = null;
    if (P.vill === 'sang') { sang = valjSang(); if (!sang) { somna(null); return; } mal = sang.sub; }
    else if (P.vill === 'ut') mal = 0;
    else { const m = mittRum(); if (m !== geo.sub) { P.foljT += dt; if (P.foljT > 3.5) mal = m; } else P.foljT = 0; }
    if (P.path.length) {
      const [gx, gy] = P.path[0], dx = gx - P.x, dy = gy - P.y, d = Math.hypot(dx, dy), s = (P.vill || mal !== geo.sub ? FART * 1.4 : FART) * dt;
      P.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (d > s) { P.x += dx / d * s; P.y += dy / d * s; } else { P.x = gx; P.y = gy; P.path.shift(); if (!P.path.length) { P.dir = 'down'; P.wait = 4 + Math.random() * 7; const f = P.sen; P.sen = null; f?.(); } }
    } else if (mal !== geo.sub) {
      const hoger = mal > geo.sub; if (hoger ? !geo.sides.R : !geo.sides.L) { P.sub = mal; P.x = null; return; }
      ga(hoger ? geo.right - 10 : 10, GO_Y, () => { P.sub += hoger ? 1 : -1; P.fran = hoger ? 'L' : 'R'; P.foljT = 0; });
    } else if (P.vill === 'sang') ga(sang.x + sang.w / 2, sang.y + 6, () => somna(sang));
    else if (P.vill === 'ut') { const d = dorr(); ga(d.x, d.y, () => { play('door'); P = null; }); }
    else if ((P.wait -= dt) <= 0) {
      if (P.sitt) { const s = P.sitt; P.sitt = null; [P.x, P.y] = s.fran; ga(...spot({ x: P.x, y: P.y })); }
      else { const s = !geo.decorOn() && Math.random() < 0.5 ? slump(stolar()) : null; if (s) satt(s); else ga(...spot({ x: P.x, y: P.y })); }
    }
    if (!har() || !geo.active()) return;
    // hen säger något då och då, och pratar med barnet när det är hemma och vaket
    if (svarT > 0 && (svarT -= dt) <= 0) { try { window.dispatchEvent(new CustomEvent('barn-sag', { detail: svarRad })); } catch { /* ok */ } }
    pratT -= dt;
    if (pratT > 0 || talk.active() || P.vill) return;
    pratT = 24 + Math.random() * 26; const tvinga = medBarn; medBarn = false;
    const b = G.barn;
    if (b && B.hemma(b, G.day, G.min) && (tvinga || Math.random() < 0.5)) { const [fraga, sv] = slump(barnPrat(b, B.stegAv(b, G.day) === 'bebis')); sag(fraga, 3); svarT = 3.2; svarRad = sv; } else sag(slump(rader(q, G)));
  }
  // sittplatserna: soffor och fåtöljer, åt det håll de står (från sidan eller bakifrån sitter man åt samma håll som möbeln)
  function stolar() {
    const L = geo.decoList();
    return geo.props().filter((p) => SITTBAR[p.k] && p.solid && L[p.decoIdx]).map((p) => ({ p, r: (L[p.decoIdx].r | 0) & 3 })).filter((s) => s.r === 0 || s.r === 2);   // (vänd bort från oss: hen syns bakom ryggstödet)
  }
  function satt({ p, r }) {
    const x0 = p.solid[0] + 1, x1 = p.solid[2] - 1, y = p.solid[3] - 1, mitt = (x0 + x1) / 2, x = Math.round(p.k === 'fatolj' ? mitt : mitt + (Math.random() < 0.5 ? -6 : 6));
    if (r === 2) { ga(x, p.solid[1] - 4, () => { P.sitt = { k: p.k, i: p.decoIdx, fran: [P.x, P.y], bak: true }; P.x = x; P.y = y - 3; P.dir = 'up'; P.wait = 12 + Math.random() * 14; }); return; }
    ga(x, y + 7, () => { P.sitt = { k: p.k, i: p.decoIdx, fran: [P.x, P.y] }; P.x = x; P.y = y + 1; P.dir = 'down'; P.wait = 12 + Math.random() * 14; });
  }

  // ---------- ritningen ----------
  function drawables() {
    const q = hen(); if (!q || !har() || P.x == null) return [];
    if (P.sover) return P.madrass ? [{ fy: P.madrass.y - 2, draw: (ctx) => { const h = geo.ritaMadrass(ctx, P.madrass.x, P.madrass.y, q.look); zzz(ctx, h[0], h[1]); } }] : [];
    return [{ fy: P.sitt?.bak ? P.y - 2 : P.y + (P.sitt ? 1 : 0), draw: (ctx) => {
      drawPerson(ctx, P.x, P.y, q.look, P.dir, P.sitt ? 5 : P.path.length ? WALK_SEQ[Math.floor(P.t * 8.5) % 4] : (Math.sin(t * 2 + 1) > 0.92 ? 4 : 0));
      if (hjarta > 0) ritaHj(ctx, Math.round(P.x) - 3, Math.round(P.y - 46 - (1.6 - hjarta) * 8));
    } }];
  }
  function zzz(ctx, x, y) { const z = Math.floor(t * 1.5) % 3; ctx.fillStyle = '#e8ecff'; for (let i = 0; i <= z; i++) { ctx.fillRect(Math.round(x) + 2 + i * 5, Math.round(y) - 5 - i * 5, 3, 1); ctx.fillRect(Math.round(x) + 3 + i * 5, Math.round(y) - 4 - i * 5, 1, 1); ctx.fillRect(Math.round(x) + 2 + i * 5, Math.round(y) - 3 - i * 5, 3, 1); } }

  function down(x, y) {
    const q = hen(); if (!q || !har() || P.x == null) return null;
    if (P.sover) {
      const m = P.madrass; if (!m || x < m.x || x > m.x + 34 || y < m.y - 18 || y > m.y + 2) return null;
      return { go: [m.x + 17, m.y + 6], act: () => { if (sovText <= 0) { sovText = 4; toast($t`😴 ${q.namn} sover.`); } } };
    }
    if (Math.abs(P.x - x) > 9 || y < P.y - 36 || y > P.y + 3) return null;
    const id = q.id;
    return { go: [Math.round(P.x + (P.sitt ? 0 : P.x > x ? -14 : 14)), Math.round(P.y + (P.sitt ? (P.sitt.bak ? 14 : 8) : 3))], act: () => {
      if (!P || P.id !== id) return;
      if (!P.sitt) { P.path = []; P.sen = null; P.dir = 'down'; } P.wait = Math.max(P.wait, 8); hjarta = 1.6;
      openPerson(A, id, { nara: true, sag: (text) => sag(text, 4), vanta: () => { if (P) P.wait = 30; }, slapp: () => { if (P) P.wait = Math.min(P.wait, 5); } });
    } };
  }

  return {
    update, drawables, down, zzz,
    drawTalk: (ctx) => talk.draw(ctx),
    // sängen hen ligger i just här (dubbelsängen ritas av rummet med hen på andra kudden)
    iSangen: () => (har() && P.sover && P.sang?.dubbel && hen() ? { k: P.sang.k, decoIdx: P.sang.decoIdx, look: hen().look } : null),
    // man har somnat i sängen egen: när det är mörkt ligger hen bredvid, också om hen satt uppe eller var på jobbet
    natt(egen) { if (!hen()) return; if (!P) skapa('sover'); const s = valjSang({ sub: geo.sub, ...egen }); if (!P.sover || P.sang?.sub !== s?.sub || P.sang?.decoIdx !== s?.decoIdx) somna(s); P.vaka = true; },
    morgon() { if (P) P.vaka = false; },
    debug: () => (hen() ? { id: hen().id, lage: partnerLage(g()), har: !!har(), ...(P ? { sub: P.sub, x: P.x == null ? null : Math.round(P.x), y: Math.round(P.y), gar: P.path.length > 0, sitter: !!P.sitt, sover: P.sover, dubbel: !!P.sang?.dubbel, madrass: P.madrass ? { ...P.madrass } : null, vill: P.vill } : { sub: null }), prat: talk.text(), stolar: stolar().length } : null),
    sitt: () => { const s = har() && stolar()[0]; if (s) satt(s); return !!s; },
    prata: (rad, barn = false) => { pratT = 0; medBarn = barn; if (rad) sag(rad); },   // (testerna)
    exit: () => { talk.clear(); if (rum.get(geo.sub) === geo) { rum.delete(geo.sub); if (!rum.size) { P = null; forra = null; } } },
  };
}
const HJ = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrRk', '.krrRk.', '..kRk..', '...k...'], HF = { k: '#4a1024', r: '#e0405a', R: '#a02040', w: '#ffd0da' };
function ritaHj(ctx, x, y) { HJ.forEach((rad, j) => { for (let i = 0; i < 7; i++) if (HF[rad[i]]) { ctx.fillStyle = HF[rad[i]]; ctx.fillRect(x + i, y + j, 1, 1); } }); }
// hen har just sagt ja till att flytta in medan man är hemma: in genom dörren
export const flyttarIn = () => { forra = 'nyss'; };
