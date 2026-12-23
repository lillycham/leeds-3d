import pc from "polygon-clipping";

export type Pt = [number, number];
export type Ring = Pt[]; // open: the first point is not repeated
export type Poly = Ring[]; // outer ring, then holes

const close = (r: Ring): Ring => [...r, r[0]];
const open = (r: Ring): Ring => r.slice(0, -1);
const out = (m: pc.MultiPolygon): Poly[] => m.map((p) => p.map((r) => open(r as Ring)));
const into = (ps: Poly[]): pc.MultiPolygon => ps.map((p) => p.map(close));

export const union = (ps: Poly[]) => (ps.length ? out(pc.union(into(ps))) : []);

/** The union of many shapes, a few at a time. Points are rounded between rounds: points that almost meet make the clipper fail. */
export function gather(ps: Poly[], grid = 0.01): Poly[] {
  const snap = (p: Poly): Poly => p.map((r) => r.map(([x, y]): Pt => [Math.round(x / grid) * grid, Math.round(y / grid) * grid]).filter((q, i, l) => { const o = l[(i + 1) % l.length]; return q[0] !== o[0] || q[1] !== o[1]; })).filter((r) => r.length > 2);
  let sets = ps.map((p) => [snap(p)].filter((q) => q.length));
  while (sets.length > 1) {
    const next: Poly[][] = [];
    for (let i = 0; i < sets.length; i += 6) next.push(join(sets.slice(i, i + 6).flat()).map(snap).filter((q) => q.length));
    sets = next;
  }
  return sets[0] ?? [];

  function join(all: Poly[]): Poly[] {
    try { return union(all); } catch (e) {
      if (grid > 0.05) throw e;
      return gather(all, grid * 1.7); // a coarser grid moves the points that it failed on
    }
  }
}
export const minus = (a: Poly[], b: Poly[]) => (a.length && b.length ? out(pc.difference(into(a), into(b))) : a);
export const meet = (a: Poly[], b: Poly[]) => (a.length && b.length ? out(pc.intersection(into(a), into(b))) : []);

export const ringArea = (r: Ring) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};
export const area = (ps: Poly[]) =>
  ps.reduce((s, [o, ...hs]) => s + Math.abs(ringArea(o)) - hs.reduce((t, h) => t + Math.abs(ringArea(h)), 0), 0);

export const inRing = ([x, y]: Pt, r: Ring) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
export const inPoly = (p: Pt, [o, ...hs]: Poly) => inRing(p, o) && !hs.some((h) => inRing(p, h));

export const rect = (x0: number, y0: number, x1: number, y1: number): Poly => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]];

/** A line widened to w metres: a box for each segment, lengthened a little so corners close. */
export function widen(line: Pt[], w: number, ends = 0): Poly[] {
  const boxes: Poly[] = [];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 0.01) continue;
    const ux = (bx - ax) / l, uy = (by - ay) / l, h = w / 2;
    const s = i === 1 ? ends : h * 0.6, e = i === line.length - 1 ? ends : h * 0.6;
    const x0 = ax - ux * s, y0 = ay - uy * s, x1 = bx + ux * e, y1 = by + uy * e;
    boxes.push([[[x0 + uy * h, y0 - ux * h], [x1 + uy * h, y1 - ux * h], [x1 - uy * h, y1 + ux * h], [x0 - uy * h, y0 + ux * h]]]);
  }
  return union(boxes);
}

/** The outline of a set of round-ended strokes, as a pen would draw them. */
export function strokes(lines: { line: Pt[]; w: number }[]): Poly[] {
  const snap = (x: number) => Math.round(x * 100) / 100; // near-coincident points upset the clipper
  const parts: Poly[] = [];
  for (const { line, w } of lines)
    line.forEach((p, i) => {
      parts.push([Array.from({ length: 16 }, (_, k): Pt => [snap(p[0] + (w / 2) * Math.cos((k * Math.PI) / 8)), snap(p[1] + (w / 2) * Math.sin((k * Math.PI) / 8))])]);
      if (!i) return;
      const [ax, ay] = line[i - 1], l = Math.hypot(p[0] - ax, p[1] - ay);
      if (l < 0.05) return;
      const nx = (-(p[1] - ay) / l) * (w / 2), ny = ((p[0] - ax) / l) * (w / 2);
      parts.push([[[ax - nx, ay - ny], [p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny], [ax + nx, ay + ny]].map(([x, y]): Pt => [snap(x), snap(y)])]);
    });
  return gather(parts);
}

/** The longest stretch of the line where `keep` holds, tested every half metre. Corners survive. */
export function trim(line: Pt[], keep: (p: Pt, side: Pt) => boolean): Pt[] {
  const runs: { p: Pt; corner: boolean }[][] = [[]];
  line.slice(1).forEach((b, i) => {
    const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l * 2));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const p: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      if (keep(p, [-(b[1] - a[1]) / l, (b[0] - a[0]) / l])) runs.at(-1)!.push({ p, corner: k === n });
      else runs.push([]);
    }
  });
  const best = runs.reduce((m, r) => (r.length > m.length ? r : m));
  return best.filter((q, i) => q.corner || i === 0 || i === best.length - 1).map((q) => q.p);
}

/** Direction of the long side of the smallest box around the ring, and that box in the turned frame. */
export function box(r: Ring) {
  let best = { a: 0, size: Infinity, u0: 0, u1: 0, v0: 0, v1: 0 };
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = Math.atan2(r[i][1] - r[j][1], r[i][0] - r[j][0]);
    const c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of r) {
      const u = x * c + y * s, v = -x * s + y * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const size = (u1 - u0) * (v1 - v0);
    if (size < best.size - 1e-6) best = { a, size, u0, u1, v0, v1 };
  }
  if (best.u1 - best.u0 >= best.v1 - best.v0) return best;
  return { a: best.a + Math.PI / 2, size: best.size, u0: best.v0, u1: best.v1, v0: -best.u1, v1: -best.u0 };
}
