// 💌 Granskning av spelarnas önskemål (server/kbk-push /onskemal/…, rutan js/core/onskemal.js).
// Nyckeln ligger i C:\Users\palss\.secrets\pixelcity-onskemal.txt (skrivs aldrig ut) och i workern som ONSKE_NYCKEL.
//   node tools/onskemal.mjs lista                       → alla önskemål (även ogranskade) med originaltexten
//   node tools/onskemal.mjs godkann <oid> [--text "…"] [--namn …] [--svar "…"]   → syns i kön (status ko)
//   node tools/onskemal.mjs status <oid> ko|byggs|klart|nej [--ver 0.194.0] [--svar "…"]
//   node tools/onskemal.mjs skapa "text" [--namn …] [--status byggs] [--svar "…"] [--ver …]   → ett önskemål från mejl
//   node tools/onskemal.mjs bort <oid>
//   node tools/onskemal.mjs uppfylld <fil.json>         → lägger in/ersätter en berättelse (id, namn, datum, citat,
//                                                          onskan[], fick[{text, bild: assets/onskemal/…}], ver)
//   node tools/onskemal.mjs uppfylld-bort <id>
//   node tools/onskemal.mjs kop                         → köpta 💎🥇🥈 diamant-, guld- och silverhjärtan (och om mejlet gick iväg)
//   node tools/onskemal.mjs mejltest                    → ett testmejl via Cloudflare Email Routing (MEJL_TILL)
// Server: https://kbk.8bitcat.io (annan: ONSKE_SERVER=http://127.0.0.1:8787)
import fs from 'fs';

const SERVER = (process.env.ONSKE_SERVER || 'https://kbk.8bitcat.io').replace(/\/+$/, '');
const NYCKELFIL = 'C:/Users/palss/.secrets/pixelcity-onskemal.txt';
const nyckel = () => { try { return fs.readFileSync(NYCKELFIL, 'utf8').trim(); } catch { console.error(`Nyckeln saknas (${NYCKELFIL}).`); process.exit(2); } };
async function post(vag, data) {
  const r = await fetch(`${SERVER}/onskemal/${vag}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nyckel: nyckel(), ...data }) });
  const j = await r.json().catch(() => ({ ok: false, fel: `HTTP ${r.status}` }));
  if (!j.ok) { console.error(`✗ ${vag}: ${j.fel || r.status}`); process.exit(1); }
  return j;
}
const [cmd, ...rest] = process.argv.slice(2);
const flagga = (n) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : undefined; };
const STAT = { granskas: '⏳ granskas', ko: '📋 i kön', byggs: '🔨 byggs', klart: '✅ klart', nej: '💭 nej' };

if (cmd === 'lista') {
  const { alla, uppfyllda } = await post('alla', {});
  // det som väntar på granskning först, sedan i köns ordning (diamant, guld, silver; klara och avslagna räknas inte), sedan nyast
  const hj = (o, k) => (['klart', 'nej'].includes(o.s) ? 0 : o[k] | 0);
  alla.sort((a, b) => (a.s === 'granskas' ? -1 : 0) - (b.s === 'granskas' ? -1 : 0) || hj(b, 'd') - hj(a, 'd') || hj(b, 'g') - hj(a, 'g') || hj(b, 'si') - hj(a, 'si') || b.t - a.t);
  for (const o of alla) {
    console.log(`${o.oid}  ${STAT[o.s] || o.s}  ❤${o.h | 0}  ${new Date(o.t).toISOString().slice(0, 16).replace('T', ' ')}  ${o.n ? `[${o.n}] ` : ''}(${o.sprak || '?'})`);
    if (o.d || o.g || o.si) console.log(`    💎 ${o.d | 0}  🥇 ${o.g | 0}  🥈 ${o.si | 0}`);
    console.log(`    original: ${o.original}`);
    if (o.v && o.v !== o.original) console.log(`    visas:    ${o.v}`);
    if (o.x) console.log(`    svar:     ${o.x}`);
  }
  console.log(`\n${alla.length} önskemål, ${alla.filter((o) => o.s === 'granskas').length} väntar på granskning · ${uppfyllda.length} berättelser: ${uppfyllda.map((u) => u.id).join(', ')}`);
} else if (cmd === 'godkann') {
  const r = await post('satt', { oid: rest[0], status: 'ko', ...(flagga('text') != null ? { text: flagga('text') } : {}), ...(flagga('namn') != null ? { namn: flagga('namn') } : {}), ...(flagga('svar') != null ? { svar: flagga('svar') } : {}) });
  console.log(`✓ ${r.oid} i kön: ${r.v}`);
} else if (cmd === 'status') {
  const r = await post('satt', { oid: rest[0], status: rest[1], ...(flagga('ver') ? { ver: flagga('ver') } : {}), ...(flagga('svar') != null ? { svar: flagga('svar') } : {}) });
  console.log(`✓ ${r.oid}: ${STAT[r.s] || r.s}`);
} else if (cmd === 'skapa') {
  const r = await post('skapa', { text: rest[0], namn: flagga('namn') || '', status: flagga('status') || 'ko', svar: flagga('svar') || '', ver: flagga('ver') || '', sprak: flagga('sprak') || '' });
  console.log(`✓ skapad ${r.oid}`);
} else if (cmd === 'bort') {
  await post('bort', { oid: rest[0] }); console.log(`✓ borttagen ${rest[0]}`);
} else if (cmd === 'uppfylld') {
  const u = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
  for (const f of u.fick || []) if (f.bild && !fs.existsSync(f.bild)) console.warn(`  ⚠ bilden finns inte i spelet: ${f.bild}`);
  const r = await post('uppfylld', { uppfylld: u }); console.log(`✓ berättelsen ${r.id}`);
} else if (cmd === 'uppfylld-bort') {
  await post('uppfylld', { uppfylld: { id: rest[0] }, bort: true }); console.log(`✓ berättelsen ${rest[0]} borttagen`);
} else if (cmd === 'kop') {
  const { kop } = await post('kop', {});
  for (const k of kop) console.log(`${new Date(k.t).toISOString().slice(0, 16).replace('T', ' ')}  ${{ diamant: '💎 diamant', guld: '🥇 guld', silver: '🥈 silver' }[k.niva] || k.niva}  ${k.miljo || '?'}  ${k.mejlad ? 'mejlad' : 'EJ MEJLAD'}  ${k.oid || '(inget önskemål)'}  tx ${k.tx}\n    ${k.text || ''}${k.givare != null ? `\n    gavs av ${k.givare || '(inget smeknamn)'}${k.oid ? (k.egen ? ' på sitt eget' : ` på ${k.namn || 'någon annans'}s`) : ''}` : ''}`);
  console.log(`\n${kop.length} köp`);
} else if (cmd === 'mejltest') {
  const r = await fetch(`${SERVER}/onskemal/mejltest`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nyckel: nyckel() }) }).then((x) => x.json());
  console.log(r.ok ? '✓ testmejlet skickat' : `✗ ${r.fel || 'gick inte'}`);
} else {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((r) => r.startsWith('//')).join('\n'));
}
