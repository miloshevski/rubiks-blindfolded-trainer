import { FACES, type Face } from './types.ts';

export type FaceColors = Record<Face, string>;
export interface CubeSettings {
  front: Face;
  up: Face;
  colors: FaceColors;
}

export const FACE_NAMES: Record<Face, string> = { U: 'Up', D: 'Down', F: 'Front', B: 'Back', R: 'Right', L: 'Left' };
export const DEFAULT_SETTINGS: CubeSettings = {
  front: 'F', up: 'U',
  colors: { U: '#edebe6', D: '#f5cb3a', F: '#1f9d55', B: '#2f64de', R: '#d23b30', L: '#ef8726' },
};
const COLOR_NAMES: Record<Face, string> = { U: 'White', D: 'Yellow', F: 'Green', B: 'Blue', R: 'Red', L: 'Orange' };
export const OPPOSITE: Record<Face, Face> = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' };
export const adjacent = (a: Face, b: Face) => a !== b && OPPOSITE[a] !== b;
export function colorName(color: string): string {
  const face = FACES.find(f => DEFAULT_SETTINGS.colors[f] === color.toLowerCase());
  return face ? COLOR_NAMES[face] : color;
}

const VECTOR: Record<Face, readonly number[]> = {
  U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0],
};

/** Physical centers in each logical position when holding the selected front and up. */
export function orientedFaces({ front, up }: Pick<CubeSettings, 'front' | 'up'>): Record<Face, Face> {
  const a = VECTOR[up], b = VECTOR[front];
  const right = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const r = FACES.find(f => VECTOR[f].every((v, i) => v === right[i]))!;
  return { F: front, U: up, R: r, B: OPPOSITE[front], D: OPPOSITE[up], L: OPPOSITE[r] };
}

export function orientedColors(settings: CubeSettings): FaceColors {
  const faces = orientedFaces(settings);
  return Object.fromEntries(FACES.map(f => [f, settings.colors[faces[f]]])) as FaceColors;
}

/** Ignore invalid or old stored settings rather than breaking the cube. */
export function parseCubeSettings(raw: string): CubeSettings | null {
  try {
    const value = JSON.parse(raw);
    if (!value || !FACES.includes(value.front) || !FACES.includes(value.up) || !adjacent(value.front, value.up)) return null;
    if (!value.colors || !FACES.every(f => typeof value.colors[f] === 'string' && /^#[0-9a-f]{6}$/i.test(value.colors[f]))) return null;
    return { front: value.front, up: value.up, colors: Object.fromEntries(FACES.map(f => [f, value.colors[f].toLowerCase()])) as FaceColors };
  } catch { return null; }
}
