export function deviceLocales(): readonly string[] {
  if (typeof navigator !== 'undefined' && navigator.languages?.length) {
    return navigator.languages;
  }
  return [Intl.DateTimeFormat().resolvedOptions().locale];
}
