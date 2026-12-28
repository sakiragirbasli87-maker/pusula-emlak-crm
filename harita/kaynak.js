// Pusula haritası: yalnızca harita açılınca yüklenir (index.html → haritaYukle). `npm run harita` ile uygulama/harita.js üretilir.
import L from 'leaflet';
import STIL from 'leaflet/dist/leaflet.css';
import { leafletLayer, LineSymbolizer, PolygonSymbolizer, CenteredTextSymbolizer, CircleSymbolizer, GroupSymbolizer, OffsetTextSymbolizer, LineLabelSymbolizer, exp } from 'protomaps-leaflet';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import YERLER from './yerler.json';

const KARE = '/api/harita/{z}/{x}/{y}?s=3'; // harita dosyası değişince s artar (tarayıcı kareleri bir ay saklar)
const YAZI = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
const RENK = {
  light: { zemin: '#F1F3F6', yesil: '#D9EBD3', kurum: '#E7E4F2', sanayi: '#E9E7E3', su: '#B5D3EC', bina: '#DCE1E9', binaK: '#C6CEDA', kenar: '#CBD3DF', yol: '#FFFFFF', ana: '#FBE2A2', ray: '#A9B4C4', ad: '#1B2A41', adK: '#4E5D73', suAd: '#2F6C9E', nokta: '#5F4B8B', kamu: '#5F4B8B', saglik: '#B3261E', yeme: '#9A4B00', alis: '#1F5FA8', site: '#256B45' },
  dark: { zemin: '#141F33', yesil: '#1C3532', kurum: '#262B47', sanayi: '#222B3B', su: '#173A5E', bina: '#22304A', binaK: '#2E3E5C', kenar: '#0E1727', yol: '#3A4A67', ana: '#6B5F3C', ray: '#50607C', ad: '#E8EDF5', adK: '#B4C0D2', suAd: '#8DBBE3', nokta: '#C3B4EA', kamu: '#C3B4EA', saglik: '#FFB1AA', yeme: '#F5BE82', alis: '#9CC7F5', site: '#93D6AE' },
};
const k = (...x) => (z, f) => x.includes(f.props.k);
const w = (...d) => exp(1.55, d);
function katman(koyu) {
  const r = RENK[koyu ? 'dark' : 'light'], alan = (tur, renk) => ({ dataLayer: 'zemin', symbolizer: new PolygonSymbolizer({ fill: renk }), filter: k(tur) });
  const yol = (tur, minzoom, g, renk) => [
    { dataLayer: 'yol', minzoom, filter: k(...tur), symbolizer: new LineSymbolizer({ color: r.kenar, width: z => w(...g)(z) + (z > 13 ? 2 : 1), lineCap: 'round', lineJoin: 'round' }) },
    { dataLayer: 'yol', minzoom, filter: k(...tur), symbolizer: new LineSymbolizer({ color: renk, width: w(...g), lineCap: 'round', lineJoin: 'round' }) }];
  const Y = [[[6], 14, [[14, .8], [19, 12]], r.yol], [[5], 13, [[13, .8], [16, 5], [19, 18]], r.yol], [[4], 11, [[11, .8], [16, 8], [19, 24]], r.yol], [[2, 3], 8, [[8, .8], [13, 3], [16, 10], [19, 28]], r.ana], [[1], 6, [[6, 1], [13, 4], [16, 12], [19, 30]], r.ana]].map(y => yol(...y));
  const ad = (tur, minzoom, font, fill, kosul) => ({ dataLayer: 'ad', minzoom, filter: k(...tur), symbolizer: new CenteredTextSymbolizer({ labelProps: ['ad'], font, fill, stroke: r.zemin, width: 3, lineHeight: 1.2 }), ...kosul });
  return leafletLayer({
    url: KARE, maxDataZoom: 14, backgroundColor: r.zemin, noWrap: true, maxZoom: 19, lang: 'tr', attribution: '',
    paintRules: [
      alan('sanayi', r.sanayi), alan('kurum', r.kurum), alan('yesil', r.yesil), alan('su', r.su),
      { dataLayer: 'zemin', filter: k('dere'), symbolizer: new LineSymbolizer({ color: r.su, width: w([10, .6], [16, 4]) }) },
      { dataLayer: 'bina', minzoom: 15, symbolizer: new PolygonSymbolizer({ fill: r.bina, stroke: r.binaK, width: .7 }) },
      { dataLayer: 'yol', minzoom: 15, filter: k(7), symbolizer: new LineSymbolizer({ color: r.ray, width: 1, dash: [3, 3] }) },
      // önce bütün kenarlar, sonra bütün yollar: kavşaklarda çizgi kalmaz
      ...Y.map(y => y[0]), ...Y.map(y => y[1]),
      { dataLayer: 'yol', minzoom: 11, filter: k(8), symbolizer: new LineSymbolizer({ color: r.ray, width: 1.6, dash: [6, 4] }) },
    ],
    labelRules: [
      ad(['sehir'], 5, `700 17px ${YAZI}`, r.ad, { maxzoom: 14 }), ad(['ilce'], 9, `700 15px ${YAZI}`, r.ad, { maxzoom: 14 }),
      ad(['mah'], 14, `600 13px ${YAZI}`, r.ad), ad(['koy'], 12, `600 12px ${YAZI}`, r.adK),
      { dataLayer: 'yol', minzoom: 15, filter: (z, f) => !!f.props.ad, symbolizer: new LineLabelSymbolizer({ labelProps: ['ad'], font: `500 12px ${YAZI}`, fill: r.adK, stroke: r.zemin, width: 3 }) },
      ad(['okul', 'hastane', 'cami', 'resmi', 'durak', 'park'], 16, `500 11px ${YAZI}`, r.nokta),
      // Akhisar'ın iş yerleri ve tesisleri (harita/isyeri.py): z = adın görünmeye başladığı yakınlık; yer yoksa önemli olan kalır
      ...['kamu', 'saglik', 'site', 'yeme', 'alis'].map(t => ({
        dataLayer: 'yer', minzoom: 15, filter: (z, f) => f.props.k === t && z >= f.props.z, sort: (a, b) => a.z - b.z,
        symbolizer: new GroupSymbolizer([new CircleSymbolizer({ radius: 3, fill: r[t], stroke: r.zemin, width: 1.5 }),
          new OffsetTextSymbolizer({ labelProps: ['ad'], font: `500 11px ${YAZI}`, fill: r[t], stroke: r.zemin, width: 3, lineHeight: 1.2, maxLineChars: 18, offsetX: 6, offsetY: 4 })]),
      })),
    ],
  });
}

