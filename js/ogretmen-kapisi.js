/* Öğretmen sayfalarının giriş kapısı.
   Sayfa, öğretmen anahtarı Apps Script'te doğrulanana kadar gizli kalır. Anahtar bu cihazda saklanır
   (değerlendirme sayfasıyla aynı yerde), bir kez girilir. "Kilitle" ile bu cihazdan silinir.
   Not: Site herkese açık bir depodan yayınlandığı için kod görülebilir; asıl koruma sunucudadır:
   cevaplar yalnızca doğru anahtarla verilir, cevap anahtarları da yalnızca senin cihazında durur.
   <head> içinde, stil dosyasından sonra yüklenmeli. */
(function () {
  'use strict';
  var VARSAYILAN_ADRES = 'https://script.google.com/macros/s/AKfycby9QDM0gp-keRr4dGMocISwPSKTTs7pSMbuYlQZbMz83evxXTWyWDkQZmXT7L5tobZE/exec';
  var BULUT = 'sinavlab:bulut:v1';
  var KAPI = 'sinavlab:kapi:v1';

  function oku(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* depo yok */ } }
  function sil(k) { try { localStorage.removeItem(k); } catch (e) { /* depo yok */ } }
  function ozet(m) {
    var x = 0x811c9dc5;
    for (var i = 0; i < m.length; i++) { x ^= m.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    return x.toString(16);
  }
  function isaret(b) { return ozet('kapi|' + b.adres + '|' + b.anahtar); }

  var kok = document.documentElement;
  var stil = document.createElement('style');
  stil.textContent =
    'html.kilitli body > *:not(#kapi){display:none !important}' +
    '#kapi{max-width:420px;margin:12vh auto 0;padding:0 16px}' +
    '#kapi h2{margin:0 0 6px}#kapi .satir{margin-top:12px}' +
    '#kapiHata{color:#b3261e;min-height:1.4em;margin:8px 0 0}' +
    '.kilitle{margin-left:auto}';
  document.head.appendChild(stil);

  var bulut = oku(BULUT) || {};
  var kapi = oku(KAPI);
  var acik = !!(kapi && bulut.anahtar && bulut.adres && kapi.isaret === isaret(bulut));
  if (!acik) kok.classList.add('kilitli');

  function dogrula(adres, anahtar) {
    var url = adres + (adres.indexOf('?') < 0 ? '?' : '&') + 'anahtar=' + encodeURIComponent(anahtar) + '&sinav=-';
    return fetch(url, { redirect: 'follow', cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { return !!(j && j.ok); });
  }

  function ac(adres, anahtar) {
    var b = oku(BULUT) || {};
    b.adres = adres; b.anahtar = anahtar;
    yaz(BULUT, b);
    yaz(KAPI, { isaret: isaret(b), zaman: new Date().toISOString() });
    // Sayfa betikleri anahtarı açılışta okuduğu için temiz yükle.
    location.reload();
  }

  function kilitle() {
    var b = oku(BULUT) || {};
    b.anahtar = '';
    yaz(BULUT, b);
    sil(KAPI);
    location.reload();
  }

  function el(etiket, ozellik, cocuklar) {
    var e = document.createElement(etiket);
    Object.keys(ozellik || {}).forEach(function (k) {
      if (k === 'text') e.textContent = ozellik[k]; else e.setAttribute(k, ozellik[k]);
    });
    (cocuklar || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }

  function kapiCiz() {
    var anahtar = el('input', { type: 'password', id: 'kapiAnahtar', autocomplete: 'current-password', spellcheck: 'false', required: '' });
    var adres = el('input', { type: 'url', id: 'kapiAdres', spellcheck: 'false' });
    adres.value = bulut.adres || VARSAYILAN_ADRES;
    var hata = el('p', { id: 'kapiHata', class: 'kucuk', role: 'alert' });
    var btn = el('button', { type: 'submit', class: 'ana', text: 'Giriş' });
    var form = el('form', { class: 'panel' }, [
      el('h2', { text: 'Öğretmen girişi' }),
      el('p', { class: 'kucuk soluk', text: 'Bu bölüm yalnızca öğretmen içindir. Öğretmen anahtarını gir (E-Tablo → Ayarlar → B1).' }),
      el('label', { class: 'alan' }, [el('span', { class: 'etiket', text: 'Öğretmen anahtarı' }), anahtar]),
      el('details', {}, [el('summary', { class: 'kucuk', text: 'Apps Script adresi' }),
        el('label', { class: 'alan' }, [adres])]),
      hata,
      el('div', { class: 'satir' }, [btn])
    ]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = adres.value.trim(), k = anahtar.value.trim();
      if (!/^https:\/\/\S+$/.test(a) || !k) { hata.textContent = 'Anahtar ve adres gerekli.'; return; }
      btn.disabled = true; hata.textContent = 'Kontrol ediliyor…';
      dogrula(a, k).then(function (ok) {
        if (ok) { ac(a, k); return; }
        hata.textContent = 'Anahtar yanlış.'; btn.disabled = false; anahtar.select();
      }).catch(function () {
        hata.textContent = 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'; btn.disabled = false;
      });
    });
    document.body.insertBefore(el('main', { id: 'kapi' }, [form]), document.body.firstChild);
    anahtar.focus();
  }

  function kilitDugmesi() {
    var ust = document.querySelector('header.ust');
    if (!ust) return;
    var d = el('button', { type: 'button', class: 'kucuk kilitle', title: 'Bu cihazda öğretmen girişini kapat', text: 'Kilitle' });
    d.addEventListener('click', kilitle);
    ust.appendChild(d);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!acik) { kapiCiz(); return; }
    kilitDugmesi();
    // Anahtar sonradan değiştiyse kilitle; internet yoksa açık kalsın.
    dogrula(bulut.adres, bulut.anahtar).then(function (ok) { if (!ok) kilitle(); }).catch(function () { /* çevrimdışı */ });
  });
})();
