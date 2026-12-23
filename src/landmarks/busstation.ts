// Leeds City Bus Station (rebuilt in 1996, done up in 2022) and the coach station on Dyer Street that is joined to it.
// The outline, the 24 stands (3 to 26) and the 11 coach bays come from the map. The lidar gives the heights: a flat roof 4.7 m up with a
// glass ridge along it, three glass pyramids, and a lower roof with a toothed edge over the coaches. The entrances, with pale
// panels, dark steel, a deep canopy and big letters, and the new ramp and steps on York Street, follow the photographs of the West Yorkshire
// Combined Authority (yourvoice.westyorks-ca.gov.uk). The hall for buses is on the east and the one for coaches on the west (Wikipedia).
// The doors to the stands are shut: they open only for a bus.
// Guessed: the rooms inside, the seats, and where the buses are.
import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, line, plan, post, sheets, type Sheets, take, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, disc, face, grow, oblong, outline, skin, wall, words } from "./kit.ts";
import { ccw, finish, grid, parts, slab } from "./modern.ts";
import { Signs } from "./signs.ts";

const col = {
  panel: new Color("#e6dfd0"), steel: new Color("#5b6670"), glass: new Color("#a9bcbb"), roof: new Color("#b9bbb5"), white: new Color("#f0ebde"), floor: new Color("#dfd5bf"), tile: new Color("#cbbfa8"), teal: new Color("#93b5b0"), black: new Color("#565a5c"), gate: new Color("#777a7a"), red: new Color("#c65f55"), wood: new Color("#b98f68"), rail: new Color("#b4b8b8"), shop: new Color("#d8cfba"), pane: new Color("#8fa2a4"), tread: new Color("#ddd2b8"), side: new Color("#c9bea4"), seat: new Color("#6f8a99"), name: new Color("#7d868c"),
};
const TINTS = ["#8fb083", "#8db3bd", "#e8e2d2", "#a5b98b", "#b58a80", "#8fa9c0"].map((c) => new Color(c));
/** The floor, the underside of the roof and its top. The long walls lean a little from north. */
const F = 3.9, CEIL = 7.4, ROOF = 8.3, LEAN = 0.0204;
const p = (x: number, y: number): Pt => [x - LEAN * (y + 21), y];
/** The glass wall to the stands, the front of the shops, the west wall, and both ends. */
const EAST = 360.7, SHOPS = 350.6, WEST = 343.6, S = -78, N = 33;
let m: Sheets = sheets();

export function busStation(city: City, height: Height, roman: Font): Landmark {
  take(city, 177344219, 38732703);
  m = sheets();
  const floors: Floor[] = [], solids: Poly[] = [[[p(WEST, S), p(SHOPS, S), p(SHOPS, PASS[0]), p(WEST, PASS[0])]], [[p(WEST, PASS[1]), p(SHOPS, PASS[1]), p(SHOPS, N), p(WEST, N)]]], signs = new Signs(city, roman, [[[p(330, S), p(366, S), p(366, 36), p(318, 36)]]], 14, false);
  hall(roman, signs); coaches(height, roman, signs, solids); roofs(); ends(height, roman, floors, solids);
  floors.push({ poly: [[p(SHOPS, S), p(EAST, S), p(EAST, N), p(SHOPS, N)]], z: F }, { poly: [[p(WEST - 1, PASS[0]), p(SHOPS + 0.1, PASS[0]), p(SHOPS + 0.1, PASS[1]), p(WEST - 1, PASS[1])]], z: F }, { poly: [ROOM], z: F });
  for (const q of floors.slice(-3).map((f) => f.poly[0])) m.card.cap([ccw(q)], F, col.floor);
  for (const [i, x, y] of [[0, 364.3, 18], [1, 364.3, 9.6], [2, 364.4, -11.2], [3, 364.4, -28], [0, 364.5, -48.8], [5, 364.5, -57.3]] as const) bus(height, solids, p(x, y), -20, TINTS[i], i % 2 === 0);
  for (const [i, x, y] of [[2, 335.6, -22], [2, 335.8, -44]] as const) bus(height, solids, p(x, y), 142, TINTS[i], false, 12);
  const made = finish(m, [{ at: [352, 0], reach: 80 }, { at: [352, -55], reach: 80 }], { floors, solids, rooms: [{ name: "Leeds City Bus Station", poly: [p(WEST, S), p(EAST, S), p(EAST, N), p(WEST, N)] }, { name: "Leeds Dyer Street Coach Station", poly: ROOM }] });
  made.group.add(signs.mesh()); made.signs = signs.all;
  return made;
}

