// St John the Evangelist, New Briggate, 1632-34, paid for by the cloth merchant John Harrison: the oldest church in the city centre. Woodhouse Moor sandstone.
// From the listing: two naves side by side under two roofs, with a gable each at the east; seven bays on the south, with a battlemented parapet, five square-headed windows of four lights,
// small arched lights over the middle three, and a door in the sixth bay; no battlements on the north; a west tower of three stages by John Clark, 1838, with a clock on each side,
// ogee hoods and crocketed pinnacles; the south porch with its sundial, the north vestry and the churchyard wall with its gabled gateway by Norman Shaw, 1866-68.
// The plan comes from the map and the lidar, the heights from the lidar and photographs.
// Guessed: the exact course of the churchyard wall, the number of its railings and steps, and the flagged paths, which follow the map loosely.
import { Color, Group, LineSegments, Mesh, type MeshBasicMaterial, type Object3D, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, flags, line, sheets, type Sheets, spot, steps, take, type Wall } from "./classical.ts";
import { buttress, courses, curve, hood, type Light, ogive, pinnacle, tracery } from "./gothic.ts";
import type { Landmark } from "./index.ts";
import { at, block, clockHands, disc, face, type Frame, oblong, outline, type P2, run, sides, turned, wall } from "./kit.ts";

const col = {
  stone: new Color("#cdbf9f"), trim: new Color("#dacdaf"), dark: new Color("#b9aa89"), pane: new Color("#7f8b8c"), slate: new Color("#a5a49e"), door: new Color("#6b5046"), lead: new Color("#c2c2b9"), black: new Color("#544d46"),
  dial: new Color("#5c5a58"), gold: new Color("#d8b566"), iron: new Color("#4f4a45"), flag: new Color("#d3cbb8"),
};
const lit = { trim: col.trim, pane: col.pane };
let m: Sheets = sheets();
/** The south-west corner of the naves: u to the east, v to the north. */
const A: Pt = [-86.1, 297.75], U: Pt = [0.9988, -0.0485], V: Pt = [0.0485, 0.9988], LONG = 33, WIDE = 15.3, HALF = WIDE / 2, G = 23.75;
const p = (u: number, v: number): Pt => [A[0] + U[0] * u + V[0] * v, A[1] + U[1] * u + V[1] * v];
const PARAPET = 6.7, RIDGE = 10.2, EAVE = 6.5, TURN = Math.atan2(U[1], U[0]);

export function stJohns(city: City, height: Height, _roman: Font): Landmark {
  m = sheets();
  take(city, 78507129);
  const floors: Floor[] = [], rails: Cut[] = [];
  naves(); const clocks = tower(); vestry(); porch(height); yard(height, floors, rails);
  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-72, 32, -300);
  body.castShadow = body.receiveShadow = true;
  const solids: Poly[] = [[[p(-5.6, 7.4), p(0, 7.4), p(0, 0), p(LONG, 0), p(LONG, 20), p(27.1, 20), p(27.1, WIDE), p(0.5, WIDE), p(0.5, 19.6), p(-4.7, 19.6), p(-4.7, 13.6), p(-5.6, 13.6)]], [[p(3.7, -3.4), p(8.5, -3.4), p(8.5, 0), p(3.7, 0)]]];
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((k) => k.group)), solids, floors, rails,
    update(camera: PerspectiveCamera, now: Date) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 65; for (const k of clocks) k.set(now); },
  };
}

const f = (a: Pt, b: Pt) => wall(a, b, G);
/** The four corners of a square on the plan of the church, half its size each way. */
const square = (u: number, v: number, h: number): Pt[] => [p(u - h, v - h), p(u + h, v - h), p(u + h, v + h), p(u - h, v + h)];

