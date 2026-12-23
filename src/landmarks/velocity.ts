// Velocity, City Walk, about 2004: blocks of flats round a car park, part of the City Walk development on the site of a council depot.
// The outlines and the walkways come from the map, the height of each part from the lidar. Photographs (flatslds.co.uk) show red and buff brick
// under a white top floor and a thin roof that overhangs, a strip of glass up each stair, curved balconies up the walls and large ones round the corners.
// The front doors are one floor up. A walkway leads to each from the curved path, over the parked cars.
// Guessed: which walls are buff, how the windows are spaced, the trees and the cars. "South" is taken from the numbering: the map has 4, 5 and 6.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { courses, sheets, take } from "./classical.ts";
import { bar, flight } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, grow, oblong, outline, type P2, turned, wall, words } from "./kit.ts";
import { car, setts } from "./street.ts";

const c = (s: string) => new Color(s);
const col = {
  red: c("#bd7c66"), buff: c("#d4b78c"), white: c("#eeebe2"), roof: c("#6f706d"), lid: c("#cfcabd"), frame: c("#5f6463"), pane: c("#8b9a9d"), glass: c("#7f949c"), steel: c("#8f9493"), slab: c("#b9b6ac"), deck: c("#b99f7c"),
  dark: c("#57534d"), stone: c("#d3c8b2"), hedge: c("#8c9c70"), door: c("#6d7f86"),
};
const CARS = ["#8e979b", "#46484a", "#d9d5ca", "#8a5a50", "#5d7284", "#a9a294"].map(c);

/** The floor of the front doors, and the height of a storey. */
const DOORS = 5, STOREY = 2.88;
/** One piece of a block. `over` lists the edges that stand on the roof of another piece, with its height; `skip` those inside. */
type Part = { ring: Pt[]; top: number; brick: Color; corners: number[]; over?: Record<number, number>; skip?: number[] };
const EAST: Part = { ring: [[-443.36, -900.42], [-436.56, -905.68], [-435.36, -904.12], [-427.31, -910.34], [-405.13, -881.7], [-411.44, -876.83], [-410.73, -875.93], [-419.27, -869.34]], top: 28.8, brick: col.red, corners: [0, 3, 4, 7] };
const WEST: Part = { ring: [[-453.9, -919.75], [-447.98, -936.67], [-445.97, -935.97], [-430.4, -929.89], [-432.18, -925.19], [-435.58, -916.15], [-433.39, -913.22], [-443.42, -905.74]], top: 26, brick: col.red, corners: [0, 6, 7], over: { 2: 23.4 } };
const WEST_WING: Part = { ring: [[-445.97, -935.97], [-437.42, -960.41], [-417.45, -964.2], [-416.2, -957.63], [-419.23, -957.05], [-418.24, -951.9], [-422.43, -951.1], [-430.4, -929.89]], top: 23.1, brick: col.buff, corners: [1, 2], skip: [7] };
const SOUTH: Part = { ring: [[-411.3, -946.95], [-412.68, -957.86], [-407.6, -958.5], [-408.57, -966.14], [-389.93, -968.48], [-387.51, -949.26], [-394.26, -948.41]], top: 29, brick: col.red, corners: [3, 4, 5], over: { 6: 20.5 } };
const SOUTH_WING: Part = { ring: [[-411.3, -946.95], [-394.26, -948.41], [-393.57, -942.9], [-410.52, -940.77]], top: 20.2, brick: col.buff, corners: [2, 3], skip: [0] };

/** The stairs: the middle of the glass on the wall, its direction (the wall on the left), its width, how far it stands out, and the name over the door. */
const STAIRS: { a: Pt; b: Pt; out: number; top: number; name: string }[] = [
  { a: [-418.3, -898.7], b: [-415.1, -894.6], out: 0.5, top: 31.8, name: "velocity east" },
  { a: [-430.4, -929.89], b: [-432.18, -925.19], out: 1.95, top: 29, name: "velocity west" },
  { a: [-388.9, -949.09], b: [-393.9, -948.46], out: 0.5, top: 31.8, name: "velocity south" },
];
/** From the path to the doors: the foot of the steps, their head, and the door. */
const WALKS: [Pt, Pt, Pt][] = [
  [[-398.6, -907.8], [-403.2, -905.95], [-416.3, -896.95]],
  [[-396.6, -917.1], [-401.4, -918.75], [-429.2, -927.3]],
  [[-388.5, -925.9], [-389.1, -930.6], [-391.35, -948.3]],
];

