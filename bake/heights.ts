// Chooses the simplest roof that explains the lidar heights inside one footprint.
import type { Roof } from "../src/city/types.ts";
import { fold } from "./fold.ts";
import { area, box, inPoly, meet, union, type Poly, type Pt } from "./geom.ts";

/** A height reading. `d` is metres to the nearest wall. */
export type Sample = { at: Pt; h: number; d: number };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

/** Metres from p to the nearest wall. */
export function wallDistance(p: Pt, polys: Poly[]) {
  let d = Infinity;
  for (const r of polys.flat())
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [ax, ay] = r[j], dx = r[i][0] - ax, dy = r[i][1] - ay;
      const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
    }
  return d;
}

/** One reading per metre. The outer metre mixes roof and street, so it is left out when there is enough else. */
export function sample(polys: Poly[], read: (x: number, y: number) => number): Sample[] {
  const pts = polys.flatMap((p) => p[0]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const all: Sample[] = [];
  for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++)
    for (let y = Math.floor(Math.min(...ys)) + 0.5; y < Math.max(...ys); y++) {
      if (!polys.some((p) => inPoly([x, y], p))) continue;
      const h = read(x, y);
      if (Number.isFinite(h)) all.push({ at: [x, y], h, d: wallDistance([x, y], polys) });
    }
  const inner = all.filter((s) => s.d > 1);
  return inner.length >= 6 ? inner : all;
}

const LOW = 2.4;

/**
 * Mapped outlines are often a metre or two out, so readings near a wall can be part street.
 * Work outwards from the middle, carrying on the slope of the roof just inside. A rim reading
 * well below that line takes the height of the line. A pitched roof runs down to its eaves unharmed.
 */
function clean(samples: Sample[]): { rimmed: Sample[]; smooth: Sample[] } {
  const key = (x: number, y: number) => Math.round(x * 2) * 65536 + Math.round(y * 2);
  const cells = new Map(samples.map((s) => [key(...s.at), { ...s }]));
  const around = (s: Sample) => {
    const out: Sample[] = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const q = cells.get(key(s.at[0] + i, s.at[1] + j));
      if (q) out.push(q);
    }
    return out;
  };
  for (const s of [...cells.values()].sort((a, b) => b.d - a.d)) {
    if (s.d > 4) continue;
    const next = around(s).filter((q) => q.d > s.d + 0.3 && q.d <= s.d + 1.3);
    const far = around(s).filter((q) => q.d > s.d + 1.3);
    if (next.length < 2) continue;
    const a = median(next.map((q) => q.h)), b = far.length > 1 ? median(far.map((q) => q.h)) : a;
    const line = a - Math.max(0, Math.min(1.2, b - a));
    if (s.h < line - 0.8) s.h = line;
  }
  const rimmed = [...cells.values()];
  // A 5 m median removes vents and railings but keeps steps. It rounds ridges, so the pitched fit does without.
  return { rimmed, smooth: rimmed.map((s) => ({ ...s, h: median(around(s).map((q) => q.h)) })) };
}

export function fitRoof(polys: Poly[], samples: Sample[]): { h: number; roof: Roof } | undefined {
  // Readings at street level came through a glass roof or down a light well.
  const solid = samples.filter((s) => s.h > LOW);
  if (solid.length < 4 || solid.length < samples.length * 0.4) return;
  const { rimmed, smooth } = clean(solid);
  samples = smooth;
  const hs = rimmed.map((s) => s.h);
  const mid = median(hs);
  const flatErr = mean(hs.map((h) => Math.abs(h - mid)));
  if (flatErr < 0.45) return { h: mid, roof: { kind: "flat" } };
  // A slope can be read from the middle and carried to the eaves, so leave the doubtful rim out.
  const inner = solid.filter((s) => s.d > 2);
  const simple = pitched(polys, inner.length > 20 ? inner : rimmed, flatErr);
  if (simple) return simple;
  const steps = stepped(polys, samples);
  if (steps && steps.err < 0.6 && sloping(samples) < 0.4 && steps.layers.length <= 3)
    return { h: steps.h, roof: steps.layers.length ? { kind: "stepped", layers: steps.layers } : { kind: "flat" } };
  const f = fold(polys, samples);
  const rim = f.fold.rim.filter((_, i) => i % 3 === 2);
  return { h: median(rim), roof: { kind: "folded", ...f.fold } };
}

