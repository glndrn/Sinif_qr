/* Değerlendirme: sınav anahtarı + öğrenci cevap JSON'ları → otomatik puan, elle puan (rubrik), CSV.
   Hiçbir veri ağa gönderilmez. Elle puanlar localStorage'da sınav kimliğiyle saklanır. */
(function () {
  'use strict';

  var S = window.SinavOrtak;
  var h = S.h;
  function $(id) { return document.getElementById(id); }

  var sinav = null;
  var cevaplar = {}; // sinavId|kimlik → cevap nesnesi (+ _dosya)
  var elle = {};     // kimlik → soruId → { puan?, rubrik?: [], not? }
  var secili = null;

  var DURUM_AD = { dogru: 'Doğru', yanlis: 'Yanlış', kismi: 'Kısmi', bos: 'Boş', elle: 'Puan bekliyor', 'elle-puanli': 'Elle puanlandı' };

  function mesaj(m, hataMi) {
    var e = $('mesaj');
    if (!m) { e.hidden = true; return; }
    e.hidden = false;
    e.classList.toggle('hata', !!hataMi);
    e.textContent = m;
  }
  function yuvarla(n) { return Math.round(n * 100) / 100; }
  function tr(n) { return String(yuvarla(n)).replace('.', ','); }

  function kimlik(o) {
    var og = o.ogrenci || {};
    return S.normal(og.ad || '(adsız)', { dil: 'tr' }) + '|' + S.normal(og.no || '', {});
  }
  function elleAnahtari() { return 'sinavlab:elle:v1:' + sinav.id; }
  function elleKaydet() {
    if (!SQ.depo.yaz(elleAnahtari(), elle)) mesaj('Elle puanlar tarayıcıya kaydedilemedi. "Değerlendirme yedeği indir" ile yedek al.', true);
  }

  // Seçili sınava ait cevaplar: kimlik → nesne
  function uygunlar() {
    var l = {};
    if (!sinav) return l;
    Object.keys(cevaplar).forEach(function (k) {
      var o = cevaplar[k];
      if (o.sinavId === sinav.id) l[kimlik(o)] = o;
    });
    return l;
  }

  // ---------- yükleme ----------
  function sinavYukle(o) {
    sinav = o;
    elle = SQ.depo.oku(elleAnahtari()) || {};
    secili = null;
    $('sinavDurum').textContent = 'SINAV: ' + (o.baslik || 'başlıksız').toLocaleUpperCase('tr-TR') + ' · ' + o.sorular.length + ' SORU · ' + tr(S.maxPuan(o)) + ' PUAN';
    $('taslakSec').value = taslakVarMi(o.id) ? o.id : '';
  }

  function cevapEkle(o, dosyaAdi, rapor) {
    if (!o.sinavId || !o.cevaplar || typeof o.cevaplar !== 'object') { rapor.hatali.push(dosyaAdi + ' (eksik alan)'); return; }
    o._dosya = dosyaAdi;
    var k = o.sinavId + '§' + kimlik(o);
    var eski = cevaplar[k];
    if (eski) {
      rapor.tekrar++;
      if ((eski.bitis || '') > (o.bitis || '')) return;
    } else rapor.eklendi++;
    cevaplar[k] = o;
  }

  function yedekYukle(o, rapor) {
    if (!sinav || o.sinavId !== sinav.id) { rapor.hatali.push('yedek başka bir sınava ait'); return; }
    Object.keys(o.elle || {}).forEach(function (k) {
      elle[k] = elle[k] || {};
      Object.keys(o.elle[k]).forEach(function (q) { elle[k][q] = o.elle[k][q]; });
    });
    elleKaydet();
    rapor.yedek = true;
  }

  function nesneIsle(o, ad, rapor) {
    if (Array.isArray(o)) { o.forEach(function (x) { nesneIsle(x, ad, rapor); }); return; }
    if (!o || typeof o !== 'object') { rapor.hatali.push(ad + ' (tanınmayan biçim)'); return; }
    if (o.tur === 'sinav-tanimi' && Array.isArray(o.sorular)) { sinavYukle(o); rapor.sinav = true; }
    else if (o.tur === 'sinav-cevap') cevapEkle(o, ad, rapor);
    else if (o.tur === 'sinav-degerlendirme') yedekYukle(o, rapor);
    else if (o.tur === 'sinav-ogrenci') rapor.hatali.push(ad + ' (bu öğrenci kopyası; anahtar değil)');
    else rapor.hatali.push(ad + ' (tanınmayan biçim)');
  }

  function metinIsle(metin, ad, rapor) {
    var o;
    try { o = JSON.parse(String(metin).replace(/^﻿/, '').trim()); } catch (e) { rapor.hatali.push(ad + ' (JSON değil)'); return; }
    nesneIsle(o, ad, rapor);
  }

  function raporla(rapor) {
    var p = [];
    if (rapor.sinav) p.push('sınav anahtarı yüklendi');
    if (rapor.eklendi) p.push(rapor.eklendi + ' cevap eklendi');
    if (rapor.tekrar) p.push(rapor.tekrar + ' tekrar eden cevap birleştirildi (en yenisi tutuldu)');
    if (rapor.yedek) p.push('değerlendirme yedeği yüklendi');
    if (rapor.hatali.length) p.push('okunamayan: ' + rapor.hatali.join(', '));
    mesaj(p.length ? p.join(' · ') + '.' : '', rapor.hatali.length > 0);
    ciz();
  }

  function dosyalariIsle(dosyalar) {
    var rapor = { eklendi: 0, tekrar: 0, hatali: [] };
    // Anahtar önce işlensin diye sırayı bekle.
    return Promise.all(Array.prototype.map.call(dosyalar, function (f) {
      return SQ.dosyaOku(f).then(function (m) { return { ad: f.name, metin: m }; }, function () { rapor.hatali.push(f.name + ' (okunamadı)'); return null; });
    })).then(function (liste) {
      liste.filter(Boolean).forEach(function (d) { metinIsle(d.metin, d.ad, rapor); });
      raporla(rapor);
    });
  }

  // ---------- puanlama ----------
  function soruSonuc(k, o, q) {
    var c = o.cevaplar[q.id];
    var oto = S.otomatikPuan(q, c, sinav);
    var e = (elle[k] || {})[q.id];
    if (e && typeof e.puan === 'number') return { puan: e.puan, max: oto.max, durum: 'elle-puanli', oto: oto, e: e };
    return { puan: oto.puan, max: oto.max, durum: oto.durum, oto: oto, e: e };
  }

  function ogrSonuc(k, o) {
    var t = 0, m = 0, bek = 0;
    sinav.sorular.forEach(function (q) {
      var r = soruSonuc(k, o, q);
      t += r.puan; m += r.max;
      if (r.durum === 'elle') bek++;
    });
    return { puan: yuvarla(t), max: m, yuzde: m ? Math.round(1000 * t / m) / 10 : 0, bekleyen: bek };
  }

  function sirali() {
    var l = uygunlar();
    return Object.keys(l).sort(function (a, b) {
      var x = l[a].ogrenci || {}, y = l[b].ogrenci || {};
      return (x.sinif || '').localeCompare(y.sinif || '', 'tr') || (x.ad || '').localeCompare(y.ad || '', 'tr');
    }).map(function (k) { return { k: k, o: l[k] }; });
  }

  // ---------- çizim ----------
  function th(m, sayi) { return h('th', { class: sayi ? 'sayi' : '', text: m, scope: 'col' }); }
  function td(m, sayi) { return h('td', { class: sayi ? 'sayi' : '', text: m }); }
  function dk(sn) { return sn ? tr(Math.round(sn / 6) / 10) : '—'; }

  function ciz() {
    var panel = $('sonucPanel');
    var digerSinav = Object.keys(cevaplar).filter(function (k) { return !sinav || cevaplar[k].sinavId !== sinav.id; }).length;
    if (!sinav) {
      panel.hidden = true;
      if (digerSinav) mesaj(digerSinav + ' cevap dosyası yüklendi. Puanlamak için sınavın anahtar JSON dosyasını seç.');
      return;
    }
    var liste = sirali();
    panel.hidden = !liste.length;
    if (digerSinav) mesaj(digerSinav + ' cevap dosyası başka bir sınava ait; listede gösterilmiyor.', true);
    if (!liste.length) return;
    tabloCiz(liste);
    soruTabloCiz(liste);
    detayCiz();
  }

  function tabloCiz(liste) {
    liste = liste || sirali();
    var rev = S.surumOzeti(sinav);
    var t = $('ogrenciTablo');
    t.textContent = '';
    t.appendChild(h('thead', {}, [h('tr', {}, [th('Ad'), th('No'), th('Sınıf'), th('Puan', true), th('100\'lük', true), th('Bekleyen', true), th('Süre dk', true), th('Odak kaybı', true), th('Uyarı')])]));
    var tb = h('tbody');
    var toplam = 0;
    liste.forEach(function (x) {
      var o = x.o, og = o.ogrenci || {};
      var r = ogrSonuc(x.k, o);
      toplam += r.yuzde;
      var uyari = [];
      if (o.rev && o.rev !== rev) uyari.push('sınav sürümü farklı');
      if (o.sureDoldu) uyari.push('süre doldu');
      if (!o.bitis) uyari.push('bitirilmemiş');
      var satir = h('tr', { class: 'tikla' + (secili === x.k ? ' secili-satir' : ''), tabindex: '0' }, [
        td(og.ad || '(adsız)'), td(og.no || ''), td(og.sinif || ''),
        td(tr(r.puan) + ' / ' + tr(r.max), true), td(tr(r.yuzde), true),
        td(r.bekleyen ? String(r.bekleyen) : '', true), td(dk(o.sureSn), true),
        td(o.odakKaybi ? String(o.odakKaybi) : '', true), td(uyari.join(', '))
      ]);
      function sec() { secili = x.k; tabloCiz(); detayCiz(); $('detay').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      satir.addEventListener('click', sec);
      satir.addEventListener('keydown', function (e) { if (e.key === 'Enter') sec(); });
      tb.appendChild(satir);
    });
    t.appendChild(tb);
    $('sonucOzet').textContent = '· ' + liste.length + ' öğrenci · ortalama ' + tr(liste.length ? toplam / liste.length : 0);
  }

  function soruTabloCiz(liste) {
    var t = $('soruTablo');
    t.textContent = '';
    t.appendChild(h('thead', {}, [h('tr', {}, [th('Soru'), th('Tür'), th('Ort. %', true), th('Tam puan', true), th('Boş', true), th('Bekleyen', true), th('Metin')])]));
    var tb = h('tbody');
    sinav.sorular.forEach(function (q, i) {
      var top = 0, tam = 0, bos = 0, bek = 0;
      liste.forEach(function (x) {
        var r = soruSonuc(x.k, x.o, q);
        top += r.max ? r.puan / r.max : 0;
        if (r.max && r.puan >= r.max) tam++;
        if (r.durum === 'bos') bos++;
        if (r.durum === 'elle') bek++;
      });
      tb.appendChild(h('tr', {}, [
        td('S' + (i + 1)), td(S.turAdi(q.tur)), td(tr(liste.length ? 100 * top / liste.length : 0), true),
        td(String(tam), true), td(String(bos), true), td(bek ? String(bek) : '', true),
        td(String(q.metin || q.boslukMetni || '').slice(0, 60))
      ]));
    });
    t.appendChild(tb);
  }

  function cevapKutu(metin, sinif) { return h('div', { class: 'cevap-kutu' + (sinif ? ' ' + sinif : ''), text: metin }); }
  function secenekMetni(q, i) { return typeof i === 'number' ? S.harf(i) + ') ' + (q.secenekler[i] || '') : '—'; }

  function cevapGoster(q, c, kutu) {
    var ayar = S.ayar(sinav);
    if (q.tur === 'secmeli') {
      kutu.appendChild(cevapKutu('Verilen: ' + secenekMetni(q, c), c === q.dogru ? 'd' : 'y'));
      if (c !== q.dogru) kutu.appendChild(cevapKutu('Doğru: ' + secenekMetni(q, q.dogru)));
    } else if (q.tur === 'dogruyanlis') {
      var dy = function (v) { return v === true ? 'Doğru' : v === false ? 'Yanlış' : '—'; };
      kutu.appendChild(cevapKutu('Verilen: ' + dy(c) + '   ·   Anahtar: ' + dy(q.dogru), c === q.dogru ? 'd' : 'y'));
    } else if (q.tur === 'bosluk') {
      S.boslukCevaplari(q.boslukMetni).forEach(function (kabul, i) {
        var v = Array.isArray(c) ? c[i] : null;
        var ok = S.eslesir(v, kabul, ayar);
        kutu.appendChild(cevapKutu((i + 1) + ') ' + (v && String(v).trim() ? v : '—') + (ok ? '  ✓' : '  ✗  (doğru: ' + kabul.join(' / ') + ')'), ok ? 'd' : 'y'));
      });
    } else if (q.tur === 'eslestirme') {
      (q.ciftler || []).forEach(function (p, i) {
        var v = Array.isArray(c) ? c[i] : null;
        var ok = v != null && S.normal(v, { buyukKucuk: true }) === S.normal(p.sag, { buyukKucuk: true });
        kutu.appendChild(cevapKutu(p.sol + ' → ' + (v || '—') + (ok ? '  ✓' : '  ✗  (doğru: ' + p.sag + ')'), ok ? 'd' : 'y'));
      });
    } else if (q.tur === 'kisa') {
      var kabul = (q.kabul || []).filter(Boolean);
      var ok2 = kabul.length && S.eslesir(c, kabul, ayar);
      kutu.appendChild(cevapKutu(c && String(c).trim() ? String(c) : '—', kabul.length ? (ok2 ? 'd' : 'y') : ''));
      kutu.appendChild(h('div', { class: 'kucuk soluk', text: kabul.length ? 'Kabul edilenler: ' + kabul.join(' · ') : 'Anahtar yok: elle puanla.' }));
    } else if (q.tur === 'uzun') {
      kutu.appendChild(cevapKutu(c && String(c).trim() ? String(c) : '—'));
      var n = S.kelimeSay(c);
      var sinir = (q.minKelime ? ' · en az ' + q.minKelime : '') + (q.maxKelime ? ' · en fazla ' + q.maxKelime : '');
      kutu.appendChild(h('div', { class: 'kucuk mono soluk', text: n + ' kelime' + sinir }));
    } else if (q.tur === 'konusma') {
      if (c && c.ses) kutu.appendChild(h('audio', { controls: true, preload: 'metadata', src: c.ses, style: 'width:100%;margin:6px 0' }));
      kutu.appendChild(h('div', { class: 'kucuk mono soluk', text:
        !c || !c.tamamlandi ? 'Konuşma yapılmadı.' : (c.ses ? 'Kayıt: ' + (c.sure || 0) + ' sn' : 'Ses kaydı yok (canlı değerlendir) · ' + (c.sure || 0) + ' sn') }));
    }
  }

  function elleAl(k, qid) {
    elle[k] = elle[k] || {};
    elle[k][qid] = elle[k][qid] || {};
    return elle[k][qid];
  }

  function puanDegisti() {
    elleKaydet();
    tabloCiz();
    var x = cevaplarSecili();
    if (x) $('detayToplam').textContent = toplamMetni(x.k, x.o);
  }

  function toplamMetni(k, o) {
    var r = ogrSonuc(k, o);
    return tr(r.puan) + ' / ' + tr(r.max) + ' puan · 100\'lük: ' + tr(r.yuzde) + (r.bekleyen ? ' · ' + r.bekleyen + ' soru puan bekliyor' : '');
  }

  function cevaplarSecili() {
    var l = uygunlar();
    return secili && l[secili] ? { k: secili, o: l[secili] } : null;
  }

  function detaySoruCiz(k, o, q, i) {
    var r = soruSonuc(k, o, q);
    var rozet = h('span', { class: 'rozet ' + r.durum, text: DURUM_AD[r.durum] + (r.oto.detay ? ' ' + r.oto.detay : '') });
    var kutu = h('div', { class: 'detay-soru' }, [
      h('div', { class: 'detay-ust' }, [h('b', { text: 'S' + (i + 1) + ' · ' + S.turAdi(q.tur).toLocaleUpperCase('tr-TR') + ' · ' + tr(r.max) + ' P' }), rozet]),
      q.metin ? h('div', { style: 'font-weight:600', class: 'pre', text: q.metin }) : null
    ]);
    if (q.tur === 'bosluk') kutu.appendChild(h('div', { class: 'kucuk soluk', text: q.boslukMetni }));
    cevapGoster(q, o.cevaplar[q.id], kutu);

    var e = r.e || {};
    var girdi = h('input', { type: 'number', min: '0', max: String(r.max), step: '0.25', value: typeof e.puan === 'number' ? String(e.puan) : '', placeholder: r.durum === 'elle' ? '—' : tr(r.oto.puan) });
    var donBtn = h('button', { type: 'button', class: 'kucuk-btn yazdirma', text: 'Otomatiğe dön', hidden: typeof e.puan !== 'number' || ['uzun', 'konusma'].indexOf(q.tur) >= 0 });
    function rozetGuncelle() {
      var y = soruSonuc(k, o, q);
      rozet.className = 'rozet ' + y.durum;
      rozet.textContent = DURUM_AD[y.durum] + (y.durum !== 'elle-puanli' && y.oto.detay ? ' ' + y.oto.detay : '');
      donBtn.hidden = !(y.e && typeof y.e.puan === 'number') || ['uzun', 'konusma'].indexOf(q.tur) >= 0;
    }
    girdi.addEventListener('change', function () {
      var a = elleAl(k, q.id);
      if (girdi.value === '') delete a.puan;
      else {
        var v = Math.min(r.max, Math.max(0, Number(String(girdi.value).replace(',', '.')) || 0));
        a.puan = yuvarla(v);
        girdi.value = String(a.puan);
      }
      rozetGuncelle();
      puanDegisti();
    });
    donBtn.addEventListener('click', function () {
      var a = elleAl(k, q.id);
      delete a.puan;
      girdi.value = '';
      rozetGuncelle();
      puanDegisti();
    });
    kutu.appendChild(h('div', { class: 'puan-satir' }, [
      h('label', { class: 'mono kucuk', text: 'Puan' + (r.durum !== 'elle' && ['uzun', 'konusma'].indexOf(q.tur) < 0 ? ' (oto ' + tr(r.oto.puan) + ')' : '') }),
      h('div', { class: 'satir' }, [girdi, donBtn])
    ]));

    if (q.tur === 'uzun' || q.tur === 'konusma') {
      var rub = (sinav.rubrik && sinav.rubrik[q.tur === 'konusma' ? 'konusma' : 'yazma']) || S.VARSAYILAN_RUBRIK[q.tur === 'konusma' ? 'konusma' : 'yazma'];
      var izgara = h('div', { class: 'rubrik' });
      var rubMax = rub.reduce(function (t, x) { return t + x.max; }, 0);
      rub.forEach(function (olcut, j) {
        var sel = h('select', { 'aria-label': olcut.ad }, [h('option', { value: '', text: '—' })]);
        for (var p = 0; p <= olcut.max; p++) sel.appendChild(h('option', { value: String(p), text: String(p) + ' / ' + olcut.max }));
        sel.value = e.rubrik && e.rubrik[j] != null ? String(e.rubrik[j]) : '';
        sel.addEventListener('change', function () {
          var a = elleAl(k, q.id);
          a.rubrik = a.rubrik || [];
          a.rubrik[j] = sel.value === '' ? null : Number(sel.value);
          var dolu = a.rubrik.filter(function (x) { return x != null; });
          if (dolu.length) {
            var top = dolu.reduce(function (t, x) { return t + x; }, 0);
            a.puan = yuvarla(r.max * top / rubMax);
            girdi.value = String(a.puan);
          } else { delete a.puan; girdi.value = ''; }
          rozetGuncelle();
          puanDegisti();
        });
        izgara.appendChild(h('label', {}, [h('span', { class: 'etiket', text: olcut.ad }), sel]));
      });
      kutu.appendChild(izgara);
    }

    var not = h('input', { type: 'text', value: e.not || '', placeholder: 'Not / geri bildirim (CSV\'ye ve çıktıya girer)', style: 'margin-top:8px;min-height:44px' });
    not.addEventListener('change', function () { var a = elleAl(k, q.id); if (not.value.trim()) a.not = not.value.trim(); else delete a.not; elleKaydet(); });
    kutu.appendChild(not);
    return kutu;
  }

  function detayCiz() {
    var d = $('detay');
    d.textContent = '';
    var x = cevaplarSecili();
    if (!x) { d.hidden = true; return; }
    d.hidden = false;
    var o = x.o, og = o.ogrenci || {};
    var liste = sirali();
    var sira = liste.map(function (y) { return y.k; }).indexOf(x.k);
    function git(n) { secili = liste[n].k; tabloCiz(); detayCiz(); d.scrollIntoView({ block: 'start' }); }
    var tarih = o.bitis ? new Date(o.bitis) : null;
    d.appendChild(h('div', { class: 'panel vurgulu', style: 'margin-bottom:0' }, [
      h('div', { class: 'satir', style: 'justify-content:space-between' }, [
        h('div', { style: 'flex:2 1 260px' }, [
          h('h2', { style: 'margin:0', text: (og.ad || '(adsız)') + (og.no ? ' · ' + og.no : '') + (og.sinif ? ' · ' + og.sinif : '') }),
          h('div', { class: 'mono kucuk soluk', text: (sinav.baslik || '') + (tarih ? ' · ' + tarih.toLocaleString('tr-TR') : '') + ' · ' + dk(o.sureSn) + ' dk' + (o.odakKaybi ? ' · odak kaybı ' + o.odakKaybi : '') }),
          h('div', { class: 'mono', id: 'detayToplam', style: 'margin-top:6px;font-weight:700', text: toplamMetni(x.k, o) })
        ]),
        h('div', { class: 'satir yazdirma', style: 'flex:1 1 260px;justify-content:flex-end' }, [
          h('button', { type: 'button', class: 'kucuk-btn', text: '← Önceki', disabled: sira <= 0, onclick: function () { git(sira - 1); } }),
          h('button', { type: 'button', class: 'kucuk-btn', text: 'Sonraki →', disabled: sira >= liste.length - 1, onclick: function () { git(sira + 1); } }),
          h('button', { type: 'button', class: 'kucuk-btn', text: 'Yazdır', onclick: function () { window.print(); } }),
          h('button', { type: 'button', class: 'kucuk-btn', text: 'Kapat', onclick: function () { secili = null; tabloCiz(); detayCiz(); } })
        ])
      ])
    ]));
    var govde = h('div', { class: 'panel' });
    sinav.sorular.forEach(function (q, i) { govde.appendChild(detaySoruCiz(x.k, o, q, i)); });
    d.appendChild(govde);
  }

  // ---------- dışa aktarma ----------
  function csvAlan(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function tarihEki() {
    var t = new Date();
    return t.getFullYear() + SQ.ikiHane(t.getMonth() + 1) + SQ.ikiHane(t.getDate()) + '-' + SQ.ikiHane(t.getHours()) + SQ.ikiHane(t.getMinutes());
  }

  $('csvBtn').addEventListener('click', function () {
    var baslik = ['ad', 'no', 'sinif', 'puan', 'max', 'yuz_uzerinden', 'bekleyen', 'sure_dk', 'odak_kaybi'];
    sinav.sorular.forEach(function (q, i) { baslik.push('S' + (i + 1)); });
    baslik.push('notlar');
    var satirlar = [baslik];
    sirali().forEach(function (x) {
      var og = x.o.ogrenci || {};
      var r = ogrSonuc(x.k, x.o);
      var s = [og.ad, og.no, og.sinif, tr(r.puan), tr(r.max), tr(r.yuzde), r.bekleyen, dk(x.o.sureSn), x.o.odakKaybi || 0];
      var notlar = [];
      sinav.sorular.forEach(function (q, i) {
        var y = soruSonuc(x.k, x.o, q);
        s.push(y.durum === 'elle' ? '' : tr(y.puan));
        if (y.e && y.e.not) notlar.push('S' + (i + 1) + ': ' + y.e.not);
      });
      s.push(notlar.join(' | '));
      satirlar.push(s);
    });
    var csv = '﻿' + satirlar.map(function (r) { return r.map(csvAlan).join(';'); }).join('\r\n') + '\r\n';
    SQ.indir('notlar_' + SQ.slug(sinav.baslik || 'sinav') + '_' + tarihEki() + '.csv', csv, 'text/csv;charset=utf-8');
  });

  $('yedekBtn').addEventListener('click', function () {
    var veri = { tur: 'sinav-degerlendirme', surum: 1, sinavId: sinav.id, sinavBaslik: sinav.baslik, tarih: new Date().toISOString(), elle: elle };
    SQ.indir('degerlendirme_' + SQ.slug(sinav.baslik || 'sinav') + '_' + tarihEki() + '.json', JSON.stringify(veri, null, 2), 'application/json');
  });

  // ---------- olaylar ----------
  $('anahtarDosya').addEventListener('change', function (e) {
    var f = e.target.files;
    if (f && f.length) dosyalariIsle(f).then(function () { e.target.value = ''; });
  });
  $('cevapDosya').addEventListener('change', function (e) {
    var f = e.target.files;
    if (f && f.length) dosyalariIsle(f).then(function () { e.target.value = ''; });
  });
  $('yedekDosya').addEventListener('change', function (e) {
    var f = e.target.files;
    if (f && f.length) dosyalariIsle(f).then(function () { e.target.value = ''; });
  });
  $('yapistirBtn').addEventListener('click', function () {
    var m = $('yapistir').value.trim();
    if (!m) return;
    var rapor = { eklendi: 0, tekrar: 0, hatali: [] };
    metinIsle(m, 'yapıştırılan metin', rapor);
    if (!rapor.hatali.length) $('yapistir').value = '';
    raporla(rapor);
  });
  $('temizleBtn').addEventListener('click', function () {
    if (!confirm('Yüklenen cevaplar ekrandan temizlensin mi? (Elle verdiğin puanlar silinmez.)')) return;
    cevaplar = {};
    secili = null;
    mesaj('');
    ciz();
  });
  document.addEventListener('dragover', function (e) { e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) dosyalariIsle(e.dataTransfer.files);
  });

  // ---------- çevrimiçi cevaplar (Google Apps Script) ----------
  var BULUT_ANAHTARI = 'sinavlab:bulut:v1';
  var bulut = SQ.depo.oku(BULUT_ANAHTARI) || {};
  var canliZamanlayici = null;
  var cekiliyor = false;
  $('bulutAdres').value = bulut.adres || SQ.depo.oku('sinavlab:gonder:v1') || '';
  $('bulutAnahtar').value = bulut.anahtar || '';

  function bulutDurum(m, hataMi) {
    var e = $('bulutDurum');
    e.textContent = m;
    e.style.color = hataMi ? '#b3261e' : '';
  }

  function bulutCek(sessiz) {
    var adres = $('bulutAdres').value.trim();
    var anahtar = $('bulutAnahtar').value.trim();
    if (!/^https:\/\/\S+$/.test(adres) || !anahtar) { bulutDurum('Adres ve öğretmen anahtarı gerekli.', true); return; }
    if (!sinav) { bulutDurum('Önce sınavın anahtar JSON dosyasını yükle.', true); return; }
    if (cekiliyor) return;
    cekiliyor = true;
    SQ.depo.yaz(BULUT_ANAHTARI, { adres: adres, anahtar: anahtar });
    bulutDurum('Getiriliyor…');
    var url = adres + (adres.indexOf('?') < 0 ? '?' : '&') + 'anahtar=' + encodeURIComponent(anahtar) + '&sinav=' + encodeURIComponent(sinav.id) + '&ses=1';
    fetch(url, { redirect: 'follow' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.hata) || 'Bilinmeyen hata');
      var rapor = { eklendi: 0, tekrar: 0, hatali: [] };
      var once = Object.keys(cevaplar).length;
      (j.cevaplar || []).forEach(function (o) { nesneIsle(o, 'çevrimiçi', rapor); });
      var yeni = Object.keys(cevaplar).length - once;
      var t = new Date();
      bulutDurum((j.cevaplar || []).length + ' gönderim · ' + yeni + ' yeni öğrenci · son: ' + SQ.ikiHane(t.getHours()) + ':' + SQ.ikiHane(t.getMinutes()) + ':' + SQ.ikiHane(t.getSeconds()));
      if (!sessiz || yeni) ciz();
    }).catch(function (e) {
      bulutDurum('Getirilemedi: ' + e.message, true);
    }).then(function () { cekiliyor = false; });
  }

  $('bulutBtn').addEventListener('click', function () { bulutCek(false); });
  $('bulutCanli').addEventListener('change', function () {
    clearInterval(canliZamanlayici);
    if ($('bulutCanli').checked) { bulutCek(false); canliZamanlayici = setInterval(function () { bulutCek(true); }, 30000); }
  });

  // Oluşturucunun bu tarayıcıdaki taslakları
  var taslaklar = SQ.depo.oku(S.TASLAK_ANAHTARI) || {};
  function taslakVarMi(id) { return !!taslaklar[id]; }
  var sel = $('taslakSec');
  sel.appendChild(h('option', { value: '', text: Object.keys(taslaklar).length ? 'veya bu tarayıcıdaki sınavlardan seç…' : '(bu tarayıcıda taslak yok)' }));
  Object.keys(taslaklar).forEach(function (k) {
    sel.appendChild(h('option', { value: k, text: (taslaklar[k].baslik || '(başlıksız)') + ' · ' + (taslaklar[k].sorular || []).length + ' soru' }));
  });
  sel.addEventListener('change', function () {
    if (!sel.value) return;
    sinavYukle(taslaklar[sel.value]);
    mesaj('');
    ciz();
  });

  ciz();
})();
