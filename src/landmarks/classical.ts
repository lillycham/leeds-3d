// Classical parts that the civic buildings share: the Corinthian order, sash windows, balustrades, urns, steps, statues and the owls of Leeds.
import type { Color } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { arch, at, block, clip, disc, drum, face, type Frame, glaze, oblong, outline, type P2, turned, wall } from "./kit.ts";

export type Wall = Frame & { w: number };
export type Sheets = { card: Sheet; ink: Sheet; fine: Sheet };
export const sheets = (): Sheets => ({ card: new Sheet(), ink: new Sheet(), fine: new Sheet() });
/** Takes buildings off the map, by their number in OpenStreetMap, for a model that stands in for them. */
export const take = (city: City, ...ids: number[]) => { city.buildings = city.buildings.filter((b) => !ids.includes(b.id)); };
export type Panes = { trim: Color; pane: Color; sash: Color };

/** What stops a walker at a column: a square round it. */
export const post = ([x, y]: Pt, r: number): Poly => [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]];
/** The place on the map of a point on a wall. */
export const spot = (f: Frame, s: number, d = 0) => at(f, s, 0, d).slice(0, 2) as Pt;
/** A plan with its own axes: u to the right along the front, v away from it. */
export const plan = ([x, y]: Pt, turn: number) => { const c = Math.cos(turn), s = Math.sin(turn); return (u: number, v: number): Pt => [x + c * u - s * v, y + s * u + c * v]; };
/** An upright oblong on a wall, from depth d0 to d1, closed behind. */
export const box = (m: Sheet, f: Frame, s0: number, z0: number, s1: number, z1: number, d0: number, d1: number, c: Color) => block(m, f, oblong(s0, z0, s1, z1), d0, d1, c, true);
export const line = (m: Sheet, f: Frame, s0: number, z0: number, s1: number, z1: number, d: number) => m.line(at(f, s0, z0, d), at(f, s1, z1, d));

/** A Corinthian column: square plinth, moulded base, tapering shaft, two rows of leaves and an abacus. Heights are above z. */
export function column(m: Sheets, p: Pt, z: number, z0: number, z1: number, r: number, c: { stone: Color; trim: Color }, turn = 0, n = 10) {
  const h = r * 2.3, top = z1 - h, square = (k: number, a: number, b: number) => turned(m.card, p, z, [[k * r * Math.SQRT2, a], [k * r * Math.SQRT2, b]], c.trim, 4, m.ink, [0, 1], false, turn + Math.PI / 4);
  square(1.35, z0, z0 + r * 0.4);
  turned(m.card, p, z, [[r * 1.32, z0 + r * 0.4], [r * 1.36, z0 + r * 0.6], [r * 1.12, z0 + r * 0.75], [r * 1.2, z0 + r * 0.95], [r, z0 + r * 1.05]], c.trim, n);
  turned(m.card, p, z, [[r, z0 + r * 1.05], [r * 0.99, z0 + (top - z0) * 0.4], [r * 0.86, top]], c.stone, n);
  turned(m.card, p, z, [[r * 0.95, top - r * 0.08], [r * 0.95, top], [r * 0.88, top], [r * 1.12, top + h * 0.34], [r * 0.96, top + h * 0.38], [r * 1.24, top + h * 0.66], [r * 1.06, top + h * 0.7], [r * 1.42, top + h * 0.88]], c.trim, 8, m.fine, [3, 5, 7], true, turn + Math.PI / 8);
  square(1.3, z1 - h * 0.13, z1);
}

