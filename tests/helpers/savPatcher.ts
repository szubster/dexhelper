import fs from 'node:fs';
import { GEN2_CHECKSUM_MASK, getGen2ChecksumSpec } from '../../src/engine/healthScanner/checkers/gen2Checksum';
import {
  GEN1_CHECKSUM_DATA_END,
  GEN1_CHECKSUM_DATA_START,
  GEN1_CHECKSUM_INITIAL_VALUE,
  GEN1_CHECKSUM_MASK,
  GEN1_CHECKSUM_STORED_OFFSET,
  GEN1_MIN_SAVE_SIZE,
} from '../../src/engine/healthScanner/gen1';
import { INTERNAL_ID_TO_DEX } from '../../src/engine/saveParser/gen1/constants';
import {
  OBEDIENCE_FLAG_BIT,
  RIBBON_ARTIST_BIT,
  RIBBON_BATTLE_CHAMPION_BIT,
  RIBBON_BEAUTY_SHIFT,
  RIBBON_CHAMPION_BIT,
  RIBBON_COOL_SHIFT,
  RIBBON_COUNTRY_BIT,
  RIBBON_CUTE_SHIFT,
  RIBBON_EARTH_BIT,
  RIBBON_EFFORT_BIT,
  RIBBON_NATIONAL_BIT,
  RIBBON_NATIONAL_CHAMPION_BIT,
  RIBBON_RANK_MASK,
  RIBBON_REGIONAL_CHAMPION_BIT,
  RIBBON_SMART_SHIFT,
  RIBBON_TOUGH_SHIFT,
  RIBBON_VICTORY_BIT,
  RIBBON_WINNING_BIT,
  RIBBON_WORLD_BIT,
  RIBBONS_OFFSET_IN_M,
} from '../../src/engine/saveParser/gen3/ribbons/constants';
import type { Gen3Ribbons } from '../../src/engine/saveParser/parsers/common';
import {
  BANK_1_BOX_1_OFFSET,
  BANK_1_BOX_2_OFFSET,
  BANK_1_BOX_3_OFFSET,
  BANK_1_BOX_4_OFFSET,
  BANK_1_BOX_5_OFFSET,
  BANK_1_BOX_6_OFFSET,
  BANK_1_BOX_7_OFFSET,
  BANK_2_BOX_8_OFFSET,
  BANK_2_BOX_9_OFFSET,
  BANK_2_BOX_10_OFFSET,
  BANK_2_BOX_11_OFFSET,
  BANK_2_BOX_12_OFFSET,
  BANK_2_BOX_13_OFFSET,
  BANK_2_BOX_14_OFFSET,
  BOX_DATA_BLOCK_OFFSET,
  BOX_SPECIES_LIST_OFFSET,
  CURRENT_BOX_COUNT_OFFSET,
  CURRENT_BOX_NUM_MASK,
  CURRENT_BOX_NUM_OFFSET_CRYSTAL,
  CURRENT_BOX_NUM_OFFSET_GS,
  CURRENT_BOX_SPECIES_OFFSET,
  GEN2_BOX_SPECIES_LIST_LENGTH,
  GEN2_EMPTY_SLOT,
  GEN2_MAX_BOX_SIZE,
  GEN2_MAX_PARTY_SIZE,
  GEN2_PARTY_POKEMON_BLOCK_SIZE,
  GEN2_PARTY_SPECIES_LIST_LENGTH,
  TRAINER_NAME_OFFSET as GEN2_TRAINER_NAME_OFFSET,
  POKEDEX_OWNED_OFFSET_CRYSTAL,
  POKEDEX_OWNED_OFFSET_GS,
  POKEDEX_SEEN_OFFSET_CRYSTAL,
  POKEDEX_SEEN_OFFSET_GS,
  POKEMON_DATA_BLOCK_SIZE,
  POKEMON_NAME_LENGTH,
  POKEMON_OFFSET_CAUGHT_BYTE_1,
  POKEMON_OFFSET_CAUGHT_BYTE_2,
  POKEMON_OFFSET_CURRENT_HP,
  POKEMON_OFFSET_DVS,
  POKEMON_OFFSET_FRIENDSHIP,
  POKEMON_OFFSET_ITEM,
  POKEMON_OFFSET_LEVEL,
  POKEMON_OFFSET_MOVES,
  POKEMON_OFFSET_POKERUS,
  POKEMON_OFFSET_SPECIES_ID,
  ROAMER_OFFSET_DVS,
  ROAMER_OFFSET_HP,
  ROAMER_OFFSET_LEVEL,
  ROAMER_OFFSET_MAP_GROUP,
  ROAMER_OFFSET_MAP_NUMBER,
  ROAMER_OFFSET_SPECIES,
  ROAMER_STRUCT_SIZE,
  ROAMING_LEGENDARIES_OFFSET_CRYSTAL,
  ROAMING_LEGENDARIES_OFFSET_GS,
  UNOWN_DEX_LENGTH,
  UNOWN_DEX_OFFSET_CRYSTAL,
  UNOWN_DEX_OFFSET_GS,
} from '../../src/engine/saveParser/parsers/gen2Constants';
import {
  GEN1_PARTY_COUNT_OFFSET,
  GEN1_PARTY_DATA_START_OFFSET,
  GEN1_PARTY_MAX_MONS,
  GEN2_PARTY_COUNT_OFFSET_CRYSTAL,
  GEN2_PARTY_COUNT_OFFSET_GS,
  GEN2_PARTY_SPECIES_OFFSET_CRYSTAL,
  GEN2_PARTY_SPECIES_OFFSET_GS,
  isGen2Save,
} from '../../src/engine/saveParser/utils/detection';

// ─── Shared Encoding & Packing Constants ─────────────────────────────────────

const GEN12_TERMINATOR = 0x50;
const GEN12_ENCODE_MAP: Record<string, number> = {
  ' ': 0x7f,
  '(': 0x9a,
  ')': 0x9b,
  ':': 0x9c,
  ';': 0x9d,
  '[': 0x9e,
  ']': 0x9f,
  "'": 0xe0,
  '-': 0xe3,
  '?': 0xe6,
  '!': 0xe7,
  '♂': 0xe8,
  '/': 0xe9,
  ',': 0xea,
  '♀': 0xed,
};

const GEN3_TERMINATOR = 0xff;
const GEN3_ENCODE_MAP: Record<string, number> = {
  ' ': 0x00,
  '!': 0xab,
  '?': 0xac,
  '.': 0xad,
  '-': 0xae,
  '♂': 0xb5,
  '♀': 0xb6,
  ',': 0xb8,
  '*': 0xb9,
  '/': 0xba,
};

