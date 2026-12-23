// Deals out the walls of the plain buildings: which stretch is which shop, and how many floors go above it.
import { Path } from "../landmarks/kit.ts";
import { inRing } from "../move/walls.ts";
import { walls, type WallsInfo } from "./buildings.ts";
import type { Height } from "./ground.ts";
import { distance } from "./line.ts";
import type { Building, City, Poly, Pt, Shop, Street } from "./types.ts";

/** One shop width of ground floor. */
export type Unit = { s0: number; s1: number; shop?: Shop; /** The mouth of a yard. */ open?: boolean; /** Part of a shop that has its name elsewhere. */ quiet?: boolean };
/** A stretch of wall that reads as one building: one row of windows per floor, over one or more units. */
export type House = {
  b: Building; path: Path; s0: number; s1: number; units: Unit[];
  /** The street it looks onto, or undefined for a back wall. */
  street?: Street;
  /** Lowest point of the wall top along the stretch. */
  top: number;
  seed: number;
  /** One of several houses that share an outline on the map. */
  row: boolean;
};

const bounds = (r: Pt[], d: number): Box => [Math.min(...r.map((p) => p[0])) - d, Math.min(...r.map((p) => p[1])) - d, Math.max(...r.map((p) => p[0])) + d, Math.max(...r.map((p) => p[1])) + d];

type Box = [x0: number, y0: number, x1: number, y1: number];
type Near = { s: Street; box: Box };
type Known = { b: Building; box: Box; info: WallsInfo; top: (p: Pt) => number; from: number };
const CELL = 8, cell = (x: number, y: number) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
const inside = ([x, y]: Pt, p: Poly) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h));
const turn = (a: Pt, b: Pt, c: Pt) => Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));

/** True where a yard passes under the building, so there is no wall at street level. */
export const opens = (b: Building, p: Pt) => !!b.low && !b.low.some((q) => inside(p, q)) && b.polys.some((q) => inside(p, q));

/** Splits an outline at its corners, so each piece is straight or gently curved. */
export function runs(ring: Pt[]): Pt[][] {
  const n = ring.length, corner = ring.map((p, i) => turn(ring[(i + n - 1) % n], p, ring[(i + 1) % n]) > 0.22), first = corner.indexOf(true);
  if (first < 0) return [[...ring, ring[0]]];
  const out: Pt[][] = [];
  let now: Pt[] = [ring[first]];
  for (let k = 1; k <= n; k++) {
    const i = (first + k) % n;
    now.push(ring[i]);
    if (corner[i]) { out.push(now); now = [ring[i]]; }
  }
  return out;
}

export class Plots {
  houses: House[] = [];
  walls = new Map<Building, WallsInfo>();
  private known = new Map<Building, Known>();
  private cells = new Map<number, Known[]>();
  private closed: string[];
  private height: Height;

