// Inside Leeds Town Hall: the vestibule under the tower, and the Victoria Hall.
// The hall is 161 feet long with its recess, 72 wide and 75 high, in five bays with double Corinthian columns, and its north end is
// semicircular (Imperial Gazetteer, 1870-72). The listing gives the barrel vault with painted panels, the south gallery that fills two bays,
// and the three pairs of doors. Colours and ornament follow photographs of the scheme by J. D. Crace, 1894 (thornber.net, Geograph 316937, 3649549).
// The organ is by Gray and Davison, 1859, to a design by Smart and Spark. Its case is by Brodrick.
// The mottoes, and which one is at which end, are from the Leeds Libraries site Discovering Leeds. Its list goes round the walls.
// Queen Victoria, 1858, is 8 feet 6 inches high; she and Albert are by Matthew Noble, and face each other across the vestibule.
// Guessed: the bay of each motto on the long walls, which side each statue is on, the size of the vestibule (it fits under the tower),
// the sizes of the parts of the organ, the seats, and the lanterns, of which there are two to each rib.
// The gallery and the balconies can be seen but not reached: their stairs are in the corridors, which are not built.
import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { Letters } from "../city/letters.ts";
import { Sheet } from "../city/mesh.ts";
import type { Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, column, line, pilaster, type Sheets, spot, steps, urn, type Wall } from "./classical.ts";
import type { Room } from "./index.ts";
import { at, block, clip, disc, face, oblong, outline, type P2, run, turned, wall } from "./kit.ts";
import { arc, figure, lining, quad, shell, tri } from "./room.ts";

const col = {
  cream: new Color("#fbf2da"), buff: new Color("#fbeecb"), trim: new Color("#fffaec"), maroon: new Color("#b3695c"), red: new Color("#c0776a"), gold: new Color("#e0be74"), marble: new Color("#d89c86"), green: new Color("#a8bba0"), dark: new Color("#7b8a86"),
  teal: new Color("#bfdcd5"), blue: new Color("#93b6c4"), night: new Color("#76899f"), white: new Color("#fffdf6"), oak: new Color("#b98660"), pane: new Color("#a9c2c4"), glass: new Color("#8f9b99"), seat: new Color("#c67468"), bench: new Color("#8d9fc0"), boards: new Color("#e6c99a"), granite: new Color("#c9a79a"),
  tile: ["#cfae87", "#b98a72", "#f0dcb0", "#9fb8ae", "#8496ad", "#c98f74"].map((c) => new Color(c)), curtain: new Color("#7d7f92"), words: new Color("#5d4a42"),
};
const stone = { stone: col.marble, trim: col.gold }, white = { stone: col.white, trim: col.gold };

/** Heights above the forecourt, like those of the outside: the floor, the top of the columns, and the springing of the vault. */
export const F = 3.8;
const TOP = 15.4, SPRING = 16.9;
/** The hall: half its width, its two ends, the radius of the vault and of its ribs, and first that of the arch to the recess. */
export const ARCH = 7.6;
const X = 10.95, V0 = 25.6, V1 = 62.2, BAY = (V1 - V0) / 5, R = 10.1, RIB = 9.35, DEEP = 64.7;
/** The vestibule: its middle, half its side, the radius of its arches, the springing, and its two ends. */
const Q = { v: 15.4, a: 5.2, r: 4.3, top: 9.7, spring: 10.9, south: 7.9, north: 23.2 };
/** The three pairs of doors, in a line through both rooms. */
export const DOORS = { at: [-2.75, 0, 2.75], half: 0.95, top: 7.6 };
/** The round windows high in the side walls. The outside has the same. */
export const LUNETTE = { at: [0, 1, 2, 3, 4].map((i) => V0 + (i + 0.5) * BAY), r: 1.95, z: 17.6 };

const WEST = ["IN UNION IS STRENGTH", "HONESTY IS THE BEST POLICY", "AVSPICIVM MELIORIS AEVI", "TRIAL BY JURY", "LABOR OMNIA VINCIT"];
const EAST = ["DEO REGI PATRIAE", "MAGNA CHARTA", "GOODWILL TOWARDS MEN", "FORWARD", "WEAVE TRUTH WITH TRUST"]; // from the south

/**
 * Blinds between the rooms and the outer walls, which nobody sees. Shadows are drawn from the faces that look away from the sun,
 * so without these the sun would come in through the walls whenever the rooms themselves are not drawn.
 */
export function blinds(m: Sheet, p: (u: number, v: number) => Pt, B: number) {
  const c = col.dark, up = (a: Pt, b: Pt, z0: number, z1: number) => { const g = wall(p(...a), p(...b), B); face(m, g, oblong(-g.w / 2, z0, g.w / 2, z1), [], 0, c); };
  const lid = (u0: number, v0: number, u1: number, v1: number, z: number) => m.cap([[p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)]], B + z, c, true);
  up([-9.95, 7.6], [-9.95, 24.4], F, 17.2); lid(-9.95, 7.6, -9.1, 24.4, 17.2); up([-9.1, 7.6], [-9.1, 24.4], 17.2, 24); lid(-9.1, 7.6, 9.1, 24.4, 24); up([9.1, 7.6], [-9.1, 7.6], 8, 24);
  lid(9.1, 7.6, 9.95, 24.4, 17.2); up([-12.9, 24.6], [-12.9, 62.9], F, 24.55); // Over the vault, two slopes just under the roof.
  for (const e of [-1, 1]) { const a = [...p(e * 12.9, 24.6), B + 24.5], b = [...p(e * 12.9, 62.9), B + 24.5], t = [...p(0, 62.9), B + 29.4], o = [...p(0, 24.6), B + 29.4]; quad(m, a, b, t, o, c, [...p(0, 44), B]); }
  up([-10.8, 63.1], [-10.8, 75.8], F, 25); lid(-10.8, 63.1, 10.8, 75.8, 25);
}

