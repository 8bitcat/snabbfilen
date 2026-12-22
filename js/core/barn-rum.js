// 👶 Barnet hemma (del s7, reglerna i js/core/barn.js). Rummet (js/scenes/room.js) skapar createBarnRoom(A, geo)
// som festen (js/core/fest.js createFestRoom) och ritar/klickar via den:
//   • bebisen ligger i vaggan (barn-art.js) på en ledig plats en bit in från bakväggen – slutna ögon när den sover
//   • barnet (liten figur) och tonåringen (smal figur) går omkring i rummet där man själv är, stannar och säger något
//     ibland. I skolan (vardagar 8–15) och när de sover syns de inte. Kommer de hem medan man är hemma går de in
//     genom dörren och berättar om skoldagen (barnapp.js berattaSkolan).
//   • tryck på barnet: man går dit, barnet hälsar och barnets ruta öppnas
// Bara i det egna hemmet (inte hos en vän) och bara i rummet man står i.
import { drawPerson } from './people.js';
import { createSpeech, WALK_SEQ } from '../scenes/walkable.js';
import * as B from './barn.js';
import { ritaVagga } from './barn-art.js';
import { openBarn, pratLinje, hejLinje, berattaSkolan } from './barnapp.js';

// barnapp.js säger något genom barnet (window-händelsen 'barn-sag') – det rum som är aktivt just nu svarar
let sagNu = null;
if (typeof window !== 'undefined') window.addEventListener('barn-sag', (e) => { try { sagNu?.(String(e.detail || '')); } catch { /* ok */ } });

const lookCache = new Map();
const lookAv = (b, dag) => {
  const k = `${B.stegAv(b, dag)}|${JSON.stringify(b.look)}`;
  if (!lookCache.has(k)) { if (lookCache.size > 12) lookCache.clear(); lookCache.set(k, B.lookFor(b, dag)); }
  return lookCache.get(k);
};

