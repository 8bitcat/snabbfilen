// 💰 Plånboken uppe till vänster (apprapporten 17 dec, a5 «Lönen räknas upp»): vad mätarna VISAR för pengar.
// Förut byttes beloppet på en bildruta (250 → 225 kr när man köpte mat). Nu rullar det fram på 0,38 s och plånboken
// studsar till varje gång beloppet ändras. Efter ett pass ligger lönen kvar «i rutan» (hall) tills mynten har flugit
// till plånboken (js/core/lonen.js) – g.money är ändå rätt hela tiden och sparas som förut, det här är bara visningen.
// Testrobotarna (navigator.webdriver utan ?lonen) och «minska rörelse» ser beloppet direkt, som förut.
// Inga importer: läses av main.js (HUD-raden), hud-pix.js (pixelremsan) och lonen.js.
const nu = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
let robot = null, mq = null;
export function animPa() {
  try {
    if (robot === null) robot = !!navigator.webdriver && !new URLSearchParams(location.search).has('lonen');
    if (robot) return false;
    if (!mq) mq = matchMedia('(prefers-reduced-motion: reduce)');
    return !mq.matches;
  } catch { return false; }
}

const RULLA_MS = 380, STUDS_MS = 280;
let hall = 0, hallTill = 0;          // kronor som ännu ligger i lönerutan (och till när, som skydd)
let visat = null, fran = 0, till = 0, t0 = 0;
let studsAt = -1e9, studsNr = 0;

// lönen ligger kvar i rutan (högst ms millisekunder, om något skulle gå snett)
export function hallInne(kr, ms = 10 * 60 * 1000) {
  if (!animPa() || !(kr > 0)) return;
  hall = Math.round(kr); hallTill = nu() + ms;
}
export const hallet = () => (nu() < hallTill ? hall : 0);
// ett mynt har kommit fram: så mycket av lönen syns nu i plånboken
export function slapp(kr) { hall = Math.max(0, hall - Math.round(kr)); if (!hall) hallTill = 0; }
export function slappAllt() { hall = 0; hallTill = 0; }

// Beloppet som mätarna ska visa just nu (anropas varje bildruta)
export function visadePengar(g) {
  const mal = Math.round((g?.money || 0) - hallet());
  if (!animPa()) { visat = mal; till = mal; return mal; }
  if (visat === null) { visat = fran = till = mal; return mal; }
  if (mal !== till) { fran = visat; till = mal; t0 = nu(); studsa(); }
  const k = Math.min(1, (nu() - t0) / RULLA_MS);
  visat = Math.round(fran + (till - fran) * (1 - (1 - k) ** 2));
  return visat;
}
// plånboken studsar till (0 → 1 → 0 på 0,28 s); studsNr ökar för varje ny studs (HUD-raden startar om sin css-animation)
export function studsa() { if (!animPa()) return; studsAt = nu(); studsNr++; }
export function studs() { const k = (nu() - studsAt) / STUDS_MS; return k >= 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }
export const studsRakning = () => studsNr;
