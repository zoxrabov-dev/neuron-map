// Kiçik yoxlama kitabxanası və sorğu sxemləri.
export type Rule<T = any> = (value: unknown, path: string, issues: string[]) => T;

export class ValidationError extends Error {
  issues: string[];

  constructor(issues: string[]) {
    super(issues.join('; '));
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

export function text({ min = 0, max = 200 } = {}): Rule<string> {
  return (value, path, issues) => {
    if (typeof value !== 'string') {
      issues.push(`${path}: mətn olmalıdır`);
      return '';
    }
    const trimmed = value.trim();
    if (trimmed.length < min) issues.push(`${path}: ən azı ${min} hərf`);
    if (trimmed.length > max) issues.push(`${path}: ən çoxu ${max} hərf`);
    return trimmed;
  };
}

export function integer({ min = -Infinity, max = Infinity } = {}): Rule<number> {
  return (value, path, issues) => {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof number !== 'number' || !Number.isInteger(number)) {
      issues.push(`${path}: tam ədəd olmalıdır`);
      return 0;
    }
    if (number < min) issues.push(`${path}: ən azı ${min}`);
    if (number > max) issues.push(`${path}: ən çoxu ${max}`);
    return number;
  };
}

// Ünvanda böyük-kiçik hərf fərq etmir, ona görə bir cür saxlanır.
export function email(): Rule<string> {
  return (value, path, issues) => {
    const address = String(value ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) issues.push(`${path}: e-poçt düzgün deyil`);
    return address;
  };
}

export function oneOf<T extends string>(...options: T[]): Rule<T> {
  return (value, path, issues) => {
    if (!options.includes(value as T)) issues.push(`${path}: ${options.join(' | ')} olmalıdır`);
    return value as T;
  };
}

export function list<T>(item: Rule<T>, { min = 0, max = 100 } = {}): Rule<T[]> {
  return (value, path, issues) => {
    if (!Array.isArray(value)) {
      issues.push(`${path}: siyahı olmalıdır`);
      return [];
    }
    if (value.length < min) issues.push(`${path}: ən azı ${min} element`);
    if (value.length > max) issues.push(`${path}: ən çoxu ${max} element`);
    return value.map((entry, index) => item(entry, `${path}[${index}]`, issues));
  };
}

export function optional<T>(rule: Rule<T>, fallback?: T): Rule<T | undefined> {
  return (value, path, issues) =>
    value === undefined || value === null || value === '' ? fallback : rule(value, path, issues);
}

// Sxemdə olmayan sahələr nəticəyə düşmür.
export function shape(fields: Record<string, Rule>): Rule<Record<string, any>> {
  return (value, path, issues) => {
    const source = (value ?? {}) as Record<string, unknown>;
    if (typeof source !== 'object' || Array.isArray(source)) {
      issues.push(`${path || 'sorğu'}: obyekt olmalıdır`);
      return {};
    }
    const result: Record<string, unknown> = {};
    for (const [name, rule] of Object.entries(fields)) {
      result[name] = rule(source[name], path ? `${path}.${name}` : name, issues);
    }
    return result;
  };
}

export const schemas: Record<string, Rule> = {
  'cart.open': shape({ eventId: text({ min: 1 }) }),
  'cart.add': shape({ seats: list(text({ min: 3, max: 6 }), { min: 1, max: 20 }) }),
  'cart.drop': shape({ seat: text({ min: 3, max: 6 }) }),
  'cart.pick': shape({ count: integer({ min: 1, max: 20 }), zone: optional(text()) }),
  'cart.promo': shape({ code: text({ min: 3, max: 20 }) }),
  'checkout.pay': shape({
    name: text({ min: 2, max: 80 }),
    email: email(),
    token: text({ min: 3 }),
    locale: optional(oneOf('az', 'en', 'ru')),
  }),
  'refund.request': shape({ email: email(), reason: optional(text({ max: 300 }), '') }),
  'gate.scan': shape({ code: text({ min: 5, max: 80 }), gate: optional(text(), 'Əsas') }),
};

export function validate(name: string, input: unknown): any {
  const schema = schemas[name];
  if (!schema) throw new Error(`Sxem yoxdur: ${name}`);
  const issues: string[] = [];
  const result = schema(input, '', issues);
  if (issues.length > 0) throw new ValidationError(issues);
  return result;
}
