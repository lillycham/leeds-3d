import { Color, Group, LineSegments, Mesh } from "three";
import { card, glass, ink, paper } from "../paper.ts";
import type { Height } from "./ground.ts";
import { Sheet, split } from "./mesh.ts";
import type { Building, City, Pt } from "./types.ts";

/** Clear height of a yard passing under a building. */
const PASSAGE = 3.2;

export function buildings(city: City, height: Height): Group {
  const s = new Sheet();
  for (const b of city.buildings) build(s, b, height);
  const mesh = new Mesh(s.mesh(), paper);
  mesh.castShadow = mesh.receiveShadow = true;
  return new Group().add(mesh, new LineSegments(s.edges(), ink));
}

function build(s: Sheet, b: Building, height: Height) {
  const look = card(b), wall = new Color(look.wall), roof = new Color(look.roof);
  const base = Math.min(...b.polys.flatMap((p) => p[0]).map(([x, y]) => height(x, y)));
  let from = base;
  if (b.low) {
    from = base + PASSAGE;
    for (const p of b.low) s.walls(p, base, from, wall);
    for (const p of b.polys) s.cap(p, from, wall, true);
  }
  const top = base + b.h, r = b.roof;
  const foot = b.low ? 1 : undefined;

  if (r.kind === "pitched") {
    const n: Pt = [-Math.sin(r.a), Math.cos(r.a)], c = r.at[0] * n[0] + r.at[1] * n[1];
    const slope = (r.ridge - b.h) / r.half;
    const z = ([x, y]: Pt) => base + r.ridge - slope * Math.abs(x * n[0] + y * n[1] - c);
    for (const p of b.polys) for (const half of split(p, n, c)) { s.walls(half, from, z, wall, foot); s.cap(half, z, roof); }
    return;
  }
  for (const p of b.polys) { s.walls(p, from, top, wall, foot); s.cap(p, top, roof); }
  if (r.kind === "stepped") {
    let z = top;
    for (const l of r.layers) {
      for (const p of l.polys) { s.walls(p, z, base + l.h, wall, 0.92); s.cap(p, base + l.h, roof); }
      z = base + l.h;
    }
  }
}

/** Glass over the arcades: two shallow slopes on ribs. */
export function arcades(city: City, height: Height): Group {
  const s = new Sheet(), col = new Color("#fff");
  for (const { line, w, h } of city.arcades) {
    const side = line.map((p, i): Pt => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
    const row = (p: Pt, n: Pt) => {
      const z = height(...p) + h;
      return [[p[0] - (n[0] * w) / 2, p[1] - (n[1] * w) / 2, z], [...p, z + w * 0.28], [p[0] + (n[0] * w) / 2, p[1] + (n[1] * w) / 2, z]];
    };
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      const mix = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      let prev = row(a, side[i - 1]);
      for (let j = 1; j <= k; j++) {
        const next = row(mix(a, b, j / k), mix(side[i - 1], side[i], j / k));
        for (const e of [0, 1]) {
          s.tri(prev[e], next[e], next[e + 1], col);
          s.tri(prev[e], next[e + 1], prev[e + 1], col);
          s.line(next[e], next[e + 1]);
        }
        for (const e of [0, 1, 2]) s.line(prev[e], next[e]);
        prev = next;
      }
    }
  }
  return new Group().add(new Mesh(s.mesh(), glass), new LineSegments(s.edges(), ink));
}
