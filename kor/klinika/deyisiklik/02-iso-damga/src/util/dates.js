// Tarix 'YYYY-MM-DD', saat 'HH:MM' sətri kimi gəzir

const two = (n) => String(n).padStart(2, '0');

export function minutesOf(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function timeOf(minutes) {
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}

export function dateOf(date) {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// ISO 8601: başqa sistemlər də bu şəkli oxuyur
export function joinStamp(date, time) {
  return `${date}T${time}`;
}

export function splitStamp(stamp) {
  const [date, time] = stamp.split(/[T ]/);
  return { date, time: time.slice(0, 5) };
}

export function stampOf(date) {
  return joinStamp(dateOf(date), timeOf(date.getHours() * 60 + date.getMinutes()));
}

function toUtc(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

const DAY = 24 * 60 * 60 * 1000;

export function addDays(iso, days) {
  return fromUtc(toUtc(iso) + days * DAY);
}

export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY);
}

// Bazar ertəsi 1, bazar 7
export function weekdayOf(iso) {
  return new Date(toUtc(iso)).getUTCDay() || 7;
}

export function dateRange(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function shiftStamp(stamp, minutes) {
  const { date, time } = splitStamp(stamp);
  const total = minutesOf(time) + minutes;
  const days = Math.floor(total / 1440);
  return joinStamp(addDays(date, days), timeOf(total - days * 1440));
}

export function minutesBetween(from, to) {
  const a = splitStamp(from);
  const b = splitStamp(to);
  return daysBetween(a.date, b.date) * 1440 + minutesOf(b.time) - minutesOf(a.time);
}

export function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const ms = toUtc(value);
  return !Number.isNaN(ms) && fromUtc(ms) === value;
}

export function isTime(value) {
  const minutes = minutesOf(value || '');
  return minutes >= 0 && minutes < 1440;
}
