import { useEffect, useRef } from 'react';
import { ANY_LEVEL, isAnyLevel, MODE_LABEL, orientationOptions, type OrientationKey, type Counts, type Level, type Mode } from '../../lib/level';
import { Button } from '../ui/Button';
import { Segmented, type SegOption } from '../ui/Segmented';

const MODES: readonly SegOption<Mode>[] = (['any', 'easy', 'medium', 'hard', 'custom'] as const).map(value => ({ value, label: MODE_LABEL[value] }));

const ABOUT: Record<Exclude<Mode, 'custom'>, string> = {
  any: 'Any random scramble, as it comes.',
  easy: 'Edges and corners are each one single loop through the buffer. Nothing is flipped or twisted.',
  medium: 'One extra cycle in the edges and one in the corners. Nothing is flipped or twisted.',
  hard: 'Two extra cycles and one flipped piece in the edges, and the same in the corners (one twisted).',
};

const COUNTS: readonly SegOption<string>[] = [
  { value: '', label: 'Any' }, { value: '0', label: '0' }, { value: '1', label: '1' }, { value: '2', label: '2' },
  { value: '3', label: '3+', title: 'Three or more' },
];

const GROUPS: readonly { title: string; rows: readonly { key: keyof Counts; label: string; hint: string }[] }[] = [
  { title: 'Edges', rows: [
    { key: 'edgeCycles', label: 'Cycles', hint: 'Edge cycles started after the loop through the buffer' },
    { key: 'edgeFlips', label: 'Flipped edges', hint: 'Edges that are in place but flipped' },
  ] },
  { title: 'Corners', rows: [
    { key: 'cornerCycles', label: 'Cycles', hint: 'Corner cycles started after the loop through the buffer' },
    { key: 'cornerTwists', label: 'Twisted corners', hint: 'Corners that are in place but twisted' },
  ] },
];

interface Props {
  level: Level;
  onChange: (level: Level) => void;
  /** Draws a random scramble with this level (the dialog closes). */
  onDraw: () => void;
  onClose: () => void;
}

/** What random scrambles should have: a ready-made mode, or your own counts for edges and corners apart. */
export function LevelDialog({ level, onChange, onDraw, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const close = () => dialog.current?.close();

  return (
    <dialog ref={dialog} aria-label="Random scramble level" onClose={onClose}
            onClick={e => { if (e.target === e.currentTarget) close(); }}
            className="m-auto flex max-h-[92vh] w-[min(460px,94vw)] flex-col overflow-hidden rounded-md border border-line bg-bg p-0 text-ink backdrop:bg-black/75">
      <div className="flex flex-none items-center justify-between border-b border-rule px-4 py-3">
        <h2 className="m-0 text-[13px] font-semibold">Random scramble level</h2>
        <Button size="sm" disabled={level.mode === 'any' && isAnyLevel(level)} onClick={() => onChange(ANY_LEVEL)}>Reset</Button>
      </div>
      <div className="flex min-h-0 flex-[1_1_auto] flex-col gap-4 overflow-auto px-4 py-4">
        <Segmented options={MODES} value={level.mode} onChange={mode => onChange({ ...level, mode })} label="Level" className="self-start max-md:self-stretch max-md:[&>button]:flex-1" />
        {level.mode === 'custom' ? (
          <>
            <p className="m-0 text-[12.5px] leading-[1.55] text-ink-3">
              Choose how many of each the memo should have. Cycles are the loops after the first one through the buffer
              (the one the memo always starts with).
            </p>
            {GROUPS.map(g => (
              <div key={g.title} className="flex flex-col gap-2">
                <h3 className="m-0 text-[12px] font-semibold">{g.title}</h3>
                {g.rows.map(r => (
                  <div key={r.key} className="flex items-center justify-between gap-3">
                    <span id={`level-${r.key}`} title={r.hint} className="text-[12.5px] text-ink-2">{r.label}</span>
                    {r.key === 'edgeFlips' || r.key === 'cornerTwists' ? (
                      <select aria-labelledby={`level-${r.key}`} value={level[r.key]}
                              onChange={e => onChange({ ...level, [r.key]: e.target.value })}
                              className="h-9 w-[180px] flex-none rounded border border-line bg-sunk px-2 font-mono text-[12px] text-ink touch:h-10">
                        {orientationOptions(r.key as OrientationKey).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : <Segmented options={COUNTS} value={level[r.key]} onChange={v => onChange({ ...level, [r.key]: v })} labelledBy={`level-${r.key}`} />}
                  </div>
                ))}
              </div>
            ))}
            <p className="m-0 text-[12px] leading-[1.5] text-ink-3">
              Flipped edges and twisted corners count pieces already in their correct place, excluding the buffer.
              Choose none, at least one, or an exact count independently for each. High counts are rare and may not be found within the search limit.
            </p>
          </>
        ) : <p className="m-0 text-[12.5px] leading-[1.55] text-ink-2">{ABOUT[level.mode]}</p>}
        <p className="m-0 text-[12px] leading-[1.5] text-ink-3">Random scrambles are tried until one fits, so very strict settings can take a moment or may not be found.</p>
      </div>
      <div className="flex flex-none justify-end gap-2 border-t border-rule px-4 py-3 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
        <Button onClick={close}>Close</Button>
        <Button variant="primary" onClick={() => { onDraw(); close(); }}>Draw a scramble</Button>
      </div>
    </dialog>
  );
}
