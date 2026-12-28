// Sadə hadisə şini: dinləyicilər yazılma sırası ilə çağırılır

const matches = (pattern, name) => {
  if (pattern === '*' || pattern === name) return true;
  return pattern.endsWith('.*') && name.startsWith(pattern.slice(0, -1));
};

export function createBus() {
  const listeners = [];

  return {
    // Qayıdan funksiya dinləyicini çıxarır
    on(pattern, handler) {
      const entry = { pattern, handler };
      listeners.push(entry);
      return () => {
        const at = listeners.indexOf(entry);
        if (at >= 0) listeners.splice(at, 1);
      };
    },

    once(pattern, handler) {
      const off = this.on(pattern, (payload, name) => {
        off();
        handler(payload, name);
      });
      return off;
    },

    emit(name, payload = {}) {
      for (const { pattern, handler } of [...listeners]) {
        if (matches(pattern, name)) handler(payload, name);
      }
      return payload;
    },
  };
}
