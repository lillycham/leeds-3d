import { Color, Group, LineSegments, Mesh } from "three";
import { card, glass, ink, paper } from "../paper.ts";
import type { Height } from "./ground.ts";
import { distance } from "./line.ts";
import { Sheet, split } from "./mesh.ts";
import { inRing } from "../move/walls.ts";
import type { Building, City, Fold, Poly, Pt } from "./types.ts";

/** Headroom where a yard passes under a building, measured from the highest ground in the yard. */
const HEADROOM = 2.9;
/** Walls start a little below ground, so a slope never shows a gap. */
const SUNK = 1;

export type WallsInfo = ReturnType<typeof walls>;

export function buildings(city: City, height: Height, known?: Map<Building, WallsInfo>): Group {
  const s = new Sheet();
  for (const b of city.buildings) build(s, b, height, known?.get(b));
  const mesh = new Mesh(s.mesh(), paper);
  mesh.castShadow = mesh.receiveShadow = true;
  return new Group().add(mesh, new LineSegments(s.edges(), ink));
}

/** The level at a point of a stepped roof, above the building's base. */
const level = (b: Building, p: Pt) => (b.roof.kind === "stepped" ? b.roof.layers.findLast((l) => l.polys.some((q) => inside(p, q)))?.h : undefined) ?? b.h;
const inside = (p: Pt, [o, ...holes]: Poly) => inRing(...p, o) && !holes.some((h) => inRing(...p, h));

/** Wall tops and inner walls, in the form that `Fold` has them. */
function edges(b: Building): Pick<Fold, "rim" | "steps"> {
  if (b.roof.kind === "folded") return b.roof;
  const rim: number[] = [], steps: number[] = [], own = b.polys.flat(), upper = b.roof.kind === "stepped" ? b.roof.layers.flatMap((l) => l.polys.flat()) : [], corners = [...own, ...upper].flat();
  // Goes along a ring in the pieces between corners of any other, and gives the heights just inside and just outside.
  const along = (r: Pt[], each: (a: Pt, b: Pt, z: number, beyond: number | undefined) => void) => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    if (l < 0.01) return;
    const stops = corners.map((c) => ({ c, t: ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / l, d: Math.abs((c[0] - p[0]) * dy - (c[1] - p[1]) * dx) / l }))
      .filter((k) => k.d < 0.03 && k.t > 0.05 && k.t < l - 0.05).sort((m, n) => m.t - n.t).map((k): Pt => [p[0] + (dx * k.t) / l, p[1] + (dy * k.t) / l]);
    const row = [p, ...stops, q];
    for (let k = 1; k < row.length; k++) {
      const [m, n] = [row[k - 1], row[k]], x = (m[0] + n[0]) / 2, y = (m[1] + n[1]) / 2, ex = (-dy / l) * 0.05, ey = (dx / l) * 0.05, out: Pt = [x - ex, y - ey];
      if (Math.hypot(n[0] - m[0], n[1] - m[1]) > 0.01) each(m, n, level(b, [x + ex, y + ey]), b.polys.some((o) => inside(out, o)) ? level(b, out) : undefined);
    }
  });
  for (const r of own) along(r, (p, q, z) => rim.push(...p, z, ...q, z));
  if (b.roof.kind === "stepped") for (const l of b.roof.layers) for (const r of l.polys.flat())
    along(r, (p, q, z, beyond) => { if (z === l.h && beyond !== undefined && beyond < z) steps.push(...p, beyond, z, ...q, beyond, z); });
  return { rim, steps };
}

/** Where a building's walls start and stop. */
export function walls(b: Building, height: Height) {
  const base = Math.min(...b.polys.flatMap((p) => p[0]).map(([x, y]) => height(x, y))), r = b.roof, { rim, steps } = edges(b);
  let from = base - SUNK;
  if (b.low) {
    // Corners the cut added are the mouths of the yard.
    const old = new Set(b.polys.flat(2).map(String));
    const mouths = b.low.flat(2).filter((p) => !old.has(String(p)));
    const tops = rim.filter((_, i) => i % 3 === 2).sort((p, q) => p - q);
    from = Math.min(base + tops[tops.length >> 1] - 0.5, Math.max(...mouths.map(([x, y]) => height(x, y)), base) + HEADROOM);
  }
  // Over a yard the roof must clear the ceiling, or its low parts would hang through it.
  const least = b.low ? from - base + 0.2 : -Infinity;
  /** The top of the wall at a point on the outline. Where two heights meet, the lower. */
  const top = ([x, y]: Pt) => {
    if (r.kind === "pitched") return base + r.ridge - ((r.ridge - b.h) / r.half) * Math.abs(-Math.sin(r.a) * (x - r.at[0]) + Math.cos(r.a) * (y - r.at[1]));
    let near = Infinity, z = b.h;
    for (let i = 0; i < rim.length; i += 6) {
      const x0 = rim[i], y0 = rim[i + 1], dx = rim[i + 3] - x0, dy = rim[i + 4] - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - x0 - t * dx, y - y0 - t * dy), h = rim[i + 2] + (rim[i + 5] - rim[i + 2]) * t;
      if (d < near - 0.02 || (d < near + 0.02 && h < z)) { near = Math.min(d, near); z = h; }
    }
    return base + Math.max(z, least);
  };
  return { base, from, least, top, rim, steps };
}

