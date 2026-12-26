// ⚖️ RELATIONERNAS SIFFROR – allt som styr tempot i «Folk i stan» ligger i den här filen (Carl 2026-12-25: «använda
// balans rapports guiden för denna delen så det blir bra»). Reglerna: js/core/folk.js. Mätningen: tools/folk-balans.mjs
// (målen kommer från balansagentens NYTT-SPEL.md). Ändra en siffra → kör mätningen igen.

// de sex stegen: poängen som krävs (0–100). Ett steg man har nått försvinner aldrig.
export const STEG = [0, 10, 25, 45, 70, 90];

// 💬 stunderna: så många har man per speldag. Kursen på Pixelhögskolan (tre delar) höjer för alltid.
export const BANK = [5, 7, 9, 12];
export const BONUS_GLAD = { lycka: 70, hygien: 60, stunder: 1 };   // vaknar man glad och ren får man en till
export const VAKEN_MIN = 6 * 60;      // så länge måste man ha varit vaken för att natten ska fylla på (spelminuter)
export const GODIS_ANTAL = 10;        // 🍬 Kompisgodis: så många i ett köp, varje bit fyller på hela mätaren

// det man kan göra ihop: stunder, kronor, spelminuter, poäng, steget som krävs
// (stor: en sådan per person och speldag; barn: går att göra med barnen i stan – bara som vänner)
export const AKT = {
  prata:   { st: 1, kr: 0,   min: 10,  p: 2,   steg: 0, barn: true },
  present: { st: 1, kr: 0,   min: 5,   p: 1.5, steg: 1, barn: true },
  bank:    { st: 2, kr: 0,   min: 30,  p: 1.5, steg: 2, stor: true, barn: true },
  fika:    { st: 2, kr: 45,  min: 30,  p: 1.5, steg: 2, stor: true, barn: true },
  middag:  { st: 3, kr: 180, min: 90,  p: 2,   steg: 3, stor: true },
  bio:     { st: 3, kr: 160, min: 120, p: 2,   steg: 3, stor: true },
  hemma:   { st: 3, kr: 0,   min: 90,  p: 2,   steg: 4, stor: true },
  klubb:   { st: 4, kr: 80,  min: 120, p: 2.5, steg: 4, stor: true },
};
// ju närmare man är, desto långsammare går det (poängen × talet för steget man står på)
export const TAKT = [1, 1, 0.75, 0.6, 0.5, 0.5];
export const FORSTA_MOTET = 8;        // extra poäng första gången man pratar
export const SVAR = { bra: 0, ok: -0.5, dryg: -3 };   // svaret man väljer när man pratar ändrar poängen så här
export const HUMOR_BONUS = 0.5;       // det personen är på humör för i dag ger lite extra
export const GILLAR_BONUS = 0.5;      // en present personen gillar ger lite extra

// presenterna man kan ge (sort = det personen gillar, js/data/invanare.js)
export const PRESENTER = [
  { id: 'blomma', kr: 25, sort: 'natur' }, { id: 'bulle', kr: 20, sort: 'mat' }, { id: 'bok', kr: 40, sort: 'bok' },
  { id: 'skiva', kr: 45, sort: 'musik' }, { id: 'pussel', kr: 40, sort: 'spel' }, { id: 'gosedjur', kr: 45, sort: 'djur' },
  { id: 'verktyg', kr: 40, sort: 'pyssel' }, { id: 'boll', kr: 35, sort: 'sport' },
];

// 💕 kärleken (bara mellan vuxna, och aldrig beroende på kön)
export const KARLEK = {
  kar: { steg: 3, stunder: 2 },       // «jag tycker om dig»: God vän och två saker man har gjort ihop
  par: { steg: 3, dejter: 2 },        // bli ihop: två dejter efter det
  flytta: { steg: 4 },                // flytta ihop: Nära vän
  gifta: { steg: 5, dagar: 3 },       // gifta sig: Bästa vän och minst tre speldagar som par
};
export const PAR_GLAD = 3;            // lycka på morgonen när partnern bor hos en
