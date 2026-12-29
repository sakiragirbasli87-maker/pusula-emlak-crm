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
let eks = r.d.surum;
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
r = await dan.i('POST', '/api/kurtarma/kod', { sifre: 'danisman-123' }); ok('danışman kurtarma kodu alamaz', r.s === 403, r);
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
  { const jpg = new Uint8Array(200); jpg.set([0xff, 0xd8, 0xff, 0xe0]); const u = '/api/dosya/' + D + '/kucuk';
    r = await yon.i('GET', u); ok('küçük kopya yoksa aslı gelir, saklanmaz', r.s === 200 && r.d.byteLength === png.length && r.h.get('cache-control') === 'no-store', r.s);
    r = await yab.i('PUT', u, jpg); ok('küçük kopya girişsiz yazılamaz', r.s === 401, r); r = await dan.i('PUT', u, png); ok('küçük kopya yalnızca jpeg', r.s === 415, r);
    r = await dan.i('PUT', u, jpg); ok('küçük kopya yazılır', r.s === 200, r); r = await yon.i('GET', u); ok('küçük kopya okunur', r.s === 200 && r.d.byteLength === 200, r.s);
    r = await yab.i('GET', u); ok('küçük kopya girişsiz okunamaz', r.s === 401, r); r = await yon.i('GET', '/api/dosya/' + D); ok('aslı değişmez', r.d.byteLength === png.length, r.s);
    r = await yon.i('POST', '/api/dosya', png); const Y = r.d.id; r = await dan.i('PUT', '/api/dosya/' + Y + '/kucuk', jpg); ok('başkasının fotoğrafına küçük kopya yazamaz', r.s === 403, r); }
  r = await dan.i('DELETE', '/api/dosya/' + D); ok('kendi dosyasını siler', r.s === 200, r);
  r = await yon.i('GET', '/api/dosya/' + D + '/kucuk'); ok('silinince küçük kopya da gider', r.s === 404, r);
  // Dosyaya erişim: kendi yüklediği dosya, ilan devredilince eski sorumlunun elinden çıkar
  { const pdf = new TextEncoder().encode('%PDF-1.4 deneme'), yuk = async (k, b) => (await k.i('POST', '/api/dosya', b)).d.id, L = o => ({ baslik: 'Dosyalı', danismanId: 'd1', durum: 'Aktif', ...o });
    const ilan = async (k, id, veri) => k.i('PUT', '/api/kayit/listings/' + id, { veri, surum: (await yon.i('GET', '/api/senkron')).d.satirlar.find(x => x.id === id)?.surum });
    const B = await yuk(dan, pdf), K1 = await yuk(dan, png), F = await yuk(dan, png), ek = { belgeler: [{ id: B, ad: 'tapu.pdf' }, { id: K1, ad: 'kimlik.png' }], fotolar: [{ id: F }] };
    r = await ilan(dan, 'ds1', L(ek)); ok('kendi dosyası kendi ilanına eklenir', r.s === 200, r); r = await dan.i('GET', '/api/dosya/' + B); ok('sorumlu belgeyi açar', r.s === 200, r.s);
    r = await dan.i('DELETE', '/api/dosya/' + F); ok('ilanda duran dosya silinmez', r.s === 409, r);
    r = await ilan(yon, 'ds1', L({ ...ek, danismanId: Y })); ok('ilan devredilir', r.s === 200, r); r = await dan.i('GET', '/api/dosya/' + B); ok('eski sorumlu belgeyi açamaz', r.s === 403, r.s);
    r = await ilan(dan, 'ds2', L({ belgeler: [{ id: B }] })); ok('belge kimliği başka ilana belge olarak konamaz', r.s === 403 && r.d.hata === 'dosya_yetki', r);
    r = await ilan(dan, 'ds2', L({ fotolar: [{ id: K1 }] })); ok('belge fotoğraf gibi de konamaz', r.s === 403, r); r = await ilan(dan, 'ds2', L({ belgeler: [{ id: F }] })); ok('başka ilanın fotoğrafı belge yapılamaz', r.s === 403, r);
    r = await ilan(dan, 'ds2', L({ belgeler: [{ id: 'uydurma', ad: B }] })); await ilan(dan, 'ds2', L({ belgeler: [], not: B })); r = await dan.i('GET', '/api/dosya/' + B); ok('kimliği metne yazmak da açmaz', r.s === 403, r.s);
    r = await dan.i('DELETE', '/api/dosya/' + F); ok('eski sorumlu devredilen ilanın fotoğrafını silemez', r.s === 409, r); r = await yon.i('GET', '/api/dosya/' + F); ok('fotoğraf duruyor', r.s === 200, r.s);
    const jpg = new Uint8Array(200); jpg.set([0xff, 0xd8, 0xff, 0xe0]); r = await dan.i('PUT', '/api/dosya/' + F + '/kucuk', jpg); ok('eski sorumlu küçük kopyayı değiştiremez', r.s === 403, r);
    r = await ilan(yon, 'ds3', L({ danismanId: Y, fotolar: [{ id: F }, { id: K1 }] })); r = await yon.i('POST', '/api/paylasim', { ilanlar: ['ds3'], gun: 7 }); const P = r.d.id;
    r = await yab.i('GET', '/p/' + P + '/' + F); ok('linkte fotoğraf açılır', r.s === 200, r.s); r = await yab.i('GET', '/p/' + P + '/' + K1); ok('linkte belge, fotoğraf listesinde olsa da açılmaz', r.s === 404, r.s); await ilan(yon, 'ds3', L({ danismanId: Y }));
    r = await ilan(yon, 'ds1', L({ ...ek, danismanId: 'd1' })); r = await ilan(dan, 'ds1', L({ belgeler: ek.belgeler, fotolar: [] })); r = await dan.i('DELETE', '/api/dosya/' + F); ok('ilandan çıkarınca siler', r.s === 200, r);
    const G = await yuk(yon, png); await ilan(yon, 'ds1', L({ ...ek, fotolar: [{ id: G }] })); await ilan(dan, 'ds1', L({ ...ek, fotolar: [] })); r = await dan.i('DELETE', '/api/dosya/' + G); ok('başkasının yüklediğini ilanından çıkaran siler', r.s === 200, r);
    const H = await yuk(yon, png); await ilan(yon, 'ds1', L({ ...ek, fotolar: [{ id: H }] })); r = await yon.i('DELETE', '/api/dosya/' + H + '?bos=1'); ok('yazılmış kaydın dosyası geri almayla silinmez', r.s === 409 && r.d.hata === 'kullanimda', r); r = await yon.i('DELETE', '/api/dosya/' + H); ok('yönetici siler', r.s === 200, r); }
}
// Kalıcı silinen kayıt ve hiçbir ilanda durmayan dosya
{ const y = (k, veri, surum) => k.i('PUT', '/api/kayit/tasks/ks1', { veri, surum }); await y(dan, { baslik: 'Silinecek' }); r = await yon.i('DELETE', '/api/kayit/tasks/ks1'); const v = r.d.surum;
  for (const n of [undefined, v]) { r = await y(dan, { baslik: 'Dirildi', olusturan: Y }, n); ok('danışman kalıcı silinen kaydı geri yazamaz', r.s === 409 && r.d.guncel.veri === null, r); }
  r = await y(yon, { baslik: 'Yedekten' }, v); ok('yönetici geri yazabilir', r.s === 200, r); await yon.i('DELETE', '/api/kayit/tasks/ks1');
  const pdf = new TextEncoder().encode('%PDF-1.4 bosta'), U = (await yon.i('POST', '/api/dosya', pdf)).d.id, V2 = (await dan.i('POST', '/api/dosya', pdf)).d.id;
  r = await dan.i('GET', '/api/dosya/' + U); ok('ilanda durmayan dosyayı başkası açamaz', r.s === 403, r.s); r = await dan.i('GET', '/api/dosya/' + U + '/kucuk'); ok('küçük kopyasını da', r.s === 403, r.s); r = await dan.i('GET', '/api/dosya/' + V2); ok('yükleyen açar', r.s === 200, r.s);
  await yon.i('DELETE', '/api/dosya/' + U); await dan.i('DELETE', '/api/dosya/' + V2); }
