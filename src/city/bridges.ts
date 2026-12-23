// Roads and paths in the air. The map gives the line, the lidar the height. The slab and the parapets are plain card.
import { Color, Group, LineSegments, Mesh } from "three";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { ink, paper } from "../paper.ts";
import type { Height } from "./ground.ts";
import { Sheet } from "./mesh.ts";
import type { Bridge, City, Pt } from "./types.ts";

const col = { road: new Color("#ddd5c3"), path: new Color("#f1ead7"), side: new Color("#d8ccb2"), under: new Color("#bdb29c") };
const THICK = 0.9, RAIL = 1.1, HEAD = 2.8;

/** The slabs, and what a walker needs to go over them. */
export function bridges(city: City, height: Height): { group: Group; floors: Floor[]; rails: Cut[] } {
  const m = new Sheet(), floors: Floor[] = [], rails: Cut[] = [];
  city.bridges.forEach((b, i) => one(m, b, 0.04 + (i % 7) * 0.006, height, floors, rails)); // where two overlap, one is on top
  const mesh = new Mesh(m.mesh(), paper);
  mesh.castShadow = mesh.receiveShadow = true;
  return { group: new Group().add(mesh, new LineSegments(m.edges(), ink)), floors, rails };
}

function one(m: Sheet, { line, w, kind }: Bridge, lift: number, height: Height, floors: Floor[], rails: Cut[]) {
  const top = /footway|path|steps|cycleway/.test(kind) ? col.path : col.road;
  // The two edges, mitred at the bends. A little above the ground at the ends, so that the road does not fight with the map.
  const side = (sg: number) => line.map(([x, y], i): Pt => {
    const prev = i > 0 ? line[i - 1] : undefined, next = i + 1 < line.length ? line[i + 1] : undefined;
    const n0 = prev ? (() => { const l = Math.hypot(x - prev[0], y - prev[1]) || 1; return [-(y - prev[1]) / l, (x - prev[0]) / l] as Pt; })() : undefined;
    const n1 = next ? (() => { const l = Math.hypot(next[0] - x, next[1] - y) || 1; return [-(next[1] - y) / l, (next[0] - x) / l] as Pt; })() : undefined;
    let nx: number, ny: number;
    if (!n0) [nx, ny] = n1 ?? [0, 1];
    else if (!n1) [nx, ny] = n0;
    else {
      const mx = n0[0] + n1[0], my = n0[1] + n1[1], ml = Math.hypot(mx, my) || 1;
      const d = Math.max(0.55, (mx * n0[0] + my * n0[1]) / ml);
      nx = mx / ml / d; ny = my / ml / d;
    }
    return [x + nx * sg * w / 2, y + ny * sg * w / 2];
  });
  const L = side(1), R = side(-1), z = line.map((p) => p[2] + lift);
  // Where nobody could stand under it, it is a solid ramp down to the ground.
  const foot = (p: Pt) => height(...p), solid = line.map((_, i) => i > 0 && [i - 1, i].some((k) => z[k] - THICK - Math.max(foot(L[k]), foot(R[k])) < HEAD));
  for (let i = 1; i < line.length; i++) {
    const [a, b, c, d] = [[...R[i - 1], z[i - 1]], [...R[i], z[i]], [...L[i], z[i]], [...L[i - 1], z[i - 1]]], low = (p: number[]) => [p[0], p[1], solid[i] ? Math.min(p[2] - THICK, foot([p[0], p[1]]) - 1) : p[2] - THICK];
    m.tri(a, b, c, top); m.tri(a, c, d, top);
    if (!solid[i]) { m.tri(low(a), low(c), low(b), col.under); m.tri(low(a), low(d), low(c), col.under); }
    // The end wall of a ramp, seen from under the open part.
    for (const [on, p, q] of [[solid[i] && i + 1 < line.length && !solid[i + 1], b, c], [solid[i] && i > 1 && !solid[i - 1], d, a]] as const) if (on) {
      m.tri(low(p), low(q), q, col.side); m.tri(low(p), q, p, col.side);
      rails.push([[p[0], p[1]], [q[0], q[1]], (foot([p[0], p[1]]) + foot([q[0], q[1]])) / 2]);
    }
    for (const [p, q] of [[a, b], [c, d]]) {
      const up = (r: number[]) => [r[0], r[1], r[2] + RAIL], P = low(p), Q = low(q);
      m.tri(P, Q, up(q), col.side); m.tri(P, up(q), up(p), col.side); // outside
      m.tri(p, up(q), q, col.side); m.tri(p, up(p), up(q), col.side); // inside
      m.line(up(p), up(q)); m.line(P, Q);
      rails.push(solid[i] ? [[p[0], p[1]], [q[0], q[1]]] : [[p[0], p[1]], [q[0], q[1]], (p[2] + q[2]) / 2]);
    }
    const [x0, y0] = line[i - 1], [x1, y1] = line[i], dx = x1 - x0, dy = y1 - y0, ll = dx * dx + dy * dy || 1, z0 = z[i - 1], z1 = z[i];
    floors.push({ poly: [[R[i - 1], R[i], L[i], L[i - 1]]], apart: !solid[i], z: (x, y) => z0 + (z1 - z0) * Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / ll)) });
  }
}
