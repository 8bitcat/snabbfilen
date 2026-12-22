// Prov för 💌 ÖNSKEMÅLEN (src/index.js onskemal) med ett låtsas-KV i minnet – ingen wrangler.
//   • ett nytt önskemål syns bara för den som skrev det («granskas») tills det är granskat – inte i kön
//   • granskningen kräver nyckeln; godkänt → i kön med originaltexten eller en omskriven text; status byggs/klart
//   • hjärtan: ett per spelare, ett tryck till tar bort det; bara på önskemål i kön
//   • högst tre om dagen per spelare; för kort text nekas; HTML tvättas bort
//   • en uppfylld berättelse (vem, vad hen önskade, vad hen fick med bilder) syns i listan; bara bilder i assets/onskemal/
//   • 💎 diamanthjärtat: räknas för sig (metadata d), går först i kön, rätt mejl; äldre spel får samma guld/silver som förut
//   • 🥇🥈 guld- och silverhjärtan: bara ett äkta kvitto (Apple-kedjan, här en låtsad med samma märken) räknas, en gång per
//     transaktion; önskemålet får guld/silver och ett mejl går iväg; fel vara, fel app, fel nyckel och kedja utan märke nekas
// Kör: cd server/kbk-push && node onskemal-test.mjs
import worker from './src/index.js';
import { testKedja } from './test-kedja.mjs';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
function kv() {
  const m = new Map();
  return {
    m,
    async get(k, typ) { const r = m.get(k); if (!r) return null; return typ === 'json' ? JSON.parse(r.v) : r.v; },
    async getWithMetadata(k, typ) { const r = m.get(k); return r ? { value: typ === 'json' ? JSON.parse(r.v) : r.v, metadata: r.md || null } : { value: null, metadata: null }; },
    async put(k, v, o = {}) { if (o.metadata && JSON.stringify(o.metadata).length > 1024) throw new Error('metadata för stor'); m.set(k, { v, md: o.metadata, ttl: o.expirationTtl }); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: m.get(name).md })), list_complete: true }; },
  };
}
const env = { KBK: kv(), ONSKE_NYCKEL: 'hemlig-prov' };
const post = async (vag, d) => { const r = await worker.fetch(new Request(`https://kbk.8bitcat.io/onskemal/${vag}`, { method: 'POST', body: JSON.stringify(d), headers: { 'content-type': 'application/json' } }), env, {}); return { status: r.status, ...(await r.json()) }; };
const A = 'spelare-aaaa', B = 'spelare-bbbb';

