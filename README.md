# Sınıf QR

Sınıfta grup konuşması, kısa test ve dil sınavları (Almanca, İngilizce) için GitHub Pages'te veya Firebase Hosting'de çalışan araçlar. Sade HTML/CSS/JS ile yazıldı: derleme adımı, sunucu, giriş ve veritabanı yok. Bütün veriler öğretmenin ve öğrencinin cihazında kalır.

## Sayfalar

- **tahta.html**: Konu, grup sayısı ve süreyi seçersin. Her grup için etiketli bir QR kod, konuşma konusu ve geri sayım gösterir.
- **ogrenci.html**: QR ile açılır (`?g=grup&k=konu&o=oturum`). Öğrenci adını yazar, grup görevini görür, testi çözer ve cevapları JSON olarak paylaşır ya da indirir.
- **ogretmen.html**: Grup testinin cevap JSON'larını ve cevap anahtarını yükler, puanlar, CSV indirir.
- **olustur.html**: Sınav oluşturucu (aşağıda).
- **degerlendir.html**: Sınav notlandırma (aşağıda).

## Sınav akışı

1. **Oluştur** (`olustur.html`): Başlık, dil, süre ve soruları gir. Taslaklar tarayıcıda otomatik kaydedilir.
   Soru türleri:
   - `secmeli` çoktan seçmeli (seçenekler karıştırılabilir)
   - `dogruyanlis` doğru / yanlış (Richtig/Falsch, True/False)
   - `bosluk` boşluk doldurma: `Ich [[komme|komm]] aus der Türkei.`
   - `eslestirme` eşleştirme (isteğe bağlı çeldiricilerle)
   - `kisa` kısa cevap (kabul listesiyle otomatik, liste boşsa elle)
   - `uzun` yazma (kelime sınırı, rubrikle elle)
   - `konusma` konuşma: hazırlık + konuşma süresi, mikrofonla ses kaydı, rubrikle elle

   Her soruya resim veya ses (dinleme) eklenebilir. "Örnek: Almanca / İngilizce" düğmeleri hazır bir sınav açar.
2. **Çıktılar**:
   - **Öğrenci HTML** (`sinav_xxx.html`): Tek, bağımsız dosya. İçinde CSS, JS ve sorular var; **doğru cevaplar yok**. İnternetsiz de açılır; e-posta, Classroom veya WhatsApp ile gönderebilir, `sinavlar/` klasörüne koyup link/QR verebilirsin.
   - **Anahtar JSON** (`sinav_xxx_anahtar.json`): Sınavın tam tanımı ve cevapları. Sende kalsın, repoya koyma (`.gitignore` engeller). Oluşturucuda "JSON'dan aç" ile yeniden düzenlenir.
