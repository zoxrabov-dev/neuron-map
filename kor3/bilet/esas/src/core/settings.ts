import { readFileSync } from 'node:fs';

const DEFAULTS = new URL('../../config/default.json', import.meta.url);
const ENV_PREFIX = 'BILET_';

type Tree = Record<string, any>;

export class Settings {
  #data: Tree;

  constructor(data: Tree) {
    this.#data = data;
  }

  get<T = any>(path: string, fallback?: T): T {
    let node: any = this.#data;
    for (const part of path.split('.')) {
      if (node === null || typeof node !== 'object' || !(part in node)) {
        if (fallback === undefined) throw new Error(`Ayar yoxdur: ${path}`);
        return fallback;
      }
      node = node[part];
    }
    return node as T;
  }

  set(path: string, value: unknown): void {
    const parts = path.split('.');
    const last = parts.pop() as string;
    let node = this.#data;
    for (const part of parts) node = node[part] ??= {};
    node[last] = value;
  }
}

export function loadSettings(overrides: Tree = {}, env: Record<string, string | undefined> = {}): Settings {
  const settings = new Settings(JSON.parse(readFileSync(DEFAULTS, 'utf8')));
  applyTree(settings, overrides);
  applyEnv(settings, env);
  return settings;
}

function applyTree(settings: Settings, tree: Tree, prefix = ''): void {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const isTree = value !== null && typeof value === 'object' && !Array.isArray(value);
    if (isTree) applyTree(settings, value, path);
    else settings.set(path, value);
  }
}

// BILET_BOOKING__HOLD_MINUTES=20 → booking.holdMinutes = 20
function applyEnv(settings: Settings, env: Record<string, string | undefined>): void {
  for (const [name, raw] of Object.entries(env)) {
    if (!name.startsWith(ENV_PREFIX) || raw === undefined) continue;
    const path = name
      .slice(ENV_PREFIX.length)
      .split('__')
      .map((part) => part.toLowerCase().replace(/_(\w)/g, (_, letter) => letter.toUpperCase()))
      .join('.');
    settings.set(path, parseEnvValue(raw));
  }
}

function parseEnvValue(raw: string): unknown {
  if (raw === 'true' || raw === 'false') return raw === 'true';
  if (raw !== '' && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}
