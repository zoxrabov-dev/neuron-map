// Sadə hadisə şini: dinləyicilər yazılma sırası ilə çağırılır

const matches = (pattern, name) => {
  if (pattern === '*' || pattern === name) return true;
  return pattern.endsWith('.*') && name.startsWith(pattern.slice(0, -1));
};

export function createBus() {
  const listeners = [];

  return {
    on(pattern, handler) {
      listeners.push({ pattern, handler });
    },

    emit(name, payload = {}) {
      for (const { pattern, handler } of listeners) {
        if (matches(pattern, name)) handler(payload, name);
      }
      return payload;
    },
  };
}
