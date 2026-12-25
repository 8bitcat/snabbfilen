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
  if (senast && Date.now() - senast.t < 24 * 3600e3 && !process.argv.includes('--tvinga') && process.argv.includes('--vanta')) {
    console.log(`ett utskick gick för ${((Date.now() - senast.t) / 3600e3).toFixed(1)} h sedan (${senast.id}) – väntar tills ett dygn har gått …`);
    await new Promise((f) => setTimeout(f, senast.t + 24 * 3600e3 + 60e3 - Date.now()));
  }
  if (senast && Date.now() - senast.t < 24 * 3600e3 && !process.argv.includes('--tvinga')) throw new Error(`ett utskick gick redan för ${Math.round((Date.now() - senast.t) / 3600e3)} h sedan (${senast.id}) – högst ett per dygn; slå ihop texten med nästa`);
  let h = svenskTimme();
  if (h >= 21 || h < 9) {
    if (!process.argv.includes('--vanta')) throw new Error(`klockan är ${h} svensk tid – inga utskick mellan 21 och 09. Kör igen efter 09:30, eller med --vanta`);
    console.log('väntar till 09:30 svensk tid …');
    for (;;) { await new Promise((f) => setTimeout(f, 60e3)); const n = new Date(); h = svenskTimme(n); const m = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', minute: '2-digit' }).format(n)); if (h > 9 && h < 21 || h === 9 && m >= 30) break; }
  }
}

