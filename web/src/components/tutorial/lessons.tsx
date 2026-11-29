import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { rich } from '../../i18n/rich';
import type { TutorialData } from '../../hooks/useTutorialData';
import { EXAMPLE_SCRAMBLE, FLIP_SCRAMBLE, solveHref } from '../../lib/tutorial';
import { parseSolution } from '../../lib/solution';
import { PageLink } from '../home/PageLink';
import { AlgDemo } from './AlgDemo';
import { AlgTable, Box, ExampleMemo, H, L, LetterNet, Loading, Note, OL, P, ParityTable, Try, UL } from './parts';

/** A paragraph's text in the current language, with the markup of i18n/rich.tsx turned into elements. */
const R = (text: string, slots?: Record<string, ReactNode>) => rich(t(text), slots);

export interface Lesson {
  id: string;
  title: string;
  /** One line under the title in the lesson list. */
  summary: string;
  body: (d: TutorialData) => ReactNode;
}

const TRACE_SCRAMBLE = "M U M U2 M' U M'";
const CYCLES_SCRAMBLE = "M2 U M2 U2 M2 U M2";
const FLIP_EDGES_SCRAMBLE = "M' U M' U M' U2 M U M U M U2";
const TWIST_SCRAMBLE = "R' D' R D R' D' R D U2 D' R' D R D' R' D R U2";

const link = 'text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent';

