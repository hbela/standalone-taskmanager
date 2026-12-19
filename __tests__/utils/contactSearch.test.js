/* global describe, expect, it */

import { contactMatchesQuery } from '../../utils/contactSearch';

const anna = {
  name: 'Kiss Anna',
  phoneNumbers: [{ number: '+36 30 555-0123' }],
  emails: [{ email: 'anna@example.com' }],
};

describe('contactMatchesQuery', () => {
  it('matches by name, ignoring case and outer spaces', () => {
    expect(contactMatchesQuery(anna, ' kiss ')).toBe(true);
  });

  it('does not match a contact with a phone number when the name differs', () => {
    expect(contactMatchesQuery(anna, 'Nagy')).toBe(false);
  });

  it('matches by phone digits, ignoring formatting', () => {
    expect(contactMatchesQuery(anna, '30 5550')).toBe(true);
    expect(contactMatchesQuery(anna, '999')).toBe(false);
  });

  it('matches by email', () => {
    expect(contactMatchesQuery(anna, 'anna@ex')).toBe(true);
  });

  it('matches nothing for an empty query and copes with missing fields', () => {
    expect(contactMatchesQuery(anna, '  ')).toBe(false);
    expect(contactMatchesQuery({}, 'anna')).toBe(false);
  });
});
