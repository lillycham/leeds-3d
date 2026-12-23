// Parts that the newer buildings of Quarry Hill share: walls with rows of windows, flat roofs behind a parapet, glass walls, and outdoor steps.
// Frames here stand on the zero of the model, so every height is one that the lidar gives.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import type { Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, type Sheets, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, face, type Frame, grow, oblong, outline, type P2, sides, skin, wall } from "./kit.ts";

/** The plan has straight axes of its own: u along the front, v to its left. */
export const axes = ([x, y]: Pt, degrees: number) => { const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return (u: number, v: number): Pt => [x + u * c - v * s, y + u * s + v * c]; };
/** Middles of n equal parts of a length. */
export const parts = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
export const area = (r: Pt[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** The outline anticlockwise, whichever way it came. */
export const ccw = (r: Pt[]) => (area(r) > 0 ? r : [...r].reverse());

export type Glass = { pane: Color; frame: Color };
/** A window set back in the wall, with its bars as lines. Gives back the hole to cut for it. */
export function deep(m: Sheets, f: Frame, s: number, z: number, w: number, h: number, c: Glass, cols = 1, rows = 1, d = 0.25): P2[] {
  const r = oblong(s - w / 2, z, s + w / 2, z + h);
  sides(m.card, f, r, -d, 0, c.frame, true);
  face(m.card, f, r, [], -d, c.pane);
  outline(m.ink, f, r, 0.005);
  grid(m, f, s - w / 2, z, s + w / 2, z + h, cols, rows, 0.006 - d);
  return r;
}
/** A window that is flush with the wall. It is cheap, so it is for walls that have hundreds. */
export function flat(m: Sheets, f: Frame, s: number, z: number, w: number, h: number, c: Color, d = 0.02) {
  const r = oblong(s - w / 2, z, s + w / 2, z + h);
  face(m.card, f, r, [], d, c);
  outline(m.fine, f, r, d + 0.004);
}
/** Lines that divide an oblong into equal panes. */
export function grid(m: Sheets, f: Frame, s0: number, z0: number, s1: number, z1: number, cols: number, rows: number, d: number, sheet = m.fine) {
  for (let i = 1; i < cols; i++) { const s = s0 + ((s1 - s0) * i) / cols; sheet.line(at(f, s, z0, d), at(f, s, z1, d)); }
  for (let j = 1; j < rows; j++) { const z = z0 + ((z1 - z0) * j) / rows; sheet.line(at(f, s0, z, d), at(f, s1, z, d)); }
}

/** Upright walls round a plan, each with the holes that `cut` gives, and ink on the edges. `cut` also draws what is in the wall. */
export function shell(m: Sheets, poly: Pt[], z0: number, z1: number, c: Color | ((i: number) => Color | undefined), cut?: (f: Wall, i: number) => P2[][] | void) {
  poly.forEach((a, i) => {
    const f = wall(a, poly[(i + 1) % poly.length], 0), k = typeof c === "function" ? c(i) : c;
    if (!k) return;
    const h = f.w / 2, holes = cut?.(f, i) ?? [];
    face(m.card, f, oblong(-h, z0, h, z1), holes, 0, k);
    m.ink.line(at(f, -h, z1), at(f, h, z1));
    const g = wall(poly[(i + poly.length - 1) % poly.length], a, 0);
    if (Math.abs(g.t[0] * f.t[1] - g.t[1] * f.t[0]) > 0.35) m.ink.line(at(f, -h, z0), at(f, -h, z1));
  });
}

/** A flat roof that lies a little lower than the wall round it. */
export function deck(m: Sheets, poly: Pt[], z: number, c: { roof: Color; edge: Color }, drop = 0.6, thick = 0.35) {
  const inner = grow(poly, -thick);
  skin(m.card, [{ pts: poly, z }, { pts: inner, z }, { pts: inner, z: z - drop }], c.edge, m.ink, [1]);
  m.card.cap([inner], z - drop, c.roof);
}

/** A thin slab in the air that can be seen from all sides: a canopy, or a roof with eaves. */
export function slab(m: Sheets, poly: Pt[], z0: number, z1: number, c: { top: Color; edge: Color; under?: Color }) {
  skin(m.card, [{ pts: poly, z: z0 }, { pts: poly, z: z1 }], c.edge, m.ink, [0, 1]);
  m.card.cap([poly], z1, c.top); m.card.cap([poly], z0, c.under ?? c.edge, true);
}

/** Steps on a slope, from the bottom a to the top b, with a rail on each side. They lie on the ground, so a walker just goes up. */
export function steps(m: Sheets, height: Height, floors: Floor[], a: Pt, b: Pt, w: number, n: number, c: { tread: Color; side: Color; rail: Color }, rails = 2) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], h = w / 2, p = (s: number, o: number): Pt => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o];
  // Each tread is as high as the highest ground under it, and never lower than the one before.
  let z = height(...a) - 0.05;
  const across = parts(-h, h, Math.ceil(w)), tops: number[] = [];
  for (let i = 0; i < n; i++) {
    const s0 = (l * i) / n, s1 = (l * (i + 1)) / n, high = Math.max(...[s0, (s0 + s1) / 2, s1].flatMap((s) => [-h, ...across, h].map((o) => height(...p(s, o))))) + 0.05, y = Math.max(z + 0.04, high);
    const r = [p(s0, -h), p(s1, -h), p(s1, h), p(s0, h)], under = Math.min(...r.map((q) => height(...q))) - 0.4;
    skin(m.card, [{ pts: r, z: Math.min(under, z - 0.02) }, { pts: r, z: y }], c.side);
    m.card.cap([r], y, c.tread);
    m.ink.line([...p(s0, -h), y], [...p(s0, h), y]); m.fine.line([...p(s0, -h), z], [...p(s0, h), z]);
    tops.push(z = y);
  }
  floors.push({ poly: [[p(0, -h), p(l, -h), p(l, h), p(0, h)]], z: (x, y) => tops[Math.max(0, Math.min(n - 1, Math.floor((((x - a[0]) * u[0] + (y - a[1]) * u[1]) / l) * n)))] });
  for (const o of rails > 1 ? [-h + 0.15, h - 0.15] : rails ? [0] : []) {
    const foot = [...p(0.1, o), tops[0]], top = [...p(l - 0.1, o), tops[n - 1]], up = (q: number[]) => [q[0], q[1], q[2] + 0.95];
    bar(m.card, up(foot), up(top), 0.03, c.rail);
    for (const q of [foot, top]) bar(m.card, q, up(q), 0.03, c.rail);
  }
}

