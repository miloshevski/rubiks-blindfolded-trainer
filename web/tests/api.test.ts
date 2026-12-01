import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchAlgs } from '../src/lib/api.ts';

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
