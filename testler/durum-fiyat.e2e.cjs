// İlan penceresinden durum ve fiyat değiştirme, geri alma, portal hatırlatması. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const ac = async (w = 1366, h = 900, renk = 'light') => { const c = await b.newContext({ locale: 'tr-TR', viewport: { width: w, height: h }, colorScheme: renk }); await c.route(u => !u.href.startsWith(K) && !/^(data|blob):/.test(u.protocol), r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => hata.push(e.message)); return p; };
  const api = (p, m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  const y = await ac(); await y.goto(K); await api(y, 'POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' });
  await api(y, 'POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  const git = async (p, h) => { await p.goto(K + '/?x=' + Math.random() + '#' + h); await p.waitForSelector('html.pm-ready'); await p.waitForTimeout(500); };
  const hep = async (p = y) => Object.fromEntries((await api(p, 'GET', 'senkron?sonra=0')).d.satirlar.map(x => [x.id, x]));
  const koy = async (k, id, veri) => { const e = (await hep())[id]; const r = await api(y, 'PUT', `kayit/${k}/${id}`, { veri, surum: e && e.surum }); if (r.s !== 200) throw new Error('koy ' + id + ' ' + r.s); };
  const A = (await api(y, 'GET', 'oturum')).d.kisi.danismanId;
  await koy('settings', 'ekip', { uyeler: [{ id: A, ad: 'Ada Kurucu', rol: 'Yönetici' }, { id: 'b1', ad: 'Bora', rol: 'Danışman' }, { id: 'c1', ad: 'Cem', rol: 'Danışman' }, { id: 'e1', ad: 'Eda', rol: 'Danışman' }] });
  const hesap = async (id, w, h, r) => { const e = id + '@ornek.com', x = await api(y, 'POST', 'hesaplar', { danismanId: id, eposta: e }), p = await ac(w, h, r); await p.goto(K); await api(p, 'POST', 'auth/sign-in/email', { email: e, password: x.d.sifre }); await api(p, 'POST', 'sifre', { eski: x.d.sifre, yeni: 'danisman-' + id + '-1' }); await git(p, 'panel'); return p; };
  const T = n => new Date(Date.now() + n * 864e5).toISOString(), ilan = (id, o) => koy('listings', id, { baslik: 'İlan ' + id, tur: 'Satılık', kategori: 'Daire', durum: 'Aktif', fiyat: 3000000, paraBirimi: 'TL', il: 'Manisa', ilce: 'Akhisar', mahalle: 'Paşa', oda: '3+1', net: 100, taslak: false, danismanId: A, olusturma: T(-10), durumGecmisi: [{ tarih: T(-10), durum: 'Aktif' }], fiyatGecmisi: [{ tarih: T(-10).slice(0, 10), fiyat: 3000000 }], ...o });
  await ilan('i1', { portalSahibinden: 'https://www.sahibinden.com/ilan/1', not: 'ilk not' }); await ilan('i2', { tur: 'Kiralık', fiyat: 20000 }); await ilan('i3', { taslak: true }); await ilan('i4', { danismanId: 'c1' }); await ilan('i5', { danismanId: 'b1' }); await ilan('i6', { durum: 'Pasif', portalSahibinden: 'https://www.sahibinden.com/ilan/6', durumGecmisi: [{ tarih: T(-30), durum: 'Pasif' }] });
  const veri = async id => (await hep())[id].veri, D = '[data-ilan-durum]', FY = '[data-act="dz-fy"]', ac1 = async (id, p = y) => { await git(p, 'portfoy'); const m = p.locator('[data-act="mine"][data-v="0"]'); if (await m.count()) await m.first().click(); await p.click(`#main [data-act="det"][data-id="${id}"]`); await p.waitForSelector('#modal[open] .big-price'); await p.waitForTimeout(250); }, geriAl = async (p = y) => { await p.click('#toast [data-act="toast-act"]'); await p.waitForTimeout(500); }, cek = (a, p = y) => p.screenshot({ path: `${CIK}/dfy-${a}.png` });

  // durum
  await ac1('i1'); ok('satılıkta seçenekler', (await y.$$eval(D + ' option', l => l.map(o => o.textContent).join())) === 'Yayında,Rezerve,Satıldı,Pasif'); await cek('ilan');
  await y.selectOption(D, 'Satıldı'); await y.waitForSelector('#toast.has-acts'); await y.waitForTimeout(300); let v = await veri('i1');
  ok('durum hemen kaydolur, geçmişe yazılır', v.durum === 'Satıldı' && v.durumGecmisi.length === 2 && v.durumGecmisi[1].durum === 'Satıldı' && v.fiyat === 3000000 && v.not === 'ilk not', v);
  ok('pencere açık kalır, üstteki etiket yenilenir', /Satıldı/.test(await y.textContent('#modal .dlg-h'))); ok('portaldan kaldırma hatırlatması ve bağlantısı', await y.locator('#modal .banner a[href="https://www.sahibinden.com/ilan/1"]').count() === 1); await cek('satildi');
  await geriAl(); v = await veri('i1'); ok('geri al: durum ve geçmiş eski hâlinde', v.durum === 'Aktif' && v.durumGecmisi.length === 1, v.durumGecmisi); ok('geri alınca hatırlatma kalkar', !/portallardan da kaldırın/.test(await y.textContent('#modal')));
  await y.selectOption(D, 'Opsiyonlu'); await y.waitForTimeout(400); ok('rezervede hatırlatma çıkmaz', (await veri('i1')).durum === 'Opsiyonlu' && !/portallar/i.test(await y.textContent('#modal .dlg-b') + await y.textContent('#toast')));

  // fiyat
  await y.click(FY); ok('kutu dolu ve odakta gelir', await y.evaluate(() => document.activeElement.classList.contains('dz-fiyat') && document.activeElement.value === '3.000.000')); await cek('fiyat');
  await y.fill('.dz-fiyat', ''); await y.click('[data-act="dz-ok"]'); ok('boş fiyat kaydedilmez', /Fiyatı yazın/.test(await y.textContent('#modal'))); await y.fill('.dz-fiyat', '0'); await y.press('.dz-fiyat', 'Enter'); await y.waitForTimeout(200); ok('sıfır kaydedilmez', (await veri('i1')).fiyat === 3000000 && await y.locator('.dz-fiyat').count() === 1);
  await y.fill('.dz-fiyat', ''); await y.type('.dz-fiyat', '2850000'); ok('binlik ayraç konur', await y.inputValue('.dz-fiyat') === '2.850.000'); await y.press('.dz-fiyat', 'Enter'); await y.waitForTimeout(500); v = await veri('i1');
  ok('fiyat kaydolur, geçmişe yazılır', v.fiyat === 2850000 && v.fiyatGecmisi.length === 2 && v.durum === 'Opsiyonlu', v); ok('ekranda yeni fiyat, kutu kapalı', /2\.850\.000/.test(await y.textContent('.big-price')) && !await y.locator('.dz-fiyat').count());
  await geriAl(); v = await veri('i1'); ok('geri al: fiyat ve geçmiş eski hâlinde', v.fiyat === 3000000 && v.fiyatGecmisi.length === 1, v.fiyatGecmisi);
  await y.click(FY); await y.press('.dz-fiyat', 'Enter'); await y.waitForTimeout(250); ok('aynı fiyat yazmaz', (await veri('i1')).fiyatGecmisi.length === 1 && !await y.locator('.dz-fiyat').count());
  await y.click(FY); await y.fill('.dz-fiyat', '5'); await y.press('.dz-fiyat', 'Escape'); await y.waitForTimeout(250); ok('Esc yalnızca kutuyu kapatır', await y.locator('#modal[open] ' + FY).count() === 1 && (await veri('i1')).fiyat === 3000000);

  // başkası aynı anda değiştirirse
  await y.click(FY); await y.fill('.dz-fiyat', '2.700.000'); await koy('listings', 'i1', { ...await veri('i1'), not: 'yeni not' }); await y.click('[data-act="dz-ok"]'); await y.waitForTimeout(900); v = await veri('i1'); ok('başka alan değiştiyse ikisi de korunur', v.fiyat === 2700000 && v.not === 'yeni not', v);
  await y.click(FY); await y.fill('.dz-fiyat', '2.600.000'); await koy('listings', 'i1', { ...await veri('i1'), fiyat: 2500000 }); await y.click('[data-act="dz-ok"]'); await y.waitForTimeout(900); ok('fiyatı başkası değiştirdiyse ezilmez, söylenir', (await veri('i1')).fiyat === 2500000 && /başka biri değiştirdi: 2\.500\.000|başka biri değiştirdi: .*2\.500\.000/.test(await y.textContent('#toast')), await y.textContent('#toast'));
  await koy('listings', 'i1', { ...await veri('i1'), durum: 'Pasif' }); await y.selectOption(D, 'Satıldı').catch(() => {}); await y.waitForTimeout(900); v = await veri('i1'); ok('durumu başkası değiştirdiyse ezilmez, kutu güncel', v.durum === 'Pasif' && await y.inputValue(D) === 'Pasif', [v.durum, await y.inputValue(D)]);
  await y.route('**/api/kayit/listings/**', r => r.request().method() === 'PUT' ? r.abort() : r.continue()); await y.selectOption(D, 'Aktif'); await y.waitForTimeout(700); ok('kaydedilemezse kutu eski değere döner', await y.inputValue(D) === 'Pasif' && await y.isEnabled(D)); await y.unroute('**/api/kayit/listings/**');

  // kiralık, taslak, eski kayıt
  await ac1('i2'); ok('kiralıkta Kiralandı çıkar', /Kiralandı/.test(await y.textContent(D)) && !/Satıldı/.test(await y.textContent(D))); await y.selectOption(D, 'Kiralandı'); await y.waitForTimeout(400); ok('portal bağlantısı yoksa bildirim hatırlatır', /Portallarda ilanı varsa/.test(await y.textContent('#toast')) && !await y.locator('#modal .banner a').count());
  await git(y, 'taslak'); await y.click('#main [data-act="det"][data-id="i3"]'); await y.waitForSelector('#modal[open] .big-price'); ok('taslakta durum yok, fiyat var', !await y.locator(D).count() && await y.locator(FY).count() === 1);
  await ac1('i6'); ok('bir haftadan eski kapanışta hatırlatma yok', !/portallardan da/.test(await y.textContent('#modal')));

  // yetki, telefon, koyu tema
  const B = await hesap('b1', 360, 780, 'dark'); await ac1('i5', B); await B.waitForTimeout(200); await cek('360', B);
  ok('danışman kendi ilanını değiştirir', await B.locator(D).count() === 1); await B.selectOption(D, 'Pasif'); await B.waitForTimeout(500); ok('telefonda kaydolur', (await veri('i5')).durum === 'Pasif'); await B.click(FY); await B.waitForTimeout(250); await cek('360-fiyat', B);
  ok('telefonda taşma yok, düğmeler yeterli yükseklikte', await B.evaluate(() => { const h = document.querySelector('#modal .d-hizli'), d = document.querySelector('#modal .dlg-b'); return d.scrollWidth <= d.clientWidth && [...h.querySelectorAll('button,input')].every(e => e.getBoundingClientRect().height >= 43.5); }), await B.evaluate(() => [...document.querySelectorAll('#modal .d-hizli button,#modal .d-hizli input')].map(e => e.getBoundingClientRect().height)));
  await B.click('[data-act="dz-no"]'); ok('durum kutusu yüksekliği', await B.evaluate(() => [...document.querySelectorAll('#modal .d-hizli select,#modal .d-hizli button')].every(e => e.getBoundingClientRect().height >= 43.5)));
  await ac1('i4', B); ok('başkasının ilanında düğme yok', !await B.locator(D).count() && !await B.locator(FY).count());
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘', e.message); process.exit(1); });
