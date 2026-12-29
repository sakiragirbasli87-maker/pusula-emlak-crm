// Hata takibi: ekranda ya da sunucuda oluşan beklenmedik hatalar. Kişi ve kayıt bilgisi tutulmaz; e-posta ve uzun sayılar silinerek yazılır.
const enc = new TextEncoder();
const temiz = (s, n) => String(s ?? '').replace(/[^\s@"'<>()]+@[^\s@"'<>()]+\.[^\s@"'<>()]+/g, '[e-posta]').replace(/\d(?:[\s().-]?\d){6,}/g, '[sayı]').slice(0, n);
// Sürüm kodu sayfanın özetidir (8 haneli); bazen yalnızca rakamdan oluşur, telefon numarası sanılıp silinmesin
const surumYaz = s => /^[0-9a-f]{8}$/.test(s) ? s : temiz(s, 40);
const EN_COK = 200, GUN = 30;

export async function hataKaydet(env, yer, b) {
  const mesaj = temiz(b.mesaj, 300) || 'Bilinmeyen hata', yigin = temiz(b.ayrinti, 1500);
  const ayrinti = [['Ekran', b.ekran], ['Pencere', b.pencere], ['Cihaz', b.cihaz], ['Boyut', b.boyut]].filter(x => x[1]).map(x => x[0] + ': ' + temiz(x[1], 250)).concat(yigin || []).join('\n');
  const ilkYer = (yigin.match(/\bat .+|@.+:\d+/) || [''])[0];
  const iz = [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(yer + '|' + mesaj + '|' + ilkYer)))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  const simdi = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO hata(iz,yer,mesaj,ayrinti,surum,adet,ilk,son) VALUES(?1,?2,?3,?4,?5,1,?6,?6)
      ON CONFLICT(iz) DO UPDATE SET adet=adet+1,son=?6,ayrinti=?4,surum=?5`).bind(iz, yer, mesaj, ayrinti, surumYaz(b.surum), simdi),
    env.DB.prepare('DELETE FROM hata WHERE son<?1 OR iz NOT IN (SELECT iz FROM hata ORDER BY son DESC LIMIT ?2)').bind(new Date(Date.now() - GUN * 864e5).toISOString(), EN_COK),
  ]);
}
export const hatalar = async env => (await env.DB.prepare('SELECT * FROM hata ORDER BY son DESC LIMIT 50').all()).results;
export const hataTemizle = env => env.DB.prepare('DELETE FROM hata').run();
