// MASKERADBUTIKEN – maskerad, utklädnad och Halloween i det gamla övergivna huset i förorten
// (Carl 2026-10-06: "en butik som säljer maskeradsaker och utklädnader … halloween tema …
// pumpor, spökdräkt, olika typer av dräkter … tända pumporna med ljus").
//
// 640 px bred, kameran följer figuren. Från vänster: dörren UT, HATTVÄGGEN med masker och öron på
// byster, DRÄKTERNA på dockor i två rader (häxa, trollkarl, vampyr, pirat – superhjälte, djävul,
// fé, ängel), provhytten. I mitten KASSAN där häxan Hilda står, den stora kitteln som bubblar och
// SPÖKLÅDAN (klicka – om du vågar). Efter kassan VECKANS TEMA: åtta dräkter som byter varje vecka (DJUR, SAGOR,
// ÄVENTYR – och JUL hela december; spelarönskemål 18 dec, se TEMAN). Till höger PUMPOR & PYNT: pumphögen, väggen med spindelnät
// och fladdermöss, gravstenarna, skelettet, fågelskrämmorna, gargoylen och spökträdet.
//
// Dräkterna köps som hela dräkter (openKit, klader/buy.js) – det man redan har tar man bara på
// sig. Hattarna (openBuy) och pyntet (möbeldialogen openFurnBuy) som i de andra butikerna. Pumplyktan
// tänds hemma (room.js function 'lykta').
//
// _debug-API för tools/maskerad-test.mjs.
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, text, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { toast } from '../core/ui.js';
import { play } from '../core/sound.js';
import { createWalker, selfDrawable, folkDrawables, createSpeech } from './walkable.js';
import { itemById } from '../data/wardrobe.js';
import { openBuy, openKit, owns, priceOf } from './klader/buy.js';
import { openBuy as openFurnBuy } from './shop-mobler.js';
import { furnArt, drawArt, halo } from './room.js';
import { katalogOf } from '../game.js';
import { FRAMES } from '../data/frames.js';
import { $t } from '../core/i18n.js';

