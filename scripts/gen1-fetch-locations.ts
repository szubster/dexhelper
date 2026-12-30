/**
 * @module gen1-fetch-locations
 *
 * Generates canonical Gen 1 (Kanto) ROM map IDs, overworld/dungeon connections,
 * and indoor-to-parent mappings directly from the `pret/pokered` decompilation.
 *
 * **Why this is necessary:**
 * Hand-maintained hex keys in `scripts/data/gen1/mapping.ts` previously skipped
 * `ROUTE_3` (`0x0e`), shifting Routes 4–25 down by 1, misassigning dungeon IDs,
 * scrambling connection edges, and colliding `INDOOR_TO_PARENT_MAP` entries with
 * dungeons. Keying PokeAPI `location-area` IDs by canonical `pokered` constant
 * names prevents ID drift completely.
 *
 * **Usage:**
 * - `pnpm run data:gen-gen1-maps` (clones `pret/pokered` shallowly to a temp dir)
 * - `POKERED_DIR=/path/to/pokered pnpm run data:gen-gen1-maps` (reuses local checkout)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const POKERED_REPO_URL = 'https://github.com/pret/pokered.git';
const OUTPUT_PATH = 'scripts/data/gen1/mapping.ts';

/**
 * Canonical `pret/pokered` map constant -> PokeAPI `location-area` ID.
 * Keyed by ROM constant name (never raw hex ID) so `constants/map_constants.asm`
 * remains the single source of truth for numeric map IDs.
 */
const GEN1_MAP_POKEAPI_AIDS: Record<string, number> = {
  // Towns & Cities
  PALLET_TOWN: 285,
  VIRIDIAN_CITY: 280,
  PEWTER_CITY: 1200,
  CERULEAN_CITY: 281,
  LAVENDER_TOWN: 1201,
  VERMILION_CITY: 282,
  CELADON_CITY: 283,
  FUCHSIA_CITY: 284,
  CINNABAR_ISLAND: 279,
  INDIGO_PLATEAU: 1202,
  SAFFRON_CITY: 1203,

  // Routes (0x0c..0x24)
  ROUTE_1: 295,
  ROUTE_2: 296,
  ROUTE_3: 297,
  ROUTE_4: 298,
  ROUTE_5: 299,
  ROUTE_6: 300,
  ROUTE_7: 301,
  ROUTE_8: 302,
  ROUTE_9: 303,
  ROUTE_10: 304,
  ROUTE_11: 305,
  ROUTE_12: 276,
  ROUTE_13: 306,
  ROUTE_14: 307,
  ROUTE_15: 308,
  ROUTE_16: 309,
  ROUTE_17: 310,
  ROUTE_18: 311,
  ROUTE_19: 277,
  ROUTE_20: 278,
  ROUTE_21: 312,
  ROUTE_22: 313,
  ROUTE_23: 329,
  ROUTE_24: 314,
  ROUTE_25: 315,

  // Wild-encounter dungeons
  VIRIDIAN_FOREST: 321,
  MT_MOON_1F: 290,
  MT_MOON_B1F: 326,
  MT_MOON_B2F: 327,
  ROCK_TUNNEL_1F: 293,
  ROCK_TUNNEL_B1F: 328,
  POWER_PLANT: 330,
  VICTORY_ROAD_1F: 331,
  VICTORY_ROAD_2F: 332,
  VICTORY_ROAD_3F: 333,
  POKEMON_TOWER_3F: 336,
  POKEMON_TOWER_4F: 337,
  POKEMON_TOWER_5F: 338,
  POKEMON_TOWER_6F: 339,
  POKEMON_TOWER_7F: 340,
  SEAFOAM_ISLANDS_1F: 258,
  SEAFOAM_ISLANDS_B1F: 259,
  SEAFOAM_ISLANDS_B2F: 260,
  SEAFOAM_ISLANDS_B3F: 261,
  SEAFOAM_ISLANDS_B4F: 262,
  POKEMON_MANSION_1F: 341,
  POKEMON_MANSION_2F: 342,
  POKEMON_MANSION_3F: 343,
  POKEMON_MANSION_B1F: 344,
  DIGLETTS_CAVE: 317,
  SAFARI_ZONE_EAST: 346,
  SAFARI_ZONE_NORTH: 347,
  SAFARI_ZONE_WEST: 348,
  SAFARI_ZONE_CENTER: 345,
  CERULEAN_CAVE_1F: 323,
  CERULEAN_CAVE_2F: 324,
  CERULEAN_CAVE_B1F: 325,
};

/**
 * Cross-region links connecting Kanto (Gen 1) to Johto (Gen 2) encoded IDs.
 */
