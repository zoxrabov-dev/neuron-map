import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { ayar } from '../src/ayar.js';
import { t } from '../src/dil.js';
import { jsonOxu, jsonYaz, metnYaz, siyahi } from '../src/ortaq/fayl.js';
import { nomreDuzelt, qacir, sade, telefonDuzelt, telefonGoster } from '../src/ortaq/metn.js';
import { cemle, faiz, formatla, oxu as pulOxu } from '../src/ortaq/pul.js';
import { ayElave, ferqGun, goster, oxu, vaxtYaz } from '../src/ortaq/tarix.js';
import { muveqqetiQovluq } from './komek/app.mjs';

describe('pul', () => {
  it('manat və qəpiyi vergüllə ayırır', () => {
    assert.equal(formatla(1250), '12,50 ₼');
    assert.equal(formatla(5), '0,05 ₼');
  });

  it('minlikləri aralı yazır', () => {
    assert.match(formatla(123_456_789), /^1\s234\s567,89 ₼$/);
  });

  it('mənfi və işarəsiz məbləğ', () => {
    assert.equal(formatla(-4000, { isare: false }), '-40,00');
  });

  it('yazdığını geri oxuyur', () => {
    for (const q of [0, 99, 123_450, 98_765_432]) assert.equal(pulOxu(formatla(q)), q);
  });

  it('pul olmayan mətni oxumur', () => {
    assert.ok(Number.isNaN(pulOxu('beş manat')));
    assert.ok(Number.isNaN(pulOxu('1,234')));
  });

  it('faiz tam qəpiyə yuvarlaqlaşır, cəm sahəyə görə toplanır', () => {
    assert.equal(faiz(1250, 18), 225);
    assert.equal(faiz(999, 10), 100);
    assert.equal(cemle([{ q: 3 }, { q: 4 }], (x) => x.q), 7);
  });
});

describe('tarix', () => {
  it('yazılan vaxt eyni ana oxunur', () => {
    const d = new Date(2026, 2, 5, 14, 20);
    assert.equal(oxu(vaxtYaz(d)).getTime(), d.getTime());
  });

  it('ay əlavə olunanda ayın sonu aşılmır', () => {
    assert.equal(ayElave('2026-01-31', 1), '2026-02-28');
    assert.equal(ayElave('2026-11-15', 3), '2027-02-15');
  });

  it('gün fərqi saatdan asılı deyil', () => {
    assert.equal(ferqGun('2026-03-05 23:50', '2026-03-06 00:10'), 1);
    assert.equal(ferqGun('2026-02-27', '2026-03-02'), 3);
  });

  it('ekranda gün.ay.il kimi görünür', () => {
    assert.equal(goster('2026-03-05 14:20'), '05.03.2026');
  });

  it('pozuq tarix oxunmur', () => {
    assert.equal(oxu('sabah'), null);
  });
});

describe('metn', () => {
  it('sadə şəkil: kiçik hərf, işarəsiz hərf, tək boşluq', () => {
    assert.equal(sade('  Ön   GÜZGÜ çöl '), 'on guzgu col');
    assert.equal(sade(null), '');
  });

  it('maşın nömrəsi bir şəklə gəlir', () => {
    assert.equal(nomreDuzelt('10ab123'), '10-AB-123');
    assert.equal(nomreDuzelt(' 77 ZZ-001 '), '77-ZZ-001');
    assert.equal(nomreDuzelt('ABC-1'), null);
  });

  it('telefon bir şəklə gəlir', () => {
    for (const x of ['050 123 45 67', '+994501234567', '994-50-123-45-67']) assert.equal(telefonDuzelt(x), '+994501234567');
    assert.equal(telefonDuzelt('12345'), null);
  });

  it('telefon oxunaqlı göstərilir', () => {
    assert.equal(telefonGoster('+994501234567'), '050 123 45 67');
  });

  it('HTML işarələri qaçırılır', () => {
    assert.equal(qacir('<b>&"'), '&#60;b&#62;&#38;&#34;');
  });
});

describe('dil və ayar', () => {
  it('mətnə dəyər qoyulur, olmayan açar özü qayıdır', () => {
    assert.equal(t('az', 'faktura.basliq', { nomre: '7' }), 'Faktura № 7');
    assert.equal(t('ru', 'faktura.basliq', { nomre: '7' }), 'Счёт № 7');
    assert.equal(t('az', 'belə.açar'), 'belə.açar');
  });

  it('naməlum dildə azərbaycanca cavab verir', () => {
    assert.equal(t('en', 'merhele.hazir'), 'Hazırdır');
  });

  it('iki dilin açarları və yer adları eynidir', () => {
    const [az, ru] = ['az', 'ru'].map((d) => JSON.parse(readFileSync(new URL(`../metn/${d}.json`, import.meta.url), 'utf8')));
    const yerler = (m) => [...m.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();
    assert.deepEqual(Object.keys(ru).sort(), Object.keys(az).sort());
    for (const acar of Object.keys(az)) assert.deepEqual(yerler(ru[acar]), yerler(az[acar]), acar);
  });

  it('ayar nöqtəli açarla oxunur, yoxdursa əvəz qayıdır', () => {
    assert.equal(ayar('qiymet.edv'), 18);
    assert.equal(ayar('qiymet.yoxdur', 7), 7);
    assert.equal(ayar('servis.ad.uzunluq'), undefined);
  });
});

describe('fayl', () => {
  it('json yazılıb geri oxunur, fayl yoxdursa ilkin qayıdır', (t) => {
    const yol = join(muveqqetiQovluq(t), 'ic', 'hal.json');
    assert.deepEqual(jsonOxu(yol, { a: 0 }), { a: 0 });
    jsonYaz(yol, { a: 1, ad: 'Vüqar' });
    assert.deepEqual(jsonOxu(yol), { a: 1, ad: 'Vüqar' });
  });

  it('siyahı naxışa görə süzülür və sıralanır', (t) => {
    const q = muveqqetiQovluq(t);
    for (const ad of ['b-2.txt', 'a.log', 'b-1.txt']) metnYaz(join(q, ad), 'x');
    assert.deepEqual(siyahi(q, /\.txt$/), ['b-1.txt', 'b-2.txt']);
    assert.deepEqual(siyahi(join(q, 'yoxdur'), /./), []);
  });
});
