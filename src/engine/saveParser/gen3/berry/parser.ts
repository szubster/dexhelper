import type { GameVersion } from '../../parsers/common';
import type { Gen3BerryTree } from './types';

// SaveBlock1.berryTrees (pret/pokeemerald & pret/pokeruby include/global.h)
const BERRY_TREES_OFFSET_EMERALD = 0x169c;
const BERRY_TREES_OFFSET_RS = 0x1608;
export const BERRY_TREES_COUNT = 128;
export const BERRY_TREE_STRUCT_SIZE = 8;

export function getGen3BerryTreesOffset(gameVersion: GameVersion): number {
  return gameVersion === 'emerald' ? BERRY_TREES_OFFSET_EMERALD : BERRY_TREES_OFFSET_RS;
}

export function parseGen3BerryTrees(
  saveBlock1: DataView,
  sectionOffset: number,
  gameVersion: GameVersion,
): Gen3BerryTree[] {
  const trees: Gen3BerryTree[] = [];
  const berryTreesOffset = getGen3BerryTreesOffset(gameVersion);

  try {
    for (let i = 0; i < BERRY_TREES_COUNT; i++) {
      const offset = sectionOffset + berryTreesOffset + i * BERRY_TREE_STRUCT_SIZE;

      const berryId = saveBlock1.getUint8(offset + 0);
      const stageAndStop = saveBlock1.getUint8(offset + 1);
      const stage = stageAndStop & 0x7f;
      const stopGrowth = (stageAndStop & 0x80) >> 7;
      const minutesUntilNextStage = saveBlock1.getUint16(offset + 2, true);
      const berryYield = saveBlock1.getUint8(offset + 4);

      const misc = saveBlock1.getUint8(offset + 5);
      const regrowthCount = misc & 0x0f;
      const watered1 = (misc & 0x10) >> 4;
      const watered2 = (misc & 0x20) >> 5;
      const watered3 = (misc & 0x40) >> 6;
      const watered4 = (misc & 0x80) >> 7;

      trees.push({
        itemId: berryId,
        growthStage: stage,
        growthStopped: stopGrowth,
        minutesUntilNextStage,
        berryYield,
        regrowthCount,
        isWateredStage1: watered1,
        isWateredStage2: watered2,
        isWateredStage3: watered3,
        isWateredStage4: watered4,
      });
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }

  return trees;
}
