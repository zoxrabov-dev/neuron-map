import { invalid, notFound } from '../core/errors.js';
import { isDate, splitStamp, stampOf } from '../util/dates.js';

export function createWaitlist({ repos, booking, bus, clock }) {
  function join({ doctorId, date, fullName, phone }) {
    if (!isDate(date)) throw invalid('date');
    if (!repos.doctors.get(Number(doctorId))) throw notFound('doctor');
    const patient = booking.patientFor({ fullName, phone });
    const same = { patientId: patient.id, doctorId: Number(doctorId), day: date, state: 'waiting' };
    return repos.waitlist.first(same) ?? repos.waitlist.insert({ ...same, createdAt: stampOf(clock()) });
  }

  // Boşalan yer sıradakı ilk nəfərə təklif olunur
  function offer({ appointment }) {
    if (appointment.startsAt <= stampOf(clock())) return;
    const { date } = splitStamp(appointment.startsAt);
    const entry = repos.waitlist.first({ doctorId: appointment.doctorId, day: date, state: 'waiting' });
    if (!entry) return;
    const { fullName, phone } = repos.patients.get(entry.patientId);
    repos.waitlist.update(entry.id, { state: 'offered' });
    bus.emit('waitlist.offer', { appointment: { ...appointment, patient: fullName, phone } });
  }

  bus.on('appointment.cancelled', offer);
  return { join, offer };
}
