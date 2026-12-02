// 🎅 TOMTELANDETS HUS OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/tomtelandet.js): TOMTEMORS BAGERI (timmer
// med polkagrisstolpar), TOMTENS VERKSTAD (stor röd lada med ljusslinga och kugghjul), TOMTENS STUGA (röd med vita
// knutar och krans på dörren), den stora JULGRANEN med blinkande ljus och klappar, brevlådan för önskelistor, släden,
// renarna i hagen, staketet, lyktorna, skylten, hållplatsen och norrskenet. Cachade bilder (origo = foten), ett
// pixelkorn, ljuset från vänster. Snögubben, elden och granarna lånas från Skidbacken (js/skidbacken/deko.js).
import { Pix, SMALL, text, textW, ctxText, hash } from '../core/floor-pix.js';
import { ritaSnogubbe as skidSnogubbe, ritaEld as skidEld } from '../skidbacken/deko.js';
import { SNOGUBBE as SKID_SNOGUBBE, ELD as SKID_ELD } from '../skidbacken/karta.js';
import { BAGERI, VERKSTAD, TOMTESTUGA, JULGRAN, BREVLADA, ELD, SNOGUBBE, SLADE, RENHAGE, SKYLT, HALLPLATS } from './karta.js';
import { $t } from '../core/i18n.js';

const TIMMER = [0x5a3a1e, 0x7a5028, 0x9a6a36, 0xb88448, 0xd0a060];
const ROD = [0x7a1c22, 0xa8282e, 0xc9323a, 0xe05a5a];
const SNO = 0xf4f8fc, SNOS = 0xd0dcea, VIT = 0xf4f1ea, GULD = 0xf0c030, GRON = 0x2f9e5a;
const C = new Map();
function bild(key, w, h, ax, ay, fn) { if (C.has(key)) return C.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; C.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const skugga = (ctx, x, y, w, a = 0.18) => { ctx.fillStyle = `rgba(60,80,120,${a})`; ctx.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 3); };
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function fonster(P, x, y, w, h, natt) { P.rect(x - 1, y - 1, w + 2, h + 2, VIT); P.rect(x, y, w, h, natt ? 0xffe8a0 : 0xf8dc90); P.vl(x + (w >> 1), y, h, VIT); P.hl(x, y + (h >> 1), w, VIT); P.hl(x - 1, y + h + 1, w + 2, SNO); }
function snotak(P, x0, x1, y, tjock = 4) { for (let x = x0; x <= x1; x++) { const h = tjock + (hash(x >> 2, 1, 3) > 0.7 ? 1 : 0); for (let j = 0; j < h; j++) P.px(x, y - j, j === h - 1 ? 0xffffff : SNO); if (hash(x, 2, 3) > 0.85) P.px(x, y + 1, SNO); } }
function skyltP(P, cx, y, s, bg, fg) { const tw = textW(SMALL, s); P.rect(cx - (tw >> 1) - 5, y, tw + 10, 10, bg); P.box(cx - (tw >> 1) - 5, y, tw + 10, 10, fg); text(P, SMALL, s, cx - (tw >> 1), y + 2, fg); }
const LJUS = [0xff5a5a, 0xffd23f, 0x6ad06a, 0x6ab0ff];

