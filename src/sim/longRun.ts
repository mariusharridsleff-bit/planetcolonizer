/**
 * Long-run pacing check (Marius, 03.12: "this should be playable for many hours, not 30–40 minutes").
 * The first-hour player from firstHour.ts plays on, and a simple growth player is added on top:
 * it keeps life support ahead of the arks, prints housing before they land, expands domes,
 * surveys thin deposits and founds new bases at the biggest deposits it has found.
 *
 * It only uses the public engine (src/core). Run with `npm run sim` (writes docs/SIM_LONG_REPORT.md).
 */
import { BALANCE, BUILDINGS, DEPOSIT_KINDS, DEPOSITS, REGIONS, TECH_IDS, type BuildingId, type DepositKind } from '../data';
import {
  arkName,
  bedsForNextArk,
  build,
  buildBlocker,
  canFoundBase,
  canLaunchRover,
  canSurvey,
  depositFactor,
  domeCapacity,
  earthHabitability,
  expandDome,
  expeditionSeconds,
  foundBase,
  idleColonists,
  setWorkers,
  isBuildingUnlocked,
  isRoverBusy,
  isTechAvailable,
  isTechDone,
  landingPerMinute,
  launchRover,
  launchSurvey,
  nextDomeTier,
  plannedBeds,
  roomFor,
  startResearch,
  upgradeBuilding,
  upgradeCost,
  canAfford,
  waitingInOrbit,
  type Base,
  type GameState,
  type Telemetry,
} from '../core';
import { simulateFirstHour, type SimOptions } from './firstHour';

const anyLabPrinting = (state: GameState) => state.bases.some((b) => b.buildings.some((x) => x.type === 'researchLab' && x.status !== 'active'));
const printing = (base: Base, type: BuildingId) => base.buildings.some((b) => (b.type === type || b.upgradeTo === type) && b.status !== 'active');

/** The base that mines `kind` best right now (richest deposit), if any can build there. */
function bestBaseFor(state: GameState, type: BuildingId): Base | undefined {
  const kind = BUILDINGS[type].deposit;
  const ok = state.bases.filter((b) => buildBlocker(state, b, type) === null && !printing(b, type));
  if (!kind) return ok[0];
  return ok.sort((a, b) => depositFactor(b, kind) - depositFactor(a, kind))[0];
}

