// 🔥 SVITEN SOM FÖRLÅTER – apprapporten 17 dec (s2 + s3, «Svit med frysskydd») och RETENTION.md punkt 4: «att
// nollställa allt vid en missad dag är det sämsta valet». Delas av presentsviten (js/core/presenter.js, «dagar i
// rad»), djurets önskningar (js/pets/djurdag.js) och Pet modes omsorgssvit (js/pets/petmode-sim.js streakTick).
//   • En svit = { dagar, senast ('YYYY-MM-DD'), frys (frysskydd kvar), frysV (veckan skyddet gäller: måndagens datum),
//     bast }. Gamla sparfiler har bara { dagar, senast } – frysskyddet fylls på av sig självt första gången.
//   • Ett FRYSSKYDD per vecka (måndag–söndag): missar man en dag räddar skyddet sviten, och den fortsätter dagen
//     efter som om inget hänt (den missade dagen räknas inte). Missar man fler dagar än man har skydd börjar den om på 1.
//   • FIRANDE vid 3, 7, 14 och 30 dagar: konfetti och en pixelpokal (firaSvit). Ingen ruta att trycka bort, ingen
//     köpknapp – bilden ligger ovanpå spelet i tre sekunder och släpper igenom trycken.
// Ren logik överst (testerna kör den direkt), bilden längst ner.

