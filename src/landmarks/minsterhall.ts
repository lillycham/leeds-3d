// Inside Leeds Minster: the porch under the tower, the nave with its galleries, the crossing, the chancel and the apse.
// From the listing: the way in is through the tower to the crossing; arcades of moulded arches; galleries along the nave and the chancel;
// crossing and transept with lierne vaults, and a fan vault over the apse, all of plaster; steps to the sanctuary, which has a marble arcade
// with mosaics by Salviati of the twelve apostles; a reredos by G. E. Street. The galleries stop short of the two east bays (Heritage Gateway).
// Nine steps, three by three, lead to the altar (Ecclesiological Society). The organ fills the south transept (Church Heritage Record).
// The Leeds Cross, of the tenth century, stands under the second bay from the east of the south arcade of the chancel, and is about 4 m high.
// The font is by Butterfield, 1883, of coloured marbles on a black, a red and a white step. The glass screen in the tower arch is of 1997.
// The rest follows photographs on Geograph (3480289, 3480341, 7635893, 5705634, 7635818, 3480320, 7996940).
// Guessed: the heights of the arches, the vaults and the galleries (they fit under the roofs), and all the colours in the glass, which copy no window.
// Not here: the low outer aisle (chapel and cafe), whose doors are shut, and light through the clerestory, whose windows the outside does not have.
import { Color } from "three";
import { Sheet } from "../city/mesh.ts";
import type { Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, line, spot, type Wall } from "./classical.ts";
import { curve, head, type Light, ogive, pinnacle, ribbon, tracery } from "./gothic.ts";
import { at, beam, block, disc, face, type Frame, grow, oblong, outline, type P2, turned, wall } from "./kit.ts";
import { figure, lining, quad, shell, tri } from "./room.ts";

const col = {
  wall: new Color("#f8f3e6"), stone: new Color("#ece3cf"), rib: new Color("#ddd0b5"), cell: new Color("#f7f2e4"), oak: new Color("#c69c6e"), beam: new Color("#a67c54"), dark: new Color("#6f5f55"), deep: new Color("#5a4d46"), pew: new Color("#ad7550"), seat: new Color("#bf6a57"),
  floor: new Color("#d9cdb3"), flag: new Color("#c7baa0"), grey: new Color("#a9a69d"), gold: new Color("#dfbd74"), pipe: new Color("#c3c2b8"), brass: new Color("#c9a35a"), marble: new Color("#b58c86"), white: new Color("#fbf7ec"), black: new Color("#6d6a68"), red: new Color("#b4675a"), cloth: new Color("#d8cdb4"), cross: new Color("#b39d80"), clear: new Color("#cfdcd6"), lamp: new Color("#f0c878"),
};
/** Plain coloured panes. */
const PANES = ["#e9ebdf", "#c9776a", "#8fa9cb", "#e3c57d", "#eef0e6", "#9db794", "#a08fb8", "#e9e4cd", "#7f9cc4", "#d8a079"].map((c) => new Color(c));

export type Outside = { f: Wall; o: Light; lights: number; transom?: number }[];
/** The floor. The door of the tower: its middle along the church, and its shape, as outside. */
export const F = 0.32;
export const DOOR: Light = { c: 0, half: 1.25, sill: 0.2, spring: 3, rise: 2.1 };
const T = 0.85; // walls
const W0 = T, X0 = 20.6, X1 = 30.1, E1 = 47 - T, MID = (X0 + X1) / 2, S0 = -4.3 + T, N0 = 14.9 - T, WIDE = 10.7, H = 0.45, NC = WIDE / 2;
/** Heights: the springing of the arcades, of the great arches, the foot of the ceiling, and the front of the galleries. */
const LOW = 6.9, HIGH = 9, CEIL = 12.9, G0 = 3.35, G1 = 4.75;

/** How far the curve of a pointed arch is above its springing, x from the middle. */
const lift = (x: number, half: number, rise: number) => head({ c: 0, half, sill: 0, spring: 0, rise }, x);

