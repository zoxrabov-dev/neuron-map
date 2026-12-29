// Hadisələr: bir yer xəbər verir, başqa yerlər dinləyir. Onları yalnız hadisənin adı bağlayır.
export function createHadise() {
  const dinleyen = new Map();
  return {
    dinle(ad, fn) {
      if (!dinleyen.has(ad)) dinleyen.set(ad, []);
      dinleyen.get(ad).push(fn);
    },
    xeber(ad, melumat) {
      for (const fn of dinleyen.get(ad) ?? []) fn(melumat);
    },
  };
}
