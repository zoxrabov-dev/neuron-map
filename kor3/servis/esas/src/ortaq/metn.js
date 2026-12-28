const LATIN = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ç: 'c', ş: 's', ğ: 'g' };

// Müqayisə üçün sadə şəkil: kiçik hərf, işarəsiz hərf, tək boşluq
export function sade(metn) {
  return String(metn ?? '')
    .toLocaleLowerCase('az')
    .replace(/[əıöüçşğ]/g, (h) => LATIN[h])
    .replace(/\s+/g, ' ')
    .trim();
}

export function qacir(metn) {
  return String(metn ?? '').replace(/[&<>"']/g, (h) => `&#${h.charCodeAt(0)};`);
}

// 10ab123, 10 ab 123 → 10-AB-123
export function nomreDuzelt(nomre) {
  const m = /^(\d{2})[\s-]*([a-z]{2})[\s-]*(\d{3})$/i.exec(String(nomre ?? '').trim());
  return m ? `${m[1]}-${m[2].toUpperCase()}-${m[3]}` : null;
}

// 050 123 45 67, 994-50-123-45-67 → +994501234567
export function telefonDuzelt(telefon) {
  const reqem = String(telefon ?? '').replace(/\D/g, '');
  const yerli = reqem.startsWith('994') ? reqem.slice(3) : reqem.replace(/^0/, '');
  return yerli.length === 9 ? `+994${yerli}` : null;
}

export function telefonGoster(telefon) {
  const m = /^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(telefon);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : telefon;
}
