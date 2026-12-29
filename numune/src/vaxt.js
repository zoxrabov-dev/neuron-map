// Vaxt həmişə dəqiqə ilə saxlanır (tam ədəd); ekrana yalnız burada çevrilir.
export function vaxt(deqiqe) {
  return `${(deqiqe / 60).toFixed(2)} saat`;
}

export function fasile(deqiqe, faiz) {
  return Math.round(deqiqe * (1 + faiz / 100));
}
