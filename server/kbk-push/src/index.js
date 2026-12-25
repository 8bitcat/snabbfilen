// ⚽ PIXELCITY KBK-PUSH – Carl 2026-10-11: "XXX har precis hoppat in i Pixelcity, så alla KBK-spelare kan få en
// notis." En liten Cloudflare Worker: lagets telefoner (appen 1.2+) registrerar sig, och när en KBK-spelare startar
// spelet skickas en pushnotis via Apple (APNs) till lagets ANDRA telefoner – även när appen är stängd.
//
//   POST /registrera   {token, nr, namn, lang}  telefonens pushkod; förnamn + nummer stäms av mot laget
//   POST /avregistrera {token}                  "Inte jag – ta bort" i KBK-appen
//   POST /inne         {nr, namn, token?}       en KBK-spelare har hoppat in → notis till de andra
//                                               (samma nummer högst var 30:e minut – omladdningar spammar inte)
//   GET  /                                      "ok" och hur många telefoner som är med (inga namn)
//
// Lagras i KV (bindningen KBK): tok:<pushkod> med {nr, lang} som metadata, inne:<nr> = spärren (30 min).
// Inget annat: inga namn utöver lagets förnamn, som redan står i spelet. Laget kommer ur spelets egen fil.
//
// 💛 VÄNNER (Carl 2026-10-12: "så man kan bli vänner … och att man får notiser när en vän spelar"). Man blir vänner
// i spelet (båda är i Pixelstaden och den andra säger ja). Varje figur har ett slumpat vän-id (vid, 16 hex) och en
// hemlig nyckel (32 hex) som bara finns i telefonen/webbläsaren – servern sparar bara nyckelns SHA-256.
//   POST /van/registrera   {vid, hemlig, namn, token, lang}  telefonens pushkod för figuren
//   POST /van/avregistrera {vid, hemlig, token}
//   POST /van/vanner       {vid, hemlig, namn, vanner: [vid]} figurens hela vänlista (högst 100)
//   POST /van/inne         {vid, hemlig, namn}                 figuren har hoppat in → notis till vännernas telefoner
//   POST /van/present     {vid, hemlig, namn, till, fri, gavor} 🎁 vänskapspresent → vännens brevlåda + pushnotis
//   POST /van/hamta       {vid, hemlig}                       brevlådan: presenterna som väntar
//   POST /van/kvittera    {vid, hemlig, ids}                  presenterna är hämtade – töm dem ur brevlådan
// (presenterna: bara mellan vänner åt båda hållen; en gratis vänskapspresent per vän och dag, högst tre presenter per
//  vän och dag, högst 500 kr och tre saker i en present, högst 30 presenter i en brevlåda; brevlådan är EN nyckel
//  vb:<vid> så att hämtningen är en enda läsning – KV:s listningar är dyra)
// En notis går bara till vänner åt BÅDA hållen (stod jag på någons lista utan att hen står på min får hen inget),
// aldrig till telefoner där figuren själv är registrerad, och samma figur högst var 30:e minut.
// KV: vh:<vid> = {h: hemlighetens sha256, n: namnet}, vl:<vid> = vänlistan, vp:<vid>:<pushkod> (metadata {lang}),
// vi:<vid> = spärren, vb:<vid> = brevlådan, vf:<från>:<till>:<dag> = dagens presenter till vännen (räknare).
// Namnet är figurens namn i spelet (högst 16 tecken) – det står i notisen.
//
// 🗽 STATYN I PARKEN (Carl 2026-10-12: "statyn i parken – veckans vinnare"): veckans SNÄLLASTE får en staty mitt i
// stadsparken i en vecka. Varje vänskapspresent som går fram (POST /van/present) räknas för den som skickar den
// under veckan (vecka = ISO-vecka i UTC). Med presenten skickas figurens utseende (look) – det sparas bara för
// statyn och bara i två veckor.
//   GET  /staty   {forra: {namn, look, n, vecka} | null, nu: {namn, n} | null}  förra veckans vinnare + veckans ledare
// KV: vs:<vecka>:<vid> = utseendet, metadata {n, namn, t} (t = när räkningen senast ökade: lika många → den som kom
// först dit vinner); vstaty:<vecka> = förra veckans uträknade vinnare (sparas), vstatynu:<vecka> = ledaren (10 min).
//
// 💬 SMS MELLAN VÄNNER (Carl 2026-10-13: "skicka sms till sina kompisar via mobiltelefonen i spelet"): bara mellan vänner
// åt BÅDA hållen, högst 120 tecken, utan länkar, e-postadresser och telefonnummer (servern stryker dem – spelet
// filtrerar dessutom fula ord innan det skickas och när det visas). Högst 40 meddelanden om dagen till samma vän och
// 150 totalt. Meddelandet ligger i vännens brevlåda tills det hämtas (högst 50, raderas efter 14 dagar) + pushnotis.
//   POST /van/sms         {vid, hemlig, namn, till, text}   → { ok, id }
//   POST /van/sms/hamta   {vid, hemlig}                     → { ok, sms: [{ id, fran, fvid, text, t }] }
//   POST /van/sms/kvittera {vid, hemlig, ids}
// KV: vm:<vid> = brevlådan (en nyckel), vmt:<från>:<dag> = dagens räknare { n, p: { [till]: n } } – två skrivningar per
// meddelande (brevlådan + räknaren) och en när mottagaren kvitterar, så att gratiskvoten räcker länge.
// Notiserna från samma vän ersätter varandra på telefonen (apns-collapse-id), så att en pratig vän inte fyller den.
//
// 💕 RELATIONER MELLAN VÄNNER (Carl 2026-12-21: "fråga en vän att gå på date … bli ett par", docs/RELATIONER.md): när
// vännen inte är inne går spelets små relationsmeddelanden hit – en dejtinbjudan, ja/nej, avbokning, vi sågs, vill du
// bli ihop, svaret och att man gör slut. Bara mellan vänner åt BÅDA hållen, högst 30 om dagen till samma vän och 100
// totalt. Meddelandet ligger i vännens brevlåda tills det hämtas (högst 50, raderas efter 14 dagar) + pushnotis vars
// text servern bygger efter m.t (spelet skickar ingen fri text – bara kända fält tas med).
//   POST /van/rel          {vid, hemlig, namn, till, m}   → { ok, id }   (m = { t, mid, id, plats, tid, svar, sedan })
//   POST /van/rel/hamta    {vid, hemlig}                  → { ok, rel: [{ id, fran, fvid, m, t }] }
//   POST /van/rel/kvittera {vid, hemlig, ids}
// KV: vr:<vid> = brevlådan (en nyckel), vrt:<från>:<dag> = dagens räknare { n, p: { [till]: n } }.
// 🐾 djurNET MELLAN VÄNNER (Carl 2026-10-13: "man ska kunna köpa och sälja djur, appen ska heta djurNET"): man lägger ut
// ett eget djur (högst tre annonser) och vänner åt BÅDA hållen ser annonsen i djurNET och kan köpa djuret. Djuret
// skickas som en liten beskrivning (art, ras, namn, ålder, stadium, rosetter … – inga platser, inget annat) och flyttar
// in hos köparen; säljaren får pengarna när spelet hämtar beskedet (och en pushnotis). Pengarna går från köparen till
// säljaren – inget skapas.
//   POST /djur/annons  {vid, hemlig, namn, id, pris, snap}   lägg ut (eller ersätt) en annons → da:<vid> (7 dagar)
//   POST /djur/tabort  {vid, hemlig, id}                     → { ok, fanns } (fanns = false: redan såld eller borta)
//   POST /djur/lista   {vid, hemlig}                         → { ok, vanner: [{ vid, namn, annonser: [{id, pris, snap}] }] }
//   POST /djur/kop     {vid, hemlig, namn, saljare, id, pris} → { ok, snap } – annonsen tas bort, beskedet läggs i
//                                                            säljarens låda ds:<säljare> + pushnotis (409 = såld/nytt pris)
//   POST /djur/salda   {vid, hemlig}                         → { ok, salda: [{ id, kopare, kvid, pris, namn, t }] }
//   POST /djur/kvittera {vid, hemlig, ids}
// Djurets namn tvättas här (inga styrtecken, högst 16 tecken) och spelet filtrerar fula ord när det visas.
//
// 🏆 VECKANS DJURUTSTÄLLNING (apprapporten s6, js/pets/utstvecka.js): djuren tävlar i utställningshallen i Tassbacken,
// och spelarens bästa veckopoäng (tävlingen + skötsel + tricks) skickas hit. En topplista per ISO-vecka (UTC), och när
// veckan är slut får de tio bästa en veckopokal i spelet. Inga namn och ingen fri text: bara art, ras, poängen och ett
// kort id (sha256 av "utst:" + vid, 12 hex) så att spelet känner igen sig själv och sina vänner.
//   POST /utst/poang {vid, hemlig, show, skotsel, tricks, art, ras} → { ok, vecka, h, bast, ny }
//        show 10–100, skotsel 0–30, tricks 0–30 (heltal) – annars 400. En post per figur och vecka: bara ett bättre
//        resultat skrivs, högst UT_MAX förbättringar i veckan och inte tätare än UT_PAUS_S (429), högst UT_NYA nya
//        deltagare om dagen från samma adress (429).
//   GET  /utst/topp?vecka=2026-W52[&h=<12 hex>] → { ok, vecka, slut, antal, topp: [{ plats, h, a, r, p, s, sk, tr }], min? }
// KV: ut:<vecka>:<vid> = '1' med metadata { p, s, sk, tr, a, r, h, t, n } (45 dagar), utopp:<vecka>:nu|slut = uträknad
// lista (5 min under veckan, 45 dagar när den är slut), utip:<dag>:<adress-hash> = nya deltagare i dag.
// Hemligheten APNS_KEY (Apples .p8) ligger bara i Cloudflare. Vanliga variabler: APNS_KEY_ID, TEAM_ID, TOPIC,
// APNS_HOST (bara för test – annars Apples riktiga adress).
import { kontrolleraKop, APPLE_ROT_G3 } from './apple-jws.js';
import { KUNGS_PLAYERS } from '../../../js/data/kbk.js';

