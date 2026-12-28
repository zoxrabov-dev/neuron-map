import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Database } from '../src/db/database.ts';
import { SeatRepo } from '../src/db/seatRepo.ts';
import { buildSeats, loadHall } from '../src/sales/hall.ts';

function hallSeats() {
  const db = new Database();
  const seats = new SeatRepo(db);
  seats.addAll('e1', buildSeats(loadHall('main')));
  return { db, seats };
}

describe('baza', () => {
  it('sahələr sütunlara yazılıb eyni adla oxunur', () => {
    const db = new Database();
    const id = db.insert('jobs', { name: 'a', payload: '{}', runAt: 'x' });
    db.update('jobs', id, { lastError: 'səhv' });
    const row = db.one('SELECT run_at, last_error FROM jobs WHERE id = ?', id);
    assert.deepEqual(row, { runAt: 'x', lastError: 'səhv' });
    assert.equal(db.one('SELECT * FROM jobs WHERE id = 99'), undefined);
  });

  it('yarımçıq əməliyyat geri qayıdır', () => {
    const { db, seats } = hallSeats();
    assert.throws(() =>
      db.transaction(() => {
        seats.setStatus('e1', ['A-1'], 'sold');
        throw new Error('dayan');
      }),
    );
    assert.equal(seats.counts('e1').sold, 0);
  });
});

describe('yerlər', () => {
  it('boş yerlər zonaya görə seçilir', () => {
    const { seats } = hallSeats();
    seats.hold('e1', ['A-1'], 'c1', '2026-05-01T10:10:00.000Z');
    assert.deepEqual(seats.free('e1', 'vip').map((seat) => seat.label), ['A-2', 'A-3', 'A-4', 'A-5', 'A-6']);
    assert.equal(seats.free('e1').length, 43);
  });

  it('səbət öz yerini yenidən tuta bilir, satılmış yeri yox', () => {
    const { seats } = hallSeats();
    const until = '2026-05-01T10:10:00.000Z';
    assert.deepEqual(seats.hold('e1', ['A-1', 'A-2'], 'c1', until), []);
    assert.deepEqual(seats.hold('e1', ['A-2', 'A-3'], 'c1', until), []);
    seats.setStatus('e1', ['A-1'], 'sold');
    assert.deepEqual(seats.hold('e1', ['A-1', 'A-4'], 'c1', until), ['A-1']);
    assert.deepEqual(seats.counts('e1'), { free: 41, held: 2, sold: 1, blocked: 0 });
  });

  it('yalnız vaxtı keçən yerlər buraxılır', () => {
    const { seats } = hallSeats();
    seats.hold('e1', ['A-1'], 'c1', '2026-05-01T10:10:00.000Z');
    seats.hold('e1', ['A-2'], 'c2', '2026-05-01T10:20:00.000Z');
    const released = seats.releaseExpired('2026-05-01T10:15:00.000Z');
    assert.deepEqual(released.map((seat) => seat.label), ['A-1']);
    assert.equal(seats.counts('e1').held, 1);
  });
});
