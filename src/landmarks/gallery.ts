// Victoria Gardens and what stands round it: Leeds Art Gallery (W. H. Thorp, 1888, with a new front by John Thorp, 1982),
// the Henry Moore Institute (three merchants' houses with a black granite front by Dixon Jones, 1993), and the war memorial
// (H. C. Fehr, 1922, moved here in 1937, with an angel of 1992 by Ian Judd).
// Plans come from the map; heights of walls, roofs, terraces and the trees along the road come from the lidar; the parts follow the listing,
// the architects' own account of the granite front (five flights, five windows, one slot) and photographs.
// Guessed: the backs of both galleries, and the size of each part of the memorial within its 7 m.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, courses, hipped, hood, line, loft, owl, pilaster, plan, sash, sheets, spot, steps, take, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, beam, block, disc, face, grow, oblong, outline, type P2, sides, skin, turned, wall, words } from "./kit.ts";

const col = {
  stone: new Color("#dfd0ab"), trim: new Color("#e6dabb"), old: new Color("#d3c39d"), roof: new Color("#d2cfc4"), glazed: new Color("#a9b8bc"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"), door: new Color("#5d5a55"),
  black: new Color("#4b4a49"), step: new Color("#6a6865"), render: new Color("#dccba6"), brick: new Color("#c08a77"), slate: new Color("#b4b3ab"), teal: new Color("#5d7f86"), rail: new Color("#8c8f90"),
  marble: new Color("#eeeade"), bronze: new Color("#6d6a5c"), gold: new Color("#d8b566"), dark: new Color("#5b4a38"), poppy: new Color("#b8574c"),
};
const tint = { trim: col.trim, pane: col.pane, sash: col.sash };
let m = sheets();

export function gallery(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  take(city, 78507133, 1337751136); // the institute, and the bridge to it
  const solids: Poly[] = [], floors: Floor[] = [];
  thorp(solids, floors, roman);
  moore(solids, floors);
  bridge();
  memorial(height, solids, floors);
  gardens(city, height, solids);
  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = new Vector3(-440, 22, -280);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors, solids,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 75; },
  };
}

/** Walls round an outline, then a flat roof behind a low coping. */
function mass(r: Pt[], z0: number, z1: number, c: Color, roof = col.roof) {
  r.forEach((a, i) => { const g = wall(a, r[(i + 1) % r.length], 0), w = g.w / 2; face(m.card, g, oblong(-w, z0, w, z1 - 0.45), [], 0, c); m.ink.line([...a, z0], [...a, z1]); });
  skin(m.card, [[0, z1 - 0.45], [0.12, z1 - 0.4], [0.12, z1], [-0.4, z1], [-0.4, z1 - 0.5]].map(([d, z]) => ({ pts: grow(r, d), z })), col.trim, m.ink, [1, 2, 3]);
  m.card.cap([grow(r, -0.4)], z1 - 0.5, roof);
}

// --- Leeds Art Gallery -----------------------------------------------------------

/** The terrace, with the door above it. Heights from the lidar. */
const LOWER = 16.75, UPPER = 18.05, E = 0.03;

