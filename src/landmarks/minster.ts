// Leeds Minster, the parish church of St Peter, by R. D. Chantrell, 1839-41, with its churchyard and Penny Pocket Park.
// The plan and the heights come from the map and the lidar. The list entry gives the parts: nave and chancel of one length, tall aisles,
// a tower in the middle of the north side with panelled walls, a Potts clock, two-light belfry windows, pierced battlements and
// crocketed pinnacles, a low outer north aisle, a south transept and a shallow apse. The tower is 139 feet high (Wikipedia).
// The inside is in minsterhall.ts. The stages of the tower, the windows and the buttresses follow photographs on Geograph (7808980, 6987585, 4620528, 7718347, 7996937).
// The railway of 1869 went through the graveyard on a bank, and the gravestones were laid on its slopes over their graves.
// The clock is silent here: no source says how it strikes today.
// Guessed: the tracery, the window of the south transept, the place of each gravestone, and the size of the memorial cross.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { distance } from "../city/line.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, indoors, ink, paper } from "../paper.ts";
import { buttress, courses, hood, type Light, ogive, pinnacle, ribbon, tracery } from "./gothic.ts";
import type { Landmark } from "./index.ts";
import { at, block, clockHands, disc, face, type Frame, grow, oblong, outline, type P2, Path, run, sides, skin, turned, wall } from "./kit.ts";
import { blinds, minsterHall, type Outside } from "./minsterhall.ts";
import { at as rail } from "./railway.ts";

type Wall = Frame & { w: number };

/** The south-west corner of the nave, and the directions along the church and across it. */
const O: Pt = [313.18, -255.76], U: Pt = [0.99908, -0.0429], V: Pt = [0.0429, 0.99908], TURN = Math.atan2(U[1], U[0]);
const p = (u: number, v: number): Pt => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
/** Along: the west end, the crossing and the east end. Across: the walls from south to north. */
const X0 = 20.6, X1 = 30.1, EAST = 47, SOUTH = -4.3, WIDE = 10.7, AISLE = 14.9, OUTER = 23.1, NORTH = 24.2, ARM = -8.6;
/** Heights above the floor: the walls of the nave and its ridge, the aisles, the low aisle. */
const EAVES = 13.7, RIDGE = 17.8, HIGH = 12.2, LOW = 7.3, CROSS = 14.7;

const col = {
  stone: new Color("#cbb996"), trim: new Color("#d8c9a8"), dark: new Color("#b8a582"), pane: new Color("#87908c"), lead: new Color("#bcbcb2"), slate: new Color("#9d9c95"), door: new Color("#5d6f60"), louvre: new Color("#7d7466"),
  dial: new Color("#f2ecdd"), black: new Color("#4a4036"), grave: new Color("#cbc3ac"), moss: new Color("#bcb99c"), wall: new Color("#c4b48f"), iron: new Color("#5a5550"),
};
const glass = { trim: col.trim, pane: col.pane };
/** The windows that can be seen from inside too. */
let panes: Outside = [];
function pane(f: Wall, o: Light, lights: number, transom?: number) { tracery(m, f, o, lights, glass, transom); panes.push({ f, o, lights, transom }); }
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, base = 0;
const w = (u0: number, v0: number, u1: number, v1: number): Wall => wall(p(u0, v0), p(u1, v1), base);

const BLOCKS: { poly: Pt[]; h: number }[] = [
  { poly: [[360.06, -262.01], [370.58, -262.45], [371.1, -250.24], [364.18, -249.96], [363.96, -255.29], [360.24, -257.78]], h: 7.2 },
  { poly: [[360.7, -247.11], [364.18, -249.96], [371.1, -250.24], [371.74, -235.21], [361.24, -234.77], [360.88, -242.92]], h: 5.5 },
];
/** The pieces of the church on the map. They have no names. */
const PARTS = [452480503, 858666995, 452480509, 452480512, 452480510, 452480511, 452480504, 452480507, 452480505, 452480508, 452480506, 859959850, 859401634];
/** The south porch is on the next tile, so that tile has to let go of it. */
export function porchGone(city: City): Landmark {
  city.buildings = city.buildings.filter((b) => !PARTS.includes(b.id));
  return { group: new Group(), solids: [], floors: [], update() {} };
}

