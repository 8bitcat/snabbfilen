// 🎭 TEATERN – skådespelarjobbet i Gamla stan (Carl 2026-11-18: "teater med skådespelarjobb"). Ett stillastående
// klickspel som Finanshuset: man står mitt på scenen i strålkastarljuset, Regissör Rut ropar en pose från kulissen –
// BUGA, VINKA, JUBLA eller SNURRA – och man trycker på rätt knapp (eller 1–4) innan hennes tålamod tar slut. Rätt =
// publiken klappar och lönen tickar; fel eller för sent = BUUU och en tomat från salongen. Tio rätt i rad = STÅENDE
// OVATIONER (bonus). Takten följer vanan (planOf → P.pace). Passet slutar när ridån går ner (shift.js sköter lönen).
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, hash, mix, mul } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
const POSER = [
  { id: 'buga', namn: $t('BUGA'), cues: [$t('Buga för publiken!'), $t('En djup bugning!')], ikon: ['..kkk..', '.kkkkk.', '..kkk..', 'kkkkkkk', '.kkkk..', '..kk...', '.k..k..'] },
  { id: 'vinka', namn: $t('VINKA'), cues: [$t('Vinka till kungen!'), $t('Vinka hej då!')], ikon: ['.....k.', '..kkkk.', '.kkkkk.', '..kkk..', '.kkkkk.', '..k.k..', '..k.k..'] },
  { id: 'jubla', namn: $t('JUBLA'), cues: [$t('Jubla – ni vann!'), $t('Hurra! Armarna upp!')], ikon: ['k.....k', 'k.kkk.k', 'kkkkkkk', '.kkkkk.', '..kkk..', '..k.k..', '..k.k..'] },
  { id: 'snurra', namn: $t('SNURRA'), cues: [$t('Snurra runt, runt!'), $t('En piruett!')], ikon: ['..kkk..', '.k...k.', 'k.....k', 'k..k..k', 'k.....k', '.k...k.', '..kkk..'] },
];
const BTN = (i) => ({ x: 8 + i * 94, y: 194, w: 86, h: 20 });

