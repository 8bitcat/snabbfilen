// 📍 FOLK PÅ SINA STÄLLEN – de namngivna invånarna (js/data/invanare.js) står på jobbet eller på favoritstället inne i
// scenerna, och den som man letar efter väntar ute i stan när stället är stängt.
//
// Så hänger det ihop (en scen behöver oftast inte göra någonting):
//   • js/scenes/walkable.js: folkDrawables() tar med platsDrawables() (figuren, skylten, bubblan) och selfDrawable()
//     säger var man själv går (noteraJag). Scener med egen folkritning anropar platsDrawables(A, t) själva.
//   • js/main.js A.go: kopplaFolkplats(A) lägger sig före scenens down(). Ett tryck på en person går fram till hen
//     (scenens eget «gå dit», så att man reser sig och inget pågående störs) och öppnar personkortet.
//   • PLATSER nedanför: { id, scen, x, y, dir, tider: [från, till] }. x, y = fötterna i scenens koordinater.
//       personal: 1  = scenen ritar redan hen (kassören, baristan …) med invånarens utseende. Ett tryck på figuren gör
//                      det den alltid har gjort. Står man nära visas knappen «PRATA MED DANTE» ovanför.
//       flyttar: 1   = scenen flyttar runt figuren och berättar var hen är med foljer(id, scen, fn).
//       tryck: 1     = (med personal) hela figuren går att trycka på, den gjorde inget förut.
//       nara: px     = så långt ifrån når man hen (bakom en disk). Annars 44.
//       ute: 1       = vinterkläder när det är vinter.
//       extra: 1     = en plats till, utöver den som personkortet och 🧭 visar vägen till.
//   • visaVagen(A, id): 🧭 knapparna i personkortet och appen. dagensTips(g): tipset i appen.
import { $t } from './i18n.js';
import { INVANARE, invanare, VUXNA } from '../data/invanare.js';
import { drawPerson } from './people.js';
import { SMALL, ctxText, textW } from './floor-pix.js';
import { nameTag, sayBubble } from '../scenes/walkable.js';
import { heardBubble } from './voices.js';
import { buildingById, busStopById, doorCenter } from '../city/map.js';
import { seasonOf } from '../city/weather.js';
import { dagensNya, mott, partnerLage, karleken } from './folk.js';
import { toast } from './ui.js';
import { foto } from './fotolage.js';

