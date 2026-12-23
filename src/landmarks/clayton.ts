// Clayton Hotel (Bewley's Hotel until 2019), City Walk, opened in 2005: three wings of rooms round a low brasserie, on precast concrete.
// The outline comes from the map, the height of each part from the lidar. Photographs of the engineers (bjbconsult.co.uk) show the fronts: sandstone frames round
// strips of slate, a plain sandstone wing in the middle, a storey of pale metal at the top, slate towers at both ends with a strip of glass, a glass tower for the
// lifts with a small roof on its top, and a curved brasserie behind a raised terrace.
// Guessed: the walls at the back, the exact number of windows, the plants on the terrace, and the name on the tower, which the photographs show with its old words.
import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { box, courses, sheets, take, type Wall } from "./classical.ts";
import { balustrade, flight } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, face, grow, oblong, outline, turned, wall, words } from "./kit.ts";
import { deck, finish, flat, grid, parts, slab } from "./modern.ts";

const c = (s: string) => new Color(s);
const col = {
  stone: c("#dcc497"), slate: c("#85888b"), metal: c("#d3d5d3"), pane: c("#75868f"), glass: c("#7c929d"), dark: c("#55595c"), roof: c("#c9c5b9"), steel: c("#8f9493"),
  floor: c("#cfc6b2"), hedge: c("#8c9c70"), pot: c("#6e6a63"), name: c("#f1ede2"),
};
/** The terrace, the first floor of rooms, and the tops of the wings, of the middle and of the towers. */
const TERRACE = 4.05, ROOMS = 7.6, WINGS = 27.7, MIDDLE = 30.4, TOWERS = 30.9, LIFTS = 34.2;

const SOUTH: Pt[] = [[-382.04, -1006.04], [-387.11, -1029.51], [-377.7, -1031.7], [-377.35, -1030.11], [-368.5, -1032.87], [-362.47, -1008.68]];
const CENTRE: Pt[] = [[-382.04, -1006.04], [-362.47, -1008.68], [-356.95, -1004.76], [-354.9, -995.73], [-352.41, -996.29], [-351.46, -992.08], [-347.86, -992.89], [-346.28, -985.93], [-344.59, -986.31], [-343.9, -983.24], [-341.69, -965.71], [-350.42, -963.7], [-351.58, -971.06], [-353.92, -969.36], [-379.9, -996.14]];
const NORTH: Pt[] = [[-343.9, -983.24], [-320.01, -988.66], [-318.32, -981.47], [-320.26, -981.13], [-319.54, -979.14], [-317.28, -979.87], [-315.38, -971.75], [-341.69, -965.71]];
const LIFT: Pt[] = [[-362.47, -1008.68], [-358.08, -1009.75], [-355.33, -1009.14], [-354.46, -1005.32], [-356.95, -1004.76]];
/** The brasserie. Only its first ten edges are outside; the others are behind the hotel. */
const FOOD: Pt[] = [[-351.34, -1008.26], [-351.9, -1011.83], [-351.32, -1015.99], [-349.69, -1021.45], [-341.61, -1015.21], [-336.83, -1009.32], [-331.85, -1003.68], [-327.58, -997.49], [-325.65, -993.08], [-329.16, -989.81], [-328.4, -986], [-344, -982.5], [-356, -996], [-355.6, -1008]];
const STAGE: Pt[] = [[-367.15, -1027.4], [-359.5, -1026.8], [-349.9, -1021.5], [-351.32, -1015.99], [-351.9, -1011.83], [-351.34, -1008.26], [-355.33, -1009.14], [-358.08, -1009.75], [-362.47, -1008.68]];

type Look = "frame" | "plain" | "strip";
let m = sheets();

