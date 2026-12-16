import { describe, expect, it } from 'vitest';
import type { PokemonInstance } from '../saveParser/parsers/common';
import {
  buildMatrixRows,
  hasActiveMultiBoxFilters,
  type MultiBoxFilterQuery,
  type MultiBoxLookupContext,
  matchesMultiBoxQuery,
  resolveHeldItemName,
  resolvePokemonGender,
} from './multiBoxFilter';

const createMon = (overrides: Partial<PokemonInstance> = {}): PokemonInstance =>
  ({
    speciesId: 25,
    level: 50,
    isShiny: false,
    moves: [85],
    storageLocation: 'Box 1',
    slot: 1,
    hash: 'test-hash',
    ...overrides,
  }) as PokemonInstance;

const emptyQuery = (): MultiBoxFilterQuery => ({
  searchTerm: '',
  attributeFilters: {},
  statFilters: {},
});

const baseCtx = (overrides: Partial<MultiBoxLookupContext> = {}): MultiBoxLookupContext => ({
  generation: 3,
  speciesNameById: new Map([
    [1, 'Bulbasaur'],
    [25, 'Pikachu'],
    [132, 'Ditto'],
    [384, 'Rayquaza'],
  ]),
  genderRateById: new Map([
    [1, 1], // 1/8 female
    [25, 4], // 1:1
    [132, -1], // genderless
    [384, -1], // genderless
  ]),
  itemNameByGameId: new Map([
    [200, 'Leftovers'],
    [202, 'Light Ball'],
  ]),
  ...overrides,
});