// Gen 1 layout constants
const GEN1_TRAINER_NAME_OFFSET = 0x2598;
const GEN1_STRING_LENGTH = 11;
const GEN1_POKEDEX_OWNED_BASE_RB = 0x25a3;
const GEN1_POKEDEX_OWNED_BASE_YELLOW = 0x25a4;
const GEN1_POKEDEX_SEEN_OFFSET_FROM_OWNED = 19;
const GEN1_POKEDEX_PADDING_BYTE_OFFSET = 18;
const GEN1_POKEDEX_PADDING_BIT_MASK = 0x80;
const GEN1_PARTY_HEADER_LENGTH = 7;
const GEN1_PARTY_MON_LENGTH = 44;
const GEN1_MON_OFFSET_MOVES = 8;
const GEN1_MON_OFFSET_DVS = 27;
const GEN1_MON_OFFSET_LEVEL = 33;
const GEN1_EVENT_FLAGS_OFFSET = 0x29e6;
const GEN1_EMPTY_SLOT = 0xff;
const GEN1_BANK2_START = 0x4000;
const GEN1_BANK3_START = 0x6000;
const GEN1_BOX_BANK_DATA_SIZE = 0x1a4c;
const GEN1_BOX_BANK_CHECKSUM_OFFSET = 0x1a4c;
const GEN1_BOX_STRIDE = 0x462;
const GEN1_BOXES_PER_BANK = 6;

const DEX_TO_GEN1_INTERNAL: Record<number, number> = Object.fromEntries(
  Object.entries(INTERNAL_ID_TO_DEX).map(([internalId, dexId]) => [dexId, Number(internalId)]),
);

const GEN2_SRAM_BOX_OFFSETS = [
  BANK_1_BOX_1_OFFSET,
  BANK_1_BOX_2_OFFSET,
  BANK_1_BOX_3_OFFSET,
  BANK_1_BOX_4_OFFSET,
  BANK_1_BOX_5_OFFSET,
  BANK_1_BOX_6_OFFSET,
  BANK_1_BOX_7_OFFSET,
  BANK_2_BOX_8_OFFSET,
  BANK_2_BOX_9_OFFSET,
  BANK_2_BOX_10_OFFSET,
  BANK_2_BOX_11_OFFSET,
  BANK_2_BOX_12_OFFSET,
  BANK_2_BOX_13_OFFSET,
  BANK_2_BOX_14_OFFSET,
];

// Gen 3 layout constants
const GEN3_SIGNATURE = 0x08012025;
const GEN3_SECTION_SIZE = 4096;
const GEN3_SECTION_DATA_SIZE = 3968;
const GEN3_SECTION_ID_OFFSET = 0x0ff4;
const GEN3_SECTION_CHECKSUM_OFFSET = 0x0ff6;
const GEN3_SECTION_SIGNATURE_OFFSET = 0x0ff8;
const GEN3_SECTION_SAVE_INDEX_OFFSET = 0x0ffc;
const GEN3_SAVE_BLOCK_A = 0x0000;
const GEN3_SAVE_BLOCK_B = 0xe000;
const GEN3_NUM_SECTIONS = 14;
const GEN3_GAME_CODE_OFFSET = 0x00ac;
const GEN3_TRAINER_NAME_OFFSET = 0x00;
const GEN3_TRAINER_NAME_LENGTH = 7;

const GEN3_SUBSTRUCTURE_ORDER = [
  'GAEM',
  'GAME',
  'GEAM',
  'GEMA',
  'GMAE',
  'GMEA',
  'AGEM',
  'AGME',
  'AEGM',
  'AEMG',
  'AMGE',
  'AMEG',
  'EGAM',
  'EGMA',
  'EAGM',
  'EAMG',
  'EMGA',
  'EMAG',
  'MGAE',
  'MGEA',
  'MAGE',
  'MAEG',
  'MEGA',
  'MEAG',
] as const;
const GEN3_SUBSTRUCTURE_SIZE = 12;
const GEN3_POKEMON_PV_OFFSET = 0x00;
const GEN3_POKEMON_OT_ID_OFFSET = 0x04;
const GEN3_POKEMON_NICKNAME_OFFSET = 0x08;
const GEN3_POKEMON_NICKNAME_LENGTH = 10;
const GEN3_POKEMON_OT_NAME_OFFSET = 0x14;
const GEN3_POKEMON_OT_NAME_LENGTH = 7;
const GEN3_POKEMON_CHECKSUM_OFFSET = 0x1c;
const GEN3_POKEMON_DATA_OFFSET = 0x20;
const GEN3_PARTY_STRUCT_SIZE = 100;
const GEN3_PC_STRUCT_SIZE = 80;
const GEN3_PARTY_COUNT_OFFSET_RSE = 0x0234;
const GEN3_PARTY_LIST_OFFSET_RSE = 0x0238;
const GEN3_PARTY_COUNT_OFFSET_FRLG = 0x0034;
const GEN3_PARTY_LIST_OFFSET_FRLG = 0x0038;
const GEN3_PARTY_LEVEL_OFFSET = 0x54;
const GEN3_PC_POKEMON_LIST_OFFSET = 0x0004;
const GEN3_PC_BOX_CAPACITY = 30;
const GEN3_PC_SECTION_13_SIZE = 2000;
const GEN3_PC_BUFFER_SIZE = 33744;

// ─── Shared Types ────────────────────────────────────────────────────────────

export type SaveSource = string | Uint8Array;

export interface RawWrite {
  offset: number;
  bytes: readonly number[] | Uint8Array;
}

export interface DVsPatch {
  atk: number;
  def: number;
  spd: number;
  spc: number;
}

export interface PokerusPatch {
  strain: number;
  daysRemaining: number;
}

export interface Gen1PartyMonPatch {
  speciesId: number;
  level?: number;
  moves?: readonly number[];
  dvs?: DVsPatch;
  otName?: string;
  nickname?: string;
}

export interface Gen1SavePatch {
  trainerName?: string;
  party?: readonly Gen1PartyMonPatch[];
  pokedexOwned?: readonly number[];
  pokedexSeen?: readonly number[];
  eventFlags?: readonly { byteOffset: number; bit: number; value: boolean }[];
  rawWrites?: readonly RawWrite[];
}

export interface Gen2MonPatch {
  speciesId?: number;
  level?: number;
  item?: number;
  moves?: readonly number[];
  dvs?: DVsPatch;
  friendship?: number;
  pokerus?: PokerusPatch | null;
  currentHp?: number;
  otName?: string;
  nickname?: string;
  caughtByte1?: number;
  caughtByte2?: number;
}

export interface Gen2RoamerPatch {
  slot: 0 | 1 | 2;
  speciesId: number;
  level: number;
  mapGroup: number;
  mapId: number;
  hp: number;
  dvs?: DVsPatch;
}

