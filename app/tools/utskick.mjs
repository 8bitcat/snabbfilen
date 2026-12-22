// 📣 Utskick: en notis till alla som har sagt ja till notiser i Pixelcity (Carl 2026-12-09: "att de får notis när vi
// släpper nya saker"). Servern är pushservern (server/kbk-push, adresserna /alla/…). Telefonerna anmäler sig själva
// från spelet 0.189 och framåt (js/net/kbkpush.js allaPushRegistrera); äldre telefoner med vänner eller i KBK är också med.
//   node app/tools/utskick.mjs lage                  hur många telefoner som finns, per språk
//   node app/tools/utskick.mjs visa <fil.json>       visar texten på varje språk och hur många som får den – skickar inget
//   node app/tools/utskick.mjs skicka <fil.json> [--vanta] [--tvinga]   skickar (en gång per fil: en kvittens sparas bredvid filen)
//   Vid varje släpp (självuppdatering eller App Store-version): skriv app/utskick/<ver>-<kort>.json från changelogen,
//   kort och lockande för spelarna (barn också), alla 14 språk, och kör visa och sedan skicka. Notisen öppnar Nyheter.
// Filen: { "id": "0189-flytta-ihop", "titel": { "sv": "…", "en": "…" }, "text": { "sv": "…", "en": "…", … } }
// Språk som saknas i filen får engelska. Högst 178 tecken per text (det som får plats i en notis utan att klippas).
// Hemligheten läses ur D:\GamesProjects\.secrets\pixelcity-utskick.txt och skrivs aldrig ut. Ett utskick går till riktiga
// spelare och går inte att ta tillbaka – skicka bara på Carls ord.
import fs from 'fs';

const SERVER = process.env.UTSKICK_SERVER || 'https://kbk.8bitcat.io';
const hemlig = fs.readFileSync(process.env.UTSKICK_NYCKEL || 'D:/GamesProjects/.secrets/pixelcity-utskick.txt', 'utf8').trim();
const SPRAK = ['sv', 'en', 'es', 'de', 'fr', 'pl', 'it', 'pt', 'nl', 'nb', 'da', 'id', 'tr', 'vi'];
async function post(p, data) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(SERVER + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hemlig, ...data }) });
      const j = await r.json().catch(() => null);
      if (r.status >= 500 && i < 3) { await new Promise((f) => setTimeout(f, 2000 * (i + 1))); continue; }
      if (!r.ok || !j?.ok) throw Object.assign(new Error(`${p} → ${r.status} ${j?.fel || ''}`), { slut: true });
      return j;
    } catch (e) { if (e.slut || i >= 3) throw e; await new Promise((f) => setTimeout(f, 2000 * (i + 1))); }
  }
}
const [, , cmd, fil] = process.argv;
const telefoner = async () => (await post('/alla/lista', {})).telefoner || [];
const perSprak = (tel) => { const n = {}; for (const t of tel) n[t.lang] = (n[t.lang] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([l, c]) => `${l} ${c}`).join(' · ') || 'inga'; };
function las() {
  if (!fil || !fs.existsSync(fil)) throw new Error('ange filen med utskicket');
  const u = JSON.parse(fs.readFileSync(fil, 'utf8'));
  if (!/^[a-z0-9-]{3,40}$/.test(String(u.id || ''))) throw new Error('id saknas (små bokstäver, siffror och bindestreck)');
  if (!u.text?.en || !u.text?.sv) throw new Error('texten måste finnas på svenska och engelska');
  for (const [l, t] of Object.entries(u.text)) { if (!SPRAK.includes(l)) throw new Error(`okänt språk: ${l}`); if (String(t).length > 178) throw new Error(`${l}: texten är ${String(t).length} tecken (högst 178)`); }
  return u;
}