/** The way through between the two halls. */
const PASS: [number, number] = [-6, -1.4];
/** The hall for coaches. */
const ROOM: Pt[] = ccw([[343.2, -9.6], [340.3, -9.7], [321.9, 8.2], [321.4, 26.4], [319, 28.7], [324.4, 34.2], [327, 32], [339, 32.2], [342.4, 29.6]]);

const wallTo = (a: Pt, b: Pt): Wall => wall(a, b, 0);
/** A wall with two faces between two places on the plan. */
function screen(a: Pt, b: Pt, z0: number, z1: number, c: Color, inside = c, thick = 0.24) {
  const f = wallTo(a, b), h = f.w / 2;
  face(m.card, f, oblong(-h, z0, h, z1), [], 0, c); face(m.card, f, oblong(-h, z0, h, z1), [], -thick, inside, true);
  for (const s of [-h, h]) { const [q, r] = [at(f, s, z0, 0), at(f, s, z0, -thick)], u = (k: number[]) => [k[0], k[1], z1]; if (s > 0) { m.card.tri(q, r, u(r), c); m.card.tri(q, u(r), u(q), c); } else { m.card.tri(r, q, u(q), c); m.card.tri(r, u(q), u(r), c); } }
  return f;
}
/** A wall of glass, with steel uprights. */
function glazed(a: Pt, b: Pt, z0: number, z1: number, n: number) {
  const f = screen(a, b, z0, z1, col.glass, col.glass, 0.12), h = f.w / 2;
  for (let i = 0; i <= n; i++) { const s = -h + 0.08 + ((2 * h - 0.16) * i) / n; const r = oblong(s - 0.05, z0, s + 0.05, z1); face(m.card, f, r, [], 0.03, col.steel); face(m.card, f, r, [], -0.15, col.steel, true); }
  for (const z of [z0 + 0.06, z0 + 2.45].filter((z) => z < z1)) { const r = oblong(-h + 0.02, z - 0.05, h - 0.02, z + 0.05); face(m.card, f, r, [], 0.04, col.steel); face(m.card, f, r, [], -0.16, col.steel, true); }
  return f;
}

