// 🐾 PET MODE – duken som sakerna ritas på (en liten pixelbuffert med hjälpare), färgerna och små delritare.
// Delas av js/pets/petmode-saker.js och filerna med fler saker (js/pets/saker-fler-*.js).
import { mix, mul } from '../core/floor-pix.js';
export { mix, mul };

export const VIT = 0xf4f1ea, SV = 0x2a2530, TRA = 0xb9824e, TRA2 = 0x8c5c36, TRA3 = 0x6b4426, GRA = 0x9aa0a8, GRA2 = 0x6e747e;
export const ROD = 0xd8433c, BLA = 0x3a7bd5, GUL = 0xf0b429, GRN = 0x4aa35a, GRN2 = 0x2f7a44, ROSA = 0xe88ab0, LILA = 0x8e5bd1;
export const TURK = 0x2aa39a, ORA = 0xe87a2a, SAND = 0xe2c98c, VATTEN = 0x6fc0ee, VATTEN2 = 0x3a8fd0, STEN = 0x8c8a92, STEN2 = 0x6a6872;
export const METALL = 0xc8ccd4, GULD = 0xe8c040, IS = 0xd8eef8, HALM = 0xe0c060, LER = 0x7a5a40;

// ---------------------------------------------------------------- duken (en liten pixelbuffert med hjälpare)
export class Duk {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Int32Array(w * h).fill(-1); this.a = new Uint8Array(w * h).fill(255); }
  p(x, y, c, a = 255) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) { this.c[y * this.w + x] = c; this.a[y * this.w + x] = a; } }
  g(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : -1; }
  r(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c, a); }
  rr(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1) && w > 2 && h > 2) continue; this.p(x + i, y + j, c, a); } }
  e(cx, cy, rx, ry, c, a) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.3), dy = (y - cy) / (ry + 0.3); if (dx * dx + dy * dy <= 1) this.p(x, y, c, a); } }
  l(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); }
  t(x0, y0, x1, y1, c) { this.l(x0, y0, x1, y1, c); this.l(x0 + 1, y0, x1 + 1, y1, c); }
  tri(xa, ya, xb, yb, xc, yc, c) { const y0 = Math.min(ya, yb, yc), y1 = Math.max(ya, yb, yc), x0 = Math.min(xa, xb, xc), x1 = Math.max(xa, xb, xc); const s = (px, py, ax, ay, bx, by) => (px - bx) * (ay - by) - (ax - bx) * (py - by); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d1 = s(x, y, xa, ya, xb, yb), d2 = s(x, y, xb, yb, xc, yc), d3 = s(x, y, xc, yc, xa, ya); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) this.p(x, y, c); } }
  m(x, y, w, h, f) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = this.g(x + i, y + j); if (v >= 0) this.c[(y + j) * this.w + x + i] = mul(v, f); } }
  del(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && y + j >= 0 && x + i < this.w && y + j < this.h) this.c[(y + j) * this.w + x + i] = -1; }
  // ljus uppifrån, skugga nedtill och en mörk kant runt om
  klar(kant = true) {
    const { w, h, c } = this, ut = new Int32Array(c);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = c[y * w + x]; if (v < 0 || this.a[y * w + x] < 255) continue;
      if (this.g(x, y + 1) < 0) ut[y * w + x] = mul(v, 0.8); else if (this.g(x, y - 1) < 0) ut[y * w + x] = mix(v, 0xffffff, 0.16);
    }
    if (kant) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (c[y * w + x] >= 0) continue;
      const n = [this.g(x - 1, y), this.g(x + 1, y), this.g(x, y - 1), this.g(x, y + 1)].filter((v, i) => v >= 0 && this.a[(y + (i === 2 ? -1 : i === 3 ? 1 : 0)) * w + x + (i === 0 ? -1 : i === 1 ? 1 : 0)] === 255);
      if (n.length) { ut[y * w + x] = mix(mul(n[0], 0.4), 0x2a1f3a, 0.5); this.a[y * w + x] = 255; }
    }
    this.c = ut; return this;
  }
  canvas() {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const x = cv.getContext('2d'), im = x.createImageData(this.w, this.h);
    for (let i = 0; i < this.c.length; i++) { const v = this.c[i]; if (v < 0) continue; im.data[i * 4] = v >> 16 & 255; im.data[i * 4 + 1] = v >> 8 & 255; im.data[i * 4 + 2] = v & 255; im.data[i * 4 + 3] = this.a[i]; }
    x.putImageData(im, 0, 0); return cv;
  }
}

// ---------------------------------------------------------------- formerna: [bredd, höjd, måla(D, o, f, lager)]
export const lov = (D, x, y, c) => { D.e(x, y, 2.4, 1.6, c); D.p(x, y - 1, mix(c, 0xffffff, 0.25)); };
export const kruka = (D, cx, y, c) => { D.r(cx - 4, y - 6, 9, 2, mul(c, 1.1)); D.r(cx - 3, y - 4, 7, 4, c); };
export const galler = (D, x, y, w, h, c, steg = 3) => { for (let i = 0; i <= w; i += steg) D.r(x + i, y, 1, h, c); D.r(x, y, w + 1, 1, c); D.r(x, y + h - 1, w + 1, 1, c); };