export function victoriaHall(p: (u: number, v: number) => Pt, B: number, turn: number, roman: Font) {
  const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), near: new Sheet() }, letters = new Letters(roman), floors: Floor[] = [], solids: Poly[] = [];
  const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), B), q = (u: number, v: number, z: number) => [...p(u, v), B + z];
  /** Card over a piece of floor or ceiling. */
  const flat = (r: Pt[], z: number, c: Color, down = false) => { if (r.length > 2) m.card.cap([r.map(([u, v]) => p(u, v))], B + z, c, down); };
  const ring = (u: number, v: number, r: number, n = 32): Pt[] => Array.from({ length: n }, (_, i) => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);
  const rect = (u0: number, v0: number, u1: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

  vestibule();
  passages();
  walls();
  vault();
  ends();
  recess();
  stage();
  organ();
  gallery();
  furniture();

  const apse = (sg: number, r: number) => arc(0, 0, r, Math.PI / 2, -Math.PI / 2, 12).map(([x, y]): Pt => [sg * (Q.a + x), Q.v + y]);
  const half = (sg: number): Pt[] => [[sg * Q.r, Q.south], [sg * Q.r, Q.v - Q.a], [sg * Q.a, Q.v - Q.a], ...apse(sg, Q.r).reverse(), [sg * Q.a, Q.v + Q.a], [sg * Q.r, Q.v + Q.a], [sg * Q.r, Q.north], [sg * 3.75, Q.north], [sg * 3.75, V0]];
  const side = (sg: number): Pt[] => [[sg * X, V0], [sg * X, V1], [sg * ARCH, V1], ...arc(0, DEEP, ARCH, 0, Math.PI / 2, 8).map(([x, y]): Pt => [sg * x, y])];
  const entry: Pt[] = [...half(-1), ...half(1).reverse()], room: Pt[] = [...side(-1), ...side(1).reverse().slice(1)];
  const rooms: Room[] = [{ name: "Victoria Hall", poly: room.map(([u, v]) => p(u, v)) }, { name: "Town Hall", poly: entry.map(([u, v]) => p(u, v)) }];
  return {
    m, floors, solids, rooms,
    /** The line of the rooms inside the block, from the west jamb of the front doors round to the east one. */
    bay: [...half(-1), ...side(-1), ...side(1).reverse().slice(1), ...half(1).reverse()],
  };

  // --- The vestibule ------------------------------------------------------------------

  function vestibule() {
    const { v, a, r, top, spring, south, north } = Q, eye = q(0, v, 8), N = 12, C = 9;
    const sidesOf = [f([-a, v - a], [-a, v + a]), f([-a, v + a], [a, v + a]), f([a, v + a], [a, v - a]), f([a, v - a], [-a, v - a])]; // west, north, east, south
    const entab = (g: Wall, s0: number, s1: number, d: number, ends = true) => {
      run(m.card, g, s0, s1, [[0, top], [d, top], [d, top + 0.3], [0, top + 0.31]], col.trim, m.ink, ends);
      run(m.card, g, s0, s1, [[0, top + 0.3], [d - 0.04, top + 0.3], [d - 0.04, top + 0.75], [0, top + 0.76]], col.teal, undefined, ends);
      run(m.card, g, s0, s1, [[0, top + 0.75], [d, top + 0.78], [d + 0.25, top + 1], [d + 0.25, spring], [0, spring]], col.trim, m.ink, ends);
      for (let s = s0 + 0.12; s < s1; s += 0.24) outline(m.fine, g, oblong(s - 0.07, top + 0.42, s + 0.07, top + 0.64), d - 0.03);
    };
    sidesOf.forEach((g, i) => {
      // A round arch in each side, under a half circle that carries the dome.
      face(m.card, g, [[-a, F - 0.1], [a, F - 0.1], ...arc(0, spring, a, 0, Math.PI, N)], [[[-r, F - 0.05], [r, F - 0.05], ...arc(0, spring, r, 0, Math.PI, C * 2 + 1)]], 0, col.trim);
      for (const x of [r + 0.12, r + 0.5, a - 0.12]) outline(m.ink, g, arc(0, spring, x), 0.006, false);
      for (const e of [-1, 1]) { pilaster(m, g, e * (r + 0.42), F, top, 0.33, 0.16, white, 4); entab(g, e > 0 ? r : -a, e > 0 ? a : -r, 0.24); }
      const key: P2[] = [[-0.2, spring + r - 0.02], [0.2, spring + r - 0.02], [0.27, spring + a - 0.02], [-0.27, spring + a - 0.02]];
      block(m.card, g, key, 0, 0.22, col.gold); outline(m.ink, g, key, 0.225);
      if (i % 2 === 0) return;
      // North and south: a short barrel with a row of coffers.
      const deep = i === 1 ? north - v - a : v - a - south, up = (e: number): P2[] => [[e * r, F - 0.05], [e * r, top]];
      for (const e of [-1, 1]) {
        lining(m.card, g, up(e), -deep, 0, col.red, [0, 6]); lining(m.card, g, [[e * r, top], [e * r, spring]], -deep, 0, col.trim, [0, 6]);
const [lo, hi] = i === 1 ? [v + a, north] : [south, v - a], k = e < 0 ? f([-r, lo], [-r, hi]) : f([r, hi], [r, lo]);
        entab(k, -k.w / 2, k.w / 2, 0.1, false);
      }
      const on = arc(0, spring, r, 0, Math.PI, C * 2 + 1);
      lining(m.card, g, on, -deep, 0, col.trim, [0, spring]);
      for (let k = 0; k < C; k++) for (const [w, d, c] of [[0.42, 0.02, col.teal], [0.26, 0.035, col.dark], [0.17, 0.05, col.gold]] as const) {
        const [s, z] = [(on[2 * k + 1][0] + on[2 * k + 2][0]) / 2, (on[2 * k + 1][1] + on[2 * k + 2][1]) / 2], l = Math.hypot(s, z - spring), n: P2 = [-s / l, -(z - spring) / l], t: P2 = [-n[1], n[0]], c0: P2 = [s + n[0] * d, z + n[1] * d];
        const P = (x: number, y: number) => at(g, c0[0] + t[0] * x, c0[1] + t[1] * x, -deep / 2 + y);
        quad(m.card, P(-w, -w), P(w, -w), P(w, w), P(-w, w), c, at(g, 0, spring, -deep / 2));
        if (c === col.teal) for (const [x, y] of [[-w, -w], [w, -w], [w, w], [-w, w]].map((_, j, l4) => [l4[j], l4[(j + 1) % 4]])) m.ink.line(P(x[0], x[1]), P(y[0], y[1]));
      }
    });

    // The end walls. The south one holds the front doors, the north one a screen of glass.
    for (const [g, screen] of [[f([r, south], [-r, south]), false], [f([-r, north], [r, north]), true]] as const) {
      const holes = DOORS.at.map((s) => oblong(s - DOORS.half, F - 0.05, s + DOORS.half, DOORS.top));
      face(m.card, g, [[-r, F - 0.1], [r, F - 0.1], ...arc(0, spring, r, 0, Math.PI, C * 2 + 1)], holes, 0, screen ? col.trim : col.red);
      for (const h of holes) outline(m.ink, g, h, 0.01);
      for (const s of [-4.02, -1.375, 1.375, 4.02]) pilaster(m, g, s, F, DOORS.top + 0.2, 0.2, 0.1, white, 2);
      box(m.card, g, -r, DOORS.top + 0.2, r, DOORS.top + 0.6, 0, 0.2, col.trim); line(m.ink, g, -r, DOORS.top + 0.2, r, DOORS.top + 0.2, 0.205); line(m.ink, g, -r, DOORS.top + 0.6, r, DOORS.top + 0.6, 0.205);
      if (screen) {
        // Upright panes, and a fan of them in the arch.
        const T = DOORS.top + 0.6, xs = [-4.2, -3.1, -1.7, -0.57, 0.57, 1.7, 3.1, 4.2], D = 0.03;
        for (let k = 1; k < xs.length; k++) for (const [a0, b0] of [[T + 0.1, 9.5], [9.7, spring - 0.1]]) { const h = oblong(xs[k - 1] + 0.07, a0, xs[k] - 0.07, b0); face(m.card, g, h, [], D, col.glass); outline(m.ink, g, h, D + 0.01); }
        const small = arc(0, spring, 1.6, 0, Math.PI, 12); face(m.card, g, small, [], D, col.glass); outline(m.ink, g, small, D + 0.01);
        for (const [r0, r1] of [[1.85, 2.95], [3.07, 4.1]]) for (let k = 0; k < 8; k++) { const a0 = (k / 8) * Math.PI + 0.03, a1 = ((k + 1) / 8) * Math.PI - 0.03, h = [...arc(0, spring, r1, a0, a1, 2), ...arc(0, spring, r0, a1, a0, 2)]; face(m.card, g, h, [], D, col.glass); outline(m.ink, g, h, D + 0.01); }
      } else {
        // Two gilt owls beside a fleece, over the doors.
        const z = 9;
        outline(m.ink, g, [[-3.9, z - 0.55], [3.9, z - 0.55], [3.9, spring - 0.1], [-3.9, spring - 0.1]], 0.01);
        for (const e of [-1, 1]) {
          const bird: P2[] = [[-0.26, z], [0.26, z], [0.36, z + 0.5], [0.3, z + 0.95], [0.34, z + 1.4], [0.12, z + 1.26], [-0.12, z + 1.26], [-0.34, z + 1.4], [-0.3, z + 0.95], [-0.36, z + 0.5]].map(([s, y]): P2 => [s + e * 1.5, y]);
          block(m.card, g, bird, 0, 0.12, col.gold); outline(m.ink, g, bird, 0.125);
          for (const b of [-0.13, 0.13]) { face(m.card, g, disc(e * 1.5 + b, z + 1.05, 0.08, 8), [], 0.13, col.dark); }
        }
        const fleece: P2[] = [[-0.5, z + 0.25], [-0.42, z - 0.1], [-0.3, z + 0.2], [0.3, z + 0.2], [0.42, z - 0.1], [0.5, z + 0.25], [0.66, z + 0.75], [0.42, z + 1], [-0.45, z + 1], [-0.7, z + 0.7]];
        block(m.card, g, fleece, 0, 0.12, col.gold); outline(m.ink, g, fleece, 0.125);
        for (const x of [1.2, 2, 2.8, 3.6]) outline(m.fine, g, arc(0, spring, x, 0.1, Math.PI - 0.1), 0.01, false);
        for (const e of [-1, 1]) outline(m.fine, g, disc(e * 2.9, z + 0.6, 0.45, 12), 0.01);
      }
    }

    // East and west: a round end under half a dome of lozenges.
    for (const sg of [-1, 1]) {
      const A = 16, bow = (rr: number, z: number) => Array.from({ length: A + 1 }, (_, i) => { const t = (i / A - 0.5) * Math.PI; return q(sg * (a + rr * Math.cos(t)), v + rr * Math.sin(t), z); }), see = q(0, v, 6);
      shell(m.card, [bow(r, F - 0.1), bow(r, F + 0.5)], col.dark, see); shell(m.card, [bow(r, F + 0.5), bow(r, top)], col.red, see);
      const band: [number, number, Color][] = [[r, top, col.trim], [r - 0.12, top, col.trim], [r - 0.12, top + 0.3, col.teal], [r - 0.1, top + 0.75, col.trim], [r - 0.32, top + 1, col.trim], [r - 0.32, spring, col.trim], [r, spring, col.trim]];
      shell(m.card, band.map(([rr, z]) => bow(rr, z)), (_, j) => band[j][2], (_, j) => (j === 0 ? see : j === 5 ? q(sg * a, v, 20) : see), m.ink, [1, 2, 3, 4, 5]);
      for (let i = 0; i < 40; i++) { const t = ((i + 0.5) / 40 - 0.5) * Math.PI, w = 0.02, o = (e: number, z: number) => q(sg * (a + (r - 0.13) * Math.cos(t + e)), v + (r - 0.13) * Math.sin(t + e), z); for (const [x, y] of [[-w, w]]) { m.fine.line(o(x, top + 0.42), o(y, top + 0.42)); m.fine.line(o(x, top + 0.62), o(y, top + 0.62)); m.fine.line(o(x, top + 0.42), o(x, top + 0.62)); m.fine.line(o(y, top + 0.42), o(y, top + 0.62)); } }
      const E = 6, on = (i: number, j: number, k = 1) => { const t = (i / A - 0.5) * Math.PI, e = (j / E) * (Math.PI / 2), rr = r * k; return q(sg * (a + rr * Math.cos(e) * Math.cos(t)), v + rr * Math.cos(e) * Math.sin(t), spring + rr * Math.sin(e)); };
      shell(m.card, Array.from({ length: E + 1 }, (_, j) => Array.from({ length: A + 1 }, (_, i) => on(i, j))), col.trim, see);
      for (let j = 0; j < E; j++) for (let i = 0; i < A; i++) {
        if ((i + j) % 2) continue;
        // A lozenge over each pair of cells, so that the ribs run crosswise.
        for (const [k, w, c] of [[0.992, 0.8, col.teal], [0.985, 0.4, col.gold]] as const) {
          const mid = [i + 0.5, j + 0.5], c4 = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([x, y]) => on(Math.max(0, Math.min(A, mid[0] + x * w)), Math.max(0, Math.min(E - 0.15, mid[1] + y * w)), k));
          quad(m.card, c4[0], c4[1], c4[2], c4[3], c, see);
          if (w > 0.5) c4.forEach((x, n) => m.fine.line(x, c4[(n + 1) % 4]));
        }
      }
      // Noble's statues, on polished granite.
      const s = p(sg * (a + 1.9), v), look = turn + (sg > 0 ? Math.PI : 0);
      turned(m.card, s, B, [[1.25, F], [1.25, F + 0.2], [1.02, F + 0.22], [0.95, F + 0.4], [0.95, F + 1.45], [1.08, F + 1.5], [1.08, F + 1.65]], col.granite, 4, m.ink, [1, 3, 4, 5, 6], true, turn + Math.PI / 4);
      figure(m, s, look, B + F + 1.65, 2.59, col.white, sg > 0 ? { crown: true, gown: true } : {});
      const plate = { o: spot({ o: s, t: [-Math.sin(look), Math.cos(look)], n: [Math.cos(look), Math.sin(look)], z: B }, 0, 0.69), t: [-Math.sin(look), Math.cos(look)] as Pt, n: [Math.cos(look), Math.sin(look)] as Pt, z: B };
      letters.write(m.near, plate, sg > 0 ? "QUEEN VICTORIA" : "ALBERT", 1.15, 0.17, F + 1.05, 0.01, col.words);
      if (sg > 0) letters.write(m.near, plate, "1858", 1.1, 0.17, F + 0.78, 0.01, col.words); else letters.write(m.near, plate, "PRINCE CONSORT", 1.15, 0.17, F + 0.78, 0.01, col.words);
      solids.push([rect(sg * (a + 1.9) - 0.9, v - 0.9, sg * (a + 1.9) + 0.9, v + 0.9).map(([x, y]) => p(x, y))]);
    }

    // The corners lean in to a ring. They are parts of a ball that touches the four half circles.
    const S = a * Math.SQRT2, angles: number[] = [];
    for (let i = 0; i < 4; i++) for (let k = 0; k < N; k++) angles.push((i * Math.PI) / 2 + Math.atan(-Math.cos((k / N) * Math.PI)));
    angles.push(angles[0] + 2 * Math.PI);
    const ball = (phi: number, rr: number) => q(rr * Math.cos(phi), v + rr * Math.sin(phi), spring + Math.sqrt(Math.max(0, S * S - rr * rr))), out = (phi: number) => a / Math.max(Math.abs(Math.cos(phi)), Math.abs(Math.sin(phi)));
    shell(m.card, [0, 0.35, 0.7, 1].map((t) => angles.map((phi) => ball(phi, out(phi) + (a - out(phi)) * t))), col.red, eye, m.ink, [0]);
    ["ASIA", "EUROPE", "AMERICA", "AFRICA"].forEach((name, i) => {
      const phi = Math.PI / 4 + (i * Math.PI) / 2, o = p(6.42 * Math.cos(phi), v + 6.42 * Math.sin(phi)), c = p(0, v), l = Math.hypot(c[0] - o[0], c[1] - o[1]), n: Pt = [(c[0] - o[0]) / l, (c[1] - o[1]) / l], g = { o, t: [-n[1], n[0]] as Pt, n, z: B }, h = spring + 3.05;
      block(m.card, g, oblong(-0.62, h - 0.17, 0.62, h + 0.17), -0.1, 0, col.teal, true); outline(m.ink, g, oblong(-0.62, h - 0.17, 0.62, h + 0.17), 0.005);
      letters.write(m.near, g, name, 1.05, 0.25, h, 0.01, col.maroon);
      // Scrolls on the red, close to the ball.
      for (const e of [-1, 1]) for (const [t, w, b] of [[0.5, 0.13, 6.05], [0.78, 0.26, 5.6]]) for (let k = 0; k < 10; k++) { const x = (j: number) => ball(phi + e * (w + 0.09 * t * Math.cos((j / 10) * 2 * Math.PI)), (b + 0.2 * Math.sin((j / 10) * 2 * Math.PI)) * 0.995); m.fine.line(x(k), x(k + 1)); }
    });
    const round = Array.from({ length: 49 }, (_, i) => angles[i]), hoop = (rr: number, z: number) => round.map((phi) => q(rr * Math.cos(phi), v + rr * Math.sin(phi), z)), Z = spring + a;
    shell(m.card, [hoop(a, Z), hoop(a - 0.3, Z + 0.02), hoop(a - 0.3, Z + 0.35), hoop(a - 0.55, Z + 0.5), hoop(a - 0.55, Z + 0.65)], col.trim, q(0, v, 12), m.ink, [1, 2, 3, 4]);
    for (let i = 0; i < 48; i++) { const c = hoop(a - 0.31, Z + 0.1), d = hoop(a - 0.54, Z + 0.46); m.fine.line(c[i], d[i]); }
    // The dome is blue, with gilt stars.
    const D = a - 0.55, bowl = (phi: number, e: number, k = 1) => q(D * k * Math.cos(e) * Math.cos(phi), v + D * k * Math.cos(e) * Math.sin(phi), Z + 0.65 + 2.1 * k * Math.sin(e));
    shell(m.card, [0, 0.12, 0.27, 0.45, 0.7, 1].map((t) => round.map((phi) => bowl(phi, (t * Math.PI) / 2))), col.blue, q(0, v, 12), m.ink, [0]);
    for (let j = 0; j < 6; j++) for (let i = 0, n = 30 - j * 4; i < n; i++) { const phi = ((i + (j % 2) / 2) / n) * 2 * Math.PI, e = 0.12 + j * 0.2, w = 0.055, c = D * Math.cos(e); quad(m.card, bowl(phi - w / c, e, 0.985), bowl(phi, e - w / 3, 0.985), bowl(phi + w / c, e, 0.985), bowl(phi, e + w / 3, 0.985), col.gold, q(0, v, 12)); }
    lantern(0, v, 13.6, Z + 2.7, 0.62);

    // Minton's tiles: a round of palm leaves in a square with a key border.
    flat(entryFloor(), F, col.tile[0]);
    const sq = (h: number, z: number, c: Color) => flat(rect(-h, v - h, h, v + h), F + z, c);
    sq(4.35, 0.006, col.tile[1]); sq(3.55, 0.012, col.tile[3]); sq(3.35, 0.018, col.tile[2]); sq(3.05, 0.024, col.tile[1]);
    for (const [rr, z, c] of [[2.95, 0.03, col.tile[2]], [2.15, 0.036, col.tile[3]], [1.95, 0.042, col.tile[4]], [0.75, 0.048, col.tile[5]], [0.45, 0.054, col.tile[2]]] as const) { const o = ring(0, v, rr); flat(o, F + z, c); o.forEach((x, i) => m.ink.line(q(...x, F + z + 0.004), q(...o[(i + 1) % 32], F + z + 0.004))); }
    for (let k = 0; k < 8; k++) { const a0 = (k / 8) * 2 * Math.PI, P = (rr: number, e: number): Pt => [rr * Math.cos(a0 + e), v + rr * Math.sin(a0 + e)]; flat([P(0.85, 0), P(1.3, -0.3), P(1.8, -0.16), P(1.88, 0), P(1.8, 0.16), P(1.3, 0.3)], F + 0.048, col.tile[2]); for (const e of [-0.2, -0.1, 0, 0.1, 0.2]) m.fine.line(q(...P(0.95, 0), F + 0.053), q(...P(1.75, e * 0.8), F + 0.053)); }
    for (let k = 0; k < 24; k++) { const a0 = (k / 24) * 2 * Math.PI; flat(ring(2.55 * Math.cos(a0), v + 2.55 * Math.sin(a0), 0.2, 6), F + 0.036, k % 2 ? col.tile[5] : col.tile[3]); }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 11; k++) {
      const c = Math.cos((i * Math.PI) / 2), s = Math.sin((i * Math.PI) / 2), P = (x: number, y: number): Pt => [c * x - s * y, v + s * x + c * y], o = -3.95 + k * 0.72;
      flat([P(o, 3.68), P(o + 0.6, 3.68), P(o + 0.6, 4.22), P(o + 0.2, 4.22), P(o + 0.2, 3.9), P(o + 0.32, 3.9), P(o + 0.32, 4.1), P(o + 0.48, 4.1), P(o + 0.48, 3.8), P(o, 3.8)], F + 0.012, col.tile[2]);
    }
    floors.push({ poly: [entryFloor().map(([x, y]) => p(x, y))], z: B + F });
    // The Prince and Princess of Wales, beside the doors.
    for (const e of [-1, 1]) { const s = p(e * 3.72, south + 0.62); turned(m.card, s, B, [[0.42, F], [0.42, F + 0.12], [0.3, F + 0.16], [0.3, F + 1.15], [0.38, F + 1.2], [0.38, F + 1.28]], col.granite, 4, m.ink, [1, 5], true, turn + Math.PI / 4); turned(m.card, s, B, [[0.1, F + 1.28], [0.09, F + 1.4], [0.27, F + 1.55], [0.24, F + 1.75], [0.08, F + 1.83], [0.08, F + 1.88], [0.12, F + 1.98], [0.11, F + 2.12], [0.02, F + 2.2]], col.white, 9, m.fine, [3]); }
  }
  function entryFloor(): Pt[] {
    const { v, a, r, south, north } = Q, bow = (sg: number): Pt[] => arc(0, 0, r, -Math.PI / 2, Math.PI / 2, 16).map(([x, y]) => [sg * (a + x), v + sg * y]);
    return [[-r, south], [r, south], [r, v - a], [a, v - a], ...bow(1), [a, v + a], [r, v + a], [r, north], [-r, north], [-r, v + a], [-a, v + a], ...bow(-1), [-a, v - a], [-r, v - a]];
  }

  /** The ways through the front wall and through the screen, with their doors folded back. */
  function passages() {
    for (const e of [-1, 1]) for (const [v0, v1] of [[7.4, Q.south], [Q.north, V0]]) solids.push([rect(e * 1.375 - 0.42, v0, e * 1.375 + 0.42, v1).map(([x, y]) => p(x, y))]); // between the doors
    for (const s of DOORS.at) for (const [v0, v1, g, c] of [[7.4, Q.south, f([-9, 7.4], [9, 7.4]), col.trim], [Q.north, V0, f([-9, Q.north], [9, Q.north]), col.buff]] as const) {
      const h = DOORS.half, deep = v1 - v0;
      lining(m.card, g, [[s - h, F - 0.05], [s - h, DOORS.top], [s + h, DOORS.top], [s + h, F - 0.05]], -deep, 0, c, [s, 5]);
      flat(rect(s - h, v0, s + h, v1), F + 0.003, col.tile[1]); floors.push({ poly: [rect(s - h, v0 - 1, s + h, v1 + 0.1).map(([x, y]) => p(x, y))], z: B + F });
      for (const e of [-1, 1]) {
        const D = 0.05, from = v0 < 10 ? Q.south - 0.05 : V0 - 0.05, u = s + e * (h - 0.03), leaf = e > 0 ? f([u, from + h - 0.05], [u, from]) : f([u, from], [u, from + h - 0.05]); // faces the way through
        box(m.card, leaf, -leaf.w / 2, F + 0.02, leaf.w / 2, DOORS.top - 0.1, -D, 0, col.oak);
        for (const dd of [0.006, -D - 0.006]) { outline(m.ink, leaf, oblong(-leaf.w / 2, F + 0.02, leaf.w / 2, DOORS.top - 0.1), dd); outline(m.fine, leaf, oblong(-0.3, F + 0.3, 0.3, F + 1.3), dd); outline(m.fine, leaf, oblong(-0.3, F + 1.5, 0.3, DOORS.top - 0.35), dd); }
      }
    }
  }

  // --- The hall -----------------------------------------------------------------------

  /** A lantern of white glass with gilt ribs, on a rod from the ceiling. */
  function lantern(u: number, v: number, z: number, top: number, r: number) {
    const c = p(u, v);
    turned(m.card, c, B + z, [[0.04, -r * 1.25], [r * 0.55, -r * 0.95], [r * 0.95, -r * 0.1], [r, r * 0.35], [r * 0.7, r * 0.75], [r * 0.3, r]], col.white, 8, m.ink, [1, 2, 3, 4], true);
    turned(m.card, c, B + z, [[r * 1.02, r * 0.28], [r * 1.1, r * 0.33], [r * 1.1, r * 0.42], [r * 0.95, r * 0.47]], col.gold, 8);
    turned(m.card, c, B + z, [[r * 0.32, r * 0.96], [r * 0.12, r * 1.3], [0.035, r * 1.6], [0.035, top - z]], col.gold, 6);
    turned(m.card, c, B + z, [[0.02, -r * 1.55], [0.1, -r * 1.4], [0.05, -r * 1.2]], col.gold, 6);
  }

  function walls() {
    flat([[-X, V0], [X, V0], [X, V1], [ARCH, V1], [-ARCH, V1], [-X, V1]], F, col.tile[0]);
    flat(rect(-8.9, V0 + 0.6, 8.9, 51), F + 0.006, col.tile[2]); flat(rect(-8.6, V0 + 0.9, 8.6, 50.4), F + 0.012, col.tile[5]); flat(rect(-1.1, V0 + 0.9, 1.1, 50.4), F + 0.018, col.maroon);
    floors.push({ poly: [rect(-X, V0, X, V1).map(([x, y]) => p(x, y))], z: B + F });
    for (const sg of [-1, 1]) {
      const g = sg < 0 ? f([-X, V0], [-X, V1]) : f([X, V1], [X, V0]), S = (v: number) => (v - (V0 + V1) / 2) * -sg; // along the wall
      face(m.card, g, oblong(-g.w / 2, F - 0.1, g.w / 2, SPRING), [], 0, col.buff);
      for (let i = 0; i <= 5; i++) {
        // Pairs of columns on a pedestal, with the entablature stepping out over them. Half a pair's room at each end.
        const v = V0 + i * BAY, [a, b] = [Math.max(V0, v - 1.3), Math.min(V1, v + 1.3)], at2 = i === 0 ? [v + 0.67] : i === 5 ? [v - 0.67] : [v - 0.65, v + 0.65], [s0, s1] = [Math.min(S(a), S(b)), Math.max(S(a), S(b))];
        block(m.card, g, oblong(s0, F, s1, F + 2), 0, 1.6, col.trim); face(m.card, g, oblong(s0 + 0.15, F + 0.45, s1 - 0.15, F + 1.65), [], 1.61, col.green); outline(m.ink, g, oblong(s0 + 0.15, F + 0.45, s1 - 0.15, F + 1.65), 1.615);
        flatOn(g, s0, s1, 0, 1.6, F + 2, col.trim); outline(m.ink, g, oblong(s0, F, s1, F + 2), 1.606);
        for (const y of [0.3, 1.8]) line(m.ink, g, s0, F + y, s1, F + y, 1.606);
        for (const w of at2) { shaft(p(sg * 9.98, w), F + 2, 0.45); pilaster(m, g, S(w), F + 2, TOP, 0.4, 0.14, stone, 0); }
        entablature(g, s0, s1, 1.5); solids.push([[spot(g, s0, 0), spot(g, s0, 1.6), spot(g, s1, 1.6), spot(g, s1, 0)]]);
        if (i === 5) continue;
        const [c, d] = [Math.min(S(v + 1.3), S(v + BAY - 1.3)), Math.max(S(v + 1.3), S(v + BAY - 1.3))], mid = (c + d) / 2;
        block(m.card, g, oblong(c, F, d, F + 2), 0, 0.14, col.trim); face(m.card, g, oblong(c + 0.1, F + 0.45, d - 0.1, F + 1.65), [], 0.15, col.green); outline(m.ink, g, oblong(c + 0.1, F + 0.45, d - 0.1, F + 1.65), 0.155); flatOn(g, c, d, 0, 0.14, F + 2, col.trim); line(m.ink, g, c, F + 2, d, F + 2, 0.145);
        entablature(g, c, d, 0.28);
        // A panel with a border, and a motto over it.
        for (const x of [0.35, 0.6]) outline(m.ink, g, oblong(c + x, F + 2.3 + x, d - x, F + 9.6 - x), 0.01);
        ribbonFrame(g, c + 0.35, F + 2.65, d - 0.35, F + 9.25);
        block(m.card, g, oblong(c + 0.25, F + 9.85, d - 0.25, F + 10.85), 0, 0.06, col.gold); face(m.card, g, oblong(c + 0.35, F + 9.95, d - 0.35, F + 10.75), [], 0.07, col.maroon); outline(m.ink, g, oblong(c + 0.25, F + 9.85, d - 0.25, F + 10.85), 0.075);
        letters.write(m.near, { ...g, o: spot(g, mid) }, (sg < 0 ? WEST : EAST)[i], d - c - 1, 0.62, F + 10.35, 0.085, col.trim);
        if (i > 1) { doorway(g, mid, F + 4.7, 1.35, 2.7, col.trim, 0.02); if (i < 4) balcony(g, mid); }
        if (i > 0 && i < 4) doorway(g, mid, F, 1.7, 3.1, col.oak, 0.16);
      }
    }
  }
  /** A marble column with a gilt head. The underside of its top stone shows from the floor. */
  function shaft(c: Pt, z0: number, r: number) {
    column(m, c, B, z0, TOP, r, stone, turn, 12);
    m.card.cap([Array.from({ length: 4 }, (_, i): Pt => { const a = turn + Math.PI / 4 + (i * Math.PI) / 2, d = 1.3 * r * Math.SQRT2; return [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a)]; })], B + TOP - r * 2.3 * 0.13, col.gold, true);
  }
  /** The top of something that stands out from a wall. */
  function flatOn(g: Wall, s0: number, s1: number, d0: number, d1: number, z: number, c: Color, down = false) { m.card.cap([[spot(g, s0, d0), spot(g, s1, d0), spot(g, s1, d1), spot(g, s0, d1)]], g.z + z, c, down); }
  function ribbonFrame(g: Wall, s0: number, z0: number, s1: number, z1: number) {
    const w = 0.2;
    for (const r of [oblong(s0, z0, s1, z0 + w), oblong(s0, z1 - w, s1, z1), oblong(s0, z0 + w, s0 + w, z1 - w), oblong(s1 - w, z0 + w, s1, z1 - w)]) face(m.card, g, r, [], 0.006, col.maroon);
  }
  function entablature(g: Wall, s0: number, s1: number, d: number, ends = d > 1) {
    const far = d > 1;
    run(m.card, g, s0, s1, [[0, TOP], [d, TOP], [d, TOP + 0.4], [0, TOP + 0.41]], col.trim, m.ink, ends);
    run(m.card, g, s0, s1, [[0, TOP + 0.4], [d - 0.05, TOP + 0.4], [d - 0.05, TOP + 0.95], [0, TOP + 0.96]], col.maroon, undefined, ends);
    run(m.card, g, s0, s1, [[0, TOP + 0.95], [d, TOP + 0.95], [d + 0.12, TOP + 1.1], [d + (far ? 0.4 : 0.57), TOP + 1.25], [d + (far ? 0.45 : 0.62), SPRING], [0, SPRING]], col.trim, m.ink, ends);
    for (let s = s0 + 0.2; s < s1 - 0.1; s += 0.4) { const h = arc(s, TOP + 0.52, 0.15, 0, Math.PI, 5); outline(m.fine, g, h, d - 0.04, false); for (const x of [h[1], h[2], h[3], h[4]]) line(m.fine, g, s, TOP + 0.5, x[0], x[1] + 0.12, d - 0.04); }
    for (let s = s0 + 0.15; s < s1; s += 0.3) line(m.fine, g, s, TOP + 0.98, s, TOP + 1.08, d + 0.13);
  }
  function doorway(g: Wall, s: number, z: number, w: number, h: number, c: Color, d: number) {
    const r = (e: number) => oblong(s - w / 2 - e, z, s + w / 2 + e, z + h + e);
    block(m.card, g, oblong(s - w / 2 - 0.28, z - 0.03, s + w / 2 + 0.28, z + h + 0.28), 0, d + 0.1, col.white); outline(m.ink, g, r(0.28), d + 0.105); block(m.card, g, oblong(s - w / 2 - 0.4, z + h + 0.28, s + w / 2 + 0.4, z + h + 0.45), 0, d + 0.25, col.white);
    face(m.card, g, r(0), [], d + 0.115, c); outline(m.ink, g, r(0), d + 0.12); line(m.ink, g, s, z, s, z + h, d + 0.12);
    for (const e of [-1, 1]) for (const [y0, y1] of [[0.15, 0.95], [1.1, h - 0.65], [h - 0.5, h - 0.12]]) outline(m.fine, g, oblong(s + e * w * 0.25 - w * 0.17, z + y0, s + e * w * 0.25 + w * 0.17, z + y1), d + 0.12);
  }
  /** Scrolls in a strip of ironwork or plaster. */
  function scrolls(g: Wall, s0: number, s1: number, z0: number, z1: number, d: number) {
    const n = Math.max(1, Math.round((s1 - s0) / (z1 - z0) / 1.1)), w = (s1 - s0) / n;
    for (let k = 0; k < n; k++) { const c = s0 + (k + 0.5) * w, z = (z0 + z1) / 2; outline(m.fine, g, disc(c, z, (z1 - z0) * 0.36, 9), d); outline(m.fine, g, disc(c, z, (z1 - z0) * 0.14, 6), d); }
  }
  /** The front of a balcony or of the gallery: white fretwork under a gilt rail. */
  function front(g: Wall, s0: number, s1: number, z: number, posts: number) {
    box(m.card, g, s0, z - 0.35, s1, z, -0.12, 0.02, col.maroon); box(m.card, g, s0, z, s1, z + 0.5, -0.1, 0, col.white); box(m.card, g, s0, z + 0.5, s1, z + 0.94, -0.07, -0.03, col.gold); box(m.card, g, s0, z + 0.94, s1, z + 1.02, -0.14, 0.04, col.oak);
    for (const y of [z - 0.35, z, z + 0.5]) line(m.ink, g, s0, y, s1, y, 0.025);
    scrolls(g, s0, s1, z + 0.03, z + 0.47, 0.006); scrolls(g, s0, s1, z + 0.53, z + 0.9, -0.024);
    for (let k = 0; k <= posts; k++) { const s = s0 + 0.09 + ((s1 - s0 - 0.18) * k) / Math.max(1, posts); box(m.card, g, s - 0.07, z - 0.1, s + 0.07, z + 0.98, -0.137, 0.07, col.gold); }
  }
  function balcony(g: Wall, s: number) {
    const w = 2.05, z = F + 4.55, D = 1.35, o = { ...g, o: spot(g, 0, D) }, [a, b, c, d] = [spot(g, s - w, 0), spot(g, s - w, D), spot(g, s + w, D), spot(g, s + w, 0)];
    front(o, s - w, s + w, z, 3);
    for (const h of [wall(a, b, B), wall(c, d, B)]) front(h, -h.w / 2, h.w / 2, z, 1);
    flatOn(g, s - w, s + w, 0, D - 0.05, z - 0.02, col.boards); flatOn(g, s - w, s + w, 0, D - 0.05, z - 0.3, col.teal, true);
    for (const e of [-1, 1]) for (const x of [1.35, 1.75]) { const k = s + e * x, h: Wall = { o: spot(g, k, 0), t: g.n, n: [-g.t[0], -g.t[1]], z: B, w: 1 }, r: P2[] = [[0, z - 1.5], [0.2, z - 1.45], [0.35, z - 1.05], [0.8, z - 0.75], [1.1, z - 0.6], [1.15, z - 0.35], [0, z - 0.35]]; block(m.card, h, r, -0.09, 0.09, col.white, true); for (const dd of [-0.095, 0.095]) outline(m.ink, h, r, dd); }
  }

  /** The barrel: plain bands with coffers between ribs. A small vault runs out to the round window in each bay. */
  function vault() {
    const { r, z } = LUNETTE, K = 6, lit = Array.from({ length: K + 1 }, (_, k) => (k / K) * (Math.PI / 2)), side = [0, ...lit.map((a) => Math.asin((z - SPRING + r * Math.sin(a)) / R))], free = side.at(-1)!, M = 11;
    const angles = [...side, ...Array.from({ length: M - 1 }, (_, k) => free + ((Math.PI - 2 * free) * (k + 1)) / M), ...side.map((a) => Math.PI - a).reverse()], on = (a: number, v: number, rr = R) => q(rr * Math.cos(a), v, SPRING + rr * Math.sin(a)), see = q(0, 0, SPRING);
    for (let i = 0; i < 5; i++) {
      const v0 = V0 + i * BAY + 1.25, v1 = v0 + BAY - 2.5, c = LUNETTE.at[i], eye = [...see]; [eye[0], eye[1]] = p(0, c);
      const gap = (k: number) => (k >= 1 && k <= K + 1 ? r * Math.cos(lit[k - 1]) : 0), last = angles.length - 1;
      for (let k = 0; k < last; k++) {
        const near = Math.min(k, last - k), far = Math.min(k + 1, last - k - 1), low = Math.min(near, far), w = (n: number) => (low >= 1 && low <= K ? gap(n) : 0), [w0, w1] = [w(near), w(far)], [a0, a1] = [angles[k], angles[k + 1]];
        if (w0 || w1) { quad(m.card, on(a0, v0), on(a1, v0), on(a1, c - w1), on(a0, c - w0), col.cream, eye); quad(m.card, on(a0, v1), on(a1, v1), on(a1, c + w1), on(a0, c + w0), col.cream, eye); }
        else quad(m.card, on(a0, v0), on(a0, v1), on(a1, v1), on(a1, v0), col.cream, eye);
      }
      // Coffers on the flat strips: teal squares with a gilt flower, and a round grating at the crown.
      for (let k = 1; k < M; k += 2) {
        const a = free + ((Math.PI - 2 * free) * (k + 0.5)) / M, rr = R * Math.cos((Math.PI - 2 * free) / M / 2);
        const P = (x: number, y: number, d: number) => { const e = rr - d; return q(e * Math.cos(a) - x * Math.sin(a), c + y, SPRING + e * Math.sin(a) + x * Math.cos(a)); }, sq = (w: number, h: number, d: number, col4: Color, oy = 0) => { quad(m.card, P(-w, oy - h, d), P(w, oy - h, d), P(w, oy + h, d), P(-w, oy + h, d), col4, eye); for (const [x, y] of [[[-w, -h], [w, -h]], [[w, -h], [w, h]], [[w, h], [-w, h]], [[-w, h], [-w, -h]]]) m.ink.line(P(x[0], oy + x[1], d + 0.01), P(y[0], oy + y[1], d + 0.01)); };
        sq(1.02, 1.02, 0.02, col.teal); sq(0.74, 0.74, 0.035, col.dark);
        if (k === 5) { const o = disc(0, 0, 0.6, 14); for (let j = 1; j < 13; j++) tri(m.card, P(...o[0], 0.05), P(...o[j], 0.05), P(...o[j + 1], 0.05), col.gold, eye); const e = disc(0, 0, 0.42, 14); for (let j = 1; j < 13; j++) tri(m.card, P(...e[0], 0.065), P(...e[j], 0.065), P(...e[j + 1], 0.065), col.night, eye); }
        else for (let j = 0; j < 8; j++) { const t = (j / 8) * 2 * Math.PI, l = j % 2 ? 0.52 : 0.66, X2 = (d: number, s: number): P2 => [d * Math.cos(t) - s * Math.sin(t), d * Math.sin(t) + s * Math.cos(t)]; quad(m.card, P(0, 0, 0.05), P(...X2(l * 0.6, -0.13), 0.05), P(...X2(l, 0), 0.05), P(...X2(l * 0.6, 0.13), 0.05), col.trim, eye); }
        for (const e of [-1, 1]) { sq(0.75, 0.13, 0.02, col.night, e * 1.52); sq(0.13, 0.13, 0.02, col.maroon, e * 1.95); }
      }
      for (const v of [v0 + 0.12, v1 - 0.12]) for (let k = 1; k <= 24; k++) { const a = free + 0.08 + ((Math.PI - 2 * free - 0.16) * (k - 1)) / 24, b = free + 0.08 + ((Math.PI - 2 * free - 0.16) * k) / 24; m.fine.line(on(a, v, R - 0.04), on(b, v, R - 0.04)); }
      // The window, and the vault that leads to it.
      for (const sg of [-1, 1]) {
        const g = sg < 0 ? f([-12.72, V0], [-12.72, V1]) : f([12.72, V1], [12.72, V0]), s = (c - (V0 + V1) / 2) * -sg, half = [...lit.map((a): P2 => [r * Math.cos(a), r * Math.sin(a)]), ...lit.slice(0, -1).reverse().map((a): P2 => [-r * Math.cos(a), r * Math.sin(a)])], u = (y: number) => Math.sqrt(R * R - (z - SPRING + y) ** 2);
        [...half, half[0]].forEach(([x, y], k, l) => { if (!k) return; const [x0, y0] = l[k - 1], A = [q(sg * u(y0), c + x0, z + y0), q(sg * u(y), c + x, z + y)]; quad(m.card, A[0], A[1], q(sg * 12.72, c + x, z + y), q(sg * 12.72, c + x0, z + y0), col.trim, q(sg * 11.5, c, z + 0.6)); m.ink.line(A[0], A[1]); });
        const pane = arc(s, z, r, 0, Math.PI, 12); face(m.card, g, pane, [], 0, col.pane); outline(m.ink, g, pane, 0.006);
        fan(g, s);
      }
    }
    // Ribs, with a painted band along the middle.
    const J = 24;
    for (let i = 0; i <= 5; i++) {
      const v = V0 + i * BAY, a = Math.max(V0, v - 1.25), b = Math.min(V1, v + 1.25), c = i ? (i === 5 ? b - 0.62 : v) : a + 0.62, w = 0.42;
      for (let k = 0; k < J; k++) {
        const [a0, a1] = [(k / J) * Math.PI, ((k + 1) / J) * Math.PI], eye = [...p(0, v), B + SPRING];
        quad(m.card, on(a0, a, RIB), on(a1, a, RIB), on(a1, b, RIB), on(a0, b, RIB), col.trim, eye);
        quad(m.card, on(a0, c - w, RIB - 0.02), on(a1, c - w, RIB - 0.02), on(a1, c + w, RIB - 0.02), on(a0, c + w, RIB - 0.02), k % 2 ? col.red : col.maroon, eye);
        for (const e of [a, b]) { if ((i === 0 && e === a) || (i === 5 && e === b)) continue; quad(m.card, on(a0, e, RIB), on(a1, e, RIB), on(a1, e, R + 0.15), on(a0, e, R + 0.15), col.trim, on(Math.PI / 2, e + (e === a ? -1 : 1), 5)); m.ink.line(on(a0, e, RIB), on(a1, e, RIB)); m.ink.line(on(a0, e, R - 0.02), on(a1, e, R - 0.02)); }
        for (const e of [c - w, c + w]) m.ink.line(on(a0, e, RIB - 0.025), on(a1, e, RIB - 0.025));
        const ac = (a0 + a1) / 2, o = (j: number) => on(ac + 0.03 * Math.cos((j / 8) * 2 * Math.PI), c + 0.28 * Math.sin((j / 8) * 2 * Math.PI), RIB - 0.03); for (let j = 0; j < 8; j++) m.fine.line(o(j), o(j + 1));
      }
      if (i > 0 && i < 5) for (const e of [-1, 1]) lantern(e * 4.6, v, F + 14.2, SPRING - 0 + Math.sqrt(RIB ** 2 - 4.6 ** 2), 0.68);
    }
  }
  /** The bars of a round window. */
  function fan(g: Wall, s: number) {
    const { r, z } = LUNETTE, bar = (a: P2, b: P2, t = 0.045) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(-(b[1] - a[1]) / l) * t, ((b[0] - a[0]) / l) * t]; face(m.card, g, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], [], 0.02, col.white); };
    const o = arc(s, z, r * 0.45, 0, Math.PI, 6);
    for (let k = 1; k < o.length; k++) bar(o[k - 1], o[k]);
    for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; bar([s + r * 0.45 * Math.cos(a), z + r * 0.45 * Math.sin(a)], [s + r * 0.97 * Math.cos(a), z + r * 0.97 * Math.sin(a)]); }
  }

  /** The two end walls, each with a line of scripture round its arch. */
  function ends() {
    const S = f([X, V0], [-X, V0]), N = f([-X, V1], [X, V1]), shape: P2[] = [[-X, F - 0.1], [X, F - 0.1], [X, SPRING], ...arc(0, SPRING, R, 0, Math.PI, 24), [-X, SPRING]];
    const arcBand = (g: Wall, r0: number, r1: number, d: number, c: Color, a0 = 0, a1 = Math.PI, n = 24) => { const h = [...arc(0, SPRING, r1, a0, a1, n), ...arc(0, SPRING, r0, a1, a0, n)]; face(m.card, g, h, [], d, c); outline(m.ink, g, h, d + 0.006); };
    face(m.card, S, shape, DOORS.at.map((s) => oblong(s - DOORS.half, F - 0.05, s + DOORS.half, DOORS.top)), 0, col.buff);
    face(m.card, N, shape, [[[-ARCH, F - 0.05], [ARCH, F - 0.05], ...arc(0, SPRING, ARCH, 0, Math.PI, 24)]], 0, col.buff);
    for (const [g, text] of [[S, "EXCEPT THE LORD KEEP THE CITY THE WATCHMAN WAKETH BUT IN VAIN"], [N, "EXCEPT THE LORD BUILD THE HOUSE THEY LABOUR IN VAIN THAT BUILD IT"]] as const) {
      arcBand(g, ARCH + 0.05, 9.33, 0.012, col.trim); arcBand(g, 8.42, 9.08, 0.024, col.maroon);
      letters.bend(m.near, g, text, 2.75, 0.5, 8.75, SPRING, 0.036, col.gold);
      if (g === N) for (const e of [-1, 1]) { entablature(g, e > 0 ? ARCH : -X, e > 0 ? X : -ARCH, 0.28, true); face(m.card, g, oblong(e > 0 ? ARCH - 0.65 : -ARCH, TOP, e > 0 ? ARCH : -ARCH + 0.65, SPRING), [], 0.004, col.trim); }
    }
    // South: painted panels in a fan over the opening above the gallery, which has a curtain now.
    for (let k = 0; k < 7; k++) { const a = 0.12 + (k / 7) * (Math.PI - 0.24), b = a + (Math.PI - 0.24) / 7; arcBand(S, 4, 7.6, 0.012, col.teal, a + 0.04, b - 0.04, 4); arcBand(S, 4.4, 7.3, 0.024, col.trim, a + 0.1, b - 0.1, 3); arcBand(S, 5.1, 6.9, 0.036, k % 2 ? col.gold : col.red, a + 0.16, b - 0.16, 2); }
    const hole: P2[] = [[-2.9, F + 7.2], [2.9, F + 7.2], ...arc(0, SPRING, 2.9, 0, Math.PI, 14)];
    face(m.card, S, hole, [], 0.04, col.curtain); outline(m.ink, S, hole, 0.05); arcBand(S, 2.92, 3.3, 0.05, col.trim); arcBand(S, 3.3, 3.62, 0.03, col.maroon);
    for (let s = -2.7; s < 2.8; s += 0.3) line(m.fine, S, s, F + 7.2, s, SPRING + Math.sqrt(2.9 ** 2 - s * s) - 0.05, 0.05);
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [3.7, X] : [-X, -3.7];
      entablature(S, a, b, 0.28);
      const [c, d] = e > 0 ? [4, 8.8] : [-8.8, -4];
      block(m.card, S, oblong(c, F + 9.85, d, F + 10.85), 0, 0.06, col.gold); face(m.card, S, oblong(c + 0.1, F + 9.95, d - 0.1, F + 10.75), [], 0.07, col.maroon); outline(m.ink, S, oblong(c, F + 9.85, d, F + 10.85), 0.075);
      letters.write(m.near, { ...S, o: spot(S, (c + d) / 2) }, e > 0 ? "GOD IN THE HIGHEST" : "INDUSTRY OVERCOMES ALL THINGS", 4.2, 0.62, F + 10.35, 0.085, col.trim);
    }
    // The doors to the vestibule, in white frames.
    for (const s of DOORS.at) { for (const e of [-1, 1]) block(m.card, S, oblong(s + e * 1.1 - 0.15, F, s + e * 1.1 + 0.15, DOORS.top + 0.02), 0, 0.12, col.white); block(m.card, S, oblong(s - 1.25, DOORS.top + 0.02, s + 1.25, DOORS.top + 0.09), 0, 0.12, col.white); }
  }

  /** The round recess behind the arch, painted blue with stars. */
  function recess() {
    const n = 18, plan = (rr: number): Pt[] => [[-rr, V1], ...arc(0, DEEP, rr, Math.PI, 0, n), [rr, V1]], see = q(0, V1 - 3, 12), rowAt = (rr: number, z: number) => plan(rr).map(([u, v]) => q(u, v, z));
    shell(m.card, [rowAt(ARCH, F - 0.1), rowAt(ARCH, TOP)], col.buff, see);
    const band: [number, number, Color][] = [[ARCH, TOP, col.trim], [ARCH - 0.25, TOP, col.trim], [ARCH - 0.25, TOP + 0.4, col.maroon], [ARCH - 0.2, TOP + 0.95, col.trim], [ARCH - 0.6, TOP + 1.25, col.trim], [ARCH - 0.65, SPRING, col.trim], [ARCH, SPRING, col.trim]];
    shell(m.card, band.map(([r, z]) => rowAt(r, z)), (_, j) => band[j][2], (_, j) => (j === 5 ? q(0, DEEP, 40) : see), m.ink, [1, 2, 3, 4, 5]);
    // A short barrel, then a quarter of a ball.
    const E = 8, dome = (i: number, j: number, k = 1) => { const t = Math.PI - (i / n) * Math.PI, e = (j / E) * (Math.PI / 2), r = ARCH * k; return q(r * Math.cos(e) * Math.cos(t), DEEP + r * Math.cos(e) * Math.sin(t), SPRING + r * Math.sin(e)); };
    shell(m.card, Array.from({ length: E + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => dome(i, j))), col.night, see);
    // The barrel ends in the same points as the edge of the ball.
    const edge = [...Array.from({ length: E + 1 }, (_, j) => dome(0, j)), ...Array.from({ length: E }, (_, j) => dome(n, E - 1 - j))], back = Array.from({ length: 2 * E + 1 }, (_, k) => { const a = Math.PI - (k / (2 * E)) * Math.PI; return q(ARCH * Math.cos(a), V1 - 0.02, SPRING + ARCH * Math.sin(a)); });
    shell(m.card, [edge, back], col.night, see);
    for (let j = 1; j < 7; j++) for (let i = 0; i < n; i++) { const a = i + (j % 2) / 2, w = 0.09, c = Math.max(0.3, Math.cos((j / E) * (Math.PI / 2))); quad(m.card, dome(a - w / c, j, 0.985), dome(a, j - w * 0.55, 0.985), dome(a + w / c, j, 0.985), dome(a, j + w * 0.55, 0.985), col.gold, see); }
    for (const t of [0.05]) for (const e of [-1, 1]) { const a = Math.PI / 2 + e * (Math.PI / 2 - t * Math.PI), c = p((ARCH - 0.75) * Math.cos(a), DEEP + (ARCH - 0.75) * Math.sin(a)); shaft(c, F + 4.1, 0.42); }
    for (const e of [-1, 1]) shaft(p(e * (ARCH - 0.62), V1 + 0.75), F + 4.1, 0.42);
    // The arms of the city over the arch.
    const g = f([-X, V1], [X, V1]), shield: P2[] = [[0, 24.3], [0.42, 24.6], [0.44, 25.08], [-0.44, 25.08], [-0.42, 24.6]];
    block(m.card, g, shield, 0, 0.2, col.blue); outline(m.ink, g, shield, 0.205); block(m.card, g, oblong(-0.46, 25.08, 0.46, 25.32), 0, 0.21, col.trim);
    for (const e of [-1, 0, 1]) face(m.card, g, disc(e * 0.27, 25.2, 0.08, 6), [], 0.22, col.gold); face(m.card, g, disc(0, 24.78, 0.17, 8), [], 0.21, col.gold);
  }

  /** The platform, and seats for the choir that climb to the organ in rings. */
  function stage() {
    const H = F + 1.1, C = 54, R0 = 5.6, STEP = 0.95, UP = 0.42, T = 7, front: Pt[] = [[-X, 52.4], [-9.2, 52.4], [-7.2, 52.4], [-7, 52.4], ...arc(0, 0, 1, Math.PI, 0, 14).slice(1, -1).map(([x, y]): Pt => [x * 7, 52.4 - y * 1.7]), [7, 52.4], [7.2, 52.4], [9.2, 52.4], [X, 52.4]], whole: Pt[] = [...front, [X, V1], [ARCH, V1], ...arc(0, DEEP, ARCH, 0, Math.PI, 16), [-ARCH, V1], [-X, V1]];
    flat(whole, H, col.boards); floors.push({ poly: [whole.map(([u, v]) => p(u, v))], z: B + H });
    for (let i = 1; i < front.length; i++) { const g = f(front[i - 1], front[i]); face(m.card, g, oblong(-g.w / 2, F - 0.05, g.w / 2, H), [], 0, col.oak); line(m.ink, g, -g.w / 2, H, g.w / 2, H, 0.005); line(m.ink, g, -g.w / 2, F + 0.9, g.w / 2, F + 0.9, 0.005); outline(m.fine, g, oblong(-g.w / 2 + 0.12, F + 0.15, g.w / 2 - 0.12, F + 0.8), 0.005); }
    for (const e of [-1, 1]) { const g = f([e * 8.2 - 1, 52.4], [e * 8.2 + 1, 52.4]); steps(m, g, -1, 1, F, H - 0.001, 3, 0.34, 0.01, col.trim, floors, true); }
    // Each ring of seats, cut to the shape of the room: a wide part in the hall and a narrower one in the recess.
    const parts = [[-X + 0.02, C, X - 0.02, V1], [-ARCH + 0.02, V1, ARCH - 0.02, 71.5]] as const, S = 20, on = (r: number, i: number): Pt => [r * Math.cos((i / S) * Math.PI), C + r * Math.sin((i / S) * Math.PI)];
    const reach = (k: number) => (k === T ? 24 : R0 + k * STEP);
    for (let k = 1; k <= T; k++) {
      const r0 = R0 + (k - 1) * STEP, r1 = reach(k), z = H + k * UP;
      for (let i = 0; i < S; i++) {
        for (const [u0, v0, u1, v1] of parts) { const c = clip([on(r0, i), on(r1, i), on(r1, i + 1), on(r0, i + 1)], u0, v0, u1, v1); flat(c, z, k === T ? col.boards : col.cream); if (c.length > 2) floors.push({ poly: [c.map(([u, v]) => p(u, v))], z: B + z }); }
        const [a, b] = [on(r0, i + 1), on(r0, i)], inRoom = ([u, v]: Pt) => (v <= V1 ? Math.abs(u) < X - 0.01 : Math.hypot(u, Math.max(0, v - DEEP)) < ARCH);
        if (!inRoom(a) && !inRoom(b)) continue;
        const g = f(a, b), w = g.w / 2;
        face(m.card, g, oblong(-w, z - UP - 0.01, w, z), [], 0, col.trim); line(m.ink, g, -w, z, w, z, 0.005);
        if (k === T || Math.abs((i + 0.5) / S - 0.5) < 0.05) continue; // a way up the middle
        const s0 = Math.abs(a[0]) > X - 0.4 || !inRoom(on(r1, i + 1)) ? null : -w, s1 = !inRoom(on(r1, i)) ? null : w;
        if (s0 === null || s1 === null) continue;
        const h = { ...g, o: spot(g, 0, -0.45) }; box(m.card, h, s0 + 0.02, z, s1 - 0.02, z + 0.4, -0.38, 0, col.bench); line(m.ink, h, s0, z + 0.4, s1, z + 0.4, 0.005); for (let x = s0 + 0.55; x < s1; x += 0.55) m.fine.line(at(h, x, z + 0.4, 0.005), at(h, x, z + 0.4, -0.38));
      }
    }
    // The white walls at the ends of the rings, in steps, each with a small door.
    for (const e of [-1, 1]) {
      const g = f([-X, C], [X, C]), up: P2[] = []; // it faces south
      for (let k = 1; k <= T - 1; k++) { const r = R0 + (k - 1) * STEP; if (r < X) up.push([Math.min(r, X), H + (k - 1) * UP + (k > 1 ? 0.5 : 0)], [Math.min(r, X), H + k * UP + 0.5]); }
      const r = [[R0, H - 0.05] as P2, [X, H - 0.05] as P2, [X, H + 6 * UP + 0.5] as P2, ...up.slice(1).reverse()].map(([s, z]): P2 => [e * s, z]), o = e > 0 ? r : r.reverse();
      block(m.card, g, o, -0.18, 0.02, col.white, true); outline(m.ink, g, o, 0.026);
      outline(m.fine, g, disc(e * 7.2, H + 0.9, 0.28, 10), 0.026); outline(m.fine, g, disc(e * 8.3, H + 1.2, 0.4, 12), 0.026); outline(m.fine, g, disc(e * 9.7, H + 1.6, 0.55, 14), 0.026);
    }
  }

  /** White pipes in gilt bands, two great round towers, and a wheel between them. */
  function organ() {
    const Z = F + 1.1 + 7 * 0.42, v = 66.6, g: Wall = { ...f([-7, v], [7, v]), z: B + Z }, c = (s: number, d = 0) => spot(g, s, d);
    const pipe = (s: number, d: number, r: number, z0: number, z1: number) => {
      const o = c(s, d); turned(m.card, o, B + Z, [[r * 0.35, z0], [r, z0 + r * 3.2], [r, z1]], col.white, 7);
      m.ink.line(at(g, s - r, z0 + r * 3.2, d), at(g, s - r, z1, d)); m.ink.line(at(g, s + r, z0 + r * 3.2, d), at(g, s + r, z1, d));
      const y = z0 + r * 3.6; face(m.card, g, [[s - r * 0.45, y], [s + r * 0.45, y], [s + r * 0.4, y + r * 1.6], [s, y + r * 2.6], [s - r * 0.4, y + r * 1.6]], [], d + r * 1.02, col.maroon);
      for (const t of [0.45, 0.8]) { const h = z0 + (z1 - z0) * t; turned(m.card, o, B + Z, [[r, h - 0.05], [r * 1.07, h - 0.04], [r * 1.07, h + 0.09], [r, h + 0.1]], t > 0.5 ? col.teal : col.gold, 7); }
    };
    // The oak base, with the keys under an arch.
    box(m.card, g, -6.9, 0, 6.9, 2.7, -3, 0, col.oak); outline(m.ink, g, oblong(-6.9, 0, 6.9, 2.7), 0.006);
    for (let k = 0; k < 10; k++) { const s = -6.2 + k * 1.38; if (Math.abs(s) > 2.1) outline(m.ink, g, oblong(s - 0.55, 0.35, s + 0.55, 2.35), 0.006); }
    const arched: P2[] = [[-2.05, 0], [2.05, 0], [2.05, 3.5], ...arc(0, 3.5, 2.05, 0.25, Math.PI - 0.25, 10).map(([s, z]): P2 => [s, 3.5 + (z - 3.5) * 0.42]), [-2.05, 3.5]];
    block(m.card, g, arched, 0, 0.35, col.oak); outline(m.ink, g, arched, 0.355); outline(m.ink, g, [[-1.8, 2.9], [1.8, 2.9]], 0.355, false);
    for (const [s, w] of [[-1.3, 0.42], [0, 0.72], [1.3, 0.42]]) { face(m.card, g, oblong(s - w, 1.2, s + w, 2.7), [], 0.36, s ? col.gold : col.cream); outline(m.ink, g, oblong(s - w, 1.2, s + w, 2.7), 0.366); }
    outline(m.ink, g, disc(0, 1.95, 0.6, 14), 0.366); outline(m.ink, g, disc(0, 1.95, 0.32, 10), 0.366);
    box(m.card, g, -1, 0, 1, 0.75, 0.35, 0.95, col.oak); box(m.card, g, -0.85, 0.75, 0.85, 1.15, 0.35, 0.6, col.white); for (const z of [0.85, 0.95, 1.05]) line(m.ink, g, -0.85, z, 0.85, z, 0.606); box(m.card, g, -0.6, 0, 0.6, 0.5, 1.45, 1.8, col.oak);
    // What the pipes stand in front of, and the band they stand on.
    for (const [a, b, h] of [[-2.1, 2.1, 8.6], [-3.85, -2, 11], [2, 3.85, 11], [-5.3, -3.8, 7.6], [3.8, 5.3, 7.6], [-6.5, -5.2, 7.4], [5.2, 6.5, 7.4]]) box(m.card, g, a, 2.9, b, h, -2.6, -0.62, col.maroon);
    box(m.card, g, -6.95, 2.7, 6.95, 2.95, -2.9, 0.12, col.gold); for (const z of [2.7, 2.95]) line(m.ink, g, -6.95, z, 6.95, z, 0.126);
    // The middle: a flat of small pipes with a curved top, and the wheel.
    for (let k = 0; k < 13; k++) { const s = (k - 6) * 0.29; pipe(s, -0.35, 0.125, 2.95 + (Math.abs(k - 6) < 6 ? 0.75 : 0.55), 8.1 + 0.5 * (s / 1.8) ** 2); }
    box(m.card, g, -1.95, 5.5, 1.95, 5.85, -0.6, -0.15, col.gold); for (let k = 0; k < 9; k++) outline(m.fine, g, disc(-1.7 + k * 0.425, 5.67, 0.12, 6), -0.144);
    const wheel = arc(0, 10.35, 2, -0.35, Math.PI + 0.35, 20), D = -0.35;
    block(m.card, g, [...wheel, [-1.95, 8.55], [1.95, 8.55]], -1, D, col.white, true); outline(m.ink, g, wheel, D + 0.006, false);
    face(m.card, g, disc(0, 10.45, 1.62, 28), [], D + 0.02, col.teal); face(m.card, g, disc(0, 10.45, 1.42, 28), [], D + 0.03, col.white); outline(m.ink, g, disc(0, 10.45, 1.62, 28), D + 0.026);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI, P = (r: number, e: number): P2 => [r * Math.cos(a + e), 10.45 + r * Math.sin(a + e)]; face(m.card, g, [P(0.5, -0.05), P(1.3, -0.07), P(1.38, 0), P(1.3, 0.07), P(0.5, 0.05)], [], D + 0.04, k % 2 ? col.gold : col.red); }
    face(m.card, g, disc(0, 10.45, 0.42, 14), [], D + 0.05, col.gold); outline(m.ink, g, disc(0, 10.45, 0.42, 14), D + 0.056);
    urn(m, c(0, -0.7), B + Z + 12.3, 1, col.gold);
    // Towers: pipes round a drum, under a crown.
    const towerAt = (s: number, r: number, h: number, n: number, pr: number, angel: number) => {
      const o = c(s, -0.35); turned(m.card, o, B + Z, [[r * 1.02, 2.4], [r * 1.18, 2.8], [r * 1.18, 3.1], [r * 0.8, 3.2], [r * 0.8, h]], col.maroon, 12);
      turned(m.card, o, B + Z, [[r * 1.19, 2.8], [r * 1.24, 2.85], [r * 1.24, 3.05], [r * 1.19, 3.1]], col.gold, 12, m.ink, [1, 2]);
      for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * Math.PI; pipe(s + r * 0.92 * Math.cos(a), -0.35 + r * 0.92 * Math.sin(a), pr, 3.1, h - 0.05); }
      turned(m.card, o, B + Z, [[r * 1.1, 5.75], [r * 1.17, 5.8], [r * 1.17, 6.05], [r * 1.1, 6.1]], col.gold, 12, m.ink, [1, 2]);
      turned(m.card, o, B + Z, [[r * 1.05, h - 0.1], [r * 1.12, h], [r * 1.12, h + 0.35], [r * 1.3, h + 0.5], [r * 1.3, h + 0.65], [r * 1.05, h + 0.7]], col.white, 14, m.ink, [1, 2, 3, 4]);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * Math.PI, q0 = c(s + r * 1.24 * Math.cos(a), -0.35 + r * 1.24 * Math.sin(a)); turned(m.card, q0, B + Z, [[0.09, h + 0.65], [0.02, h + 0.95]], col.gold, 4); }
      turned(m.card, o, B + Z, [[r * 1.02, h + 0.7], [r * 0.95, h + 1.05], [r * 0.62, h + 1.4], [r * 0.3, h + 1.55]], col.teal, 12, m.fine, [0, 1, 2], true);
      figure(m, o, turn - Math.PI / 2, B + Z + h + 1.5, angel, col.gold, { wings: true });
    };
    for (const e of [-1, 1]) {
      towerAt(e * 2.95, 0.92, 11.2, 7, 0.18, 1.5); towerAt(e * 6.05, 0.7, 7.7, 6, 0.16, 1.2);
      for (let k = 0; k < 4; k++) pipe(e * (4.12 + k * 0.36), -0.35, 0.165, 2.95 + 0.15 * k, 8 - 0.3 * k);
      box(m.card, g, Math.min(e * 3.95, e * 5.4), 5.6, Math.max(e * 3.95, e * 5.4), 5.85, -0.6, -0.1, col.gold);
    }
    solids.push([[c(-6.95, 0.1), c(-6.95, -4), c(6.95, -4), c(6.95, 0.1)]]);
  }

  /** The gallery over the doors. Its front curves back in the middle, and its rows climb to the wall. */
  function gallery() {
    const n = 16, lip = (i: number): Pt => { const x = (i / n) * 2 - 1; return [x * X, V0 + 8.2 + 6.4 * x * x * (1.55 - 0.55 * x * x)]; }, z = F + 4.4, K = 6;
    const row = (t: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const [u, v] = lip(i); return [u, v + (V0 - v) * t]; });
    const edge = row(0);
    // Under it: a white ceiling with roses, on thin columns.
    flat([[-X, V0], [X, V0], ...edge.slice().reverse()], z - 0.55, col.trim, true);
    for (const [u, v] of [[-8, 29.3], [-4, 29.3], [0, 29.3], [4, 29.3], [8, 29.3], [-8, 34.2], [8, 34.2]]) { for (const r of [0.45, 0.85, 1.15]) { const o = ring(u, v, r, 18); o.forEach((x, i) => m.fine.line(q(...x, z - 0.555), q(...o[(i + 1) % 18], z - 0.555))); } turned(m.card, p(u, v), B + z, [[0.02, -1.0], [0.13, -0.92], [0.14, -0.8], [0.03, -0.7], [0.03, -0.56]], col.white, 8); }
    for (let i = 0; i < n; i++) { const g = f(edge[i], edge[i + 1]), h: Wall = { ...g, n: [-g.n[0], -g.n[1]], t: [-g.t[0], -g.t[1]] }; front(h, -g.w / 2, g.w / 2, z, 1); box(m.card, h, -g.w / 2, z - 0.56, g.w / 2, z - 0.35, -0.14, -0.02, col.trim); }
    for (const [u, v] of [[-6.6, 33.4], [-2.4, 32.2], [2.4, 32.2], [6.6, 33.4]]) { turned(m.card, p(u, v), B, [[0.26, F], [0.26, F + 0.15], [0.15, F + 0.3], [0.13, z - 1.1], [0.2, z - 1.05], [0.3, z - 0.7], [0.3, z - 0.55]], col.marble, 10, m.ink, [1, 5]); solids.push([rect(u - 0.18, v - 0.18, u + 0.18, v + 0.18).map(([x, y]) => p(x, y))]); }
    // The rows. `t` runs from the front to the wall.
    for (let k = 0; k < K; k++) {
      const t0 = 0.13 * (k ? 1 : 0) + (k ? ((k - 1) / (K - 1)) * 0.87 : 0.012), t1 = k === K - 1 ? 1 : 0.13 + (k / (K - 1)) * 0.87, a = row(t0), b = row(t1), y = z + 0.02 + k * 0.45;
      for (let i = 0; i < n; i++) {
        flat([a[i + 1], a[i], b[i], b[i + 1]], y, col.cream);
        const g = f(a[i + 1], a[i]), w = g.w / 2; // faces the stage
        if (g.n[1] < 0) continue;
        if (k) { face(m.card, g, oblong(-w, y - 0.46, w, y), [], 0, col.trim); line(m.ink, g, -w, y, w, y, 0.005); }
        for (const d of k ? [-0.75] : []) { box(m.card, g, -w, y, w, y + 0.42, d - 0.4, d, col.seat); box(m.card, g, -w, y + 0.42, w, y + 0.85, d - 0.48, d - 0.4, col.seat); line(m.ink, g, -w, y + 0.85, w, y + 0.85, d - 0.395); for (let s = -w; s < w - 0.1; s += (2 * w) / 3) line(m.fine, g, s, y + 0.42, s, y + 0.85, d - 0.395); }
      }
    }
  }

  /** Rows of chairs on the floor of the hall. */
  function furniture() {
    for (let j = 0; j < 10; j++) for (const e of [-1, 1]) {
      const v = 40 + j * 1.02, g = f([e > 0 ? 1.4 : -7.4, v], [e > 0 ? 7.4 : -1.4, v]), w = g.w / 2; // backs to the south
      box(m.card, g, -w, 0.12 + F, w, F + 0.9, -0.06, 0, col.seat); box(m.card, g, -w, F + 0.4, w, F + 0.47, -0.5, -0.06, col.seat);
      line(m.ink, g, -w, F + 0.9, w, F + 0.9, 0.005); line(m.ink, g, -w, F + 0.47, w, F + 0.47, -0.505);
      for (let s = -w; s <= w + 0.01; s += 0.5) { line(m.ink, g, s, F, s, F + 0.4, -0.48); line(m.fine, g, s, F + 0.12, s, F + 0.9, 0.005); line(m.fine, g, s, F + 0.47, s, F + 0.9, -0.065); }
    }
  }
}
