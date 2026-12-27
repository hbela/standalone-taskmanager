/* global describe, expect, it */

import {
  decimalsFor,
  formatMoney,
  formatMoneyInputValue,
  getInputFormat,
  parseMoneyInput,
  sanitizeMoneyInput,
} from '../../utils/moneyFormatter';

describe('moneyFormatter', () => {
  describe('currency input format', () => {
    it('uses space thousands separator and no decimal separator for HUF', () => {
      expect(getInputFormat('en', 'HUF')).toEqual({ delimiter: ' ', separator: '' });
      expect(decimalsFor('HUF')).toBe(0);
    });

    it.each(['USD', 'GBP'])('uses space thousands separator and dot decimals for %s', (currency) => {
      expect(getInputFormat('hu', currency)).toEqual({ delimiter: ' ', separator: '.' });
      expect(decimalsFor(currency)).toBe(2);
    });

    it('uses dot decimals for EUR in English and comma decimals elsewhere', () => {
      expect(getInputFormat('en', 'EUR')).toEqual({ delimiter: ' ', separator: '.' });
      expect(getInputFormat('en-GB', 'EUR')).toEqual({ delimiter: ' ', separator: '.' });
      expect(getInputFormat('hu', 'EUR')).toEqual({ delimiter: ' ', separator: ',' });
      expect(decimalsFor('EUR')).toBe(2);
    });
  });

  describe('formatMoneyInputValue', () => {
    it('formats input values with space thousands separators', () => {
      expect(formatMoneyInputValue(120000.2, 'en', 'USD')).toBe('120 000.20');
      expect(formatMoneyInputValue(120000.2, 'en', 'GBP')).toBe('120 000.20');
      expect(formatMoneyInputValue(120000.2, 'en', 'EUR')).toBe('120 000.20');
      expect(formatMoneyInputValue(120000.2, 'de', 'EUR')).toBe('120 000,20');
      expect(formatMoneyInputValue(120000.2, 'en', 'HUF')).toBe('120 000');
    });
  });

  describe('parseMoneyInput', () => {
    it.each(['USD', 'GBP'])('parses typed whole units for %s without shifting cents', (currency) => {
      expect(parseMoneyInput('12', 'en', currency)).toBe(12);
    });

    it.each(['USD', 'GBP'])('parses dot decimals and space thousands for %s', (currency) => {
      expect(parseMoneyInput('120 000.20', 'hu', currency)).toBe(120000.2);
      expect(sanitizeMoneyInput('120000.20', 'hu', currency)).toBe('120 000.20');
    });

    it.each(['en', 'hu', 'fr', 'de'])('accepts a typed dot or comma in %s for every currency with decimals', (lang) => {
      for (const currency of ['USD', 'GBP', 'EUR', 'CHF', 'PLN']) {
        expect(parseMoneyInput('12.34', lang, currency)).toBe(12.34);
        expect(parseMoneyInput('12,34', lang, currency)).toBe(12.34);
      }
      expect(sanitizeMoneyInput('12,34', lang, 'USD')).toBe('12.34');
    });

    it.each(['1,234.56', '1.234,56', '1 234,56', '1\u00a0234,56', '1\u202f234,56'])('accepts pasted %s', (text) => {
      expect(parseMoneyInput(text, 'en', 'EUR')).toBe(1234.56);
      expect(parseMoneyInput(text, 'de', 'EUR')).toBe(1234.56);
      expect(parseMoneyInput(text, 'hu', 'USD')).toBe(1234.56);
      expect(parseMoneyInput(text, 'hu', 'HUF')).toBe(1234);
    });

    it.each(['1.234', '1,234', '1 234', '1.234 Ft'])('reads %s as thousands in HUF', (text) => {
      expect(parseMoneyInput(text, 'hu', 'HUF')).toBe(1234);
    });

    it('does not mistake other HUF decimals for thousands', () => {
      expect(parseMoneyInput('0,500', 'hu', 'HUF')).toBe(0);
      expect(parseMoneyInput('12.3456', 'hu', 'HUF')).toBe(12);
    });

    it.each(['1.234.567', '1,234,567'])('reads repeated signs in %s as thousands in every currency', (text) => {
      for (const currency of ['USD', 'GBP', 'EUR', 'HUF']) {
        expect(parseMoneyInput(text, 'hu', currency)).toBe(1234567);
      }
    });

    it('keeps a single sign as a decimal sign in currencies with decimals', () => {
      expect(parseMoneyInput('1.234', 'de', 'EUR')).toBe(1.23);
      expect(parseMoneyInput('1,234', 'en', 'USD')).toBe(1.23);
    });

    it('keeps a decimal sign while the user is still typing', () => {
      expect(sanitizeMoneyInput('12,', 'de', 'EUR')).toBe('12,');
      expect(sanitizeMoneyInput('12,', 'en', 'USD')).toBe('12.');
    });

    it.each([
      ['en', '.'],
      ['hu', ','],
      ['fr', ','],
      ['de', ','],
    ])('accepts a typed dot or comma for EUR in %s', (lang, separator) => {
      expect(parseMoneyInput('120 000,20', lang, 'EUR')).toBe(120000.2);
      expect(parseMoneyInput('120 000.20', lang, 'EUR')).toBe(120000.2);
      expect(sanitizeMoneyInput('12,34', lang, 'EUR')).toBe(`12${separator}34`);
      expect(sanitizeMoneyInput('12.34', lang, 'EUR')).toBe(`12${separator}34`);
    });

    it('accepts a typed dot for other currencies in comma languages', () => {
      expect(parseMoneyInput('12.34', 'hu', 'CHF')).toBe(12.34);
      expect(parseMoneyInput('12.34', 'fr', 'CHF')).toBe(12.34);
    });

    it('keeps HUF as whole grouped units', () => {
      expect(parseMoneyInput('120 000', 'hu', 'HUF')).toBe(120000);
      expect(sanitizeMoneyInput('120000', 'hu', 'HUF')).toBe('120 000');
      // The decimals stay visible while typing, but do not count
      expect(sanitizeMoneyInput('12,34', 'hu', 'HUF')).toBe('12,34');
      expect(parseMoneyInput('12,34', 'hu', 'HUF')).toBe(12);
    });

    it('returns null for empty input', () => {
      expect(parseMoneyInput('', 'en', 'USD')).toBeNull();
    });
  });

  describe('formatMoney', () => {
    it('formats USD with space thousands separator and dot decimals', () => {
      expect(formatMoney(120000.2, 'en', 'USD')).toBe('$120 000.20');
    });

    it('formats GBP with space thousands separator and dot decimals', () => {
      expect(formatMoney(120000.2, 'en', 'GBP')).toBe('\u00a3120 000.20');
    });

    it('formats EUR with dot decimals in English', () => {
      expect(formatMoney(192.3, 'en', 'EUR')).toBe('\u20ac192.30');
      expect(formatMoney(120000.2, 'en', 'EUR')).toBe('\u20ac120 000.20');
    });

    it.each(['hu', 'fr', 'de'])('formats EUR with comma decimals in %s', (lang) => {
      expect(formatMoney(120000.2, lang, 'EUR')).toBe('\u20ac120 000,20');
    });

    it('formats HUF with space thousands separator and no decimals', () => {
      expect(formatMoney(120000.2, 'hu', 'HUF')).toBe('120 000 Ft');
    });

    it('rounds HUF the same way in lists and in the input field', () => {
      expect(formatMoney(99.9, 'hu', 'HUF')).toBe('100 Ft');
      expect(formatMoneyInputValue(99.9, 'hu', 'HUF')).toBe('100');
    });

    it('formats currencies that are not in the menu with their code', () => {
      expect(formatMoney(1234.5, 'de', 'CHF')).toBe('1 234,50 CHF');
      expect(formatMoney(1234.5, 'en', 'CHF')).toBe('1 234.50 CHF');
      expect(formatMoney(1234.5, 'hu', 'PLN')).toBe('1 234,50 PLN');
      expect(formatMoney(1234, 'en', 'JPY')).toBe('1 234 JPY');
    });

    it('puts the minus sign first and never shows a negative zero', () => {
      expect(formatMoney(-1234.5, 'en', 'USD')).toBe('-$1 234.50');
      expect(formatMoney(-0.001, 'en', 'USD')).toBe('$0.00');
    });
  });
});
