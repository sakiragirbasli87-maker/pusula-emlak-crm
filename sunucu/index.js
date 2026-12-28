// Pusula sunucusu: ortak kayıtlar (D1), dosyalar (R2), giriş (Better Auth), arayüz (index.html, koda gömülü).
import ARAYUZ from '../index.html';
import TANIM from '../uygulama/manifest.webmanifest';
import SW from '../uygulama/sw.js';
import HARITA from '../uygulama/harita.js';
import ADRESLER from '../uygulama/adresler.js';
import DUZEN from '../uygulama/duzen.js';
import S192 from '../uygulama/simge-192.png';
import S512 from '../uygulama/simge-512.png';
import SDOLU from '../uygulama/simge-dolu-512.png';
import SROZET from '../uygulama/simge-rozet-96.png';
import SAPPLE from '../uygulama/simge-apple-180.png';
import { kimlik, sifreOzeti, sifreDogrula } from './kimlik.js';
import { aboneKaydet, aboneSil, acikAnahtar, deneme, gorevYazildi, hatirlat, sabahOzeti } from './bildirim.js';
import { hataKaydet, hatalar, hataTemizle } from './hata.js';
import { bolgeResmi, kareYanit, resimYanit } from './harita.js';
import { LINK, idler, linkAc, linkler, linkOku, linkFotosu, ilanlariOku, sayfa, sayfaYok } from './paylasim.js';

/** Adresteki kimlik; bozuk yazılmışsa sunucu hatası değil 404 */
const adresKimligi = s => { try { return decodeURIComponent(s); } catch { throw new Hata(404, 'yok'); } };
const KOL = ['listings', 'clients', 'deals', 'tasks', 'activities'];
const ID = /^[A-Za-z0-9_.:~@+-]{1,200}$/;
const EN_BUYUK_KAYIT = 512 * 1024;
const EN_BUYUK_DOSYA = 20 * 1024 * 1024;
const EN_BUYUK_KUCUK = 1024 * 1024;

class Hata extends Error {
  constructor(durum, kod, ek) { super(kod); this.durum = durum; this.kod = kod; this.ek = ek; }
}
const json = (d, durum = 200) => new Response(JSON.stringify(d), {
  status: durum,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});
/** Gövdeyi okur; sınırı aşınca gerisini okumadan bırakır (sınır karakterdir, Türkçe harf 2, simge 3-4 bayt tutabilir) */
async function metin(req, sinir) {
  const enCok = sinir * 3;
  if (Number(req.headers.get('content-length')) > enCok) throw new Hata(413, 'cok_buyuk');
  const p = [], c = new TextDecoder(); let n = 0;
  if (req.body) for (const o = req.body.getReader(); ;) {
    const { done, value } = await o.read();
    if (done) break;
    if ((n += value.byteLength) > enCok) { o.cancel().catch(() => {}); throw new Hata(413, 'cok_buyuk'); }
    p.push(c.decode(value, { stream: true }));
  }
  const t = p.join('') + c.decode();
  if (t.length > sinir) throw new Hata(413, 'cok_buyuk');
  return t;
}
// Uygulamanın kayıtlarında iç içe geçme birkaç kattır; çok derin kayıt veritabanı sorgularını herkes için bozar
const EN_DERIN = 30;
const derin = (o, n = 0) => !!o && typeof o === 'object' && (n >= EN_DERIN || Object.values(o).some(x => derin(x, n + 1)));
async function govde(req, sinir = EN_BUYUK_KAYIT) {
  const t = await metin(req, sinir);
  try {
    const o = JSON.parse(t);
    if (o && typeof o === 'object' && !Array.isArray(o) && !derin(o)) return o;
  } catch (e) { /* aşağıda */ }
  throw new Hata(400, 'gecersiz_istek');
}
const satir = r => ({ kol: r.kol, id: r.id, surum: r.surum, sira: r.sira, veri: r.veri == null ? null : JSON.parse(r.veri) });

async function ekip(env) {
  const r = await env.DB.prepare("SELECT veri FROM kayit WHERE kol='settings' AND id='ekip'").first();
  try { const u = JSON.parse(r.veri).uyeler; return Array.isArray(u) ? u : []; } catch (e) { return []; }
}
// Danışmanın yetkileri; ekip üyesinde yalnızca varsayılandan farklı olanlar durur. index.html'deki YETKI ile aynı olmalı.
const YETKI = { musteri: 'kendi', firsat: 'kendi', ilanDuzenle: 'kendi', sahip: false, komisyon: true, ilanEkle: true, devret: true, sil: true, paylas: true, rapor: true, csv: false };
const yetkiOku = u => Object.fromEntries(Object.entries(YETKI).map(([a, v]) => [a, typeof (u?.yetki || {})[a] === typeof v ? u.yetki[a] : v]));
/** Oturumdaki kişi. Rol her istekte ekipten okunur; ekipten çıkarılan kişi erişimini hemen kaybeder. */
async function kisi(env, auth, req, sifreSerbest) {
  const o = await auth.api.getSession({ headers: req.headers });
  if (!o) throw new Hata(401, 'giris_gerekli');
  const u = o.user;
  const uye = (await ekip(env)).find(a => a.id === u.danismanId);
  if (!u.sahip && !uye) throw new Hata(403, 'ekipte_degil');
  if (!u.sahip && uye.durdu) throw new Hata(403, 'durduruldu');
  if (u.sifreDegismeli && !sifreSerbest) throw new Hata(403, 'sifre_degismeli');
  const yonetici = !!u.sahip || uye.rol === 'Yönetici'; // rolü boş ya da bilinmeyen kişi danışman sayılır
  return { uid: u.id, oturum: o.session.id, ad: u.name, eposta: u.email, sahip: !!u.sahip, yonetici, danismanId: u.danismanId || '', sifreDegismeli: !!u.sifreDegismeli, ikiAdim: !!u.twoFactorEnabled, etiket: uye ? uye.id : 'u:' + u.id, y: yetkiOku(uye) };
}
const yetkiIste = (k, a) => { if (!k.yonetici && !k.y[a]) throw new Hata(403, 'yetki_yok'); };
// Kişinin neyi görebildiğini özetler; değişince istemci kayıtları baştan alır
const gorunum = k => (k.yonetici ? 'yonetici' : ['musteri', 'firsat', 'sahip', 'komisyon'].map(a => k.y[a]).join());
const yoneticiOl = k => { if (!k.yonetici) throw new Hata(403, 'yetki_yok'); };

// Danışmanın, sorumlusu olmadığı kayıtta da kendiliğinden güncellenebilen alanlar
const OTOMATIK = new Set(['guncelleme', 'guncelleyen', 'sonGorusme', 'yetkiGorevi', 'eidsGorevi']);
function duzenleyebilir(k, kol, eski, yeni) {
  if (k.yonetici) return true;
  const ben = k.danismanId;
  if (kol === 'listings' && k.y.ilanDuzenle === 'hepsi') return true;
  if (!eski.danismanId || eski.danismanId === ben || eski.ikinciDanismanId === ben || (BAGLI.includes(kol) && eski.olusturan === k.etiket)) return true;
  for (const a of new Set([...Object.keys(eski), ...Object.keys(yeni)]))
    if (!OTOMATIK.has(a) && JSON.stringify(eski[a]) !== JSON.stringify(yeni[a])) return false;
  return true;
}

