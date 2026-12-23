// 🩺 DOKTORN – läkarjobbet på barnläkarmottagningen på Kajgatan (spelarönskemål 22 dec, Nani: «more jobs like
// doctor»). Patienterna – mest barn, ibland med en nalle – kommer in, väntar på den gula stolen och sätter sig på
// britsen. Varje patient är två moment:
//   sjuk  → LYSSNA med stetoskopet: tryck när hjärtslaget är i ringen, tre slag. Sedan HJÄLP: välj det som hjälper
//           mot besväret (hosta → hostsaft, snuva → näsdukar, feber → vatten, magont → vetekudde; från nivå 2 även
//           halsont → halstabletter och öronont → örondroppar).
//   skrap → välj PLÅSTRET patienten önskar sig (stjärnor, hjärtan, dinosaurier, regnbåge) och sätt det mitt på
//           skrapmärket i närbilden.
// Rätt = lön. Fel sak = avdrag, och rätt kort blinkar grönt så att man lär sig. Ett tryck i otakt eller bredvid
// skrapmärket kostar ingenting. För länge = patienten går till kollegan (missad). Fem nöjda patienter i rad utan
// fel = GULDSTETOSKOPET (bonus). Med vanan kommer fler besvär och hjärtat slår lite fortare.
// Sparas: g.lakare.hjalpta (patienter man hjälpt). Var fjärde patient ritar en teckning som sitter kvar på väggen,
// och efter 25 patienter får man meriten 🩺 Barnens doktor.
import { drawPerson, makeLookRich } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, hex } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { JOBS, levelOf } from '../game.js';
import { play } from '../core/sound.js';
import { toast } from '../core/ui.js';
import { $t } from '../core/i18n.js';
import { XL, WW, FH, PANEL_Y, BRITS, STOL, DORR, TECKNING_PLATS, malaRum, malaBrits, malaStol, malaNalle, malaPanel, malaKort, malaSak, malaPlaster, malaNara, malaTeckning, hjarta } from './lakare-art.js';

const FW = 384;
const GANG_Y = 147, JAG = { x: 254, y: 146 };
const WALK = [1, 3, 2, 3];
const TACKNING = 4, MERIT_VID = 25;
// besväret → det som hjälper (alltid samma sak, så att man lär sig)
export const BESVAR = [
  { id: 'hosta', namn: $t('HOSTA'), sak: 'saft', sager: [$t('HOST, HOST!'), $t('JAG HOSTAR HELA TIDEN')] },
  { id: 'snuva', namn: $t('SNUVA'), sak: 'nasduk', sager: [$t('AAA… TJO!'), $t('NÄSAN RINNER')] },
  { id: 'feber', namn: $t('FEBER'), sak: 'vatten', sager: [$t('JAG ÄR SÅ VARM'), $t('JAG ÄR VARM OCH TÖRSTIG')] },
  { id: 'mage', namn: $t('ONT I MAGEN'), sak: 'kudde', sager: [$t('DET KNIPER I MAGEN'), $t('AJ, MIN MAGE')] },
  { id: 'hals', namn: $t('ONT I HALSEN'), sak: 'tablett', sager: [$t('DET GÖR ONT ATT SVÄLJA'), $t('MIN HALS KRATSAR')] },
  { id: 'ora', namn: $t('ONT I ÖRAT'), sak: 'droppar', sager: [$t('DET SUSAR I ÖRAT'), $t('AJ, MITT ÖRA')] },
];
const SAKER = { saft: $t('HOSTSAFT'), nasduk: $t('NÄSDUKAR'), vatten: $t('VATTEN'), kudde: $t('VÄRMEKUDDE'), tablett: $t('HALSTABLETT'), droppar: $t('ÖRONDROPPAR') };
const PLASTERVAL = [['stjarna', $t('STJÄRNOR')], ['hjarta', $t('HJÄRTAN')], ['dino', $t('DINOSAURIER')], ['regnbage', $t('REGNBÅGE')]];
const SKRAP = [
  { id: 'kna', sager: $t('JAG RAMLADE MED CYKELN') }, { id: 'arm', sager: $t('JAG SKRAPADE ARMEN') }, { id: 'nalle', sager: $t('NALLE HAR ONT I TASSEN') },
];
const TACK = [$t('TACK, DOKTORN!'), $t('NU KÄNNS DET BÄTTRE!'), $t('DU ÄR SNÄLL!'), $t('HEJ DÅ, DOKTORN!')];
// ekg-kurvan runt ett hjärtslag: höjden per punkt
const EKG = { '-8': -1, '-7': -2, '-6': -2, '-5': -1, '-2': 2, '-1': -8, 0: -14, 1: -5, 2: 6, 3: 3, 6: -2, 7: -3, 8: -3, 9: -2 };
const SKARM = { x0: 96, x1: 366, y0: 167, y1: 208, mitt: 190, ring: 134 };
const NARA = { x: 100, y: 164, w: 240, h: 46 };

