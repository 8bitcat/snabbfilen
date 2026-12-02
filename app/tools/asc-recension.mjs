// Recensionerna i App Store för Pixelcity via API (2026-12-02, Carl: "kan du läsa och svara på reviews
// programmatiskt?"). Ett svar syns offentligt under recensionen och skribenten får ett mejl från Apple.
// Nyckeln (94H7H2CY53) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-recension.mjs lage                    alla recensioner, nyast först (id, land, betyg, svar)
//   node app/tools/asc-recension.mjs svara <id> <textfil>    svara (eller byt ut svaret) med texten i filen
//   node app/tools/asc-recension.mjs tabort <id>             ta bort vårt svar
import fs from 'fs';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) throw new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`);
  return j;
}
async function alla() {
  const out = []; let next = `/v1/apps/${APP}/customerReviews?limit=200&sort=-createdDate&include=response`;
  while (next) {
    const j = await call('GET', next);
    const svar = new Map((j.included || []).map((x) => [x.id, x.attributes]));
    for (const d of j.data) { const sid = d.relationships?.response?.data?.id; out.push({ id: d.id, ...d.attributes, svarId: sid || null, svar: sid ? svar.get(sid) : null }); }
    next = j.links?.next || null;
  }
  return out;
}

const [cmd, id, fil] = process.argv.slice(2);
try {
  if (cmd === 'lage') {
    const l = await alla();
    console.log(`${l.length} recensioner`);
    for (const x of l) console.log(`\n${x.id}\n[${x.createdDate.slice(0, 10)} ${x.territory} ${'★'.repeat(x.rating)}] ${x.title} – ${x.reviewerNickname}\n${x.body}${x.svar ? `\n  ↳ vårt svar (${x.svar.state}): ${x.svar.responseBody}` : ''}`);
  } else if (cmd === 'svara') {
    const text = fs.readFileSync(fil, 'utf8').trim();
    if (!text || text.length > 5970) throw new Error(`svaret är ${text.length} tecken (1–5970)`);
    const r = await call('POST', '/v1/customerReviewResponses', { data: { type: 'customerReviewResponses', attributes: { responseBody: text }, relationships: { review: { data: { type: 'customerReviews', id } } } } });
    console.log(`✓ svaret skickat (${r.data.attributes.state}) – syns i App Store inom ett dygn`);
  } else if (cmd === 'tabort') {
    const x = (await alla()).find((y) => y.id === id);
    if (!x?.svarId) throw new Error('recensionen har inget svar');
    await call('DELETE', `/v1/customerReviewResponses/${x.svarId}`); console.log('✓ svaret borttaget');
  } else console.log('lage | svara <id> <textfil> | tabort <id>');
} catch (e) { console.log(`✗ ${e.message}`); process.exitCode = 1; }