// ---------- automatiskt utskick vid varje släpp (Carl 2026-12-22: «det ska ske automatiskt, inte som en påminnelse»)
//   node app/tools/utskick.mjs auto <ver>             självuppdatering: startas av app/paket.mjs när zippen är uppladdad
//   node app/tools/utskick.mjs vakta-appstore <ver>   App Store-version: väntar tills versionen är READY_FOR_SALE, sedan auto
//   --prov: skriver filen i tools/out/utskick-prov och kör visa i stället för skicka (inget skickas)
// Skriver app/utskick/<nyckel>-auto.json (om ingen handskriven app/utskick/<nyckel>-*.json finns) och skickar med --vanta.
// Svenska ur changelogens punkter (eller asc-nytt.json för App Store-versioner), övriga språk ur MALL. Punkter med prisord
// tas bort. Det enda som stoppar är en ren felrättning (släppcommiten börjar med «fix»).
const MALL = {
  titel: { sv: 'Nytt i Pixelcity!', en: 'New in Pixelcity!', es: '¡Novedades en Pixelcity!', de: 'Neu in Pixelcity!', fr: 'Du nouveau dans Pixelcity !', pl: 'Nowości w Pixelcity!', it: 'Novità in Pixelcity!', pt: 'Novidades em Pixelcity!', nl: 'Nieuw in Pixelcity!', nb: 'Nytt i Pixelcity!', da: 'Nyt i Pixelcity!', id: 'Baru di Pixelcity!', tr: "Pixelcity'de yeni!", vi: 'Có gì mới ở Pixelcity!' },
  text: { en: 'The city just got an update! Tap to see what is new in Pixelcity.', es: '¡La ciudad se ha actualizado! Toca para ver las novedades de Pixelcity.', de: 'Die Stadt hat ein Update! Tippe, um zu sehen, was neu ist.', fr: 'La ville a été mise à jour ! Touche pour voir les nouveautés.', pl: 'Miasto dostało aktualizację! Dotknij, aby zobaczyć, co nowego.', it: 'La città è stata aggiornata! Tocca per vedere le novità.', pt: 'A cidade foi atualizada! Toque para ver as novidades.', nl: 'De stad is bijgewerkt! Tik om te zien wat er nieuw is.', nb: 'Byen er oppdatert! Trykk for å se hva som er nytt.', da: 'Byen er opdateret! Tryk for at se, hvad der er nyt.', id: 'Kota baru saja diperbarui! Ketuk untuk melihat yang baru.', tr: 'Şehir güncellendi! Yenilikleri görmek için dokun.', vi: 'Thành phố vừa được cập nhật! Chạm để xem có gì mới.' },
};
const ASC_LANG = { sv: 'sv', en: 'en-US', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', pl: 'pl', it: 'it', pt: 'pt-PT', nl: 'nl-NL', nb: 'no', da: 'da', id: 'id', tr: 'tr', vi: 'vi' };
const ROT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const kort = (t, max = 178) => { t = String(t).replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; const c = t.slice(0, max - 1); return c.slice(0, Math.max(c.lastIndexOf('. ') + 1, c.lastIndexOf(' '))).trim() + (/[.!]$/.test(c) ? '' : '…'); };
const utanPris = (delar) => delar.filter((x) => !PRISORD.test(x));
async function auto(ver, appstore) {
  const { execFileSync } = await import('child_process');
  const nyckel = appstore ? `app-${ver.replace(/\./g, '-')}` : ver.replace(/^0\./, '0').replace(/\./g, '-');
  const PROV = process.argv.includes('--prov'), mapp = PROV ? `${ROT}tools/out/utskick-prov` : `${ROT}app/utskick`; fs.mkdirSync(mapp, { recursive: true });
  const fanns = fs.readdirSync(mapp).find((f) => f.startsWith(nyckel + '-') && f.endsWith('.json') && !f.endsWith('.skickat.json'));
  let fil2 = fanns ? `${mapp}/${fanns}` : `${mapp}/${nyckel}-auto.json`;
  if (fs.existsSync(fil2.replace(/\.json$/, '.skickat.json'))) return console.log(`utskicket för ${ver} är redan skickat`);
  if (!appstore) {
    const amne = execFileSync('git', ['-C', ROT, 'log', '-1', '--format=%s', `v${ver}`], { encoding: 'utf8' }).trim();
    if (/^fix\b|^fix\(/i.test(amne)) return console.log(`${ver} är en ren felrättning («${amne}») – inget utskick`);
  }
  if (!fanns) {
    const u = { id: `${nyckel}-auto`.slice(0, 40), titel: { ...MALL.titel }, text: { ...MALL.text } };
    if (appstore) {
      const ny = JSON.parse(fs.readFileSync(`${ROT}app/tools/asc-nytt.json`, 'utf8'));
      for (const [l, a] of Object.entries(ASC_LANG)) { const st = utanPris(String(ny[a] || '').split(/\n\s*\n/)); if (st.length) u.text[l] = kort(st.join(' ')); }
    } else {
      const md = fs.readFileSync(`${ROT}CHANGELOG.md`, 'utf8').replace(/\r\n/g, '\n');
      const i = md.indexOf(`## [${ver}]`); if (i < 0) throw new Error(`${ver} saknas i CHANGELOG.md`);
      const del = md.slice(i).split('\n## [')[0].split('\n');
      const rubrik = del[0].split(' – ').slice(2).join(' – ').trim();
      const punkter = utanPris(del.filter((r) => r.startsWith('- ')).map((r) => r.slice(2).trim()));
      if (rubrik && !PRISORD.test(rubrik)) u.titel.sv = kort(rubrik, 60);
      u.text.sv = kort(punkter.join(' ') || 'Staden har fått en uppdatering. Tryck för att se vad som är nytt!');
    }
    if (!u.text.sv) u.text.sv = 'Staden har fått en uppdatering. Tryck för att se vad som är nytt!';
    fs.writeFileSync(fil2, JSON.stringify(u, null, 1) + '\n'); console.log('skrev', fil2);
  }
  if (!appstore && !PROV) {   // vänta tills Pages visar versionen, så att Nyheter har texten när spelaren trycker på notisen
    for (let i = 0; i < 30; i++) { try { const v = await (await fetch(`https://8bitcat.github.io/snabbfilen/version.json?t=${Date.now()}`)).json(); if (v.version === ver) break; } catch {} await new Promise((f) => setTimeout(f, 60e3)); }
  }
  execFileSync(process.execPath, [new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), PROV ? 'visa' : 'skicka', fil2, '--vanta'], { stdio: 'inherit' });
}
async function vaktaAppStore(ver) {
  const crypto = await import('crypto');
  const key = fs.readFileSync(process.env.ASC_P8 || 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwt = () => { const n = Math.floor(Date.now() / 1000); const h = b64({ alg: 'ES256', kid: '94H7H2CY53', typ: 'JWT' }), p = b64({ iss: '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' }); return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`; };
  for (;;) {
    let state = '?';
    try { const j = await (await fetch(`https://api.appstoreconnect.apple.com/v1/apps/6818844405/appStoreVersions?filter[versionString]=${ver}&filter[platform]=IOS`, { headers: { Authorization: `Bearer ${jwt()}` } })).json(); state = j.data?.[0]?.attributes?.appStoreState || '?'; } catch (e) { state = 'fel ' + e.message; }
    console.log(new Date().toISOString(), ver, state);
    if (state === 'READY_FOR_SALE') return auto(ver, true);
    if (/REJECTED|REMOVED/.test(state)) return console.log('versionen gick inte ut – inget utskick');
    await new Promise((f) => setTimeout(f, 15 * 60e3));
  }
}

if (cmd === 'auto') await auto(fil, process.argv.includes('--appstore'));
else if (cmd === 'vakta-appstore') await vaktaAppStore(fil);
else if (cmd === 'lage') {
  const tel = await telefoner();
  console.log(`${tel.length} telefoner: ${perSprak(tel)}`);
} else if (cmd === 'visa' || cmd === 'skicka') {
  const u = las(), tel = await telefoner(), kvitto = fil.replace(/\.json$/, '') + '.skickat.json';
  for (const l of SPRAK) console.log(`${l}${u.text[l] ? '' : ' (engelska)'}: ${u.titel?.[l] || u.titel?.en || 'Pixelcity'} – ${u.text[l] || u.text.en}`);
  console.log(`\n${tel.length} telefoner: ${perSprak(tel)}`);
  if (cmd === 'skicka') {
    if (fs.existsSync(kvitto)) throw new Error(`utskicket är redan skickat (${kvitto})`);
    await sparrar(u);
    let skickade = 0, borta = 0, fel = 0; const orsaker = {};
    for (let i = 0; i < tel.length; i += 20) {
      const r = await post('/alla/skicka', { id: u.id, titel: u.titel || {}, text: u.text, telefoner: tel.slice(i, i + 20) });
      skickade += r.skickade; borta += r.borta; fel += r.fel;
      for (const [k, n] of Object.entries(r.orsaker || {})) orsaker[k] = (orsaker[k] || 0) + n;
    }
    fs.writeFileSync(kvitto, JSON.stringify({ id: u.id, nar: new Date().toISOString(), telefoner: tel.length, skickade, borta, fel, orsaker }, null, 1) + '\n');
    console.log(`\nSKICKAT: ${skickade} fick notisen, ${borta} telefoner finns inte längre (glömda), ${fel} fel`);
    if (Object.keys(orsaker).length) console.log('Apples svar för det som inte gick fram:', Object.entries(orsaker).map(([k, n]) => `${k} ×${n}`).join(' · '));
  } else console.log('\n(inget skickat – kör "skicka" för att skicka)');
} else console.log('node app/tools/utskick.mjs lage | visa <fil.json> | skicka <fil.json> | auto <ver> [--appstore] | vakta-appstore <ver>');
