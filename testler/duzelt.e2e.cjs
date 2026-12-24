// Görüşme ve teklifleri yerinde düzeltme, silme, geri alma testi. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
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
  const B = await hesap('b1', 390, 844, 'dark'), C = await hesap('c1');
  const det = async (p, s, id) => { await git(p, s); const m = p.locator('[data-act="mine"][data-v="0"]'); if (await m.count()) await m.click(); await p.evaluate(i => document.querySelector(`#main [data-act="det"][data-id="${i}"]`).click(), id); await p.waitForTimeout(250); };
  const form = async (p, s, id, col) => { await det(p, s, id); await p.click(`#modal .dlg-f [data-act="edit"][data-col="${col}"]`); await p.waitForSelector('#frm'); await p.evaluate(() => document.querySelectorAll('#frm details').forEach(d => { d.open = true; })); };
  const kaydet = async p => { await p.click('#frm button[type=submit]'); await p.waitForTimeout(900); };
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad + ' DURDU: ' + e.message.split('\n').slice(0, 3).join(' '), false); for (const p of [y, B, C]) await p.evaluate(() => { const m = document.querySelector('#modal'); if (m.open) m.close(); }).catch(() => {}); } };
  const ilan = o => ({ tur: 'Satılık', kategori: 'Daire', durum: 'Aktif', fiyat: 900000, il: 'Manisa', ilce: 'Akhisar', taslak: false, ...o });

  const gun = n => new Date(Date.now() + 108e5 + n * 864e5).toISOString().slice(0, 10), v = async id => (await hep())[id].veri, bas = async (p, s) => { await p.click('#modal ' + s); await p.waitForTimeout(700); };
  const dz = '.dz ', satir = t => `.act-row:has-text("${t}") [data-act="dz-act"]`;
  await koy('clients', 'm1', { ad: 'Deneme Müşteri', tip: 'Alıcı', danismanId: A, sonGorusme: gun(-1) });
  await koy('activities', 'e1', { tur: 'Arama', tarih: gun(-9), saat: '10:00', ozet: 'Eski arama', musteriId: 'm1', danismanId: A });
  await koy('activities', 'e2', { tur: 'Gösterim', tarih: gun(-1), saat: '11:00', ozet: 'Yanlış yazılan', sonuc: 'Beğendi', musteriId: 'm1', danismanId: A });
  await koy('clients', 'm2', { ad: 'Bora Müşterisi', tip: 'Alıcı', danismanId: 'b1' });
  await koy('activities', 'e3', { tur: 'Not', tarih: gun(-2), saat: '09:00', ozet: 'Yöneticinin notu', musteriId: 'm2', danismanId: A, olusturan: A });
  await koy('activities', 'e4', { tur: 'Arama', tarih: gun(-2), saat: '09:30', ozet: 'Boranın araması', musteriId: 'm2', danismanId: 'b1', olusturan: 'b1' });
  const T = [{ tarih: gun(-3), tutar: 900000, taraf: 'Alıcı', durum: 'Ret' }, { tarih: gun(-1), tutar: 95000, taraf: 'Alıcı', durum: 'Kabul', not: 'sıfır eksik' }];
  await koy('deals', 'f1', { baslik: 'Teklifli fırsat', asama: 'Teklif', tutar: 950000, komisyon: 2, danismanId: A, musteriId: 'm1', teklifler: T });

  await bolum('görüşme düzelt', async () => {
    await det(y, 'musteriler', 'm1'); await bas(y, satir('Yanlış yazılan')); await y.screenshot({ path: CIK + '/dz-act.png' }); ok('satır yerinde açılır', await y.inputValue(dz + '.qa-ozet') === 'Yanlış yazılan' && await y.locator('.dz').count() === 1 && await y.isVisible(dz + '.qa-sonuc'));
    await y.fill(dz + '.qa-ozet', ''); await bas(y, '[data-act="dz-ok"]'); ok('boş özet kabul edilmez', (await v('e2')).ozet === 'Yanlış yazılan'); await y.fill(dz + '.qa-ozet', 'Doğru <b>özet</b>'); await y.fill(dz + '.qa-tarih', gun(3)); await bas(y, '[data-act="dz-ok"]'); ok('ileri tarih kabul edilmez', (await v('e2')).tarih === gun(-1));
    await y.fill(dz + '.qa-tarih', gun(-4)); await y.selectOption(dz + '.qa-tur', 'Arama'); await bas(y, '[data-act="dz-ok"]'); const e = await v('e2'); ok('görüşme düzelir', e.ozet === 'Doğru <b>özet</b>' && e.tarih === gun(-4) && e.tur === 'Arama' && !e.sonuc && e.musteriId === 'm1' && !await y.locator('.dz').count(), e); ok('son görüşme düzelir', (await v('m1')).sonGorusme === gun(-4), await v('m1')); ok('yan görev açılmaz', !Object.values(await hep()).some(x => x.kol === 'tasks' && x.veri));
  });
  await bolum('görüşme sil', async () => {
    await bas(y, satir('Doğru')); await bas(y, '[data-act="dz-sil"]'); ok('önce sorar', !(await v('e2')).silindi); await bas(y, '[data-act="dz-sil"]'); ok('çöpe taşınır, son görüşme eskisine döner', (await v('e2')).silindi === true && (await v('m1')).sonGorusme === gun(-9), await v('m1'));
    await y.click('[data-act="toast-act"]'); await y.waitForTimeout(900); ok('geri alınır', !(await v('e2')).silindi && (await v('m1')).sonGorusme === gun(-4), await v('m1')); await bas(y, satir('Eski arama')); await bas(y, '[data-act="dz-no"]'); ok('Vazgeç kapatır', !await y.locator('.dz').count() && (await v('e1')).ozet === 'Eski arama');
  });
  await bolum('teklif', async () => {
    await det(y, 'firsatlar', 'f1'); await bas(y, '[data-act="dz-of"][data-i="1"]'); await y.screenshot({ path: CIK + '/dz-of.png' }); await y.fill(dz + '.of-tutar', '950.000'); await y.fill(dz + '.of-n', 'düzeltildi'); await bas(y, '[data-act="dz-ok"]'); let f = await v('f1'); ok('teklif düzelir, öteki ve fırsat değişmez', f.teklifler[1].tutar === 950000 && f.teklifler[1].not === 'düzeltildi' && f.teklifler[1].durum === 'Kabul' && JSON.stringify(f.teklifler[0]) === JSON.stringify(T[0]) && f.tutar === 950000 && f.asama === 'Teklif', f.teklifler);
    await bas(y, '[data-act="dz-of"][data-i="0"]'); await bas(y, '[data-act="dz-sil"]'); await bas(y, '[data-act="dz-sil"]'); f = await v('f1'); ok('teklif silinir', f.teklifler.length === 1 && f.teklifler[0].tutar === 950000, f.teklifler); await y.click('[data-act="toast-act"]'); await y.waitForTimeout(900); f = await v('f1'); ok('teklif aynı yere döner', f.teklifler.length === 2 && f.teklifler[0].tutar === 900000, f.teklifler);
    await bas(y, '[data-act="dz-of"][data-i="0"]'); const h = (await hep()).f1; await api(y, 'PUT', 'kayit/deals/f1', { veri: { ...h.veri, teklifler: [h.veri.teklifler[1]] }, surum: h.surum }); await y.waitForFunction(() => document.querySelectorAll('.of-row').length === 1, null, { timeout: 14000 }); f = await v('f1'); ok('başkası silince yanlış teklif açılmaz', !await y.locator('.dz').count() && f.teklifler.length === 1);
  });
  await bolum('bildirim', async () => {
    await koy('listings', 'i1', { baslik: 'Bildirim ilanı', tur: 'Satılık', durum: 'Aktif', fiyat: 1000000, danismanId: A, sahipAd: 'Mal Sahibi', sahipTel: '0532 000 00 09' }); await koy('clients', 'm3', { ad: 'Mal Sahibi', tel: '0532 000 00 09', tip: 'Satıcı', danismanId: A });
    await det(y, 'portfoy', 'i1'); await y.click('#modal [data-act="own-link"]'); await y.waitForTimeout(400); await y.click('[data-act="toast-act"][data-i="0"]'); await y.waitForTimeout(800); ok('pencere açıkken bildirim düğmesi çalışır', (await v('i1')).sahipId === 'm3');
    await y.click('#modal [data-act="close"]'); await y.waitForTimeout(300); ok('pencere kapanınca bildirim görünür kalır', await y.isVisible('#toast') && await y.evaluate(() => document.querySelector('#toast').parentNode === document.body)); await y.waitForTimeout(3500); await det(y, 'portfoy', 'i1'); ok('bildirim kaybolmaz', await y.locator('#toast').count() === 1);
  });
  await bolum('yazarken', async () => {
    await det(y, 'musteriler', 'm1'); await bas(y, satir('Eski arama')); await y.fill(dz + '.qa-ozet', 'Yarım yazı'); await koy('activities', 'e9', { tur: 'Not', tarih: gun(0), saat: '00:01', ozet: 'Araya giren', musteriId: 'm1', danismanId: A }); await y.waitForSelector('.act-row:has-text("Araya giren")', { timeout: 14000 }); ok('araya kayıt girince yazılan kaybolmaz', await y.inputValue(dz + '.qa-ozet') === 'Yarım yazı' && await y.evaluate(() => document.activeElement.classList.contains('qa-ozet')), await y.inputValue(dz + '.qa-ozet'));
    await bas(y, '[data-act="dz-no"]'); await bas(y, satir('Araya giren')); ok('başka satıra yazı taşınmaz', await y.inputValue(dz + '.qa-ozet') === 'Araya giren'); await bas(y, '[data-act="dz-no"]');
    const yeni = '.hist .qa '; await y.selectOption(yeni + '.qa-tur', 'Gösterim'); await y.fill(yeni + '.qa-ozet', 'Yeni not'); await koy('activities', 'e8', { tur: 'Not', tarih: gun(0), saat: '00:02', ozet: 'İkinci araya giren', musteriId: 'm1', danismanId: A }); await y.waitForSelector('.act-row:has-text("İkinci araya")', { timeout: 14000 });
    ok('yeni yazılan da kaybolmaz', await y.inputValue(yeni + '.qa-ozet') === 'Yeni not' && await y.isVisible(yeni + '.qa-sonuc')); await bas(y, '[data-act="qa-save"]'); await y.waitForTimeout(500); ok('kaydedince satır boşalır, bir kez eklenir', await y.inputValue(yeni + '.qa-ozet') === '' && await y.locator('.act-row:has-text("Yeni not")').count() === 1 && await y.isEnabled('[data-act="qa-save"]'));
    await det(y, 'firsatlar', 'f1'); await y.fill('.of-add .of-tutar', '910.000'); await bas(y, '[data-act="of-save"]'); ok('teklif eklenince satır boşalır', await y.inputValue('.of-add .of-tutar') === '' && await y.isEnabled('[data-act="of-save"]') && (await v('f1')).teklifler.length === 2);
  });
  await bolum('yetki', async () => {
    await det(B, 'musteriler', 'm2'); ok('danışman yalnızca kendininkini düzeltir', await B.locator(satir('Boranın araması')).count() === 1 && !await B.locator(satir('Yöneticinin notu')).count()); await bas(B, satir('Boranın araması')); await B.locator('.dz').scrollIntoViewIfNeeded(); await B.screenshot({ path: CIK + '/dz-tel.png' }); ok('telefonda taşmaz', await B.evaluate(() => { const b = document.querySelector('#modal .dlg-b'); return b.scrollWidth <= b.clientWidth && [...document.querySelectorAll('.dz .btn')].every(x => x.getBoundingClientRect().height >= 44); }));
    const e = (await hep()).ekip; await koy('settings', 'ekip', { ...e.veri, uyeler: e.veri.uyeler.map(u => u.id === 'b1' ? { ...u, yetki: { sil: false } } : u) }); await det(B, 'musteriler', 'm2'); await bas(B, satir('Boranın araması')); ok('silme yetkisi yoksa Sil çıkmaz', await B.locator('[data-act="dz-ok"]').count() === 1 && !await B.locator('[data-act="dz-sil"]').count());
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
