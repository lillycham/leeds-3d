import { FrontSide, Mesh, type Object3D } from "three";
import type { Height } from "../city/ground.ts";
import type { Pt } from "../city/types.ts";
import { Levels } from "./levels.ts";

/** Knee, waist and eye. Anything lower is a step. */
export const BODY = [0.5, 1, 1.65];

/** A line that stops a walker. Where floors lie over each other it has the height of the floor that it belongs to. */
export type Cut = [a: Pt, b: Pt, floor?: number];

/** Cuts models across at each height above the ground. At body height this makes a walker stop at what is drawn, not only at the outline on the map. */
export function slice(objects: Object3D[], standing: Height | Levels, levels = BODY): Cut[][] {
  const stand = standing instanceof Levels ? standing : new Levels(standing);
  const out = levels.map((): Cut[] => []), seen = new Set<string>();
  for (const object of objects) object.traverse((o) => {
    if (!(o instanceof Mesh) || Array.isArray(o.material) || o.material.transparent || o.material.side !== FrontSide) return;
    const p = o.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i += 3) {
      const t = [0, 1, 2].map((k) => [p.getX(i + k), -p.getZ(i + k), p.getY(i + k)]); // back to city x, y, up
      const low = Math.min(t[0][2], t[1][2], t[2][2]), high = Math.max(t[0][2], t[1][2], t[2][2]);
      if (high - low < 0.02) continue;
      const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3;
      const nx = (t[1][1] - t[0][1]) * (t[2][2] - t[0][2]) - (t[1][2] - t[0][2]) * (t[2][1] - t[0][1]);
      const ny = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]), l = Math.hypot(nx, ny);
      if (l < 1e-6) continue;
      // Measure from the higher side, so the edge of a raised floor is not a wall to someone who stands on it.
      const [dx, dy] = [(nx / l) * 0.15, (ny / l) * 0.15], sides = [stand.all(x + dx, y + dy), stand.all(x - dx, y - dy)];
      const every = sides.flatMap((s) => (s.main === undefined ? s.apart : [s.main, ...s.apart])), many = sides.some((s) => s.apart.length);
      const feet = every.filter((v, i) => !every.some((w, j) => (w > v && w - v < 0.6) || (w === v && j < i)));
      for (const foot of feet) for (const [n, level] of levels.entries()) {
        const z = foot + level;
        if (z <= low || z >= high) continue;
        const cut = [0, 1, 2].flatMap((k): Pt[] => {
          const a = t[k], b = t[(k + 1) % 3];
          if (a[2] > z === b[2] > z) return [];
          const f = (z - a[2]) / (b[2] - a[2]);
          return [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]];
        });
        if (cut.length < 2 || Math.hypot(cut[0][0] - cut[1][0], cut[0][1] - cut[1][1]) < 0.01) continue;
        const id = n + (many ? foot.toFixed(1) : "") + cut.map((q) => q.map((v) => v.toFixed(2)).join()).sort().join("|");
        if (!seen.has(id)) { seen.add(id); out[n].push(many ? [cut[0], cut[1], foot] : [cut[0], cut[1]]); }
      }
    }
  });
  return out;
}
