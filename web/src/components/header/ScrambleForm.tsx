import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useT } from '../../i18n';
import { Button, Kbd } from '../ui/Button';
import { levelLabel, isAnyLevel, type Level } from '../../lib/level';
import { isPainted, scrambleLabel } from '../../lib/paint';
import { shareUrl } from '../../lib/scrambleCode';
import { iconStar } from '../ui/icons';
import { IconButton } from '../ui/IconButton';
import { FIELD } from '../ui/text';

interface Props {
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  onApply: () => void;
  onRandom: () => void;
  /** What random scrambles should have, and a button that opens its settings. */
  level: Level;
  onOpenLevel: () => void;
  /** The scramble that is loaded, which Share links to. */
  loaded: string | null;
  /** The loaded scramble is saved in the favorites. */
  saved: boolean;
  favoriteCount: number;
  onToggleSaved: () => void;
  onOpenFavorites: () => void;
  onPaint: () => void;
}

/** Scramble box (wraps and grows on phones and touch screens, one scrolling line on desktop) + Random / Apply.
 *  From tablet width up it takes its own full-width row under the page switch. */
export function ScrambleForm({ value, onChange, invalid, onApply, onRandom, level, onOpenLevel, loaded, saved, favoriteCount, onToggleSaved, onOpenFavorites, onPaint }: Props) {
  const t = useT();
  const box = useRef<HTMLTextAreaElement>(null);
  const [shareLabel, setShareLabel] = useState<'Share' | 'Copied' | 'Copy failed'>('Share');
  const link = loaded ? shareUrl(loaded) : null;

  const share = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); setShareLabel('Copied'); }
    catch { setShareLabel('Copy failed'); }
    setTimeout(() => setShareLabel('Share'), 1200);
  };

  const fit = useCallback(() => {
    const s = box.current;
    if (!s) return;
    s.style.height = 'auto';
    s.style.height = `${s.scrollHeight + 2}px`;   // + top/bottom border
  }, []);

  useLayoutEffect(fit, [value, fit]);
  useEffect(() => {
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [fit]);

  const submit = (e: FormEvent) => { e.preventDefault(); onApply(); };
  // It is a textarea only so it can wrap: Enter applies, it never adds a line.
  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); onApply(); }
  };

  return (
    <form className="m-0 flex min-w-0 flex-[1_1_520px] items-center gap-2 max-lg:flex-wrap md:order-last md:basis-full" onSubmit={submit}>
      <label htmlFor="scramble" className="font-mono text-[11px] leading-[normal] text-ink-3 max-lg:hidden">{t('Scramble')}</label>
      <div className="relative min-w-0 flex-[1_1_auto] max-lg:flex-[1_0_100%]">
        <textarea ref={box} id="scramble" rows={1} value={isPainted(value) ? scrambleLabel(value) : value} onFocus={() => { if (isPainted(value)) onChange(''); }} onChange={e => onChange(e.target.value)} onKeyDown={keyDown}
                  placeholder={t('Paste a scramble, paint a cube, or leave empty for a random one')} autoComplete="off" spellCheck={false}
                  aria-describedby="msg" aria-invalid={invalid || undefined}
                  className={`${FIELD} block h-9 min-h-9 resize-none overflow-hidden py-[7px] pr-3 leading-5 touch:min-h-11 touch:py-[11px] whitespace-pre max-md:whitespace-pre-wrap touch:whitespace-pre-wrap`} />
      </div>
      <Button title={t('New random scramble (R)')} onClick={onRandom} className="max-md:h-11 max-lg:flex-[1_1_0]">
        {t('Random')} <Kbd>R</Kbd>
      </Button>
      <Button variant={isAnyLevel(level) ? 'default' : 'active'} onClick={onOpenLevel} className="max-md:h-11 max-lg:flex-[1_1_0]"
              title={t('Easy, medium or hard random scrambles, or choose cycles, flipped edges and twisted corners yourself')}>
        {levelLabel(level)}
      </Button>
      <IconButton label={saved ? t('Remove from favorites') : t('Save to favorites')} title={saved ? t('Saved: press to remove') : t('Save this scramble to favorites')}
                  aria-pressed={saved} disabled={!loaded} onClick={onToggleSaved}
                  className={saved ? 'border-accent text-accent' : 'disabled:cursor-default disabled:text-disabled'}>{iconStar(saved)}</IconButton>
      <Button title={t('Open the saved scrambles')} onClick={onOpenFavorites} className="max-md:h-11 max-lg:flex-[1_1_0]">
        {t('Favorites')}{favoriteCount ? ` ${favoriteCount}` : ''}
      </Button>
      <Button title={t('Colour the stickers of a cube you scrambled by hand')} onClick={onPaint} className="max-md:h-11 max-lg:flex-[1_1_0]">
        {t('Paint')}
      </Button>
      <Button title={link ? t('Copy a link to this scramble') : t('Only plain face turns (U D L R F B) can be shared')}
              disabled={!link} onClick={share} className="max-md:h-11 max-lg:flex-[1_1_0]">
        {t(shareLabel)}
      </Button>
      <Button type="submit" variant="primary" className="max-md:h-11 max-lg:flex-[1_1_0]">
        {t('Apply')} <Kbd>↵</Kbd>
      </Button>
    </form>
  );
}
