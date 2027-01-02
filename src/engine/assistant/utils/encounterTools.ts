import { getGenerationConfig } from '../../../utils/generationConfig';
import type { PokemonInstance, SaveData } from '../../saveParser/index';
import type { Suggestion } from '../strategies/types';

// Generation-specific internal item IDs (PokeRed / PokeCrystal / PokeEmerald)
const ITEM_SURF_GEN1 = 198; // 0xC6 HM03 Surf
export const ITEM_HEADBUTT_GEN2 = 192; // 0xC0 TM02 Headbutt
export const ITEM_ROCK_SMASH_GEN2 = 198; // 0xC6 TM08 Rock Smash
const ITEM_SURF_GEN2 = 243; // 0xF3 HM03 Surf
const ITEM_SURF_GEN3 = 341; // 0x0155 HM03 Surf
const ITEM_ROCK_SMASH_GEN3 = 344; // 0x0158 HM06 Rock Smash

export const MOVE_HEADBUTT = 29;
export const MOVE_ROCK_SMASH = 249;
const MOVE_SURF = 57;

/**
 * Represents the set of exploration tools and Hidden Machines (HMs) currently
 * available to the player.
 *
 * This object is used by the suggestion engine to evaluate whether the player
 * can physically reach or trigger specific encounters. If a tool is missing,
 * dependent encounters are either penalized in priority or removed entirely.
 */
export interface PlayerTools {
  /** Can the player use Headbutt on special trees? */
  hasHeadbutt: boolean;
  /** Can the player use Rock Smash on cracked boulders? */
  hasRockSmash: boolean;
  /** Can the player travel across water using Surf? */
  hasSurf: boolean;
  /** Can the player fish for low-level Pokémon with an Old Rod? */
  hasOldRod: boolean;
  /** Can the player fish for mid-level Pokémon with a Good Rod? */
  hasGoodRod: boolean;
  /** Can the player fish for high-level Pokémon with a Super Rod? */
  hasSuperRod: boolean;
}

/**
 * Extracts tool availability (items and moves) from the player's save data.
 * Used to determine if the player can access certain map areas or encounter methods
 * (e.g., using Surf to cross water, or Old Rod to fish).
 *
 * **Architecture Note: Pre-calculation for O(1) Lookups**
 * By pre-calculating tool availability once per suggestion generation cycle and passing
 * it down as a `PlayerTools` object to sub-generators, we completely avoid the need to
 * repeatedly scan the player's full inventory for every individual wild encounter evaluation.
 * This is a critical performance constraint when evaluating hundreds of missing Pokémon.
 *
 * @param saveData - The parsed save data containing the player's inventory and PC items.
 * @param allInstances - An array of all Pokémon currently owned by the player (Party + PC), used to check for learned HM moves.
 * @returns A `PlayerTools` object indicating which tools and HMs are currently accessible.
 *
 * @example
 * const tools = extractPlayerTools(saveData, [...saveData.partyDetails, ...saveData.pcDetails]);
 * if (tools.hasSurf) {
 *   // Player can access water encounters
 * }
 */
function applyPocketTools(
  items: readonly { id: number; quantity: number }[] | undefined,
  generation: number,
  rodIds: { OLD: number; GOOD: number; SUPER: number } | undefined,
  tools: PlayerTools,
): void {
  if (!items) return;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || item.quantity <= 0) continue;

    const id = item.id;
    if (generation === 1) {
      if (id === ITEM_SURF_GEN1) tools.hasSurf = true;
    } else if (generation === 2) {
      if (id === ITEM_HEADBUTT_GEN2) tools.hasHeadbutt = true;
      else if (id === ITEM_ROCK_SMASH_GEN2) tools.hasRockSmash = true;
      else if (id === ITEM_SURF_GEN2) tools.hasSurf = true;
    } else if (generation === 3) {
      if (id === ITEM_SURF_GEN3) tools.hasSurf = true;
      else if (id === ITEM_ROCK_SMASH_GEN3) tools.hasRockSmash = true;
    }

    if (rodIds) {
      if (id === rodIds.OLD) tools.hasOldRod = true;
      else if (id === rodIds.GOOD) tools.hasGoodRod = true;
      else if (id === rodIds.SUPER) tools.hasSuperRod = true;
    }
  }
}