export interface Gen2SavePatch {
  isCrystal?: boolean;
  isJapanese?: boolean;
  trainerName?: string;
  party?: readonly (Gen2MonPatch & { speciesId: number })[];
  patchPartySlots?: Readonly<Record<number, Gen2MonPatch>>;
  clearPcBoxes?: boolean;
  pcBoxMons?: readonly { box?: number; mons: readonly (Gen2MonPatch & { speciesId: number })[] }[];
  roamers?: readonly Gen2RoamerPatch[];
  pokedexOwned?: readonly number[];
  pokedexSeen?: readonly number[];
  unownDex?: readonly number[];
  rawWrites?: readonly RawWrite[];
}

export interface Gen3IVsPatch {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  spAtk: number;
  spDef: number;
  isEgg?: boolean;
  abilityBit?: boolean;
}

export interface Gen3PokemonPatch {
  pv?: number;
  otId?: number;
  nickname?: string;
  otName?: string;
  speciesId?: number;
  item?: number;
  moves?: readonly number[];
  evs?: Partial<{ hp: number; atk: number; def: number; spd: number; spatk: number; spdef: number }>;
  pokerus?: PokerusPatch | null;
  ivs?: Gen3IVsPatch;
  ribbons?: Partial<Gen3Ribbons>;
  level?: number;
}

export interface Gen3SavePatch {
  gameVersion?: 'ruby' | 'sapphire' | 'emerald' | 'firered' | 'leafgreen';
  trainerName?: string;
  patchPartySlots?: Readonly<Record<number, Gen3PokemonPatch>>;
  patchPcSlots?: readonly { box: number; slot: number; patch: Gen3PokemonPatch }[];
  sectionWrites?: readonly { sectionId: number; offsetInSection: number; bytes: readonly number[] | Uint8Array }[];
  saveBlock1Writes?: readonly { logicalOffset: number; bytes: readonly number[] | Uint8Array }[];
  saveBlock2Writes?: readonly { logicalOffset: number; bytes: readonly number[] | Uint8Array }[];
  rawWrites?: readonly RawWrite[];
}

// ─── Low-Level Helpers ───────────────────────────────────────────────────────

function cloneSaveSource(source: SaveSource): Uint8Array {
  if (typeof source === 'string') {
    const fileBuf = fs.readFileSync(source);
    return new Uint8Array(fileBuf.buffer.slice(fileBuf.byteOffset, fileBuf.byteOffset + fileBuf.byteLength));
  }
  return new Uint8Array(source);
}

function applyRawWrites(bytes: Uint8Array, writes: readonly RawWrite[]): void {
  for (const write of writes) {
    for (let i = 0; i < write.bytes.length; i++) {
      const value = write.bytes[i];
      if (value !== undefined) {
        bytes[write.offset + i] = value & 0xff;
      }
    }
  }
}

function setBitfieldEntries(bytes: Uint8Array, baseOffset: number, dexIds: readonly number[]): void {
  for (const dexId of dexIds) {
    if (dexId < 1) continue;
    const byteIdx = Math.floor((dexId - 1) / 8);
    const bitIdx = (dexId - 1) % 8;
    const target = baseOffset + byteIdx;
    bytes[target] = (bytes[target] ?? 0) | (1 << bitIdx);
  }
}

export function encodeGen12String(text: string, maxLength: number): Uint8Array {
  const out = new Uint8Array(maxLength).fill(GEN12_TERMINATOR);
  const limit = Math.min(text.length, maxLength - 1);
  for (let i = 0; i < limit; i++) {
    const ch = text[i];
    if (!ch) break;
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      out[i] = 0x80 + (code - 65);
    } else if (code >= 97 && code <= 122) {
      out[i] = 0xa0 + (code - 97);
    } else if (code >= 48 && code <= 57) {
      out[i] = 0xee + (code - 48);
    } else {
      out[i] = GEN12_ENCODE_MAP[ch] ?? 0x7f;
    }
  }
  return out;
}

export function encodeGen3String(text: string, maxLength: number): Uint8Array {
  const out = new Uint8Array(maxLength).fill(GEN3_TERMINATOR);
  const limit = Math.min(text.length, maxLength);
  for (let i = 0; i < limit; i++) {
    const ch = text[i];
    if (!ch) break;
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) {
      out[i] = 0xa1 + (code - 48);
    } else if (code >= 65 && code <= 90) {
      out[i] = 0xbb + (code - 65);
    } else if (code >= 97 && code <= 122) {
      out[i] = 0xd5 + (code - 97);
    } else {
      out[i] = GEN3_ENCODE_MAP[ch] ?? 0x00;
    }
  }
  return out;
}

export function packDVs(dvs: DVsPatch): number {
  return ((dvs.atk & 0x0f) << 12) | ((dvs.def & 0x0f) << 8) | ((dvs.spd & 0x0f) << 4) | (dvs.spc & 0x0f);
}

export function packPokerus(pokerus: PokerusPatch | null): number {
  if (pokerus === null) return 0;
  return ((pokerus.strain & 0x0f) << 4) | (pokerus.daysRemaining & 0x0f);
}

export function packGen3Ribbons(ribbons: Partial<Gen3Ribbons>, existingBitfield = 0): number {
  let bits = existingBitfield >>> 0;
  const setRank = (value: number | undefined, shift: number) => {
    if (value === undefined) return;
    bits = (bits & ~(RIBBON_RANK_MASK << shift)) | ((value & RIBBON_RANK_MASK) << shift);
  };
  const setFlag = (value: boolean | undefined, bit: number) => {
    if (value === undefined) return;
    if (value) {
      bits = (bits | (1 << bit)) >>> 0;
    } else {
      bits = (bits & ~(1 << bit)) >>> 0;
    }
  };

  setRank(ribbons.cool, RIBBON_COOL_SHIFT);
  setRank(ribbons.beauty, RIBBON_BEAUTY_SHIFT);
  setRank(ribbons.cute, RIBBON_CUTE_SHIFT);
  setRank(ribbons.smart, RIBBON_SMART_SHIFT);
  setRank(ribbons.tough, RIBBON_TOUGH_SHIFT);
  setFlag(ribbons.champion, RIBBON_CHAMPION_BIT);
  setFlag(ribbons.winning, RIBBON_WINNING_BIT);
  setFlag(ribbons.victory, RIBBON_VICTORY_BIT);
  setFlag(ribbons.artist, RIBBON_ARTIST_BIT);
  setFlag(ribbons.effort, RIBBON_EFFORT_BIT);
  setFlag(ribbons.battleChampion, RIBBON_BATTLE_CHAMPION_BIT);
  setFlag(ribbons.regionalChampion, RIBBON_REGIONAL_CHAMPION_BIT);
  setFlag(ribbons.nationalChampion, RIBBON_NATIONAL_CHAMPION_BIT);
  setFlag(ribbons.country, RIBBON_COUNTRY_BIT);
  setFlag(ribbons.national, RIBBON_NATIONAL_BIT);
  setFlag(ribbons.earth, RIBBON_EARTH_BIT);
  setFlag(ribbons.world, RIBBON_WORLD_BIT);
  setFlag(ribbons.obedience, OBEDIENCE_FLAG_BIT);

  return bits >>> 0;
}