const CROSS_REGION_CONNECTIONS: Record<string, number[]> = {
  VERMILION_CITY: [0x0307], // Olivine City (S.S. Aqua)
  SAFFRON_CITY: [0x0306], // Goldenrod City (Magnet Train)
  ROUTE_22: [0x1801], // Route 26
};

const DISPLAY_NAME_OVERRIDES: Record<string, string> = {
  MT_MOON_1F: 'Mt. Moon 1F',
  MT_MOON_B1F: 'Mt. Moon B1F',
  MT_MOON_B2F: 'Mt. Moon B2F',
  ROCK_TUNNEL_1F: 'Rock Tunnel 1F',
  ROCK_TUNNEL_B1F: 'Rock Tunnel B1F',
  VICTORY_ROAD_1F: 'Victory Road 1F',
  VICTORY_ROAD_2F: 'Victory Road 2F',
  VICTORY_ROAD_3F: 'Victory Road 3F',
  POKEMON_TOWER_3F: 'Pokémon Tower 3F',
  POKEMON_TOWER_4F: 'Pokémon Tower 4F',
  POKEMON_TOWER_5F: 'Pokémon Tower 5F',
  POKEMON_TOWER_6F: 'Pokémon Tower 6F',
  POKEMON_TOWER_7F: 'Pokémon Tower 7F',
  SEAFOAM_ISLANDS_1F: 'Seafoam Islands 1F',
  SEAFOAM_ISLANDS_B1F: 'Seafoam Islands B1F',
  SEAFOAM_ISLANDS_B2F: 'Seafoam Islands B2F',
  SEAFOAM_ISLANDS_B3F: 'Seafoam Islands B3F',
  SEAFOAM_ISLANDS_B4F: 'Seafoam Islands B4F',
  POKEMON_MANSION_1F: 'Pokémon Mansion 1F',
  POKEMON_MANSION_2F: 'Pokémon Mansion 2F',
  POKEMON_MANSION_3F: 'Pokémon Mansion 3F',
  POKEMON_MANSION_B1F: 'Pokémon Mansion B1F',
  DIGLETTS_CAVE: "Diglett's Cave",
  CERULEAN_CAVE_1F: 'Cerulean Cave 1F',
  CERULEAN_CAVE_2F: 'Cerulean Cave 2F',
  CERULEAN_CAVE_B1F: 'Cerulean Cave B1F',
};