export const PLATSER = [
  // ⚓ Fiskehamnen och 🌊 Sjöboden
  { id: 'runa', scen: 'hamnen', x: 726, y: 258, dir: 'down', tider: [5, 21], ute: 1 },
  { id: 'svante', scen: 'hamnen', x: 1656, y: 256, dir: 'down', tider: [6, 22], ute: 1 },
  { id: 'idris', scen: 'sjoboden', x: 226, y: 128, dir: 'down', tider: [11, 23] },
  // 🏛️ Gamla stan, biblioteket och museet
  { id: 'jamie', scen: 'gamlastan', x: 1000, y: 416, tider: [0, 24], personal: 1 },
  { id: 'marcel', scen: 'gamlastan', x: 962, y: 356, dir: 'down', tider: [8, 22], ute: 1 },
  { id: 'cornelis', scen: 'gamlastan', x: 298, y: 214, dir: 'down', tider: [8, 20], ute: 1 },
  { id: 'mei', scen: 'gamlastan', x: 466, y: 216, dir: 'down', tider: [8, 21], ute: 1 },
  { id: 'edla', scen: 'gamlastan', x: 1180, y: 216, dir: 'down', tider: [9, 22], ute: 1 },
  { id: 'vendla', scen: 'gamlastan', x: 1056, y: 330, tider: [16, 22], personal: 1, extra: 1, nara: 60 },
  { id: 'elvy', scen: 'gamlastan', x: 718, y: 330, tider: [16, 22], personal: 1, extra: 1, nara: 60 },
  { id: 'arvid', scen: 'bibliotek', x: 424, y: 106, dir: 'down', tider: [0, 24] },
  { id: 'kenzo', scen: 'bibliotek', tider: [7, 20], personal: 1, tryck: 1, flyttar: 1 },
  { id: 'signhild', scen: 'museum', x: 256, y: 116, dir: 'down', tider: [10, 18] },
  // 🦁 djuren och ute på landet
  { id: 'mio', scen: 'djurparken', tider: [0, 24], personal: 1, tryck: 1, flyttar: 1 },
  { id: 'lovis', scen: 'djurparken', x: 404, y: 252, dir: 'down', tider: [9, 18], ute: 1 },
  { id: 'ylva', scen: 'djurklinik', x: 206, y: 142, dir: 'down', tider: [0, 24] },
  { id: 'birger', scen: 'landet', x: 420, y: 204, dir: 'down', tider: [5, 21], ute: 1 },
  // 🎡 utflykterna
  { id: 'lumi', scen: 'pixelberg', x: 340, y: 350, dir: 'down', tider: [8, 24], ute: 1 },
  { id: 'lumi', scen: 'skidbacken', x: 690, y: 480, dir: 'down', tider: [7, 22], ute: 1, extra: 1 },
  { id: 'tilde', scen: 'vattenlandet', x: 780, y: 398, dir: 'down', tider: [10, 19] },
  { id: 'mans', scen: 'arenan', x: 905, y: 400, dir: 'down', tider: [8, 20], ute: 1 },
  { id: 'lykke', scen: 'strand', x: 1190, y: 224, dir: 'down', tider: [5, 21], ute: 1 },
  // 🏙️ butikerna, skolan och kvällsställena
  { id: 'dante', scen: 'kafe', tider: [0, 24], personal: 1, flyttar: 1, nara: 80 },
  { id: 'karim', scen: 'kebab', x: 228, y: 128, dir: 'down', tider: [11, 24] },
  { id: 'omid', scen: 'klader', x: 590, y: 92, tider: [0, 24], personal: 1, nara: 60 },
  { id: 'viktor', scen: 'bank', flyttar: 1, tider: [0, 24], personal: 1, nara: 64 },
  { id: 'tariq', scen: 'gym', x: 244, y: 166, dir: 'down', tider: [6, 23] },
  { id: 'tage', scen: 'universitet', x: 164, y: 188, dir: 'down', tider: [0, 24] },
  { id: 'selma', scen: 'universitet', x: 80, y: 140, dir: 'down', tider: [0, 24] },
  { id: 'juno', scen: 'bio', x: 480, y: 160, dir: 'down', tider: [12, 24] },
  { id: 'edla', scen: 'bio', x: 262, y: 160, dir: 'down', tider: [18, 24], extra: 1 },
  { id: 'noor', scen: 'klubb', x: 222, y: 184, dir: 'down', tider: [16, 24] },
  { id: 'rafael', scen: 'klubb', x: 262, y: 196, dir: 'down', tider: [16, 24] },
  { id: 'ravi', scen: 'disco', x: 60, y: 142, dir: 'down', tider: [19, 23] },
];
const PER_SCEN = new Map();
for (const p of PLATSER) { if (!PER_SCEN.has(p.scen)) PER_SCEN.set(p.scen, []); PER_SCEN.get(p.scen).push(p); }
export const platserFor = (id) => PLATSER.filter((p) => p.id === id);

// ---------- tiderna ----------
const inom = ([a, b], h) => (a <= b ? h >= a && h < b : h >= a || h < b);
const HUS_AV = { klubb: 'ls_hus2', disco: 'paviljong', djur: 'djuraffar', fordon: 'garage', universitet: 'kontor3', hotell: 'kontor2', kopcentrum: 'hoghus2' };   // scenen → huset, när de heter olika
const oppet = (scen, h) => { const b = buildingById(HUS_AV[scen] || scen); return !b?.open || inom(b.open, h); };
// partnern som bor hos en: på jobbet när hen har sagt att hen jobbar, annars hemma
const partnern = (g, id) => (g?.folk && karleken(g)?.id === id ? partnerLage(g) : null);
const arHar = (g, p) => { const h = (g?.min ?? 720) / 60, lage = partnern(g, p.id); return (!lage || lage === 'jobb') && (lage === 'jobb' || inom(p.tider, h)) && oppet(p.scen, h); };
export const vilkaHar = (g, scen) => (PER_SCEN.get(scen) || []).filter((p) => arHar(g, p));
// var hen finns just nu: platsen i en scen, eller null = ute i stan
export const platsNu = (g, id) => platserFor(id).find((p) => !p.extra && arHar(g, p)) || null;

