// Nomineringar till App Store-redaktionen (Featuring Nominations) för Pixelcity via API (2026-12-02, Carl:
// "kan vi skapa nominations?"). En nominering är ett tips till Apples redaktörer om något de kan lyfta fram –
// den granskas inte av App Review och ger inget löfte om plats. Texten skrivs på engelska, för redaktörerna.
// Nyckeln (94H7H2CY53) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-nominering.mjs lage             alla nomineringar och deras läge
//   node app/tools/asc-nominering.mjs skapa [id]       skapa/uppdatera utkasten (rör aldrig en inskickad)
//   node app/tools/asc-nominering.mjs skicka <id>      skicka utkastet till Apple (kräver Carls ja)
//   node app/tools/asc-nominering.mjs radera <id>      ta bort ett utkast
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
  const r = await fetch(API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) throw new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 1200)}`);
  return j;
}

const SPRAK = ['sv', 'en-US', 'es-ES', 'de-DE', 'fr-FR', 'pl', 'it', 'pt-PT', 'pt-BR', 'nl-NL', 'no', 'da', 'id', 'tr', 'vi'];
const WEBB = 'https://8bitcat.github.io/snabbfilen/';
// Apple tar inte emot ett startdatum som redan passerat, så start = första dagen redaktionen kan lyfta det.
// event = referensnamn på händelserna i App Store (asc-event.mjs) som hör till nomineringen
export const NOMINERINGAR = {
  jul: {
    name: 'Pixelcity: Advent Calendar and Santa Land', type: 'NEW_CONTENT',
    start: '2026-12-08T08:00:00Z', slut: '2027-01-06T22:00:00Z',
    event: ['Jul i Pixelstaden 2026', 'Julkalendern 2026'],
    description: 'Pixelcity is a hand-drawn pixel art life sim made in Sweden. This December the whole city celebrates Christmas, with three new things to do:\n\n'
      + '- Advent calendar: 24 doors in the in-game phone, one new door every day until Christmas Eve, each with a gift for your home or wardrobe.\n'
      + '- Santa Land: a seasonal bus line takes you to a snowy village with Santa, reindeer, a bakery and northern lights at night. Work a shift as an elf in Santa\'s workshop: match the toy and the wrapping paper to the wish note and tie the bow.\n'
      + '- Christmas at home: trim the tree, light the fire and celebrate in the Dollhouse, alone or together with friends.\n\n'
      + 'Everything is free to play, without ads, and translated into 15 languages. Two in-app events are live for it.',
    notes: 'The seasonal content opens by itself on December 1 and closes on January 6. The game can also be tried in a browser at the link. Deep links: pixelcity://tomtelandet and pixelcity://dockskap/jul.',
  },
  // Carl 2026-12-02: "gör en nominering också för att vi har pet mode, och play mode och life mode"
  lagen: {
    name: 'Pixelcity: Three Ways to Play, Now with Pet Mode', type: 'NEW_CONTENT',
    start: '2026-12-06T08:00:00Z', slut: '2027-02-28T22:00:00Z',
    event: ['Pet mode 2026'],
    description: 'Pixelcity is a hand-drawn pixel art game made in Sweden. With the new Pet mode it is now three games in one, all picked from the start menu:\n\n'
      + '- Life mode: the life sim. Get a job, earn your pay, furnish a home and explore a city full of small districts, alone or with friends online.\n'
      + '- Play mode: the Dollhouse. Free building with the whole catalogue, no money and no goals, side by side with a friend.\n'
      + '- Pet mode (new): adopt cats, dogs, rabbits and small pets in a big pet shop and make a home for them. Pets are scared of the slide until you cheer them on. Two pets that do not know each other growl, hiss and sometimes roll into a cartoon fight cloud, then sniff shyly, and in time become best friends. Take your pet to visit a friend\'s home, build a daily streak, and open a 24-door advent calendar in December.\n\n'
      + 'Pet mode adds 438 items in ten departments, from a playground and a ride-on train to dumplings and squishies. Free to play, no ads, in 15 languages. An in-app event is live for it.',
    notes: 'Pet mode shipped in game version 0.185 as a content update. The game can also be tried in a browser at the link. Deep link straight into Pet mode: pixelcity://petmode. In the start menu, Life mode is New game/Continue and Play mode is the Dollhouse.',
  },
  dockskap: {
    name: 'Pixelcity: Build a Dollhouse with Friends', type: 'APP_ENHANCEMENTS',
    start: '2026-12-16T08:00:00Z', slut: '2027-02-28T22:00:00Z',
    event: ['Rymdstationen i Dockskåpet'],
    description: 'Pixelcity is a hand-drawn pixel art life sim made in Sweden: get a job, furnish your home, look after pets and explore a city full of small districts.\n\n'
      + 'The recent updates turn it into something to play together. In the Dollhouse you invite a friend with a notification and decorate the rooms side by side. The newest room is a space station with a rocket, a robot, a sleep pod, an alien and windows facing Earth.\n\n'
      + 'The game is free to play, has no ads, and is now available in 15 languages.',
    notes: 'The game can also be tried in a browser at the link. Deep link to the new room: pixelcity://dockskap/rymd.',
  },
};

async function lista() {
  const out = [];
  for (const s of ['DRAFT', 'SUBMITTED', 'ARCHIVED']) out.push(...((await call('GET', `/v1/nominations?filter[state]=${s}&limit=200`)).data || []));
  return out;
}
const hitta = async (id) => { const n = NOMINERINGAR[id]; if (!n) throw new Error(`okänd nominering: ${id}`); return [n, (await lista()).find((x) => x.attributes.name === n.name)]; };

async function skapa(id) {
  const [n, finns] = await hitta(id);
  if (finns && finns.attributes.state !== 'DRAFT') { console.log(`– ${id}: redan ${finns.attributes.state}, rörs inte`); return; }
  const ev = (await call('GET', `/v1/apps/${APP}/appEvents?limit=200`)).data.filter((e) => n.event.includes(e.attributes.referenceName));
  if (ev.length !== n.event.length) throw new Error(`${id}: hittade ${ev.length} av ${n.event.length} händelser`);
  const attributes = {
    name: n.name, type: n.type, description: n.description, notes: n.notes, submitted: false,
    publishStartDate: n.start, publishEndDate: n.slut, deviceFamilies: ['IPHONE', 'IPAD'], locales: SPRAK,
    supplementalMaterialsUris: [WEBB], hasInAppEvents: ev.length > 0, launchInSelectMarketsFirst: false, preOrderEnabled: false,
  };
  const relationships = { relatedApps: { data: [{ type: 'apps', id: APP }] }, inAppEvents: { data: ev.map((e) => ({ type: 'appEvents', id: e.id })) } };
  if (finns) { delete attributes.submitted; await call('PATCH', `/v1/nominations/${finns.id}`, { data: { type: 'nominations', id: finns.id, attributes, relationships } }); console.log(`✓ ${id}: utkastet uppdaterat (${finns.id})`); }
  else { const r = await call('POST', '/v1/nominations', { data: { type: 'nominations', attributes, relationships } }); console.log(`✓ ${id}: utkast skapat (${r.data.id})`); }
}

const [cmd, id] = process.argv.slice(2);
try {
  if (cmd === 'lage') { const l = await lista(); if (!l.length) console.log('inga nomineringar'); for (const x of l) console.log(x.id, x.attributes.state, x.attributes.type, '·', x.attributes.name, '·', (x.attributes.publishStartDate || '').slice(0, 10), '→', (x.attributes.publishEndDate || '').slice(0, 10)); }
  else if (cmd === 'skapa') { for (const k of id ? [id] : Object.keys(NOMINERINGAR)) await skapa(k); }
  else if (cmd === 'skicka') {
    const [, finns] = await hitta(id);
    if (!finns) throw new Error(`${id}: inget utkast – kör skapa först`);
    if (finns.attributes.state !== 'DRAFT') throw new Error(`${id}: redan ${finns.attributes.state}`);
    await call('PATCH', `/v1/nominations/${finns.id}`, { data: { type: 'nominations', id: finns.id, attributes: { submitted: true } } });
    console.log(`✓ ${id}: skickad till Apple`);
  } else if (cmd === 'radera') {
    const [, finns] = await hitta(id);
    if (!finns) throw new Error(`${id}: finns inte`);
    if (finns.attributes.state !== 'DRAFT') throw new Error(`${id}: ${finns.attributes.state} – bara utkast raderas här`);
    await call('DELETE', `/v1/nominations/${finns.id}`); console.log(`✓ ${id}: raderad`);
  } else console.log('lage | skapa [id] | skicka <id> | radera <id>');
} catch (e) { console.log(`✗ ${e.message}`); process.exitCode = 1; }
