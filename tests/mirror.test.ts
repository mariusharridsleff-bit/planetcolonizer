import { describe, expect, it } from 'vitest';
import { patch } from '../src/ui/mirror';

describe('reactive mirror', () => {
  it('copies only what changed and keeps the target in step', () => {
    const src: any = { a: 1, list: [{ id: 1, n: 0 }, { id: 2, n: 0 }], deep: { x: { y: 1 } }, gone: 5 };
    const target: any = structuredClone(src);
    const shadow: any = structuredClone(src);
    const keepRef = target.list[0];
    src.a = 2;
    src.list[0].n = 7;
    src.list.push({ id: 3, n: 1 });
    src.deep.x = { y: 2, z: [1] };
    delete src.gone;
    src.added = 'yes';
    patch(target, src, shadow);
    expect(target).toEqual(src);
    expect(shadow).toEqual(src);
    expect(target.list[0]).toBe(keepRef);
    src.list.splice(0, 1);
    src.deep = null;
    patch(target, src, shadow);
    expect(target).toEqual(src);
    // The copies never share objects with the engine's state.
    expect(target.list[0]).not.toBe(src.list[0]);
  });
});