export const FIRA = [3, 7, 14, 30];
export const FRYS_PER_VECKA = 1;
const RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad2 = (v) => String(v).padStart(2, '0');
const utc = (dag) => { const m = RE.exec(String(dag || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
const nyckelUtc = (t) => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`; };

// dagens nyckel i lokal tid; en ny dag börjar kl. startKl (presenterna och önskningarna: kl. 6)
export function dagNyckel(t = Date.now(), startKl = 0) {
  const d = new Date(t - startKl * 3600000);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
// hela dagar från fran till till (negativt om klockan gått bakåt, NaN om någon nyckel saknas)
export function dagarMellan(fran, till) { return Math.round((utc(till) - utc(fran)) / 864e5); }
// veckan en dag hör till: måndagens datum
export function veckaAv(dag) { const t = utc(dag); if (Number.isNaN(t)) return ''; return nyckelUtc(t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5); }
// frysskydd kvar dag (en ny vecka = ett nytt skydd)
export function frysKvar(s, dag) { return s && s.frysV === veckaAv(dag) ? Math.max(0, Math.min(FRYS_PER_VECKA, s.frys | 0)) : FRYS_PER_VECKA; }
// lever sviten dag? (räknad i dag eller i går, eller så många missade dagar som frysskydden räcker till)
export function svitLever(s, dag) {
  if (!s || !s.senast || !((s.dagar | 0) > 0)) return false;
  const g = dagarMellan(s.senast, dag);
  return g >= 0 && g - 1 <= frysKvar(s, dag);
}
export const svitNu = (s, dag) => (svitLever(s, dag) ? s.dagar | 0 : 0);

// DAGEN RÄKNAS (första gången den dagen). Ändrar s och svarar { dagar, raddad (missade dagar som skyddet täckte),
// firande (3/7/14/30 eller null), borjadeOm } – eller null om dagen redan var räknad.
export function svitSteg(s, dag) {
  if (!s || !RE.test(String(dag || '')) || s.senast === dag) return null;
  const g = dagarMellan(s.senast, dag), fk = frysKvar(s, dag), fore = s.dagar | 0;
  s.frysV = veckaAv(dag); s.frys = fk;
  let raddad = 0;
  if (s.senast && g === 1) s.dagar = fore + 1;
  else if (s.senast && fore > 0 && g >= 2 && g - 1 <= fk) { raddad = g - 1; s.frys = fk - raddad; s.dagar = fore + 1; }
  else s.dagar = 1;
  s.senast = dag; s.bast = Math.max(s.bast | 0, s.dagar);
  return { dagar: s.dagar, raddad, firande: FIRA.includes(s.dagar) ? s.dagar : null, borjadeOm: fore > 0 && s.dagar === 1 };
}
// nästa firande efter n dagar (null efter 30)
export const nastaFirande = (n) => FIRA.find((d) => d > (n | 0)) ?? null;

// ---------------------------------------------------------------- 🏆 pixelpokalen (ritas i kod, 20×24)
// brons vid 3 dagar, silver vid 7, guld vid 14, guld med stjärna vid 30. Ljuset uppifrån vänster, 4 toner per metall
// och en kontur i metallens mörkaste ton (aldrig svart), som presentpaketen i presenter.js.
const METALL = {
  brons: [0xffd8b0, 0xe0a070, 0xb87440, 0x7a4420, 0x4a2810],
  silver: [0xffffff, 0xdfe4ee, 0xaab2c4, 0x737c92, 0x3c4252],
  guld: [0xfff4b0, 0xf2c14e, 0xd0962a, 0x93621a, 0x5a3a10],
};
export const pokalMetall = (n) => (n >= 14 ? 'guld' : n >= 7 ? 'silver' : 'brons');
export function pokalBild(n = 3) {
  const W = 20, H = 24, cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!cv) return null;
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), M = METALL[pokalMetall(n)], hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const px = (x, y, c) => { g.fillStyle = hex(c); g.fillRect(x, y, 1, 1); };
  // bägaren: rader [x0, x1] uppifrån (y 3–12), rund nedtill
  const BAG = [[3, 16], [3, 16], [3, 16], [3, 16], [4, 15], [4, 15], [5, 14], [6, 13], [7, 12], [8, 11]];
  const fyll = (y, x0, x1) => { for (let x = x0; x <= x1; x++) { const d = (x - x0) / Math.max(1, x1 - x0); px(x, y, x === x0 ? M[4] : x === x1 ? M[4] : d < 0.22 ? M[0] : d < 0.55 ? M[1] : d < 0.8 ? M[2] : M[3]); } };
  BAG.forEach(([a, b], i) => fyll(3 + i, a, b));
  for (let x = 3; x <= 16; x++) px(x, 2, M[4]);                       // kanten överst
  for (let x = 4; x <= 15; x++) px(x, 3, x < 7 ? M[0] : M[1]);       // glansen på kanten
  for (let x = 4; x <= 15; x++) px(x, 4, M[3]);                       // insidan som skymtar
  // handtagen
  for (const [x, y] of [[2, 4], [1, 5], [1, 6], [1, 7], [2, 8], [3, 9]]) px(x, y, M[4]);
  for (const [x, y] of [[17, 4], [18, 5], [18, 6], [18, 7], [17, 8], [16, 9]]) px(x, y, M[4]);
  for (const [x, y] of [[2, 5], [2, 6], [2, 7]]) px(x, y, M[1]);
  for (const [x, y] of [[17, 5], [17, 6], [17, 7]]) px(x, y, M[3]);
  // foten: stjälk, knopp och sockel
  for (let y = 13; y <= 16; y++) { px(9, y, M[1]); px(10, y, M[3]); px(8, y, M[4]); px(11, y, M[4]); }
  fyll(15, 7, 12);   // (knoppen på stjälken)
  fyll(17, 7, 12);
  fyll(18, 6, 13); fyll(19, 5, 14); fyll(20, 5, 14);
  for (let x = 5; x <= 14; x++) px(x, 21, M[4]);
  // plaketten på sockeln
  for (let x = 7; x <= 12; x++) px(x, 19, M[2]);
  // stjärnan på bägaren (30 dagar och mer) eller en glimt
  if (n >= 30) { for (const [x, y] of [[9, 6], [10, 6], [8, 7], [9, 7], [10, 7], [11, 7], [9, 8], [10, 8], [8, 9], [11, 9]]) px(x, y, 0xfff8ec); px(9, 5, 0xfff8ec); px(10, 5, 0xfff8ec); }
  else { px(6, 6, 0xfff8ec); px(6, 7, M[0]); }
  // skuggan under
  g.fillStyle = 'rgba(42,28,30,.35)'; g.fillRect(4, 22, 12, 1); g.fillRect(6, 23, 8, 1);
  return cv;
}

// ---------------------------------------------------------------- 🎉 firandet: konfetti och pokalen i tre sekunder
const KONFETTI = ['#ff5dc8', '#ffd23f', '#3fc4ff', '#46a35a', '#e04848', '#8e5bd1', '#fff8ec'];
const lugn = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
// { dagar, text (rubriken), under (en rad till), pokal (false = bara konfetti) }. Svar: elementet (testerna) eller null
export function firaSvit({ dagar = 0, text = '', under = '', pokal = true, sek = 3.2 } = {}) {
  if (typeof document === 'undefined' || !document.body) return null;
  document.querySelector('.svit-fira')?.remove();
  const el = document.createElement('div');
  el.className = 'svit-fira'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.dataset.dagar = String(dagar | 0); el.dataset.pokal = pokal ? '1' : '0';
  el.style.cssText = 'position:fixed;inset:0;z-index:80;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px';
  const duk = document.createElement('canvas');
  duk.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  const W = Math.max(1, Math.round(innerWidth / 4)), H = Math.max(1, Math.round(innerHeight / 4));   // (konfettin i samma 4×-pixlar som pokalen)
  duk.width = W; duk.height = H;
  el.append(duk);
  if (pokal) {
    const p = pokalBild(dagar), k = Math.max(3, Math.min(6, Math.floor(Math.min(innerWidth, innerHeight) / 90)));
    p.style.cssText = `position:relative;width:${p.width * k}px;height:${p.height * k}px;image-rendering:pixelated;animation:svit-hopp .5s ease-out`;
    p.className = 'svit-pokal';
    el.append(p);
  }
  const t1 = document.createElement('div');
  t1.className = 'svit-text'; t1.textContent = text;
  t1.style.cssText = 'position:relative;font-family:var(--head);font-size:var(--f3,36px);color:#fff8ec;background:#2a1c1e;border:3px solid #ffd23f;padding:6px 14px;text-align:center;max-width:86vw';
  el.append(t1);
  if (under) { const t2 = document.createElement('div'); t2.className = 'svit-under'; t2.textContent = under; t2.style.cssText = 'position:relative;font-size:var(--f2,24px);color:#fff8ec;background:rgba(42,28,30,.86);padding:3px 10px;text-align:center;max-width:86vw'; el.append(t2); }
  if (!document.getElementById('svit-fira-css')) { const st = document.createElement('style'); st.id = 'svit-fira-css'; st.textContent = '@keyframes svit-hopp{0%{transform:translateY(40px) scale(.6)}70%{transform:translateY(-8px) scale(1.06)}100%{transform:none}}@media (prefers-reduced-motion:reduce){.svit-pokal{animation:none!important}}'; document.head.append(st); }
  document.body.append(el);
  const g = duk.getContext('2d'), still = lugn();
  const bitar = Array.from({ length: still ? 0 : 90 }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * 20, y: H * 0.55, vx: (Math.random() - 0.5) * 2.6, vy: -1.4 - Math.random() * 2.4, c: KONFETTI[i % KONFETTI.length], s: 1 + (i % 2) }));
  let t0 = 0;
  const rita = (ts) => {
    if (!el.isConnected) return;
    if (!t0) t0 = ts;
    const t = (ts - t0) / 1000;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.max(0, Math.min(1, (sek - t) / 0.6));
    for (const b of bitar) { b.x += b.vx; b.y += b.vy; b.vy += 0.06; b.vx *= 0.995; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
    el.style.opacity = String(Math.max(0, Math.min(1, (sek - t) / 0.5)));
    if (t >= sek) { el.remove(); return; }
    requestAnimationFrame(rita);
  };
  requestAnimationFrame(rita);
  setTimeout(() => el.remove(), (sek + 1) * 1000);   // (om bildrutorna står still i bakgrunden)
  return el;
}
