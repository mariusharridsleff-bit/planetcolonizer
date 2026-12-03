import { BUILDING_SCENE, CONVEYOR_LINKS, SCENE, type BuildingId, type SceneSlot } from '../../data';

/** Where one drawing stands in the base scene, in % of the scene box (so it scales with the panel). */
export interface SceneItem {
  type: BuildingId;
  /** Which copy of a stack this is (0 = the one nearest the dome). */
  copy: number;
  left: number;
  top: number;
  width: number;
  row: 'back' | 'center' | 'front';
}
export interface SceneSign {
  type: BuildingId;
  count: number;
  left: number;
  top: number;
}
export interface SceneConveyor {
  from: BuildingId;
  to: BuildingId;
  left: number;
  top: number;
  width: number;
}
export interface SceneLayout {
  items: SceneItem[];
  signs: SceneSign[];
  conveyors: SceneConveyor[];
  /** < 1 when the base is wider than the scene and everything is drawn smaller. */
  zoom: number;
  /** Scene content width as a multiple of the visible width (> 1 means it scrolls sideways). */
  span: number;
}

const ROW_OF: Record<SceneSlot, 'back' | 'center' | 'front'> = {
  center: 'center', backLeft: 'back', backRight: 'back', frontLeft: 'front', frontRight: 'front',
};
const linked = (a: BuildingId, b: BuildingId) => CONVEYOR_LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/**
 * Lays out a base: the dome in the middle, every other type outward from it in its slot, like
 * buildings side by side (at most SCENE.maxCopies, then a ×N sign). When the base gets wider than the
 * scene, everything is drawn smaller so the whole base always fits. Pure, so it can be tested.
 */
export function layoutScene(groups: { type: BuildingId; count: number }[]): SceneLayout {
  const placed: { type: BuildingId; copy: number; x: number; s: number; row: 'back' | 'center' | 'front' }[] = [];
  const signSpots: { type: BuildingId; count: number; cx: number; s: number; row: 'back' | 'front' | 'center' }[] = [];
  const belts: { from: BuildingId; to: BuildingId; x1: number; x2: number; s: number }[] = [];
  let minX = 0;
  let maxX = 0;

  const center = groups.find((g) => BUILDING_SCENE[g.type].slot === 'center');
  let domeHalf = 0;
  if (center) {
    const s = SCENE.center.scale * (BUILDING_SCENE[center.type].scale ?? 1);
    placed.push({ type: center.type, copy: 0, x: -80 * s, s, row: 'center' });
    domeHalf = 58 * s;
    minX = -domeHalf;
    maxX = domeHalf;
  }

  const slots: SceneSlot[] = ['backLeft', 'backRight', 'frontLeft', 'frontRight'];
  for (const slot of slots) {
    const row = ROW_OF[slot] as 'back' | 'front';
    const side = slot.endsWith('Left') ? -1 : 1;
    const list = groups.filter((g) => g.count > 0 && BUILDING_SCENE[g.type].slot === slot)
      .sort((a, b) => BUILDING_SCENE[a.type].order - BUILDING_SCENE[b.type].order);
    // Back rows may tuck in behind the dome; front rows start at its foot.
    let cursor = center ? domeHalf * (row === 'back' ? 0.75 : 0.85) : 8;
    let prev: { type: BuildingId; outer: number; s: number } | null = null;
    for (const g of list) {
      const s = SCENE[row].scale * (BUILDING_SCENE[g.type].scale ?? 1);
      const w = 160 * s;
      const m = SCENE.sideMargin * s;
      const vw = w - 2 * m;
      const k = Math.min(g.count, SCENE.maxCopies);
      const step = vw * SCENE.copyStep;
      const gw = vw + (k - 1) * step;
      const link = prev && linked(prev.type, g.type);
      if (link) cursor += 18 * s;
      const visLeft = side > 0 ? cursor : -cursor - gw;
      if (link && prev) {
        const inner = side > 0 ? prev.outer : visLeft + gw;
        const outer = side > 0 ? visLeft : prev.outer;
        belts.push({ from: prev.type, to: g.type, x1: Math.min(inner, outer), x2: Math.max(inner, outer), s });
      }
      // Copies grow outward from the dome; the nearest one is drawn last so it is in front.
      for (let i = k - 1; i >= 0; i--) {
        const offset = side > 0 ? i * step : gw - vw - i * step;
        placed.push({ type: g.type, copy: i, x: visLeft + offset - m, s, row });
      }
      if (g.count > SCENE.maxCopies) signSpots.push({ type: g.type, count: g.count, cx: visLeft + gw / 2, s, row });
      minX = Math.min(minX, visLeft);
      maxX = Math.max(maxX, visLeft + gw);
      prev = { type: g.type, outer: side > 0 ? visLeft + gw : visLeft, s };
      cursor += gw + SCENE.gap * s * 2;
    }
  }

  const half = Math.max(SCENE.width / 2, Math.max(-minX, maxX) + 10);
  const zoom = Math.max(SCENE.minZoom, SCENE.width / 2 / half);
  /** Positions are in % of the content box, which is `span` times as wide as the visible scene. */
  const span = (2 * half * zoom) / SCENE.width;
  const X = (x: number) => ((x + half) / (2 * half)) * 100;
  const W = (w: number) => ((w * zoom) / SCENE.width / span) * 100;
  const ground = (row: 'back' | 'center' | 'front') => SCENE[row].ground;
  const order = { back: 0, center: 1, front: 2 };

  return {
    zoom,
    span,
    items: placed
      .map((p) => ({
        type: p.type, copy: p.copy, row: p.row,
        left: X(p.x),
        top: ((ground(p.row) - 100 * p.s * zoom) / SCENE.height) * 100,
        width: W(160 * p.s),
      }))
      .sort((a, b) => order[a.row] - order[b.row]),
    signs: signSpots.map((sp) => ({
      type: sp.type, count: sp.count, left: X(sp.cx),
      top: ((ground(sp.row) - 82 * sp.s * zoom) / SCENE.height) * 100,
    })),
    conveyors: belts.map((b) => ({
      from: b.from, to: b.to, left: X(b.x1), width: W(b.x2 - b.x1),
      top: ((SCENE.front.ground - 7 * b.s * zoom) / SCENE.height) * 100,
    })),
  };
}