export function clayton(city: City, height: Height, font: Font): Landmark {
  m = sheets();
  const solids: Poly[] = [[SOUTH], [CENTRE], [NORTH], [LIFT]], floors: Floor[] = [], rails: Cut[] = [];
  take(city, 203560468);
  const low = (f: Wall) => Math.min(...[-0.5, 0, 0.5].map((k) => height(...(at(f, f.w * k, 0).slice(0, 2) as Pt)))) - 1.2;
  const wing = (ring: Pt[], top: number, look: (i: number) => Look | undefined, over: Record<number, number> = {}) => {
    ring.forEach((a, i) => { const l = look(i), f = wall(a, ring[(i + 1) % ring.length], 0); if (l) front(f, over[i] ?? low(f), top, l, ring === SOUTH && i === 4 ? 4.5 : 0, ring === NORTH && i === 0 ? 4 : 0); });
    deck(m, ring, top, { roof: col.roof, edge: col.metal }, 0.5, 0.3);
  };
  const long = (ring: Pt[], i: number, look: Look): Look => { const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; return Math.hypot(b[0] - a[0], b[1] - a[1]) > 3.9 ? look : "strip"; };
  wing(SOUTH, WINGS, (i) => (i === 5 ? undefined : long(SOUTH, i, i === 0 || i === 4 ? "frame" : "plain")));
  wing(CENTRE, MIDDLE, (i) => (i === 1 ? undefined : long(CENTRE, i, "plain")), { 0: WINGS, 9: WINGS });
  wing(NORTH, WINGS, (i) => (i === 7 ? "frame" : long(NORTH, i, i === 0 ? "frame" : "plain")));
  // The top of the wings and of the middle meet here.
  tower([[-368.5, -1032.87], [-367.35, -1028.2], [-376.2, -1025.5], [-377.35, -1030.11]], low, 0, 3, font);
  tower([[-323.9, -987.78], [-320.01, -988.66], [-318.32, -981.47], [-322.2, -980.6]], low, 1, 0);
  lifts();
  brasserie(low, solids);
  terrace(height, floors, rails, solids);
  return finish(m, [{ at: [-355, -1012], reach: 75 }], { solids, floors, rails });
}

/** One wall: a stone or slate storey at the ground, storeys of rooms, and pale metal at the top. `left` and `right` are how much of it a tower hides. */
function front(f: Wall, from: number, top: number, look: Look, left = 0, right = 0) {
  const w = f.w / 2, n = Math.round((top - 0.4 - ROOMS) / 2.84), high = (top - 0.4 - ROOMS) / n, attic = top - 0.4 - high, row = (k: number) => ROOMS + k * high;
  outline(m.ink, f, oblong(-w, from, w, top), 0.004);
  if (look === "strip") {
    face(m.card, f, oblong(-w, from, w, top), [], 0, from > ROOMS ? col.metal : f.w > 1.2 ? col.glass : col.metal);
    if (from < ROOMS && f.w > 1.2) grid(m, f, -w, TERRACE, w, top, f.w > 2 ? 3 : 2, Math.round((top - TERRACE) / 1.42), 0.006);
    return;
  }
  if (from > ROOMS) return face(m.card, f, oblong(-w, from, w, top), [], 0, col.metal);
  const ground = look === "frame" ? col.slate : col.stone, body = look === "frame" ? col.slate : col.stone, foot = look === "frame" ? row(1) : ROOMS;
  face(m.card, f, oblong(-w, from, w, ROOMS), [], 0, ground);
  if (look === "frame") face(m.card, f, oblong(-w, ROOMS, w, foot), [], 0, col.metal);
  face(m.card, f, oblong(-w, foot, w, attic), [], 0, body);
  face(m.card, f, oblong(-w, attic, w, top), [], 0, col.metal);
  for (const z of [ROOMS, foot, attic]) m.ink.line(at(f, -w, z, 0.004), at(f, w, z, 0.004));
  courses(m.fine, f, -w, w, look === "frame" ? foot : 2.2, attic, 0.72, [], 1.5);
  // Shade over the top storey, and a rail for the people who clean the roof.
  const b = -w + left, e = w - right;
  box(m.card, f, b + 0.1, top - 0.32, e - 0.1, top - 0.22, 0, 0.75, col.steel);
  const pier = 1.5, edge = look === "frame" ? 1.7 : 0.8, bays = Math.max(1, Math.round((e - b - edge * 2) / 3.5)), at0 = parts(b + edge, e - edge, bays);
  if (look === "frame") {
    for (const [s0, s1, z0, z1] of [[b, b + pier, foot, attic], [e - pier, e, foot, attic], [b + pier, e - pier, foot, foot + 0.5], [b + pier, e - pier, attic - 0.55, attic]]) box(m.card, f, s0, z0, s1, z1, 0, 0.32, col.stone);
    outline(m.ink, f, oblong(b, foot, e, attic), 0.325); outline(m.ink, f, oblong(b + pier, foot + 0.5, e - pier, attic - 0.55), 0.325);
    for (const s of at0) { const r = oblong(s - 0.68, foot + 0.5, s + 0.68, attic - 0.55); face(m.card, f, r, [], 0.012, col.stone); outline(m.fine, f, r, 0.016); }
  }
  for (let k = 0; k < n; k++) for (const s of at0) {
    // In a frame, the windows stand clear of its beams.
    const z = row(k) + (look === "frame" && k > 0 && k < n - 1 ? 0.72 : 0.8);
    flat(m, f, s, z, look === "frame" ? 1.2 : 1.15, 1.5, col.dark, 0.022);
    flat(m, f, s, z + 0.07, (look === "frame" ? 1.2 : 1.15) - 0.14, 1.36, col.pane, 0.03);
    m.fine.line(at(f, s + 0.12, z + 0.07, 0.036), at(f, s + 0.12, z + 1.43, 0.036));
  }
}

