export interface Money {
  amount: number; // qəpik, sent, qəpik
  currency: string;
}

const SIGNS: Record<string, string> = { AZN: '₼', USD: '$', RUB: '₽', EUR: '€', TRY: '₺' };

const WORDS: Array<[RegExp, string]> = [
  [/^(₼|azn|man\.?|manat|манат|маната|манатов)$/iu, 'AZN'],
  [/^(\$|usd|dollar|dollars|доллар|доллара|долларов)$/iu, 'USD'],
  [/^(₽|rub|rubl|руб\.?|рубль|рубля|рублей)$/iu, 'RUB'],
  [/^(€|eur|avro|euro|евро)$/iu, 'EUR'],
  [/^(₺|try|lirə|lira|лира|лиры|лир)$/iu, 'TRY'],
];

const MONEY_RE = /(?<sign>[₼$₽€₺])?\s*(?<int>\d+)(?:[.,](?<frac>\d{1,2}))?(?:\s*(?<word>₼|\$|₽|€|₺|[\p{L}]+\.?))?/u;

function currencyOf(word: string | undefined): string | null {
  if (!word) return null;
  return WORDS.find(([re]) => re.test(word))?.[1] ?? null;
}

// «12,50 manat taksi» → 1250 AZN; valyuta sözü deyilsə, `rest`-də qalır
export function parseMoney(text: string, fallback = 'AZN'): (Money & { rest: string }) | null {
  const m = MONEY_RE.exec(text);
  if (!m?.groups) return null;
  const { sign, int, frac = '', word } = m.groups;
  const byWord = currencyOf(word);
  const amount = Number(int) * 100 + Number(frac.padEnd(2, '0'));
  const used = word && !byWord ? m[0].slice(0, m[0].length - word.length) : m[0];
  const rest = (text.slice(0, m.index) + ' ' + text.slice(m.index + used.length)).trim();
  return {
    amount,
    currency: byWord ?? currencyOf(sign) ?? fallback,
    rest: rest.replace(/\s+/g, ' '),
  };
}

export function formatMoney(amount: number, currency: string, lang: string): string {
  const minus = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  if (lang === 'en') return `${minus}${whole}.${frac} ${currency}`;
  return `${minus}${whole},${frac} ${SIGNS[currency] ?? currency}`;
}
