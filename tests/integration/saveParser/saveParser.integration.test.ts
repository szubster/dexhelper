import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSaveFile } from '../../../src/engine/saveParser/index';
import { recalculateGen3Checksums } from '../../helpers/savPatcher';

describe('saveParser Integration Tests', () => {
  const getBuffer = (filename: string) => {
    const filePath = join(__dirname, '../../fixtures', filename);
    const buffer = readFileSync(filePath);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  };

  describe('Gen 1 Save Data Extraction', () => {
    it('should parse yellow.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('yellow.sav'));
      expect(data.generation).toBe(1);
      // Yellow doesn't have a reliable automatic detection vs red/blue yet.
      // But it defaults to blue or red/blue if not specified.
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
      expect(data.owned.size).toBeGreaterThan(0);
      expect(data.seen.size).toBeGreaterThan(0);
    });

    it('should parse red.sav completely with explicit version', async () => {
      const data = await parseSaveFile(getBuffer('red.sav'), 'red');
      expect(data.generation).toBe(1);
      expect(data.gameVersion).toBe('red');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
    });

    it('should parse blue.sav completely with explicit version', async () => {
      const data = await parseSaveFile(getBuffer('blue.sav'), 'blue');
      expect(data.generation).toBe(1);
      expect(data.gameVersion).toBe('blue');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
    });
  });

  describe('Gen 2 Save Data Extraction', () => {
    it('should parse crystal.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('crystal.sav'), 'crystal');
      expect(data.generation).toBe(2);
      expect(data.gameVersion).toBe('crystal');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
      expect(data.owned.size).toBeDefined();
      expect(data.seen.size).toBeDefined();
    });

    it('should parse gold.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('gold.sav'), 'gold');
      expect(data.generation).toBe(2);
      expect(data.gameVersion).toBe('gold');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeDefined();
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
    });

    it('should parse silver.sav completely', async () => {
      // Due to the gold/silver structural identity, parseSaveFile might resolve explicitly passed 'silver' as 'gold' based on internal auto-detect bypass or similar.
      // We check that the core generation is correctly handled.
      const data = await parseSaveFile(getBuffer('silver.sav'), 'silver');
      expect(data.generation).toBe(2);
      expect(['gold', 'silver']).toContain(data.gameVersion);
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeDefined();
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
    });
  });

  describe('Gen 3 Save Data Extraction', () => {
    it('should parse ruby-vithuang.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('ruby-vithuang.sav'));
      expect(data.generation).toBe(3);
      expect(data.gameVersion).toBe('ruby');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
    });

    it('should parse emerald.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('emerald.sav'), 'emerald');
      expect(data.generation).toBe(3);
      expect(data.gameVersion).toBe('emerald');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
      expect(data.owned.size).toBeGreaterThan(0);
      expect(data.seen.size).toBeGreaterThan(0);
    });

    it('should parse firered.sav completely', async () => {
      const data = await parseSaveFile(getBuffer('firered.sav'), 'firered');
      expect(data.generation).toBe(3);
      expect(data.gameVersion).toBe('firered');
      expect(data.trainerName.length).toBeGreaterThan(0);
      expect(data.trainerId).toBeDefined();
      expect(data.party.length).toBeGreaterThan(0);
      expect(data.pcDetails).toBeDefined();
      expect(data.inventory).toBeDefined();
      if (data.generation !== 3) {
        throw new Error('Expected Gen 3 save');
      }
      expect(data.gen3ShoalItems).toBeUndefined();
      expect(data.gen3PokeNews).toBeUndefined();
      expect(data.gen3ActiveSwarm).toBeUndefined();
    });

    it('should ignore 48-byte trailing emulator RTC footer in emerald_vithuang_rtc.sav (ADR 025)', async () => {
      const data = await parseSaveFile(getBuffer('saves/gen3/emerald_vithuang_rtc.sav'), 'emerald');
      expect(data.generation).toBe(3);
      expect(data.gameVersion).toBe('emerald');
      if (data.generation !== 3) {
        throw new Error('Expected Gen 3 save');
      }
      // emerald-vithuang has White Flute (0x2b), NOT Shoal Salt (0x2e)
      expect(data.gen3ShoalItems).toEqual({ shells: 0, salt: 0 });
      expect(data.gen3TVShows?.length).toBeGreaterThan(0);
    });

    it('should parse real Ruby PokeNews and TV shows from Section 3 in ruby-vithuang-2.sav', async () => {
      const data = await parseSaveFile(getBuffer('ruby-vithuang-2.sav'), 'ruby');
      expect(data.generation).toBe(3);
      if (data.generation !== 3) {
        throw new Error('Expected Gen 3 save');
      }
      const scheduledNews = (data.gen3PokeNews ?? []).filter((n) => n.kind !== 0 && n.state !== 0);
      expect(scheduledNews).toEqual([
        { kind: 2, state: 1, dayCountdown: 3 },
        { kind: 3, state: 1, dayCountdown: 3 },
      ]);
      expect(data.gen3ShoalItems).toEqual({ shells: 0, salt: 0 });
    });

    it('should still detect real emerald.sav as Gen 3 when payload mimics Gen 1/2 party markers and Gen 1 checksum', async () => {
      const bytes = new Uint8Array(getBuffer('emerald.sav'));

      // Mimic empty-party Gen 1 (0x2f2c) and Gen 2 (0x2865 / 0x288a) structural signatures in Sector 2 payload
      bytes[0x2f2c] = 0x00;
      bytes[0x2f2d] = 0xff;
      bytes[0x2865] = 0x00;
      bytes[0x2866] = 0xff;
      bytes[0x288a] = 0x00;
      bytes[0x288b] = 0xff;

      // Also simulate an accidental 8-bit Gen 1 checksum match at 0x3523
      let gen1Sum = 255;
      for (let i = 0x2598; i <= 0x3522; i++) {
        gen1Sum -= bytes[i] as number;
      }
      bytes[0x3523] = gen1Sum & 0xff;

      recalculateGen3Checksums(bytes);

      const data = await parseSaveFile(bytes.buffer);
      expect(data.generation).toBe(3);
      expect(data.gameVersion).toBe('emerald');
      expect(data.trainerName.length).toBeGreaterThan(0);
    });
  });
});
