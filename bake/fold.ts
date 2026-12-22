// A roof as cut and folded card: a few straight cuts along the walls, and on each piece one flat sheet, one slope or one ridge.
import { ShapeUtils, Vector2 } from "three";
import type { Fold, Roof } from "../src/city/types.ts";
import { area, inRing, ringArea, type Poly, type Pt, type Ring } from "./geom.ts";
import type { Sample } from "./heights.ts";

/** Height at x, y is z + x * gx + y * gy. */
type Plane = { z: number; gx: number; gy: number };
/** One sheet, or two that meet on a fold along n·p = c. */
type Sheets = { kind: "flat" | "shed" | "gable"; err: number; n: Pt; c: number; sides: Plane[] };
type Cut = { n: Pt; c: number; less?: Cut | number; more?: Cut | number };
type Piece = { poly: Poly; roof: Sheets };

const cm = (x: number) => Math.round(x * 100) / 100;
/** Places are finer than heights: windows stand only 12 mm off a wall. */
const mm = (x: number) => Math.round(x * 1000) / 1000;
const median = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1];
const on = (n: Pt, p: Pt) => n[0] * p[0] + n[1] * p[1];
const height = (q: Plane, p: Pt) => q.z + q.gx * p[0] + q.gy * p[1];

/** The narrowest piece worth cutting, and the least and the most that a roof slopes. */
const NARROW = 3, SLOPE = 0.14, STEEP = 1.8;
/** Cuts closer together than this go on one line. */
const ALIGN = 2.4;
/** What a metre of cut must save, in cubic metres of roof in the wrong place. */
const EDGE = 2;

