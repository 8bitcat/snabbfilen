// ⚓ FISKEHAMNENS HUS OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/hamnen.js). Husen (husBild per typ:
// hamnkontoret i gul puts med klocka och flagga, magasinet i rött tegel med hissbom och portar, fiskmarknadens öppna
// hall på stolpar, båtaffärens plåtskjul med skjutport, skeppshandeln i vit panel med ankarskylt, rökeriet i tjärad
// panel med skorsten, färjeterminalen i vitt med stora fönster), marknadsstånden, Fisk & chips-vagnen, båtarna på
// trailers, hamnkranen, ankaret, pollare, hamnlyktor, fisklådor, hummertinor, nätställningar, tunnor, pirstolparna med
// kätting, bojar, fiskebåtarna (trawler/snipa/segelbåt/eka – guppar i scenen), måsen och sälen.
// Allt stillastående cachas som bilder (origo = foten); ett pixelkorn, ljuset uppifrån vänster.
import { Pix, SMALL, BIG, text, textW, ctxText, mix, mul, hash } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { signPlate } from '../city/facade-kit.js';
import { HUS, FISKBIL, KRAN, ANKARE, SKYLT, BATTYPER } from './karta.js';
import { $t } from '../core/i18n.js';
import { GLN, GLD, TEGEL, FOG, GUL, PLAT, TJARA, GRON, HAMNBLA, KRANGUL, KAKEL, ROST, skugga as pskugga, granit, tegelmur, puts, lockpanel, liggpanel, korrplat, hornkedja, list, takfot, stupror, pannor, plattak, skorsten, vagglykta, fonster, spegeldorr, livboj, ankarslut, kloss } from './pennor.js';