export function minster(city: City, height: Height): Landmark {
  city.buildings = city.buildings.filter((b) => !PARTS.includes(b.id));
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  base = height(...p(25, 5)); panes = [];
  nave(); aisles(); transept(); apse(); lowParts();
  const clocks = tower(), room = minsterHall(p, base, TURN, APSE, panes);
  blinds(m.card, p, base);
  yard(city, height); graves(city, height);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = [new Vector3(p(25, 10)[0], base + 12, -p(25, 10)[1]), new Vector3(415, 4, 175)];
  // The room is drawn only when someone could see in.
  const inner = new Mesh(room.m.card.mesh(), indoors), close = new LineSegments(room.m.fine.edges(), fineInk), inside = new Group().add(inner, new LineSegments(room.m.ink.edges(), ink), close);
  inner.castShadow = inner.receiveShadow = true;
  // The church with the room cut out of it, open at the door of the tower.
  const shell: Pt[] = [...([[0, SOUTH], [X0, SOUTH], [X0, ARM], [X1, ARM], [X1, SOUTH], [EAST, SOUTH]] as Pt[]).map(([u, v]) => p(u, v)), ...APSE, ...([[EAST, OUTER], [X1, OUTER], [X1, NORTH], [(X0 + X1) / 2 + 1.25, NORTH]] as Pt[]).map(([u, v]) => p(u, v)), ...room.bay, ...([[(X0 + X1) / 2 - 1.25, NORTH], [X0, NORTH], [X0, OUTER], [0, OUTER]] as Pt[]).map(([u, v]) => p(u, v))];
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, inside, ...clocks.map((c) => c.group)), floors: room.floors, pits: [room.bay], rooms: [{ name: "Leeds Minster", poly: room.bay }],
    solids: [[shell], ...room.solids, ...BLOCKS.map((b): Poly => [b.poly])],
    update(camera: PerspectiveCamera, now: Date) {
      const reach = 75 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((s) => camera.position.distanceTo(s) < reach);
      inside.visible = camera.position.distanceTo(spots[0]) < 90;
      close.visible = camera.position.distanceTo(spots[0]) < 45;
      for (const c of clocks) c.set(now);
    },
  };
}

/** A parapet with a coping, along the top of a wall. */
function parapet(f: Wall, z: number, tall = 0.7, d = 0) {
  const s = f.w / 2;
  block(m.card, f, oblong(-s, z - tall, s, z), -0.35, d + 0.04, col.stone, true);
  run(m.card, f, -s, s, [[d, z - tall - 0.25], [d + 0.2, z - tall - 0.1], [d + 0.2, z - tall]], col.trim, m.ink);
  block(m.card, f, oblong(-s, z, s, z + 0.16), -0.42, d + 0.12, col.trim, true);
  outline(m.ink, f, [[-s, z + 0.16], [s, z + 0.16]], d + 0.125, false);
}
/** A base that stands out a little. */
const plinth = (f: Wall, z = 0.9, s0 = -f.w / 2, s1 = f.w / 2) => run(m.card, f, s0, s1, [[0.2, -2], [0.2, z], [0, z + 0.25]], col.stone, m.ink, true);

function slope(a: number[], b: number[], c: number[], d: number[], tint: Color) { m.card.tri(a, b, c, tint); m.card.tri(a, c, d, tint); for (const [x, y] of [[a, b], [c, d]]) m.ink.line(x, y); }
const q = (u: number, v: number, z: number) => [...p(u, v), base + z];

/** A gable wall with a window, a coping and three pinnacles. */
function gable(f: Wall, eaves: number, ridge: number, win: Light, lights: number, transom: number | undefined, foot = -2) {
  const s = f.w / 2, up = 0.75;
  face(m.card, f, [[-s, foot], [s, foot], [s, eaves + up], [0, ridge + up], [-s, eaves + up]], win.half ? [ogive(win, 7)] : [], 0, col.stone);
  face(m.card, f, [[-s, eaves - 0.6], [s, eaves - 0.6], [s, eaves + up], [0, ridge + up], [-s, eaves + up]], [], -0.45, col.stone, true);
  if (win.half) { pane(f, win, lights, transom); hood(m, f, win, col.trim, 0.16, 7); }
  for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? [[s + 0.1, eaves + up - 0.1], [s + 0.1, eaves + up + 0.2], [0, ridge + up + 0.24], [0, ridge + up]] : [[0, ridge + up], [0, ridge + up + 0.24], [-s - 0.1, eaves + up + 0.2], [-s - 0.1, eaves + up - 0.1]], -0.55, 0.15, col.trim, true);
  outline(m.ink, f, [[-s, eaves + up + 0.2], [0, ridge + up + 0.24], [s, eaves + up + 0.2]], 0.155, false);
  const on = (x: number) => at(f, x, 0, -0.2).slice(0, 2) as Pt;
  pinnacle(m, on(0), base + ridge + up, 0.34, 3.6, TURN, col.trim, 4);
  for (const x of [-s + 0.3, s - 0.3]) pinnacle(m, on(x), base + eaves + up - 0.3, 0.42, 4.2, TURN, col.trim, 4);
  courses(m.fine, f, -s, s, Math.max(1.3, foot + 0.3), eaves, win.half ? [win] : []);
}

