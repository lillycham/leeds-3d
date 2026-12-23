// Quarry House, by BDP, 1993: the offices of two ministries at the top of Quarry Hill, at the end of the axis of The Headrow and Eastgate.
// The plan and the heights come from the map and the lidar. "20 Years Ago: Quarry House" in New Steel Construction (from Steel Construction,
// April 1992) gives the parts: a formal, symmetrical design with a grand arch as the way in on the west, a granite plinth, brick with York stone,
// a slate mansard roof, curves in every part, and two gardens with atria inside. The fronts follow the air photograph 20442_010 of
// Historic England: five tall windows on each side of the arch, stone piers with round fronts, a small round porch, bowed ends, and a
// taller range behind with large square openings under its roof. The drum on the east, the ring on its mast and the stone loop follow a
// photograph on Blipfoto (2181126525020014494).
// The building is not open to the public, so the doors in the arch are shut.
// Guessed: the number of small windows, the width of the openings, the height of the mast, and the beds in the gardens.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Pt } from "../city/types.ts";
import { box, flags, line, sheets, type Sheets, take, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, drum, face, grow, oblong, outline, type P2, run, sides, skin, turned, wall } from "./kit.ts";
import { axes, deck, deep, finish, flat, parts, shell } from "./modern.ts";

const col = {
  brick: new Color("#cc9884"), dark: new Color("#b98672"), stone: new Color("#e0cda4"), granite: new Color("#bba79b"), slate: new Color("#9a9a97"), metal: new Color("#bdc3c1"), roof: new Color("#d3ccbc"),
  pane: new Color("#7c8b8b"), black: new Color("#59646a"), frame: new Color("#d9cba9"), glass: new Color("#9fb9b0"), steel: new Color("#c2c4bf"), york: new Color("#ebdfc4"), band: new Color("#d8c8a6"), lawn: new Color("#d3d8b0"), hedge: new Color("#aebb8a"), water: new Color("#a9c0c0"), pink: new Color("#d8b3a2"),
};
const small = { pane: col.pane, frame: col.frame };
/** The middle of the arch, and the way in as the first axis. */
const p = axes([648.5, 98.4], -6.93), G = 13.2, FOOT = 6;
/** Storeys of the west range, the eaves and the ridge of its roof, and the same for the tall range behind. */
const EAVES = 37.2, RIDGE = 41.4, HIGH = 48.4, TOP = 53.4;
const PARTS = [452270497, 452270502, 452270503, 452272541, 452272543, 452272544, 452272546, 452274444, 452477099, 452493550, 860006316, 860006317, 860006318, 860006319];

let m: Sheets = sheets();
/** A wall between two places on the plan. */
const w = (u0: number, v0: number, u1: number, v1: number): Wall => wall(p(u0, v0), p(u1, v1), 0);
const rect = (u0: number, v0: number, u1: number, v1: number) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)];
/** The same place on the other side of the axis. */
const mirror = ([x, y]: Pt): Pt => { const o = p(0, 0), a = p(1, 0), u: Pt = [a[0] - o[0], a[1] - o[1]], k = (x - o[0]) * u[0] + (y - o[1]) * u[1]; return [2 * (o[0] + u[0] * k) - x, 2 * (o[1] + u[1] * k) - y]; };
/** A string course right along a wall. */
const string = (f: Wall, z: number, h = 0.35, d = 0.12, c = col.stone) => run(m.card, f, -f.w / 2, f.w / 2, [[0, z], [d, z + 0.04], [d, z + h], [0, z + h + 0.04]], c, m.ink);

export function quarryHouse(city: City, height: Height): Landmark {
  take(city, ...PARTS);
  m = sheets();
  for (const e of [-1, 1]) { front(e); corner(e); end(e); court(e); }
  arch(); spine(); tall(); drums(); low(); loop();
  forecourt(height);
  return finish(m, [{ at: p(0, 0), reach: 120 }, { at: p(90, 0), reach: 80 }], { solids: [-1, 1].flatMap((e) => [rect(-0.9, 13.9, 11.9, 54.4), rect(-3, 54, 5, 60.6), rect(-3.2, 8.9, 9.8, 13.9), rect(4.6, 55, 11.9, 73.4), rect(11.5, 9, 58.5, 73), rect(53, 0, 66.8, 61), rect(66, 0, 85, 37.8), rect(6.5, 0, 53.5, 9.6)].map((r) => [e > 0 ? r : r.map((q) => mirror(q)).reverse()]).concat([[bow(e, 14)]])) });
}

