// 🍏 Kontroll av ett köp från Apple (StoreKit 2: transaktionens jwsRepresentation), utan bibliotek – bara WebCrypto.
// Samma kontroller som Apples app-store-server-library gör (SignedDataVerifier):
//   1. Kedjan i x5c är [löv, mellan, rot], och roten är exakt Apple Root CA - G3 (SHA-256 av certifikatet).
//   2. Roten har signerat mellancertifikatet och mellancertifikatet har signerat lövet (ECDSA).
//   3. Mellancertifikatet har Apples märke 1.2.840.113635.100.6.2.1 (Worldwide Developer Relations) och lövet har
//      1.2.840.113635.100.6.11.1 (App Store-kvitton). Annars kunde vilken utvecklare som helst med ett Apple-certifikat
//      signera ett eget «köp».
//   4. Lövets nyckel har signerat själva JWS:en (ES256).
// Giltighetstiderna kontrolleras inte: ett kvitto är signerat när köpet gjordes och kontrolleras direkt efteråt.
// Svarar med transaktionen (payload) eller kastar ett fel. Test: server/kbk-push/onskemal-test.mjs (egen testkedja).
export const APPLE_ROT_G3 = '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
const MARKE_MELLAN = [0x06, 0x0a, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x63, 0x64, 0x06, 0x02, 0x01];
const MARKE_LOV = [0x06, 0x0a, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x63, 0x64, 0x06, 0x0b, 0x01];
const OID_P256 = [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07];
const OID_P384 = [0x06, 0x05, 0x2b, 0x81, 0x04, 0x00, 0x22];
const OID_SHA256 = [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02];
const OID_SHA384 = [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x03];

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (s) => b64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
const hex = (u) => [...new Uint8Array(u)].map((b) => b.toString(16).padStart(2, '0')).join('');
function innehaller(u, nal) {
  outer: for (let i = 0; i + nal.length <= u.length; i++) { for (let j = 0; j < nal.length; j++) if (u[i + j] !== nal[j]) continue outer; return true; }
  return false;
}
// en DER-post: { tag, start (innehållet), slut, hel (start inkl. huvud) }
function post(u, i) {
  const tag = u[i]; let len = u[i + 1], h = 2;
  if (len & 0x80) { const n = len & 0x7f; if (n < 1 || n > 4) throw new Error('DER-längd'); len = 0; for (let k = 0; k < n; k++) len = len * 256 + u[i + 2 + k]; h += n; }
  if (i + h + len > u.length) throw new Error('DER utanför');
  return { tag, hel: i, start: i + h, slut: i + h + len };
}
const barn = (u, p) => { const ut = []; for (let i = p.start; i < p.slut;) { const c = post(u, i); ut.push(c); i = c.slut; } return ut; };
// certifikatet → tbs (de signerade byten), algoritmen, signaturen (DER) och den publika nyckeln (SPKI) med kurva
function cert(u) {
  const [tbs, alg, sig] = barn(u, post(u, 0));
  const delar = barn(u, tbs), spki = delar[delar[0].tag === 0xa0 ? 6 : 5];
  const spkiU = u.slice(spki.hel, spki.slut);
  const algU = u.slice(alg.start, alg.slut);
  return {
    u, tbs: u.slice(tbs.hel, tbs.slut), sig: u.slice(sig.start + 1, sig.slut),   // (BIT STRING: första byten = oanvända bitar)
    hash: innehaller(algU, OID_SHA384) ? 'SHA-384' : innehaller(algU, OID_SHA256) ? 'SHA-256' : '',
    spki: spkiU, kurva: innehaller(spkiU, OID_P384) ? 'P-384' : innehaller(spkiU, OID_P256) ? 'P-256' : '',
  };
}
// ECDSA-signatur i DER (SEQUENCE { r, s }) → r||s med kurvans storlek, som WebCrypto vill ha
function raSig(der, n) {
  const [r, s] = barn(der, post(der, 0));
  const fast = (p) => { let x = der.slice(p.start, p.slut); while (x.length > n && x[0] === 0) x = x.slice(1); if (x.length > n) throw new Error('signatur'); const o = new Uint8Array(n); o.set(x, n - x.length); return o; };
  const ut = new Uint8Array(2 * n); ut.set(fast(r)); ut.set(fast(s), n); return ut;
}
const nyckel = (c) => crypto.subtle.importKey('spki', c.spki, { name: 'ECDSA', namedCurve: c.kurva }, false, ['verify']);
async function signeradAv(barnC, foralder) {
  if (!foralder.kurva || !barnC.hash) throw new Error('okänd algoritm');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: barnC.hash }, await nyckel(foralder), raSig(barnC.sig, foralder.kurva === 'P-384' ? 48 : 32), barnC.tbs);
  if (!ok) throw new Error('kedjan håller inte');
}

export async function kontrolleraKop(jws, { rotar = [APPLE_ROT_G3] } = {}) {
  const [h, p, s] = String(jws || '').split('.');
  if (!h || !p || !s) throw new Error('inte en JWS');
  const huvud = JSON.parse(new TextDecoder().decode(b64url(h)));
  if (huvud.alg !== 'ES256' || !Array.isArray(huvud.x5c) || huvud.x5c.length !== 3) throw new Error('fel huvud');
  const [lov, mellan, rot] = huvud.x5c.map((x) => cert(b64(x)));
  if (!rotar.includes(hex(await crypto.subtle.digest('SHA-256', rot.u)))) throw new Error('inte Apples rot');
  if (!innehaller(mellan.u, MARKE_MELLAN) || !innehaller(lov.u, MARKE_LOV)) throw new Error('saknar Apples märke');
  await signeradAv(mellan, rot);
  await signeradAv(lov, mellan);
  if (lov.kurva !== 'P-256') throw new Error('lövets kurva');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await nyckel(lov), b64url(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('signaturen stämmer inte');
  return JSON.parse(new TextDecoder().decode(b64url(p)));
}