// ─── Checksum Recalculators (Gen 1–3) ────────────────────────────────────────

function computeGen1ComplementSum(bytes: Uint8Array, start: number, endInclusive: number): number {
  let sum = GEN1_CHECKSUM_INITIAL_VALUE;
  for (let i = start; i <= endInclusive; i++) {
    sum -= bytes[i] ?? 0;
  }
  return sum & GEN1_CHECKSUM_MASK;
}

export function recalculateGen1Checksums(bytes: Uint8Array): void {
  if (bytes.byteLength < GEN1_MIN_SAVE_SIZE) {
    throw new RangeError('Gen 1 save buffer is too small for checksum calculation.');
  }

  bytes[GEN1_CHECKSUM_STORED_OFFSET] = computeGen1ComplementSum(
    bytes,
    GEN1_CHECKSUM_DATA_START,
    GEN1_CHECKSUM_DATA_END,
  );

  for (const bankStart of [GEN1_BANK2_START, GEN1_BANK3_START]) {
    const wholeChecksumOffset = bankStart + GEN1_BOX_BANK_CHECKSUM_OFFSET;
    if (bytes.byteLength <= wholeChecksumOffset + GEN1_BOXES_PER_BANK) continue;

    bytes[wholeChecksumOffset] = computeGen1ComplementSum(bytes, bankStart, bankStart + GEN1_BOX_BANK_DATA_SIZE - 1);
    for (let boxIdx = 0; boxIdx < GEN1_BOXES_PER_BANK; boxIdx++) {
      const boxStart = bankStart + boxIdx * GEN1_BOX_STRIDE;
      bytes[wholeChecksumOffset + 1 + boxIdx] = computeGen1ComplementSum(
        bytes,
        boxStart,
        boxStart + GEN1_BOX_STRIDE - 1,
      );
    }
  }
}

export function recalculateGen2Checksums(
  bytes: Uint8Array,
  options?: { isCrystal?: boolean; isJapanese?: boolean },
): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const isCrystal = options?.isCrystal ?? (isGen2Save(view, true) && !isGen2Save(view, false));
  const isJapanese = options?.isJapanese ?? false;
  const spec = getGen2ChecksumSpec(isCrystal, isJapanese);

  const sumRanges = (ranges: [number, number][]): number => {
    let sum = 0;
    for (const [start, end] of ranges) {
      for (let i = start; i <= end; i++) {
        sum += bytes[i] ?? 0;
      }
    }
    return sum & GEN2_CHECKSUM_MASK;
  };

  if (spec.mainStoredOffset + 2 <= bytes.byteLength) {
    view.setUint16(spec.mainStoredOffset, sumRanges(spec.mainRanges), true);
  }
  if (spec.backupStoredOffset + 2 <= bytes.byteLength) {
    view.setUint16(spec.backupStoredOffset, sumRanges(spec.backupRanges), true);
  }
}

export function calculateGen3SectionChecksum(view: DataView, sectionOffset: number): number {
  let sum = 0;
  for (let i = 0; i < GEN3_SECTION_DATA_SIZE; i += 4) {
    sum = (sum + view.getUint32(sectionOffset + i, true)) >>> 0;
  }
  return ((sum >>> 16) + (sum & 0xffff)) & 0xffff;
}

export function recalculateGen3Checksums(bytes: Uint8Array): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (const bankBase of [GEN3_SAVE_BLOCK_A, GEN3_SAVE_BLOCK_B]) {
    for (let i = 0; i < GEN3_NUM_SECTIONS; i++) {
      const sectionOffset = bankBase + i * GEN3_SECTION_SIZE;
      if (sectionOffset + GEN3_SECTION_SIZE > bytes.byteLength) continue;
      if (view.getUint32(sectionOffset + GEN3_SECTION_SIGNATURE_OFFSET, true) !== GEN3_SIGNATURE) continue;
      const checksum = calculateGen3SectionChecksum(view, sectionOffset);
      view.setUint16(sectionOffset + GEN3_SECTION_CHECKSUM_OFFSET, checksum, true);
    }
  }
}

export function calculateGen3PokemonChecksum(decryptedData: DataView): number {
  let sum = 0;
  for (let i = 0; i < 48; i += 2) {
    sum = (sum + decryptedData.getUint16(i, true)) & 0xffff;
  }
  return sum;
}

// ─── Gen 1 Patcher ───────────────────────────────────────────────────────────

function detectGen1OffsetShift(bytes: Uint8Array): number {
  const rbPaddingValid =
    ((bytes[GEN1_POKEDEX_OWNED_BASE_RB + GEN1_POKEDEX_PADDING_BYTE_OFFSET] ?? 0) & GEN1_POKEDEX_PADDING_BIT_MASK) === 0;
  const yellowPaddingValid =
    ((bytes[GEN1_POKEDEX_OWNED_BASE_YELLOW + GEN1_POKEDEX_PADDING_BYTE_OFFSET] ?? 0) &
      GEN1_POKEDEX_PADDING_BIT_MASK) ===
    0;
  return yellowPaddingValid && !rbPaddingValid ? 1 : 0;
}

