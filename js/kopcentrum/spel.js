// 🕹️ PIXELARKADEN i Pixelgallerian (scenen: js/scenes/kopcentrum.js). Två spel och en vinstdisk:
//
//   • 🧸 KLOMASKINEN (10 kr): klon åker fram och tillbaka – tryck för att stanna den i sidled, tryck igen för att
//     stanna den i djupled. Sedan går den ner. Hamnar den mitt över en leksak följer den med upp och är din,
//     hamnar den snett glider leksaken ur greppet. Ren skicklighet, ingen slump. Högst tre vinster per dag.
//   • 🪶 KITTELMULLVADEN (10 kr): 25 sekunder. Mullvadarna tittar upp ur sex hål – kittla dem med fjädern så
//     skrattar de. Mullvad 1 poäng, guldmullvad 3. Låt igelkotten sova (−2). Poängen blir biljetter.
//   • 🎟️ VINSTDISKEN: biljetterna byts mot riktiga leksaker ur Leksakslådans katalog (addToy).
//
// Testkrokar: globalThis.__klo och globalThis.__kittel (tools/kopcentrum-test.mjs).
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { addToy, toyOf, toyNamn, toyIconURL, drawToy } from '../data/toys.js';
import { SMALL, ctxText, textW, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { KLO_PRIS, KITTEL_PRIS, KLO_MAX, VINSTER, galleriaAv, kloKvar, kloVinst, kittelKlar } from './regler.js';
import { mullvad } from './konst.js';

// en canvas i en dialog. .pb-spel har object-fit: contain, så trycket räknas om till den del av rutan som syns
function spelruta(titel, w, h) {
  const dlg = openModal(titel, `<canvas class="pb-spel" width="${w}" height="${h}"></canvas><div class="pb-spel-text" style="min-height:2.6em"></div>`, [{ label: $t('Stäng'), onClick: closeModal }]);
  const cv = dlg.querySelector('.pb-spel'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const pos = (e) => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / w, r.height / h); return { x: (e.clientX - r.left - (r.width - w * k) / 2) / k, y: (e.clientY - r.top - (r.height - h * k) / 2) / k }; };
  return { dlg, cv, ctx, info: dlg.querySelector('.pb-spel-text'), pos, finns: () => document.body.contains(cv) };
}
function omgangTill(S, text, avstangd, fn) {
  const fot = S.dlg.querySelector('.dlg-foot');
  if (!fot || fot.querySelector('[data-igen]')) return;
  const b = document.createElement('button');
  b.className = 'btn btn-go'; b.dataset.igen = '1'; b.textContent = text; b.disabled = avstangd;
  b.onclick = () => { closeModal(); fn(); };
  fot.prepend(b);
}
// vinsten: leksaken i leksakslådan hemma + glädje (högst 6 om dagen från arkaden)
function ge(g, id) { addToy(g, id, 1); const h = g.glad?.(3, '', 'galleria-vinst', 6) || 0; g.save(); return h; }
const vinstRad = (id, text, h) => `<div class="pb-vinst"><img src="${toyIconURL(id, 3)}" alt=""><p class="pb-vinst-text">${esc(text)}${h ? ` +${h} 😊` : ''}<br><small>${esc($t('Den ligger i leksakslådan hemma.'))}</small></p></div>`;

