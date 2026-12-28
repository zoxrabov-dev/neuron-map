import assert from 'node:assert/strict';
import { once } from 'node:events';
import { describe, it } from 'node:test';
import { isle, marsrutlariQur, serverQur } from '../src/http/server.js';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

function api(t) {
  const app = sinaqAppi(t);
  const marsrutlar = marsrutlariQur(app);
  const cagir = async (usul, yol, govde) => {
    const cavab = await isle(marsrutlar, { usul, yol, govde });
    return { ...cavab, json: cavab.tip.startsWith('application/json') ? JSON.parse(cavab.metn) : null };
  };
  return { app, cagir };
}

const FORMA = { ad: 'Orxan', telefon: '0703002010', nomre: '90OK555', marka: 'Kia', km: 42_000 };

describe('api', () => {
  it('qəbul, iş, hissə və mərhələ bir sifarişdə yığılır', async (t) => {
    const { app, cagir } = api(t);
    hisseler(app);
    const { json: s } = await cagir('POST', '/api/qebul', FORMA);
    await cagir('POST', `/api/sifarisler/${s.id}/is`, { ad: 'Yuma', deqiqe: 30 });
    await cagir('POST', `/api/sifarisler/${s.id}/hisse`, { kod: 'YF-01', say: 2 });
    await cagir('PATCH', `/api/sifarisler/${s.id}/merhele`, { merhele: 'diaqnoz', versiya: s.versiya });
    const { json } = await cagir('GET', `/api/sifarisler/${s.id}`);
    assert.deepEqual([json.merhele, json.isler.length, json.hisseler[0].say], ['diaqnoz', 1, 2]);
  });

  it('düz olmayan forma sahənin adı ilə qayıdır', async (t) => {
    const { cagir } = api(t);
    const { status, json } = await cagir('POST', '/api/qebul', { ...FORMA, telefon: '12' });
    assert.equal(status, 400);
    assert.deepEqual(json, { kod: 'YANLIS', melumat: { sahe: 'telefon' }, metn: 'Məlumat düz deyil: telefon.' });
  });

  it('köhnə versiya rədd olunur', async (t) => {
    const { cagir } = api(t);
    const { json: s } = await cagir('POST', '/api/qebul', FORMA);
    await cagir('PATCH', `/api/sifarisler/${s.id}/merhele`, { merhele: 'diaqnoz', versiya: s.versiya });
    const { json } = await cagir('PATCH', `/api/sifarisler/${s.id}/merhele`, { merhele: 'temirde', versiya: s.versiya });
    assert.equal(json.kod, 'KOHNELIB');
  });

  it('naməlum yol və olmayan sifariş 404 verir', async (t) => {
    const { cagir } = api(t);
    assert.equal((await cagir('GET', '/api/yoxdur')).status, 404);
    assert.equal((await cagir('GET', '/api/sifarisler/77')).json.kod, 'TAPILMADI');
  });

  it('axtarış sözü kodlanmış ünvandan oxunur', async (t) => {
    const { app, cagir } = api(t);
    musteriVeMasin(app);
    const { json } = await cagir('GET', `/api/axtar?q=${encodeURIComponent('Əliyeva')}`);
    assert.deepEqual(json.map((x) => x.nov), ['musteri']);
  });

  it('verilmiş faktura və çek açılır', async (t) => {
    const { app, cagir } = api(t);
    const { json: s } = await cagir('POST', '/api/qebul', FORMA);
    hazirEt(app, s.id);
    const faktura = await cagir('GET', '/faktura/2026-0001');
    assert.equal(faktura.status, 200);
    assert.match(faktura.metn, /90-OK-555 Kia, 42000 km/);
    assert.match((await cagir('GET', '/cek/2026-0001')).metn, /YEKUN/);
    assert.equal((await cagir('GET', '/faktura/2026-0009')).status, 404);
  });

  it('hesabatlar ayrı-ayrı ünvandadır', async (t) => {
    const { app, cagir } = api(t);
    hisseler(app);
    await cagir('POST', '/api/qebul', FORMA);
    assert.equal((await cagir('GET', '/api/hesabat/2026-03-05')).json.acilan, 1);
    assert.equal((await cagir('GET', '/api/hesabat/ustalar?ay=2026-03')).json.length, 4);
    assert.equal((await cagir('GET', '/api/hesabat/hisseler')).status, 400);
    assert.deepEqual((await cagir('GET', '/api/anbar/azalan')).json.map((h) => h.kod), ['TK-77']);
    assert.match((await cagir('GET', '/hesabat/2026-03-05.csv')).metn, /^is;say;mebleg/);
  });

  it('səsli əmr aləti çağırır, alətlər siyahıda izahla görünür', async (t) => {
    const { app, cagir } = api(t);
    musteriVeMasin(app);
    const { json } = await cagir('POST', '/api/sesli', { metn: 'Nigar kimdir', dil: 'az' });
    assert.equal(json.alet, 'musteri_tap');
    assert.match(json.metn, /050 211 34 56/);
    const { json: aletler } = await cagir('GET', '/api/aletler');
    assert.ok(aletler.length >= 6);
    assert.ok(aletler.every((a) => a.izah));
  });

  it('server səhifəni, stili və json cavabı verir', async (t) => {
    const { app } = api(t);
    const server = serverQur(app).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const kok = `http://127.0.0.1:${server.address().port}`;
    const sorgu = async (yol, secim) => fetch(kok + yol, { ...secim, headers: { connection: 'close' } });
    assert.match(await (await sorgu('/')).text(), /id="lovhe"/);
    assert.match((await sorgu('/stil.css')).headers.get('content-type'), /text\/css/);
    assert.equal((await sorgu('/../package.json')).status, 404);
    const cavab = await sorgu('/api/qebul', { method: 'POST', body: JSON.stringify(FORMA) });
    assert.equal((await cavab.json()).merhele, 'qebul');
    assert.equal((await sorgu('/api/qebul', { method: 'POST', body: '{' })).status, 400);
  });
});
