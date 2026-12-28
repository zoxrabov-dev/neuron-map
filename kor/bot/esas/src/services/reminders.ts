import type { EventBus } from '../core/bus.ts';
import { BotError, type Clock, type Reminder, type Repeat, type ServiceDeps } from '../core/types.ts';
import type { JsonStore } from '../store/json-store.ts';
import { nextId } from '../store/schema.ts';
import { DAY, toStamp } from '../util/dates.ts';

const STEP: Record<Repeat, number> = { none: 0, daily: DAY, weekly: 7 * DAY };

export class ReminderService {
  #store: JsonStore;
  #bus: EventBus;
  #clock: Clock;

  constructor({ store, bus, clock }: ServiceDeps) {
    this.#store = store;
    this.#bus = bus;
    this.#clock = clock;
  }

  async create(userId: string, text: string, at: Date, repeat: Repeat = 'none'): Promise<Reminder> {
    if (!text.trim()) throw new BotError('empty_text');
    if (at <= this.#clock()) throw new BotError('past_time');
    const reminder: Reminder = {
      id: nextId(this.#store, 'reminders'),
      userId,
      text: text.trim(),
      dueAt: toStamp(at),
      repeat,
      status: 'waiting',
    };
    this.#store.insert('reminders', reminder);
    await this.#bus.emit('reminder.added', { id: reminder.id, userId, text: reminder.text });
    return reminder;
  }

  upcoming(userId: string): Reminder[] {
    return this.#store
      .find<Reminder>('reminders', { userId, status: 'waiting' })
      .sort((a, b) => (a.dueAt < b.dueAt ? -1 : a.dueAt > b.dueAt ? 1 : 0));
  }

  #own(userId: string, id: string): Reminder {
    const row = this.#store.get<Reminder>('reminders', id);
    if (!row || row.userId !== userId) throw new BotError('not_found', { id });
    return row;
  }

  async cancel(userId: string, id: string): Promise<Reminder> {
    const row = this.#own(userId, id);
    this.#store.update<Reminder>('reminders', id, { status: 'cancelled' });
    await this.#bus.emit('reminder.removed', { id, userId });
    return row;
  }

  // Göndərilmiş xatırlatma da təxirə salına bilər
  snooze(userId: string, id: string, minutes: number): Reminder {
    this.#own(userId, id);
    const at = new Date(this.#clock().getTime() + minutes * 60_000);
    return this.#store.update<Reminder>('reminders', id, { dueAt: toStamp(at), status: 'waiting' })!;
  }

  // Vaxtı çatanları göndərir; təkrarlanan öz saatını saxlayır
  async tick(): Promise<number> {
    const now = this.#clock();
    const stamp = toStamp(now);
    const due = this.#store.find<Reminder>('reminders', (r) => r.status === 'waiting' && r.dueAt <= stamp);
    for (const row of due) {
      const step = STEP[row.repeat];
      if (step) {
        let next = Date.parse(row.dueAt);
        while (next <= now.getTime()) next += step;
        this.#store.update<Reminder>('reminders', row.id, { dueAt: toStamp(new Date(next)) });
      } else {
        this.#store.update<Reminder>('reminders', row.id, { status: 'sent' });
      }
      await this.#bus.emit('reminder.due', { id: row.id, userId: row.userId, text: row.text });
    }
    return due.length;
  }
}
