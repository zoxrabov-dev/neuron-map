'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, tempDir } = require('./helpers/shop');
const { createServer } = require('../server/http/server');

async function serve(t, options) {
  const shop = await openShop(options);
  const server = createServer(shop.app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await shop.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = async (command, data, token) => {
    const res = await fetch(base + '/api/' + command, {
      method: 'POST',
      headers: token ? { 'X-Kassa-Token': token } : {},
      body: typeof data === 'string' ? data : JSON.stringify(data || {})
    });
    return { status: res.status, ...(await res.json()) };
  };
  return { shop, base, post };
}

describe('HTTP', () => {
  it('kassir girib mal vurur və ödəniş alır', async t => {
    const { shop, post } = await serve(t);
    const { result } = await post('login', { id: shop.staff.Aysel.id, pin: '1111' });
    await post('scan', { code: '4760001000022' }, result.token);
    const paid = await post('sale.pay', { payments: [{ type: 'cash', amount: 500 }] }, result.token);
    assert.equal(paid.status, 200);
    assert.equal(paid.result.change, '2.90');
    assert.match(paid.result.receipt, /YEKUN +2\.10/);
  });

  it('xətalar öz kodu və cavab nömrəsi ilə qayıdır', async t => {
    const { shop, post } = await serve(t);
    const token = shop.login('Aysel');
    const missing = await post('scan', { code: '4006381333931' }, token);
    assert.deepEqual([missing.status, missing.ok, missing.code], [404, false, 'NOT_FOUND']);
    assert.equal((await post('scan', { code: '4760001000022' })).status, 401);
    assert.equal((await post('report.run', { name: 'daily' }, token)).status, 403);
    assert.equal((await post('scan', '{yarımçıq', token)).code, 'BAD_INPUT');
  });

  it('növbə HTTP ilə bağlananda Z-hesabatın mətni gəlir', async t => {
    const { shop, post } = await serve(t, { dir: tempDir(t) });
    const token = shop.login('Aysel');
    await post('scan', { code: '4760001000022' }, token);
    await post('sale.pay', { payments: [{ type: 'cash', amount: 210 }] }, token);
    const closed = await post('shift.close', { counted: '52.10' }, token);
    assert.match(closed.result.text, /Z-HESABAT/);
    assert.match(closed.result.text, /Fərq +0\.00/);
    assert.equal((await post('state', {}, token)).result.shift, null);
  });

  it('printer çekin mətnini nömrəsi ilə götürür', async t => {
    const { shop, base } = await serve(t, { dir: tempDir(t) });
    const sale = shop.sell([['sud', 1]]);
    let res = null;
    for (let i = 0; i < 100 && !(res && res.ok); i++) {
      await new Promise(resolve => setTimeout(resolve, 10));
      res = await fetch(base + '/cek/' + sale.no + '.txt');
    }
    assert.equal(res.status, 200);
    assert.ok((await res.text()).includes('ÇEK № ' + sale.no));
    assert.equal((await fetch(base + '/cek/20200101-0001.txt')).status, 404);
  });

  it('səhifə və onun faylları açılır', async t => {
    const { base } = await serve(t);
    const page = await (await fetch(base + '/')).text();
    const files = [...page.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m => m[1]);
    assert.ok(files.length > 3);
    for (const file of files) {
      const res = await fetch(base + '/' + file);
      assert.equal(res.status, 200, file);
      assert.match(res.headers.get('content-type'), file.endsWith('.css') ? /css/ : /javascript/);
    }
  });

  it('public qovluğundan kənar fayl verilmir', async t => {
    const { base } = await serve(t);
    assert.equal((await fetch(base + '/..%2Fpackage.json')).status, 404);
    assert.equal((await fetch(base + '/yoxdur.html')).status, 404);
  });
});
