// 🚂 PET MODE – TÅGBANAN (Carl 2026-12-02: "bygg en tågbana som djuret kan hoppa upp på och åka … gör också så man
// själv kan bygga en tågbana med vagnar så djuren kan åka mer").
//   • Tågbana (tagbana): en färdig oval med lok och en vagn.
//   • Räls (rals): lösa bitar som läggs i ett rutnät (24 × 12) och kopplar ihop sig själva – raka, svängar och slingor.
//     Ställ ett Lok på rälsen så går tåget; varje Tågvagn man ställer dit ger plats åt ett djur till.
//   En sluten slinga körs runt, en öppen bana fram och tillbaka. Djuren springer ikapp en ledig vagn och hoppar upp.
// Den här filen räknar bara (banor, lägen längs banan) och ritar rälsbitarna – scenen (js/scenes/petmode.js) kör tågen.
import { GOLV_Y0, GOLV_Y1, RUM_W } from './petmode-sim.js';

export const RALS_W = 24, RALS_H = 12, BIL_AVST = 17, TAG_FART = 26;
export const TAGBILAR = new Set(['lok', 'tagvagn', 'tagvagn_bla', 'tagvagn_gul']);
export const arTagsak = (id) => id === 'rals' || id === 'tagbana' || TAGBILAR.has(id);
const gx = (x) => Math.round(x / RALS_W), gy = (y) => Math.round((y - GOLV_Y0) / RALS_H);
export const ralsNyckel = (it) => gx(it.x) + ',' + gy(it.y);
// en rälsbit hamnar alltid mitt i en ruta (x = mitten, y = nederkanten)
export function ralsSnap(wx, wy) {
  const cx = Math.max(3, Math.min(Math.floor((RUM_W - 14) / RALS_W), Math.round(wx / RALS_W)));
  const cy = Math.max(1, Math.min(Math.floor((GOLV_Y1 - GOLV_Y0) / RALS_H), Math.round((wy + RALS_H / 2 - GOLV_Y0) / RALS_H)));
  return { x: cx * RALS_W, y: GOLV_Y0 + cy * RALS_H };
}
// ändras när någon tågsak ställs ut, flyttas eller plockas bort
export function tagSig(S) { let s = ''; for (const it of S.rum) if (arTagsak(it.id)) s += it.u + ':' + it.id + ':' + it.x + ':' + it.y + ';'; return s; }

