// 🎁 PRESENTER – Carl 2026-10-12: "presenter … notiser på morgonen som säger att man fått en present, så alla loggar
// in och tittar … större presenter".
//   • Två presenter om dagen (Carl 2026-10-13: "få dem att spela morgonen och kvällen"): MORGONPRESENTEN från kl. 6 och
//     KVÄLLSPRESENTEN från kl. 18 (riktig tid). Var sjunde present är en STOR present (tre saker, finare saker).
//     Presenterna väntar i mobilens 🎁 Presenter tills man öppnar dem: missar man en ligger den kvar, men högst tre
//     väntar (inget att "ta igen" i all oändlighet).
//   • Uppackningen: paketet skakar, locket flyger, konfetti – och det man fick visas som en riktig bild (kläderna på
//     ens egen figur, möbeln ur möbelarket, djursaken, maten, pengarna). Kläder kan man ta på direkt.
//   • Innehållet: pengar, mat till kylskåpet, kläder och accessoarer man inte har, möbler till förrådet (Möblera) och –
//     har man djur – saker till djuren. Den stora presenten har en av varje (pengar + plagg + möbel) och dyrare saker.
//   • Appen: notiser kl. 7 ("God morgon! En present väntar") och kl. 19 ("Kvällspresenten är redo") de närmaste dagarna
//     (js/core/notiser.js, setExtraNotiser) – inte för en present man redan har öppnat. Har man inte sagt ja till
//     notiser frågar spelet efter en öppnad present (högst en gång om dagen), och appen visar en rad "Slå på".
//   • Vänskapspresenter (v0.110) hamnar i samma kö (typ 'van').
//   • 🔥 Dagar i rad (v0.170, Carl 2026-11-22: "när man loggat in tre dagar i rad så får man en större presentlåda, och
//     efter 7 dagar en stor låda"): varje dag (från kl. 6) man är inne räknas (en missad dag räddas av frysskyddet, se nedan). Dag 3 i rad
//     ger MELLANLÅDAN (typ 'rad3': pengar + ett plagg, blå låda), dag 7 STORA LÅDAN ('rad7': som den stora presenten
//     + ett kortpaket), och sedan samma mönster (10, 14, 17, 21 …). Lådorna läggs till utöver dagspresenterna, räknas
//     inte som dagspresenter (antal) och begränsas inte av MAX_DAG. Appen visar räknaren och när nästa låda kommer.
//   • 🧊 Frysskydd (apprapporten 17 dec, s3): en missad dag börjar inte längre om – ett frysskydd i veckan räddar
//     sviten (js/core/svit.js). Fler missade dagar än skydd: om på 1. Vid 3, 7, 14 och 30 dagar firas det med konfetti
//     och en pixelpokal (rad.fira väntar tills ingen ruta är öppen).
// Sparas i spelet: g.presenter = { dag, antal, ko, rad: { dagar, senast, frys, frysV, bast, raddad?, fira? } } (game.js). Testerna styr klockan med
// window.__presentNu (ms).
import { $t } from './i18n.js';
import { openModal, closeModal, toast, esc, modalOpen } from './ui.js';
import { play } from './sound.js';
import { saveAvatar } from './avatar.js';
import { WARDROBE, itemById, lookForItem } from '../data/wardrobe.js';
import { FOOD, KATALOG, katalogOf, fmt, receptOf, MAX_MATLADOR } from '../game.js';
import { PET_ITEMS } from '../pets/items.js';
import { petStore } from '../pets/sim.js';
import { HANDELSER } from './notiser.js';   // (dagar med en egen händelse får ingen presentnotis)
import { Pix, mix, mul, hash } from './floor-pix.js';
import { setExtraNotiser, planera, notiserFinns, notiserPa, slaPa, fragaNotiser } from './notiser.js';
import { draKort, draPaket, kortById, laggTill, kortBild, SERIE_PRIS } from './pixelkort.js';   // 🃏 pixelkorten
import { luckaGavor, julKoppla, openJulkalender, julLage } from './julkalender.js';   // 🎄 julkalenderns luckor packas upp här (typ 'jul')
import { svitSteg, frysKvar, nastaFirande, firaSvit } from './svit.js';   // 🧊 sviten som förlåter (apprapporten s3)

