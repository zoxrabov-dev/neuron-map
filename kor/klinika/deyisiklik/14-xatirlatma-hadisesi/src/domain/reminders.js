import { shiftStamp, stampOf } from '../util/dates.js';

export function createReminders({ repos, bus, config, clock }) {
  const nowStamp = () => stampOf(clock());

  // Hər növbənin bir xatırlatması olur; vaxtı keçibsə, yazılmır
  function plan({ appointment }) {
    const sendAt = shiftStamp(appointment.startsAt, -config.reminders.hoursBefore * 60);
    const old = repos.reminders.first({ appointmentId: appointment.id });
    const state = sendAt > nowStamp() ? 'waiting' : 'dropped';
    if (old) repos.reminders.update(old.id, { sendAt, state });
    else if (state === 'waiting') repos.reminders.insert({ appointmentId: appointment.id, sendAt });
  }

  function drop({ appointment }) {
    const old = repos.reminders.first({ appointmentId: appointment.id, state: 'waiting' });
    if (old) repos.reminders.update(old.id, { state: 'dropped' });
  }

  function sendDue() {
    const now = nowStamp();
    const due = repos.reminders.where({ state: 'waiting' }).filter((r) => r.sendAt <= now);
    for (const reminder of due) {
      const appointment = repos.appointments.details(reminder.appointmentId);
      repos.reminders.update(reminder.id, { state: 'sent' });
      bus.emit('reminder.ready', { appointment });
    }
    return due.length;
  }

  bus.on('appointment.booked', plan);
  bus.on('appointment.moved', plan);
  bus.on('appointment.cancelled', drop);
  bus.on('appointment.missed', drop);

  return { sendDue };
}
