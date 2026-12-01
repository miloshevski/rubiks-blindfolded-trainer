import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANY_LEVEL, LEVEL_CODEC, levelParams, orientationOptions } from '../src/lib/level.ts';

test('custom orientation filters are sent independently alongside cycle settings', () => {
  assert.deepEqual(levelParams({ ...ANY_LEVEL, mode: 'custom', edgeCycles: '2', edgeFlips: 'min:1', cornerTwists: 'exact:3' }),
    { edge_cycles: '2', edge_flips: 'min:1', corner_twists: 'exact:3' });
});

test('none is preserved as an explicit zero and any omits the filter', () => {
  assert.deepEqual(levelParams({ ...ANY_LEVEL, mode: 'custom', edgeFlips: '0' }), { edge_flips: '0' });
  assert.deepEqual(levelParams(ANY_LEVEL), {});
});

test('new custom settings and existing 3-or-more settings survive storage', () => {
  for (const value of ['', '0', '1', '2', '3', 'min:1', 'exact:3', 'exact:7']) {
    const level = { ...ANY_LEVEL, mode: 'custom' as const, edgeFlips: value, cornerTwists: value };
    assert.deepEqual(LEVEL_CODEC.parse(LEVEL_CODEC.serialize(level)), level);
  }
});

test('orientation controls offer presence choices and exact counts through the physical limits', () => {
  assert.equal(orientationOptions('edgeFlips').find(o => o.value === 'exact:11')?.label, 'Exactly 11');
  assert.equal(orientationOptions('cornerTwists').find(o => o.value === 'exact:7')?.label, 'Exactly 7');
  for (const key of ['edgeFlips', 'cornerTwists'] as const) {
    const choices = orientationOptions(key);
    assert.equal(choices.find(o => o.value === '0')?.label, 'None (0)');
    assert.equal(choices.find(o => o.value === 'min:1')?.label, 'At least one');
    assert.equal(choices.find(o => o.value === '3')?.label, '3 or more');
    for (const choice of choices) assert.ok(LEVEL_CODEC.parse(JSON.stringify({ ...ANY_LEVEL, mode: 'custom', [key]: choice.value })));
  }
});

test('invalid persisted counts are rejected without changing preset behavior', () => {
  for (const settings of [{edgeFlips:'exact:12'}, {cornerTwists:'exact:8'}, {edgeCycles:'min:1'}, {edgeFlips:'exact:-1'}, {edgeFlips:'exact:03'}, {edgeFlips:null}]) {
    assert.equal(LEVEL_CODEC.parse(JSON.stringify({ ...ANY_LEVEL, mode: 'custom', ...settings })), null);
  }
  assert.deepEqual(levelParams({ ...ANY_LEVEL, mode: 'hard', edgeFlips:'exact:11' }),
    {edge_cycles:'2',edge_flips:'1',corner_cycles:'2',corner_twists:'1'});
});
