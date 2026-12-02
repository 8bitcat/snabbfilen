// 🎅 TOMTELANDET (Carl 2026-12-02: "lägga till tomtelandet att man kan åka dit, och arbeta i tomtens verkstad"). En egen
// plats som Skidbacken: TOMTEBUSSEN går hit från stadens hållplatser under jultiden (city.js, raden TOMTELANDET –
// 1 december–6 januari, tomtelandetOppet i js/tomtelandet/karta.js). På torget:
//   • TOMTENS VERKSTAD: jobba ett pass som tomtenisse (js/jobs/jobb-tomte.js) – hitta rätt klapp till varje önskelapp
//   • TOMTEMORS BAGERI: pepparkakor, glögg och julgröt
//   • TOMTEN utanför sin stuga: en pepparkaka och ett gott ord om dagen
//   • RENHAGEN: klappa renarna (Stjärna har röd nos), JULGRANEN, BREVLÅDAN för önskelistan, elden, snögubben, släden
// Nissar som springer med paket, snöfall, rök ur skorstenarna, norrsken om kvällen. _debug-API för tools/tomtelandet-test.mjs.
import { createCityWalker } from '../city/walk.js';
import { selfDrawable, folkDrawables, folkTapAt, createSpeech, WALK_SEQ, synligRuta } from './walkable.js';
import { openSpelarkort } from '../core/vannerapp.js';
import { worldFolksHere } from '../net/world.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { SMALL, BIG, ctxText, textW } from '../core/floor-pix.js';
import { busStopById, BUS_STOPS } from '../city/map.js';
import { fmt } from '../game.js';
import { drawPerson, makeLook } from '../core/people.js';
import { skyCanvas } from '../landet/karta.js';
import { propKit } from '../city/props.js';
import { ritaGran, ritaRok } from '../skidbacken/deko.js';
import { TW, TH, S, HALLPLATS, SKYLT, BAGERI, VERKSTAD, TOMTESTUGA, JULGRAN, BREVLADA, ELD, BANKAR, SNOGUBBE, TOMTEN, SLADE, RENHAGE, RENGRIND, GRANAR, LYKTOR, hinder, paintGround, fjallCanvas } from '../tomtelandet/karta.js';
import { ritaHus, ritaSlinga, ritaJulgran, ritaBrevlada, ritaSlade, ritaRen, ritaStaket, ritaLykta, ritaSkylt, ritaHallplats, ritaSnogubbe, ritaEld, ritaNorrsken, ritaSnofall } from '../tomtelandet/deko.js';
import { $t } from '../core/i18n.js';

const BUSS = 10, GANG = 62;
const NISSPRAT = [
  $t('Tre miljoner klappar kvar. Ingen panik!'), $t('Tomtemors pepparkakor är godast när de är varma.'), $t('Renen Stjärna får en morot extra varje kväll.'),
  $t('I verkstaden behöver vi alltid en nisse till.'), $t('Jag har slagit in fyrtio paket i dag. Och ett finger.'), $t('Titta upp i kväll – då dansar norrskenet.'),
];
const TOMTEPRAT = [
  $t('Tomten: "Ho ho ho! Välkommen till Tomtelandet. Har du varit snäll i år?"'), $t('Tomten: "Nissarna i verkstaden behöver hjälp. Titta in där!"'),
  $t('Tomten: "Renarna är utvilade. På julafton flyger vi."'), $t('Tomten: "Önskelistan lägger du i den röda brevlådan vid granen."'),
];
const MENY = [
  { id: 'pepparkaka', icon: '🍪', namn: $t('Pepparkakor, nybakade'), pris: 15, hunger: 10, glad: 1 },
  { id: 'glogg', icon: '🍷', namn: $t('Varm glögg (alkoholfri) med russin'), pris: 20, hunger: 6, energi: 10, glad: 1 },
  { id: 'julgrot', icon: '🥣', namn: $t('Julgröt med kanel'), pris: 30, hunger: 26, glad: 2 },
];
const RENNAMN = ['Stjärna', 'Blixten', 'Frost'];

