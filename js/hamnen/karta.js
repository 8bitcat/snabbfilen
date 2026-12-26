// ⚓ FISKEHAMNEN – kartan och marken (Carl 2026-11-18: stadsdelstabellen – "Hamnen + skärgården: pir, fiskmarknad,
// färja, båt att köpa, sommarstuga på ön"). En egen plats som Djurparken och Gamla stan: hamnbussen går hit från
// stadens hållplatser (city.js) och tillbaka från hållplatsen på hamnplanen.
//
// Norr om KAJEN står hamnens hus med fasaderna mot vattnet: HAMNKONTORET, MAGASINET med kranen, FISKMARKNADEN (en
// öppen hall med stånd), BÅTAFFÄREN med båtar på trailers, SKEPPSHANDELN, RÖKERIET med rök ur skorstenen och
// FÄRJETERMINALEN längst i öster. Kajen är stenlagd med pollare, stegar och lyktor längs kanten; på den står
// fisklådor, hummertinor, nätställningar, tunnor, ankaret på hamnplanen och FISK & CHIPS-vagnen. Söder om kajen
// HAVET: fiskebåtarna ligger förtöjda vid kajen och guppar, PIREN går ut i vattnet till fyren och färjeläget där
// SOLÖ-FÄRJAN ligger, BÅTRAMPEN är där man lägger ut med egen eller hyrd båt. Bakom husen hamnstadens tak, kranar
// och stadens siluett (parallax). Måsar, en säl och fiskar som hoppar.
//
// Scenen (js/scenes/hamnen.js) ritar: himlen + takåsarna (parallax) → marken (paintGround, en gång: kajen, vattnet,
// piren) → husen, rekvisitan, båtarna, folket y-sorterade (deko.js) → kvällens mörker och lyktornas sken.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { HUSBAT } from './husbat.js';

export const TW = 1800, TH = 460;
export const H = { BASE: 196, KAJ: [200, 300], KANT: 300, VATTEN: [304, 460], TOP: 200, BOTTOM: 452 };
export const HALLPLATS = { x: 60, y: 282 };
export const ANKARE = { x: 150, y: 268 };               // ankaret på hamnplanen
// husen norr om kajen (fasaden står på BASE; dörren x0–x1). typ styr målningen i deko.js
export const HUS = {
  kontor: { id: 'kontor', namn: $t('HAMNKONTORET'), x: 30, w: 150, h: 96, door: { x0: 92, x1: 116 }, typ: 'kontor' },
  magasin: { id: 'magasin', namn: $t('MAGASINET'), x: 200, w: 220, h: 110, door: { x0: 290, x1: 330 }, typ: 'magasin' },
  marknad: { id: 'marknad', namn: $t('FISKMARKNADEN'), x: 460, w: 300, h: 90, door: { x0: 580, x1: 640 }, typ: 'hall' },
  bataffar: { id: 'bataffar', namn: $t('BÅTAFFÄREN'), x: 900, w: 220, h: 104, door: { x0: 980, x1: 1040 }, typ: 'bataffar' },
  skeppshandel: { id: 'skeppshandel', namn: $t('SKEPPSHANDELN'), x: 1160, w: 120, h: 92, door: { x0: 1210, x1: 1232 }, typ: 'skeppshandel' },
  rokeri: { id: 'rokeri', namn: $t('RÖKERIET'), x: 1320, w: 120, h: 86, door: { x0: 1366, x1: 1388 }, typ: 'rokeri' },
  terminal: { id: 'terminal', namn: $t('FÄRJETERMINALEN'), x: 1520, w: 200, h: 94, door: { x0: 1596, x1: 1640 }, typ: 'terminal' },
};
export const HUSLISTA = Object.keys(HUS);
export const STAND = [{ id: 'fisk', x: 520, y: 206 }, { id: 'rokt', x: 610, y: 206 }, { id: 'rakor', x: 700, y: 206 }];   // marknadsståndens fot (i hallens öppna front)
export const FISKBIL = { x: 820, y: 262 };               // Fisk & chips-vagnen (foten, mitten)
export const TRAILERS = [{ x: 930, y: 226, typ: 'rodd' }, { x: 1080, y: 228, typ: 'motor' }];   // båtarna på trailers framför båtaffären
export const KRAN = { x: 300, y: 250 };                  // hamnkranen på rälsen (foten)
export const PIR = { x0: 1588, x1: 1612, y0: 300, y1: 446 };   // piren ut i vattnet (gåbar)
export const PIRHUVUD = { x0: 1560, x1: 1640, y0: 420, y1: 450 };
export const FYR = { x: 1600, y: 452 };                  // fyrens fot längst ut på piren
export const FARJA = { x: 1618, y: 334, w: 100, h: 42 };  // Solö-färjan förtöjd öster om piren
export const RAMP = { x: 1400, y: 300 };                 // båtrampen (där man lägger ut)
export const BATAR = [                                   // fiskebåtarna vid kajen (foten = vattenlinjen)
  { id: 'anna', x: 230, y: 334, typ: 'trawler', farg: [0x2a4a8a, 0x3a6ab8], namn: 'ANNA' },
  { id: 'elsa', x: 520, y: 340, typ: 'trawler', farg: [0xa8282e, 0xd8343c], namn: 'ELSA' },
  { id: 'majken', x: 760, y: 332, typ: 'snipa', farg: [0x3e7e2a, 0x5aa848], namn: 'MAJKEN' },
  { id: 'stina', x: 1050, y: 338, typ: 'segel', farg: [0xf4f1ea, 0x2a5aa8], namn: 'STINA' },
  { id: 'eka', x: 1250, y: 324, typ: 'eka', farg: [0x86562e, 0xae7640], namn: '' },
];
export const POLLARE = [120, 300, 440, 600, 700, 850, 980, 1130, 1300, 1480, 1700].map((x) => ({ x, y: H.KANT - 2 }));
export const LYKTOR = [200, 540, 880, 1220, 1500].map((x) => ({ x, y: H.KANT - 6 }));
export const LADOR = [[480, 268], [500, 272], [650, 284], [1180, 268], [1200, 264], [672, 288], [1160, 290]];   // fisklådor på kajen
export const TINOR = [[760, 268], [780, 274], [1440, 278], [1456, 284]];                        // hummertinor
export const NATSTALL = [[380, 264], [1360, 268]];                                            // nätställningar
export const TUNNOR = [[250, 284], [262, 288], [1270, 284], [1282, 280]];
export const BANKAR = [[100, 250], [820, 290], [1460, 252]];
export const REP = [[560, 276], [1120, 282], [1700, 268]];                                    // repringar på kajen
export const SKYLT = { x: 1570, y: 286 };                 // skylten FISKEHAMNEN vid piren
export const MAS = [[120, 296], [700, 296], [1130, 296], [1700, 296], [1600, 340]];           // måsarnas favoritpollare
export const SAL = { x: 1500, y: 380 };                   // sälen tittar upp här ibland
export const FARJA_PRIS = 20, HYRA_PRIS = 60;
export const BATTYPER = { rodd: { namn: $t('Roddbåt'), pris: 1200, fart: 55 }, motor: { namn: $t('Motorbåt'), pris: 5500, fart: 110 } };

