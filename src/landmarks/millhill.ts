// Mill Hill Chapel, Park Row, 1847-48, by Bowman and Crowther of Manchester: a Unitarian chapel in the Perpendicular style of a parish church, in dark gritstone.
// The plan comes from the map. The ridge, the flat aisles, the transept and the porch come from the lidar. A photograph gives the pointed windows, the buttresses with small
// gables, the pierced parapets, the pinnacles and the crosses. Guessed: the number of bays on the side that the photograph does not show, the tracery, and the railings.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, oblong, outline, type P2, turned, wall } from "./kit.ts";

type Wall = Frame & { w: number };
const col = { stone: new Color("#bfae8a"), trim: new Color("#cfbf9b"), dark: new Color("#a8987a"), pane: new Color("#7f8b8c"), slate: new Color("#a3a199"), door: new Color("#6b5d50") };
/** The north-west corner, then along to the south and across to the east. */
const O: Pt = [-358.4, -61.7], A: Pt = [0.0538, -0.9986], E: Pt = [0.9986, 0.0538], LONG = 37.1, WIDE = 15.2, AISLE = 21.6, RIDGE = 26, T0 = 13.6, T1 = 21.7, OUT = 3.4;
const p = (a: number, e: number): Pt => [O[0] + A[0] * a + E[0] * e, O[1] + A[1] * a + E[1] * e];
const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

/** A pointed opening, anticlockwise from its bottom left. */
const lancet = (c: number, half: number, sill: number, spring: number, n = 6): P2[] => { const r = half * 2.1, k = Math.acos((r - half) / r), side = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (k * i) / n; return [half - r + r * Math.cos(a), spring + r * Math.sin(a)]; }); return [[c - half, sill], [c + half, sill], ...side.map(([s, z]): P2 => [c + s, z]), ...side.slice(0, -1).reverse().map(([s, z]): P2 => [c - s, z])]; };