let m = sheets();

export function velocity(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  const solids: Poly[] = [], floors: Floor[] = [], rails: Cut[] = [];
  take(city, 203560469, 203560470, 203560471);
  city.bridges = city.bridges.filter((b) => !b.line.some(([x, y]) => WALKS.some(([, , d]) => Math.hypot(x - d[0], y - d[1]) < 2.5)));
  for (const p of [EAST, WEST, WEST_WING, SOUTH, SOUTH_WING]) { part(p); solids.push([p.ring]); }
  for (const s of STAIRS) stair(s, roman);
  for (const w of WALKS) walkway(w, height, floors, rails);
  grounds(city, height, solids, rails);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spot = new Vector3(-405, 6, 922);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids, floors, rails,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(spot) * Math.tan((camera.fov * Math.PI) / 360) < 90; },
  };
}

/** Walls, windows, balconies and roof of one piece. */
function part({ ring, top, brick, corners, over = {}, skip = [] }: Part) {
  const n = ring.length, floorsUp = Math.round((top - 0.4 - DOORS) / STOREY), high = (top - 0.4 - DOORS) / floorsUp, WHITE = top - 0.4 - high;
  ring.forEach((a, i) => {
    if (skip.includes(i)) return;
    const b = ring[(i + 1) % n], f = wall(a, b, 0), w = f.w / 2, from = over[i] ?? 0.4;
    face(m.card, f, oblong(-w, from, w, Math.max(from, WHITE)), [], 0, brick);
    face(m.card, f, oblong(-w, Math.max(from, WHITE), w, top), [], 0, col.white);
    outline(m.ink, f, oblong(-w, from, w, top), 0.004); m.ink.line(at(f, -w, WHITE, 0.004), at(f, w, WHITE, 0.004));
    if (from < 1) {
      courses(m.fine, f, -w, w, 2.4, WHITE, 0.32, [], 0.9);
      block(m.card, f, oblong(-w, DOORS - 0.35, w, DOORS - 0.12), 0, 0.05, col.stone);
      // The car park behind louvres.
      for (let s = -w + 1.2, k = Math.floor((f.w - 1.2) / 3.4), step = (f.w - 1.2) / Math.max(1, k); s < w - 1.4 && k; s += step) { const g = oblong(s, 2.7, s + step - 1.2, 4.2); face(m.card, f, g, [], 0.012, col.dark); outline(m.ink, f, g, 0.016); for (let z = 2.9; z < 4.2; z += 0.2) m.fine.line(at(f, s, z, 0.016), at(f, s + step - 1.2, z, 0.016)); }
    }
    // Two windows, then a balcony, and so on. Near a large balcony there is only its glass door.
    const s0 = -w + (corners.includes(i) ? 3.1 : 0.7), s1 = w - (corners.includes((i + 1) % n) ? 3.1 : 0.7), bays = Math.floor((s1 - s0) / 2.6), step = (s1 - s0) / Math.max(1, bays);
    const taken = (s: number) => STAIRS.some((t) => { const [x, y] = at(f, s, 0), h = wall(t.a, t.b, 0); return Math.hypot(x - h.o[0], y - h.o[1]) < h.w / 2 + 1.3; });
    for (let k = 0; k < floorsUp; k++) {
      const z = DOORS + k * high;
      if (z < from) continue;
      for (let j = 0; j < bays; j++) {
        const s = s0 + (j + 0.5) * step;
        if (taken(s)) continue;
        if (bays > 2 && j % 3 === 1) juliet(f, s, z, k > 0 || from < 1); else light(f, oblong(s - 0.55, z + 1.05, s + 0.55, z + 2.15), 1);
      }
      for (const [at0, on] of [[-w + 1.45, corners.includes(i)], [w - 1.45, corners.includes((i + 1) % n)]] as const) if (on && f.w > 4) light(f, oblong(at0 - 1, z + 0.06, at0 + 1, z + 2.25), 2);
    }
  });
  for (const k of corners) for (let i = 1; i < floorsUp; i++) wrap(ring[(k + n - 1) % n], ring[k], ring[(k + 1) % n], DOORS + i * high);
  const lid = grow(ring, 0.75), back = [...lid];
  m.card.cap([lid], top + 0.28, col.lid); m.card.cap([back], top, col.roof, true);
  lid.forEach((a, i) => { const f = wall(a, lid[(i + 1) % n], 0); face(m.card, f, oblong(-f.w / 2, top, f.w / 2, top + 0.28), [], 0, col.roof); m.ink.line([...a, top + 0.283], [...lid[(i + 1) % n], top + 0.283]); });
}