/** The ways the walls run, as normals to cut along: the main way and its square, and a second pair if many walls follow it. */
function ways(polys: Poly[]): Pt[] {
  const edges = polys.flat().flatMap((r) => r.map((p, i) => { const q = r[(i + 1) % r.length]; return { a: Math.atan2(q[1] - p[1], q[0] - p[0]), l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }));
  const off = (a: number, b: number) => { const d = (a - b) / (Math.PI / 2); return (d - Math.round(d)) * (Math.PI / 2); };
  const total = edges.reduce((s, e) => s + e.l, 0), out: number[] = [];
  for (let left = edges; out.length < 2 && left.length;) {
    const score = (a: number) => left.reduce((s, e) => s + e.l * Math.max(0, 1 - Math.abs(off(e.a, a)) / 0.12), 0);
    const best = left.reduce((m, e) => { const s = score(e.a); return s > m.s + 1e-6 ? { s, a: e.a } : m; }, { s: 0, a: 0 });
    if (out.length && best.s < total * 0.22) break;
    const near = left.filter((e) => Math.abs(off(e.a, best.a)) < 0.12), l = near.reduce((s, e) => s + e.l, 0);
    out.push(best.a + near.reduce((s, e) => s + e.l * off(e.a, best.a), 0) / (l || 1));
    left = left.filter((e) => Math.abs(off(e.a, best.a)) > 0.2);
  }
  return out.flatMap((a): Pt[] => [[-Math.sin(a), Math.cos(a)], [Math.cos(a), Math.sin(a)]]);
}

/** Least squares by the normal equations. */
function solve(m: number[][], y: number[]) {
  const k = y.length, a = m.map((r, i) => [...r, y[i]]);
  for (let i = 0; i < k; i++) {
    let p = i;
    for (let j = i + 1; j < k; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
    if (Math.abs(a[p][i]) < 1e-6) return;
    [a[i], a[p]] = [a[p], a[i]];
    for (let j = 0; j < k; j++) if (j !== i) { const f = a[j][i] / a[i][i]; for (let q = i; q <= k; q++) a[j][q] -= f * a[i][q]; }
  }
  return a.map((r, i) => r[k] / r[i]);
}
function squares(rows: number[][], y: number[], keep?: boolean[]) {
  const k = rows[0].length, m = Array.from({ length: k }, () => new Array(k).fill(0)), v = new Array(k).fill(0);
  rows.forEach((r, i) => { if (keep && !keep[i]) return; for (let p = 0; p < k; p++) { v[p] += r[p] * y[i]; for (let q = 0; q < k; q++) m[p][q] += r[p] * r[q]; } });
  return solve(m, v);
}

/** The best sheet of card for some readings. `price` is what each more elaborate kind must save, in cubic metres. */
function cover(s: Sample[], dirs: Pt[], price: number): Sheets {
  const hs = s.map((q) => q.h), mid = median([...hs]), miss = (z: number[]) => z.reduce((t, x, i) => t + Math.abs(x - hs[i]), 0);
  let best: Sheets = { kind: "flat", err: miss(hs.map(() => mid)), n: dirs[0], c: 0, sides: [{ z: mid, gx: 0, gy: 0 }] }, cost = best.err;
  if (s.length < 12 || best.err < s.length * 0.2) return best;
  for (const n of dirs) {
    const d = s.map((q) => on(n, q.at)), lo = Math.min(...d), hi = Math.max(...d);
    if (hi - lo < 3) continue;
    const attempt = (kind: "shed" | "gable", c: number) => {
      const rows = d.map((x) => (kind === "shed" ? [1, x - c] : [1, Math.min(0, x - c), Math.min(0, c - x)]));
      const z = (k: number[]) => rows.map((r) => r.reduce((t, x, i) => t + x * k[i], 0));
      let k = squares(rows, hs);
      if (!k) return;
      // Once more without the readings that are far off, such as chimneys.
      const first = z(k), keep = first.map((x, i) => Math.abs(x - hs[i]) < 1.5);
      if (keep.filter(Boolean).length > s.length * 0.7) k = squares(rows, hs, keep) ?? k;
      const slopes = k.slice(1), most = Math.max(...slopes.map(Math.abs));
      if (most < SLOPE || most > STEEP || (kind === "gable" && Math.min(...slopes) < 0)) return;
      const ends = [lo - 1.5, hi + 1.5].map((x) => (kind === "shed" ? k![0] + k![1] * (x - c) : k![0] + k![1] * Math.min(0, x - c) + k![2] * Math.min(0, c - x)));
      if (Math.min(...ends) < 2.2) return;
      const err = miss(z(k)), all = err + price * (kind === "shed" ? 0.25 : 0.5);
      if (all >= cost - 1e-9) return;
      const plane = (g: number): Plane => ({ z: k![0] - g * c, gx: g * n[0], gy: g * n[1] });
      cost = all;
      best = { kind, err, n, c, sides: kind === "shed" ? [plane(k[1])] : [plane(k[1]), plane(-k[2])] };
    };
    attempt("shed", (lo + hi) / 2);
    if (hi - lo > 4 && hi - lo < 32) for (let i = 3; i <= 13; i++) attempt("gable", lo + ((hi - lo) * i) / 16);
  }
  return best;
}

/** Halves the roof again and again, each time with the straight cut that lets two plain sheets fit best. */
function grow(samples: Sample[], dirs: Pt[], polys: Poly[]) {
  const corners = polys.flat(2), used: number[][] = dirs.map(() => []);
  const marks = dirs.map((n) => corners.map((p) => on(n, p)));
  type Job = { s: Sample[]; put: (c: Cut | number) => void; deep: number };
  let root: Cut | number = 0;
  const jobs: Job[] = [{ s: samples, put: (c) => { root = c; }, deep: 0 }];
  // Largest first, so the cuts that matter are there for the later ones to line up with.
  for (let job; (job = jobs.sort((a, b) => a.deep - b.deep || b.s.length - a.s.length).shift());) {
    const { s, put, deep } = job, cut = deep < 9 && s.length >= 16 ? choose(s) : undefined;
    if (!cut) { put(0); continue; }
    const node: Cut = { n: dirs[cut.dir], c: cut.c };
    used[cut.dir].push(cut.c);
    put(node);
    jobs.push({ s: s.filter((q) => on(node.n, q.at) <= node.c), put: (c) => { node.less = c; }, deep: deep + 1 });
    jobs.push({ s: s.filter((q) => on(node.n, q.at) > node.c), put: (c) => { node.more = c; }, deep: deep + 1 });
  }
  return root as Cut | number;

  function choose(s: Sample[]) {
    const [ox, oy] = s[0].at, whole = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const terms = (q: Sample) => { const x = q.at[0] - ox, y = q.at[1] - oy, h = q.h; return [1, x, y, h, x * x, x * y, y * y, x * h, y * h, h * h]; };
    const all = s.map(terms);
    for (const t of all) t.forEach((x, i) => { whole[i] += x; });
    const was = residue(whole);
    if (was < s.length * 0.06) return;
    let best: { dir: number; c: number; left: number } | undefined;
    dirs.forEach((n, dir) => {
      const row = s.map((q, i) => ({ d: on(n, q.at), t: all[i] })).sort((a, b) => a.d - b.d), lo = row[0].d, hi = row.at(-1)!.d;
      const sum = new Array(10).fill(0), tried: { c: number; left: number }[] = [];
      let next = lo + NARROW - 0.8;
      row.forEach(({ d, t }, i) => {
        if (d >= next && d <= hi - NARROW + 0.8 && i >= 8 && row.length - i >= 8) {
          tried.push({ c: d - 1e-4, left: residue(sum) + residue(whole.map((x, k) => x - sum[k])) });
          next = d + 0.25;
        }
        t.forEach((x, k) => { sum[k] += x; });
      });
      if (!tried.length) return;
      const top = tried.reduce((m, t) => (t.left < m.left ? t : m));
      // A cut close to a corner or to an earlier cut moves there, if that costs little.
      const fair = top.left + Math.max(0, was - top.left) * 0.15;
      let c = top.c, near = 2;
      for (const m of [...used[dir], ...marks[dir]]) {
        const t = tried.reduce((a, b) => (Math.abs(b.c - m) < Math.abs(a.c - m) ? b : a));
        if (Math.abs(m - top.c) < near && Math.abs(t.c - m) < 0.6 && t.left <= fair) { near = Math.abs(m - top.c); c = m; }
      }
      if (!best || top.left < best.left) best = { dir, c, left: top.left };
    });
    return best && best.left < was * 0.97 ? best : undefined;
  }
}

/** Puts cuts that nearly line up on one line, the later ones on the earlier, and deals the readings out again. */
function align(root: Cut | number, samples: Sample[], dirs: Pt[], polys: Poly[]) {
  const lines = dirs.map((n) => polys.flat(2).map((p) => on(n, p))), found: Cut[][] = dirs.map(() => []);
  for (let row = [root]; row.length;) {
    const next: (Cut | number)[] = [];
    for (const c of row) if (typeof c !== "number") { found[dirs.indexOf(c.n)].push(c); next.push(c.less!, c.more!); }
    row = next;
  }
  found.forEach((cuts, d) => {
    const set: number[] = [], close = (c: number, to: number[]) => to.filter((x) => Math.abs(x - c) < ALIGN).sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0];
    for (const cut of cuts) { cut.c = close(cut.c, set) ?? close(cut.c, lines[d]) ?? cut.c; set.push(cut.c); }
  });
  const leaves: Sample[][] = [];
  const deal = (c: Cut | number, s: Sample[]): Cut | number => {
    if (typeof c === "number") return leaves.push(s) - 1;
    const less = s.filter((q) => on(c.n, q.at) <= c.c), more = s.filter((q) => on(c.n, q.at) > c.c);
    // A side with next to nothing in it is no longer a piece.
    if (less.length < 4) return deal(c.more!, s);
    if (more.length < 4) return deal(c.less!, s);
    return { ...c, less: deal(c.less!, less), more: deal(c.more!, more) };
  };
  return { root: deal(root, samples), leaves };
}

/** What a plane leaves unexplained, from sums over the readings. */
function residue([n, x, y, h, xx, xy, yy, xh, yh, hh]: number[]) {
  if (n < 1) return 0;
  const a = xx - (x * x) / n, b = xy - (x * y) / n, d = yy - (y * y) / n, p = xh - (x * h) / n, q = yh - (y * h) / n, e = hh - (h * h) / n, det = a * d - b * b;
  if (n < 6 || det < 1e-3 * a * d + 1e-9) return Math.max(0, e);
  return Math.max(0, e - (p * p * d - 2 * p * q * b + q * q * a) / det);
}

/** Joins neighbours again wherever one sheet will do nearly as well as two. */
function join(leaves: Sample[][], dirs: Pt[], price: number) {
  const key = ([x, y]: Pt) => Math.round(x * 2) * 65536 + Math.round(y * 2), where = new Map<number, number>();
  leaves.forEach((l, i) => l.forEach((q) => where.set(key(q.at), i)));
  const parts = leaves.map((s, i) => ({ s, of: [i], roof: cover(s, dirs, price), by: new Map<number, number>() }));
  leaves.forEach((l, i) => l.forEach(({ at: [x, y] }) => {
    for (const p of [[x + 1, y], [x, y + 1]] as Pt[]) {
      const j = where.get(key(p));
      if (j === undefined || j === i) continue;
      parts[i].by.set(j, (parts[i].by.get(j) ?? 0) + 1);
      parts[j].by.set(i, (parts[j].by.get(i) ?? 0) + 1);
    }
  }));
  const cost = (r: Sheets) => r.err + price * (r.kind === "flat" ? 1 : r.kind === "shed" ? 1.25 : 1.5);
  const tried = new Map<string, { gain: number; roof: Sheets }>(), age = parts.map(() => 0), live = new Set(parts.keys());
  for (;;) {
    let best: { i: number; j: number; gain: number; roof: Sheets } | undefined;
    for (const i of live) for (const [j, l] of parts[i].by) {
      if (j < i) continue;
      const id = `${i}.${age[i]} ${j}.${age[j]}`;
      let t = tried.get(id);
      if (!t) {
        const roof = cover([...parts[i].s, ...parts[j].s], dirs, price);
        t = { roof, gain: cost(parts[i].roof) + cost(parts[j].roof) + l * EDGE - cost(roof) };
        tried.set(id, t);
      }
      if (t.gain > 0 && (!best || t.gain > best.gain)) best = { i, j, ...t };
    }
    if (!best) break;
    const { i, j, roof } = best, a = parts[i], b = parts[j];
    parts[i] = { s: [...a.s, ...b.s], of: [...a.of, ...b.of], roof, by: a.by };
    a.by.delete(j);
    for (const [k, l] of b.by) { if (k === i) continue; a.by.set(k, (a.by.get(k) ?? 0) + l); parts[k].by.delete(j); parts[k].by.set(i, a.by.get(k)!); }
    age[i]++;
    live.delete(j);
  }
  return [...live].map((i) => parts[i]);
}

/**
 * Rings on one side of a line. Where a ring crosses the line more than once, the result runs back along the line over
 * itself. That does no harm: `borders` cancels edges that run both ways.
 */
function side(rings: Ring[], n: Pt, c: number, sign: number): Ring[] {
  const off = (p: Pt) => { const d = sign * (on(n, p) - c); return Math.abs(d) < 5e-3 ? 0 : d; };
  return rings.map((r) => r.flatMap((p, i) => {
    const q = r[(i + 1) % r.length], a = off(p), b = off(q), out: Pt[] = a >= 0 ? [p] : [];
    if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    return out;
  })).filter((r) => r.length > 2);
}

/** A straight piece of edge with one face on its left, and the face on its right if there is one. */
type Border = { a: number; b: number; left: number; right?: number };

/** Every edge between the faces and round them, split at every corner that touches it. */
function borders(faces: Ring[][]): { at: Pt[]; edges: Border[] } {
  const at: Pt[] = [], name = (p: Pt) => { const k = at.findIndex((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01); return k < 0 ? at.push(p) - 1 : k; };
  const named = faces.map((f) => f.map((r) => r.map(name))), count = new Map<string, number>();
  named.forEach((f, left) => f.forEach((r) => r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    if (a === b) return;
    const [x, y] = at[a], dx = at[b][0] - x, dy = at[b][1] - y, l = Math.hypot(dx, dy);
    const stops = at.map((p, k) => ({ k, t: ((p[0] - x) * dx + (p[1] - y) * dy) / l, d: Math.abs((p[0] - x) * dy - (p[1] - y) * dx) / l }))
      .filter((q) => q.k !== a && q.k !== b && q.d < 0.01 && q.t > 0 && q.t < l).sort((p, q) => p.t - q.t).map((q) => q.k);
    const row = [a, ...stops, b];
    for (let k = 1; k < row.length; k++) {
      const back = `${left} ${row[k]} ${row[k - 1]}`, on = `${left} ${row[k - 1]} ${row[k]}`, n = count.get(back) ?? 0;
      if (n > 0) count.set(back, n - 1); else count.set(on, (count.get(on) ?? 0) + 1);
    }
  })));
  const edges = [...count].filter(([, n]) => n > 0).map(([k]): Border => { const [left, a, b] = k.split(" ").map(Number); return { a, b, left }; });
  const by = new Map(edges.map((e) => [`${e.a} ${e.b}`, e.left]));
  for (const e of edges) e.right = by.get(`${e.b} ${e.a}`);
  return { at, edges };
}