export function patchGen1Save(source: SaveSource, patch: Gen1SavePatch): Uint8Array {
  const bytes = cloneSaveSource(source);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offsetShift = detectGen1OffsetShift(bytes);

  if (patch.trainerName !== undefined) {
    bytes.set(encodeGen12String(patch.trainerName, GEN1_STRING_LENGTH), GEN1_TRAINER_NAME_OFFSET);
  }

  if (patch.party !== undefined) {
    const count = Math.min(patch.party.length, GEN1_PARTY_MAX_MONS);
    bytes[GEN1_PARTY_COUNT_OFFSET] = count;
    for (let i = 0; i < GEN1_PARTY_MAX_MONS + 1; i++) {
      bytes[GEN1_PARTY_DATA_START_OFFSET + i] = GEN1_EMPTY_SLOT;
    }
    const partyDataOffset = GEN1_PARTY_DATA_START_OFFSET + offsetShift + GEN1_PARTY_HEADER_LENGTH;
    const partyOtOffset = partyDataOffset + GEN1_PARTY_MAX_MONS * GEN1_PARTY_MON_LENGTH;
    const partyNickOffset = partyOtOffset + GEN1_PARTY_MAX_MONS * GEN1_STRING_LENGTH;

    for (let i = 0; i < count; i++) {
      const mon = patch.party[i];
      if (!mon) continue;
      const internalId = DEX_TO_GEN1_INTERNAL[mon.speciesId];
      if (internalId === undefined) {
        throw new Error(`Unknown Gen 1 species ID: ${mon.speciesId}`);
      }
      bytes[GEN1_PARTY_DATA_START_OFFSET + i] = internalId;
      const monOff = partyDataOffset + i * GEN1_PARTY_MON_LENGTH;
      bytes.fill(0, monOff, monOff + GEN1_PARTY_MON_LENGTH);
      bytes[monOff] = internalId;
      bytes[monOff + GEN1_MON_OFFSET_LEVEL] = mon.level ?? 5;
      if (mon.moves) {
        for (let m = 0; m < Math.min(mon.moves.length, 4); m++) {
          bytes[monOff + GEN1_MON_OFFSET_MOVES + m] = mon.moves[m] ?? 0;
        }
      }
      if (mon.dvs) {
        view.setUint16(monOff + GEN1_MON_OFFSET_DVS, packDVs(mon.dvs), false);
      }
      if (mon.otName !== undefined) {
        bytes.set(encodeGen12String(mon.otName, GEN1_STRING_LENGTH), partyOtOffset + i * GEN1_STRING_LENGTH);
      }
      if (mon.nickname !== undefined) {
        bytes.set(encodeGen12String(mon.nickname, GEN1_STRING_LENGTH), partyNickOffset + i * GEN1_STRING_LENGTH);
      }
    }
    bytes[GEN1_PARTY_DATA_START_OFFSET + count] = GEN1_EMPTY_SLOT;
  }

  const ownedBase = offsetShift === 1 ? GEN1_POKEDEX_OWNED_BASE_YELLOW : GEN1_POKEDEX_OWNED_BASE_RB;
  if (patch.pokedexOwned) {
    setBitfieldEntries(bytes, ownedBase, patch.pokedexOwned);
  }
  if (patch.pokedexSeen) {
    setBitfieldEntries(bytes, ownedBase + GEN1_POKEDEX_SEEN_OFFSET_FROM_OWNED, patch.pokedexSeen);
  }

  if (patch.eventFlags) {
    for (const flag of patch.eventFlags) {
      const target = GEN1_EVENT_FLAGS_OFFSET + offsetShift + flag.byteOffset;
      const current = bytes[target] ?? 0;
      bytes[target] = flag.value ? current | (1 << flag.bit) : current & ~(1 << flag.bit);
    }
  }

  if (patch.rawWrites) {
    applyRawWrites(bytes, patch.rawWrites);
  }

  recalculateGen1Checksums(bytes);
  return bytes;
}

// ─── Gen 2 Patcher ───────────────────────────────────────────────────────────

function writeGen2MonFields(
  bytes: Uint8Array,
  view: DataView,
  monOffset: number,
  mon: Gen2MonPatch,
  isParty: boolean,
): void {
  if (mon.speciesId !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_SPECIES_ID] = mon.speciesId & 0xff;
  }
  if (mon.item !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_ITEM] = mon.item & 0xff;
  }
  if (mon.moves !== undefined) {
    for (let m = 0; m < 4; m++) {
      bytes[monOffset + POKEMON_OFFSET_MOVES + m] = (mon.moves[m] ?? 0) & 0xff;
    }
  }
  if (mon.dvs !== undefined) {
    view.setUint16(monOffset + POKEMON_OFFSET_DVS, packDVs(mon.dvs), false);
  }
  if (mon.friendship !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_FRIENDSHIP] = mon.friendship & 0xff;
  }
  if (mon.pokerus !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_POKERUS] = packPokerus(mon.pokerus);
  }
  if (mon.caughtByte1 !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_CAUGHT_BYTE_1] = mon.caughtByte1 & 0xff;
  }
  if (mon.caughtByte2 !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_CAUGHT_BYTE_2] = mon.caughtByte2 & 0xff;
  }
  if (mon.level !== undefined) {
    bytes[monOffset + POKEMON_OFFSET_LEVEL] = mon.level & 0xff;
  }
  if (isParty && mon.currentHp !== undefined) {
    view.setUint16(monOffset + POKEMON_OFFSET_CURRENT_HP, mon.currentHp, false);
  }
}

function writeGen2PartyNames(
  bytes: Uint8Array,
  partyOtOffset: number,
  partyNickOffset: number,
  slotIndex: number,
  mon: Gen2MonPatch,
  clearMissingNickname: boolean,
): void {
  if (mon.otName !== undefined) {
    bytes.set(encodeGen12String(mon.otName, POKEMON_NAME_LENGTH), partyOtOffset + slotIndex * POKEMON_NAME_LENGTH);
  }
  if (mon.nickname !== undefined) {
    bytes.set(encodeGen12String(mon.nickname, POKEMON_NAME_LENGTH), partyNickOffset + slotIndex * POKEMON_NAME_LENGTH);
  } else if (clearMissingNickname) {
    bytes.fill(
      GEN12_TERMINATOR,
      partyNickOffset + slotIndex * POKEMON_NAME_LENGTH,
      partyNickOffset + (slotIndex + 1) * POKEMON_NAME_LENGTH,
    );
  }
}

