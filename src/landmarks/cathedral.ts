// Leeds Cathedral, St Anne's, J. H. Eastwood and S. K. Greenslade, 1902-04, in an Arts and Crafts Gothic.
// Plan, ridge, aisles and tower heights come from the lidar, the parts from the listing and a photograph of the west and south sides:
// a west window of 3, 6 and 3 lights in deep arches, a crucifix over the west porch, a south porch, transepts, an eight-sided sacristy,
// and the tower on the north with louvred bell openings between square buttresses.
// Guessed: the east end and most of the north side, which other buildings hide, and the tracery, which is drawn in outline.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, courses, line, plan, sheets, spot, steps, take, turnedOn, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { beam, block, face, oblong, outline, type P2, sides, skin, turned, wall } from "./kit.ts";

const col = {
  stone: new Color("#ddd0ae"), trim: new Color("#e6dbbd"), slate: new Color("#a9aba8"), lead: new Color("#c6c5bb"), pane: new Color("#87928f"), door: new Color("#5d5046"), louvre: new Color("#7d7466"), iron: new Color("#4a4036"),
};
/** u runs east along the ridge from the west front, v north across it. */
const TURN = 0.11, p = plan([-390, 354.3], TURN), f = (a: Pt, b: Pt) => wall(p(...a), p(...b), 0);
const NAVE = 7.5, AISLE = 11.4, LONG = 41, FOOT = 17.5, EAVES = 32.3, RIDGE = 40.4;
let m = sheets();

/** A pointed opening, anticlockwise from its bottom left. */
function lancet(c: number, half: number, sill: number, spring: number, n = 5): P2[] {
  const r = half * 2, out: P2[] = [[c - half, sill], [c + half, sill]];
  for (let k = 0; k <= n; k++) { const a = (k / n) * (Math.PI / 3); out.push([c - half + r * Math.cos(a), spring + r * Math.sin(a)]); }
  for (let k = n - 1; k >= 0; k--) { const a = (k / n) * (Math.PI / 3); out.push([c + half - r * Math.cos(a), spring + r * Math.sin(a)]); }
  return out;
}

/** A window set deep in a pointed arch, with upright bars and pointed lights. */
function light(g: Wall, c: number, half: number, sill: number, spring: number, lights: number, deep = 0.7, glass = half * 0.72): P2[] {
  const hole = lancet(c, half, sill, spring), pane = lancet(c, glass, sill + 0.5, spring - 0.1);
  sides(m.card, g, hole, -deep, 0, col.trim, true); face(m.card, g, hole, [pane], -deep, col.stone); sides(m.card, g, pane, -deep - 0.15, -deep, col.trim, true); face(m.card, g, pane, [], -deep - 0.15, col.pane); outline(m.ink, g, hole, 0.006); outline(m.ink, g, pane, -deep + 0.006);
  for (let k = 1; k < lights; k++) { const s = c + (k / lights - 0.5) * 2 * glass; box(m.card, g, s - 0.05, sill + 0.5, s + 0.05, spring + glass * 0.6, -deep - 0.14, -deep - 0.04, col.trim); }
  line(m.ink, g, c - glass, (sill + spring) / 2, c + glass, (sill + spring) / 2, -deep - 0.14);
  return hole;
}

