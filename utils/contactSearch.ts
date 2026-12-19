interface SearchableContact {
  name?: string;
  phoneNumbers?: { number?: string }[];
  emails?: { email?: string }[];
}

/**
 * Whether a contact matches a search by name, phone number or email.
 * Phone numbers are only compared when the query contains digits: an empty
 * digit string is part of every number, so it would match every contact.
 */
export function contactMatchesQuery(contact: SearchableContact, query: string): boolean {
  const text = query.trim().toLowerCase();
  if (!text) return false;

  const digits = text.replace(/\D/g, '');

  return Boolean(
    contact.name?.toLowerCase().includes(text) ||
    contact.emails?.some(({ email }) => email?.toLowerCase().includes(text)) ||
    (digits && contact.phoneNumbers?.some(({ number }) => number?.replace(/\D/g, '').includes(digits)))
  );
}
