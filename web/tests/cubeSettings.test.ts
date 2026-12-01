import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adjacent, DEFAULT_SETTINGS, OPPOSITE, orientedColors, orientedFaces, parseCubeSettings } from '../src/lib/cubeSettings.ts';
import { FACES } from '../src/lib/types.ts';

test('defaults keep the existing green front, white up and sticker palette', () => {
  assert.deepEqual(orientedFaces(DEFAULT_SETTINGS), { U: 'U', D: 'D', F: 'F', B: 'B', L: 'L', R: 'R' });
  assert.deepEqual(orientedColors(DEFAULT_SETTINGS), DEFAULT_SETTINGS.colors);
});

test('all 24 orientations preserve six distinct centers and opposite pairs', () => {
  const orientations = new Set<string>();
  for (const front of FACES) for (const up of FACES) {
    if (!adjacent(front, up)) continue;
    const faces = orientedFaces({ front, up });
    assert.equal(faces.F, front);
    assert.equal(faces.U, up);
    assert.equal(new Set(Object.values(faces)).size, 6);
    for (const f of FACES) assert.equal(faces[OPPOSITE[f]], OPPOSITE[faces[f]]);
    orientations.add(JSON.stringify(faces));
  }
  assert.equal(orientations.size, 24);
});

test('orientation has the correct handedness when turning or tipping the cube', () => {
  assert.deepEqual(orientedFaces({ front: 'R', up: 'U' }), { F: 'R', U: 'U', R: 'B', B: 'L', D: 'D', L: 'F' });
  assert.deepEqual(orientedFaces({ front: 'U', up: 'B' }), { F: 'U', U: 'B', R: 'R', B: 'D', D: 'F', L: 'L' });
});

test('custom sticker colors follow their physical centers in a different orientation', () => {
  const settings = { ...DEFAULT_SETTINGS, front: 'R' as const, colors: { ...DEFAULT_SETTINGS.colors, R: '#ff00ff', F: '#00ffff' } };
  const colors = orientedColors(settings);
  assert.equal(colors.F, '#ff00ff');
  assert.equal(colors.L, '#00ffff');
  assert.equal(colors.U, DEFAULT_SETTINGS.colors.U);
  assert.deepEqual(parseCubeSettings(JSON.stringify(settings)), settings);
});

test('malformed saved preferences and impossible orientations fall back safely', () => {
  for (const raw of ['', 'null', '[]', '{}', '{', JSON.stringify({ ...DEFAULT_SETTINGS, front: 'Q' }),
    JSON.stringify({ ...DEFAULT_SETTINGS, up: 'F' }), JSON.stringify({ ...DEFAULT_SETTINGS, up: 'B' }),
    JSON.stringify({ ...DEFAULT_SETTINGS, colors: {} }),
    JSON.stringify({ ...DEFAULT_SETTINGS, colors: { ...DEFAULT_SETTINGS.colors, U: 'var(--foo)' } })]) {
    assert.equal(parseCubeSettings(raw), null, raw);
  }
});