/** The long hall: doors to 24 stands on the east, shops on the west. */
function hall(roman: Font, signs: Signs) {
  const stands = Array.from({ length: 24 }, (_, i) => -67 + (i * 97) / 23), half = 97 / 46;
  screen(p(EAST, S + 0.1), p(EAST, stands[0] - half), 3, CEIL, col.panel);
  stands.forEach((y, i) => {
    const f = glazed(p(EAST, y - half), p(EAST, y + half), 3, CEIL, 4);
    // The gate: a dark frame with the number of the stand on it, outside and in.
    box(m.card, f, -1.15, 3, -0.85, 6.6, -0.42, 0.14, col.gate); box(m.card, f, 0.85, 3, 1.15, 6.6, -0.42, 0.14, col.gate); box(m.card, f, -1.15, 6.05, 1.15, 6.95, -0.44, 0.16, col.gate);
    line(m.ink, f, 0, F, 0, 6, 0.01);
    const back = { ...f, t: [-f.t[0], -f.t[1]] as Pt, n: [-f.n[0], -f.n[1]] as Pt };
    line(m.ink, back, 0, F, 0, 6, 0.13);
    for (const [g, d] of [[back, 0.45]] as const) { words(m.card, g, roman, String(i + 3), 0.55, 0, 6.24, d, col.white); outline(m.ink, g, oblong(-1.15, 6.05, 1.15, 6.95), d - 0.004); }
  });
  // Seats in short rows, back to the glass.
  for (let i = 1; i < 23; i += 2) { const f = wallTo(p(EAST - 3.6, stands[i] + 1.2), p(EAST - 3.6, stands[i] - 1.2)); box(m.card, f, -1.2, F + 0.38, 1.2, F + 0.48, -0.25, 0.25, col.seat); box(m.card, f, -1.2, F + 0.55, 1.2, F + 0.95, -0.3, -0.24, col.seat); for (const s of [-0.9, 0.9]) box(m.card, f, s - 0.04, F, s + 0.04, F + 0.38, -0.2, 0.2, col.steel); }
  // The shops, in two blocks with the way through between them.
  for (const [y0, y1, n] of [[S + 0.1, PASS[0], 11], [PASS[1], N - 0.1, 5]] as const) {
    const g = wallTo(p(SHOPS, y0), p(SHOPS, y1)), h = g.w / 2, bay = g.w / n;
    face(m.card, g, oblong(-h, 3, h, CEIL), [], 0, col.shop);
    for (let i = 0; i < n; i++) {
      const s = -h + (i + 0.5) * bay, w = bay / 2 - 0.45;
      face(m.card, g, oblong(s - w, F, s + w, F + 2.35), [], 0.02, i % 4 === 3 ? col.wood : col.pane); outline(m.ink, g, oblong(s - w, F, s + w, F + 2.35), 0.025); grid(m, g, s - w, F, s + w, F + 2.35, 4, 1, 0.026);
      box(m.card, g, s - w - 0.1, F + 2.45, s + w + 0.1, F + 3.15, 0, 0.14, i % 3 === 1 ? col.steel : col.white); outline(m.ink, g, oblong(s - w - 0.1, F + 2.45, s + w + 0.1, F + 3.15), 0.145);
      if (n > 5 && i === 5) words(m.card, g, roman, "Toilets", 0.42, s, F + 2.62, 0.155, col.black);
      else signs.add({ f: { ...g, o: at(g, s, 0).slice(0, 2) as Pt }, room: 2 * w, size: 0.4, z: F + 2.8, d: 0.155, color: i % 3 === 1 ? col.white : col.black });
    }
    // The ends of the block beside the way through, and its back.
    for (const [y, turn] of [[y0, y0 === PASS[1]], [y1, y1 === PASS[0]]] as const) if (turn) { const e = y === y1 ? wallTo(p(SHOPS, y), p(WEST, y)) : wallTo(p(WEST, y), p(SHOPS, y)); face(m.card, e, oblong(-e.w / 2, 3, e.w / 2, CEIL), [], 0, col.shop); }
    const b = wallTo(p(WEST, y1), p(WEST, y0)); face(m.card, b, oblong(-h, 3, h, CEIL), [], 0, col.panel);
    for (let i = 1; i < n * 2; i++) line(m.fine, b, -h + (i * bay) / 2, F, -h + (i * bay) / 2, CEIL, 0.005);
  }
  // A row of round posts down the hall.
  for (const y of parts(S + 2, N - 2, 13)) { const c = p(356.2, y); skin(m.card, [F, CEIL].map((z) => ({ pts: disc(0, 0, 0.18, 8).map(([a, b]): Pt => [c[0] + a, c[1] + b]), z })), col.white); for (const a of [-0.18, 0.18]) m.fine.line([c[0] + a, c[1], F], [c[0] + a, c[1], CEIL]); }
  // Dark tiles along the floor.
  for (const x of [351.4, 359.4]) m.card.cap([[p(x, S + 0.2), p(x + 0.5, S + 0.2), p(x + 0.5, N - 0.2), p(x, N - 0.2)]], F + 0.012, col.tile);
}