const W = 840, H = 216, WALL_Y = 72;   // (840 sedan NYA DRÄKTER, spelarönskemål 18 dec: «more costumes»)
const NYA = { x0: 440, x1: 640 };    // NYA DRÄKTER mellan kassan och pyntet – pyntet flyttades 200 åt höger
const DOOR = { x0: 18, x1: 50 };
const HATWALL = { x: 62, y: 18, w: 160 };
const FITTING = { x: 276, w: 40 };
const DESK = { x: 336, y: 80, w: 72, h: 30 };
const KITTEL = { x: 360, y: 150 };
const KISTA = { x: 420, y: 196 };
const GRAN = (k, v, x, y, wall = false) => ({ k, v, x, y, wall });
// pyntet: väggsakerna [underkant] och golvsakerna [fot]
const PYNT = [
  GRAN('spindelnat', 0, 640, 34, true), GRAN('fladdermoss', 0, 670, 30, true), GRAN('spindelnat', 0, 804, 34, true),
  GRAN('pumpa', 0, 648, 112), GRAN('pumpa', 1, 670, 112), GRAN('pumplykta', 0, 694, 112), GRAN('pumplykta', 1, 716, 112), GRAN('pumplykta', 2, 738, 112),
  GRAN('gravsten', 0, 766, 112), GRAN('gravsten', 2, 786, 112),
  GRAN('skelett', 0, 650, 176), GRAN('haxkittel', 0, 678, 176), GRAN('fagelskramma', 2, 702, 180), GRAN('fagelskramma', 0, 738, 180),
  GRAN('gargoyl', 0, 774, 180), GRAN('spoktrad', 1, 804, 184),
];
// dräkterna: namn, plats (x, fot-y), delarna [id, färger, valfri?] och dockans utseende
const MANNE = { skin: '#ece6ee', style: 'bald', hair: '#ecd489', beard: false, glasses: false, phones: false, bag: null, blush: false, hat: null, top: 'tee', shirt: '#f4f1ea', accent: '#f4f1ea', bottom: 'jeans', pants: '#3f5f8f', shoes: '#1c1c1c', cap: '#d9433b', build: 5 };
const doll = (o) => ({ ...MANNE, ...o });
const BAS = [
  { id: 'haxa', namn: $t('HÄXA'), x: 80, y: 116, parts: [['hat-witch', { cap: '#26242c', accent: '#8e5bd1' }], ['top-robe', { shirt: '#26242c' }]],
    look: doll({ style: 'long', hair: '#3b2619', hat: 'witch', cap: '#26242c', accent: '#8e5bd1', top: 'robe', shirt: '#26242c', bottom: 'skirt', pants: '#26242c', shoes: '#1c1c1c', build: 4 }) },
  { id: 'trollkarl', namn: $t('TROLLKARL'), x: 124, y: 116, parts: [['hat-wizard', { cap: '#3f4fa8' }], ['top-robe-stars', { shirt: '#3f4fa8', print2: '#f8d860' }]],
    look: doll({ style: 'short', hair: '#f4f1ea', beard: 'long', hat: 'wizard', cap: '#3f4fa8', top: 'robe', topPrint: 'stars', shirt: '#3f4fa8', print2: '#f8d860', bottom: 'pants', pants: '#2d3a5c' }) },
  { id: 'vampyr', namn: $t('VAMPYR'), x: 168, y: 116, parts: [['top-vampire', { shirt: '#1d1d22', accent: '#b8262e' }]],
    look: doll({ style: 'side', hair: '#1d1714', top: 'vampire', shirt: '#1d1d22', accent: '#b8262e', bottom: 'suitPants', pants: '#1d1d22' }) },
  { id: 'pirat', namn: $t('PIRAT'), x: 212, y: 116, parts: [['hat-pirate', { cap: '#1d1d22' }], ['top-pirate', { shirt: '#8a2a2e', accent: '#e8b830' }], ['glasses-eyepatch', {}]],
    look: doll({ style: 'long', hair: '#6b4226', hat: 'pirate', cap: '#1d1d22', top: 'pirate', shirt: '#8a2a2e', accent: '#e8b830', glasses: 'eyepatch', bottom: 'pants', pants: '#3a2a1a' }) },
  { id: 'hjalte', namn: $t('HJÄLTE'), x: 76, y: 176, parts: [['top-hero', { shirt: '#3a7bd5', accent: '#d9433b' }], ['glasses-heromask', {}]],
    look: doll({ style: 'short', hair: '#1d1714', top: 'hero', shirt: '#3a7bd5', accent: '#d9433b', glasses: 'heroMask', bottom: 'leggings', pants: '#3a7bd5' }) },
  { id: 'djavul', namn: $t('DJÄVUL'), x: 116, y: 176, parts: [['hat-devil', { cap: '#d83a4a' }], ['top-vampire', { shirt: '#b8262e', accent: '#1d1d22' }]],
    look: doll({ style: 'messy', hair: '#1d1714', hat: 'devil', cap: '#d83a4a', top: 'vampire', shirt: '#b8262e', accent: '#1d1d22', bottom: 'pants', pants: '#7a1a20' }) },
  { id: 'fe', namn: $t('FÉ'), x: 156, y: 176, parts: [['bag-fairywings', { bagColor: '#c8f0ff' }], ['bottom-tutu', { shirt: '#f2a0d8', pants2: '#f2a0d8' }], ['hat-tiara', {}, true]],
    look: doll({ style: 'bun', hair: '#ecd489', bag: 'fairyWings', bagColor: '#c8f0ff', bottom: 'tutu', shirt: '#f2a0d8', pants2: '#f2a0d8', pants: '#f2a0d8', hat: 'tiara', blush: true, build: 4 }) },
  { id: 'angel', namn: $t('ÄNGEL'), x: 196, y: 176, parts: [['bag-wings', { bagColor: '#f4f1ea' }], ['hat-halo', { cap: '#f8d860' }]],
    look: doll({ style: 'wavy', hair: '#d9a95c', bag: 'wings', bagColor: '#f4f1ea', hat: 'halo', cap: '#f8d860', top: 'tee', shirt: '#f4f1ea', bottom: 'skirt', pants: '#f4f1ea', blush: true, build: 4 }) },
  // de nya Halloween-dräkterna (0.88): spöket (lakan), skelettet och pumpan
  { id: 'spoke', namn: $t('SPÖKE'), x: 256, y: 116, parts: [['hat-ghost', { cap: '#f4f6fa' }]],
    look: doll({ style: 'short', hair: '#3b2619', hat: 'ghost', cap: '#f4f6fa' }) },
  { id: 'skelett', namn: $t('SKELETT'), x: 236, y: 176, parts: [['top-hoodie-skeleton', { shirt: '#1c1c22', print2: '#f4f1ea' }], ['bottom-leggings-skeleton', { pants: '#1c1c22', pants2: '#f4f1ea' }]],
    look: doll({ style: 'buzz', hair: '#1d1714', top: 'hoodie', topPrint: 'skeleton', shirt: '#1c1c22', print2: '#f4f1ea', bottom: 'leggings', bottomPrint: 'skeleton', pants: '#1c1c22', pants2: '#f4f1ea' }) },
  { id: 'pumpa', namn: $t('PUMPA'), x: 276, y: 176, parts: [['top-puffer-pumpkin', { shirt: '#e0701c', print2: '#1c1820' }]],
    look: doll({ style: 'messy', hair: '#6b4226', top: 'puffer', topPrint: 'pumpkin', shirt: '#e0701c', print2: '#1c1820', bottom: 'pants', pants: '#2f6a2a', hat: 'beanie', cap: '#2f8f46' }) },
];
// VECKANS TEMA (spelarönskemål 18 dec: «Maybe try and do a weekly variation of different costumes. Animals, Fox, wolf …
// Fairy tale … Gingerbread costume, Elf costume!»): åtta dräkter efter kassan som byter tema varje vecka – DJUR, SAGOR och
// ÄVENTYR turas om efter veckonumret, och hela december (från 25 nov) är det JUL. Allt i spelets egna plagg.
const SLOTS = [[462, 116], [510, 116], [558, 116], [606, 116], [462, 176], [510, 176], [558, 176], [606, 176]];
const D = (id, namn, parts, look) => ({ id, namn, parts, look: doll(look) });
const TEMAN = {
  djur: { namn: $t('DJUR'), drakter: [
  { id: 'katt', namn: $t('KATT'), parts: [['hat-catears', { cap: '#2f3440' }], ['top-turtleneck', { shirt: '#2b2b30' }], ['bottom-leggings', { pants: '#2b2b30' }]],
    look: doll({ style: 'long', hair: '#1d1714', hat: 'catEars', cap: '#2f3440', top: 'turtleneck', shirt: '#2b2b30', bottom: 'leggings', pants: '#2b2b30', build: 4 }) },
  { id: 'kanin', namn: $t('KANIN'), parts: [['hat-bunnyears', { cap: '#f4f1ea' }], ['top-hoodie', { shirt: '#f4f1ea' }], ['bottom-joggers', { pants: '#f4f1ea' }]],
    look: doll({ style: 'short', hair: '#a8743e', hat: 'bunnyEars', cap: '#f4f1ea', top: 'hoodie', shirt: '#f4f1ea', bottom: 'joggers', pants: '#f4f1ea', blush: true }) },
  { id: 'dino', namn: $t('DINOSAURIE'), parts: [['hat-dinobeanie', { cap: '#5cc070' }], ['top-hoodie', { shirt: '#5cc070' }], ['bottom-joggers', { pants: '#3f9a52' }]],
    look: doll({ style: 'short', hair: '#3b2619', hat: 'dinoBeanie', cap: '#5cc070', top: 'hoodie', shirt: '#5cc070', bottom: 'joggers', pants: '#3f9a52' }) },
    D('rav', $t('RÄV'), [['hat-catears', { cap: '#e8762a' }], ['top-hoodie', { shirt: '#e8762a' }], ['bottom-joggers', { pants: '#f4f1ea' }]], { style: 'short', hair: '#c8642a', hat: 'catEars', cap: '#e8762a', top: 'hoodie', shirt: '#e8762a', bottom: 'joggers', pants: '#f4f1ea' }),
    D('varg', $t('VARG'), [['hat-catears', { cap: '#8a8e96' }], ['top-hoodie', { shirt: '#8a8e96' }], ['bottom-joggers', { pants: '#5f6670' }]], { style: 'messy', hair: '#5f6670', hat: 'catEars', cap: '#8a8e96', top: 'hoodie', shirt: '#8a8e96', bottom: 'joggers', pants: '#5f6670' }),
    D('bjorn', $t('BJÖRN'), [['hat-bearbeanie', { cap: '#a8743e' }], ['top-hoodie', { shirt: '#a8743e' }], ['bottom-joggers', { pants: '#7a5230' }]], { style: 'short', hair: '#6b4226', hat: 'bearBeanie', cap: '#a8743e', top: 'hoodie', shirt: '#a8743e', bottom: 'joggers', pants: '#7a5230' }),
    D('panda', $t('PANDA'), [['hat-bearbeanie', { cap: '#f4f1ea' }], ['top-hoodie', { shirt: '#f4f1ea' }], ['bottom-joggers', { pants: '#2b2b30' }]], { style: 'bun', hair: '#1d1714', hat: 'bearBeanie', cap: '#f4f1ea', top: 'hoodie', shirt: '#f4f1ea', bottom: 'joggers', pants: '#2b2b30', blush: true, build: 4 }),
    D('groda', $t('GRODA'), [['hat-frogbeanie', { cap: '#46a35a' }], ['top-hoodie', { shirt: '#46a35a' }], ['bottom-joggers', { pants: '#3f9a52' }]], { style: 'short', hair: '#3b2619', hat: 'frogBeanie', cap: '#46a35a', top: 'hoodie', shirt: '#46a35a', bottom: 'joggers', pants: '#3f9a52' }),
  ] },
  sagor: { namn: $t('SAGOR'), drakter: [
  { id: 'prinsessa', namn: $t('PRINSESSA'), parts: [['bottom-princess', { shirt: '#f28bb3', pants2: '#f0b429' }], ['hat-tiara', {}]],
    look: doll({ style: 'long', hair: '#ecd489', bottom: 'princess', shirt: '#f28bb3', pants2: '#f0b429', hat: 'tiara', blush: true, build: 4 }) },
  { id: 'enhorning', namn: $t('ENHÖRNING'), parts: [['hat-unicorn', { cap: '#f2a0b8' }], ['top-hoodie', { shirt: '#f4f1ea' }], ['bottom-tutu-rainbow', { pants: '#f4f1ea' }]],
    look: doll({ style: 'wavy', hair: '#c8a0e8', hat: 'unicorn', cap: '#f2a0b8', top: 'hoodie', shirt: '#f4f1ea', bottom: 'tutu', bottomPrint: 'rainbow', pants: '#f4f1ea', blush: true, build: 4 }) },
    D('riddare', $t('RIDDARE'), [['top-armor', { shirt: '#9aa0aa', accent: '#f0b429' }], ['bottom-pants', { pants: '#5f6670' }]], { style: 'short', hair: '#a8743e', top: 'armor', shirt: '#9aa0aa', accent: '#f0b429', bottom: 'pants', pants: '#5f6670' }),
    D('rodluvan', $t('RÖDLUVAN'), [['hat-headscarf', { cap: '#c9323a' }], ['top-blouse', { shirt: '#f4f1ea', accent: '#c9323a' }], ['bottom-skirt', { pants: '#c9323a' }]], { style: 'long', hair: '#ecd489', hat: 'headscarf', cap: '#c9323a', top: 'blouse', shirt: '#f4f1ea', accent: '#c9323a', bottom: 'skirt', pants: '#c9323a', blush: true, build: 4 }),
    D('kung', $t('KUNG'), [['hat-crown', { cap: '#f0b429' }], ['top-robe', { shirt: '#b8262e', accent: '#f0b429' }]], { style: 'short', hair: '#6b4226', beard: 'long', hat: 'crown', cap: '#f0b429', top: 'robe', shirt: '#b8262e', accent: '#f0b429', bottom: 'pants', pants: '#3a2a1a' }),
    D('drottning', $t('DROTTNING'), [['bottom-gown', { shirt: '#7a3ad1', pants2: '#f0b429' }], ['hat-tiara', {}]], { style: 'bun', hair: '#1d1714', bottom: 'gown', shirt: '#7a3ad1', pants2: '#f0b429', hat: 'tiara', build: 4 }),
    D('drake', $t('DRAKE'), [['hat-dinobeanie', { cap: '#d9433b' }], ['top-hoodie', { shirt: '#d9433b' }], ['bottom-joggers', { pants: '#a8262e' }]], { style: 'short', hair: '#1d1714', hat: 'dinoBeanie', cap: '#d9433b', top: 'hoodie', shirt: '#d9433b', bottom: 'joggers', pants: '#a8262e' }),
    D('grodprins', $t('GRODPRINS'), [['hat-frogbeanie', { cap: '#46a35a' }], ['top-waistcoat', { shirt: '#2f8f46', accent: '#f0b429' }], ['bottom-pants', { pants: '#2d3a5c' }]], { style: 'side', hair: '#3b2619', hat: 'frogBeanie', cap: '#46a35a', top: 'waistcoat', shirt: '#2f8f46', accent: '#f0b429', bottom: 'pants', pants: '#2d3a5c' }),
  ] },
  aventyr: { namn: $t('ÄVENTYR'), drakter: [
  { id: 'astronaut', namn: $t('ASTRONAUT'), parts: [['top-astronaut', { shirt: '#f4f1ea', accent: '#d9433b' }], ['bottom-joggers', { pants: '#e4e6ee' }], ['bag-jetpack', {}, true]],
    look: doll({ style: 'short', hair: '#1d1714', top: 'astronaut', shirt: '#f4f1ea', accent: '#d9433b', bottom: 'joggers', pants: '#e4e6ee', bag: 'jetpack' }) },
  { id: 'viking', namn: $t('VIKING'), parts: [['hat-viking', { cap: '#9aa0aa' }], ['top-armor', { shirt: '#8a5a33', accent: '#f0b429' }], ['bottom-joggers', { pants: '#5a3a20' }]],
    look: doll({ style: 'long', hair: '#d0702a', beard: 'long', hat: 'viking', cap: '#9aa0aa', top: 'armor', shirt: '#8a5a33', accent: '#f0b429', bottom: 'joggers', pants: '#5a3a20' }) },
  { id: 'cowboy', namn: $t('COWBOY'), parts: [['hat-cowboy', { cap: '#8a5a33' }], ['top-western', { shirt: '#5f7f99', accent: '#e8e3d6' }], ['bottom-jeans', {}]],
    look: doll({ style: 'short', hair: '#6b4226', hat: 'cowboy', cap: '#8a5a33', top: 'western', shirt: '#5f7f99', accent: '#e8e3d6', bottom: 'jeans', pants: '#3f5f8f' }) },
    D('brandman', $t('BRANDMAN'), [['top-firefighter', { shirt: '#2b2b30' }], ['hat-hardhat', { cap: '#d9433b' }]], { style: 'short', hair: '#6b4226', top: 'firefighter', shirt: '#2b2b30', hat: 'hardhat', cap: '#d9433b', bottom: 'pants', pants: '#2b2b30' }),
    D('pilot', $t('PILOT'), [['top-pilot', { shirt: '#f4f1ea' }], ['hat-captain', {}]], { style: 'short', hair: '#1d1714', top: 'pilot', shirt: '#f4f1ea', hat: 'captain', bottom: 'suitPants', pants: '#2d3a5c' }),
    D('sjoman', $t('SJÖMAN'), [['top-sailor', { shirt: '#f4f1ea', accent: '#2d3a5c' }], ['hat-sailor', {}]], { style: 'short', hair: '#ecd489', top: 'sailor', shirt: '#f4f1ea', accent: '#2d3a5c', hat: 'sailor', bottom: 'pants', pants: '#f4f1ea' }),
    D('detektiv', $t('DETEKTIV'), [['top-trench', { shirt: '#c8a878', accent: '#f4f1ea' }], ['hat-fedora', { cap: '#4a3a2e' }], ['glasses-monocle', {}, true]], { style: 'side', hair: '#3b2619', top: 'trench', shirt: '#c8a878', accent: '#f4f1ea', hat: 'fedora', cap: '#4a3a2e', glasses: 'monocle', bottom: 'pants', pants: '#4a3a2e' }),
    D('kock', $t('KOCK'), [['top-chef', { shirt: '#f4f1ea', accent: '#26242c' }], ['hat-chef', {}]], { style: 'short', hair: '#c8642a', top: 'chef', shirt: '#f4f1ea', accent: '#26242c', hat: 'chef', bottom: 'pants', pants: '#26242c' }),
  ] },
  jul: { namn: $t('JUL'), drakter: [
    D('tomte', $t('TOMTE'), [['hat-santa', { cap: '#c9323a' }], ['top-santa', { shirt: '#c9323a' }], ['bottom-pants', { pants: '#c9323a' }]], { style: 'short', hair: '#f4f1ea', beard: 'long', hat: 'santa', cap: '#c9323a', top: 'santa', shirt: '#c9323a', bottom: 'pants', pants: '#c9323a' }),
    D('nisse', $t('TOMTENISSE'), [['hat-santa', { cap: '#c9323a' }], ['top-nordic', { shirt: '#c9323a', accent: '#f4f1ea' }], ['bottom-joggers', { pants: '#5f6670' }]], { style: 'messy', hair: '#ecd489', hat: 'santa', cap: '#c9323a', top: 'nordic', shirt: '#c9323a', accent: '#f4f1ea', bottom: 'joggers', pants: '#5f6670', blush: true }),
    D('julalv', $t('JULALV'), [['hat-santa', { cap: '#2f8f46' }], ['top-tunic', { shirt: '#2f8f46', accent: '#c9323a' }], ['bottom-leggings', { pants: '#c9323a' }]], { style: 'long', hair: '#c8642a', hat: 'santa', cap: '#2f8f46', top: 'tunic', shirt: '#2f8f46', accent: '#c9323a', bottom: 'leggings', pants: '#c9323a', blush: true, build: 4 }),
    D('pepparkaka', $t('PEPPARKAKA'), [['top-cardigan-dots', { shirt: '#a8642a', accent: '#f4f1ea', print2: '#f4f1ea' }], ['bottom-joggers', { pants: '#a8642a' }]], { style: 'short', hair: '#6b4226', top: 'cardigan', topPrint: 'dots', shirt: '#a8642a', accent: '#f4f1ea', print2: '#f4f1ea', bottom: 'joggers', pants: '#a8642a', blush: true }),
    D('ren', $t('REN'), [['hat-catears', { cap: '#7a5230' }], ['top-hoodie', { shirt: '#a8743e' }], ['bottom-joggers', { pants: '#7a5230' }]], { style: 'short', hair: '#6b4226', hat: 'catEars', cap: '#7a5230', top: 'hoodie', shirt: '#a8743e', bottom: 'joggers', pants: '#7a5230', blush: true }),
    D('lucia', $t('LUCIA'), [['top-lucia', { shirt: '#f4f1ea', accent: '#c9323a' }], ['bottom-lucia', { shirt: '#f6f3ec', pants2: '#c9323a' }]], { style: 'long', hair: '#ecd489', top: 'lucia', shirt: '#f4f1ea', accent: '#c9323a', bottom: 'lucia', pants2: '#c9323a', build: 4 }),
    D('snogubbe', $t('SNÖGUBBE'), [['hat-tophat', {}], ['top-puffer', { shirt: '#f4f6fa' }], ['bottom-snowsuit', { pants: '#f4f6fa' }]], { style: 'short', hair: '#1d1714', hat: 'tophat', top: 'puffer', shirt: '#f4f6fa', bottom: 'snowsuit', pants: '#f4f6fa' }),
    D('isprinsessa', $t('ISPRINSESSA'), [['bottom-gown', { shirt: '#a8d8f0', pants2: '#f4f6fa' }], ['hat-tiara', {}]], { style: 'long', hair: '#f4f1ea', bottom: 'gown', shirt: '#a8d8f0', pants2: '#f4f6fa', hat: 'tiara', blush: true, build: 4 }),
  ] },
};
const ROTERA = ['djur', 'sagor', 'aventyr'];
const veckaAv = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dag = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dag); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); };
let temaTvang = null;   // (tools/maskerad-test.mjs: setTema)
export function temaNu(d = new Date()) {
  if (temaTvang && TEMAN[temaTvang]) return temaTvang;
  if (d.getMonth() === 11 || (d.getMonth() === 10 && d.getDate() >= 25)) return 'jul';
  return ROTERA[veckaAv(d) % ROTERA.length];
}
export function setTema(id) { temaTvang = id && TEMAN[id] ? id : null; }
export const temaLista = () => Object.keys(TEMAN);
export const temaDrakter = (id) => (TEMAN[id]?.drakter || []).map((d) => ({ id: d.id, parts: d.parts.map(([pid]) => pid) }));
const drakterFor = (tema) => [...BAS, ...TEMAN[tema].drakter.map((d, i) => ({ ...d, x: SLOTS[i][0], y: SLOTS[i][1] }))];
// hattväggen: byster på två hyllor
const HATTAR = [['hat-witch', '#26242c'], ['hat-catears', '#1d1d22'], ['hat-bunnyears', '#f4f1ea'], ['hat-unicorn', '#f2a0b8'],
  ['hat-viking', '#8a5a33'], ['glasses-heromask', null]];