/** A slate tower at the end of a wing, with a strip of glass on the wall `lit`. The name goes on the wall `named`. */
function tower(at0: Pt[], low: (f: Wall) => number, lit: number, named: number, font?: Font) {
  const ring = grow(at0, 0.28);
  ring.forEach((a, i) => {
    const f = wall(a, ring[(i + 1) % 4], 0), w = f.w / 2, z = low(f);
    face(m.card, f, oblong(-w, z, w, TOWERS), [], 0, col.slate); outline(m.ink, f, oblong(-w, z, w, TOWERS), 0.004);
    courses(m.fine, f, -w, w, 2.2, TOWERS, 0.72, [], 1.5);
    if (i === lit) { const r = oblong(-0.6, TERRACE + 0.3, 0.6, TOWERS - 0.7); face(m.card, f, r, [], 0.02, col.glass); outline(m.ink, f, r, 0.025); grid(m, f, -0.6, TERRACE + 0.3, 0.6, TOWERS - 0.7, 1, 18, 0.026); }
    if (font && i === named) [..."CLAYTON HOTEL"].forEach((l, k) => { if (l !== " ") words(m.card, f, font, l, 1.05, 0, TOWERS - 3.2 - k * 1.45, 0.02, col.name); });
  });
  deck(m, ring, TOWERS, { roof: col.roof, edge: col.slate }, 0.5, 0.3);
}

/** The glass tower of the lifts, with its small roof. */
function lifts() {
  LIFT.forEach((a, i) => {
    const f = wall(a, LIFT[(i + 1) % LIFT.length], 0), w = f.w / 2, from = i === 4 ? MIDDLE - 0.6 : 2;
    face(m.card, f, oblong(-w, from, w, LIFTS), [], 0, col.glass); outline(m.ink, f, oblong(-w, from, w, LIFTS), 0.004);
    if (i === 4) return;
    for (const s of [-w, w]) box(m.card, f, s - 0.09, from, s + 0.09, LIFTS, -0.05, 0.09, col.dark);
    for (let z = TERRACE + 3.1; z < LIFTS; z += 2.84) { box(m.card, f, -w + 0.09, z - 0.28, w - 0.09, z, 0, 0.06, col.dark); m.fine.line(at(f, -w, z + 1.1, 0.006), at(f, w, z + 1.1, 0.006)); }
    m.fine.line(at(f, 0, TERRACE, 0.006), at(f, 0, LIFTS, 0.006));
    if (i < 1) { const r = oblong(-1, TERRACE, 1, TERRACE + 2.3); face(m.card, f, r, [], 0.03, col.dark); outline(m.ink, f, r, 0.035); m.ink.line(at(f, 0, TERRACE, 0.035), at(f, 0, TERRACE + 2.3, 0.035)); }
  });
  slab(m, grow(LIFT, 0.55), LIFTS, LIFTS + 0.55, { top: col.roof, edge: col.steel });
  slab(m, grow(LIFT, 0.95), LIFTS + 0.55, LIFTS + 0.8, { top: col.roof, edge: col.steel });
}

