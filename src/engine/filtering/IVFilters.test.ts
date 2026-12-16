import { describe, expect, it } from 'vitest';
import type { PokemonInstance } from '../saveParser/index';
import { evaluateIVDVOperator, getIVOrDVValue, hasPerfectIVsOrDVs, matchesIVDVFilters } from './IVFilters';

describe('IVFilters', () => {
  describe('hasPerfectIVsOrDVs', () => {
    it('returns true for perfect Gen 3 IVs', () => {
      const p = { ivs: { hp: 31, atk: 31, def: 31, spd: 31, spatk: 31, spdef: 31 } } as PokemonInstance;
      expect(hasPerfectIVsOrDVs(p)).toBe(true);
    });

    it('returns false for imperfect Gen 3 IVs', () => {
      const p = { ivs: { hp: 31, atk: 31, def: 31, spd: 31, spatk: 31, spdef: 30 } } as PokemonInstance;
      expect(hasPerfectIVsOrDVs(p)).toBe(false);
    });

    it('returns true for perfect Gen 1/2 DVs', () => {
      const p = { dvs: { hp: 15, atk: 15, def: 15, spd: 15, spc: 15 } } as PokemonInstance;
      expect(hasPerfectIVsOrDVs(p)).toBe(true);
    });

    it('returns false for imperfect Gen 1/2 DVs', () => {
      const p = { dvs: { hp: 15, atk: 15, def: 15, spd: 15, spc: 14 } } as PokemonInstance;
      expect(hasPerfectIVsOrDVs(p)).toBe(false);
    });

    it('returns false when neither ivs nor dvs are present', () => {
      const p = {} as PokemonInstance;
      expect(hasPerfectIVsOrDVs(p)).toBe(false);
    });
  });

  describe('getIVOrDVValue', () => {
    it('reads Gen 3 IV stats and total with correct Speed vs SpDef mapping', () => {
      const p = { ivs: { hp: 10, atk: 20, def: 25, spd: 31, spatk: 18, spdef: 12 } } as PokemonInstance;
      expect(getIVOrDVValue(p, 'hp')).toBe(10);
      expect(getIVOrDVValue(p, 'atk')).toBe(20);
      expect(getIVOrDVValue(p, 'def')).toBe(25);
      expect(getIVOrDVValue(p, 'spa')).toBe(18);
      expect(getIVOrDVValue(p, 'spd')).toBe(12);
      expect(getIVOrDVValue(p, 'spe')).toBe(31);
      expect(getIVOrDVValue(p, 'total')).toBe(116);
    });

    it('reads Gen 1/2 DV stats and 5-stat total', () => {
      const p = { dvs: { hp: 8, atk: 15, def: 10, spd: 12, spc: 14 } } as PokemonInstance;
      expect(getIVOrDVValue(p, 'hp')).toBe(8);
      expect(getIVOrDVValue(p, 'atk')).toBe(15);
      expect(getIVOrDVValue(p, 'def')).toBe(10);
      expect(getIVOrDVValue(p, 'spa')).toBe(14);
      expect(getIVOrDVValue(p, 'spd')).toBe(14);
      expect(getIVOrDVValue(p, 'spe')).toBe(12);
      expect(getIVOrDVValue(p, 'total')).toBe(59);
    });

    it('returns null when neither IVs nor DVs exist', () => {
      const p = {} as PokemonInstance;
      expect(getIVOrDVValue(p, 'atk')).toBeNull();
    });
  });

  describe('evaluateIVDVOperator & matchesIVDVFilters', () => {
    it('evaluates all comparison operators accurately', () => {
      expect(evaluateIVDVOperator(31, 'eq', 31)).toBe(true);
      expect(evaluateIVDVOperator(30, 'eq', 31)).toBe(false);
      expect(evaluateIVDVOperator(31, 'gt', 30)).toBe(true);
      expect(evaluateIVDVOperator(30, 'gt', 30)).toBe(false);
      expect(evaluateIVDVOperator(10, 'lt', 15)).toBe(true);
      expect(evaluateIVDVOperator(15, 'lt', 15)).toBe(false);
      expect(evaluateIVDVOperator(15, 'gte', 15)).toBe(true);
      expect(evaluateIVDVOperator(14, 'gte', 15)).toBe(false);
      expect(evaluateIVDVOperator(15, 'lte', 15)).toBe(true);
      expect(evaluateIVDVOperator(16, 'lte', 15)).toBe(false);
    });

    it('matches multiple AND-ed IV/DV conditions and returns false if stats missing', () => {
      const p = { ivs: { hp: 31, atk: 31, def: 20, spd: 31, spatk: 5, spdef: 20 } } as PokemonInstance;
      expect(matchesIVDVFilters(p, [])).toBe(true);
      expect(
        matchesIVDVFilters(p, [
          { stat: 'atk', operator: 'gte', value: 30 },
          { stat: 'spe', operator: 'eq', value: 31 },
          { stat: 'total', operator: 'gt', value: 130 },
        ]),
      ).toBe(true);
      expect(
        matchesIVDVFilters(p, [
          { stat: 'atk', operator: 'gte', value: 30 },
          { stat: 'spa', operator: 'gte', value: 10 },
        ]),
      ).toBe(false);
      expect(matchesIVDVFilters({} as PokemonInstance, [{ stat: 'hp', operator: 'gte', value: 0 }])).toBe(false);
    });
  });
});