// gånghinder på land (fotavtryck). Vattnet är hinder utom piren.
export function hinder() {
  const o = [];
  for (const id of HUSLISTA) { const h = HUS[id]; o.push([h.x, H.BASE - 34, h.door.x0 - 1, H.BASE - 2], [h.door.x1 + 1, H.BASE - 34, h.x + h.w, H.BASE - 2]); }
  o.push([0, 0, TW, H.BASE - 6]);                                                        // bakom husen
  o.push([0, H.KANT + 2, PIR.x0 - 2, TH], [PIR.x1 + 2, H.KANT + 2, TW, TH]);              // vattnet (piren går att gå på)
  o.push([PIR.x0 - 2, PIRHUVUD.y1, PIR.x1 + 2, TH]);                                      // bortom pirhuvudet
  for (const s of STAND) o.push([s.x - 22, s.y - 10, s.x + 22, s.y + 2]);
  o.push([FISKBIL.x - 26, FISKBIL.y - 10, FISKBIL.x + 26, FISKBIL.y + 2]);
  for (const t of TRAILERS) o.push([t.x - 26, t.y - 8, t.x + 26, t.y + 2]);
  o.push([KRAN.x - 10, KRAN.y - 6, KRAN.x + 10, KRAN.y + 2], [ANKARE.x - 10, ANKARE.y - 6, ANKARE.x + 10, ANKARE.y + 2]);
  for (const p of POLLARE) o.push([p.x - 3, p.y - 3, p.x + 3, p.y + 1]);
  for (const l of LYKTOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const [x, y] of LADOR) o.push([x - 7, y - 5, x + 7, y + 1]);
  for (const [x, y] of TINOR) o.push([x - 6, y - 5, x + 6, y + 1]);
  for (const [x, y] of NATSTALL) o.push([x - 18, y - 4, x + 18, y + 1]);
  for (const [x, y] of TUNNOR) o.push([x - 5, y - 4, x + 5, y + 1]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const [x, y] of REP) o.push([x - 6, y - 3, x + 6, y + 1]);
  o.push([SKYLT.x - 8, SKYLT.y - 3, SKYLT.x + 8, SKYLT.y + 1]);
  return o;
}
// hinder på vattnet (båtturen): land, piren, de förtöjda båtarna och färjan
export function vattenHinder() {
  const o = [];
  o.push([0, 0, TW, H.KANT + 6]);
  o.push([PIR.x0 - 6, H.KANT, PIR.x1 + 6, PIRHUVUD.y1 + 4], [PIRHUVUD.x0 - 4, PIRHUVUD.y0 - 4, PIRHUVUD.x1 + 4, TH]);
  for (const b of BATAR) o.push([b.x - 36, b.y - 20, b.x + 36, b.y + 6]);
  o.push([HUSBAT.x - 78, HUSBAT.y - 24, HUSBAT.x + 78, HUSBAT.y + 8]);                    // 🛥️ husbåten
  o.push([FARJA.x - 4, FARJA.y - 30, FARJA.x + FARJA.w + 4, FARJA.y + 8]);
  o.push([0, TH - 8, TW, TH], [0, 0, 16, TH], [TW - 16, 0, TW, TH]);
  return o;
}