const SPARR_S = 30 * 60;
const TEXT = {
  sv: (n) => `⚽ ${n} har precis hoppat in i Pixelcity!`,
  en: (n) => `⚽ ${n} just jumped into Pixelcity!`,
  es: (n) => `⚽ ¡${n} acaba de entrar en Pixelcity!`,
  de: (n) => `⚽ ${n} ist gerade in Pixelcity reingesprungen!`,
  fr: (n) => `⚽ ${n} vient d'arriver dans Pixelcity !`,
  pl: (n) => `⚽ ${n} właśnie wskoczyła do Pixelcity!`,
  it: (n) => `⚽ ${n} è appena entrata in Pixelcity!`,
  pt: (n) => `⚽ ${n} acabou de entrar no Pixelcity!`,
};
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...CORS } });
const enkel = (s) => String(s ?? '').normalize('NFC').trim().toLocaleLowerCase('sv');
// förnamn + nummer måste stämma med laget → [nr, namn] eller null
export function spelare(nr, namn) {
  const n = parseInt(String(nr ?? '').replace(/\D+/g, ''), 10);
  const p = KUNGS_PLAYERS.find(([x]) => x === n);
  return p && enkel(p[1]) === enkel(namn) ? p : null;
}
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const VID_RE = /^[0-9a-f]{16}$/, HEM_RE = /^[0-9a-f]{32}$/;
// (rubriken säger att det är en vän – meningen är könsneutral på alla språk)
const VTEXT = {
  sv: { t: 'Vänner', b: (n) => `💛 Din vän ${n} har precis hoppat in i Pixelcity!` },
  en: { t: 'Friends', b: (n) => `💛 Your friend ${n} just jumped into Pixelcity!` },
  es: { t: 'Amigos', b: (n) => `💛 ¡${n} acaba de entrar en Pixelcity!` },
  de: { t: 'Freunde', b: (n) => `💛 ${n} ist gerade in Pixelcity reingesprungen!` },
  fr: { t: 'Amis', b: (n) => `💛 ${n} vient d'arriver dans Pixelcity !` },
  pl: { t: 'Przyjaciele', b: (n) => `💛 ${n} jest teraz w Pixelcity!` },
  it: { t: 'Amici', b: (n) => `💛 ${n} è ora in Pixelcity!` },
  pt: { t: 'Amigos', b: (n) => `💛 ${n} acabou de entrar no Pixelcity!` },
  nl: { t: 'Vrienden', b: (n) => `💛 Je vriend ${n} is net Pixelcity binnengesprongen!` },
  nb: { t: 'Venner', b: (n) => `💛 Vennen din ${n} hoppet akkurat inn i Pixelcity!` },
  da: { t: 'Venner', b: (n) => `💛 Din ven ${n} er lige hoppet ind i Pixelcity!` },
  id: { t: 'Sahabat', b: (n) => `💛 Sahabatmu ${n} baru saja masuk ke Pixelcity!` },
  tr: { t: 'Dostlar', b: (n) => `💛 Dostun ${n} az önce Pixelcity'ye girdi!` },
  vi: { t: 'Bạn thân', b: (n) => `💛 Bạn thân ${n} vừa vào Pixelcity!` },
};
// 🧸 inbjudan till dockhuset (Carl 2026-11-24: "när man bjuder in en kompis så skickas det en notis för dem som sedan
// tar dem rätt in i deras hus så kan de bygga tillsammans")
const DOCKTEXT = {
  sv: (n) => `🧸 ${n} bjuder in dig till sitt dockhus – tryck här så leker ni ihop!`, en: (n) => `🧸 ${n} invites you to their dollhouse – tap to play together!`,
  es: (n) => `🧸 ${n} te invita a su casa de muñecas – ¡toca para jugar juntos!`, de: (n) => `🧸 ${n} lädt dich ins Puppenhaus ein – tippe, um zusammen zu spielen!`,
  fr: (n) => `🧸 ${n} t'invite dans sa maison de poupée – touche pour jouer ensemble !`, pl: (n) => `🧸 ${n} zaprasza cię do domku dla lalek – stuknij i bawcie się razem!`,
  it: (n) => `🧸 ${n} ti invita nella sua casa delle bambole – tocca per giocare insieme!`, pt: (n) => `🧸 ${n} convida-te para a casa de bonecas – toca para brincarem juntos!`,
  nl: (n) => `🧸 ${n} nodigt je uit in het poppenhuis – tik om samen te spelen!`, nb: (n) => `🧸 ${n} inviterer deg til dukkehuset – trykk for å leke sammen!`,
  da: (n) => `🧸 ${n} inviterer dig ind i dukkehuset – tryk for at lege sammen!`, id: (n) => `🧸 ${n} mengajakmu ke rumah bonekanya – ketuk untuk main bareng!`,
  tr: (n) => `🧸 ${n} seni oyuncak evine davet ediyor – birlikte oynamak için dokun!`, vi: (n) => `🧸 ${n} mời bạn đến nhà búp bê – chạm để cùng chơi!`,
};
const DOCK_TTL = 20 * 60;   // en inbjudan gäller i 20 minuter
// 🏠 flytta ihop med en vän som inte är inne (2026-12-07): notisen tar vännen in i spelet, och frågan ställs av
// avsändarens spel när båda syns i Pixelstaden (js/net/sambo.js)
const SAMBOTEXT = {
  sv: (n) => `🏠 ${n} vill flytta ihop med dig i Pixelstaden – tryck här och svara!`, en: (n) => `🏠 ${n} wants to move in together in Pixelcity – tap to answer!`,
  es: (n) => `🏠 ${n} quiere irse a vivir contigo en Pixelcity – ¡toca para responder!`, de: (n) => `🏠 ${n} möchte in Pixelcity mit dir zusammenziehen – tippe, um zu antworten!`,
  fr: (n) => `🏠 ${n} veut emménager avec toi dans Pixelcity – touche pour répondre !`, pl: (n) => `🏠 ${n} chce z tobą zamieszkać w Pixelcity – stuknij, żeby odpowiedzieć!`,
  it: (n) => `🏠 ${n} vuole andare a vivere con te a Pixelcity – tocca per rispondere!`, pt: (n) => `🏠 ${n} quer ir viver contigo em Pixelcity – toca para responder!`,
  nl: (n) => `🏠 ${n} wil met je gaan samenwonen in Pixelcity – tik om te antwoorden!`, nb: (n) => `🏠 ${n} vil flytte sammen med deg i Pixelcity – trykk for å svare!`,
  da: (n) => `🏠 ${n} vil flytte sammen med dig i Pixelcity – tryk for at svare!`, id: (n) => `🏠 ${n} ingin tinggal bareng kamu di Pixelcity – ketuk untuk menjawab!`,
  tr: (n) => `🏠 ${n} Pixelcity'de seninle aynı eve taşınmak istiyor – cevaplamak için dokun!`, vi: (n) => `🏠 ${n} muốn dọn về ở chung với bạn trong Pixelcity – chạm để trả lời!`,
};
const SAMBO_TTL = 24 * 60 * 60;   // frågan gäller i ett dygn
// 💕 relationerna: pushnotisens text efter meddelandets typ (svenska och engelska; andra språk får engelska)
const RTEXT = {
  sv: { dejt: (n) => `💕 ${n} vill gå på dejt med dig!`, ja: (n) => `💕 ${n} sa ja till dejten!`, nej: (n) => `${n} kan inte gå på dejten den gången.`,
    avboka: (n) => `${n} har avbokat er dejt.`, traff: (n) => `💕 Du och ${n} sågs på dejten!`, ihop: (n) => `💕 ${n} vill bli ihop med dig!`,
    ihopja: (n) => `💕 ${n} sa ja – ni är ihop nu!`, ihopnej: (n) => `${n} vill vara vänner just nu.`, slut: (n) => `💔 ${n} har gjort slut.` },
  en: { dejt: (n) => `💕 ${n} wants to go on a date with you!`, ja: (n) => `💕 ${n} said yes to the date!`, nej: (n) => `${n} can't make the date this time.`,
    avboka: (n) => `${n} cancelled your date.`, traff: (n) => `💕 You and ${n} met on your date!`, ihop: (n) => `💕 ${n} wants to be a couple with you!`,
    ihopja: (n) => `💕 ${n} said yes – you're a couple now!`, ihopnej: (n) => `${n} wants to stay friends for now.`, slut: (n) => `💔 ${n} broke up with you.` },
};
const RTYPER = new Set(['dejt', 'dejtsvar', 'avboka', 'traff', 'ihop', 'ihopsvar', 'slut']);
// ett relationsmeddelande som servern godtar: bara kända fält med rimliga värden (null = trasigt)
export function renRel(m, nu = Date.now()) {
  if (!m || typeof m !== 'object' || !RTYPER.has(m.t)) return null;
  const ut = { t: m.t };
  if (/^[a-z0-9]{6,24}$/.test(String(m.mid || ''))) ut.mid = String(m.mid);
  if (['dejt', 'dejtsvar', 'avboka', 'traff'].includes(m.t)) { if (!/^[a-z0-9]{6,20}$/.test(String(m.id || ''))) return null; ut.id = String(m.id); }
  if (m.t === 'dejt') {
    if (!/^[a-z]{2,16}$/.test(String(m.plats || ''))) return null;
    const tid = Math.round(+m.tid || 0);
    if (tid < nu - 2 * 3600e3 || tid > nu + 8 * 864e5) return null;
    ut.plats = String(m.plats); ut.tid = tid;
  }
  if (m.t === 'dejtsvar' || m.t === 'ihopsvar') ut.svar = m.svar === 'ja' ? 'ja' : 'nej';
  if (m.t === 'ihopsvar' && ut.svar === 'ja') { const s = Math.round(+m.sedan || 0); if (s > nu - 365 * 864e5 && s <= nu + 864e5) ut.sedan = s; }
  return ut;
}
const relText = (m) => (m.t === 'dejtsvar' ? m.svar : m.t === 'ihopsvar' ? 'ihop' + m.svar : m.t);
// 🐾 Pet mode: ETT DJUR IHOP (js/net/djurdela.js). dd:<del> = { med: [vid], namn: { vid: namn }, ver, stamp, pet }.
// Man bjuder in en vän (notis + inkorg vdj:<vid>) eller vem som helst med en kod (dk:<KOD>, sju dagar). Djuret
// synkas med versionsnummer: den som skickar en gammal version får tillbaka den nya i stället.
const DELATEXT = {
  sv: (n, d) => `🐾 ${n} vill ha husdjuret ${d} ihop med dig – tryck här!`, en: (n, d) => `🐾 ${n} wants to share the pet ${d} with you – tap here!`,
  es: (n, d) => `🐾 ${n} quiere compartir la mascota ${d} contigo – ¡toca aquí!`, de: (n, d) => `🐾 ${n} möchte das Haustier ${d} mit dir teilen – tippe hier!`,
  fr: (n, d) => `🐾 ${n} veut partager l'animal ${d} avec toi – touche ici !`, pl: (n, d) => `🐾 ${n} chce mieć zwierzaka ${d} razem z tobą – stuknij tutaj!`,
  it: (n, d) => `🐾 ${n} vuole condividere l'animale ${d} con te – tocca qui!`, pt: (n, d) => `🐾 ${n} quer partilhar o animal ${d} contigo – toca aqui!`,
  nl: (n, d) => `🐾 ${n} wil het huisdier ${d} met je delen – tik hier!`, nb: (n, d) => `🐾 ${n} vil ha kjæledyret ${d} sammen med deg – trykk her!`,
  da: (n, d) => `🐾 ${n} vil have kæledyret ${d} sammen med dig – tryk her!`, id: (n, d) => `🐾 ${n} ingin memelihara ${d} bersamamu – ketuk di sini!`,
  tr: (n, d) => `🐾 ${n}, ${d} adlı hayvana seninle birlikte bakmak istiyor – buraya dokun!`, vi: (n, d) => `🐾 ${n} muốn nuôi chung thú cưng ${d} với bạn – chạm vào đây!`,
};
const DEL_RE = /^[0-9a-z]{8,24}$/, KOD_RE = /^[A-HJ-NP-Z2-9]{6}$/, KOD_TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', DELA_TTL = 60 * 60 * 24 * 7, DELA_MAX = 4;
const PM_ORD = /^[a-z]{2,16}$/, PM_STEG = new Set(['unge', 'ung', 'vuxen']), PM_BEHOV = ['matt', 'vatten', 'energi', 'lek', 'karlek'];
const tal = (v, a, b, std = a) => { const n = +v; return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : std; };
// djuret som delas: bara kända fält och rimliga värden följer med (null = går inte att spara)
function petRen(p) {
  if (!p || typeof p !== 'object' || !PM_ORD.test(String(p.species || '')) || !PM_ORD.test(String(p.breed || ''))) return null;
  const drag = Array.isArray(p.drag) ? p.drag.map(String).filter((d) => PM_ORD.test(d)).slice(0, 2) : [];
  const behov = {}; for (const b of PM_BEHOV) behov[b] = Math.round(tal(p.behov?.[b], 0, 100, 50) * 10) / 10;
  return {
    namn: namnRen(p.namn), species: String(p.species), breed: String(p.breed), sex: p.sex === 'hane' ? 'hane' : 'hona', stage: PM_STEG.has(p.stage) ? p.stage : 'unge',
    seed: String(p.seed ?? '').replace(/[^\w:.-]/g, '').slice(0, 60), fodd: tal(p.fodd, 0, 9e15, 0), drag, behov, band: Math.round(tal(p.band, 0, 2000, 0) * 10) / 10, omsorg: Math.round(tal(p.omsorg, 0, 99999, 0) * 10) / 10,
  };
}
// 🏠 Pet mode: HÄLSA PÅ (js/net/djurhem.js). dh:<vid> = { namn, stamp, hem: { djur, rum, look } } – hemmet som det
// såg ut senast. Bara vänner åt båda hållen får hämta det. Vännen får en notis om besöket (en om dagen per besökare).
const HEM_TTL = 60 * 60 * 24 * 120, HEMSAK_RE = /^[a-z0-9_]{2,28}$/, LOOK_RE = /^[a-zA-Z0-9_]{1,20}$/;
function hemRen(h) {
  if (!h || typeof h !== 'object' || !Array.isArray(h.djur) || !Array.isArray(h.rum)) return null;
  const djur = h.djur.slice(0, 12).map((p) => {
    const r = petRen(p); if (!r) return null;
    const kan = {}; if (p.kan && typeof p.kan === 'object') for (const [k, v] of Object.entries(p.kan).slice(0, 12)) if (PM_ORD.test(k) && +v > 0) kan[k] = Math.floor(tal(v, 1, 99, 1));
    return { ...r, x: Math.round(tal(p.x, 0, 768, 190)), y: Math.round(tal(p.y, 0, 216, 150)), ...(+p.kar > 0 ? { kar: Math.floor(tal(p.kar, 1, 99999, 1)) } : {}), ...(Object.keys(kan).length ? { kan } : {}) };
  }).filter(Boolean);
  if (!djur.length) return null;
  const rum = h.rum.slice(0, 220).filter((r) => r && HEMSAK_RE.test(String(r.id || '')) && +r.u > 0).map((r) => ({ u: Math.floor(tal(r.u, 1, 99999, 1)), id: String(r.id), x: Math.round(tal(r.x, 0, 768, 0)), y: Math.round(tal(r.y, 0, 216, 0)), ...(+r.i > 0 ? { i: Math.floor(tal(r.i, 1, 99999, 1)) } : {}) }));
  let look = null;
  if (h.look && typeof h.look === 'object' && !Array.isArray(h.look)) { look = {}; for (const [k, v] of Object.entries(h.look).slice(0, 48)) if (LOOK_RE.test(k) && (v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 32 && !/[<>]/.test(v)))) look[k] = v; }
  return { djur, rum, look };
}
const BESOKTEXT = {
  sv: (n, d) => (d ? `🏠 ${n} hälsade på hos dina djur med ${d}!` : `🏠 ${n} hälsade på hos dina djur!`), en: (n, d) => (d ? `🏠 ${n} visited your pets with ${d}!` : `🏠 ${n} visited your pets!`),
  es: (n, d) => (d ? `🏠 ¡${n} ha visitado a tus mascotas con ${d}!` : `🏠 ¡${n} ha visitado a tus mascotas!`), de: (n, d) => (d ? `🏠 ${n} hat deine Tiere mit ${d} besucht!` : `🏠 ${n} hat deine Tiere besucht!`),
  fr: (n, d) => (d ? `🏠 ${n} est venu voir tes animaux avec ${d} !` : `🏠 ${n} est venu voir tes animaux !`), pl: (n, d) => (d ? `🏠 ${n} i ${d} odwiedzili twoje zwierzaki!` : `🏠 ${n} odwiedza twoje zwierzaki!`),
  it: (n, d) => (d ? `🏠 ${n} è venuto a trovare i tuoi animali con ${d}!` : `🏠 ${n} è venuto a trovare i tuoi animali!`), pt: (n, d) => (d ? `🏠 ${n} visitou os teus animais com ${d}!` : `🏠 ${n} visitou os teus animais!`),
  nl: (n, d) => (d ? `🏠 ${n} kwam met ${d} bij je dieren op bezoek!` : `🏠 ${n} kwam bij je dieren op bezoek!`), nb: (n, d) => (d ? `🏠 ${n} besøkte dyrene dine med ${d}!` : `🏠 ${n} besøkte dyrene dine!`),
  da: (n, d) => (d ? `🏠 ${n} besøgte dine dyr med ${d}!` : `🏠 ${n} besøgte dine dyr!`), id: (n, d) => (d ? `🏠 ${n} mengunjungi hewanmu bersama ${d}!` : `🏠 ${n} mengunjungi hewanmu!`),
  tr: (n, d) => (d ? `🏠 ${n}, ${d} ile hayvanlarını ziyaret etti!` : `🏠 ${n} hayvanlarını ziyaret etti!`), vi: (n, d) => (d ? `🏠 ${n} đã cùng ${d} đến thăm thú cưng của bạn!` : `🏠 ${n} đã đến thăm thú cưng của bạn!`),
};
const delaUt = (rec, vid) => ({ del: rec.del, ver: rec.ver, stamp: rec.stamp, pet: rec.pet, med: rec.med.filter((v) => v !== vid).map((v) => rec.namn?.[v] || '?') });
const PTEXT = {
  sv: (n) => `🎁 ${n} har skickat en present till dig!`, en: (n) => `🎁 ${n} sent you a present!`, es: (n) => `🎁 ¡${n} te ha enviado un regalo!`,
  de: (n) => `🎁 ${n} hat dir ein Geschenk geschickt!`, fr: (n) => `🎁 ${n} t'a envoyé un cadeau !`, pl: (n) => `🎁 ${n} wysyła ci prezent!`,
  it: (n) => `🎁 ${n} ti ha mandato un regalo!`, pt: (n) => `🎁 ${n} enviou-te um presente!`,
};
// 🐾 djurNET: djuret som flyttar – bara rimliga fält och värden följer med
const ARTER = new Set(['katt', 'hund', 'kanin']), RAS_RE = /^[a-z]{2,16}$/, ANNONS_RE = /^[a-z0-9]{2,24}$/;
export function renSnap(s) {
  if (!s || typeof s !== 'object' || !ARTER.has(s.species) || !RAS_RE.test(String(s.breed || ''))) return null;
  const tal = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
  const ut = { name: namnRen(s.name), species: s.species, breed: String(s.breed), sex: s.sex === 'hona' ? 'hona' : 'hane', alder: tal(s.alder, 0, 3650),
    stage: ['unge', 'ung', 'vuxen'].includes(s.stage) ? s.stage : 'ung', grow: tal(s.grow, 0, 600), happy: tal(s.happy, 0, 100), seed: tal(s.seed, 0, 1e7) };
  if (Array.isArray(s.mix) && s.mix.length === 2 && s.mix.every((r) => RAS_RE.test(String(r)))) ut.mix = s.mix.map(String);
  if (RAS_RE.test(String(s.breed2 || ''))) ut.breed2 = String(s.breed2);
  if (s.utst && typeof s.utst === 'object') {
    const u = {};
    for (const k of ['katt', 'hund', 'kanin', 'agility']) if (Array.isArray(s.utst[k])) u[k] = s.utst[k].slice(0, 3).map((n) => tal(n, 0, 9999));
    if (s.utst.bis) u.bis = tal(s.utst.bis, 0, 9999);
    if (Object.keys(u).length) ut.utst = u;
  }
  if (s.agil) ut.agil = tal(s.agil, 0, 20);
  if (s.frisyr && typeof s.frisyr === 'object') { const j = JSON.stringify(s.frisyr); if (j.length <= 200 && !/[<>]/.test(j)) ut.frisyr = JSON.parse(j); }
  return ut;
}
const DTEXT = {
  sv: (k, n, p) => `🐾 ${k} köpte ${n} för ${p} kr på djurNET!`, en: (k, n, p) => `🐾 ${k} bought ${n} for ${p} kr on djurNET!`,
  es: (k, n, p) => `🐾 ¡${k} ha comprado a ${n} por ${p} kr en djurNET!`, de: (k, n, p) => `🐾 ${k} hat ${n} für ${p} kr auf djurNET gekauft!`,
  fr: (k, n, p) => `🐾 ${k} a acheté ${n} pour ${p} kr sur djurNET !`, pl: (k, n, p) => `🐾 ${k} kupuje ${n} za ${p} kr na djurNET!`,
  it: (k, n, p) => `🐾 ${k} ha comprato ${n} per ${p} kr su djurNET!`, pt: (k, n, p) => `🐾 ${k} comprou ${n} por ${p} kr no djurNET!`,
};
const SLAG = new Set(['pengar', 'plagg', 'mobel', 'djur', 'mat', 'kort']), SAK_RE = /^[A-Za-z0-9_-]{1,32}$/;
// en gåva som servern godtar (spelet kontrollerar själv att saken finns när presenten öppnas)
function renGava(g) {
  if (!g || typeof g !== 'object' || !SLAG.has(g.slag)) return null;
  if (g.slag === 'pengar') { const n = Math.round(+g.n); return n > 0 && n <= 500 ? { slag: 'pengar', n } : null; }
  if (g.slag === 'mobel') return SAK_RE.test(String(g.k || '')) ? { slag: 'mobel', k: String(g.k), v: Math.max(0, Math.min(40, Math.round(+g.v || 0))) } : null;
  if (g.slag === 'mat') { const n = Math.round(+g.n || 1); return SAK_RE.test(String(g.id || '')) && n >= 1 && n <= 5 ? { slag: 'mat', id: String(g.id), n } : null; }
  if (g.slag === 'plagg') return SAK_RE.test(String(g.id || '')) ? { slag: 'plagg', id: String(g.id) } : null;
  if (g.slag === 'kort') return SAK_RE.test(String(g.id || '')) ? { slag: 'kort', id: String(g.id) } : null;   // 🃏 ett pixelkort (byteshandel)
  return SAK_RE.test(String(g.k || '')) ? { slag: 'djur', k: String(g.k) } : null;
}
const idag = () => new Date().toISOString().slice(0, 10);
// 💬 ett SMS: högst 120 tecken, inga styrtecken, inga länkar/e-post/telefonnummer (barn ska inte lämna ut kontaktuppgifter)
export function renSms(t) {
  let s = String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, '***').replace(/\b\S+\.(?:com|se|net|org|io|nu|app|gg|tv|me|co)\b\S*/gi, '***');
  s = s.replace(/\S+@\S+/g, '***').replace(/\+?\d(?:[\s-]?\d){5,}/g, '***');   // (minst sex siffror – mellanslaget efter numret står kvar)
  return [...s].slice(0, 120).join('');
}
const STEXT = { sv: (n, t) => `💬 ${n}: ${t}` };
// ISO-veckan (UTC) som "2026-W42"; forra = veckan innan
export const veckaStart = (t = Date.now()) => { const d = new Date(t), dag = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag); };
export function vecka(t = Date.now(), forra = false) {
  const d = new Date(t - (forra ? 7 * 864e5 : 0)), dag = (d.getUTCDay() + 6) % 7;
  const tor = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag + 3));
  const ar = tor.getUTCFullYear(), forsta = new Date(Date.UTC(ar, 0, 4));
  const v = 1 + Math.round(((tor - forsta) / 864e5 - 3 + ((forsta.getUTCDay() + 6) % 7)) / 7);
  return `${ar}-W${String(v).padStart(2, '0')}`;
}
// figurens utseende för statyn: bara korta strängar, tal och sant/falskt under enkla nycklar
export function renLook(l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const ut = {};
  for (const [k, v] of Object.entries(l).slice(0, 80)) {
    if (!/^[A-Za-z0-9]{1,16}$/.test(k)) continue;
    if (typeof v === 'string' && v.length <= 24 && !/[<>\u0000-\u001f]/.test(v)) ut[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) ut[k] = v;
    else if (typeof v === 'boolean' || v === null) ut[k] = v;
  }
  return JSON.stringify(ut).length <= 2000 ? ut : null;
}
export async function raknaPresent(env, vid, namn, look, t = Date.now()) {
  const k = `vs:${vecka(t)}:${vid}`, gammal = await env.KBK.getWithMetadata(k, 'json');
  const n = (gammal.metadata?.n | 0) + 1;
  await env.KBK.put(k, JSON.stringify(renLook(look) || gammal.value || {}), { metadata: { n, namn, t }, expirationTtl: 60 * 60 * 24 * 15 });
}
// veckans topplista ur räkningen: flest presenter, och vid lika den som kom dit först
async function etta(env, v) {
  let bast = null;
  for (const k of await lista(env, `vs:${v}:`)) {
    const m = k.metadata || {};
    if (!bast || (m.n | 0) > bast.n || ((m.n | 0) === bast.n && (m.t || 0) < bast.t)) bast = { key: k.name, n: m.n | 0, namn: m.namn || '?', t: m.t || 0 };
  }
  return bast && bast.n > 0 ? bast : null;
}
export async function staty(env, t = Date.now()) {
  const fv = vecka(t, true), nv = vecka(t);
  let forra = await env.KBK.get(`vstaty:${fv}`, 'json');
  if (!forra) {
    const b = await etta(env, fv);
    forra = b ? { namn: b.namn, n: b.n, vecka: fv, look: (await env.KBK.get(b.key, 'json')) || {} } : { tom: true, vecka: fv };
    await env.KBK.put(`vstaty:${fv}`, JSON.stringify(forra), { expirationTtl: 60 * 60 * 24 * 40 });
  }
  let nu = await env.KBK.get(`vstatynu:${nv}`, 'json');
  if (!nu) { const b = await etta(env, nv); nu = b ? { namn: b.namn, n: b.n } : { tom: true }; await env.KBK.put(`vstatynu:${nv}`, JSON.stringify(nu), { expirationTtl: 600 }); }
  return { forra: forra.tom ? null : forra, nu: nu.tom ? null : nu };
}
// ---------- 🏆 veckans djurutställning ----------
const UT_MAX = 40, UT_PAUS_S = 20, UT_NYA = 30, UT_TTL = 60 * 60 * 24 * 45, VECKA_RE = /^\d{4}-W\d{2}$/, UTH_RE = /^[0-9a-f]{12}$/;
export async function utHash(vid) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('utst:' + vid)));
  return [...d.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
// poängen som servern godtar: heltal inom gränserna, känd art och ras (null = trasigt)
export function renUtst(d) {
  const heltal = (v, a, b) => { const n = typeof v === 'number' ? v : NaN; return Number.isInteger(n) && n >= a && n <= b ? n : null; };
  const show = heltal(d?.show, 10, 100), skotsel = heltal(d?.skotsel, 0, 30), tricks = heltal(d?.tricks, 0, 30);
  if (show === null || skotsel === null || tricks === null || !ARTER.has(d.art) || !RAS_RE.test(String(d.ras || ''))) return null;
  return { show, skotsel, tricks, p: show + skotsel + tricks, art: d.art, ras: String(d.ras) };
}
// → [status, svar]
export async function utstPoang(env, d, { nu = Date.now(), ip = '' } = {}) {
  const r = renUtst(d);
  if (!r) return [400, { ok: false, fel: 'trasig poäng' }];
  // en figur som servern inte känner: adressgränsen kollas innan något skrivs (vanAuth sparar annars vh: för varje nytt vid)
  if (VID_RE.test(String(d?.vid || '')) && !(await env.KBK.get(`vh:${d.vid}`))) {
    const ik = `utvh:${idag()}:${(await utHash('ip:' + (ip || 'okand')))}`, n = +(await env.KBK.get(ik)) || 0;
    if (n >= UT_NYA) return [429, { ok: false, fel: 'för många i dag' }];
    await env.KBK.put(ik, String(n + 1), { expirationTtl: 60 * 60 * 48 });
  }
  const jag = await vanAuth(env, { vid: d?.vid, hemlig: d?.hemlig, nu });   // (inget namn skickas och inget sparas)
  if (!jag) return [403, { ok: false, fel: 'fel nyckel' }];
  // mot fusk med nya figurer: bara figurer som fanns innan veckan började kommer med i topplistan (de nya räknas från nästa vecka)
  const ok = !jag.ny && (jag.t || 0) < veckaStart(nu);
  const v = vecka(nu), k = `ut:${v}:${jag.vid}`, h = await utHash(jag.vid);
  const gammal = (await env.KBK.getWithMetadata(k)).metadata;
  if (gammal && (gammal.p | 0) >= r.p) return [200, { ok: true, vecka: v, h, bast: gammal.p | 0, ny: false }];
  if (gammal && nu - (+gammal.t || 0) < UT_PAUS_S * 1000) return [429, { ok: false, fel: 'för tätt' }];
  if (gammal && (gammal.n | 0) >= UT_MAX) return [429, { ok: false, fel: 'för många i veckan' }];
  if (!gammal) {   // en ny deltagare: högst UT_NYA om dagen från samma adress
    const ik = `utip:${idag()}:${(await utHash('ip:' + (ip || 'okand')))}`, n = +(await env.KBK.get(ik)) || 0;
    if (n >= UT_NYA) return [429, { ok: false, fel: 'för många i dag' }];
    await env.KBK.put(ik, String(n + 1), { expirationTtl: 60 * 60 * 48 });
  }
  await env.KBK.put(k, '1', { metadata: { p: r.p, s: r.show, sk: r.skotsel, tr: r.tricks, a: r.art, r: r.ras, h, t: nu, n: (gammal?.n | 0) + 1, ...(ok ? {} : { x: 1 }) }, expirationTtl: UT_TTL });
  return [200, { ok: true, vecka: v, h, bast: r.p, ny: true }];
}
export async function utstTopp(env, v, h = '', nu = Date.now()) {
  const nuV = vecka(nu);
  v = v || nuV;
  if (!VECKA_RE.test(v) || v > nuV || v < vecka(nu - 6 * 7 * 864e5)) return [400, { ok: false, fel: 'okänd vecka' }];   // (spelet frågar bara om den här och förra veckan)
  const slut = v < nuV, ck = `utopp:${v}:${slut ? 'slut' : 'nu'}`;
  let c = await env.KBK.get(ck, 'json');
  if (!c) {
    const alla = (await lista(env, `ut:${v}:`)).map((x) => x.metadata).filter((m) => m && !m.x && (m.p | 0) > 0 && UTH_RE.test(String(m.h || '')))
      .sort((a, b) => b.p - a.p || (a.t || 0) - (b.t || 0));
    c = { antal: alla.length, topp: alla.slice(0, 10).map((m, i) => ({ plats: i + 1, h: m.h, a: m.a, r: m.r, p: m.p, s: m.s, sk: m.sk, tr: m.tr })), alla: alla.map((m) => [m.h, m.p]) };
    await env.KBK.put(ck, JSON.stringify(c), { expirationTtl: slut && c.antal ? UT_TTL : 300 });   // (en tom lista sparas bara kort)
  }
  const i = UTH_RE.test(h) ? c.alla.findIndex((x) => x[0] === h) : -1;
  return [200, { ok: true, vecka: v, slut, antal: c.antal, topp: c.topp, ...(i >= 0 ? { min: { plats: i + 1, p: c.alla[i][1] } } : {}) }];
}
const namnRen = (v) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || '?';
const sha = async (t) => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t))));
// vid + hemlig stämmer? Första gången tar figuren sitt vid (sparar hemlighetens sha256). Namnet uppdateras när det ändrats.
async function vanAuth(env, d) {
  const vid = String(d.vid || ''), hem = String(d.hemlig || '');
  if (!VID_RE.test(vid) || !HEM_RE.test(hem)) return null;
  const h = await sha(hem), namn = d.namn !== undefined ? namnRen(d.namn) : null;
  const rad = await env.KBK.get(`vh:${vid}`, 'json');
  if (rad && rad.h !== h) return null;
  if (!rad || (namn && rad.n !== namn)) await env.KBK.put(`vh:${vid}`, JSON.stringify({ h, n: namn || rad?.n || '?', t: rad ? rad.t : (+d.nu || Date.now()) }));   // (t = när figuren tog sitt vid; gamla rader saknar t)
  return { vid, namn: namn || rad?.n || '?', t: rad ? (+rad.t || 0) : (+d.nu || Date.now()), ny: !rad };
}
async function lista(env, prefix) {
  const ut = []; let cursor;
  do { const sida = await env.KBK.list({ prefix, cursor }); ut.push(...sida.keys); cursor = sida.list_complete ? null : sida.cursor; } while (cursor);
  return ut;
}

