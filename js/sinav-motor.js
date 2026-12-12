/* Öğrenci sınav motoru.
   Bu fonksiyon dışarıdaki hiçbir şeye bağlı DEĞİLDİR: oluşturucu onu toString() ile alır ve
   sınav verisiyle birlikte tek bir HTML dosyasına gömer. Dosya internetsiz de (file://) çalışır.
   Dikkat: bu dosyada script kapanış etiketi veya HTML yorum başlangıcı yazma. */
window.SinavMotor = function (SINAV) {
  'use strict';

  var METIN = {
    tr: {
      basla: 'Sınava başla', ad: 'Ad Soyad', no: 'Numara', sinif: 'Sınıf', sure: 'Süre', dk: 'dk',
      soru: 'Soru', puan: 'puan', sinirsiz: 'Süre sınırı yok', soruSayisi: 'soru', kalan: 'Kalan',
      bitir: 'Sınavı bitir', bitirOnayBos: '{n} soru boş. Yine de bitirmek istiyor musun?',
      bitirOnay: 'Sınavı bitirmek istiyor musun? Bitirdikten sonra cevaplarını değiştiremezsin.',
      bitti: 'Sınav bitti', sureDoldu: 'Süre doldu. Cevapların kaydedildi.',
      indir: 'Cevap dosyasını indir', paylas: 'Paylaş', kopyala: 'Metni kopyala', kopyalandi: 'Kopyalandı.',
      teslimNotu: 'Dosyayı öğretmenine gönder (Classroom, e-posta, WhatsApp vb.). Bu sayfayı kapatsan da cevapların bu cihazda kalır.',
      kaydedildi: 'Kaydedildi', kaydedilemedi: 'Bu cihazda kayıt yapılamıyor. Sayfayı kapatma!',
      adGerekli: 'Lütfen adını yaz.', geriYuklendi: 'Önceki cevapların geri yüklendi.',
      dogru: 'Doğru', yanlis: 'Yanlış', secin: 'Seç…', cevabin: 'Cevabını yaz', kelime: 'kelime',
      enAz: 'en az', enFazla: 'en fazla', hazirlik: 'Hazırlık', konusma: 'Konuşma',
      hazirlikBasla: 'Hazırlığa başla', simdiKonus: 'Şimdi konuş', kaydiBitir: 'Bitirdim',
      tekrarKaydet: 'Tekrar kaydet', kalanHak: 'hak kaldı', mikYok: 'Ses kaydı yapılamıyor. Konuşmanı öğretmenine canlı yap.',
      kayitTamam: 'Kayıt alındı', tamamlandi: 'Tamamlandı', saniye: 'sn', cevaplandi: 'cevaplandı',
      odak: 'Sınav sırasında başka sekmeye veya uygulamaya geçme; bu kaydedilir.',
      dosyaBuyuk: 'Ses kaydı cihaz hafızasına sığmadı. Sınav bitince dosyayı mutlaka indir!',
      baskaKayit: 'Önce devam eden konuşmayı bitir.', hazirlikAtla: 'Hazırım',
      kayitYok: 'Bu soruda ses kaydı alınmıyor; öğretmenine canlı konuş.', dinle: 'Dinle',
      jsYok: 'Bu sınav için JavaScript gerekli.',
      gonderiliyor: 'Cevapların öğretmenine gönderiliyor…', gonderildi: 'Cevapların öğretmenine gönderildi.',
      gonderilemedi: 'Gönderilemedi. İnternet bağlantını kontrol edip tekrar dene ya da dosyayı indirip öğretmenine ver.',
      yenidenBtn: 'Yeniden başlat (öğretmen)', yenidenKod: 'Öğretmen kodu:', yenidenYanlis: 'Kod yanlış.', yenidenOnay: 'Bu cihazdaki cevaplar silinecek ve sınav baştan başlayacak. Emin misin?',
      tekrarDene: 'Tekrar gönder', yedekNotu: 'Cevapların bu cihazda da saklanıyor. Öğretmenin isterse dosyayı indirip verebilirsin.'
    },
    en: {
      basla: 'Start the exam', ad: 'Full name', no: 'Student number', sinif: 'Class', sure: 'Time', dk: 'min',
      soru: 'Question', puan: 'points', sinirsiz: 'No time limit', soruSayisi: 'questions', kalan: 'Time left',
      bitir: 'Finish exam', bitirOnayBos: '{n} questions are empty. Finish anyway?',
      bitirOnay: 'Do you want to finish? You cannot change your answers afterwards.',
      bitti: 'Exam finished', sureDoldu: 'Time is up. Your answers have been saved.',
      indir: 'Download answer file', paylas: 'Share', kopyala: 'Copy text', kopyalandi: 'Copied.',
      teslimNotu: 'Send the file to your teacher (Classroom, e-mail, WhatsApp…). Your answers stay on this device even if you close the page.',
      kaydedildi: 'Saved', kaydedilemedi: 'Cannot save on this device. Do not close the page!',
      adGerekli: 'Please write your name.', geriYuklendi: 'Your previous answers were restored.',
      dogru: 'True', yanlis: 'False', secin: 'Choose…', cevabin: 'Your answer', kelime: 'words',
      enAz: 'min.', enFazla: 'max.', hazirlik: 'Preparation', konusma: 'Speaking',
      hazirlikBasla: 'Start preparation', simdiKonus: 'Speak now', kaydiBitir: 'I am done',
      tekrarKaydet: 'Record again', kalanHak: 'tries left', mikYok: 'Recording is not possible. Speak to your teacher live.',
      kayitTamam: 'Recorded', tamamlandi: 'Done', saniye: 's', cevaplandi: 'answered',
      odak: 'Do not switch to other tabs or apps during the exam; it is recorded.',
      dosyaBuyuk: 'The recording did not fit in device storage. Download your file when you finish!',
      baskaKayit: 'Finish the current speaking task first.', hazirlikAtla: 'I am ready',
      kayitYok: 'This task is not recorded; speak to your teacher live.', dinle: 'Listen',
      jsYok: 'This exam needs JavaScript.',
      gonderiliyor: 'Sending your answers to your teacher…', gonderildi: 'Your answers were sent to your teacher.',
      gonderilemedi: 'Could not send. Check your internet connection and try again, or download the file and give it to your teacher.',
      yenidenBtn: 'Restart (teacher)', yenidenKod: 'Teacher code:', yenidenYanlis: 'Wrong code.', yenidenOnay: 'The answers on this device will be deleted and the exam will start over. Are you sure?',
      tekrarDene: 'Send again', yedekNotu: 'Your answers are also saved on this device. If your teacher asks, download the file.'
    },
    de: {
      basla: 'Prüfung starten', ad: 'Vor- und Nachname', no: 'Nummer', sinif: 'Klasse', sure: 'Zeit', dk: 'Min.',
      soru: 'Aufgabe', puan: 'Punkte', sinirsiz: 'Keine Zeitbegrenzung', soruSayisi: 'Aufgaben', kalan: 'Restzeit',
      bitir: 'Prüfung beenden', bitirOnayBos: '{n} Aufgaben sind leer. Trotzdem beenden?',
      bitirOnay: 'Möchtest du die Prüfung beenden? Danach kannst du nichts mehr ändern.',
      bitti: 'Prüfung beendet', sureDoldu: 'Die Zeit ist um. Deine Antworten wurden gespeichert.',
      indir: 'Antwortdatei herunterladen', paylas: 'Teilen', kopyala: 'Text kopieren', kopyalandi: 'Kopiert.',
      teslimNotu: 'Schick die Datei an deine Lehrkraft (Classroom, E-Mail, WhatsApp …). Deine Antworten bleiben auf diesem Gerät.',
      kaydedildi: 'Gespeichert', kaydedilemedi: 'Speichern nicht möglich. Seite nicht schließen!',
      adGerekli: 'Bitte schreib deinen Namen.', geriYuklendi: 'Deine Antworten wurden wiederhergestellt.',
      dogru: 'Richtig', yanlis: 'Falsch', secin: 'Wählen …', cevabin: 'Deine Antwort', kelime: 'Wörter',
      enAz: 'mind.', enFazla: 'max.', hazirlik: 'Vorbereitung', konusma: 'Sprechen',
      hazirlikBasla: 'Vorbereitung starten', simdiKonus: 'Jetzt sprechen', kaydiBitir: 'Fertig',
      tekrarKaydet: 'Neu aufnehmen', kalanHak: 'Versuche übrig', mikYok: 'Aufnahme nicht möglich. Sprich live mit deiner Lehrkraft.',
      kayitTamam: 'Aufgenommen', tamamlandi: 'Erledigt', saniye: 's', cevaplandi: 'beantwortet',
      odak: 'Wechsle während der Prüfung nicht in andere Tabs oder Apps; das wird gespeichert.',
      dosyaBuyuk: 'Die Aufnahme passt nicht in den Gerätespeicher. Lade am Ende unbedingt die Datei herunter!',
      baskaKayit: 'Beende zuerst die laufende Sprechaufgabe.', hazirlikAtla: 'Ich bin bereit',
      kayitYok: 'Diese Aufgabe wird nicht aufgenommen; sprich live mit deiner Lehrkraft.', dinle: 'Anhören',
      jsYok: 'Für diese Prüfung wird JavaScript benötigt.',
      gonderiliyor: 'Deine Antworten werden gesendet …', gonderildi: 'Deine Antworten wurden an deine Lehrkraft gesendet.',
      gonderilemedi: 'Senden nicht möglich. Prüfe die Internetverbindung und versuch es noch einmal oder lade die Datei herunter.',
      yenidenBtn: 'Neu starten (Lehrkraft)', yenidenKod: 'Lehrercode:', yenidenYanlis: 'Falscher Code.', yenidenOnay: 'Die Antworten auf diesem Gerät werden gelöscht und die Prüfung beginnt von vorn. Sicher?',
      tekrarDene: 'Erneut senden', yedekNotu: 'Deine Antworten sind auch auf diesem Gerät gespeichert. Auf Wunsch kannst du die Datei herunterladen.'
    }
  };
  var L = METIN[SINAV.arayuz] || METIN.tr;

  var CSS = [
    ':root{--zemin:#f3f1ec;--yuzey:#faf9f6;--metin:#26282b;--soluk:#6b6e72;--cizgi:#26282b;--ince:#c9c6bf;--vurgu:#ff6a13;--hata:#b3261e;',
    '--mono:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;--sans:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,Roboto,Arial,sans-serif;--d:52px}',
    '*{box-sizing:border-box;border-radius:0}html{-webkit-text-size-adjust:100%}',
    'body{margin:0;background:var(--zemin);color:var(--metin);font:17px/1.5 var(--sans);-webkit-tap-highlight-color:transparent}',
    'h1,h2,button,.mono{font-family:var(--mono);letter-spacing:.02em}',
    'h1{font-size:20px;margin:0;text-transform:uppercase}',
    '.ust{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 16px;background:var(--yuzey);border-bottom:1px solid var(--cizgi)}',
    '.ust .isaret{display:inline-block;width:12px;height:12px;background:var(--vurgu);margin-right:10px}',
    '.ust .bilgi{font-family:var(--mono);font-size:13px;text-align:right}',
    '.zaman{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}.zaman.az{color:var(--hata)}',
    '.ilerleme{height:4px;background:var(--ince)}.ilerleme>div{height:100%;width:0;background:var(--vurgu);transition:width .2s}',
    'main{max-width:780px;margin:0 auto;padding:16px 16px 120px}',
    '.panel{background:var(--yuzey);border:1px solid var(--cizgi);padding:16px;margin-bottom:16px}',
    '.panel.vurgu{border-left:6px solid var(--vurgu)}',
    '.etiket{display:block;font-family:var(--mono);font-size:12px;text-transform:uppercase;color:var(--soluk);margin:12px 0 6px}',
    '.soluk{color:var(--soluk)}.kucuk{font-size:14px}.pre{white-space:pre-wrap}',
    'input[type=text],textarea,select{width:100%;min-height:var(--d);padding:10px 12px;border:1px solid var(--cizgi);background:#fff;color:var(--metin);font:17px var(--sans);-webkit-appearance:none;appearance:none}',
    'textarea{min-height:140px;resize:vertical}',
    'input:disabled,textarea:disabled,select:disabled{background:#eeece7;color:var(--metin);opacity:1}',
    'button{-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:var(--d);padding:0 18px;border:1px solid var(--cizgi);background:var(--yuzey);color:var(--metin);font-size:15px;font-weight:700;text-transform:uppercase;cursor:pointer;touch-action:manipulation}',
    'button.ana{background:var(--vurgu);border-color:var(--vurgu);color:#1a1a1a}button:disabled{opacity:.4;cursor:default}',
    'button:active{background:var(--metin);color:var(--yuzey)}',
    ':focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}',
    '.satir{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.satir>*{flex:1 1 180px}',
    '.soru{background:var(--yuzey);border:1px solid var(--cizgi);padding:16px;margin-bottom:16px}',
    '.soru-ust{display:flex;justify-content:space-between;font-family:var(--mono);font-size:13px;color:var(--soluk);text-transform:uppercase;margin-bottom:6px}',
    '.soru-metin{font-weight:600;margin-bottom:12px;white-space:pre-wrap}',
    '.medya{margin:0 0 12px}.medya img{max-width:100%;height:auto;display:block;border:1px solid var(--ince)}.medya audio{width:100%}',
    '.secenekler{display:grid;gap:8px}',
    '.secenek{position:relative;display:flex;align-items:center;gap:12px;min-height:var(--d);padding:10px 12px;border:1px solid var(--cizgi);background:#fff;cursor:pointer}',
    '.secenek input{position:absolute;opacity:0;pointer-events:none}',
    '.secenek .harf{font-family:var(--mono);font-weight:700;width:32px;height:32px;flex:0 0 32px;display:flex;align-items:center;justify-content:center;border:1px solid var(--cizgi)}',
    '.secenek.secili{outline:2px solid var(--vurgu);outline-offset:-2px;border-color:var(--vurgu)}.secenek.secili .harf{background:var(--vurgu);border-color:var(--vurgu)}',
    '.secenek:focus-within{outline:3px solid var(--vurgu)}',
    '.bosluk-metin{line-height:2.4;white-space:pre-wrap}',
    '.bosluk-metin input{display:inline-block;width:9em;min-height:38px;padding:4px 8px;margin:0 2px;border:0;border-bottom:2px solid var(--cizgi);background:#fff;font:17px var(--sans)}',
    '.eslestir{display:grid;gap:8px}.eslestir .es{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:center;border-top:1px solid var(--ince);padding-top:8px}',
    '.eslestir .es:first-child{border-top:0;padding-top:0}',
    '.sayac-kelime{font-family:var(--mono);font-size:13px;margin-top:6px}.sayac-kelime.uyari{color:var(--hata)}',
    '.konusma{border:1px dashed var(--cizgi);padding:12px;background:#fff}',
    '.k-sayac{font-size:40px;font-weight:700;font-variant-numeric:tabular-nums}.k-sayac.kayit{color:var(--hata)}',
    '.k-faz{font-family:var(--mono);font-size:13px;text-transform:uppercase}',
    '.nokta{display:inline-block;width:10px;height:10px;background:var(--hata);margin-right:8px;animation:yan 1s infinite}@keyframes yan{50%{opacity:.2}}',
    'audio{width:100%;margin-top:8px}',
    '.bildirim{border:1px solid var(--cizgi);border-left:6px solid var(--vurgu);background:#fff;padding:12px 14px;margin-bottom:16px}',
    '.bildirim.hata{border-left-color:var(--hata)}',
    '.alt{position:fixed;left:0;right:0;bottom:0;background:var(--yuzey);border-top:1px solid var(--cizgi);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:center;justify-content:space-between;font-family:var(--mono);font-size:13px;z-index:5}',
    '[hidden]{display:none!important}',
    '@media(max-width:480px){h1{font-size:15px}.zaman{font-size:20px}main{padding:12px 10px 120px}.soru,.panel{padding:12px}}',
    '@media print{.ust,.alt,button{display:none!important}main{padding:0}}'
  ].join('\n');

  // ---------- yardımcılar ----------
  function h(etiket, oz, cocuklar) {
    var e = document.createElement(etiket);
    if (oz) Object.keys(oz).forEach(function (k) {
      var v = oz[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    (cocuklar || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return e;
  }
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function sureYaz(sn) { sn = Math.max(0, Math.ceil(sn)); return iki(Math.floor(sn / 60)) + ':' + iki(sn % 60); }
  function slug(s) {
    var m = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'ä': 'ae', 'ß': 'ss' };
    return String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıİöşüäß]/g, function (c) { return m[c] || c; })
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'ogrenci';
  }
  function kelimeSay(t) { var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }
  // Tohumlu karıştırma: aynı öğrencide sayfa yenilense de sıra değişmez.
  function rastgele(tohum) {
    var a = tohum >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function karistir(dizi, r) {
    var a = dizi.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---------- durum ----------
  var ANAHTAR = 'sinav:' + SINAV.id + ':' + SINAV.rev;
  var depoVar = (function () { try { localStorage.setItem('__s', '1'); localStorage.removeItem('__s'); return true; } catch (e) { return false; } })();
  var durum = null;
  try { durum = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); } catch (e) { durum = null; }
  var geriYuklendi = !!(durum && durum.baslangic);
  if (!durum || typeof durum !== 'object') {
    var tb = new Uint32Array(1);
    (window.crypto || window.msCrypto).getRandomValues(tb);
    durum = { ogrenci: { ad: '', no: '', sinif: '' }, cevaplar: {}, baslangic: null, bitis: null, tohum: tb[0], odakKaybi: 0, hak: {}, sureDoldu: false };
  }
  durum.hak = durum.hak || {};
  var depoUyari = '';
  var aktifKonusma = null; // { durdur: fn -> Promise }

  var sifirlandi = false;
  function kaydet() {
    if (sifirlandi) return;
    if (!depoVar) { depoUyari = L.kaydedilemedi; cizAlt(); return; }
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(durum));
      depoUyari = '';
    } catch (e) {
      // Ses kaydı büyükse sesler olmadan kaydetmeyi dene; ses bellekte kalır.
      try {
        var hafif = JSON.parse(JSON.stringify(durum));
        Object.keys(hafif.cevaplar).forEach(function (k) { if (hafif.cevaplar[k] && hafif.cevaplar[k].ses) hafif.cevaplar[k].ses = null; });
        localStorage.setItem(ANAHTAR, JSON.stringify(hafif));
        depoUyari = L.dosyaBuyuk;
      } catch (e2) { depoUyari = L.kaydedilemedi; }
    }
    cizAlt();
  }

  var r = rastgele(durum.tohum);
  var sorular = SINAV.karistirSoru ? karistir(SINAV.sorular, r) : SINAV.sorular.slice();
  var secenekSirasi = {};
  var sagSirasi = {};
  SINAV.sorular.forEach(function (q) {
    if (q.tur === 'secmeli') {
      var idx = q.secenekler.map(function (_, i) { return i; });
      secenekSirasi[q.id] = SINAV.karistirSecenek ? karistir(idx, r) : idx;
    }
    if (q.tur === 'eslestirme') sagSirasi[q.id] = karistir(q.sag, r);
  });

  // ---------- iskelet ----------
  // Arayüz dili sayfanın dili; soru alanları sınav dilinde işaretlenir (büyük harf, ekran okuyucu).
  document.documentElement.lang = SINAV.arayuz || 'tr';
  document.title = SINAV.baslik || 'Sınav';
  var stil = document.createElement('style');
  stil.textContent = CSS;
  document.head.appendChild(stil);
  if (!document.querySelector('meta[name=viewport]')) {
    document.head.appendChild(h('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }));
  }

  var zamanEl = h('div', { class: 'zaman', text: '' });
  var ilerlemeCubuk = h('div');
  var ust = h('header', { class: 'ust' }, [
    h('h1', {}, [h('span', { class: 'isaret' }), SINAV.baslik || '']),
    h('div', { class: 'bilgi' }, [zamanEl])
  ]);
  var main = h('main');
  var altMetin = h('span');
  var bitirBtn = h('button', { type: 'button', class: 'ana', text: L.bitir, onclick: function () { bitirIste(false); } });
  var alt = h('div', { class: 'alt', hidden: true }, [altMetin, bitirBtn]);
  document.body.textContent = '';
  document.body.appendChild(ust);
  document.body.appendChild(h('div', { class: 'ilerleme' }, [ilerlemeCubuk]));
  document.body.appendChild(main);
  document.body.appendChild(alt);

  // ---------- ekranlar ----------
  function girisCiz() {
    main.textContent = '';
    var hata = h('div', { class: 'bildirim hata', hidden: true });
    var ad = h('input', { type: 'text', id: 'f_ad', autocomplete: 'name', value: durum.ogrenci.ad });
    var no = h('input', { type: 'text', id: 'f_no', inputmode: 'numeric', autocomplete: 'off', value: durum.ogrenci.no });
    var sinif = h('input', { type: 'text', id: 'f_sinif', autocomplete: 'off', value: durum.ogrenci.sinif });
    var toplam = SINAV.sorular.reduce(function (t, q) { return t + q.puan; }, 0);
    main.appendChild(h('section', { class: 'panel vurgu' }, [
      h('h2', { text: SINAV.baslik }),
      SINAV.aciklama ? h('p', { class: 'pre', text: SINAV.aciklama }) : null,
      h('p', { class: 'mono kucuk soluk', text: SINAV.sorular.length + ' ' + L.soruSayisi + ' · ' + toplam + ' ' + L.puan + ' · ' +
        (SINAV.sure ? L.sure + ': ' + SINAV.sure + ' ' + L.dk : L.sinirsiz) }),
      h('p', { class: 'kucuk soluk', text: L.odak })
    ]));
    main.appendChild(h('section', { class: 'panel' }, [
      hata,
      h('label', { class: 'etiket', for: 'f_ad', text: L.ad }), ad,
      SINAV.alanlar.no ? h('label', { class: 'etiket', for: 'f_no', text: L.no }) : null, SINAV.alanlar.no ? no : null,
      SINAV.alanlar.sinif ? h('label', { class: 'etiket', for: 'f_sinif', text: L.sinif }) : null, SINAV.alanlar.sinif ? sinif : null,
      h('div', { style: 'margin-top:16px' }, [h('button', { type: 'button', class: 'ana', style: 'width:100%', text: L.basla, onclick: function () {
        if (!ad.value.trim()) { hata.hidden = false; hata.textContent = L.adGerekli; ad.focus(); return; }
        durum.ogrenci = { ad: ad.value.trim(), no: no.value.trim(), sinif: sinif.value.trim() };
        durum.baslangic = new Date().toISOString();
        kaydet();
        sinavCiz();
      } })])
    ]));
    ad.focus();
  }

  function medyaCiz(m) {
    if (!m || !m.veri) return null;
    if (/^image\//.test(m.tur)) return h('div', { class: 'medya' }, [h('img', { src: m.veri, alt: m.ad || '' })]);
    if (/^audio\//.test(m.tur)) return h('div', { class: 'medya' }, [h('audio', { controls: true, preload: 'metadata', src: m.veri })]);
    return null;
  }

  var kilitli = false;

  function cevapla(id, deger) {
    if (kilitli) return;
    durum.cevaplar[id] = deger;
    kaydet();
  }

  function soruCiz(q, sira) {
    var c = durum.cevaplar[q.id];
    var kutu = h('section', { class: 'soru', id: 'q_' + q.id }, [
      h('div', { class: 'soru-ust' }, [h('span', { text: L.soru + ' ' + sira }), h('span', { text: q.puan + ' ' + L.puan })]),
      q.metin ? h('div', { class: 'soru-metin', lang: SINAV.dil, text: q.metin }) : null,
      medyaCiz(q.medya)
    ]);

    if (q.tur === 'secmeli' || q.tur === 'dogruyanlis') {
      var secenekler = q.tur === 'secmeli'
        ? secenekSirasi[q.id].map(function (i) { return { deger: i, metin: q.secenekler[i] }; })
        : [{ deger: true, metin: L.dogru }, { deger: false, metin: L.yanlis }];
      var grup = h('div', { class: 'secenekler', role: 'radiogroup' });
      secenekler.forEach(function (s, konum) {
        var kimlik = q.id + '_' + konum;
        var input = h('input', { type: 'radio', name: q.id, id: kimlik, checked: c === s.deger, disabled: kilitli });
        var et = h('label', { class: 'secenek' + (c === s.deger ? ' secili' : ''), for: kimlik }, [
          input, h('span', { class: 'harf', text: q.tur === 'secmeli' ? String.fromCharCode(65 + konum) : (s.deger ? '✓' : '✗') }), h('span', { lang: q.tur === 'secmeli' ? SINAV.dil : null, text: s.metin })
        ]);
        input.addEventListener('change', function () {
          Array.prototype.forEach.call(grup.querySelectorAll('.secenek'), function (e) { e.classList.remove('secili'); });
          et.classList.add('secili');
          cevapla(q.id, s.deger);
        });
        grup.appendChild(et);
      });
      kutu.appendChild(grup);
    }

    if (q.tur === 'bosluk') {
      var degerler = Array.isArray(c) ? c.slice() : [];
      var p = h('div', { class: 'bosluk-metin', lang: SINAV.dil });
      var no = 0;
      q.parcalar.forEach(function (parca) {
        if (parca !== null) { p.appendChild(document.createTextNode(parca)); return; }
        var i = no++;
        var inp = h('input', { type: 'text', value: degerler[i] || '', 'aria-label': L.cevabin + ' ' + (i + 1), autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', disabled: kilitli });
        inp.addEventListener('input', function () { degerler[i] = inp.value; cevapla(q.id, degerler.slice()); });
        p.appendChild(inp);
      });
      kutu.appendChild(p);
    }

    if (q.tur === 'eslestirme') {
      var secim = Array.isArray(c) ? c.slice() : [];
      var liste = h('div', { class: 'eslestir', lang: SINAV.dil });
      q.sol.forEach(function (sol, i) {
        var sel = h('select', { 'aria-label': sol, disabled: kilitli }, [h('option', { value: '', text: L.secin })]);
        sagSirasi[q.id].forEach(function (sag) { sel.appendChild(h('option', { value: sag, text: sag })); });
        sel.value = secim[i] || '';
        sel.addEventListener('change', function () { secim[i] = sel.value || null; cevapla(q.id, secim.slice()); });
        liste.appendChild(h('div', { class: 'es' }, [h('div', { text: sol }), sel]));
      });
      kutu.appendChild(liste);
    }

    if (q.tur === 'kisa') {
      var k = h('input', { type: 'text', value: c || '', placeholder: L.cevabin, 'aria-label': L.cevabin, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', disabled: kilitli });
      k.addEventListener('input', function () { cevapla(q.id, k.value); });
      kutu.appendChild(k);
    }

    if (q.tur === 'uzun') {
      var ta = h('textarea', { placeholder: L.cevabin, 'aria-label': L.cevabin, spellcheck: 'false', autocorrect: 'off', autocapitalize: 'sentences', disabled: kilitli });
      ta.value = c || '';
      var sayac = h('div', { class: 'sayac-kelime' });
      var sinir = [];
      if (q.minKelime) sinir.push(L.enAz + ' ' + q.minKelime);
      if (q.maxKelime) sinir.push(L.enFazla + ' ' + q.maxKelime);
      var guncelle = function () {
        var n = kelimeSay(ta.value);
        sayac.textContent = n + ' ' + L.kelime + (sinir.length ? ' (' + sinir.join(', ') + ')' : '');
        sayac.classList.toggle('uyari', (q.minKelime && n < q.minKelime) || (q.maxKelime && n > q.maxKelime));
      };
      ta.addEventListener('input', function () { guncelle(); cevapla(q.id, ta.value); });
      guncelle();
      kutu.appendChild(ta);
      kutu.appendChild(sayac);
    }

    if (q.tur === 'konusma') kutu.appendChild(konusmaCiz(q));
    return kutu;
  }

  function konusmaCiz(q) {
    var alan = h('div', { class: 'konusma' });
    var faz = h('div', { class: 'k-faz' });
    var sayac = h('div', { class: 'k-sayac' });
    var dugme = h('button', { type: 'button', class: 'ana' });
    var atla = h('button', { type: 'button', hidden: true });
    var bilgi = h('div', { class: 'kucuk soluk', style: 'margin-top:8px' });
    var oynatici = h('div');
    alan.appendChild(h('div', { class: 'mono kucuk soluk', text: (q.hazirlik ? L.hazirlik + ': ' + q.hazirlik + ' ' + L.saniye + ' · ' : '') + L.konusma + ': ' + q.konusmaSure + ' ' + L.saniye }));
    alan.appendChild(faz);
    alan.appendChild(sayac);
    alan.appendChild(h('div', { class: 'satir', style: 'margin-top:8px' }, [dugme, atla]));
    alan.appendChild(bilgi);
    alan.appendChild(oynatici);

    function cizDurum() {
      var c = durum.cevaplar[q.id];
      var kullanilan = durum.hak[q.id] || 0;
      var kalan = q.hak - kullanilan;
      oynatici.textContent = '';
      if (c && c.ses) oynatici.appendChild(h('audio', { controls: true, preload: 'metadata', src: c.ses }));
      faz.textContent = c && c.tamamlandi ? (c.ses ? L.kayitTamam : L.tamamlandi) + (c.sure ? ' · ' + c.sure + ' ' + L.saniye : '') : '';
      sayac.textContent = '';
      sayac.classList.remove('kayit');
      atla.hidden = true;
      dugme.hidden = kilitli || kalan <= 0;
      dugme.disabled = false;
      dugme.textContent = c ? L.tekrarKaydet + ' · ' + kalan + ' ' + L.kalanHak : (q.hazirlik ? L.hazirlikBasla : L.simdiKonus);
      if (!q.kayit && !bilgi.textContent) bilgi.textContent = L.kayitYok;
    }

    function geriSay(sn, etiket, kayitMi, erkenMetin) {
      return new Promise(function (coz) {
        var bas = Date.now();
        var bitti = false;
        faz.textContent = '';
        if (kayitMi) faz.appendChild(h('span', { class: 'nokta' }));
        faz.appendChild(document.createTextNode(etiket));
        sayac.classList.toggle('kayit', !!kayitMi);
        atla.hidden = false;
        atla.textContent = erkenMetin;
        function son() {
          if (bitti) return;
          bitti = true;
          clearInterval(t);
          atla.onclick = null;
          coz(Math.round((Date.now() - bas) / 1000));
        }
        atla.onclick = son;
        var t = setInterval(function () {
          var kalan = sn - (Date.now() - bas) / 1000;
          sayac.textContent = sureYaz(kalan);
          if (kalan <= 0) son();
        }, 200);
        sayac.textContent = sureYaz(sn);
        aktifKonusma = { durdur: function () { son(); } };
      });
    }

    function sesAc() {
      if (!q.kayit || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') return Promise.resolve(null);
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (akis) {
        var turler = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
        var tur = '';
        for (var i = 0; i < turler.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(turler[i])) { tur = turler[i]; break; }
        var opt = { audioBitsPerSecond: 32000 };
        if (tur) opt.mimeType = tur;
        var kayitci = new MediaRecorder(akis, opt);
        var parca = [];
        kayitci.ondataavailable = function (e) { if (e.data && e.data.size) parca.push(e.data); };
        return {
          basla: function () { kayitci.start(1000); },
          bitir: function () {
            return new Promise(function (coz) {
              kayitci.onstop = function () {
                akis.getTracks().forEach(function (t) { t.stop(); });
                if (!parca.length) { coz(null); return; }
                var blob = new Blob(parca, { type: kayitci.mimeType || tur || 'audio/webm' });
                var fr = new FileReader();
                fr.onload = function () { coz({ veri: String(fr.result), tur: blob.type }); };
                fr.onerror = function () { coz(null); };
                fr.readAsDataURL(blob);
              };
              if (kayitci.state !== 'inactive') kayitci.stop(); else kayitci.onstop();
            });
          }
        };
      }).catch(function () { return null; });
    }

    dugme.addEventListener('click', function () {
      if (kilitli) return;
      if (aktifKonusma) { alert(L.baskaKayit); return; }
      durum.hak[q.id] = (durum.hak[q.id] || 0) + 1;
      kaydet();
      dugme.hidden = true;
      bilgi.textContent = '';
      var kayitci = null;
      // Mikrofon iznini hazırlıktan önce iste ki konuşma süresi izin penceresinde harcanmasın.
      sesAc().then(function (k) {
        kayitci = k;
        if (q.kayit && !k) bilgi.textContent = L.mikYok;
        return q.hazirlik ? geriSay(q.hazirlik, L.hazirlik, false, L.hazirlikAtla) : 0;
      }).then(function () {
        if (kilitli) return 0; // sınav hazırlık sırasında bitti
        if (kayitci) kayitci.basla();
        return geriSay(q.konusmaSure, L.konusma, !!kayitci, L.kaydiBitir);
      }).then(function (gecen) {
        return (kayitci ? kayitci.bitir() : Promise.resolve(null)).then(function (ses) {
          durum.cevaplar[q.id] = { tamamlandi: !!(gecen || ses), sure: gecen, ses: ses ? ses.veri : null, sesTuru: ses ? ses.tur : null };
          aktifKonusma = null;
          kaydet();
          cizIlerleme();
          cizDurum();
        });
      });
    });

    cizDurum();
    return alan;
  }

  function cevapliMi(q) {
    var c = durum.cevaplar[q.id];
    if (c == null) return false;
    if (q.tur === 'bosluk' || q.tur === 'eslestirme') return Array.isArray(c) && c.some(function (x) { return x != null && String(x).trim() !== ''; });
    if (q.tur === 'konusma') return !!(c && c.tamamlandi);
    if (typeof c === 'string') return c.trim() !== '';
    return true;
  }

  function cizIlerleme() {
    var n = sorular.filter(cevapliMi).length;
    ilerlemeCubuk.style.width = (sorular.length ? 100 * n / sorular.length : 0) + '%';
    altMetin.textContent = n + ' / ' + sorular.length + ' ' + L.cevaplandi + ' · ' + (depoUyari || L.kaydedildi);
  }
  function cizAlt() { cizIlerleme(); }

  function sinavCiz() {
    main.textContent = '';
    alt.hidden = false;
    if (geriYuklendi) { main.appendChild(h('div', { class: 'bildirim', text: L.geriYuklendi })); geriYuklendi = false; }
    main.appendChild(h('section', { class: 'panel vurgu' }, [
      h('div', { class: 'mono kucuk', text: durum.ogrenci.ad + (durum.ogrenci.no ? ' · ' + durum.ogrenci.no : '') + (durum.ogrenci.sinif ? ' · ' + durum.ogrenci.sinif : '') }),
      SINAV.aciklama ? h('p', { class: 'pre', style: 'margin:8px 0 0', text: SINAV.aciklama }) : null
    ]));
    sorular.forEach(function (q, i) { main.appendChild(soruCiz(q, i + 1)); });
    cizIlerleme();
    saatBaslat();
  }

  var saat = null;
  function saatBaslat() {
    if (!SINAV.sure) { zamanEl.textContent = ''; return; }
    var bitis = new Date(durum.baslangic).getTime() + SINAV.sure * 60000;
    function tik() {
      var kalan = (bitis - Date.now()) / 1000;
      zamanEl.textContent = sureYaz(kalan);
      zamanEl.classList.toggle('az', kalan < 120);
      if (kalan <= 0) { clearInterval(saat); bitirIste(true); }
    }
    clearInterval(saat);
    saat = setInterval(tik, 500);
    tik();
  }

  function bitirIste(sureDoldu) {
    if (kilitli) return;
    if (!sureDoldu) {
      var bos = sorular.filter(function (q) { return !cevapliMi(q); }).length;
      if (!confirm(bos ? L.bitirOnayBos.replace('{n}', bos) : L.bitirOnay)) return;
    }
    var bekle = aktifKonusma ? (aktifKonusma.durdur(), new Promise(function (c) { setTimeout(c, 1500); })) : Promise.resolve();
    kilitli = true;
    bekle.then(function () {
      clearInterval(saat);
      durum.bitis = new Date().toISOString();
      durum.sureDoldu = !!sureDoldu;
      kaydet();
      bittiCiz();
    });
  }

  function cevapNesnesi() {
    var cevaplar = {};
    SINAV.sorular.forEach(function (q) { cevaplar[q.id] = durum.cevaplar[q.id] == null ? null : durum.cevaplar[q.id]; });
    var bas = new Date(durum.baslangic).getTime();
    var bit = new Date(durum.bitis || Date.now()).getTime();
    return {
      tur: 'sinav-cevap', surum: 1,
      sinavId: SINAV.id, rev: SINAV.rev, sinavBaslik: SINAV.baslik,
      ogrenci: durum.ogrenci,
      baslangic: durum.baslangic, bitis: durum.bitis,
      sureSn: Math.round((bit - bas) / 1000),
      sureDoldu: !!durum.sureDoldu,
      odakKaybi: durum.odakKaybi || 0,
      cevaplar: cevaplar
    };
  }

  function dosya() {
    var metin = JSON.stringify(cevapNesnesi());
    return { ad: 'cevap_' + slug(SINAV.baslik) + '_' + slug(durum.ogrenci.ad) + '.json', metin: metin };
  }

  function indir() {
    var d = dosya();
    var url = URL.createObjectURL(new Blob([d.metin], { type: 'application/json' }));
    var a = h('a', { href: url, download: d.ad });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  function paylas() {
    var d = dosya();
    try {
      var f = new File([d.metin], d.ad, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: SINAV.baslik }).catch(function (e) { if (!e || e.name !== 'AbortError') indir(); });
        return;
      }
    } catch (e) { /* paylaşım yok */ }
    indir();
  }

  function kopyala(not) {
    var metin = dosya().metin;
    var bitti = function () { not.textContent = L.kopyalandi; };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(metin).then(bitti, function () { eskiKopya(); }); return; }
    eskiKopya();
    function eskiKopya() {
      var t = h('textarea', { readonly: true, style: 'position:fixed;opacity:0' });
      t.value = metin;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); bitti(); } catch (e) { /* yok */ }
      t.remove();
    }
  }

  // Öğretmen kodu (yalnızca özeti dosyada) doğruysa bu cihazdaki durumu silip sınavı baştan açar.
  function kodOzeti(metin) {
    var x = 0x811c9dc5;
    for (var i = 0; i < metin.length; i++) { x ^= metin.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    return ('0000000' + x.toString(16)).slice(-8);
  }
  function yenidenBaslat() {
    var kod = window.prompt(L.yenidenKod, '');
    if (kod === null) return;
    if (kodOzeti('yeniden|' + SINAV.id + '|' + String(kod).trim()) !== SINAV.yeniden) { window.alert(L.yenidenYanlis); return; }
    if (!window.confirm(L.yenidenOnay)) return;
    sifirlandi = true;
    try { localStorage.removeItem(ANAHTAR); } catch (e) { /* depo yok */ }
    location.reload();
  }

  function bittiCiz() {
    kilitli = true;
    alt.hidden = true;
    zamanEl.textContent = '';
    main.textContent = '';
    var not = h('p', { class: 'mono kucuk' });
    var n = sorular.filter(cevapliMi).length;
    var gonderDurum = h('div', { class: 'bildirim', hidden: true });
    var tekrarBtn = h('button', { type: 'button', class: 'ana', text: L.tekrarDene, hidden: true, onclick: function () { gonder(); } });
    main.appendChild(h('section', { class: 'panel vurgu' }, [
      h('h2', { text: L.bitti }),
      durum.sureDoldu ? h('p', { text: L.sureDoldu }) : null,
      h('p', { class: 'mono kucuk', text: durum.ogrenci.ad + ' · ' + n + ' / ' + sorular.length + ' ' + L.cevaplandi }),
      SINAV.gonder ? gonderDurum : null,
      SINAV.gonder ? tekrarBtn : null,
      h('p', { text: SINAV.gonder ? L.yedekNotu : L.teslimNotu }),
      depoUyari ? h('div', { class: 'bildirim hata', text: depoUyari }) : null,
      h('div', { class: 'satir' }, [
        h('button', { type: 'button', class: SINAV.gonder ? '' : 'ana', text: L.indir, onclick: indir }),
        navigator.share ? h('button', { type: 'button', text: L.paylas, onclick: paylas }) : null,
        h('button', { type: 'button', text: L.kopyala, onclick: function () { kopyala(not); } })
      ]),
      not,
      SINAV.yeniden ? h('button', { type: 'button', class: 'kucuk', text: L.yenidenBtn, onclick: yenidenBaslat }) : null
    ]));
    sorular.forEach(function (q, i) { main.appendChild(soruCiz(q, i + 1)); });
    ilerlemeCubuk.style.width = '100%';

    // Otomatik gönderim: öğretmenin Apps Script adresine POST. text/plain → CORS ön isteği yok.
    function gonder() {
      gonderDurum.hidden = false;
      gonderDurum.classList.remove('hata');
      gonderDurum.textContent = L.gonderiliyor;
      tekrarBtn.hidden = true;
      fetch(SINAV.gonder, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(cevapNesnesi()),
        redirect: 'follow'
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error(j && j.hata);
        durum.gonderildi = new Date().toISOString();
        kaydet();
        goster();
      }).catch(function () {
        gonderDurum.classList.add('hata');
        gonderDurum.textContent = L.gonderilemedi;
        tekrarBtn.hidden = false;
      });
    }
    function goster() {
      var t = new Date(durum.gonderildi);
      gonderDurum.hidden = false;
      gonderDurum.classList.remove('hata');
      gonderDurum.textContent = '✓ ' + L.gonderildi + ' (' + iki(t.getHours()) + ':' + iki(t.getMinutes()) + ')';
    }
    if (SINAV.gonder) {
      if (durum.gonderildi) goster(); else gonder();
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && durum.baslangic && !durum.bitis) { durum.odakKaybi = (durum.odakKaybi || 0) + 1; kaydet(); }
  });
  window.addEventListener('beforeunload', function (e) {
    if (durum.baslangic && !durum.bitis && aktifKonusma) { e.preventDefault(); e.returnValue = ''; }
  });

  if (durum.bitis) bittiCiz();
  else if (durum.baslangic) sinavCiz();
  else girisCiz();
};
