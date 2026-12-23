import type { Height } from "../city/ground.ts";
import type { Poly, Pt } from "../city/types.ts";
import { inRing } from "./walls.ts";

/** A place to stand that is not the ground. `apart` marks one that has another floor over or under it, such as a balcony or a stair. */
export type Floor = { poly: Poly; z: number | Height; apart?: boolean };

/** The most that a walker steps up in one go. */
const STEP = 0.6;
const over = (x: number, y: number, [o, ...holes]: Poly) => inRing(x, y, o) && !holes.some((h) => inRing(x, y, h));

const CELL = 16;
const cellKey = (i: number, j: number) => i * 4096 + j;
type Box = [number, number, number, number];
type IndexedFloor = Floor & { box: Box };
type IndexedPit = { ring: Pt[]; box: Box };

/** All the heights at which someone can stand. */
export class Levels {
  ground: Height;
  private floors = new Map<number, IndexedFloor[]>();
  private pits = new Map<number, IndexedPit[]>();

  /** `pits` are holes in the ground, where only floors count. */
  constructor(ground: Height, floors: Floor[] = [], pits: Pt[][] = []) {
    this.ground = ground;
    this.put(floors, pits);
  }

  private index<T extends { box: Box }>(map: Map<number, T[]>, item: T) {
    const i0 = Math.floor(item.box[0] / CELL), i1 = Math.floor(item.box[2] / CELL);
    const j0 = Math.floor(item.box[1] / CELL), j1 = Math.floor(item.box[3] / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = cellKey(i, j), list = map.get(k);
      if (list) list.push(item);
      else map.set(k, [item]);
    }
  }

  /** Puts in the floors of another tile. */
  put(floors: Floor[], pits: Pt[][] = []) {
    for (const ring of pits) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      this.index(this.pits, { ring, box: [x0, y0, x1, y1] });
    }
    for (const f of floors) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of f.poly[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      this.index(this.floors, { ...f, box: [x0, y0, x1, y1] });
    }
  }

  /** The heights at one place: the one that you come to from the street first, if there is one, then those that stand apart from it. */
  all(x: number, y: number) {
    const k = cellKey(Math.floor(x / CELL), Math.floor(y / CELL));
    const pits = this.pits.get(k);
    let main = pits?.some((p) => x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3] && inRing(x, y, p.ring)) ? -Infinity : this.ground(x, y);
    const apart: number[] = [];
    const floors = this.floors.get(k);
    if (floors) for (const f of floors) {
      if (x < f.box[0] || x > f.box[2] || y < f.box[1] || y > f.box[3] || !over(x, y, f.poly)) continue;
      const z = typeof f.z === "number" ? f.z : f.z(x, y);
      if (f.apart) apart.push(z);
      else main = Math.max(main, z);
    }
    return { main: main === -Infinity ? undefined : main, apart };
  }

  /** The height to stand at, for someone who comes from height `from`: the highest that they can step on to. */
  at = (x: number, y: number, from?: number) => {
    const { main, apart } = this.all(x, y);
    if (!apart.length) return main ?? this.ground(x, y);
    if (from === undefined) return main ?? Math.max(...apart);
    const every = main === undefined ? apart : [main, ...apart], near = every.filter((z) => z <= from + STEP);
    return near.length ? Math.max(...near) : Math.min(...every);
  };
}
