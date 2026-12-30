import type { SaveData } from '../engine/saveParser';

export interface SaveComparisonResult {
  save1Missing: number[];
  save2Missing: number[];
}

export interface TradePossibility {
  sourceSaveId: string;
  targetSaveId: string;
  speciesIds: number[];
}

export function compareSaves(save1: SaveData, save2: SaveData): SaveComparisonResult {
  return {
    save1Missing: [...save2.owned.difference(save1.owned)],
    save2Missing: [...save1.owned.difference(save2.owned)],
  };
}

export function findTradePossibilities(saves: Record<string, SaveData>): TradePossibility[] {
  const possibilities: TradePossibility[] = [];
  const saveIds = Object.keys(saves);

  for (let i = 0; i < saveIds.length; i++) {
    for (let j = 0; j < saveIds.length; j++) {
      if (i === j) continue;

      const sourceId = saveIds[i];
      const targetId = saveIds[j];

      if (!sourceId || !targetId) continue;

      const sourceSave = saves[sourceId];
      const targetSave = saves[targetId];

      if (sourceSave && targetSave) {
        const targetNeeds = [...sourceSave.owned.difference(targetSave.owned)];

        if (targetNeeds.length > 0) {
          possibilities.push({
            sourceSaveId: sourceId,
            targetSaveId: targetId,
            speciesIds: targetNeeds,
          });
        }
      }
    }
  }

  return possibilities;
}
