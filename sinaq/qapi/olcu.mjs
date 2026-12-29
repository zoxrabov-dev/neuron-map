// Çıxış kodunun yanında hər dəstin öz hesabatını və bütün işlərin bitməsini yoxla.
export function isciSayi(x = '4') {
  if (!/^[1-9]\d*$/.test(x) || Number(x) > 32)
    throw new RangeError('TOR_ISCI 1 ilə 32 arasında tam ədəd olmalıdır.');
  return Number(x);
}

export function tam(gozlenen, neticeler) {
  return Number.isSafeInteger(gozlenen) && gozlenen > 0 &&
    neticeler.length === gozlenen && Array.from(neticeler).every(x => x === true);
}

const son = m => m.trim().split(/\r?\n/).at(-1);
export const sonIsare = (m, isare) => son(m) === isare;

export function duz(m, re = /(?:^|[ ;:])([1-9]\d*) \/ ([1-9]\d*) düz$/) {
  const x = son(m).match(re);
  return !!x && Number.isSafeInteger(+x[1]) && +x[1] > 0 && x[1] === x[2];
}

// Sütun itərsə, yalnız başlıq çıxarsa və ya hesabat yarımçıq qalarsa, qəbul etmə.
const pyAd = ['tərif', 'çağırış', 'oxunan', 'yazılan', 'mətn', 'idxal', 'görünmə', 'cəmi'];
const jsAd = ['tərif', 'çağırış', 'metod', 'sahə', 'mətn', 'idxal', 'ixrac'];
export function itki(m, dil) {
  if (dil !== 'py' && dil !== 'js') return false;
  const py = dil === 'py', adlar = py ? pyAd : jsAd, hedd = py ? 0.5 : 0.6;
  const re = py
    ? /^(\S+)[ \t]+(\d+)[ \t]+itən[ \t]+(\d+) \((\d+\.\d+) %\)[ \t]+artıq[ \t]+\d+ \(\d+\.\d+ %\)\r?$/gm
    : /^(\S+)[ \t]+lazım (\d+) itdi (\d+) (\d+\.\d+)% çıxan \d+ artıq \d+ \d+\.\d+%\r?$/gm;
  const olcu = [...m.matchAll(re)];
  if (olcu.length !== adlar.length || new Set(olcu.map(x => x[1])).size !== adlar.length) return false;
  if (!olcu.every(([, ad, n, iten, faiz]) =>
    adlar.includes(ad) && Number.isSafeInteger(+n) && +n > 0 && +iten <= +n &&
    +faiz <= hedd && Math.abs(100 * +iten / +n - +faiz) <= 0.00500001)) return false;
  if (py) {
    if (!/^[1-9]\d* fayl, [1-9]\d* sətir, oxunmayan 0;/m.test(m)) return false;
    const cem = olcu.find(x => x[1] === 'cəmi');
    if (!/^cəmi\s/.test(son(m))) return false;
    return [2, 3].every(i => olcu.reduce((s, x) => s + (x === cem ? 0 : +x[i]), 0) === +cem[i]);
  }
  return /^[1-9]\d* fayl \([1-9]\d*-dən\), \d+ KB, oxu \d+ ms, acorn oxuya bilmədi \d+\r?$/m.test(m);
}

export function tsOlcu(m) {
  const setirler = [...m.matchAll(/^([^:\r\n]+): ([1-9]\d*) fayl \| hüceyrə [1-9]\d*, itən 0, artıq \d+ \| çağırış [1-9]\d*, itən 0, artıq \d+ \| istinad [1-9]\d*, itən 0, artıq \d+\r?$/gm)];
  return setirler.length === 2 && setirler[0][1] === 'cetin.ts' && setirler[1][1] === 'bot';
}

export function yolOlcu(m) {
  return /^\+ JS \/ TS: [1-9]\d* iş, [1-9]\d* yer — itən 0, artıq 0\r?$/m.test(m) &&
    /^\+ Python: [1-9]\d* iş, [1-9]\d* yer — itən 0, artıq 0\r?$/m.test(m) &&
    sonIsare(m, 'Hamısı düz');
}

export function dozum(m) {
  return /^[1-9]\d* sınaq, xəta 0, yavaş \d+, \d+ ms\r?$/m.test(m) &&
    /^gizli: [1-9]\d* sınaq, çıxan 0$/.test(son(m));
}

export const qarmaq = m => duz(m, /^([1-9]\d*) yoxlama, ([1-9]\d*) düz · \d+ saniyə$/);
export const gizli = m => /^gizli: [1-9]\d* uydurma açar, tora düşən 0$/.test(son(m));
export const pozuq = m => /^POZUQ: [1-9]\d* yoxlamanın hamısı düz$/.test(son(m));
