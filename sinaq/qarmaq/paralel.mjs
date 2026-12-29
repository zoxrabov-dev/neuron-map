// Extra end-to-end checks for the Claude Code hook. Only temporary projects are changed.
// Run from the package with node verification/extra.mjs, or pass a package directory.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '..', '..'));
const cli = path.join(root, 'tor.mjs');
const hook = path.join(root, 'qarmaq', 'qarmaq.mjs');
const fixture = path.join(root, 'sinaq', 'qarmaq', 'layihe', 'bot');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-extra-'));
const keep = /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|COMSPEC|LANG|LC_ALL)$/i;
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => keep.test(k))),
  HOME: tmp, USERPROFILE: tmp, TMPDIR: tmp, TMP: tmp, TEMP: tmp,
  TOR_EV: path.join(tmp, 'home'), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0',
  GIT_CEILING_DIRECTORIES: tmp, PYTHONDONTWRITEBYTECODE: '1'
};
const options = { cwd: tmp, env, windowsHide: true };
const bot = path.join(tmp, 'bot'), tiny = path.join(tmp, 'tiny');
const sessionDir = cwd => path.join(cwd, '.tor', '5-yaddas', 'sessiya');
// The hook seals its own state with this machine's key (TOR_EV): read it back through the package's own decoder.
let unseal = null;
const state = (cwd, id) => { process.env.TOR_EV = env.TOR_EV; return JSON.parse(unseal(fs.readFileSync(path.join(sessionDir(cwd), id + '.json')))); };
const timings = [];
const limit = 2500;

unseal = (await import(pathToFileURL(path.join(root, 'lib', 'yerli.mjs')).href)).acMohurlu;

function attach(cwd) {
  const p = spawnSync(process.execPath, [cli, 'qos', cwd], { ...options, encoding: 'utf8' });
  assert.equal(p.status, 0, p.error?.message || p.stderr || p.stdout);
}

function invoke(label, cwd, session_id, event) {
  const body = JSON.stringify({ cwd, session_id, permission_mode: 'default', ...event });
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const p = spawn(process.execPath, [hook], options);
    let out = '', err = '', failed;
    p.stdout.setEncoding('utf8').on('data', s => { out += s; });
    p.stderr.setEncoding('utf8').on('data', s => { err += s; });
    p.on('error', e => { failed = e; });
    p.stdin.on('error', e => { failed = e; });
    p.on('close', (code, signal) => {
      const ms = performance.now() - start;
      timings.push({ label, ms });
      console.log(label, ms.toFixed(1), 'ms');
      try {
        if (failed) throw failed;
        assert.equal(signal, null, label);
        assert.equal(code, 0, label + ' ' + err);
        assert.equal(err.trim(), '', label + ' ' + err);
        resolve(out.trim() ? JSON.parse(out) : null);
      } catch (e) { reject(e); }
    });
    p.stdin.end(body);
  });
}

// Collect both processes before evaluating either, even on an I/O failure.
async function pair(...jobs) {
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === 'rejected') throw r.reason;
  return results.map(r => r.value);
}
const read = (file_path, agent_id) => ({
  hook_event_name: 'PostToolUse', tool_name: 'Read', tool_input: { file_path },
  tool_response: { type: 'text' }, duration_ms: 4, agent_id
});
const edit = (file_path, old_string, new_string) => ({
  hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path, old_string, new_string }
});
function expectDeny(result, target) {
  const h = result?.hookSpecificOutput;
  assert.equal(h?.hookEventName, 'PreToolUse');
  assert.equal(h.permissionDecision, 'deny');
  assert.match(h.permissionDecisionReason, target);
}

