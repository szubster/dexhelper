import type { MatrixRow } from '../../features/box-analyzer/types/matrix';
import { calculateGen2Gender, calculateGen3Gender } from '../../utils/gender';
import { gen2Items } from '../data/gen2/legacyNameMap';
import { NATURES } from '../gen3/nature';
import type { PokemonInstance } from '../saveParser/parsers/common';
import { type EVFilterCondition, evaluateEVOperator, getEVValue } from './EVFilters';
import { hasPerfectIVsOrDVs, type IVDVFilterCondition, matchesIVDVFilters } from './IVFilters';

export interface MultiBoxAttributeFilters {
  nature?: string | undefined;
  gender?: string | undefined;
  heldItem?: string | undefined;
}

export interface MultiBoxStatFilters {
  ivConditions?: IVDVFilterCondition[] | undefined;
  evConditions?: EVFilterCondition[] | undefined;
  perfectIvsOnly?: boolean | undefined;
  shinyOnly?: boolean | undefined;
  shinyCarrierOnly?: boolean | undefined;
  pokerusOnly?: boolean | undefined;
  minLevel?: number | undefined;
}

export interface MultiBoxFilterQuery {
  searchTerm: string;
  attributeFilters: MultiBoxAttributeFilters;
  statFilters: MultiBoxStatFilters;
}

export interface MultiBoxLookupContext {
  generation: number;
  speciesNameById: ReadonlyMap<number, string>;
  genderRateById?: ReadonlyMap<number, number> | undefined;
  itemNameByGameId?: ReadonlyMap<number, string> | undefined;
}

export function hasActiveMultiBoxFilters(query: MultiBoxFilterQuery): boolean {
  if (query.searchTerm.trim().length > 0) return true;

  const { attributeFilters, statFilters } = query;
  if (attributeFilters.nature) return true;
  if (attributeFilters.gender) return true;
  if (attributeFilters.heldItem && attributeFilters.heldItem.trim().length > 0) return true;

  if (statFilters.perfectIvsOnly) return true;
  if (statFilters.shinyOnly) return true;
  if (statFilters.shinyCarrierOnly) return true;
  if (statFilters.pokerusOnly) return true;
  if (statFilters.minLevel !== undefined && statFilters.minLevel > 0) return true;
  if (statFilters.ivConditions && statFilters.ivConditions.length > 0) return true;
  if (statFilters.evConditions && statFilters.evConditions.length > 0) return true;

  return false;
}

export function resolvePokemonGender(
  pokemon: PokemonInstance,
  generation: number,
  genderRate: number | undefined,
): 'Male' | 'Female' | 'Genderless' | null {
  if (genderRate === undefined) return null;

  let raw: 'male' | 'female' | 'genderless' | null = null;
  if (generation === 3 && pokemon.personalityValue !== undefined) {
    raw = calculateGen3Gender(pokemon.personalityValue, genderRate);
  } else if (generation === 2 && pokemon.dvs) {
    raw = calculateGen2Gender(pokemon.dvs.atk, genderRate);
  } else if (generation === 1) {
    if (genderRate === -1) raw = 'genderless';
    else if (genderRate === 0) raw = 'male';
    else if (genderRate === 8) raw = 'female';
  }

  if (raw === 'male') return 'Male';
  if (raw === 'female') return 'Female';
  if (raw === 'genderless') return 'Genderless';
  return null;
}

export function resolveHeldItemName(
  itemId: number | undefined,
  generation: number,
  itemNameByGameId?: ReadonlyMap<number, string>,
): string {
  if (!itemId || itemId <= 0) return '';
  const fromMap = itemNameByGameId?.get(itemId);
  if (fromMap) return fromMap;
  if (generation === 2) {
    return gen2Items[itemId] ?? '';
  }
  return '';
}

