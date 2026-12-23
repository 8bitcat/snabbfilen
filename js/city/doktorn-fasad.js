// 🩺 DOKTORN på Kajgatan (ls_hus5) – fasadens bottenvåning, skyltfönstren och hängskylten. Husets övre del ritas av
// buildings-linne.js som grannarna. Vitt kakel med turkosa snickerier, en skylt med ett hjärta och ett rundat tak
// över dörren. Verktygen (fönstret, dörren, panelerna) skickas in från buildings-linne.js.
import { BIG, textW, mix, mul } from '../core/floor-pix.js';

const HJ = [0x8a1a34, 0xe84a62, 0xf67c88, 0xffd0d0];
// ett litet hjärta 9 × 8
function hjartat(px, x, y) {
  ['.11...11.', '1221.1221', '123222221', '122222221', '.1222221.', '..12221..', '...121...', '....1....'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') px(x + i, y + j, c === '1' ? HJ[0] : c === '3' ? HJ[3] : i < 4 && j < 3 ? HJ[2] : HJ[1]); }));
}
export const doktorSkylt = (G) => hjartat(G, -4, 2);

export function doktorFront(P, K, { sign, col, top }, { shopWin, panelRow, pilaster, doorWay, signText }) {
  const { L, R, GB, dx0, dx1 } = K, hi = mix(col, 0xfff8ec, 0.4), lo = mul(col, 0.62);
  // vitt kakel 6 × 4 i förband
  for (let y = top; y < GB; y++) for (let x = L; x < R; x++) {
    const r = (y - top) >> 2, u = (x - L + (r & 1) * 3) % 6, v = (y - top) & 3;
    P.px(x, y, u === 5 || v === 3 ? 0xc4d0ca : u === 0 || v === 0 ? 0xfbfaf0 : (r * 7 + ((x - L) / 6 | 0) * 5) % 11 === 0 ? 0xdcece4 : 0xeef0e6);
  }
  // skylten: turkos bräda med hjärtan på vita brickor
  const fy = top + 1, fh = 15;
  P.rect(L, fy, R - L, fh, col); P.hl(L, fy, R - L, hi); P.hl(L, fy + 1, R - L, hi); P.hl(L, fy + fh - 2, R - L, lo); P.hl(L, fy + fh - 1, R - L, mul(col, 0.45));
  P.darken(L, fy + fh, R - L, 2, 0.78);
  const tw = textW(BIG, sign), tx = L + ((R - L - tw) >> 1);
  signText(P, BIG, sign, tx, fy + 4, 0xfffaf0, mul(col, 0.45), 0xffffff);
  for (const cx of [tx - 14, tx + tw + 13]) {
    if (cx < L + 7 || cx > R - 7) continue;
    for (let j = -6; j <= 6; j++) for (let i = -7; i <= 7; i++) { const t = Math.hypot(i / 7.2, j / 6.4); if (t < 1) P.px(cx + i, fy + 7 + j, t > 0.84 ? lo : 0xfffaf0); }
    hjartat((x, y, c) => P.px(x, y, c), cx - 4, fy + 4);
  }
  // fönstren
  shopWin(P, K, L + 6, top + 20, dx0 - 5, GB - 9, { kind: 'doktor', frame: hi, keeper: true });
  shopWin(P, K, dx1 + 5, top + 20, R - 6, GB - 9, { kind: 'doktor', frame: hi, keeper: false });
  panelRow(P, L + 6, dx0 - 5, GB - 8, col); panelRow(P, dx1 + 5, R - 6, GB - 8, col);
  pilaster(P, L, top + 16, GB, col); pilaster(P, R - 4, top + 16, GB, col);
  doorWay(P, K, col);
  return { top, fy, fh };
}

// bakväggen i fönstret: tavlan med bokstäver, hyllan med burkar och ett moln
export function doktorBack({ G, R, x, y, w, seed }) {
  R(x, y + 14, w, 1, 0x7cc0b4); R(x, y + 15, w, 8, 0xb4dcd0);
  R(x + 3, y + 2, 9, 11, 0xfffaf0); G(x + 7, y + 4, 0x3a3444); G(x + 6, y + 6, 0x3a3444); G(x + 8, y + 6, 0x3a3444); for (const i of [5, 7, 9]) G(x + i, y + 8, 0x3a3444); for (const i of [4, 6, 8, 10]) G(x + i, y + 10, 0x3a3444);
  R(x + 15, y + 9, w - 17, 1, 0xcc9c66); R(x + 15, y + 10, w - 17, 1, 0x8e6038);
  for (let i = x + 16, k = seed; i < x + w - 5; i += 5, k++) { const c = [0xe0686a, 0x5c90d4, 0xf0bc48, 0x58a6a0, 0xa07cd0][k % 5]; R(i, y + 5, 3, 4, c); G(i, y + 5, mix(c, 0xffffff, 0.4)); R(i, y + 4, 3, 1, 0xfffaf0); }
}
// disken: nallen med plåster, en burk med klistermärken och en liten blomma
export function doktorDisk({ G, R, x, w, by, seed }) {
  R(x, by - 5, w, 6, 0xf0ead8); R(x, by - 5, w, 1, 0xffffff); R(x, by - 4, w, 1, 0xc8c0ac); R(x, by - 1, w, 2, 0x58a6a0);
  const n = x + 4 + (seed % 5);
  R(n, by - 11, 6, 6, 0xb87a40); R(n - 1, by - 13, 2, 2, 0xb87a40); R(n + 5, by - 13, 2, 2, 0xb87a40); R(n, by - 11, 6, 1, 0xd8a468); G(n + 1, by - 9, 0x2a2030); G(n + 4, by - 9, 0x2a2030); R(n + 2, by - 8, 2, 1, 0xf0d0a0); R(n + 3, by - 12, 3, 1, 0xf8bcd8);
  const b = x + w - 10; R(b, by - 10, 6, 5, 0xc8e8f0); R(b, by - 10, 1, 5, 0xffffff); G(b + 2, by - 8, 0xf0bc48); G(b + 4, by - 9, 0xe84a62); G(b + 3, by - 7, 0x5ab060); R(b, by - 11, 6, 1, 0xe0686a);
}