function thorp(solids: Poly[], floors: Floor[], roman: Font) {
  const X = -475 + E; // against the library
  const front: Pt[] = [[X, 284.42], [X, 277.1], [-466.2, 277.2], [-466.2, 278.9], [-461.1, 279], [-461.1, 277.9], [-458.15, 275.85], [-458.15, 274.4], [-438.65, 275], [-438.7, 277.2], [-435.6, 277.4], [-432.85, 279], [-434.7, 283], [-437.9, 283.1], [-437.9, 284.5]];
  mass(front, 13.5, 24.75, col.stone);
  const back: Pt[] = [[X, 311.9], [X, 335.9], [-474.96, 336.65], [-438.9, 333.75], [-435.35, 329.7], [-436.2, 320.2], [-434.95, 320.1], [-435.1, 316.5], [-434.45, 316.2], [-434.4, 311.95]];
  mass([...back].reverse(), 15.5, 24.9, col.brick);
  // The old rooms rise behind, with glass in their hipped roofs.
  const hall: Pt[] = [[X, 284.45], [-434.6, 284.55], [-433.95, 303], [-434.38, 311.92], [X, 311.88]];
  mass(hall, 14, 31.1, col.old);
  for (const [x0, x1, y0, y1, z] of [[-474, -463, 285.3, 294, 32.8], [-462, -435.8, 285.4, 294, 33.2], [-474, -463, 295, 302, 32.2], [-462, -442, 295, 304, 34.2], [-462, -442, 304.6, 311, 32.6]]) hipped(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 30.7, z, 2.5, 2.5, z > 33 ? col.glazed : col.roof);
  solids.push([front], [[...back].reverse()], [hall]);
  const south = wall([X, 284.44], [-434.6, 284.54], 0), w = south.w / 2;
  courses(m.fine, south, -w, w, 25.2, 30.6, 0.55); for (const z of [26.6, 29.2]) { box(m.card, south, -w, z, w, z + 0.3, 0, 0.14, col.trim); line(m.ink, south, -w, z + 0.3, w, z + 0.3, 0.145); }
  for (let i = 0; i < front.length - 1; i++) { const g = wall(front[i], front[i + 1], 0); if (g.w > 2) courses(m.fine, g, -g.w / 2, g.w / 2, 16.8, 24.2, 0.62, i === 1 ? [oblong(-4, 16, 4, 25)] : [], 1.5); }

  // The portal: an arch between columns, under a deep frieze.
  const g = wall([X + 0.3, 276.85], [-466.4, 276.95], 0), hw = g.w / 2;
  for (const e of [-1, 1]) box(m.card, g, e > 0 ? hw - 1.5 : -hw, UPPER, e > 0 ? hw : -hw + 1.5, 23.1, -0.2, 0.55, col.stone);
  box(m.card, g, -hw, 23.1, hw, 24.6, -0.2, 0.6, col.stone); box(m.card, g, -hw - 0.15, 24.6, hw + 0.15, 25.05, -0.2, 0.8, col.trim);
  for (const [a, b, d] of [[23.1, 24.6, 0.606], [24.6, 25.05, 0.806]]) outline(m.ink, g, oblong(-hw, a, hw, b), d);
  for (let s = -hw + 0.4; s < hw - 0.2; s += 0.42) box(m.card, g, s, 23.15, s + 0.2, 23.45, 0.6, 0.74, col.trim);
  const door = arch(0, 1.15, UPPER, 21.4, 10);
  face(m.card, g, door, [], 0.02, col.door); outline(m.ink, g, door, 0.03); hood(m, g, 0, 1.15, 21.4, 0.35, 0.3, col.trim, 0.2, 9);
  for (const s of [-0.4, 0.4]) line(m.ink, g, s, UPPER, s, 21.4, 0.03);
  line(m.ink, g, -1.15, 20.7, 1.15, 20.7, 0.03);
  words(m.card, g, roman, "LEEDS ART GALLERY", 0.17, 0, 20.95, 0.04, col.sash);
  for (const e of [-1, 1]) for (const s of [1.35, 2.3]) { turned(m.card, spot(g, e * s, 0.3), 0, [[0.2, UPPER], [0.2, UPPER + 0.2], [0.14, UPPER + 0.3], [0.13, 20.7], [0.22, 20.95]], col.trim, 8); if (s > 2) { const r = oblong(e * 1.82 - 0.36, UPPER + 0.3, e * 1.82 + 0.36, 20.8); face(m.card, g, r, [], 0.02, col.pane); outline(m.ink, g, r, 0.03); } }
  for (const e of [-1, 1]) { box(m.card, g, e * 1.85 - 0.75, 20.95, e * 1.85 + 0.75, 21.35, 0, 0.55, col.trim); const r = oblong(e * (hw - 0.75) - 0.3, 19.6, e * (hw - 0.75) + 0.3, 22.8); face(m.card, g, r, [], 0.57, col.teal); outline(m.ink, g, r, 0.58); } // a banner on each side
  // One slit in the blank wall.
  const slit = wall([-466.2, 278.9], [-461.1, 279], 0), r = oblong(-1, 22, 1, 22.45); face(m.card, slit, r, [], 0.015, col.pane); outline(m.ink, slit, r, 0.02); box(m.card, slit, -1.2, 22.45, 1.2, 22.7, 0, 0.25, col.trim);

  // Two terraces with steps. A bronze lies on the upper one.
  const low = wall([-478.6, 268.3], [-438.6, 268.9], 0), b = low.w / 2, deck: Pt[] = [spot(low, -b), spot(low, b), [-438.65, 275.05], [-458.12, 274.45], [-458.1, 278.9], [-478.6, 278.9]];
  m.card.cap([deck], LOWER, col.trim); floors.push({ poly: [deck], z: LOWER });
  steps(m, low, -b, b, 15, LOWER, 10, 0.3, 0, col.trim, floors, true);
  const west = wall([-478.6, 278.9], spot(low, -b), 0); face(m.card, west, oblong(-west.w / 2, 13, west.w / 2, LOWER), [], 0, col.old); line(m.ink, west, -west.w / 2, LOWER, west.w / 2, LOWER, 0.005);
  const shut = wall([X, 278.9], [-478.6, 278.9], 0); face(m.card, shut, oblong(-shut.w / 2, 13, shut.w / 2, LOWER), [], 0, col.old);
  const up: Pt[] = [[-476, 274.2], [-460.2, 274.4], [-460.2, 279], [-476, 279]], h = wall(up[0], up[1], 0), uw = h.w / 2;
  m.card.cap([up], UPPER, col.trim); floors.push({ poly: [up], z: UPPER });
  for (const [i, j] of [[1, 2], [2, 3], [3, 0]]) { const e = wall(up[i], up[j], 0); face(m.card, e, oblong(-e.w / 2, LOWER - 0.1, e.w / 2, UPPER), [], 0, col.old); line(m.ink, e, -e.w / 2, UPPER, e.w / 2, UPPER, 0.005); }
  steps(m, h, -uw, uw - 5.6, LOWER, UPPER, 8, 0.3, 0, col.trim, floors, true);
  face(m.card, h, oblong(uw - 5.6, LOWER - 0.1, uw, UPPER), [], 0, col.old); line(m.ink, h, uw - 5.6, UPPER, uw, UPPER, 0.005);
  for (const s of [-uw + 0.1, -uw / 3 - 0.4, uw - 5.8]) { const a = (d: number, z: number) => { const q = spot(h, s, d); return [...q, z]; }; for (const [d, z] of [[0, UPPER], [2.4, LOWER]]) beam(m.card, a(d, z), a(d, z + 0.95), 0.03, col.rail); beam(m.card, a(0, UPPER + 0.95), a(2.4, LOWER + 0.95), 0.035, col.rail); }
  box(m.card, h, uw - 4.6, UPPER, uw - 1, UPPER + 0.5, -1.9, -0.5, col.stone); outline(m.ink, h, oblong(uw - 4.6, UPPER, uw - 1, UPPER + 0.5), -0.495);
  loft(m.card, spot(h, uw - 4.3, -1.2), 0.012, UPPER + 0.5, [[0.1, 0.55, 0.12, 0.2], [0.35, 0.75, 0.3, 0.4], [0.8, 0.35, 0.3, 0.25], [1.5, 0.3, 0.35, 0.28], [2.1, 0.6, 0.4, 0.42], [2.6, 0.75, 0.28, 0.3], [3, 0.3, 0.3, 0.28]], col.bronze);
}

