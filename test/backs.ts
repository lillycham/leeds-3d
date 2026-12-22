import { FrontSide, Mesh, type Object3D } from "three";
import type { Pt } from "../src/city/types.ts";

type Tri = { a: number[]; u: number[]; v: number[]; n: number[]; seen: number };
export type Back = { from: number[]; at: number[]; times: number };

type Look = { spots?: Pt[]; floor?: (x: number, y: number) => number;  eye?: number; slopes?: number[]; ways?: number; far?: number };

/**
 * Files the model by place, and returns a check that can be run from any height.
 * It stands at each spot, looks all the way round, and finds places where the nearest face shows its back.
 * Card is one-sided, so a back is a hole that you can see through.
 */
export function backs(objects: Object3D[], usual: Pt[], street: (x: number, y: number) => number): (how?: Look) => Back[] {
  const EVEN = 0.002, S = 2, cells = new Map<number, Tri[]>(), key = (i: number, j: number) => (i + 2048) * 4096 + j + 2048;
  for (const object of objects) {
    object.updateMatrixWorld(true);
    object.traverse((o) => {
      if (!(o instanceof Mesh) || Array.isArray(o.material) || o.material.transparent || o.material.side !== FrontSide) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.getAttribute("position").clone().applyMatrix4(o.matrixWorld);
      for (let i = 0; i < p.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [p.getX(i + k), -p.getZ(i + k), p.getY(i + k)]); // back to city x, y, up
        const u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]);
        const t: Tri = { a, u, v, n: [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], seen: -1 };
        const lo = [0, 1].map((k) => Math.floor(Math.min(a[k], b[k], c[k]) / S)), hi = [0, 1].map((k) => Math.floor(Math.max(a[k], b[k], c[k]) / S));
        for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) { const k = key(x, y), at = cells.get(k); if (at) at.push(t); else cells.set(k, [t]); }
      }
    });
  }
  let ray = 0;
  return ({ spots = usual, floor = street, eye = 1.65, slopes = [0, 0.35], ways = 24, far = 45 } = {}) => {
    const found = new Map<string, Back>();
    for (const [x, y] of spots) for (const slope of slopes) for (let w = 0; w < ways; w++) {
      const a = ((w + 0.37) / ways) * 2 * Math.PI, d = [Math.cos(a), Math.sin(a), slope], o = [x, y, floor(x, y) + eye];
      let best = Infinity, back = false;
      ray++;
      // Step from cell to cell along the ray.
      let i = Math.floor(x / S), j = Math.floor(y / S);
      const si = Math.sign(d[0]), sj = Math.sign(d[1]), ti = S / Math.abs(d[0]), tj = S / Math.abs(d[1]);
      let ni = ((si > 0 ? i + 1 : i) * S - x) / d[0], nj = ((sj > 0 ? j + 1 : j) * S - y) / d[1];
      for (let r = 0; r < far && r < best;) {
        for (const t of cells.get(key(i, j)) ?? []) {
          if (t.seen === ray) continue;
          t.seen = ray;
          const dn = d[0] * t.n[0] + d[1] * t.n[1] + d[2] * t.n[2];
          if (Math.abs(dn) < 1e-9) continue;
          const e = [t.a[0] - o[0], t.a[1] - o[1], t.a[2] - o[2]], s = (e[0] * t.n[0] + e[1] * t.n[1] + e[2] * t.n[2]) / dn;
          if (s <= 0.01 || (dn > 0 ? s > best - EVEN : s > best + (back ? EVEN : 0))) continue; // two panels back to back: count the front
          const c = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
          const f = -(c[0] * t.v[0] + c[1] * t.v[1] + c[2] * t.v[2]) / dn, h = (c[0] * t.u[0] + c[1] * t.u[1] + c[2] * t.u[2]) / dn;
          if (f < 0 || h < 0 || f + h > 1) continue;
          best = s;
          back = dn > 0;
        }
        if (ni < nj) { r = ni; ni += ti; i += si; } else { r = nj; nj += tj; j += sj; }
      }
      if (!back || best > far) continue;
      const at = o.map((c, k) => c + d[k] * best);
      if (at[2] < floor(at[0], at[1])) continue; // the ground hides it
      const id = `${Math.round(at[0] / 4)},${Math.round(at[1] / 4)}`, old = found.get(id);
      if (old) old.times++;
      else found.set(id, { from: o, at, times: 1 });
    }
    return [...found.values()].sort((p, q) => q.times - p.times);
  };
}
