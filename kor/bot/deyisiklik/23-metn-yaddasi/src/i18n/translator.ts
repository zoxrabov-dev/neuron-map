import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Lang } from '../core/types.ts';

type Dictionary = Record<string, string>;
type Params = Record<string, unknown>;

// Cüt yer sabit mətn, tək yer dəyərin adıdır; hər mətn bir dəfə bölünür
const compiled = new Map<string, string[]>();

function interpolate(template: string, params: Params): string {
  let parts = compiled.get(template);
  if (!parts) compiled.set(template, (parts = template.split(/\{(\w+)\}/)));
  return parts
    .map((part, i) => (i % 2 === 0 ? part : params[part] === undefined ? `{${part}}` : String(params[part])))
    .join('');
}

function pluralForm(lang: string, n: number): string {
  if (lang === 'ru') {
    const tens = n % 100;
    const ones = n % 10;
    if (ones === 1 && tens !== 11) return 'one';
    if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return 'few';
    return 'many';
  }
  return n === 1 ? 'one' : 'many';
}

export class Translator {
  #dicts = new Map<string, Dictionary>();
  fallback: Lang;

  constructor(dir: string, fallback: Lang = 'az') {
    this.fallback = fallback;
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.json')) continue;
      this.#dicts.set(file.slice(0, -5), JSON.parse(readFileSync(join(dir, file), 'utf8')));
    }
  }

  get languages(): string[] {
    return [...this.#dicts.keys()].sort();
  }

  has(lang: string, key: string): boolean {
    return key in (this.#dicts.get(lang) ?? {});
  }

  t(lang: string, key: string, params: Params = {}): string {
    const text = this.#dicts.get(lang)?.[key] ?? this.#dicts.get(this.fallback)?.[key];
    return text === undefined ? key : interpolate(text, params);
  }

  plural(lang: string, key: string, n: number, params: Params = {}): string {
    return this.t(lang, `${key}_${pluralForm(lang, n)}`, { n, ...params });
  }

  // Yazının əlifbasına görə dil: kiril → ru, Azərbaycan hərfi → az
  guess(text: string): Lang | null {
    if (/[а-яё]/i.test(text)) return 'ru';
    if (/[əğıöüçş]/i.test(text)) return 'az';
    return null;
  }
}
