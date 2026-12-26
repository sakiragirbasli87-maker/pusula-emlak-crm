// Müşteri sayfası: süreli paylaşım linki (/p/…) ve ofis içinden açılan sunum (/sunum). Betik içermez, yalnızca aşağıda adı geçen alanlar gösterilir.
// Linkler `kayit` tablosunda kol='paylasim' olarak durur ve eşitlemeye katılmaz. İçerik her açılışta güncel ilandan okunur.
import { yerOku } from './harita.js';

export const LINK = /^[A-Za-z0-9_-]{22}$/;
const GUN = [7, 15, 30], EN_COK = 20;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sayi = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const m2 = v => (sayi(v) ? nf.format(sayi(v)) + ' m²' : '');
const oku = r => { try { return JSON.parse(r.veri); } catch (e) { return null; } };
export const idler = x => [...new Set((Array.isArray(x) ? x : []).filter(i => typeof i === 'string' && i.length <= 200))].slice(0, EN_COK);

const gorunur = l => l && !l.silindi && !l.taslak && ['Aktif', 'Opsiyonlu'].includes(l.durum || 'Aktif');
export async function ilanlariOku(env, ids) {
  if (!ids.length) return [];
  const { results } = await env.DB.prepare(`SELECT id,veri FROM kayit WHERE kol='listings' AND veri IS NOT NULL AND id IN (${ids.map(() => '?').join()})`).bind(...ids).all();
  const m = new Map(results.map(r => [r.id, oku(r)]));
  return ids.map(id => [id, m.get(id)]).filter(x => gorunur(x[1]));
}
const fotolar = l => (Array.isArray(l.fotolar) ? l.fotolar : []).map(f => f && f.id).filter(i => /^[a-f0-9]{32}$/.test(i || ''));

export async function linkAc(env, k, b, yaz) {
  const ids = (await ilanlariOku(env, idler(b.ilanlar))).map(x => x[0]);
  if (!ids.length || !GUN.includes(b.gun)) return null;
  const id = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  // Süresi dolan linklerdeki kişi adları saklanmaz (sira değişmez; eşitleme bu satırları zaten görmez)
  await env.DB.prepare("UPDATE kayit SET veri=NULL WHERE kol='paylasim' AND json_extract(veri,'$.bitis')<?1").bind(new Date().toISOString()).run();
  const simdi = Date.now(), veri = { ilanlar: ids, kime: String(b.kime || '').slice(0, 100), olusturan: k.etiket, tarih: new Date(simdi).toISOString(), bitis: new Date(simdi + b.gun * 864e5).toISOString() };
  await yaz(env, 'paylasim', id, veri, null);
  return { id, ...veri };
}
export async function linkler(env, k) {
  const { results } = await env.DB.prepare("SELECT id,veri FROM kayit WHERE kol='paylasim' AND veri IS NOT NULL").all();
  return results.map(r => ({ id: r.id, ...oku(r) })).filter(p => Date.parse(p.bitis) > Date.now() && (k.yonetici || p.olusturan === k.etiket)).sort((a, b) => b.tarih.localeCompare(a.tarih));
}
export async function linkOku(env, id) {
  const r = LINK.test(id) && await env.DB.prepare("SELECT veri FROM kayit WHERE kol='paylasim' AND id=?1 AND veri IS NOT NULL").bind(id).first();
  const p = r && oku(r);
  return p && Date.parse(p.bitis) > Date.now() ? p : null;
}
/** Dosyayı belge olarak taşıyan ilanlar */
export async function belgeIlanlari(env, id) {
  const { results } = await env.DB.prepare("SELECT veri FROM kayit WHERE kol='listings' AND veri IS NOT NULL AND instr(json_extract(veri,'$.belgeler'),?1)>0").bind(id).all();
  return results.map(oku).filter(v => v && Array.isArray(v.belgeler) && v.belgeler.some(b => b && b.id === id));
}
/** Linkteki yayında ilanlardan birinin fotoğrafı değilse null (belgeler ve başka ilanlar açılmaz). */
export async function linkFotosu(env, id, dosya) {
  const p = await linkOku(env, id);
  if (!p || !(await ilanlariOku(env, p.ilanlar)).some(([, l]) => fotolar(l).includes(dosya))) return null;
  if (!env.DOSYALAR || (await belgeIlanlari(env, dosya)).length) return null;
  const o = await env.DOSYALAR.get(dosya);
  return o && /^image\//.test(o.httpMetadata?.contentType || '') ? o : null;
}

