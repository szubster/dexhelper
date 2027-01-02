import type { SaveData } from '../saveParser/index';
import { formatVersionExclusiveReason, isKnownVersion } from './common';
import {
  GEN1_VERSION_EXCLUSIVES,
  type Gen1GameVersion,
  getGen1SpecialUnobtainableReason,
  getUnobtainableReason as getUnobtainableReasonGen1,
} from './gen1Exclusives';
import { GEN2_VERSION_EXCLUSIVES, type Gen2GameVersion, getGen2UnobtainableReason } from './gen2Exclusives';
import { GEN3_VERSION_EXCLUSIVES, type Gen3GameVersion, getGen3UnobtainableReason } from './gen3Exclusives';

export { formatVersionExclusiveReason };

type ExclusiveGameVersion = Gen1GameVersion | Gen2GameVersion | Gen3GameVersion;
type VersionExclusivesMap =
  | Record<Gen1GameVersion, number[]>
  | Record<Gen2GameVersion, number[]>
  | Record<Gen3GameVersion, number[]>
  | Record<ExclusiveGameVersion, number[]>;

/**
 * Returns version exclusives map for a given generation or combined map if unstated.
 */
export function getVersionExclusivesMap(generation: 1): Record<Gen1GameVersion, number[]>;
export function getVersionExclusivesMap(generation: 2): Record<Gen2GameVersion, number[]>;
export function getVersionExclusivesMap(generation: 3): Record<Gen3GameVersion, number[]>;
export function getVersionExclusivesMap(generation?: undefined): Record<ExclusiveGameVersion, number[]>;
export function getVersionExclusivesMap(generation?: SaveData['generation']): VersionExclusivesMap;
export function getVersionExclusivesMap(generation?: SaveData['generation']): VersionExclusivesMap {
  switch (generation) {
    case 1:
      return GEN1_VERSION_EXCLUSIVES;
    case 2:
      return GEN2_VERSION_EXCLUSIVES;
    case 3:
      return GEN3_VERSION_EXCLUSIVES;
    default:
      return { ...GEN1_VERSION_EXCLUSIVES, ...GEN2_VERSION_EXCLUSIVES, ...GEN3_VERSION_EXCLUSIVES };
  }
}

/**
 * Unified evaluator for version exclusive and special unobtainable Pokémon reasons.
 */
export function getUnobtainableReason(
  pokemonId: number,
  gameVersion: string,
  ownedSet: Set<number>,
  generation?: SaveData['generation'],
): string | null {
  if (generation === 1) {
    return getUnobtainableReasonGen1(pokemonId, gameVersion, ownedSet.size, ownedSet);
  }
  if (generation === 2) {
    return getGen2UnobtainableReason(pokemonId, gameVersion, ownedSet.size, ownedSet);
  }
  if (generation === 3) {
    return getGen3UnobtainableReason(pokemonId, gameVersion, ownedSet.size, ownedSet);
  }

  const versionKey = gameVersion.toLowerCase();
  const gen1Reason = getGen1SpecialUnobtainableReason(pokemonId, versionKey, ownedSet);
  if (gen1Reason) return gen1Reason;

  const exclusivesMap = getVersionExclusivesMap();
  const exclusives = isKnownVersion(exclusivesMap, versionKey) ? exclusivesMap[versionKey] : [];

  if (exclusives.includes(pokemonId) && !ownedSet.has(pokemonId)) {
    return formatVersionExclusiveReason(versionKey);
  }

  return null;
}

/**
 * Extracts and maps game-exclusive Pokémon IDs based on the provided save file's generation and game version.
 *
 * @param saveData The parsed save data containing generation and gameVersion.
 * @returns An object containing arrays of missing and available exclusive Pokémon IDs for the game version.
 */
export function getGameExclusives(saveData: SaveData): { missing: number[]; available: number[] } {
  const version = saveData.gameVersion.toLowerCase();
  const exclusivesMap = getVersionExclusivesMap(saveData.generation);

  const entries = Object.entries(exclusivesMap);
  const missing = entries.find(([v]) => v === version)?.[1] ?? [];
  const missingSet = new Set(missing);

  const availableSet = new Set<number>();
  for (const [v, missingList] of entries) {
    if (v !== version) {
      for (const id of missingList) {
        if (!missingSet.has(id)) {
          availableSet.add(id);
        }
      }
    }
  }

  return {
    missing,
    available: Array.from(availableSet),
  };
}