/** Rows of windows in a brick wall, on a granite base, with stone lines. */
function office(f: Wall, z1: number, rows: [z: number, h: number, wide: number][], pitch = 3.4, from = FOOT, inset = 1.2, cheap = false) {
  const h = f.w / 2, n = Math.max(1, Math.round((f.w - 2 * inset) / pitch)), xs = parts(-h + inset, h - inset, n), base = 16.6;
  for (const [a, b, c] of [[from, base, col.granite], [Math.max(from, base), z1, col.brick]] as const) {
    if (b <= a) continue;
    const holes = cheap ? [] : rows.filter(([z]) => z > a && z < b).flatMap(([z, t, wide]) => xs.map((s) => deep(m, f, s, z, wide, t, small, wide > 2 ? 2 : 1, t > 2 ? 2 : 1, 0.2)));
    face(m.card, f, oblong(-h, a, h, b), holes, 0, c);
  }
  if (cheap) for (const [z, t, wide] of rows) for (const s of xs) flat(m, f, s, z, wide, t, col.pane);
  if (from < base) string(f, base - 0.15, 0.3, 0.1);
  m.ink.line(at(f, -h, z1), at(f, h, z1));
}

/** Two slopes of slate up to a flat top, over a plan that is mostly long and thin. Each side can be drawn or left out. */
function mansard(poly: Pt[], z0: number, z1: number, back: number) {
  const eaves = grow(poly, 0.45), top = grow(poly, -back);
  skin(m.card, [{ pts: poly, z: z0 - 0.3 }, { pts: eaves, z: z0 }, { pts: eaves, z: z0 + 0.35 }], col.stone, m.ink, [1, 2]);
  skin(m.card, [{ pts: eaves, z: z0 + 0.35 }, { pts: top, z: z1 - 0.5 }, { pts: top, z: z1 }], col.slate, m.ink, [2]);
  m.card.cap([top], z1, col.roof);
  poly.forEach((_, i) => m.ink.line([...eaves[i], z0 + 0.35], [...top[i], z1 - 0.5]));
}

/** The long wall on each side of the arch, with five tall windows. */
function front(e: number) {
  const f = e > 0 ? w(-0.9, 54, -0.9, 14) : w(-0.9, -14, -0.9, -54), h = f.w / 2, xs = parts(-h + 0.6, h - 0.6, 5), pitch = (f.w - 1.2) / 5;
  const base = xs.flatMap((s) => [-1.7, 1.7].map((o) => deep(m, f, s + o, 14.6, 1.5, 1.5, small, 1, 1, 0.2)));
  face(m.card, f, oblong(-h, FOOT, h, 17.2), base, 0, col.granite);
  string(f, 17.1, 0.45, 0.2);
  const holes: P2[][] = [];
  for (const s of xs) {
    holes.push(deep(m, f, s, 19, 4.9, 10.4, { pane: col.black, frame: col.frame }, 1, 1, 0.55));
    // Stone bars, thick and thin.
    for (const x of [-1.22, 0, 1.22]) box(m.card, f, s + x - 0.09, 19, s + x + 0.09, 29.4, -0.55, -0.3, col.frame);
    for (const z of [21, 23.1, 25.2, 27.3]) box(m.card, f, s - 2.45, z - 0.1, s + 2.45, z + 0.1, -0.55, -0.34, col.frame);
    box(m.card, f, s - 2.7, 18.7, s + 2.7, 19, 0, 0.16, col.stone);
    for (const o of [-1.75, 0, 1.75]) holes.push(deep(m, f, s + o, 31.6, 1.15, 2.1, small, 1, 1, 0.2));
  }
  face(m.card, f, oblong(-h, 17.2, h, EAVES), holes, 0, col.brick);
  // Brick piers between the windows.
  for (let i = 1; i < 5; i++) { const s = -h + 0.6 + i * pitch; box(m.card, f, s - 0.75, 17.6, s + 0.75, 30.4, 0, 0.3, col.dark); for (const x of [-0.75, 0.75]) line(m.ink, f, s + x, 17.6, s + x, 30.4, 0.305); }
  string(f, 30.4, 0.45, 0.32); string(f, 34.6, 0.3);
  // The side to the garden, and the roof.
  const back = e > 0 ? w(11.7, 9.6, 11.7, 44.5) : w(11.7, -44.5, 11.7, -9.6);
  office(back, EAVES, [[14.4, 1.5, 1.6], [18.5, 1.7, 1.6], [22.6, 1.7, 1.6], [26.7, 1.7, 1.6], [30.8, 1.7, 1.6]], 3.4, FOOT, 1.2, true);
  mansard(e > 0 ? rect(-0.9, 13, 11.7, 55) : rect(-0.9, -55, 11.7, -13), EAVES, RIDGE, 3);
}

