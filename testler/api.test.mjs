// Sunucu testleri. Önce: npx wrangler dev --port 8799 (yerel, boş veritabanı). Çalıştırma: node testler/api.test.mjs
const K = process.env.ADRES || 'http://localhost:8799', KOD = process.env.KOD || 'yerel-kod';
let gecen = 0, kalan = 0;
const ok = (ad, x, ek) => { if (x) gecen++; else { kalan++; console.log('✘', ad, ek === undefined ? '' : JSON.stringify(ek).slice(0, 300)); } };
class Kisi {
  c = new Map();
  async i(y, p, b, h = {}) {
    const ham = b instanceof Uint8Array;
    const r = await fetch(K + p, { method: y, headers: { origin: K, cookie: [...this.c].map(x => x.join('=')).join('; '), ...(b && !ham ? { 'content-type': 'application/json' } : {}), ...h }, body: b ? (ham ? b : JSON.stringify(b)) : undefined });
    for (const s of r.headers.getSetCookie()) { const [a, ...v] = s.split(';')[0].split('='); this.c.set(a, v.join('=')); }
    const t = await r.arrayBuffer(); let d; try { d = JSON.parse(new TextDecoder().decode(t)); } catch (e) { d = t; }
    return { s: r.status, d, h: r.headers };
  }
  gir(email, password) { return this.i('POST', '/api/auth/sign-in/email', { email, password }); }
}
const yon = new Kisi(), dan = new Kisi(), yab = new Kisi();
let r = await yab.i('GET', '/api/oturum'); ok('kurulum bekliyor', r.d.kurulum === true, r);
r = await yab.i('POST', '/api/kurulum', { kod: 'yanlis', ad: 'X', eposta: 'x@x.com', sifre: '1234567890' }); ok('yanlış kurulum kodu', r.s === 403, r);
r = await yab.i('POST', '/api/kurulum', { kod: KOD, ad: 'Yön', eposta: 'yon@ornek.com', sifre: 'kisa' }); ok('kısa şifre', r.s === 400, r);
r = await yab.i('POST', '/api/kurulum', { kod: KOD, ad: 'Yön', eposta: 'Yon@Ornek.com', sifre: 'yonetici-123' }); ok('kurulum', r.s === 200, r);
r = await yab.i('POST', '/api/kurulum', { kod: KOD, ad: 'Y2', eposta: 'y2@ornek.com', sifre: 'yonetici-123' }); ok('ikinci kurulum kapalı', r.s === 409, r);
r = await yab.i('POST', '/api/auth/sign-up/email', { name: 'S', email: 's@s.com', password: '1234567890' }); ok('dışarıdan kayıt kapalı', r.s >= 400, r);
for (const [y, p] of [['GET', '/api/senkron'], ['PUT', '/api/kayit/listings/a'], ['GET', '/api/hesaplar'], ['GET', '/api/dosya/' + 'a'.repeat(32)]]) { r = await yab.i(y, p, y === 'PUT' ? { veri: {} } : undefined); ok('girişsiz ' + p, r.s === 401, r); }
r = await yon.gir('yon@ornek.com', 'yanlis-sifre'); ok('yanlış şifre', r.s === 401, r);
r = await yon.gir('yon@ornek.com', 'yonetici-123'); ok('yönetici girişi', r.s === 200, r);
r = await yon.i('GET', '/api/oturum'); ok('yönetici rolü', r.d.kisi?.yonetici && r.d.kisi.sahip, r); const Y = r.d.kisi.danismanId;
r = await yon.i('PUT', '/api/kayit/listings/l1', { veri: { baslik: 'A' } }, { origin: 'https://kotu.site' }); ok('başka siteden istek', r.s === 403, r);
r = await yon.i('GET', '/api/senkron'); ok('ekip oluştu', r.d.satirlar.length === 1 && r.d.satirlar[0].id === 'ekip', r); let S = r.d.sira; const es = r.d.satirlar[0].surum;
r = await yon.i('PUT', '/api/kayit/settings/ekip', { surum: es, veri: { uyeler: [{ id: Y, ad: 'Yön', rol: 'Yönetici' }, { id: 'd1', ad: 'Dan', rol: 'Danışman' }] } }); ok('ekip kaydı', r.s === 200, r);
const eks = r.d.surum;
r = await yon.i('POST', '/api/hesaplar', { danismanId: 'd1', eposta: 'dan@ornek.com' }); ok('hesap aç', r.s === 200 && r.d.sifre.length === 14, r); const gec = r.d.sifre;
r = await yon.i('POST', '/api/hesaplar', { danismanId: 'd1', eposta: 'dan2@ornek.com' }); ok('aynı üyeye ikinci hesap', r.s === 409, r);
r = await dan.gir('dan@ornek.com', gec); ok('danışman girişi', r.s === 200, r);
r = await dan.i('GET', '/api/senkron'); ok('geçici şifreyle veri yok', r.s === 403 && r.d.hata === 'sifre_degismeli', r);
r = await dan.i('POST', '/api/sifre', { eski: gec, yeni: 'danisman-123' }); ok('şifre değişti', r.s === 200, r);
r = await dan.i('GET', '/api/senkron'); ok('danışman okur', r.s === 200, r);
r = await dan.i('POST', '/api/auth/update-user', { sahip: true, danismanId: Y }); r = await dan.i('GET', '/api/oturum'); ok('kendine yetki veremez', !r.d.kisi.sahip && !r.d.kisi.yonetici && r.d.kisi.danismanId === 'd1', r);
r = await yon.i('PUT', '/api/kayit/listings/l1', { veri: { baslik: 'A', danismanId: Y } }); ok('ilan ekle', r.s === 200 && r.d.surum === 1 && r.d.veri.olusturan === Y, r);
r = await dan.i('GET', '/api/senkron?sonra=' + S); ok('ortak kayıt görünür', r.d.satirlar.some(x => x.id === 'l1'), r); S = r.d.sira;
r = await dan.i('PUT', '/api/kayit/listings/l1', { surum: 1, veri: { baslik: 'B', danismanId: Y } }); ok('başkasının ilanını değiştiremez', r.s === 403, r);
r = await dan.i('PUT', '/api/kayit/listings/l1', { surum: 1, veri: { baslik: 'A', danismanId: 'd1' } }); ok('başkasının ilanını üstlenemez', r.s === 403, r);
r = await dan.i('PUT', '/api/kayit/listings/l1', { surum: 1, veri: { baslik: 'A', danismanId: Y, yetkiGorevi: '2027-01-01' } }); ok('otomatik alan serbest', r.s === 200 && r.d.surum === 2, r);
r = await yon.i('PUT', '/api/kayit/listings/l1', { surum: 1, veri: { baslik: 'C' } }); ok('eski sürüm çakışır', r.s === 409 && r.d.guncel.surum === 2, r);
r = await yon.i('PUT', '/api/kayit/listings/l1', { veri: { baslik: 'C' } }); ok('sürümsüz ezme yok', r.s === 409, r);
r = await dan.i('PUT', '/api/kayit/listings/l2', { veri: { baslik: 'D', danismanId: 'd1', olusturan: Y } }); ok('danışman ekler, oluşturan sahte olamaz', r.s === 200 && r.d.veri.olusturan === 'd1', r);
r = await dan.i('PUT', '/api/kayit/listings/l2', { surum: 1, veri: { baslik: 'D2', danismanId: 'd1' } }); ok('kendi ilanını düzenler', r.s === 200, r);
r = await dan.i('DELETE', '/api/kayit/listings/l2'); ok('danışman kalıcı silemez', r.s === 403, r);
r = await dan.i('PUT', '/api/kayit/settings/ofis', { veri: { ofisAd: 'x' } }); ok('danışman ayar yazamaz', r.s === 403, r);
r = await dan.i('GET', '/api/hesaplar'); ok('danışman hesap göremez', r.s === 403, r);
r = await yon.i('PUT', '/api/kayit/gizli/x', { veri: {} }); ok('bilinmeyen koleksiyon', r.s === 404, r);
r = await yon.i('DELETE', '/api/kayit/listings/l2'); ok('kalıcı silme', r.s === 200 && r.d.veri === null, r);
r = await dan.i('GET', '/api/senkron?sonra=' + S); ok('silme yayılır', r.d.satirlar.some(x => x.id === 'l2' && x.veri === null), r);
const es10 = await Promise.all(Array.from({ length: 10 }, (_, i) => yon.i('PUT', '/api/kayit/tasks/t' + i, { veri: { baslik: 'T' + i } }))); ok('eşzamanlı 10 kayıt, sıralar tekil', es10.every(x => x.s === 200) && new Set(es10.map(x => x.d.sira)).size === 10, es10.map(x => x.s));
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
r = await dan.i('POST', '/api/dosya', png); const D = r.d.id;
if (r.d.hata === 'depo_yok') console.log('– dosya testleri atlandı: R2 bağlı değil');
else {
  ok('dosya yükle', r.s === 200 && r.d.tur === 'image/png', r);
  r = await yon.i('GET', '/api/dosya/' + D); ok('dosya oku', r.s === 200 && r.d.byteLength === png.length && r.h.get('content-type') === 'image/png', r.s);
  r = await yab.i('GET', '/api/dosya/' + D); ok('dosya girişsiz okunamaz', r.s === 401, r);
  r = await dan.i('POST', '/api/dosya', new TextEncoder().encode('<script>alert(1)</script>')); ok('html yüklenemez', r.s === 415, r);
  r = await yon.i('POST', '/api/dosya', png); r = await dan.i('DELETE', '/api/dosya/' + r.d.id); ok('başkasının dosyasını silemez', r.s === 403, r);
  r = await dan.i('DELETE', '/api/dosya/' + D); ok('kendi dosyasını siler', r.s === 200, r);
}
r = await yon.i('GET', '/api/hesaplar'); const dh = r.d.hesaplar.find(h => h.danismanId === 'd1');
r = await yon.i('POST', `/api/hesaplar/${dh.id}/sifre`, {}); const g2 = r.d.sifre; ok('şifre sıfırla', r.s === 200 && g2, r);
r = await dan.i('GET', '/api/senkron'); ok('sıfırlayınca oturum kapanır', r.s === 401, r);
r = await dan.gir('dan@ornek.com', 'danisman-123'); ok('eski şifre geçersiz', r.s === 401, r);
r = await dan.gir('dan@ornek.com', g2); await dan.i('POST', '/api/sifre', { eski: g2, yeni: 'danisman-456' });
r = await yon.i('PUT', '/api/kayit/settings/ekip', { surum: eks, veri: { uyeler: [{ id: Y, ad: 'Yön', rol: 'Yönetici' }] } }); ok('ekipten çıkar', r.s === 200, r);
r = await dan.i('GET', '/api/senkron'); ok('çıkarılan erişemez', r.s === 403 && r.d.hata === 'ekipte_degil', r);
let son; for (let i = 0; i < 9; i++) son = await yab.gir('yon@ornek.com', 'deneme-' + i); ok('şifre denemesi sınırı', son.s === 429, son);
console.log(`${gecen} geçti, ${kalan} kaldı`); process.exit(kalan ? 1 : 0);
