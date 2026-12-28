// Örnek kayıtlar: ekleme, etiket, yarım kalan ekleme ve silme, gerçek kayda dokunmama, dosya ve hesap temizliği, danışman, birleştirme, girişsiz kopya. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const ac = async (w = 1366, h = 900, renk = 'light') => { const c = await b.newContext({ locale: 'tr-TR', viewport: { width: w, height: h }, colorScheme: renk }); await c.route(u => !u.href.startsWith(K) && !/^(data|blob):/.test(u.protocol), r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => hata.push(e.message)); return p; };
  const api = (p, m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  const git = async (p, h) => { await p.goto(K + '/?x=' + Math.random() + '#' + h); await p.waitForSelector('html.pm-ready'); await p.waitForTimeout(500); };
  const y = await ac(); await y.goto(K); await api(y, 'POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' });
  const gir = async (p, e, s) => { await p.goto(K); return api(p, 'POST', 'auth/sign-in/email', { email: e, password: s }); };
  await gir(y, 'ada@ornek.com', 'ada-sifre-12'); const z = await ac(); await gir(z, 'ada@ornek.com', 'ada-sifre-12');
  const hep = async () => Object.fromEntries((await api(y, 'GET', 'senkron?sonra=0')).d.satirlar.map(x => [x.kol + '/' + x.id, x]));
  const koy = async (k, id, veri) => { const e = (await hep())[k + '/' + id]; const r = await api(y, 'PUT', `kayit/${k}/${id}`, { veri, surum: e && e.surum }); if (r.s !== 200) throw new Error('koy ' + id + ' ' + r.s); };
  const A = (await api(y, 'GET', 'oturum')).d.kisi.danismanId;
  await koy('settings', 'ekip', { uyeler: [{ id: A, ad: 'Ada Kurucu', rol: 'Yönetici' }, { id: 'b1', ad: 'Bora', rol: 'Danışman' }] }); await koy('settings', 'ofis', { ofisAd: 'Deneme Ofisi', siraliAtama: true });
  const hesap = async (id, w, h, r) => { const e = id + '@ornek.com', x = await api(y, 'POST', 'hesaplar', { danismanId: id, eposta: e }), p = await ac(w, h, r); await gir(p, e, x.d.sifre); await api(p, 'POST', 'sifre', { eski: x.d.sifre, yeni: 'danisman-' + id + '-1' }); return p; };
  const dosya = async () => (await api(y, 'GET', 'dosya')).d.adet, ornekler = h => Object.values(h).filter(x => x.veri && x.veri.ornek), kol = (h, k) => ornekler(h).filter(x => x.kol === k).length;
  const ayar = async p => { await git(p, 'panel'); await p.click('.side [data-act="ofis"]'); await p.click('[data-act="set-tab"][data-v="veri"]'); }, bolge = p => p.textContent('#ex-zone');
  const bitti = (p, y) => p.waitForFunction(t => new RegExp(t).test(document.querySelector('#toast').textContent), y, { timeout: 30000 });
  const rapor = async () => { await git(y, 'panel'); const p = await y.evaluate(() => [...document.querySelectorAll('#main .stat,#main .kpi,#main b.num')].map(e => e.textContent).join('|') + document.querySelector('#main').textContent.replace(/\d\d:\d\d/g, '')); await git(y, 'raporlar'); return p + await y.textContent('#main'); };
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad + ' DURDU: ' + e.message.split('\n').slice(0, 3).join(' '), false); for (const p of [y, z]) { await p.unroute('**/api/**').catch(() => {}); await p.evaluate(() => { const m = document.querySelector('#modal'); if (m.open) m.close(); }).catch(() => {}); } } };

  await koy('listings', 'g1', { baslik: 'Gerçek ilan', tur: 'Satılık', kategori: 'Daire', durum: 'Aktif', fiyat: 3000000, il: 'Manisa', ilce: 'Akhisar', oda: '3+1', taslak: false, danismanId: 'b1' });
  await koy('clients', 'g2', { ad: 'Gerçek Müşteri', tel: '0500 000 00 90', tip: 'Alıcı', danismanId: A }); await koy('deals', 'g3', { baslik: 'Gerçek satış', asama: 'Kazanıldı', kapanis: new Date().toISOString(), tutar: 3000000, komisyon: 2, islem: 'Satış', danismanId: 'b1' });
  const f0 = await y.evaluate(async () => (await (await fetch('/api/dosya', { method: 'POST', body: new TextEncoder().encode('%PDF-1.4 deneme') })).json()).id); { const e = (await hep())['listings/g1']; await koy('listings', 'g1', { ...e.veri, belgeler: [{ id: f0, ad: 'x.pdf', tur: 'Diğer' }] }); }
  const once = await hep(), rapor0 = await rapor(), GERCEK = ['listings/g1', 'clients/g2', 'deals/g3', 'settings/ofis'];

  await bolum('danışman', async () => {
    const B = await hesap('b1'); await git(B, 'panel'); await B.evaluate(() => { const e = document.querySelector('[data-act="ofis"]'); if (e) e.click(); }); await B.waitForTimeout(300);
    ok('danışman düğmeyi görmez', !await B.locator('[data-act="exekle"],[data-act="exask"],#ex-zone').count()); await B.close();
  });
  await bolum('yarım ekleme', async () => {
    await ayar(y); ok('örnek yokken ekleme düğmesi ve rapor uyarısı', /Örnekleri ekle/.test(await bolge(y)) && /Firma özetine ve Raporlar/.test(await bolge(y)) && !/Örnekleri sil/.test(await bolge(y)));
    let n = 0; await y.route('**/api/**', r => (r.request().method() === 'POST' && ++n > 5 || n > 5 && r.request().method() === 'PUT' ? r.abort() : r.continue()));
    await y.click('[data-act="exekle"]'); await y.waitForFunction(() => /Ekleniyor… \d+ \/ \d+/.test(document.querySelector('#ex-zone').textContent)); ok('ilerleme yazar', true); await bitti(y, 'bir bölümü eklenemedi');
    const h = await hep(); ok('yarım kalır', kol(h, 'clients') === 8 && kol(h, 'listings') === 1 && await dosya() === 6, [kol(h, 'listings'), await dosya()]); ok('tamamla ve sil düğmeleri', /Eklemeyi tamamla/.test(await bolge(y)) && /Örnekleri sil/.test(await bolge(y)));
    await y.unroute('**/api/**'); await ayar(y); await y.click('[data-act="exekle"]'); await bitti(y, 'Örnekler eklendi'); const g = await hep(), s = ['listings', 'clients', 'deals', 'tasks', 'activities'].map(k => kol(g, k));
    ok('yeniden deneme çift kayıt üretmez', s.join() === '8,8,6,7,5' && g['settings/ekip'].veri.uyeler.length === 5, s);
    const fo = ornekler(g).flatMap(x => (x.veri.fotolar || []).map(f => f.id)); ok('her fotoğraf bir ilanda, artık dosya yok', new Set(fo).size === fo.length && await dosya() === fo.length + 1 && fo.length >= 16, [fo.length, await dosya()]);
    ok('sayıları yazar', /8 ilan, 8 müşteri, 6 satış takibi, 7 görev, 5 etkileşim, 3 danışman/.test(await bolge(y)), await bolge(y)); await y.locator('#ex-zone').scrollIntoViewIfNeeded(); await y.screenshot({ path: CIK + '/or-ayar.png' });
  });
  await bolum('içerik', async () => {
    const g = await hep(), o = ornekler(g), v = i => (o.find(x => x.id.endsWith('-' + i)) || {}).veri;
    ok('bağlar tutarlı', o.every(x => ['sahipId', 'musteriId', 'ilanId', 'firsatId'].every(k => !x.veri[k] || o.some(z => z.id === x.veri[k]))) && o.every(x => g['settings/ekip'].veri.uyeler.some(u => u.id === x.veri.danismanId && u.ornek)));
    ok('telefonlar temsili, ileti izni yok', o.filter(x => x.kol === 'clients').every(x => /^0500 000 00 \d\d$/.test(x.veri.tel) && !x.veri.izinArama && !x.veri.izinSms && !x.veri.izinEposta && !x.veri.kvkkRiza)); ok('biri taslak, biri kazanılmış, biri kaybedilmiş, biri teklifli', v('l8').taslak && v('f5').asama === 'Kazanıldı' && v('f6').asama === 'Kaybedildi' && v('f3').teklifler.length === 2);
    ok('giriş hesabı açılmaz', (await api(y, 'GET', 'hesaplar')).d.hesaplar.length === 2); await git(y, 'portfoy'); const kart = await y.evaluate(() => [...document.querySelectorAll('#main .lcard')].map(e => [e.dataset.id, !!e.querySelector('.chip.ex')]));
    ok('etiket yalnızca örnekte', kart.length === 8 && kart.every(([i, e]) => e === (i !== 'g1')), kart); await y.waitForTimeout(400); await y.screenshot({ path: CIK + '/or-portfoy.png' });
    await git(y, 'panel'); ok('eşleşme çıkar, rapora girer', /Aylin Örnek/.test(await y.textContent('#main')) && await rapor() !== rapor0);
    await git(y, 'musteriler'); await y.click('#main [data-act="new"][data-col="clients"]'); ok('sıradaki atama örnek danışmana gitmez', await y.inputValue('#fld-danismanId') === 'b1'); await y.click('#modal [data-act="close"]');
    const t = await ac(390, 844, 'dark'); await gir(t, 'ada@ornek.com', 'ada-sifre-12'); await git(t, 'musteriler'); ok('telefonda etiket var, taşmaz', await t.locator('.mcard .chip.ex').count() === 8 && await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await t.screenshot({ path: CIK + '/or-tel.png' }); await t.close();
  });
  await bolum('birleştirme', async () => {
    await koy('clients', 'g4', { ad: 'Gerçek Aylin', tel: '0500 000 00 11', tip: 'Alıcı', danismanId: A }); await git(y, 'musteriler'); await y.evaluate(() => document.querySelector('[data-act="dups"]').click()); await y.check('#modal input[value="g4"]'); await y.click('[data-act="dup-merge"]'); await y.waitForTimeout(1800);
    const g = await hep(); ok('örnek işareti gerçek müşteriye geçmez', !g['clients/g4'].veri.ornek && g['clients/g4'].veri.talepler.length >= 1, g['clients/g4'].veri); ok('birleşen örnek çöpte', ornekler(g).some(x => x.kol === 'clients' && x.veri.silindi));
  });
  const on = ornekler(await hep())[0].id.split('-')[0] + '-'; let once2, dv, D;
  await bolum('bağlı kayıtlar', async () => {
    await git(y, 'portfoy'); await y.evaluate(i => document.querySelector(`[data-act="det"][data-id="${i}"]`).click(), on + 'l3'); await y.click('#modal .dlg-f [data-act="edit"]'); await y.fill('#fld-fiyat', '14.000.000'); await y.click('#frm button[type=submit]'); await y.waitForTimeout(700);
    const e = (await hep())['listings/' + on + 'l3'].veri; ok('formdan kaydedince işaret kalır', e.ornek === true && e.fiyat === 14000000, e);
    await y.evaluate(i => document.querySelector(`[data-act="det"][data-id="${i}"]`).click(), on + 'l7'); await y.click('#modal [data-act="delask"]'); await y.click('#modal [data-act="delyes"]'); await y.waitForTimeout(600);
    await git(y, 'ajanda'); await y.check(`[data-done="${on}g2"]`); await y.waitForTimeout(1200); ok('örnekten doğan görev de örnek', Object.values(await hep()).some(x => x.id.startsWith('oto-gs') && x.veri.ornek));
    await koy('deals', 'g5', { baslik: 'Gerçek fırsat', asama: 'Teklif', musteriId: on + 'm2', ilanId: on + 'l1', tutar: 100, danismanId: A }); await koy('clients', 'g6', { ad: 'Gerçek Bağlı', danismanId: on + 'a1' });
    D = await hesap(on + 'a1'); ok('örnek danışman girebilir', !!(await api(D, 'GET', 'oturum')).d.kisi); once2 = await hep(); dv = await dosya();
    await ayar(y); await y.click('[data-act="exask"]'); await y.waitForSelector('[data-act="exyes"]'); const t = await bolge(y); ok('silmeden önce gerçek bağlılar ve giriş hesabı söylenir', /2 gerçek kaydınız/.test(t) && /Gerçek fırsat/.test(t) && /Gerçek Bağlı/.test(t) && /1 giriş hesabı/.test(t), t); await y.locator('#ex-zone').scrollIntoViewIfNeeded(); await y.screenshot({ path: CIK + '/or-sil.png' });
    await y.click('[data-act="exno"]'); ok('Vazgeç hiçbir şeyi silmez', JSON.stringify(await hep()) === JSON.stringify(once2));
  });
  await bolum('silme', async () => {
    let n = 0; await y.route('**/api/**', r => (r.request().method() === 'DELETE' && ++n > 10 ? r.abort() : r.continue())); await y.click('[data-act="exask"]'); await y.click('[data-act="exyes"]'); await bitti(y, 'bir bölümü silinemedi'); ok('yarım silme söylenir, düğme durur', /Örnekleri sil/.test(await bolge(y))); await y.unroute('**/api/**');
    await ayar(y); await ayar(z); for (const p of [y, z]) { await p.click('[data-act="exask"]'); await p.waitForSelector('[data-act="exyes"]'); }
    await Promise.all([y.click('[data-act="exyes"]'), z.click('[data-act="exyes"]')]); await Promise.all([y, z].map(p => bitti(p, 'kalıcı olarak silindi'))); ok('iki yönetici aynı anda silebilir', true);
    const h = await hep(); ok('örnek kayıt kalmaz, çöpte de', !ornekler(h).length && !h['settings/ekip'].veri.uyeler.some(u => u.ornek)); ok('dosyalar depodan da silinir', await dosya() === 1 && dv > 1, await dosya()); ok('gerçek dosya durur', await y.evaluate(async i => (await fetch('/api/dosya/' + i)).status, f0) === 200);
    ok('gerçek kayıtlar hiç değişmez', GERCEK.every(k => JSON.stringify(h[k]) === JSON.stringify(once[k])) && ['deals/g5', 'clients/g6', 'clients/g4'].every(k => JSON.stringify(h[k]) === JSON.stringify(once2[k]))); ok('örnek danışmanın girişi kapanır', (await api(D, 'GET', 'oturum')).d.kisi === null && (await api(y, 'GET', 'hesaplar')).d.hesaplar.length === 2);
    await git(y, 'firsatlar'); ok('bağlı gerçek fırsat açılır', /\(silinmiş\)/.test(await y.textContent('.dcard[data-id="g5"]')));
    for (const [k, i] of [['deals', 'g5'], ['clients', 'g6'], ['clients', 'g4']]) await api(y, 'DELETE', `kayit/${k}/${i}`); ok('rapor ve panel eskiye döner', await rapor() === rapor0);
    await koy('deals', 'g7', { baslik: 'Eski örneğe bağlı', asama: 'Teklif', ilanId: on + 'l1', tutar: 100, danismanId: A }); await ayar(y); await y.click('[data-act="exekle"]'); await bitti(y, 'Örnekler eklendi'); const g = await hep(); ok('yeni örnekler gerçek kaydın eski bağına oturmaz', !(g['listings/' + on + 'l1'] || {}).veri && kol(g, 'listings') === 8);
    await y.click('[data-act="exask"]'); await y.click('[data-act="exyes"]'); await bitti(y, 'kalıcı olarak silindi'); ok('ikinci tur da temiz', !ornekler(await hep()).length && await dosya() === 1);
  });
  await bolum('girişsiz kopya', async () => {
    const p = await ac(390, 844, 'dark'); await p.route('**/api/**', r => r.fulfill({ status: 404, body: '' })); await git(p, 'panel'); const oku = () => p.evaluate(() => JSON.parse(localStorage.getItem('portfoy-masasi-v1') || '{}')), ay = async () => { await git(p, 'panel'); await p.evaluate(() => document.querySelector('[data-act="ofis"]').click()); await p.click('[data-act="set-tab"][data-v="veri"]'); };
    const dsy = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open('pusula-dosyalar', 1); q.onsuccess = () => { const c = q.result.transaction('f').objectStore('f').count(); c.onsuccess = () => r(c.result); }; }));
    await ay(); await p.click('[data-act="exekle"]'); await bitti(p, 'Örnekler eklendi'); let d = await oku(); ok('tarayıcı deposuna eklenir', d.listings.length === 8 && d.team.length === 3 && await dsy() >= 16); await git(p, 'portfoy'); ok('kimsiniz diye sormaz', !await p.evaluate(() => document.querySelector('#modal').open)); await p.waitForTimeout(400); await p.screenshot({ path: CIK + '/or-yerel.png' });
    await ay(); await p.click('[data-act="exask"]'); await p.click('[data-act="exyes"]'); await bitti(p, 'kalıcı olarak silindi'); d = await oku(); ok('tarayıcıdan da kalıcı silinir', ['listings', 'clients', 'deals', 'tasks', 'activities', 'team'].every(k => !d[k].length) && await dsy() === 0, d);
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
