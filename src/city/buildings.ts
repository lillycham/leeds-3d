import { Color, Group, LineSegments, Mesh } from "three";
import { card, glass, ink, paper } from "../paper.ts";
import type { Height } from "./ground.ts";
import { distance } from "./line.ts";
import { Sheet, split } from "./mesh.ts";
import type { Building, City, Fold, Pt } from "./types.ts";

/** Headroom where a yard passes under a building, measured from the highest ground in the yard. */
const HEADROOM = 2.9;
/** Walls start a little below ground, so a slope never shows a gap. */
const SUNK = 1;

export function buildings(city: City, height: Height): Group {
  const s = new Sheet();
  for (const b of city.buildings) build(s, b, height);
  const mesh = new Mesh(s.mesh(), paper);
  mesh.castShadow = mesh.receiveShadow = true;
  return new Group().add(mesh, new LineSegments(s.edges(), ink));
}

/** Where a building's walls start and stop. */
export function walls(b: Building, height: Height) {
  const base = Math.min(...b.polys.flatMap((p) => p[0]).map(([x, y]) => height(x, y))), r = b.roof;
  let from = base - SUNK;
  if (b.low) {
    // Corners the cut added are the mouths of the yard.
    const old = new Set(b.polys.flat(2).map(String));
    const mouths = b.low.flat(2).filter((p) => !old.has(String(p)));
    from = Math.min(base + b.h - 0.5, Math.max(...mouths.map(([x, y]) => height(x, y)), base) + HEADROOM);
  }
  // Over a yard the roof must clear the ceiling, or its low folds would hang through it.
  const least = b.low ? from - base + 0.2 : -Infinity;
  /** The top of the wall at a point on the outline. */
  const top = ([x, y]: Pt) => {
    if (r.kind === "pitched") return base + r.ridge - ((r.ridge - b.h) / r.half) * Math.abs(-Math.sin(r.a) * (x - r.at[0]) + Math.cos(r.a) * (y - r.at[1]));
    if (r.kind !== "folded") return base + b.h;
    let near = Infinity, z = b.h;
    for (let i = 0, q = r.rim; i < q.length; i += 6) {
      const x0 = q[i], y0 = q[i + 1], dx = q[i + 3] - x0, dy = q[i + 4] - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - x0 - t * dx, y - y0 - t * dy), h = q[i + 2] + (q[i + 5] - q[i + 2]) * t;
      if (d < near - 0.02 || (d < near + 0.02 && h < z)) { near = Math.min(d, near); z = h; }
    }
    return base + Math.max(z, least);
  };
  return { base, from, least, top };
}

function build(s: Sheet, b: Building, height: Height) {
  const look = card(b), wall = new Color(look.wall), roof = new Color(look.roof);
  const { base, from, least, top: rim } = walls(b, height);
  if (b.low) {
    for (const p of b.low) s.walls(p, base - SUNK, from, wall);
    for (const p of b.polys) s.cap(p, from, wall, true);
  }
  const top = base + b.h, r = b.roof;
  const foot = b.low ? 1 : undefined;

  if (r.kind === "folded") {
    folded(s, r, base, from, wall, roof, least, foot);
    for (const p of b.polys) s.corners(p, from, rim);
    return;
  }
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

function folded(s: Sheet, r: Fold, base: number, from: number, wall: Color, roof: Color, least: number, foot = 0.86) {
  // Draw a crease where two facets meet at an angle. Flat joins stay plain card.
  const seen = new Map<string, { n: number[]; a: number[]; b: number[] }>();
  for (let i = 0; i < r.tris.length; i += 9) {
    const t = [0, 3, 6].map((k) => [r.tris[i + k], r.tris[i + k + 1], base + Math.max(r.tris[i + k + 2], least)]);
    const [a, b, c] = t;
    const u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-4) continue;
    n = n.map((x) => (n[2] < 0 ? -x : x) / l);
    if (u[0] * v[1] - u[1] * v[0] > 0) s.tri(a, b, c, roof);
    else s.tri(a, c, b, roof);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const key = [p.map((x) => x.toFixed(1)).join(), q.map((x) => x.toFixed(1)).join()].sort().join("|");
      const other = seen.get(key);
      if (!other) seen.set(key, { n, a: p, b: q });
      else if (other.n[0] * n[0] + other.n[1] * n[1] + other.n[2] * n[2] < 0.94) s.line(p, q);
    }
  }
  for (let i = 0; i < r.rim.length; i += 6) {
    const [x0, y0, z0, x1, y1, z1] = r.rim.slice(i, i + 6);
    const a = [x0, y0, from], b = [x1, y1, from], c = [x1, y1, base + Math.max(z1, least)], d = [x0, y0, base + Math.max(z0, least)];
    s.tri(a, b, c, wall, [foot, foot, 1]);
    s.tri(a, c, d, wall, [foot, 1, 1]);
    s.line(d, c);
  }
}

/** Glass over the arcades: two shallow slopes on ribs. */
export function arcades(city: City, height: Height): Group {
  const s = new Sheet(), col = new Color("#fff");
  for (const { line, w, h } of city.arcades) {
    // Where two meet, the wider roof runs through and the narrower one stops at its edge.
    const wider = city.arcades.filter((o) => o.w > w);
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
        const mid = mix(a, b, (j - 0.5) / k);
        if (wider.some((o) => distance(mid, o.line) < o.w / 2)) { prev = next; continue; }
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
