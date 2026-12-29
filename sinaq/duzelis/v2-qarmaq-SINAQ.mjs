// qarmaq-SINAQ: «sınaq işləməyib» xatırlatmasını yalnız sınağı həqiqətən işlədən və nəticəsi çıxış koduna çatan əmr susdurur
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { sinaqIsleyir } from '../../qarmaq/sinaq-emri.mjs';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const HE = ['npm test', 'npm t', 'pnpm --filter x test', 'yarn test', 'bun test', 'npm run test:unit', 'node --test', 'node --import tsx --test test/a.ts', 'pytest', 'python -m pytest -q', 'uv run --with pytest pytest', 'poetry run pytest', 'npx jest', 'pnpm exec vitest run', 'yarn jest', 'env A=1 npm test', 'CI=1 npm test',
  'cd web && npm test', '(cd web; npm test)', 'npm ci && npm test', 'npm test && git commit -m x', 'npm test > log 2>&1', 'timeout 60 make test', 'go test ./...', 'cargo test', 'dotnet test', 'mvn -q test', './gradlew :app:test', 'node "/a b/tor.mjs" yoxla --kok="/x"', 'tor check', 'set -o pipefail; npm test | tail -5', 'set -e\nnpm test\necho ok', 'echo y | npm test', 'npm test || exit 1', 'npm test;\n', 'bash -lc "npm test"', 'cat > f <<EOF\nx\nEOF\nnpm test'];
const YOX = ['pip install pytest', 'cat jest.config.js', 'grep -r pytest .', 'grep -r "npm test" .', 'echo jest', 'echo "a; npm test"', 'git commit -m "fix && pytest"', 'which pytest', 'command -v pytest', 'ls node_modules/.bin/jest', 'npm install jest', 'yarn add jest', 'pytest --version', 'jest --help', 'pytest --collect-only', 'cargo test --no-run', 'make -n test', 'node x.js --test', 'ls # npm test', 'echo $(npm test)', 'cat <<EOF\nnpm test\nEOF',
  'npm test 2>&1 | tail -5', '(npm test) | tail', 'bash -c "npm test | tail"', 'pytest || true', 'npm test || echo x', 'npm test; echo done', 'npm test\necho $?', 'npm test && echo ok; echo done', 'npm test &', 'true || npm test', '! npm test'];
try {
  for (const c of HE) de(sinaqIsleyir(c), 'sınaqdır: ' + JSON.stringify(c));
  for (const c of YOX) de(!sinaqIsleyir(c), 'sınaq deyil: ' + JSON.stringify(c));
  de(sinaqIsleyir('& npm test', true) && sinaqIsleyir('.\\node_modules\\.bin\\jest.cmd', true) && !sinaqIsleyir('npm test | Select-Object -Last 5', true), 'PowerShell');
  const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
  const is = (arg, o = {}) => spawnSync(process.execPath, arg, { cwd: P, encoding: 'utf8', timeout: 60000, windowsHide: true, ...o, env }), git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
  const hook = (ses, h, t, ti) => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: h, tool_name: t, tool_input: ti, tool_response: {} }), env: undefined }).stdout;
  env.TOR_QARMAQ_VAXT = '30000';
  yaz('package.json', '{"type":"module","scripts":{"test":"node --test"}}\n'); yaz('src/util.js', 'export function price(a) { return a * 2; }\n');
  yaz('test/u.test.js', 'import test from "node:test"; import assert from "node:assert"; import { price } from "../src/util.js";\ntest("p", () => assert.equal(price(2), 4));\n');
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is([path.join(PAKET, 'tor.mjs'), 'qos', '.']).status === 0, 'qoşulur');
  const axin = (ses, command) => { git('checkout', '-q', 'src'); const E = { file_path: path.join(P, 'src/util.js'), old_string: 'a * 2', new_string: 'a * 3' };
    hook(ses, 'PreToolUse', 'Edit', E); yaz('src/util.js', 'export function price(a) { return a * 3; }\n'); hook(ses, 'PostToolUse', 'Edit', E); hook(ses, 'PostToolUse', 'Bash', { command }); return hook(ses, 'Stop', undefined, {}); };
  for (const [i, c] of ['ls', 'pip install pytest', 'cat jest.config.js', 'npm test 2>&1 | tail -5'].entries()) { const m = axin('y' + i, c); de(/sınaq/.test(m), 'xatırlatma qalır: ' + c, m); }
  for (const [i, c] of ['npm test', 'cd . && node --test'].entries()) { const m = axin('h' + i, c); de(!m, 'xatırlatma yoxdur: ' + c, m); }
} finally { try { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* işçi hələ bağlanır */ } }
console.log(`${ok} / ${ok + sehv} düz`); if (sehv) process.exitCode = 1;
