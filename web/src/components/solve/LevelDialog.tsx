import { useEffect, useRef } from 'react';
import { useT } from '../../i18n';
import { ANY_LEVEL, isAnyLevel, MODE_LABEL, type Counts, type Level, type Mode } from '../../lib/level';
import { Button } from '../ui/Button';
import { Segmented, type SegOption } from '../ui/Segmented';

const MODE_VALUES = ['any', 'easy', 'medium', 'hard', 'custom'] as const;

const ABOUT: Record<Exclude<Mode, 'custom'>, string> = {
  any: 'Any random scramble, as it comes.',
  easy: 'Edges and corners are each one single loop through the buffer. Nothing is flipped or twisted.',
  medium: 'One extra cycle in the edges and one in the corners. Nothing is flipped or twisted.',
  hard: 'Two extra cycles and one flipped piece in the edges, and the same in the corners (one twisted).',
};

const countOptions = (t: (text: string) => string): readonly SegOption<string>[] => [
  { value: '', label: t('Any') }, { value: '0', label: '0' }, { value: '1', label: '1' }, { value: '2', label: '2' },
  { value: '3', label: '3+', title: t('Three or more') },
];

const GROUPS: readonly { title: string; rows: readonly { key: keyof Counts; label: string; hint: string }[] }[] = [
  { title: 'Edges', rows: [
    { key: 'edgeCycles', label: 'Cycles', hint: 'Edge cycles started after the loop through the buffer' },
    { key: 'edgeFlips', label: 'Flipped', hint: 'Edges that are in place but flipped' },
  ] },
  { title: 'Corners', rows: [
    { key: 'cornerCycles', label: 'Cycles', hint: 'Corner cycles started after the loop through the buffer' },
    { key: 'cornerTwists', label: 'Twisted', hint: 'Corners that are in place but twisted' },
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
  const t = useT();
  const modes: readonly SegOption<Mode>[] = MODE_VALUES.map(value => ({ value, label: t(MODE_LABEL[value]) }));
  const counts = countOptions(t);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const close = () => dialog.current?.close();

  return (
    <dialog ref={dialog} aria-label={t('Random scramble level')} onClose={onClose}
            onClick={e => { if (e.target === e.currentTarget) close(); }}
            className="m-auto flex max-h-[92vh] w-[min(460px,94vw)] flex-col overflow-hidden rounded-md border border-line bg-bg p-0 text-ink backdrop:bg-black/75">
      <div className="flex flex-none items-center justify-between border-b border-rule px-4 py-3">
        <h2 className="m-0 text-[13px] font-semibold">{t('Random scramble level')}</h2>
        <Button size="sm" disabled={level.mode === 'any' && isAnyLevel(level)} onClick={() => onChange(ANY_LEVEL)}>{t('Reset')}</Button>
      </div>
      <div className="flex min-h-0 flex-[1_1_auto] flex-col gap-4 overflow-auto px-4 py-4">
        <Segmented options={modes} value={level.mode} onChange={mode => onChange({ ...level, mode })} label={t('Level')} className="self-start max-md:self-stretch max-md:[&>button]:flex-1" />
        {level.mode === 'custom' ? (
          <>
            <p className="m-0 text-[12.5px] leading-[1.55] text-ink-3">
              {t('Choose how many of each the memo should have. Cycles are the loops after the first one through the buffer (the one the memo always starts with).')}
            </p>
            {GROUPS.map(g => (
              <div key={g.title} className="flex flex-col gap-2">
                <h3 className="m-0 text-[12px] font-semibold">{t(g.title)}</h3>
                {g.rows.map(r => (
                  <div key={r.key} className="flex items-center justify-between gap-3">
                    <span id={`level-${r.key}`} title={t(r.hint)} className="text-[12.5px] text-ink-2">{t(r.label)}</span>
                    <Segmented options={counts} value={level[r.key]} onChange={v => onChange({ ...level, [r.key]: v })} labelledBy={`level-${r.key}`} />
                  </div>
                ))}
              </div>
            ))}
          </>
        ) : <p className="m-0 text-[12.5px] leading-[1.55] text-ink-2">{t(ABOUT[level.mode])}</p>}
        <p className="m-0 text-[12px] leading-[1.5] text-ink-3">{t('Random scrambles are tried until one fits, so very strict settings can take a moment or may not be found.')}</p>
      </div>
      <div className="flex flex-none justify-end gap-2 border-t border-rule px-4 py-3 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
        <Button onClick={close}>{t('Close')}</Button>
        <Button variant="primary" onClick={() => { onDraw(); close(); }}>{t('Draw a scramble')}</Button>
      </div>
    </dialog>
  );
}