function formatMapName(constName: string): string {
  const override = DISPLAY_NAME_OVERRIDES[constName];
  if (override) return override;
  return constName
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function formatHex(id: number): string {
  if (id > 0xff) {
    return `0x${id.toString(16).padStart(4, '0')}`;
  }
  return `0x${id.toString(16).padStart(2, '0')}`;
}

function parseMapConstants(pokeredDir: string): { constToId: Map<string, number>; idToConst: Map<number, string> } {
  const content = fs.readFileSync(path.join(pokeredDir, 'constants/map_constants.asm'), 'utf-8');
  const constToId = new Map<string, number>();
  const idToConst = new Map<number, string>();

  let currentId = 0;
  for (const line of content.split('\n')) {
    const uncommented = line.split(';')[0] ?? '';
    if (/\bconst_def\b/.test(uncommented)) {
      currentId = 0;
      continue;
    }
    const match = uncommented.match(/^\s*map_const\s+(\w+),/);
    if (match?.[1]) {
      const name = match[1];
      constToId.set(name, currentId);
      idToConst.set(currentId, name);
      currentId++;
    }
  }

  return { constToId, idToConst };
}

function parseHeaderConnections(pokeredDir: string, constToId: Map<string, number>): Map<number, Set<number>> {
  const headersDir = path.join(pokeredDir, 'data/maps/headers');
  const connections = new Map<number, Set<number>>();

  for (const file of fs.readdirSync(headersDir).sort()) {
    if (!file.endsWith('.asm')) continue;
    const content = fs.readFileSync(path.join(headersDir, file), 'utf-8');
    const headerMatch = content.match(/^\s*map_header\s+\w+,\s*(\w+),/m);
    if (!headerMatch?.[1]) continue;
    const mapId = constToId.get(headerMatch[1]);
    if (mapId === undefined) continue;

    const neighbors = new Set<number>();
    for (const match of content.matchAll(/^\s*connection\s+\w+,\s*\w+,\s*(\w+),/gm)) {
      const targetConst = match[1];
      if (!targetConst) continue;
      const targetId = constToId.get(targetConst);
      if (targetId === undefined) {
        throw new Error(`Unknown connection target constant ${targetConst} in ${file}`);
      }
      neighbors.add(targetId);
    }
    connections.set(mapId, neighbors);
  }

  for (const [id, targets] of connections.entries()) {
    for (const target of targets) {
      if (!connections.get(target)?.has(id)) {
        throw new Error(`Asymmetric header connection: ${formatHex(id)} -> ${formatHex(target)}`);
      }
    }
  }

  return connections;
}

function parseWarpGraph(pokeredDir: string, constToId: Map<string, number>): Map<number, Set<number>> {
  const objectsDir = path.join(pokeredDir, 'data/maps/objects');
  const rawWarps = new Map<number, string[]>();
  const lastMapOwners = new Map<number, Set<number>>();

  const isOutdoor = (id: number) => id <= 0x24 && id !== 0x0b;

  for (const file of fs.readdirSync(objectsDir).sort()) {
    if (!file.endsWith('.asm')) continue;
    const content = fs.readFileSync(path.join(objectsDir, file), 'utf-8');
    const ownerMatch = content.match(/^\s*def_warps_to\s+(\w+)/m);
    if (!ownerMatch?.[1]) continue;
    const mapId = constToId.get(ownerMatch[1]);
    if (mapId === undefined) continue;

    const dests: string[] = [];
    for (const match of content.matchAll(/^\s*warp_event\s+\d+,\s*\d+,\s*(\w+),/gm)) {
      if (match[1]) dests.push(match[1]);
    }
    rawWarps.set(mapId, dests);

    if (isOutdoor(mapId)) {
      for (const destConst of dests) {
        const destId = constToId.get(destConst);
        if (destId === undefined) continue;
        let owners = lastMapOwners.get(destId);
        if (!owners) {
          owners = new Set<number>();
          lastMapOwners.set(destId, owners);
        }
        owners.add(mapId);
      }
    }
  }

  const adj = new Map<number, Set<number>>();
  const addEdge = (a: number, b: number) => {
    if (a === b) return;
    let setA = adj.get(a);
    if (!setA) {
      setA = new Set<number>();
      adj.set(a, setA);
    }
    setA.add(b);
    let setB = adj.get(b);
    if (!setB) {
      setB = new Set<number>();
      adj.set(b, setB);
    }
    setB.add(a);
  };

  for (const [mapId, dests] of rawWarps.entries()) {
    for (const destConst of dests) {
      if (destConst === 'LAST_MAP') {
        const owners = lastMapOwners.get(mapId);
        if (owners) {
          for (const owner of owners) {
            addEdge(mapId, owner);
          }
        }
        continue;
      }
      const destId = constToId.get(destConst);
      if (destId !== undefined) {
        addEdge(mapId, destId);
      }
    }
  }

  return adj;
}

function generate(pokeredDir: string): void {
  const { constToId, idToConst } = parseMapConstants(pokeredDir);
  const headerConns = parseHeaderConnections(pokeredDir, constToId);
  const warpAdj = parseWarpGraph(pokeredDir, constToId);

  const primaryIds = new Set<number>();
  const primaryIdToConst = new Map<number, string>();
  for (const constName of Object.keys(GEN1_MAP_POKEAPI_AIDS)) {
    const id = constToId.get(constName);
    if (id === undefined) {
      throw new Error(`Constant ${constName} not found in pret/pokered constants/map_constants.asm`);
    }
    if (primaryIds.has(id)) {
      throw new Error(`Duplicate Gen 1 map ID ${formatHex(id)} for ${constName}`);
    }
    primaryIds.add(id);
    primaryIdToConst.set(id, constName);
  }

  // Build symmetric connections among GEN1_MAPS nodes:
  // 1) Overworld header connections
  // 2) Direct warp edges between GEN1_MAPS nodes (e.g. dungeon floor-to-floor links)
  // 3) Shortest warp path from each dungeon node through non-primary intermediate maps
  //    (e.g. gates, lobby floors, Pokémon Tower 1F-2F) to the nearest primary node(s)
  const mapConnections = new Map<number, Set<number>>();
  const addConn = (a: number, b: number) => {
    if (a === b) return;
    let setA = mapConnections.get(a);
    if (!setA) {
      setA = new Set<number>();
      mapConnections.set(a, setA);
    }
    setA.add(b);
    let setB = mapConnections.get(b);
    if (!setB) {
      setB = new Set<number>();
      mapConnections.set(b, setB);
    }
    setB.add(a);
  };

  for (const id of primaryIds) {
    mapConnections.set(id, new Set<number>());
  }

  for (const id of primaryIds) {
    const hdr = headerConns.get(id);
    if (hdr) {
      for (const target of hdr) {
        if (primaryIds.has(target)) {
          addConn(id, target);
        }
      }
    }
  }

  // Connect dungeons to adjacent primary floors and nearest outdoor/primary map(s) via non-primary warps
  for (const id of primaryIds) {
    if (id <= 0x24) continue;
    const directNeighbors = warpAdj.get(id);
    if (!directNeighbors) continue;

    for (const neighbor of directNeighbors) {
      if (primaryIds.has(neighbor)) {
        addConn(id, neighbor);
      }
    }

    // BFS strictly through non-primary indoor maps to reach outdoor town/route entrance(s)
    // (handles multi-exit tunnels like Diglett's Cave and gate/lobby connectors like Safari Zone).
    const visited = new Set<number>([id]);
    let frontier: number[] = [...directNeighbors].filter((n) => !primaryIds.has(n));
    for (const n of frontier) visited.add(n);

    while (frontier.length > 0) {
      const nextFrontier: number[] = [];
      for (const curr of frontier) {
        const currNeighbors = warpAdj.get(curr);
        if (!currNeighbors) continue;
        for (const next of currNeighbors) {
          if (visited.has(next)) continue;
          if (next <= 0x24 && primaryIds.has(next)) {
            addConn(id, next);
            visited.add(next);
          } else if (!primaryIds.has(next)) {
            visited.add(next);
            nextFrontier.push(next);
          }
        }
      }
      frontier = nextFrontier;
    }
  }

  // Multi-source BFS from all primary maps through warp edges to resolve every
  // non-primary indoor map (houses, Poké Centers, gyms, gates, Silph Co., etc.)
  // to its nearest GEN1_MAPS parent (zero overlap with GEN1_MAPS keys).
  const indoorToParent = new Map<number, number>();
  const queue: number[] = [...primaryIds].sort((a, b) => a - b);
  const resolved = new Map<number, number>();
  for (const id of queue) resolved.set(id, id);

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr === undefined) continue;
    const rootParent = resolved.get(curr);
    if (rootParent === undefined) continue;
    const neighbors = warpAdj.get(curr);
    if (!neighbors) continue;
    for (const next of [...neighbors].sort((a, b) => a - b)) {
      if (resolved.has(next)) continue;
      resolved.set(next, rootParent);
      indoorToParent.set(next, rootParent);
      queue.push(next);
    }
  }

  // Emit formatted TypeScript module
  const sortedPrimaryIds = [...primaryIds].sort((a, b) => a - b);
  const mapLines: string[] = [];
  for (const id of sortedPrimaryIds) {
    const constName = primaryIdToConst.get(id)!;
    const aid = GEN1_MAP_POKEAPI_AIDS[constName]!;
    const name = formatMapName(constName);
    const localConns = [...(mapConnections.get(id) ?? [])].sort((a, b) => a - b);
    const crossConns = CROSS_REGION_CONNECTIONS[constName] ?? [];
    const allConns = [...localConns, ...crossConns].map(formatHex).join(', ');
    const escapedName = name.includes("'") ? JSON.stringify(name) : `'${name}'`;
    mapLines.push(
      `  ${formatHex(id)}: { id: ${formatHex(id)}, aid: ${aid}, name: ${escapedName}, connections: [${allConns}] },`,
    );
  }

  const indoorLines: string[] = [];
  for (const [childId, parentId] of [...indoorToParent.entries()].sort((a, b) => a[0] - b[0])) {
    const childConst = idToConst.get(childId) ?? 'UNKNOWN';
    if (childConst.startsWith('UNUSED_')) continue;
    const parentConst = idToConst.get(parentId) ?? 'UNKNOWN';
    indoorLines.push(`  ${formatHex(childId)}: ${formatHex(parentId)}, // ${childConst} -> ${parentConst}`);
  }

  const output = `/**
 * Build-time mapping data for Gen 1 (Kanto).
 * Generated from \`pret/pokered\` by \`scripts/gen1-fetch-locations.ts\`.
 * Do not edit map IDs, connections, or parent links by hand.
 */

interface MapNode {
  id: number;
  aid: number;
  name: string;
  connections: number[];
}

export const GEN1_MAPS: Record<number, MapNode> = {
${mapLines.join('\n')}
};

export const INDOOR_TO_PARENT_MAP: Record<number, number> = {
${indoorLines.join('\n')}
};
`;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, output);
  console.log(
    `Generated ${OUTPUT_PATH}: ${sortedPrimaryIds.length} primary maps, ${indoorLines.length} indoor parent links.`,
  );
}

function main() {
  const envDir = process.env['POKERED_DIR'];
  if (envDir) {
    generate(envDir);
    return;
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dexhelper-pokered-'));
  try {
    console.log('Cloning pret/pokered (shallow)...');
    execFileSync('git', ['clone', '--depth', '1', POKERED_REPO_URL, tempDir], { stdio: 'inherit' });
    generate(tempDir);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
