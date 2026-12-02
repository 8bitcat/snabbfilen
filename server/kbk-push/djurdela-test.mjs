// Prov för 🐾 pet mode: ETT DJUR IHOP (src/index.js /van/djurdela/…) – workern körs direkt mot ett låtsas-KV i minnet:
//   • Mira börjar dela Nöt (beskrivningen tvättas), bjuder in vännen Leo (inkorg), Leo säger ja och får djuret
//   • Ella är inte vän: kan inte bjudas in som vän, men löser in en kod och är med; koden gäller en gång
//   • synk: rätt version sparas (ver + 1), gammal version får tillbaka den nya; art och personlighet går inte att byta
//   • den som inte är med får 403; högst fyra delar på ett djur; lämna tar bort en, sista som lämnar tar bort djuret
// Kör: cd server/kbk-push && node djurdela-test.mjs
import worker from './src/index.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
function kv() {
  const m = new Map();
  return {
    m,
    async get(k, typ) { const r = m.get(k); if (!r) return null; return typ === 'json' ? JSON.parse(r.v) : r.v; },
    async getWithMetadata(k, typ) { const r = m.get(k); return r ? { value: typ === 'json' ? JSON.parse(r.v) : r.v, metadata: r.md || null } : { value: null, metadata: null }; },
    async put(k, v, o = {}) { m.set(k, { v, md: o.metadata }); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: m.get(name).md })), list_complete: true }; },
  };
}
const env = { KBK: kv() }, ctx = { waitUntil() {} };
const post = async (path, data) => { const r = await worker.fetch(new Request('https://kbk.test' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }), env, ctx); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const P = (n, a, b) => ({ vid: a.repeat(8), hemlig: b.repeat(16), namn: n });
const MIRA = P('Mira', '1a', 'a1'), LEO = P('Leo', '2b', 'b2'), ELLA = P('Ella', '3c', 'c3'), OVE = P('Ove', '4d', 'd4'), PIA = P('Pia', '5e', 'e5'), SIV = P('Siv', '6f', 'f6');
await post('/van/vanner', { ...MIRA, vanner: [LEO.vid] }); await post('/van/vanner', { ...LEO, vanner: [MIRA.vid] }); await post('/van/vanner', { ...ELLA, vanner: [] });

const NOT = { namn: 'Nöt<b>', species: 'hamster', breed: 'guld', sex: 'hona', stage: 'unge', seed: 'pm1:hamster:guld:1', fodd: 1000, drag: ['busig', 'kelig'], behov: { matt: 70, vatten: 300, energi: 80, lek: 'x', karlek: 50 }, band: 12, omsorg: 12, hack: 1 };
const DEL = 'not12345abcd';
ok((await post('/van/djurdela/ny', { ...MIRA, del: 'X', pet: NOT })).status === 400, 'ogiltigt id → 400');
ok((await post('/van/djurdela/ny', { ...MIRA, del: DEL, pet: { ...NOT, species: 'Drake!' } })).status === 400, 'ogiltig art → 400');
const ny = await post('/van/djurdela/ny', { ...MIRA, del: DEL, pet: NOT });
const rec0 = await env.KBK.get(`dd:${DEL}`, 'json');
ok(ny.ok && ny.ver === 1 && rec0.med.length === 1 && rec0.pet.namn === 'Nötb' && rec0.pet.behov.vatten === 100 && rec0.pet.behov.lek === 50 && !('hack' in rec0.pet), `Mira börjar dela Nöt, beskrivningen tvättas (${rec0.pet.namn})`);
ok((await post('/van/djurdela/ny', { ...LEO, del: DEL, pet: NOT })).status === 409, 'någon annan kan inte ta samma id');

// vän: inbjudan → inkorg → ja
ok((await post('/van/djurdela/bjud', { ...MIRA, del: DEL, till: ELLA.vid })).status === 403, 'Ella är inte vän → 403');
ok((await post('/van/djurdela/bjud', { ...LEO, del: DEL, till: MIRA.vid })).status === 403, 'Leo är inte med än och kan inte bjuda in');
ok((await post('/van/djurdela/bjud', { ...MIRA, del: DEL, till: LEO.vid })).ok, 'Mira bjuder in vännen Leo');
const inb = await post('/van/djurdela/hamta', { ...LEO });
ok(inb.inbjudningar.length === 1 && inb.inbjudningar[0].fran === 'Mira' && inb.inbjudningar[0].djur === 'Nötb' && inb.inbjudningar[0].species === 'hamster', 'Leo ser inbjudan: Mira, Nöt, hamster');
ok((await post('/van/djurdela/synk', { ...LEO, del: DEL })).status === 403, 'innan Leo sagt ja får han inte läsa djuret');
const ja = await post('/van/djurdela/svara', { ...LEO, del: DEL, ja: true });
ok(ja.ok && ja.pet.species === 'hamster' && ja.med.join() === 'Mira' && ja.fran === 'Mira', 'Leo säger ja och får djuret');
ok((await post('/van/djurdela/hamta', { ...LEO })).inbjudningar.length === 0, 'inbjudan är borta ur inkorgen');
ok((await post('/van/djurdela/svara', { ...ELLA, del: DEL, ja: true })).status === 404, 'utan inbjudan går det inte att svara ja');

