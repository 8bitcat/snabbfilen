// 👩‍🍳 KOCKEN SYNS (rapportförslag a13): spelarens händer i köket (js/scenes/koket.js), i kökets egen skala.
// Man står själv vid bänken: underarmar i vit kockrock kommer in nerifrån och händerna gör det man gör –
// hackar med kniven (vänster hand håller råvaran), rör om med sleven eller vispen, bär råvaran och kärlen, och
// två tummar upp när rätten är klar. (Stadsfiguren provades först och blev en docka: en tredjedel av kökets skala.)
// Hudtonen och färgen på manschettens rand kommer från spelarens figur (look.skin, look.shirt).
//
// BARA BILD: inga klickytor och ingen spellogik. Köket ropar så här:
//   hall(hand, hover, …)      var det man bär ritas (på telefonen glider det ner i kockens hand, ur vägen för målet)
//   kniv(…) / ror(…)          kocken tar över kniven/sleven och svarar true om köket inte ska rita den själv
//   bak(ctx, …) / fram(ctx)   händerna under pilen och det man bär / fingrarna runt det man bär
import { Pix, mix, mul, bayer } from '../core/floor-pix.js';

const FW = 384, FH = 216;
export const JUBEL = 1.1;      // sekunder: tummarna upp innan garneringsrutan kommer

// ================= måla: runda former med ljuset uppifrån vänster =================
const SO = 0x2a1f3a;
const STEEL = [0x3a3e46, 0x6a707a, 0x9aa0aa, 0xc8ccd4, 0xeef0f4];
const WOOD = [0x3e2412, 0x5e3a1c, 0x96602f, 0xb27a40, 0xcc9658];
const ROCK = [0x6c6884, 0xa6a4ba, 0xd2d2de, 0xeeeef4, 0xfffcf4];      // kockrockens vita tyg, blålila i skuggan
const hex = (h, fb) => (typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? parseInt(h.slice(1), 16) : fb);
const ramp5 = (c) => [mix(mul(c, 0.5), 0x3a1430, 0.22), mix(mul(c, 0.76), 0x6a2440, 0.14), c, mix(mul(c, 1.1), 0xfff0d8, 0.2), mix(mul(c, 1.14), 0xfff4e0, 0.48)];
const CUT = [0.12, 0.36, 0.7, 0.9];
const ton = (R, v, x, y) => { let i = 0; const u = v + (bayer(x, y) - 0.5) * 0.05; while (i < 4 && u > CUT[i]) i++; return R[i]; };
// en avsmalnande korv från (x0, y0, r0) till (x1, y1, r1). Det som redan är målat intill får ett mörkt veck.
function korv(P, x0, y0, r0, x1, y1, r1, R, o = {}) {
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-6, rm = Math.max(r0, r1) + 2;
  const X0 = Math.floor(Math.min(x0, x1) - rm), X1 = Math.ceil(Math.max(x0, x1) + rm), Y0 = Math.floor(Math.min(y0, y1) - rm), Y1 = Math.ceil(Math.max(y0, y1) + rm);
  const at = (x, y) => { const u = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L2)), ex = x + 0.5 - x0 - u * dx, ey = y + 0.5 - y0 - u * dy, r = r0 + (r1 - r0) * u; return [Math.hypot(ex, ey), r, ex, ey, u]; };
  const full = (x, y) => { const i = ((y - P.oy) * P.w + x - P.ox) * 4; return x >= P.ox && y >= P.oy && x < P.ox + P.w && y < P.oy + P.h && P.d[i + 3] > 127; };
  if (!o.slat) for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const [d, r] = at(x, y); if (d > r && d <= r + 0.95 && full(x, y)) P.px(x, y, o.veck ?? R[0]); }
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const [d, r, ex, ey, u] = at(x, y);
    if (d > r) continue;
    P.px(x, y, ton(R, 0.56 + (-ex * 0.6 - ey * 0.42) / r * 0.44 + (o.ljus || 0) * (u - 0.5), x, y));
  }
}
// konturen (sel-out): varje tom pixel bredvid något målat får grannens mörka, lila-dragna ton
function kontur(P) {
  const { w, h, d } = P, A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (A(x, y)) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (A(x + a, y + b)) { const i = ((y + b) * w + x + a) * 4; add.push([(y * w + x) * 4, mix(mul((d[i] << 16) | (d[i + 1] << 8) | d[i + 2], 0.42), SO, 0.3)]); break; }
  }
  for (const [j, c] of add) { d[j] = (c >> 16) & 255; d[j + 1] = (c >> 8) & 255; d[j + 2] = c & 255; d[j + 3] = 255; }
}
function spr(x0, y0, x1, y1, fn, kant = true) { const P = new Pix(x1 - x0, y1 - y0, x0, y0); fn(P); if (kant) kontur(P); const cv = P.flush(); cv.ax = -x0; cv.ay = -y0; return cv; }
const put = (c, cv, x, y) => c.drawImage(cv, Math.round(x) - cv.ax, Math.round(y) - cv.ay);

