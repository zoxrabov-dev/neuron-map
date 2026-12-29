import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
const yol = a => fileURLToPath(new URL('../src/' + a, import.meta.url));
beforeEach(function hazirliq() {});
test('alt proses', () => { assert.equal(execFileSync(process.execPath, [yol('alt.cjs'), '4'], { encoding: 'utf8' }).trim(), '9'); });
test('axın', async () => { const w = new Worker(yol('axin.mjs'), { workerData: [{ say: 1, pul: 1 }] }); const [c] = await once(w, 'message'); assert.equal(c, 1); await once(w, 'exit'); });
test('server', async () => {
  const p = spawn(process.execPath, [yol('server.mjs')]); const [d] = await once(p.stdout, 'data');
  assert.equal(await (await fetch('http://127.0.0.1:' + Number(String(d)))).text(), 'salam');
  await new Promise(r => setTimeout(r, 700)); p.kill(); await once(p, 'exit');
});