function hasItemInBagOrPc(saveData: SaveData, itemId: number): boolean {
  const inventory = saveData.inventory;
  if (inventory) {
    for (let i = 0; i < inventory.length; i++) {
      const item = inventory[i];
      if (item && item.id === itemId && item.quantity > 0) return true;
    }
  }
  const pcItems = saveData.pcItems;
  if (pcItems) {
    for (let i = 0; i < pcItems.length; i++) {
      const item = pcItems[i];
      if (item && item.id === itemId && item.quantity > 0) return true;
    }
  }
  return false;
}

function getRodIdsForGeneration(generation: number): { OLD: number; GOOD: number; SUPER: number } | undefined {
  if (generation !== 1 && generation !== 2 && generation !== 3) return undefined;
  return getGenerationConfig(generation)?.rodIds;
}

/**
 * Checks whether the player owns a fishing rod capable of triggering the given encounter method
 * (requiring `quantity > 0` in backpack inventory or PC item storage).
 */
export function hasFishingRodForMethod(saveData: SaveData, method: string): boolean {
  const rodIds = getRodIdsForGeneration(saveData.generation);
  if (!rodIds) return false;
  if (method === 'feebas-tile-fishing') {
    return (
      hasItemInBagOrPc(saveData, rodIds.OLD) ||
      hasItemInBagOrPc(saveData, rodIds.GOOD) ||
      hasItemInBagOrPc(saveData, rodIds.SUPER)
    );
  }
  const rodId = method.includes('old') ? rodIds.OLD : method.includes('good') ? rodIds.GOOD : rodIds.SUPER;
  return hasItemInBagOrPc(saveData, rodId);
}

export function extractPlayerTools(saveData: SaveData, allInstances: PokemonInstance[]): PlayerTools {
  // ⚡ Bolt: Removed .some() chains and closures in favor of imperative loops to eliminate intermediate array/closure allocations (O(N) -> O(1) memory overhead)
  const tools: PlayerTools = {
    hasHeadbutt: false,
    hasRockSmash: false,
    hasSurf: false,
    hasOldRod: false,
    hasGoodRod: false,
    hasSuperRod: false,
  };

  const generation = saveData.generation;
  const rodIds = getRodIdsForGeneration(generation);

  applyPocketTools(saveData.inventory, generation, rodIds, tools);
  applyPocketTools(saveData.pcItems, generation, rodIds, tools);

  if (saveData.generation === 3 && saveData.gen3TMHMs) {
    const tmhms = saveData.gen3TMHMs;
    for (let i = 0; i < tmhms.length; i++) {
      const tm = tmhms[i];
      if (!tm || tm.quantity <= 0) continue;
      if (tm.itemId === ITEM_SURF_GEN3 || tm.moveId === MOVE_SURF) tools.hasSurf = true;
      else if (tm.itemId === ITEM_ROCK_SMASH_GEN3 || tm.moveId === MOVE_ROCK_SMASH) tools.hasRockSmash = true;
    }
  }

  for (let i = 0; i < allInstances.length; i++) {
    const p = allInstances[i];
    if (p) {
      const moves = p.moves || [];
      for (let j = 0; j < moves.length; j++) {
        const m = moves[j];
        if (m === MOVE_HEADBUTT) tools.hasHeadbutt = true;
        else if (m === MOVE_ROCK_SMASH) tools.hasRockSmash = true;
        else if (m === MOVE_SURF) tools.hasSurf = true;
      }
    }
  }

  return tools;
}

/**
 * Filters out HM/Item dependent encounters (like Headbutt, Surf, Fishing) if the player lacks the required tools.
 *
 * **Architecture Note: In-Place Array Mutation for Performance**
 * This function deliberately mutates the `suggestions` and `localPids` arrays/sets directly.
 * It uses imperative features (like `splice` while iterating backwards and `delete` on Sets)
 * instead of declarative `.filter()` or `.map()` chains. This strict architectural constraint
 * prevents intermediate O(N) array allocations, which cause severe garbage collection overhead
 * during the hot path of the suggestion generation loop.
 *
 * If a Pokémon requires a missing tool to be encountered but is still conceptually valid,
 * its priority is heavily penalized rather than being removed entirely, serving as a hint
 * for future progression. If all possible encounter methods for a suggestion require missing tools
 * and no accessible method remains, the suggestion is removed completely.
 *
 * @param suggestions - The array of generated `Suggestion` objects to filter. This array is mutated in-place.
 * @param playerTools - The object defining which tools the player currently possesses.
 * @param localPids - A `Set` tracking which Pokémon IDs have been found locally. If a local encounter is removed, its ID is deleted from this set so it can be evaluated by fallback generators.
 * @returns void - The `suggestions` array and `localPids` set are mutated in-place to avoid array reallocation overhead.
 *
 * @example
 * filterSuggestionsByMissingTools(suggestions, playerTools, localPids);
 */
