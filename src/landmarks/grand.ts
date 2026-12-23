// The Grand Theatre and Opera House, New Briggate, 1877-78, by George Corson with James Robertson Watson. Hard red brick with stone dressings and slate roofs.
// From the listing and the Theatres Trust: three parts to the street. On the left the theatre: four round arches, the middle pair inside a larger one, a balustrade, an arcade of
// Romanesque windows (1, 3 and 1), round corner turrets, and a gable with a rose window between two pyramid roofs. In the middle six shops under two rows of small round-headed
// lights and four large windows. On the right the Assembly Rooms (Howard Assembly Room, once the Plaza cinema): a squat tower with a pyramid roof, whose lowest floor was
// cased in cement for the cinema, with a mask and a fan over the door.
// The plan comes from the map, the roofs and the fly tower from the lidar, the heights of the front from one photograph with the lidar as a check. The shop arches are as restored about 2021.
// Guessed: the windows on Harrison Street, the walls round the yard inside, and the carving, which is only hinted at.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, box, courses, hipped, hood, line, sash, sheets, type Sheets, spot, steps, take, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, disc, drum, face, type Frame, oblong, outline, type P2, run, sides, turned, wall, words } from "./kit.ts";

const ID = 2747160;
const col = {
  brick: new Color("#c08a75"), rear: new Color("#b98a76"), dark: new Color("#a87765"), stone: new Color("#dccba6"), trim: new Color("#e6d8b8"), slate: new Color("#a7a8aa"), lead: new Color("#c4c3ba"),
  pane: new Color("#7f8d8f"), sash: new Color("#5f564d"), black: new Color("#5a534c"), door: new Color("#8a4f45"), render: new Color("#ddd8c9"), light: new Color("#e9e5d8"), sheet: new Color("#f3efe2"),
  floor: new Color("#d9ceb6"), shade: new Color("#c9b797"), iron: new Color("#5d5750"), brown: new Color("#6b5d50"), flat: new Color("#d8d0bd"),
};
const glassy = { trim: col.trim, pane: col.pane, sash: col.sash };
let m: Sheets = sheets();

/** The corners on New Briggate, from the north: the theatre, the bend, and Harrison Street. */
const N: Pt = [6.8, 309.4], M: Pt = [0.6, 298.1], S: Pt = [-15.3, 266.1], S2: Pt = [-9.9, 263.6], H1: Pt = [3, 260.6], H2: Pt = [33, 252.8];
const B = 21;
/** Along the theatre front to the north, and into the building. */
const p = (a: number, b: number): Pt => [M[0] + 0.481 * a + 0.877 * b, M[1] + 0.877 * a - 0.481 * b];
/** The same for the shops: a runs north from Harrison Street. */
const q = (a: number, b: number): Pt => [S[0] + 0.445 * a + 0.8955 * b, S[1] + 0.8955 * a - 0.445 * b];
const LONG = 35.73, TOWER = 6.5;

export function grand(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  const old = city.buildings.find((b) => b.id === ID), floors: Floor[] = [];
  take(city, ID);
  if (old) opera(city, old);
  theatre(wall(N, M, B), floors);
  shops(wall(q(LONG, 0.25), q(TOWER, 0.25), B), height);
  assembly(roman);
  behind();
  bridge();

  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(4, 34, -288);
  body.castShadow = body.receiveShadow = true;
  const solids: Poly[] = [[[p(0, 3.8), p(12.9, 3.8), [20.8, 306], [32.3, 304.8], [55.6, 299.7], [47.1, 249.9], [46.2, 246.7], [32.4, 250.5], H2, H1, S2, S, q(1.8, 0), q(1.8, 1.3), q(4.7, 1.3), q(4.7, 0), q(TOWER, 0), q(TOWER, 0.25), q(LONG, 0.25)]]];
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids, floors,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 75; },
  };
}

/** Opera North's own block, south of Harrison Street, stays a plain building. */
function opera(city: City, old: Building) {
  const { name: _n, low: _l, trims: _t, ...rest } = old;
  const plain = (id: number, ring: Pt[], h: number, seed: number): Building => ({ ...rest, id, polys: [[ring]], h, seed, material: "brick", tint: "#c08a75", windows: "strip", shopless: true, roof: { kind: "flat" } });
  city.buildings.push(plain(-ID, [[-3.8, 235], [22.9, 229.3], [24.8, 243.4], [28.3, 245.2], [2, 250.5], [-0.3, 250.9]], 16.2, 0.2), plain(-ID - 1, [[22.9, 229.3], [22.5, 226.5], [45.4, 222.2], [48.6, 238.5], [44.2, 239.5], [45.2, 243.2], [31.6, 247], [30.4, 242.4], [24.8, 243.4]], 13.2, 0.2));
}

/** A flat plate with holes and some thickness, closed on both sides. */
function plate(f: Frame, r: P2[], holes: P2[][], d0: number, d1: number, c: Color) {
  face(m.card, f, r, holes, d1, c); face(m.card, f, r, holes, d0, c, true); sides(m.card, f, r, d0, d1, c);
  for (const h of holes) { sides(m.card, f, h, d0, d1, c, true); outline(m.ink, f, h, d1 + 0.006); }
}
/** A course that stands out of the wall, with ink on its edges. */
const band = (f: Frame, s0: number, s1: number, z0: number, z1: number, out: number, c = col.stone) => { block(m.card, f, oblong(s0, z0, s1, z1), 0, out, c); for (const z of [z0, z1]) line(m.ink, f, s0, z, s1, z, out + 0.004); };
/** A row of small blocks under a course. */
const teeth = (f: Frame, s0: number, s1: number, z0: number, z1: number, step: number, out: number, c = col.stone) => { const n = Math.round((s1 - s0) / step); for (let k = 0; k < n; k++) { const s = s0 + ((k + 0.5) / n) * (s1 - s0); block(m.card, f, oblong(s - step * 0.27, z0, s + step * 0.27, z1), 0, out, c); } };
/** Brick courses, close up only. */
const bricks = (f: Frame, s0: number, s1: number, z0: number, z1: number, holes: P2[][] = [], d = 0.006) => courses(m.fine, f, s0, s1, z0, z1, 0.45, holes, 0, d);

