// 🧸 GARAGELOPPISEN – lördagsjobbet på uppfarten vid Äppelvägen 9 i Villaområdet (Carl 2026-11-18: "jobb/minispel …
// garageloppis"). Familjen Rosén har burit ut allt ur garaget på bord: lampor, radioapparater, skridskor, böcker, nallar,
// vaser och en cykel – och grannarna strömmar till. Varje kund håller upp en sak och ger ett bud. Man ser sakens
// RIKTVÄRDE på prislappen och väljer: SÅLT (ta budet) eller PRUTA (be om mer). Prutar man höjer kunden budet – men för
// varje gång växer risken att hen tröttnar och går. Sålt till minst 80 % av riktvärdet = bra affär (rätt, lönen tickar);
// under 50 % = bortslumpat (avdrag); kund som går = osåld (missad). Fem bra affärer i rad = LOPPISKUNGEN (bonus).
import { drawPerson, makeLook } from '../core/people.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { paintLoppisBg, sakBild } from './loppis-art.js';
import { $t } from '../core/i18n.js';

const FW = 384, FH = 216;
export const SAKER = [
  { id: 'lampa', namn: $t('Golvlampa med fransar'), varde: 120, pal: { k: 0xf0c030, s: 0x8a6a40, l: 0xffe070 }, ikon: ['.kkkkk.', 'kkkkkkk', 'klkkkkk', '.kkkkk.', '...s...', '...s...', '..sss..'] },
  { id: 'radio', namn: $t('Gammal radio – fungerar!'), varde: 90, pal: { k: 0x8a5a30, s: 0x3a3a42, l: 0xd8d4cc }, ikon: ['kkkkkkk', 'kllllsk', 'klllksk', 'kllllsk', 'kkkkkkk', 'k.....k', '.......'] },
  { id: 'skridskor', namn: $t('Skridskor, strl 38'), varde: 150, pal: { k: 0xf4f1ea, s: 0x8a8a94, l: 0x3a7bd5 }, ikon: ['..kk...', '..kkk..', '..kkkk.', 'lkkkkkk', 'kkkkkkk', '.sssss.', '.......'] },
  { id: 'bocker', namn: $t('Tio deckare i kartong'), varde: 60, pal: { k: 0xd8343c, s: 0x3a7bd5, l: 0xf0c030 }, ikon: ['kkk.lll', 'kkk.lll', 'kkk.lll', 'sss.kkk', 'sss.kkk', 'sss.kkk', 'sss.kkk'] },
  { id: 'nalle', namn: $t('Nalle med ett öga'), varde: 40, pal: { k: 0xb88448, s: 0x1a1414, l: 0xd8a860 }, ikon: ['k.....k', 'kkkkkkk', 'kskkksk', 'kkkkkkk', '.kklkk.', 'kkklkkk', '.kk.kk.'] },
  { id: 'vas', namn: $t('Blå vas, farmors'), varde: 200, pal: { k: 0x2a5aa8, s: 0x1e4a90, l: 0x8ab4e8 }, ikon: ['..kkk..', '...k...', '..klk..', '.kkllk.', '.kkklk.', '.kkkkk.', '..sss..'] },
  { id: 'cykel', namn: $t('Barncykel med stödhjul'), varde: 350, pal: { k: 0xd8343c, s: 0x1a1414, l: 0xf4f1ea }, ikon: ['....kk.', '...kk..', 'ss.kkss', 'sskkkss', 'ss.k.ss', 'ss...ss', '.......'] },
  { id: 'tavla', namn: $t('Tavla: älg i solnedgång'), varde: 80, pal: { k: 0x8a6a40, s: 0xf07e24, l: 0x3a2a1a }, ikon: ['kkkkkkk', 'ksssssk', 'ksslssk', 'ksllssk', 'klllllk', 'kkkkkkk', '.......'] },
];
const PLATS = { x: 150, y: 112 };
const BORD = [{ x: 14, y: 130, w: 110 }, { x: 250, y: 130, w: 120 }];   // borden (vänster med duk, höger tapetbord)
const KNAPP = { salt: { x: 60, y: 184, w: 120, h: 22 }, pruta: { x: 204, y: 184, w: 120, h: 22 } };