/** Battlements between two points: a low wall with raised pieces, each with a sloped cap. */
function battlements(w: Frame, s0: number, s1: number, z: number, low: number, high: number, every: number, thick = 0.42) {
  box(m.card, w, s0, z, s1, z + low, -thick, 0.06, col.stone);
  block(m.card, w, oblong(s0, z - 0.16, s1, z + 0.06), 0, 0.2, col.trim);
  for (const y of [z - 0.16, z + 0.06]) line(m.ink, w, s0, y, s1, y, 0.205);
  const n = Math.max(1, Math.round((s1 - s0) / every)), step = (s1 - s0) / n;
  for (let k = 0; k <= n; k++) {
    const a = Math.max(s0, s0 + k * step - step * 0.29), b = Math.min(s1, s0 + k * step + step * 0.29);
    box(m.card, w, a, z + low, b, z + high, -thick, 0.06, col.stone); box(m.card, w, a - 0.03, z + high, b + 0.03, z + high + 0.12, -thick - 0.06, 0.13, col.trim);
    outline(m.ink, w, oblong(a, z + low, b, z + high + 0.12), 0.135);
    if (k < n) line(m.ink, w, b, z + low, s0 + (k + 1) * step - step * 0.29, z + low, 0.065);
  }
}
/** A square label over a flat window. */
function label(w: Frame, c: number, half: number, z: number) { block(m.card, w, oblong(c - half - 0.3, z, c + half + 0.3, z + 0.16), 0, 0.16, col.trim); outline(m.ink, w, oblong(c - half - 0.3, z, c + half + 0.3, z + 0.16), 0.165); for (const s of [-1, 1]) block(m.card, w, oblong(c + s * (half + 0.21) - 0.09, z - 0.4, c + s * (half + 0.21) + 0.09, z), 0, 0.16, col.trim); }
/** An ogee hood: the arch sweeps up to a point with a finial on it. */
function ogee(w: Frame, o: Light, tall: number, out = 0.14) {
  const arc = curve({ ...o, half: o.half + 0.12, rise: o.rise + 0.14 }, 5), top = o.spring + o.rise, wide = curve({ ...o, half: o.half + 0.32, rise: o.rise + 0.4 }, 5), n = arc.length;
  // Near the top the outer line turns the other way.
  const lift = (q: P2): P2 => { const e = 1 - Math.min(1, Math.abs(q[0] - o.c) / (o.half * 0.55)); return [q[0], q[1] + tall * e * e]; };
  for (let i = 1; i < n; i++) { const r = [arc[i - 1], lift(wide[i - 1]), lift(wide[i]), arc[i]]; block(m.card, w, r, 0, out, col.trim); }
  outline(m.ink, w, wide.map(lift), out + 0.005, false);
  for (const s of [-1, 1]) block(m.card, w, oblong(o.c + s * (o.half + 0.2) - 0.16, o.spring - 0.34, o.c + s * (o.half + 0.2) + 0.16, o.spring), 0, out + 0.1, col.trim);
  turned(m.card, spot(w, o.c, 0.1), w.z, [[0.07, top + tall + 0.2], [0.24, top + tall + 0.45], [0.09, top + tall + 0.6], [0.16, top + tall + 0.75], [0.01, top + tall + 0.95]], col.trim, 6);
}
const small = (c: number, z: number): Light => ({ c, half: 0.24, sill: z, spring: z + 0.25, rise: 0.3 });
/** The foot of the wall, which slopes out. */
const plinth = (w: Frame, s0: number, s1: number) => run(m.card, w, s0, s1, [[0.2, -2], [0.2, 0.75], [0.02, 0.95]], col.stone, m.ink, true);

