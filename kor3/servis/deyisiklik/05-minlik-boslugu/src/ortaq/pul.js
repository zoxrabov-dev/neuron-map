// Bütün məbləğlər tam ədəd qəpiklə saxlanır və hesablanır.
const VALYUTA = '₼';

export function formatla(qepik, { isare = true } = {}) {
  const musbet = Math.abs(qepik);
  // Minliklər qırılmayan boşluqla: məbləğ sətir sonunda bölünmür
  const manat = String(Math.floor(musbet / 100)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const qaliq = String(musbet % 100).padStart(2, '0');
  return `${qepik < 0 ? '-' : ''}${manat},${qaliq}${isare ? ` ${VALYUTA}` : ''}`;
}

export function oxu(metn) {
  const temiz = String(metn).replace(VALYUTA, '').replace(/\s/g, '').replace(',', '.');
  return /^-?\d+(\.\d{1,2})?$/.test(temiz) ? Math.round(Number(temiz) * 100) : NaN;
}

export function faiz(mebleg, dereceFaizi) {
  return Math.round((mebleg * dereceFaizi) / 100);
}

export function cemle(siyahi, sec = (x) => x) {
  return siyahi.reduce((cem, x) => cem + sec(x), 0);
}
