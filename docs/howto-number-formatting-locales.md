# How to Parse and Format Numbers in 4 Languages (en, hu, fr, de)

This guide explains how the app turns numbers into text and text back into numbers, and gives you a small module you can copy into another project.

- [1. Why it is difficult](#1-why-it-is-difficult)
- [2. The model: number inside, text at the edges](#2-the-model-number-inside-text-at-the-edges)
- [3. The reference module](#3-the-reference-module)
- [4. The input field](#4-the-input-field)
- [5. Displaying amounts](#5-displaying-amounts)
- [6. Tests](#6-tests)
- [7. Recipes](#7-recipes)
- [8. Bugs this approach fixed in the app](#8-bugs-this-approach-fixed-in-the-app)

---

## 1. Why it is difficult

The same number is written differently in each language:

| Language | 1234567.5 | Thousands sign | Decimal sign |
|---|---|---|---|
| en | `1,234,567.5` | comma | dot |
| de | `1.234.567,5` | dot | comma |
| hu | `1 234 567,5` | no-break space (`\u00a0`) | comma |
| fr | `1 234 567,5` | narrow no-break space (`\u202f`) or `\u00a0` | comma |

English and German use the same two signs with opposite meanings. `1.234` is a bit more than one in English, and over a thousand in German.

JavaScript's own parsers only know the dot, and they fail in different ways:

```ts
Number('12,34');       // NaN
parseFloat('12,34');   // 12   <- cents silently lost
parseFloat('1 234,5'); // 1    <- even worse
Number('');            // 0    <- an empty field becomes zero
```

Money adds a second question: how many decimals? That depends on the **currency**, not on the language. HUF has none here, while USD, EUR and GBP have two.

## 2. The model: number inside, text at the edges

```
user types     sanitize        parse                 format
"1234,5"  ->  "1 234,5"  ->  1234.5  -> database ->  "€1 234,50"
  text          text         number     number         text
```

Three rules prevent most bugs:

1. **Store a plain `number`** (`bill REAL` in SQLite). Never store or calculate with formatted text.
2. **Parse and format with the same settings.** Both directions must read the signs from one function.
3. **Return `null` for "no number"**, never `0` or `NaN`.

### Which setting comes from where?

| Setting | Decided by | Example |
|---|---|---|
| Number of decimals | currency | HUF 0, EUR 2 |
| Symbol and its position | currency | `$5`, `5 Ft` |
| Thousands sign for money | app style | always a space |
| Decimal sign for money | currency; for EUR, also the language | `$1.50`, `€1.50` in en, `€1,50` in hu/fr/de |
| Both signs for plain numbers | language | the table in section 1 |

The space as thousands sign is a deliberate choice. It can't be confused with a decimal sign, so any typed dot or comma can be treated as a decimal sign.

## 3. The reference module

This is a standalone version of [utils/moneyFormatter.ts](../utils/moneyFormatter.ts), which follows the same rules under slightly different names. It has no dependencies.

```ts
// numberFormat.ts

// ---------- 1. Settings: the only place where the signs are defined ----------

interface Signs {
  thousands: string;
  decimal: string;
}

interface CurrencyRule {
  symbol: string;
  position: 'before' | 'after';
  decimals: number;
  decimalSign: '.' | ',' | 'language';
}

const LANGUAGE_SIGNS: Record<string, Signs> = {
  en: { thousands: ',', decimal: '.' },
  hu: { thousands: '\u00a0', decimal: ',' },
  fr: { thousands: '\u00a0', decimal: ',' },
  de: { thousands: '.', decimal: ',' },
};

const CURRENCY_RULES: Record<string, CurrencyRule> = {
  USD: { symbol: '$', position: 'before', decimals: 2, decimalSign: '.' },
  GBP: { symbol: '£', position: 'before', decimals: 2, decimalSign: '.' },
  EUR: { symbol: '€', position: 'before', decimals: 2, decimalSign: 'language' },
  HUF: { symbol: ' Ft', position: 'after', decimals: 0, decimalSign: '.' },
};

function languageSigns(lang: string): Signs {
  // 'de-AT' -> 'de'
  return LANGUAGE_SIGNS[lang.slice(0, 2).toLowerCase()] ?? LANGUAGE_SIGNS.en;
}

function currencyRule(currency: string): CurrencyRule {
  const code = currency.toUpperCase();
  // An unknown currency is still readable: "1 234.50 CHF"
  return (
    CURRENCY_RULES[code] ?? { symbol: ` ${code}`, position: 'after', decimals: 2, decimalSign: 'language' }
  );
}

function moneySigns(lang: string, currency: string): Signs {
  const { decimalSign } = currencyRule(currency);
  return {
    thousands: ' ',
    decimal: decimalSign === 'language' ? languageSigns(lang).decimal : decimalSign,
  };
}

// ---------- 2. Shared helpers ----------

/** '1234567' -> '1 234 567' */
function group(digits: string, thousands: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
}

/** Turns a non-negative number into text with a fixed number of decimals. */
function toText(value: number, decimals: number, signs: Signs): string {
  // toFixed always writes a dot, so split on the dot BEFORE adding local signs
  const [whole, fraction] = value.toFixed(decimals).split('.');
  const grouped = group(whole, signs.thousands);
  return fraction ? `${grouped}${signs.decimal}${fraction}` : grouped;
}

// ---------- 3. Money: number -> text ----------

/** For labels and lists: 1234.5 -> '€1 234,50' */
export function formatMoney(amount: number, lang: string, currency: string): string {
  const { symbol, position, decimals } = currencyRule(currency);
  const text = toText(Math.abs(amount), decimals, moneySigns(lang, currency));
  // Look at the rounded text, so that -0.001 does not become '-$0.00'
  const minus = amount < 0 && /[1-9]/.test(text) ? '-' : '';
  return position === 'before' ? `${minus}${symbol}${text}` : `${minus}${text}${symbol}`;
}

/** For the input field: the same number without the symbol. */
export function formatMoneyInput(value: number | null, lang: string, currency: string): string {
  if (value === null) return '';
  return toText(value, currencyRule(currency).decimals, moneySigns(lang, currency));
}

// ---------- 4. Money: text -> number ----------

/** Cleans the text after every key press. The result is still text. */
export function sanitizeMoneyInput(text: string, lang: string, currency: string): string {
  const { decimals } = currencyRule(currency);
  const signs = moneySigns(lang, currency);

  // \s also matches \u00a0 and \u202f
  let clean = text.replace(/\s/g, '');

  // A pasted '1,234.56' or '1.234,56': remove the thousands signs
  const pasted = clean.match(/^\D*(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)(?!\2)[.,](\d{1,2})\D*$/);
  if (pasted) {
    clean = `${pasted[1].replace(/[.,]/g, '')}.${pasted[3]}`;
  }

  // '1.234.567' has only thousands signs
  const isRepeated = /^\D*[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})+\D*$/.test(clean);
  // Without decimals so does '1.234', and '1 234,567': the field has already regrouped the start
  const isGrouped = decimals === 0 && /^\D*[1-9]\d{0,2}(?:[\s.,]\d{3})*[.,]\d{3}\D*$/.test(text);
  if (isRepeated || isGrouped) {
    clean = clean.replace(/[.,]/g, '');
  }

  // Otherwise the first dot OR comma is the decimal sign, whatever the language
  const [whole, ...rest] = clean.split(/[.,]/);
  const grouped = group(whole.replace(/\D/g, ''), signs.thousands);
  if (rest.length === 0) return grouped;

  const fraction = rest.join('').replace(/\D/g, '');
  if (decimals === 0) {
    // Keep the typed sign, or the next digits would join the whole amount: '12,34' -> 1234.
    // parseMoneyInput ignores this part. A third digit makes it a thousands group.
    return `${grouped}${clean.match(/[.,]/)?.[0]}${fraction.slice(0, 3)}`;
  }

  // Keep a trailing sign: the user may be halfway through typing '12,5'
  return `${grouped}${signs.decimal}${fraction.slice(0, decimals)}`;
}

/** '1 234,5' -> 1234.5, and null when there is no number. */
export function parseMoneyInput(text: string, lang: string, currency: string): number | null {
  const typed = sanitizeMoneyInput(text, lang, currency);
  const clean = currencyRule(currency).decimals === 0 ? typed.split(/[.,]/)[0] : typed;
  if (!/\d/.test(clean)) return null;
  return Number(clean.replace(/\s/g, '').replace(',', '.'));
}

// ---------- 5. Plain numbers (quantities, distances), using the language signs ----------

export function formatNumber(value: number, lang: string, decimals = 0): string {
  const text = toText(Math.abs(value), decimals, languageSigns(lang));
  return value < 0 && /[1-9]/.test(text) ? `-${text}` : text;
}

/** Strict: returns null instead of guessing when the text does not fit the language. */
export function parseNumber(text: string, lang: string): number | null {
  const { thousands, decimal } = languageSigns(lang);
  const t = thousands === '\u00a0' ? '\\s' : `\\${thousands}`;
  const pattern = new RegExp(`^-?(\\d+|\\d{1,3}(${t}\\d{3})+)(\\${decimal}\\d+)?$`);
  const trimmed = text.trim();
  if (!pattern.test(trimmed)) return null;
  return Number(trimmed.replace(new RegExp(t, 'g'), '').replace(decimal, '.'));
}
```

Five details that are easy to get wrong:

- **The order in parsing.** Remove the thousands signs first, then turn the decimal sign into a dot. In German the reverse order turns `1.234,5` into `1.234.5`.
- **All kinds of spaces.** Text pasted from a French page often contains `\u202f`. Use `\s`, not `' '`.
- **The dot in a regular expression.** `.` matches every character, so it must be escaped as `\.`.
- **One case stays ambiguous.** `1,234` in USD or `1.234` in EUR is read as `1.23`. While someone is typing, the first sign has to be a decimal sign.
- **Money fields do not accept a minus sign.** `-12` is read as `12`, both here and in the app, because a bill is never negative.

### Why not only `Intl.NumberFormat`?

`Intl.NumberFormat` works well for display if you want each country's standard style, but:

- it **only formats**; there is no `Intl` function for parsing;
- its output changes with the language and the size of the number: `hu-HU` writes `1234,5` without a space, but `12 345,5` with one;
- the exact characters can differ between JavaScript engines, so tests in Node do not prove what Hermes shows on a phone.

A small settings table gives the same result everywhere and works in both directions.

## 4. The input field

The field needs **two** values: the text on the screen and the number for the form. With only the number, typing `12,` would become `12` at once, and the user could never reach `12,5`.

This is the core of [components/AmountInput.tsx](../components/AmountInput.tsx), using the function names from section 3:

```tsx
const { locale } = useTranslation();
const [text, setText] = React.useState(formatMoneyInput(value, locale, currency));

// Typing: clean the text, show it, and pass the number to the form
const handleChangeText = (nextText: string) => {
  const sanitized = sanitizeMoneyInput(nextText, locale, currency);
  setText(sanitized);
  onChangeValue(parseMoneyInput(sanitized, locale, currency));
};

// Outside change (form reset, another currency or language): rewrite the text
const format = `${locale}|${currency}`;
const shownFormat = React.useRef(format);
React.useEffect(() => {
  const formatChanged = shownFormat.current !== format;
  shownFormat.current = format;
  if (!formatChanged && parseMoneyInput(text, locale, currency) === value) return;
  setText(formatMoneyInput(value, locale, currency));
}, [currency, format, locale, text, value]);

// Without decimals: remove a typed ',34' when the user leaves the field
const handleBlur = () => {
  if (decimals === 0) setText(formatMoneyInput(value, locale, currency));
};
```

The early `return` in the effect matters. `12,` and `12` are the same number, so the text the user is typing is left alone. After a currency change the text must be rewritten even if the number is the same: `12,34` in EUR is `12.34` in USD.

In a currency without decimals, never delete the comma while the user types. If you do, `12,` becomes `12`, and the next two digits turn it into `1234`. Keep the sign on the screen, ignore what follows it, and tidy up on blur.

The app's version also rounds the amount when the user switches to a currency without decimals.

Choose the keyboard from the number of decimals:

```tsx
keyboardType={decimals === 0 ? 'number-pad' : 'decimal-pad'}
```

You cannot rely on which decimal sign `decimal-pad` offers. It depends on the phone and its keyboard, not on the language chosen in the app. That is why the sanitizer accepts both signs.

## 5. Displaying amounts

Use the language chosen **in the app** (`i18n.locale`), not the phone's language. The hook in [hooks/useMoneyFormatter.ts](../hooks/useMoneyFormatter.ts) does this and updates the text when the language changes:

```tsx
import { useFormattedAmount, useMoneyFormatter } from '@/hooks/useMoneyFormatter';

// One amount
const formattedBill = useFormattedAmount(task?.bill ?? null, task?.billCurrency ?? 'USD');

// Many amounts in the same currency
const fmt = useMoneyFormatter('EUR');
items.map((item) => fmt(item.amount));
```

| Amount | Currency | en | hu, fr, de |
|---|---|---|---|
| 1234567.5 | USD | `$1 234 567.50` | `$1 234 567.50` |
| 1234567.5 | GBP | `£1 234 567.50` | `£1 234 567.50` |
| 1234567.5 | EUR | `€1 234 567.50` | `€1 234 567,50` |
| 1234567.5 | HUF | `1 234 568 Ft` | `1 234 568 Ft` |

## 6. Tests

The most useful test is the **round trip**: format a number, parse the result, and expect the same number, in every language and currency.

```ts
import {
  formatMoney,
  formatMoneyInput,
  formatNumber,
  parseMoneyInput,
  parseNumber,
  sanitizeMoneyInput,
} from './numberFormat';

const LANGS = ['en', 'hu', 'fr', 'de'];

describe.each(LANGS)('money in %s', (lang) => {
  it.each(['USD', 'EUR', 'GBP', 'HUF', 'CHF'])('survives a round trip in %s', (currency) => {
    for (const value of [0, 7, 999, 1000, 1234567]) {
      expect(parseMoneyInput(formatMoneyInput(value, lang, currency), lang, currency)).toBe(value);
    }
  });

  it.each(['USD', 'EUR', 'GBP'])('accepts a dot or a comma in %s', (currency) => {
    expect(parseMoneyInput('12.34', lang, currency)).toBe(12.34);
    expect(parseMoneyInput('12,34', lang, currency)).toBe(12.34);
  });

  it.each(['1,234.56', '1.234,56', '1 234,56', '1\u00a0234,56', '1\u202f234,56'])('accepts pasted %s', (text) => {
    expect(parseMoneyInput(text, lang, 'EUR')).toBe(1234.56);
  });

  it('reads thousands signs without decimals', () => {
    expect(parseMoneyInput('1.234', lang, 'HUF')).toBe(1234);
    expect(parseMoneyInput('1 234,567', lang, 'HUF')).toBe(1234567);
    expect(parseMoneyInput('1,234,567', lang, 'EUR')).toBe(1234567);
  });

  it('ignores decimals in HUF, also when typed key by key', () => {
    let text = '';
    for (const key of '12,34') text = sanitizeMoneyInput(text + key, lang, 'HUF');
    expect(text).toBe('12,34');
    expect(parseMoneyInput(text, lang, 'HUF')).toBe(12);
  });

  it('returns null when there is no number', () => {
    for (const text of ['', ',', 'abc']) {
      expect(parseMoneyInput(text, lang, 'EUR')).toBeNull();
    }
  });

  it('survives a round trip for plain numbers', () => {
    for (const value of [0, 0.5, 1234.5, -1234567.5]) {
      expect(parseNumber(formatNumber(value, lang, 1), lang)).toBe(value);
    }
  });
});

it('formats money', () => {
  expect(formatMoney(1234.5, 'en', 'EUR')).toBe('€1 234.50');
  expect(formatMoney(1234.5, 'de', 'EUR')).toBe('€1 234,50');
  expect(formatMoney(-1234.5, 'hu', 'USD')).toBe('-$1 234.50');
  expect(formatMoney(1234.6, 'hu', 'HUF')).toBe('1 235 Ft');
  expect(formatMoney(1234.5, 'de', 'CHF')).toBe('1 234,50 CHF');
});

it('keeps a half-typed decimal', () => {
  expect(sanitizeMoneyInput('12,', 'de', 'EUR')).toBe('12,');
  expect(sanitizeMoneyInput('12,', 'en', 'EUR')).toBe('12.');
});

it('does not guess with plain numbers', () => {
  expect(parseNumber('1.234', 'de')).toBe(1234);
  expect(parseNumber('1.234', 'en')).toBe(1.234);
  expect(parseNumber('1.5', 'de')).toBeNull();
  expect(parseNumber('12abc', 'en')).toBeNull();
});
```

If a test fails although both strings look the same, the spaces are probably different. Make them visible:

```ts
console.log(JSON.stringify(text).replace(/\u00a0/g, '<NBSP>').replace(/\u202f/g, '<NNBSP>'));
```

## 7. Recipes

These steps are for the reference module. In the app, the symbols are in `CURRENCY_DISPLAY` and the language signs in `LOCALE_FORMAT_MAP`.

**Add a currency.** Add one line to `CURRENCY_RULES`, the option to [constants/currencies.ts](../constants/currencies.ts), and its name under `currencies` in all four files in [translations/](../translations/):

```ts
PLN: { symbol: ' zł', position: 'after', decimals: 2, decimalSign: 'language' },
```

**Add a language.** Add one line to `LANGUAGE_SIGNS`, add the code to `LANGS` in the tests, and add its translation file in [i18n.ts](../i18n.ts):

```ts
es: { thousands: '.', decimal: ',' },
```

**Choose the right function.**

| I have | I need | Use |
|---|---|---|
| number | text for a label | `formatMoney` |
| number | text for the input field | `formatMoneyInput` |
| text being typed | cleaned text | `sanitizeMoneyInput` |
| text from the input field | number | `parseMoneyInput` |
| quantity or distance | text, or back to a number | `formatNumber`, `parseNumber` |

## 8. Bugs this approach fixed in the app

Until 2026-12-26, [utils/moneyFormatter.ts](../utils/moneyFormatter.ts) had these six bugs. They are good test cases for any new implementation.

| Input | Old result | Now | Cause |
|---|---|---|---|
| Typing `12,34` in USD or GBP, any language | `1234` | `12.34` | The comma was dropped, so the amount was 100 times too large. |
| Displaying 1234.5 CHF in German | `fr. 1,23450` | `1 234,50 CHF` | The code guessed wrongly which signs a formatting package used for currencies missing from its table. |
| Pasting `1,234.56` or `1.234,56` in EUR | `1.23` | `1234.56` | The first sign was always taken as the decimal sign. |
| Pasting `1.234` in HUF | `1` | `1234` | Without decimals, a group of three digits can only be thousands. |
| Typing `12,34` key by key in HUF | `1234` | `12` | The comma was deleted at once, so the next digits joined the whole amount. |
| 99.9 HUF | list `100 Ft`, input `99` | `100` in both | One function rounded, the other cut off. |

CHF and PLN are not in the currency menu, but `getCurrencyForRegion()` makes them the default on Swiss and Polish phones.