export function patchGen2Save(source: SaveSource, patch: Gen2SavePatch): Uint8Array {
  const bytes = cloneSaveSource(source);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const isCrystal = patch.isCrystal ?? (isGen2Save(view, true) && !isGen2Save(view, false));
  const isJapanese = patch.isJapanese ?? false;

  const partyCountOffset = isCrystal ? GEN2_PARTY_COUNT_OFFSET_CRYSTAL : GEN2_PARTY_COUNT_OFFSET_GS;
  const partySpeciesOffset = isCrystal ? GEN2_PARTY_SPECIES_OFFSET_CRYSTAL : GEN2_PARTY_SPECIES_OFFSET_GS;
  const partyDataOffset = partySpeciesOffset + GEN2_PARTY_SPECIES_LIST_LENGTH;
  const partyOtOffset = partyDataOffset + GEN2_MAX_PARTY_SIZE * GEN2_PARTY_POKEMON_BLOCK_SIZE;
  const partyNickOffset = partyOtOffset + GEN2_MAX_PARTY_SIZE * POKEMON_NAME_LENGTH;

  if (patch.trainerName !== undefined) {
    bytes.set(encodeGen12String(patch.trainerName, POKEMON_NAME_LENGTH), GEN2_TRAINER_NAME_OFFSET);
  }

  if (patch.party !== undefined) {
    const count = Math.min(patch.party.length, GEN2_MAX_PARTY_SIZE);
    bytes[partyCountOffset] = count;
    for (let i = 0; i < GEN2_PARTY_SPECIES_LIST_LENGTH; i++) {
      bytes[partySpeciesOffset + i] = GEN2_EMPTY_SLOT;
    }
    for (let i = 0; i < count; i++) {
      const mon = patch.party[i];
      if (!mon) continue;
      bytes[partySpeciesOffset + i] = mon.speciesId & 0xff;
      const monOff = partyDataOffset + i * GEN2_PARTY_POKEMON_BLOCK_SIZE;
      bytes.fill(0, monOff, monOff + GEN2_PARTY_POKEMON_BLOCK_SIZE);
      writeGen2MonFields(bytes, view, monOff, { level: 50, currentHp: 100, ...mon }, true);
      writeGen2PartyNames(bytes, partyOtOffset, partyNickOffset, i, mon, true);
    }
    bytes[partySpeciesOffset + count] = GEN2_EMPTY_SLOT;
  }

  if (patch.patchPartySlots !== undefined) {
    for (const [slotStr, monPatch] of Object.entries(patch.patchPartySlots)) {
      const slotIndex = Number(slotStr);
      if (slotIndex < 0 || slotIndex >= GEN2_MAX_PARTY_SIZE) continue;
      if (monPatch.speciesId !== undefined) {
        bytes[partySpeciesOffset + slotIndex] = monPatch.speciesId & 0xff;
      }
      const monOff = partyDataOffset + slotIndex * GEN2_PARTY_POKEMON_BLOCK_SIZE;
      writeGen2MonFields(bytes, view, monOff, monPatch, true);
      writeGen2PartyNames(bytes, partyOtOffset, partyNickOffset, slotIndex, monPatch, false);
    }
  }

  const currentBoxNumOffset = isCrystal ? CURRENT_BOX_NUM_OFFSET_CRYSTAL : CURRENT_BOX_NUM_OFFSET_GS;
  const currentBoxNum = (bytes[currentBoxNumOffset] ?? 0) & CURRENT_BOX_NUM_MASK;

  if (patch.clearPcBoxes) {
    bytes[CURRENT_BOX_COUNT_OFFSET] = 0;
    bytes[CURRENT_BOX_SPECIES_OFFSET] = GEN2_EMPTY_SLOT;
    for (const boxOffset of GEN2_SRAM_BOX_OFFSETS) {
      bytes[boxOffset] = 0;
      bytes[boxOffset + BOX_SPECIES_LIST_OFFSET] = GEN2_EMPTY_SLOT;
    }
  }

  if (patch.pcBoxMons !== undefined) {
    for (const boxPatch of patch.pcBoxMons) {
      const targetBoxIndex = boxPatch.box !== undefined ? boxPatch.box - 1 : currentBoxNum;
      const mons = boxPatch.mons.slice(0, GEN2_MAX_BOX_SIZE);
      const isCurrentWramBox = targetBoxIndex === currentBoxNum;

      const writeBox = (countOff: number, speciesOff: number, dataOff: number) => {
        const boxOtOffset = dataOff + GEN2_MAX_BOX_SIZE * POKEMON_DATA_BLOCK_SIZE;
        const boxNickOffset = boxOtOffset + GEN2_MAX_BOX_SIZE * POKEMON_NAME_LENGTH;
        bytes[countOff] = mons.length;
        for (let i = 0; i < GEN2_BOX_SPECIES_LIST_LENGTH; i++) {
          bytes[speciesOff + i] = GEN2_EMPTY_SLOT;
        }
        for (let i = 0; i < mons.length; i++) {
          const mon = mons[i];
          if (!mon) continue;
          bytes[speciesOff + i] = mon.speciesId & 0xff;
          const monOff = dataOff + i * POKEMON_DATA_BLOCK_SIZE;
          bytes.fill(0, monOff, monOff + POKEMON_DATA_BLOCK_SIZE);
          writeGen2MonFields(bytes, view, monOff, { level: 30, ...mon }, false);
          writeGen2PartyNames(bytes, boxOtOffset, boxNickOffset, i, mon, true);
        }
        bytes[speciesOff + mons.length] = GEN2_EMPTY_SLOT;
      };

      if (isCurrentWramBox) {
        writeBox(
          CURRENT_BOX_COUNT_OFFSET,
          CURRENT_BOX_SPECIES_OFFSET,
          CURRENT_BOX_SPECIES_OFFSET + GEN2_BOX_SPECIES_LIST_LENGTH,
        );
      }
      const sramOffset = GEN2_SRAM_BOX_OFFSETS[targetBoxIndex];
      if (sramOffset !== undefined) {
        writeBox(sramOffset, sramOffset + BOX_SPECIES_LIST_OFFSET, sramOffset + BOX_DATA_BLOCK_OFFSET);
      }
    }
  }

  if (patch.roamers !== undefined) {
    const roamerBase = isCrystal ? ROAMING_LEGENDARIES_OFFSET_CRYSTAL : ROAMING_LEGENDARIES_OFFSET_GS;
    for (const roamer of patch.roamers) {
      const off = roamerBase + roamer.slot * ROAMER_STRUCT_SIZE;
      bytes[off + ROAMER_OFFSET_SPECIES] = roamer.speciesId & 0xff;
      bytes[off + ROAMER_OFFSET_LEVEL] = roamer.level & 0xff;
      bytes[off + ROAMER_OFFSET_MAP_GROUP] = roamer.mapGroup & 0xff;
      bytes[off + ROAMER_OFFSET_MAP_NUMBER] = roamer.mapId & 0xff;
      bytes[off + ROAMER_OFFSET_HP] = roamer.hp & 0xff;
      if (roamer.dvs) {
        view.setUint16(off + ROAMER_OFFSET_DVS, packDVs(roamer.dvs), false);
      }
    }
  }

  if (patch.pokedexOwned) {
    setBitfieldEntries(bytes, isCrystal ? POKEDEX_OWNED_OFFSET_CRYSTAL : POKEDEX_OWNED_OFFSET_GS, patch.pokedexOwned);
  }
  if (patch.pokedexSeen) {
    setBitfieldEntries(bytes, isCrystal ? POKEDEX_SEEN_OFFSET_CRYSTAL : POKEDEX_SEEN_OFFSET_GS, patch.pokedexSeen);
  }

  if (patch.unownDex !== undefined) {
    const unownBase = isCrystal ? UNOWN_DEX_OFFSET_CRYSTAL : UNOWN_DEX_OFFSET_GS;
    bytes.fill(0, unownBase, unownBase + UNOWN_DEX_LENGTH);
    for (let i = 0; i < Math.min(patch.unownDex.length, UNOWN_DEX_LENGTH); i++) {
      bytes[unownBase + i] = (patch.unownDex[i] ?? 0) & 0xff;
    }
  }

  if (patch.rawWrites) {
    applyRawWrites(bytes, patch.rawWrites);
  }

  recalculateGen2Checksums(bytes, { isCrystal, isJapanese });
  return bytes;
}

