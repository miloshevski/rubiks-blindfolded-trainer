import { useT } from '../../i18n';
import { serverText } from '../../i18n/server';
import type { Level } from '../../lib/level';
import type { ParityAlg } from '../../lib/types';
import { Segmented } from '../ui/Segmented';
import { PARITY } from './Header';
import { ScrambleForm } from './ScrambleForm';

interface Props {
  scramble: string;
  onScramble: (value: string) => void;
  error: string;
  onApply: () => void;
  onRandom: () => void;
  level: Level;
  onOpenLevel: () => void;
  loaded: string | null;
  saved: boolean;
  favoriteCount: number;
  onToggleSaved: () => void;
  onOpenFavorites: () => void;
  onPaint: () => void;
  parity: ParityAlg;
  onParity: (p: ParityAlg) => void;
}

/** The scramble and parity controls, which only belong in the Solve page's header. */
export function SolveControls({ scramble, onScramble, error, onApply, onRandom, level, onOpenLevel, loaded, saved, favoriteCount, onToggleSaved, onOpenFavorites, onPaint, parity, onParity }: Props) {
  const t = useT();
  return (
    <>
      <ScrambleForm value={scramble} onChange={onScramble} invalid={!!error}
                    onApply={onApply} onRandom={onRandom} level={level} onOpenLevel={onOpenLevel} loaded={loaded}
                    saved={saved} favoriteCount={favoriteCount} onToggleSaved={onToggleSaved} onOpenFavorites={onOpenFavorites} onPaint={onPaint} />
      <div className="flex items-center gap-2 md:ml-auto">
        <span id="parity-l" className="text-[12px] text-ink-3">{t('Parity')}</span>
        <Segmented options={PARITY} value={parity} onChange={onParity} labelledBy="parity-l" />
      </div>
      {error ? <p id="msg" role="alert" className="m-0 shrink-0 grow basis-full font-mono text-[11.5px] leading-[normal] text-bad md:order-last">{serverText(error)}</p> : null}
    </>
  );
}