const HILDA = { skin: '#b8d8a0', hair: '#26242c', style: 'long', hat: 'witch', cap: '#26242c', accent: '#46a35a', top: 'robe', shirt: '#4a2a5a', bottom: 'skirt', pants: '#26242c', shoes: '#1c1c1c', glasses: 'round', beard: false, phones: false, bag: null, blush: false, build: 4 };
const HILDA_SAY = [
  $t('Hihihi! Välkommen till Maskeraden! 🎃 Prova en dräkt – du ser dig själv i den direkt.'),
  $t('Har du en dräkt på dig? Tryck på 🎭-knappen så gör den sin grej – spöket skrämmer, fén trollar!'),
  $t('Pumplyktorna tänder du hemma – klicka på pumpan så får den ljus i sig!'),
  $t('Våga öppna spöklådan där borta … om du törs. 👻'),
  $t('Häxhatten är min egen design. Den sitter som gjuten!'),
  $t('Kitteln? Bara lite trolldryck. Smaka inte!'),
];

// ================= bakgrunden =================
let BG = null, BG_TEMA = null;
function paintBg(tema) {
  const P = new Pix(W, H);
  // väggen: mörklila tapet med orange fladdermusmönster
  const BAT = ['#.....#', '##.#.##', '.#####.', '..#.#..'];
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    const k = x % 24;   // tapetvåder: två platta toner, en ljus och en mörk kant mellan våderna
    P.px(x, y, k === 0 ? 0x2c1936 : k === 1 ? 0x44294f : k < 12 ? 0x3a2248 : 0x35203f);
  }
  for (let y = 8; y < 56; y += 16) for (let x = 6; x < W - 8; x += 26) {
    const ox = x + (((y / 16) | 0) % 2 ? 13 : 0);
    BAT.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === '#') P.px(ox + i, y + j, 0xe8762a, 0.22); });
  }
  // bröstpanel och taklist
  for (let x = 0; x < W; x++) for (let y = WALL_Y - 12; y < WALL_Y; y++) P.px(x, y, y === WALL_Y - 12 ? 0xe8762a : y === WALL_Y - 11 ? 0xffa060 : y >= WALL_Y - 2 ? 0x1a1020 : (x % 20 === 0 ? 0x1e1228 : 0x2a1a34));
  P.rect(0, 0, W, 3, 0x1a1020); P.hl(0, 3, W, 0x5a3a6a);
  // spindelnät i taket här och där
  for (const cx of [2, 230, 330, 836]) for (let r = 2; r < 12; r++) { P.px(cx + (cx > 800 ? -r : r), 4, 0xe8ecf0, 0.4); P.px(cx, 4 + r, 0xe8ecf0, 0.4); P.px(cx + (cx > 800 ? -1 : 1) * Math.round(r * 0.7), 4 + Math.round(r * 0.7), 0xe8ecf0, 0.4); }
  // draperier och speglar på väggen (under skyltarna, som ritas efter)
  wallDecor(P);
  // dörren UT
  P.rect(DOOR.x0 - 3, 20, DOOR.x1 - DOOR.x0 + 6, WALL_Y - 20, 0x1a1020);
  for (let y = 22; y < WALL_Y; y++) for (let x = DOOR.x0; x < DOOR.x1; x++) P.px(x, y, mix(0x6a3a22, 0x4a2a16, ((x - DOOR.x0) % 8 === 0 ? 0.6 : 0) + hash(x >> 2, y, 3) * 0.2));
  P.vl(DOOR.x0 + 16, 22, WALL_Y - 22, 0x2a1a10);
  P.rect(DOOR.x0 + 6, 26, 20, 9, 0x1d2b1f); text(P, SMALL, $t('UT'), DOOR.x0 + 12, 28, 0x6fe08a);
  P.px(DOOR.x0 + 13, 48, 0xe8b830); P.px(DOOR.x0 + 18, 48, 0xe8b830);
  // skyltarna
  bigSign(P, $t('DRÄKTER'), 200, 4, 0x1e1228, 0xe8762a, 0xffb060);
  bigSign(P, $t('KASSA'), DESK.x + DESK.w / 2, 4, 0x1e1228, 0x8af08a, 0xc8ffc8);
  bigSign(P, $t`VECKANS TEMA: ${TEMAN[tema].namn}`, (NYA.x0 + NYA.x1) / 2, 4, 0x1e1228, tema === 'jul' ? 0x46c85a : 0xf07ab8, tema === 'jul' ? 0xc8ffc8 : 0xffc0e0);
  bigSign(P, $t('PUMPOR + PYNT'), 730, 4, 0x1e1228, 0xe8762a, 0xffb060);
  // hattväggen: två hyllor
  const hw = HATWALL;
  P.rect(hw.x, hw.y + 8, hw.w, 34, 0x24142e); P.box(hw.x, hw.y + 8, hw.w, 34, 0xe8762a);
  const ml = $t('MASKER + HATTAR'), mw = textW(SMALL, ml) + 8; P.rect(hw.x + hw.w / 2 - mw / 2, hw.y + 2, mw, 9, 0x17151a); text(P, SMALL, ml, hw.x + hw.w / 2 - mw / 2 + 4, hw.y + 4, 0xffb060);
  { const sy = hw.y + 40; P.rect(hw.x + 1, sy, hw.w - 2, 2, 0xc89a60); P.hl(hw.x + 1, sy, hw.w - 2, 0xe8c080); P.hl(hw.x + 1, sy + 2, hw.w - 2, 0x5a3a20); }
  // provhytten
  const f = FITTING;
  P.rect(f.x, 18, f.w, WALL_Y - 18, 0x1a1020); P.rect(f.x + 2, 22, f.w - 4, WALL_Y - 22, 0x2a1a34);
  for (let y = 23; y < WALL_Y - 1; y++) for (let x = f.x + 3; x < f.x + f.w - 3; x++) { const k = (x - f.x) % 4; P.px(x, y, k === 0 ? 0x4a1a5a : k === 1 ? 0x8a3a9a : 0x6a2a7a); }
  P.hl(f.x + 2, 22, f.w - 4, 0xc8ccd6);
  const pl = $t('PROVHYTT'), plw = textW(SMALL, pl) + 6; P.rect(f.x + f.w / 2 - plw / 2, 12, plw, 9, 0x17151a); text(P, SMALL, pl, f.x + f.w / 2 - plw / 2 + 3, 14, 0xffb060);
  // golvet: gamla plankor med ådring och kvistar, en ramp per planka (ljus kant, grundton,
  // ådring, mörk fog), en mönstrad löpare och dimma längs väggen (dimman rör sig levande)
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) P.px(x, y, floorPlank(x, y));
  runner(P, 60, 128, 760, 14);
  for (let i = 0; i < 5; i++) P.darken(0, WALL_Y + i, W, 1, 0.75 + i * 0.05);
  // ljuspölar från takets lampor (lila och orange)
  for (const x of [120, 200, 372, 540, 680, 770]) P.ell(x, 150, 40, 14, x === 372 ? 0x8af08a : 0xffb060, 0.12, 4);
  P.box(0, 0, W, H, 0x0e0d12);
  return P.flush();
}
// ---------- golvet: plankor med ådring ----------
const FL = 0x4a3040;
function floorPlank(x, y) {
  const ph = 7, L = 40, row = ((y - WALL_Y) / ph) | 0, yy = (y - WALL_Y) % ph;
  const off = (hash(row, 1, 7) * L) | 0, px = x + off, pi = (px / L) | 0, pin = px % L;
  const base = mul(FL, [0.9, 0.96, 1, 1.06][(hash(pi, row, 9) * 4) | 0]);
  if (yy === ph - 1) return mul(FL, 0.6);                       // fogen
  if (pin === 0) return mul(FL, 0.68);                          // skarven
  if (yy === 0 || pin === 1) return mix(base, 0xc8a0c0, 0.16);  // ljus kant uppe/vänster
  let c = yy === ph - 2 || pin === L - 1 ? mul(base, 0.9) : base;   // mörkare nederkant
  const s = hash(pi, row, 13);
  const gy = 3 + Math.round(Math.sin(pin * 0.21 + s * 6.3) * 1.3);  // vågig ådring genom plankan
  if (yy === gy) c = mul(base, 0.84);
  else if (s > 0.5 && pin > 8 + s * 10 && pin < 22 + s * 10 && yy === (gy > 3 ? 2 : 4)) c = mul(base, 0.9);
  if (hash(pi, row, 17) > 0.72) {                                // kvist
    const kx = 6 + ((hash(pi, row, 19) * 26) | 0), d = Math.abs(pin - kx - 0.5);
    if (yy === 3 && d < 1) c = mul(FL, 0.62);
    else if (yy >= 2 && yy <= 4 && d < 2.6) c = mul(base, 0.8);
  }
  return c;
}
// ---------- löparen: bård, ruter och fransar ----------
function runner(P, x0, y0, w, h) {
  const ROWS = [0x5a1810, 0xe8a040, 0xc85a1a, 0x6a1a12, null, null, null, null, null, null, 0x6a1a12, 0xb04e16, 0xb87a28, 0x5a1810];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = ROWS[j];
    if (c === null) {
      const lx = i % 12, d = Math.abs(lx - 5.5) + Math.abs(j - 6.5);
      c = d <= 1 ? 0xe8a040 : d <= 3 ? 0xb8462a : (lx === 0 && (j === 6 || j === 7)) ? 0x6a1a12 : 0x8a2a1a;
      if (j === 4 && c === 0x8a2a1a) c = 0x9a3420;                // ljusare överkant i fältet
    }
    if (i === 0 || i === w - 1) c = 0x5a1810;
    P.px(x0 + i, y0 + j, c);
  }
  for (let j = 1; j < h - 1; j += 2) { P.hl(x0 - 2, y0 + j, 2, 0xe8d8b8); P.hl(x0 + w, y0 + j, 2, 0xb8a888); }
  P.darken(x0 + 1, y0 + h, w, 1, 0.75);
}
// ---------- väggen: draperier och speglar ----------
const DRAPE = [0x4e1028, 0x721a38, 0x942446, 0xbc3a5c];   // mörk, mellan, grund, ljus
const GOLD = [0x8a6420, 0xc89a3a, 0xf0d070];
const RIM = 0x1e1026;                                        // kontur: en mörkare ton av tapeten
function curtain(P, x0, y0, w, h, side, tieY) {
  const FOLD = [3, 2, 2, 1, 0, 1];
  for (let y = y0; y < y0 + h; y++) {
    const t = y < tieY ? (y - y0) / (tieY - y0) : 1 - (y - tieY) / (y0 + h - tieY) * 0.7;
    const ww = Math.max(3, Math.round(w * (1 - 0.5 * t)));
    for (let i = 0; i < ww; i++) {
      let c = DRAPE[FOLD[Math.floor(i / ww * w) % 6]];
      if (i === ww - 1) c = RIM; else if (i === ww - 2) c = DRAPE[0];
      if (y === y0 + h - 1) c = GOLD[1];
      P.px(side < 0 ? x0 + i : x0 + w - 1 - i, y, c);
    }
  }
  // gulddraperistång om midjan och en tofs
  const ww = Math.round(w * 0.5), tx = side < 0 ? x0 : x0 + w - ww;
  P.hl(tx, tieY, ww, GOLD[2]); P.hl(tx, tieY + 1, ww, GOLD[0]);
  const fx = side < 0 ? x0 + ww - 1 : x0 + w - ww;
  P.vl(fx, tieY + 2, 2, GOLD[1]); P.rect(fx - 1, tieY + 4, 3, 3, GOLD[1]); P.px(fx - 1, tieY + 4, GOLD[2]); P.hl(fx - 1, tieY + 7, 3, GOLD[0]);
}
function valance(P, x0, x1, y0) {
  for (let x = x0; x < x1; x++) {
    const lx = (x - x0) % 12, dep = Math.round(Math.sqrt(Math.max(0, 1 - ((lx - 5.5) / 6.2) ** 2)) * 4);
    P.px(x, y0, RIM); P.px(x, y0 + 1, DRAPE[3]);
    for (let y = y0 + 2; y < y0 + 5 + dep; y++) P.px(x, y, lx === 0 ? DRAPE[0] : lx < 3 ? DRAPE[3] : lx > 9 ? DRAPE[1] : DRAPE[2]);
    P.px(x, y0 + 5 + dep, GOLD[1]);
    if (x % 2 === 0) P.px(x, y0 + 6 + dep, GOLD[0]);
  }
}
// oval spegel i guldram; glaset speglar det lila rummet med två ljusa blänk
function mirror(P, cx, cy, rx, ry, cracked = false) {
  for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
    const ox = (x + 0.5 - cx), oy = (y + 0.5 - cy);
    const dOut = Math.hypot(ox / (rx + 3), oy / (ry + 3)), dIn = Math.hypot(ox / rx, oy / ry);
    if (dOut > 1) continue;
    if (dOut > 0.9) { P.px(x, y, RIM); continue; }
    if (dIn > 1) { const v = -(ox / rx + oy / ry); P.px(x, y, v > 0.5 ? GOLD[2] : v < -0.5 ? GOLD[0] : GOLD[1]); continue; }
    const s = ox + oy * 0.6;
    let c = 0x5e4e80;
    if (s > -rx * 0.55 && s < -rx * 0.2) c = 0x8a7aac;
    else if (s > -rx * 0.05 && s < rx * 0.08) c = 0xc0b4dc;
    else if (dIn > 0.82 && ox + oy > 0) c = 0x463a66;
    P.px(x, y, c);
  }
  // krön överst
  stampP(P, ['..#..', '.###.', '##.##'], cx - 2, cy - ry - 5, GOLD[1]); P.px(cx, cy - ry - 5, GOLD[2]);
  if (cracked) {
    const pts = [[cx - 3, cy - ry + 3], [cx, cy - 3], [cx - 2, cy + 1], [cx + 3, cy + ry - 4]];
    for (let i = 0; i < pts.length - 1; i++) { P.line(pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], 0x2e2446); P.line(...pts[i], ...pts[i + 1], 0xe0d8f4); }
    P.line(cx, cy - 3, cx + 4, cy - 5, 0xe0d8f4);
  }
}
// stående spegel med valv och två fötter
function tallMirror(P, x0, y0, w, h) {
  const cx = x0 + w / 2, r = w / 2;
  const inside = (x, y, k) => x >= x0 + k && x < x0 + w - k && y >= y0 + k && y < y0 + h - k && (y >= y0 + r || Math.hypot(x + 0.5 - cx, y + 0.5 - (y0 + r)) <= r - k);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (!inside(x, y, 0)) continue;
    if (!inside(x, y, 1)) { P.px(x, y, RIM); continue; }
    if (!inside(x, y, 4)) { const v = -((x - cx) / r + (y - (y0 + h / 2)) / (h / 2)); P.px(x, y, v > 0.45 ? GOLD[2] : v < -0.45 ? GOLD[0] : GOLD[1]); continue; }
    const s = (x - cx) + (y - y0) * 0.4;
    let c = 0x5e4e80;
    if (s > -4 && s < 1) c = 0x8a7aac; else if (s > 4 && s < 6) c = 0xc0b4dc;
    else if (!inside(x, y, 6) && (x > cx || y > y0 + h - 8)) c = 0x463a66;
    P.px(x, y, c);
  }
  stampP(P, ['..#..', '.###.', '##.##'], Math.round(cx) - 3, y0 - 3, GOLD[1]);
  for (const fx of [x0 + 3, x0 + w - 6]) { P.rect(fx, y0 + h, 3, 2, GOLD[0]); P.hl(fx, y0 + h, 3, GOLD[1]); }
}
function stampP(P, rows, x, y, c) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') P.px(x + i, y + j, c); }); }
function wallDecor(P) {
  // dörren UT inramad av draperier
  valance(P, 4, 64, 12);
  curtain(P, 4, 13, 10, WALL_Y - 15, -1, 42);
  curtain(P, 54, 13, 8, WALL_Y - 15, 1, 42);
  // provspegeln vid provhytten och en liten oval mellan provhytten och kassan
  tallMirror(P, 234, 20, 32, 48);
  mirror(P, 326, 40, 6, 11);
  // VECKANS TEMA: scen med kappa, två draperier och tre speglar
  valance(P, NYA.x0, NYA.x1, 19);
  curtain(P, NYA.x0, 20, 20, WALL_Y - 22, -1, 46);
  curtain(P, NYA.x1 - 20, 20, 20, WALL_Y - 22, 1, 46);
  mirror(P, 492, 42, 9, 13); mirror(P, 540, 42, 12, 16); mirror(P, 588, 42, 9, 13);
  // en sprucken spökspegel bland pyntet
  mirror(P, 748, 40, 10, 14, true);
}
function bigSign(P, lbl, cx, y, board, trim, neon) {
  const tw = textW(BIG, lbl), w = tw + 16, x0 = Math.round(cx - w / 2), h = 13;
  P.ell(cx, y + h / 2, w * 0.7, h, trim, 0.15, 4);
  P.rect(x0, y, w, h, board); P.box(x0, y, w, h, trim);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(P, BIG, lbl, x0 + 8 + dx, y + 3 + dy, trim, 0.35);
  text(P, BIG, lbl, x0 + 8, y + 3, neon);
}

