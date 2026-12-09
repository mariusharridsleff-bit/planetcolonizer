import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPRESSED_MARK, createInitialState, exportSave, importSave, loadFromStorage, saveToStorage, serialize } from '../src/core';
import { makeStressState } from '../src/sim/stress';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } };
}

describe('compressed saves (Marius, 09.12)', () => {
  it('stores and exports compressed, and reads it back', () => {
    const s = createInitialState(0);
    s.colonists = 1234;
    const storage = memoryStorage();
    saveToStorage(s, storage);
    expect(storage.getItem('planetcolonizer.save')!.startsWith(COMPRESSED_MARK)).toBe(true);
    expect(loadFromStorage(storage)!.colonists).toBe(1234);
    expect(exportSave(s).startsWith(COMPRESSED_MARK)).toBe(true);
    expect(importSave(exportSave(s)).colonists).toBe(1234);
  });

  it('old saves still load: plain JSON in storage and the old base64 export', () => {
    const s = createInitialState(0);
    s.colonists = 77;
    const storage = memoryStorage();
    storage.setItem('planetcolonizer.save', serialize(s));
    expect(loadFromStorage(storage)!.colonists).toBe(77);
    const oldExport = btoa(unescape(encodeURIComponent(serialize(s))));
    expect(importSave(oldExport).colonists).toBe(77);
  });

  it('makes the late-game save much smaller', () => {
    const s = makeStressState(JSON.parse(readFileSync('tests/fixtures/late-run.json', 'utf8')));
    const plain = serialize(s).length;
    const packed = exportSave(s).length;
    expect(packed).toBeLessThan(plain / 8);
    expect(importSave(exportSave(s)).bases.length).toBe(s.bases.length);
  });
});