// ---------- husen (fasaden står på y) ----------
function husBild(H, typ, natt) {
  return bild(`hus|${typ}|${natt}`, H.w + 24, H.h + 64, 12, H.h + 60, (P) => {
    const w = H.w, h = H.h, cx = w >> 1, dw = H.door.x1 - H.door.x0, dx = H.door.x0 - H.x;
    if (typ === 'bageri') {
      for (let Y = -h; Y < 0; Y++) for (let X = 0; X < w; X++) P.px(X, Y, (Y + h) % 6 === 5 ? TIMMER[0] : TIMMER[2 + ((hash(X >> 3, Y >> 3, 3) > 0.6) ? 1 : 0)]);   // liggtimmer
      for (let j = 0; j < 16; j++) P.hl(-6 + j, -h - 16 + j, w + 12 - j * 2, j % 3 === 2 ? 0x4a3020 : 0x6e4a28);
      snotak(P, -6, w + 5, -h - 16, 5);
      P.rect(w - 34, -h - 32, 10, 18, 0x8a8a94); snotak(P, w - 35, w - 24, -h - 33, 2);   // skorstenen (röken ritas av scenen)
      P.rect(dx, -32, dw, 32, 0x8a3a2a); P.hl(dx, -32, dw, 0xb85a48); P.px(dx + dw - 4, -16, GULD);
      fonster(P, 14, -h + 24, 26, 20, natt); fonster(P, w - 40, -h + 24, 26, 20, natt);
      for (let k = 0; k < 4; k++) P.rect(17 + k * 6, -h + 38, 4, 4, [0xb86a2a, 0xd88a3a, 0xb86a2a, 0xe8b86a][k]);   // pepparkakor i fönstret
      for (const sx of [dx - 6, dx + dw + 2]) for (let j = 0; j < 34; j++) P.rect(sx, -34 + j, 3, 1, ((j + (sx > dx ? 2 : 0)) >> 2) % 2 ? ROD[2] : VIT);   // polkagrisstolpar
      skyltP(P, cx, -h + 6, $t('TOMTEMORS BAGERI'), VIT, 0x8a3a2a);
    } else if (typ === 'verkstad') {
      for (let Y = -h; Y < 0; Y++) for (let X = 0; X < w; X++) P.px(X, Y, X % 9 === 0 ? ROD[0] : ROD[1 + (hash(X >> 3, Y >> 4, 5) > 0.5 ? 1 : 0)]);                 // stående röd panel
      P.rect(-2, -h, 4, h, VIT); P.rect(w - 2, -h, 4, h, VIT);
      for (let j = 0; j < 22; j++) P.hl(-8 + j * 2, -h - 22 + j, w + 16 - j * 4, j % 3 === 2 ? 0x3a3a42 : 0x5a5a66);                                                // brutet tak
      snotak(P, -8, w + 7, -h - 22 + 0, 5); for (let j = 0; j < 22; j += 3) { P.px(-8 + j * 2, -h - 22 + j, SNO); P.px(w + 7 - j * 2, -h - 22 + j, SNO); }
      P.rect(36, -h - 40, 12, 26, 0x8a8a94); snotak(P, 35, 48, -h - 41, 2);
      P.rect(dx - 2, -40, dw + 4, 40, VIT); P.rect(dx, -38, dw, 38, 0x1e6a3e); P.vl(dx + (dw >> 1), -38, 38, 0x154a2c); P.px(dx + dw - 5, -18, GULD); P.px(dx + 4, -18, GULD);   // gröna portar
      for (const fx of [16, 64, w - 92, w - 44]) fonster(P, fx, -h + 34, 26, 22, natt);
      for (let k = 0; k < 4; k++) { const fx = [16, 64, w - 92, w - 44][k]; P.rect(fx + 4, -h + 48, 6, 6, [0xd8343c, 0x3a7bd5, GULD, GRON][k]); P.rect(fx + 15, -h + 46, 7, 8, [GRON, GULD, 0xd8343c, 0x3a7bd5][k]); }   // leksaker och paket i fönstren
      skyltP(P, cx, -h + 10, $t('TOMTENS VERKSTAD'), 0x1e6a3e, GULD);
      // kugghjulet över porten
      for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2, r = a % 2 ? 7 : 5, gx = dx + (dw >> 1), gy = -50; P.rect(Math.round(gx + Math.cos(an) * r) - 1, Math.round(gy + Math.sin(an) * r) - 1, 2, 2, GULD); P.px(gx, gy, 0x7a5a10); }
      for (let x = 6; x < w - 6; x += 7) P.px(x, -h + 26 + Math.round(Math.sin(x / 9) * 2), LJUS[(x / 7 | 0) % 4]);   // ljusslingan (blinkar i scenen)
    } else {
      for (let Y = -h; Y < 0; Y++) for (let X = 0; X < w; X++) P.px(X, Y, X % 7 === 0 ? ROD[0] : ROD[1 + (hash(X >> 2, Y >> 3, 7) > 0.55 ? 1 : 0)]);
      P.rect(-2, -h, 4, h, VIT); P.rect(w - 2, -h, 4, h, VIT);
      for (let j = 0; j < 16; j++) P.hl(-6 + j, -h - 16 + j, w + 12 - j * 2, j % 3 === 2 ? 0x4a3020 : 0x6e4a28);
      snotak(P, -6, w + 5, -h - 16, 5);
      P.rect(18, -h - 34, 12, 20, 0x8a8a94); snotak(P, 17, 30, -h - 35, 2);
      P.rect(dx - 2, -34, dw + 4, 34, VIT); P.rect(dx, -32, dw, 32, 0x1e6a3e); P.px(dx + dw - 4, -16, GULD);
      for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; P.rect(Math.round(dx + dw / 2 + Math.cos(an) * 5) - 1, Math.round(-22 + Math.sin(an) * 5) - 1, 2, 2, a % 4 === 0 ? ROD[3] : GRON); }   // kransen
      fonster(P, 12, -h + 26, 22, 18, natt); fonster(P, w - 34, -h + 26, 22, 18, natt);
      skyltP(P, cx, -h + 6, $t('TOMTEN'), VIT, ROD[1]);
    }
    for (let x = 0; x < w; x++) P.px(x, 1, 0x6a84a8, 0.3);
  });
}
export function ritaHus(ctx, typ, natt) { const H = typ === 'bageri' ? BAGERI : typ === 'verkstad' ? VERKSTAD : TOMTESTUGA; put(ctx, husBild(H, typ, natt), H.x, H.y); }
// verkstadens ljusslinga blinkar (över den målade)
export function ritaSlinga(ctx, t) { const H = VERKSTAD; for (let x = 6, k = 0; x < H.w - 6; x += 7, k++) if ((Math.floor(t * 3) + k) % 3 === 0) R(ctx, '#fff8d0', H.x + x, H.y - H.h + 26 + Math.round(Math.sin(x / 9) * 2), 1, 1); }

