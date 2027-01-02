import type { GameVersion, SaveData } from './parsers/common';
import { isGen1Save, isGen2Save, isGen3Save } from './utils/detection';

/**
 * The memory offset where the Gen 1 save data block begins for checksum calculation.
 */
const GEN1_CHECKSUM_DATA_START = 0x2598;
/**
 * The memory offset where the Gen 1 save data block ends for checksum calculation.
 */
const GEN1_CHECKSUM_DATA_END = 0x3522;
/**
 * The memory offset where the Gen 1 save checksum byte is stored.
 */
const GEN1_CHECKSUM_OFFSET = 0x3523;

/**
 * The memory offset where the Gen 2 save data block begins for checksum calculation.
 */
const GEN2_CHECKSUM_DATA_START = 0x2009;
/**
 * The memory offset where the Gen 2 save data block ends for checksum calculation.
 */
const GEN2_CHECKSUM_DATA_END = 0x2d0c;
/**
 * The memory offset where the Gen 2 save checksum (16-bit little-endian) is stored.
 */
const GEN2_CHECKSUM_OFFSET = 0x2d0d;

/**
 * Minimum byte length for a Generation 3 GBA Flash save file (64 KB single-bank / 128 KB dual-bank).
 */
const GEN3_MIN_SAVE_SIZE = 0x10000;

export type {
  GameVersion,
  PokemonInstance,
  SaveData,
} from './parsers/common';

/**
 * Main entry point for decoding a raw Pokémon save file buffer.
 * It identifies whether the file belongs to Generation 1 (R/B/Y), Generation 2 (G/S/C), or
 * Generation 3 (R/S/E/FR/LG) by verifying checksums, signatures, and internal structures.
 *
 * ## Architecture Overview
 * The parser uses a three-stage pipeline to detect the game generation:
 * 1. **Gen 3 Flash Signature Scan**: For files `>= 64 KB`, it scans both 56 KB A/B flash banks
 *    for valid `0x08012025` sector signatures before running Gen 1/2 heuristics so Gen 3 payload
 *    bytes cannot trigger false Gen 1/2 matches.
 * 2. **Gen 1 / Gen 2 Checksum Verification**: Validates strict block checksums for Gen 1 and Gen 2.
 * 3. **Structural Fallback**: If checksums fail (e.g., emulator quirks, cheats, or save editors),
 *    it falls back to structural heuristics (`isGen1Save`, `isGen2Save`) checking party counts and
 *    terminators.
 *
 * @param buffer - The raw binary data of the .sav file.
 * @param forcedVersion - An optional version override provided by the user to force specific parsing logic (e.g., forcing Yellow, Crystal, or Emerald).
 * @returns The structured SaveData object representing the player's progress and Pokémon.
 * @throws An Error if the file size is invalid or if no known Generation structure could be matched.
 *
 * @example
 * const buffer = await file.arrayBuffer();
 * const saveData = await parseSaveFile(buffer);
 * console.log(saveData.trainerName);
 */
// ⚡ Bolt: Use dynamic imports for generation-specific parsers to reduce the initial bundle size.
export async function parseSaveFile(buffer: ArrayBufferLike, forcedVersion?: GameVersion): Promise<SaveData> {
  const view = new DataView(buffer);

  if (buffer.byteLength < 32768) {
    throw new Error('Invalid save file size. Expected at least 32KB.');
  }

  try {
    // Gen 3 saves (>= 64 KB Flash) carry 32-bit sector signatures (0x08012025) across 4 KB sectors.
    // Check Gen 3 before Gen 1/2 checksums and party heuristics so Gen 3 payload bytes at
    // 0x2F2C / 0x2865 / 0x288A (or coincidental checksum matches) cannot hijack detection.
    if (buffer.byteLength >= GEN3_MIN_SAVE_SIZE && isGen3Save(view)) {
      const { parseGen3 } = await import('./parsers/gen3');
      return parseGen3(view, forcedVersion);
    }

    // Gen 1 Checksum
    // Gen 1 calculates its checksum by iterating over the main save data block (0x2598 to 0x3522),
    // subtracting each byte's value from an initial value of 255 (0xFF).
    // The result is stored at 0x3523. We verify this checksum to determine if the save is valid.
    let gen1Sum = 255;
    for (let i = GEN1_CHECKSUM_DATA_START; i <= GEN1_CHECKSUM_DATA_END; i++) {
      gen1Sum -= view.getUint8(i);
    }
    const isGen1ChecksumValid = (gen1Sum & 0xff) === view.getUint8(GEN1_CHECKSUM_OFFSET);

    // Gen 2 Checksum
    // Gen 2 calculates its checksum by summing up the bytes in the main save data block (0x2009 to 0x2D0C).
    // The expected total is stored as a 16-bit little-endian integer at 0x2D0D.
    let gen2Sum = 0;
    for (let i = GEN2_CHECKSUM_DATA_START; i <= GEN2_CHECKSUM_DATA_END; i++) {
      gen2Sum += view.getUint8(i);
    }
    const gen2Checksum = view.getUint16(GEN2_CHECKSUM_OFFSET, true);
    const isGen2ChecksumValid = (gen2Sum & 0xffff) === gen2Checksum;

    const isForcedGen2 = forcedVersion === 'gold' || forcedVersion === 'silver' || forcedVersion === 'crystal';

    if (isGen1ChecksumValid && isGen1Save(view)) {
      const { parseGen1 } = await import('./parsers/gen1');
      return parseGen1(view, forcedVersion);
    } else if (isGen2ChecksumValid) {
      const { parseGen2 } = await import('./parsers/gen2');
      if (isForcedGen2) return parseGen2(view, forcedVersion);
      if (isGen2Save(view, true)) return parseGen2(view, 'crystal');
      // Gold/Silver structural match or valid checksum with unusual structure
      return parseGen2(view);
    } else {
      // Fallback for saves with broken checksums but valid structure
      // Why do we need this?
      // Emulators, cheats (like GameShark), and third-party save editors frequently modify
      // the save payload without recalculating and updating the checksum byte at the end of the block.
      // If we strictly relied on checksums, these files would be permanently unreadable.
      // Instead, we use structural signatures (`isGen1Save`, `isGen2Save`, `isGen3Save`) to identify them.
      //
      // This fallback checks internal memory offsets (like party counts and string terminators)
      // rather than mathematical checksums.
      if (isForcedGen2 && (isGen2Save(view, true) || isGen2Save(view, false))) {
        const { parseGen2 } = await import('./parsers/gen2');
        return parseGen2(view, forcedVersion);
      } else if (isGen1Save(view)) {
        const { parseGen1 } = await import('./parsers/gen1');
        return parseGen1(view, forcedVersion);
      } else if (isGen2Save(view, true)) {
        const { parseGen2 } = await import('./parsers/gen2');
        return parseGen2(view, 'crystal');
      } else if (isGen2Save(view, false)) {
        const { parseGen2 } = await import('./parsers/gen2');
        return parseGen2(view);
      }
      throw new Error(
        'Could not detect a valid Pokémon Red/Blue/Yellow, Gold/Silver/Crystal, or Ruby/Sapphire/Emerald/FireRed/LeafGreen save file. Please ensure you are uploading a .sav file from a Gen 1, Gen 2, or Gen 3 game.',
      );
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }
}
export * from './parsers/common';
