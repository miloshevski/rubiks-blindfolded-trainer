import { useState, type MouseEvent, type ReactNode } from 'react';
import { CubeSettingsDialog } from '../settings/CubeSettingsDialog';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';
import { MODE_PATH, navigate, useMode } from '../../lib/route';
import type { AppMode, ParityAlg } from '../../lib/types';
import { BrandMark } from '../ui/icons';
import { SEG_BUTTON_BASE, SEG_GROUP, type SegOption } from '../ui/Segmented';

const MODES: readonly SegOption<AppMode>[] = [
  { value: 'tutorial', label: 'Learn', className: 'max-md:hidden' },   // phones reach it from the home page
  { value: 'solve', label: 'Solve' },
  { value: 'drill', label: 'Letter drill' },
  { value: 'algs', label: 'Algorithms' },
  { value: 'pairs', label: 'Pairs' },
  { value: 'timer', label: 'Timer' },
];

export const PARITY: readonly SegOption<ParityAlg>[] = [
  { value: '1', title: "D' L2 D M2 D' L2 D", label: <><span className="font-mono">1</span> · D' L2 D…</> },
  { value: '2', title: "M2 U' M U2 M U' M' U2 M' U2", label: <><span className="font-mono">2</span> · M2 U' M U2…</> },
];

const brand = (
  <div className="flex items-center gap-2.5">
    {BrandMark}
    <b className="text-[13.5px] font-semibold tracking-[-.005em]">Blindfold Trainer</b>
    <span className="rounded-[3px] border border-line px-1.5 py-px font-mono text-[11px] leading-[normal] text-ink-3">M2 / OP</span>
  </div>
);

interface Props {
  /** Page-specific controls, shown after the mode switch (Solve: scramble and parity). */
  children?: ReactNode;
}

/** Command bar: the brand, the page switch, and whatever controls the current page adds. */
export function Header({ children }: Props) {
  const mode = useMode();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const goTo = (e: MouseEvent<HTMLAnchorElement>, to: AppMode) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new-tab clicks stay real links
    e.preventDefault();
    navigate(to);
  };
  const goHome = (e: MouseEvent<HTMLAnchorElement>) => goTo(e, 'home');
  return (
    <header className="flex flex-none flex-wrap items-center gap-x-5 gap-y-2.5 border-b border-rule px-5 py-2.5 max-md:px-4 max-md:py-3">
      <a href="/" onClick={goHome} aria-label="Blindfold Trainer home"
         className="rounded text-inherit no-underline outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent">{brand}</a>
      {/* Real links, so search engines can follow them; they look and act like the segmented control. */}
      <nav className={SEG_GROUP} aria-label="Mode">
        {MODES.map(o => (
          <a key={o.value} href={MODE_PATH[o.value]} aria-current={o.value === mode ? 'page' : undefined} onClick={e => goTo(e, o.value)}
             className={cn(SEG_BUTTON_BASE, 'inline-flex items-center justify-center px-2.5 no-underline hover:text-ink aria-[current=page]:bg-pressed aria-[current=page]:text-ink', o.className)}>
            {o.label}
          </a>
        ))}
      </nav>
      <Button size="sm" onClick={() => setSettingsOpen(true)}>Cube settings</Button>
      {children}
      {settingsOpen && <CubeSettingsDialog onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}
