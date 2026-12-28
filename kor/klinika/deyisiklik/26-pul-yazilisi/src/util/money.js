// Məbləğ bazada qəpiklə, tam ədəd kimi saxlanır

const SIGN = '₼';

export function formatMoney(qepik) {
  return `${(qepik / 100).toFixed(2).replace('.', ',')} ${SIGN}`;
}

// "12", "12,5", "12.50 ₼" -> qəpik; anlaşılmazsa NaN
export function parseMoney(input) {
  if (typeof input === 'number') return Math.round(input * 100);
  const text = String(input ?? '').replace(SIGN, '').replace(/\s/g, '').replace(',', '.');
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!m) return NaN;
  return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
}

export function percentOf(qepik, percent) {
  return Math.round((qepik * percent) / 100);
}

export function withDiscount(qepik, percent) {
  return qepik - percentOf(qepik, percent);
}
