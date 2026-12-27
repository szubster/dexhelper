import type { GameVersion } from '../../parsers/common';
import { getGen3EventFlagsOffset, getGen3VarsOffset } from '../offsets';

export interface Gen3TrickHouse {
  level: number;
  entranceState: number;
  enterFromCorridor: number;
  prizePickup: number;
  puzzles: {
    puzzle1: number;
    puzzle2: number;
    puzzle3: number;
    puzzle4: number;
    puzzle5: number;
    puzzle6: number;
    puzzle7: number;
    puzzle8: number;
  };
  landmarkFlag: boolean;
}

const VARS_START_ID = 0x4000;
const BYTES_PER_VAR = 2;
const BITS_PER_BYTE = 8;

const VAR_TRICK_HOUSE_LEVEL_ID = 0x4044;
const VAR_TRICK_HOUSE_ENTRANCE_STATE_ID = 0x40a7;
const VAR_TRICK_HOUSE_ENTER_FROM_CORRIDOR_ID = 0x40b5;
const VAR_TRICK_HOUSE_PRIZE_PICKUP_ID = 0x40c1;
const VAR_TRICK_HOUSE_PUZZLE_1_STATE_ID = 0x40ab;
const VAR_TRICK_HOUSE_PUZZLE_2_STATE_ID = 0x40ac;
const VAR_TRICK_HOUSE_PUZZLE_3_STATE_ID = 0x40ad;
const VAR_TRICK_HOUSE_PUZZLE_4_STATE_ID = 0x40ae;
const VAR_TRICK_HOUSE_PUZZLE_5_STATE_ID = 0x40af;
const VAR_TRICK_HOUSE_PUZZLE_6_STATE_ID = 0x40b0;
const VAR_TRICK_HOUSE_PUZZLE_7_STATE_ID = 0x40b1;
const VAR_TRICK_HOUSE_PUZZLE_8_STATE_ID = 0x40b2;

const FLAG_LANDMARK_TRICK_HOUSE = 0x8a2;
export const FLAG_LANDMARK_TRICK_HOUSE_BIT = FLAG_LANDMARK_TRICK_HOUSE % BITS_PER_BYTE;

export function getTrickHouseOffsets(gameVersion: GameVersion) {
  const varsOffset = getGen3VarsOffset(gameVersion);
  const flagsOffset = getGen3EventFlagsOffset(gameVersion);
  const varOffset = (varId: number) => varsOffset + (varId - VARS_START_ID) * BYTES_PER_VAR;

  return {
    level: varOffset(VAR_TRICK_HOUSE_LEVEL_ID),
    entranceState: varOffset(VAR_TRICK_HOUSE_ENTRANCE_STATE_ID),
    enterFromCorridor: varOffset(VAR_TRICK_HOUSE_ENTER_FROM_CORRIDOR_ID),
    prizePickup: varOffset(VAR_TRICK_HOUSE_PRIZE_PICKUP_ID),
    puzzle1: varOffset(VAR_TRICK_HOUSE_PUZZLE_1_STATE_ID),
    puzzle2: varOffset(VAR_TRICK_HOUSE_PUZZLE_2_STATE_ID),
    puzzle3: varOffset(VAR_TRICK_HOUSE_PUZZLE_3_STATE_ID),
    puzzle4: varOffset(VAR_TRICK_HOUSE_PUZZLE_4_STATE_ID),
    puzzle5: varOffset(VAR_TRICK_HOUSE_PUZZLE_5_STATE_ID),
    puzzle6: varOffset(VAR_TRICK_HOUSE_PUZZLE_6_STATE_ID),
    puzzle7: varOffset(VAR_TRICK_HOUSE_PUZZLE_7_STATE_ID),
    puzzle8: varOffset(VAR_TRICK_HOUSE_PUZZLE_8_STATE_ID),
    landmarkFlagByte: flagsOffset + Math.floor(FLAG_LANDMARK_TRICK_HOUSE / BITS_PER_BYTE),
  };
}

export function parseTrickHouse(view: DataView, saveBlock1Offset: number, gameVersion: GameVersion): Gen3TrickHouse {
  try {
    const offsets = getTrickHouseOffsets(gameVersion);
    const level = view.getUint16(saveBlock1Offset + offsets.level, true);
    const entranceState = view.getUint16(saveBlock1Offset + offsets.entranceState, true);
    const enterFromCorridor = view.getUint16(saveBlock1Offset + offsets.enterFromCorridor, true);
    const prizePickup = view.getUint16(saveBlock1Offset + offsets.prizePickup, true);

    const puzzle1 = view.getUint16(saveBlock1Offset + offsets.puzzle1, true);
    const puzzle2 = view.getUint16(saveBlock1Offset + offsets.puzzle2, true);
    const puzzle3 = view.getUint16(saveBlock1Offset + offsets.puzzle3, true);
    const puzzle4 = view.getUint16(saveBlock1Offset + offsets.puzzle4, true);
    const puzzle5 = view.getUint16(saveBlock1Offset + offsets.puzzle5, true);
    const puzzle6 = view.getUint16(saveBlock1Offset + offsets.puzzle6, true);
    const puzzle7 = view.getUint16(saveBlock1Offset + offsets.puzzle7, true);
    const puzzle8 = view.getUint16(saveBlock1Offset + offsets.puzzle8, true);

    const flagByte = view.getUint8(saveBlock1Offset + offsets.landmarkFlagByte);
    const landmarkFlag = (flagByte & (1 << FLAG_LANDMARK_TRICK_HOUSE_BIT)) !== 0;

    return {
      level,
      entranceState,
      enterFromCorridor,
      prizePickup,
      puzzles: {
        puzzle1,
        puzzle2,
        puzzle3,
        puzzle4,
        puzzle5,
        puzzle6,
        puzzle7,
        puzzle8,
      },
      landmarkFlag,
    };
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error('The save file is corrupted or incomplete.');
    }
    throw error;
  }
}