  /** `closed` names the arcades that have shopfronts of their own. */
  constructor(city: City, height: Height, closed: string[] = []) {
    this.closed = closed;
    this.height = height;
    for (const b of city.buildings) {
      const info = walls(b, height), k: Known = { b, box: bounds(b.polys.flatMap((p) => p[0]), 0), info, top: info.top, from: info.from };
      this.known.set(b, k);
      this.walls.set(b, info);
      for (let x = k.box[0]; x < k.box[2] + CELL; x += CELL) for (let y = k.box[1]; y < k.box[3] + CELL; y += CELL) { const c = cell(x, y), l = this.cells.get(c); if (l) l.push(k); else this.cells.set(c, [k]); }
    }
    const named = city.streets.filter((s) => s.name).map((s): Near => ({ s, box: bounds(s.line, s.w / 2 + 1.5) })), faces: { b: Building; path: Path; looks: (Street | undefined)[]; step: number }[] = [];
    for (const b of city.buildings) {
      if (b.use === "hut" || (b.src === "guess" && b.h < 4.5)) continue; // stalls and kiosks
      for (const ring of b.polys.flat()) for (const pts of runs(ring)) {
        const path = new Path(pts);
        if (path.length < 0.3) continue;
        const n = Math.max(1, Math.round(path.length / 2)), step = path.length / n;
        faces.push({ b, path, step, looks: settle(Array.from({ length: n }, (_, i) => this.look(path, (i + 0.5) * step, named)), step) });
      }
    }
    // Each shop goes to the closest wall that looks onto its street.
    const mine = new Map<Path, { s: number; d: number; shop: Shop }[]>();
    for (const shop of city.shops) {
      if (shop.area || shop.stall || this.closed.includes(shop.street ?? "")) continue;
      // The pin is in a building, and the front is on that building. A pin in the open belongs to a landmark, unless it is
      // right beside a wall.
      const home = this.near(shop.at).map((k) => k.b);
      let best = home.length ? 20 : 3, to: Path | undefined, s = 0;
      for (const f of faces) {
        if (f.path.length < SHORT) continue;
        const m = f.path.at(f.path.length / 2);
        if (Math.hypot(m[0] - shop.at[0], m[1] - shop.at[1]) > f.path.length + best) continue; // too far off to matter
        for (let i = 0; i < f.looks.length; i++) {
        const street = f.looks[i];
        if (!street) continue;
        const at = f.path.at((i + 0.5) * f.step), d = Math.hypot(at[0] - shop.at[0], at[1] - shop.at[1]) + (shop.street && shop.street !== street.name ? 10 : 0) + (home.length && !home.includes(f.b) ? 10 : 0);
          if (d < best) { best = d; to = f.path; s = (i + 0.5) * f.step; }
        }
      }
      if (to) mine.set(to, [...(mine.get(to) ?? []), { s, d: best, shop }]);
    }
    const large = city.shops.filter((s) => s.area).map((s) => ({ s, box: bounds(s.area!, 2) }));
    for (const f of faces) {
      const q = bounds(f.path.pts, 0);
      this.divide(f.b, f.path, f.looks, f.step, mine.get(f.path) ?? [], large.filter(({ box: b }) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]).map((l) => l.s));
    }
    this.corners();
    this.signs();
  }

  /** Short pieces of wall at a corner carry on from the house beside them. */
  private corners() {
    const ends = new Map<string, House[]>(), key = (b: Building, p: Pt) => `${b.id} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const add = (h: House) => { for (const p of [h.s0 < 0.01 ? h.path.pts[0] : undefined, h.s1 > h.path.length - 0.01 ? h.path.pts.at(-1) : undefined]) if (p) ends.set(key(h.b, p), [...(ends.get(key(h.b, p)) ?? []), h]); };
    let left = this.houses.filter((h) => h.path.length < SHORT);
    this.houses.filter((h) => h.path.length >= SHORT && h.street).forEach(add);
    for (let pass = 0; pass < 6 && left.length; pass++) {
      const done: House[] = [];
      for (const h of left) {
        const by = [h.path.pts[0], h.path.pts.at(-1)!].flatMap((p) => ends.get(key(h.b, p)) ?? [])[0];
        if (!by) continue;
        Object.assign(h, { seed: by.seed, row: by.row, street: h.street && by.street });
        const at = by.path.pts[0] === h.path.pts.at(-1) ? by.units[0] : by.units.at(-1);
        h.units = h.units.map((u) => (u.open ? u : { ...u, shop: at?.shop, quiet: true }));
        done.push(h);
      }
      done.forEach(add);
      left = left.filter((h) => !done.includes(h));
    }
  }

  /** A shop with an outline has walls on several sides. Its name goes on two of them at most: its own street, then the longest. */
  private signs() {
    const by = new Map<Shop, Map<Path, { units: Unit[]; score: number }>>();
    for (const h of this.houses) for (const u of h.units) {
      if (!u.shop?.area || u.quiet) continue;
      const walls = by.get(u.shop) ?? by.set(u.shop, new Map()).get(u.shop)!, w = walls.get(h.path) ?? walls.set(h.path, { units: [], score: h.street!.name === u.shop.street ? 1000 : 0 }).get(h.path)!;
      w.units.push(u);
      w.score += u.s1 - u.s0;
    }
    for (const walls of by.values()) for (const w of [...walls.values()].sort((a, b) => b.score - a.score).slice(2)) for (const u of w.units) u.quiet = true;
  }

  top(b: Building, p: Pt) { return this.known.get(b)!.top(p); }
  /** Where the wall starts at a point just inside it: the ground, or the ceiling of a yard. */
  from(b: Building, p: Pt) { return opens(b, p) ? this.known.get(b)!.from : -Infinity; }

  private near([x, y]: Pt) {
    return (this.cells.get(cell(x, y)) ?? []).filter((k) => x > k.box[0] && x < k.box[2] && y > k.box[1] && y < k.box[3] && k.b.polys.some((p) => inside([x, y], p)));
  }

  private covered(p: Pt) { return this.near(p).length > 0; }

  /** The highest wall top over a point, or -Infinity in the open. */
  over(p: Pt) { return this.near(p).reduce((z, k) => Math.max(z, k.top(p)), -Infinity); }

  /** Walks out from the wall to the first named street, unless something stands in the way. */
  private look(path: Path, s: number, named: Near[]) {
    for (let d = 0.7; d < 13; d += 1.2) {
      const p = path.at(s, d);
      if (this.covered(p)) return;
      let best: Street | undefined, off = 1.5;
      for (const { s: t, box } of named) { if (p[0] < box[0] || p[0] > box[2] || p[1] < box[1] || p[1] > box[3]) continue; const o = distance(p, t.line) - t.w / 2; if (o < off) { off = o; best = t; } }
      if (best) return best.roofed || this.closed.includes(best.name) ? undefined : best;
    }
  }

  private divide(b: Building, path: Path, looks: (Street | undefined)[], step: number, shops: { s: number; d: number; shop: Shop }[], large: Shop[]) {
    // Stretches that look onto one street (or none).
    for (let i = 0, j = 0; i < looks.length; i = j) {
      while (j < looks.length && looks[j]?.name === looks[i]?.name) j++;
      const s0 = i * step, s1 = j * step, street = looks[i], seed = (k: number) => { const v = Math.sin((b.id % 9973) * 12.9898 + s0 * 7.233 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      if (!street) { this.house(b, path, s0, s1, [], undefined, seed(1)); continue; }

      // Shops with an outline take the wall in front of it. The others share out what is left.
      const taken: (Unit & { open: boolean })[] = [], n = Math.ceil((s1 - s0) / 0.25), w = (s1 - s0) / n;
      for (let k = 0; k < n; k++) {
        const s = s0 + (k + 0.5) * w, p = path.at(s, -1.8), last = taken.at(-1);
        // Nothing stands across the mouth of a yard.
        const open = [-0.2, 0, 0.2].some((e) => opens(b, path.at(s + e, -0.4))), shop = open ? undefined : large.find((l) => inRing(...p, l.area!));
        if (last && last.shop === shop && last.open === open) last.s1 = s + w / 2;
        else taken.push({ s0: s - w / 2, s1: s + w / 2, shop, open });
      }
      const units = taken.flatMap((t) => t.open ? [{ s0: t.s0, s1: t.s1, open: true }] : (t.shop && (t.s1 - t.s0 > 2.5 || path.length < SHORT) ? this.step(path, t) : share(t.s0, t.s1, shops.filter((x) => x.s >= t.s0 && x.s < t.s1), seed)));

      // Houses: whole units together, up to about 14 m. A building with a known number of bays is one house.
      const limit = (b.bays && street.name === b.main) || big(b) ? Infinity : s1 - s0 < 19 ? 19 : 10 + seed(2) * 5;
      // A jump in the height of the wall is a new house too.
      const top = this.known.get(b)!.top, tall = units.map((u) => top(path.at((u.s0 + u.s1) / 2)));
      let from = 0;
      for (let k = 1; k <= units.length; k++) if (k === units.length || units[k].s1 - units[from].s0 > limit || Math.abs(tall[k] - tall[k - 1]) > 1.8) { this.house(b, path, units[from].s0, units[k - 1].s1, units.slice(from, k), street, seed(k + 3)); from = k; }
    }
  }

  /** A long shopfront on a slope goes down it in steps. */
  private step(path: Path, u: Unit): Unit[] {
    const [a, b] = [u.s0, u.s1].map((s) => this.height(...path.at(s, 0.5))), n = Math.max(1, Math.ceil(Math.abs(a - b) / 0.45), Math.round((u.s1 - u.s0) / 15)), w = (u.s1 - u.s0) / n;
    return Array.from({ length: n }, (_, i) => ({ s0: u.s0 + i * w, s1: u.s0 + (i + 1) * w, shop: u.shop, quiet: i % 3 !== (n > 2 ? 1 : 0) }));
  }

  private house(b: Building, path: Path, s0: number, s1: number, units: Unit[], street: Street | undefined, seed: number) {
    const { top } = this.known.get(b)!;
    // Not quite the lowest point: a single dip should not take a storey off the whole house.
    const n = Math.max(3, Math.ceil((s1 - s0) / 0.75)), tops = Array.from({ length: n + 1 }, (_, i) => top(path.at(s0 + ((s1 - s0) * i) / n))).sort((p, q) => p - q);
    const row = !!street && (!!b.mixed || (s1 - s0 < path.length - 0.5 && !b.tint && !b.material && !b.name));
    this.houses.push({ b, path, s0, s1, units, street, top: tops[Math.floor(n * 0.2)], seed, row });
  }
}

/** A wall shorter than this is part of a corner. */
const SHORT = 2.5;

/** One straight wall looks onto one street, unless it is long. This stops a side street from claiming the end of a front. */
export function settle(looks: (Street | undefined)[], step: number) {
  for (;;) {
    const parts: { from: number; to: number; street?: Street }[] = [];
    looks.forEach((s, i) => { const p = parts.at(-1); if (p && p.street?.name === s?.name) p.to = i + 1; else parts.push({ from: i, to: i + 1, street: s }); });
    const size = (p?: { from: number; to: number; street?: Street }) => (p?.street ? p.to - p.from : 0);
    const k = parts.findIndex((p, i) => p.street && size(p) * step < 12 && Math.max(size(parts[i - 1]), size(parts[i + 1])) >= size(p));
    if (k < 0) return looks;
    const by = size(parts[k - 1]) >= size(parts[k + 1]) ? parts[k - 1] : parts[k + 1];
    looks = looks.map((s, i) => (i >= parts[k].from && i < parts[k].to ? by.street : s));
  }
}

/** Modern blocks, which have one front however long it is. */
export const big = (b: Building) => b.use === "parking" || b.windows === "strip" || /^(concrete|glass)$/.test(b.material ?? "") || /Trinity Leeds|The Light|Broadgate|Marriott|easyHotel/.test(b.name ?? "");

/** Shares a length of wall between shops: each gets the ground round it, from 3.6 to 9 m. Gaps become unnamed units. */
export function share(s0: number, s1: number, shops: { s: number; d: number; shop: Shop }[], seed: (k: number) => number): Unit[] {
  // Shops stacked behind each other cannot all have a front. The nearest to the wall wins.
  const kept: typeof shops = [], room = Math.max(1, Math.floor((s1 - s0) / 3.6));
  for (const x of [...shops].sort((a, b) => a.d - b.d)) if (kept.length < room && !kept.some((k) => k.shop.name === x.shop.name)) kept.push(x);
  kept.sort((a, b) => a.s - b.s);
  // Push the fronts apart until each has 3.6 m.
  const mid = kept.map((k) => k.s), M = 3.6;
  for (let i = 0; i < mid.length; i++) mid[i] = Math.max(mid[i], (i ? mid[i - 1] + M : s0 + M / 2));
  for (let i = mid.length - 1; i >= 0; i--) mid[i] = Math.min(mid[i], i < mid.length - 1 ? mid[i + 1] - M : s1 - M / 2);
  const out: Unit[] = [];
  const gap = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / (5 + seed(out.length + 20) * 2.5))); for (let i = 0; i < n; i++) out.push({ s0: a + ((b - a) * i) / n, s1: a + ((b - a) * (i + 1)) / n }); };
  let at = s0;
  mid.forEach((m, i) => {
    const next = i < mid.length - 1 ? (m + mid[i + 1]) / 2 : s1;
    let a = Math.max(at, m - 4.5), b = Math.min(next, m + 4.5);
    if (a - at > 3) gap(at, a); else a = at;
    if (next - b < 3) b = next;
    out.push({ s0: a, s1: b, shop: kept[i].shop });
    at = b;
  });
  if (s1 - at > 0.05) gap(at, s1);
  return out;
}