const stil = document.createElement('style');
stil.textContent = STIL.replace(/url\([^)]*\)/g, 'none') + `
.leaflet-container{font:inherit;background:var(--bg)}.leaflet-container a{color:var(--accent)}
.leaflet-touch .leaflet-bar,.leaflet-bar{border:1px solid var(--line);border-radius:12px;overflow:hidden;box-shadow:none}
.leaflet-container .leaflet-bar a,.leaflet-touch .leaflet-bar a{width:44px;height:44px;line-height:42px;font-size:22px;background:var(--hrt-k);color:var(--fg-strong);border-color:var(--line)}
.leaflet-container .leaflet-bar a.leaflet-disabled{color:var(--muted);background:var(--hrt-k)}
.leaflet-container .leaflet-control-attribution{background:var(--hrt-k);color:var(--muted);font-size:11px;padding:2px 8px;border-radius:8px 0 0 0}
.leaflet-container :focus-visible{outline:3px solid var(--accent);outline-offset:1px}`;
document.head.append(stil);

export const SINIR = [[38.1, 26.9], [39.4, 29.2]];
const MERKEZ = [38.9185, 27.8375];
const kucuk = s => String(s || '').toLocaleLowerCase('tr').replace(/\s+(mahallesi|mah\.?|mh\.?|köyü)$/, '').trim();
/** Formdaki il/ilçe/mahalle adının haritadaki yeri; bulunamazsa null. Yalnızca haritayı oraya kaydırır, iğne koymaz. */
export function yerBul({ ilce, mahalle }) {
  const i = kucuk(ilce), m = kucuk(mahalle), c = YERLER.find(y => y[3] === 1 && kucuk(y[0]) === i);
  if (!c) return null;
  const uz = y => Math.hypot(y[1] - c[1], (y[2] - c[2]) * .78);
  const b = m && YERLER.filter(y => y[3] > 1 && kucuk(y[0]) === m && uz(y) < .25).sort((a, b) => uz(a) - uz(b))[0];
  return b ? { yer: [b[1], b[2]], yakin: 15, ad: b[0] } : { yer: [c[1], c[2]], yakin: 14, ad: c[0] };
}
/**
 * İğnenin yeri yazıyla: "227. Sokak, Paşa Mahallesi, Akhisar". Kendi haritamızdaki sınırlardan bulunur, dışarıya istek gitmez.
 * Sokak yalnızca en yakın yolun adı biliniyorsa yazılır; adsız sokağın yerine yakındaki başka sokak yazılmaz.
 */