// --- Henry Moore Institute ----------------------------------------------------------

function moore(solids: Poly[], floors: Floor[]) {
  // Its own axes: u along the granite front, v up Cookridge Street.
  const p = plan([-425.67, 281.7], 0.0725), W = 22.95, L = 26, DEEP = 17.85, TOP = 30.4;
  const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), 0);
  const plot: Pt[] = [[0, 0], [W, 0], [W, L], [0.9, L], [0.9, 18.2], [3.5, 18.2], [3.5, 8.4], [0.2, 8.4]].map(([u, v]) => p(u, v));
  solids.push([plot]);
  const south = f([0, 0], [W, 0]), w = W / 2;
  // The cut end of the terrace: a rendered gable with five pots.
  const gable: P2[] = [[-w - 0.03, 14.5], [w + 0.03, 14.5], [w + 0.03, TOP + 0.3], [6.6, 31.6], [6.6, 33.3], [3.8, 33.3], [3.8, 31.5], [1.5, TOP + 0.2], [-w - 0.03, TOP + 0.2]];
  block(m.card, south, gable, -0.5, 0, col.render, true); outline(m.ink, south, gable.slice(2), 0.006, false);
  box(m.card, south, 3.6, 33.3, 6.8, 33.55, -0.7, 0.15, col.render); for (let k = 0; k < 5; k++) turned(m.card, spot(south, 4.1 + k * 0.55, -0.25), 0, [[0.2, 33.5], [0.16, 34.2]], col.brick, 6);
  // Black granite: one slot, off centre, and five windows cut from the top edge.
  const d = 0.75, a = -w + 0.7, b = w - 0.75, top = 29.45, slot = oblong(1.35, DEEP, 3.55, 26.9), at = [0, 1, 2, 3, 4].map((k) => -5.75 + k * 1.92);
  const edge: P2[] = [[a, 14.5], [b, 14.5], [b, top], ...at.slice().reverse().flatMap((s): P2[] => [[s + 0.47, top], [s + 0.47, top - 0.85], [s - 0.47, top - 0.85], [s - 0.47, top]]), [a, top]];
  face(m.card, south, edge, [slot], d, col.black); sides(m.card, south, edge, 0, d, col.black); sides(m.card, south, slot, -0.6, d, col.black, true); outline(m.ink, south, edge, d + 0.006); outline(m.ink, south, slot, d + 0.006);
  face(m.card, south, slot, [], 0.1, col.sash); box(m.card, south, 1.35, 20.7, 3.55, 20.9, 0.1, 0.6, col.black); face(m.card, south, oblong(1.35, DEEP, 3.55, 20.7), [], 0.11, col.door); line(m.ink, south, 2.45, DEEP, 2.45, 20.7, 0.12);
  courses(m.fine, south, a, b, DEEP + 0.7, top, 0.95, [slot, ...at.map((s) => oblong(s - 0.47, top - 0.85, s + 0.47, top))], 1.9, d + 0.006);
  for (const s of at) { const r = oblong(s - 0.42, top - 0.83, s + 0.42, top + 0.35); face(m.card, south, r, [], 0.015, col.pane); outline(m.ink, south, r, 0.02); }
  // The platform and its five flights, set at a slant between six blocks.
  const g = f([-0.7, -4.4], [W + 1.4, -4.4]), gw = g.w / 2, deck: Pt[] = [p(-0.7, -0.74), p(-0.7, -4.4), p(W + 1.4, -4.4), p(W + 1.4, -0.74)];
  m.card.cap([deck], DEEP, col.step); floors.push({ poly: [deck], z: DEEP });
  for (const u of [-0.7, W + 1.4]) { const e = u < 0 ? f([u, -0.4], [u, -4.4]) : f([u, -4.4], [u, -0.4]); face(m.card, e, oblong(-e.w / 2, 14.5, e.w / 2, DEEP), [], 0, col.black); }
  const each = (2 * gw - 6 * 0.9) / 5;
  for (let k = 0; k <= 5; k++) {
    const s = -gw + k * (each + 0.9); box(m.card, g, s, 14.5, s + 0.9, DEEP + 0.001, -0.01, 2.2, col.black); outline(m.ink, g, oblong(s, 14.5, s + 0.9, DEEP), 2.206);
    if (k === 5) break;
    steps(m, g, s + 0.9, s + 0.9 + each, 16.1, DEEP, 10, 0.32, -1.1, col.step, floors);
    const q = (x: number, z: number) => [...spot(g, s + 1.1, x), z]; beam(m.card, q(-1.0, DEEP), q(-1.0, DEEP + 0.95), 0.035, col.rail); beam(m.card, q(2.1, 16.7), q(2.1, 17.75), 0.035, col.rail); beam(m.card, q(-1.0, DEEP + 0.95), q(2.1, 17.75), 0.04, col.rail);
  }
  // The houses on Cookridge Street: brick, four storeys, three doors.
  const east = f([W, 0], [W, L]), n = 9, gap = L / n, holes: P2[][] = [];
  const row = (h: Wall, at: number[], out: P2[][]) => { for (const s of at) for (const [z, y, k] of [[19.4, 21.8, 3], [22.9, 25.3, 3], [26.3, 28.1, 2]]) { out.push(sash(m, h, s, 0.55, z, y, tint, false, 2, k)); box(m.card, h, s - 0.7, z - 0.15, s + 0.7, z, 0, 0.12, col.trim); box(m.card, h, s - 0.7, y, s + 0.7, y + 0.28, 0, 0.06, col.trim); } };
  row(east, Array.from({ length: n }, (_, i) => (i - 4) * gap), holes);
  for (const i of [-3, 0, 3]) { const s = (i + 0.0) * gap + gap / 2; pilaster(m, east, s - 0.75, 17, 19.2, 0.13, 0.12, { stone: col.trim, trim: col.trim }, 0); pilaster(m, east, s + 0.75, 17, 19.2, 0.13, 0.12, { stone: col.trim, trim: col.trim }, 0); face(m.card, east, oblong(s - 0.6, 16, s + 0.6, 19.1), [], 0.02, col.door); outline(m.ink, east, oblong(s - 0.6, 16, s + 0.6, 19.1), 0.03); }
  face(m.card, east, oblong(-L / 2, 14.5, L / 2, 29.4), holes, 0, col.brick);
  const north = f([W, L], [0.9, L]), nh: P2[][] = []; row(north, [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], nh); face(m.card, north, oblong(-north.w / 2, 14.5, north.w / 2, 29.4), nh, 0, col.brick);
  // West: two ends, and between them the wall of oak panels in a bronze grid that closes the old yard.
  for (const [q, r, c] of [[[0.9, L], [0.9, 18.2], col.brick], [[0.9, 18.2], [3.5, 18.2], col.brick], [[3.5, 18.2], [3.5, 8.4], col.render], [[3.5, 8.4], [0.2, 8.4], col.brick], [[0.2, 8.4], [0, 0], col.brick]] as [Pt, Pt, Color][]) {
    const h = f(q, r), hw = h.w / 2, high = c === col.render ? 24.6 : 29.4;
    face(m.card, h, oblong(-hw, 14.5, hw, high), [], 0, c); m.ink.line([...p(...q), 15], [...p(...q), 29.4]);
    if (c === col.render) for (let z = 17; z <= high; z += 1.9) { line(m.ink, h, -hw, z, hw, z, 0.006); for (let s = -hw; s <= hw + 0.01; s += h.w / 6) line(m.ink, h, s, 15, s, high, 0.006); }
  }
  const eaves = (q: Pt[]) => { skin(m.card, [[0, 29.4], [0.3, 29.55], [0.3, 29.85], [0, 29.9]].map(([o, z]) => ({ pts: grow(q, o), z })), col.trim, m.ink, [1, 2]); };
  const long = [p(W - 9.5, 0.52), p(W, 0.52), p(W, L), p(W - 9.5, L)], arms = [[p(0.05, 0.52), p(W - 9.52, 0.52), p(W - 9.52, 8.4), p(0.25, 8.4)], [p(0.9, 18.2), p(W - 9.52, 18.2), p(W - 9.52, L), p(0.9, L)]];
  for (const q of [long, ...arms]) eaves(q);
  hipped(m, [long[1], long[2], long[3], long[0]], 29.9, 31.5, 0, 4, col.slate, col.render); for (const q of arms) hipped(m, q as [Pt, Pt, Pt, Pt], 29.88, 31.1, 0, 0, col.slate, col.brick);
  const yard = [p(3.5, 8.4), p(W - 9.5, 8.4), p(W - 9.5, 18.2), p(3.5, 18.2)]; m.card.cap([yard], 24.6, col.glazed);
  for (const [q, r] of [[p(3.5, 18.22), p(W - 9.5, 18.22)], [p(W - 9.5, 18.2), p(W - 9.5, 8.4)], [p(W - 9.5, 8.38), p(3.5, 8.38)]]) { const h = wall(q, r, 0); face(m.card, h, oblong(-h.w / 2, 24.5, h.w / 2, 29.4), [], 0, col.brick); }
}

