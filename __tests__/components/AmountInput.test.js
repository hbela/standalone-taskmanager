/* global afterEach, describe, expect, it, jest */

import React from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import AmountInput from '../../components/AmountInput';

let mockLocale = 'en';
jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: () => ({ locale: mockLocale }),
}));

// Render only the native input that AmountInput passes to Paper
jest.mock('react-native-paper', () => ({
  TextInput: ({ render, onFocus, onBlur }) => render({ onFocus, onBlur, style: {} }),
  useTheme: () => ({ colors: {} }),
}));

let tree;

function setup(initialCurrency, initialValue = null) {
  const form = { value: initialValue };
  let changeCurrency;

  function Form() {
    const [value, setValue] = React.useState(initialValue);
    const [currency, setCurrency] = React.useState(initialCurrency);
    form.value = value;
    changeCurrency = setCurrency;
    return <AmountInput value={value} onChangeValue={setValue} currency={currency} />;
  }

  act(() => {
    tree = renderer.create(<Form />);
  });
  const input = () => tree.root.findByType(TextInput);

  return {
    text: () => input().props.value,
    value: () => form.value,
    // One key at a time, as on a phone
    type: (keys) => {
      for (const key of keys) {
        act(() => input().props.onChangeText(input().props.value + key));
      }
    },
    blur: () => act(() => input().props.onBlur?.({})),
    choose: (currency) => act(() => changeCurrency(currency)),
  };
}

afterEach(() => {
  act(() => tree.unmount());
  mockLocale = 'en';
});

describe('AmountInput', () => {
  describe('HUF, typed key by key', () => {
    it.each(['12,34', '12.34', '12,3', '12,'])('%s is 12, not more', (keys) => {
      const field = setup('HUF');
      field.type(keys);
      expect(field.value()).toBe(12);
      field.blur();
      expect(field.text()).toBe('12');
      expect(field.value()).toBe(12);
    });

    it.each([
      ['1.234', '1 234', 1234],
      ['1,234,567', '1 234 567', 1234567],
      ['12.3456', '123 456', 123456],
      ['1234567', '1 234 567', 1234567],
    ])('%s becomes %s', (keys, text, value) => {
      const field = setup('HUF');
      field.type(keys);
      field.blur();
      expect(field.text()).toBe(text);
      expect(field.value()).toBe(value);
    });

    it('clears a lone comma on blur', () => {
      const field = setup('HUF');
      field.type(',');
      expect(field.value()).toBeNull();
      field.blur();
      expect(field.text()).toBe('');
    });
  });

  it('keeps decimals in currencies that have them', () => {
    const field = setup('USD');
    field.type('1234,5');
    field.blur();
    expect(field.text()).toBe('1 234.5');
    expect(field.value()).toBe(1234.5);
  });

  describe('changing the currency', () => {
    it('drops the decimals from the text when switching to HUF', () => {
      const field = setup('USD');
      field.type('12,34');
      expect(field.text()).toBe('12.34');
      field.choose('HUF');
      expect(field.value()).toBe(12);
      expect(field.text()).toBe('12');
    });

    it('rounds when switching to HUF', () => {
      const field = setup('USD', 99.9);
      field.choose('HUF');
      expect(field.value()).toBe(100);
      expect(field.text()).toBe('100');
    });

    it('rewrites the decimal sign', () => {
      mockLocale = 'de';
      const field = setup('EUR', 12.34);
      expect(field.text()).toBe('12,34');
      field.choose('USD');
      expect(field.text()).toBe('12.34');
      expect(field.value()).toBe(12.34);
    });
  });
});
