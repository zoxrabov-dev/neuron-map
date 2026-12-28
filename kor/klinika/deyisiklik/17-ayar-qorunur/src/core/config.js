import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function merge(base, extra = {}) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    out[key] = isPlain(value) && isPlain(base[key]) ? merge(base[key], value) : value;
  }
  return out;
}

export function readJson(...parts) {
  return JSON.parse(readFileSync(join(...parts), 'utf8'));
}

function check(config) {
  const { booking, payment } = config;
  if (!(booking.slotMinutes > 0)) throw new Error('booking.slotMinutes müsbət olmalıdır');
  if (!payment.methods.length) throw new Error('payment.methods boşdur');
  return config;
}

// Yüklənən ayar təsadüfən dəyişməsin
function lock(value) {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(lock);
    Object.freeze(value);
  }
  return value;
}

export function loadConfig(root, overrides) {
  return lock(check(merge(readJson(root, 'ayar', 'klinika.json'), overrides)));
}

export const loadRoles = (root) => readJson(root, 'ayar', 'rollar.json');
export const loadTexts = (root, lang = 'az') => readJson(root, 'metnler', `${lang}.json`);