/** The west front of the theatre. s runs from north to south, z from the floor of the street at the door. */
function theatre(f: Wall, floors: Floor[]) {
  const w = f.w / 2, bays = [-4.4, 4.4], piers: [number, number][] = [[-w, -5.35], [-3.45, -2.35], [2.35, 3.45], [5.35, w]], TOP = 14.4;
  // --- The ground floor: open arches with a porch behind them.
  const FLOOR = 0.5, DEEP = -3.8, IN = -0.8, spring = 4.35, doors = bays.map((c) => arch(c, 0.84, -1.5, spring, 10)), big = arch(0, 2.3, -1.5, spring, 18), round = bays.map((c) => disc(c, 6.5, 0.42, 16));
  const eye = disc(0, 5.95, 0.44, 16), cut = [...doors, big];
  const winS = bays.map((c) => arch(c, 0.78, 9.2, 11.1, 8)), winC = [-1.5, 0, 1.5].map((c) => arch(c, 0.58, 9.2, 11.2, 8)), wins = [...winS, ...winC];
  face(m.card, f, oblong(-w, -2, w, 8.27), [...cut, ...round], 0, col.stone);
  face(m.card, f, oblong(-w, 8.27, w, TOP), wins, 0, col.stone);
  for (const r of cut) { sides(m.card, f, r, IN, 0, col.trim, true); outline(m.ink, f, r, 0.006); }
  round.forEach((r, i) => {
    sides(m.card, f, r, -0.25, 0, col.trim, true); face(m.card, f, r, [], -0.25, col.pane); outline(m.ink, f, r, 0.006);
    const c = bays[i], sq = oblong(c - 0.82, 5.65, c + 0.82, 7.35); outline(m.ink, f, sq, 0.006); outline(m.ink, f, disc(c, 6.5, 0.62, 18), 0.006);
    for (const s of [-1, 1]) line(m.fine, f, c + s * 0.42, 6.5, c, 6.5, -0.24);
  });
  // The middle pair of arches stands in the large one, on a round column.
  const half = (c: number, r: number, n = 8): P2[] => Array.from({ length: n + 1 }, (_, k): P2 => { const t = Math.PI * (1 - k / n); return [c + r * Math.cos(t), spring + r * Math.sin(t)]; });
  const outer: P2[] = Array.from({ length: 19 }, (_, k): P2 => { const t = (k / 18) * Math.PI; return [2.29 * Math.cos(t), spring + 2.29 * Math.sin(t)]; });
  plate(f, [...outer, ...half(-1.14, 0.96), ...half(1.14, 0.96)], [eye], -0.62, -0.28, col.trim);
  outline(m.ink, f, half(-1.14, 0.96), -0.27, false); outline(m.ink, f, half(1.14, 0.96), -0.27, false); outline(m.ink, f, disc(0, 5.95, 0.6, 18), -0.27);
  const shaft = (s: number, d: number, z0: number, z1: number, r: number, c = col.stone) => turned(m.card, spot(f, s, d), f.z, [[r * 1.6, z0], [r * 1.6, z0 + 0.18], [r, z0 + 0.32], [r, z1 - 0.42], [r * 1.25, z1 - 0.36], [r * 1.8, z1 - 0.06], [r * 1.8, z1]], c, 8, m.ink, [1, 5], false);
  shaft(0, -0.45, FLOOR, spring, 0.17, col.door);
  for (const s of [-2.2, 2.2]) shaft(s, -0.45, FLOOR, spring, 0.12);
  // Voussoirs: rings in steps, as Romanesque arches have.
  hood(m, f, 0, 2.3, spring, 0.34, 0.12, col.trim, 0, 12); hood(m, f, 0, 2.64, spring, 0.3, 0.2, col.stone, 0, 12);
  for (const c of bays) { hood(m, f, c, 0.84, spring, 0.26, 0.14, col.trim); for (const s of [-1, 1]) turned(m.card, spot(f, c + s * 0.95, 0.14), f.z, [[0.1, 0.2], [0.1, spring - 0.3], [0.17, spring]], col.trim, 6); }
  // The porch: its walls, ceiling, floor, steps and doors.
  const L = -w + 0.4, R = w - 0.4, ceil = 7.4;
  face(m.card, f, oblong(L, -2, R, ceil), cut, IN, col.trim, true);
  face(m.card, f, oblong(L, FLOOR - 1, R, ceil), [], DEEP, col.door);
  for (const [s, flip] of [[L, false], [R, true]] as const) { const g = flip ? wall(spot(f, s, DEEP), spot(f, s, IN), f.z) : wall(spot(f, s, IN), spot(f, s, DEEP), f.z); face(m.card, g, oblong(-g.w / 2, FLOOR - 1, g.w / 2, ceil), [], 0, col.trim, false); }
  const flat = (s0: number, s1: number, d0: number, d1: number) => [spot(f, s0, d0), spot(f, s0, d1), spot(f, s1, d1), spot(f, s1, d0)];
  m.card.cap([flat(L, R, DEEP, IN)], f.z + ceil, col.trim, true);
  m.card.cap([flat(L, R, DEEP, -0.9)], f.z + FLOOR, col.floor);
  floors.push({ poly: [flat(L, R, DEEP, -0.9)], z: f.z + FLOOR });
  for (const [a, b] of [[-5.24, -3.56], [-2.3, 2.3], [3.56, 5.24]]) steps(m, f, a, b, -0.1, FLOOR, 3, 0.3, -0.9, col.floor, floors);
  for (const c of [-4.4, -1.15, 1.15, 4.4]) { const r = arch(c, 0.85, FLOOR, 3.1, 8); block(m.card, f, arch(c, 1.02, FLOOR, 3.1, 8), DEEP, DEEP + 0.08, col.trim); face(m.card, f, r, [], DEEP + 0.09, col.pane); outline(m.ink, f, r, DEEP + 0.1); for (const s of [-0.42, 0, 0.42]) block(m.card, f, oblong(c + s - 0.045, FLOOR, c + s + 0.045, 3.1), DEEP + 0.09, DEEP + 0.14, col.door); for (const z of [1.3, 3.05]) block(m.card, f, oblong(c - 0.85, z, c + 0.85, z + 0.1), DEEP + 0.09, DEEP + 0.15, col.door); }
  // --- The piers: black foot, a bill in a frame, a stone cap, then brick.
  for (const [a, b] of piers) {
    box(m.card, f, a, -2, b, 1.15, 0, 0.42, col.black); box(m.card, f, a + 0.04, 1.15, b - 0.04, 4.2, 0, 0.34, col.stone); box(m.card, f, a - 0.04, 4.2, b + 0.04, 4.62, 0, 0.48, col.trim);
    outline(m.ink, f, oblong(a - 0.04, 4.2, b + 0.04, 4.62), 0.485); outline(m.ink, f, oblong(a, -0.5, b, 1.15), 0.425);
    const bill = oblong(a + 0.16, 1.4, b - 0.16, 3.7); block(m.card, f, bill, 0.34, 0.4, col.sheet); outline(m.ink, f, bill, 0.405); for (const z of [3.1, 2.9, 1.7]) line(m.fine, f, a + 0.28, z, b - 0.28, z, 0.41);
    block(m.card, f, oblong(a, 4.62, b, TOP - 0.05), 0, 0.27, col.brick); bricks(f, a, b, 4.9, 13, [], 0.276);
    for (const s of [a, b]) line(m.ink, f, s, 4.62, s, 13, 0.275);
    block(m.card, f, oblong(a - 0.02, 8.0, b + 0.02, 8.27), 0, 0.36, col.stone); block(m.card, f, oblong(a - 0.02, 9.0, b + 0.02, 9.18), 0, 0.36, col.stone);
    turret(f, a < -5 ? a + 0.5 : a > 5 ? b - 0.5 : (a + b) / 2);
  }
  // --- The balustrade under the windows, on corbels.
  for (const [a, b] of [[-5.35, -3.45], [-2.35, 2.35], [3.45, 5.35]]) {
    band(f, a, b, 8.0, 8.27, 0.34); teeth(f, a, b, 7.7, 8.0, 0.42, 0.24);
    balustrade(m, { ...f, o: spot(f, 0, 0.42) }, a, b, 8.27, 0.85, b - a, col.stone, 0.24, false);
  }
  // --- The windows.
  wins.forEach((h, i) => {
    const c = i < 2 ? bays[i] : (i - 3) * 1.5, r = i < 2 ? 0.78 : 0.58, z = i < 2 ? 11.1 : 11.2;
    sash(m, f, c, r, 9.2, z + r, glassy, true, 2, 2); hood(m, f, c, r, z, 0.2, 0.08, col.trim); hood(m, f, c, r + 0.2, z, 0.16, 0.16, col.stone);
    outline(m.ink, f, h, 0.007);
  });
  for (const s of [-2.24, -0.75, 0.75, 2.24, -5.27, -3.53, 3.53, 5.27]) turned(m.card, spot(f, s, 0.12), f.z, [[0.15, 9.2], [0.15, 9.35], [0.09, 9.45], [0.09, 10.75], [0.17, 11.08], [0.17, 11.18]], col.trim, 6, m.fine, [1, 4]);
  // --- The corbel table and the pierced parapet.
  for (const [a, b] of [[-5.35, -3.45], [-2.35, 2.35], [3.45, 5.35]]) {
    band(f, a, b, 12.85, 13.0, 0.12); teeth(f, a, b, 13.0, 13.35, 0.36, 0.22); band(f, a, b, 13.35, 13.55, 0.32);
    band(f, a, b, TOP - 0.2, TOP, 0.32);
    const n = Math.round((b - a) / 0.62); for (let k = 0; k < n; k++) { const c = a + ((k + 0.5) / n) * (b - a), r = arch(c, 0.2, 13.62, 13.9, 5); face(m.card, f, r, [], 0.01, col.brown); outline(m.fine, f, r, 0.015); }
  }
  // --- A square turret with a pyramid roof over each side bay.
  for (const sg of [-1, 1]) {
    const a = sg < 0 ? -w + 0.35 : 2.95, b = sg < 0 ? -2.95 : w - 0.35, back = -3.3, front = -0.12, c = (a + b) / 2;
    const ring = [spot(f, a, front), spot(f, b, front), spot(f, b, back), spot(f, a, back)];
    ring.forEach((x, i) => { const g = wall(x, ring[(i + 1) % 4], f.z), h = g.w / 2, holes = i === 0 ? [oblong(-0.62, 14.95, -0.08, 15.95), oblong(0.08, 14.95, 0.62, 15.95)] : []; face(m.card, g, oblong(-h, i ? 12 : 14.2, h, 16.5), holes, 0, col.brick); for (const o of holes) { sides(m.card, g, o, -0.25, 0, col.stone, true); face(m.card, g, o, [], -0.25, col.pane); outline(m.ink, g, o, 0.006); } if (!i) { for (const z of [14.7, 16.0]) block(m.card, g, oblong(-0.95, z, 0.95, z + 0.2), 0, 0.1, col.stone); m.fine.line(at(g, -0.62, 15.45, -0.24), at(g, 0.62, 15.45, -0.24)); } });
    const o = spot(f, c, (front + back) / 2), turn = Math.atan2(f.t[1], f.t[0]) + Math.PI / 4, r = ((b - a) / 2) * Math.SQRT2;
    turned(m.card, o, f.z, [[r, 16.3], [r * 1.1, 16.38], [r * 1.1, 16.6]], col.stone, 4, m.ink, [1, 2], false, turn);
    turned(m.card, o, f.z, [[r * 1.08, 16.61], [r * 0.84, 17.5], [r * 0.52, 19.2], [r * 0.22, 20.9]], col.slate, 4, m.ink, [], true, turn);
    turned(m.card, o, f.z, [[r * 0.24, 20.9], [0.12, 21.9], [0.05, 22.6], [0.16, 22.7], [0.16, 22.85], [0.02, 23]], col.lead, 6);
  }
  // --- The gable with the rose.
  const foot = 15.4, apex = 20.9, g: P2[] = [[-2.98, TOP], [2.98, TOP], [2.98, foot], [0, apex], [-2.98, foot]], rose = disc(0, 16.85, 1.32, 24);
  face(m.card, f, g, [rose], -0.06, col.brick); face(m.card, f, g, [], -0.55, col.brick, true);
  bricks(f, -2.3, 2.3, TOP + 0.5, 16.5, [rose], -0.053);
  sides(m.card, f, rose, -0.45, -0.06, col.stone, true); face(m.card, f, rose, [], -0.45, col.pane);
  block(m.card, f, oblong(-2.4, 14.95, 2.4, 15.2), -0.06, 0.1, col.stone); teeth(f, -2.3, 2.3, 14.62, 14.95, 0.4, 0.04);
  for (let k = 0; k < 24; k++) { const e = (r: number, j: number): P2 => [r * Math.cos((j / 24) * 2 * Math.PI), 16.85 + r * Math.sin((j / 24) * 2 * Math.PI)]; block(m.card, f, [e(1.32, k), e(1.62, k), e(1.62, k + 1), e(1.32, k + 1)], -0.06, 0.06, col.stone); }
  outline(m.ink, f, rose, -0.05); outline(m.ink, f, disc(0, 16.85, 1.62, 24), 0.066);
  petals(f, 16.85, 1.3);
  for (const s of [-1, 1]) { const r: P2[] = [[s * 3.1, foot - 0.1], [s * 3.1, foot + 0.32], [0, apex + 0.36], [0, apex]], o = s > 0 ? r : [...r].reverse(); block(m.card, f, o, -0.6, 0.1, col.stone, true); outline(m.ink, f, o, 0.105); }
  turned(m.card, spot(f, 0, -0.25), f.z, [[0.2, apex + 0.2], [0.12, apex + 0.6], [0.24, apex + 0.75], [0.02, apex + 1.2]], col.stone, 6);
  // --- The slate roof behind: a narrow part between the turrets, then a wide one.
  const roof = (d0: number, d1: number, half: number, eave: number, ridge: number) => { for (const s of [-1, 1]) { const a = at(f, s * half, eave, d0), b = at(f, s * half, eave, d1), c = at(f, 0, ridge, d1), e = at(f, 0, ridge, d0); if (s < 0) { m.card.tri(a, c, b, col.slate); m.card.tri(a, e, c, col.slate); } else { m.card.tri(a, b, c, col.slate); m.card.tri(a, c, e, col.slate); } m.ink.line(a, b); m.ink.line(e, c); } };
  roof(-0.5, -3.4, 2.98, foot, apex - 0.35);
  roof(-3.35, -15.2, w - 0.05, 15.2, 20.4);
  const wide: P2[] = [[-w + 0.05, 7], [w - 0.05, 7], [w - 0.05, 15.2], [0, 20.4], [-w + 0.05, 15.2]];
  face(m.card, f, wide, [], -3.35, col.rear); face(m.card, f, wide, [], -15.2, col.rear, true); outline(m.ink, f, wide.slice(1), -3.34, false);
  { const g = wall(p(0, -0.27), p(0, 0.7), B), h = g.w / 2; face(m.card, g, oblong(-h + 0.27, -2, h, 15.2), [], 0.001, col.brick); }
  // The side to the passage by the Grand Arcade.
  const side = wall(p(12.9, 15.2), p(12.9, 0), B), sw = side.w / 2, lights = [-5, -1.6, 1.8].flatMap((s) => [5.4, 10].map((z) => sash(m, side, s, 0.5, z, z + 1.9, glassy, true)));
  face(m.card, side, oblong(-sw, -2, sw, 14.4), lights, 0, col.brick); face(m.card, side, oblong(-sw, 14.4, sw - 3.6, 15.2), [], 0, col.brick);
  band(side, -sw, sw, 8.0, 8.27, 0.08); bricks(side, -sw, sw, 0.6, 14.2, lights); line(m.ink, side, sw, 0, sw, 14.4, 0);
}

