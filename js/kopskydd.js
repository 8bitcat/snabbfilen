/* kopskydd.js (version 3, 24 dec 2026). Källa: D:\GamesProjects\appstore-oversikt\kopkollen\kopskydd.js – kopiera, ändra inte per app.
 * Ska vara det FÖRSTA skriptet i <head>. Gör inget på webben. Lägger sig runt @capgo/native-purchases:
 *  1. Köp som blir klara när appen är stängd (en förälder godkänner, kortet byts, appen dog mitt i köpet) skickas av
 *     pluginen direkt vid start, innan spelet hunnit börja lyssna, och är då redan avslutade hos Apple. De fångas här,
 *     sparas i localStorage och lämnas till spelet när det lyssnar. Spelen räknar varje transactionId en gång.
 *  2. getProducts: ett tomt svar räknas som fel (annars sparar spelen «inga priser»). Med vantaTills: true hämtas
 *     priserna igen tills App Store svarar (spelen frågar annars bara en gång, vid start).
 *  3. purchaseProduct: går köpet inte igenom visas en ruta på spelarens språk med «Försök igen» och «Stäng».
 *     Avbrutet och väntande köp rörs inte. «Stäng» ger spelet samma fel som förut.
 *  4. Mätningen: kop_start, kop, kop_avbrutet, kop_vantar och kop_fel (med Apples feltext) skickas med vara och plats om
 *     spelet inte skickar dem själv. Skickar spelet dem utan vara fylls varan och platsen i. Kräver stats8.js version 2.
 */
