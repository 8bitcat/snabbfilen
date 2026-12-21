// 🦁 FODERKÖKET – djurskötarjobbet i Djurparken (Carl 2026-11-18: "djurskötarjobb med matning"). Man står vid
// foderdisken i personalhusets kök. I väggen finns fem LUCKOR ut mot hagarna – djuren kommer till luckorna och visar
// vad de vill ha (en bubbla med maten). Välj rätt mat i lådorna på disken (klick eller 1–6) och klicka på luckan:
// rätt mat = djuret mumsar och lönen tickar, fel mat = djuret skakar på huvudet (avdrag), för sent = djuret går
// hungrigt (missad). Åtta rätt i rad = MATRUNDA UTAN MISS (bonus). Takten följer vanan (planOf → P.pace).
// Lejonet vill ha KÖTT, elefanten HÖ, giraffen LÖV, apan BANANER, pingvinen FISK och björnen BLÅBÄR.
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, hash, mix, mul, bayer } from '../core/floor-pix.js';
import { use, put, get, shade, tone, vnoise, ellipse, grassPx, tuft, markSkugga, kontur, brada, stolpe, plank, P_TRA, P_STAL, P_FALU, P_JARN, GRADDE } from '../djurparken/pixkit.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { ritaDjur } from '../djurparken/djur.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
// maten: id, namn, djuret som vill ha den, ikonen 7×7 (bokstav → färg), lådans färg
const MAT = [
  { id: 'kott', namn: $t('KÖTT'), djur: 'lejon', pal: { k: 0xd8343c, l: 0xf07a7a, b: 0xf4f1ea }, ikon: ['..kkk..', '.kkkkk.', 'kklkkkk', 'kkkkkkb', '.kkkkbb', '..kkbb.', '....b..'], farg: 0xa84a3a },
  { id: 'ho', namn: $t('HÖ'), djur: 'elefant', pal: { k: 0xe0b838, l: 0xf8e080, m: 0xa88020 }, ikon: ['.......', 'kkkkkkk', 'klkmkkk', 'kkkkklk', 'kmkkkkk', 'kkklkmk', 'kkkkkkk'], farg: 0xc8a040 },
  { id: 'lov', namn: $t('LÖV'), djur: 'giraff', pal: { k: 0x3e8a34, l: 0x6ab84a, s: 0x6a4a2a }, ikon: ['......k', '...kkkl', '..kklk.', '.klkk..', 'kkks...', '.ks....', 'ss.....'], farg: 0x3e7e2a },
  { id: 'banan', namn: $t('BANANER'), djur: 'apa', pal: { k: 0xf0c030, l: 0xf8e080, s: 0x6a4a2a }, ikon: ['s......', 'kk.....', '.kkk...', '..kkkk.', '...lkkk', '.....kk', '......k'], farg: 0xd8a830 },
  { id: 'fisk', namn: $t('FISK'), djur: 'pingvin', pal: { k: 0x3a7bd5, l: 0x8ab4e8, v: 0xf4f1ea }, ikon: ['.......', 'k..kkk.', 'kk.kkkk', 'kkkkvkk', 'kk.kkkk', 'k..kkk.', '.......'], farg: 0x2a5aa8 },
  { id: 'bar', namn: $t('BLÅBÄR'), djur: 'bjorn', pal: { k: 0x3a3a8a, l: 0x7a7ad8, g: 0x3e8a34 }, ikon: ['...g...', '..g.g..', '.kk.kk.', 'klk.klk', '.kkkkk.', '.klkkk.', '..kkk..'], farg: 0x5a4a9a },
];
const LUCKA = (i) => ({ x: 14 + i * 74, y: 34, w: 60, h: 50 });
const LADA = (i) => ({ x: 6 + i * 63, y: 174, w: 58, h: 24 });
// var djuret står i luckan (fötternas y relativt luckans nederkant) så att huvudet syns i fönstret
const FOT = { lejon: -3, elefant: 10, giraff: 22, apa: -3, pingvin: -3, bjorn: 2 };
const MAT_AV = Object.fromEntries(MAT.map((m) => [m.djur, m.id]));