/** Six petals and an eye: the tracery of the rose. */
function petals(f: Frame, z: number, r: number) {
  const D = -0.3, ring = (c: P2, q0: number, q1: number, n: number) => { for (let k = 0; k < n; k++) { const e = (x: number, j: number): P2 => [c[0] + x * Math.cos((j / n) * 2 * Math.PI), c[1] + x * Math.sin((j / n) * 2 * Math.PI)]; face(m.card, f, [e(q0, k), e(q1, k), e(q1, k + 1), e(q0, k + 1)], [], D, col.trim); } };
  ring([0, z], r * 0.17, r * 0.26, 10); ring([0, z], r * 0.93, r * 1.01, 24);
  for (let k = 0; k < 6; k++) {
    const t = ((k + 0.5) / 6) * 2 * Math.PI, e = (l: number, o: number): P2 => [l * r * Math.cos(t) - o * r * Math.sin(t), z + l * r * Math.sin(t) + o * r * Math.cos(t)];
    for (const s of [-1, 1]) { const line: P2[] = [e(0.24, 0), e(0.45, s * 0.2), e(0.7, s * 0.27), e(0.95, 0)], inner: P2[] = [e(0.3, 0), e(0.46, s * 0.13), e(0.69, s * 0.19), e(0.86, 0)]; for (let j = 0; j < 3; j++) { const v = [line[j], line[j + 1], inner[j + 1], inner[j]]; face(m.card, f, s > 0 ? v.reverse() : v, [], D + 0.01, col.trim); } }
  }
}

