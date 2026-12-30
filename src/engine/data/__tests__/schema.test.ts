import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEN1_MAPS, INDOOR_TO_PARENT_MAP } from '../../../../scripts/data/gen1/mapping';
import { GEN2_MAP_TO_AID } from '../../../../scripts/data/gen2/mapping';
import { ENCOUNTER_METHOD_MAP, type LocationAreaEncounters, type UnifiedLocation } from '../../../db/schema';
import gen1MapLocations from '../gen1/mapLocations.json';

function normalizeMapBaseName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.']/g, '')
    .replace(/\s+(?:B?\d+F|East|North|West|Center)$/i, '')
    .trim()
    .toLowerCase();
}

function loadJsonl<T>(relPath: string): T[] {
  const fullPath = path.join(process.cwd(), relPath);
  return fs
    .readFileSync(fullPath, 'utf-8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as T);
}

describe('schema', () => {
  describe('ENCOUNTER_METHOD_MAP', () => {
    it('should contain expected encounter methods including static and roaming-water', () => {
      expect(ENCOUNTER_METHOD_MAP['static']).toBe(19);
      expect(ENCOUNTER_METHOD_MAP['roaming-water']).toBe(20);
      expect(ENCOUNTER_METHOD_MAP['devon-scope']).toBe(21);
      expect(ENCOUNTER_METHOD_MAP['feebas-tile-fishing']).toBe(22);
      expect(ENCOUNTER_METHOD_MAP['walk']).toBe(1);
    });

    it('should preserve walk encounter method method: 1 in generated encounters.jsonl without stripping it to undefined', () => {
      const encounters = loadJsonl<LocationAreaEncounters>('data/db/encounters.jsonl');

      let walkCount = 0;
      let undefinedMethodCount = 0;

      for (const encRecord of encounters) {
        for (const compactEnc of encRecord.enc) {
          for (const detail of compactEnc.d) {
            if (detail.method === 1) {
              walkCount++;
            }
            if (detail.method === undefined) {
              undefinedMethodCount++;
            }
          }
        }
      }

      expect(undefinedMethodCount).toBe(0);
      expect(walkCount).toBeGreaterThan(0);
    });
  });

  describe('Gen 1 map integrity (pret/pokered)', () => {
    const mapLocations = gen1MapLocations as Record<string, string>;

    it('matches pret/pokered ROM map IDs in mapLocations.json and keeps INDOOR_TO_PARENT_MAP disjoint', () => {
      for (const [idStr, node] of Object.entries(GEN1_MAPS)) {
        const id = Number(idStr);
        expect(node.id).toBe(id);

        const canonicalName = mapLocations[idStr];
        expect(canonicalName, `Missing mapLocations.json entry for 0x${id.toString(16)}`).toBeDefined();
        expect(normalizeMapBaseName(node.name)).toBe(normalizeMapBaseName(canonicalName ?? ''));
      }

      for (const [childStr, parentId] of Object.entries(INDOOR_TO_PARENT_MAP)) {
        const childId = Number(childStr);
        expect(GEN1_MAPS[childId], `Indoor map 0x${childId.toString(16)} collides with GEN1_MAPS`).toBeUndefined();
        expect(GEN1_MAPS[parentId], `Parent map 0x${parentId.toString(16)} missing from GEN1_MAPS`).toBeDefined();
      }
    });

    it('maintains symmetric intra-Kanto and cross-region Gen 2 connections', () => {
      const violations: string[] = [];
      for (const [idStr, node] of Object.entries(GEN1_MAPS)) {
        const id = Number(idStr);
        for (const target of node.connections) {
          if (target < 256) {
            const neighbor = GEN1_MAPS[target];
            if (!neighbor) {
              violations.push(`Missing target 0x${target.toString(16)} from 0x${id.toString(16)}`);
            } else if (!neighbor.connections.includes(id)) {
              violations.push(`Asymmetric edge 0x${id.toString(16)} <-> 0x${target.toString(16)}`);
            }
          } else {
            const group = target >> 8;
            const mid = target & 0xff;
            const gen2Node = GEN2_MAP_TO_AID[group]?.[mid];
            if (!gen2Node) {
              violations.push(`Missing Gen 2 target 0x${target.toString(16)}`);
            } else if (!gen2Node.connections?.includes(id)) {
              violations.push(`Asymmetric cross-region edge 0x${id.toString(16)} <-> 0x${target.toString(16)}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('maps canonical Gen 1 routes and dungeons in generated encounters.jsonl and locations.jsonl without prnt collisions', () => {
      const encounters = loadJsonl<LocationAreaEncounters>('data/db/encounters.jsonl');
      const byRomId = new Map<number, Set<number>>();
      for (const encRecord of encounters) {
        for (const compactEnc of encRecord.enc) {
          if (compactEnc.v < 1 || compactEnc.v > 3) continue;
          let set = byRomId.get(compactEnc.aid);
          if (!set) {
            set = new Set<number>();
            byRomId.set(compactEnc.aid, set);
          }
          set.add(encRecord.pid);
        }
      }

      // Routes 18-21 (0x1d-0x20) — previously shifted by -1
      expect(byRomId.get(0x1d)?.has(84)).toBe(true); // Route 18: Doduo
      expect(byRomId.get(0x1e)?.has(72)).toBe(true); // Route 19: Tentacool
      expect(byRomId.get(0x1f)?.has(72)).toBe(true); // Route 20: Tentacool
      expect(byRomId.get(0x20)?.has(114)).toBe(true); // Route 21: Tangela

      // Previously missing routes and dungeon encounters
      expect(byRomId.get(0x0e)?.size ?? 0).toBeGreaterThan(0); // Route 3
      expect(byRomId.get(0x22)?.size ?? 0).toBeGreaterThan(0); // Route 23
      expect(byRomId.get(0x33)?.has(25)).toBe(true); // Viridian Forest: Pikachu
      expect(byRomId.get(0x3b)?.has(35)).toBe(true); // Mt. Moon 1F: Clefairy
      expect(byRomId.get(0x52)?.has(95)).toBe(true); // Rock Tunnel 1F: Onix
      expect(byRomId.get(0x53)?.has(145)).toBe(true); // Power Plant: Zapdos
      expect(byRomId.get(0x90)?.has(92)).toBe(true); // Pokémon Tower 3F: Gastly
      expect(byRomId.get(0xa2)?.has(144)).toBe(true); // Seafoam Islands B4F: Articuno
      expect(byRomId.get(0xc2)?.has(146)).toBe(true); // Victory Road 2F: Moltres
      expect(byRomId.get(0xc5)?.has(50)).toBe(true); // Diglett's Cave: Diglett
      expect(byRomId.get(0xd8)?.has(132)).toBe(true); // Pokémon Mansion B1F: Ditto
      expect(byRomId.get(0xdc)?.has(113)).toBe(true); // Safari Zone Center: Chansey
      expect(byRomId.get(0xe3)?.has(150)).toBe(true); // Cerulean Cave B1F: Mewtwo

      const locations = loadJsonl<UnifiedLocation>('data/db/locations.jsonl');
      const gen1Locations = locations.filter((l) => l.id < 256);
      expect(gen1Locations.length).toBe(Object.keys(GEN1_MAPS).length);
      expect(gen1Locations.filter((l) => l.prnt !== undefined)).toEqual([]);
    });
  });
});
