// 🧭 STARTGUIDEN – Carl 2026-10-08: "we need a tutorial so we can help people get to work".
// Upplägget Carl valde (av fem förslag): ATT GÖRA-LISTAN + DORIS + HANDEN.
//
//   • En liten lista uppe till vänster visar dagens nästa steg (och resten om man fäller ut den).
//   • I stan lär guiden ut MOBILEN (Carl 2026-10-11): mobilknappen och appen pulserar – 💼 Jobb → Burgarbaren →
//     🧭 Visa vägen, och på kvällen 🏠 Hem (js/core/jobben.js). Då pekar den gula 🧭-pilen (A.guide, city.js)
//     vägen. Har man inte hittat dit efter en stund i stan sätter guiden pilen själv (PIL_EFTER).
//   • På Burgarbaren pratar Doris i en pratbubbla och handen pekar på JOBBA HÄR-skylten.
//   • I serveringsjobbet visar handen först hur man gör (ta maten → ge den till kunden), sedan
//     "DIN TUR!".
//
// Första dagen: gå ut ur husvagnen → till Burgarbaren → fråga Doris om jobb → servera första kunden
// → jobba klart passet (lönen) → ät något → gå hem och sov. Stegen bockas av när de HÄNDER (guiden
// läser spelets läge: scenen, intjänat, mättnaden, dagen) – i vilken ordning som helst, och även om
// man väljer ett annat jobb eller äter någon annanstans.
//
// Nya spelare får guiden direkt (main.js begin). Den går att hoppa över (× i listan) och att köra
// igen under ⚙ Inställningar. Testrobotarna (navigator.webdriver) slipper den, utom med ?guide.
// Scenerna frågar guideStep() och ritar handen själva med drawGuideHand (samma pixelkorn som scenen).
import { foto } from './fotolage.js';   // 📸 fotoläget (js/core/foto.js)
import { $t } from './i18n.js';
import { toast, openModal, closeModal, esc, modalOpen } from './ui.js';
import { play } from './sound.js';
import { SMALL, ctxText, textW } from './floor-pix.js';
import { homeBuilding } from '../city/citymap.js';
import { drawPerson } from './people.js';   // 🎉 figuren som hoppar när guiden är klar

const KEY = 'snabbfilen_startguide';
const STEPS = [
  { id: 'ut', ik: '🚪', text: $t('Gå ut ur husvagnen'), tip: $t('Gå till dörren där det står UT.') },
  { id: 'dit', ik: '🍔', text: $t('Gå till Burgarbaren'), tip: $t('Följ den gula pilen – eller tryck på lappen nere till vänster, så går du dit själv.') },
  { id: 'jobb', ik: '💼', text: $t('Fråga Doris om jobb'), tip: $t('Följ pilen till Doris vid disken. Tryck på skylten JOBBA HÄR och välj Servera.') },
  { id: 'servera', ik: '🍽️', text: $t('Servera din första kund'), tip: $t('Ta maten från disken och ge den till kunden som vill ha just den.') },
  { id: 'lon', ik: '💵', text: $t('Jobba klart passet'), tip: $t('Lönen kommer direkt när passet är slut.') },
  { id: 'mat', ik: '🍴', text: $t('Ät något'), tip: $t('Köp mat vid disken och sätt dig vid ett bord – eller handla i närbutiken.') },
  { id: 'sov', ik: '🛏️', text: $t('Gå hem och sov'), tip: $t('Följ pilen hem och lägg dig i sängen.') },
];
// stegen där pilen i stan visar vägen (byggnadens id i js/city/map.js)
const ARROW = { dit: () => 'burgare', sov: (g) => homeBuilding(g)?.id || null };
// stegen där man ska använda mobilen för att få pilen: appen, jobbet i Jobb-appen och tipset tills pilen finns
const MOBIL = {
  dit: { app: 'jobb', jobb: 'burgare', tip: () => $t('Öppna mobilen 📱 nere till höger och tryck på Jobb. Välj Burgarbaren – då visar en pil vägen.') },
  sov: { app: 'hem', tip: () => $t('Öppna mobilen 📱 nere till höger och tryck på Hem – då visar en pil vägen hem.') },
};
// alla pass man har jobbat (game.js endShift räknar upp jobs[jobb] även när lönen blir 0 kr)
const antalPass = (g) => Object.values(g?.jobs || {}).reduce((a, n) => a + (n | 0), 0);
const PIL_EFTER = 25;   // sekunder i stan utan pil → guiden sätter den själv (ingen ska fastna)