// Rol, bozuk kayıt, gizli metin ve tarama
{ const y = (k, kol, id, veri, surum) => k.i('PUT', `/api/kayit/${kol}/${id}`, { veri, surum }), bul = async (k, id) => (await k.i('GET', '/api/senkron')).d.satirlar.find(x => x.id === id);
  let e = await bul(yon, 'ekip'); const eski = e.veri.uyeler;
  for (const rol of [undefined, '', 'Broker']) { r = await y(yon, 'settings', 'ekip', { uyeler: eski.map(u => u.id === 'd1' ? { ...u, rol } : u) }, e.surum); e = r.d; r = await dan.i('GET', '/api/hesaplar'); ok('rolü belirsiz üye danışman sayılır: ' + rol, r.s === 403, r); }
  r = await y(yon, 'settings', 'ekip', { uyeler: eski }, e.surum); eks = r.d.surum;
  let der = 1; for (let i = 0; i < 1500; i++) der = [der]; r = await y(dan, 'tasks', 'bz1', { baslik: 'x', not: der }); ok('çok derin kayıt yazılmaz', r.s === 400, r.s);
  for (const [kol, v] of [['listings', { tur: {} }], ['listings', { sahipId: { a: 1 } }], ['listings', { fotolar: {} }], ['listings', { fotolar: [null] }], ['listings', { danismanId: 5 }], ['clients', { ad: 5 }], ['deals', { asamaGecmisi: [null] }], ['deals', { teklifler: [{ tarih: {} }] }], ['tasks', { tarih: 1 }], ['listings', { eskiAlan: [1] }], ['listings', { etiketler: [{}] }]]) { r = await y(dan, kol, 'bz2', { baslik: 'x', ...v }); ok('bozuk türde alan yazılmaz: ' + JSON.stringify(v), r.s === 400 && r.d.hata === 'gecersiz_alan', r); }
  r = await y(dan, 'listings', 'bz3', { baslik: 'x', danismanId: 'd1', fiyat: 5, kaks: 1.5, taslak: false, yetki: null, fotolar: [], etiketler: ['acil'], eskiAlan: { oda: '3+1', ozellikler: ['Asansör'] }, ileride: { a: [1] }, fiyatGecmisi: [{ fiyat: 5, tarih: '2026-12-26' }] }); ok('olağan kayıt yazılır', r.s === 200, r);
  await y(yon, 'listings', 'bz4', { baslik: 'x', danismanId: Y, sbMetin: 'Cep 0532 000 11 22' }); ok('başkasının ilanında Sahibinden metni gelmez', !('sbMetin' in (await bul(dan, 'bz4')).veri) && 'sbMetin' in (await bul(yon, 'bz4')).veri);
  await y(dan, 'clients', 'bz5', { ad: 'Kendi', danismanId: 'd1' }); let c = await bul(yon, 'bz5'); r = await y(yon, 'clients', 'bz5', { ad: 'Devredildi', tel: '0532', danismanId: Y }, c.surum); r = await y(dan, 'listings', 'bz6', { baslik: 'x', danismanId: 'd1', sahipId: 'bz5' }); ok('devredilen müşteri mal sahibi yazılarak geri açılamaz', r.s === 403 && !(await bul(dan, 'bz5')).veri, r);
  r = await y(dan, 'clients', 'bz7', { ad: 'Yeni sahip', danismanId: Y }); r = await y(dan, 'listings', 'bz8', { baslik: 'x', danismanId: 'd1', sahipId: 'bz7' }); ok('kendi açtığı mal sahibini bağlar', r.s === 200, r);
  r = await dan.i('POST', '/api/mukerrer', { tel: '05320001122' }); ok('mükerrer sorulur', r.s === 200, r); for (let i = 0; i < 31; i++) r = await dan.i('POST', '/api/mukerrer', { tel: '053200011' + (10 + i) }); ok('numara taraması sınırlı', r.s === 429, r);
  r = await yab.i('POST', '/api/auth/sign-in/email', { email: 'a'.repeat(200000), password: 'x' }); ok('girişte büyük gövde reddedilir', r.s === 413, r.s);
  for (const [k, i] of [['listings', 'bz3'], ['listings', 'bz4'], ['listings', 'bz6'], ['listings', 'bz8'], ['clients', 'bz5'], ['clients', 'bz7']]) await yon.i('DELETE', `/api/kayit/${k}/${i}`); }