function nave() {
  const R = WIDE / 2;
  for (const [u0, u1] of [[0.05, X0], [X1, EAST - 0.05]]) {
    slope(q(u0, 0, EAVES), q(u1, 0, EAVES), q(u1, R, RIDGE), q(u0, R, RIDGE), col.slate);
    slope(q(u1, WIDE, EAVES), q(u0, WIDE, EAVES), q(u0, R, RIDGE), q(u1, R, RIDGE), col.slate);
    const a = u0 < 1 ? 0 : u0, b = u1 > 40 ? EAST : u1; // up to the gables
    for (const f of [w(a, 0, b, 0), w(b, WIDE, a, WIDE)]) { face(m.card, f, oblong(-f.w / 2, HIGH - 0.8, f.w / 2, EAVES), [], 0, col.stone); block(m.card, f, oblong(-f.w / 2, EAVES - 0.2, f.w / 2, EAVES + 0.1), 0, 0.22, col.trim); }
  }
  slope(q(X0, 0, EAVES), q(X1, 0, EAVES), q(X1, R, RIDGE), q(X0, R, RIDGE), col.slate);
  slope(q(X1, WIDE, EAVES), q(X0, WIDE, EAVES), q(X0, R, RIDGE), q(X1, R, RIDGE), col.slate);
  // The west front.
  const west = w(0, WIDE, 0, 0);
  gable(west, EAVES, RIDGE, { c: 0, half: 3.1, sill: 4.6, spring: 9.4, rise: 4.1 }, 6, 7.2);
  plinth(west);
  const low: Light = { c: 0, half: 2.2, sill: 2.1, spring: 3.4, rise: 0 };
  tracery(m, { ...west, o: at(west, 0, 0, 0.42).slice(0, 2) as Pt }, low, 6, glass); panes.push({ f: west, o: low, lights: 6 });
  block(m.card, west, oblong(-2.5, 1.6, -2.2, 3.8), 0, 0.42, col.trim); block(m.card, west, oblong(2.2, 1.6, 2.5, 3.8), 0, 0.42, col.trim);
  block(m.card, west, oblong(-2.5, 3.4, 2.5, 3.8), 0, 0.43, col.trim); block(m.card, west, oblong(-2.5, 1.6, 2.5, 2.1), 0, 0.43, col.trim);
  for (const s of [-WIDE / 2 + 0.55, WIDE / 2 - 0.55]) buttress(m, west, s, 0.5, [[1.3, 5], [0.9, 10], [0.5, 13]], col.stone);
  // The east gable stands over the apse.
  gable(w(EAST, 0, EAST, WIDE), EAVES, RIDGE, { c: 0, half: 0, sill: 0, spring: 0, rise: 0 }, 1, undefined, 13.3);
}