let S = null;          // { on, done: {id: true}, earned, day, open }
let A0 = null, el = null, pollT = 0, lastScene = '', lastH = null, ate = 0;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* privat läge */ } };
const robot = () => typeof navigator !== 'undefined' && navigator.webdriver && !new URLSearchParams(location.search).has('guide');

// det steg som står på tur (null = guiden är av eller klar)
export function guideStep() {
  if (!S?.on) return null;
  return STEPS.find((s) => !S.done[s.id])?.id || null;
}
export const guideOn = () => !!S?.on;
// Vad guiden vill att man trycker på i mobilen just nu: { app, jobb } eller null (mobilen.js och jobben.js
// pulserar knapparna). Bara när pilen inte redan visar vägen och man inte redan är framme.
export function guidePeka() {
  const step = guideStep(), m = MOBIL[step], A = A0;
  if (!m || !A?.game) return null;
  const sc = A.sceneName || '';
  if (sc.startsWith('jobb') || sc === 'burgarbar' || (step === 'sov' && sc === 'room')) return null;
  const mal = ARROW[step]?.(A.game);
  if (!mal || A.guide?.id === mal) return null;
  return { app: m.app, jobb: m.jobb || null };
}

// Starta guiden från början (nya spelare, eller ⚙ Inställningar → Startguiden)
export function startGuide(A, { force = false } = {}) {
  A0 = A;
  if (!force && robot()) return;
  const g = A.game;
  S = { on: true, done: {}, earned: g.earned | 0, day: g.day | 0, open: false, pass: antalPass(g) };
  lastH = g.hunger; ate = 0; lastScene = '';
  save();
  render();
}
// Vid start: fortsätt en påbörjad guide (sidan laddades om mitt i första dagen)
export function resumeGuide(A) {
  A0 = A;
  const s = load();
  if (s?.on && !robot()) { S = s; lastH = A.game.hunger; render(); }
}
// Spelare som började före startguiden (v0.96) fick den aldrig – Carl 2026-10-10: kompisen som spelar på
// engelska "har inte fått tutorialen". Den som aldrig har haft guiden får frågan EN gång, när spelet är lugnt
// (ingen ruta öppen, hemma eller i stan). Nya spelare får guiden ändå vid välkomsten och frågas aldrig.
const ERBJUDEN = 'snabbfilen_startguide_erbjuden';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return '1'; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat läge */ } };
export function offerGuide(A) {
  A0 = A;
  if (robot() || load() || lsGet(ERBJUDEN)) return;
  const koll = setInterval(() => {
    if (load() || lsGet(ERBJUDEN)) { clearInterval(koll); return; }   // (guiden har startat – en ny figur)
    if (modalOpen() || A.attract || !A.game || !/^(room|city)$/.test(A.sceneName || '')) return;
    clearInterval(koll);
    lsSet(ERBJUDEN, '1');
    openModal($t('🧭 Startguiden'), `<p style="font-size:var(--f2);margin-top:0">${$t('Nytt i Pixelstaden: en guide som visar hur du kommer igång – ut genom dörren, ett pass på Burgarbaren, mat och sömn.')}</p>
      <p style="font-size:var(--f2)">${$t('Vill du prova den nu? Du hittar den också under ⚙ Inställningar.')}</p>`, [
      { label: $t('Nej tack'), onClick: closeModal },
      { label: $t('🧭 Ja, visa mig!'), cls: 'btn-go', onClick: () => { closeModal(); startGuide(A, { force: true }); } },
    ], { closable: false });
  }, 4000);
}
export function stopGuide() {
  const varPa = !!S?.on;
  if (S) { S.on = false; save(); }
  render();
  if (varPa) A0?.onGuideKlar?.();   // 🎯 livsmålen (main.js) när guiden hoppas över
}