export function makeJobbLakare(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds;
  const wage = JOBS.lakare.wage, niva = P.lvl || levelOf(g?.jobs?.lakare | 0);
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false, auto = true;
  let nu = null, nasta = null, nr = 0, hjalpta = 0, rad = 0, senast = '', senastSkrap = -1;
  const ute = [];                                    // de som går hem
  const besvar = BESVAR.slice(0, niva >= 2 ? 6 : 4);
  const tempo = () => 58 / Math.max(0.7, P.pace || 1);       // hur fort hjärtslagen rullar (punkter/s)
  const talamod = () => Math.max(15, 27 * (P.pace || 1));
  const rnd = Math.random, ri = (n) => (rnd() * n) | 0, valj = (l) => l[ri(l.length)];
  const forr = Math.max(0, g?.lakare?.hjalpta | 0);
  const teckningar = () => Math.min(TECKNING_PLATS.length, Math.floor((forr + hjalpta) / TACKNING));

  // ---------- patienterna ----------
  function nyPatient(force = {}) {
    const look = { ...makeLookRich(rnd), kid: rnd() < 0.75, bag: null, phones: false, hat: null };
    if (look.kid) { look.beard = false; look.build = 4; look.makeup = undefined; }
    if (look.glasses === 'sun') look.glasses = false;
    // varannan sjuk, varannan skrapad – så att alla moment kommer med i varje pass
    const slag = force.slag || (nr % 2 ? 'skrap' : 'sjuk');
    nr++;
    const p = { slag, look, x: DORR.cx, st: 'in', k: 0, t: talamod(), dur: talamod(), sager: '', slaget: 0, slagen: [], fel: 0, visaRatt: 0, humor: 0, tack: '' };
    if (slag === 'sjuk') {
      let b = besvar.find((q) => q.id === force.besvar) || BESVAR.find((q) => q.id === force.besvar);
      if (!b) do b = valj(besvar); while (b.id === senast);
      senast = b.id; p.besvar = b; p.sager = valj(b.sager);
      p.kort = blanda((besvar.includes(b) ? besvar : [...besvar.slice(1), b]).map((q) => q.sak));
    } else {
      let s = SKRAP.findIndex((q) => q.id === force.skrap);
      if (s < 0) do s = ri(SKRAP.length); while (s === senastSkrap);
      senastSkrap = s; p.skrap = SKRAP[s]; p.sager = SKRAP[s].sager; if (p.skrap.id === 'nalle') p.look.kid = true;
      p.vill = force.plaster || valj(PLASTERVAL)[0]; p.kort = PLASTERVAL.map((q) => q[0]);
      const [a, b] = { kna: [92, 172], arm: [66, 180], nalle: [92, 160] }[p.skrap.id];
      p.sar = [a + ri(b - a), 18 + ri(10)]; p.satt = null;
    }
    return p;
  }
  function blanda(l) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const gaMot = (p, x, dt) => { const d = x - p.x, s = 92 * dt; if (Math.abs(d) <= s) { p.x = x; return true; } p.x += Math.sign(d) * s; p.dir = d > 0 ? 'right' : 'left'; return false; };

  function startaMoment(p) {
    p.st = p.slag === 'sjuk' ? 'lyssna' : 'valj'; p.k = 0;
    if (p.st === 'lyssna') p.slagen = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => ({ x: SKARM.ring + 66 + i * 62, tagen: false }));
  }
  function rattMoment(x, y, txt) { stats.ok++; pops.add(x, y, txt, '#8ae08a'); pops.add(x, y + 11, `+${wage} kr`, '#ffd23f'); play('ok'); }
  function lyssna() {
    const p = nu; if (done || !p || p.st !== 'lyssna') return null;
    const s = p.slagen.find((q) => !q.tagen && Math.abs(q.x - SKARM.ring) <= 13);
    if (!s) { pops.add(SKARM.ring, 158, $t('NÄSTAN!'), '#f8dc88'); p.otakt = 0.25; return 'otakt'; }
    s.tagen = true; p.slaget++; p.puls = 0.3; play('pop');
    if (p.slaget >= 3) { rattMoment(BRITS.px, 84, $t('HJÄRTAT LÅTER FINT!')); p.st = 'paus'; p.k = 0.7; p.sedan = 'valj'; return 'klar'; }
    return 'ok';
  }
  function valjKort(i) {
    const p = nu; if (done || !p || p.st !== 'valj' || !p.kort[i]) return null;
    const ratt = p.slag === 'sjuk' ? p.besvar.sak : p.vill;
    if (p.kort[i] !== ratt) {
      stats.fel++; p.fel++; rad = 0; p.visaRatt = 1.6; p.felKort = i; play('miss');
      pops.add(kortRuta(i, p.kort.length).x + 28, 146, $t('INTE DEN …'), '#ff8a8a');
      return 'fel';
    }
    if (p.slag === 'sjuk') { rattMoment(BRITS.px, 84, $t('RÄTT!')); klar(p); return 'ok'; }
    p.st = 'satt'; play('click'); return 'ok';
  }
  function sattPlaster(x, y) {                      // x, y i världen
    const p = nu; if (done || !p || p.st !== 'satt') return null;
    const dx = x - NARA.x - p.sar[0], dy = y - NARA.y - p.sar[1];
    if (Math.hypot(dx, dy * 1.2) > 17) { pops.add(x, y - 10, $t('LITE NÄRMARE!'), '#f8dc88'); return 'bredvid'; }
    p.satt = p.vill; p.nara = null; rattMoment(NARA.x + p.sar[0], 134, $t('PLÅSTRET SITTER!')); p.st = 'paus'; p.k = 0.8; p.sedan = 'klar';
    return 'ok';
  }
  function klar(p) {
    p.st = 'klar'; p.k = 1.1; p.tack = valj(TACK); p.humor = 1; hjalpta++;
    const forra = Math.floor((forr + hjalpta - 1) / TACKNING), nya = Math.floor((forr + hjalpta) / TACKNING);
    if (nya > forra) { pops.add(342, 66, $t('EN TECKNING!'), '#ffd23f'); play('pling'); }
    if (!p.fel) { rad++; if (rad % 5 === 0) { stats.boxes++; pops.add(FW / 2, 70, $t('GULDSTETOSKOPET!'), '#ffd23f'); play('fanfare'); } }
  }
  function update(dt) {
    pops.update(dt);
    for (let i = ute.length - 1; i >= 0; i--) { const p = ute[i]; if (gaMot(p, DORR.cx, dt)) ute.splice(i, 1); }
    if (done) { doneT += dt; if (doneT > 1.2 && !reported) { reported = true; onDone?.({ ...stats }); } return; }
    t += dt;
    if (nasta) {
      if (nasta.st === 'in' && gaMot(nasta, STOL.x, dt)) nasta.st = 'vantar';
      if (!nu && (nasta.st === 'vantar' || nasta.st === 'in')) { nu = nasta; nasta = null; nu.st = 'gar'; }
    } else if (auto && t < DUR - 4) { nasta = nyPatient(); play('door'); if (nr === 1) nasta.x = STOL.x + 20; }
    const p = nu;
    if (p) {
      if (p.puls > 0) p.puls -= dt; if (p.otakt > 0) p.otakt -= dt; if (p.visaRatt > 0) p.visaRatt -= dt;
      if (p.st === 'gar') { if (gaMot(p, BRITS.px, dt)) { p.st = 'hej'; p.k = 0.9; } }
      else if (p.st === 'hej') { p.k -= dt; if (p.k <= 0) startaMoment(p); }
      else if (p.st === 'paus') { p.k -= dt; if (p.k <= 0) { if (p.sedan === 'klar') klar(p); else { p.st = p.sedan; p.k = 0; } } }
      else if (p.st === 'klar' || p.st === 'gick') { p.k -= dt; if (p.k <= 0) { ute.push(p); nu = null; } }
      else {
        if (p.st === 'lyssna') { for (const s of p.slagen) s.x -= tempo() * dt; if (p.slagen[p.slagen.length - 1].x < SKARM.x1) p.slagen.push({ x: p.slagen[p.slagen.length - 1].x + 62, tagen: false }); }
        p.t -= dt;
        if (p.t <= 0) { stats.miss++; rad = 0; p.st = 'gick'; p.k = 1; p.tack = $t('JAG GÅR TILL KOLLEGAN'); play('miss'); }
      }
    }
    if (t >= DUR) avsluta();
  }
  function avsluta() {
    done = true; play('fanfare');
    if (!hjalpta || !g) return;
    if (!g.lakare || typeof g.lakare !== 'object') g.lakare = { hjalpta: 0 };
    const fore = g.lakare.hjalpta | 0; g.lakare.hjalpta = Math.min(99999, fore + hjalpta);
    if (fore < MERIT_VID && g.lakare.hjalpta >= MERIT_VID) { g.merit?.('lakare', 1); toast($t`🩺 Du är barnens doktor – ${g.lakare.hjalpta} patienter har fått hjälp!`, 'good wrap'); }
    else if (Math.floor(g.lakare.hjalpta / TACKNING) > Math.floor(fore / TACKNING)) toast($t('🖍️ En patient ritade en teckning till dig. Den sitter på väggen hos doktorn!'), 'good wrap');
    g.save?.();
  }

  // ---------- bilden ----------
  const B = {};                                       // cachade bilder
  const bild = (k, fn) => (B[k] ||= fn());
  const ox = () => Math.max(0, Math.min(-XL, Math.floor((A.W - FW) / 2)));
  const kortRuta = (i, n) => { const w = 56, gap = n > 4 ? 4 : 10, tot = n * w + (n - 1) * gap, x0 = 8 + ((362 - tot) >> 1); return { x: x0 + i * (w + gap), y: 166, w, h: 45 }; };
  const mitt = (ctx, F, s, cx, y, c) => ctxText(ctx, F, s, Math.round(cx - textW(F, s) / 2), y, c);
  function bubbla(ctx, x, y, s, farg = '#fffaf0') {
    const w = textW(SMALL, s) + 10, bx = Math.round(Math.max(4, Math.min(FW - w - 4, x - w / 2)));
    ctx.fillStyle = '#2a2030'; ctx.fillRect(bx, y - 1, w, 15); ctx.fillRect(bx - 1, y, w + 2, 13); ctx.fillRect(x - 2, y + 14, 5, 2); ctx.fillRect(x - 1, y + 16, 3, 1);
    ctx.fillStyle = farg; ctx.fillRect(bx, y, w, 13); ctx.fillRect(x - 1, y + 13, 3, 2); ctx.fillRect(x, y + 15, 1, 1);
    ctxText(ctx, SMALL, s, bx + 5, y + 4, '#2a2030');
  }
  function drawPatient(ctx, p) {
    const pa = p === nu && !['gar'].includes(p.st);
    if (pa) {
      const hopp = p.st === 'klar' ? Math.round(Math.abs(Math.sin(p.k * 9)) * 2) : 0;
      drawPerson(ctx, BRITS.px, BRITS.sits + 11 - hopp, p.look, 'down', p.st === 'klar' ? 11 : 5);
      if (p.skrap?.id === 'nalle') ctx.drawImage(bild('nalle', malaNalle), BRITS.px - 28, BRITS.sits - 17 - hopp);
      besvarsTecken(ctx, p);
    } else if (p.st === 'vantar') drawPerson(ctx, STOL.x, STOL.y + 3, p.look, 'down', 5);
    else {
      drawPerson(ctx, p.x, GANG_Y, p.look, p.dir || 'right', WALK[Math.floor(t * 8.5 + p.x / 40) % 4]);
      if (p.skrap?.id === 'nalle') ctx.drawImage(bild('nalle', malaNalle), Math.round(p.x) + (p.dir === 'left' ? -17 : 1), GANG_Y - 20);
    }
  }
  // små tecken på hur patienten mår (hostpuffar, en droppe, värme, snurr)
  function besvarsTecken(ctx, p) {
    const topp = BRITS.sits + 11 - (p.look.kid ? 25 : 31), x = BRITS.px;
    if (p.st === 'klar') { const h = bild('minihj', () => { const q = new Pix(13, 12); hjarta(q, 6.5, 6, 4.2); return q.flush(); }); ctx.drawImage(h, x + 9, topp - 6 - Math.round((1.1 - p.k) * 9)); return; }
    if (!p.besvar || p.st === 'gick') return;
    const f = Math.floor(t * 3) % 4, id = p.besvar.id;
    if (id === 'hosta' && f < 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 8 + f * 3, topp + 11, 3, 2); ctx.fillRect(x + 11 + f * 3, topp + 8, 2, 2); ctx.fillStyle = '#b8bec8'; ctx.fillRect(x + 8 + f * 3, topp + 13, 3, 1); }
    else if (id === 'snuva') { ctx.fillStyle = '#8cd0f0'; ctx.fillRect(x + 1, topp + 11 + f, 2, 2); ctx.fillStyle = '#e4f4fa'; ctx.fillRect(x + 1, topp + 11 + f, 1, 1); }
    else if (id === 'feber') { ctx.fillStyle = '#f09a50'; for (const d of [-9, 0, 9]) { const y = topp - 5 - ((f + d + 9) % 3); ctx.fillRect(x + d, y, 1, 2); ctx.fillRect(x + d + 1, y - 2, 1, 2); } ctx.fillStyle = 'rgba(232,74,98,.55)'; ctx.fillRect(x - 5, topp + 10, 2, 2); ctx.fillRect(x + 3, topp + 10, 2, 2); }
    else if (id === 'mage') stjarnor(ctx, x, topp + 19, f);
    else if (id === 'hals') stjarnor(ctx, x, topp + 13, f);
    else if (id === 'ora') { ctx.fillStyle = '#f8dc88'; ctx.fillRect(x + 8, topp + 6, 1, 4); ctx.fillRect(x + 10 + (f & 1), topp + 4, 1, 8); }
  }
  function stjarnor(ctx, x, y, f) { ctx.fillStyle = f & 1 ? '#f8d850' : '#f09a50'; for (const d of [-11, 10]) { ctx.fillRect(x + d, y - 1, 1, 3); ctx.fillRect(x + d - 1, y, 3, 1); } }
  function drawStetoskop(ctx) {
    // slangen från doktorn till patientens bröst
    const p = nu, x0 = JAG.x - 8, y0 = JAG.y - 22, x1 = BRITS.px + 5, y1 = BRITS.sits - 2;
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 9; ctx.fillStyle = i % 2 ? '#2a4a78' : '#3c68ac'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
    ctx.fillStyle = '#3e444c'; ctx.fillRect(x1 - 3, y1 - 2, 5, 5); ctx.fillStyle = '#e6ecf0'; ctx.fillRect(x1 - 2, y1 - 1, 3, 3); ctx.fillStyle = p.puls > 0 ? '#f67c88' : '#8e98a2'; ctx.fillRect(x1 - 1, y1, 1, 1);
  }
  function drawLyssna(ctx, p) {
    mitt(ctx, SMALL, $t('TRYCK NÄR HJÄRTSLAGET ÄR I RINGEN'), 190, 159, '#f8eed4');
    // hjärtat till vänster slår i takt
    const nara = Math.min(...p.slagen.map((s) => Math.abs(s.x - SKARM.ring))), slar = nara < 9 || p.puls > 0;
    const H = bild(slar ? 'hj2' : 'hj1', () => { const q = new Pix(48, 46); hjarta(q, 24, 23, slar ? 17 : 14.5); return q.flush(); });
    ctx.drawImage(H, 30, 164);
    // skärmen
    ctx.drawImage(bild('skarm', () => {
      const w = SKARM.x1 - SKARM.x0 + 1, h = SKARM.y1 - SKARM.y0 + 1, q = new Pix(w, h);
      q.rect(0, 0, w, h, 0xd8dcdf); q.hl(0, 0, w, 0xfff8ec); q.vl(0, 0, h, 0xfff8ec); q.hl(0, h - 1, w, 0x8e94a4); q.vl(w - 1, 0, h, 0x8e94a4);
      q.rect(3, 3, w - 6, h - 6, 0x12302e); q.hl(3, 3, w - 6, 0x0a1e1e); q.vl(3, 3, h - 6, 0x0a1e1e);
      for (let x = 11; x < w - 4; x += 8) q.vl(x, 4, h - 8, 0x1a403c); for (let y = 11; y < h - 4; y += 8) q.hl(4, y, w - 8, 0x1a403c);
      return q.flush();
    }), SKARM.x0, SKARM.y0);
    const a = SKARM.x0 + 4, b = SKARM.x1 - 4; let fy = SKARM.mitt;
    for (let x = a; x <= b; x++) {
      let y = SKARM.mitt, tagen = false;
      for (const s of p.slagen) { const d = Math.round(x - s.x); if (d >= -8 && d <= 9) { y += EKG[d] || 0; tagen = s.tagen; break; } }
      ctx.fillStyle = tagen ? '#ffd23f' : x < SKARM.ring ? '#3f8886' : '#7cf0a8';
      ctx.fillRect(x, Math.min(y, fy), 1, Math.abs(y - fy) + 1); if (y === fy) ctx.fillRect(x, y + 1, 1, 1); fy = y;
    }
    // ringen
    ctx.fillStyle = p.otakt > 0 ? '#f8b850' : slar ? '#ffd23f' : '#fff8ec'; const r = 16, cy = SKARM.mitt - 2;
    for (let k = 0; k < 72; k++) { const an = k / 72 * Math.PI * 2; ctx.fillRect(Math.round(SKARM.ring + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r), 1, 1); ctx.fillRect(Math.round(SKARM.ring + Math.cos(an) * (r - 1)), Math.round(cy + Math.sin(an) * (r - 1)), 1, 1); }
    // tre små hjärtan: hur många slag man hört
    for (let i = 0; i < 3; i++) ctx.drawImage(bild(i < p.slaget ? 'sh1' : 'sh0', () => { const q = new Pix(13, 12); hjarta(q, 6.5, 6, 4.2, i < p.slaget ? undefined : [0x2c5854, 0x1a403c, 0x1a403c, 0x1a403c, 0x1a403c]); return q.flush(); }), 316 + i * 15, SKARM.y0 + 5);
  }
  // namnet på kortet: en rad, eller två om ordet är för långt (långa ord på andra språk delas vid mellanslaget)
  function namnRad(ctx, s, r) {
    const max = r.w - 6, cx = r.x + r.w / 2;
    if (textW(SMALL, s) <= max) { mitt(ctx, SMALL, s, cx, r.y + 33, '#2a2030'); return; }
    const o = s.split(' '); let a = '', i = 0;
    while (i < o.length - 1 && textW(SMALL, (a + ' ' + o[i]).trim()) <= max) a = (a + ' ' + o[i++]).trim();
    const rader = a ? [a, o.slice(i).join(' ')] : [s];
    rader.forEach((q, k) => { while (q.length > 3 && textW(SMALL, q) > max) q = q.slice(0, -1); mitt(ctx, SMALL, q, cx, r.y + (rader.length > 1 ? 30 : 33) + k * 6, '#2a2030'); });
  }
  function drawValj(ctx, p) {
    const sjuk = p.slag === 'sjuk';
    mitt(ctx, SMALL, sjuk ? $t`${p.besvar.namn} – VAD HJÄLPER?` : $t`PATIENTEN VILL HA ${PLASTERVAL.find((q) => q[0] === p.vill)[1]}`, 190, 159, '#f8eed4');
    const ratt = sjuk ? p.besvar.sak : p.vill;
    p.kort.forEach((k, i) => {
      const r = kortRuta(i, p.kort.length), l = p.visaRatt > 0 && k === ratt && Math.floor(p.visaRatt * 5) % 2 === 0 ? 1 : p.visaRatt > 0.9 && i === p.felKort ? 2 : 0;
      ctx.drawImage(bild('kort' + l, () => malaKort(56, 45, l)), r.x, r.y);
      if (sjuk) ctx.drawImage(bild('sak-' + k, () => malaSak(k)), r.x + 16, r.y + 5);
      else ctx.drawImage(bild('pl-' + k, () => malaPlaster(k)), r.x + 10, r.y + 10);
      namnRad(ctx, sjuk ? SAKER[k] : PLASTERVAL.find((q) => q[0] === k)[1], r);
    });
  }
  function drawSatt(ctx, p) {
    if (!p.satt) mitt(ctx, SMALL, $t('SÄTT PLÅSTRET MITT PÅ SKRAPMÄRKET'), 190, 157, '#f8eed4');
    p.nara ||= malaNara(p.skrap.id, hex(p.look.skin, 0xe0a97f), hex(p.skrap.id === 'arm' ? p.look.shirt : p.look.pants, 0x3a5a8a), p.sar, p.satt);
    ctx.drawImage(p.nara, NARA.x, NARA.y);
    if (!p.satt) {
      const x = NARA.x + p.sar[0], y = NARA.y + p.sar[1], d = 12 + (Math.floor(t * 3) % 2) * 2;
      ctx.fillStyle = '#1a3436'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(x + sx * (d + 4) - (sx > 0 ? 5 : 0), y + sy * d, 6, 2); ctx.fillRect(x + sx * (d + 4), y + sy * d - (sy > 0 ? 4 : 0), 2, 6); }
      ctx.fillStyle = '#ffd23f'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(x + sx * (d + 4) - (sx > 0 ? 5 : 0), y + sy * d, 6, 1); ctx.fillRect(x + sx * (d + 4), y + sy * d - (sy > 0 ? 4 : 0), 1, 5); }
    }
    ctx.drawImage(bild('kort0', () => malaKort(56, 45)), 30, 165); ctx.drawImage(bild('pl-' + p.vill, () => malaPlaster(p.vill)), 40, 175);
    namnRad(ctx, PLASTERVAL.find((q) => q[0] === p.vill)[1], { x: 30, y: 165, w: 56, h: 45 });
  }
  function drawPanel(ctx) {
    ctx.drawImage(bild('panel', malaPanel), XL, PANEL_Y);
    const p = nu;
    if (p && (p.st === 'lyssna' || (p.st === 'paus' && p.sedan === 'valj'))) drawLyssna(ctx, p);
    else if (p && p.st === 'valj') drawValj(ctx, p);
    else if (p && (p.st === 'satt' || (p.st === 'paus' && p.sedan === 'klar'))) drawSatt(ctx, p);
    else {
      const s = p && p.st === 'klar' ? $t('BRA JOBBAT, DOKTORN!') : p && p.st === 'hej' ? $t('VAD KAN DET VARA?') : $t('NÄSTA PATIENT KOMMER …');
      mitt(ctx, BIG, s, 190, 180, p && p.st === 'klar' ? '#ffd23f' : '#a2dacc');
    }
    if (p && ['lyssna', 'valj', 'satt'].includes(p.st)) {      // tålamodet
      const k = Math.max(0, p.t / p.dur);
      ctx.fillStyle = '#17393b'; ctx.fillRect(8, FH - 3, 362, 2); ctx.fillStyle = k > 0.5 ? '#5ad070' : k > 0.25 ? '#f0c030' : '#e8645c'; ctx.fillRect(8, FH - 3, Math.round(362 * k), 2);
    }
  }

  return {
    get worldX() { return BRITS.px; }, get worldY() { return FH - 20; },
    viewMax: { w: WW, h: FH },
    update,
    down(x, y) {
      x -= ox();
      const p = nu; if (done || !p) return;
      if (p.st === 'lyssna') { if (y >= PANEL_Y || (Math.abs(x - BRITS.px) < 30 && y > 90)) lyssna(); return; }
      if (p.st === 'valj') { for (let i = 0; i < p.kort.length; i++) { const r = kortRuta(i, p.kort.length); if (x >= r.x - 2 && x < r.x + r.w + 2 && y >= r.y - 6 && y < r.y + r.h + 6) { valjKort(i); return; } } return; }
      if (p.st === 'satt' && y >= NARA.y - 4 && x >= NARA.x && x <= NARA.x + NARA.w) sattPlaster(x, y);
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (/^[1-6]$/.test(k)) { valjKort(+k - 1); return; }
      if (k === ' ' || k === 'Enter') { if (nu?.st === 'lyssna') lyssna(); else if (nu?.st === 'satt') sattPlaster(NARA.x + nu.sar[0], NARA.y + nu.sar[1]); }
    },
    draw(ctx) {
      const o = ox();
      ctx.setTransform(A.pxs, 0, 0, A.pxs, o * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bild('rum', malaRum), XL, 0);
      for (let i = 0; i < teckningar(); i++) ctx.drawImage(bild('teck' + i, () => malaTeckning(i)), TECKNING_PLATS[i][0], TECKNING_PLATS[i][1]);
      ctx.drawImage(bild('stol', malaStol), STOL.x - 12, STOL.y - 26);
      ctx.fillStyle = 'rgba(20,30,40,.2)'; ctx.fillRect(BRITS.x0 + 4, BRITS.fot, BRITS.x1 - BRITS.x0 - 12, 2);
      ctx.drawImage(bild('brits', malaBrits), BRITS.x0 - 6, 102);
      const folk = [...ute, ...(nasta ? [nasta] : []), ...(nu ? [nu] : [])];
      for (const p of folk) if (p !== nu || p.st === 'gar') continue; else drawPatient(ctx, p);
      const egen = A.avatar?.look || {};
      drawPerson(ctx, JAG.x, JAG.y, { ...egen, kid: false, top: 'doctor', shirt: '#f4f1ea', accent: '#3a7bd5', bag: null, topPrint: null }, nu && nu.st !== 'gar' ? 'left' : 'down', nu?.st === 'klar' ? 11 : Math.sin(t * 2) > 0.9 ? 4 : 0);
      if (nu?.st === 'lyssna' || (nu?.st === 'paus' && nu.sedan === 'valj')) drawStetoskop(ctx);
      for (const p of folk) if (p !== nu || p.st === 'gar') drawPatient(ctx, p);
      const bub = nu && nu.st !== 'gar' ? (nu.st === 'klar' || nu.st === 'gick' ? nu.tack : nu.sager) : '';
      if (bub) bubbla(ctx, BRITS.px, BRITS.sits + 11 - (nu.look.kid ? 25 : 31) - 25, bub, nu.st === 'klar' ? '#e4f8dc' : '#fffaf0');
      if (rad >= 2) { const s = $t`${rad} I RAD`; ctxText(ctx, SMALL, s, 366 - textW(SMALL, s), 144, '#8a2e34'); }
      drawPanel(ctx);
      pops.draw(ctx);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: $t('DOKTORN') });
      if (done) drawTimeUp(ctx, A);
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, rad, hjalpta, teckningar: teckningar(), niva, antalKort: besvar.length,
        nu: nu ? { st: nu.st, slag: nu.slag, besvar: nu.besvar?.id || null, sak: nu.besvar?.sak || null, skrap: nu.skrap?.id || null, vill: nu.vill || null, kort: nu.kort, slaget: nu.slaget, sar: nu.sar || null, t: +nu.t.toFixed(1), nasta: nu.slagen.filter((s) => !s.tagen && s.x > SKARM.ring - 13).map((s) => s.x - SKARM.ring)[0] ?? null } : null,
        nasta: nasta ? nasta.st : null, ute: ute.length }),
      // en patient direkt på britsen: { slag: 'sjuk'|'skrap', besvar, skrap, plaster }
      force: (o = {}) => { nu = nyPatient({ slag: o.besvar ? 'sjuk' : o.skrap ? 'skrap' : undefined, ...o }); nu.x = BRITS.px; startaMoment(nu); if (o.st) nu.st = o.st; return nu.slag; },
      auto: (on) => { auto = !!on; if (!on) nasta = null; },
      lyssna, valjKort, sattPlaster,
      kortSpot: (i) => { const r = kortRuta(i, nu.kort.length); return { x: r.x + r.w / 2 + ox(), y: r.y + r.h / 2, w: r.w, h: r.h }; },
      sarSpot: () => ({ x: NARA.x + nu.sar[0] + ox(), y: NARA.y + nu.sar[1] }), ringSpot: () => ({ x: SKARM.ring + ox(), y: SKARM.mitt }),
      tick: (sec) => { for (let k = 0; k < sec * 60; k++) update(1 / 60); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t, dur: DUR,
    },
  };
}
