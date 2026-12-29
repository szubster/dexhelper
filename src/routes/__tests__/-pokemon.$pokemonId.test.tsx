import { describe, expect, it } from 'vitest';
import { Route } from '../pokemon.$pokemonId';

describe('Pokemon Route', () => {
  describe('validateSearch', () => {
    const validateSearch = Route.options.validateSearch as (search: Record<string, unknown>) => { from: string };

    it('returns safe internal route paths from search', () => {
      expect(validateSearch({ from: '/' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '/pokedex' })).toEqual({ from: '/pokedex' });
      expect(validateSearch({ from: '/assistant' })).toEqual({ from: '/assistant' });
      expect(validateSearch({ from: '/box-analyzer' })).toEqual({ from: '/box-analyzer' });
    });

    it('rejects unsafe, external, or non-string from values and falls back to "/"', () => {
      expect(validateSearch({ from: 'https://evil.example/phish' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '//evil.example/phish' })).toEqual({ from: '/' });
      expect(validateSearch({ from: 'javascript:alert(1)' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '/\\evil.example' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '/pokedex bad' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '/pokedex\n/evil' })).toEqual({ from: '/' });
      expect(validateSearch({ from: '' })).toEqual({ from: '/' });
      expect(validateSearch({ from: 123 })).toEqual({ from: '/' });
      expect(validateSearch({ from: null })).toEqual({ from: '/' });
      expect(validateSearch({})).toEqual({ from: '/' });
    });
  });
});
