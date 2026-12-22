// 💰 LÖNEN RÄKNAS UPP (apprapporten 17 dec, a5): lönebeskedet visade siffrorna direkt och plånboken bytte belopp på
// en bildruta. Nu räknas «💰 Lön» upp från 0 i rutan (högst 1 s, med små myntljud som stiger i ton), och när man
// tar lönen flyger 3–5 pixelmynt (pixikon 'mynt') i en båge från rutan till plånboken uppe till vänster, som
// studsar till för varje mynt (js/core/planbok.js). Ett tryck i rutan hoppar över uppräkningen.
// Av vid «minska rörelse»; testrobotarna utan ?lonen ser det gamla läget (planbok.animPa).
import { fmt } from '../game.js';
import { ikonURL } from './pixikon.js';
import { toner } from './sound.js';
import { planbokPunkt } from './hud-pix.js';
import { animPa, hallInne, hallet, slapp, slappAllt } from './planbok.js';

const RAKNA_MAX = 1000;     // uppräkningen tar högst 1 s (kortare för små löner)
const FLYG_MS = 560, FLYG_GLAPP = 90;
const blipp = (hz, vol = 0.05) => toner([[hz, 0, 0.035]], { type: 'triangle', vol });

// Lönebeskedet är öppet (dlg = rutan från openModal): lönen ligger kvar i rutan och räknas upp i elementet
// [data-lon]. Returnerar { klar() } – klar() hoppar till slutbeloppet (tryck i rutan, eller när man tar lönen).
export function raknaLon(dlg, kr) {
  const el = dlg?.querySelector('[data-lon]');
  const slut = fmt(kr);
  const tom = { klar() {}, el };
  if (!el || !animPa() || !(kr > 0)) return tom;
  hallInne(kr);
  // samma bredd hela tiden, så att raden inte hoppar när siffrorna blir fler
  el.classList.add('lon-raknar');
  el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px';
  const dur = Math.min(RAKNA_MAX, 420 + kr * 2);
  const t0 = performance.now();
  let raf = 0, sistBlipp = -1e9, klar = false;
  const avsluta = () => {
    if (klar) return; klar = true;
    cancelAnimationFrame(raf);
    el.textContent = slut;
    blipp(1976, 0.06);
    dlg.removeEventListener('pointerdown', tryck, true);
  };
  const steg = (t) => {
    if (klar) return;
    const k = Math.min(1, (t - t0) / dur);
    if (k >= 1 || !el.isConnected) { avsluta(); return; }
    el.textContent = fmt(Math.round(kr * (1 - (1 - k) ** 3)));
    if (t - sistBlipp > 95) { sistBlipp = t; blipp(1100 + 700 * k, 0.04); }
    raf = requestAnimationFrame(steg);
  };
  // ett tryck i rutan (inte på knapparna – de tar lönen) hoppar över uppräkningen
  const tryck = (e) => { if (!e.target.closest?.('.dlg-foot')) avsluta(); };
  dlg.addEventListener('pointerdown', tryck, true);
  el.textContent = fmt(0);
  raf = requestAnimationFrame(steg);
  return { klar: avsluta, el };
}

// css-punkter per spelpixel (mynten ritas i spelets pixelkorn)
function spelpixel() {
  const A = globalThis.SF, cv = document.getElementById('scene');
  const r = cv?.getBoundingClientRect();
  if (!A?.pxs || !r?.width || !cv.width) return 2;
  return r.width / (cv.width / A.pxs);
}
// Plånboken: pixelremsans mynt, annars 💰 i HUD-raden. null = inga mätare syns (då kommer pengarna fram direkt).
function planbokMal() {
  const p = planbokPunkt();
  if (p) return p;
  const el = document.getElementById('hud-money');
  if (!el || el.offsetParent === null) return null;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height || r.bottom < 0) return null;
  return { x: r.left + Math.min(12, r.width / 2), y: r.top + r.height / 2 };
}

// Man tar lönen: mynten flyger från rutans lönerad (fran = DOMRect, tas innan rutan stängs) till plånboken.
export function flygMynt(fran, kr) {
  const kvar = hallet();
  if (!kvar) return;
  const mal = planbokMal();
  if (!animPa() || !mal || !fran || !(fran.width || fran.height)) { slappAllt(); return; }
  const n = kr < 100 ? 3 : kr < 600 ? 4 : 5;
  const px = spelpixel(), S = Math.round(16 * px);
  const x0 = fran.left + fran.width / 2, y0 = fran.top + fran.height / 2;
  const url = ikonURL('mynt');
  let delar = n, sl = 0;
  for (let i = 0; i < n; i++) {
    const img = document.createElement('img');
    img.src = url; img.alt = ''; img.className = 'lon-mynt';
    img.setAttribute('aria-hidden', 'true');
    img.style.width = img.style.height = S + 'px';
    // varje mynt startar lite bredvid det förra och tar en egen båge upp mot plånboken
    const sx = x0 + (i - (n - 1) / 2) * 7 * px, sy = y0;
    // (bågen stiger först och svänger sedan mot plånboken – och går aldrig över skärmens överkant)
    const cx = sx + (mal.x - sx) * 0.3 + (i - (n - 1) / 2) * 10 * px, cy = Math.max(S / 2, Math.min(sy, mal.y) - (24 + 6 * i) * px);
    const frames = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10, u = 1 - t;
      const x = u * u * sx + 2 * u * t * cx + t * t * mal.x, y = u * u * sy + 2 * u * t * cy + t * t * mal.y;
      const sk = 1 - 0.45 * t;   // mynten blir mindre ju närmare plånboken de kommer
      frames.push({ transform: `translate(${Math.round(x - S / 2)}px, ${Math.round(y - S / 2)}px) scale(${sk.toFixed(2)})`, offset: t });
    }
    document.body.append(img);
    const anim = img.animate(frames, { duration: FLYG_MS, delay: i * FLYG_GLAPP, easing: 'ease-in', fill: 'both' });
    anim.onfinish = () => {
      img.remove();
      delar--;
      const del = delar ? Math.round(kvar / n) : kvar - sl;   // sista myntet tar resten
      sl += del;
      slapp(del);
      blipp(1319 + 120 * (n - delar), 0.06);
    };
  }
  // skydd: allt ska ha kommit fram en stund efter sista myntet (en flik i bakgrunden kan stoppa animationerna)
  setTimeout(() => { if (hallet()) slappAllt(); document.querySelectorAll('.lon-mynt').forEach((m) => { if (!m.getAnimations().length) m.remove(); }); }, FLYG_MS + n * FLYG_GLAPP + 600);
}

// Lönebeskedets knappar: avsluta uppräkningen, minns var lönen stod och låt mynten flyga när rutan har stängts.
export function taLonen(rakna, kr) {
  rakna?.klar?.();
  const fran = rakna?.el?.isConnected ? rakna.el.getBoundingClientRect() : null;
  return () => flygMynt(fran, kr);
}
