// DJURKLINIKEN i Tassbacken – veterinären Vera (Carl 2026-10-12: "bygg allting inklusive stadsdelarna").
// 480 px bred mottagning som rullar med figuren. Från vänster: dörren UT, VÄNTRUMMET (stolar, en kund med
// en kattbur och papegojan Kakan i sin bur), VÅGEN på golvet, UNDERSÖKNINGSBORDET där Vera står,
// LJUSSKÅPET med röntgenbilden av en hund och MEDICINSKÅPET.
//
// Behandlingar (välj djur och behandling vid bordet): 🩺 HÄLSOKOLL, 💉 VACCINATION (räcker 60 dagar),
// ✂️ KLOKLIPPNING och 🦷 TANDBORSTNING. Djuret blir gladare, och ett djur som varit på hälsokoll eller
// vaccinerats den senaste veckan får extra poäng för hälsan på utställningen (utstallning.js showPoang
// läser pet.klinik). Vågen väger ett djur för skojs skull.
//
// _debug-API för tools/djurklinik-test.mjs.
import { drawPerson, makeLook } from '../core/people.js';
import { Pix, SMALL, ctxText, textW, hash } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech } from './walkable.js';
import { drawPet, petBox } from '../pets/sprites.js';
import { petStore } from '../pets/sim.js';
import { $t } from '../core/i18n.js';
import { ritaKrukvaxt, ritaPapperskorg } from '../tassbacken/inne-kit.js';   // 🧰 inredningen (v0.134)
import { paintRoom, ritaBrits, ritaLampa, ritaLjuskagla, ritaStolar, ritaKattburBak, ritaKattburFram, ritaVag, ritaBur, ritaVattenautomat } from './djurklinik-art.js';   // 🎨 omritningen 2026-12-21

const W = 480, H = 216, WALL_Y = 72;
const DOOR = { x0: 14, x1: 46 };
const STOLAR = { x0: 58, n: 3, y: 108 };
const BUR = { x: 150, y: 60 };                      // papegojans bur (hänger på väggen)
const VAG = { x: 196, y: 170 };
const BORD = { x: 296, y: 128 };
const LJUS = { x: 350, y: 14 };
const SKAP = { x0: 404, x1: 470 };
const VERA = { skin: '#e0a97f', hair: '#1d1714', style: 'ponytail', top: 'tee', shirt: '#7ab8e0', accent: '#7ab8e0', bottom: 'pants', pants: '#7ab8e0', shoes: '#f2f2f2', glasses: 'round', beard: false, phones: false, bag: null, hat: null, apron: true, build: 4, blush: false, kid: false };
export const BEHANDLINGAR = [
  { id: 'koll', icon: '🩺', namn: $t('Hälsokoll'), pris: 120, glad: 8, text: $t('Vera lyssnar på hjärtat, tittar i öronen och känner på magen.') },
  { id: 'vaccin', icon: '💉', namn: $t('Vaccination'), pris: 200, glad: 4, text: $t('Skyddar i 60 dagar. Ett litet stick – sen en godisbit!') },
  { id: 'klor', icon: '✂️', namn: $t('Kloklippning'), pris: 60, glad: 6, text: $t('Korta, fina klor – inga fler repor i soffan.') },
  { id: 'tander', icon: '🦷', namn: $t('Tandborstning'), pris: 80, glad: 6, text: $t('Blanka tänder och frisk andedräkt.') },
];
export const VACCIN_DAGAR = 60;
// klinikbesöket ger extra poäng för hälsan på utställningen i en vecka
export const klinikBonus = (pet, day) => (Number.isFinite(pet?.klinik) && day - pet.klinik <= 7 ? 4 : 0);
const VERA_SAY = [
  $t('Hej! Jag är Vera, veterinär. Klicka på undersökningsbordet så tittar vi på ditt djur.'),
  $t('Ett djur som varit på hälsokoll den senaste veckan får extra poäng för hälsan på utställningen!'),
  $t('Vaccinationen räcker i 60 dagar.'),
  $t('Kakan i buren pratar mer än alla mina patienter tillsammans.'),
];
const KAKAN = [$t('HEJ HEJ!'), $t('KAKAN VILL HA KAKA!'), $t('VOFF! … nej, MJAU!'), $t('DOKTORN KOMMER!')];