export function minsterHall(p: (u: number, v: number) => Pt, base: number, turn: number, apse: Pt[], windows: Outside) {
  const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, floors: Floor[] = [], solids: Poly[] = [];
  const w = (u0: number, v0: number, u1: number, v1: number): Wall => wall(p(u0, v0), p(u1, v1), base), q = (u: number, v: number, z: number) => [...p(u, v), base + z];
  const rect = (u0: number, v0: number, u1: number, v1: number): Pt[] => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)];
  const flat = (r: Pt[], z: number, c: Color, down = false) => m.card.cap([r], base + z, c, down);
  const stop = (u0: number, v0: number, u1: number, v1: number) => solids.push([rect(u0, v0, u1, v1)]);

  // The windows, each behind its fellow in the outer wall, and the holes that they need in the inner one.
  const holes = new Map<string, { s: Pt; o: Light }[]>();
  for (const { f, o, lights, transom } of windows) glass(f, o, lights, transom);
  /** An inner wall from floor to top, with the holes of the windows that lie in it. */
  function inner(f: Wall, top: P2[], cut: P2[][] = [], c = col.wall) {
    const mine = [...holes.values()].flat().filter(({ s }) => { const d = (s[0] - f.o[0]) * f.n[0] + (s[1] - f.o[1]) * f.n[1], x = (s[0] - f.o[0]) * f.t[0] + (s[1] - f.o[1]) * f.t[1]; return Math.abs(d) < 0.03 && Math.abs(x) < f.w / 2; });
    const lights = mine.map(({ s, o }) => ({ ...o, c: (s[0] - f.o[0]) * f.t[0] + (s[1] - f.o[1]) * f.t[1] }));
    face(m.card, f, [[-f.w / 2, F - 0.1], [f.w / 2, F - 0.1], ...top], [...lights.map((o) => ogive(o, 7)), ...cut], 0, c);
    for (const o of lights) { const r = curve({ ...o, half: o.half + 0.18, rise: o.rise && o.rise + 0.22 }, 7); outline(m.ink, f, r, 0.006, false); }
    line(m.fine, f, -f.w / 2, F + 0.35, f.w / 2, F + 0.35, 0.006);
  }
  const level = (f: Wall, z: number): P2[] => [[f.w / 2, z], [-f.w / 2, z]];

  /** The inside of a window: bars like those outside, with coloured panes behind them. */
  function glass(f: Wall, o: Light, lights: number, transom?: number) {
    const g: Wall = { ...f, o: at(f, o.c, 0, -T).slice(0, 2) as Pt, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]] }, i = { ...o, c: 0 }, k = `${g.n.map((x) => x.toFixed(2))}`;
    holes.set(k, [...(holes.get(k) ?? []), { s: g.o, o: i }]);
    tracery(m, g, i, lights, { trim: col.stone, pane: PANES[0] }, transom);
    const wide = (2 * o.half) / lights, seed = Math.round(Math.abs(f.o[0] * 3 + f.o[1] * 7)), rows = Math.max(3, Math.round((o.spring - o.sill) / 0.62)), step = (o.spring - o.sill) / rows;
    for (let a = 0; a < lights; a++) {
      const s0 = -o.half + a * wide + 0.07, s1 = s0 + wide - 0.14;
      for (let r = 0; r < rows + 6; r++) {
        const z0 = o.sill + r * step + 0.05, z1 = z0 + step - 0.1;
        if (r >= rows && (!o.rise || Math.min(head(i, s0), head(i, s1)) < z1 + 0.05)) break;
        const n = seed + a * 3 + r * (a % 2 ? 7 : 5), c = PANES[n % PANES.length], x = (s0 + s1) / 2, y = (z0 + z1) / 2;
        face(m.card, g, oblong(s0, z0, s1, z1), [], -0.372, c);
        face(m.card, g, [[x, z0 + 0.04], [s1 - 0.04, y], [x, z1 - 0.04], [s0 + 0.04, y]], [], -0.366, PANES[(n * 3 + 1) % PANES.length]);
      }
    }
  }

  /** A wall over open arches that all spring from z, which stand free below it. `top` runs from right to left. */
  function over(f: Wall, s0: number, s1: number, z: number, arches: Light[], top: P2[], d = 0, c = col.wall) {
    const foot = arches.flatMap((a): P2[] => curve({ ...a, spring: z }, 7).slice().reverse());
    face(m.card, f, [[s0, z], ...foot, [s1, z], ...top], [], d, c);
    for (const a of arches) for (const e of [0.12, 0.3]) outline(m.ink, f, curve({ ...a, spring: z, half: a.half + e, rise: a.rise + e * 1.2 }, 7), d + 0.006, false);
  }
  /** The underside of an arch through a wall, from depth d0 to d1, with a roll along its middle. */
  function under(f: Wall, a: Light, z: number, d0: number, d1: number) {
    const o = { ...a, spring: z }, c = curve(o, 7); lining(m.card, f, c, d0, d1, col.stone, [a.c, z]);
    const r = curve({ ...o, half: a.half - 0.12, rise: a.rise - 0.14 }, 7), mid = (d0 + d1) / 2;
    lining(m.card, f, r, mid - 0.13, mid + 0.13, col.rib, [a.c, z]);
    for (const e of [mid - 0.13, mid + 0.13]) { outline(m.ink, f, r, e, false); for (let i = 1; i < r.length; i++) quad(m.card, at(f, ...r[i - 1], e), at(f, ...r[i], e), at(f, ...c[i], e), at(f, ...c[i - 1], e), col.rib, at(f, a.c, z, e < mid ? d0 - 3 : d1 + 3)); }
  }
  /** A cluster of shafts with a moulded foot and a band of leaves at the top. */
  function pier(u: number, v: number, z: number, r: number, shafts: number) {
    const c = p(u, v), k = r / 0.55, b = base;
    turned(m.card, c, b, [[r * 1.5, F - 0.05], [r * 1.5, F + 0.35], [r * 1.36, F + 0.42], [r * 1.36, F + 0.7], [r * 1.05, F + 0.85]], col.stone, 8, m.ink, [1, 3], false, turn + Math.PI / 8);
    turned(m.card, c, b, [[r * 0.8, F + 0.8], [r * 0.8, z - 0.5]], col.stone, 8, undefined, [], false, turn + Math.PI / 8);
    for (let i = 0; i < shafts; i++) { const a = turn + (i / shafts) * 2 * Math.PI, o: Pt = [c[0] + r * 0.78 * Math.cos(a), c[1] + r * 0.78 * Math.sin(a)], s = 0.17 * k ** 0.6; turned(m.card, o, b, [[s, F + 0.8], [s, z - 0.53]], col.wall, 7); m.ink.line([o[0] + s * Math.cos(a), o[1] + s * Math.sin(a), b + F + 0.85], [o[0] + s * Math.cos(a), o[1] + s * Math.sin(a), b + z - 0.5]); }
    turned(m.card, c, b, [[r * 0.8, z - 0.62], [r * 1.22, z - 0.57], [r * 1.22, z - 0.47], [r * 1.12, z - 0.42], [r * 1.32, z - 0.12], [r * 1.44, z - 0.1], [r * 1.44, z + 0.04]], col.rib, 8, m.ink, [1, 2, 5, 6], false, turn + Math.PI / 8);
    m.card.cap([Array.from({ length: 8 }, (_, i): Pt => { const a = turn + Math.PI / 8 + (i / 8) * 2 * Math.PI; return [c[0] + r * 0.82 * Math.cos(a), c[1] + r * 0.82 * Math.sin(a)]; })], b + z - 0.62, col.rib, true);
    for (let i = 0; i < 16; i++) { const a = turn + (i / 16) * 2 * Math.PI, x = (d: number, h: number) => [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a), b + h]; m.fine.line(x(r * 1.14, z - 0.4), x(r * 1.33, z - 0.14)); }
    solids.push([Array.from({ length: 8 }, (_, i): Pt => { const a = turn + Math.PI / 8 + (i / 8) * 2 * Math.PI; return [c[0] + r * 1.2 * Math.cos(a), c[1] + r * 1.2 * Math.sin(a)]; })]);
  }

  /** The profile of the timber ceilings, from one wall to the other. */
  const CURVE: P2[] = [[0, CEIL], [0.5, 13.5], [1.6, 14.15], [3.1, 14.6], [4.9, 14.75]], ceiling: P2[] = [...CURVE, ...CURVE.slice(0, -1).reverse().map(([v, z]): P2 => [9.8 - v, z])];
  const above = (n = 0): P2[] => ceiling.map(([v, z]): P2 => [4.9 - v, z + n]); // as the top of a wall across the church, right to left

  arcades();
  crossing();
  outerWalls();
  porch();
  eastEnd();
  galleries();
  organ();
  furniture();

  // --- The room -------------------------------------------------------------------------

  /** The bays of each half: where the arches begin and end. */
  function bays(half: 0 | 1) {
    const [a, step] = half ? [X1, (47 - X1) / 4] : [0, X0 / 4], from = half ? X1 + 0.85 : W0 + 0.25, to = half ? E1 - 0.25 : X0 - 0.85;
    return Array.from({ length: 4 }, (_, i) => { const lo = i ? a + i * step + 0.42 : from, hi = i < 3 ? a + (i + 1) * step - 0.42 : to; return { c: (lo + hi) / 2, half: (hi - lo) / 2, lo, hi }; });
  }
  function arcades() {
    for (const half of [0, 1] as const) {
      const [a, b] = half ? [X1 + H, E1] : [W0, X0 - H], mid = (a + b) / 2, hw = (b - a) / 2, list = bays(half);
      for (const sg of [-1, 1]) {
        // The side to the nave, with sunk panels up to the ceiling, and the side to the aisle.
        const v = sg < 0 ? 0 : WIDE, nave = sg < 0 ? w(b, H, a, H) : w(a, WIDE - H, b, WIDE - H), aisle = sg < 0 ? w(a, -H, b, -H) : w(b, WIDE + H, a, WIDE + H), dir = (f: Wall) => Math.sign(f.t[0]);
        const arches = (f: Wall) => list.map((x): Light => ({ c: (x.c - mid) * dir(f), half: x.half, sill: 0, spring: LOW, rise: 3 })).sort((x, y) => x.c - y.c);
        over(nave, -hw, hw, LOW, arches(nave), [[hw, CEIL], [-hw, CEIL]]); over(aisle, -hw, hw, LOW, arches(aisle), [[hw, 12.45], [-hw, 12.45]]);
        for (const x of arches(nave)) under(nave, x, LOW, -2 * H, 0);
        line(m.ink, nave, -hw, 10.45, hw, 10.45, 0.05); box(m.card, nave, -hw, 10.4, hw, 10.52, 0, 0.09, col.rib);
        const n = Math.round((b - a) / 0.62);
        for (let k = 0; k <= n; k++) { const s = -hw + (k / n) * 2 * hw; face(m.card, nave, oblong(Math.max(-hw, s - 0.05), 10.52, Math.min(hw, s + 0.05), CEIL), [], 0.03, col.stone); if (k < n) ribbon(m.card, nave, curve({ c: s + hw / n, half: hw / n - 0.05, sill: 0, spring: 12.1, rise: 0.35 }, 3), 0.03, 0.036, col.stone); }
        list.forEach((x, i) => { if (i) pier((list[i - 1].hi + x.lo) / 2, v, LOW, 0.5, 8); });
        // Half piers against the end walls and the great piers.
        pier(half ? X1 + 0.76 : X0 - 0.76, v, LOW, 0.36, 8);
        pier(half ? E1 - 0.02 : W0 + 0.02, v, LOW, 0.42, 8);
        // The timber ceiling of the aisle, a little lower at the outer wall.
        const o = sg < 0 ? S0 : N0, e = sg < 0 ? -H : WIDE + H, see = q((a + b) / 2, (o + e) / 2, 5);
        quad(m.card, q(a, o, 11.3), q(b, o, 11.3), q(b, e, 12.45), q(a, e, 12.45), col.oak, see);
        for (let k = 0; k <= 8; k++) { const u = Math.min(b - 0.1, Math.max(a + 0.1, a + (k / 8) * (b - a))); beam(m.card, q(u, o, 11.24), q(u, e, 12.39), k % 2 ? 0.06 : 0.11, col.beam); }
        for (const t of [0.33, 0.67]) m.ink.line(q(a, o + (e - o) * t, 11.29 + 1.15 * t), q(b, o + (e - o) * t, 11.29 + 1.15 * t));
      }
      // The ceiling of the nave: boards on curved ribs, with gilt bosses.
      const see = q(mid, NC, 5), row = (u: number, d = 0) => ceiling.map(([x, z]) => q(u, H + x, z - d));
      shell(m.card, [row(a), row(b)], col.oak, see);
      for (let k = 0; k <= 8; k++) {
        const u = Math.min(b - 0.16, Math.max(a + 0.16, a + (k / 8) * (b - a))), t = k % 2 ? 0.07 : 0.15, d = k % 2 ? 0.1 : 0.26, r = row(u, d);
        for (let i = 1; i < r.length; i++) beam(m.card, r[i - 1], r[i], t, k % 2 ? col.oak : col.beam);
        if (k % 2) continue;
        for (const i of [2, 4, 6]) { const [x, y, z] = r[i]; turned(m.card, [x, y], z, [[0.02, -0.26], [0.2, -0.2], [0.24, -0.1], [0.24, 0]], col.gold, 8); }
        for (const e of [0, 8]) { const [x, y, z] = r[e]; turned(m.card, [x, y], z, [[0.03, -0.75], [0.12, -0.6], [0.2, -0.1], [0.2, 0.1]], col.beam, 6, m.fine, [1, 2]); }
      }
      for (const i of [1, 2, 3, 5, 6, 7]) m.ink.line(row(a, 0.012)[i], row(b, 0.012)[i]);
    }
  }

  /** Four great arches with a vault of many ribs, and the same over the arms to north and south. */
  function crossing() {
    for (const u of [X0, X1]) for (const v of [0, WIDE]) pier(u, v, HIGH, 0.78, 12);
    const A = 4.3, B = 4.9, C = 3.9, R = 5, EW: Light = { c: 0, half: 4.2, sill: 0, spring: HIGH, rise: 4.35 }, NS: Light = { c: 0, half: 3.6, sill: 0, spring: HIGH, rise: 4.2 }, profile = (half: number, rise: number): P2[] => curve({ c: 0, half, sill: 0, spring: HIGH, rise }, 6);
    const N = 14, rim = (half: number): P2[] => Array.from({ length: N + 1 }, (_, i): P2 => { const s = half - (2 * half * i) / N; return [s, HIGH + lift(s, half, R)]; }); // the edge of the vault, point for point
    for (const e of [-1, 1]) {
      // East and west arches: one face to the crossing, one to the nave or the chancel.
      const u = MID + e * (X1 - MID), into = e < 0 ? w(u + H, H, u + H, WIDE - H) : w(u - H, WIDE - H, u - H, H), out = e < 0 ? w(u - H, WIDE - H, u - H, H) : w(u + H, H, u + H, WIDE - H);
      over(into, -B, B, HIGH, [EW], rim(B)); over(out, -B, B, HIGH, [EW], above()); under(into, EW, HIGH, -2 * H, 0);
      // North and south ones, to the arms.
      const near = e < 0 ? w(MID + A, H, MID - A, H) : w(MID - A, WIDE - H, MID + A, WIDE - H), far = e < 0 ? w(MID - C, -H, MID + C, -H) : w(MID + C, WIDE + H, MID - C, WIDE + H);
      over(near, -A, A, HIGH, [NS], rim(A)); over(far, -C, C, HIGH, [NS], profile(C, 4.8)); under(near, NS, HIGH, -2 * H, 0);
    }
    // The ends of the thick walls beside the arms, behind the great piers.
    for (const [a, b] of [[X0 - H, X0 + T], [X1 - T, X1 + H]]) for (const g of [w(b, -H, a, -H), w(a, WIDE + H, b, WIDE + H)]) face(m.card, g, oblong(-g.w / 2, F - 0.1, g.w / 2, HIGH), [], 0, col.wall);
    // What shows of the walls from below, between the foot of each arch and the great piers.
    for (const e of [-1, 1]) for (const v of [0, WIDE]) { const a = MID + e * (X1 - MID + H), b = MID + e * 3.6, c = v ? NC + 4.2 : H * 2 + 0.25; flat(rect(Math.min(a, b), v - H, Math.max(a, b), v + H), HIGH - 0.002, col.stone, true); flat(rect(Math.min(a, a - e * 2 * H), Math.min(c, v ? WIDE - H : H), Math.max(a, a - e * 2 * H), Math.max(c, v ? WIDE - H : H)), HIGH - 0.002, col.stone, true); }
    // The vault is as high as the higher of two pointed tunnels.
    const z = (u: number, v: number) => HIGH + Math.max(lift(u, A, R), lift(v, B, R)), see = q(MID, NC, 4), P = (u: number, v: number, d = 0) => q(MID + u, NC + v, z(u, v) - d);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [u0, u1, v0, v1] = [-A + (2 * A * i) / N, -A + (2 * A * (i + 1)) / N, -B + (2 * B * j) / N, -B + (2 * B * (j + 1)) / N]; const c = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; if (i < N / 2 === j < N / 2) { tri(m.card, c[0], c[1], c[2], col.cell, see); tri(m.card, c[0], c[2], c[3], col.cell, see); } else { tri(m.card, c[0], c[1], c[3], col.cell, see); tri(m.card, c[1], c[2], c[3], col.cell, see); } }
    const rib = (a: P2, b: P2, r: number, n = 10) => { for (let k = 0; k < n; k++) { const s = (t: number) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r * 0.8); beam(m.card, s(k / n), s((k + 1) / n), r, col.rib); } };
    const boss = (u: number, v: number, r: number) => { const [x, y, h] = P(u, v, 0); turned(m.card, [x, y], h, [[0.02, -r * 1.3], [r * 0.7, -r * 1.1], [r, -r * 0.5], [r * 0.8, 0]], col.gold, 8, m.fine, [2]); };
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      rib([x * A, y * B], [0, 0], 0.1); rib([x * A, y * B], [0, y * B * 0.42], 0.075); rib([x * A, y * B], [x * A * 0.42, 0], 0.075);
      rib([0, y * B * 0.42], [x * A * 0.42, 0], 0.06, 6); boss(x * A * 0.21, y * B * 0.21, 0.18);
    }
    for (const e of [-1, 1]) { rib([0, 0], [0, e * B], 0.07, 6); rib([0, 0], [e * A, 0], 0.07, 6); boss(0, e * B * 0.42, 0.24); boss(e * A * 0.42, 0, 0.24); }
    boss(0, 0, 0.42);
    // The arms: a pointed tunnel each, with crossed ribs.
    for (const [v0, v1] of [[-8.6 + T, -H], [WIDE + H, N0 + 0.4]]) {
      const eye = q(MID, (v0 + v1) / 2, HIGH), pr = profile(C, 4.8), at2 = (v: number, d = 0) => pr.map(([s, y]) => q(MID + s * (1 - d / C), v, y - d));
      shell(m.card, [at2(v0), at2(v1)], col.cell, eye);
      const n = Math.round((v1 - v0) / 3.5) || 1;
      for (let k = 0; k < n; k++) for (const e of [0, 1]) { const line = pr.map(([s, y], i) => { const t = i / (pr.length - 1); return q(MID + s * 0.98, v0 + ((v1 - v0) * (k + (e ? 1 - t : t))) / n, y - 0.05); }); for (let i = 1; i < line.length; i++) beam(m.card, line[i - 1], line[i], 0.07, col.rib); }
      beam(m.card, q(MID, v0, HIGH + 4.72), q(MID, v1, HIGH + 4.72), 0.07, col.rib);
      const [x, y] = p(MID, (v0 + v1) / 2); turned(m.card, [x, y], base + HIGH + 4.75, [[0.02, -0.4], [0.24, -0.3], [0.32, -0.12], [0.25, 0]], col.gold, 8);
    }
  }

  function outerWalls() {
    // The long walls, and the ends of the aisles.
    for (const [a, b] of [[W0, X0 - H], [X1 + H, E1]]) { const s = w(b, S0, a, S0), n = w(a, N0, b, N0); inner(s, level(s, 11.3)); inner(n, level(n, 11.3)); }
    const lean = (f: Wall, low: number): P2[] => [[f.w / 2, low < 0 ? 12.45 : 11.3], [-f.w / 2, low < 0 ? 11.3 : 12.45]]; // the lower side of the ceiling is on the right (1) or the left (-1)
    for (const [f, s] of [[w(W0, S0, W0, -H), -1], [w(W0, WIDE + H, W0, N0), 1], [w(X1 + H, S0, X1 + H, -H), -1], [w(X0 - H, -H, X0 - H, S0), 1], [w(E1, -H, E1, S0), 1], [w(E1, N0, E1, WIDE + H), -1]] as const) inner(f, lean(f, s));
    const west = w(W0, H, W0, WIDE - H); inner(west, above());
    // The ways between the north aisles and the arm under the tower.
    const way: Light = { c: 0, half: 1.05, sill: F - 0.05, spring: 2.2, rise: 1.15 };
    for (const [u, e] of [[X0, -1], [X1, 1]] as const) {
      const out = e < 0 ? w(u - H, N0, u - H, WIDE + H) : w(u + H, WIDE + H, u + H, N0), c = u - e * T, end = N0 + 0.4, into = e < 0 ? w(c, WIDE + H, c, end) : w(c, end, c, WIDE + H), mid = (WIDE + H + N0) / 2, s = (mid - (WIDE + H + end) / 2) * -e;
      inner(out, lean(out, e < 0 ? -1 : 1), [ogive(way, 7)]); inner(into, level(into, HIGH), [ogive({ ...way, c: s }, 7)]);
      const line = ogive(way, 7), closed: P2[] = [...line.slice(1), line[0]]; lining(m.card, out, closed, -(H + T), 0, col.stone, [0, 1.5]); outline(m.ink, out, closed, 0.008, false);
      floors.push({ poly: [rect(Math.min(u + e * H, c) - 0.1, mid - 1.05, Math.max(u + e * H, c) + 0.1, mid + 1.05)], z: base + F });
    }
    // The transept: its sides and its great window, over the organ.
    const a = X0 + T, b = X1 - T, v0 = -8.6 + T;
    const south = w(b, v0, a, v0), s = south.w / 2; inner(south, curve({ c: 0, half: s, sill: 0, spring: HIGH, rise: 4.8 }, 6));
    for (const f of [w(a, v0, a, -H), w(b, -H, b, v0)]) inner(f, level(f, HIGH));
    // Stone flags, over the whole of the inside.
    flat([p(W0, S0), p(E1, S0), p(E1, H), p(E1, WIDE - H), p(E1, N0), p(W0, N0)], F, col.floor); flat(rect(a, v0, b, S0), F, col.floor); flat(rect(a, N0, b, N0 + 0.4), F, col.floor);
    for (let u = 2; u < 46; u += 1.5) for (const [x, y] of [[S0, -0.6], [4.2, 6.5], [WIDE + 0.6, N0]]) m.fine.line(q(u, x, F + 0.008), q(u, y, F + 0.008));
    for (const v of [-2.6, -1.4, 4.9, 5.8, 12.1, 13.2]) m.fine.line(q(1, v, F + 0.008), q(38, v, F + 0.008));
    floors.push({ poly: [rect(W0 - 0.3, S0 - 0.3, E1 + 0.3, N0 + 0.3)], z: base + F });
    // Tablets to people of the town, along the north aisle.
    for (const [u0, n] of [[2.6, 4], [32.2, 3]]) for (let k = 0; k < n; k++) { const f = w(u0 + k * 5.15 - 0.6, N0, u0 + k * 5.15 + 0.6, N0), z = 1.7 + (k % 2) * 0.2; block(m.card, f, oblong(-0.5, z, 0.5, z + 1), 0, 0.08, k % 2 ? col.white : col.grey); block(m.card, f, [[-0.6, z + 1], [0.6, z + 1], [0, z + 1.4]], 0, 0.12, col.white); outline(m.ink, f, oblong(-0.5, z, 0.5, z + 1), 0.085); for (let y = 0.2; y < 0.9; y += 0.14) line(m.fine, f, -0.36, z + y, 0.36, z + y, 0.085); }
  }

  /** The tall room under the tower. A screen of etched glass stands in the arch to the church. */
  function porch() {
    const a = X0 + 1.2, b = X1 - 1.2, s = 15.4, n = 24.2 - T, half = (b - a) / 2, top = curve({ c: 0, half, sill: 0, spring: HIGH, rise: 4.4 }, 6), arch: Light = { c: 0, half: 2.2, sill: F - 0.05, spring: 6.4, rise: 3 }, door = { ...DOOR, sill: F - 0.05 };
    const north = w(a, n, b, n), south = w(b, s, a, s), into = w(X0 + T, N0 + 0.4, X1 - T, N0 + 0.4);
    inner(north, top, [ogive(door)]); inner(south, top, [ogive(arch, 7)]);
    inner(into, curve({ c: 0, half: into.w / 2, sill: 0, spring: HIGH, rise: 4.8 }, 6), [ogive(arch, 7)]);
    for (const f of [w(a, s, a, n), w(b, n, b, s)]) { inner(f, level(f, HIGH)); for (const x of [-1.9, 1.9]) { const o: Light = { c: x, half: 0.7, sill: F, spring: 2.3, rise: 0.8 }; face(m.card, f, ogive(o), [], 0.02, col.oak); outline(m.ink, f, ogive(o), 0.03); line(m.ink, f, x, F, x, 3.05, 0.03); outline(m.ink, f, ogive({ ...o, half: 0.9, spring: 2.35, rise: 1 }), 0.012); } }
    const round = (l: Light, k = 5): P2[] => { const r = ogive(l, k); return [...r.slice(1), r[0]]; };
    lining(m.card, into, round(arch, 7), -(s - N0 - 0.4), 0, col.stone, [0, 4]); lining(m.card, north, round(door), -T - 0.02, 0, col.stone, [0, 2]);
    for (const f of [south, into]) for (const e of [0.2, 0.42]) outline(m.ink, f, curve({ ...arch, half: arch.half + e, rise: arch.rise + e * 1.2 }, 7), 0.008, false);
    flat(rect(a, s, b, n), F, col.flag); flat(rect(MID - 2.2, N0 + 0.4, MID + 2.2, s), F, col.flag); flat(rect(MID - 1.25, n, MID + 1.25, 24.2), F, col.flag);
    floors.push({ poly: [rect(a - 0.3, N0 - 0.2, b + 0.3, n + 0.3)], z: base + F }, { poly: [rect(MID - 2, n - 0.1, MID + 2, 24.35)], z: base + F });
    const see = q(MID, 19.5, 5), row = (v: number) => top.map(([x, z]) => q(MID + x, v, z)); shell(m.card, [row(s), row(n)], col.cell, see);
    for (const e of [0, 1]) { const l = top.map(([x, z], i) => { const t = i / (top.length - 1); return q(MID + x * 0.98, s + (n - s) * (e ? 1 - t : t), z - 0.06); }); for (let i = 1; i < l.length; i++) beam(m.card, l[i - 1], l[i], 0.09, col.rib); }
    const [x, y] = p(MID, (s + n) / 2); turned(m.card, [x, y], base + HIGH + 4.35, [[0.02, -0.45], [0.3, -0.35], [0.4, -0.12], [0.3, 0]], col.gold, 8, m.fine, [2]);
    // The oak doors, folded back.
    for (const e of [-1, 1]) {
      const u = MID + e * (DOOR.half - 0.02), g = e < 0 ? w(u, n - 1.22, u, n - 0.02) : w(u, n - 0.02, u, n - 1.22), hinge = e < 0 ? 0.6 : -0.6, r: P2[] = [];
      for (let k = 0; k <= 5; k++) { const x = (k / 5) * 1.2; r.push([hinge - Math.sign(hinge) * x, head(DOOR, -DOOR.half + x + 0.02) - 0.03]); }
      const leaf: P2[] = hinge > 0 ? [[-0.6, F + 0.02], [0.6, F + 0.02], ...r] : [[-0.6, F + 0.02], [0.6, F + 0.02], ...r.reverse()];
      block(m.card, g, leaf, -0.07, 0, col.oak, true); outline(m.ink, g, leaf, 0.006); for (const z of [1, 2.7]) for (const d of [0.006, -0.076]) line(m.ink, g, -0.5, z, 0.5, z, d);
    }
    // The glass: pale panes in steel, with a way through, and a ladder drawn on it.
    const g = w(MID - 2.2, 14.95, MID + 2.2, 14.95), open = oblong(-1, F - 0.03, 1, 2.75), pane = ogive({ ...arch, half: 2.19 }, 7);
    face(m.card, g, pane, [open], 0.02, col.clear); face(m.card, g, pane, [open], -0.02, col.clear, true); lining(m.card, g, [open[1], open[2], open[3], open[0]], -0.02, 0.02, col.white, [0, 1.5]);
    for (const d of [0.03, -0.03]) {
      outline(m.ink, g, open, d); for (const x of [-1, 1]) line(m.ink, g, x, 2.75, x, head(arch, x), d); line(m.ink, g, -2.2, 2.75, 2.2, 2.75, d); line(m.ink, g, -2.2, 6.4, 2.2, 6.4, d);
      for (const e of [-1, 1]) m.fine.line(at(g, e * 0.55, 2.8, d), at(g, e * 0.22, 8.9, d)); for (let z = 3.1; z < 8.8; z += 0.36) { const x = 0.55 - ((z - 2.8) / 6.1) * 0.33; line(m.fine, g, -x, z, x, z, d); }
    }
    solids.push([[spot(g, -2.2, -0.05), spot(g, -1, -0.05), spot(g, -1, 0.05), spot(g, -2.2, 0.05)]], [[spot(g, 1, -0.05), spot(g, 2.2, -0.05), spot(g, 2.2, 0.05), spot(g, 1, 0.05)]]);
  }

  // --- East -----------------------------------------------------------------------------

  /** The chancel arch to the apse, the vault that spreads like a fan, the mosaics, the altar and its nine steps. */
  function eastEnd() {
    const arch: Light = { c: 0, half: 4.15, sill: 0, spring: 9.2, rise: 3.7 }, east = w(E1, WIDE - H, E1, H), z9 = F + 1.44;
    over(east, -4.9, 4.9, arch.spring, [arch], above()); under(east, arch, arch.spring, -0.9, 0);
    for (const e of [-1, 1]) { const s = e * 4.53; face(m.card, east, oblong(s - 0.38, F - 0.1, s + 0.38, arch.spring), [], 0, col.wall); lining(m.card, east, [[e * 4.15, F - 0.1], [e * 4.15, arch.spring]], -0.9, 0, col.stone, [0, 4]); }
    // The three sides, set in from the outer ones.
    const g = grow(apse, -T), lines = [0, 1, 2].map((i) => wall(apse[i], apse[i + 1], base)), start = at(lines[0], -lines[0].w / 2 + 0.115, 0, -T).slice(0, 2) as Pt, end = at(lines[2], lines[2].w / 2 - 0.115, 0, -T).slice(0, 2) as Pt;
    const ring = [start, g[1], g[2], end], CROWN = 13.3, EAVE = 12.6, hub = q(E1 + 0.4, NC, CROWN);
    for (let i = 0; i < 3; i++) {
      const f = wall(ring[i + 1], ring[i], base); inner(f, level(f, EAVE));
      // Mosaic: a gilt arcade with a saint in each arch.
      const n = 4, hw = f.w / 2 - 0.12, step = (2 * hw) / n, z = z9 + 1.15, l = [2.25, 0.62];
      block(m.card, f, oblong(-hw, z9 - 0.5, hw, z), 0, 0.12, col.marble); line(m.ink, f, -hw, z, hw, z, 0.125);
      face(m.card, f, oblong(-hw, z, hw, z + l[0]), [], 0.03, col.gold); block(m.card, f, oblong(-hw, z + l[0], hw, z + l[0] + 0.16), 0, 0.16, col.stone); line(m.ink, f, -hw, z + l[0], hw, z + l[0], 0.165);
      for (let k = 0; k <= n; k++) { const s = -hw + k * step; block(m.card, f, oblong(Math.max(-hw, s - 0.05), z, Math.min(hw, s + 0.05), z + 1.75), 0, 0.14, col.marble); }
      for (let k = 0; k < n; k++) {
        const s = -hw + (k + 0.5) * step, robe = PANES[[1, 2, 5, 6, 8, 9][(i * 4 + k) % 6]], r: P2[] = [[s - 0.2, z + 0.06], [s + 0.2, z + 0.06], [s + 0.17, z + 1.2], [s + 0.07, z + 1.32], [s - 0.07, z + 1.32], [s - 0.17, z + 1.2]];
        face(m.card, f, r, [], 0.04, robe); outline(m.fine, f, r, 0.045); face(m.card, f, disc(s, z + 1.47, 0.17, 10), [], 0.04, col.white); face(m.card, f, disc(s, z + 1.45, 0.09, 8), [], 0.05, col.cross);
        ribbon(m.card, f, curve({ c: s, half: step / 2 - 0.06, sill: 0, spring: z + 1.72, rise: 0.42 }, 3), 0.045, 0.07, col.stone);
      }
      tri(m.card, [...ring[i], base + EAVE], [...ring[i + 1], base + EAVE], hub, col.cell, q(E1, NC, 5));
      for (let k = 0; k <= 5; k++) { const t = k / 5, o = [ring[i][0] + (ring[i + 1][0] - ring[i][0]) * t, ring[i][1] + (ring[i + 1][1] - ring[i][1]) * t, base + EAVE - 0.05]; beam(m.card, o, [hub[0], hub[1], hub[2] - 0.06], k % 5 ? 0.05 : 0.09, col.rib); }
    }
    for (const e of [ring[0], ring[3]]) tri(m.card, [...e, base + EAVE], hub, [...(e === ring[0] ? p(E1 - 0.1, H) : p(E1 - 0.1, WIDE - H)), base + EAVE], col.cell, q(E1, NC, 5));
    for (const c of [g[1], g[2]]) turned(m.card, c, base, [[0.16, z9], [0.16, 9.9], [0.3, 10.2], [0.3, 10.35]], col.stone, 7, m.fine, [2, 3]);
    // Steps, three by three.
    const up = 0.16, V0 = 0.62, V1 = WIDE - 0.62;
    [38.9, 39.25, 39.6, 42.9, 43.25, 43.6, 44.9, 45.2, 45.5].forEach((u, k) => {
      const z = F + (k + 1) * up, next = [39.25, 39.6, 42.9, 43.25, 43.6, 44.9, 45.2, 45.5, E1][k], f = w(u, V1, u, V0), hw = f.w / 2;
      face(m.card, f, oblong(-hw, z - up, hw, z), [], 0, col.stone); line(m.ink, f, -hw, z, hw, z, 0.005);
      flat(rect(u, V0, next, V1), z, k === 2 || k === 5 ? col.floor : col.stone); floors.push({ poly: [rect(u, V0, E1 + 0.02, V1)], z: base + z });
      for (const h of [w(u, V0, next, V0), w(next, V1, u, V1)]) { face(m.card, h, oblong(-h.w / 2, F - 0.02, h.w / 2, z), [], 0, col.stone); line(m.ink, h, -h.w / 2, z, h.w / 2, z, 0.005); }
    });
    flat([p(E1, 1.2), ring[1], ring[2], p(E1, WIDE - 1.2)], z9, col.floor); floors.push({ poly: [[p(E1 - 0.1, 0.7), p(E1 + 0.9, 0.7), ring[1], ring[2], p(E1 + 0.9, WIDE - 0.7), p(E1 - 0.1, WIDE - 0.7)]], z: base + z9 });
    // Marble squares on the wide step.
    for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) { const [u, v] = [39.75 + i * 0.5, 1.9 + j * 0.5]; flat(rect(u, v, u + 0.5, v + 0.5), F + 3 * up + 0.006, j % 3 ? col.grey : col.marble); }
    // The altar, and Street's reredos behind it.
    const back = wall(ring[2], ring[1], base), b: Wall = { ...back, o: spot(back, 0, 0.16) }, S = 1.75;
    const stone: P2[] = [[-S, z9], [S, z9], [S, z9 + 2.2], [1.15, z9 + 2.2], [0.95, z9 + 2.75], [0.6, z9 + 2.75], [0, z9 + 3.7], [-0.6, z9 + 2.75], [-0.95, z9 + 2.75], [-1.15, z9 + 2.2], [-S, z9 + 2.2]];
    block(m.card, b, stone, -0.1, 0.3, col.stone); outline(m.ink, b, stone, 0.305);
    for (const [s, h, wd] of [[-1.35, 1.7, 0.28], [-0.72, 2.0, 0.25], [0, 2.4, 0.38], [0.72, 2.0, 0.25], [1.35, 1.7, 0.28]]) { const o: Light = { c: s, half: wd, sill: z9 + 1.15, spring: z9 + h - 0.05, rise: wd * 1.3 }; face(m.card, b, ogive(o), [], 0.31, s ? col.marble : col.gold); outline(m.ink, b, ogive(o), 0.315); figure(m, spot(b, s, 0.4), Math.atan2(b.n[1], b.n[0]), base + z9 + 1.15, s ? 0.62 : 0.95, col.white); }
    for (const s of [-S, -0.95, 0.95, S]) pinnacle(m, spot(b, s, 0.15), base + z9 + 2.1, 0.12, 1.15, turn, col.stone, 0); pinnacle(m, spot(b, 0, 0.15), base + z9 + 3.55, 0.09, 0.8, turn, col.stone, 0);
    box(m.card, b, -1.5, z9, 1.5, z9 + 1.02, 0.75, 1.5, col.cloth); box(m.card, b, -1.6, z9 + 1.02, 1.6, z9 + 1.1, 0.7, 1.56, col.white); outline(m.ink, b, oblong(-1.5, z9, 1.5, z9 + 1.02), 1.505);
    for (let k = 0; k < 5; k++) { outline(m.fine, b, disc(-1.2 + k * 0.6, z9 + 0.5, 0.2, 8), 1.505); } for (const s of [-1.1, 1.1]) { const c = spot(b, s, 0.95); turned(m.card, c, base + z9 + 1.1, [[0.12, 0], [0.04, 0.08], [0.04, 0.5], [0.08, 0.55], [0.035, 0.56], [0.035, 0.85]], col.brass, 6); }
    solids.push([[spot(b, -1.8, -0.1), spot(b, -1.8, 1.6), spot(b, 1.8, 1.6), spot(b, 1.8, -0.1)]]);
    // Rails, pierced with quatrefoils, on each side of the last steps.
    for (const [v0, v1] of [[V0, 3.3], [WIDE - 3.3, V1]]) { const r = w(44.6, v1, 44.6, v0), hw = r.w / 2, z = F + 6 * up; box(m.card, r, -hw, z, hw, z + 0.75, -0.12, 0, col.stone); box(m.card, r, -hw, z + 0.75, hw, z + 0.85, -0.18, 0.06, col.white); for (const d of [0.006, -0.126]) for (let s = -hw + 0.3; s < hw - 0.2; s += 0.42) outline(m.ink, r, disc(s, z + 0.4, 0.16, 8), d); }
  }

  // --- Wood -----------------------------------------------------------------------------

  /** A gallery front of dark tracery: a row of pointed panels with drops under them and finials over them. */
  function parapet(f: Wall, s0: number, s1: number) {
    box(m.card, f, s0, G0 + 0.35, s1, G1 - 0.08, -0.1, 0, col.dark); box(m.card, f, s0, G1 - 0.08, s1, G1, -0.16, 0.1, col.deep); box(m.card, f, s0, G0 + 0.28, s1, G0 + 0.4, -0.12, 0.05, col.deep);
    line(m.ink, f, s0, G1, s1, G1, 0.105);
    const n = Math.max(1, Math.round((s1 - s0) / 0.72)), step = (s1 - s0) / n;
    for (let k = 0; k <= n; k++) { const s = Math.min(s1 - 0.06, Math.max(s0 + 0.06, s0 + k * step)); box(m.card, f, s - 0.05, G0 - 0.05, s + 0.05, G1 + 0.05, -0.05, 0.12, col.deep); turned(m.card, spot(f, s, 0.03), base, [[0.05, G1 + 0.04], [0.1, G1 + 0.14], [0.03, G1 + 0.22], [0.08, G1 + 0.32], [0.01, G1 + 0.45]], col.deep, 5); }
    for (let k = 0; k < n; k++) { const c = s0 + (k + 0.5) * step, l: Light = { c, half: step / 2 - 0.07, sill: 0, spring: G1 - 0.6, rise: 0.4 }; ribbon(m.card, f, curve(l, 3), 0.028, 0.02, col.pew); ribbon(m.card, f, [[c, G0 + 0.4], [c, G1 - 0.25]], 0.02, 0.018, col.pew); const d: P2[] = [[c - step / 2 + 0.05, G0 + 0.3], [c - step / 4, G0 + 0.12], [c, G0 + 0.3], [c + step / 4, G0 + 0.12], [c + step / 2 - 0.05, G0 + 0.3]]; for (let i = 1; i < d.length; i++) { const [x, y] = [d[i - 1], d[i]]; block(m.card, f, [x, y, [y[0], G0 + 0.36], [x[0], G0 + 0.36]], -0.04, 0.02, col.deep, true); } }
  }
  function galleries() {
    // Over the aisles: a boarded ceiling, a front between the piers, and rows that climb to the wall. They leave the two east bays free.
    const spans = [[W0, X0 - H, 0, 4], [X1 + H, X1 + (2 * (47 - X1)) / 4, 1, 2]] as const;
    for (const [a, b, half, count] of spans) for (const sg of [-1, 1]) {
      const V = (x: number) => (sg < 0 ? -x : WIDE + x), far = sg < 0 ? -S0 : N0 - WIDE, R = 3;
      flat(rect(a, Math.min(V(-0.1), V(far)), b, Math.max(V(-0.1), V(far))), G0 + 0.36, col.oak, true);
      for (let u = a + 0.6; u < b; u += 1.3) beam(m.card, q(u, V(0), G0 + 0.31), q(u, V(far), G0 + 0.31), 0.06, col.beam);
      for (let r = 0; r < R; r++) {
        const x0 = -0.1 + (r / R) * (far + 0.1), x1 = -0.1 + ((r + 1) / R) * (far + 0.1), z = G0 + 0.5 + r * 0.42, f = sg < 0 ? w(b, V(x0), a, V(x0)) : w(a, V(x0), b, V(x0)), hw = f.w / 2;
        flat(rect(a, Math.min(V(x0), V(x1)), b, Math.max(V(x0), V(x1))), z, col.pew); if (r) face(m.card, f, oblong(-hw, z - 0.43, hw, z), [], 0, col.beam);
        const s = { ...f, o: spot(f, 0, -(x1 - x0) + 0.2) }; box(m.card, s, -hw + 0.01, z, hw - 0.01, z + 0.9, -0.06, 0, col.pew); box(m.card, s, -hw + 0.01, z + 0.41, hw - 0.01, z + 0.47, 0, 0.36, col.pew); line(m.ink, s, -hw, z + 0.9, hw, z + 0.9, 0.005);
      }
      if (half) { const e = w(b, sg < 0 ? 0.1 : N0, b, sg < 0 ? S0 : WIDE - 0.1); parapet({ ...e, o: spot(e, 0, 0.1) }, -e.w / 2, e.w / 2); face(m.card, { ...e, n: [-e.n[0], -e.n[1]], t: [-e.t[0], -e.t[1]] }, oblong(-e.w / 2, G0 + 0.36, e.w / 2, G1 - 0.08), [], -0.02, col.dark); face(m.card, e, oblong(-e.w / 2, G0 + 0.3, e.w / 2, G0 + 0.5), [], 0.0, col.dark); }
      bays(half).slice(0, count).forEach((x, i) => { const [lo, hi] = [i ? x.lo - 0.06 : x.lo - 0.2, x.hi + 0.06], f = sg < 0 ? w(hi, 0.12, lo, 0.12) : w(lo, WIDE - 0.12, hi, WIDE - 0.12); parapet(f, -f.w / 2, f.w / 2); });
    }
    // Across the west end, on two posts.
    const U = 4.75, f = w(U, H, U, WIDE - H), hw = f.w / 2; parapet(f, -hw, hw);
    flat(rect(W0, H, U - 0.08, WIDE - H), G0 + 0.36, col.oak, true);
    for (let v = 1.2; v < 10; v += 1.2) beam(m.card, q(W0, v, G0 + 0.31), q(U - 0.1, v, G0 + 0.31), 0.06, col.beam);
    for (let r = 0; r < 4; r++) { const x1 = U - 0.1 - (r * (U - 0.1 - W0)) / 4, x0 = U - 0.1 - ((r + 1) * (U - 0.1 - W0)) / 4, z = G0 + 0.5 + r * 0.42, g = w(x1, H, x1, WIDE - H); flat(rect(x0, H, x1, WIDE - H), z, col.pew); if (r) face(m.card, g, oblong(-hw, z - 0.43, hw, z), [], 0, col.beam); const s = { ...g, o: spot(g, 0, x0 - x1 + 0.15) }; box(m.card, s, -hw + 0.01, z, hw - 0.01, z + 0.9, -0.06, 0, col.pew); box(m.card, s, -hw + 0.01, z + 0.41, hw - 0.01, z + 0.47, 0, 0.36, col.pew); line(m.ink, s, -hw, z + 0.9, hw, z + 0.9, 0.005); }
    for (const e of [-1, 1]) { const g = e < 0 ? w(W0, H, U - 0.1, H) : w(U - 0.1, WIDE - H, W0, WIDE - H), top: P2[] = []; for (let r = 0; r < 4; r++) { const x = (k: number) => -e * (g.w / 2 - (k * g.w) / 4), z = G0 + 0.52 + r * 0.42; top.push([x(r), z], [x(r + 1), z]); } const r: P2[] = e < 0 ? top : top.slice().reverse(); face(m.card, g, [[-g.w / 2, G0 + 0.3], [g.w / 2, G0 + 0.3], ...r], [], 0, col.dark); }
    for (const v of [2.2, WIDE - 2.2]) { turned(m.card, p(U - 0.15, v), base, [[0.2, F], [0.2, F + 0.3], [0.11, F + 0.4], [0.11, G0 - 0.4], [0.24, G0], [0.24, G0 + 0.36]], col.deep, 6, m.ink, [1]); stop(U - 0.3, v - 0.15, U, v + 0.15); }
  }

  /** The case is a cliff of dark pinnacles that fills the transept. */
  function organ() {
    const f = w(MID + 3.85, -0.95, MID - 3.85, -0.95), hw = f.w / 2, deep = 1.6;
    box(m.card, f, -hw, F, hw, 3.6, -deep, 0, col.dark); box(m.card, f, -hw, 3.6, hw, 3.8, -deep, 0.14, col.deep); line(m.ink, f, -hw, 3.8, hw, 3.8, 0.145);
    for (let k = 0; k < 11; k++) { const o: Light = { c: -hw + 0.35 + k * 0.7, half: 0.25, sill: F + 0.4, spring: 2.7, rise: 0.4 }; ribbon(m.card, f, ogive(o, 3), 0.035, 0.012, col.pew); }
    face(m.card, f, oblong(-hw, 3.8, hw, 7.6), [], -0.75, col.deep);
    for (const [c, r, top] of [[-3.05, 0.62, 8.2], [0, 0.85, 9], [3.05, 0.62, 8.2]]) {
      // A tower: pipes between posts, each post with a tall crocketed spirelet, under a canopy.
      box(m.card, f, c - r, 3.8, c + r, 4.3, -0.7, 0.25, col.dark); box(m.card, f, c - r, top - 0.9, c + r, top, -0.7, 0.25, col.dark);
      face(m.card, f, oblong(c - r, 4.3, c + r, top - 0.9), [], -0.3, col.deep);
      const n = r > 0.7 ? 7 : 5; for (let k = 0; k < n; k++) { const s = c + ((k + 0.5) / n - 0.5) * 2 * (r - 0.12), h = 4.3 + 0.25 * (n / 2 - Math.abs(k - (n - 1) / 2)); turned(m.card, spot(f, s, -0.02), base, [[0.03, 4.28], [0.1, h + 0.25], [0.1, top - 0.85]], col.pipe, 7); m.ink.line(at(f, s + 0.1, h + 0.25, -0.02), at(f, s + 0.1, top - 0.9, -0.02)); }
      for (const e of [-1, 0, 1]) { const s = c + e * r; if (e) box(m.card, f, s - 0.08, 3.8, s + 0.08, top, -0.1, 0.34, col.deep); pinnacle(m, spot(f, s, 0.2), base + top - 0.05, e ? 0.13 : 0.2, e ? 1.7 : 2.7, turn, col.deep, e ? 2 : 4); }
      for (let k = 0; k < 3; k++) ribbon(m.card, f, curve({ c: c + ((k + 0.5) / 3 - 0.5) * 2 * r, half: r / 3 - 0.03, sill: 0, spring: top - 0.7, rise: 0.4 }, 3), 0.035, 0.262, col.pew);
    }
    for (const e of [-1, 1]) {
      const [a, b] = e < 0 ? [-2.43, -0.85] : [0.85, 2.43], n = 7;
      for (let k = 0; k < n; k++) { const s = a + ((k + 0.5) / n) * (b - a), h = 6.4 + 0.5 * Math.abs(k - 3) / 3; turned(m.card, spot(f, s, -0.4), base, [[0.03, 3.8], [0.085, 4.1], [0.085, h]], col.pipe, 6); }
      box(m.card, f, a, 6.9, b, 7.5, -0.7, -0.1, col.dark); for (let k = 0; k < 4; k++) pinnacle(m, spot(f, a + ((k + 0.5) / 4) * (b - a), -0.25), base + 7.45, 0.09, k === 1 || k === 2 ? 1.6 : 1.1, turn, col.deep, 2);
    }
    box(m.card, f, -hw, 3.8, hw, 7.4, -deep, -0.76, col.deep);
  }

  /** Pews, the pulpit, the stalls of the choir with their lamps, the font, the eagle and the Leeds Cross. */
  function furniture() {
    const bench = (u: number, v0: number, v1: number, c = col.pew) => { const f = w(u, v1, u, v0), hw = f.w / 2; box(m.card, f, -hw, F, hw, F + 0.95, -0.06, 0, c); box(m.card, f, -hw, F + 0.42, hw, F + 0.48, -0.44, -0.06, c); line(m.ink, f, -hw, F + 0.95, hw, F + 0.95, 0.005); outline(m.fine, f, oblong(-hw + 0.1, F + 0.1, hw - 0.1, F + 0.85), 0.005); for (const s of [v0, v1]) { const e = w(u - 0.02, s, u + 0.5, s); box(m.card, e, -0.26, F, 0.26, F + 1.02, -0.04, 0.04, col.dark); } }; // it faces east, so its back is to the west
    for (let k = 0; k < 12; k++) { const u = 6.1 + k * 1.02; for (const [a, b] of [[1.15, 4.05], [WIDE - 4.05, WIDE - 1.15]]) if (u < 16.6 || a > 5) bench(u, a, b); }
    // The pulpit: a dark cup on a stem, with a stair from the west.
    const c = p(18.9, 1.95);
    turned(m.card, c, base, [[0.62, F], [0.62, F + 0.15], [0.24, F + 0.35], [0.24, F + 1.3], [0.7, F + 1.95], [0.78, F + 2], [0.78, F + 3], [0.9, F + 3.05], [0.9, F + 3.15]], col.dark, 8, m.ink, [1, 5, 6, 7, 8], true, turn + Math.PI / 8);
    for (let k = 0; k < 8; k++) { const a = turn + (k / 8) * 2 * Math.PI, d = 0.72, f: Frame = { o: [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a)], t: [-Math.sin(a), Math.cos(a)], n: [Math.cos(a), Math.sin(a)], z: base }; ribbon(m.card, f, ogive({ c: 0, half: 0.2, sill: F + 2.12, spring: F + 2.55, rise: 0.3 }, 3), 0.03, 0.03, col.pew); }
    { const n = 9, a = 15.6, b = 18.25, step = (b - a) / n, rise = 2.0 / n, v0 = 1.55, v1 = 2.35; for (let k = 0; k < n; k++) { const f = w(a + k * step, v1, a + k * step, v0); face(m.card, f, oblong(-0.4, F + k * rise, 0.4, F + (k + 1) * rise), [], 0, col.dark); flat(rect(a + k * step, v0, a + (k + 1) * step, v1), F + (k + 1) * rise, col.oak); }
      for (const f of [w(a, v0, b, v0), w(b, v1, a, v1)]) { const g = f.w / 2, up = f.t[0] > 0 ? 1 : -1, z = (s: number) => F + ((s * up + g) / (2 * g)) * 2, r: P2[] = [[-g, F], [g, F], [g, z(g) + 0.95], [-g, z(-g) + 0.95]]; block(m.card, f, r, -0.05, 0.02, col.dark, true); outline(m.ink, f, r, 0.026); for (let k = 1; k < 8; k++) { const s = -g + (k / 8) * 2 * g; line(m.fine, f, s, z(s) + 0.1, s, z(s) + 0.85, 0.026); } }
      { const f = w(b, v0, b, v1); face(m.card, f, oblong(-0.4, F, 0.4, F + 2), [], 0, col.dark); }
      stop(a, v0 - 0.05, b, v1 + 0.05); stop(18.2, 1.25, 19.6, 2.65); }
    // The choir: two rows on each side that face each other, red cushions, dark ends with finials, small lamps.
    for (const sg of [-1, 1]) for (const [k, x] of [[0, 1.75], [1, 3.05]]) {
      const v = NC + sg * (x + 0.35), [a, b] = [32.9, 38.2], f = sg < 0 ? w(b, v, a, v) : w(a, v, b, v), hw = f.w / 2, z = F + k * 0.18; // it faces the middle
      box(m.card, f, -hw, F - 0.02, hw, z + 0.02, -1.25, 0.45, col.beam);
      box(m.card, f, -hw, z + 0.01, hw, z + 0.86, 0.36, 0.42, col.pew); box(m.card, f, -hw, z + 0.86, hw, z + 0.93, 0.12, 0.48, col.oak); line(m.ink, f, -hw, z + 0.93, hw, z + 0.93, 0.485); for (let s = -hw + 0.5; s < hw; s += 0.7) outline(m.fine, f, oblong(s - 0.28, z + 0.1, s + 0.28, z + 0.75), 0.425);
      box(m.card, f, -hw, z + 0.01, hw, z + 0.42, -0.75, -0.3, col.pew); box(m.card, f, -hw, z + 0.42, hw, z + 0.5, -0.75, -0.28, col.seat); box(m.card, f, -hw, z + 0.01, hw, z + (k ? 1.5 : 1.0), -0.82, -0.75, col.pew);
      if (k) for (let s = -hw + 0.35; s < hw; s += 0.7) { ribbon(m.card, f, curve({ c: s, half: 0.29, sill: 0, spring: z + 1.15, rise: 0.25 }, 3), 0.025, -0.74, col.dark); turned(m.card, spot(f, s + 0.35, -0.79), base, [[0.05, z + 1.5], [0.09, z + 1.62], [0.01, z + 1.85]], col.dark, 5); }
      for (const s of [-hw, hw]) for (const [d, h] of [[0.38, 1.25], [-0.6, 1.35]]) { box(m.card, f, s - 0.07, F - 0.04, s + 0.07, z + h, d - 0.23, d + 0.13, col.deep); turned(m.card, spot(f, s, d - 0.05), base, [[0.06, z + h], [0.13, z + h + 0.12], [0.05, z + h + 0.22], [0.1, z + h + 0.32], [0.01, z + h + 0.5]], col.deep, 6); }
      for (let i = 0; i < 4; i++) { const o = spot(f, -hw + 0.6 + (i * (2 * hw - 1.2)) / 3, 0.3); turned(m.card, o, base, [[0.05, z + 0.93], [0.015, z + 0.96], [0.015, z + 1.22]], col.brass, 5); turned(m.card, o, base, [[0.09, z + 1.2], [0.055, z + 1.38]], col.lamp, 7); }
      solids.push([[spot(f, -hw - 0.06, -0.85), spot(f, -hw - 0.06, 0.5), spot(f, hw + 0.06, 0.5), spot(f, hw + 0.06, -0.85)]]);
    }
    // The font, on a black, a red and a white step.
    const o = p(2.75, NC), oct = (r: number) => Array.from({ length: 8 }, (_, i): Pt => { const a = turn + Math.PI / 8 + (i / 8) * 2 * Math.PI; return [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)]; });
    [[1.65, 0.16, col.black], [1.35, 0.32, col.red], [1.05, 0.48, col.white]].forEach(([r, z, c], i) => { const ring = oct(r as number); m.card.cap([ring], base + F + (z as number), c as Color); ring.forEach((a, k) => { const f = wall(a, ring[(k + 1) % 8], base); face(m.card, f, oblong(-f.w / 2, F + 0.16 * i - 0.02, f.w / 2, F + (z as number)), [], 0, c as Color); line(m.ink, f, -f.w / 2, F + (z as number), f.w / 2, F + (z as number), 0.004); }); floors.push({ poly: [ring], z: base + F + (z as number) }); });
    turned(m.card, o, base + F + 0.48, [[0.6, 0], [0.6, 0.08], [0.32, 0.1], [0.32, 0.55]], col.marble, 8, m.ink, [1], false, turn + Math.PI / 8);
    for (const a of oct(0.46)) turned(m.card, a, base + F + 0.48, [[0.07, 0.08], [0.05, 0.14], [0.05, 0.5], [0.08, 0.57]], col.black, 6);
    turned(m.card, o, base + F + 0.48, [[0.3, 0.52], [0.54, 0.56], [0.6, 0.62], [0.6, 0.92], [0.66, 0.96], [0.66, 1.04], [0.5, 1.12], [0.1, 1.2]], col.marble, 8, m.ink, [2, 3, 4, 5], true, turn + Math.PI / 8);
    solids.push([oct(0.65)]);
    // The brass eagle beside it.
    const l = p(2.6, 8.4); turned(m.card, l, base + F, [[0.34, 0], [0.34, 0.08], [0.1, 0.25], [0.07, 0.8], [0.14, 0.9], [0.07, 1], [0.07, 1.25], [0.13, 1.32], [0.15, 1.5], [0.08, 1.68], [0.09, 1.76], [0.01, 1.84]], col.brass, 8, m.fine, [1, 4]);
    for (const e of [-1, 1]) for (const back of [-1, 1]) quad(m.card, [...at({ o: l, t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z: base + F }, 0, 1.35, 0)], at({ o: l, t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z: base + F }, e * 0.36, 1.45, 0.05), at({ o: l, t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z: base + F }, e * 0.42, 1.85, 0.12), at({ o: l, t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z: base + F }, e * 0.08, 1.6, 0.02), col.brass, at({ o: l, t: [-Math.sin(turn), Math.cos(turn)], n: [Math.cos(turn), Math.sin(turn)], z: base + F }, e * 0.2, 1.5, back * 4));
    cross();
  }

  /** Stones of the tenth century, put together again: a tapering shaft with a wheel for its head. */
  function cross() {
    const u = X1 + 2.5 * ((47 - X1) / 4), f = w(u - 1, 0, u + 1, 0), c = p(u, 0), z = base + F, r = Math.SQRT2, a = turn + Math.PI / 4;
    turned(m.card, c, z, [[0.33 * r, 0], [0.31 * r, 0.62], [0.27 * r, 0.66], [0.26 * r, 1.35], [0.24 * r, 1.4], [0.235 * r, 1.95], [0.22 * r, 2], [0.21 * r, 2.5], [0.195 * r, 2.53], [0.19 * r, 2.95], [0.17 * r, 2.98], [0.16 * r, 3.35]], col.cross, 4, m.ink, [1, 3, 5, 7, 9, 11], true, a);
    const H0 = F + 3.68, hole = [0, 1, 2, 3].map((k) => { const t = Math.PI / 4 + (k * Math.PI) / 2; return disc(0.23 * Math.cos(t), H0 + 0.23 * Math.sin(t), 0.1, 6); }), wheel = disc(0, H0, 0.42, 20);
    face(m.card, f, wheel, hole, 0.08, col.cross); face(m.card, f, wheel, hole, -0.08, col.cross, true);
    wheel.forEach((x, i) => { const y = wheel[(i + 1) % 20], k = 3; quad(m.card, at(f, ...x, -0.08), at(f, ...y, -0.08), at(f, ...y, 0.08), at(f, ...x, 0.08), col.cross, at(f, x[0] * k, H0 + (x[1] - H0) * k, 0)); });
    for (const h of hole) { lining(m.card, f, [...h, h[0]], -0.08, 0.08, col.cross, [(h[0][0] + h[3][0]) / 2, (h[0][1] + h[3][1]) / 2]); for (const d of [0.085, -0.085]) outline(m.ink, f, h, d); }
    for (const d of [0.085, -0.085]) { outline(m.ink, f, wheel, d); outline(m.ink, f, disc(0, H0, 0.1, 8), d); }
    // Knots and figures on the faces, as a few lines.
    for (let k = 0; k < 4; k++) { const t = turn + (k * Math.PI) / 2, n: Pt = [Math.cos(t), Math.sin(t)], g: Frame = { o: c, t: [-n[1], n[0]], n, z }; for (const [z0, d, s] of [[0.75, 0.275, 0.18], [1.45, 0.25, 0.16], [2.06, 0.23, 0.14], [2.58, 0.205, 0.12]]) { for (const e of [0, Math.PI]) outline(m.fine, g, Array.from({ length: 9 }, (_, i): P2 => [s * 0.7 * Math.sin((i / 8) * 2 * Math.PI + e), z0 + (i / 8) * 0.36]), d + 0.012, false); } }
    stop(u - 0.36, -0.36, u + 0.36, 0.36);
  }

  // The line of the inside, from the east jamb of the door round to the west one, for the solid part round it.
  const g = grow(apse, -T), jamb = DOOR.half, a = X0 + 1.2, b = X1 - 1.2, n = 24.2 - T, loc = (l: [number, number][]) => l.map(([u, v]) => p(u, v));
  const bay = [...loc([[MID + jamb, n], [b, n], [b, 15.4], [MID + 2.2, 15.4], [MID + 2.2, N0 + 0.4], [X1 - T, N0 + 0.4], [X1 - T, N0], [E1, N0], [E1, NC + 4.15], [E1 + 0.9, NC + 4.15]]), g[2], g[1], ...loc([[E1 + 0.9, NC - 4.15], [E1, NC - 4.15], [E1, S0], [X1 + H, S0], [X1 + H, -H], [X1 - T, -H], [X1 - T, -0.95], [X0 + T, -0.95], [X0 + T, -H], [X0 - H, -H], [X0 - H, S0], [W0, S0], [W0, N0], [X0 + T, N0], [X0 + T, N0 + 0.4], [MID - 2.2, N0 + 0.4], [MID - 2.2, 15.4], [a, 15.4], [a, n], [MID - jamb, n]])];
  return { m, floors, solids, bay };
}