/** The hall for coaches: glass on three sides, a counter, and the bays along the west of the shops. */
function coaches(height: Height, roman: Font, signs: Signs, solids: Poly[]) {
  const n = ROOM.length;
  ROOM.forEach((a, i) => {
    const b = ROOM[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], mix = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const door = mid[0] < 323 && mid[1] > 30, bays = Math.hypot(mid[0] - 341.7, mid[1] + 9.65) < 1; // the street door in the corner, and the way out to the bays
    if (mid[0] > 342) { // against the shops: open at the way through
      const k0 = (PASS[0] - a[1]) / (b[1] - a[1]), k1 = (PASS[1] - a[1]) / (b[1] - a[1]), [lo, hi] = [Math.min(k0, k1), Math.max(k0, k1)];
      if (lo > 0.01) inner(mix(0), mix(lo)); inner(mix(hi), mix(1));
      return;
    }
    if (door || bays) { const g = Math.min(0.42, 1.3 / l); if (0.5 - g > 0.03) { glazed(mix(0), mix(0.5 - g), 3, CEIL, 1); glazed(mix(0.5 + g), mix(1), 3, CEIL, 1); } const f = screen(mix(0.5 - g), mix(0.5 + g), 6.3, CEIL, col.steel); if (door) words(m.card, f, roman, "Coaches", 0.5, 0, 6.6, 0.02, col.white); return; }
    glazed(a, b, 3, CEIL, Math.max(1, Math.round(l / 1.6)));
  });
  function inner(a: Pt, b: Pt) { const f = wallTo(b, a); face(m.card, f, oblong(-f.w / 2, 3, f.w / 2, CEIL), [], 0.1, col.white); }
  // Counter and seats.
  { const f = wallTo([338.2, 26.5], [331.5, 26.7]); box(m.card, f, -3.3, F, 3.3, F + 1.1, -0.35, 0.35, col.steel); box(m.card, f, -3.4, F + 1.1, 3.4, F + 1.2, -0.45, 0.45, col.white); outline(m.ink, f, oblong(-3.4, F + 1.1, 3.4, F + 1.2), 0.455); }
  signs.add({ f: wallTo([342.2, 12], [342.4, 22]), room: 4, size: 0.5, z: F + 2.6, d: -0.4, color: col.black });
  for (let i = 0; i < 4; i++) { const f = wallTo([327.4, 8.5 + i * 3.6], [333.4, 8.5 + i * 3.6]); box(m.card, f, -3, F + 0.38, 3, F + 0.48, -0.25, 0.25, col.seat); box(m.card, f, -3, F + 0.55, 3, F + 0.95, -0.3, -0.24, col.seat); for (const s of [-2.6, 0, 2.6]) box(m.card, f, s - 0.04, F, s + 0.04, F + 0.38, -0.2, 0.2, col.steel); }
  // The toothed canopy over the bays, on posts, with a rail between one bay and the next.
  const teeth = 9, y0 = -62, y1 = -13, step = (y1 - y0) / teeth, edge: Pt[] = [];
  for (let i = 0; i < teeth; i++) edge.push(p(338.6, y0 + i * step), p(336.9, y0 + (i + 0.72) * step));
  edge.push(p(338.6, y1));
  slab(m, ccw([...edge, p(WEST - 0.02, y1), p(WEST - 0.02, y0)]), 7.1, 7.7, { top: col.roof, edge: col.steel, under: col.white });
  for (let i = 0; i <= teeth; i++) {
    const c = p(339.4, y0 + i * step + (i === teeth ? -0.4 : 0.4)), g = height(...c); solids.push(post(c, 0.12));
    skin(m.card, [g - 0.5, 7.1].map((z) => ({ pts: post(c, 0.09)[0], z })), col.steel, undefined); m.ink.line([c[0] - 0.09, c[1], g], [c[0] - 0.09, c[1], 7.1]);
    if (i < teeth) { const f = wallTo(p(339.3, y0 + (i + 0.95) * step), p(339.3, y0 + (i + 0.35) * step)); block(m.card, { ...f, z: g }, oblong(-f.w / 2, -0.3, f.w / 2, 1.05), -0.04, 0.04, col.glass, true); outline(m.ink, { ...f, z: g }, oblong(-f.w / 2, 0, f.w / 2, 1.05), 0.045); words(m.card, { ...f, z: g }, roman, String(teeth + 1 - i), 0.5, 0, 0.3, 0.05, col.black); }
  }
}