// ================= scenen =================
export function makeShopMaskerad(A) {
  const g = A.game;
  const tema = temaNu(), DRAKTER = drakterFor(tema);
  if (!BG || BG_TEMA !== tema) { BG = paintBg(tema); BG_TEMA = tema; }
  const nasta = temaNu(new Date(Date.now() + 7 * 864e5));
  const SAY = [HILDA_SAY[0], nasta === tema ? $t`Veckans tema är ${TEMAN[tema].namn} – titta efter kassan! Det står kvar hela december.` : $t`Veckans tema är ${TEMAN[tema].namn} – titta efter kassan! Nästa vecka kommer ${TEMAN[nasta].namn}.`, ...HILDA_SAY.slice(1)];
  let VW = 384;
  const syncView = () => { VW = Math.max(384, Math.min(A.W || 384, W)); };
  const walker = createWalker({ W, H, left: 6, right: W - 6, top: WALL_Y + 6, bottom: H - 4, spawn: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 12] });
  walker.speed = 72;
  const dims = (p) => { const f = FRAMES[p.k + (katalogOf(p.k)?.anim ? (p.v | 0) * katalogOf(p.k).anim : p.v)] || FRAMES[p.k + '0'] || [0, 0, 16, 16]; return { w: f[2], h: f[3] }; };
  walker.setObstacles([
    ...DRAKTER.map((d) => [d.x - 12, d.y - 6, d.x + 12, d.y + 4]),
    [DESK.x, DESK.y, DESK.x + DESK.w, DESK.y + DESK.h],
    [KITTEL.x - 14, KITTEL.y - 8, KITTEL.x + 14, KITTEL.y + 2],
    [KISTA.x - 12, KISTA.y - 8, KISTA.x + 12, KISTA.y + 1],
    ...PYNT.filter((p) => !p.wall).map((p) => { const d = dims(p); return [p.x - 1, p.y - 6, p.x + d.w + 1, p.y + 1]; }),
  ]);
  walker.snapFree();
  let t = 0, hover = null, hoverT = 0, lockedCam = null, sayIdx = 0, greeted = false, kista = 0;
  const talk = createSpeech();
  const hSay = (s, secs = 4) => talk.say(s, () => ({ x: DESK.x + 40, y: DESK.y - 30 }), secs, { voice: HILDA });
  const camTarget = () => lockedCam ?? Math.max(0, Math.min(W - VW, walker.px - VW / 2));
  syncView();
  const cam = { x: camTarget() };

  const hatX = (i) => HATWALL.x + 14 + i * 26, hatY = () => HATWALL.y + 40;
  const kitOf = (d) => ({
    title: $t`${d.namn[0] + d.namn.slice(1).toLowerCase()}dräkt`, where: $t('Maskeradbutiken · dräkterna'), dept: 'halloween', icon: '🎭',
    parts: d.parts.map(([id, colors, optional]) => ({ id, colors, optional: !!optional, label: itemById(id)?.name?.replace(/­/g, '') + (optional ? ` (${$t('om du vill')})` : '') })),
    newLabel: $t('I dräkten'), wearLabel: $t('🎭 Ta på mig dräkten'),
    allOwnedText: $t('✓ Hela dräkten är din – ta på dig den!'), someOwnedText: $t('✓ Det du har tar du på dig – eller kryssa i resten.'),
    note: $t('Dräkten följer med hem i garderoben – färgerna kan du byta där.'),
  });
  const spots = () => [
    { id: 'dorr', r: [DOOR.x0, 20, DOOR.x1, WALL_Y + 6], go: [(DOOR.x0 + DOOR.x1) / 2, WALL_Y + 10], label: $t('UT'), act: () => { play('door'); A.go('city'); } },
    ...DRAKTER.map((d) => ({ id: 'drakt-' + d.id, drakt: d, r: [d.x - 12, d.y - 40, d.x + 12, d.y + 14], go: [d.x + 20, d.y + 2], label: $t`${d.namn} · DRÄKT`, act: () => { play('click'); openKit(A, kitOf(d)); } })),
    ...HATTAR.map(([id, cap], i) => ({ id: 'hatt-' + id, hatt: i, r: [hatX(i) - 12, hatY(i) - 24, hatX(i) + 12, hatY(i) + 2], go: [hatX(i), WALL_Y + 12], label: (itemById(id)?.name || id).replace(/­/g, '').toUpperCase(), act: () => { play('click'); openBuy(A, itemById(id), { dept: 'halloween', colors: cap ? { cap } : {}, fromDoll: true }); } })),
    { id: 'provhytt', r: [FITTING.x, 18, FITTING.x + FITTING.w, WALL_Y], go: [FITTING.x + FITTING.w / 2, WALL_Y + 12], label: $t('PROVHYTTEN'), act: () => talk.say($t('🪞 Klicka på en dräkt så ser du dig själv i den innan du köper!'), () => ({ x: walker.px, y: walker.py - 44 }), 3, { self: true }) },
    { id: 'hilda', r: [DESK.x, DESK.y - 34, DESK.x + DESK.w, DESK.y + DESK.h], go: [DESK.x + DESK.w / 2, DESK.y + DESK.h + 10], label: $t('HÄXAN HILDA'), act: () => hSay(SAY[sayIdx++ % SAY.length]) },
    { id: 'kittel', r: [KITTEL.x - 16, KITTEL.y - 22, KITTEL.x + 16, KITTEL.y + 2], go: [KITTEL.x, KITTEL.y + 12], label: $t('TROLLDRYCK'), act: () => { play('slide'); hSay($t('Rör inte min trolldryck! … Nåja, lukta får du. 🧪'), 3); } },
    { id: 'kista', r: [KISTA.x - 12, KISTA.y - 16, KISTA.x + 12, KISTA.y + 1], go: [KISTA.x, KISTA.y + 10], label: $t('SPÖKLÅDAN'), act: () => { if (kista > 0) return; kista = 2.4; play('fel'); talk.say($t('BUUU! 👻'), () => ({ x: KISTA.x, y: KISTA.y - 40 }), 1.6); setTimeout(() => toast($t('😱 Spöket skrämde dig! Spökdräkten hänger bland dräkterna – med den kan DU skrämmas (🎭-knappen).'), 'good'), 600); } },
    ...PYNT.map((p) => { const d = dims(p); return { id: `pynt-${p.k}${p.v}`, pynt: p, r: [p.x - 1, p.y - d.h - 1, p.x + d.w + 1, p.y + 1], go: p.wall ? [p.x + d.w / 2, WALL_Y + 12] : [p.x + d.w / 2, p.y + 10], label: (katalogOf(p.k)?.name || p.k).toUpperCase(), act: () => { play('click'); openFurnBuy(A, p.k); } }; }),
  ];
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);
  const focusSpot = () => {
    const h = hover && t - hoverT < 4 && spotAt(hover.x, hover.y);
    if (h) return h;
    if (walker.path.length) return null;
    return spots().find((s) => s.id !== 'dorr' && Math.abs(walker.px - s.go[0]) < 7 && Math.abs(walker.py - s.go[1]) < 7) || null;
  };

  // ---------- ritning ----------
  function drawDrakt(ctx, d, on) {
    if (on) { ctx.fillStyle = 'rgba(255,190,90,.35)'; ctx.fillRect(d.x - 14, d.y - 44, 28, 50); }
    // podiet: svart med orange kant
    ctx.fillStyle = '#1a1020'; ctx.fillRect(d.x - 11, d.y - 2, 22, 6); ctx.fillStyle = '#e8762a'; ctx.fillRect(d.x - 11, d.y - 2, 22, 1); ctx.fillStyle = '#3a2448'; ctx.fillRect(d.x - 11, d.y + 3, 22, 1);
    drawPerson(ctx, d.x, d.y, d.look, 'down', 0);
    const need = d.parts.filter(([, , opt]) => !opt), all = need.every(([id]) => owns(g, itemById(id))), sum = need.reduce((a, [id]) => a + (owns(g, itemById(id)) ? 0 : priceOf(g, itemById(id))), 0);
    plate(ctx, d.x, d.y + 6, d.namn, all ? $t('DIN!') : $t`${sum} KR`, all, on);
  }
  function drawPynt(ctx, p, on) {
    const a = furnArt(p.k === 'pumplykta' ? 'pumplyktaL' : p.k, p.v);
    if (!a) return;
    if (on) { ctx.fillStyle = 'rgba(255,190,90,.4)'; ctx.fillRect(p.x - 2, p.y - a.sh - 2, a.sw + 4, a.sh + 4); }
    if (!p.wall) { ctx.fillStyle = 'rgba(10,6,14,0.3)'; ctx.fillRect(p.x + 1, p.y - 1, a.sw - 2, 2); }
    if (p.k === 'pumplykta') halo(ctx, p.x + a.sw / 2, p.y - a.sh / 2, 14, 8, '#ffb040', 0.12 * (0.8 + 0.2 * Math.sin(t * 9 + p.x)));
    if (p.k === 'haxkittel') halo(ctx, p.x + a.sw / 2, p.y - a.sh, 12, 5, '#8af08a', 0.18);
    drawArt(ctx, a, p.x, p.y - a.sh);
    tag(ctx, p.x + a.sw / 2, p.y + 2, $t`${katalogOf(p.k).price}:-`);
  }
  function drawKittel(ctx) {
    // den stora kitteln: svart gryta på tre ben, grön dryck som bubblar och ånga
    const { x, y } = KITTEL;
    halo(ctx, x, y - 14, 26, 10, '#8af08a', 0.14);
    ctx.fillStyle = '#0e0e14'; for (let j = 0; j < 14; j++) { const w = Math.round(14 * Math.sqrt(1 - ((j - 7) / 8) ** 2)); ctx.fillRect(x - w, y - 16 + j, w * 2, 1); }
    ctx.fillStyle = '#2a2a34'; ctx.fillRect(x - 10, y - 14, 4, 5);
    ctx.fillStyle = '#4a4a58'; ctx.fillRect(x - 14, y - 17, 28, 2);
    ctx.fillStyle = '#46c85a'; ctx.fillRect(x - 12, y - 18, 24, 2);
    for (let k = 0; k < 5; k++) { const u = (t * 0.8 + k / 5) % 1, bx = x - 10 + ((k * 7) % 20); ctx.fillStyle = '#8af08a'; ctx.fillRect(bx, y - 19 - Math.round(u * 3), 2, 2); }
    for (let k = 0; k < 4; k++) { const u = (t * 0.3 + k / 4) % 1; ctx.fillStyle = `rgba(160,240,160,${(0.35 * (1 - u)).toFixed(3)})`; ctx.fillRect(x - 6 + k * 4 + Math.round(Math.sin(t + k) * 2), y - 22 - Math.round(u * 26), 3, 2); }
    ctx.fillStyle = '#0e0e14'; for (const lx of [x - 10, x, x + 9]) ctx.fillRect(lx, y - 2, 2, 4);
  }
  function drawKista(ctx) {
    const { x, y } = KISTA, open = kista > 0;
    ctx.fillStyle = 'rgba(10,6,14,0.3)'; ctx.fillRect(x - 11, y - 1, 22, 2);
    ctx.fillStyle = '#5a3418'; ctx.fillRect(x - 11, y - 12, 22, 12); ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 11, y - 12, 22, 2);
    ctx.fillStyle = '#e8b830'; ctx.fillRect(x - 2, y - 9, 4, 3); ctx.fillStyle = '#2a1a0e'; ctx.fillRect(x - 11, y - 6, 22, 1);
    if (open) {
      // locket uppe och spöket som skjuter upp
      ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 11, y - 20, 22, 3);
      const up = Math.min(1, (2.4 - kista) * 4), gy = y - 12 - Math.round(up * 20);
      ctx.fillStyle = '#f4f6fa'; ctx.fillRect(x - 6, gy, 12, 14); ctx.fillRect(x - 5, gy - 2, 10, 2); ctx.fillRect(x - 9, gy + 3, 3, 4); ctx.fillRect(x + 6, gy + 3, 3, 4);
      ctx.fillStyle = '#1c1820'; ctx.fillRect(x - 3, gy + 3, 2, 3); ctx.fillRect(x + 1, gy + 3, 2, 3); ctx.fillRect(x - 2, gy + 8, 4, 3);
    } else { ctx.fillStyle = '#4a2a10'; ctx.fillRect(x - 11, y - 14, 22, 2); }
  }
  function drawHilda(ctx) {
    drawPerson(ctx, DESK.x + 40, DESK.y + 14, HILDA, 'down', Math.sin(t * 1.7) > 0.93 ? 4 : 0);
    // kassadisken: svart med orange list, en skål godis och ett ljus
    ctx.fillStyle = '#1a1020'; ctx.fillRect(DESK.x, DESK.y + 8, DESK.w, DESK.h - 8);
    ctx.fillStyle = '#e8762a'; ctx.fillRect(DESK.x, DESK.y + 8, DESK.w, 2); ctx.fillStyle = '#3a2448'; ctx.fillRect(DESK.x + 2, DESK.y + 14, DESK.w - 4, DESK.h - 17);
    ctx.fillStyle = '#e8762a'; for (let x = DESK.x + 6; x < DESK.x + DESK.w - 4; x += 10) ctx.fillRect(x, DESK.y + 20, 4, 4);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(DESK.x + 6, DESK.y + 3, 10, 5); ctx.fillStyle = '#d9433b'; ctx.fillRect(DESK.x + 7, DESK.y + 2, 2, 2); ctx.fillStyle = '#ffd23f'; ctx.fillRect(DESK.x + 11, DESK.y + 2, 2, 2);
    ctx.fillStyle = '#f2ead0'; ctx.fillRect(DESK.x + 60, DESK.y + 1, 2, 7); ctx.fillStyle = Math.sin(t * 13) > 0 ? '#ffd23f' : '#ff9d0e'; ctx.fillRect(DESK.x + 60, DESK.y - 1, 2, 2);
  }
  function drawFog(ctx, cx) {
    // låg dimma som driver längs golvet
    for (let k = 0; k < 14; k++) {
      const x = ((k * 61 + t * (6 + (k % 3) * 3)) % (W + 80)) - 40, y = 150 + ((k * 37) % 60);
      if (x < cx - 60 || x > cx + VW + 60) continue;
      ctx.fillStyle = 'rgba(200,190,220,0.07)'; ctx.fillRect(Math.round(x), y, 46, 4); ctx.fillRect(Math.round(x) + 8, y - 2, 30, 2);
    }
  }
  function drawBats(ctx, cx) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.08 + k / 3) % 1, x = Math.round(u * (W + 40)) - 20, y = 12 + k * 6 + Math.round(Math.sin(t * 3 + k) * 3);
      if (x < cx - 10 || x > cx + VW + 10) continue;
      const up = Math.floor(t * 9 + k) % 2;
      ctx.fillStyle = '#120a18'; ctx.fillRect(x + 1, y, 3, 2);
      if (up) { ctx.fillRect(x - 1, y - 1, 2, 1); ctx.fillRect(x + 4, y - 1, 2, 1); } else { ctx.fillRect(x - 1, y + 1, 2, 1); ctx.fillRect(x + 4, y + 1, 2, 1); }
    }
  }
  function label(ctx, s, cx) {
    if (!s) return;
    const txt = s.label, w = textW(SMALL, txt) + 10, x = Math.round(Math.max(cx + 2, Math.min(cx + VW - w - 2, (s.r[0] + s.r[2]) / 2 - w / 2))), y = Math.max(2, s.r[1] - 13);
    ctx.fillStyle = 'rgba(20,12,26,.92)'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = '#e8762a'; ctx.fillRect(x, y + 10, w, 1);
    ctxText(ctx, SMALL, txt, x + 5, y + 3, '#ffd23f');
  }

  return {
    viewMax: { w: W, h: H },
    get worldX() { return walker.px; }, get worldY() { return walker.py; },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt; syncView(); walker.update(dt);
      if (kista > 0) kista = Math.max(0, kista - dt);
      if (!greeted && t > 0.8) { greeted = true; hSay(SAY[0], 5); sayIdx = 1; }
      const k = lockedCam !== null ? 1 : Math.min(1, dt * 6);
      cam.x += (camTarget() - cam.x) * k;
    },
    draw(ctx) {
      syncView();
      const cx = Math.round(cam.x);
      ctx.setTransform(A.pxs, 0, 0, A.pxs, -cx * A.pxs, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(BG, cx, 0, VW, H, cx, 0, VW, H);
      const focus = focusSpot();
      drawBats(ctx, cx);
      // hattväggen
      HATTAR.forEach(([id, cap], i) => {
        const it = itemById(id), x = hatX(i), y = hatY(i), on = focus?.hatt === i;
        if (on) { ctx.fillStyle = 'rgba(255,190,90,.4)'; ctx.fillRect(x - 12, y - 24, 24, 24); }
        bust(ctx, x, y, { ...MANNE, style: 'short', hair: '#3b2619', ...it.look, ...(cap ? { cap } : {}) });
        tag(ctx, x, y + 3, owns(g, it) ? $t('DIN') : $t`${priceOf(g, it)}:-`, owns(g, it));
      });
      for (const p of PYNT) if (p.wall) drawPynt(ctx, p, focus?.pynt === p);
      const list = [...folkDrawables(A, t), selfDrawable(A, walker, t)];
      for (const d of DRAKTER) list.push({ fy: d.y, draw: () => drawDrakt(ctx, d, focus?.drakt === d) });
      for (const p of PYNT) if (!p.wall) list.push({ fy: p.y, draw: () => drawPynt(ctx, p, focus?.pynt === p) });
      list.push({ fy: DESK.y + DESK.h, draw: () => drawHilda(ctx) });
      list.push({ fy: KITTEL.y, draw: () => drawKittel(ctx) });
      list.push({ fy: KISTA.y, draw: () => drawKista(ctx) });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw(ctx));
      drawFog(ctx, cx);
      talk.draw(ctx, { x0: cx, x1: cx + VW });
      label(ctx, focus, cx);
    },
    down(sx, sy) {
      const x = sx + cam.x, y = sy;
      hover = null;
      const s = spotAt(x, y);
      if (s) { walker.walkTo(s.go[0], s.go[1], s.act); return; }
      if (y > WALL_Y) walker.walkTo(x, y);
    },
    move(sx, sy) { hover = { x: sx + cam.x, y: sy }; hoverT = t; },
    exit() { talk.clear(); },
    _debug: {
      tema: () => tema,
      spots: () => spots().map((s) => s.id),
      spot: (id) => {
        const s = spots().find((q) => q.id === id);
        if (!s) return null;
        const x = (s.r[0] + s.r[2]) / 2;
        if (lockedCam === null && (x - cam.x < 8 || x - cam.x > VW - 8)) cam.x = Math.max(0, Math.min(W - VW, x - VW / 2));
        return { x: Math.round(x - cam.x), y: Math.round((s.r[1] + s.r[3]) / 2) };
      },
      act: (id) => { const s = spots().find((q) => q.id === id); if (!s) return false; s.act(); return true; },
      lockCam: (x) => { lockedCam = x === null || x === undefined ? null : Math.max(0, Math.min(W - VW, x)); cam.x = camTarget(); },
      teleport: (x, y) => { walker.px = x; walker.py = y; walker.stop(); walker.snapFree(); cam.x = camTarget(); },
      pos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
      kista: () => kista,
      hilda: () => talk.text?.() ?? null,
    },
  };
}