// Gizlilik: ilanlar ortaktır; müşteri ve fırsatı (komisyon) yalnızca sorumlusu, sorumlusu yoksa herkes görür.
// Görev ve etkileşimi ayrıca açan kişi ile bağlı müşterinin/fırsatın sorumlusu görür. Yönetici hepsini görür.
const benim = (k, v) => !v.danismanId || v.danismanId === k.danismanId || v.ikinciDanismanId === k.danismanId;
const BAGLI = ['tasks', 'activities'];
const ILAN_OZEL = ['ozelNot', 'belgeler'], ILAN_GIZLI = ['sahipAd', 'sahipTel', 'sbMetin', ...ILAN_OZEL], KOM_GIZLI = ['komisyon', 'taraf', 'ikinciPay', 'kapanisOran'];
/** Görebildiği kaydın bu kişiye gönderilmeyen alanları */
const gizliAlan = (k, kol, v) => (k.yonetici ? [] : kol === 'listings' && !benim(k, v) ? (k.y.sahip ? ILAN_OZEL : ILAN_GIZLI) : kol === 'deals' && !k.y.komisyon ? KOM_GIZLI : []);
const ofisGorur = (k, kol) => (kol === 'clients' && k.y.musteri === 'ofis') || (kol === 'deals' && k.y.firsat === 'ofis');
/** Satırları kişinin görebileceği hâle getirir: göremeyeceği kaydın içeriği (veri) null olur. */
async function suz(env, k, satirlar) {
  if (k.yonetici) return satirlar;
  const gorur = r => !r.veri || r.kol === 'listings' || r.kol === 'settings' || benim(k, r.veri) || ofisGorur(k, r.kol)
    || (BAGLI.includes(r.kol) && (r.veri.olusturan === k.etiket || (r.veri.musteriId && k.y.musteri === 'ofis') || (r.veri.firsatId && k.y.firsat === 'ofis')));
  let bagli = null;
  if (satirlar.some(r => !gorur(r) && BAGLI.includes(r.kol) && (r.veri.musteriId || r.veri.firsatId))) {
    const { results } = await env.DB.prepare(`SELECT kol,id FROM kayit WHERE kol IN ('clients','deals') AND veri IS NOT NULL
      AND (json_extract(veri,'$.danismanId')=?1 OR json_extract(veri,'$.ikinciDanismanId')=?1)`).bind(k.danismanId).all();
    bagli = new Set(results.map(r => r.kol + '/' + r.id));
  }
  // Sorumlusu olduğu ilanın mal sahibini, müşteri kaydı başka danışmanda olsa da görür
  let sahip = null;
  if (satirlar.some(r => r.kol === 'clients' && !gorur(r))) {
    const { results } = await env.DB.prepare(`SELECT DISTINCT json_extract(veri,'$.sahipId') AS id FROM kayit WHERE kol='listings' AND veri IS NOT NULL
      AND (json_extract(veri,'$.danismanId')=?1 OR ?2)`).bind(k.danismanId, k.y.sahip ? 1 : 0).all();
    sahip = new Set(results.map(r => r.id));
  }
  return satirlar.map(r => {
    if (r.kol === 'clients' && sahip && sahip.has(r.id)) return r;
    if (!gorur(r) && !(bagli && BAGLI.includes(r.kol) && (bagli.has('clients/' + r.veri.musteriId) || bagli.has('deals/' + r.veri.firsatId)))) return { ...r, veri: null };
    const gizli = r.veri ? gizliAlan(k, r.kol, r.veri) : [];
    if (!gizli.length) return r;
    const veri = { ...r.veri };
    for (const a of gizli) delete veri[a];
    return { ...r, veri };
  });
}
const suzTek = async (env, k, r) => (await suz(env, k, [r]))[0];
/** Müşteri ya da fırsat el değiştirince bağlı görev ve etkileşimler de yeniden eşitlenir (yeni sorumlu geçmişi görsün). */
const baglilariTazele = (env, kol, id) => env.DB.prepare(`UPDATE kayit SET sira=t.yeni FROM (
    SELECT kol AS k,id AS i,(SELECT MAX(sira) FROM kayit)+ROW_NUMBER() OVER (ORDER BY sira) AS yeni FROM kayit
    WHERE kol IN ('tasks','activities') AND veri IS NOT NULL AND json_extract(veri,?1)=?2) AS t
  WHERE kayit.kol=t.k AND kayit.id=t.i`).bind(kol === 'clients' ? '$.musteriId' : '$.firsatId', id).run();

/** İlanın sorumlusu ya da mal sahibi değişince o müşteri kayıtları yeniden eşitlenir (yeni sorumlu görsün, eskisi görmesin). */
async function sahipTazele(env, eski, yeni) {
  if ((eski.danismanId || '') === (yeni.danismanId || '') && (eski.sahipId || '') === (yeni.sahipId || '')) return;
  for (const id of new Set([eski.sahipId, yeni.sahipId].filter(Boolean))) await env.DB.prepare(`UPDATE kayit SET sira=${SIRA} WHERE kol='clients' AND id=?1 AND veri IS NOT NULL`).bind(id).run();
}
/** Danışman, göremediği bir müşteriyi ilana mal sahibi yazarak bilgisine ulaşamaz. Kendi açtığı müşteriyi, ondan sonra başkası değiştirmediyse yazabilir. */
async function sahipDenetle(env, k, eski, yeni) {
  if (k.yonetici || !yeni.sahipId || yeni.sahipId === eski.sahipId) return;
  const m = await env.DB.prepare("SELECT * FROM kayit WHERE kol='clients' AND id=?1 AND veri IS NOT NULL").bind(String(yeni.sahipId)).first();
  const v = m && JSON.parse(m.veri);
  if (m && !(v.olusturan === k.etiket && v.guncelleyen === k.etiket) && !(await suzTek(env, k, satir(m))).veri) throw new Hata(403, 'yetki_yok');
}

