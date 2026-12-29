# Assistant Recommendation Engine Architecture

The `suggestionEngine.ts` module is the core intelligence of the application, responsible for analyzing a player's save file and generating prioritized, actionable advice on how to obtain missing Pokémon for their Pokédex (or Living Dex).

## Overview

The engine operates on a synchronous pipeline that evaluates missing Pokédex entries against offline-first metadata (such as locations, encounter rates, evolutions, and events). It aggregates suggestions, deduplicates them, and ranks them by priority so the user sees the most immediately actionable advice first.

The core orchestrator is `generateSuggestions`, which delegates evaluation to focused generators:
- **`generateCatchSuggestions` (`generators/catchGenerator.ts`):** Evaluates wild encounters, weather anomalies, and roamers. Prioritizes "Local Catches" (current map) followed by "Nearby Catches" (within 1–8 map transitions, resolved via `gen1Graph`, `gen2Graph`, or `gen3Graph`).
- **`generateGiftAndTradeSuggestions` (`generators/tradeGenerator.ts`):** Handles in-game NPC trades, static/gift encounters, and unobtainable version exclusives.
- **`generateEvolutionSuggestions` (`generators/evolutionGenerator.ts`):** Analyzes physical party and PC box instances for ready or pending evolutions (level-up, stones, held items, trade, happiness, beauty, or personality-based).
- **`generateBreedingSuggestions` (`generators/breedGenerator.ts`):** Evaluates Gen 2 and Gen 3 Daycare breeding candidates for missing base evolutions.

## Priority System

Suggestions are scored with a `priority` integer. Higher values appear at the top of the UI.
- **1000**: Critical blockers (e.g., Gen 1/2 PC Box Full warnings).
- **120**: Local Catches (current map).
- **115**: Active Weather Anomalies and Gen 3 Roamer alerts.
- **10–110** (primary) / **5–100** (secondary): Nearby Catches, scaling inversely with map distance (`110 - dist * 12` / `100 - dist * 12`).
- **80–95**: Breeding suggestions and ready-to-evolve Pokémon (`90–95` ready with level/stone/held item; `40–85` pending evolutions).
- **50–85**: NPC Trades, static/gift encounters, roamers, and Match Call / era-specific specials (capped at `<= 45` when gated by missing HMs/requirements).
- **10**: Unobtainable / Version Exclusive (requires external Link Cable trade).

## O(1) Performance Optimizations

Because the engine evaluates hundreds of missing Pokémon across thousands of potential encounter routes simultaneously, it must never block the main UI thread.

The architecture strictly avoids `O(N)` or `O(N^2)` array operations in the hot path.
Several key optimizations ("Bolt" flags) are implemented:
- **Set & Map Caching**: Intermediate data structures (`missingIds`, `myOtIds`, `localPids`, `validNpcTradeIds`) use JavaScript `Set` and `Map` to guarantee `O(1)` lookups.
- **Single-Pass Parsing**: Functions avoid `.filter().map()` chains, preventing intermediate array allocations and garbage collection overhead.
- **Cached Graph Lookups**: Graph traversal in map distance calculations uses a pre-populated `dist` matrix (Floyd-Warshall distances built statically) and caches `locationCache` to prevent `O(N)` `Array.find` sweeps on every location resolution.

## Strategy Pattern

The engine employs a Strategy Pattern (`AssistantStrategy` in `strategies/gen1Strategy.ts`, `gen2Strategy.ts`, `gen3Strategy.ts`) to abstract generation-specific mechanical differences:
- `resolveMapAid`: Normalizes internal map IDs into Area IDs.
- `getMapDistance`: Map graph implementations for Kanto (Gen 1), Johto/Kanto (Gen 2), and Hoenn/Kanto (Gen 3).
- `getSpecialSuggestions`: Era-specific rules (Gen 1/2 Box Full warnings, Gen 2 Kurt/Daycare/Bug-Catching Contest reminders, Gen 2/3 roaming legendaries, and Gen 3 Match Call rematches).