const { tone, fyll, spr } = PENNOR;
const { VIT, MASS, JARN, ZINK, STEN, TRA, FALU, BLA, RODT, SAND, SKIF, TAKR } = FARGER;
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const skugga = (ctx, x, y, w, a = 0.24) => { ctx.fillStyle = `rgba(20,12,30,${a})`; ctx.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 3); };
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// ---------- husen (fasaden står på BASE, bilden ritas med foten i husets vänstra nederkant) ----------
// Varje hus: sockel i huggen granit, takfot med hängränna och skugga under, fönster med foder, spröjs och bleck,
// skyltar på riktiga skyltplåtar och 1–3 saker som hör till huset. Lokala koordinater: x 0…w-1, foten på y 0.
const blaTxt = (P, cx, y, s, bg, fg, kant = null) => signPlate(P, cx, y, s, bg, fg, { small: true, border: kant });
// klocka: mässingsring, vit tavla med timstreck och visare
function klocka(P, cx, cy, r) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + 0.4) continue;
    P.px(cx + x, cy + y, d > r - 1.2 ? (x + y < 0 ? MASS[4] : MASS[1]) : d > r - 2 ? MASS[0] : (x + y < -2 ? 0xfffdf6 : 0xeee8da));
  }
  for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) P.px(cx + x * (r - 3), cy + y * (r - 3), JARN[3]);
  P.vl(cx, cy - (r - 3), r - 2, JARN[1]); P.hl(cx, cy, r - 3, JARN[1]); P.px(cx, cy, MASS[2]);
}
// en sned gavel: fyll med fn innanför triangeln (topp i peak, bas y0 med halva bredden half), sudda resten
function gavel(P, cx, peak, y0, half) { return (X, Y) => Math.abs(X - cx) <= (Y - peak) / (y0 - peak) * half; }
function kopa(P, x0, x1, peak, y0, cx, half, pal, n = 3) {   // gavelns krön (plåt/tegel) längs sneda kanten, med utsprång
  for (let X = x0; X <= x1; X++) {
    const ye = Math.round(peak + Math.abs(X - cx) * (y0 - peak) / half);
    for (let i = 0; i <= n; i++) P.px(X, ye - n + i, i === 0 ? pal[4] : i === n ? pal[0] : X < cx ? pal[2] : pal[1]);
    P.px(X, ye + 1, 0x1a1420, 0.28);
  }
}
const SVERIGE = (P, x, y) => { fyll(P, x, y, x + 11, y + 7, (X, Y) => (X - x === 3 || X - x === 4 || Y - y === 3 || Y - y === 4) ? (X - x < 3 && Y < y + 3 ? 0xf8d850 : 0xf0c030) : (Y - y < 3 && X - x < 3 ? 0x3a78c8 : 0x2a5aa8)); for (let i = 0; i < 12; i++) if ((i + 2) % 5 === 0) P.px(x + i, y + 7, 0x1c3e6e); };
const MALA = {
  // HAMNKONTORET: gul puts i två våningar, rusticerad bottenvåning, hörnkedjor, valmat skiffertak med frontespis och
  // klocka, takfot med tandsnitt, våningsband, fönster med krönlister, blå pardörr i stenomfattning med överljus.
  kontor(P, { w, h, cx, dx, dw, natt }) {
    const top = -h;
    pannor(P, -5, w + 4, top - 4, 18, 1.1, SKIF, 3, 4);
    skorsten(P, 26, top - 24, 8, 14); skorsten(P, w - 36, top - 22, 8, 12);
    // frontespisen
    const fw = 22, fpeak = top - 30, fb = top - 12;
    fyll(P, cx - fw, fpeak, cx + fw, top - 1, (X, Y) => (Y >= fb || Math.abs(X - cx) <= (Y - fpeak) / (fb - fpeak) * fw) ? tone(GUL, 0.62 - (X - cx + fw) / (fw * 2) * 0.14, X, Y) : null);
    kopa(P, cx - fw - 3, cx + fw + 3, fpeak - 1, fb, cx, fw + 1, SKIF, 2);
    for (const s of [-1, 1]) fyll(P, cx + s * fw - (s > 0 ? 2 : 0), fb, cx + s * fw + (s < 0 ? 2 : 0), top - 1, (X) => tone(VIT, s < 0 ? (X === cx - fw ? 0.97 : 0.75) : 0.45, X, 0));
    list(P, cx - fw - 1, cx + fw + 1, fb - 1, VIT);
    klocka(P, cx, fb - 1, 7);
    // fasaden
    puts(P, 0, top, w - 1, -50, GUL, 3);
    puts(P, 0, -49, w - 1, -7, GUL, 4, true);
    takfot(P, 0, w - 1, top - 1);
    list(P, -1, w, top, VIT, true);
    pskugga(P, 0, w - 1, top + 4, 3);
    hornkedja(P, 0, top + 4, -7, true); hornkedja(P, w - 1, top + 4, -7, false);
    list(P, 0, w - 1, -52, VIT); pskugga(P, 0, w - 1, -49, 2);
    granit(P, 0, w - 1, -6, 0, 5);
    const gard = [0xf6f0dc, 0xdce8f0, 0xf6f0dc, 0xdce8f0, 0xf6f0dc];
    [8, 26, cx - 7, w - 38, w - 20].forEach((fx, i) => fonster(P, natt, fx, top + 22, i === 2 ? 14 : 12, 16, { sp: [2, 3], gardin: gard[i], krona: true, tand: hash(fx, 1, 5) > 0.3 }));
    [8, 26, w - 38, w - 20].forEach((fx, i) => fonster(P, natt, fx, -44, 12, 16, { sp: [2, 3], gardin: gard[i + 1], krona: true, tand: hash(fx, 2, 5) > 0.2 }));
    // dörren i stenomfattning med överljus och trappsteg
    fyll(P, dx - 4, -38, dx + dw + 3, -1, (X, Y) => tone(VIT, X < dx - 1 ? (X === dx - 4 ? 0.97 : 0.8) : X >= dx + dw + 1 ? 0.45 : Y < -35 ? 0.9 : 0.6, X, Y));
    fyll(P, dx, -35, dx + dw - 1, -31, (X, Y) => natt ? tone(GLN, 0.9, X, Y) : tone(GLD, 0.8 - (Y + 35) * 0.08 + (((X * 2 - Y * 3) % 13 + 13) % 13 < 2 ? 0.2 : 0), X, Y));
    for (let X = dx + 3; X < dx + dw - 2; X += 4) P.vl(X, -35, 5, VIT[2]);
    spegeldorr(P, natt, dx, -1, dw, 29, HAMNBLA, true);
    blaTxt(P, cx, -48, $t('HAMNKONTORET'), HAMNBLA[2], 0xf4f1ea, HAMNBLA[0]);
    fyll(P, dx - 7, -3, dx + dw + 6, 0, (X, Y) => tone(STEN, Y === -3 ? 0.95 : 0.55 - (Y + 3) * 0.1 + ((X - dx) % 9 === 0 ? -0.2 : 0), X, Y));
    vagglykta(P, dx - 9, -16, natt); vagglykta(P, dx + dw + 6, -16, natt);
    // flaggstången på taket
    P.vl(w - 16, top - 44, 40, ZINK[3]); P.vl(w - 15, top - 44, 40, ZINK[1]); P.px(w - 16, top - 45, MASS[4]); P.px(w - 15, top - 45, MASS[2]);
    SVERIGE(P, w - 14, top - 43);
  },
  // MAGASIN 3: tegelmagasin med gaveln mot kajen, granitsockel, korbelband, segmentbågar över fönstren, gröna
  // lastluckor i mittaxeln, oxöga och hissbalk i gavelns topp, ankarslut och stuprör.
  magasin(P, { w, h, cx, dx, dw, natt }) {
    const top = -h, half = (w >> 1) + 4, peak = top - 44, inne = gavel(P, cx, peak, top, half);
    tegelmur(P, 0, peak, w - 1, -9, 11);
    for (let Y = peak; Y < top; Y++) for (let X = 0; X < w; X++) if (!inne(X, Y)) P.erase(X, Y, 1, 1);
    kopa(P, -6, w + 5, peak - 1, top, cx, half, SKIF, 3);
    for (const by of [top, -80, -46]) { for (let X = 0; X < w; X++) { P.px(X, by, tone(TEGEL, (X % 3 === 2) ? 0.2 : 0.78, X, by)); P.px(X, by + 1, tone(TEGEL, X % 3 === 2 ? 0.15 : 0.5, X, by + 1)); } P.darken(0, by + 2, w, 1, 0.78); }
    for (const ax of [24, 76, 144, 196]) { ankarslut(P, ax, -79); ankarslut(P, ax, -45); }
    granit(P, 0, w - 1, -8, 0, 9, 16);
    // fönstren med gröna bågar och tegelvalv
    for (const fx of [14, 40, 66, 142, 168, 194 - 6]) {
      fonster(P, natt, fx, -104, 12, 16, { ram: GRON, sp: [2, 3], valv: TEGEL, tand: hash(fx, 3, 9) > 0.6 });
      fonster(P, natt, fx, -72, 12, 16, { ram: GRON, sp: [2, 3], valv: TEGEL, tand: hash(fx, 4, 9) > 0.5 });
    }
    for (const fx of [14, 40, 162, 188]) fonster(P, natt, fx, -36, 14, 16, { ram: GRON, sp: [2, 2], valv: TEGEL, tand: hash(fx, 5, 9) > 0.4 });
    // lastluckorna i mittaxeln
    for (const [ly0, ly1] of [[-106, -86], [-77, -57]]) {
      fyll(P, cx - 12, ly0 - 1, cx + 11, ly1 + 1, (X, Y) => (X < cx - 10 || X > cx + 9 || Y < ly0 || Y > ly1) ? tone(STEN, X < cx - 10 || Y < ly0 ? 0.92 : 0.45, X, Y) : null);
      lockpanel(P, cx - 10, ly0, cx + 9, ly1, GRON, 4, 4);
      P.vl(cx - 1, ly0, ly1 - ly0 + 1, GRON[0]);
      for (const Y of [ly0 + 3, ly1 - 3]) { P.hl(cx - 10, Y, 7, JARN[1]); P.hl(cx - 10, Y - 1, 6, JARN[3]); P.hl(cx + 3, Y, 7, JARN[1]); P.hl(cx + 4, Y - 1, 6, JARN[3]); }
      P.hl(cx - 13, ly1 + 2, 26, ZINK[3]); P.hl(cx - 13, ly1 + 3, 26, ZINK[0]);
    }
    // oxögat och hissbalken med block och krok
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d > 5.4) continue; P.px(cx + x, top - 16 + y, d > 4.2 ? (x + y < 0 ? STEN[4] : STEN[1]) : natt ? tone(GLN, 0.8, x, y) : tone(GLD, 0.75 - (y + 4) * 0.06 + (x - y === 2 ? 0.25 : 0), x, y)); }
    P.hl(cx - 5, top - 16, 11, natt ? GLN[1] : GRON[2]); P.vl(cx, top - 21, 11, natt ? GLN[1] : GRON[2]);
    fyll(P, cx - 4, top - 38, cx + 3, top - 32, (X, Y) => tone(TRA, Y === top - 38 ? 0.95 : X === cx - 4 ? 0.8 : X === cx + 3 ? 0.25 : 0.55, X, Y));
    P.rect(cx - 2, top - 31, 4, 3, JARN[2]); P.hl(cx - 2, top - 31, 4, JARN[4]);
    P.vl(cx, top - 28, 40, 0xc8b890); P.vl(cx + 1, top - 28, 40, 0x8a7a58);
    P.rect(cx - 1, top + 12, 4, 3, JARN[2]); P.px(cx + 2, top + 15, JARN[3]); P.px(cx + 2, top + 16, JARN[3]); P.px(cx + 1, top + 17, JARN[3]);
    // porten: gröna plankblad med beslag och en tegelbåge
    for (let X = dx - 3; X < dx + dw + 3; X++) { P.px(X, -43, tone(TEGEL, X % 3 === 2 ? 0.2 : 0.8, X, -43)); P.px(X, -42, tone(TEGEL, 0.5, X, -42)); P.px(X, -41, FOG[0]); }
    lockpanel(P, dx, -40, dx + dw - 1, -1, GRON, 8, 5);
    P.vl(dx + (dw >> 1) - 1, -40, 40, GRON[0]); P.vl(dx + (dw >> 1), -40, 40, GRON[3]);
    for (const Y of [-34, -8]) { P.hl(dx, Y, 12, JARN[1]); P.hl(dx, Y - 1, 11, JARN[3]); P.hl(dx + dw - 12, Y, 12, JARN[1]); P.hl(dx + dw - 11, Y - 1, 11, JARN[3]); }
    P.rect(dx + (dw >> 1) - 3, -22, 2, 4, MASS[2]); P.rect(dx + (dw >> 1) + 1, -22, 2, 4, MASS[2]);
    pskugga(P, dx, dx + dw - 1, -40, 2, 0.12);
    // skylten högt i gaveln under oxögat: nere vid porten skymdes den av kranens arm (som står framför huset)
    blaTxt(P, cx, top - 10, $t('MAGASIN 3'), 0xf4f1ea, 0x2a2a30, 0x2a2a30);
    stupror(P, 2, top + 2, -11); stupror(P, w - 6, top + 2, -11);
    vagglykta(P, dx - 7, -22, natt);
  },
  // FISKMARKNADEN: öppen hall med falsat plåttak, vit gavelbräda med sågad list, gjutjärnspelare med konsoler,
  // bakvägg i trä med kakel bakom stånden, skylten, hängande lampor, nät och prislistor.
  hall(P, { w, h, cx, natt }) {
    const top = -h, ft = top + 11;
    // inne i hallen: bakväggen i skugga, kaklet bakom stånden
    lockpanel(P, 2, ft, w - 3, -1, TRA, 5, 5);
    fyll(P, 2, -30, w - 3, -1, (X, Y) => { const gx = ((X % 6) + 6) % 6, gy = ((Y % 5) + 5) % 5; return gx === 5 || gy === 4 ? KAKEL[1] : tone(KAKEL, 0.72 - (X / w) * 0.1 + (gx === 0 || gy === 0 ? 0.12 : 0), X, Y); });
    P.hl(2, -31, w - 4, TRA[1]); P.hl(2, -32, w - 4, TRA[3]);
    pskugga(P, 2, w - 3, ft, 10, 0.06);
    P.darken(2, ft, w - 4, -ft, 0.86);
    // takstolar inne
    for (let X = 30; X < w - 20; X += 48) { P.rect(X, ft, 2, 3, TRA[0]); }
    P.hl(2, ft + 3, w - 4, TRA[0]);
    // skylten med fisken
    const s = $t('FISKMARKNADEN'), r = blaTxt(P, cx, ft + 14, s, 0x1e3a5a, 0xf4f1ea, 0x8ab0d0);
    if (r) spr(P, r[0] - 14, ft + 16, ['.....', 'k..kk', 'kk.kk', 'kkkkk', 'kk.kk', 'k..kk'], { k: 0x8ab0d0 });
    // nät och fiskar på krokar, prislistor (krita på svarta tavlor)
    for (const nx of [40, 150 - 64, 214, 262]) { for (let j = 0; j < 14; j++) for (let i = -4; i <= 4; i++) if (((i + j) & 1) === 0 && Math.abs(i) <= 2 + (j >> 2)) P.px(nx + i + Math.round(Math.sin(j * 0.7)), ft + 16 + j, 0x8aa0a8, 0.85); P.rect(nx - 1, ft + 14, 3, 2, JARN[3]); }
    for (const bx of [14, w - 34]) { P.rect(bx - 1, ft + 13, 22, 16, TRA[3]); P.rect(bx, ft + 14, 20, 14, 0x24302c); for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i += 1) if (hash(i, j, bx) > 0.35 && (i < 9 || i > 11)) P.px(bx + 2 + i, ft + 16 + j * 3, i > 11 ? 0xf0d070 : 0xd8e0dc); }
    // lampor som hänger från takstolarna
    for (let k = 0; k < 6; k++) {
      const lx = 26 + k * 50; P.vl(lx, ft + 3, 6, JARN[2]);
      fyll(P, lx - 3, ft + 9, lx + 3, ft + 11, (X, Y) => tone(GRON, Y === ft + 9 ? 0.9 : X < lx ? 0.7 : 0.4, X, Y));
      P.hl(lx - 1, ft + 12, 3, natt ? 0xfff0c4 : 0xf4ecd0);
    }
    // gjutjärnspelarna med konsoler och sockel
    for (const px of [1, 100, 196, w - 5]) {
      fyll(P, px, ft, px + 3, -3, (X, Y) => tone(GRON, X === px ? 0.92 : X === px + 3 ? 0.18 : 0.55, X, Y));
      P.rect(px - 1, ft, 6, 2, GRON[3]); P.hl(px - 1, ft + 2, 6, GRON[0]);
      for (let i = 0; i < 5; i++) { if (px > 2) P.px(px - 1 - i, ft + 6 - i, GRON[2]); if (px < w - 6) P.px(px + 4 + i, ft + 6 - i, GRON[1]); }
      fyll(P, px - 1, -3, px + 4, 0, (X, Y) => tone(STEN, Y === -3 ? 0.95 : X === px + 4 ? 0.3 : 0.6, X, Y));
    }
    // plåttaket och gavelbrädan med sågad list
    plattak(P, -8, w + 7, top - 1, 14, 0.5, ZINK, 5, 6);
    fyll(P, -6, top, w + 5, ft - 1, (X, Y) => tone(VIT, (Y === top ? 0.97 : Y === ft - 1 ? 0.45 : 0.78) - (X + 6) / (w + 12) * 0.12, X, Y));
    for (let X = -6; X <= w + 5; X++) { const k = ((X % 6) + 6) % 6; if (k >= 1 && k <= 4) P.px(X, ft, VIT[2]); if (k === 2 || k === 3) P.px(X, ft + 1, VIT[1]); }
    P.hl(-6, top + 3, w + 12, HAMNBLA[3]); P.hl(-6, top + 4, w + 12, HAMNBLA[2]);
    pskugga(P, 2, w - 3, ft + 1, 3, 0.1);
  },
  // BÅTAFFÄREN: plåtskjul med gaveln mot kajen, vit vindskiva, skjutport på skena, fönster, livboj, åror och skylt
  bataffar(P, { w, h, cx, dx, dw, natt }) {
    const top = -h, half = (w >> 1) + 4, peak = top - 28, inne = gavel(P, cx, peak, top, half);
    korrplat(P, 0, peak, w - 1, -6, PLAT, 12, 4);
    for (let Y = peak; Y < top; Y++) for (let X = 0; X < w; X++) if (!inne(X, Y)) P.erase(X, Y, 1, 1);
    kopa(P, -6, w + 5, peak - 1, top, cx, half, VIT, 2);
    for (const X of [0, w - 1]) P.vl(X, top, -6 - top, X === 0 ? PLAT[4] : PLAT[0]);
    fyll(P, 0, -5, w - 1, 0, (X, Y) => tone(STEN, Y === -5 ? 0.9 : 0.55 - ((X % 24) === 23 ? 0.25 : 0) - X / w * 0.1, X, Y));
    // segelbåtsskylten på nocken
    spr(P, cx - 9, peak - 18, ['.........b', '........bb', '.......bbb', '......bbbb', '.....bbbbb', '....bbbbbb', '...bbbbbbbc', '..bbbbbbbbc', '.........c', 'rrrrrrrrrrrrrrrrrr', '.rRRRRRRRRRRRRRRr.', '..rrrrrrrrrrrrrr..'], { b: 0xf4f1ea, c: 0xc8c4bc, r: 0xd8343c, R: 0xa82028 });
    P.vl(cx, peak - 6, 6, JARN[2]);
    const s = $t('BÅTAFFÄREN'); signPlate(P, cx, top + 4, s, 0xf4f1ea, 0x1c3e6e, { small: textW(BIG, s) > w - 60, border: 0x1c3e6e });
    fonster(P, natt, 14, top + 24, 20, 14, { sp: [2, 1], tand: true });
    fonster(P, natt, w - 34, top + 24, 20, 14, { sp: [2, 1], tand: true });
    // skjutporten på sin skena
    korrplat(P, dx, -46, dx + dw - 1, -6, HAMNBLA, 13, 6);
    fyll(P, dx - 3, -51, dx + dw + 2, -48, (X, Y) => tone(JARN, Y === -51 ? 0.9 : 0.4, X, Y));
    for (const X of [dx + 6, dx + dw - 8]) { P.rect(X, -48, 3, 2, JARN[1]); P.px(X + 1, -48, JARN[4]); }
    for (let i = 0; i <= 38; i++) { const X = dx + 3 + Math.round(i * (dw - 7) / 38), Y = -9 - i; P.px(X, Y, HAMNBLA[4]); P.px(X + 1, Y, HAMNBLA[1]); }
    P.vl(dx, -46, 41, HAMNBLA[4]); P.vl(dx + dw - 1, -46, 41, HAMNBLA[0]); P.hl(dx, -27, dw, HAMNBLA[0]);
    P.rect(dx + dw - 8, -28, 4, 3, JARN[3]);
    // livbojen, årorna och industrilamporna
    livboj(P, 34, -24); livboj(P, w - 30, -50);
    for (const [ax, sx] of [[w - 52, 1], [w - 38, -1]]) { for (let i = 0; i < 26; i++) { P.px(ax + Math.round(i * sx * 0.4), -42 + i, TRA[3]); P.px(ax + Math.round(i * sx * 0.4) + 1, -42 + i, TRA[1]); } fyll(P, ax + Math.round(26 * sx * 0.4) - 1, -16, ax + Math.round(26 * sx * 0.4) + 2, -10, (X, Y) => tone(TRA, X === ax + Math.round(26 * sx * 0.4) - 1 ? 0.9 : 0.55, X, Y)); }
    for (const lx of [dx - 6, dx + dw + 5]) { P.hl(lx - 3, -58, 4, JARN[2]); P.vl(lx, -58, 3, JARN[2]); fyll(P, lx - 3, -55, lx + 3, -53, (X, Y) => tone(GRON, Y === -55 ? 0.9 : 0.45, X, Y)); P.hl(lx - 1, -52, 3, natt ? 0xfff0c4 : 0xe8e0c8); }
    stupror(P, 3, top + 1, -8); stupror(P, w - 7, top + 1, -8);
    for (const [rx, ry] of [[22, top + 12], [w - 26, top + 40], [60, -12]]) for (let j = 0; j < 6; j++) P.px(rx, ry + j, ROST[j < 3 ? 2 : 1], 0.7 - j * 0.1);
  },
  // SKEPPSHANDELN: vit liggande panel, blå hörnbrädor, valmat plåttak, randiga markiser över skyltfönstren,
  // varor i fönstren, ankarskylten på rund plåt och lykta vid dörren
  skeppshandel(P, { w, h, cx, dx, dw, natt }) {
    const top = -h;
    plattak(P, -5, w + 4, top - 4, 16, 1.0, SKIF, 6, 7);
    takfot(P, 0, w - 1, top - 1);
    liggpanel(P, 0, top, w - 1, -7, VIT, 6);
    pskugga(P, 0, w - 1, top, 4);
    for (const kx of [0, w - 4]) fyll(P, kx, top, kx + 3, -7, (X) => tone(HAMNBLA, X === kx ? 0.9 : X === kx + 3 ? 0.3 : 0.6, X, 0));
    granit(P, 0, w - 1, -6, 0, 7);
    blaTxt(P, cx, top + 4, $t('SKEPPSHANDEL'), HAMNBLA[2], 0xf4f1ea, HAMNBLA[0]);
    for (const fx of [8, w - 36]) {
      fonster(P, natt, fx, top + 26, 28, 24, { ram: VIT, sp: [2, 1], tand: true });
      // markisen
      for (let j = 0; j < 6; j++) for (let X = fx - 3; X <= fx + 30; X++) { const r = (((X - fx + 3) / 4) | 0) % 2; P.px(X, top + 17 + j, r ? (j === 0 ? 0xffffff : 0xeeeae2) : (j === 0 ? HAMNBLA[3] : HAMNBLA[2])); }
      for (let X = fx - 3; X <= fx + 30; X++) { const k = (X - fx + 3) % 4; if (k === 1 || k === 2) P.px(X, top + 23, (((X - fx + 3) / 4) | 0) % 2 ? 0xd8d4cc : HAMNBLA[1]); }
      pskugga(P, fx - 2, fx + 29, top + 24, 2, 0.12);
    }
    // varorna i fönstren
    const v1 = 8 + 3, v2 = w - 33, gy = top + 47;
    fyll(P, v1, gy - 8, v1 + 6, gy, (X, Y) => (Math.hypot(X - v1 - 3, Y - gy + 4) < 4 ? ((X + Y) % 2 ? 0xc8b890 : 0xa89868) : null));   // repkveilen
    P.rect(v1 + 9, gy - 10, 5, 8, JARN[2]); P.rect(v1 + 10, gy - 9, 3, 5, natt ? GLN[4] : 0xf0e0a0); P.hl(v1 + 9, gy - 11, 5, JARN[3]);   // stormlyktan
    P.rect(v1 + 16, gy - 7, 5, 6, RODT[2]); P.hl(v1 + 16, gy - 7, 5, RODT[3]);
    for (let k = 0; k < 3; k++) { P.rect(v2 + k * 7, gy - 6, 5, 5, [0xf0c030, 0xd8343c, 0x3e8a34][k]); P.hl(v2 + k * 7, gy - 6, 5, mix([0xf0c030, 0xd8343c, 0x3e8a34][k], 0xffffff, 0.35)); }
    P.rect(v2 + 4, gy - 14, 12, 7, 0x2a5aa8); P.hl(v2 + 4, gy - 14, 12, 0x5890e8); P.rect(v2 + 6, gy - 12, 8, 1, 0xf4f1ea);   // sjökortet
    // dörren, ankarplåten, trappsteget och lyktan
    fyll(P, dx - 2, -33, dx + dw + 1, -1, (X) => tone(VIT, X < dx ? 0.92 : X >= dx + dw ? 0.45 : 0.8, X, 0));
    spegeldorr(P, natt, dx, -1, dw, 31, HAMNBLA, true);
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y); if (d <= 7.4) P.px(cx + x, -44 + y, d > 6.2 ? HAMNBLA[x + y < 0 ? 3 : 1] : (x + y < -3 ? 0xfffdf6 : 0xf0ece2)); }
    spr(P, cx - 3, -48, ['...k...', '..kkk..', '...k...', 'k..k..k', 'kk.k.kk', '.kkkkk.', '..kkk..'], { k: HAMNBLA[1] });
    fyll(P, dx - 4, -3, dx + dw + 3, 0, (X, Y) => tone(STEN, Y === -3 ? 0.95 : 0.5, X, Y));
    vagglykta(P, dx + dw + 5, -18, natt);
  },
  // RÖKERIET: tjärad lockpanel med vita knutar, tegeltak, hög skorsten (röken ritas av scenen), skärmtak över
  // fiskhängningen, ett litet fönster och en vedtrave
  rokeri(P, { w, h, cx, dx, dw, natt }) {
    const top = -h;
    pannor(P, -5, w + 4, top - 3, 16, 0.55, TAKR, 8);
    skorsten(P, w - 30, top - 30, 10, 22);
    takfot(P, 0, w - 1, top - 1);
    lockpanel(P, 0, top, w - 1, -7, TJARA, 7, 6);
    pskugga(P, 0, w - 1, top, 4);
    for (const kx of [0, w - 4]) fyll(P, kx, top, kx + 3, -7, (X) => tone(VIT, X === kx ? 0.97 : X === kx + 3 ? 0.42 : 0.76, X, 0));
    P.hl(0, -7, w, VIT[3]); P.hl(0, -6, w, VIT[1]);
    granit(P, 0, w - 1, -5, 0, 13, 12);
    blaTxt(P, cx, top + 4, $t('RÖKERI'), 0x5e3a20, 0xf8e080, 0x2a1a10);
    // skärmtaket och fisken på krokar
    fyll(P, 30, top + 17, 84, top + 20, (X, Y) => tone(ZINK, Y === top + 17 ? 0.95 : 0.5 - (X - 30) / 54 * 0.2, X, Y));
    pskugga(P, 31, 83, top + 21, 3, 0.12);
    P.hl(32, top + 22, 50, JARN[2]);
    for (let k = 0; k < 9; k++) { const fx = 34 + k * 5 + (k > 4 ? 1 : 0); P.vl(fx + 1, top + 22, 2, JARN[3]); spr(P, fx, top + 24, ['.k.', 'kkk', 'kdk', 'kkk', 'kdk', '.k.', 'k.k'], { k: [0xd08840, 0xb86a30, 0xc87a38][k % 3], d: 0x8a4a20 }); }
    fonster(P, natt, 10, top + 28, 14, 12, { sp: [2, 2], gardin: 0xf0e4c8, tand: true });
    fonster(P, natt, w - 22, top + 28, 14, 12, { sp: [2, 2], tand: false, mork: true });
    // dörren: plankdörr med vit omfattning och Z-regel
    fyll(P, dx - 2, -31, dx + dw + 1, -7, (X) => tone(VIT, X < dx ? 0.95 : X >= dx + dw ? 0.45 : 0.8, X, 0));
    lockpanel(P, dx, -29, dx + dw - 1, -7, TRA, 9, 4);
    for (const Y of [-25, -11]) { P.hl(dx + 1, Y, dw - 2, TRA[4]); P.hl(dx + 1, Y + 1, dw - 2, TRA[1]); }
    for (let i = 0; i < 13; i++) { P.px(dx + 2 + Math.round(i * (dw - 5) / 13), -12 - i, TRA[4]); P.px(dx + 3 + Math.round(i * (dw - 5) / 13), -12 - i, TRA[1]); }
    P.rect(dx + dw - 4, -19, 2, 3, JARN[3]);
    fyll(P, dx - 3, -6, dx + dw + 2, 0, (X, Y) => tone(TRA, Y === -6 ? 0.9 : 0.5 - (Y + 6) * 0.05, X, Y));   // trappan i trä
    // vedtraven vid knuten
    for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - (j > 2 ? 1 : 0); k++) { const vx = -9 + k * 4 + (j & 1) * 2, vy = -3 - j * 3; P.rect(vx, vy - 1, 3, 3, TRA[3]); P.px(vx + 1, vy, TRA[1]); P.px(vx, vy - 1, TRA[4]); }
    P.hl(-10, 0, 17, TRA[0]);
    vagglykta(P, dx - 7, -16, natt);
  },
  // FÄRJETERMINALEN: vit puts med betongsockel, blå takkant och räcke, glasparti med poster och spegling, klocka,
  // skylt och färjeikon över entrén, skärmtak, glasdörrar och avgångstavla
  terminal(P, { w, h, cx, dx, dw, natt }) {
    const top = -h;
    puts(P, 0, top, w - 1, -6, VIT, 9);
    fyll(P, 0, -5, w - 1, 0, (X, Y) => tone(STEN, Y === -5 ? 0.92 : 0.6 - ((X % 20) === 19 ? 0.3 : 0) - X / w * 0.08, X, Y));
    // räcket och den blå takkanten
    P.hl(-3, top - 11, w + 6, ZINK[4]); P.hl(-3, top - 10, w + 6, ZINK[1]);
    for (let X = -2; X < w + 3; X += 8) P.vl(X, top - 10, 4, ZINK[2]);
    fyll(P, -4, top - 6, w + 3, top - 1, (X, Y) => tone(HAMNBLA, (Y === top - 6 ? 0.95 : Y === top - 1 ? 0.2 : 0.6) - (X + 4) / (w + 8) * 0.1, X, Y));
    pskugga(P, 0, w - 1, top, 3);
    // masten med radarn
    P.vl(w - 20, top - 40, 30, ZINK[3]); P.vl(w - 19, top - 40, 30, ZINK[1]); P.hl(w - 26, top - 34, 14, ZINK[2]); P.hl(w - 25, top - 35, 12, ZINK[4]); P.px(w - 20, top - 41, RODT[3]);
    klocka(P, cx, top + 9, 7);
    // glaspartiet
    for (let x = 6; x < w - 10; x += 32) fonster(P, natt, x, top + 20, 28, 30, { ram: ZINK, sp: [1, 2], bleck: false, tand: true });
    P.hl(4, top + 52, w - 8, ZINK[4]); P.hl(4, top + 53, w - 8, ZINK[1]); P.darken(4, top + 54, w - 8, 1, 0.8);
    // skylten med färjan, skärmtaket och dörrarna
    const s = $t('FÄRJA SOLÖN'), r = blaTxt(P, cx, -50, s, HAMNBLA[2], 0xf4f1ea, HAMNBLA[0]);
    if (r) spr(P, r[0] + r[2] + 4, -49, ['........', 'kkkkkkkk', '.kkkkkk.', '..kkkk..', 'k.......', 'kkk..kkk', 'kkkkkkkk'], { k: HAMNBLA[2] });
    fyll(P, dx - 6, -38, dx + dw + 5, -36, (X, Y) => tone(HAMNBLA, Y === -38 ? 0.95 : 0.35, X, Y));
    pskugga(P, dx - 4, dx + dw + 3, -35, 3, 0.1);
    for (const [a, b] of [[dx, dx + (dw >> 1) - 1], [dx + (dw >> 1), dx + dw - 1]]) fonster(P, natt, a, -34, b - a + 1, 33, { ram: ZINK, sp: [1, 1], bleck: false, tand: true });
    P.rect(dx + (dw >> 1) - 3, -20, 2, 5, ZINK[4]); P.rect(dx + (dw >> 1) + 1, -20, 2, 5, ZINK[4]);
    // avgångstavlan
    const tx = dx + dw + 14; P.rect(tx - 1, -33, 34, 20, ZINK[1]); P.rect(tx, -32, 32, 18, 0x14181e);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 28; i++) if (hash(i >> 1, j, 21) > 0.3 && (i < 14 || i > 17)) P.px(tx + 2 + i, -30 + j * 4, i > 20 ? 0x7ad07a : 0xf0c040);
    P.vl(tx + 6, -13, 13, ZINK[2]); P.vl(tx + 26, -13, 13, ZINK[2]);
  },
};
export function husBild(id, natt) {
  const Hs = HUS[id];
  return bild(`hus|${id}|${natt}`, Hs.w + 20, Hs.h + 60, 10, Hs.h + 56, (P) => {
    const w = Hs.w, h = Hs.h;
    MALA[Hs.typ](P, { w, h, cx: w >> 1, dx: Hs.door.x0 - Hs.x, dw: Hs.door.x1 - Hs.door.x0, natt });
    // markskugga längs foten och en kort slagskugga åt höger (ljuset uppifrån vänster)
    for (let x = -2; x < w + 2; x++) { P.px(x, 1, 0x1a1420, 0.32); P.px(x, 2, 0x1a1420, 0.16); }
    for (let i = 0; i < 7; i++) for (let y = Math.max(-3, -6 + i); y <= 2; y++) P.px(w + i, y, 0x1a1420, 0.22);
  });
}
export function ritaHus(ctx, id, natt, baseY) { const Hs = HUS[id]; put(ctx, husBild(id, natt), Hs.x + 10, baseY + 4); }

