import { Fragment, type ReactNode } from 'react';
import { L } from '../components/ui/text';

// Paragraphs of the tutorial carry a little markup inside the text so a translation can move it:
//   **bold**   _italic_   `a letter or move`   {name} (a ready-made element passed in `slots`)

const TOKEN = /\*\*(.+?)\*\*|_(.+?)_|`(.+?)`|\{(\w+)\}/g;

/** Turns a translated text with the markup above into React nodes. */
export function rich(text: string, slots: Record<string, ReactNode> = {}): ReactNode {
  const out: ReactNode[] = [];
  let at = 0, n = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    if (m[1] !== undefined) out.push(<b key={n++} className="text-ink">{rich(m[1], slots)}</b>);
    else if (m[2] !== undefined) out.push(<i key={n++}>{rich(m[2], slots)}</i>);
    else if (m[3] !== undefined) out.push(<L key={n++}>{m[3]}</L>);
    else out.push(<Fragment key={n++}>{slots[m[4]] ?? m[0]}</Fragment>);
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
