/* global describe, expect, it */

import { capitalizeFirst } from '../../utils/text';

describe('capitalizeFirst', () => {
  it('upper-cases only the first letter, including accented ones', () => {
    expect(capitalizeFirst('torta rendelése')).toBe('Torta rendelése');
    expect(capitalizeFirst('állatorvos Budán')).toBe('Állatorvos Budán');
  });

  it('leaves an empty string alone', () => {
    expect(capitalizeFirst('')).toBe('');
  });
});
