// 🛥️ HUSBÅTEN INNE – hyttventilerna och utsikten över vattnet (js/scenes/room.js har bara korta krokar hit; väggarna,
// golvet och lamporna är stilarna 'bat-*' i js/scenes/hem-inne.js). Bostaden ligger vid kajen i Fiskehamnen
// (js/scenes/hamnen.js), så genom de runda fönstren ser man hamnbassängen: fyren på piren, ett skär med en röd stuga
// och vågorna strax under rutan.
//
// Ett runt fönster är en ruta i PLANS (32×32 punkter) där glaset är en cirkel: resten av rutan är väggen. Allt
// stillastående målas en gång in i rummets bakgrund (buildBg cachar per dag/kväll/natt), och hyttLiv ritar det som rör
// sig (vågorna, en segelbåt, måsen, fyrens blink) rad för rad innanför cirkeln.
import { mix, mul, hash, bayer } from '../core/floor-pix.js';

const MASS = [0x4e3410, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];
const HIM_D = [0x5aa6de, 0x78b8e6, 0x98ccee, 0xbadff2, 0xdceff4], HIM_N = [0x0e1434, 0x141c42, 0x1b2550, 0x25315e, 0x31406c];
const HAV_D = [0x1c4a78, 0x265f92, 0x3376ac, 0x4a92c4, 0x86c2e0], HAV_N = [0x080e22, 0x0c1630, 0x122040, 0x1a2c52, 0x3a5078];
const FYR_X = 214, SKAR_X = 98;   // fyren och skäret i rummets koordinater (samma landskap genom alla fönster)

// glasets cirkel: halva bredden på raden y (eller -1 utanför)
const halv = (y, cy, r) => { const d = y + 0.5 - cy; return Math.abs(d) >= r ? -1 : Math.floor(Math.sqrt(r * r - d * d)); };
const matt = (x0, x1, y0, y1) => ({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: Math.min(x1 - x0, y1 - y0) / 2 });
// glasets rader: [x, y, bredd] – för det som ritas direkt på skärmen
export function glasRader(x0, x1, y0, y1) {
  const { cx, cy, r } = matt(x0, x1, y0, y1), ut = [];
  for (let y = y0; y < y1; y++) { const h = halv(y, cy, r - 1); if (h >= 0) ut.push([cx - h, y, h * 2]); }
  return ut;
}
const horisont = (y0) => y0 + 17;