/** The flat roofs, the glass ridge and the three pyramids. */
function roofs() {
  const main = [p(WEST, S - 0.3), p(EAST + 1.9, S - 0.3), p(EAST + 1.9, N + 0.4), p(WEST, N + 0.4)], hall2 = grow(ROOM, 0.7);
  slab(m, main, CEIL, ROOF, { top: col.roof, edge: col.steel, under: col.white });
  const west = hall2.map(([x, y]): Pt => (x > 341.5 ? [Math.min(p(WEST, y)[0] - 0.02, x), y] : [x, y]));
  slab(m, west, CEIL, 7.85, { top: col.roof, edge: col.steel, under: col.white });
  const ridge = (x: number, z: number, y: number) => [...p(x, y), z], A = 350.2, B = 354, y0 = -70, y1 = 22;
  for (const [a, b, flip] of [[A, 352.1, false], [B, 352.1, true]] as const) { const q = [ridge(a, ROOF + 0.5, y0), ridge(a, ROOF + 0.5, y1), ridge(b, 10.4, y1), ridge(b, 10.4, y0)]; if (flip) { m.card.tri(q[0], q[1], q[2], col.teal); m.card.tri(q[0], q[2], q[3], col.teal); } else { m.card.tri(q[0], q[2], q[1], col.teal); m.card.tri(q[0], q[3], q[2], col.teal); } for (let i = 0; i <= 46; i++) { const y = y0 + ((y1 - y0) * i) / 46; m.fine.line(ridge(a, ROOF + 0.51, y), ridge(b, 10.41, y)); } m.ink.line(q[0], q[1]); }
  const foot = [p(A, y0), p(B, y0), p(B, y1), p(A, y1)]; skin(m.card, [{ pts: foot, z: ROOF - 0.1 }, { pts: foot, z: ROOF + 0.5 }], col.steel);
  m.card.tri(ridge(A, ROOF + 0.5, y0), ridge(B, ROOF + 0.5, y0), ridge(352.1, 10.4, y0), col.teal); m.card.tri(ridge(B, ROOF + 0.5, y1), ridge(A, ROOF + 0.5, y1), ridge(352.1, 10.4, y1), col.teal); m.ink.line(ridge(352.1, 10.4, y0), ridge(352.1, 10.4, y1));
  for (const y of [-56.4, -22, 10.7]) {
    const q = [p(349, y - 3.1), p(355.2, y - 3.1), p(355.2, y + 3.1), p(349, y + 3.1)], tip = [...p(352.1, y), 12.4];
    skin(m.card, [{ pts: q, z: ROOF - 0.1 }, { pts: q, z: ROOF + 0.9 }], col.steel, m.ink, [1]);
    q.forEach((a, i) => { const b = q[(i + 1) % 4]; m.card.tri([...a, ROOF + 0.9], [...b, ROOF + 0.9], tip, col.teal); m.ink.line([...a, ROOF + 0.9], tip); for (let k = 1; k < 4; k++) { const t = k / 4, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ROOF + 0.9]; m.fine.line(c, tip); } });
  }
  // Panels of light in the ceiling, under the ridge.
  for (const y of parts(S + 4, N - 4, 12)) m.card.cap([[p(353.4, y - 3), p(358.8, y - 3), p(358.8, y + 3), p(353.4, y + 3)]], CEIL - 0.03, col.panel, true);
}

