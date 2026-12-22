// Prov för 🏆 VECKANS DJURUTSTÄLLNING (src/index.js /utst/poang, /utst/topp) – workern körs direkt mot ett låtsas-KV i
// minnet (ingen wrangler), som djur-test.mjs:
//   • en poäng sparas med art, ras och delarna – inget namn, ingen fri text; id:t i listan är sha256("utst:"+vid), 12 hex
//   • en post per figur och vecka: ett sämre resultat skrivs inte, ett bättre ersätter (men inte tätare än 20 s)
//   • fusk: poäng utanför gränserna, decimaltal, text, okänd art/ras → 400; fel hemlighet → 403;
//     högst 40 förbättringar i veckan och högst 30 nya deltagare om dagen från samma adress → 429
//   • topplistan: de tio bästa (lika poäng → den som kom dit först), min placering med &h=, antalet deltagare
//   • förra veckans lista är slutgiltig och sparas; framtida veckor och trasiga veckonamn → 400
//   • de gamla adresserna (/, /staty, /onskemal/lista) svarar som förut
// Kör: cd server/kbk-push && node utst-test.mjs
import worker, { utstPoang, utstTopp, utHash, renUtst, vecka } from './src/index.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
function kv() {
  const m = new Map();
  return {
    m,
    async get(k, typ) { const r = m.get(k); if (!r) return null; return typ === 'json' ? JSON.parse(r.v) : r.v; },
    async getWithMetadata(k, typ) { const r = m.get(k); return r ? { value: typ === 'json' ? JSON.parse(r.v) : r.v, metadata: r.md || null } : { value: null, metadata: null }; },
    async put(k, v, o = {}) { m.set(k, { v, md: o.metadata, ttl: o.expirationTtl }); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: m.get(name).md })), list_complete: true }; },
  };
}
const env = { KBK: kv() }, ctx = { waitUntil() {} };
const req = (path, data, ip = '1.2.3.4') => worker.fetch(new Request('https://kbk.test' + path, data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify(data) }), env, ctx);
const post = async (path, data, ip) => { const r = await req(path, data, ip); return { status: r.status, ...(await r.json()) }; };
const get = async (path) => { const r = await req(path); return { status: r.status, ...(await r.json()) }; };
const figur = (i) => ({ vid: (i + 100).toString(16).padStart(4, '0').repeat(4), hemlig: (i + 500).toString(16).padStart(4, '0').repeat(8) });
const MIRA = figur(1), LEO = figur(2);
const KATT = { show: 84, skotsel: 24, tricks: 18, art: 'katt', ras: 'siames' };
// Mira och Leo fanns redan för en månad sedan (nya figurer kommer med i topplistan först veckan efter)
for (const f of [MIRA, LEO]) await utstPoang(env, { ...f, ...KATT }, { ip: '5.5.5.5', nu: Date.now() - 30 * 864e5 });

// ---------- en poäng ----------
const v = vecka();
const r1 = await post('/utst/poang', { ...MIRA, ...KATT, namn: 'Mira Svensson', text: 'hej <b>' });
ok(r1.status === 200 && r1.ok && r1.ny && r1.bast === 126 && r1.vecka === v, `Miras katt: 84 + 24 + 18 = 126 p sparas för ${v} (${JSON.stringify(r1)})`);
ok(r1.h === await utHash(MIRA.vid) && /^[0-9a-f]{12}$/.test(r1.h), `id:t i listan är sha256 av vid, 12 hex (${r1.h})`);
const sparad = env.KBK.m.get(`ut:${v}:${MIRA.vid}`);
ok(sparad && sparad.md.p === 126 && sparad.md.a === 'katt' && sparad.md.r === 'siames' && sparad.md.s === 84 && sparad.md.sk === 24 && sparad.md.tr === 18, 'posten har poängen, delarna, arten och rasen');
const allt = JSON.stringify([...env.KBK.m.entries()]);
ok(!/Mira|Svensson|hej/.test(allt), 'inget namn och ingen text sparas någonstans (inte heller i vh:)');
ok(sparad.ttl === 60 * 60 * 24 * 45, 'posten försvinner efter 45 dagar');

// ---------- en post per vecka: bästa gäller ----------
const r2 = await post('/utst/poang', { ...MIRA, ...KATT, show: 60 });
ok(r2.ok && r2.ny === false && r2.bast === 126 && env.KBK.m.get(`ut:${v}:${MIRA.vid}`).md.p === 126, 'ett sämre resultat (102) skrivs inte – 126 står kvar');
const r3 = await post('/utst/poang', { ...MIRA, ...KATT, show: 95 });
ok(r3.status === 429, `ett bättre resultat inom 20 s → 429 (${r3.status})`);
// (flytta tillbaka tiden på posten, som om det gått en minut)
const m0 = env.KBK.m.get(`ut:${v}:${MIRA.vid}`); m0.md.t -= 60000;
const r4 = await post('/utst/poang', { ...MIRA, ...KATT, show: 95 });
ok(r4.ok && r4.ny && r4.bast === 137 && env.KBK.m.get(`ut:${v}:${MIRA.vid}`).md.n === 2, `ett bättre resultat en minut senare ersätter: 137 p (${JSON.stringify(r4)})`);
ok([...env.KBK.m.keys()].filter((k) => k.startsWith(`ut:${v}:`)).length === 1, 'fortfarande en enda post för Mira den här veckan');

