import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Lang } from '../core/types.ts';

type Dictionary = Record<string, string>;
type Params = Record<string, unknown>;

function interpolate(template: string, params: Params): string {
  return template.replace(/\{(\w+)\}/g, (whole, name) =>
    params[name] === undefined ? whole : String(params[name]));
}

const rules = new Map<string, Intl.PluralRules>();

function pluralForm(lang: string, n: number): string {
  let rule = rules.get(lang);
  if (!rule) rules.set(lang, (rule = new Intl.PluralRules(lang)));
  return rule.select(n);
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
