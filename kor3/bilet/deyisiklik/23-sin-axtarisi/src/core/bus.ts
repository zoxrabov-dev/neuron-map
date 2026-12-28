// Hadisə şini. Ad "mövzu.hadisə" şəklindədir, "mövzu.*" hamısını tutur.
export type Listener = (payload: any, name: string) => unknown;

export interface BusFailure {
  name: string;
  error: unknown;
}

export class EventBus {
  #listeners: Array<{ pattern: string; fn: Listener }> = [];
  #byName = new Map<string, Array<{ pattern: string; fn: Listener }>>();
  failures: BusFailure[] = [];

  on(pattern: string, fn: Listener): () => void {
    const entry = { pattern, fn };
    this.#listeners.push(entry);
    this.#byName.clear();
    return () => {
      this.#listeners = this.#listeners.filter((item) => item !== entry);
      this.#byName.clear();
    };
  }

  once(pattern: string, fn: Listener): () => void {
    const off = this.on(pattern, (payload, name) => {
      off();
      return fn(payload, name);
    });
    return off;
  }

  // Dinləyənlər qeydiyyat sırası ilə, bir-bir; birinin xətası qalanını saxlamır.
  async emit(name: string, payload: any = {}): Promise<number> {
    const listeners = this.listenersOf(name);
    for (const { fn } of listeners) {
      try {
        await fn(payload, name);
      } catch (error) {
        this.failures.push({ name, error });
      }
    }
    return listeners.length;
  }

  // Hadisənin dinləyənləri bir dəfə tapılır, siyahı dəyişənə qədər saxlanır.
  private listenersOf(name: string): Array<{ pattern: string; fn: Listener }> {
    let found = this.#byName.get(name);
    if (!found) {
      found = this.#listeners.filter(({ pattern }) => matches(pattern, name));
      this.#byName.set(name, found);
    }
    return found;
  }
}

export function matches(pattern: string, name: string): boolean {
  if (pattern === '*' || pattern === name) return true;
  return pattern.endsWith('.*') && name.startsWith(pattern.slice(0, -1));
}
