// Məbləğ bazada qəpiklə, tam ədəd kimi saxlanır

const SIGN = '₼';

export function formatMoney(qepik) {
  const sign = qepik < 0 ? '-' : '';
  const abs = Math.abs(qepik);
  const whole = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${whole},${rest} ${SIGN}`;
}

// "12", "12,5", "12.50 ₼", "12 AZN" -> qəpik; anlaşılmazsa NaN
export function parseMoney(input) {
  const text = String(input ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  return text ? Math.round(Number(text) * 100) : NaN;
}

export function percentOf(qepik, percent) {
  return Math.round((qepik * percent) / 100);
}

export function withDiscount(qepik, percent) {
  return qepik - percentOf(qepik, percent);
}
