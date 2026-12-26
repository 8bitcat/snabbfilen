// 🛥️ VÄGEN TILL FISKEHAMNEN – det staden behöver för att hitta hem till husbåten (js/city/map.js, js/city/citymap.js,
// js/scenes/city.js och js/main.js har bara korta krokar hit). Hamnen ligger utanför stadskartan: 🏠 Hem och pilen leder
// till hållplatsen vid PIXELTORGET där hamnbussen går, en taxi kör hela vägen fram till landgången.
import { $t } from '../core/i18n.js';

// ser ut som ett hus för kartan, pilen (A.guideTo) och taxin – men står inte i ALL_BUILDINGS (jfr STRANDPLATS)
// hållplatsen: BUS_STOPS 'pixeltorget' (x 610, trottoaren söder om Pixelgatan) – dörrens mitt = platsen där man väntar
export const HAMNPLATS = { id: 'hamnen', district: 'CENTRUM', icon: '⚓', sign: $t('HAMNBUSSEN'), row: 's', x: 610, w: 40, h: 1, d: 1, base: 288, door: { x0: 628, x1: 652, type: 'swing' }, homes: ['husbat'] };
