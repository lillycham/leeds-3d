// Small things for a street: setts and parked cars.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { Pt } from "../city/types.ts";
import type { Sheets } from "./classical.ts";
import { at, block, disc, face, outline, type P2, wall } from "./kit.ts";

const col = { pane: new Color("#8c9896"), black: new Color("#46443f"), steel: new Color("#8d9290") };

/** Rows of setts across a street, `half` metres to each side of its line, with the joints staggered. */
export function setts(m: Sheets, line: Pt[], half: number, height: Height, row = 0.42) {
  const on = ([x, y]: Pt) => [x, y, height(x, y) + 0.035];
  let n = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s: number, o: number): Pt => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o];
    for (let s = 0; s < l; s += row, n++) {
      m.fine.line(on(p(s, -half)), on(p(s, 0))); m.fine.line(on(p(s, 0)), on(p(s, half)));
      for (let o = -half + (n % 2) * row * 0.75 + 0.3; o < half; o += row * 1.5) m.fine.line(on(p(s, o)), on(p(Math.min(l, s + row), o)));
    }
  }
}

/** A small car, folded from one strip of card. Its middle, and the way that it points. Gives its outline. */
export function car(m: Sheets, [x, y]: Pt, [tx, ty]: Pt, height: Height, paint: Color): Pt[] {
  const P = (s: number, o: number): Pt => [x + tx * s - ty * o, y + ty * s + tx * o], z = height(x, y), g: P2[] = [[-2, 0.28], [2, 0.28], [2.02, 0.75], [1.3, 0.92], [0.72, 1.42], [-0.95, 1.45], [-1.75, 0.98], [-2.02, 0.92]];
  const out = wall(P(-2, -0.85), P(2, -0.85), z), far = wall(P(2, 0.85), P(-2, 0.85), z), glass: P2[] = [[-1.45, 0.98], [1.08, 0.95], [0.64, 1.35], [-0.88, 1.38]];
  block(m.card, out, g, -1.7, 0, paint, true);
  for (const [e, sg] of [[out, 1], [far, -1]] as const) {
    const flip = (r: P2[]): P2[] => (sg > 0 ? r : r.map(([s, h]): P2 => [-s, h]).reverse());
    face(m.card, e, flip(glass), [], 0.008, col.pane); outline(m.ink, e, flip(g), 0.004); outline(m.ink, e, flip(glass), 0.012); m.ink.line(at(e, -0.15 * sg, 0.35, 0.012), at(e, -0.15 * sg, 1.37, 0.012));
    for (const s of [-1.25, 1.25]) { block(m.card, e, disc(s, 0.31, 0.31, 14), -0.18, 0.02, col.black); face(m.card, e, disc(s, 0.31, 0.17, 10), [], 0.026, col.steel); }
  }
  return [P(-2, -0.85), P(2, -0.85), P(2, 0.85), P(-2, 0.85)];
}