function naves() {
  const south = f(p(0, 0), p(LONG, 0)), east = f(p(LONG, 0), p(LONG, WIDE)), north = f(p(LONG, WIDE), p(0, WIDE)), west = f(p(0, WIDE), p(0, 0)), w = LONG / 2, bay = LONG / 7;
  // --- South: seven bays. The porch hides most of the second.
  const s = (k: number) => -w + (k + 0.5) * bay, flat = [0, 2, 3, 4, 6].map((k): Light => ({ c: s(k), half: 1.32, sill: 2.1, spring: 5.35, rise: 0 })), tiny = [2, 3, 4].map((k) => small(s(k), 5.82)), door: Light = { c: s(5) - 0.4, half: 0.62, sill: -0.4, spring: 2.1, rise: 0.75 };
  face(m.card, south, oblong(-w, -2, w, PARAPET), [...flat, ...tiny, door].map((o) => ogive(o)), 0, col.stone);
  for (const o of flat) { tracery(m, south, o, 4, lit); label(south, o.c, o.half, 5.45); block(m.card, south, oblong(o.c - 1.5, 1.92, o.c + 1.5, 2.1), 0, 0.12, col.trim); }
  for (const o of tiny) tracery(m, south, o, 1, lit);
  tracery(m, south, door, 1, { trim: col.trim, pane: col.door }); hood(m, south, door, col.trim); 
  plinth(south, -w, door.c - 0.75); plinth(south, door.c + 0.75, w);
  courses(m.fine, south, -w, w, 1.2, PARAPET - 0.2, [...flat, door, ...tiny], 0.42);
  for (let k = 1; k < 7; k++) if (k !== 1 && k !== 5) buttress(m, south, -w + k * bay, 0.34, [[0.85, 2.6], [0.55, 4.9]], col.stone);
  buttress(m, south, -w + 5 * bay + 1.95, 0.3, [[0.5, 4.9]], col.stone);
  for (const e of [-w + 0.4, w - 0.4]) buttress(m, south, e, 0.4, [[1, 2.6], [0.65, 5.2]], col.stone);
  for (const e of [2, 5]) m.ink.line(at(south, -w + e * bay + 0.5, 0.95, 0.08), at(south, -w + e * bay + 0.5, PARAPET - 0.2, 0.08));
  battlements(south, -w, w, PARAPET, 0.42, 1.12, 1.18);
  // --- North: five windows, no battlements, stone brackets under the eaves.
  const nb = 27 / 6, ns = (k: number) => w - (k + 0.5) * nb, nf = [0, 1, 2, 3, 4].map((k): Light => ({ c: ns(k), half: 1.25, sill: 2.1, spring: 5.2, rise: 0 })), nt = [1, 2, 3].map((k) => small(ns(k), 5.62));
  face(m.card, north, oblong(-w, -2, w, EAVE), [...nf, ...nt].map((o) => ogive(o)), 0, col.stone);
  for (const o of nf) { tracery(m, north, o, 4, lit); label(north, o.c, o.half, 5.27); }
  for (const o of nt) tracery(m, north, o, 1, lit);
  plinth(north, -w + 6, w); courses(m.fine, north, -w + 6, w, 1.2, EAVE - 0.3, [...nf, ...nt], 0.42);
  for (let k = 1; k < 5; k++) buttress(m, north, w - k * nb, 0.34, [[0.85, 2.6], [0.55, 4.9]], col.stone);
  run(m.card, north, -w + 5.9, w, [[0, EAVE - 0.35], [0.28, EAVE - 0.1], [0.28, EAVE + 0.05]], col.trim, m.ink); for (let e = -w + 6.4; e < w; e += 1.1) block(m.card, north, oblong(e - 0.12, EAVE - 0.62, e + 0.12, EAVE - 0.3), 0, 0.2, col.trim);
  // --- East: two gables with a buttress between.
  const big = [-HALF / 2, HALF / 2].map((c): Light => ({ c, half: 1.55, sill: 2.0, spring: 5.0, rise: 2.1 })), over = big.map((o) => small(o.c, 8.35)), h = HALF;
  const twin: P2[] = [[-h, -2], [h, -2], [h, 7.3], [h / 2, RIDGE + 0.5], [0, 7.3], [-h / 2, RIDGE + 0.5], [-h, 7.3]];
  face(m.card, east, twin, [...big, ...over].map((o) => ogive(o, 6)), 0, col.stone);
  big.forEach((o) => { tracery(m, east, o, 5, lit); hood(m, east, o, col.trim); net(east, o, 5); }); over.forEach((o) => tracery(m, east, o, 1, lit));
  plinth(east, -h, h); courses(m.fine, east, -h, h, 1.2, 7, big, 0.42);
  buttress(m, east, 0, 0.42, [[0.95, 2.8], [0.6, 5.6]], col.stone); for (const e of [-h + 0.4, h - 0.4]) buttress(m, east, e, 0.4, [[1, 2.6], [0.65, 5.2]], col.stone);
  block(m.card, east, [[-0.35, 6.55], [0.35, 6.55], [0.22, 7.1], [-0.22, 7.1]], 0, 0.4, col.trim);
  coping(east, -h / 2); coping(east, h / 2); for (const c of [-h / 2, h / 2]) wheel(east, c, RIDGE + 0.85);
  // --- West: the great window of the south nave. The tower covers most of the other gable.
  const sw = h / 2, great: Light = { c: sw - 0.1, half: 1.6, sill: 2.1, spring: 5.1, rise: 2.4 };
  face(m.card, west, twin, [ogive(great, 6)], 0, col.stone);
  tracery(m, west, great, 5, lit); net(west, great, 5); ogee(west, great, 0.55); plinth(west, 0.2, h); courses(m.fine, west, 0.2, h, 1.2, 7, [great], 0.42);
  coping(west, sw); coping(west, -sw);
  buttress(m, west, h - 0.4, 0.4, [[1, 2.6], [0.65, 5.4]], col.stone); pinnacle(m, p(0.1, 0.25), G + 6.9, 0.3, 4.6, TURN, col.trim, 5); pinnacle(m, p(0.1, WIDE - 0.25), G + 6.5, 0.28, 4.2, TURN, col.trim, 5);
  // --- Two slate roofs with a valley.
  for (const [v0, v1] of [[0.4, HALF], [HALF, WIDE + 0.25]]) {
    const mid = (v0 < 1 ? 0 : HALF) + HALF / 2, zs = EAVE + 0.55, ze = v0 < 1 ? EAVE + 0.55 : EAVE + 0.02;
    const q = (u: number, v: number, z: number) => [...p(u, v), G + z], r0 = q(0.1, mid, RIDGE), r1 = q(LONG - 0.1, mid, RIDGE), a = q(0.1, v0, zs), b = q(LONG - 0.1, v0, zs), c = q(LONG - 0.1, v1, ze), d = q(0.1, v1, ze);
    m.card.tri(a, b, r1, col.slate); m.card.tri(a, r1, r0, col.slate); m.card.tri(c, d, r0, col.slate); m.card.tri(c, r0, r1, col.slate); m.ink.line(r0, r1); m.ink.line(c, d);
    for (let k = 1; k < 8; k++) { const on = (x: number[], y: number[]) => x.map((e, i) => e + ((y[i] - e) * k) / 8 + (i === 2 ? 0.02 : 0)); m.fine.line(on(a, r0), on(b, r1)); m.fine.line(on(d, r0), on(c, r1)); }
  }
  m.card.cap([[p(0, 0), p(LONG, 0), p(LONG, 0.5), p(0, 0.5)]], G + PARAPET, col.lead);
  // The backs of the gables, over the roofs.
  for (const g of [east, west]) for (const c of [-h / 2, h / 2]) face(m.card, g, [[c - h / 2, 7], [c + h / 2, 7], [c + h / 2, 7.3], [c, RIDGE + 0.5], [c - h / 2, 7.3]], [], -0.35, col.stone, true);
  // --- The room on the north-east, 1801 or later, with a plain parapet.
  const ring = [p(27.1, WIDE), p(LONG, WIDE), p(LONG, 20), p(27.1, 20)];
  for (const i of [1, 2, 3]) { const g = f(ring[i], ring[(i + 1) % 4]), e = g.w / 2, o: Light | undefined = i === 1 ? undefined : { c: i === 3 ? -0.2 : 0, half: 0.62, sill: 2.1, spring: 4.4, rise: 0 }; face(m.card, g, oblong(-e, -2, e, 6), o ? [ogive(o)] : [], 0, col.stone); if (o) { tracery(m, g, o, 2, lit); label(g, o.c, o.half, 4.47); } plinth(g, -e, e); block(m.card, g, oblong(-e - 0.1, 5.4, e + 0.1, 5.56), 0, 0.14, col.trim); box(m.card, g, -e, 6, e, 6.16, -0.4, 0.1, col.trim); for (const z of [5.56, 6.16]) line(m.ink, g, -e, z, e, z, 0.145); line(m.ink, g, -e, 0, -e, 6, 0.004); }
  m.card.cap([ring], G + 5.95, col.lead);
}