// ================= armen =================
// handleden i (0, 0), armen går neråt med lutningen k (pixlar åt sidan per rad): lite hud, uppvikt manschett med
// rand i tröjans färg, sedan ärmen som vidgas mot en själv, med veck som följer tygets rundning
const ARML = 150;
function armArt(k, hud, rand) {
  const n = Math.hypot(k, 1), ux = k / n, uy = 1 / n, X = Math.abs(k) * ARML + 20;
  return spr(Math.floor(k < 0 ? -X : -20), -6, Math.ceil(k < 0 ? 20 : X), ARML, (P) => {
    for (let y = -5; y < ARML; y++) for (let x = Math.floor(k * y) - 19; x <= Math.floor(k * y) + 19; x++) {
      const px = x + 0.5, py = y + 0.5, s = px * ux + py * uy, q = px * uy - py * ux;
      if (s < -4) continue;
      const man = s >= 5 && s < 12;
      const hw = s < 5 ? 4.4 + Math.max(0, s) * 0.06 : man ? 7 : 6.2 + Math.min(1, (s - 12) / 90) * 5;
      const boj = s - q * q * 0.035;                                     // runt armen: kanterna ligger lite framför mitten
      if (Math.abs(q) > hw) continue;
      const u = q / hw;
      let v = 0.62 - u * 0.4 - (Math.abs(u) > 0.8 ? 0.06 : 0), R = s < 5 ? hud : ROCK;
      if (s < 5) { if (boj > 3) v -= 0.3; }                              // manschettens skugga på handleden
      else if (man) {
        if (boj < 6) v += 0.25;
        else if (boj >= 8 && boj < 9.2) { P.px(x, y, u > 0.4 ? rand[1] : u < -0.45 ? rand[3] : rand[2]); continue; }
        else if (boj > 10.6) v -= 0.26;
      } else {
        if (boj < 13.4) v -= 0.4;                                        // skuggan under uppviket
        for (const [c0, lut, a, b] of [[20, 3, 0.05, 1], [29, -3, -1, -0.25], [40, 5, -0.1, 1], [58, -4, -1, -0.1], [78, 6, 0, 1]]) {
          const f = s - (c0 + lut * u + u * u * 3);
          if (u > a && u < b) { if (Math.abs(f) < 0.7) v -= 0.34; else if (f > -2 && f < 0) v += 0.14; }
        }
      }
      P.px(x, y, ton(R, v, x, y));
    }
  });
}

