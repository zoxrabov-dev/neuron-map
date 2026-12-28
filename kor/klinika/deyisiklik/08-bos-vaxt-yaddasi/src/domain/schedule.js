import { addDays, dateOf, dateRange, joinStamp, minutesBetween, minutesOf, splitStamp, stampOf, timeOf, weekdayOf } from '../util/dates.js';

export function createSchedule({ repos, config, clock }) {
  // Forma hər dəyişiklikdə soruşur: hazır cavab həkim və gün üzrə saxlanır
  const ready = new Map();
  const dayKey = (doctorId, date) => `${doctorId}|${date}`;

  function forget(doctorId, date) {
    ready.delete(dayKey(doctorId, date));
  }

  function hoursFor(doctorId, date) {
    return repos.doctorHours.where({ doctorId, weekday: weekdayOf(date) })[0] ?? null;
  }

  function busyRanges(doctorId, date, exceptId) {
    return repos.appointments
      .busy(doctorId, date)
      .filter((a) => a.id !== exceptId)
      .map((a) => {
        const start = minutesOf(splitStamp(a.startsAt).time);
        return { start, end: start + a.duration };
      });
  }

  // Bu günün cavabı saatla dəyişir, ona görə saxlanmır
  function freeSlots(doctorId, date, duration = config.booking.slotMinutes, exceptId = null) {
    if (exceptId !== null || date === dateOf(clock())) return findSlots(doctorId, date, duration, exceptId);
    const key = dayKey(doctorId, date);
    if (!ready.has(key)) ready.set(key, new Map());
    const byDuration = ready.get(key);
    if (!byDuration.has(duration)) byDuration.set(duration, findSlots(doctorId, date, duration, null));
    return byDuration.get(duration);
  }

  // Seçilən müddət bütövlükdə sığan vaxtlar
  function findSlots(doctorId, date, duration, exceptId) {
    const hours = hoursFor(doctorId, date);
    if (!hours) return [];
    const now = stampOf(clock());
    const busy = busyRanges(doctorId, date, exceptId);
    const closes = minutesOf(hours.closes);
    const slots = [];
    for (let start = minutesOf(hours.opens); start + duration <= closes; start += config.booking.slotMinutes) {
      const end = start + duration;
      if (busy.some((b) => start < b.end && b.start < end)) continue;
      const time = timeOf(start);
      if (minutesBetween(now, joinStamp(date, time)) < config.booking.minNoticeMinutes) continue;
      slots.push(time);
    }
    return slots;
  }

  function isFree(doctorId, date, time, duration, exceptId = null) {
    return freeSlots(doctorId, date, duration, exceptId).includes(time);
  }

  function weekView(doctorId, start) {
    return dateRange(start, addDays(start, 6)).map((date) => {
      const slots = freeSlots(doctorId, date);
      return { date, open: hoursFor(doctorId, date) !== null, free: slots.length, first: slots[0] ?? null };
    });
  }

  function setHours(doctorId, hours) {
    for (const [weekday, range] of Object.entries(hours)) {
      const [opens, closes] = range.split('-');
      repos.doctorHours.insert({ doctorId, weekday: Number(weekday), opens, closes });
    }
  }

  return { hoursFor, forget, freeSlots, isFree, weekView, setHours };
}
