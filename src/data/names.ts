/**
 * Names the player types (Marius, 09.12): base names and the colony leader name.
 * Swear words and slurs come from the open-source `obscenity` word list (MIT, runs locally, no
 * web service). This file adds what that list does not cover: names of notorious crimes, criminals
 * and hate symbols, so a base cannot be called "Little Saint James".
 *
 * Every entry is compared after the name is normalised: lower case, accents removed, leetspeak
 * turned back into letters (3 → e, 0 → o, $ → s…), and spaces and punctuation dropped.
 */
export const NAME_RULES = {
  /** Longest name, in characters. */
  maxLength: { base: 24, leader: 24 },
  /** Blocked wherever they appear in the name (long enough not to hit innocent words). */
  blockedAnywhere: [
    // Epstein and his island (Marius's own example).
    'littlesaintjames', 'littlestjames', 'epstein', 'pedoisland', 'lolitaexpress',
    // Nazism and other hate.
    'hitler', 'adolf', 'himmler', 'goebbels', 'mengele', 'eichmann', 'heydrich', 'auschwitz', 'birkenau',
    'treblinka', 'dachau', 'holocaust', 'zyklon', 'thirdreich', 'fourthreich', 'siegheil', 'heilhitler',
    'swastika', 'whitepower', 'whitepride', 'aryannation', 'kukluxklan', 'gaschamber', 'finalsolution',
    'neonazi',
    // Terror and mass killings.
    'binladen', 'alqaeda', 'alqaida', 'jihad', 'breivik', 'utoya', 'columbine', 'sandyhook', 'christchurchshooter',
    'jonestown', 'unabomber', 'mcveigh', 'genocide', 'massacre', 'schoolshoot', 'massshoot',
    // Notorious killers and abusers.
    'dahmer', 'tedbundy', 'johnwaynegacy', 'zodiackiller', 'jacktheripper', 'charlesmanson', 'savile', 'diddler',
    'polpot', 'khmerrouge', 'idiamin', 'stalin', 'pedophile', 'paedophile', 'molest', 'childporn',
  ],
  /** Blocked only as a whole word (they are short, or part of innocent words). */
  blockedWords: ['kkk', 'isis', 'ss', 'nsdap', 'nazi', 'nazis', 'aryan', 'gacy', 'pedo', 'pedos', 'manson', 'bundy', '1488', '14words', '911', 'reich', 'heil', 'csam'],
  /** Mars names (Marius 09.12: suggested when a name is not allowed), first part + second part. */
  suggestFirst: ['Ares', 'Olympus', 'Tharsis', 'Hellas', 'Elysium', 'Utopia', 'Arcadia', 'Noctis', 'Valles', 'Cydonia', 'Gale', 'Jezero', 'Phobos', 'Deimos', 'Red Dust', 'Iron', 'Rust', 'Crimson', 'Dune', 'Horizon'],
  suggestSecond: ['Prime', 'Haven', 'Reach', 'Rise', 'Hold', 'Gate', 'Landing', 'Point', 'Ridge', 'Station', 'Hope', 'Crossing', 'Outpost', 'Spire', 'Hollow', 'Vale'],
  /** Leetspeak and letters that do not lose their accent by themselves, turned into plain letters before checking. */
  leet: { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g', '6': 'g', '2': 'z', 'ø': 'o', 'æ': 'ae', 'å': 'a', 'ß': 'ss', 'đ': 'd', 'ł': 'l' } as Record<string, string>,
} as const;