export function millHill(_b: Building, height: Height): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  const base = Math.min(...[p(0, 0), p(LONG, 0), p(LONG, WIDE), p(0, WIDE)].map((q) => height(...q))) - 1, ground = height(...p(LONG / 2, 0)), mid = WIDE / 2, half = 3.6;
  // --- The aisles, with a window in each bay and a buttress between.
  const long = [wall(p(LONG, WIDE), p(0, WIDE), 0), wall(p(0, 0), p(T0, 0), 0), wall(p(T1, 0), p(LONG, 0), 0)];
  long.forEach((f, i) => {
    const n = i ? (i === 1 ? 2 : 3) : 6, w = f.w / 2, holes = Array.from({ length: n }, (_, k) => lancet(-w + ((k + 0.5) * f.w) / n, 1.05, ground + 2.6, ground + 6));
    face(m.card, f, oblong(-w, base, w, AISLE), holes, 0, col.stone);
    holes.forEach((h) => pane(f, h, 2)); ledge(f, -w, w, ground);
    for (let k = 0; k <= n; k++) buttress(f, Math.max(-w + 0.45, Math.min(w - 0.45, -w + (k * f.w) / n)), base, ground);
    parapet(f, -w, w, AISLE);
  });
  // --- The ends: a tall gable between lower walls.
  for (const f of [wall(p(LONG, 0), p(LONG, WIDE), 0), wall(p(0, WIDE), p(0, 0), 0)]) {
    const w = f.w / 2, big = lancet(0, 2, ground + 3, ground + 7.4, 8), side = [-5.4, 5.4].map((s) => lancet(s, 0.85, ground + 2.8, ground + 6));
    face(m.card, f, [[-w, base], [w, base], [w, AISLE], [half + 0.5, AISLE], [half + 0.5, 22.6], [0, RIDGE + 1.1], [-half - 0.5, 22.6], [-half - 0.5, AISLE], [-w, AISLE]], [big, ...side], 0, col.stone);
    face(m.card, f, [[-half - 0.5, AISLE], [half + 0.5, AISLE], [half + 0.5, 22.6], [0, RIDGE + 1.1], [-half - 0.5, 22.6]], [], -0.5, col.stone, true);
    pane(f, big, 5); side.forEach((h) => pane(f, h, 2)); ledge(f, -w, w, ground); coping(f, 0, half + 0.5, 22.6, RIDGE + 1.1);
    for (const s of [-w + 0.45, -half - 0.6, half + 0.6, w - 0.45]) { buttress(f, s, base, ground); pinnacle(at(f, s, 0, 0.1).slice(0, 2) as Pt, Math.abs(s) < 5 ? 23 : AISLE + 0.8); }
    for (const s of [-1, 1]) parapet(f, s < 0 ? -w : half + 0.6, s < 0 ? -half - 0.6 : w, AISLE);
    cross(f, RIDGE + 1.1);
  }
  // --- The transept towards the square, with its door in a low porch.
  const tr = wall(p(T0, -OUT), p(T1, -OUT), 0), tw = tr.w / 2, great = lancet(0, 1.9, ground + 4.6, ground + 8.2, 8), door = lancet(0, 0.9, base, ground + 2, 6);
  face(m.card, tr, [[-tw, base], [tw, base], [tw, 22.4], [0, RIDGE + 0.9], [-tw, 22.4]], [great, door], 0, col.stone); face(m.card, tr, [[-tw, AISLE], [tw, AISLE], [tw, 22.4], [0, RIDGE + 0.9], [-tw, 22.4]], [], -0.5, col.stone, true);
  pane(tr, great, 4); pane(tr, door, 0, col.door); coping(tr, 0, tw, 22.4, RIDGE + 0.9); cross(tr, RIDGE + 0.9);
  for (const s of [-tw + 0.4, tw - 0.4]) { buttress(tr, s, base, ground); pinnacle(at(tr, s, 0, 0.1).slice(0, 2) as Pt, 22.6); }
  for (const f of [wall(p(T0, 0), p(T0, -OUT), 0), wall(p(T1, -OUT), p(T1, 0), 0)]) { face(m.card, f, oblong(-OUT / 2, base, OUT / 2, 22.4), [], 0, col.stone); m.ink.line(at(f, -OUT / 2, 22.4, 0), at(f, OUT / 2, 22.4, 0)); }
  // --- Roofs.
  m.card.cap([[p(0, 0), p(LONG, 0), p(LONG, WIDE), p(0, WIDE)]], AISLE - 0.4, col.slate);
  const slope = (a: Pt, b: Pt, c: Pt, d: Pt, z0: number, z1: number) => { const q = [[...a, z0], [...b, z0], [...c, z1], [...d, z1]]; const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; m.card.tri(q[0], q[up ? 1 : 2], q[up ? 2 : 1], col.slate); m.card.tri(q[0], q[up ? 2 : 3], q[up ? 3 : 2], col.slate); m.ink.line(q[2], q[3]); for (let k = 1; k < 5; k++) { const x = (i: number, j: number) => q[i].map((v, n) => v + ((q[j][n] - v) * k) / 5 + (n === 2 ? 0.02 : 0)); m.fine.line(x(0, 3), x(1, 2)); } };
  for (const s of [-1, 1]) slope(p(0.4, mid + s * half), p(LONG - 0.4, mid + s * half), p(LONG - 0.4, mid), p(0.4, mid), AISLE - 0.4 + 0.6, RIDGE);
  for (const s of [-1, 1]) { const f = s < 0 ? wall(p(0.4, mid - half), p(LONG - 0.4, mid - half), 0) : wall(p(LONG - 0.4, mid + half), p(0.4, mid + half), 0); face(m.card, f, oblong(-f.w / 2, AISLE - 0.4, f.w / 2, AISLE + 0.2), [], 0, col.trim); }
  const tm = (T0 + T1) / 2; for (const s of [-1, 1]) slope(p(tm + s * 4, -OUT + 0.4), p(tm + s * 4, mid), p(tm, mid), p(tm, -OUT + 0.4), 22.3, RIDGE - 0.1);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(p(18, 7)[0], 18, -p(18, 7)[1]);
  return { group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [[[p(-0.7, -0.8), p(LONG + 0.7, -0.8), p(LONG + 0.7, WIDE + 0.8), p(-0.7, WIDE + 0.8)]], [[p(T0, -OUT - 0.8), p(T1, -OUT - 0.8), p(T1, 0), p(T0, 0)]]], floors: [], update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 55; } };
}