/** The square towers that end the west front. */
function corner(e: number) {
  const a = rect(-3, e > 0 ? 54 : -60.6, 5, e > 0 ? 60.6 : -54), b = rect(4.6, e > 0 ? 55 : -73.4, 11.9, e > 0 ? 73.4 : -55);
  for (const r of [a, b]) {
    shell(m, r, FOOT, 43.2, col.brick, (f) => {
      const holes = [18.6, 22.8, 27, 31.2, 35.4, 39.6].flatMap((z) => (f.w > 10 ? parts(-f.w / 2 + 1, f.w / 2 - 1, 4) : [0]).map((s) => deep(m, f, s, z, 1.3, 1.5, small, 1, 1, 0.2)));
      return holes;
    });
    skin(m.card, [{ pts: grow(r, 0.12), z: FOOT }, { pts: grow(r, 0.12), z: 16.6 }, { pts: r, z: 16.8 }], col.granite, m.ink, [1]);
    // A curved sheet of metal over the top.
    const [q0, , , q3] = r, f = wall(q3, q0, 0), h = f.w / 2 + 0.4, deepness = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) + 0.4;
    const n = 6, prof = Array.from({ length: n + 1 }, (_, i): P2 => { const s = -h + (2 * h * i) / n; return [s, 43.2 + 1.2 * (1 - (s / h) ** 2)]; }), shape: P2[] = [...prof].reverse().concat([[-h, 43], [h, 43]]);
    face(m.card, f, shape, [], 0.4, col.metal); face(m.card, f, shape, [], -deepness, col.metal, true); sides(m.card, f, shape, -deepness, 0.4, col.metal);
    outline(m.ink, f, shape, 0.405);
  }
}

/** An arc that rises eight metres from its chord, anticlockwise. */
function bow(e: number, n: number) {
  const c0 = 11.4, c1 = 58.6, mid = (c0 + c1) / 2, half = (c1 - c0) / 2, rise = 8, R = (half * half + rise * rise) / (2 * rise), full = Math.asin(half / R);
  const arc = Array.from({ length: n + 1 }, (_, i): Pt => { const t = -full + (2 * full * i) / n; return p(mid + R * Math.sin(t), e * (72.8 + rise - R + R * Math.cos(t))); });
  return e > 0 ? arc.reverse() : arc;
}

/** The range across each end, and the bow that stands out from it. */
function end(e: number) {
  const r = e > 0 ? rect(11.5, 60.6, 58.5, 72.8) : rect(11.5, -72.8, 58.5, -60.6), rows: [number, number, number][] = [[33, 1.9, 1.6]];
  const out = e > 0 ? w(58.5, 72.8, 11.5, 72.8) : w(11.5, -72.8, 58.5, -72.8), into = e > 0 ? w(11.5, 60.6, 53.5, 60.6) : w(53.5, -60.6, 11.5, -60.6), east = e > 0 ? w(58.5, 60.6, 58.5, 72.8) : w(58.5, -72.8, 58.5, -60.6);
  office(out, EAVES, rows, 3.4, 30.4); office(into, EAVES, rows, 3.4, 30.4); office(east, EAVES, [[14.4, 1.5, 1.4], [18.6, 1.7, 1.4], [22.8, 1.7, 1.4], [27, 1.7, 1.4], ...rows]);
  mansard(r, EAVES, RIDGE, 3);
  // The bow.
  const n = 14, way = bow(e, n);
  for (let i = 0; i < n; i++) {
    const f = wall(way[i], way[i + 1], 0), h = f.w / 2, bay = i > 2 && i < n - 3;
    face(m.card, f, oblong(-h, FOOT, h, 16.6), i % 2 ? [deep(m, f, 0, 14.2, 1.6, 1.5, small)] : [], 0, col.granite);
    const holes = bay ? [deep(m, f, 0, 18.4, 2.7, 6.6, { pane: col.black, frame: col.frame }, 3, 4, 0.45)] : [deep(m, f, 0, 18.6, 1.4, 1.7, small), deep(m, f, 0, 22.8, 1.4, 1.7, small)];
    holes.push(deep(m, f, 0, 27, 2.2, 1.6, small, 2));
    face(m.card, f, oblong(-h, 16.6, h, 31.3), holes, 0, col.brick);
    string(f, 16.5, 0.3, 0.12); string(f, 25.8, 0.35, 0.14); string(f, 30.8, 0.5, 0.3);
    // A low wall round the terrace on top.
    face(m.card, f, oblong(-h, 30.6, h, 31.35), [], -0.3, col.stone, true);
    m.ink.line(at(f, -h, 31.34, 0.3), at(f, h, 31.34, 0.3));
  }
  m.card.cap([way], 30.7, col.roof);
}