const STOR_VAR = 7, MAX_DAG = 3, NY_DAG_KL = 6;
const nu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
// dagens nyckel: datumet (lokal tid) för nu − 6 timmar – en ny dag börjar kl. 6
export function dagNu(t = nu()) {
  const d = new Date(t - NY_DAG_KL * 3600000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// passet: morgon (kl. 6–18) eller kväll (kl. 18–6) → "2026-10-13-m" / "2026-10-13-k" (natten hör till kvällen innan)
export const KVALL_KL = 18;
export function passNu(t = nu()) { const h = new Date(t).getHours(); return `${dagNu(t)}-${h >= NY_DAG_KL && h < KVALL_KL ? 'm' : 'k'}`; }
const P = (G) => {
  if (!G.presenter || typeof G.presenter !== 'object') G.presenter = { dag: '', antal: 0, ko: [] };
  if (!G.presenter.rad || typeof G.presenter.rad !== 'object') G.presenter.rad = { dagar: 0, senast: '' };
  return G.presenter;
};
const dagliga = (G) => P(G).ko.filter((x) => x.typ === 'dag' || x.typ === 'stor').length;
// 🔥 dagar i rad: dag 3 → mellanlådan, dag 7 → stora lådan, sedan var tredje/sjunde i samma mönster (10, 14, 17, 21 …)
const RAD_MELLAN = 3, RAD_STOR = 7;
export const radLada = (d) => (d >= RAD_STOR && d % RAD_STOR === 0 ? 'rad7' : d >= RAD_MELLAN && d % RAD_STOR === RAD_MELLAN ? 'rad3' : null);
// nästa låda efter d dagar: { om: antal dagar till, typ }
export function tillRad(d) { for (let k = 1; k <= RAD_STOR; k++) { const typ = radLada(d + k); if (typ) return { om: k, typ }; } return { om: RAD_STOR, typ: 'rad7' }; }
const pad2 = (v) => String(v).padStart(2, '0');
// var senast dagen före dag? (nycklar 'YYYY-MM-DD', lokal tid)
export function igar(senast, dag) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dag || ''));
  if (!m || !senast) return false;
  const g = new Date(+m[1], +m[2] - 1, +m[3] - 1);
  return senast === `${g.getFullYear()}-${pad2(g.getMonth() + 1)}-${pad2(g.getDate())}`;
}
export const dagarIRad = (G) => P(G).rad.dagar | 0;
// hela dagar mellan två dagsnycklar 'YYYY-MM-DD' (0 om någon saknas eller är trasig)
const ATER_MELLAN = 3, ATER_STOR = 7;
export function dagarMellan(fran, till) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fran || '')), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(till || ''));
  if (!a || !b) return 0;
  return Math.max(0, Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / 864e5));
}
// blir nästa dagspresent stor? (antal öppnade + de som väntar)
const blirStor = (G, extra = 0) => (P(G).antal + dagliga(G) + extra) % STOR_VAR === STOR_VAR - 1;
export const presenterVantar = (A) => (A?.game ? P(A.game).ko.length : 0);
// hur många presenter till nästa stora (1 = nästa är stor)
export const tillStor = (G) => { for (let i = 0; i < STOR_VAR; i++) if (blirStor(G, i)) return i + 1; return STOR_VAR; };

// 🏆 firandet vid 3, 7, 14 och 30 dagar (apprapporten s3): konfetti och en pixelpokal när ingen ruta är öppen –
// annars väntar det tills spelaren själv öppnar 🎁 Presenter
export function svitFirande(n) {
  const m = nastaFirande(n);
  return { dagar: n, text: $t`🔥 ${n} dagar i rad!`, under: m ? $t`Du har varit här varje dag. Nästa pokal vid ${m} dagar.` : $t('Du har varit här varje dag. Alla pokaler är dina!') };
}
function firaNu(G, { tvinga = false } = {}) {
  const r = P(G).rad, n = r.fira | 0;
  if (!n || (!tvinga && modalOpen())) return false;
  delete r.fira; G.save?.();
  play('fanfare'); firaSvit(svitFirande(n));
  try { window.stats8?.h('svit_fira', { plats: 'present', antal: n }); } catch { /* 📊 */ }
  return true;
}

// Kollar om dagens present har kommit (vid start och varje minut). true = en ny present kom nu.
export function presenterKoll(A, { tyst = false } = {}) {
  const G = A?.game;
  if (!G || A.attract) return false;
  const firaNar = () => firaNu(G);
  const p = P(G), idag = passNu();
  if (p.dag === idag) return false;
  // (sparfiler från före 0.116.2 har bara datumet: dagens present = morgonpresenten)
  if (p.dag === dagNu() && idag.endsWith('-m')) { p.dag = idag; G.save(); return false; }
  p.dag = idag;
  // 🔥 dagar i rad: en ny dag räknas första gången man är inne den dagen; dag 3 och 7 (och sedan 10, 14 …) ger en låda
  const dag = dagNu(), r = p.rad;
  let lada = null, ater = 0, frys = 0;
  if (r.senast !== dag) {
    // 💛 välkommen tillbaka (v0.189): borta i minst tre dagar → en mellanlåda, minst sju dagar → en stor låda (en åt gången)
    const borta = dagarMellan(r.senast, dag);
    if (borta >= ATER_MELLAN && !p.ko.some((x) => x.typ === 'ater')) { p.ko.push({ typ: 'ater', dagar: borta, stor: borta >= ATER_STOR }); ater = borta; }
    // 🧊 apprapporten s3: en missad dag nollar inte längre sviten – ett frysskydd per vecka räddar den (js/core/svit.js)
    const st = svitSteg(r, dag);
    if (st?.raddad) { r.raddad = dag; frys = st.raddad; try { window.stats8?.h('svit_frys', { plats: 'present', antal: r.dagar }); } catch { /* 📊 */ } }
    if (st?.firande) r.fira = st.firande;   // (🏆 firas när man är fri: strax, eller när 🎁 Presenter öppnas)
    lada = radLada(r.dagar);
    if (lada) p.ko.push({ typ: lada, dagar: r.dagar });
  }
  if (frys && !tyst) setTimeout(() => { play('ok'); toast($t`🧊 Frysskyddet räddade din svit! Du missade en dag, men du har fortfarande ${r.dagar} dagar i rad.`, 'good'); }, 4000);
  if (r.fira && !tyst) setTimeout(() => firaNar(), lada ? 7000 : 3500);
  if (ater && !tyst) setTimeout(() => { play('box'); toast($t`💛 Välkommen tillbaka! Du har varit borta i ${ater} dagar – en present väntar i mobilen 📱`, 'good'); }, 9000);
  const sagLada = () => { if (lada && !tyst) setTimeout(() => { play('box'); toast(lada === 'rad7' ? $t`🔥 ${r.dagar} dagar i rad – en STOR LÅDA väntar i mobilen 📱` : $t`🔥 ${r.dagar} dagar i rad – en mellanlåda väntar i mobilen 📱`, 'good'); }, lada && dagliga(G) ? 6000 : 2500); };
  if (dagliga(G) >= MAX_DAG) { G.save(); sagLada(); return !!lada || !!ater; }
  const typ = blirStor(G) ? 'stor' : 'dag';
  p.ko.push({ typ });
  G.save();
  if (!tyst) setTimeout(() => { play('ok'); toast(typ === 'stor' ? $t('🎁 En STOR present väntar på dig! Öppna den i mobilen 📱') : $t('🎁 Du har fått en present! Öppna den i mobilen 📱'), 'good'); }, 2500);
  sagLada();
  planera();   // (morgondagens notistext kan ha ändrats)
  return true;
}

