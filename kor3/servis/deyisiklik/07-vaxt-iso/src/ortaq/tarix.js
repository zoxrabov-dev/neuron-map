const iki = (n) => String(n).padStart(2, '0');
const GUN_MS = 86_400_000;

export function gunYaz(d) {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

// Bazaya yazılan vaxt: ISO 8601, yerli saatla, dəqiqəyə qədər
export function vaxtYaz(d) {
  return `${gunYaz(d)}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
}

export function oxu(metn) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(metn ?? '');
  if (!m) return null;
  const [, il, ay, gun, saat = 0, deqiqe = 0] = m;
  return new Date(Number(il), Number(ay) - 1, Number(gun), Number(saat), Number(deqiqe));
}

// 31 yanvar + 1 ay = 28 fevral
export function ayElave(metn, say) {
  const d = oxu(metn);
  const gun = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + say);
  const sonGun = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(gun, sonGun));
  return gunYaz(d);
}

export function ferqGun(evvel, sonra) {
  return Math.round((oxu(sonra.slice(0, 10)) - oxu(evvel.slice(0, 10))) / GUN_MS);
}

export function goster(metn) {
  const [il, ay, gun] = metn.slice(0, 10).split('-');
  return `${gun}.${ay}.${il}`;
}
