import { Repo } from './repo.js';

// Ödəniş cədvəli üçün dar interfeys: sətir silinmir, yalnız qaytarma yazılır
export function createPayments(db) {
  const repo = new Repo(db, 'payments');

  function nextReceipt(year) {
    const prefix = `Q-${year}-`;
    const { total } = repo.one('SELECT COUNT(*) AS total FROM payments WHERE receipt_no LIKE ?', `${prefix}%`);
    return prefix + String(total + 1).padStart(4, '0');
  }

  return {
    get: (id) => repo.get(id),
    forAppointment: (appointmentId) => repo.where({ appointmentId }),

    add({ appointmentId, amount, method, paidAt }) {
      const receiptNo = nextReceipt(paidAt.slice(0, 4));
      return repo.insert({ appointmentId, amount, method, paidAt, receiptNo });
    },

    paidFor(appointmentId) {
      return repo.one(
        'SELECT COALESCE(SUM(amount - refunded), 0) AS total FROM payments WHERE appointment_id = ?',
        appointmentId,
      ).total;
    },

    // Məbləği son ödənişdən başlayaraq qaytarır
    refund(appointmentId, amount) {
      let left = amount;
      for (const payment of repo.where({ appointmentId }).reverse()) {
        const part = Math.min(left, payment.amount - payment.refunded);
        if (part > 0) repo.update(payment.id, { refunded: payment.refunded + part });
        left -= part;
      }
      return amount - left;
    },

    totalsByMethod(from, to) {
      return repo.query(
        `SELECT method, COUNT(*) AS count, SUM(amount) AS amount, SUM(refunded) AS refunded
         FROM payments WHERE paid_at >= ? AND paid_at < ? GROUP BY method ORDER BY method`,
        from,
        to,
      );
    },
  };
}