export async function yerAdi([e, b]) {
  const N = 2 ** 14, s = Math.sin(e * Math.PI / 180), X = (b + 180) / 360 * N, Y = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N, x = Math.floor(X), y = Math.floor(Y);
  const r = await fetch(KARE.replace('{z}', 14).replace('{x}', x).replace('{y}', y));
  if (!r.ok) throw new Error('harita ' + r.status);
  const t = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer()))), px = (X - x) * 4096, py = (Y - y) * 4096, metre = 40075016.686 * Math.cos(e * Math.PI / 180) / N / 4096;
  const ogeler = function* (ad) { const l = t.layers[ad]; for (let i = 0; l && i < l.length; i++) yield l.feature(i); };
  const icinde = g => { let c = false; for (const h of g) for (let i = 0, j = h.length - 1; i < h.length; j = i++) if ((h[i].y > py) !== (h[j].y > py) && px < (h[j].x - h[i].x) * (py - h[i].y) / (h[j].y - h[i].y) + h[i].x) c = !c; return c; };
  const S = {};
  for (const f of ogeler('sinir')) if (!S[f.properties.k] && icinde(f.loadGeometry())) S[f.properties.k] = f.properties.ad;
  let sokak = '', en = 50 / metre;
  for (const f of ogeler('yol')) {
    if (f.properties.k > 6) continue;
    for (const h of f.loadGeometry()) for (let i = 1; i < h.length; i++) {
      const dx = h[i].x - h[i - 1].x, dy = h[i].y - h[i - 1].y, o = Math.max(0, Math.min(1, ((px - h[i - 1].x) * dx + (py - h[i - 1].y) * dy) / (dx * dx + dy * dy || 1)));
      const u = Math.hypot(px - h[i - 1].x - o * dx, py - h[i - 1].y - o * dy);
      if (u < en) { en = u; sokak = f.properties.ad || ''; }
    }
  }
  if (!S.mah) { // köylerin sınırı yok: 1,5 km içindeki en yakın köyün adı
    let u0 = 1500 / metre;
    for (const f of ogeler('ad')) if (f.properties.k === 'koy') { const p = f.loadGeometry()[0][0], u = Math.hypot(p.x - px, p.y - py); if (u < u0) { u0 = u; S.mah = f.properties.ad + ' yakını'; } }
  }
  return [sokak, S.mah, S.ilce].filter(Boolean).join(', ');
}
/** el içine harita kurar. İlan verisi bilmez; iğneleri index.html verir. */
export function kur(el, { ad, teker = true } = {}) {
  const map = L.map(el, { center: MERKEZ, zoom: 14, minZoom: 8, maxZoom: 19, maxBounds: L.latLngBounds(SINIR).pad(.1), zoomControl: false, scrollWheelZoom: teker, attributionControl: false });
  el.setAttribute('aria-label', ad); el.setAttribute('role', 'region');
  L.control.zoom({ position: 'topright', zoomInTitle: 'Yakınlaş', zoomOutTitle: 'Uzaklaş' }).addTo(map);
  L.control.attribution({ prefix: false }).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps</a>').addTo(map);
  if (!teker) map.on('click', () => map.scrollWheelZoom.enable());
  let zemin;
  const boya = () => { const y = katman(document.documentElement.getAttribute('data-theme') === 'dark'); y.addTo(map); if (zemin) zemin.remove(); zemin = y; };
  boya();
  const tema = new MutationObserver(boya); tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const boyut = new ResizeObserver(() => map.invalidateSize({ pan: false })); boyut.observe(el);
  return { map, L, kapat() { tema.disconnect(); boyut.disconnect(); map.remove(); } };
}
