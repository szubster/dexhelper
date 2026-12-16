import type { PokemonInstance } from '../saveParser/parsers/common';

export type IVDVStat = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'total';
export type IVDVOperator = 'eq' | 'gt' | 'lt' | 'gte' | 'lte';

export interface IVDVFilterCondition {
  stat: IVDVStat;
  operator: IVDVOperator;
  value: number;
}

const IVDV_COMPARATORS: Record<IVDVOperator, (actual: number, expected: number) => boolean> = {
  eq: (actual, expected) => actual === expected,
  gt: (actual, expected) => actual > expected,
  lt: (actual, expected) => actual < expected,
  gte: (actual, expected) => actual >= expected,
  lte: (actual, expected) => actual <= expected,
};

export function hasPerfectIVsOrDVs(pokemon: PokemonInstance): boolean {
  if (pokemon.ivs) {
    const { hp, atk, def, spd, spatk, spdef } = pokemon.ivs;
    return hp === 31 && atk === 31 && def === 31 && spd === 31 && spatk === 31 && spdef === 31;
  }

  if (pokemon.dvs) {
    const { hp, atk, def, spd, spc } = pokemon.dvs;
    return hp === 15 && atk === 15 && def === 15 && spd === 15 && spc === 15;
  }

  return false;
}

export function getIVOrDVValue(pokemon: PokemonInstance, stat: IVDVStat): number | null {
  if (pokemon.ivs) {
    const { hp, atk, def, spatk, spdef, spd } = pokemon.ivs;
    switch (stat) {
      case 'hp':
        return hp;
      case 'atk':
        return atk;
      case 'def':
        return def;
      case 'spa':
        return spatk;
      case 'spd':
        return spdef;
      case 'spe':
        return spd;
      case 'total':
        return hp + atk + def + spatk + spdef + spd;
    }
  }

  if (pokemon.dvs) {
    const { hp, atk, def, spc, spd } = pokemon.dvs;
    switch (stat) {
      case 'hp':
        return hp;
      case 'atk':
        return atk;
      case 'def':
        return def;
      case 'spa':
      case 'spd':
        return spc;
      case 'spe':
        return spd;
      case 'total':
        return hp + atk + def + spd + spc;
    }
  }

  return null;
}

export function evaluateIVDVOperator(actual: number, operator: IVDVOperator, expected: number): boolean {
  return IVDV_COMPARATORS[operator](actual, expected);
}

export function matchesIVDVFilters(pokemon: PokemonInstance, conditions: readonly IVDVFilterCondition[]): boolean {
  if (conditions.length === 0) return true;

  for (const condition of conditions) {
    const actual = getIVOrDVValue(pokemon, condition.stat);
    if (actual === null) return false;
    if (!evaluateIVDVOperator(actual, condition.operator, condition.value)) {
      return false;
    }
  }

  return true;
}