function complete(id) {
  if (!S?.on || S.done[id]) return;
  S.done[id] = true;
  save();
  const st = STEPS.find((s) => s.id === id);
  // 📊 statistiken (js/core/stats8.js): var nya spelare faller bort i första passet
  if (STAT_STEG[id]) try { window.stats8?.h(STAT_STEG[id]); } catch { /* ok */ }
  play('ok');
  toast(`✔ ${st.text}`, 'good');
  if (!guideStep()) finish();
  render();
}
const STAT_STEG = { ut: 'guide_ut', jobb: 'guide_jobb', mat: 'guide_mat' };
function finish() {
  S.on = false; S.fin = true; save();
  try { window.stats8?.h('intro_klar'); } catch { /* 📊 statistiken (js/core/stats8.js) */ }
  play('coin');
  const dlg = openModal($t('🎉 Bra jobbat!'), `<div class="sg-fest"><canvas class="sg-fest-cv" aria-hidden="true"></canvas></div>
    <p style="font-size:var(--f2);margin-top:0">${$t('Nu kan du klara dig själv i Pixelstaden!')}</p>
    <p style="font-size:var(--f2)">${$t('I mobilen 📱 nere till höger hittar du alla jobb under Jobb, vägen hem under Hem, och kartan, kompisarna och livsmålen. Ju mer du jobbar, desto bättre betalt.')}</p>`,
  [{ label: $t('Tack, Doris!'), cls: 'btn-go', onClick: closeModal }]);
  festa(dlg?.querySelector?.('.sg-fest-cv'), A0?.avatar?.look);
  A0?.onGuideKlar?.();   // 🎯 sedan livsmålen (main.js väntar tills ingen ruta är öppen)
}

// 🎉 apprapporten 17 dec (Carls val 21): när första dagen är klar hoppar ens egen figur av glädje under fallande
// konfetti – inte bara en ruta. Allt ritas i pixlar (heltalssteg, ingen utjämning) på en liten duk som skalas upp.
const KONF = ['#e04848', '#ffd23f', '#4a8de0', '#52b464', '#ff9cc4', '#9a6ad8', '#f08a2a'];
const HOPP = [0, -2, -4, -5, -5, -4, -2, 0, 0, 0];   // figurens höjd per bildruta (12 bildrutor/s)
function festa(cv, look) {
  if (!cv || !look) return;
  const W = 96, H = 50, S = innerWidth < 760 || innerHeight < 470 ? 3 : 4, k = S * Math.max(1, Math.round(devicePixelRatio || 1));
  cv.width = W * k; cv.height = H * k; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ny = (y) => ({ x: rnd() * W, y, v: 14 + rnd() * 16, w: rnd() * 6.28, c: KONF[Math.floor(rnd() * KONF.length)], s: rnd() < 0.3 ? 2 : 1 });
  const bitar = Array.from({ length: 46 }, () => ny(-rnd() * H));
  const stilla = matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let t = 0, f = 0, last = performance.now();
  const rita = () => {
    ctx.clearRect(0, 0, W, H);
    for (const b of bitar) { ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x + Math.sin(b.w + t * 3) * 2), Math.round(b.y), b.s, 1 + (Math.floor(t * 6 + b.w) % 2)); }
    const hy = stilla ? 0 : HOPP[f % HOPP.length];
    ctx.fillStyle = 'rgba(42,28,30,.35)';   // markskuggan krymper när figuren är uppe i luften
    const sw = hy < -3 ? 8 : 10; ctx.fillRect(48 - sw / 2, 47, sw, 2); ctx.fillRect(48 - sw / 2 + 1, 46, sw - 2, 1);
    drawPerson(ctx, 48, 47 + hy, look, 'down', hy < 0 ? 4 : 0);
  };
  const steg = (nu) => {
    if (!cv.isConnected) return;
    const dt = Math.min(0.1, (nu - last) / 1000); last = nu; t += dt;
    const nf = Math.floor(t * 12); if (nf !== f) f = nf;
    for (const b of bitar) { b.y += b.v * dt; if (b.y > H + 2 && t < 3.5) Object.assign(b, ny(-2)); }
    rita();
    if (t < 6 && !stilla) requestAnimationFrame(steg);
  };
  rita(); if (!stilla) requestAnimationFrame(steg);
}

