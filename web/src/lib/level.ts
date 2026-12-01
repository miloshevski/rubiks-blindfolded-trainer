// What a random scramble should have. Pick a mode (easy, medium, hard) or set your own counts:
// how many cycles and how many flipped edges / twisted corners, edges and corners apart.
// Legacy counts are '' (any) or '0'-'3', where '3' means three or more.
// Orientation counts also support exact:N and min:N; the buffer is excluded.
// The server draws random scrambles until one fits (bld/api.py, wanted_scramble).

export type Mode = 'any' | 'easy' | 'medium' | 'hard' | 'custom';

export interface Counts {
  edgeCycles: string;
  edgeFlips: string;
  cornerCycles: string;
  cornerTwists: string;
}

/** The mode, and the counts that count when the mode is "custom". */
export interface Level extends Counts {
  mode: Mode;
}

export const ANY_LEVEL: Level = { mode: 'any', edgeCycles: '', edgeFlips: '', cornerCycles: '', cornerTwists: '' };

/** What the ready-made modes ask for. */
export const PRESETS: Record<Exclude<Mode, 'custom'>, Counts> = {
  any: { edgeCycles: '', edgeFlips: '', cornerCycles: '', cornerTwists: '' },
  easy: { edgeCycles: '0', edgeFlips: '0', cornerCycles: '0', cornerTwists: '0' },
  medium: { edgeCycles: '1', edgeFlips: '0', cornerCycles: '1', cornerTwists: '0' },
  hard: { edgeCycles: '2', edgeFlips: '1', cornerCycles: '2', cornerTwists: '1' },
};

export const MODE_LABEL: Record<Mode, string> = { any: 'Any', easy: 'Easy', medium: 'Medium', hard: 'Hard', custom: 'Custom' };

const PARAM: Record<keyof Counts, string> = {
  edgeCycles: 'edge_cycles', edgeFlips: 'edge_flips', cornerCycles: 'corner_cycles', cornerTwists: 'corner_twists',
};
const KEYS = Object.keys(PARAM) as (keyof Counts)[];
const VALID = ['', '0', '1', '2', '3'];
export type OrientationKey = 'edgeFlips' | 'cornerTwists';
export const ORIENTATION_LIMITS: Record<OrientationKey, number> = { edgeFlips: 11, cornerTwists: 7 };

/** Plain data shared by the controls and storage validation. */
export function orientationOptions(key: OrientationKey) {
  return [
    { value: '', label: 'Any number' },
    { value: '0', label: 'None (0)' },
    { value: 'min:1', label: 'At least one' },
    ...Array.from({ length: ORIENTATION_LIMITS[key] }, (_, i) => ({
      value: i < 2 ? String(i + 1) : `exact:${i + 1}`, label: `Exactly ${i + 1}`,
    })),
    { value: '3', label: '3 or more' },
  ];
}

function validCount(key: keyof Counts, value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (VALID.includes(value)) return true;
  if (!(key in ORIENTATION_LIMITS)) return false;
  return orientationOptions(key as OrientationKey).some(option => option.value === value);
}

/** The counts a level asks for. */
export const countsOf = (level: Level): Counts => (level.mode === 'custom' ? level : PRESETS[level.mode]);

export const isAnyLevel = (level: Level) => KEYS.every(k => !countsOf(level)[k]);

/** The button's text: "Level", or "Level: Easy". */
export const levelLabel = (level: Level) => (isAnyLevel(level) ? 'Level' : `Level: ${MODE_LABEL[level.mode]}`);

/** The query parameters of the counts that are not "any". */
export function levelParams(level: Level): Record<string, string> {
  const counts = countsOf(level), out: Record<string, string> = {};
  for (const k of KEYS) if (counts[k]) out[PARAM[k]] = counts[k];
  return out;
}

/** How the level is kept in the browser. */
export const LEVEL_CODEC = {
  parse(raw: string): Level | null {
    try {
      const v = JSON.parse(raw);
      return v && Object.hasOwn(MODE_LABEL, v.mode) && KEYS.every(k => validCount(k, v[k])) ? v : null;
    } catch { return null; }
  },
  serialize: (level: Level) => JSON.stringify(level),
};
