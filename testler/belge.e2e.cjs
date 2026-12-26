// İlan belgelerini yalnızca sorumlusu ve yönetici görür. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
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

  const yuk = (p, png) => p.evaluate(async png => { const g = png ? await (async () => { const c = document.createElement('canvas'); c.width = c.height = 8; return (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer(); })() : new TextEncoder().encode('%PDF-1.4 deneme'); return (await (await fetch('/api/dosya', { method: 'POST', body: g })).json()).id; }, png);
  const ac1 = (p, i, m = 'GET') => p.evaluate(async ([i, m]) => { const r = await fetch('/api/dosya/' + i, { method: m }); return r.status + ' ' + (r.headers.get('cache-control') || ''); }, [i, m]);
  const pdf = await yuk(B), kimlikPng = await yuk(B, 1), foto = await yuk(B, 1), sahipsiz = await yuk(y), bl = [{ id: pdf, ad: 'tapu.pdf', tur: 'Tapu' }, { id: kimlikPng, ad: 'kimlik.png', tur: 'Diğer' }];
  await koy('listings', 'lb', ilan({ baslik: 'Belgeli ilan', danismanId: 'b1', belgeler: bl, fotolar: [{ id: foto }] })); await koy('listings', 'ls', ilan({ baslik: 'Sorumlusuz', danismanId: '', belgeler: [{ id: sahipsiz, ad: 'plan.pdf', tur: 'Diğer' }] }));
  const lb = async (p = y) => (await hep(p)).lb;
  await bolum('görme', async () => {
    ok('sorumlu ve yönetici görür', (await lb(B)).veri.belgeler.length === 2 && (await lb()).veri.belgeler.length === 2); ok('başka danışmana gitmez, fotoğraf gider', !('belgeler' in (await lb(C)).veri) && (await lb(C)).veri.fotolar.length === 1);
    const s = [await ac1(C, pdf), await ac1(C, kimlikPng), await ac1(C, foto), await ac1(B, pdf), await ac1(B, kimlikPng), await ac1(y, pdf), await ac1(C, sahipsiz)]; ok('adresle de açılmaz', /^403/.test(s[0]) && /^403/.test(s[1]) && /^200.*immutable/.test(s[2]) && s.slice(3).every(x => /^200/.test(x)), s); ok('belge tarayıcıda saklanmaz', [s[3], s[4], s[5]].every(x => /no-store/.test(x)), s); ok('başkası silemez', /^403/.test(await ac1(C, pdf, 'DELETE')));
  });
  await bolum('ekran', async () => {
    await det(C, 'portfoy', 'lb'); let m = await C.textContent('#modal'); ok('başka danışmanın ekranında bölüm yok', !/Belgeler|tapu\.pdf/.test(m) && /Fotoğraflar/.test(m)); await C.screenshot({ path: CIK + '/bg-c.png' });
    await det(B, 'portfoy', 'lb'); m = await B.textContent('#modal'); ok('sorumluda bölüm ve açıklama var', /tapu\.pdf/.test(m) && /yalnızca ilanın sorumlusu ve yönetici görür/.test(m)); await B.locator('#dc-tur').scrollIntoViewIfNeeded(); await B.screenshot({ path: CIK + '/bg-b.png' }); await det(y, 'portfoy', 'ls'); ok('sorumlusuz ilanda uyarır', /sorumlusu yok; belgelerini bütün ekip görür/.test(await y.textContent('#modal')));
  });
  await bolum('kayıp yok', async () => {
    const e = (await hep()).ekip; await koy('settings', 'ekip', { ...e.veri, uyeler: e.veri.uyeler.map(u => u.id === 'c1' ? { ...u, yetki: { ilanDuzenle: 'hepsi', sahip: true } } : u) });
    await det(C, 'portfoy', 'lb'); ok('düzenleme yetkisi belge göstermez', !await C.locator('#dc-tur').count()); await form(C, 'portfoy', 'lb', 'listings'); ok('başkasının ilanında kendini ya da boşu seçemez', !(await C.$$eval('#fld-danismanId option', o => o.map(x => x.value))).some(v => !v || v === 'c1')); await C.fill('#fld-baslik', 'Başlık değişti'); await kaydet(C); let l = await lb(); ok('başkası düzenleyince belgeler kaybolmaz', l.veri.baslik === 'Başlık değişti' && l.veri.belgeler.length === 2, l.veri);
    await api(C, 'PUT', 'kayit/listings/lb', { surum: l.surum, veri: { ...l.veri, belgeler: [] } }); l = await lb(); ok('elle gönderilse de belgeler korunur', l.veri.belgeler.length === 2);
    await api(y, 'PUT', 'kayit/listings/lb', { surum: l.surum, veri: { ...l.veri, danismanId: 'c1' } }); const s = [await ac1(B, pdf), await ac1(C, pdf)]; ok('devirde belgeler yeni sorumluya geçer', !('belgeler' in (await lb(B)).veri) && (await lb(C)).veri.belgeler.length === 2 && /^403/.test(s[0]) && /^200/.test(s[1]), s);
  });
  await bolum('yükleme', async () => {
    await koy('listings', 'ly', ilan({ baslik: 'Yükleme', danismanId: 'b1' })); await det(B, 'portfoy', 'ly'); const kat = B.locator('#modal details.d-kat > summary', { hasText: 'Belgeler' }); if (await kat.count()) await kat.click(); await B.setInputFiles('#dc-file', { name: 'sozlesme.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 x') }); await B.waitForSelector('#modal a:has-text("sozlesme.pdf")'); const i = (await hep()).ly.veri.belgeler[0].id; ok('sorumlu yükler, başkası açamaz', /^200/.test(await ac1(B, i)) && /^403/.test(await ac1(C, i)));
    await B.click('[data-act="dc-del"]'); await B.click('[data-act="dc-del"]'); await B.waitForTimeout(900); ok('sorumlu kaldırır, dosya da silinir', !(await hep()).ly.veri.belgeler.length && /^404/.test(await ac1(y, i)), await ac1(y, i));
  });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' kaldı' : 'tamam'); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