// ================= små ritningar =================
function plate(ctx, x, y, l1, l2, own, hi) {
  const w = Math.max(textW(SMALL, l1), textW(SMALL, l2)) + 6, h = 15, x0 = Math.round(x - w / 2);
  if (hi) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x0 - 2, y - 2, w + 4, h + 4); }
  ctx.fillStyle = '#17151a'; ctx.fillRect(x0 - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = own ? '#45b964' : '#f6efe0'; ctx.fillRect(x0, y, w, h);
  ctx.fillStyle = '#e8762a'; ctx.fillRect(x0, y, w, 2);
  ctxText(ctx, SMALL, l1, x0 + Math.round((w - textW(SMALL, l1)) / 2), y + 3, own ? '#ffffff' : '#17151a');
  ctxText(ctx, SMALL, l2, x0 + Math.round((w - textW(SMALL, l2)) / 2), y + 9, own ? '#ffffff' : '#7a3a10');
}
function tag(ctx, x, y, lbl, own = false) {
  const w = textW(SMALL, lbl) + 4, x0 = Math.round(x - w / 2);
  ctx.fillStyle = '#17151a'; ctx.fillRect(x0 - 1, y - 1, w + 2, 9);
  ctx.fillStyle = own ? '#45b964' : '#ffb060'; ctx.fillRect(x0, y, w, 7);
  ctxText(ctx, SMALL, lbl, x0 + 2, y + 1, own ? '#ffffff' : '#3a1a08');
}
// byst (huvud + axlar) på en liten fot – för hattarna och maskerna
function bust(ctx, x, base, look) {
  ctx.fillStyle = '#5a5058'; ctx.fillRect(x - 5, base - 2, 11, 2);
  ctx.fillStyle = '#a8a0aa'; ctx.fillRect(x - 1, base - 5, 3, 3);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 12, base - 28, 24, 23); ctx.clip();
  drawPerson(ctx, x, base - 26 + 39, { ...look, skin: '#e9e2ea', top: 'tee', shirt: '#d9d0c8', accent: '#d9d0c8' }, 'down', 0);
  ctx.restore();
}
