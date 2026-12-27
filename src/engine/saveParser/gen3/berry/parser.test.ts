import { describe, expect, it } from 'vitest';
import { BERRY_TREE_LOCATIONS } from '../../../gen3/berryPatches/berryLocations';
import { BERRY_TREES_COUNT, getGen3BerryTreesOffset, parseGen3BerryTrees } from './parser';

describe('parseGen3BerryTrees', () => {
  it('correctly parses berry trees for Emerald (0x169c)', () => {
    const buffer = new ArrayBuffer(0x2000);
    const view = new DataView(buffer);

    const offset = getGen3BerryTreesOffset('emerald');
    view.setUint8(offset + 0, 15); // berryId
    view.setUint8(offset + 1, 3 | (1 << 7)); // stage 3, stopGrowth 1
    view.setUint16(offset + 2, 120, true); // minutesUntilNextStage 120
    view.setUint8(offset + 4, 2); // berryYield 2
    view.setUint8(offset + 5, 5 | (1 << 4) | (0 << 5) | (1 << 6) | (0 << 7)); // regrowth 5, watered1 1, watered3 1

    const trees = parseGen3BerryTrees(view, 0, 'emerald');

    expect(trees.length).toBe(BERRY_TREES_COUNT);
    expect(trees[0]).toEqual({
      itemId: 15,
      growthStage: 3,
      growthStopped: 1,
      minutesUntilNextStage: 120,
      berryYield: 2,
      regrowthCount: 5,
      isWateredStage1: 1,
      isWateredStage2: 0,
      isWateredStage3: 1,
      isWateredStage4: 0,
    });

    // Check an empty tree
    expect(trees[1]).toEqual({
      itemId: 0,
      growthStage: 0,
      growthStopped: 0,
      minutesUntilNextStage: 0,
      berryYield: 0,
      regrowthCount: 0,
      isWateredStage1: 0,
      isWateredStage2: 0,
      isWateredStage3: 0,
      isWateredStage4: 0,
    });
  });

  it('correctly parses berry trees for Ruby/Sapphire (0x1608)', () => {
    const buffer = new ArrayBuffer(0x2000);
    const view = new DataView(buffer);

    const offset = getGen3BerryTreesOffset('ruby');
    expect(offset).toBe(0x1608);
    view.setUint8(offset + 0, 23); // berryId
    view.setUint8(offset + 1, 5); // stage 5
    view.setUint16(offset + 2, 720, true); // minutesUntilNextStage

    const trees = parseGen3BerryTrees(view, 0, 'ruby');

    expect(trees[0]).toMatchObject({
      itemId: 23,
      growthStage: 5,
      minutesUntilNextStage: 720,
    });
  });

  it('throws "The save file is corrupted or incomplete." on RangeError', () => {
    const buffer = new ArrayBuffer(100); // Too small
    const view = new DataView(buffer);

    expect(() => parseGen3BerryTrees(view, 0, 'emerald')).toThrow('The save file is corrupted or incomplete.');
  });

  it('correctly maps specific berry tree indices to locations', () => {
    expect(BERRY_TREE_LOCATIONS[0]).toBe('Route 102');
    expect(BERRY_TREE_LOCATIONS[88]).toBe('Route 123');
  });
});
