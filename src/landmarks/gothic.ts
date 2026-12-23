// Parts of a Gothic building: pointed windows with tracery, buttresses with set-offs, pinnacles with crockets.
import type { Color } from "three";
import type { Sheet } from "../city/mesh.ts";
import type { Pt } from "../city/types.ts";
import { at, block, face, type Frame, oblong, outline, type P2, run, sides, turned } from "./kit.ts";

type Sheets = { card: Sheet; ink: Sheet; fine: Sheet };
/** A pointed opening: `rise` is from the springing to the point. A rise of 0 means a square head. */
export type Light = { c: number; half: number; sill: number; spring: number; rise: number };

const radius = (o: Light) => (o.rise ** 2 + o.half ** 2) / (2 * o.half);
/** The height of the head over a point s. */
export const head = (o: Light, s: number) => (o.rise ? o.spring + Math.sqrt(Math.max(0, radius(o) ** 2 - (Math.abs(s - o.c) + radius(o) - o.half) ** 2)) : o.spring);

/** Only the arch, from the right springing over the point to the left one. */
export function curve(o: Light, n = 5): P2[] {
  if (!o.rise) return [[o.c + o.half, o.spring], [o.c - o.half, o.spring]];
  const R = radius(o), A = Math.atan2(o.rise, R - o.half), up = Array.from({ length: n + 1 }, (_, i): P2 => [o.half - R + R * Math.cos((A * i) / n), o.spring + R * Math.sin((A * i) / n)]);
  return [...up.map(([s, z]): P2 => [o.c + s, z]), ...up.slice(0, -1).reverse().map(([s, z]): P2 => [o.c - s, z])];
}
export const ogive = (o: Light, n = 5): P2[] => [[o.c - o.half, o.sill], [o.c + o.half, o.sill], ...curve(o, n)];

/** A flat strip of card that follows a line. */
export function ribbon(m: Sheet, f: Frame, line: P2[], t: number, d: number, col: Color) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: P2 = [(-(b[1] - a[1]) / l) * t, ((b[0] - a[0]) / l) * t];
    face(m, f, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], [], d, col);
  }
}

/** Glass and stone bars in a pointed opening. Cut the same outline (`ogive`) out of the wall. */
export function tracery(m: Sheets, f: Frame, o: Light, lights: number, c: { trim: Color; pane: Color }, transom?: number, louvres = false) {
  const hole = ogive(o), D = -0.2, w = (2 * o.half) / lights, T = Math.min(0.07, w * 0.09), left = o.c - o.half;
  sides(m.card, f, hole, -0.38, 0, c.trim, true);
  face(m.card, f, hole, [], -0.38, c.pane);
  outline(m.ink, f, hole, 0.008);
  const bar = (s: number, z0: number, z1: number, t = T) => { if (z1 - z0 > 0.05) face(m.card, f, oblong(s - t, z0, s + t, z1), [], D, c.trim); };
  for (let i = 1; i < lights; i++) bar(left + i * w, o.sill, head(o, left + i * w) - 0.02);
  const row = (z: number) => {
    for (let i = 0; i < lights; i++) {
      const s = left + (i + 0.5) * w, small: Light = { c: s, half: w / 2 - T, sill: 0, spring: z - w * 0.55, rise: w * 0.5 };
      if (head(o, s - (s > o.c ? -1 : 1) * w * 0.45) < z - 0.1 && o.rise) continue;
      ribbon(m.card, f, curve(small, 3), T * 0.75, D + 0.012, c.trim);
    }
  };
  row(o.rise ? o.spring + 0.1 : o.spring);
  if (transom) { face(m.card, f, oblong(left, transom - T, o.c + o.half, transom + T), [], D + 0.006, c.trim); row(transom - T); }
  // Over the lights the bars divide again.
  if (o.rise) for (let i = 0; i < lights; i++) { const s = left + (i + 0.5) * w; bar(s, o.spring + 0.05, head(o, s) - 0.02, T * 0.7); }
  if (louvres) for (let z = o.sill + 0.25; z < o.spring; z += 0.3) m.fine.line(at(f, left, z, -0.37), at(f, o.c + o.half, z, -0.37));
  else for (let z = o.sill + 0.5; z < o.spring; z += 0.5) m.fine.line(at(f, left, z, -0.37), at(f, o.c + o.half, z, -0.37));
}