// ---------- 🧸 klomaskinen ----------
const KLO_LEKSAKER = ['nalle-liten', 'plysch-lilja', 'badanka', 'plysch-pipp', 'figur-posa', 'plysch-brumme', 'boll-studs', 'figur-hoa', 'nalle-mellan'];
const DJUP = (z) => 70 + z * 20;                                                  // z 0 (bakåt) … 1 (fram) → golvets y
export function openKlo(A) {
  const g = A.game;
  if (kloKvar(g) <= 0) { toast($t('🧸 Maskinen är tom för i dag. Den fylls på i morgon!')); return false; }
  if (g.money < KLO_PRIS) { toast($t`🧸 En omgång kostar ${fmt(KLO_PRIS)}. Du har inte råd.`, 'bad'); return false; }
  g.money -= KLO_PRIS; g.save(); play('coin');
  const W = 176, H = 104, S = spelruta($t('🎁 Klomaskinen'), W, H);
  // leksakernas platser: samma uppställning hela dagen, så att man kan sikta in sig
  const lekar = KLO_LEKSAKER.filter((id) => toyOf(id)).slice(0, 9).map((id, i) => ({ id, x: 46 + (i % 5) * 26 + (i > 4 ? 13 : 0) + Math.round(hash(i, g.day, 7) * 6 - 3), z: i > 4 ? 0.82 : 0.24 + hash(i, g.day, 9) * 0.12 })).slice(0, 9).filter((l) => l.x < W - 12);
  let fas = 'x', t = 0, x = 20, z = 0.5, lyft = 0, grepp = null, miss = null, sist = performance.now(), klar = false;
  const text = { x: $t('Tryck för att stanna klon i sidled.'), z: $t('Bra! Tryck igen för att stanna den i djupled.'), ner: $t('Klon går ner …'), upp: $t('Håll tummarna …') };
  const satt = (f) => { fas = f; t = 0; if (text[f]) S.info.textContent = text[f]; };
  satt('x');
  const narmast = () => lekar.map((l) => ({ l, dx: Math.abs(l.x - x), dy: Math.abs(DJUP(l.z) - DJUP(z)) })).sort((a, b) => a.dx + a.dy * 1.4 - b.dx - b.dy * 1.4)[0];
  function tryck() {
    if (klar) return;
    if (fas === 'x') { play('click'); satt('z'); } else if (fas === 'z') { play('slide'); satt('ner'); }
  }
  function nere() {
    const n = narmast();
    if (n && n.dx <= 7 && n.dy <= 6) { grepp = n.l; lekar.splice(lekar.indexOf(n.l), 1); play('pop'); } else if (n && n.dx <= 14 && n.dy <= 11) { miss = n.l; play('squeak'); } else play('miss');
    satt('upp');
  }
  function slut() {
    if (klar) return; klar = true; fas = 'klar';
    if (grepp) { kloVinst(g); const T = toyOf(grepp.id), h = ge(g, grepp.id); play('fanfare'); S.info.innerHTML = vinstRad(grepp.id, $t`🏆 Du vann: ${toyNamn(T)}!`, h); }
    else { g.save(); S.info.innerHTML = `<p class="pb-vinst-text">${esc(miss ? $t('Åh, så nära! Leksaken gled ur greppet.') : $t('Klon kom upp tom. Sikta med skuggan på golvet.'))}</p>`; }
    const kvar = kloKvar(g);
    if (kvar > 0) omgangTill(S, $t`🧸 En omgång till · ${fmt(KLO_PRIS)}`, g.money < KLO_PRIS, () => openKlo(A));
    else S.info.innerHTML += `<p class="pb-vinst-text"><small>${esc($t`Du har tagit dagens ${KLO_MAX} vinster. Maskinen fylls på i morgon.`)}</small></p>`;
  }
  const rita = () => {
    const c = S.ctx, f = (k, a, b, w, h) => { c.fillStyle = k; c.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
    f('#6a1848', 0, 0, W, H); f('#7ac4e4', 4, 8, W - 8, 52); f('#a4daf0', 4, 8, W - 8, 22); f('#c8eaf8', 4, 8, W - 8, 8);
    for (let i = 0; i < 6; i++) { const sx = 26 + i * 27, sy = 24 + (i % 2) * 14; f('#ffffff', sx, sy - 2, 1, 5); f('#ffffff', sx - 2, sy, 5, 1); }
    f('#e8a0c8', 4, 60, W - 8, 40); for (let i = 0; i < 4; i++) f(i % 2 ? '#f0b4d6' : '#e8a0c8', 4, 60 + i * 10, W - 8, 10); f('#b86898', 4, 60, W - 8, 1);
    // luckan där vinsten ramlar ut
    f('#4a1034', 8, 74, 26, 22); f('#1c0a1c', 10, 76, 22, 18); f('#ff7ab8', 8, 74, 26, 1); f('#ffe060', 19, 80, 4, 6); f('#ffe060', 17, 86, 8, 1); f('#ffe060', 18, 87, 6, 1); f('#ffe060', 19, 88, 4, 1); f('#ffe060', 20, 89, 2, 1);
    // klons skugga: där landar den
    const gy = DJUP(z);
    if (fas === 'x' || fas === 'z' || fas === 'ner') { c.fillStyle = 'rgba(74,16,52,.5)'; c.fillRect(Math.round(x) - 7, Math.round(gy) - 1, 15, 3); c.fillRect(Math.round(x) - 5, Math.round(gy) - 2, 11, 5); f('#ffffff', x, gy, 1, 1); if (fas === 'x') { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(Math.round(x), 62, 1, 38); } if (fas === 'z') { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(36, Math.round(gy), W - 42, 1); } }
    const klo = () => {
      const topp = 14, ky = Math.round(topp + lyft * (gy - 22 - topp)), kx = Math.round(x), stangd = fas === 'upp' || fas === 'hem' || klar;
      f('#5a6472', 4, 10, W - 8, 3); f('#bcc6d0', 4, 10, W - 8, 1); f('#e8b840', kx - 6, 8, 13, 6); f('#fff2b0', kx - 6, 8, 13, 1); f('#7a5214', kx - 6, 13, 13, 1);
      f('#5a6472', kx, 14, 1, ky - 14); f('#8a96a4', kx - 4, ky, 9, 5); f('#eaf0f4', kx - 4, ky, 9, 1); f('#3a424e', kx - 4, ky + 4, 9, 1);
      const o = stangd ? 5 : 9; for (const s of [-1, 1]) { f('#bcc6d0', kx + s * (o - 3), ky + 4, 2, 5); f('#8a96a4', kx + s * o, ky + 8, 2, 7); f('#eaf0f4', kx + s * (o - 2), ky + 14, 2, 2); } f('#bcc6d0', kx, ky + 5, 1, 9);
      if (grepp && stangd) drawToy(c, grepp.id, kx, ky + 32, 0, { skugga: false });
      if (miss && fas === 'upp' && t < 0.5) return;
    };
    let ritad = false;
    for (const l of [...lekar].sort((a, b) => a.z - b.z)) { if (!ritad && l.z > z) { ritad = true; if (fas !== 'x') klo(); } const gled = miss === l && fas === 'upp' && t < 0.7 ? Math.sin(t / 0.7 * Math.PI) * 9 : 0; drawToy(c, l.id, l.x, Math.round(DJUP(l.z) - gled), 0); }
    if (!ritad || fas === 'x') klo();
    f('#e04898', 0, 0, W, 6); f('#ffb8dc', 0, 0, W, 1); for (let i = 0; i < 22; i++) f((i + Math.floor(sist / 300)) % 2 ? '#ffe060' : '#ffffff', 4 + i * 8, 2, 2, 2); f('#e04898', 0, 6, 4, H); f('#a82a70', W - 4, 6, 4, H); f('#e04898', 0, H - 4, W, 4);
    c.fillStyle = 'rgba(255,255,255,.28)'; for (let j = 0; j < 40; j++) c.fillRect(150 - (j >> 1), 14 + j, 4, 1);
  };
  const steg = (nu) => {
    if (!S.finns()) { removeEventListener('keydown', tangent, true); return; }
    const dt = Math.min(0.05, (nu - sist) / 1000); sist = nu; t += dt;
    if (fas === 'x') x = 98 - Math.cos(t * 1.05) * 60;
    else if (fas === 'z') z = 0.5 - Math.cos(t * 1.7) * 0.5;
    else if (fas === 'ner') { lyft = Math.min(1, t / 0.9); if (t >= 1) nere(); }
    else if (fas === 'upp') { lyft = Math.max(0, 1 - Math.max(0, t - 0.25) / 0.9); if (t > 1.25) satt('hem'); }
    else if (fas === 'hem') { x += (21 - x) * Math.min(1, dt * 5); if (Math.abs(x - 21) < 1) slut(); }
    rita(); requestAnimationFrame(steg);
  };
  const tangent = (e) => { if (!S.finns()) { removeEventListener('keydown', tangent, true); return; } if ((e.key === ' ' || e.key === 'Enter') && !klar) { e.preventDefault(); e.stopImmediatePropagation(); tryck(); } };
  addEventListener('keydown', tangent, true);
  S.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); tryck(); });
  globalThis.__klo = { tryck, fas: () => fas, lekar, klar: () => klar, sikta: (i, dx = 0) => { x = lekar[i].x + dx; z = lekar[i].z; satt('ner'); }, vann: () => grepp?.id || null, nara: () => !!miss };
  requestAnimationFrame(steg);
  return true;
}

