# Pusula — Claude için çalışma talimatları

- Başlamadan önce `PROJE_NOTLARI.md` dosyasını oku; tasarım kuralları, veri yapısı, kararlar ve açık işler orada.
- Arayüzün tamamı `index.html`, sunucu `sunucu/`. Ortak uygulama Cloudflare'de: https://pusula.sakiragirbasli87.workers.dev/ (`npx wrangler deploy`). GitHub Pages kopyası artık güncellenmez (24 Aralık 2026).
- Yayından önce `testler/` içindeki testleri yerel sunucuda çalıştır. Küçük görünüm ve yazı işlerinde ilgili testler ile `kayit.e2e.cjs` yeter; diğerlerinde hepsi (`PROJE_NOTLARI.md` bölüm 7). Canlı veritabanında test yapma. Testler geçince ortak siteyi sormadan güncelle ve kullanıcıya haber ver (25 Aralık 2026'da istendi). Kayıtları silen ya da veri yapısını geri dönülmez biçimde değiştiren işlerde yine önce sor.
- Gizli değerleri depoya yazma; depo herkese açık.
- claude.ai'deki eski yapıt (https://claude.ai/artifact/HRw8WWgAdigQ7Q9rWSxeuZ) donduruldu; kullanıcı istemedikçe yeniden yayınlama.
- Gerçek kullanıcı kayıtlarını test için değiştirme veya silme; testleri yerel örnek veriyle yap.
- Arayüz metinleri ve kullanıcıyla iletişim Türkçe.
- Önemli bir karar ya da yeni bir sınırlama ortaya çıkınca `PROJE_NOTLARI.md`'yi güncelle.
