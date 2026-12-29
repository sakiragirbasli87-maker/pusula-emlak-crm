# Pusula — Proje Notları

Bu dosya, projeye yeni bir oturumda kaldığı yerden devam edebilmek için tutulur. Her önemli değişiklikten sonra güncellenir.

- **Ortak uygulama (asıl adres):** https://pusula.sakiragirbasli87.workers.dev/ — Cloudflare Workers; e-posta ve şifreyle girilir, ekip aynı veritabanında çalışır.
- **GitHub Pages kopyası:** https://sakiragirbasli87-maker.github.io/pusula-emlak-crm/ — **uygulama kaldırıldı (26 Aralık 2026)**; yerinde ortak siteye yönlendiren `tasindi/index.html` durur. O tarayıcıda eski yerel kayıt varsa indirme düğmesi gösterir, hiçbir şey silmez. Yayını: `.github/workflows/pages.yml` (elle).
- **Kaynak:** bu depodaki `index.html` (tek dosya, bağımsız site)
- **Eski claude.ai sürümü:** https://claude.ai/artifact/HRw8WWgAdigQ7Q9rWSxeuZ — 105. sürümde donduruldu; artık güncellenmiyor. Ekibin o ana kadarki ortak kayıtları orada duruyor.

---

## 1. Çalışma akışı

