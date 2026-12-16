import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AUTH_LOGGED_IN_INDICATOR } from './contexts/AuthContext';
import { saveDB } from './db/SaveDB';
import type { MultiBoxAttributeFilters, MultiBoxStatFilters } from './engine/filtering/multiBoxFilter';
import type { GameVersion as GameVersionType, SaveData } from './engine/saveParser/index';
import { parseSaveFile } from './engine/saveParser/index';
import { r2Client } from './utils/r2/client';

/**
 * @module store
 *
 * Central Zustand store for application state.
 * Invariants:
 * 1. Heavy payload data (e.g., parsed save data) must NOT be persisted to localStorage to avoid quota exhaustion.
 * 2. Persistent user preferences (filters, version overrides) are selectively persisted via Zustand's `partialize`.
 */

// ─── Types ───────────────────────────────────────────────────────────
/**
 * Represents the supported game versions (e.g., 'red', 'gold', 'emerald')
 * used throughout the application to determine version-specific logic.
 */
export type GameVersion = GameVersionType;
/**
 * The array of valid UI filter strings used to restrict which Pokémon
 * are currently visible in the Dex grids.
 */
export const FILTER_TYPES = ['secured', 'missing', 'dex-only', 'perfect-ivs'] as const;

/** Union type representing an active UI filter mode. */
export type FilterType = (typeof FILTER_TYPES)[number];
/**
 * Represents the visual style of Pokéball used as a global theme override
 * across the application UI (e.g., in headers and list items).
 */
export type PokeballType =
  'poke' | 'great' | 'ultra' | 'safari' | 'heavy' | 'lure' | 'fast' | 'friend' | 'moon' | 'love' | 'level';

// ─── Store Interface ─────────────────────────────────────────────────
/**
 * The global application store, split between persistent user preferences
 * and transient runtime state.
 *
 * Why this structure?
 * 1. Persistent settings (filters, game version overrides) are stored in localStorage
 *    via Zustand's `persist` middleware to survive reloads.
 * 2. Heavy payload data (like `saveData` from binary parsing) and transient UI
 *    toggles are intentionally excluded using the `partialize` configuration.
 *    This prevents localStorage quota exhaustion and stale UI states.
 */
interface AppStore {
  // Save data
  /**
   * The heavy, transient parsed save state cache, keyed by save ID.
   * This is intentionally excluded from localStorage persistence (via `partialize`)
   * to prevent bloating the storage quota and stale state bugs.
   */
  saves: Record<string, SaveData>;
  /** The currently active save ID, or null if no save is loaded. */
  activeSaveId: string | null;
  /** The currently active parsed save data, or null if no save is loaded. */
  saveData: SaveData | null;
  /** A global error message string, or null if there is no error. */
  error: string | null;
  /**
   * Updates the in-memory save data state.
   * @param data - The parsed save data object to set, or null to clear it.
   */
  setSaveData: (data: SaveData | null) => void;
  /**
   * Sets the global application error message.
   * @param v - The error message string, or null to clear it.
   */
  setError: (v: string | null) => void;

  // Persisted settings
  /** Active UI filters explicitly persisted to localStorage via partialize. */
  filters: FilterType[];
  /** Manual override for the game version, bypassing auto-detection heuristics. */
  manualVersion: GameVersion | null;
  /** Whether the user is tracking a living dex (persisted via partialize). */
  isLivingDex: boolean;
  /** Global visual preference for which Pokéball to use in the UI. */
  globalPokeball: PokeballType;
  /**
   * Tracks unlocked custom PC Box wallpapers across saves for Gen 3.
   * State is keyed by the save file's `trainerId`.
   * Structure: Record<trainerId, Record<wallpaperIndex, boolean>>
   */
  unlockedWallpapers: Record<number, Record<number, boolean>>;
  /**
   * Toggles a specific UI filter type in the `filters` array.
   * @param f - The filter type to toggle.
   */
  toggleFilter: (f: FilterType) => void;
  /**
   * Overwrites the entire array of active UI filters.
   * @param f - Array of filters to set as active.
   */
  setFilters: (f: FilterType[]) => void;
  /** Sets the manual game version override. */
  setManualVersion: (v: GameVersion | null) => void;
  /** Sets the living dex tracking preference. */
  setIsLivingDex: (v: boolean) => void;
  /** Sets the global visual Pokéball preference. */
  setGlobalPokeball: (v: PokeballType) => void;
  /**
   * Toggles whether a specific wallpaper is unlocked for a given trainer ID.
   * @param trainerId - The current save file's trainer ID.
   * @param wallpaperId - The index of the wallpaper to toggle (0-15).
   */
  toggleWallpaperUnlocked: (trainerId: number, wallpaperId: number) => void;

