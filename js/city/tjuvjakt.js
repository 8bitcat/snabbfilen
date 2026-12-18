// 🚨 TJUVJAKTEN – efter ett polispass väntar ett larm ute i staden (Carl 2026-12-19: "kan du också göra
// så att man i polisjobbet får jaga tjuvar i staden?").
//
// När polispasset (js/jobs/jobb-polis.js) är klart med minst ett rätt svar sätts g.polis.larm = g.day. Nästa
// gång man kommer ut i staden samma dag dyker en tjuv upp en bit bort: randig tröja, svart mössa och en röd
// väska han har snott. Tryck på tjuven så springer figuren efter (även på cykel, moppe eller i bil – då går
// det fortare). Tjuven springer ifrån en, men måste stanna och pusta ibland. Hinner man fram innan tiden
// är slut: +50 kr, glädje och en tjuv till i g.polis.fangade. Fem tjuvar ger meriten 🚓 Tjuvfångare.
// Går man in i ett hus mitt i jakten väntar larmet kvar och tjuven är tillbaka när man kommer ut.
//
// Kontrakt: createTjuvjakt({ game, me, walkable, walkTo, stop, attract }) → { start(), aktiv(), at(x, y),
//   folj(on), update(dt), items(), hud(ctx, cx, cy, VW, VH), talks(), _debug }
//   game() = spelet, me() = { x, y, fart } (figuren), walkable(x, y), walkTo(x, y), stop() = gångmotorn
import { drawPerson } from '../core/people.js';
import { SMALL, ctxText, textW } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { toast } from '../core/ui.js';
import { play } from '../core/sound.js';

