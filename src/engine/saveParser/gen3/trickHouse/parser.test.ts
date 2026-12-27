import { describe, expect, it } from 'vitest';
import { FLAG_LANDMARK_TRICK_HOUSE_BIT, getTrickHouseOffsets, parseTrickHouse } from './parser';

describe('parseTrickHouse', () => {
  it('correctly parses Trick House data for Emerald', () => {
    const buffer = new ArrayBuffer(0x3000);
    const view = new DataView(buffer);
    const saveBlock1Offset = 0x1000;
    const offsets = getTrickHouseOffsets('emerald');

    view.setUint16(saveBlock1Offset + offsets.level, 3, true);
    view.setUint16(saveBlock1Offset + offsets.entranceState, 1, true);
    view.setUint16(saveBlock1Offset + offsets.enterFromCorridor, 0, true);
    view.setUint16(saveBlock1Offset + offsets.prizePickup, 2, true);

    view.setUint16(saveBlock1Offset + offsets.puzzle1, 2, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle2, 2, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle3, 1, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle4, 0, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle5, 0, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle6, 0, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle7, 0, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle8, 0, true);

    view.setUint8(saveBlock1Offset + offsets.landmarkFlagByte, 1 << FLAG_LANDMARK_TRICK_HOUSE_BIT);

    const result = parseTrickHouse(view, saveBlock1Offset, 'emerald');

    expect(result).toEqual({
      level: 3,
      entranceState: 1,
      enterFromCorridor: 0,
      prizePickup: 2,
      puzzles: {
        puzzle1: 2,
        puzzle2: 2,
        puzzle3: 1,
        puzzle4: 0,
        puzzle5: 0,
        puzzle6: 0,
        puzzle7: 0,
        puzzle8: 0,
      },
      landmarkFlag: true,
    });
  });

  it('correctly parses Trick House data for Ruby/Sapphire using RS vars/flags offsets', () => {
    const buffer = new ArrayBuffer(0x3000);
    const view = new DataView(buffer);
    const saveBlock1Offset = 0x1000;
    const offsets = getTrickHouseOffsets('ruby');

    view.setUint16(saveBlock1Offset + offsets.level, 5, true);
    view.setUint16(saveBlock1Offset + offsets.puzzle4, 2, true);
    view.setUint8(saveBlock1Offset + offsets.landmarkFlagByte, 1 << FLAG_LANDMARK_TRICK_HOUSE_BIT);

    const result = parseTrickHouse(view, saveBlock1Offset, 'ruby');

    expect(result.level).toBe(5);
    expect(result.puzzles.puzzle4).toBe(2);
    expect(result.landmarkFlag).toBe(true);
  });

  it('correctly parses Trick House data with false landmark flag', () => {
    const buffer = new ArrayBuffer(0x3000);
    const view = new DataView(buffer);
    const saveBlock1Offset = 0x1000;
    const offsets = getTrickHouseOffsets('emerald');

    view.setUint16(saveBlock1Offset + offsets.level, 1, true);
    view.setUint8(saveBlock1Offset + offsets.landmarkFlagByte, 0);

    const result = parseTrickHouse(view, saveBlock1Offset, 'emerald');

    expect(result.landmarkFlag).toBe(false);
  });

  it('throws an error on corrupted save file', () => {
    const buffer = new ArrayBuffer(0x10);
    const view = new DataView(buffer);
    const saveBlock1Offset = 0x1000;

    expect(() => parseTrickHouse(view, saveBlock1Offset, 'emerald')).toThrow(
      'The save file is corrupted or incomplete.',
    );
  });
});
