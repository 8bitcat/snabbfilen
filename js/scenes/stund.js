// 💛 EN STUND IHOP (docs/INVANARE.md): scenen som spelas upp när man gör något med en invånare.
//   A.go('stund', { id, akt, res, tillbaka })   akt = bank | fika | middag | bio | hemma | klubb, res.v = van | nara | par
// Allt är redan bokfört (stunder, pengar, tid) i js/core/folkapp.js gorIhop. Scenen är 12–18 sekunder: några korta
// repliker, en sak man kan trycka på hela tiden (kasta bröd, skåla, byta danssteg …) och «KLAR» som hoppar vidare.
// Sedan går man tillbaka dit man var och stundKlar(A, id, res) säger hur det gick.
// Kameran är närmare än i andra scener: korn = A.pxs × 1,5 avrundat till hela skärmpixlar, så allt är lika skarpt.
// Bilden följer A.W × A.H och den del av duken som syns (A.view.safe) – bakgrunderna är större än skärmen.
// Grafiken: js/scenes/stund-art.js.   Test: tools/stund-test.mjs (_debug).
import { drawPerson, makeLookRich } from '../core/people.js';
import { SMALL, ctxText, textW, hash } from '../core/floor-pix.js';
import { play, toner } from '../core/sound.js';
import { invanare } from '../data/invanare.js';
import { stundKlar } from '../core/folkapp.js';
import { $t } from '../core/i18n.js';
import { krusningar } from '../arenan/simhall-vatten.js';
import { sken } from './hotell-art.js';
import { kulaBilder } from './klubb-art.js';
import { sayBubble } from './walkable.js';
import * as ART from './stund-art.js';

const { R, MX, hjarta } = ART;
const seeded = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const GAST = Array.from({ length: 26 }, (_, i) => makeLookRich(seeded('stundgast' + i)));

// replikerna: [vem, vad] – 'n' = invånaren, 'j' = man själv. Inga köp, ingen alkohol, inget om kön.
const MANUS = {
  bank: {
    van: [['n', $t('Titta, änderna kommer!')], ['j', $t('De är hungriga i dag.')], ['n', $t('Den lilla är snabbast.')], ['j', $t('Bra jobbat, lillen!')]],
    nara: [['n', $t('Får jag berätta en hemlighet?')], ['j', $t('Självklart. Jag säger inget.')], ['n', $t('Jag sjunger för änderna när ingen hör.')], ['j', $t('Haha! Det vill jag höra!')]],
    par: [['n', $t('Vilken fin himmel.')], ['j', $t('Den är finast med dig.')], ['n', $t('Din hand är varm.')], ['j', $t('Vi sitter kvar en stund till.')]],
  },
  fika: {
    van: [['n', $t('Mm, vad gott det luktar här.')], ['j', $t('Hur har din dag varit?')], ['n', $t('Bra! Och nu är den ännu bättre.')], ['j', $t('Skål i koppen!')]],
    nara: [['n', $t('Ska vi dela på den här?')], ['j', $t('Ja! Jag tar jordgubben.')], ['n', $t('Hallå! Den ville jag ha!')], ['j', $t('Okej, du får den.')]],
    par: [['n', $t('Titta, ett hjärta i skummet!')], ['j', $t('Det är till dig.')], ['n', $t('En kopp och två sugrör. Perfekt.')], ['j', $t('Du har skum på näsan.')]],
  },
  middag: {
    van: [['n', $t('Vad mätt jag blev!')], ['j', $t('Jag med. Ska vi dela notan?')], ['n', $t('Ja, hälften var.')], ['j', $t('Det här gör vi om!')]],
    nara: [['n', $t('Skål för oss!')], ['j', $t('Skål! Vilken god saft.')], ['n', $t('Du är en riktigt bra vän.')], ['j', $t('Detsamma!')]],
    par: [['n', $t('Så fint med ljus och blommor.')], ['j', $t('Jag valde rosorna till dig.')], ['n', $t('Nu blir jag alldeles varm.')], ['j', $t('Du är finare än ljusen.')]],
  },
  bio: {
    van: [['n', $t('Nu börjar den!')], ['j', $t('Vill du ha popcorn?')], ['n', $t('Ja tack! Titta, vilken fin båt.')], ['j', $t('Hoppas att den hittar hem.')]],
    nara: [['n', $t('Haha! Såg du katten?')], ['j', $t('Den ramlade i vattnet!')], ['n', $t('Sluta, jag får ont i magen!')], ['j', $t('Hahaha!')]],
    par: [['n', $t('Får jag luta mig mot dig?')], ['j', $t('Ja, kom här.')], ['n', $t('Nu är det mysigt.')], ['j', $t('Jag tittar mest på dig.')]],
  },
  hemma: {
    van: [['n', $t('Jag tar den blå bilen!')], ['j', $t('Se upp, jag kör om!')], ['n', $t('Nej! En banan!')], ['j', $t('En gång till?')]],
    nara: [['n', $t('Kan du hacka morötterna?')], ['j', $t('Redan klart, kocken!')], ['n', $t('Smaka! Mer salt?')], ['j', $t('Den är perfekt.')]],
    par: [['n', $t('Hör du regnet?')], ['j', $t('Ja. Skönt att vara inne.')], ['n', $t('Filten räcker till oss båda.')], ['j', $t('Vi stannar här hela kvällen.')]],
  },
  klubb: {
    van: [['n', $t('Jag älskar den här låten!')], ['j', $t('Kolla in mitt danssteg!')], ['n', $t('Wow! Lär mig det!')], ['j', $t('Upp med händerna!')]],
    nara: [['n', $t('Ta min hand!')], ['j', $t('Nu snurrar vi!')], ['n', $t('Vi är bäst på golvet!')], ['j', $t('Ett varv till!')]],
    par: [['n', $t('En lugn låt. Ska vi dansa?')], ['j', $t('Gärna.')], ['n', $t('Jag vill att låten aldrig tar slut.')], ['j', $t('Jag med.')]],
  },
};
const KNAPP = {
  bank: { van: $t('KASTA BRÖD'), nara: $t('KASTA EN STEN'), par: $t('KRAMA HANDEN') },
  fika: { van: $t('DRICK'), nara: $t('TA EN TUGGA'), par: $t('DRICK IHOP') },
  middag: { van: $t('LÄGG PENGAR'), nara: $t('SKÅLA'), par: $t('LE') },
  bio: { van: $t('TA POPCORN'), nara: $t('SKRATTA'), par: $t('MYS') },
  hemma: { van: $t('GASA'), nara: $t('RÖR I GRYTAN'), par: $t('DRA UPP FILTEN') },
  klubb: { van: $t('BYT DANSSTEG'), nara: $t('SNURRA'), par: $t('SNURRA SAKTA') },
};
const START = 0.8, PER = 3.2, SLUT = 0.9;

