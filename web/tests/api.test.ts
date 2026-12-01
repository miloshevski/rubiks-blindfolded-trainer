import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkMemo, fetchAlgs, fetchMemoInspection } from '../src/lib/api.ts';
import { ANY_LEVEL } from '../src/lib/level.ts';

test('a proxy HTML rate-limit response produces a useful error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>Too Many Requests</html>', { status: 429 }));
  const result = await fetchAlgs();
  assert.deepEqual(result, { ok: false, error: 'Too many requests. Wait a moment and try again.' });
});

test('a proxy unavailable response produces a useful error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Service Unavailable', { status: 503 }));
  assert.deepEqual(await fetchAlgs(), { ok: false, error: 'The server is busy. Try again shortly.' });
});

test('JSON validation errors and normal API results are preserved', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'the memo is too long' }, { status: 400 }));
  assert.deepEqual(await fetchAlgs(), { ok: false, error: 'the memo is too long' });
  fetch.mock.mockImplementation(async () => Response.json({ edges: [], corners: [] }));
  assert.deepEqual(await fetchAlgs(), { ok: true, data: { edges: [], corners: [] } });
});

test('a successful status with invalid JSON is still reported as an error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>Unexpected</html>'));
  assert.deepEqual(await fetchAlgs(), { ok: false, error: 'The server returned an invalid response.' });
});


test('memo inspection requests a fresh cube using the selected level and parity', async t => {
  let requested = '';
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    requested = input;
    return Response.json({ scramble: 'R', facelets: {}, letters: null, absolute_letters: {} });
  });
  await fetchMemoInspection('2', { ...ANY_LEVEL, mode: 'easy' });
  const url = new URL(requested, 'https://example.test');
  assert.equal(url.pathname, '/api/memo-cube');
  assert.equal(url.searchParams.get('parity'), '2');
  assert.equal(url.searchParams.get('edge_cycles'), '0');
  assert.equal(url.searchParams.get('corner_twists'), '0');
  assert.equal(url.searchParams.has('scramble'), false);
});

test('memo recall sends traced letters without applying execution substitutions', async t => {
  let requested = '';
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    requested = input;
    return Response.json({ correct: true });
  });
  await checkMemo('R U', 'CI SW', 'BC', '2');
  const url = new URL(requested, 'https://example.test');
  assert.equal(url.pathname, '/api/memo-check');
  assert.equal(url.searchParams.get('scramble'), 'R U');
  assert.equal(url.searchParams.get('edges'), 'CI SW');
  assert.equal(url.searchParams.get('corners'), 'BC');
  assert.equal(url.searchParams.get('parity_alg'), '2');
});