/** The two street fronts: glass doors under a deep canopy that carries the name. */
function ends(height: Height, roman: Font, floors: Floor[], solids: Poly[]) {
  for (const [y, e] of [[N, 1], [S, -1]] as const) {
    const q = (x: number) => p(x, y), run = (x0: number, x1: number, z0: number, z1: number, glass = 0) => (glass ? glazed(e > 0 ? q(x1) : q(x0), e > 0 ? q(x0) : q(x1), z0, z1, glass) : screen(e > 0 ? q(x1) : q(x0), e > 0 ? q(x0) : q(x1), z0, z1, col.panel, col.white));
    const D0 = 354.4, D1 = 357.4;
    const a = run(WEST, 351.2, 2.4, CEIL), b = run(359.6, EAST, 2.4, CEIL); run(351.2, D0, 2.4, CEIL, 2); run(D1, 359.6, 2.4, CEIL, 2);
    run(D0, D1, 6.35, CEIL, 2);
    for (const f of [a, b]) for (let k = 1; k < Math.round(f.w / 1.4); k++) line(m.fine, f, -f.w / 2 + k * 1.4, 2.6, -f.w / 2 + k * 1.4, CEIL, 0.005);
    box(m.card, a, 0.9, F + 0.5, 2.2, F + 2.6, 0, 0.12, col.black); outline(m.ink, a, oblong(0.9, F + 0.5, 2.2, F + 2.6), 0.125);
    // The canopy.
    const y1 = y + e * 0.45, y2 = y + e * 5.4, c = ccw([p(350, y1), p(361.4, y1), p(361.4, y2), p(350, y2)]);
    slab(m, c, 6.7, 7.3, { top: col.roof, edge: col.steel, under: col.panel });
    for (const x of [350.6, 360.8]) { const s = p(x, y + e * 4.9), g = height(...s); skin(m.card, [g - 0.6, 6.7].map((z) => ({ pts: post(s, 0.12)[0], z })), col.steel); m.ink.line([s[0] - 0.12, s[1] + e * 0.12, g], [s[0] - 0.12, s[1] + e * 0.12, 6.7]); solids.push(post(s, 0.12)); }
    const sign = e > 0 ? wallTo(p(361.4, y2), p(350, y2)) : wallTo(p(350, y2), p(361.4, y2));
    words(m.card, sign, roman, "LEEDS CITY BUS STATION", 0.72, 0.7, 7.32, -0.1, col.name);
    const o = disc(-5, 7.72, 0.42, 16); block(m.card, sign, o, -0.2, -0.05, col.red, true); outline(m.ink, sign, o, -0.045); words(m.card, sign, roman, "M", 0.5, -5, 7.55, -0.03, col.white);
  }
  // York Street is lower, so there is a landing with steps, and a ramp at its side.
  const land = [p(350, S - 5.6), p(361.4, S - 5.6), p(361.4, S - 0.1), p(350, S - 0.1)];
  skin(m.card, [{ pts: land, z: 1.8 }, { pts: land, z: F - 0.02 }], col.side, m.ink, [1]); m.card.cap([land], F - 0.02, col.tile); floors.push({ poly: [land], z: F - 0.02 });
  const lo = Math.min(...parts(350, 361.4, 6).map((x) => height(...p(x, S - 7.4)))), count = Math.max(2, Math.round((F - lo) / 0.16));
  for (let i = 1; i < count; i++) { const z = F - 0.02 - ((F - lo) * i) / count, r = [p(350, S - 5.6 - i * 0.36), p(361.4, S - 5.6 - i * 0.36), p(361.4, S - 5.6 - (i - 1) * 0.36), p(350, S - 5.6 - (i - 1) * 0.36)]; skin(m.card, [{ pts: r, z: 1.8 }, { pts: r, z }], col.side); m.card.cap([r], z, col.tread); m.ink.line([...r[0], z], [...r[1], z]); floors.push({ poly: [r], z }); }
  for (const x of [350.3, 355.7, 361.1]) { const a = [...p(x, S - 5.5), F + 0.93], b = [...p(x, S - 5.6 - count * 0.36), lo + 0.95]; bar(m.card, a, b, 0.035, col.rail); bar(m.card, a, [a[0], a[1], F], 0.035, col.rail); bar(m.card, b, [b[0], b[1], lo], 0.035, col.rail); }
}

/** A plain bus, front first at a place, with the rest of it behind on a bearing in degrees from east. */
function bus(height: Height, solids: Poly[], front: Pt, degrees: number, tint: Color, high: boolean, long = 10.8) {
  const q = plan(front, (degrees * Math.PI) / 180), w = 1.26, H = high ? 4.25 : 3.05, z = Math.max(height(...q(0.5, 0)), height(...q(long - 0.5, 0))), r = [q(0, -w), q(long, -w), q(long, w), q(0, w)];
  const inner = grow(r, -0.14);
  skin(m.card, [{ pts: r, z: z + 0.32 }, { pts: r, z: z + H - 0.16 }, { pts: inner, z: z + H }], tint, m.ink, [0, 1]); m.card.cap([inner], z + H, col.white); m.card.cap([r], z + 0.32, col.black, true);
  r.forEach((a, i) => {
    const f = wall(a, r[(i + 1) % 4], z), h = f.w / 2, end = i % 2 === 1, rows: [number, number][] = high ? [[1.25, 2.1], [2.75, 3.6]] : [[1.25, 2.45]];
    m.ink.line(at(f, -h, 0.32), at(f, -h, H - 0.16));
    if (i === 1 && !high) rows[0][0] = 1.7;
    for (const [lo, hi] of rows) { const k = oblong(-h + (end ? 0.15 : 0.35), i === 3 && lo < 2 ? 1 : lo, h - (end ? 0.15 : 0.35), hi); face(m.card, f, k, [], 0.015, col.pane); outline(m.ink, f, k, 0.018); if (!end) grid(m, f, k[0][0], lo, k[1][0], hi, 7, 1, 0.02); }
    if (!end) for (const s of [2.4, long - 2.9]) { const e = i === 0 ? s - h : h - s; face(m.card, f, disc(e, 0.48, 0.5, 14), [], 0.02, col.black); outline(m.ink, f, disc(e, 0.48, 0.5, 14), 0.024); face(m.card, f, disc(e, 0.48, 0.24, 10), [], 0.03, col.rail); }
  });
  solids.push([r]);
}
