// İş akışı testleri: satış sonrası ilan, kapanış tarihi, silme uyarısı, birleştirme, eşzamanlı ayar, dosya silme, ekipten çıkarma, kilitli kayıt.
// Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs). Bütün kayıtlar uydurmadır.
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI;
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const ac = async (w = 1366) => { const c = await b.newContext({ viewport: { width: w, height: 900 }, locale: 'tr-TR' }); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => hata.push(e.message)); return p; };
  const api = (p, y, u, v) => p.evaluate(async ([y, u, v]) => { const r = await fetch('/api/' + u, { method: y, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); let d = null; try { d = await r.json(); } catch (e) {} return { s: r.status, d }; }, [y, u, v]);
  const git = async (p, h) => { await p.goto(K + '/?x=' + Math.random() + '#' + (h || 'panel')); await p.waitForSelector('#hesabim:not([hidden])'); await p.waitForTimeout(600); };
  const det = (p, id) => p.evaluate(i => document.querySelector('[data-act="det"][data-id="' + i + '"]').click(), id);
  const ileti = p => p.textContent('#toast');
  const cek = (p, ad) => CIK && p.screenshot({ path: CIK + '/' + ad + '.png' });
  /* danışman varsayılan olarak yalnızca kendi kayıtlarını görür */
  const hepsi = async (p, h) => { await git(p, h); const t = p.locator('#main button', { hasText: /^(Tüm ekip|Ortaklar dahil)$/ }).first(); if (await t.count()) await t.click(); await p.waitForTimeout(200); };
  const esitle = async p => { await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(400); };
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad, false, e.message.slice(0, 250)); } };

  const y = await ac(); await y.goto(K + '/');
  await api(y, 'POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ayşe Örnek', eposta: 'ayse@ornek.com', sifre: 'ayse-sifre-1' });
  await api(y, 'POST', 'auth/sign-in/email', { email: 'ayse@ornek.com', password: 'ayse-sifre-1' });
  const hep = async () => Object.fromEntries((await api(y, 'GET', 'senkron?sonra=0')).d.satirlar.map(x => [x.kol + '/' + x.id, x]));
  const koy = (k, i, v) => api(y, 'PUT', `kayit/${k}/${i}`, { veri: v });
  const ek = (await hep())['settings/ekip'], A = ek.veri.uyeler[0].id;
  await api(y, 'PUT', 'kayit/settings/ekip', { surum: ek.surum, veri: { uyeler: [...ek.veri.uyeler, { id: 'burak1', ad: 'Burak Deneme', tel: '', rol: 'Danışman' }] } });
  const sifre = (await api(y, 'POST', 'hesaplar', { danismanId: 'burak1', eposta: 'burak@ornek.com' })).d.sifre;
  const ilan = (o) => ({ tur: 'Satılık', kategori: 'Daire', fiyat: 3000000, il: 'Manisa', ilce: 'Akhisar', durum: 'Aktif', taslak: false, danismanId: A, ...o });
  await koy('listings', 'l1', ilan({ baslik: 'Örnek daire A' })); await koy('listings', 'l2', ilan({ baslik: 'Örnek daire B' }));
  await koy('listings', 'l3', ilan({ baslik: 'Taslak ilan', taslak: true, sahipId: 'c2' }));
  await koy('clients', 'c1', { ad: 'Müşteri Bir', tel: '0532 111 22 33', tip: 'Alıcı', danismanId: A });
  await koy('clients', 'c2', { ad: 'Müşteri Bir (eski)', tel: '0532 111 22 33', eposta: 'bir@ornek.com', tip: 'Alıcı', not: 'önemli not', danismanId: A, talepler: [{ id: 't1', islem: 'Satılık', bolge: 'Akhisar', butceMax: 3000000 }] });
  await koy('activities', 'e1', { tur: 'Arama', tarih: '2026-12-20', musteriId: 'c2', ozet: 'görüşme', danismanId: A });
  await koy('deals', 'd1', { baslik: 'Fırsat Form', asama: 'Tapu / Sözleşme', ilanId: 'l1', musteriId: 'c1', tutar: 3000000, islem: 'Satış', danismanId: A });
  await koy('deals', 'd2', { baslik: 'Fırsat Diğer', asama: 'Teklif', ilanId: 'l1', musteriId: 'c2', tutar: 2900000, islem: 'Satış', danismanId: A });
  await koy('deals', 'd3', { baslik: 'Fırsat Pano', asama: 'Teklif', ilanId: 'l2', musteriId: 'c1', tutar: 100, islem: 'Kiralama', danismanId: A });
  await koy('clients', 'c5', { ad: 'Silinecek Kişi', tel: '0533 111 22 33', danismanId: A });
  await koy('deals', 'd5', { baslik: 'Bağlı fırsat', asama: 'Teklif', musteriId: 'c5', danismanId: A, tutar: 1 }); await koy('tasks', 't5', { baslik: 'Bağlı görev', tarih: '2026-12-23', tur: 'Arama', musteriId: 'c5', danismanId: A });
  let h;

  await bolum('satış', async () => {
    await git(y, 'firsatlar'); await det(y, 'd1'); await y.click('#modal [data-act="edit"]'); await y.selectOption('#fld-asama', 'Kazanıldı'); await y.click('#frm button[type=submit]');
    await y.waitForTimeout(700); await cek(y, 'satis'); h = await hep(); const kap = h['deals/d1'].veri.kapanis;
    ok('formdan Kazanıldı: kapanış tarihi yazılır', !!kap); ok('ilan kendiliğinden değişmez', h['listings/l1'].veri.durum === 'Aktif');
    if (await y.locator('[data-act="sold"]').count()) { ok('diğer açık fırsat söylenir', /1 açık fırsat/.test(await y.textContent('#modal'))); await y.click('[data-act="sold"]'); } else await y.click('#toast [data-act="toast-act"]');
    await y.waitForTimeout(500); h = await hep(); ok('onaylanınca ilan Satıldı', h['listings/l1'].veri.durum === 'Satıldı', h['listings/l1'].veri.durum);
    await git(y, 'firsatlar'); await y.selectOption('[data-stage-of="d1"]', 'Teklif'); await y.waitForTimeout(400); ok('yeniden açılınca kapanış silinir', !(await hep())['deals/d1'].veri.kapanis);
    await y.selectOption('[data-stage-of="d3"]', 'Kazanıldı'); await y.click('[data-act="sold"]'); await y.waitForTimeout(400); h = await hep();
    ok('panodan kiralama: ilan Kiralandı', h['listings/l2'].veri.durum === 'Kiralandı' && !!h['deals/d3'].veri.kapanis, h['listings/l2'].veri.durum);
  });
  await bolum('silme', async () => {
    await git(y, 'musteriler'); await det(y, 'c5'); await y.click('#modal [data-act="delask"]'); const u = await y.textContent('#delzone'); ok('silmeden önce bağlı kayıtlar söylenir', /1 açık fırsat, 1 açık görev/.test(u), u); await cek(y, 'silme');
    await y.click('#modal [data-act="delyes"]'); await y.waitForTimeout(500); await git(y, 'firsatlar'); ok('fırsat kartında silinen müşterinin adı durur', /Silinecek Kişi \(silinmiş\)/.test(await y.textContent('.dcard[data-id="d5"]')));
    await det(y, 'd5'); await y.click('#modal [data-act="edit"]'); await y.click('#frm button[type=submit]'); await y.waitForTimeout(500); ok('fırsat kaydedilince müşteri bağı kopmaz', (await hep())['deals/d5'].veri.musteriId === 'c5');
  });
  await bolum('birleştirme', async () => {
    await git(y, 'musteriler'); await y.evaluate(() => document.querySelector('[data-act="dups"]').click()); await y.check('#modal input[value="c1"]'); await y.click('[data-act="dup-merge"]'); await y.waitForTimeout(1800);
    h = await hep(); const c = h['clients/c1'].veri; ok('birleştirme: e-posta, not, talep korunur', c.eposta === 'bir@ornek.com' && c.not === 'önemli not' && c.talepler.length === 1, c);
    ok('birleştirme: bağlılar taşınır', ['deals/d2', 'activities/e1'].every(k => h[k].veri.musteriId === 'c1') && h['listings/l3'].veri.sahipId === 'c1'); ok('birleştirme: eski kayıt çöpte', !!h['clients/c2'].veri.silindi);
  });
  await bolum('dosya', async () => {
    const yuk = () => y.evaluate(async () => (await (await fetch('/api/dosya', { method: 'POST', body: new TextEncoder().encode('%PDF-1.4 deneme') })).json()).id);
    const f1 = await yuk(), f2 = await yuk(), bel = i => ({ id: i, ad: 'x.pdf', tur: 'Diğer' });
    await koy('listings', 'l8', ilan({ baslik: 'Ortak belge', belgeler: [bel(f2)] })); await koy('listings', 'l9', ilan({ baslik: 'Silinen', silindi: true, silinmeTarihi: '2026-10-01T00:00:00Z', belgeler: [bel(f1), bel(f2)] }));
    await api(y, 'DELETE', 'kayit/listings/l9'); const s = i => y.evaluate(async i => (await fetch('/api/dosya/' + i, { cache: 'no-store' })).status, i);
    ok('kalıcı silmede belge de silinir', await s(f1) === 404); ok('başka ilanda kullanılan belge kalır', await s(f2) === 200);
  });
  const z = await ac(); await z.goto(K + '/'); await api(z, 'POST', 'auth/sign-in/email', { email: 'ayse@ornek.com', password: 'ayse-sifre-1' });
  await bolum('ayarlar', async () => {
    const kaydet = async p => { await p.keyboard.press('Tab'); await p.waitForTimeout(600); }, durum = p => p.textContent('#set-durum'), kapat = async () => { for (const p of [y, z]) { await p.click('#modal .dlg-f [data-act="close"]'); await p.waitForTimeout(200); } };
    await git(y); await git(z); for (const p of [y, z]) await p.click('.side [data-act="ofis"]');
    await y.fill('#of-slogan', 'Birinci slogan'); await kaydet(y); await z.fill('#of-ofisAd', 'İkinci ad'); await kaydet(z);
    let v = (await hep())['settings/ofis'].veri; ok('iki yönetici: farklı alanlar ikisi de kalır', v.slogan === 'Birinci slogan' && v.ofisAd === 'İkinci ad', v); await kapat();
    await esitle(y); for (const p of [y, z]) await p.click('.side [data-act="ofis"]'); await y.fill('#of-slogan', 'Y'); await kaydet(y); await z.fill('#of-slogan', 'Z'); await kaydet(z);
    ok('iki yönetici: aynı alan uyarılır', /başka bir yönetici.*Kısa tanıtım/.test(await durum(z)) && (await hep())['settings/ofis'].veri.slogan === 'Y', await durum(z)); await z.click('[data-act="set-benim"]'); await z.waitForTimeout(600); ok('“Benimki kalsın” ile geçer', (await hep())['settings/ofis'].veri.slogan === 'Z');
    await y.fill('#of-slogan', 'Y2'); await kaydet(y); await y.click('[data-act="set-onun"]'); await y.waitForTimeout(300); ok('“Onunki kalsın” ile diğerininki gelir', await y.inputValue('#of-slogan') === 'Z' && (await hep())['settings/ofis'].veri.slogan === 'Z'); await kapat();
    const ekip = async p => { await p.click('.side [data-act="ofis"]'); await p.click('[data-act="set-tab"][data-v="ekip"]'); await p.click('#modal [data-act="ekip"]'); await p.waitForSelector('#ek-list .ek-card'); };
    await git(y); await git(z); await ekip(y); await ekip(z); await y.click('[data-act="ek-add"]'); await y.fill('#ek-2-ad', 'Cem Yeni'); await y.click('[data-act="ek-save"]'); await y.waitForTimeout(500);
    await z.fill('#ek-0-tel', '0532 000 00 01'); await z.click('[data-act="ek-save"]'); await z.waitForTimeout(700); const u = (await hep())['settings/ekip'].veri.uyeler; ok('ekipte eşzamanlı ekleme silinmez', u.length === 3 && u[0].tel === '0532 000 00 01', u);
  });
  const bu = await ac(); await bu.goto(K + '/'); await api(bu, 'POST', 'auth/sign-in/email', { email: 'burak@ornek.com', password: sifre }); await api(bu, 'POST', 'sifre', { eski: sifre, yeni: 'burak-sifre-1' });
  await bolum('kilit', async () => {
    await koy('tasks', 't6', { baslik: 'Ayşenin görevi', tarih: new Date().toISOString().slice(0, 10), tur: 'Arama', musteriId: 'c7', danismanId: A }); await koy('clients', 'c7', { ad: 'Ortak Bir', tel: '0544 111 22 33', danismanId: 'burak1' }); await koy('clients', 'c8', { ad: 'Ortak İki', tel: '0544 111 22 33', danismanId: 'burak1' }); await koy('deals', 'd8', { baslik: 'Ayşenin fırsatı', asama: 'Teklif', musteriId: 'c8', danismanId: A, tutar: 5 }); await koy('listings', 'l10', ilan({ baslik: 'Ayşenin ilanı' }));
    await hepsi(bu, 'portfoy'); await det(bu, 'l10'); const n = q => bu.locator('#modal ' + q).count(); ok('başkasının ilanında düzenle, sil, yükle yok', !await n('[data-act="edit"][data-col="listings"]') && !await n('[data-act="delask"]') && !await n('input[type=file]')); ok('nedeni yazar', /Ayşe Örnek sorumluluğunda/.test(await bu.textContent('#modal'))); await cek(bu, 'kilit');
    await hepsi(bu, 'firsatlar'); ok('başkasının fırsatında aşama seçimi yok', !await bu.locator('[data-stage-of="d8"]').count()); await hepsi(bu, 'ajanda'); await bu.click('[data-act="edit"][data-id="t6"]'); ok('başkasının görevi salt okunur açılır', await bu.locator('#fld-baslik').isDisabled() && !await n('button[type=submit]'));
    await hepsi(bu, 'musteriler'); await bu.evaluate(() => document.querySelector('[data-act="dups"]').click()); await bu.check('#modal input[value="c7"]'); await bu.click('[data-act="dup-merge"]'); await bu.waitForTimeout(600); ok('yetkisiz birleştirme hiç başlamaz', /yönetici yapabilir/.test(await ileti(bu)) && !(await hep())['clients/c8'].veri.silindi, await ileti(bu));
    await hepsi(bu, 'musteriler'); await det(bu, 'c7'); ok('kendi kaydında düzenle var', await n('[data-act="edit"][data-col="clients"]') === 1);
  });
  await bolum('bildirim', async () => {
    const k = await y.evaluate(() => { const t = document.createElement('div'); t.className = 'toast bad'; document.body.append(t); const c = getComputedStyle(t), r = [c.color, c.backgroundColor]; t.remove(); return r; }); ok('hata bildirimi okunur', k[0] !== k[1], k);
  });
  await bolum('ekipten çıkarma', async () => {
    await koy('deals', 'd9', { baslik: 'Burakın satışı', asama: 'Kazanıldı', kapanis: '2026-11-01', danismanId: 'burak1', tutar: 5 }); await git(y);
    await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="ekip"]'); await y.click('#modal [data-act="ekip"]'); await y.waitForSelector('#ek-list .ek-card'); await y.click('[data-act="ek-del"][data-i="1"]');
    await y.click('[data-act="ek-save"]'); ok('devir seçilmeden kaydedilmez', /kime devredeceğinizi/.test(await y.textContent('.ek-devir'))); await y.waitForTimeout(200); await cek(y, 'devir');
    await y.setViewportSize({ width: 390, height: 800 }); ok('telefonda taşma yok', await y.evaluate(() => document.querySelector('#modal .dlg-b').scrollWidth <= document.querySelector('#modal .dlg-b').clientWidth)); await cek(y, 'devir-tel'); await y.setViewportSize({ width: 1366, height: 900 });
    await y.selectOption('[data-devir="burak1"]', A); await y.click('[data-act="ek-save"]'); await y.waitForTimeout(1500); h = await hep();
    ok('açık kayıtlar devredilir', h['clients/c7'].veri.danismanId === A && h['clients/c8'].veri.danismanId === A, await ileti(y)); ok('kapanan satış eski kişide kalır', h['deals/d9'].veri.danismanId === 'burak1'); ok('ekipten çıktı', h['settings/ekip'].veri.uyeler.length === 2);
    ok('giriş hesabı silindi', (await api(y, 'GET', 'hesaplar')).d.hesaplar.length === 1); ok('erişim kesildi', (await api(bu, 'GET', 'senkron?sonra=0')).s !== 200);
    const e = h['settings/ekip'], cem = e.veri.uyeler[1].id; ok('aynı e-postayla yeni hesap açılır', (await api(y, 'POST', 'hesaplar', { danismanId: cem, eposta: 'burak@ornek.com' })).s === 200);
    await api(y, 'PUT', 'kayit/settings/ekip', { surum: e.surum, veri: { uyeler: [e.veri.uyeler[0], { id: 'dort', ad: 'Dört', rol: 'Danışman' }] } }); ok('ekipten çıkmış kişinin e-postası yeniden kullanılır', (await api(y, 'POST', 'hesaplar', { danismanId: 'dort', eposta: 'burak@ornek.com' })).s === 200);
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})();
