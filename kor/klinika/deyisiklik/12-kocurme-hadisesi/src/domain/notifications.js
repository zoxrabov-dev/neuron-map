import { formatDate, minutesOf, splitStamp, stampOf } from '../util/dates.js';
import { formatMoney } from '../util/money.js';
import { fillText } from '../util/text.js';

const NOTIFY = [
  'appointment.booked',
  'appointment.rescheduled',
  'appointment.cancelled',
  'payment.received',
  'reminder.due',
  'waitlist.offer',
];

// Mətndəki {ad} yerləri üçün dəyərlər
function varsFor({ appointment, payment = {}, refund = 0 }) {
  const { date, time } = splitStamp(appointment.startsAt);
  return {
    ...payment,
    ...appointment,
    date: formatDate(date),
    time,
    amount: formatMoney(payment.amount ?? 0),
    refund: formatMoney(refund),
  };
}

export class Notifier {
  constructor({ repos, bus, texts, config, clock, transport }) {
    Object.assign(this, { repos, bus, texts, config, clock, transport });
  }

  listen() {
    for (const name of NOTIFY) this.bus.on(name, (payload) => this.notify(name, payload));
  }

  notify(name, payload) {
    const text = this.texts.notify[name];
    const { phone } = payload.appointment;
    this.enqueue(this.channelFor(phone), phone, fillText(text, varsFor(payload)));
  }

  // Xarici nömrəyə SMS getmir
  channelFor(phone) {
    return phone.startsWith('994') ? 'sms' : 'whatsapp';
  }

  enqueue(channel, recipient, body) {
    return this.repos.outbox.insert({ channel, recipient, body, createdAt: stampOf(this.clock()) });
  }

  isQuiet() {
    const now = minutesOf(splitStamp(stampOf(this.clock())).time);
    const from = minutesOf(this.config.notifications.quietFrom);
    const to = minutesOf(this.config.notifications.quietTo);
    return from > to ? now >= from || now < to : now >= from && now < to;
  }

  flush() {
    if (this.isQuiet()) return 0;
    let sent = 0;
    for (const message of this.repos.outbox.where({ state: 'queued' })) {
      try {
        this.transport({ channel: message.channel, to: message.recipient, body: message.body });
        this.repos.outbox.update(message.id, { state: 'sent' });
        sent += 1;
      } catch {
        const tries = message.tries + 1;
        const state = tries >= this.config.notifications.maxTries ? 'failed' : 'queued';
        this.repos.outbox.update(message.id, { tries, state });
      }
    }
    return sent;
  }
}