/** A dwarf wall along a line, that can be sat on. */
export function kerb(m: Sheets, height: Height, line: Pt[], tall: number, thick: number, c: Color) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 4));
    for (let k = 0; k < n; k++) {
      const q = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n], f = wall(q(k), q(k + 1), 0), e = f.w / 2, z = Math.max(height(...q(k)), height(...q(k + 1)));
      box(m.card, f, -e, z - 1.5, e, z + tall, -thick / 2, thick / 2, c);
      for (const d of [-1, 1]) m.ink.line(at(f, -e, z + tall, (d * thick) / 2), at(f, e, z + tall, (d * thick) / 2));
    }
  }
}

/** The finished landmark. Close detail shows within `reach` metres of a place, at the angle of view of the walk. */
export function finish(m: Sheets, near: { at: Pt; reach: number }[], rest: Partial<Landmark> & { floors?: Floor[]; rails?: Cut[]; solids?: Poly[] } = {}): Landmark {
  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk);
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < m.card.pos.length; i += 3) { const y = m.card.pos[i]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const midY = y0 < y1 ? (y0 + y1) / 2 : 12;
  const spots = near.map((n) => ({ ...n, p: new Vector3(n.at[0], midY, -n.at[1]) }));
  body.castShadow = body.receiveShadow = true;
  return {
    solids: [], floors: [], ...rest,
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, ...(rest.group ? [rest.group] : [])),
    update(camera: PerspectiveCamera) { const k = Math.tan((camera.fov * Math.PI) / 360) / 0.6; detail.visible = spots.some((s) => camera.position.distanceTo(s.p) * k < s.reach); },
  };
}
