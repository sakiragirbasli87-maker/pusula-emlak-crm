// Telefona hatırlatma (Web Push). Bildirim metni, yalnızca kişinin kendi cihazının açabileceği biçimde şifrelenir (RFC 8291);
// Google, Apple ya da Mozilla'nın aktarma sunucusu içeriği göremez.
import { createECDH } from 'node:crypto';

const enc = new TextEncoder();
const u64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const c64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const birlestir = (...p) => { const o = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
async function hkdf(tuz, ana, bilgi, n) {
  const k = await crypto.subtle.importKey('raw', ana, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: tuz, info: bilgi }, k, n * 8));
}

// Gönderen anahtarı giriş sırrından türetilir; ayrıca saklanacak bir sır yoktur
let vapid;
async function anahtar(env) {
  if (vapid) return vapid;
  const e = createECDH('prime256v1');
  e.setPrivateKey(await hkdf(enc.encode('pusula'), enc.encode(env.BETTER_AUTH_SECRET), enc.encode('bildirim gönderen anahtarı v1'), 32));
  const acik = new Uint8Array(e.getPublicKey()), d = new Uint8Array(32), oz = e.getPrivateKey();
  d.set(oz, 32 - oz.length);
  const jwk = { kty: 'EC', crv: 'P-256', d: u64(d), x: u64(acik.slice(1, 33)), y: u64(acik.slice(33)) };
  const k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return vapid = { acik: u64(acik), k };
}
export const acikAnahtar = async env => (await anahtar(env)).acik;