// kod: någon som inte är vän
const kod = await post('/van/djurdela/kod', { ...MIRA, del: DEL });
ok(kod.ok && /^[A-HJ-NP-Z2-9]{6}$/.test(kod.kod), `Mira får en kod (${kod.kod})`);
ok((await post('/van/djurdela/losa', { ...ELLA, kod: 'ZZZZZZ' })).status === 404, 'fel kod → 404');
const los = await post('/van/djurdela/losa', { ...ELLA, kod: kod.kod.toLowerCase() });
ok(los.ok && los.del === DEL && los.fran === 'Mira' && los.pet.namn === 'Nötb' && los.med.sort().join() === 'Leo,Mira', 'Ella löser in koden (små bokstäver går bra) och är med');
ok((await post('/van/djurdela/losa', { ...OVE, kod: kod.kod })).status === 404, 'koden gäller bara en gång');

// synk
const s1 = await post('/van/djurdela/synk', { ...LEO, del: DEL, ver: 1, pet: { ...NOT, namn: 'Nöt', band: 40, species: 'varg', drag: ['envis', 'blyg'] } });
ok(s1.ok && s1.sparat && s1.ver === 2, 'Leo sparar med rätt version → ver 2');
const s2 = await post('/van/djurdela/synk', { ...MIRA, del: DEL, ver: 1, pet: { ...NOT, band: 5 } });
ok(s2.ok && !s2.sparat && s2.ver === 2 && s2.pet.band === 40 && s2.pet.species === 'hamster' && s2.pet.drag.join() === 'busig,kelig', 'Mira skickar en gammal version och får Leos tillbaka; art och personlighet går inte att byta');
const s3 = await post('/van/djurdela/synk', { ...MIRA, del: DEL });
ok(s3.ok && !s3.sparat && s3.pet.band === 40 && s3.med.sort().join() === 'Ella,Leo', 'synk utan djur = bara läsa');
ok((await post('/van/djurdela/synk', { ...OVE, del: DEL, ver: 2, pet: NOT })).status === 403, 'den som inte är med får 403');

// högst fyra, lämna
const k2 = await post('/van/djurdela/kod', { ...MIRA, del: DEL }); ok((await post('/van/djurdela/losa', { ...OVE, kod: k2.kod })).ok, 'Ove blir den fjärde');
ok((await post('/van/djurdela/kod', { ...MIRA, del: DEL })).status === 409, 'fullt: ingen ny kod när fyra delar på djuret');
ok((await post('/van/djurdela/lamna', { ...OVE, del: DEL })).ok && (await env.KBK.get(`dd:${DEL}`, 'json')).med.length === 3, 'Ove lämnar');
for (const q of [MIRA, LEO, ELLA]) await post('/van/djurdela/lamna', { ...q, del: DEL });
ok((await env.KBK.get(`dd:${DEL}`, 'json')) === null, 'när den sista lämnar finns djuret inte kvar på servern');
ok((await post('/van/djurdela/hamta', { ...MIRA, hemlig: 'f0'.repeat(16) })).status === 403, 'fel hemlighet → 403');
// 🏠 hälsa på: Mira sparar sitt hem, vännen Leo ser och hämtar det, Ella (inte vän) får inte
const HEM = { djur: [{ ...NOT, x: 100, y: 150, kan: { gunga: 2, 'x<': 5 }, kar: 3 }], rum: [{ u: 3, id: 'bur_liten', x: 120, y: 124 }, { u: 4, id: 'DROP TABLE', x: 1, y: 1 }, { u: 5, id: 'gungstallning', x: 9999, y: 170 }], look: { skin: 3, hair: '#aa3020', bad: { a: 1 }, 'x y': 1, glasses: false } };
ok((await post('/van/djurhem/spara', { ...MIRA, hem: { djur: [], rum: [] } })).status === 400, 'ett hem utan djur sparas inte');
ok((await post('/van/djurhem/spara', { ...MIRA, hem: HEM })).ok, 'Mira sparar sitt hem');
const hl = await post('/van/djurhem/lista', { ...LEO });
ok(hl.ok && hl.hem.length === 1 && hl.hem[0].namn === 'Mira' && hl.hem[0].djur === 1, 'Leo ser att Mira har ett hem med ett djur');
ok((await post('/van/djurhem/lista', { ...ELLA })).hem.length === 0, 'Ella (inte vän) ser inga hem');
const hh = await post('/van/djurhem/hamta', { ...LEO, hos: MIRA.vid, med: 'Rex', vanta: true });
ok(hh.ok && hh.namn === 'Mira' && hh.hem.djur[0].namn === 'Nötb' && hh.hem.djur[0].kan.gunga === 2 && !('x<' in hh.hem.djur[0].kan) && hh.hem.rum.length === 2 && hh.hem.rum[1].x === 768 && hh.hem.look.skin === 3 && !('bad' in hh.hem.look) && !('x y' in hh.hem.look) && hh.hem.look.glasses === false, 'Leo hämtar Miras hem – tvättat (okända saker bort, mått inom rummet, utseendet bara enkla värden)');
ok((await post('/van/djurhem/hamta', { ...ELLA, hos: MIRA.vid })).status === 403, 'Ella är inte vän → 403');
ok((await post('/van/djurhem/hamta', { ...MIRA, hos: LEO.vid })).status === 404, 'Leo har inget hem än → 404');
ok((await post('/van/djurhem/hamta', { ...LEO, hos: LEO.vid })).status === 400, 'man kan inte hälsa på sig själv');
void PIA; void SIV;
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