export function cathedral(city: City, height: Height): Landmark {
  m = sheets();
  take(city, 177863486);
  const floors: Floor[] = [], solids: Poly[] = [];
  west(height, floors, solids);
  // South aisle and north aisle: three bays with buttresses, and a stepped parapet.
  for (const k of [-1, 1]) {
    const g = k < 0 ? f([0.2, -AISLE], [16.5, -AISLE]) : f([16.5, AISLE], [0.2, AISLE]), w = g.w / 2, holes: P2[][] = [], n = 3, gap = 4.2;
    for (let i = 0; i < n; i++) if (k < 0 || i === 2) holes.push(light(g, k < 0 ? 0.6 + (i - 1) * gap + 1.2 : 5.6, 1.15, 26.3, 29.4, 2));
    face(m.card, g, oblong(-w, FOOT, w, EAVES), holes, 0, col.stone); courses(m.fine, g, -w, w, 20, EAVES, 0.5, holes, 1.3);
    box(m.card, g, -w, EAVES, w, EAVES + 0.9, -0.5, 0.05, col.trim); outline(m.ink, g, oblong(-w, EAVES, w, EAVES + 0.9), 0.056);
    if (k < 0) for (let i = 0; i <= n; i++) { const s = 0.6 + (i - 1.5) * gap + 1.2; box(m.card, g, s - 0.4, FOOT, s + 0.4, EAVES + 1.7, -0.54, 0.7, col.stone); box(m.card, g, s - 0.55, EAVES + 1.7, s + 0.55, EAVES + 1.95, -0.65, 0.85, col.trim); outline(m.ink, g, oblong(s - 0.4, FOOT, s + 0.4, EAVES + 1.7), 0.706); }
    const roof = [p(0.2, k * AISLE), p(0.2, k * (NAVE - 0.1)), p(17, k * (NAVE - 0.1)), p(17, k * AISLE)]; m.card.cap([k < 0 ? roof.reverse() : roof], EAVES + 0.3, col.lead);
  }
  // Nave and choir under one long roof.
  const z = EAVES - 0.2, R = [...p(0.7, 0), RIDGE], E = [...p(LONG, 0), RIDGE - 1.2], c = [p(0.7, -NAVE - 0.2), p(LONG, -NAVE - 0.2), p(LONG, NAVE + 0.2), p(0.7, NAVE + 0.2)].map((q) => [...q, z]);
  m.card.tri(c[0], c[1], E, col.slate); m.card.tri(c[0], E, R, col.slate); m.card.tri(c[2], c[3], R, col.slate); m.card.tri(c[2], R, E, col.slate); for (const [a, b] of [[R, E], [c[0], c[1]], [c[2], c[3]], [c[1], E], [c[2], E]]) m.ink.line(a, b);
  const east = f([LONG - 0.1, -NAVE], [LONG - 0.1, NAVE]); face(m.card, east, [[-NAVE, FOOT], [NAVE, FOOT], [NAVE, z], [0, RIDGE - 1.25], [-NAVE, z]], [light(east, 0, 1.2, 31, 33.6, 3)], 0, col.stone);
  for (const g of [f([26, -NAVE], [LONG - 0.1, -NAVE]), f([LONG - 0.1, NAVE], [26, NAVE])]) { const w = g.w / 2, holes = [-4.5, 0, 4.5].map((s) => light(g, s, 1, 26.5, 29.3, 2)); face(m.card, g, oblong(-w, FOOT, w, z), holes, 0, col.stone); courses(m.fine, g, -w, w, 20, z, 0.5, holes, 1.3); }
  // Transepts, with a pair of tall arches under each gable.
  for (const k of [-1, 1]) {
    const V = k < 0 ? 13.4 : 14.2, u0 = 16.5, u1 = 26, top = 36.2, g = k < 0 ? f([u0, -V], [u1, -V]) : f([u1, V], [u0, V]), w = g.w / 2;
    const holes = [-1.75, 1.75].map((s) => light(g, s, 1.25, 23, 30.4, 2, 0.9, 0.7));
    face(m.card, g, [[-w, FOOT], [w, FOOT], [w, z], [0, top + 0.3], [-w, z]], holes, 0, col.stone); courses(m.fine, g, -w, w, 20, z, 0.5, holes, 1.3);
    for (const e of [-1, 1]) { box(m.card, g, e * (w - 0.5) - 0.5, FOOT, e * (w - 0.5) + 0.5, z + 1.2, -0.4, 0.5, col.stone); box(m.card, g, e * (w - 0.5) - 0.62, z + 1.2, e * (w - 0.5) + 0.62, z + 1.45, -0.5, 0.62, col.trim); outline(m.ink, g, oblong(e * (w - 0.5) - 0.5, FOOT, e * (w - 0.5) + 0.5, z + 1.2), 0.506); const q: P2[] = [[0, top + 0.2], [e * (w + 0.04), z - 0.05], [e * (w + 0.04), z + 0.35], [0, top + 0.65]], t = e > 0 ? q : [...q].reverse(); block(m.card, g, t, -0.35, 0.15, col.trim, true); outline(m.ink, g, t, 0.155); }
    turned(m.card, spot(g, 0, -0.1), 0, [[0.2, top + 0.5], [0.12, top + 0.9], [0.28, top + 1.1], [0.03, top + 1.9]], col.trim, 6);
    for (const u of [u0, u1]) { const out = u === u0 ? k < 0 : k > 0, s = out ? f([u, -NAVE * -k], [u, V * k]) : f([u, V * k], [u, NAVE * k]); face(m.card, s, oblong(-s.w / 2, FOOT, s.w / 2, z), [], 0, col.stone); }
    const a = [[u0 - 0.2, V], [u1 + 0.2, V], [u1 + 0.2, 1.5], [u0 - 0.2, 1.5]].map(([u, v]) => [...p(u, k * v), z]), r0 = [...p((u0 + u1) / 2, k * V), top], r1 = [...p((u0 + u1) / 2, k * 1.5), top], add = (x: number[], y: number[], q: number[]) => (k < 0 ? m.card.tri(x, y, q, col.slate) : m.card.tri(x, q, y, col.slate));
    add(a[1], a[2], r1); add(a[1], r1, r0); add(a[3], a[0], r0); add(a[3], r0, r1); m.ink.line(r0, r1); m.ink.line(a[1], a[2]); m.ink.line(a[3], a[0]);
    solids.push([[p(u0, 0), p(u1, 0), p(u1, k * V), p(u0, k * V)]]);
  }
  solids.push([[p(0, -AISLE), p(17, -AISLE), p(17, AISLE), p(0, AISLE)]], [[p(16, -NAVE), p(LONG, -NAVE), p(LONG, NAVE), p(16, NAVE)]]);
  south(height, floors, solids);
  tower(solids);
  // The eight-sided sacristy at the south-east.
  const o: Pt = [-351.4, 340.4]; turned(m.card, o, 0, [[3.9, FOOT], [3.9, 24.6], [4.2, 24.7], [4.2, 25]], col.stone, 8, m.ink, [1, 2, 3], true); turned(m.card, o, 0, [[4.2, 25], [0.35, 28.6], [0.3, 29], [0.03, 29.8]], col.slate, 8, m.ink, [0], true);
  for (let k = 0; k < 8; k++) { const t = (k / 8) * 2 * Math.PI + Math.PI / 4, r = 3.9 * Math.cos(Math.PI / 8), g = { o: [o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)] as Pt, t: [-Math.sin(t), Math.cos(t)] as Pt, n: [Math.cos(t), Math.sin(t)] as Pt, z: 0 }, w = lancet(0, 0.4, 22, 23.3); face(m.card, g, w, [], 0.02, col.pane); outline(m.ink, g, w, 0.03); }
  solids.push([Array.from({ length: 8 }, (_, k): Pt => { const t = (k / 8) * 2 * Math.PI + Math.PI / 8; return [o[0] + 3.9 * Math.cos(t), o[1] + 3.9 * Math.sin(t)]; })]);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = new Vector3(-372, 30, -354);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors, solids,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 70; },
  };
}

