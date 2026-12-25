// “Pusula’ya aktar” yer imi düğmesi: örnek ilan sayfasında (gerçek siteye bağlanmaz) çalıştırılır. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
const li = o => Object.entries(o).map(([k, v]) => `<li><strong>${k}</strong>&nbsp;<span>${v}</span></li>`).join('');
const SAYFA = `<!doctype html><meta charset="utf-8"><div class="classifiedDetailTitle"><h1>Hürriyet'te 3+1 "ferah" daire &lt;b&gt;</h1></div><img src="https://i0.shbdn.com/photos/11/22/x5_1234567890.jpg">
<div class="classifiedInfo"><h3>3.250.000 TL</h3><h2><a href="/satilik/manisa">Manisa</a> / <a href="/satilik/manisa-akhisar">Akhisar</a> / <a href="/satilik/manisa-akhisar-hurriyet">Hürriyet Mh.</a></h2>
<ul class="classifiedInfoList">${li({ 'İlan No': '1234567890', 'İlan Tarihi': '20 Aralık 2026', 'Emlak Tipi': 'Satılık Daire', 'm² (Brüt)': '140', 'm² (Net)': '120', 'Oda Sayısı': '3+1', 'Bina Yaşı': '5', 'Bulunduğu Kat': '2', 'Kat Sayısı': '4', 'Isıtma': 'Doğalgaz (Kombi)' })}</ul></div>
<div class="satici">Satıcı Kişi 0532 999 88 77</div><h3>Açıklama</h3><div id="classifiedDescription">Merkezi konumda, güney cephe. <script>window.x=1</script></div>`;
(async () => {
  const b = await chromium.launch(), hata = [], c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1366, height: 900 } }); c.setDefaultTimeout(8000); const izle = p => p.on('pageerror', e => hata.push(e.message)); c.on('page', izle);
  const istek = []; await c.route(/sahibinden\.com|shbdn\.com/, r => { istek.push(r.request().url()); return /shbdn/.test(r.request().url()) ? r.abort() : r.fulfill({ contentType: 'text/html; charset=utf-8', body: SAYFA }); });
  const p = await c.newPage(); await p.goto(K);
  const api = (q, m, u, v) => q.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  await api(p, 'POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); const gir = async q => { await q.fill('#kp-ep', 'ada@ornek.com'); await q.fill('#kp-s', 'ada-sifre-12'); await q.click('#kapi button[type=submit]'); };
  await p.reload(); await gir(p); await p.waitForSelector('#hesabim:not([hidden])');
  await p.goto(K + '/?x=1#taslak'); await p.waitForSelector('#main [data-act="sb-open"]'); await p.click('#main [data-act="sb-open"]'); await p.waitForSelector('#sb-dugme'); await p.waitForTimeout(350); await p.screenshot({ path: CIK + '/sb-pencere.png' });
  const href = await p.getAttribute('#sb-dugme', 'href'); ok('düğme yer imi olarak saklanabilir', href.startsWith('javascript:') && href.length < 9000, href.length);
  await p.click('#sb-dugme'); ok('Pusula içinde basınca ne yapılacağı yazar', /sürükleyin/.test(await p.textContent('#toast')));
  await p.setViewportSize({ width: 390, height: 844 }); ok('telefonda düğme gizli', !await p.isVisible('#sb-dugme')); await p.setViewportSize({ width: 1366, height: 900 });
  const bas = q => q.evaluate(k => { (0, eval)(k); }, decodeURIComponent(href.slice(11)));
  const liste = async () => (await api(p, 'GET', 'senkron?sonra=0')).d.satirlar.filter(x => x.kol === 'listings' && x.veri).map(x => x.veri);
  // ilan sayfasında
  const s = await c.newPage(); await s.goto('https://www.sahibinden.com/ilan/emlak-konut-satilik-hurriyet-te-3-plus1-1234567890/detay?utm=1'); istek.length = 0;
  const [y] = await Promise.all([c.waitForEvent('page'), bas(s)]); await y.waitForSelector('#sb-prev .kv'); await y.waitForTimeout(350); await y.screenshot({ path: CIK + '/sb-geldi.png' });
  const t = await y.textContent('#sb-prev'); ok('bilgiler geldi', ['Hürriyet\'te 3+1 "ferah" daire', '3.250.000', 'Manisa', 'Akhisar', '3+1', '140', '120', '1234567890', 'güney cephe'].every(x => t.includes(x)), t);
  ok('adres çubuğunda ilan bilgisi kalmaz', new URL(y.url()).hash === '#taslak', y.url()); ok('satıcının adı ve telefonu alınmaz', !/Satıcı|0532/.test(await y.inputValue('#sb-text'))); ok('Sahibinden’e yeni istek gitmez', !istek.length, istek); ok('onaysız kayıt oluşmaz', (await liste()).length === 0);
  await y.click('#sb-add'); await y.waitForSelector('.det2'); await y.waitForTimeout(600); const l = (await liste())[0] || {};
  ok('taslağa eklendi', l.taslak === true && l.fiyat === 3250000 && l.il === 'Manisa' && l.ilce === 'Akhisar' && l.mahalle === 'Hürriyet' && l.oda === '3+1' && l.net === 120 && l.brut === 140 && l.binaYasi === 5 && l.kategori === 'Daire' && l.tur === 'Satılık' && l.portalNo === '1234567890', l);
  ok('ilan adresi temiz', l.portalSahibinden === 'https://www.sahibinden.com/ilan/emlak-konut-satilik-hurriyet-te-3-plus1-1234567890/detay', l.portalSahibinden);
  await y.reload(); await y.waitForSelector('html.pm-ready'); await y.waitForTimeout(800); ok('yenileyince pencere yeniden açılmaz', !await y.evaluate(() => document.querySelector('#modal').open)); await y.close();
  // yeni sekme engellenirse aynı sekme; giriş yapılmamışsa giriş sonrası
  await c.clearCookies(); await s.evaluate(() => { window.open = () => null; }); await bas(s); await s.waitForSelector('#kp-s'); await gir(s); await s.waitForSelector('#sb-prev .kv'); ok('giriş yapılmamışsa giriş sonrası açılır', /3\.250\.000/.test(await s.textContent('#sb-prev')));
  // ilan dışı sayfa ve uydurma adresler
  const d = await c.newPage(); await d.goto('https://www.sahibinden.com/satilik'); let u = ''; d.on('dialog', x => { u = x.message(); x.accept(); }); await bas(d); ok('ilan olmayan sayfada uyarır', /ilanın sayfasını açın/.test(u) && /satilik$/.test(d.url()), u);
  const kotu = async h => { await d.goto('about:blank'); await d.goto(K + '/#sb=' + h); await d.waitForSelector('html.pm-ready'); await d.waitForTimeout(700); return d.evaluate(() => document.querySelector('#modal').open); };
  ok('bozuk ya da yabancı adresli bilgi açılmaz', !await kotu('%7Bbozuk') && !await kotu(encodeURIComponent(JSON.stringify({ u: 'https://kotu.example/ilan/1', m: 'x', h: '' }))));
  await kotu(encodeURIComponent(JSON.stringify({ u: 'https://www.sahibinden.com/ilan/a-1234567/detay', m: 'İlan No 1234567\n<img src=x onerror="window.KOTU=1">', h: '<h1><img src=x onerror="window.KOTU=1">Başlık satılık daire</h1><img src=x onerror="window.KOTU=1">' }))); ok('gelen metin kod olarak çalışmaz', await d.evaluate(() => document.querySelector('#modal').open && !window.KOTU));
  ok('sayfa hatası yok', !hata.length, hata); console.log(kalan ? kalan + ' kaldı' : 'tamam'); await b.close(); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.slice(0, 500)); process.exit(1); });
