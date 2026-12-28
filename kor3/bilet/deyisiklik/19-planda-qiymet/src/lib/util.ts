import { randomBytes } from 'node:crypto';

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

// HTTP cavabına çevrilən xəta; mətn dil fayllarından "error.<code>" ilə götürülür.
export class AppError extends Error {
  status: number;
  code: string;
  params: Record<string, unknown>;

  constructor(status: number, code: string, params: Record<string, unknown> = {}) {
    super(code);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

/* ---------- pul ---------- */

// compact: tam məbləğdə qəpik yazılmır (60 AZN).
export function formatMoney(cents: number, currency = 'AZN', { compact = false } = {}): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return compact && rest === '00' ? `${sign}${whole} ${currency}` : `${sign}${whole}.${rest} ${currency}`;
}

export function percentOf(cents: number, percent: number): number {
  return Math.round((cents * percent) / 100);
}

/* ---------- vaxt ---------- */

export function addMinutes(date: Date | string, minutes: number): string {
  return new Date(new Date(date).getTime() + minutes * 60_000).toISOString();
}

export function dayOf(date: Date | string, offsetMinutes = 0): string {
  return addMinutes(date, offsetMinutes).slice(0, 10);
}

export function formatDate(iso: string, offsetMinutes = 0): string {
  const [day, time] = addMinutes(iso, offsetMinutes).split('T');
  const [year, month, date] = day.split('-');
  return `${date}.${month}.${year} ${time.slice(0, 5)}`;
}

export function daysBetween(from: Date | string, to: Date | string): number {
  return Math.floor((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000);
}

/* ---------- mətn ---------- */

export function toJson(value: unknown): string {
  return JSON.stringify(value, (_key, item) => (typeof item === 'bigint' ? Number(item) : item));
}

export function escapeHtml(text: unknown): string {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function csvLine(cells: unknown[]): string {
  return cells
    .map((cell) => {
      const text = String(cell ?? '');
      return /[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    })
    .join(';');
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ';') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (char !== '\r') cell += char;
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell]);
  return rows;
}

const LATIN: Record<string, string> = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ğ: 'g', ş: 's', ç: 'c' };

export function slugify(title: string): string {
  return title
    .replaceAll('İ', 'i')
    .replaceAll('I', 'ı')
    .toLowerCase()
    .replace(/[əıöüğşç]/g, (letter) => LATIN[letter])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(6).toString('hex')}`;
}

/* ---------- baza sətirləri ---------- */

export function camelKeys<T = any>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[key.replace(/_(\w)/g, (_, letter) => letter.toUpperCase())] = value;
  }
  return result as T;
}

export function snakeKey(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
