import type { Height } from "../city/ground.ts";
import type { Poly, Pt } from "../city/types.ts";
import { inRing } from "./walls.ts";

/** A place to stand that is not the ground. `apart` marks one that has another floor over or under it, such as a balcony or a stair. */
export type Floor = { poly: Poly; z: number | Height; apart?: boolean };

/** The most that a walker steps up in one go. */
const STEP = 0.6;
const over = (x: number, y: number, [o, ...holes]: Poly) => inRing(x, y, o) && !holes.some((h) => inRing(x, y, h));

/** All the heights at which someone can stand. */
export class Levels {
  ground: Height;
  private floors: (Floor & { box: [number, number, number, number] })[];
  private pits: Pt[][];

  /** `pits` are holes in the ground, where only floors count. */
  constructor(ground: Height, floors: Floor[] = [], pits: Pt[][] = []) {
    this.ground = ground;
    this.pits = [];
    this.floors = [];
    this.put(floors, pits);
  }

  /** Puts in the floors of another tile. */
  put(floors: Floor[], pits: Pt[][] = []) {
    this.pits.push(...pits);
    this.floors.push(...floors.map((f) => { const xs = f.poly[0].map((p) => p[0]), ys = f.poly[0].map((p) => p[1]); return { ...f, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] } as Floor & { box: [number, number, number, number] }; }));
  }

  /** The heights at one place: the one that you come to from the street first, if there is one, then those that stand apart from it. */
  all(x: number, y: number) {
    let main = this.pits.some((p) => inRing(x, y, p)) ? -Infinity : this.ground(x, y);
    const apart: number[] = [];
    for (const f of this.floors) {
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
