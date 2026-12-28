import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Tree = Record<string, any>;

const ENV_PREFIX = 'BOT_';

function isTree(value: unknown): value is Tree {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function merge(base: Tree, extra: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    out[key] = isTree(value) && isTree(out[key]) ? merge(out[key], value) : value;
  }
  return out;
}

function coerce(raw: string): unknown {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (raw !== '' && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}

// BOT_limits__perMinute=5  →  limits.perMinute
export function fromEnv(env: Record<string, string | undefined>): Tree {
  const tree: Tree = {};
  for (const [name, raw] of Object.entries(env)) {
    if (!name.startsWith(ENV_PREFIX) || raw === undefined) continue;
    const path = name.slice(ENV_PREFIX.length).split('__');
    let node = tree;
    for (const part of path.slice(0, -1)) node = node[part] ??= {};
    node[path.at(-1)!] = coerce(raw);
  }
  return tree;
}

export class Config {
  #tree: Tree;

  constructor(tree: Tree) {
    this.#tree = tree;
  }

  static load(root: string, overrides: Tree = {}, env: Record<string, string | undefined> = {}): Config {
    const base = JSON.parse(readFileSync(join(root, 'ayar', 'default.json'), 'utf8'));
    return new Config(merge(merge(base, fromEnv(env)), overrides));
  }

  get<T>(path: string, fallback?: T): T {
    let node: any = this.#tree;
    for (const part of path.split('.')) {
      if (!isTree(node)) return fallback as T;
      node = node[part];
    }
    return (node ?? fallback) as T;
  }

  set(path: string, value: unknown): void {
    const parts = path.split('.');
    let node = this.#tree;
    for (const part of parts.slice(0, -1)) node = node[part] ??= {};
    node[parts.at(-1)!] = value;
  }
}