// İlanın mal sahibi: müşteri başka danışmanda olsa da ilanın sorumlusu görür
r = await yon.i('PUT', '/api/kayit/clients/ms1', { veri: { ad: 'Sahip', tel: '0555', danismanId: Y } });
r = await dan.i('PUT', '/api/kayit/listings/ms2', { veri: { baslik: 'Hile', danismanId: 'd1', sahipId: 'ms1' } }); ok('göremediği müşteriyi mal sahibi yazamaz', r.s === 403, r);
r = await yon.i('PUT', '/api/kayit/listings/ms3', { veri: { baslik: 'Devir', danismanId: Y, sahipId: 'ms1' } }); r = await dan.i('GET', '/api/senkron'); ok('mal sahibi önce gizli', r.d.satirlar.find(x => x.id === 'ms1').veri === null, r.s); let sm = r.d.sira;
r = await yon.i('PUT', '/api/kayit/listings/ms3', { surum: 1, veri: { baslik: 'Devir', danismanId: 'd1', sahipId: 'ms1' } }); r = await dan.i('GET', '/api/senkron?sonra=' + sm); ok('devirle mal sahibi açılır', r.d.satirlar.find(x => x.id === 'ms1')?.veri?.tel === '0555', r); sm = r.d.sira;
r = await dan.i('PUT', '/api/kayit/clients/ms1', { surum: 1, veri: { ad: 'Y', tel: '1', danismanId: 'd1' } }); ok('mal sahibini değiştiremez', r.s === 403, r);
r = await yon.i('PUT', '/api/kayit/listings/ms3', { surum: 2, veri: { baslik: 'Devir', danismanId: Y, sahipId: 'ms1' } }); r = await dan.i('GET', '/api/senkron?sonra=' + sm); ok('geri alınınca yeniden gizlenir', r.d.satirlar.find(x => x.id === 'ms1')?.veri === null, r);
// Müşteri linki
r = await yon.i('PUT', '/api/kayit/listings/pg', { veri: { baslik: 'Gizli <b>', danismanId: Y, durum: 'Pasif' } });
r = await yon.i('PUT', '/api/kayit/listings/py', { veri: { baslik: 'Yayın <b>', danismanId: Y, fiyat: 3250000, il: 'Manisa', mahalle: 'Hürriyet', adres: 'GIZLIADRES 5', sahipAd: 'GIZLISAHIP', sahipTel: '05550001122', not: 'GIZLINOT', isOrtagi: 'GIZLIORTAK', belgeler: [{ id: 'b'.repeat(32) }] } });
r = await yab.i('POST', '/api/paylasim', { ilanlar: ['py'], gun: 7 }); ok('girişsiz link açılmaz', r.s === 401, r);
r = await dan.i('POST', '/api/paylasim', { ilanlar: ['pg'], gun: 7 }); ok('yayında olmayan ilana link yok', r.s === 400, r);
r = await dan.i('POST', '/api/paylasim', { ilanlar: ['py'], gun: 3650 }); ok('sınırsız süre yok', r.s === 400, r); r = await dan.i('POST', '/api/paylasim', { ilanlar: ['py'], gun: 90 }); ok('90 gün kalktı', r.s === 400, r); r = await dan.i('POST', '/api/paylasim', { ilanlar: ['py'], gun: 15 }); ok('15 günlük link', r.s === 200 && Math.round((new Date(r.d.bitis) - Date.now()) / 864e5) === 15, r); await dan.i('DELETE', '/api/paylasim/' + r.d.id);
r = await dan.i('POST', '/api/paylasim', { ilanlar: ['py', 'pg'], gun: 7, kime: 'GIZLIKISI' }); ok('link açılır', r.s === 200 && /^[\w-]{22}$/.test(r.d.id) && r.d.ilanlar.length === 1, r); const L = r.d.id;
const metin = x => new TextDecoder().decode(x.d);
r = await yab.i('GET', '/p/' + L); ok('müşteri girişsiz görür', r.s === 200 && metin(r).includes('Yayın &lt;b&gt;') && metin(r).includes('3.250.000 ₺') && metin(r).includes('Hürriyet'), r.s); ok('gizli bilgi sızmaz', !/GIZLI|05550001122|b{32}/.test(metin(r))); ok('arama motoruna kapalı', /noindex/.test(r.h.get('x-robots-tag')));
r = await yab.i('GET', '/p/' + L + '/' + 'b'.repeat(32)); ok('linkten belge açılmaz', r.s === 404, r.s);
r = await yab.i('GET', '/p/' + 'A'.repeat(22)); ok('uydurma link açılmaz', r.s === 404, r.s);
r = await yab.i('GET', '/sunum?i=py'); ok('sunum giriş ister', !metin(r).includes('3.250.000'), r.s);
r = await dan.i('GET', '/sunum?i=py'); ok('sunum açılır', metin(r).includes('3.250.000 ₺') && !/GIZLI/.test(metin(r)), r.s);
r = await dan.i('GET', '/api/senkron?sonra=0'); ok('link eşitlemeye karışmaz', !r.d.satirlar.some(x => x.kol === 'paylasim'));
r = await yon.i('POST', '/api/paylasim', { ilanlar: ['py'], gun: 30 }); const L2 = r.d.id;
r = await dan.i('GET', '/api/paylasim'); ok('danışman kendi linklerini görür', r.d.linkler.length === 1 && r.d.linkler[0].id === L, r);
r = await dan.i('DELETE', '/api/paylasim/' + L2); ok('başkasının linkini kapatamaz', r.s === 403, r);
r = await yon.i('DELETE', '/api/paylasim/' + L); ok('link kapatılır', r.s === 200, r); r = await yab.i('GET', '/p/' + L); ok('kapanan link açılmaz', r.s === 404, r.s);
r = await yon.i('GET', '/api/senkron?sonra=0'); const py = r.d.satirlar.find(x => x.id === 'py'); await yon.i('PUT', '/api/kayit/listings/py', { surum: py.surum, veri: { ...py.veri, durum: 'Satıldı' } });
r = await yab.i('GET', '/p/' + L2); ok('satılan ilan linkten düşer', r.s === 200 && !metin(r).includes('3.250.000'), r.s);
// gizlilik: danışman başkasının müşteri ve fırsatını görmez
{
  const V = async (p, s = 0) => (await p.i('GET', '/api/senkron?sonra=' + s)).d.satirlar, bul = (l, id) => l.find(x => x.id === id), yaz = (p, kol, id, veri, surum) => p.i('PUT', `/api/kayit/${kol}/${id}`, { surum, veri });
  r = await yon.i('GET', '/api/senkron?sonra=0'); ok('senkron rolü bildirir', r.d.yonetici === true, r.d.yonetici);
  await yaz(yon, 'clients', 'gz-m', { ad: 'GizliKayıt', tel: '0532', danismanId: Y }); await yaz(yon, 'clients', 'gz-o', { ad: 'Ortak' }); await yaz(yon, 'deals', 'gz-f', { baslik: 'GizliKayıt', komisyon: 2, danismanId: Y }); await yaz(yon, 'deals', 'gz-f2', { baslik: 'İkili', danismanId: Y, ikinciDanismanId: 'd1' });
  await yaz(yon, 'activities', 'gz-a', { ozet: 'Eski görüşme', musteriId: 'gz-m', danismanId: Y }); await yaz(yon, 'tasks', 'gz-t', { baslik: 'Ara', musteriId: 'gz-m', danismanId: Y }); await yaz(yon, 'listings', 'gz-l', { baslik: 'İlan', sahipAd: 'Mal S', sahipTel: '0533', danismanId: Y });
  let l = await V(dan); ok('başkasının müşteri, fırsat, görev ve geçmişi gelmez', ['gz-m', 'gz-f', 'gz-a', 'gz-t'].every(i => bul(l, i).veri === null) && !JSON.stringify(l).includes('GizliKayıt'), l);
  ok('ortak ve ikinci danışman kaydı gelir', bul(l, 'gz-o').veri && bul(l, 'gz-f2').veri); ok('ilan gelir, mal sahibi gelmez', bul(l, 'gz-l').veri.baslik === 'İlan' && !('sahipTel' in bul(l, 'gz-l').veri) && !('sahipAd' in bul(l, 'gz-l').veri));
  l = await V(yon); ok('yönetici hepsini görür', ['gz-m', 'gz-f', 'gz-a', 'gz-t'].every(i => bul(l, i).veri) && bul(l, 'gz-l').veri.sahipTel === '0533');
  r = await yaz(dan, 'clients', 'gz-m', { ad: 'x', danismanId: 'd1' }, 99); ok('gizli kaydı ne çakışmayla ne yazarak alabilir', r.s === 403 && !JSON.stringify(r.d).includes('GizliKayıt'), r);
  r = await yaz(dan, 'listings', 'gz-l', { ...bul(await V(dan), 'gz-l').veri, yetkiGorevi: '2027-02-02' }, 1); ok('otomatik alan yazılır, yanıtta mal sahibi yok', r.s === 200 && !('sahipTel' in r.d.veri), r); ok('mal sahibi kaybolmaz', bul(await V(yon), 'gz-l').veri.sahipTel === '0533');
  // bütün ilanları düzenleyebilen danışman, ilanı üstüne alarak mal sahibini açamaz
  { const ekip = async yetki => { const e = bul(await V(yon), 'ekip'); e.veri.uyeler.find(u => u.id === 'd1').yetki = yetki; await yaz(yon, 'settings', 'ekip', e.veri, e.surum); }, ilan = async p => bul(await V(p), 'gz-l'), dene = async o => { const x = await ilan(dan); return yaz(dan, 'listings', 'gz-l', { ...x.veri, ...o }, x.surum); };
    for (const sahip of [false, true]) { await ekip({ ilanDuzenle: 'hepsi', sahip }); for (const [ad, o] of [['ikinci danışman olarak', { ikinciDanismanId: 'd1' }], ['sorumlu olarak', { danismanId: 'd1' }], ['boşa çıkararak', { danismanId: '' }]]) { r = await dene(o); ok(`başkasının ilanı ${ad} üste alınamaz (sahip yetkisi ${sahip ? 'var' : 'yok'})`, r.s === 403 && r.d.hata === 'ustune_alma' && !JSON.stringify(r.d).includes('0533'), r); } }
    await ekip({ ilanDuzenle: 'hepsi', sahip: false }); r = await dene({ baslik: 'Düzenlendi' }); ok('başkasının ilanını düzenleme sürer, mal sahibi gelmez', r.s === 200 && r.d.veri.baslik === 'Düzenlendi' && !('sahipTel' in r.d.veri), r);
    let x = await ilan(yon); r = await yaz(yon, 'listings', 'gz-l', { ...x.veri, danismanId: 'd1' }, x.surum); ok('yönetici ilanı devreder, yeni sorumlu mal sahibini görür', r.s === 200 && (await ilan(dan)).veri.sahipTel === '0533', r);
    r = await dene({ danismanId: Y }); ok('sorumlusu kendi ilanını devreder', r.s === 200 && !('sahipTel' in (await ilan(dan)).veri), r); await ekip({}); eks = bul(await V(yon), 'ekip').surum; }
  r = await dan.i('GET', '/api/gizli-bagli/gz-m'); ok('gizli bağlı kayıt sayısı', r.d.adet === 2, r); r = await yon.i('GET', '/api/gizli-bagli/gz-m'); ok('yöneticide gizli bağlı yok', r.d.adet === 0, r);
  let s = Math.max(...(await V(dan)).map(x => x.sira)); r = await yaz(yon, 'clients', 'gz-m', { ad: 'GizliKayıt', tel: '0532', danismanId: 'd1' }, 1); l = await V(dan, s); ok('devredilince müşteri ve geçmişi gelir', ['gz-m', 'gz-a', 'gz-t'].every(i => bul(l, i)?.veri), l); ok('sıra numaraları tekil', new Set((await V(yon)).map(x => x.sira)).size === (await V(yon)).length);
  s = Math.max(...l.map(x => x.sira)); r = await yaz(dan, 'clients', 'gz-m', { ad: 'GizliKayıt', tel: '0532', danismanId: Y }, 2); ok('başkasına verince içerik geri dönmez', r.s === 200 && r.d.veri === null, r); l = await V(dan, s); ok('veren kişiden geçmiş de kalkar', bul(l, 'gz-a').veri === null && bul(l, 'gz-t').veri === null, l);
}
r = await yon.i('GET', '/api/hesaplar'); const dh = r.d.hesaplar.find(h => h.danismanId === 'd1');
r = await yon.i('POST', `/api/hesaplar/${dh.id}/sifre`, {}); const g2 = r.d.sifre; ok('şifre sıfırla', r.s === 200 && g2, r);
r = await dan.i('GET', '/api/senkron'); ok('sıfırlayınca oturum kapanır', r.s === 401, r);
r = await dan.gir('dan@ornek.com', 'danisman-123'); ok('eski şifre geçersiz', r.s === 401, r);
r = await dan.gir('dan@ornek.com', g2); await dan.i('POST', '/api/sifre', { eski: g2, yeni: 'danisman-456' });
r = await yon.i('PUT', '/api/kayit/settings/ekip', { surum: eks, veri: { uyeler: [{ id: Y, ad: 'Yön', rol: 'Yönetici' }] } }); ok('ekipten çıkar', r.s === 200, r);
r = await dan.i('GET', '/api/senkron'); ok('çıkarılan erişemez', r.s === 403 && r.d.hata === 'ekipte_degil', r);
// kurucu kurtarma kodu
r = await yab.i('GET', '/api/kurtarma/kod'); ok('girişsiz kurtarma kodu yok', r.s === 401, r);
r = await yon.i('GET', '/api/kurtarma/kod'); ok('başta kod yok', r.s === 200 && r.d.tarih === null, r);
{ await yon.i('POST', '/api/hata', { mesaj: 'surum denemesi rakam', surum: '12345678' }); await yon.i('POST', '/api/hata', { mesaj: 'surum denemesi telefon', surum: '05320000001' }); const h = (await yon.i('GET', '/api/hata')).d.hatalar, s = ad => h.find(x => x.mesaj === 'surum denemesi ' + ad)?.surum;
  ok('yalnız rakamdan oluşan sürüm kodu gizlenmez, telefon gizlenir', s('rakam') === '12345678' && s('telefon') === '[sayı]', [s('rakam'), s('telefon')]); await yon.i('DELETE', '/api/hata'); }
