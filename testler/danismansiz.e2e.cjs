// Danışmanı eşleşmeyen ilanlar paneli testi. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const ac = async (w = 1366, h = 900, renk = 'light') => { const c = await b.newContext({ locale: 'tr-TR', timezoneId: 'Europe/Istanbul', viewport: { width: w, height: h }, colorScheme: renk }); await c.route(u => !u.href.startsWith(K) && !/^(data|blob):/.test(u.protocol), r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => hata.push(e.message)); return p; };
  const api = (p, m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  const git = async (p, h) => { await p.goto(K + '/?x=' + Math.random() + '#' + h); await p.waitForSelector('html.pm-ready'); await p.waitForTimeout(500); };
  const y = await ac(); await y.goto(K); await api(y, 'POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); await api(y, 'POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  const hep = async (p = y) => Object.fromEntries((await api(p, 'GET', 'senkron?sonra=0')).d.satirlar.map(x => [x.id, x]));
  const koy = async (k, id, veri) => { const e = (await hep())[id], r = await api(y, 'PUT', `kayit/${k}/${id}`, { veri, surum: e && e.surum }); if (r.s !== 200) throw new Error('koy ' + id + ' ' + r.s + JSON.stringify(r.d)); };
  const A = (await api(y, 'GET', 'oturum')).d.kisi.danismanId, ek = (await hep()).ekip.veri;
  await koy('settings', 'ekip', { ...ek, uyeler: ek.uyeler.concat([{ id: 'v1', ad: 'Veli Danışman', rol: 'Danışman' }]) }); const gecici = (await api(y, 'POST', 'hesaplar', { danismanId: 'v1', eposta: 'veli@ornek.com' })).d.sifre;
  const l = { tur: 'Satılık', kategori: 'Daire', fiyat: 3000000, durum: 'Aktif', il: 'Manisa', ilce: 'Akhisar', mahalle: 'Hürriyet', oda: '3+1', net: 110, taslak: false };
  await koy('listings', 'tam', { ...l, baslik: 'Sorumlusu olan', danismanId: A }); await git(y, 'portfoy'); ok('hepsi eşleşiyorsa panel çıkmaz', !await y.$('.esl'));
  await koy('listings', 'bos', { ...l, baslik: 'Danışmansız daire' }); await koy('listings', 'eski', { ...l, baslik: 'Ayrılanın dairesi', danismanId: 'gitti' }); await koy('listings', 'tas', { ...l, baslik: 'Danışmansız taslak <b>', taslak: true });
  const tasma = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const [w, h, r] of [[1366, 900, 'dark'], [1200, 800, 'light']]) { await y.setViewportSize({ width: w, height: h }); await y.emulateMedia({ colorScheme: r }); await git(y, 'portfoy');
    const k = await y.evaluate(() => { const e = document.querySelector('.esl').getBoundingClientRect(), c = document.querySelector('.cards').getBoundingClientRect(); return { sag: e.left >= c.right, ust: Math.abs(e.top - c.top) < 2, t: document.querySelector('.esl').innerText }; });
    ok('panel listenin sağında ' + w, k.sag && k.ust && await tasma(y) <= 0, k); ok('üç ilan ve nedeni yazar ' + w, /3/.test(k.t) && /Danışmansız daire/.test(k.t) && /Danışman seçilmemiş/.test(k.t) && /Danışmanı ekipten ayrılmış/.test(k.t) && /<b>/.test(k.t) && /Taslak/.test(k.t) && !/Sorumlusu olan/.test(k.t), k.t); await y.screenshot({ path: CIK + '/esl-' + w + '.png' }); }
  for (const g of ['tablo', 'harita']) { await y.click(`[data-act="view"][data-v="${g}"]`); await y.waitForTimeout(300); ok(g + ' görünümünde de sağda', await y.isVisible('.esl') && await tasma(y) <= 0); await y.screenshot({ path: CIK + '/esl-' + g + '.png' }); }
  await y.click('[data-act="view"]:not([data-v="tablo"]):not([data-v="harita"])'); await y.waitForTimeout(200);
  await y.click('.esl .linkish >> nth=0'); await y.waitForSelector('#modal .dlg-b'); ok('ada basınca ilan açılır', true); await y.click('#modal [data-act="close"]');
  await y.selectOption('[data-esl="eski"]', 'v1'); await y.waitForFunction(() => !document.querySelector('[data-esl="eski"]')); let v = (await hep()).eski.veri; ok('seçince danışman atanır, geçmişe yazılır', v.danismanId === 'v1' && v.fiyat === 3000000 && v.danismanGecmisi.length === 1 && /Veli Danışman sorumluluğuna/.test(await y.textContent('#toast')), v);
  await y.click('.esl>summary'); await koy('listings', 'tam', { ...l, baslik: 'Sorumlusu olan 2', danismanId: A }); await y.waitForFunction(() => /Sorumlusu olan 2/.test(document.querySelector('#main').textContent), null, { timeout: 30000 }).catch(() => {}); ok('kapatınca yenilenmede kapalı kalır', !await y.evaluate(() => document.querySelector('.esl').open));
  await git(y, 'taslak'); ok('Taslak Portföy’de de görünür', await y.isVisible('.esl [data-esl="tas"]'));
  // danışman
  await koy('listings', 'eski2', { ...l, baslik: 'Ayrılanın ikinci dairesi', danismanId: 'gitti' });
  const d = await ac(390, 844); await d.goto(K); await api(d, 'POST', 'auth/sign-in/email', { email: 'veli@ornek.com', password: gecici }); await api(d, 'POST', 'sifre', { eski: gecici, yeni: 'veli-sifre-34' }); await git(d, 'portfoy');
  const m = await d.evaluate(() => { const e = document.querySelector('.esl'), r = e.getBoundingClientRect(); return { acik: e.open, ust: r.bottom <= document.querySelector('.cards').getBoundingClientRect().top, h: e.querySelector('summary').getBoundingClientRect().height }; }); ok('telefonda listenin üstünde, kapalı', !m.acik && m.ust && m.h >= 44 && await tasma(d) <= 0, m); await d.screenshot({ path: CIK + '/esl-tel.png' });
  await d.click('.esl>summary'); await d.waitForTimeout(200); await d.screenshot({ path: CIK + '/esl-tel-acik.png' }); ok('danışman boştakini atar, ayrılanınkini değiştiremez', await d.isVisible('[data-esl="bos"]') && !await d.$('[data-esl="eski2"]') && /ikinci dairesi/.test(await d.textContent('.esl')) && (await d.locator('[data-esl="bos"]').boundingBox()).height >= 44);
  await d.selectOption('[data-esl="bos"]', 'v1'); await d.waitForFunction(() => !document.querySelector('[data-esl="bos"]')); ok('danışman boştaki ilanı üstlenir', (await hep()).bos.veri.danismanId === 'v1');
  ok('sayfa hatası yok', !hata.length, hata); console.log(kalan ? kalan + ' kaldı' : 'tamam'); await b.close(); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.slice(0, 600)); process.exit(1); });