const STIL = `*{box-sizing:border-box}:root{color-scheme:light dark;--bg:#EEF2F8;--k:#fff;--y:#1B2A41;--s:#4E5D73;--c:#D5DCE7}
@media(prefers-color-scheme:dark){:root{--bg:#0E1828;--k:#16233A;--y:#E8EDF5;--s:#A9B6C9;--c:#2B3B56}}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;background:var(--bg);color:var(--y);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;overflow-wrap:anywhere}
main{width:100%;max-width:820px;margin:0 auto;padding:20px 16px;flex:1}header{padding:4px 4px 18px}h1{font-size:1.5rem;line-height:1.25;margin:0}h2{font-size:1.25rem;line-height:1.3;margin:0}p{margin:0}.s{color:var(--s);font-size:.92rem}
article{background:var(--k);border:1px solid var(--c);border-radius:18px;overflow:hidden;margin-bottom:18px}.g{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;background:var(--bg)}.g img{flex:0 0 100%;width:100%;aspect-ratio:1;max-height:min(70vh,560px);object-fit:contain;scroll-snap-align:center}
.i{padding:18px;display:grid;gap:12px}.f{font-size:1.6rem;font-weight:700;font-variant-numeric:tabular-nums}.f small{font-size:1rem;font-weight:600}dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px 16px;margin:0;border-top:1px solid var(--c);padding-top:12px}dt{color:var(--s);font-size:.82rem}dd{margin:0;font-weight:600}.h{display:grid;gap:6px;border-top:1px solid var(--c);padding-top:16px}.h img{width:100%;max-width:560px;height:auto;aspect-ratio:14/9;border-radius:12px;border:1px solid var(--c)}.a{white-space:pre-wrap;border-top:1px solid var(--c);padding-top:12px}
footer{position:sticky;bottom:0;background:var(--k);border-top:1px solid var(--c);padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px))}footer>div{max-width:788px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}footer p{flex:1 1 120px;min-width:0;line-height:1.35}
.b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--c);color:var(--y);font-weight:600;text-decoration:none}.b.o{background:var(--o);border-color:var(--o);color:#fff}.b:focus-visible,.g:focus-visible{outline:3px solid var(--o);outline-offset:2px}
/* yan tutulan telefon: fotoğraf iletişim çubuğunun üstünde kalır */@media(max-height:480px){main{padding-top:10px}header{padding-bottom:10px}.g img{max-height:max(140px,calc(100vh - 160px))}footer{padding-block:5px calc(5px + env(safe-area-inset-bottom,0px))}}`;

