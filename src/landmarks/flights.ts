// Stairs, escalators and glass balustrades, for Leeds station and the streets round it.
import { Color } from "three";
import type { Sheet } from "../city/mesh.ts";
import type { Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { at, beam, block, face, type Frame, oblong, outline, type P2, wall } from "./kit.ts";

type Sheets = { card: Sheet; ink: Sheet; fine: Sheet };
const col = { glass: new Color("#b7c6c1"), steel: new Color("#b4b3ab"), tread: new Color("#cfc8b8"), side: new Color("#bdb29c"), dark: new Color("#5f625f") };

/** A bar between two points. The one in the kit has no thickness when it is exactly upright, so lean it by a hair. */
export const bar = (m: Sheet, a: number[], b: number[], r: number, c: Color) => beam(m, a, Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3 ? [b[0] + 1e-3, b[1], b[2]] : b, r, c);

/** A glass balustrade with a steel handrail, just inside the edge of a floor. */
export function balustrade(m: Sheets, f: Frame, s0: number, s1: number, h = 1.1) {
  if (s1 - s0 < 0.15) return;
  block(m.card, f, oblong(s0, 0, s1, h - 0.1), -0.09, -0.05, col.glass, true);
  block(m.card, f, oblong(s0, h - 0.1, s1, h), -0.11, -0.03, col.steel, true);
  m.ink.line(at(f, s0, h, -0.03), at(f, s1, h, -0.03));
  for (let k = 1, n = Math.round((s1 - s0) / 1.5); k < n; k++) m.fine.line(at(f, s0 + ((s1 - s0) * k) / n, 0, -0.045), at(f, s0 + ((s1 - s0) * k) / n, h - 0.1, -0.045));
}

export type Flight = {
  /** The middle of the bottom step and of the top one. */
  a: Pt; b: Pt; w: number; z0: number; z1: number;
  /** How far down the closed sides go. */
  foot?: number;
  /** The floor beside it, if that is not where it starts. */
  floor?: number;
  /** Two escalators on the left half. */
  moving?: boolean;
  /** No glass at the sides. */
  bare?: boolean;
  colors?: { tread: Color; side: Color };
};

/** A straight flight on closed sides. Nobody can walk under it: `rails` gets lines through the space inside. */
export function flight(m: Sheets, rails: Cut[], { a, b, w, z0, z1, foot = z0, floor = z0, moving, bare, colors = col }: Flight): Floor {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round((z1 - z0) / 0.17)), p = (s: number, o: number): Pt => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o], h = w / 2, o1 = moving ? -0.35 : h;
  for (let i = 0; i < n; i++) {
    const s = (l * i) / n, t = (l * (i + 1)) / n, y0 = z0 + ((z1 - z0) * i) / n, y1 = z0 + ((z1 - z0) * (i + 1)) / n, f = wall(p(s, o1), p(s, -h), 0);
    m.card.cap([[p(s, -h), p(t, -h), p(t, o1), p(s, o1)]], y1 - 0.01, colors.tread);
    face(m.card, f, oblong(-f.w / 2, y0 - 0.01, f.w / 2, y1 - 0.01), [], 0, colors.side);
    m.ink.line([...p(s, -h), y1], [...p(s, o1), y1]);
  }
  if (moving) for (const [q0, q1] of [[-0.05, 1.25], [1.45, h]]) {
    const c = [[...p(0, q0), z0 + 0.03], [...p(l, q0), z1], [...p(l, q1), z1], [...p(0, q1), z0 + 0.03]];
    m.card.tri(c[0], c[1], c[2], col.dark); m.card.tri(c[0], c[2], c[3], col.dark);
    for (let i = 1; i < n; i++) m.fine.line([...p((l * i) / n, q0 + 0.05), z0 + ((z1 - z0) * i) / n + 0.04], [...p((l * i) / n, q1 - 0.05), z0 + ((z1 - z0) * i) / n + 0.04]);
  }
  for (const [o, f] of [[-h, wall(p(0, -h), p(l, -h), 0)], [h, wall(p(l, h), p(0, h), 0)]] as const) {
    const g = f.w / 2, hi = (s: number) => z0 + ((z1 - z0) * (o < 0 ? s + g : g - s)) / l, shape = (d0: number, d1: number): P2[] => [[-g, hi(-g) + d0], [g, hi(g) + d0], [g, hi(g) + d1], [-g, hi(-g) + d1]];
    face(m.card, f, foot < z0 - 0.01 ? [[-g, foot], [g, foot], [g, hi(g)], [-g, hi(-g)]] : o < 0 ? [[-g, foot], [g, foot], [g, hi(g)]] : [[-g, foot], [g, foot], [-g, hi(-g)]], [], 0, colors.side);
    outline(m.ink, f, shape(0, bare ? 0.001 : 1.1), 0.005);
    if (!bare) { block(m.card, f, shape(0, 1), -0.09, -0.05, col.glass, true); block(m.card, f, shape(1, 1.1), -0.11, -0.03, col.steel, true); }
  }
  if (moving) for (const o of [-0.2, 1.35]) { const f = wall(p(0, o), p(l, o), 0), g = f.w / 2, s: P2[] = [[-g, z0], [g, z1], [g, z1 + 1], [-g, z0 + 1]]; block(m.card, f, s, -0.06, 0.06, col.steel, true); outline(m.ink, f, s, 0.065); }
  face(m.card, wall(p(l, -h), p(l, h), 0), oblong(-h, foot, h, z1), [], 0, colors.side); // the end, under what it leads to
  // The ground beside it can be lower than its foot, so there is a set of lines for each height that someone could stand at.
  for (let y = floor; y > Math.min(foot, floor) - 0.01; y -= 0.6) {
    const from = l * Math.max(0, Math.min(1, (y + 0.85 - z0) / (z1 - z0)));
    for (let k = Math.ceil((w - 0.9) / 0.6), i = 0; i <= k; i++) { const o = -h + 0.45 + ((w - 0.9) * i) / k; rails.push([p(from, o), p(l - 0.1, o), y]); }
  }
  return { poly: [[p(-0.02, -h), p(l + 0.6, -h), p(l + 0.6, h), p(-0.02, h)]], apart: true, z: (x, y) => z0 + (z1 - z0) * Math.max(0, Math.min(1, ((x - a[0]) * u[0] + (y - a[1]) * u[1]) / l)) };
}