// ================= händerna =================
// höger hand, handleden i (0, 0) och fingrarna uppåt; m = -1 ger vänster hand (formen speglas, ljuset gör det inte)
function handArt(typ, m, H) {
  const N = mix(H[4], 0xffe4dc, 0.55);
  return spr(-20, -28, 21, 8, (P) => {
    const K = (a, b, r0, c, d, r1, o) => korv(P, a * m, b, r0, c * m, d, r1, H, o);
    const nagel = (x, y, w = 2) => { for (let i = 0; i < w; i++) P.px(m > 0 ? x + i : -x - 1 - i, y, N); };
    const bas = () => K(0, 3, 4.2, 0, -2, 4.4, { slat: true });
    if (typ === 'grepp') {            // runt ett skaft: handryggen mot en själv, fingrarna bojda framåt, tummen längs skaftet
      bas();
      K(4.6, -8, 2.3, 4.6, -11.6, 1.9); K(1.8, -9, 2.4, 1.4, -13.6, 2); K(-1.2, -9, 2.4, -2, -14.4, 2);
      K(0.6, -4.2, 5, -0.2, -7.6, 5.9, { slat: true });
      K(-4, -8.4, 2.5, -4.4, -15, 1.8);                                  // pekfingret ovanpå skaftet
      K(-4.4, -3.6, 2.6, -7.4, -9.6, 1.9); nagel(-9, -11);
      for (const [x, y] of [[-1, -11], [2, -11], [5, -9]]) P.px(x * m - (m < 0 ? 1 : 0), y, H[3]);   // knogarna
    } else if (typ === 'klo') {       // håller råvaran stilla: fingertopparna indragna, som kockar gör
      bas();
      K(-0.4, -4.2, 5, 0, -8, 5.8, { slat: true });
      K(4.4, -8.6, 2.2, 6.4, -12.6, 1.9); K(1.6, -10, 2.3, 3.2, -15.4, 1.9); K(-1.4, -10, 2.3, -0.6, -16, 1.9); K(-4.4, -8.6, 2.2, -4.6, -13.6, 1.8);
      nagel(6, -14); nagel(3, -17); nagel(-1, -17); nagel(-5, -15);
      K(-4.6, -3.4, 2.5, -8, -7.4, 1.8); nagel(-9, -9);
    } else if (typ === 'skal') {      // handflatan uppåt under det man bär
      bas();
      K(-5, -9, 2.1, -9.4, -13.4, 1.8); K(-2.4, -10, 2.2, -5, -16.4, 1.8); K(1, -10, 2.2, 0.4, -17, 1.8); K(4.2, -9, 2.1, 5.4, -15, 1.7);
      K(-2.6, -6, 5.2, 2.6, -6, 5.2, { slat: true });
      for (let x = -5; x <= 4; x++) P.px(m > 0 ? x : -x - 1, -7 + (Math.abs(x) >> 2), H[1]);   // vecket i handflatan
    } else if (typ === 'tumme-fram') { // tummen över det man bär (hör till 'skal')
      K(5.4, -4.4, 2.7, 9, -9, 2); K(9, -9, 2, 7.4, -12.4, 1.7); nagel(6, -13);
    } else if (typ === 'ora') {       // runt grytans öra: fyra fingrar uppepå, tummen mot kärlet
      bas();
      K(1, -4, 4.9, 1.4, -7, 5.2, { slat: true });
      K(-1.6, -4, 2, -5.6, -4, 1.7); K(-1.8, -7, 2.1, -6.4, -7, 1.8); K(-1.4, -10, 2.1, -6, -10.2, 1.8); K(0, -12.6, 2, -3.6, -13.4, 1.7);
    } else if (typ === 'tummen') {    // tummen upp
      bas();
      K(1, -5, 5.2, 0.6, -9, 5.6, { slat: true });
      K(1.6, -11.6, 2.9, 0.2, -16.4, 2.3); K(0.2, -16.4, 2.3, -0.6, -21, 2); nagel(-2, -22); nagel(-2, -21);
      K(1.8, -12, 1.9, -4.4, -11.8, 1.9); K(2.4, -8.8, 2, -5, -8.6, 2); K(2.2, -5.6, 1.9, -4.4, -5.4, 1.9); K(1.8, -2.8, 1.7, -3.2, -2.6, 1.6);
    }
  });
}

// ================= verktygen, i handens vinkel: spetsen bortåt, skaftet mot en själv =================
// ankaret är spetsen (det som är i maten); skaftet slutar i handen vid GREPP[typ]
const GREPP = { kniv: [7, 32], slev: [11, 23], visp: [11, 23] };
function verktygArt(typ) {
  return spr(-7, -7, 18, 36, (P) => {
    if (typ === 'kniv') {             // kockkniven snett uppifrån: ryggen till höger, eggen till vänster
      for (let y = 0; y <= 20; y++) {
        const x = Math.round(y * 0.22), w = Math.min(5, 1 + Math.floor(y * 0.5));
        for (let i = 0; i < w; i++) P.px(x + 1 - i, y, i === w - 1 ? STEEL[4] : i === 0 ? STEEL[1] : i === 1 && w > 3 ? STEEL[2] : STEEL[3]);
      }
      P.hl(3, 21, 4, STEEL[1]); P.hl(3, 20, 4, STEEL[4]);
      for (let y = 22; y <= 34; y++) { const x = Math.round(y * 0.22) - 1; P.px(x, y, 0x4a4a56); P.px(x + 1, y, 0x2a2a32); P.px(x + 2, y, 0x1a1a20); }
    } else if (typ === 'slev') {
      for (let k = 0; k <= 26; k++) { const x = 1 + Math.round(k * 0.46); P.px(x, k, WOOD[4]); P.px(x + 1, k, WOOD[3]); P.px(x + 2, k, WOOD[1]); }
      for (let y = -4; y <= 2; y++) for (let x = -4; x <= 4; x++) { const e = (x / 4) ** 2 + ((y + 1) / 3) ** 2; if (e <= 1) P.px(x, y, e < 0.4 ? (x + y < -1 ? WOOD[2] : WOOD[3]) : x + y < 0 ? WOOD[4] : WOOD[2]); }
    } else {                          // vispen: fyra trådar och ett stålskaft
      for (let k = 7; k <= 26; k++) { const x = Math.round(k * 0.46); P.px(x, k, STEEL[4]); P.px(x + 1, k, STEEL[3]); P.px(x + 2, k, STEEL[1]); }
    }
  }, true);
}
function vispArt(f) {                 // vispens trådar (utan kontur, så att maten syns emellan); f = snurrets bild
  return spr(-8, -8, 10, 10, (P) => {
    for (const w of [4.4, 2.2 - f * 1.4, 0]) for (let a = 0; a < 60; a++) {
      const th = a / 60 * Math.PI * 2, along = Math.cos(th) * 5.4, tv = Math.sin(th) * w, x = 0.4 + along * 0.42 + tv * 0.9, y = 1.4 + along * 0.9 - tv * 0.42;
      P.px(Math.round(x), Math.round(y), tv < 0 || (w === 0 && a & 1) ? STEEL[4] : STEEL[2]);
    }
  }, false);
}