/** One growth decision, at most every 2 s of game time; at most one growth print every 15 s. */
let nextAt = 0;
let nextGrowth = 0;
function grow(state: GameState, base: Base | undefined, type: BuildingId, now: number): boolean {
  if (!base || state.simSeconds < nextGrowth) return false;
  if (!build(state, base.id, type, now)) return false;
  nextGrowth = state.simSeconds + 15;
  return true;
}
export function longPlayer(state: GameState, t: Telemetry | null, now: number): void {
  if (state.simSeconds < nextAt || state.domeAt === null || !t) return;
  nextAt = state.simSeconds + 2;

  // Research everything, in the order it opens.
  if (!state.research.active) {
    const tech = TECH_IDS.find((id) => isTechAvailable(state, id));
    if (tech) startResearch(state, tech, now);
  }

  // Keep the Research Labs staffed (the first-hour player fills life support first).
  for (const base of state.bases) {
    for (const lab of base.buildings.filter((b) => b.type === 'researchLab' && b.status === 'active')) {
      while (lab.workers < BUILDINGS.researchLab.workerSlots) {
        const donor = state.bases.flatMap((x) => x.buildings).find((b) => (b.type === 'regolithScraper' || b.type === 'hydroBox' || b.type === 'iceExtractor') && b.workers > 1);
        if (!donor && idleColonists(state) === 0) break;
        if (donor) setWorkers(state, donor.uid, donor.workers - 1, now);
        if (!setWorkers(state, lab.uid, lab.workers + 1, now)) break;
      }
    }
  }
  // A second lab once the colony is bigger.
  if (state.colonists > 40 && !anyLabPrinting(state) && state.bases[0]!.buildings.filter((b) => b.type === 'researchLab').length < Math.floor(state.colonists / 40) + 1) {
    build(state, state.bases[0]!.id, 'researchLab', now);
  }

  // Life support for everyone here, in orbit and on the next ark.
  const a = state.arrivals;
  const coming = waitingInOrbit(state) + (a.announced ? a.size : 0);
  const need = (id: 'oxygen' | 'water' | 'food') => BALANCE.consumptionPerColonist[id] * coming;
  const LIFE: [('oxygen' | 'water' | 'food'), BuildingId][] = [['water', 'iceExtractor'], ['oxygen', 'o2Generator'], ['food', 'hydroBox']];
  const anyPrinting = (type: BuildingId) => state.bases.some((b) => printing(b, type));
  for (const [id, type] of LIFE) {
    if ((t.rates[id] ?? 0) < need(id) + 0.01 && !anyPrinting(type)) grow(state, bestBaseFor(state, type), type, now);
  }
  // Power that lasts the night.
  for (const base of state.bases) {
    if (base.brownoutEpisode && isBuildingUnlocked(state, 'geothermalTap') && !printing(base, 'geothermalTap') && buildBlocker(state, base, 'geothermalTap') === null) {
      build(state, base.id, 'geothermalTap', now);
    }
  }
  // Raw materials.
  if (state.resources.regolith < 300 && !anyPrinting('regolithScraper')) grow(state, bestBaseFor(state, 'regolithScraper'), 'regolithScraper', now);
  if (state.resources.glass < 100 && !anyPrinting('sifter') && !anyPrinting('glassKiln')) {
    const base = bestBaseFor(state, 'sifter');
    if (base && base.buildings.filter((b) => b.type === 'sifter').length <= base.buildings.filter((b) => b.type === 'glassKiln').length) grow(state, base, 'sifter', now);
    else grow(state, base, 'glassKiln', now);
  }

  // Beds ahead of the arks: Bunk Pods, then bigger domes, then new bases.
  if (a.announced && a.size > bedsForNextArk(state)) {
    const home = state.bases.find((b) => roomFor(state, b, 'bunkPod') > 0 && buildBlocker(state, b, 'bunkPod') === null);
    if (home) build(state, home.id, 'bunkPod', now);
  }
  for (const base of state.bases) {
    const cap = domeCapacity(state, base);
    if (cap > 0 && plannedBeds(base) >= cap * 0.8 && nextDomeTier(base)) expandDome(state, base.id, now);
    // Upgrade Bunk Pods to Habitat Modules where the dome has room.
    for (const b of base.buildings) {
      if (b.type === 'bunkPod' && b.status === 'active' && isBuildingUnlocked(state, 'habitatModule') && canAfford(state, upgradeCost('bunkPod', 'habitatModule'), base)) upgradeBuilding(state, b.uid, now);
      if (b.type === 'landingPad' && b.status === 'active' && isBuildingUnlocked(state, 'spaceport') && canAfford(state, upgradeCost('landingPad', 'spaceport'), base)) upgradeBuilding(state, b.uid, now);
    }
  }

  // Landing: enough to bring the next ark down within half the time it can wait.
  if (isTechDone(state, 'landingGuidance') && landingPerMinute(state) * 5 < Math.max(coming, a.size)) {
    const base = bestBaseFor(state, 'landingPad');
    if (base) build(state, base.id, 'landingPad', now);
  }

  // Thin deposits: survey nearby.
  if (!isRoverBusy(state)) {
    const thin = state.bases
      .map((base) => ({ base, f: Math.min(...DEPOSIT_KINDS.map((k) => (base.deposits[k] ? depositFactor(base, k) : 1))) }))
      .filter((x) => x.f < 0.85)
      .sort((x, y) => x.f - y.f)[0];
    if (thin && canSurvey(state, thin.base.id)) launchSurvey(state, thin.base.id, now);
  }

  // Housing full everywhere: explore and found a base at the biggest deposits found.
  const full = state.bases.every((b) => domeCapacity(state, b) === 0 || (plannedBeds(b) >= domeCapacity(state, b) * 0.8 && !nextDomeTier(b)));
  if (full) {
    const free = REGIONS.filter((r) => state.exploredRegions.includes(r.id) && !state.bases.some((b) => b.regionId === r.id));
    const total = (r: (typeof REGIONS)[number]) => Object.values(r.deposits).reduce((s, v) => s + (v ?? 0), 0);
    const pick = free.sort((x, y) => total(y) - total(x))[0];
    if (pick && canFoundBase(state, pick.id)) foundBase(state, pick.id, now);
    else if (!pick && !isRoverBusy(state)) {
      const next = REGIONS.filter((r) => !state.exploredRegions.includes(r.id)).sort((x, y) => expeditionSeconds(state, x.id) - expeditionSeconds(state, y.id))[0];
      if (next && canLaunchRover(state, next.id)) launchRover(state, next.id, now);
    }
  }
}

