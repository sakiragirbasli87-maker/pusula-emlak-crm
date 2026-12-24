# Pusula — Emlak CRM

Emlak ofisleri için Türkçe bir müşteri ve portföy yönetim uygulaması. Arayüz `index.html`, sunucu `sunucu/` klasöründedir.

**Ortak uygulama:** https://pusula.sakiragirbasli87.workers.dev/ (Cloudflare Workers + D1 + Better Auth, girişli)

**Yerel kopya:** https://sakiragirbasli87-maker.github.io/pusula-emlak-crm/ (GitHub Pages, veriler yalnızca o tarayıcıda; artık güncellenmiyor)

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

- Ortak uygulamada kayıtlar Cloudflare D1 veritabanındadır; ekipteki herkes aynı kayıtları görür, yetkiler sunucuda denetlenir.
- GitHub Pages kopyasında veriler yalnızca o tarayıcıda tutulur.
- Yedek ve geri yükleme: Ayarlar › Yedek ve veri. Yedek fotoğrafları içermez.

## Geliştirme

Kurulum, test ve yayın adımları `PROJE_NOTLARI.md` bölüm 4a'da.
