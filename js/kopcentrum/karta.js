// 🏬 PIXELGALLERIAN inifrån – måtten som konsten (konst.js) och scenen (js/scenes/kopcentrum.js) delar.
// Gången är 1000 × 216 och kameran följer figuren i sidled. Från vänster: entrén och informationen, KLÄDER, SKOR,
// ljusgården med fontänen, LEKSAKER, ELEKTRONIK, mattorget (tre kök, fyra bord) och PIXELARKADEN.
export const W = 1000, H = 216, WALL_Y = 88;
export const ENTRE = { x0: 14, x1: 58 };
export const INFO = { x0: 80, x1: 126, top: 112, y: 118, fy: 132 };            // informationsdisken (skivan y 112–118, front till 132)
// skyltfönstren: dörröppningen d (x), fönstren på var sida; id = scenens namn i main.js
export const BUTIK = [
  { id: 'klader', x0: 142, x1: 240, d: [180, 204], fy: 88 },
  { id: 'skor', x0: 248, x1: 336, d: [304, 328], fy: 88 },
  { id: 'leksaker', x0: 480, x1: 574, d: [516, 540], fy: 88 },
  { id: 'elektronik', x0: 582, x1: 674, d: [590, 614], fy: 88 },
];
export const GARD = { x0: 344, x1: 472 };                                        // ljusgårdens glasvägg
export const FONTAN = { cx: 408, cy: 148, rx: 42, ry: 14, vagg: 9 };          // kantens mitt; väggen under kanten
export const KOK = [
  { id: 'nudlar', x0: 688, x1: 734 }, { id: 'tacos', x0: 738, x1: 784 }, { id: 'smoothie', x0: 788, x1: 834 },
];
export const DISK = { top: 98, y: 103, fy: 117 };                                // mattorgets diskar
export const BORD = [[708, 154], [764, 154], [820, 154], [736, 194], [792, 194]]; // borden (fot-y), en stol på var sida
export const STOL = 17;                                                          // stolens avstånd från bordets mitt
export const LEDIGA = [[1, 0], [3, 1], [4, 0], [4, 1]];                          // [bord, sida] där man själv kan sitta
export const ARKAD = { x0: 846, x1: 1000 };
export const KLO = { x0: 860, x1: 892, fy: 112 };
export const KITTEL = { x0: 904, x1: 940, fy: 112 };
export const VINST = { x0: 952, x1: 994, top: 104, y: 109, fy: 124 };
export const BANKAR = [{ id: 'bank1', x: 292, y: 186 }, { id: 'bank2', x: 528, y: 186 }];
export const PALMER = [[346, 118], [470, 118], [250, 190], [570, 190], [672, 124]];
