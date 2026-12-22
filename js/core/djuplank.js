// 🔗 DJUPLÄNKAR (v0.181, appen 1.5+): pixelcity://… öppnar appen på rätt ställe – App Store-händelserna
// (app/tools/asc-event.mjs) kräver en länk. Länkarna:
//   pixelcity://dockskap            Dockskåpet
//   pixelcity://dockskap/rymd       Dockskåpet, Rymdstationen (låst rum visar vad som ingår)
//   pixelcity://dockskap/jul        Dockskåpet, vardagsrummet
//   pixelcity://petmode             🐾 Pet mode (hemma hos djuren, eller djuraffären om man inte har något djur)
//   pixelcity://julkalender         🎄 julkalendern (js/core/julkalender.js) – öppnas så fort man är inne i spelet
//   pixelcity://tomtelandet         🎅 Tomtelandet (js/scenes/tomtelandet.js) – man står där så fort man är inne i spelet (bara under jultiden)
//   pixelcity://nyar                🎆 Nyårsfesten (js/core/nyar.js) – till torget i stadsparken 28 dec–2 jan, annars bara staden
//   pixelcity://hjartan             💕 Alla hjärtans dag med djuren (js/core/hjartan.js) – Pet mode, 10–16 feb med rutan för hjärtuppdraget
//   pixelcity://sportlov            ⛷️ Sportlovet (js/skidbacken/sportlov.js) – till Skidbacken 15 feb–14 mars, annars bara staden
//   pixelcity://kockduell           🏆 Kockduellen (js/core/kockduell.js) – hem till spisrutans flik Kockduellen (varje dag 23 dec–24 jan, sedan fre–sön), annars bara hem
// Capacitors App-tillägg (@capacitor/app): 'appUrlOpen' när appen redan kör, getLaunchUrl() när länken startade den.
// På webben fungerar samma sak med ?lank=dockskap/rymd i adressen (och testerna använder djuplankOppna direkt).
const plugin = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.App || null : null; } catch { return null; } };
const RUMMEN = { rymd: 'rymd', jul: 'vardagsrum' };

export function djuplankOppna(A, url) {
  const m = /^(?:pixelcity:\/\/|\/?)([a-z]+)(?:\/([a-z]+))?/i.exec(String(url || '').trim());
  if (m && m[1].toLowerCase() === 'petmode' && A?.openPetmode) {   // 🐾 pixelcity://petmode – App Store-händelsen "Pet mode"
    if (!['petmode', 'petaffar'].includes(A.sceneName)) import('./menu.js').then((x) => { x.close?.(); A.openPetmode('lank'); }).catch(() => A.openPetmode('lank'));
    return true;
  }
  if (m && m[1].toLowerCase() === 'julkalender' && A) {
    try { import('./menu.js').then((x) => { if (A.game && !A.attract) x.close?.(); }).catch(() => {}); } catch { /* ok */ }
    import('./julkalender.js').then((x) => x.julLank(A)).catch(() => {});
    return true;
  }
  if (m && m[1].toLowerCase() === 'nyar' && A) {   // 🎆 App Store-händelsen "Nyårsfesten i Pixelstaden"
    try { import('./menu.js').then((x) => { if (A.game && !A.attract) x.close?.(); }).catch(() => {}); } catch { /* ok */ }
    import('./nyar.js').then((x) => x.nyarLank(A)).catch(() => {});
    return true;
  }
  if (m && m[1].toLowerCase() === 'hjartan' && A?.openPetmode) {   // 💕 App Store-händelsen "Alla hjärtans dag med djuren"
    import('./menu.js').then((x) => x.close?.()).catch(() => {}).finally(() => import('./hjartan.js').then((x) => x.hjartLank(A)).catch(() => {}));
    return true;
  }
  if (m && m[1].toLowerCase() === 'sportlov' && A) {   // ⛷️ App Store-händelsen "Sportlovet i Skidbacken"
    try { import('./menu.js').then((x) => { if (A.game && !A.attract) x.close?.(); }).catch(() => {}); } catch { /* ok */ }
    import('../skidbacken/sportlov.js').then((x) => x.sportlovLank(A)).catch(() => {});
    return true;
  }
  if (m && m[1].toLowerCase() === 'kockduell' && A) {   // 🏆 Kockduellen
    try { import('./menu.js').then((x) => { if (A.game && !A.attract) x.close?.(); }).catch(() => {}); } catch { /* ok */ }
    import('./kockduell.js').then((x) => x.kdLank(A)).catch(() => {});
    return true;
  }
  if (m && m[1].toLowerCase() === 'tomtelandet' && A) {
    try { import('./menu.js').then((x) => { if (A.game && !A.attract) x.close?.(); }).catch(() => {}); } catch { /* ok */ }
    let varv = 0;
    const iv = setInterval(() => {   // vänta tills spelaren står i rummet eller staden utan en ruta öppen (högst en minut)
      if (++varv > 80) { clearInterval(iv); return; }
      if (!A.game || A.attract || !/^(room|city)$/.test(A.sceneName || '') || document.querySelector('#modal:not(.hidden)')) return;
      clearInterval(iv);
      import('../tomtelandet/karta.js').then((x) => { if (x.tomtelandetOppet()) { A.tomteFran = { buss: '' }; A.go('tomtelandet'); } }).catch(() => {});
    }, 750);
    return true;
  }
  if (!m || m[1].toLowerCase() !== 'dockskap' || !A?.openDockskap) return false;
  const rum = RUMMEN[(m[2] || '').toLowerCase()] || null;
  A.dockRum = rum;   // (dockskap.js enter: går till rummet)
  try { import('./menu.js').then((x) => x.close?.()).catch(() => {}); } catch { /* ok */ }
  if (A.sceneName === 'dockskap') A.scene?.gaTillRum?.(rum);
  else A.openDockskap();
  return true;
}
export function djuplankInit(A) {
  const P = plugin();
  if (P) {
    try { P.addListener('appUrlOpen', (e) => setTimeout(() => djuplankOppna(A, e?.url), 400))?.catch?.(() => {}); } catch { /* ok */ }
    try { P.getLaunchUrl?.().then((r) => { if (r?.url) setTimeout(() => djuplankOppna(A, r.url), 1200); }).catch(() => {}); } catch { /* ok */ }
  }
  try { const l = new URLSearchParams(location.search).get('lank'); if (l) setTimeout(() => djuplankOppna(A, l), 1200); } catch { /* ok */ }
}
