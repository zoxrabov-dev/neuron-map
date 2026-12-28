import { AppError } from '../core/errors.js';
import { addDays, dateRange, formatDate, splitStamp } from '../util/dates.js';
import { formatMoney } from '../util/money.js';
import { toCsv } from '../util/text.js';

const registry = new Map();

const FORMATS = {
  money: formatMoney,
  date: formatDate,
  yesno: (value) => (value ? 'bəli' : ''),
};

export function defineReport(name, report) {
  registry.set(name, report);
}

export const reportNames = () => [...registry.keys()];

defineReport('income', {
  columns: [
    { key: 'methodName', title: 'Üsul' },
    { key: 'count', title: 'Say' },
    { key: 'amount', title: 'Alınıb', format: 'money' },
    { key: 'refunded', title: 'Qaytarılıb', format: 'money' },
    { key: 'net', title: 'Qalır', format: 'money' },
  ],
  run({ repos, texts }, { from, to }) {
    return repos.payments.totalsByMethod(from, addDays(to, 1)).map((row) => ({
      ...row,
      methodName: texts.method[row.method],
      net: row.amount - row.refunded,
    }));
  },
  totals: ['count', 'amount', 'refunded', 'net'],
});

defineReport('load', {
  columns: [
    { key: 'date', title: 'Tarix', format: 'date' },
    { key: 'visits', title: 'Qəbul' },
    { key: 'minutes', title: 'Dəqiqə' },
    { key: 'first', title: 'İlk saat' },
  ],
  run({ repos }, { from, to }) {
    const all = repos.appointments.between(from, to).filter((a) => !['cancelled', 'no_show'].includes(a.status));
    return dateRange(from, to).map((date) => {
      const day = all.filter((a) => splitStamp(a.startsAt).date === date);
      return {
        date,
        visits: day.length,
        minutes: day.reduce((sum, a) => sum + a.duration, 0),
        first: day.length ? splitStamp(day[0].startsAt).time : '',
      };
    });
  },
  totals: ['visits', 'minutes'],
});

defineReport('patients', {
  columns: [
    { key: 'fullName', title: 'Ad' },
    { key: 'phone', title: 'Telefon' },
    { key: 'vip', title: 'VIP', format: 'yesno' },
    { key: 'note', title: 'Qeyd' },
  ],
  run: ({ repos }) => repos.patients.all('fullName'),
});

defineReport('noShow', {
  columns: [
    { key: 'patient', title: 'Xəstə' },
    { key: 'phone', title: 'Telefon' },
    { key: 'count', title: 'Say' },
  ],
  run({ repos }, { from, to }) {
    const byPhone = new Map();
    for (const a of repos.appointments.between(from, to)) {
      if (a.status !== 'no_show') continue;
      const row = byPhone.get(a.phone) ?? { patient: a.patient, phone: a.phone, count: 0 };
      row.count += 1;
      byPhone.set(a.phone, row);
    }
    return [...byPhone.values()].sort((a, b) => b.count - a.count);
  },
  totals: ['count'],
});

defineReport('cancelled', {
  columns: [
    { key: 'doctor', title: 'Həkim' },
    { key: 'count', title: 'Say' },
    { key: 'lost', title: 'İtirilən gəlir', format: 'money' },
  ],
  run({ repos }, { from, to }) {
    const byDoctor = new Map();
    for (const a of repos.appointments.between(from, to)) {
      if (a.status !== 'cancelled') continue;
      const row = byDoctor.get(a.doctorId) ?? { doctor: a.doctor, count: 0, lost: 0 };
      row.count += 1;
      row.lost += a.price;
      byDoctor.set(a.doctorId, row);
    }
    return [...byDoctor.values()].sort((a, b) => b.lost - a.lost);
  },
  totals: ['count', 'lost'],
});

export function runReport(name, context, range) {
  const report = registry.get(name);
  if (!report) throw new AppError('unknown_report', 404, { name });
  const rows = report.run(context, range);
  const totals = {};
  for (const key of report.totals || []) totals[key] = rows.reduce((sum, row) => sum + row[key], 0);
  return { name, title: context.texts.report[name], columns: report.columns, rows, totals };
}

export function reportLines({ columns, rows }) {
  return rows.map((row) => columns.map(({ key, format }) => (format ? FORMATS[format](row[key]) : String(row[key] ?? ''))));
}

export function reportCsv(report) {
  return toCsv(report.columns.map((c) => c.title), reportLines(report));
}

export function digest(context, range) {
  const parts = context.config.reports.daily.map((name) => {
    const { title, columns, totals } = runReport(name, context, range);
    const items = columns
      .filter(({ key }) => key in totals)
      .map(({ key, title: label, format }) => `${label}: ${format ? FORMATS[format](totals[key]) : totals[key]}`);
    return `${title} — ${items.join(', ')}`;
  });
  return [`${context.config.name}, ${formatDate(range.from)}`, ...parts].join('\n');
}