/** A flat pilaster of the same order, with drawn flutes. */
export function pilaster(m: Sheets, f: Frame, s: number, z0: number, z1: number, half: number, out: number, c: { stone: Color; trim: Color }, flutes = 5) {
  const h = half * 2.3, top = z1 - h, add = (k: number, a: number, b: number, d: number, col = c.trim) => block(m.card, f, oblong(s - k * half, a, s + k * half, b), 0, d, col);
  add(1.18, z0, z0 + 0.3, out + 0.12); add(1.08, z0 + 0.3, z0 + 0.5, out + 0.06);
  add(1, z0 + 0.5, top, out, c.stone);
  add(1.04, top, top + h * 0.34, out + 0.07); add(1.14, top + h * 0.34, top + h * 0.66, out + 0.13); add(1.24, top + h * 0.66, top + h * 0.87, out + 0.2); add(1.34, top + h * 0.87, z1, out + 0.24);
  for (const e of [-half, half]) line(m.ink, f, s + e, z0 + 0.5, s + e, top, out + 0.004);
  for (let k = 0; k < flutes; k++) { const x = s + ((k + 0.5) / flutes - 0.5) * half * 1.7; line(m.fine, f, x, z0 + 0.75, x, top - 0.2, out + 0.006); }
  for (const [a, b, d] of [[0, 0.34, 0.075], [0.34, 0.66, 0.135], [0.66, 0.87, 0.205]]) for (let k = 0; k < 5; k++) { const x = s + ((k + 0.5) / 5 - 0.5) * 2 * half; line(m.fine, f, x, top + h * a, x, top + h * b, out + d); }
}

/** A sash window. Gives back the hole to cut for it. `up` and `across` count the panes. */
export function sash(m: Sheets, f: Frame, s: number, half: number, sill: number, top: number, c: Panes, round = false, across = 2, up = 3): P2[] {
  const spring = round ? top - half : 0, hole = round ? arch(s, half, sill, spring, 8) : oblong(s - half, sill, s + half, top), high = spring || top;
  glaze(m, f, hole, half, spring, Array.from({ length: across - 1 }, (_, k) => s + ((k + 1) / across - 0.5) * 2 * half), Array.from({ length: up - (round ? 0 : 1) }, (_, k) => sill + ((k + 1) / up) * (high - sill) - (round && k === up - 1 ? 0.02 : 0)), c, s);
  return hole;
}

/** The moulded ring of an arch, with a keystone if wanted. */
export function hood(m: Sheets, f: Frame, s: number, r: number, spring: number, wide: number, out: number, c: Color, key = 0, n = 6) {
  const q = (x: number): P2[] => Array.from({ length: n + 1 }, (_, k) => [s + x * Math.cos((k / n) * Math.PI), spring + x * Math.sin((k / n) * Math.PI)]);
  block(m.card, f, [...q(r + wide), ...q(r + 0.02).reverse()], 0, out, c);
  outline(m.ink, f, q(r + wide), out + 0.005, false);
  if (key) { const v: P2[] = [[s - key * 0.7, spring + r - 0.05], [s + key * 0.7, spring + r - 0.05], [s + key, spring + r + wide + 0.18], [s - key, spring + r + wide + 0.18]]; block(m.card, f, v, 0, out + 0.12, c); outline(m.ink, f, v, out + 0.125); }
}

/** Courses of stone as drawn lines, which stop at the openings. `joints` is the length of a stone; 0 leaves the upright joints out. */
export function courses(m: Sheet, f: Frame, s0: number, s1: number, z0: number, z1: number, step: number, holes: P2[][] = [], joints = 0, d = 0.006) {
  const boxes = holes.map((h) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[1]))]);
  for (let z = z0, row = 0; z < z1 - 0.02; z += step, row++) {
    let x = s0;
    for (const [a, b] of [...boxes.filter((b) => b[2] < z && b[3] > z).sort((p, q) => p[0] - q[0]), [s1, s1]]) { if (Math.min(a, s1) > x) line(m, f, x, z, Math.min(a, s1), z, d); x = Math.max(x, b); }
    if (joints) for (let s = s0 + (row % 2 ? joints : joints / 2); s < s1; s += joints) if (!boxes.some((b) => s > b[0] && s < b[1] && z + step > b[2] && z < b[3])) line(m, f, s, z, s, Math.min(z1, z + step), d);
  }
}

