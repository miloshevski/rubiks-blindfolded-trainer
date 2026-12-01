import { useEffect, useRef, useState } from 'react';
import { useMemoTraining } from '../../hooks/useMemoTraining';
import { useViewRotation } from '../../hooks/useViewRotation';
import { cn } from '../../lib/cn';
import type { Level } from '../../lib/level';
import { formatTime } from '../../lib/timer';
import type { MemoGrade, ParityAlg } from '../../lib/types';
import { Cube3D } from '../cube/Cube3D';
import { Net } from '../cube/Net';
import { Button } from '../ui/Button';
import { INPUT } from '../ui/text';

function Grade({ title, grade }: { title: string; grade: MemoGrade }) {
  return (
    <section className="rounded border border-rule p-3">
      <h3 className={cn('m-0 mb-2 text-[13px] font-semibold', grade.correct ? 'text-ok' : 'text-bad')}>
        {title} · {grade.correct ? 'Memo correct' : 'Trace or recall needs work'}
      </h3>
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-[12px]">
        <dt className="text-ink-3">Your memo</dt><dd className="m-0 break-words font-mono">{grade.entered || 'Empty'}</dd>
        <dt className="text-ink-3">Reference memo</dt><dd className="m-0 break-words font-mono">{grade.reference || 'Already solved'}</dd>
      </dl>
      {grade.correct && !grade.exact && <p className="mb-0 text-[12px] text-ok">Your alternative tracing also solves these pieces.</p>}
      {grade.first_difference != null && <p className="mb-0 text-[12px] text-ink-3">First difference from this reference: target {grade.first_difference}. Valid alternative cycle breaks are accepted.</p>}
    </section>
  );
}

