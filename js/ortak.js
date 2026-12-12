/* Ortak yardımcılar — tüm sayfalar kullanır. Sunucu yok, her şey tarayıcıda. */
(function () {
  'use strict';

  var SQ = {};

  SQ.ICERIK_YOLU = 'data/icerik.json';

  // İçerik dosyasını yükle (konular, görevler, sorular).
  SQ.icerikYukle = function () {
    return fetch(SQ.ICERIK_YOLU, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('İçerik dosyası yüklenemedi (' + r.status + ')');
      return r.json();
    });
  };

  // Gruba görev seç: konunun görev listesinde döngüsel.
  SQ.grupGorevi = function (konu, grup) {
    var g = (konu && konu.gorevler) || [];
    if (!g.length) return null;
    return g[(grup - 1) % g.length];
  };

  SQ.konuBul = function (icerik, id) {
    var k = icerik.konular || [];
    for (var i = 0; i < k.length; i++) if (k[i].id === id) return k[i];
    return k[0] || null;
  };

  // Kısa, okunaklı oturum kodu (karışan harfler yok).
  SQ.oturumKodu = function () {
    var a = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
    var s = '';
    var buf = new Uint8Array(4);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < 4; i++) s += a[buf[i] % a.length];
    return s;
  };

  // Türkçe karakterleri dosya adına uygun hale getir.
  SQ.slug = function (s) {
    var harita = { 'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'I': 'i', 'İ': 'i', 'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u' };
    return String(s || '')
      .replace(/[çÇğĞıIİöÖşŞüÜ]/g, function (c) { return harita[c]; })
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'ogrenci';
  };

  // Karşılaştırma için metni sadeleştir (büyük/küçük harf, boşluk).
  SQ.sadelestir = function (s) {
    return String(s == null ? '' : s).trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
  };

  SQ.el = function (etiket, ozellik, cocuklar) {
    var e = document.createElement(etiket);
    if (ozellik) {
      Object.keys(ozellik).forEach(function (k) {
        if (k === 'text') e.textContent = ozellik[k];
        else if (k === 'class') e.className = ozellik[k];
        else e.setAttribute(k, ozellik[k]);
      });
    }
    (cocuklar || []).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  };

  // localStorage güvenli sarmalayıcı (Safari gizli modda hata verebilir).
  SQ.depo = {
    oku: function (anahtar) {
      try { var v = localStorage.getItem(anahtar); return v ? JSON.parse(v) : null; } catch (e) { return null; }
    },
    yaz: function (anahtar, deger) {
      try { localStorage.setItem(anahtar, JSON.stringify(deger)); return true; } catch (e) { return false; }
    },
    sil: function (anahtar) {
      try { localStorage.removeItem(anahtar); } catch (e) { /* yok say */ }
    },
    calisiyor: function () {
      try { localStorage.setItem('__sq', '1'); localStorage.removeItem('__sq'); return true; } catch (e) { return false; }
    }
  };

  // Dosyayı indir (blob linki). iOS Safari 13+ destekler.
  SQ.indir = function (dosyaAdi, icerik, tur) {
    var blob = new Blob([icerik], { type: tur || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = dosyaAdi;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  };

  // Dosyayı paylaş (Web Share API, dosya destekliyse). Desteklenmiyorsa false döner.
  SQ.paylas = function (dosyaAdi, icerik, tur, baslik) {
    try {
      if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return Promise.resolve(false);
      var dosya = new File([icerik], dosyaAdi, { type: tur });
      if (!navigator.canShare({ files: [dosya] })) return Promise.resolve(false);
      return navigator.share({ files: [dosya], title: baslik || dosyaAdi }).then(function () { return true; });
    } catch (e) {
      return Promise.resolve(false);
    }
  };

  SQ.kopyala = function (metin) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(metin);
    return new Promise(function (coz, red) {
      var t = document.createElement('textarea');
      t.value = metin;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy') ? coz() : red(new Error('kopyalanamadı')); } catch (e) { red(e); }
      t.remove();
    });
  };

  SQ.dosyaOku = function (dosya) {
    return new Promise(function (coz, red) {
      var r = new FileReader();
      r.onload = function () { coz(String(r.result)); };
      r.onerror = function () { red(r.error); };
      r.readAsText(dosya);
    });
  };

  SQ.ikiHane = function (n) { return (n < 10 ? '0' : '') + n; };

  SQ.sureYaz = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return SQ.ikiHane(Math.floor(s / 60)) + ':' + SQ.ikiHane(s % 60);
  };

  window.SQ = SQ;
})();
