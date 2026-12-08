import { describe, expect, it } from 'vitest';
import { BUILDINGS, TECHS, TECH_IDS } from '../src/data';
import {
  build, buildableTypes, createInitialState, getAlerts, hiddenTechCount, howToMake, isResearchOpen, isTechAvailable, migrate,
  canSpareInputs, isRuleOn, setAutomationRule, setSpareInputsFor, startResearch, tick,
} from '../src/core';

const NOW = 1_000_000;

describe('unlock one thing at a time (Marius, 08.12)', () => {
  it('starts with only power, oxygen, water, food and the dome open', () => {
    const s = createInitialState(NOW);
    expect(buildableTypes(s).sort()).toEqual(['domeFoundation', 'hydroBox', 'iceExtractor', 'o2Generator', 'solarPanel']);
  });

  it('the Research Lab comes right after the Regolith Scraper, and the Research menu with the Lab', () => {
    const s = createInitialState(NOW);
    s.stats.everBuilt.push('solarPanel');
    expect(buildableTypes(s)).not.toContain('researchLab');
    s.stats.everBuilt.push('regolithScraper');
    expect(buildableTypes(s)).toContain('researchLab');
    expect(isResearchOpen(s)).toBe(false);
    Object.assign(s.resources, { spool: 20, regolith: 400 });
    expect(build(s, 'alpha', 'researchLab', NOW)).toBe(true);
    tick(s, BUILDINGS.researchLab.printSeconds + 1, NOW);
    expect(isResearchOpen(s)).toBe(true);
  });

  it('before the dome only phase 1 building research is offered, the rest stays hidden', () => {
    const s = createInitialState(NOW);
    const open = TECH_IDS.filter((id) => isTechAvailable(s, id));
    expect(open.length).toBeGreaterThan(0);
    for (const id of open) {
      expect(TECHS[id].early).toBe(true);
      expect(Object.values(BUILDINGS).some((b) => b.unlock.kind === 'research' && b.unlock.tech === id)).toBe(true);
    }
    expect(isTechAvailable(s, 'roverNavigation')).toBe(false);
    expect(hiddenTechCount(s)).toBe(TECH_IDS.length - open.length);
    s.domeAt = 100;
    expect(isTechAvailable(s, 'roverNavigation')).toBe(true);
  });

  it('Glassmaking unlocks the Sifter, and the Glass Kiln follows the Sifter', () => {
    const s = createInitialState(NOW);
    expect(buildableTypes(s)).not.toContain('sifter');
    s.bases[0]!.buildings.push({ ...s.bases[0]!.buildings[0]!, uid: 999, type: 'researchLab', status: 'active' });
    expect(startResearch(s, 'glassmaking', NOW)).toBe(true);
    s.research.progressRp = TECHS.glassmaking.costRp;
    tick(s, 0.1, NOW);
    expect(buildableTypes(s)).toContain('sifter');
    expect(buildableTypes(s)).not.toContain('glassKiln');
  });

  it('an old save keeps what it had: built buildings and the dome grant phase 1 research', () => {
    const s = createInitialState(NOW);
    s.stats.everBuilt.push('sifter', 'glassKiln', 'storageDepot');
    const loaded = migrate(JSON.parse(JSON.stringify(s)));
    expect(loaded.research.done).toEqual(expect.arrayContaining(['glassmaking', 'bulkStorage']));
    expect(loaded.research.done).not.toContain('energyStorage');
    loaded.domeAt = 10;
    const again = migrate(JSON.parse(JSON.stringify(loaded)));
    expect(again.research.done).toEqual(expect.arrayContaining(['energyStorage', 'foodPreservation']));
    expect(new Set(again.research.done).size).toBe(again.research.done.length);
  });
});

