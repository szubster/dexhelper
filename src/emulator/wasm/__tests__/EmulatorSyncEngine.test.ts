import { describe, expect, it } from 'vitest';
import { GEN3_SECTION_DATA_SIZE } from '../../../engine/saveParser/parsers/gen3';
import { EmulatorSyncEngine } from '../EmulatorSyncEngine';

describe('EmulatorSyncEngine', () => {
  const initMockSectionsLocal = (view: DataView) => {
    for (let id = 0; id <= 4; id++) {
      const offset = id * 4096;
      view.setUint32(offset + 4088, 0x08012025, true);
      view.setUint16(offset + 4084, id, true);
      view.setUint32(offset + 4092, 1, true);
    }
  };

  const initMockSaveBlock1 = (view: DataView) => {
    // Emerald trainer flags (SaveBlock1 0x1310) live in Section 2 of stitched SaveBlock1
    const section2Offset = 2 * 4096;
    const emeraldFlagsOffset = section2Offset + (0x1310 - GEN3_SECTION_DATA_SIZE);
    if (emeraldFlagsOffset + Math.ceil(864 / 8) < view.byteLength) {
      view.setUint8(emeraldFlagsOffset, 0b00000001); // Trainer 0 defeated
      view.setUint8(emeraldFlagsOffset + 107, 0b10000000); // Trainer 863 defeated
    }
  };

  it('syncSaveData parses Gen3 data successfully', async () => {
    const wasmMemory = new WebAssembly.Memory({ initial: 2 }); // 128KB
    const view = new DataView(wasmMemory.buffer);
    initMockSectionsLocal(view);
    initMockSaveBlock1(view);

    const engine = new EmulatorSyncEngine(wasmMemory);
    const saveData = (await engine.syncSaveData(wasmMemory.buffer.byteLength, 'emerald')) as unknown as Record<
      string,
      unknown
    >;

    const flags = saveData['gen3TrainerDefeatFlags'] as boolean[];
    expect(flags).toBeDefined();
    expect(flags?.length).toBe(864);
    expect(flags?.[0]).toBe(true);
    expect(flags?.[1]).toBe(false);
    expect(flags?.[863]).toBe(true);
  });
});
