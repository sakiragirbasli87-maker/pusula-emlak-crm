// Uygulama olarak yükleme: tarayıcının kendi denetimi, simgeler, bağlantı yokken açılış, Hesabım'daki adımlar. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [], c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1366, height: 900 } }), p = await c.newPage(); p.on('pageerror', e => hata.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /manifest|worker|policy/i.test(m.text())) hata.push(m.text()); });
  await p.goto(K); await p.evaluate(() => navigator.serviceWorker.ready); const cdp = await c.newCDPSession(p);
  const m = await cdp.send('Page.getAppManifest'); ok('tanım dosyası hatasız', m.data && !m.errors.length, m.errors);
  const e = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(x => x.errorId !== 'in-incognito'); ok('tarayıcı yüklenebilir diyor', !e.length, e);
  const s = await p.evaluate(async () => { const o = []; for (const i of JSON.parse(await (await fetch('manifest.webmanifest')).text()).icons.concat({ src: document.querySelector('[rel=apple-touch-icon]').getAttribute('href'), sizes: '180x180' })) { const m = await createImageBitmap(await (await fetch(i.src)).blob()); if (m.width + 'x' + m.height !== i.sizes) o.push(i.src); } return o; }); ok('simgeler doğru boyutta', !s.length, s);
  const f = (r, y, v) => p.evaluate(async ([r, y, v]) => (await fetch('/api/' + y, { method: r, headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) })).status, [r, y, v]);
  await f('POST', 'kurulum', { kod: 'yerel-kod', ad: 'Ada Kurucu', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); await f('POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  await p.goto(K + '/?x=1'); await p.waitForSelector('html.pm-ready');
  ok('hiçbir şey saklanmaz', await p.evaluate(async () => !(await caches.keys()).length));
  await c.setOffline(true); await p.goto(K + '/?x=2').catch(() => {}); ok('bağlantı yokken açıklama', /İnternet bağlantısı yok/.test(await p.textContent('body'))); await c.setOffline(false); await p.click('a'); await p.waitForSelector('html.pm-ready'); ok('bağlantı gelince açılır', true);
  const durum = await c.storageState();
  for (const [ad, ua, w, ara] of [['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1', 390, /Ana Ekrana Ekle/], ['android', 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', 390, /üç noktaya/], ['bilgisayar', undefined, 1366, /adres çubuğunun/]]) {
    const c2 = await b.newContext({ storageState: durum, userAgent: ua, viewport: { width: w, height: 844 } }), q = await c2.newPage(); q.on('pageerror', e => hata.push(e.message)); await q.goto(K); await q.waitForSelector('html.pm-ready'); await q.waitForTimeout(400); await q.evaluate(() => { window.YUKLE = null; document.querySelector('#hesabim').click(); }); await q.waitForSelector('#hs-yukle');
    ok(ad + ': doğru adımlar', ara.test(await q.textContent('#hs-yukle'))); await q.evaluate(() => document.querySelector('#hs-yukle').scrollIntoView({ block: 'center' })); await q.screenshot({ path: `${CIK}/yk-${ad}.png` });
    if (ad === 'android') { await q.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.SORDU = 1; }; dispatchEvent(e); }); await q.click('[data-act="hs-yukle"]'); ok('düğme yükleme sorusunu açar', await q.evaluate(() => window.SORDU === 1)); await q.evaluate(() => dispatchEvent(new Event('appinstalled'))); ok('yüklenince bölüm kalkar', !await q.locator('#hs-yukle').count()); }
    await c2.close();
  }
  ok('tarayıcı hatası yok', !hata.length, hata); console.log(kalan ? kalan + ' kaldı' : 'tamam'); await b.close(); process.exit(kalan ? 1 : 0);
})();