/** Tracery over the lights: a net of small curves, as the large windows have. */
function net(w: Frame, o: Light, lights: number) {
  const wide = (2 * o.half) / lights, R = (o.rise ** 2 + o.half ** 2) / (2 * o.half), top = (s: number) => o.spring + Math.sqrt(Math.max(0, R ** 2 - (Math.abs(s - o.c) + R - o.half) ** 2));
  for (let row = 0; row < 4; row++) for (let i = 0; i <= lights; i++) {
    const c = o.c - o.half + (i + (row % 2 ? 0.5 : 0)) * wide, z = o.spring + 0.2 + row * wide * 0.62;
    for (const s of [-1, 1]) { const a: P2 = [c, z], b: P2 = [c + s * wide * 0.5, z + wide * 0.62]; if ([a, b].some((q) => Math.abs(q[0] - o.c) > o.half || top(q[0]) < q[1] + 0.02)) continue; const n: P2 = [-(b[1] - a[1]) * 0.07, (b[0] - a[0]) * 0.07], r: P2[] = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; face(m.card, w, r, [], -0.17 + s * 0.004, col.trim); }
  }
}
function coping(w: Frame, c: number) { for (const s of [-1, 1]) { const r: P2[] = [[c + s * HALF / 2, 7.3], [c + s * HALF / 2, 7.62], [c, RIDGE + 0.85], [c, RIDGE + 0.5]], o = s > 0 ? r : r.reverse(); block(m.card, w, o, -0.42, 0.1, col.trim, true); outline(m.ink, w, o, 0.105); } }
/** A Celtic cross: a cross with a ring. */
function wheel(w: Frame, c: number, z: number) {
  box(m.card, w, c - 0.07, z, c + 0.07, z + 1.05, -0.22, -0.1, col.trim); box(m.card, w, c - 0.34, z + 0.6, c + 0.34, z + 0.74, -0.23, -0.09, col.trim);
  for (let k = 0; k < 12; k++) { const e = (r: number, j: number): P2 => [c + r * Math.cos((j / 12) * 2 * Math.PI), z + 0.67 + r * Math.sin((j / 12) * 2 * Math.PI)]; block(m.card, w, [e(0.2, k), e(0.27, k), e(0.27, k + 1), e(0.2, k + 1)], -0.21, -0.11, col.trim, true); }
}

