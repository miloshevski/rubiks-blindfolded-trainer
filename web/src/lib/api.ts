import { ANY_LEVEL, levelParams, type Level } from './level.ts';
import type { AlgData, CheckResult, CubeData, DemoData, MemoInspection, MemoResult, ParityAlg } from './types';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

// The server answers errors as {"error": "..."} with a 4xx status.
async function getJson<T>(path: string, params?: Record<string, string>): Promise<ApiResult<T>> {
  const url = params ? `${path}?${new URLSearchParams(params)}` : path;
  try {
    const res = await fetch(url);
    // The reverse proxy may reject an overloaded request with an HTML error page.
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const fallback = res.status === 429 ? 'Too many requests. Wait a moment and try again.'
        : res.status === 503 ? 'The server is busy. Try again shortly.' : `HTTP ${res.status}`;
      return { ok: false, error: typeof body?.error === 'string' ? body.error : fallback };
    }
    return body == null ? { ok: false, error: 'The server returned an invalid response.' } : { ok: true, data: body as T };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** A scramble and its full solution. An empty scramble asks the server for a random one that fits `level`. */
export function fetchCube(scramble: string, parity: ParityAlg, level: Level = ANY_LEVEL) {
  const params: Record<string, string> = { parity };
  if (scramble) params.scramble = scramble;
  else Object.assign(params, levelParams(level));
  return getJson<CubeData>('/api/cube', params);
}

/** Runs the user's typed solution (letters as executed) on the scramble. */
export function checkSolution(scramble: string, edges: string, corners: string, parity: boolean, parityAlg: ParityAlg) {
  return getJson<CheckResult>('/api/check', {
    scramble, edges, corners, parity: parity ? '1' : '0', parity_alg: parityAlg,
  });
}

export function fetchAlgs() {
  return getJson<AlgData>('/api/algs');
}

/** A target's algorithm played on a solved cube, in phases (setup, swap, undo). */
export function fetchDemo(kind: 'edge' | 'corner', letter: string) {
  return getJson<DemoData>('/api/demo', { kind, letter });
}

/** A scramble's edge or corner execution, target by target. */
export function fetchSolveDemo(scramble: string, part: 'edges' | 'corners') {
  return getJson<DemoData>('/api/demo', { scramble, part });
}


export function fetchMemoInspection(parity: ParityAlg, level: Level) {
  return getJson<MemoInspection>('/api/memo-cube', { parity, ...levelParams(level) });
}

/** Raw traced letters; the server applies M2 substitutions and parity automatically. */
export function checkMemo(scramble: string, edges: string, corners: string, parity: ParityAlg) {
  return getJson<MemoResult>('/api/memo-check', { scramble, edges, corners, parity_alg: parity });
}
