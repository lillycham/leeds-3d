import { Color, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ShapeUtils, Vector2, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { Sheet } from "../city/mesh.ts";
import type { Pt } from "../city/types.ts";

/** A flat bit of wall: `s` runs along it (left to right from outside), z is up, d is out from it. */
export type Frame = { o: Pt; t: Pt; n: Pt; z: number; /** How much the wall climbs for each metre along it. */ k?: number };
export type P2 = [s: number, z: number];

export const at = (f: Frame, s: number, z: number, d = 0) =>
  [f.o[0] + f.t[0] * s + f.n[0] * d, f.o[1] + f.t[1] * s + f.n[1] * d, f.z + z + (f.k ?? 0) * s];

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
  // Letters repeat their first point at the end. three drops it, which would put the numbers of all later points out by one.
  const open = (r: P2[]) => (r.length > 3 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < 1e-9 ? r.slice(0, -1) : r);
  [outer, holes] = [open(outer), holes.map(open)];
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

/** The part of an outline that lies inside an upright oblong. */
export function clip(poly: Pt[], x0: number, y0: number, x1: number, y1: number): Pt[] {
  let out = poly;
  for (const [k, sg, c] of [[0, 1, x0], [0, -1, x1], [1, 1, y0], [1, -1, y1]] as const) {
    const side = (p: Pt) => sg * (p[k] - c);
    out = out.flatMap((p, i) => {
      const q = out[(i + 1) % out.length], s = side(p), t = side(q), keep: Pt[] = s >= 0 ? [p] : [];
      if (s > 0 !== t > 0 && Math.abs(s - t) > 1e-9) keep.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
      return keep;
    });
  }
  // Drop repeats and slivers.
  out = out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  return Math.abs(out.reduce((s, p, i) => { const q = out[(i + 1) % out.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) > 0.02 ? out : [];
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

/** A closed outline moved out by d, with mitred corners. */
export function grow(poly: Pt[], d: number): Pt[] {
  return poly.map((p, i) => {
    const o = poly[(i + poly.length - 1) % poly.length], q = poly[(i + 1) % poly.length];
    const a = wall(o, p, 0).n, b = wall(p, q, 0).n, k = 1 + a[0] * b[0] + a[1] * b[1];
    return k < 0.2 ? [p[0] + a[0] * d, p[1] + a[1] * d] : [p[0] + ((a[0] + b[0]) / k) * d, p[1] + ((a[1] + b[1]) / k) * d];
  });
}

/** Pushes a cross-section (out, up) along a wall from s0 to s1. The section runs bottom to top on the outside. */
export function run(m: Sheet, f: Frame, s0: number, s1: number, section: [d: number, z: number][], col: Color, ink?: Sheet, ends = true) {
  section.forEach(([d, z], i) => {
    ink?.line(at(f, s0, z, d), at(f, s1, z, d));
    if (i === section.length - 1) return;
    const [e, y] = section[i + 1];
    m.tri(at(f, s0, z, d), at(f, s1, z, d), at(f, s1, y, e), col);
    m.tri(at(f, s0, z, d), at(f, s1, y, e), at(f, s0, y, e), col);
  });
  if (!ends) return;
  for (const [s, flip] of [[s0, true], [s1, false]] as const) {
    const v = section.map(([d, z]) => new Vector2(d, z));
    for (const t of ShapeUtils.triangulateShape(v, [])) {
      const [a, b, c] = t.map((k) => section[k]);
      const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const [p, q, r] = [a, b, c].map(([d, z]) => at(f, s, z, d));
      if (ccw === flip) m.tri(p, q, r, col);
      else m.tri(p, r, q, col);
    }
    section.forEach(([d, z], i) => { const [e, y] = section[(i + 1) % section.length]; ink?.line(at(f, s, z, d), at(f, s, y, e)); });
  }
}

/** A regular many-sided solid of revolution: [radius, height] pairs, bottom to top. */
export function turned(m: Sheet, [x, y]: Pt, z: number, profile: [r: number, z: number][], col: Color, n = 8, ink?: Sheet, inked: number[] = [], ribs = false, twist = Math.PI / 8) {
  const rings = profile.map(([r, h]) => ({ pts: Array.from({ length: n }, (_, i): Pt => [x + r * Math.cos((i / n) * 2 * Math.PI + twist), y + r * Math.sin((i / n) * 2 * Math.PI + twist)]), z: z + h }));
  skin(m, rings, col, ink, inked);
  const top = rings.at(-1)!;
  if (profile.at(-1)![0] > 0.03) m.cap([top.pts], top.z, col);
  if (ribs && ink) for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) ink.line([...rings[j - 1].pts[i], rings[j - 1].z], [...rings[j].pts[i], rings[j].z]);
}

/** Glass set back in an opening, with bars. `half` and `spring` describe a round head; a spring of 0 means a square one. */
export function glaze(m: { card: Sheet; ink: Sheet }, f: Frame, hole: P2[], half: number, spring: number, xs: number[], zs: number[], c: { trim: Color; pane: Color; sash: Color }, mid = 0) {
  sides(m.card, f, hole, -0.3, 0, c.trim, true);
  face(m.card, f, hole, [], -0.3, c.pane);
  outline(m.ink, f, hole, 0.006);
  const z = hole.map((p) => p[1]), s = hole.map((p) => p[0]);
  const lo = Math.min(...z), hi = Math.max(...z), left = Math.min(...s), right = Math.max(...s);
  const top = (x: number) => (spring ? spring + Math.sqrt(Math.max(0, half ** 2 - (x - mid) ** 2)) : hi);
  const T = 0.035, bar = (r: P2[]) => face(m.card, f, r, [], -0.28, c.sash);
  for (const x of xs) bar(oblong(x - T, lo, x + T, top(x) - 0.03));
  for (const y of zs) { const r = spring && y > spring ? Math.sqrt(Math.max(0, half ** 2 - (y - spring) ** 2)) : (right - left) / 2; bar(oblong((left + right) / 2 - r, y - T, (left + right) / 2 + r, y + T)); }
  bar(oblong(left, lo, left + 0.07, spring || hi)); bar(oblong(right - 0.07, lo, right, spring || hi)); bar(oblong(left, lo, right, lo + 0.08));
  if (!spring) bar(oblong(left, hi - 0.08, right, hi));
}

const WORD_CACHE = new WeakMap<Font, Map<string, { tris: P2[]; wide: number }>>();
const ANY_COL = new Color();

/** Words, centred on s, standing on the line z. */
export function words(m: Sheet, f: Frame, font: Font, text: string, size: number, s: number, z: number, d: number, c: Color, spread = 1) {
  let cache = WORD_CACHE.get(font);
  if (!cache) WORD_CACHE.set(font, (cache = new Map()));
  const glyphs = [...text].map((ch) => {
    let g = cache!.get(ch);
    if (!g) {
      const flat = new Sheet(), tris: P2[] = [], F: Frame = { o: [0, 0], t: [1, 0], n: [0, -1], z: 0 };
      let wide = 0;
      for (const shape of ch === " " ? [] : font.generateShapes(ch, 1)) {
        const { shape: o, holes } = shape.extractPoints(4), p = (r: { x: number; y: number }[]) => r.map((q): P2 => [q.x, q.y]);
        face(flat, F, p(o), holes.map(p), 0, ANY_COL);
        wide = Math.max(wide, ...o.map((q) => q.x));
      }
      for (let i = 0; i < flat.pos.length; i += 3) tris.push([flat.pos[i], flat.pos[i + 1]]);
      cache!.set(ch, (g = { tris, wide }));
    }
    return { tris: g.tris, wide: ch === " " ? size * 0.35 : (g.wide + 0.1 * spread) * size };
  });
  let x = s - glyphs.reduce((t, g) => t + g.wide, 0) / 2;
  for (const g of glyphs) {
    const pts = g.tris.map(([u, v]) => at(f, x + u * size, z + v * size, d));
    for (let i = 0; i < pts.length; i += 3) m.tri(pts[i], pts[i + 1], pts[i + 2], c);
    x += g.wide;
  }
}

/** The middle line of an arcade: s runs along it, o across it to the left. */
export class Axis {
  a: Pt; u: Pt; length: number; h: number;
  constructor(a: Pt, b: Pt, width: number) {
    this.a = a;
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.u = [(b[0] - a[0]) / this.length, (b[1] - a[1]) / this.length];
    this.h = width / 2 - 0.2; // clear of the building walls, which are not quite straight
  }
  p(s: number, o: number): Pt { return [this.a[0] + this.u[0] * s - this.u[1] * o, this.a[1] + this.u[1] * s + this.u[0] * o]; }
  /** Side walls, facing in. */
  side(s0: number, s1: number, left: boolean, z: number, inset = 0): Frame & { w: number } {
    const o = this.h - inset;
    return left ? wall(this.p(s0, o), this.p(s1, o), z) : wall(this.p(s1, -o), this.p(s0, -o), z);
  }
  /** A slice straight across, facing along the arcade. */
  slice(s: number, z: number, back = false): Frame & { w: number } { return back ? wall(this.p(s, this.h), this.p(s, -this.h), z) : wall(this.p(s, -this.h), this.p(s, this.h), z); }
  /** Where the line o to the left of the axis crosses a wall: the length along the axis, and the place on the wall. */
  meet(f: Frame, o: number): [number, number] {
    const p = this.p(0, o), k = ((f.o[0] - p[0]) * f.n[0] + (f.o[1] - p[1]) * f.n[1]) / (this.u[0] * f.n[0] + this.u[1] * f.n[1]), q = this.p(k, o);
    return [k, (q[0] - f.o[0]) * f.t[0] + (q[1] - f.o[1]) * f.t[1]];
  }
}

/** An empty group standing on a wall: x along it, y up, z out. For parts that move. */
export function place(f: Frame, s: number, z: number, d: number): Group {
  const p = at(f, s, z, d), g = new Group();
  g.applyMatrix4(new Matrix4().makeBasis(new Vector3(f.t[0], 0, -f.t[1]), new Vector3(0, 1, 0), new Vector3(f.n[0], 0, -f.n[1])).setPosition(p[0], p[2], -p[1]));
  return g;
}

/** Clock hands that tell the real time, for a dial of radius r centred at height z. */
export function clockHands(f: Frame, z: number, d: number, r: number) {
  const group = place(f, 0, z, d), black = new MeshBasicMaterial({ color: "#4a4036" });
  const hand = (l: number, w: number) => new Mesh(new PlaneGeometry(w * r, l * r).translate(0, l * r * 0.42, 0), black);
  const hour = hand(0.52, 0.1), minute = hand(0.82, 0.07);
  minute.position.z = 0.01;
  group.add(hour, minute);
  return {
    group,
    set(now: Date) {
      const t = now.getMinutes() / 60;
      minute.rotation.z = -t * 2 * Math.PI;
      hour.rotation.z = -(((now.getHours() % 12) + t) / 12) * 2 * Math.PI;
    },
  };
}

/** A thin square bar between two points, r from its middle to each side. */
export function beam(m: Sheet, a: number[], b: number[], r: number, c4: Color) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[1]) || 1;
  const i = [(-d[1] / flat) * r, (d[0] / flat) * r, 0], j = [(-d[2] * d[0]) / (l * flat) * r, (-d[2] * d[1]) / (l * flat) * r, (flat / l) * r];
  if (Math.hypot(d[0], d[1]) < 1e-6) { i[0] = r; i[1] = 0; j[0] = 0; j[1] = Math.sign(d[2]) * r; j[2] = 0; } // upright: any pair of sides will do
  const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [i[0] * p + j[0] * q, i[1] * p + j[1] * q, i[2] * p + j[2] * q]);
  c.forEach((e, k) => { const g = c[(k + 1) % 4], add = (p: number[], q: number[]) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; m.tri(add(a, e), add(b, g), add(b, e), c4); m.tri(add(a, e), add(a, g), add(b, g), c4); });
}

/** A line on the plan, measured by length. Anything set out along it bends round its corners. Outside is on the right. */
export class Path {
  pts: Pt[]; length: number;
  private sum: number[] = [0];
  constructor(pts: Pt[], closed = false) {
    this.pts = closed ? [...pts, pts[0]] : pts;
    for (let i = 1; i < this.pts.length; i++) this.sum.push(this.sum[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.length = this.sum.at(-1)!;
  }
  /** The point at length s, moved d outwards. */
  at(s: number, d = 0): Pt {
    const t = Math.max(0, Math.min(this.length, s));
    let i = 1;
    while (i < this.sum.length - 1 && this.sum[i] < t) i++;
    const [a, b] = [this.pts[i - 1], this.pts[i]], l = this.sum[i] - this.sum[i - 1] || 1, k = (t - this.sum[i - 1]) / l;
    return [a[0] + (b[0] - a[0]) * k + ((b[1] - a[1]) / l) * d, a[1] + (b[1] - a[1]) * k - ((b[0] - a[0]) / l) * d];
  }
  /** The lengths at which the line bends, between two others. */
  bends(s0: number, s1: number) { return this.sum.filter((s) => s > s0 + 1e-6 && s < s1 - 1e-6); }
  /** The flat piece of wall between two lengths. */
  wall(s0: number, s1: number, z: number, d = 0) { return wall(this.at(s0, d), this.at(s1, d), z); }
  /** The whole line, moved out by d, with a point every so often. */
  offset(d: number, step = 2): Pt[] { const n = Math.max(2, Math.ceil(this.length / step)); return Array.from({ length: n + 1 }, (_, i) => this.at((i / n) * this.length, d)); }
}