export function makeJobbLoppis(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false;
  let seed = ((g?.day || 1) * 6151 + 4711) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const wage = 13;
  let kund = null, streak = 0, nextT = 1.4, auto = true, salda = [], kassa = 0;
  const patience = () => Math.max(5, 9 / (P.pace || 1));
  const gap = () => (1.4 + rnd() * 1.2) / (P.pace || 1);
  function nyKund(sakId = null, andel = null) {
    if (kund) return false;
    const sak = SAKER.find((s) => s.id === sakId) || SAKER[(rnd() * SAKER.length) | 0];
    const a = andel ?? (0.4 + rnd() * 0.5);
    kund = { look: { ...makeLook(), kid: rnd() < 0.2 }, sak, bud: Math.max(5, Math.round(sak.varde * a / 5) * 5), prut: 0, risk: 0.2, t: patience(), dur: patience(), st: 'in', k: 0, text: null, textT: 0 };
    play('click');
    return true;
  }
  function avsluta(st) {
    const K = kund; K.st = st; K.k = 1.3;
    if (st === 'salt') {
      const andel = K.bud / K.sak.varde; kassa += K.bud; salda.push(K.sak.id);
      if (andel >= 0.8) { stats.ok++; streak++; pops.add(PLATS.x, 56, $t`SÅLD FÖR ${K.bud} KR!`, '#8ae08a'); pops.add(PLATS.x, 68, `+${wage} kr`, '#ffd23f'); play('ok'); if (streak % 5 === 0) { stats.boxes++; pops.add(FW / 2, 36, $t('LOPPISKUNGEN!'), '#ffd23f'); play('fanfare'); } }
      else if (andel >= 0.5) { streak = 0; pops.add(PLATS.x, 56, $t`SÅLD FÖR ${K.bud} KR – SÅDÄR.`, '#f4f1ea'); play('click'); }
      else { stats.fel++; streak = 0; pops.add(PLATS.x, 56, $t('BORTSLUMPAT!'), '#ff6a6a'); play('miss'); }
    } else { stats.miss++; streak = 0; pops.add(PLATS.x, 56, $t('GICK UTAN ATT KÖPA …'), '#ff6a6a'); play('miss'); }
  }
  function salt() { if (done || !kund || kund.st !== 'vantar') return null; avsluta('salt'); return 'salt'; }
  function pruta() {
    if (done || !kund || kund.st !== 'vantar') return null;
    const K = kund; K.prut++;
    if (rnd() < K.risk) { avsluta('gick'); return 'gick'; }
    K.bud = Math.min(K.sak.varde * 1.1, Math.round(K.bud * (1.15 + rnd() * 0.15) / 5) * 5); K.risk += 0.25; K.t = Math.max(K.t, 2.5);
    K.text = [$t('Hm … okej då.'), $t('Du är hård!'), $t('Sista budet.')][Math.min(2, K.prut - 1)]; K.textT = 1.6; play('click');
    return 'hojde';
  }
  function update(dt) {
    pops.update(dt);
    if (kund) {
      const K = kund;
      if (K.textT > 0) { K.textT -= dt; if (K.textT <= 0) K.text = null; }
      if (K.st === 'in') { K.k += dt * 2; if (K.k >= 1) { K.k = 1; K.st = 'vantar'; } }
      else if (K.st === 'salt' || K.st === 'gick') { K.k -= dt; if (K.k <= 0) { kund = null; nextT = gap(); } }
      else if (K.st === 'vantar' && !done) { K.t -= dt; if (K.t <= 0) avsluta('gick'); }
    }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (t >= DUR) { done = true; play('fanfare'); return; }
    if (auto && !kund && (nextT -= dt) <= 0) nyKund();
  }

  // ---------- bilden ----------
  // bakgrunden (huset, garaget, uppfarten, borden) och sakerna målas i loppis-art.js
  let BG = null;
  function paintBg() {
    if (BG) return BG;
    BG = paintLoppisBg({ FW, FH, skylt: $t('GARAGELOPPIS'), BORD });
    return BG;
  }
  const sak = (ctx, s, x, y) => { const b = sakBild(s.id); ctx.drawImage(b.img, x - b.ax, y - b.ay); };
  function drawBord(ctx) {
    SAKER.forEach((s, i) => {
      if (salda.includes(s.id) && (!kund || kund.sak.id !== s.id)) return;
      const bx = i < 4 ? 20 + i * 26 : 256 + (i - 4) * 28;
      ctx.fillStyle = 'rgba(10,12,24,0.3)'; ctx.fillRect(bx, 127, 14, 1); ctx.fillStyle = 'rgba(10,12,24,0.15)'; ctx.fillRect(bx + 2, 128, 10, 1);   // markskuggan på bordet
      sak(ctx, s, bx, 112);
    });
    const k = $t`KASSAN ${kassa} KR`; ctxText(ctx, SMALL, k, 8, 164, '#ffd23f');
  }
  function drawKund(ctx) {
    if (!kund) return;
    const K = kund, dy = K.st === 'in' ? Math.round((1 - K.k) * 40) : (K.st === 'gick' ? Math.round((1.3 - K.k) * 30) : 0);
    drawPerson(ctx, PLATS.x, PLATS.y - dy, K.look, 'down', K.st === 'salt' ? 10 : K.st === 'gick' ? 4 : 9);
    sak(ctx, K.sak, PLATS.x + 8, PLATS.y - dy - 26);   // saken i handen
    if (K.st !== 'vantar') return;
    // prislappen med riktvärdet (till vänster) och budet i bubblan (till höger)
    // (lappen är så bred som den längsta raden, och står kvar inom bilden)
    const r = $t`RIKTVÄRDE ${K.sak.varde} KR`, rw = Math.max(textW(SMALL, r), textW(SMALL, K.sak.namn)) + 10, rx = Math.max(4, PLATS.x - 60 - rw), ry = PLATS.y - 52;
    ctx.fillStyle = '#ffe070'; ctx.fillRect(rx, ry, rw, 20); ctx.fillStyle = '#fff4b0'; ctx.fillRect(rx, ry, rw, 1); ctx.fillRect(rx, ry, 1, 20);
    ctx.fillStyle = '#c8a030'; ctx.fillRect(rx, ry + 19, rw, 1); ctx.fillRect(rx + rw - 1, ry, 1, 20);
    ctx.fillStyle = '#6a4a10'; ctx.fillRect(rx, ry + 20, rw, 1); ctx.fillRect(rx + rw, ry + 1, 1, 20); ctx.fillStyle = 'rgba(10,12,24,0.25)'; ctx.fillRect(rx + 1, ry + 21, rw, 1);
    ctxText(ctx, SMALL, K.sak.namn, rx + 5, ry + 3, '#5a3a20'); ctxText(ctx, SMALL, r, rx + 5, ry + 12, '#1c1a20');
    const b = K.text || $t`Jag ger ${K.bud} kr!`, w = textW(SMALL, b) + 10, x = PLATS.x + 24, y = PLATS.y - 62;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x, y, w, 12); ctx.fillStyle = '#1c1a20'; ctx.fillRect(x - 1, y + 1, 1, 10); ctx.fillRect(x + w, y + 1, 1, 10); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + 12, w - 2, 1);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x - 2, y + 8, 2, 2); ctx.fillRect(x - 4, y + 10, 2, 2);
    ctxText(ctx, SMALL, b, x + 5, y + 3, '#1c1a20');
    const bud = $t`BUD ${K.bud} KR · ${Math.round(K.bud / K.sak.varde * 100)} %`, risk = K.prut > 0 ? $t`RISK ${Math.round(K.risk * 100)} %` : '';
    const pw = Math.max(textW(BIG, bud), risk ? 66 + textW(SMALL, risk) : 60) + 8;
    ctx.fillStyle = 'rgba(20,18,26,0.78)'; ctx.fillRect(x - 4, y + 13, pw, 24);   // mörk platta så att budet syns mot garaget
    ctxText(ctx, BIG, bud, PLATS.x + 24, y + 16, K.bud / K.sak.varde >= 0.8 ? '#8ae08a' : K.bud / K.sak.varde >= 0.5 ? '#ffd23f' : '#ff8a8a');
    const kk = Math.max(0, K.t / K.dur); ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 30, 60, 3); ctx.fillStyle = kk > 0.5 ? '#46a35a' : kk > 0.25 ? '#f0c030' : '#e04848'; ctx.fillRect(x, y + 30, Math.round(60 * kk), 3);
    if (risk) { ctxText(ctx, SMALL, risk, x + 66, y + 28, '#ff8a8a'); }
  }
  function drawKnappar(ctx) {
    const rita = (B, txt, nr, c, aktiv) => { ctx.fillStyle = aktiv ? '#2a2436' : '#1e1a26'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = aktiv ? c : '#3a3a42'; ctx.fillRect(B.x, B.y, B.w, 1); ctx.fillRect(B.x, B.y + B.h - 1, B.w, 1); ctx.fillRect(B.x, B.y, 1, B.h); ctx.fillRect(B.x + B.w - 1, B.y, 1, B.h); ctxText(ctx, BIG, txt, B.x + 12, B.y + 7, aktiv ? '#f4f1ea' : '#6a6a72'); ctxText(ctx, SMALL, nr, B.x + B.w - 8, B.y + 3, '#8a8a92'); };
    const aktiv = !!kund && kund.st === 'vantar';
    rita(KNAPP.salt, $t('SÅLT!'), '1', '#46a35a', aktiv); rita(KNAPP.pruta, $t('PRUTA'), '2', '#f0c030', aktiv);
    if (streak >= 2) { const s = $t`${streak} BRA AFFÄRER I RAD`; ctxText(ctx, SMALL, s, FW - textW(SMALL, s) - 8, 164, '#ffd23f'); }
    const h = $t('MINST 80 % AV RIKTVÄRDET = BRA AFFÄR · UNDER 50 % = BORTSLUMPAT'); ctxText(ctx, SMALL, h, (FW - textW(SMALL, h)) >> 1, 178, '#8a8a92');
  }
  function drawJag(ctx) {
    const look = A.avatar?.look || makeLook();
    drawPerson(ctx, 226, 168, look, 'up', kund && kund.st === 'vantar' ? 0 : 4);
  }

  return {
    get worldX() { return 226; }, get worldY() { return 168; },
    update,
    down(x, y) {
      if (done) return;
      if (x >= KNAPP.salt.x && x <= KNAPP.salt.x + KNAPP.salt.w && y >= KNAPP.salt.y - 2 && y <= KNAPP.salt.y + KNAPP.salt.h + 2) { salt(); return; }
      if (x >= KNAPP.pruta.x && x <= KNAPP.pruta.x + KNAPP.pruta.w && y >= KNAPP.pruta.y - 2 && y <= KNAPP.pruta.y + KNAPP.pruta.h + 2) { pruta(); return; }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (k === '1' || k === ' ' || k === 'Enter') salt(); else if (k === '2') pruta();
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(paintBg(), 0, 0);
      drawBord(ctx);
      drawKund(ctx);
      drawJag(ctx);
      drawKnappar(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('GARAGELOPPISEN') });
      if (done) { ctx.fillStyle = 'rgba(200,120,60,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, kassa, kund: kund ? { sak: kund.sak.id, varde: kund.sak.varde, bud: kund.bud, prut: kund.prut, risk: +kund.risk.toFixed(2), st: kund.st, t: +kund.t.toFixed(1) } : null }),
      force: (sakId, andel) => { if (kund) kund = null; nyKund(sakId, andel); if (kund) { kund.st = 'vantar'; kund.k = 1; } return kund ? { sak: kund.sak.id, bud: kund.bud } : null; },
      auto: (on) => { auto = !!on; },
      salt: () => salt(),
      pruta: () => pruta(),
      risk: (r) => { if (kund) kund.risk = r; },
      knapp: (id) => { const B = KNAPP[id]; return { x: B.x + (B.w >> 1), y: B.y + (B.h >> 1) }; },
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
