// Ortaq köməkçilər: element qurmaq, format, mətnlər.

export function el(doc, tag, props = {}, ...children) {
  const node = doc.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "data") Object.assign(node.dataset, value);
    else if (name === "style") Object.assign(node.style, value);
    else node.setAttribute(name, value === true ? "" : String(value));
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

export function formatMoney(qepik, symbol = "₼") {
  const sign = qepik < 0 ? "-" : "";
  const abs = Math.abs(qepik);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")} ${symbol}`;
}

/** "12.40 ₼" və ya "12,4" -> 1240 */
export function parseMoney(text) {
  const match = String(text).replace(",", ".").match(/-?\d+(\.\d+)?/);
  return match ? Math.round(Number(match[0]) * 100) : 0;
}

/** Server yerli vaxtı mətnlə verir: "2026-03-05T14:20:00" */
export function parseTime(text) {
  const [date, time] = text.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, second);
}

export function minutesSince(text, now) {
  return Math.floor((now - parseTime(text)) / 60000);
}

const AGE_UNITS = [
  [1440, (m) => `${Math.floor(m / 1440)} gün`],
  [60, (m) => `${Math.floor(m / 60)} saat ${m % 60} dəq`],
  [0, (m) => `${m} dəq`],
];

export function ageText(minutes) {
  if (minutes < 1) return "indicə";
  const [, write] = AGE_UNITS.find(([from]) => minutes > from);
  return write(minutes);
}

export function dayKey(date) {
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const STATUS = {
  new: { label: "Yeni", next: "assigned", action: "Kuryer təyin et" },
  assigned: { label: "Kuryer gedir", next: "picked_up", action: "Götürüldü" },
  picked_up: { label: "Götürülüb", next: "on_way", action: "Yola düşdü" },
  on_way: { label: "Yoldadır", next: "delivered", action: "Çatdırıldı" },
  delivered: { label: "Çatdırılıb" },
  returned: { label: "Qaytarılıb" },
  cancelled: { label: "Ləğv olunub" },
};

export function isOpen(status) {
  return Boolean(STATUS[status]?.next);
}

const ERRORS = {
  no_courier: "Yaxınlıqda boş kuryer yoxdur",
  courier_busy: "Kuryer məşğuldur",
  bad_move: "Bu haldan ora keçmək olmur",
  bad_phone: "Telefon nömrəsi düz deyil",
  bad_weight: "Çəki düz deyil",
  bad_money: "Məbləğ düz deyil",
  bad_point: "Xəritədə yer seçilməyib",
  out_of_area: "Bu ünvana çatdırılma yoxdur",
  required: "Boş sahə var",
};

export function errorText(code) {
  return ERRORS[code] ?? "Alınmadı, bir az sonra yoxlayın";
}

export function debounce(fn, wait, timers = globalThis) {
  let handle = null;
  return (...args) => {
    timers.clearTimeout(handle);
    handle = timers.setTimeout(() => fn(...args), wait);
  };
}