// ---------------------------------------------------------------- himlen, staden, kranarna och magasinen bakom (parallax)
// En enda ogenomskinlig bild (2026-12-21): himlen i platta band med moln på hela pixlar, stadens siluett i två lager
// med fönster och flera toner, två containerkranar och hamnmagasinens tak närmast. Bilden är så hög att den täcker
// himlen ovanför (scenen lägger den med underkanten 40 px ovanför BASE), och marken (paintGround) har en rad bodar
// och containrar ända upp till BASE − 48 – så finns inget svart band bakom husen, hur kameran än står.
const BACK = new Map();
const BW = 1200, BH = 176;
// ett plattband-penna: tonen ur rampen med Bayer-dither bara i övergången (tre toner per yta, ljus från vänster)
const ramp = (pal, v, x, y) => { const f = Math.max(0, Math.min(0.999, v)) * (pal.length - 1); let i = Math.floor(f); if (f - i > 0.38 + bayer(x, y) * 0.24) i++; return pal[Math.min(pal.length - 1, i)]; };
function himmel(P, night) {
  const band = night ? [0x10173a, 0x151d44, 0x1a244e, 0x202b58, 0x263262] : [0x4a90d8, 0x5e9fe0, 0x74b0e8, 0x8cc0ee, 0xa6d0f2];
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const t = Math.min(4, y / 26); let i = Math.floor(t); if (t - i > 0.75 && bayer(x, y) < (t - i - 0.75) * 4) i++; P.px(x, y, band[Math.min(4, i)]); }
  if (night) {
    for (let k = 0; k < 150; k++) { const x = (hash(k, 1, 90) * BW) | 0, y = (hash(k, 2, 90) * 90) | 0, b = hash(k, 3, 90); P.px(x, y, b > 0.8 ? 0xfff8e0 : b > 0.4 ? 0xc8d0e8 : 0x8a96c0); if (b > 0.93) { P.px(x - 1, y, 0x6a76a8); P.px(x + 1, y, 0x6a76a8); P.px(x, y - 1, 0x6a76a8); P.px(x, y + 1, 0x6a76a8); } }
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y), d2 = Math.hypot(x - 3, y - 2); if (d > 7.3 || d2 < 6) continue; P.px(930 + x, 24 + y, d > 6.3 ? 0xd8cfa8 : x + y < -4 ? 0xfffbe8 : 0xf4ecc8); }   // månskäran
    return;
  }
  // molnen: knölar av cirklar med platt botten, ljus överkant, skuggad underdel och en mörkare bottenrad
  const moln = [[60, 22, 34], [250, 12, 22], [420, 34, 40], [640, 16, 28], [820, 40, 24], [990, 20, 36], [1140, 44, 22]];
  for (const [mx, my, mw] of moln) {
    const kn = []; for (let i = 0; i < 4 + (mw >> 4); i++) { const t = i / (3 + (mw >> 4)); kn.push([mx - mw + 6 + Math.round(t * (mw * 2 - 12)), my - 2 - Math.round(Math.sin(t * Math.PI) * 5 + hash(i, mx, 91) * 3), 5 + Math.round(Math.sin(t * Math.PI) * 4 + hash(i, my, 92) * 2)]); }
    const inne = (x, y) => (y <= my + 4 && y >= my - 1 && x >= mx - mw && x <= mx + mw) || kn.some(([kx, ky, r]) => (x - kx) ** 2 + (y - ky) ** 2 <= r * r && y <= my + 4);
    for (let y = my - 18; y <= my + 5; y++) for (let x = mx - mw - 2; x <= mx + mw + 2; x++) {
      if (!inne(x, y)) continue;
      const c = !inne(x, y + 1) ? 0xa8c0da : !inne(x - 1, y - 1) || !inne(x, y - 1) ? 0xffffff : y >= my + 1 ? 0xd2e0ee : 0xeef4fa;
      P.px(x, y, c);
    }
  }
}
// en bit stad: hus med ljus vänsterkant, skuggsida åt höger, takkrön och fönsterrader; tak med detaljer
function stadsLager(P, N, night, s, y0, y1, pal, fonst, bredd) {
  let x = -6, k = 0;
  while (x < BW + 20) {
    const bw = bredd[0] + ((hash(k, 1, s) * (bredd[1] - bredd[0])) | 0), top = y0 + ((hash(k, 2, s) * (y1 - y0)) | 0), p = pal[k % pal.length], typ = hash(k, 3, s);
    for (let X = x; X < x + bw; X++) for (let Y = top; Y < BH; Y++) {
      const i = X - x;
      let c = i === 0 ? p[3] : i >= bw - 3 ? p[0] : Y === top ? p[3] : Y === top + 1 ? p[1] : p[2];
      if (i > 1 && i < bw - 4 && Y > top + 3) {   // fönsterraderna
        const fx = (i - 2) % fonst[0], fy = (Y - top - 4) % fonst[1];
        if (fx < fonst[2] && fy < fonst[3]) { const lit = night && hash(X / fonst[0] | 0, Y / fonst[1] | 0, s + k) > 0.55; c = lit ? (fy === 0 ? 0xffe8a0 : 0xe8b860) : (fy === 0 && fx === 0 ? p[3] : p[0]); }
      }
      P.px(X, Y, lit2(N, c, night));
    }
    if (typ > 0.82) { const tx = x + (bw >> 1), th = 10 + ((hash(k, 4, s) * 14) | 0); for (let j = 0; j < th; j++) { const half = Math.max(0, Math.round((j / th) * 4)); for (let i = -half; i <= half; i++) P.px(tx + i, top - th + j, lit2(N, i < 0 ? p[3] : i === 0 ? p[2] : p[0], night)); } P.vl(tx, top - th - 4, 4, lit2(N, p[0], night)); }   // tornspira
    else if (typ > 0.66) { P.rect(x + 3, top - 5, 6, 5, N(p[1])); P.hl(x + 3, top - 5, 6, N(p[3])); P.vl(x + 4, top - 9, 4, N(p[0])); P.vl(x + 8, top - 9, 4, N(p[0])); }   // vattentank på stöttor
    else if (typ > 0.5) { P.vl(x + bw - 6, top - 12, 12, N(p[0])); P.hl(x + bw - 9, top - 8, 7, N(p[0])); if (night) P.px(x + bw - 6, top - 13, 0xff5040); }   // antenn
    else if (typ > 0.36) { P.rect(x + 2, top - 3, bw - 6, 3, N(p[2])); P.hl(x + 2, top - 3, bw - 6, N(p[3])); }   // takhus
    x += bw + ((hash(k, 5, s) * 3) | 0); k++;
  }
}
const lit2 = (N, c, night) => (night && (c === 0xffe8a0 || c === 0xe8b860) ? c : N(c));
// containerkran (STS): A-ben i fackverk, maskinhuset överst, bommen ut över kajen, linor och spridaren
function kran(P, N, night, kx) {
  const G = KRAN_G.map(N), base = BH - 1, ben = [kx - 26, kx + 26], top = 34, bom = 42;
  for (const bx of ben) {
    for (let Y = top + 12; Y <= base; Y++) { P.px(bx - 2, Y, G[3]); P.px(bx - 1, Y, G[2]); P.px(bx, Y, G[2]); P.px(bx + 1, Y, G[0]); }
    for (let Y = top + 16; Y < base - 4; Y += 12) { P.hl(bx - 2, Y, 4, G[1]); }
  }
  for (let Y = top + 16; Y < base - 4; Y += 12) for (let i = 0; i < 12; i++) P.px(ben[0] + 2 + Math.round(i * 48 / 12), Y + i, G[1]);   // stagen mellan benen
  for (const Y of [top + 40, base - 30]) { P.rect(ben[0] - 2, Y, 56, 3, G[2]); P.hl(ben[0] - 2, Y, 56, G[3]); P.hl(ben[0] - 2, Y + 2, 56, G[0]); }
  // bommen: överram och underram med fackverk, ut över vattnet åt höger
  const b0 = kx - 70, b1 = kx + 110;
  for (let X = b0; X <= b1; X++) { P.px(X, bom, G[3]); P.px(X, bom + 1, G[2]); P.px(X, bom + 6, G[2]); P.px(X, bom + 7, G[0]); if (((X - b0) % 8) < 1) P.vl(X, bom + 2, 4, G[1]); const d = (X - b0) % 8; if (d > 0) P.px(X, bom + 2 + Math.floor(d / 2), G[1]); }
  // A-ramen ovanför med stagen ut till bommens ände
  for (let j = 0; j < 22; j++) { P.px(kx - 6 + (j >> 2), top + 12 - j, G[3]); P.px(kx + 6 - (j >> 2), top + 12 - j, G[0]); }
  for (let i = 0; i <= 40; i++) { const t = i / 40; P.px(Math.round(kx + t * (b1 - kx)), Math.round(top - 9 + t * (bom - top + 9)), G[1]); P.px(Math.round(kx - t * (kx - b0)), Math.round(top - 9 + t * (bom - top + 9)), G[1]); }
  P.rect(kx - 3, top - 12, 7, 3, G[2]); if (night) P.px(kx, top - 13, 0xff4030);
  // maskinhuset och förarhytten
  fyll(P, kx - 18, bom - 10, kx + 8, bom - 1, (X, Y) => N(Y === bom - 10 ? 0xf0ece4 : X === kx + 8 ? 0x9a968e : 0xd8d4cc));
  for (let X = kx - 15; X < kx + 6; X += 5) P.rect(X, bom - 7, 3, 2, N(0x6a7480));
  fyll(P, kx + 30, bom + 8, kx + 40, bom + 16, (X, Y) => (Y === bom + 8 ? N(0xf0ece4) : X > kx + 31 && X < kx + 39 && Y < bom + 13 ? (night ? 0xffe8a0 : N(0x5a7ca4)) : N(0xc8c4bc)));
  // linorna och spridaren med en container
  for (const lx of [kx + 70, kx + 76]) P.vl(lx, bom + 8, 34, N(0x3a3a42));
  P.rect(kx + 64, bom + 42, 20, 3, G[1]);
  const cc = [0x2a5aa8, 0xa84c34, 0x3e8a54][kx % 3];
  fyll(P, kx + 60, bom + 45, kx + 87, bom + 56, (X, Y) => N(Y === bom + 45 ? mix(cc, 0xffffff, 0.35) : (X - kx) % 3 === 0 ? mul(cc, 0.78) : X === kx + 87 ? mul(cc, 0.6) : cc));
}
const KRAN_G = [0x7a4a10, 0xb07018, 0xd8962a, 0xf0bc4a];
export function takCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const P = new Pix(BW, BH);
  const N = (c) => (night ? mix(mul(c, 0.42), 0x101634, 0.38) : c);
  himmel(P, night);
  // stadens siluett långt bort (blekt blågrå), staden närmare (varmare, fler toner), kranarna, magasinen närmast
  stadsLager(P, N, night, 83, 66, 104, [[0x7488a8, 0x8496b4, 0x8a9cba, 0x9cb0cc], [0x6e82a2, 0x7e90ae, 0x8698b6, 0x96aac6]], [4, 5, 1, 2], [14, 34]);
  stadsLager(P, N, night, 84, 96, 122, [[0x6e5a5c, 0x8a7272, 0x9a7e7a, 0xb09490], [0x5e6878, 0x76808e, 0x828c9a, 0x9aa4b0], [0x7a6e5e, 0x948670, 0xa49478, 0xbcae92]], [5, 6, 2, 3], [22, 48]);
  for (const kx of [240, 820]) kran(P, N, night, kx);
  // magasinen närmast: sågtandstak och sadeltak i plåt och tegel, fönsterband, ända ner till bildens underkant
  let x = -10, k = 0;
  const MP = [[0x4a5058, 0x5e666e, 0x6e767e, 0x8a929a], [0x6e2e22, 0x8a3c2c, 0xa04a36, 0xb86450], [0x445060, 0x566476, 0x667688, 0x8090a2], [0x7a6a52, 0x928066, 0xa48e70, 0xbcaa8a]];
  while (x < BW + 40) {
    const bw = 64 + ((hash(k, 1, 85) * 70) | 0), yt = 132 + ((hash(k, 2, 85) * 14) | 0), p = MP[k % MP.length], saw = hash(k, 3, 85) > 0.45;
    for (let i = 0; i < bw; i++) {
      const X = x + i;
      let tak = yt;
      if (saw) { const s = i % 20; tak = yt + (s < 14 ? Math.round((14 - s) * 0.6) : 0); } else tak = yt + Math.round(Math.abs(i - bw / 2) / (bw / 2) * 10);
      for (let Y = tak; Y < BH; Y++) {
        let c;
        if (Y < yt + 12 && Y < tak + 3) c = saw && i % 20 >= 14 ? p[0] : Y === tak ? p[3] : p[1];          // takytan
        else if (saw && i % 20 >= 14 && Y < yt + 12) c = Y < yt + 8 && i % 20 > 14 && i % 20 < 19 ? (night ? 0xe8b860 : 0x9ab8d0) : p[0];   // sågtandens glasade sida
        else { c = i === 0 ? p[3] : i >= bw - 2 ? p[0] : p[2]; if (Y > yt + 16 && (Y - yt) % 12 < 4 && i % 10 > 2 && i % 10 < 8 && i > 2 && i < bw - 4) c = night && hash(X >> 3, Y >> 3, 86) > 0.5 ? 0xe8b860 : (Y - yt) % 12 === 0 ? p[3] : 0x3a4656; }
        P.px(X, Y, c === 0xe8b860 ? c : N(c));
      }
    }
    x += bw + 2; k++;
  }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