// en punkt av utsikten
function vy(x, y, hz, n) {
  const H = n ? HIM_N : HIM_D, V = n ? HAV_N : HAV_D;
  if (y < hz) {
    const f = Math.max(0, Math.min(3.99, 4 - (hz - y) / 4.4)), i = Math.floor(f);
    let c = H[Math.min(4, i + (f - i > 0.7 && bayer(x, y) < (f - i - 0.7) * 3.3 ? 1 : 0))];
    if (n) { if (y < hz - 5 && hash(x, y, 611) > 0.982) c = hash(x, y, 612) > 0.5 ? 0xf0f2ff : 0x9aa6d0; }
    else { // moln med platt botten
      const m = (mx, my, w, h) => { const u = (x - mx) / w, v = (my - y) / h; return v >= 0 && u * u + v * v < 1 ? (v < 0.25 ? 0xd2e4ee : 0xf8fbfa) : null; };
      for (const [mx, my, w, h] of [[88, hz - 9, 9, 4], [97, hz - 9, 6, 3], [158, hz - 6, 10, 3], [204, hz - 10, 8, 4], [252, hz - 8, 10, 4], [172, hz - 11, 6, 3]]) { const q = m(mx, my, w, h); if (q != null) c = q; }
    }
    // land vid horisonten: skogsryggen bakom skäret
    const rygg = 2 + Math.round(1.2 * Math.sin(x / 9) + 0.9 * Math.sin(x / 3.7 + 1));
    if (hz - y <= rygg) c = n ? (hz - y === rygg ? 0x1c2a44 : 0x141f36) : (hz - y === rygg ? 0x7fa3a8 : 0x64909a);
    return c;
  }
  const d = y - hz;
  let c = V[d < 2 ? 3 : d < 6 ? 2 : d < 11 ? 1 : 0];
  if (d === 0) c = V[4];
  const per = 9 + d, k = (((x + (d * 13) % 29) % per) + per) % per;
  if (d > 1 && d % 3 === 2 && k < 2 + (d >> 2)) c = V[d < 7 ? 3 : 2];
  if (n) { if (Math.abs(x - 158 + Math.sin(y * 1.7) * 2) < 2 + d * 0.15 && (y + x) % 2 === 0) c = 0x7f93c0; } // månens väg i vattnet
  return c;
}
// fyren, skäret och stugan (målas ovanpå utsikten, klipps av cirkeln)
function saker(put, hz, n) {
  const G = n ? [0x1c2230, 0x2a3244, 0x3a4458] : [0x5a5e66, 0x80848a, 0xaaaeb0];
  // skäret med stugan och en flaggstång
  for (let i = -13; i <= 13; i++) { const h = Math.max(1, Math.round(4 - i * i / 48 + (hash(i, 1, 613) - 0.5) * 1.2)); for (let j = 0; j < h; j++) put(SKAR_X + i, hz + 1 - j, G[j === h - 1 ? 2 : i < 0 ? 1 : 0]); }
  const S = n ? [0x4a1a1a, 0x64241e] : [0x8e2c22, 0xc4442e];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) put(SKAR_X - 5 + i, hz - 3 - j, S[i < 8 ? 1 : 0]);
  for (let j = 0; j < 3; j++) for (let i = j; i < 11 - j; i++) put(SKAR_X - 6 + i, hz - 8 - j, n ? 0x20242e : j === 2 ? 0x6a6e76 : 0x4c5058);
  put(SKAR_X - 3, hz - 5, n ? 0xffd27a : 0xf6f2ea); put(SKAR_X - 3, hz - 6, n ? 0xffe8a8 : 0xf6f2ea); put(SKAR_X + 1, hz - 5, n ? 0xffd27a : 0xf6f2ea); put(SKAR_X + 1, hz - 6, n ? 0xffe8a8 : 0xf6f2ea);
  for (let j = 0; j < 9; j++) put(SKAR_X + 8, hz - 2 - j, n ? 0x8a8e9a : 0xf6f2ea);
  put(SKAR_X + 9, hz - 10, 0x2a5aa8); put(SKAR_X + 10, hz - 10, 0xf0c030); put(SKAR_X + 11, hz - 10, 0x2a5aa8); put(SKAR_X + 9, hz - 9, 0xf0c030); put(SKAR_X + 10, hz - 9, 0xf0c030);
  // fyren på piren: vit med rött band
  for (let i = -7; i <= 7; i++) { put(FYR_X + i, hz + 1, G[1]); put(FYR_X + i, hz, i < -5 || i > 5 ? G[1] : G[2]); }
  const V = n ? [0x5a6078, 0x7a8098, 0x9aa0b4] : [0xb8bcc0, 0xe4e4e0, 0xffffff], R = n ? [0x5a2028, 0x7a2c30] : [0xa82a2a, 0xd8443a];
  for (let j = 0; j < 11; j++) for (let i = -2; i <= 2; i++) { if (j > 6 && Math.abs(i) > 1) continue; const band = j === 3 || j === 4 || j === 8 || j === 9; put(FYR_X + i, hz - 1 - j, band ? R[i < 1 ? 1 : 0] : V[i < 0 ? 2 : i < 1 ? 1 : 0]); }
  for (let i = -2; i <= 2; i++) { put(FYR_X + i, hz - 12, n ? 0x1c2230 : 0x3a4048); put(FYR_X + i, hz - 15, i === 0 || Math.abs(i) < 2 ? R[0] : n ? 0x1c2230 : 0x3a4048); }
  for (let i = -1; i <= 1; i++) for (const j of [13, 14]) put(FYR_X + i, hz - j, n ? 0xfff2b0 : 0xf0e2a0);
}

