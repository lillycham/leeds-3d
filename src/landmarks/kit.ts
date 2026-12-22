import { Color, ShapeUtils, Vector2 } from "three";
import type { Sheet } from "../city/mesh.ts";
import type { Pt } from "../city/types.ts";

/** A flat bit of wall: `s` runs along it (left to right from outside), z is up, d is out from it. */
export type Frame = { o: Pt; t: Pt; n: Pt; z: number };
export type P2 = [s: number, z: number];

export const at = (f: Frame, s: number, z: number, d = 0) =>
  [f.o[0] + f.t[0] * s + f.n[0] * d, f.o[1] + f.t[1] * s + f.n[1] * d, f.z + z];

/** The wall from a to b, with the building on the left. s is 0 in the middle. */
export function wall(a: Pt, b: Pt, z: number): Frame & { w: number } {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]), t: Pt = [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
  return { o: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t, n: [t[1], -t[0]], z, w };
}

/** A round-headed opening, anticlockwise from its bottom left. */
export function arch(c: number, half: number, sill: number, spring: number, n = 10): P2[] {
  const p: P2[] = [[c - half, sill], [c + half, sill]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    p.push([c + half * Math.cos(a), spring + half * Math.sin(a)]);
  }
  return p;
}

export const disc = (s: number, z: number, r: number, n = 16): P2[] =>
  Array.from({ length: n }, (_, i): P2 => [s + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);

export const oblong = (s0: number, z0: number, s1: number, z1: number): P2[] => [[s0, z0], [s1, z0], [s1, z1], [s0, z1]];

/** A flat face with holes, facing out (or in, with `back`). */
export function face(m: Sheet, f: Frame, outer: P2[], holes: P2[][], d: number, col: Color, back = false) {
  const v = (r: P2[]) => r.map(([s, z]) => new Vector2(s, z));
  const pts = [outer, ...holes].flat();
  for (const [i, j, k] of ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
    const [a, b, c] = [i, j, k].map((q) => pts[q]);
    const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    const [p, q, r] = [a, b, c].map(([s, z]) => at(f, s, z, d));
    if (ccw !== back) m.tri(p, q, r, col);
    else m.tri(p, r, q, col);
  }
}

/** The sides between depth d0 and d1 round an outline. d0 is the deeper end. `inward` for the sides of a hole. */
export function sides(m: Sheet, f: Frame, r: P2[], d0: number, d1: number, col: Color, inward = false) {
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length];
    const [a, b, c, d] = [at(f, ...p, d1), at(f, ...q, d1), at(f, ...q, d0), at(f, ...p, d0)];
    if (inward) { m.tri(a, b, c, col); m.tri(a, c, d, col); }
    else { m.tri(a, c, b, col); m.tri(a, d, c, col); }
  });
}

export function block(m: Sheet, f: Frame, r: P2[], d0: number, d1: number, col: Color, backToo = false) {
  face(m, f, r, [], d1, col);
  if (backToo) face(m, f, r, [], d0, col, true);
  sides(m, f, r, d0, d1, col);
}

export function outline(ink: Sheet, f: Frame, r: P2[], d: number, closed = true) {
  for (let i = 0; i < r.length - (closed ? 0 : 1); i++) ink.line(at(f, ...r[i], d), at(f, ...r[(i + 1) % r.length], d));
}

/** A low pyramid on the wall: one diamond-cut stone. Corners run anticlockwise. */
export function diamond(m: Sheet, f: Frame, c: [P2, P2, P2, P2], d: number, col: Color) {
  const mid = at(f, (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4, d);
  for (let i = 0; i < 4; i++) m.tri(at(f, ...c[i], 0.004), at(f, ...c[(i + 1) % 4], 0.004), mid, col);
}

export type Ring = { pts: Pt[]; z: number };

/** Skins a stack of matching rings, bottom to top on the outside. Draws ink along those listed. */
export function skin(m: Sheet, rings: Ring[], col: Color | ((i: number, j: number) => [Sheet, Color]), ink?: Sheet, inked: number[] = [], open = false) {
  for (let j = 0; j < rings.length; j++) {
    const { pts, z } = rings[j], n = pts.length;
    for (let i = 0; i < n - (open ? 1 : 0); i++) {
      const k = (i + 1) % n;
      if (inked.includes(j)) ink?.line([...pts[i], z], [...pts[k], z]);
      const up = rings[j + 1];
      if (!up) continue;
      const [sheet, c] = typeof col === "function" ? col(i, j) : [m, col];
      const a = [...pts[i], z], b = [...pts[k], z], e = [...up.pts[k], up.z], d = [...up.pts[i], up.z];
      if (Math.hypot(e[0] - d[0], e[1] - d[1]) > 1e-4) sheet.tri(a, b, e, c), sheet.tri(a, e, d, c);
      else sheet.tri(a, b, d, c);
    }
  }
}

/** An upright drum, tapering from r0 to r1. */
export function drum(m: Sheet, [x, y]: Pt, z0: number, z1: number, r0: number, r1: number, col: Color, n = 10) {
  const ring = (r: number): Pt[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
  const top = ring(r1);
  skin(m, [{ pts: ring(r0), z: z0 }, { pts: top, z: z1 }], col);
  if (r1 > 0.01) m.cap([top], z1, col);
}
