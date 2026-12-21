// 🚡 LIFTVÄRDEN – jobbet i Skidbackens dalstation (Skidbacken steg 2; Carl 2026-11-18: "Skidbacken: lift, slalom, pulka,
// värmestuga"). Man står i luckan vid vändkorset och gästerna kommer i kö med skidorna på. Var och en håller upp sitt
// LIFTKORT: namn, foto, sort (DAGKORT, VECKOKORT eller SÄSONGSKORT) och vilken dag det gäller. Stämmer dagen och fotot
// (samma frisyr och hy som gästen) → SLÄPP IN, annars STOPP (gammalt kort, fel dag eller lånat kort). Rätt beslut =
// lönen tickar, fel = avdrag, för långsamt = gästen smiter förbi (missad). Vart tredje barn behöver hjälp upp i stolen:
// klicka HJÄLP UPP när stolen är i det gröna fältet. Åtta rätt i rad = GULDVANTEN (bonus). Takten följer vanan.
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, hash, mix, mul } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { ritaStol, ritaSkidor, ritaGran, ritaLiftstolpe, PENSLAR } from '../skidbacken/deko.js';
import { SNO, malaFjall, blit, vn } from '../skidbacken/snokit.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const PLATS = { x: 96, y: 150 };                                   // gästen vid vändkorset (fötter)
const KO = [[40, 172], [14, 190], [-10, 206]];                     // kön bakom
const KORT = { x: 150, y: 44, w: 130, h: 70 };                     // liftkortet som hålls upp
const KNAPP = { in: { x: 20, y: 184, w: 108, h: 22 }, stopp: { x: 138, y: 184, w: 108, h: 22 }, hjalp: { x: 256, y: 184, w: 108, h: 22 } };
const LINA = { x0: 290, y0: 120, x1: 384, y1: 40 };                // linan upp mot toppen (höger del av bilden)
const SORTER = [{ id: 'dag', namn: $t('DAGKORT'), dagar: 1 }, { id: 'vecka', namn: $t('VECKOKORT'), dagar: 7 }, { id: 'sasong', namn: $t('SÄSONGSKORT'), dagar: 120 }];
const NAMN = ['Ebba', 'Vilgot', 'Signe', 'Hugo', 'Tove', 'Melvin', 'Juni', 'Alvar', 'Stina', 'Love', 'Märta', 'Otto'];