const ARAZI = ['Arsa', 'Tarla'];
function ozellik(l) {
  const a = ARAZI.includes(l.kategori);
  const yas = l.binaYasi === '' || l.binaYasi == null ? '' : sayi(l.binaYasi) === 0 ? 'Sıfır' : String(l.binaYasi);
  return (a ? [['Yüzölçümü', m2(l.yuzolcum)], ['İmar', l.imar], ['Tapu', l.tapu]]
    : [['Oda', l.oda], ['Net', m2(l.net)], ['Brüt', m2(l.brut)], ['Kat', l.kat], ['Bina yaşı', yas], ['Isıtma', l.isitma], ['Banyo', l.banyo], ['Otopark', l.otopark], ['Aidat', sayi(l.aidat) ? nf.format(sayi(l.aidat)) + ' ₺' : ''], ['Krediye uygun', l.krediye], ['Tapu', l.tapu]]).filter(x => x[1]);
}
const telNo = t => { let d = String(t || '').replace(/\D/g, ''); d = d.replace(/^00?/, ''); if (d.length === 10) d = '90' + d; return d.length >= 11 && d.length <= 15 ? d : ''; };
const kabuk = (baslik, govde, renk) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>${esc(baslik)}</title><style>${STIL}:root{--o:${renk}}</style></head><body>${govde}</body></html>`;
export const sayfaYok = () => kabuk('Link açılamıyor', '<main><header><h1>Bu link artık açılmıyor</h1><p class="s">Süresi dolmuş ya da ofis tarafından kapatılmış olabilir. Linki gönderen danışmandan yenisini isteyin.</p></header></main>', '#2E63C4');

/** foto: dosya kimliğini, bolge: ilan kimliğini (yaklaşık bölge resmi) adrese çevirir; kisiId: iletişimi gösterilecek ekip üyesi */
export async function sayfa(env, ids, kisiId, foto, bolge) {
  const { results } = await env.DB.prepare("SELECT id,veri FROM kayit WHERE kol='settings'").all();
  const ay = Object.fromEntries(results.map(r => [r.id, oku(r) || {}])), of = ay.ofis || {};
  const uye = ((ay.ekip || {}).uyeler || []).find(a => a.id === kisiId) || {};
  const ofis = of.ofisAd || 'Novakent Gayrimenkul', renk = /^#[0-9a-f]{6}$/i.test(of.renk || '') ? of.renk : '#2E63C4';
  const ad = uye.ad || of.danisman || ofis, tel = telNo(uye.tel) ? uye.tel : of.tel, no = telNo(tel);
  const ls = await ilanlariOku(env, ids), SEM = { USD: '$', EUR: '€' };
  const govde = ls.map(([id, l]) => {
    const fs = fotolar(l), oz = ozellik(l), ac = String(l.aciklama || '').trim();
    return `<article>${fs.length ? `<div class="g" tabindex="0" role="group" aria-label="${esc(l.baslik)} fotoğrafları">${fs.map((f, i) => `<img src="${foto(f)}" alt="Fotoğraf ${i + 1} / ${fs.length}"${i ? ' loading="lazy"' : ''}>`).join('')}</div>` : ''}<div class="i"><div><p class="s">${[l.tur || 'Satılık', l.kategori, l.ilanNo && 'No ' + l.ilanNo, fs.length > 1 && fs.length + ' fotoğraf, yana kaydırın'].filter(Boolean).map(esc).join(' · ')}</p><h2>${esc(l.baslik)}</h2><p class="s">${[l.mahalle, l.ilce, l.il].filter(Boolean).map(esc).join(', ')}</p></div>` +
      `<p class="f">${sayi(l.fiyat) ? nf.format(sayi(l.fiyat)) + ' ' + (SEM[l.paraBirimi] || '₺') + (l.tur === 'Kiralık' ? ' <small>/ ay</small>' : '') : 'Fiyat için arayın'}</p>${oz.length ? `<dl>${oz.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}${ac ? `<p class="a">${esc(ac)}</p>` : ''}${yerOku(l.yer) ? `<div class="h"><img src="${bolge(id)}" width="700" height="450" loading="lazy" alt="Haritada yaklaşık bölge: ${esc([l.mahalle, l.ilce].filter(Boolean).join(', '))}"><p class="s">İlan, dairenin içinde bir yerdedir. Tam adres için danışmanınıza sorun.</p></div>` : ''}</div></article>`;
  }).join('');
  const alt = `<footer><div><p><b>${esc(ad)}</b><br><span class="s">${[uye.unvan, ad !== ofis && ofis, tel].filter(Boolean).map((x, i, t) => `<span style="display:inline-block">${esc(x)}${i < t.length - 1 ? ' ·' : ''}</span>`).join(' ')}</span></p>${no ? `<a class="b" href="tel:+${no}">Ara</a><a class="b o" href="https://wa.me/${no}" rel="noopener noreferrer" target="_blank">WhatsApp</a>` : ''}</div></footer>`;
  return kabuk(ls.length === 1 ? ls[0][1].baslik : ofis, `<main><header><p class="s">${esc(ofis)}${of.belge ? ' · Yetki belgesi no: ' + esc(of.belge) : ''}</p><h1>${ls.length === 1 ? 'Sizin için seçtiğimiz ilan' : ls.length ? `Sizin için seçtiğimiz ${ls.length} ilan` : 'Bu ilanlar artık yayında değil'}</h1>${ls.length ? '' : '<p class="s">Güncel seçenekler için danışmanınıza ulaşın.</p>'}</header>${govde}</main>${alt}`, renk);
}