describe('multiBoxFilter', () => {
  describe('hasActiveMultiBoxFilters', () => {
    it('returns false when query is completely empty', () => {
      expect(hasActiveMultiBoxFilters(emptyQuery())).toBe(false);
      expect(hasActiveMultiBoxFilters({ searchTerm: '   ', attributeFilters: {}, statFilters: {} })).toBe(false);
    });

    it('detects active text, attribute, and stat filters', () => {
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), searchTerm: 'pika' })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), attributeFilters: { nature: 'jolly' } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), attributeFilters: { gender: 'Female' } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), attributeFilters: { heldItem: 'left' } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), statFilters: { perfectIvsOnly: true } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), statFilters: { shinyOnly: true } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), statFilters: { shinyCarrierOnly: true } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), statFilters: { pokerusOnly: true } })).toBe(true);
      expect(hasActiveMultiBoxFilters({ ...emptyQuery(), statFilters: { minLevel: 50 } })).toBe(true);
      expect(
        hasActiveMultiBoxFilters({
          ...emptyQuery(),
          statFilters: { ivConditions: [{ stat: 'spe', operator: 'gte', value: 30 }] },
        }),
      ).toBe(true);
      expect(
        hasActiveMultiBoxFilters({
          ...emptyQuery(),
          statFilters: { evConditions: [{ stat: 'speed', operator: 'eq', value: 252 }] },
        }),
      ).toBe(true);
    });
  });

  describe('resolvePokemonGender & resolveHeldItemName', () => {
    it('resolves Gen 2 gender from Attack DV and Gen 3 gender from PV', () => {
      const gen2Female = createMon({ speciesId: 25, dvs: { hp: 0, atk: 5, def: 0, spd: 0, spc: 0 } });
      const gen2Male = createMon({ speciesId: 25, dvs: { hp: 0, atk: 12, def: 0, spd: 0, spc: 0 } });
      expect(resolvePokemonGender(gen2Female, 2, 4)).toBe('Female');
      expect(resolvePokemonGender(gen2Male, 2, 4)).toBe('Male');

      const gen3Female = createMon({ speciesId: 25, personalityValue: 0x00000010 });
      const gen3Male = createMon({ speciesId: 25, personalityValue: 0x000000f0 });
      const gen3Genderless = createMon({ speciesId: 132, personalityValue: 0x000000f0 });
      expect(resolvePokemonGender(gen3Female, 3, 4)).toBe('Female');
      expect(resolvePokemonGender(gen3Male, 3, 4)).toBe('Male');
      expect(resolvePokemonGender(gen3Genderless, 3, -1)).toBe('Genderless');
    });

    it('resolves held items from lookup map and falls back to gen2Items for Gen 2', () => {
      expect(resolveHeldItemName(200, 3, baseCtx().itemNameByGameId)).toBe('Leftovers');
      expect(resolveHeldItemName(110, 2)).toBe('Everstone');
      expect(resolveHeldItemName(0, 3, baseCtx().itemNameByGameId)).toBe('');
      expect(resolveHeldItemName(undefined, 3, baseCtx().itemNameByGameId)).toBe('');
    });
  });

  describe('matchesMultiBoxQuery', () => {
    it('matches text search across species, nickname, OT name, and Dex ID', () => {
      const ctx = baseCtx();
      const mon = createMon({ speciesId: 25, nickname: 'SPARKY', otName: 'BRENDAN' });

      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), searchTerm: 'pika' }, ctx)).toBe(true);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), searchTerm: 'spark' }, ctx)).toBe(true);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), searchTerm: 'brendan' }, ctx)).toBe(true);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), searchTerm: '#025' }, ctx)).toBe(true);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), searchTerm: 'charizard' }, ctx)).toBe(false);
    });

    it('matches Nature, Gender, and Held Item attribute filters', () => {
      const ctx = baseCtx();
      const mon = createMon({
        speciesId: 25,
        nature: 13, // jolly
        personalityValue: 0x00000020, // Female for 1:1
        item: 200, // Leftovers
      });

      expect(
        matchesMultiBoxQuery(
          mon,
          { ...emptyQuery(), attributeFilters: { nature: 'jolly', gender: 'Female', heldItem: 'left' } },
          ctx,
        ),
      ).toBe(true);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), attributeFilters: { nature: 'adamant' } }, ctx)).toBe(false);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), attributeFilters: { gender: 'Male' } }, ctx)).toBe(false);
      expect(matchesMultiBoxQuery(mon, { ...emptyQuery(), attributeFilters: { heldItem: 'berry' } }, ctx)).toBe(false);
    });

    it('matches IV, DV, EV, Perfect IV, Shiny, Carrier, Pokerus, and Min Level filters', () => {
      const ctx = baseCtx();
      const gen3Mon = createMon({
        speciesId: 384,
        level: 70,
        isShiny: true,
        pokerus: { strain: 0, daysRemaining: 1 },
        ivs: { hp: 31, atk: 31, def: 31, spd: 31, spatk: 31, spdef: 31 },
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      });

      expect(
        matchesMultiBoxQuery(
          gen3Mon,
          {
            ...emptyQuery(),
            statFilters: {
              perfectIvsOnly: true,
              shinyOnly: true,
              pokerusOnly: true,
              minLevel: 70,
              ivConditions: [
                { stat: 'atk', operator: 'eq', value: 31 },
                { stat: 'total', operator: 'gte', value: 180 },
              ],
              evConditions: [
                { stat: 'attack', operator: 'eq', value: 252 },
                { stat: 'total', operator: 'gte', value: 500 },
              ],
            },
          },
          ctx,
        ),
      ).toBe(true);

      expect(matchesMultiBoxQuery(gen3Mon, { ...emptyQuery(), statFilters: { minLevel: 71 } }, ctx)).toBe(false);
      expect(
        matchesMultiBoxQuery(
          gen3Mon,
          { ...emptyQuery(), statFilters: { evConditions: [{ stat: 'defense', operator: 'gt', value: 0 }] } },
          ctx,
        ),
      ).toBe(false);

      const gen2Carrier = createMon({
        speciesId: 1,
        isShinyCarrier: true,
        dvs: { hp: 15, atk: 15, def: 10, spd: 10, spc: 2 },
      });
      const gen2Ctx = baseCtx({ generation: 2 });
      expect(
        matchesMultiBoxQuery(
          gen2Carrier,
          {
            ...emptyQuery(),
            statFilters: {
              shinyCarrierOnly: true,
              ivConditions: [{ stat: 'atk', operator: 'eq', value: 15 }],
            },
          },
          gen2Ctx,
        ),
      ).toBe(true);
    });
  });

  describe('buildMatrixRows', () => {
    it('transforms Gen 3 IV and Gen 2 DV instances into MatrixRow entries', () => {
      const gen3Mon = createMon({
        speciesId: 25,
        level: 50,
        nature: 13,
        personalityValue: 0x000000f0,
        isShiny: true,
        ivs: { hp: 31, atk: 30, def: 29, spd: 28, spatk: 27, spdef: 26 },
        hiddenPower: { type: 'Dark', power: 70 },
      });

      const rows = buildMatrixRows([gen3Mon], baseCtx());
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        level: 50,
        gender: 'M',
        nature: 'Jolly',
        isShiny: true,
        dvsIvs: { hp: 31, atk: 30, def: 29, spa: 27, spd: 26, spe: 28 },
        calculatedIvTotal: 171,
        hiddenPower: { type: 'Dark', power: 70 },
      });
      expect(rows[0]?.calculatedIvAverage).toBeCloseTo(28.5);
    });
  });
});
