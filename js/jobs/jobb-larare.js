// 🍎 LÄRAREN på Pixelskolan (Äppelvägen 7 i Villaområdet) – Nanis önskan 22 dec: «more jobs like doctor and teacher».
// Klassen sitter i två rader framför mig och katedern ligger nertill. Tre moment turas om under lektionen:
//   FRÅGAN    en elev räcker upp handen och undrar något (räknetal, klockan, hur många, vad kommer sen,
//             allmänbildning). Tryck på rätt svar av tre (eller 1–3). Fel svar = avdrag, men man får försöka igen.
//   PROVET    tre uträknade tal: ✓ om talet stämmer, ✗ om det är fel. Hela provet rättat = 2 rätt.
//   MÄRKENA   tre elever önskar varsitt klistermärke (figur och färg). Ta märket på arket, tryck på eleven.
// Väntar eleven för länge tar hen ner handen (missad). Fem rätt i rad = en GULDSTJÄRNA till klassens stjärntavla på
// väggen, som sparas (js/core/larare.js); full tavla = klassfest. Spelarens eget barn sitter i klassen när det är
// skoldag. Första passet står tiden stilla på det första av varje moment, så att man hinner se hur det går till.
import { drawPerson, makeLook, FIRST_NAMES, HAIR } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { planOf, drawShiftHud, drawTimeUp, makePops, abortShift } from './shift.js';
import { play } from '../core/sound.js';
import { toast } from '../core/ui.js';
import { $t } from '../core/i18n.js';
import { lookFor } from '../core/barn.js';
import { I_RAD, TAVLA, FEST_GLAD, rensaLarare, laggStjarnor, barnIKlassen, lektionsdag, nyttProv, blanda } from '../core/larare.js';
import { nyFraga, FIGURER, FARGER } from './larare-fragor.js';
import { FW, FH, KAT, BANK, STJARNPLATS, klassrum, katederSaker, malaBank, marke, litenStjarna } from './larare-art.js';

const LON = 13;
const VUXNA = new Set(['Birgitta', 'Gunnar', 'Sven', 'Agneta', 'Bosse', 'Olga', 'Ivan']);   // (stadens äldre invånare går inte i skolan)
// platserna: fyra bak, tre fram (x = mitten, y = fötterna bakom bänken)
const PLATS = [[118, 104], [186, 104], [254, 104], [322, 104], [150, 148], [220, 148], [290, 148]];
const EGEN = 5;                                      // där sitter spelarens eget barn
const ORDNING = ['fraga', 'fraga', 'prov', 'fraga', 'marken'];
const TID = { fraga: 13, prov: 17, marken: 19 };     // sekunder innan eleverna tröttnar (gånger planens takt)
// tryckytorna på katedern
const SVAR = (i) => ({ x: 8 + i * 114, y: 178, w: 108, h: 32 });
const RAD = (i) => ({ x: 12 + i * 113, y: 178 });
const BOCK = (i, ja) => ({ x: 12 + i * 113 + (ja ? 1 : 55), y: 188, w: 50, h: 22 });
const ARK = (i) => ({ x: 8 + i * 57, y: 178, w: 53, h: 32 });
const inne = (x, y, r, m = 0) => x >= r.x - m && x < r.x + r.w + m && y >= r.y - m && y < r.y + r.h + m;
const STJ = () => { const P = new Pix(7, 7); litenStjarna(P, 0, 0); return P.flush(); };
const FROJD = [$t('Jaha! Tack!'), $t('Nu förstår jag!'), $t('Vad smart!'), $t('Tack för hjälpen!')];

