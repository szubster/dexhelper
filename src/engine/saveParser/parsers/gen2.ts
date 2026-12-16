/**
 * @module gen2Parser
 *
 * Contains logic for parsing Generation 2 (Gold, Silver, Crystal) Game Boy Color save files.
 *
 * ## Architecture Overview
 *
 * Generation 2 maintains a linear memory layout, but with a critical distinction:
 * Memory offsets differ significantly between Gold/Silver and Crystal.
 *
 * 1. **Version Detection & Offset Alignment**:
 *    Because the save file doesn't explicitly declare its version, the parser must
 *    heuristically determine it to apply the correct memory map. Once detected,
 *    a boolean (`isCrystal`) is used to dynamically select the correct offset
 *    variable via ternary operations (e.g., `DAYCARE_SLOT_1_OFFSET_CRYSTAL` vs
 *    `DAYCARE_SLOT_1_OFFSET_GS`).
 *
 * 2. **Length-Prefixed Lists (Inventory)**:
 *    Backpack inventory items (Items, Key Items, Balls) are stored dynamically as
 *    length-prefixed lists. The first byte specifies the total count, followed by
 *    alternating bytes for Item ID and Quantity.
 */
import gen2Landmarks from '../../data/gen2/landmarks.json';
import gen2MapLocations from '../../data/gen2/mapLocations.json';
import { GEN2_VERSION_EXCLUSIVES } from '../../exclusives/gen2Exclusives';
import { extractBugCatchingContestData } from '../gen2/extractors';
import { parseGen2DailyEvents, parseGen2NarrativeFlags, parseGen2RuinsOfAlphPuzzles } from '../utils/gen2EventFlags';
import type { GameVersion, Gen2SaveData, PokemonInstance } from './common';
import { checkShiny, checkShinyGene, decodeGen12String, parseDVs, parsePokerus } from './common';
import { parseGen2PokegearData } from './gen2/phone/parser';
import {
  ACTIVE_DECO_COUNT,
  ACTIVE_DECO_OFFSET_RELATIVE_CRYSTAL,
  ACTIVE_DECO_OFFSET_RELATIVE_GS,
  BALLS_POCKET_OFFSET_CRYSTAL,
  BALLS_POCKET_OFFSET_GS,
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
  BIT_MASK,
  BITS_PER_BYTE,
  BOX_DATA_BLOCK_OFFSET,
  BOX_SPECIES_LIST_OFFSET,
  CAUGHT_LEVEL_MASK,
  CAUGHT_LOC_EVENT,
  CAUGHT_LOC_TRADED,
  CAUGHT_TIME_DAY,
  CAUGHT_TIME_MASK,
  CAUGHT_TIME_MORNING,
  CAUGHT_TIME_NIGHT,
  CAUGHT_TIME_SHIFT,
  CURRENT_BOX_COUNT_OFFSET,
  CURRENT_BOX_NUM_MASK,
  CURRENT_BOX_NUM_OFFSET_CRYSTAL,
  CURRENT_BOX_NUM_OFFSET_GS,
  CURRENT_BOX_SPECIES_OFFSET,
  DAYCARE_EGG_FLAG_MASK,
  DAYCARE_EGG_FLAG_OFFSET_CRYSTAL,
  DAYCARE_EGG_FLAG_OFFSET_GS,
  DAYCARE_SLOT_1_OFFSET_CRYSTAL,
  DAYCARE_SLOT_1_OFFSET_GS,
  DAYCARE_SLOT_2_OFFSET_CRYSTAL,
  DAYCARE_SLOT_2_OFFSET_GS,
  DECIMAL_RADIX,
  EVENT_FLAG_HO_OH_BIT,
  EVENT_FLAG_HO_OH_BYTE,
  EVENT_FLAG_LUGIA_BIT,
  EVENT_FLAG_LUGIA_BYTE,
  EVENT_FLAG_RED_GYARADOS_BIT,
  EVENT_FLAG_RED_GYARADOS_BYTE,
  EVENT_FLAG_SNORLAX_BIT,
  EVENT_FLAG_SNORLAX_BYTE,
  EVENT_FLAG_SUDOWOODO_BIT,
  EVENT_FLAG_SUDOWOODO_BYTE,
  EVENT_FLAGS_LENGTH,
  EVENT_FLAGS_MAX_BITS,
  EVENT_FLAGS_OFFSET_CRYSTAL,
  EVENT_FLAGS_OFFSET_GS,
  GEN2_BOX_SPECIES_LIST_LENGTH,
  GEN2_EGG_CYCLE_STEPS,
  GEN2_EGG_SPECIES_ID,
  GEN2_EMPTY_SLOT,
  GEN2_EMPTY_SLOT_00,
  GEN2_ENTEI_SPECIES_ID,
  GEN2_HOF_MAX_RECORDS,
  GEN2_HOF_POKEMON_COUNT,
  GEN2_HOF_POKEMON_LENGTH,
  GEN2_HOF_POKEMON_NICKNAME_LENGTH,
  GEN2_HOF_POKEMON_OFFSET_LEVEL,
  GEN2_HOF_POKEMON_OFFSET_NICKNAME,
  GEN2_HOF_RECORD_LENGTH,
  GEN2_MAX_BALLS_POCKET,
  GEN2_MAX_BOX_SIZE,
  GEN2_MAX_ITEMS_POCKET,
  GEN2_MAX_KEY_ITEMS_POCKET,
  GEN2_MAX_PARTY_SIZE,
  GEN2_MAX_PC_ITEMS,
  GEN2_MONEY_BYTE_SHIFT_8,
  GEN2_MONEY_BYTE_SHIFT_16,
  GEN2_NPC_TRADE_COUNT,
  GEN2_PARTY_POKEMON_BLOCK_SIZE,
  GEN2_PARTY_SPECIES_LIST_LENGTH,
  GEN2_PKM_DATA_LENGTH,
  GEN2_RAIKOU_SPECIES_ID,
  GEN2_SUICUNE_SPECIES_ID,
  GEN2_TM_BASE_ITEM_ID,
  GEN2_TM_EVENT_FLAGS,
  GEN2_TM_HM_COUNT,
  GEN2_TM_HM_MOVE_MAP,
  HALL_OF_FAME_OFFSET_RELATIVE,
  HALL_OF_FAME_OFFSET_RELATIVE_TO_JOHTO_BADGES,
  ITEM_LIST_OFFSET,
  ITEM_QUANTITY_OFFSET,
  ITEM_RECORD_SIZE,
  ITEMS_POCKET_OFFSET_CRYSTAL,
  ITEMS_POCKET_OFFSET_GS,
  JOHTO_BADGES_OFFSET_CRYSTAL,
  JOHTO_BADGES_OFFSET_GS,
  KANTO_BADGES_OFFSET_CRYSTAL,
  KANTO_BADGES_OFFSET_GS,
  KEY_ITEMS_POCKET_OFFSET_CRYSTAL,
  KEY_ITEMS_POCKET_OFFSET_GS,
  MAP_BANK_OFFSET_CRYSTAL,
  MAP_BANK_OFFSET_GS,
  MAP_ID_OFFSET_CRYSTAL,
  MAP_ID_OFFSET_GS,
  MAX_VALID_SPECIES_ID,
  MOM_SAVING_MONEY_ACTIVE_BIT,
  MOM_SAVING_MONEY_OFFSET_RELATIVE,
  MOMS_MONEY_OFFSET_RELATIVE,
  NPC_TRADE_FLAGS_OFFSET_CRYSTAL,
  NPC_TRADE_FLAGS_OFFSET_GS,
  PC_ITEMS_POCKET_OFFSET_CRYSTAL,
  PC_ITEMS_POCKET_OFFSET_GS,
  POKEDEX_OWNED_OFFSET_CRYSTAL,
  POKEDEX_OWNED_OFFSET_GS,
  POKEDEX_SEEN_OFFSET_CRYSTAL,
  POKEDEX_SEEN_OFFSET_GS,
  POKEMON_DATA_BLOCK_SIZE,
  POKEMON_MOVE_COUNT,
  POKEMON_NAME_LENGTH,
  POKEMON_OFFSET_CAUGHT_BYTE_1,
  POKEMON_OFFSET_CAUGHT_BYTE_2,
  POKEMON_OFFSET_CURRENT_HP,
  POKEMON_OFFSET_DVS,
  POKEMON_OFFSET_FRIENDSHIP,
  POKEMON_OFFSET_ITEM,
  POKEMON_OFFSET_LEVEL,
  POKEMON_OFFSET_MOVES,
  POKEMON_OFFSET_NICKNAME,
  POKEMON_OFFSET_OT_NAME,
  POKEMON_OFFSET_POKERUS,
  POKEMON_OFFSET_SPECIES_ID,
  ROAMER_COUNT,
  ROAMER_GLOBAL_OFFSET_MAP_GROUP,
  ROAMER_GLOBAL_OFFSET_MAP_NUMBER,
  ROAMER_INACTIVE_MAP_GROUP,
  ROAMER_OFFSET_DVS,
  ROAMER_OFFSET_HP,
  ROAMER_OFFSET_LEVEL,
  ROAMER_OFFSET_MAP_GROUP,
  ROAMER_OFFSET_MAP_NUMBER,
  ROAMER_OFFSET_SPECIES,
  ROAMER_STRUCT_SIZE,
  ROAMING_LEGENDARIES_OFFSET_CRYSTAL,
  ROAMING_LEGENDARIES_OFFSET_GS,
  TM_POCKET_OFFSET_CRYSTAL,
  TM_POCKET_OFFSET_GS,
  TRAINER_ID_OFFSET,
  TRAINER_NAME_OFFSET,
  UNLOCKED_DECO_BIT_OFFSET,
  UNLOCKED_DECO_BYTE_OFFSET,
  UNLOCKED_DECO_COUNT,
  UNOWN_DEX_LENGTH,
  UNOWN_DEX_OFFSET_CRYSTAL,
  UNOWN_DEX_OFFSET_GS,
  UNOWN_DV_MASK,
  UNOWN_DV_SHIFT,
  UNOWN_FORM_ASCII_A,
  UNOWN_FORM_ATK_SHIFT,
  UNOWN_FORM_DEF_SHIFT,
  UNOWN_FORM_MOD,
  UNOWN_FORM_SPD_SHIFT,
  UNOWN_FORM_VALID_MAX,
  UNOWN_SPECIES_ID,
} from './gen2Constants';