/** A balustrade between solid blocks. Its front stands at depth 0. Gives back the middle of each block, for what stands on it. */
export function balustrade(m: Sheets, f: Frame, s0: number, s1: number, z: number, h: number, every: number, c: Color, thick = 0.45, ends = true): number[] {
  const n = Math.max(1, Math.round((s1 - s0) / every)), stops = Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n), half = 0.38;
  box(m.card, f, s0, z, s1, z + h * 0.16, -thick, 0, c);
  box(m.card, f, s0, z + h * 0.84, s1, z + h, -thick, 0, c);
  for (const [y, d] of [[z + h * 0.16, 0.004], [z + h * 0.84, 0.004], [z + h, 0.004], [z + h, -thick]]) line(m.ink, f, s0, y, s1, y, d);
  stops.forEach((s, i) => {
    if (ends || (i && i < n)) box(m.card, f, Math.max(s0, s - half), z + 0.002, Math.min(s1, s + half), z + h + 0.06, -thick - 0.05, 0.05, c);
    if (i === n) return;
    const a = s + half, b = stops[i + 1] - half, k = Math.max(1, Math.round((b - a) / 0.55));
    for (let j = 0; j < k; j++) { const p = spot(f, a + ((j + 0.5) / k) * (b - a), -thick / 2); turned(m.card, p, f.z + (f.k ?? 0) * s, [[0.14, z + h * 0.16], [0.07, z + h * 0.84]], c, 4); }
  });
  return stops;
}

export const URN: [number, number][] = [[0.28, 0], [0.1, 0.24], [0.1, 0.42], [0.33, 0.78], [0.14, 1.04], [0.2, 1.22], [0.02, 1.65]];
export const urn = (m: Sheets, p: Pt, z: number, k: number, c: Color, n = 6) => turned(m.card, p, z, URN.map(([r, h]) => [r * k, h * k]), c, n, m.fine, [0, 3]);

/**
 * Steps up a front. Their top edge lies at depth `back`, and they come forward from there. The lowest starts at z0.
 * `cheeks` closes the ends, for steps with nothing beside them.
 */
export function steps(m: Sheets, f: Frame, s0: number, s1: number, z0: number, z1: number, n: number, tread: number, back: number, c: Color, floors: Floor[], cheeks = false) {
  const h = (z1 - z0) / n;
  for (let k = 0; k < n; k++) {
    const z = z0 + (k + 1) * h, d = back + (n - k) * tread, e = k === n - 1 ? back : d - tread;
    face(m.card, f, oblong(s0, z - h - (k ? 0 : 1), s1, z), [], d, c);
    m.card.cap([[spot(f, s0, e), spot(f, s0, d), spot(f, s1, d), spot(f, s1, e)]], f.z + z, c);
    line(m.ink, f, s0, z, s1, z, d);
    if (cheeks) for (const s of [s0, s1]) { const g = s === s0 ? wall(spot(f, s, back), spot(f, s, d), f.z) : wall(spot(f, s, d), spot(f, s, back), f.z); face(m.card, g, oblong(-g.w / 2, z - h - (k ? 0 : 1), g.w / 2, z), [], 0, c); }
    floors.push({ poly: [[spot(f, s0, back), spot(f, s0, d), spot(f, s1, d), spot(f, s1, back)]], z: f.z + z });
  }
}

/** A round body of changing size along a level line: [along, up, half its width, half its height]. */
export function loft(m: Sheet, [x, y]: Pt, turn: number, z: number, parts: [number, number, number, number][], c: Color, side = 0, n = 8) {
  const co = Math.cos(turn), si = Math.sin(turn);
  const rings = parts.map(([a, up, w, h]) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, e = side + w * Math.cos(t); return [x + co * a + si * e, y + si * a - co * e, z + up + h * Math.sin(t)]; }));
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, [a, b, d, e] = [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]]; m.tri(a, e, d, c); m.tri(a, d, b, c); }
  for (let i = 1; i + 1 < n; i++) { const [p, q] = [rings[0], rings.at(-1)!]; m.tri(p[0], p[i], p[i + 1], c); m.tri(q[0], q[i + 1], q[i], c); }
}

