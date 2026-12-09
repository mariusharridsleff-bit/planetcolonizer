import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { NAME_RULES } from '../data';

/**
 * Names the player types (Marius, 09.12): base names and the colony leader name go through here.
 * `cleanName` tidies the text (no markup, control or invisible characters, capped length), and
 * `nameAllowed` refuses swear words, slurs (obscenity word list) and notorious crimes and people
 * (NAME_RULES), also when written in leetspeak, with spaces or dots between the letters.
 */

/** Letters, digits, spaces and a few marks. Everything else (<, >, &, quotes, emoji…) is dropped. */
const ALLOWED = /[^\p{L}\p{M}\p{N} '\-.]/gu;
/** Control characters, zero-width and right-to-left overrides that could hide or flip text. */
const INVISIBLE_RANGES: [number, number][] = [[0x00, 0x1f], [0x7f, 0x9f], [0xad, 0xad], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x206f], [0xfeff, 0xfeff]];
function isInvisible(ch: string): boolean {
  const c = ch.codePointAt(0)!;
  return INVISIBLE_RANGES.some(([a, b]) => c >= a && c <= b);
}

export function cleanName(name: string, maxLength: number): string {
  return name
    .normalize('NFC')
    .replace(/[\s\S]/gu, (ch) => (isInvisible(ch) ? '' : ch))
    .replace(ALLOWED, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
}

/** Lower case, accents off, look-alike letters plain. Leetspeak is turned into letters when `leet`. */
function plain(text: string, leet: boolean): string {
  let out = '';
  for (const ch of text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')) out += (leet ? NAME_RULES.leet[ch] : undefined) ?? ch;
  return out;
}

/** The name as words (letters and digits only) and as one squeezed string, in both readings. */
function readings(name: string): { words: string[]; joined: string }[] {
  return [false, true].map((leet) => {
    // Digits split by marks count as one number ("9/11", "14-88").
    const words = plain(name.replace(/(\p{N})[^\p{L}\p{N}\s]+(?=\p{N})/gu, '$1'), leet).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return { words, joined: words.join('') };
  });
}

/** The lists, read the same way as the names (so '911' also catches 'g11' and the like). */
const lists = [false, true].map((leet) => ({
  anywhere: NAME_RULES.blockedAnywhere.map((w) => plain(w, leet).replace(/[^\p{L}\p{N}]/gu, '')),
  words: new Set(NAME_RULES.blockedWords.map((w) => plain(w, leet))),
}));

let matcher: RegExpMatcher | null = null;
function swearMatcher(): RegExpMatcher {
  matcher ??= new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
  return matcher;
}

/** True when the (cleaned) name may be used. */
export function nameAllowed(name: string): boolean {
  if (!name.trim()) return false;
  const swear = swearMatcher();
  const read = readings(name);
  for (const [i, { words, joined }] of read.entries()) {
    const list = lists[i]!;
    if (words.some((w) => list.words.has(w))) return false;
    if (list.anywhere.some((w) => w && joined.includes(w))) return false;
  }
  // Swear words: as typed, with the spacing taken out ("f u c k"), and in the leetspeak reading.
  const checks = [name, read[0]!.joined, read[1]!.words.join(' '), read[1]!.joined];
  return !checks.some((t) => swear.hasMatch(t));
}

/** A clean Mars name to offer when one is refused, e.g. "Ares Prime". Avoids the names in `taken`. */
export function suggestName(seed: number, taken: string[] = []): string {
  const used = new Set(taken.map((t) => t.toLowerCase()));
  const { suggestFirst: a, suggestSecond: b } = NAME_RULES;
  let r = seed >>> 0;
  const next = () => {
    // mulberry32 on its own seed, so a suggestion never moves the game's own random numbers.
    let t = (r = (r + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  for (let i = 0; i < 50; i++) {
    const name = `${a[next() % a.length]} ${b[next() % b.length]}`;
    if (!used.has(name.toLowerCase())) return name;
  }
  return `${a[0]} ${b[0]} ${taken.length + 1}`;
}
