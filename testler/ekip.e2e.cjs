// İki kullanıcıyla tarayıcı testi. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium, devices } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.', FOTO = process.env.FOTO;
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const ac = async o => { const c = await b.newContext(o); const p = await c.newPage(); p.setDefaultTimeout(7000); p.on('pageerror', e => hata.push(e.message)); return p; };
  const kapat = p => p.evaluate(() => { const m = document.querySelector('#modal'); if (m.open) m.close(); });
  const y = await ac({ viewport: { width: 1366, height: 900 } });
  await y.goto(K + '/?kurulum=yerel-kod'); await y.waitForSelector('#kp-ad');
  await y.screenshot({ path: CIK + '/1-kurulum.png' });
  await y.fill('#kp-ad', 'Ayşe Yılmaz'); await y.fill('#kp-ep', 'ayse@ornek.com'); await y.fill('#kp-s', 'ayse-sifre-1'); await y.fill('#kp-s2', 'ayse-sifre-1'); await y.click('#kapi button[type=submit]');
  await y.waitForSelector('#hesabim:not([hidden])'); await y.waitForTimeout(800);
  ok('kurulum sonrası giriş', !(await y.$('#kapi'))); ok('kod adresten silindi', !y.url().includes('kurulum'));
  ok('eşitleme durumu', /eşitlendi/.test(await y.textContent('#sync')), await y.textContent('#sync'));
  await kapat(y);
  const ekip = async () => { await y.click('.side [data-act="ofis"]'); await y.click('[data-act="set-tab"][data-v="ekip"]'); await y.click('#modal [data-act="ekip"]'); await y.waitForSelector('#ek-list .ek-giris'); };
  await ekip(); await y.click('[data-act="ek-add"]'); await y.fill('#ek-1-ad', 'Burak Demir'); await y.selectOption('#ek-1-rol', 'Danışman'); await y.click('[data-act="ek-save"]'); await y.waitForTimeout(700); await kapat(y);
  await y.reload(); await y.waitForSelector('#hesabim:not([hidden])'); await y.waitForTimeout(600); await kapat(y);
  await ekip(); await y.waitForSelector('#hs-ep-1'); await y.fill('#hs-ep-1', 'burak@ornek.com'); await y.click('[data-act="hs-ac"]'); await y.waitForSelector('.hs-y code');
  const gecici = await y.textContent('.hs-y code'); await y.screenshot({ path: CIK + '/2-ekip.png' }); ok('geçici şifre', gecici.length === 14); await kapat(y);
  const d = await ac({ ...devices['iPhone 13'], colorScheme: 'dark' });
  await d.goto(K); await d.waitForSelector('#kp-ep'); await d.screenshot({ path: CIK + '/3-giris.png' });
  await d.fill('#kp-ep', 'burak@ornek.com'); await d.fill('#kp-s', 'yanlis-sifre'); await d.click('#kapi button[type=submit]'); await d.waitForFunction(() => document.querySelector('#kp-h').textContent); ok('yanlış şifre iletisi', /yanlış/.test(await d.textContent('#kp-h')));
  await d.fill('#kp-s', gecici); await d.click('#kapi button[type=submit]'); await d.waitForSelector('#kp-eski');
  await d.fill('#kp-eski', gecici); await d.fill('#kp-s', 'burak-sifre-1'); await d.fill('#kp-s2', 'burak-sifre-1'); await d.click('#kapi button[type=submit]');
  await d.waitForSelector('#hesabim:not([hidden])'); await d.waitForTimeout(800); await d.screenshot({ path: CIK + '/4-telefon.png' });
  ok('danışman yönetici değil', await d.evaluate(() => document.documentElement.classList.contains('not-admin'))); ok('kim olduğunuz sorulmaz', !(await d.evaluate(() => document.querySelector('#modal').open)));
  ok('telefonda taşma yok', await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // yönetici ilan ekler, yayınlar; danışman görür
  await y.evaluate(() => { location.hash = 'taslak'; }); await y.click('[data-act="new"][data-col="listings"]'); await y.fill('#fld-baslik', 'Akhisar 2+1'); await y.fill('#fld-fiyat', '2500000'); await y.fill('#fld-il', 'Manisa'); await y.fill('#fld-ilce', 'Akhisar'); await y.click('#modal .dlg-f .btn.pri'); await y.waitForTimeout(700); await kapat(y);
  await y.click('[data-act="dr-pub"]'); await y.waitForTimeout(600);
  await d.evaluate(() => { location.hash = 'portfoy'; }); await d.click('[data-act="mine"][data-v="0"]');
  const t0 = Date.now(); await d.waitForFunction(() => /Akhisar 2\+1/.test(document.querySelector('#main').textContent), null, { timeout: 13000 }).catch(() => {});
  ok('diğer kişide görünür (' + ((Date.now() - t0) / 1000).toFixed(1) + ' sn)', await d.evaluate(() => /Akhisar 2\+1/.test(document.querySelector('#main').textContent)));
  // aynı müşteriyi iki kişi düzenler
  await d.evaluate(() => { location.hash = 'musteriler'; }); await d.click('[data-act="new"][data-col="clients"]'); await d.fill('#fld-ad', 'Mehmet Kaya'); await d.click('#modal .dlg-f .btn.pri'); await d.waitForTimeout(700); await kapat(d);
  await y.evaluate(() => { location.hash = 'musteriler'; }); await y.waitForFunction(() => /Mehmet Kaya/.test(document.querySelector('#main').textContent), null, { timeout: 13000 });
  const form = async p => { await p.evaluate(() => document.querySelector('#main [data-act="det"][data-col="clients"]').click()); await p.waitForTimeout(300); await p.evaluate(() => [...document.querySelectorAll('#modal button')].find(x => x.textContent.trim() === 'Düzenle').click()); await p.waitForSelector('#fld-ad'); };
  await form(y); await form(d); await y.fill('#fld-ad', 'Mehmet Kaya A'); await y.click('#modal .dlg-f .btn.pri'); await y.waitForTimeout(700); await kapat(y);
  await d.fill('#fld-ad', 'Mehmet Kaya B'); await d.click('#modal .dlg-f .btn.pri'); await d.waitForTimeout(900);
  ok('çakışma uyarısı', /başka biri değiştirdi/.test(await d.textContent('#toast')), await d.textContent('#toast')); ok('yazdığı kaybolmaz', await d.inputValue('#fld-ad') === 'Mehmet Kaya B');
  await d.click('#modal .dlg-f .btn.pri'); await d.waitForTimeout(900); await kapat(d); ok('ikinci kayıt geçerli', await d.evaluate(() => /Mehmet Kaya B/.test(document.querySelector('#main').textContent)));
  // danışman başkasının ilanını değiştiremez
  await d.evaluate(() => { location.hash = 'portfoy'; }); await d.waitForTimeout(300); await d.evaluate(() => document.querySelector('.lcard').click()); await d.waitForTimeout(400); ok('başkasının ilanında Düzenle yok', await d.evaluate(() => ![...document.querySelectorAll('#modal button')].some(x => x.textContent.trim() === 'Düzenle') && /sorumluluğunda/.test(document.querySelector('#modal').textContent))); await kapat(d);
  // müşteri gizliliği
  const ekle = async (p, ad, sor) => { await p.evaluate(() => { location.hash = 'musteriler'; }); await p.click('[data-act="new"][data-col="clients"]'); await p.fill('#fld-ad', ad); if (sor) await p.selectOption('#fld-danismanId', { label: sor }); await p.click('#modal .dlg-f .btn.pri'); await p.waitForTimeout(700); await kapat(p); };
  const gorur = (p, ad) => p.evaluate(a => document.querySelector('#main').textContent.includes(a), ad);
  await ekle(y, 'Yönetici Müşterisi', 'Ayşe Yılmaz'); await d.evaluate(() => { location.hash = 'musteriler'; }); await d.waitForTimeout(10500);
  ok('kapsam düğmesi ortakları söyler', /Ortaklar dahil/.test(await d.textContent('#main'))); await d.click('[data-act="mine"][data-v="0"]'); ok('danışman yöneticinin müşterisini görmez', !await gorur(d, 'Yönetici Müşterisi') && await gorur(d, 'Mehmet Kaya B')); ok('yönetici ikisini de görür', await gorur(y, 'Yönetici Müşterisi') && await gorur(y, 'Mehmet Kaya B'));
  await ekle(d, 'Verilen Müşteri', 'Ayşe Yılmaz'); ok('başkasına verilen müşteri listeden çıkar', !await gorur(d, 'Verilen Müşteri')); await d.evaluate(() => { location.hash = 'raporlar'; }); await d.waitForTimeout(400); await d.screenshot({ path: CIK + '/g-rapor.png', fullPage: true }); ok('raporda yalnızca kendi satırı', !await d.evaluate(() => /Ayşe Yılmaz/.test(document.querySelector('#main').textContent)));
  await d.evaluate(() => { location.hash = 'musteriler'; }); await d.waitForTimeout(300); await d.screenshot({ path: CIK + '/g-musteri.png' });
  if (FOTO) {
    await y.evaluate(() => { location.hash = 'portfoy'; }); await y.waitForTimeout(300); await y.evaluate(() => document.querySelector('.lcard').click()); await y.waitForTimeout(400);
    const g = await y.$('#modal input[type=file][accept*="image"]');
    if (g) { await g.setInputFiles(FOTO); await y.waitForTimeout(1500); ok('fotoğraf sunucuda', await y.evaluate(() => { const i = document.querySelector('#modal .gx-slide img'); return !!i && i.src.includes('/api/dosya/') && i.naturalWidth === 500; })); } else console.log('– fotoğraf alanı yok (R2 bağlı değil)');
    await kapat(y);
  }
  await y.evaluate(() => { location.hash = 'portfoy'; }); await y.reload(); await y.waitForSelector('#hesabim:not([hidden])'); await y.waitForTimeout(700); ok('yenileyince oturum ve veri duruyor', await y.evaluate(() => /Akhisar 2\+1/.test(document.querySelector('#main').textContent)));
  await d.click('#hesabim'); await d.waitForSelector('#hs-f'); ok('danışmanda kurtarma kodu bölümü yok', !(await d.$('#hs-k'))); await kapat(d);
  await y.click('#hesabim'); await y.waitForFunction(() => /Henüz kodunuz yok/.test(document.querySelector('#hs-kd').textContent)); await y.fill('#hs-ks', 'ayse-sifre-1'); await y.screenshot({ path: CIK + '/k-hesap.png' }); await y.click('#hs-k button[type=submit]'); await y.waitForSelector('#hs-kod'); const kod = await y.textContent('#hs-kod'); await y.screenshot({ path: CIK + '/k-kod.png' });
  for (const yol of ['.dlg-h [data-act="close"]', '.dlg-f [data-act="close"]', 'Escape']) { await y.fill('#hs-e', 'tarayici-doldurdu'); if (yol === 'Escape') await y.keyboard.press(yol); else await y.click('#modal ' + yol); await y.waitForTimeout(300); ok('Hesabım sormadan kapanır: ' + yol, await y.evaluate(() => !document.querySelector('#modal').open)); await y.click('#hesabim'); await y.waitForSelector('#hs-f'); await y.waitForTimeout(200); }
  await y.click('[data-act="cikis"]'); await y.waitForSelector('#kp-ep'); ok('çıkış', true);
  await y.setViewportSize({ width: 390, height: 844 }); await y.fill('#kp-ep', 'ayse@ornek.com'); await y.screenshot({ path: CIK + '/k-giris.png' }); await y.click('#kp-gec'); await y.waitForSelector('#kp-kk'); ok('e-posta taşınır', await y.inputValue('#kp-ep') === 'ayse@ornek.com');
  await y.fill('#kp-kk', 'yanlis'); await y.fill('#kp-s', 'ayse-sifre-2'); await y.fill('#kp-s2', 'ayse-sifre-2'); await y.click('#kapi button[type=submit]'); await y.waitForFunction(() => /kurtarma kodu yanlış/.test(document.querySelector('#kp-h').textContent)); ok('yanlış kod iletisi', true); await y.screenshot({ path: CIK + '/k-kurtar.png' });
  await y.fill('#kp-kk', kod); await y.click('#kapi button[type=submit]'); await y.waitForSelector('#hesabim:not([hidden])'); await y.waitForFunction(() => /Şifreniz yenilendi/.test(document.querySelector('#toast').textContent)); await y.waitForTimeout(300); ok('kodla yenileyip girer', true); await y.screenshot({ path: CIK + '/k-son.png' });
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); process.exit(kalan ? 1 : 0);
})().catch(e => { console.log('✘ DURDU', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