// ---------- 🪶 kittelmullvaden ----------
const TID = 25, HAL = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 36 + (i % 3) * 56, y: i < 3 ? 52 : 92 }));
export function openKittel(A) {
  const g = A.game;
  if (g.money < KITTEL_PRIS) { toast($t`🪶 En omgång kostar ${fmt(KITTEL_PRIS)}. Du har inte råd.`, 'bad'); return false; }
  g.money -= KITTEL_PRIS; g.save(); play('coin');
  const W = 184, H = 104, S = spelruta($t('🪶 Kittelmullvaden'), W, H);
  let t = 0, poang = 0, nasta = 0.9, nr = 0, klar = false, sist = performance.now(), fj = { x: W / 2, y: 60, t: -9 }, plus = [];
  const uppe = HAL.map(() => null);                                                 // { typ, t, tid, skrattar }
  S.info.innerHTML = `${esc($t('Tryck på mullvadarna och kittla dem! Guldmullvaden ger 3 poäng.'))}<br>${esc($t('Låt igelkotten sova.'))}`;
  function ny() {
    const fria = uppe.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
    if (fria.length < 3) return;
    nr += 1;
    const typ = nr % 9 === 0 ? 'guld' : nr % 5 === 3 ? 'igel' : 'van';
    uppe[fria[Math.floor(Math.random() * fria.length)]] = { typ, t: 0, tid: (typ === 'guld' ? 1.15 : 1.75) - Math.min(0.5, t * 0.02), skrattar: 0 };
  }
  function kittla(i) {
    const u = uppe[i], h = HAL[i];
    if (klar) return false;
    fj = { x: h.x, y: h.y - 16, t };
    if (!u || u.skrattar || u.t < 0.06) { play('bu'); return false; }
    const p = u.typ === 'guld' ? 3 : u.typ === 'igel' ? -2 : 1;
    poang = Math.max(0, poang + p); u.skrattar = 0.001;
    plus.push({ x: h.x, y: h.y - 26, s: p > 0 ? `+${p}` : `${p}`, t: 0, ok: p > 0 }); play(p === 3 ? 'pling' : p > 0 ? 'squeak' : 'miss');
    return true;
  }
  const rita = () => {
    const c = S.ctx, f = (k, a, b, w, h) => { c.fillStyle = k; c.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
    f('#8accec', 0, 0, W, 34); f('#b0def2', 0, 16, W, 18); f('#ffffff', 24, 16, 18, 4); f('#ffffff', 28, 13, 10, 3); f('#ffffff', 128, 20, 22, 4); f('#ffffff', 134, 17, 11, 3);
    for (let x = 0; x < W; x += 1) { const y = 28 - Math.round(3 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.13)); f('#58aa54', x, y, 1, 1); f('#348442', x, y + 1, 1, 10); }
    f('#7cc86a', 0, 34, W, 70); for (let j = 0; j < 7; j++) if (j % 2) f('#6cb85c', 0, 34 + j * 10, W, 10); f('#bcec9c', 0, 34, W, 1);
    for (let i = 0; i < 26; i++) { const x = (i * 37 + 9) % W, y = 40 + (i * 23) % 60; f('#48a04a', x, y, 1, 3); f('#bcec9c', x + 1, y + 1, 1, 2); } for (const [x, y] of [[8, 46], [64, 66], [120, 44], [174, 70], [62, 98], [122, 98]]) { f('#fff8ec', x - 1, y, 3, 1); f('#fff8ec', x, y - 1, 1, 3); f('#e8b840', x, y, 1, 1); }
    HAL.forEach((h, i) => {
      const { x, y } = h, u = uppe[i];
      f('#8a5a34', x - 18, y - 4, 37, 9); f('#8a5a34', x - 15, y - 6, 31, 12); f('#b07a4a', x - 15, y - 6, 31, 1); f('#2a1a14', x - 14, y - 4, 29, 7); f('#2a1a14', x - 11, y - 5, 23, 9);
      if (u) {
        const inn = Math.min(1, u.t / 0.16), ut = u.skrattar ? Math.max(0, 1 - Math.max(0, u.skrattar - 0.45) / 0.18) : Math.min(1, (u.tid - u.t) / 0.16), k = Math.max(0, Math.min(inn, ut)), skak = u.skrattar && u.skrattar < 0.45 ? Math.round(Math.sin(u.skrattar * 60) * 1.4) : 0;
        c.save(); c.beginPath(); c.rect(x - 20, y - 40, 40, 42); c.clip(); mullvad(c, x + skak, y + 2 + Math.round((1 - k) * 26), u.typ, u.skrattar > 0 && u.typ !== 'igel'); c.restore();
      }
      f('#8a5a34', x - 16, y + 2, 33, 4); f('#6a4224', x - 14, y + 5, 29, 1); f('#c89464', x - 15, y + 2, 31, 1);
      f('#fff8ec', x + 13, y + 1, 7, 7); ctxText(c, SMALL, String(i + 1), x + 15, y + 2, '#5a3a1e');
    });
    // fjädern
    if (!klar) { const v = t - fj.t < 0.4 ? Math.round(Math.sin((t - fj.t) * 40) * 3) : 0, x = Math.round(fj.x) + 8 + v, y = Math.round(fj.y) - 4; for (let j = 0; j < 14; j++) { const b = j < 3 ? 1 : j < 10 ? 3 : 1; f('#f07e66', x + (j >> 1) - b, y - j, b, 1); f('#ffb09a', x + (j >> 1), y - j, b, 1); f('#fff8ec', x + (j >> 1), y - j, 1, 1); } f('#fff8ec', x - 1, y, 1, 2); f('#fff8ec', x - 2, y + 2, 1, 2); }
    for (const p of plus) ctxText(c, SMALL, p.s, p.x - 4, Math.round(p.y - p.t * 16), p.ok ? '#7a2420' : '#3a424e');
    f('#3c2262', 0, 0, W, 10); f('#8a5ed0', 0, 9, W, 1); ctxText(c, SMALL, $t`POÄNG ${poang}`, 4, 2, '#ffdc70'); const s = $t`TID ${Math.max(0, Math.ceil(TID - t))}`; ctxText(c, SMALL, s, W - textW(SMALL, s) - 4, 2, '#ffffff');
  };
  function slut() {
    if (klar) return; klar = true;
    const r = kittelKlar(g, poang), h = poang > 0 ? g.glad?.(1, '', 'galleria-kittel', 2) || 0 : 0;
    g.save(); play(r.rek ? 'fanfare' : 'ding');
    S.info.innerHTML = `<p class="pb-vinst-text">${esc($t`Poäng: ${poang} · Biljetter: +${r.n} 🎟️`)}${r.rek ? ` · ${esc($t('nytt rekord!'))}` : ''}${h ? ` +${h} 😊` : ''}<br><small>${esc($t`Dina biljetter: ${galleriaAv(g).lotter}. Byt dem mot leksaker vid vinstdisken.`)}</small></p>`;
    omgangTill(S, $t`🪶 En omgång till · ${fmt(KITTEL_PRIS)}`, g.money < KITTEL_PRIS, () => openKittel(A));
  }
  const steg = (nu) => {
    if (!S.finns()) { removeEventListener('keydown', tangent, true); return; }
    const dt = Math.min(0.05, (nu - sist) / 1000); sist = nu; t += dt;
    if (!klar) { nasta -= dt; if (nasta <= 0) { nasta = Math.max(0.5, 0.95 - t * 0.018); ny(); } }
    uppe.forEach((u, i) => { if (!u) return; u.t += dt; if (u.skrattar) u.skrattar += dt; if (u.skrattar ? u.skrattar > 0.63 : u.t > u.tid) uppe[i] = null; });
    for (const p of plus) p.t += dt; plus = plus.filter((p) => p.t < 0.8);
    if (!klar && t >= TID) slut();
    rita(); requestAnimationFrame(steg);
  };
  const tangent = (e) => { if (!S.finns()) { removeEventListener('keydown', tangent, true); return; } const n = Number(e.key); if (n >= 1 && n <= 6 && !klar) { e.preventDefault(); e.stopImmediatePropagation(); kittla(n - 1); } };
  addEventListener('keydown', tangent, true);
  S.cv.addEventListener('pointermove', (e) => { const p = S.pos(e); if (t - fj.t > 0.4) fj = { x: p.x - 8, y: p.y, t: -9 }; });
  S.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = S.pos(e), i = HAL.findIndex((h) => Math.abs(p.x - h.x) <= 26 && p.y > h.y - 32 && p.y <= h.y + 9); if (i >= 0) kittla(i); });
  globalThis.__kittel = { kittla, uppe, HAL, poang: () => poang, klar: () => klar, spola: (s) => { t += s; } };
  requestAnimationFrame(steg);
  return true;
}