// Varje bildruta från main.js (läser läget fyra gånger i sekunden)
export function guideTick(A, dt) {
  A0 = A;
  if (!S?.on) { if (el && !el.classList.contains('hidden')) render(); return; }
  if ((pollT -= dt) > 0) return;
  pollT = 0.25;
  const g = A.game, sc = A.sceneName || '';
  const inJob = sc.startsWith('jobb');
  if (sc === 'city') complete('ut');
  if (sc === 'burgarbar' || inJob) complete('dit');
  if (inJob) complete('jobb');
  if (sc === 'jobbburgare' && (A.scene?._debug?.stats?.ok | 0) >= 1) complete('servera');
  if ((g.earned | 0) > S.earned) { complete('servera'); complete('lon'); }
  // apprapporten 17 dec (Carls val 13): ett första pass som gick dåligt (0 kr) gav ingen lön, och då stod guiden kvar på
  // «Servera din första kund» i staden och hemma, där det inte går att göra. Nu räcker det att passet är slut.
  if (S.pass == null) S.pass = antalPass(g);
  if (antalPass(g) > S.pass) {
    const missade = !S.done.servera;
    S.pass = antalPass(g);
    complete('servera'); complete('lon');
    if (missade) setTimeout(() => toast($t('Nästa gång på Burgarbaren: ge maten till kunden som vill ha just den.')), 1500);
  }
  // mättnaden stiger bara när man äter (sömnens middag räknas inte: dagen byts samtidigt)
  if (lastH !== null && g.hunger > lastH && g.day === S.dayNow) ate += g.hunger - lastH;
  lastH = g.hunger; S.dayNow = g.day;
  if (ate >= 3) complete('mat');
  if ((g.day | 0) > S.day) complete('sov');
  const step = guideStep();
  if (step === 'mat' && g.hunger >= 95) complete('mat'); // redan proppmätt – inget att äta nu
  // pilen i stan: när man kommer ut (eller när steget blir aktuellt därute) – tar man bort den
  // med × kommer den tillbaka först nästa gång man går ut
  const arrowFor = ARROW[step]?.(g);
  if (S.arrowStep !== step) { S.arrowStep = step; S.letat = 0; }
  if (sc === 'city' && arrowFor && A.guide?.id !== arrowFor && !A.attract) {
    S.letat = (S.letat || 0) + 0.25;
    if (S.letat >= PIL_EFTER) { A.guide = { id: arrowFor }; S.letat = 0; }
  }
  lastScene = sc;
  render();
}

