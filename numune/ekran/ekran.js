// Ekran: siyahı dəyişəndə yuxarıdakı cəmi təzələyir.
import { vaxt } from '../src/vaxt.js';

export function qurEkran(sened, hadise) {
  hadise.dinle('siyahi.deyisdi', ({ cem, say }) => {
    sened.querySelector('.siyahi-cem').textContent = vaxt(cem);
    sened.querySelector('.siyahi-say').textContent = String(say);
  });
}