/** Three stages, with buttresses at the corners that end in gables, then in the shafts of the pinnacles. */
function tower() {
  const cu = -2.5, cv = 10.5, H = 2.72, sq = square(cu, cv, H), clocks: ReturnType<typeof clockHands>[] = [], S1 = 7.4, S2 = 13.4, S3 = 22;
  sq.forEach((a, i) => {
    const w = f(a, sq[(i + 1) % 4]), h = H, free = i !== 1, bell: Light = { c: 0, half: 0.88, sill: 14.2, spring: 18.4, rise: 1.7 }, low: Light = { c: 0, half: 0.6, sill: 1.1, spring: 3.7, rise: 1.15 };
    const holes = [ogive(bell, 6), ...(i === 3 ? [ogive(low, 5)] : [])], eye = disc(0, 11, 1.1, 24);
    face(m.card, w, oblong(-h, -2, h, S3 + 0.1), holes, 0, col.stone);
    tracery(m, w, bell, 3, lit, 16.1, true); net(w, bell, 3); ogee(w, bell, 0.8, 0.16);
    if (i === 3) { tracery(m, w, low, 2, lit); hood(m, w, low, col.trim); }
    if (free) plinth(w, -h, h);
    courses(m.fine, w, -h, h, 1.2, S3 - 0.2, [bell, ...(i === 3 ? [low] : []), { c: 0, half: 1.3, sill: 9.7, spring: 12.3, rise: 0 }], 0.46);
    for (const z of [S1, S2]) { run(m.card, w, -h, h, [[0, z - 0.18], [0.2, z - 0.05], [0.2, z + 0.08], [0, z + 0.3]], col.trim, m.ink, false); }
    // The clock: a dark dial in twelve cusps, under a square label.
    block(m.card, w, disc(0, 11, 1.34, 24), 0, 0.1, col.trim); outline(m.ink, w, disc(0, 11, 1.34, 24), 0.105); face(m.card, w, eye, [], 0.11, col.dial); outline(m.ink, w, eye, 0.115);
    for (let k = 0; k < 12; k++) { const t = (k * Math.PI) / 6, e = (r: number, o: number): P2 => [r * Math.cos(t) - o * Math.sin(t), 11 + r * Math.sin(t) + o * Math.cos(t)]; face(m.card, w, [e(0.72, -0.05), e(0.98, -0.05), e(0.98, 0.05), e(0.72, 0.05)], [], 0.12, col.gold); block(m.card, w, [e(1.1, -0.3), e(1.12, 0), e(1.1, 0.3), e(0.99, 0.02), e(0.99, -0.02)].reverse(), 0.1, 0.16, col.trim); }
    face(m.card, w, disc(0, 11, 0.42, 16), [], 0.12, col.black); outline(m.fine, w, disc(0, 11, 0.66, 20), 0.13);
    label(w, 0, 1.35, 12.45);
    const hands = clockHands(w, 11, 0.17, 0.95); hands.group.traverse((o: Object3D) => { if (o instanceof Mesh) (o.material as MeshBasicMaterial).color.set("#e2bf6c"); }); clocks.push(hands);
    // Buttresses stand square to each corner. Those inside the naves start over the roof.
    for (const e of [-1, 1]) {
      const c = e * (h - 0.42);
      buttress(m, w, c, 0.42, [[1.05, S1 - 0.4], [0.85, S2 - 0.4]], col.stone); buttress(m, w, c, 0.4, [[0.5, 19.4]], col.stone);
      const g: P2[] = [[c - 0.5, S2 - 0.9], [c + 0.5, S2 - 0.9], [c + 0.5, S2 - 0.5], [c, S2 + 0.6], [c - 0.5, S2 - 0.5]]; block(m.card, w, g, 0.2, 0.95, col.trim); outline(m.ink, w, g, 0.955);
    }
    // Stepped battlements, higher in the middle.
    box(m.card, w, -h, S3, h, S3 + 0.55, -0.4, 0.12, col.stone); block(m.card, w, oblong(-h, S3 - 0.2, h, S3 + 0.02), 0, 0.26, col.trim); line(m.ink, w, -h, S3 - 0.2, h, S3 - 0.2, 0.265); line(m.ink, w, -h, S3 + 0.02, h, S3 + 0.02, 0.265);
    for (const [s0, s1, z] of [[-2.3, -1.85, 0.95], [-1.45, -0.95, 1.2], [-0.62, 0.62, 0.95], [-0.3, 0.3, 1.5], [0.95, 1.45, 1.2], [1.85, 2.3, 0.95]]) { box(m.card, w, s0, S3 + 0.55, s1, S3 + z, -0.4 + (z > 1.4 ? 0.01 : 0), z > 1.4 ? 0.13 : 0.12, col.stone); box(m.card, w, s0 - 0.04, S3 + z, s1 + 0.04, S3 + z + 0.1, -0.45, 0.18, col.trim); outline(m.ink, w, oblong(s0, S3 + 0.55, s1, S3 + z + 0.1), 0.185); }
  });
  m.card.cap([sq], G + S3 + 0.1, col.lead);
  for (const c of square(cu, cv, H + 0.02)) { turned(m.card, c, G, [[0.6, 19.6], [0.52, 20.2], [0.52, 23.2]], col.stone, 4, m.ink, [], true, TURN + Math.PI / 4); pinnacle(m, c, G + 23.1, 0.37, 4.7, TURN, col.trim, 6); }
  return clocks;
}

/** Shaw's vestry north of the tower, under a hipped slate roof, with three windows of two lights. */
function vestry() {
  const r = [p(-4.7, 13.2), p(0.5, 13.2), p(0.5, 19.6), p(-4.7, 19.6)], top = 2.9;
  for (const i of [1, 2, 3]) { const w = f(r[i], r[(i + 1) % 4]), h = w.w / 2, holes = i === 3 ? [-1.95, 0, 1.95].map((c): Light => ({ c, half: 0.62, sill: 1.4, spring: 2.5, rise: 0 })) : []; face(m.card, w, oblong(-h, -2, h, top), holes.map((o) => ogive(o)), 0, col.stone); for (const o of holes) tracery(m, w, o, 2, lit); plinth(w, -h, h); courses(m.fine, w, -h, h, 1.2, top, holes, 0.4); line(m.ink, w, -h, 0, -h, top, 0.004); }
  const c: Pt = p(-2.1, 16.4), g = r.map(([x, y]): Pt => [x + (x - c[0]) * 0.1, y + (y - c[1]) * 0.07]), z = G + top - 0.05, a = [...p(-2.1, 13), G + 6.8], b = [...p(-2.1, 16.6), G + 6.8], [A0, B0, C0, D0] = g.map((q) => [...q, z]);
  m.card.tri(B0, C0, b, col.slate); m.card.tri(B0, b, a, col.slate); m.card.tri(C0, D0, b, col.slate); m.card.tri(D0, A0, a, col.slate); m.card.tri(D0, a, b, col.slate);
  for (const [x, y] of [[a, b], [C0, b], [D0, b], [B0, C0], [C0, D0], [D0, A0]]) m.ink.line(x, y); m.card.cap([g], z - 0.01, col.dark, true);
  for (let k = 1; k < 6; k++) { const on = (x: number[], y: number[]) => x.map((e, i) => e + ((y[i] - e) * k) / 6 + (i === 2 ? 0.02 : 0)); m.fine.line(on(D0, b), on(A0, a)); m.fine.line(on(C0, b), on(D0, b)); m.fine.line(on(B0, a), on(C0, b)); }
}