// ─── Gen 3 Patcher ───────────────────────────────────────────────────────────

function resolveGen3LatestSectionOffsets(view: DataView): Map<number, number> {
  const best = new Map<number, { saveIndex: number; offset: number }>();

  for (const bankBase of [GEN3_SAVE_BLOCK_A, GEN3_SAVE_BLOCK_B]) {
    let bankSaveIndex = -1;
    const bankSections: { sectionId: number; offset: number }[] = [];

    for (let i = 0; i < GEN3_NUM_SECTIONS; i++) {
      const offset = bankBase + i * GEN3_SECTION_SIZE;
      if (offset + GEN3_SECTION_SIZE > view.byteLength) continue;
      if (view.getUint32(offset + GEN3_SECTION_SIGNATURE_OFFSET, true) !== GEN3_SIGNATURE) continue;

      const sectionId = view.getUint16(offset + GEN3_SECTION_ID_OFFSET, true);
      const saveIndex = view.getUint32(offset + GEN3_SECTION_SAVE_INDEX_OFFSET, true);
      if (bankSaveIndex === -1) bankSaveIndex = saveIndex;
      bankSections.push({ sectionId, offset });
    }

    if (bankSaveIndex === -1) continue;
    for (const entry of bankSections) {
      const existing = best.get(entry.sectionId);
      if (!existing || bankSaveIndex > existing.saveIndex) {
        best.set(entry.sectionId, { saveIndex: bankSaveIndex, offset: entry.offset });
      }
    }
  }

  const resolved = new Map<number, number>();
  for (const [sectionId, info] of best.entries()) {
    resolved.set(sectionId, info.offset);
  }
  return resolved;
}

function detectGen3Version(view: DataView, section0Offset: number): 'ruby' | 'emerald' | 'firered' {
  const code = view.getUint32(section0Offset + GEN3_GAME_CODE_OFFSET, true);
  if (code === 0) return 'ruby';
  if (code === 1) return 'firered';
  return 'emerald';
}

function transformGen3Substructures(
  view: DataView,
  offset: number,
  pv: number,
  otId: number,
  decrypted: DataView,
  mode: 'decrypt' | 'encrypt',
): void {
  const key = (pv ^ otId) >>> 0;
  const permutation = GEN3_SUBSTRUCTURE_ORDER[pv % 24];
  if (!permutation) {
    throw new Error('Invalid Gen 3 PV permutation.');
  }
  for (let i = 0; i < 4; i++) {
    const char = permutation[i];
    if (!char) continue;
    const canonicalIndex = 'GAEM'.indexOf(char);
    const encOff = offset + GEN3_POKEMON_DATA_OFFSET + i * GEN3_SUBSTRUCTURE_SIZE;
    const decOff = canonicalIndex * GEN3_SUBSTRUCTURE_SIZE;
    for (let j = 0; j < 3; j++) {
      if (mode === 'decrypt') {
        decrypted.setUint32(decOff + j * 4, (view.getUint32(encOff + j * 4, true) ^ key) >>> 0, true);
      } else {
        view.setUint32(encOff + j * 4, (decrypted.getUint32(decOff + j * 4, true) ^ key) >>> 0, true);
      }
    }
  }
}

function patchGen3PokemonStruct(
  view: DataView,
  bytes: Uint8Array,
  offset: number,
  patch: Gen3PokemonPatch,
  isParty: boolean,
): void {
  const oldPv = view.getUint32(offset + GEN3_POKEMON_PV_OFFSET, true);
  const oldOtId = view.getUint32(offset + GEN3_POKEMON_OT_ID_OFFSET, true);

  const decrypted = new DataView(new ArrayBuffer(48));
  if (oldPv !== 0 || oldOtId !== 0) {
    transformGen3Substructures(view, offset, oldPv, oldOtId, decrypted, 'decrypt');
  }

  const newPv = (patch.pv ?? (oldPv === 0 && oldOtId === 0 ? 1 : oldPv)) >>> 0;
  const newOtId = (patch.otId ?? oldOtId) >>> 0;
  view.setUint32(offset + GEN3_POKEMON_PV_OFFSET, newPv, true);
  view.setUint32(offset + GEN3_POKEMON_OT_ID_OFFSET, newOtId, true);

  if (patch.nickname !== undefined) {
    bytes.set(encodeGen3String(patch.nickname, GEN3_POKEMON_NICKNAME_LENGTH), offset + GEN3_POKEMON_NICKNAME_OFFSET);
  }
  if (patch.otName !== undefined) {
    bytes.set(encodeGen3String(patch.otName, GEN3_POKEMON_OT_NAME_LENGTH), offset + GEN3_POKEMON_OT_NAME_OFFSET);
  }

  // Canonical GAEM offsets: G=0, A=12, E=24, M=36
  if (patch.speciesId !== undefined) {
    decrypted.setUint16(0, patch.speciesId, true);
  }
  if (patch.item !== undefined) {
    decrypted.setUint16(2, patch.item, true);
  }
  if (patch.moves !== undefined) {
    for (let m = 0; m < 4; m++) {
      decrypted.setUint16(12 + m * 2, patch.moves[m] ?? 0, true);
    }
  }
  if (patch.evs !== undefined) {
    if (patch.evs.hp !== undefined) decrypted.setUint8(24 + 0, patch.evs.hp);
    if (patch.evs.atk !== undefined) decrypted.setUint8(24 + 1, patch.evs.atk);
    if (patch.evs.def !== undefined) decrypted.setUint8(24 + 2, patch.evs.def);
    if (patch.evs.spd !== undefined) decrypted.setUint8(24 + 3, patch.evs.spd);
    if (patch.evs.spatk !== undefined) decrypted.setUint8(24 + 4, patch.evs.spatk);
    if (patch.evs.spdef !== undefined) decrypted.setUint8(24 + 5, patch.evs.spdef);
  }
  if (patch.pokerus !== undefined) {
    decrypted.setUint8(36, packPokerus(patch.pokerus));
  }
  if (patch.ivs !== undefined) {
    const existing = decrypted.getUint32(36 + 4, true);
    const eggBit = patch.ivs.isEgg !== undefined ? (patch.ivs.isEgg ? 1 : 0) : (existing >>> 30) & 1;
    const abilityBit = patch.ivs.abilityBit !== undefined ? (patch.ivs.abilityBit ? 1 : 0) : (existing >>> 31) & 1;
    const packed =
      ((patch.ivs.hp & 0x1f) |
        ((patch.ivs.atk & 0x1f) << 5) |
        ((patch.ivs.def & 0x1f) << 10) |
        ((patch.ivs.spd & 0x1f) << 15) |
        ((patch.ivs.spAtk & 0x1f) << 20) |
        ((patch.ivs.spDef & 0x1f) << 25) |
        (eggBit << 30) |
        (abilityBit << 31)) >>>
      0;
    decrypted.setUint32(36 + 4, packed, true);
  }
  if (patch.ribbons !== undefined) {
    const existingRibbons = decrypted.getUint32(36 + RIBBONS_OFFSET_IN_M, true);
    decrypted.setUint32(36 + RIBBONS_OFFSET_IN_M, packGen3Ribbons(patch.ribbons, existingRibbons), true);
  }

  const checksum = calculateGen3PokemonChecksum(decrypted);
  view.setUint16(offset + GEN3_POKEMON_CHECKSUM_OFFSET, checksum, true);
  transformGen3Substructures(view, offset, newPv, newOtId, decrypted, 'encrypt');

  if (isParty && patch.level !== undefined) {
    view.setUint8(offset + GEN3_PARTY_LEVEL_OFFSET, patch.level & 0xff);
  }
}