1. Değişiklik `index.html` üzerinde yapılır.
2. Masaüstü ve telefonda, açık ve koyu temada test edilir (bkz. bölüm 7).
3. `npx wrangler deploy` ile Cloudflare'e yayınlanır (bkz. bölüm 4a).
4. Değişiklik bu depoda `main` dalına kaydedilir; GitHub Pages'te yalnızca “taşındı” sayfası vardır. Ortak site, testler geçince ayrıca onay beklenmeden `npx wrangler deploy` ile yayınlanır; kayıtları silen ya da veri yapısını geri dönülmez değiştiren işlerde önce kullanıcıya sorulur.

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
- Düz yüzeyler. Cam efekti yalnızca sabit menülerde (`.side`, `.tabbar`) ve açılan pencerelerde (`.dialog`) var (24 Aralık 2026'da istendi). Kullanıcı altı denemeden "Berrak cam"ı seçti: renksiz, saydam (menü %50-54, pencere %74-76 dolgu), kenarı parlak; değerler `--cam`, `--cam-p`, `--cam-kenar`, `--mercek` değişkenlerinde. Sayfadaki kart ve listeler düz kalır.
- Cam ayrı bir katmandır (`.side::before`, `.tabbar>.cam`, `.dialog::before`) ve alttan 30 px uzatılıp kırpılır: Chromium yüksek çözünürlükte bulanık alanın alt şeridini net bırakıyordu. Telefonda menülerin arkasındaki perde (`.app::before/::after`) sayfadaki yazıyı zemine karıştırır; perde kalkarsa yazı simgelere biner. Parlak kenar simgelerin arkasında durur; alt menüde seçimi yalnızca `.tabbar::before` gösterir, sekmeye ayrıca zemin verilmez. Görüntüler 3x ve tam ekran alınarak kontrol edilmeli (kırpılmış görüntüde bulanıklık çizilmiyor).
- Telefonda giriş kutularının yazısı en az 16 pikseldir; küçülürse iPhone dokununca sayfayı büyütür.
- Geri hareketi önce açık pencereyi kapatır: `openModal` geçmişe bir adım ekler (`gcPencere`), boş kalan adım geri giderken atlanır. `history.replaceState` çağrılarında ilk değer `history.state` olmalı, `null` yazılırsa sıra bozulur.
- Kartlar ve küçük resimler `kucukUrl` (en çok 800 piksel) kullanır; büyük galeri, sunum ve paylaşım görseli aslını (`blobUrl`). Küçük kopya R2'de `<kimlik>-k` adıyla durur, kayıtlara yazılmaz, asıl dosyayla birlikte silinir. Eski fotoğrafların kopyası yönetici listeyi açınca hazırlanır.
- Camda yazı `--fg` rengindedir; menü yazısı bembeyaz ve simsiyah zemin üstünde en az 4,5 karşıtlık vermeli (`testler/foto-cam.e2e.cjs` ölçer). Saydamlığı azalt açıksa ya da tarayıcı bulanıklığı bilmiyorsa yüzey düz renge döner.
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
- Masaüstü: solda yüzen yan menü (Panel, Portföy, Taslak Portföy, Müşteriler, Satış Takibi, Ajanda, Raporlar; altta Ayarlar, tema).
- Mobil (≤ 860 px): üstte ince çubuk, altta 5 sekmeli çubuk (Panel, Portföy, Müşteriler, Satışlar, Ajanda). Taslak Portföy'e Portföy sayfasındaki bağlantıyla gidilir.
- Dokunma hedefleri ≥ 44 px. 360 / 390 / 768 / 1366 / 1920 px'de yatay taşma olmamalı.

**İkonlar** (çizgi stili): Panel = dört bloklu pano, Portföy = ev, Taslak = kalemli belge, Müşteriler = kişiler, Satış Takibi = el sıkışma, Ajanda = takvim, Raporlar = çubuk grafik.

---

## 4. Veri yapısı

**Yerel depolama (yalnızca GitHub Pages kopyası)**
- Kayıtlar tarayıcının `localStorage` alanında: `portfoy-masasi-v1` (`settings`, `team`, `listings`, `clients`, `deals`, `tasks`, `activities`). Her tarayıcı/cihaz kendi ayrı verisini tutar; ekip arasında paylaşım yok.
- Fotoğraf ve belgeler: tarayıcının IndexedDB deposunda (`pusula-dosyalar` veritabanı, `f` deposu). Kayıtta yalnızca `{id}` tutulur; adres tarayıcıda üretilen `blob:` bağlantısıdır.
- İndirmeler (CSV, JSON yedek, belgeler, görseller) doğrudan tarayıcı indirmesiyle yapılır.
- Diğer `localStorage` anahtarları: `pm-theme`, `pm-filters` (kayıtlı filtreler), `pm-view`, `pm-cal`, `pm-rem`, `pm-hint-kanban`, `pm-ban-local`.
- Kod, claude.ai içinde açılırsa hâlâ Artifact veritabanını (`window.claude` → `db`, `assets`, `downloads`) kullanabilir; bu yol korunuyor ama artık asıl yol değil.

**Verileri claude.ai'den taşıma**
1. Eski adreste (claude.ai) Ayarlar › Yedek ve veri › "Tam yedek indir (JSON)".
2. Yeni adreste Ayarlar › Yedek ve veri › "Yedekten geri yükle" ile bu dosyayı yükle.
3. Yedek fotoğrafları içermez; fotoğraflar yeni sitede yeniden yüklenmelidir.

**Kayıt kuralları**
- Silme yumuşaktır: `silindi: true` → çöp kutusu, 30 gün geri alınabilir.
- Her kayıtta `olusturma`, `olusturan`, `guncelleme`, `guncelleyen`.
- Taslak penceresinin altında Düzenle'nin yanında **Kaydet** vardır (`tas-ok`): kayıt zaten yazılıdır, düğme pencereyi kapatıp “Taslak kaydedildi” der; portföye yayınlamaz.
- Taslak ilanlar: `listings` içinde `taslak: true`. Veri katmanında ayrı tutulur (`DRAFT`); Portföy, eşleştirme, Panel ve raporlarda görünmez.
- İlan geçmişleri: `fiyatGecmisi` [{tarih, fiyat}], `durumGecmisi` [{tarih, durum, kim}] — durumlar: Taslak, Aktif, Opsiyonlu, Satıldı, Kiralandı, Pasif. Ekranda Aktif “Yayında”, Opsiyonlu “Rezerve” yazılır (`durAd`); kayıttaki değer değişmez.
- Fırsat aşama geçmişi: `asamaGecmisi` [{asama, tarih}].
- Müşteri hareketleri: `hareketler` [{tarih, ne, kim}] — sıcaklık, tip, danışman, telefon, e-posta, KVKK, kaynak ve talep değişiklikleri.
- Sahibinden'den gelen ilanlarda: `kaynakPortal: "Sahibinden"`, `portalSahibinden` (adres), `portalNo`, `sbMetin` (yapıştırılan metin, en çok 20 000 karakter).

**Fırsat aşamaları:** Yeni talep → Gösterim → Teklif → Kapora → Tapu / Sözleşme → Kazanıldı / Kaybedildi.

**Roller:** Yönetici (her şey), Kıdemli danışman, Danışman, Asistan. Yetkiler Ekip penceresinde kişi kişi değişir (bkz. bölüm 8).

---

## 4a. Cloudflare sunucusu

| Parça | Yer |
|---|---|
| Sunucu | `sunucu/index.js` (API + arayüz), `sunucu/kimlik.js` (Better Auth ayarı), `sunucu/bildirim.js` (telefona hatırlatma), `sunucu/hata.js` (hata takibi), `sunucu/paylasim.js` (müşteri linkleri) |
| Zamanlı işler | `wrangler.jsonc` › `triggers`: her dakika hatırlatmalar, her sabah 05.30 UTC (08.30 TSİ) sabah özeti |
| Veritabanı | D1 `pusula`; tablolar `migrations/` içinde |
| Dosyalar | R2 `pusula-dosyalar` (dışarıya kapalı; dosyalar yalnızca giriş yapanlara sunucu üzerinden verilir) |
| Arayüz bağlantısı | `index.html` → "BULUT" bölümü (`bulutBaglan`) |
| Telefona yükleme | `uygulama/`: tanım dosyası, simgeler, `sw.js` (hiçbir sayfa ya da kayıt saklamaz, yalnızca bağlantı yokken açıklama gösterir). Yükleme adımları Hesabım penceresinde. Test: `testler/yukleme.e2e.cjs` |
| Testler | `testler/api.test.mjs` (sunucu), `testler/ekip.e2e.cjs` (iki kullanıcı, tarayıcı), `testler/foto-cam.e2e.cjs` (yeni ilanda fotoğraf, cam menü), `testler/bildirim.e2e.cjs` (telefona hatırlatma), `testler/guvenlik.e2e.cjs` (iki adımlı giriş, hata takibi), `testler/kucuk.e2e.cjs` (küçük düzeltmeler), `testler/ayarlar.e2e.cjs` (Ayarlar'ın kendiliğinden kaydı), `testler/kayit.e2e.cjs` (kopan ve yavaş bağlantıda kayıt, Panel listeleri, aşama kutusu, pencere titremesi), `testler/hiz.cjs` (hız ölçümü), `testler/kullanim.e2e.cjs` (Panel sırası, fırsattan arama, telefonda ilan penceresi, durum adları, taslak yazısı, menüler), `testler/telefon.e2e.cjs` (telefonda kutu yazısı, geri hareketi, küçük fotoğraf, şifreyi göster), `testler/ornek.e2e.cjs` (örnek kayıtlar), `testler/is-akisi.e2e.cjs` (satış, birleştirme, ekipten çıkarma; tarayıcı), `testler/paylasim.e2e.cjs` (müşteri linki, sunum, görsel), `testler/devir.e2e.cjs` (rol, virgüllü sayı, eşzamanlı düzenleme, devir, para birimi, teklif), `testler/ofis.e2e.cjs` (komisyon payları, onaylar, özel not, aşama soruları, yarım form, mükerrer), `testler/yetki.e2e.cjs` (yetkiler, Hesabım, giriş durdurma, firma özeti, ekran düzeni), `testler/tasarim.e2e.cjs` (taşma, hizalama, dokunma alanı), `testler/duzelt.e2e.cjs` (görüşme ve teklifi düzeltme, silme, geri alma), `testler/belge.e2e.cjs` (belge gizliliği), `testler/eslesme.e2e.cjs` (müşteri–ilan eşleştirme), `testler/orta.e2e.cjs` (art arda belge, Hesabım kaydı, yedekten ekip, tarihler, taslak kapsamı, kira, büyük yazı), `testler/excel.e2e.cjs` (CSV indirme ve yükleme, telefonla arama), `testler/kapanis.e2e.cjs` (pencerelerin sormadan kapanması, Geri aç, kayıt sürerken kapatma), `testler/gorunum.e2e.cjs` (çift tıklama, kısa ve yan ekran, büyük yazı, etiketler, kutu boyları), `testler/kalite.e2e.cjs` (hata bildirimi, tek Geçmiş, yer gösterme, fırsat araması, telefon filtresi), `testler/ince.e2e.cjs` (hizalar, uzun adlar, tutarlar, düğme satırları), `testler/harita.e2e.cjs` (iğne, harita görünümü, linkte yaklaşık bölge). Her biri boş veritabanı ister |

- **Kayıtlar:** `kayit(kol, id, veri JSON, surum, sira)`. `surum` çakışma denetimi içindir: eski sürümle gelen kayıt 409 alır. Formda (`submitForm`, `birlestir`) farklı alanlar kendiliğinden birleşir; ikisinin de değiştirdiği alan `cakGoster` ile sorulur. `sira` artan genel sayaçtır; istemci 10 saniyede bir `GET /api/senkron?sonra=N` ile yalnızca değişenleri alır.
- **Giriş:** dışarıya kayıt kapalı. İlk yönetici `?kurulum=KOD` bağlantısıyla bir kez açılır; diğer hesapları yönetici Ayarlar › Ekip ve erişim › Ekip penceresinden açar. Geçici şifre ilk girişte değiştirilir.
- **Yetki sunucuda denetlenir:** rol her istekte ekip listesinden okunur; ekipten çıkarılan kişinin erişimi hemen kesilir. Danışman bütün ilanları görür; müşteri ve fırsatlardan (komisyon) yalnızca sorumlusu ya da ikinci danışmanı olduğunu ve sorumlusu olmayanı görür. Süzme sunucuda yapılır (`suz`): göremeyeceği kaydın içeriği `null` gider, başkasının ilanında kayıtsız mal sahibinin adı ve telefonu çıkarılır. İlanın sorumlusu, müşteri kaydı başkasında olsa da mal sahibini görür (değiştiremez); ilan ya da mal sahibi değişince `sahipTazele` eşitler, `sahipDenetle` göremediği müşteriyi mal sahibi yazmasını engeller. Görev ve etkileşimi açan kişi ile bağlı müşterinin sorumlusu da görür; müşteri el değiştirince `baglilariTazele` geçmişi yeni sorumluya gönderir. Yalnızca sorumlusu, ikinci danışmanı ya da oluşturanı olduğu (veya sorumlusu olmayan) kayıtları değiştirir. Ayarlar, kalıcı silme ve hesaplar yöneticiye özel.
- **Şifre özeti:** PBKDF2-SHA256, 100.000 tekrar (Workers'ın izin verdiği üst sınır). Dakikada 6 giriş denemesi sınırı var.
- **Kurucu şifresini unutursa:** Hesabım'da oluşturduğu tek kullanımlık kurtarma koduyla giriş ekranındaki "Şifremi unuttum"dan yeniler (`/api/kurtarma`). Kodun yalnızca özeti `verification` tablosunda `kurtarma:<kullanıcı>` satırında durur; yeni kod eskisini geçersiz kılar, kullanınca silinir ve bütün oturumlar kapanır. Kod da yoksa tek yol Cloudflare hesabından veritabanına müdahaledir. Diğer hesapların şifresini yönetici yeniler.
- **Gizli değerler:** `BETTER_AUTH_SECRET` ve `KURULUM_KODU` yalnızca Cloudflare'de durur; depoya yazılmaz.
- **Arayüz koda gömülü:** bulut oturumundaki vekil sunucu Cloudflare'in statik dosya yüklemesindeki anahtarı değiştirdiği için ayrı dosya yüklemesi çalışmıyor.

**Yerelde çalıştırma**

```
npm ci
printf 'BETTER_AUTH_SECRET=en-az-32-karakterlik-yerel-deger-0000\nKURULUM_KODU=yerel-kod\n' > .dev.vars
npx wrangler d1 migrations apply pusula --local
npx wrangler dev --port 8799
node testler/api.test.mjs      # boş veritabanı ister; yeniden çalıştırmadan önce .wrangler/state silinir
```

---

## 5. Önemli kararlar

| Konu | Karar | Neden |
|---|---|---|
| Sahibinden aktarımı | Kullanıcı ilan sayfasında Ctrl+A / Ctrl+C yapıp metni yapıştırır; uygulama metni ve panodaki HTML'i ayrıştırır | Sahibinden otomatik okumaya izin vermiyor; tarayıcıdaki uygulama sayfayı açamaz. Yalnızca adres girilirse konum ve fiyat gelmez (uyarı gösterilir) |
| Sahibinden metrekaresi | Önce etiketli alan (`sbM2Etiket` değişik yazılışları tek biçime çevirir), yoksa başlık ve açıklama (`sbMetrekare`). Tek “m²” değeri: arsa/tarlada yüzölçümü, diğerlerinde brüt | Metinden çıkarılan değer önizlemede işaretlenir; balkon/bahçe gibi parçalar atlanır; birden çok aday varsa yazılmaz, gösterilir |
| Sahibinden'de alan adı olmayan metin | Telefon görünümünden kopyalanınca yalnızca değerler gelir. İlan no, tarih ve emlak tipi art arda bulunursa `sbSirala` değerleri sırasına ve biçimine göre adlandırır; gerisi eski yoldan okunur | Biçimi uymayan ya da iki anlama gelen değer yazılmaz, önizlemede söylenir. Net ≤ brüt, bulunduğu kat ≤ kat sayısı, arsada m² × m² fiyatı = fiyat denetlenir |
| “Pusula’ya aktar” düğmesi | Yer imi düğmesi (`sbTopla`), kullanıcının açtığı ilan sayfasını okuyup Pusula'yı `#sb=` adresiyle yeni sekmede açar; önizleme gelir, onaylanınca Taslak Portföy'e eklenir | Sunucudan ya da ajanla otomatik okuma yapılmaz: Sahibinden engelliyor, hesap kısıtlanabilir. Düğme yer imine kopyalandığı için `sbTopla` değişirse kullanıcı düğmeyi yeniden sürüklemeli |
| Sahibinden fotoğrafları | Panodaki HTML'den adresler bulunur, indirme denenir; olmazsa kullanıcı dosya olarak yükler | Sahibinden fotoğraflarının başka sitelerce indirilmesine büyük olasılıkla izin vermiyor |
| Konum okuma | "İl / İlçe / Mahalle" tek satır, alt alta, bağlantılı (markdown) ve sekmeli biçimler; il adı 81 ille karşılaştırılır; "Mh./Mah./Mahallesi" temizlenir | Kopyalama biçimi tarayıcıya göre değişiyor |
| Fotoğraflar | Yüklemeden önce ortadan 1:1 kırpılır (en çok 1600 × 1600, JPEG) | Kullanıcı isteği |
| İlan detayı | Solda kaydırmalı kare galeri ve hemen altında “Fotoğraf ekle” (fotoğraf yoksa yerinde ekleme alanı; bilgisayarda sürükle-bırak), sağda fiyat / konum / araçlar / 2×2 özet. Kapak seçme ve kaldırma aşağıdaki Fotoğraflar bölümünde | Kare fotoğraf geniş bantta kötü duruyordu |
| Portföy filtreleri | Tek "Filtrele" düğmesi ve paneli; varsayılan durum "Tümü" | Kullanıcı isteği: çok fazla düğme vardı |
| Yeni ilan | Önce Taslak Portföy'e düşer; başlık, fiyat ve konum tamamsa "Portföye yayınla" | Kullanıcı isteği |
| Ayarlar sekmeleri | Masaüstünde ikonlu düz sekmeler + mavi alt çizgi; mobilde 2×3 ikonlu ızgara | Sekmeye basınca sayfanın kayması engellendi |

---

## 6. Kod yapısı

- Tek `<script>` içinde IIFE. Alanlar `SCHEMA` nesnesinden üretilir (form, doğrulama, detay, CSV).
- **Her fonksiyonun tek tanımı var** (23 Aralık temizliği). Bir davranış değişecekse var olan fonksiyonu düzelt; üstüne `const _x = fn; fn = function(){…}` katmanı ekleme, üretilen HTML'i sonradan `replace` ile değiştirme.
- Tıklamalar `data-act` öznitelikleriyle tek `click` işleyicisinden yönetilir. Kendi dinleyicisi olanlar yalnızca bağımsız parçalar: galeri, sürükle-bırak, menü, giriş hesapları.
- Ayarlar bölümleri `SETX` listesinde: `tab` (sekme), `html`, isteğe bağlı `collect` (kaydederken okunan değerler). Ayarlar'da Kaydet yoktur; kurallar 8. bölümde.
- Kategoriye özel ilan alanları `CAT_FIELDS`'te; kaydetme `saveRec`'te (müşteri değişiklik geçmişi → doğrulama → yazma sırasıyla).
- CSS tek `<style id="pusula">` bloğunda; düz yüzey katmanı `!important` kullanıyor (cam yüzeyler bu listede değildir).
- Yeni ilan formunda seçilen fotoğraflar `FF` listesinde bekler; ilan kaydedildikten sonra `ffYukle` → `uploadFiles` ile yüklenir. Yükleme başarısız olsa da ilan kayıtlı kalır. Yarım formda fotoğraf saklanmaz, yeniden seçilmesi istenir.

---

## 7. Test yaklaşımı

- **Kısa test** (28 Aralık; kullanıcı istedi): yazı, düğme ve görünüm gibi küçük işlerde yalnızca değişen yerin testleri ile temel kayıt testi (`kayit.e2e.cjs`) çalışır. Kayıtlara, yetkilere, eşitlemeye, veri yapısına ya da `sunucu/` klasörüne dokunan işlerde ve etkisi belirsiz olanlarda bütün testler çalışır.
- Bulut oturumunda yüklü Playwright + Chromium ile.
- Örnek veri `localStorage`'a `portfoy-masasi-v1` olarak yazılır; sayfa `file://` ile ya da kalıcılık gerekiyorsa sahte bir `http://pusula.test/` yolu üzerinden açılır.
- Her değişiklikte: masaüstü 1366 px ve telefon (iPhone 13 / 360 px), açık ve koyu tema ekran görüntüsü; 360–1920 px yatay taşma kontrolü; ilgili akışın uçtan uca denenmesi.
- Önceki test betikleri (genişlik, kontrast, davranış) eski bulut ortamıyla silindi; ihtiyaç olunca `tests/` klasörüne yeniden yazılmalı.
- **Büyük kod değişikliğinden önce ve sonra** `testler/gezinti.cjs` ile arayüzü gezip `testler/karsilastir.cjs` ile karşılaştır (670 yol, yaklaşık 45 sn; kullanım dosyanın başında). Örnek veri `testler/ornek-veri.cjs`, tamamı uydurma.

---

## 8. Bilinen sınırlamalar ve açık işler

- Sahibinden aktarımı gerçek bir ilan sayfasıyla denenemedi (oturumdan siteye erişim yok); test metinleriyle doğrulandı.
- Veriler tarayıcıya özel: tarayıcı verisi silinirse kayıtlar ve fotoğraflar gider. Düzenli JSON yedek alınmalı; yedek fotoğrafları içermez.
- 22 Aralık 2026'dan önceki yedek dosyaları taslak ilanları içermiyordu (düzeltildi). claude.ai'deki 105. sürümden alınan yedekte taslaklar eksik olur.
- Portföy kartlarında kapak alanı yatay; kare fotoğrafın ortası görünür.
- ✔ **İş akışı incelemesinde bulunan 8 aksaklık düzeltildi** (23 Aralık; `testler/is-akisi.e2e.cjs` hepsini dener). Geçerli kurallar:
  1. Fırsat Kazanıldı olunca `askSold` ilanın Satıldı/Kiralandı yapılmasını sorar; durum kendiliğinden değişmez.
  2. `kapanis` yalnızca `saveRec` içindeki `closeDate` ile yazılır: kapanınca tarih, yeniden açılınca boş, eski kayıtta boşsa son güncelleme tarihi.
  3. Silmeden önce bağlı açık kayıtlar söylenir (`linkedText`); silinen müşteri/ilanın adı `relName` ile "(silinmiş)" olarak görünür, formdan kaydedince bağ kopmaz.
  4. `mergeClients` önce bütün kayıtlarda yetkiye bakar, ana kaydı yazar, bağlıları taşır; eski kayıt ancak hepsi taşındıysa silinir.
  5. Ayar ve ekip kaydı yalnızca o pencerede değiştirilenleri yazar (`ofisDiff`, `mergeTeam`); aynı ayar iki kişide değiştiyse uyarır.
  6. Kalıcı silinen ilanın fotoğraf ve belgeleri sunucuda silinir; başka kayıtta kullanılan dosya kalır. Bu düzeltmeden önce kalıcı silinenlerin dosyaları depoda durur.
  7. Ekipten çıkarırken açık kayıtların kime devredileceği seçilir, giriş hesabı silinir. Kapanan satışlar ve geçmiş eski kişide kalır. Ekipte olmayan birinin e-postasıyla yeni hesap açılabilir.
  8. `canEdit` sunucudaki `duzenleyebilir` ile aynı kuraldır; biri değişirse diğeri de değişmeli. Değiştirilemeyen kayıtta düzenleme öğeleri görünmez.
- ✔ **Üç ajanlı testin ilk altı bulgusu düzeltildi** (23 Aralık; `testler/devir.e2e.cjs`). Geçerli kurallar:
  1. Sayılar kutuya `numInput` / `moneyInput` ile yazılır (ondalık virgül); ham sayı yazılırsa `parseNum` reddeder.
  2. Sorumlu değişince `devirBagli` eski sorumluda kalan açık bağlıları bulur, `devirSor` sorar; form ve toplu işlemde aynıdır. Kendiliğinden taşınmaz.
  3. İlan ve müşterinin sorumlu değişikliği `danismanGecmisi` alanına `saveRec` içinde yazılır; yeni sorumlu 7 gün Panel'de görür.
  4. Fırsatın para birimi ilandan gelir. Kabul edilen teklif tutardan farklıysa fırsat penceresi "Tutarı güncelle" önerir; tutar kendiliğinden değişmez.
- ✔ **Aynı testin 7–18. bulguları düzeltildi** (23 Aralık; `testler/ofis.e2e.cjs`). Geçerli kurallar:
  1. Satış kapanınca ofis payı ve kur `kapanisOran` alanına yazılır; hesaplar `donuk(d)` ile okur. Oranı yazılmamış eski satışlar, ayar ilk değiştiğinde saklanan `SET.eskiOran` değerini kullanır.
  2. Komisyon iki danışman arasında `kisiKom` ile bölünür (rapor ve hedef). Ekipten çıkanın adı `SET.ayrilanlar` içinde durur (`kisiAd`).
  3. Geri dönüşü olmayan düğmeler `eminMi` ile ikinci basış ister.
  4. İlanı ya da müşteriyi açmış olmak yetki vermez; yalnızca sorumlu, ikinci danışman ve yönetici değiştirir. Görev ve etkileşimde açan kişi değiştirebilir.
  5. İlanda `not` = Ekip notu (herkes), `ozelNot` ve `belgeler` = yalnızca sorumlu ve yönetici; sunucu `ILAN_GIZLI` ve `ILAN_OZEL` ile çıkarır. Belge dosyasının adresi de denetlenir (`belgeDenetle`); fotoğraflar herkese açıktır (`testler/belge.e2e.cjs`).
  6. Kapora, Kazanıldı ve Kaybedildi'de `askSold` ilan durumunu (satışta açık görevleri de) sorar; kendiliğinden değiştirmez.
  7. Yarım form `pm-yarim` anahtarında cihazda durur; kaydedince, vazgeçince, çıkışta ve 7 gün sonra silinir.
  8. `/api/mukerrer`: numara göremediği bir müşteride kayıtlıysa danışmana yalnızca "var" döner.
- ✔ **Roller, yetkiler, Hesabım ve firma özeti** (24 Aralık; `testler/yetki.e2e.cjs`). Geçerli kurallar:
  1. `uye.rol` yalnızca `Yönetici` ya da `Danışman` olur (sunucu `Danışman` olmayanı yönetici sayar). Kıdemli danışman ve Asistan `uye.tur` alanındadır; hazır yetkileri `ROL_SABLON`. `uye.yetki` içinde yalnızca varsayılandan (`YETKI`) farklı olanlar durur.
  2. `YETKI` hem `index.html` hem `sunucu/index.js` içindedir; biri değişirse diğeri de değişmeli. `rapor` ve `csv` yalnızca arayüzde, diğerleri sunucuda da denetlenir.
  3. Kişiye gönderilmeyen alanlar `gizliAlan` ile çıkarılır, kaydederken geri konur (ilan: mal sahibi ve özel not; fırsat: `KOM_GIZLI`).
  4. Yetki değişince senkronun `gorunum` değeri değişir ve istemci kayıtları baştan alır.
  5. `uye.durdu`: giriş hemen kapanır, hesap ve kayıtlar durur. Kurucu durdurulamaz.
  6. Kişi kendi telefonunu, unvanını ve rozet rengini `/api/profil` ile değiştirir. Açılış ekranı ve liste kapsamı cihazda durur (`pm-acilis`, `pm-kapsam`).
  7. Panel'deki Firma özeti yalnızca yöneticiye çizilir (`firmaOzet`). Alım = o dönemde portföye giren ilan.
- ✔ **Aynı testin 19–25. bulguları düzeltildi** (24 Aralık; `testler/yetki.e2e.cjs` › düzen). `…Z` ile biten zamanlar `trZaman` ile Türkiye saatine çevrilir; m² fiyatı `m2Fiyat` ile yazılır; hafta görünümünde çakışan görevleri `haftaYer` yan yana dizer.
- ✔ **Tasarım turu: taşma, hizalama, dokunma alanı** (24 Aralık; `testler/tasarim.e2e.cjs`). Geçerli kurallar: danışman adı (`.agent`) kesilmez, alt satıra iner; telefonda düğmeler en az 44×44 px; hafta görünümünde saatli görevin yüksekliği süreyi gösterdiği için 44 px kuralının dışındadır.
- ✔ **Örnek kayıtlar** (24 Aralık; `testler/ornek.e2e.cjs`; Ayarlar › Yedek ve veri, yalnızca yönetici). Geçerli kurallar:
  1. Örnek kayıt ve danışman `ornek:true` taşır, kimliği `ex<N>-…` olur; silme (`exSil`) yalnızca bu işarete bakar. Kaydı kopyalayan ya da birleştiren kod işareti gerçek kayda geçirmemeli.
  2. Silme kalıcıdır (çöp, dosya ve örnek danışman hesabı dahil). Örneğe bağlı gerçek kayıt değişmez, sayısı önce söylenir (`exBagli`). Yarım kalan ekleme ve silme aynı düğmeyle tamamlanır.
  3. Örnekler Firma özeti ve Raporlar'a girer; otomatik görevler işareti kaynağından alır; sıralı atama örnek danışmanı atlar.
- ✔ **Görüşme ve teklif düzeltme, silme** (24 Aralık; `testler/duzelt.e2e.cjs`). Geçerli kurallar:
  1. Satır yerinde açılır (`DZ`, `dzAc`, `dzKaydet`, `dzSil`). Görüşme çöpe gider; teklif fırsatın içindedir, silinince yalnızca bildirimdeki "Geri al" ile döner. Sil düğmesi silme yetkisi ister.
  2. Son görüşme tarihi düzeltilen ya da silinen görüşmeden geldiyse kalanlara göre yenilenir (`gorusmeGeri`).
  3. Pencere açıkken bildirim pencerenin içine taşınır (`toastShow`); dışarıda kalan düğme tıklanamaz.
  4. Pencere yeniden çizilirken `.qa` satırlarına yazılan korunur (`yaziAl`, `yaziVer`).
- ✔ **Eşleştirme düzeltmesi** (24 Aralık; `testler/eslesme.e2e.cjs`; kaynak: EmlakCRMx karşılaştırma raporu). Geçerli kurallar: talepte bölge yazılıysa uymayan ilan eşleşmez (`bolgeUyar`); bölge yazımı `sade` ve `bolgeler` ile sadeleşir; üst bütçeyi %10'a kadar aşan ilan kalır ama sırası düşer (`butceAsim`). Panel başlığı Ayarlar'daki ofis adıdır (`ofisBaslik`).
- İçe aktarmada hatalı satır atlanır ve söylenir; yedekten dönüşte alan kuralları uygulanmaz (eski kayıt kaybolmasın), kesilirse “Kalanları yükle” ile sürer.
- ✔ **Kullanım düzeni turu** (25 Aralık; `testler/kullanim.e2e.cjs`). Geçerli kurallar:
  1. Panel'de önce günün işi (Önümüzdeki 7 gün, Dikkat gerektirenler), sonra Firma özeti gelir.
  2. Fırsat penceresinde müşterinin, ilan penceresinde mal sahibinin telefonu fiyatın hemen altındadır; telefon yalnızca yetkisi olana görünür.
  3. İlan penceresinde az bakılan bölümler (`dKat`) telefonda kapalı başlar, bilgisayarda açıktır. Açılan bölüm pencere yeniden çizilince açık kalır (`KATA`).
  4. Durum ekrana yalnızca `durAd` ile yazılır. “Aktif portföy/ilan” sayısı Yayında ve Rezerve ilanların toplamıdır. CSV yeni adla iner; içe aktarma eski ve yeni adı tanır.
  5. Taslakta “Yayınlanabilir · eksik: …” yayını engellemeyen eksikleri söyler (`eksikOf`); yayını engelleyenler `draftMissing`.
  6. CSV ve .ics “Diğer işlemler” menüsündedir; menüde yapılacak iş yoksa menü çizilmez.
- ✔ **Telefona hatırlatma** (25 Aralık; `testler/bildirim.e2e.cjs`). Geçerli kurallar:
  1. Görev yazılınca `gorevYazildi` hatırlatma vaktini `hatirlatma` tablosuna koyar; zamanlı iş vakti geleni gönderir ve satırı siler (iki kez gitmez). `DAKIKA` ile `index.html`'deki `REM_MIN` aynı olmalı.
  2. Bildirim görevin sorumlusuna, yoksa açana gider. Cihaz kaydı (`abone`) oturuma bağlıdır: çıkış, şifre sıfırlama, girişi durdurma ve 14 gün girmeme bildirimi keser. Uygulama her açılışta kaydı tazeler (`bdTazele`).
  3. Gönderen anahtarı `BETTER_AUTH_SECRET`'tan türetilir; o değer değişirse cihazlar ilk açılışta kendiliğinden yenilenir. İstek yalnızca bilinen aktarma adreslerine atılır (`ADRES`).
  4. iPhone'da yalnızca ana ekrana eklenmiş Pusula bildirim alabilir (Apple kuralı).
- ✔ **Hata takibi** (25 Aralık; `testler/guvenlik.e2e.cjs`). Ekrandaki (`hataYolla`) ve sunucudaki beklenmedik hatalar `hata` tablosunda toplanır; aynı hata tek satırda sayılır, 30 gün ve 200 satırla sınırlıdır. E-posta ve uzun sayılar silinir, kişi yazılmaz. Liste: Ayarlar › Yedek ve veri (yönetici).
- ✔ **İki adımlı giriş** (25 Aralık; `testler/guvenlik.e2e.cjs`). İsteyen Hesabım'dan açar (Better Auth `twoFactor`). Telefonunu kaybeden danışmanın adımını yöneticinin şifre sıfırlaması, kurucununkini kurtarma kodu kapatır (`ikiAdimKapat`). Karekod `kareKod` ile tarayıcıda çizilir; anahtar dışarı gönderilmez.
- ✔ **Sekiz küçük düzeltme** (25 Aralık; `testler/kucuk.e2e.cjs`). Geçerli kurallar:
  1. Kategori değişince yeni kategoride yeri olmayan alanlar ilandan çıkar, `eskiAlan` içinde durur; kategori geri alınınca döner (`grupAyir`, `grupGeri`).
  2. İçe aktarmada dosyanın içinde yinelenen kişi ya da ilan no da eklenmez (`_dup` = 2). Portföy CSV'si taslakları “Taslak” durumuyla içerir ve taslak olarak geri okur.
  3. Kesilen fotoğraf yüklemesi bağlantıyı bekler; olmazsa kalan dosyalar `KALAN` içinde durur, ilan penceresinden sürdürülür. Sayfa kapanırsa yeniden seçilir.
  4. Yarım form bildirimi pencereyi örtmez; sayfa başında şerittir (`YARIM`, `yarimBanner`).
  5. Yazı boyutu telefonun ayarını izler: Chrome'da `text-scale`, iPhone'da `yaziOlcek`. Ölçüler `rem` olmalı; alt menü yazısı bilerek sabittir. Sığmayan tablo klavyeyle kayar (`kaydirma`).
  6. `.dialog` `overflow:clip` kullanır; `hidden` yapılırsa cam katmanı pencereyi 31 px kaydırıp başlığı keser.
- ✔ **Hız testi** (25 Aralık; `testler/hiz.cjs`). 11.500 kayıtta (500 ilan, 2.000 müşteri) telefonda açılış yaklaşık 3 sn, ekran geçişleri 0,35 sn'nin altında. Kurallar: `mcFresh` yalnızca `matchesFor…` başında çağrılır, çift başına değil; `byId` dizinden okur, bu yüzden `S[col]` yalnızca `setCol` ile değişir; ilk eşitleme 1.200'lük sayfalarla gelir.
- ✔ **İki güvenlik açığı kapatıldı** (26 Aralık; `testler/api.test.mjs`, `testler/guvenlik.e2e.cjs`). Geçerli kurallar:
  1. Kayıttan gelen her metin ekrana `esc` ile yazılır; seçenek listesinden geldiği sanılan değerler (`durum` gibi) de buna dahildir, çünkü sunucu alan değerlerini denetlemez.
  2. Bütün ilanları düzenleyebilen danışman, başkasının ilanını kendine (sorumlu ya da ikinci danışman) ya da boşa alamaz (`ustune_alma`); alabilseydi mal sahibi, özel not ve belgeler açılırdı. Bunu ilanın sorumlusu ya da yönetici yapar.
- ✔ **Üç ajanlı ikinci incelemenin yedi ciddi bulgusu** (26 Aralık; `testler/kayit.e2e.cjs`, `testler/api.test.mjs`). Geçerli kurallar:
  1. Danışman bir ilana yalnızca kendi yüklediği ve hiçbir ilanda durmayan dosyayı ekler (`dosyaEkleDenetle`). İlandan çıkarılan dosya çıkaranın olur. İlanda duran dosyayı danışman silemez (409 `kullanimda`). Fotoğraf paylaşan yeni bir özellik (ilan çoğaltma gibi) dosyayı kopyalamalıdır.
  2. Beklemeden sonra pencere `closeModal(st)` ile kapanır: yalnızca o pencere hâlâ açıksa. Düz `closeModal()` araya giren başka formu kapatır.
  3. Yeni kaydın kimliği form açılırken belirlenir (`yeniId`) ve yarım formda da saklanır. Yanıt kaybolunca aynı kimlikle yeniden denenir, ikinci kayıt oluşmaz.
  4. Form kapatıldıktan sonra kayıt başarısız olursa yazılanlar "Yarım kalan form" şeridine döner.
  5. Panel'de “Önümüzdeki 7 gün” ve “Dikkat gerektirenler” aynı boydadır ve en çok 3 satırdır (28 Aralık; kullanıcı istedi); kalanlar sağ üstteki bağlantıdan görülür. Önce bugünün işi, yer kalırsa en yeni gecikmiş, sonra yaklaşan; dikkat listesi Acil, yeni aktarılan, Takip, Kapanış sırasındadır.
  6. Yapılmış görüşme ileri tarihe yazılamaz.
- ✔ **Ayarlar kendiliğinden kaydeder** (26 Aralık; kullanıcı istedi; `testler/ayarlar.e2e.cjs`). Geçerli kurallar:
  1. Seçimler hemen, yazılar kutudan çıkınca kaydedilir (`ofisIste`); alt çubukta yalnızca durum ve Kapat var. Her seferinde yalnızca değişen alan yazılır (`ofisDiff`).
  2. Hatalı değer kaydedilmez, eskisi durur ve hangi alan olduğu yazılır. Aynı alanı başkası değiştirdiyse sorulur.
  3. Ofis payı ve kur değişince "Geri al" çıkar. Kapanmış satışlar `eskiOran` ile eski oranda kalır.
  4. Ekip penceresinde Kaydet durur: rol ve giriş yetkisi yarım yazılmamalı.
- ✔ **Pencere titremesi** (26 Aralık; kullanıcı bildirdi). Camlı pencereye ya da üst öğesine `opacity` animasyonu verilmez: animasyon boyunca bulanıklık kapanır, arkadaki sayfa net görünür. Açılış yalnızca `transform` ile olur, pencere içi geçişte yinelenmez (`.sabit`). Dokunma vurgusu kapalı, yerine basılan öğe soluklaşır.
- ✔ **İkinci incelemenin orta ve küçük bulguları** (26 Aralık; `testler/orta.e2e.cjs`, `testler/excel.e2e.cjs`). Madde 40'taki kalite önerileri sonradan eklendi (aşağıda). Geçerli kurallar:
  1. CSV yükleme sütunları `SCHEMA`'dan ve `CSV_AD` takma adlarından tanır (`csvOku`). Yeni ilan ya da müşteri alanı kendiliğinden inip yüklenir. Tanınmayan para birimi satırı atlatır, tanınmayan durum nota yazılır; atlanan her şey önizlemede söylenir. Yüklenen ilanlar Taslak Portföy'e düşer.
  2. `=`, `+`, `-`, `@` ile başlayan yazı CSV'de tırnaklanır (sayı ve telefon hariç), yüklerken tırnak kalkar.
  3. Kira `fiyatK` ile yuvarlanmadan yazılır. Ay hesabı `ayOf` ile Türkiye saatine göre yapılır; `…Z` zamanının ilk 7 harfi kullanılmaz.
  4. Taslak sayısı ve listesi `taslaklar()` ile, “Benim kayıtlarım” kapsamına uyarak çıkar.
  5. 29–31'inde yinelenen aylık görev asıl gününü `tekrarGun` alanında taşır. İleri tarihli görev erken bitirilirse görüşme bugüne yazılır; son görüşme ileri tarihte olamaz.
  6. Telefonla arama her yerde `telArar` kullanır: boşluk, 0 ve +90 fark etmez.
  7. Arka planda kendiliğinden yapılan kayıt (`saveRec` `oto`) kullanıcıya uyarı göstermez.
  8. Yedekten ekip geri yüklenince ekip birleştirilir (`ekipGeri`): sonradan eklenen kişi kalır, durdurulan hesap açılmaz, bugünkü yönetici yönetici kalır.
  9. Hesabım kendiliğinden kaydeder (`profilKaydet`); ✕ sormadan kapatır.
- ✔ **Pencereler ikinci kez sormadan kapanır** (26 Aralık; kullanıcı istedi; `testler/kapanis.e2e.cjs`). Geçerli kurallar:
  1. Vazgeç, ✕, Esc, pencere dışına dokunma ve telefonun geri hareketi hemen kapatır (`requestClose`). “Vazgeçilsin mi?” sorusu geri konmaz. Silme onayı, aynı kişi ve aynı anda düzenleme uyarıları durur.
  2. Kaydedilmemiş yazı varsa pencere olduğu gibi saklanır (`pencereTut`), 12 saniye “Geri aç” çıkar (`geriSun`, `geriAc`); fotoğraflar dahil aynen döner. Hangi pencerelerde çıkacağı `BIRAK` listesindedir; seçim yapılan pencereler sessizce kapanır. Yeni bir pencere kendi genel değişkeninde veri tutuyorsa o değişken `pencereTut` ve `geriAc` içine eklenir.
  3. Yanlışlıkla kapanabilecek yollarda (geri hareketi, dışına dokunma) form “Yarım kalan form” şeridinde de durur. Vazgeç ve ✕ şerit bırakmaz.
  4. Kayıt sürerken (`st.kayit`) kapatılırsa kayıt arkada tamamlanır, “Kaydediliyor…” yazar. Olmazsa form şeride döner, öteki pencereler “Geri aç” ile döner (`kayitOlmadi`).
  5. Bildirim, pencerenin alt düğmelerinin üstünde durur (`toastYer`). Tarayıcının kendi soru kutusu (`confirm`) kullanılmaz.
- ✔ **Görüntü ve pencere denetiminin 3 önemli, 8 orta bulgusu** (26 Aralık; `testler/gorunum.e2e.cjs`). 19 küçük bulgu sonradan düzeltildi (aşağıda). Geçerli kurallar:
  1. Pencere açılıp kapandıktan hemen sonraki ikinci tıklama yok sayılır (`PENC`, `yeniPencere`): çift tıklama pencereyi kapatmaz, alttaki kaydı açmaz.
  2. Formun altına yazılan uyarı görünür yere kaydırılır.
  3. “Diğer işlemler” açıkken bir kayda basmak yalnızca menüyü kapatır; düğmeler ilk basışta çalışır.
  4. Büyük yazıya uyan kırılma noktaları `em` ile yazılır (Fırsatlar sütunları, Raporlar kutuları, sol menü). Pencere başlığı ekranın %40'ını geçmez, kendi içinde kayar.
  5. Telefonda pencere başlığında dört etiket ve “+N” görünür (`tagOzet`).
- ✔ **Altı kalite önerisi** (madde 40; 26 Aralık; `testler/kalite.e2e.cjs`). Geçerli kurallar:
  1. Hata bildirimi (`toast(…,'bad')`) ✕ ile kapatılana ya da yeni bildirim gelene kadar kalır; pencere içinde çıkan eski hata pencereyle birlikte gider. Öteki bildirimler kendiliğinden gider.
  2. Yer göstermede sıra: talebe uygun, görevi olan, diğer ilanlar.
  3. Yedek kodlar “Kodları sakladım”a basılana ya da sayfa yenilenene kadar Hesabım'da durur. Hesabım yine sormadan kapanır.
  4. Fırsatlar'da arama: ad, müşteri, telefon, ilan, ilan no, danışman, not.
  5. Müşteride tek “Geçmiş” (`timelineBox`): yeni not, görüşmeler ve kayıt hareketleri birlikte. İlan ve fırsatta `histSection` sürer.
  6. Telefonda müşteri filtreleri “Filtrele” ile hepsi birden açılır; bilgisayarda “Diğer filtreler” durur.
- ✔ **Denetimin 19 küçük bulgusu** (26 Aralık; `testler/ince.e2e.cjs`). Geçerli kurallar:
  1. Telefonda (600 px altı) sayfa başı ve kayıt penceresi düğmeleri satırı doldurur. Üç düğmeli pencere altlarında `dlg-f esit` kullanılır.
  2. Fırsat sütununda tutar ve komisyon bilgisayarda ayrı satırdadır; ilk kartlar bu yüzden aynı hizada başlar.
  3. Rapor çubukları ortak ızgaradadır (`subgrid`); adlar kısalmaz, alta iner.
  4. Hafta görünümünde görev kutusunun zemini doludur; saat çizgisi yazının içinden geçmez.
  5. Uzun ve boşluksuz adlar her yerde alt satıra iner; tutar bölünmez.
- ✔ **Kapsamlı güvenlik testi, ikinci tur** (27 Aralık; `testler/api.test.mjs`, `guvenlik.e2e.cjs`). Saldırgan, kötü niyetli danışman ve yönetici rolleriyle denendi.
  1. Rolü boş/bilinmeyen ekip üyesi artık danışman sayılır (yalnızca `rol==='Yönetici'` yönetici). `roleOf` istemcide de aynı.
  2. Çok derin iç içe kayıt (`EN_DERIN=30`) ve tanınan alanlarda yanlış tür (`turUygun`) reddedilir; tek bir danışman ortak sorguları bozamaz. Eski değere dokunulmadıkça o alan denetlenmez.
  3. Devredilen müşteri, uydurma ilana mal sahibi yazılarak geri açılamaz: oluşturan **ve** son değiştiren aynı kişi değilse görünürlük denetlenir.
  4. Sahibinden sayfa metni (`sbMetin`) gizli alanlara eklendi; mal sahibi telefonu içerebilir.
  5. Mükerrer taraması kişi başı dakikada 30 ile sınırlı. Giriş dâhil bütün gövdeler akış hâlinde okunur, sınırı aşınca gerisi okunmaz.
  Not: düşük önemli bırakılanlar — danışmanın kendi ilanının geçmişini silebilmesi, içeriden yığma (kayıt/dosya kotası yok), dağıtık şifre denemesi, iki adım kodunun kendi penceresinde yeniden kullanımı, hesap adının değiştirilmesi.
- ✔ **Güvenlik testi ve sağlamlaştırma** (26 Aralık; `testler/api.test.mjs`, `testler/guvenlik.e2e.cjs`).
  1. Hesabım'da şifre değiştirme de dakikada 6 denemeyle sınırlı. Hiçbir ilanda durmayan dosyayı yalnızca yükleyen (ya da ilandan çıkaran) ve yönetici açar. Kalıcı silinen kaydı yalnızca yönetici geri yazabilir.
  2. **Sayfaya etiket içi olay kodu (`onclick="…"`, `onerror="…"`) yazılmaz, çalışmaz:** CSP yalnızca `index.html` içindeki üç betiğe izin verir (özetler sunucuda kendiliğinden hesaplanır). Açılmayan resim için `data-gor="sil"` ya da `data-gor="yok"` kullanılır. İndirilen çıktılar (`docShell`) bu kuralın dışındadır.
  3. Yeni bir cihaz izni gerekirse `sunucu/index.js` içindeki `IZIN` satırına eklenir; şu an yalnızca konum açık. `http://` adresi `https://` adresine yönlenir.
- ✔ **Ana sayfa düzeni** (28 Aralık; kullanıcı istedi, pişman olursa iz bırakmadan çıkarılabilmeli; `testler/duzen.e2e.cjs`). Hepsi `uygulama/duzen.js` içinde; gövdede ona bağlı kod yok, `#main` değişince kutuları kendisi dizer. Düzenleme açılınca kutular tek ekrana sığan satırlara iner (kullanıcı büyük kartları sürüklemeyi zor buldu): satır sürüklenir, okla taşınır, “Kaldır” ile gizlenir, alttan geri eklenir; kayıt silinmez. Sıra ve kaldırılanlar cihazda durur (`pm-duzen`, `pm-duzen-gizli`), veritabanına yazılmaz. Kaldırma: bu dosya, testi, index.html'deki `<script src="/duzen.js">` satırı ve `sunucu/index.js`'teki iki `DUZEN` satırı silinir. `vPanel`'e bu özellik için kod ekleme.
- ✔ **Portföy kartı** (28 Aralık; kullanıcı istedi; eski “Paylaşım görseli”nin yerine; ilan penceresinin sağ üstünde simgeli “Paylaş” düğmesiyle açılır; `drawGorsel`). Müşteriye resim olarak gider: en çok 4 fotoğraf, konum, fiyat, 4 özellik, paylaşan danışmanın telefonu, ofis adı ve yetki belgesi. Renk ofis profilinden gelir, yazı rengi karşıtlığa göre seçilir (`karsit`). Açık adres, mal sahibi, ada/parsel ve not karta yazılmaz (`gSpecs`). Kart aşağıdan yukarı kurulur, fotoğraf kalan yeri alır.
- ✔ **Danışmanı eşleşmeyen ilanlar** (28 Aralık; kullanıcı istedi; `testler/danismansiz.e2e.cjs`). Portföy ve Taslak Portföy'de listenin sağında durur (`eslesmeSag`); 1180 px altında listenin üstünde kapalı gelir. Danışmanı boş ya da ekipte olmayan ilanlar girer; taslaklar dahil, arşiv hariç, süzgeçten bağımsız. Danışman oradan seçilir; boştakini herkes, ayrılanınkini yönetici ya da devir yetkisi olan atar. Eşleşmeyen yoksa ya da ekip boşsa görünmez.
- ✔ **EİDS yetki takibi** (26 Aralık; `testler/eids.e2e.cjs`). İlanda `eids` (Alındı / Bekleniyor / Gerekmiyor) ve `eidsBitis`. Kural tek yerde: `eidsOf`; yalnızca yayındaki ilanda aranır, taslakta ve iş ortağının boş bırakılmış ilanında sorulmaz. Uyarı verir, yayını engellemez. Süre hesaplanmaz, e-Devlet'te yazan tarihi kişi girer (kaynaklar en az süre konusunda çelişiyor). Bitişe 15 gün kala bir görev açılır (`eidsGorevi`, "Yetki yenileme" kuralına bağlı).
- ✔ **Akhisar adres listesi** (26 Aralık; `testler/adres.e2e.cjs`). İlan formunda ilçe Akhisar iken 110 mahalle, mahalle seçilince o mahallenin sokakları önerilir; elle yazılan da kabul edilir. Kaynak: NVİ adres kaydından derlenmiş açık liste (6 Ekim 2026), yalnızca ad, konum yok; bu yüzden haritaya çizilmez. Mahalle adları haritadaki yazımla aynıdır (Ragıpbey, Ulucami). Yenileme ve ilçe ekleme: `harita/adresler.py` → `uygulama/adresler.js` ve `index.html` içindeki `ADR_ILCE`.
- ✔ **Harita** (26 Aralık; `testler/harita.e2e.cjs`). Dış harita hizmeti yok, anahtar ve fatura yok.
  1. **Veri:** OpenStreetMap kaynaklı Overture Maps (2026-12-16), Manisa ve çevresi (38,1–39,4 K; 26,9–29,2 D). R2'de `harita/2026-12c.pmtiles` (49 MB; mahalle ve ilçe sınırları da içinde). Kaynak yazısı (© OpenStreetMap, Overture Maps) lisans gereği haritada kalır.
  2. **Yenileme:** `harita/uret.sh` başındaki adımlar; yeni dosya yeni adla yüklenir, `sunucu/harita.js` içindeki `DOSYA` ve `harita/kaynak.js` içindeki `s=` değişir. Ayda bir değil, yılda bir iki kez yeter.
  3. **Kod:** `harita/kaynak.js` → `npm run harita` → `uygulama/harita.js`; yalnızca harita açılınca yüklenir. Kareler `/api/harita/z/x/y` (giriş ister).
  4. **Kayıt:** ilanın `yer` alanı, "enlem, boylam" yazısı. İğneyi kişi koyar (haritaya dokunarak, koordinat yapıştırarak ya da “Bulunduğum yeri kullan” ile; cihazın konumu yalnızca düğmeye basınca okunur); adres dışarı gönderilmez, yer kendiliğinden bulunmaz. Kapsam dışındaki yer kaydedilmez. Ekranda koordinat değil yerin adı yazar (sokak, mahalle, ilçe); sokak yalnızca en yakın yolun adı biliniyorsa yazılır. Koordinat kutusu “Koordinat yapıştır” altında kapalı durur. Girişler: formda Konum bölümünde “Haritadan konum seç”, ilan penceresinde aynı adlı düğme (28 Aralık; kullanıcı bulamamıştı), Portföy › Harita'da “İşaretle”.
  5. **Müşteri linki:** `/p/…/bolge-N` yaklaşık bölge resmi. Yer 300 m'lik karelere yuvarlanır, daire 350 m'dir; koordinat hiçbir yerde yazmaz.
  6. **Yerel test:** `npx wrangler r2 object put pusula-dosyalar/harita/2026-12c.pmtiles --file testler/harita-ornek.pmtiles --local` (yalnızca Akhisar merkezi).
  7. **İş yeri ve tesis adları** (28 Aralık; kullanıcı istedi; yalnızca Akhisar ilçesi, yaklaşık 2.850 yer): `harita/isyeri.py` → karelerde `yer` katmanı (`k`: kamu, saglik, yeme, alis, site; `z`: görünmeye başladığı yakınlık). Kaynak Overture 'place' ve OpenStreetMap'te adı yazan binalar. Güveni 0,55'in altında olan, şehir merkezine yığılmış ve tekrar eden kayıtlar alınmaz; yalnızca ad ve yer alınır, telefon alınmaz. Kapanmış ya da eksik iş yeri olabilir. Müşteri linkindeki bölge resmi bu katmanı kullanmaz.
- Tanıtım videosu (30 sn) ve seslendirme metni hazırlandı; ElevenLabs seslendirmesi ücretsiz kota yoğunluğu nedeniyle üretilemedi. Bu dosyalar depoda yok.

**Satış Takibi, Ajanda, Rapor özeti (28 Aralık 2026; kullanıcı istedi)**
  1. “Fırsatlar”ın ekrandaki adı “Satış Takibi” (telefon çubuğunda “Satışlar”), tek kayıt “takip”. Koddaki adlar değişmedi: `deals`, `#firsatlar`, `firsatId`, yetki anahtarı `firsat`. Bu notlarda “fırsat” geçen yerler aynı kaydı anlatır.
  2. Müşterisi seçili gösterim görevi tamamlanınca `gosSor` “Müşteri ilgilendi mi?” diye sorar (`gosPlan`, `gosYaz`). Beğendi → Gösterim, Teklif verecek → Teklif; aynı müşteri ve ilanın açık takibi varsa ilerler, yoksa açılır, hiç geri gitmez. Kararsız ve Beğenmedi yalnızca geçmişe yazılır. Taslak, fiyatsız ya da satılmış ilana takip açılmaz. ✕ hiçbir şey yazmaz.
  3. Ajanda satırında müşteri ve ilan adı, Ara, WhatsApp, Yol tarifi, Yarına ertele (`gorevKisi`, `gorevIs`, `ertele`). Müşteri seçili değilse ilanın mal sahibi aranır.
  4. Raporlar “Kısaca” ile başlar (`rpOzet`); dönem bir öncekinin aynı günleriyle karşılaştırılır (`oncekiDonem`), yarım ay tam ayla kıyaslanmaz.
  5. Ajanda süzgeci (`ajSuz`, `ajGorev`; `UI.f.ajDan`, `UI.f.ajTur`): danışman ve tür; Liste, Hafta ve Ay'da geçerli. Ekip genelindeki danışman seçiminden ayrıdır, o seçiliyken danışman kutusu çıkmaz. Takvime ve CSV'ye aktarma süzgece bakmaz.
  6. Raporlar › “Portföy durumu” (`rpPortfoy`): seçili döneme değil bugüne bakar, yalnızca Aktif ilanlar. Satılıkta 90, kiralıkta 30 günden uzun; en az 14 gün yayında olup gösterilmemiş ve planlı gösterimi olmayan; pazar analizinin %12 ya da aynı ilçedeki en az 4 benzer ilanın %25 üzerinde. Arazide yalnızca pazar analizi. Kısıtlı danışmana başkasının ilanı için “gösterilmedi” denmez, çünkü o gösterimler ona gönderilmez.
  7. Kalıcı testler: `testler/satis.e2e.cjs`, `testler/portfoy-durum.e2e.cjs`.
  8. **Durum ve fiyat ilan penceresinden** (29 Aralık; kullanıcı istedi; `testler/durum-fiyat.e2e.cjs`): forma girmeden değişir (`ilanHizli`, `ilanDurum`, `ilanAlan`), kayıt hemen yazılır ve “Geri al” çıkar. Geri alma, değişikliğin geçmişe eklediği satırı da kaldırır. Aynı alanı bu arada başkası değiştirdiyse üstüne yazılmaz. Taslakta yalnızca fiyat vardır. Satıldı, Kiralandı ve Pasif'te portal bağlantısı olan ilanda bir hafta “portallardan da kaldırın” yazar (`portalBanner`); bağlantı yoksa bildirimde söylenir.
  9. **Günlük işlerin kısa yolu** (29 Aralık; kullanıcı istedi; `testler/pratik.e2e.cjs`):
     - Formdan eklenen ilanın penceresi açılır (`yeniIlanAc`); taslak uyarısı ve “Portföye yayınla” üsttedir. Kullanıcı kayıt sürerken pencereyi kapattıysa ya da başka işe geçtiyse açılmaz. Yeni ilan formunda durum alanının adı “Yayınlanınca durumu”dur.
     - Yer gösterme belgesinde yalnızca belge tarihinde gösterimi olan ilanlar işaretli gelir (`ygGos`: görev ve geçmiş). Tarih değişince seçim yenilenir, elle seçildiyse dokunulmaz. Belge metni boşsa müşteriye verilen belgede açıklama bölümü hiç çıkmaz; uyarı yalnızca penceredeki şerittedir. Müşteriye giden hiçbir çıktıya iç uyarı yazılmaz.
     - Hızlı ekle (`parseLead`) işlem, tür, oda, bölge ve bütçeyi de okur; ilanı ilan no, `portalNo` ya da portal adresinden bulur. Yalnızca açıkça yazan alınır, birden fazla değer varsa alan boş kalır ve söylenir. İlanın fiyatı, aidat ve peşinat bütçe sayılmaz. Yerini satan ya da kiraya veren kişiye alıcı talebi açılmaz.
     - Yeni görevin başlığı tür, müşteri ve ilandan önerilir (`gorevAd`); elle yazılana ve var olan göreve dokunulmaz.
     - Arama ve mesaj sonrası not sorusu cevaplanana kadar durur (`SORU`, `toastBitti`); araya giren bildirim bitince geri gelir. Sayfa yenilenince kaybolur.
     - Telefonda Ajanda satırında başlığın ve altındaki adların dokunma alanları üst üste binmez.
     - Sahibinden adresi ve ilan no ilan formunda EİDS'in hemen altındadır; Hepsiemlak ve Emlakjet “Diğer portallar” bölümündedir.
     - Müşteri penceresindeki “Alıcı sunumu” düğmesinin adı “İlan gönder”dir. Süre ilan seçilen pencerede sorulur, “Link oluştur” hazır linki getirir (`s-link`); ikinci pencere yeniden sormaz. Müşterinin telefonu varsa WhatsApp düğmesi öndedir. Sunumu indirme durur.
  10. **Müşteriye tek ilan ve oda uyumu** (29 Aralık; iki ajanlı ikinci tık ölçümünden; `testler/gonder.e2e.cjs`):
     - Müşterinin “Uygun ilanlar” satırındaki “Gönder” (`pl-tek`) o ilanın 1 aylık linkini hemen oluşturur; süre sorulmaz. Başka süre için “İlan gönder” kullanılır.
     - Odası hiçbir talebe uymayan ilan eşleşmede kalır ama “Oda farklı” ya da “Oda yazılmamış” diye işaretlenir (`of`, `odaChip`) ve gönderime kendiliğinden seçilmez.
     - Link penceresi açıkken “Geçmişe kaydet” not formunu açar, kapanınca müşteriye dönülür. Tek ilan gönderildiyse not ilana da bağlanır.
     - EİDS bitiş tarihi yazılınca durum boş ya da “Bekleniyor” ise “Alındı” olur; “Gerekmiyor” değişmez.
  11. **Tık ölçümünün kalan dört eksiği** (29 Aralık; kullanıcı istedi; `testler/donus.e2e.cjs`):
     - Bir kaydın penceresinden başka kayda geçilince (müşteri → ilan) kapatmak öncekine, kaldığı yere döndürür (`detGec`, `RET.det`, zincir `ust`). Yalnızca kayıt penceresi kapanınca; ondan açılan form kaydedilince eskisi gibi hepsi kapanır. Yarım yazılmış not dönüşte yerinde durur.
     - Aynı danışmanın aynı gün saati çakışan açık gösterimi varsa kaydetmeden önce sorulur (`gosCakis`), “Yine de ekle” ile geçilir. Süre yoksa 30 dakika. Görev türü yalnızca Gösterim; “1 gün ertele” sormaz.
     - Hızlı ekle, “Ad:” yazmasa da telefonun hemen yanındaki büyük harfle başlayan iki üç sözcüğü ya da “Ahmet Bey”i ad sayar (`leadAdTel`). Yer adı, firma ya da ilan sözü geçerse, tek sözcükse ya da küçük harfliyse boş kalır; soyadı mahalle adıyla aynı olan (Eroğlu gibi) da boş kalır.
     - Yer gösterme belgesi inince bildirim çıkar; geçmişe kayıt düşmez.

---

## 9. Pazartesi (21 Aralık 2026) yapılacaklar

1. ✔ Kod temizliği yapıldı (23 Aralık): 51 fonksiyonun ezilmiş katmanları birleştirildi, ölü kod ve stiller silindi; görünüm ve işlevler aynı kaldı.
2. ✔ Blok diyagramlar çizildi (23 Aralık): `belgeler/pusula-sistem.html` (sistem yapısı), `belgeler/pusula-is-akisi.html` (iş akışı). Bulunan 8 aksaklık düzeltildi (bölüm 8).
3. ✔ Cloudflare Workers + D1 + Better Auth uygulandı (22 Aralık). R2 fotoğraf deposu bağlandı. Ortak Pusula boş başlatıldı; claude.ai'deki eski kayıtlar taşınmadı (kullanıcı kararı).
4. Daha hangi işlevler eklenebilir, bak. Mülkiva ile karşılaştırıldı (23 Aralık; kaynak: kullanıcının verdiği iki inceleme dosyası). Eksikler, önerilen sırayla; ✔ işaretliler yapıldı. Kural: yeni menü açılmaz, her biri var olan ekrana düğme ya da alan olarak eklenir, iş akışının sırası değişmez.
   - ✔ 4.1 Müşteriye süreli link: seçilen ilanlar giriş yapmadan açılan sade bir sayfada görünür; açık adres, mal sahibi, notlar ve belgeler görünmez. Yeri: ilan penceresi, Portföy'de toplu seçim, alıcı sunumu. Sayfayı `sunucu/paylasim.js` üretir; gösterilecek alanlar orada tek tek sayılıdır, yeni ilan alanı kendiliğinden açılmaz. Linkler `kayit` tablosunda kol='paylasim' (yeni tablo yok, eşitlemeye katılmaz); 1 hafta / 15 gün / 1 ay (`GUN`; 24 Aralık öncesi 90 günlük linkler kendi bitişine kadar açık kalır), istenince kapatılır; satılan ilan kendiliğinden düşer. GitHub Pages kopyasında yoktur.
   - ✔ 4.2 Sunum görünümü: aynı sayfa müşterinin yanında tam ekran açılır. Yeri: ilan penceresi. 4.1 ile aynı sayfayı kullanır.
   - ✔ 4.3 Paylaşım görselinde il / ilçe / mahalle ayrı ayrı gizlenir; telefonda doğrudan paylaşılır. Yeri: Portföy kartı penceresi.
   - ✔ 4.4 İş ortağı: ilanın geldiği ofis yazılır ve aranır, müşteriye gösterilmez. Yeri: ilan formu, "Kimden" yanı.
   - 4.5 Sözleşmeler (kira, tahliye, satışa ve kiralamaya aracılık, satış protokolü) kayıttaki bilgilerle dolar. Yeri: fırsat penceresi. Metinleri ofis vermeli; hukuki metin uydurulmaz.
   - 4.6 Fotoğraflara ofis adı ya da logo damgası. Yeri: Ayarlar › Ofis profili. Logo yükleme alanı da yok.
   - 4.7 Fotoğraf sınırı 12 (Mülkiva'da 50); video yok. Depolama maliyetine bakılarak karar verilir.
   - ✔ 4.8 Portföy haritası (26 Aralık 2026; “Harita” maddesi).
   - Alınmayacaklar: beş adımlı ilan formu, süresi geçen görevi kendiliğinden silme, IP ve cihaz kaydı, WhatsApp hattı ve yapay zekâyla mesaj çözümleme (ücretli dış hizmet gerekir).
5. ✔ Performans ve hız testi yapıldı (25 Aralık; bölüm 8 › Hız testi).
