/* Pusula'nın telefona yüklenebilmesi için. Hiçbir sayfayı ve kaydı saklamaz: her açılışta sitedeki son sürüm gelir.
   Yalnızca bağlantı yokken tarayıcının hata sayfası yerine kısa bir açıklama gösterir. */
const YOK = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pusula</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;box-sizing:border-box;background:#13233D;color:#F3F6FB;font:16px/1.5 system-ui,sans-serif}h1{font-size:1.3rem;margin:0 0 8px}p{margin:0 0 20px}a{display:inline-block;padding:12px 24px;border-radius:999px;background:#E9B53C;color:#13233D;font-weight:700;text-decoration:none}</style>
<main><h1>İnternet bağlantısı yok</h1><p>Kayıtlarınız güvende. Bağlantı gelince yeniden deneyin.</p><a href="">Yeniden dene</a></main></html>`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(YOK, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } })));
});

/* Telefona hatırlatma: site kapalıyken de sunucudan gelen bildirimi gösterir (sunucu/bildirim.js) */
self.addEventListener('push', e => {
  let v = {}; try { v = e.data.json(); } catch (x) { /* boş bildirim */ }
  e.waitUntil(self.registration.showNotification(v.b || 'Pusula', { body: v.m || '', tag: v.e || 'pusula', renotify: true, lang: 'tr', icon: '/simge-192.png', badge: '/simge-rozet-96.png', data: { gorev: v.g || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const gorev = e.notification.data.gorev;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => new URL(x.url).pathname === '/');
    if (!c) return self.clients.openWindow('/' + (gorev ? '?gorev=' + encodeURIComponent(gorev) : '') + '#ajanda');
    c.postMessage({ bildirim: 1, gorev });
    return c.focus();
  }));
});