export function makeJobbDjur(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 6367 + 31337) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 11;
  const luckor = [null, null, null, null, null];   // { art, t, dur, st: 'in' | 'vantar' | 'ater' | 'nej' | 'ut', k (animation) }
  let hall = null, streak = 0, nextT = 1.2, lastArt = null, auto = true;   // auto = djuren kommer av sig själva (provet stänger av)
  const keeper = { x: 192, tx: 192 };
  const patience = () => Math.max(3.5, 6.5 / (P.pace || 1));
  const gap = () => (1.3 + rnd() * 1.0) / (P.pace || 1);
  function nyttDjur(art = null) {
    const lediga = luckor.map((l, i) => (l ? -1 : i)).filter((i) => i >= 0);
    if (!lediga.length) return -1;
    const har = new Set(luckor.filter(Boolean).map((l) => l.art));
    let val = MAT.map((m) => m.djur).filter((a) => !har.has(a));
    if (!val.length) return -1;
    if (!art) { if (val.length > 1 && lastArt) val = val.filter((a) => a !== lastArt); art = val[(rnd() * val.length) | 0]; }
    lastArt = art;
    const i = lediga[(rnd() * lediga.length) | 0];
    luckor[i] = { art, t: patience(), dur: patience(), st: 'in', k: 0 };
    play('click');
    return i;
  }
  function servera(i) {
    if (done) return;
    const L = luckor[i];
    keeper.tx = LUCKA(i).x + 30;
    if (!L || L.st === 'ater' || L.st === 'nej' || L.st === 'ut') return;
    if (!hall) { pops.add(LUCKA(i).x + 30, 100, $t('VÄLJ MAT FÖRST'), '#f4f1ea'); return; }
    if (MAT_AV[L.art] === hall) {
      stats.ok++; streak++; L.st = 'ater'; L.k = 1.3; hall = null;
      pops.add(LUCKA(i).x + 30, 96, `+${wage} kr`, '#ffd23f'); play('ok');
      if (streak % 8 === 0) { stats.boxes++; pops.add(FW / 2, 120, $t('MATRUNDA UTAN MISS!'), '#8ae08a'); play('fanfare'); }
    } else {
      stats.fel++; streak = 0; L.st = 'nej'; L.k = 1.1; play('miss');
      pops.add(LUCKA(i).x + 30, 96, $t('FEL MAT!'), '#ff6a6a');
    }
  }
  function valj(id) { if (done) return; hall = hall === id ? null : id; play('click'); }
  function update(dt) {
    pops.update(dt);
    keeper.x += (keeper.tx - keeper.x) * Math.min(1, dt * 8);
    for (let i = 0; i < luckor.length; i++) {
      const L = luckor[i]; if (!L) continue;
      if (L.st === 'in') { L.k += dt * 2.2; if (L.k >= 1) { L.k = 1; L.st = 'vantar'; } continue; }
      if (L.st === 'ater' || L.st === 'nej') { L.k -= dt; if (L.k <= 0) { L.st = 'ut'; L.k = 1; } continue; }
      if (L.st === 'ut') { L.k -= dt * 2.4; if (L.k <= 0) luckor[i] = null; continue; }
      if (done) continue;
      L.t -= dt;
      if (L.t <= 0) { stats.miss++; streak = 0; L.st = 'ut'; L.k = 1; play('miss'); pops.add(LUCKA(i).x + 30, 96, $t('HUNGRIG …'), '#ff6a6a'); }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; play('fanfare'); return; }
    if (auto && (nextT -= dt) <= 0) { nyttDjur(); nextT = gap(); }
  }

  // ---------- bilden ----------
  const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  const ikon = (ctx, m, x, y, s = 1) => { m.ikon.forEach((r, j) => { for (let i = 0; i < 7; i++) { const c = m.pal[r[i]]; if (c != null) { ctx.fillStyle = css(c); ctx.fillRect(x + i * s, y + j * s, s, s); } } }); };
  let BG = null;
  // färgerna i köket: stadens platta ramper, ljuset uppifrån vänster
  const SKY = [0x7cbce6, 0x94caee, 0xaed8f2, 0xc8e6f6];
  const HILL = [0x4a7466, 0x5a8674, 0x6e9a84, 0x86ae96];
  const BETONG = [0x5a5852, 0x6c6a64, 0x7e7c74, 0x908e86, 0xa4a29a];
  const SACK = [0x5a4428, 0x7a5e38, 0x9a7c4e, 0xb89a68, 0xd2b682];
  const BLA = [0x1a3466, 0x24508e, 0x3a7bd5, 0x6c9ee4];
  const GUL = [0x7a5a14, 0xa8801c, 0xd8aa2c, 0xf0cc58];
  const ROD = [0x6e1d16, 0x92281e, 0xc23a2e, 0xe06a58];
  function paintBg() {
    if (BG) return BG;
    const Pz = new Pix(FW, FH), F = new Pix(FW, FH);   // F = sakerna framför väggen (hinkar, säckar, konsoler) – får kontur
    use(Pz);
    // väggen: liggande plank (8 rader + fog), skarvar och spikar, mörkare upp mot taket
    for (let r = 0; r * 9 < 148; r++) {
      const y0 = r * 9, h = Math.min(8, 148 - y0);
      for (let j = 0; j < h; j++) for (let x = 0; x < FW; x++) {
        const v = (j === 0 ? 0.66 : j === h - 1 ? 0.36 : 0.5) + (hash(x >> 4, r, 7) - 0.5) * 0.1 + (hash(x, y0 + j, 8) > 0.96 ? -0.12 : 0);
        put(x, y0 + j, tone(P_TRA, v, x, y0 + j));
      }
      if (y0 + 8 < 148) Pz.hl(0, y0 + 8, FW, P_TRA[0]);
      for (let k = 0; k < 3; k++) {
        const x = (hash(r, k, 41) * (FW - 4)) | 0;
        for (let j = 0; j < h; j++) { put(x, y0 + j, P_TRA[0]); put(x + 1, y0 + j, P_TRA[3]); }
        put(x - 3, y0 + 2, P_TRA[0]); put(x + 4, y0 + 2, P_TRA[0]); put(x - 3, y0 + 5, P_TRA[0]); put(x + 4, y0 + 5, P_TRA[0]);
      }
    }
    for (let y = 0; y < 14; y++) for (let x = 0; x < FW; x++) if (bayer(x, y) < ((14 - y) / 14) * 0.8) shade(x, y, 0.8);
    // luckorna: utsikten (himmel i band, moln, åsar, granar, staket, betesgräs), karm, fönsterbräda och uppslagna luckor
    for (let i = 0; i < 5; i++) {
      const L = LUCKA(i), x1 = L.x + L.w - 1, y1 = L.y + L.h - 1;
      for (let y = L.y; y <= y1; y++) for (let x = L.x; x <= x1; x++) {
        const v = y - L.y, ridge = L.y + 17 - Math.round(vnoise(x, i * 40, 11, 50) * 5);
        put(x, y, v >= 25 ? grassPx(x, y, 0.03, 2) : y >= ridge ? tone(HILL, 0.85 - (y - ridge) * 0.12, x, y) : tone(SKY, v / 20, x, y));
      }
      for (let k = 0; k < 2; k++) {   // moln: gräddvit ovansida, blågrå undersida
        const cx = L.x + 10 + hash(i, k, 43) * 36 + k * 6, cy = L.y + 5 + k * 5;
        const moln = (x, y) => { if (x < L.x || x > x1 || y >= L.y + 14) return; put(x, y, y > cy + 0.5 ? 0xd6e4ee : GRADDE); };
        ellipse(cx, cy, 6.5, 2.4, moln); ellipse(cx + 2.5, cy - 1.6, 3.6, 2.2, moln); ellipse(cx - 3, cy - 0.6, 2.6, 1.8, moln);
      }
      for (let k = 0; k < 6; k++) {   // granar i skogsbrynet
        const tx = L.x + 3 + ((hash(i, k, 44) * (L.w - 6)) | 0), th = 4 + ((hash(i, k, 45) * 4) | 0), ty = L.y + 25;
        for (let j = 0; j < th; j++) { const hw = Math.floor((j * 2) / th * 1.6); for (let d = -hw; d <= hw; d++) put(tx + d, ty - th + j, d < 0 ? 0x4a7656 : d > 0 ? 0x2e543e : 0x3c6448); }
      }
      for (let x = L.x; x <= x1; x++) put(x, L.y + 25, mix(get(x, L.y + 25), 0x2e543e, 0.4));
      // staketet ute vid hagen
      brada(Pz, L.x, L.y + 22, L.w, 2, P_TRA, i, 0.2); brada(Pz, L.x, L.y + 27, L.w, 2, P_TRA, i + 3, 0.2);
      for (let x = L.x; x <= x1; x++) if (bayer(x, 0) < 0.6) shade(x, L.y + 29, 0.78);
      for (let px = L.x + 3 + (i * 5) % 11; px < x1; px += 11) { stolpe(Pz, px, L.y + 20, L.y + 31, 2, P_TRA, px); shade(px + 2, L.y + 31, 0.7); shade(px + 2, L.y + 30, 0.8); }
      for (let k = 0; k < 9; k++) tuft(L.x + 2 + ((hash(i, k, 46) * (L.w - 4)) | 0), L.y + 34 + ((hash(i, k, 47) * 14) | 0), k);
      for (let x = L.x; x <= x1; x++) { shade(x, L.y, 0.72); if (bayer(x, 1) < 0.5) shade(x, L.y + 1, 0.82); }   // smygen skuggar överkant och vänsterkant
      for (let y = L.y; y <= y1; y++) shade(L.x, y, 0.78);
      // karmen: mörk innerkant, ljus överkant/vänsterkant, skuggad underkant/högerkant, kontur ytterst
      for (let d = 1; d <= 3; d++) {
        const a = L.x - d, b = x1 + d, c0 = L.y - d, c1 = y1 + d;
        const lj = d === 3 ? P_TRA[0] : d === 1 ? P_TRA[1] : P_TRA[4], sk = d === 3 ? P_TRA[0] : d === 1 ? P_TRA[1] : P_TRA[2];
        for (let x = a; x <= b; x++) { put(x, c0, lj); put(x, c1, sk); }
        for (let y = c0 + 1; y < c1; y++) { put(a, y, lj); put(b, y, sk); }
      }
      brada(Pz, L.x - 5, L.y + L.h + 2, L.w + 10, 3, P_TRA, i + 11, 0.3);   // fönsterbrädan
      Pz.hl(L.x - 5, L.y + L.h + 5, L.w + 10, P_TRA[0]);
      for (let x = L.x - 4; x <= x1 + 6; x++) { shade(x, L.y + L.h + 6, 0.72); if (bayer(x, 0) < 0.5) shade(x, L.y + L.h + 7, 0.84); }
      for (const sx of [L.x - 9, x1 + 5]) {   // luckorna uppslagna mot väggen: falurött med ljusa kanter och gångjärn
        plank(Pz, sx, L.y - 2, sx + 3, y1 + 1, P_FALU, 2, sx, 0.1);
        for (const yy of [L.y + 4, y1 - 5]) { Pz.hl(sx, yy, 4, P_FALU[1]); Pz.hl(sx, yy + 1, 4, P_FALU[0]); }
        Pz.hl(sx, L.y - 2, 4, P_FALU[4]);
        for (let y = L.y - 2; y <= y1 + 1; y++) shade(sx + 4, y, 0.7);
      }
    }
    // hyllan med konsoler, hinkar i stål och färg
    brada(Pz, 0, 104, FW, 3, P_TRA, 21, 0.28);
    for (let x = 0; x < FW; x++) { shade(x, 107, 0.66); if (bayer(x, 0) < 0.5) shade(x, 108, 0.82); }
    for (const bx of [8, 84, 158, 232, 306, 374]) for (let j = 0; j < 7; j++) for (let k = 0; k < 6 - Math.ceil(j * 0.8); k++) { F.px(bx + k, 107 + j, tone(P_TRA, 0.7 - k * 0.08 - j * 0.03, bx + k, 107 + j)); }
    const HINK = [P_STAL, ROD, BLA, P_STAL, GUL];
    for (let k = 0; k < 9; k++) {
      const bx = 20 + k * 42, pal = HINK[k % 5];
      for (let y = 94; y <= 103; y++) {
        const t = (y - 94) / 9, x0 = bx + Math.round(t), xe = bx + 9 - Math.round(t);
        for (let x = x0; x <= xe; x++) { let v = 0.9 - ((x - x0) / (xe - x0)) * 0.62; if (y === 94) v += 0.15; if (y === 98) v -= 0.15; F.px(x, y, tone(pal, v, x, y)); }
        shade(xe + 1, y, 0.76); shade(xe + 2, y, 0.86);
      }
      for (let x = bx + 1; x <= bx + 12; x++) shade(x, 104, 0.8);
    }
    // fodersäckarna i hörnen: säckväv, snöre och etikett, markskugga på golvet
    for (const [sx, lbl] of [[2, 0x8a6236], [358, 0x3a7bd5]]) {
      const cx = sx + 12;
      for (let y = 116; y <= 151; y++) {
        const u = (y - 124) / 27;
        const half = y < 118 ? 4 + (y - 116) : y < 121 ? 6 : y < 124 ? 4.5 : u < 0.1 ? 7 + (u / 0.1) * 3.5 : 10.5 + Math.sin(((u - 0.1) / 0.9) * Math.PI) * 1.4 - (y > 149 ? (y - 149) * 1.5 : 0);
        for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
          let v = 0.82 - ((x - cx) / half) * 0.34 - Math.max(0, u) * 0.16 + (vnoise(x, y, 4, 77 + sx) - 0.5) * 0.22;
          if (y >= 121 && y <= 123) { F.px(x, y, tone([0x6a4a24, 0x8a6a3a, 0xc8a870, 0xe0c890], v, x, y)); continue; }   // snöret
          F.px(x, y, tone(SACK, v, x, y));
        }
      }
      F.rect(sx + 6, 132, 12, 8, lbl); F.hl(sx + 6, 132, 12, mix(lbl, 0xffffff, 0.3)); F.hl(sx + 8, 135, 8, GRADDE, 0.75); F.hl(sx + 8, 137, 5, GRADDE, 0.75);
      for (let y = 124; y <= 150; y++) { shade(cx + 12, y, 0.78); shade(cx + 13, y, 0.88); }
    }
    // golvet: betong i plattor med fogar, skuggan under sockeln, en brunn
    for (let y = 152; y < FH; y++) for (let x = 0; x < FW; x++) {
      let v = 0.58 + (vnoise(x, y, 16, 61) - 0.5) * 0.24 + (hash(x, y, 62) - 0.5) * 0.06;
      if (x % 48 === 0) v -= 0.3; else if (x % 48 === 1) v += 0.12;
      put(x, y, tone(BETONG, v, x, y));
    }
    brada(Pz, 0, 148, FW, 4, P_TRA, 31, -0.2); Pz.hl(0, 148, FW, P_TRA[4]);   // sockeln
    for (let x = 0; x < FW; x++) { shade(x, 152, 0.7); if (bayer(x, 0) < 0.5) shade(x, 153, 0.84); }
    for (const [sx] of [[2], [358]]) markSkugga(sx + 15, 152, 14, 2.6, 0.7);
    ellipse(320, 163, 15, 5, (x, y, tt) => { if (tt < 0.7 || bayer(x, y) < (1 - tt) / 0.3) shade(x, y, 0.88); });   // fuktfläcken kring brunnen
    ellipse(320, 162.5, 8.5, 3.2, (x, y, tt) => put(x, y, tt > 0.78 ? (y < 162 ? BETONG[0] : BETONG[4]) : x % 3 === 0 ? P_JARN[0] : y < 162 ? P_JARN[2] : P_JARN[3]));
    // disken: ljus skiva, plank i fronten, mörk sockel
    brada(Pz, 0, 170, FW, 3, P_TRA, 3, 0.3);
    plank(Pz, 0, 173, FW - 1, 202, P_TRA, 14, 9, -0.14);
    for (let x = 0; x < FW; x++) shade(x, 173, 0.66);
    Pz.hl(0, 203, FW, P_TRA[1]); Pz.hl(0, 204, FW, P_TRA[0]);
    { const s = $t('FODERKÖKET'), tw = textW(SMALL, s), x0 = Math.round(FW / 2 - tw / 2 - 5); Pz.rect(x0, 205, tw + 10, 9, 0x2e5a2a); Pz.hl(x0 + 1, 206, tw + 8, 0x3e7036); Pz.box(x0, 205, tw + 10, 9, 0xe6be4c); Pz.hl(x0 + 1, 205, tw + 8, 0xf6dc84); Pz.hl(x0 + 1, 213, tw + 8, 0xb08a2a); }
    // lådorna: trälåda med ljus vänster-/överkant och maten i tre toner (skuggad under kanten)
    MAT.forEach((m, i) => {
      const B = LADA(i), bx1 = B.x + B.w - 1, by1 = B.y + B.h - 1;
      const pal = [mul(m.farg, 0.62), mul(m.farg, 0.82), m.farg, mix(m.farg, 0xffffff, 0.22)];
      for (let x = B.x - 1; x <= bx1 + 1; x++) shade(x + 2, by1 + 2, 0.7);
      for (let y = B.y; y <= by1; y++) for (let x = B.x; x <= bx1; x++) {
        const e = Math.min(x - B.x, bx1 - x, y - B.y, by1 - y);
        if (e === 0) { put(x, y, P_TRA[0]); continue; }
        if (e < 3) { put(x, y, x - B.x < 3 || y - B.y < 3 ? tone(P_TRA, 0.78 + (hash(x >> 2, y, 8) - 0.5) * 0.1, x, y) : P_TRA[2]); continue; }
        let v = 0.5 + (vnoise(x, y, 3, 70 + i) - 0.5) * 0.7 - (y - B.y < 5 ? 0.35 : 0) - (x - B.x < 4 ? 0.2 : 0);
        put(x, y, tone(pal, v * 0.92, x, y));
      }
    });
    kontur(F, 0.42, 0.5);
    for (let k = 0; k < 9; k++) { const bx = 20 + k * 42; F.px(bx + 1, 93, P_JARN[3]); F.px(bx + 2, 92, P_JARN[3]); F.hl(bx + 3, 91, 4, P_JARN[4]); F.px(bx + 7, 92, P_JARN[3]); F.px(bx + 8, 93, P_JARN[3]); }   // hinkarnas handtag
    BG = Pz.flush();
    BG.getContext('2d').drawImage(F.flush(), 0, 0);
    return BG;
  }
  function drawLuckor(ctx) {
    for (let i = 0; i < 5; i++) {
      const L = LUCKA(i), D = luckor[i];
      if (!D) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
      const slide = D.st === 'in' ? (1 - D.k) * 40 : D.st === 'ut' ? (1 - D.k) * 40 : 0;
      const st = D.st === 'ater' ? 'ata' : D.st === 'nej' ? 'idle' : D.art === 'bjorn' ? 'sitt' : 'idle';
      const wob = D.st === 'nej' ? Math.round(Math.sin(D.k * 30) * 2) : 0;
      ritaDjur(ctx, D.art, L.x + L.w / 2 + slide + wob, L.y + L.h + FOT[D.art], { st: D.art === 'lejon' && D.st === 'nej' ? 'ryt' : st, f: Math.floor(t * 4) % 2, dir: 'left', skugga: false });
      ctx.restore();
      if (D.st === 'vantar' || D.st === 'in') {   // bubblan med maten och tålamodet
        const m = MAT.find((q) => q.djur === D.art), bx = L.x + L.w / 2 - 10, by = L.y - 16;
        ctx.fillStyle = '#f4f1ea'; ctx.fillRect(bx, by, 20, 14); ctx.fillStyle = '#1c1a20'; ctx.fillRect(bx, by - 1, 20, 1); ctx.fillRect(bx, by + 14, 20, 1); ctx.fillRect(bx - 1, by, 1, 14); ctx.fillRect(bx + 20, by, 1, 14); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(bx + 8, by + 14, 4, 2); ctx.fillRect(bx + 9, by + 16, 2, 1);
        ikon(ctx, m, bx + 3, by + 3, 2);
        const k = Math.max(0, D.t / D.dur);
        ctx.fillStyle = '#2a2430'; ctx.fillRect(L.x, L.y + L.h + 7, L.w, 3); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(L.x, L.y + L.h + 7, Math.round(L.w * k), 3);
      }
      if (D.st === 'ater') { ctxText(ctx, SMALL, $t('MUMS'), L.x + L.w / 2 - 10, L.y - 10, '#8ae08a'); }
      if (D.st === 'nej') { ctxText(ctx, SMALL, $t('NEJ!'), L.x + L.w / 2 - 8, L.y - 10, '#ff6a6a'); }
    }
  }
  function drawKeeper(ctx) {
    drawPerson(ctx, keeper.x, 170, A.avatar.look, 'up', Math.abs(keeper.tx - keeper.x) > 1 ? [1, 3, 2, 3][Math.floor(t * 8) % 4] : 0);
    if (hall) { const m = MAT.find((q) => q.id === hall); ctx.fillStyle = '#6a727c'; ctx.fillRect(keeper.x + 7, 156, 9, 8); ctx.fillStyle = '#8e98a2'; ctx.fillRect(keeper.x + 7, 156, 9, 1); ctx.fillStyle = '#3a3a42'; ctx.fillRect(keeper.x + 8, 153, 7, 1); ctx.fillRect(keeper.x + 7, 154, 1, 2); ctx.fillRect(keeper.x + 15, 154, 1, 2); ikon(ctx, m, keeper.x + 8, 154, 1); }
  }
  function drawLador(ctx) {
    MAT.forEach((m, i) => {
      const B = LADA(i), het = hall === m.id;
      if (het) { ctx.fillStyle = 'rgba(255,220,100,.35)'; ctx.fillRect(B.x - 2, B.y - 2, B.w + 4, B.h + 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(B.x - 2, B.y - 2, B.w + 4, 1); ctx.fillRect(B.x - 2, B.y + B.h + 1, B.w + 4, 1); ctx.fillRect(B.x - 2, B.y - 2, 1, B.h + 4); ctx.fillRect(B.x + B.w + 1, B.y - 2, 1, B.h + 4); }
      ikon(ctx, m, B.x + 5, B.y + 5, 2);
      ctxText(ctx, SMALL, m.namn, B.x + 22, B.y + 4, het ? '#fff0a0' : '#f4f1ea');
      ctxText(ctx, SMALL, String(i + 1), B.x + B.w - 7, B.y + 14, het ? '#fff0a0' : '#e8d8a0');
    });
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 124, '#ffd23f'); }
    if (!hall && t < 6) { const s = $t('VÄLJ MAT I LÅDAN – KLICKA SEDAN PÅ LUCKAN'); ctxText(ctx, SMALL, s, (FW - textW(SMALL, s)) >> 1, 112, '#f4f1ea'); }
  }

  return {
    get worldX() { return keeper.x; }, get worldY() { return 170; },
    update,
    down(x, y) {
      if (done) return;
      for (let i = 0; i < MAT.length; i++) { const B = LADA(i); if (x >= B.x - 2 && x <= B.x + B.w + 2 && y >= B.y - 4 && y <= B.y + B.h + 4) { valj(MAT[i].id); return; } }
      for (let i = 0; i < 5; i++) { const L = LUCKA(i); if (x >= L.x - 6 && x <= L.x + L.w + 6 && y >= L.y - 20 && y <= L.y + L.h + 14) { servera(i); return; } }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      const i = ['1', '2', '3', '4', '5', '6'].indexOf(k); if (i >= 0) valj(MAT[i].id);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      const s = $t('FODERKÖKET'); ctxText(ctx, SMALL, s, (FW - textW(SMALL, s)) >> 1, 207, '#f8e080');
      drawLuckor(ctx);
      drawKeeper(ctx);
      drawLador(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('DJURPARKEN') });
      if (done) { ctx.fillStyle = 'rgba(20,60,30,.55)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, hall, luckor: luckor.map((L) => (L ? { art: L.art, st: L.st, t: +L.t.toFixed(2) } : null)) }),
      force: (art) => { const i = nyttDjur(art); if (i >= 0) { luckor[i].st = 'vantar'; luckor[i].k = 1; } return i; },
      auto: (on) => { auto = !!on; return auto; },
      valj: (id) => { valj(id); return hall; },
      servera: (i) => { servera(i); return { ...stats }; },
      ladaSpot: (i) => { const B = LADA(i); return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      luckSpot: (i) => { const L = LUCKA(i); return { x: L.x + (L.w >> 1), y: L.y + (L.h >> 1) }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