/** The gardens inside, each with a glass vault over an atrium on its far side. */
function court(e: number) {
  const near = e * 44.5, far = e * 60.6, f = e > 0 ? w(11.7, near, 53.5, near) : w(53.5, near, 11.7, near), h = f.w / 2, half = 9.95;
  const g = { ...f, o: at(f, 0, 0).slice(0, 2) as Pt };
  for (const s of [-1, 1]) {
    const mid = (s * (h + half)) / 2, wide = h - half;
    const holes = [14.4, 18.5, 22.6, 26.7].flatMap((z) => parts(mid - wide / 2 + 0.7, mid + wide / 2 - 0.7, 3).map((x) => { flat(m, g, x, z, 1.6, 1.7, col.pane); return [] as P2[]; })).filter((r) => r.length);
    face(m.card, g, oblong(mid - wide / 2, FOOT, mid + wide / 2, 31.4), holes, 0, col.brick);
  }
  // The glass front of the atrium, and its vault.
  const n = 10, vault = (r: number) => Array.from({ length: n + 1 }, (_, i): P2 => { const s = half - (2 * half * i) / n; return [s, 31.4 + r * (1 - (s / half) ** 2)]; }), shape: P2[] = [[-half, FOOT], [half, FOOT], ...vault(5.2)], long = Math.abs(far - near);
  face(m.card, g, shape, [], -0.4, col.glass); sides(m.card, g, shape, -0.4, 0, col.stone, true);
  for (let k = 0; k <= 8; k++) { const s = -half + (2 * half * k) / 8; line(m.ink, g, s, G, s, 31.4 + 5.2 * (1 - (s / half) ** 2), -0.39); }
  for (let z = 17; z < 34; z += 3.4) line(m.ink, g, -half, z, half, z, -0.39);
  const top = vault(5.2);
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(g, ...top[i], -0.4), at(g, ...top[i + 1], -0.4), at(g, ...top[i + 1], -long), at(g, ...top[i], -long)]; m.card.tri(a, d, c, col.glass); m.card.tri(a, c, b, col.glass); m.ink.line(a, b); m.ink.line(a, d); }
  for (let k = 1; k < 5; k++) outline(m.fine, g, top, (-long * k) / 5, false);
  const side = (u0: number, u1: number) => { const r = e > 0 ? rect(u0, near, u1, far) : rect(u0, far, u1, near); m.card.cap([r], 31.3, col.roof); };
  side(11.7, 22.6); side(42.6, 53.5);
  m.ink.line(at(g, -h, 31.4), at(g, -half, 31.4)); m.ink.line(at(g, half, 31.4), at(g, h, 31.4));
  // The garden: a lawn, hedges and a round pool.
  const [v0, v1] = e > 0 ? [10.4, 44] : [-44, -10.4], mid = (v0 + v1) / 2;
  m.card.cap([rect(13, v0, 52.5, v1)], 14.35, col.york);
  for (const [a, b] of [[15, 29], [36, 50]]) for (const [c, d] of [[v0 + 2.5, mid - 3], [mid + 3, v1 - 2.5]]) { m.card.cap([rect(a, c, b, d)], 14.42, col.lawn); const r = rect(a + 0.8, c + 0.8, b - 0.8, c + 1.8); skin(m.card, [{ pts: r, z: 14.42 }, { pts: r, z: 15.2 }], col.hedge); m.card.cap([r], 15.2, col.hedge); }
  turned(m.card, p(32.5, mid), 14.35, [[3.2, 0], [3.2, 0.5], [2.8, 0.5], [2.8, 0.35]], col.stone, 16, m.ink, [1, 2]); drum(m.card, p(32.5, mid), 14.6, 14.72, 2.82, 2.82, col.water, 16);
}