/** The moulding over an arch, which throws the rain off. */
export function hood(m: Sheets, f: Frame, o: Light, col: Color, out = 0.14, n = 5) {
  const a = curve({ ...o, half: o.half + 0.1, rise: o.rise + 0.12 }, n), b = curve({ ...o, half: o.half + 0.3, rise: o.rise + 0.36 }, n);
  for (let i = 1; i < a.length; i++) block(m.card, f, [a[i - 1], b[i - 1], b[i], a[i]], 0, out, col);
  outline(m.ink, f, b, out + 0.005, false);
  for (const sg of [-1, 1]) block(m.card, f, oblong(o.c + sg * (o.half + 0.2) - 0.14, o.spring - 0.28, o.c + sg * (o.half + 0.2) + 0.14, o.spring), 0, out + 0.05, col);
}

/** A buttress at s: stages of [depth, top], each with a slope back to the next. It ends flat against the wall. */
export function buttress(m: Sheets, f: Frame, s: number, half: number, stages: [d: number, z: number][], col: Color) {
  const section: [number, number][] = [[0, -2], [stages[0][0], -2]];
  stages.forEach(([d, z], i) => { const next = stages[i + 1]?.[0] ?? 0; section.push([d, z], [next, z + (d - next) * 1.5]); });
  run(m.card, f, s - half, s + half, section, col, undefined);
  stages.forEach(([d, z], i) => {
    const from = i ? stages[i - 1][1] + (stages[i - 1][0] - d) * 1.5 : -0.5, next = stages[i + 1]?.[0] ?? 0;
    for (const e of [-half, half]) { m.ink.line(at(f, s + e, from, d), at(f, s + e, z, d)); m.ink.line(at(f, s + e, z, d), at(f, s + e, z + (d - next) * 1.5, next)); }
    m.ink.line(at(f, s - half, z, d), at(f, s + half, z, d));
  });
}

/** A square shaft with a crocketed spirelet and a finial. `turn` is the direction of one side. */
export function pinnacle(m: Sheets, p: Pt, z: number, half: number, tall: number, turn: number, col: Color, crockets = 3) {
  const r = half * Math.SQRT2, a = turn + Math.PI / 4, neck = tall * 0.36;
  turned(m.card, p, z, [[r, 0], [r, neck], [r * 1.3, neck + half * 0.2], [r * 1.3, neck + half * 0.45], [r * 0.86, neck + half * 0.6], [r * 0.14, tall * 0.92], [r * 0.42, tall * 0.94], [r * 0.34, tall * 0.965], [0.01, tall]], col, 4, m.ink, [2, 3], true, a);
  for (let k = 0; k < crockets; k++) {
    const t = (k + 0.5) / crockets, y = neck + half * 0.6 + (tall * 0.9 - neck - half * 0.6) * t, q = r * (0.86 - 0.72 * t), size = half * (0.3 - 0.1 * t);
    for (let i = 0; i < 4; i++) { const b = a + (i * Math.PI) / 2; turned(m.card, [p[0] + Math.cos(b) * (q + size * 0.5), p[1] + Math.sin(b) * (q + size * 0.5)], z + y, [[0, 0], [size, size * 0.8], [0, size * 1.7]], col, 4); }
  }
}

/** Level courses of stone, drawn, that stop at the openings. */
export function courses(ink: Sheet, f: Frame, s0: number, s1: number, z0: number, z1: number, holes: Light[] = [], step = 0.5, d = 0.008) {
  for (let z = z0; z < z1; z += step) {
    let s = s0;
    for (const o of holes.filter((h) => z > h.sill - 0.05 && z < h.spring + h.rise + 0.4).sort((a, b) => a.c - b.c)) {
      const w = o.half + 0.32;
      if (o.c - w > s) ink.line(at(f, s, z, d), at(f, o.c - w, z, d));
      s = Math.max(s, o.c + w);
    }
    if (s < s1) ink.line(at(f, s, z, d), at(f, s1, z, d));
  }
}