export interface LongRow {
  hour: number;
  colonists: number;
  inOrbit: number;
  died: number;
  lost: number;
  wave: number;
  arkSize: number;
  bases: number;
  earth: number;
  /** Mines' speed on Alpha's deposits (1 = rich). */
  alpha: Partial<Record<DepositKind, number>>;
  /** Lowest mine speed on any base. */
  worst: number;
}

export function simulateLong(hours = 8, opts: SimOptions = {}): { rows: LongRow[]; final: GameState } {
  nextAt = 0;
  nextGrowth = 0;
  const rows: LongRow[] = [];
  let final: GameState | null = null;
  let nextRow = 0;
  simulateFirstHour({
    ...opts,
    minutes: hours * 60,
    extra: longPlayer,
    probe: (state) => {
      if (state.simSeconds < nextRow) return;
      nextRow += 1800;
      const alpha = state.bases[0]!;
      rows.push({
        hour: Math.round((state.simSeconds / 3600) * 10) / 10,
        colonists: state.colonists,
        inOrbit: waitingInOrbit(state),
        died: state.stats.colonistsDied,
        lost: state.stats.colonistsLost,
        wave: state.arrivals.wave,
        arkSize: state.arrivals.size,
        bases: state.bases.length,
        earth: earthHabitability(state),
        alpha: Object.fromEntries(DEPOSIT_KINDS.filter((k) => alpha.deposits[k]).map((k) => [k, depositFactor(alpha, k)])),
        worst: Math.min(1, ...state.bases.flatMap((b) => DEPOSIT_KINDS.filter((k) => b.deposits[k] && b.buildings.some((x) => BUILDINGS[x.type].deposit === k)).map((k) => depositFactor(b, k)))),
      });
    },
    onFinish: (s) => (final = s),
  });
  return { rows, final: final! };
}

/** Markdown report (Norwegian, game names in English). */
export function formatLongReport(hours: number, r: { rows: LongRow[]; final: GameState }): string {
  const pct = (v: number | undefined) => (v === undefined ? '–' : `${Math.round(v * 100)} %`);
  const lines = [
    '# Balanseringssimulator – lang runde',
    '',
    `Samme aktive spiller som i den første timen, pluss en enkel vekstspiller som holder livsgrunnlaget foran arkene, printer senger før de lander, utvider domer, sender Roveren på survey når en deposit blir tynn og grunnlegger nye baser ved de største depositene. ${hours} timer, generert av \`npm run sim\`.`,
    '',
    '| Time | Kolonister | I bane | Døde | Tapt i bane | Neste ark | Størrelse | Baser | Jorda | Alpha Regolith | Alpha Ice | Tregeste mine |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const row of r.rows) {
    lines.push(`| ${row.hour} | ${row.colonists} | ${row.inOrbit} | ${row.died} | ${row.lost} | ${arkName(row.wave)} | ${row.arkSize} | ${row.bases} | ${Math.round(row.earth)} % | ${pct(row.alpha.regolith)} | ${pct(row.alpha.ice)} | ${pct(row.worst)} |`);
  }
  const f = r.final;
  lines.push('', '## Til slutt', '');
  lines.push(`- Kolonister: ${f.colonists} (topp ${f.stats.peakColonists}), ankommet ${f.stats.colonistsArrived}, døde ${f.stats.colonistsDied}, tapt i bane ${f.stats.colonistsLost}, ble igjen på Jorda ${f.stats.leftBehind}`);
  lines.push(`- Baser: ${f.bases.map((b) => b.name).join(', ')}`);
  lines.push(`- Forskning: ${f.research.done.length} av ${TECH_IDS.length}`);
  for (const base of f.bases) {
    const deps = DEPOSIT_KINDS.filter((k) => base.deposits[k]).map((k) => `${DEPOSITS[k].name} ${Math.round(base.deposits[k]!.mined / 1000)}/${Math.round(base.deposits[k]!.size / 1000)} t (${pct(depositFactor(base, k))})`);
    lines.push(`- ${base.name} (${REGIONS.find((x) => x.id === base.regionId)?.name}): ${deps.join(', ')}; surveys ${base.surveys ?? 0}`);
  }
  return lines.join('\n') + '\n';
}