const fyll = (P, x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } };
const KAJ = [0x7e7a72, 0x8e8a82, 0x9c988f, 0xaaa69c, 0xb8b4aa];     // kajens granithällar
const GATST = [0x6e685e, 0x8a8478, 0xa29c8e, 0xb8b2a2, 0xccc6b4];  // gatstenen på hamnplanen
const VATT = [0x163a54, 0x1c4862, 0x225874, 0x286888, 0x2e769c];   // vattnet, mörkt vid kajen och ljusare utåt
const BETONG = [0x6e6a62, 0x88847a, 0x9e9a90, 0xb2aea4, 0xc6c2b8];
const TRAB = [0x3a2214, 0x5e3a20, 0x86562e, 0xae7640, 0xd29a5c];
const FALUB = [0x4a1410, 0x6e1d16, 0x92281e, 0xae3626, 0xc85440];
const PUTSB = [0x8a8478, 0xa49e90, 0xbab4a6, 0xcec8ba, 0xe0dacc];
const PLATB = [0x3a4a5a, 0x50627a, 0x667a92, 0x8096ae, 0x9ab0c6];
// bakgården bakom husen (BASE − 50 … BASE): sjöbodar, containrar och ett putsat lagerhus, tätt i en rad så att
// ingenting av himlen eller mörkret syns mellan husen. Ljus från vänster, skuggad fot.
function bakgard(P) {
  const B = H.BASE, segs = [];
  let x = -4, k = 0;
  while (x < TW + 4) { const t = ['bod', 'cont', 'lager', 'bod', 'cont'][k % 5], bw = t === 'cont' ? (hash(k, 1, 95) > 0.5 ? 66 : 50) : 44 + ((hash(k, 2, 95) * 36) | 0); segs.push([t, x, bw, k]); x += bw; k++; }
  for (const [t, x0, bw, k] of segs) {
    const x1 = x0 + bw - 1;
    if (t === 'bod') {   // sjöbod: falurött med vita vindskivor och knutar, en lucka och en dörr
      const vy = B - 38, cx = (x0 + x1) >> 1, half = bw >> 1, peak = vy - Math.round(half * 0.5);
      fyll(P, x0, peak, x1, B - 1, (X, Y) => { if (Y < vy && Math.abs(X - cx) > (Y - peak) / (vy - peak) * half) return null; const kk = ((X - x0) % 5 + 5) % 5; return ramp(FALUB, 0.55 + (kk === 3 ? 0.24 : kk === 4 ? 0.06 : kk === 0 ? -0.2 : 0) - (X - x0) / bw * 0.12, X, Y); });
      for (let X = x0 - 2; X <= x1 + 2; X++) { const ye = Math.round(peak + Math.abs(X - cx) * (vy - peak) / half); P.px(X, ye - 1, 0x2c2c36); P.px(X, ye, X < cx ? 0xfffdf7 : 0xd8d4ca); P.px(X, ye + 1, 0xb6b2a8); }
      for (const kx of [x0, x1 - 2]) fyll(P, kx, vy, kx + 2, B - 3, (X) => (X === kx ? 0xfffdf7 : X === kx + 2 ? 0xb6b2a8 : 0xefece3));
      fyll(P, cx - 4, peak + 6, cx + 3, peak + 12, (X, Y) => (X === cx - 4 || Y === peak + 6 ? 0xefece3 : X === cx + 3 || Y === peak + 12 ? 0xb6b2a8 : 0x1a1008));
      const dx = x0 + 6 + ((hash(k, 3, 95) * (bw - 20)) | 0);
      fyll(P, dx, B - 22, dx + 8, B - 3, (X, Y) => (X === dx || Y === B - 22 ? 0xefece3 : X === dx + 8 ? 0xb6b2a8 : ramp(TRAB, 0.45 + ((X - dx) % 3 === 0 ? -0.15 : 0), X, Y)));
    } else if (t === 'cont') {   // två containrar på varandra, korrugerade
      for (const [cy0, ci] of [[B - 60, 1], [B - 30, 0]]) {
        const c = [[0x1c4086, 0x285ec0, 0x3a72d0, 0x5890e8], [0x7a2a1a, 0xa84c34, 0xbc5e40, 0xd47a58], [0x2a5a3a, 0x3e7a4e, 0x4e8e5e, 0x6aaa78], [0x8a6a1a, 0xc09a2a, 0xd8b040, 0xf0d070]][(k + ci * 3) % 4];
        fyll(P, x0, cy0, x1, cy0 + 29, (X, Y) => { const kk = (X - x0) % 3; if (Y === cy0) return c[3]; if (Y === cy0 + 29 || Y === cy0 + 1) return c[0]; if (X === x0 || X === x1) return c[0]; if (X - x0 < 3 || x1 - X < 3) return c[1]; return kk === 0 ? c[3] : kk === 1 ? c[2] : c[1]; });
        for (const lx of [x0 + 6, x1 - 8]) for (let Y = cy0 + 4; Y < cy0 + 27; Y++) P.px(lx, Y, c[0]);
      }
    } else {   // putsat lagerhus med takkrön, fönster med galler och en lastport
      const yt = B - 46;
      fyll(P, x0, yt, x1, B - 1, (X, Y) => (Y < yt + 3 ? (Y === yt ? PUTSB[4] : PUTSB[1]) : ramp(PUTSB, 0.55 - (X - x0) / bw * 0.16 + (hash(X >> 3, Y >> 3, 96) - 0.5) * 0.06, X, Y)));
      for (let fx = x0 + 5; fx < x1 - 8; fx += 14) { fyll(P, fx, yt + 8, fx + 7, yt + 17, (X, Y) => (X === fx || Y === yt + 8 ? PUTSB[0] : (X - fx) % 2 === 0 ? 0x2a3440 : 0x4a5a6c)); P.hl(fx - 1, yt + 18, 10, PUTSB[4]); }
      const px0 = x0 + ((bw - 18) >> 1); fyll(P, px0, B - 24, px0 + 17, B - 2, (X, Y) => (Y === B - 24 ? PLATB[4] : ramp(PLATB, 0.5 + ((Y - B) % 3 === 0 ? -0.2 : 0) - (X - px0) / 18 * 0.15, X, Y)));
    }
  }
  for (let X = 0; X < TW; X++) { P.px(X, B - 1, mul(P.get(X, B - 1), 0.62)); P.px(X, B - 2, mul(P.get(X, B - 2), 0.78)); P.px(X, B - 3, mul(P.get(X, B - 3), 0.9)); }
}
// pölar, oljefläckar och brunnar på kajen (platta former, aldrig under rekvisitan)
const POLAR = [[360, 238, 14, 3], [740, 246, 10, 3], [1040, 264, 16, 4], [1520, 236, 12, 3], [470, 292, 8, 2]];
const OLJA = [[540, 288, 9, 3], [990, 280, 6, 2], [1330, 292, 7, 2], [880, 244, 5, 2]];
const BRUNN = [[420, 280], [930, 290], [1260, 240], [1640, 262]];
export function paintGround() {
  const P = new Pix(TW, TH);
  bakgard(P);
  // kajen: granithällar 40×14 i förband – varje häll en egen ton i rampen, ljus överkant och vänsterkant,
  // mörk fog, slitna gropar här och där, mossa i fogarna vid husfoten
  for (let y = H.BASE; y <= H.KANT; y++) for (let x = 0; x < TW; x++) {
    const rad = (y / 14) | 0, ry = y % 14, xx = x + (rad & 1) * 20, kol = (xx / 40) | 0, rx = xx % 40;
    let c;
    if (rx === 39 || ry === 13) c = y < H.BASE + 10 && hash(x, y, 8) > 0.45 ? (hash(x, y, 9) > 0.5 ? 0x4a6a30 : 0x3a5a28) : 0x6a665e;
    else {
      let i = 1 + Math.floor(hash(kol, rad, 5) * 2.6);   // varje häll en platt ton, kanterna en ton ljusare/mörkare
      if (ry === 0 || rx === 0) i++; else if (ry === 12 || rx === 38) i--;
      if (hash(x, y, 6) > 0.988 || (hash(x >> 1, y >> 1, 7) > 0.985)) i--;
      c = KAJ[Math.max(0, Math.min(4, i))];
    }
    if (y > 220 && y < 223 && ((x >> 4) & 1) && x > 440 && x < 1300) c = ry === 13 || rx === 39 ? 0xc8c4b8 : (y === 221 ? 0xf4f1ea : 0xe0dcd0);   // den vita linjen längs hallen
    if (y >= H.KANT - 6 && y < H.KANT - 2) c = (((x + y) >> 2) & 1) ? (y === H.KANT - 6 ? 0xf8d860 : 0xf0c030) : (y === H.KANT - 6 ? 0x4a4a52 : 0x2e2e36);   // varningsranden
    if (y >= H.KANT - 2) { const kb = ((x + 8) % 24); c = kb === 23 ? 0x4e4a44 : y === H.KANT - 2 ? 0xc4c0b6 : y === H.KANT - 1 ? (kb === 0 ? 0xb0aca2 : 0x9a968c) : 0x6e6a62; }   // kantstenen
    P.px(x, y, c);
  }
  // kranens räls längs kajen
  for (const ry of [KRAN.y - 7, KRAN.y]) for (let x = 214; x < 470; x++) { P.px(x, ry - 1, 0x5a5a62); P.px(x, ry, 0xc8ccd4); P.px(x, ry + 1, 0x3a3a42); }
  // pölarna speglar himlen, oljan skimrar mörkt, brunnarna har galler
  for (const [px, py, rx, ry] of POLAR) fyll(P, px - rx, py - ry, px + rx, py + ry, (X, Y) => { const d = ((X - px) / rx) ** 2 + ((Y - py) / ry) ** 2; if (d > 1) return null; return d > 0.7 ? 0x6e8496 : (Y === py - 1 && Math.abs(X - px + 3) < rx * 0.4) ? 0xd4e6f2 : 0x8eaac0; });
  for (const [px, py, rx, ry] of OLJA) fyll(P, px - rx, py - ry, px + rx, py + ry, (X, Y) => { const d = ((X - px) / rx) ** 2 + ((Y - py) / ry) ** 2 + (hash(X, Y, 15) - 0.5) * 0.3; if (d > 1) return null; return mul(P.get(X, Y), d > 0.6 ? 0.82 : 0.66); });
  for (const [bx, by] of BRUNN) fyll(P, bx - 5, by - 3, bx + 5, by + 3, (X, Y) => (X === bx - 5 || Y === by - 3 ? 0x5a5a62 : X === bx + 5 || Y === by + 3 ? 0xa8a49c : (X - bx) % 2 === 0 ? 0x2a2a32 : 0x4a4a52));
  // hamnplanen framför kontoret: gatsten i ringar kring ankaret, kantad av granit
  for (let y = ANKARE.y - 30; y <= ANKARE.y + 30; y++) for (let x = ANKARE.x - 60; x <= ANKARE.x + 60; x++) {
    const dx = (x - ANKARE.x) / 60, dy = (y - ANKARE.y) / 30, d = Math.hypot(dx, dy); if (d > 1) continue;
    if (d > 0.93) { P.px(x, y, d > 0.97 ? 0x5e5a52 : 0xb4b0a6); continue; }
    const ring = Math.floor(d * 9), a = Math.atan2(dy, dx), sten = Math.floor((a + Math.PI) * (4 + ring * 3)), fx = ((a + Math.PI) * (4 + ring * 3)) % 1, fr = (d * 9) % 1;
    P.px(x, y, (fx < 0.12 || fr < 0.14) ? GATST[0] : ramp(GATST, 0.5 + (hash(sten, ring, 9) - 0.5) * 0.4 + (fr < 0.3 ? 0.15 : 0), x, y));
  }
  // kajmuren ner i vattnet, med däckfendrar
  for (let y = H.KANT + 1; y <= H.KANT + 5; y++) for (let x = 0; x < TW; x++) { const kb = ((x + ((y - H.KANT) > 2 ? 12 : 0)) % 24); P.px(x, y, kb === 23 || y === H.KANT + 3 ? 0x2e2c2a : y === H.KANT + 1 ? 0x5a5650 : y === H.KANT + 5 ? 0x26303a : 0x46423e); }
  // vattnet: platta band (mörkt vid kajen, ljusare utåt), vågkammar i rader, kajens skugga
  for (let y = H.KANT + 6; y < TH; y++) for (let x = 0; x < TW; x++) {
    const u = (y - H.KANT - 6) / (TH - H.KANT - 6);
    let c = ramp(VATT, 0.12 + u * 0.82, x, y);
    if (y < H.KANT + 12) c = y < H.KANT + 9 ? VATT[0] : ramp(VATT, 0.05, x, y);
    if (y % 3 === 0) {
      const L = 7 + Math.round(u * 10), seg = Math.floor((x + (y * 7) % L) / L), p = (x + (y * 7) % L) % L, hv = hash(seg, y, 11);
      if (hv > 0.7 && p < 3 + (hv > 0.9 ? 2 : 0)) c = p >= 1 && p <= 2 && hv > 0.84 ? 0xa8d8ec : 0x4a8ab4;
      else if (hv < 0.14 && p < 4) c = mul(c, 0.84);
    } else if (y % 3 === 1) {
      const L = 7 + Math.round(u * 10), seg = Math.floor((x + ((y - 1) * 7) % L) / L), p = (x + ((y - 1) * 7) % L) % L;
      if (hash(seg, y - 1, 11) > 0.7 && p < 3) c = mul(c, 0.86);   // vågdalen under kammen
    }
    P.px(x, y, c);
  }
  // piren och pirhuvudet: betongplattor med fogar, ljus vänsterkant och skuggad högerkant, skugga på vattnet
  const pir = (x0, x1, y0, y1) => fyll(P, x0, y0, x1, y1, (X, Y) => { const rr = ((Y - y0) / 10) | 0, ry = (Y - y0) % 10; if (X === x0) return BETONG[4]; if (X === x1) return BETONG[0]; if (ry === 9) return BETONG[0]; return BETONG[Math.max(1, Math.min(4, 2 + (hash(rr, (X - x0) >> 4, 13) > 0.6 ? 1 : 0) + (ry === 0 ? 1 : 0) - (X - x1 > -3 ? 1 : 0)))]; });
  for (let y = H.KANT; y <= PIRHUVUD.y1 + 2; y++) for (let i = 1; i <= 3; i++) P.px(PIR.x1 + i, y, mul(P.get(PIR.x1 + i, y), 0.72));
  pir(PIR.x0, PIR.x1, H.KANT, PIRHUVUD.y1);
  for (let x = PIRHUVUD.x0; x <= PIRHUVUD.x1 + 3; x++) for (let i = 1; i <= 3; i++) P.px(x, PIRHUVUD.y1 + i, mul(P.get(x, PIRHUVUD.y1 + i), 0.72));
  pir(PIRHUVUD.x0, PIRHUVUD.x1, PIRHUVUD.y0, PIRHUVUD.y1);
  P.hl(PIRHUVUD.x0, PIRHUVUD.y1, PIRHUVUD.x1 - PIRHUVUD.x0 + 1, 0x4e4a44);
  // båtrampen: betong med räfflor som försvinner ner i vattnet
  for (let y = H.KANT - 2; y < H.KANT + 22; y++) for (let x = RAMP.x - 20; x <= RAMP.x + 20; x++) {
    let c = x === RAMP.x - 20 ? BETONG[4] : x === RAMP.x + 20 ? BETONG[0] : (y % 4 === 3 ? BETONG[1] : BETONG[x < RAMP.x + 12 ? 3 : 2]);
    if (y > H.KANT + 7) c = y === H.KANT + 8 ? 0xa8d8ec : y % 4 === 3 ? 0x2c6a88 : 0x3c7e98;   // under vattnet: betongen skymtar
    else if (y > H.KANT + 3) c = mix(c, 0x3e6a86, 0.35);
    P.px(x, y, c);
  }
  // stegarna ner till vattnet
  for (const sx of [160, 640, 1100, 1540]) for (let y = H.KANT - 6; y < H.KANT + 14; y++) { P.px(sx, y, 0x3a3a42); P.px(sx + 1, y, 0x646e7a); P.px(sx + 5, y, 0x3a3a42); P.px(sx + 6, y, 0x646e7a); if ((y - H.KANT) % 4 === 0) P.hl(sx, y, 7, 0x7a8490); }
  // däckfendrarna på kajmuren
  for (let fx = 40; fx < TW; fx += 86) { if (Math.abs(fx - RAMP.x) < 30 || Math.abs(fx - (PIR.x0 + PIR.x1) / 2) < 24 || [160, 640, 1100, 1540].some((s) => Math.abs(fx - s) < 10)) continue; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i / 4, j / 3); if (d > 1 || d < 0.45) continue; P.px(fx + i, H.KANT + 4 + j, i + j < -1 ? 0x4a4a52 : 0x26262c); } P.vl(fx, H.KANT - 1, 3, 0x3a3a42); }
  return P.flush();
}
