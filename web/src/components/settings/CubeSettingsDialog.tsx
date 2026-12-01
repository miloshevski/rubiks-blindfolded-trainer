import { useEffect, useRef, useState } from 'react';
import { useCubeSettings } from '../../hooks/useCubeSettings';
import { adjacent, colorName, DEFAULT_SETTINGS, FACE_NAMES, orientedColors } from '../../lib/cubeSettings';
import { FACES, type Face } from '../../lib/types';
import { Button } from '../ui/Button';

const FIELD = 'min-h-10 rounded border border-line bg-raise px-2 text-ink';
const NET: Record<Face, string> = { U: '1 / 2', L: '2 / 1', F: '2 / 2', R: '2 / 3', B: '2 / 4', D: '3 / 2' };

export function CubeSettingsDialog({ onClose }: { onClose: () => void }) {
  const { settings, save } = useCubeSettings();
  const [draft, setDraft] = useState(settings);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const close = () => dialog.current?.close();
  const colors = orientedColors(draft);
  const option = (f: Face) => `${colorName(draft.colors[f])} · ${FACE_NAMES[f]} in color scheme`;
  return (
    <dialog ref={dialog} aria-labelledby="cube-settings-title" onClose={onClose}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      className="m-auto flex max-h-[92dvh] w-[min(480px,94vw)] flex-col overflow-hidden rounded-md border border-line bg-bg p-0 text-ink backdrop:bg-black/75">
      <div className="flex items-center justify-between border-b border-rule px-4 py-3">
        <h2 id="cube-settings-title" className="m-0 text-[14px] font-semibold">Cube settings</h2>
        <Button size="sm" onClick={() => setDraft(DEFAULT_SETTINGS)}>Reset defaults</Button>
      </div>
      <div className="flex flex-col gap-4 overflow-auto p-4">
        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-2 font-semibold">Starting orientation</legend>
          <p className="m-0 text-ink-3">Choose the centers you hold in front and on top when scrambling and solving.</p>
          <label className="flex flex-col gap-1">Front
            <select className={FIELD} value={draft.front} onChange={e => {
              const front = e.target.value as Face;
              setDraft({ ...draft, front, up: adjacent(front, draft.up) ? draft.up : FACES.find(f => adjacent(front, f))! });
            }}>{FACES.map(f => <option key={f} value={f}>{option(f)}</option>)}</select>
          </label>
          <label className="flex flex-col gap-1">Up
            <select className={FIELD} value={draft.up} onChange={e => setDraft({ ...draft, up: e.target.value as Face })}>
              {FACES.filter(f => adjacent(draft.front, f)).map(f => <option key={f} value={f}>{option(f)}</option>)}
            </select>
          </label>
        </fieldset>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 font-semibold">Sticker color scheme</legend>
          <p className="mb-3 mt-0 text-ink-3">Set all six colors in the cube’s original orientation. Opposite faces stay paired.</p>
          <div className="grid grid-cols-2 gap-3">
            {FACES.map(f => <label key={f} className="flex items-center gap-2">
              <input type="color" value={draft.colors[f]} aria-label={`${FACE_NAMES[f]} sticker color`}
                onInput={e => setDraft({ ...draft, colors: { ...draft.colors, [f]: e.currentTarget.value } })}
                className="h-10 w-12 cursor-pointer rounded border border-line bg-raise p-1" />
              <span>{FACE_NAMES[f]} <span className="block font-mono text-[11px] text-ink-3">{draft.colors[f]}</span></span>
            </label>)}
          </div>
        </fieldset>
        <div className="grid grid-cols-4 gap-1 self-center" aria-label="Starting orientation preview">
          {FACES.map(f => <div key={f} style={{ gridArea: NET[f], background: colors[f] }}
            className="grid size-12 place-items-center rounded border border-black/40">
            <span className="rounded bg-black/75 px-1 font-mono text-[11px] text-white">{f}</span>
          </div>)}
        </div>
        <p className="m-0 text-center text-ink-3">{colorName(colors.F)} front · {colorName(colors.U)} up</p>
        <p className="m-0 text-[12px] text-ink-3">Applies across all pages and is saved on this device.</p>
      </div>
      <div className="flex justify-end gap-2 border-t border-rule px-4 py-3 max-md:[&>button]:h-11">
        <Button onClick={close}>Cancel</Button>
        <Button variant="primary" onClick={() => { save(draft); close(); }}>Save settings</Button>
      </div>
    </dialog>
  );
}
