import type { GameVersion, PokeballType } from '../store';
import { GEN1_MAX_SPECIES_ID, GEN2_MAX_SPECIES_ID, GEN3_MAX_SPECIES_ID } from './species';

// ─── Core Types ──────────────────────────────────────────────────────

interface VersionInfo {
  id: GameVersion;
  label: string;
  themeClass: string;
  /** Tailwind class for the version dot color, e.g. 'bg-red-500 shadow-red-500/20' */
  dotColor: string;
}

export interface GenerationConfig {
  id: number;
  label: string;
  shortLabel: string;
  maxDex: number;
  versions: VersionInfo[];
  /** Version to fall back to when auto-detection returns 'unknown' */
  defaultVersion: string;
  /** URL builder for the main sprite shown in grids and cards */
  spriteUrl: (pokemonId: number, isShiny: boolean) => string;
  /** Fallback sprite when the primary one fails to load */
  fallbackSpriteUrl: (pokemonId: number) => string;
  /** Pokeball types available in this generation (excludes Safari which is contextual) */
  pokeballs: PokeballType[];
  /** Rod item IDs for fishing encounter checks */
  rodIds?: { OLD: number; GOOD: number; SUPER: number };
  /** Whether this gen supports the Hidden Power mechanic */
  hasHiddenPower: boolean;
  /** Whether this gen uses a unified Special stat (Gen 1) */
  hasUnifiedSpecial: boolean;
  /** Whether breeding exists in this generation */
  hasBreeding: boolean;
  /** Number of PC storage boxes */
  boxCount: number;
  /** Capacity of each PC box */
  boxCapacity: number;
  /** At this box count, warn the player to switch boxes */
  boxWarningThreshold: number;
}

// ─── Gen 1 Config ────────────────────────────────────────────────────

const gen1Config: GenerationConfig = {
  id: 1,
  label: 'Gen I',
  shortLabel: 'I',
  maxDex: GEN1_MAX_SPECIES_ID,
  versions: [
    { id: 'red', label: 'Red', themeClass: 'theme-red', dotColor: 'bg-red-500 shadow-red-500/20' },
    {
      id: 'blue',
      label: 'Blue',
      themeClass: 'theme-blue',
      dotColor: 'bg-blue-500 shadow-blue-500/20',
    },
    {
      id: 'yellow',
      label: 'Yellow',
      themeClass: 'theme-yellow',
      dotColor: 'bg-yellow-400 shadow-yellow-400/20',
    },
  ],
  defaultVersion: 'red',
  spriteUrl: (id) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-i/red-blue/transparent/${id}.png`,
  fallbackSpriteUrl: (id) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
  pokeballs: ['poke', 'great', 'ultra'],
  rodIds: { OLD: 76, GOOD: 77, SUPER: 78 },
  hasHiddenPower: false,
  hasUnifiedSpecial: true,
  hasBreeding: false,
  boxCount: 12,
  boxCapacity: 20,
  boxWarningThreshold: 19,
};

// ─── Gen 2 Config ────────────────────────────────────────────────────

const gen2Config: GenerationConfig = {
  id: 2,
  label: 'Gen II',
  shortLabel: 'II',
  maxDex: GEN2_MAX_SPECIES_ID,
  versions: [
    { id: 'gold', label: 'Gold', themeClass: 'theme-gold', dotColor: 'bg-yellow-500' },
    { id: 'silver', label: 'Silver', themeClass: 'theme-silver', dotColor: 'bg-zinc-400' },
    { id: 'crystal', label: 'Crystal', themeClass: 'theme-crystal', dotColor: 'bg-cyan-400' },
  ],
  defaultVersion: 'gold',
  spriteUrl: (id, isShiny) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ii/crystal/transparent/${isShiny ? 'shiny/' : ''}${id}.png`,
  fallbackSpriteUrl: (id) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
  pokeballs: ['poke', 'great', 'ultra', 'heavy', 'lure', 'fast', 'friend', 'moon', 'love', 'level'],
  rodIds: { OLD: 57, GOOD: 58, SUPER: 60 },
  hasHiddenPower: true,
  hasUnifiedSpecial: false,
  hasBreeding: true,
  boxCount: 14,
  boxCapacity: 20,
  boxWarningThreshold: 19,
};

// ─── Gen 3 Config ────────────────────────────────────────────────────

const gen3Config: GenerationConfig = {
  id: 3,
  label: 'Gen III',
  shortLabel: 'III',
  maxDex: GEN3_MAX_SPECIES_ID,
  versions: [
    { id: 'ruby', label: 'Ruby', themeClass: 'theme-ruby', dotColor: 'bg-red-600' },
    { id: 'sapphire', label: 'Sapphire', themeClass: 'theme-sapphire', dotColor: 'bg-blue-600' },
    { id: 'emerald', label: 'Emerald', themeClass: 'theme-emerald', dotColor: 'bg-emerald-500' },
    { id: 'firered', label: 'FireRed', themeClass: 'theme-firered', dotColor: 'bg-orange-600' },
    { id: 'leafgreen', label: 'LeafGreen', themeClass: 'theme-leafgreen', dotColor: 'bg-green-600' },
  ],
  defaultVersion: 'emerald',
  spriteUrl: (id, isShiny) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/emerald/${isShiny ? 'shiny/' : ''}${id}.png`,
  fallbackSpriteUrl: (id) =>
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
  pokeballs: ['poke', 'great', 'ultra', 'safari', 'heavy', 'lure', 'fast', 'friend', 'moon', 'love', 'level'],
  rodIds: { OLD: 262, GOOD: 263, SUPER: 264 },
  hasHiddenPower: true,
  hasUnifiedSpecial: false,
  hasBreeding: true,
  boxCount: 14,
  boxCapacity: 30,
  boxWarningThreshold: 29,
};

// ─── Registry ────────────────────────────────────────────────────────

/** All registered generation configs, keyed by generation number */
export const GENERATION_CONFIGS: Record<number, GenerationConfig> = {
  1: gen1Config,
  2: gen2Config,
  3: gen3Config,
};

/** Get the config for a generation */
export function getGenerationConfig(gen: number): GenerationConfig {
  const config = GENERATION_CONFIGS[gen];
  if (!config) throw new Error(`Unknown generation: ${gen}`);
  return config;
}

/** Reverse lookup: given a version ID like 'red', find its generation config and version info */

/** The maximum Pokédex number across all registered generations */

/** Pre-computed map of version ID → CSS theme class */
export const VERSION_THEMES: Record<string, string> = Object.fromEntries([
  ...Object.values(GENERATION_CONFIGS).flatMap((gc) => gc.versions.map((v) => [v.id, v.themeClass])),
  ['unsupported', ''],
  ['unknown', ''],
]);

/** All known version IDs across all registered generations */

/** Pokeball display labels (generation-independent) */
export const POKEBALL_LABELS: Record<PokeballType, string> = {
  poke: 'Poké Ball',
  great: 'Great Ball',
  ultra: 'Ultra Ball',
  safari: 'Safari Ball',
  heavy: 'Heavy Ball',
  lure: 'Lure Ball',
  fast: 'Fast Ball',
  friend: 'Friend Ball',
  moon: 'Moon Ball',
  love: 'Love Ball',
  level: 'Level Ball',
};
