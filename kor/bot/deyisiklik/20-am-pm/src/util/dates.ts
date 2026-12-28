import { normalize } from './text.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

// Yerli vaxt UTC-dən `offset` dəqiqə irəlidədir (Bakı = 240)
function local(date: Date, offset: number): Date {
  return new Date(date.getTime() + offset * MINUTE);
}

export function dayKey(date: Date, offset: number): string {
  const d = local(date, offset);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function monthKey(date: Date, offset: number): string {
  return dayKey(date, offset).slice(0, 7);
}

export function toStamp(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function atLocal(day: string, hour: number, minute: number, offset: number): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hour, minute) - offset * MINUTE);
}

export function localHour(date: Date, offset: number): number {
  return local(date, offset).getUTCHours();
}

export function formatDay(day: string, lang: string): string {
  const [y, m, d] = day.split('-');
  return lang === 'en' ? `${d}/${m}/${y}` : `${d}.${m}.${y}`;
}

export function formatWhen(stamp: string | number | Date, lang: string, offset: number): string {
  const date = new Date(stamp);
  const d = local(date, offset);
  return `${formatDay(dayKey(date, offset), lang)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export interface When {
  at: Date;
  rest: string;
}

const UNITS: Array<[RegExp, number]> = [
  [/^(deqiqe|deq|min|minute|minutes|мин|минут|минуту|минуты)$/, MINUTE],
  [/^(saat|hour|hours|час|часа|часов)$/, HOUR],
  [/^(gun|day|days|день|дня|дней)$/, DAY],
];

const DAY_WORDS: Record<string, number> = {
  bugun: 0, today: 0, сегодня: 0,
  sabah: 1, tomorrow: 1, завтра: 1,
  birigun: 2, послезавтра: 2,
};

const FILLERS = new Set(['saat', 'at', 'in', 'в', 'через', 'sonra']);

const CLOCK_RE = /^(\d{1,2})(?:[:.](\d{2}))?(am|pm)?$/i;

function unitOf(word: string): number | null {
  return UNITS.find(([re]) => re.test(word))?.[1] ?? null;
}

// «sabah 9:30 çörək al», «15 dəqiqə sonra zəng», «через 2 часа ...», «2026-12-31 10:00 ...», «at 7pm ...»
export function parseWhen(text: string, now: Date, offset: number): When | null {
  const words = text.trim().split(/\s+/);
  let i = 0;
  const peek = (k = 0): string => normalize(words[i + k] ?? '');
  const skipFillers = (): void => {
    while (FILLERS.has(peek())) i += 1;
  };
  const rest = (): string => words.slice(i).join(' ');

  skipFillers();

  const amount = /^\d+$/.test(peek()) ? Number(peek()) : null;
  const unit = amount === null ? null : unitOf(peek(1));
  if (amount !== null && unit !== null) {
    i += 2;
    skipFillers();
    return { at: new Date(now.getTime() + amount * unit), rest: rest() };
  }

  let day: string | null = null;
  let explicitDay = false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(words[i] ?? '')) {
    day = words[i];
    explicitDay = true;
    i += 1;
  } else if (peek() in DAY_WORDS) {
    day = dayKey(new Date(now.getTime() + DAY_WORDS[peek()] * DAY), offset);
    explicitDay = true;
    i += 1;
  }
  skipFillers();

  const clock = CLOCK_RE.exec(words[i] ?? '');
  if (!clock) return explicitDay && day ? { at: atLocal(day, 9, 0, offset), rest: rest() } : null;
  const hour = (Number(clock[1]) % 12) + (clock[3]?.toLowerCase() === 'pm' ? 12 : 0);
  const minute = Number(clock[2] ?? 0);
  if (hour > 23 || minute > 59) return null;
  i += 1;

  let at = atLocal(day ?? dayKey(now, offset), hour, minute, offset);
  // gün deyilməyibsə və saat keçibsə, sabahkı gündür
  if (!explicitDay && at <= now) at = new Date(at.getTime() + DAY);
  return { at, rest: rest() };
}