const n1 = await post('ny', { vem: A, namn: 'Cheyenne', text: 'A police job <b>please</b>!', sprak: 'en' });
ok(n1.ok && n1.oid, `nytt önskemål sparas (${n1.oid})`);
let lA = await post('lista', { vem: A }), lB = await post('lista', { vem: B });
ok(lA.mina.length === 1 && lA.mina[0].status === 'granskas' && lA.ko.length === 0, 'den som skrev ser sitt önskemål som «granskas» – kön är tom');
ok(lB.mina.length === 0 && lB.ko.length === 0, 'en annan spelare ser det inte innan det är granskat');
ok(!/[<>]/.test(lA.mina[0].text), `HTML tvättas bort (${lA.mina[0].text})`);
ok((await post('satt', { nyckel: 'fel', oid: n1.oid, status: 'ko' })).status === 403, 'granskning utan rätt nyckel nekas');
const g = await post('satt', { nyckel: 'hemlig-prov', oid: n1.oid, status: 'ko', text: 'Ett polisjobb' });
ok(g.ok && g.s === 'ko' && g.v === 'Ett polisjobb', 'godkänt med omskriven text');
lB = await post('lista', { vem: B });
ok(lB.ko.length === 1 && lB.ko[0].text === 'Ett polisjobb' && lB.ko[0].namn === 'Cheyenne' && lB.ko[0].status === 'ko', 'nu syns det i kön för alla');
const h1 = await post('hjarta', { vem: B, oid: n1.oid });
ok(h1.ok && h1.hjartan === 1 && h1.mitt, 'ett hjärta');
const h2 = await post('hjarta', { vem: B, oid: n1.oid });
ok(h2.hjartan === 0 && !h2.mitt, 'ett tryck till tar bort hjärtat');
await post('hjarta', { vem: B, oid: n1.oid }); await post('hjarta', { vem: A, oid: n1.oid });
lB = await post('lista', { vem: B });
ok(lB.ko[0].hjartan === 2 && lB.ko[0].mitt, 'två spelare – två hjärtan, mitt syns');
// ett utan omskrivning: originaltexten visas
const n2 = await post('ny', { vem: B, namn: '', text: 'Fler frisyrer till hundarna' });
await post('satt', { nyckel: 'hemlig-prov', oid: n2.oid, status: 'byggs', svar: 'Kommer i nästa version' });
lA = await post('lista', { vem: A });
const o2 = lA.ko.find((o) => o.oid === n2.oid);
ok(o2 && o2.text === 'Fler frisyrer till hundarna' && o2.status === 'byggs' && o2.svar === 'Kommer i nästa version', 'godkänt utan omskrivning: originaltexten, status «byggs» och ett svar');
ok((await post('hjarta', { vem: A, oid: 'finnsinte' })).status === 404, 'hjärta på något som inte finns: 404');
// gränser
ok((await post('ny', { vem: A, text: 'hej' })).status === 400, 'för kort text nekas');
await post('ny', { vem: A, text: 'Önskan nummer två' }); await post('ny', { vem: A, text: 'Önskan nummer tre' });
ok((await post('ny', { vem: A, text: 'Önskan nummer fyra' })).status === 429, 'högst tre om dagen per spelare');
ok((await post('ny', { vem: 'x', text: 'Utan giltig spelare' })).status === 400, 'utan giltigt spelar-id nekas');
const lang = await post('ny', { vem: 'spelare-cccc', text: '🐱'.repeat(280) });
ok(lang.ok, 'en lång text med emoji ryms (metadata under 1 kB)');
// nej: försvinner ur kön
await post('satt', { nyckel: 'hemlig-prov', oid: n2.oid, status: 'nej' });
ok(!(await post('lista', { vem: A })).ko.some((o) => o.oid === n2.oid), 'status «nej» – borta ur kön');
ok(env.KBK.m.get(`ow:${n2.oid}`)?.ttl === 14 * 86400, 'status «nej» – raderas av sig självt efter två veckor');
ok(env.KBK.m.get(`ow:${n1.oid}`)?.ttl === undefined, 'ett godkänt önskemål raderas inte');
// uppfylld berättelse
const u = await post('uppfylld', { nyckel: 'hemlig-prov', uppfylld: { id: 'cheyenne', namn: 'Cheyenne', datum: '18 dec 2026', onskan: ['Fler mysterier'], fick: [{ text: 'Tio mysterier', bild: 'assets/onskemal/mysterier.jpg' }, { text: 'Fusk', bild: 'https://evil.example/x.png' }], ver: '0.194.0' } });
ok(u.ok, 'en uppfylld berättelse sparas');
const lu = (await post('lista', { vem: B })).uppfyllda;
ok(lu.length === 1 && lu[0].namn === 'Cheyenne' && lu[0].fick[0].bild === 'assets/onskemal/mysterier.jpg' && lu[0].fick[1].bild === '', 'den syns i listan, och bara bilder i assets/onskemal/ följer med');
// ett önskemål från ett mejl läggs in färdiggranskat
ok((await post('skapa', { nyckel: 'fel', text: 'Bilar i staden' })).status === 403, 'skapa utan nyckel nekas');
const sk = await post('skapa', { nyckel: 'hemlig-prov', text: 'Bilar i staden', namn: 'Cheyenne', status: 'byggs', svar: 'Snart' });
const os = (await post('lista', { vem: B })).ko.find((o) => o.oid === sk.oid);
ok(sk.ok && os && os.text === 'Bilar i staden' && os.status === 'byggs' && os.namn === 'Cheyenne' && os.svar === 'Snart', 'skapa: syns direkt i kön med status och svar');
ok((await post('hjarta', { vem: B, oid: sk.oid })).hjartan === 1, 'skapa: går att ge hjärta');
const alla = await post('alla', { nyckel: 'hemlig-prov' });
ok(alla.ok && alla.alla.length >= 5 && alla.alla.some((o) => o.original === 'A police job please !' || /police/.test(o.original)), 'granskningslistan visar originaltexten');

