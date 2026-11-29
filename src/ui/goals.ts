import type { GameState } from '../core';
import { BUILDINGS } from '../data';
import { costText } from './format';
import { hasBuilding } from '../core';

/** The "next goal" hint on the right. Always something 30 s – 5 min away (design rule). */
export function nextGoal(s: GameState): { title: string; text: string } {
  const built = (id: Parameters<typeof hasBuilding>[1]) => s.stats.everBuilt.includes(id);
  const alpha = s.bases[0]!;
  if (!built('solarPanel'))
    return { title: 'Power up', text: 'Mine Regolith by hand, then print a Solar Panel (1 Spool, 20 kg Regolith).' };
  if (!built('regolithScraper'))
    return { title: 'Automate mining', text: 'Make Spools from Regolith and print a Regolith Scraper.' };
  if (!built('iceExtractor') || !built('o2Generator'))
    return { title: 'Breathe easy', text: 'Your oxygen is running out. Print an Ice Extractor and an O₂ Generator.' };
  if (!built('hydroBox')) return { title: 'Grow food', text: 'Print a Hydro Box before your food runs out.' };
  if (!built('sifter') || !built('glassKiln'))
    return { title: 'Make glass', text: 'The dome needs Glass. Print a Sifter (Regolith → Silica) and a Glass Kiln (Silica → Glass).' };
  if (!hasBuilding(alpha, 'pressureDome', false))
    return { title: 'Build the Pressure Dome', text: `${costText(BUILDINGS.pressureDome.cost)}. It lets colonists come.` };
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
  return { title: 'Grow the colony', text: 'Reach 20 colonists and research Steel Metallurgy. (End of the prototype content.)' };
}