/** A round turret on a stone corbel, with small lights and a cone of slate. */
function turret(f: Frame, s: number) {
  const o = spot(f, s, 0.22), t = Math.PI / 12;
  turned(m.card, o, f.z, [[0.06, 12.5], [0.22, 12.8], [0.3, 13.1], [0.42, 13.35], [0.42, 13.5], [0.58, 13.85], [0.58, 14.05], [0.66, 14.2], [0.66, 14.4]], col.stone, 12, m.ink, [3, 6, 8], false, t);
  turned(m.card, o, f.z, [[0.6, 14.4], [0.6, 15.75]], col.brick, 12, m.ink, [], false, t);
  turned(m.card, o, f.z, [[0.68, 15.75], [0.68, 15.92], [0.6, 15.98], [0.6, 16.9], [0.74, 17.05], [0.74, 17.22]], col.stone, 12, m.ink, [1, 4, 5], false, t);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * Math.PI, n: Pt = [Math.cos(a), Math.sin(a)], g: Frame = { o, t: [-n[1], n[0]], n, z: f.z }; for (const z of [16.05, 16.5]) box(m.card, g, -0.12, z, 0.12, z + 0.34, 0.5, 0.615, col.pane); }
  turned(m.card, o, f.z, [[0.78, 17.22], [0.46, 18], [0.2, 18.9], [0.08, 19.4]], col.slate, 12, m.ink, [0], false, t);
  turned(m.card, o, f.z, [[0.12, 19.4], [0.05, 19.6], [0.11, 19.75], [0.02, 20.5]], col.lead, 6);
}

