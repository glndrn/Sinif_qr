/* Sınav oluşturucu: taslaklar localStorage'da. Çıktılar:
   - Öğrenci HTML'i (tek dosya, anahtarsız, internetsiz çalışır)
   - Anahtar JSON'u (tam tanım; değerlendirme sayfası bunu okur, oluşturucu yeniden açar) */
(function () {
  'use strict';

  var S = window.SinavOrtak;
  var h = S.h;
  function $(id) { return document.getElementById(id); }

  var SON_ANAHTARI = 'sinavlab:son:v1';
  var taslaklar = SQ.depo.oku(S.TASLAK_ANAHTARI) || {};
  var sinav = null;
  var zamanlayici = null;

  // ---------- model ----------
  function yeniSinav() {
    var simdi = new Date().toISOString();
    return {
      tur: 'sinav-tanimi', surum: 1, id: S.id('s'),
      baslik: '', aciklama: '', dil: 'de', arayuz: 'tr', sure: 40,
      gonder: SQ.depo.oku('sinavlab:gonder:v1') || '',
      yenidenKod: SQ.depo.oku('sinavlab:yeniden:v1') || '',
      karistirSoru: false, karistirSecenek: true, buyukKucuk: false, esnekYazim: false,
      alanlar: { no: true, sinif: true },
      rubrik: JSON.parse(JSON.stringify(S.VARSAYILAN_RUBRIK)),
      sorular: [], olusturma: simdi, guncelleme: simdi
    };
  }

  function yeniSoru(tur) {
    var q = { id: S.id('q'), tur: tur, metin: '', puan: 1 };
    if (tur === 'secmeli') { q.secenekler = ['', '', '', '']; q.dogru = 0; q.puan = 2; }
    if (tur === 'dogruyanlis') { q.dogru = true; }
    if (tur === 'bosluk') { q.boslukMetni = ''; q.puan = 3; }
    if (tur === 'eslestirme') { q.ciftler = [{ sol: '', sag: '' }, { sol: '', sag: '' }, { sol: '', sag: '' }]; q.celdirici = []; q.puan = 4; }
    if (tur === 'kisa') { q.kabul = []; q.puan = 2; }
    if (tur === 'uzun') { q.minKelime = 50; q.maxKelime = 0; q.puan = 10; }
    if (tur === 'konusma') { q.hazirlik = 30; q.konusmaSure = 60; q.kayit = true; q.hak = 1; q.puan = 10; }
    return q;
  }

  function mesaj(m, hataMi) {
    var e = $('mesaj');
    if (!m) { e.hidden = true; e.textContent = ''; return; }
    e.hidden = false;
    e.classList.toggle('hata', !!hataMi);
    e.textContent = '';
    if (Array.isArray(m)) {
      e.appendChild(h('b', { text: m[0] }));
      e.appendChild(h('ul', { style: 'margin:6px 0 0;padding-left:20px' }, m.slice(1).map(function (x) { return h('li', { text: x }); })));
    } else e.textContent = m;
  }

  function bosMu(s) { return !String(s.baslik || '').trim() && !(s.sorular || []).length; }

  function kaydet() {
    sinav.guncelleme = new Date().toISOString();
    // Hiç dokunulmamış yeni sınav listeyi kirletmesin.
    if (bosMu(sinav)) delete taslaklar[sinav.id];
    else taslaklar[sinav.id] = sinav;
    if (!SQ.depo.yaz(S.TASLAK_ANAHTARI, taslaklar)) {
      mesaj('Taslak tarayıcıya kaydedilemedi (büyük resim/ses dosyaları yer kaplıyor olabilir). "Anahtar JSON indir" ile yedek al.', true);
    }
    SQ.depo.yaz(SON_ANAHTARI, sinav.id);
    taslakListesiCiz();
  }
  function degisti() {
    ozetCiz();
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(kaydet, 300);
  }

  // ---------- sınav seçimi ----------
  function taslakListesiCiz() {
    var sel = $('taslakSec');
    sel.textContent = '';
    Object.keys(taslaklar).map(function (k) { return taslaklar[k]; })
      .sort(function (a, b) { return (b.guncelleme || '').localeCompare(a.guncelleme || ''); })
      .forEach(function (t) {
        sel.appendChild(h('option', {
          value: t.id,
          text: (t.baslik || '(başlıksız)') + ' · ' + (S.DILLER[t.dil] || '') + ' · ' + (t.sorular || []).length + ' soru'
        }));
      });
    if (sinav) sel.value = sinav.id;
  }

  function ac(s) {
    sinav = s;
    if (!sinav.rubrik) sinav.rubrik = JSON.parse(JSON.stringify(S.VARSAYILAN_RUBRIK));
    if (!sinav.alanlar) sinav.alanlar = { no: true, sinif: true };
    taslaklar[sinav.id] = sinav;
    kaydet();
    ayarlariDoldur();
    sorulariCiz();
  }

  // ---------- ayarlar ----------
  var ALANLAR = ['baslik', 'aciklama', 'dil', 'arayuz', 'gonder', 'yenidenKod'];
  var ONAYLAR = ['karistirSoru', 'karistirSecenek', 'buyukKucuk', 'esnekYazim'];

  function ayarlariDoldur() {
    ALANLAR.forEach(function (k) { $(k).value = sinav[k] || ''; });
    $('sure').value = sinav.sure || 0;
    ONAYLAR.forEach(function (k) { $(k).checked = !!sinav[k]; });
    $('alanNo').checked = !!sinav.alanlar.no;
    $('alanSinif').checked = !!sinav.alanlar.sinif;
    $('rubrikKonusma').value = S.rubrikYaz(sinav.rubrik.konusma);
    $('rubrikYazma').value = S.rubrikYaz(sinav.rubrik.yazma);
  }

  function ayarlariBagla() {
    ALANLAR.forEach(function (k) {
      $(k).addEventListener(k === 'dil' || k === 'arayuz' ? 'change' : 'input', function () { sinav[k] = $(k).value; degisti(); });
    });
    $('dil').addEventListener('change', function () {
      // Almanca seçilince esnek yazım önerisi; arayüz dilini değiştirmez.
      if (sinav.dil === 'tr') { sinav.esnekYazim = false; $('esnekYazim').checked = false; }
    });
    $('gonder').addEventListener('change', function () {
      var v = $('gonder').value.trim();
      if (v && !/^https:\/\/script\.google(usercontent)?\.com\/\S+$/.test(v)) mesaj('Gönderim adresi bir Google Apps Script web uygulaması adresi gibi görünmüyor (https://script.google.com/macros/s/…/exec).', true);
      if (v) SQ.depo.yaz('sinavlab:gonder:v1', v); // yeni sınavlar için hatırla
    });
    $('yenidenKod').addEventListener('change', function () {
      var v = $('yenidenKod').value.trim();
      if (v && !S.kodGecerli(v)) { mesaj('Yeniden başlatma kodu 4–8 rakam olmalı; bu haliyle kullanılmayacak.', true); return; }
      if (v) SQ.depo.yaz('sinavlab:yeniden:v1', v);
    });
    $('sure').addEventListener('input', function () { sinav.sure = Math.max(0, parseInt($('sure').value, 10) || 0); degisti(); });
    ONAYLAR.forEach(function (k) { $(k).addEventListener('change', function () { sinav[k] = $(k).checked; degisti(); }); });
    $('alanNo').addEventListener('change', function () { sinav.alanlar.no = $('alanNo').checked; degisti(); });
    $('alanSinif').addEventListener('change', function () { sinav.alanlar.sinif = $('alanSinif').checked; degisti(); });
    [['rubrikKonusma', 'konusma'], ['rubrikYazma', 'yazma']].forEach(function (p) {
      $(p[0]).addEventListener('change', function () {
        var r = S.rubrikOku($(p[0]).value);
        sinav.rubrik[p[1]] = r.length ? r : JSON.parse(JSON.stringify(S.VARSAYILAN_RUBRIK[p[1]]));
        $(p[0]).value = S.rubrikYaz(sinav.rubrik[p[1]]);
        degisti();
      });
    });
  }

  // ---------- soru kartları ----------
  function alan(etiket, girdi, yardim) {
    return h('label', { class: 'alan' }, [h('span', { class: 'etiket', text: etiket }), girdi, yardim ? h('span', { class: 'yardim', style: 'display:block;margin:4px 0 0', text: yardim }) : null]);
  }
  function metinGir(q, k, oz) {
    var i = h('input', Object.assign({ type: 'text', value: q[k] || '' }, oz || {}));
    i.addEventListener('input', function () { q[k] = i.value; degisti(); });
    return i;
  }
  function uzunGir(q, k, satir, oz) {
    var t = h('textarea', Object.assign({ rows: String(satir || 2) }, oz || {}));
    t.value = q[k] || '';
    t.addEventListener('input', function () { q[k] = t.value; degisti(); });
    return t;
  }
  function sayiGir(q, k, oz) {
    var i = h('input', Object.assign({ type: 'number', min: '0', value: q[k] == null ? '' : String(q[k]) }, oz || {}));
    i.addEventListener('input', function () { q[k] = i.value === '' ? 0 : Number(i.value); degisti(); });
    return i;
  }
  function satirListesi(q, k, satir, oz) {
    var t = h('textarea', Object.assign({ rows: String(satir || 3) }, oz || {}));
    t.value = (q[k] || []).join('\n');
    t.addEventListener('input', function () {
      q[k] = t.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      degisti();
    });
    return t;
  }
  function arac(metin, baslik, kapali, fn) {
    return h('button', { type: 'button', class: 'arac', text: metin, title: baslik, 'aria-label': baslik, disabled: !!kapali, onclick: fn });
  }

  function secmeliCiz(q, govde) {
    var kap = h('div');
    function ciz() {
      kap.textContent = '';
      q.secenekler.forEach(function (s, j) {
        var r = h('input', { type: 'radio', name: 'd_' + q.id, checked: q.dogru === j, 'aria-label': S.harf(j) + ' doğru cevap' });
        r.addEventListener('change', function () { q.dogru = j; degisti(); });
        var t = h('input', { type: 'text', value: s, placeholder: 'Seçenek ' + S.harf(j) });
        t.addEventListener('input', function () { q.secenekler[j] = t.value; degisti(); });
        kap.appendChild(h('div', { class: 'secenek-satir' }, [
          h('label', { class: 'dogru-isaret', title: 'Doğru cevap' }, [r, h('span', { class: 'harf', text: S.harf(j) })]),
          t,
          arac('✕', 'Seçeneği sil', q.secenekler.length <= 2, function () {
            q.secenekler.splice(j, 1);
            if (q.dogru === j) q.dogru = 0; else if (q.dogru > j) q.dogru--;
            degisti(); ciz();
          })
        ]));
      });
      kap.appendChild(h('button', { type: 'button', class: 'kucuk-btn', text: '+ Seçenek', disabled: q.secenekler.length >= 8, onclick: function () { q.secenekler.push(''); degisti(); ciz(); } }));
    }
    ciz();
    govde.appendChild(h('span', { class: 'etiket', text: 'Seçenekler · doğru olanın yuvarlağını işaretle' }));
    govde.appendChild(kap);
  }

  function dogruYanlisCiz(q, govde) {
    var kap = h('div', { class: 'satir' });
    [[true, 'Doğru'], [false, 'Yanlış']].forEach(function (p) {
      var r = h('input', { type: 'radio', name: 'dy_' + q.id, checked: q.dogru === p[0] });
      r.addEventListener('change', function () { q.dogru = p[0]; degisti(); });
      kap.appendChild(h('label', { class: 'secim' }, [r, 'Cevap: ' + p[1]]));
    });
    govde.appendChild(kap);
  }

  function boslukCiz(q, govde) {
    var onizleme = h('p', { class: 'yardim', style: 'margin:4px 0 12px' });
    function guncelle() {
      var b = S.boslukCevaplari(q.boslukMetni);
      onizleme.textContent = b.length
        ? b.length + ' boşluk: ' + b.map(function (k, i) { return (i + 1) + ') ' + (k.join(' / ') || '⚠ cevap yok'); }).join('   ')
        : 'Henüz boşluk yok.';
    }
    var t = uzunGir(q, 'boslukMetni', 4, { placeholder: 'Ich [[komme]] aus der Türkei. Wir [[wohnen|leben]] in Izmir.', spellcheck: 'false' });
    t.addEventListener('input', guncelle);
    govde.appendChild(alan('Metin', t));
    govde.appendChild(h('p', { class: 'yardim' }, ['Boşlukları ', h('code', { text: '[[cevap]]' }), ' şeklinde yaz. Birden çok doğru için: ', h('code', { text: '[[komme|komm]]' }), '. Puan, doğru boşluk oranına göre verilir.']));
    govde.appendChild(onizleme);
    guncelle();
  }

  function eslestirmeCiz(q, govde) {
    var kap = h('div');
    function ciz() {
      kap.textContent = '';
      q.ciftler.forEach(function (p, j) {
        var sol = h('input', { type: 'text', value: p.sol, placeholder: 'Sol ' + (j + 1) + ' (örn. der Apfel)', 'aria-label': 'Sol ' + (j + 1) });
        var sag = h('input', { type: 'text', value: p.sag, placeholder: 'Eşi (örn. elma)', 'aria-label': 'Sağ ' + (j + 1) });
        sol.addEventListener('input', function () { p.sol = sol.value; degisti(); });
        sag.addEventListener('input', function () { p.sag = sag.value; degisti(); });
        kap.appendChild(h('div', { class: 'cift-satir' }, [sol, sag,
          arac('✕', 'Çifti sil', q.ciftler.length <= 2, function () { q.ciftler.splice(j, 1); degisti(); ciz(); })]));
      });
      kap.appendChild(h('button', { type: 'button', class: 'kucuk-btn', text: '+ Çift', disabled: q.ciftler.length >= 15, onclick: function () { q.ciftler.push({ sol: '', sag: '' }); degisti(); ciz(); } }));
    }
    ciz();
    govde.appendChild(h('span', { class: 'etiket', text: 'Çiftler · öğrenci sağ tarafı karışık bir listeden seçer' }));
    govde.appendChild(kap);
    govde.appendChild(h('div', { style: 'margin-top:12px' }, [alan('Fazladan seçenekler (çeldirici, her satıra bir, isteğe bağlı)', satirListesi(q, 'celdirici', 2))]));
  }

  function kartCiz(q, i) {
    var n = sinav.sorular.length;
    var govde = h('div', { class: 'kart-govde' });
    var kart = h('article', { class: 'soru-kart', id: 'kart_' + q.id }, [
      h('div', { class: 'kart-ust' }, [
        h('b', { class: 'mono', text: 'S' + (i + 1) + ' · ' + S.turAdi(q.tur) }),
        h('div', { class: 'kart-arac' }, [
          arac('↑', 'Yukarı taşı', i === 0, function () { tasi(i, -1); }),
          arac('↓', 'Aşağı taşı', i === n - 1, function () { tasi(i, 1); }),
          arac('⧉', 'Çoğalt', false, function () { cogalt(i); }),
          arac('✕', 'Soruyu sil', false, function () { sil(i); })
        ])
      ]),
      govde
    ]);

    var metinEtiketi = { bosluk: 'Yönerge (isteğe bağlı)', konusma: 'Konuşma görevi', uzun: 'Yazma görevi' }[q.tur] || 'Soru metni';
    var ipucu = { secmeli: 'She ___ to school every day.', dogruyanlis: 'Berlin ist die Hauptstadt von Deutschland.', bosluk: 'Ergänze die Verben.', eslestirme: 'Ordne zu. / Match the words.', kisa: 'Was ist das Gegenteil von „groß“?', uzun: 'Schreib eine E-Mail an deinen Freund (50–70 Wörter).', konusma: 'Stell dich vor: Name, Alter, Wohnort, Hobbys.' }[q.tur];
    govde.appendChild(alan(metinEtiketi, uzunGir(q, 'metin', q.tur === 'uzun' || q.tur === 'konusma' ? 3 : 2, { placeholder: ipucu })));

    if (q.tur === 'secmeli') secmeliCiz(q, govde);
    if (q.tur === 'dogruyanlis') dogruYanlisCiz(q, govde);
    if (q.tur === 'bosluk') boslukCiz(q, govde);
    if (q.tur === 'eslestirme') eslestirmeCiz(q, govde);
    if (q.tur === 'kisa') {
      govde.appendChild(alan('Kabul edilen cevaplar (her satıra bir)', satirListesi(q, 'kabul', 3, { spellcheck: 'false' }),
        'Boş bırakırsan cevabı değerlendirme sayfasında elle puanlarsın.'));
    }
    if (q.tur === 'uzun') {
      govde.appendChild(h('div', { class: 'ayar-izgara' }, [
        alan('En az kelime (0 = yok)', sayiGir(q, 'minKelime', { step: '1' })),
        alan('En fazla kelime (0 = yok)', sayiGir(q, 'maxKelime', { step: '1' }))
      ]));
      govde.appendChild(h('p', { class: 'yardim', text: 'Yazma rubriğiyle elle puanlanır.' }));
    }
    if (q.tur === 'konusma') {
      var kayit = h('input', { type: 'checkbox', checked: q.kayit !== false });
      kayit.addEventListener('change', function () { q.kayit = kayit.checked; degisti(); });
      govde.appendChild(h('div', { class: 'ayar-izgara' }, [
        alan('Hazırlık süresi (sn)', sayiGir(q, 'hazirlik', { step: '5' })),
        alan('Konuşma süresi (sn)', sayiGir(q, 'konusmaSure', { step: '5', min: '5' })),
        alan('Kayıt hakkı', sayiGir(q, 'hak', { step: '1', min: '1' }))
      ]));
      govde.appendChild(h('label', { class: 'secim' }, [kayit, 'Öğrencinin sesini kaydet (mikrofon izni ister; ses cevap dosyasına eklenir)']));
      govde.appendChild(h('p', { class: 'yardim', style: 'margin-top:4px', text: 'Konuşma rubriğiyle elle puanlanır. Kayıt kapalıysa öğrenci canlı konuşur, sen puanı değerlendirme sayfasına girersin.' }));
    }

    govde.appendChild(h('div', { class: 'ayar-izgara', style: 'margin-top:8px' }, [
      alan('Puan', sayiGir(q, 'puan', { step: '0.5' })),
      medyaAlan(q)
    ]));
    return kart;
  }

  function medyaAlan(q) {
    var kap = h('div', { class: 'alan' }, [h('span', { class: 'etiket', text: 'Resim / ses (dinleme) · isteğe bağlı' })]);
    if (q.medya) {
      var on = h('div', { class: 'medya-onizleme' });
      if (/^image\//.test(q.medya.tur)) on.appendChild(h('img', { src: q.medya.veri, alt: q.medya.ad || '' }));
      else on.appendChild(h('audio', { controls: true, src: q.medya.veri, preload: 'metadata' }));
      kap.appendChild(on);
      kap.appendChild(h('div', { class: 'satir', style: 'margin-top:6px' }, [
        h('span', { class: 'mono kucuk soluk', text: (q.medya.ad || '') + ' · ' + Math.round(q.medya.veri.length * 0.75 / 1024) + ' KB' }),
        h('button', { type: 'button', class: 'kucuk-btn', text: 'Kaldır', onclick: function () { delete q.medya; degisti(); sorulariCiz(); } })
      ]));
      return kap;
    }
    var inp = h('input', { type: 'file', accept: 'image/*,audio/*', 'aria-label': 'Resim veya ses dosyası ekle' });
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      if (!/^(image|audio)\//.test(f.type)) { alert('Yalnızca resim veya ses dosyası eklenebilir.'); return; }
      if (f.size > 3 * 1024 * 1024 && !confirm('Dosya ' + Math.round(f.size / 1024 / 1024) + ' MB. Sınav dosyası büyür ve taslak tarayıcıya sığmayabilir. Yine de eklensin mi?')) return;
      var fr = new FileReader();
      fr.onload = function () { q.medya = { ad: f.name, tur: f.type, veri: String(fr.result) }; degisti(); sorulariCiz(); };
      fr.readAsDataURL(f);
    });
    kap.appendChild(h('label', { class: 'dosya-sec' }, [inp, h('span', { class: 'btn kucuk-btn', text: 'Dosya ekle' })]));
    return kap;
  }

  function sorulariCiz() {
    var liste = $('soruListe');
    liste.textContent = '';
    if (!sinav.sorular.length) liste.appendChild(h('p', { class: 'soluk kucuk', text: 'Henüz soru yok. Aşağıdan bir tür seçerek ekle.' }));
    sinav.sorular.forEach(function (q, i) { liste.appendChild(kartCiz(q, i)); });
    ozetCiz();
  }

  function ozetCiz() {
    var elle = sinav.sorular.filter(function (q) { return q.tur === 'uzun' || q.tur === 'konusma' || (q.tur === 'kisa' && !(q.kabul || []).length); }).length;
    $('toplamBilgi').textContent = sinav.sorular.length + ' SORU · ' + String(S.maxPuan(sinav)).replace('.', ',') + ' PUAN' + (elle ? ' · ' + elle + ' ELLE' : '');
  }

  function tasi(i, yon) {
    var a = sinav.sorular;
    var t = a[i]; a[i] = a[i + yon]; a[i + yon] = t;
    degisti(); sorulariCiz();
    var k = $('kart_' + t.id);
    if (k) k.scrollIntoView({ block: 'nearest' });
  }
  function cogalt(i) {
    var kopya = JSON.parse(JSON.stringify(sinav.sorular[i]));
    kopya.id = S.id('q');
    sinav.sorular.splice(i + 1, 0, kopya);
    degisti(); sorulariCiz();
  }
  function sil(i) {
    if (!confirm('Soru ' + (i + 1) + ' silinsin mi?')) return;
    sinav.sorular.splice(i, 1);
    degisti(); sorulariCiz();
  }
  function ekle(tur) {
    var q = yeniSoru(tur);
    sinav.sorular.push(q);
    degisti(); sorulariCiz();
    var k = $('kart_' + q.id);
    if (k) { k.scrollIntoView({ behavior: 'smooth', block: 'center' }); var t = k.querySelector('textarea'); if (t) t.focus({ preventScroll: true }); }
  }

  // ---------- çıktı ----------
  function kacis(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function ogrenciHtml(kopya) {
    var veri = JSON.stringify(kopya).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return '<!DOCTYPE html>\n<html lang="' + kacis(kopya.arayuz) + '">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
      '<meta name="robots" content="noindex">\n<title>' + kacis(kopya.baslik || 'Sınav') + '</title>\n</head>\n<body>\n' +
      '<noscript>Bu sınav için JavaScript gerekli. / This exam needs JavaScript. / Für diese Prüfung wird JavaScript benötigt.</noscript>\n' +
      '<script>\n(' + window.SinavMotor.toString() + ')(' + veri + ');\n</' + 'script>\n</body>\n</html>\n';
  }

  function kontrol() {
    var u = S.dogrula(sinav);
    if (!u.length) { mesaj(''); return true; }
    mesaj(['Eksikler var:'].concat(u), true);
    return confirm(u.length + ' eksik bulundu (sayfanın üstünde listelendi). Yine de devam edilsin mi?');
  }

  function dosyaKoku() { return 'sinav_' + SQ.slug(sinav.baslik || 'sinav'); }

  $('htmlBtn').addEventListener('click', function () {
    if (!kontrol()) return;
    SQ.indir(dosyaKoku() + '.html', ogrenciHtml(S.ogrenciKopyasi(sinav)), 'text/html;charset=utf-8');
    mesaj('Öğrenci dosyası indirildi. Doğru cevaplar bu dosyada yok. Değerlendirme için "Anahtar JSON" dosyasını da indirip sakla.');
  });
  $('anahtarBtn').addEventListener('click', function () {
    kaydet();
    SQ.indir(dosyaKoku() + '_anahtar.json', JSON.stringify(sinav, null, 2), 'application/json');
  });
  $('onizleBtn').addEventListener('click', function () {
    var kopya = S.ogrenciKopyasi(sinav);
    kopya.id = 'onizleme-' + S.id(); // her önizleme temiz başlasın
    kopya.baslik = (kopya.baslik || 'Sınav') + ' (önizleme)';
    var url = URL.createObjectURL(new Blob([ogrenciHtml(kopya)], { type: 'text/html' }));
    var w = window.open(url, '_blank');
    if (!w) mesaj('Önizleme penceresi engellendi. Tarayıcıda açılır pencerelere izin ver.', true);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });

  // ---------- sınav yönetimi ----------
  $('taslakSec').addEventListener('change', function () {
    var t = taslaklar[$('taslakSec').value];
    if (t) { mesaj(''); ac(t); }
  });
  $('yeniBtn').addEventListener('click', function () { mesaj(''); ac(yeniSinav()); $('baslik').focus(); });
  $('silBtn').addEventListener('click', function () {
    if (!confirm('"' + (sinav.baslik || 'başlıksız') + '" bu tarayıcıdan silinsin mi? Anahtar JSON yedeğin yoksa geri gelmez.')) return;
    delete taslaklar[sinav.id];
    SQ.depo.yaz(S.TASLAK_ANAHTARI, taslaklar);
    var kalan = Object.keys(taslaklar);
    ac(kalan.length ? taslaklar[kalan[0]] : yeniSinav());
  });
  $('acDosya').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    SQ.dosyaOku(f).then(function (metin) {
      var o;
      try { o = JSON.parse(metin.replace(/^﻿/, '')); } catch (x) { mesaj('Dosya JSON değil.', true); return; }
      if (!o || o.tur !== 'sinav-tanimi' || !Array.isArray(o.sorular)) { mesaj('Bu bir sınav anahtar dosyası değil (tur: sinav-tanimi bekleniyor).', true); return; }
      if (taslaklar[o.id] && !confirm('Bu sınavın bir taslağı zaten var. Dosyadaki sürüm onun yerine geçsin mi?')) return;
      mesaj('"' + (o.baslik || 'başlıksız') + '" açıldı.');
      ac(o);
    }).finally(function () { e.target.value = ''; });
  });
  $('ornekDe').addEventListener('click', function () { ac(ornek('de')); mesaj('Almanca örnek sınav oluşturuldu. İstediğin gibi düzenleyebilirsin.'); });
  $('ornekEn').addEventListener('click', function () { ac(ornek('en')); mesaj('İngilizce örnek sınav oluşturuldu. İstediğin gibi düzenleyebilirsin.'); });

  // ---------- QR ----------
  $('qrAdres').addEventListener('input', function () {
    var adres = $('qrAdres').value.trim();
    var kutu = $('qrKutu');
    if (!/^https?:\/\/\S+$/.test(adres) || typeof qrcode !== 'function') { kutu.hidden = true; return; }
    var qr = qrcode(0, 'M');
    qr.addData(adres);
    qr.make();
    kutu.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: 'Sınav QR kodu' });
    kutu.hidden = false;
  });

  // ---------- örnekler ----------
  function ornek(dil) {
    var s = yeniSinav();
    function q(tur, ek) { return Object.assign(yeniSoru(tur), ek); }
    if (dil === 'de') {
      Object.assign(s, {
        baslik: 'Deutsch A1 · Kurztest', dil: 'de', arayuz: 'tr', sure: 30, esnekYazim: true,
        aciklama: 'Bütün soruları cevapla. Konuşma sorusunda mikrofon izni ver.'
      });
      s.sorular = [
        q('secmeli', { metin: 'Ich ___ Anna.', secenekler: ['heiße', 'heißt', 'heißen', 'heiß'], dogru: 0 }),
        q('secmeli', { metin: 'Woher ___ du?', secenekler: ['komme', 'kommst', 'kommt', 'kommen'], dogru: 1 }),
        q('dogruyanlis', { metin: 'Berlin ist die Hauptstadt von Deutschland.', dogru: true }),
        q('bosluk', { metin: 'Ergänze die Verben.', boslukMetni: 'Ich [[komme]] aus der Türkei. Wir [[wohnen|leben]] in Izmir. Mein Bruder [[spielt]] gern Fußball.' }),
        q('eslestirme', { metin: 'Ordne zu.', ciftler: [{ sol: 'der Apfel', sag: 'elma' }, { sol: 'das Buch', sag: 'kitap' }, { sol: 'die Schule', sag: 'okul' }, { sol: 'der Hund', sag: 'köpek' }], celdirici: ['kedi'] }),
        q('kisa', { metin: 'Was ist das Gegenteil von „groß“?', kabul: ['klein'] }),
        q('uzun', { metin: 'Schreib über deine Familie (40–60 Wörter).', minKelime: 40, maxKelime: 60 }),
        q('konusma', { metin: 'Stell dich vor: Name, Alter, Wohnort, Hobbys.', hazirlik: 30, konusmaSure: 60 })
      ];
    } else {
      Object.assign(s, {
        baslik: 'English A2 · Quiz', dil: 'en', arayuz: 'en', sure: 35, esnekYazim: false,
        aciklama: 'Answer all questions. Allow microphone access for the speaking task.'
      });
      s.sorular = [
        q('secmeli', { metin: 'She ___ to school every day.', secenekler: ['goes', 'go', 'going', 'gone'], dogru: 0 }),
        q('secmeli', { metin: 'I have lived here ___ 2019.', secenekler: ['for', 'since', 'ago', 'from'], dogru: 1 }),
        q('dogruyanlis', { metin: '"Children" is the plural of "child".', dogru: true }),
        q('bosluk', { metin: 'Complete with the past simple.', boslukMetni: 'Yesterday I [[went]] to the park. We [[played]] football and [[had|ate]] lunch together.' }),
        q('eslestirme', { metin: 'Match the adjectives.', ciftler: [{ sol: 'happy', sag: 'mutlu' }, { sol: 'tired', sag: 'yorgun' }, { sol: 'angry', sag: 'kızgın' }, { sol: 'hungry', sag: 'aç' }], celdirici: ['üzgün'] }),
        q('kisa', { metin: 'Write the opposite of "expensive".', kabul: ['cheap', 'inexpensive'] }),
        q('uzun', { metin: 'Describe your last holiday (60–80 words).', minKelime: 60, maxKelime: 80 }),
        q('konusma', { metin: 'Talk about your favourite film. What is it about and why do you like it?', hazirlik: 30, konusmaSure: 90 })
      ];
    }
    return s;
  }

  // ---------- başlat ----------
  var ekle_kap = $('ekleDugmeleri');
  S.TURLER.forEach(function (t) {
    ekle_kap.appendChild(h('button', { type: 'button', text: '+ ' + t.ad, onclick: function () { ekle(t.id); } }));
  });
  ayarlariBagla();

  if (!SQ.depo.calisiyor()) mesaj('Bu tarayıcı kayıt yapmaya izin vermiyor (gizli mod?). Sayfayı kapatmadan önce Anahtar JSON indir.', true);
  Object.keys(taslaklar).forEach(function (k) { if (bosMu(taslaklar[k])) delete taslaklar[k]; });
  var son = SQ.depo.oku(SON_ANAHTARI);
  var ilk = taslaklar[son] || taslaklar[Object.keys(taslaklar)[0]];
  ac(ilk || yeniSinav());
})();