/** Blinds between the inner and the outer walls, for the shadows: see those of the Town Hall. */
export function blinds(m: Sheet, p: (u: number, v: number) => Pt, base: number) {
  const c = col.deep, q = (u: number, v: number, z: number) => [...p(u, v), base + z], eye = q(25, 5, -40);
  const lid = (u0: number, v0: number, z0: number, u1: number, v1: number, z1: number) => quad(m, q(u0, v0, z0), q(u1, v0, z0), q(u1, v1, z1), q(u0, v1, z1), c, eye);
  // Upright ones look east or north. They stand between the two panes of each window.
  const up = (u: number, v0: number, v1: number, z: number, foot = 0) => quad(m, q(u, v0, foot), q(u, v1, foot), q(u, v1, z), q(u, v0, z), c, q(u + 5, v0, 1)), north = (v: number, u0: number, u1: number, z: number) => quad(m, q(u0, v, 0), q(u1, v, 0), q(u1, v, z), q(u0, v, z), c, q(u0, v + 5, 1));
  for (const [u0, u1] of [[0.6, X0], [X1, 46.4]]) { lid(u0, 0, 13.2, u1, NC, 17.4); lid(u0, NC, 17.4, u1, WIDE, 13.2); lid(u0, -3.9, 11.7, u1, 0, 13.2); lid(u0, WIDE, 13.2, u1, 14.5, 11.7); north(-3.875, u0, u1, 11.7); }
  lid(X0, -8, 14.4, X1, NC, 14.4); lid(X0, NC, 14.4, X1, 14.8, 14.4); north(-8.175, X0 + 0.5, X1 - 0.5, 14.4);
  up(0.425, -3.9, 0, 11.7); up(0.425, 0, WIDE, 13); up(0.425, WIDE, 14.5, 11.7); up(X0 + 0.425, -8.1, -0.5, 14.4); up(X0 + 0.425, 11.2, 14.8, 14.4, 8.6); up(X0 + 0.8, 14.8, 23.6, 13.7); lid(X0 + 0.8, 14.8, 13.7, X1 - 0.8, 23.6, 13.7); lid(46.4, 0.5, 13.6, 49.8, 10.2, 13.6);
}
