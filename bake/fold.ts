// A roof as folded paper: as few flat facets as will stay within TOLERANCE of the lidar.
import Delatin from "delatin";
import { ShapeUtils, Vector2 } from "three";
import type { Fold } from "../src/city/types.ts";
import { box, inPoly, meet, type Poly, type Pt } from "./geom.ts";
import { wallDistance, type Sample } from "./heights.ts";

const TOLERANCE = 0.9;
const cm = (x: number) => Math.round(x * 100) / 100;

export function fold(polys: Poly[], samples: Sample[]): { fold: Fold; at: (p: Pt) => number } {
  // Work on a one-metre grid turned to line up with the walls, so creases do too.
  const { a } = box(polys.flatMap((p) => p[0]));
  const c = Math.cos(a), s = Math.sin(a);
  const turn = ([x, y]: Pt): Pt => [x * c + y * s, -x * s + y * c];
  const back = ([u, v]: Pt): Pt => [u * c - v * s, u * s + v * c];
  const uv = polys.flatMap((p) => p[0]).map(turn);
  const u0 = Math.floor(Math.min(...uv.map((p) => p[0]))) - 1, v0 = Math.floor(Math.min(...uv.map((p) => p[1]))) - 1;
  const w = Math.ceil(Math.max(...uv.map((p) => p[0]))) - u0 + 2, h = Math.ceil(Math.max(...uv.map((p) => p[1]))) - v0 + 2;

  const near: number[][] = Array.from({ length: w * h }, () => []);
  for (const q of samples) {
    const [u, v] = turn(q.at);
    const i = Math.round(u - u0), j = Math.round(v - v0);
    // Median of the readings around each node: removes vents, aerials and railings.
    for (let y = Math.max(0, j - 1); y <= Math.min(h - 1, j + 1); y++)
      for (let x = Math.max(0, i - 1); x <= Math.min(w - 1, i + 1); x++) near[y * w + x].push(q.h);
  }
  const z = Float64Array.from(near, (n) => (n.length ? n.sort((p, q) => p - q)[n.length >> 1] : NaN));
  // Carry the edge heights outwards, so the facets run straight past the walls and are cut there.
  for (let gaps = true, guard = 0; gaps && guard < w + h; guard++) {
    gaps = false;
    const was = z.slice();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (!Number.isNaN(was[j * w + i])) continue;
      const around = [[-1, 0], [1, 0], [0, -1], [0, 1]]
        .map(([p, q]) => (i + p >= 0 && i + p < w && j + q >= 0 && j + q < h ? was[(j + q) * w + i + p] : NaN))
        .filter((x) => !Number.isNaN(x));
      if (around.length) z[j * w + i] = around.reduce((p, q) => p + q) / around.length;
      else gaps = true;
    }
  }

  const tin = new Delatin(z, w, h);
  tin.run(TOLERANCE);
  const node = (k: number): [number, number, number] => {
    const x = tin.coords[2 * k], y = tin.coords[2 * k + 1];
    return [...back([x + u0, y + v0]), z[y * w + x]];
  };

  const out: Fold = { tris: [], rim: [] };
  const planes: { tri: Pt[]; at: (p: Pt) => number }[] = [];
  for (let t = 0; t < tin.triangles.length; t += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => node(tin.triangles[t + k]));
    const det = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (Math.abs(det) < 1e-9) continue;
    const at = ([x, y]: Pt) => {
      const m = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / det;
      const n = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / det;
      return p[2] + m * (q[2] - p[2]) + n * (r[2] - p[2]);
    };
    const tri: Pt[] = [[p[0], p[1]], [q[0], q[1]], [r[0], r[1]]];
    planes.push({ tri, at });
    for (const piece of meet([[tri]], polys)) {
      const pts = piece.flat();
      const [o, ...hs] = piece.map((ring) => ring.map(([x, y]) => new Vector2(x, y)));
      for (const f of ShapeUtils.triangulateShape(o, hs)) for (const k of f) out.tris.push(cm(pts[k][0]), cm(pts[k][1]), cm(at(pts[k])));
      // Edges of the piece that lie on the footprint carry the walls.
      for (const ring of piece) ring.forEach((e, i) => {
        const f = ring[(i + 1) % ring.length], m: Pt = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2];
        if ([e, f, m].some((x) => wallDistance(x, polys) > 0.01)) return;
        const l = Math.hypot(f[0] - e[0], f[1] - e[1]);
        if (l < 0.02) return;
        // The building goes on the left, so the wall faces out.
        const inside = polys.some((x) => inPoly([m[0] - ((f[1] - e[1]) / l) * 0.03, m[1] + ((f[0] - e[0]) / l) * 0.03], x));
        const [g, k] = inside ? [e, f] : [f, e];
        out.rim.push(cm(g[0]), cm(g[1]), cm(at(g)), cm(k[0]), cm(k[1]), cm(at(k)));
      });
    }
  }
  const at = (p: Pt) => (planes.find((x) => inPoly(p, [x.tri])) ?? planes[0]).at(p);
  return { fold: out, at };
}
