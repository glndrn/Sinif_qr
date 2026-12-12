/* Öğrenci: QR'dan gelen grup + konu, ad, görev, test; cevaplar cihazda saklanır, JSON olarak paylaşılır. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var p = new URLSearchParams(location.search);
  var grup = parseInt(p.get('g'), 10);
  var konuId = p.get('k') || '';
  var oturum = (p.get('o') || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 12);
  var icerik = null;
  var depoAnahtari = null;
  var kayit = null; // { ad, cevaplar: {}, sonGonderim }
  var bosUyariZamani = 0;

  function hata(m) { var h = $('hata'); h.hidden = false; h.textContent = m; }

  function sorular() { return (icerik.test && icerik.test.sorular) || []; }

  function kaydet() {
    kayit.guncelleme = new Date().toISOString();
    var ok = SQ.depo.yaz(depoAnahtari, kayit);
    $('kayitDurum').textContent = ok ? 'Kaydedildi' : 'Kaydedilemedi';
    cizIlerleme();
  }

  function cevapliMi(s) {
    var v = kayit.cevaplar[s.id];
    return v != null && String(v).trim() !== '';
  }

  function cizIlerleme() {
    var t = sorular().length;
    var c = sorular().filter(cevapliMi).length;
    $('ilerlemeMetin').textContent = c + ' / ' + t + ' cevaplandı';
    $('ilerlemeCubuk').style.width = (t ? (100 * c / t) : 0) + '%';
  }

  function cizTest() {
    var form = $('testForm');
    form.textContent = '';
    $('testBaslik').textContent = (icerik.test && icerik.test.baslik) || 'Test';
    sorular().forEach(function (s, i) {
      var kutu = SQ.el('fieldset', { class: 'soru', style: 'border:0;margin:0;padding-left:0;padding-right:0' }, [
        SQ.el('legend', { class: 'soru-no', text: 'SORU ' + (i + 1), style: 'padding:0' }),
        SQ.el('div', { class: 'soru-metin', text: s.metin })
      ]);
      if (s.secenekler) {
        var grupEl = SQ.el('div', { class: 'secenekler', role: 'radiogroup' });
        Object.keys(s.secenekler).forEach(function (harf) {
          var input = SQ.el('input', { type: 'radio', name: s.id, value: harf, id: s.id + '_' + harf });
          var etiket = SQ.el('label', { class: 'secenek', for: s.id + '_' + harf }, [
            input,
            SQ.el('span', { class: 'harf', text: harf }),
            SQ.el('span', { text: s.secenekler[harf] })
          ]);
          if (kayit.cevaplar[s.id] === harf) { input.checked = true; etiket.classList.add('secili'); }
          input.addEventListener('change', function () {
            kayit.cevaplar[s.id] = harf;
            Array.prototype.forEach.call(grupEl.querySelectorAll('.secenek'), function (e) { e.classList.remove('secili'); });
            etiket.classList.add('secili');
            kaydet();
          });
          grupEl.appendChild(etiket);
        });
        kutu.appendChild(grupEl);
      } else {
        var alan = SQ.el('textarea', { rows: '3', name: s.id, 'aria-label': 'Soru ' + (i + 1) + ' cevabı', placeholder: 'Cevabını yaz' });
        alan.value = kayit.cevaplar[s.id] || '';
        alan.addEventListener('input', function () { kayit.cevaplar[s.id] = alan.value; kaydet(); });
        kutu.appendChild(alan);
      }
      form.appendChild(kutu);
    });
  }

  function cevapNesnesi() {
    var cevaplar = {};
    sorular().forEach(function (s) {
      var v = kayit.cevaplar[s.id];
      cevaplar[s.id] = (v == null || String(v).trim() === '') ? null : v;
    });
    return {
      tur: 'ogrenci-cevap',
      surum: 1,
      oturum: oturum || null,
      grup: grup,
      konu: konuId || null,
      ad: (kayit.ad || '').trim(),
      cevaplar: cevaplar,
      olusturma: new Date().toISOString()
    };
  }

  function hazirla() {
    var ad = (kayit.ad || '').trim();
    if (!ad) {
      alert('Önce adını yaz.');
      $('ad').focus();
      return null;
    }
    var bos = sorular().filter(function (s) { return !cevapliMi(s); }).length;
    // confirm() iOS'ta paylaşım iznini bozabildiği için iki dokunuşlu uyarı.
    if (bos && Date.now() - bosUyariZamani > 10000) {
      bosUyariZamani = Date.now();
      $('sonGonderim').textContent = bos + ' SORU BOŞ. YİNE DE GÖNDERMEK İÇİN TEKRAR DOKUN.';
      return null;
    }
    bosUyariZamani = 0;
    var nesne = cevapNesnesi();
    return {
      ad: 'cevap_g' + grup + '_' + SQ.slug(ad) + '.json',
      metin: JSON.stringify(nesne, null, 2)
    };
  }

  function gonderildi(yol) {
    kayit.sonGonderim = new Date().toISOString();
    kaydet();
    cizSonGonderim(yol);
  }

  function cizSonGonderim(yol) {
    if (!kayit.sonGonderim) { $('sonGonderim').textContent = ''; return; }
    var t = new Date(kayit.sonGonderim);
    $('sonGonderim').textContent = 'SON: ' + SQ.ikiHane(t.getHours()) + ':' + SQ.ikiHane(t.getMinutes()) + (yol ? ' · ' + yol : '');
  }

  function baglaDugmeler() {
    $('ad').value = kayit.ad || '';
    $('ad').addEventListener('input', function () { kayit.ad = $('ad').value; kaydet(); });

    $('paylasBtn').addEventListener('click', function () {
      var d = hazirla();
      if (!d) return;
      SQ.paylas(d.ad, d.metin, 'application/json', 'Cevaplar · Grup ' + grup).then(function (ok) {
        if (ok) { gonderildi('paylaşıldı'); return; }
        // Paylaşım yoksa indir.
        SQ.indir(d.ad, d.metin, 'application/json');
        gonderildi('indirildi');
      }).catch(function (e) {
        if (e && e.name === 'AbortError') return; // kullanıcı vazgeçti
        SQ.indir(d.ad, d.metin, 'application/json');
        gonderildi('indirildi');
      });
    });
    $('indirBtn').addEventListener('click', function () {
      var d = hazirla();
      if (!d) return;
      SQ.indir(d.ad, d.metin, 'application/json');
      gonderildi('indirildi');
    });
    $('kopyalaBtn').addEventListener('click', function () {
      var d = hazirla();
      if (!d) return;
      SQ.kopyala(d.metin).then(function () {
        gonderildi('kopyalandı');
        alert('Cevap metni kopyalandı. Öğretmenine yapıştırıp gönderebilirsin.');
      }).catch(function () { alert('Kopyalanamadı. İndir düğmesini dene.'); });
    });
    $('temizleBtn').addEventListener('click', function () {
      if (!confirm('Ad ve tüm cevaplar bu cihazdan silinsin mi?')) return;
      SQ.depo.sil(depoAnahtari);
      kayit = { ad: '', cevaplar: {} };
      $('ad').value = '';
      cizTest();
      kaydet();
      cizSonGonderim();
      window.scrollTo(0, 0);
    });
  }

  function basla() {
    var konu = SQ.konuBul(icerik, konuId);
    if (konu && !konuId) konuId = konu.id;
    depoAnahtari = 'sinifqr:ogrenci:v1:' + (oturum || 'yok') + ':' + grup;
    var eski = SQ.depo.oku(depoAnahtari);
    kayit = eski && eski.cevaplar ? eski : { ad: '', cevaplar: {} };
    if (eski && (eski.ad || Object.keys(eski.cevaplar || {}).length)) $('geriYuklendi').hidden = false;
    if (!SQ.depo.calisiyor()) $('depoUyari').hidden = false;

    $('grupRozet').hidden = false;
    $('grupRozet').textContent = 'Grup ' + grup + (oturum ? ' · ' + oturum : '');
    document.title = 'Grup ' + grup + ' · Sınıf QR';

    $('konuBaslik').textContent = konu ? konu.baslik : '—';
    $('konuAciklama').textContent = konu ? (konu.aciklama || '') : '';
    var gorev = SQ.grupGorevi(konu, grup);
    $('gorevBaslik').textContent = gorev ? gorev.baslik : '';
    $('gorevMetin').textContent = gorev ? gorev.metin : 'Bu grup için görev tanımlı değil.';

    $('icerikAlan').hidden = false;
    $('durumCubugu').hidden = false;
    cizTest();
    baglaDugmeler();
    cizIlerleme();
    cizSonGonderim();
    $('kayitDurum').textContent = 'Kaydedildi';
  }

  function grupSec() {
    var panel = $('grupSecPanel');
    panel.hidden = false;
    var kap = $('grupDugmeleri');
    for (var g = 1; g <= 8; g++) {
      (function (n) {
        var b = SQ.el('button', { type: 'button', text: 'Grup ' + n });
        b.addEventListener('click', function () {
          grup = n;
          p.set('g', String(n));
          history.replaceState(null, '', location.pathname + '?' + p.toString());
          panel.hidden = true;
          basla();
        });
        kap.appendChild(b);
      })(g);
    }
  }

  SQ.icerikYukle().then(function (i) {
    icerik = i;
    if (!(grup >= 1 && grup <= 99)) grupSec();
    else basla();
  }).catch(function (e) {
    hata('İçerik yüklenemedi: ' + e.message + '. İnternet bağlantını kontrol edip sayfayı yenile.');
  });
})();