/** The west front: aisle ends, turrets, the gable with its three deep arches, and the porch with the crucifix. */
function west(height: Height, floors: Floor[], solids: Poly[]) {
  const g = f([0, AISLE], [0, -AISLE]), T = 6.35, holes = [light(g, 0, 1.95, 26.4, 33.4, 6, 1.6, 1.45), light(g, -3.65, 1.05, 24.8, 32.2, 3, 1.4, 0.72), light(g, 3.65, 1.05, 24.8, 32.2, 3, 1.4, 0.72), light(g, -9.4, 0.7, 24.6, 28, 2, 0.4), light(g, 9.4, 0.7, 24.6, 28, 2, 0.4)];
  face(m.card, g, [[-AISLE, FOOT], [AISLE, FOOT], [AISLE, 33.4], [T, 33.4], [T, 34.6], [0, RIDGE + 1.6], [-T, 34.6], [-T, 33.4], [-AISLE, 33.4]], holes, 0, col.stone);
  const back = f([0.72, -AISLE], [0.72, AISLE]); face(m.card, back, [[-AISLE, EAVES], [AISLE, EAVES], [AISLE, 33.4], [T, 33.4], [T, 34.6], [0, RIDGE + 1.6], [-T, 34.6], [-T, 33.4], [-AISLE, 33.4]], [], 0, col.stone);
  courses(m.fine, g, -AISLE, AISLE, 20, 33.3, 0.5, holes, 1.3); for (let z = 34.8; z < 41; z += 0.5) { const h = (T * (RIDGE + 1.4 - z)) / (RIDGE - 33); courses(m.fine, g, -h, h, z, z + 0.1, 0.5, holes); }
  line(m.ink, g, -AISLE, FOOT, -AISLE, 33.4, 0); line(m.ink, g, AISLE, FOOT, AISLE, 33.4, 0);
  for (const e of [-1, 1]) {
    const cope: P2[] = [[0, RIDGE + 1.55], [e * T, 34.55], [e * T, 34.95], [0, RIDGE + 2]], q = e > 0 ? cope : [...cope].reverse(); block(m.card, g, q, -0.75, 0.15, col.trim, true); outline(m.ink, g, q, 0.155);
    box(m.card, g, e > 0 ? T : -AISLE, 33.38, e > 0 ? AISLE : -T, 33.75, -0.75, 0.12, col.trim); line(m.ink, g, e * T, 33.75, e * AISLE, 33.75, 0.125);
    // Eight-sided turrets that end in little crowns, and square buttresses at the corners.
    turned(m.card, spot(g, e * T, 0.1), 0, [[1.5, FOOT], [1.5, 22.6], [1.3, 23], [1.3, 35.6], [1.5, 35.8], [1.5, 36.9], [1.1, 37], [1.1, 38], [0.85, 38.1], [0.85, 38.9], [0.95, 39], [0.95, 39.3]], col.stone, 8, m.ink, [1, 2, 4, 5, 6, 7, 9, 11], true);
    box(m.card, g, e * (AISLE - 0.5) - 0.6, FOOT, e * (AISLE - 0.5) + 0.6, 34.5, -0.76, 0.6, col.stone); box(m.card, g, e * (AISLE - 0.5) - 0.75, 34.5, e * (AISLE - 0.5) + 0.75, 34.8, -0.9, 0.75, col.trim); outline(m.ink, g, oblong(e * (AISLE - 0.5) - 0.6, FOOT, e * (AISLE - 0.5) + 0.6, 34.5), 0.606);
    solids.push([[spot(g, e * T - 1.4, 0), spot(g, e * T - 1.4, 1.5), spot(g, e * T + 1.4, 1.5), spot(g, e * T + 1.4, 0)]]);
  }
  // The porch: seven steps to a round arch between pinnacles.
  const D = 2.6, h: Wall = { ...g, o: spot(g, 0, D), w: 6 }, z0 = height(...spot(g, 0, 5)) - 0.05, floor = z0 + 7 * 0.16, hole = lancet(0, 1.35, floor, floor + 2.3);
  face(m.card, h, [[-2.6, FOOT], [2.6, FOOT], [2.6, 25.4], [1.7, 25.4], [1.7, 26.3], [-1.7, 26.3], [-1.7, 25.4], [-2.6, 25.4]], [hole], 0, col.stone); sides(m.card, h, hole, -1.3, 0, col.trim, true); face(m.card, h, hole, [], -1.3, col.door); outline(m.ink, h, hole, 0.006); line(m.ink, h, 0, floor, 0, floor + 4.4, -1.29); courses(m.fine, h, -2.6, 2.6, 20, 25.3, 0.45, [hole], 1.1);
  for (const e of [-1, 1]) { const s = e > 0 ? wall(spot(g, 2.6, D), spot(g, 2.6, 0), 0) : wall(spot(g, -2.6, 0), spot(g, -2.6, D), 0); face(m.card, s, oblong(-D / 2, FOOT, D / 2, 25.4), [], 0, col.stone); turned(m.card, spot(h, e * 2.45, 0.05), 0, [[0.55, FOOT], [0.55, 25.6], [0.7, 25.7], [0.7, 26.1], [0.4, 26.3], [0.06, 27.9]], col.trim, 8, m.ink, [1, 2, 3], true); }
  m.card.cap([[spot(g, -2.6, D), spot(g, 2.6, D), spot(g, 2.6, 0), spot(g, -2.6, 0)]], 25.4, col.lead); box(m.card, h, -1.7, 25.41, 1.7, 26.3, -0.6, -0.01, col.stone);
  const recess = [spot(h, -1.35, -1.3), spot(h, -1.35, 0), spot(h, 1.35, 0), spot(h, 1.35, -1.3)]; m.card.cap([recess], floor + 0.01, col.trim); floors.push({ poly: [recess], z: floor });
  steps(m, h, -1.9, 1.9, z0, floor, 7, 0.32, 0, col.trim, floors, true);
  solids.push([[spot(g, -2.6, 0), spot(g, -2.6, D), spot(g, -1.35, D), spot(g, -1.35, 0)]], [[spot(g, 1.35, 0), spot(g, 1.35, D), spot(g, 2.6, D), spot(g, 2.6, 0)]]);
  // The crucifix between two figures.
  const x = (s: number, z: number, d = -0.3) => [...spot(h, s, d), z]; box(m.card, h, -0.35, 26.3, 0.35, 27.1, -0.6, 0, col.trim); beam(m.card, x(0, 27), x(0, 31.4), 0.12, col.trim); beam(m.card, x(-1.2, 30.4), x(1.2, 30.4), 0.11, col.trim);
  turnedOn(m, spot(h, 0, -0.1), [[0.08, 28.1], [0.14, 28.8], [0.17, 29.4], [0.22, 30], [0.08, 30.15], [0.13, 30.3], [0.13, 30.5], [0.03, 30.6]], col.stone); for (const e of [-1, 1]) { beam(m.card, x(e * 0.12, 30, -0.1), x(e * 0.95, 30.4, -0.1), 0.05, col.stone); turnedOn(m, spot(h, e * 1.35, -0.3), [[0.3, 26.3], [0.24, 27.3], [0.27, 27.8], [0.1, 28], [0.16, 28.15], [0.15, 28.35], [0.03, 28.5]], col.stone); }
}