export function makeStund(A, opts = {}) {
  const g = A.game, { id, res = {} } = opts, q = invanare(id);
  const akt = MANUS[opts.akt] ? opts.akt : 'bank', v = MANUS[akt][res.v] && !(q?.barn && res.v === 'par') ? res.v : 'van';
  const plats = A.cityPos ? [...A.cityPos] : null;                          // (så att man står kvar där man var i staden)
  const N = q?.look || {}, J = () => A.avatar?.look || {}, rader = MANUS[akt][v];
  const TOT = START + rader.length * PER + SLUT;
  const timme = (g?.min ?? 720) / 60;
  const natt = timme >= 21 || timme < 5, kvall = !natt && (timme >= 17.5 || timme < 7);
  const tid = natt ? 'natt' : kvall || (v === 'par' && akt === 'bank') ? 'kvall' : 'dag';   // handen i handen är alltid i solnedgången
  let t = 0, klar = false, gjort = 0, gjortT = -9, slag = -1, steg = 0, snurrT = -9;
  const flyg = [], hjartan = [], ringar = [];                                    // bröd, popcorn och mynt i luften · hjärtan · ringar på vattnet
  const ankor = [{ typ: 'a', x: 176, y: 186 }, { typ: 'h', x: 262, y: 192 }, { typ: 'u', x: 274, y: 195, f: 1 }, { typ: 'u', x: 281, y: 198, f: 1 }, { typ: 'u', x: 288, y: 196, f: 1 }].map((a) => ({ ...a, mx: a.x, my: a.y, vand: false }));
  const brod = [];
  const sedan = () => t - gjortT;

  // ---------- tillbaka ----------
  function slut() {
    if (klar) return; klar = true;
    const mal = opts.tillbaka === 'room' ? 'room' : opts.tillbaka && opts.tillbaka !== 'stund' && A.hasScene?.(opts.tillbaka) ? opts.tillbaka : 'city';
    if (plats) A.cityPos = plats;
    A.go(mal); if (q) stundKlar(A, id, res);
  }

  // ---------- det man kan trycka på ----------
  const kasta = (x0, y0, x1, y1, tt, typ, vid) => flyg.push({ x0, y0, x1, y1, t0: t, tt, typ, vid });
  const hj = (x, y, n = 3) => { for (let k = 0; k < n; k++) hjartan.push({ x: x + (k - (n - 1) / 2) * 9, y: y - (k % 2) * 4, t0: t + k * 0.12, c: ['#e8446a', '#ff7a9a', '#f0a040'][k % 3] }); };
  function gor() {
    if (klar || t < 0.35 || sedan() < 0.45) return false;
    gjort++; gjortT = t;
    if (akt === 'bank') {
      if (v === 'par') { hj(MX, 122, 3); toner([[659, 0, 0.18], [880, 0.12, 0.3]], { type: 'sine', vol: 0.08 }); return true; }
      const x1 = MX - 34 + hash(gjort, 1, 7) * 72, y1 = 184 + hash(gjort, 2, 7) * 9;
      if (v === 'van') { play('shake'); for (let k = 0; k < 3; k++) kasta(MX - 20, 126, x1 + k * 5 - 5, y1 + (k % 2) * 3, 0.55 + k * 0.05, 'brod', k === 0 ? () => { brod.push({ x: x1, y: y1, t0: t }); ringar.push({ x: x1, y: y1, t0: t }); play('pop'); ankor.forEach((a, i) => { a.mx = x1 + (i - 2) * 13; a.my = Math.max(182, Math.min(200, y1 + (i % 3) * 5 - 3)); }); } : null); }
      else kasta(MX - 20, 126, x1, y1, 0.5, 'sten', () => { ringar.push({ x: x1, y: y1, t0: t }); play('splash'); kasta(x1, y1, x1 + 14, y1 + 3, 0.28, 'sten', () => ringar.push({ x: x1 + 14, y: y1 + 3, t0: t })); });
    } else if (akt === 'fika') { play('pop'); if (v === 'par') hj(MX, 116, 2); }
    else if (akt === 'middag') {
      if (v === 'van') { play('coin'); for (let k = 0; k < 2; k++) { kasta(MX - 20, 130, MX - 3 + k * 3, 141, 0.4 + k * 0.1, 'mynt'); kasta(MX + 20, 130, MX + 3 - k * 3, 142, 0.5 + k * 0.1, 'mynt'); } }
      else if (v === 'nara') { play('ding'); toner([[1568, 0.22, 0.07], [2093, 0.27, 0.16]], { type: 'sine', vol: 0.07 }); }
      else { hj(MX, 108, 3); toner([[523, 0, 0.2], [659, 0.14, 0.2], [784, 0.28, 0.35]], { type: 'sine', vol: 0.07 }); }
    } else if (akt === 'bio') {
      if (v === 'par') { hj(MX, 118, 2); toner([[587, 0, 0.2], [740, 0.14, 0.3]], { type: 'sine', vol: 0.07 }); }
      else { play(v === 'van' ? 'shake' : 'boing'); for (let k = 0; k < (v === 'van' ? 4 : 7); k++) kasta(MX, 142, MX + (hash(gjort, k, 8) - 0.5) * 60, 168 + hash(gjort, k, 9) * 8, 0.6 + k * 0.06, 'pop'); }
    } else if (akt === 'hemma') { if (v === 'van') { play('tv'); steg++; } else if (v === 'nara') play('sizzle'); else { play('slide'); hj(MX, 112, 2); } }
    else { steg++; snurrT = t; play(v === 'par' ? 'pling' : 'ok'); if (v === 'par') hj(360, 98, 3); }
    return true;
  }

  // ---------- utsnittet ----------
  const vy = () => {
    const S = A.pxs + Math.max(1, Math.round(A.pxs / 2)), k = A.pxs / S, s = A.view?.safe || { x0: 0, y0: 0, x1: A.W, y1: A.H };
    const klubb = akt === 'klubb', bw = klubb ? ART.KLUBB.W : ART.BW, fx = klubb ? 360 : MX, fy = klubb ? 126 : akt === 'bank' ? 151 : 141;
    const w = A.W * k, h = A.H * k, sh = (s.y1 - s.y0) * k;
    const x = Math.max(0, Math.min(Math.floor(bw - w), Math.round(fx - (s.x0 + s.x1) / 2 * k)));
    const y = Math.max(0, Math.min(Math.floor(ART.BH - h), Math.round(fy - s.y0 * k - sh * 0.6)));
    return { S, k, x, y, w: Math.ceil(w), h: Math.ceil(h), x0: Math.ceil(x + s.x0 * k), x1: Math.floor(x + s.x1 * k), y0: Math.ceil(y + s.y0 * k), y1: Math.floor(y + s.y1 * k) };
  };
  const knappar = (V) => {
    const kt = KNAPP[akt][v], kw = Math.max(64, textW(SMALL, kt) + 18), rt = $t('KLAR'), rw = textW(SMALL, rt) + 20, mx = (V.x0 + V.x1) >> 1;
    return { gor: { x: mx - (kw >> 1), y: V.y1 - 20, w: kw, h: 15, s: kt }, klar: { x: V.x1 - rw - 5, y: V.y0 + 5, w: rw, h: 14, s: rt } };
  };
  function knapp(ctx, b, guld) {
    const p = guld && sedan() < 0.14 ? 1 : 0, y = b.y + p;
    R(ctx, '#17151a', b.x - 1, y - 1, b.w + 2, b.h + 2 - p); R(ctx, guld ? '#f0b429' : '#f4f1ea', b.x, y, b.w, b.h - p); R(ctx, guld ? '#ffe28a' : '#ffffff', b.x, y, b.w, 1); R(ctx, guld ? '#a86a10' : '#b8b0a4', b.x, y + b.h - 2 - p, b.w, 2);
    const w = textW(SMALL, b.s); ctxText(ctx, SMALL, b.s, b.x + ((b.w - w - (guld ? 0 : 7)) >> 1), y + 4, '#17151a');
    if (!guld) for (let k = 0; k < 3; k++) { R(ctx, '#17151a', b.x + b.w - 10 + k, y + 4 + k, 1, 1); R(ctx, '#17151a', b.x + b.w - 10 + k, y + 8 - k, 1, 1); }
  }

  // ---------- vem som pratar ----------
  const nu = () => { const i = Math.floor((t - START) / PER); return i >= 0 && i < rader.length && (t - START) % PER < PER - 0.35 ? { i, vem: rader[i][0], s: rader[i][1], u: (t - START) % PER } : null; };
  const nick = (vem) => { const p = nu(); return p && p.vem === vem && p.u < 1.6 && Math.floor(p.u * 7) % 2 ? -1 : 0; };
  let mun = { j: [MX - 11, 110], n: [MX + 11, 110] };                          // var bubblorna sitter (sätts när figurerna ritas)
  const topp = (vem, x, y, sitt) => { mun[vem] = [x, y - ART.huvudTopp(vem === 'n' ? N : J(), sitt) - 5]; };

  // ================= platserna =================
  function ritaBank(ctx, V) {
    ctx.drawImage(ART.parkBg(tid), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    krusningar(ctx, V.x, ART.STRAND + 6, V.x + V.w, Math.min(ART.BH - 1, V.y + V.h), t, { tat: 420, seed: 1820 });
    if (tid !== 'dag') { ctx.fillStyle = tid === 'natt' ? 'rgba(14,16,58,.42)' : 'rgba(190,70,60,.2)'; ctx.fillRect(V.x, ART.STRAND + 3, V.w, 90); }
    const LJ = tid === 'kvall' ? ['#ffe0a0', '#ffb070'] : ['#e8ecf8', '#98a8d8'];
    if (tid !== 'dag') for (let j = 0; j < 22; j++) { const b = 4 + j * 0.8 * (0.6 + hash(j, Math.floor(t * 3), 31)), a = ART.SOL.x + Math.sin(t * 1.5 + j * 1.3) * 4; if (hash(j, Math.floor(t * 2), 32) > 0.25) R(ctx, LJ[j % 2], a - b / 2, ART.STRAND + 6 + j * 3, b, 1); }
    for (const r of ringar) { const u = (t - r.t0) / 1.4; if (u > 1) continue; for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; if (hash(k, r.t0 * 10 | 0, 33) > u * 0.8) R(ctx, '#e8f6fc', r.x + Math.cos(a) * (3 + u * 15), r.y + 1 + Math.sin(a) * (1 + u * 5), 2, 1); } }
    for (const b of brod) { R(ctx, '#f4dca0', b.x, b.y, 2, 1); R(ctx, '#f4dca0', b.x + 5, b.y + 2, 2, 1); R(ctx, '#e0b868', b.x - 4, b.y + 1, 2, 1); }
    for (const a of [...ankor].sort((p, r) => p.y - r.y)) ART.anka(ctx, a.typ, a.x, a.y, a.vand, t);
    const d = v === 'van' ? 12 : v === 'nara' ? 8 : 7, y = 152, kast = sedan() < 0.35 && v !== 'par', viska = v === 'nara' && nu()?.vem === 'n';
    ART.figur(ctx, MX - d, y, J(), { kf: kast ? 11 : 5, hd: kast ? null : 'right', hy: nick('j'), hx: v === 'par' ? 1 : 0 });
    ART.figur(ctx, MX + d, y, N, { kf: 5, hd: v === 'par' && t % 7 > 5 ? 'down' : 'left', hy: nick('n') + (v === 'par' && t > 7 ? 1 : 0), hx: v === 'par' ? (t > 7 ? -2 : -1) : viska ? -3 : 0 });
    topp('j', MX - d, y, 1); topp('n', MX + d, y, 1);
    if (v === 'van') { const X = MX - 1, Y = 142; R(ctx, '#5a3a1c', X - 4, Y - 8, 9, 9); R(ctx, '#d8b078', X - 3, Y - 7, 7, 8); R(ctx, '#f0d0a0', X - 3, Y - 7, 2, 8); R(ctx, '#b88a50', X + 3, Y - 6, 1, 7); R(ctx, '#f4dca0', X - 2, Y - 10, 5, 3); R(ctx, '#c88a40', X - 2, Y - 11, 5, 1); }
    if (viska) { const X = MX + d - 8, Y = y - (N.kid ? 17 : 24); R(ctx, N.skin || '#eec3a0', X - 1, Y, 3, 4); R(ctx, '#5a3040', X - 1, Y + 4, 3, 1); for (let k = 0; k < 3; k++) if (Math.floor(t * 4) % 4 > k) R(ctx, '#fff8ec', X - 1 - k * 2, Y - 3 - k, 1, 1); }
    if (v === 'par') { const Y = y - 11, p = sedan() < 0.4 ? 1 : 0; R(ctx, '#4a2030', MX - 4, Y - 1 - p, 8, 5); R(ctx, J().skin || '#eec3a0', MX - 3, Y - p, 3, 3); R(ctx, N.skin || '#eec3a0', MX, Y - p, 3, 3); R(ctx, '#fff0e0', MX - 3, Y - p, 2, 1); }
    if (tid === 'natt') { sken(ctx, 188, 112, 44, 0xffd890, 0.16); for (let k = 0; k < 7; k++) if (Math.sin(t * 1.7 + k * 2) > 0) R(ctx, '#e8ff9a', 130 + k * 28 + Math.sin(t * 0.6 + k) * 9, 124 + Math.cos(t * 0.8 + k * 3) * 14, 1, 1); }
  }
  function ritaFika(ctx, V) {
    ctx.drawImage(ART.fikaBg(tid), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    for (const [x, i] of [[96, 3], [344, 8]]) { ART.stol(ctx, x - 25, 173, false); ART.stol(ctx, x + 25, 173, true); ART.sidosits(ctx, x - 24, 173, GAST[i], 'right', t % 5 > 4 ? 6 : 5); ART.sidosits(ctx, x + 24, 173, GAST[i + 1], 'left', t % 6 > 5 ? 6 : 5); }
    const d = v === 'par' ? 12 : 15, y = 151, by = 147, dr = sedan() < 0.9, lut = v === 'par' && dr;
    const smuttar = v === 'van' && (t % 6.4 > 5.4);
    ART.figur(ctx, MX - d, y, J(), { kf: dr && v !== 'par' ? 6 : 5, hd: dr && v !== 'par' ? null : 'right', hx: lut ? 2 : 0, hy: nick('j') + (lut ? 2 : 0), skugga: false });
    ART.figur(ctx, MX + d, y, N, { kf: smuttar || (v === 'nara' && sedan() > 0.5 && sedan() < 1.3) ? 6 : 5, hd: 'left', hx: lut ? -2 : 0, hy: nick('n') + (lut ? 2 : 0), skugga: false });
    topp('j', MX - d, y, 1); topp('n', MX + d, y, 1);
    ART.kafebord(ctx, MX, by);
    const anga = (x, yy) => { for (let k = 0; k < 3; k++) { const u = (t * 0.45 + k / 3) % 1; if (u < 0.85) R(ctx, u < 0.5 ? '#fff8ec' : '#e4dcd0', x + Math.round(Math.sin(t * 2 + k * 2.1) * 2), yy - u * 13, 1, 2); } };
    if (v === 'van') {
      if (dr) ART.kopp(ctx, MX - d + 1, y - (J().kid ? 12 : 19), 0xd87858); else { ART.kopp(ctx, MX - 13, by + 1, 0xd87858); anga(MX - 13, by - 8); }
      if (smuttar) ART.kopp(ctx, MX + d, y - (N.kid ? 12 : 19), 0x5a9a8c); else { ART.kopp(ctx, MX + 13, by + 1, 0x5a9a8c); anga(MX + 13, by - 8); }
      R(ctx, '#a8a4a8', MX - 5, by + 4, 11, 1); R(ctx, '#f4f1ea', MX - 6, by + 2, 13, 2); R(ctx, '#b87838', MX - 3, by - 2, 7, 4); R(ctx, '#e8b060', MX - 3, by - 2, 7, 1); R(ctx, '#fff6e0', MX - 1, by - 1, 1, 1); R(ctx, '#fff6e0', MX + 2, by - 1, 1, 1);
    } else if (v === 'nara') {
      ART.tarta(ctx, MX, by + 2, Math.max(0, 5 - gjort - Math.floor(t / 5)));
      const u = sedan() < 0.5 ? 1 - sedan() * 2 : 0;
      for (const [s, x] of [[1, MX - 13 + u * 5], [-1, MX + 13]]) for (let k = 0; k < 6; k++) { R(ctx, '#5a606c', x + s * k * 0.8, by + 3 - k * 0.7 + 1, 1, 1); R(ctx, '#e8ecf4', x + s * k * 0.8, by + 3 - k * 0.7, 1, 1); }
      ART.kopp(ctx, MX - 20, by + 1, 0xd87858); ART.kopp(ctx, MX + 19, by + 1, 0x5a9a8c);
    } else { ART.storKopp(ctx, MX, by + 4); if (lut) for (let k = 0; k < 4; k++) R(ctx, '#fff8ec', MX - 7 + k * 4, by - 13 - ((t * 14 + k * 3) % 5), 1, 1); }
    ART.lampa(ctx, 190, 46); ART.lampa(ctx, 250, 46);
    if (tid !== 'dag') { sken(ctx, MX, 128, 62, 0xffb868, 0.13); sken(ctx, 190, 48, 18, 0xffd890, 0.3); sken(ctx, 250, 48, 18, 0xffd890, 0.3); }
  }
  function ritaMiddag(ctx, V) {
    ctx.drawImage(ART.middagBg(tid), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    for (const x of [148, 292]) { ART.vagglampa(ctx, x, 60); sken(ctx, x, 56, 26, 0xffc070, 0.22 + Math.sin(t * 5 + x) * 0.01); }
    // två andra sällskap längre bort
    for (const [x, i] of [[104, 12], [340, 14]]) { ART.stol(ctx, x - 25, 148, false); ART.stol(ctx, x + 25, 148, true); ART.sidosits(ctx, x - 24, 148, GAST[i], 'right', t % 5 > 4 ? 6 : 5); ART.sidosits(ctx, x + 24, 148, GAST[i + 1], 'left', t % 6 > 5 ? 6 : 5); ART.dukbord(ctx, x, 131); ART.ratt(ctx, x - 11, 131, 1); ART.ratt(ctx, x + 11, 131, 0); ART.glas(ctx, x, 131, '#ff8a5a'); }
    const y = 159, by = 141, d = 28, skal = v === 'nara' && sedan() < 1.1, auto = v === 'nara' && t > START && t < START + 1.3, sk = skal || auto;
    R(ctx, 'rgba(20,12,30,.3)', MX - d - 8, y, 22, 2); R(ctx, 'rgba(20,12,30,.3)', MX + d - 13, y, 22, 2);
    ART.stol(ctx, MX - d - 1, y, false); ART.stol(ctx, MX + d + 1, y, true);
    const ata = v !== 'par' && !sk && (t % 4.4 > 3.6), ata2 = v !== 'par' && !sk && (t % 5.3 > 4.5);
    ART.sidosits(ctx, MX - d, y, J(), 'right', sk ? 5 : v === 'van' && sedan() < 0.4 ? 9 : ata ? 6 : 5, nick('j'));
    ART.sidosits(ctx, MX + d, y, N, 'left', sk ? 5 : v === 'van' && sedan() < 0.4 ? 9 : ata2 ? 6 : 5, nick('n'));
    topp('j', MX - d + 2, y, 1); topp('n', MX + d - 2, y, 1);
    ART.dukbord(ctx, MX, by);
    if (v === 'van') {
      ART.ratt(ctx, MX - 14, by + 1, 2); ART.ratt(ctx, MX + 14, by, 2); ART.glas(ctx, MX - 8, by - 2, '#ff8a5a'); ART.glas(ctx, MX + 8, by - 3, '#7ac0e8');
      R(ctx, '#3a2418', MX - 7, by + 1, 15, 4); R(ctx, '#94603a', MX - 7, by, 15, 4); R(ctx, '#fff6e0', MX - 3, by - 2, 7, 5); for (let k = 0; k < 3; k++) R(ctx, '#8a8078', MX - 2, by - 1 + k, 3 + (k % 2) * 2, 1);
      for (let k = 0; k < Math.min(8, gjort * 2); k++) { R(ctx, '#8a6020', MX - 6 + (k * 5) % 13, by + 2 - (k >> 2), 3, 2); R(ctx, '#f0d070', MX - 6 + (k * 5) % 13, by + 1 - (k >> 2), 3, 1); }
    } else if (v === 'nara') {
      ART.ratt(ctx, MX - 13, by + 1, 0); ART.ratt(ctx, MX + 13, by, 1);
      const u = skal ? sedan() : auto ? t - START : 9;
      if (sk) { const n = Math.min(1, u * 4) * (u > 0.8 ? Math.max(0, 1 - (u - 0.8) * 4) : 1), a = 13 - n * 9, h = by - 3 - n * 6; ART.arm(ctx, MX - d + 5, y - 17, MX - a - 2, h - 3, J()); ART.arm(ctx, MX + d - 6, y - 17, MX + a + 2, h - 3, N); ART.glas(ctx, MX - a, h, '#ff8a5a'); ART.glas(ctx, MX + a, h, '#ff8a5a'); if (u > 0.22 && u < 0.7) for (const [a1, b1] of [[0, -14], [-5, -11], [5, -11], [0, -17]]) R(ctx, '#fff8c0', MX + a1, h + b1, 1, a1 ? 1 : 2); }
      else { ART.glas(ctx, MX - 4, by - 1, '#ff8a5a'); ART.glas(ctx, MX + 4, by - 2, '#ff8a5a'); }
    } else { ART.ratt(ctx, MX - 17, by, 1); ART.ratt(ctx, MX + 17, by, 0); ART.vaserMedLjus(ctx, MX, by + 2, t); sken(ctx, MX - 10, by - 10, 30, 0xffb050, 0.1 + Math.sin(t * 9) * 0.02); sken(ctx, MX + 10, by - 10, 30, 0xffb050, 0.1 + Math.sin(t * 8 + 2) * 0.02); if (Math.floor(t * 2) % 5 === 0) hj1(ctx, MX, by - 34); }
  }
  const hj1 = (ctx, x, y) => hjarta(ctx, x, y, '#ff7a9a', false);
  const BAK = 2.6;                                                              // bion: så länge ser man duken bakifrån först
  function ritaBio(ctx, V) {
    const fil = ['#ffb070', '#7ab0e8', '#ffe0a0', '#e87a8a'], fc = fil[Math.floor(t * 1.4 + Math.sin(t * 2)) & 3];
    if (t < BAK) {
      ctx.drawImage(ART.bioBakBg(), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h); ART.film(ctx, t);
      sken(ctx, MX, 140, 90, 0xf0a070, 0.12);
      for (let r = 0; r < 3; r++) { const y = 146 + r * 17; for (let k = 0; k < 17; k++) if (hash(k, r, 91) > 0.55 && !(r === 2 && Math.abs(k * 26 + 4 - MX) < 30)) { ART.figur(ctx, r * 13 + k * 26 - (r === 2 ? 21 : 0), y + 5, GAST[(k * 3 + r) % 26], { kd: 'up', skugga: false }); } if (r === 2) { ART.figur(ctx, MX - 13, y + 5, J(), { kd: 'up', skugga: false }); ART.figur(ctx, MX + 13, y + 5, N, { kd: 'up', skugga: false }); } ART.stolsrad(ctx, y + 6, r === 2 ? MX - 13 - 26 * 8 : r * 13, r === 2); ctx.fillStyle = `rgba(12,6,20,${0.42 - r * 0.12})`; ctx.fillRect(V.x, y - 30 + (r ? 10 : 0), V.w, r === 2 ? 0 : 1); }
      topp('j', MX - 13, 185, 1); topp('n', MX + 13, 185, 1); return;
    }
    ctx.drawImage(ART.bioBg(), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    // publiken bakom
    for (let r = 0; r < 2; r++) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ART.BW, r ? 135 : 112); ctx.clip(); for (let k = 0; k < 20; k++) { const x = (r ? -1 : 11) + k * 23; if (hash(k, r, 92) > 0.5) ART.figur(ctx, x, r ? 144 : 123, GAST[(k * 5 + r * 7) % 26], { kf: hash(k, Math.floor(t / 1.6), 93) > 0.8 ? 6 : 5, hy: v === 'nara' && Math.floor(t * 8 + k) % 3 === 0 ? -1 : 0, skugga: false }); } ctx.restore(); }
    ctx.fillStyle = 'rgba(12,6,24,.52)'; ctx.fillRect(V.x, V.y, V.w, V.h);
    ctx.drawImage(ART.bioRad(), 0, 130);
    // ljusstrålen från projektorn
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 40; k++) { const y = 46 - k * 1.2, b = 6 + k * 3.4; ctx.globalAlpha = 0.07; R(ctx, fc, 231 - b / 2, y, b, 1.2); } ctx.restore(); sken(ctx, 231, 46, 14, 0xfff0c0, 0.45);
    const d = 13, y = 167, ska = v === 'nara' ? (Math.floor(t * 9) % 2 ? -1 : 0) : 0, starkt = sedan() < 0.9 ? ska : 0;
    const lut = v === 'par' ? Math.max(0, Math.min(1, (t - 4.2) * 2)) : 0, ater = v === 'van' && sedan() < 0.6, ater2 = v === 'van' && t % 3.4 > 2.5;
    ART.figur(ctx, MX - d + Math.round(lut * 5), y, J(), { kf: ater ? 6 : v === 'nara' && sedan() < 0.7 ? 10 : 5, hd: v === 'nara' && sedan() > 0.7 && t % 4 > 2.4 ? 'right' : null, hy: nick('j') + ska + starkt, hx: 0, skugga: false });
    if (!lut) ART.armstod(ctx, MX, y);
    ART.figur(ctx, MX + d - Math.round(lut * 6), y, N, { kf: ater2 ? 6 : 5, hd: v === 'nara' && t % 4 < 2 ? 'left' : null, hx: -Math.round(lut * 4), hy: nick('n') * (lut ? 0 : 1) + (v === 'nara' ? (Math.floor(t * 9 + 1) % 2 ? -1 : 0) : 0) + Math.round(lut * 3), skugga: false });
    topp('j', MX - d + Math.round(lut * 5), y, 1); topp('n', MX + d - Math.round(lut * 9), y, 1);
    for (const x of [MX - 26, MX + 26]) ART.armstod(ctx, x, y);
    if (v === 'par') { if (lut < 1) ART.popcorn(ctx, MX, y - 7); else { const Y = y - 11; R(ctx, '#4a2030', MX - 4, Y - 1, 8, 4); R(ctx, J().skin || '#eec3a0', MX - 3, Y, 3, 2); R(ctx, N.skin || '#eec3a0', MX, Y, 3, 2); } } else ART.popcorn(ctx, MX, y - 7);
    if (v === 'nara') { const s = $t('HA HA'); for (const [x, k] of [[MX - 44, 0], [MX + 26, 1]]) if (Math.floor(t * 2.4 + k) % 2) { const yy = 128 - (t * 6 + k * 5) % 9; ctxText(ctx, SMALL, s, x + 1, yy + 1, '#2a1020'); ctxText(ctx, SMALL, s, x, yy, '#ffe14f'); } }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.1 + 0.04 * Math.sin(t * 7); R(ctx, fc, V.x, V.y, V.w, V.h); ctx.restore();
  }
  function ritaHemma(ctx, V) {
    const kok = v === 'nara'; ctx.drawImage(ART.hemBg(tid, kok), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    if (kok) {
      const y = 156, d = 17, by = 141, ror = sedan() < 1.1, hack = nu()?.i !== 2 && Math.floor(t * 5) % 2 === 1;
      ART.figur(ctx, MX - d, y, J(), { sitt: false, kf: 9, hd: ror || [2, 3].includes(nu()?.i) ? 'right' : null, hy: nick('j'), skugga: false });
      ART.figur(ctx, MX + d, y, N, { sitt: false, kf: 9, hd: nu()?.vem === 'n' ? 'left' : null, hy: nick('n'), skugga: false });
      topp('j', MX - d, y, 0); topp('n', MX + d, y, 0);
      ART.koksO(ctx, MX, by); ART.skarbrada(ctx, MX - d - 2, by + 5, hack);
      ART.gryta(ctx, MX + d + 5, by + 6, t);
      const a = ror ? t * 9 : t * 1.6, sx = MX + d + 5 + Math.cos(a) * 4, sy = by - 5 + Math.sin(a) * 1.5; for (let k = 0; k < 11; k++) R(ctx, k > 8 ? '#5a3a1c' : '#d8a870', sx + k * 0.35, sy - k, 2, 1);
      for (let k = 0; k < 6; k++) { const u = (t * (ror ? 0.8 : 0.4) + k / 6) % 1; R(ctx, u < 0.4 ? '#ffffff' : '#dce8e8', MX + d + 7 + k * 1.6 + Math.sin(t * 2 + k) * 2, by - 8 - u * 24, u < 0.5 ? 2 : 1, 2); }
      R(ctx, '#4a5a60', MX - 45, by + 5, 13, 1); R(ctx, '#e4f0f0', MX - 46, by, 14, 5); R(ctx, '#ffffff', MX - 46, by, 14, 1); for (let k = 0; k < 5; k++) R(ctx, ['#e84a5a', '#62ac50', '#92d070'][k % 3], MX - 44 + k * 2, by - 2 + (k % 2), 3, 2);
      for (const [x, c] of [[MX + 42, '#e84a5a'], [MX + 49, '#f4f1ea']]) { R(ctx, '#2a2030', x - 1, by - 5, 6, 10); R(ctx, c, x, by - 3, 4, 7); R(ctx, '#8a909a', x, by - 5, 4, 2); }
      if (tid !== 'dag') sken(ctx, MX, 118, 80, 0xffc878, 0.1); return;
    }
    // regnet på rutan
    if (v === 'par') { ctx.save(); ctx.beginPath(); ctx.rect(178, 22, 84, 62); ctx.clip(); for (let k = 0; k < 30; k++) { const x = 178 + hash(k, 1, 95) * 90 - ((t * 20 + k * 9) % 12), y = 18 + (hash(k, 2, 95) * 70 + t * 85) % 70; R(ctx, '#aac8e8', x, y, 1, 4); } for (let k = 0; k < 9; k++) R(ctx, '#d8ecf8', 182 + k * 9, 26 + (hash(k, 3, 95) * 50 + t * 5) % 56, 1, 2); ctx.restore(); }
    const y = 153, d = v === 'par' ? 8 : 14; ART.golvlampa(ctx, 156, 146); if (tid !== 'dag' || v === 'par') sken(ctx, 157, 90, 40, 0xffd080, 0.24);
    ART.soffa(ctx, MX, y, 0);
    const kor = v === 'van', gung = kor ? Math.round(Math.sin(t * 3.1) * 1.4) : 0, seger = kor && nu()?.i === 1, up = Math.min(1, gjort / 3);
    ART.figur(ctx, MX - d + gung, y, J(), { kf: kor ? 9 : 5, hd: kor ? null : 'right', hx: v === 'par' ? 1 : 0, hy: nick('j') - (seger && Math.floor(t * 6) % 2 ? 1 : 0), skugga: false });
    ART.figur(ctx, MX + d + gung, y, N, { kf: kor ? (nu()?.i === 2 ? 10 : 9) : 5, hd: kor ? null : t % 6 > 4.4 ? null : 'left', hx: v === 'par' ? -3 : 0, hy: nick('n') * (v === 'par' ? 0 : 1) + (v === 'par' ? 2 : 0), skugga: false });
    topp('j', MX - d, y, 1); topp('n', MX + d, y, 1); ART.soffa(ctx, MX, y, 1);
    if (kor) {
      ART.handkontroll(ctx, MX - d + gung, y - (J().kid ? 9 : 13), '#e84a5a'); if (nu()?.i !== 2) ART.handkontroll(ctx, MX + d + gung, y - (N.kid ? 9 : 13), '#3a8ad8');
      ART.soffbord(ctx, 148, 184); R(ctx, '#8a4a20', 138, 163, 14, 7); R(ctx, '#d88a48', 138, 163, 14, 2); for (let k = 0; k < 6; k++) R(ctx, '#f8d070', 139 + k * 2, 160 + (k % 3), 3, 2);
      // spelet syns ovanför tv:n: en liten bana med två bilar
      const X = 254, Y = 162; ART.tvBak(ctx, 284, 196); sken(ctx, 284, 160, 44, [0x60b0ff, 0x80e090, 0xffb060][Math.floor(t * 2) % 3], 0.13);
      R(ctx, '#17151a', X - 1, Y - 45, 62, 27); R(ctx, '#58b050', X, Y - 44, 60, 25); R(ctx, '#6ac860', X, Y - 44, 60, 3); R(ctx, '#6a6a78', X, Y - 38, 60, 13); for (let k = 0; k < 5; k++) { const m = ((k * 12 - t * 40) % 60 + 60) % 60; R(ctx, '#f4f1ea', X + m, Y - 32, Math.min(6, 60 - m), 1); }
      const bil = (bx, by, c, c2) => { R(ctx, '#17151a', bx, by + 3, 11, 2); R(ctx, c, bx, by, 11, 4); R(ctx, c2, bx + 1, by, 9, 1); R(ctx, '#bfe4f8', bx + 5, by - 2, 4, 2); R(ctx, c, bx + 3, by - 2, 2, 2); }; const led = Math.min(1, steg / 4);
      bil(X + 10 + led * 26 + Math.sin(t * 2) * 5, Y - 30, '#e84a5a', '#ff9aa0'); bil(X + 30 - led * 14 + Math.sin(t * 1.6 + 1) * 6, Y - 37, '#3a8ad8', '#8ac4f8'); for (let k = 0; k < 5; k++) R(ctx, '#f4f1ea', X + 28 + k * 2 - 4, Y - 19 + k, 8 - k * 2 > 0 ? 8 - k * 2 : 1, 1);
    } else {
      ART.filt(ctx, MX, y + 1, up); const bx = 290; ART.soffbord(ctx, bx, 186); ART.kopp(ctx, bx - 14, 174, 0xd86a7a); ART.kopp(ctx, bx + 14, 174, 0x5a86b0); for (const x of [bx - 14, bx + 14]) for (let k = 0; k < 2; k++) { const u = (t * 0.4 + k / 2) % 1; R(ctx, '#fff8ec', x + Math.sin(t * 2 + k * 3) * 2, 165 - u * 10, 1, 2); }
      R(ctx, '#8a6020', bx - 4, 173, 9, 2); R(ctx, '#ffe0a0', bx - 2, 168, 5, 5); R(ctx, '#d8a860', bx + 2, 168, 1, 5); R(ctx, '#ffb030', bx, 164 - (Math.sin(t * 9) > 0 ? 1 : 0), 1, 3); sken(ctx, bx, 164, 30, 0xffa850, 0.13);
    }
  }
  // ---------- klubben ----------
  const F = ART.KLUBB.FLOOR, BPM = v === 'par' ? 76 : v === 'nara' ? 112 : 124, slagTid = 60 / BPM, FARG = v === 'par' ? ['#ff8ab8', '#ffc870', '#b06bff'] : ['#ff3fa8', '#3ff0ff', '#ffe14f', '#b06bff', '#7cff6b'];
  const tand = (i, j, b) => (v === 'par' ? hash(i, j, b >> 2) > 0.6 : v === 'nara' ? Math.abs(Math.hypot(i - 5.5, (j - 2) * 1.6) - (b % 6)) < 0.9 : (i + j + b) % 2 === 0);
  function ritaKlubb(ctx, V) {
    ctx.drawImage(ART.klubbBg(), V.x, V.y, V.w, V.h, V.x, V.y, V.w, V.h);
    const b = Math.max(0, slag), p = 1 - (t % slagTid) / slagTid;
    for (let i = 0; i < 24; i++) { const h = Math.round((6 + 30 * Math.abs(Math.sin(t * (v === 'par' ? 1.4 : 3) + i * 0.7)) * (0.5 + p * 0.5)) * (v === 'par' ? 0.5 : 1)); for (let y = 62; y > 62 - h; y -= 2) R(ctx, FARG[(i + (y >> 3)) % FARG.length], 266 + i * 8, y, 4, 1); }
    for (let j = 0; j < F.rows; j++) for (let i = 0; i < F.cols; i++) { const x = F.x0 + i * F.tw, y = F.y0 + j * F.th, pa = tand(i, j, b), c = FARG[(i + j * 2 + (v === 'par' ? b >> 2 : b)) % FARG.length]; R(ctx, pa ? '#2a1030' : '#0e0a14', x, y, 17, 12); if (pa) { R(ctx, c, x, y, 16, 11); ctx.globalAlpha = 0.4; R(ctx, '#fff8ec', x + 3, y + 3, 10, 5); ctx.globalAlpha = 1; R(ctx, '#fff8ec', x + 1, y + 1, 14, 1); } else { R(ctx, '#1c1626', x, y, 16, 11); R(ctx, '#2c243a', x, y, 16, 1); R(ctx, '#3a3048', x + 2, y + 2, 2, 1); } }
    // de andra på golvet håller sig runt kanten
    const D = [[270, 122, 1], [300, 114, 4], [420, 114, 7], [452, 124, 10], [262, 158, 13], [292, 170, 16], [430, 170, 19], [460, 156, 22]];
    for (const [x, y, i] of D) { const s = (b + i) % 4; if (v === 'par') { const o = Math.round(Math.sin(t * 1.4 + i)); drawPerson(ctx, x - 4 + o, y, GAST[i], 'right', 9); drawPerson(ctx, x + 5 + o, y, GAST[i + 1], 'left', 9); } else drawPerson(ctx, x, y - (p > 0.7 ? 1 : 0), GAST[i], s === 1 ? 'right' : s === 3 ? 'left' : 'down', [0, 11, 10, 4][s]); }
    ctx.fillStyle = v === 'par' ? 'rgba(10,4,26,.5)' : 'rgba(8,3,20,.34)'; ctx.fillRect(V.x, V.y, V.w, V.h);
    // strålkastaren mot de två, ovanifrån
    const cx = 360, cy = 150; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let y = 14; y < cy; y++) { const w = 4 + (y - 14) * 0.27; ctx.globalAlpha = v === 'par' ? 0.13 : 0.08; R(ctx, v === 'par' ? '#ffb0d0' : FARG[b % FARG.length], cx - w, y, w * 2, 1); }
    ctx.restore(); for (let j = -9; j <= 9; j++) { const w = Math.round(Math.sqrt(1 - (j / 9.5) ** 2) * 38); ctx.globalAlpha = 0.28; R(ctx, v === 'par' ? '#ffd0e0' : '#fff8ec', cx - w, cy + j, w * 2, 1); } ctx.globalAlpha = 1;
    // de två
    const sn = t - snurrT, varv = ['down', 'right', 'up', 'left'];
    if (v === 'van') {
      const st = steg % 4, B = b % 4, h = p > 0.55 ? (st === 1 ? 4 : 1) : 0;
      const man = (L, x, f, vem) => { const s = (B + f) % 4; let dir = 'down', fr = 0, dx = 0; if (st === 0) fr = [10, 0, 11, 0][s]; else if (st === 1) fr = s % 2 ? 0 : 10; else if (st === 2) { dir = varv[Math.floor(t * 7 + f) % 4]; fr = 10; } else { dir = s < 2 ? 'right' : 'left'; fr = [1, 3, 2, 3][s]; dx = [-3, 2, 3, -2][s]; } drawPerson(ctx, x + dx, cy - h, L, dir, fr); topp(vem, x, cy, 0); };
      man(J(), cx - 19, 0, 'j'); man(N, cx + 19, st === 3 ? 0 : 1, 'n');
    } else if (v === 'nara') {
      const h = p > 0.6 ? 1 : 0, vaxla = b % 2 ? 1 : -1, sno = sn < 0.9 || (nu()?.i === 1 && nu().u < 1), dir = sno ? varv[Math.floor((sn < 0.9 ? sn : nu().u) * 9) % 4] : 'left';
      drawPerson(ctx, cx - 11 + vaxla, cy - h, J(), 'right', sno ? 10 : 9); drawPerson(ctx, cx + 11 + vaxla + (sno ? 1 : 0), cy - h, N, dir, sno ? 11 : 9);
      const hy = cy - h - (J().kid || N.kid ? 10 : 16); if (!sno) { R(ctx, '#3a1830', cx - 4 + vaxla, hy - 1, 8, 4); R(ctx, J().skin || '#eec3a0', cx - 3 + vaxla, hy, 3, 2); R(ctx, N.skin || '#eec3a0', cx + vaxla, hy, 3, 2); }
      topp('j', cx - 11, cy, 0); topp('n', cx + 11, cy, 0);
    } else {
      const o = Math.round(Math.sin(t * 1.6) * 2), byt = steg % 2, [L, H] = byt ? [N, J()] : [J(), N];
      R(ctx, 'rgba(20,8,30,.4)', cx - 11 + o, cy, 22, 2);
      ART.tryckare(ctx, cx + o, cy, L, H); topp(byt ? 'n' : 'j', cx - 5 + o, cy, 0); topp(byt ? 'j' : 'n', cx + 5 + o, cy, 0);
      if (Math.floor(t * 0.8) % 3 === 0) hj1(ctx, cx + 18 + Math.sin(t) * 3, 112 - (t * 6) % 14);
    }
    // discokulan mitt över dem och ljusprickarna den kastar
    const K = kulaBilder()[Math.floor(t * (v === 'par' ? 3 : 6)) & 3], ky = Math.max(24, V.y0 + 13); R(ctx, '#8a8e9a', cx, 8, 1, ky - 14); ctx.drawImage(K, cx - 7, ky - 7); sken(ctx, cx, ky, 20, 0xfff0ff, 0.18);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 46; k++) { const a = k * 2.399 + t * (v === 'par' ? 0.1 : 0.22) * (k & 1 ? 1 : -1), r = 0.3 + hash(k, 1, 97) * 0.7, x = Math.round(cx + Math.cos(a) * 190 * r), y = Math.round(120 + Math.sin(a * 1.3 + k) * 84 * r); ctx.globalAlpha = 0.5; R(ctx, k % 4 ? '#fff8ec' : FARG[k % FARG.length], x, y, 1, 1); ctx.globalAlpha = 0.2; R(ctx, '#fff8ec', x - 1, y, 3, 1); R(ctx, '#fff8ec', x, y - 1, 1, 3); } ctx.restore();
  }
  function takt() {   // klubbens egen lilla låt: basen på varje slag och en melodi ovanpå
    const n = Math.floor(t / slagTid); if (akt !== 'klubb' || n === slag) return; slag = n;
    toner([[(v === 'par' ? [65, 82, 73, 98] : [55, 55, 82, 73])[(n >> 1) % 4], 0, slagTid * 0.5]], { type: 'triangle', vol: v === 'par' ? 0.05 : 0.07 });
    const m = (v === 'par' ? [523, 0, 659, 0, 587, 0, 440, 0] : [440, 0, 523, 0, 659, 0, 587, 523])[n % 8]; if (m) toner([[m, slagTid * 0.5, slagTid * (v === 'par' ? 1.4 : 0.35)]], { type: v === 'par' ? 'sine' : 'square', vol: v === 'par' ? 0.04 : 0.018 });
  }

  const RITA = { bank: ritaBank, fika: ritaFika, middag: ritaMiddag, bio: ritaBio, hemma: ritaHemma, klubb: ritaKlubb }[akt];
  return {
    viewMax: { w: 640, h: 360 },
    stund: true,
    update(dt) {
      if (klar) return; dt = Math.min(0.1, Math.max(0, dt)); t += dt; takt();
      for (const a of ankor) {   // änderna simmar mot brödet, annars lite fram och tillbaka
        const dx = a.mx - a.x, dy = a.my - a.y, l = Math.hypot(dx, dy); if (l > 1) { const s = Math.min(l, (a.f ? 26 : 20) * dt); a.x += dx / l * s; a.y += dy / l * s; if (Math.abs(dx) > 1) a.vand = dx < 0; } else if (hash(Math.floor(t * 2), a.typ.charCodeAt(0) + a.y | 0, 98) > 0.9) { a.mx = Math.max(150, Math.min(292, a.x + (hash(Math.floor(t * 5), a.x | 0, 99) - 0.5) * 50)); }
      }
      for (let i = brod.length - 1; i >= 0; i--) if (t - brod[i].t0 > 2.4) brod.splice(i, 1);
      for (let i = flyg.length - 1; i >= 0; i--) { const f = flyg[i]; if (t - f.t0 > f.tt) { flyg.splice(i, 1); f.vid?.(); } }
      for (let i = hjartan.length - 1; i >= 0; i--) if (t - hjartan[i].t0 > 1.8) hjartan.splice(i, 1);
      for (let i = ringar.length - 1; i >= 0; i--) if (t - ringar[i].t0 > 1.5) ringar.splice(i, 1);
      if (t >= TOT || !q) slut();
    },
    draw(ctx) {
      const V = vy(); ctx.save(); ctx.setTransform(V.S, 0, 0, V.S, -V.x * V.S, -V.y * V.S); ctx.imageSmoothingEnabled = false;
      RITA(ctx, V);
      for (const f of flyg) { const u = Math.min(1, (t - f.t0) / f.tt), x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * (f.typ === 'sten' && f.tt < 0.4 ? 5 : 20); if (f.typ === 'brod') { R(ctx, '#f4dca0', x, y, 2, 2); R(ctx, '#c89a50', x + 1, y + 1, 1, 1); } else if (f.typ === 'sten') { R(ctx, '#5a5e68', x, y, 3, 2); R(ctx, '#a8acb4', x, y, 2, 1); } else if (f.typ === 'mynt') { R(ctx, '#8a6020', x, y, 3, 3); R(ctx, '#f0d070', x, y, 2, 2); } else { R(ctx, '#fffbe0', x, y, 2, 2); R(ctx, '#e0b040', x + 1, y + 1, 1, 1); } }
      for (const h of hjartan) { const u = (t - h.t0) / 1.8; if (u >= 0 && u < 1) hjarta(ctx, Math.round(h.x + Math.sin(u * 7 + h.x) * 3), Math.round(h.y - u * 26), h.c, u < 0.75); }
      const p = nu(); if (p) sayBubble(ctx, mun[p.vem][0] + (p.vem === 'n' ? 3 : -3), mun[p.vem][1] - 1, p.s, { x0: V.x0, x1: V.x1, w: 92, voice: p.vem === 'n' ? N : 'self' });
      const k = knappar(V); knapp(ctx, k.gor, true); knapp(ctx, k.klar, false);
      ctx.restore();
    },
    down(sx, sy) {
      const V = vy(), x = V.x + sx * V.k, y = V.y + sy * V.k, k = knappar(V).klar;
      if (t > 0.35 && x > k.x - 6 && y < k.y + k.h + 7 && y > k.y - 8) { play('click'); slut(); return; }
      gor();
    },
    key(kn) { if (kn === 'Escape' || kn === 'Enter') { if (t > 0.35) { play('click'); slut(); } } else if (kn === ' ' || kn === 'e' || kn === 'E') gor(); },
    leaveBlock: () => null,                                                     // allt är redan bokfört: man får gå när man vill
    exit() { flyg.length = 0; hjartan.length = 0; if (!klar) { klar = true; if (plats) A.cityPos = plats; if (q) stundKlar(A, id, res); } },
    _debug: { state: () => ({ akt, v, t, tot: TOT, tid, gjort, rad: nu()?.s || null, vy: vy() }), tid: (s) => { t += s; }, gor, slut, knapp: (n) => { const V = vy(), b = knappar(V)[n]; return { x: (b.x + b.w / 2 - V.x) / V.k, y: (b.y + b.h / 2 - V.y) / V.k }; } },
  };
}
