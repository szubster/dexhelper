import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { patchGen3Save } from '../../../../tests/helpers/savPatcher';
import type {
  Gen3EmeraldStaticEncounters,
  Gen3FRLGStaticEncounters,
  Gen3RSStaticEncounters,
} from '../../gen3/staticEncounters';
import {
  EMERALD_RAYQUAZA_BIT,
  EMERALD_RAYQUAZA_BYTE,
  RS_GROUDON_KYOGRE_BIT,
  RS_GROUDON_KYOGRE_BYTE,
} from '../../gen3/staticEncounters';
import {
  TOWER_GOLD_BIT,
  TOWER_RECORD_WIN_STREAKS_OFFSET,
  TOWER_SILVER_BIT,
  TOWER_SILVER_OFFSET,
  TOWER_WIN_STREAKS_OFFSET,
} from '../gen3/battleFrontier/parser';
import { parseGen3 } from './gen3';

function loadFixtureView(fixturePath: string): DataView {
  const buf = fs.readFileSync(fixturePath);
  return new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
}

function u16le(value: number): [number, number] {
  return [value & 0xff, (value >> 8) & 0xff];
}

describe('Gen 3 SaveBlock1/SaveBlock2 real-fixture offset regression suite (DH-43)', () => {
  describe('Emerald (emerald.sav & emerald-vithuang.sav)', () => {
    it('reads Move Tutors, NPC Trades, Weather Anomaly, Trick House, Hidden Items, and Battle Frontier BP from true SaveBlock1/SaveBlock2 offsets', () => {
      const emeraldVit = parseGen3(loadFixtureView('tests/fixtures/emerald-vithuang.sav'), 'emerald');

      // Move Tutors at SaveBlock1 0x1270 + 0x36..0x37 (bytes: 0x00, 0xf9)
      expect(emeraldVit.gen3MoveTutors).toEqual({
        swagger: false,
        rollout: false,
        furyCutter: false,
        mimic: false,
        metronome: false,
        sleepTalk: false,
        substitute: false,
        dynamicPunch: true, // bit 0 of 0xf9
        doubleEdge: false, // bit 1 of 0xf9
        explosion: false, // bit 2 of 0xf9
      });

      // NPC Trades at SaveBlock1 0x1270 + 19 (byte: 0xc1 -> bits 1..4 all 0)
      expect(emeraldVit.gen3NPCTrades).toEqual({
        RUSTBORO: false,
        PACIFIDLOG: false,
        FORTREE: false,
        BATTLE_FRONTIER: false,
      });

      // Weather Anomaly at SaveBlock1 0x139c + 0x6e = 0x140a (0, NOT 0x1023 garbage from 0x006e)
      expect(emeraldVit.gen3WeatherAnomaly).toEqual({ isActive: false, locationId: 0 });

      // Trick House at SaveBlock1 vars 0x139c (level=8) & flags 0x1270 (landmark=true)
      expect(emeraldVit.gen3TrickHouse?.level).toBe(8);
      expect(emeraldVit.gen3TrickHouse?.landmarkFlag).toBe(true);

      // Battle Frontier BP in SaveBlock2: battlePoints @ 0x0eb8 = 6, cardBattlePoints @ 0x0eba = 3
      expect(emeraldVit.gen3BattlePoints).toBe(6);
      expect(emeraldVit.gen3TotalBattlePoints).toBe(3);

      // Hidden Item Flags at SaveBlock1 0x1270 + 0x3e (nibble-shifted)
      expect(emeraldVit.hiddenItemFlags?.length).toBe(14);
      expect(emeraldVit.hiddenItemFlags?.[0]).toBe(0xfc);

      // Contest Master museum portraits at SaveBlock1 0x2e90 + 8 * 0x20 + 0x08 (all 5 populated in emerald-vithuang.sav)
      expect(emeraldVit.gen3TrainerCard?.hasContestMaster).toBe(true);
    });

    it('extracts patched Emerald Battle Frontier SaveBlock2 (BP + win streaks), SaveBlock1 symbols, Weather Anomaly, and Static Encounters', () => {
      const patched = patchGen3Save('tests/fixtures/emerald.sav', {
        gameVersion: 'emerald',
        saveBlock1Writes: [
          // Weather anomaly var (0x139c + 0x6e = 0x140a)
          { logicalOffset: 0x140a, bytes: u16le(7) },
          // Static encounter: Emerald Rayquaza (0x1270 + 0x38, bit 0)
          { logicalOffset: 0x1270 + EMERALD_RAYQUAZA_BYTE, bytes: [1 << EMERALD_RAYQUAZA_BIT] },
          // Battle Frontier Tower Silver + Gold symbols in SaveBlock1 (0x1388 bits 4,5)
          { logicalOffset: TOWER_SILVER_OFFSET, bytes: [(1 << TOWER_SILVER_BIT) | (1 << TOWER_GOLD_BIT)] },
        ],
        saveBlock2Writes: [
          // SaveBlock2.frontier.battlePoints @ 0x0eb8 & cardBattlePoints @ 0x0eba
          { logicalOffset: 0x0eb8, bytes: u16le(420) },
          { logicalOffset: 0x0eba, bytes: u16le(987) },
          // SaveBlock2.frontier.towerWinStreaks @ 0x0ce0 & towerRecordWinStreaks @ 0x0cf0
          { logicalOffset: TOWER_WIN_STREAKS_OFFSET, bytes: u16le(21) },
          { logicalOffset: TOWER_RECORD_WIN_STREAKS_OFFSET, bytes: u16le(77) },
        ],
      });

      const parsed = parseGen3(new DataView(patched.buffer, patched.byteOffset, patched.byteLength), 'emerald');
      const staticEncounters = parsed.gen3StaticEncounters as Gen3EmeraldStaticEncounters;

      expect(parsed.gen3WeatherAnomaly).toEqual({ isActive: true, locationId: 7 });
      expect(staticEncounters.rayquaza).toBe(true);
      expect(parsed.gen3BattlePoints).toBe(420);
      expect(parsed.gen3TotalBattlePoints).toBe(987);
      expect(parsed.gen3BattleFrontierWinStreaks?.tower).toEqual({ current: 21, record: 77 });
      expect(parsed.gen3BattleFrontierSymbols?.tower).toEqual({ silver: true, gold: true });
    });
  });

  describe('Ruby/Sapphire (ruby-vithuang.sav)', () => {
    it('reads RS NPC Trades, TM Event Flags, Trick House, Berry Trees (0x1608), and Hidden Items (0x1220+0x4b) and omits Emerald-only Weather Anomaly', () => {
      const ruby = parseGen3(loadFixtureView('tests/fixtures/ruby-vithuang.sav'), 'ruby');

      // NPC Trades at SaveBlock1 0x1220 + 19 (byte: 0x83 -> bit 1 Rustboro=true)
      expect(ruby.gen3NPCTrades).toEqual({
        RUSTBORO: true,
        PACIFIDLOG: false,
        FORTREE: false,
        BATTLE_FRONTIER: false,
      });

      // TM Event Flags at SaveBlock1 0x1220
      expect(ruby.gen3TMEventFlags?.['TM31_BRICK_BREAK']).toBe(false);
      expect(ruby.gen3TMEventFlags?.['TM39_ROCK_TOMB']).toBe(true);
      expect(ruby.gen3TMEventFlags?.['TM08_BULK_UP']).toBe(true);

      // Trick House at SaveBlock1 RS vars 0x1340 + 0x88 (level=1) & flags 0x1220 (landmark=false)
      expect(ruby.gen3TrickHouse?.level).toBe(1);
      expect(ruby.gen3TrickHouse?.landmarkFlag).toBe(false);

      // Berry Trees at SaveBlock1 RS 0x1608 (NOT Emerald 0x169c)
      expect(ruby.gen3BerryPatches?.length).toBe(128);
      expect(ruby.gen3BerryPatches?.[5]).toMatchObject({
        itemId: 1,
        growthStage: 4,
        minutesUntilNextStage: 43,
      });
      expect(ruby.gen3BerryPatches?.[14]).toMatchObject({
        itemId: 23,
        growthStage: 5,
        minutesUntilNextStage: 720,
      });

      // Hidden Item Flags at SaveBlock1 RS 0x1220 + 0x4b (bit-0 aligned)
      expect(ruby.hiddenItemFlags?.length).toBe(14);
      expect(Array.from(ruby.hiddenItemFlags?.slice(0, 4) ?? [])).toEqual([0x02, 0x08, 0x00, 0x30]);

      // Abnormal Weather (VAR_ABNORMAL_WEATHER_LOCATION) is Emerald-only
      expect(ruby.gen3WeatherAnomaly).toBeUndefined();
    });

    it('reads patched RS Static Encounters and Trick House from RS SaveBlock1 bases (0x1220 / 0x1340)', () => {
      const patched = patchGen3Save('tests/fixtures/ruby-vithuang.sav', {
        gameVersion: 'ruby',
        saveBlock1Writes: [
          // RS Groudon/Kyogre flag at 0x1220 + 0x0e bit 1
          { logicalOffset: 0x1220 + RS_GROUDON_KYOGRE_BYTE, bytes: [1 << RS_GROUDON_KYOGRE_BIT] },
          // RS Trick House level var (0x1340 + 0x44 * 2 = 0x13c8)
          { logicalOffset: 0x13c8, bytes: u16le(5) },
          // RS FLAG_LANDMARK_TRICK_HOUSE = 0x8a2 -> 0x1220 + 0x114 bit 2
          { logicalOffset: 0x1220 + 0x114, bytes: [1 << 2] },
        ],
      });

      const parsed = parseGen3(new DataView(patched.buffer, patched.byteOffset, patched.byteLength), 'ruby');
      const staticEncounters = parsed.gen3StaticEncounters as Gen3RSStaticEncounters;

      expect(staticEncounters.groudonKyogre).toBe(true);
      expect(parsed.gen3TrickHouse?.level).toBe(5);
      expect(parsed.gen3TrickHouse?.landmarkFlag).toBe(true);
    });

    it('reads RS Contest Master museum portraits from 0x2dfc and ignores Emerald offset 0x2e90', () => {
      const emeraldOffsetOnly = patchGen3Save('tests/fixtures/ruby-vithuang-2.sav', {
        gameVersion: 'ruby',
        saveBlock1Writes: [0, 1, 2, 3, 4].map((i) => ({
          logicalOffset: 0x2e90 + (8 + i) * 32 + 8,
          bytes: u16le(25),
        })),
      });
      const emeraldParsed = parseGen3(
        new DataView(emeraldOffsetOnly.buffer, emeraldOffsetOnly.byteOffset, emeraldOffsetOnly.byteLength),
        'ruby',
      );
      expect(emeraldParsed.gen3TrainerCard?.hasContestMaster).toBe(false);

      const rsPatched = patchGen3Save('tests/fixtures/ruby-vithuang-2.sav', {
        gameVersion: 'ruby',
        saveBlock1Writes: [0, 1, 2, 3, 4].map((i) => ({
          logicalOffset: 0x2dfc + (8 + i) * 32 + 8,
          bytes: u16le(25),
        })),
      });
      const rsParsed = parseGen3(new DataView(rsPatched.buffer, rsPatched.byteOffset, rsPatched.byteLength), 'ruby');
      expect(rsParsed.gen3TrainerCard?.hasContestMaster).toBe(true);
    });
  });

  describe('FireRed/LeafGreen (firered.sav)', () => {
    it('reads FRLG Move Tutors, NPC Trades, TM Event Flags, Static Encounters, and Hidden Items from 0x0ee0 and omits Hoenn-only fields', () => {
      const firered = parseGen3(loadFixtureView('tests/fixtures/firered.sav'), 'firered');

      // Move Tutors at SaveBlock1 0x0ee0 + 0x58..0x5c (bytes: 00 80 60 35 0c; byte1=0x00, byte2=0x80, byte3=0x60(+0x5b=0x35), byte4=0x0c)
      expect(firered.gen3MoveTutors).toEqual({
        doubleEdge: false,
        thunderWave: false,
        rockSlide: false,
        explosion: false,
        megaPunch: false,
        megaKick: false,
        dreamEater: false,
        softBoiled: false,
        substitute: false,
        swordsDance: false,
        seismicToss: false,
        counter: false,
        metronome: false,
        mimic: false,
        bodySlam: false,
        frenzyPlant: false,
        blastBurn: false,
        hydroCannon: false,
      });

      // NPC Trades at SaveBlock1 0x0ee0 + 73..78 (bytes: 65 f5 4b b8 7f 26)
      expect(firered.gen3NPCTrades).toEqual({
        MIMIEN: true, // 0x248 -> byte 73 (0x65) bit 0 = 1
        ZYNX: true, // 0x24a -> byte 73 (0x65) bit 2 = 1
        MS_NIDO: false, // 0x24b -> byte 73 (0x65) bit 3 = 0
        CH_DING: true, // 0x24d -> byte 73 (0x65) bit 5 = 1
        NINA: false, // 0x251 -> byte 74 (0xf5) bit 1 = 0
        MARC: true, // 0x257 -> byte 74 (0xf5) bit 7 = 1
        ESPHERE: false, // 0x274 -> byte 78 (0x26) bit 4 = 0
        TANGENY: true, // 0x275 -> byte 78 (0x26) bit 5 = 1
        SEELOR: false, // 0x276 -> byte 78 (0x26) bit 6 = 0
      });

      // TM Event Flags at SaveBlock1 0x0ee0
      expect(firered.gen3TMEventFlags?.['TM39_ROCK_TOMB']).toBe(true);
      expect(firered.gen3TMEventFlags?.['TM34_SHOCK_WAVE']).toBe(true);
      expect(firered.gen3TMEventFlags?.['TM03_WATER_PULSE']).toBe(true);

      // Static Encounters at SaveBlock1 0x0ee0 + 0x57
      const staticEncounters = firered.gen3StaticEncounters as Gen3FRLGStaticEncounters;
      expect(staticEncounters.mewtwo).toBe(true);
      expect(staticEncounters.moltres).toBe(false);
      expect(staticEncounters.articuno).toBe(false);
      expect(staticEncounters.zapdos).toBe(false);

      // Hidden Item Flags at SaveBlock1 0x0ee0 + 0x7d (24 bytes, bit-0 aligned)
      expect(firered.hiddenItemFlags?.length).toBe(24);
      expect(Array.from(firered.hiddenItemFlags?.slice(0, 4) ?? [])).toEqual([0x04, 0x00, 0x00, 0x00]);

      // Hoenn-only fields must NOT be parsed on FRLG
      expect(firered.gen3BerryPatches).toBeUndefined();
      expect(firered.gen3TrickHouse).toBeUndefined();
      expect(firered.gen3WeatherAnomaly).toBeUndefined();
      expect(firered.gen3VolcanicAsh).toBeUndefined();
      expect(firered.mirageIslandValue).toBeUndefined();
    });
  });
});