// ---------- listan (DOM, uppe till vänster under HUD:en) ----------
function render() {
  if (!el) {
    if (typeof document === 'undefined') return;
    el = document.createElement('div');
    el.id = 'startguide';
    el.className = 'hidden';
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sg]');
      if (!b || !S) return;
      if (b.dataset.sg === 'fold') { S.open = !S.open; save(); play('click'); render(); }
      if (b.dataset.sg === 'skip') skipAsk();
    });
  }
  const A = A0, sc = A?.sceneName || '';
  const step = guideStep();
  const hide = !step || !A || A.attract || sc.startsWith('jobb') || sc === 'koket';
  el.classList.toggle('hidden', hide);
  if (hide) { document.documentElement.style.removeProperty('--toast-top'); return; }
  const n = STEPS.filter((s) => S.done[s.id]).length;
  const cur = STEPS.find((s) => s.id === step);
  const peka = guidePeka();
  const tip = peka ? MOBIL[step].tip() : cur.tip;
  const key = `${step}|${n}|${S.open}|${peka ? 'm' : ''}`;
  if (el.dataset.key !== key) {
    el.dataset.key = key;
    // apprapporten 17 dec (Carls val 3): ett steg i taget, mitt uppe under mätarna, i större text och med ett större ×.
    // Rubriken fäller ut hela listan för den som vill se alla steg.
    const row = (s) => `<li class="${S.done[s.id] ? 'ok' : s.id === step ? 'nu' : ''}"><i></i>${esc(s.text)}</li>`;
    el.innerHTML = `<div class="sg-head"><button data-sg="fold" class="sg-fold">${S.open ? '▾' : '▸'} ${esc($t('FÖRSTA DAGEN'))} · ${esc($t`${n + 1} av ${STEPS.length}`)}</button><button data-sg="skip" class="sg-x" title="${esc($t('Hoppa över guiden'))}" aria-label="${esc($t('Hoppa över guiden'))}">×</button></div>
      ${S.open ? `<ol>${STEPS.map(row).join('')}</ol>` : ''}
      <p class="sg-steg"><span class="sg-ik">${cur.ik || ''}</span>${esc(cur.text)}</p>
      <p class="sg-tip">${esc(tip)}</p>`;
  }
  // under mätarna (HUD-raden eller pixelremsan) – och lapparna (#toasts) hamnar under guiden
  const hud = [document.getElementById('hud'), document.getElementById('hudpix')].map((e) => (e && e.offsetParent !== null ? e.getBoundingClientRect() : null)).filter((r) => r && r.height > 0 && r.top < innerHeight / 3);
  const top = Math.round(Math.max(6, ...hud.map((r) => r.bottom + 6)));
  if (el.style.top !== `${top}px`) el.style.top = `${top}px`;
  const r = el.getBoundingClientRect();
  document.documentElement.style.setProperty('--toast-top', `${Math.round(r.bottom + 8)}px`);
}
function skipAsk() {
  play('click');
  openModal($t('🧭 Hoppa över guiden?'), `<p style="font-size:var(--f2);margin-top:0">${$t('Du kan starta den igen under ⚙ Inställningar.')}</p>`, [
    { label: $t('Fortsätt guiden'), onClick: closeModal },
    { label: $t('Hoppa över'), cls: 'btn-go', onClick: () => { closeModal(); stopGuide(); } },
  ]);
}

// ---------- handen: en vit pixelhandske som pekar NEDÅT på (x, y) och knackar ----------
// (spetsen på pekfingret hamnar på x, y; ringen pulserar runt målet)
const HAND = [
  '....##########..',
  '....#wwwwwwww#..',
  '....#wwwwwwww#..',
  '...#wwwwwwwwww#.',
  '...#wwwwwwwwww#.',
  '..#wwwwwwwwwwww#',
  '..#wwwwwwwwwwww#',
  '.#www#wwwwwwwww#',
  '.#ww##ww#ww#ww#.',
  '..##.#ww#ww#ww#.',
  '.....#ww#ww###..',
  '.....#ww###.....',
  '.....#ww#.......',
  '.....#ww#.......',
  '.....#ww#.......',
  '......##........',
];
const HC = { '#': '#17151a', w: '#fffaf0', s: '#d9cfbe' };
export function drawGuideHand(ctx, x, y, label = '', { below = false } = {}) {
  if (foto.pa) return;   // (📸 fotoläget)
  const t = performance.now() / 1000;
  const tap = Math.max(0, Math.sin(t * 5)) * 3 | 0;
  // ringen runt målet
  const r = 3 + ((t * 8) % 6 | 0);
  ctx.fillStyle = '#ffd23f';
  for (let a = 0; a < 24; a++) {
    const px = Math.round(x + Math.cos(a / 24 * Math.PI * 2) * r), py = Math.round(y + Math.sin(a / 24 * Math.PI * 2) * r * 0.6);
    ctx.fillRect(px, py, 1, 1);
  }
  // handen (spetsen = rad 15, kolumn 6–7)
  const ox = Math.round(x) - 7, oy = Math.round(y) - 16 - tap;
  ctx.fillStyle = 'rgba(20,12,28,0.35)';
  for (let j = 0; j < HAND.length; j++) for (let i = 0; i < HAND[j].length; i++) if (HAND[j][i] !== '.') ctx.fillRect(ox + i + 1, oy + j + 1, 1, 1);
  for (let j = 0; j < HAND.length; j++) for (let i = 0; i < HAND[j].length; i++) {
    const c = HC[HAND[j][i]];
    if (c) { ctx.fillStyle = (HAND[j][i] === 'w' && i >= 11) ? HC.s : c; ctx.fillRect(ox + i, oy + j, 1, 1); }
  }
  if (label) {
    const w = textW(SMALL, label) + 6, lx = Math.round(x - w / 2), ly = below ? Math.round(y) + 5 : oy - 12;
    ctx.fillStyle = '#17151a'; ctx.fillRect(lx - 1, ly - 1, w + 2, 11);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(lx, ly, w, 9);
    ctxText(ctx, SMALL, label, lx + 3, ly + 2, '#17151a');
  }
}

