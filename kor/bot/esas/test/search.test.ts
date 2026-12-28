import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SearchIndex } from '../src/services/search.ts';
import { setup, tempDir } from './helper.ts';

test('axtarış: ən uyğun birinci gəlir, say məhduddur', () => {
  const index = new SearchIndex();
  index.put('n_1', 'a', 'note', 'kitabxana');
  index.put('n_2', 'a', 'note', 'kitab al');
  index.put('n_3', 'a', 'note', 'kitab, kitab, yenə kitab');
  index.put('n_4', 'b', 'note', 'kitab');
  assert.deepEqual(index.query('a', 'kitab').map((h) => h.id), ['n_3', 'n_2', 'n_1']);
  assert.deepEqual(index.query('a', 'kitab', 1).map((h) => h.id), ['n_3']);
});

test('axtarış: hərf fərqi və böyük hərf mane olmur', async () => {
  const { say } = setup();
  await say('/qeyd Şəkər və ÇAY al');
  assert.equal(await say('/axtar seker'), '1. [qeyd] Şəkər və ÇAY al');
  assert.equal(await say('/axtar çay'), '1. [qeyd] Şəkər və ÇAY al');
});

test('axtarış: iki hərfli söz də tapılır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd ev üçün boya', '/qeyd evlilik günü']);
  assert.equal(await say('/axtar ev'), '1. [qeyd] ev üçün boya');
});

test('axtarış: qeyd, xatırlatma və xərc birlikdə', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd maşın yağı', '/xatırlat sabah 10 maşın yu', '/xərc 40 maşın təmiri']);
  const text = await say('/axtar maşın');
  assert.match(text, /\[qeyd\] maşın yağı/);
  assert.match(text, /\[xatırlatma\] maşın yu/);
  assert.match(text, /\[xərc\] maşın təmiri/);
});

test('axtarış: nəticənin nömrəsi ilə silmək olur', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd köhnə telefon', '/axtar telefon', '/sil 1', '/hə']);
  assert.equal(await say('/axtar telefon'), '«telefon» tapılmadı.');
});

test('axtarış: silinən qeyd bot açılandan sonra da qayıtmır', async (t) => {
  const dataDir = tempDir(t);
  const first = setup({ dataDir });
  await first.sayAll(['/qeyd köhnə ünvan', '/qeyd təzə ünvan', '/axtar köhnə', '/sil 1', '/hə']);
  const second = setup({ dataDir });
  assert.equal(await second.say('/axtar ünvan'), '1. [qeyd] təzə ünvan');
});
