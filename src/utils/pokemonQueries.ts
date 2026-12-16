import { queryOptions } from '@tanstack/react-query';
import { pokeDB } from '../db/PokeDB';
import type { ItemMetadata } from '../db/schema';

export interface PokemonListItem {
  id: number;
  name: string;
  nameLower: string;
  idString: string;
  genderRate?: number | undefined;
}

export const pokemonListQueryOptions = queryOptions({
  queryKey: ['pokemonList'],
  queryFn: async (): Promise<PokemonListItem[]> => {
    const data = await pokeDB.getAllPokemon();
    return data
      .map((p) => {
        const item: PokemonListItem = {
          id: p.id,
          name: p.n.charAt(0).toUpperCase() + p.n.slice(1),
          nameLower: p.n.toLowerCase(),
          idString: p.id.toString(),
        };
        if (p.gr !== undefined) {
          item.genderRate = p.gr;
        }
        return item;
      })
      .sort((a, b) => a.id - b.id);
  },
  staleTime: Infinity,
});

export const itemListQueryOptions = queryOptions({
  queryKey: ['itemList'],
  queryFn: async (): Promise<ItemMetadata[]> => pokeDB.getAllItems(),
  staleTime: Infinity,
});
