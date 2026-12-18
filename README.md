# Pusula — Emlak CRM

Emlak ofisleri için tek dosyalık, Türkçe bir müşteri ve portföy yönetim uygulaması. Uygulama `index.html` dosyasının tamamıdır; ek kütüphane ya da derleme adımı yoktur.

**Site:** https://sakiragirbasli87-maker.github.io/pusula-emlak-crm/ (GitHub Pages; `main` dalına her kayıtta kendiliğinden güncellenir)

## Özellikler

- **Panel:** satış göstergesi, özet kartları, aylık komisyon hedefi, önümüzdeki 7 gün, dikkat gerektirenler, ekip özeti
- **Portföy:** kart/tablo görünümü, tek "Filtrele" paneli (durum, işlem, kategori, il → ilçe → mahalle, fiyat aralığı, etiket, arşiv, kayıtlı filtreler)
- **Taslak Portföy:** yeni eklenen ilanlar önce taslağa düşer, kontrol edilip portföye yayınlanır
- **Sahibinden'den aktarım:** ilan sayfası metni yapıştırılarak alanlar, konum ve fotoğraf adresleri okunur
- **İlan detayı:** 1:1 fotoğraf galerisi, fiyat ve durum geçmişi, uygun müşteriler, pazar analizi, paylaşım görseli
- **Müşteriler:** çoklu talep, KVKK izinleri, müşteri–ilan eşleştirme, mükerrer kontrolü, CSV içe aktarma, geçmiş hareketler
- **Fırsatlar:** aşama panosu (Yeni talep → Gösterim → Teklif → Kapora → Tapu / Sözleşme → Kazanıldı / Kaybedildi), komisyon hesabı
- **Ajanda:** görevler, hatırlatmalar, tekrar, otomatik görev kuralları
- **Raporlar:** dönüşüm, kaynak, kayıp nedenleri, aylık komisyon, danışman performansı
- **Ayarlar:** ofis profili, ekip ve roller (Yönetici / Danışman), komisyon ve kurlar, bildirimler, şablonlar, yedek ve çöp kutusu
- Açık ve koyu tema, masaüstü ve telefon düzeni

## Veri

- Kayıtlar tarayıcının `localStorage` alanında (`portfoy-masasi-v1`), fotoğraf ve belgeler tarayıcının IndexedDB deposunda tutulur. Her tarayıcı kendi ayrı verisiyle çalışır.
- Yedek: Ayarlar › Yedek ve veri › "Tam yedek indir (JSON)"; geri yükleme aynı yerden. Yedek fotoğrafları içermez.
- Ekip ortak kullanımı için ileride Supabase (PostgreSQL) bağlantısı planlanıyor.

## Geliştirme

`index.html` tek kaynaktır; derleme adımı yoktur. `main` dalına gönderilen her değişiklik `.github/workflows/pages.yml` ile siteye yayınlanır.