const SIRA = '(SELECT COALESCE(MAX(sira),0)+1 FROM kayit)';
async function yaz(env, kol, id, veri, eskiSurum) {
  const m = JSON.stringify(veri);
  if (m.length > EN_BUYUK_KAYIT) throw new Hata(413, 'cok_buyuk');
  const r = eskiSurum == null
    ? await env.DB.prepare(`INSERT INTO kayit(kol,id,veri,surum,sira) VALUES(?1,?2,?3,1,${SIRA}) ON CONFLICT(kol,id) DO NOTHING RETURNING *`).bind(kol, id, m).first()
    : await env.DB.prepare(`UPDATE kayit SET veri=?3,surum=surum+1,sira=${SIRA} WHERE kol=?1 AND id=?2 AND surum=?4 RETURNING *`).bind(kol, id, m, eskiSurum).first();
  if (!r) throw new Hata(409, 'cakisma');
  return satir(r);
}
const dosyaIdleri = (v, a) => (Array.isArray(v[a]) ? v[a] : []).map(x => x && x.id).filter(Boolean);
/** Dosyayı fotoğraf ya da belge olarak taşıyan ilanlar (kimlik tam eşleşir; metinde geçmesi sayılmaz) */
async function dosyaIlanlari(env, id) {
  const { results } = await env.DB.prepare("SELECT veri FROM kayit WHERE kol='listings' AND veri IS NOT NULL AND instr(veri,?1)>0").bind(id).all();
  return results.map(r => JSON.parse(r.veri)).filter(v => dosyaIdleri(v, 'fotolar').includes(id) || dosyaIdleri(v, 'belgeler').includes(id));
}
/** İlana yalnızca kişinin kendi yüklediği ve hiçbir ilanda durmayan dosya eklenir: kimliği bilinen dosya kendi ilanına konarak açılamaz. */
async function dosyaEkleDenetle(env, k, ev, veri) {
  if (k.yonetici) return;
  const eski = new Set([...dosyaIdleri(ev, 'fotolar').map(i => 'f' + i), ...dosyaIdleri(ev, 'belgeler').map(i => 'b' + i)]);
  for (const [a, h] of [['fotolar', 'f'], ['belgeler', 'b']]) for (const id of dosyaIdleri(veri, a)) {
    if (eski.has(h + id)) continue;
    const r = typeof id === 'string' && await env.DB.prepare('SELECT yukleyen,tur FROM dosya WHERE id=?1').bind(id).first();
    if (!r || r.yukleyen !== k.etiket || (h === 'f' && !/^image\//.test(r.tur)) || (await dosyaIlanlari(env, id)).length) throw new Hata(403, 'dosya_yetki');
  }
}
/** İlandan çıkarılan dosya çıkaranın olur: silmeyi o yapar, eski yükleyen artık silemez ve başka ilana ekleyemez. */
async function dosyaCikanlar(env, k, ev, veri) {
  const kalan = new Set([...dosyaIdleri(veri, 'fotolar'), ...dosyaIdleri(veri, 'belgeler')]);
  for (const id of [...dosyaIdleri(ev, 'fotolar'), ...dosyaIdleri(ev, 'belgeler')])
    if (typeof id === 'string' && !kalan.has(id)) await env.DB.prepare('UPDATE dosya SET yukleyen=?1 WHERE id=?2').bind(k.etiket, id).run();
}
// Türü denetlenen kayıt alanları: ekranlar ve sorgular bunları yazı ya da liste sayar. Burada olmayan alana karışılmaz.
const KUME = x => new Set(x.split(' '));
const METIN = KUME('danismanId ikinciDanismanId sahipId musteriId ilanId firsatId olusturan guncelleyen olusturma guncelleme baslik ad tur durum asama kategori islem tip sicaklik paraBirimi tarih saat hatirlatma tekrar sonuc ozet yetki eids eidsBitis beklenenTarih kapanis sonGorusme kaporaTarih ilanTarihi il ilce mahalle');
const LISTE = KUME('fotolar belgeler talepler hareketler teklifler asamaGecmisi fiyatGecmisi durumGecmisi danismanGecmisi emsaller'), YAZILAR = KUME('ozellikler etiketler pazarlama'), NESNE = KUME('adimlar kapanisOran eskiAlan');
const nesne = v => !!v && typeof v === 'object' && !Array.isArray(v);
function turUygun(a, v) {
  if (v == null) return true;
  if (LISTE.has(a)) return Array.isArray(v) && v.every(x => nesne(x) && (x.tarih == null || typeof x.tarih === 'string'));
  if (YAZILAR.has(a)) return Array.isArray(v) && v.every(x => typeof x === 'string');
  if (NESNE.has(a)) return nesne(v);
  return !METIN.has(a) || typeof v === 'string';
}
async function kayitYaz(env, k, kol, id, b) {
  const veri = b.veri;
  if (!veri || typeof veri !== 'object' || Array.isArray(veri)) throw new Hata(400, 'gecersiz_istek');
  delete veri.id;
  const eski = await env.DB.prepare('SELECT * FROM kayit WHERE kol=?1 AND id=?2').bind(kol, id).first();
  const once = eski && eski.veri != null ? JSON.parse(eski.veri) : null;
  // Bozuk türde yazılmış tek kayıt herkesin ekranını düşürebilir; eskiden kalan alana değişmedikçe dokunulmaz
  if (kol !== 'settings') for (const a of Object.keys(veri)) if (!turUygun(a, veri[a]) && !(once && JSON.stringify(once[a]) === JSON.stringify(veri[a]))) throw new Hata(400, 'gecersiz_alan', { alan: a });
  // Yöneticinin kalıcı sildiği kaydı danışman geri yazamaz
  if (eski && !once && !k.yonetici) throw new Hata(409, 'cakisma', { guncel: satir(eski) });
  const simdi = new Date().toISOString();
  if (kol === 'settings') yoneticiOl(k);
  else {
    veri.guncelleme = simdi;
    veri.guncelleyen = k.etiket;
    if (!veri.olusturma) veri.olusturma = simdi;
    if (!once && !(k.yonetici && veri.olusturan)) veri.olusturan = k.etiket;
  }
  if (kol !== 'settings' && !k.yonetici) {
    if (!once && kol === 'listings') yetkiIste(k, 'ilanEkle');
    if (veri.silindi && !(once && once.silindi)) yetkiIste(k, 'sil');
    if (once && ['listings', 'clients', 'deals'].includes(kol) && once.danismanId && once.danismanId !== (veri.danismanId || '')) yetkiIste(k, 'devret');
    if (!once) for (const a of gizliAlan(k, kol, veri)) if (kol === 'deals' && a !== 'kapanisOran') delete veri[a];
  }
  if (!eski) {
    if (b.surum) throw new Hata(409, 'cakisma');
    if (kol === 'listings') { await sahipDenetle(env, k, {}, veri); await dosyaEkleDenetle(env, k, {}, veri); }
    const y = await yaz(env, kol, id, veri, null);
    if (kol === 'listings') await sahipTazele(env, {}, veri);
    if (kol === 'tasks') await gorevYazildi(env, id, null, veri);
    return y;
  }
  const ev = once;
  const gor = ev && await suzTek(env, k, satir(eski));
  if (ev && !gor.veri) throw new Hata(403, 'yetki_yok');
  // Kişiye gönderilmeyen alanlar, kaydı geri yazarken kaybolmasın
  if (ev) for (const a of gizliAlan(k, kol, ev)) {
    // Kapanış oranını satışı kapatan yazar; sonradan görmeyen kişi değiştiremez
    if (a === 'kapanisOran' && (veri.asama !== 'Kazanıldı' || ev.asama !== 'Kazanıldı')) { if (veri.asama !== 'Kazanıldı') delete veri[a]; continue; }
    if (a in ev) veri[a] = ev[a]; else if (kol === 'deals' || a === 'belgeler') delete veri[a];
  }
  if (b.surum != null && b.surum !== eski.surum) throw new Hata(409, 'cakisma', { guncel: gor || satir(eski) });
  if (b.surum == null && ev) throw new Hata(409, 'cakisma', { guncel: gor });
  if (kol !== 'settings' && ev) {
    // Kaydı kimin, ne zaman açtığı sonradan değiştirilemez
    if (ev.olusturan) veri.olusturan = ev.olusturan;
    if (ev.olusturma) veri.olusturma = ev.olusturma;
    if (!duzenleyebilir(k, kol, ev, veri)) throw new Hata(403, 'yetki_yok');
    // Bütün ilanları düzenleyebilen kişi, başkasının ilanını kendine ya da boşa alıp gizli alanlarını (mal sahibi, özel not, belge) açamaz
    if (kol === 'listings' && !k.yonetici && !benim(k, ev) && benim(k, veri)) throw new Hata(403, 'ustune_alma');
  }
  if (kol === 'listings') { await sahipDenetle(env, k, ev || {}, veri); await dosyaEkleDenetle(env, k, ev || {}, veri); }
  const yeni = await yaz(env, kol, id, veri, eski.surum);
  if (kol === 'listings') { await sahipTazele(env, ev || {}, veri); await dosyaCikanlar(env, k, ev || {}, veri); }
  if (kol === 'tasks') await gorevYazildi(env, id, ev, veri);
  if (ev && (kol === 'clients' || kol === 'deals') && ['danismanId', 'ikinciDanismanId'].some(a => (ev[a] || '') !== (veri[a] || ''))) await baglilariTazele(env, kol, id);
  return yeni;
}

// Tür, dosya adına değil içeriğin ilk baytlarına bakılarak belirlenir.
function tur(b) {
  const s = String.fromCharCode(...b.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s.startsWith('\x89PNG\r\n')) return 'image/png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp';
  if (s.startsWith('%PDF-')) return 'application/pdf';
  return null;
}
const depo = env => { if (!env.DOSYALAR) throw new Hata(503, 'depo_yok'); return env.DOSYALAR; };

// Karışması kolay harfler (0/O, 1/l/I) yok
function rastgele(H, uzunluk) {
  const ust = 256 - 256 % H.length;
  let s = '';
  while (s.length < uzunluk) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < ust) s += H[n % H.length]; }
  return s;
}
const geciciSifre = () => rastgele('abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789', 14);