export function makeJobbLift(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 7873 + 1212) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 12, DAG = g?.day || 1;
  let gast = null, streak = 0, nextT = 1.6, auto = true, stolU = 0, hjalpFonster = null;
  const koLooks = [0, 1, 2].map(() => makeLook());
  const patience = () => Math.max(5, 9 / (P.pace || 1));
  const gap = () => (1.2 + rnd() * 1.2) / (P.pace || 1);
  // vilket problem har kortet? ok | gammal (dagen passerad) | framtid (gäller inte än) | lanat (annan persons foto)
  function nyGast(fel = null, barn = null) {
    if (gast) return null;
    const look = koLooks.shift() || makeLook(); koLooks.push(makeLook());
    const kid = barn ?? rnd() < 0.3; look.kid = kid;
    const sort = SORTER[(rnd() * SORTER.length) | 0];
    const problem = fel || (rnd() < 0.42 ? ['gammal', 'framtid', 'lanat'][(rnd() * 3) | 0] : 'ok');
    let start = DAG - ((rnd() * (sort.dagar - 1)) | 0);                  // giltigt i dag
    if (problem === 'gammal') start = DAG - sort.dagar - ((rnd() * 3) | 0);
    if (problem === 'framtid') start = DAG + 1 + ((rnd() * 3) | 0);
    const foto = problem === 'lanat' ? { ...makeLook(), kid } : { ...look };
    if (problem === 'lanat') { if (foto.hair === look.hair) foto.hair = look.hair === '#1a1a1a' ? '#d8a040' : '#1a1a1a'; foto.skin = look.skin === '#f1c7a3' ? '#8a5a3c' : '#f1c7a3'; }
    gast = { look, kid, namn: NAMN[(rnd() * NAMN.length) | 0], sort, start, slut: start + sort.dagar - 1, problem, foto, t: patience(), dur: patience(), st: 'in', k: 0, hjalp: false };
    play('click');
    return gast;
  }
  const giltigt = (G) => G.problem === 'ok';
  function beslut(slappIn) {
    if (done || !gast || gast.st !== 'vantar' || hjalpFonster) return null;
    const G = gast, ratt = slappIn === giltigt(G);
    if (ratt) {
      stats.ok++; streak++; pops.add(PLATS.x, 90, slappIn ? $t('VÄLKOMMEN UPP!') : $t('RÄTT – KORTET GÄLLER INTE'), '#8ae08a'); pops.add(PLATS.x, 102, `+${wage} kr`, '#ffd23f'); play('ok');
      if (streak % 8 === 0) { stats.boxes++; pops.add(FW / 2, 30, $t('GULDVANTEN!'), '#ffd23f'); play('fanfare'); }
      if (slappIn && G.kid && rnd() < 0.5) { G.st = 'stol'; G.k = 1; hjalpFonster = { u: 0, fart: 0.9 * (P.pace || 1), dir: 1, t: 0 }; pops.add(PLATS.x, 78, $t('BARNET BEHÖVER HJÄLP UPP!'), '#f4f1ea'); return 'hjalp'; }
      G.st = slappIn ? 'upp' : 'bort'; G.k = 1.2;
    } else {
      stats.fel++; streak = 0; G.st = 'bort'; G.k = 1.2; play('miss');
      pops.add(PLATS.x, 90, slappIn ? [$t('GAMMALT KORT!'), $t('FEL DAG!'), $t('LÅNAT KORT!')][['gammal', 'framtid', 'lanat'].indexOf(G.problem)] || $t('FEL!') : $t('KORTET GÄLLDE JU!'), '#ff6a6a');
    }
    return ratt ? 'ratt' : 'fel';
  }
  function hjalp() {
    if (done || !hjalpFonster || !gast) return null;
    const u = hjalpFonster.u; hjalpFonster = null;
    if (u >= 0.4 && u <= 0.6) { stats.ok++; streak++; gast.st = 'upp'; gast.k = 1.2; pops.add(PLATS.x, 78, $t('PERFEKT LYFT!'), '#8ae08a'); pops.add(PLATS.x, 90, `+${wage} kr`, '#ffd23f'); play('ok'); if (streak % 8 === 0) { stats.boxes++; pops.add(FW / 2, 30, $t('GULDVANTEN!'), '#ffd23f'); play('fanfare'); } return 'ratt'; }
    stats.fel++; streak = 0; gast.st = 'bort'; gast.k = 1.2; pops.add(PLATS.x, 78, u < 0.4 ? $t('FÖR TIDIGT – PLUMS!') : $t('FÖR SENT – STOLEN GICK!'), '#ff6a6a'); play('miss'); return 'fel';
  }
  function update(dt) {
    pops.update(dt); stolU = (stolU + dt / 9) % 1;
    if (hjalpFonster) { hjalpFonster.u += hjalpFonster.dir * hjalpFonster.fart * dt; if (hjalpFonster.u >= 1) { hjalpFonster.u = 1; hjalpFonster.dir = -1; } if (hjalpFonster.u <= 0) { hjalpFonster.u = 0; hjalpFonster.dir = 1; } hjalpFonster.t += dt; if (hjalpFonster.t > 6 && !done) { hjalpFonster = null; stats.miss++; streak = 0; if (gast) { gast.st = 'bort'; gast.k = 1.2; } pops.add(PLATS.x, 78, $t('BARNET GAV UPP …'), '#ff6a6a'); play('miss'); } }
    if (gast) {
      const G = gast;
      if (G.st === 'in') { G.k += dt * 2; if (G.k >= 1) { G.k = 1; G.st = 'vantar'; } }
      else if (G.st === 'upp' || G.st === 'bort') { G.k -= dt; if (G.k <= 0) { gast = null; nextT = gap(); } }
      else if (G.st === 'vantar' && !done) { G.t -= dt; if (G.t <= 0) { stats.miss++; streak = 0; G.st = 'upp'; G.k = 1.2; pops.add(PLATS.x, 90, $t('SMET FÖRBI …'), '#ff6a6a'); play('miss'); } }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; hjalpFonster = null; play('fanfare'); return; }
    if (auto && !gast && (nextT -= dt) <= 0) nyGast();
  }

  // ---------- bilden ----------
  let BG = null;
  // Omritad 2026-12-21 (Carl: «gör om allting så det blir fint»): himmel i band, fjäll i en ramp, blåvit snö med
  // drivor och skuggor, backen som stiger mot toppen med granar och små åkare, kuren i liggtimmer med snötak och
  // istappar, liftstolpen med skugga och några som väntar vid liften. Ritas en gång (cachad).
  function paintBg() {
    if (BG) return BG;
    const Pz = new Pix(FW, FH), { stockvagg, knutar, snotak, TIMMER, VIT, STAL, ROD, LJUS } = PENSLAR;
    // himlen i fyra band med dithrad övergång, två moln
    const HIM = [0x84b4e2, 0x9cc4ea, 0xb6d4f0, 0xcee2f6];
    for (let y = 0; y < 70; y++) for (let x = 0; x < FW; x++) { const f = y / 15, i = Math.floor(f), r = f - i; Pz.px(x, y, HIM[Math.min(3, i + (r > 0.75 && ((x + y) & 1) ? 1 : 0))]); }
    for (const [mx, my, mw] of [[60, 24, 34], [250, 14, 26]]) for (let j = -3; j <= 3; j++) for (let i = -mw; i <= mw; i++) { const d = (i / mw) ** 2 + (j / 3.4) ** 2 - Math.sin(i / 4) * 0.12; if (d < 1) Pz.px(mx + i, my + j, j > 1 ? 0xdce8f4 : 0xffffff); }
    // fjällen
    const F = new Pix(FW, 50); malaFjall(F, FW, 50, (c) => c, 0.55); blit(Pz, F, 0, 22);
    // snön: blåvit ramp med drivor (präglat brus), ljus uppe till vänster och blå skugga nere till höger
    const backe = (x) => (x < 200 ? 68 : Math.round(68 - (x - 200) * 0.36 - Math.sin(x / 19) * 1.5));   // backen stiger mot toppen till höger
    for (let x = 0; x < FW; x++) for (let y = backe(x); y < 176; y++) {
      const emb = vn((x + 2) / 12, (y + 2) / 6, 3) - vn((x - 2) / 12, (y - 2) / 6, 3);
      let v = 0.64 + (vn(x / 40, y / 14, 4) - 0.5) * 0.3 + emb * 1.4 + (hash(x, y, 5) - 0.5) * 0.05 - (y > 120 ? 0.04 : 0);
      if (y < 74) v += 0.08;
      let i = v < 0.36 ? 1 : v < 0.5 ? 2 : v < 0.66 ? 3 : v < 0.84 ? 4 : 5;
      if (y === backe(x)) i = 5; else if (y === backe(x) + 1) i = 4;
      Pz.px(x, y, i >= 4 && hash(x, y, 6) > 0.993 ? 0xffffff : SNO[i]);
    }
    // backen: pistad nedfart med räfflor och plogkant, skidspår och små åkare långt borta
    for (let x = 300; x < FW; x++) { const top = backe(x); for (let y = top + 3; y < top + 40 && y < 150; y++) { const k = x - 300 - (y - top) * 0.6; if (k < 0) continue; Pz.px(x, y, k < 2 ? SNO[5] : k < 3 ? SNO[2] : (Math.round(k) % 3 === 0 ? SNO[3] : SNO[4])); } }
    for (const [sx, sy, c] of [[336, 48, 0xd8343c], [356, 38, 0x2a5aa8], [318, 66, 0xf0c030]]) {
      for (let k = 1; k < 14; k++) { const tx = sx - Math.round(Math.sin(k / 2) * 2) - k, ty = sy - k; if (ty > backe(tx) + 1) { Pz.px(tx, ty, SNO[2]); Pz.px(tx + 1, ty, SNO[5]); } }
      Pz.px(sx, sy - 4, 0xe0a97f); Pz.rect(sx - 1, sy - 3, 3, 3, c); Pz.px(sx - 1, sy, 0x2d3a5c); Pz.px(sx + 1, sy, 0x2d3a5c); Pz.hl(sx - 2, sy + 1, 5, 0x3a3e4c);
    }
    // skidspåren från vändkorset till stolen och lastplatsens blå linje
    for (let x = 182; x < 296; x++) for (const yy of [150, 154]) { const y = yy + Math.round(Math.sin(x / 23) * 1); Pz.px(x, y, SNO[2]); Pz.px(x, y + 1, SNO[5]); }
    for (let x = 270; x < 306; x++) Pz.px(x, 160, (x >> 1) & 1 ? 0x3a64b8 : 0x5a84d0);
    for (let x = 268; x < 308; x++) Pz.px(x, 161, SNO[2]);
    // kuren (vänster): liggtimmer, snötak med istappar, luckan med disk, skylten
    stockvagg(Pz, 0, 72, 149, 159, 7); knutar(Pz, 150, 72, 159);
    snotak(Pz, -8, 158, 57, 14, 7);
    for (let y = 90; y <= 129; y++) for (let x = 94; x <= 141; x++) Pz.px(x, y, x < 96 || x > 139 || y < 92 ? (x < 96 || y < 92 ? TIMMER[4] : TIMMER[1]) : TIMMER[2]);   // karmen
    for (let y = 94; y < 118; y++) for (let x = 98; x < 138; x++) Pz.px(x, y, y < 99 ? LJUS[1] : (x === 112 && y > 101 && y < 110) ? TIMMER[1] : y === 101 ? TIMMER[2] : LJUS[2]);   // värmen därinne (en hylla)
    Pz.rect(96, 118, 44, 4, TIMMER[4]); Pz.hl(96, 118, 44, TIMMER[5]); Pz.hl(96, 121, 44, TIMMER[1]); Pz.hl(94, 122, 48, TIMMER[0]);   // disken
    for (let x = 96; x < 140; x++) Pz.px(x, 117, SNO[5]);
    const s = $t('LIFTKORT'), sw = textW(SMALL, s) + 8, sx0 = 118 - (textW(SMALL, s) >> 1) - 4;
    Pz.rect(sx0, 78, sw, 10, ROD[2]); Pz.hl(sx0, 78, sw, ROD[3]); Pz.hl(sx0, 87, sw, ROD[0]); Pz.vl(sx0 + sw - 1, 78, 10, ROD[1]); Pz.hl(sx0 - 1, 77, sw + 2, SNO[5]); text(Pz, SMALL, s, 118 - (textW(SMALL, s) >> 1), 80, 0xf4f1ea);
    // anslagstavlan med liftkartan, lyktan och ett par skidor mot väggen
    Pz.rect(30, 92, 40, 28, TIMMER[1]); Pz.rect(32, 94, 36, 24, VIT[3]); Pz.hl(32, 94, 36, VIT[4]);
    for (let x = 0; x < 36; x++) { const t = 22 - Math.round(Math.abs(x - 20) * 0.9 + Math.sin(x / 3) * 1.5); for (let y = Math.max(2, t); y < 22; y++) Pz.px(32 + x, 94 + y, y < t + 2 ? 0xffffff : x < 20 ? 0xc4d4ea : 0xa8bcdc); }
    Pz.line(42, 114, 58, 100, ROD[2]); Pz.line(56, 116, 64, 104, 0x2a5aa8); for (let x = 30; x < 70; x++) Pz.px(x, 91, SNO[5]);
    Pz.rect(80, 96, 5, 1, 0x2c303c); Pz.rect(80, 97, 5, 6, 0x2c303c); Pz.rect(81, 98, 3, 4, LJUS[2]); Pz.px(81, 98, 0xffffff);
    for (const [sx, c] of [[10, ROD], [14, [0x1c3a7a, 0x2a5aa8, 0x4a7ad0, 0x80a8ec]]]) for (let i = 0; i < 34; i++) { const x = sx + Math.round(i / 12); Pz.px(x, 158 - i, i > 31 ? c[3] : c[2]); Pz.px(x + 1, 158 - i, c[1]); }
    for (let x = 0; x < 156; x++) { Pz.px(x, 159, SNO[x < 70 ? 4 : 3]); if (hash(x >> 1, 1, 9) > 0.4) Pz.px(x, 158, SNO[5]); }
    for (let y = 160; y < 166; y++) for (let x = 0; x < 156 + (y - 160) * 2; x++) if (x > 140 + (y - 160) || (y - 160) < 3) Pz.px(x, y, (x + y) % 2 ? mix(Pz.get(x, y), 0x26386e, 0.28) : Pz.get(x, y));   // husets skugga
    // vändkorset i stål med röda armar
    for (const px of [150, 176]) for (let y = 120; y < 160; y++) { Pz.px(px, y, STAL[4]); Pz.px(px + 1, y, STAL[3]); Pz.px(px + 2, y, STAL[2]); Pz.px(px + 3, y, STAL[0]); }
    Pz.rect(150, 118, 30, 3, STAL[2]); Pz.hl(150, 118, 30, STAL[4]); Pz.hl(150, 120, 30, STAL[0]); Pz.hl(150, 117, 30, SNO[5]);
    for (let k = 0; k < 3; k++) { Pz.rect(154 + k * 8, 134, 6, 2, ROD[2]); Pz.hl(154 + k * 8, 134, 6, ROD[3]); }
    for (let x = 178; x < 188; x++) for (let y = 159; y < 162; y++) if ((x + y) % 2) Pz.px(x, y, mix(Pz.get(x, y), 0x26386e, 0.3));
    // linan
    for (const d of [-4, 4]) { for (let i = 0; i <= 100; i++) { const u = i / 100; Pz.px(Math.round(LINA.x0 + (LINA.x1 - LINA.x0) * u) + d, Math.round(LINA.y0 + (LINA.y1 - LINA.y0) * u) - 50, 0x2a2a32); } }
    for (let y = 176; y < FH; y++) Pz.hl(0, y, FW, 0x17151a);
    BG = Pz.flush();
    // granarna, liftstolpen och några som väntar vid liften (ritade i den cachade bilden)
    const c = BG.getContext('2d');
    for (const [gx, gy, sk] of [[206, 76, 0.4], [226, 74, 0.45], [262, 66, 0.5], [326, 56, 0.55], [372, 46, 0.5], [344, 92, 0.75], [376, 112, 0.95]]) ritaGran(c, gx, gy, sk);
    ritaLiftstolpe(c, LINA.x0, LINA.y0 + 13);
    const L1 = makeLook(), L2 = { ...makeLook(), kid: true };
    ritaSkidor(c, 316, 118, 0, true); drawPerson(c, 316, 118, { ...L1, hat: 'beanie' }, 'right', 0);
    ritaSkidor(c, 334, 114, 0, true); drawPerson(c, 334, 114, { ...L2, hat: 'beanie' }, 'left', 0);
    return BG;
  }
  function drawKort(ctx) {
    if (!gast || gast.st !== 'vantar') return;
    const G = gast, K = KORT;
    // kortet: plast med skugga, en glansig överkant, sortens färg i ett band och en kant i en mörk ton (inte svart)
    const band = G.sort.id === 'sasong' ? ['#f0c030', '#f8e080', '#c89420'] : G.sort.id === 'vecka' ? ['#3a7bd5', '#7aa8ec', '#2a5aa8'] : ['#46a35a', '#8ad89a', '#2e7a3e'];
    ctx.fillStyle = 'rgba(38,56,110,.3)'; ctx.fillRect(K.x + 3, K.y + 3, K.w, K.h); ctx.fillRect(K.x + K.w + 1, K.y + 6, 2, K.h - 3);
    ctx.fillStyle = '#f6f3ec'; ctx.fillRect(K.x, K.y, K.w, K.h); ctx.fillStyle = '#e4e0d6'; ctx.fillRect(K.x, K.y + K.h - 3, K.w, 3);
    ctx.fillStyle = band[0]; ctx.fillRect(K.x, K.y, K.w, 12); ctx.fillStyle = band[1]; ctx.fillRect(K.x, K.y, K.w, 1); ctx.fillStyle = band[2]; ctx.fillRect(K.x, K.y + 11, K.w, 1);
    ctx.fillStyle = '#4a4458'; ctx.fillRect(K.x - 1, K.y - 1, K.w + 2, 1); ctx.fillRect(K.x - 1, K.y + K.h, K.w + 2, 1); ctx.fillRect(K.x - 1, K.y, 1, K.h); ctx.fillRect(K.x + K.w, K.y, 1, K.h);
    ctx.fillStyle = '#c8c2b4'; ctx.fillRect(K.x + K.w - 16, K.y + 18, 10, 8); ctx.fillStyle = '#e8dca0'; ctx.fillRect(K.x + K.w - 15, K.y + 19, 8, 6); ctx.fillStyle = '#b89a40'; ctx.fillRect(K.x + K.w - 15, K.y + 21, 8, 1); ctx.fillRect(K.x + K.w - 12, K.y + 19, 1, 6);   // chipet
    ctxText(ctx, SMALL, $t('SKIDBACKEN') + ' · ' + G.sort.namn, K.x + 4, K.y + 3, '#f4f1ea');
    // fotot: huvudet ur kortets look, i en ruta
    ctx.fillStyle = '#c4d4ea'; ctx.fillRect(K.x + 5, K.y + 17, 32, 42); ctx.fillStyle = '#dce6f3'; ctx.fillRect(K.x + 6, K.y + 18, 30, 40); ctx.fillStyle = '#eef3fa'; ctx.fillRect(K.x + 6, K.y + 18, 30, 8);
    ctx.save(); ctx.beginPath(); ctx.rect(K.x + 6, K.y + 18, 30, 40); ctx.clip(); drawPerson(ctx, K.x + 21, K.y + 70, G.foto, 'down', 0); ctx.restore();
    ctxText(ctx, SMALL, G.namn.toUpperCase(), K.x + 42, K.y + 20, '#1c1a20');
    ctxText(ctx, SMALL, G.sort.dagar === 1 ? $t`GÄLLER DAG ${G.start}` : $t`GÄLLER DAG ${G.start}–${G.slut}`, K.x + 42, K.y + 32, '#1c1a20');
    ctxText(ctx, SMALL, $t`I DAG: DAG ${DAG}`, K.x + 42, K.y + 44, '#d8343c');
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#1c1a20' : '#f4f1ea'; ctx.fillRect(K.x + 42 + k * 4, K.y + 58, 3, 8); }
    const kk = Math.max(0, G.t / G.dur); ctx.fillStyle = '#2a2430'; ctx.fillRect(K.x, K.y + K.h + 4, K.w, 3); ctx.fillStyle = kk > 0.5 ? '#46a35a' : kk > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(K.x, K.y + K.h + 4, Math.round(K.w * kk), 3);
  }
  function drawGaster(ctx) {
    KO.forEach(([x, y], i) => { if (x > -20) { ritaSkidor(ctx, x, y, 0, true); drawPerson(ctx, x, y, koLooks[i], 'right', 0); } });
    if (!gast) return;
    const G = gast;
    if (G.st === 'in') { const x = KO[0][0] + (PLATS.x - KO[0][0]) * G.k, y = KO[0][1] + (PLATS.y - KO[0][1]) * G.k; ritaSkidor(ctx, x, y, 0, true); drawPerson(ctx, x, y, G.look, 'right', [1, 3, 2, 3][Math.floor(t * 7) % 4]); return; }
    if (G.st === 'vantar' || G.st === 'stol') { ritaSkidor(ctx, PLATS.x, PLATS.y, 0, true); drawPerson(ctx, PLATS.x, PLATS.y, G.look, 'up', G.st === 'vantar' ? 11 : 0); return; }
    if (G.st === 'upp') { const u = 1 - G.k / 1.2, x = PLATS.x + 100 * u, y = PLATS.y - 10 * u; ritaSkidor(ctx, x, y, 0, true); drawPerson(ctx, x, y, G.look, 'right', [1, 3, 2, 3][Math.floor(t * 7) % 4]); return; }
    if (G.st === 'bort') { const u = 1 - G.k / 1.2, x = PLATS.x - 60 * u, y = PLATS.y + 30 * u; ritaSkidor(ctx, x, y, 0, true); drawPerson(ctx, x, y, G.look, 'left', [1, 3, 2, 3][Math.floor(t * 7) % 4]); }
  }
  function drawLift(ctx) {
    for (let k = 0; k < 3; k++) { const u = (stolU + k / 3) % 1, x = LINA.x0 + (LINA.x1 - LINA.x0) * u, y = LINA.y0 + (LINA.y1 - LINA.y0) * u + 12; ritaStol(ctx, x, y, true); }
    if (hjalpFonster) {
      const x = 256, y = 150, w = 108;
      ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y, w, 8); ctx.fillStyle = '#46a35a'; ctx.fillRect(x + Math.round(w * 0.4), y, Math.round(w * 0.2), 8);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + Math.round(w * hjalpFonster.u) - 2, y - 3, 4, 14);
      const s = $t('STOLEN KOMMER – HJÄLP UPP I DET GRÖNA'); ctxText(ctx, SMALL, s, x + (w >> 1) - (textW(SMALL, s) >> 1), y - 14, '#ffd23f');
    }
  }
  function drawKnappar(ctx) {
    const aktiv = !!gast && gast.st === 'vantar' && !hjalpFonster, hj = !!hjalpFonster;
    const rita = (B, txt, nr, c, on) => { ctx.fillStyle = on ? '#2a2436' : '#1e1a26'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = on ? c : '#3a3a42'; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h); ctxText(ctx, BIG, txt, B.x + 10, B.y + 7, on ? '#f4f1ea' : '#6a6a72'); ctxText(ctx, SMALL, nr, B.x + B.w - 8, B.y + 3, '#8a8a92'); };
    rita(KNAPP.in, $t('SLÄPP IN'), '1', '#46a35a', aktiv); rita(KNAPP.stopp, $t('STOPP'), '2', '#d8343c', aktiv); rita(KNAPP.hjalp, $t('HJÄLP UPP'), '3', '#f0c030', hj);
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 164, '#ffd23f'); }
    const h = $t('STÄMMER DAGEN OCH FOTOT? SLÄPP IN – ANNARS STOPP'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, 178, '#8a8a92');
  }
  function drawJag(ctx) { const look = A.avatar?.look || makeLook(); ctx.save(); ctx.beginPath(); ctx.rect(98, 94, 40, 24); ctx.clip(); drawPerson(ctx, 118, 130, { ...look, hat: 'beanie', cap: '#d8343c' }, 'down', 0); ctx.restore(); }

  return {
    get worldX() { return 118; }, get worldY() { return 130; },
    update,
    down(x, y) {
      if (done) return;
      for (const [id, B] of Object.entries(KNAPP)) if (x >= B.x && x <= B.x + B.w && y >= B.y - 2 && y <= B.y + B.h + 2) { if (id === 'in') beslut(true); else if (id === 'stopp') beslut(false); else hjalp(); return; }
      if (hjalpFonster && y < 176) hjalp();
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (k === '1') beslut(true); else if (k === '2') beslut(false); else if (k === '3' || k === ' ' || k === 'Enter') hjalp();
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      drawLift(ctx);
      drawGaster(ctx);
      drawJag(ctx);
      drawKort(ctx);
      drawKnappar(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('LIFTVÄRDEN') });
      if (done) { ctx.fillStyle = 'rgba(40,80,160,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, dag: DAG, hjalp: hjalpFonster ? { u: +hjalpFonster.u.toFixed(2) } : null, gast: gast ? { namn: gast.namn, sort: gast.sort.id, start: gast.start, slut: gast.slut, problem: gast.problem, kid: gast.kid, st: gast.st, t: +gast.t.toFixed(1) } : null }),
      force: (problem, barn) => { gast = null; hjalpFonster = null; nyGast(problem, barn); if (gast) { gast.st = 'vantar'; gast.k = 1; } return gast ? { problem: gast.problem, kid: gast.kid } : null; },
      auto: (on) => { auto = !!on; },
      beslut: (slappIn) => beslut(slappIn),
      hjalp: () => hjalp(),
      fonster: (u) => { if (hjalpFonster) hjalpFonster.u = u; return hjalpFonster ? hjalpFonster.u : null; },
      startHjalp: () => { hjalpFonster = { u: 0, fart: 0.9, dir: 1, t: 0 }; if (gast) gast.st = 'stol'; },
      knapp: (id) => { const B = KNAPP[id]; return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