// hyttventilen: utsikten i en cirkel, en mässingsring i ramp med sex bultar, gångjärnet och skuggan på väggen
export function hyttventil(P, x0, x1, y0, y1, wall, night) {
  const { cx, cy, r } = matt(x0, x1, y0, y1), hz = horisont(y0), M = night ? MASS.map((c) => mul(c, 0.8)) : MASS;
  const inne = (x, y) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r - 0.5;
  const R = Math.ceil(r + 6);
  for (let y = Math.floor(cy - R); y < cy + R; y++) for (let x = Math.floor(cx - R); x < cx + R; x++) {   // ringens skugga på väggen, nere till höger
    const d = Math.hypot(x + 0.5 - cx - 1.5, y + 0.5 - cy - 2);
    if (d < r + 4.2) P.px(x, y, mul(wall, 0.45), 0.42);
  }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inne(x, y)) P.px(x, y, vy(x, y, hz, night));
  saker((x, y, c) => { if (inne(x, y)) P.px(x, y, c); }, hz, night);
  // glaset: en svag reflex uppe till vänster och en mörk rand under ringens överkant
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!inne(x, y)) continue;
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), s = (x - x0) + (y - y0);
    if (d > r - 2.2 && y < cy) P.px(x, y, 0x0c1828, 0.3);
    else if (d < r - 3.5 && ((s >= 15 && s < 18) || s === 20)) P.px(x, y, 0xffffff, night ? 0.07 : 0.24);
  }
  // ringen: fyra punkter bred, ljus där den vetter uppåt vänster
  for (let y = Math.floor(cy - R); y < cy + R; y++) for (let x = Math.floor(cx - R); x < cx + R; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d < r - 0.5 || d >= r + 4) continue;
    const l = -(dx + dy) / (d * Math.SQRT2);   // 1 = vänd mot ljuset
    let i;
    if (d >= r + 3) i = 0; else if (d < r + 0.5) i = l > 0.2 ? 0 : 1;
    else if (d >= r + 2) i = l > 0.35 ? 3 : l > -0.4 ? 2 : 1;
    else i = l > 0.6 ? 4 : l > -0.1 ? 3 : 2;
    P.px(x, y, M[i]);
  }
  for (let k = 0; k < 6; k++) {   // bultarna
    const a = k / 6 * Math.PI * 2 + Math.PI / 6, bx = Math.round(cx + Math.cos(a) * (r + 1.5) - 1), by = Math.round(cy + Math.sin(a) * (r + 1.5) - 1);
    P.rect(bx, by, 2, 2, M[1]); P.px(bx, by, M[4]);
  }
  // gångjärnet till vänster och vredet till höger
  const hx = Math.round(cx - r - 5), vx = Math.round(cx + r + 2), my = Math.round(cy);
  P.rect(hx, my - 3, 3, 6, M[2]); P.vl(hx, my - 3, 6, M[3]); P.hl(hx, my + 2, 3, M[0]); P.px(hx + 1, my - 2, M[4]);
  P.rect(vx, my - 1, 4, 3, M[2]); P.hl(vx, my - 1, 4, M[4]); P.hl(vx, my + 1, 4, M[0]);
}

// månljusets/dagsljusets fläck på golvet: en sned oval under varje ventil
export function hyttGolvljus(P, wins, WALL_Y, RIGHT) {
  for (const [x0, x1] of wins) {
    const cx = (x0 + x1) / 2 + 9, cy = WALL_Y + 18, r = (x1 - x0) / 2;
    for (let y = WALL_Y + 4; y < WALL_Y + 33; y++) for (let x = Math.floor(cx - r - 10); x < cx + r + 10 && x < RIGHT; x++) {
      const v = (y + 0.5 - cy) / 13, u = (x + 0.5 - cx - v * 6) / r, d = u * u + v * v;
      if (d < 1) P.px(x, y, 0xfff6dc, d < 0.6 ? 0.13 : 0.07);
    }
  }
}

