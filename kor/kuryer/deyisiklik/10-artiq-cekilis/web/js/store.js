// Səhifənin halı: açar -> dəyər, dəyişəndə abunəçilər çağırılır.

const PREFIX = "kuryer.";

export function createStore(initial = {}, storage = null) {
  const state = { ...initial };
  const listeners = new Map();
  const kept = new Set();

  function get(key) {
    return state[key];
  }

  function set(key, value) {
    if (Object.is(state[key], value)) return;
    state[key] = value;
    if (kept.has(key)) storage?.setItem(PREFIX + key, JSON.stringify(value));
    for (const fn of listeners.get(key) ?? []) fn(value);
  }

  function subscribe(key, fn) {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(fn);
    return () => listeners.get(key).delete(fn);
  }

  /** Səhifə yenidən açılanda da qalsın */
  function keep(key) {
    kept.add(key);
    const saved = storage?.getItem(PREFIX + key);
    if (saved) {
      try {
        state[key] = JSON.parse(saved);
      } catch {
        storage.removeItem(PREFIX + key);
      }
    }
  }

  return { get, set, subscribe, keep };
}
