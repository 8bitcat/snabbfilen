// 📣 Utskick: en notis till alla som har sagt ja till notiser i Pixelcity (Carl 2026-12-09: "att de får notis när vi
// släpper nya saker"). Servern är pushservern (server/kbk-push, adresserna /alla/…). Telefonerna anmäler sig själva
// från spelet 0.189 och framåt (js/net/kbkpush.js allaPushRegistrera); äldre telefoner med vänner eller i KBK är också med.
//   node app/tools/utskick.mjs lage                  hur många telefoner som finns, per språk
//   node app/tools/utskick.mjs visa <fil.json>       visar texten på varje språk och hur många som får den – skickar inget
//   node app/tools/utskick.mjs skicka <fil.json>     skickar (en gång per fil: en kvittens sparas bredvid filen)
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

if (cmd === 'lage') {
  const tel = await telefoner();
  console.log(`${tel.length} telefoner: ${perSprak(tel)}`);
} else if (cmd === 'visa' || cmd === 'skicka') {
  const u = las(), tel = await telefoner(), kvitto = fil.replace(/\.json$/, '') + '.skickat.json';
  for (const l of SPRAK) console.log(`${l}${u.text[l] ? '' : ' (engelska)'}: ${u.titel?.[l] || u.titel?.en || 'Pixelcity'} – ${u.text[l] || u.text.en}`);
  console.log(`\n${tel.length} telefoner: ${perSprak(tel)}`);
  if (cmd === 'skicka') {
    if (fs.existsSync(kvitto)) throw new Error(`utskicket är redan skickat (${kvitto})`);
    let skickade = 0, borta = 0, fel = 0;
    for (let i = 0; i < tel.length; i += 40) {
      const r = await post('/alla/skicka', { id: u.id, titel: u.titel || {}, text: u.text, telefoner: tel.slice(i, i + 40) });
      skickade += r.skickade; borta += r.borta; fel += r.fel;
    }
    fs.writeFileSync(kvitto, JSON.stringify({ id: u.id, nar: new Date().toISOString(), telefoner: tel.length, skickade, borta, fel }, null, 1) + '\n');
    console.log(`\nSKICKAT: ${skickade} fick notisen, ${borta} telefoner finns inte längre (glömda), ${fel} fel`);
  } else console.log('\n(inget skickat – kör "skicka" för att skicka)');
} else console.log('node app/tools/utskick.mjs lage | visa <fil.json> | skicka <fil.json>');
