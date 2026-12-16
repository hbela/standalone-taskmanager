import de from '../translations/de.json';
import en from '../translations/en.json';
import fr from '../translations/fr.json';
import hu from '../translations/hu.json';
import { calculateRecurrenceDates, getRecurrenceSummary } from './recurrenceUtils';

const translations: Record<string, unknown> = { en, hu, fr, de };

// The real translation files, looked up the way i18n-js does (dotted scope, %{name} placeholders),
// with no English fallback: a key missing from a language throws instead of hiding behind English.
// i18n-js itself is not used because jest-expo resolves it to ES-module source it does not transform.
function translator(locale: string) {
  return (scope: string, options: Record<string, unknown> = {}) => {
    const value = scope
      .split('.')
      .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], translations[locale]);
    if (typeof value !== 'string') throw new Error(`[${locale}] missing translation: ${scope}`);
    return value.replace(/%\{(\w+)\}/g, (_, name: string) => String(options[name]));
  };
}

describe('getRecurrenceSummary', () => {
  it('returns null for a task that does not repeat', () => {
    expect(getRecurrenceSummary(translator('en'), null)).toBeNull();
    expect(getRecurrenceSummary(translator('en'), undefined, 3)).toBeNull();
  });

  it('reads in the app language, not in English', () => {
    expect(getRecurrenceSummary(translator('hu'), 'weekly')).toBe('Hetente ismétlődik');
    expect(getRecurrenceSummary(translator('hu'), 'weekly', 2)).toBe('2 hetente');
    expect(getRecurrenceSummary(translator('en'), 'monthly', 3)).toBe('Every 3 months');
    expect(getRecurrenceSummary(translator('de'), 'daily', 1)).toBe('Wiederholt sich täglich');
    expect(getRecurrenceSummary(translator('fr'), 'yearly', 2)).toBe('Tous les 2 ans');
  });

  it('treats an interval of 1 or less as the plain cadence', () => {
    expect(getRecurrenceSummary(translator('en'), 'daily', 1)).toBe('Repeats daily');
    expect(getRecurrenceSummary(translator('en'), 'daily', 0)).toBe('Repeats daily');
  });

  it('has every summary in every language, so none falls back to English', () => {
    for (const locale of ['en', 'hu', 'fr', 'de']) {
      const t = translator(locale);
      for (const frequency of ['daily', 'weekly', 'monthly', 'yearly'] as const) {
        expect(() => getRecurrenceSummary(t, frequency, 1)).not.toThrow();
        expect(() => getRecurrenceSummary(t, frequency, 2)).not.toThrow();
      }
    }
  });
});

describe('calculateRecurrenceDates', () => {
  it('generates every requested monthly occurrence when count exceeds the rolling window', () => {
    const dates = calculateRecurrenceDates({
      frequency: 'monthly',
      interval: 1,
      startDate: '2026-06-15T10:30:00.000Z',
      occurrenceCount: 12,
    });

    expect(dates).toEqual([
      '2026-06-15',
      '2026-07-15',
      '2026-08-15',
      '2026-09-15',
      '2026-10-15',
      '2026-11-15',
      '2026-12-15',
      '2027-01-15',
      '2027-02-15',
      '2027-03-15',
      '2027-04-15',
      '2027-05-15',
    ]);
  });

  it('keeps weekly repeats anchored to the initial due date weekday', () => {
    const dates = calculateRecurrenceDates({
      frequency: 'weekly',
      interval: 1,
      weekdays: [1],
      startDate: '2026-06-15T10:30:00.000Z',
      occurrenceCount: 4,
    });

    expect(dates).toEqual([
      '2026-06-15',
      '2026-06-22',
      '2026-06-29',
      '2026-07-06',
    ]);
  });
});