export function filterSuggestionsByMissingTools(
  suggestions: Suggestion[],
  playerTools: PlayerTools,
  localPids: Set<number>,
): void {
  // We iterate backwards through the array. This allows us to `splice` (remove)
  // elements in-place safely without skipping the next element, maintaining O(1) space.
  for (let i = suggestions.length - 1; i >= 0; i--) {
    const suggestion = suggestions[i];
    if (suggestion && suggestion.category === 'Catch' && suggestion.encounterInfo) {
      let hasValidEncounter = false;
      for (const pidStr in suggestion.encounterInfo) {
        const pid = parseInt(pidStr, 10);
        const details = suggestion.encounterInfo[pid];
        if (details) {
          const missingTools = new Set<string>();
          let hasAccessibleMethod = false;

          for (let dIdx = 0; dIdx < details.length; dIdx++) {
            const d = details[dIdx];
            if (d) {
              let methodAccessible = true;
              if (d.method.startsWith('headbutt') && !playerTools.hasHeadbutt) {
                methodAccessible = false;
                missingTools.add('Headbutt');
              } else if (d.method === 'rock-smash' && !playerTools.hasRockSmash) {
                methodAccessible = false;
                missingTools.add('Rock Smash');
              } else if (d.method === 'surf' && !playerTools.hasSurf) {
                methodAccessible = false;
                missingTools.add('Surf');
              } else if (d.method === 'old-rod' && !playerTools.hasOldRod) {
                methodAccessible = false;
                missingTools.add('Old Rod');
              } else if (d.method === 'good-rod' && !playerTools.hasGoodRod) {
                methodAccessible = false;
                missingTools.add('Good Rod');
              } else if (d.method === 'super-rod' && !playerTools.hasSuperRod) {
                methodAccessible = false;
                missingTools.add('Super Rod');
              } else if (
                d.method === 'feebas-tile-fishing' &&
                !playerTools.hasOldRod &&
                !playerTools.hasGoodRod &&
                !playerTools.hasSuperRod
              ) {
                methodAccessible = false;
                missingTools.add('Fishing Rod');
              }

              if (methodAccessible) {
                hasAccessibleMethod = true;
              }
            }
          }

          if (!hasAccessibleMethod && missingTools.size > 0) {
            const warnings = Array.from(missingTools);
            const warningStr = `Requires ${warnings.join(' or ')}`;
            if (suggestion.warning) {
              suggestion.warning += `, ${warningStr}`;
            } else {
              suggestion.warning = warningStr;
            }
            // Penalize priority to 45 (below 'Ready-to-Evolve' and standard progression tasks).
            // We do not remove it completely, so the user still gets a hint that the Pokémon
            // is available here if they come back later with the right tool.
            suggestion.priority = Math.min(suggestion.priority, 45);
          }

          hasValidEncounter = true;
        }
      }

      // If no valid encounters remain for this suggestion, remove it completely.
      // (This will only happen if there were actually zero encounter details generated originally)
      if (!hasValidEncounter) {
        suggestions.splice(i, 1);
        // Also remove from localPids. Because this local encounter was physically impossible
        // to reach, deleting the PID from `localPids` allows the suggestion engine's later stages
        // (like evolution or trade generators) to try and find an alternative way to obtain it.
        if (suggestion.pokemonIds) {
          for (const pid of suggestion.pokemonIds) {
            localPids.delete(pid);
          }
        } else if (suggestion.pokemonId) {
          localPids.delete(suggestion.pokemonId);
        }
      } else {
        // Update pokemonIds if some were completely filtered out
        if (suggestion.pokemonIds) {
          suggestion.pokemonIds = suggestion.pokemonIds.filter((pid) => {
            if (suggestion.encounterInfo?.[pid] !== undefined) {
              return true;
            } else {
              localPids.delete(pid);
              return false;
            }
          });
        }
      }
    }
  }
}
