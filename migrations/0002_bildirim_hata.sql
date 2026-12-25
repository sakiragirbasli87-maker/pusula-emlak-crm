-- Telefona hatırlatma: bildirime izin veren cihazlar. oturum, session.id'dir; oturum kapanınca o cihaza bildirim gitmez.
CREATE TABLE abone (
  adres TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  oturum TEXT NOT NULL,
  anahtar TEXT NOT NULL,
  gizli TEXT NOT NULL,
  sabah INTEGER NOT NULL DEFAULT 0,
  tarih TEXT NOT NULL
);
CREATE INDEX abone_uid ON abone(uid);

-- Vakti bekleyen görev hatırlatmaları (zaman: ms). Gönderilince satır silinir.
CREATE TABLE hatirlatma (
  gorev TEXT PRIMARY KEY,
  zaman INTEGER NOT NULL,
  deneme INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX hatirlatma_zaman ON hatirlatma(zaman);

-- Bu sürümden önce girilmiş, vakti gelmemiş hatırlatmalar
INSERT INTO hatirlatma(gorev,zaman)
SELECT id,z FROM (
  SELECT id,(unixepoch(json_extract(veri,'$.tarih')||'T'||COALESCE(NULLIF(json_extract(veri,'$.saat'),''),'09:00')||':00+03:00')
    -60*CASE json_extract(veri,'$.hatirlatma') WHEN 'Zamanında' THEN 0 WHEN '15 dk önce' THEN 15 WHEN '1 saat önce' THEN 60 WHEN '1 gün önce' THEN 1440 END)*1000 AS z
  FROM kayit WHERE kol='tasks' AND veri IS NOT NULL AND json_extract(veri,'$.silindi') IS NULL AND COALESCE(json_extract(veri,'$.tamam'),0)=0
) WHERE z>unixepoch()*1000;

-- Hata takibi: ekranda ya da sunucuda oluşan beklenmedik hatalar. Aynı hata tek satırda sayılır.
CREATE TABLE hata (
  iz TEXT PRIMARY KEY,
  yer TEXT NOT NULL,
  mesaj TEXT NOT NULL,
  ayrinti TEXT NOT NULL,
  surum TEXT NOT NULL,
  adet INTEGER NOT NULL,
  ilk TEXT NOT NULL,
  son TEXT NOT NULL
) WITHOUT ROWID;
CREATE INDEX hata_son ON hata(son);
