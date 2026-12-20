// 📈 Bonus 13: Product Page Optimization (PPO) för Pixelcity via App Store Connect API (Carl 2026-12-20 via tornet,
// apprapportens förslag p5). Testet «Djuren först»: varianten har bilden «Adoptera ditt första djur»
// (app/tools/ppo-snap.mjs) först och sedan de tre iPhone-bilder som ligger ute. Hälften av besökarna i en-US och sv
// ser varianten; övriga språk och iPad visar originalet. Apple granskar varianten innan testet kan starta.
// Bara skärmbilder: alternativa ikoner måste ligga i bygget och tas med i nästa version.
// Nyckeln (94H7H2CY53) läses bara för att signera anropen – den skrivs aldrig ut.
//   node app/tools/asc-ppo.mjs lista     testerna och deras läge
//   node app/tools/asc-ppo.mjs skapa     testet, varianten och bilderna (om de saknas)
//   node app/tools/asc-ppo.mjs skicka    varianten till granskning i ett EGET inskick (Apple tillåter inte test och
//                                         appversion i samma reviewSubmission)
//   node app/tools/asc-ppo.mjs starta    starta testet när Apple har godkänt det (låt det gå i minst 14 dagar)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const MAPP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'ppo');
const NAMN = 'Djuren först';
const ORDNING = ['iphone63-djur.png', 'original-1.png', 'original-2.png', 'original-3.png'];
const LOKALER = { 'en-US': 'en', sv: 'sv' };   // App Store-språk → mapp i app/store/ppo
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  if (r.status === 429 && forsok < 6) { console.log(`  (Apple: för många anrop – väntar ${30 * (forsok + 1)} s)`); await new Promise((ok) => setTimeout(ok, 30_000 * (forsok + 1))); return call(method, p, body, forsok + 1); }
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });

async function laddaUpp(setId, fil, fileName) {
  const buf = fs.readFileSync(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  return r.data.id;
}
const tester = () => alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`);
const vanta = (ms) => new Promise((ok) => setTimeout(ok, ms));

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  for (const e of await tester()) {
    console.log(`${e.attributes.name}: ${e.attributes.state} · ${e.attributes.trafficProportion} % · start ${e.attributes.startDate || '–'} · slut ${e.attributes.endDate || '–'} (${e.id})`);
    for (const t of await alla(`/v2/appStoreVersionExperiments/${e.id}/appStoreVersionExperimentTreatments`)) {
      for (const l of await alla(`/v1/appStoreVersionExperimentTreatments/${t.id}/appStoreVersionExperimentTreatmentLocalizations`)) {
        for (const s of await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets`)) {
          const sh = await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots`);
          console.log(`  ${t.attributes.name} · ${l.attributes.locale} · ${s.attributes.screenshotDisplayType}: ${sh.map((q) => `${q.attributes.fileName} (${q.attributes.assetDeliveryState?.state || '?'})`).join(', ')}`);
        }
      }
    }
  }
}
if (cmd === 'skapa') {
  for (const mapp of Object.values(LOKALER)) for (const f of ORDNING) if (!fs.existsSync(path.join(MAPP, mapp, f))) throw new Error(`saknas: app/store/ppo/${mapp}/${f} (kör app/tools/ppo-snap.mjs)`);
  let e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) { e = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: NAMN, platform: 'IOS', trafficProportion: 50 }, relationships: { app: rel('apps', APP) } } })).data; console.log(`+ test ${NAMN} (${e.id})`); }
  const beh = await alla(`/v2/appStoreVersionExperiments/${e.id}/appStoreVersionExperimentTreatments`);
  let t = beh[0];
  if (!t) { t = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: NAMN }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', e.id) } } })).data; console.log(`+ variant (${t.id})`); }
  const lok = await alla(`/v1/appStoreVersionExperimentTreatments/${t.id}/appStoreVersionExperimentTreatmentLocalizations`);
  for (const [locale, mapp] of Object.entries(LOKALER)) {
    let l = lok.find((x) => x.attributes.locale === locale);
    if (!l) { l = (await call('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', t.id) } } })).data; console.log(`  + ${locale}`); }
    const set = (await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets`)).find((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_61')
      || (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_61' }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
    let har = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
    const namn = (s) => s.attributes.fileName || '';
    // Apple kan ha kopierat originalets bilder (stående-1…3) in i varianten – då laddas bara djurbilden upp
    if (!har.some((s) => namn(s) === 'djuren-forst.png')) { await laddaUpp(set.id, path.join(MAPP, mapp, ORDNING[0]), 'djuren-forst.png'); console.log(`  ${locale}: djuren-forst.png`); }
    for (const [i, f] of ORDNING.slice(1).entries()) {
      if (har.some((s) => namn(s) === `stående-${i + 1}.png`)) continue;
      await laddaUpp(set.id, path.join(MAPP, mapp, f), `stående-${i + 1}.png`); console.log(`  ${locale}: stående-${i + 1}.png`);
    }
    // ordningen: djurbilden först, sedan stående-1…3
    for (let k = 0; k < 20; k++) { har = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`); if (har.length >= 4) break; await vanta(3000); }
    const plats = (s) => (namn(s) === 'djuren-forst.png' ? 0 : (+(namn(s).match(/stående-(\d)/) || [])[1] || 9));
    const ord = [...har].sort((a, b) => plats(a) - plats(b));
    await call('PATCH', `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: ord.map((s) => ({ type: 'appScreenshots', id: s.id })) });
    console.log(`  ${locale}: ordning ${ord.map(namn).join(', ')}`);
  }
  console.log('klart – skicka varianten till granskning med: node app/tools/asc-ppo.mjs skicka');
}
if (cmd === 'skicka') {
  const e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) throw new Error('inget test ' + NAMN);
  if (e.attributes.state !== 'PREPARE_FOR_SUBMISSION') { console.log(`${NAMN}: ${e.attributes.state} – inget att skicka`); process.exit(0); }
  const rs = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  try {
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', e.id) } } });
    await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
    console.log(`✓ ${NAMN} inskickat till granskning (${rs.id})`);
  } catch (err) {
    try { await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { canceled: true } } }); } catch { /* tomt utkast får ligga */ }
    throw err;
  }
}
if (cmd === 'starta') {
  const e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) throw new Error('inget test ' + NAMN);
  await call('PATCH', `/v2/appStoreVersionExperiments/${e.id}`, { data: { type: 'appStoreVersionExperiments', id: e.id, attributes: { started: true } } });
  console.log(`✓ ${NAMN} startat`);
}
