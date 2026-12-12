/* Tahta: grup sayısı, süre, konu; her grup için QR; geri sayım. */
(function () {
  'use strict';

  var DEPO = 'sinifqr:tahta:v1';
  var MIN_GRUP = 1, MAX_GRUP = 12, MIN_SURE = 1, MAX_SURE = 60;

  var icerik = null;
  var d = SQ.depo.oku(DEPO) || {};
  var durum = {
    konuId: d.konuId || null,
    grup: d.grup || 4,
    sureDk: d.sureDk || 5,
    oturum: d.oturum || SQ.oturumKodu(),
    bitis: d.bitis || null,      // çalışıyorsa bitiş zamanı (ms)
    kalan: d.kalan != null ? d.kalan : null // duraklatıldıysa kalan ms
  };
  var tik = null;
  var wakeLock = null;

  function $(id) { return document.getElementById(id); }

  function kaydet() { SQ.depo.yaz(DEPO, durum); }

  function ogrenciLinki(grup) {
    var u = new URL('ogrenci.html', location.href);
    u.search = '';
    u.hash = '';
    u.searchParams.set('g', String(grup));
    u.searchParams.set('k', durum.konuId || '');
    u.searchParams.set('o', durum.oturum);
    return u.toString();
  }

  function qrSvg(metin) {
    var qr = qrcode(0, 'M');
    qr.addData(metin);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: 'QR kod' });
  }

  function cizQr() {
    var izgara = $('qrIzgara');
    izgara.textContent = '';
    var konu = SQ.konuBul(icerik, durum.konuId);
    for (var g = 1; g <= durum.grup; g++) {
      var link = ogrenciLinki(g);
      var gorev = SQ.grupGorevi(konu, g);
      var resim = SQ.el('div', { class: 'qr-resim' });
      resim.innerHTML = qrSvg(link); // kütüphanenin ürettiği SVG; kullanıcı metni içermez
      var kart = SQ.el('article', { class: 'qr-kart', 'data-grup': String(g), 'data-link': link }, [
        SQ.el('div', { class: 'qr-etiket' }, [
          SQ.el('b', { text: 'GRUP ' + g }),
          SQ.el('span', { class: 'kod', text: durum.oturum })
        ]),
        resim,
        gorev ? SQ.el('div', { class: 'qr-gorev' }, [SQ.el('b', { text: gorev.baslik + ': ' }), gorev.metin]) : null,
        SQ.el('div', { class: 'qr-link', text: link })
      ]);
      izgara.appendChild(kart);
    }
  }

  function cizKonu() {
    var konu = SQ.konuBul(icerik, durum.konuId);
    $('konuBaslik').textContent = konu ? konu.baslik : '—';
    $('konuAciklama').textContent = konu ? (konu.aciklama || '') : '';
  }

  function cizAyarlar() {
    $('grupDeger').textContent = durum.grup;
    $('sureDeger').textContent = durum.sureDk;
    $('oturumKod').textContent = durum.oturum;
    $('grupEksi').disabled = durum.grup <= MIN_GRUP;
    $('grupArti').disabled = durum.grup >= MAX_GRUP;
    $('sureEksi').disabled = durum.sureDk <= MIN_SURE;
    $('sureArti').disabled = durum.sureDk >= MAX_SURE;
  }

  function kalanMs() {
    if (durum.bitis) return durum.bitis - Date.now();
    if (durum.kalan != null) return durum.kalan;
    return durum.sureDk * 60000;
  }

  function cizSayac() {
    var ms = kalanMs();
    var sayac = $('sayac');
    $('zaman').textContent = SQ.sureYaz(ms);
    var calisiyor = !!durum.bitis;
    var bitti = ms <= 0 && (calisiyor || durum.kalan === 0);
    sayac.classList.toggle('bitti', bitti);
    sayac.classList.toggle('az', !bitti && calisiyor && ms <= 30000);
    $('sayacDurum').textContent = bitti ? 'Süre doldu' : calisiyor ? 'Çalışıyor' : (durum.kalan != null ? 'Duraklatıldı' : 'Hazır');
    $('baslatBtn').textContent = calisiyor ? 'Duraklat' : (durum.kalan != null && durum.kalan > 0 ? 'Devam' : 'Başlat');
    $('baslatBtn').disabled = bitti;
    if (bitti && calisiyor) {
      durum.bitis = null;
      durum.kalan = 0;
      kaydet();
      durdurTik();
      cizSayac();
    }
  }

  function baslatTik() {
    durdurTik();
    tik = setInterval(cizSayac, 250);
    ekranAcikTut(true);
  }
  function durdurTik() {
    if (tik) clearInterval(tik);
    tik = null;
    ekranAcikTut(false);
  }

  function ekranAcikTut(ac) {
    try {
      if (ac && 'wakeLock' in navigator && !wakeLock) {
        navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }).catch(function () {});
      } else if (!ac && wakeLock) {
        wakeLock.release().catch(function () {});
        wakeLock = null;
      }
    } catch (e) { /* desteklenmiyor */ }
  }

  function baslatDuraklat() {
    if (durum.bitis) {
      durum.kalan = Math.max(0, durum.bitis - Date.now());
      durum.bitis = null;
      durdurTik();
    } else {
      var ms = durum.kalan != null ? durum.kalan : durum.sureDk * 60000;
      if (ms <= 0) return;
      durum.bitis = Date.now() + ms;
      durum.kalan = null;
      baslatTik();
    }
    kaydet();
    cizSayac();
  }

  function sifirla() {
    durum.bitis = null;
    durum.kalan = null;
    durdurTik();
    kaydet();
    cizSayac();
  }

  function degistir(alan, fark, min, max) {
    var v = Math.min(max, Math.max(min, durum[alan] + fark));
    if (v === durum[alan]) return;
    durum[alan] = v;
    if (alan === 'sureDk' && !durum.bitis) durum.kalan = null;
    kaydet();
    cizAyarlar();
    if (alan === 'grup') cizQr();
    cizSayac();
  }

  function baglaTekrar(btn, fn) {
    // Basılı tutunca tekrar et (büyük dokunma alanı, hızlı ayar).
    var zaman = null, aralik = null;
    function bitir() { clearTimeout(zaman); clearInterval(aralik); zaman = aralik = null; }
    btn.addEventListener('click', fn);
    btn.addEventListener('pointerdown', function () {
      bitir();
      zaman = setTimeout(function () { aralik = setInterval(fn, 120); }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { btn.addEventListener(t, bitir); });
  }

  function kur() {
    var sec = $('konuSec');
    (icerik.konular || []).forEach(function (k) {
      sec.appendChild(SQ.el('option', { value: k.id, text: k.baslik }));
    });
    if (!durum.konuId || !SQ.konuBul(icerik, durum.konuId) || SQ.konuBul(icerik, durum.konuId).id !== durum.konuId) {
      durum.konuId = (icerik.konular && icerik.konular[0]) ? icerik.konular[0].id : '';
    }
    sec.value = durum.konuId;
    sec.addEventListener('change', function () {
      durum.konuId = sec.value;
      kaydet();
      cizKonu();
      cizQr();
    });

    baglaTekrar($('grupEksi'), function () { degistir('grup', -1, MIN_GRUP, MAX_GRUP); });
    baglaTekrar($('grupArti'), function () { degistir('grup', 1, MIN_GRUP, MAX_GRUP); });
    baglaTekrar($('sureEksi'), function () { degistir('sureDk', -1, MIN_SURE, MAX_SURE); });
    baglaTekrar($('sureArti'), function () { degistir('sureDk', 1, MIN_SURE, MAX_SURE); });

    $('yeniOturum').addEventListener('click', function () {
      if (!confirm('Yeni oturum kodu oluşturulsun mu? Eski QR kodları yeni oturuma ait olmaz.')) return;
      durum.oturum = SQ.oturumKodu();
      kaydet();
      cizAyarlar();
      cizQr();
    });
    $('baslatBtn').addEventListener('click', baslatDuraklat);
    $('sifirlaBtn').addEventListener('click', sifirla);
    $('sunumBtn').addEventListener('click', function () {
      var acik = document.body.classList.toggle('sunum');
      $('sunumBtn').textContent = acik ? 'Ayarları göster' : 'Ayarları gizle';
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && durum.bitis) { wakeLock = null; ekranAcikTut(true); }
    });

    kaydet();
    cizAyarlar();
    cizKonu();
    cizQr();
    cizSayac();
    if (durum.bitis) baslatTik();
  }

  SQ.icerikYukle().then(function (i) {
    icerik = i;
    kur();
  }).catch(function (e) {
    var h = $('hata');
    h.hidden = false;
    h.textContent = 'İçerik yüklenemedi: ' + e.message;
  });
})();
