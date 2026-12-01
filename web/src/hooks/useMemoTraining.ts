import { useCallback, useEffect, useRef, useState } from 'react';
import { checkMemo, fetchMemoInspection } from '../lib/api';
import type { Level } from '../lib/level';
import type { MemoInspection, MemoResult, ParityAlg } from '../lib/types';

type Phase = 'loading' | 'inspect' | 'recall' | 'review';

/** An isolated attempt: no answers are requested until the cube has been hidden. */
export function useMemoTraining(parity: ParityAlg, level: Level) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [cube, setCube] = useState<MemoInspection | null>(null);
  const [edges, setEdges] = useState('');
  const [corners, setCorners] = useState('');
  const [result, setResult] = useState<MemoResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [inspectionMs, setInspectionMs] = useState(0);
  const [recallMs, setRecallMs] = useState(0);
  const started = useRef(0);
  const sequence = useRef(0);
  const submitting = useRef(false);

  const inspect = useCallback(() => {
    setEdges(''); setCorners(''); setResult(null); setError('');
    setInspectionMs(0); setRecallMs(0);
    started.current = performance.now();
    setPhase('inspect');
  }, []);

  const load = useCallback(async () => {
    const request = ++sequence.current;
    setPhase('loading'); setError(''); setBusy(false); submitting.current = false;
    setCube(null); setResult(null); setEdges(''); setCorners('');
    const response = await fetchMemoInspection(parity, level);
    if (request !== sequence.current) return;
    if (!response.ok) { setError(response.error); return; }
    setCube(response.data);
    inspect();
  }, [parity, level, inspect]);

  useEffect(() => { load(); return () => { sequence.current++; }; }, [load]);

  const hide = () => {
    if (phase !== 'inspect' || !cube) return;
    setInspectionMs(performance.now() - started.current);
    started.current = performance.now();
    setPhase('recall');
  };
  const submit = async () => {
    if (!cube || phase !== 'recall' || submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    const elapsed = performance.now() - started.current;
    const request = sequence.current;
    const response = await checkMemo(cube.scramble, edges, corners, parity);
    if (request !== sequence.current) return;
    submitting.current = false; setBusy(false);
    if (!response.ok) { setError(response.error); return; }
    setRecallMs(elapsed); setResult(response.data); setPhase('review');
  };
  return { phase, cube, edges, setEdges, corners, setCorners, result, error, busy,
    inspectionMs, recallMs, load, inspect, hide, submit };
}
