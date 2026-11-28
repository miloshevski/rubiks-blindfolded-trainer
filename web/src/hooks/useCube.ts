import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCube } from '../lib/api';
import type { Level } from '../lib/level';
import { decodeScramble, encodeScramble, SCRAMBLE_PARAM as PARAM } from '../lib/scrambleCode';
import type { CubeData, ParityAlg } from '../lib/types';

// Kept for the whole visit (and across a refresh, via sessionStorage), so leaving the page and
// coming back shows the same scramble.
const STORE = 'bld.solve';
function restore(): { scramble: string; parity: ParityAlg } {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? '');
    if (typeof saved.scramble === 'string' && (saved.parity === '1' || saved.parity === '2')) return saved;
  } catch { /* nothing saved, or storage unavailable */ }
  return { scramble: '', parity: '1' };
}
const remembered = restore();

/** The optional shared scramble in the address ("?s=9-0-10"), or '' when absent or malformed. */
function scrambleFromUrl() {
  const code = new URLSearchParams(location.search).get(PARAM);
  return code ? decodeScramble(code) ?? '' : '';
}

/** Puts the scramble in the address (for sharing) or removes it. */
function setUrlScramble(text: string | null) {
  const params = new URLSearchParams(location.search);
  const code = text ? encodeScramble(text) : null;
  if (code) params.set(PARAM, code); else params.delete(PARAM);
  const query = params.toString();
  history.replaceState(null, '', location.pathname + (query ? `?${query}` : ''));
}

/** The scramble being worked on and the solution the server computed for it. */
export function useCube(onLoaded: () => void, level: Level) {
  const [parity, setParity] = useState<ParityAlg>(remembered.parity);
  const [scramble, setScramble] = useState('');
  const [current, setCurrent] = useState<CubeData | null>(null);
  const [error, setError] = useState('');
  const loaded = useRef(onLoaded);
  loaded.current = onLoaded;
  const levelRef = useRef(level);       // what a random scramble has to fit
  levelRef.current = level;

  /** Loads `text` (empty: a random scramble) and tells the page once it has arrived. */
  const load = useCallback(async (text: string, parityAlg: ParityAlg, at: Level = levelRef.current): Promise<string> => {
    setError('');
    const res = await fetchCube(text, parityAlg, at);
    if (!res.ok) { setError(res.error); return res.error; }
    remembered.scramble = res.data.scramble;
    remembered.parity = parityAlg;
    try { sessionStorage.setItem(STORE, JSON.stringify(remembered)); } catch { /* storage unavailable */ }
    setCurrent(res.data);
    setScramble(res.data.scramble);
    loaded.current();
    return '';
  }, []);

  // First scramble, once per mount (StrictMode runs effects twice in development).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load(scrambleFromUrl() || remembered.scramble, remembered.parity);
  }, [load]);

  const random = () => { setScramble(''); setUrlScramble(null); load('', parity); };
  /** A new random scramble for the given settings (they are only stored a render later, so they are passed in). */
  const randomAt = (at: Level) => { setScramble(''); setUrlScramble(null); load('', parity, at); };
  /** Opens a given scramble (a saved favorite): shows it in the box and loads it. */
  const open = (text: string) => { setScramble(text); setUrlScramble(text); load(text, parity); };
  const apply = () => { const text = scramble.trim(); setUrlScramble(text); load(text, parity); };
  /** Solves a painted cube ("~…"); answers the reason when it is not a cube that can be solved, '' when loaded. */
  const paint = async (text: string) => {
    const problem = await load(text, parity);
    if (problem) setError('');       // the dialog shows it
    else { setScramble(text); setUrlScramble(text); }
    return problem;
  };
  const changeParity = (p: ParityAlg) => { setParity(p); if (current) load(current.scramble, p); };

  return { current, scramble, setScramble, error, parity, changeParity, random, randomAt, apply, open, paint };
}