/** Follows edges round into outlines, each with its holes. */
function outlines(at: Pt[], edges: Border[]): Poly[] {
  const from = new Map<number, number[]>();
  for (const { a, b } of edges) from.set(a, [...(from.get(a) ?? []), b]);
  const rings: Ring[] = [], way = (a: number, b: number) => Math.atan2(at[b][1] - at[a][1], at[b][0] - at[a][0]);
  for (const [start, ends] of from) while (ends.length) {
    const r = [start];
    for (let a = start, b = ends.pop()!; b !== start || r.length < 2;) {
      r.push(b);
      const next = from.get(b);
      if (!next?.length) break;
      // Where outlines touch at a corner, take the sharpest left turn, which stays with the same face.
      const back = way(b, a), sharp = (k: number) => (back - way(b, k) + Math.PI * 4 - 1e-9) % (Math.PI * 2);
      const k = next.reduce((m, x) => (sharp(x) < sharp(m) ? x : m));
      next.splice(next.indexOf(k), 1);
      [a, b] = [b, k];
    }
    // Points along a straight edge are not needed.
    const pts = r.map((k) => at[k]);
    const bent = pts.filter((p, i) => { const o = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - o[0], q[1] - o[1]); return Math.abs((p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])) > 2e-3 * Math.max(l, 0.5); });
    if (bent.length > 2) rings.push(bent);
  }
  const outer = rings.filter((r) => ringArea(r) > 0).sort((a, b) => ringArea(a) - ringArea(b)).map((r): Poly => [r]);
  for (const h of rings.filter((r) => ringArea(r) < 0)) {
    const p = h.map((q, i): Pt => [(q[0] + h[(i + 1) % h.length][0]) / 2, (q[1] + h[(i + 1) % h.length][1]) / 2]);
    (outer.find((o) => p.filter((q) => inRing(q, o[0])).length > p.length / 2) ?? outer[0])?.push(h);
  }
  return outer;
}
const whole = (rings: Ring[]) => { const { at, edges } = borders([rings]); return outlines(at, edges); };