// ---------- 🧭 vägen och tipset ----------
// Tipset i appen: barnen är hemma på kvällen och natten, då tipsar appen om en vuxen.
export function dagensTips(g) {
  const q = dagensNya(g), h = g.min / 60;
  if (!q?.barn || (h >= 7 && h < 21)) return q;
  const L = VUXNA.filter((p) => !mott(g, p.id));
  return L.length ? L[(g.day * 7) % L.length] : q;
}
export function visaVagen(A, id) {
  const q = invanare(id); if (!q?.hus) return;
  A.folkVantar = id; A.scene?.folkBort?.(id);
  A.guideTo?.(q.hus);
  if (/^h_/.test(q.hus) && platsNu(A.game, id)) toast($t`🚌 Ta sedan bussen till ${q.plats}.`, 'wrap');
}
// de som står och väntar ute vid sitt hus i stan: dagens tips och den man bad om vägen till, om de inte är på sitt ställe
export function vantarIStan(A) {
  const g = A?.game; if (!g || A.attract) return [];
  const ids = new Set([dagensTips(g)?.id, A.folkVantar].filter(Boolean));
  return [...ids].filter((id) => !platsNu(g, id) && !['hemma', 'sover'].includes(partnern(g, id)));
}
function vantePlats(id) {
  const b = buildingById(invanare(id).hus); if (!b) return null;
  const c = doorCenter(b), hogt = b.x + b.w > c.x + 34, kur = b.id === 'hamnen' ? busStopById('pixeltorget') : /^h_/.test(b.id) ? busStopById(b.id.slice(2)) : null;
  if (kur) return { id, scen: 'city', x: kur.x - 78, y: Math.round(c.y + 6), dir: 'down', ute: 1, vantar: 1, kur: 1 };   // bredvid busskuren, inte bakom reklamskylten
  return { id, scen: 'city', x: Math.round(c.x + (hogt ? 28 : -28)), y: Math.round(c.y + 6), dir: 'down', ute: 1, vantar: 1 };
}

// ---------- kläderna ----------
const OVERPLAGG = ['coat', 'puffer', 'parka', 'jacket', 'trench'];
const LOOKS = new Map();
export function platsLook(id, vinter = false) {
  const nyckel = id + (vinter ? '*' : ''); if (LOOKS.has(nyckel)) return LOOKS.get(nyckel);
  const q = invanare(id), L = { ...q.look }, nr = INVANARE.indexOf(q);
  if (vinter) {
    if (!['coat', 'puffer', 'parka', 'jacket', 'trench', 'downVest', 'fleece', 'bomber', 'raincoat', 'firefighter'].includes(L.top)) L.top = OVERPLAGG[nr % 5];
    if (['shorts', 'skirt', 'bermuda', 'sportShorts', 'bikeShorts', 'capri', 'tutu', 'jeansRipped'].includes(L.bottom)) L.bottom = L.bottom === 'skirt' || L.bottom === 'tutu' ? 'longSkirt' : 'jeans';
    if (!['boots', 'rubberBoots', 'winterBoots'].includes(L.shoeType)) L.shoeType = 'winterBoots';
    if (['straw', 'visor', 'headband', 'bandana'].includes(L.hat)) L.hat = 'beanie';
    if (!L.neck || L.neck === 'whistle' || L.neck === 'lanyard') { L.neck = 'scarf'; L.neckColor = ['#d9433b', '#3a7bd5', '#f0b429', '#46a35a'][nr % 4]; }
  }
  LOOKS.set(nyckel, L); return L;
}
// en anställd i en scen med invånarens ansikte och kläder (extra = förklädet eller mössan som hör till jobbet)
export const personalLook = (id, extra = {}) => ({ ...invanare(id).look, ...extra });

// ---------- ritningen ----------
let jag = null;                       // { w: walkern, scen, t } – var man själv är (selfDrawable)
const FOLJER = new Map();             // `${scen}:${id}` → () => ({ x, y })
const SEDDA = new Map();              // id → { p, x, y, r: rutan på skärmen, chip, scen, t } – det som ritades nyss
const BUBBLA = new Map();             // id → { text, till }
let mal = null, oppen = null;
const nu = () => performance.now();
export const foljer = (id, scen, fn, vanta = null) => FOLJER.set(`${scen}:${id}`, Object.assign(fn, { vanta }));   // vanta() = anropas medan man går fram till hen eller pratar
export function noteraJag(A, w) { jag = { w, scen: A?.scene, t: nu() }; }
const farsk = (o, A) => !!o && o.scen === A.scene && nu() - o.t < 700;
const avst = (s) => (jag ? Math.hypot(s.x - jag.w.px, s.y - jag.w.py) : 1e9);
const nas = (p) => p.nara || 44;
// världen → scenens skärmpunkter (samma som down() får)
const tillSkarm = (A, m, x, y) => [(m.a * x + m.e) / A.pxs - (A.view?.boxX || 0), (m.d * y + m.f) / A.pxs - (A.view?.boxY || 0)];