// ---------- innehållet ----------
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const runda = (n) => Math.round(n / 10) * 10;
const harDjur = () => { try { return petStore().pets.length > 0; } catch { return false; } };
const djurArter = () => { try { return [...new Set(petStore().pets.map((p) => p.species))]; } catch { return []; } };
function plagg(G, max, min = 0) {
  const ok = WARDROBE.filter((it) => !it.free && !it.butik && !it.gava && !it.group && it.price <= max && it.price >= min && !G.ownsWardrobe(it.id));
  return ok.length ? { slag: 'plagg', id: rnd(ok).id } : null;
}
function mobel(max, min = 0) {
  const ok = KATALOG.filter((k) => !k.shop && k.price <= max && k.price >= min && k.kind !== 'matta');
  if (!ok.length) return null;
  const k = rnd(ok);
  return { slag: 'mobel', k: k.kind, v: Math.floor(Math.random() * Math.max(1, k.vars | 0)) };
}
function djursak(max) {
  const arter = djurArter();
  if (!arter.length) return null;
  const ok = Object.entries(PET_ITEMS).filter(([, it]) => it.pris <= max && it.forArt.some((a) => arter.includes(a)) && it.typ !== 'koppel');
  return ok.length ? { slag: 'djur', k: rnd(ok)[0] } : null;
}
const pengar = (min, max) => ({ slag: 'pengar', n: runda(min + Math.random() * (max - min)) });
const mat = () => { const f = rnd(FOOD.filter((x) => x.id !== 'nudlar')); return { slag: 'mat', id: f.id, n: f.price >= 60 ? 1 : 2 }; };
// 🏆 en pokal (Carl: "du kan också ge dem pokaler att ha hemma") – brons oftast, guld sällan
const pokal = () => ({ slag: 'mobel', k: 'pokal', v: Math.random() < 0.2 ? 0 : Math.random() < 0.5 ? 1 : 2 });
// 🃏 ett kortpaket (tre kort, dragna redan nu så att bilden visar rätt kort) och ett enstaka kort
const kortpaket = () => ({ slag: 'kortpaket', ids: draPaket(3) });
export function rulla(G, typ, x = null) {
  if (typ === 'jul') return luckaGavor(G, x?.lucka | 0);   // 🎄 julkalendern: luckans bestämda julklapp
  if (typ === 'kop') {   // 🛍️ köpt present (kop.js): innehållstypen är fast och står i butiken, bara vilket plagg/vilken möbel slumpas
    const s = x?.storlek;
    if (s === 'stor') return [pengar(1500, 1500), plagg(G, 1200, 200) || kortpaket(), mobel(1500, 300) || pengar(300, 300), kortpaket(), { slag: 'mobel', k: 'pokal', v: 2 }];
    if (s === 'mellan') return [pengar(500, 500), plagg(G, 900, 100) || kortpaket(), kortpaket()];
    return [plagg(G, 900, 150) || mobel(900, 150) || kortpaket()];
  }
  if (typ === 'rad7') return [...rulla(G, 'stor').filter((g) => g.slag !== 'kortpaket'), kortpaket()];   // 🔥 stora lådan: som den stora presenten + ett kortpaket
  if (typ === 'ater') return x?.stor ? [...rulla(G, 'stor').filter((g) => g.slag !== 'kortpaket'), kortpaket()] : [pengar(200, 400), plagg(G, 600, 100) || kortpaket()];   // 💛 välkommen tillbaka
  if (typ === 'rad3') return [pengar(200, 400), plagg(G, 600, 100) || kortpaket()];                       // 🔥 mellanlådan: pengar + ett plagg
  if (typ === 'stor') return [pengar(300, 600), plagg(G, 900, 150) || kortpaket(), Math.random() < 0.35 ? pokal() : mobel(1200, 300) || pengar(200, 300), ...(Math.random() < 0.5 ? [kortpaket()] : [])];
  if (Math.random() < 0.05) return [{ slag: 'mobel', k: 'pokal', v: 2 }];
  if (Math.random() < 0.15) return [{ slag: 'kort', id: draKort() }];
  const slag = rnd(['pengar', 'pengar', 'plagg', 'plagg', 'mat', 'mobel', ...(harDjur() ? ['djur', 'djur'] : [])]);
  const g = slag === 'plagg' ? plagg(G, 250) : slag === 'mobel' ? mobel(400) : slag === 'djur' ? djursak(200) : slag === 'mat' ? mat() : null;
  return [g || pengar(40, 150)];
}
// en gåva som går att ge (tvättar också vänskapspresenternas gåvor)
// 🍱 en matlåda från en vän (js/core/bjuda.js): gåvan är { slag: 'mat', id: <recept-id> } – receptet, eller null
const lada = (g) => (g?.slag === 'mat' && !FOOD.find((f) => f.id === g.id) ? receptOf(g.id) : null);
function giltig(g) {
  if (!g || typeof g !== 'object') return false;
  if (g.slag === 'pengar') return Number.isFinite(+g.n) && +g.n > 0 && +g.n <= 5000;
  if (g.slag === 'plagg') return !!itemById(g.id);
  if (g.slag === 'mobel') return !!katalogOf(g.k);
  if (g.slag === 'djur') return !!PET_ITEMS[g.k];
  if (g.slag === 'mat') return (!!FOOD.find((f) => f.id === g.id) || !!lada(g)) && +g.n > 0 && +g.n <= 10;   // (🍱 eller en matlåda: receptets id)
  if (g.slag === 'kort') return !!kortById(g.id);
  if (g.slag === 'kortpaket') return Array.isArray(g.ids) && g.ids.length > 0 && g.ids.length <= 5 && g.ids.every((id) => kortById(id));
  return false;
}
function ge(A, g) {
  const G = A.game;
  if (g.slag === 'pengar') G.money += Math.round(+g.n);
  else if (g.slag === 'plagg') { if (!G.ownsWardrobe(g.id)) G.wardrobe.push(g.id); }
  else if (g.slag === 'mobel') G.storage.push({ k: g.k, v: g.v | 0 });
  else if (g.slag === 'djur') { try { petStore().buyItem(g.k); } catch { /* ok */ } }
  else if (lada(g)) { G.matlador ||= {}; G.matlador[g.id] = Math.min(MAX_MATLADOR, (G.matlador[g.id] | 0) + (g.n | 0)); }
  else if (g.slag === 'mat') G.fridge[g.id] = (G.fridge[g.id] || 0) + (g.n | 0);
  else if (g.slag === 'kort' || g.slag === 'kortpaket') {
    const klara = laggTill(G, g.slag === 'kort' ? [g.id] : g.ids);
    for (const s of klara) setTimeout(() => toast($t`🃏 Serien ${s.namn} är komplett! Du får ${fmt(SERIE_PRIS)} och en guldpokal.`, 'good'), 1800);
  }
}
function gavaNamn(g) {
  if (g.slag === 'pengar') return fmt(g.n);
  if (g.slag === 'plagg') return String(itemById(g.id)?.name || '').replace(/­/g, '');
  if (g.slag === 'mobel') return katalogOf(g.k)?.name || '';
  if (g.slag === 'djur') return PET_ITEMS[g.k]?.namn || '';
  if (lada(g)) return $t`Matlåda: ${lada(g).name}`;
  if (g.slag === 'mat') return `${g.n > 1 ? g.n + ' × ' : ''}${FOOD.find((f) => f.id === g.id)?.name || ''}`;
  if (g.slag === 'kort') return $t`Pixelkort: ${kortById(g.id)?.namn || ''}`;
  if (g.slag === 'kortpaket') return $t`Kortpaket: ${g.ids.map((id) => kortById(id)?.namn || '').join(', ')}`;
  return '';
}
const gavaVart = (g) => (g.slag === 'kort' || g.slag === 'kortpaket' ? $t('i albumet – appen 🃏 Pixelkort') : g.slag === 'pengar' ? $t('i plånboken') : g.slag === 'plagg' ? $t('i garderoben') : g.slag === 'mobel' ? $t('i förrådet – ställ ut den med 🛋️ Möblera hemma') : g.slag === 'djur' ? $t('hos djuren hemma') : $t('i kylskåpet'));