/** Glass in a dark frame, with `n` panes side by side. */
function light(f: Frame, r: P2[], n: number) {
  const [[a, lo], , [b, hi]] = r;
  block(m.card, f, r, 0, 0.035, col.frame);
  for (let i = 0; i < n; i++) { const w = (b - a) / n; face(m.card, f, oblong(a + i * w + 0.06, lo + 0.06, a + (i + 1) * w - 0.06, hi - 0.06), [], 0.04, col.pane); }
  outline(m.ink, f, r, 0.042);
}

/** A glass door with a small bowed balcony. */
function juliet(f: Frame, s: number, z: number, balcony: boolean) {
  light(f, oblong(s - 0.65, z + 0.06, s + 0.65, z + 2.15), 2);
  if (!balcony) return;
  const N = 6, arc = (k: number): [number, number] => { const a = (k / N) * Math.PI; return [s - 1.05 * Math.cos(a), 0.12 + 0.62 * Math.sin(a)]; }, on = (k: number, up: number) => { const [x, d] = arc(k); return at(f, x, z + up, d); };
  for (let k = 0; k < N; k++) {
    m.card.tri(on(k, -0.1), on(k + 1, -0.1), on(k + 1, 0.04), col.slab); m.card.tri(on(k, -0.1), on(k + 1, 0.04), on(k, 0.04), col.slab);
    m.card.tri(at(f, s, z + 0.04, 0.03), on(k, 0.04), on(k + 1, 0.04), col.slab); m.card.tri(at(f, s, z - 0.1, 0.03), on(k + 1, -0.1), on(k, -0.1), col.slab);
    bar(m.card, on(k, 1.05), on(k + 1, 1.05), 0.03, col.steel); m.ink.line(on(k, 0.04), on(k + 1, 0.04));
    for (const e of [0, 1 / 3, 2 / 3]) { const [p, q] = [on(k, 0.04), on(k + 1, 0.04)], x = p.map((v, i) => v + (q[i] - v) * e); m.fine.line(x, [x[0], x[1], x[2] + 1]); }
  }
}

/** A large balcony round a corner. */
function wrap(p: Pt, q: Pt, r: Pt, z: number) {
  const a = wall(p, q, 0), b = wall(q, r, 0), D = 1.4, [l1, l2] = [a, b].map((f) => Math.min(2.9, f.w - 0.3)), add = (x: Pt, ...v: [Pt, number][]): Pt => v.reduce((s, [d, k]): Pt => [s[0] + d[0] * k, s[1] + d[1] * k], x);
  const k = 1 + a.n[0] * b.n[0] + a.n[1] * b.n[1], edge = [add(q, [a.t, -l1]), add(q, [a.t, -l1], [a.n, D]), add(q, [a.n, D / k], [b.n, D / k]), add(q, [b.t, l2], [b.n, D]), add(q, [b.t, l2])], slab = [...edge.slice(1), edge[4], q, edge[0]].filter((x, i, s) => s.indexOf(x) === i);
  m.card.cap([slab], z + 0.03, col.slab); m.card.cap([slab], z - 0.17, col.slab, true);
  for (let i = 1; i < edge.length; i++) {
    const f = wall(edge[i - 1], edge[i], 0), w = f.w / 2;
    face(m.card, f, oblong(-w, z - 0.17, w, z + 0.03), [], 0, col.slab); m.ink.line(at(f, -w, z + 0.03, 0.003), at(f, w, z + 0.03, 0.003));
    bar(m.card, at(f, -w, z + 1.1, -0.04), at(f, w, z + 1.1, -0.04), 0.035, col.steel); bar(m.card, at(f, w, z + 0.03, -0.04), at(f, w, z + 1.1, -0.04), 0.03, col.steel);
    for (let s = -w + 0.18; s < w; s += 0.18) m.fine.line(at(f, s, z + 0.03, -0.04), at(f, s, z + 1.08, -0.04));
  }
}