/** Six shops, and the hall over them. */
function shops(f: Wall, height: Height) {
  const w = f.w / 2, END = 4, unit = (f.w - 2 * END) / 4, big = [0, 1, 2, 3].map((k) => -w + END + (k + 0.5) * unit), low = Math.min(...[-w, w].map((s) => height(...spot(f, s)))) - f.z - 0.6;
  // The ground floor: an arched window for each shop, and narrow doorways between them.
  const arcs = [-w + 2.8, ...big], doors = [-w + 0.62, ...big.map((s) => s + unit / 2), w - 1.5], half = 1.42;
  const wide = arcs.map((s) => arch(s, half, low, 2.95, 12)), slim = doors.map((s) => oblong(s - 0.48, low, s + 0.48, 3.35));
  // Small round-headed lights in pairs and threes, slits over them, then the four windows of the hall.
  const small = [-w + END / 2, ...big, w - END / 2].flatMap((c, i) => (i === 0 || i === 5 ? [-0.42, 0.42] : [-0.72, 0, 0.72]).map((e) => sash(m, f, c + e, 0.25, 5.05, 6.75, glassy, true, 1, 2)));
  const slits = [-w + END / 2, ...big, w - END / 2].flatMap((c) => [-0.55, 0.55].map((e) => sash(m, f, c + e, 0.2, 8.2, 9.4, glassy, false, 1, 1)));
  const tall = [-w + END / 2, w - END / 2].map((c) => sash(m, f, c, 0.27, 10.7, 12.2, glassy, false, 1, 2)), eyes = [-w + END / 2, w - END / 2].map((c) => disc(c, 13.55, 0.27, 12)), great = big.map((c) => arch(c, 1.02, 10.05, 12.25, 12));
  const holes = [...small, ...slits, ...tall, ...eyes, ...great];
  face(m.card, f, oblong(-w, -3, w, 4.9), [...wide, ...slim], 0, col.brick); face(m.card, f, oblong(-w, 4.9, w, 15.2), holes, 0, col.brick);
  bricks(f, -w, w, 5.2, 14.4, holes);
  eyes.forEach((h) => { sides(m.card, f, h, -0.2, 0, col.stone, true); face(m.card, f, h, [], -0.2, col.pane); const c = (h[0][0] + h[6][0]) / 2; outline(m.ink, f, h, 0.006); outline(m.ink, f, disc(c, 13.55, 0.45, 14), 0.006); });
  tall.forEach((h) => { const c = (h[0][0] + h[1][0]) / 2; for (const z of [10.45, 12.2]) block(m.card, f, oblong(c - 0.45, z, c + 0.45, z + 0.25), 0, 0.08, col.stone); });
  // Shop fronts: glass, a dark lintel, a brick arch and stone jambs.
  arcs.forEach((s, i) => {
    const h = wide[i]; sides(m.card, f, h, -0.35, 0, col.stone, true); face(m.card, f, h, [], -0.35, col.pane); outline(m.ink, f, h, 0.006);
    block(m.card, f, oblong(s - half, low, s + half, low + 1.1), -0.35, -0.2, col.shade); block(m.card, f, oblong(s - half, 2.75, s + half, 2.98), -0.35, -0.2, i ? col.black : col.door);
    for (const e of [-0.48, 0.48]) block(m.card, f, oblong(s + e - 0.04, low + 1.1, s + e + 0.04, 2.75), -0.35, -0.26, i ? col.black : col.door);
    if (i) face(m.card, f, arch(s, half - 0.06, 3.0, 3.0, 12), [], -0.33, col.black);
    hood(m, f, s, half, 2.95, 0.42, 0.06, col.dark, 0, 10);
    for (const e of [-1, 1]) { const a = s + e * (half + 0.14); box(m.card, f, a - 0.13, -2.5, a + 0.13, 2.72, 0, 0.13, col.stone); box(m.card, f, a - 0.2, 2.72, a + 0.2, 2.95, 0, 0.2, col.trim); }
  });
  doors.forEach((s, i) => {
    const h = slim[i]; sides(m.card, f, h, -0.45, 0, col.stone, true); face(m.card, f, h, [], -0.45, col.door); outline(m.ink, f, h, 0.006);
    face(m.card, f, oblong(s - 0.36, low + 1.4, s + 0.36, 3.2), [], -0.44, col.pane); line(m.ink, f, s - 0.48, 2.5, s + 0.48, 2.5, -0.43);
    block(m.card, f, oblong(s - 0.62, 3.35, s + 0.62, 3.65), 0, 0.12, col.stone);
  });
  band(f, -w, w, 4.68, 4.88, 0.1); band(f, -w, w, 7.85, 8.05, 0.12); band(f, -w, w, 9.72, 9.92, 0.12); band(f, -w, w, 12.68, 12.84, 0.05);
  for (const h of small) { const c = (h[0][0] + h[1][0]) / 2; hood(m, f, c, 0.25, 6.5, 0.13, 0.05, col.stone, 0, 4); block(m.card, f, oblong(c - 0.34, 4.9, c + 0.34, 5.05), 0, 0.09, col.stone); }
  for (const h of slits) { const c = (h[0][0] + h[1][0]) / 2; block(m.card, f, oblong(c - 0.3, 9.4, c + 0.3, 9.58), 0, 0.05, col.stone); }
  // Two round-headed lights with a ring between their heads, in a round arch.
  big.forEach((s, i) => {
    const h = great[i], D = -0.18, z = 12.25;
    sides(m.card, f, h, -0.42, 0, col.stone, true); face(m.card, f, h, [], -0.42, col.pane); outline(m.ink, f, h, 0.006);
    const arcL = (c: number): P2[] => Array.from({ length: 7 }, (_, k): P2 => { const t = Math.PI * (1 - k / 6); return [c + 0.4 * Math.cos(t), 11.95 + 0.4 * Math.sin(t)]; });
    const head: P2[] = Array.from({ length: 13 }, (_, k): P2 => { const t = (k / 12) * Math.PI; return [s + 1.0 * Math.cos(t), z + 1.0 * Math.sin(t)]; });
    face(m.card, f, [[s + 1, 11.95], ...head, [s - 1, 11.95], ...arcL(s - 0.5), ...arcL(s + 0.5)], [disc(s, 12.72, 0.27, 12)], D, col.stone);
    outline(m.fine, f, arcL(s - 0.5), D + 0.01, false); outline(m.fine, f, arcL(s + 0.5), D + 0.01, false); outline(m.ink, f, disc(s, 12.72, 0.27, 12), D + 0.01);
    turned(m.card, spot(f, s, -0.2), f.z, [[0.14, 10.05], [0.09, 10.2], [0.09, 11.65], [0.15, 11.95]], col.stone, 6, m.fine, [2]);
    hood(m, f, s, 1.02, z, 0.24, 0.05, col.stone, 0, 9); hood(m, f, s, 1.26, z, 0.26, 0.1, col.dark, 0, 9);
    block(m.card, f, oblong(s - 1.3, 9.92, s + 1.3, 10.05), 0, 0.17, col.stone);
  });
  run(m.card, f, -w, w, [[0, 14.5], [0.14, 14.6], [0.14, 14.95], [0.36, 15.08], [0.36, 15.25], [-0.1, 15.32]], col.stone, m.ink, false); teeth(f, -w, w, 14.66, 14.92, 0.5, 0.24, col.dark);
  for (const s of [-w + 0.12, w - END + 0.2]) m.ink.line(at(f, s, 4.9, 0.12), at(f, s, 14.6, 0.12)); // rain pipes
  // The slate roof. Its north end runs up to the roof of the theatre.
  const a0 = TOWER, a1 = LONG, z0 = B + 15.2, z1 = B + 19, up = (a: number, b: number, z: number) => [...q(a, b), z], FAR = 14.2;
  const quad = (r: number[][]) => { m.card.tri(r[0], r[1], r[2], col.slate); m.card.tri(r[0], r[2], r[3], col.slate); m.ink.line(r[2], r[3]); m.ink.line(r[0], r[1]); };
  quad([up(a1, 0.1, z0), up(a0 - 3, 0.1, z0), up(a0 - 3, FAR / 2, z1), up(a1 + 4.4, FAR / 2, z1)]);
  quad([up(a0 - 3, FAR, z0), up(a1, FAR, z0), up(a1 + 4.4, FAR / 2, z1), up(a0 - 3, FAR / 2, z1)]);
  for (let k = 1; k < 6; k++) for (const [b, s] of [[0.1, 1], [FAR, -1]]) { const e = b + s * (FAR / 2) * (k / 6), z = z0 + ((z1 - z0) * k) / 6 + 0.02; m.fine.line(up(a0, e, z), up(a1, e, z)); }
}