export function makeTomtelandet(A) {
  const g = A.game;
  let VW = Math.max(384, Math.min(A.W || 384, TW)), VH = Math.max(160, Math.min(A.H || 216, TH));
  const from = A.tomteFran || null; A.tomteFran = null;
  const walker = createCityWalker({ W: TW, H: TH, left: 2, right: TW - 2, top: S.TOP, bottom: S.BOTTOM, spawn: from?.verkstad ? [(VERKSTAD.door.x0 + VERKSTAD.door.x1) / 2, VERKSTAD.y + 10] : [HALLPLATS.x + 16, HALLPLATS.y - 6] });
  walker.speed = GANG;
  walker.setObstacles(hinder());
  walker.snapFree();
  const talk = createSpeech();
  let t = 0, hover = null, banner = 0;
  const fade = { a: 1, phase: 2, cb: null };
  const cam = { x: 0, y: 0 };
  const camTarget = () => { const Sr = synligRuta(VH); return { x: Math.max(0, Math.min(TW - VW, walker.px - VW / 2)), y: Math.max(0, Math.min(Math.max(0, TH - Sr.y1), walker.py - Sr.y0 - Sr.h * 0.8)) }; };
  Object.assign(cam, camTarget());
  const hour = () => g.min / 60;
  const night = () => hour() >= 17 || hour() < 7;          // längst i norr är det mörkt länge
  const dusk = () => (hour() >= 15 && hour() < 17) || (hour() >= 7 && hour() < 9);
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (!A.attract) { const h = g.glad?.(2, '', 'tomtelandet', 2); if (h) setTimeout(() => toast($t`🎅 Tomtelandet – snö, nissar och doften av pepparkakor! +${h} 😊`, 'good'), 900); }

  // ---------- folket ----------
  const nisse = (i) => ({ ...makeLook(), kid: true, hat: 'santa', cap: i % 2 ? '#2f9e5a' : '#c9323a', shirt: i % 2 ? '#c9323a' : '#2f9e5a', pants: '#3a3a42', glasses: false, bag: null });
  const nissar = [0, 1, 2, 3].map((i) => ({ look: nisse(i), x: 200 + i * 230, y: 286 + (i % 2) * 62, dir: i % 2 ? 'left' : 'right', fart: rnd(22, 32), vila: 0, rad: NISSPRAT[i % NISSPRAT.length], paket: ['#d8343c', '#2f9e5a', '#3a7bd5', '#e8b84a'][i] }));
  const tomte = { look: { ...makeLook(), kid: false, hat: 'santa', cap: '#c9323a', top: 'santa', shirt: '#c9323a', pants: '#c9323a', shoes: '#1c1c1c', beard: 'santa', hair: '#f4f4f4', glasses: 'round', bag: null }, x: TOMTEN.x, y: TOMTEN.y };
  const renar = [0, 1, 2].map((i) => ({ namn: RENNAMN[i], x: RENHAGE[0] + 50 + i * 55, y: RENHAGE[1] + 26 + i * 22, dir: i % 2 ? 'left' : 'right', fart: rnd(8, 14), vila: rnd(0, 3), ater: false, rodnos: i === 0 }));
  function updLiv(dt) {
    for (const o of nissar) { if (o.vila > 0) { o.vila -= dt; continue; } o.x += (o.dir === 'right' ? 1 : -1) * o.fart * dt; if (o.x > 1060) { o.dir = 'left'; o.vila = rnd(1, 3); } if (o.x < 110) { o.dir = 'right'; o.vila = rnd(1, 3); } if (Math.random() < dt * 0.05) o.vila = rnd(2, 5); }
    for (const r of renar) { if (r.vila > 0) { r.vila -= dt; if (r.vila <= 0) r.ater = false; continue; } r.x += (r.dir === 'right' ? 1 : -1) * r.fart * dt; if (r.x > RENHAGE[2] - 26) { r.dir = 'left'; } if (r.x < RENHAGE[0] + 30) { r.dir = 'right'; } if (Math.random() < dt * 0.12) { r.vila = rnd(2, 6); r.ater = Math.random() < 0.6; } }
  }

  // ---------- platserna ----------
  const idag = (nyckel) => { g.tomtelandet ||= {}; if (g.tomtelandet[nyckel] === g.day) return false; g.tomtelandet[nyckel] = g.day; return true; };   // en gång per speldag
  function verkstaden() {
    play('click');
    const kan = !!A.jobReady?.('tomtenisse');
    openModal($t('🎁 Tomtens verkstad'), `<p style="font-size:var(--f2);margin-top:0">${$t('Det hamras, sågas och prasslar av papper. Övernissen Nils viftar med en bunt önskelappar: "Vi hinner inte! Kan du hjälpa till ett pass? Hitta rätt klapp till varje lapp – rätt leksak i rätt papper."')}</p>`, [
      ...(kan ? [{ label: $t('💼 Jobba ett pass'), cls: 'btn-go', onClick: () => { closeModal(); A.tomteFran = { buss: from?.buss || '', verkstad: true }; play('door'); A.startJob('tomtenisse'); } }] : []),
      { label: $t('Inte nu'), onClick: closeModal },
    ]);
  }
  function bageriet() {
    play('click');
    const rader = MENY.map((v) => `<div class="prow" style="grid-template-columns:auto 1fr auto"><span style="font-size:22px">${v.icon}</span><span class="nm">${esc(v.namn)}<br><small class="sp">${fmt(v.pris)}</small></span><button class="btn btn-small btn-go" data-vara="${v.id}" ${g.money < v.pris ? 'disabled' : ''}>${$t('Köp')}</button></div>`).join('');
    const dlg = openModal($t('🍪 Tomtemors bageri'), `<p style="font-size:var(--f2);margin-top:0">${$t('Det doftar kanel och kardemumma. Tomtemor står vid ugnen med mjöl på förklädet.')}</p><div class="plist">${rader}</div>`, [{ label: $t('Stäng'), onClick: closeModal }]);
    dlg.querySelectorAll('[data-vara]').forEach((b) => (b.onclick = () => { const v = MENY.find((q) => q.id === b.dataset.vara); if (!v || g.money < v.pris) return; g.money -= v.pris; g.hunger = Math.min(100, (g.hunger || 0) + v.hunger); if (v.energi) g.energy = Math.min(100, (g.energy || 0) + v.energi); const h = g.glad?.(v.glad, $t('Fika i Tomtemors bageri'), 'tomtebageri', 3) || 0; g.save(); closeModal(); play('coin'); toast($t`${v.icon} ${v.namn}! Det smakar jul.` + (h ? ` +${h} 😊` : ''), 'good'); }));
  }
  function tomten() {
    play('knock');
    if (idag('tomte')) {
      g.hunger = Math.min(100, (g.hunger || 0) + 10); const h = g.glad?.(3, $t('Träffade tomten'), 'tomten', 3) || 0; g.save();
      talk.say($t('Tomten: "Ho ho ho! En pepparkaka åt dig – och kom ihåg: den som är snäll får alltid något tillbaka."'), () => ({ x: tomte.x, y: tomte.y - 36 }), 5.5, { voice: tomte.look });
      toast($t('🎅 Tomten ger dig en pepparkaka. +10 🍔') + (h ? ` +${h} 😊` : ''), 'good');
    } else talk.say(TOMTEPRAT[Math.floor(t) % TOMTEPRAT.length], () => ({ x: tomte.x, y: tomte.y - 36 }), 4.5, { voice: tomte.look });
  }
  function renarna() {
    const r = renar[0]; r.vila = 4; r.ater = false; r.dir = 'left'; r.x = RENHAGE[0] + 34; r.y = RENGRIND.y;
    const h = idag('ren') ? g.glad?.(2, $t('Klappade renarna'), 'renar', 2) || 0 : 0; if (h) g.save();
    play('pling'); toast($t('🦌 Renen Stjärna buffar mjukt mot din hand. Nosen är alldeles varm.') + (h ? ` +${h} 😊` : ''), 'good');
  }
  function brevladan() {
    if (idag('onskelista')) { const h = g.glad?.(1, $t('Postade önskelistan'), 'onskelista', 1) || 0; g.save(); play('ok'); toast($t('✉️ Du lägger din önskelista i brevlådan. En nisse hämtar den i kväll!') + (h ? ` +${h} 😊` : ''), 'good'); }
    else toast($t('✉️ Din önskelista ligger redan i brevlådan. Nu är det bara att vänta …'));
  }
  function bussen() {
    const hem = busStopById(from?.buss) || BUS_STOPS[0];
    openModal($t('🚌 Tomtebussen'), `<p style="font-size:var(--f2);margin-top:0">${$t`Bussen går tillbaka till <b>${$t(hem.name)}</b>. Biljetten kostar ${fmt(BUSS)}.`}</p>`, [
      { label: $t('🚌 Åk till stan'), cls: 'btn-go', onClick: () => { closeModal(); if (g.money < BUSS) { toast($t('Du har inte råd med bussen.'), 'bad'); return; } g.money -= BUSS; g.passTime(15); g.save(); play('door'); go(() => { A.cityPos = [hem.x + 6, hem.y - 2]; A.go('city'); }); } },
      { label: $t('Stanna kvar'), onClick: closeModal },
    ]);
  }
  function go(cb) { if (fade.phase === 1) return; fade.phase = 1; fade.cb = cb; }

  const dorr = (H) => ({ r: [H.door.x0 - 4, H.y - 40, H.door.x1 + 4, H.y], go: [(H.door.x0 + H.door.x1) / 2, H.y + 8] });
  const spots = () => [
    { id: 'buss', r: [HALLPLATS.x - 12, HALLPLATS.y - 38, HALLPLATS.x + 14, HALLPLATS.y + 2], go: [HALLPLATS.x + 10, HALLPLATS.y - 6], label: $t('TOMTEBUSSEN TILL STAN'), act: bussen },
    { id: 'verkstad', ...dorr(VERKSTAD), label: $t('TOMTENS VERKSTAD – JOBBA SOM NISSE'), act: verkstaden },
    { id: 'bageri', ...dorr(BAGERI), label: $t('TOMTEMORS BAGERI'), act: bageriet },
    { id: 'tomten', r: [TOMTEN.x - 10, TOMTEN.y - 40, TOMTEN.x + 10, TOMTEN.y + 2], go: [TOMTEN.x - 16, TOMTEN.y + 6], label: $t('TOMTEN'), act: tomten },
    { id: 'tomtestuga', ...dorr(TOMTESTUGA), label: $t('TOMTENS STUGA'), act: () => { play('knock'); toast($t('🚪 Det hänger en lapp på dörren: "Är ute och hälsar på. /Tomten"')); } },
    { id: 'renar', r: [RENHAGE[0] - 6, RENHAGE[1] - 20, RENHAGE[2], RENHAGE[3] + 2], go: [RENGRIND.x - 8, RENGRIND.y + 2], label: $t('RENHAGEN – KLAPPA RENARNA'), act: renarna },
    { id: 'julgran', r: [JULGRAN.x - 34, JULGRAN.y - 112, JULGRAN.x + 34, JULGRAN.y + 6], go: [JULGRAN.x, JULGRAN.y + 14], label: $t('JULGRANEN'), act: () => { const h = idag('gran') ? g.glad?.(1, $t('Julgranen i Tomtelandet'), 'tomtegran', 1) || 0 : 0; toast($t('🎄 Granen når nästan upp till stjärnorna. Klapparna under den har allas namn på – även ditt.') + (h ? ` +${h} 😊` : ''), 'good'); } },
    { id: 'brevlada', r: [BREVLADA.x - 9, BREVLADA.y - 34, BREVLADA.x + 9, BREVLADA.y + 2], go: [BREVLADA.x + 12, BREVLADA.y + 4], label: $t('BREVLÅDAN – ÖNSKELISTOR'), act: brevladan },
    { id: 'slade', r: [SLADE.x - 28, SLADE.y - 42, SLADE.x + 28, SLADE.y + 2], go: [SLADE.x, SLADE.y + 12], label: $t('TOMTENS SLÄDE'), act: () => toast($t('🛷 Släden är lastad och putsad. Bara renarna och julafton fattas.')) },
    { id: 'eld', r: [ELD.x - 14, ELD.y - 24, ELD.x + 14, ELD.y + 6], go: [ELD.x, ELD.y + 14], label: $t('ELDEN – VÄRM HÄNDERNA'), act: () => { g.energy = Math.min(100, (g.energy || 0) + 4); toast($t('🔥 Du håller händerna över elden. Vantarna ångar. +4 ⚡'), 'good'); } },
    { id: 'snogubbe', r: [SNOGUBBE.x - 14, SNOGUBBE.y - 50, SNOGUBBE.x + 14, SNOGUBBE.y + 2], go: [SNOGUBBE.x + 18, SNOGUBBE.y + 4], label: $t('SNÖGUBBEN'), act: () => toast($t('⛄ Nissarna bygger en ny snögubbe varje morgon. Den här har fått tomtens gamla halsduk.')) },
    { id: 'skylt', r: [SKYLT.x - 30, SKYLT.y - 48, SKYLT.x + 30, SKYLT.y], go: [SKYLT.x + 14, SKYLT.y + 6], label: $t('TOMTELANDET'), act: () => toast($t('🎅 TOMTELANDET – jobba i verkstaden, fika hos Tomtemor, hälsa på tomten och klappa renarna. Bussen hem står här.')) },
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const nisseAt = (x, y) => nissar.find((o) => Math.abs(o.x - x) < 7 && y < o.y + 2 && y > o.y - 26);

  // ---------- ritning ----------
  const KIT = propKit();
  const sken = (ctx, x, y, r, col) => { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

  return {
    viewMax: { w: TW, h: TH },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      t += dt; banner += dt;
      VW = Math.max(384, Math.min(A.W || 384, TW)); VH = Math.max(160, Math.min(A.H || 216, TH));
      if (fade.phase === 1) { fade.a = Math.min(1, fade.a + dt * 2.6); if (fade.a >= 1) { fade.phase = 0; const cb = fade.cb; fade.cb = null; cb?.(); return; } }
      else if (fade.phase === 2) { fade.a = Math.max(0, fade.a - dt * 1.8); if (fade.a <= 0) fade.phase = 0; }
      walker.update(dt);
      updLiv(dt);
      const c = camTarget(); cam.x += (c.x - cam.x) * Math.min(1, dt * 8); cam.y += (c.y - cam.y) * Math.min(1, dt * 8);
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const N = night(), D = dusk();
      const cx = Math.round(cam.x), cy = Math.round(cam.y);
      ctx.drawImage(skyCanvas(VW, N, D), 0, Math.min(0, -cy * 0.3));
      ritaNorrsken(ctx, VW, t, N ? 1 : D ? 0.45 : 0);
      const bk = fjallCanvas(N), off = -Math.round(cx * 0.5) % bk.width, by = Math.round(206 - bk.height - cy * 0.9);
      for (let x = off; x < VW; x += bk.width) ctx.drawImage(bk, x, by);
      ctx.drawImage(ground(), -cx, -cy);
      ctx.save(); ctx.translate(-cx, -cy);
      const items = [];
      const syns = (x, m = 80) => x > cx - m && x < cx + VW + m;
      for (const [typ, H] of [['bageri', BAGERI], ['verkstad', VERKSTAD], ['stuga', TOMTESTUGA]]) items.push({ fy: H.y - 1, draw: () => ritaHus(ctx, typ, N) });
      items.push({ fy: VERKSTAD.y - 0.6, draw: () => ritaSlinga(ctx, t) });
      items.push({ fy: BAGERI.y - 0.5, draw: () => ritaRok(ctx, BAGERI.x + BAGERI.w - 29, BAGERI.y - BAGERI.h - 34, t) }, { fy: VERKSTAD.y - 0.5, draw: () => ritaRok(ctx, VERKSTAD.x + 42, VERKSTAD.y - VERKSTAD.h - 42, t + 1.3) }, { fy: TOMTESTUGA.y - 0.5, draw: () => ritaRok(ctx, TOMTESTUGA.x + 24, TOMTESTUGA.y - TOMTESTUGA.h - 36, t + 2.1) });
      items.push({ fy: JULGRAN.y, draw: () => ritaJulgran(ctx, t, N || D) }, { fy: BREVLADA.y, draw: () => ritaBrevlada(ctx) }, { fy: SLADE.y, draw: () => ritaSlade(ctx) });
      items.push({ fy: SNOGUBBE.y, draw: () => ritaSnogubbe(ctx, t) }, { fy: ELD.y + 2, draw: () => ritaEld(ctx, t) });
      items.push({ fy: RENHAGE[1], draw: () => ritaStaket(ctx, false) }, { fy: RENHAGE[3], draw: () => ritaStaket(ctx, true) });
      for (const r of renar) items.push({ fy: r.y, draw: () => ritaRen(ctx, r.x, r.y, r.dir, r.vila > 0 ? 0 : t, r.rodnos, r.ater) });
      for (const gr of GRANAR) if (syns(gr.x)) items.push({ fy: gr.y, draw: () => ritaGran(ctx, gr.x, gr.y, 1) });
      for (const [lx, ly] of LYKTOR) if (syns(lx)) items.push({ fy: ly, draw: () => ritaLykta(ctx, lx, ly, N || D) });
      for (const [bx, byy] of BANKAR) items.push({ fy: byy, draw: () => KIT.bench(ctx, bx, byy) });
      items.push({ fy: SKYLT.y, draw: () => ritaSkylt(ctx) }, { fy: HALLPLATS.y, draw: () => ritaHallplats(ctx) });
      items.push({ fy: tomte.y, draw: () => drawPerson(ctx, tomte.x, tomte.y, tomte.look, 'down', Math.sin(t * 1.2) > 0.85 ? 10 : 0) });
      for (const o of nissar) if (syns(o.x)) items.push({ fy: o.y, draw: () => { drawPerson(ctx, o.x, o.y, o.look, o.dir, o.vila <= 0 ? WALK_SEQ[Math.floor(t * 9 + o.x) % 4] : 0); const px = Math.round(o.x + (o.dir === 'right' ? 4 : -10)), py = Math.round(o.y - 14); ctx.fillStyle = o.paket; ctx.fillRect(px, py, 6, 6); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(px + 2, py, 2, 6); } });
      items.push(...folkDrawables(A, t));
      { const me = selfDrawable(A, walker, t, { folksHere: worldFolksHere(A).length }); items.push({ fy: me.fy, draw: () => me.draw(ctx) }); }
      items.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      ctx.restore();
      if (N || D) {
        ctx.fillStyle = N ? 'rgba(14,20,60,0.46)' : 'rgba(90,60,120,0.18)'; ctx.fillRect(0, 0, VW, VH);
        ctx.save(); ctx.translate(-cx, -cy); ctx.globalCompositeOperation = 'lighter';
        for (const H of [BAGERI, VERKSTAD, TOMTESTUGA]) sken(ctx, H.x + H.w / 2, H.y - 30, 60, `rgba(255,210,130,${N ? 0.32 : 0.14})`);
        for (const [lx, ly] of LYKTOR) sken(ctx, lx + 1, ly - 33, 34, `rgba(255,230,160,${N ? 0.36 : 0.16})`);
        sken(ctx, JULGRAN.x, JULGRAN.y - 50, 70, `rgba(255,220,140,${N ? 0.22 : 0.1})`);
        sken(ctx, ELD.x, ELD.y - 6, 40, 'rgba(255,160,70,.3)');
        ctx.globalCompositeOperation = 'source-over'; ctx.restore();
      }
      ritaSnofall(ctx, VW, VH, t);
      ctx.save(); ctx.translate(-cx, -cy); talk.draw(ctx, { x0: cx, x1: cx + VW }); ctx.restore();
      if (banner < 4) { const a = banner < 0.4 ? banner / 0.4 : banner > 3.4 ? (4 - banner) / 0.6 : 1; ctx.globalAlpha = Math.max(0, a); const s = $t('TOMTELANDET'), s2 = $t('VERKSTADEN, BAGERIET, RENARNA OCH TOMTEN'), w = Math.max(textW(BIG, s, 2), textW(SMALL, s2)) + 20; ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect((VW - w) >> 1, 26, w, 30); ctxText(ctx, BIG, s, (VW - textW(BIG, s, 2)) >> 1, 30, '#ff8a8a', 2); ctxText(ctx, SMALL, s2, (VW - textW(SMALL, s2)) >> 1, 48, '#f4f1ea'); ctx.globalAlpha = 1; }
      const s = hover && spotAt(hover.x + cx, hover.y + cy);
      if (s) { const w = textW(SMALL, s.label) + 10, x = Math.round(Math.max(2, Math.min(VW - w - 2, hover.x - w / 2))), y = Math.max(2, hover.y - 22); ctx.fillStyle = 'rgba(20,18,26,.9)'; ctx.fillRect(x, y, w, 11); ctxText(ctx, SMALL, s.label, x + 5, y + 3, '#ffd23f'); }
      if (fade.a > 0) { ctx.fillStyle = `rgba(10,10,16,${fade.a.toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
    },
    down(sx, sy) {
      if (fade.phase === 1) return;
      hover = { x: sx, y: sy };
      const x = sx + cam.x, y = sy + cam.y;
      const fk = folkTapAt(A, x, y); if (fk) { openSpelarkort(A, fk); return; }
      const o = nisseAt(x, y);
      if (o) { walker.walkTo(o.x + (walker.px < o.x ? -14 : 14), o.y + 2, () => { o.vila = Math.max(o.vila, 4); talk.say(o.rad, () => ({ x: o.x, y: o.y - 30 }), 3.5, { voice: o.look }); }); return; }
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx, y: sy }; },
    exit() { talk.clear(); },
    _debug: {
      pos: () => ({ x: walker.px, y: walker.py }),
      cam: () => ({ ...cam }),
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); Object.assign(cam, camTarget()); },
      walkable: (x, y) => walker.walkable(x, y),
      spots: () => spots().map((s) => s.id),
      go: (id) => { const s = spots().find((q) => q.id === id); return s ? s.go : null; },
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      prat: () => talk.text(),
      fade: () => fade.phase,
      natt: () => night(),
      renar: () => renar.map((r) => ({ namn: r.namn, x: Math.round(r.x), y: Math.round(r.y) })),
      nissar: () => nissar.length,
      tick: (sec) => { for (let k = 0; k < sec * 30; k++) updLiv(1 / 30); },
    },
  };
}
// marken målas en gång
let GROUND = null;
const ground = () => (GROUND ||= paintGround());