/** The south porch: a pointed arch with iron gates, a sundial, and battlements that rise to a cross. */
function porch(height: Height) {
  const P = [p(3.7, -3.7), p(8.5, -3.7), p(8.5, 0), p(3.7, 0)], south = f(P[0], P[1]), h = south.w / 2, way: Light = { c: 0, half: 1, sill: -0.6, spring: 1.75, rise: 1.25 }, TOP = 4.15, ground = Math.max(...P.slice(0, 2).map((q) => height(...q))) - G;
  const gable: P2[] = [[-h, -2], [h, -2], [h, TOP], [0, TOP + 0.55], [-h, TOP]];
  face(m.card, south, gable, [ogive(way, 6)], 0, col.stone); sides(m.card, south, ogive(way, 6), -0.7, 0, col.trim, true); face(m.card, south, ogive(way, 6), [], -0.7, col.door); outline(m.ink, south, ogive(way, 6), 0.006); hood(m, south, way, col.trim);
  // The gates: bars in two leaves.
  for (let s = -0.88; s < 0.95; s += 0.22) box(m.card, south, s - 0.02, ground, s + 0.02, 2.0, -0.62, -0.58, col.iron); for (const z of [ground + 0.3, 1.1, 1.95]) box(m.card, south, -0.97, z, 0.97, z + 0.07, -0.64, -0.6, col.iron);
  plinth(south, -h, -1.35); plinth(south, 1.35, h); courses(m.fine, south, -h, h, 1.1, TOP, [way, { c: 0, half: 0.6, sill: 3.1, spring: 4.3, rise: 0 }], 0.38);
  block(m.card, south, oblong(-0.62, 3.42, 0.62, 4.42), 0, 0.1, col.trim); outline(m.ink, south, oblong(-0.62, 3.42, 0.62, 4.42), 0.105); block(m.card, south, oblong(-0.72, 3.3, 0.72, 3.42), 0, 0.2, col.trim);
  for (let k = 0; k <= 8; k++) { const t = Math.PI + (k / 8) * Math.PI; m.fine.line(at(south, 0.12 * Math.cos(t), 4.25 + 0.12 * Math.sin(t), 0.11), at(south, 0.5 * Math.cos(t), 4.25 + 0.7 * Math.sin(t), 0.11)); } m.ink.line(at(south, 0, 4.25, 0.1), at(south, 0, 3.95, 0.5)); m.ink.line(at(south, 0, 3.95, 0.5), at(south, 0, 3.75, 0.1));
  for (const s of [-1, 1]) {
    buttress(m, south, s * (h - 0.33), 0.33, [[0.75, 1.6], [0.45, 3]], col.stone);
    // The parapet climbs to the middle.
    const slope: Frame = { ...south, o: spot(south, 0), k: s < 0 ? 0.55 / h : -0.55 / h };
    battlements(slope, s < 0 ? -h : 0.36, s < 0 ? -0.36 : h, TOP + 0.55, 0.3, 0.78, 1.0, 0.36);
    turned(m.card, spot(south, s * (h + 0.05), 0.15), G, [[0.05, TOP + 0.05], [0.26, TOP + 0.25], [0.2, TOP + 0.5], [0.04, TOP + 0.6]], col.dark, 6);
  }
  box(m.card, south, -0.37, TOP + 0.55, 0.37, TOP + 1.6, -0.36, 0.07, col.stone); outline(m.ink, south, oblong(-0.37, TOP + 0.55, 0.37, TOP + 1.6), 0.075); wheel({ ...south, o: spot(south, 0, 0) }, 0, TOP + 1.6);
  for (const g of [f(P[1], P[2]), f(P[3], P[0])]) { const w = g.w / 2, o: Light = { c: 0, half: 0.52, sill: 1.6, spring: 2.75, rise: 0 }; face(m.card, g, oblong(-w, -2, w, TOP), [ogive(o)], 0, col.stone); tracery(m, g, o, 2, lit); plinth(g, -w, w); block(m.card, g, oblong(-w, 1.28, w, 1.42), 0, 0.1, col.trim); courses(m.fine, g, -w, w, 1.6, TOP, [o], 0.38); battlements(g, -w, w, TOP, 0.3, 0.78, 1.15, 0.36); }
  m.card.cap([P], G + TOP + 0.05, col.lead);
}