/** The corner tower: the way in to the Assembly Rooms. */
function assembly(roman: Font) {
  const west = wall(q(TOWER, 0), S, B), south = wall(S, S2, B), CAST = 7.4, CORNICE = 14.4;
  // The cement case of the lowest floor, with a deep arch.
  const way = arch(0, 1.42, -3, 2.9, 12), shell = arch(0, 1.42, 2.9, 2.9, 12), light = oblong(-0.85, 3.4, 0.85, 5.1);
  for (const [f, hole, k] of [[west, way, 0], [south, light, 1]] as const) {
    const w = f.w / 2, OUT = 0.14;
    face(m.card, f, oblong(-w - (k ? OUT : 0), -3, w + (k ? 0 : OUT), CAST), [hole], OUT, col.render);
    for (let z = -0.6; z < CAST - 1.6; z += 0.42) courses(m.ink, f, -w, w, z, z + 0.1, 0.42, [k ? oblong(-1, 3.2, 1, 5.3) : arch(0, 2.05, -3, 2.9, 12)], 0, OUT + 0.006);
    band(f, -w, w, 2.4, 2.62, OUT + 0.1, col.light);
    band(f, -w, w, CAST - 0.02, CAST + 0.2, OUT + 0.14, col.light);
    // Swags of leaves, caught up on small pegs.
    for (let j = 0; j < 4; j++) { const a = -w + 0.5 + (j * (2 * w - 1)) / 4, b = a + (2 * w - 1) / 4; if (!k && (j === 1 || j === 2)) continue; const e = Array.from({ length: 7 }, (_, i): P2 => { const t = i / 6; return [a + (b - a) * t, CAST - 0.35 - 0.62 * Math.sin(Math.PI * t)]; }); for (let i = 0; i < 6; i++) { const r: P2[] = [[e[i][0], e[i][1] - 0.13], [e[i + 1][0], e[i + 1][1] - 0.13], [e[i + 1][0], e[i + 1][1] + 0.09], [e[i][0], e[i][1] + 0.09]]; block(m.card, f, r, OUT, OUT + 0.12, col.light); } outline(m.fine, f, e, OUT + 0.13, false); }
    // The brick over it: low lights, three lancets, and a frieze of square holes.
    const cs = [-1.55, 0, 1.55], lows = cs.map((c) => sash(m, f, c, 0.36, 8.25, 9.6, glassy, false, 1, 1)), highs = cs.map((c) => sash(m, f, c, 0.36, 10.05, 13.1, glassy, true, 1, 3)), holes = [...lows, ...highs];
    face(m.card, f, oblong(-w, CAST - 0.5, w, 15.2), holes, 0, col.brick); bricks(f, -w, w, 8, 13.8, holes);
    band(f, -w, w, 8.0, 8.16, 0.12, col.dark); band(f, -w, w, 9.72, 9.92, 0.12); band(f, -w, w, 13.75, 13.92, 0.05);
    for (const c of cs) { hood(m, f, c, 0.36, 12.74, 0.16, 0.05, col.stone, 0, 5); hood(m, f, c, 0.52, 12.74, 0.24, 0.1, col.dark, 0, 5); }
    block(m.card, f, oblong(-w - 0.1, CORNICE, w + 0.1, CORNICE + 0.16), 0, 0.26, col.stone); block(m.card, f, oblong(-w, CORNICE + 0.16, w, CORNICE + 0.72), 0, 0.12, col.stone);
    const n = Math.round(f.w / 0.5); for (let j = 0; j < n; j++) { const c = -w + ((j + 0.5) / n) * f.w, r = oblong(c - 0.15, CORNICE + 0.27, c + 0.15, CORNICE + 0.61); face(m.card, f, r, [], 0.13, col.brown); outline(m.fine, f, r, 0.135); }
    for (const z of [CORNICE, CORNICE + 0.16]) line(m.ink, f, -w, z, w, z, 0.265);
    line(m.ink, f, -w, -1.5, -w, CORNICE, 0.01); line(m.ink, f, w, -1.5, w, CORNICE, 0.01);
  }
  { const g = wall(q(TOWER, 0.5), q(TOWER, -0.14), B), h = g.w / 2; face(m.card, g, oblong(-h, -3, h, CAST), [], 0, col.render); face(m.card, g, oblong(-h, CAST, h - 0.14, 15.2), [], 0, col.brick); }
  // The door: a barrel with a shell and a mask over a flat arch.
  const f = west, o = 0.14, D = -1.3;
  outline(m.ink, f, way, o + 0.006);
  sides(m.card, f, way, D, o, col.light, true); face(m.card, f, way, [], D, col.black);
  hood(m, { ...f, o: spot(f, 0, o) }, 0, 1.42, 2.9, 0.2, 0.08, col.light, 0, 10); hood(m, { ...f, o: spot(f, 0, o) }, 0, 1.62, 2.9, 0.36, 0.2, col.light, 0, 10);
  plate(f, [[-1.42, 2.62], [1.42, 2.62], ...shell.slice(2)], [], -0.35, -0.12, col.render);
  for (let k = 0; k <= 9; k++) { const t = ((k + 0.5) / 10) * Math.PI, e = (r: number, a: number): P2 => [r * Math.cos(a), 2.95 + r * Math.sin(a)]; block(m.card, f, [e(0.42, t - 0.1), e(1.3, t - 0.13), e(1.36, t), e(1.3, t + 0.13), e(0.42, t + 0.1)], -0.12, -0.03, col.light); outline(m.fine, f, [e(0.42, t - 0.15), e(1.34, t - 0.157)], -0.02, false); }
  block(m.card, f, disc(0, 3.05, 0.27, 10), -0.12, 0.1, col.light); block(m.card, f, [[-0.1, 2.74], [0.1, 2.74], [0.05, 3.1], [-0.05, 3.1]], 0.1, 0.16, col.light); outline(m.ink, f, disc(0, 3.05, 0.27, 10), 0.105);
  for (const s of [-0.7, 0.7]) { const r = oblong(s - 0.6, -0.9, s + 0.6, 2.1); face(m.card, f, r, [], D + 0.02, col.pane); outline(m.ink, f, r, D + 0.03); line(m.ink, f, s, -0.9, s, 2.1, D + 0.03); }
  // A plaque over it with the arms, and a shield at each corner.
  const plaque: P2[] = [[-0.55, 5.95], [0, 5.72], [0.55, 5.95], [0.62, 6.9], [0.3, 7.15], [0, 7.32], [-0.3, 7.15], [-0.62, 6.9]]; block(m.card, f, plaque, o, o + 0.16, col.light); outline(m.ink, f, plaque, o + 0.165); outline(m.fine, f, plaque.map(([s, z]): P2 => [s * 0.7, 6.55 + (z - 6.55) * 0.7]), o + 0.17);
  for (const s of [-1.95, 1.95]) { const r = disc(s, 5.7, 0.2, 12); face(m.card, f, r, [], o + 0.01, col.brown); outline(m.ink, f, r, o + 0.015); }
  for (const c of [q(TOWER - 0.2, -0.1), [S[0] - 0.02, S[1] - 0.05] as Pt, [S2[0] - 0.15, S2[1] - 0.05] as Pt]) turned(m.card, c, B, [[0.08, 5.9], [0.3, 6.4], [0.42, 7.1], [0.46, 7.55], [0.3, 7.9], [0.36, 8.2], [0.12, 8.5]], col.light, 8, m.ink, [3, 5]);
  { const g = south, r = light; sides(m.card, g, r, -0.2, o, col.trim, true); face(m.card, g, r, [], -0.2, col.pane); outline(m.ink, g, r, o + 0.006); for (const s of [-0.28, 0.28]) box(m.card, g, s - 0.05, 3.4, s + 0.05, 5.1, -0.2, 0.05, col.trim); const h = arch(0, 0.85, 5.3, 5.3, 10); outline(m.ink, g, h, o + 0.01); }
  // The sign that hangs over the pavement.
  { const g = wall(spot(f, -2.9, 1.75), spot(f, -2.9, 0.35), B); for (const h of [g, wall(spot(f, -2.9, 0.35), spot(f, -2.9, 1.75), B)]) { block(m.card, h, oblong(-0.7, 4.05, 0.7, 4.85), 0, 0.05, col.sheet); outline(m.ink, h, oblong(-0.7, 4.05, 0.7, 4.85), 0.055); words(m.card, h, roman, "HOWARD", 0.2, 0, 4.5, 0.06, col.black); words(m.card, h, roman, "ASSEMBLY ROOM", 0.115, 0, 4.22, 0.06, col.black); } }
  // Walls that show over the roofs beside it, and the pyramid.
  const ring = [q(0, 0), [S2[0], S2[1]] as Pt, q(TOWER, 5.95), q(TOWER, 0)];
  for (const i of [1, 2]) { const g = wall(ring[i], ring[i + 1], B); face(m.card, g, oblong(-g.w / 2, 9, g.w / 2, 15.2), [], 0, col.brick); }
  hipped(m, [ring[0], ring[1], ring[2], ring[3]].map((r, i): Pt => { const c = q(TOWER / 2, 2.97); return i < 4 ? [c[0] + (r[0] - c[0]) * 1.09, c[1] + (r[1] - c[1]) * 1.09] : r; }) as [Pt, Pt, Pt, Pt], B + 15.12, B + 21.2, 3.2, 3.2, col.slate);
  turned(m.card, q(TOWER / 2, 2.97), B, [[0.16, 21], [0.08, 21.8], [0.2, 21.95], [0.02, 22.6]], col.lead, 6);
}

