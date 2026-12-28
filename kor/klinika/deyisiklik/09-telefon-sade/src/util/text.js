const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

export function fillText(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
}

// Yerli nömrələr 994 ilə, xarici nömrələr olduğu kimi rəqəmlə saxlanır
export function normalizePhone(input) {
  const raw = String(input ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  const local = !raw.startsWith('+') && (digits.startsWith('0') || digits.length === 9);
  return local ? `994${digits.replace(/^0/, '')}` : digits;
}

export function cleanName(input) {
  return String(input ?? '').trim().replace(/\s+/g, ' ');
}

const DELIMITER = ';';

function csvCell(value) {
  const text = String(value ?? '');
  const quote = text.includes(DELIMITER) || /["\n\r]/.test(text);
  return quote ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(columns, rows) {
  const lines = [columns, ...rows].map((cells) => cells.map(csvCell).join(DELIMITER));
  return `${lines.join('\r\n')}\r\n`;
}

export function toCamel(name) {
  return name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

export function toSnake(name) {
  return name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}
