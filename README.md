# Sınıf QR

Sınıfta grup konuşması ve kısa test için GitHub Pages'te çalışan proof of concept. Sade HTML/CSS/JS ile yazıldı: derleme adımı, sunucu, giriş ve veritabanı yok.

## Sayfalar

- **tahta.html**: Konu, grup sayısı ve süreyi seçersin. Her grup için etiketli bir QR kod, konuşma konusu ve geri sayım gösterir.
- **ogrenci.html**: QR ile açılır (`?g=grup&k=konu&o=oturum`). Öğrenci adını yazar, grup görevini görür, testi çözer ve cevapları JSON olarak paylaşır ya da indirir. Cevaplar cihazda (localStorage) saklanır, sayfa yenilense de kaybolmaz.
- **ogretmen.html**: Birden çok cevap JSON'unu ve cevap anahtarını cihazdan yüklersin. Puanlar, grup ve öğrenci tablolarını gösterir, CSV indirir. Dosyalar hiçbir yere gönderilmez.

## İçerik

Konular, grup görevleri ve sorular `data/icerik.json` dosyasında. GitHub'da dosyayı açıp kalem simgesiyle telefondan düzenleyebilirsin. Soru türleri: `secmeli` (seçenekli) ve `kisa` (yazılı).

## Cevap anahtarı

Gerçek anahtarı repoya koyma, kendi cihazında tut. Biçim için `ornek/ornek-anahtar-SAHTE.json` dosyasına bak; bu dosya gerçek cevapları içermez. Anahtarda yer almayan sorular (örneğin açık uçlu olanlar) puanlanmaz ama CSV'de görünür.

QR kütüphanesi: `vendor/qrcode.js` (qrcode-generator, Kazuhiko Arase, MIT lisansı).
