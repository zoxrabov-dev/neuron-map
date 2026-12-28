import { readdirSync, readFileSync } from 'node:fs';

type Texts = { [key: string]: string | Texts };

export type Translate = (locale: string, key: string, params?: Record<string, unknown>) => string;

const LOCALES = new URL('../../locales/', import.meta.url);

export function createI18n(fallback: string) {
  const texts: Record<string, Texts> = {};
  for (const file of readdirSync(LOCALES)) {
    if (file.endsWith('.json')) texts[file.slice(0, -5)] = JSON.parse(readFileSync(new URL(file, LOCALES), 'utf8'));
  }

  function lookup(locale: string, key: string): string | undefined {
    let node: string | Texts | undefined = texts[locale];
    for (const part of key.split('.')) {
      if (node === undefined || typeof node === 'string') return undefined;
      node = node[part];
    }
    return typeof node === 'string' ? node : undefined;
  }

  // Tapılmasa əsas dildə axtarılır, orada da yoxdursa açarın özü qayıdır.
  function t(locale: string, key: string, params: Record<string, unknown> = {}): string {
    const text = lookup(locale, key) ?? lookup(fallback, key) ?? key;
    return text.replace(/\{(\w+)\}/g, (whole, name) => (name in params ? String(params[name]) : whole));
  }

  // "en-US,en;q=0.9,az;q=0.8" → tanıdığımız ilk dil
  function pickLocale(header = ''): string {
    for (const part of header.split(',')) {
      const code = part.split(';')[0].trim().slice(0, 2).toLowerCase();
      if (code in texts) return code;
    }
    return fallback;
  }

  return { t: t as Translate, pickLocale, locales: Object.keys(texts).sort() };
}
