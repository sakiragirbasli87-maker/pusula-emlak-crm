// Rol, virgüllü sayı, eşzamanlı düzenleme, devir, para birimi ve teklif testi. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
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
  const B = await hesap('b1'), C = await hesap('c1', 390, 844, 'dark');
  const det = async (p, s, id) => { await git(p, s); const m = p.locator('[data-act="mine"][data-v="0"]'); if (await m.count()) await m.click(); await p.evaluate(i => document.querySelector(`#main [data-act="det"][data-id="${i}"]`).click(), id); await p.waitForTimeout(250); };
  const form = async (p, s, id, col) => { await det(p, s, id); await p.click(`#modal .dlg-f [data-act="edit"][data-col="${col}"]`); await p.waitForSelector('#frm'); await p.evaluate(() => document.querySelectorAll('#frm details').forEach(d => { d.open = true; })); };
  const kaydet = async p => { await p.click('#frm button[type=submit]'); await p.waitForTimeout(900); };
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad + ' DURDU: ' + e.message.split('\n').slice(0, 3).join(' '), false); for (const p of [y, B, C]) await p.evaluate(() => { const m = document.querySelector('#modal'); if (m.open) m.close(); }).catch(() => {}); } };
  const ilan = o => ({ tur: 'Satılık', kategori: 'Daire', durum: 'Aktif', fiyat: 900000, il: 'Manisa', ilce: 'Akhisar', taslak: false, ...o });

  await bolum('rol', async () => {
    const rol = async r => { await git(y, 'panel'); await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="ekip"]'); await y.click('#modal [data-act="ekip"]'); await y.waitForSelector('#ek-3-rol'); await y.selectOption('#ek-3-rol', r); await y.click('[data-act="ek-save"]'); await y.waitForTimeout(800); return (await hep()).ekip.veri.uyeler[3].rol; };
    ok('rol Yönetici olur', await rol('Yönetici') === 'Yönetici'); ok('rol Danışman’a döner', await rol('Danışman') === 'Danışman');
  });
  await bolum('virgül', async () => {
    const ayar = async () => { await git(y, 'panel'); await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="kom"]'); };
    await ayar(); await y.fill('#set-usd', '42,125'); await y.fill('#set-ofisPayi', '37,5'); await y.click('#modal .dlg-f [data-act="close"]'); await y.waitForTimeout(800);
    await ayar(); ok('kur virgülle görünür', await y.inputValue('#set-usd') === '42,125' && await y.inputValue('#set-ofisPayi') === '37,5', await y.inputValue('#set-usd'));
    await y.fill('#set-eur', '49,5'); await y.click('#modal .dlg-f [data-act="close"]'); await y.waitForTimeout(800); const k = (await hep()).ofis.veri; ok('Ayarlar yeniden kaydedilir', k.kur.USD === 42.125 && k.kur.EUR === 49.5 && k.ofisPayi === 37.5, k);
    await koy('listings', 'v1', ilan({ baslik: 'Virgüllü', net: 82.5, brut: 95.25, danismanId: A })); await form(y, 'portfoy', 'v1', 'listings'); await y.fill('#fld-fiyat', '1.100.000'); await kaydet(y); const v = (await hep()).v1.veri; ok('82,5 m² ilan kaydedilir', v.fiyat === 1100000 && v.net === 82.5 && v.brut === 95.25, v);
    await koy('deals', 'vd', { baslik: 'Oranlı', asama: 'Teklif', tutar: 1000000, komisyon: 2.5, danismanId: A }); await form(y, 'firsatlar', 'vd', 'deals'); await y.selectOption('#fld-asama', 'Gösterim'); await kaydet(y); const d = (await hep()).vd.veri; ok('%2,5 komisyonlu fırsat kaydedilir', d.asama === 'Gösterim' && d.komisyon === 2.5, d);
  });
  await bolum('çakışma', async () => {
    await koy('listings', 'ck', ilan({ baslik: 'Çakışma', danismanId: 'b1', fotolar: [] })); await form(y, 'portfoy', 'ck', 'listings'); await form(B, 'portfoy', 'ck', 'listings');
    await y.fill('#fld-fiyat', '950.000'); await kaydet(y); await B.fill('#fld-not', 'yalnızca not'); await kaydet(B); let v = (await hep()).ck.veri;
    ok('farklı alanlar birleşir', v.fiyat === 950000 && v.not === 'yalnızca not' && v.fiyatGecmisi.some(x => x.fiyat === 950000), v); ok('birleştiği söylenir', /ikisi de korundu/.test(await B.textContent('#toast')), await B.textContent('#toast'));
    await form(y, 'portfoy', 'ck', 'listings'); await form(B, 'portfoy', 'ck', 'listings'); await y.fill('#fld-fiyat', '1.000.000'); await y.fill('#fld-ilanNo', 'P-7'); await y.fill('#fld-baslik', 'Yeni ad'); await kaydet(y);
    await B.fill('#fld-fiyat', '980.000'); await B.fill('#fld-baslik', 'Benim ad'); await B.fill('#fld-mahalle', 'Hürriyet'); await kaydet(B); v = (await hep()).ck.veri;
    ok('aynı alan sorulur, kaydedilmez', v.fiyat === 1000000 && await B.locator('.cak-r').count() === 2, await B.textContent('#ferr')); await B.screenshot({ path: CIK + '/dv-cakisma.png' });
    ok('yazdığı durur, ötekinin alanı gelir', await B.inputValue('#fld-fiyat') === '980.000' && await B.inputValue('#fld-ilanNo') === 'P-7' && await B.inputValue('#fld-mahalle') === 'Hürriyet');
    await B.click('.cak-r [data-k="fiyat"]'); ok('Onunkini al', await B.inputValue('#fld-fiyat') === '1.000.000' && await B.locator('.cak-r').count() === 1); await kaydet(B); v = (await hep()).ck.veri;
    ok('seçime göre kaydolur', v.fiyat === 1000000 && v.baslik === 'Benim ad' && v.mahalle === 'Hürriyet' && v.ilanNo === 'P-7', v);
    await koy('clients', 'mc', { ad: 'Seda', tel: '0532 000 00 01', tip: 'Alıcı', kategori: 'Daire', danismanId: 'b1' }); await form(y, 'musteriler', 'mc', 'clients'); await form(B, 'musteriler', 'mc', 'clients'); await y.fill('#fld-tel', '0532 000 00 99'); await kaydet(y); await B.fill('#fld-eposta', 'seda@ornek.com'); await kaydet(B); v = (await hep()).mc.veri; ok('müşteride telefon korunur', /00 99$/.test(v.tel) && v.eposta === 'seda@ornek.com', v);
  });
  await bolum('devir', async () => {
    await koy('clients', 'm1', { ad: 'Osman Sahip', tel: '0532 000 11 22', tip: 'Satıcı', danismanId: 'b1' }); await koy('clients', 'al', { ad: 'Alıcı Ali', tel: '0532 000 11 33', tip: 'Alıcı', danismanId: 'b1' });
    for (const i of ['dv', 'd2']) await koy('listings', i, ilan({ baslik: 'Devir ' + i, sahipId: 'm1', danismanId: 'b1' }));
    await koy('deals', 'df', { baslik: 'Devir fırsatı', asama: 'Teklif', ilanId: 'dv', musteriId: 'al', danismanId: 'b1', tutar: 900000 }); await koy('tasks', 'dt', { baslik: 'Devir görevi', tarih: '2026-12-30', ilanId: 'dv', danismanId: 'b1' }); await koy('tasks', 'dk', { baslik: 'Biten görev', tarih: '2026-12-01', ilanId: 'dv', danismanId: 'b1', tamam: true });
    ok('devirden önce mal sahibi gizli', !(await hep(C)).m1.veri); const sr = (await api(C, 'GET', 'senkron?sonra=0')).d.sira;
    await form(y, 'portfoy', 'dv', 'listings'); await y.selectOption('#fld-danismanId', 'c1'); await kaydet(y); const t = await y.textContent('#modal'); await y.screenshot({ path: CIK + '/dv-devir.png' });
    ok('bağlılar sorulur', /Devir fırsatı/.test(t) && /Alıcı Ali/.test(t) && /Devir görevi/.test(t) && !/Biten görev/.test(t), t); ok('başka ilanı kalan mal sahibi önerilmez', !/Osman/.test(t));
    ok('mal sahibi yeni sorumluya eşitlenir', (await api(C, 'GET', 'senkron?sonra=' + sr)).d.satirlar.some(x => x.id === 'm1' && x.veri && x.veri.tel === '0532 000 11 22'));
    await y.click('[data-act="devir-ok"]'); await y.waitForTimeout(1200); let h = await hep(); ok('seçilenler geçer, biten görev kalır', ['df', 'al', 'dt'].every(i => h[i].veri.danismanId === 'c1') && h.dk.veri.danismanId === 'b1' && h.m1.veri.danismanId === 'b1');
    await git(C, 'panel'); ok('yeni sorumluya haber', /İlan size aktarıldı · önceki sorumlu Bora/.test(await C.textContent('#main'))); await C.screenshot({ path: CIK + '/dv-haber.png', fullPage: true });
    await det(C, 'portfoy', 'dv'); const d = await C.textContent('#modal'); ok('yeni sorumlu mal sahibini görür', /Osman Sahip/.test(d) && /0532 000 11 22/.test(d) && !/Sorumlu danışmanda/.test(d)); ok('geçmişte devir satırı', /Danışman: Bora → Cem/.test(d)); await C.screenshot({ path: CIK + '/dv-ilan.png' });
    ok('mal sahibini değiştiremez', (await api(C, 'PUT', 'kayit/clients/m1', { surum: h.m1.surum, veri: { ...h.m1.veri, ad: 'X' } })).s === 403);
    // toplu devir: iki ilan birlikte geçince mal sahibi de önerilir
    await koy('listings', 'dv', { ...h.dv.veri, danismanId: 'b1' }); await git(y, 'portfoy'); await y.click('[data-act="view"][data-v="table"], [data-act="view"]:has-text("Tablo")'); for (const i of ['dv', 'd2']) await y.locator(`tr[data-id="${i}"] input[type=checkbox]`).check(); await y.selectOption('#bk-agent', 'c1'); await y.click('[data-act="bk-apply"]'); await y.waitForTimeout(1500);
    ok('toplu devirde sorulur', /Osman Sahip/.test(await y.textContent('#modal')), await y.textContent('#modal')); await y.click('#modal .dlg-f [data-act="close"]'); await y.waitForTimeout(200); h = await hep(); ok('“Yalnızca bu kayıt” bağlıları bırakır', !(await y.evaluate(() => document.querySelector('#modal').open)) && h.d2.veri.danismanId === 'c1' && h.m1.veri.danismanId === 'b1');
    // danışman kendi müşterisini devreder
    await koy('tasks', 'st', { baslik: 'Seda ara', tarih: '2026-12-30', musteriId: 'mc', danismanId: 'b1' }); await form(B, 'musteriler', 'mc', 'clients'); await B.selectOption('#fld-danismanId', 'c1'); await kaydet(B); await B.click('[data-act="devir-ok"]'); await B.waitForTimeout(900); h = await hep(); ok('danışman müşterisini görevleriyle devreder', h.mc.veri.danismanId === 'c1' && h.st.veri.danismanId === 'c1');
  });
  await bolum('dolar', async () => {
    await koy('listings', 'u1', ilan({ baslik: 'Dolarlı arsa', kategori: 'Arsa', fiyat: 60000, paraBirimi: 'USD', danismanId: A })); await git(y, 'firsatlar'); await y.click('#main [data-act="new"][data-col="deals"]'); await y.fill('#fld-baslik', 'Dolar'); await y.selectOption('#fld-ilanId', 'u1');
    ok('para birimi ilandan', await y.inputValue('#fld-tutar') === '60.000' && await y.inputValue('#fld-paraBirimi') === 'USD'); await y.selectOption('#fld-ilanId', 'v1'); ok('ilan değişince ikisi de değişir', await y.inputValue('#fld-tutar') === '1.100.000' && await y.inputValue('#fld-paraBirimi') === 'TL');
    await y.fill('#fld-tutar', '55.000'); await y.selectOption('#fld-ilanId', 'u1'); ok('elle yazılan tutar değişmez', await y.inputValue('#fld-tutar') === '55.000');
    await koy('clients', 'ma', { ad: 'Arsa Alıcısı', tip: 'Alıcı', danismanId: A, talepler: [{ islem: 'Satılık', kategori: 'Arsa', bolge: 'Akhisar', aktif: true }] }); await det(y, 'musteriler', 'ma'); await y.click('#modal [data-act="mkdeal"][data-l="u1"]'); ok('eşleşmeden açılan fırsat dolar', await y.inputValue('#fld-paraBirimi') === 'USD'); await kaydet(y); ok('dolar kaydolur', Object.values(await hep()).some(x => x.veri && x.veri.ilanId === 'u1' && x.veri.paraBirimi === 'USD' && x.veri.tutar === 60000));
  });
  await bolum('teklif', async () => {
    await koy('deals', 'tk', { baslik: 'Teklifli', asama: 'Teklif', danismanId: A, tutar: 3250000, komisyon: 2, teklifler: [] }); await det(y, 'firsatlar', 'tk'); await y.fill('.of-tutar', '3.100.000'); await y.selectOption('.of-dur', 'Kabul'); await y.click('[data-act="of-save"]'); await y.waitForSelector('[data-act="of-uygula"]'); await y.screenshot({ path: CIK + '/dv-teklif.png' });
    ok('tutar sorulmadan değişmez', (await hep()).tk.veri.tutar === 3250000); await y.click('[data-act="of-uygula"]'); await y.waitForTimeout(800); ok('Tutarı güncelle', (await hep()).tk.veri.tutar === 3100000 && !await y.locator('[data-act="of-uygula"]').count());
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
