// Komisyon oranı, rapor payları, onaylar, bozuk fotoğraf, yetki, CSV, özel not, aşama soruları, yarım form ve mükerrer testi. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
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

  const ayar = async s => { await git(y, 'panel'); await y.click('.side [data-act="ofis"]'); await y.click(`[data-act="set-tab"][data-v="${s}"]`); };
  const rapor = async p => { await git(p, 'raporlar'); return p.evaluate(() => Object.fromEntries([...document.querySelectorAll('section.rp')].map(x => [x.querySelector('h2').textContent, [...x.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.textContent))]))); };
  const bugun = new Date().toISOString();

  await bolum('komisyon', async () => {
    await koy('settings', 'ofis', { ofisPayi: 40, kur: { USD: 40 } });
    await koy('deals', 'eski', { baslik: 'Eski satış', asama: 'Kazanıldı', kapanis: bugun, tutar: 1000000, komisyon: 2, danismanId: 'b1' }); // oranı yazılmamış, eskiden kapanmış
    await koy('deals', 'yeni', { baslik: 'Dolar satış', asama: 'Tapu / Sözleşme', tutar: 50000, paraBirimi: 'USD', komisyon: 2, danismanId: 'b1', ikinciDanismanId: 'c1', ikinciPay: 25 });
    await git(y, 'firsatlar'); await y.selectOption('[data-stage-of="yeni"]', 'Kazanıldı'); await y.waitForTimeout(700); let v = (await hep()).yeni.veri; ok('kapanışta oran ve kur yazılır', v.kapanisOran && v.kapanisOran.ofis === 40 && v.kapanisOran.USD === 40, v.kapanisOran);
    const once = await rapor(y); // eski 20.000 ₺, yeni 1.000 $ = 40.000 ₺
    ok('dağılım', JSON.stringify(once['Komisyon dağılımı']) === JSON.stringify([['BBora', '₺30.000', '₺0', '₺30.000'], ['CCem', '₺0', '₺6.000', '₺6.000'], ['Ofis payı', '', '', '₺24.000'], ['Toplam', '', '', '₺60.000']]), once['Komisyon dağılımı']);
    ok('ikinci danışman tabloda', once['Danışman performansı'].some(x => /Cem/.test(x[0]) && /\+1 ortak/.test(x[3]) && /10 bin/.test(x[4])), once['Danışman performansı']); await y.locator('section.rp').last().scrollIntoViewIfNeeded(); await y.screenshot({ path: CIK + '/of-rapor.png' });
    await ayar('kom'); await y.fill('#set-ofisPayi', '60'); await y.fill('#set-usd', '50'); await y.click('#modal .dlg-f .btn.pri'); await y.waitForTimeout(800); ok('ayar değişince eski satışlar değişmez', JSON.stringify((await rapor(y))['Komisyon dağılımı']) === JSON.stringify(once['Komisyon dağılımı']));
    await koy('deals', 'son', { baslik: 'Son satış', asama: 'Tapu / Sözleşme', tutar: 100000, komisyon: 2, danismanId: 'e1' }); await git(y, 'firsatlar'); await y.selectOption('[data-stage-of="son"]', 'Kazanıldı'); await y.waitForTimeout(700); ok('yeni satış yeni oranla', (await hep()).son.veri.kapanisOran.ofis === 60);
    const cr = await rapor(C); ok('danışman yalnızca kendi payını görür', JSON.stringify(cr['Komisyon dağılımı']) === JSON.stringify([['CCem', '₺0', '₺6.000', '₺6.000']]), cr['Komisyon dağılımı']);
    await git(y, 'panel'); await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="ekip"]'); await y.click('#modal [data-act="ekip"]'); await y.waitForSelector('#ek-3-ad'); await y.click('[data-act="ek-del"][data-i="3"]'); await y.waitForTimeout(200); await y.click('[data-act="ek-save"]'); await y.waitForTimeout(1200);
    const ay = await rapor(y); ok('ayrılan danışman adıyla satırda', ay['Danışman performansı'].some(x => /Eda \(ayrıldı\)/.test(x[0]) && x[3] === '1') && ay['Komisyon dağılımı'].some(x => /Eda \(ayrıldı\)/.test(x[0])), ay);
  });
  await bolum('onay', async () => {
    await koy('clients', 'cop', { ad: 'Çöpteki', silindi: true, silinmeTarihi: bugun }); await ayar('veri'); await y.click('[data-act="tr-hard"][data-id="cop"]'); await y.waitForTimeout(500);
    ok('Kalıcı sil önce sorar', !!(await hep()).cop.veri && /Emin misiniz/.test(await y.textContent('[data-act="tr-hard"][data-id="cop"]'))); await y.click('[data-act="tr-hard"][data-id="cop"]'); await y.waitForTimeout(700); ok('ikinci basışta siler', !(await hep()).cop.veri);
    await git(y, 'panel'); await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="ekip"]'); await y.click('#modal [data-act="ekip"]'); await y.waitForSelector('[data-act="hs-sif"][data-a="b1"]'); await y.click('[data-act="hs-sif"][data-a="b1"]'); await y.waitForTimeout(500);
    ok('Şifre sıfırla önce sorar', (await api(B, 'GET', 'oturum')).d.kisi !== null && /Emin misiniz/.test(await y.textContent('[data-act="hs-sif"][data-a="b1"]')) && await y.locator('[data-act="hs-sif"][data-a="b1"]').isEnabled());
  });
  await bolum('foto', async () => {
    await koy('listings', 'fo', ilan({ baslik: 'Fotoğraflı', danismanId: A })); await det(y, 'portfoy', 'fo'); ok('fotoğrafsız ilanda ekleme alanı üstte', await y.evaluate(() => document.querySelector('#modal .d-top .gx-bos').getBoundingClientRect().bottom < innerHeight) && await y.locator('#ph-file').count() === 1); await y.screenshot({ path: CIK + '/ft-bos.png' });
    const iyi = Buffer.from(await y.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 60; c.getContext('2d').fillRect(0, 0, 60, 60); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64'), f = (n, b) => ({ name: n, mimeType: 'image/jpeg', buffer: b });
    await y.setInputFiles('#ph-file', [f('a.jpg', iyi), f('bozuk.jpg', Buffer.concat([Buffer.from([255, 216, 255]), Buffer.from('bozuk')])), f('b.jpg', iyi)]); await y.waitForTimeout(1500); const t = await y.textContent('#toast');
    ok('sağlam fotoğraflar yüklenir', (await hep()).fo.veri.fotolar.length === 2); ok('açılamayan söylenir', /2 fotoğraf eklendi\. 1 dosya açılamadı: bozuk\.jpg/.test(t), t);
    const tr = () => y.evaluate(() => { const t = document.querySelector('#modal .gx-track'); return Math.round(t.scrollLeft / t.clientWidth); });
    ok('galeri üstte, yükleme altında', await y.locator('#modal .d-top .gx-slide').count() === 2 && await y.locator('#modal .d-top [data-act="ph-add"]').isVisible());
    const renk = await y.evaluate(() => ['#7A93B8', '#B89A7A', '#6FA287'].map(r => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'); x.fillStyle = r; x.fillRect(0, 0, 300, 300); return c.toDataURL('image/jpeg').split(',')[1]; }));
    await y.setInputFiles('#ph-file', renk.map((b, i) => f('r' + i + '.jpg', Buffer.from(b, 'base64')))); await y.waitForTimeout(2200); ok('yüklenince ilk yeni fotoğrafa kayar', await y.locator('#modal .gx-slide').count() === 5 && await tr() === 2, await tr()); await y.screenshot({ path: CIK + '/ft-dolu.png' });
    await y.hover('#modal .gx'); await y.click('#modal .gx-nav.next'); await y.waitForTimeout(700); ok('ok ile kayar', await tr() === 3 && /4 \/ 5/.test(await y.textContent('#modal .gx-count')), await tr());
    { const e = (await hep()).fo; await koy('listings', 'fo', { ...e.veri, fiyat: 950000 }); await y.waitForFunction(() => /950\.000/.test(document.querySelector('#modal .big-price').textContent), null, { timeout: 14000 }); await y.waitForTimeout(600); ok('kayıt yenilenince aynı fotoğrafta kalır', await tr() === 3, await tr()); }
    await y.evaluate(b => { const d = new DataTransfer(), u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); d.items.add(new File([u], 's.jpg', { type: 'image/jpeg' })); const m = document.querySelector('#modal .gx'); for (const o of ['dragover', 'drop']) m.dispatchEvent(new DragEvent(o, { bubbles: true, cancelable: true, dataTransfer: d })); }, renk[0]); await y.waitForTimeout(1500); ok('sürükleyip bırakınca yüklenir', await y.locator('#modal .gx-slide').count() === 6);
    await det(C, 'portfoy', 'fo'); ok('başkasının ilanında galeri var, yükleme yok', await C.locator('#modal .gx-slide').count() === 6 && !await C.locator('#modal [data-act="ph-add"]').count());
    const T = await ac(390, 844, 'dark'); await T.goto(K); await api(T, 'POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' }); await det(T, 'portfoy', 'fo'); await T.waitForTimeout(500); await T.screenshot({ path: CIK + '/ft-tel.png' }); ok('telefonda taşmaz', await T.evaluate(() => { const b = document.querySelector('#modal .dlg-b'); return b.scrollWidth <= b.clientWidth; }));
    await koy('listings', 'fb', ilan({ baslik: 'Boş', danismanId: A })); await det(T, 'portfoy', 'fb'); await T.waitForTimeout(400); await T.screenshot({ path: CIK + '/ft-telbos.png' });
  });
  await bolum('yetki ve not', async () => {
    await api(B, 'PUT', 'kayit/listings/yn', { veri: ilan({ baslik: 'Notlu', danismanId: 'b1', not: 'anahtar kapıcıda', ozelNot: 'GIZLI 850 iner', sahipAd: 'GIZLISAHIP' }) });
    let c = (await hep(C)).yn.veri; ok('özel not başkasına gitmez', !('ozelNot' in c) && c.not === 'anahtar kapıcıda', c); await det(C, 'portfoy', 'yn'); ok('ekranda yalnızca ekip notu', /anahtar kapıcıda/.test(await C.textContent('#modal')) && !/GIZLI/.test(await C.textContent('#modal')));
    await det(B, 'portfoy', 'yn'); ok('sorumlu özel notu görür', /GIZLI 850 iner/.test(await B.textContent('#modal'))); await B.screenshot({ path: CIK + '/of-not.png' });
    let k = (await hep()).yn; await api(y, 'PUT', 'kayit/listings/yn', { surum: k.surum, veri: { ...k.veri, danismanId: 'c1' } }); k = (await hep(B)).yn; ok('devirden sonra eski danışman özel bilgiyi görmez', !k.veri.ozelNot && !k.veri.sahipAd);
    ok('eski danışman silemez', (await api(B, 'PUT', 'kayit/listings/yn', { surum: k.surum, veri: { ...k.veri, silindi: true } })).s === 403); await det(B, 'portfoy', 'yn'); ok('eski danışmanda Düzenle yok', !await B.locator('#modal .dlg-f [data-act="edit"]').count()); ok('yeni sorumluya özel not geçer', (await hep(C)).yn.veri.ozelNot === 'GIZLI 850 iner');
    await api(B, 'PUT', 'kayit/tasks/gv', { veri: { baslik: 'Verilen iş', tarih: '2026-12-30', danismanId: 'c1' } }); const g = (await hep(B)).gv; ok('verdiği görevi değiştirebilir', (await api(B, 'PUT', 'kayit/tasks/gv', { surum: g.surum, veri: { ...g.veri, baslik: 'Verilen iş 2' } })).s === 200);
  });
  await bolum('csv', async () => {
    await koy('clients', 'cs', { ad: 'Talepli', tel: '0532 000 44 55', tip: 'Alıcı', danismanId: 'c1', talepler: [{ islem: 'Satılık', kategori: 'Villa', oda: '4+1', bolge: 'Akhisar', butceMax: 20000000, aktif: true }, { islem: 'Kiralık', kategori: 'Daire', bolge: 'Manisa', aktif: true }] });
    await git(y, 'musteriler'); const [d] = await Promise.all([y.waitForEvent('download'), y.evaluate(() => document.querySelector('[data-act="csv"][data-col="clients"]').click())]); const s = require('fs').readFileSync(await d.path(), 'utf8').split('\r\n'), b = s[0].replace(/^\ufeff/, '').split(';'), r = s.find(x => /Talepli/.test(x)).split(';'), al = k => r[b.indexOf(k)];
    ok('CSV talebi yazar', al('Aradığı kategori') === 'Villa' && al('Oda sayısı') === '4+1' && al('Bölge') === 'Akhisar' && al('Bütçe üst (₺)') === '20000000' && /Villa.*en çok 20\.000\.000 TL \| Kiralık Daire Manisa/.test(al('Talepler')), r);
  });
  await bolum('aşama', async () => {
    await koy('listings', 'as', ilan({ baslik: 'Aşamalı', danismanId: A })); await koy('deals', 'ad', { baslik: 'Aşamalı fırsat', asama: 'Teklif', ilanId: 'as', tutar: 900000, danismanId: A }); await koy('tasks', 'ag', { baslik: 'Yetki yenileme', tarih: '2026-12-30', ilanId: 'as', danismanId: A }); await koy('tasks', 'ah', { baslik: 'Başka iş', tarih: '2026-12-30', danismanId: A });
    const gec = async s => { await git(y, 'firsatlar'); await y.selectOption('[data-stage-of="ad"]', s); }, durum = async () => (await hep()).as.veri.durum;
    const kapora = async () => { await gec('Kapora'); await y.fill('#stg-tutar', '50.000'); await y.click('#stgfrm button[type=submit]'); await y.waitForSelector('[data-act="sold"]'); };
    await kapora(); ok('kapora kendiliğinden değiştirmez', await durum() === 'Aktif'); ok('Rezerve sorulur', /Rezerve olarak işaretlensin mi/.test(await y.textContent('#modal'))); await y.click('[data-act="sold"]'); await y.waitForTimeout(600); ok('ilan Rezerve', await durum() === 'Opsiyonlu');
    await gec('Kaybedildi'); await y.selectOption('#stg-neden', { index: 1 }); await y.click('#stgfrm button[type=submit]'); await y.waitForSelector('[data-act="sold"]'); await y.click('[data-act="sold"]'); await y.waitForTimeout(600); ok('kapora düşünce yayına döner', await durum() === 'Aktif');
    await api(y, 'PUT', 'kayit/deals/ad', { surum: (await hep()).ad.surum, veri: { baslik: 'Aşamalı fırsat', asama: 'Teklif', ilanId: 'as', tutar: 900000, danismanId: A } }); await gec('Kazanıldı'); await y.waitForSelector('#sold-g'); await y.screenshot({ path: CIK + '/of-satis.png' }); await y.click('[data-act="sold"]'); await y.waitForTimeout(900); const h = await hep(); ok('satışta bağlı görev kapanır, başkası kalır', h.as.veri.durum === 'Satıldı' && h.ag.veri.tamam === true && !h.ah.veri.tamam);
  });
  await bolum('yarım form', async () => {
    await git(B, 'portfoy'); await B.click('#main [data-act="new"][data-col="listings"]'); await B.fill('#fld-baslik', 'Yarım ilan'); await B.fill('#fld-fiyat', '1.234.567'); await B.waitForTimeout(500); await B.reload(); await B.waitForSelector('html.pm-ready'); await B.waitForSelector('#toast [data-act="toast-act"]'); await B.screenshot({ path: CIK + '/of-yarim.png' });
    await B.click('#toast [data-act="toast-act"][data-i="0"]'); ok('yarım ilan geri gelir', await B.inputValue('#fld-baslik') === 'Yarım ilan' && await B.inputValue('#fld-fiyat') === '1.234.567'); await kaydet(B); ok('kaydedilir', Object.values(await hep(B)).some(x => x.veri && x.veri.baslik === 'Yarım ilan')); await git(B, 'panel'); ok('kaydedince yeniden sorulmaz', !await B.locator('#toast [data-act="toast-act"]').count());
    await koy('listings', 'yf', ilan({ baslik: 'Düzenlenen', danismanId: 'b1' })); await form(B, 'portfoy', 'yf', 'listings'); await B.fill('#fld-not', 'yarım not'); await B.waitForTimeout(500); const e = (await hep()).yf; await koy('listings', 'yf', { ...e.veri, fiyat: 777000 }); await B.reload(); await B.waitForSelector('#toast [data-act="toast-act"]'); await B.click('#toast [data-act="toast-act"][data-i="0"]'); await kaydet(B); const v = (await hep()).yf.veri; ok('yarım düzenleme aradaki değişikliği ezmez', v.not === 'yarım not' && v.fiyat === 777000, v);
    await git(B, 'portfoy'); await B.click('#main [data-act="new"][data-col="listings"]'); await B.fill('#fld-baslik', 'Vazgeçilen'); await B.waitForTimeout(500); await B.click('#modal [data-act="close"]'); await B.click('[data-act="dirty-yes"]'); ok('Vazgeç yarım formu siler', await B.evaluate(() => localStorage.getItem('pm-yarim')) === null);
  });
  await bolum('mükerrer', async () => {
    await git(B, 'musteriler'); await B.click('#main [data-act="new"][data-col="clients"]'); await B.fill('#fld-ad', 'Aynı Kişi'); await B.fill('#fld-tel', '0532 000 44 55'); await kaydet(B); const t = await B.textContent('#ferr'); ok('başkasındaki numara uyarır, ad vermez', /başka bir danışmana kayıtlı/.test(t) && !/Talepli|Cem/.test(t), t); await B.screenshot({ path: CIK + '/of-mukerrer.png' });
    ok('uyarıda kaydedilmez', !Object.values(await hep()).some(x => x.veri && x.veri.ad === 'Aynı Kişi')); await B.click('[data-act="dup-ok"]'); await B.waitForTimeout(900); ok('Yine de ekle', Object.values(await hep()).some(x => x.veri && x.veri.ad === 'Aynı Kişi'));
  });
  await bolum('panel', async () => {
    await git(C, 'panel'); const r = await C.evaluate(() => [...document.querySelectorAll('tr[data-act="agent-pick"]')].map(x => [...x.cells].map(c => c.textContent))); ok('başkasının müşteri sayısı çizgi', r.some(x => /Bora/.test(x[0]) && x[1] !== '—' && x[2] === '—' && x[4] === '—') && r.some(x => /Cem/.test(x[0]) && x[2] === '1'), r);
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