// Spärrar mot spam (Carl 2026-12-22: push vid varje släpp, som stående regel):
//  · inga priser, «kr» eller «köp» i notisen (Apple 4.5.4)
//  · högst ett utskick per dygn (släpp samma dag slås ihop till ett)
//  · inget mellan 21 och 09 svensk tid: med --vanta väntar verktyget till 09:30, annars stoppar det
//  · inget för rena felrättningar (det avgör sessionen, se BESLUT.md 2026-12-22)
const PRISORD = /\b(kr|sek|usd|eur|\$|€|köp\w*|pris\w*|price\w*|buy|purchase|gratis|free|rea|sale|rabatt|discount)\b/i;
function svenskTimme(d = new Date()) { return Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', hour12: false }).format(d)); }
async function sparrar(u) {
  for (const [l, t] of [...Object.entries(u.text || {}), ...Object.entries(u.titel || {})]) if (PRISORD.test(String(t))) throw new Error(`${l}: prisord i notisen («${String(t).match(PRISORD)[0]}») – ta bort det (Apple 4.5.4)`);
  const mapp = fil.replace(/[\\/][^\\/]*$/, '') || '.';
  const senast = fs.readdirSync(mapp).filter((f) => f.endsWith('.skickat.json')).map((f) => { try { return JSON.parse(fs.readFileSync(`${mapp}/${f}`, 'utf8')); } catch { return null; } })
    .filter(Boolean).map((k) => ({ id: k.id, t: Date.parse(k.nar) })).sort((a, b) => b.t - a.t)[0];
  if (senast && Date.now() - senast.t < 24 * 3600e3 && !process.argv.includes('--tvinga')) throw new Error(`ett utskick gick redan för ${Math.round((Date.now() - senast.t) / 3600e3)} h sedan (${senast.id}) – högst ett per dygn; slå ihop texten med nästa`);
  let h = svenskTimme();
  if (h >= 21 || h < 9) {
    if (!process.argv.includes('--vanta')) throw new Error(`klockan är ${h} svensk tid – inga utskick mellan 21 och 09. Kör igen efter 09:30, eller med --vanta`);
    console.log('väntar till 09:30 svensk tid …');
    for (;;) { await new Promise((f) => setTimeout(f, 60e3)); const n = new Date(); h = svenskTimme(n); const m = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', minute: '2-digit' }).format(n)); if (h > 9 && h < 21 || h === 9 && m >= 30) break; }
  }
}

if (cmd === 'lage') {
  const tel = await telefoner();
  console.log(`${tel.length} telefoner: ${perSprak(tel)}`);
} else if (cmd === 'visa' || cmd === 'skicka') {
  const u = las(), tel = await telefoner(), kvitto = fil.replace(/\.json$/, '') + '.skickat.json';
  for (const l of SPRAK) console.log(`${l}${u.text[l] ? '' : ' (engelska)'}: ${u.titel?.[l] || u.titel?.en || 'Pixelcity'} – ${u.text[l] || u.text.en}`);
  console.log(`\n${tel.length} telefoner: ${perSprak(tel)}`);
  if (cmd === 'skicka') {
    if (fs.existsSync(kvitto)) throw new Error(`utskicket är redan skickat (${kvitto})`);
    await sparrar(u);
    let skickade = 0, borta = 0, fel = 0;
    for (let i = 0; i < tel.length; i += 40) {
      const r = await post('/alla/skicka', { id: u.id, titel: u.titel || {}, text: u.text, telefoner: tel.slice(i, i + 40) });
      skickade += r.skickade; borta += r.borta; fel += r.fel;
    }
    fs.writeFileSync(kvitto, JSON.stringify({ id: u.id, nar: new Date().toISOString(), telefoner: tel.length, skickade, borta, fel }, null, 1) + '\n');
    console.log(`\nSKICKAT: ${skickade} fick notisen, ${borta} telefoner finns inte längre (glömda), ${fel} fel`);
  } else console.log('\n(inget skickat – kör "skicka" för att skicka)');
} else console.log('node app/tools/utskick.mjs lage | visa <fil.json> | skicka <fil.json>');