/** Cuts the outline into pieces and finds a roof for each. */
function pieces(polys: Poly[], samples: Sample[]): Piece[] {
  // Each piece must earn its place: a large roof may have more of them, but not finer ones.
  const dirs = ways(polys), price = Math.min(60, 10 + 0.7 * Math.sqrt(samples.length));
  const { root, leaves } = align(grow(samples, dirs, polys), samples, dirs, polys), parts = join(leaves, dirs, price);
  // Make the same cuts in the outline itself.
  const cells: Ring[][] = [];
  (function lay(c: Cut | number, at: Ring[]) {
    if (typeof c === "number") { cells[c] = at; return; }
    lay(c.less!, side(at, c.n, c.c, -1));
    lay(c.more!, side(at, c.n, c.c, 1));
  })(root, polys.flatMap((p) => p.map((r, i) => (ringArea(r) > 0 === (i === 0) ? r : [...r].reverse()))));
  // Pieces of flat roof at nearly one height are one level.
  const flat = parts.filter((p) => p.roof.kind === "flat").sort((a, b) => a.roof.sides[0].z - b.roof.sides[0].z);
  for (let i = 0, j = 0; i < flat.length; i = j) {
    while (j < flat.length && flat[j].roof.sides[0].z - flat[i].roof.sides[0].z < 0.6) j++;
    const z = median(flat.slice(i, j).flatMap((p) => p.s.map((q) => q.h)));
    for (const p of flat.slice(i, j)) p.roof = { ...p.roof, sides: [{ z, gx: 0, gy: 0 }] };
  }
  let out = parts.flatMap((p) => whole(p.of.flatMap((i) => cells[i])).map((poly): Piece => ({ poly, roof: p.roof })));
  // Scraps that a cut leaves in a corner go with the neighbour they share most edge with.
  const kept = new Set<Piece>();
  for (;;) {
    const scrap = out.filter((p) => !kept.has(p) && thin(p.poly)).sort((a, b) => area([a.poly]) - area([b.poly]))[0];
    if (!scrap) return out;
    const { at, edges } = borders(out.map((p) => p.poly)), me = out.indexOf(scrap), shared = out.map(() => 0);
    for (const e of edges) if (e.left === me && e.right !== undefined) shared[e.right] += Math.hypot(at[e.a][0] - at[e.b][0], at[e.a][1] - at[e.b][1]);
    const to = shared.indexOf(Math.max(...shared));
    if (shared[to] < 0.1) { kept.add(scrap); continue; }
    out[to] = { poly: whole([...out[to].poly, ...scrap.poly])[0], roof: out[to].roof };
    out = out.filter((p) => p !== scrap);
  }
}
/** Too small or too narrow to cut from card. */
const thin = (p: Poly) => { const a = area([p]); return a < 9 || a / p.reduce((l, r) => l + r.reduce((s, q, i) => s + Math.hypot(q[0] - r[(i + 1) % r.length][0], q[1] - r[(i + 1) % r.length][1]), 0), 0) < 0.6; };

