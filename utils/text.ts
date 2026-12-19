/** Upper-cases the first letter and leaves the rest of the text unchanged. */
export function capitalizeFirst(text: string): string {
  const [first = '', ...rest] = text;
  return first.toUpperCase() + rest.join('');
}