// ---------- fusk ----------
for (const [vad, d] of [['show 101', { show: 101 }], ['show 9', { show: 9 }], ['skötsel 31', { skotsel: 31 }], ['tricks −1', { tricks: -1 }], ['decimaltal', { show: 50.5 }], ['text', { show: '90' }], ['okänd art', { art: 'drake' }], ['konstig ras', { ras: 'Siam<script>' }], ['saknas', { tricks: undefined }]]) {
  const r = await post('/utst/poang', { ...LEO, ...KATT, ...d });
  ok(r.status === 400, `${vad} → 400 (${r.status})`);
}
ok(renUtst({ ...KATT }).p === 126 && renUtst({ ...KATT, show: 100, skotsel: 30, tricks: 30 }).p === 160, 'högsta möjliga veckopoäng är 160');
ok((await post('/utst/poang', { ...MIRA, hemlig: 'f0'.repeat(16), ...KATT, show: 100 })).status === 403, 'fel hemlighet → 403');
ok((await post('/utst/poang', { vid: 'xyz', hemlig: 'abc', ...KATT })).status === 403, 'trasigt vid → 403');
const mm = env.KBK.m.get(`ut:${v}:${MIRA.vid}`); mm.md.n = 40; mm.md.t -= 60000;
ok((await post('/utst/poang', { ...MIRA, ...KATT, show: 100, skotsel: 30, tricks: 30 })).status === 429, 'den 41:a förbättringen i veckan → 429');
mm.md.n = 2;

// ---------- topplistan ----------
const env2 = { KBK: kv() };
const post2 = async (d, ip = '9.9.9.9', t) => { const [status, s] = await utstPoang(env2, d, { ip, nu: t }); return { status, ...s }; };
const t0 = Date.parse('2026-12-23T12:00:00Z'), vNu = vecka(t0), vForra = vecka(t0, true);
// figurerna fanns innan veckorna i provet (mot fusk räknas bara figurer som fanns när veckan började)
const reg = (f, ip) => post2({ ...f, ...KATT }, ip, t0 - 30 * 864e5);
for (let i = 0; i < 14; i++) await reg(figur(20 + i), `10.0.0.${i}`);
await reg(figur(90), '10.0.1.1');
ok(vNu === '2026-W52' && vForra === '2026-W51', `veckorna: 23 dec = ${vNu}, veckan innan ${vForra}`);
// 14 djur i vecka 51 (poängen 150, 145, … ) – nummer 3 och 4 har samma poäng, 3 kom dit först
const deltagare = [];
for (let i = 0; i < 14; i++) {
  const f = figur(20 + i), p = 150 - i * 5 + (i === 3 ? 5 : 0);
  const show = p - 30 - 20; deltagare.push({ f, p });
  const r = await post2({ ...f, show, skotsel: 30, tricks: 20, art: ['katt', 'hund', 'kanin'][i % 3], ras: 'blandras' }, `10.0.0.${i}`, t0 - 7 * 864e5 + i * 1000);
  if (!r.ok) ok(false, `deltagare ${i}: ${JSON.stringify(r)}`);
}
const [s1, T] = await utstTopp(env2, vForra, await utHash(deltagare[12].f.vid), t0);
ok(s1 === 200 && T.ok && T.slut === true && T.antal === 14 && T.topp.length === 10, `förra veckans lista: slut, 14 deltagare, de tio bästa (${T.antal}, ${T.topp?.length})`);
ok(T.topp[0].p === 150 && T.topp[0].plats === 1 && T.topp[9].plats === 10, 'ettan har 150 p, listan är numrerad 1–10');
ok(T.topp[2].h === await utHash(deltagare[2].f.vid) && T.topp[3].h === await utHash(deltagare[3].f.vid) && T.topp[2].p === T.topp[3].p, 'lika poäng: den som kom dit först står före');
ok(T.topp.every((x, i) => i === 0 || T.topp[i - 1].p >= x.p), 'listan är sorterad efter poäng');
ok(T.topp.every((x) => Object.keys(x).sort().join(',') === 'a,h,p,plats,r,s,sk,tr'), `bara art, ras, poäng och id i listan (${Object.keys(T.topp[0]).join(',')})`);
ok(T.min?.plats === 13 && T.min.p === deltagare[12].p, `min placering utanför topp 10 med &h= (${JSON.stringify(T.min)})`);
ok(!!env2.KBK.m.get(`utopp:${vForra}:slut`) && env2.KBK.m.get(`utopp:${vForra}:slut`).ttl === 60 * 60 * 24 * 45, 'förra veckans lista sparas som slutgiltig');
// en sen post till förra veckan går inte (servern använder sin egen vecka)
const sen = await post2({ ...figur(90), show: 100, skotsel: 30, tricks: 30, art: 'katt', ras: 'vit' }, '10.0.1.1', t0);
ok(sen.ok && sen.vecka === vNu, 'en post nu hamnar i den här veckan, aldrig i förra');
const [, T2] = await utstTopp(env2, vForra, '', t0);
ok(T2.topp[0].p === 150 && T2.antal === 14, 'förra veckans lista ändras inte');
const [, N] = await utstTopp(env2, '', '', t0);
ok(N.vecka === vNu && N.slut === false && N.antal === 1 && N.topp[0].p === 160, `den här veckan: listan med den nya posten (${JSON.stringify(N.topp)})`);
ok(env2.KBK.m.get(`utopp:${vNu}:nu`)?.ttl === 300, 'veckans lista räknas om var femte minut');
ok((await utstTopp(env2, '2026-W53', '', t0))[0] === 400 && (await utstTopp(env2, 'v52', '', t0))[0] === 400, 'en framtida vecka och ett trasigt veckonamn → 400');