/** Share of the roof that slopes like a roof: not level, and not a cliff between two levels. */
function sloping(samples: Sample[]) {
  const key = (x: number, y: number) => Math.round(x * 2) * 65536 + Math.round(y * 2);
  const h = new Map(samples.map((s) => [key(...s.at), s.h]));
  let slopes = 0, seen = 0;
  for (const { at: [x, y] } of samples) {
    const [e, w, n, s] = [h.get(key(x + 1, y)), h.get(key(x - 1, y)), h.get(key(x, y + 1)), h.get(key(x, y - 1))];
    if (e === undefined || w === undefined || n === undefined || s === undefined) continue;
    const g = Math.hypot(e - w, n - s) / 2;
    seen++;
    if (g > 0.2 && g < 1.5) slopes++;
  }
  return seen ? slopes / seen : 0;
}

function pitched(polys: Poly[], samples: Sample[], flatErr: number) {
  if (polys.length !== 1) return;
  const b = box(polys[0][0]);
  let best: { err: number; h: number; roof: Roof } | undefined;
  for (const [a, lo, hi] of [[b.a, b.v0, b.v1], [b.a + Math.PI / 2, -b.u1, -b.u0]]) {
    const width = hi - lo;
    if (width > 26) continue;
    const nx = -Math.sin(a), ny = Math.cos(a);
    for (let k = -4; k <= 4; k++) {
      const c = (lo + hi) / 2 + (k / 16) * width;
      const ds = samples.map((s) => Math.abs(s.at[0] * nx + s.at[1] * ny - c));
      const md = mean(ds), mh = mean(samples.map((s) => s.h));
      let sxy = 0, sxx = 0;
      samples.forEach((s, i) => { sxy += (ds[i] - md) * (s.h - mh); sxx += (ds[i] - md) ** 2; });
      const slope = -sxy / (sxx || 1);
      if (slope < 0.2 || slope > 1.8) continue;
      const ridge = mh + slope * md;
      const err = mean(samples.map((s, i) => Math.abs(s.h - (ridge - slope * ds[i]))));
      if (best && err >= best.err) continue;
      const half = Math.max(hi - c, c - lo);
      best = { err, h: ridge - slope * half, roof: { kind: "pitched", at: [nx * c, ny * c], a, half, ridge } };
    }
  }
  return best && best.err < flatErr * 0.55 && best.h > LOW ? { h: best.h, roof: best.roof } : undefined;
}

const CELL = 2;

/** Card layers: groups of similar height, cut on a grid turned to line up with the walls. */
function stepped(polys: Poly[], samples: Sample[]) {
  const whole = area(polys);
  const sorted = samples.map((s) => s.h).sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const h of sorted) {
    const g = groups.at(-1);
    if (g && h - g[0] < 2.4) g.push(h);
    else groups.push([h]);
  }
  const enough = Math.max(20, whole * 0.04) * (samples.length / whole);
  const levels = groups.filter((g) => g.length > enough).map(median);
  if (!levels.length) return;

  const { a } = box(polys.reduce((m, p) => (area([p]) > area([m]) ? p : m))[0]);
  const c = Math.cos(a), s = Math.sin(a);
  const cells = new Map<string, number[]>();
  for (const p of samples) {
    const u = Math.floor((p.at[0] * c + p.at[1] * s) / CELL), v = Math.floor((-p.at[0] * s + p.at[1] * c) / CELL);
    const k = `${u},${v}`;
    cells.set(k, [...(cells.get(k) ?? []), p.h]);
  }
  const level = new Map([...cells].map(([k, v]) => [k, median(v)]));
  const layers: { h: number; polys: Poly[] }[] = [];
  let below = levels[0];
  for (const h of levels.slice(1)) {
    const cut = (below + h) / 2;
    if (h - below < 1.5) continue;
    const boxes: Poly[] = [];
    for (const [k] of level) {
      const [u, v] = k.split(",").map(Number);
      let up = 0, seen = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const q = level.get(`${u + i},${v + j}`);
        if (q !== undefined) { seen++; if (q > cut) up++; }
      }
      if (up / seen <= 0.5) continue; // majority vote with the neighbours: removes vents, aerials and noise
      const turn = (x: number, y: number): Pt => [x * c - y * s, x * s + y * c];
      const [x0, y0] = [u * CELL, v * CELL];
      boxes.push([[turn(x0, y0), turn(x0 + CELL, y0), turn(x0 + CELL, y0 + CELL), turn(x0, y0 + CELL)]]);
    }
    const shape = meet(union(boxes), polys).filter((p) => area([p]) > 20);
    if (shape.length) { layers.push({ h, polys: shape }); below = h; }
  }
  const top = (p: Pt) => layers.findLast((l) => l.polys.some((q) => inPoly(p, q)))?.h ?? levels[0];
  return { h: levels[0], layers, err: mean(samples.map((s) => Math.abs(s.h - top(s.at)))) };
}