// 🥇🥈 guld- och silverhjärtan
{
  const kedja = testKedja(), utan = testKedja({ utanMarke: true }), mejl = [];
  env.TEST_ROT = kedja.rotSha; env.TOPIC = 'io.eightbitcat.pixelcity'; env.MEJL_TILL = 'test@exempel.se';
  env.MEJL = { send: async (m) => { mejl.push(m); } };
  env.__EmailMessage = class { constructor(f, t, raw) { this.from = f; this.to = t; this.raw = raw; } };
  const kop = (txid, prod = 'onske.guld', extra = {}) => ({ transactionId: txid, productId: 'io.eightbitcat.pixelcity.' + prod, bundleId: 'io.eightbitcat.pixelcity', environment: 'Sandbox', ...extra });
  const g1 = await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000001')) });
  ok(g1.ok && g1.niva === 'guld' && g1.guld === 1, 'guldhjärta: äkta kvitto räknas');
  ok(mejl.length === 1 && mejl[0].to === 'test@exempel.se' && /Subject: =\?UTF-8\?B\?/.test(mejl[0].raw), 'guldhjärta: ett mejl går iväg');
  const kroppen = Buffer.from(mejl[0].raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8');
  ok(/Bilar i staden/.test(kroppen) && /2000000001/.test(kroppen) && /Sandbox/.test(kroppen) && kroppen.includes(sk.oid), 'mejlet har önskemålet, transaktionen, miljön och id:t');
  ok((await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000001')) })).redan === true && mejl.length === 1, 'samma transaktion igen räknas inte och mejlas inte');
  const s1 = await post('guld', { vem: A, oid: sk.oid, jws: kedja.signera(kop('2000000002', 'onske.silver')) });
  ok(s1.ok && s1.niva === 'silver' && s1.silver === 1 && s1.guld === 1, 'silverhjärta räknas för sig');
  const iko = (await post('lista', { vem: A })).ko.find((o) => o.oid === sk.oid);
  ok(iko.guld === 1 && iko.silver === 1, 'kön visar guld och silver');
  ok((await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000003', 'djur.hjartan100')) })).fel === 'fel vara', 'en annan vara nekas');
  ok((await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000004', 'onske.guld', { bundleId: 'io.annan.app' })) })).fel === 'fel vara', 'en annan app nekas');
  ok((await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000005'), { annanNyckel: true }) })).status === 403, 'fel signatur nekas');
  const utanRot = env.TEST_ROT; env.TEST_ROT = utan.rotSha;
  ok((await post('guld', { vem: B, oid: sk.oid, jws: utan.signera(kop('2000000006')) })).orsak === 'saknar Apples märke', 'en kedja utan Apples märken nekas');
  env.TEST_ROT = utanRot;
  delete env.TEST_ROT;
  ok((await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000007')) })).orsak === 'inte Apples rot', 'utan testroten: bara Apples riktiga rot godtas');
  env.TEST_ROT = kedja.rotSha;
  ok((await post('guld', { vem: B, oid: sk.oid, jws: 'skräp' })).status === 403, 'skräp nekas');
  const g2 = await post('guld', { vem: B, oid: 'finnsinte', jws: kedja.signera(kop('2000000008')) });
  ok(g2.ok && g2.oid === '' && mejl.length === 3 && /inget önskemål valt/.test(Buffer.from(mejl[2].raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8')), 'köp utan önskemål: sparas och mejlas ändå');
  const kl = await post('kop', { nyckel: 'hemlig-prov' });
  ok(kl.ok && kl.kop.length === 3 && kl.kop.every((k) => k.mejlad), 'granskningen ser alla tre köpen, alla mejlade');
  ok((await post('kop', { nyckel: 'fel' })).status === 403, 'köplistan kräver nyckeln');
  ok((await post('mejltest', { nyckel: 'hemlig-prov' })).ok === true && mejl.length === 4, 'mejltest skickar ett mejl');
  ok((await post('mejltest', { nyckel: 'fel' })).status === 403 && mejl.length === 4, 'mejltest kräver nyckeln');
  // 🥇 på någon annans önskemål (Carl 22 dec: «lyfta andras förslag i listan»): räknas på det valda önskemålet,
  // och mejlet säger vem som önskade och vem som gav hjärtat (givarens smeknamn från hens egna önskemål)
  const kropp = (i) => Buffer.from(mejl[i].raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8');
  const C = 'spelare-dddd';
  await post('ny', { vem: C, namn: 'Leo', text: 'Fler katter i djuraffären' });
  const fore1 = (await post('lista', { vem: C })).ko.find((o) => o.oid === n1.oid);
  const gc = await post('guld', { vem: C, oid: n1.oid, jws: kedja.signera(kop('2000000010')) });
  ok(gc.ok && gc.oid === n1.oid && gc.guld === (fore1.guld | 0) + 1, 'guldhjärta på någon annans önskemål räknas på det önskemålet');
  const efter1 = (await post('lista', { vem: B })).ko.find((o) => o.oid === n1.oid);
  ok(efter1.guld === gc.guld && efter1.hjartan === fore1.hjartan, 'kön visar guldet på det valda önskemålet (vanliga hjärtan oförändrade)');
  const kc = kropp(mejl.length - 1);
  ok(/Önskat av: Cheyenne/.test(kc) && /Hjärtat gavs av: Leo – på någon annans önskemål/.test(kc) && kc.includes(n1.oid), `mejlet säger vem som önskade och vem som gav hjärtat (${kc.split('\n').filter((r) => /av:/.test(r)).join(' | ')})`);
  ok((await post('kop', { nyckel: 'hemlig-prov' })).kop.find((k) => k.tx === '2000000010')?.givare === 'Leo', 'köplistan har givarens smeknamn');
  await post('guld', { vem: A, oid: n1.oid, jws: kedja.signera(kop('2000000011', 'onske.silver')) });
  ok(/Hjärtat gavs av: Cheyenne – på sitt eget önskemål/.test(kropp(mejl.length - 1)), 'på sitt eget önskemål: mejlet säger det');
  await post('guld', { vem: 'spelare-eeee', oid: n1.oid, jws: kedja.signera(kop('2000000012', 'onske.silver')) });
  ok(/Hjärtat gavs av: \(inget smeknamn\)/.test(kropp(mejl.length - 1)), 'givare utan egna önskemål: «inget smeknamn»');
  // 💎 diamanthjärtat (Carl 22 dec): först i kön, före guld – före guld före silver före vanliga hjärtan
  const ordn = async () => (await post('lista', { vem: B })).ko;
  const d0 = await post('skapa', { nyckel: 'hemlig-prov', text: 'En fyr vid havet', namn: 'Nani' });
  const s0 = await post('skapa', { nyckel: 'hemlig-prov', text: 'Ett silverönskemål' });
  await post('guld', { vem: A, oid: s0.oid, jws: kedja.signera(kop('2000000020', 'onske.silver')) });
  const kl0 = await post('skapa', { nyckel: 'hemlig-prov', text: 'Klart med diamant' });
  await post('guld', { vem: A, oid: kl0.oid, jws: kedja.signera(kop('2000000021', 'onske.diamant')) });
  await post('satt', { nyckel: 'hemlig-prov', oid: kl0.oid, status: 'klart' });
  const foreD = await ordn();
  ok(foreD[0].guld > 0 && foreD.at(-1).oid === kl0.oid && foreD.find((o) => o.oid === d0.oid).diamant === 0, 'utan öppen diamant: guld först, det klara sist också med diamant');
  const antal = mejl.length, d1 = await post('guld', { vem: C, oid: d0.oid, jws: kedja.signera(kop('2000000022', 'onske.diamant')) });
  ok(d1.ok && d1.niva === 'diamant' && d1.diamant === 1 && d1.guld === 0 && d1.silver === 0, 'diamanthjärta: äkta kvitto räknas som diamant, inte som guld eller silver');
  ok(env.KBK.m.get(`ow:${d0.oid}`).md.d === 1, 'diamanthjärta: ligger i metadata d');
  const eD = await ordn(), pl = (oid) => eD.findIndex((o) => o.oid === oid);
  ok(pl(d0.oid) === 0 && pl(n1.oid) > 0 && pl(n1.oid) < pl(s0.oid) && eD.at(-1).oid === kl0.oid, `ordningen: diamant, guld, silver, … klart sist (${eD.map((o) => `${o.diamant}/${o.guld}/${o.silver}`).join(' ')})`);
  const amne = Buffer.from(mejl.at(-1).raw.match(/Subject: =\?UTF-8\?B\?([^?]+)/)[1], 'base64').toString('utf8');
  ok(mejl.length === antal + 1 && /^💎 Diamanthjärta: En fyr vid havet/.test(amne) && /💎 Ett diamanthjärta har köpts/.test(kropp(mejl.length - 1)) && /diamant 1 · guld 0 · silver 0/.test(kropp(mejl.length - 1)), `mejlet säger diamanthjärta («${amne}»)`);
  ok((await post('guld', { vem: C, oid: d0.oid, jws: kedja.signera(kop('2000000022', 'onske.diamant')) })).redan === true && (await ordn())[0].diamant === 1, 'samma diamantköp igen räknas inte');
  ok((await post('kop', { nyckel: 'hemlig-prov' })).kop.find((k) => k.tx === '2000000022')?.niva === 'diamant', 'köplistan har diamantköpet');
  ok((await post('alla', { nyckel: 'hemlig-prov' })).alla.find((o) => o.oid === d0.oid)?.d === 1, 'granskningslistan (tools/onskemal.mjs lista) har d');
  await post('hjarta', { vem: B, oid: d0.oid }); await post('satt', { nyckel: 'hemlig-prov', oid: d0.oid, status: 'byggs' });
  const dE = (await ordn())[0];
  ok(dE.oid === d0.oid && dE.diamant === 1 && dE.hjartan === 1 && dE.status === 'byggs', 'ett vanligt hjärta och en ny status rör inte diamanten');
  const gE = await post('guld', { vem: B, oid: d0.oid, jws: kedja.signera(kop('2000000023')) });
  ok(gE.guld === 1 && gE.silver === 0 && gE.diamant === 1, 'ett äldre spel ger guld på ett önskemål med diamant: guld och silver i svaret som förut, diamanten kvar');
  delete env.MEJL;
  const g3 = await post('guld', { vem: B, oid: sk.oid, jws: kedja.signera(kop('2000000009')) });
  ok(g3.ok && g3.guld === 2 && !(await post('kop', { nyckel: 'hemlig-prov' })).kop.find((k) => k.tx === '2000000009').mejlad, 'utan mejlbindning: köpet räknas och sparas ändå (mejlad: false)');
}

console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