/** Everything that is not on New Briggate: Harrison Street, the hall, the stage tower, and the yard between them. */
function behind() {
  const mass = (r: Pt[], z: number, c: Color, roof: Color | undefined = col.flat, foot = 16.5) => {
    r.forEach((a, i) => { const g = wall(a, r[(i + 1) % r.length], 0), h = g.w / 2; face(m.card, g, oblong(-h, foot, h, z), [], 0, c); line(m.ink, g, -h, z, h, z, 0); line(m.ink, g, -h, foot, -h, z, 0); });
    if (roof) m.card.cap([r], z, roof);
  };
  // Harrison Street: brick with two rows of windows and an arched floor below.
  const street = (a: Pt, b: Pt, top: number, n: number) => {
    const f = wall(a, b, 19.2), w = f.w / 2, c = Array.from({ length: n }, (_, k) => -w + ((k + 0.5) * f.w) / n);
    const holes = c.flatMap((s) => [sash(m, f, s, 0.8, 1.2, 3.6, glassy, true, 2, 2), ...[-0.55, 0.55].flatMap((e) => [sash(m, f, s + e, 0.32, 6.4, 8.3, glassy, true, 1, 2), sash(m, f, s + e, 0.32, 10.8, 12.7, glassy, false, 1, 2)])]);
    face(m.card, f, oblong(-w, -3, w, top - 19.2), holes, 0, col.brick); bricks(f, -w, w, 0.8, top - 20, holes);
    for (const s of c) { hood(m, f, s, 0.8, 2.8, 0.3, 0.06, col.dark, 0, 7); block(m.card, f, oblong(s - 0.95, 12.7, s + 0.95, 12.95), 0, 0.06, col.stone); }
    band(f, -w, w, 5.2, 5.4, 0.1); band(f, -w, w, 9.7, 9.9, 0.1); band(f, -w, w, top - 19.6, top - 19.15, 0.16); line(m.ink, f, -w, 0, -w, top - 19.2, 0.004);
  };
  street(S2, H1, 35.6, 3); street(H1, H2, 37.6, 7);
  // The roofs next to that street. The first is low, against the pyramid.
  const link: Pt[] = [S2, H1, q(3.1, 14.2), q(3.1, 5.9)], south: Pt[] = [H1, H2, [36, 262], [24, 268], [17.4, 274.4], [9.6, 272.4], [10.2, 266.6], [2.5, 266.6]];
  for (const r of [link, south]) { const z = r === link ? 35.6 : 37.6; m.card.cap([r], z - 0.3, col.flat); r.forEach((a, i) => { const g = wall(a, r[(i + 1) % r.length], 0), h = g.w / 2; if (i) face(m.card, g, oblong(-h, 16.5, h, z), [], 0, col.rear); face(m.card, g, oblong(-h, z - 0.3, h, z), [], -0.3, col.rear, true); block(m.card, g, oblong(-h, z - 0.08, h, z + 0.08), -0.32, 0.05, col.stone, true); line(m.ink, g, -h, z + 0.08, h, z + 0.08, 0.055); }); }
  // The back of the shops, to the yard.
  { const f = wall(q(TOWER - 3, 14.2), q(LONG, 14.2), 19), w = f.w / 2, holes = [0, 1, 2, 3, 4, 5].flatMap((k) => [1.5, 5.4, 9.3, 12.8].map((z) => sash(m, f, -w + (k + 0.8) * 4.7, 0.5, z, z + 1.9, glassy, false))); face(m.card, f, oblong(-w, -1.5, w, 17.2), holes, 0, col.rear); const g = wall(q(TOWER - 3, 5), q(TOWER - 3, 14.2), 0); face(m.card, g, [[-4.6, 34], [4.6, 34], [4.6, 36.2], [-2.5, 40], [-4.6, 39]], [], 0, col.rear); }
  // Stairs and foyers between the front and the hall.
  mass([p(-3.6, 14.4), p(-10.4, 14.4), p(-10.4, 22.2), p(13.5, 22.2), p(12.9, 15.1), p(0, 15.1)], 36.6, col.rear);
  // The hall: one great roof, whose ridge runs along New Briggate.
  const e0 = p(-6, 22), e1: Pt = [32.3, 304.8], g0 = p(-6, 47.6), g1: Pt = [53.6, 300.1], EW = 36.6, EE = 40.8, RIDGE = 48, r0 = [...p(-6, 36.1), RIDGE], r1 = [45.6, 301.9, RIDGE], W0 = [...e0, EW], W1 = [...e1, EW - 0.4], E0 = [...g0, EE], E1 = [...g1, EE - 0.6];
  const slope = (a: number[], b: number[], c: number[], d: number[]) => { m.card.tri(a, b, c, col.slate); m.card.tri(a, c, d, col.slate); for (const [x, y] of [[a, b], [c, d], [b, c], [d, a]]) m.ink.line(x, y); for (let k = 1; k < 7; k++) { const on = (u: number[], v: number[]) => u.map((x, i) => x + ((v[i] - x) * k) / 7 + (i === 2 ? 0.02 : 0)); m.fine.line(on(a, d), on(b, c)); } };
  slope(W1, W0, r0, r1); slope(E0, E1, r1, r0);
  const west = wall(e1, e0, 0), east = wall(g0, g1, 0); face(m.card, west, oblong(-west.w / 2, 17, west.w / 2, EW - 0.4), [], 0, col.rear); m.card.tri(at(west, -west.w / 2, EW - 0.4), at(west, west.w / 2, EW - 0.4), at(west, west.w / 2, EW), col.rear);
  face(m.card, east, oblong(-east.w / 2, 17, east.w / 2, EE - 0.6), [], 0, col.rear); m.card.tri(at(east, -east.w / 2, EE - 0.6), at(east, east.w / 2, EE - 0.6), at(east, -east.w / 2, EE), col.rear);
  { const f = wall(g1, e1, 0), w = f.w / 2, c = (r1[0] - f.o[0]) * f.t[0] + (r1[1] - f.o[1]) * f.t[1]; const r: P2[] = [[-w, 16.5], [w, 16.5], [w, EW - 0.4], [c, RIDGE], [-w, EE - 0.6]]; face(m.card, f, r, [], 0, col.rear); outline(m.ink, f, r, 0.006); for (const s of [-1, 1]) { const x = s > 0 ? w : -w, z = s > 0 ? EW - 0.4 : EE - 0.6, v: P2[] = [[x, z], [x, z + 0.35], [c, RIDGE + 0.35], [c, RIDGE]]; block(m.card, f, s > 0 ? v : v.reverse(), -0.5, 0.08, col.stone, true); } }
  // A roof light, and the round vents along the ridge.
  for (const a of [6, 14]) { const o = p(a, 36.1); turned(m.card, o, RIDGE - 0.6, [[0.75, 0], [0.75, 1.3], [0.95, 1.35], [0.1, 2.1]], col.lead, 8, m.ink, [1, 2]); }
  // The stage tower: plain brick with a ridge across the axis.
  const F0 = -21.6, F1 = -6, T0 = 26, T1 = 48.4, EAVE = 49, PEAK = 53.3, mid = (F0 + F1) / 2;
  const nw = wall(p(F1, T0), p(F0, T0), 0), se = wall(p(F0, T1), p(F1, T1), 0), h = nw.w / 2, gable: P2[] = [[-h, 17], [h, 17], [h, EAVE], [0, PEAK], [-h, EAVE]];
  for (const f of [nw, se]) { face(m.card, f, gable, [], 0, col.brick); outline(m.ink, f, gable, 0.006); for (let z = 38; z < 50; z += 0.9) line(m.fine, f, -h, z, h, z, 0.006); for (const s of [-1, 1]) { const v: P2[] = [[s * (h + 0.1), EAVE], [s * (h + 0.1), EAVE + 0.3], [0, PEAK + 0.3], [0, PEAK]]; block(m.card, f, s > 0 ? v : v.reverse(), -0.5, 0.08, col.lead, true); } }
  for (const [a, b] of [[p(F0, T0), p(F0, T1)], [p(F1, T1), p(F1, T0)]] as [Pt, Pt][]) { const f = wall(a, b, 0); face(m.card, f, oblong(-f.w / 2, 17, f.w / 2, EAVE), [], 0, col.brick); line(m.ink, f, -f.w / 2, EAVE, f.w / 2, EAVE, 0); for (let s = -f.w / 2 + 3.7; s < f.w / 2 - 1; s += 3.7) line(m.ink, f, s, 38, s, EAVE, 0.004); }
  const P0 = [...p(mid, T0), PEAK], P1 = [...p(mid, T1), PEAK];
  slope([...p(F0, T0), EAVE], [...p(F0, T1), EAVE], P1, P0); slope([...p(F1, T1), EAVE], [...p(F1, T0), EAVE], P0, P1);
  // Dressing rooms at the corner, and the low wing on the lane behind.
  street(H2, [46.2, 246.7], 39.4, 3);
  const corner: Pt[] = [H2, [46.2, 246.7], [47.1, 249.9], [50.1, 267.4], [40, 270]];
  corner.forEach((a, i) => { if (!i) return; const g = wall(a, corner[(i + 1) % 5], 0); face(m.card, g, oblong(-g.w / 2, 16, g.w / 2, 39.4), [], 0, col.rear); line(m.ink, g, -g.w / 2, 39.4, g.w / 2, 39.4, 0); line(m.ink, g, -g.w / 2, 16, -g.w / 2, 39.4, 0); });
  const top = [42.6, 257, 44.2]; corner.forEach((a, i) => { const b = corner[(i + 1) % 5]; m.card.tri([...a, 39.4], [...b, 39.4], top, col.slate); m.ink.line([...a, 39.4], top); });
  mass([[50.1, 267.4], [55.6, 299.7], [53.6, 300.1], g0, [42, 269.6]], 32, col.rear);
  // Windows to the lane at the back: dressing rooms and workshops, and slots high in the wall of the hall.
  const light = (g: Wall, s: number, z: number, half: number, tall: number) => { const r = oblong(s - half, z, s + half, z + tall); block(m.card, g, oblong(s - half - 0.1, z - 0.2, s + half + 0.1, z), 0, 0.12, col.stone); block(m.card, g, oblong(s - half - 0.1, z + tall, s + half + 0.1, z + tall + 0.22), 0, 0.05, col.stone); face(m.card, g, r, [], 0.02, col.pane); outline(m.ink, g, r, 0.025); line(m.ink, g, s, z, s, z + tall, 0.025); };
  { const g = wall([50.1, 267.4], [55.6, 299.7], 0); for (const z of [19.6, 23.2, 26.8]) for (let k = 0; k < 9; k++) if (z > 20 || k % 3) light(g, -14.6 + k * 3.65, z, 0.55, 1.9); }
  { const g = wall([47.1, 249.9], [50.1, 267.4], 0); for (const z of [19.6, 23.4, 27.2, 31, 34.8]) for (let k = 0; k < 4; k++) light(g, -6.6 + k * 4.4, z, 0.6, 2); }
  for (let k = 0; k < 10; k++) light(east, -11 + k * 1.5, 36.4, 0.4, 2.1);
}

/** The covered bridge over Harrison Street to Opera North. */
function bridge() {
  const r: Pt[] = [[31.6, 247], [45.2, 243.2], [46.2, 246.7], [32.4, 250.5]], LOW = 23.6, TOP = 31;
  r.forEach((a, i) => { const g = wall(a, r[(i + 1) % 4], 0), h = g.w / 2; if (i % 2 === 0) return; const lights = [LOW + 1, LOW + 4.4].flatMap((z) => [oblong(-h + 0.4, z, -0.1, z + 1.8), oblong(0.1, z, h - 0.4, z + 1.8)]); face(m.card, g, oblong(-h, LOW, h, TOP), lights, 0, col.brick); for (const l of lights) { sides(m.card, g, l, -0.15, 0, col.trim, true); face(m.card, g, l, [], -0.15, col.pane); outline(m.ink, g, l, 0.006); } outline(m.ink, g, oblong(-h, LOW, h, TOP), 0.004); });
  m.card.cap([r], TOP, col.flat); m.card.cap([r], LOW, col.shade, true);
}