// ================= bakgrunden =================
// Rummet målas en gång (djurklinik-art.js, omritat 2026-12-21 i samma nivå som nya Landet).
let BG = null;
function paintBg() {
  const P = new Pix(W, H);
  paintRoom(P, { W, H, WALL_Y, DOOR, LJUS, SKAP, lampor: [80, 236, 400], ord: { ut: $t('UT'), klinik: $t('DJURKLINIKEN'), vantrum: $t('VÄNTRUM') } });
  return P.flush();
}

// ================= scenen =================
export function makeShopDjurklinik(A) {
  const g = A.game, S = petStore();
  if (!BG) BG = paintBg();
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  walker.setObstacles([[STOLAR.x0, STOLAR.y - 10, STOLAR.x0 + STOLAR.n * 22, STOLAR.y + 2], [BORD.x - 22, BORD.y - 8, BORD.x + 22, BORD.y + 2], [SKAP.x0, WALL_Y, SKAP.x1, WALL_Y + 8],
    [124, 96, 142, 108], [142, 116, 154, 126], [458, 118, 474, 130], [354, 108, 366, 118], [64, 162, 92, 174]]);   // sidobordet, vattenautomaten, fikusen, papperskorgen, kunden med hunden
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, sayIdx = 0, greeted = false, kakIdx = 0, vag = null;
  let beh = null;   // { pet, b, t, klar }
  const talk = createSpeech();
  const vSay = (s, secs = 4) => talk.say(s, () => ({ x: BORD.x - 30, y: BORD.y - 40 }), secs, { voice: VERA });
  const camTarget = () => Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };
  const egna = () => (S.pets || []).filter((p) => p && p.species);
  const kund = { look: makeLook(() => hash(3, 4, 5)), katt: { id: 'kl-k', species: 'katt', breed: 'tigrerad', sex: 'hona', stage: 'vuxen', seed: 'klk' } };
  // 🩹 Nina, sköterskan, går med brickan mellan skåpet och bordet; en kund står och väntar med sin hund; en kattunge sover på filten
  const NINA = { skin: '#f0c8a8', hair: '#d8a040', style: 'bun', top: 'tee', shirt: '#7ab8e0', accent: '#7ab8e0', bottom: 'pants', pants: '#7ab8e0', shoes: '#f2f2f2', glasses: false, beard: false, phones: false, bag: null, hat: null, apron: true, build: 4, blush: true, kid: false };
  const NINAV = [[420, 150], [BORD.x + 40, BORD.y + 14], [200, 150], [BORD.x + 40, BORD.y + 14]];
  const nina = { x: 420, y: 150, i: 1, vila: 2, dir: 'left' };
  const rnd2 = (a, b) => a + Math.random() * (b - a);
  function updNina(dt) {
    if (nina.vila > 0) { nina.vila -= dt; return; }
    const [tx, ty] = NINAV[nina.i], dx = tx - nina.x, dy = ty - nina.y, d = Math.hypot(dx, dy), step = 22 * dt;
    if (Math.abs(dx) > 0.5) nina.dir = dx < 0 ? 'left' : 'right';
    if (d <= step) { nina.x = tx; nina.y = ty; nina.vila = rnd2(2, 5); nina.i = (nina.i + 1) % NINAV.length; return; }
    nina.x += dx / d * step; nina.y += dy / d * step;
  }
  const KUND2 = { look: makeLook(() => hash(7, 8, 9)), hund: { id: 'kl-h', species: 'hund', breed: 'tax', sex: 'hane', stage: 'vuxen', seed: 'klh' } };
  const UNGE = { id: 'kl-u', species: 'katt', breed: 'vit', sex: 'hona', stage: 'unge', seed: 'klu' };

  let valt = null;
  function oppna() {
    const djur = egna();
    if (!djur.length) { vSay($t('Du har inget djur än – men kom gärna och hälsa på Kakan!'), 3.5); return; }
    if (beh && !beh.klar) { vSay($t('Ett ögonblick, jag har en patient!'), 2.5); return; }
    if (!djur.some((p) => p.id === valt)) valt = (djur.find((p) => p.out) || djur[0]).id;
    play('click'); rita();
  }
  function rita() {
    const djur = egna(), pet = djur.find((p) => p.id === valt) || djur[0];
    const emo = { katt: '🐈', hund: '🐕', kanin: '🐇' };
    const vacc = Number.isFinite(pet.vacc) && g.day - pet.vacc < VACCIN_DAGAR;
    const valj = djur.length > 1 ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">${djur.map((p) => `<button class="btn btn-small ${p.id === pet.id ? 'btn-gold' : ''}" data-pet="${esc(p.id)}">${emo[p.species] || '🐾'} ${esc(p.name)}</button>`).join('')}</div>` : '';
    const rader = BEHANDLINGAR.map((b) => {
      const spar = b.id === 'vaccin' && vacc;
      return `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:20px">${b.icon}</span><span class="nm">${esc(b.namn)} <small class="sp">${fmt(b.pris)}</small><br><small class="sp">${spar ? $t`✓ Vaccinerad – skyddet räcker ${VACCIN_DAGAR - (g.day - pet.vacc)} dagar till` : esc(b.text)}</small></span><button class="btn btn-small btn-go" data-beh="${b.id}" ${spar || g.money < b.pris ? 'disabled' : ''}>${$t('Välj')}</button></div>`;
    }).join('');
    const dlg = openModal($t('🩺 Djurkliniken'), `${valj}<p style="font-size:var(--f2);margin-top:0">${$t`<b>${esc(pet.name)}</b> · 😊 ${Math.round(pet.happy || 0)} · 🍖 ${Math.round(pet.hunger || 0)}`}${vacc ? ` · 💉 ✓` : ''}</p><div class="plist">${rader}</div><p style="font-size:var(--f2);margin-bottom:0">${$t`💰 Du har <b>${fmt(g.money)}</b>`}</p>`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => { valt = b.dataset.pet; play('click'); rita(); }));
    dlg.querySelectorAll('[data-beh]').forEach((x) => (x.onclick = () => { const b = BEHANDLINGAR.find((q) => q.id === x.dataset.beh); if (!b || g.money < b.pris) return; g.money -= b.pris; g.save(); closeModal(); play('coin'); beh = { pet, b, t: 0, klar: false }; vSay($t`Upp på bordet, ${pet.name}! ${b.icon}`, 2); }));
  }
  function klart() {
    const { pet, b } = beh; beh.klar = true;
    const p = S.petById(pet.id) || pet;
    p.happy = Math.min(100, (+p.happy || 0) + b.glad);
    if (b.id === 'koll' || b.id === 'vaccin') p.klinik = g.day;
    if (b.id === 'vaccin') p.vacc = g.day;
    S.save();
    const h = g.glad?.(2, $t('Djurkliniken'), 'klinik', 3) || 0;
    g.save(); play('fanfare');
    const svar = { koll: $t`🩺 ${p.name} är frisk och glad! Hjärtat slår som det ska. (Extra hälsopoäng på utställningen i en vecka.)`, vaccin: $t`💉 ${p.name} är vaccinerad i ${VACCIN_DAGAR} dagar – och fick en godisbit.`, klor: $t`✂️ ${p.name} har korta, fina klor nu.`, tander: $t`🦷 ${p.name} har skinande rena tänder!` }[b.id];
    toast(svar + (h ? ` +${h} 😊` : ''), 'good wrap');
    vSay($t('Klart! Allt ser fint ut.'), 2.5);
  }
  function vaga() {
    const djur = egna();
    play('click');
    if (!djur.length) { vag = { txt: $t('0,0 KG'), t: 0 }; return; }
    const p = djur[(vag?.i ?? -1) + 1] || djur[0], i = djur.indexOf(p), b = petBox(p, 'idle', 'right');
    const kg = Math.max(0.8, (Math.abs(b.x1 - b.x0) * Math.abs(b.y0)) / (p.species === 'hund' ? 9 : p.species === 'katt' ? 30 : 45));
    vag = { txt: `${p.name.toUpperCase()}: ${kg.toFixed(1).replace('.', ',')} KG`, t: 0, i };
  }

  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 18, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.tassFran = { klinik: true }; A.go('tassbacken'); } },
    { id: 'bord', r: [BORD.x - 24, BORD.y - 40, BORD.x + 24, BORD.y + 4], go: [BORD.x, BORD.y + 14], label: $t('UNDERSÖKNINGSBORDET'), act: oppna },
    { id: 'vera', r: [BORD.x - 42, BORD.y - 34, BORD.x - 24, BORD.y + 2], go: [BORD.x - 30, BORD.y + 14], label: $t('VETERINÄREN VERA'), act: () => vSay(VERA_SAY[sayIdx++ % VERA_SAY.length]) },
    { id: 'kakan', r: [BUR.x - 10, BUR.y - 26, BUR.x + 10, BUR.y + 2], go: [BUR.x, WALL_Y + 12], label: $t('PAPEGOJAN KAKAN'), act: () => { play('click'); talk.say(KAKAN[kakIdx++ % KAKAN.length], () => ({ x: BUR.x, y: BUR.y - 28 }), 2.4, { animal: true, silent: true }); } },
    { id: 'vag', r: [VAG.x - 12, VAG.y - 8, VAG.x + 12, VAG.y + 2], go: [VAG.x, VAG.y + 10], label: $t('VÅGEN'), act: vaga },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };

  function drawBord(ctx) {
    const { x, y } = BORD;
    ritaLampa(ctx, x + 28, y); ritaBrits(ctx, x, y); ritaLjuskagla(ctx, x + 8, y - 48, y - 20, 9, 34);   // 🎨 britsen med lampan
    if (beh) {
      const f = beh.t;
      drawPet(ctx, x - 2, y - 20, beh.pet, beh.klar ? 'happy' : f < 1 ? 'idle' : 'sit', t, 'right');
      if (!beh.klar && f > 0.8) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(x - 16, y - 32 + Math.round(Math.sin(t * 4) * 2), 8, 1); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(x - 9, y - 33 + Math.round(Math.sin(t * 4) * 2), 3, 3); }   // stetoskopet
      if (beh.klar) for (let k = 0; k < 4; k++) { if (Math.sin(t * 6 + k * 2) < 0.2) continue; ctx.fillStyle = '#e8405a'; const hx = x - 4 + k * 4, hy = y - 40 - ((t * 10 + k * 5) % 14); ctx.fillRect(Math.round(hx), Math.round(hy), 3, 2); ctx.fillRect(Math.round(hx) + 1, Math.round(hy) + 2, 1, 1); }
    }
    drawPerson(ctx, x - 30, y + 2, VERA, 'right', beh && !beh.klar ? 9 : Math.sin(t * 1.7) > 0.93 ? 4 : 0);
  }
  function drawVantrum(ctx) {
    ritaStolar(ctx, STOLAR.x0, STOLAR.y);
    drawPerson(ctx, STOLAR.x0 + 32, STOLAR.y - 2, kund.look, 'down', 5);
    // kattburen bredvid kunden, katten tittar ut
    const bx = STOLAR.x0 + 50, by = STOLAR.y + 6;
    ritaKattburBak(ctx, bx, by);
    drawPet(ctx, bx + 9, by - 1, kund.katt, 'sit', t, 'down');
    ritaKattburFram(ctx, bx, by);
  }
  function drawBur(ctx) {
    const { x, y } = BUR;
    ritaBur(ctx, x, y);
    // Kakan: grön papegoja med röd panna och gul näbb, gungar lite
    const s = Math.round(Math.sin(t * 2) * 1);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 5, y - 8, 10, 1);
    ctx.fillStyle = '#2aa84a'; ctx.fillRect(x - 2 + s, y - 16, 5, 8); ctx.fillStyle = '#1e8a3a'; ctx.fillRect(x + 1 + s, y - 13, 2, 6); ctx.fillStyle = '#d8343c'; ctx.fillRect(x - 2 + s, y - 17, 4, 2);
    ctx.fillStyle = '#f0c040'; ctx.fillRect(x - 3 + s, y - 15, 1, 2); ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 1 + s, y - 15, 1, 1); ctx.fillStyle = '#3a7bd5'; ctx.fillRect(x + s, y - 8, 2, 3);
  }
  function drawVag(ctx) {
    const { x, y } = VAG;
    ritaVag(ctx, x, y);
    if (vag && vag.t < 4) { const w = textW(SMALL, vag.txt) + 8; ctx.fillStyle = 'rgba(20,30,30,.92)'; ctx.fillRect(x - w / 2, y - 22, w, 11); ctxText(ctx, SMALL, vag.txt, x - w / 2 + 4, y - 19, '#7ee07e'); }
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(20,40,40,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#2a9a5a'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView(); walker.update(dt);
      if (beh && !beh.klar) { beh.t += dt; if (beh.t > 3.2) klart(); }
      if (vag) vag.t += dt;
      updNina(dt);
      if (!greeted && t > 0.8) { greeted = true; vSay(VERA_SAY[0], 5); sayIdx = 1; }
      cam.x += (camTarget() - cam.x) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      const focus = focusSpot();
      drawBur(ctx);
      const list = [...folkDrawables(A, t), selfDrawable(A, walker, t)];
      list.push({ fy: 126, draw: () => ritaVattenautomat(ctx, 148, 126) }, { fy: 128, draw: () => ritaKrukvaxt(ctx, 466, 128, 'ficus') }, { fy: 118, draw: () => ritaPapperskorg(ctx, 360, 118, 0x8a929c) });
      list.push({ fy: 142, draw: () => drawPet(ctx, 443, 142, UNGE, 'sleep', t, 'left') });
      list.push({ fy: 172, draw: () => { drawPerson(ctx, 72, 172, KUND2.look, 'right', Math.sin(t * 1.3) > 0.9 ? 4 : 0); drawPet(ctx, 88, 174, KUND2.hund, 'sit', t, 'right'); ctx.fillStyle = '#d8343c'; for (let k = 0; k <= 6; k++) ctx.fillRect(Math.round(75 + k * 2), Math.round(160 + Math.sin(k / 6 * Math.PI) * 3 + k), 1, 1); } });
      list.push({ fy: nina.y, draw: () => { drawPerson(ctx, nina.x, nina.y, NINA, nina.dir, nina.vila > 0 ? 9 : [7, 8, 7, 9][Math.floor(t * 7) % 4]); const hx = Math.round(nina.x) + (nina.dir === 'left' ? -8 : 1), hy = Math.round(nina.y) - 16; ctx.fillStyle = '#c8ccd4'; ctx.fillRect(hx, hy, 8, 2); ctx.fillStyle = '#d8343c'; ctx.fillRect(hx + 1, hy - 2, 2, 2); ctx.fillStyle = '#3a7bd5'; ctx.fillRect(hx + 5, hy - 2, 2, 2); } });
      list.push({ fy: STOLAR.y, draw: () => drawVantrum(ctx) });
      list.push({ fy: BORD.y, draw: () => drawBord(ctx) });
      list.push({ fy: VAG.y - 4, draw: () => drawVag(ctx) });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); },
    _debug: {
      spots: () => spots().map((s) => s.id),
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      beh: () => (beh ? { id: beh.b.id, t: beh.t, klar: beh.klar, pet: beh.pet.id } : null),
      snabba: () => { if (beh && !beh.klar) beh.t = 3.19; },
      vag: () => vag?.txt ?? null,
      tova: () => talk.text?.() ?? null,
    },
  };
}
