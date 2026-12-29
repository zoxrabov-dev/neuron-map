// "Dayaq" müqayisə üçündür. Yalnız tamamlanmış yoxlama ayrıca qəbul sübutu verir.
import { createHash } from 'node:crypto';
import { MODEL_VER } from './secim.mjs';
const kimlik = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function veziyyet(P, qayda = null) {
  // İcra mühiti və qrafdan kənar məzmun da dəyişibsə əvvəlki nəticə eyni deyil.
  return kimlik(['qebul-2', MODEL_VER, process.platform, process.arch, process.version, process.env.TOR_PYTHON,
    P.G.elaveIz ?? null, Boolean(P.G.natamam), Object.keys(P.heslar).sort().map(f => [f, P.heslar[f]]),
    [...P.G.hamisi].sort(), P.ayar, qayda]);
}
export function qebul(h, gozlenen) {
  const siy = new Set(gozlenen), qalan = new Set(siy);
  if (!siy.size || !h?.hal?.size) return {kod:3,sebeb:'Sınaq nəticəsi yoxdur'};
  if ([...h.hal.values()].some(x=>x.kecdi === false && !x.kec))
    return {kod:1,sebeb:'Uğursuz sınaq var'};
  if (h.xeta || h.islemedi?.length || h.bosFayl?.size)
    return {kod:3,sebeb:'İcra və ya hesabat yarımçıqdır'};
  // elan olunmuş skip/todo yarımçıqlıq deyil: sayılır, amma ən azı bir sınaq həqiqətən keçməlidir
  let buraxilan = h.qrupBuraxilan?.size ?? 0, kecen = 0; for (const f of h.qrupBuraxilan?.values() ?? []) qalan.delete(f);
  for (const x of h.hal.values()) {
    if ((!x.kec && x.kecdi !== true) || !siy.has(x.fayl))
      return {kod:3,sebeb:'Buraxılan və ya tanınmayan sınaq var'};
    if (x.kec) buraxilan++; else kecen++;
    qalan.delete(x.fayl);
  }
  if (qalan.size) return {kod:3,sebeb:'Gözlənən faylın nəticəsi yoxdur'};
  return kecen ? {kod:0,say:h.hal.size,buraxilan} : {kod:3,sebeb:'Heç bir sınaq keçməyib, hamısı buraxılıb'};
}
export const subutYararlidir = (subut, iz) =>
  subut?.hal === 'tam' && subut.iz === iz && Number.isSafeInteger(subut.say) && subut.say > 0;
// seçilmiş sınaqların keçdiyi hal: təkrar işə qənaət üçündür, tam qəbulu əvəz etmir
export const secilmisKecib = (subut, iz) => subut?.hal === 'seçilmiş' && subut.iz === iz && Number.isSafeInteger(subut.say) && subut.say > 0;

// Bir faylda əvvəllər yoxlanmış sınaq itərsə, tək qalan uğur tamlıq sübutu deyil.
// İdentifikatorlar gizlədilmiş adlardan hesablanır, xam test mətnini saxlamırıq.
export function siyahiIzleri(hal) {
  const L = new Map();
  for (const [ad, x] of hal) {
    const f = kimlik(x.fayl);
    if (!L.has(f)) L.set(f, []);
    L.get(f).push(kimlik(ad));
  }
  return Object.fromEntries([...L].map(([f, ids]) => [f, ids.sort()]));
}
export function itenSinaq(saxlanan, cari, tam) {
  if (saxlanan?.hal !== 'tam') return false;
  if (!saxlanan.siyahi) return tam && saxlanan.say > Object.values(cari).flat().length;
  for (const [f, ids] of Object.entries(saxlanan.siyahi)) {
    if (!Array.isArray(ids)) return true;
    if (!tam && !Object.hasOwn(cari, f)) continue;
    const yeni = new Set(cari[f]);
    if (ids.some(id => !yeni.has(id))) return true;
  }
  return false;
}