function aisles() {
  // South: tall windows between buttresses, four in each half.
  const south = [w(0, SOUTH, X0, SOUTH), w(X1, SOUTH, EAST, SOUTH)];
  south.forEach((f, half) => {
    const n = 4, bay = f.w / n, wins = Array.from({ length: n }, (_, i): Light => ({ c: (i + 0.5) * bay - f.w / 2, half: Math.min(1.35, bay * 0.29), sill: 3.1, spring: 8.4, rise: 1.75 }));
    face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, HIGH), wins.map((o) => ogive(o)), 0, col.stone);
    for (const o of wins) { pane(f, o, half === 1 && o.c < -f.w / 3 ? 2 : 3, 5.6); hood(m, f, o, col.trim); }
    courses(m.fine, f, -f.w / 2, f.w / 2, 1.4, HIGH - 1, wins);
    for (let i = 0; i <= n; i++) if (!(half ? i === 0 : i === n)) { const s = i * bay - f.w / 2; buttress(m, f, i === 0 ? s + 0.45 : i === n ? s - 0.45 : s, 0.42, [[1.25, 3.6], [0.85, 7.6], [0.5, 10.6]], col.stone); }
    plinth(f); parapet(f, HIGH + 0.3);
  });
  // North: square-headed windows over the roof of the low aisle.
  for (const [u0, u1] of [[0, X0], [X1, EAST]]) {
    const f = w(u1, AISLE, u0, AISLE), n = 4, bay = f.w / n, wins = Array.from({ length: n }, (_, i): Light => ({ c: (i + 0.5) * bay - f.w / 2, half: 1.15, sill: 9.2, spring: 10.9, rise: 0 }));
    face(m.card, f, oblong(-f.w / 2, 7.4, f.w / 2, HIGH), wins.map((o) => ogive(o)), 0, col.stone);
    for (const o of wins) { pane(f, o, 3); run(m.card, f, o.c - 1.35, o.c + 1.35, [[0, 11], [0.14, 11.08], [0.14, 11.2], [0, 11.24]], col.trim, m.ink); }
    for (let i = 1; i < n; i++) buttress(m, f, i * bay - f.w / 2, 0.3, [[0.35, 11.2]], col.stone);
    courses(m.fine, f, -f.w / 2, f.w / 2, 8.8, HIGH - 0.8, wins);
    parapet(f, HIGH + 0.3);
    // The low outer aisle.
    const g = w(u1, OUTER, u0, OUTER), low = Array.from({ length: n }, (_, i): Light => ({ c: (i + 0.5) * bay - f.w / 2, half: 1.15, sill: 2, spring: 4.5, rise: 1.3 }));
    face(m.card, g, oblong(-g.w / 2, -2, g.w / 2, LOW), low.map((o) => ogive(o)), 0, col.stone);
    for (const o of low) { tracery(m, g, o, 3, glass); hood(m, g, o, col.trim); }
    courses(m.fine, g, -g.w / 2, g.w / 2, 1.4, LOW - 0.9, low);
    for (let i = 0; i <= n; i++) {
      const s = i * bay - g.w / 2, e = i === 0 ? s + 0.4 : i === n ? s - 0.4 : s;
      if (u0 ? i === n : i === 0) continue; // the tower stands there
      buttress(m, g, e, 0.38, [[1.1, 2.8], [0.7, 5.8]], col.stone);
      pinnacle(m, at(g, e, 0, 0.05).slice(0, 2) as Pt, base + LOW - 0.5, 0.26, 3.3, TURN, col.trim);
    }
    plinth(g); parapet(g, LOW + 0.2, 0.6);
    slope(q(u0, OUTER - 0.3, LOW - 0.4), q(u0, AISLE, 8.6), q(u1, AISLE, 8.6), q(u1, OUTER - 0.3, LOW - 0.4), col.lead);
    // Roofs of the tall aisles.
    slope(q(u0, SOUTH + 0.3, HIGH - 0.4), q(u1, SOUTH + 0.3, HIGH - 0.4), q(u1, 0, EAVES - 0.4), q(u0, 0, EAVES - 0.4), col.lead);
    slope(q(u1, AISLE - 0.3, HIGH - 0.4), q(u0, AISLE - 0.3, HIGH - 0.4), q(u0, WIDE, EAVES - 0.4), q(u1, WIDE, EAVES - 0.4), col.lead);
  }
  // The ends of the aisles, west and east.
  for (const [f, high] of [[w(0, 0, 0, SOUTH), 1], [w(0, AISLE, 0, WIDE), 1], [w(EAST, SOUTH, EAST, 0), 1], [w(EAST, WIDE, EAST, AISLE), 1], [w(0, OUTER, 0, AISLE), 0], [w(EAST, AISLE, EAST, OUTER), 0]] as const) {
    const o: Light = high ? { c: 0, half: 1.1, sill: 3.4, spring: 8, rise: 1.6 } : { c: 0, half: 1.6, sill: 2, spring: 4.4, rise: 1.9 }, s = f.w / 2, top = high ? HIGH + 0.3 : LOW + 0.2;
    const shape: P2[] = high ? oblong(-s, -2, s, top) : [[-s, -2], [s, -2], [s, top], [0, top + 2.1], [-s, top]];
    face(m.card, f, shape, [ogive(o)], 0, col.stone);
    if (high) pane(f, o, 2, 5.6); else tracery(m, f, o, 4, glass); hood(m, f, o, col.trim);
    plinth(f); courses(m.fine, f, -s, s, 1.4, top - 0.9, [o]);
    if (high) { parapet(f, top); continue; }
    face(m.card, f, [[-s, LOW - 0.6], [s, LOW - 0.6], [s, top], [0, top + 2.1], [-s, top]], [], -0.4, col.stone, true);
    for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? [[s, top - 0.05], [s, top + 0.2], [0, top + 2.32], [0, top + 2.08]] : [[0, top + 2.08], [0, top + 2.32], [-s, top + 0.2], [-s, top - 0.05]], -0.5, 0.12, col.trim, true);
    for (const x of [-s + 0.4, 0, s - 0.4]) pinnacle(m, at(f, x, 0, -0.15).slice(0, 2) as Pt, base + top + (x ? -0.2 : 1.9), 0.28, 3, TURN, col.trim);
  }
}

