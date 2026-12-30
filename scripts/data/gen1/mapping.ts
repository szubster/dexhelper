/**
 * Build-time mapping data for Gen 1 (Kanto).
 * Generated from `pret/pokered` by `scripts/gen1-fetch-locations.ts`.
 * Do not edit map IDs, connections, or parent links by hand.
 */

interface MapNode {
  id: number;
  aid: number;
  name: string;
  connections: number[];
}

export const GEN1_MAPS: Record<number, MapNode> = {
  0x00: { id: 0x00, aid: 285, name: 'Pallet Town', connections: [0x0c, 0x20] },
  0x01: { id: 0x01, aid: 280, name: 'Viridian City', connections: [0x0c, 0x0d, 0x21] },
  0x02: { id: 0x02, aid: 1200, name: 'Pewter City', connections: [0x0d, 0x0e] },
  0x03: { id: 0x03, aid: 281, name: 'Cerulean City', connections: [0x0f, 0x10, 0x14, 0x23, 0xe4] },
  0x04: { id: 0x04, aid: 1201, name: 'Lavender Town', connections: [0x13, 0x15, 0x17, 0x90] },
  0x05: { id: 0x05, aid: 282, name: 'Vermilion City', connections: [0x11, 0x16, 0x0307] },
  0x06: { id: 0x06, aid: 283, name: 'Celadon City', connections: [0x12, 0x1b] },
  0x07: { id: 0x07, aid: 284, name: 'Fuchsia City', connections: [0x1a, 0x1d, 0x1e, 0xdc] },
  0x08: { id: 0x08, aid: 279, name: 'Cinnabar Island', connections: [0x1f, 0x20, 0xa5] },
  0x09: { id: 0x09, aid: 1202, name: 'Indigo Plateau', connections: [0x22] },
  0x0a: { id: 0x0a, aid: 1203, name: 'Saffron City', connections: [0x10, 0x11, 0x12, 0x13, 0x0306] },
  0x0c: { id: 0x0c, aid: 295, name: 'Route 1', connections: [0x00, 0x01] },
  0x0d: { id: 0x0d, aid: 296, name: 'Route 2', connections: [0x01, 0x02, 0x33, 0xc5] },
  0x0e: { id: 0x0e, aid: 297, name: 'Route 3', connections: [0x02, 0x0f] },
  0x0f: { id: 0x0f, aid: 298, name: 'Route 4', connections: [0x03, 0x0e, 0x3b, 0x3c] },
  0x10: { id: 0x10, aid: 299, name: 'Route 5', connections: [0x03, 0x0a] },
  0x11: { id: 0x11, aid: 300, name: 'Route 6', connections: [0x05, 0x0a] },
  0x12: { id: 0x12, aid: 301, name: 'Route 7', connections: [0x06, 0x0a] },
  0x13: { id: 0x13, aid: 302, name: 'Route 8', connections: [0x04, 0x0a] },
  0x14: { id: 0x14, aid: 303, name: 'Route 9', connections: [0x03, 0x15] },
  0x15: { id: 0x15, aid: 304, name: 'Route 10', connections: [0x04, 0x14, 0x52, 0x53] },
  0x16: { id: 0x16, aid: 305, name: 'Route 11', connections: [0x05, 0x17, 0xc5] },
  0x17: { id: 0x17, aid: 276, name: 'Route 12', connections: [0x04, 0x16, 0x18] },
  0x18: { id: 0x18, aid: 306, name: 'Route 13', connections: [0x17, 0x19] },
  0x19: { id: 0x19, aid: 307, name: 'Route 14', connections: [0x18, 0x1a] },
  0x1a: { id: 0x1a, aid: 308, name: 'Route 15', connections: [0x07, 0x19] },
  0x1b: { id: 0x1b, aid: 309, name: 'Route 16', connections: [0x06, 0x1c] },
  0x1c: { id: 0x1c, aid: 310, name: 'Route 17', connections: [0x1b, 0x1d] },
  0x1d: { id: 0x1d, aid: 311, name: 'Route 18', connections: [0x07, 0x1c] },
  0x1e: { id: 0x1e, aid: 277, name: 'Route 19', connections: [0x07, 0x1f] },
  0x1f: { id: 0x1f, aid: 278, name: 'Route 20', connections: [0x08, 0x1e, 0xc0] },
  0x20: { id: 0x20, aid: 312, name: 'Route 21', connections: [0x00, 0x08] },
  0x21: { id: 0x21, aid: 313, name: 'Route 22', connections: [0x01, 0x22, 0x1801] },
  0x22: { id: 0x22, aid: 329, name: 'Route 23', connections: [0x09, 0x21, 0x6c, 0xc2] },
  0x23: { id: 0x23, aid: 314, name: 'Route 24', connections: [0x03, 0x24] },
  0x24: { id: 0x24, aid: 315, name: 'Route 25', connections: [0x23] },
  0x33: { id: 0x33, aid: 321, name: 'Viridian Forest', connections: [0x0d] },
  0x3b: { id: 0x3b, aid: 290, name: 'Mt. Moon 1F', connections: [0x0f, 0x3c] },
  0x3c: { id: 0x3c, aid: 326, name: 'Mt. Moon B1F', connections: [0x0f, 0x3b, 0x3d] },
  0x3d: { id: 0x3d, aid: 327, name: 'Mt. Moon B2F', connections: [0x3c] },
  0x52: { id: 0x52, aid: 293, name: 'Rock Tunnel 1F', connections: [0x15, 0xe8] },
  0x53: { id: 0x53, aid: 330, name: 'Power Plant', connections: [0x15] },
  0x6c: { id: 0x6c, aid: 331, name: 'Victory Road 1F', connections: [0x22, 0xc2] },
  0x90: { id: 0x90, aid: 336, name: 'Pokémon Tower 3F', connections: [0x04, 0x91] },
  0x91: { id: 0x91, aid: 337, name: 'Pokémon Tower 4F', connections: [0x90, 0x92] },
  0x92: { id: 0x92, aid: 338, name: 'Pokémon Tower 5F', connections: [0x91, 0x93] },
  0x93: { id: 0x93, aid: 339, name: 'Pokémon Tower 6F', connections: [0x92, 0x94] },
  0x94: { id: 0x94, aid: 340, name: 'Pokémon Tower 7F', connections: [0x93] },
  0x9f: { id: 0x9f, aid: 259, name: 'Seafoam Islands B1F', connections: [0xa0, 0xc0] },
  0xa0: { id: 0xa0, aid: 260, name: 'Seafoam Islands B2F', connections: [0x9f, 0xa1] },
  0xa1: { id: 0xa1, aid: 261, name: 'Seafoam Islands B3F', connections: [0xa0, 0xa2] },
  0xa2: { id: 0xa2, aid: 262, name: 'Seafoam Islands B4F', connections: [0xa1] },
  0xa5: { id: 0xa5, aid: 341, name: 'Pokémon Mansion 1F', connections: [0x08, 0xd6, 0xd8] },
  0xc0: { id: 0xc0, aid: 258, name: 'Seafoam Islands 1F', connections: [0x1f, 0x9f] },
  0xc2: { id: 0xc2, aid: 332, name: 'Victory Road 2F', connections: [0x22, 0x6c, 0xc6] },
  0xc5: { id: 0xc5, aid: 317, name: "Diglett's Cave", connections: [0x0d, 0x16] },
  0xc6: { id: 0xc6, aid: 333, name: 'Victory Road 3F', connections: [0xc2] },
  0xd6: { id: 0xd6, aid: 342, name: 'Pokémon Mansion 2F', connections: [0xa5, 0xd7] },
  0xd7: { id: 0xd7, aid: 343, name: 'Pokémon Mansion 3F', connections: [0xd6] },
  0xd8: { id: 0xd8, aid: 344, name: 'Pokémon Mansion B1F', connections: [0xa5] },
  0xd9: { id: 0xd9, aid: 346, name: 'Safari Zone East', connections: [0xda, 0xdc] },
  0xda: { id: 0xda, aid: 347, name: 'Safari Zone North', connections: [0xd9, 0xdb, 0xdc] },
  0xdb: { id: 0xdb, aid: 348, name: 'Safari Zone West', connections: [0xda, 0xdc] },
  0xdc: { id: 0xdc, aid: 345, name: 'Safari Zone Center', connections: [0x07, 0xd9, 0xda, 0xdb] },
  0xe2: { id: 0xe2, aid: 324, name: 'Cerulean Cave 2F', connections: [0xe4] },
  0xe3: { id: 0xe3, aid: 325, name: 'Cerulean Cave B1F', connections: [0xe4] },
  0xe4: { id: 0xe4, aid: 323, name: 'Cerulean Cave 1F', connections: [0x03, 0xe2, 0xe3] },
  0xe8: { id: 0xe8, aid: 328, name: 'Rock Tunnel B1F', connections: [0x52] },
};

