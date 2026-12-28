-- Gün 'YYYY-MM-DD', vaxt 'YYYY-MM-DDTHH:MM', məbləğ qəpiklə.

CREATE TABLE IF NOT EXISTS otaq (
  nomre    TEXT PRIMARY KEY,
  nov      TEXT NOT NULL,
  mertebe  INTEGER NOT NULL,
  hal      TEXT NOT NULL DEFAULT 'temiz'
           CHECK (hal IN ('temiz', 'cirkli', 'temizlenir', 'xarab'))
);

-- Rəhbərin əl ilə qoyduğu qiymətlər.
CREATE TABLE IF NOT EXISTS tarif_istisna (
  nov     TEXT NOT NULL,
  gun     TEXT NOT NULL,
  qiymet  INTEGER NOT NULL,
  PRIMARY KEY (nov, gun)
);

CREATE TABLE IF NOT EXISTS qonaq (
  id       INTEGER PRIMARY KEY,
  ad       TEXT NOT NULL,
  telefon  TEXT NOT NULL UNIQUE,
  eposta   TEXT,
  dil      TEXT NOT NULL DEFAULT 'az'
);

CREATE TABLE IF NOT EXISTS bron (
  id          INTEGER PRIMARY KEY,
  kod         TEXT NOT NULL UNIQUE,
  qonaq_id    INTEGER NOT NULL REFERENCES qonaq (id),
  nov         TEXT NOT NULL,
  otaq_nomre  TEXT REFERENCES otaq (nomre),
  giris       TEXT NOT NULL,
  cixis       TEXT NOT NULL,
  nefer       INTEGER NOT NULL DEFAULT 1,
  hal         TEXT NOT NULL DEFAULT 'tesdiq'
              CHECK (hal IN ('gozleyir', 'tesdiq', 'iceride', 'cixib', 'legv', 'gelmedi')),
  menbe       TEXT NOT NULL DEFAULT 'resepsion',
  yekun       INTEGER NOT NULL,
  yaradildi   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bron_gece (
  bron_id  INTEGER NOT NULL REFERENCES bron (id),
  gun      TEXT NOT NULL,
  qiymet   INTEGER NOT NULL,
  PRIMARY KEY (bron_id, gun)
);

CREATE TABLE IF NOT EXISTS hesab_setri (
  id       INTEGER PRIMARY KEY,
  bron_id  INTEGER NOT NULL REFERENCES bron (id),
  gun      TEXT NOT NULL,
  nov      TEXT NOT NULL,
  tesvir   TEXT NOT NULL DEFAULT '',
  mebleg   INTEGER NOT NULL,
  UNIQUE (bron_id, gun, nov, tesvir)
);

CREATE TABLE IF NOT EXISTS odenis (
  id       INTEGER PRIMARY KEY,
  bron_id  INTEGER NOT NULL REFERENCES bron (id),
  usul     TEXT NOT NULL,
  mebleg   INTEGER NOT NULL,
  istinad  TEXT UNIQUE,
  vaxt     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS faktura (
  nomre    INTEGER PRIMARY KEY,
  bron_id  INTEGER NOT NULL UNIQUE REFERENCES bron (id),
  tarix    TEXT NOT NULL,
  cem      INTEGER NOT NULL,
  edv      INTEGER NOT NULL,
  fayl     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS temizlik (
  id          INTEGER PRIMARY KEY,
  otaq_nomre  TEXT NOT NULL REFERENCES otaq (nomre),
  sebeb       TEXT NOT NULL,
  oncelik     INTEGER NOT NULL,
  hal         TEXT NOT NULL DEFAULT 'gozleyir',
  xadime      TEXT,
  yaradildi   TEXT NOT NULL,
  bitdi       TEXT
);

CREATE TABLE IF NOT EXISTS mesaj (
  id       INTEGER PRIMARY KEY,
  bron_id  INTEGER NOT NULL REFERENCES bron (id),
  nov      TEXT NOT NULL,
  kanal    TEXT NOT NULL,
  metn     TEXT NOT NULL,
  hal      TEXT NOT NULL DEFAULT 'gozleyir',
  vaxt     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS is_novbesi (
  id     INTEGER PRIMARY KEY,
  ad     TEXT NOT NULL,
  veri   TEXT NOT NULL,
  vaxt   TEXT NOT NULL,
  cehd   INTEGER NOT NULL DEFAULT 0,
  hal    TEXT NOT NULL DEFAULT 'gozleyir',
  xeta   TEXT
);

-- gun — iş günü: gecə saat 1-də baş verən hadisə hələ dünənə yazılır.
CREATE TABLE IF NOT EXISTS jurnal (
  id       INTEGER PRIMARY KEY,
  gun      TEXT NOT NULL,
  vaxt     TEXT NOT NULL,
  hadise   TEXT NOT NULL,
  bron_id  INTEGER
);

CREATE TABLE IF NOT EXISTS gun_hesabati (
  gun      TEXT PRIMARY KEY,
  melumat  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saygac (
  ad     TEXT PRIMARY KEY,
  deyer  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS veziyyet (
  acar   TEXT PRIMARY KEY,
  deyer  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS bron_gunler ON bron (giris, cixis);
CREATE INDEX IF NOT EXISTS setir_gun ON hesab_setri (gun, nov);
CREATE INDEX IF NOT EXISTS is_vaxt ON is_novbesi (hal, vaxt);
