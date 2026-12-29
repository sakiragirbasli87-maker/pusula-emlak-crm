// Tanıtım sitesi (site/): taşma, görseller, menü, aylık/yıllık fiyat, form. Sunucu gerekmez: node testler/site.e2e.cjs
const { chromium } = require('playwright'), path = require('path');
const U = 'file://' + path.resolve(__dirname, '../site/index.html'), CIK = process.env.CIKTI;
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  await Promise.all([360, 390, 768, 900, 1366, 1920].flatMap(w => ['light', 'dark'].map(async renk => {
    const c = await b.newContext({ locale: 'tr-TR', colorScheme: renk, reducedMotion: 'reduce', viewport: { width: w, height: 850 } }), p = await c.newPage(); p.on('pageerror', e => hata.push(e.message)); await p.goto(U);
    const t = await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); }
      const W = document.documentElement.clientWidth; return { tasan: [...document.querySelectorAll('h1,h2,h3,p,a,button,td,th,input,select,.tutar')].filter(e => e.getClientRects().length && !e.closest('.atla') && (e.getBoundingClientRect().right > W + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(e => e.tagName + ':' + e.textContent.slice(0, 30)),
        kayar: document.scrollingElement.scrollWidth > W, resim: [...document.images].filter(i => !i.naturalWidth).map(i => i.src) }; });
    ok(`${w} ${renk}: taşma yok, görseller açılıyor`, !t.tasan.length && !t.kayar && !t.resim.length, t);
    if (CIK) await p.screenshot({ path: `${CIK}/site-${w}-${renk}.png`, fullPage: true });
    if (renk === 'light' && w === 390) {
      await p.click('.ac'); ok('telefonda menü açılır', await p.locator('#menu').isVisible()); if (CIK) await p.screenshot({ path: `${CIK}/site-menu.png` });
      await p.click('#menu a[href="#fiyatlar"]'); ok('seçince menü kapanır', !await p.locator('#menu').isVisible());
      const k = await p.evaluate(() => [...document.querySelectorAll('a.btn,button,.donem label,summary,.al')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).length); ok('dokunma alanı en az 44', !k, k);
    }
    if (renk === 'light' && w === 1366) {
      const f = () => p.locator('.tutar').allInnerTexts();
      ok('aylık fiyatlar', (await f()).join() === '₺990 / ay,₺2.490 / ay,₺5.990 / ay', await f());
      await p.getByLabel(/Yıllık/).check(); ok('yıllık fiyatlar', (await f()).join() === '₺825 / ay,₺2.075 / ay,₺4.992 / ay', await f());
      ok('yıllık toplam ve fark', /₺24\.900 tek ödeme\. ₺4\.980 daha az/.test(await p.locator('.one .fat').innerText()));
      ok('fiyatların temsili olduğu yazar', await p.getByText(/temsilidir/).isVisible());
      await p.click('[data-paket=Kurumsal]'); ok('paket forma geçer', await p.inputValue('#f-pk') === 'Kurumsal');
      await p.click('#form .btn'); await p.waitForTimeout(150); ok('boş form gönderilmez, hata yazar', await p.locator('#e-ad').isVisible() && await p.locator('#sonuc').innerText() === '' && await p.getAttribute('#f-ad', 'aria-describedby') === 'e-ad');
      await p.fill('#f-ad', 'Deneme'); await p.fill('#f-ep', 'a@ornek.com'); await p.click('#form .btn'); ok('gönderilmediğini söyler', /gönderilmedi/.test(await p.locator('#sonuc').innerText()));
    }
    await c.close();
  })));
  ok('sayfa hatası yok', !hata.length, hata); await b.close(); console.log(kalan ? kalan + ' hata' : 'Hepsi geçti'); process.exit(kalan ? 1 : 0);
})();