/** The height of the main wall, and the roof. Levels come out as `stepped`, anything with a slope as `folded`. */
export function fold(polys: Poly[], samples: Sample[]): { h: number; roof: Roof } {
  // The outline is stored to the centimetre, so work from it as it will be drawn.
  const parts = pieces(polys.map((p) => p.map((r) => r.map(([x, y]): Pt => [cm(x), cm(y)]))), samples);
  if (parts.every((p) => p.roof.kind === "flat")) {
    // Nothing but levels: whole sheets, one on top of the other.
    const zs = [...new Set(parts.map((p) => p.roof.sides[0].z))].sort((a, b) => a - b);
    const layers = zs.slice(1).map((h) => ({ h, polys: whole(parts.filter((p) => p.roof.sides[0].z >= h).flatMap((p) => p.poly)) }));
    return { h: zs[0], roof: layers.length ? { kind: "stepped", layers } : { kind: "flat" } };
  }
  const faces = parts.flatMap(({ poly, roof: r }) => r.sides.map((plane, i) => ({ plane, rings: r.sides.length > 1 ? side(poly, r.n, r.c, i ? 1 : -1) : poly }))).filter((f) => f.rings.length);
  const out: Fold = { tris: [], rim: [], steps: [] }, { at: corners, edges } = borders(faces.map((f) => f.rings));
  faces.forEach(({ plane }, k) => {
    for (const poly of outlines(corners, edges.filter((e) => e.left === k))) {
      const pts = poly.flat(), [o, ...hs] = poly.map((r) => r.map(([x, y]) => new Vector2(x, y)));
      for (const f of ShapeUtils.triangulateShape(o, hs)) for (const k of f) out.tris.push(mm(pts[k][0]), mm(pts[k][1]), cm(height(plane, pts[k])));
    }
  });
  const LEVEL = 0.02;
  for (const e of edges) {
    const a = corners[e.a], b = corners[e.b], l = faces[e.left].plane, za = height(l, a), zb = height(l, b);
    if (e.right === undefined) { out.rim.push(mm(a[0]), mm(a[1]), cm(za), mm(b[0]), mm(b[1]), cm(zb)); continue; }
    const r = faces[e.right].plane, da = za - height(r, a), db = zb - height(r, b);
    if (Math.abs(da) < LEVEL && Math.abs(db) < LEVEL) {
      // Level with each other: only a fold, if they lean differently.
      if (e.left < e.right && Math.hypot(l.gx - r.gx, l.gy - r.gy) > 0.05) out.steps.push(mm(a[0]), mm(a[1]), cm(za), cm(za), mm(b[0]), mm(b[1]), cm(zb), cm(zb));
      continue;
    }
    // The wall between them belongs to the higher one. Where they cross, it changes sides.
    if (da <= LEVEL && db <= LEVEL) continue;
    const t = da * db < 0 ? da / (da - db) : 0, x: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [p, q] = da * db >= 0 ? [a, b] : da > 0 ? [a, x] : [x, b];
    out.steps.push(...[p, q].flatMap((c) => [mm(c[0]), mm(c[1]), cm(Math.min(height(l, c), height(r, c))), cm(height(l, c))]));
  }
  return { h: median(out.rim.filter((_, i) => i % 3 === 2)), roof: { kind: "folded", ...out } };
}
