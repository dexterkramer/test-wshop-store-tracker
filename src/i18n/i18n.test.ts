import { expect, test } from '@jest/globals';
import { languageFor } from './index';
import en from './en.json';
import fr from './fr.json';

test('matches regional variants, respects preference order and falls back to English', () => {
  expect(languageFor(['fr-CA', 'en-US'])).toBe('fr');
  expect(languageFor(['en-GB', 'fr-FR'])).toBe('en');
  expect(languageFor(['de-DE', 'fr-FR'])).toBe('fr');
  expect(languageFor(['de-DE'])).toBe('en');
  expect(languageFor([])).toBe('en');
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
});
