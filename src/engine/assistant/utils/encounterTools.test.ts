import { beforeEach, describe, expect, it } from 'vitest';
import type { PokemonInstance, SaveData } from '../../saveParser/index';
import type { CatchSuggestion, Suggestion } from '../strategies/types';
import { extractPlayerTools, filterSuggestionsByMissingTools, type PlayerTools } from './encounterTools';

describe('encounterTools', () => {
  describe('extractPlayerTools', () => {
    it('should return false for all tools if inventory, pcItems, and moves are empty', () => {
      const saveData: SaveData = {
        inventory: [],
        pcItems: [],
        // ... other properties not relevant for this test
      } as unknown as SaveData;
      const allInstances: PokemonInstance[] = [];

      const tools = extractPlayerTools(saveData, allInstances);

      expect(tools).toEqual({
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      });
    });

    it('should extract Gen 1 tools from inventory and not collide with Gen 2 Rock Smash or wrong rod IDs', () => {
      const saveData: SaveData = {
        generation: 1,
        inventory: [
          { id: 198, quantity: 1 }, // Gen 1 HM03 Surf (same numeric ID as Gen 2 TM08 Rock Smash)
          { id: 76, quantity: 1 }, // Gen 1 Old Rod
          { id: 77, quantity: 1 }, // Gen 1 Good Rod
          { id: 78, quantity: 1 }, // Gen 1 Super Rod
        ],
        pcItems: [],
      } as unknown as SaveData;

      expect(extractPlayerTools(saveData, [])).toEqual({
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: true,
        hasOldRod: true,
        hasGoodRod: true,
        hasSuperRod: true,
      });

      // Legacy buggy Gen 1 IDs (52/53/54 = Full Heal / Revive / Max Revive) must not unlock rods
      const nonRodSave: SaveData = {
        generation: 1,
        inventory: [
          { id: 52, quantity: 1 },
          { id: 53, quantity: 1 },
          { id: 54, quantity: 1 },
        ],
        pcItems: [],
      } as unknown as SaveData;

      expect(extractPlayerTools(nonRodSave, [])).toEqual({
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      });
    });

    it('should extract Gen 2 tools from inventory and reject Clear Bell / Silver Wing / Moomoo Milk IDs', () => {
      const saveData: SaveData = {
        generation: 2,
        inventory: [
          { id: 192, quantity: 1 }, // TM02 Headbutt
          { id: 198, quantity: 1 }, // TM08 Rock Smash
          { id: 243, quantity: 1 }, // HM03 Surf
          { id: 57, quantity: 1 }, // Gen 2 Old Rod
          { id: 58, quantity: 1 }, // Gen 2 Good Rod
          { id: 60, quantity: 1 }, // Gen 2 Super Rod
        ],
        pcItems: [],
      } as unknown as SaveData;

      expect(extractPlayerTools(saveData, [])).toEqual({
        hasHeadbutt: true,
        hasRockSmash: true,
        hasSurf: true,
        hasOldRod: true,
        hasGoodRod: true,
        hasSuperRod: true,
      });

      const nonRodSave: SaveData = {
        generation: 2,
        inventory: [
          { id: 69, quantity: 1 }, // Clear Bell
          { id: 70, quantity: 1 }, // Silver Wing
          { id: 71, quantity: 1 }, // Moomoo Milk
        ],
        pcItems: [],
      } as unknown as SaveData;

      expect(extractPlayerTools(nonRodSave, [])).toEqual({
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      });
    });

    it('should extract Gen 3 tools from pcItems and gen3TMHMs and reject Coin Case / Dowsing Machine / PokeAPI IDs', () => {
      const saveData: SaveData = {
        generation: 3,
        inventory: [],
        pcItems: [
          { id: 262, quantity: 1 }, // Gen 3 Old Rod
          { id: 263, quantity: 1 }, // Gen 3 Good Rod
          { id: 264, quantity: 1 }, // Gen 3 Super Rod
        ],
        gen3TMHMs: [
          { itemId: 341, quantity: 1, moveId: 57 }, // HM03 Surf
          { itemId: 344, quantity: 1, moveId: 249 }, // HM06 Rock Smash
        ],
      } as unknown as SaveData;

      expect(extractPlayerTools(saveData, [])).toEqual({
        hasHeadbutt: false,
        hasRockSmash: true,
        hasSurf: true,
        hasOldRod: true,
        hasGoodRod: true,
        hasSuperRod: true,
      });

      const bogusGen3Save: SaveData = {
        generation: 3,
        inventory: [
          { id: 192, quantity: 1 }, // Gen 2 TM02 must not apply in Gen 3
          { id: 198, quantity: 1 }, // Gen 2 TM08 must not apply in Gen 3
          { id: 260, quantity: 1 }, // Coin Case
          { id: 261, quantity: 1 }, // Dowsing Machine
          { id: 399, quantity: 1 }, // PokeAPI ID for HM03 (not Gen 3 internal ID)
        ],
        pcItems: [],
        gen3TMHMs: [{ itemId: 341, quantity: 0, moveId: 57 }],
      } as unknown as SaveData;

      expect(extractPlayerTools(bogusGen3Save, [])).toEqual({
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      });
    });

    it('should extract tools from pokemon moves correctly', () => {
      const saveData: SaveData = {
        inventory: [],
        pcItems: [],
      } as unknown as SaveData;
      const allInstances: PokemonInstance[] = [
        { moves: [29, 249, 57] } as unknown as PokemonInstance, // Headbutt, Rock Smash, Surf
      ];

      const tools = extractPlayerTools(saveData, allInstances);

      expect(tools).toEqual({
        hasHeadbutt: true,
        hasRockSmash: true,
        hasSurf: true,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      });
    });

    it('should not extract tools if quantity is 0', () => {
      const saveData: SaveData = {
        generation: 2,
        inventory: [{ id: 192, quantity: 0 }],
        pcItems: [{ id: 198, quantity: 0 }],
      } as unknown as SaveData;
      const allInstances: PokemonInstance[] = [];

      const tools = extractPlayerTools(saveData, allInstances);

      expect(tools.hasHeadbutt).toBe(false);
      expect(tools.hasRockSmash).toBe(false);
    });

    it('should ignore missing arrays (undefined)', () => {
      const saveData: SaveData = {} as unknown as SaveData;
      const allInstances: PokemonInstance[] = [{} as unknown as PokemonInstance];

      const tools = extractPlayerTools(saveData, allInstances);

      expect(tools.hasHeadbutt).toBe(false);
    });
  });

  describe('filterSuggestionsByMissingTools', () => {
    let baseCatchSuggestion: CatchSuggestion;

    beforeEach(() => {
      baseCatchSuggestion = {
        id: 'test',
        title: 'Test Catch',
        description: 'Test message',
        priority: 100,
        category: 'Catch',
        encounterInfo: {},
        pokemonIds: [1],
      };
    });

    it('should do nothing if category is not Catch', () => {
      const suggestions: Suggestion[] = [
        {
          id: 'test-trade',
          title: 'Test Trade',
          description: 'Test message',
          priority: 100,
          category: 'Trade',
          pokemonIds: [1],
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(100);
      expect(localPids.has(1)).toBe(true);
    });

    it('should do nothing if there is no encounterInfo', () => {
      const suggestionWithoutEncounter = { ...baseCatchSuggestion };
      delete suggestionWithoutEncounter.encounterInfo;
      const suggestions: Suggestion[] = [suggestionWithoutEncounter as CatchSuggestion];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(100);
    });

    it('should keep suggestion if player has required tool', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {
            '1': [{ method: 'headbutt', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 }],
          },
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: true,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(100);
      expect(suggestions[0]?.warning).toBeUndefined();
    });

    it('should penalize suggestion if player lacks required tool', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {
            '1': [{ method: 'headbutt', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 }],
          },
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(45);
      expect(suggestions[0]?.warning).toBe('Requires Headbutt');
      // Local pid is NOT deleted because we keep the suggestion (penalized)
      expect(localPids.has(1)).toBe(true);
    });

    it('should keep suggestion unpenalized if at least one method is accessible', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {
            '1': [
              { method: 'headbutt', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 }, // Inaccessible
              { method: 'walk', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 }, // Accessible
            ],
          },
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(100);
      expect(suggestions[0]?.warning).toBeUndefined();
    });

    it('should completely remove suggestion if NO valid encounter remains (e.g. empty details array)', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {},
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(0);
      expect(localPids.has(1)).toBe(false); // Should be deleted
    });

    it('should correctly penalize and join multiple missing tools', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {
            '1': [
              { method: 'headbutt', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
              { method: 'surf', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
            ],
          },
          warning: 'Some previous warning',
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(45);
      expect(suggestions[0]?.warning).toBe('Some previous warning, Requires Headbutt or Surf');
    });

    it('should correctly remove filtered pids from pokemonIds', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          pokemonIds: [1, 2],
          encounterInfo: {
            '1': [{ method: 'headbutt', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 }],
            // pid 2 is missing from encounterInfo
          },
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1, 2]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.pokemonIds).toEqual([1]);
      expect(localPids.has(1)).toBe(true);
      expect(localPids.has(2)).toBe(false);
    });

    it('should completely remove suggestion if NO valid encounter remains and suggestion has single pokemonId', () => {
      const singlePidSuggestion: CatchSuggestion = {
        id: 'test-single',
        title: 'Test Catch',
        description: 'Test message',
        priority: 100,
        category: 'Catch',
        encounterInfo: {},
        pokemonId: 1, // Using pokemonId instead of pokemonIds
      };

      const suggestions: Suggestion[] = [singlePidSuggestion];
      const playerTools: PlayerTools = {
        hasHeadbutt: false,
        hasRockSmash: false,
        hasSurf: false,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(0);
      expect(localPids.has(1)).toBe(false); // Should be deleted
    });

    it('should penalize suggestion for all fishing rods and rock smash', () => {
      const suggestions: Suggestion[] = [
        {
          ...baseCatchSuggestion,
          encounterInfo: {
            '1': [
              { method: 'old-rod', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
              { method: 'good-rod', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
              { method: 'super-rod', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
              { method: 'rock-smash', chance: 10, minLevel: 5, maxLevel: 5, areaId: 1 },
            ],
          },
        },
      ];
      const playerTools: PlayerTools = {
        hasHeadbutt: true,
        hasRockSmash: false,
        hasSurf: true,
        hasOldRod: false,
        hasGoodRod: false,
        hasSuperRod: false,
      };
      const localPids = new Set<number>([1]);

      filterSuggestionsByMissingTools(suggestions, playerTools, localPids);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.priority).toBe(45);
      expect(suggestions[0]?.warning).toBe('Requires Old Rod or Good Rod or Super Rod or Rock Smash');
    });

    it('should penalize headbutt-low/normal/high when missing Headbutt and retain when owned', () => {
      const makeSuggestion = (): CatchSuggestion => ({
        ...baseCatchSuggestion,
        encounterInfo: {
          '204': [
            { method: 'headbutt-low', chance: 50, minLevel: 10, maxLevel: 10, areaId: 1 },
            { method: 'headbutt-normal', chance: 30, minLevel: 10, maxLevel: 10, areaId: 1 },
            { method: 'headbutt-high', chance: 20, minLevel: 10, maxLevel: 10, areaId: 1 },
          ],
        },
        pokemonIds: [204],
      });

      const missingSuggestions: Suggestion[] = [makeSuggestion()];
      filterSuggestionsByMissingTools(
        missingSuggestions,
        {
          hasHeadbutt: false,
          hasRockSmash: false,
          hasSurf: false,
          hasOldRod: false,
          hasGoodRod: false,
          hasSuperRod: false,
        },
        new Set([204]),
      );
      expect(missingSuggestions[0]?.priority).toBe(45);
      expect(missingSuggestions[0]?.warning).toBe('Requires Headbutt');

      const ownedSuggestions: Suggestion[] = [makeSuggestion()];
      filterSuggestionsByMissingTools(
        ownedSuggestions,
        {
          hasHeadbutt: true,
          hasRockSmash: false,
          hasSurf: false,
          hasOldRod: false,
          hasGoodRod: false,
          hasSuperRod: false,
        },
        new Set([204]),
      );
      expect(ownedSuggestions[0]?.priority).toBe(100);
      expect(ownedSuggestions[0]?.warning).toBeUndefined();
    });

    it('should gate feebas-tile-fishing unless player owns at least one fishing rod', () => {
      const makeSuggestion = (): CatchSuggestion => ({
        ...baseCatchSuggestion,
        encounterInfo: {
          '349': [{ method: 'feebas-tile-fishing', chance: 50, minLevel: 20, maxLevel: 25, areaId: 196642 }],
        },
        pokemonIds: [349],
      });

      const noRodSuggestions: Suggestion[] = [makeSuggestion()];
      filterSuggestionsByMissingTools(
        noRodSuggestions,
        {
          hasHeadbutt: false,
          hasRockSmash: false,
          hasSurf: true,
          hasOldRod: false,
          hasGoodRod: false,
          hasSuperRod: false,
        },
        new Set([349]),
      );
      expect(noRodSuggestions[0]?.priority).toBe(45);
      expect(noRodSuggestions[0]?.warning).toBe('Requires Fishing Rod');

      const withOldRodSuggestions: Suggestion[] = [makeSuggestion()];
      filterSuggestionsByMissingTools(
        withOldRodSuggestions,
        {
          hasHeadbutt: false,
          hasRockSmash: false,
          hasSurf: true,
          hasOldRod: true,
          hasGoodRod: false,
          hasSuperRod: false,
        },
        new Set([349]),
      );
      expect(withOldRodSuggestions[0]?.priority).toBe(100);
      expect(withOldRodSuggestions[0]?.warning).toBeUndefined();
    });
  });
});
