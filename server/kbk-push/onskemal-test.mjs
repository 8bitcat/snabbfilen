// Prov för 💌 ÖNSKEMÅLEN (src/index.js onskemal) med ett låtsas-KV i minnet – ingen wrangler.
//   • ett nytt önskemål syns bara för den som skrev det («granskas») tills det är granskat – inte i kön
//   • granskningen kräver nyckeln; godkänt → i kön med originaltexten eller en omskriven text; status byggs/klart
//   • hjärtan: ett per spelare, ett tryck till tar bort det; bara på önskemål i kön
//   • högst tre om dagen per spelare; för kort text nekas; HTML tvättas bort
//   • en uppfylld berättelse (vem, vad hen önskade, vad hen fick med bilder) syns i listan; bara bilder i assets/onskemal/
// Kör: cd server/kbk-push && node onskemal-test.mjs
import worker from './src/index.js';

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

console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
