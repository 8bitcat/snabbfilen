// Förladdas av provskripten på en hårt lastad dator: NODE_OPTIONS="--require ./tools/langsam-dator.cjs" node tools/smoke.mjs
// Sidladdningen (page.goto) får 120 s i stället för Playwrights 30 s. Inget annat ändras: spelets egna kontroller och
// deras väntetider är desamma, så ett riktigt fel blir fortfarande rött. (2026-12-23: smoke.mjs föll på goto vid 100 % CPU.)
const { createRequire } = require('module');
try {
  const pw = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
  const satt = (x) => { try { x.setDefaultNavigationTimeout(120000); } catch { /* ok */ } return x; };
  const launch = pw.chromium.launch.bind(pw.chromium);
  pw.chromium.launch = async (...a) => {
    const b = await launch(...a), nc = b.newContext.bind(b), np = b.newPage.bind(b);
    b.newContext = async (...x) => satt(await nc(...x)); b.newPage = async (...x) => satt(await np(...x));
    return b;
  };
} catch { /* playwright saknas: proven säger till själva */ }
