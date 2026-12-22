import { Mesh, type Object3D } from "three";

type Tri = { p: number[][]; n: number[]; size: number; col: number[]; from: string; met: number };
export type Clash = { at: number[]; area: number; facing: number[]; between: string; colours: string };

/** Finds faces that lie in the same plane, face the same way, overlap, and differ in colour: the ones that flicker. */
export function clashes(parts: { name: string; object: Object3D }[], gap = 0.002, least = 0.01): Clash[] {
  const cells = new Map<number, Tri[]>(), all: Tri[] = [];
  for (const { name, object } of parts) {
    object.updateMatrixWorld(true);
    object.traverse((o) => {
      if (!(o instanceof Mesh) || Array.isArray(o.material) || o.material.transparent || !o.geometry.getAttribute("color")) return;
      const g = o.geometry, v = g.getAttribute("position"), c = g.getAttribute("color");
      for (let i = 0; i < v.count; i += 3) {
        const p = [0, 1, 2].map((k) => [v.getX(i + k), v.getY(i + k), v.getZ(i + k)]);
        const a = p[1].map((x, k) => x - p[0][k]), b = p[2].map((x, k) => x - p[0][k]);
        const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
        if (l < 1e-5) continue;
        const u = n.map((x) => x / l), col = [0, 1, 2].map((k) => (c.getComponent(i, k) + c.getComponent(i + 1, k) + c.getComponent(i + 2, k)) / 3);
        all.push({ p, n: u, size: l, col, from: name, met: -1 });
      }
    });
  }
  // Faces are filed by place and by lean, so each one meets only the few that could share its plane.
  const lean = (n: number[], wide: boolean) => n.reduce((ids: number[], v) => {
    const r = Math.round(v * 4), e = v * 4 - r;
    return wide && Math.abs(e) > 0.4 ? ids.flatMap((x) => [x * 16 + r + 8, x * 16 + r + 8 + Math.sign(e)]) : ids.map((x) => x * 16 + r + 8);
  }, [0]);
  const S = 2, found = new Map<string, Clash>();
  for (const [me, t] of all.entries()) {
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(...t.p.map((q) => q[k])) / S)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(...t.p.map((q) => q[k])) / S));
    if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 600) continue; // very large faces: compared from the other side
    const around = lean(t.n, true), own = lean(t.n, false)[0];
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      const key = (((i + 512) * 1024 + k + 512) * 256 + j + 128) * 4096;
      for (const l of around) for (const o of cells.get(key + l) ?? []) {
        if (o.met === me) continue;
        o.met = me;
        // The same colour first: it is quick, and most pairs are letters of one word.
        if (Math.abs(t.col[0] - o.col[0]) < 0.02 && Math.abs(t.col[1] - o.col[1]) < 0.02 && Math.abs(t.col[2] - o.col[2]) < 0.02) continue;
        if (Math.abs(t.n[0] * (o.p[0][0] - t.p[0][0]) + t.n[1] * (o.p[0][1] - t.p[0][1]) + t.n[2] * (o.p[0][2] - t.p[0][2])) > 0.05) continue;
        if (t.n[0] * o.n[0] + t.n[1] * o.n[1] + t.n[2] * o.n[2] < 0.9999) continue;
        // Measure the gap where they are, with the normal of the larger one: a small normal is not exact.
        const [big, small] = t.size > o.size ? [t, o] : [o, t];
        if (small.p.some((q) => Math.abs(big.n.reduce((s, n, k) => s + n * (q[k] - big.p[0][k]), 0)) > gap)) continue;
        const area = overlap(t, o);
        if (area < least) continue;
        const at = [0, 1, 2].map((q) => (t.p[0][q] + t.p[1][q] + t.p[2][q]) / 3), id = `${at.map((x) => Math.round(x / 2)).join()}|${t.n.map((x) => x.toFixed(1)).join()}`;
        const old = found.get(id);
        if (old) old.area += area;
        else found.set(id, { at, area, facing: t.n, between: [t.from, o.from].sort().join(" / "), colours: [t, o].map((x) => x.col.map((v) => v.toFixed(2)).join(" ")).join(" on ") });
      }
      const here = cells.get(key + own);
      if (here) here.push(t); else cells.set(key + own, [t]);
    }
  }
  return [...found.values()].sort((a, b) => b.area - a.area);
}

/** Area that two triangles in one plane share. */
function overlap(a: Tri, b: Tri) {
  const drop = [0, 1, 2].reduce((m, k) => (Math.abs(a.n[k]) > Math.abs(a.n[m]) ? k : m), 0), [i, j] = [0, 1, 2].filter((k) => k !== drop);
  const flat = (t: Tri) => { const q = t.p.map((p) => [p[i], p[j]]); return signed(q) < 0 ? q.reverse() : q; };
  let poly = flat(a);
  const c = flat(b);
  for (let k = 0; k < 3 && poly.length; k++) {
    const [p, q] = [c[k], c[(k + 1) % 3]], side = (x: number[]) => (q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0]), out: number[][] = [];
    poly.forEach((x, m) => {
      const y = poly[(m + 1) % poly.length], s = side(x), t = side(y);
      if (s >= 0) out.push(x);
      if (s > 0 !== t > 0 && Math.abs(s - t) > 1e-12) out.push([x[0] + ((y[0] - x[0]) * s) / (s - t), x[1] + ((y[1] - x[1]) * s) / (s - t)]);
    });
    poly = out;
  }
  return poly.length > 2 ? Math.abs(signed(poly)) / Math.abs(a.n[drop]) : 0;
}
const signed = (q: number[][]) => q.reduce((s, p, k) => { const r = q[(k + 1) % q.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0) / 2;
