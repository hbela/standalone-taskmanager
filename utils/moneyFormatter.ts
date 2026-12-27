const ZERO_DECIMAL_CURRENCIES = new Set(['HUF', 'JPY', 'KRW', 'VND', 'IDR', 'CLP', 'ISK', 'UGX']);

const CURRENCY_DISPLAY: Record<string, { symbol: string; position: 'before' | 'after' }> = {
  USD: { symbol: '$', position: 'before' },
  GBP: { symbol: '\u00a3', position: 'before' },
  EUR: { symbol: '\u20ac', position: 'before' },
  HUF: { symbol: ' Ft', position: 'after' },
};

const LOCALE_FORMAT_MAP: Record<string, { delimiter: string; separator: string }> = {
  en: { delimiter: ',', separator: '.' },
  hu: { delimiter: '\u00a0', separator: ',' },
  fr: { delimiter: '\u00a0', separator: ',' },
  de: { delimiter: '.', separator: ',' },
};

const DEFAULT_FORMAT = { delimiter: ',', separator: '.' };

export function decimalsFor(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 0 : 2;
}

export function getInputFormat(lang: string, currency?: string): { delimiter: string; separator: string } {
  const code = lang.slice(0, 2).toLowerCase();
  const localeFormat = LOCALE_FORMAT_MAP[code] ?? DEFAULT_FORMAT;

  if (!currency) {
    return localeFormat;
  }

  // Money is always grouped with spaces, so a typed dot or comma can only be a decimal sign
  if (decimalsFor(currency) === 0) {
    return { delimiter: ' ', separator: '' };
  }

  // Dollars and pounds always use a dot; other currencies follow the language
  const alwaysDot = ['USD', 'GBP'].includes(currency.toUpperCase());
  return { delimiter: ' ', separator: alwaysDot ? '.' : localeFormat.separator };
}

function groupIntegerPart(integerPart: string, delimiter: string): string {
  if (!delimiter) {
    return integerPart;
  }

  return integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, delimiter);
}

export function formatMoneyInputValue(value: number | null, lang: string, currency: string): string {
  if (value === null) {
    return '';
  }

  const { delimiter, separator } = getInputFormat(lang, currency);
  // toFixed always writes a dot; it also rounds currencies without decimals
  const [integerPart, decimalPart] = value.toFixed(decimalsFor(currency)).split('.');
  const groupedInteger = groupIntegerPart(integerPart, delimiter);
  return decimalPart === undefined ? groupedInteger : `${groupedInteger}${separator}${decimalPart}`;
}

export function formatMoney(amount: number, lang: string, currency: string): string {
  const upper = currency.toUpperCase();
  const { symbol, position } = CURRENCY_DISPLAY[upper] ?? { symbol: ` ${upper}`, position: 'after' };
  const text = formatMoneyInputValue(Math.abs(amount), lang, upper);
  // Check the rounded text, so that -0.001 does not become "-$0.00"
  const minus = amount < 0 && /[1-9]/.test(text) ? '-' : '';
  return position === 'before' ? `${minus}${symbol}${text}` : `${minus}${text}${symbol}`;
}

// A complete amount with thousands signs, such as "1,234.56" or "1.234,56"
const GROUPED_AMOUNT = /^\D*(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)(?!\2)[.,](\d{1,2})\D*$/;
// Repeated thousands signs, such as "1.234.567"
const REPEATED_GROUPS = /^\D*[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})+\D*$/;
// Without decimals "1.234" is grouped too, and so is "1 234,567": the field has already regrouped the start
const GROUPS_WITHOUT_DECIMALS = /^\D*[1-9]\d{0,2}(?:[\s.,]\d{3})*[.,]\d{3}\D*$/;

export function sanitizeMoneyInput(text: string, lang: string, currency: string): string {
  const { delimiter, separator } = getInputFormat(lang, currency);
  const decimals = decimalsFor(currency);

  // \s also matches the no-break spaces in pasted text
  let clean = text.replace(/\s/g, '');
  const grouped = clean.match(GROUPED_AMOUNT);
  if (grouped) {
    clean = `${grouped[1].replace(/[.,]/g, '')}.${grouped[3]}`;
  } else if (REPEATED_GROUPS.test(clean) || (decimals === 0 && GROUPS_WITHOUT_DECIMALS.test(text))) {
    clean = clean.replace(/[.,]/g, '');
  }

  // Accept either decimal sign when typing, so that "12,34" never becomes 1234
  const [integerPart, ...rest] = clean.split(/[.,]/);
  const groupedInteger = groupIntegerPart(integerPart.replace(/\D/g, ''), delimiter);
  if (rest.length === 0) {
    return groupedInteger;
  }

  const fraction = rest.join('').replace(/\D/g, '');
  if (decimals === 0) {
    // Keep the typed sign, or the next digits would join the whole amount: "12,34" -> 1234.
    // parseMoneyInput ignores this part. A third digit makes it a thousands group.
    return `${groupedInteger}${clean.match(/[.,]/)?.[0]}${fraction.slice(0, 3)}`;
  }

  return `${groupedInteger}${separator}${fraction.slice(0, decimals)}`;
}

export function parseMoneyInput(text: string, lang: string, currency: string): number | null {
  const typed = sanitizeMoneyInput(text, lang, currency);
  const sanitized = decimalsFor(currency) === 0 ? typed.split(/[.,]/)[0] : typed;
  const { delimiter, separator } = getInputFormat(lang, currency);

  if (!sanitized || sanitized === separator) {
    return null;
  }

  const withoutDelimiters = delimiter ? sanitized.replace(new RegExp(`[${delimiter}\\u00a0\\s]`, 'g'), '') : sanitized;
  const normalized = separator ? withoutDelimiters.replace(separator, '.') : withoutDelimiters;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseLocaleNumber(text: string, lang: string): number {
  const { delimiter, separator } = getInputFormat(lang);
  const escapedDelimiter = delimiter === '.' ? '\\.' : delimiter === '\u00a0' ? '\\s' : delimiter;
  const normalized = text
    .replace(new RegExp(escapedDelimiter, 'g'), '')
    .replace(separator, '.');
  return parseFloat(normalized);
}
