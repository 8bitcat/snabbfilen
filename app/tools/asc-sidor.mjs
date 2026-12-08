// 🧭 Egna produktsidor (Custom Product Pages) och framlyfta köp för Pixelcity i App Store Connect via API (2026-12-07).
//   node app/tools/asc-sidor.mjs lage          sidorna, deras språk och bilder, och vilka köp som är framlyfta
//   node app/tools/asc-sidor.mjs sidor         skapar sidorna Pet mode och Dockskåpet (engelska + svenska) med bilderna
//                                              i app/store/sidor/<sida>/<lang>/ (app/tools/sida-snap.mjs)
//   node app/tools/asc-sidor.mjs kop           lägger upp köpens bilder (app/store/kop/<vara>.png) och lyfter fram köpen –
//                                              AVSTÄNGDA tills appen 1.7 är ute (äldre appar kan inte ta emot köpet)
//   node app/tools/asc-sidor.mjs kop-pa        slår på de framlyfta köpen (först när 1.7 är släppt)
// Sidorna och bilderna granskas av Apple – inskicket görs separat och bara på Carls ja.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405', SKU = 'io.eightbitcat.pixelcity.';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const ROT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function call(method, p, body) {
  for (let i = 0; ; i++) {
    let r; try { r = await fetch(p.startsWith('http') ? p : 'https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { if (i < 6) { await new Promise((f) => setTimeout(f, 4000 * (i + 1))); continue; } throw e; }   /* nätet eller Apple svarade inte – prova igen */
    const txt = await r.text();
    if ((r.status === 429 || r.status >= 500 || r.status === 401) && i < 6) { await new Promise((f) => setTimeout(f, 3000 * (i + 1))); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (typ, id) => ({ data: { type: typ, id } });
async function laddaUpp(typ, attrs, relationships, fil) {
  const buf = fs.readFileSync(fil);
  const res = (await call('POST', `/v1/${typ}`, { data: { type: typ, attributes: { fileName: path.basename(fil), fileSize: buf.length, ...attrs }, relationships } })).data;
  for (const op of res.attributes.uploadOperations) {
    const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
    const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`uppladdning ${fil} ${r.status}`);
  }
  await call('PATCH', `/v1/${typ}/${res.id}`, { data: { type: typ, id: res.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  return res.id;
}

const SIDOR = {
  petmode: { namn: 'Pet mode', lank: 'pixelcity://petmode', text: {
    'en-US': 'Adopt cats, dogs, rabbits and small pets, build them a playground and watch them become friends. Feed, pet and play every day in Pet mode.',
    sv: 'Adoptera katter, hundar, kaniner och smådjur, bygg en lekplats och se dem bli vänner. Mata, klappa och lek varje dag i Pet mode.' } },
  dock: { namn: 'Dockskåpet', lank: 'pixelcity://dockskap', text: {
    'en-US': 'Build your own dollhouse room by room with hundreds of furniture pieces and themes – then invite your friends and build together.',
    sv: 'Bygg ditt eget dockskåp rum för rum med hundratals möbler och teman – och bjud sedan in dina vänner och bygg tillsammans.' } },
};
const MAPP = { 'en-US': 'en', sv: 'sv' };
const ENHET_TYP = { iphone63: 'APP_IPHONE_61', ipad: 'APP_IPAD_PRO_3GEN_129' };
const KOP = ['dock.rymd', 'dock.slott', 'djur.start', 'evig.stuga'];   // i den ordning de visas på butikssidan

const [, , cmd] = process.argv;
const sidor = async () => alla(`/v1/apps/${APP}/appCustomProductPages?limit=50`);
const versionAv = async (sidId) => (await alla(`/v1/appCustomProductPages/${sidId}/appCustomProductPageVersions?limit=10`))[0];

if (cmd === 'lage') {
  for (const s of await sidor()) {
    const v = await versionAv(s.id);
    console.log(`sida ${s.attributes.name} (${s.id}) ${s.attributes.url || ''} · version ${v?.id} ${v?.attributes.state} ${v?.attributes.deepLink || ''}`);
    for (const l of v ? await alla(`/v1/appCustomProductPageVersions/${v.id}/appCustomProductPageLocalizations?limit=50`) : []) {
      const sets = await call('GET', `/v1/appCustomProductPageLocalizations/${l.id}/appScreenshotSets?include=appScreenshots&limit=20`);
      console.log(`  ${l.attributes.locale.padEnd(6)} ${sets.data.map((x) => `${x.attributes.screenshotDisplayType}:${(x.relationships.appScreenshots.data || []).length}`).join(' ') || 'inga bilder'}`);
    }
  }
  const lyft = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
  console.log('framlyfta köp:', lyft.length ? '' : 'inga');
  for (const x of lyft) console.log(`  ${x.id} ${x.attributes.state} på=${x.attributes.enabled} alla=${x.attributes.visibleForAllUsers} köp=${x.relationships?.inAppPurchaseV2?.data?.id}`);
}

if (cmd === 'sidor') {
  const finns = await sidor();
  for (const [id, S] of Object.entries(SIDOR)) {
    let sida = finns.find((x) => x.attributes.name === S.namn);
    if (!sida) {
      const locs = Object.keys(S.text);
      const j = await call('POST', '/v1/appCustomProductPages', {
        data: { type: 'appCustomProductPages', attributes: { name: S.namn }, relationships: { app: rel('apps', APP), appCustomProductPageVersions: { data: [{ type: 'appCustomProductPageVersions', id: '${v}' }] } } },
        included: [
          { type: 'appCustomProductPageVersions', id: '${v}', attributes: { deepLink: S.lank }, relationships: { appCustomProductPageLocalizations: { data: locs.map((l) => ({ type: 'appCustomProductPageLocalizations', id: '${' + l + '}' })) } } },
          ...locs.map((l) => ({ type: 'appCustomProductPageLocalizations', id: '${' + l + '}', attributes: { locale: l, promotionalText: S.text[l] } })),
        ],
      });
      sida = j.data;
      console.log(`+ sida ${S.namn} (${sida.id})`);
    }
    const v = await versionAv(sida.id);
    for (const l of await alla(`/v1/appCustomProductPageVersions/${v.id}/appCustomProductPageLocalizations?limit=50`)) {
      const mapp = path.join(ROT, 'app/store/sidor', id, MAPP[l.attributes.locale] || 'en');
      const sets = (await call('GET', `/v1/appCustomProductPageLocalizations/${l.id}/appScreenshotSets?include=appScreenshots&limit=20`)).data;
      for (const [enhet, TYP] of Object.entries(ENHET_TYP)) {
        const filer = fs.existsSync(mapp) ? fs.readdirSync(mapp).filter((f) => new RegExp(`^${enhet}-\\d+-[a-z]+\\.png$`).test(f)).sort((a, b) => +a.split('-')[1] - +b.split('-')[1]) : [];
        if (!filer.length) { console.log(`  ✗ ${S.namn} ${l.attributes.locale} ${enhet}: inga bilder i ${mapp}`); continue; }
        let set = sets.find((x) => x.attributes.screenshotDisplayType === TYP);
        if (set) for (const x of set.relationships.appScreenshots.data || []) await call('DELETE', `/v1/appScreenshots/${x.id}`);
        else set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: TYP }, relationships: { appCustomProductPageLocalization: rel('appCustomProductPageLocalizations', l.id) } } })).data;
        for (const f of filer) await laddaUpp('appScreenshots', {}, { appScreenshotSet: rel('appScreenshotSets', set.id) }, path.join(mapp, f));
        console.log(`  ✓ ${S.namn} ${l.attributes.locale} ${TYP}: ${filer.length} bilder`);
      }
    }
  }
}

if (cmd === 'kop' || cmd === 'kop-pa') {
  const iap = await alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
  const lyft = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
  for (const vara of KOP) {
    const k = iap.find((x) => x.attributes.productId === SKU + vara);
    if (!k) { console.log(`✗ ${vara}: köpet finns inte`); continue; }
    try {
      let l = lyft.find((x) => x.relationships?.inAppPurchaseV2?.data?.id === k.id);
      if (cmd === 'kop-pa') {
        if (!l) { console.log(`✗ ${vara}: inte framlyft än – kör kop först`); continue; }
        await call('PATCH', `/v1/promotedPurchases/${l.id}`, { data: { type: 'promotedPurchases', id: l.id, attributes: { enabled: true, visibleForAllUsers: true } } });
        console.log(`✓ ${vara}: framlyft och påslaget`);
        continue;
      }
      const bilder = (await call('GET', `/v2/inAppPurchases/${k.id}/images`)).data;
      if (!bilder.length) { await laddaUpp('inAppPurchaseImages', {}, { inAppPurchase: rel('inAppPurchases', k.id) }, path.join(ROT, 'app/store/kop', vara + '.png')); console.log(`+ ${vara}: bild uppladdad`); }
      if (!l) { l = (await call('POST', '/v1/promotedPurchases', { data: { type: 'promotedPurchases', attributes: { visibleForAllUsers: true, enabled: false }, relationships: { app: rel('apps', APP), inAppPurchaseV2: rel('inAppPurchases', k.id) } } })).data; console.log(`+ ${vara}: framlyft (avstängt tills 1.7 är ute)`); }
      else console.log(`✓ ${vara}: finns redan (${l.attributes.state}, på=${l.attributes.enabled})`);
    } catch (e) { console.log(`✗ ${vara}\n  ${e.message}`); process.exitCode = 1; }
  }
  // ordningen på butikssidan
  if (cmd === 'kop') {
    const nu = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
    const ordnade = KOP.map((vara) => nu.find((x) => x.relationships?.inAppPurchaseV2?.data?.id === iap.find((q) => q.attributes.productId === SKU + vara)?.id)).filter(Boolean);
    if (ordnade.length > 1) { try { await call('PATCH', `/v1/apps/${APP}/relationships/promotedPurchases`, { data: ordnade.map((x) => ({ type: 'promotedPurchases', id: x.id })) }); console.log('✓ ordningen satt'); } catch (e) { console.log('✗ ordningen: ' + e.message.slice(0, 200)); } }
  }
}
