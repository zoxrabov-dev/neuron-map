// Git axtarışının sürətləndirilməsi yeni yaradılmış və qeyri-standart anbarları itirməməlidir.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { git, proqram } from '../../lib/yerli.mjs';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-anbar-'));
const kok = path.join(d, 'anbar'), alt = path.join(kok, 'sub', 'dir');
const bos = path.join(d, 'bos'), is = path.join(d, 'is');
for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES'])
  delete process.env[k];
process.env.GIT_CEILING_DIRECTORIES = d;
const hazirla = (cwd, ...a) => {
  const r = spawnSync(proqram('git', cwd), ['-c', 'core.hooksPath=' + (process.platform === 'win32' ? 'NUL' : '/dev/null'),
    '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false', ...a],
    { cwd, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
};
let say = 0;
const yoxla = (cwd, netice, ...a) => {
  const r = git(cwd, a);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), netice);
  say++;
};
try {
  fs.mkdirSync(alt, { recursive: true });
  fs.mkdirSync(bos);
  assert.equal(git(alt, ['ls-files']).status, 128);
  say++;
  hazirla(kok, 'init', '-q', '--template=');
  yoxla(alt, 'true', 'rev-parse', '--is-inside-work-tree');
  yoxla(alt, 'sub/dir/', 'rev-parse', '--show-prefix');
  hazirla(kok, 'commit', '--allow-empty', '-qm', 'ilk');
  hazirla(kok, 'worktree', 'add', '--quiet', '--detach', is, 'HEAD');
  assert.ok(fs.statSync(path.join(is, '.git')).isFile());
  yoxla(is, 'ilk', 'log', '-1', '--format=%s');
  hazirla(bos, 'init', '-q', '--bare', '--template=');
  yoxla(bos, 'true', 'rev-parse', '--is-bare-repository');
  process.env.GIT_DIR = path.join(kok, '.git');
  process.env.GIT_WORK_TREE = kok;
  yoxla(d, 'ilk', 'log', '-1', '--format=%s');
  assert.equal(say, 6);
  console.log(say + ' / 6 düz');
} finally {
  fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 });
}
