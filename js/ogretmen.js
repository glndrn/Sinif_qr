/* Öğretmen: cevap JSON'ları + cevap anahtarı cihazdan okunur, puanlanır, tablo ve CSV üretilir.
   Hiçbir veri ağa gönderilmez. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var cevaplar = {};   // anahtar: oturum|grup|ad  →  kayıt
  var anahtar = null;  // { anahtar: {s1: 'A' | ['a','b']}, puanlar: {s1: 1} }
  var icerik = null;   // soru metinleri için (opsiyonel)
  var sonuclar = [];

  function mesaj(m, hataMi) {
    var e = $('mesaj');
    if (!m) { e.hidden = true; return; }
    e.hidden = false;
    e.classList.toggle('hata', !!hataMi);
    e.textContent = m;
  }

  function kayitKimligi(c) {
    return [c.oturum || '', c.grup, SQ.sadelestir(c.ad)].join('|');
  }

  function cevapMi(o) { return o && typeof o === 'object' && o.cevaplar && typeof o.cevaplar === 'object' && !o.anahtar; }
  function anahtarMi(o) { return o && typeof o === 'object' && o.anahtar && typeof o.anahtar === 'object'; }

  function cevapEkle(o, dosyaAdi, rapor) {
    var grup = parseInt(o.grup, 10);
    if (!(grup >= 1)) { rapor.hatali.push(dosyaAdi + ' (grup yok)'); return; }
    var kayit = {
      oturum: o.oturum ? String(o.oturum) : '',
      grup: grup,
      konu: o.konu ? String(o.konu) : '',
      ad: String(o.ad || '').trim() || '(adsız)',
      cevaplar: o.cevaplar,
      olusturma: o.olusturma ? String(o.olusturma) : '',
      dosya: dosyaAdi
    };
    var id = kayitKimligi(kayit);
    var eski = cevaplar[id];
    if (eski) {
      rapor.tekrar++;
      if ((eski.olusturma || '') > (kayit.olusturma || '')) return; // eldeki daha yeni
    } else {
      rapor.eklendi++;
    }
    cevaplar[id] = kayit;
  }

  function dosyalariIsle(dosyalar, beklenen) {
    var rapor = { eklendi: 0, tekrar: 0, hatali: [], anahtar: false };
    var isler = Array.prototype.map.call(dosyalar, function (f) {
      return SQ.dosyaOku(f).then(function (metin) {
        var veri;
        try { veri = JSON.parse(metin.replace(/^﻿/, '')); } catch (e) { rapor.hatali.push(f.name + ' (JSON değil)'); return; }
        var liste = Array.isArray(veri) ? veri : [veri];
        liste.forEach(function (o) {
          if (anahtarMi(o)) { anahtar = o; rapor.anahtar = true; }
          else if (cevapMi(o)) cevapEkle(o, f.name, rapor);
          else rapor.hatali.push(f.name + ' (tanınmayan biçim)');
        });
      }).catch(function () { rapor.hatali.push(f.name + ' (okunamadı)'); });
    });
    return Promise.all(isler).then(function () {
      var parca = [];
      if (rapor.eklendi) parca.push(rapor.eklendi + ' cevap eklendi');
      if (rapor.tekrar) parca.push(rapor.tekrar + ' tekrar eden dosya birleştirildi (en yenisi tutuldu)');
      if (rapor.anahtar) parca.push(beklenen === 'cevap' ? 'cevap anahtarı tanındı ve yüklendi' : 'anahtar yüklendi');
      if (beklenen === 'anahtar' && !rapor.anahtar && !rapor.hatali.length) parca.push('bu dosyada anahtar bulunamadı');
      if (rapor.hatali.length) parca.push('okunamayan: ' + rapor.hatali.join(', '));
      mesaj(parca.join(' · ') + '.', rapor.hatali.length > 0 || (beklenen === 'anahtar' && !rapor.anahtar));
      ciz();
    });
  }

  function dogruMu(beklenen, verilen) {
    if (verilen == null || String(verilen).trim() === '') return null; // boş
    var liste = Array.isArray(beklenen) ? beklenen : [beklenen];
    var v = SQ.sadelestir(verilen);
    return liste.some(function (b) { return SQ.sadelestir(b) === v; });
  }

  function soruSirasi() {
    // Anahtardaki sorular puanlanır; içerikteki sıraya göre dizilir.
    var anahtarSorulari = Object.keys(anahtar.anahtar);
    var icerikSirasi = (icerik && icerik.test && icerik.test.sorular || []).map(function (s) { return s.id; });
    var sirali = icerikSirasi.filter(function (id) { return anahtarSorulari.indexOf(id) >= 0; });
    anahtarSorulari.forEach(function (id) { if (sirali.indexOf(id) < 0) sirali.push(id); });
    return sirali;
  }

  function tumSorular(puanlanan) {
    // CSV için: puanlanmayan (açık uçlu) sorular da sütun olur.
    var hepsi = puanlanan.slice();
    (icerik && icerik.test && icerik.test.sorular || []).forEach(function (s) { if (hepsi.indexOf(s.id) < 0) hepsi.push(s.id); });
    Object.keys(cevaplar).forEach(function (k) {
      Object.keys(cevaplar[k].cevaplar).forEach(function (id) { if (hepsi.indexOf(id) < 0) hepsi.push(id); });
    });
    return hepsi;
  }

  function puanla() {
    var sorular = soruSirasi();
    var puanlar = anahtar.puanlar || {};
    var toplam = sorular.reduce(function (t, id) { return t + (Number(puanlar[id]) || 1); }, 0);
    sonuclar = Object.keys(cevaplar).map(function (k) {
      var c = cevaplar[k];
      var r = { kayit: c, dogru: 0, yanlis: 0, bos: 0, puan: 0, toplam: toplam, detay: {} };
      sorular.forEach(function (id) {
        var d = dogruMu(anahtar.anahtar[id], c.cevaplar[id]);
        r.detay[id] = d;
        if (d === null) r.bos++;
        else if (d) { r.dogru++; r.puan += Number(puanlar[id]) || 1; }
        else r.yanlis++;
      });
      r.yuzde = toplam ? Math.round(1000 * r.puan / toplam) / 10 : 0;
      return r;
    }).sort(function (a, b) {
      return a.kayit.grup - b.kayit.grup || a.kayit.ad.localeCompare(b.kayit.ad, 'tr');
    });
    return sorular;
  }

  function grupOzeti() {
    var gruplar = {};
    sonuclar.forEach(function (r) {
      var g = r.kayit.grup;
      (gruplar[g] = gruplar[g] || []).push(r.yuzde);
    });
    return Object.keys(gruplar).map(Number).sort(function (a, b) { return a - b; }).map(function (g) {
      var l = gruplar[g];
      var ort = l.reduce(function (t, x) { return t + x; }, 0) / l.length;
      return { grup: g, sayi: l.length, ortalama: Math.round(ort * 10) / 10, enDusuk: Math.min.apply(null, l), enYuksek: Math.max.apply(null, l) };
    });
  }

  function tr(n) { return String(n).replace('.', ','); }

  function th(metin, sayiMi) { return SQ.el('th', { class: sayiMi ? 'sayi' : '', text: metin, scope: 'col' }); }
  function td(metin, sayiMi) { return SQ.el('td', { class: sayiMi ? 'sayi' : '', text: metin }); }

  function cizListe() {
    var ul = $('cevapListe');
    ul.textContent = '';
    var anahtarlar = Object.keys(cevaplar);
    if (!anahtarlar.length) {
      ul.appendChild(SQ.el('li', {}, [SQ.el('span', { class: 'soluk', text: 'Henüz dosya yok.' })]));
      return;
    }
    anahtarlar.map(function (k) { return cevaplar[k]; })
      .sort(function (a, b) { return a.grup - b.grup || a.ad.localeCompare(b.ad, 'tr'); })
      .forEach(function (c) {
        ul.appendChild(SQ.el('li', {}, [
          SQ.el('span', { text: 'G' + c.grup + ' · ' + c.ad }),
          SQ.el('span', { class: 'mono soluk', text: c.oturum || '—' })
        ]));
      });
  }

  function ciz() {
    cizListe();
    var kac = anahtar ? Object.keys(anahtar.anahtar).length : 0;
    $('anahtarDurum').textContent = anahtar ? ('ANAHTAR YÜKLENDİ · ' + kac + ' SORU PUANLANIYOR') : 'ANAHTAR YÜKLENMEDİ';
    var panel = $('sonucPanel');
    if (!anahtar || !Object.keys(cevaplar).length) { panel.hidden = true; return; }
    puanla();
    panel.hidden = false;

    // Grup tablosu
    var gt = $('grupTablo');
    gt.textContent = '';
    gt.appendChild(SQ.el('thead', {}, [SQ.el('tr', {}, [th('Grup'), th('Öğrenci', true), th('Ortalama %', true), th('En düşük', true), th('En yüksek', true), th('')])]));
    var gb = SQ.el('tbody');
    grupOzeti().forEach(function (g) {
      var cubuk = SQ.el('span', { class: 'cubuk', style: 'width:' + Math.round(g.ortalama) + 'px' });
      gb.appendChild(SQ.el('tr', {}, [
        td('Grup ' + g.grup), td(String(g.sayi), true), td(tr(g.ortalama), true), td(tr(g.enDusuk), true), td(tr(g.enYuksek), true),
        SQ.el('td', {}, [cubuk])
      ]));
    });
    gt.appendChild(gb);

    // Öğrenci tablosu
    var ot = $('ogrenciTablo');
    ot.textContent = '';
    ot.appendChild(SQ.el('thead', {}, [SQ.el('tr', {}, [th('Grup'), th('Ad'), th('D', true), th('Y', true), th('B', true), th('Puan', true), th('%', true)])]));
    var ob = SQ.el('tbody');
    sonuclar.forEach(function (r) {
      ob.appendChild(SQ.el('tr', {}, [
        td(String(r.kayit.grup)), td(r.kayit.ad),
        td(String(r.dogru), true), td(String(r.yanlis), true), td(String(r.bos), true),
        td(tr(r.puan) + '/' + tr(r.toplam), true), td(tr(r.yuzde), true)
      ]));
    });
    ot.appendChild(ob);

    var oturumlar = {};
    sonuclar.forEach(function (r) { oturumlar[r.kayit.oturum || '—'] = 1; });
    if (Object.keys(oturumlar).length > 1) {
      mesaj('Dikkat: dosyalar farklı oturumlardan geliyor (' + Object.keys(oturumlar).join(', ') + ').', true);
    }
  }

  function csvAlan(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // Excel formül enjeksiyonunu önle
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvYap(satirlar) {
    return '﻿' + satirlar.map(function (r) { return r.map(csvAlan).join(';'); }).join('\r\n') + '\r\n';
  }
  function tarihEki() {
    var t = new Date();
    return t.getFullYear() + SQ.ikiHane(t.getMonth() + 1) + SQ.ikiHane(t.getDate()) + '-' + SQ.ikiHane(t.getHours()) + SQ.ikiHane(t.getMinutes());
  }

  function ogrenciCsv() {
    var puanlanan = puanla();
    var hepsi = tumSorular(puanlanan);
    var baslik = ['oturum', 'grup', 'konu', 'ad', 'dogru', 'yanlis', 'bos', 'puan', 'toplam', 'yuzde'];
    hepsi.forEach(function (id) {
      baslik.push(id);
      if (puanlanan.indexOf(id) >= 0) baslik.push(id + '_sonuc');
    });
    var satirlar = [baslik];
    sonuclar.forEach(function (r) {
      var c = r.kayit;
      var s = [c.oturum, c.grup, c.konu, c.ad, r.dogru, r.yanlis, r.bos, tr(r.puan), tr(r.toplam), tr(r.yuzde)];
      hepsi.forEach(function (id) {
        var v = c.cevaplar[id];
        s.push(v == null ? '' : v);
        if (puanlanan.indexOf(id) >= 0) s.push(r.detay[id] === null ? 'bos' : r.detay[id] ? 'dogru' : 'yanlis');
      });
      satirlar.push(s);
    });
    SQ.indir('sonuclar_' + tarihEki() + '.csv', csvYap(satirlar), 'text/csv;charset=utf-8');
  }

  function grupCsv() {
    puanla();
    var satirlar = [['grup', 'ogrenci_sayisi', 'ortalama_yuzde', 'en_dusuk', 'en_yuksek']];
    grupOzeti().forEach(function (g) { satirlar.push([g.grup, g.sayi, tr(g.ortalama), tr(g.enDusuk), tr(g.enYuksek)]); });
    SQ.indir('grup_ozeti_' + tarihEki() + '.csv', csvYap(satirlar), 'text/csv;charset=utf-8');
  }

  $('cevapDosya').addEventListener('change', function (e) {
    var f = e.target.files;
    if (f && f.length) dosyalariIsle(f, 'cevap').then(function () { e.target.value = ''; });
  });
  $('anahtarDosya').addEventListener('change', function (e) {
    var f = e.target.files;
    if (f && f.length) dosyalariIsle(f, 'anahtar').then(function () { e.target.value = ''; });
  });
  $('csvBtn').addEventListener('click', ogrenciCsv);
  $('grupCsvBtn').addEventListener('click', grupCsv);
  $('temizleBtn').addEventListener('click', function () {
    if (!confirm('Yüklenen cevaplar ve anahtar ekrandan temizlensin mi?')) return;
    cevaplar = {};
    anahtar = null;
    mesaj('');
    ciz();
  });

  // Masaüstünde sürükle-bırak da çalışsın.
  document.addEventListener('dragover', function (e) { e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) dosyalariIsle(e.dataTransfer.files, 'cevap');
  });

  SQ.icerikYukle().then(function (i) { icerik = i; ciz(); }).catch(function () { ciz(); });
  ciz();
})();
