# steam-saat

Steam'de bir oyuna sağ tıklayınca çıkan menüye **Saati değiştir** seçeneğini ekler.

Yalnızca **senin ekranında** görünen süreyi değiştirir. Gerçek süre Steam sunucularında kalır; profiline bakanlar gerçek saati görür.

## Gerekenler

- Windows ve Steam masaüstü istemcisi
- [Node.js](https://nodejs.org) 22 veya üstü
- Steam klasöründe `.cef-enable-remote-debugging` adlı boş bir dosya (ekledikten sonra Steam'i yeniden başlat)

> Bu dosya, Steam arayüzünün hata ayıklama portunu (`127.0.0.1:8080`) açar. Port açıkken bilgisayarındaki diğer programlar da Steam arayüzüne erişebilir.

## Kullanım

1. `baslat.vbs` dosyasına çift tıkla. Arka planda çalışır, Steam yeniden açılınca eklentiyi tekrar yükler.
2. Kütüphanede oyuna sağ tıkla, **Saati değiştir**'i seç.
3. Saati yazıp **Kaydet**'e bas. **Gerçek süreye dön** değişikliği geri alır.

Durdurmak için Görev Yöneticisi'nden `yukleyici.mjs` çalıştıran `node` işlemini kapat, sonra Steam'i yeniden başlat.

## Dosyalar

- `mod.js`: Steam arayüzünde çalışan eklenti
- `yukleyici.mjs`: eklentiyi Steam'e yükler, sonucu `log.txt` dosyasına yazar
- `baslat.vbs`: yükleyiciyi penceresiz başlatır

Steam dosyaları değiştirilmez. Büyük bir Steam güncellemesi menüyü bozabilir.
