// Parts for rooms: card that is told where it is seen from, so that it can not face the wrong way, and figures of marble or gilt.
import type { Color } from "three";
import type { Sheet } from "../city/mesh.ts";
import type { Pt } from "../city/types.ts";
import type { Sheets } from "./classical.ts";
import { at, beam, type Frame, type P2 } from "./kit.ts";

/** A triangle that faces the point `see`. */
export function tri(m: Sheet, a: number[], b: number[], c: number[], col: Color, see: number[]) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (Math.hypot(...n) < 1e-7) return;
  if (n[0] * (see[0] - a[0]) + n[1] * (see[1] - a[1]) + n[2] * (see[2] - a[2]) > 0) m.tri(a, b, c, col); else m.tri(a, c, b, col);
}
/** A four-cornered piece that faces the point `see`. */
export function quad(m: Sheet, a: number[], b: number[], c: number[], d: number[], col: Color, see: number[]) { tri(m, a, b, c, col, see); tri(m, a, c, d, col, see); }

/** The inside of a curved shell: rows of points, each row as long as the one before. */
export function shell(m: Sheet, rows: number[][][], col: Color | ((i: number, j: number) => Color), see: number[] | ((i: number, j: number) => number[]), ink?: Sheet, inked: number[] = []) {
  rows.forEach((r, j) => {
    if (inked.includes(j)) for (let i = 1; i < r.length; i++) ink?.line(r[i - 1], r[i]);
    const up = rows[j + 1];
    if (up) for (let i = 1; i < r.length; i++) quad(m, r[i - 1], r[i], up[i], up[i - 1], typeof col === "function" ? col(i - 1, j) : col, typeof see === "function" ? see(i - 1, j) : see);
  });
}

/** The lining of an opening, along an open line, from depth d0 to d1. It faces a point inside the opening. */
export function lining(m: Sheet, f: Frame, line: P2[], d0: number, d1: number, col: Color, see: P2) {
  const eye = at(f, ...see, (d0 + d1) / 2);
  for (let i = 1; i < line.length; i++) quad(m, at(f, ...line[i - 1], d0), at(f, ...line[i], d0), at(f, ...line[i], d1), at(f, ...line[i - 1], d1), col, eye);
}

/** Points on an arc in a wall, anticlockwise from angle a0 to a1. */
export const arc = (c: number, z: number, r: number, a0 = 0, a1 = Math.PI, n = 16): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = a0 + ((a1 - a0) * i) / n; return [c + r * Math.cos(a), z + r * Math.sin(a)]; });

/** A standing figure in long robes that looks along `turn`, h high. `crown` puts a crown on it, `gown` spreads the skirt, `wings` are for an angel. */
export function figure(m: Sheets, [x, y]: Pt, turn: number, z: number, h: number, col: Color, how: { crown?: boolean; gown?: boolean; wings?: boolean } = {}) {
  const k = h / 1.8, f: Frame = { o: [x, y], t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z }, N = 10, w = how.gown ? 1 : 0.68;
  const parts: [half: number, deep: number, up: number, on: number][] = [[0.44 * w, 0.42 * w, 0, -0.04], [0.4 * w, 0.36 * w, 0.3, -0.03], [0.29 * w + 0.02, 0.24 * w, 0.75, 0], [0.17, 0.13, 1.02, 0], [0.21, 0.15, 1.28, 0.02], [0.22, 0.12, 1.42, 0], [0.07, 0.07, 1.5, 0], [0.07, 0.07, 1.55, 0.01], [0.105, 0.115, 1.64, 0.02], [0.1, 0.11, 1.74, 0.01], [0.02, 0.02, 1.8, 0]];
  const rows = parts.map(([a, b, up, on]) => Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * 2 * Math.PI, fold = up < 0.8 && i % 2 ? 0.88 : 1; return at(f, a * k * fold * Math.cos(t), up * k, (on + b * fold * Math.sin(t)) * k); }));
  for (let j = 1; j < rows.length; j++) for (let i = 1; i <= N; i++) { const [a, b, c, d] = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]]; m.card.tri(a, c, b, col); m.card.tri(a, d, c, col); if (j < 5 && i % 2) m.fine.line(b, c); }
  const e = (s: number, up: number, d: number) => at(f, s * k, up * k, d * k);
  for (const g of [-1, 1]) {
    const elbow = e(g * 0.3, 1.13, 0.04), hand = g > 0 ? e(0.24, 1.0, 0.27) : e(-0.14, 1.08, 0.24);
    beam(m.card, e(g * 0.2, 1.4, 0), elbow, 0.055 * k, col); beam(m.card, elbow, hand, 0.045 * k, col);
    if (how.wings) for (const back of [0, 1]) { const q = [e(g * 0.06, 1.42, -0.13), e(g * 0.3, 2.0, -0.28), e(g * 0.42, 1.15, -0.3), e(g * 0.12, 0.7, -0.16)]; quad(m.card, q[0], q[1], q[2], q[3], col, e(g * 0.2, 1.3, back ? 3 : -3)); }
  }
  if (!how.crown) return;
  beam(m.card, e(0.25, 0.8, 0.28), e(0.21, 1.55, 0.24), 0.018 * k, col); // the sceptre
  const ring = (r: number, up: number) => Array.from({ length: 9 }, (_, i) => e(r * Math.cos((i / 4) * Math.PI), up, 0.01 + r * Math.sin((i / 4) * Math.PI)));
  for (const [r0, u0, r1, u1] of [[0.1, 1.72, 0.12, 1.82], [0.12, 1.82, 0.03, 1.88]]) { const [a, b] = [ring(r0, u0), ring(r1, u1)]; for (let i = 1; i < 9; i++) { m.card.tri(a[i - 1], b[i], a[i], col); m.card.tri(a[i - 1], b[i - 1], b[i], col); } }
}