// ---------- julgranen ----------
export function ritaJulgran(ctx, t, natt) {
  const { x, y } = JULGRAN, H = 96;
  skugga(ctx, x, y, 56, 0.22);
  put(ctx, bild('julgran', 80, 120, 40, 116, (P) => {
    P.rect(-3, -8, 6, 8, 0x4a3020);
    for (let j = 0; j < H; j++) { const half = Math.round((j / H) * 30) + ((j % 12) < 3 ? 3 : 0); for (let i = -half; i <= half; i++) { const kant = Math.abs(i) > half - 3; P.px(i, -8 - H + j, kant && (j % 12) < 4 ? SNO : (i < -half / 3 ? 0x2e7a42 : i > half / 3 ? 0x184a2a : 0x226236)); } }
    for (let j = 10; j < H; j += 12) { const half = Math.round((j / H) * 30); for (let i = -half + 2; i <= half - 2; i += 2) P.px(i, -8 - H + j + Math.round(Math.sin(i / 4) * 2), 0xd8343c); }   // röda girlanger
    for (let k = 0; k < 12; k++) { const j = 14 + ((k * 37) % (H - 20)), half = Math.round((j / H) * 30) - 3, i = Math.round((hash(k, 3, 31) - 0.5) * 2 * half); P.rect(i - 1, -8 - H + j, 3, 3, [0xd8343c, GULD, 0x3a7bd5][k % 3]); P.px(i - 1, -8 - H + j, 0xffffff); }   // kulor
  }), x, y);
  // stjärnan och ljusen blinkar
  const sx = x, sy = y - 8 - H;
  R(ctx, '#ffd23f', sx - 1, sy - 7, 3, 7); R(ctx, '#ffd23f', sx - 4, sy - 4, 9, 2); R(ctx, '#fff8c0', sx, sy - 5, 1, 3);
  for (let k = 0; k < 18; k++) { const j = 8 + ((k * 29) % (H - 12)), half = Math.round((j / H) * 30) - 2, i = Math.round((hash(k, 5, 33) - 0.5) * 2 * half), on = (Math.floor(t * 2.5) + k) % 3 !== 0; if (on) R(ctx, ['#ff5a5a', '#ffd23f', '#6ad06a', '#6ab0ff'][k % 4], x + i, y - 8 - H + j, 2, 2); }
  // klapparna under granen
  for (const [dx, w, h, c, b] of [[-34, 12, 9, '#d8343c', '#f4f1ea'], [-20, 9, 12, '#2f9e5a', '#ffd23f'], [14, 13, 8, '#3a7bd5', '#f4f1ea'], [28, 9, 10, '#e8b84a', '#d8343c']]) { R(ctx, c, x + dx, y - h + 4, w, h); R(ctx, b, x + dx + (w >> 1) - 1, y - h + 4, 2, h); R(ctx, b, x + dx, y - (h >> 1) + 3, w, 2); }
  if (natt) { const g = ctx.createRadialGradient(sx, sy - 3, 1, sx, sy - 3, 30); g.addColorStop(0, 'rgba(255,220,120,.4)'); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.fillRect(sx - 30, sy - 33, 60, 60); }
}