/** A fresh cube to inspect, then a recall form with every solution aid hidden. */
export default function MemoTrainingDialog({ parity, level, onClose }: { parity: ParityAlg; level: Level; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const edgeInput = useRef<HTMLInputElement>(null);
  const training = useMemoTraining(parity, level);
  const rotation = useViewRotation({ wheel: false });
  const [letters, setLetters] = useState(false);
  const { phase, cube, result } = training;
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { if (phase === 'recall') edgeInput.current?.focus(); }, [phase]);
  const close = () => dialog.current?.close();

  return (
    <dialog ref={dialog} aria-labelledby="memo-training-title" onClose={onClose}
      className="m-auto flex max-h-[94dvh] w-[min(980px,96vw)] flex-col overflow-hidden rounded-md border border-line bg-bg p-0 text-ink backdrop:bg-black">
      <div className="flex flex-none items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <div>
          <h2 id="memo-training-title" className="m-0 text-[14px] font-semibold">Memo training</h2>
          <p className="m-0 mt-1 text-[12px] text-ink-3">{phase === 'inspect' ? '1 · Inspect and memorise' : phase === 'recall' ? '2 · Recall with the cube hidden' : phase === 'review' ? '3 · Review your memo' : 'Preparing a fresh scramble'}</p>
        </div>
        <Button size="action" onClick={close}>Close training</Button>
      </div>
      <div className="min-h-0 flex-[1_1_auto] overflow-auto p-4">
        {phase === 'loading' && <div className="flex min-h-40 flex-col items-center justify-center gap-3" aria-live="polite">
          <p className="m-0 text-ink-3">{training.error || 'Loading a fresh cube with your selected difficulty…'}</p>
          {training.error && <Button size="action" onClick={training.load}>Try again</Button>}
        </div>}
        {phase === 'inspect' && cube && <>
          <p className="m-0 text-[13px] text-ink-2">Trace the edges and corners and memorise their letters. The memo and solution stay hidden until you submit.</p>
          <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div ref={rotation.stageRef} aria-label="Cube for memo inspection"
              className="relative flex h-[380px] min-w-0 touch-none items-center justify-center overflow-hidden perspective-[1100px] select-none [--c:48px] max-md:h-[300px] max-md:[--c:36px]">
              <Cube3D elementRef={rotation.cubeRef} view={cube} letterMode={letters ? 'absolute' : 'off'} absoluteLetters={cube.absolute_letters} marks={null} />
            </div>
            <div className="flex flex-col items-center gap-3">
              <Net view={cube} letterMode={letters ? 'absolute' : 'off'} absoluteLetters={cube.absolute_letters} />
              <label className="flex min-h-9 cursor-pointer items-center gap-2 text-[12px] text-ink-2">
                <input type="checkbox" checked={letters} onChange={e => setLetters(e.target.checked)} /> Show position letters
              </label>
              <Button size="action" onClick={rotation.reset}>Reset view</Button>
            </div>
          </div>
          <p className="mb-0 break-words font-mono text-[11px] leading-relaxed text-ink-3">Scramble: {cube.scramble}</p>
        </>}
        {phase === 'recall' && <form id="memo-recall-form" onSubmit={e => { e.preventDefault(); training.submit(); }} className="mx-auto flex max-w-[560px] flex-col gap-4 py-3">
          <p className="m-0 text-[13px] text-ink-2">The cube, net, scramble and answers are hidden. Enter the letters you memorised, before any M2 execution substitutions.</p>
          <p className="m-0 text-[12px] text-ink-3">Inspection: {formatTime(training.inspectionMs)} · Leave a field empty if those pieces were already solved. Spaces and lowercase are accepted.</p>
          <label className="flex flex-col gap-2 text-[13px]">Edge memo
            <input ref={edgeInput} className={INPUT} autoComplete="off" spellCheck={false} autoCapitalize="characters" maxLength={1024}
              value={training.edges} onChange={e => training.setEdges(e.target.value)} disabled={training.busy} placeholder="Letters you memorised for edges" />
          </label>
          <label className="flex flex-col gap-2 text-[13px]">Corner memo
            <input className={INPUT} autoComplete="off" spellCheck={false} autoCapitalize="characters" maxLength={1024}
              value={training.corners} onChange={e => training.setCorners(e.target.value)} disabled={training.busy} placeholder="Letters you memorised for corners" />
          </label>
          <p className="m-0 text-[12px] text-ink-3">Parity and even-position edge substitutions are applied automatically. This checks tracing and recall; your physical execution is not tested.</p>
          {training.error && <p role="alert" className="m-0 text-[13px] text-bad">{training.error}</p>}
        </form>}
        {phase === 'review' && result && <div className="mx-auto flex max-w-[680px] flex-col gap-3" aria-live="polite">
          <h3 className={cn('m-0 text-[15px] font-semibold', result.correct ? 'text-ok' : 'text-bad')}>{result.correct ? 'Memo correct — both parts solve' : 'Review your tracing and recall'}</h3>
          <p className="m-0 text-[12px] text-ink-3">Inspection {formatTime(training.inspectionMs)} · Recall {formatTime(training.recallMs)}. Edges and corners are graded independently.</p>
          {result.execution_letters_entered && <p className="m-0 rounded border border-accent bg-accent-bg p-3 text-[13px] text-accent">You entered the edge execution letters instead of the traced memo. Memorise the original letters; apply C/W and I/S substitutions only when executing.</p>}
          <Grade title="Edges" grade={result.edges} />
          <Grade title="Corners" grade={result.corners} />
          <section className="rounded border border-rule p-3">
            <h3 className="m-0 mb-2 text-[13px] font-semibold">Executing your memo</h3>
            <p className="m-0 text-[12px] text-ink-3">For your entered edge memo, the M2 execution letters are:</p>
            <p className="my-2 break-words font-mono text-[14px]">{result.edges.execution || 'None'}</p>
            <p className="m-0 text-[12px] text-ink-3">{result.parity_required ? `Parity algorithm ${parity} follows edges, before corners.` : 'Your edge target count is even, so no parity algorithm is added.'}</p>
          </section>
        </div>}
      </div>
      {phase !== 'loading' && <div className="flex flex-none flex-wrap justify-end gap-2 border-t border-rule px-4 py-3">
        {phase === 'inspect' && <><Button size="action" onClick={training.load}>New scramble</Button><Button size="action" variant="primary" onClick={training.hide}>Hide cube & recall</Button></>}
        {phase === 'recall' && <><Button size="action" disabled={training.busy} onClick={training.inspect}>Restart inspection</Button><Button size="action" variant="primary" type="submit" form="memo-recall-form" disabled={training.busy}>{training.busy ? 'Checking…' : 'Check memo'}</Button></>}
        {phase === 'review' && <><Button size="action" onClick={training.inspect}>Practise this cube again</Button><Button size="action" variant="primary" onClick={training.load}>Next scramble</Button></>}
      </div>}
    </dialog>
  );
}