export const INDOOR_TO_PARENT_MAP: Record<number, number> = {
  0x25: 0x00, // REDS_HOUSE_1F -> PALLET_TOWN
  0x26: 0x00, // REDS_HOUSE_2F -> PALLET_TOWN
  0x27: 0x00, // BLUES_HOUSE -> PALLET_TOWN
  0x28: 0x00, // OAKS_LAB -> PALLET_TOWN
  0x29: 0x01, // VIRIDIAN_POKECENTER -> VIRIDIAN_CITY
  0x2a: 0x01, // VIRIDIAN_MART -> VIRIDIAN_CITY
  0x2b: 0x01, // VIRIDIAN_SCHOOL_HOUSE -> VIRIDIAN_CITY
  0x2c: 0x01, // VIRIDIAN_NICKNAME_HOUSE -> VIRIDIAN_CITY
  0x2d: 0x01, // VIRIDIAN_GYM -> VIRIDIAN_CITY
  0x2e: 0x0d, // DIGLETTS_CAVE_ROUTE_2 -> ROUTE_2
  0x2f: 0x0d, // VIRIDIAN_FOREST_NORTH_GATE -> ROUTE_2
  0x30: 0x0d, // ROUTE_2_TRADE_HOUSE -> ROUTE_2
  0x31: 0x0d, // ROUTE_2_GATE -> ROUTE_2
  0x32: 0x0d, // VIRIDIAN_FOREST_SOUTH_GATE -> ROUTE_2
  0x34: 0x02, // MUSEUM_1F -> PEWTER_CITY
  0x35: 0x02, // MUSEUM_2F -> PEWTER_CITY
  0x36: 0x02, // PEWTER_GYM -> PEWTER_CITY
  0x37: 0x02, // PEWTER_NIDORAN_HOUSE -> PEWTER_CITY
  0x38: 0x02, // PEWTER_MART -> PEWTER_CITY
  0x39: 0x02, // PEWTER_SPEECH_HOUSE -> PEWTER_CITY
  0x3a: 0x02, // PEWTER_POKECENTER -> PEWTER_CITY
  0x3e: 0x03, // CERULEAN_TRASHED_HOUSE -> CERULEAN_CITY
  0x3f: 0x03, // CERULEAN_TRADE_HOUSE -> CERULEAN_CITY
  0x40: 0x03, // CERULEAN_POKECENTER -> CERULEAN_CITY
  0x41: 0x03, // CERULEAN_GYM -> CERULEAN_CITY
  0x42: 0x03, // BIKE_SHOP -> CERULEAN_CITY
  0x43: 0x03, // CERULEAN_MART -> CERULEAN_CITY
  0x44: 0x0f, // MT_MOON_POKECENTER -> ROUTE_4
  0x46: 0x10, // ROUTE_5_GATE -> ROUTE_5
  0x47: 0x10, // UNDERGROUND_PATH_ROUTE_5 -> ROUTE_5
  0x48: 0x10, // DAYCARE -> ROUTE_5
  0x49: 0x11, // ROUTE_6_GATE -> ROUTE_6
  0x4a: 0x11, // UNDERGROUND_PATH_ROUTE_6 -> ROUTE_6
  0x4c: 0x12, // ROUTE_7_GATE -> ROUTE_7
  0x4d: 0x12, // UNDERGROUND_PATH_ROUTE_7 -> ROUTE_7
  0x4e: 0x12, // UNDERGROUND_PATH_ROUTE_7_COPY -> ROUTE_7
  0x4f: 0x13, // ROUTE_8_GATE -> ROUTE_8
  0x50: 0x13, // UNDERGROUND_PATH_ROUTE_8 -> ROUTE_8
  0x51: 0x15, // ROCK_TUNNEL_POKECENTER -> ROUTE_10
  0x54: 0x16, // ROUTE_11_GATE_1F -> ROUTE_11
  0x55: 0x16, // DIGLETTS_CAVE_ROUTE_11 -> ROUTE_11
  0x56: 0x16, // ROUTE_11_GATE_2F -> ROUTE_11
  0x57: 0x17, // ROUTE_12_GATE_1F -> ROUTE_12
  0x58: 0x24, // BILLS_HOUSE -> ROUTE_25
  0x59: 0x05, // VERMILION_POKECENTER -> VERMILION_CITY
  0x5a: 0x05, // POKEMON_FAN_CLUB -> VERMILION_CITY
  0x5b: 0x05, // VERMILION_MART -> VERMILION_CITY
  0x5c: 0x05, // VERMILION_GYM -> VERMILION_CITY
  0x5d: 0x05, // VERMILION_PIDGEY_HOUSE -> VERMILION_CITY
  0x5e: 0x05, // VERMILION_DOCK -> VERMILION_CITY
  0x5f: 0x05, // SS_ANNE_1F -> VERMILION_CITY
  0x60: 0x05, // SS_ANNE_2F -> VERMILION_CITY
  0x61: 0x05, // SS_ANNE_3F -> VERMILION_CITY
  0x62: 0x05, // SS_ANNE_B1F -> VERMILION_CITY
  0x63: 0x05, // SS_ANNE_BOW -> VERMILION_CITY
  0x64: 0x05, // SS_ANNE_KITCHEN -> VERMILION_CITY
  0x65: 0x05, // SS_ANNE_CAPTAINS_ROOM -> VERMILION_CITY
  0x66: 0x05, // SS_ANNE_1F_ROOMS -> VERMILION_CITY
  0x67: 0x05, // SS_ANNE_2F_ROOMS -> VERMILION_CITY
  0x68: 0x05, // SS_ANNE_B1F_ROOMS -> VERMILION_CITY
  0x71: 0x09, // LANCES_ROOM -> INDIGO_PLATEAU
  0x76: 0x09, // HALL_OF_FAME -> INDIGO_PLATEAU
  0x77: 0x10, // UNDERGROUND_PATH_NORTH_SOUTH -> ROUTE_5
  0x78: 0x09, // CHAMPIONS_ROOM -> INDIGO_PLATEAU
  0x79: 0x12, // UNDERGROUND_PATH_WEST_EAST -> ROUTE_7
  0x7a: 0x06, // CELADON_MART_1F -> CELADON_CITY
  0x7b: 0x06, // CELADON_MART_2F -> CELADON_CITY
  0x7c: 0x06, // CELADON_MART_3F -> CELADON_CITY
  0x7d: 0x06, // CELADON_MART_4F -> CELADON_CITY
  0x7e: 0x06, // CELADON_MART_ROOF -> CELADON_CITY
  0x7f: 0x06, // CELADON_MART_ELEVATOR -> CELADON_CITY
  0x80: 0x06, // CELADON_MANSION_1F -> CELADON_CITY
  0x81: 0x06, // CELADON_MANSION_2F -> CELADON_CITY
  0x82: 0x06, // CELADON_MANSION_3F -> CELADON_CITY
  0x83: 0x06, // CELADON_MANSION_ROOF -> CELADON_CITY
  0x84: 0x06, // CELADON_MANSION_ROOF_HOUSE -> CELADON_CITY
  0x85: 0x06, // CELADON_POKECENTER -> CELADON_CITY
  0x86: 0x06, // CELADON_GYM -> CELADON_CITY
  0x87: 0x06, // GAME_CORNER -> CELADON_CITY
  0x88: 0x06, // CELADON_MART_5F -> CELADON_CITY
  0x89: 0x06, // GAME_CORNER_PRIZE_ROOM -> CELADON_CITY
  0x8a: 0x06, // CELADON_DINER -> CELADON_CITY
  0x8b: 0x06, // CELADON_CHIEF_HOUSE -> CELADON_CITY
  0x8c: 0x06, // CELADON_HOTEL -> CELADON_CITY
  0x8d: 0x04, // LAVENDER_POKECENTER -> LAVENDER_TOWN
  0x8e: 0x04, // POKEMON_TOWER_1F -> LAVENDER_TOWN
  0x8f: 0x90, // POKEMON_TOWER_2F -> POKEMON_TOWER_3F
  0x95: 0x04, // MR_FUJIS_HOUSE -> LAVENDER_TOWN
  0x96: 0x04, // LAVENDER_MART -> LAVENDER_TOWN
  0x97: 0x04, // LAVENDER_CUBONE_HOUSE -> LAVENDER_TOWN
  0x98: 0x07, // FUCHSIA_MART -> FUCHSIA_CITY
  0x99: 0x07, // FUCHSIA_BILLS_GRANDPAS_HOUSE -> FUCHSIA_CITY
  0x9a: 0x07, // FUCHSIA_POKECENTER -> FUCHSIA_CITY
  0x9b: 0x07, // WARDENS_HOUSE -> FUCHSIA_CITY
  0x9c: 0x07, // SAFARI_ZONE_GATE -> FUCHSIA_CITY
  0x9d: 0x07, // FUCHSIA_GYM -> FUCHSIA_CITY
  0x9e: 0x07, // FUCHSIA_MEETING_ROOM -> FUCHSIA_CITY
  0xa3: 0x05, // VERMILION_OLD_ROD_HOUSE -> VERMILION_CITY
  0xa4: 0x07, // FUCHSIA_GOOD_ROD_HOUSE -> FUCHSIA_CITY
  0xa6: 0x08, // CINNABAR_GYM -> CINNABAR_ISLAND
  0xa7: 0x08, // CINNABAR_LAB -> CINNABAR_ISLAND
  0xa8: 0x08, // CINNABAR_LAB_TRADE_ROOM -> CINNABAR_ISLAND
  0xa9: 0x08, // CINNABAR_LAB_METRONOME_ROOM -> CINNABAR_ISLAND
  0xaa: 0x08, // CINNABAR_LAB_FOSSIL_ROOM -> CINNABAR_ISLAND
  0xab: 0x08, // CINNABAR_POKECENTER -> CINNABAR_ISLAND
  0xac: 0x08, // CINNABAR_MART -> CINNABAR_ISLAND
  0xae: 0x09, // INDIGO_PLATEAU_LOBBY -> INDIGO_PLATEAU
  0xaf: 0x0a, // COPYCATS_HOUSE_1F -> SAFFRON_CITY
  0xb0: 0x0a, // COPYCATS_HOUSE_2F -> SAFFRON_CITY
  0xb1: 0x0a, // FIGHTING_DOJO -> SAFFRON_CITY
  0xb2: 0x0a, // SAFFRON_GYM -> SAFFRON_CITY
  0xb3: 0x0a, // SAFFRON_PIDGEY_HOUSE -> SAFFRON_CITY
  0xb4: 0x0a, // SAFFRON_MART -> SAFFRON_CITY
  0xb5: 0x0a, // SILPH_CO_1F -> SAFFRON_CITY
  0xb6: 0x0a, // SAFFRON_POKECENTER -> SAFFRON_CITY
  0xb7: 0x0a, // MR_PSYCHICS_HOUSE -> SAFFRON_CITY
  0xb8: 0x1a, // ROUTE_15_GATE_1F -> ROUTE_15
  0xb9: 0x1a, // ROUTE_15_GATE_2F -> ROUTE_15
  0xba: 0x1b, // ROUTE_16_GATE_1F -> ROUTE_16
  0xbb: 0x1b, // ROUTE_16_GATE_2F -> ROUTE_16
  0xbc: 0x1b, // ROUTE_16_FLY_HOUSE -> ROUTE_16
  0xbd: 0x17, // ROUTE_12_SUPER_ROD_HOUSE -> ROUTE_12
  0xbe: 0x1d, // ROUTE_18_GATE_1F -> ROUTE_18
  0xbf: 0x1d, // ROUTE_18_GATE_2F -> ROUTE_18
  0xc1: 0x21, // ROUTE_22_GATE -> ROUTE_22
  0xc3: 0x17, // ROUTE_12_GATE_2F -> ROUTE_12
  0xc4: 0x05, // VERMILION_TRADE_HOUSE -> VERMILION_CITY
  0xc7: 0x06, // ROCKET_HIDEOUT_B1F -> CELADON_CITY
  0xc8: 0x06, // ROCKET_HIDEOUT_B2F -> CELADON_CITY
  0xc9: 0x06, // ROCKET_HIDEOUT_B3F -> CELADON_CITY
  0xca: 0x06, // ROCKET_HIDEOUT_B4F -> CELADON_CITY
  0xcb: 0x06, // ROCKET_HIDEOUT_ELEVATOR -> CELADON_CITY
  0xcf: 0x0a, // SILPH_CO_2F -> SAFFRON_CITY
  0xd0: 0x0a, // SILPH_CO_3F -> SAFFRON_CITY
  0xd1: 0x0a, // SILPH_CO_4F -> SAFFRON_CITY
  0xd2: 0x0a, // SILPH_CO_5F -> SAFFRON_CITY
  0xd3: 0x0a, // SILPH_CO_6F -> SAFFRON_CITY
  0xd4: 0x0a, // SILPH_CO_7F -> SAFFRON_CITY
  0xd5: 0x0a, // SILPH_CO_8F -> SAFFRON_CITY
  0xdd: 0xdc, // SAFARI_ZONE_CENTER_REST_HOUSE -> SAFARI_ZONE_CENTER
  0xde: 0xdb, // SAFARI_ZONE_SECRET_HOUSE -> SAFARI_ZONE_WEST
  0xdf: 0xdb, // SAFARI_ZONE_WEST_REST_HOUSE -> SAFARI_ZONE_WEST
  0xe0: 0xd9, // SAFARI_ZONE_EAST_REST_HOUSE -> SAFARI_ZONE_EAST
  0xe1: 0xda, // SAFARI_ZONE_NORTH_REST_HOUSE -> SAFARI_ZONE_NORTH
  0xe5: 0x04, // NAME_RATERS_HOUSE -> LAVENDER_TOWN
  0xe6: 0x03, // CERULEAN_BADGE_HOUSE -> CERULEAN_CITY
  0xe9: 0x0a, // SILPH_CO_9F -> SAFFRON_CITY
  0xea: 0x0a, // SILPH_CO_10F -> SAFFRON_CITY
  0xeb: 0x0a, // SILPH_CO_11F -> SAFFRON_CITY
  0xec: 0x0a, // SILPH_CO_ELEVATOR -> SAFFRON_CITY
  0xf5: 0x09, // LORELEIS_ROOM -> INDIGO_PLATEAU
  0xf6: 0x09, // BRUNOS_ROOM -> INDIGO_PLATEAU
  0xf7: 0x09, // AGATHAS_ROOM -> INDIGO_PLATEAU
};
