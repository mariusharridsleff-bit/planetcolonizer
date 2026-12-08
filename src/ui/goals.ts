import type { GameState } from '../core';
import { ARRIVALS, BUILDINGS, RESOURCES, TECHS, type BuildingId, type ResourceAmounts, type ResourceId } from '../data';
import { clock, costText } from './format';
import { amountAt, arkName, bedsForNextArk, buildingCost, hasBuilding, isBuildingUnlocked, missingResources, techForBuilding, upgradeCost } from '../core';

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

/**
 * A goal that needs a building (Marius, 08.12: most of phase 1 unlocks through research). While it
 * is locked, the goal says which research unlocks it, or that it is being researched.
 */
function printGoal(s: GameState, id: BuildingId, title: string, text: string): { title: string; text: string } {
  const tech = techForBuilding(id);
  if (isBuildingUnlocked(s, id) || !tech) return { title, text };
  const name = TECHS[tech].name;
  if (s.research.active === tech) return { title, text: `Researching ${name} in the Research Lab. Then: ${text}` };
  return { title, text: `Research ${name} in the Research Lab (Research menu on the left). Then: ${text}` };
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
  if (!built('researchLab'))
    return { title: 'Start research', text: 'Print a Research Lab. Until the dome stands it works out how to print new buildings, one at a time.' };
  if (!built('sifter') || !built('glassKiln'))
    return printGoal(s, 'sifter', 'Make glass', 'Everything from here needs Glass. Print a Sifter (Regolith → Silica) and a Glass Kiln (Silica → Glass).');
  if (!built('hydroBox')) return { title: 'Grow food', text: 'Print a Hydro Box before your food runs out.' };

  // Phase 1 ends with the Pressure Dome, built in four stages.
  if (s.domeAt === null) {
    if (!built('storageDepot'))
      return printGoal(s, 'storageDepot', 'More room', 'The dome needs more Glass and Regolith than one base can store. Print a Storage Depot.');
    const stage = alpha.buildings.find((b) => DOME_STAGES.includes(b.upgradeTo ?? b.type));
    if (!stage)
      return { title: 'Lay the foundation', text: `Print the Dome Foundation (${costText(buildingCost(s, alpha, 'domeFoundation'))}), stage 1 of 4 of the Pressure Dome.` + waitingOn(s, buildingCost(s, alpha, 'domeFoundation')) };
    if (stage.status !== 'active')
      return { title: `Printing the ${BUILDINGS[stage.upgradeTo ?? stage.type].name}`, text: 'Meanwhile: more Glass Kilns make the next stage come faster.' };
    const next = BUILDINGS[stage.type].upgradesTo;
    if (next === 'domeGlazing' && !built('batteryBank'))
      return printGoal(s, 'batteryBank', 'Prepare for the night', 'Once the dome stands, the sun sets. Print a Battery Bank to keep the lights on.');
    if (next) {
      const cost = upgradeCost(stage.type, next);
      const kilns = alpha.buildings.filter((b) => b.type === 'glassKiln').length;
      return {
        title: `Upgrade to ${BUILDINGS[next].name}`,
        text: `Stage ${DOME_STAGES.indexOf(next) + 1} of 4: ${costText(cost)}.` + waitingOn(s, cost) + (kilns < 5 ? ' More Glass Kilns make Glass faster.' : ''),
      };
    }
  }

  // The arks from Earth (Marius, 03.12): beds and landing must be ready before people arrive.
  const a = s.arrivals;
  const room = bedsForNextArk(s);
  if (s.domeAt !== null && a.nextAt !== null && a.announced && a.size > room)
    return {
      title: `Beds for the ${arkName(a.wave)}`,
      text: `${a.size} colonists arrive in ${clock(a.nextAt - s.simSeconds)} and you have free beds for ${room}. Print Bunk Pods (or bigger housing) before they land, or they wait in orbit until the ark's supplies run out (about ${Math.round(ARRIVALS.orbitSupplySeconds / 60)} minutes).`,
    };
  const waiting = a.orbit.reduce((n, ark) => n + ark.waiting, 0);
  if (waiting > 0 && !built('landingPad'))
    return isBuildingUnlocked(s, 'landingPad')
      ? { title: 'Land faster', text: `${waiting} colonists are still in orbit: drop pods only bring ${ARRIVALS.podLandingPerMinute} per minute down. Print a Landing Pad.` }
      : { title: 'Land faster', text: `${waiting} colonists are still in orbit: drop pods only bring ${ARRIVALS.podLandingPerMinute} per minute down. Research Landing Guidance for Landing Pads.` };
  if (!built('bunkPod')) return { title: 'Make room', text: 'Print a Bunk Pod: the first arks from Earth need beds.' };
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
  if (!s.research.done.includes('smelting')) return { title: 'Iron Age', text: 'Research Smelting, then build an Ore Drill and Smelter on a base with an Iron Deposit.' };
  if (!hasBuilding(alpha, 'pressureDome')) return { title: 'Finish the dome', text: 'Your first base still needs its Pressure Dome.' };
  if (!s.research.done.includes('landingGuidance'))
    return { title: 'Prepare for bigger arks', text: `The arks grow with every launch. Research Landing Guidance: Landing Pads bring ${BUILDINGS.landingPad.landingPerMinute} colonists per minute down instead of ${ARRIVALS.podLandingPerMinute}.` };
  return { title: 'Grow the colony', text: 'Earth keeps sending bigger arks. Keep beds, air, water and food ahead of them, and follow the richest deposits to new bases.' };
}