export function platsDrawables(A, t) {
  const g = A?.game, scen = A?.sceneName; if (!g || !scen || A.attract) return [];
  const L = vilkaHar(g, scen).filter((p) => !p.rum || p.rum === A.scene?.folkRum), ut = [];
  if (scen === 'city') for (const id of vantarIStan(A)) { if (A.scene?.folkUte?.(id)) continue; const p = vantePlats(id); if (!p) continue; while (L.some((q) => Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 12)) p.x += p.kur ? -24 : 22; L.push(p); }   // två som väntar på samma ställe står bredvid varandra
  if (!L.length) return ut;
  const vinter = seasonOf(g.day) === 'vinter';
  for (const p of L) {
    const f = p.flyttar ? FOLJER.get(`${scen}:${p.id}`)?.() : p; if (!f) continue;
    const x = f.x, y = f.y, look = platsLook(p.id, !!p.ute && vinter);
    ut.push({ fy: y, folkplats: p.id, draw(ctx) {
      const m = ctx.getTransform(), [sx, sy] = tillSkarm(A, m, x, y), s = { p, x, y, sx, sy, chip: null, scen: A.scene, t: nu() };
      SEDDA.set(p.id, s);
      if (p.personal) return;
      const d = avst(s), nar = d < 40 && farsk(jag, A), dx = nar ? jag.w.px - x : 0;
      const dir = !nar || p.fast ? p.dir : Math.abs(dx) > 9 ? (dx < 0 ? 'left' : 'right') : 'down';
      drawPerson(ctx, x, y, look, dir, p.sitter ? 5 : Math.sin(t * 1.9 + x) > 0.92 ? 4 : 0);
    } });
  }
  // skylten, knappen och bubblan ligger överst
  ut.push({ fy: 1e6, folkplats: '', draw(ctx) {
    const m = ctx.getTransform(), vx0 = (0 - m.e) / m.a + (A.view?.boxX || 0) * A.pxs / m.a, vx1 = vx0 + A.W * A.pxs / m.a;
    let narmast = null;
    for (const p of L) { const s = SEDDA.get(p.id); if (farsk(s, A) && farsk(jag, A)) { const d = avst(s); if (d < Math.max(76, nas(p)) && (!narmast || d < narmast.d)) narmast = { s, p, d }; } }
    for (const p of L) {
      const s = SEDDA.get(p.id); if (!farsk(s, A)) continue;
      const q = invanare(p.id), b = BUBBLA.get(p.id), hojd = q.look.kid ? 42 : 50;
      if (b && b.till > nu()) { sayBubble(ctx, s.x, s.y - hojd + 4, b.text, { w: 110, lines: 5, x0: vx0, x1: vx1, voice: q.look }); continue; }
      if (foto.pa || avst(s) > Math.max(76, nas(p)) || !farsk(jag, A)) continue;
      if (p.personal) { if (narmast?.p === p) s.chip = ritaKnapp(ctx, A, m, s.x, s.y - hojd - 6, $t`PRATA MED ${q.namn.toUpperCase()}`, vx0, vx1, t); } else nameTag(ctx, s.x, s.y - hojd, { name: q.namn, look: q.look, color: '#f4f1ea' });
    }
    framme(A);
  } });
  return ut;
}
// en liten knapp i pixlar: pratbubblan och texten
const BUBBELIKON = ['.#####.', '#wwwww#', '#wkwkw#', '#wwwww#', '.#ww##.', '..##...'];
function ritaKnapp(ctx, A, m, x, y, text, vx0, vx1, t) {
  const w = textW(SMALL, text) + 19, X = Math.round(Math.max(vx0 + 2, Math.min(vx1 - w - 2, x - w / 2))), Y = Math.round(y + (Math.sin(t * 3) > 0.6 ? -1 : 0));
  ctx.fillStyle = '#17151a'; ctx.fillRect(X, Y - 1, w, 13); ctx.fillRect(X - 1, Y, w + 2, 11);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(X, Y, w, 11);
  ctx.fillStyle = '#ffe98a'; ctx.fillRect(X, Y, w, 1); ctx.fillStyle = '#c8892a'; ctx.fillRect(X, Y + 10, w, 1);
  const tx = Math.max(X + 3, Math.min(X + w - 4, Math.round(x)));
  ctx.fillStyle = '#17151a'; ctx.fillRect(tx - 1, Y + 12, 3, 1); ctx.fillRect(tx, Y + 13, 1, 1);
  BUBBELIKON.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) { const c = { '#': '#17151a', w: '#fffdf2', k: '#c8892a' }[rad[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(X + 4 + i, Y + 3 + j, 1, 1); } } });
  ctxText(ctx, SMALL, text, X + 15, Y + 3, '#17151a');
  const [a, b] = tillSkarm(A, m, X, Y), [c, d] = tillSkarm(A, m, X + w, Y + 14);
  return [a - 3, b - 4, c + 3, d + 2];
}