function transept() {
  const mid = (X0 + X1) / 2;
  // One roof goes across, from the south gable to the tower.
  slope(q(X0, ARM + 0.4, CROSS), q(mid, ARM + 0.4, RIDGE - 0.05), q(mid, AISLE, RIDGE - 0.05), q(X0, AISLE, CROSS), col.slate);
  slope(q(X1, AISLE, CROSS), q(mid, AISLE, RIDGE - 0.05), q(mid, ARM + 0.4, RIDGE - 0.05), q(X1, ARM + 0.4, CROSS), col.slate);
  const south = w(X0, ARM, X1, ARM);
  gable(south, CROSS, RIDGE, { c: 0, half: 2.3, sill: 4.2, spring: 9.6, rise: 3 }, 5, 7);
  plinth(south);
  for (const s of [-south.w / 2 + 0.55, south.w / 2 - 0.55]) buttress(m, south, s, 0.5, [[1.3, 5], [0.9, 10], [0.5, 13.6]], col.stone);
  for (const f of [w(X0, SOUTH, X0, ARM), w(X1, ARM, X1, SOUTH)]) {
    const o: Light = { c: f.n[0] < 0 ? 0.2 : -0.2, half: 0.9, sill: 3.4, spring: 8.6, rise: 1.4 };
    face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, CROSS), [ogive(o)], 0, col.stone);
    pane(f, o, 2, 5.8); hood(m, f, o, col.trim); plinth(f);
    courses(m.fine, f, -f.w / 2, f.w / 2, 1.4, CROSS - 1, [o]);
  }
  for (const f of [w(X0, 0, X0, SOUTH), w(X1, SOUTH, X1, 0), w(X0, AISLE, X0, WIDE), w(X1, WIDE, X1, AISLE)]) face(m.card, f, oblong(-f.w / 2, HIGH - 0.6, f.w / 2, CROSS), [], 0, col.stone);
  for (const f of [w(X0, 0, X0, ARM), w(X1, ARM, X1, 0), w(X0, AISLE, X0, WIDE), w(X1, WIDE, X1, AISLE)]) block(m.card, f, oblong(-f.w / 2, CROSS - 0.25, f.w / 2, CROSS + 0.08), 0.01, 0.22, col.trim, true);

  // The south porch.
  const a = 15.7, b = 20.1, v = -7.5, f = w(a, v, b, v), s = f.w / 2, door: Light = { c: 0, half: 0.85, sill: 0.15, spring: 2.1, rise: 1.2 };
  for (const g of [w(a, SOUTH, a, v), w(b, v, b, SOUTH)]) { face(m.card, g, oblong(-g.w / 2, -2, g.w / 2, 3.3), [], 0, col.stone); block(m.card, g, oblong(-g.w / 2, 3.1, g.w / 2, 3.35), 0, 0.12, col.trim); }
  face(m.card, f, [[-s, -2], [s, -2], [s, 3.5], [0, 5.6], [-s, 3.5]], [ogive(door)], 0, col.stone);
  doorway(f, door);
  slope(q(a, v + 0.1, 3.3), q((a + b) / 2, v + 0.1, 5.4), q((a + b) / 2, SOUTH, 5.4), q(a, SOUTH, 3.3), col.stone);
  slope(q(b, SOUTH, 3.3), q((a + b) / 2, SOUTH, 5.4), q((a + b) / 2, v + 0.1, 5.4), q(b, v + 0.1, 3.3), col.stone);
  for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? [[s + 0.1, 3.4], [s + 0.1, 3.7], [0, 5.9], [0, 5.6]] : [[0, 5.6], [0, 5.9], [-s - 0.1, 3.7], [-s - 0.1, 3.4]], -0.35, 0.14, col.trim, true);
  pinnacle(m, at(f, 0, 0, -0.1).slice(0, 2) as Pt, base + 5.6, 0.18, 1.9, TURN, col.trim);
  for (const x of [-s + 0.25, s - 0.25]) { buttress(m, f, x, 0.3, [[0.7, 1.9], [0.4, 3]], col.stone); pinnacle(m, at(f, x, 0, 0).slice(0, 2) as Pt, base + 3.4, 0.24, 2.2, TURN, col.trim); }
}

/** A pointed door in a deep frame of mouldings. */
function doorway(f: Frame, o: Light, open = false) {
  const hole = ogive(o);
  hood(m, f, { ...o, half: o.half + 0.12, rise: o.rise + 0.15 }, col.trim, 0.2);
  outline(m.ink, f, hole, 0.008);
  if (open) return; // the room has the lining and the doors
  sides(m.card, f, hole, -0.55, 0, col.trim, true);
  face(m.card, f, hole, [], -0.55, col.door);
  m.ink.line(at(f, o.c, o.sill, -0.54), at(f, o.c, o.spring + o.rise, -0.54));
  for (const z of [o.sill + 0.6, o.spring - 0.2]) for (const sg of [-1, 1]) ribbon(m.card, f, [[o.c + sg * 0.1, z], [o.c + sg * (o.half - 0.1), z]], 0.05, -0.53, col.black);
}

/** The outline of the apse, without the wall that it shares with the chancel. */
const APSE: Pt[] = [p(EAST, 0), [363.96, -255.29], [364.18, -249.96], p(EAST, WIDE)];
function apse() {
  for (let i = 0; i < 3; i++) {
    const f = wall(APSE[i], APSE[i + 1], base), mid = i === 1, o: Light = mid ? { c: 0, half: 1.9, sill: 6.2, spring: 10.2, rise: 2.2 } : { c: 0, half: 1.05, sill: 7.6, spring: 10.4, rise: 1.5 };
    face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, 14.2), [ogive(o)], 0, col.stone);
    pane(f, o, mid ? 5 : 2, mid ? undefined : 9); hood(m, f, o, col.trim); courses(m.fine, f, -f.w / 2, f.w / 2, 5.8, 13, [o]);
    parapet(f, 14.4);
  }
  m.card.cap([APSE], base + 13.8, col.lead);
  for (const c of APSE.slice(1, 3)) pinnacle(m, c, base + 13.6, 0.36, 4, TURN, col.trim, 4);
}

