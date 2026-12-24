// Tasarım testi: uzun Türkçe adlarla sayfa taşması, kartından çıkan yazı, telefonda dokunma alanı ve hizalama. Yerel sunucu boş veritabanıyla çalışıyor olmalı (bkz. api.test.mjs).
const { chromium } = require('playwright');
const K = process.env.ADRES || 'http://localhost:8799', CIK = process.env.CIKTI || '.';
let kalan = 0; const ok = (a, x, e) => { if (!x) kalan++; console.log(x ? '✔' : '✘', a, x || e === undefined ? '' : JSON.stringify(e)); };
(async () => {
  const b = await chromium.launch(), hata = [];
  const c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1366, height: 900 } }); await c.route(u => !u.href.startsWith(K) && !/^(data|blob):/.test(u.protocol), r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => hata.push(e.message));
  const api = (m, u, v) => p.evaluate(async ([m, u, v]) => { const r = await fetch('/api/' + u, { method: m, headers: v ? { 'content-type': 'application/json' } : {}, body: v ? JSON.stringify(v) : undefined }); return { s: r.status, d: await r.json().catch(() => null) }; }, [m, u, v]);
  await p.goto(K); await api('POST', 'kurulum', { kod: 'yerel-kod', ad: 'Muhammed Abdurrahman Çağlayangiloğulları', eposta: 'ada@ornek.com', sifre: 'ada-sifre-12' }); await api('POST', 'auth/sign-in/email', { email: 'ada@ornek.com', password: 'ada-sifre-12' });
  const A = (await api('GET', 'oturum')).d.kisi.danismanId, uzun = 'Deniz manzaralı, ebeveyn banyolu, çift balkonlu, kapalı otoparklı lüks site içinde satılık 4+1 dubleks daire';
  const koy = async (k, id, veri) => { const r = await api('PUT', `kayit/${k}/${id}`, { veri }); if (r.s !== 200) throw new Error('koy ' + id + ' ' + r.s); }, bugun = new Date().toLocaleDateString('sv');
  await koy('listings', 'l1', { baslik: uzun, tur: 'Satılık', kategori: 'Daire', durum: 'Aktif', fiyat: 128750000, il: 'İstanbul', ilce: 'Gaziosmanpaşa', mahalle: 'Bağlarbaşı Mahallesi', oda: '4+1', net: 1100, danismanId: A, taslak: false });
  await koy('listings', 'l2', { baslik: 'Çokkatlıvemerkezikonumluişyeribloğutekparça', tur: 'Satılık', kategori: 'Dükkan', durum: 'Aktif', fiyat: 1987654321, il: 'İzmir', ilce: 'Urla', danismanId: A, taslak: false });
  await koy('clients', 'm1', { ad: 'Abdülkadir Muhammed Hacımustafaoğulları', tel: '0532 100 45 67', tip: 'Alıcı', kategori: 'Daire', ilceler: 'Gaziosmanpaşa', butceMax: 150000000, danismanId: A });
  await koy('deals', 'd1', { baslik: 'Kısa ad', asama: 'Teklif', tutar: 128750000, komisyon: 2, ilanId: 'l2', musteriId: 'm1', danismanId: A });
  await koy('tasks', 't1', { baslik: 'Gaziosmanpaşa dubleks daire için Hacımustafaoğulları ailesiyle ikinci yer gösterimi', tur: 'Gösterim', tarih: bugun, saat: '10:00', danismanId: A });
  const git = async (h, w, renk = 'light') => { await p.setViewportSize({ width: w, height: w < 861 ? 844 : 900 }); await p.evaluate(r => localStorage.setItem('pm-theme', r), renk); await p.goto(K + '/?x=' + Math.random() + '#' + h); await p.waitForSelector('html.pm-ready'); await p.waitForTimeout(300); };
  const tasma = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // seçilen öğelerden kutusunun dışına çıkanlar
  const disari = (kutu, ic) => p.evaluate(([k, i]) => [...document.querySelectorAll(k)].flatMap(x => { const r = x.getBoundingClientRect(); return [...x.querySelectorAll(i)].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).map(e => e.textContent.trim().slice(0, 40)); }), [kutu, ic]);
  const kucuk = s => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth && !e.closest('.cal-body')).map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24), Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 43 || x[2] < 43), s);
  const bolum = async (ad, f) => { try { await f(); } catch (e) { ok(ad + ' DURDU: ' + e.message.split('\n').slice(0, 3).join(' '), false); } };

  await bolum('sayfa genişliği', async () => {
    for (const [w, r] of [[360, 'dark'], [390, 'light'], [768, 'light'], [1024, 'dark'], [1366, 'light'], [1920, 'dark']]) { const t = []; for (const s of ['panel', 'portfoy', 'musteriler', 'firsatlar', 'ajanda', 'raporlar']) { await git(s, w, r); const n = await tasma(); if (n > 0) t.push([s, n]); } ok(w + ' px: hiçbir ekran yana taşmaz', !t.length, t); }
  });
  await bolum('kartlar', async () => {
    for (const w of [390, 1366]) { await git('portfoy', w); let d = await disari('.lcard', '.lc-foot .hint,.lc-foot .agent,.lc-ttl'); await git('firsatlar', w); d = d.concat(await disari('.dcard', '*')); ok(w + ' px: yazı kartından çıkmaz', !d.length, d); }
    await git('firsatlar', 390); ok('fırsat adı sola dayalı', await p.evaluate(() => { const k = document.querySelector('.dcard'), t = k.querySelector('.t'), r = document.createRange(); r.selectNodeContents(t); return Math.abs(r.getBoundingClientRect().left - k.querySelector('.amt').getBoundingClientRect().left) < 2; }));
    await git('ajanda', 390); const g = await p.evaluate(() => { const r = s => document.querySelector('.task ' + s).getBoundingClientRect(), t = r('.t'), a = r('.av-slot'); return [t.bottom, a.top, t.width]; }); ok('ajandada başlık ile danışman çakışmaz', g[0] <= g[1] + 1 && g[2] > 180, g);
  });
  await bolum('dokunma alanı', async () => {
    for (const s of ['panel', 'portfoy', 'firsatlar', 'ajanda']) { await git(s, 390); const k = await kucuk('#main .btn,.side .side-ofis,#main .seg button'); ok(s + ': telefonda düğmeler en az 44 px', !k.length, k); }
  });
  await bolum('pencereler', async () => {
    for (const w of [390, 1366]) for (const [s, id] of [['portfoy', 'l1'], ['musteriler', 'm1'], ['firsatlar', 'd1']]) {
      await git(s, w); await p.evaluate(i => document.querySelector(`#main [data-act="det"][data-id="${i}"]`).click(), id); await p.waitForTimeout(250);
      const d = await disari('#modal .d-box,#modal .kv,#modal .dlg-b', '.agent,.btn,.chip'), n = await p.evaluate(() => { const x = document.querySelector('#modal .dlg-b'); return x.scrollWidth - x.clientWidth; }), k = w < 861 ? await kucuk('#modal .btn') : [];
      ok(`${s} penceresi ${w} px: taşma ve küçük düğme yok`, !d.length && n <= 0 && !k.length, [d, n, k]); if (s === 'firsatlar') await p.screenshot({ path: `${CIK}/ts-${s}-${w}.png` });
    }
  });
  ok('tarayıcı hatası yok', !hata.length, hata);
  console.log(kalan ? kalan + ' kaldı' : 'tamam'); await b.close(); process.exit(kalan ? 1 : 0);
})();
