// Hadisə şini. Ad "mövzu.hadisə" şəklindədir, "mövzu.*" hamısını tutur.
export type Listener = (payload: any, name: string) => unknown;

export interface BusFailure {
  name: string;
  error: unknown;
}

export class EventBus {
  #listeners: Array<{ pattern: string; fn: Listener }> = [];
  failures: BusFailure[] = [];

  on(pattern: string, fn: Listener): () => void {
    const entry = { pattern, fn };
    this.#listeners.push(entry);
    return () => {
      this.#listeners = this.#listeners.filter((item) => item !== entry);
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
    let called = 0;
    for (const { pattern, fn } of [...this.#listeners]) {
      if (!matches(pattern, name)) continue;
      called += 1;
      try {
        await fn(payload, name);
      } catch (error) {
        this.failures.push({ name, error });
      }
    }
    return called;
  }
}

export function matches(pattern: string, name: string): boolean {
  if (pattern === '*' || pattern === name) return true;
  return pattern.endsWith('.*') && name.startsWith(pattern.slice(0, -1));
}