export function patchGen3Save(source: SaveSource, patch: Gen3SavePatch): Uint8Array {
  const bytes = cloneSaveSource(source);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sections = resolveGen3LatestSectionOffsets(view);

  const section0 = sections.get(0);
  const section1 = sections.get(1);
  if (section0 === undefined || section1 === undefined) {
    throw new Error('Gen 3 save is missing Section 0 or Section 1.');
  }

  const gameVersion = patch.gameVersion ?? detectGen3Version(view, section0);
  const isFRLG = gameVersion === 'firered' || gameVersion === 'leafgreen';

  if (patch.trainerName !== undefined) {
    bytes.set(encodeGen3String(patch.trainerName, GEN3_TRAINER_NAME_LENGTH), section0 + GEN3_TRAINER_NAME_OFFSET);
  }

  if (patch.patchPartySlots !== undefined) {
    const countOffset = section1 + (isFRLG ? GEN3_PARTY_COUNT_OFFSET_FRLG : GEN3_PARTY_COUNT_OFFSET_RSE);
    const listOffset = section1 + (isFRLG ? GEN3_PARTY_LIST_OFFSET_FRLG : GEN3_PARTY_LIST_OFFSET_RSE);
    let currentCount = isFRLG ? view.getUint8(countOffset) : view.getUint32(countOffset, true);

    for (const [slotStr, monPatch] of Object.entries(patch.patchPartySlots)) {
      const slotIndex = Number(slotStr);
      if (slotIndex < 0 || slotIndex >= 6) continue;
      patchGen3PokemonStruct(view, bytes, listOffset + slotIndex * GEN3_PARTY_STRUCT_SIZE, monPatch, true);
      if (slotIndex + 1 > currentCount) {
        currentCount = slotIndex + 1;
      }
    }

    if (isFRLG) {
      view.setUint8(countOffset, currentCount);
    } else {
      view.setUint32(countOffset, currentCount, true);
    }
  }

  if (patch.patchPcSlots !== undefined && patch.patchPcSlots.length > 0) {
    const pcBuffer = new Uint8Array(GEN3_PC_BUFFER_SIZE);
    let writePos = 0;
    for (let secId = 5; secId <= 13; secId++) {
      const secOff = sections.get(secId);
      if (secOff === undefined) {
        throw new Error(`Gen 3 save is missing PC section ${secId}.`);
      }
      const len = secId === 13 ? GEN3_PC_SECTION_13_SIZE : GEN3_SECTION_DATA_SIZE;
      pcBuffer.set(bytes.subarray(secOff, secOff + len), writePos);
      writePos += len;
    }

    const pcView = new DataView(pcBuffer.buffer, pcBuffer.byteOffset, pcBuffer.byteLength);
    for (const entry of patch.patchPcSlots) {
      const pokemonIndex = (entry.box - 1) * GEN3_PC_BOX_CAPACITY + entry.slot;
      const monOffset = GEN3_PC_POKEMON_LIST_OFFSET + pokemonIndex * GEN3_PC_STRUCT_SIZE;
      patchGen3PokemonStruct(pcView, pcBuffer, monOffset, entry.patch, false);
    }

    let readPos = 0;
    for (let secId = 5; secId <= 13; secId++) {
      const secOff = sections.get(secId);
      if (secOff === undefined) continue;
      const len = secId === 13 ? GEN3_PC_SECTION_13_SIZE : GEN3_SECTION_DATA_SIZE;
      bytes.set(pcBuffer.subarray(readPos, readPos + len), secOff);
      readPos += len;
    }
  }

  if (patch.sectionWrites !== undefined) {
    for (const write of patch.sectionWrites) {
      const secOff = sections.get(write.sectionId);
      if (secOff === undefined) {
        throw new Error(`Gen 3 save is missing section ${write.sectionId}.`);
      }
      for (let i = 0; i < write.bytes.length; i++) {
        const value = write.bytes[i];
        if (value !== undefined) {
          bytes[secOff + write.offsetInSection + i] = value & 0xff;
        }
      }
    }
  }

  if (patch.saveBlock1Writes !== undefined) {
    for (const write of patch.saveBlock1Writes) {
      for (let i = 0; i < write.bytes.length; i++) {
        const value = write.bytes[i];
        if (value === undefined) continue;
        const absLogical = write.logicalOffset + i;
        const secId = 1 + Math.floor(absLogical / GEN3_SECTION_DATA_SIZE);
        const offsetInSec = absLogical % GEN3_SECTION_DATA_SIZE;
        const secOff = sections.get(secId);
        if (secOff === undefined) {
          throw new Error(`Gen 3 save is missing SaveBlock1 section ${secId}.`);
        }
        bytes[secOff + offsetInSec] = value & 0xff;
      }
    }
  }

  if (patch.saveBlock2Writes !== undefined) {
    for (const write of patch.saveBlock2Writes) {
      for (let i = 0; i < write.bytes.length; i++) {
        const value = write.bytes[i];
        if (value === undefined) continue;
        const offsetInSec = write.logicalOffset + i;
        if (offsetInSec < 0 || offsetInSec >= GEN3_SECTION_DATA_SIZE) {
          throw new Error(`SaveBlock2 logical offset 0x${offsetInSec.toString(16)} is out of Section 0 bounds.`);
        }
        bytes[section0 + offsetInSec] = value & 0xff;
      }
    }
  }

  if (patch.rawWrites) {
    applyRawWrites(bytes, patch.rawWrites);
  }

  recalculateGen3Checksums(bytes);
  return bytes;
}
