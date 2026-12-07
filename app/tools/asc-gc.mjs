// 🏆 Game Center för Pixelcity i App Store Connect via API (2026-12-07): prestationer och topplistor med namn på alla
// språk och bild. Listan är samma som i spelet (js/core/gc.js) – texterna står i app/tools/asc-gc.json, bilderna i
// app/store/gc/<id>.png (1024×1024, ritas av spelets pixelikoner).
//   node app/tools/asc-gc.mjs lage      vad som finns hos Apple
//   node app/tools/asc-gc.mjs skapa     skapar det som saknas (prestationer, topplistor, språk, bilder) – gör inget dubbelt
// Nyckeln (94H7H2CY53) läses bara för att signera anropen.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405', PRE = 'pc.';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const ROT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const J = JSON.parse(fs.readFileSync(path.join(ROT, 'app/tools/asc-gc.json'), 'utf8'));
const SPRAK = [...J.sprak, 'pt-BR'], ix = (loc) => (loc === 'pt-BR' ? J.sprak.indexOf('pt-PT') : J.sprak.indexOf(loc));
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
    if ((r.status === 429 || r.status >= 500) && i < 4) { await new Promise((f) => setTimeout(f, 3000 * (i + 1))); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 600)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (typ, id) => ({ data: { type: typ, id } });
async function bild(typ, relNamn, relTyp, lokId, fil) {
  const buf = fs.readFileSync(fil);
  const res = (await call('POST', `/v1/${typ}`, { data: { type: typ, attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships: { [relNamn]: rel(relTyp, lokId) } } })).data;
  for (const op of res.attributes.uploadOperations) {
    const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
    const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`uppladdning ${fil} ${r.status}`);
  }
  await call('PATCH', `/v1/${typ}/${res.id}`, { data: { type: typ, id: res.id, attributes: { uploaded: true } } });
}

const detalj = (await call('GET', `/v1/apps/${APP}/gameCenterDetail`)).data;
const [, , cmd] = process.argv;
const pre = await alla(`/v1/gameCenterDetails/${detalj.id}/gameCenterAchievements?limit=200`);
const top = await alla(`/v1/gameCenterDetails/${detalj.id}/gameCenterLeaderboards?limit=200`);

if (cmd === 'lage') {
  console.log('Game Center-detalj', detalj.id, JSON.stringify(detalj.attributes));
  for (const a of pre) { const l = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`); console.log('prestation', a.attributes.vendorIdentifier.padEnd(16), a.attributes.points, a.attributes.archived ? 'arkiverad' : '', `${l.length} språk`); }
  for (const t of top) { const l = await alla(`/v1/gameCenterLeaderboards/${t.id}/localizations?limit=50`); console.log('topplista ', t.attributes.vendorIdentifier.padEnd(16), t.attributes.submissionType, `${l.length} språk`); }
}

if (cmd === 'skapa') {
  for (const A of J.prestationer) {
    let a = pre.find((x) => x.attributes.vendorIdentifier === PRE + A.id);
    if (!a) {
      a = (await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements', attributes: { referenceName: A.namn[0], vendorIdentifier: PRE + A.id, points: A.poang, showBeforeEarned: true, repeatable: false }, relationships: { gameCenterDetail: rel('gameCenterDetails', detalj.id) } } })).data;
      console.log('+ prestation', A.id);
    }
    const finns = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    for (const loc of SPRAK) {
      if (finns.some((l) => l.attributes.locale === loc)) continue;
      const i = ix(loc);
      const l = (await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations', attributes: { locale: loc, name: A.namn[i], beforeEarnedDescription: A.text[i], afterEarnedDescription: A.text[i] }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', a.id) } } })).data;
      await bild('gameCenterAchievementImages', 'gameCenterAchievementLocalization', 'gameCenterAchievementLocalizations', l.id, path.join(ROT, 'app/store/gc', A.id + '.png'));
      console.log('  +', A.id, loc);
    }
  }
  for (const T of J.topplistor) {
    let t = top.find((x) => x.attributes.vendorIdentifier === PRE + T.id);
    if (!t) {
      t = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { referenceName: T.namn[0], vendorIdentifier: PRE + T.id, defaultFormatter: 'INTEGER', submissionType: 'BEST_SCORE', scoreSortType: 'DESC', scoreRangeStart: '0', scoreRangeEnd: '100000000' }, relationships: { gameCenterDetail: rel('gameCenterDetails', detalj.id) } } })).data;
      console.log('+ topplista', T.id);
    }
    const finns = await alla(`/v1/gameCenterLeaderboards/${t.id}/localizations?limit=50`);
    for (const loc of SPRAK) {
      if (finns.some((l) => l.attributes.locale === loc)) continue;
      const i = ix(loc), suf = T.suffix[i];
      const l = (await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale: loc, name: T.namn[i], ...(suf ? { formatterSuffix: suf, formatterSuffixSingular: suf } : {}) }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', t.id) } } })).data;
      await bild('gameCenterLeaderboardImages', 'gameCenterLeaderboardLocalization', 'gameCenterLeaderboardLocalizations', l.id, path.join(ROT, 'app/store/gc', 'lista-' + T.id + '.png'));
      console.log('  +', T.id, loc);
    }
  }
  console.log('klart');
}
