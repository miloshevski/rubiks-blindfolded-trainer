import { t } from './index';

// The Python server answers in English (its messages are also what the tests check). Each rule
// here turns one of them into a text that has a translation in mk.json; {1}, {2} are the parts of
// the message that change. A message that matches no rule is shown as it came.

const RULES: readonly [RegExp, string][] = [
  [/^bad move: (.*)$/, 'bad move: {1}'],
  [/^the scramble is too long \((\d+) moves at most\)$/, 'the scramble is too long ({1} moves at most)'],
  [/^no scramble$/, 'no scramble'],
  [/^no scramble with those settings turned up; loosen one of them and try again$/, 'no scramble with those settings turned up; loosen one of them and try again'],
  [/^this cube cannot be solved: a single edge is flipped, a single corner is twisted, or two pieces are swapped\. Check the colours you painted$/,
    'this cube cannot be solved: a single edge is flipped, a single corner is twisted, or two pieces are swapped. Check the colours you painted'],
  [/^a painted cube needs all 54 stickers coloured$/, 'a painted cube needs all 54 stickers coloured'],
  [/^the centres must keep their colours: white up, green front, red right$/, 'the centres must keep their colours: white up, green front, red right'],
  [/^each colour must be used on exactly nine stickers \((\w) has (\d+)\)$/, 'each colour must be used on exactly nine stickers ({1} has {2})'],
  [/^a (edge|corner) with colours (.*) does not exist on a cube$/, 'a {1} with colours {2} does not exist on a cube'],
  [/^the piece (.*) appears twice$/, 'the piece {1} appears twice'],
  [/^a corner is mirrored: its colours run the wrong way round$/, 'a corner is mirrored: its colours run the wrong way round'],
  [/^not a letter A-X: (.*)$/, 'not a letter A-X: {1}'],
  [/^(edge|corner) letter (\w) is the buffer \(no algorithm\)$/, '{1} letter {2} is the buffer (no algorithm)'],
  [/^Corners are in place but UB and UL are swapped\. Every corner algorithm also swaps UB\/UL, so the number of corner targets has the wrong parity \(odd vs\. even\) for the parity choice\.$/,
    'Corners are in place but UB and UL are swapped. Every corner algorithm also swaps UB/UL, so the number of corner targets has the wrong parity (odd vs. even) for the parity choice.'],
  [/^Only UF\/DB and UB\/UL are swapped: the parity algorithm is missing \(odd number of edge and corner targets\)\.$/,
    'Only UF/DB and UB/UL are swapped: the parity algorithm is missing (odd number of edge and corner targets).'],
  [/^UB\/UL are swapped by the corner algorithms; the mistake is in the corners\.$/, 'UB/UL are swapped by the corner algorithms; the mistake is in the corners.'],
  [/^Centers are not in place \(an odd number of M2-based algorithms leaves them turned by M2\)\.$/,
    'Centers are not in place (an odd number of M2-based algorithms leaves them turned by M2).'],
  [/^unknown endpoint$/, 'unknown endpoint'],
  [/^send application\/json$/, 'send application/json'],
  [/^HTTP (\d+)$/, 'HTTP {1}'],
  [/^Failed to fetch$/, 'The server could not be reached.'],
];

/** One message from the server (or the network), in the current language. */
export function serverText(message: string): string {
  const whole = one(message);
  if (whole !== null) return whole;
  // The note of a check can hold two sentences; each is translated on its own.
  return message.split(/(?<=[.)]) (?=[A-Z])/).map(s => one(s) ?? s).join(' ');
}

function one(message: string): string | null {
  for (const [pattern, key] of RULES) {
    const m = message.match(pattern);
    if (m) return t(key, Object.fromEntries(m.slice(1).map((part, i) => [i + 1, part])));
  }
  return null;
}
