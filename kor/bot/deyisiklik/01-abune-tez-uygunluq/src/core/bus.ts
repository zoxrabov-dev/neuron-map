export interface BusEvent<T = any> {
  name: string;
  payload: T;
  seq: number;
}

export type Handler<T = any> = (payload: T, event: BusEvent<T>) => void | Promise<void>;

type Matcher = (name: string) => boolean;

interface Subscription {
  matches: Matcher;
  handler: Handler;
  priority: number;
  once: boolean;
  order: number;
}

export interface OnOptions {
  priority?: number;
  once?: boolean;
}

const HISTORY_SIZE = 50;

// Qəlib abunə olanda bir dəfə hazırlanır, hər hadisədə yenidən oxunmur
function compile(pattern: string): Matcher {
  if (pattern === '*') return () => true;
  if (!pattern.endsWith('.*')) return (name) => name === pattern;
  const prefix = pattern.slice(0, -1);
  return (name) => name === pattern || name.startsWith(prefix);
}

export class EventBus {
  #subs: Subscription[] = [];
  #order = 0;
  #seq = 0;
  history: BusEvent[] = [];

  on<T = any>(pattern: string, handler: Handler<T>, options: OnOptions = {}): () => void {
    const sub: Subscription = {
      matches: compile(pattern),
      handler: handler as Handler,
      priority: options.priority ?? 0,
      once: options.once ?? false,
      order: this.#order++,
    };
    this.#subs.push(sub);
    this.#subs.sort((a, b) => b.priority - a.priority || a.order - b.order);
    return () => this.#drop(sub);
  }

  once<T = any>(pattern: string, handler: Handler<T>): () => void {
    return this.on(pattern, handler, { once: true });
  }

  listeners(name: string): number {
    return this.#subs.filter((s) => s.matches(name)).length;
  }

  async emit(name: string, payload: unknown = {}): Promise<BusEvent> {
    const event: BusEvent = { name, payload, seq: ++this.#seq };
    this.#remember(event);
    const targets = this.#subs.filter((s) => s.matches(name));
    for (const sub of targets) {
      if (sub.once) this.#drop(sub);
      await this.#deliver(sub, event);
    }
    return event;
  }

  async #deliver(sub: Subscription, event: BusEvent): Promise<void> {
    try {
      await sub.handler(event.payload, event);
    } catch (error) {
      // bir dinləyicinin xətası o birilərini saxlamır
      if (event.name === 'bus.error') return;
      await this.emit('bus.error', { source: event.name, message: (error as Error).message });
    }
  }

  #drop(sub: Subscription): void {
    this.#subs = this.#subs.filter((s) => s !== sub);
  }

  #remember(event: BusEvent): void {
    this.history.push(event);
    if (this.history.length > HISTORY_SIZE) this.history.shift();
  }
}