/** An owl that looks along `turn`, h high to the top of its ears. */
export function owl(m: Sheets, [x, y]: Pt, turn: number, z: number, h: number, c: { gold: Color; dark: Color }) {
  const k = h / 1.85, f: Frame = { o: [x, y], t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z };
  turned(m.card, [x, y], z, ([[0.22, 0], [0.26, 0.12], [0.36, 0.4], [0.4, 0.75], [0.35, 1.05], [0.25, 1.2], [0.32, 1.32], [0.34, 1.5], [0.27, 1.68], [0.02, 1.74]] as [number, number][]).map(([r, a]) => [r * k, a * k]), c.gold, 8, m.fine, [2, 4], true, turn + Math.PI / 8);
  for (const e of [-1, 1]) {
    turned(m.card, spot(f, e * 0.19 * k, 0.08 * k), z, [[0.09 * k, 1.58 * k], [0.01 * k, 1.85 * k]], c.gold, 4);
    block(m.card, f, disc(e * 0.13 * k, 1.47 * k, 0.12 * k, 10), 0.2 * k, 0.35 * k, c.gold);
    face(m.card, f, disc(e * 0.13 * k, 1.47 * k, 0.055 * k, 8), [], 0.36 * k, c.dark);
    outline(m.fine, f, disc(e * 0.13 * k, 1.47 * k, 0.12 * k, 10), 0.355 * k);
    drum(m.card, spot(f, e * 0.13 * k, 0.24 * k), z, z + 0.1 * k, 0.09 * k, 0.07 * k, c.gold, 6);
  }
  block(m.card, f, [[0, 1.3 * k], [0.05 * k, 1.42 * k], [-0.05 * k, 1.42 * k]], 0.25 * k, 0.42 * k, c.gold);
}

/** A plain figure or ornament from its outline alone, with its edges drawn close up. */
export const turnedOn = (m: Sheets, p: Pt, profile: [number, number][], c: Color, z = 0) => turned(m.card, p, z, profile, c, 7, m.fine, [1, 3], true);

/** A globe lamp on an iron post. */
export function globe(m: Sheets, p: Pt, z: number, h: number, c: { iron: Color; globe: Color }, r = 0.26) {
  turned(m.card, p, z, [[0.2, 0], [0.2, 0.15], [0.09, 0.4], [0.05, h - r * 2.2], [0.12, h - r * 1.9]], c.iron, 6);
  turned(m.card, p, z, [[0.1, h - r * 1.9], [r * 0.8, h - r * 1.5], [r, h - r * 0.9], [r * 0.75, h - r * 0.3], [r * 0.2, h]], c.globe, 8, m.fine, [2], true);
  turned(m.card, p, z, [[r * 0.3, h], [0.02, h + r * 0.6]], c.iron, 6);
}

/** Flagstones over sloping ground: a sheet that follows it in 2 m pieces, with the joints drawn. */
export function flags(m: Sheets, poly: Pt[], height: Height, c: Color, lines = 4, up = 0.1) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), S = 2, z = ([x, y]: Pt) => height(x, y) + up;
  for (let x = Math.floor(Math.min(...xs) / S) * S; x < Math.max(...xs); x += S) for (let y = Math.floor(Math.min(...ys) / S) * S; y < Math.max(...ys); y += S) {
    const q = clip(poly, x, y, x + S, y + S);
    if (q.length < 3) continue;
    m.card.cap([q], z, c);
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length], on = (k: 0 | 1) => Math.abs(a[k] - b[k]) < 1e-6 && Math.abs(a[k] / lines - Math.round(a[k] / lines)) < 1e-6;
      if ((on(0) && a[0] === x) || (on(1) && a[1] === y)) m.fine.line([...a, z(a) + 0.01], [...b, z(b) + 0.01]);
    });
  }
}

/** A roof of four slopes over a four-cornered plan. The ridge lies along the first side, `in0` and `in1` from the ends. */
export function hipped(m: Sheets, [a, b, c, d]: [Pt, Pt, Pt, Pt], z0: number, z1: number, in0: number, in1: number, col: Color, gable?: Color) {
  const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = mid(d, a), g = mid(b, c), l = Math.hypot(g[0] - e[0], g[1] - e[1]);
  const on = (t: number) => [e[0] + ((g[0] - e[0]) * t) / l, e[1] + ((g[1] - e[1]) * t) / l, z1], r0 = on(in0), r1 = on(l - in1), [A, B, C, D] = [a, b, c, d].map((p) => [...p, z0]);
  m.card.tri(A, B, r1, col); m.card.tri(A, r1, r0, col); m.card.tri(C, D, r0, col); m.card.tri(C, r0, r1, col);
  m.card.tri(D, A, r0, in0 ? col : gable ?? col); m.card.tri(B, C, r1, in1 ? col : gable ?? col);
  for (const [p, q] of [[r0, r1], [A, r0], [D, r0], [B, r1], [C, r1], [A, B], [C, D]]) m.ink.line(p, q);
}