(function () {
  'use strict';
  var C = window.Capacitor, NP;
  try { NP = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.NativePurchases; } catch (e) { return; }
  if (!NP || window.__kopskydd) return;
  var KO = 'kopskydd:ko', lyssnare = [], X = window.__kopskydd = { version: 3 };
  var las = function () { try { var l = JSON.parse(localStorage.getItem(KO) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  var skriv = function (l) { try { localStorage.setItem(KO, JSON.stringify(l.slice(-50))); } catch (e) { /* fullt */ } };
  var st = function (n, f) { try { window.stats8 && window.stats8.h(n, f); } catch (e) { /* ingen statistik */ } };

  // ---- 4. mätningen (står först, används av köpet nedan) ----
  var sett = {}, nu = null, plats = '', priser = {};
  var UTFALL = /^kop_(start|avbrutet|fel|vantar)$/, KOPNAMN = /^kop(:|$)|^kop_(?!start|fel|avbrutet|vantar|sent|forsok|tryck|visad|kort|dag|knapp|meny|ruta|sida|oppnad|klar|info|lista|ikon)/;
  document.addEventListener('pointerdown', function (e) {
    try { var n = e.target && e.target.closest && e.target.closest('[id]:not(#kopskydd)'); plats = n && n.id ? String(n.id).toLowerCase().replace(/[^a-z0-9_:.-]+/g, '_').slice(0, 40) : ''; } catch (x) { /* ok */ }
  }, true);
  function haka() {
    var S = window.stats8; if (!S || S.__kopskydd || typeof S.h !== 'function') return;
    S.__kopskydd = true;
    var markera = function (n) { var t = Date.now(); sett[n] = t; if (KOPNAMN.test(n)) sett.kop = t; };
    var h = S.h;
    S.h = function (n, f) {
      n = String(n || ''); markera(n.replace(/^(kop_(?:start|avbrutet|fel|vantar)):.*/, '$1'));
      if (/^kop_fel:/.test(n) && nu && nu.text && Date.now() - nu.t < 600000) return h.call(S, 'kop_fel', fyll(f));   // gamla namnet har ingen plats för Apples feltext
      if (UTFALL.test(n) && !(f && f.sku)) {
        // kop_start skickas före själva köpet: varan är inte känd än, så den väntar tills köpet börjar
        if (n === 'kop_start') { var gammal = f; setTimeout(function () { h.call(S, n, fyll(gammal)); }, 250); return; }
        f = fyll(f);
      }
      return h.call(S, n, f);
    };
    [['kopStart', 'kop_start'], ['kopAvbrutet', 'kop_avbrutet'], ['kopFel', 'kop_fel'], ['kopVantar', 'kop_vantar'], ['kop', 'kop']].forEach(function (p) {
      var f = S[p[0]]; if (typeof f === 'function') S[p[0]] = function () { markera(p[1]); return f.apply(S, arguments); };
    });
  }
  function fyll(f) {
    var ut = {}; for (var k in f || {}) if (typeof f[k] !== 'object') ut[k] = f[k];
    if (nu && Date.now() - nu.t < 600000) { ut.sku = nu.sku; if (!ut.plats) ut.plats = ut.fran || nu.plats || undefined; if (nu.text && !ut.text) ut.text = nu.text; }
    return ut;
  }
  // skickar händelsen om spelet inte gjort det själv
  function mat(n, fran, vanta, f) { setTimeout(function () { haka(); if (!(sett[n] >= fran)) st(n, f); }, vanta); }
  haka(); document.addEventListener('DOMContentLoaded', haka); window.addEventListener('load', haka);
  (function igen(i) { if (i < 40 && !(window.stats8 && window.stats8.__kopskydd)) setTimeout(function () { haka(); igen(i + 1); }, 250); })(0);

  // ---- 1. sena köp ----
  var add = NP.addListener;
  function lamna() {
    var l = las(); if (!l.length || !lyssnare.length) return;
    var kvar = [];
    l.forEach(function (r) {
      var ok = true;
      lyssnare.forEach(function (f) { try { f(r.tx); } catch (e) { ok = false; } });
      if (!ok && (r.n = (r.n || 0) + 1) < 4) kvar.push(r);
    });
    skriv(kvar);
  }
  if (typeof add === 'function') {
    try {
      add.call(NP, 'transactionUpdated', function (tx) {
        if (lyssnare.length && X.igang) { lyssnare.forEach(function (f) { try { f(tx); } catch (e) { setTimeout(function () { throw e; }); } }); return; }
        var l = las(), id = tx && tx.transactionId;
        if (!id || !l.some(function (r) { return r.tx && r.tx.transactionId === id; })) { l.push({ tx: tx }); skriv(l); }
        if (tx && !tx.revocationDate) st('kop_sent', { sku: tx.productIdentifier });
      });
      NP.addListener = function (namn, f) {
        if (namn !== 'transactionUpdated' || typeof f !== 'function') return add.apply(NP, arguments);
        lyssnare.push(f);
        // spelet får en stund att bli klart med sin start innan köpen från förut lämnas
        setTimeout(function () { X.igang = true; lamna(); }, 1200);
        var h = { remove: function () { lyssnare = lyssnare.filter(function (x) { return x !== f; }); return Promise.resolve(); } };
        var p = Promise.resolve(h); p.remove = h.remove; return p;
      };
    } catch (e) { NP.addListener = add; }
  }

  // ---- 2. priserna ----
  var hamta = NP.getProducts;
  if (typeof hamta === 'function') {
    var en = function (o) {
      return hamta.call(NP, o).then(function (r) {
        if (o && o.productIdentifiers && o.productIdentifiers.length && !(r && r.products && r.products.length)) throw new Error('No products from the App Store');
        try { (r && r.products || []).forEach(function (p) { priser[p.identifier] = { pris: p.price, valuta: p.currencyCode }; }); } catch (e) { /* ok */ }
        return r;
      });
    };
    NP.getProducts = function (o) {
      if (!o || !o.vantaTills) return en(o);
      var ren = {}; for (var k in o) if (k !== 'vantaTills') ren[k] = o[k];
      return new Promise(function (klar) {
        var n = 0, pagar = false, slut = false, timer = 0;
        function prova() {
          if (slut || pagar) return;
          pagar = true; clearTimeout(timer);
          en(ren).then(function (r) { slut = true; window.removeEventListener('online', prova); document.removeEventListener('visibilitychange', syns); klar(r); },
            function () { pagar = false; n++; timer = setTimeout(prova, Math.min(120000, 2000 * Math.pow(2, n - 1))); });
        }
        function syns() { if (document.visibilityState === 'visible') prova(); }
        window.addEventListener('online', prova); document.addEventListener('visibilitychange', syns);
        prova();
      });
    };
  }

  // ---- 3. köpet ----
  // [rubrik utan nät, text utan nät, rubrik annat fel, text annat fel, Försök igen, Stäng]
  var T = {
    en: ['No contact with the App Store', 'Check your internet connection and try again.', 'The purchase did not go through', 'Try again in a moment. If you have already paid, tap Restore purchases in the game.', 'Try again', 'Close'],
    sv: ['Ingen kontakt med App Store', 'Kontrollera internet och försök igen.', 'Köpet gick inte igenom', 'Försök igen om en stund. Har du redan betalat trycker du på Återställ köp i spelet.', 'Försök igen', 'Stäng'],
    nb: ['Ingen kontakt med App Store', 'Sjekk internett og prøv igjen.', 'Kjøpet gikk ikke gjennom', 'Prøv igjen om litt. Har du allerede betalt, trykker du på Gjenopprett kjøp i spillet.', 'Prøv igjen', 'Lukk'],
    da: ['Ingen kontakt med App Store', 'Tjek internettet, og prøv igen.', 'Købet gik ikke igennem', 'Prøv igen om lidt. Har du allerede betalt, så tryk på Gendan køb i spillet.', 'Prøv igen', 'Luk'],
    fi: ['Ei yhteyttä App Storeen', 'Tarkista internetyhteys ja yritä uudelleen.', 'Osto ei onnistunut', 'Yritä hetken kuluttua uudelleen. Jos olet jo maksanut, palauta ostot pelissä.', 'Yritä uudelleen', 'Sulje'],
    de: ['Keine Verbindung zum App Store', 'Prüfe deine Internetverbindung und versuche es erneut.', 'Der Kauf hat nicht geklappt', 'Versuche es gleich noch einmal. Wenn du schon bezahlt hast, tippe im Spiel auf Käufe wiederherstellen.', 'Erneut versuchen', 'Schließen'],
    fr: ['Pas de contact avec l’App Store', 'Vérifie ta connexion internet et réessaie.', 'L’achat n’a pas abouti', 'Réessaie dans un instant. Si tu as déjà payé, touche Restaurer les achats dans le jeu.', 'Réessayer', 'Fermer'],
    es: ['Sin conexión con el App Store', 'Comprueba tu conexión a internet e inténtalo de nuevo.', 'La compra no se ha completado', 'Inténtalo de nuevo en un momento. Si ya has pagado, toca Restaurar compras en el juego.', 'Reintentar', 'Cerrar'],
    it: ['Nessun contatto con l’App Store', 'Controlla la connessione a internet e riprova.', 'L’acquisto non è andato a buon fine', 'Riprova tra poco. Se hai già pagato, tocca Ripristina acquisti nel gioco.', 'Riprova', 'Chiudi'],
    pt: ['Sem contato com a App Store', 'Verifique sua conexão com a internet e tente de novo.', 'A compra não foi concluída', 'Tente de novo em instantes. Se você já pagou, toque em Restaurar compras no jogo.', 'Tentar de novo', 'Fechar'],
    nl: ['Geen contact met de App Store', 'Controleer je internetverbinding en probeer het opnieuw.', 'De aankoop is niet gelukt', 'Probeer het zo nog eens. Heb je al betaald, tik dan in het spel op Aankopen herstellen.', 'Opnieuw', 'Sluiten'],
    pl: ['Brak połączenia z App Store', 'Sprawdź internet i spróbuj ponownie.', 'Zakup się nie powiódł', 'Spróbuj ponownie za chwilę. Jeśli już zapłacono, wybierz w grze przywracanie zakupów.', 'Spróbuj ponownie', 'Zamknij'],
    tr: ['App Store’a ulaşılamıyor', 'İnternet bağlantını kontrol edip tekrar dene.', 'Satın alma tamamlanamadı', 'Birazdan tekrar dene. Ödeme yaptıysan oyunda Satın alımları geri yükle’ye dokun.', 'Tekrar dene', 'Kapat'],
    id: ['Tidak dapat terhubung ke App Store', 'Periksa koneksi internet, lalu coba lagi.', 'Pembelian tidak berhasil', 'Coba lagi sebentar lagi. Jika sudah membayar, ketuk Pulihkan pembelian di dalam game.', 'Coba lagi', 'Tutup'],
    vi: ['Không kết nối được App Store', 'Hãy kiểm tra mạng rồi thử lại.', 'Giao dịch mua chưa thành công', 'Hãy thử lại sau giây lát. Nếu đã thanh toán, hãy chạm Khôi phục giao dịch mua trong trò chơi.', 'Thử lại', 'Đóng'],
    ja: ['App Storeに接続できません', 'インターネット接続を確認して、もう一度お試しください。', '購入を完了できませんでした', '少し待ってからもう一度お試しください。支払い済みの場合は、ゲーム内の「購入を復元」をタップしてください。', '再試行', '閉じる'],
    ko: ['App Store에 연결할 수 없음', '인터넷 연결을 확인한 후 다시 시도하세요.', '구매를 완료하지 못했습니다', '잠시 후 다시 시도하세요. 이미 결제했다면 게임에서 구매 복원을 누르세요.', '다시 시도', '닫기'],
    zh: ['无法连接 App Store', '请检查网络连接，然后重试。', '购买未完成', '请稍后重试。如果已经付款，请在游戏中点按“恢复购买”。', '重试', '关闭'],
    ar: ['تعذّر الاتصال بـ App Store', 'تحقّق من اتصال الإنترنت ثم حاول مرة أخرى.', 'لم تكتمل عملية الشراء', 'حاول مرة أخرى بعد قليل. إذا كنت قد دفعت، فاضغط على استعادة المشتريات داخل اللعبة.', 'إعادة المحاولة', 'إغلاق']
  };
  function text() { var s = String(navigator.language || 'en').toLowerCase().slice(0, 2); if (s === 'no' || s === 'nn') s = 'nb'; return { t: T[s] || T.en, rtl: s === 'ar' }; }
  var natfel = function (m) { return navigator.onLine === false || /network|internet|offline|NSURLError|connection|timed? ?out|-100[1-9]|-1020/i.test(m); };
  function ruta(m) {
    return new Promise(function (svar) {
      var L = text(), t = L.t, nat = natfel(m), mork = false;
      try { mork = matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { /* ok */ }
      var bak = document.createElement('div'), r = document.createElement('div');
      bak.id = 'kopskydd';
      bak.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px;touch-action:none;-webkit-user-select:none;user-select:none';
      r.setAttribute('role', 'alertdialog'); r.setAttribute('aria-modal', 'true');
      if (L.rtl) r.dir = 'rtl';
      r.style.cssText = 'width:290px;max-width:100%;border-radius:16px;overflow:hidden;text-align:center;font:400 14px/1.35 -apple-system,system-ui,sans-serif;letter-spacing:normal;text-transform:none;text-shadow:none;box-shadow:0 12px 40px rgba(0,0,0,.35);background:' + (mork ? '#2c2c2e' : '#f7f7f8') + ';color:' + (mork ? '#fff' : '#111');
      var del = function (tagg, txt, css) { var e = document.createElement(tagg); e.textContent = txt; e.style.cssText = css; return e; };
      r.appendChild(del('div', t[nat ? 0 : 2], 'font-weight:600;font-size:17px;padding:20px 18px 4px'));
      r.appendChild(del('div', t[nat ? 1 : 3], 'padding:0 18px 18px'));
      var linje = '1px solid ' + (mork ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.13)');
      var knapp = function (txt, fet, ut) {
        var k = del('button', txt, 'all:unset;box-sizing:border-box;display:block;width:100%;min-height:48px;padding:13px 10px;border-top:' + linje + ';text-align:center;cursor:pointer;font:' + (fet ? 600 : 400) + ' 17px/1.25 -apple-system,system-ui,sans-serif;color:' + (mork ? '#4aa3ff' : '#0066d6'));
        k.setAttribute('data-kopskydd', ut ? 'igen' : 'stang');
        k.onclick = function (e) { e.stopPropagation(); bak.remove(); svar(ut); };
        r.appendChild(k);
      };
      knapp(t[4], true, true); knapp(t[5], false, false);
      // spelets egna lyssnare på hela skärmen ska inte få trycken
      ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (n) { bak.addEventListener(n, function (e) { e.stopPropagation(); }); });
      bak.appendChild(r); (document.body || document.documentElement).appendChild(bak);
    });
  }
  var kop = NP.purchaseProduct;
  if (typeof kop === 'function') {
    NP.purchaseProduct = function (o) {
      var sku = o && o.productIdentifier, start = Date.now(), jag = nu = { sku: sku, plats: plats, t: start };
      haka(); mat('kop_start', start - 1000, 400, { sku: sku, plats: plats });
      var prova = function () {
        return kop.call(NP, o).then(function (tx) {
          var p = priser[sku] || {}; jag.text = ''; nu = jag;
          mat('kop', Date.now(), 3000, { sku: sku, pris: p.pris, valuta: p.valuta, plats: jag.plats });
          return tx;
        }, function (e) {
          var m = String((e && e.message) || e || ''), t = Date.now();
          jag.text = m.slice(0, 120); nu = jag;
          if (/pending|deferred/i.test(m)) mat('kop_vantar', t, 600, { sku: sku, plats: jag.plats });
          else if (/cancel/i.test(m)) mat('kop_avbrutet', t, 600, { sku: sku, plats: jag.plats, text: Math.round((t - start) / 100) / 10 + ' s' });
          if (/cancel|pending|deferred/i.test(m) || document.getElementById('kopskydd')) throw e;
          st('kop_fel_ruta', { sku: sku, text: m.slice(0, 120) });
          return ruta(m).then(function (igen) { if (!igen) { mat('kop_fel', Date.now(), 600, { sku: sku, plats: jag.plats, text: jag.text }); throw e; } st('kop_forsok_igen', { sku: sku }); return prova(); });
        });
      };
      return prova();
    };
  }
})();