// ---------- småsaker ----------
export function ritaBrevlada(ctx) { const { x, y } = BREVLADA; skugga(ctx, x, y, 10); R(ctx, '#6e4a28', x - 1, y - 18, 3, 18); R(ctx, '#c9323a', x - 6, y - 30, 13, 12); R(ctx, '#e05a5a', x - 6, y - 30, 13, 1); R(ctx, '#1c1a20', x - 3, y - 26, 7, 1); R(ctx, '#ffd23f', x - 2, y - 23, 5, 3); R(ctx, '#f4f8fc', x - 7, y - 32, 15, 2); }
export function ritaSlade(ctx) {
  const { x, y } = SLADE;
  skugga(ctx, x, y, 54);
  R(ctx, '#8a8a94', x - 26, y - 2, 50, 2); R(ctx, '#8a8a94', x + 22, y - 8, 2, 6); R(ctx, '#8a8a94', x + 23, y - 10, 5, 2);                 // meden
  for (const dx of [-18, 8]) R(ctx, '#6a6a72', x + dx, y - 8, 2, 6);
  R(ctx, '#a8282e', x - 24, y - 20, 44, 12); R(ctx, '#c9323a', x - 24, y - 20, 44, 2); R(ctx, '#f0c030', x - 24, y - 10, 44, 2);          // korgen med guldlist
  R(ctx, '#a8282e', x - 26, y - 30, 8, 12); R(ctx, '#c9323a', x - 26, y - 30, 8, 2);                                                     // ryggstödet
  R(ctx, '#7a5028', x - 14, y - 34, 26, 14); R(ctx, '#9a6a36', x - 14, y - 34, 26, 2); R(ctx, '#5a3a1e', x - 4, y - 36, 6, 3);              // säcken
  for (const [dx, c] of [[-10, '#2f9e5a'], [0, '#3a7bd5'], [8, '#e8b84a']]) { R(ctx, c, x + dx, y - 40, 7, 7); R(ctx, '#f4f1ea', x + dx + 3, y - 40, 1, 7); }
  R(ctx, '#f4f8fc', x - 26, y - 32, 8, 2);
}
// en ren: kropp, hals, huvud med horn; rodnos = röd nos som lyser
export function ritaRen(ctx, x, y, dir, t, rodnos = false, ater = false) {
  const s = dir === 'left' ? -1 : 1, ben = Math.floor(t * 5) % 2;
  skugga(ctx, x, y, 26);
  const P = (c, dx, dy, w, h) => R(ctx, c, s > 0 ? x + dx : x - dx - w, y + dy, w, h);
  P('#6e4a2c', -11, -18, 22, 10); P('#8a6238', -11, -18, 22, 3); P('#f4ecd8', -12, -16, 3, 5);                // kroppen och svansen
  for (const [dx, k] of [[-9, 0], [-4, 1], [5, 1], [9, 0]]) P('#4a3020', dx, -8, 2, 8 - (ater ? 0 : (ben === k ? 1 : 0)));   // benen
  const hy = ater ? -8 : -26;
  P('#6e4a2c', 9, ater ? -14 : -24, 4, ater ? 8 : 10);                                                     // halsen
  P('#7a5430', 10, hy, 9, 6); P('#f4ecd8', 11, hy + 4, 5, 2); P('#1c1a20', 13, hy + 1, 1, 1);                   // huvudet
  P(rodnos ? '#ff4a4a' : '#2a1c14', 18, hy + 2, 2, 2);
  if (rodnos && Math.floor(t * 2) % 2) P('#ffb0a0', 18, hy + 2, 1, 1);
  P('#d8c8a0', 11, hy - 7, 1, 7); P('#d8c8a0', 14, hy - 8, 1, 8); P('#d8c8a0', 9, hy - 6, 3, 1); P('#d8c8a0', 14, hy - 6, 3, 1); P('#d8c8a0', 12, hy - 8, 1, 2);   // hornen
  P('#c9323a', 9, ater ? -12 : -19, 4, 2); P('#ffd23f', 10, ater ? -10 : -17, 2, 2);                          // halsbandet med bjällra
}
export function ritaStaket(ctx, fram) {
  const [x0, y0, x1, y1] = RENHAGE, yy = fram ? y1 : y0;
  for (let x = x0; x <= x1; x += 20) { R(ctx, '#6e4a28', x - 1, yy - 14, 3, 14); R(ctx, '#f4f8fc', x - 1, yy - 15, 3, 1); }
  R(ctx, '#8a6236', x0, yy - 11, x1 - x0, 2); R(ctx, '#8a6236', x0, yy - 5, x1 - x0, 2); R(ctx, '#f4f8fc', x0, yy - 12, x1 - x0, 1);
  if (!fram) { for (let y = y0; y <= y1; y += 18) R(ctx, '#6e4a28', x0 - 1, y - 14, 3, 14); R(ctx, '#8a6236', x0, y0 - 11, 2, y1 - y0); }
}
export function ritaLykta(ctx, x, y, natt) {
  R(ctx, '#2a2a32', x, y - 30, 2, 30); R(ctx, '#2a2a32', x - 3, y - 38, 8, 2); R(ctx, natt ? '#ffe8a0' : '#f4ecd8', x - 2, y - 36, 6, 6); R(ctx, '#2a2a32', x - 3, y - 30, 8, 1); R(ctx, '#f4f8fc', x - 3, y - 40, 8, 2);
  for (let k = 0; k < 5; k++) R(ctx, k % 2 ? '#c9323a' : '#2f9e5a', x + (k % 2 ? 2 : -1), y - 26 + k * 5, 1, 3);   // girlangen runt stolpen
}
export function ritaSkylt(ctx) {
  const { x, y } = SKYLT, s1 = $t('TOMTELANDET'), s2 = $t('VERKSTAD · BAGERI · RENAR'), w = Math.max(textW(SMALL, s1), textW(SMALL, s2)) + 10;
  skugga(ctx, x, y, 8); R(ctx, '#6e4a28', x - 1, y - 26, 3, 26); R(ctx, '#f4ecd8', x - (w >> 1), y - 44, w, 20); R(ctx, '#c9323a', x - (w >> 1), y - 44, w, 1); R(ctx, '#c9323a', x - (w >> 1), y - 25, w, 1);
  ctxText(ctx, SMALL, s1, x - (w >> 1) + 5, y - 41, '#c9323a'); ctxText(ctx, SMALL, s2, x - (w >> 1) + 5, y - 33, '#1e6a3e'); R(ctx, '#f4f8fc', x - (w >> 1) - 1, y - 46, w + 2, 2);
}
export function ritaHallplats(ctx) { const { x, y } = HALLPLATS; R(ctx, '#1c2026', x, y - 26, 2, 26); R(ctx, '#c9323a', x - 6, y - 34, 14, 9); R(ctx, '#f4ecd8', x - 5, y - 33, 12, 7); R(ctx, '#c9323a', x - 3, y - 31, 8, 1); R(ctx, '#c9323a', x - 3, y - 29, 6, 1); R(ctx, '#c9323a', x - 3, y - 28, 8, 1); R(ctx, '#f4f8fc', x - 7, y - 36, 16, 2); }
// snögubben och elden lånas från Skidbacken (de ritar på fasta platser där – flytta bilden hit)
export function ritaSnogubbe(ctx, t) { ctx.save(); ctx.translate(SNOGUBBE.x - SKID_SNOGUBBE.x, SNOGUBBE.y - SKID_SNOGUBBE.y); skidSnogubbe(ctx, t); ctx.restore(); }
export function ritaEld(ctx, t) { ctx.save(); ctx.translate(ELD.x - SKID_ELD.x, ELD.y - SKID_ELD.y); skidEld(ctx, t); ctx.restore(); }

