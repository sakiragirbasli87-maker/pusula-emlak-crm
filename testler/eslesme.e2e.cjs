// Müşteri–ilan eşleştirme: bölge, bütçe sırası, sunum seçimi, ofis adı. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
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

  const L = (id, ilce, fiyat, o = {}) => koy('listings', id, ilan({ baslik: id, il: 'Manisa', ilce, mahalle: 'Hürriyet', oda: '3+1', fiyat, danismanId: A, ...o }));
  const T = (id, t) => koy('clients', id, { ad: id, tip: 'Alıcı', danismanId: A, talepler: [{ islem: 'Satılık', kategori: 'Daire', oda: '3+1', aktif: true, ...t }] });
  await L('AK-ucuz', 'Akhisar', 4750000); await L('AK-asan', 'Akhisar', 5200000); await L('AK-cokasan', 'Akhisar', 5450000); await L('AK-disi', 'Akhisar', 5600000); await L('AK-mahsiz', 'Akhisar', 4000000, { mahalle: '', oda: '2+1' }); await L('SOMA', 'Soma', 4500000, { mahalle: 'Cumhuriyet' });
  await L('KUS', 'Kuşadası', 4750000, { il: 'Aydın', mahalle: 'Davutlar' }); await L('KONUMSUZ', '', 4000000, { il: '', mahalle: '' });
  const uygun = async id => { await det(y, 'musteriler', id); return y.evaluate(() => { const h = [...document.querySelectorAll('#modal h3')].find(x => /^Uygun ilanlar/.test(x.textContent)); return h ? [...h.parentElement.querySelectorAll('.row .t')].map(x => x.textContent) : []; }); };
  const AK = ['AK-ucuz', 'AK-mahsiz', 'AK-asan', 'AK-cokasan'];
  await bolum('bölge', async () => {
    await T('akh', { bolge: 'Akhisar', butceMax: 5000000 }); await T('kad', { bolge: 'Kadıköy', butceMin: 4000000, butceMax: 5000000 }); await T('kus', { bolge: 'Kuşadası', butceMax: 5000000 });
    let u = await uygun('akh'); ok('yalnızca yazılan bölge', JSON.stringify([...u].sort()) === JSON.stringify([...AK].sort()), u); ok('bütçeyi aşan, uyanın altında; çok aşan en altta', u[0] === 'AK-ucuz' && u.indexOf('AK-asan') < u.indexOf('AK-cokasan') && u.indexOf('AK-asan') > 0, u); await y.locator('#modal h3:has-text("Uygun ilanlar")').scrollIntoViewIfNeeded(); await y.screenshot({ path: CIK + '/es-m.png' });
    ok('bölgesi olmayan yerde eşleşme yok', !(await uygun('kad')).length); ok('nedeni yazar', /Başka bölgelerde öteki kriterlere uyan \d+ ilan var/.test(await y.textContent('#modal'))); await y.locator('#modal .d-empty').first().scrollIntoViewIfNeeded(); await y.screenshot({ path: CIK + '/es-k.png' }); ok('Kuşadası', JSON.stringify(await uygun('kus')) === '["KUS"]');
    await det(y, 'portfoy', 'KUS'); const m = await y.textContent('#modal'); ok('ilan penceresinde yanlış müşteri yok', /kus/.test(m) && !/Talep 1: Satılık 3\+1 · (Akhisar|Kadıköy)/.test(m));
  });
  await bolum('yazım', async () => {
    for (const [b, n, ad] of [['Kusadasi', 'KUS', 'Türkçe harfsiz'], ['AKHİSAR MERKEZ', 'AK-ucuz', 'büyük harf ve merkez'], ['Akhisar’da', 'AK-ucuz', 'ekli'], ['Hürriyet Mah.', 'AK-ucuz', 'mahalle'], ['Akhisar Hürriyet Mahallesi', 'AK-mahsiz', 'ilanda mahalle yoksa ilçe yeter'], ['Turgutlu ve Soma', 'SOMA', 've ile iki bölge'], ['Farketmez', 'KUS', 'fark etmez'], ['Manisa', 'SOMA', 'il'], ['', 'KONUMSUZ', 'bölge boş']]) { await T('yz', { bolge: b, butceMax: 5000000 }); const u = await uygun('yz'); ok(ad + ': ' + (b || '—'), u.includes(n), u); }
    await T('yz', { bolge: 'Akhisar Cumhuriyet Mahallesi', butceMax: 5000000 }); const u = await uygun('yz'); ok('başka mahalle eşleşmez', JSON.stringify(u) === '["AK-mahsiz"]', u);
    await koy('clients', 'yb', { ad: 'yb', tip: 'Alıcı', danismanId: A, talepler: [{ islem: 'Satılık', butceMax: 5000000, aktif: true }] }); const x = await uygun('yb'); ok('yalnızca bütçe yazılı talep aşan ilanı kaybetmez', x.includes('AK-ucuz') && x.includes('AK-cokasan') && x.length === 7, x);
  });
  await bolum('sunum ve ofis adı', async () => {
    await det(y, 'musteriler', 'akh'); await y.click('#modal [data-act="sunum"]'); await y.waitForTimeout(400); const s = await y.evaluate(() => [...document.querySelectorAll('[data-pick]:checked')].map(x => x.dataset.pick).sort()); ok('sunumda yanlış bölge ve odası uymayan (AK-mahsiz, 2+1) seçili gelmez', JSON.stringify(s) === JSON.stringify(AK.filter(x => x !== 'AK-mahsiz').sort()), s);
    await git(y, 'panel'); ok('ofis adı boşken başlık aynı', /Novakent Gayrimenkul/.test(await y.textContent('#main'))); await koy('settings', 'ofis', { ofisAd: 'Örnek <b>Emlak</b> ve Gayrimenkul Danışmanlık Hizmetleri' }); for (const p of [y, B]) { await git(p, 'panel'); const t = await p.textContent('#main'); ok('başlık ayardaki ofis adı', t.includes('Örnek <b>Emlak</b> ve') && !/Novakent/.test(t)); }
    ok('uzun ad telefonda taşmaz', await B.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await B.screenshot({ path: CIK + '/es-tel.png' });
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