/** The stair: glass from the walkway to above the roof, between two thin piers of buff brick, with the way in at its foot. */
function stair({ a, b, out, top, name }: (typeof STAIRS)[number], font: Font) {
  const e = wall(a, b, 0), f = { ...e, o: at(e, 0, 0, out).slice(0, 2) as Pt }, w = f.w / 2, deep = out + 1.2;
  block(m.card, f, oblong(-w, 0.4, w, top), -deep, 0, col.buff, true);
  block(m.card, f, oblong(-w - 0.35, top, w + 0.35, top + 0.25), -deep - 0.35, 0.35, col.roof, true);
  outline(m.ink, f, oblong(-w, 0.4, w, top), 0.004); outline(m.ink, f, oblong(-w - 0.35, top, w + 0.35, top + 0.25), 0.355);
  for (const [s0, s1] of [[-w + 0.35, -0.3], [0.05, w - 0.35]]) {
    face(m.card, f, oblong(s0, DOORS + 2.7, s1, top - 0.5), [], 0.012, col.glass); outline(m.ink, f, oblong(s0, DOORS + 2.7, s1, top - 0.5), 0.016);
    for (let z = DOORS + 2.7 + STOREY / 2; z < top - 0.6; z += STOREY / 2) m.ink.line(at(f, s0, z, 0.016), at(f, s1, z, 0.016));
    m.fine.line(at(f, (s0 + s1) / 2, DOORS + 2.7, 0.016), at(f, (s0 + s1) / 2, top - 0.5, 0.016));
  }
  block(m.card, f, oblong(-1.05, DOORS, 1.05, DOORS + 2.2), 0, 0.04, col.frame);
  for (const s of [-0.5, 0.5]) { face(m.card, f, oblong(s - 0.42, DOORS + 0.1, s + 0.42, DOORS + 2.1), [], 0.045, col.door); outline(m.ink, f, oblong(s - 0.42, DOORS + 0.1, s + 0.42, DOORS + 2.1), 0.05); }
  words(m.card, f, font, name, 0.24, 0, DOORS + 2.38, 0.014, col.dark);
}

/** Steps from the path, then a deck on posts to the door. */
function walkway([foot, head, door]: [Pt, Pt, Pt], height: Height, floors: Floor[], rails: Cut[]) {
  const z0 = height(...foot), W = 1.1, f = wall(head, door, 0), p = (s: number, o: number): Pt => at(f, s, 0, o).slice(0, 2) as Pt, n = f.w / 2, deck: Pt[] = [p(-n, W), p(n, W), p(n, -W), p(-n, -W)];
  floors.push(flight(m, rails, { a: foot, b: head, w: W * 2, z0, z1: DOORS, foot: Math.min(z0, height(...head)) - 0.6, floor: Math.min(z0, height(...head)), bare: true, colors: { tread: col.deck, side: col.stone } }));
  m.card.cap([deck], DOORS, col.deck); m.card.cap([deck], DOORS - 0.3, col.dark, true);
  floors.push({ poly: [deck], z: DOORS, apart: true });
  deck.forEach((a, i) => { const g = wall(a, deck[(i + 1) % 4], 0); face(m.card, g, oblong(-g.w / 2, DOORS - 0.3, g.w / 2, DOORS), [], 0, col.steel); m.ink.line([...a, DOORS + 0.003], [...deck[(i + 1) % 4], DOORS + 0.003]); });
  for (let s = -n + 0.4; s < n; s += 0.4) m.fine.line([...p(s, W), DOORS + 0.006], [...p(s, -W), DOORS + 0.006]);
  for (const o of [W - 0.04, -W + 0.04]) {
    rails.push([p(-n, o), p(n - 0.6, o), DOORS]);
    for (const h of [0.55, 1.1]) bar(m.card, [...p(-n, o), DOORS + h], [...p(n - 0.5, o), DOORS + h], h > 1 ? 0.035 : 0.02, col.steel);
    for (let s = -n; s < n - 0.4; s += 1.5) bar(m.card, [...p(s, o), DOORS], [...p(s, o), DOORS + 1.1], 0.025, col.steel);
    for (let s = -n + 0.15; s < n - 0.5; s += 0.15) m.fine.line([...p(s, o), DOORS], [...p(s, o), DOORS + 1.08]);
    // The rail of the steps.
    const g = wall(foot, head, 0), q = (s: number, up: number) => [...(at(g, s, 0, o).slice(0, 2) as Pt), z0 + ((DOORS - z0) * (s + g.w / 2)) / g.w + up];
    bar(m.card, q(-g.w / 2, 1), q(g.w / 2, 1.1), 0.035, col.steel); for (let s = -g.w / 2; s < g.w / 2; s += 1.1) bar(m.card, q(s, 0), q(s, 1), 0.025, col.steel);
    rails.push([at(g, -g.w / 2, 0, o).slice(0, 2) as Pt, at(g, g.w / 2, 0, o).slice(0, 2) as Pt, z0]);
  }
  for (let s = -n + 2.5; s < n - 1; s += 4.5) for (const o of [W - 0.25, -W + 0.25]) { const [x, y] = p(s, o); bar(m.card, [x, y, height(x, y) - 0.2], [x, y, DOORS - 0.3], 0.09, col.steel); }
}