/** The way in: a dark glass wall far back under a curved roof, between two piers of York stone, with a round porch at its foot. */
function arch() {
  for (const e of [-1, 1]) {
    // The pier is a slab with a half-round nose to the west.
    const n = 8, c = e * 11.4, r = 2.5, nose = Array.from({ length: n + 1 }, (_, i): Pt => { const t = Math.PI / 2 + (Math.PI * i) / n; return p(-0.9 + r * Math.cos(t), c + r * Math.sin(t)); });
    const poly = [...nose, p(9.8, c - r), p(9.8, c + r)];
    skin(m.card, [{ pts: poly, z: FOOT }, { pts: poly, z: 44.4 }], col.stone, m.ink, [1]);
    m.card.cap([poly], 44.4, col.roof);
    for (const i of [0, n, n + 1, n + 2]) m.ink.line([...poly[i], FOOT], [...poly[i], 44.4]);
    for (let z = 15; z < 44; z += 1.45) for (let i = 0; i < poly.length; i++) if (i !== n + 1) m.fine.line([...poly[i], z], [...poly[(i + 1) % poly.length], z]);
    for (const z of [18.2, 40.8]) skin(m.card, [{ pts: poly, z }, { pts: grow(poly, 0.18), z: z + 0.1 }, { pts: grow(poly, 0.18), z: z + 0.6 }, { pts: poly, z: z + 0.7 }], col.stone, m.ink, [1, 2]);
  }
  // The glass, with a grid of steel.
  const f = w(6.5, 8.9, 6.5, -8.9), h = f.w / 2;
  face(m.card, f, oblong(-h, FOOT, h, 47), [], 0, col.black);
  for (let k = 0; k <= 8; k++) { const s = -h + (2 * h * k) / 8; box(m.card, f, s - 0.08, G, s + 0.08, 46.6, 0, k % 2 ? 0.12 : 0.3, col.pane); }
  for (let z = 17.4; z < 46; z += 4.1) { box(m.card, f, -h, z - 0.12, h, z + 0.12, 0, 0.18, col.pane); line(m.fine, f, -h, z + 2, h, z + 2, 0.01); }
  // The roof: a curved sheet over the gap and both piers.
  const g = w(-2.4, 14.6, -2.4, -14.6), half = 14.6, long = 13, n = 12, prof = (up: number) => Array.from({ length: n + 1 }, (_, i): P2 => { const s = half - (2 * half * i) / n; return [s, 44.3 + up + 3.6 * (1 - (s / half) ** 2)]; });
  const shape: P2[] = [...prof(0.5), ...prof(0).reverse()];
  face(m.card, g, shape, [], 0, col.metal); face(m.card, g, shape, [], -long, col.metal, true); sides(m.card, g, shape, -long, 0, col.metal);
  outline(m.ink, g, shape, 0.005);
  const over = prof(0.5);
  for (let i = 1; i < n; i++) m.fine.line(at(g, over[i][0], over[i][1] + 0.01, 0), at(g, over[i][0], over[i][1] + 0.01, -long));
  // Close the gaps under the curve, front and back.
  for (const [d, b] of [[-2.2, false], [-long + 0.4, true]] as const) face(m.card, g, [[-half, 44], [half, 44], ...prof(0.1)], [], d, col.stone, b);

  // The porch: six square piers on a half circle carry a ring, with the doors behind.
  const R = 5.6, k = 8, ring = (r: number) => Array.from({ length: 2 * k + 1 }, (_, i): Pt => { const t = Math.PI / 2 + (Math.PI * i) / (2 * k); return p(0.8 + r * Math.cos(t), r * Math.sin(t)); });
  const outer = ring(R), inner = ring(R - 0.9), hoop = [...outer, ...inner.reverse()];
  for (const [z0, z1, c] of [[16.9, 18.6, col.brick], [18.6, 19.1, col.stone]] as const) { const q = z0 > 18 ? [...ring(R + 0.2), ...ring(R - 1.1).reverse()] : hoop; skin(m.card, [{ pts: q, z: z0 }, { pts: q, z: z1 }], c, m.ink, [0, 1]); m.card.cap([q], z1, col.stone); m.card.cap([q], z0, col.stone, true); }
  for (const i of [0, 3, 6, 10, 13, 16]) {
    const t = Math.PI / 2 + (Math.PI * i) / (2 * k), at0 = p(0.8 + (R - 0.45) * Math.cos(t), (R - 0.45) * Math.sin(t)), turn = t - (6.93 * Math.PI) / 180 + Math.PI / 4;
    turned(m.card, at0, G, [[0.62, -1], [0.62, 1], [0.6, 1], [0.6, 3.75]], col.pink, 4, m.ink, [1], true, turn);
  }
  // The doors stand in a low box in front of the glass.
  const door = w(4.6, 4.6, 4.6, -4.6), s = door.w / 2;
  face(m.card, door, oblong(-s, FOOT, s, 17), [0, 1, 2, 3].map((i) => deep(m, door, -3 + i * 2, G + 0.05, 1.8, 2.7, { pane: col.black, frame: col.steel }, 2, 1, 0.12)), 0, col.pink);
  for (const v of [-4.6, 4.6]) { const q = v > 0 ? w(6.5, v, 4.6, v) : w(4.6, v, 6.5, v); face(m.card, q, oblong(-q.w / 2, FOOT, q.w / 2, 17), [], 0, col.pink); }
  m.card.cap([rect(4.6, -4.6, 6.5, 4.6)], 17, col.stone);
}

/** The range that joins the arch to the tower, with a glass roof in folds. */
function spine() {
  for (const e of [-1, 1]) {
    const f = e > 0 ? w(53.6, 9.6, 11.7, 9.6) : w(11.7, -9.6, 53.6, -9.6), h = f.w / 2;
    office(f, 34, [[14.4, 1.5, 1.6], [18.5, 1.7, 1.6], [22.6, 1.7, 1.6], [26.7, 1.7, 1.6], [30.8, 1.7, 1.6]], 3.4, FOOT, 1.2, true);
    // Large square openings under the roof.
    face(m.card, f, oblong(-h, 34, h, 44.2), parts(-h + 1, h - 1, 7).map((s) => deep(m, f, s, 36.2, 3.6, 5, { pane: col.black, frame: col.brick }, 3, 3, 0.7)), 0, col.brick);
    string(f, 33.9, 0.4, 0.15); string(f, 43.6, 0.6, 0.3);
    face(m.card, f, oblong(-h, 43, h, 44.2), [], -0.5, col.brick, true);
  }
  m.card.cap([rect(9.5, -9.6, 53.6, 9.6)], 43.4, col.roof);
  const west = w(9.6, 9.6, 9.6, -9.6);
  face(m.card, west, oblong(-9.6, 40, 9.6, 43.4), [], 0, col.brick); face(m.card, west, oblong(-9.6, 43, 9.6, 44.2), [], -0.1, col.brick, true);
  for (let i = 0; i < 7; i++) {
    const a = 12.5 + i * 4.6, b = a + 4.3, mid = (a + b) / 2, V = 7.6, z0 = 43.6, z1 = 47.4, q = (u: number, v: number, z: number) => [...p(u, v), z];
    m.card.tri(q(a, V, z0), q(a, -V, z0), q(mid, -V, z1), col.glass); m.card.tri(q(a, V, z0), q(mid, -V, z1), q(mid, V, z1), col.glass);
    m.card.tri(q(b, -V, z0), q(b, V, z0), q(mid, V, z1), col.glass); m.card.tri(q(b, -V, z0), q(mid, V, z1), q(mid, -V, z1), col.glass);
    m.card.tri(q(a, -V, z0), q(b, -V, z0), q(mid, -V, z1), col.glass); m.card.tri(q(b, V, z0), q(a, V, z0), q(mid, V, z1), col.glass);
    m.ink.line(q(mid, -V, z1), q(mid, V, z1));
    for (const v of [-V, V]) { m.ink.line(q(a, v, z0), q(mid, v, z1)); m.ink.line(q(b, v, z0), q(mid, v, z1)); }
    for (let v = -V + 1.9; v < V; v += 1.9) { m.fine.line(q(a, v, z0 + 0.01), q(mid, v, z1 + 0.01)); m.fine.line(q(b, v, z0 + 0.01), q(mid, v, z1 + 0.01)); }
  }
}

