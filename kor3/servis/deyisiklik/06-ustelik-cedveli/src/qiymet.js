import { ayar } from './ayar.js';
import { cemle, faiz } from './ortaq/pul.js';

// Ucuz hissəyə üstəlik çox, bahalıya az qoyulur
const PILLELER = ayar('qiymet.ustelik').map(({ qeder = Infinity, faiz: f }) => ({ hedd: qeder, faiz: f }));

function ustelikFaizi(alis) {
  return PILLELER.find((p) => alis < p.hedd).faiz;
}

export function satisQiymeti(alis) {
  const xam = alis + faiz(alis, ustelikFaizi(alis));
  return Math.ceil(xam / 10) * 10;
}

export function isQiymeti(deqiqe, derece = 1) {
  return Math.round((ayar('qiymet.saat') * derece * deqiqe) / 60);
}

// Güzəşt yalnız işə aiddir, hissəyə yox
export function hesabla({ isler, hisseler, guzestFaizi = 0 }) {
  const isCem = cemle(isler, (i) => i.qiymet);
  const hisseCem = cemle(hisseler, (h) => h.qiymet * h.say);
  const guzest = faiz(isCem, guzestFaizi);
  const araCem = isCem + hisseCem - guzest;
  const edv = faiz(araCem, ayar('qiymet.edv'));
  return { isCem, hisseCem, guzest, araCem, edv, cem: araCem + edv };
}
