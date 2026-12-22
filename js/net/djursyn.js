// 🐾 SE VARANDRAS HUSDJUR (2026-12-02, en recension: "he bought animals and i cant even see the animals").
// Husdjuren bor i var spelares egen sparfil (js/pets/sim.js) och ritades förut bara hos ägaren – sambon
// och den som hälsade på såg ett tomt hem. Nu skickar den som är hemma sina djur och djurprylar i rummet
// till dem som står där, och de ritar dem (bara att titta på: mata, klappa och menyn är fortfarande ägarens).
//
// Över jobbkanalen i world.js, fyra gånger i sekunden och bara när någon annan står i rummet:
//   { k: 'djursyn', sub, d: [[id, art, ras, ras2, stadium, kön, frö, frisyr, x, y, z, anim, riktning, rör sig]],
//     s: [[pryl, x, y, mat, matsort, vatten, smuts]] }
// Mottagaren litar inte på något av det: okända arter och prylar kastas, tal kläms och listorna kapas.
import { sendJob, onJob, worldFolksHere } from './world.js';
import * as SP from '../pets/sprites.js';
import { PET_ITEMS, drawPetItem, itemSolid, splitItem } from '../pets/items.js';
import { rensaFrisyr } from '../pets/trim.js';

const SEND_MS = 250, FARSK_MS = 3000, MAX_DJUR = 12, MAX_PRYL = 24;
const DIR = new Set(['down', 'up', 'left', 'right']);
const tal = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; };
const kort = (s, n = 24) => String(s ?? '').slice(0, n);

let senast = 0;
// den som är hemma: skicka rummets djur (L = husdjurslagret, js/pets/layer.js syn())
export function djursynSkicka(A, sub, L) {
  const nu = performance.now();
  if (!L?.syn || nu - senast < SEND_MS) return;
  if (!worldFolksHere(A, sub).length) return;
  senast = nu;
  const { djur, prylar } = L.syn();
  sendJob({
    k: 'djursyn', sub: sub | 0,
    d: djur.slice(0, MAX_DJUR).map((a) => [kort(a.p.id), a.p.species, a.p.breed || '', a.p.breed2 || '', a.p.stage || '', a.p.sex || '', a.p.seed ?? 0, a.p.frisyr ? [a.p.frisyr.s, a.p.frisyr.f] : 0,
      Math.round(a.x), Math.round(a.y), Math.round(a.z || 0), a.anim, a.dir, a.moving ? 1 : 0]),
    s: prylar.slice(0, MAX_PRYL).map((i) => [i.k, Math.round(i.x), Math.round(i.y), i.food || 0, i.foodKind || '', i.water || 0, i.dirt || 0]),
  });
}

// 🦮 på besök hos en vän: mitt Pet mode-djur i koppel (js/pets/koppel.js, förslag s4). Samma meddelande, men bara
// djuret – värden och de andra gästerna ritar det som de andras djur (F = följaren från koppelFoljare).
let senastKoppel = 0;
export function djursynKoppel(A, sub, F) {
  const nu = performance.now();
  if (!F || F.x == null || nu - senastKoppel < SEND_MS) return;
  if (!worldFolksHere(A, sub).length) return;
  senastKoppel = nu;
  const p = F.pet, anim = F.anim || 'idle';
  sendJob({
    k: 'djursyn', sub: sub | 0,
    d: [[kort('k' + p.id), p.species, p.breed || '', p.breed2 || '', p.stage || '', p.sex || '', String(p.seed ?? p.id).slice(0, 60), p.frisyr ? [p.frisyr.s, p.frisyr.f] : 0,
      Math.round(F.x), Math.round(F.y), 0, anim, F.dir || 'down', anim === 'walk' || anim === 'run' ? 1 : 0]],
    s: [],
  });
}