/** The tall range behind, with a mansard roof and a tower at each end. */
function tall() {
  for (const e of [-1, 1]) {
    const rows: [number, number, number][] = [[14.4, 1.5, 1.5], [18.5, 1.7, 1.5], [22.6, 1.7, 1.5], [26.7, 1.7, 1.5], [30.8, 1.7, 1.5], [34.6, 1.7, 1.5]];
    const inner = e > 0 ? w(53.6, 54.4, 53.6, 9.6) : w(53.6, -9.6, 53.6, -54.4), outer = e > 0 ? w(65.5, 9.6, 65.5, 54.4) : w(65.5, -54.4, 65.5, -9.6);
    for (const f of [inner, outer]) {
      const h = f.w / 2;
      office(f, 38, f === inner ? rows : rows.slice(2), 3.4, FOOT, 1.2, true);
      face(m.card, f, oblong(-h, 38, h, HIGH), parts(-h + 1.5, h - 1.5, f === inner ? 6 : 5).map((s) => deep(m, f, s, 40.2, 5, 5.6, { pane: col.black, frame: col.brick }, 4, 4, 0.9)), 0, col.brick);
      string(f, 37.9, 0.45, 0.18); string(f, 46.6, 0.3);
    }
    mansard(e > 0 ? rect(53.6, 9.5, 65.5, 54.5) : rect(53.6, -54.5, 65.5, -9.5), HIGH, TOP, 2.6);
    const t = e > 0 ? rect(53.2, 54.4, 66.8, 61) : rect(53.2, -61, 66.8, -54.4);
    shell(m, t, FOOT, 54.4, col.brick, (f) => [18.6, 22.8, 27, 31.2, 35.4, 39.6, 44, 49].flatMap((z) => (f.w > 10 ? [-4, 0, 4] : [0]).map((s) => deep(m, f, s, z, 1.3, 1.5, small, 1, 1, 0.2))));
    skin(m.card, [{ pts: grow(t, 0.12), z: FOOT }, { pts: grow(t, 0.12), z: 16.6 }, { pts: t, z: 16.8 }], col.granite, m.ink, [1]);
    const f = e > 0 ? wall(t[0], t[1], 0) : wall(t[2], t[3], 0), h = f.w / 2 + 0.4, long = 7, n = 8, prof = Array.from({ length: n + 1 }, (_, i): P2 => { const s = h - (2 * h * i) / n; return [s, 54.5 + 2 * (1 - (s / h) ** 2)]; }), shape: P2[] = [...prof, [-h, 54.2], [h, 54.2]];
    face(m.card, f, shape, [], 0.4, col.metal); face(m.card, f, shape, [], -long, col.metal, true); sides(m.card, f, shape, -long, 0.4, col.metal); outline(m.ink, f, shape, 0.405);
  }
}