function bana(key, pts, sluten) {
  const seg = [0]; let len = 0;
  const n = sluten ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; len += Math.hypot(b.x - a.x, b.y - a.y); seg.push(len); }
  return { key, pts, sluten, seg, len, bilar: [], rutor: null, oval: null, still: false };
}
// läget s pixlar in på banan: { x, y, dx } (dx = åt vilket håll banan går där)
export function banPos(b, s) {
  if (b.sluten) s = ((s % b.len) + b.len) % b.len; else s = Math.max(0, Math.min(b.len, s));
  let i = 0; while (i < b.seg.length - 2 && b.seg[i + 1] < s) i++;
  const a = b.pts[i], c = b.pts[(i + 1) % b.pts.length], l = b.seg[i + 1] - b.seg[i] || 1, f = (s - b.seg[i]) / l;
  return { x: a.x + (c.x - a.x) * f, y: a.y + (c.y - a.y) * f, dx: c.x - a.x };
}
// alla banor i rummet med sina tåg. bilar[0] är loket (om det finns ett); utan lok står vagnarna still.
export function byggBanor(S) {
  const banor = [], rals = new Map();
  for (const it of S.rum) if (it.id === 'rals') rals.set(ralsNyckel(it), { cx: gx(it.x), cy: gy(it.y), x: it.x, y: it.y - RALS_H / 2 });
  const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const grannar = (t) => D4.map(([dx, dy]) => rals.get((t.cx + dx) + ',' + (t.cy + dy))).filter(Boolean);
  const sedd = new Set();
  for (const [k0, t0] of rals) {
    if (sedd.has(k0)) continue;
    const komp = [], ko = [t0]; sedd.add(k0);
    while (ko.length) { const t = ko.pop(); komp.push(t); for (const n of grannar(t)) { const k = n.cx + ',' + n.cy; if (!sedd.has(k)) { sedd.add(k); ko.push(n); } } }
    if (komp.length < 2) continue;
    komp.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    const sluten = komp.length >= 4 && komp.every((t) => grannar(t).length === 2);
    const start = sluten ? komp[0] : (komp.find((t) => grannar(t).length === 1) || komp[0]);
    const ordn = [start], tagna = new Set([start]); let fore = null, nu = start;
    for (;;) {
      const val = grannar(nu).filter((n) => !tagna.has(n)); if (!val.length) break;
      const rakt = fore && val.find((n) => n.cx - nu.cx === nu.cx - fore.cx && n.cy - nu.cy === nu.cy - fore.cy);
      const n = rakt || val[0]; tagna.add(n); ordn.push(n); fore = nu; nu = n;
    }
    const b = bana('r' + start.cx + ',' + start.cy, ordn.map((t) => ({ x: t.x, y: t.y })), sluten);
    b.rutor = new Set(komp.map((t) => t.cx + ',' + t.cy)); banor.push(b);
  }
  for (const it of S.rum) if (it.id === 'tagbana') {
    const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pts.push({ x: it.x + Math.cos(a) * 40.5, y: it.y - 15.5 + Math.sin(a) * 10.6 }); }
    const b = bana('o' + it.u, pts, true); b.oval = it; b.bilar.push({ id: 'lok', u: 0 }, { id: 'tagvagn', u: 0 }); banor.push(b);
  }
  for (const it of S.rum) if (TAGBILAR.has(it.id)) { const b = banaVid(banor, it); if (b) b.bilar.push({ id: it.id, u: it.u }); }
  for (const b of banor) { b.bilar.sort((p, q) => (q.id === 'lok') - (p.id === 'lok')); b.still = b.bilar[0]?.id !== 'lok'; }
  return banor;
}
// banan som saken står på (ett lok eller en vagn som ställts på rälsen eller i ovalen)
export function banaVid(banor, it) {
  for (const b of banor) {
    if (b.rutor ? b.rutor.has(ralsNyckel(it)) : (Math.abs(it.x - b.oval.x) <= 46 && it.y <= b.oval.y + 2 && it.y >= b.oval.y - 30)) return b;
  }
  return null;
}
// banan en sak hör till: rälsbiten, ovalen, loket eller vagnen
export function banaFor(banor, it) {
  if (it.id === 'tagbana') return banor.find((b) => b.oval === it) || null;
  if (it.id === 'rals') return banor.find((b) => b.rutor?.has(ralsNyckel(it))) || null;
  return banor.find((b) => b.bilar.some((c) => c.u === it.u)) || null;
}
// var ett lok eller en vagn hamnar om man släpper det vid (wx, wy): på rälsen eller i ovalen – annars null (fritt på golvet)
export function snapTillBana(banor, wx, wy) {
  const q = ralsSnap(wx, wy), k = gx(q.x) + ',' + gy(q.y);
  for (const b of banor) {
    if (b.rutor ? b.rutor.has(k) : (Math.abs(wx - b.oval.x) <= 46 && wy <= b.oval.y + 4 && wy >= b.oval.y - 32)) return b.rutor ? q : { x: Math.round(Math.max(b.oval.x - 30, Math.min(b.oval.x + 30, wx))), y: b.oval.y - 9 };
  }
  return null;
}

// ---------------------------------------------------------------- rälsbiten ritad efter sina grannar (N 1 · Ö 2 · S 4 · V 8)
const BILD = new Map();
export function ralsBild(mask) {
  let cv = BILD.get(mask); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = RALS_W; cv.height = RALS_H;
  const c = cv.getContext('2d'), m = mask || 10, N = m & 1, E = m & 2, S = m & 4, W = m & 8;
  const inne = (x, y) => (W && x <= 14 && y >= 3 && y <= 8) || (E && x >= 9 && y >= 3 && y <= 8) || (N && x >= 9 && x <= 14 && y <= 8) || (S && x >= 9 && x <= 14 && y >= 3);
  c.fillStyle = '#7a4f2c';
  if (W) for (let x = 1; x <= 10; x += 4) c.fillRect(x, 2, 2, 8);
  if (E) for (let x = 13; x < 24; x += 4) c.fillRect(x, 2, 2, 8);
  if (N) for (let y = 0; y < 3; y += 2) c.fillRect(8, y, 8, 1);
  if (S) for (let y = 9; y < 12; y += 2) c.fillRect(8, y, 8, 1);
  if ((N || S) && !(W && E)) c.fillRect(8, 5, 8, 1);
  for (let y = 0; y < RALS_H; y++) for (let x = 0; x < RALS_W; x++) {
    if (!inne(x, y) || (inne(x - 1, y) && inne(x + 1, y) && inne(x, y - 1) && inne(x, y + 1))) continue;
    c.fillStyle = y <= 4 ? '#d8dce4' : '#a4aab4'; c.fillRect(x, y, 1, 1);
  }
  BILD.set(mask, cv); return cv;
}
