// En ledig port till testernas låtsasservrar. Fasta portnummer krockade med andra projekts lokala servrar
// (2026-12-02: CAPOnlines wrangler dev låg på 8798, så kbkpush- och sms-testet föll utan att något var fel i spelet).
//   import { ledigPort } from './ledig-port.mjs';   const MOCK = await ledigPort();
import net from 'node:net';
export function ledigPort() {
  return new Promise((ok, fel) => {
    const s = net.createServer();
    s.once('error', fel);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}