// det som rör sig utanför: vågkammarna, segelbåten vid horisonten, måsen, fyrens blink och vattnet som slår mot skrovet
export function hyttLiv(ctx, wins, y0, y1, t, n) {
  const hz = horisont(y0), K = (c) => '#' + c.toString(16).padStart(6, '0');
  for (const [x0, x1] of wins) {
    const { cx, cy, r } = matt(x0, x1, y0, y1);
    const put = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      for (let j = Math.max(y, y0); j < Math.min(y + h, y1); j++) { const q = halv(j, cy, r - 1); if (q < 0) continue; const a = Math.max(x, cx - q), b = Math.min(x + w, cx + q); if (b > a) ctx.fillRect(a, j, b - a, 1); }
    };
    // vågkammarna driver åt höger, de närmaste snabbast
    for (let d = 3; d < 15; d += 2) {
      const per = 17 + d, v = 1 + d * 0.32, off = (t * v + d * 11) % per;
      for (let x = Math.floor(x0 / per) * per - per + off; x < x1; x += per) {
        const a = Math.sin(t * 0.9 + d * 2 + Math.floor(x / 7)) > -0.2;
        if (a) put(Math.round(x), hz + d, 2 + (d >> 2), 1, n ? (d < 7 ? '#4a6290' : '#2c4470') : (d < 7 ? '#a8d8ee' : '#5a9ccc'));
      }
    }
    // segelbåten (90 s mellan varven)
    const bx = Math.round(40 + ((t * 3.1) % 280));
    put(bx, hz + 1, 8, 1, n ? '#6a3a30' : '#8a4a34'); put(bx + 1, hz + 2, 6, 1, n ? '#3a2420' : '#5e3024');
    for (let j = 0; j < 7; j++) { put(bx + 4, hz - j, 1 + ((7 - j) >> 1), 1, n ? '#8a92b0' : '#fffdf4'); if (j < 5) put(bx + 3 - ((5 - j) >> 1), hz - j, (5 - j) >> 1, 1, n ? '#6a7294' : '#e4dcc8'); }
    if (n) put(bx + 4, hz - 8, 1, 1, '#fff2b0');
    // måsen på dagen, fyrens blink på natten
    if (!n) {
      const mx = Math.round(320 - ((t * 11 + 60) % 420)), my = y0 + 7 + Math.round(Math.sin(t * 0.8) * 2), upp = Math.floor(t * 4) % 2;
      put(mx, my, 2, 1, '#ffffff'); put(mx - 2, my - upp, 2, 1, '#f0f2f4'); put(mx + 2, my - upp, 2, 1, '#f0f2f4'); put(mx - 3, my + 1 - upp * 2, 1, 1, '#7a828c'); put(mx + 4, my + 1 - upp * 2, 1, 1, '#7a828c');
    } else if ((t % 3.2) < 0.5) { put(FYR_X - 6, hz - 14, 13, 2, 'rgba(255,242,176,.32)'); put(FYR_X - 2, hz - 15, 5, 4, 'rgba(255,248,210,.75)'); }
    // vattenytan vid skrovet: skum som stiger och sjunker i rutans nederkant
    const niva = y1 - 4 + Math.round(Math.sin(t * 1.1 + x0) * 1.4);
    put(x0, niva, x1 - x0, 8, n ? K(HAV_N[0]) : '#174068');
    for (let x = x0; x < x1; x += 1) { const u = Math.sin((x + t * 5) * 0.55) + Math.sin(x * 0.21 - t * 1.7); if (u > 0.4) put(x, niva - (u > 1.3 ? 1 : 0), 1, 1, n ? '#5a7098' : '#d8f0f8'); }
  }
}
// ljuset genom glaset (kvällens mörkläggning): bara innanför cirkeln
export function hyttGlas(wins, y0, y1, fn) { for (const [x0, x1] of wins) for (const [x, y, w] of glasRader(x0, x1, y0, y1)) fn(x, y, w); }
