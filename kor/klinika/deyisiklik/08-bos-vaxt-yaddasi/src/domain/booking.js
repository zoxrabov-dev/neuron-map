import { conflict, invalid, notFound } from '../core/errors.js';
import { daysBetween, dateOf, isDate, isTime, joinStamp, minutesBetween, shiftStamp, splitStamp, stampOf } from '../util/dates.js';
import { withDiscount } from '../util/money.js';
import { cleanName, normalizePhone } from '../util/text.js';

const NEXT = {
  booked: ['arrived', 'cancelled', 'no_show'],
  arrived: ['done', 'cancelled'],
  done: [],
  cancelled: [],
  no_show: [],
};

export const canBecome = (status, next) => (NEXT[status] || []).includes(next);

export class BookingService {
  constructor({ repos, schedule, bus, config, clock }) {
    this.repos = repos;
    this.schedule = schedule;
    this.bus = bus;
    this.config = config;
    this.clock = clock;
  }

  #find(id) {
    const appointment = this.repos.appointments.details(Number(id));
    if (!appointment) throw notFound('appointment');
    return appointment;
  }

  #checkDay(date, time) {
    if (!isDate(date)) throw invalid('date');
    if (!isTime(time)) throw invalid('time');
    const ahead = daysBetween(dateOf(this.clock()), date);
    if (ahead > this.config.booking.horizonDays) throw conflict('too_far');
  }

  #setStatus(id, status) {
    const appointment = this.#find(id);
    if (!canBecome(appointment.status, status)) throw conflict('wrong_status', { status: appointment.status });
    this.repos.appointments.update(appointment.id, { status });
    return { ...appointment, status };
  }

  patientFor({ fullName, phone }) {
    const number = normalizePhone(phone);
    if (number.length < 9) throw invalid('phone');
    const known = this.repos.patients.first({ phone: number });
    if (known) return known;
    const name = cleanName(fullName);
    if (!name) throw invalid('fullName');
    return this.repos.patients.insert({ fullName: name, phone: number });
  }

  priceFor(service, patient) {
    return patient.vip ? withDiscount(service.price, this.config.payment.vipDiscountPercent) : service.price;
  }

  book({ doctorId, serviceId, date, time, fullName, phone }) {
    this.#checkDay(date, time);
    const doctor = this.repos.doctors.get(Number(doctorId));
    if (!doctor) throw notFound('doctor');
    const service = this.repos.services.get(Number(serviceId));
    if (!service) throw notFound('service');
    const patient = this.patientFor({ fullName, phone });
    if (this.repos.appointments.activeCount(patient.id) >= this.config.booking.maxActivePerPatient) {
      throw conflict('too_many_active');
    }
    if (!this.schedule.isFree(doctor.id, date, time, service.duration)) throw conflict('slot_taken');

    const { id } = this.repos.appointments.insert({
      patientId: patient.id,
      doctorId: doctor.id,
      serviceId: service.id,
      startsAt: joinStamp(date, time),
      duration: service.duration,
      price: this.priceFor(service, patient),
    });
    this.schedule.forget(doctor.id, date);
    const appointment = this.#find(id);
    this.bus.emit('appointment.booked', { appointment });
    return appointment;
  }

  move(id, { date, time }) {
    this.#checkDay(date, time);
    const before = this.#find(id);
    if (before.status !== 'booked') throw conflict('wrong_status', { status: before.status });
    if (!this.schedule.isFree(before.doctorId, date, time, before.duration, before.id)) throw conflict('slot_taken');
    this.repos.appointments.update(before.id, { startsAt: joinStamp(date, time) });
    this.schedule.forget(before.doctorId, splitStamp(before.startsAt).date);
    this.schedule.forget(before.doctorId, date);
    const appointment = this.#find(id);
    this.bus.emit('appointment.moved', { appointment, from: before.startsAt });
    return appointment;
  }

  cancel(id) {
    const appointment = this.#setStatus(id, 'cancelled');
    const left = minutesBetween(stampOf(this.clock()), appointment.startsAt);
    const late = left < this.config.cancel.freeHours * 60;
    const { refund } = this.bus.emit('appointment.cancelled', { appointment, late, refund: 0 });
    return { ...appointment, late, refund };
  }

  arrive(id) {
    const appointment = this.#setStatus(id, 'arrived');
    this.bus.emit('appointment.arrived', { appointment });
    return appointment;
  }

  complete(id) {
    const appointment = this.#setStatus(id, 'done');
    this.bus.emit('appointment.completed', { appointment });
    return appointment;
  }

  // Vaxtı keçmiş, gəlməyən növbələri bağlayır
  markNoShows() {
    const limit = shiftStamp(stampOf(this.clock()), -this.config.booking.noShowAfterMinutes);
    const late = this.repos.appointments.waitingBefore(limit);
    for (const { id } of late) {
      const appointment = this.#setStatus(id, 'no_show');
      this.bus.emit('appointment.missed', { appointment });
    }
    return late.length;
  }

  // Bir günün siyahısı, hər sətirdə mümkün addımlar
  day(date) {
    return this.repos.appointments.between(date, date).map((appointment) => ({
      ...appointment,
      time: splitStamp(appointment.startsAt).time,
      canArrive: canBecome(appointment.status, 'arrived'),
      canComplete: canBecome(appointment.status, 'done'),
      canCancel: canBecome(appointment.status, 'cancelled'),
    }));
  }
}