const hos = new Map();   // avsändarens spelar-id → { sub, at, djur: Map(id → {pet, x, y, tx, ty, z, anim, dir, moving}), prylar }
onJob((ev) => {
  const m = ev?.m;
  if (m?.k !== 'djursyn' || !Array.isArray(m.d)) return;
  const forr = hos.get(ev.from), djur = new Map();
  for (const r of m.d.slice(0, MAX_DJUR)) {
    if (!Array.isArray(r) || !SP.SPECIES?.[r[1]]) continue;
    const id = kort(r[0]), gammal = forr?.sub === (m.sub | 0) ? forr.djur.get(id) : null;
    const pet = { id: 'syn-' + id, species: r[1], breed: kort(r[2]), breed2: kort(r[3]) || undefined, stage: kort(r[4], 12) || 'vuxen', sex: kort(r[5], 4), seed: typeof r[6] === 'string' ? kort(r[6], 60) : tal(r[6], 0, 1e9),   /* (Pet mode-djur har ett frö i text) */ frisyr: Array.isArray(r[7]) ? rensaFrisyr({ s: r[7][0], f: r[7][1] }) : null };
    const tx = tal(r[8], -20, 2000), ty = tal(r[9], 0, 400);
    djur.set(id, { pet, tx, ty, x: gammal ? gammal.x : tx, y: gammal ? gammal.y : ty, z: tal(r[10], 0, 60), anim: kort(r[11], 12) || 'idle', dir: DIR.has(r[12]) ? r[12] : 'down', moving: !!r[13] });
  }
  const prylar = [];
  for (const r of (Array.isArray(m.s) ? m.s : []).slice(0, MAX_PRYL)) {
    if (!Array.isArray(r) || !Object.prototype.hasOwnProperty.call(PET_ITEMS, r[0])) continue;
    prylar.push({ k: r[0], x: tal(r[1], -20, 2000), y: tal(r[2], 0, 400), food: tal(r[3], 0, 100), foodKind: kort(r[4], 16), water: tal(r[5], 0, 100), dirt: tal(r[6], 0, 100) });
  }
  hos.set(ev.from, { sub: m.sub | 0, at: performance.now(), djur, prylar });
});

// rummet: det som ska ritas av de andras djur här – [{ fy, draw(ctx) }], blandas med rummets egna och sorteras på fy
let ritad = 0;
export function djursynDrawables(A, sub, t) {
  const nu = performance.now(), dt = Math.min(0.1, (nu - ritad) / 1000);
  ritad = nu;
  const out = [];
  for (const [id, h] of hos) if (nu - h.at > 15000) hos.delete(id);
  for (const f of worldFolksHere(A, sub)) {
    const h = hos.get(f.id);
    if (!h || h.sub !== (sub | 0) || nu - h.at > FARSK_MS) continue;
    for (const i of h.prylar) {
      const st = { food: i.food, foodKind: i.foodKind, water: i.water, dirt: i.dirt, t, rot: 0 };
      if (splitItem(i.k)) {
        out.push({ fy: i.y + (i.k === 'kaninbur' ? -13 : (itemSolid(i.k)?.y0 ?? -8)), draw: (ctx) => drawPetItem(ctx, i.k, i.x, i.y, { ...st, layer: 'back' }) });
        out.push({ fy: i.y + 0.2, draw: (ctx) => drawPetItem(ctx, i.k, i.x, i.y, { ...st, layer: 'front' }) });
      } else out.push({ fy: i.y, draw: (ctx) => drawPetItem(ctx, i.k, i.x, i.y, st) });
    }
    for (const a of h.djur.values()) {
      const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy), steg = Math.max(30, dist * 4) * dt;
      if (dist <= steg || dist > 80) { a.x = a.tx; a.y = a.ty; } else { a.x += dx / dist * steg; a.y += dy / dist * steg; }
      out.push({ fy: a.y, draw: (ctx) => SP.drawPet(ctx, Math.round(a.x), Math.round(a.y - a.z), a.pet, a.anim, t + (typeof a.pet.seed === 'number' ? a.pet.seed % 7 : 0), a.dir) });
    }
  }
  return out;
}
// för testerna (tools/djursyn-test.mjs): vad jag ser av de andras djur
export const djursynLage = () => [...hos.entries()].map(([id, h]) => ({ id, sub: h.sub, djur: [...h.djur.values()].map((a) => ({ art: a.pet.species, x: Math.round(a.x), y: Math.round(a.y), anim: a.anim })), prylar: h.prylar.map((i) => i.k) }));
