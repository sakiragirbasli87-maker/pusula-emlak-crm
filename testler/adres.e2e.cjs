/* Akhisar'ın mahalle ve sokak önerileri. Boş veritabanlı yerel sunucu ister.
   ADRES=http://localhost:8799 node testler/adres.e2e.cjs */
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
(async () => {
  const b = await chromium.launch(); let kaldi = 0; const hata = [], ok = (ad, x, ek) => { console.log((x ? '✔ ' : '✘ ') + ad, x ? '' : JSON.stringify(ek ?? '')); if (!x) kaldi++; };
  const c = await b.newContext({ viewport: { width: 1360, height: 900 }, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }), p = await c.newPage(); p.on('pageerror', e => hata.push(e.message));
  let istek = 0; p.on('request', r => { if (/adresler\.js/.test(r.url())) istek++; });
  const api = (m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  await p.goto(K); await api('POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); await api('POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  await p.goto(K + '/?x=1#portfoy'); await p.waitForSelector('html.pm-ready');
  const ac = async (o) => { await p.evaluate(o => { const x = document.createElement('button'); Object.assign(x.dataset, o); document.body.append(x); x.click(); x.remove(); }, o); await p.waitForSelector('#frm'); }, liste = k => p.$$eval('#dl-' + k + ' option', a => a.map(x => x.value)), dur = ms => p.waitForTimeout(ms);
  await ac({ act: 'new', col: 'listings' });
  ok('ilçe yazılmadan liste inmez', istek === 0 && !(await liste('mahalle')).length);
  await p.fill('#fld-ilce', 'Salihli'); await dur(300); ok('listesi olmayan ilçede öneri çıkmaz', istek === 0 && !(await liste('mahalle')).length);
  await p.fill('#fld-ilce', 'AKHİSAR'); await dur(500); let m = await liste('mahalle'); ok('Akhisar’ın bütün mahalleleri gelir', m.length === 110 && ['Paşa', 'Ragıpbey', 'Ulucami', 'Zeytinliova', 'Süleymanlı OSB'].every(x => m.includes(x)), m.length);
  ok('mahalle seçilmeden sokak çıkmaz', !(await liste('adres')).length);
  await p.fill('#fld-mahalle', 'Paşa'); await dur(200); let s = await liste('adres'); ok('mahallenin sokakları gelir', s.length === 31 && s.includes('145. Sokak') && s.includes('14. Cadde (Şehit Teğmen Tahir Ün)'), s);
  await p.fill('#fld-mahalle', 'Ragıp Bey Mah.'); await dur(200); s = await liste('adres'); ok('farklı yazılan mahalle de tanınır', s.length === 18 && s.includes('156. Sokak'), s.length);
  await p.fill('#fld-mahalle', 'Zeytinliova'); await dur(200); s = await liste('adres'); ok('adlı sokaklar düzgün yazılır', s.includes('Aktaş Sokak') && s.includes('Cumhuriyet Caddesi') && !s.some(x => /_|\(Sokak\)|\(Cadde\)/.test(x)), s.slice(0, 5));
  await p.fill('#fld-mahalle', 'Listede Olmayan'); await p.fill('#fld-adres', 'Deneme Sokak No: 5'); await p.fill('#fld-baslik', 'Adres denemesi'); await p.fill('#fld-fiyat', '1000000'); await dur(200); ok('bilinmeyen mahallede öneri çıkmaz', !(await liste('adres')).length);
  await p.click('#frm button[type=submit]'); await p.waitForFunction(() => !document.querySelector('#frm')); await dur(500); const r = (await api('GET', 'senkron')).d.satirlar.map(x => typeof x.veri === 'string' ? JSON.parse(x.veri) : x.veri).find(x => x && x.baslik === 'Adres denemesi');
  ok('elle yazılan mahalle ve adres kaydedilir', r && r.mahalle === 'Listede Olmayan' && r.adres === 'Deneme Sokak No: 5', r);
  ok('liste bir kez iner', istek === 1, istek); ok('sayfa hatası yok', !hata.length, hata);
  await p.setViewportSize({ width: 390, height: 844 }); await ac({ act: 'new', col: 'listings' }); await p.fill('#fld-ilce', 'Akhisar'); await p.fill('#fld-mahalle', 'Paşa'); await dur(300); await p.locator('#fld-adres').scrollIntoViewIfNeeded();
  await p.screenshot({ path: CIK + '/adres.png' }); await b.close(); console.log(kaldi ? kaldi + ' kaldı' : 'HEPSİ GEÇTİ'); process.exit(kaldi ? 1 : 0);
})();