// ---------- trycket ----------
function oppna(A, id) {
  const s = SEDDA.get(id); mal = null;
  if (jag && s) { const dx = s.x - jag.w.px, dy = s.y - jag.w.py; jag.w.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
  if (oppen === id) return; oppen = id;
  import('./folkapp.js').then((m) => { oppen = null; if (A.scene === s?.scen) m.openPerson(A, id, { nara: true, plats: true, sag: (text) => sag(id, text) }); }).catch(() => { oppen = null; });
}
export function sag(id, text) { BUBBLA.set(id, { text, till: nu() + 2400 + String(text).length * 60 }); const s = SEDDA.get(id); if (s) try { heardBubble(text, s.x, s.y, invanare(id).look); } catch { /* ljudet är aldrig ett krav */ } }
// framme hos den man tryckte på? (scenens egen gång tar en dit)
function framme(A) {
  if (!mal) return;
  const s = SEDDA.get(mal.id);
  if (mal.scen !== A.scene || nu() > mal.till || !farsk(s, A)) { mal = null; return; }
  FOLJER.get(`${A.sceneName}:${mal.id}`)?.vanta?.();
  if (!farsk(jag, A)) return;
  const stilla = !jag.w.path.length; mal.still = stilla ? mal.still + 1 : 0;
  if ((stilla && mal.still > 1 && avst(s) <= nas(s.p) + 12) || avst(s) < 17) { jag.w.stop?.(); oppna(A, mal.id); }
}
// sant = trycket är hanterat
export function folkTryck(A, sx, sy, orig) {
  mal = null; if (!A.game || A.attract) return false;
  let hit = null;
  for (const [id, s] of SEDDA) {
    if (!farsk(s, A)) continue;
    if (s.chip && sx >= s.chip[0] && sx <= s.chip[2] && sy >= s.chip[1] && sy <= s.chip[3]) { oppna(A, id); return true; }
    if (s.p.personal && !s.p.tryck) continue;
    if (Math.abs(sx - s.sx) <= 9 && sy > s.sy - (invanare(id).look.kid ? 34 : 42) && sy < s.sy + 4 && (!hit || s.y > hit.y)) hit = s;
  }
  if (!hit) return false;
  if (farsk(jag, A) && avst(hit) <= nas(hit.p) && !jag.w.path.length) { oppna(A, hit.p.id); return true; }
  if (!jag || jag.scen !== A.scene) return false;
  mal = { id: hit.p.id, scen: A.scene, till: nu() + 15000, still: 0 };
  const sida = hit.p.sida || (jag.w.px < hit.x ? -1 : 1);
  const W = jag.w, prov = [[sida * 16, 3], [-sida * 16, 3], [sida * 16, 12], [0, 16], [sida * 24, 6], [-sida * 24, 6]];
  const pt = prov.find(([dx, dy]) => W.walkable(hit.x + dx, hit.y + dy)) || (() => { const [x, y] = W.nearestFree(hit.x, hit.y + 6); return [x - hit.x, y - hit.y]; })();
  orig.call(A.scene, hit.sx + pt[0], hit.sy + pt[1]);
  // låg golvet bakom ett hus eller en skylt som scenen tog trycket för? Då går man till personen ändå.
  const slut = W.path[W.path.length - 1];
  if (slut && Math.hypot(slut[0] - hit.x, slut[1] - hit.y) > nas(hit.p) + 8) W.walkTo(hit.x + pt[0], hit.y + pt[1]);
  return true;
}
export function kopplaFolkplats(A) {
  const S = A.scene; mal = null; SEDDA.clear();
  if (!S || typeof S.down !== 'function' || S.folkKopplad || !(PER_SCEN.has(A.sceneName) || A.sceneName === 'city')) return;
  const orig = S.down;
  try { S.down = function (x, y, ...r) { if (folkTryck(A, x, y, orig)) return undefined; return orig.call(S, x, y, ...r); }; S.folkKopplad = true; } catch { /* en låst scen: då går det bara att titta */ }
}
export const _prov = { sedda: () => [...SEDDA.values()].map((s) => ({ id: s.p.id, x: s.x, y: s.y, sx: s.sx, sy: s.sy, chip: s.chip })), jag: () => jag, mal: () => mal, vantePlats };