/** A light bridge over Alexander Street joins the two galleries. */
function bridge() {
  const g = wall([-434, 302.45], [-426.65, 302.4], 0), w = g.w / 2;
  for (const h of [g, wall([-426.65, 303.9], [-434, 303.95], 0)]) { face(m.card, h, oblong(-w, 21.4, w, 24), [], 0, col.glazed); outline(m.ink, h, oblong(-w, 21.4, w, 24), 0.006); for (let s = -w; s < w; s += 1.2) line(m.ink, h, s, 21.4, s, 24, 0.006); }
  const r: Pt[] = [[-434, 302.45], [-426.65, 302.4], [-426.65, 303.9], [-434, 303.95]]; m.card.cap([r], 24, col.trim); m.card.cap([r], 21.4, col.trim, true);
}

// --- The memorial and the gardens ----------------------------------------------------

function memorial(height: Height, solids: Poly[], floors: Floor[]) {
  const c: Pt = [-425.3, 262], z = height(...c), a = Math.PI / 8, ring = (r: number) => Array.from({ length: 8 }, (_, i): Pt => [c[0] + r * Math.cos((i / 8) * 2 * Math.PI + a), c[1] + r * Math.sin((i / 8) * 2 * Math.PI + a)]), Q = Math.SQRT2, sq = Math.PI / 4;
  [3.1, 2.7, 2.3].forEach((r, k) => { const y = z + 0.17 * (k + 1); skin(m.card, [{ pts: ring(r), z: z - 1 }, { pts: ring(r), z: y }], col.marble, m.ink, [1]); m.card.cap([ring(r)], y, col.marble); floors.push({ poly: [ring(r)], z: y }); });
  turned(m.card, c, z, [[2.05, 0.5], [2, 0.62], [1.5, 0.72]], col.poppy, 8, m.fine, [0, 1]); // wreaths all round
  turned(m.card, c, z, [[1.35 * Q, 0.5], [1.35 * Q, 1.75], [1.45 * Q, 1.8], [1.45 * Q, 1.95], [1.05 * Q, 2.05]], col.marble, 4, m.ink, [1, 2, 3, 4], true, sq);
  turned(m.card, c, z, [[0.95 * Q, 2.04], [0.95 * Q, 2.4], [0.78 * Q, 2.5], [0.56 * Q, 6.6], [0.68 * Q, 6.65], [0.68 * Q, 6.9], [0.4 * Q, 7]], col.marble, 4, m.ink, [1, 2, 3, 4, 5], true, sq);
  solids.push([ring(1.9)]);
  for (const k of [0, 1, 2, 3]) { // an owl on each corner, a flag and a wreath on the plain sides
    const t = sq + (k * Math.PI) / 2; owl(m, [c[0] + 1.25 * Math.cos(t), c[1] + 1.25 * Math.sin(t)], t, z + 1.95, 0.6, { gold: col.marble, dark: col.bronze });
    if (k % 2) { const n = k === 1 ? Math.PI : 0, g = { o: [c[0] + 1.37 * Math.cos(n), c[1] + 1.37 * Math.sin(n)] as Pt, t: [-Math.sin(n), Math.cos(n)] as Pt, n: [Math.cos(n), Math.sin(n)] as Pt, z }; outline(m.ink, g, disc(0, 1.15, 0.32, 12), 0.01); outline(m.fine, g, disc(0, 1.15, 0.2, 10), 0.01); }
  }
  // Peace on the north side with her dove, St George on the south, and the angel over both.
  const figure = (q: Pt, y: number, k: number, turn: number, robe: boolean) => {
    turned(m.card, q, y, ((robe ? [[0.36, 0], [0.33, 0.5], [0.24, 1], [0.3, 1.35], [0.22, 1.55], [0.09, 1.62], [0.15, 1.72], [0.15, 1.88], [0.03, 2]] : [[0.25, 0], [0.22, 0.6], [0.2, 0.95], [0.3, 1.4], [0.22, 1.56], [0.09, 1.62], [0.15, 1.72], [0.15, 1.9], [0.03, 2]]) as [number, number][]).map(([r, h]) => [r * k, h * k]), col.bronze, 7, m.fine, [2, 4], true);
    for (const e of [-1, 1]) { const s = [q[0] - Math.sin(turn) * e * 0.27 * k, q[1] + Math.cos(turn) * e * 0.27 * k, y + 1.42 * k], h = [q[0] + Math.cos(turn) * 0.42 * k - Math.sin(turn) * e * 0.12 * k, q[1] + Math.sin(turn) * 0.42 * k + Math.cos(turn) * e * 0.12 * k, y + 1.12 * k]; beam(m.card, s, h, 0.065 * k, col.bronze); }
  };
  figure([c[0], c[1] + 1.15], z + 1.95, 1.0, Math.PI / 2, true); figure([c[0], c[1] - 1.15], z + 2.1, 1.0, -Math.PI / 2, false);
  loft(m.card, [c[0] - 0.9, c[1] - 1.2], 0, z + 1.95, [[0, 0.1, 0.05, 0.06], [0.5, 0.15, 0.16, 0.14], [1.2, 0.15, 0.18, 0.15], [1.7, 0.2, 0.12, 0.12]], col.bronze);
  beam(m.card, [c[0] + 0.5, c[1] - 1.45, z + 2], [c[0] + 0.3, c[1] - 1.4, z + 4.6], 0.03, col.bronze);
  figure(c, z + 7, 1.15, Math.PI / 2, true);
  for (const e of [-1, 1]) { const g = { o: [c[0] + e * 0.12, c[1] - 0.22] as Pt, t: [0.94, -e * 0.34] as Pt, n: [-e * 0.34, -0.94] as Pt, z: z + 7 }, r: P2[] = [[0, 1.2], [e * 0.45, 0.95], [e * 0.95, 1.5], [e * 1.05, 2.9], [e * 0.6, 2.35], [e * 0.15, 1.85]], q = e > 0 ? r : [...r].reverse(); block(m.card, g, q, -0.04, 0.04, col.bronze, true); for (let k = 1; k < 5; k++) line(m.fine, g, e * 0.2 * k, 1.1 + k * 0.05, e * (0.2 + 0.2 * k), 1.8 + k * 0.24, 0.045); }
  // Low iron railings, eight-sided like the steps.
  const out = ring(3.9), up = (q: Pt, h: number) => [...q, height(...q) + h];
  out.forEach((q, i) => { const r = out[(i + 1) % 8], n = 8; turned(m.card, q, height(...q), [[0.05, -0.3], [0.05, 0.95], [0.09, 1], [0.01, 1.1]], col.dark, 4); beam(m.card, up(q, 0.85), up(r, 0.85), 0.025, col.dark); beam(m.card, up(q, 0.2), up(r, 0.2), 0.02, col.dark); for (let k = 0; k < n; k++) { const x: Pt = [q[0] + ((r[0] - q[0]) * k) / n, q[1] + ((r[1] - q[1]) * k) / n]; m.ink.line(up(x, 0.2), up(x, 0.85)); } });
  solids.push([out]);
}

/** Raised beds along the road, with the row of clipped plane trees that the lidar shows, and a seat round each. */
function gardens(city: City, height: Height, solids: Poly[]) {
  const beds: [number, number, number, number][] = [[-489, 252, -476, 255], [-467, 251.3, -455, 254.3], [-444, 251.5, -431, 254.8]];
  for (const [x0, y0, x1, y1] of beds) {
    const r: Pt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = Math.max(...r.map((q) => height(...q))) + 0.45;
    skin(m.card, [{ pts: grow(r, 0.25), z: z - 1.2 }, { pts: grow(r, 0.25), z }, { pts: grow(r, -0.1), z }, { pts: grow(r, -0.1), z: z - 0.12 }], col.trim, m.ink, [1, 2]);
    m.card.cap([grow(r, -0.1)], z - 0.12, new Color("#dfe0c0")); solids.push([grow(r, 0.25)]);
  }
  for (const [x, y] of [[-505.5, 266], [-499, 265.6], [-492.5, 265.4], [-485.5, 265.2], [-463, 262.5], [-457.5, 262], [-451, 262], [-445.5, 262.5]] as Pt[]) if (!city.trees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 3)) city.trees.push([x, y]);
}
