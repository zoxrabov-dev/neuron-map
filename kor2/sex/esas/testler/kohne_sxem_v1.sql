-- 1.0 buraxılışının bazası (öncəlik və itki faizi hələ yox idi)
CREATE TABLE xammal (kod TEXT PRIMARY KEY, ad TEXT NOT NULL, vahid TEXT NOT NULL,
    qiymet INTEGER NOT NULL, minimum REAL NOT NULL DEFAULT 0);
CREATE TABLE mehsul (kod TEXT PRIMARY KEY, ad TEXT NOT NULL,
    emek_deq REAL NOT NULL DEFAULT 0, yarimfabrikat INTEGER NOT NULL DEFAULT 0);
CREATE TABLE resept (mehsul_kod TEXT NOT NULL REFERENCES mehsul (kod), hisse_kod TEXT NOT NULL,
    miqdar REAL NOT NULL CHECK (miqdar > 0), PRIMARY KEY (mehsul_kod, hisse_kod));
CREATE TABLE partiya (id INTEGER PRIMARY KEY, xammal_kod TEXT NOT NULL REFERENCES xammal (kod),
    qalan REAL NOT NULL, qiymet INTEGER NOT NULL, giris_tarixi TEXT NOT NULL,
    menbe TEXT NOT NULL DEFAULT 'alis');
CREATE TABLE hereket (id INTEGER PRIMARY KEY, nov TEXT NOT NULL, kod TEXT NOT NULL,
    miqdar REAL NOT NULL, mebleg INTEGER NOT NULL DEFAULT 0, sifaris_kod TEXT, tarix TEXT NOT NULL);
CREATE TABLE ayrilma (sifaris_kod TEXT NOT NULL, xammal_kod TEXT NOT NULL, miqdar REAL NOT NULL,
    PRIMARY KEY (sifaris_kod, xammal_kod));
CREATE TABLE sifaris (kod TEXT PRIMARY KEY, mehsul_kod TEXT NOT NULL REFERENCES mehsul (kod),
    say INTEGER NOT NULL CHECK (say > 0), musteri TEXT NOT NULL DEFAULT '', son_tarix TEXT NOT NULL,
    veziyyet TEXT NOT NULL DEFAULT 'qaralama', yaradildi TEXT NOT NULL, qeyd TEXT NOT NULL DEFAULT '{}');
CREATE TABLE hazir_mal (mehsul_kod TEXT PRIMARY KEY REFERENCES mehsul (kod), say INTEGER NOT NULL);
CREATE TABLE yoxlama (id INTEGER PRIMARY KEY, sifaris_kod TEXT NOT NULL REFERENCES sifaris (kod),
    tarix TEXT NOT NULL, yoxlanan INTEGER NOT NULL, zay INTEGER NOT NULL, qerar TEXT NOT NULL);
CREATE TABLE bildiris (id INTEGER PRIMARY KEY, kod TEXT NOT NULL, metn TEXT NOT NULL,
    bagli INTEGER NOT NULL DEFAULT 0);

INSERT INTO xammal VALUES ('taxta', 'Taxta lövhə', 'm2', 2400, 10);
INSERT INTO mehsul VALUES ('masa', 'Masa', 90, 0);
INSERT INTO partiya (xammal_kod, qalan, qiymet, giris_tarixi) VALUES ('taxta', 12.5, 2300, '2026-01-15');
INSERT INTO sifaris (kod, mehsul_kod, say, son_tarix, yaradildi)
    VALUES ('S-2026-0041', 'masa', 2, '2026-02-01', '2026-01-20');
PRAGMA user_version = 1;