// ---------- rekvisitan på kajen ----------
export function ritaStand(ctx, s, natt) {
  const typ = s.id;
  skugga(ctx, s.x, s.y, 44);
  put(ctx, bild('stand|' + typ + natt, 56, 52, 28, 48, (P) => {
    P.rect(-21, -12, 42, 12, TRA[2]); P.hl(-21, -12, 42, TRA[4]); P.hl(-21, -1, 42, TRA[0]); P.vl(-20, -36, 36, TRA[1]); P.vl(19, -36, 36, TRA[1]);
    for (let i = -23; i < 23; i++) { const c = ((i + 23) / 5 | 0) % 2 ? 0xf4f1ea : 0x2a5aa8; P.rect(i, -42, 1, 7 + [2, 3, 3, 2, 1][(i + 23) % 5], c); }
    fyll(P, -19, -18, 18, -13, (X, Y) => (Y === -18 ? 0xe8f4f8 : 0xc8e0ec));   // isen i disken
    if (typ === 'fisk') { for (let k = 0; k < 4; k++) spr(P, -18 + k * 9, -18, ['k..kkkk', 'kk.kkkw', 'k..kkkk'], { k: [0x8ab0c0, 0xa8b8a0, 0x9ab8d0, 0xb0a890][k], w: 0x1a1414 }); }
    else if (typ === 'rokt') { for (let k = 0; k < 4; k++) spr(P, -17 + k * 9, -18, ['kkkkkk.', 'kkkkkkk', '.kkkkk.'], { k: [0xd88060, 0xc06448][k % 2] }); P.rect(-18, -22, 36, 1, 0x3a2a20); }
    else { for (let k = 0; k < 14; k++) { const px = -18 + (k % 7) * 5, py = -18 + (k > 6 ? 3 : 0); P.px(px, py, 0xf0a0a0); P.px(px + 1, py, 0xf8c0b0); P.px(px + 2, py + 1, 0xf0a0a0); } }
    const s2 = typ === 'fisk' ? $t('FÄRSK FISK') : typ === 'rokt' ? $t('RÖKT') : $t('RÄKOR'), tw = textW(SMALL, s2); P.rect(-(tw >> 1) - 3, -31, tw + 6, 9, 0x1e3a5a); text(P, SMALL, s2, -(tw >> 1), -29, 0xf4f1ea);
    P.rect(-2, -8, 4, 6, 0x3a2a2a); P.px(-1, -8, 0xf0cfae); P.px(0, -8, 0xf0cfae); P.rect(-3, -3, 6, 2, 0xf4f1ea);   // säljaren bakom disken (förkläde)
  }), s.x, s.y);
}
export function ritaFiskbil(ctx, natt) {
  const { x, y } = FISKBIL;
  skugga(ctx, x, y, 56);
  put(ctx, bild('fiskbil|' + natt, 72, 64, 36, 60, (P) => {
    fyll(P, -26, -36, 26, -4, (X, Y) => (X === -26 || X === 26 ? 0x1e3a5a : tone([0x1e3a5a, 0x2a5aa8, 0x3a7bd5, 0x5890e8, 0x8ab4e8], 0.55 - (X + 26) * 0.003 + (Y > -10 ? -0.15 : 0), X, Y)));
    P.rect(-20, -28, 28, 14, natt ? 0xffe8a0 : 0xb8e4f4); P.box(-20, -28, 28, 14, VIT[3]); P.rect(-22, -14, 32, 3, TRA[3]);
    for (let j = 0; j < 6; j++) for (let i = -30 + j; i < 30 - j; i++) P.px(i, -44 + j, ((i + 30) / 6 | 0) % 2 ? 0xf4f1ea : 0xd8343c);   // markis
    P.rect(-1, -26, 3, 4, 0x3a2a2a); P.px(0, -26, 0xf0cfae); P.rect(-2, -22, 5, 2, 0xf4f1ea);
    for (const wx of [-18, 14]) { P.rect(wx, -4, 6, 5, 0x1c1a20); P.px(wx + 2, -2, 0x8a8a94); }   // hjulen
    P.rect(26, -20, 4, 3, 0x8a8a94); P.rect(-30, -20, 4, 3, 0x8a8a94);
    const s = $t('FISK & CHIPS'), tw = textW(SMALL, s); P.rect(-(tw >> 1) - 3, -36, tw + 6, 9, 0xf4f1ea); text(P, SMALL, s, -(tw >> 1), -34, 0xd8343c);
    spr(P, 12, -12, ['.kkkk.', 'kkkkkk', 'kgkgkk', '.kkkk.'], { k: 0xf0c030, g: 0xd8a040 }); P.rect(-16, -12, 8, 5, 0xf4f1ea); P.rect(-15, -11, 6, 3, 0xe0b040);   // en strut pommes och en fisk
  }), x, y);
}
export function ritaTrailer(ctx, T, natt) {
  skugga(ctx, T.x, T.y, 50);
  put(ctx, bild('trailer|' + T.typ, 70, 44, 34, 40, (P) => {
    // trailern: ram och dragstång i galvat stål, stödhjul, två hjul med stänkskärmar
    fyll(P, -24, -9, 24, -7, (X, Y) => tone(ZINK, Y === -9 ? 0.92 : Y === -7 ? 0.2 : 0.55, X, Y));
    fyll(P, 25, -8, 32, -7, (X, Y) => tone(ZINK, Y === -8 ? 0.85 : 0.3, X, Y)); P.rect(31, -9, 2, 2, JARN[2]); P.vl(28, -6, 4, ZINK[1]); P.rect(27, -2, 3, 2, JARN[1]);
    for (const wx of [-15, 9]) {
      fyll(P, wx - 1, -9, wx + 6, -8, (X, Y) => (Y === -9 ? ZINK[4] : ZINK[1]));
      for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { if ((i === 0 || i === 5) && (j === 0 || j === 5)) continue; P.px(wx + i, -6 + j, (i === 1 || j === 1) && i < 4 && j < 4 ? JARN[3] : JARN[1]); }
      P.rect(wx + 2, -4, 2, 2, ZINK[3]); P.px(wx + 2, -4, ZINK[4]);
    }
    const motor = T.typ === 'motor', pal = motor ? [0x8a8e98, 0xb4b8c0, 0xd8dce2, 0xeef0f4, 0xffffff] : TRA;
    // skrovet: reling, plankor (roddbåten) eller vit glasfiber med blå rand (motorbåten), mörk kontur nertill
    for (let x = -20; x <= 20; x++) {
      const t = -22 + Math.round(Math.pow(Math.abs(x) / 20, 2) * 4), b = -10 - Math.round(Math.pow(Math.abs(x) / 20, 2.2) * 4);
      for (let y = t; y <= b; y++) {
        const u = (y - t) / Math.max(1, b - t);
        let c = y === t ? pal[4] : y === b ? pal[0] : tone(pal, (u < 0.4 ? 0.72 : 0.45) - (x + 20) / 40 * 0.14, x, y);
        if (!motor && y > t && y < b && (y - t) % 3 === 0) c = pal[1];
        if (motor && y === b - 2) c = 0x2a5ad0; if (motor && y === b - 1) c = 0x1c3e8e;
        if (Math.abs(x) === 20 && y > t) c = pal[0];
        P.px(x, y, c);
      }
    }
    if (motor) {
      fyll(P, -6, -30, 8, -23, (X, Y) => (Y === -30 ? 0xffffff : X === 8 ? 0xb4b8c0 : 0xeef0f4));
      fyll(P, -5, -29, 1, -26, (X, Y) => tone(GLD, 0.85 - (Y + 29) * 0.15, X, Y)); fyll(P, 3, -29, 6, -26, (X, Y) => tone(GLD, 0.8, X, Y));
      fyll(P, 18, -18, 22, -10, (X, Y) => (Y === -18 ? 0x4a4a52 : X === 22 ? 0x16161a : 0x2a2a30)); P.hl(18, -15, 5, 0xd8343c); P.vl(20, -9, 3, 0x2a2a30);
    } else {
      for (const tx of [-9, 1, 10]) { P.hl(tx - 1, -19, 4, TRA[4]); P.hl(tx - 1, -18, 4, TRA[1]); }
      P.line(-14, -21, 14, -23, TRA[4]); P.line(-14, -20, 14, -22, TRA[1]);
      fyll(P, 13, -24, 17, -21, (X, Y) => (Y === -24 ? TRA[4] : TRA[2]));
    }
    const s = `${BATTYPER[T.typ].namn} ${BATTYPER[T.typ].pris} kr`; void s;
  }), T.x, T.y);
}
export function ritaKran(ctx) {
  const { x, y } = KRAN;
  skugga(ctx, x, y, 30);
  put(ctx, bild('kran', 120, 112, 40, 108, (P) => {
    const G = KRANGUL;
    // underredet på rälsen: balk med ljus överkant, två boggier med hjul
    fyll(P, -15, -13, 14, -7, (X, Y) => tone(G, (Y === -13 ? 0.95 : Y === -7 ? 0.2 : 0.62) - (X + 15) / 30 * 0.14, X, Y));
    for (let X = -12; X < 13; X += 5) { P.px(X, -11, G[1]); P.px(X + 1, -9, G[1]); }
    for (const bx of [-15, 4]) { fyll(P, bx, -6, bx + 10, -4, (X, Y) => tone(JARN, Y === -6 ? 0.8 : 0.4, X, Y)); for (const wx of [bx + 1, bx + 6]) { fyll(P, wx, -3, wx + 3, 0, (X, Y) => (X === wx && Y === -3 ? JARN[4] : X === wx + 3 || Y === 0 ? JARN[0] : JARN[2])); P.px(wx + 1, -2, ZINK[3]); } }
    // masten: fackverk med ljus vänsterram och skuggad högerram
    for (let Y = -92; Y < -13; Y++) { P.px(-6, Y, G[4]); P.px(-5, Y, G[2]); P.px(4, Y, G[1]); P.px(5, Y, G[0]); }
    for (let Y = -92; Y < -14; Y += 8) { P.hl(-4, Y, 8, G[2]); P.hl(-4, Y + 1, 8, G[0]); for (let i = 0; i < 7; i++) P.px(-4 + i, Y + 1 + i, G[1]); }
    // vridkransen, hytten och toppen
    fyll(P, -12, -95, 9, -93, (X, Y) => tone(JARN, Y === -95 ? 0.85 : 0.35, X, Y));
    fyll(P, -10, -106, 7, -96, (X, Y) => (Y === -106 ? 0xffffff : X === 7 ? 0xb4b0a8 : Y === -96 ? 0xc8c4bc : 0xeeeae2));
    fyll(P, -8, -104, -1, -99, (X, Y) => tone(GLD, 0.85 - (Y + 104) * 0.1 + (X - Y === 97 ? 0.2 : 0), X, Y)); P.rect(1, -104, 4, 8, 0xc8c4bc); P.px(4, -100, MASS[3]);
    P.hl(-11, -107, 20, G[3]); P.vl(0, -112, 5, JARN[2]); P.px(0, -112, 0xff5040);
    // bommen åt höger: över- och underram med diagonaler
    for (let i = 0; i <= 72; i++) { const X = 8 + i, yy = -97 - Math.round(i * 0.1); P.px(X, yy, G[4]); P.px(X, yy + 1, G[2]); P.px(X, yy + 5, G[2]); P.px(X, yy + 6, G[0]); const d = i % 6; if (d === 0) P.vl(X, yy + 2, 3, G[1]); else P.px(X, yy + 2 + (d >> 1), G[1]); }
    P.line(0, -108, 78, -104, G[1]);   // stagen från toppen
    // motbommen åt vänster med betongvikterna
    for (let i = 0; i < 26; i++) { const X = -11 - i; P.px(X, -97, G[4]); P.px(X, -96, G[2]); P.px(X, -92, G[0]); if (i % 6 === 0) P.vl(X, -95, 3, G[1]); }
    P.line(0, -108, -34, -98, G[1]);
    fyll(P, -38, -91, -27, -80, (X, Y) => { const r = (Y + 91) % 4; return r === 3 ? STEN[0] : tone(STEN, (r === 0 ? 0.9 : 0.55) + (X === -38 ? 0.15 : 0) - (X === -27 ? 0.3 : 0), X, Y); });
    // linan, blocket, kroken och containern
    P.vl(72, -103, 52, JARN[1]); P.vl(73, -103, 52, JARN[3]);
    fyll(P, 69, -52, 76, -48, (X, Y) => tone(G, Y === -52 ? 0.95 : X === 76 ? 0.2 : 0.6, X, Y));
    P.px(72, -47, JARN[2]); P.px(73, -46, JARN[2]); P.px(72, -45, JARN[3]);
    P.line(72, -45, 61, -40, JARN[2]); P.line(73, -45, 79, -40, JARN[2]);
    fyll(P, 59, -39, 80, -26, (X, Y) => { const k = (X - 59) % 3; if (Y === -39) return TEGEL[4]; if (Y === -26 || X === 80) return TEGEL[0]; if (X === 59) return TEGEL[3]; if (X === 63 || X === 76) return TEGEL[1]; return k === 0 ? TEGEL[3] : k === 1 ? TEGEL[2] : TEGEL[1]; });
  }), x, y);
}
export function ritaAnkare(ctx) {
  const { x, y } = ANKARE;
  skugga(ctx, x, y, 30);
  put(ctx, bild('ankare', 40, 50, 20, 46, (P) => {
    P.rect(-14, -8, 28, 8, STEN[2]); P.hl(-14, -8, 28, STEN[4]); P.rect(-14, -1, 28, 1, STEN[0]);   // sockeln
    P.rect(-1, -42, 3, 32, 0x2a2a30); P.rect(-9, -36, 19, 3, 0x2a2a30); for (let a = 0; a < 20; a++) { const an = Math.PI * (0.1 + a / 20 * 0.8); P.px(Math.round(-Math.cos(an) * 11), -10 - Math.round(Math.sin(an) * 9) + 0, 0x2a2a30); P.px(Math.round(-Math.cos(an) * 11), -9 - Math.round(Math.sin(an) * 9), 0x3a3a42); }
    P.px(-12, -14, 0x2a2a30); P.px(12, -14, 0x2a2a30); P.px(-11, -16, 0x2a2a30); P.px(11, -16, 0x2a2a30);
    for (let a = 0; a < 12; a++) { const an = a / 12 * Math.PI * 2; P.px(Math.round(Math.cos(an) * 3), -44 + Math.round(Math.sin(an) * 3), 0x2a2a30); }   // ringen
    P.rect(-6, -6, 12, 4, MASS[3]); P.hl(-5, -5, 10, MASS[1]);   // plaketten
  }), x, y);
}
export function ritaPollare(ctx, x, y) { skugga(ctx, x, y, 8); R(ctx, '#1c2026', x - 3, y - 9, 6, 9); R(ctx, '#434b56', x - 3, y - 9, 2, 9); R(ctx, '#1c2026', x - 4, y - 11, 8, 3); R(ctx, '#646e7a', x - 4, y - 11, 8, 1); R(ctx, '#8a6236', x - 6, y - 7, 2, 1); R(ctx, '#8a6236', x + 4, y - 7, 2, 1); }
export function ritaHamnlykta(ctx, x, y, natt) { skugga(ctx, x, y, 6); R(ctx, '#1c2026', x - 1, y - 34, 3, 34); R(ctx, '#434b56', x, y - 34, 1, 32); R(ctx, '#1c2026', x - 4, y - 42, 9, 9); R(ctx, natt ? '#ffe8a0' : '#d8e8f0', x - 3, y - 41, 7, 7); R(ctx, natt ? '#fff6d0' : '#eef4f8', x - 1, y - 40, 2, 5); R(ctx, '#1c2026', x - 2, y - 44, 5, 2); R(ctx, '#1c2026', x - 5, y - 2, 11, 2); }
export function ritaLada(ctx, x, y, k = 0) { skugga(ctx, x, y, 14); put(ctx, bild('lada|' + (k % 3), 18, 16, 9, 14, (P) => { const c = [0x3a7bd5, 0x8a9098, 0xd8343c][k % 3]; fyll(P, -7, -10, 7, 0, (X, Y) => (Y === -10 ? mix(c, 0xffffff, 0.3) : X === 7 ? mul(c, 0.7) : (Y % 3 === 1 && X > -6 && X < 6) ? mul(c, 0.85) : c)); for (let i = 0; i < 4; i++) spr(P, -6 + i * 3, -13, ['k.kk', 'kkkw'], { k: 0x9ab8d0, w: 0x1a1414 }); P.hl(-7, -11, 15, 0xe8f4f8, 0.8); }), x, y); }
export function ritaTina(ctx, x, y) { skugga(ctx, x, y, 12); put(ctx, bild('tina', 16, 14, 8, 12, (P) => { for (let j = 0; j < 10; j++) { const hw = 6 - (j < 3 ? (3 - j) : 0); for (let i = -hw; i <= hw; i++) P.px(i, -10 + j, ((i + j) % 3 === 0) ? 0x5e3a20 : (j % 2 ? 0xa87848 : 0x86562e)); } P.rect(-2, -9, 4, 2, 0x8aa0a8, 0.6); P.px(0, -11, 0xd8343c); }), x, y); }
export function ritaNatstall(ctx, x, y) { skugga(ctx, x, y, 36); put(ctx, bild('nat', 40, 34, 20, 32, (P) => { P.rect(-18, -30, 2, 30, TRA[1]); P.rect(16, -30, 2, 30, TRA[1]); P.hl(-18, -30, 36, TRA[3]); for (let i = -16; i < 16; i++) for (let j = 0; j < 22; j++) { const sag = Math.round(Math.sin((i + 16) / 32 * Math.PI) * 5); if ((i + j) % 3 === 0 && j < 20 - sag + 5) P.px(i, -28 + j + sag, 0x6a7a8a, 0.75); } for (let k = 0; k < 4; k++) P.rect(-12 + k * 8, -24 + (k % 2) * 6, 2, 2, 0xf0c030); }), x, y); }
export function ritaTunna(ctx, x, y) { skugga(ctx, x, y, 10); put(ctx, bild('tunna', 12, 16, 6, 14, (P) => { fyll(P, -4, -12, 4, 0, (X, Y) => (Y === -12 ? TRA[4] : X === -4 || X === 4 ? TRA[1] : (Y === -8 || Y === -3) ? JARN[3] : tone(TRA, 0.55 - (X + 4) * 0.03, X, Y))); P.px(-2, -11, TRA[4]); }), x, y); }
export function ritaRep(ctx, x, y) { skugga(ctx, x, y, 12, 0.15); for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; R(ctx, a % 3 ? '#c8b890' : '#a89868', x + Math.round(Math.cos(an) * 5), y - 2 + Math.round(Math.sin(an) * 2.5), 1, 1); R(ctx, a % 3 ? '#c8b890' : '#a89868', x + Math.round(Math.cos(an) * 3), y - 3 + Math.round(Math.sin(an) * 1.5), 1, 1); } R(ctx, '#c8b890', x + 4, y - 1, 4, 1); }
export function ritaPirstolpe(ctx, x, y) { R(ctx, '#3a3a42', x - 1, y - 12, 3, 12); R(ctx, '#646e7a', x, y - 12, 1, 10); R(ctx, '#1c2026', x - 2, y - 13, 5, 2); }
export function ritaKatting(ctx, x0, x1, y) { for (let x = x0; x < x1; x += 2) R(ctx, '#3a3a42', x, y - 8 + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 3), 1, 1); }
export function ritaBoj(ctx, x, y, c = '#d8343c', t = 0) { const b = Math.round(Math.sin(t * 1.4 + x) * 1); R(ctx, c, x - 3, y - 7 + b, 6, 6); R(ctx, '#f4f1ea', x - 3, y - 5 + b, 6, 1); R(ctx, '#1c2026', x - 1, y - 9 + b, 2, 2); R(ctx, 'rgba(255,255,255,.35)', x - 5, y + b, 10, 1); }
export function ritaSkylt(ctx) {
  const { x, y } = SKYLT, s = $t('FISKEHAMNEN'), w = textW(SMALL, s) + 20;
  skugga(ctx, x, y, 6); R(ctx, '#5a5e66', x - 1, y - 22, 2, 22); R(ctx, '#1e3a5a', x - (w >> 1) - 1, y - 37, w + 2, 16); R(ctx, '#f4ecd8', x - (w >> 1), y - 36, w, 14);
  ctxText(ctx, SMALL, s, x - (w >> 1) + 11, y - 33, '#1e3a5a'); spr2(ctx, x - (w >> 1) + 3, y - 32, ['.k.', 'kkk', '.k.', 'kkk'], '#2a5aa8');
}
const spr2 = (ctx, x, y, rows, c) => { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'k') R(ctx, c, x + i, y + j, 1, 1); }); };
export function ritaHallplats(ctx, x, y) { R(ctx, '#1c2026', x, y - 26, 2, 26); R(ctx, '#2a5aa8', x - 6, y - 34, 14, 9); R(ctx, '#f4ecd8', x - 5, y - 33, 12, 7); R(ctx, '#2a5aa8', x - 3, y - 31, 8, 1); R(ctx, '#2a5aa8', x - 3, y - 29, 6, 1); R(ctx, '#2a5aa8', x - 3, y - 28, 8, 1); }