// ---------- bilderna ----------
// paketet (pixel för pixel): stor = guld med rött band och stjärnor, mellan = blått med silverband och
// stjärnor (🔥 mellanlådan), liten = rött med guldband och prickar
const stilFor = (x) => (x.typ === 'jul' ? (x.lucka === 24 ? 'stor' : 'jul') : x.typ === 'stor' || x.typ === 'rad7' || (x.typ === 'ater' && x.stor) || (x.typ === 'kop' && x.storlek === 'stor') ? 'stor' : x.typ === 'rad3' || x.typ === 'ater' || (x.typ === 'kop' && x.storlek === 'mellan') ? 'mellan' : 'liten');
function paketBild(stil, lock = 0, skak = 0) {
  if (stil === true) stil = 'stor'; else if (!stil) stil = 'liten';
  const W = 64, H = 60, P2 = new Pix(W, H), stor = stil !== 'liten', jul = stil === 'jul', mellan = stil === 'mellan' || jul;   // (🎄 luckans paket: grönt med rött band)
  const bas = jul ? 0x2f9e5a : mellan ? 0x3f8fe0 : stor ? 0xe8b84a : 0xe04848, band = jul ? 0xd8394a : mellan ? 0xeef3f8 : stor ? 0xd8394a : 0xffd23f, bw = mellan ? 42 : stor ? 46 : 38, bh = mellan ? 27 : stor ? 30 : 24;
  const x0 = Math.round((W - bw) / 2 + skak), y0 = H - bh - 2;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {   // lådan
    let c = x < 3 ? mix(bas, 0xffffff, 0.25) : x > bw - 4 ? mul(bas, 0.72) : bas;
    if (stor ? (x + y * 3) % 11 === 0 && hash(x, y, 3) > 0.4 : (x % 6 === 2 && y % 6 === 3)) c = mix(c, 0xffffff, 0.6);
    if (Math.abs(x - bw / 2 + 0.5) < 3) c = x - bw / 2 < 0 ? mix(band, 0xffffff, 0.25) : band;
    P2.px(x0 + x, y0 + y, c);
  }
  for (let x = 0; x < bw; x++) P2.px(x0 + x, y0 + bh - 1, mul(bas, 0.55));
  // locket (lyfts och lutar när det öppnas)
  const lw = bw + 6, lh = 7, ly = y0 - lh + 1 - Math.round(lock * 15), lx = Math.round((W - lw) / 2 + skak + lock * 12);   // (locket stannar i bild)
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    const dy = Math.round(lock * (x - lw / 2) * 0.25);
    let c = y === 0 ? mix(bas, 0xffffff, 0.35) : y === lh - 1 ? mul(bas, 0.6) : x < 3 ? mix(bas, 0xffffff, 0.2) : x > lw - 4 ? mul(bas, 0.75) : bas;
    if (Math.abs(x - lw / 2 + 0.5) < 3) c = band;
    P2.px(lx + x, ly + y + dy, c);
  }
  // rosetten på locket
  if (lock < 0.6) {
    const cx = lx + Math.floor(lw / 2), cy = ly - 1;
    for (const [dx, dy] of [[-6, -3], [-5, -4], [-4, -4], [-3, -3], [-2, -2], [-5, -2], [-4, -1], [-3, -1], [-6, -2], [6, -3], [5, -4], [4, -4], [3, -3], [2, -2], [5, -2], [4, -1], [3, -1], [6, -2], [-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0]]) P2.px(cx + dx, cy + dy, dx === 0 ? mul(band, 0.75) : band);
    P2.px(cx - 4, cy - 3, mix(band, 0xffffff, 0.5)); P2.px(cx + 4, cy - 3, mix(band, 0xffffff, 0.5));
  }
  return P2.flush();
}
const KONFETTI = ['#ff5dc8', '#ffd23f', '#3fc4ff', '#46a35a', '#e04848', '#8e5bd1', '#ffffff'];
function mynt(n = 3) {   // en hög med guldmynt
  const P2 = new Pix(20, 16);
  for (let i = 0; i < n; i++) {
    const x = 3 + (i % 3) * 5 - (i > 2 ? 2 : 0), y = 10 - Math.floor(i / 3) * 3 - (i % 2);
    for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 7; xx++) if (!((yy === 0 || yy === 2) && (xx === 0 || xx === 6))) P2.px(x + xx, y + yy, yy === 0 ? 0xfff0a0 : yy === 2 ? 0xb9862a : 0xf2c14e);
  }
  return P2.flush();
}
const stor = (cv, k) => { const o = document.createElement('canvas'); o.width = cv.width * k; o.height = cv.height * k; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, o.width, o.height); o.style.width = o.width + 'px'; o.style.height = o.height + 'px'; return o; };
async function gavaBild(A, g) {
  try {
    if (g.slag === 'pengar') return stor(mynt(g.n >= 300 ? 6 : g.n >= 100 ? 4 : 2), 4);
    if (g.slag === 'plagg') { const { figure } = await import('../scenes/klader/buy.js'); const it = itemById(g.id); return figure(lookForItem(it, A.avatar.look, { colors: true }), it.slot === 'bag' ? 'right' : 'down', 3); }
    if (g.slag === 'mobel') {
      const { furnArt } = await import('../scenes/room.js');
      const a = furnArt(g.k, g.v);
      if (a) { const c = document.createElement('canvas'); c.width = a.sw; c.height = a.sh; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a.img, a.sx, a.sy, a.sw, a.sh, 0, 0, a.sw, a.sh); return stor(c, Math.max(1, Math.min(4, Math.floor(72 / Math.max(a.sw, a.sh))))); }
    }
    if (g.slag === 'kort' || g.slag === 'kortpaket') {
      const ids = g.slag === 'kort' ? [g.id] : g.ids, c = document.createElement('canvas'); c.width = ids.length * 34 - 2; c.height = 44;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      for (const [i, id] of ids.entries()) x.drawImage(await kortBild(id), i * 34, 0);
      return stor(c, ids.length > 1 ? 2 : 3);
    }
    if (lada(g)) { const { dishCanvas, DW, DH } = await import('../scenes/kok.js'); const c = document.createElement('canvas'); c.width = DW; c.height = DH; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(dishCanvas(g.id), 0, 0, DW, DH, 0, 0, DW, DH); return stor(c, 2); }
    if (g.slag === 'djur') { const { drawItemIcon } = await import('../pets/items.js'); const c = document.createElement('canvas'); c.width = 40; c.height = 40; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; drawItemIcon(x, g.k, 2, 2, 1); return stor(c, 2); }
  } catch { /* faller tillbaka på symbolen */ }
  const span = document.createElement('span'); span.className = 'pr-emoji';
  span.textContent = lada(g) ? lada(g).icon : g.slag === 'mat' ? FOOD.find((f) => f.id === g.id)?.icon || '🍽️' : g.slag === 'mobel' ? katalogOf(g.k)?.icon || '🛋️' : g.slag === 'djur' ? '🐾' : '🎁';
  return span;
}