// ---------- Apples token (ES256-JWT, giltig i en timme – vi gör en ny var 50:e minut) ----------
// ETT token åt alla: utskicket skickar till 40 telefoner samtidigt, och förut gjorde varje anrop ett eget token innan det
// första var klart. Apple svarade då 429 TooManyProviderTokenUpdates och en tredjedel fick ingen notis (23 dec 2026).
// Därför delar samtidiga anrop samma löfte, och tokenet ligger i KV så att serverns andra instanser använder samma.
let jwt = null, jwtT = 0, jwtVag = null;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const JWT_LIV = 50 * 60;
async function nyJwt(env, now) {
  const delad = await env.KBK.get('apns:jwt', 'json').catch(() => null);
  if (delad?.jwt && delad.kid === env.APNS_KEY_ID && now - delad.t < JWT_LIV) { jwt = delad.jwt; jwtT = delad.t; return jwt; }
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const huvud = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), kropp = enc({ iss: env.TEAM_ID, iat: now });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${huvud}.${kropp}`));
  jwt = `${huvud}.${kropp}.${b64u(sig)}`; jwtT = now;
  await env.KBK.put('apns:jwt', JSON.stringify({ jwt, t: now, kid: env.APNS_KEY_ID }), { expirationTtl: JWT_LIV }).catch(() => {});
  return jwt;
}
function apnsJwt(env) {
  const now = Math.floor(Date.now() / 1000);
  if (jwt && now - jwtT < JWT_LIV) return jwt;
  return (jwtVag ||= nyJwt(env, now).finally(() => { jwtVag = null; }));
}
async function skicka(env, token, text, { title = 'KBK', glom = `tok:${token}`, grupp = '', data = null } = {}) {
  const host = env.APNS_HOST || 'https://api.push.apple.com';
  const forsok = async () => fetch(`${host}/3/device/${token}`, {
    method: 'POST',
    headers: {
      authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC || 'io.eightbitcat.pixelcity',
      'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 3600),
      'content-type': 'application/json', ...(grupp ? { 'apns-collapse-id': grupp } : {}),
    },
    body: JSON.stringify({ aps: { alert: { title, body: text }, sound: 'default', ...(grupp ? { 'thread-id': grupp } : {}) }, ...(data || {}) }),   // (data: appen läser den när man trycker på notisen)
  });
  // 429 och 5xx är tillfälliga: vänta lite och försök igen med samma token (högst två gånger)
  let r = await forsok();
  for (let i = 0; i < 2 && (r.status === 429 || r.status >= 500); i++) { await r.body?.cancel?.(); await new Promise((f) => setTimeout(f, (env.APNS_VANTA ?? 1500) * (i + 1))); r = await forsok(); }
  if (r.status !== 200) {
    const fel = await r.json().catch(() => ({}));
    // telefonen finns inte längre (appen borttagen, ny telefon) → glöm pushkoden
    if (r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(fel.reason || '')) await env.KBK.delete(glom);
    return { status: r.status, reason: fel.reason || '' };
  }
  return { status: 200 };
}
async function allaTelefoner(env) {
  const ut = []; let cursor;
  do {
    const sida = await env.KBK.list({ prefix: 'tok:', cursor });
    for (const k of sida.keys) ut.push({ token: k.name.slice(4), ...(k.metadata || {}) });
    cursor = sida.list_complete ? null : sida.cursor;
  } while (cursor);
  return ut;
}

// 💌 ÖNSKEMÅLEN (Carl 18 dec: «en knapp på första sidan med önskemål … en kö med önskemål, att man kan skapa ett eget»).
// Spelarna skickar in ett önskemål (js/core/onskemal.js). Det syns för andra först när det är granskat (tools/onskemal.mjs
// med nyckeln ONSKE_NYCKEL) – spelet är för barn, så fri text visas aldrig ogranskad. Kön visar de granskade med status
// (I kön → Byggs → Klart) och hjärtan. «Uppfyllda» är berättelser med bilder: vem som önskade och vad hen fick.
//   ow:<oid>   – ett önskemål, metadata { s: status, t, n: namn, h: hjärtan, v: visad text, x: svar, ver } (värdet = originaltexten + vem)
//   owh:<vem>:<oid> – ett hjärta · owm:<vem>:<oid> – mitt eget · owr:<vem>:<dag> – antal inskickade i dag · ou:<id> – en
//   uppfylld berättelse (JSON). Metadata får vara högst 1 kB, så texten där är kortad (o: 140, v: 200 tecken).
// 🥇🥈 GULD- OCH SILVERHJÄRTAN (Carl 19 dec: «att man kan köpa ett guldhjärta och ett silverhjärta, då gör vi fixarna
// direkt … de måste skickas som mejl»). Köpet görs i appen (js/core/kop.js, förbrukningsvaror onske.silver/guld/diamant) och
// spelet skickar Apples signerade kvitto hit (POST /onskemal/guld {vem, oid, jws}). Kvittot kontrolleras mot Apples rot
// (apple-jws.js), varje transaktion räknas en gång (owk:<transaktion>), önskemålet får d/g/si (diamant/guld/silver) i metadata och
// flyttas fram i kön (diamant före guld före silver före vanliga hjärtan – 💎 Carl 22 dec), och ett mejl går direkt till 8bitcat (bindningen MEJL,
// Cloudflare Email Routing). Går mejlet inte iväg finns köpet ändå i owk: (tools/onskemal.mjs kop).
// Hjärtat kan ges till vilket önskemål som helst i kön, också någon annans (Carl 22 dec: «lyfta andras förslag i listan»).
// Mejlet säger vem som önskade och vem som gav hjärtat (givarens smeknamn från hens egna önskemål).
const OSTAT = ['granskas', 'ko', 'byggs', 'klart', 'nej'];
const VEM_RE = /^[a-z0-9-]{6,64}$/i;
const rensa = (t, max) => String(t || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// köns ordning (samma som js/core/onskemal.js vyKo): öppet före klart, diamant, guld, silver, det som byggs, hjärtan, nyast
const koOrdning = (a, b) => ((a.status === 'klart') - (b.status === 'klart')) || (b.diamant - a.diamant) || (b.guld - a.guld) || (b.silver - a.silver)
  || ((b.status === 'byggs') - (a.status === 'byggs')) || (b.hjartan - a.hjartan) || (b.t - a.t);
async function onskeLista(env) {
  const ut = []; let cursor;
  do {
    const sida = await env.KBK.list({ prefix: 'ow:', cursor });
    for (const k of sida.keys) ut.push({ oid: k.name.slice(3), ...(k.metadata || {}) });
    cursor = sida.list_complete ? null : sida.cursor;
  } while (cursor);
  return ut;
}
async function uppfyllda(env) {
  const ut = []; const sida = await env.KBK.list({ prefix: 'ou:' });
  for (const k of sida.keys) { const u = await env.KBK.get(k.name, 'json'); if (u) ut.push(u); }
  return ut.sort((a, b) => (b.t || 0) - (a.t || 0));
}
async function onskemal(vad, d, env) {
  const vem = VEM_RE.test(String(d.vem || '')) ? String(d.vem) : '';
  if (vad === 'lista') {
    const alla = await onskeLista(env);
    const mina = vem ? new Set((await env.KBK.list({ prefix: `owm:${vem}:` })).keys.map((k) => k.name.split(':')[2])) : new Set();
    const hjartan = vem ? new Set((await env.KBK.list({ prefix: `owh:${vem}:` })).keys.map((k) => k.name.split(':')[2])) : new Set();
    const ko = alla.filter((o) => ['ko', 'byggs', 'klart'].includes(o.s)).map((o) => ({ oid: o.oid, text: o.v, namn: o.n, status: o.s, hjartan: o.h | 0, mitt: hjartan.has(o.oid), svar: o.x || '', ver: o.ver || '', t: o.t, diamant: o.d | 0, guld: o.g | 0, silver: o.si | 0 })).sort(koOrdning);
    const egna = alla.filter((o) => mina.has(o.oid)).map((o) => ({ oid: o.oid, text: o.v || o.o || '', status: o.s, svar: o.x || '', t: o.t, diamant: o.d | 0, guld: o.g | 0, silver: o.si | 0 }));
    return svar({ ok: true, ko, mina: egna, uppfyllda: await uppfyllda(env) });
  }
  if (vad === 'ny') {
    const text = rensa(d.text, 280), namn = rensa(d.namn, 20);
    if (!vem) return svar({ ok: false, fel: 'saknar vem' }, 400);
    if (text.length < 4) return svar({ ok: false, fel: 'för kort' }, 400);
    const dag = new Date().toISOString().slice(0, 10), rk = `owr:${vem}:${dag}`, n = +(await env.KBK.get(rk)) || 0;
    if (n >= 3) return svar({ ok: false, fel: 'max tre om dagen' }, 429);
    await env.KBK.put(rk, String(n + 1), { expirationTtl: 172800 });
    const oid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t = Date.now();
    await env.KBK.put(`ow:${oid}`, JSON.stringify({ text, namn, vem, sprak: rensa(d.sprak, 5), t }), { metadata: { s: 'granskas', t, n: namn, h: 0, o: text.slice(0, 140) } });
    await env.KBK.put(`owm:${vem}:${oid}`, '1');
    return svar({ ok: true, oid });
  }
  if (vad === 'hjarta') {
    const oid = rensa(d.oid, 20), k = `ow:${oid}`;
    if (!vem) return svar({ ok: false, fel: 'saknar vem' }, 400);
    const o = await env.KBK.getWithMetadata(k);
    if (!o.value || !['ko', 'byggs'].includes(o.metadata?.s)) return svar({ ok: false, fel: 'finns inte' }, 404);
    const hk = `owh:${vem}:${oid}`, har = await env.KBK.get(hk);
    const m = { ...o.metadata, h: Math.max(0, (o.metadata.h | 0) + (har ? -1 : 1)) };
    if (har) await env.KBK.delete(hk); else await env.KBK.put(hk, '1');
    await env.KBK.put(k, o.value, { metadata: m });
    return svar({ ok: true, hjartan: m.h, mitt: !har });
  }
  if (vad === 'guld') return guldHjarta(d, vem, env);
  // granskning (tools/onskemal.mjs): kräver nyckeln
  if (!env.ONSKE_NYCKEL || d.nyckel !== env.ONSKE_NYCKEL) return svar({ ok: false, fel: 'nekad' }, 403);
  if (vad === 'alla') {
    const alla = await onskeLista(env);
    for (const o of alla) { const v = await env.KBK.get(`ow:${o.oid}`, 'json'); o.original = v?.text || ''; o.sprak = v?.sprak || ''; }
    return svar({ ok: true, alla, uppfyllda: await uppfyllda(env) });
  }
  if (vad === 'satt') {
    const oid = rensa(d.oid, 20), k = `ow:${oid}`, o = await env.KBK.getWithMetadata(k);
    if (!o.value) return svar({ ok: false, fel: 'finns inte' }, 404);
    const m = { ...o.metadata };
    if (d.status) { if (!OSTAT.includes(d.status)) return svar({ ok: false, fel: 'okänd status' }, 400); m.s = d.status; }
    if (d.text != null) m.v = rensa(d.text, 200);
    if (d.namn != null) m.n = rensa(d.namn, 20);
    if (d.svar != null) m.x = rensa(d.svar, 200);
    if (d.ver != null) m.ver = rensa(d.ver, 12);
    if (m.s !== 'granskas' && !m.v) m.v = rensa(JSON.parse(o.value).text, 200);   // (godkänt utan omskrivning: originaltexten visas)
    // avslaget («nej»): skribenten ser «Inte just nu» i två veckor, sedan raderas det (integritet.html: det som inte godkänns raderas)
    await env.KBK.put(k, o.value, { metadata: m, ...(m.s === 'nej' ? { expirationTtl: 14 * 86400 } : {}) });
    return svar({ ok: true, oid, ...m });
  }
  if (vad === 'skapa') {   // ett önskemål som kom på annat sätt (mejl, recension) – läggs in färdiggranskat
    const text = rensa(d.text, 200), namn = rensa(d.namn, 20), s = OSTAT.includes(d.status) ? d.status : 'ko';
    if (text.length < 4) return svar({ ok: false, fel: 'för kort' }, 400);
    const oid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t = +d.t || Date.now();
    await env.KBK.put(`ow:${oid}`, JSON.stringify({ text, namn, vem: 'granskare', sprak: rensa(d.sprak, 5), t }),
      { metadata: { s, t, n: namn, h: 0, o: text.slice(0, 140), v: text, x: rensa(d.svar, 200), ver: rensa(d.ver, 12) } });
    return svar({ ok: true, oid });
  }
  if (vad === 'mejltest') { const ok = await mejla(env, '✉️ Pixelcity: testmejl från önskemålen', 'Det här är ett testmejl från pixelcity-kbk. Kommer det fram, kommer mejlen om silver-, guld- och diamanthjärtan också fram.'); return svar({ ok, ...(ok ? {} : { fel: mejlFel }) }); }
  if (vad === 'kop') {   // alla köpta silver-, guld- och diamanthjärtan, nyast först
    const ut = []; let cursor;
    do { const sida = await env.KBK.list({ prefix: 'owk:', cursor }); for (const k of sida.keys) { const v = await env.KBK.get(k.name, 'json'); if (v) ut.push({ tx: k.name.slice(4), ...v }); } cursor = sida.list_complete ? null : sida.cursor; } while (cursor);
    return svar({ ok: true, kop: ut.sort((a, b) => b.t - a.t) });
  }
  if (vad === 'bort') { const oid = rensa(d.oid, 20); await env.KBK.delete(`ow:${oid}`); return svar({ ok: true }); }
  if (vad === 'uppfylld') {   // en berättelse: { id, namn, datum, onskan: [text], fick: [{ text, bild }], ver, t }
    const u = d.uppfylld || {}, id = rensa(u.id, 32);
    if (!/^[a-z0-9-]{2,32}$/.test(id)) return svar({ ok: false, fel: 'id' }, 400);
    if (d.bort) { await env.KBK.delete(`ou:${id}`); return svar({ ok: true }); }
    await env.KBK.put(`ou:${id}`, JSON.stringify({ id, namn: rensa(u.namn, 20), datum: rensa(u.datum, 20), citat: rensa(u.citat, 600),
      onskan: (u.onskan || []).slice(0, 12).map((x) => rensa(x, 120)), fick: (u.fick || []).slice(0, 12).map((f) => ({ text: rensa(f.text, 160), bild: /^assets\/onskemal\/[a-z0-9-]+\.(jpg|png)$/.test(f.bild || '') ? f.bild : '' })),
      ver: rensa(u.ver, 12), t: +u.t || Date.now() }));
    return svar({ ok: true, id });
  }
  return svar({ ok: false, fel: 'okänd väg' }, 404);
}

const ONSKE_SKU = { 'io.eightbitcat.pixelcity.onske.diamant': 'diamant', 'io.eightbitcat.pixelcity.onske.guld': 'guld', 'io.eightbitcat.pixelcity.onske.silver': 'silver' };
const ONSKE_NIVA = { diamant: { nyckel: 'd', namn: '💎 Diamanthjärta', ett: '💎 Ett diamanthjärta' }, guld: { nyckel: 'g', namn: '🥇 Guldhjärta', ett: '🥇 Ett guldhjärta' }, silver: { nyckel: 'si', namn: '🥈 Silverhjärta', ett: '🥈 Ett silverhjärta' } };
async function guldHjarta(d, vem, env) {
  if (!vem) return svar({ ok: false, fel: 'saknar vem' }, 400);
  let tx;
  try { tx = await kontrolleraKop(d.jws, { rotar: [APPLE_ROT_G3, ...(env.TEST_ROT ? [env.TEST_ROT] : [])] }); }
  catch (e) { return svar({ ok: false, fel: 'kvittot håller inte', orsak: String(e?.message || e).slice(0, 60) }, 403); }
  const niva = ONSKE_SKU[tx?.productId];
  if (tx?.bundleId !== (env.TOPIC || 'io.eightbitcat.pixelcity') || !niva) return svar({ ok: false, fel: 'fel vara' }, 400);
  if (tx.revocationDate) return svar({ ok: false, fel: 'återbetalt' }, 400);
  const txid = rensa(tx.transactionId, 40), kk = `owk:${txid}`;
  if (!txid) return svar({ ok: false, fel: 'saknar transaktion' }, 400);
  const fore = await env.KBK.get(kk, 'json');
  if (fore) return svar({ ok: true, redan: true, niva: fore.niva, oid: fore.oid });   // (samma köp skickat igen: räknas inte två gånger)
  const oid = rensa(d.oid, 20), k = `ow:${oid}`, o = oid ? await env.KBK.getWithMetadata(k) : { value: null };
  const N = ONSKE_NIVA[niva];
  let m = null, orig = null;
  if (o.value && !['nej', 'klart'].includes(o.metadata?.s)) {
    m = { ...o.metadata, [N.nyckel]: (o.metadata[N.nyckel] | 0) + 1 };
    await env.KBK.put(k, o.value, { metadata: m });
    try { orig = JSON.parse(o.value); } catch { /* trasigt */ }
  }
  // vem som gav hjärtat (Carl 22 dec: «så man kan lyfta andras förslag»): hjärtat kan ligga på någon annans önskemål, så
  // givarens smeknamn tas från givarens egna önskemål (owm:<vem>:…) – inget nytt sparas om spelaren
  const egen = !!(m && orig && orig.vem === vem);
  let givare = egen ? rensa(orig.namn, 20) : '';
  if (!givare) {
    for (const k of (await env.KBK.list({ prefix: `owm:${vem}:` })).keys.slice(0, 20)) {
      const x = await env.KBK.getWithMetadata(`ow:${k.name.split(':')[2]}`);
      if (x.metadata?.n) { givare = rensa(x.metadata.n, 20); break; }
    }
  }
  const post = { oid: m ? oid : '', niva, vem, miljo: rensa(tx.environment, 12), t: Date.now(), text: orig?.text || '', namn: orig?.namn || '', givare, egen, status: m?.s || '', mejlad: false };
  await env.KBK.put(kk, JSON.stringify(post));
  post.mejlad = await mejla(env, `${N.namn}: ${post.text ? post.text.slice(0, 60) : '(inget önskemål valt)'}`, [
    `${N.ett} har köpts i Pixelcity.`, '',
    `Önskemålet: ${post.text || '(inget önskemål valt – hjärtat ligger hos spelaren)'}`,
    m ? `Önskat av: ${post.namn || '(inget smeknamn)'}` : '',
    `Hjärtat gavs av: ${givare || '(inget smeknamn)'}${m ? (egen ? ' – på sitt eget önskemål' : ' – på någon annans önskemål') : ''}`,
    m ? `Status: ${m.s} · hjärtan ${m.h | 0} · diamant ${m.d | 0} · guld ${m.g | 0} · silver ${m.si | 0}` : '',
    oid && m ? `Id: ${oid}  →  node tools/onskemal.mjs status ${oid} byggs` : '',
    `Transaktion: ${txid} (${post.miljo || 'okänd miljö'})`,
    `Spelarens id: ${vem}`,
  ].filter((x) => x !== '').join('\n'));
  if (post.mejlad) await env.KBK.put(kk, JSON.stringify(post));
  return svar({ ok: true, niva, oid: post.oid, diamant: m?.d | 0, guld: m?.g | 0, silver: m?.si | 0 });
}
// ✉️ ett mejl till 8bitcat via Cloudflare Email Routing (bindningen MEJL i wrangler.toml, avsändaren på 8bitcat.io)
let mejlFel = '';   // (senaste felet – visas av /onskemal/mejltest)
async function mejla(env, amne, text) {
  if (!env.MEJL || !env.MEJL_TILL) { mejlFel = 'ingen bindning'; return false; }
  try {
    const EM = env.__EmailMessage || (await import('cloudflare:email')).EmailMessage;
    const fran = env.MEJL_FRAN || 'onskemal@8bitcat.io';
    const b64u = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
    const kropp = b64u(text).replace(/.{76}/g, '$&\r\n');
    const raw = [`From: Pixelcity <${fran}>`, `To: ${env.MEJL_TILL}`, `Subject: =?UTF-8?B?${b64u(amne)}?=`, `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}@8bitcat.io>`, 'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', kropp].join('\r\n');
    await env.MEJL.send(new EM(fran, env.MEJL_TILL, raw));
    mejlFel = '';
    return true;
  } catch (e) { mejlFel = String(e?.message || e).slice(0, 200); return false; }
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/staty') return svar({ ok: true, ...(await staty(env)) });
    if (req.method === 'GET' && url.pathname === '/utst/topp') { const [st, s] = await utstTopp(env, url.searchParams.get('vecka') || '', url.searchParams.get('h') || ''); return svar(s, st); }
    if (req.method === 'GET' && url.pathname === '/') return svar({ ok: true, telefoner: (await allaTelefoner(env)).length, vantelefoner: (await lista(env, 'vp:')).length });
    if (req.method !== 'POST') return svar({ ok: false, fel: 'bara POST' }, 405);
    let d = {};
    try { d = await req.json(); } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (url.pathname.startsWith('/onskemal/')) return onskemal(url.pathname.slice(10), d, env);
    if (url.pathname === '/utst/poang') { const [st, s] = await utstPoang(env, d, { ip: req.headers.get('cf-connecting-ip') || '' }); return svar(s, st); }

    if (url.pathname === '/registrera') {
      const p = spelare(d.nr, d.namn);
      if (!p) return svar({ ok: false, fel: 'stämmer inte med laget' }, 403);
      if (!TOKEN_RE.test(String(d.token || ''))) return svar({ ok: false, fel: 'ogiltig pushkod' }, 400);
      const lang = TEXT[d.lang] ? d.lang : 'sv';
      await env.KBK.put(`tok:${String(d.token).toLowerCase()}`, '1', { metadata: { nr: p[0], lang } });
      return svar({ ok: true, nr: p[0] });
    }
    if (url.pathname === '/avregistrera') {
      if (TOKEN_RE.test(String(d.token || ''))) await env.KBK.delete(`tok:${String(d.token).toLowerCase()}`);
      return svar({ ok: true });
    }
    if (url.pathname === '/inne') {
      const p = spelare(d.nr, d.namn);
      if (!p) return svar({ ok: false, fel: 'stämmer inte med laget' }, 403);
      const [nr, namn] = p;
      if (await env.KBK.get(`inne:${nr}`)) return svar({ ok: true, skickade: 0, sparr: true });
      await env.KBK.put(`inne:${nr}`, '1', { expirationTtl: SPARR_S });
      const egen = String(d.token || '').toLowerCase();
      const till = (await allaTelefoner(env)).filter((t) => t.nr !== nr && t.token !== egen);
      const jobb = Promise.all(till.map((t) => skicka(env, t.token, (TEXT[t.lang] || TEXT.sv)(`${namn} ${nr}`)).catch((e) => ({ status: 0, reason: String(e) }))));
      if (d.vanta) { const res = await jobb; return svar({ ok: true, skickade: till.length, svar: res }); }   // (testerna väntar in svaren)
      ctx.waitUntil(jobb);
      return svar({ ok: true, skickade: till.length });
    }
    // ---------- 📣 utskick till alla (Carl 2026-12-09: "att de får notis när vi släpper nya saker") ----------
    // Varje telefon där spelaren har sagt ja till notiser registrerar sin pushkod här (js/net/allapush.js), utan namn
    // och utan figur: ap:<pushkod> = '1', metadata { lang, d: dagen }. Utskicket körs av app/tools/utskick.mjs med
    // hemligheten UTSKICK_HEMLIG (bara i Cloudflare och i app/.secrets): /alla/lista ger alla telefoner som har sagt ja
    // (också vännernas och lagets telefoner – en telefon räknas en gång), /alla/skicka skickar en omgång om högst 40.
    //   POST /alla/registrera   {token, lang}                       → { ok }
    //   POST /alla/avregistrera {token}                             → { ok }
    //   POST /alla/lista        {hemlig}                            → { ok, telefoner: [{ token, lang, glom }] }
    //   POST /alla/skicka       {hemlig, titel, text, telefoner}    → { ok, skickade, borta, fel, orsaker: {'<status> <reason>': antal} }  (titel/text: { sv, en, … })
    if (url.pathname.startsWith('/alla/')) {
      if (url.pathname === '/alla/registrera') {
        if (!TOKEN_RE.test(String(d.token || ''))) return svar({ ok: false, fel: 'ogiltig pushkod' }, 400);
        const lang = VTEXT[d.lang] ? d.lang : 'en';
        await env.KBK.put(`ap:${String(d.token).toLowerCase()}`, '1', { metadata: { lang, d: new Date().toISOString().slice(0, 10) }, expirationTtl: 60 * 60 * 24 * 400 });
        return svar({ ok: true });
      }
      if (url.pathname === '/alla/avregistrera') {
        if (TOKEN_RE.test(String(d.token || ''))) await env.KBK.delete(`ap:${String(d.token).toLowerCase()}`);
        return svar({ ok: true });
      }
      if (!env.UTSKICK_HEMLIG || String(d.hemlig || '') !== String(env.UTSKICK_HEMLIG)) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      if (url.pathname === '/alla/lista') {
        const tel = new Map();   // pushkod → { token, lang, glom } (ap: först – där står språket spelaren har nu)
        for (const k of await lista(env, 'ap:')) tel.set(k.name.slice(3), { token: k.name.slice(3), lang: k.metadata?.lang || 'en', glom: k.name });
        for (const k of await lista(env, 'vp:')) { const token = k.name.split(':')[2]; if (token && !tel.has(token)) tel.set(token, { token, lang: k.metadata?.lang || 'en', glom: k.name }); }
        for (const k of await lista(env, 'tok:')) { const token = k.name.slice(4); if (token && !tel.has(token)) tel.set(token, { token, lang: k.metadata?.lang || 'sv', glom: k.name }); }
        return svar({ ok: true, telefoner: [...tel.values()] });
      }
      if (url.pathname === '/alla/skicka') {
        const titel = d.titel && typeof d.titel === 'object' ? d.titel : {}, text = d.text && typeof d.text === 'object' ? d.text : {};
        const pa = (o, lang) => String(o[lang] || o.en || o.sv || '').slice(0, 240);
        if (!pa(text, 'en')) return svar({ ok: false, fel: 'texten saknas' }, 400);
        const tel = (Array.isArray(d.telefoner) ? d.telefoner : []).filter((t) => t && TOKEN_RE.test(String(t.token || ''))).slice(0, 40);
        const res = await Promise.all(tel.map((t) => skicka(env, String(t.token).toLowerCase(), pa(text, t.lang), { title: pa(titel, t.lang) || 'Pixelcity', glom: /^(ap|vp|tok):[0-9a-f:]+$/i.test(String(t.glom || '')) ? String(t.glom) : `ap:${String(t.token).toLowerCase()}`, grupp: String(d.id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40), data: { nytt: 1 } }).catch((e) => ({ status: 0, reason: String(e) }))));
        const borta = res.filter((r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '')).length;
        const orsaker = {};   // vad Apple svarade för det som inte gick fram, räknat per svar (utan pushkoder)
        for (const r of res) if (r.status !== 200) { const k = `${r.status} ${String(r.reason || '').slice(0, 80)}`.trim(); orsaker[k] = (orsaker[k] || 0) + 1; }
        return svar({ ok: true, skickade: res.filter((r) => r.status === 200).length, borta, fel: res.filter((r) => r.status !== 200).length - borta, orsaker });
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }
    // ---------- 💛 vänner ----------
    if (url.pathname.startsWith('/van/')) {
      const jag = await vanAuth(env, d);
      if (!jag) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      const { vid } = jag;
      if (url.pathname === '/van/registrera') {
        if (!TOKEN_RE.test(String(d.token || ''))) return svar({ ok: false, fel: 'ogiltig pushkod' }, 400);
        const k = `vp:${vid}:${String(d.token).toLowerCase()}`, lang = VTEXT[d.lang] ? d.lang : 'sv';
        const fanns = await env.KBK.getWithMetadata(k);
        if (fanns.value === null || fanns.metadata?.lang !== lang) await env.KBK.put(k, '1', { metadata: { lang } });   // (skriver bara när något ändrats)
        return svar({ ok: true });
      }
      if (url.pathname === '/van/avregistrera') {
        if (TOKEN_RE.test(String(d.token || ''))) await env.KBK.delete(`vp:${vid}:${String(d.token).toLowerCase()}`);
        return svar({ ok: true });
      }
      if (url.pathname === '/van/vanner') {
        const ny = [...new Set((Array.isArray(d.vanner) ? d.vanner : []).map(String).filter((v) => VID_RE.test(v) && v !== vid))].slice(0, 100).sort();
        const gammal = (await env.KBK.get(`vl:${vid}`, 'json')) || [];
        if (JSON.stringify(gammal) !== JSON.stringify(ny)) { if (ny.length) await env.KBK.put(`vl:${vid}`, JSON.stringify(ny)); else await env.KBK.delete(`vl:${vid}`); }
        return svar({ ok: true, vanner: ny.length });
      }
      if (url.pathname === '/van/present') {
        const till = String(d.till || '');
        if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
        if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const gavor = (Array.isArray(d.gavor) ? d.gavor : []).map(renGava).filter(Boolean).slice(0, 3);
        const fri = !!d.fri;
        if (!fri && !gavor.length) return svar({ ok: false, fel: 'tom present' }, 400);
        const rk = `vf:${vid}:${till}:${idag()}`, r = (await env.KBK.get(rk, 'json')) || { n: 0, fri: false };
        if (r.n >= 3) return svar({ ok: false, fel: 'max tre presenter om dagen till samma vän' }, 429);
        if (fri && r.fri) return svar({ ok: false, fel: 'dagens vänskapspresent är redan skickad' }, 429);
        const bk = `vb:${till}`, lada = (await env.KBK.get(bk, 'json')) || [];
        if (lada.length >= 30) return svar({ ok: false, fel: 'brevlådan är full' }, 429);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        lada.push({ id, fran: jag.namn, fvid: vid, fri, gavor, t: Date.now() });
        await env.KBK.put(bk, JSON.stringify(lada), { expirationTtl: 60 * 60 * 24 * 30 });
        await env.KBK.put(rk, JSON.stringify({ n: r.n + 1, fri: r.fri || fri }), { expirationTtl: 60 * 60 * 48 });
        await raknaPresent(env, vid, jag.namn, d.look);   // 🗽 veckans snällaste (statyn i parken)
        // pushnotis till vännens telefoner
        const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (PTEXT[t.lang] || PTEXT.sv)(jag.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, id, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, id, skickade: tel.length });
      }
      if (url.pathname === '/van/sms') {
        const till = String(d.till || '');
        if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
        if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const text = renSms(d.text);
        if (!text) return svar({ ok: false, fel: 'tomt' }, 400);
        const tk = `vmt:${vid}:${idag()}`, rk = await env.KBK.get(tk, 'json');
        const rakn = rk && typeof rk === 'object' && rk.p && typeof rk.p === 'object' ? rk : { n: 0, p: {} };
        if ((rakn.p[till] | 0) >= 40 || (rakn.n | 0) >= 150) return svar({ ok: false, fel: 'för många meddelanden i dag' }, 429);
        const bk = `vm:${till}`, lada = (await env.KBK.get(bk, 'json')) || [];
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        lada.push({ id, fran: jag.namn, fvid: vid, text, t: Date.now() });
        await env.KBK.put(bk, JSON.stringify(lada.slice(-50)), { expirationTtl: 60 * 60 * 24 * 14 });
        rakn.n = (rakn.n | 0) + 1; rakn.p[till] = (rakn.p[till] | 0) + 1;
        await env.KBK.put(tk, JSON.stringify(rakn), { expirationTtl: 60 * 60 * 48 });
        const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        // (Kockduellens märkning sist i en utmaning, #kd:<rätt>:<tid>:<fel>, är till för spelet och syns inte i notisen)
        const syns = text.replace(/\s*#kd:[a-z]{1,24}:\d{1,5}:\d{1,3}/, '') || text;
        const kort = [...syns].length > 80 ? [...syns].slice(0, 79).join('') + '…' : syns;
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (STEXT[t.lang] || STEXT.sv)(jag.namn, kort), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `sms-${vid}` }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, id, text, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, id, text, skickade: tel.length });
      }
      // ---------- 💕 relationerna: dejter och att vara ihop (vännen är inte inne) ----------
      if (url.pathname === '/van/rel') {
        const till = String(d.till || '');
        if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
        const m = renRel(d.m);
        if (!m) return svar({ ok: false, fel: 'trasigt meddelande' }, 400);
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
        if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const tk = `vrt:${vid}:${idag()}`, rk = await env.KBK.get(tk, 'json');
        const rakn = rk && typeof rk === 'object' && rk.p && typeof rk.p === 'object' ? rk : { n: 0, p: {} };
        if ((rakn.p[till] | 0) >= 30 || (rakn.n | 0) >= 100) return svar({ ok: false, fel: 'för många i dag' }, 429);
        const bk = `vr:${till}`, lada = (await env.KBK.get(bk, 'json')) || [];
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        lada.push({ id, fran: jag.namn, fvid: vid, m, t: Date.now() });
        await env.KBK.put(bk, JSON.stringify(lada.slice(-50)), { expirationTtl: 60 * 60 * 24 * 14 });
        rakn.n = (rakn.n | 0) + 1; rakn.p[till] = (rakn.p[till] | 0) + 1;
        await env.KBK.put(tk, JSON.stringify(rakn), { expirationTtl: 60 * 60 * 48 });
        const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (t.lang === 'sv' ? RTEXT.sv : RTEXT.en)[relText(m)](jag.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `rel-${vid}`, data: { rel: vid, namn: jag.namn } }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, id, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, id, skickade: tel.length });
      }
      if (url.pathname === '/van/rel/hamta') return svar({ ok: true, rel: (await env.KBK.get(`vr:${vid}`, 'json')) || [] });
      if (url.pathname === '/van/rel/kvittera') {
        const ids = new Set((Array.isArray(d.ids) ? d.ids : []).map(String));
        const bk = `vr:${vid}`, lada = (await env.KBK.get(bk, 'json')) || [], kvar = lada.filter((x) => !ids.has(x.id));
        if (kvar.length !== lada.length) { if (kvar.length) await env.KBK.put(bk, JSON.stringify(kvar), { expirationTtl: 60 * 60 * 24 * 14 }); else await env.KBK.delete(bk); }
        return svar({ ok: true, kvar: kvar.length });
      }
      if (url.pathname === '/van/dock') {
        const till = String(d.till || '');
        if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
        if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const rk = `vdr:${vid}:${idag()}`, n = +(await env.KBK.get(rk)) || 0;
        if (n >= 40) return svar({ ok: false, fel: 'för många inbjudningar i dag' }, 429);
        await env.KBK.put(rk, String(n + 1), { expirationTtl: 60 * 60 * 48 });
        const bk = `vd:${till}`, nu = Date.now();
        const lada = ((await env.KBK.get(bk, 'json')) || []).filter((x) => x.fvid !== vid && nu - x.t < DOCK_TTL * 1000);
        const id = nu.toString(36) + Math.random().toString(36).slice(2, 7);
        lada.push({ id, fran: jag.namn, fvid: vid, t: nu });
        await env.KBK.put(bk, JSON.stringify(lada.slice(-5)), { expirationTtl: DOCK_TTL });
        const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (DOCKTEXT[t.lang] || DOCKTEXT.sv)(jag.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `dock-${vid}`, data: { dock: vid, namn: jag.namn, id } }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, id, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, id, skickade: tel.length });
      }
      if (url.pathname === '/van/dock/hamta') {   // inbjudningar som väntar (en inbjudan lämnas ut en gång)
        const bk = `vd:${vid}`, nu = Date.now();
        const lada = ((await env.KBK.get(bk, 'json')) || []).filter((x) => nu - x.t < DOCK_TTL * 1000);
        if (lada.length) await env.KBK.delete(bk);
        return svar({ ok: true, inbjudningar: lada });
      }
      // ---------- 🏠 flytta ihop: fråga en vän som inte är inne ----------
      if (url.pathname === '/van/sambo') {
        const till = String(d.till || '');
        if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
        if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const rk = `vsr:${vid}:${idag()}`, n = +(await env.KBK.get(rk)) || 0;
        if (n >= 10) return svar({ ok: false, fel: 'för många frågor i dag' }, 429);
        await env.KBK.put(rk, String(n + 1), { expirationTtl: 60 * 60 * 48 });
        const bk = `vs:${till}`, nu = Date.now();
        const lada = ((await env.KBK.get(bk, 'json')) || []).filter((x) => x.fvid !== vid && nu - x.t < SAMBO_TTL * 1000);
        const id = nu.toString(36) + Math.random().toString(36).slice(2, 7);
        lada.push({ id, fran: jag.namn, fvid: vid, t: nu });
        await env.KBK.put(bk, JSON.stringify(lada.slice(-5)), { expirationTtl: SAMBO_TTL });
        const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (SAMBOTEXT[t.lang] || SAMBOTEXT.sv)(jag.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `sambo-${vid}`, data: { sambo: vid, namn: jag.namn, id } }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, id, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, id, skickade: tel.length });
      }
      if (url.pathname === '/van/sambo/hamta') {   // frågor som väntar (en fråga lämnas ut en gång)
        const bk = `vs:${vid}`, nu = Date.now();
        const lada = ((await env.KBK.get(bk, 'json')) || []).filter((x) => nu - x.t < SAMBO_TTL * 1000);
        if (lada.length) await env.KBK.delete(bk);
        return svar({ ok: true, fragor: lada });
      }
      // ---------- 🏠 pet mode: hälsa på hos en vän ----------
      if (url.pathname.startsWith('/van/djurhem/')) {
        const vad = url.pathname.slice('/van/djurhem/'.length), nu = Date.now();
        if (vad === 'spara') {
          const hem = hemRen(d.hem); if (!hem) return svar({ ok: false, fel: 'ogiltigt hem' }, 400);
          await env.KBK.put(`dh:${vid}`, JSON.stringify({ namn: jag.namn, stamp: nu, hem }), { expirationTtl: HEM_TTL });
          return svar({ ok: true, stamp: nu });
        }
        const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [];
        const omsesidig = async (v) => mina.includes(v) && ((await env.KBK.get(`vl:${v}`, 'json')) || []).includes(vid);
        if (vad === 'lista') {
          const ut = [];
          for (const v of mina.slice(0, 40)) {
            if (!(await omsesidig(v))) continue;
            const r = await env.KBK.get(`dh:${v}`, 'json');
            if (r?.hem?.djur?.length) ut.push({ vid: v, namn: r.namn, djur: r.hem.djur.length, stamp: r.stamp });
          }
          return svar({ ok: true, hem: ut });
        }
        if (vad === 'hamta') {
          const hos = String(d.hos || '');
          if (!VID_RE.test(hos) || hos === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
          if (!(await omsesidig(hos))) return svar({ ok: false, fel: 'inte vänner' }, 403);
          const r = await env.KBK.get(`dh:${hos}`, 'json');
          if (!r) return svar({ ok: false, fel: 'inget hem' }, 404);
          const bk = `dhb:${hos}:${vid}:${idag()}`;
          if (!(await env.KBK.get(bk))) {
            await env.KBK.put(bk, '1', { expirationTtl: 60 * 60 * 48 });
            const med = d.med ? namnRen(d.med) : '';
            const tel = (await lista(env, `vp:${hos}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
            const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (BESOKTEXT[t.lang] || BESOKTEXT.sv)(jag.namn, med), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `djurhem-${vid}`, data: { djurhem: vid, namn: jag.namn } }).catch((e) => ({ status: 0, reason: String(e) }))));
            if (d.vanta) await jobb; else ctx.waitUntil(jobb);
          }
          return svar({ ok: true, namn: r.namn, stamp: r.stamp, hem: r.hem });
        }
        return svar({ ok: false, fel: 'okänd väg' }, 404);
      }
      // ---------- 🐾 pet mode: ett djur ihop ----------
      if (url.pathname.startsWith('/van/djurdela/')) {
        const vad = url.pathname.slice('/van/djurdela/'.length);
        const del = String(d.del || ''), nu = Date.now();
        const las = async () => (DEL_RE.test(del) ? await env.KBK.get(`dd:${del}`, 'json') : null);
        const skriv = (rec) => env.KBK.put(`dd:${rec.del}`, JSON.stringify(rec));
        const gaMed = async (rec) => { if (!rec.med.includes(vid)) { if (rec.med.length >= DELA_MAX) return false; rec.med.push(vid); } rec.namn = { ...(rec.namn || {}), [vid]: jag.namn }; await skriv(rec); return true; };
        if (vad === 'hamta') return svar({ ok: true, inbjudningar: ((await env.KBK.get(`vdj:${vid}`, 'json')) || []).filter((x) => nu - x.t < DELA_TTL * 1000) });
        if (vad === 'losa') {   // en kod från någon som inte är vän i appen
          const kod = String(d.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          const rad = KOD_RE.test(kod) ? await env.KBK.get(`dk:${kod}`, 'json') : null;
          const rec = rad ? await env.KBK.get(`dd:${rad.del}`, 'json') : null;
          if (!rec) return svar({ ok: false, fel: 'okänd kod' }, 404);
          if (!(await gaMed(rec))) return svar({ ok: false, fel: 'fullt' }, 409);
          await env.KBK.delete(`dk:${kod}`);
          return svar({ ok: true, fran: rad.namn, fvid: rad.fvid, ...delaUt(rec, vid) });
        }
        if (vad === 'svara') {   // ja eller nej på en väns inbjudan
          const lada = (await env.KBK.get(`vdj:${vid}`, 'json')) || [], inb = lada.find((x) => x.del === del);
          const kvar = lada.filter((x) => x.del !== del);
          if (kvar.length) await env.KBK.put(`vdj:${vid}`, JSON.stringify(kvar), { expirationTtl: DELA_TTL }); else if (lada.length) await env.KBK.delete(`vdj:${vid}`);
          if (!d.ja) return svar({ ok: true, nej: true });
          const rec = inb ? await las() : null;
          if (!rec) return svar({ ok: false, fel: 'ingen inbjudan' }, 404);
          if (!(await gaMed(rec))) return svar({ ok: false, fel: 'fullt' }, 409);
          return svar({ ok: true, fran: inb.fran, fvid: inb.fvid, ...delaUt(rec, vid) });
        }
        if (!DEL_RE.test(del)) return svar({ ok: false, fel: 'ogiltigt id' }, 400);
        let rec = await las();
        if (vad === 'ny') {   // börja dela ett djur (den som äger det)
          if (rec) return rec.med.includes(vid) ? svar({ ok: true, ...delaUt(rec, vid) }) : svar({ ok: false, fel: 'upptaget' }, 409);
          const pet = petRen(d.pet); if (!pet) return svar({ ok: false, fel: 'ogiltigt djur' }, 400);
          const rk = `ddr:${vid}:${idag()}`, n = +(await env.KBK.get(rk)) || 0;
          if (n >= 30) return svar({ ok: false, fel: 'för många i dag' }, 429);
          await env.KBK.put(rk, String(n + 1), { expirationTtl: 60 * 60 * 48 });
          rec = { del, med: [vid], namn: { [vid]: jag.namn }, ver: 1, stamp: nu, pet };
          await skriv(rec);
          return svar({ ok: true, ...delaUt(rec, vid) });
        }
        if (!rec) return svar({ ok: false, fel: 'finns inte' }, 404);
        if (!rec.med.includes(vid)) return svar({ ok: false, fel: 'inte ditt djur' }, 403);
        if (vad === 'synk') {   // skicka min version; är den gammal får jag den nya tillbaka
          const pet = d.pet ? petRen(d.pet) : null;
          if (pet && +d.ver === rec.ver) { rec.pet = { ...pet, species: rec.pet.species, breed: rec.pet.breed, seed: rec.pet.seed, drag: rec.pet.drag }; rec.ver++; rec.stamp = nu; rec.namn = { ...(rec.namn || {}), [vid]: jag.namn }; await skriv(rec); return svar({ ok: true, sparat: true, ...delaUt(rec, vid), pet: undefined }); }
          return svar({ ok: true, sparat: false, ...delaUt(rec, vid) });
        }
        if (vad === 'lamna') {
          rec.med = rec.med.filter((v) => v !== vid);
          if (rec.med.length) await skriv(rec); else await env.KBK.delete(`dd:${del}`);
          return svar({ ok: true });
        }
        const rk = `ddb:${vid}:${idag()}`, n = +(await env.KBK.get(rk)) || 0;
        if (vad === 'kod' || vad === 'bjud') { if (n >= 30) return svar({ ok: false, fel: 'för många inbjudningar i dag' }, 429); if (rec.med.length >= DELA_MAX) return svar({ ok: false, fel: 'fullt' }, 409); }
        if (vad === 'kod') {   // en kod att skicka i ett meddelande (gäller i sju dagar)
          let kod = '';
          for (let i = 0; i < 6; i++) { kod = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => KOD_TECKEN[b % KOD_TECKEN.length]).join(''); if (!(await env.KBK.get(`dk:${kod}`))) break; }
          await env.KBK.put(`dk:${kod}`, JSON.stringify({ del, fvid: vid, namn: jag.namn }), { expirationTtl: DELA_TTL });
          await env.KBK.put(rk, String(n + 1), { expirationTtl: 60 * 60 * 48 });
          return svar({ ok: true, kod });
        }
        if (vad === 'bjud') {   // en vän i appen: inkorg + notis
          const till = String(d.till || '');
          if (!VID_RE.test(till) || till === vid) return svar({ ok: false, fel: 'okänd vän' }, 400);
          const mina = (await env.KBK.get(`vl:${vid}`, 'json')) || [], deras = (await env.KBK.get(`vl:${till}`, 'json')) || [];
          if (!mina.includes(till) || !deras.includes(vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
          if (rec.med.includes(till)) return svar({ ok: true, redan: true });
          await env.KBK.put(rk, String(n + 1), { expirationTtl: 60 * 60 * 48 });
          const lada = ((await env.KBK.get(`vdj:${till}`, 'json')) || []).filter((x) => x.del !== del && nu - x.t < DELA_TTL * 1000);
          lada.push({ del, fran: jag.namn, fvid: vid, djur: rec.pet.namn, species: rec.pet.species, breed: rec.pet.breed, t: nu });
          await env.KBK.put(`vdj:${till}`, JSON.stringify(lada.slice(-8)), { expirationTtl: DELA_TTL });
          const tel = (await lista(env, `vp:${till}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
          const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (DELATEXT[t.lang] || DELATEXT.sv)(jag.namn, rec.pet.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `djurdela-${del}`, data: { djurdela: del, namn: jag.namn } }).catch((e) => ({ status: 0, reason: String(e) }))));
          if (d.vanta) { const res = await jobb; return svar({ ok: true, skickade: tel.length, svar: res }); }
          ctx.waitUntil(jobb);
          return svar({ ok: true, skickade: tel.length });
        }
        return svar({ ok: false, fel: 'okänd väg' }, 404);
      }
      if (url.pathname === '/van/sms/hamta') return svar({ ok: true, sms: (await env.KBK.get(`vm:${vid}`, 'json')) || [] });
      if (url.pathname === '/van/sms/kvittera') {
        const ids = new Set((Array.isArray(d.ids) ? d.ids : []).map(String));
        const bk = `vm:${vid}`, lada = (await env.KBK.get(bk, 'json')) || [], kvar = lada.filter((x) => !ids.has(x.id));
        if (kvar.length !== lada.length) { if (kvar.length) await env.KBK.put(bk, JSON.stringify(kvar), { expirationTtl: 60 * 60 * 24 * 14 }); else await env.KBK.delete(bk); }
        return svar({ ok: true, kvar: kvar.length });
      }
      if (url.pathname === '/van/hamta') return svar({ ok: true, presenter: (await env.KBK.get(`vb:${vid}`, 'json')) || [] });
      if (url.pathname === '/van/kvittera') {
        const ids = new Set((Array.isArray(d.ids) ? d.ids : []).map(String));
        const bk = `vb:${vid}`, lada = (await env.KBK.get(bk, 'json')) || [], kvar = lada.filter((x) => !ids.has(x.id));
        if (kvar.length !== lada.length) { if (kvar.length) await env.KBK.put(bk, JSON.stringify(kvar), { expirationTtl: 60 * 60 * 24 * 30 }); else await env.KBK.delete(bk); }
        return svar({ ok: true, kvar: kvar.length });
      }
      if (url.pathname === '/van/inne') {
        if (await env.KBK.get(`vi:${vid}`)) return svar({ ok: true, skickade: 0, sparr: true });
        await env.KBK.put(`vi:${vid}`, '1', { expirationTtl: SPARR_S });
        const mina = new Set((await lista(env, `vp:${vid}:`)).map((k) => k.name.split(':')[2]));   // (telefoner där jag själv finns)
        const till = [];
        for (const f of (await env.KBK.get(`vl:${vid}`, 'json')) || []) {
          const deras = (await env.KBK.get(`vl:${f}`, 'json')) || [];
          if (!deras.includes(vid)) continue;                                                            // bara vänner åt båda hållen
          for (const k of await lista(env, `vp:${f}:`)) { const token = k.name.split(':')[2]; if (!mina.has(token) && !till.some((t) => t.token === token)) till.push({ token, lang: k.metadata?.lang, glom: k.name }); }
        }
        const jobb = Promise.all(till.map((t) => skicka(env, t.token, (VTEXT[t.lang] || VTEXT.sv).b(jag.namn), { title: (VTEXT[t.lang] || VTEXT.sv).t, glom: t.glom, grupp: `inne-${vid}`, data: { van: vid, namn: jag.namn } }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, skickade: till.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, skickade: till.length });
      }
    }
    // ---------- 🐾 djurNET: köpa och sälja djur mellan vänner ----------
    if (url.pathname.startsWith('/djur/')) {
      const jag = await vanAuth(env, d);
      if (!jag) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      const { vid } = jag, ak = `da:${vid}`, TTL = 60 * 60 * 24 * 7;
      const vannerAtBada = async (f) => ((await env.KBK.get(`vl:${vid}`, 'json')) || []).includes(f) && ((await env.KBK.get(`vl:${f}`, 'json')) || []).includes(vid);
      if (url.pathname === '/djur/annons') {
        const id = String(d.id || ''), pris = Math.round(+d.pris), snap = renSnap(d.snap);
        if (!ANNONS_RE.test(id) || !(pris >= 1 && pris <= 100000) || !snap) return svar({ ok: false, fel: 'trasig annons' }, 400);
        const ann = ((await env.KBK.get(ak, 'json')) || []).filter((a) => a.id !== id);
        if (ann.length >= 3) return svar({ ok: false, fel: 'högst tre annonser' }, 429);
        ann.push({ id, pris, snap, t: Date.now() });
        await env.KBK.put(ak, JSON.stringify(ann), { expirationTtl: TTL });
        return svar({ ok: true });
      }
      if (url.pathname === '/djur/tabort') {
        const id = String(d.id || ''), ann = (await env.KBK.get(ak, 'json')) || [], kvar = ann.filter((a) => a.id !== id);
        if (kvar.length === ann.length) return svar({ ok: true, fanns: false });
        if (kvar.length) await env.KBK.put(ak, JSON.stringify(kvar), { expirationTtl: TTL }); else await env.KBK.delete(ak);
        return svar({ ok: true, fanns: true });
      }
      if (url.pathname === '/djur/lista') {
        const ut = [];
        for (const f of ((await env.KBK.get(`vl:${vid}`, 'json')) || []).slice(0, 50)) {
          if (!((await env.KBK.get(`vl:${f}`, 'json')) || []).includes(vid)) continue;   // bara vänner åt båda hållen
          const a = (await env.KBK.get(`da:${f}`, 'json')) || [];
          if (!a.length) continue;
          const vh = await env.KBK.get(`vh:${f}`, 'json');
          ut.push({ vid: f, namn: vh?.n || '?', annonser: a.map(({ id, pris, snap }) => ({ id, pris, snap })) });
        }
        return svar({ ok: true, vanner: ut });
      }
      if (url.pathname === '/djur/kop') {
        const saljare = String(d.saljare || ''), id = String(d.id || ''), pris = Math.round(+d.pris);
        if (!VID_RE.test(saljare) || saljare === vid) return svar({ ok: false, fel: 'okänd säljare' }, 400);
        if (!(await vannerAtBada(saljare))) return svar({ ok: false, fel: 'inte vänner' }, 403);
        const sk = `da:${saljare}`, ann = (await env.KBK.get(sk, 'json')) || [], a = ann.find((x) => x.id === id);
        if (!a) return svar({ ok: false, fel: 'redan såld', sald: true }, 409);
        if (a.pris !== pris) return svar({ ok: false, fel: 'nytt pris', pris: a.pris }, 409);
        const kvar = ann.filter((x) => x.id !== id);
        if (kvar.length) await env.KBK.put(sk, JSON.stringify(kvar), { expirationTtl: TTL }); else await env.KBK.delete(sk);
        const bk = `ds:${saljare}`, lada = (await env.KBK.get(bk, 'json')) || [];
        lada.push({ id, kopare: jag.namn, kvid: vid, pris, namn: a.snap.name, t: Date.now() });
        await env.KBK.put(bk, JSON.stringify(lada.slice(-30)), { expirationTtl: 60 * 60 * 24 * 30 });
        const tel = (await lista(env, `vp:${saljare}:`)).map((k) => ({ token: k.name.split(':')[2], lang: k.metadata?.lang, glom: k.name }));
        const jobb = Promise.all(tel.map((t) => skicka(env, t.token, (DTEXT[t.lang] || DTEXT.sv)(jag.namn, a.snap.name, pris), { title: 'djurNET', glom: t.glom }).catch((e) => ({ status: 0, reason: String(e) }))));
        if (d.vanta) { const res = await jobb; return svar({ ok: true, snap: a.snap, pris, skickade: tel.length, svar: res }); }
        ctx.waitUntil(jobb);
        return svar({ ok: true, snap: a.snap, pris, skickade: tel.length });
      }
      if (url.pathname === '/djur/salda') return svar({ ok: true, salda: (await env.KBK.get(`ds:${vid}`, 'json')) || [] });
      if (url.pathname === '/djur/kvittera') {
        const ids = new Set((Array.isArray(d.ids) ? d.ids : []).map(String));
        const bk = `ds:${vid}`, lada = (await env.KBK.get(bk, 'json')) || [], kvar = lada.filter((x) => !ids.has(x.id));
        if (kvar.length !== lada.length) { if (kvar.length) await env.KBK.put(bk, JSON.stringify(kvar), { expirationTtl: 60 * 60 * 24 * 30 }); else await env.KBK.delete(bk); }
        return svar({ ok: true, kvar: kvar.length });
      }
    }
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
};
