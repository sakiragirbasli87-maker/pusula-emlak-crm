// Tanıtım sitesini sunar. Dosyalar koda gömülüdür (PROJE_NOTLARI.md 4a: ayrı dosya yüklemesi bulut oturumunda çalışmıyor).
import sayfa from './index.html';
import portfoy from './gorsel/portfoy.webp';
import portfoyK from './gorsel/portfoy-k.webp';
import panel from './gorsel/telefon-panel.webp';
import ajanda from './gorsel/telefon-ajanda.webp';
import satis from './gorsel/satis.webp';
import rapor from './gorsel/rapor.webp';
import ilan from './gorsel/ilan.webp';
const G = { portfoy, 'portfoy-k': portfoyK, 'telefon-panel': panel, 'telefon-ajanda': ajanda, satis, rapor, ilan };
const ORTAK = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY', 'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'self' mailto:; frame-ancestors 'none'" };
export default {
  fetch(req) {
    const u = new URL(req.url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Desteklenmeyen istek', { status: 405, headers: { ...ORTAK, allow: 'GET, HEAD' } });
    const ver = (govde, tur, sure, status = 200) => new Response(req.method === 'HEAD' ? null : govde, { status, headers: { ...ORTAK, 'content-type': tur, 'cache-control': sure } });
    if (u.pathname === '/') return ver(sayfa, 'text/html; charset=utf-8', 'no-cache');
    const m = u.pathname.match(/^\/gorsel\/([\w-]+)\.webp$/);
    if (m && Object.hasOwn(G, m[1])) return ver(G[m[1]], 'image/webp', 'public, max-age=86400');
    return ver('Sayfa bulunamadı', 'text/plain; charset=utf-8', 'no-store', 404);
  }
};