3. **Öğrenci**: Adını yazar, süre başlar, cevaplar her değişiklikte cihazda saklanır (sayfa yenilense de kaybolmaz). Bitirince `cevap_xxx_ad.json` dosyasını indirir/paylaşır ya da metni kopyalar. Başka sekmeye geçiş sayısı da dosyaya yazılır.
4. **Değerlendir** (`degerlendir.html`): Anahtar JSON'u ve tüm cevap JSON'larını seç ya da sürükle-bırak (kopyalanan metin yapıştırılabilir). Seçmeli, D/Y, boşluk, eşleştirme ve kabul listeli kısa cevaplar otomatik puanlanır. Yazma ve konuşmayı rubrikle puanlar, ses kayıtlarını dinlersin; istediğin otomatik puanı da değiştirebilirsin. Not listesi CSV (Excel'de Türkçe açılır), soru analizi, öğrenci bazında yazdırma ve değerlendirme yedeği var.

Elle verilen puanlar tarayıcıda sınav kimliğiyle saklanır; başka cihaza "Değerlendirme yedeği" dosyasıyla taşınır.

## Otomatik gönderim (QR → sonuçlar öğretmene)

Öğrenci sınavı bitirince cevaplar Google E-Tablona otomatik düşer; dosya indirme yedek olarak kalır.

1. [script.new](https://script.new) ile yeni Apps Script projesi aç, `apps-script/Kod.gs` içeriğini yapıştır. `E_TABLO_ID` satırına cevapların yazılacağı E-Tablo'nun kimliğini yaz (adres çubuğundaki `/d/` ile `/edit` arası).
2. `kurulum` işlevini çalıştır, izin ver. E-Tablo'da **Cevaplar** ve **Ayarlar** sayfaları oluşur; **Ayarlar → B1** öğretmen anahtarındır (öğrencilerle paylaşma).
3. **Dağıt → Yeni dağıtım → Web uygulaması**, "Şu kullanıcı olarak çalıştır: Ben", "Erişimi olanlar: Herkes". Çıkan `…/exec` adresini kopyala.
4. Oluşturucuda sınavın **Otomatik gönderim adresi** alanına bu adresi yaz, öğrenci HTML'ini indirip `sinavlar/` klasörüne koy, QR'ı paylaş.
5. **Değerlendir** sayfasında anahtar JSON'u yükle, "Çevrimiçi cevaplar" bölümüne adresi ve öğretmen anahtarını gir, **Cevapları getir** (istersen 30 sn'de bir otomatik yenilenir).

**Öğretmen girişi:** Ana sayfa, Tahta, Öğretmen, Oluştur, Değerlendir ve QR sayfaları öğretmen anahtarı Apps Script'te doğrulanmadan açılmaz (`js/ogretmen-kapisi.js`; varsayılan adres dosyanın başında). Anahtar her cihazda bir kez girilir; "Kilitle" düğmesi o cihazdan siler. Öğrenci sayfaları (`ogrenci.html`, `sinavlar/*.html`) açıktır. Depo herkese açık olduğundan sayfaların kodu görülebilir; asıl koruma sunucudadır: cevaplar yalnızca doğru anahtarla verilir, cevap anahtarı JSON'ları yalnızca senin cihazındadır.

**Tekrar deneme:** Oluşturucuda "Yeniden başlatma kodu" (4–8 rakam) verirsen, sınavı bitiren öğrencinin ekranında "Yeniden başlat (öğretmen)" düğmesi çıkar; kodu sen girince o cihazda sınav baştan başlar. Öğrenci dosyasında kodun kendisi değil özeti durur. Değerlendirmede her öğrencinin (ad + numara) en son denemesi sayılır.

Ses kayıtları Drive'da "Sinif_qr ses kayitlari" klasörüne kaydedilir. `Kod.gs`'i değiştirirsen **Dağıtımları yönet → Düzenle → Yeni sürüm** ile yeniden yayınla; adres aynı kalır.

## Yayınlama

### GitHub Pages
Repo ayarlarında **Settings → Pages → Branch: main / root**. Adres: `https://KULLANICI.github.io/Sinif_qr/`.
Öğretmen sayfaları (`olustur`, `degerlendir`, `ogretmen`) herkese açık bir adreste olsa da içlerinde gizli veri yoktur: anahtarlar ve cevaplar sadece senin cihazından yüklenir. Sayfalar arama motorlarına kapalıdır (`noindex`).

### Firebase Hosting
```
npm install -g firebase-tools
firebase login
firebase use --add        # projeni seç
firebase deploy --only hosting
```
`firebase.json` hazır: kök klasörü yayınlar, `*_anahtar.json`, öğrenci cevapları ve gizli dosyaları yüklemez.

## İçerik (grup etkinliği)

Konular, grup görevleri ve sorular `data/icerik.json` dosyasında. Soru türleri: `secmeli` ve `kisa`. Grup testinin anahtar biçimi için `ornek/ornek-anahtar-SAHTE.json` dosyasına bak.

QR kütüphanesi: `vendor/qrcode.js` (qrcode-generator, Kazuhiko Arase, MIT lisansı).