export function makeJobbLarare(A, { onDone } = {}) {
  const g = A.game, P = planOf(A), DUR = P.seconds, NIVA = P.lvl || 1;
  const stats = { ok: 0, fel: 0, miss: 0, boxes: 0 };
  const pops = makePops();
  let t = 0, done = false, doneT = 0, reported = false, auto = true, nr = 0, streak = 0, paus = 0.9;
  let seed = ((g?.day || 1) * 4517 + (g?.jobs?.larare | 0) * 977 + 2203) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const ri = (n) => Math.floor(rnd() * n);
  const nyborjare = !((g?.jobs?.larare | 0) > 0), sett = new Set(), sedda = new Set();
  const barn = barnIKlassen(g), TITEL = lektionsdag(g) ? $t('PIXELSKOLAN') : $t('LÄXHJÄLPEN');
  const tavla = rensaLarare(g?.larare).stjarnor;     // stjärnorna som satt på tavlan när lektionen började
  const takt = Math.max(0.6, P.pace || 1);

  // ---------- klassen ----------
  const namnen = blanda(rnd, FIRST_NAMES.filter((n) => !VUXNA.has(n) && textW(SMALL, n) <= BANK.w - 12));
  const klass = PLATS.map(([x, y], i) => {
    if (i === EGEN && barn) return { x, y, namn: barn.namn, look: lookFor(barn, g.day), egen: true, fr: 0, frT: 0, sa: null, saT: 0 };
    const L = makeLook(rnd);
    const look = { ...L, hair: HAIR[[0, 2, 4, 5, 6, 7, 10][ri(7)]], kid: true, build: 4, beard: false, bag: null, phones: false, hat: null, glasses: rnd() < 0.2 ? 'round' : false, style: L.style === 'bald' ? 'short' : L.style, blush: true };
    return { x, y, namn: namnen[i % namnen.length] || '', look, egen: false, fr: 0, frT: 0, sa: null, saT: 0 };
  });
  const bankar = klass.map((e, i) => malaBank(e.namn, i + (g?.day | 0), e.egen));
  const stjImg = STJ(), stjarnor = [];               // guldstjärnor på väg till tavlan
  let flyger = null;                                 // klistermärket på väg till eleven
  const jubla = (e, txt = null, T = 1.3) => { e.fr = 10; e.frT = T; if (txt) { e.sa = txt; e.saT = T; } };

  // ---------- uppgifterna ----------
  let upp = null;    // { typ, t, dur, stilla, st: 'aktiv'|'klar', k, … }
  function ny(typ, d = {}) {
    const dur = TID[typ] * takt;
    upp = { typ, t: dur, dur, stilla: nyborjare && !sett.has(typ), st: 'aktiv', k: 0, fel: 0, ...d };
    sett.add(typ);
    if (typ === 'fraga') {
      upp.f = d.f || nyFraga(rnd, NIVA, sedda, d.slag || null);
      // (frågor med bild ställs från första raden: där får bubblan plats på telefonen)
      upp.elev = d.elev ?? (barn && nr % 5 === 1 ? EGEN : upp.f.bild ? 4 + ri(3) : ri(klass.length)); upp.bort = new Set();
      play('knock');
    } else if (typ === 'prov') {
      upp.elev = d.elev ?? (barn && nr % 10 === 2 ? EGEN : ri(klass.length)); upp.rader = d.rader || nyttProv(rnd, NIVA);
      play('slide');
    } else {
      upp.vill = blanda(rnd, klass.map((_, i) => i)).slice(0, 3).map((elev) => ({ elev, figur: FIGURER[ri(FIGURER.length)], farg: FARGER[ri(FARGER.length)], fick: false }));
      for (let i = 1; i < 3; i++) while (upp.vill.slice(0, i).some((v) => v.figur === upp.vill[i].figur && v.farg === upp.vill[i].farg)) upp.vill[i].farg = FARGER[ri(FARGER.length)];
      // arket: de önskade och lika många som liknar dem (samma figur i en annan färg)
      const ark = upp.vill.map(({ figur, farg }) => ({ figur, farg }));
      while (ark.length < 6) { const m = { figur: upp.vill[ark.length - 3].figur, farg: FARGER[ri(FARGER.length)] }; if (!ark.some((q) => q.figur === m.figur && q.farg === m.farg)) ark.push(m); else if (rnd() < 0.3) m.figur = FIGURER[ri(FIGURER.length)], ark.some((q) => q.figur === m.figur && q.farg === m.farg) || ark.push(m); }
      upp.ark = blanda(rnd, ark); upp.vald = -1;
      play('ding');
    }
    nr++;
  }
  function ratt(x, y, n = 1) {
    stats.ok += n;
    pops.add(x, y, `+${LON * n} kr`, '#ffd23f'); play('ok');
    streak++;
    if (streak % I_RAD === 0) {
      stats.boxes++; play('fanfare');
      pops.add(FW / 2, 60, $t('GULDSTJÄRNA!'), '#ffd23f');
      const q = STJARNPLATS((tavla + stats.boxes - 1) % TAVLA);
      stjarnor.push({ x0: x, y0: y, x1: q.x, y1: q.y, k: 0, plats: (tavla + stats.boxes - 1) % TAVLA });
    }
  }
  function fel(x, y, txt) { stats.fel++; streak = 0; upp.fel++; upp.stilla = false; play('miss'); pops.add(x, y, txt, '#ff8a7a'); }
  const klar = (T = 1.1) => { upp.st = 'klar'; upp.k = T; };

  function svara(i) {
    if (done || !upp || upp.typ !== 'fraga' || upp.st !== 'aktiv' || i < 0 || i > 2 || upp.bort.has(i)) return null;
    const e = klass[upp.elev], q = SVAR(i);
    if (i === upp.f.ratt) { upp.valt = i; ratt(e.x, e.y - 48); jubla(e, FROJD[ri(FROJD.length)]); klar(); return 'ok'; }
    upp.bort.add(i); fel(q.x + 56, q.y - 6, $t('INTE RIKTIGT'));
    e.sa = $t('Hmm … är det så?'); e.saT = 1;
    return 'fel';
  }
  function bocka(i, ja) {
    if (done || !upp || upp.typ !== 'prov' || upp.st !== 'aktiv') return null;
    const r = upp.rader[i]; if (!r || r.satt !== null) return null;
    const b = BOCK(i, ja), rattSvar = ja === r.stammer;
    r.satt = rattSvar ? 'ok' : 'fel'; upp.stilla = false;
    if (rattSvar) play('click'); else fel(b.x + 25, b.y - 14, r.stammer ? $t('DET STÄMMER JU') : $t`DET BLIR ${r.svar}`);
    if (upp.rader.every((q) => q.satt !== null)) {
      const e = klass[upp.elev];
      if (upp.fel < 3) { ratt(e.x, e.y - 48, upp.fel ? 1 : 2); jubla(e, upp.fel ? $t('Tack!') : $t('Alla rätt rättade!')); }
      klar(1.3);
    }
    return rattSvar ? 'ok' : 'fel';
  }
  function taMarke(i) {
    if (done || !upp || upp.typ !== 'marken' || upp.st !== 'aktiv' || !upp.ark[i]) return null;
    upp.vald = upp.vald === i ? -1 : i; upp.stilla = false; play('click');
    return upp.vald;
  }
  function geTill(n) {
    if (done || !upp || upp.typ !== 'marken' || upp.st !== 'aktiv') return null;
    const v = upp.vill.find((q) => q.elev === n && !q.fick), e = klass[n];
    if (!v) return null;
    if (upp.vald < 0) { pops.add(e.x, e.y - 52, $t('TA ETT MÄRKE FÖRST'), '#fff8ec'); return 'tom'; }
    const m = upp.ark[upp.vald];
    if (m.figur !== v.figur || m.farg !== v.farg) { fel(e.x, e.y - 52, $t('INTE DET MÄRKET')); upp.vald = -1; return 'fel'; }
    const a = ARK(upp.vald);
    flyger = { img: marke(m.figur, m.farg), x0: a.x + 20, y0: a.y + 9, x1: e.x - 7, y1: e.y - 13, k: 0 };
    upp.ark[upp.vald] = null; upp.vald = -1; v.fick = true;
    ratt(e.x, e.y - 48); jubla(e);
    if (upp.vill.every((q) => q.fick)) klar();
    return 'ok';
  }

  function update(dt) {
    pops.update(dt);
    for (const e of klass) { if (e.frT > 0 && (e.frT -= dt) <= 0) e.fr = 0; if (e.saT > 0 && (e.saT -= dt) <= 0) e.sa = null; }
    for (const s of stjarnor) s.k = Math.min(1, s.k + dt * 1.1);
    if (flyger && (flyger.k += dt * 3) >= 1) flyger = null;
    if (done) {
      doneT += dt;
      if (doneT > 1.2 && !reported) { reported = true; slut(); onDone?.({ ...stats }); }
      return;
    }
    // (första gången för varje moment står också passets tid stilla, högst 25 sekunder)
    if (upp?.stilla) { if ((upp.vantat = (upp.vantat || 0) + dt) > 25) upp.stilla = false; else return; }
    t += dt;
    if (t >= DUR) { done = true; play('fanfare'); return; }
    if (!upp) { if (auto && (paus -= dt) <= 0) ny(ORDNING[nr % ORDNING.length]); return; }
    if (upp.st === 'klar') { if ((upp.k -= dt) <= 0) { upp = null; paus = 0.45 * takt; } return; }
    upp.t -= dt;
    if (upp.t <= 0) {
      const n = upp.typ === 'marken' ? upp.vill.filter((v) => !v.fick).length : 1, e = klass[upp.typ === 'marken' ? upp.vill.find((v) => !v.fick).elev : upp.elev];
      stats.miss += n; streak = 0; play('miss');
      pops.add(e.x, e.y - 52, $t('FÖR SENT …'), '#ff8a7a');
      upp.sen = true; klar(1);
    }
  }
  // efter lektionen: stjärnorna sätts upp på tavlan (sparas), klassfesten och det egna barnets stolthet
  function slut() {
    if (!g) return;
    if (stats.boxes > 0) {
      const r = laggStjarnor(g, stats.boxes);
      if (r.fest) { g.glad?.(FEST_GLAD, '', 'klassfest', FEST_GLAD); play('fanfare'); toast($t`🎉 Stjärntavlan är full – klassfest! +${FEST_GLAD} 😊`, 'good'); }
      else toast($t`⭐ Klassens stjärntavla: ${r.stjarnor} av ${TAVLA}`, 'good');
    }
    if (barn && stats.ok > 0 && g.glad?.(1, '', 'larare', 1)) toast($t`🎒 ${barn.namn} är stolt över att du är läraren! +1 😊`, 'good');
    g.save?.();
  }

  // ---------- bilden ----------
  function ruta(ctx, x, y, w, h, [hi, mid, lo], kant = '#3a2214') {
    ctx.fillStyle = 'rgba(30,16,10,.3)'; ctx.fillRect(x + 2, y + h, w - 1, 2);
    ctx.fillStyle = kant; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = mid; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = hi; ctx.fillRect(x + 1, y + 1, w - 2, 1); ctx.fillRect(x + 1, y + 1, 1, h - 3);
    ctx.fillStyle = lo; ctx.fillRect(x + 1, y + h - 3, w - 2, 2);
  }
  const mitt = (ctx, s, cx, y, farg, bredd = 999) => { const F = textW(BIG, s) <= bredd ? BIG : SMALL; ctxText(ctx, F, s, Math.round(cx - textW(F, s) / 2), y + (F === BIG ? 0 : 1), farg); };
  // pratbubblan: ljus ruta med mörk kant och en pil ner mot eleven; rita(x, y) fyller den
  function bubbla(ctx, cx, spets, w, h, rita) {
    const x = Math.round(Math.max(4, Math.min(FW - w - 4, cx - w / 2))), y = spets - h - 4;
    ctx.fillStyle = 'rgba(42,31,58,.25)'; ctx.fillRect(x + 2, y + h, w - 2, 2);
    ctx.fillStyle = '#3a2f4a'; ctx.fillRect(x + 1, y - 1, w - 2, h + 2); ctx.fillRect(x - 1, y + 1, w + 2, h - 2); ctx.fillRect(x, y, w, h); ctx.fillRect(cx - 3, y + h, 7, 2); ctx.fillRect(cx - 2, y + h + 2, 5, 1); ctx.fillRect(cx - 1, y + h + 3, 3, 1);
    ctx.fillStyle = '#fff8ec'; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2); ctx.fillRect(cx - 2, y + h, 5, 1); ctx.fillRect(cx - 1, y + h + 1, 3, 1); ctx.fillRect(cx, y + h + 2, 1, 1);
    rita(x, y);
  }
  function klocka(ctx, cx, cy, h, m) {
    for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const r = Math.hypot(x, y); if (r > 11.4) continue; ctx.fillStyle = r > 9.6 ? (x + y < 0 ? '#5890e8' : '#1c4086') : '#fffdf7'; ctx.fillRect(cx + x, cy + y, 1, 1); }
    ctx.fillStyle = '#6a6470'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillRect(cx + Math.round(Math.sin(a) * 8), cy - Math.round(Math.cos(a) * 8), 1, 1); }
    const v = (a, len, c) => { ctx.fillStyle = c; for (let i = 0; i <= len; i++) ctx.fillRect(cx + Math.round(Math.sin(a) * i), cy - Math.round(Math.cos(a) * i), 1, 1); };
    v(m / 60 * Math.PI * 2, 7, '#3a7bd5'); v((h % 12 + m / 60) / 12 * Math.PI * 2, 4, '#c02a34');
    ctx.fillStyle = '#2a1f3a'; ctx.fillRect(cx, cy, 1, 1);
  }
  function fragebubbla(ctx) {
    const e = klass[upp.elev], f = upp.f, spets = e.y - 29, F = textW(BIG, f.q) <= 250 ? BIG : SMALL, tw = textW(F, f.q), b = f.bild;
    if (!b) { bubbla(ctx, e.x, spets, tw + 14, 17, (x, y) => ctxText(ctx, F, f.q, x + 7, y + 5, '#2a1f3a')); return; }
    if (b.typ === 'klocka') { bubbla(ctx, e.x, spets, tw + 42, 27, (x, y) => { klocka(ctx, x + 15, y + 13, b.h, b.m); ctxText(ctx, F, f.q, x + 34, y + 10, '#2a1f3a'); }); return; }
    const n = b.typ === 'antal' ? b.n : b.serie.length + 1, per = b.typ === 'antal' ? Math.min(n, 6) : n, rader = Math.ceil(n / per), w = Math.max(tw + 14, per * 17 + 10);
    bubbla(ctx, e.x, spets, w, 14 + rader * 17, (x, y) => {
      ctxText(ctx, F, f.q, x + ((w - tw) >> 1), y + 4, '#2a1f3a');
      const x0 = x + ((w - per * 17) >> 1);
      for (let i = 0; i < n; i++) {
        const xx = x0 + (i % per) * 17 + 1, yy = y + 13 + Math.floor(i / per) * 17, m = b.typ === 'antal' ? b : b.serie[i];
        if (m) ctx.drawImage(marke(m.figur, m.farg), xx, yy);
        else { ctx.fillStyle = '#d8ccb8'; ctx.fillRect(xx, yy, 15, 15); ctx.fillStyle = '#efe4d0'; ctx.fillRect(xx + 1, yy + 1, 13, 13); ctxText(ctx, BIG, '?', xx + 5, yy + 4, '#8a4ab8'); }
      }
    });
  }
  // handen i luften: ärmen och handen bredvid huvudet, med figurernas mörka kontur
  function racker(ctx, e, v) {
    const x = e.x + 8 + v, y = e.y - 31;
    ctx.fillStyle = '#2a1f3a'; ctx.fillRect(x - 1, y - 1, 5, 1); ctx.fillRect(x - 2, y, 7, 5); ctx.fillRect(x - 1, y + 5, 5, 16);
    ctx.fillStyle = e.look.skin; ctx.fillRect(x - 1, y, 5, 5); ctx.fillRect(x, y + 5, 3, 3); ctx.fillStyle = '#2a1f3a'; ctx.fillRect(x + 1, y, 1, 2);
    ctx.fillStyle = e.look.shirt; ctx.fillRect(x, y + 8, 3, 13); ctx.fillStyle = 'rgba(42,31,58,.25)'; ctx.fillRect(x + 2, y + 1, 1, 20);
  }
  function drawKlass(ctx) {
    klass.forEach((e, i) => {
      const fragar = upp && upp.st === 'aktiv' && upp.typ === 'fraga' && upp.elev === i;
      const vill = upp?.typ === 'marken' ? upp.vill.find((v) => v.elev === i) : null;
      const fr = e.frT > 0 ? e.fr : Math.sin(t * 1.3 + i * 1.7) > 0.9 ? 4 : 0;
      const hopp = e.frT > 0 && e.fr === 10 ? Math.abs(Math.round(Math.sin(e.frT * 12) * 2)) : 0;
      ctx.fillStyle = 'rgba(30,16,10,.22)'; ctx.fillRect(e.x - 25, e.y + 13, BANK.w + 3, 3);
      drawPerson(ctx, e.x, e.y - hopp, e.look, 'down', fr);
      if (fragar) racker(ctx, e, Math.sin(t * 7) > 0 ? 1 : 0);
      ctx.drawImage(bankar[i], e.x - (BANK.w >> 1), e.y - 10);
      if (vill?.fick && !(flyger && flyger.x1 === e.x - 7)) ctx.drawImage(marke(vill.figur, vill.farg), e.x - 7, e.y - 13);
      if (e.egen) { ctx.fillStyle = '#e85078'; const hx = e.x + 20, hy = e.y + 2; ctx.fillRect(hx, hy, 2, 2); ctx.fillRect(hx + 3, hy, 2, 2); ctx.fillRect(hx, hy + 1, 5, 2); ctx.fillRect(hx + 1, hy + 3, 3, 1); ctx.fillRect(hx + 2, hy + 4, 1, 1); }
    });
  }
  function drawBubblor(ctx) {
    if (upp?.st === 'aktiv') {
      if (upp.typ === 'fraga' && !klass[upp.elev].sa) fragebubbla(ctx);
      if (upp.typ === 'marken') for (const v of upp.vill) if (!v.fick) { const e = klass[v.elev], gung = Math.round(Math.sin(t * 4 + v.elev) * 0.8); bubbla(ctx, e.x, e.y - 28 + gung, 19, 17, (x, y) => ctx.drawImage(marke(v.figur, v.farg), x + 2, y + 1)); }
    }
    for (const e of klass) if (e.sa) { const F = textW(BIG, e.sa) <= 150 ? BIG : SMALL, w = textW(F, e.sa) + 12; bubbla(ctx, e.x, e.y - 29, w, 16, (x, y) => ctxText(ctx, F, e.sa, x + 6, y + 5, '#2a1f3a')); }
  }
  function drawKateder(ctx) {
    ctx.drawImage(katederSaker(), FW - 22, KAT + 3);
    const rubrik = !upp ? $t('SNART RÄCKER NÅGON UPP HANDEN …') : upp.typ === 'fraga' ? $t`SVARA ${klass[upp.elev].namn}` : upp.typ === 'prov' ? $t`RÄTTA PROVET: ${klass[upp.elev].namn}` : upp.vald >= 0 ? $t('TRYCK PÅ ELEVEN SOM VILL HA MÄRKET') : $t('TA RÄTT MÄRKE PÅ ARKET');
    ctxText(ctx, SMALL, rubrik, 11, KAT + 5, '#2a160a'); ctxText(ctx, SMALL, rubrik, 10, KAT + 4, '#ffe9bc');
    if (streak >= 1) for (let i = 0; i < I_RAD; i++) { ctx.globalAlpha = i < (streak % I_RAD || (upp?.st === 'klar' ? I_RAD : 0)) ? 1 : 0.22; ctx.drawImage(stjImg, 288 + i * 8, KAT + 3); ctx.globalAlpha = 1; }
    if (!upp) return;
    const puls = upp.stilla && Math.sin(t * 6) > 0;
    if (upp.typ === 'fraga') upp.f.svar.forEach((s, i) => {
      const r = SVAR(i), bort = upp.bort.has(i), valt = upp.st === 'klar' && i === upp.f.ratt;
      ruta(ctx, r.x, r.y, r.w, r.h, valt ? ['#d4f8c4', '#92dc84', '#58b05a'] : bort ? ['#a89888', '#8a7a6c', '#6e6056'] : [['#fff6c8', '#ffe48a', '#dcb850'], ['#ffdcea', '#fbb4d0', '#d887a8'], ['#d6efff', '#a8d6f6', '#78acd4']][i], puls ? '#fff8ec' : '#3a2214');
      if (typeof s === 'string') mitt(ctx, s, r.x + r.w / 2, r.y + 12, bort ? '#5a4c44' : '#2a1f3a', r.w - 10);
      else { ctx.globalAlpha = bort ? 0.4 : 1; ctx.drawImage(marke(s.figur, s.farg), r.x + (r.w >> 1) - 8, r.y + 8); ctx.globalAlpha = 1; }
    });
    else if (upp.typ === 'prov') {
      ruta(ctx, 6, KAT + 10, 342, 36, ['#ffffff', '#fdf9ee', '#d8d0bc'], '#6a5a44');
      ctx.fillStyle = '#b8d0ea'; for (let y = KAT + 17; y < KAT + 44; y += 7) ctx.fillRect(8, y, 338, 1);
      ctx.fillStyle = '#f0a8a8'; for (const x of [10, 121, 234]) ctx.fillRect(x, KAT + 12, 1, 31);
      upp.rader.forEach((r, i) => {
        const p = RAD(i), s = `${r.text} = ${r.visat}`, w = textW(BIG, s);
        ctx.fillStyle = '#fdf9ee'; ctx.fillRect(p.x + 51 - (w >> 1), p.y, w + 4, 9);
        ctxText(ctx, BIG, s, p.x + 53 - (w >> 1), p.y + 1, '#2a3f7a');
        for (const ja of [true, false]) {
          const b = BOCK(i, ja), facit = r.satt !== null && ja === r.stammer, slackt = r.satt !== null && !facit;
          ruta(ctx, b.x, b.y, b.w, b.h, slackt ? ['#e4dccc', '#d4cabc', '#bcb0a0'] : ja ? ['#c8f4b8', '#86d87a', '#4fa852'] : ['#ffc8bc', '#f48878', '#c45048'], puls ? '#ffd23f' : slackt ? '#a89c8c' : ja ? '#1e5a2a' : '#6a1a1e');
          ctx.fillStyle = slackt ? '#a89c8c' : ja ? '#0e4a1c' : '#5a1014';
          const cx = b.x + 25, cy = b.y + 10;
          if (ja) for (let k = 0; k < 12; k++) ctx.fillRect(cx - 6 + k, k < 4 ? cy + k : cy + 6 - (k - 1), 2, 3);
          else for (let k = 0; k < 10; k++) { ctx.fillRect(cx - 5 + k, cy - 5 + k, 2, 2); ctx.fillRect(cx + 4 - k, cy - 5 + k, 2, 2); }
        }
      });
    } else {
      upp.ark.forEach((m, i) => {
        const r = ARK(i), vald = upp.vald === i;
        ruta(ctx, r.x, r.y - (vald ? 3 : 0), r.w, r.h, m ? (vald ? ['#ffffff', '#fff2b0', '#e8c860'] : ['#ffffff', '#fdf9ee', '#d8d0bc']) : ['#c8b89c', '#b8a688', '#9c8a6c'], vald || (puls && m) ? '#ffd23f' : '#6a5a44');
        if (m) ctx.drawImage(marke(m.figur, m.farg), r.x + 19, r.y + 8 - (vald ? 3 : 0));
      });
    }
    if (upp.st === 'aktiv') {
      const k = Math.max(0, upp.t / upp.dur);
      ctx.fillStyle = '#2a160a'; ctx.fillRect(8, FH - 4, 338, 3); ctx.fillStyle = k > 0.5 ? '#6ac85a' : k > 0.25 ? '#f0c030' : '#f06848'; ctx.fillRect(9, FH - 3, Math.round(336 * k), 1);
    }
  }
  function drawJag(ctx) {
    const look = A.avatar?.look || makeLook();
    ctx.fillStyle = 'rgba(30,16,10,.26)'; ctx.fillRect(36, 158, 17, 3);
    drawPerson(ctx, 44, 160, { ...look, bag: null }, upp?.st === 'klar' && !upp.sen ? 'down' : 'right', upp?.st === 'klar' && !upp.sen ? 10 : Math.sin(t * 1.5) > 0.93 ? 4 : 0);
  }
  function drawTavla(ctx) {
    for (let i = 0; i < tavla; i++) { const q = STJARNPLATS(i); ctx.drawImage(stjImg, q.x, q.y); }
    for (const s of stjarnor) if (s.k >= 1) ctx.drawImage(stjImg, s.x1, s.y1);
  }
  function drawFlyg(ctx) {
    for (const s of stjarnor) if (s.k < 1) { const k = s.k * s.k * (3 - 2 * s.k), x = Math.round(s.x0 + (s.x1 - s.x0) * k), y = Math.round(s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * 14); ctx.fillStyle = 'rgba(255,240,170,.35)'; ctx.fillRect(x - 2, y + 2, 11, 3); ctx.fillRect(x + 2, y - 2, 3, 11); ctx.drawImage(stjImg, x, y); }
    if (flyger) { const k = Math.min(1, flyger.k); ctx.drawImage(flyger.img, Math.round(flyger.x0 + (flyger.x1 - flyger.x0) * k), Math.round(flyger.y0 + (flyger.y1 - flyger.y0) * k - Math.sin(k * Math.PI) * 10)); }
  }

  return {
    get worldX() { return 44; }, get worldY() { return 160; },
    update,
    down(x, y) {
      if (done || !upp || upp.st !== 'aktiv') return;
      if (upp.typ === 'fraga') { for (let i = 0; i < 3; i++) if (inne(x, y, SVAR(i), 2)) { svara(i); return; } }
      else if (upp.typ === 'prov') { for (let i = 0; i < 3; i++) for (const ja of [true, false]) if (inne(x, y, BOCK(i, ja), 2)) { bocka(i, ja); return; } }
      else {
        for (let i = 0; i < 6; i++) if (inne(x, y, ARK(i), 2)) { taMarke(i); return; }
        // närmaste eleven som väntar på ett märke (bubblan, eleven eller bänken)
        let bast = -1, d0 = 44;
        for (const v of upp.vill) if (!v.fick) { const e = klass[v.elev], d = Math.abs(x - e.x) > 30 || y < e.y - 60 || y > e.y + 16 ? 99 : Math.hypot(x - e.x, (y - (e.y - 18)) * 0.8); if (d < d0) { d0 = d; bast = v.elev; } }
        if (bast >= 0) geTill(bast);
      }
    },
    key(k) {
      if (k === 'Escape' && !done) { abortShift(A); return; }
      if (!/^[1-6]$/.test(k) || !upp) return;
      if (upp.typ === 'fraga') svara(+k - 1); else if (upp.typ === 'marken') taMarke(+k - 1);
      else { const i = upp.rader.findIndex((r) => r.satt === null); if (k === '1' || k === '2') bocka(i, k === '1'); }
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(klassrum(), 0, 0);
      drawTavla(ctx);
      drawKlass(ctx);
      drawJag(ctx);
      drawKateder(ctx);
      drawBubblor(ctx);
      drawFlyg(ctx);
      pops.draw(ctx);
      drawShiftHud(ctx, A, { t, dur: DUR, ok: stats.ok, fel: stats.fel + stats.miss, title: TITEL });
      if (done) { ctx.fillStyle = 'rgba(40,90,86,.45)'; ctx.fillRect(0, 0, FW, Math.min(FH, doneT * 300)); drawTimeUp(ctx, A); }
    },
    _debug: {
      stats,
      state: () => ({ t: +t.toFixed(2), done, stats: { ...stats }, streak, titel: TITEL, tavla, nyborjare, klass: klass.map((e) => ({ namn: e.namn, egen: e.egen, x: e.x, y: e.y })),
        upp: upp && { typ: upp.typ, st: upp.st, t: +upp.t.toFixed(1), stilla: upp.stilla, elev: upp.elev, f: upp.f && { ...upp.f }, rader: upp.rader?.map((r) => ({ ...r })), vill: upp.vill?.map((v) => ({ ...v })), ark: upp.ark?.map((m) => m && { ...m }), vald: upp.vald } }),
      auto: (on) => { auto = !!on; if (!on) upp = null; },
      force: (typ, d) => { ny(typ, d); },
      svara, bocka, taMarke, geTill,
      svarSpot: (i) => { const r = SVAR(i); return { x: r.x + 56, y: r.y + 17 }; }, bockSpot: (i, ja) => { const r = BOCK(i, ja); return { x: r.x + 25, y: r.y + 11 }; }, arkSpot: (i) => { const r = ARK(i); return { x: r.x + 27, y: r.y + 17 }; }, elevSpot: (i) => ({ x: klass[i].x, y: klass[i].y - 18 }),
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) update(1 / 30); },
      finish: () => { t = DUR - 0.01; update(0.02); for (let k = 0; k < 60; k++) update(0.05); },
      time: () => t,
    },
  };
}
