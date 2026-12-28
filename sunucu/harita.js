// Harita: kareler kendi depomuzdaki tek dosyadan (R2, PMTiles) okunur; dışarıya istek gitmez. Dosyayı harita/uret.sh üretir.
import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

const DOSYA = 'harita/2026-12c.pmtiles';
// PMTiles 98. bayt: karelerin sıkıştırması. 1 (yok) yazılınca kitaplık kareyi açmaz; sıkıştırılmış hâliyle tarayıcıya geçer.
class Depo {
  constructor(env) { this.env = env; }
  getKey() { return DOSYA; }
  async getBytes(offset, length) {
    const o = await this.env.DOSYALAR.get(DOSYA, { range: { offset, length } });
    if (!o) throw new Error('harita_yok');
    const data = await o.arrayBuffer();
    if (!offset) new Uint8Array(data)[98] = 1;
    return { data };
  }
}
let okuyucu;
async function kare(env, z, x, y) {
  if (!env.DOSYALAR) return null;
  okuyucu ||= new PMTiles(new Depo(env));
  okuyucu.source.env = env;
  try { return (await okuyucu.getZxy(z, x, y))?.data || new ArrayBuffer(0); }
  catch (e) { okuyucu = null; if (e.message === 'harita_yok') return null; throw e; }
}
export async function kareYanit(env, z, x, y) {
  if (z > 14 || x >= 2 ** z || y >= 2 ** z) return null;
  const b = await kare(env, z, x, y);
  if (!b) return null;
  const h = { 'content-type': 'application/vnd.mapbox-vector-tile', 'cache-control': 'private, max-age=2592000', 'x-content-type-options': 'nosniff' };
  return b.byteLength ? new Response(b, { headers: { ...h, 'content-encoding': 'gzip' }, encodeBody: 'manual' }) : new Response(b, { headers: h });
}

/** İlandaki "enlem, boylam" yazısı; geçersizse null */
export function yerOku(v) {
  const m = /^(-?\d{1,2}(?:\.\d+)?), ?(-?\d{1,3}(?:\.\d+)?)$/.exec(String(v || ''));
  return m && Math.abs(m[1]) <= 85 && Math.abs(m[2]) <= 180 ? [+m[1], +m[2]] : null;
}

const Z = 13, N = 2 ** Z, G = 1400, H = 900, DAIRE = 350; // metre
const HUCRE = 300;
/**
 * Müşteriye gösterilen yaklaşık bölge (SVG). Dairenin ortası ilanın yeri değildir: yer 300 m'lik karelere yuvarlanır,
 * ilan dairenin içinde herhangi bir yerdedir. Resimde ve adresinde koordinat geçmez.
 */
export async function bolgeResmi(env, yer) {
  const p = yerOku(yer);
  if (!p) return null;
  const dE = HUCRE / 111320, e = (Math.floor(p[0] / dE) + .5) * dE, dB = HUCRE / (111320 * Math.cos(e * Math.PI / 180)), b = (Math.floor(p[1] / dB) + .5) * dB;
  const olcek = 40075016.686 * Math.cos(e * Math.PI / 180) / N / 4096; // bir kare birimi kaç metre
  const mx = (b + 180) / 360 * N * 4096, s = Math.sin(e * Math.PI / 180), my = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N * 4096;
  const w = G / olcek, h = H / olcek, x0 = mx - w / 2, y0 = my - h / 2;
  const kareler = [];
  for (let x = Math.floor(x0 / 4096); x <= Math.floor((x0 + w) / 4096); x++) for (let y = Math.floor(y0 / 4096); y <= Math.floor((y0 + h) / 4096); y++) kareler.push([x, y]);
  const K = { yesil: '', su: '', dere: '', ince: '', ana: '' };
  let ad = '', dolu = 0;
  await Promise.all(kareler.map(async ([x, y]) => {
    const ham = await kare(env, Z, x, y);
    if (!ham || !ham.byteLength) return;
    const t = new VectorTile(new Pbf(new Uint8Array(await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())));
    const ox = x * 4096 - x0, oy = y * 4096 - y0;
    for (const kat of ['zemin', 'yol', 'ad']) {
      const l = t.layers[kat];
      for (let i = 0; l && i < l.length; i++) {
        const f = l.feature(i), k = f.properties.k;
        const hedef = kat === 'zemin' ? (k in K ? k : '') : kat === 'yol' ? (k <= 4 ? 'ana' : k === 5 ? 'ince' : '') : k === 'mah' ? 'ad' : '';
        if (!hedef) continue;
        dolu++;
        const g = f.loadGeometry();
        if (hedef === 'ad') {
          const u = g[0][0].x + ox, v = g[0][0].y + oy;
          if (u > w * .08 && u < w * .92 && v > h * .06 && v < h * .9) ad += `<text x="${u | 0}" y="${v | 0}">${String(f.properties.ad).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</text>`;
          continue;
        }
        const alan = f.type === 3;
        for (const c of g) {
          let d = '', px, py, ic = false;
          for (const n of c) { const u = n.x + ox | 0, v = n.y + oy | 0; if (u > -60 && u < w + 60 && v > -60 && v < h + 60) ic = true; d += d ? `l${u - px} ${v - py}` : `M${u} ${v}`; px = u; py = v; }
          if (ic || alan) K[hedef] += d + (alan ? 'z' : '');
        }
      }
    }
  }));
  if (!dolu) return null;
  const m = n => (n / olcek).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w | 0} ${h | 0}" width="${G / 2}" height="${H / 2}"><style>
.z{fill:#F1F3F6}.y{fill:#D9EBD3}.s{fill:#B5D3EC}.d{stroke:#B5D3EC;stroke-width:${m(6)}}.k{stroke:#CBD3DF}.i{stroke:#fff}.a{stroke:#FBE2A2}.b{fill:#2E63C4;fill-opacity:.16;stroke:#2E63C4;stroke-width:${m(5)}}
path{stroke-linecap:round;stroke-linejoin:round}.d,.k,.i,.a{fill:none}text{font:600 ${m(50)}px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;fill:#1B2A41;stroke:#F1F3F6;stroke-width:${m(12)};paint-order:stroke;text-anchor:middle}.o{font-size:${m(38)}px;font-weight:400;text-anchor:end}
@media(prefers-color-scheme:dark){.z{fill:#141F33}.y{fill:#1C3532}.s{fill:#173A5E}.d{stroke:#173A5E}.k{stroke:#0E1727}.i{stroke:#3A4A67}.a{stroke:#6B5F3C}.b{fill:#7BA5F0;stroke:#7BA5F0}text{fill:#E8EDF5;stroke:#141F33}}
</style><rect class="z" width="100%" height="100%"/><path class="y" d="${K.yesil}"/><path class="s" fill-rule="evenodd" d="${K.su}"/><path class="d" d="${K.dere}"/><path class="k" stroke-width="${m(13)}" d="${K.ince}"/><path class="k" stroke-width="${m(22)}" d="${K.ana}"/><path class="i" stroke-width="${m(9)}" d="${K.ince}"/><path class="a" stroke-width="${m(17)}" d="${K.ana}"/><circle class="b" cx="${w / 2 | 0}" cy="${h / 2 | 0}" r="${m(DAIRE)}"/>${ad}<text class="o" x="${w - 12 / olcek | 0}" y="${h - 14 / olcek | 0}">© OpenStreetMap, Overture Maps</text></svg>`;
}
export const resimYanit = s => new Response(s, { status: s ? 200 : 404, headers: { ...(s ? { 'content-type': 'image/svg+xml; charset=utf-8' } : {}), 'cache-control': 'private, max-age=600', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