export * from './gen2Constants';

import {
  GEN2_PARTY_COUNT_OFFSET_CRYSTAL as PARTY_COUNT_OFFSET_CRYSTAL,
  GEN2_PARTY_COUNT_OFFSET_GS as PARTY_COUNT_OFFSET_GS,
  GEN2_PARTY_SPECIES_OFFSET_CRYSTAL as PARTY_SPECIES_OFFSET_CRYSTAL,
  GEN2_PARTY_SPECIES_OFFSET_GS as PARTY_SPECIES_OFFSET_GS,
} from '../utils/detection';

function isValidLandmark(id: string): id is keyof typeof gen2Landmarks {
  return id in gen2Landmarks;
}

function isValidMapGroup(id: string): id is keyof typeof gen2MapLocations {
  return id in gen2MapLocations;
}

function isValidMapId<T extends Record<string, string>>(id: string, dict: T): id is keyof T & string {
  return id in dict;
}

/**
 * Extracts the caught data (time of day, level, and location) from a Generation 2 Pokémon structure.
 * Caught data is only populated in Crystal version; Gold and Silver leave these bytes as 0.
 * Time and level are packed into a single byte via bitwise operations.
 *
 * @param view - The raw save file view.
 * @param offset - The memory offset of the specific Pokémon structure.
 * @returns An object containing the time, level, location ID, and location name, or undefined if missing.
 */
function parseCaughtData(view: DataView, offset: number) {
  const caughtByte1 = view.getUint8(offset + POKEMON_OFFSET_CAUGHT_BYTE_1);
  const caughtByte2 = view.getUint8(offset + POKEMON_OFFSET_CAUGHT_BYTE_2);

  if (caughtByte1 === 0 && caughtByte2 === 0) return undefined;

  const timeBits = (caughtByte1 & CAUGHT_TIME_MASK) >> CAUGHT_TIME_SHIFT;
  const caughtLevel = caughtByte1 & CAUGHT_LEVEL_MASK;
  const location = caughtByte2;

  let time: 'Morning' | 'Day' | 'Night' | 'Unknown' = 'Unknown';
  if (timeBits === CAUGHT_TIME_MORNING) time = 'Morning';
  else if (timeBits === CAUGHT_TIME_DAY) time = 'Day';
  else if (timeBits === CAUGHT_TIME_NIGHT) time = 'Night';

  let locationName: string | undefined;
  if (location === CAUGHT_LOC_EVENT) locationName = 'Event/Gift';
  else if (location === CAUGHT_LOC_TRADED) locationName = 'Special Event/Traded';
  else {
    const locStr = location.toString();
    locationName = isValidLandmark(locStr) ? gen2Landmarks[locStr] : undefined;
  }

  return { time, level: caughtLevel, location, locationName };
}