  // Transient UI state (not persisted)
  /** Current list of selected target item IDs for wild hunting. */
  selectedWildItemIds: number[];
  /** Current search query for filtering Pokémon lists. */
  searchTerm: string;
  /** Attribute filters for Multi-Box Search. */
  attributeFilters: MultiBoxAttributeFilters;
  /** Stat, IV/DV, EV, and status filters for Multi-Box Search. */
  statFilters: MultiBoxStatFilters;
  /** Currently selected map location for viewing details. */
  selectedLocationId: number | null;
  /** Toggles the global settings modal. */
  isSettingsOpen: boolean;
  /** Toggles the manual version selection modal. */
  isVersionModalOpen: boolean;
  /**
   * Updates the active search query.
   * @param v - The search query string.
   */
  setSearchTerm: (v: string) => void;
  /**
   * Updates attribute filters.
   */
  setAttributeFilters: (filters: MultiBoxAttributeFilters) => void;
  /**
   * Updates stat/IV/DV/EV filters for Multi-Box Search.
   */
  setStatFilters: (filters: MultiBoxStatFilters) => void;
  /**
   * Resets all transient Multi-Box search, attribute, and stat filters.
   */
  resetMultiBoxFilters: () => void;
  /**
   * Updates the currently selected map location ID.
   * @param id - The ID of the map location, or null to clear the selection.
   */
  setSelectedLocationId: (id: number | null) => void;
  /**
   * Updates the settings modal visibility.
   * @param v - True to open the settings modal, false to close it.
   */
  setIsSettingsOpen: (v: boolean) => void;
  /**
   * Updates the manual version modal visibility.
   * @param v - True to open the manual version modal, false to close it.
   */
  setIsVersionModalOpen: (v: boolean) => void;
  /** Adds a target item ID to the wild hunting selection. */
  addSelectedWildItemId: (id: number) => void;
  /** Removes a target item ID from the wild hunting selection. */
  removeSelectedWildItemId: (id: number) => void;
  /** Clears all selected target items for wild hunting. */
  clearSelectedWildItemIds: () => void;

  // Hunting Progress Tracker State
  /**
   * Tracks the initial quantity of items (keyed by item ID) across the Bag, Party, and PC Boxes
   * at the start of a hunting session. Used as a baseline to detect when a target item is newly acquired.
   */
  huntBaselineQuantities: Record<number, number>;
  /**
   * Tracks the item IDs of targets that have been newly acquired during the current hunting session.
   * This drives UI success notifications and updates.
   */
  newlyAcquiredWildItemIds: number[];
  /**
   * Sets the baseline quantities for the specified items.
   * @param quantities - A dictionary mapping item IDs to their initial total quantities.
   */
  setHuntBaselineQuantities: (quantities: Record<number, number>) => void;
  /** Clears the hunt baseline quantities, effectively resetting the tracking state. */
  clearHuntBaselineQuantities: () => void;
  /**
   * Marks a specific item ID as newly acquired.
   * @param id - The ID of the acquired item.
   */
  addNewlyAcquiredWildItemId: (id: number) => void;
  /** Clears the list of newly acquired wild item IDs, resetting the notification state. */
  clearNewlyAcquiredWildItemIds: () => void;