/** The churchyard: Shaw's wall with its railings, the gabled gateway, the steps and the flagged paths. */
function yard(height: Height, floors: Floor[], rails: Cut[]) {
  const C: Pt = [-44.9, 256.4], Z: Pt = [-107.6, 267.9], gate: Pt = [-40.9, 263.3], E: Pt = [-38.7, 267], X: Pt = [0.862, -0.507], T: Pt = [0.507, 0.862], HALF_GATE = 2.5, D = 0.45;
  const near = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // --- The wall. Its coping is level in each length, and steps up at the piers.
  const stretch = (a: Pt, b: Pt, tops: [number, number], n: number) => {
    for (let k = 0; k < n; k++) {
      const u = near(a, b, k / n), v = near(a, b, (k + 1) / n), z = tops[0] + ((tops[1] - tops[0]) * (k + 0.5)) / n, w = wall(u, v, 0), h = w.w / 2, foot = Math.min(height(...u), height(...v)) - 1.2;
      box(m.card, w, -h, foot, h, z, -D, 0, col.stone); run(m.card, w, -h, h, [[0.1, z], [0.1, z + 0.12], [-D / 2, z + 0.3], [-D - 0.1, z + 0.12], [-D - 0.1, z]], col.trim, m.ink, true);
      for (let y = Math.ceil((foot + 1) / 0.36) * 0.36; y < z - 0.1; y += 0.36) line(m.fine, w, -h, y, h, y, 0.006);
      // Railings with spikes.
      const r = z + 0.28, m0 = -h + 0.45, m1 = h - 0.45, c = Math.round((m1 - m0) / 0.3), d = -D / 2;
      for (const y of [r + 0.12, r + 0.86]) box(m.card, w, m0, y, m1, y + 0.05, d - 0.03, d + 0.03, col.iron);
      for (let j = 0; j <= c; j++) { const s = m0 + (j / c) * (m1 - m0), o = spot(w, s, d); m.ink.line([...o, r - 0.05], [...o, r + 1.15]); m.fine.line(at(w, s - 0.05, r + 1.02, d), at(w, s, r + 1.15, d)); m.fine.line(at(w, s + 0.05, r + 1.02, d), at(w, s, r + 1.15, d)); }
      pier(u, z + 1.05, foot, 0.42); if (k === n - 1) pier(v, z + 1.05, foot, 0.42);
      rails.push([u, v]);
    }
  };
  const pier = (c: Pt, z: number, foot: number, half: number) => { const t = Math.atan2(C[1] - Z[1], C[0] - Z[0]) + Math.PI / 4, r = half * Math.SQRT2; turned(m.card, c, 0, [[r, foot], [r, z]], col.stone, 4, m.ink, [1], true, t); turned(m.card, c, 0, [[r * 1.18, z], [r * 1.18, z + 0.14], [r * 0.7, z + 0.42]], col.trim, 4, m.ink, [0, 1, 2], true, t); };
  const g0: Pt = [gate[0] - T[0] * HALF_GATE, gate[1] - T[1] * HALF_GATE], g1: Pt = [gate[0] + T[0] * HALF_GATE, gate[1] + T[1] * HALF_GATE];
  stretch(Z, C, [24.6, 22.9], 9); stretch(C, g0, [22.9, 22.9], 1);
  { const w = wall(g1, E, 0), h = w.w / 2; box(m.card, w, -h, 19, h, 22.9, -D, 0, col.stone); run(m.card, w, -h, h, [[0.1, 22.9], [0.1, 23.02], [-D / 2, 23.2], [-D - 0.1, 23.02], [-D - 0.1, 22.9]], col.trim, m.ink, true); }
  // --- The gateway: a steep gable with a pointed arch.
  const street = height(gate[0] + X[0] * 1.4, gate[1] + X[1] * 1.4), w = wall(g0, g1, street), STEP = 0.54, way: Light = { c: 0, half: 1.12, sill: -1.5, spring: 3.6, rise: 1.7 }, hole = ogive(way, 6), apex = 7.9, eave = 2.9, THICK = 0.85;
  const shape: P2[] = [[-HALF_GATE, -2], [HALF_GATE, -2], [HALF_GATE, eave], [0, apex], [-HALF_GATE, eave]];
  face(m.card, w, shape, [hole], 0, col.stone); face(m.card, w, shape, [hole], -THICK, col.stone, true); sides(m.card, w, shape, -THICK, 0, col.stone); sides(m.card, w, hole, -THICK, 0, col.trim, true);
  outline(m.ink, w, shape, 0.006); outline(m.ink, w, hole, 0.006); outline(m.ink, w, hole, -THICK - 0.006); outline(m.ink, w, shape, -THICK - 0.006); hood(m, w, way, col.trim); courses(m.fine, w, -HALF_GATE, HALF_GATE, 0.4, 2.8, [way], 0.36);
  for (const s of [-1, 1]) { const r: P2[] = [[s * (HALF_GATE + 0.2), eave - 0.35], [s * (HALF_GATE + 0.2), eave + 0.1], [0, apex + 0.4], [0, apex]], o = s > 0 ? r : r.reverse(); block(m.card, w, o, -THICK - 0.12, 0.12, col.trim, true); outline(m.ink, w, o, 0.125); outline(m.ink, w, o, -THICK - 0.125); }
  wheel({ ...w, o: spot(w, 0, -0.3) }, 0, apex + 0.35);
  const plaque = disc(-1.75, 2.05, 0.24, 14); block(m.card, w, plaque, 0, 0.04, new Color("#7ba3c0")); outline(m.ink, w, plaque, 0.045);
  // Its iron gates stand open, folded back against the sides of the arch.
  for (const s of [-1, 1]) { const a = spot(w, s * 1.04, -THICK), b = spot(w, s * 1.04, -THICK - 1), g = wall(a, b, street + STEP); for (const e of [-0.45, -0.22, 0, 0.22, 0.45]) box(m.card, g, e - 0.02, 0.1, e + 0.02, 2.3 - Math.abs(e) * 0.4, -0.02, 0.02, col.iron); for (const z of [0.2, 1.1, 2]) box(m.card, g, -0.5, z, 0.5, z + 0.06, -0.03, 0.03, col.iron); }
  // Three steps in front, a landing under the arch, then the flight up to the grass.
  const inside: Frame = { o: spot(w, 0), t: w.t, n: w.n, z: street }, BACK = -THICK - 0.9, UP = 22.95 - street, n = Math.round((UP - STEP) / 0.2);
  steps(m, inside, -1.3, 1.3, -0.1, STEP, 3, 0.34, 0.02, col.flag, floors, true);
  const flat = (s0: number, s1: number, d0: number, d1: number): Pt[] => [spot(inside, s0, d0), spot(inside, s0, d1), spot(inside, s1, d1), spot(inside, s1, d0)];
  m.card.cap([flat(-1.12, 1.12, BACK, 0.02)], street + STEP, col.flag); floors.push({ poly: [flat(-1.12, 1.12, BACK, 0.02)], z: street + STEP });
  const TOPD = BACK - n * 0.32; steps(m, inside, -1.12, 1.12, STEP, UP, n, 0.32, TOPD, col.flag, floors);
  const END = TOPD - 3.2, far = height(...spot(inside, 0, END)) + 0.1, ramp = ([x, y]: Pt) => { const d = (x - inside.o[0]) * inside.n[0] + (y - inside.o[1]) * inside.n[1], t = Math.max(0, Math.min(1, (TOPD - d) / (TOPD - END))); return street + UP + (far - street - UP) * t; };
  m.card.cap([flat(-1.12, 1.12, END, TOPD)], ramp, col.flag); floors.push({ poly: [flat(-1.12, 1.12, END, TOPD)], z: (x, y) => ramp([x, y]) });
  for (const s of [-1, 1]) { const a = spot(inside, s * 1.46, BACK), b = spot(inside, s * 1.46, END), g = s < 0 ? wall(b, a, street) : wall(a, b, street), h = g.w / 2, lo = STEP + 0.5, hi = UP + 0.35, r: P2[] = s < 0 ? [[-h, -1], [h, -1], [h, lo], [h - n * 0.32, hi], [-h, hi]] : [[-h, -1], [h, -1], [h, hi], [-h + n * 0.32, hi], [-h, lo]]; block(m.card, g, r, -0.32, 0, col.stone, true); outline(m.ink, g, r, 0.005); outline(m.ink, g, r, -0.325); }
  // --- The paths, and flat gravestones along them.
  const path = (a: Pt, b: Pt, wide: number) => { const g = wall(a, b, 0), h = g.w / 2, o = wide / 2; flags(m, [spot(g, -h, o), spot(g, h, o), spot(g, h, -o), spot(g, -h, -o)], height, col.flag, 1, 0.08); return g; };
  const top = spot(inside, 0, END), bend: Pt = [-73.5, 288.8], main = path(top, bend, 2.2); path([-72.8, 288.9], [-86.5, 290.6], 2.6);
  for (const s of [-1, 1]) for (let e = -main.w / 2 + 1; e < main.w / 2 - 3; e += 2.35) { const g: Frame = { ...main, z: 0 }; const r = [spot(g, e, s * 1.75 + 0.5), spot(g, e + 2.1, s * 1.75 + 0.5), spot(g, e + 2.1, s * 1.75 - 0.5), spot(g, e, s * 1.75 - 0.5)]; const zs = r.map((q) => height(...q) + 0.18); m.card.tri([...r[0], zs[0]], [...r[1], zs[1]], [...r[2], zs[2]], col.dark); m.card.tri([...r[0], zs[0]], [...r[2], zs[2]], [...r[3], zs[3]], col.dark); r.forEach((q, i) => { const o = r[(i + 1) % 4]; m.card.tri([...q, zs[i] - 0.4], [...o, zs[(i + 1) % 4] - 0.4], [...o, zs[(i + 1) % 4]], col.dark); m.card.tri([...q, zs[i] - 0.4], [...o, zs[(i + 1) % 4]], [...q, zs[i]], col.dark); m.ink.line([...q, zs[i]], [...o, zs[(i + 1) % 4]]); }); }
}