export function matchesMultiBoxQuery(
  pokemon: PokemonInstance,
  query: MultiBoxFilterQuery,
  ctx: MultiBoxLookupContext,
  speciesNameOverride?: string,
): boolean {
  if (!hasActiveMultiBoxFilters(query)) return true;

  const trimmedSearch = query.searchTerm.trim().toLowerCase();
  if (trimmedSearch.length > 0) {
    const speciesName = (speciesNameOverride ?? ctx.speciesNameById.get(pokemon.speciesId) ?? '').toLowerCase();
    const nickname = pokemon.nickname?.toLowerCase() ?? '';
    const otName = pokemon.otName?.toLowerCase() ?? '';
    const numericTerm = trimmedSearch.startsWith('#') ? trimmedSearch.slice(1) : trimmedSearch;
    const idStr = pokemon.speciesId.toString();
    const paddedId = idStr.padStart(3, '0');
    const matchesId = numericTerm.length > 0 && (idStr === numericTerm || paddedId === numericTerm);

    const matchesText =
      speciesName.includes(trimmedSearch) ||
      nickname.includes(trimmedSearch) ||
      otName.includes(trimmedSearch) ||
      matchesId;

    if (!matchesText) return false;
  }

  const { attributeFilters, statFilters } = query;

  if (attributeFilters.nature) {
    const natureString = pokemon.nature !== undefined ? NATURES[pokemon.nature] : undefined;
    if (!natureString || natureString !== attributeFilters.nature.toLowerCase()) {
      return false;
    }
  }

  if (attributeFilters.gender) {
    const genderRate = ctx.genderRateById?.get(pokemon.speciesId);
    const resolvedGender = resolvePokemonGender(pokemon, ctx.generation, genderRate);
    if (resolvedGender !== attributeFilters.gender) {
      return false;
    }
  }

  if (attributeFilters.heldItem && attributeFilters.heldItem.trim().length > 0) {
    const itemTerm = attributeFilters.heldItem.trim().toLowerCase();
    const resolvedItem = resolveHeldItemName(pokemon.item, ctx.generation, ctx.itemNameByGameId).toLowerCase();
    if (!resolvedItem.includes(itemTerm)) {
      return false;
    }
  }

  if (statFilters.perfectIvsOnly && !hasPerfectIVsOrDVs(pokemon)) {
    return false;
  }

  if (statFilters.shinyOnly && !pokemon.isShiny) {
    return false;
  }

  if (statFilters.shinyCarrierOnly && !pokemon.isShinyCarrier) {
    return false;
  }

  if (statFilters.pokerusOnly) {
    const hasPokerus = Boolean(pokemon.pokerus && (pokemon.pokerus.strain > 0 || pokemon.pokerus.daysRemaining > 0));
    if (!hasPokerus) return false;
  }

  if (statFilters.minLevel !== undefined && statFilters.minLevel > 0 && pokemon.level < statFilters.minLevel) {
    return false;
  }

  if (statFilters.ivConditions && statFilters.ivConditions.length > 0) {
    if (!matchesIVDVFilters(pokemon, statFilters.ivConditions)) {
      return false;
    }
  }

  if (statFilters.evConditions && statFilters.evConditions.length > 0) {
    for (const condition of statFilters.evConditions) {
      const actual = getEVValue(pokemon, condition.stat);
      if (!evaluateEVOperator(actual, condition.operator, condition.value)) {
        return false;
      }
    }
  }

  return true;
}

export function buildMatrixRows(pokemonList: readonly PokemonInstance[], ctx: MultiBoxLookupContext): MatrixRow[] {
  return pokemonList.map((pokemon) => {
    const dvsIvs = pokemon.ivs
      ? {
          hp: pokemon.ivs.hp,
          atk: pokemon.ivs.atk,
          def: pokemon.ivs.def,
          spa: pokemon.ivs.spatk,
          spd: pokemon.ivs.spdef,
          spe: pokemon.ivs.spd,
        }
      : pokemon.dvs
        ? {
            hp: pokemon.dvs.hp,
            atk: pokemon.dvs.atk,
            def: pokemon.dvs.def,
            spa: pokemon.dvs.spc,
            spd: pokemon.dvs.spc,
            spe: pokemon.dvs.spd,
          }
        : { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

    const isGen3 = Boolean(pokemon.ivs);
    const calculatedIvTotal = isGen3
      ? dvsIvs.hp + dvsIvs.atk + dvsIvs.def + dvsIvs.spa + dvsIvs.spd + dvsIvs.spe
      : pokemon.dvs
        ? pokemon.dvs.hp + pokemon.dvs.atk + pokemon.dvs.def + pokemon.dvs.spd + pokemon.dvs.spc
        : 0;
    const statDivisor = isGen3 ? 6 : 5;
    const calculatedIvAverage = calculatedIvTotal / statDivisor;

    const genderFull = resolvePokemonGender(pokemon, ctx.generation, ctx.genderRateById?.get(pokemon.speciesId));
    const gender =
      genderFull === 'Male' ? 'M' : genderFull === 'Female' ? 'F' : genderFull === 'Genderless' ? '-' : null;

    const rawNature = pokemon.nature !== undefined ? NATURES[pokemon.nature] : undefined;
    const nature = rawNature ? rawNature.charAt(0).toUpperCase() + rawNature.slice(1) : null;

    return {
      pokemon,
      level: pokemon.level,
      gender,
      dvsIvs,
      calculatedIvTotal,
      calculatedIvAverage,
      nature,
      hiddenPower: pokemon.hiddenPower ?? null,
      isShiny: pokemon.isShiny,
    };
  });
}