/**
 * Extracts details for a single Pokémon from a Generation 2 save block.
 *
 * **Memory Structure Differences:**
 * - Party Pokémon use a 48-byte structure, which includes 16 additional bytes at the end for dynamic battle stats (e.g. current HP, max HP, attack, etc.).
 * - PC/Box Pokémon use a smaller 32-byte structure, as these battle stats are recalculated upon withdrawal.
 * - Unlike Gen 1, Daycare Pokémon store their Original Trainer (OT) name immediately adjacent to their data block (at `offset + POKEMON_DATA_BLOCK_SIZE`),
 *   whereas Party and Box instances store OT names in entirely separate string array blocks elsewhere in memory.
 *
 * **Architecture Note:**
 * This function serves as the central extractor for all Gen 2 Pokémon instances. It maps binary flags to structured data, including checking the DVs for shininess (which is deterministic in Gen 2) and parsing Pokerus status. The `isCrystal` flag is critical because Pokémon Crystal introduced location data (bytes 29 and 30) which Gold and Silver left unused.
 *
 * @param view - The raw save file view.
 * @param offset - The memory offset for the start of the Pokémon's data block.
 * @param isCrystal - Whether the save file is from Pokémon Crystal. Crystal uniquely utilizes bytes 29 and 30 for caught time/level/location data.
 * @param storageLocation - A string indicating where the Pokémon is stored (e.g., 'Party', 'Box 1', 'Daycare').
 * @param slot - The 1-indexed slot the Pokémon occupies in its storage container.
 * @returns A fully constructed PokemonInstance object, or undefined if the species ID is invalid.
 *
 * @example
 * const pokemon = parseGen2PokemonInstance(view, 0x288A, true, 'Party', 1);
 */