export const TID = 75, BELONING = 50, FANGA = 13, MERIT_VID = 5;
const LOOK = {
  skin: '#d9a77c', hair: '#2b1d14', style: 'short', hat: 'beanie', cap: '#26242c',
  top: 'stripes', shirt: '#f4f1ea', accent: '#26242c', bottom: 'pants', pants: '#3a3f4e', shoes: '#1d1b20',
  glasses: false, beard: 'stubble', phones: false, bag: 'shoulder', bagColor: '#d9433b', build: 5, blush: false, kid: false,
};
const FLY = [$t('Du tar mig aldrig!'), $t('Försök ta mig då!'), $t('Ha ha, för långsam!'), $t('Jag är snabbare än polisen!')];
const PUST = [$t('Puh … måste pusta …'), $t('Flås … flås …'), $t('Vänta lite … håll i …')];
const FAST = [$t('FÖRLÅT! Jag lämnar tillbaka väskan!'), $t('Okej, okej – du tog mig!'), $t('Aj då. Snyggt sprunget, konstapeln!')];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createTjuvjakt({ game, me, walkable, walkTo, stop, attract = () => false }) {
  let T = null;          // tjuven: { x, y, dir, ang, vald, pust, nastaPust, t, fas, sag, sagT, fast }
  let folj = false, foljT = 0;
  const ledig = (x, y) => { try { return !!walkable(x, y); } catch { return false; } };

  function start() {
    const g = game();
    if (!g?.polis || attract() || T) return false;
    if ((g.polis.larm | 0) !== (g.day | 0) || !g.polis.larm) return false;
    const p = me();
    // en ledig plats 70–110 px bort, gärna i bild (sidled först)
    for (let i = 0; i < 60; i++) {
      const a = (i * 2.39996) % (Math.PI * 2), r = 70 + (i % 5) * 10;
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.6;
      if (ledig(x, y) && ledig(x, y - 4)) {
        T = { x, y, dir: 'down', ang: a, vald: 0, pust: 0, nastaPust: 3.5 + Math.random() * 2.5, t: TID, fas: 0, sag: pick(FLY), sagT: 2.4, fast: 0 };
        play('fel');
        toast($t('🚨 Larm! En tjuv har snott en väska i staden – tryck på tjuven för att springa efter.'), 'good');
        return true;
      }
    }
    return false;
  }

  function avsluta() { T = null; folj = false; const g = game(); if (g?.polis) { g.polis.larm = 0; g.save?.(); } }

  function fangad() {
    const g = game();
    T.fast = 2.6; T.sag = pick(FAST); T.sagT = 2.6; folj = false; stop?.();
    if (!g) return;
    g.polis.fangade = (g.polis.fangade | 0) + 1;
    g.money += BELONING; g.earned = (g.earned || 0) + BELONING;
    const glad = g.glad?.(3, $t('Tog fast en tjuv'), 'tjuvjakt', 6) || 0;
    play('fanfare');
    toast(`${$t`🚓 Du tog tjuven! Väskan är tillbaka hos ägaren. +${BELONING} kr`}${glad ? ` 😊 +${glad}` : ''}`, 'good');
    if (g.polis.fangade >= MERIT_VID) g.merit?.('tjuvjakt', 1);
    g.polis.larm = 0; g.save?.();
  }

  function update(dt) {
    if (!T) return;
    T.fas += dt;
    if (T.sagT > 0) T.sagT -= dt;
    if (T.fast > 0) { T.fast -= dt; T.dir = 'down'; if (T.fast <= 0) T = null; return; }
    T.t -= dt;
    if (T.t <= 0) { play('fel'); toast($t('💨 Tjuven kom undan den här gången. Nästa polispass ger ett nytt larm.'), 'bad'); avsluta(); return; }
    const p = me(), dx = T.x - p.x, dy = T.y - p.y, d = Math.hypot(dx, dy);
    if (d < FANGA) { fangad(); return; }
    // figuren springer efter: nytt mål var 0,3 s
    if (folj) { foljT -= dt; if (foljT <= 0) { foljT = 0.3; walkTo(T.x, T.y); } }
    // pusta: när man är nära måste tjuven stanna en stund ibland
    if (T.pust > 0) { T.pust -= dt; return; }
    T.nastaPust -= dt;
    if (T.nastaPust <= 0 && d < 150) { T.pust = 1.3; T.nastaPust = 3.5 + Math.random() * 2.5; T.sag = pick(PUST); T.sagT = 1.3; return; }
    // välj riktning: bort från figuren, helst samma håll som förut, och bara dit det går att springa
    T.vald -= dt;
    if (T.vald <= 0) {
      T.vald = 0.25;
      const bort = Math.atan2(dy, dx);
      let bast = null, poang = -1e9;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
        if (!ledig(T.x + cx * 8, T.y + cy * 8) || !ledig(T.x + cx * 24, T.y + cy * 24)) continue;
        const s = Math.cos(a - bort) * 2 + Math.cos(a - T.ang) * 0.9 + (ledig(T.x + cx * 48, T.y + cy * 48) ? 0.5 : 0);
        if (s > poang) { poang = s; bast = a; }
      }
      if (bast === null) { T.pust = 0.6; return; }   // instängd: står still en stund
      T.ang = bast;
    }
    const fart = d < 140 ? 84 : d > 220 ? 40 : 66;
    const nx = T.x + Math.cos(T.ang) * fart * dt, ny = T.y + Math.sin(T.ang) * fart * dt;
    if (ledig(nx, ny)) { T.x = nx; T.y = ny; } else T.vald = 0;
    const cx = Math.cos(T.ang), cy = Math.sin(T.ang);
    T.dir = Math.abs(cx) > Math.abs(cy) ? (cx < 0 ? 'left' : 'right') : cy < 0 ? 'up' : 'down';
    if (T.sagT <= 0 && Math.random() < dt * 0.12) { T.sag = pick(FLY); T.sagT = 2; }
  }

  function items() {
    if (!T) return [];
    const springer = T.fast <= 0 && T.pust <= 0;
    const f = springer ? [1, 3, 2, 3][Math.floor(T.fas * 10) % 4] : 0;
    const x = Math.round(T.x), y = Math.round(T.y);
    return [{ y: T.y, kind: 'tjuv', draw: (ctx) => {
      // markskugga och ett blinkande utropstecken som visar var tjuven är
      ctx.fillStyle = 'rgba(42,28,30,0.28)'; ctx.fillRect(x - 5, y - 1, 10, 2);
      drawPerson(ctx, x, y, LOOK, T.dir, f);
      if (T.fast <= 0 && Math.floor(T.fas * 3) % 2 === 0) {
        ctx.fillStyle = '#17151a'; ctx.fillRect(x - 2, y - 52, 5, 9);
        ctx.fillStyle = '#e8473f'; ctx.fillRect(x - 1, y - 51, 3, 5); ctx.fillRect(x - 1, y - 45, 3, 1);
      }
    } }];
  }

  // pratbubblan (ritas av staden med sayBubble, som fotgängarnas repliker)
  const talks = () => (T && T.sagT > 0 ? [{ x: T.x, y: T.y - 44, text: T.sag }] : []);

  // skärmlagret: tidsskylten och en pil i kanten när tjuven inte syns
  function hud(ctx, cx, cy, VW, VH) {
    if (!T || T.fast > 0) return;
    const s = Math.max(0, Math.ceil(T.t)), text = `${$t('TJUVJAKT')} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const w = textW(SMALL, text) + 10, x = Math.round(VW / 2 - w / 2), y = VH - 26;
    const blink = s <= 10 && Math.floor(T.fas * 4) % 2 === 0;
    ctx.fillStyle = '#17151a'; ctx.fillRect(x - 1, y - 1, w + 2, 13);
    ctx.fillStyle = blink ? '#f4f1ea' : '#d9433b'; ctx.fillRect(x, y, w, 11);
    ctx.fillStyle = '#3b6fd4'; ctx.fillRect(x, y, 3, 11); ctx.fillRect(x + w - 3, y, 3, 11);
    ctxText(ctx, SMALL, text, x + 5, y + 3, blink ? '#d9433b' : '#fff8ec');
    const sx = T.x - cx, sy = T.y - 20 - cy;
    if (sx >= 0 && sx < VW && sy >= 0 && sy < VH) return;
    const ax = Math.max(8, Math.min(VW - 9, sx)), ay = Math.max(18, Math.min(VH - 34, sy));
    const ang = Math.atan2(sy - VH / 2, sx - VW / 2), ux = Math.cos(ang), uy = Math.sin(ang);
    for (let i = 0; i < 6; i++) {
      const len = 11 - i * 2, bx = Math.round(ax - ux * i), by = Math.round(ay - uy * i);
      ctx.fillStyle = '#17151a';
      if (Math.abs(ux) > Math.abs(uy)) ctx.fillRect(bx, by - (len >> 1) - 1, 1, len + 2); else ctx.fillRect(bx - (len >> 1) - 1, by, len + 2, 1);
      ctx.fillStyle = '#d9433b';
      if (Math.abs(ux) > Math.abs(uy)) ctx.fillRect(bx, by - (len >> 1), 1, len); else ctx.fillRect(bx - (len >> 1), by, len, 1);
    }
  }

  return {
    start, update, items, hud, talks,
    aktiv: () => !!T && T.fast <= 0,
    // klick: på tjuven (lite generös ruta – han rör sig)
    at: (x, y) => !!T && T.fast <= 0 && Math.abs(x - T.x) < 14 && y > T.y - 42 && y < T.y + 8,
    folj: (on) => { folj = !!on && !!T; foljT = 0; },
    _debug: {
      tjuv: () => (T ? { x: T.x, y: T.y, t: T.t, pust: T.pust, fast: T.fast, folj } : null),
      flytta: (x, y) => { if (T) { T.x = x; T.y = y; } },
      tid: (s) => { if (T) T.t = s; },
    },
  };
}
