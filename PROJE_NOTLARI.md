# Pusula — Proje Notları

Bu dosya, projeye yeni bir oturumda kaldığı yerden devam edebilmek için tutulur. Her önemli değişiklikten sonra güncellenir.

- **Yayındaki uygulama:** https://claude.ai/artifact/HRw8WWgAdigQ7Q9rWSxeuZ
- **GitHub Pages sitesi:** https://sakiragirbasli87-maker.github.io/pusula-emlak-crm/ — `main` dalına her kayıtta `.github/workflows/pages.yml` ile kendiliğinden yeniden yayınlanır. Ortak veritabanına bağlanmaz; her tarayıcı kendi ayrı verisiyle ("Yalnızca bu tarayıcı" modu) çalışır.
- **Kaynak:** bu depodaki `index.html` (tek dosya)
- **Son yayınlanan sürüm:** 105

---

## 1. Çalışma akışı

1. Değişiklik `index.html` üzerinde yapılır.
2. Masaüstü ve telefonda, açık ve koyu temada test edilir (bkz. bölüm 7).
3. Dosya claude.ai'de **aynı Artifact adresine** yeniden yayınlanır.
4. Yayındaki sürümün düzenlenen dosyayla aynı olduğu doğrulanır.
5. Değişiklik bu depoda `main` dalına kaydedilir; GitHub Pages sitesi bu kayıtla kendiliğinden güncellenir.

Değişiklik istekleri mümkünse uygulamanın üzerine yorum olarak bırakılıp "Send to Claude" ile gönderilir. Yorum ilgili yere bağlı kaldığı için bağlam kaybolmaz. İş bitince yoruma yanıt yazılıp çözüldü olarak işaretlenir.

---

## 2. Değişmez kurallar

- Mevcut kayıtlar, hesaplar ve iş kuralları bozulmaz; özellik kaldırılmaz.
- Gerçek kullanıcı kayıtları test için değiştirilmez veya silinmez. Testler yerel örnek veriyle yapılır.
- Gerçek geri yükleme ve kalıcı silme test amacıyla çalıştırılmaz.
- Canlı veride yalnızca `ornek: true` işaretli örnek kayıtlara dokunulabilir (`ex-l1` … `ex-l5` ilanları vb.).
- Tüm arayüz metinleri Türkçe.
- Doğrulanamayan her şey açıkça söylenir.

---

## 3. Tasarım kuralları

