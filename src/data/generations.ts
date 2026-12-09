import type { BuildingCategory, BuildingDef, ResourceAmounts, TechDef, TechId } from './types';

/**
 * Generations (Marius, 03.12): a good, active player passes 1 000 colonists after about two hours
 * and then grows roughly tenfold every hour, to the run's goal of 1 billion after about eight.
 *
 * Each generation is one step of that ladder: a set of research that makes a whole kind of building
 * ten times stronger (life support, industry, power, research, landing), a housing building with ten
 * times the beds, and a dome tier with ten times the room. Machines that work ten times as hard also
 * use ten times the inputs and power, so every part of the colony has to keep up.
 */

export type GenRole = 'computing' | 'habitation' | 'lifeSupport' | 'industry' | 'energy' | 'orbital';
export type Gen = 5 | 6 | 7 | 8;
export type GenTechId = `gen${Gen}${Capitalize<GenRole>}`;
export type GenHousingId = 'hiveTower' | 'canopyBlock' | 'craterRing' | 'shellSector';

export interface GenerationDef {
  gen: Gen;
  /** Name of the generation, used as the first word of its research. */
  name: string;
  /** RP for the generation's Computing research; every other one costs twice that. */
  computingRp: number;
  housing: { id: GenHousingId; name: string; beds: number; powerKw: number; description: string };
  dome: { name: string; capacity: number; startBaseCapacity: number; cost: ResourceAmounts; seconds: number };
}

/** The ladder after the Arcology Dome (120 000 at Alpha). Each step is about ten times the one before. */
export const GENERATIONS: GenerationDef[] = [
  {
    gen: 5, name: 'Megastructure', computingRp: 20_000,
    housing: { id: 'hiveTower', name: 'Hive Tower', beds: 50_000, powerKw: -150, description: 'A kilometre-high tower of homes, farms and workshops: 50 000 beds. Housing T5.' },
    dome: { name: 'Hive Dome', capacity: 1_000_000, startBaseCapacity: 1_200_000, cost: { spool: 40, steel: 20_000, glass: 20_000, aserith: 4_000, aluminium: 8_000 }, seconds: 1200 },
  },
  {
    gen: 6, name: 'Programmable Matter', computingRp: 200_000,
    housing: { id: 'canopyBlock', name: 'Canopy Block', beds: 500_000, powerKw: -1_500, description: 'A district grown in place under a self-healing canopy: 500 000 beds. Housing T6.' },
    dome: { name: 'Canopy City', capacity: 10_000_000, startBaseCapacity: 12_000_000, cost: { spool: 40, steel: 100_000, glass: 100_000, aserith: 20_000, aluminium: 40_000 }, seconds: 1500 },
  },
  {
    gen: 7, name: 'Atomic Assembly', computingRp: 2_000_000,
    housing: { id: 'craterRing', name: 'Crater Ring', beds: 5_000_000, powerKw: -15_000, description: 'A whole crater wall carved into terraces of homes: 5 million beds. Housing T7.' },
    dome: { name: 'Crater City', capacity: 100_000_000, startBaseCapacity: 120_000_000, cost: { spool: 40, steel: 500_000, glass: 500_000, aserith: 100_000, aluminium: 200_000 }, seconds: 1800 },
  },
  {
    gen: 8, name: 'Planetary Engineering', computingRp: 20_000_000,
    housing: { id: 'shellSector', name: 'Shell Sector', beds: 50_000_000, powerKw: -150_000, description: 'One sector of a shell that roofs a whole region: 50 million beds. Housing T8.' },
    dome: { name: 'Continental Shell', capacity: 1_000_000_000, startBaseCapacity: 1_200_000_000, cost: { spool: 40, steel: 2_500_000, glass: 2_500_000, aserith: 500_000, aluminium: 1_000_000 }, seconds: 2400 },
  },
];

