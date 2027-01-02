/**
 * Formats standard version exclusive lockout message.
 */
export function formatVersionExclusiveReason(gameVersion: string): string {
  const capitalized = gameVersion.charAt(0).toUpperCase() + gameVersion.slice(1);
  return `This Pokémon is not available in ${capitalized}. Must be traded from another version.`;
}

/**
 * Type guard verifying `versionKey` is an own property of an exclusives map,
 * narrowing `string` to the map's key union while rejecting `Object.prototype` keys.
 */
export function isKnownVersion<K extends string>(
  exclusivesMap: Readonly<Record<K, unknown>>,
  versionKey: string,
): versionKey is K {
  return Object.hasOwn(exclusivesMap, versionKey);
}
