import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './helper.ts';

test('qeyd: yazılır və siyahıda təzədən köhnəyə çıxır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd süd al', '/note çörək al']);
  assert.equal(await say('/qeydlər'), '2 qeyd\n1. çörək al\n2. süd al');
});

test('qeyd: ingiliscə say düz yazılır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/lang en', '/note milk']);
  assert.match(await say('/notes'), /^1 note\n/);
  await say('/note bread');
  assert.match(await say('/notes'), /^2 notes\n/);
});

test('qeyd: etiketə görə süzülür', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd lampa #Ev', '/qeyd hesabat #iş', '/qeyd boya #ev']);
  assert.equal(await say('/qeydlər #ev'), '2 qeyd\n1. boya #ev\n2. lampa #Ev');
});

test('qeyd: bərkidilən yuxarı qalxır, təkrar açılır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/qeyd üç', '/qeydlər']);
  assert.equal(await say('/sancaq 3'), 'Yuxarı bərkidildi.');
  assert.equal(await say('/qeydlər'), '3 qeyd\n1. * bir\n2. üç\n3. iki');
  assert.equal(await say('/sancaq 1'), 'Bərkidilmə götürüldü.');
});

test('qeyd: siyahıda qısalır, göstərəndə bütövdür', async () => {
  const { say } = setup();
  const long = 'yeni il üçün hədiyyələrin tam siyahısını bu axşam bütün ailə ilə birlikdə yazmaq';
  await say(`/qeyd ${long}`);
  assert.match(await say('/qeydlər'), /…$/);
  assert.equal(await say('/göstər 1'), long);
});

test('qeyd: düzəldiləndə axtarış da yenilənir', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd alma', '/qeydlər', '/düzəlt 1 armud şirəsi']);
  assert.match(await say('/axtar armud'), /armud şirəsi/);
  assert.match(await say('/axtar alma'), /tapılmadı/);
});

test('qeyd: başqasının qeydi görünmür', async () => {
  const { say } = setup();
  await say('/qeyd gizli', 'orxan');
  assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
  assert.match(await say('/göstər n_1'), /tapılmadı/);
});

test('qeyd: silinən siyahıdan çıxır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/qeydlər', '/sil 2', '/hə']);
  assert.equal(await say('/qeydlər'), '1 qeyd\n1. iki');
  assert.match(await say('/göstər n_1'), /tapılmadı/);
});

test('qeyd: uzun siyahıda istənilən sətir silinir', async () => {
  const { say } = setup();
  for (let i = 1; i <= 14; i++) await say(`/qeyd iş nömrə ${i}`);
  await say('/qeydlər');
  assert.equal(await say('/sil 1'), 'Qeyd silinsin? (hə / yox)');
  assert.equal(await say('/hə'), 'Silindi.');
  assert.match(await say('/qeydlər'), /^13 qeyd\n1\. iş nömrə 13\n/);
});

test('qeyd: boş mətn və yanlış nömrə', async () => {
  const { say } = setup();
  assert.equal(await say('/qeyd'), 'Çatışmır: text');
  assert.equal(await say('/sancaq 4'), 'Siyahıda 4 nömrəli sətir yoxdur.');
  assert.equal(await say('/sancaq'), 'Nömrəsini yaz.');
});
