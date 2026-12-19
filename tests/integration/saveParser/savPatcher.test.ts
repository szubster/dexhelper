import { describe, expect, it } from 'vitest';
import { checkGen2Checksums } from '../../../src/engine/healthScanner/checkers/gen2Checksum';
import { validateGen1Checksum } from '../../../src/engine/healthScanner/gen1';
import { parseSaveFile } from '../../../src/engine/saveParser/index';
import {
  calculateGen3PokemonChecksum,
  calculateGen3SectionChecksum,
  encodeGen3String,
  encodeGen12String,
  packDVs,
  packGen3Ribbons,
  packPokerus,
  patchGen1Save,
  patchGen2Save,
  patchGen3Save,
  recalculateGen1Checksums,
  recalculateGen2Checksums,
  recalculateGen3Checksums,
} from '../../helpers/savPatcher';

function toDataView(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

describe('Binary .sav Fixture Patcher (Gen 1–3)', () => {
  describe('Encoding & Packing Utilities', () => {
    it('encodes Gen 1/2 and Gen 3 strings with proper terminators', () => {
      const g12 = encodeGen12String('ASH', 11);
      expect(g12[0]).toBe(0x80);
      expect(g12[1]).toBe(0x92);
      expect(g12[2]).toBe(0x87);
      expect(g12[3]).toBe(0x50);
      expect(g12[10]).toBe(0x50);

      const g3 = encodeGen3String('MAY', 7);
      expect(g3[0]).toBe(0xc7);
      expect(g3[1]).toBe(0xbb);
      expect(g3[2]).toBe(0xd3);
      expect(g3[3]).toBe(0xff);
    });

    it('packs Gen 2 DVs, Pokerus bytes, and Gen 3 ribbon bitfields', () => {
      expect(packDVs({ atk: 15, def: 10, spd: 10, spc: 10 })).toBe(0xfaaa);
      expect(packPokerus(null)).toBe(0x00);
      expect(packPokerus({ strain: 3, daysRemaining: 0 })).toBe(0x30);
      expect(packPokerus({ strain: 1, daysRemaining: 10 })).toBe(0x1a);

      const ribbonBits = packGen3Ribbons({ cool: 4, beauty: 2, champion: true, effort: true, obedience: true });
      expect(ribbonBits & 0x07).toBe(4);
      expect((ribbonBits >>> 3) & 0x07).toBe(2);
      expect((ribbonBits >>> 15) & 1).toBe(1);
      expect((ribbonBits >>> 19) & 1).toBe(1);
      expect((ribbonBits >>> 31) & 1).toBe(1);
    });
  });

  describe('Gen 1 Patcher & Checksums', () => {
    it('patches trainer name, party, and pokedex while keeping Gen 1 checksums valid', async () => {
      const patched = patchGen1Save('tests/fixtures/yellow.sav', {
        trainerName: 'PATCHED',
        party: [
          {
            speciesId: 25,
            level: 42,
            moves: [84, 85],
            dvs: { atk: 15, def: 10, spd: 10, spc: 10 },
            otName: 'PATCHED',
            nickname: 'SPARKY',
          },
        ],
        pokedexOwned: [1, 25, 150],
        pokedexSeen: [1, 25, 150],
      });

      const view = toDataView(patched);
      const health = validateGen1Checksum(view);
      expect(health.isValid).toBe(true);
      expect(health.anomalies).toHaveLength(0);

      // Verify Bank 2 & Bank 3 PC Box checksums stay valid
      for (const bankStart of [0x4000, 0x6000]) {
        let sum = 0xff;
        for (let i = bankStart; i < bankStart + 0x1a4c; i++) {
          sum -= patched[i] ?? 0;
        }
        expect(sum & 0xff).toBe(patched[bankStart + 0x1a4c]);
      }

      const parsed = await parseSaveFile(patched.buffer, 'yellow');
      expect(parsed.generation).toBe(1);
      expect(parsed.trainerName).toBe('PATCHED');
      expect(parsed.party).toEqual([25]);
      expect(parsed.partyDetails[0]?.level).toBe(42);
      expect(parsed.partyDetails[0]?.isShiny).toBe(true);
      expect(parsed.partyDetails[0]?.nickname).toBe('SPARKY');
      expect(parsed.owned.has(150)).toBe(true);
    });

    it('repairs corrupted Gen 1 checksums directly', () => {
      const patched = patchGen1Save('tests/fixtures/blue-complete.sav', {});
      patched[0x3523] = ((patched[0x3523] ?? 0) + 1) & 0xff;
      expect(validateGen1Checksum(toDataView(patched)).isValid).toBe(false);

      recalculateGen1Checksums(patched);
      expect(validateGen1Checksum(toDataView(patched)).isValid).toBe(true);
    });
  });

  describe('Gen 2 Patcher & Checksums', () => {
    it('patches Gold party pokerus, PC boxes, and DVs with valid GS_EN main + backup checksums', async () => {
      const patched = patchGen2Save('tests/fixtures/gold-tid-15051.sav', {
        trainerName: 'TESTER',
        clearPcBoxes: true,
        party: [
          {
            speciesId: 1,
            level: 20,
            dvs: { atk: 15, def: 10, spd: 10, spc: 10 },
            pokerus: { strain: 1, daysRemaining: 1 },
            nickname: 'BULBASAUR',
          },
          {
            speciesId: 2,
            level: 21,
            pokerus: null,
            nickname: 'IVYSAUR',
          },
          {
            speciesId: 3,
            level: 32,
            pokerus: { strain: 3, daysRemaining: 0 },
            nickname: 'VENUSAUR',
          },
        ],
        pcBoxMons: [
          {
            box: 1,
            mons: [
              {
                speciesId: 148,
                level: 40,
                pokerus: { strain: 1, daysRemaining: 15 },
                otName: 'GOLD',
                nickname: 'DRACO',
              },
            ],
          },
        ],
        pokedexOwned: [1, 2, 3, 148],
        pokedexSeen: [1, 2, 3, 148],
        unownDex: [1, 2, 3],
      });

      const anomalies = checkGen2Checksums(toDataView(patched), false, false);
      expect(anomalies).toEqual([]);

      const parsed = await parseSaveFile(patched.buffer);
      expect(parsed.generation).toBe(2);
      if (parsed.generation !== 2) throw new Error('Expected Gen 2 save');
      expect(parsed.trainerName).toBe('TESTER');
      expect(parsed.party).toEqual([1, 2, 3]);
      expect(parsed.partyDetails[0]?.isShiny).toBe(true);
      expect(parsed.partyDetails[0]?.nickname).toBe('BULBASAUR');
      expect(parsed.partyDetails[0]?.pokerus).toEqual({ strain: 1, daysRemaining: 1 });
      expect(parsed.partyDetails[1]?.nickname).toBe('IVYSAUR');
      expect(parsed.partyDetails[1]?.pokerus).toBeUndefined();
      expect(parsed.partyDetails[2]?.nickname).toBe('VENUSAUR');
      expect(parsed.partyDetails[2]?.pokerus).toEqual({ strain: 3, daysRemaining: 0 });
      expect(parsed.pcDetails).toHaveLength(1);
      expect(parsed.pcDetails[0]?.speciesId).toBe(148);
      expect(parsed.pcDetails[0]?.otName).toBe('GOLD');
      expect(parsed.pcDetails[0]?.nickname).toBe('DRACO');
      expect(parsed.pcDetails[0]?.pokerus).toEqual({ strain: 1, daysRemaining: 15 });
      expect(parsed.unownDex?.slice(0, 3)).toEqual([1, 2, 3]);
    });

    it('patches Crystal roamers and produces valid CRYSTAL_EN main + backup checksums', async () => {
      const patched = patchGen2Save('tests/fixtures/crystal.sav', {
        isCrystal: true,
        roamers: [
          {
            slot: 0,
            speciesId: 243,
            level: 40,
            mapGroup: 1,
            mapId: 1,
            hp: 120,
          },
        ],
      });

      const anomalies = checkGen2Checksums(toDataView(patched), true, false);
      expect(anomalies).toEqual([]);

      const parsed = await parseSaveFile(patched.buffer);
      expect(parsed.generation).toBe(2);
      expect(parsed.gameVersion).toBe('crystal');
      expect(parsed.roamingLegendaries?.[0]).toMatchObject({
        speciesId: 243,
        level: 40,
        mapGroup: 1,
        mapId: 1,
        hp: 120,
      });
    });

    it('repairs stale checksum on gold-pokerus.sav via recalculateGen2Checksums', () => {
      const patched = patchGen2Save('tests/fixtures/gold-pokerus.sav', { isCrystal: false });
      expect(checkGen2Checksums(toDataView(patched), false, false)).toEqual([]);

      patched[0x2d69] = ((patched[0x2d69] ?? 0) + 1) & 0xff;
      expect(checkGen2Checksums(toDataView(patched), false, false).length).toBeGreaterThan(0);

      recalculateGen2Checksums(patched, { isCrystal: false });
      expect(checkGen2Checksums(toDataView(patched), false, false)).toEqual([]);
    });
  });

  describe('Gen 3 Patcher, PK3 Crypto & Sector Checksums', () => {
    it('decrypts, patches party & PC pokemon (pokerus, ribbons, species), re-encrypts, and updates 0x1C + 0x0FF6 checksums', async () => {
      const patched = patchGen3Save('tests/fixtures/emerald-vithuang.sav', {
        trainerName: 'TESTER',
        patchPartySlots: {
          0: {
            speciesId: 25,
            level: 77,
            nickname: 'PIKAACE',
            otName: 'BRENDAN',
            ivs: { hp: 31, atk: 31, def: 31, spd: 31, spAtk: 31, spDef: 31 },
            pokerus: { strain: 2, daysRemaining: 3 },
            ribbons: { cool: 4, champion: true, effort: true },
          },
        },
        patchPcSlots: [
          {
            box: 1,
            slot: 0,
            patch: {
              pv: 0x00010002,
              otId: 0x00010002,
              speciesId: 384,
              nickname: 'SKYHIGH',
              otName: 'MAY',
              ivs: { hp: 31, atk: 30, def: 29, spd: 28, spAtk: 27, spDef: 26 },
              pokerus: { strain: 4, daysRemaining: 0 },
              ribbons: { beauty: 3, victory: true },
            },
          },
        ],
      });

      const view = toDataView(patched);
      // Verify all valid Gen 3 sectors across both banks have exact 0x0FF6 checksums
      let verifiedSectors = 0;
      for (const bankBase of [0x0000, 0xe000]) {
        for (let i = 0; i < 14; i++) {
          const offset = bankBase + i * 4096;
          if (view.getUint32(offset + 0x0ff8, true) !== 0x08012025) continue;
          const stored = view.getUint16(offset + 0x0ff6, true);
          const calculated = calculateGen3SectionChecksum(view, offset);
          expect(stored).toBe(calculated);
          verifiedSectors++;
        }
      }
      expect(verifiedSectors).toBeGreaterThanOrEqual(14);

      const parsed = await parseSaveFile(patched.buffer, 'emerald');
      expect(parsed.generation).toBe(3);
      expect(parsed.trainerName).toBe('TESTER');
      expect(parsed.partyDetails[0]?.speciesId).toBe(25);
      expect(parsed.partyDetails[0]?.level).toBe(77);
      expect(parsed.partyDetails[0]?.nickname).toBe('PIKAACE');
      expect(parsed.partyDetails[0]?.otName).toBe('BRENDAN');
      expect(parsed.partyDetails[0]?.ivs).toEqual({ hp: 31, atk: 31, def: 31, spd: 31, spatk: 31, spdef: 31 });
      expect(parsed.partyDetails[0]?.hiddenPower).toEqual({ type: 'Dark', power: 70 });
      expect(parsed.partyDetails[0]?.pokerus).toEqual({ strain: 2, daysRemaining: 3 });
      expect(parsed.partyDetails[0]?.ribbons?.cool).toBe(4);
      expect(parsed.partyDetails[0]?.ribbons?.champion).toBe(true);
      expect(parsed.partyDetails[0]?.ribbons?.effort).toBe(true);

      const box1Slot0 = parsed.pcDetails.find((p) => p.storageLocation === 'Box 1' && p.slot === 0);
      expect(box1Slot0?.speciesId).toBe(384);
      expect(box1Slot0?.nickname).toBe('SKYHIGH');
      expect(box1Slot0?.otName).toBe('MAY');
      expect(box1Slot0?.isShiny).toBe(true);
      expect(box1Slot0?.ivs).toEqual({ hp: 31, atk: 30, def: 29, spd: 28, spatk: 27, spdef: 26 });
      expect(box1Slot0?.hiddenPower).toBeDefined();
      expect(box1Slot0?.pokerus).toEqual({ strain: 4, daysRemaining: 0 });
      expect(box1Slot0?.ribbons?.beauty).toBe(3);
      expect(box1Slot0?.ribbons?.victory).toBe(true);
    });

    it('computes Gen 3 pokemon 0x1C checksum and repairs section checksums', () => {
      const dec = new DataView(new ArrayBuffer(48));
      dec.setUint16(0, 0x0019, true);
      dec.setUint16(36, 0x001a, true);
      expect(calculateGen3PokemonChecksum(dec)).toBe(0x0033);

      const patched = patchGen3Save('tests/fixtures/firered.sav', {
        sectionWrites: [{ sectionId: 0, offsetInSection: 0x00, bytes: encodeGen3String('RED', 7) }],
        saveBlock1Writes: [{ logicalOffset: 0x3a54, bytes: [0x16, 0x00] }],
      });
      const view = toDataView(patched);

      // Corrupt sector 0 checksum and verify recalculateGen3Checksums repairs it
      const firstChecksum = view.getUint16(0x0ff6, true);
      view.setUint16(0x0ff6, (firstChecksum + 1) & 0xffff, true);
      expect(view.getUint16(0x0ff6, true)).not.toBe(calculateGen3SectionChecksum(view, 0));

      recalculateGen3Checksums(patched);
      expect(view.getUint16(0x0ff6, true)).toBe(calculateGen3SectionChecksum(view, 0));
    });

    it('parses patched SaveBlock1 Section 4 Fame Checker (FRLG) and cross-boundary Secret Base (Emerald Sec 2→3)', async () => {
      // Fame Checker entries (0x3A54, Section 4): raw u16 = pickState (bits 0-1) | (flavorMask << 2)
      const encodeEntry = (pickState: number, flavorFlags: readonly boolean[]) => {
        let raw = pickState & 0x3;
        flavorFlags.forEach((flag, idx) => {
          if (flag) raw |= 1 << (idx + 2);
        });
        return [raw & 0xff, (raw >> 8) & 0xff];
      };
      const fameBytes = new Uint8Array(16 * 2);
      fameBytes.set(encodeEntry(2, [true, false, true, false, false, false]), 0);
      fameBytes.set(encodeEntry(1, [true, true, false, false, false, true]), 2);
      fameBytes.set(encodeEntry(0, [false, false, false, false, false, false]), 4);

      const patchedFR = patchGen3Save('tests/fixtures/firered.sav', {
        gameVersion: 'firered',
        saveBlock1Writes: [{ logicalOffset: 0x3a54, bytes: fameBytes }],
      });
      const parsedFR = await parseSaveFile(patchedFR.buffer, 'firered');
      expect(parsedFR.generation).toBe(3);
      if (parsedFR.generation !== 3) throw new Error('Expected Gen 3 save data');
      expect(parsedFR.gen3FameChecker).toHaveLength(16);
      expect(parsedFR.gen3FameChecker?.[0]).toEqual({
        pickState: 2,
        flavorTextFlags: [true, false, true, false, false, false],
      });
      expect(parsedFR.gen3FameChecker?.[1]).toEqual({
        pickState: 1,
        flavorTextFlags: [true, true, false, false, false, true],
      });
      expect(parsedFR.gen3FameChecker?.[2]).toEqual({
        pickState: 0,
        flavorTextFlags: [false, false, false, false, false, false],
      });
      expect(parsedFR.gen3SecretBases).toEqual([]);

      // Emerald Secret Base slot 7 spans the Section 2 → Section 3 boundary (0x1efc..0x1f9b)
      const baseRecord = new Uint8Array(160);
      baseRecord[0x00] = 25; // secretBaseId
      baseRecord[0x01] = 1 << 5; // battledOwnerToday = true
      baseRecord.set(encodeGen3String('STITCH', 7), 0x02);
      new DataView(baseRecord.buffer).setUint32(0x09, 0x01020304, true);

      const patchedEm = patchGen3Save('tests/fixtures/emerald.sav', {
        gameVersion: 'emerald',
        saveBlock1Writes: [{ logicalOffset: 0x1a9c + 7 * 160, bytes: baseRecord }],
      });
      const parsedEm = await parseSaveFile(patchedEm.buffer, 'emerald');
      expect(parsedEm.generation).toBe(3);
      if (parsedEm.generation !== 3) throw new Error('Expected Gen 3 save data');
      const stitchedBase = parsedEm.gen3SecretBases?.find((b) => b.secretBaseId === 25);
      expect(stitchedBase?.trainerName).toBe('STITCH');
      expect(stitchedBase?.battledOwnerToday).toBe(true);
      expect(stitchedBase?.trainerId).toBe(0x01020304);
    });
  });
});
