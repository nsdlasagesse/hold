/** The engraved rosette, like those on banknotes: one petal per question. */
import { PETALS } from '../lib/gate';

interface Cut { rings: number; rx: number; ry: number; shrink: number }
const CUT: Cut = { rings: 7, rx: 4.6, ry: 44, shrink: 1.6 };

/** Every kept purchase has its own engraving, always the same for the same purchase. */
function cutOf(seed: string): Cut {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // Never thinner than the plain one: dropping earns the richer engraving.
  return { rings: 7 + (h % 2), rx: 4.4 + ((h >> 3) % 4) * 0.4, ry: 40 + ((h >> 6) % 4) * 2, shrink: ((h >> 9) % 5) * 1.2 };
}

export function Rosette({ filled = PETALS, size = 220, seed, draw = false }: { filled?: number; size?: number; seed?: string; draw?: boolean }) {
  const { rings, rx, ry, shrink } = seed === undefined ? CUT : cutOf(seed);
  return (
    <svg class="rosette" viewBox="-104 -104 208 208" width={size} height={size} aria-hidden="true">
      {Array.from({ length: PETALS }, (_, i) => (
        <g key={i} transform={`rotate(${i * (360 / PETALS)})`} class={i < filled ? (draw && i === filled - 1 ? 'on new' : 'on') : ''}>
          {Array.from({ length: rings }, (_, k) => <ellipse key={k} cx="0" cy="-54" rx={4 + k * rx} ry={ry - k * shrink} pathLength={1} style={{ '--k': k }} />)}
        </g>
      ))}
    </svg>
  );
}
