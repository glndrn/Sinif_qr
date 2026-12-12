/* Sınav ortak yardımcıları: oluşturucu (olustur.html) ve değerlendirme (degerlendir.html) kullanır.
   Sınav tanımı (cevap anahtarlı) öğretmende kalır; öğrenciye yalnızca anahtarsız kopya gider. */
(function () {
  'use strict';

  var S = {};

  S.TURLER = [
    { id: 'secmeli', ad: 'Çoktan seçmeli' },
    { id: 'dogruyanlis', ad: 'Doğru / Yanlış' },
    { id: 'bosluk', ad: 'Boşluk doldurma' },
    { id: 'eslestirme', ad: 'Eşleştirme' },
    { id: 'kisa', ad: 'Kısa cevap' },
    { id: 'uzun', ad: 'Yazma (paragraf)' },
    { id: 'konusma', ad: 'Konuşma (ses kaydı)' }
  ];

  S.turAdi = function (t) {
    for (var i = 0; i < S.TURLER.length; i++) if (S.TURLER[i].id === t) return S.TURLER[i].ad;
    return t;
  };

  S.DILLER = { de: 'Almanca', en: 'İngilizce', tr: 'Türkçe' };

  S.TASLAK_ANAHTARI = 'sinavlab:taslaklar:v1';

  // Rastgele kısa kimlik (karışan harfler yok).
  S.id = function (onek) {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789';
    var buf = new Uint8Array(6);
    window.crypto.getRandomValues(buf);
    var s = '';
    for (var i = 0; i < buf.length; i++) s += a[buf[i] % a.length];
    return (onek || '') + s;
  };

  // DOM yardımcısı: value/checked özellik olarak, on* olay olarak atanır.
  S.h = function (etiket, oz, cocuklar) {
    var e = document.createElement(etiket);
    if (oz) {
      Object.keys(oz).forEach(function (k) {
        var v = oz[k];
        if (v == null || v === false) return;
        if (k === 'text') e.textContent = v;
        else if (k === 'class') e.className = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') e[k] = v;
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    (cocuklar || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return e;
  };

  // "Ich [[komme|komm]] aus ..." → ['Ich ', {cevaplar:['komme','komm']}, ' aus ...']
  S.boslukParcala = function (metin) {
    var parcalar = [];
    var re = /\[\[([^\]]*)\]\]/g;
    var son = 0;
    var m;
    metin = String(metin || '');
    while ((m = re.exec(metin))) {
      if (m.index > son) parcalar.push(metin.slice(son, m.index));
      parcalar.push({ cevaplar: m[1].split('|').map(function (s) { return s.trim(); }).filter(Boolean) });
      son = re.lastIndex;
    }
    if (son < metin.length) parcalar.push(metin.slice(son));
    return parcalar;
  };

  S.boslukCevaplari = function (metin) {
    return S.boslukParcala(metin).filter(function (p) { return typeof p !== 'string'; }).map(function (p) { return p.cevaplar; });
  };

  // Karşılaştırma için sadeleştir. ayar: {buyukKucuk, esnekYazim, dil}
  S.normal = function (s, ayar) {
    ayar = ayar || {};
    var t = String(s == null ? '' : s);
    if (t.normalize) t = t.normalize('NFC');
    t = t.replace(/[’‘`´]/g, "'").replace(/[“”„]/g, '"')
      .replace(/\s+/g, ' ').trim().replace(/[.!?;,]+$/, '').trim();
    if (!ayar.buyukKucuk) t = ayar.dil === 'tr' ? t.toLocaleLowerCase('tr-TR') : t.toLowerCase();
    if (ayar.esnekYazim) {
      t = t.replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
        .replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue');
    }
    return t;
  };

  S.eslesir = function (verilen, kabulListesi, ayar) {
    var v = S.normal(verilen, ayar);
    if (!v) return false;
    return (kabulListesi || []).some(function (k) { return S.normal(k, ayar) === v; });
  };

  S.ayar = function (sinav) {
    return { buyukKucuk: !!sinav.buyukKucuk, esnekYazim: !!sinav.esnekYazim, dil: sinav.dil };
  };

  S.bosMu = function (soru, c) {
    if (c == null) return true;
    switch (soru.tur) {
      case 'secmeli': return typeof c !== 'number';
      case 'dogruyanlis': return typeof c !== 'boolean';
      case 'bosluk':
      case 'eslestirme':
        return !Array.isArray(c) || c.every(function (x) { return x == null || String(x).trim() === ''; });
      case 'konusma': return !(c && (c.ses || c.tamamlandi));
      default: return String(c).trim() === '';
    }
  };

  // Otomatik puan. durum: dogru | yanlis | kismi | bos | elle (öğretmen puanlamalı)
  S.otomatikPuan = function (soru, c, sinav) {
    var max = Number(soru.puan) || 0;
    var ayar = S.ayar(sinav);
    function tam(ok) { return { puan: ok ? max : 0, max: max, durum: ok ? 'dogru' : 'yanlis' }; }
    function oran(d, n) {
      if (!n) return { puan: 0, max: max, durum: 'yanlis' };
      return { puan: Math.round(100 * max * d / n) / 100, max: max, durum: d === n ? 'dogru' : (d ? 'kismi' : 'yanlis'), detay: d + '/' + n };
    }
    if (S.bosMu(soru, c)) return { puan: 0, max: max, durum: 'bos' };
    switch (soru.tur) {
      case 'secmeli': return tam(c === soru.dogru);
      case 'dogruyanlis': return tam(c === soru.dogru);
      case 'kisa':
        var kabul = (soru.kabul || []).filter(Boolean);
        if (!kabul.length) return { puan: 0, max: max, durum: 'elle' };
        return tam(S.eslesir(c, kabul, ayar));
      case 'bosluk':
        var b = S.boslukCevaplari(soru.boslukMetni);
        return oran(b.filter(function (k, i) { return S.eslesir(c[i], k, ayar); }).length, b.length);
      case 'eslestirme':
        var ciftler = soru.ciftler || [];
        return oran(ciftler.filter(function (p, i) {
          return c[i] != null && S.normal(c[i], { buyukKucuk: true }) === S.normal(p.sag, { buyukKucuk: true });
        }).length, ciftler.length);
      default:
        return { puan: 0, max: max, durum: 'elle' };
    }
  };

  S.maxPuan = function (sinav) {
    return (sinav.sorular || []).reduce(function (t, q) { return t + (Number(q.puan) || 0); }, 0);
  };

  // FNV-1a: sınavın soru yapısını özetler. Cevap dosyası başka sürümden mi, anlaşılır.
  S.ozet = function (metin) {
    var h = 0x811c9dc5;
    for (var i = 0; i < metin.length; i++) {
      h ^= metin.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  };

  S.kodGecerli = function (kod) { return /^\d{4,8}$/.test(String(kod == null ? '' : kod).trim()); };

  S.surumOzeti = function (sinav) {
    return S.ozet(JSON.stringify((sinav.sorular || []).map(function (q) { return [q.id, q.tur, Number(q.puan) || 0]; })));
  };

  function karistir(dizi) {
    var a = dizi.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      var j = buf[0] % (i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Öğrenciye giden kopya: doğru cevaplar, kabul listeleri ve rubrik ÇIKARILIR.
  S.ogrenciKopyasi = function (s) {
    return {
      tur: 'sinav-ogrenci',
      surum: 1,
      id: s.id,
      rev: S.surumOzeti(s),
      baslik: s.baslik || '',
      aciklama: s.aciklama || '',
      dil: s.dil || 'en',
      arayuz: s.arayuz || 'tr',
      sure: Number(s.sure) || 0,
      karistirSoru: !!s.karistirSoru,
      karistirSecenek: !!s.karistirSecenek,
      gonder: /^https:\/\/\S+$/.test(String(s.gonder || '').trim()) ? String(s.gonder).trim() : '',
      // Öğretmen kodu öğrenciye gitmez; yalnızca özeti gider (bitirme ekranındaki "Yeniden başlat" için).
      yeniden: S.kodGecerli(s.yenidenKod) ? S.ozet('yeniden|' + s.id + '|' + String(s.yenidenKod).trim()) : '',
      alanlar: { no: !!(s.alanlar && s.alanlar.no), sinif: !!(s.alanlar && s.alanlar.sinif) },
      sorular: (s.sorular || []).map(function (q) {
        var o = { id: q.id, tur: q.tur, metin: q.metin || '', puan: Number(q.puan) || 0 };
        if (q.medya) o.medya = q.medya;
        if (q.tur === 'secmeli') o.secenekler = (q.secenekler || []).slice();
        if (q.tur === 'bosluk') o.parcalar = S.boslukParcala(q.boslukMetni).map(function (p) { return typeof p === 'string' ? p : null; });
        if (q.tur === 'eslestirme') {
          o.sol = (q.ciftler || []).map(function (p) { return p.sol; });
          var sag = [];
          (q.ciftler || []).forEach(function (p) { if (sag.indexOf(p.sag) < 0) sag.push(p.sag); });
          (q.celdirici || []).forEach(function (x) { if (x && sag.indexOf(x) < 0) sag.push(x); });
          o.sag = karistir(sag);
        }
        if (q.tur === 'uzun') { o.minKelime = Number(q.minKelime) || 0; o.maxKelime = Number(q.maxKelime) || 0; }
        if (q.tur === 'konusma') {
          o.hazirlik = Number(q.hazirlik) || 0;
          o.konusmaSure = Number(q.konusmaSure) || 60;
          o.kayit = q.kayit !== false;
          o.hak = Math.max(1, Number(q.hak) || 1);
        }
        return o;
      })
    };
  };

  // Dışa aktarmadan önce eksikleri bul.
  S.dogrula = function (s) {
    var u = [];
    if (!String(s.baslik || '').trim()) u.push('Sınav başlığı boş.');
    if (!(s.sorular || []).length) u.push('Hiç soru yok.');
    (s.sorular || []).forEach(function (q, i) {
      var n = 'Soru ' + (i + 1) + ': ';
      if (!(Number(q.puan) > 0)) u.push(n + 'puan 0.');
      if (q.tur !== 'bosluk' && !String(q.metin || '').trim()) u.push(n + 'soru metni boş.');
      if (q.tur === 'secmeli') {
        var dolu = (q.secenekler || []).filter(function (x) { return String(x).trim(); });
        if (dolu.length < 2) u.push(n + 'en az iki seçenek gerekli.');
        if ((q.secenekler || []).some(function (x) { return !String(x).trim(); })) u.push(n + 'boş seçenek var.');
        if (typeof q.dogru !== 'number' || !String((q.secenekler || [])[q.dogru] || '').trim()) u.push(n + 'doğru seçenek işaretlenmemiş.');
      }
      if (q.tur === 'dogruyanlis' && typeof q.dogru !== 'boolean') u.push(n + 'doğru cevap seçilmemiş.');
      if (q.tur === 'bosluk') {
        var b = S.boslukCevaplari(q.boslukMetni);
        if (!b.length) u.push(n + 'metinde [[boşluk]] yok.');
        if (b.some(function (k) { return !k.length; })) u.push(n + 'cevabı yazılmamış boşluk var: [[ ]].');
      }
      if (q.tur === 'eslestirme') {
        if ((q.ciftler || []).length < 2) u.push(n + 'en az iki çift gerekli.');
        if ((q.ciftler || []).some(function (p) { return !String(p.sol).trim() || !String(p.sag).trim(); })) u.push(n + 'boş eşleştirme alanı var.');
      }
      if (q.tur === 'konusma' && !(Number(q.konusmaSure) > 0)) u.push(n + 'konuşma süresi 0.');
    });
    return u;
  };

  // Rubrik metni "Akıcılık : 4" satırlarından oluşur.
  S.rubrikOku = function (metin) {
    return String(metin || '').split(/\r?\n/).map(function (satir) {
      var m = satir.match(/^\s*(.+?)\s*[:=]\s*(\d+)\s*$/);
      if (m) return { ad: m[1], max: Math.max(1, parseInt(m[2], 10)) };
      var ad = satir.trim();
      return ad ? { ad: ad, max: 4 } : null;
    }).filter(Boolean);
  };
  S.rubrikYaz = function (liste) {
    return (liste || []).map(function (r) { return r.ad + ' : ' + r.max; }).join('\n');
  };

  S.VARSAYILAN_RUBRIK = {
    konusma: [
      { ad: 'Görev / içerik', max: 4 }, { ad: 'Akıcılık', max: 4 }, { ad: 'Dilbilgisi', max: 4 },
      { ad: 'Kelime bilgisi', max: 4 }, { ad: 'Telaffuz', max: 4 }
    ],
    yazma: [
      { ad: 'Görev / içerik', max: 4 }, { ad: 'Düzen ve bağlantı', max: 4 }, { ad: 'Dilbilgisi', max: 4 },
      { ad: 'Kelime bilgisi', max: 4 }, { ad: 'Yazım', max: 4 }
    ]
  };

  S.kelimeSay = function (metin) {
    var m = String(metin || '').trim().match(/\S+/g);
    return m ? m.length : 0;
  };

  S.harf = function (i) { return String.fromCharCode(65 + i); };

  window.SinavOrtak = S;
})();