  // Derived helpers
  /**
   * Returns the current active filters as a Set for O(1) lookups.
   * @returns A Set of currently active FilterTypes.
   * @example
   * const hasMissing = useStore(state => state.filtersSet().has('missing'));
   */
  filtersSet: () => Set<FilterType>;

  // Conflict Resolution State
  /** State for managing R2 sync conflicts. Null when there is no conflict. */
  conflictState: {
    isOpen: boolean;
    localMetadata: { timestamp: number; gameTime?: string };
    remoteMetadata: { timestamp: number; gameTime?: string };
    localBuffer: Uint8Array;
    remoteBuffer: Uint8Array;
    saveId: string;
  } | null;
  /**
   * Sets the conflict state and opens the conflict resolution modal.
   * @param state - The new conflict state, or null to clear it.
   */
  setConflictState: (state: AppStore['conflictState']) => void;
  /**
   * Resolves the active sync conflict by choosing either local or remote data.
   * @param decision - 'keep_local' to overwrite remote with local, 'pull_remote' to overwrite local with remote.
   * @returns A Promise that resolves when the conflict has been resolved.
   */
  resolveConflict: (decision: 'keep_local' | 'pull_remote') => Promise<void>;

  // Actions
  /**
   * Rehydrates `saveData` from IndexedDB asynchronously.
   * Should be called on application mount to restore session state.
   * @returns A Promise that resolves when the save data has been loaded.
   */
  loadSaveFromStorage: () => Promise<void>;
}

// Expose store state for E2E testing
if (typeof window !== 'undefined' && (import.meta.env.DEV || import.meta.env.MODE === 'test')) {
  // biome-ignore lint/suspicious/noExplicitAny: testing hook
  (window as any).__store = () => useStore.getState();
}

// ─── Store ───────────────────────────────────────────────────────────
/**
 * Main React hook exposing the central Zustand application store.
 *
 * **Architecture & Invariants:**
 * 1. **Transient vs. Persisted State Separation:**
 *    - Persistent user preferences (e.g. `filters`, `manualVersion`, `isLivingDex`, `globalPokeball`, `unlockedWallpapers`)
 *      are automatically synchronized to `localStorage` under the `'dexhelper-settings'` key via Zustand's `persist` middleware.
 *    - Heavy runtime binary data (`saveData`, `saves`), transient search queries (`searchTerm`, `attributeFilters`),
 *      and active modals (`isSettingsOpen`, `isVersionModalOpen`) are **strictly excluded** from `localStorage` using `partialize`.
 * 2. **Storage Quota Preservation:**
 *    - Direct `localStorage` writes of raw binary saves cause browser quota crashes (5MB limit). Save data is kept in IndexedDB
 *      (`SaveDB`) and optional cloud storage (`r2Client`), with `useStore` holding only the active transient `SaveData` memory cache.
 * 3. **Selector Performance Best Practices:**
 *    - Subscribing components re-render whenever their selected state slice changes reference.
 *    - Always pass atomic inline selectors (e.g., `useStore((state) => state.filters)`) rather than referencing the whole store
 *      to avoid triggering unnecessary full-tree re-renders when unrelated state updates occur.
 *
 * @example
 * // Subscribing to an atomic state slice:
 * const filters = useStore((state) => state.filters);
 * const toggleFilter = useStore((state) => state.toggleFilter);
 *
 * @example
 * // Accessing transient save data:
 * const saveData = useStore((state) => state.saveData);
 */