/** What each research of a generation does. ×10 boosts (×5 for Decorations) apply to every building of those kinds. */
const ROLES: Record<GenRole, { title: string; boost?: BuildingCategory[]; factor?: number; text: string }> = {
  computing: { title: 'Computing', boost: ['research'], text: 'Research ×10.' },
  // Marius, 09.12: ×10 was a bit much for Decorations, so Habitation gives them ×5.
  habitation: { title: 'Habitation', boost: ['decoration'], factor: 5, text: '' },
  lifeSupport: { title: 'Life Support', boost: ['oxygen', 'water', 'food'], text: 'Oxygen, water and food buildings make ×10 (and use ×10 inputs and power).' },
  industry: { title: 'Industry', boost: ['mine', 'factory', 'storage'], text: 'Mines and factories make ×10 (and use ×10 inputs and power), storage ×10, and Rover surveys find ×10.' },
  energy: { title: 'Energy', boost: ['power'], text: 'Power plants make ×10.' },
  orbital: { title: 'Orbital Lift', boost: ['landing'], text: 'Landing ×10: ten times as many colonists per minute come down from orbit.' },
};

export const GEN_ROLES = Object.keys(ROLES) as GenRole[];

export const genTechId = (gen: Gen, role: GenRole) => `gen${gen}${role[0]!.toUpperCase()}${role.slice(1)}` as GenTechId;

/** The research before the first generation, per role. */
const BEFORE: Record<GenRole, TechId[]> = {
  computing: ['aserithSynthesis', 'advancedResearch'],
  habitation: ['arcologies'],
  lifeSupport: ['planetaryLifeSupport'],
  industry: ['heavyIndustry', 'groundRadar'],
  energy: ['fusion'],
  orbital: ['skyhookTech'],
};

function buildTechs(): Record<GenTechId, TechDef> {
  const out = {} as Record<GenTechId, TechDef>;
  for (const g of GENERATIONS) {
    for (const role of GEN_ROLES) {
      const r = ROLES[role];
      const id = genTechId(g.gen, role);
      const prev: TechId[] = g.gen === 5 ? BEFORE[role] : [genTechId((g.gen - 1) as Gen, role)];
      const requires = role === 'computing' ? prev : [...prev, genTechId(g.gen, 'computing')];
      const description =
        role === 'habitation'
          ? `${g.housing.name} (${g.housing.beds.toLocaleString('en-US')} beds), and expanding a dome into a ${g.dome.name} for ${g.dome.capacity.toLocaleString('en-US')}. Decorations serve ×${r.factor ?? 10} (and use ×${r.factor ?? 10} power).`
          : r.text;
      out[id] = {
        id,
        name: `${g.name} ${r.title}`,
        costRp: role === 'computing' ? g.computingRp : g.computingRp * 2,
        requires,
        description,
        ...(r.boost ? { boost: Object.fromEntries(r.boost.map((c) => [c, r.factor ?? 10])) } : {}),
        ...(role === 'industry' ? { surveyMultiplier: 10 } : {}),
      };
    }
  }
  return out;
}

export const GEN_TECHS = buildTechs();

function buildHousing(): Record<GenHousingId, BuildingDef> {
  const out = {} as Record<GenHousingId, BuildingDef>;
  for (const [i, g] of GENERATIONS.entries()) {
    const h = g.housing;
    const next = GENERATIONS[i + 1]?.housing.id;
    out[h.id] = {
      id: h.id, name: h.name, category: 'housing',
      // Same first price as an Arcology Tower: what makes them dear is the power and the dome.
      costGrowth: 1.06, cost: { spool: 30, steel: 400, aserith: 80, glass: 200 }, powerKw: h.powerKw, beds: h.beds, workerSlots: 0, printSeconds: 180,
      unlock: { kind: 'research', tech: genTechId(g.gen, 'habitation') },
      // Bigger housing (08.12): a full dome rebuilds its housing one tier up instead of standing still.
      buildable: true,
      ...(next ? { upgradesTo: next } : {}),
      description: h.description,
    };
  }
  return out;
}

export const GEN_HOUSING = buildHousing();

/** Dome tiers 5–8 (after the Arcology Dome). */
export const GEN_DOME_LEVELS = GENERATIONS.map((g) => ({
  level: g.gen,
  name: g.dome.name,
  capacity: g.dome.capacity,
  startBaseCapacity: g.dome.startBaseCapacity,
  cost: g.dome.cost,
  seconds: g.dome.seconds,
  techs: [genTechId(g.gen, 'habitation')] as TechId[],
}));