/** The vestries round the apse. */
function lowParts() {
  for (const { poly, h } of BLOCKS) {
    m.card.cap([poly], base + h - 0.5, col.lead);
    poly.forEach((a, i) => {
      const f = wall(a, poly[(i + 1) % poly.length], base), n = Math.floor(f.w / 3.4), out = at(f, 0, 0, 0.6) as unknown as Pt, clear = out[0] > 366 || out[1] < -262 || out[1] > -235.2;
      const wins = clear ? Array.from({ length: n }, (_, k): Light => ({ c: ((k + 0.5) / n - 0.5) * f.w, half: 0.95, sill: 1.7, spring: 3.8, rise: 0 })) : [];
      face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, h), wins.map((o) => ogive(o)), 0, col.stone);
      if (!clear) return;
      for (const o of wins) { tracery(m, f, o, 3, glass); run(m.card, f, o.c - 1.1, o.c + 1.1, [[0, 3.9], [0.14, 3.98], [0.14, 4.1], [0, 4.14]], col.trim, m.ink); }
      courses(m.fine, f, -f.w / 2, f.w / 2, 1.4, h - 0.9, wins); plinth(f); parapet(f, h, 0.6);
    });
  }
}

/** The tower: door, great window, clock, bells, and a crown of pierced stone. Returns the clocks. */
function tower() {
  const ring = [p(X0, AISLE), p(X1, AISLE), p(X1, NORTH), p(X0, NORTH)], clocks: ReturnType<typeof clockHands>[] = [];
  const faces = ring.map((a, i) => wall(a, ring[(i + 1) % 4], base)); // south, east, north, west
  const band = (rings: [d: number, z: number][], inked: number[]) => skin(m.card, rings.map(([d, z]) => ({ pts: grow(ring, d), z: base + z })), col.trim, m.ink, inked);
  const B = 1.75; // width of the corner buttresses
  faces.forEach((f, i) => {
    const s = f.w / 2, door: Light = { c: 0, half: 1.25, sill: 0.2, spring: 3, rise: 2.1 }, great: Light = { c: 0, half: 1.55, sill: 7.7, spring: 10.6, rise: 2.2 };
    const side: Light = { c: 0, half: 0.85, sill: 14.6, spring: 18, rise: 1.3 }, bells = [-1.32, 1.32].map((c): Light => ({ c, half: 0.78, sill: 26, spring: 31.4, rise: 1.5 }));
    const holes = [...(i === 2 ? [door, great] : [side]), ...bells], from = i ? -2 : CROSS - 1;
    face(m.card, f, oblong(-s, from, s, 35), holes.filter((o) => i || o.sill > CROSS).map((o) => ogive(o)), 0, col.stone);
    if (i === 2) {
      doorway(f, door, true);
      pane(f, great, 4, 9.4); hood(m, f, great, col.trim, 0.2);
      // A steep gable over the window ends in a finial.
      ribbon(m.card, f, [[-1.9, 11.6], [-0.5, 13.3], [0, 15], [0.5, 13.3], [1.9, 11.6]], 0.11, 0.1, col.trim);
      pinnacle(m, at(f, 0, 0, 0.1).slice(0, 2) as Pt, base + 14.6, 0.14, 1.5, TURN, col.trim);
      quatrefoils(f, 6.2, 7.2, s - B);
      panels(f, 16.4, 17.4, s - B, 8);
    } else if (i) { tracery(m, f, side, 2, glass, 16.4); hood(m, f, side, col.trim); panels(f, 11.2, 13.2, s - B, 6); }
    panels(f, 20.1, 21, s - B, 10);
    panels(f, 24.5, 25.4, s - B, 10);
    for (const o of bells) { tracery(m, f, o, 2, { trim: col.trim, pane: col.louvre }, 28.8, true); hood(m, f, o, col.trim); }
    courses(m.fine, f, -s, s, Math.max(from, 1.4), 34, holes);
    // Clock in a square frame. The south one looks over the roof.
    const z = 22.75, r = 1.32;
    block(m.card, f, oblong(-1.62, z - 1.62, 1.62, z + 1.62), 0, 0.1, col.trim);
    outline(m.ink, f, oblong(-1.62, z - 1.62, 1.62, z + 1.62), 0.105);
    face(m.card, f, disc(0, z, r + 0.12, 28), [], 0.115, col.black);
    face(m.card, f, disc(0, z, r, 28), [], 0.13, col.dial);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, t = k % 3 ? 0.035 : 0.055, e = (x: number, y: number): P2 => [x * Math.cos(a) - y * Math.sin(a), z + x * Math.sin(a) + y * Math.cos(a)]; face(m.card, f, [e(r * 0.72, -t), e(r * 0.93, -t), e(r * 0.93, t), e(r * 0.72, t)], [], 0.145, col.black); }
    outline(m.fine, f, disc(0, z, r * 0.66, 24), 0.145);
    clocks.push(clockHands(f, z, 0.17, r * 0.95));
    // Pairs of buttresses at the corners, thinner in each stage, with small pinnacles on the ledges.
    for (const sg of [-1, 1]) {
      const c = sg * (s - B / 2);
      if (i) buttress(m, f, c, B / 2, [[1.15, 13.4], [0.7, 24.6], [0.4, 33.2]], col.stone);
      else buttress(m, { ...f, z: base + 16 }, c, B / 2, [[0.7, 8.6], [0.4, 17.2]], col.stone);
      if (i) pinnacle(m, at(f, c, 0, 0.93).slice(0, 2) as Pt, base + 13.2, 0.2, 2.6, TURN, col.trim);
      pinnacle(m, at(f, c, 0, 0.55).slice(0, 2) as Pt, base + 24.4, 0.17, 2.3, TURN, col.trim);
      pinnacle(m, at(f, c, 0, 0.25).slice(0, 2) as Pt, base + 33, 0.16, 2.4, TURN, col.trim);
      if (i) panels({ ...f, o: at(f, c, 0, 0.7).slice(0, 2) as Pt }, 16, 23, B / 2 - 0.25, 2);
    }
    if (i === 2) { plinth(f, 0.9, -s, -1.45); plinth(f, 0.9, 1.45, s); } else if (i) plinth(f);
  });
  for (const z of [13.9, 19.6, 24]) band([[0, z], [0.18, z + 0.12], [0.18, z + 0.3], [0, z + 0.42]], [1, 2]);
  band([[0, 34.2], [0.5, 34.6], [0.5, 34.95], [-0.3, 35.05]], [1, 2]);
  m.card.cap([grow(ring, -0.2)], base + 34.98, col.lead);
  // The crown: thin uprights under a rail that steps up and down.
  const top = grow(ring, 0.18);
  top.forEach((a, i) => {
    const f = wall(a, top[(i + 1) % 4], base), n = 16, step = (f.w - 1.2) / n, high = (k: number) => [2, 3, 4, 7, 8, 11, 12, 13].includes(k);
    for (let k = 0; k <= n; k++) { const s = -f.w / 2 + 0.6 + k * step; block(m.card, f, oblong(s - 0.075, 35, s + 0.075, high(k) || high(k - 1) ? 37.3 : 36.5), -0.2, 0, col.trim, true); }
    for (let k = 0; k < n; k++) {
      const s = -f.w / 2 + 0.6 + k * step, z = high(k) ? 37.3 : 36.5;
      block(m.card, f, oblong(s, z, s + step, z + 0.2), -0.26, 0.05, col.trim, true);
      ribbon(m.card, f, [[s + step, z - 0.45], [s + step / 2, z - 0.05], [s, z - 0.45]], 0.05, -0.02, col.trim);
      m.ink.line(at(f, s, z + 0.2, 0.055), at(f, s + step, z + 0.2, 0.055));
    }
    block(m.card, f, oblong(-f.w / 2, 35, f.w / 2, 35.25), -0.24, 0.04, col.trim, true);
    pinnacle(m, a, base + 34.9, 0.5, 7.5, TURN, col.trim, 5);
    pinnacle(m, at(f, 0, 0, -0.08).slice(0, 2) as Pt, base + 34.9, 0.26, 5.2, TURN, col.trim, 4);
    for (const s of [-f.w / 2 + 1.15, f.w / 2 - 1.15]) pinnacle(m, at(f, s, 0, 0.1).slice(0, 2) as Pt, base + 34.9, 0.2, 4, TURN, col.trim, 3);
  });
  return clocks;
}