function build(s: Sheet, b: Building, height: Height, precomputed?: WallsInfo) {
  const look = card(b), wall = new Color(look.wall), roof = new Color(look.roof);
  const { base, from, least, top, rim, steps } = precomputed ?? walls(b, height), r = b.roof;
  if (b.low) {
    for (const p of b.low) s.walls(p, base - SUNK, from, wall);
    for (const p of b.polys) s.cap(p, from, wall, true);
  }
  const foot = b.low ? 1 : 0.86;

  if (r.kind === "pitched") {
    const n: Pt = [-Math.sin(r.a), Math.cos(r.a)], c = r.at[0] * n[0] + r.at[1] * n[1];
    const slope = (r.ridge - b.h) / r.half;
    const z = ([x, y]: Pt) => base + r.ridge - slope * Math.abs(x * n[0] + y * n[1] - c);
    for (const p of b.polys) for (const half of split(p, n, c)) { s.walls(half, from, z, wall, foot); s.cap(half, z, roof); }
    return;
  }
  const up = (z: number) => base + Math.max(z, least);
  if (r.kind === "folded") for (let i = 0; i < r.tris.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [r.tris[i + k], r.tris[i + k + 1], up(r.tris[i + k + 2])]);
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) s.tri(a, b, c, roof);
    else s.tri(a, c, b, roof);
  } else {
    for (const p of b.polys) s.cap(p, up(b.h), roof);
    if (r.kind === "stepped") for (const l of r.layers) for (const p of l.polys) s.cap(p, up(l.h), roof);
  }
  for (let i = 0; i < rim.length; i += 6) panel(s, rim.slice(i, i + 2), rim.slice(i + 3, i + 5), [from, from], [up(rim[i + 2]), up(rim[i + 5])], wall, foot);
  for (const p of b.polys) s.corners(p, from, top);

  // The walls between two pieces of roof, with ink where one of them turns or stops.
  const ends = new Map<string, { p: number[]; z: number[]; way: number }[]>();
  for (let i = 0; i < steps.length; i += 8) {
    const [x0, y0, f0, t0, x1, y1, f1, t1] = steps.slice(i, i + 8), way = Math.atan2(y1 - y0, x1 - x0);
    panel(s, [x0, y0], [x1, y1], [up(f0), up(f1)], [up(t0), up(t1)], wall, 0.92);
    for (const e of [{ p: [x0, y0], z: [up(f0), up(t0)], way }, { p: [x1, y1], z: [up(f1), up(t1)], way }]) { const k = e.p.map((v) => v.toFixed(1)).join(), l = ends.get(k); if (l) l.push(e); else ends.set(k, [e]); }
  }
  for (const l of ends.values()) if (l.length < 2 || l.some((e) => Math.abs(Math.sin(e.way - l[0].way)) > 0.35))
    for (const { p, z } of l) if (z[1] - z[0] > 0.05) s.line([...p, z[0]], [...p, z[1]]);
}

/** An upright piece of card with a line along its top. It faces right of the way from p to q. */
function panel(s: Sheet, p: number[], q: number[], foot: number[], top: number[], col: Color, shade: number) {
  const a = [...p, foot[0]], b = [...q, foot[1]], c = [...q, top[1]], d = [...p, top[0]];
  if (top[1] - foot[1] > 0.005) s.tri(a, b, c, col, [shade, shade, 1]);
  if (top[0] - foot[0] > 0.005) s.tri(a, c, d, col, [shade, 1, 1]);
  s.line(d, c);
}

/** Glass over the arcades: two shallow slopes on ribs. */
export function arcades(city: City, height: Height): Group {
  const s = new Sheet(), col = new Color("#fff");
  for (const { line, w, h } of city.arcades) {
    // Where two meet, the wider roof runs through and the narrower one stops at its edge.
    const wider = city.arcades.filter((o) => o.w > w);
    const side = line.map((p, i): Pt => {
      const prev = i > 0 ? line[i - 1] : undefined, next = i + 1 < line.length ? line[i + 1] : undefined;
      const n0 = prev ? (() => { const l = Math.hypot(p[0] - prev[0], p[1] - prev[1]) || 1; return [-(p[1] - prev[1]) / l, (p[0] - prev[0]) / l] as Pt; })() : undefined;
      const n1 = next ? (() => { const l = Math.hypot(next[0] - p[0], next[1] - p[1]) || 1; return [-(next[1] - p[1]) / l, (next[0] - p[0]) / l] as Pt; })() : undefined;
      if (!n0) return n1 ?? [0, 1];
      if (!n1) return n0;
      const mx = n0[0] + n1[0], my = n0[1] + n1[1], d = Math.max(0.55, (mx * n0[0] + my * n0[1]) / (Math.hypot(mx, my) || 1));
      const ml = Math.hypot(mx, my) || 1;
      return [mx / ml / d, my / ml / d];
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