// ---------- 🎁 Presenter i mobilen ----------
const rubrikFor = (x) => (x.typ === 'jul' ? $t`🎄 Lucka ${x.lucka | 0}` : x.typ === 'kop' ? (x.storlek === 'stor' ? $t('🎁 Stora lådan (köpt)') : x.storlek === 'mellan' ? $t('🎁 Mellanlådan (köpt)') : $t('🎁 Liten present (köpt)')) : x.typ === 'stor' ? $t('🎁 STOR present') : x.typ === 'rad7' ? $t`🎁 STORA lådan – ${x.dagar || RAD_STOR} dagar i rad!` : x.typ === 'rad3' ? $t`🎁 Mellanlådan – ${x.dagar || RAD_MELLAN} dagar i rad!` : x.typ === 'ater' ? $t('💛 Välkommen tillbaka!') : x.typ === 'van' ? $t`💛 Present från ${x.fran || '?'}` : $t('🎁 Dagens present'));
export function openPresenter(A) {
  presenterKoll(A, { tyst: true });
  const G = A.game, p = P(G), n = tillStor(G), rad = p.rad.dagar | 0, nr = tillRad(rad);
  const rader = p.ko.map((x, i) => `<div class="pr-rad${stilFor(x) !== 'liten' ? ' pr-stor' : ''}"><span class="pr-ik" data-pik="${i}"></span><span class="nm">${esc(rubrikFor(x))}</span><button class="btn btn-small btn-go" data-oppna="${i}">${$t('Öppna!')}</button></div>`).join('');
  // 🧊 frysskyddet (apprapporten s3): hur många som finns kvar den här veckan, och om det räddade sviten i dag
  const fk = frysKvar(p.rad, p.rad.senast || dagNu());
  const frysText = `${p.rad.raddad === dagNu() ? $t('🧊 Frysskyddet räddade din svit i dag!') + ' ' : ''}${fk ? $t('🧊 Frysskydd: 1. Missar du en dag räddar det sviten. Du får ett nytt varje vecka.') : $t('🧊 Veckans frysskydd är använt. Ett nytt kommer på måndag.')}`;
  const radText = `${rad === 1 ? $t('🔥 Du har spelat 1 dag i rad.') : $t`🔥 Du har spelat ${rad} dagar i rad.`} ${nr.om === 1 ? (nr.typ === 'rad7' ? $t('I morgon: den STORA lådan!') : $t('I morgon: en mellanlåda!')) : (nr.typ === 'rad7' ? $t`Om ${nr.om} dagar: den STORA lådan!` : $t`Om ${nr.om} dagar: en mellanlåda!`)}`;
  const dlg = openModal($t('🎁 Presenter'), `${p.ko.length ? `<div class="pr-lista">${rader}</div>` : `<p style="font-size:var(--f2);margin-top:0">${$t('Inga presenter just nu. I morgon bitti kommer en ny! 🌅')}</p>`}
    <p class="sp pr-rad-info" style="font-size:var(--f2)">${radText}</p>
    <p class="sp pr-frys" style="font-size:var(--f2)">${frysText}</p>
    <p class="sp" style="font-size:var(--f2)">${n === 1 ? $t('⭐ Nästa present blir en STOR present!') : $t`⭐ Var sjunde present är en STOR present – nästa om ${n} presenter.`}<br>${$t('🌅 En present på morgonen (från kl. 6) och en på kvällen (från kl. 18).')}</p>
    ${notiserFinns() && !notiserPa() ? `<p class="pr-notis" style="font-size:var(--f2)">${$t('🔔 Notiserna är av. Slå på dem så säger mobilen till kl. 7 och kl. 19 när en present väntar!')} <button class="btn btn-small btn-gold" data-notispa>${$t('🔔 Slå på')}</button></p>` : ''}`,
  [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
  dlg.querySelectorAll('[data-pik]').forEach((el) => el.append(stor(paketBild(stilFor(p.ko[+el.dataset.pik])), 1)));
  dlg.querySelectorAll('[data-oppna]').forEach((b) => (b.onclick = () => oppna(A, +b.dataset.oppna)));
  firaNu(G, { tvinga: true });   // (ett firande som väntade på att rutorna skulle stängas)
  const np = dlg.querySelector('[data-notispa]');
  if (np) np.onclick = async () => { np.disabled = true; if (await slaPa()) { toast($t('🔔 Notiserna är på! Mobilen säger till kl. 7 och kl. 19.'), 'good'); openPresenter(A); } else np.disabled = false; };
}

// Uppackningen: tryck på paketet (eller Öppna) → skak, locket flyger, konfetti → det man fick
export function oppna(A, i) {
  const G = A.game, p = P(G), x = p.ko[i];
  if (!x) return;
  const stil = stilFor(x), storP = stil !== 'liten';
  const dlg = openModal(rubrikFor(x), `<div class="pr-scen"><canvas class="pr-cv" width="256" height="240"></canvas><p class="pr-tips">${$t('Tryck på paketet!')}</p></div><div class="pr-gavor hidden"></div>`,
    [{ label: $t('🎁 Öppna!'), cls: 'btn-go', onClick: () => start() }]);
  dlg.classList.add('pr-dlg');
  const cv = dlg.querySelector('.pr-cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  let t0 = 0, fas = 'vila', raf = 0;
  const bitar = Array.from({ length: 70 }, (_, k) => ({ x: 128, y: 150, vx: (Math.random() - 0.5) * 7, vy: -4 - Math.random() * 6, c: KONFETTI[k % KONFETTI.length], s: 3 + (k % 3) * 2 }));
  const rita = (ts) => {
    if (!dlg.isConnected) return;
    const t = t0 ? (ts - t0) / 1000 : 0;
    g.clearRect(0, 0, 256, 240);
    let lock = 0, skak = 0;
    if (fas === 'vila') skak = Math.sin(ts / 260) > 0.92 ? Math.sin(ts / 30) * 1.2 : 0;
    if (fas === 'skak') { skak = Math.sin(t * 60) * (1 + t * 3); if (t > 0.7) { fas = 'upp'; t0 = ts; play('buy'); } }
    if (fas === 'upp') lock = Math.min(1, t * 2.2);
    if (lock > 0.2) {   // ljuset ur paketet
      g.globalAlpha = Math.min(0.5, lock * 0.5); g.fillStyle = storP ? '#fff0a0' : '#ffe8f4';
      for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.22; g.beginPath(); g.moveTo(128, 150); g.lineTo(128 + Math.cos(a - 0.06) * 200, 150 + Math.sin(a - 0.06) * 200); g.lineTo(128 + Math.cos(a + 0.06) * 200, 150 + Math.sin(a + 0.06) * 200); g.fill(); }
      g.globalAlpha = 1;
    }
    g.drawImage(paketBild(stil, lock, Math.round(skak)), 0, 0, 64, 60, 0, 0, 256, 240);
    if (fas === 'upp') {
      for (const b of bitar) { b.x += b.vx; b.y += b.vy; b.vy += 0.18; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
      if (t > 0.9 && dlg.querySelector('.pr-gavor').classList.contains('hidden')) visa();
    }
    raf = requestAnimationFrame(rita);
  };
  raf = requestAnimationFrame(rita);
  let gavor = null;
  const start = () => {
    if (fas !== 'vila') return;
    fas = 'skak'; t0 = 0; requestAnimationFrame((ts) => { t0 = ts; }); play('click');
    // gåvorna bestäms och ges direkt (så att ingenting går förlorat om man stänger mitt i)
    // vänskapspresent: en liten dagspresent (om den är gratis) + det vännen själv lade i paketet
    const egna = Array.isArray(x.gavor) ? x.gavor.filter(giltig) : [];
    gavor = (x.typ === 'van' ? [...(x.fri || !egna.length ? rulla(G, 'dag') : []), ...egna] : rulla(G, x.typ, x)).filter(Boolean);
    if (!gavor.length) gavor = [pengar(50, 100)];
    for (const gv of gavor) ge(A, gv);
    p.ko.splice(p.ko.indexOf(x), 1);
    if (x.typ === 'dag' || x.typ === 'stor') p.antal += 1;   // (🔥 lådorna och vänskapspresenterna räknas inte mot "var sjunde")
    G.glad?.(4, '', 'present', 10);
    G.save();
    try { window.stats8?.h('present_oppnad'); } catch { /* 📊 statistiken (js/core/stats8.js) */ }
    planera();
    const knapp = dlg.querySelector('.dlg-foot .btn-go'); if (knapp) knapp.disabled = true;
  };
  cv.onclick = start;
  async function visa() {
    const box = dlg.querySelector('.pr-gavor'); box.classList.remove('hidden');
    dlg.querySelector('.pr-scen').classList.add('pr-klar');   // (paketet krymper – gåvorna får plats)
    dlg.querySelector('.pr-tips').textContent = stil === 'jul' ? $t('✨ Titta vad du fick!') : stil === 'mellan' ? $t('✨ Mellanlådan – bra jobbat!') : storP ? $t('✨ En STOR present!') : $t('✨ Titta vad du fick!');
    box.innerHTML = gavor.map((gv, k) => `<div class="pr-gava" data-g="${k}"><span class="pr-bild"></span><b>${esc(gavaNamn(gv))}</b><small>${esc(gavaVart(gv))}</small>${gv.slag === 'plagg' ? `<button class="btn btn-small btn-gold" data-tapa="${k}">${$t('👕 Ta på')}</button>` : ''}</div>`).join('');
    for (const [k, gv] of gavor.entries()) box.querySelector(`[data-g="${k}"] .pr-bild`).append(await gavaBild(A, gv));
    box.querySelectorAll('[data-tapa]').forEach((b) => (b.onclick = () => {
      const it = itemById(gavor[+b.dataset.tapa].id);
      A.avatar = saveAvatar({ ...A.avatar, look: lookForItem(it, A.avatar.look, { colors: true }) });
      play('ok'); b.disabled = true; b.textContent = $t('✓ På dig!');
    }));
    const fot = dlg.querySelector('.dlg-foot');
    if (fot) { fot.innerHTML = ''; const b = document.createElement('button'); b.className = 'btn btn-go'; b.textContent = x.typ !== 'jul' && P(G).ko.length ? $t('🎁 Fler presenter') : $t('Tack!'); b.onclick = () => { cancelAnimationFrame(raf); if (x.typ === 'jul') openJulkalender(A); else if (P(G).ko.length) openPresenter(A); else { closeModal(); fragaNotiser(A); } }; fot.append(b); }
  }
}

// ---------- start: kolla presenten, morgonnotiserna, och en koll varje minut ----------
julKoppla(oppna);
let startad = false;
export function startPresenter(A) {
  if (startad) return;
  startad = true;
  // notiserna (appen): kl. 7 för morgonpresenten (id 101–104) och kl. 19 för kvällspresenten (id 121–124), i dag och
  // de tre närmaste dagarna. Ingen notis för en present man redan har öppnat. Lördag kväll kommer lördagsfestens notis
  // kl. 17.45 i stället, och dagar med en egen händelse (HANDELSER: Halloween, jul …) har ingen kvällsnotis – högst två
  // notiser om dagen. "STOR" när den stora presenten kommer.
  setExtraNotiser((d) => {
    if (!A.game) return [];
    const p = P(A.game), nu0 = passNu(+d), pass = [];
    for (let k = 0; k <= 3; k++) for (const [h, id] of [[7, 101], [19, 121]]) { const m = new Date(d); m.setDate(m.getDate() + k); m.setHours(h, 0, 0, 0); pass.push({ m, id: id + k, key: passNu(+m), kvall: h === 19 }); }
    let extra = 0;
    const ut = [];
    for (const s of pass) {
      const fatt = s.key === p.dag;
      if (s.m <= d && s.key !== nu0) continue;                    // ett pass som redan har varit
      if (fatt && !p.ko.length) continue;                         // presenten är redan öppnad
      const stor = fatt ? p.ko.some((x) => x.typ === 'stor') : blirStor(A.game, extra++);
      if (s.m <= d) continue;                                     // (nuvarande pass: notisen har redan gått – men räknas)
      const md = `${String(s.m.getMonth() + 1).padStart(2, '0')}-${String(s.m.getDate()).padStart(2, '0')}`;
      if (s.kvall && (s.m.getDay() === 6 || HANDELSER.some((h) => h.datum === md))) continue;
      const jl = s.kvall ? null : julLage(+s.m);   // 🎄 1–24 december: morgonnotisen nämner dagens lucka
      if (jl && jl.dag <= 24) { ut.push({ id: s.id, title: 'Pixelcity', body: $t`🎄 God morgon! Lucka ${jl.dag} i julkalendern och en present väntar i Pixelstaden.`, schedule: { at: s.m } }); continue; }
      ut.push({ id: s.id, title: 'Pixelcity', body: s.kvall ? (stor ? $t('🎁 Kvällspresenten är redo – och den är STOR!') : $t('🎁 Kvällspresenten är redo i Pixelstaden!')) : (stor ? $t('🎁 God morgon! En STOR present väntar på dig i Pixelstaden!') : $t('🎁 God morgon! En present väntar på dig i Pixelstaden.')), schedule: { at: s.m } });
    }
    return ut;
  });
  setTimeout(() => presenterKoll(A), 3000);
  setInterval(() => { if (!modalOpen()) presenterKoll(A); }, 60000);
}
