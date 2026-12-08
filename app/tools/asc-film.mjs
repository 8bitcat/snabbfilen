// 🎬 Förhandsfilmen (App Preview) till Pixelcity i App Store Connect via API (2026-12-07).
// Filmerna görs av app/tools/film.mjs + film-klipp.mjs: app/store/film/<lang>/iphone.mp4 (1920×886) och ipad.mp4 (1600×1200).
//   node app/tools/asc-film.mjs lage                 vilka filmer varje språk har i versionen (app/package.json appVersion)
//   node app/tools/asc-film.mjs upp [locale,locale]  lägger upp filmen på språken (ersätter den som finns)
// Ett språk utan egen film (app/store/film/<lang>) får den engelska. Nyckeln läses bara för att signera anropen.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const ROT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROT, 'app/package.json'), 'utf8')).appVersion;
const SPRAK = { sv: 'sv', 'en-US': 'en', 'es-ES': 'es', 'de-DE': 'de', 'fr-FR': 'fr', pl: 'pl', it: 'it', 'pt-PT': 'pt', 'pt-BR': 'pt', 'nl-NL': 'nl', no: 'nb', da: 'da', id: 'id', tr: 'tr', vi: 'vi' };
const TYP = { iphone: 'IPHONE_61', ipad: 'IPAD_PRO_3GEN_129' };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function call(method, p, body) {
  for (let i = 0; ; i++) {
    const r = await fetch(p.startsWith('http') ? p : 'https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if ((r.status === 429 || r.status >= 500 || r.status === 401) && i < 4) { /* 401 kommer ibland utan orsak från Apple – prova igen */ await new Promise((f) => setTimeout(f, 3000 * (i + 1))); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 600)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }

const ver = (await alla(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).find((x) => x.attributes.versionString === VERSION);
if (!ver) throw new Error(`iOS ${VERSION} finns inte`);
const lok = await alla(`/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`);
const BARA = process.argv.includes('--ipad') ? 'ipad' : process.argv.includes('--iphone') ? 'iphone' : null;   // bara den enheten
const [, , cmd, arg] = process.argv.filter((x) => !/^--(ipad|iphone)$/.test(x));

if (cmd === 'lage') {
  for (const l of lok) {
    const sets = (await call('GET', `/v1/appStoreVersionLocalizations/${l.id}/appPreviewSets?include=appPreviews&limit=20`));
    const filmer = Object.fromEntries((sets.included || []).map((x) => [x.id, x.attributes]));
    console.log(l.attributes.locale.padEnd(6), sets.data.map((s) => `${s.attributes.previewType}: ${(s.relationships.appPreviews.data || []).map((x) => `${filmer[x.id]?.assetDeliveryState?.state || filmer[x.id]?.videoDeliveryState?.state || '?'}${(filmer[x.id]?.videoDeliveryState?.errors || filmer[x.id]?.assetDeliveryState?.errors || []).map((e) => ' ' + e.code + ' ' + e.description).join('')}`).join(',') || 'tom'}`).join(' | ') || '–');
  }
}

if (cmd === 'upp') {
  const valda = arg ? arg.split(',') : Object.keys(SPRAK);
  for (const loc of valda) {
    const l = lok.find((x) => x.attributes.locale === loc);
    if (!l) { console.log(`✗ ${loc}: språket finns inte i versionen`); continue; }
    const egen = path.join(ROT, 'app/store/film', SPRAK[loc]);
    const mapp = fs.existsSync(path.join(egen, 'iphone.mp4')) ? egen : path.join(ROT, 'app/store/film/en');
    const sets = (await call('GET', `/v1/appStoreVersionLocalizations/${l.id}/appPreviewSets?include=appPreviews&limit=20`)).data;
    for (const [enhet, typ] of Object.entries(TYP).filter(([e]) => !BARA || e === BARA)) {
      const fil = path.join(mapp, enhet + '.mp4');
      if (!fs.existsSync(fil)) continue;
      try {
        let set = sets.find((s) => s.attributes.previewType === typ);
        if (set) for (const x of set.relationships.appPreviews.data || []) await call('DELETE', `/v1/appPreviews/${x.id}`);
        else set = (await call('POST', '/v1/appPreviewSets', { data: { type: 'appPreviewSets', attributes: { previewType: typ }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: l.id } } } } })).data;
        const buf = fs.readFileSync(fil);
        const res = (await call('POST', '/v1/appPreviews', { data: { type: 'appPreviews', attributes: { fileName: `pixelcity-${enhet}.mp4`, fileSize: buf.length, mimeType: 'video/mp4', previewFrameTimeCode: '00:00:02:00' }, relationships: { appPreviewSet: { data: { type: 'appPreviewSets', id: set.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appPreviews/${res.id}`, { data: { type: 'appPreviews', id: res.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
        console.log(`✓ ${loc} ${typ} (${path.basename(mapp)}, ${(buf.length / 1e6).toFixed(1)} MB)`);
      } catch (e) { console.log(`✗ ${loc} ${typ}\n  ${e.message}`); process.exitCode = 1; }
    }
  }
}