/** The brasserie: a stone wall that follows the bend of the road, a band of windows on it, and a thin roof that overhangs. */
function brasserie(low: (f: Wall) => number, solids: Poly[]) {
  const TOP = 7.75;
  for (let i = 0; i < 10; i++) {
    const f = wall(FOOD[i], FOOD[i + 1], 0), w = f.w / 2, z = low(f), sill = i < 3 ? TERRACE + 0.25 : i % 3 === 1 ? 4.4 : 6;
    face(m.card, f, oblong(-w, z, w, sill), [], 0, col.stone); face(m.card, f, oblong(-w, sill, w, TOP), [], 0, col.glass);
    outline(m.ink, f, oblong(-w, sill, w, TOP), 0.004); m.ink.line(at(f, -w, z, 0.004), at(f, -w, sill, 0.004));
    courses(m.fine, f, -w, w, 1.6, sill, 0.6, [], 1.3);
    grid(m, f, -w, sill, w, TOP, Math.max(1, Math.round(f.w / 1.6)), 1, 0.006);
  }
  slab(m, grow(FOOD, 0.8), TOP, TOP + 0.3, { top: col.roof, edge: col.steel });
  solids.push([FOOD]);
}

/** The terrace in front of the doors, with steps from the pavement, a glass rail and plants in pots. */
function terrace(height: Height, floors: Floor[], rails: Cut[], solids: Poly[]) {
  m.card.cap([STAGE], TERRACE, col.floor);
  floors.push({ poly: [STAGE], z: TERRACE });
  const [a, b] = [STAGE[0], STAGE[1]], f = wall(a, b, TERRACE), mid = -0.6, half = 1.7, p = (s: number, d: number) => at(f, s, 0, d).slice(0, 2) as Pt;
  for (let i = 0; i < 2; i++) {
    const g = wall(STAGE[i], STAGE[i + 1], TERRACE), w = g.w / 2, down = Math.min(height(...STAGE[i]), height(...STAGE[i + 1])) - 1 - TERRACE;
    face(m.card, g, oblong(-w, down, w, 0), [], 0, col.stone); outline(m.ink, g, oblong(-w, down, w, 0), 0.004); courses(m.fine, g, -w, w, -1.8, 0, 0.6, [], 1.3);
    for (const [s0, s1] of i ? [[-w, w]] : [[-w, mid - half], [mid + half, w]]) { balustrade(m, g, s0, s1); rails.push([at(g, s0, 0, -0.07).slice(0, 2) as Pt, at(g, s1, 0, -0.07).slice(0, 2) as Pt, TERRACE]); }
  }
  const foot = p(mid, 3.6), z0 = height(...foot);
  floors.push(flight(m, rails, { a: foot, b: p(mid, 0.02), w: half * 2, z0, z1: TERRACE, foot: z0 - 1, colors: { tread: col.floor, side: col.stone } }));
  for (const [x, y] of [[-364.6, -1014], [-365.6, -1018], [-366.3, -1022], [-354, -1011.6], [-353.6, -1016.4], [-352.4, -1020.2]] as Pt[]) {
    turned(m.card, [x, y], TERRACE, [[0.42, 0], [0.5, 0.7], [0.02, 0.7]], col.pot, 8, m.ink, [1]);
    turned(m.card, [x, y], TERRACE + 0.7, [[0.3, 0], [0.55, 0.5], [0.4, 1.3], [0.02, 1.9]], col.hedge, 7);
    solids.push([[[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]]]);
  }
}
