import type { GameState } from '../core';
import { BUILDINGS, RESOURCES, type BuildingId, type ResourceAmounts, type ResourceId } from '../data';
import { costText } from './format';
import { amountAt, buildingCost, hasBuilding, missingResources, upgradeCost } from '../core';

/** The dome stages in order (Balance 01.12): each one is an upgrade of the one before. */
const DOME_STAGES: BuildingId[] = ['domeFoundation', 'domeFrame', 'domeGlazing', 'pressureDome'];

/** "Glass 120 / 260 kg" for what the next step is still waiting on. */
function waitingOn(s: GameState, cost: ResourceAmounts): string {
  const alpha = s.bases[0]!;
  const missing = missingResources(s, cost, alpha);
  if (missing.length === 0) return ' You have everything: print it.';
  return ' Still needed: ' + missing.map((id) => `${id === 'spool' ? 'Spools' : RESOURCES[id].name} ${Math.floor(amountAt(s, id, alpha))}/${cost[id]}`).join(', ') + '.';
}

/**
 * Food comes first once the colony eats more than it grows (Marius, 02.12: food ran out and it was
 * not clear how to make more). Shown when Food lasts under 10 min, or while on Emergency Rations.
 */
function feedGoal(s: GameState, rate: number): { title: string; text: string } | null {
  if (!s.stats.everBuilt.includes('hydroBox')) return null;
  const food = s.resources.food;
  if (!s.onRations && (rate >= 0 || food / -rate > 600)) return null;
  const farm = s.research.done.includes('hydroponics2') ? 'Print more Hydro Boxes, upgrade them to Greenhouses' : 'Print more Hydro Boxes';
  const how = `${farm} and put colonists to work in them.`;
  if (s.onRations)
    return { title: 'Grow more food', text: `You are living on Emergency Rations: everything runs at half speed and manual work gives 50 %. Food buildings keep full speed. ${how}` };
  return { title: 'Grow more food', text: `Your colony eats ${Math.abs(rate * 60).toFixed(1)} kg Food per minute more than it grows. ${how}` };
}

/** The "next goal" hint on the right. Always something 30 s – 5 min away (design rule). */
export function nextGoal(s: GameState, rates: Partial<Record<ResourceId, number>> = {}): { title: string; text: string } {
  const built = (id: BuildingId) => s.stats.everBuilt.includes(id);
  const alpha = s.bases[0]!;
  const food = feedGoal(s, rates.food ?? 0);
  if (food) return food;
  if (!built('solarPanel'))
    return { title: 'Power up', text: 'Mine Regolith by hand, then print a Solar Panel (1 Spool, 20 kg Regolith).' };
  if (!built('regolithScraper'))
    return { title: 'Automate mining', text: 'Make Spools from Regolith and print a Regolith Scraper.' };
  if (!built('iceExtractor') || !built('o2Generator'))
    return { title: 'Breathe easy', text: 'Your oxygen is running out. Print an Ice Extractor and an O₂ Generator.' };
  if (!built('sifter') || !built('glassKiln'))
    return { title: 'Make glass', text: 'Everything from here needs Glass. Print a Sifter (Regolith → Silica) and a Glass Kiln (Silica → Glass).' };
  if (!built('hydroBox')) return { title: 'Grow food', text: 'Print a Hydro Box before your food runs out.' };

  // Phase 1 ends with the Pressure Dome, built in four stages.
  if (s.domeAt === null) {
    if (!built('storageDepot'))
      return { title: 'More room', text: 'The dome needs more Glass and Regolith than one base can store. Print a Storage Depot.' };
    const stage = alpha.buildings.find((b) => DOME_STAGES.includes(b.upgradeTo ?? b.type));
    if (!stage)
      return { title: 'Lay the foundation', text: `Print the Dome Foundation (${costText(buildingCost(alpha, 'domeFoundation'))}), stage 1 of 4 of the Pressure Dome.` + waitingOn(s, buildingCost(alpha, 'domeFoundation')) };
    if (stage.status !== 'active')
      return { title: `Printing the ${BUILDINGS[stage.upgradeTo ?? stage.type].name}`, text: 'Meanwhile: more Glass Kilns make the next stage come faster.' };
    const next = BUILDINGS[stage.type].upgradesTo;
    if (next === 'domeGlazing' && !built('batteryBank'))
      return { title: 'Prepare for the night', text: 'Once the dome stands, the sun sets. Print a Battery Bank to keep the lights on.' };
    if (next) {
      const cost = upgradeCost(stage.type, next);
      const kilns = alpha.buildings.filter((b) => b.type === 'glassKiln').length;
      return {
        title: `Upgrade to ${BUILDINGS[next].name}`,
        text: `Stage ${DOME_STAGES.indexOf(next) + 1} of 4: ${costText(cost)}.` + waitingOn(s, cost) + (kilns < 5 ? ' More Glass Kilns make Glass faster.' : ''),
      };
    }
  }

  if (!built('bunkPod')) return { title: 'Make room', text: 'Print a Bunk Pod so the drop pods have beds to fill.' };
  if (!built('researchLab')) return { title: 'Start research', text: 'Print a Research Lab and research Rover Navigation.' };
  if (!s.research.done.includes('roverNavigation'))
    return { title: 'Research', text: 'Research Rover Navigation to explore new regions.' };
  if (s.exploredRegions.length < 2) return { title: 'Explore', text: 'Open Regions and send the Rover out.' };
  if (s.bases.length < 2) return { title: 'Expand', text: 'Found Base Beta with a New Base Kit in an explored region.' };
  if (!s.research.done.includes('interBaseTransport'))
    return {
      title: 'Connect your bases',
      text: s.research.active === 'interBaseTransport'
        ? 'Researching Inter-Base Transport. Until it is done, every base keeps its own Regolith, Spools and Iron.'
        : 'Research Inter-Base Transport so your bases share materials. Until then each base only has its own.',
    };
  if (!s.research.done.includes('geothermal') && s.stats.nightsWithoutBrownout === 0 && s.domeAt !== null && s.simSeconds - s.domeAt > 600)
    return { title: 'Power through the night', text: 'Nights drain your batteries. Build more Battery Banks, and research Geothermal Drilling for power that never sets.' };
  if (!s.research.done.includes('smelting')) return { title: 'Iron Age', text: 'Research Smelting, then build an Ore Drill and Smelter in an iron-rich region.' };
  if (!hasBuilding(alpha, 'pressureDome')) return { title: 'Finish the dome', text: 'Your first base still needs its Pressure Dome.' };
  return { title: 'Grow the colony', text: 'Reach 20 colonists and research Steel Metallurgy. (End of the prototype content.)' };
}
