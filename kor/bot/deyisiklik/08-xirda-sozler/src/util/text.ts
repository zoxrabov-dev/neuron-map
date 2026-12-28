const FOLD: Record<string, string> = {
  ə: 'e', ı: 'i', ö: 'o', ü: 'u', ç: 'c', ş: 's', ğ: 'g', ё: 'е',
};

const STOP_WORDS = new Set([
  've', 'bir', 'bu', 'ile', 'ucun', 'da', 'de',
  'и', 'в', 'на', 'с', 'the', 'a', 'of', 'to', 'and',
]);

export function lower(text: string): string {
  return text.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();
}

// Müqayisə üçün: kiçik hərf, Azərbaycan hərfləri sadələşir, kənar durğu işarəsi düşür
export function normalize(text: string): string {
  return lower(text)
    .replace(/[əıöüçşğё]/g, (ch) => FOLD[ch])
    .replace(/^[\s"'«».,!?;:()]+|[\s"'«».,!?;:()]+$/g, '')
    .replace(/\s+/g, ' ');
}

const MIN_WORD = 3;

export function tokenize(text: string): string[] {
  const words = normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];
  // şəkilçi və bağlayıcı qırıqları nəticəni korlayırdı
  return words.filter((w) => (w.length >= MIN_WORD || /^\d+$/.test(w)) && !STOP_WORDS.has(w));
}

const TAG_RE = /#([\p{L}\p{N}_-]+)/gu;

export function extractTags(text: string): string[] {
  const tags = [...text.matchAll(TAG_RE)].map((m) => normalize(m[1]));
  return [...new Set(tags)];
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + '…';
}

const HTML: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => HTML[ch]);
}