/** The tower over the crossing: a stone block, drums on both sides, a brick drum, and a ring on a mast. */
function drums() {
  const block = rect(53, -10.2, 66, 10.2);
  shell(m, block, 40, 58, col.stone, (f) => (f.w > 15 ? [-7.6, 7.6] : [-3.4, 0, 3.4]).flatMap((s) => [47, 51, 54.6].map((z) => deep(m, f, s, z, 1.2, 1.4, small, 1, 1, 0.2))));
  deck(m, block, 58, { roof: col.roof, edge: col.stone });
  // Below, between the two halves of the tall range, on the outside.
  const f = w(66, -10.2, 66, 10.2); face(m.card, f, oblong(-10.2, 23, 10.2, 40), [], 0, col.stone);
  const round = (u: number, v: number, r: number, t0: number, t1: number, n: number) => Array.from({ length: n + 1 }, (_, i): Pt => { const t = t0 + ((t1 - t0) * i) / n; return p(u + r * Math.cos(t), v + r * Math.sin(t)); });
  // The wide drum on the east, with a balcony on top.
  const big = round(63, 0, 9.8, -1.19, 1.19, 14), wide = round(63, 0, 10.15, -1.19, 1.19, 14);
  for (let i = 0; i < 14; i++) { const g = wall(big[i], big[i + 1], 0), h = g.w / 2; face(m.card, g, oblong(-h, 23, h, 44.6), i % 3 === 1 ? [27, 31.2, 35.4, 40.4].map((z) => deep(m, g, 0, z, 1.05, 1.4, small, 1, 1, 0.2)) : [], 0, col.stone); for (let z = 25; z < 44; z += 1.7) m.fine.line(at(g, -h, z, 0.004), at(g, h, z, 0.004)); }
  skin(m.card, [{ pts: big, z: 43.9 }, { pts: wide, z: 44.1 }, { pts: wide, z: 44.8 }], col.stone, m.ink, [1, 2], true);
  m.card.cap([wide], 44.8, col.roof);
  for (let i = 0; i < 14; i++) { const up = (q: Pt, z: number) => [...q, z]; bar(m.card, up(wide[i], 45.9), up(wide[i + 1], 45.9), 0.07, col.steel); bar(m.card, up(wide[i], 45.35), up(wide[i + 1], 45.35), 0.03, col.steel); if (i) bar(m.card, up(wide[i], 44.8), up(wide[i], 45.9), 0.05, col.steel); }
  // The narrow drum over it: tall openings, then small ones. A smaller nose looks to the west.
  for (const [u, r, t0, t1, n, z0] of [[65, 5, -Math.PI / 2, Math.PI / 2, 12, 44.8], [50.6, 2.4, Math.PI / 2, 1.5 * Math.PI, 8, 43.4]] as const) {
    const ring = round(u, 0, r, t0, t1, n), poly = n > 10 ? ring : [...ring, p(53.2, -2.4), p(53.2, 2.4)];
    for (let i = 0; i < ring.length - 1; i++) {
      const g = wall(ring[i], ring[i + 1], 0), h = g.w / 2;
      face(m.card, g, oblong(-h, z0, h, 59.4), n > 10 && i % 2 ? [deep(m, g, 0, z0 + 0.5, h * 1.5, 5.8, { pane: col.black, frame: col.stone }, 1, 2, 0.6), deep(m, g, 0, 54.6, h * 1.4, 2.2, { pane: col.black, frame: col.stone }, 1, 1, 0.5)] : [], 0, n > 10 ? col.stone : col.brick);
      for (const z of [52.2, 58.6]) string(g, z, 0.4, 0.14);
    }
    if (n < 10) for (const v of [-2.4, 2.4]) { const g = v < 0 ? w(50.6, v, 53.2, v) : w(53.2, v, 50.6, v); face(m.card, g, oblong(-g.w / 2, z0, g.w / 2, 59.4), [], 0, col.brick); }
    m.card.cap([poly], 59.4, col.roof);
    m.ink.line([...ring[0], z0], [...ring[0], 59.4]); m.ink.line([...ring.at(-1)!, z0], [...ring.at(-1)!, 59.4]);
  }
  const lift = rect(54.6, -5, 65, 5);
  shell(m, lift, 57, 61.6, col.brick); deck(m, lift, 61.6, { roof: col.roof, edge: col.stone });
  const c = p(60, 0);
  turned(m.card, c, 0, [[4.2, 60.6], [4.2, 64], [4.35, 64.1], [4.35, 64.6]], col.brick, 20, m.ink, [2, 3]);
  // The mast, with struts that spread to a ring.
  turned(m.card, c, 0, [[1.3, 64.5], [1.2, 66.5], [0.7, 66.8], [0.5, 70], [0.28, 72], [0.18, 76], [0.02, 79]], col.steel, 8, m.ink, [1]);
  const hoop = (r: number, z: number, t: number) => { for (let i = 0; i < 20; i++) { const q = (k: number) => [c[0] + r * Math.cos((k / 20) * 2 * Math.PI), c[1] + r * Math.sin((k / 20) * 2 * Math.PI), z]; bar(m.card, q(i), q(i + 1), t, col.steel); m.ink.line(q(i).map((x, k) => x + (k === 2 ? t : 0)), q(i + 1).map((x, k) => x + (k === 2 ? t : 0))); } };
  hoop(1.9, 67.4, 0.14); hoop(4, 73.2, 0.22);
  for (let i = 0; i < 5; i++) { const t = (i / 5) * 2 * Math.PI + 0.3, q = (r: number, z: number) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), z]; bar(m.card, q(0.9, 66), q(4, 73.2), 0.13, col.steel); bar(m.card, q(0.3, 71.4), q(4, 73.2), 0.07, col.steel); }
}