// ---------- båtarna (foten = vattenlinjen mitt under skrovet; scenen guppar dem) ----------
export function ritaBat(ctx, b, t, natt) {
  const bob = Math.round(Math.sin(t * 1.1 + b.x * 0.01) * 1.5), y = b.y + bob;
  put(ctx, bild('bat|' + b.id, 90, 70, 45, 60, (P) => {
    const [mork, ljus] = b.farg;
    // skrovet i en ramp: vit reling, ljus överdel, skuggad underdel, mörk kontur mot vattnet, ljuset från vänster
    const SK = [mul(mork, 0.55), mul(mork, 0.8), mork, ljus, mix(ljus, 0xffffff, 0.3)];
    const skrov = (L, bojd, hogt, sprang, rel, botten, fn) => {
      for (let x = -L; x <= L; x++) {
        const d = Math.pow(Math.abs(x) / L, bojd), top = -hogt - sprang(x), bot = 2 - Math.round(d * (hogt * 0.55));
        for (let yy = top; yy <= bot; yy++) {
          let c;
          if (yy === top) c = rel; else if (yy === bot) c = mul(botten, 0.6); else if (yy >= bot - 2) c = yy === bot - 2 ? 0xf4f1ea : botten;
          else { const u = (yy - top) / Math.max(1, bot - 3 - top); c = tone(SK, (u < 0.3 ? 0.78 : u < 0.7 ? 0.55 : 0.32) - (x + L) / (2 * L) * 0.12, x, yy); }
          if (Math.abs(x) === L || (yy > top && (Math.abs(x) >= L - 1) && yy < bot - 2)) c = SK[0];
          P.px(x, yy, fn ? fn(x, yy, c, top, bot) : c);
        }
      }
    };
    const dack = (x, y) => { for (const [i, j, c] of [[0, 0, 0x2a2a30], [1, 0, 0x3a3a42], [2, 0, 0x2a2a30], [0, 1, 0x3a3a42], [2, 1, 0x1c1c22], [0, 2, 0x2a2a30], [1, 2, 0x1c1c22], [2, 2, 0x1c1c22]]) P.px(x + i, y + j, c); P.px(x + 1, y + 1, mul(mork, 0.5)); };
    if (b.typ === 'trawler') {
      // rak reling med språng (fören till höger reser sig), rundad köl, röd bottenfärg
      skrov(34, 2.4, 13, (x) => (x > 20 ? Math.round((x - 20) / 3) : 0) - (x < -30 ? 1 : 0), 0xf4f1ea, 0xa82024);
      P.hl(-30, -9, 56, SK[4]); P.hl(-30, -8, 56, SK[1]);
      fyll(P, -34, -16, -30, -13, (X, Y) => (Y === -16 ? JARN[4] : JARN[2])); P.rect(30, -19, 2, 3, JARN[2]);   // pollarna i för och akter
      for (const dx of [-24, -8, 8]) dack(dx, -12);
      // styrhytten: vit med fönsterband, tak i skrovets färg, antenn och lanternor
      fyll(P, -10, -30, 13, -14, (X, Y) => (X === -10 ? 0xffffff : X === 13 ? 0xb4b0a8 : Y === -14 ? 0xc8c4bc : 0xeeeae2));
      for (const fx of [-8, -1, 6]) fyll(P, fx, -27, fx + 4, -23, (X, Y) => tone(GLD, 0.85 - (Y + 27) * 0.12 + (X - Y === fx + 26 ? 0.2 : 0), X, Y));
      fyll(P, -12, -33, 15, -31, (X, Y) => (Y === -33 ? SK[4] : Y === -31 ? SK[0] : SK[2]));
      P.vl(8, -42, 9, JARN[3]); P.hl(5, -40, 7, JARN[3]); P.px(8, -43, 0xffffff); P.rect(-12, -30, 2, 2, 0x3ac040); P.rect(14, -30, 2, 2, 0xd8343c);
      // masten med bommen, nätet på däck, lådor och bojar
      P.vl(-20, -46, 32, TRA[1]); P.vl(-19, -46, 32, TRA[3]); P.line(-19, -44, 20, -31, 0xd8d0c0); fyll(P, -22, -48, -17, -46, (X, Y) => (Y === -48 ? SK[4] : SK[1]));
      fyll(P, -28, -21, -14, -15, (X, Y) => ((X + Y) & 1 ? 0x5a6a7a : 0x8a9aaa)); P.hl(-28, -21, 15, 0xa8b8c4);
      for (let k = 0; k < 3; k++) fyll(P, -13 + k * 5, -17 + (k % 2), -11 + k * 5, -15 + (k % 2), (X, Y) => (Y === -17 + (k % 2) ? 0xf8d860 : 0xd8a020));
      if (b.namn) text(P, SMALL, b.namn, -4, -7, 0xf4f1ea);
    } else if (b.typ === 'snipa') {
      skrov(26, 2.2, 10, (x) => (Math.abs(x) > 18 ? Math.round((Math.abs(x) - 18) / 3) : 0), 0xf4f1ea, 0xa82024);
      P.hl(-22, -7, 44, SK[4]);
      for (const dx of [-14, 6]) dack(dx, -9);
      fyll(P, -6, -22, 8, -11, (X, Y) => (X === -6 ? 0xffffff : X === 8 ? 0xb4b0a8 : 0xeeeae2));
      for (const fx of [-4, 2]) fyll(P, fx, -20, fx + 3, -17, (X, Y) => tone(GLD, 0.85 - (Y + 20) * 0.15, X, Y));
      fyll(P, -7, -24, 9, -23, (X, Y) => (Y === -24 ? SK[4] : SK[1])); P.vl(12, -32, 20, TRA[1]); P.vl(13, -32, 20, TRA[3]);
      fyll(P, -21, -14, -13, -12, (X, Y) => ((X + Y) & 1 ? 0x5a6a7a : 0x8a9aaa)); P.px(-24, -9, 0xf0c030); if (b.namn) text(P, SMALL, b.namn, -22, -6, 0xf4f1ea);
    } else if (b.typ === 'segel') {
      skrov(24, 2.2, 8, (x) => (x > 14 ? Math.round((x - 14) / 3) : 0), 0xffffff, 0x2a5aa8);
      P.vl(-2, -52, 44, 0xe8e0d0); P.vl(-1, -52, 44, 0xa8a090); P.line(-2, -52, -22, -8, 0xb8b0a0); P.line(-1, -52, 20, -9, 0xb8b0a0);
      fyll(P, -1, -17, 17, -14, (X, Y) => (Y === -17 ? 0xffffff : Y === -14 ? 0xc8c4bc : 0xf0ece4)); fyll(P, -14, -11, -7, -10, (X, Y) => (Y === -11 ? 0xf06a5a : 0xc83a30)); P.px(-2, -53, 0xd8343c); P.px(-3, -54, 0xd8343c);
      if (b.namn) text(P, SMALL, b.namn, -22, -6, 0x2a5aa8);
    } else {
      skrov(14, 2.2, 6, (x) => (Math.abs(x) > 10 ? 1 : 0), TRA[4], TRA[0]);
      for (const tx of [-7, 0, 7]) { P.vl(tx, -6, 5, TRA[4]); P.vl(tx + 1, -6, 5, TRA[1]); } P.line(-12, -3, 12, -5, TRA[4]);
    }
    for (let x = -36; x <= 36; x++) { P.px(x, 3, 0x0a1a2a, 0.35); if (Math.abs(x) < 30) P.px(x, 4, 0x0a1a2a, 0.18); }
  }), b.x, y);
  // förtöjningen upp till pollaren och reflexen i vattnet
  { const x0 = b.x + 20, y0 = y - 8, qx = b.x + 30, qy = y - 26, x1 = b.x + 36, y1 = y - 34 + (y - b.y); let lx = null, ly = null;   // förtöjningen på hela pixlar
    for (let i = 0; i <= 28; i++) { const t2 = i / 28, px = Math.round((1 - t2) ** 2 * x0 + 2 * (1 - t2) * t2 * qx + t2 * t2 * x1), py = Math.round((1 - t2) ** 2 * y0 + 2 * (1 - t2) * t2 * qy + t2 * t2 * y1); if (px === lx && py === ly) continue; R(ctx, i % 4 === 0 ? '#a89868' : '#d8ccaa', px, py); lx = px; ly = py; } }
  if (natt) { ctx.fillStyle = 'rgba(255,220,150,.14)'; ctx.fillRect(b.x - 10, y + 4, 20, 6); }
}
export function ritaMas(ctx, x, y, t, flyg = false) {
  const X = Math.round(x), Y = Math.round(y);
  if (flyg) { const up = Math.sin(t * 12 + x) > 0; R(ctx, '#f4f1ea', X - 1, Y, 3, 2); R(ctx, '#f4f1ea', X - 6, Y - (up ? 3 : 0), 5, 1); R(ctx, '#f4f1ea', X + 2, Y - (up ? 3 : 0), 5, 1); R(ctx, '#8a8a94', X - 6, Y - (up ? 2 : 1), 2, 1); R(ctx, '#8a8a94', X + 5, Y - (up ? 2 : 1), 2, 1); R(ctx, '#f0a030', X + 2, Y + 1, 1, 1); return; }
  R(ctx, '#f4f1ea', X - 3, Y - 5, 6, 4); R(ctx, '#8a8a94', X - 3, Y - 4, 4, 2); R(ctx, '#f4f1ea', X + 2, Y - 7, 3, 3); R(ctx, '#f0a030', X + 5, Y - 6, 2, 1); R(ctx, '#1c1a20', X + 3, Y - 7, 1, 1); R(ctx, '#f0a030', X - 2, Y - 1, 1, 1); R(ctx, '#f0a030', X, Y - 1, 1, 1);
}
export function ritaSal(ctx, x, y, k) {
  // sälen tittar upp: huvudet stiger (k 0–1) ur vattnet
  const Y = Math.round(y - k * 10);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 12, y - 14, 24, 14); ctx.clip();
  R(ctx, '#5a5a62', x - 5, Y, 10, 8); R(ctx, '#7a7a84', x - 4, Y, 8, 2); R(ctx, '#1c1a20', x - 3, Y + 2, 1, 1); R(ctx, '#1c1a20', x + 2, Y + 2, 1, 1); R(ctx, '#1c1a20', x - 1, Y + 4, 2, 1); R(ctx, '#f4f1ea', x - 4, Y + 5, 2, 1); R(ctx, '#f4f1ea', x + 2, Y + 5, 2, 1);
  ctx.restore();
  R(ctx, 'rgba(255,255,255,.3)', x - 8, y, 16, 1);
}
export function ritaRok(ctx, x, y, t) { for (let k = 0; k < 6; k++) { const u = ((t * 0.35 + k / 6) % 1); R(ctx, `rgba(200,200,210,${(0.5 * (1 - u)).toFixed(2)})`, x + Math.round(Math.sin(u * 6 + k) * 4), y - u * 40, 3 + Math.round(u * 4), 2); } }
