import { addDays } from '../util/dates.js';
import { Repo } from './repo.js';

const DETAILS = `
  SELECT a.*, p.full_name AS patient, p.phone, p.vip,
         d.full_name AS doctor, d.room, s.name AS service
  FROM appointments a
  JOIN patients p ON p.id = a.patient_id
  JOIN doctors d ON d.id = a.doctor_id
  JOIN services s ON s.id = a.service_id`;

export class AppointmentRepo extends Repo {
  constructor(db) {
    super(db, 'appointments');
  }

  details(id) {
    return this.one(`${DETAILS} WHERE a.id = ?`, id);
  }

  between(from, to) {
    return this.query(
      `${DETAILS} WHERE a.starts_at >= ? AND a.starts_at < ? ORDER BY a.starts_at, a.id`,
      from,
      addDays(to, 1),
    );
  }

  // Ləğv olunan və gəlməyən növbə vaxtı tutmur
  busy(doctorId, date) {
    return this.query(
      `SELECT id, starts_at, duration FROM appointments
       WHERE doctor_id = ? AND starts_at >= ? AND starts_at < ?
         AND status NOT IN ('cancelled', 'no_show')
       ORDER BY starts_at`,
      doctorId,
      date,
      addDays(date, 1),
    );
  }

  activeCount(patientId) {
    return this.one(
      `SELECT COUNT(*) AS total FROM appointments WHERE patient_id = ? AND status = 'booked'`,
      patientId,
    ).total;
  }

  waitingBefore(stamp) {
    return this.query(`SELECT id FROM appointments WHERE status = 'booked' AND starts_at < ? ORDER BY id`, stamp);
  }

  withDebt() {
    return this.query(`
      SELECT a.id, p.full_name AS patient, p.phone, a.starts_at,
             a.price - COALESCE(SUM(m.amount - m.refunded), 0) AS debt
      FROM appointments a
      JOIN patients p ON p.id = a.patient_id
      LEFT JOIN payments m ON m.appointment_id = a.id
      WHERE a.status IN ('arrived', 'done')
      GROUP BY a.id
      HAVING debt > 0
      ORDER BY a.starts_at, a.id`);
  }
}