/** Glass set back in a pointed opening, with upright bars and a hint of tracery. */
function pane(f: Frame, h: P2[], bars: number, c = col.pane) {
  h.forEach((a, i) => { const b = h[(i + 1) % h.length], q = [at(f, ...a, 0), at(f, ...b, 0), at(f, ...b, -0.4), at(f, ...a, -0.4)]; m.card.tri(q[0], q[1], q[2], col.trim); m.card.tri(q[0], q[2], q[3], col.trim); });
  face(m.card, f, h, [], -0.4, c); outline(m.ink, f, h, 0.01);
  const s = h.map((q) => q[0]), l = Math.min(...s), r = Math.max(...s), z0 = h[0][1], top = Math.max(...h.map((q) => q[1])), spring = h[2][1];
  for (let k = 1; k < bars; k++) { const x = l + ((r - l) * k) / bars, e = Math.abs(x - (l + r) / 2) / ((r - l) / 2); block(m.card, f, oblong(x - 0.06, z0, x + 0.06, spring + (top - spring) * (1 - e ** 1.6) - 0.05), -0.4, -0.28, col.trim); }
  if (bars) { m.ink.line(at(f, l, spring, -0.27), at(f, r, spring, -0.27)); for (let k = 0; k < bars; k++) { const x0 = l + ((r - l) * k) / bars, w = (r - l) / bars; m.ink.line(at(f, x0, spring, -0.27), at(f, x0 + w / 2, spring + w * 0.7, -0.27)); m.ink.line(at(f, x0 + w / 2, spring + w * 0.7, -0.27), at(f, x0 + w, spring, -0.27)); } }
}
function buttress(f: Frame, s: number, z0: number, g: number) {
  for (const [a, b, d] of [[z0, g + 3.4, 0.75], [g + 3.4, g + 8.2, 0.45]]) { block(m.card, f, oblong(s - 0.42, a, s + 0.42, b), 0, d, col.stone); outline(m.ink, f, oblong(s - 0.42, a, s + 0.42, b), d + 0.005); }
  const r: P2[] = [[s - 0.46, g + 8.2], [s + 0.46, g + 8.2], [s, g + 9.1]]; block(m.card, f, r, 0, 0.5, col.trim); outline(m.ink, f, r, 0.505);
}
function ledge(f: Wall, s0: number, s1: number, g: number) { block(m.card, f, oblong(s0, g + 1.5, s1, g + 1.75), 0, 0.14, col.trim); m.ink.line(at(f, s0, g + 1.75, 0.145), at(f, s1, g + 1.75, 0.145)); for (let z = g + 0.4; z < g + 9; z += 0.55) m.fine.line(at(f, s0, z, 0.006), at(f, s0 + 0.9, z, 0.006)); }
/** A pierced parapet, drawn as small arches. */
function parapet(f: Frame, s0: number, s1: number, z: number) {
  block(m.card, f, oblong(s0, z, s1, z + 0.95), -0.3, 0.02, col.trim, true); block(m.card, f, oblong(s0, z - 0.2, s1, z), 0, 0.16, col.trim); block(m.card, f, oblong(s0, z + 0.95, s1, z + 1.08), -0.36, 0.08, col.trim, true);
  for (const [y, d] of [[z - 0.2, 0.165], [z, 0.165], [z + 1.08, 0.085]]) m.ink.line(at(f, s0, y, d), at(f, s1, y, d));
  for (let s = s0 + 0.3; s < s1 - 0.2; s += 0.46) { const h = lancet(s, 0.15, z + 0.2, z + 0.55, 3); face(m.card, f, h, [], 0.03, col.dark); }
}
function coping(f: Frame, c: number, half: number, z0: number, z1: number) { for (const s of [-1, 1]) { const q: P2[] = [[c + s * (half + 0.12), z0], [c + s * (half + 0.12), z0 + 0.32], [c, z1 + 0.32], [c, z1]]; const r = s > 0 ? q : [...q].reverse(); block(m.card, f, r, -0.6, 0.1, col.trim, true); outline(m.ink, f, r, 0.105); } }
function pinnacle(q: Pt, z: number) { turned(m.card, q, z - 1, [[0.34, 0], [0.34, 1.5], [0.44, 1.6], [0.28, 1.75], [0.1, 3], [0.17, 3.1], [0.03, 3.4]], col.trim, 4, m.ink, [1, 2], true); }
function cross(f: Frame, z: number) { block(m.card, f, oblong(-0.07, z + 0.2, 0.07, z + 1.5), -0.35, -0.2, col.trim, true); block(m.card, f, oblong(-0.38, z + 0.9, 0.38, z + 1.05), -0.36, -0.19, col.trim, true); }
