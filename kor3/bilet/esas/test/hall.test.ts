import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import type { Seat } from '../src/db/seatRepo.ts';
import { buildSeats, loadHall, pickAdjacent } from '../src/sales/hall.ts';
import { makeApp } from './helpers.ts';

function seatsOf(...labels: string[]): Seat[] {
  return labels.map((label) => {
    const [rowName, no] = label.split('-');
    return { label, rowName, seatNo: Number(no) } as Seat;
  });
}

describe('zal planı', () => {
  it('keçid yeri buraxılır, qalan yerlər zonası ilə yazılır', () => {
    const seats = buildSeats(loadHall('main'));
    assert.equal(seats.length, 44);
    assert.equal(seats.some((seat) => seat.label === 'D-5'), false);
    assert.equal(seats.find((seat) => seat.label === 'D-6')?.zone, 'balkon');
  });

  it('yan-yana ilk uyğun yerlər seçilir', () => {
    assert.deepEqual(pickAdjacent(seatsOf('A-1', 'A-3', 'A-4', 'A-5'), 2), ['A-3', 'A-4']);
  });

  it('keçid və başqa sıra yan-yana sayılmır', () => {
    assert.equal(pickAdjacent(seatsOf('A-3', 'A-4', 'A-6', 'A-7'), 3), null);
    assert.equal(pickAdjacent(seatsOf('A-3', 'B-4', 'C-5'), 2), null);
  });
});

describe('tədbir yaratmaq', () => {
  it('zona qiymətləri əsas qiymətdən hesablanır', async () => {
    const app = makeApp();
    const id = await app.makeEvent({ price: 20 });
    const { data } = await app.api('GET', `/api/events/${id}`);
    assert.deepEqual(
      data.zones.map((zone: any) => [zone.name, zone.price]),
      [['vip', '60.00 AZN'], ['parter', '30.00 AZN'], ['balkon', '20.00 AZN']],
    );
    assert.equal(data.freeSeats, 44);
  });

  it('eyni adlı ikinci tədbir ayrıca ünvan alır', async () => {
    const app = makeApp();
    assert.equal(await app.makeEvent({ title: 'Caz gecəsi' }), 'caz-gecesi');
    assert.equal(await app.makeEvent({ title: 'Caz gecəsi' }), 'caz-gecesi-2');
  });

  it('olmayan zal üçün aydın cavab verilir', async () => {
    const app = makeApp();
    assert.equal(await app.run('event:create "X" --hall yoxdur --at 2026-05-20T19:00Z'), 'Alınmadı: Tapılmadı');
  });
});

describe('zal səhifəsi', () => {
  it('yerlər sıra ilə və nömrə ilə düzülür', async () => {
    const app = makeApp();
    const id = await app.makeEvent();
    const page = (await app.api('GET', `/events/${id}/hall`)).text;
    const labels = [...page.matchAll(/data-seat="([^"]+)"/g)].map((found) => found[1]);
    assert.deepEqual(labels.slice(0, 8), ['A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'B-1', 'B-2']);
    assert.deepEqual(labels.slice(22, 33).at(-1), 'D-12');
  });

  it('hər vəziyyətin öz rəngi var və yalnız boş yer basılır', async () => {
    const app = makeApp();
    const id = await app.makeEvent();
    await app.buy({ seats: ['A-1'] });
    await app.openCart(id, ['A-2']);
    await app.run(`seats:block ${id} A-3`);
    const page = (await app.api('GET', `/events/${id}/hall`)).text;
    const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
    for (const label of ['A-1', 'A-2', 'A-3', 'A-4']) {
      const [, classes, rest] = new RegExp(`class="([^"]+)" data-seat="${label}"([^>]*)>`).exec(page)!;
      const state = classes.split(' ').at(-1)!;
      assert.notEqual(state, 'seat');
      assert.ok(css.includes(`.${state} {`), `${state} üçün rəng yoxdur`);
      assert.equal(rest.includes('disabled'), label !== 'A-4');
    }
  });
});