/** The low range along St Anne's Street, with the everyday door in its porch, and the railings on their wall. */
function south(height: Height, floors: Floor[], solids: Poly[]) {
  const a = p(1.2, -AISLE), b = p(16.45, -AISLE), c: Pt = p(16.45, -14.2), d: Pt = p(1.2, -14.2), g = wall(d, c, 0), w = g.w / 2, top = 25;
  const z = height(...spot(g, -3.6, 1.6)), hole = lancet(-3.6, 1.05, z, z + 2), lights = [-6.4, 0, 2.6, 5.2].map((s) => oblong(s - 0.55, 22.4, s + 0.55, 23.7));
  face(m.card, g, oblong(-w, FOOT, w, top), [hole], 0, col.stone); sides(m.card, g, hole, -0.8, 0, col.trim, true); face(m.card, g, hole, [], -0.8, col.door); outline(m.ink, g, hole, 0.006); line(m.ink, g, -3.6, z, -3.6, z + 3.7, -0.79); for (const r of lights) { face(m.card, g, r, [], 0.01, col.pane); outline(m.ink, g, r, 0.015); line(m.ink, g, (r[0][0] + r[1][0]) / 2, 22.4, (r[0][0] + r[1][0]) / 2, 23.7, 0.015); }
  courses(m.fine, g, -w, w, 20, top, 0.5, [hole, ...lights], 1.3); for (const [x, y] of [[c, b], [a, d]]) { const e = wall(x, y, 0); face(m.card, e, oblong(-e.w / 2, FOOT, e.w / 2, top), [], 0, col.stone); }
  box(m.card, g, -w, top, w, top + 0.4, -0.4, 0.1, col.trim); outline(m.ink, g, oblong(-w, top, w, top + 0.4), 0.105); m.card.cap([[d, c, b, a]], top + 0.02, col.lead);
  const nook = [spot(g, -4.65, -0.8), spot(g, -4.65, 0), spot(g, -2.55, 0), spot(g, -2.55, -0.8)]; m.card.cap([nook], z + 0.01, col.trim); floors.push({ poly: [nook], z });
  solids.push([[d, spot(g, -4.65), spot(g, -4.65, -2.8), a]], [[spot(g, -2.55), c, b, spot(g, -2.55, -2.8)]], [[spot(g, -4.7, -0.8), spot(g, -2.5, -0.8), spot(g, -2.5, -2.8), spot(g, -4.7, -2.8)]]);
}