/** The lawn inside the curved path, hedges, trees, cars, and the setts of the road. */
function grounds(city: City, height: Height, solids: Poly[], rails: Cut[]) {
  const lawn: Pt[] = [[-381.5, -903.5], [-375.5, -914], [-371.5, -923.8], [-378.4, -926.7], [-386.4, -925], [-392, -920.3], [-395.4, -914.3], [-396.7, -907.8], [-394.6, -899.8], [-391.4, -893.9]];
  city.greens.push([[...lawn].reverse()].map((r) => (area(r) > 0 ? r : [...r].reverse())), [[[-384.5, -944], [-366, -937], [-364.3, -945], [-366.5, -954], [-372, -963], [-385, -966]]].map((r) => (area(r as Pt[]) > 0 ? (r as Pt[]) : ([...r].reverse() as Pt[]))));
  for (const p of [[-377, -915.8], [-376.2, -921.4], [-381, -909.2], [-385.2, -902.6], [-389, -897.2], [-372.5, -941.5], [-369.5, -948], [-372.8, -955], [-378.5, -961], [-381, -947]] as Pt[]) city.trees.push(p);
  // A hedge between the path and the car park, with gaps for the steps.
  const path: Pt[] = [[-385.6, -928.9], [-391.2, -927], [-395.4, -923.2], [-399.6, -915.2], [-400.6, -911.4], [-400.6, -903.6], [-397.2, -895.6], [-393, -889.2]];
  for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0.4; s < l; s += 0.95) { const p: Pt = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]; if (WALKS.some(([f, h]) => near(p, f, h) < 1.9)) continue; turned(m.card, p, height(...p) - 0.1, [[0.5, 0], [0.62, 0.4], [0.5, 0.95], [0.03, 1.15]], col.hedge, 6); solids.push([[[p[0] - 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] + 0.4], [p[0] - 0.4, p[1] + 0.4]]]); } }
  // Cars on both sides of the drive.
  const A: Pt = [-418, -907], B: Pt = [-409.4, -932], l = Math.hypot(B[0] - A[0], B[1] - A[1]), t: Pt = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], out: Pt = [t[1], -t[0]];
  for (let s = 1, k = 0; s < l; s += 2.6, k++) for (const sg of [-1, 1]) {
    const p: Pt = [A[0] + t[0] * s + out[0] * sg * 5.2, A[1] + t[1] * s + out[1] * sg * 5.2];
    if ((k * 7 + sg) % 4 === 1 || height(...p) > 2.5 || [EAST, WEST, WEST_WING].some((b) => b.ring.some((q, i) => near(p, q, b.ring[(i + 1) % b.ring.length]) < 3))) continue;
    // Only at the height of the ground: a walkway goes over some of them.
    const r = car(m, p, [out[0] * sg, out[1] * sg], height, CARS[(k * 5 + sg + 6) % 6]);
    r.forEach((q, i) => rails.push([q, r[(i + 1) % 4], height(...p)]));
  }
  const road = city.streets.find((s) => s.name === "City Walk" && s.kind === "unclassified");
  if (road) setts(m, road.line, road.w / 2 - 0.2, height, 0.6);
}

const area = (r: Pt[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const near = (p: Pt, a: Pt, b: Pt) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); };