// Kurucunun kurtarma kodu: tek kullanımlık, yalnızca özeti saklanır (verification tablosu).
const kurtarmaId = uid => 'kurtarma:' + uid;
const kurtarmaOku = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
async function denemeSiniri(env, anahtar, enCok = 6) {
  const r = await env.DB.prepare(`INSERT INTO rateLimit(id,key,count,lastRequest) VALUES(?1,?2,1,?3)
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN ?3-lastRequest>60000 THEN 1 ELSE count+1 END,lastRequest=CASE WHEN ?3-lastRequest>60000 THEN ?3 ELSE lastRequest END RETURNING count`)
    .bind(crypto.randomUUID(), anahtar, Date.now()).first();
  if (r.count > enCok) throw new Hata(429, 'cok_deneme');
}
/** İki adımlı girişi ve “bu cihazda sorma” izinlerini kaldırır; kosul verilirse yalnızca o sağlanırsa. */
const ikiAdimKapat = (env, uid, kosul = '1', ...d) => [
  env.DB.prepare(`UPDATE user SET twoFactorEnabled=0 WHERE id=?1 AND ${kosul}`).bind(uid, ...d),
  env.DB.prepare(`DELETE FROM twoFactor WHERE userId=?1 AND ${kosul}`).bind(uid, ...d),
  env.DB.prepare(`DELETE FROM verification WHERE value=?1 AND identifier LIKE 'trust-device-%' AND ${kosul}`).bind(uid, ...d),
];
const BOS_OZET = 'pbkdf2$100000$' + btoa('0'.repeat(16)) + '$' + btoa('0'.repeat(32));
async function kurtar(env, req) {
  await denemeSiniri(env, 'kurtarma|' + (req.headers.get('cf-connecting-ip') || ''));
  const b = await govde(req), yeni = String(b.yeni || ''), kod = kurtarmaOku(b.kod);
  if (yeni.length < 10 || yeni.length > 128) throw new Hata(400, 'sifre_kisa');
  const r = await env.DB.prepare("SELECT u.id,v.value FROM user u JOIN verification v ON v.id='kurtarma:'||u.id WHERE u.email=?1 AND u.sahip=1").bind(String(b.eposta || '').trim().toLowerCase()).first();
  // Hesap ya da kod yoksa da özet hesaplanır: yanıt süresi hangi e-postanın kurucuya ait olduğunu belli etmesin
  const dogru = await sifreDogrula({ hash: r ? r.value : BOS_OZET, password: kod });
  if (!r || !dogru) throw new Hata(403, 'kurtarma_yanlis');
  // Tek işlemde: kod hâlâ geçerliyse şifre değişir, bütün oturumlar ve iki adımlı giriş kapanır, kod silinir
  const VAR = 'EXISTS(SELECT 1 FROM verification WHERE id=?1 AND value=?2)', kid = kurtarmaId(r.id);
  const [s] = await env.DB.batch([
    env.DB.prepare(`UPDATE account SET password=?3 WHERE userId=?4 AND providerId='credential' AND ${VAR}`).bind(kid, r.value, await sifreOzeti(yeni), r.id),
    env.DB.prepare(`UPDATE user SET sifreDegismeli=0 WHERE id=?3 AND ${VAR}`).bind(kid, r.value, r.id),
    env.DB.prepare(`DELETE FROM session WHERE userId=?3 AND ${VAR}`).bind(kid, r.value, r.id),
    ...ikiAdimKapat(env, r.id, 'EXISTS(SELECT 1 FROM verification v WHERE v.id=?2 AND v.value=?3)', kid, r.value),
    env.DB.prepare('DELETE FROM verification WHERE id=?1 AND value=?2').bind(kid, r.value),
  ]);
  if (!s.meta.changes) throw new Hata(403, 'kurtarma_yanlis');
  return json({ tamam: true });
}
const epostaOku = v => {
  const e = String(v || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) || e.length > 200) throw new Hata(400, 'eposta_gecersiz');
  return e;
};
// Kalıcı silinen ilanın fotoğraf ve belgeleri de silinir; başka bir kayıtta kullanılan dosya kalır.
async function ilanDosyalariniSil(env, veri) {
  if (!env.DOSYALAR) return;
  const liste = [veri.fotolar, veri.belgeler].flatMap(x => (Array.isArray(x) ? x : [])).map(x => x && x.id);
  for (const id of new Set(liste.filter(x => /^[a-f0-9]{32}$/.test(x)))) {
    try {
      if (await env.DB.prepare('SELECT 1 FROM kayit WHERE instr(veri,?1)>0 LIMIT 1').bind(id).first()) continue;
      await env.DOSYALAR.delete([id, id + '-k']);
      await env.DB.prepare('DELETE FROM dosya WHERE id=?1').bind(id).run();
    } catch (e) { console.error('dosya silinemedi', id, e && e.message); }
  }
}
/** Belgeye yalnızca o ilanın sorumlusu ve yönetici, hiçbir ilanda durmayan dosyaya yalnızca yükleyen ya da ilandan çıkaran ulaşır; ilan fotoğrafları ekibe açıktır. Belge mi, döner. */
async function belgeDenetle(env, k, id) {
  if (k.yonetici) return false;
  const l = await dosyaIlanlari(env, id), b = l.filter(v => dosyaIdleri(v, 'belgeler').includes(id));
  if (b.length && !b.some(v => benim(k, v))) throw new Hata(403, 'yetki_yok');
  if (!l.length) { const r = await env.DB.prepare('SELECT yukleyen FROM dosya WHERE id=?1').bind(id).first(); if (r && r.yukleyen !== k.etiket) throw new Hata(403, 'yetki_yok'); }
  return b.length > 0;
}
const hesapSil = (env, id) => env.DB.batch([...['session', 'account', 'twoFactor'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE userId=?1`).bind(id)), env.DB.prepare('DELETE FROM abone WHERE uid=?1').bind(id), env.DB.prepare('DELETE FROM user WHERE id=?1').bind(id)]);
async function hesapAc(auth, { ad, eposta, sifre, danismanId, sahip, sifreDegismeli }) {
  const c = await auth.$context;
  if (await c.internalAdapter.findUserByEmail(eposta)) throw new Hata(409, 'eposta_kayitli');
  const u = await c.internalAdapter.createUser({ name: ad, email: eposta, emailVerified: true, danismanId, sahip: !!sahip, sifreDegismeli: !!sifreDegismeli });
  await c.internalAdapter.linkAccount({ userId: u.id, providerId: 'credential', accountId: u.id, password: await sifreOzeti(sifre) });
  return u;
}
function esit(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!b || a.length !== b.length) return false;
  let f = 0;
  for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}

async function api(req, env, url) {
  const yol = url.pathname, y = req.method;
  const auth = kimlik(env, url.origin);
  // Başka bir siteden gelen yazma isteklerini reddet
  if (y !== 'GET' && y !== 'HEAD' && req.headers.get('origin') !== url.origin) throw new Hata(403, 'kaynak_gecersiz');
  if (yol.startsWith('/api/auth/')) return auth.handler(y === 'GET' || y === 'HEAD' ? req : new Request(req.url, { method: y, headers: req.headers, body: await metin(req, 20000) }));

  const kullaniciVar = async () => !!(await env.DB.prepare('SELECT 1 FROM user LIMIT 1').first());

  if (yol === '/api/oturum' && y === 'GET') {
    try { const { oturum, ...ben } = await kisi(env, auth, req, true); return json({ pusula: 1, kisi: ben, depo: !!env.DOSYALAR, surum: (await surum()).slice(0, 8) }); }
    catch (e) {
      if (!(e instanceof Hata)) throw e;
      return json({ pusula: 1, kisi: null, neden: e.kod, kurulum: !(await kullaniciVar()) });
    }
  }
  if (yol === '/api/kurulum' && y === 'POST') {
    const b = await govde(req);
    if (await kullaniciVar()) throw new Hata(409, 'kurulu');
    if (!esit(b.kod, env.KURULUM_KODU)) throw new Hata(403, 'kod_gecersiz');
    const ad = String(b.ad || '').trim().slice(0, 100), eposta = epostaOku(b.eposta), sifre = String(b.sifre || '');
    if (!ad) throw new Hata(400, 'ad_gerekli');
    if (sifre.length < 10 || sifre.length > 128) throw new Hata(400, 'sifre_kisa');
    const u = await ekip(env);
    const uid = 'a' + crypto.randomUUID().slice(0, 8);
    await hesapAc(auth, { ad, eposta, sifre, danismanId: uid, sahip: true });
    if (!u.length) await yaz(env, 'settings', 'ekip', { uyeler: [{ id: uid, ad, tel: '', rol: 'Yönetici' }], guncelleme: new Date().toISOString() }, null);
    return json({ tamam: true });
  }
  if (yol === '/api/kurtarma' && y === 'POST') return kurtar(env, req);
  if (yol === '/api/sifre' && y === 'POST') {
    const k = await kisi(env, auth, req, true), b = await govde(req);
    await denemeSiniri(env, 'sifre|' + k.uid);
    if (String(b.yeni || '') === String(b.eski || '')) throw new Hata(400, 'sifre_ayni');
    const r = await auth.api.changePassword({ body: { currentPassword: String(b.eski || ''), newPassword: String(b.yeni || ''), revokeOtherSessions: true }, headers: req.headers, asResponse: true });
    if (!r.ok) throw new Hata(400, String(b.yeni || '').length < 10 ? 'sifre_kisa' : 'sifre_yanlis');
    await env.DB.batch([env.DB.prepare('UPDATE user SET sifreDegismeli=0 WHERE id=?1').bind(k.uid), env.DB.prepare("DELETE FROM verification WHERE value=?1 AND identifier LIKE 'trust-device-%'").bind(k.uid)]);
    const h = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
    for (const c of r.headers.getSetCookie()) h.append('set-cookie', c);
    return new Response('{"tamam":true}', { headers: h });
  }

  const k = await kisi(env, auth, req);

  // Telefona hatırlatma: her kişi yalnızca kendi cihazlarını yönetir
  if (yol === '/api/bildirim') {
    if (y === 'GET') return json({ anahtar: await acikAnahtar(env) });
    const b = await govde(req, 4000);
    if (y === 'POST') { if (!(await aboneKaydet(env, k.uid, k.oturum, b, url.origin))) throw new Hata(400, 'gecersiz_istek'); return json({ tamam: true }); }
    if (y === 'DELETE') { await aboneSil(env, k.uid, b.adres); return json({ tamam: true }); }
  }
  if (yol === '/api/bildirim/deneme' && y === 'POST') {
    await denemeSiniri(env, 'bildirim|' + k.uid);
    return json(await deneme(env, await ekip(env), k.uid, (await govde(req, 4000)).adres));
  }
  // Hata takibi: ekranda oluşan hatayı herkes gönderir, listeyi yalnızca yönetici görür
  if (yol === '/api/hata') {
    if (y === 'POST') { await denemeSiniri(env, 'hata|' + k.uid); await hataKaydet(env, 'Ekran', await govde(req, 20000)); return json({ tamam: true }); }
    yoneticiOl(k);
    if (y === 'GET') return json({ hatalar: await hatalar(env) });
    if (y === 'DELETE') { await hataTemizle(env); return json({ tamam: true }); }
  }

  if (yol === '/api/senkron' && y === 'GET') {
    const s = Math.max(0, Number(url.searchParams.get('sonra')) || 0), N = 1200; // ilk açılışta art arda istek sayısını düşük tutar
    const { results } = await env.DB.prepare("SELECT * FROM kayit WHERE sira>?1 AND kol<>'paylasim' ORDER BY sira LIMIT ?2").bind(s, N).all();
    return json({ yonetici: k.yonetici, gorunum: gorunum(k), satirlar: await suz(env, k, results.map(satir)), sira: results.length ? results[results.length - 1].sira : s, devam: results.length === N });
  }
  // Müşteriye bağlı olup bu kişinin göremediği kayıt sayısı (birleştirme öncesi denetim)
  let m = yol.match(/^\/api\/gizli-bagli\/([^/]+)$/);
  if (m && y === 'GET') {
    const { results } = await env.DB.prepare("SELECT * FROM kayit WHERE kol IN ('listings','deals','tasks','activities') AND veri IS NOT NULL AND ?1 IN (json_extract(veri,'$.musteriId'),json_extract(veri,'$.sahipId'))").bind(adresKimligi(m[1])).all();
    return json({ adet: (await suz(env, k, results.map(satir))).filter(r => !r.veri).length });
  }
  // Aynı telefon ya da e-posta, bu kişinin göremediği bir müşteride kayıtlı mı? Kimde olduğu söylenmez.
  if (yol === '/api/mukerrer' && y === 'POST') {
    await denemeSiniri(env, 'mukerrer|' + k.uid, 30); // numara numara tarama yapılamasın
    const b = await govde(req), rakam = s => String(s || '').replace(/\D/g, '').slice(-10), posta = s => String(s || '').trim().toLowerCase();
    const t = rakam(b.tel), e = posta(b.eposta);
    if (!t && !e) return json({ var: false });
    const { results } = await env.DB.prepare("SELECT * FROM kayit WHERE kol='clients' AND veri IS NOT NULL AND id<>?1").bind(String(b.id || '')).all();
    const ayni = results.map(satir).filter(r => !r.veri.silindi && ((t && rakam(r.veri.tel) === t) || (e && posta(r.veri.eposta) === e)));
    return json({ var: (await suz(env, k, ayni)).some(r => !r.veri) });
  }
  m = yol.match(/^\/api\/kayit\/([a-z]+)\/([^/]+)$/);
  if (m) {
    const kol = m[1], id = adresKimligi(m[2]);
    if (!(KOL.includes(kol) || (kol === 'settings' && (id === 'ofis' || id === 'ekip'))) || !ID.test(id)) throw new Hata(404, 'yok');
    if (y === 'PUT') return json(await suzTek(env, k, await kayitYaz(env, k, kol, id, await govde(req, EN_BUYUK_KAYIT + 1000))));
    if (y === 'DELETE' && kol !== 'settings') {
      yoneticiOl(k);
      const eski = await env.DB.prepare('SELECT veri FROM kayit WHERE kol=?1 AND id=?2').bind(kol, id).first();
      const r = await env.DB.prepare(`UPDATE kayit SET veri=NULL,surum=surum+1,sira=${SIRA} WHERE kol=?1 AND id=?2 RETURNING *`).bind(kol, id).first();
      if (!r) throw new Hata(404, 'yok');
      if (kol === 'listings' && eski?.veri) await ilanDosyalariniSil(env, JSON.parse(eski.veri));
      if (kol === 'tasks') await gorevYazildi(env, id, null, null);
      return json(satir(r));
    }
  }
  if (yol === '/api/paylasim') {
    if (y === 'GET') return json({ linkler: await linkler(env, k) });
    if (y === 'POST') {
      yetkiIste(k, 'paylas');
      const p = await linkAc(env, k, await govde(req), yaz);
      if (!p) throw new Hata(400, 'ilan_yok');
      return json(p);
    }
  }
  m = yol.match(/^\/api\/paylasim\/([^/]+)$/);
  if (m && y === 'DELETE') {
    const p = await linkOku(env, m[1]);
    if (!p) throw new Hata(404, 'yok');
    if (!k.yonetici && p.olusturan !== k.etiket) throw new Hata(403, 'yetki_yok');
    await env.DB.prepare(`UPDATE kayit SET veri=NULL,surum=surum+1,sira=${SIRA} WHERE kol='paylasim' AND id=?1`).bind(m[1]).run();
    return json({ tamam: true });
  }
  // Kişi kendi telefonunu, unvanını ve rozet rengini değiştirir; ad, rol ve yetki yöneticidedir
  if (yol === '/api/profil' && y === 'PUT') {
    const b = await govde(req), yeni = { tel: String(b.tel || '').trim().slice(0, 40), unvan: String(b.unvan || '').trim().slice(0, 60) };
    if (/^#[0-9a-f]{6}$/i.test(b.renk || '')) yeni.renk = b.renk;
    for (let i = 0; ; i++) {
      const e = await env.DB.prepare("SELECT * FROM kayit WHERE kol='settings' AND id='ekip'").first(), v = e && JSON.parse(e.veri), u = v?.uyeler?.find(a => a.id === k.danismanId);
      if (!u) throw new Hata(400, 'uye_yok');
      Object.assign(u, yeni);
      try { return json(await yaz(env, 'settings', 'ekip', v, e.surum)); } catch (x) { if (x.kod !== 'cakisma' || i > 3) throw x; }
    }
  }
  if (yol === '/api/ben' && y === 'PUT') {
    // Yalnızca kurucu, ekipteki hangi kişi olduğunu kendisi seçebilir
    if (!k.sahip) throw new Hata(403, 'yetki_yok');
    const d = String((await govde(req)).danismanId || '');
    if (d && !(await ekip(env)).some(a => a.id === d)) throw new Hata(400, 'gecersiz_istek');
    await env.DB.prepare('UPDATE user SET danismanId=?1 WHERE id=?2').bind(d, k.uid).run();
    return json({ tamam: true });
  }
  if (yol === '/api/kurtarma/kod') {
    // Diğer hesapların şifresini yönetici yeniler; kod yalnızca kurucu içindir
    if (!k.sahip) throw new Hata(403, 'yetki_yok');
    const id = kurtarmaId(k.uid);
    if (y === 'GET') return json({ tarih: (await env.DB.prepare('SELECT createdAt FROM verification WHERE id=?1').bind(id).first())?.createdAt || null });
    if (y === 'POST') {
      await denemeSiniri(env, 'kurtarma-kod|' + k.uid);
      const h = await env.DB.prepare("SELECT password FROM account WHERE userId=?1 AND providerId='credential'").bind(k.uid).first();
      if (!h || !(await sifreDogrula({ hash: h.password, password: String((await govde(req)).sifre || '') }))) throw new Hata(400, 'sifre_yanlis');
      const kod = rastgele('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 20), t = new Date().toISOString();
      await env.DB.prepare(`INSERT INTO verification(id,identifier,value,expiresAt,createdAt,updatedAt) VALUES(?1,?1,?2,'2199-01-01T00:00:00.000Z',?3,?3)
        ON CONFLICT(id) DO UPDATE SET value=?2,createdAt=?3,updatedAt=?3`).bind(id, await sifreOzeti(kod), t).run();
      return json({ kod: kod.match(/.{4}/g).join('-'), tarih: t });
    }
  }
  if (yol === '/api/hesaplar') {
    yoneticiOl(k);
    if (y === 'GET') {
      const { results } = await env.DB.prepare('SELECT id,name AS ad,email AS eposta,danismanId,sahip,sifreDegismeli,twoFactorEnabled AS ikiAdim,(SELECT MAX(updatedAt) FROM session WHERE userId=user.id) AS son FROM user').all();
      return json({ hesaplar: results.map(r => ({ ...r, sahip: !!r.sahip, sifreDegismeli: !!r.sifreDegismeli, ikiAdim: !!r.ikiAdim })) });
    }
    if (y === 'POST') {
      const b = await govde(req), uyeler = await ekip(env), uye = uyeler.find(a => a.id === b.danismanId);
      if (!uye) throw new Hata(400, 'uye_yok');
      if (await env.DB.prepare('SELECT 1 FROM user WHERE danismanId=?1').bind(uye.id).first()) throw new Hata(409, 'hesap_var');
      const sifre = geciciSifre(), eposta = epostaOku(b.eposta);
      // Ekipten çıkmış birinin eski hesabı aynı e-postayı tutmasın
      const eski = await env.DB.prepare('SELECT id,danismanId,sahip FROM user WHERE email=?1').bind(eposta).first();
      if (eski && !eski.sahip && !uyeler.some(a => a.id === eski.danismanId)) await hesapSil(env, eski.id);
      await hesapAc(auth, { ad: uye.ad, eposta, sifre, danismanId: uye.id, sifreDegismeli: true });
      return json({ eposta, sifre });
    }
  }
  m = yol.match(/^\/api\/hesaplar\/([^/]+)(\/sifre)?$/);
  if (m) {
    yoneticiOl(k);
    const h = await env.DB.prepare('SELECT id,email,sahip FROM user WHERE id=?1').bind(m[1]).first();
    if (!h) throw new Hata(404, 'yok');
    if (h.sahip) throw new Hata(403, 'kurucu_hesabi');
    if (y === 'POST' && m[2]) {
      const sifre = geciciSifre();
      await env.DB.batch([
        env.DB.prepare("UPDATE account SET password=?1 WHERE userId=?2 AND providerId='credential'").bind(await sifreOzeti(sifre), h.id),
        env.DB.prepare('UPDATE user SET sifreDegismeli=1 WHERE id=?1').bind(h.id),
        env.DB.prepare('DELETE FROM session WHERE userId=?1').bind(h.id),
        ...ikiAdimKapat(env, h.id),
      ]);
      return json({ eposta: h.email, sifre });
    }
    if (y === 'DELETE' && !m[2]) {
      await hesapSil(env, h.id);
      return json({ tamam: true });
    }
  }
  m = y === 'GET' && yol.match(/^\/api\/harita\/(\d{1,2})\/(\d{1,5})\/(\d{1,5})$/);
  if (m) { const r = await kareYanit(env, +m[1], +m[2], +m[3]); if (!r) throw new Hata(404, 'yok'); return r; }
  m = y === 'GET' && yol.match(/^\/api\/bolge\/([^/]+)$/);
  if (m) { const l = (await ilanlariOku(env, [adresKimligi(m[1])]))[0]; return resimYanit(l && await bolgeResmi(env, l[1].yer)); }
  if (yol === '/api/dosya' && y === 'POST') {
    const d = depo(env);
    if (Number(req.headers.get('content-length')) > EN_BUYUK_DOSYA) throw new Hata(413, 'too_large');
    const b = await req.arrayBuffer();
    if (b.byteLength > EN_BUYUK_DOSYA) throw new Hata(413, 'too_large');
    const t = tur(new Uint8Array(b));
    if (!t) throw new Hata(415, 'unsupported_type');
    const id = crypto.randomUUID().replace(/-/g, '');
    await d.put(id, b, { httpMetadata: { contentType: t }, customMetadata: { yukleyen: k.etiket } });
    await env.DB.prepare('INSERT INTO dosya(id,tur,boyut,yukleyen,tarih) VALUES(?1,?2,?3,?4,?5)').bind(id, t, b.byteLength, k.etiket, new Date().toISOString()).run();
    return json({ id, tur: t, boyut: b.byteLength });
  }
  if (yol === '/api/dosya' && y === 'GET') {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n,COALESCE(SUM(boyut),0) AS b FROM dosya').first();
    return json({ adet: r.n, boyut: r.b });
  }
  // Fotoğrafın kartlarda kullanılan küçük kopyası: aslının yanında '-k' ekiyle durur, kayıtlara yazılmaz.
  m = yol.match(/^\/api\/dosya\/([a-f0-9]{32})\/kucuk$/);
  if (m) {
    const d = depo(env), id = m[1], belge = await belgeDenetle(env, k, id);
    if (y === 'GET') {
      const kopya = belge ? null : await d.get(id + '-k'), o = kopya || await d.get(id);
      if (!o) throw new Hata(404, 'yok');
      return new Response(o.body, { headers: {
        'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'cache-control': kopya ? 'private, max-age=31536000, immutable' : 'no-store',
        'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", etag: o.httpEtag,
      } });
    }
    if (y === 'PUT') {
      const r = await env.DB.prepare('SELECT yukleyen,tur FROM dosya WHERE id=?1').bind(id).first();
      if (!r || !/^image\//.test(r.tur)) throw new Hata(404, 'yok');
      if (belge || (!k.yonetici && (r.yukleyen !== k.etiket || (await dosyaIlanlari(env, id)).some(v => !duzenleyebilir(k, 'listings', v, {}))))) throw new Hata(403, 'yetki_yok');
      if (Number(req.headers.get('content-length')) > EN_BUYUK_KUCUK) throw new Hata(413, 'too_large');
      const b = await req.arrayBuffer();
      if (b.byteLength > EN_BUYUK_KUCUK) throw new Hata(413, 'too_large');
      if (tur(new Uint8Array(b)) !== 'image/jpeg') throw new Hata(415, 'unsupported_type');
      await d.put(id + '-k', b, { httpMetadata: { contentType: 'image/jpeg' } });
      return json({ tamam: true });
    }
  }
  m = yol.match(/^\/api\/dosya\/([a-f0-9]{32})$/);
  if (m) {
    const d = depo(env);
    if (y === 'GET') {
      const belge = await belgeDenetle(env, k, m[1]), o = await d.get(m[1]);
      if (!o) throw new Hata(404, 'yok');
      const ct = o.httpMetadata?.contentType || 'application/octet-stream';
      return new Response(o.body, { headers: {
        'content-type': ct,
        // Belge tarayıcıda saklanmaz: ilan devredilince eski sorumlu açamasın
        'cache-control': belge || ct === 'application/pdf' ? 'no-store' : 'private, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", etag: o.httpEtag,
      } });
    }
    if (y === 'DELETE') {
      const r = await env.DB.prepare('SELECT yukleyen FROM dosya WHERE id=?1').bind(m[1]).first();
      if (!r) throw new Hata(404, 'yok');
      if (!k.yonetici && r.yukleyen !== k.etiket) throw new Hata(403, 'yetki_yok');
      // İlanda duran dosya silinmez, önce ilandan çıkarılır: devredilen ilanın fotoğrafını eski sorumlu, yanıtı kaybolan kaydın fotoğrafını geri alma (bos) silemesin
      if ((!k.yonetici || url.searchParams.has('bos')) && (await dosyaIlanlari(env, m[1])).length) throw new Hata(409, 'kullanimda');
      await d.delete([m[1], m[1] + '-k']);
      await env.DB.prepare('DELETE FROM dosya WHERE id=?1').bind(m[1]).run();
      return json({ tamam: true });
    }
  }
  throw new Hata(404, 'yok');
}

// Sayfada yalnızca index.html'in kendi betikleri çalışır: her birinin özeti kurala yazılır, araya giren kod ve etiket içi olaylar (onclick="…") çalışmaz
let kural;
const csp = async () => kural ||= [
  "default-src 'self'", "script-src 'self' " + (await Promise.all([...ARAYUZ.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(async m =>
    "'sha256-" + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1]))))) + "'"))).join(' '), "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "connect-src 'self' https://*.shbdn.com", "font-src 'self'",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');
// Müşterinin gördüğü sayfalar: betik çalışmaz, arama motorlarına ve başka sitelere kapalı
const musteriSayfasi = (h, durum = 200) => new Response(h, { status: durum, headers: {
  'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000',
} });
async function musteri(req, env, url) {
  if (req.method !== 'GET') return new Response(null, { status: 405 });
  if (url.pathname === '/sunum') {
    let k;
    try { k = await kisi(env, kimlik(env, url.origin), req); }
    catch (e) { if (e instanceof Hata) return Response.redirect(url.origin + '/', 302); throw e; }
    return musteriSayfasi(await sayfa(env, idler((url.searchParams.get('i') || '').split(',')), k.danismanId, f => '/api/dosya/' + f, i => '/api/bolge/' + encodeURIComponent(i)));
  }
  const b = url.pathname.match(/^\/p\/([^/]+)\/bolge-(\d{1,2})$/);
  if (b) {
    const p = LINK.test(b[1]) && await linkOku(env, b[1]), l = p && p.ilanlar[+b[2]] && (await ilanlariOku(env, [p.ilanlar[+b[2]]]))[0];
    return resimYanit(l && await bolgeResmi(env, l[1].yer));
  }
  const m = url.pathname.match(/^\/p\/([^/]+)(?:\/([a-f0-9]{32}))?$/);
  if (m && LINK.test(m[1])) {
    if (m[2]) {
      const o = await linkFotosu(env, m[1], m[2]);
      if (o) return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'cache-control': 'private, max-age=600', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; sandbox" } });
      return new Response(null, { status: 404 });
    }
    const p = await linkOku(env, m[1]);
    if (p) return musteriSayfasi(await sayfa(env, p.ilanlar, p.olusturan, f => `/p/${m[1]}/${f}`, i => `/p/${m[1]}/bolge-${p.ilanlar.indexOf(i)}`));
  }
  return musteriSayfasi(sayfaYok(), 404);
}
/* Uygulama olarak yükleme dosyaları (uygulama/ klasörü); girişten önce de açıktır */
const YUKLEME = {
  '/manifest.webmanifest': [TANIM, 'application/manifest+json; charset=utf-8'], '/sw.js': [SW, 'text/javascript; charset=utf-8'],
  '/harita.js': [HARITA, 'text/javascript; charset=utf-8'], '/adresler.js': [ADRESLER, 'text/javascript; charset=utf-8'],
  '/duzen.js': [DUZEN, 'text/javascript; charset=utf-8'],
  '/simge-192.png': [S192, 'image/png'], '/simge-512.png': [S512, 'image/png'], '/simge-dolu-512.png': [SDOLU, 'image/png'], '/simge-apple-180.png': [SAPPLE, 'image/png'], '/simge-rozet-96.png': [SROZET, 'image/png'],
};
// Arayüzün sürüm damgası: önbellek denetimi ve hata kayıtları için
const ozet = async v => [...new Uint8Array(await crypto.subtle.digest('SHA-256', typeof v === 'string' ? new TextEncoder().encode(v) : v)).slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
let etiket;
const surum = async () => etiket ||= await ozet(ARAYUZ);
// Uygulama yalnızca konumu ister (“Bulunduğum yeri kullan”)
const IZIN = 'geolocation=(self), camera=(), microphone=(), display-capture=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=()';
async function arayuz(req, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
  const y = Object.hasOwn(YUKLEME, url.pathname) && YUKLEME[url.pathname];
  if (y) {
    const e = y[2] ||= 'W/"' + await ozet(y[0]) + '"', h = { 'content-type': y[1], 'cache-control': y[1] === 'image/png' ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff', etag: e };
    return req.headers.get('if-none-match') === e ? new Response(null, { status: 304, headers: h }) : new Response(req.method === 'HEAD' ? null : y[0], { headers: h });
  }
  if (url.pathname !== '/' && url.pathname !== '/index.html') return new Response('Sayfa bulunamadı', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const es = 'W/"' + await surum() + '"';
  const h = {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: es,
    'content-security-policy': await csp(), 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
    'referrer-policy': 'same-origin', 'strict-transport-security': 'max-age=31536000', 'permissions-policy': IZIN,
  };
  if (req.headers.get('if-none-match') === es) return new Response(null, { status: 304, headers: h });
  return new Response(req.method === 'HEAD' ? null : ARAYUZ, { headers: h });
}

const hataYaz = async (env, e, yol) => {
  console.error(e && e.stack || e);
  try { await hataKaydet(env, 'Sunucu', { mesaj: (e && e.message) || String(e), ayrinti: e && e.stack, ekran: yol, surum: (await surum()).slice(0, 8) }); } catch (x) { /* kayıt tutulamadıysa yanıtı bozma */ }
};
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // Şifresiz adres güvenli adrese yönlenir (yerel sunucu dışında)
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) { url.protocol = 'https:'; return new Response(null, { status: 308, headers: { location: url.href } }); }
    const dis = url.pathname === '/sunum' || url.pathname.startsWith('/p/');
    if (!dis && !url.pathname.startsWith('/api/')) return arayuz(req, url);
    try { return await (dis ? musteri : api)(req, env, url); }
    catch (e) {
      if (e instanceof Hata) return json({ hata: e.kod, ...e.ek }, e.durum);
      ctx.waitUntil(hataYaz(env, e, req.method + ' ' + url.pathname.replace(/\/[^/]*\d[^/]*/g, '/…')));
      return json({ hata: 'sunucu_hatasi' }, 500);
    }
  },
  // wrangler.jsonc'deki zamanlar: her dakika hatırlatmalar, her sabah 08.30'da (TSİ) günün özeti
  async scheduled(olay, env) {
    try { await (olay.cron === '30 5 * * *' ? sabahOzeti : hatirlat)(env, await ekip(env), olay.scheduledTime); }
    catch (e) { await hataYaz(env, e, 'zamanlı iş ' + olay.cron); }
  },
};
