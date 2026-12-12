/**
 * Sınıf QR · cevap toplama (Google Apps Script web uygulaması)
 *
 * Öğrencinin sınav sayfası bitince cevap JSON'unu buraya POST eder; satır olarak
 * "Cevaplar" sayfasına yazılır, ses kayıtları Drive'daki "Sinif_qr ses kayitlari"
 * klasörüne dosya olarak kaydedilir. Değerlendirme sayfası öğretmen anahtarıyla
 * GET yapıp cevapları çeker.
 *
 * Kurulum: README'deki "Otomatik gönderim" bölümüne bak. Özetle:
 *   1. Bu kodu bir Google E-Tablo'nun Uzantılar → Apps Script'ine yapıştır.
 *   2. Üstte "kurulum" fonksiyonunu seçip Çalıştır (izin ister). Öğretmen anahtarı
 *      "Ayarlar" sayfasının B1 hücresine yazılır.
 *   3. Dağıt → Yeni dağıtım → Web uygulaması; Erişim: "Herkes". Çıkan /exec adresini
 *      sınav oluşturucudaki "Otomatik gönderim adresi" alanına yapıştır.
 */

// Bağımsız betik olarak kurduysan cevapların yazılacağı e-tablonun kimliğini buraya yaz
// (adres çubuğundaki /d/ ile /edit arasındaki kısım). E-tablodan açtıysan boş bırak.
var E_TABLO_ID = '';
var CEVAP_SAYFASI = 'Cevaplar';
var AYAR_SAYFASI = 'Ayarlar';
var SES_KLASORU = 'Sinif_qr ses kayitlari';
var PARCA = 45000; // bir hücre en fazla 50.000 karakter alır
var BASLIK = ['zaman', 'sinavId', 'sinav', 'ad', 'no', 'sinif', 'kayitId', 'json'];

function kurulum() {
  var ss = eTablo();
  var c = ss.getSheetByName(CEVAP_SAYFASI) || ss.insertSheet(CEVAP_SAYFASI);
  if (c.getLastRow() === 0) c.appendRow(BASLIK);
  c.setFrozenRows(1);
  var a = ss.getSheetByName(AYAR_SAYFASI) || ss.insertSheet(AYAR_SAYFASI);
  var ozellik = PropertiesService.getScriptProperties();
  var anahtar = ozellik.getProperty('OGRETMEN_ANAHTARI');
  if (!anahtar) {
    anahtar = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    ozellik.setProperty('OGRETMEN_ANAHTARI', anahtar);
  }
  a.getRange('A1:B1').setValues([['Öğretmen anahtarı', anahtar]]);
  a.getRange('A2').setValue('Bu anahtarı yalnızca değerlendirme sayfasına gir. Öğrencilerle paylaşma.');
  sesKlasoru();
  Logger.log('Öğretmen anahtarı: ' + anahtar);
}

function doPost(e) {
  var kilit = LockService.getScriptLock();
  try {
    var o = JSON.parse(e.postData.contents);
    if (!o || o.tur !== 'sinav-cevap' || !o.sinavId || typeof o.cevaplar !== 'object') {
      return cikti({ ok: false, hata: 'Tanınmayan biçim' });
    }
    var og = o.ogrenci || {};
    var kayitId = Utilities.getUuid();
    // Ses kayıtlarını Drive'a taşı; JSON'da yalnızca dosya kimliği kalsın.
    Object.keys(o.cevaplar).forEach(function (k) {
      var c = o.cevaplar[k];
      if (c && typeof c.ses === 'string' && c.ses.indexOf('data:') === 0) {
        var m = c.ses.match(/^data:([^;,]+)[^,]*,(.*)$/);
        if (!m) { c.ses = null; return; }
        var uzanti = /mp4/.test(m[1]) ? 'm4a' : (/ogg/.test(m[1]) ? 'ogg' : 'webm');
        var ad = [o.sinavId, og.sinif || '', og.no || '', og.ad || 'adsiz', k].join('_').replace(/[^\w\-]+/g, '-') + '.' + uzanti;
        var dosya = sesKlasoru().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], ad));
        c.ses = 'drive:' + dosya.getId();
      }
    });
    var json = JSON.stringify(o);
    var satir = [new Date(), String(o.sinavId), String(o.sinavBaslik || ''), String(og.ad || ''), String(og.no || ''), String(og.sinif || ''), kayitId];
    for (var i = 0; i < json.length; i += PARCA) satir.push(json.slice(i, i + PARCA));
    kilit.waitLock(30000);
    var sayfa = cevapSayfasi();
    satir = satir.map(function (v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; });
    if (satir.length > sayfa.getMaxColumns()) sayfa.insertColumnsAfter(sayfa.getMaxColumns(), satir.length - sayfa.getMaxColumns());
    var r = sayfa.getLastRow() + 1;
    if (r > sayfa.getMaxRows()) sayfa.insertRowsAfter(sayfa.getMaxRows(), 100);
    var aralik = sayfa.getRange(r, 1, 1, satir.length);
    aralik.setNumberFormat('@'); // "007" gibi numaralar sayıya dönüşmesin
    sayfa.getRange(r, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    aralik.setValues([satir]);
    return cikti({ ok: true, kayitId: kayitId });
  } catch (err) {
    return cikti({ ok: false, hata: String(err) });
  } finally {
    try { kilit.releaseLock(); } catch (x) { /* kilit alınmadıysa */ }
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var anahtar = PropertiesService.getScriptProperties().getProperty('OGRETMEN_ANAHTARI');
  if (!p.anahtar) return cikti({ ok: true, durum: 'Sınıf QR cevap toplama çalışıyor.' });
  if (!anahtar || p.anahtar !== anahtar) return cikti({ ok: false, hata: 'Öğretmen anahtarı yanlış.' });
  var sayfa = cevapSayfasi();
  var son = sayfa.getLastRow();
  if (son < 2) return cikti({ ok: true, cevaplar: [] });
  var veri = sayfa.getRange(2, 1, son - 1, sayfa.getLastColumn()).getValues();
  var sonuc = [];
  veri.forEach(function (r) {
    if (p.sinav && String(r[1]) !== p.sinav) return;
    var json = r.slice(7).join('');
    if (json.charAt(0) === "'") json = json.slice(1);
    try {
      var o = JSON.parse(json);
      if (p.ses === '1') {
        Object.keys(o.cevaplar || {}).forEach(function (k) {
          var c = o.cevaplar[k];
          if (c && typeof c.ses === 'string' && c.ses.indexOf('drive:') === 0) {
            try {
              var blob = DriveApp.getFileById(c.ses.slice(6)).getBlob();
              c.ses = 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
            } catch (x) { c.ses = null; }
          }
        });
      }
      o._kayitId = r[6];
      sonuc.push(o);
    } catch (x) { /* bozuk satırı atla */ }
  });
  return cikti({ ok: true, cevaplar: sonuc });
}

function eTablo() {
  return E_TABLO_ID ? SpreadsheetApp.openById(E_TABLO_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function cevapSayfasi() {
  var ss = eTablo();
  var s = ss.getSheetByName(CEVAP_SAYFASI);
  if (!s) { s = ss.insertSheet(CEVAP_SAYFASI); s.appendRow(BASLIK); s.setFrozenRows(1); }
  return s;
}

function sesKlasoru() {
  var it = DriveApp.getFoldersByName(SES_KLASORU);
  return it.hasNext() ? it.next() : DriveApp.createFolder(SES_KLASORU);
}

function cikti(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