// ================= kocken =================
export function makeKocken(look = {}) {
  const H = ramp5(hex(look?.skin, 0xe0a97f)), rand = ramp5(hex(look?.shirt, 0x3a7bd5)), M = new Map();
  const memo = (k, fn) => { let v = M.get(k); if (!v) M.set(k, v = fn()); return v; };
  const arm = (k) => memo('arm' + k, () => armArt(k, H, rand));
  const handen = (typ, left) => memo(typ + left, () => handArt(typ, left ? -1 : 1, H));
  const redskap = (typ) => memo('v' + typ, () => verktygArt(typ));
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const S = { R: { vis: 0, p: null }, L: { vis: 0, p: null } };
  let t = 0, dt = 0, plan = {}, bar = null, clip = FH, front = [];

  // klockan och vad som syns av köket, en gång per bild
  function start(tid, safe) { dt = Math.max(0, Math.min(0.1, tid - t)); t = tid; clip = Math.min(FH, safe?.y1 ?? FH); plan = {}; front = []; }

  // var det man bär ritas. Musen: vid pekaren. Telefonen: där man tryckte, sedan ner i kockens hand längst ner i
  // bild och bredvid målet (mal = klickytan pilen pekar på), så att det man ska trycka på syns
  function hall(hand, hover, mal) {
    if (!hand || !hover) { bar = null; return hover; }
    if (!touch) { bar = { x: hover.x, y: hover.y, hand }; return hover; }
    const key = hand.type + (hand.id || '') + !!hand.hack;
    if (!bar || bar.key !== key) bar = { key, hx: hover.x, hy: hover.y, x: hover.x, y: hover.y, till: t + 0.08 };
    else if (bar.hx !== hover.x || bar.hy !== hover.y) Object.assign(bar, { hx: hover.x, hy: hover.y, x: hover.x, y: hover.y, till: t + 0.7 });   // ett tryck till (kranen, fel ställe): dit, och tillbaka
    bar.hand = hand;
    if (t > bar.till) {
      const ty = clip - (hand.type === 'ing' ? 25 : 30);
      let tx = mal ? (mal[0] + mal[2]) / 2 : 192;
      if (mal && mal[3] + 6 > ty - 20) tx = mal[0] > 192 ? mal[0] - 46 : mal[2] + 46;   // målet ligger lågt: bredvid
      tx = Math.max(40, Math.min(326, tx));
      const e = 1 - Math.exp(-dt * 15);
      bar.x += (tx - bar.x) * e; bar.y += (ty - bar.y) * e;
    }
    return bar;
  }
  // hackar: (x, y0, y1) snittet i råvaran, bredden till vänster om det, hugg = kniven är nere
  function kniv(x, y0, y1, vanster, hugg) {
    const y = y0 + (hugg ? 1 : -6 - (Math.floor(t * 3) & 1)), [gx, gy] = GREPP.kniv;
    plan.R = { typ: 'grepp', x: x + gx + 4, y: y + gy + 12, k: 0.12, work: 'bradan', verktyg: ['kniv', x, y] };
    plan.L = { typ: 'klo', x: x - vanster - 3, y: y1 + 4, k: -0.18, work: 'bradan' };
  }
  // rör om: verktyget i kärlet med öppningen i (cx, cy); true = kocken håller i det
  function ror(tool, cx, cy, rx, ry, visp, work) {
    if (!tool || plan.R) return false;
    const a = t - tool.t0 < 0.5 ? (t - tool.t0) * 14 : 0.6, x = Math.round(cx + Math.cos(a) * rx * 0.42), y = Math.round(cy + Math.sin(a) * ry * 0.5), typ = visp ? 'visp' : 'slev', [gx, gy] = GREPP[typ];
    plan.R = { typ: 'grepp', x: x + gx + 4, y: y + gy + 12, k: 0.3, work, verktyg: [typ, x, y, t - tool.t0 < 0.5 ? Math.floor(t * 16) & 1 : 0] };
    if (visp) plan.L = { typ: 'ora', x: Math.round(cx) - 17, y: Math.round(cy) + 14, k: -0.3, work };   // andra handen håller bunken
    return true;
  }
  const jubla = (e) => { const b = e > 0.2 ? Math.round(Math.abs(Math.sin((e - 0.2) * 8)) * 4) : 0; plan = { L: { typ: 'tummen', x: 268, y: 156 - b, k: -0.15 }, R: { typ: 'tummen', x: 304, y: 156 - b, k: 0.15 } }; };
  function barHander() {
    const { hand, x, y } = bar, X = Math.round(x), Y = Math.round(y), k = hand.type === 'bowl' || hand.id === 'skal' ? 'skal' : String(hand.id).replace(/\d/, '');
    if (hand.type === 'ing') plan.R = { typ: 'skal', x: X, y: Y + 5, k: 0.15, fram: 'tumme-fram' };
    else if (k === 'panna') plan.R = { typ: 'ora', x: X + 27, y: Y - 2, k: 0.2, framme: true };
    else {
      const [bx, by] = { gryta: [19, 3], form: [20, 1], skal: [17, 10] }[k] || [19, 3];
      plan.L = { typ: 'ora', x: X - bx, y: Y + by, k: -0.2, framme: true }; plan.R = { typ: 'ora', x: X + bx, y: Y + by, k: 0.2, framme: true };
    }
  }
  // täcker handen eller armen något man måste se? (skydd: [[x0, y0, x1, y1, id]], id = arbetsytan får täckas av den som arbetar där)
  function krock(p, left, skydd) {
    for (const [x0, y0, x1, y1, id] of skydd) {
      if (id && id === p.work) continue;
      if (p.x + 9 > x0 && p.x - 9 < x1 && p.y > y0 && p.y - 16 < y1) return true;
      for (let s = 0; p.y + s < clip; s += 4) { const cx = p.x + p.k * s, hw = 7 + s * 0.05; if (p.y + s >= y0 && p.y + s <= y1 && cx + hw > x0 && cx - hw < x1) return true; }
    }
    return false;
  }
  function rita(ctx, sida, lager) {
    const { p, vis } = S[sida], left = sida === 'L';
    if (!p || vis <= 0) return;
    const dy = Math.round((1 - vis) ** 2 * 60);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, FW, FH); ctx.clip();
    if (lager === 'fram') put(ctx, handen(p.fram || p.typ, left), p.x, p.y + dy);
    else {
      put(ctx, arm(p.k), p.x, p.y + dy);
      if (p.verktyg) { const [typ, x, y, f] = p.verktyg; if (typ === 'visp') put(ctx, memo('trad' + f, () => vispArt(f)), x, y + dy); put(ctx, redskap(typ), x, y + dy); }
      if (!p.framme) put(ctx, handen(p.typ, left), p.x, p.y + dy);
    }
    ctx.restore();
  }
  // händerna under pilen; de glider upp när de får något att göra och ner ur bild när de är klara
  function bak(ctx, { skydd = [], jubel = -1, dolj = false } = {}) {
    if (jubel >= 0 && jubel < JUBEL - 0.15) jubla(jubel);
    else if (dolj || jubel >= 0) plan = {};
    else if (bar) { plan = {}; barHander(); }
    for (const sida of ['L', 'R']) {
      const s = S[sida]; let p = plan[sida];
      if (p && krock(p, sida === 'L', skydd)) p = null;
      if (p) { if (s.p && s.p.typ !== p.typ) s.vis = Math.min(s.vis, 0.35); s.p = p; s.vis = Math.min(1, s.vis + dt / 0.18); }
      else if (dolj) s.vis = 0;
      else { s.vis = Math.max(0, s.vis - dt / 0.14); if (s.p) { s.p.framme = false; s.p.fram = null; if (s.p.verktyg?.[0] === 'kniv') s.p.verktyg = null; } }   // (kniven ligger på brädan igen)
      rita(ctx, sida, 'bak');
      if (s.vis > 0 && (s.p?.framme || s.p?.fram)) front.push(sida);
    }
  }
  const fram = (ctx) => { for (const sida of front) rita(ctx, sida, 'fram'); };
  const haller = () => front.length > 0;   // (då behövs ingen skugga under det man bär)
  return { start, hall, haller, kniv, ror, bak, fram, _art: { arm, handen, redskap, vispArt } };
}
