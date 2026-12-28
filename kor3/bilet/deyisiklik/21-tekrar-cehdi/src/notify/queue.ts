import type { Database } from '../db/database.ts';
import { addMinutes, toJson } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';

export type JobHandler = (payload: any) => unknown;

export interface JobRow {
  id: number;
  name: string;
  payload: string;
  status: 'waiting' | 'done' | 'dead';
  attempts: number;
  runAt: string;
  finishedAt: string | null;
  lastError: string | null;
}

// Bazada saxlanan sadə iş növbəsi. İşlər adla təyin olunur, vaxtı çatanda icra edilir.
export function createQueue(db: Database, clock: Clock) {
  const handlers = new Map<string, { fn: JobHandler; maxAttempts: number }>();
  const schedules: Array<{ job: string; everyMinutes: number; nextAt: string }> = [];

  function define(name: string, fn: JobHandler, { maxAttempts = 3 } = {}): void {
    handlers.set(name, { fn, maxAttempts });
  }

  function push(name: string, payload: unknown = {}, { delayMinutes = 0 } = {}): number {
    if (!handlers.has(name)) throw new Error(`Naməlum iş: ${name}`);
    return db.insert('jobs', { name, payload: toJson(payload), runAt: addMinutes(clock.now(), delayMinutes) });
  }

  function schedule(job: string, everyMinutes: number): void {
    schedules.push({ job, everyMinutes, nextAt: addMinutes(clock.now(), everyMinutes) });
  }

  // 1, 2, 4, 8 … dəqiqə
  function retryDelay(attempts: number): number {
    return 2 ** (attempts - 1);
  }

  async function runOne(job: JobRow): Promise<boolean> {
    const { fn, maxAttempts } = handlers.get(job.name) ?? { fn: missingHandler, maxAttempts: 1 };
    try {
      await fn(JSON.parse(job.payload));
      db.update('jobs', job.id, { status: 'done', finishedAt: clock.now().toISOString() });
      return true;
    } catch (error) {
      db.run(
        'UPDATE jobs SET attempts = attempts + 1, last_error = ?, status = ?, run_at = ? WHERE id = ?',
        String((error as Error).message),
        job.attempts >= maxAttempts ? 'dead' : 'waiting',
        addMinutes(clock.now(), retryDelay(job.attempts)),
        job.id,
      );
      return false;
    }
  }

  async function runDue(): Promise<{ done: number; failed: number }> {
    const now = clock.now().toISOString();
    for (const item of schedules) {
      if (item.nextAt > now) continue;
      push(item.job);
      item.nextAt = addMinutes(now, item.everyMinutes);
    }
    const result = { done: 0, failed: 0 };
    for (;;) {
      const job = db.one<JobRow>(
        `SELECT * FROM jobs WHERE status = 'waiting' AND run_at <= ? ORDER BY run_at, id LIMIT 1`,
        now,
      );
      if (!job) return result;
      if (await runOne(job)) result.done += 1;
      else result.failed += 1;
    }
  }

  function waiting(name?: string): number {
    const row = name
      ? db.one(`SELECT COUNT(*) AS total FROM jobs WHERE status = 'waiting' AND name = ?`, name)
      : db.one(`SELECT COUNT(*) AS total FROM jobs WHERE status = 'waiting'`);
    return row.total;
  }

  function dead(): JobRow[] {
    return db.all<JobRow>(`SELECT * FROM jobs WHERE status = 'dead' ORDER BY id`);
  }

  function missingHandler(): never {
    throw new Error('İş üçün icraçı yoxdur');
  }

  return { define, push, schedule, runDue, waiting, dead };
}

export type Queue = ReturnType<typeof createQueue>;