/** The executed letters of the example's edge memo, with the substituted ones marked. */
function ExecutedLetters({ d }: { d: TutorialData }) {
  if (!d.example) return <Loading />;
  const rows = parseSolution(d.example.solution).find(s => s.kind === 'edges')?.rows ?? [];
  return (
    <Box className="flex flex-col gap-3 px-4 py-4">
      <div className="flex flex-wrap gap-x-2 gap-y-3" aria-label={t('Edge targets, in order')}>
        {rows.map((r, i) => (
          <div key={i} className="flex min-w-[34px] flex-col items-center gap-1">
            <span className="font-mono text-[10px] text-ink-3">{i + 1}</span>
            <span className="font-mono text-[18px] font-medium text-ink">{r.letter}</span>
            <span className={`font-mono text-[13px] ${r.exec ? 'font-semibold text-accent' : 'text-ink-3'}`}>{r.exec ? `→ ${r.exec}` : '·'}</span>
          </div>
        ))}
      </div>
      <p className="m-0 text-[12px] text-ink-3">{t('Top: the target number. Middle: the letter you memorised. Bottom: the letter you execute when it differs.')}</p>
    </Box>
  );
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'how', title: 'How blindfold solving works', summary: 'Memorise, then execute',
    body: () => (
      <>
        <P>{R('A blindfolded solve has two phases. First you **look** at the scrambled cube and turn what you see into a short list of letters. Then you put the blindfold on and **execute** that list, one algorithm per letter, without ever seeing the cube again.')}</P>
        <P>{R('Each algorithm does one small job: it swaps one piece into its place. Because the algorithms are built to leave everything else untouched, doing them in order solves the whole cube.')}</P>
        <H>{t('The method used here')}</H>
        <UL>
          <li>{R('**Edges** with **M2**: the middle slice turned twice, with a few moves to set up and undo.')}</li>
          <li>{R('**Corners** with **Old Pochmann**: one fixed swap algorithm (an altered Y-permutation) with setup moves.')}</li>
          <li>{R('**Speffz** lettering: every sticker has a letter, A to X.')}</li>
        </UL>
        <H>{t('The whole solve, in order')}</H>
        <OL>
          <li>{R('Inspect the scramble and memorise the **edge** letters.')}</li>
          <li>{R('Memorise the **corner** letters.')}</li>
          <li>{R('Put the blindfold on. Execute the edges.')}</li>
          <li>{R('If the edge count is odd, do a **parity** algorithm.')}</li>
          <li>{R('Execute the corners. Take the blindfold off: solved.')}</li>
        </OL>
        <Note title="How to use this tutorial">
          {t('Every algorithm and every example on these pages comes straight from the same engine that powers the Solve page, so what you read here is exactly what the trainer will tell you to do. Work through the ten lessons in order; each one ends with something to try.')}
        </Note>
      </>
    ),
  },
  {
    id: 'letters', title: 'Name every sticker', summary: 'Speffz letters A to X',
    body: d => (
      <>
        <P>{R('To memorise a cube you need a name for every spot on it. This method uses **Speffz**: each face has eight lettered stickers, four edges and four corners, and the letters run around the face clockwise.')}</P>
        <LetterNet letters={d.letters} />
        <UL>
          <li>{R('The faces are lettered in this order: **Up, Left, Front, Right, Back, Down**.')}</li>
          <li>{R('Four letters per face: `A–D` on Up, `E–H` on Left, `I–L` on Front, `M–P` on Right, `Q–T` on Back, `U–X` on Down.')}</li>
          <li>{t('The centres have no letter: they never move.')}</li>
          <li>{R('Edges and corners are lettered separately, so there is an edge `B` and a corner `B`. You always know which one you mean from where you are in the memo.')}</li>
        </UL>
        <H>{t('Letters name stickers, not pieces')}</H>
        <P>{R('An edge piece has two stickers, so two letters. A corner has three. The letters of one piece are the same piece seen from different faces. For example the top edge at the front is `C` on its Up sticker and `I` on its Front sticker.')}</P>
        <Try question={t('Which letter is the Front sticker of the Up-Front edge?')}>{R('It is `I`. Its other sticker, on the Up face, is `C`.')}</Try>
        <P>{R('The {drill} blinks a sticker on the cube and asks for its letter. Spend a few sessions there until the lettering is automatic; everything else builds on it.', { drill: <PageLink to="drill" className={link}>{t('Letter drill')}</PageLink> })}</P>
      </>
    ),
  },
  {
    id: 'buffers', title: 'Buffers and swaps', summary: 'The idea behind every algorithm',
    body: d => (
      <>
        <P>{R('Every algorithm in this method **swaps the piece in one fixed place, the buffer, with the piece at the target you name**. Repeating that swap sends each piece home, one after another.')}</P>
        <UL>
          <li>{R('**Edge buffer:** the Down-Front edge. Its stickers are `K` and `U`.')}</li>
          <li>{R('**Corner buffer:** the Up-Back-Left corner. Its stickers are `A`, `E` and `R`.')}</li>
        </UL>
        <P>{R('A buffer letter is never a target, so those letters have no algorithm. You will see them marked _buffer_ on the {algs} page.', { algs: <PageLink to="algs" className={link}>{t('Algorithms')}</PageLink> })}</P>
        <H>{t('One algorithm, three parts')}</H>
        <P>{t('Every target algorithm has the same shape:')}</P>
        <Box className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[13px]">
            <span className="rounded border border-line px-2 py-1 text-ink">{t('setup')}</span><span className="text-ink-3">+</span>
            <span className="rounded border border-accent bg-accent-bg px-2 py-1 text-accent">{t('swap')}</span><span className="text-ink-3">+</span>
            <span className="rounded border border-line px-2 py-1 text-ink-2">{t('undo')}</span>
          </div>
          <p className="m-0 mt-3 text-[13px] leading-[1.6] text-ink-2">{R('The **setup** brings the target into reach of the swap. The **swap** is the same for every edge (`M2`) and the same for every corner (the Y-permutation). The **undo** is the setup backwards, so the rest of the cube is exactly as it was.')}</p>
        </Box>
        <H>{t('An edge example')}</H>
        <AlgTable rows={d.algs?.edges} letters={['B']} note="buffer" />
        <P>{R('That is the whole algorithm for edge `B`: the highlighted `M2` is the swap, the moves before it are the setup and the moves after it are the undo. Now watch it work on a cube.')}</P>
        <AlgDemo kind="edge" letter="B" />
        <UL>
          <li>{R('The **white rings** are the buffer, the two stickers `K` and `U` of the Down-Front edge. The **blinking** sticker is the target, `B`.')}</li>
          <li>{R('Press **play**, or step through one move at a time. Click **Setup**, **Swap** or **Undo** to jump to the end of that part.')}</li>
          <li>{R("Set **Letters** to _Pieces_ and follow them: the buffer's piece and the target's piece trade places. Drag the cube to look at it from other sides.")}</li>
        </UL>
        <Note title="Look closely at the end">
          {R('Besides the buffer and the target, `M2` swaps a second pair of edges as a side effect. The rest of the method (reading the memo in pairs, and the even-position rule in lesson 6) is built around it.')}
        </Note>
      </>
    ),
  },
  {
    id: 'trace', title: 'Trace the edge memo', summary: 'Turn the cube into letters',
    body: d => (
      <>
        <P>{t('Now the first half of a solve: reading the cube. You follow the swaps the algorithms will make, and write down the target of each one.')}</P>
        <OL>
          <li>{R('Look at the sticker in the **buffer** position.')}</li>
          <li>{R('Find where that sticker **belongs** on a solved cube. The letter of that position is your **first target**.')}</li>
          <li>{R('Go to that target position. Look at the sticker there and find where _it_ belongs. That letter is the next target.')}</li>
          <li>{R('Keep following. When the sticker you find belongs to the **buffer piece itself**, the cycle is closed. You do not write the buffer letter.')}</li>
        </OL>
        <P>{t("Executing the targets in the order you wrote them, each swap sends the buffer's piece to the target and brings the target's piece into the buffer, ready for the next swap. Do all of them and the cycle is solved.")}</P>
        <P>{t("Here is a small scrambled cube with only three edges out of place. Its memo has two targets. Watch each swap send the buffer's piece away and bring the next piece in:")}</P>
        <AlgDemo kind="edge" scramble={TRACE_SCRAMBLE} title="Follow the swaps"
                 intro={t("Three edges are out of place, and the buffer's piece is one of them. The memo has two targets.")}
                 step={(l, n) => n === 1
                   ? t("Target 1 is {l}. The buffer's piece goes to {l}, and the piece that was at {l} lands in the buffer.", { l })
                   : t("Target {n} is {l}. The piece now in the buffer goes to {l}, and the next piece comes into the buffer.", { n, l })}
                 finished={t('Solved. Each target sent the piece in the buffer to its place, until the buffer held its own piece again: the cycle is closed.')} />
        <H>{t('A real example')}</H>
        <P>{t('This is the scramble the Solve page produces the memo of. The edge memo is the first row; the letters are grouped in pairs to make them easier to remember.')}</P>
        <ExampleMemo cube={d.example} />
        <Try question={t('How many edge targets does this memo have?')}>
          {d.example
            ? R('It has **{n}** letters, so {n} targets. Remember that number: it decides whether you need the parity algorithm later.', { n: d.example.edge_memo.replace(/\s/g, '').length })
            : t('Loading…')}
        </Try>
        <P>{R('{open} to see it on the 3D cube and step through the solution.', { open: <a className={link} href={solveHref(EXAMPLE_SCRAMBLE)}>{t('Open this scramble on the Solve page')}</a> })}</P>
      </>
    ),
  },
  {
    id: 'cycles', title: 'Cycles, flips and twists', summary: 'When the trace runs out',
    body: d => (
      <>
        <P>{R('Sometimes you return to the buffer piece while other pieces are still wrong. Then you **break into a new cycle**.')}</P>
        <H>{t('Breaking a cycle')}</H>
        <OL>
          <li>{t('Pick any piece that is not solved and is not the buffer piece. (This trainer always picks the one with the alphabetically first letter, so its memo is always the same.)')}</li>
          <li>{t("Write that piece's sticker letter as your next target.")}</li>
          <li>{R('Trace from there, as before, until you land back on that same piece. This time you **write the closing letter too**.')}</li>
          <li>{t('Repeat until every piece is solved.')}</li>
        </OL>
        <P>{t('Each cycle is a separate loop of pieces. On the Solve page every cycle is underlined in its own colour, so you can see where one ends and the next begins.')}</P>
        <P>{R('In this cube the buffer is already solved, so the first cycle is a break: the memo starts with `A`, a piece that is out of place. Watch the first cycle close on `A` again, then a second cycle begin:')}</P>
        <AlgDemo kind="edge" scramble={CYCLES_SCRAMBLE} title="Two cycles"
                 intro={t("Six edges are out of place, in two separate loops of three. The buffer's piece is already solved.")}
                 step={(l, n) => n === 1 ? t('Cycle 1 begins: break into it with A, a piece that is out of place.')
                   : n === 2 ? t('Trace on: the piece at A belongs at {l}.', { l })
                     : n === 3 ? t('It belongs back at {l}, the piece you started the cycle with. Cycle 1 is closed, so you write {l} too.', { l })
                       : n === 4 ? t('Cycle 2 begins: break into it with {l}.', { l })
                         : n === 5 ? t('Trace on: the next piece belongs at {l}.', { l })
                           : t('Back at {l}, where this cycle began. Cycle 2 is closed.', { l })}
                 finished={t('Solved. Two cycles, six targets: each loop was written down until it returned to the piece it started with.')} />
        <H>{t('Flipped edges and twisted corners')}</H>
        <P>{R('A piece can be in the right place but turned the wrong way: a **flipped edge**, or a **twisted corner**. It still needs fixing, and it is traced as a tiny cycle of two letters: write one sticker of the piece, then another sticker of the same piece.')}</P>
        <P>{t('In this example the last edge pair and the last corner pair are exactly that. Each one is underlined in a colour of its own, like any other cycle, and the memo summary names them.')}</P>
        <ExampleMemo cube={d.flips} />
        <P>{t('Here are two flipped edges on a cube. The pieces are in the right places, only turned the wrong way, so each swap trades a piece with its own other sticker:')}</P>
        <AlgDemo kind="edge" scramble={FLIP_EDGES_SCRAMBLE} title="Flipped edges"
                 intro={t('Two pairs of edges are flipped: every piece is in its own place, but turned the wrong way.')}
                 step={(l, n) => n % 2 === 1 ? t('Flip {k}: write {l}, one sticker of the flipped piece.', { k: (n + 1) / 2, l }) : t('Then {l}, its other sticker: that closes the pair. The piece is flipped back.', { l })}
                 finished={t('Solved. A flipped edge costs a two-letter cycle: one sticker, then the other.')} />
        <P>{R('A **twisted corner** is the same idea with three stickers, turned clockwise or anticlockwise in its own spot:')}</P>
        <AlgDemo kind="corner" scramble={TWIST_SCRAMBLE} title="Twisted corner"
                 intro={t('One pair of corners is twisted in place: each is in its own spot but turned.')}
                 step={(l, n) => n === 1 ? t('Write {l}, one sticker of the twisted corner.', { l }) : t('Then {l}, another sticker of it: that closes the pair and untwists the corner.', { l })}
                 finished={t('Solved. A twisted corner is traced as a two-letter cycle, just like a flipped edge.')} />
        <Note title="Where to practise this">
          {R('{open}, find the last pair of edges and the last pair of corners, and look at their algorithms in the solution list.', { open: <a className={link} href={solveHref(FLIP_SCRAMBLE)}>{t('Open this scramble on the Solve page')}</a> })}
        </Note>
      </>
    ),
  },
  {
    id: 'edges', title: 'Execute edges with M2', summary: 'Setup, M2, undo, and one special rule',
    body: d => (
      <>
        <P>{R('Time to execute. For an ordinary edge target the algorithm is **setup, `M2`, undo**. Here is another one on the cube, edge `E`:')}</P>
        <AlgDemo kind="edge" letter="E" finished={t("Done. Once more the buffer's piece and the target's piece have traded places, and a second pair of edges went with them.")} />
        <P>{t("And three of them, straight from the server's table:")}</P>
        <AlgTable rows={d.algs?.edges} letters={['A', 'B', 'E']} note="buffer" />
        <UL>
          <li>{R('`A` needs no setup: it is just `M2`.')}</li>
          <li>{R('For `B` and `E` the setup moves the target into the middle slice; the undo is the setup in reverse.')}</li>
        </UL>
        <H>{t('Dedicated algorithms')}</H>
        <P>{R('Five edge targets break the pattern and have their own algorithms: `C`, `I`, `Q`, `S` and `W`. (`A` is just `M2`.) Two of them:')}</P>
        <AlgTable rows={d.algs?.edges} letters={['C', 'W']} note="buffer" />
        <H>{t('The even-position rule')}</H>
        <P>{R('Count the targets of the edge memo from 1, continuously across the pairs. On every **even-numbered** target, if the letter is `C`, `W`, `I` or `S`, you **execute its opposite** instead:')}</P>
        <UL>
          <li><L>C</L> ↔ <L>W</L></li>
          <li><L>I</L> ↔ <L>S</L></li>
        </UL>
        <P>{t('You still memorise the original letter. Only the algorithm you perform changes. Here is the example memo from lesson 4:')}</P>
        <ExecutedLetters d={d} />
        <P>{R('The second target, `I`, is at an even position, so it is executed as `S`. The Solve page marks such letters with a dotted underline and lists them as "executed as".')}</P>
        <Try question={t('Target 7 is S. Is it swapped?')}>
          {t('No. Target 7 is odd, so the letter is executed as written. Only even-numbered targets are swapped.')}
        </Try>
      </>
    ),
  },
  {
    id: 'corners', title: 'Corners with Old Pochmann', summary: 'One swap, many setups',
    body: d => (
      <>
        <P>{R('Corners work the same way, with a different swap. You trace the corner memo exactly like the edge memo, but from the **corner buffer** (letters `A`, `E`, `R`), using corner letters. The edge algorithms leave the corners alone. (The parity algorithm does move some corners; the Solve page takes that into account when it shows your corner memo.)')}</P>
        <P>{R('The algorithm for a target is **setup, the altered Y-permutation, undo**:')}</P>
        <AlgTable rows={d.algs?.corners} letters={['V', 'B', 'G']} note="buffer" />
        <P>{R('Watch the corner algorithm for `B`. The ringed stickers are the three stickers of the corner buffer.')}</P>
        <AlgDemo kind="corner" letter="B" />
        <UL>
          <li>{t('The highlighted moves are the Y-permutation. It is the same for every corner.')}</li>
          <li>{R('`V` needs no setup, so it is the Y-permutation alone.')}</li>
          <li>{t('Other targets add a few setup moves, and the same moves backwards at the end.')}</li>
        </UL>
        <Note title="No substitution here">
          {t('The even-position rule is only for edges. Execute every corner letter exactly as you memorised it.')}
        </Note>
        <P>{R('Corners can also be twisted in place. They are traced as a two-letter cycle, like a flipped edge. The full list of corner algorithms is on the {algs} page.', { algs: <PageLink to="algs" className={link}>{t('Algorithms')}</PageLink> })}</P>
      </>
    ),
  },
  {
    id: 'parity', title: 'Parity', summary: 'When the edge count is odd',
    body: d => (
      <>
        <P>{R('Edges and corners are swapped in twos, so for a legal cube the number of edge targets and the number of corner targets are either **both odd or both even**. When they are odd, one extra algorithm is needed to fix the leftover swap. That is **parity**.')}</P>
        <OL>
          <li>{t('Count your edge targets while you memorise.')}</li>
          <li>{R('If the count is **odd**, plan a parity algorithm.')}</li>
          <li>{t('Execute it after the edges and before the corners.')}</li>
        </OL>
        <P>{t('There are two algorithms to choose from. Either one works; pick one and learn it:')}</P>
        <ParityTable algs={d.algs} />
        <P>{R('The Solve page marks parity at the end of the edge memo with a **PARITY** tag, and you can choose which algorithm it uses in the bar at the top.')}</P>
        <Try question={t('The example memo has 11 edge targets. Is parity needed?')}>
          {t('Yes. 11 is odd. Execute the edges, then the parity algorithm, then the corners.')}
        </Try>
      </>
    ),
  },
  {
    id: 'memorise', title: 'Memorise in pairs', summary: 'Turn letters into images',
    body: () => (
      <>
        <P>{R('Remembering twenty separate letters is hard. Remembering a few images is easy. So the memo is read in **pairs of letters**, and each pair gets a word or image.')}</P>
        <UL>
          <li>{R('Group the edge letters in pairs (`HI EF BO …`). If the count is odd, the last letter stands alone.')}</li>
          <li>{t('Group the corner letters in pairs the same way.')}</li>
          <li>{t('There are 24 × 24 = 576 pairs. Each one needs a word or image that you will recognise instantly.')}</li>
          <li>{t('Then link the images in a story, or place them along a route you know well. Walking the story gives you the letters back in order.')}</li>
        </UL>
        <P>{R('The {pairs} page has a starting word for all 576 pairs. Turn on **Edit words** to replace any of them with the image that works best for you. The words you change are saved.', { pairs: <PageLink to="pairs" className={link}>{t('Pairs')}</PageLink> })}</P>
        <Note title="Pairs and the even-position rule">
          {t('Pair boundaries run continuously through the edge memo, which is why the second letter of every pair is an even-numbered target. That makes the rule from lesson 6 easy to spot: it is always the second letter of a pair.')}
        </Note>
      </>
    ),
  },
  {
    id: 'practice', title: 'Put it together', summary: 'A first full solve, then practice',
    body: () => (
      <>
        <P>{t('You now know the whole method. Here is the checklist for a first full solve:')}</P>
        <OL>
          <li>{t('Get a scramble (the Solve page draws one, or paste your own).')}</li>
          <li>{R('Trace and memorise the **edges**; count them.')}</li>
          <li>{R('Trace and memorise the **corners**.')}</li>
          <li>{R('Type your memo into the **Recall check** to test your memory and your tracing.')}</li>
          <li>{t('Press play to watch the solution on the cube and see where you went wrong.')}</li>
          <li>{t('When you can do all of that reliably, try it with the blindfold on: edges, parity if needed, then corners.')}</li>
        </OL>
        <H>{t('Where to go next')}</H>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))]">
          {[
            ['solve', 'Solve', 'Practise on scrambles and check your memo.'],
            ['drill', 'Letter drill', 'Make the lettering automatic.'],
            ['algs', 'Algorithms', 'Learn the algorithms you need.'],
            ['pairs', 'Pairs', 'Make your pair words.'],
            ['timer', 'Timer', 'Time your attempts.'],
          ].map(([to, title, text]) => (
            <PageLink key={to} to={to as 'solve'} className="flex flex-col gap-1 rounded-md border border-rule bg-raise p-4 text-ink no-underline transition-colors duration-[120ms] hover:border-edge-2 hover:bg-raise-2">
              <span className="text-[14px] font-semibold">{t(title)} →</span>
              <span className="text-[12.5px] leading-[1.55] text-ink-2">{t(text)}</span>
            </PageLink>
          ))}
        </div>
      </>
    ),
  },
];