// ---------- pilen: en guldpil vid figurens fötter som pekar mot målet (samma som 🧭-pilen i stan) ----------
// Carl 2026-10-09: "den visar inte vad man ska göra när man kommer in i Burgarbaren – borde vara en pil
// till Doris". Polygonen rastreras i 16 riktningar (stadens pixelkorn), guld med mörk kant.
const ARROWS = new Map();
function arrowImg(ang) {
  const q = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16;
  if (ARROWS.has(q)) return ARROWS.get(q);
  const a = q * Math.PI / 8, N = 21, H = 10, ca = Math.cos(a), sa = Math.sin(a);
  const poly = [[-7, -2.3], [1.5, -2.3], [1.5, -6.6], [8.6, 0], [1.5, 6.6], [1.5, 2.3], [-7, 2.3]];
  const inside = (px, py) => {
    const lx = px * ca + py * sa, ly = -px * sa + py * ca;
    let inn = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > ly) !== (yj > ly) && lx < (xj - xi) * (ly - yi) / (yj - yi) + xi) inn = !inn; }
    return inn ? ly : null;
  };
  const m = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m.push(inside(x - H + 0.5, y - H + 0.5));
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const g2 = c.getContext('2d');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = m[y * N + x];
    if (v !== null) { g2.fillStyle = v < -0.8 ? '#ffe680' : v < 1.2 ? '#ffd23f' : '#d99a18'; g2.fillRect(x, y, 1, 1); continue; }
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < N && Y < N && m[Y * N + X] !== null; });
    if (nb) { g2.fillStyle = '#17151a'; g2.fillRect(x, y, 1, 1); }
  }
  ARROWS.set(q, c);
  return c;
}
// pilen runt figuren (x, y = fötterna) mot (tx, ty); gungar ut och in
export function drawGuideArrow(ctx, x, y, tx, ty) {
  if (foto.pa) return;   // (📸 fotoläget)
  const t = performance.now() / 1000, ang = Math.atan2(ty - y, tx - x), r = 17 + Math.round(Math.sin(t * 6) * 2);
  ctx.drawImage(arrowImg(ang), Math.round(x + Math.cos(ang) * r) - 10, Math.round(y - 4 + Math.sin(ang) * r * 0.7) - 10);
}
// målet syns inte: en pil och en lapp i bildkanten (skärmkoordinater). dir 1 = höger kant, −1 = vänster.
// Svaret är lappens rektangel [x0, y0, x1, y1] – scenen gör den klickbar (gå dit).
export function drawGuideEdge(ctx, { x0, x1, y, dir, label }) {
  if (foto.pa) return;   // (📸 fotoläget)
  const t = performance.now() / 1000, bob = Math.round(Math.sin(t * 6) * 2) * dir;
  const ax = dir > 0 ? x1 - 13 + bob : x0 + 13 + bob;
  ctx.drawImage(arrowImg(dir > 0 ? 0 : Math.PI), ax - 10, Math.round(y) - 10);
  const w = textW(SMALL, label) + 8, lx = dir > 0 ? ax - 14 - w : ax + 14, ly = Math.round(y) - 5;
  ctx.fillStyle = '#17151a'; ctx.fillRect(lx - 1, ly - 1, w + 2, 11);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(lx, ly, w, 9);
  ctxText(ctx, SMALL, label, lx + 4, ly + 2, '#17151a');
  return [Math.min(lx, ax - 12) - 2, ly - 8, Math.max(lx + w, ax + 12) + 2, ly + 18];
}