function parseGen2PokemonInstance(
  view: DataView,
  offset: number,
  isCrystal: boolean,
  storageLocation: string,
  slot?: number,
  nameOffsets?: { otNameOffset: number; nicknameOffset: number },
): PokemonInstance | undefined {
  let speciesId: number;
  let item: number;
  let moves: number[];
  let rawDVs: number;
  let friendship: number;
  let rawPokerus: number;
  let level: number;
  let currentHp: number | undefined;
  let otName: string | undefined;
  let nickname: string | undefined;

  try {
    speciesId = view.getUint8(offset + POKEMON_OFFSET_SPECIES_ID);
    if (!speciesId || (speciesId > MAX_VALID_SPECIES_ID && speciesId !== GEN2_EGG_SPECIES_ID)) return undefined;

    item = view.getUint8(offset + POKEMON_OFFSET_ITEM);
    moves = [];
    for (let i = 0; i < POKEMON_MOVE_COUNT; i++) {
      const m = view.getUint8(offset + POKEMON_OFFSET_MOVES + i);
      if (m > 0) moves.push(m);
    }
    rawDVs = view.getUint16(offset + POKEMON_OFFSET_DVS, false);
    friendship = view.getUint8(offset + POKEMON_OFFSET_FRIENDSHIP);
    rawPokerus = view.getUint8(offset + POKEMON_OFFSET_POKERUS);
    level = view.getUint8(offset + POKEMON_OFFSET_LEVEL);

    currentHp = storageLocation === 'Party' ? view.getUint16(offset + POKEMON_OFFSET_CURRENT_HP, false) : undefined;
    // OT names and nicknames in daycare sit immediately after the 32-byte data block,
    // while party OT names and nicknames live in separate trailing arrays.
    if (storageLocation === 'Daycare') {
      otName = decodeGen12String(view, offset + POKEMON_OFFSET_OT_NAME, POKEMON_NAME_LENGTH);
      nickname = decodeGen12String(view, offset + POKEMON_OFFSET_NICKNAME, POKEMON_NAME_LENGTH);
    } else if (nameOffsets) {
      const decodedOt = decodeGen12String(view, nameOffsets.otNameOffset, POKEMON_NAME_LENGTH);
      const decodedNick = decodeGen12String(view, nameOffsets.nicknameOffset, POKEMON_NAME_LENGTH);
      otName = decodedOt.length > 0 ? decodedOt : undefined;
      nickname = decodedNick.length > 0 ? decodedNick : undefined;
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  const dvs = parseDVs(rawDVs);
  const isShiny = checkShiny(dvs);
  const isShinyCarrier = checkShinyGene(dvs);
  const pokerus = parsePokerus(rawPokerus);

  const eggSteps = speciesId === GEN2_EGG_SPECIES_ID ? friendship * GEN2_EGG_CYCLE_STEPS : undefined;
  const caughtData = isCrystal ? parseCaughtData(view, offset) : undefined;

  let unownForm: string | undefined;
  if (speciesId === UNOWN_SPECIES_ID) {
    const atkBits = (dvs.atk >> UNOWN_DV_SHIFT) & UNOWN_DV_MASK;
    const defBits = (dvs.def >> UNOWN_DV_SHIFT) & UNOWN_DV_MASK;
    const spdBits = (dvs.spd >> UNOWN_DV_SHIFT) & UNOWN_DV_MASK;
    const spcBits = (dvs.spc >> UNOWN_DV_SHIFT) & UNOWN_DV_MASK;
    const value =
      (atkBits << UNOWN_FORM_ATK_SHIFT) |
      (defBits << UNOWN_FORM_DEF_SHIFT) |
      (spdBits << UNOWN_FORM_SPD_SHIFT) |
      spcBits;
    const modValue = value % UNOWN_FORM_MOD;
    unownForm = modValue < UNOWN_FORM_VALID_MAX ? String.fromCharCode(UNOWN_FORM_ASCII_A + modValue) : 'A';
  }

  return {
    speciesId,
    currentHp,
    level,
    isShiny,
    isShinyCarrier,
    item,
    moves,
    eggSteps,
    friendship,
    pokerus,
    caughtData,
    dvs,
    otName,
    nickname,
    storageLocation,
    slot,
    unownForm,
    hash: `${speciesId}-${level}-${nickname || otName}-${dvs.hp}-${dvs.atk}-${dvs.def}-${dvs.spd}-${dvs.spc}`,
  };
}

/**
 * Attempts to heuristically determine whether a Generation 2 save is Gold or Silver.
 * This is done by checking the player's Pokédex (owned and seen) against known
 * version-exclusive Pokémon.
 *
 * @param owned - A set of Pokémon Pokédex IDs the player has caught.
 * @param seen - A set of Pokémon Pokédex IDs the player has seen.
 * @returns 'gold', 'silver', or 'unknown'.
 */
function detectGen2GameVersion(owned: Set<number>, seen: Set<number>): GameVersion {
  const goldExclusives = GEN2_VERSION_EXCLUSIVES['gold'] || [];
  const silverExclusives = GEN2_VERSION_EXCLUSIVES['silver'] || [];

  let goldScore = 0;
  let silverScore = 0;

  for (const id of goldExclusives) {
    if (owned.has(id)) silverScore += 2;
    else if (seen.has(id)) silverScore += 1;
  }
  for (const id of silverExclusives) {
    if (owned.has(id)) goldScore += 2;
    else if (seen.has(id)) goldScore += 1;
  }

  if (goldScore > silverScore) return 'gold';
  if (silverScore > goldScore) return 'silver';

  return 'unknown';
}

/**
 * Performs a structural check to verify if the save file is a valid Generation 2 save.
 *
 * **Why check both offsets?**
 * Gen 2 memory blocks shifted significantly between Gold/Silver and Crystal. The active Party block
 * starts at `0x288A` in G/S and `0x2865` in Crystal.
 * If the main save checksum is corrupt, we fallback to parsing these exact offsets.
 * We dynamically check the `countOffset` based on the `crystal` flag, ensuring the party count
 * is valid (<= 6), correctly terminated with `0xFF`, and contains valid internal Pokémon IDs.
 *
 * @param view - The raw save file view.
 * @param crystal - Whether to test offsets specific to Pokémon Crystal.
 * @returns True if the structure looks like a valid Gen 2 save for the specified game type.
 */

/**
 * Extracts all relevant game data (party, PC boxes, inventory, Pokédex, etc.) from a Gen 2 save.
 *
 * Unlike Gen 1 where offsets are mostly static (with minor shifts in Yellow), Gen 2 memory offsets
 * differ significantly between Gold/Silver and Crystal due to engine additions (like the Battle Tower)
 * shifting data blocks down in memory.
 *
 * This function dynamically determines the correct memory map by probing both potential party offset
 * locations (0x288a for GS, 0x2865 for Crystal). Since party sizes are strictly bounded between 1-6,
 * reading a valid count at one offset and an invalid value at the other reliably identifies the version.
 *
 * @param view - The raw save file DataView.
 * @param forceCrystal - An optional boolean flag to override dynamic detection and force the parser to use Crystal memory offsets. Useful for uninitialized early-game saves.
 * @returns The fully parsed and structured SaveData object.
 */

/**
 * Parses the player's seen and caught Pokédex data.
 *
 * **Bitfield Layout:**
 * The Gen 2 Pokédex status is stored as contiguous 32-byte blocks (one for `owned`, one for `seen`).
 * Since 32 bytes * 8 bits = 256 possible bits, this perfectly fits the 251 Pokémon in Generation 2.
 * The bits are 1-indexed (Bulbasaur is bit 0 of byte 0, Chikorita is bit 7 of byte 18, etc.).
 *
 * @param view - The raw save file DataView.
 * @param offsets - The dynamically resolved start offsets for the `owned` and `seen` blocks.
 * @returns An object containing Sets of the `owned` and `seen` Pokémon IDs.
 */
function parseGen2Pokedex(view: DataView, offsets: { owned: number; seen: number }) {
  const owned = new Set<number>();
  const seen = new Set<number>();

  try {
    for (let dexId = 1; dexId <= MAX_VALID_SPECIES_ID; dexId++) {
      const byteIdx = Math.floor((dexId - 1) / BITS_PER_BYTE);
      const bitIdx = (dexId - 1) % BITS_PER_BYTE;

      const oByte = view.getUint8(offsets.owned + byteIdx);
      const sByte = view.getUint8(offsets.seen + byteIdx);

      if ((oByte & (1 << bitIdx)) !== 0) {
        owned.add(dexId);
      }
      if ((sByte & (1 << bitIdx)) !== 0) {
        seen.add(dexId);
      }
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  return { owned, seen };
}

/**
 * Parses the player's active party from a Generation 2 save.
 *
 * **Memory Layout:**
 * - The party block begins with a 1-byte count of the current party size (max 6).
 * - This is immediately followed by a 7-byte array containing the species IDs of the party members (terminated by `0xFF`).
 * - Following the species array is the sequential block of 48-byte Pokémon data instances (`offset + GEN2_PARTY_SPECIES_LIST_LENGTH`).
 *
 * @param view - The raw save file DataView.
 * @param offsets - Dynamic offsets containing the start address for `partyCount` and `partySpecies`.
 * @param isCrystal - True if the save file is Pokémon Crystal.
 * @returns An object containing the simple species ID list and the array of fully constructed `PokemonInstance`s.
 */
export function* iterateGen2Party(
  view: DataView,
  offsets: { partyCount: number; partySpecies: number },
  isCrystal: boolean,
) {
  const partyCount = Math.min(view.getUint8(offsets.partyCount), GEN2_MAX_PARTY_SIZE);
  const partyDataOffset = offsets.partySpecies + GEN2_PARTY_SPECIES_LIST_LENGTH; // After species list
  const partyOtOffset = partyDataOffset + GEN2_MAX_PARTY_SIZE * GEN2_PARTY_POKEMON_BLOCK_SIZE;
  const partyNicknameOffset = partyOtOffset + GEN2_MAX_PARTY_SIZE * POKEMON_NAME_LENGTH;

  for (let i = 0; i < partyCount; i++) {
    const speciesId = view.getUint8(offsets.partySpecies + i);
    const offset = partyDataOffset + i * GEN2_PARTY_POKEMON_BLOCK_SIZE;
    const partyDetails = parseGen2PokemonInstance(view, offset, isCrystal, 'Party', i + 1, {
      otNameOffset: partyOtOffset + i * POKEMON_NAME_LENGTH,
      nicknameOffset: partyNicknameOffset + i * POKEMON_NAME_LENGTH,
    });
    if (partyDetails) {
      yield { partyDetails, speciesId };
    }
  }
}

/**
 * Parses all 14 PC Storage Boxes in a Generation 2 save.
 *
 * **WRAM vs SRAM Architecture:**
 * Like Gen 1, only the "currently active" box resides in the main active memory block (WRAM).
 * The remaining 13 inactive boxes are scattered across two inactive SRAM banks.
 * - **Bank 1:** Contains 7 boxes at offsets `0x4000` through `0x59D4`.
 * - **Bank 2:** Contains 7 boxes at offsets `0x6000` through `0x79D4`.
 * This function first processes the WRAM snapshot, then loops through the 14 SRAM
 * offsets to extract the remaining stored Pokémon.
 *
 * @param view - The raw save file DataView.
 * @param offsets - The dynamically resolved start offsets for the active WRAM box.
 * @param isCrystal - True if the save is Crystal.
 * @returns The simple list of species IDs (`pc`) and the detailed instances (`pcDetails`).
 */
export function* iterateGen2PCBoxes(
  view: DataView,
  offsets: { currentBoxNum: number; currentBoxCount: number; currentBoxSpecies: number },
  isCrystal: boolean,
) {
  const currentBoxNum = view.getUint8(offsets.currentBoxNum) & CURRENT_BOX_NUM_MASK;
  const currentBoxCount = view.getUint8(offsets.currentBoxCount);
  const currentBoxDataOffset = offsets.currentBoxSpecies + GEN2_BOX_SPECIES_LIST_LENGTH; // After species list
  const currentBoxOtOffset = currentBoxDataOffset + GEN2_MAX_BOX_SIZE * POKEMON_DATA_BLOCK_SIZE;
  const currentBoxNicknameOffset = currentBoxOtOffset + GEN2_MAX_BOX_SIZE * POKEMON_NAME_LENGTH;
  const hasValidCurrentBox = currentBoxCount <= GEN2_MAX_BOX_SIZE;

  if (hasValidCurrentBox) {
    for (let i = 0; i < currentBoxCount; i++) {
      const speciesId = view.getUint8(offsets.currentBoxSpecies + i);
      const offset = currentBoxDataOffset + i * POKEMON_DATA_BLOCK_SIZE;
      const pcDetails = parseGen2PokemonInstance(view, offset, isCrystal, `Box ${currentBoxNum + 1}`, i + 1, {
        otNameOffset: currentBoxOtOffset + i * POKEMON_NAME_LENGTH,
        nicknameOffset: currentBoxNicknameOffset + i * POKEMON_NAME_LENGTH,
      });
      if (pcDetails) {
        yield { pcDetails, speciesId };
      }
    }
  }

  const boxOffsets = [
    BANK_1_BOX_1_OFFSET,
    BANK_1_BOX_2_OFFSET,
    BANK_1_BOX_3_OFFSET,
    BANK_1_BOX_4_OFFSET,
    BANK_1_BOX_5_OFFSET,
    BANK_1_BOX_6_OFFSET,
    BANK_1_BOX_7_OFFSET, // Bank 1
    BANK_2_BOX_8_OFFSET,
    BANK_2_BOX_9_OFFSET,
    BANK_2_BOX_10_OFFSET,
    BANK_2_BOX_11_OFFSET,
    BANK_2_BOX_12_OFFSET,
    BANK_2_BOX_13_OFFSET,
    BANK_2_BOX_14_OFFSET, // Bank 2
  ];

  for (const [i, offset] of boxOffsets.entries()) {
    if (hasValidCurrentBox && i === currentBoxNum) continue;
    const count = view.getUint8(offset);
    if (count > GEN2_MAX_BOX_SIZE) continue;
    const boxDataOffset = offset + BOX_DATA_BLOCK_OFFSET;
    const boxOtOffset = boxDataOffset + GEN2_MAX_BOX_SIZE * POKEMON_DATA_BLOCK_SIZE;
    const boxNicknameOffset = boxOtOffset + GEN2_MAX_BOX_SIZE * POKEMON_NAME_LENGTH;
    for (let j = 0; j < count; j++) {
      const speciesId = view.getUint8(offset + BOX_SPECIES_LIST_OFFSET + j);
      const pOff = boxDataOffset + j * POKEMON_DATA_BLOCK_SIZE;
      const pcDetails = parseGen2PokemonInstance(view, pOff, isCrystal, `Box ${i + 1}`, j + 1, {
        otNameOffset: boxOtOffset + j * POKEMON_NAME_LENGTH,
        nicknameOffset: boxNicknameOffset + j * POKEMON_NAME_LENGTH,
      });
      if (pcDetails) {
        yield { pcDetails, speciesId };
      }
    }
  }
}

/**
 * Parses the Pokémon stored in the Daycare, along with Egg availability.
 *
 * **Version Differences:**
 * The Daycare offsets shift by 36 bytes (`0x24`) between G/S and Crystal.
 * The Daycare stores up to 2 Pokémon (hence `daycare1Offset` and `daycare2Offset`),
 * separated by 57 bytes in memory. A boolean flag immediately before `daycare1Offset`
 * indicates if an Egg is waiting to be picked up.
 *
 * @param view - The raw save file DataView.
 * @param isCrystal - True if the save is Crystal.
 * @returns The Daycare Pokémon instances and a boolean indicating if an egg is ready.
 */
export function* iterateGen2Daycare(view: DataView, isCrystal: boolean) {
  const daycare1Offset = isCrystal ? DAYCARE_SLOT_1_OFFSET_CRYSTAL : DAYCARE_SLOT_1_OFFSET_GS;
  const daycare2Offset = isCrystal ? DAYCARE_SLOT_2_OFFSET_CRYSTAL : DAYCARE_SLOT_2_OFFSET_GS;

  const offsets = [daycare1Offset, daycare2Offset];
  for (let i = 0; i < offsets.length; i++) {
    const offset = offsets[i];
    if (offset === undefined) continue;
    const speciesId = view.getUint8(offset);
    if (speciesId !== 0 && speciesId !== GEN2_EMPTY_SLOT) {
      const p = parseGen2PokemonInstance(view, offset, isCrystal, 'Daycare', i + 1);
      if (p) {
        yield p;
      }
    }
  }
}

/**
 * Parses the player's Backpack inventory across all 4 pockets.
 *
 * **Structure Types:**
 * - **TM/HM Pocket:** This is a fixed-length array of 57 bytes (1 for each TM 01-50 + 7 HMs).
 *   The offset index directly corresponds to the TM number; the value is the quantity.
 * - **Items, Key Items, Balls:** These are dynamic, length-prefixed lists.
 *   The first byte specifies the total number of items in the pocket.
 *   The subsequent bytes alternate between Item ID and Quantity.
 *
 * @param view - The raw save file DataView.
 * @param isCrystal - True if the save is Crystal (shifts all pocket offsets).
 * @returns A unified array of item IDs and quantities across all pockets.
 */
function parseInventory(view: DataView, isCrystal: boolean) {
  const inventory: { id: number; quantity: number }[] = [];

  const tmPocket = isCrystal ? TM_POCKET_OFFSET_CRYSTAL : TM_POCKET_OFFSET_GS;
  const itemsPocket = isCrystal ? ITEMS_POCKET_OFFSET_CRYSTAL : ITEMS_POCKET_OFFSET_GS;
  const keyItemsPocket = isCrystal ? KEY_ITEMS_POCKET_OFFSET_CRYSTAL : KEY_ITEMS_POCKET_OFFSET_GS;
  const ballsPocket = isCrystal ? BALLS_POCKET_OFFSET_CRYSTAL : BALLS_POCKET_OFFSET_GS;

  try {
    // TM/HMs
    for (let i = 0; i < GEN2_TM_HM_COUNT; i++) {
      const qty = view.getUint8(tmPocket + i);
      if (qty > 0) {
        const itemId = GEN2_TM_BASE_ITEM_ID + i;
        inventory.push({ id: itemId, quantity: qty });
      }
    }

    // Items
    const itemsCount = view.getUint8(itemsPocket);
    if (itemsCount > 0 && itemsCount <= GEN2_MAX_ITEMS_POCKET) {
      for (let i = 0; i < itemsCount; i++) {
        const offset = itemsPocket + ITEM_LIST_OFFSET + i * ITEM_RECORD_SIZE;
        const id = view.getUint8(offset);
        const quantity = view.getUint8(offset + ITEM_QUANTITY_OFFSET);
        inventory.push({ id, quantity });
      }
    }

    // Key Items
    const keyItemsCount = view.getUint8(keyItemsPocket);
    if (keyItemsCount > 0 && keyItemsCount <= GEN2_MAX_KEY_ITEMS_POCKET) {
      for (let i = 0; i < keyItemsCount; i++) {
        const offset = keyItemsPocket + 1 + i;
        const id = view.getUint8(offset);
        inventory.push({ id, quantity: 1 });
      }
    }

    // Balls
    const ballsCount = view.getUint8(ballsPocket);
    if (ballsCount > 0 && ballsCount <= GEN2_MAX_BALLS_POCKET) {
      for (let i = 0; i < ballsCount; i++) {
        const offset = ballsPocket + ITEM_LIST_OFFSET + i * ITEM_RECORD_SIZE;
        const id = view.getUint8(offset);
        const quantity = view.getUint8(offset + ITEM_QUANTITY_OFFSET);
        inventory.push({ id, quantity });
      }
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  return inventory;
}

/**
 * Parses the current map locations of the legendary beasts (Raikou, Entei, Suicune).
 *
 * Each roaming legendary uses a 7-byte structure containing its species ID, level,
 * and current map coordinates (map group + map ID).
 *
 * @param view - The raw save file DataView.
 * @param isCrystal - True if the save is Crystal.
 * @returns An object detailing each roaming beast's location and the global roaming map tracking variables.
 */
function parseGen2HallOfFameRecords(
  view: DataView,
  hallOfFameOffset: number,
  hallOfFameCount: number,
  trainerName: string,
) {
  const records: {
    playerName: string;
    pokemon: { speciesId: number; level: number; nickname: string }[];
  }[] = [];

  const maxRecords = Math.min(hallOfFameCount, GEN2_HOF_MAX_RECORDS);

  try {
    for (let recordIndex = 0; recordIndex < maxRecords; recordIndex++) {
      const pokemon: { speciesId: number; level: number; nickname: string }[] = [];

      for (let pokemonIndex = 0; pokemonIndex < GEN2_HOF_POKEMON_COUNT; pokemonIndex++) {
        // Skip WinCount byte (1 byte)
        const offset =
          hallOfFameOffset + recordIndex * GEN2_HOF_RECORD_LENGTH + 1 + pokemonIndex * GEN2_HOF_POKEMON_LENGTH;
        const speciesId = view.getUint8(offset);

        // 0x00 or 0xFF usually means empty slot or terminator
        if (speciesId === GEN2_EMPTY_SLOT_00 || speciesId === GEN2_EMPTY_SLOT) {
          continue;
        }

        const level = view.getUint8(offset + GEN2_HOF_POKEMON_OFFSET_LEVEL);
        const nickname = decodeGen12String(
          view,
          offset + GEN2_HOF_POKEMON_OFFSET_NICKNAME,
          GEN2_HOF_POKEMON_NICKNAME_LENGTH,
        );

        pokemon.push({ speciesId, level, nickname });
      }

      records.push({
        playerName: trainerName,
        pokemon,
      });
    }
  } catch (e) {
    if (e instanceof RangeError) {
      return records;
    }
    throw e;
  }

  return records;
}

function parseRoamingLegendaries(view: DataView, isCrystal: boolean) {
  const legendaries: {
    speciesId: number;
    level: number;
    mapGroup: number;
    mapId: number;
    isActive: boolean;
    hp: number;
    ivs: { hp: number; atk: number; def: number; spd: number; spAtk: number; spDef: number };
  }[] = [];
  const roamingOffset = isCrystal ? ROAMING_LEGENDARIES_OFFSET_CRYSTAL : ROAMING_LEGENDARIES_OFFSET_GS;
  let curMapGroup: number | undefined;
  let curMapNumber: number | undefined;

  try {
    for (let i = 0; i < ROAMER_COUNT; i++) {
      const structOffset = roamingOffset + i * ROAMER_STRUCT_SIZE;
      const speciesId = view.getUint8(structOffset + ROAMER_OFFSET_SPECIES);
      if (
        speciesId === GEN2_RAIKOU_SPECIES_ID ||
        speciesId === GEN2_ENTEI_SPECIES_ID ||
        speciesId === GEN2_SUICUNE_SPECIES_ID
      ) {
        const mapGroup = view.getUint8(structOffset + ROAMER_OFFSET_MAP_GROUP);
        const rawDvs = parseDVs(view.getUint16(structOffset + ROAMER_OFFSET_DVS, false));
        const hp = view.getUint8(structOffset + ROAMER_OFFSET_HP);
        legendaries.push({
          speciesId,
          level: view.getUint8(structOffset + ROAMER_OFFSET_LEVEL),
          mapGroup,
          mapId: view.getUint8(structOffset + ROAMER_OFFSET_MAP_NUMBER),
          isActive: mapGroup !== ROAMER_INACTIVE_MAP_GROUP && hp > 0,
          hp,
          ivs: {
            hp: rawDvs.hp,
            atk: rawDvs.atk,
            def: rawDvs.def,
            spd: rawDvs.spd,
            spAtk: rawDvs.spc,
            spDef: rawDvs.spc,
          },
        });
      }
    }

    curMapNumber = view.getUint8(roamingOffset + ROAMER_GLOBAL_OFFSET_MAP_NUMBER);
    curMapGroup = view.getUint8(roamingOffset + ROAMER_GLOBAL_OFFSET_MAP_GROUP);
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  return { legendaries, curMapGroup, curMapNumber };
}

/**
 * Orchestrates the full extraction of a Generation 2 (Gold/Silver/Crystal) save file.
 *
 * **Extraction Flow & Memory Architecture:**
 * 1. **Version Verification:** Gen 2 memory offsets differ significantly between Gold/Silver and Crystal
 *    (e.g. Party data is at `0x288A` in G/S but shifted to `0x2865` in Crystal). It checks the party counts
 *    at both offsets to verify if it's Crystal vs Gold/Silver.
 * 2. **Offset Alignment:** Assigns the correct base memory offsets (`offsets` dictionary) based on the detected version.
 * 3. **Data Extraction:** Extracts Pokédex, Party, PC Boxes, Daycare, Inventory, and event flags (badges).
 * 4. **Badge Merging:** Merges Kanto and Johto badges.
 *
 * @param view - The raw binary save file wrapper, mapped to the Gen 2 double-bank payload.
 * @param forceCrystal - Forces the parser to use `_CRYSTAL` memory offsets, overriding the heuristic `PARTY_COUNT` detection check.
 * @returns The extracted save state mapped to the universal `SaveData` schema.
 */
export function parseGen2(view: DataView, forceCrystal = false): Gen2SaveData {
  let isCrystal = forceCrystal;
  if (!isCrystal) {
    const gsPartyCount = view.getUint8(PARTY_COUNT_OFFSET_GS);
    const cPartyCount = view.getUint8(PARTY_COUNT_OFFSET_CRYSTAL);
    if (cPartyCount <= GEN2_MAX_PARTY_SIZE && cPartyCount > 0 && gsPartyCount > GEN2_MAX_PARTY_SIZE) {
      isCrystal = true;
    }
  }

  const offsets = isCrystal
    ? {
        owned: POKEDEX_OWNED_OFFSET_CRYSTAL,
        seen: POKEDEX_SEEN_OFFSET_CRYSTAL,
        partyCount: PARTY_COUNT_OFFSET_CRYSTAL,
        partySpecies: PARTY_SPECIES_OFFSET_CRYSTAL,
        currentBoxNum: CURRENT_BOX_NUM_OFFSET_CRYSTAL,
        currentBoxCount: CURRENT_BOX_COUNT_OFFSET,
        currentBoxSpecies: CURRENT_BOX_SPECIES_OFFSET,
      }
    : {
        owned: POKEDEX_OWNED_OFFSET_GS,
        seen: POKEDEX_SEEN_OFFSET_GS,
        partyCount: PARTY_COUNT_OFFSET_GS,
        partySpecies: PARTY_SPECIES_OFFSET_GS,
        currentBoxNum: CURRENT_BOX_NUM_OFFSET_GS,
        currentBoxCount: CURRENT_BOX_COUNT_OFFSET,
        currentBoxSpecies: CURRENT_BOX_SPECIES_OFFSET,
      };

  const { owned, seen } = parseGen2Pokedex(view, offsets);

  const party: number[] = [];
  const partyDetails: PokemonInstance[] = [];
  for (const { partyDetails: details, speciesId } of iterateGen2Party(view, offsets, isCrystal)) {
    if (speciesId > 0 && speciesId <= MAX_VALID_SPECIES_ID) party.push(speciesId);
    partyDetails.push(details);
  }

  const pc: number[] = [];
  const pcDetails: PokemonInstance[] = [];
  for (const { pcDetails: details, speciesId } of iterateGen2PCBoxes(view, offsets, isCrystal)) {
    if (speciesId > 0 && (speciesId <= MAX_VALID_SPECIES_ID || speciesId === GEN2_EGG_SPECIES_ID)) pc.push(speciesId);
    pcDetails.push(details);
  }

  const johtoBadgesOffset = isCrystal ? JOHTO_BADGES_OFFSET_CRYSTAL : JOHTO_BADGES_OFFSET_GS;
  const kantoBadgesOffset = isCrystal ? KANTO_BADGES_OFFSET_CRYSTAL : KANTO_BADGES_OFFSET_GS;

  const daycare: PokemonInstance[] = [];
  for (const p of iterateGen2Daycare(view, isCrystal)) {
    daycare.push(p);
    pcDetails.push(p);
  }
  const daycareEggOffset = isCrystal ? DAYCARE_EGG_FLAG_OFFSET_CRYSTAL : DAYCARE_EGG_FLAG_OFFSET_GS;
  const daycareHasEgg = (view.getUint8(daycareEggOffset) & DAYCARE_EGG_FLAG_MASK) !== 0;

  let badges = 0;
  const jBadges = view.getUint8(johtoBadgesOffset);
  const kBadges = view.getUint8(kantoBadgesOffset);
  for (let i = 0; i < BITS_PER_BYTE; i++) {
    if ((jBadges & (1 << i)) !== 0) badges++;
    if ((kBadges & (1 << i)) !== 0) badges++;
  }

  let gameVersion: GameVersion = isCrystal ? 'crystal' : detectGen2GameVersion(owned, seen);
  if (gameVersion === 'unknown' && !isCrystal) {
    gameVersion = 'gold';
  }

  const trainerName = decodeGen12String(view, TRAINER_NAME_OFFSET);
  const trainerId = view.getUint16(TRAINER_ID_OFFSET, false);

  const mapBankOffset = isCrystal ? MAP_BANK_OFFSET_CRYSTAL : MAP_BANK_OFFSET_GS;
  const mapIdOffset = isCrystal ? MAP_ID_OFFSET_CRYSTAL : MAP_ID_OFFSET_GS;
  const mapGroup = view.getUint8(mapBankOffset);
  const currentMapId = view.getUint8(mapIdOffset);

  let currentMapName = 'Unknown Map';
  const groupStr = mapGroup.toString();
  const mapIdStr = currentMapId.toString();
  const mapGroupDict = isValidMapGroup(groupStr) ? gen2MapLocations[groupStr] : undefined;
  const foundMap = mapGroupDict && isValidMapId(mapIdStr, mapGroupDict) ? mapGroupDict[mapIdStr] : undefined;
  if (foundMap) {
    currentMapName = foundMap;
  }

  const inventory = parseInventory(view, isCrystal);

  const pcItems: { id: number; quantity: number }[] = [];
  const pcItemsPocket = isCrystal ? PC_ITEMS_POCKET_OFFSET_CRYSTAL : PC_ITEMS_POCKET_OFFSET_GS;
  const pcItemsCount = view.getUint8(pcItemsPocket);
  if (pcItemsCount > 0 && pcItemsCount <= GEN2_MAX_PC_ITEMS) {
    for (let i = 0; i < pcItemsCount; i++) {
      const offset = pcItemsPocket + ITEM_LIST_OFFSET + i * ITEM_RECORD_SIZE;
      const id = view.getUint8(offset);
      const quantity = view.getUint8(offset + ITEM_QUANTITY_OFFSET);
      pcItems.push({ id, quantity });
    }
  }

  const hallOfFameOffset = johtoBadgesOffset + HALL_OF_FAME_OFFSET_RELATIVE_TO_JOHTO_BADGES;
  const hallOfFameCount = view.getUint8(hallOfFameOffset);

  const hallOfFameRecordsOffset = johtoBadgesOffset + HALL_OF_FAME_OFFSET_RELATIVE;
  const hallOfFameRecords = parseGen2HallOfFameRecords(view, hallOfFameRecordsOffset, hallOfFameCount, trainerName);

  const {
    legendaries: roamingLegendaries,
    curMapGroup: roamerCurMapGroup,
    curMapNumber: roamerCurMapId,
  } = parseRoamingLegendaries(view, isCrystal);

  const eventFlagsOffset = isCrystal ? EVENT_FLAGS_OFFSET_CRYSTAL : EVENT_FLAGS_OFFSET_GS;
  const eventFlags = new Uint8Array(EVENT_FLAGS_LENGTH);
  try {
    for (let i = 0; i < EVENT_FLAGS_LENGTH; i++) {
      eventFlags[i] = view.getUint8(eventFlagsOffset + i);
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }
  const hiddenItemFlags = eventFlags;

  let tms: { id: number; moveId: number; isAcquired: boolean; quantity: number }[] = [];
  try {
    tms = Object.entries(GEN2_TM_HM_MOVE_MAP).map(([idStr, moveId]) => {
      const id = parseInt(idStr, DECIMAL_RADIX);
      const inventoryQty = inventory.find((i) => i.id === id)?.quantity || 0;
      const pcQty = pcItems.find((i) => i.id === id)?.quantity || 0;
      const quantity = inventoryQty + pcQty;

      let isAcquired = quantity > 0;
      if (!isAcquired && GEN2_TM_EVENT_FLAGS[id] !== undefined) {
        const flag = GEN2_TM_EVENT_FLAGS[id];
        const byteIdx = Math.floor(flag / BITS_PER_BYTE);
        const bitIdx = flag % BITS_PER_BYTE;

        // This is safe because we already extracted eventFlags.
        const byte = eventFlags[byteIdx] ?? 0;
        if ((byte & (1 << bitIdx)) !== 0) {
          isAcquired = true;
        }
      }

      return { id, moveId, isAcquired, quantity };
    });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  let gen2MomsSavings: { money: number; savingActive: boolean } | undefined;
  try {
    const momsMoneyOffset = johtoBadgesOffset + MOMS_MONEY_OFFSET_RELATIVE;
    const momsMoney =
      (view.getUint8(momsMoneyOffset) << GEN2_MONEY_BYTE_SHIFT_16) |
      (view.getUint8(momsMoneyOffset + 1) << GEN2_MONEY_BYTE_SHIFT_8) |
      view.getUint8(momsMoneyOffset + 2);
    const momSavingMoneyOffset = johtoBadgesOffset + MOM_SAVING_MONEY_OFFSET_RELATIVE;
    const momSavingMoneyByte = view.getUint8(momSavingMoneyOffset);
    const savingActive = (momSavingMoneyByte & (1 << MOM_SAVING_MONEY_ACTIVE_BIT)) !== 0;
    gen2MomsSavings = { money: momsMoney, savingActive };
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  let gen2RoomDecorations: { active: number[]; unlocked: boolean[] } | undefined;
  try {
    const activeDecoOffset = isCrystal
      ? johtoBadgesOffset + ACTIVE_DECO_OFFSET_RELATIVE_CRYSTAL
      : johtoBadgesOffset + ACTIVE_DECO_OFFSET_RELATIVE_GS;
    const active: number[] = [];
    for (let i = 0; i < ACTIVE_DECO_COUNT; i++) {
      active.push(view.getUint8(activeDecoOffset + i));
    }

    const unlocked: boolean[] = [];
    for (let i = 0; i < UNLOCKED_DECO_COUNT; i++) {
      const bitPosition = UNLOCKED_DECO_BIT_OFFSET + i;
      const byteIdx = UNLOCKED_DECO_BYTE_OFFSET + Math.floor(bitPosition / BITS_PER_BYTE);
      const bitIdx = bitPosition % BITS_PER_BYTE;
      const byte = eventFlags[byteIdx] ?? 0;
      unlocked.push((byte & (1 << bitIdx)) !== 0);
    }
    gen2RoomDecorations = { active, unlocked };
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  const trainerFlags: boolean[] = [];
  for (let i = 0; i < EVENT_FLAGS_MAX_BITS; i++) {
    const byteIdx = Math.floor(i / BITS_PER_BYTE);
    const bitIdx = i % BITS_PER_BYTE;
    const byte = eventFlags[byteIdx] ?? 0;
    trainerFlags.push(((byte >> bitIdx) & BIT_MASK) !== 0);
  }

  const npcTradeFlags: boolean[] = [];
  try {
    const npcTradeFlagsOffset = isCrystal ? NPC_TRADE_FLAGS_OFFSET_CRYSTAL : NPC_TRADE_FLAGS_OFFSET_GS;
    const npcTradeByte = view.getUint8(npcTradeFlagsOffset);
    for (let i = 0; i < GEN2_NPC_TRADE_COUNT; i++) {
      npcTradeFlags.push((npcTradeByte & (1 << i)) !== 0);
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  let gen2RuinsOfAlphPuzzles: ReturnType<typeof parseGen2RuinsOfAlphPuzzles> | undefined;
  try {
    gen2RuinsOfAlphPuzzles = parseGen2RuinsOfAlphPuzzles(eventFlags);
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  const unownDexOffset = isCrystal ? UNOWN_DEX_OFFSET_CRYSTAL : UNOWN_DEX_OFFSET_GS;
  const unownDex: number[] = [];
  try {
    for (let i = 0; i < UNOWN_DEX_LENGTH; i++) {
      unownDex.push(view.getUint8(unownDexOffset + i));
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  const bugCatchingContestData = extractBugCatchingContestData(view, isCrystal);

  return {
    schemaVersion: 1,
    generation: 2,
    owned,
    seen,
    unownDex,
    party,
    pc,
    partyDetails,
    pcDetails,
    gameVersion,
    badges,
    johtoBadges: jBadges,
    kantoBadges: kBadges,
    trainerName,
    trainerId,
    currentMapId,
    currentMapName,
    mapGroup,
    inventory,
    pcItems,
    daycare,
    daycareHasEgg,
    currentBoxCount: 0,
    hallOfFameCount,
    hallOfFameRecords,
    roamingLegendaries,
    roamerCurMapGroup,
    roamerCurMapId,
    eventFlags,
    trainerFlags,
    hiddenItemFlags,
    npcTradeFlags,
    tms,
    gen2MomsSavings,
    gen2RoomDecorations,
    gen2StaticEncounters: {
      sudowoodo: (((eventFlags[EVENT_FLAG_SUDOWOODO_BYTE] ?? 0) >> EVENT_FLAG_SUDOWOODO_BIT) & 1) === 1,
      snorlax: (((eventFlags[EVENT_FLAG_SNORLAX_BYTE] ?? 0) >> EVENT_FLAG_SNORLAX_BIT) & 1) === 1,
      redGyarados: (((eventFlags[EVENT_FLAG_RED_GYARADOS_BYTE] ?? 0) >> EVENT_FLAG_RED_GYARADOS_BIT) & 1) === 1,
      hoOh: (((eventFlags[EVENT_FLAG_HO_OH_BYTE] ?? 0) >> EVENT_FLAG_HO_OH_BIT) & 1) === 1,
      lugia: (((eventFlags[EVENT_FLAG_LUGIA_BYTE] ?? 0) >> EVENT_FLAG_LUGIA_BIT) & 1) === 1,
    },
    gen2RuinsOfAlphPuzzles,
    ...(bugCatchingContestData ? { bugCatchingContestData } : {}),
    gen2NarrativeFlags: parseGen2NarrativeFlags(eventFlags),
    gen2DailyEvents: parseGen2DailyEvents(eventFlags),
    gen2PokegearPhone: parseGen2PokegearData(view, isCrystal),
  };
}
export function extractGen2Pkm(view: DataView, offset: number): Uint8Array {
  const pkmData = new Uint8Array(GEN2_PKM_DATA_LENGTH);
  try {
    for (let i = 0; i < GEN2_PKM_DATA_LENGTH; i++) {
      pkmData[i] = view.getUint8(offset + i);
    }
  } catch (e) {
    if (e instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw e;
  }
  return pkmData;
}
