// En låtsad Apple-kedja för testerna (rot P-384 → mellan P-384 med Apples WWDR-märke → löv P-256 med kvittomärket),
// gjord med openssl i en tillfällig mapp varje gång. Ger { x5c, rotSha, signera(payload) → JWS }.
// Används av onskemal-test.mjs. Kräver openssl i PATH (Git Bash har det).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export function testKedja({ utanMarke = false } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kedja-'));
  const f = (n) => path.join(d, n);
  const ssl = (...a) => execFileSync('openssl', a, { cwd: d, stdio: ['ignore', 'pipe', 'pipe'] });
  fs.writeFileSync(f('mellan.ext'), utanMarke ? 'basicConstraints=critical,CA:TRUE\n' : 'basicConstraints=critical,CA:TRUE\n1.2.840.113635.100.6.2.1=DER:0500\n');
  fs.writeFileSync(f('lov.ext'), utanMarke ? 'basicConstraints=CA:FALSE\n' : 'basicConstraints=CA:FALSE\n1.2.840.113635.100.6.11.1=DER:0500\n');
  ssl('ecparam', '-name', 'secp384r1', '-genkey', '-noout', '-out', 'rot.key');
  ssl('req', '-new', '-x509', '-key', 'rot.key', '-sha384', '-days', '30', '-subj', '/CN=Test Root', '-out', 'rot.pem');
  ssl('ecparam', '-name', 'secp384r1', '-genkey', '-noout', '-out', 'mellan.key');
  ssl('req', '-new', '-key', 'mellan.key', '-subj', '/CN=Test WWDR', '-out', 'mellan.csr');
  ssl('x509', '-req', '-in', 'mellan.csr', '-CA', 'rot.pem', '-CAkey', 'rot.key', '-CAcreateserial', '-sha384', '-days', '30', '-extfile', 'mellan.ext', '-out', 'mellan.pem');
  ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', 'lov.key');
  ssl('req', '-new', '-key', 'lov.key', '-subj', '/CN=Test StoreKit', '-out', 'lov.csr');
  ssl('x509', '-req', '-in', 'lov.csr', '-CA', 'mellan.pem', '-CAkey', 'mellan.key', '-CAcreateserial', '-sha384', '-days', '30', '-extfile', 'lov.ext', '-out', 'lov.pem');
  const der = (n) => new crypto.X509Certificate(fs.readFileSync(f(n))).raw;
  const x5c = ['lov.pem', 'mellan.pem', 'rot.pem'].map((n) => der(n).toString('base64'));
  const rotSha = crypto.createHash('sha256').update(der('rot.pem')).digest('hex');
  const lovKey = crypto.createPrivateKey(fs.readFileSync(f('lov.key')));
  fs.rmSync(d, { recursive: true, force: true });
  const b64u = (b) => Buffer.from(b).toString('base64url');
  const signera = (payload, { annanNyckel = false } = {}) => {
    const h = b64u(JSON.stringify({ alg: 'ES256', x5c })), p = b64u(JSON.stringify(payload));
    const k = annanNyckel ? crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey : lovKey;
    const s = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key: k, dsaEncoding: 'ieee-p1363' });
    return `${h}.${p}.${b64u(s)}`;
  };
  return { x5c, rotSha, signera };
}
