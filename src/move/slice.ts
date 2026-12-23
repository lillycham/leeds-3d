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
      const ax = p.getX(i), ay = -p.getZ(i), az = p.getY(i);
      const bx = p.getX(i + 1), by = -p.getZ(i + 1), bz = p.getY(i + 1);
      const cx = p.getX(i + 2), cy = -p.getZ(i + 2), cz = p.getY(i + 2);
      const low = Math.min(az, bz, cz), high = Math.max(az, bz, cz);
      if (high - low < 0.02) continue;
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), l = Math.hypot(nx, ny);
      if (l < 1e-6) continue;
      const x = (ax + bx + cx) / 3, y = (ay + by + cy) / 3;
      // Measure from the higher side, so the edge of a raised floor is not a wall to someone who stands on it.
      const dx = (nx / l) * 0.15, dy = (ny / l) * 0.15;
      const s0 = stand.all(x + dx, y + dy), s1 = stand.all(x - dx, y - dy);
      const every = [...(s0.main === undefined ? [] : [s0.main]), ...s0.apart, ...(s1.main === undefined ? [] : [s1.main]), ...s1.apart];
      const many = s0.apart.length > 0 || s1.apart.length > 0;
      const feet = every.filter((v, idx) => !every.some((w, j) => (w > v && w - v < 0.6) || (w === v && j < idx)));
      for (const foot of feet) for (let n = 0; n < levels.length; n++) {
        const z = foot + levels[n];
        if (z <= low || z >= high) continue;
        const cut: Pt[] = [];
        if (az > z !== bz > z) { const f = (z - az) / (bz - az); cut.push([ax + (bx - ax) * f, ay + (by - ay) * f]); }
        if (bz > z !== cz > z) { const f = (z - bz) / (cz - bz); cut.push([bx + (cx - bx) * f, by + (cy - by) * f]); }
        if (cz > z !== az > z) { const f = (z - cz) / (az - cz); cut.push([cx + (ax - cx) * f, cy + (ay - cy) * f]); }
        if (cut.length < 2 || Math.hypot(cut[0][0] - cut[1][0], cut[0][1] - cut[1][1]) < 0.01) continue;
        const id = n + (many ? foot.toFixed(1) : "") + cut.map((q) => q.map((v) => v.toFixed(2)).join()).sort().join("|");
        if (!seen.has(id)) { seen.add(id); out[n].push(many ? [cut[0], cut[1], foot] : [cut[0], cut[1]]); }
      }
    }
  });
  return out;
}