// ---------- 🎟️ vinstdisken ----------
export function bytVinst(g, id) {
  const v = VINSTER.find((q) => q.id === id), G = galleriaAv(g);
  if (!v || !toyOf(id) || G.lotter < v.lotter) return false;
  G.lotter -= v.lotter; ge(g, id); play('buy');
  return true;
}
export function openVinster(A) {
  const g = A.game, G = galleriaAv(g);
  const kort = VINSTER.filter((v) => toyOf(v.id)).map((v) => `<button class="btn" data-vinst="${v.id}" ${G.lotter < v.lotter ? 'disabled' : ''} style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:8px 4px;min-height:92px"><img src="${toyIconURL(v.id, 2)}" alt="" style="image-rendering:pixelated;max-height:52px"><span style="font-size:var(--f1);white-space:normal">${esc(toyNamn(toyOf(v.id)))}</span><b>🎟️ ${v.lotter}</b></button>`).join('');
  const dlg = openModal($t('🎟️ Vinstdisken'), `<p style="margin-top:0">${esc($t`Dina biljetter: ${G.lotter}. Du får fler i Kittelmullvaden.`)}</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px">${kort}</div>`, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.querySelectorAll('[data-vinst]').forEach((b) => (b.onclick = () => { const id = b.dataset.vinst; if (bytVinst(g, id)) { toast($t`🎁 ${toyNamn(toyOf(id))} är din! Den ligger i leksakslådan hemma.`, 'good'); openVinster(A); } }));
}