/** The tower: narrow lights below, louvres above, a square buttress at each corner, and a slate cap. */
function tower(solids: Poly[]) {
  const [tu, tv] = [12.9, 14.0], H = 3.2, c = p(tu, tv), sq = (h: number): Pt[] => [p(tu - h, tv - h), p(tu + h, tv - h), p(tu + h, tv + h), p(tu - h, tv + h)];
  sq(H).forEach((a, i, r) => {
    const g = wall(a, r[(i + 1) % 4], 0), holes = [-0.95, 0.95].map((s) => lancet(s, 0.72, 41.6, 45));
    for (const h of holes) { sides(m.card, g, h, -0.6, 0, col.trim, true); face(m.card, g, h, [], -0.6, col.louvre); outline(m.ink, g, h, 0.006); for (let z = 41.9; z < 46; z += 0.35) line(m.fine, g, h[0][0] + (z > 45 ? 0.25 : 0), z, h[1][0] - (z > 45 ? 0.25 : 0), z, -0.59); }
    face(m.card, g, oblong(-H, FOOT, H, 48), holes, 0, col.stone); courses(m.fine, g, -H, H, 21, 47.6, 0.5, holes, 1.3);
    for (const z of [25, 30, 35]) { const s = lancet(0, 0.28, z, z + 1.6, 3); face(m.card, g, s, [], 0.01, col.pane); outline(m.ink, g, s, 0.02); }
    box(m.card, g, -H, 40.6, H, 40.9, 0, 0.12, col.trim); line(m.ink, g, -H, 40.9, H, 40.9, 0.125);
  });
  for (const a of sq(H)) turned(m.card, a, 0, [[0.85, FOOT], [0.85, 40.7], [0.75, 40.9], [0.75, 49.3], [0.9, 49.4], [0.9, 49.8], [0.6, 49.9]], col.stone, 4, m.ink, [1, 2, 3, 4, 5], true, TURN + Math.PI / 4);
  skin(m.card, [[0, 47.9], [0.3, 48.1], [0.3, 48.4], [0.1, 48.45]].map(([d, z]) => ({ pts: sq(H + d), z })), col.trim, m.ink, [1, 2]);
  turned(m.card, c, 0, [[(H + 0.1) * Math.SQRT2, 48.44], [0.25, 55.9], [0.05, 57]], col.slate, 4, m.ink, [0], true, TURN + Math.PI / 4);
  solids.push([sq(H + 0.5)]);
}
