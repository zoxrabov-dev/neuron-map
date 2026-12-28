import { AppError, conflict, invalid, notFound } from '../core/errors.js';
import { stampOf } from '../util/dates.js';
import { formatMoney, parseMoney, percentOf } from '../util/money.js';
import { toCsv } from '../util/text.js';

const DEBT_COLUMNS = ['id', 'patient', 'phone', 'debt', 'paid'];

const plain = (qepik) => formatMoney(qepik).split(' ')[0];

function splitLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') {
      cell += '"';
      i += 1;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === ';' && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += c;
    }
  }
  return [...cells, cell];
}

export function createBilling({ repos, bus, config, clock }) {
  function balance(appointment) {
    return appointment.price - repos.payments.paidFor(appointment.id);
  }

  function pay({ appointmentId, amount, method = 'cash' }) {
    const appointment = repos.appointments.details(Number(appointmentId));
    if (!appointment) throw notFound('appointment');
    if (appointment.status === 'cancelled') throw conflict('wrong_status', { status: appointment.status });
    if (!config.payment.methods.includes(method)) throw invalid('method');
    const sum = parseMoney(amount);
    if (!(sum > 0)) throw invalid('amount');
    if (sum > balance(appointment)) throw conflict('overpaid', { debt: balance(appointment) });

    const payment = repos.payments.add({
      appointmentId: appointment.id,
      amount: sum,
      method,
      paidAt: stampOf(clock()),
    });
    bus.emit('payment.received', { payment, appointment });
    return { payment, balance: balance(appointment) };
  }

  function onCancelled(event) {
    const { appointment, late } = event;
    const paid = repos.payments.paidFor(appointment.id);
    if (!paid) return;
    const fee = late ? percentOf(appointment.price, config.cancel.lateFeePercent) : 0;
    event.refund = repos.payments.refund(appointment.id, Math.max(0, paid - fee));
  }

  function receipt(paymentId) {
    const payment = repos.payments.get(Number(paymentId));
    if (!payment) throw notFound('payment');
    const appointment = repos.appointments.details(payment.appointmentId);
    return { payment, appointment, balance: balance(appointment) };
  }

  // Mühasib bu faylda "paid" sütununu doldurub geri yükləyir
  function exportDebts() {
    const rows = repos.appointments.withDebt().map((row) => [row.id, row.patient, row.phone, plain(row.debt), '']);
    return toCsv(DEBT_COLUMNS, rows);
  }

  function importDebts(text) {
    const [head, ...lines] = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
    const columns = splitLine(head || '');
    if (DEBT_COLUMNS.some((name) => !columns.includes(name))) throw new AppError('bad_import');
    const result = { paid: 0, total: 0, skipped: [] };
    for (const line of lines) {
      const cells = splitLine(line);
      const row = Object.fromEntries(columns.map((name, i) => [name, cells[i] ?? '']));
      if (!row.paid.trim()) continue;
      try {
        const { payment } = pay({ appointmentId: row.id, amount: row.paid, method: 'transfer' });
        result.paid += 1;
        result.total += payment.amount;
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
        result.skipped.push({ id: row.id, code: error.code });
      }
    }
    return result;
  }

  return {
    balance,
    pay,
    receipt,
    exportDebts,
    importDebts,
    listen() {
      bus.on('appointment.cancelled', onCancelled);
    },
  };
}