/** Tall sunk panels side by side, each with a pointed head. */
function panels(f: Frame, z0: number, z1: number, half: number, n: number) {
  const step = (2 * half) / n, T = 0.045;
  for (const z of [z0, z1]) ribbon(m.card, f, [[-half, z], [half, z]], T, 0.03, col.trim);
  for (let i = 0; i <= n; i++) ribbon(m.card, f, [[-half + i * step, z0], [-half + i * step, z1]], T, 0.036, col.trim);
  for (let i = 0; i < n; i++) { const s = -half + (i + 0.5) * step, h = step * 0.5; m.ink.line(at(f, s - h, z1 - h * 1.3, 0.04), at(f, s, z1 - 0.05, 0.04)); m.ink.line(at(f, s + h, z1 - h * 1.3, 0.04), at(f, s, z1 - 0.05, 0.04)); }
}
function quatrefoils(f: Frame, z0: number, z1: number, half: number) {
  const r = (z1 - z0) / 2, n = Math.floor(half / r), step = half / n;
  for (const z of [z0, z1]) ribbon(m.card, f, [[-half, z], [half, z]], 0.06, 0.03, col.trim);
  for (let i = 0; i < n; i++) { const s = -half + (2 * i + 1) * step; for (const [x, y] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) outline(m.ink, f, disc(s + x * r, (z0 + z1) / 2 + y * r, r * 0.4, 8), 0.02); }
}