async function concurrency() {
  fs.cpSync(fixture, bot, { recursive: true });
  attach(bot);
  const notes = path.join(bot, 'src/services/notes.ts');
  const dates = path.join(bot, 'src/util/dates.ts');
  const [a, b] = await pair(
    invoke('parallel/edit-dates', bot, 'edit', edit(dates, 'export function localHour(date', 'export function hourOf(date')),
    invoke('parallel/edit-notes', bot, 'edit', edit(notes, "emit('note.added'", "emit('note.created'"))
  );
  expectDeny(a, /stats\.ts/);
  expectDeny(b, /search\.ts#SearchIndex\.attach/);
  assert.equal(new Set(state(bot, 'edit').a[''].yazi).size, 2, 'lost concurrent decision');

  const ids = ['worker-a', 'worker-b'];
  const outputs = await pair(...ids.map(id => invoke('parallel/read-' + id, bot, 'read', read(notes, id))));
  const agents = state(bot, 'read').a;
  for (const [i, id] of ids.entries()) {
    const h = outputs[i]?.hookSpecificOutput;
    assert.equal(h?.hookEventName, 'PostToolUse');
    assert.match(h.additionalContext, /search\.ts#SearchIndex\.attach/);
    assert.ok(agents[id]?.oxu.includes('src/services/notes.ts'), 'lost Read for ' + id);
  }
}

async function changes() {
  fs.mkdirSync(tiny);
  const api = path.join(tiny, 'api.mjs'), client = path.join(tiny, 'client.mjs');
  const source = 'export function charge(x){return x*2;}\n';
  fs.writeFileSync(api, source);
  fs.writeFileSync(client, "import { charge } from './api.mjs';\nexport function run(){return charge(3);}\n");
  const old = 1700000000;
  for (const file of [api, client]) fs.utimesSync(file, old, old);
  attach(tiny);
  const before = fs.statSync(api, { bigint: true });
  fs.writeFileSync(api, source.replace('charge', 'choose'));
  fs.utimesSync(api, old, old);
  const after = fs.statSync(api, { bigint: true });
  assert.equal(before.size, after.size);
  assert.equal(before.mtimeNs, after.mtimeNs);

  // First event, no previous Read, no timing hint from the caller.
  const bash = await invoke('same-size/bash', tiny, 'shell', {
    hook_event_name: 'PostToolUse', tool_name: 'Bash',
    tool_input: { command: 'cp -p snapshot/api.mjs api.mjs' }, tool_response: {}
  });
  const h = bash?.hookSpecificOutput;
  assert.equal(h?.hookEventName, 'PostToolUse');
  assert.match(h.additionalContext, /charge/);
  assert.match(h.additionalContext, /client\.mjs/);
  assert.deepEqual(state(tiny, 'shell').fayl, ['api.mjs']);
  const stop = await invoke('same-size/stop', tiny, 'shell', {
    hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'Done.'
  });
  assert.equal(stop?.decision, 'block');
  assert.match(stop.reason, /client\.mjs/);
  assert.match(stop.reason, /charge/);

  fs.writeFileSync(api, source);
  await invoke('new-file/first-read', tiny, 'fresh', read(client));
  assert.ok(state(tiny, 'fresh').a[''].oxu.includes('client.mjs'));
  const late = path.join(tiny, 'late.mjs');
  fs.writeFileSync(late, 'export function quote(x){return x+1;}\n');
  fs.writeFileSync(path.join(tiny, 'caller.mjs'),
    "import { quote } from './late.mjs';\nexport function total(){return quote(5);}\n");
  const result = await invoke('new-file/before-edit', tiny, 'fresh',
    edit(late, 'export function quote(', 'export function price('));
  expectDeny(result, /caller\.mjs/);
}

try {
  await concurrency();
  await changes();
  for (const cwd of [bot, tiny]) {
    for (const name of ['yavas.json', 'xeta.txt']) {
      assert.ok(!fs.existsSync(path.join(sessionDir(cwd), name)), path.basename(cwd) + '/' + name);
    }
  }
  assert.equal(timings.length, 8);
  const slow = timings.filter(row => !(row.ms < limit));
  assert.deepEqual(slow, [], 'Every hook call must finish in <2500 ms. ' + JSON.stringify(slow));
  console.log('TOR_EXTRA_OK', timings.length, 'max_ms', Math.max(...timings.map(t => t.ms)).toFixed(1));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