describe('what to buy for more (Marius, 08.12)', () => {
  it('names the building that makes a resource, or the research that unlocks one', () => {
    const s = createInitialState(NOW);
    expect(howToMake(s, 'water')?.build).toBe('iceExtractor');
    expect(howToMake(s, 'oxygen')?.build).toBe('o2Generator');
    expect(howToMake(s, 'oxygen')?.text).toMatch(/O₂ Generator/);
    const glass = howToMake(s, 'glass');
    expect(glass?.build).toBeNull();
    expect(glass?.research).toBe('glassmaking');
    s.research.done.push('glassmaking');
    expect(howToMake(s, 'glass')?.build).toBe('sifter');
    s.stats.everBuilt.push('sifter');
    expect(howToMake(s, 'glass')?.build).toBe('glassKiln');
  });

  it('picks the strongest building that is unlocked', () => {
    const s = createInitialState(NOW);
    s.research.done.push('steelMetallurgy', 'advancedLifeSupport');
    s.domeAt = 1;
    expect(howToMake(s, 'water')?.build).toBe('deepIceMine');
  });

  it('a running-low alert says what to print and jumps to it', () => {
    const s = createInitialState(NOW);
    s.resources.water = 0.5;
    const t = tick(s, 0.1, NOW);
    const a = getAlerts(s, t).find((x) => x.id === 'life-water');
    expect(a?.text).toMatch(/Ice Extractor/);
    expect(a?.target.build).toBe('iceExtractor');
  });
});

describe('Process Control: Spare the inputs (Marius, 08.12)', () => {
  function farm() {
    const s = createInitialState(NOW);
    s.domeAt = 1;
    const capsule = s.bases[0]!.buildings[0]!;
    s.bases[0]!.buildings.push({ ...capsule, uid: 901, type: 'hydroBox', status: 'active', enabled: true, powered: true });
    s.resources.water = 10; // 5 % of 200
    s.resources.food = 95; // 95 % of 100
    return s;
  }
  const hydro = (s: ReturnType<typeof farm>) => s.bases[0]!.buildings.find((b) => b.uid === 901)!;

  it('pauses a Hydro Box while water is low and food plentiful, and starts it again', () => {
    const s = farm();
    tick(s, 3, NOW);
    expect(hydro(s).enabled).toBe(true); // not researched yet
    s.research.done.push('processControl');
    tick(s, 3, NOW);
    expect(hydro(s).enabled).toBe(false);
    expect(hydro(s).pausedUntil).toBeGreaterThan(s.simSeconds);
    s.resources.water = 150;
    for (let i = 0; i < 35; i++) tick(s, 2, NOW);
    expect(hydro(s).enabled).toBe(true);
  });

  it('is easy to switch off, which ends every pause', () => {
    const s = farm();
    s.research.done.push('processControl');
    tick(s, 3, NOW);
    expect(hydro(s).enabled).toBe(false);
    expect(setAutomationRule(s, 'spareInputs', { on: false }, NOW)).toBe(true);
    expect(isRuleOn(s, 'spareInputs')).toBe(false);
    tick(s, 3, NOW);
    expect(hydro(s).enabled).toBe(true);
    expect(hydro(s).pausedUntil).toBeUndefined();
  });

  it('only appears after the Pressure Dome', () => {
    const s = createInitialState(NOW);
    expect(isTechAvailable(s, 'processControl')).toBe(false);
    s.domeAt = 1;
    expect(isTechAvailable(s, 'processControl')).toBe(true);
  });
});

describe('Auto-pause per stack (Marius, 08.12)', () => {
  it('a stack switched off is never paused, and switching it off ends its pause', () => {
    const s = createInitialState(NOW);
    s.domeAt = 1;
    s.research.done.push('processControl');
    const capsule = s.bases[0]!.buildings[0]!;
    s.bases[0]!.buildings.push({ ...capsule, uid: 902, type: 'hydroBox', status: 'active', enabled: true, powered: true });
    s.resources.water = 10;
    s.resources.food = 95;
    const box = () => s.bases[0]!.buildings.find((b) => b.uid === 902)!;
    tick(s, 3, NOW);
    expect(box().enabled).toBe(false);
    expect(setSpareInputsFor(s, 'hydroBox', false, NOW)).toBe(true);
    tick(s, 3, NOW);
    expect(box().enabled).toBe(true);
    tick(s, 3, NOW);
    expect(box().enabled).toBe(true);
    expect(canSpareInputs('hydroBox')).toBe(true);
    expect(canSpareInputs('solarPanel')).toBe(false);
  });
});