/** The low range on the east: the pool, the hall and the kitchens. */
function low() {
  for (const e of [-1, 1]) {
    const r = e > 0 ? rect(65.5, 4.6, 85, 37.8) : rect(65.5, -38.3, 85, -4.6);
    shell(m, r, FOOT, 23.6, (i) => (i === 3 ? undefined : col.brick), (f) => {
      const n = Math.round(f.w / 4.2);
      string(f, 16.5, 0.3, 0.1); string(f, 22.7, 0.4, 0.2);
      return parts(-f.w / 2 + 0.8, f.w / 2 - 0.8, n).map((s) => deep(m, f, s, 18, 2.6, 3.4, small, 3, 3, 0.35));
    });
    skin(m.card, [{ pts: grow(r, 0.1), z: FOOT }, { pts: grow(r, 0.1), z: 16.5 }], col.granite);
    deck(m, r, 23.6, { roof: col.roof, edge: col.stone });
    for (let i = 0; i < 3; i++) { const v = e * (12 + i * 8), q = rect(71, v - 1.4, 79, v + 1.4), t = grow(q, -0.6); skin(m.card, [{ pts: q, z: 22.9 }, { pts: q, z: 23.8 }, { pts: t, z: 24.6 }], col.metal, m.ink, [1, 2]); m.card.cap([t], 24.6, col.glass); }
  }
  // The east door, between the halves.
  const f = w(83, -4.6, 83, 4.6);
  face(m.card, f, oblong(-4.6, FOOT, 4.6, 27.4), [-2.2, 0, 2.2].map((s) => deep(m, f, s, G, 1.9, 2.8, { pane: col.black, frame: col.stone }, 2, 1, 0.3)).concat([deep(m, f, 0, 18, 6, 6, { pane: col.black, frame: col.stone }, 4, 4, 0.4)]), 0, col.stone);
  for (const v of [-4.6, 4.6]) { const g = v > 0 ? w(83, v, 70, v) : w(70, v, 83, v); face(m.card, g, oblong(-g.w / 2, 22, g.w / 2, 27.4), [], 0, col.stone); m.ink.line(at(g, -g.w / 2, 27.4), at(g, g.w / 2, 27.4)); }
  m.card.cap([rect(70, -4.6, 83, 4.6)], 27.4, col.roof);
}

/** The loop over the east door: two hoops of stone in the air, on piers. */
function loop() {
  const path = (r: number) => { const a: Pt[] = [p(83, -r)]; for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + (Math.PI * i) / 12; a.push(p(89 + r * Math.cos(t), r * Math.sin(t))); } a.push(p(83, r)); return a; };
  for (const [z0, z1, r, t, c] of [[20.6, 22.6, 4.4, 0.9, col.stone], [26.2, 27.6, 4.4, 0.7, col.stone]] as const) { const q = [...path(r), ...path(r - t).reverse()]; skin(m.card, [{ pts: q, z: z0 }, { pts: q, z: z1 }], c, m.ink, [0, 1]); m.card.cap([q], z1, c); m.card.cap([q], z0, c, true); }
  for (const t of [-1.45, -0.5, 0.5, 1.45]) {
    const c = p(89 + 3.95 * Math.cos(t), 3.95 * Math.sin(t)), turn = t - 0.121 + Math.PI / 4;
    turned(m.card, c, 0, [[0.85, FOOT], [0.85, 20.6]], col.pink, 4, m.ink, [], true, turn);
    turned(m.card, c, 0, [[0.45, 22.6], [0.45, 26.2]], col.stone, 4, m.ink, [], true, turn);
    for (let z = 14.4; z < 20; z += 1.1) m.fine.line([c[0] - 0.6, c[1] - 0.62, z], [c[0] + 0.6, c[1] - 0.62, z]);
  }
}

/** The forecourt: stone paving round the arch, with beds and low walls that hold the slope. */
function forecourt(height: Height) {
  flags(m, [p(-24, -11), p(-1, -8.8), p(4.4, -8.8), p(4.4, 8.8), p(-1, 8.8), p(-24, 11)], height, col.york);
  for (const e of [-1, 1]) {
    const r: Pt[] = [p(-22, e * 13), p(-5, e * 15.4), p(-5, e * 25), p(-22, e * 23)], q = e > 0 ? r : [...r].reverse(), z = Math.max(...q.map((c) => height(...c))) + 0.45;
    skin(m.card, [{ pts: q, z: z - 1.6 }, { pts: q, z }, { pts: grow(q, -0.4), z }, { pts: grow(q, -0.4), z: z - 0.1 }], col.stone, m.ink, [1, 2]);
    m.card.cap([grow(q, -0.4)], z - 0.1, col.lawn);
    for (let i = 0; i < 9; i++) turned(m.card, p(-20 + i * 1.65, e * (15.6 + i * 0.22 + (i % 3) * 1.6)), z - 0.15, [[0.8, 0], [0.95, 0.5], [0.4, 1]], col.hedge, 7);
  }
}