// ---------- hastighetsgränsen för nya deltagare ----------
const env3 = { KBK: kv() };
let sista = null;
for (let i = 0; i < 31; i++) { const [st] = await utstPoang(env3, { ...figur(200 + i), ...KATT }, { ip: '5.5.5.5' }); sista = st; if (i < 30 && st !== 200) ok(false, `ny deltagare ${i} → ${st}`); }
ok(sista === 429, 'den 31:a nya deltagaren samma dag från samma adress → 429');
ok((await utstPoang(env3, { ...figur(300), ...KATT }, { ip: '6.6.6.6' }))[0] === 200, 'en annan adress går bra');

// ---------- adresserna över nätet ----------
const g1 = await get(`/utst/topp?vecka=${v}&h=${r1.h}`);
ok(g1.status === 200 && g1.ok && g1.topp[0].p === 137 && g1.min?.plats === 1, `GET /utst/topp: Mira är etta med 137 (${JSON.stringify(g1.min)})`);
const cors = await req(`/utst/topp?vecka=${v}`);
ok(cors.headers.get('access-control-allow-origin') === '*', 'CORS som de andra adresserna');
ok((await get('/utst/topp?vecka=2099-W01')).status === 400, 'GET en framtida vecka → 400');
ok((await get('/')).ok && (await get('/staty')).ok, 'de gamla adresserna / och /staty svarar som förut');
ok((await post('/onskemal/lista', {})).ok, '/onskemal/lista svarar som förut');
ok((await post('/utst/okand', {})).status === 404, 'okänd /utst-adress → 404');


// ---------- mot fusk med nya figurer och gamla veckor (granskningen 22 dec) ----------
{
  const env3 = { KBK: kv() };
  const p3 = async (d, ip, nu) => { const [status, s] = await utstPoang(env3, d, { ip, nu }); return { status, ...s }; };
  const ny = await p3({ ...figur(300), show: 100, skotsel: 30, tricks: 30, art: 'katt', ras: 'vit' }, '7.7.7.7', t0);
  ok(ny.ok && env3.KBK.m.get(`ut:${vNu}:${figur(300).vid}`)?.md.x === 1, 'en figur som är ny den här veckan sparas men märks (x)');
  const [, L3] = await utstTopp(env3, vNu, await utHash(figur(300).vid), t0);
  ok(L3.antal === 0 && !L3.topp.length && !L3.min, 'den nya figuren kommer inte med i veckans topplista');
  const nasta = await p3({ ...figur(300), show: 100, skotsel: 30, tricks: 30, art: 'katt', ras: 'vit' }, '7.7.7.7', t0 + 7 * 864e5);
  const [, L4] = await utstTopp(env3, vecka(t0 + 7 * 864e5), '', t0 + 7 * 864e5);
  ok(nasta.ok && L4.antal === 1, 'veckan efter räknas samma figur');
  let sista = null; for (let i = 0; i < 31; i++) sista = await p3({ ...figur(400 + i), ...KATT }, '6.6.6.6', t0);
  const vh = [...env3.KBK.m.keys()].filter((k) => /^vh:/.test(k) && k >= 'vh:' + figur(400).vid).length;
  ok(sista.status === 429 && vh === 30, `nya figurer från samma adress: den 31:a → 429 innan vh: skrivs (${sista.status}, ${vh} vh)`);
  const [st6] = await utstTopp(env3, vecka(t0 - 7 * 7 * 864e5), '', t0);
  const [st5] = await utstTopp(env3, vecka(t0 - 5 * 7 * 864e5), '', t0);
  ok(st6 === 400 && st5 === 200, `veckor äldre än sex bakåt → 400, fem bakåt går (${st6}, ${st5})`);
  ok((await utstTopp(env3, '0001-W01', '', t0))[0] === 400, 'påhittade gamla veckor → 400 (inga KV-skrivningar)');
  const [, tom] = await utstTopp(env3, vecka(t0 - 3 * 7 * 864e5), '', t0);
  ok(tom.antal === 0 && env3.KBK.m.get(`utopp:${vecka(t0 - 3 * 7 * 864e5)}:slut`)?.ttl === 300, 'en tom slutlista sparas bara i fem minuter');
}
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