export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Save data
      saves: {},
      activeSaveId: null,
      saveData: null,
      error: null,
      setSaveData: (data) => {
        const { huntBaselineQuantities, selectedWildItemIds, addNewlyAcquiredWildItemId } = get();

        // Hunting Progress Detection Logic
        if (data && selectedWildItemIds.length > 0) {
          // Calculate current total quantities of all selected target items
          // scanning Bag, Party, PC Box held items, and PC item storage.
          const currentItemCounts: Record<number, number> = {};

          // Bag Inventory
          data.inventory.forEach((invItem) => {
            if (selectedWildItemIds.includes(invItem.id)) {
              currentItemCounts[invItem.id] = (currentItemCounts[invItem.id] || 0) + invItem.quantity;
            }
          });

          // Party Pokemon Held Items
          data.partyDetails.forEach((pokemon) => {
            if (pokemon.item && selectedWildItemIds.includes(pokemon.item)) {
              currentItemCounts[pokemon.item] = (currentItemCounts[pokemon.item] || 0) + 1;
            }
          });

          // PC Box Pokemon Held Items
          data.pcDetails.forEach((pokemon) => {
            if (pokemon.item && selectedWildItemIds.includes(pokemon.item)) {
              currentItemCounts[pokemon.item] = (currentItemCounts[pokemon.item] || 0) + 1;
            }
          });

          // PC Items (Gen 2/3)
          if (data.pcItems) {
            data.pcItems.forEach((pcItem) => {
              if (selectedWildItemIds.includes(pcItem.id)) {
                currentItemCounts[pcItem.id] = (currentItemCounts[pcItem.id] || 0) + pcItem.quantity;
              }
            });
          }

          // Compare with baseline
          Object.entries(currentItemCounts).forEach(([itemIdStr, count]) => {
            const itemId = parseInt(itemIdStr, 10);
            const baseline = huntBaselineQuantities[itemId] || 0;
            if (count > baseline) {
              addNewlyAcquiredWildItemId(itemId);
            }
          });
        }

        set({
          saveData: data,
          activeSaveId: data ? 'default' : null,
          saves: data ? { default: data } : {},
        });
      },
      setError: (v) => set({ error: v }),

      // Settings
      filters: [],
      manualVersion: null,
      isLivingDex: false,
      globalPokeball: 'poke',
      unlockedWallpapers: {},

      toggleFilter: (f) => {
        const current = get().filters;
        if (current.includes(f)) {
          set({ filters: current.filter((x) => x !== f) });
        } else {
          set({ filters: [...current, f] });
        }
      },
      setFilters: (f) => set({ filters: f }),
      setManualVersion: (v) => set({ manualVersion: v }),
      setIsLivingDex: (v) => set({ isLivingDex: v }),
      setGlobalPokeball: (v) => set({ globalPokeball: v }),

      toggleWallpaperUnlocked: (trainerId, wallpaperId) => {
        set((state) => {
          const currentTrainerWallpapers = state.unlockedWallpapers[trainerId] || {};
          return {
            unlockedWallpapers: {
              ...state.unlockedWallpapers,
              [trainerId]: {
                ...currentTrainerWallpapers,
                [wallpaperId]: !currentTrainerWallpapers[wallpaperId],
              },
            },
          };
        });
      },

      // Transient UI
      selectedWildItemIds: [],
      searchTerm: '',
      attributeFilters: {},
      statFilters: {},
      selectedLocationId: null,
      isSettingsOpen: false,
      isVersionModalOpen: false,
      setSearchTerm: (v) => set({ searchTerm: v }),
      setAttributeFilters: (filters) => set({ attributeFilters: filters }),
      setStatFilters: (filters) => set({ statFilters: filters }),
      resetMultiBoxFilters: () => set({ searchTerm: '', attributeFilters: {}, statFilters: {} }),
      setSelectedLocationId: (id) => set({ selectedLocationId: id }),
      setIsSettingsOpen: (v) => set({ isSettingsOpen: v }),
      setIsVersionModalOpen: (v) => set({ isVersionModalOpen: v }),
      addSelectedWildItemId: (id) =>
        set((state) => ({
          selectedWildItemIds: state.selectedWildItemIds.includes(id)
            ? state.selectedWildItemIds
            : [...state.selectedWildItemIds, id],
        })),
      removeSelectedWildItemId: (id) =>
        set((state) => ({
          selectedWildItemIds: state.selectedWildItemIds.filter((itemId) => itemId !== id),
        })),
      clearSelectedWildItemIds: () => set({ selectedWildItemIds: [] }),

      huntBaselineQuantities: {},
      newlyAcquiredWildItemIds: [],
      setHuntBaselineQuantities: (quantities) => set({ huntBaselineQuantities: quantities }),
      clearHuntBaselineQuantities: () => set({ huntBaselineQuantities: {} }),
      addNewlyAcquiredWildItemId: (id) =>
        set((state) => ({
          newlyAcquiredWildItemIds: state.newlyAcquiredWildItemIds.includes(id)
            ? state.newlyAcquiredWildItemIds
            : [...state.newlyAcquiredWildItemIds, id],
        })),
      clearNewlyAcquiredWildItemIds: () => set({ newlyAcquiredWildItemIds: [] }),

      // Conflict Resolution
      conflictState: null,
      setConflictState: (state) => set({ conflictState: state }),
      resolveConflict: async (decision) => {
        const state = get().conflictState;
        if (!state) return;

        try {
          if (decision === 'pull_remote') {
            const data = await parseSaveFile(state.remoteBuffer.buffer, get().manualVersion || undefined);
            get().setSaveData(data);

            if (data.gameVersion === 'unknown') {
              get().setIsVersionModalOpen(true);
            } else {
              get().setManualVersion(null);
            }

            await saveDB.putSave('last_save_file', state.remoteBuffer);
          } else {
            // Keep local
            let buffer: Uint8Array<ArrayBuffer>;
            if (state.localBuffer.buffer instanceof ArrayBuffer) {
              buffer = new Uint8Array(
                state.localBuffer.buffer.slice(
                  state.localBuffer.byteOffset,
                  state.localBuffer.byteOffset + state.localBuffer.byteLength,
                ),
              );
            } else {
              buffer = new Uint8Array(state.localBuffer);
            }

            const data = await parseSaveFile(buffer.buffer, get().manualVersion || undefined);
            get().setSaveData(data);

            if (data.gameVersion === 'unknown') {
              get().setIsVersionModalOpen(true);
            } else {
              get().setManualVersion(null);
            }

            await r2Client.putSave(state.saveId, buffer, state.localMetadata.timestamp);
            await saveDB.putSave('last_save_file', state.localBuffer);
          }
        } catch {
          console.error('System: failed to resolve conflict');
          get().setError('Failed to resolve sync conflict.');
        } finally {
          set({ conflictState: null });
        }
      },

      // Derived
      filtersSet: () => new Set(get().filters),

      // Actions

      loadSaveFromStorage: async () => {
        try {
          let buffer: Uint8Array | undefined;

          if (localStorage.getItem(AUTH_LOGGED_IN_INDICATOR) === 'true') {
            try {
              const saves = await r2Client.listSaves();
              if (saves.length > 0 && saves[0]) {
                let cloudSave = null;
                try {
                  cloudSave = await r2Client.getSave(saves[0].id);
                } catch {
                  console.warn('System: failed to pull save from cloud');
                }
                if (cloudSave) {
                  await saveDB.putSave('last_save_file', cloudSave.data);
                  buffer = cloudSave.data;
                }
              }
            } catch {
              console.warn('System: failed to list saves from cloud');
            }
          }

          if (!buffer) {
            buffer = await saveDB.getSave('last_save_file');
          }

          if (buffer) {
            const { manualVersion } = get();
            const data = await parseSaveFile(buffer.buffer, manualVersion || undefined);
            get().setSaveData(data);
          }
        } catch {
          console.error('System: load failed');
        }
      },
    }),
    {
      name: 'dexhelper-settings',
      // Only persist settings, not save data or UI state
      partialize: (state) => ({
        filters: state.filters,
        manualVersion: state.manualVersion,
        isLivingDex: state.isLivingDex,
        globalPokeball: state.globalPokeball,
        unlockedWallpapers: state.unlockedWallpapers,
      }),
    },
  ),
);
