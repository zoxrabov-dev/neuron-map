// Xidmət konteyneri: hər xidmət adla qeyd olunur və ilk istənəndə qurulur.
export type Factory<T = unknown> = (c: Container) => T;

export class Container {
  #factories = new Map<string, Factory>();
  #instances = new Map<string, unknown>();
  #building: string[] = [];

  register<T>(name: string, factory: Factory<T>): this {
    if (this.#factories.has(name)) throw new Error(`"${name}" artıq qeyd olunub`);
    this.#factories.set(name, factory);
    return this;
  }

  // Hazır obyekt; əvvəl qurulmuş xidməti də əvəz edir.
  value<T>(name: string, instance: T): this {
    this.#factories.set(name, () => instance);
    this.#instances.set(name, instance);
    return this;
  }

  has(name: string): boolean {
    return this.#factories.has(name);
  }

  names(): string[] {
    return [...this.#factories.keys()];
  }

  get<T = any>(name: string): T {
    if (this.#instances.has(name)) return this.#instances.get(name) as T;
    const factory = this.#factories.get(name);
    if (!factory) throw new Error(`Xidmət tapılmadı: ${name}`);
    if (this.#building.includes(name)) {
      throw new Error(`Dövri asılılıq: ${[...this.#building, name].join(' > ')}`);
    }
    this.#building.push(name);
    try {
      const instance = factory(this) as T;
      this.#instances.set(name, instance);
      return instance;
    } finally {
      this.#building.pop();
    }
  }

  // "cart.add" kimi yazını xidmətin metoduna çevirir.
  action(path: string): (...args: any[]) => unknown {
    const [service, method] = path.split('.');
    const target = this.get<any>(service);
    if (typeof target[method] !== 'function') throw new Error(`Əməliyyat tapılmadı: ${path}`);
    return target[method].bind(target);
  }
}