async function sifrele(abone, metin) {
  const alici = c64(abone.anahtar), gizli = c64(abone.gizli), tuz = crypto.getRandomValues(new Uint8Array(16));
  const cift = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ben = new Uint8Array(await crypto.subtle.exportKey('raw', cift.publicKey));
  const acik = await crypto.subtle.importKey('raw', alici, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ortak = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: acik }, cift.privateKey, 256));
  const ikm = await hkdf(gizli, ortak, birlestir(enc.encode('WebPush: info\0'), alici, ben), 32);
  const cek = await hkdf(tuz, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(tuz, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const govde = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, birlestir(enc.encode(metin), new Uint8Array([2]))));
  return birlestir(tuz, new Uint8Array([0, 0, 16, 0, ben.length]), ben, govde);
}
/** Gönderir; 'tamam', 'yok' (abonelik artık geçersiz) ya da 'sonra' (geçici sorun) döner. */
async function yolla(env, abone, veri) {
  const { acik, k } = await anahtar(env), hedef = new URL(abone.adres);
  const kafa = u64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + u64(enc.encode(JSON.stringify({ aud: hedef.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://pusula.sakiragirbasli87.workers.dev' })));
  const imza = u64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(kafa)));
  try {
    const r = await fetch(abone.adres, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), body: await sifrele(abone, JSON.stringify(veri)), headers: {
      authorization: `vapid t=${kafa}.${imza}, k=${acik}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high' } });
    if (r.ok) return 'tamam';
    if ([400, 401, 403, 404, 410].includes(r.status)) return 'yok';
    return 'sonra';
  } catch (e) { return 'sonra'; }
}

// Yalnızca tarayıcıların bilinen aktarma sunucularına istek atılır
const ADRES = /^https:\/\/((fcm\.googleapis\.com|[a-z0-9-]+\.google\.com)\/(fcm|wp)|([a-z0-9-]+\.)?push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const YEREL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/; // yalnızca geliştirme ve test
const EN_COK_CIHAZ = 10;
/** Cihazı kaydeder. Kayıt oturuma bağlıdır: çıkış yapılınca, şifre sıfırlanınca ya da oturum bitince bildirim de kesilir. */
export async function aboneKaydet(env, uid, oturum, b, kok) {
  const adres = String(b.adres || ''), anahtar_ = String(b.anahtar || ''), gizli = String(b.gizli || '');
  if (adres.length > 1000 || !(ADRES.test(adres) || (YEREL.test(kok) && YEREL.test(adres)))) return false;
  try { const a = c64(anahtar_); if (a.length !== 65 || a[0] !== 4 || c64(gizli).length !== 16) return false; } catch (e) { return false; }
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO abone(adres,uid,oturum,anahtar,gizli,sabah,tarih) VALUES(?1,?2,?3,?4,?5,?6,?7)
      ON CONFLICT(adres) DO UPDATE SET uid=?2,oturum=?3,anahtar=?4,gizli=?5,sabah=?6`).bind(adres, uid, oturum, anahtar_, gizli, b.sabah ? 1 : 0, new Date().toISOString()),
    env.DB.prepare('DELETE FROM abone WHERE uid=?1 AND adres NOT IN (SELECT adres FROM abone WHERE uid=?1 ORDER BY tarih DESC LIMIT ?2)').bind(uid, EN_COK_CIHAZ),
  ]);
  return true;
}
export const aboneSil = (env, uid, adres) => env.DB.prepare('DELETE FROM abone WHERE uid=?1 AND adres=?2').bind(uid, String(adres || '')).run();

// Oturumu süren kişilerin cihazları; ekipten çıkan ya da girişi durdurulan kişiye gönderilmez
async function cihazlar(env, uyeler, kosul = '1', ...deger) {
  const { results } = await env.DB.prepare(`SELECT a.*,u.danismanId,u.sahip FROM abone a JOIN session s ON s.id=a.oturum AND s.userId=a.uid JOIN user u ON u.id=a.uid
    WHERE julianday(s.expiresAt)>julianday('now') AND ${kosul}`).bind(...deger).all();
  return results.filter(r => { const u = uyeler.find(x => x.id === r.danismanId); return r.sahip || (u && !u.durdu); });
}
async function herkese(env, liste, veri) {
  const s = await Promise.all(liste.map(async a => [a, await yolla(env, a, veri)])), olu = s.filter(x => x[1] === 'yok').map(x => x[0].adres);
  if (olu.length) await env.DB.prepare('DELETE FROM abone WHERE adres IN (SELECT value FROM json_each(?1))').bind(JSON.stringify(olu)).run();
  return { tamam: s.filter(x => x[1] === 'tamam').length, sonra: s.filter(x => x[1] === 'sonra').length };
}
export const deneme = async (env, uyeler, uid, adres) => herkese(env, await cihazlar(env, uyeler, 'a.uid=?1 AND a.adres=?2', uid, String(adres || '')), { b: 'Pusula', m: 'Bildirimler bu cihazda çalışıyor.', e: 'deneme' });

/* ---------- görev hatırlatmaları ---------- */
// index.html'deki REM_MIN ile aynı olmalı
const DAKIKA = { Zamanında: 0, '15 dk önce': 15, '1 saat önce': 60, '1 gün önce': 1440 };
const vakit = t => { const g = String(t.tarih || '').slice(0, 10), s = /^\d{2}:\d{2}$/.test(t.saat || '') ? t.saat : '09:00'; const v = /^\d{4}-\d{2}-\d{2}$/.test(g) ? Date.parse(`${g}T${s}:00+03:00`) : NaN; return Number.isFinite(v) ? v : null; };
/** Görevin hatırlatılacağı an (ms); hatırlatma yoksa null */
export function hatirlatmaAni(t) {
  if (!t || t.silindi || t.tamam || !Object.hasOwn(DAKIKA, t.hatirlatma || '')) return null;
  const v = vakit(t);
  return v == null ? null : v - DAKIKA[t.hatirlatma] * 60000;
}
/** Görev yazılınca (önceki ve yeni hâliyle): hatırlatma sıraya girer, vakti değişmişse yenilenir, görev bitmiş ya da silinmişse kalkar. */
export async function gorevYazildi(env, id, once, veri) {
  if (once && ['tarih', 'saat', 'hatirlatma', 'tamam', 'silindi'].every(a => (once[a] || '') === ((veri || {})[a] || ''))) return;
  const simdi = Date.now(); let z = hatirlatmaAni(veri);
  // Hatırlatma vakti geçmiş ama işin saati gelmemişse işin saatinde hatırlatılır
  if (z != null && z <= simdi) z = vakit(veri) > simdi ? vakit(veri) : null;
  if (z == null) await env.DB.prepare('DELETE FROM hatirlatma WHERE gorev=?1').bind(id).run();
  else await env.DB.prepare('INSERT INTO hatirlatma(gorev,zaman) VALUES(?1,?2) ON CONFLICT(gorev) DO UPDATE SET zaman=?2,deneme=0').bind(id, z).run();
}
const gunYaz = ms => new Date(ms + 3 * 36e5).toISOString().slice(0, 10);
function neZaman(t, simdi) {
  const v = vakit(t), g = gunYaz(v), s = t.saat ? ' ' + t.saat : '';
  if (g === gunYaz(simdi)) return 'Bugün' + s;
  if (g === gunYaz(simdi + 864e5)) return 'Yarın' + s;
  return g.split('-').reverse().join('.') + s;
}
/** Vakti gelen hatırlatmaları gönderir. Satır önce silinir: aynı hatırlatma iki kez gitmez. Sorgu sayısı hatırlatma sayısıyla artmaz. */
export async function hatirlat(env, uyeler, simdi = Date.now()) {
  const { results } = await env.DB.prepare('DELETE FROM hatirlatma WHERE gorev IN (SELECT gorev FROM hatirlatma WHERE zaman<=?1 ORDER BY zaman LIMIT 100) RETURNING *').bind(simdi).all();
  const sira = new Map(results.filter(h => h.zaman > simdi - 2 * 36e5).map(h => [h.gorev, h])); // sunucu uzun süre çalışmadıysa saati geçmiş hatırlatma gitmez
  if (!sira.size) return 0;
  const g = (await env.DB.prepare("SELECT id,veri FROM kayit WHERE kol='tasks' AND veri IS NOT NULL AND id IN (SELECT value FROM json_each(?1))").bind(JSON.stringify([...sira.keys()])).all()).results
    .map(r => ({ id: r.id, ...JSON.parse(r.veri) })).filter(t => hatirlatmaAni(t) != null).sort((a, b) => vakit(a) - vakit(b));
  const c = g.length ? await cihazlar(env, uyeler) : [], kisiler = new Map(), yine = [];
  for (const t of g) { const kim = t.danismanId || t.olusturan || ''; kisiler.set(kim, [...(kisiler.get(kim) || []), t]); }
  await Promise.all([...kisiler].map(async ([kim, isler]) => {
    const benim = c.filter(a => a.danismanId === kim || 'u:' + a.uid === kim); if (!benim.length) return;
    const tek = isler.length === 1 && isler[0];
    const s = await herkese(env, benim, tek ? { b: neZaman(tek, simdi) + ' · ' + (tek.tur || 'Görev'), m: String(tek.baslik || 'Görev').slice(0, 160), g: tek.id, e: 'g-' + tek.id }
      : { b: isler.length + ' iş için hatırlatma', m: isler.slice(0, 4).map(t => neZaman(t, simdi) + ' · ' + String(t.baslik || 'Görev').slice(0, 60)).join('\n') + (isler.length > 4 ? `\nve ${isler.length - 4} iş daha` : ''), e: 'g-' + isler[0].id });
    if (s.sonra && !s.tamam) for (const t of isler) if (sira.get(t.id).deneme < 3) yine.push([t.id, sira.get(t.id).deneme + 1]);
  }));
  if (yine.length) await env.DB.batch(yine.map(([id, n]) => env.DB.prepare('INSERT INTO hatirlatma(gorev,zaman,deneme) VALUES(?1,?2,?3) ON CONFLICT(gorev) DO NOTHING').bind(id, simdi + 60000, n)));
  return g.length;
}
/** Her sabah: bugünkü ve gecikmiş açık görevlerin özeti. Görevi olmayana gönderilmez. */
export async function sabahOzeti(env, uyeler, simdi = Date.now()) {
  const c = await cihazlar(env, uyeler, 'a.sabah=1');
  if (!c.length) return 0;
  const bugun = gunYaz(simdi), { results } = await env.DB.prepare(`SELECT json_extract(veri,'$.danismanId') AS d,json_extract(veri,'$.olusturan') AS o,json_extract(veri,'$.tarih') AS t,json_extract(veri,'$.saat') AS s,json_extract(veri,'$.baslik') AS b
    FROM kayit WHERE kol='tasks' AND veri IS NOT NULL AND COALESCE(json_extract(veri,'$.tamam'),0)=0 AND COALESCE(json_extract(veri,'$.silindi'),0)=0 AND json_extract(veri,'$.tarih')<=?1 AND json_extract(veri,'$.tarih')>='1'`).bind(bugun).all();
  let n = 0;
  await env.DB.prepare('DELETE FROM abone WHERE oturum NOT IN (SELECT id FROM session)').run();
  for (const uid of new Set(c.map(x => x.uid))) {
    const l = c.filter(x => x.uid === uid), ben = [l[0].danismanId, 'u:' + uid], is = results.filter(r => ben.includes(r.d || r.o));
    const bg = is.filter(r => r.t === bugun).sort((a, b) => String(a.s || '99').localeCompare(String(b.s || '99'))), gec = is.length - bg.length;
    if (!is.length) continue;
    const ilk = bg.slice(0, 3).map(r => (r.s ? r.s + ' ' : '') + String(r.b || 'Görev').slice(0, 60)).join('\n');
    await herkese(env, l, { b: bg.length ? `Bugün ${bg.length} işiniz var` : 'Geciken işleriniz var', m: [ilk, bg.length > 3 ? `ve ${bg.length - 3} iş daha` : '', gec ? `${gec} iş gecikmiş` : ''].filter(Boolean).join('\n'), e: 'sabah' });
    n++;
  }
  return n;
}
