/**
 * Canonical SaveBlock1 logical base offsets for Gen 3 event flags and script variables.
 * Verified against pret/pokeemerald, pret/pokeruby, and pret/pokefirered `include/global.h`.
 */
export const GEN3_EMERALD_EVENT_FLAGS_OFFSET = 0x1270;
export const GEN3_RS_EVENT_FLAGS_OFFSET = 0x1220;
export const GEN3_FRLG_EVENT_FLAGS_OFFSET = 0x0ee0;

export const GEN3_EMERALD_VARS_OFFSET = 0x139c;
export const GEN3_RS_VARS_OFFSET = 0x1340;
export const GEN3_FRLG_VARS_OFFSET = 0x1000;

export function getGen3EventFlagsOffset(gameVersion: string): number {
  if (gameVersion === 'emerald') return GEN3_EMERALD_EVENT_FLAGS_OFFSET;
  if (gameVersion === 'firered' || gameVersion === 'leafgreen') return GEN3_FRLG_EVENT_FLAGS_OFFSET;
  return GEN3_RS_EVENT_FLAGS_OFFSET;
}

export function getGen3VarsOffset(gameVersion: string): number {
  if (gameVersion === 'emerald') return GEN3_EMERALD_VARS_OFFSET;
  if (gameVersion === 'firered' || gameVersion === 'leafgreen') return GEN3_FRLG_VARS_OFFSET;
  return GEN3_RS_VARS_OFFSET;
}
