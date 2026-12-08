/**
 * Keeps the reactive copy of the game state in step with the plain one the engine runs on.
 *
 * Why (performance test 08.12): the engine used to tick straight on Svelte's deep `$state` proxy.
 * Every read and write then went through the proxy, which made a late-game tick (24 bases,
 * ~14 000 buildings) about ten times slower than plain objects: the page froze. Now the engine
 * runs on a plain object, and after each step only the values that changed are written to the
 * reactive copy, so the UI still updates field by field.
 *
 * `shadow` is a plain copy of the state as it was at the last sync. Comparing against it, instead
 * of reading the reactive copy, keeps the comparison off the proxy too.
 */
type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return v !== null && typeof v === 'object';
}

function clone<T>(v: T): T {
  return isObj(v) ? structuredClone(v) : v;
}

/** Writes every difference between `src` and `shadow` into `target` (reactive) and `shadow`. */
export function patch(target: Obj, src: Obj, shadow: Obj): void {
  if (Array.isArray(src)) {
    const t = target as unknown as unknown[];
    const sh = shadow as unknown as unknown[];
    if (sh.length > src.length) {
      t.length = src.length;
      sh.length = src.length;
    }
    for (let i = 0; i < src.length; i++) patchKey(target, src, shadow, i as unknown as string);
    return;
  }
  const keys = Object.keys(src);
  for (let i = 0; i < keys.length; i++) patchKey(target, src, shadow, keys[i]!);
  // Every key of src is in shadow now, so equal counts mean nothing was removed.
  const old = Object.keys(shadow);
  if (old.length === keys.length) return;
  for (const k of old) {
    if (!(k in src)) {
      delete target[k];
      delete shadow[k];
    }
  }
}

/** The reactive object that belongs to each shadow object (saves a proxy read per object per sync). */
const targets = new WeakMap<Obj, Obj>();

function patchKey(target: Obj, src: Obj, shadow: Obj, k: string) {
  const v = src[k];
  const old = shadow[k];
  if (!isObj(v)) {
    if (v === old && k in shadow) return;
  } else if (isObj(old) && Array.isArray(v) === Array.isArray(old)) {
    let t = targets.get(old);
    if (!t) {
      const read = target[k];
      if (isObj(read)) targets.set(old, (t = read));
    }
    if (t) {
      patch(t, v, old);
      return;
    }
  }
  target[k] = clone(v);
  shadow[k] = clone(v);
}