export function createBarnRoom(A, geo) {
  const talk = createSpeech();
  let kid = null, vagga = null, forra = null, pratT = 12 + Math.random() * 10, t = 0;
  const g = () => A.game;
  const barnet = () => (!geo.visit && geo.active() && g()?.barn) || null;
  const lageAv = (b) => { const G = g(); return B.iSkolan(b, G.day, G.min) ? 'skola' : B.sover(b, G.day, G.min) ? 'sover' : 'hemma'; };
  const dorr = () => ({ x: Math.round((geo.door.x0 + geo.door.x1) / 2), y: geo.wallY + 10 });
  const spot = (nara) => {
    for (let k = 0; k < 40; k++) {
      const x = nara ? nara.x + (Math.random() - 0.5) * 120 : 16 + Math.random() * (geo.right - 32);
      const y = geo.wallY + 14 + Math.random() * (geo.bottom - geo.wallY - 24);
      if (x > 12 && x < geo.right - 12 && geo.walkable(x, y) && (!vagga || Math.hypot(x - vagga.x, y - vagga.y) > 20)) return [Math.round(x), Math.round(y)];
    }
    return kid ? [kid.x, kid.y] : [dorr().x, dorr().y + 8];
  };
  // vaggan: en ledig plats en bit in från bakväggen, så nära rummets mitt som möjligt (kanterna skyms av knapparna
  // på telefonen) och inte framför dörren
  const hittaVagga = () => {
    const mitt = Math.round(geo.right / 2), xs = [];
    for (let k = 0; k < geo.right; k += 6) { xs.push(mitt + k); if (k) xs.push(mitt - k); }
    for (const dy of [16, 24, 32, 44]) for (const x of xs) {
      if (x < 80 || x > geo.right - 40) continue;
      const y = geo.wallY + dy;
      if ([-12, -6, 0, 6, 12].every((d) => geo.walkable(x + d, y) && geo.walkable(x + d, y - 8))) return { x, y };
    }
    return { x: mitt, y: geo.wallY + 24 };
  };
  const ga = (q, x, y) => { q.path = geo.findPath(q.x, q.y, x, y); if (!q.path.length) q.path = [[x, y]]; };
  const at = () => (kid ? { x: kid.x, y: kid.y - (kid.ton ? 44 : 34) } : vagga ? { x: vagga.x - 6, y: vagga.y - 24 } : null);
  const sag = (text, secs) => { const p = at(); const b = barnet(); if (p && text) talk.say(text, () => at() || p, secs ?? 3, { voice: b ? lookAv(b, g().day) : undefined }); };

  function update(dt) {
    t += dt;
    const b = barnet();
    if (!b) { kid = null; return; }
    sagNu = sag;
    const G = g(), steg = B.stegAv(b, G.day), lage = lageAv(b);
    if (steg === 'bebis') { kid = null; vagga ||= hittaVagga(); }
    else {
      vagga = null;
      if (lage !== 'hemma') kid = null;
      else if (!kid) {
        // kommer hem från skolan medan man är hemma: in genom dörren. Annars står barnet redan någonstans i rummet.
        const d = dorr(), fran = forra === 'skola';
        const [sx, sy] = fran ? [d.x, d.y] : spot();
        kid = { x: sx, y: sy, path: [], dir: 'down', t: 0, wait: fran ? 0 : 1 + Math.random() * 3, ton: steg === 'tonaring' };
        if (fran) ga(kid, ...spot(d));
      }
    }
    forra = lage;
    if (kid) {
      kid.t += dt; kid.ton = steg === 'tonaring';
      if (kid.path.length) {
        const [gx, gy] = kid.path[0], dx = gx - kid.x, dy = gy - kid.y, dist = Math.hypot(dx, dy), step = (kid.ton ? 40 : 34) * dt;
        kid.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        if (dist <= step) { kid.x = gx; kid.y = gy; kid.path.shift(); if (!kid.path.length) { kid.dir = 'down'; kid.wait = 3 + Math.random() * 6; } }
        else { kid.x += dx / dist * step; kid.y += dy / dist * step; }
      } else if ((kid.wait -= dt) <= 0) ga(kid, ...spot(kid));
      // hemma från skolan: berättar om dagen (en gång per skoldag) när barnet har kommit in
      if (!kid.path.length && b.berattat !== G.day && B.hemFranSkolan(b, G.day, G.min)) { const text = berattaSkolan(A); if (text) { sag(text, 5); pratT = 25; } }
    }
    // säger något då och då (inte när bebisen sover)
    pratT -= dt;
    if (pratT <= 0 && !talk.active() && (kid || (vagga && lage === 'hemma'))) { pratT = 28 + Math.random() * 30; sag(pratLinje(steg), 2.6); }
  }

  function drawables() {
    const b = barnet(), out = [];
    if (!b) return out;
    const G = g(), look = lookAv(b, G.day);
    if (vagga) { const v = vagga, sov = B.sover(b, G.day, G.min); out.push({ fy: v.y, draw: (ctx) => {
      ritaVagga(ctx, v.x, v.y, B.rensaLook(b.look), sov);
      if (sov) { const z = Math.floor(t * 1.5) % 3; ctx.fillStyle = '#e8ecff'; for (let i = 0; i <= z; i++) ctx.fillRect(v.x - 2 + i * 4, v.y - 26 - i * 4, 3, 1); }
    } }); }
    if (kid) { const q = kid; out.push({ fy: q.y, draw: (ctx) => drawPerson(ctx, q.x, q.y, look, q.dir, q.path.length ? WALK_SEQ[Math.floor(q.t * 8.5) % 4] : (Math.sin(t * 2 + q.x) > 0.92 ? 4 : 0)) }); }
    return out;
  }
  // tryck på barnet (eller vaggan): gå dit, barnet hälsar och rutan öppnas
  function down(x, y) {
    const b = barnet(); if (!b) return null;
    const steg = B.stegAv(b, g().day);
    const traff = kid ? Math.abs(kid.x - x) <= 7 && y >= kid.y - (kid.ton ? 34 : 26) && y <= kid.y + 2
      : vagga ? Math.abs(vagga.x - x) <= 14 && y >= vagga.y - 22 && y <= vagga.y + 3 : false;
    if (!traff) return null;
    const p = kid || vagga;
    return { go: [Math.round(p.x + (p.x > x ? -14 : 14)), Math.round(p.y + 3)], act: () => { if (kid) { kid.path = []; kid.wait = 4; kid.dir = 'down'; } sag(hejLinje(steg), 2); setTimeout(() => openBarn(A), 500); } };
  }
  return {
    update, drawables, down,
    drawTalk: (ctx) => talk.draw(ctx),
    debug: () => { const b = barnet(); return { finns: !!b, steg: b ? B.stegAv(b, g().day) : null, lage: b ? lageAv(b) : null, kid: kid ? { x: Math.round(kid.x), y: Math.round(kid.y), ton: kid.ton, gar: kid.path.length > 0 } : null, vagga: vagga ? { ...vagga } : null, prat: talk.text() }; },
    exit: () => { talk.clear(); if (sagNu === sag) sagNu = null; },
  };
}
