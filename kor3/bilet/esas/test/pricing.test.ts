import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeApp } from './helpers.ts';

async function cartWith(seats: string[], promo?: string) {
  const app = makeApp();
  await app.makeEvent();
  const id = await app.openCart('yaz-konserti', seats);
  if (!promo) return (await app.api('GET', `/api/carts/${id}`)).data;
  return (await app.api('POST', `/api/carts/${id}/promo`, { code: promo })).data;
}

describe('qiymət', () => {
  it('hər yer öz zonasının qiyməti ilə hesablanır', async () => {
    const cart = await cartWith(['A-1', 'B-1', 'D-1']);
    assert.deepEqual(cart.items.map((item: any) => item.priceCents), [6000, 3000, 2000]);
    assert.equal(cart.subtotalCents, 11000);
    assert.equal(cart.feeCents, 550);
    assert.equal(cart.totalCents, 11550);
  });

  it('promo kod böyük-kiçik hərfə baxmır və haqqı da azaldır', async () => {
    const cart = await cartWith(['B-1', 'B-2'], 'erken');
    assert.equal(cart.discountCents, 900);
    assert.equal(cart.feeCents, 255);
    assert.equal(cart.totalCents, 5355);
  });

  it('beş yerdən başlayaraq qrup endirimi verilir', async () => {
    assert.equal((await cartWith(['B-1', 'B-2', 'B-3', 'B-4'])).discountCents, 0);
    assert.equal((await cartWith(['B-1', 'B-2', 'B-3', 'B-4', 'B-5'])).discountCents, 1500);
  });

  it('iki endirimdən böyüyü götürülür', async () => {
    const group = ['B-1', 'B-2', 'B-3', 'B-4', 'B-5'];
    assert.equal((await cartWith(group, 'TELEBE')).discountPercent, 20);
    assert.equal((await cartWith(group, 'DOST')).discountPercent, 10);
  });

  it('tanınmayan promo kod qəbul edilmir', async () => {
    const answer = await cartWith(['B-1'], 'YOXDUR');
    assert.equal(answer.error.message, 'Promo kod tanınmadı');
  });
});
