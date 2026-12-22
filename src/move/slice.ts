import { FrontSide, Mesh, type Object3D } from "three";
import type { Height } from "../city/ground.ts";
import type { Pt } from "../city/types.ts";

/** Knee, waist and eye. Anything lower is a step. */
export const BODY = [0.5, 1, 1.65];

/** Cuts models across at each height above the ground. At body height this makes a walker stop at what is drawn, not only at the outline on the map. */
export function slice(objects: Object3D[], standing: Height, levels = BODY): [Pt, Pt][][] {
  const out = levels.map((): [Pt, Pt][] => []), seen = new Set<string>();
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
      const [dx, dy] = [(nx / l) * 0.15, (ny / l) * 0.15], foot = Math.max(standing(x + dx, y + dy), standing(x - dx, y - dy));
      for (const [n, level] of levels.entries()) {
        const z = foot + level;
        if (z <= low || z >= high) continue;
        const cut = [0, 1, 2].flatMap((k): Pt[] => {
          const a = t[k], b = t[(k + 1) % 3];
          if (a[2] > z === b[2] > z) return [];
          const f = (z - a[2]) / (b[2] - a[2]);
          return [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]];
        });
        if (cut.length < 2 || Math.hypot(cut[0][0] - cut[1][0], cut[0][1] - cut[1][1]) < 0.01) continue;
        const id = n + cut.map((q) => q.map((v) => v.toFixed(2)).join()).sort().join("|");
        if (!seen.has(id)) { seen.add(id); out[n].push([cut[0], cut[1]]); }
      }
    }
  });
  return out;
}