export function makeJobbTeater(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 7919 + 104729) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 12;
  const ACTOR = { x: 192, y: 158 };
  const RUT = { x: 46, y: 160, look: { skin: '#f1c7a3', hair: '#1a1a1a', style: 'bun', shirt: '#1a1a2a', pants: '#2d2d3a', glasses: true } };
  let cue = null, nextT = 1.6, streak = 0, pose = null, claps = 0, boo = 0, ovation = 0, lastSaid = -1;
  const tomater = [], splats = [];
  const cueDur = () => Math.max(1.3, 3.0 / (P.pace || 1));
  const gap = () => 0.5 + (0.9 + rnd() * 0.6) / (P.pace || 1);
  function nyCue() {
    let k = (rnd() * POSER.length) | 0;
    if (k === lastSaid && rnd() < 0.7) k = (k + 1) % POSER.length;
    lastSaid = k;
    const pz = POSER[k];
    cue = { pose: pz.id, text: pz.cues[(rnd() * pz.cues.length) | 0], t: cueDur(), dur: cueDur() };
    play('click');
  }
  function tomat() {
    const fx = 60 + rnd() * 260;
    tomater.push({ x: fx, y: 206, t: 0, dur: 0.7, fromX: fx, toX: ACTOR.x + (rnd() - 0.5) * 20, toY: ACTOR.y - 10 - rnd() * 16 });
  }
  function press(id) {
    if (done) return;
    if (!cue) { pose = { id, t: 0.6 }; return; }   // utan uppmaning: man övar bara
    if (cue.pose === id) {
      stats.ok++; streak++; pose = { id, t: 0.9 }; claps = 1.3; cue = null; nextT = gap();
      pops.add(ACTOR.x, ACTOR.y - 52, `+${wage} kr`, '#ffd23f'); play('ok');
      if (streak % 10 === 0) { stats.boxes++; ovation = 2.6; pops.add(FW / 2, 96, $t('STÅENDE OVATIONER!'), '#ff8ac8'); play('fanfare'); }
    } else {
      stats.fel++; streak = 0; cue = null; nextT = gap() + 0.4; boo = 1.4; tomat(); play('miss');
      pops.add(ACTOR.x, ACTOR.y - 52, $t('FEL POSE!'), '#ff6a6a');
    }
  }
  function update(dt) {
    pops.update(dt);
    for (const tm of tomater) tm.t += dt;
    for (let i = tomater.length - 1; i >= 0; i--) if (tomater[i].t >= tomater[i].dur) { const tm = tomater.splice(i, 1)[0]; splats.push({ x: tm.toX, y: tm.toY, t: 0 }); }
    for (const s of splats) s.t += dt;
    while (splats.length && splats[0].t > 1.6) splats.shift();
    if (pose && (pose.t -= dt) <= 0) pose = null;
    if (claps > 0) claps -= dt;
    if (boo > 0) boo -= dt;
    if (ovation > 0) ovation -= dt;
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; cue = null; play('fanfare'); return; }
    if (cue) {
      cue.t -= dt;
      if (cue.t <= 0) { stats.miss++; streak = 0; cue = null; nextT = gap() + 0.4; boo = 1.4; tomat(); play('miss'); pops.add(ACTOR.x, ACTOR.y - 52, $t('FÖR SENT!'), '#ff6a6a'); }
    } else if ((nextT -= dt) <= 0) nyCue();
  }

  // ---------- bilden ----------
  const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  // Bakgrunden ritas EN gång till en cachad canvas (granskningen 21 dec: «kulissen fler toner, scengolv med ådring,
  // strålkastare i platta steg»). Allt är platta ytor med ramper om 3–5 toner, ljuset faller uppifrån vänster
  // (månen sitter uppe till vänster i fondmålningen) och konturerna är en mörkare ton av grannfärgen.
  let BG = null, SPOT = null;
  const RID = [0x4a0c14, 0x7a1620, 0xa8222c, 0xc8343a];   // ridåsammet: skugga → ljus
  const FOLD = [1, 2, 3, 3, 2, 1, 0, 0];                    // ett veck på 8 punkter, ljuset från vänster
  const GULD = [0xfff0a0, 0xe8c050, 0xb08a28, 0x6a5010];
  const STEN = [0x6a6a94, 0x56567e, 0x46466a, 0x36365a, 0x262642];   // slottets sten: ljus, mellan, skugga, fog, kant
  function paintBg() {
    if (BG) return BG;
    const Pz = new Pix(FW, FH);
    Pz.rect(0, 0, FW, FH, 0x0e0e1a);
    // ---- fondmålningen: natthimmel i platta, svagt böljande penselband + månen med gloria i två steg
    const HIM = [0x141c44, 0x18224e, 0x1e2a5a, 0x243268, 0x2c3c76, 0x344684];
    const MX = 92, MY = 48;
    for (let y = 22; y < 118; y++) for (let x = 48; x < 336; x++) {
      const b = Math.max(0, Math.min(5, Math.floor((y - 22 + Math.round(Math.sin(x * 0.045) * 2)) / 15)));
      const d = Math.hypot(x - MX, y - MY);
      Pz.px(x, y, d < 14 ? mix(HIM[b], 0x8a9ad0, 0.34) : d < 21 ? mix(HIM[b], 0x8a9ad0, 0.17) : HIM[b]);
    }
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
      if (x * x + y * y > 90) continue;
      const s = x + y;
      Pz.px(MX + x, MY + y, s < -7 ? 0xfffbe0 : s > 6 ? 0xd2c48c : 0xf0e4b0);
    }
    for (const [cx, cy, s] of [[2, -4, 3], [-4, 2, 2], [4, 3, 2], [-1, 6, 1]]) { Pz.rect(MX + cx, MY + cy, s, s, 0xdccf9a); Pz.hl(MX + cx, MY + cy, s, 0xc8ba80); }   // kratrar
    // stjärnorna: små prickar och några korsstjärnor (ingen i månens gloria)
    for (let k = 0; k < 46; k++) {
      const x = 52 + ((hash(k, 1, 4) * 280) | 0), y = 34 + ((hash(k, 2, 4) * 46) | 0);
      if (Math.hypot(x - MX, y - MY) < 24) continue;
      if (hash(k, 3, 4) > 0.86) { Pz.px(x, y, 0xfffbe0); Pz.px(x - 1, y, 0x9aaae0); Pz.px(x + 1, y, 0x9aaae0); Pz.px(x, y - 1, 0x9aaae0); Pz.px(x, y + 1, 0x9aaae0); }
      else Pz.px(x, y, hash(k, 4, 4) > 0.5 ? 0xd8e0f8 : 0x7a8ac8);
    }
    // målade molnstrimmor, ljusa ovanpå (månen)
    for (const [x, y, w] of [[122, 42, 46], [238, 38, 58], [292, 56, 34], [58, 70, 30]]) { Pz.hl(x + 5, y, w - 12, 0x5a6aa8); Pz.hl(x, y + 1, w, 0x46569a); Pz.hl(x + 7, y + 2, w - 14, 0x34448a); }
    // avlägsna kullar
    for (let x = 48; x < 336; x++) { const h = 98 + Math.round(Math.sin(x * 0.03) * 4 + Math.sin(x * 0.011 + 1) * 3); Pz.px(x, h, 0x3a4680); for (let y = h + 1; y < 118; y++) Pz.px(x, y, 0x28325e); }
    // ---- slottet: stenskift i förband, ljus vänsterkant, skuggad högerkant, tinnar, koniska tak och tända fönster
    const mur = (bx, bw, top) => {
      for (let y = top; y < 116; y++) for (let x = bx; x < bx + bw; x++) {
        const i = x - bx, ly = y - top, rad = ly >> 2, fog = (i + (rad & 1) * 4) % 8 === 7 || ly % 4 === 3;
        let c = i < 2 ? STEN[0] : i >= bw - 3 ? STEN[2] : STEN[1];
        if (fog && i > 0 && i < bw - 1) c = i < 2 ? STEN[1] : STEN[3];
        if (i === bw - 1) c = STEN[4];
        Pz.px(x, y, c);
      }
      for (let x = bx; x + 3 <= bx + bw; x += 5) { Pz.rect(x, top - 3, 3, 3, STEN[1]); Pz.hl(x, top - 3, 3, STEN[0]); Pz.vl(x + 2, top - 2, 2, STEN[2]); }
    };
    const tak = (bx, bw, top, h) => {   // koniskt tak med takpannor i rader
      for (let k = 0; k < h; k++) {
        const w = Math.max(1, Math.round(((k + 1) / h) * (bw + 4))), x0 = bx + ((bw - w) >> 1);
        for (let i = 0; i < w; i++) { let c = i < w * 0.34 ? 0x9a4252 : i < w * 0.7 ? 0x7a3040 : 0x56202e; if (k % 3 === 2) c = mul(c, 0.82); if (k === h - 1) c = 0x3e1622; Pz.px(x0 + i, top - h + k, c); }
      }
      const fx = bx + (bw >> 1);
      Pz.vl(fx, top - h - 7, 7, 0x2a2a42); Pz.rect(fx + 1, top - h - 7, 4, 2, 0xe8c050); Pz.px(fx + 5, top - h - 7, 0xb08a28); Pz.hl(fx + 1, top - h - 5, 2, 0xb08a28);
    };
    const fonster = (x, y, tand) => {
      const c1 = tand ? 0xffe08a : 0x1a1a30, c2 = tand ? 0xf0a840 : 0x14142a;
      Pz.vl(x - 1, y + 1, 5, STEN[4]); Pz.vl(x + 3, y + 1, 5, STEN[4]); Pz.hl(x, y - 1, 3, STEN[4]); Pz.px(x - 1, y, STEN[4]); Pz.px(x + 3, y, STEN[4]);
      Pz.hl(x, y, 3, c1); Pz.rect(x, y + 1, 3, 2, c1); Pz.rect(x, y + 3, 3, 2, c2); Pz.hl(x - 1, y + 6, 5, STEN[0]);
    };
    mur(110, 18, 90); mur(234, 36, 78); mur(150, 66, 82); mur(128, 22, 62); mur(214, 20, 54);
    tak(128, 22, 59, 16); tak(214, 20, 51, 20);
    for (const [x, y, l] of [[136, 70, 1], [136, 84, 0], [220, 62, 1], [220, 76, 1], [158, 92, 1], [170, 92, 0], [196, 92, 1], [242, 88, 1], [256, 88, 0], [116, 98, 1]]) fonster(x, y, l);
    // porten: valv med fällgaller
    for (let y = 98; y < 116; y++) for (let x = 176; x < 190; x++) { const dx = x - 182.5, top = 98 + Math.round(Math.max(0, 3 - Math.sqrt(Math.max(0, 49 - dx * dx)) + 4)); if (y >= top) Pz.px(x, y, (x - 176) % 3 === 1 || (y - 98) % 4 === 0 ? 0x3a3a5c : 0x16162a); }
    // skogsbrynet: granar i tre toner, ljus vänsterkant
    Pz.rect(48, 112, 288, 6, 0x102818);
    for (let k = 0, x = 46; x < 340; k++) {
      const h = 10 + ((hash(k, 5, 7) * 14) | 0), cx = x, top = 118 - h;
      for (let y = top; y < 118; y++) {
        const dy = y - top, hw = 1 + Math.floor(dy * 0.42) - (dy % 4 === 0 && dy > 0 ? 1 : 0);
        for (let i = -hw; i <= hw; i++) { const px = cx + i; if (px < 48 || px >= 336) continue; Pz.px(px, y, i === -hw ? 0x2e6038 : i <= 0 ? 0x1e4a2a : i === hw ? 0x0c2014 : 0x163a20); }
      }
      x += 6 + ((hash(k, 6, 7) * 7) | 0);
    }
    // sidokulisserna: två utsågade buskar (platta) på scenen, med kontur och skugga på fonden
    const buske = (cx, by) => {
      const BL = [[0, -14, 9], [-7, -8, 8], [7, -8, 8], [-3, -20, 6], [5, -19, 5]];
      for (const [dx, dy, r] of BL) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) Pz.px(cx + dx + x + 2, by + dy + y + 1, 0x101a3a);   // skuggan på fonden
      for (const [dx, dy, r] of BL) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = x * x + y * y; if (q > r * r) continue; Pz.px(cx + dx + x, by + dy + y, q > (r - 1) * (r - 1) ? 0x0e2a16 : x + y < -r * 0.6 ? 0x3e7e44 : x + y > r * 0.5 ? 0x1a4422 : 0x28602e); }
      Pz.rect(cx - 6, by - 1, 12, 2, 0x6a4a2a); Pz.hl(cx - 6, by - 1, 12, 0x8a6438);   // foten (brädlåda)
    };
    buske(64, 120); buske(320, 120);
    // ---- scengolvet: brädor med ljus framkant, skuggad fog, ådring, kvistar och spikar
    Pz.hl(48, 118, 288, 0x2a1a10); Pz.hl(0, 119, FW, 0x4a3018);
    const PL = [0xa8743e, 0x9a6a38, 0xb07a44];
    for (let y = 120; y < 165; y++) {
      const r = Math.floor((y - 120) / 5), ly = (y - 120) % 5, off = (r * 29) % 52;
      for (let x = 0; x < FW; x++) {
        const bx = x + off, bi = Math.floor(bx / 52), lx = bx % 52, base = PL[(hash(bi, r, 21) * 3) | 0];
        let c = ly === 0 ? mul(base, 1.12) : ly === 3 ? mul(base, 0.88) : ly === 4 ? 0x5a3a1e : base;
        if (lx === 0) c = 0x5a3a1e; else if (lx === 1 && ly < 4) c = mul(base, 1.08);
        if (ly === 1 || ly === 2) { const s0 = 3 + ((hash(bi, r * 3 + ly, 22) * 34) | 0), sl = 6 + ((hash(bi, r * 3 + ly, 23) * 12) | 0); if (lx >= s0 && lx < s0 + sl) c = mul(base, 0.9); }
        if ((lx === 3 || lx === 49) && ly === 2) c = 0x4a3020;
        if (ly === 2 && hash(bi, r, 24) > 0.7 && lx === 18 + ((hash(bi, r, 25) * 20) | 0)) c = 0x5a3a1e;   // kvist
        Pz.px(x, y, c);
      }
    }
    // fallucka, tejpmärken (där skådespelarna ska stå)
    Pz.box(238, 130, 30, 14, 0x5a3a1e); Pz.hl(239, 131, 28, 0xc0884c); Pz.rect(241, 129, 3, 2, 0x3a3a44); Pz.rect(262, 129, 3, 2, 0x3a3a44); Pz.rect(251, 140, 4, 2, 0x6a6a78); Pz.hl(251, 140, 4, 0x9a9aa8);
    Pz.hl(116, 152, 7, 0xd8d4c8); Pz.vl(119, 153, 3, 0xd8d4c8);
    Pz.hl(290, 140, 6, 0xc83a3a); Pz.vl(290, 141, 3, 0xc83a3a);
    // ---- scenkanten (rampen) och rampljusen: huv, glödlampa och ljuset på golvet i två platta steg
    Pz.hl(0, 165, FW, 0xd09a5c); Pz.rect(0, 166, FW, 4, 0x4a2c18); Pz.hl(0, 166, FW, 0x5e3a20);
    for (let x = 0; x < FW; x += 32) { Pz.vl(x, 167, 3, 0x341e10); Pz.vl(x + 1, 167, 3, 0x5e3a20); }
    for (let x = 12; x < FW; x += 24) {
      Pz.rect(x - 8, 160, 17, 3, 0xffe0a0, 0.12); Pz.rect(x - 5, 159, 11, 4, 0xffe0a0, 0.16);
      Pz.rect(x - 3, 163, 7, 3, 0x2a2a30); Pz.hl(x - 3, 163, 7, 0x4a4a54); Pz.px(x + 3, 164, 0x1a1a20); Pz.hl(x - 1, 162, 3, 0xfff0a0);
    }
    // ---- orkesterdiket: notställ med små lampor och mässingsräcket
    Pz.rect(0, 170, FW, 8, 0x16141e); Pz.hl(0, 170, FW, 0x0c0a12);
    for (let x = 30; x < FW; x += 56) { Pz.rect(x - 4, 171, 9, 3, 0x2a2420, 0.5); Pz.vl(x, 173, 3, 0x3a3a44); Pz.rect(x - 3, 171, 7, 2, 0xe8e0c8); Pz.hl(x - 3, 172, 7, 0xc8c0a8); Pz.px(x - 2, 170, 0xffd880); }
    for (let x = 8; x < FW; x += 32) { Pz.vl(x, 173, 3, 0x6a5018); Pz.px(x, 173, 0xc89a40); }
    Pz.hl(0, 176, FW, 0xc89a40); Pz.hl(0, 177, FW, 0x6a5018);
    // ---- salongen: mörkt i tre steg och stolsryggar i röd sammet (huvudena ritas levande)
    Pz.rect(0, 178, FW, 9, 0x14142a); Pz.rect(0, 187, FW, 10, 0x10101f); Pz.rect(0, 197, FW, FH - 197, 0x0c0c16);
    for (const [ry, dx] of [[189, 0], [198, 8]]) for (let i = 0; i < 24; i++) {
      const x = 6 + i * 16 + dx;
      Pz.rect(x - 6, ry, 13, 5, 0x5e1a26); Pz.hl(x - 6, ry, 13, 0x8a2a36); Pz.vl(x - 6, ry + 1, 4, 0x761f2e); Pz.vl(x + 6, ry, 5, 0x3e1018);
    }
    // ---- ridåerna: sidoridåerna i platta veck (mörkare där de samlas mot golvet) med skuggkant inåt
    for (const [x0, x1] of [[0, 44], [340, FW]]) for (let y = 22; y < 172; y++) for (let x = x0; x < x1; x++) {
      let k = FOLD[x & 7];
      if (y > 156) k = Math.max(0, k - 1);
      if (y > 166) k = Math.max(0, k - 1);
      if (x === 43 || x === 340) k = 0;
      Pz.px(x, y, RID[k]);
    }
    // prosceniets förgyllda ram
    for (const x0 of [44, 336]) for (let y = 22; y < 165; y++) for (let i = 0; i < 4; i++) Pz.px(x0 + i, y, GULD[i]);
    // takbommen med strålkastarna (en i mitten riktad mot skådespelaren, färgfilter på de andra)
    Pz.hl(48, 32, 288, 0x4a4a56); Pz.hl(48, 33, 288, 0x22222a);
    for (const [lx, lins] of [[84, 0xffa8d0], [132, 0xa8d8ff], [ACTOR.x, 0xfff0c0], [252, 0xa8d8ff], [300, 0xffa8d0]]) {
      const big = lx === ACTOR.x, w = big ? 9 : 7, h = big ? 7 : 6, x = lx - (w >> 1);
      Pz.px(lx, 34, 0x22222a); Pz.hl(x - 1, 35, w + 2, 0x2a2a34);   // oket
      Pz.rect(x, 35, w, h, 0x2e2e38); Pz.vl(x, 35, h, 0x50505e); Pz.hl(x, 35, w, 0x50505e); Pz.vl(x + w - 1, 36, h - 1, 0x1a1a22);
      Pz.hl(x + 1, 35 + h, w - 2, lins); Pz.px(x + 2, 35 + h, 0xfffbe8);
      Pz.px(x - 1, 35 + h - 1, 0x1a1a22); Pz.px(x + w, 35 + h - 1, 0x1a1a22);   // ljusluckorna
    }
    // ---- övre draperiet: girlanger (svängda veck) med guldfrans och tofsar
    for (let x = 0; x < FW; x++) {
      const u = (x % 48) / 48, sag = Math.round(Math.sin(u * Math.PI) * 5), bot = 18 + sag;
      for (let y = 0; y <= bot; y++) {
        const band = Math.floor((y - (sag * y) / bot) / 5);
        let c = y < 3 ? RID[0] : band % 2 ? RID[1] : RID[2];
        if (y === bot - 1 || y === bot) c = RID[1];
        if (band % 2 === 0 && y > 3 && (x & 7) === 2) c = RID[3];
        Pz.px(x, y, c);
      }
      if ((x & 1) === 0) { const L = 3 + ((x & 3) === 0 ? 1 : 0); Pz.px(x, bot + 1, 0xfff0a0); Pz.vl(x, bot + 2, L - 2, 0xe8c050); Pz.px(x, bot + L, 0xb08a28); }
      else Pz.px(x, bot + 1, 0xb08a28);
    }
    for (let x = 48; x < FW - 8; x += 48) { Pz.rect(x - 1, 18, 3, 6, RID[1]); Pz.rect(x - 2, 24, 5, 2, GULD[1]); Pz.rect(x - 1, 26, 3, 4, GULD[2]); Pz.vl(x - 1, 26, 4, GULD[1]); Pz.px(x, 30, GULD[3]); }
    BG = Pz.flush(); return BG;
  }
  // strålkastarens ljus: en kägla och en ljuspöl i platta steg (ritas med 'lighter' över scenen)
  function spotImg() {
    if (SPOT) return SPOT;
    const S = new Pix(FW, FH), cx = ACTOR.x, top = 43, fy = ACTOR.y;
    for (let y = top; y < fy - 2; y++) {
      const u = (y - top) / (fy - top), hw = Math.round(3 + u * 24), hi = Math.round(1 + u * 11);
      S.hl(cx - hw, y, hw * 2 + 1, 0xfff0c8, 0.07); S.hl(cx - hi, y, hi * 2 + 1, 0xfff0c8, 0.07);
    }
    for (const [rx, ry, a] of [[34, 10, 0.1], [24, 7, 0.1], [14, 4, 0.12]]) for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) S.px(cx + x, fy + y, 0xfff0c8, a);
    SPOT = S.flush(); return SPOT;
  }
  const HEADS = Array.from({ length: 46 }, (_, i) => ({ x: 6 + (i % 23) * 16 + ((i / 23 | 0) ? 8 : 0), y: 185 + (i / 23 | 0) * 9, c: [0x2a2438, 0x332a40, 0x3a3048, 0x2e2a3c][i % 4], h: [0x1c1826, 0x4a3a30, 0x6a4a3a, 0x3a2a2a][(i * 7) % 4] }));
  function drawAudience(ctx) {
    const up = ovation > 0 ? 5 : 0;
    for (const h of HEADS) {
      const cl = claps > 0 && (h.x * 3 + Math.floor(t * 9)) % 3 !== 0;
      ctx.fillStyle = css(h.c); ctx.fillRect(h.x - 4, h.y - 6 - up, 9, 8); ctx.fillStyle = css(h.h); ctx.fillRect(h.x - 4, h.y - 8 - up, 9, 3);
      ctx.fillStyle = css(h.c); ctx.fillRect(h.x - 6, h.y + 1 - up, 13, 5);
      if (cl) { ctx.fillStyle = '#d8c8b0'; ctx.fillRect(h.x - 7, h.y - 10 - up, 2, 4); ctx.fillRect(h.x + 6, h.y - 10 - up, 2, 4); }
      if (boo > 0 && (h.x * 5) % 3 === 0) { ctx.fillStyle = '#f0f0f0'; ctxText(ctx, SMALL, 'O', h.x - 1, h.y - 14, '#f0f0f0'); }
    }
    if (claps > 0 || ovation > 0) for (let k = 0; k < 10; k++) { const sx = 20 + ((k * 37 + Math.floor(t * 4) * 11) % 340), sy = 172 + ((k * 13 + Math.floor(t * 6)) % 10); ctx.fillStyle = k % 2 ? '#ffe8a0' : '#ffffff'; ctx.fillRect(sx, sy, 1, 1); }
    if (boo > 0) { const s = $t('BUUU!'); ctxText(ctx, BIG, s, (FW - textW(BIG, s)) >> 1, 170, '#ff6a6a'); }
    if (ovation > 0) { const s = $t('STÅENDE OVATIONER!'); ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect((FW - textW(BIG, s)) / 2 - 6, 60, textW(BIG, s) + 12, 14); ctxText(ctx, BIG, s, (FW - textW(BIG, s)) >> 1, 63, '#ff8ac8'); }
  }
  function drawActor(ctx) {
    // strålkastaren
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(spotImg(), 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(ACTOR.x - 7, ACTOR.y - 1, 14, 3);
    const look = A.avatar?.look || RUT.look;
    let dir = 'down', frame = 0, dy = 0;
    if (pose) {
      const u = 1 - pose.t / 0.9;
      if (pose.id === 'buga') { dy = Math.round(Math.sin(u * Math.PI) * 5); frame = 0; }
      else if (pose.id === 'vinka') { frame = 11; }
      else if (pose.id === 'jubla') { frame = 10; dy = -Math.round(Math.abs(Math.sin(u * Math.PI * 2)) * 4); }
      else { dir = ['left', 'up', 'right', 'down'][Math.floor(t * 8) % 4]; frame = 1; }
    } else if (Math.sin(t * 2) > 0.92) frame = 4;
    drawPerson(ctx, ACTOR.x, ACTOR.y + dy, look, dir, frame);
    for (const s of splats) { ctx.fillStyle = `rgba(216,40,40,${Math.max(0, 1 - s.t / 1.6).toFixed(2)})`; ctx.fillRect(s.x - 3, s.y - 2, 6, 4); ctx.fillRect(s.x - 1, s.y - 4, 2, 2); ctx.fillRect(s.x - 5, s.y, 2, 2); ctx.fillRect(s.x + 3, s.y - 1, 2, 2); }
    for (const tm of tomater) { const u = tm.t / tm.dur, x = tm.fromX + (tm.toX - tm.fromX) * u, y = 206 + (tm.toY - 206) * u - Math.sin(u * Math.PI) * 40; ctx.fillStyle = '#d82828'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 4); ctx.fillStyle = '#3e7e2a'; ctx.fillRect(Math.round(x), Math.round(y) - 3, 1, 1); }
  }
  function drawRut(ctx) {
    drawPerson(ctx, RUT.x, RUT.y, RUT.look, 'right', cue ? 11 : 0);
    ctx.fillStyle = '#e8c050'; ctx.fillRect(RUT.x + 6, RUT.y - 24, 6, 4); ctx.fillStyle = '#1c1a20'; ctx.fillRect(RUT.x + 4, RUT.y - 23, 2, 2);   // megafonen
    if (!cue) return;
    const pz = POSER.find((q) => q.id === cue.pose), txt = cue.text, w = textW(SMALL, txt) + 22, x = RUT.x + 14, y = RUT.y - 60;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 18); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 16); ctx.fillRect(x + w, y + 1, 1, 16); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 18, w - 2, 1);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 2, y + 12, 2, 2); ctx.fillRect(x - 4, y + 14, 2, 2);
    pz.ikon.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'k') { ctx.fillStyle = '#1c1a20'; ctx.fillRect(x + 4 + i, y + 3 + j, 1, 1); } });
    ctxText(ctx, SMALL, txt, x + 15, y + 4, '#1c1a20');
    // tålamodet: grön → röd
    const k = Math.max(0, cue.t / cue.dur);
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 19, w, 3); ctx.fillStyle = k > 0.5 ? '#46a35a' : k > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(x, y + 19, Math.round(w * k), 3);
  }
  function drawButtons(ctx) {
    POSER.forEach((pz, i) => {
      const B = BTN(i), het = pose && pose.id === pz.id && pose.t > 0.5;
      ctx.fillStyle = het ? '#f0c030' : '#2a2436'; ctx.fillRect(B.x, B.y, B.w, B.h);
      ctx.fillStyle = het ? '#fff0a0' : '#e8c050'; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h);
      pz.ikon.forEach((r, j) => { for (let k = 0; k < 7; k++) if (r[k] === 'k') { ctx.fillStyle = het ? '#1c1a20' : '#f4f1ea'; ctx.fillRect(B.x + 8 + k * 2, B.y + 3 + j * 2, 2, 2); } });
      ctxText(ctx, BIG, pz.namn, B.x + 28, B.y + 6, het ? '#1c1a20' : '#f4f1ea');
      ctxText(ctx, SMALL, String(i + 1), B.x + B.w - 8, B.y + 2, het ? '#1c1a20' : '#8a8a92');
    });
    if (streak >= 2) { const s = $t`${streak} I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 124, '#ffd23f'); }
  }

  return {
    get worldX() { return ACTOR.x; }, get worldY() { return ACTOR.y; },
    update,
    down(x, y) {
      if (done) return;
      for (let i = 0; i < POSER.length; i++) { const B = BTN(i); if (x >= B.x - 1 && x <= B.x + B.w + 1 && y >= B.y - 1 && y <= B.y + B.h + 1) { press(POSER[i].id); return; } }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      const i = ['1', '2', '3', '4'].indexOf(k); if (i >= 0) press(POSER[i].id);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      drawRut(ctx);
      drawActor(ctx);
      drawAudience(ctx);
      drawButtons(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('TEATERN') });
      if (done) { ctx.fillStyle = 'rgba(120,20,30,.55)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, cue: cue ? { pose: cue.pose, t: +cue.t.toFixed(2) } : null }),
      cue: () => (cue ? cue.pose : null),
      press: (id) => { press(id); return { ...stats }; },
      spot: (i) => { const B = BTN(i); return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      force: (id) => { const pz = POSER.find((q) => q.id === id) || POSER[0]; cue = { pose: pz.id, text: pz.cues[0], t: cueDur(), dur: cueDur() }; return cue.pose; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
