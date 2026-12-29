// Yeni ilan formunda fotoğraf seçme ve cam menü/ayarlar görünümü. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1366, height: 900 } }); await c.route(u => !u.href.startsWith(K) && !/^(data|blob):/.test(u.protocol), r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => hata.push(e.message));
  const api = (m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  await p.goto(K); await api('POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); await api('POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  const git = async (h, w = 1366, renk = 'light') => { await p.setViewportSize({ width: w, height: w < 861 ? 844 : 900 }); await p.evaluate(r => localStorage.setItem('pm-theme', r), renk); await p.goto(K + '/?x=' + Math.random() + '#' + h); await p.waitForSelector('html.pm-ready'); await p.waitForTimeout(500); };
  const ilanlar = async () => (await api('GET', 'senkron?sonra=0')).d.satirlar.filter(x => x.koleksiyon === 'listings' || x.tur === 'listings' || (x.veri && 'fiyat' in x.veri && 'kategori' in x.veri)).map(x => x.veri);
  const resim = (ad, renk, w = 900, h = 600) => p.evaluate(async ([renk, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, renk); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.fillRect(w * .3, h * .4, w * .4, h * .6); return c.toDataURL('image/jpeg').split(',')[1]; }, [renk, w, h]).then(d => ({ name: ad, mimeType: 'image/jpeg', buffer: Buffer.from(d, 'base64') }));
  const yeni = async () => { await p.waitForTimeout(400); /* eklenen ilanın penceresi açılır */ if (await p.locator('#modal .dr-banner').count()) await p.click('#modal .dlg-h [data-act="close"]'); await p.click('#main [data-act="new"][data-col="listings"]'); await p.waitForSelector('#ff'); };
  const doldur = async (ad, f = '4250000') => { await p.fill('#fld-baslik', ad); await p.fill('#fld-fiyat', f); };
  const say = () => p.locator('#ff-l .ff-i').count();
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad + ' DURDU: ' + e.message.split('\n').slice(0, 3).join(' '), false); await p.screenshot({ path: CIK + '/fc-durdu.png' }); await p.evaluate(() => { const m = document.querySelector('#modal'); if (m.open) m.close(); }); } };
  await git('portfoy');
  const R = [await resim('a.jpg', '#c33'), await resim('b.jpg', '#3a3'), await resim('c.jpg', '#36c')], bozuk = { name: 'bozuk.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('resim değil') };

  await bolum('seçme', async () => {
    await yeni(); ok('ilk odak yazı alanında', await p.evaluate(() => document.activeElement.matches('#frm input:not([type=file]),#frm select'))); ok('boşken sayaç yok', !await say());
    await p.setInputFiles('#ff-file', [...R, bozuk]); await p.waitForFunction(() => /açılamadı/.test(document.querySelector('#toast').textContent));
    ok('üç fotoğraf görünür, bozuk olan söylenir', await say() === 3 && /bozuk\.jpg/.test(await p.textContent('#toast')));
    const u = await p.getAttribute('#ff-l .ff-i:nth-child(3) img', 'src'); await p.click('#ff-l .ff-i:nth-child(3) [data-act="ff-kapak"]'); ok('üzerine basınca kapak olur', await p.getAttribute('#ff-l .ff-i:first-child img', 'src') === u && await p.locator('.ff-k').count() === 1);
    await p.screenshot({ path: CIK + '/fc-form.png' });
    await p.click('#ff-l .ff-i:nth-child(2) [data-act="ff-sil"]'); ok('kaldırılır', await say() === 2);
    await p.click('#frm .dlg-h [data-act="close"]'); ok('sormadan kapanır', !await p.evaluate(() => document.querySelector('#modal').open)); await p.click('#toast [data-act="toast-act"]'); ok('“Geri aç” fotoğrafları da getirir', await say() === 2 && await p.evaluate(() => [...document.querySelectorAll('#ff-l img')].every(i => i.complete && i.naturalWidth > 0)));
  });
  await bolum('kaydetme', async () => {
    await doldur('Fotoğraflı daire'); await p.click('#frm button[type=submit]'); await p.waitForFunction(() => /2 fotoğraf eklendi/.test(document.querySelector('#toast').textContent), null, { timeout: 15000 });
    const l = (await ilanlar()).filter(x => x.baslik === 'Fotoğraflı daire'); ok('tek ilan, iki fotoğraf', l.length === 1 && (l[0].fotolar || []).length === 2, l.map(x => x.fotolar));
    const px = await p.evaluate(async id => { const m = await createImageBitmap(await (await fetch('/api/dosya/' + id)).blob()); const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const x = c.getContext('2d'); x.drawImage(m, 0, 0); return [m.width, m.height, ...x.getImageData(5, 5, 1, 1).data]; }, l[0].fotolar[0].id);
    ok('kapak seçilen mavi fotoğraf ve kare', px[0] === px[1] && px[4] > px[2], px);
    await yeni(); ok('sonraki formda önceki fotoğraflar yok', !await say()); await doldur('Fotoğrafsız'); await p.click('#frm button[type=submit]'); await p.waitForSelector('#frm', { state: 'detached' }); await p.waitForTimeout(400); ok('fotoğrafsız ilan da eklenir', (await ilanlar()).some(x => x.baslik === 'Fotoğrafsız' && !(x.fotolar || []).length));
  });
  await bolum('sınır', async () => {
    await yeni(); await p.setInputFiles('#ff-file', Array.from({ length: 14 }, (_, i) => ({ ...R[i % 3], name: i + '.jpg' }))); await p.waitForFunction(() => /2 fotoğraf atlandı/.test(document.querySelector('#toast').textContent)); ok('en çok 12, seçme alanı kapanır', await say() === 12 && await p.isHidden('#ff-drop'));
    await p.click('#frm .dlg-h [data-act="close"]');
  });
  await bolum('sunucu yüklemeyi reddederse', async () => {
    await yeni(); await p.setInputFiles('#ff-file', R); await doldur('Yüklenemeyen'); await p.route('**/api/dosya', r => r.fulfill({ status: 500, body: '{}' })); await p.click('#frm button[type=submit]');
    await p.waitForFunction(() => /yüklenemedi/.test(document.querySelector('#toast').textContent)); await p.unroute('**/api/dosya'); const l = (await ilanlar()).filter(x => x.baslik === 'Yüklenemeyen'); ok('ilan yine kayıtlı, neyin olmadığı söylenir', l.length === 1 && !(l[0].fotolar || []).length, await p.textContent('#toast'));
  });
  await bolum('seçer seçmez Ekle, art arda iki ilan', async () => {
    for (const a of ['Hızlı 1', 'Hızlı 2']) { await yeni(); await doldur(a); await p.evaluate(() => {}); await p.setInputFiles('#ff-file', R); await p.click('#frm button[type=submit]'); await p.waitForSelector('#frm', { state: 'detached' }); }
    await p.waitForTimeout(4000); const l = (await ilanlar()).filter(x => /^Hızlı/.test(x.baslik)); ok('ikisinde de üç fotoğraf', l.length === 2 && l.every(x => (x.fotolar || []).length === 3), l.map(x => [x.baslik, (x.fotolar || []).length]));
  });
  await bolum('yarım form', async () => {
    await yeni(); await doldur('Yarım'); await p.setInputFiles('#ff-file', R); await p.waitForTimeout(900); p.once('dialog', d => d.accept()); await p.reload(); await p.waitForSelector('html.pm-ready'); await p.click('#main [data-act="yarim-ac"]'); ok('fotoğrafların yeniden seçileceği söylenir', /3 fotoğraf saklanamadı/.test(await p.textContent('#ff-h')) && await p.inputValue('#fld-baslik') === 'Yarım');
    await p.click('#frm .dlg-h [data-act="close"]');
  });

  /* cam: yazı, ardındaki en kötü zeminde bile okunur (ekran görüntüsünden ölçülür) */
  const ayar = async () => { await p.evaluate(() => document.querySelector('.side [data-act="ofis"]').click()); await p.waitForSelector('#ofisfrm'); await p.waitForTimeout(500); };
  for (const x of (await api('GET', 'senkron?sonra=0')).d.satirlar.filter(x => x.veri && x.veri.baslik && 'fiyat' in x.veri)) await api('PUT', 'kayit/listings/' + x.id, { veri: { ...x.veri, taslak: false }, surum: x.surum });
  for (const [w, r] of [[1366, 'light'], [1366, 'dark'], [390, 'light'], [390, 'dark']]) await bolum(`cam ${w} ${r}`, async () => {
    await git('portfoy', w, r); await p.evaluate(() => scrollTo(0, 420)); await p.waitForTimeout(300); await p.screenshot({ path: `${CIK}/fc-menu-${w}-${r}.png` });
    if (w < 861) { const y = await p.evaluate(() => document.querySelector('.side').offsetHeight); ok(`${w} ${r}: üst menü tek satır`, y < 70, y); }
    const bl = await p.evaluate(s => getComputedStyle(document.querySelector(s), s === '.side' ? '::before' : null).backdropFilter, w < 861 ? '.tabbar>.cam' : '.side'); ok(`${w} ${r}: menü cam`, /blur/.test(bl), bl);
    if (w < 861) for (const zemin of ['#fff', '#000']) {
      const olc = await p.evaluate(async ([z, s]) => { const a = document.createElement('div'); a.id = 'zz'; a.style.cssText = 'position:fixed;inset:0;z-index:18;background:' + z; document.body.append(a); const e = document.querySelector(s), q = e.getBoundingClientRect(); return { k: { x: q.x, y: q.y, width: q.width, height: q.height }, renk: getComputedStyle(e.querySelector('a:not([aria-current])')).color, yer: (() => { const t = e.querySelector('a:not([aria-current]) span').getBoundingClientRect(); return [t.x - q.x, t.y - q.y - 2]; })() }; }, [zemin, w < 861 ? '.tabbar' : '.side']);
      const g = (await p.screenshot({ clip: olc.k })).toString('base64');
      const o = await p.evaluate(async ([g, yer, renk]) => { const i = new Image(); i.src = 'data:image/png;base64,' + g; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(Math.round(yer[0]), Math.round(yer[1]), 1, 1).data, L = v => { const [r, g, b] = [...v].map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, a = L(renk.match(/[\d.]+/g).slice(0, 3).map(Number)), z = L([d[0], d[1], d[2]]); document.querySelector('#zz').remove(); return [+((Math.max(a, z) + .05) / (Math.min(a, z) + .05)).toFixed(1), [...d].slice(0, 3)]; }, [g, olc.yer, olc.renk]);
      ok(`${w} ${r}: menü yazısı ${zemin} üstünde okunur (${o[0]})`, o[0] >= 4.5, o);
    }
    await ayar(); await p.screenshot({ path: `${CIK}/fc-ayar-${w}-${r}.png` }); ok(`${w} ${r}: ayarlar cam`, await p.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('.dialog'), '::before').backdropFilter))); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('#main .lcard'); await p.waitForSelector('.dialog.det2'); await p.waitForTimeout(400); ok(`${w} ${r}: ilan penceresi cam`, await p.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('.dialog'), '::before').backdropFilter))); await p.screenshot({ path: `${CIK}/fc-ilan-${w}-${r}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await yeni(); ok(`${w} ${r}: ilan formu cam`, await p.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('.dialog'), '::before').backdropFilter))); if (w < 861) { await p.setInputFiles('#ff-file', R); await p.waitForTimeout(900); const k = await p.evaluate(() => [...document.querySelectorAll('#ff button')].filter(e => e.offsetWidth < 44 || e.offsetHeight < 44).length + document.querySelector('.dlg-b').scrollWidth - document.querySelector('.dlg-b').clientWidth); ok(`${w} ${r}: telefonda taşma ve küçük düğme yok`, !k, k); await p.screenshot({ path: `${CIK}/fc-form-${w}-${r}.png` }); }
  });
  /* telefon çözünürlüğünde (3x) menünün ardından geçen yazı simgelere karışmamalı: menünün boş yerindeki en açık ve en koyu nokta birbirine yakın olmalı */
  for (const r of ['light', 'dark']) await bolum('üst üste binme ' + r, async () => {
    const c3 = await b.newContext({ storageState: await c.storageState(), viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }), q = await c3.newPage(); await q.goto(K + '/#portfoy'); await q.evaluate(r => localStorage.setItem('pm-theme', r), r); await q.reload(); await q.waitForSelector('html.pm-ready');
    await q.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'font:700 18px/1.6 system-ui;background:var(--bg);color:var(--fg-strong)'; d.textContent = 'Deniz manzaralı satılık daire '.repeat(200); document.querySelector('#main').prepend(d); scrollTo(0, 500); }); await q.waitForTimeout(500);
    for (const [s, x, w] of [['.side', 125, 45], ['.tabbar', 150, 185]]) { const y = await q.evaluate(s => { const e = document.querySelector(s).getBoundingClientRect(); return s === '.side' ? [e.y + 8, e.height - 16] : [e.bottom - 9, 5]; }, s);
      const g = (await q.screenshot()).toString('base64'), k = [12 + x, y[0], w, y[1]].map(n => Math.round(n * 3)); // kırpılmış ekran görüntüsünde Chromium bulanıklığı çizmiyor: tam ekran alınır
      const o = await q.evaluate(async ([g, k]) => { const i = new Image(); i.src = 'data:image/png;base64,' + g; await i.decode(); const c = document.createElement('canvas'); c.width = k[2]; c.height = k[3]; const x = c.getContext('2d'); x.drawImage(i, -k[0], -k[1]); const d = x.getImageData(0, 0, k[2], k[3]).data; let a = 9, z = 0; for (let j = 0; j < d.length; j += 4) { const L = [d[j], d[j + 1], d[j + 2]].map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4), l = .2126 * L[0] + .7152 * L[1] + .0722 * L[2]; a = Math.min(a, l); z = Math.max(z, l); } return +((z + .05) / (a + .05)).toFixed(2); }, [g, k]); ok(`${r} ${s}: ardındaki yazı seçilmiyor (${o})`, o < 1.3, o); }
    ok(r + ': seçili simgede tek kutu, parlak kenar arkada', await q.evaluate(() => ['.side', '.tabbar'].every(s => getComputedStyle(document.querySelector(s), '::after').zIndex === '-1')) && await q.evaluate(() => { const e = document.querySelector('.tabbar a[aria-current]'), c = getComputedStyle(e); return c.boxShadow === 'none' && c.backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(e, '::before').content === 'none'; }));
    await q.screenshot({ path: `${CIK}/fc-3x-${r}.png` }); await c3.close();
  });
  ok('tarayıcı hatası yok', !hata.length, hata);
  console.log(kalan ? kalan + ' kaldı' : 'tamam'); await b.close(); process.exit(kalan ? 1 : 0);
})();