/** A low stone wall along a line. It leaves out the places where a path goes through. */
function fence(city: City, height: Height, line: Pt[], tall: number, posts = true) {
  const path = new Path(line), n = Math.ceil(path.length / 1.6), T = 0.2;
  const open = Array.from({ length: n }, (_, i) => city.streets.some((s) => distance(path.at(((i + 0.5) / n) * path.length), s.line) < s.w / 2 + 0.7));
  for (let i = 0; i < n; i++) {
    if (open[i]) continue;
    const s0 = (i / n) * path.length, s1 = ((i + 1) / n) * path.length;
    for (const f of [path.wall(s0, s1, 0, T), wall(path.at(s1, -T), path.at(s0, -T), 0)]) {
      const g = { ...f, z: height(...f.o) }, s = f.w / 2;
      block(m.card, g, oblong(-s, -0.8, s, tall), -0.05, 0, col.wall);
      block(m.card, g, oblong(-s - 0.02, tall, s + 0.02, tall + 0.14), -T * 1.02, 0.07, col.trim);
      m.ink.line(at(g, -s, tall + 0.14, 0.075), at(g, s, tall + 0.14, 0.075));
      m.fine.line(at(g, -s, tall * 0.5, 0.01), at(g, s, tall * 0.5, 0.01));
    }
    // A pier on each side of a gap.
    if (posts) for (const [by, s] of [[i ? open[i - 1] : false, s0], [i < n - 1 ? open[i + 1] : false, s1]] as const) if (by) pier(path.at(s), height, 2.1, Math.atan2(path.at(s1)[1] - path.at(s0)[1], path.at(s1)[0] - path.at(s0)[0]));
  }
}
function pier(at: Pt, height: Height, tall: number, turn: number) {
  turned(m.card, at, height(...at), [[0.62, -0.8], [0.62, tall], [0.78, tall + 0.08], [0.78, tall + 0.24], [0.5, tall + 0.34], [0.26, tall + 0.6], [0.01, tall + 0.66]], col.trim, 4, m.ink, [1, 2, 3], true, turn + Math.PI / 4);
}

function yard(city: City, height: Height) {
  // The wall on Kirkgate, with steps up to the tower door.
  fence(city, height, [[366, -226.2], [354, -224.6], [345, -224.4], [302.7, -222.8]], 0.8);
  // The cross of the Leeds Rifles, by Lutyens, 1921.
  const c: Pt = [353.2, -227.8], z = height(...c);
  turned(m.card, c, z, [[1.9, -0.5], [1.9, 0.25], [1.5, 0.26], [1.5, 0.5], [1.05, 0.51], [1.05, 0.8], [0.62, 0.95], [0.62, 1.7], [0.42, 1.85], [0.24, 2], [0.17, 6]], col.trim, 8, m.ink, [1, 3, 5, 7], false);
  const f = wall([c[0] - 0.8 * U[0], c[1] - 0.8 * U[1]], [c[0] + 0.8 * U[0], c[1] + 0.8 * U[1]], z);
  block(m.card, f, [[-0.75, 4.85], [0.75, 4.85], [0.75, 5.2], [-0.75, 5.2]], -0.13, 0.13, col.trim, true);
}

/** Penny Pocket Park: the stones on both slopes of the railway bank, and a wall round the lawn. */
function graves(city: City, height: Height) {
  const seed = (i: number, j: number, k: number) => { const v = Math.sin(i * 12.99 + j * 78.23 + k * 37.7) * 43758.5; return v - Math.floor(v); };
  for (const [from, to, rows] of [[-20.5, -7.5, 6], [11.5, 22.5, 5]]) for (let j = 0; j < rows; j++) for (let i = 0; i < 62; i++) {
    if (seed(i, j, from) < 0.16) continue;
    const s = 412.8 + i * 1.12 + (j % 2) * 0.5, d = from + ((to - from) * (j + 0.5)) / rows, c = rail(s, d), e = rail(s + 1, d), t = Math.atan2(e[1] - c[1], e[0] - c[0]) + (seed(i, j, 2) - 0.5) * 0.12;
    if (s > 481 || city.trees.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 1.1)) continue;
    const half = 0.38 + seed(i, j, 3) * 0.12, long = 0.78 + seed(i, j, 4) * 0.2, tint = seed(i, j, 5) < 0.35 ? col.moss : col.grave;
    const r = [[-half, -long], [half, -long], [half, long], [-half, long]].map(([x, y]): Pt => [c[0] + x * Math.cos(t) - y * Math.sin(t), c[1] + x * Math.sin(t) + y * Math.cos(t)]), up = (q: Pt, k: number) => [...q, height(...q) + k];
    const k = 0.13 + ((i + 3 * j) % 5) * 0.011; // no two that touch are level
    m.card.tri(up(r[0], k), up(r[1], k), up(r[2], k), tint); m.card.tri(up(r[0], k), up(r[2], k), up(r[3], k), tint);
    r.forEach((a, x) => { const b = r[(x + 1) % 4]; m.card.tri(up(a, -0.2), up(b, -0.2), up(b, k), tint); m.card.tri(up(a, -0.2), up(b, k), up(a, k), tint); m.fine.line(up(a, k), up(b, k)); });
    for (let x = 1; x < 5; x++) { const g = (e: number): Pt => { const y = long * (0.8 - x * 0.28), h = e * half * 0.7; return [c[0] + h * Math.cos(t) - y * Math.sin(t), c[1] + h * Math.sin(t) + y * Math.cos(t)]; }; m.fine.line(up(g(-1), k + 0.01), up(g(1), k + 0.01)); }
  }
  fence(city, height, [[365.9, -162], [365.4, -189.2], [366.2, -206.4], [372, -208.3]].reverse() as Pt[], 0.7);
  fence(city, height, [[447.2, -200.9], [440.1, -207.4], [433, -213.2], [378.5, -208.2]], 0.7);
}
