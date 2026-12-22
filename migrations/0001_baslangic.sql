-- Giriş tabloları (araclar/semayaz.mjs ile üretildi)
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null, "danismanId" text, "sahip" integer, "sifreDegismeli" integer);

create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

-- Uygulama kayıtları: her kayıt bir JSON belgesi. sira, eşitleme için artan genel sayaç; veri NULL ise kalıcı silinmiş.
CREATE TABLE kayit (
  kol TEXT NOT NULL,
  id TEXT NOT NULL,
  veri TEXT,
  surum INTEGER NOT NULL,
  sira INTEGER NOT NULL,
  PRIMARY KEY (kol, id)
) WITHOUT ROWID;
CREATE UNIQUE INDEX kayit_sira ON kayit(sira);
CREATE UNIQUE INDEX user_danisman ON user(danismanId) WHERE danismanId IS NOT NULL AND danismanId <> '';

CREATE TABLE dosya (
  id TEXT PRIMARY KEY,
  tur TEXT NOT NULL,
  boyut INTEGER NOT NULL,
  yukleyen TEXT NOT NULL,
  tarih TEXT NOT NULL
);