// norrskenet: gröna och lila slöjor som böljar över himlen (styrka 0–1)
export function ritaNorrsken(ctx, VW, t, styrka) {
  if (styrka <= 0) return;
  for (let x = 0; x < VW; x += 3) {
    const a = Math.sin(x / 70 + t * 0.35) * 0.5 + Math.sin(x / 31 - t * 0.2) * 0.3, y0 = 26 + Math.round(a * 16), h = 26 + Math.round(Math.sin(x / 47 + t * 0.5) * 12);
    const al = (0.10 + 0.08 * Math.sin(x / 19 + t)) * styrka;
    ctx.fillStyle = `rgba(90,240,160,${Math.max(0, al).toFixed(3)})`; ctx.fillRect(x, y0, 3, h);
    ctx.fillStyle = `rgba(170,110,240,${Math.max(0, al * 0.6).toFixed(3)})`; ctx.fillRect(x, y0 - 8, 3, 10);
  }
}
// snöfallet över hela bilden
export function ritaSnofall(ctx, VW, VH, t) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 46; k++) { const x = (hash(k, 1, 41) * VW + Math.sin(t * 0.7 + k) * 8 + VW) % VW, y = (hash(k, 2, 41) * VH + t * (14 + (k % 5) * 5)) % VH; ctx.fillRect(Math.round(x), Math.round(y), k % 7 === 0 ? 2 : 1, k % 7 === 0 ? 2 : 1); } }
void SNOS; void TIMMER;
