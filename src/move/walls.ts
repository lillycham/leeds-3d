import type { City, Poly, Pt } from "../city/types.ts";
import type { Levels } from "./levels.ts";
import type { Cut } from "./slice.ts";

type Seg = [ax: number, ay: number, bx: number, by: number, floor?: number];
type Solid = { poly: Poly; box: [number, number, number, number]; /** Water stops only those who are down beside it, not on a bridge. */ water?: boolean };
const CELL = 4, SOLID_CELL = 16;
const key = (i: number, j: number) => i * 4096 + j;

export const inRing = (x: number, y: number, r: Pt[]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

function nearest([ax, ay, bx, by]: Seg, x: number, y: number): Pt {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return [ax + t * dx, ay + t * dy];
}

/** The furthest that a walker drops in one step. Past this, an edge stops them like a wall. */
const DROP = 0.8;
/** A wall belongs to the floor underfoot if their heights are this close. It is less than knee height, so a stair does not block itself. */
const NEAR = 0.35;

/** What a walker can and cannot pass through, on every floor. */
export class Walls {
  private segs = new Map<number, Seg[]>();
  private solids = new Map<number, Solid[]>();
  board: City["board"];
  private levels?: Levels;
  /** The height that the last walk() ended at. */
  z = 0;

  constructor(city: City, extra: Poly[] = [], lines: Cut[] = [], levels?: Levels) {
    this.levels = levels;
    this.board = city.board;
    this.put(city, extra, lines);
  }

  /** Puts in another tile. The board grows to hold it. */
  put(city: City, extra: Poly[] = [], lines: Cut[] = []) {
    const [a, b] = [this.board, city.board];
    this.board = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    const trunks = city.trees.map(([x, y]): Poly => [[[x - 0.2, y - 0.2], [x + 0.2, y - 0.2], [x + 0.2, y + 0.2], [x - 0.2, y + 0.2]]]);
    for (const poly of [...city.buildings.flatMap((b) => b.low ?? b.polys), ...trunks, ...extra]) {
      const xs = poly[0].map((p) => p[0]), ys = poly[0].map((p) => p[1]);
      this.addSolid({ poly, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      for (const r of poly) r.forEach((p, i) => this.add([...p, ...r[(i + 1) % r.length]]));
    }
    for (const [a, b, floor] of lines) this.add([...a, ...b, floor]);
    for (const poly of city.water ?? []) this.addSolid({ poly, water: true, box: [Math.min(...poly[0].map((p) => p[0])), Math.min(...poly[0].map((p) => p[1])), Math.max(...poly[0].map((p) => p[0])), Math.max(...poly[0].map((p) => p[1]))] });
  }

  private addSolid(s: Solid) {
    const i0 = Math.floor(s.box[0] / SOLID_CELL), i1 = Math.floor(s.box[2] / SOLID_CELL);
    const j0 = Math.floor(s.box[1] / SOLID_CELL), j1 = Math.floor(s.box[3] / SOLID_CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j), at = this.solids.get(k);
      if (at) at.push(s);
      else this.solids.set(k, [s]);
    }
  }

  private add(s: Seg) {
    const i0 = Math.floor(Math.min(s[0], s[2]) / CELL), i1 = Math.floor(Math.max(s[0], s[2]) / CELL);
    const j0 = Math.floor(Math.min(s[1], s[3]) / CELL), j1 = Math.floor(Math.max(s[1], s[3]) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j), at = this.segs.get(k);
      if (at) at.push(s);
      else this.segs.set(k, [s]);
    }
  }

  private *near(x: number, y: number, z: number) {
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL);
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const s of this.segs.get(key(i + p, j + q)) ?? []) if (s[4] === undefined || Math.abs(s[4] - z) < NEAR) yield s;
  }

  /** True if a walker of radius r fits at this spot. */
  free(x: number, y: number, r: number, z = this.levels?.at(x, y) ?? 0) {
    const [x0, y0, x1, y1] = this.board;
    if (x < x0 + r || x > x1 - r || y < y0 + r || y > y1 - r) return false;
    for (const s of this.near(x, y, z)) {
      const [px, py] = nearest(s, x, y);
      if (Math.hypot(x - px, y - py) < r) return false;
    }
    const near = this.solids.get(key(Math.floor(x / SOLID_CELL), Math.floor(y / SOLID_CELL)));
    return !near?.some(({ poly: [o, ...hs], box, water }) =>
      x > box[0] && x < box[2] && y > box[1] && y < box[3] && inRing(x, y, o) && !hs.some((h) => inRing(x, y, h)) && !(water && z > (this.levels?.ground(x, y) ?? 0) + 1));
  }

  /** Walks from a spot by (dx, dy), sliding along anything in the way. */
  walk([x, y]: Pt, dx: number, dy: number, r: number, z = this.levels?.at(x, y) ?? 0): Pt {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.5))); // short steps cannot jump a wall
    for (let k = 0; k < n; k++) {
      let nx = x + dx / n, ny = y + dy / n;
      for (let pass = 0; pass < 3; pass++)
        for (const s of this.near(nx, ny, z)) {
          const [px, py] = nearest(s, nx, ny), d = Math.hypot(nx - px, ny - py);
          if (d < r && d > 1e-9) { nx = px + ((nx - px) / d) * r; ny = py + ((ny - py) / d) * r; }
        }
      const next = this.levels?.at(nx, ny, z) ?? 0;
      if (next < z - DROP || !this.free(nx, ny, r * 0.98, next)) break; // at an edge, or wedged in a corner
      x = nx; y = ny; z = next;
    }
    this.z = z;
    return [x, y];
  }

  /** The closest spot with room to stand, searching outwards. */
  spot([x, y]: Pt, r: number): Pt | undefined {
    if (this.free(x, y, r)) return [x, y];
    for (let d = 0.5; d < 60; d += 0.5)
      for (let k = 0, n = Math.ceil(d * 8); k < n; k++) {
        const a = (k / n) * Math.PI * 2, p: Pt = [x + d * Math.cos(a), y + d * Math.sin(a)];
        if (this.free(...p, r)) return p;
      }
  }
}
