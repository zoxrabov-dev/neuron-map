// Məbləğ bazada qəpiklə, tam ədəd kimi saxlanır

const SIGN = '₼';
const GAP = '\u00a0';

const grouped = (whole) => String(whole).replace(/\B(?=(\d{3})+$)/g, GAP);

export function formatMoney(qepik) {
  const sign = qepik < 0 ? '-' : '';
  const abs = Math.abs(qepik);
  const whole = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${grouped(whole)},${rest} ${SIGN}`;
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