**Genel**
- Düz yüzeyler. Cam efekti, bulanıklık, gradyan, parlama ve büyük gölge yok (sürüm 85'te kaldırıldı).
- Yazı tipi: yalnızca sistem yazı tipi yığını (`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, …`). Hiçbir yazı tipi indirilmez, açılışta yerleşim kaymaz.
- Açık ve koyu tema. Tema, sayfa çizilmeden önce `<html data-theme>` ile uygulanır; tercih `localStorage` içinde `pm-theme` anahtarında.

**Renkler (açık / koyu)**

| Kullanım | Açık | Koyu |
|---|---|---|
| Zemin | `#EEF2F8` | `#0D1524` |
| Kart, menü, pencere | `#FFFFFF` | `#16213A` |
| Yüzey kenarlığı (1 px) | `#C7D0DD` | `#27354B` |
| Metin | `#1B2A41` | `#DCE4F0` |
| Başlık | `#13233D` | `#F3F6FB` |
| İkincil metin | `#4E5D73` | `#A3B0C3` |
| Vurgu (bağlantı, seçili) | `#2E63C4` | `#5B8CE6` |
| Altın (seçili menü çizgisi, logo) | `#E9B53C` | `#E9B53C` |

- Kenarlık `box-shadow: 0 0 0 1px` halkası olarak verilir; iç içe kutularda iç kutu kenarsızdır (çift çizgi yok).
- Köşe yarıçapları: 12 px (alan, ikon kutusu), 20 px (kart, panel), 28 px (yan menü, alt çubuk, pencere); düğme ve çipler tam hap.
- Durumlar her zaman renk + yazı ile gösterilir. Koyu temada sarı/uyarı yazıları açık ton (`#F2C66B`) kullanır.

**Yerleşim**
- Masaüstü: solda yüzen yan menü (Panel, Portföy, Taslak Portföy, Müşteriler, Fırsatlar, Ajanda, Raporlar; altta Ayarlar, tema).
- Mobil (≤ 860 px): üstte ince çubuk, altta 5 sekmeli çubuk (Panel, Portföy, Müşteriler, Fırsatlar, Ajanda). Taslak Portföy'e Portföy sayfasındaki bağlantıyla gidilir.
- Dokunma hedefleri ≥ 44 px. 360 / 390 / 768 / 1366 / 1920 px'de yatay taşma olmamalı.

**İkonlar** (çizgi stili): Panel = dört bloklu pano, Portföy = ev, Taslak = kalemli belge, Müşteriler = kişiler, Fırsatlar = el sıkışma, Ajanda = takvim, Raporlar = çubuk grafik.

---

## 4. Veri yapısı

**Depolama**
- claude.ai içinde: Artifact paylaşılan veritabanı (belge deposu, SQL değil).
  - Koleksiyonlar: `listings`, `clients`, `deals`, `tasks`, `activities`
  - Ayarlar: `settings/ofis`, `settings/ekip`
  - Kişiye özel: `data/users/<id>/kimlik` (kullanıcının hangi danışman olduğu)
- Fotoğraf ve belgeler: Artifact dosya deposu; kayıtta yalnızca `{id}` tutulur, adres `/_blob/<id>`.
- Dosya doğrudan açılırsa: `localStorage` → `portfoy-masasi-v1` ("Yalnızca bu tarayıcı" modu).
- Diğer `localStorage` anahtarları: `pm-theme`, `pm-filters` (kayıtlı filtreler), `pm-view`, `pm-cal`, `pm-rem`, `pm-hint-kanban`, `pm-ban-local`.

**Kayıt kuralları**
- Silme yumuşaktır: `silindi: true` → çöp kutusu, 30 gün geri alınabilir.
- Her kayıtta `olusturma`, `olusturan`, `guncelleme`, `guncelleyen`.
- Taslak ilanlar: `listings` içinde `taslak: true`. Veri katmanında ayrı tutulur (`DRAFT`); Portföy, eşleştirme, Panel ve raporlarda görünmez.
- İlan geçmişleri: `fiyatGecmisi` [{tarih, fiyat}], `durumGecmisi` [{tarih, durum, kim}] — durumlar: Taslak, Aktif, Opsiyonlu, Satıldı, Kiralandı, Pasif.
- Fırsat aşama geçmişi: `asamaGecmisi` [{asama, tarih}].
- Müşteri hareketleri: `hareketler` [{tarih, ne, kim}] — sıcaklık, tip, danışman, telefon, e-posta, KVKK, kaynak ve talep değişiklikleri.
- Sahibinden'den gelen ilanlarda: `kaynakPortal: "Sahibinden"`, `portalSahibinden` (adres), `portalNo`, `sbMetin` (yapıştırılan metin, en çok 20 000 karakter).

**Fırsat aşamaları:** Yeni talep → Gösterim → Teklif → Kapora → Tapu / Sözleşme → Kazanıldı / Kaybedildi.

**Roller:** Yönetici (her şey), Danışman (kendine atananları düzenler; Ayarlar ve CSV yöneticiye özel).

---

## 5. Önemli kararlar

| Konu | Karar | Neden |
|---|---|---|
| Sahibinden aktarımı | Kullanıcı ilan sayfasında Ctrl+A / Ctrl+C yapıp metni yapıştırır; uygulama metni ve panodaki HTML'i ayrıştırır | Sahibinden otomatik okumaya izin vermiyor; tarayıcıdaki uygulama sayfayı açamaz. Yalnızca adres girilirse konum ve fiyat gelmez (uyarı gösterilir) |
| Sahibinden fotoğrafları | Panodaki HTML'den adresler bulunur, indirme denenir; olmazsa kullanıcı dosya olarak yükler | Sahibinden fotoğraflarının başka sitelerce indirilmesine büyük olasılıkla izin vermiyor |
| Konum okuma | "İl / İlçe / Mahalle" tek satır, alt alta, bağlantılı (markdown) ve sekmeli biçimler; il adı 81 ille karşılaştırılır; "Mh./Mah./Mahallesi" temizlenir | Kopyalama biçimi tarayıcıya göre değişiyor |
| Fotoğraflar | Yüklemeden önce ortadan 1:1 kırpılır (en çok 1600 × 1600, JPEG) | Kullanıcı isteği |
| İlan detayı | Fotoğraf varsa solda kare galeri, sağda fiyat / konum / araçlar / 2×2 özet | Kare fotoğraf geniş bantta kötü duruyordu |
| Portföy filtreleri | Tek "Filtrele" düğmesi ve paneli; varsayılan durum "Tümü" | Kullanıcı isteği: çok fazla düğme vardı |
| Yeni ilan | Önce Taslak Portföy'e düşer; başlık, fiyat ve konum tamamsa "Portföye yayınla" | Kullanıcı isteği |
| Ayarlar sekmeleri | Masaüstünde ikonlu düz sekmeler + mavi alt çizgi; mobilde 2×3 ikonlu ızgara | Sekmeye basınca sayfanın kayması engellendi |

---

## 6. Kod yapısı

- Tek `<script>` içinde IIFE. Alanlar `SCHEMA` nesnesinden üretilir (form, doğrulama, detay, CSV).
- Olaylar `data-act` öznitelikleriyle tek yerden yönetilir; sonraki aşamalar kendi `click/change` dinleyicilerini yakalama (capture) aşamasında ekler.
- Özellikler aşama aşama eklendi: her aşama mevcut fonksiyonu sarar (`const _x = fn; fn = function(){ … _x() … }`). Şu an 1–17 arası katmanlar var (`listingDetail`, `vPortfoy`, `saveRec`, `sbParse`, `openForm` vb. birden çok kez sarılmış).
- CSS tek `<style id="pusula">` bloğunda; düz yüzey katmanı `!important` kullanıyor.

---

## 7. Test yaklaşımı

- Bulut oturumunda yüklü Playwright + Chromium ile.
- Örnek veri `localStorage`'a `portfoy-masasi-v1` olarak yazılır; sayfa `file://` ile ya da kalıcılık gerekiyorsa sahte bir `http://pusula.test/` yolu üzerinden açılır.
- Her değişiklikte: masaüstü 1366 px ve telefon (iPhone 13 / 360 px), açık ve koyu tema ekran görüntüsü; 360–1920 px yatay taşma kontrolü; ilgili akışın uçtan uca denenmesi.
- Önceki test betikleri (genişlik, kontrast, davranış) eski bulut ortamıyla silindi; ihtiyaç olunca `tests/` klasörüne yeniden yazılmalı.

---

## 8. Bilinen sınırlamalar ve açık işler

- Sahibinden aktarımı gerçek bir ilan sayfasıyla denenemedi (oturumdan siteye erişim yok); test metinleriyle doğrulandı.
- Fotoğraf yükleme yalnızca claude.ai'deki canlı sayfada çalışır; yerel testlerde denenemiyor.
- Portföy kartlarında kapak alanı yatay; kare fotoğrafın ortası görünür.
- Kod 17 sarma katmanı ve `!important` katmanı nedeniyle kırılgan; bir "birleştirme" turu önerildi.
- Açık yorumlar (Claude'a gönderilmemiş):
  - Ayarlar › Bildirimler sekmesi: "görsel açıdan kötü ve kullanışsız".
  - Fırsatlar › "Arşivi göster": "Yeni fırsat'ın en sağına hizala".
- Tanıtım videosu (30 sn) ve seslendirme metni hazırlandı; ElevenLabs seslendirmesi ücretsiz kota yoğunluğu nedeniyle üretilemedi. Bu dosyalar depoda yok.
- PostgreSQL'e geçiş konuşuldu (öneri: Supabase + Vercel/Netlify); henüz başlanmadı.
