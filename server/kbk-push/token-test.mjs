// Prov: utskicket använder ETT Apple-token fast 20–40 telefoner får notisen samtidigt (23 dec 2026: 13 av 32 missade den, 429
// TooManyProviderTokenUpdates). Låtsas-Apple svarar 429 på varje nytt token efter det första. Kör: node token-test.mjs
import crypto from 'node:crypto';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const m = new Map(), KBK = {
  async get(k, typ) { await 0; const r = m.get(k); return r == null ? null : typ === 'json' ? JSON.parse(r) : r; },
  async getWithMetadata(k) { return { value: m.get(k) ?? null, metadata: null }; },
  async put(k, v) { m.set(k, String(v)); }, async delete(k) { m.delete(k); }, async list() { return { keys: [], list_complete: true }; },
};
const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const env = { KBK, APNS_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }), APNS_KEY_ID: 'TEST', TEAM_ID: 'T', UTSKICK_HEMLIG: 'prov', APNS_VANTA: 1 };
const sedda = new Set(); let hicka = 0;
globalThis.fetch = async (u, o) => {
  await new Promise((f) => setTimeout(f, 2)); const t = o.headers.authorization; sedda.add(t);
  if (t !== [...sedda][0]) return new Response(JSON.stringify({ reason: 'TooManyProviderTokenUpdates' }), { status: 429 });
  if (hicka > 0) { hicka--; return new Response('{}', { status: 503 }); }
  return new Response(null, { status: 200 });
};
const tel = Array.from({ length: 40 }, (_, i) => ({ token: i.toString(16).padStart(64, 'a'), lang: 'sv' }));
const kor = async (w) => (await w.default.fetch(new Request('https://x.test/alla/skicka', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hemlig: 'prov', id: 'prov-1', titel: { sv: 'A' }, text: { sv: 'B' }, telefoner: tel }) }), env, { waitUntil() {} })).json();
const w1 = await import('./src/index.js');
const a = await kor(w1); ok(a.skickade === 40 && a.fel === 0, `40 telefoner samtidigt: alla får notisen (${JSON.stringify(a)})`);
ok(sedda.size === 1, `ett enda token (${sedda.size})`);
const b = await kor(await import('./src/index.js?instans2')); ok(b.skickade === 40 && sedda.size === 1, `en annan instans av servern delar tokenet (${sedda.size})`);
hicka = 5; const c = await kor(w1); ok(c.skickade === 40, `tillfälliga fel hos Apple: försöker igen (${c.skickade} av 40)`);
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT'); process.exit(fails ? 1 : 0);
