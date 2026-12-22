import { BufferGeometry, Color, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { Poly, Pt } from "./types.ts";

type Height = number | ((p: Pt) => number);
const at = (h: Height, p: Pt) => (typeof h === "number" ? h : h(p));

/** True at a real corner, false along a curve or a straight wall. */
function turns(r: Pt[], i: number) {
  const o = r[(i + r.length - 1) % r.length], p = r[i], q = r[(i + 1) % r.length];
  const t = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]);
  return Math.abs(Math.sin(t)) > 0.35 || Math.cos(t) < 0;
}

/** Collects flat-shaded faces and ink lines. City x/y/up becomes three's x/-z/y. */
export class Sheet {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  lines: number[] = [];

  tri(a: number[], b: number[], c: number[], col: Color, shade: [number, number, number] = [1, 1, 1]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    [a, b, c].forEach((p, i) => {
      this.pos.push(p[0], p[2], -p[1]);
      this.nor.push(n[0] / l, n[2] / l, -n[1] / l);
      this.col.push(col.r * shade[i], col.g * shade[i], col.b * shade[i]);
    });
  }

  line(a: number[], b: number[]) {
    this.lines.push(a[0], a[2], -a[1], b[0], b[2], -b[1]);
  }

  cap(poly: Poly, h: Height, col: Color, down = false) {
    const [o, ...hs] = poly.map((r) => r.map(([x, y]) => new Vector2(x, y)));
    const pts = poly.flat();
    for (const [i, j, k] of ShapeUtils.triangulateShape(o, hs)) {
      const [a, b, c] = [i, j, k].map((n) => [...pts[n], at(h, pts[n])]);
      const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      if (up !== down) this.tri(a, b, c, col);
      else this.tri(a, c, b, col);
    }
  }

  /** Walls round every ring. Outer rings run anticlockwise, so faces point out. */
  walls(poly: Poly, z0: number, z1: Height, col: Color, foot = 0.86) {
    for (const r of poly)
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        const tp = at(z1, p), tq = at(z1, q);
        const a = [...p, z0], b = [...q, z0], c = [...q, tq], d = [...p, tp];
        this.tri(a, b, c, col, [foot, foot, 1]);
        if (tp > z0) this.tri(a, c, d, col, [foot, 1, 1]);
        this.line(d, c);
        if (turns(r, i)) this.line(a, d);
      });
  }

  /** Ink on the upright corners only, for walls drawn some other way. */
  corners(poly: Poly, z0: number, top: (p: Pt) => number) {
    for (const r of poly) r.forEach((p, i) => { if (turns(r, i)) this.line([...p, z0], [...p, top(p)]); });
  }

  mesh() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.col, 3));
    return g;
  }
  edges() {
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(this.lines, 3));
  }
}

/** Splits a polygon's rings along the line n·p = c. Fine for simple footprints; holes stay with the side they are on. */
export function split(poly: Poly, n: Pt, c: number): Poly[] {
  const side = (sign: number): Poly => {
    const cut = (r: Pt[]) => {
      const out: Pt[] = [];
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        const dp = sign * (p[0] * n[0] + p[1] * n[1] - c), dq = sign * (q[0] * n[0] + q[1] * n[1] - c);
        if (dp >= 0) out.push(p);
        if (dp > 0 !== dq > 0 && Math.abs(dp - dq) > 1e-6) {
          const t = dp / (dp - dq);
          out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      });
      return out;
    };
    return poly.map(cut).filter((r) => r.length > 2);
  };
  return [side(1), side(-1)].filter((p) => p.length);
}