r = await yon.i('POST', '/api/kurtarma/kod', { sifre: 'yanlis-sifre' }); ok('kod için şifre gerekir', r.s === 400 && r.d.hata === 'sifre_yanlis', r);
r = await yon.i('POST', '/api/kurtarma/kod', { sifre: 'yonetici-123' }); const kk1 = r.d.kod; ok('kod oluşur', /^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/.test(kk1), r);
r = await yon.i('POST', '/api/kurtarma/kod', { sifre: 'yonetici-123' }); const kk2 = r.d.kod; r = await yon.i('GET', '/api/kurtarma/kod'); ok('kod geri okunamaz', r.d.tarih && !JSON.stringify(r.d).includes(kk2), r);
const kur = (kod, eposta = 'yon@ornek.com', yeni = 'yonetici-456') => yab.i('POST', '/api/kurtarma', { eposta, kod, yeni });
r = await kur(kk1); ok('yenilenince eski kod geçersiz', r.s === 403, r);
r = await kur(kk2, 'yok@ornek.com'); ok('başka e-posta aynı yanıtı alır', r.s === 403 && r.d.hata === 'kurtarma_yanlis', r);
r = await kur(kk2, undefined, 'kisa'); ok('kısa yeni şifre kodu harcamaz', r.s === 400, r);
r = await kur(kk2.toLowerCase().replaceAll('-', ' '), ' Yon@Ornek.com '); ok('kodla şifre yenilenir', r.s === 200, r);
r = await yon.i('GET', '/api/senkron'); ok('kurtarma eski oturumları kapatır', r.s === 401, r);
r = await kur(kk2); ok('kod bir kez kullanılır', r.s === 403, r);
r = await yon.gir('yon@ornek.com', 'yonetici-456'); ok('yeni şifreyle giriş', r.s === 200, r);
r = await yon.i('POST', '/api/kurtarma/kod', { sifre: 'yonetici-123' }); ok('kurucunun eski şifresi geçersiz', r.s === 400 && r.d.hata === 'sifre_yanlis', r); // giriş denemesi sınırına takılmasın diye buradan
for (let i = 0; i < 6; i++) r = await kur('AAAA'); ok('kurtarma denemesi sınırı', r.s === 429, r);
for (let i = 0; i < 7; i++) r = await yon.i('POST', '/api/sifre', { eski: 'tahmin-' + i, yeni: 'yonetici-789' }); ok('Hesabım: şifre denemesi sınırı', r.s === 429 && r.d.hata === 'cok_deneme', r);
r = await yab.i('GET', '/'); { const c = r.h.get('content-security-policy'), b = c.match(/script-src [^;]+/)[0]; ok('sayfada yalnızca kendi betikleri çalışır', !b.includes('unsafe-inline') && b.match(/'sha256-/g)?.length === 3, b); ok('kamera ve mikrofon kapalı, konum yalnızca kendine', /geolocation=\(self\), camera=\(\), microphone=\(\)/.test(r.h.get('permissions-policy')), r.h.get('permissions-policy')); }
r = await yon.i('GET', '/api/kayit/listings/%E0%A4%A'); ok('bozuk kayıt adresi sunucu hatası vermez', r.s === 404, r);
r = await yon.i('GET', '/api/gizli-bagli/%E0%A4%A'); ok('bozuk bağlı kayıt adresi de', r.s === 404, r);
let son; for (let i = 0; i < 9; i++) son = await yab.gir('yon@ornek.com', 'deneme-' + i); ok('şifre denemesi sınırı', son.s === 429, son);
console.log(`${gecen} geçti, ${kalan} kaldı`); process.exit(kalan ? 1 : 0);
