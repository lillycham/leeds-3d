// Inside Holy Trinity Church, Boar Lane, 1721-27.
// From the listing: a nave of six bays with aisles and a short chancel; giant Corinthian columns under a shallow tunnel vault with plasterwork,
// a Greek key among it; pews with carved ends; a reredos with swags of fruit and flowers; a pulpit with a sounding board, inlaid with a star
// below; the royal arms on the west wall; tablets to Henry Robinson, in the middle of the north side, and to James Scott.
// The Venetian window with its Ionic columns, and the painted half dome over the apse, are in a record of 1941 (Historic England, AA41/00257).
// Guessed: the heights of the order and the vault (they fit under the roof), the place of the pulpit and the pews, and the colours.
// The paintings are left plain. The cafe in the rooms on the north side is not built.
import { Color } from "three";
import { Sheet } from "../city/mesh.ts";
import type { Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, column, line, pilaster, spot, type Wall } from "./classical.ts";
import { arch, at, block, disc, face, glaze, oblong, outline, type P2, run, turned, wall } from "./kit.ts";
import { arc, lining, quad, shell } from "./room.ts";

const col = {
  wall: new Color("#f7f1e2"), white: new Color("#fffaf0"), trim: new Color("#efe6d2"), gold: new Color("#e2c27e"), sky: new Color("#bcd3da"), pane: new Color("#cfe0e0"), oak: new Color("#a8764f"), dark: new Color("#7d5c44"), floor: new Color("#dccfb6"), aisle: new Color("#c9bba0"), marble: new Color("#b9b6ae"), black: new Color("#6d6a68"), cloth: new Color("#b4675a"),
};
const order = { stone: col.white, trim: col.gold }, sash = { trim: col.white, pane: col.pane, sash: col.white };

export const F = 0.12;
const LONG = 28.55, WIDE = 13.4, T = 0.75, E = LONG - T, N = WIDE - T, MID = WIDE / 2, BAY = LONG / 7, ROWS = [3.55, WIDE - 3.55], TOP = 8.1, SPRING = 9, RISE = 1.65, OPEN = 2.65, HEAD = 1.7;
/** The round end inside, point by point like the outside. */
const APSE = 0.75;

export function churchHall(p: (u: number, v: number) => Pt, base: number, turn: number) {
  const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, floors: Floor[] = [], solids: Poly[] = [];
  const w = (u0: number, v0: number, u1: number, v1: number): Wall => wall(p(u0, v0), p(u1, v1), base), q = (u: number, v: number, z: number) => [...p(u, v), base + z];
  const rect = (u0: number, v0: number, u1: number, v1: number): Pt[] => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)], flat = (r: Pt[], z: number, c: Color, down = false) => m.card.cap([r], base + z, c, down);
  const bow = (k: number, d = 0): Pt => { const t = (k / 8 - 0.5) * Math.PI; return p(LONG + (2.7 - APSE - d) * Math.cos(t), MID + (4.1 - APSE - d) * Math.sin(t)); };
  /** A wall with its two tiers of windows at these places, or a shut door. */
  const tiers = (f: Wall, windows: number[], doors: number[] = [], extra: P2[][] = []) => {
    const holes: P2[][] = [...extra];
    for (const s of [...windows, ...doors]) { const r = oblong(s - 0.72, 6.05, s + 0.72, 7.55); holes.push(r); glaze(m, f, r, 0.72, 0, [s - 0.24, s + 0.24], [6.55, 7.05], sash); }
    for (const s of windows) { const r = arch(s, 0.72, 1.75, 3.7, 10); holes.push(r); glaze(m, f, r, 0.72, 3.7, [s - 0.24, s + 0.24], [2.3, 2.9, 3.5], sash, s); outline(m.ink, f, arc(s, 3.7, 0.92), 0.006, false); }
    face(m.card, f, oblong(-f.w / 2, F - 0.1, f.w / 2, SPRING), holes, 0, col.wall);
    for (const s of doors) { block(m.card, f, oblong(s - 1.05, F, s + 1.05, 3.95), 0, 0.08, col.white); face(m.card, f, oblong(s - 0.85, F, s + 0.85, 3.7), [], 0.09, col.oak); outline(m.ink, f, oblong(s - 0.85, F, s + 0.85, 3.7), 0.1); line(m.ink, f, s, F, s, 3.7, 0.1); for (const e of [-0.42, 0.42]) for (const [a, b] of [[0.35, 1.2], [1.4, 2.5], [2.7, 3.45]]) outline(m.fine, f, oblong(s + e - 0.3, a, s + e + 0.3, b), 0.1); }
    // Oak panels along the foot, a cornice at the top.
    const gaps = doors.map((s) => [s - 1.05, s + 1.05]).concat(extra.length ? [[-1.25, 1.25]] : []).sort((a, b) => a[0] - b[0]);
    let s0 = -f.w / 2;
    for (const [a, b] of [...gaps, [f.w / 2, 0]]) { if (a - s0 > 0.1) { block(m.card, f, oblong(s0, F, a, 1.35), 0, 0.06, col.oak); box(m.card, f, s0, 1.35, a, 1.43, 0, 0.12, col.dark); line(m.ink, f, s0, 1.43, a, 1.43, 0.125); const n = Math.max(1, Math.round((a - s0) / 0.9)); for (let k = 0; k < n; k++) outline(m.fine, f, oblong(s0 + ((k + 0.12) / n) * (a - s0), 0.3, s0 + ((k + 0.88) / n) * (a - s0), 1.2), 0.066); } s0 = b; }
    run(m.card, f, -f.w / 2, f.w / 2, [[0, SPRING - 0.55], [0.1, SPRING - 0.5], [0.12, SPRING - 0.25], [0.38, SPRING - 0.1], [0.38, SPRING]], col.white, m.ink, false);
  };

  const cu = (k: number) => (k + 0.5) * BAY, mid = (T + E) / 2;
  const south = w(E, T, T, T), north = w(T, N, E, N), west = w(T, T, T, N), door = arch(0, 0.95, F - 0.05, 3, 12), high = oblong(-0.8, 5.7, 0.8, 7.9);
  tiers(south, [1, 2, 3, 4, 5].map((k) => mid - cu(k)), [0, 6].map((k) => mid - cu(k)));
  tiers(north, []);
  tiers(west, [-WIDE / 3, WIDE / 3], [], [door, high]);
  // The front door, open, under its fanlight. The window over it lies deep in the wall of the tower.
  const jambs: P2[] = [[0.95, F - 0.05], ...arc(0, 3, 0.95, 0, Math.PI, 12), [-0.95, F - 0.05]];
  lining(m.card, west, jambs, -(T + 0.25), 0, col.white, [0, 1.5]); outline(m.ink, west, jambs, 0.006, false);
  const fan: Wall = { ...west, o: at(west, 0, 0, -(T + 0.24)).slice(0, 2) as Pt }; face(m.card, fan, arc(0, 3, 0.95, 0, Math.PI, 12), [], 0, col.pane); box(m.card, fan, -0.95, 2.92, 0.95, 3.02, -0.02, 0.06, col.white); for (let k = 1; k < 5; k++) { const t = (k / 5) * Math.PI; m.ink.line(at(fan, 0, 3, 0.01), at(fan, 0.95 * Math.cos(t), 3 + 0.95 * Math.sin(t), 0.01)); }
  lining(m.card, west, [...high, high[0]], -0.9, 0, col.white, [0, 6.8]); face(m.card, west, high, [], -0.9, col.pane); for (const s of [-0.27, 0.27]) box(m.card, west, s - 0.03, 5.7, s + 0.03, 7.9, -0.9, -0.86, col.white); for (const z of [6.25, 6.8, 7.35]) box(m.card, west, -0.8, z - 0.03, 0.8, z + 0.03, -0.9, -0.865, col.white); outline(m.ink, west, high, 0.006);
  for (const e of [-1, 1]) { const g = e < 0 ? w(T + 0.02, MID - 0.93, T + 0.92, MID - 0.93) : w(T + 0.92, MID + 0.93, T + 0.02, MID + 0.93), l = { ...g, n: [-g.n[0], -g.n[1]] as Pt, t: [-g.t[0], -g.t[1]] as Pt }; box(m.card, l, -0.45, F + 0.02, 0.45, 2.9, -0.06, 0, col.oak); for (const d of [0.006, -0.066]) { outline(m.ink, l, oblong(-0.45, F + 0.02, 0.45, 2.9), d); for (const [a, b] of [[0.35, 1.2], [1.4, 2.65]]) outline(m.fine, l, oblong(-0.32, a, 0.32, b), d); } }
  floors.push({ poly: [rect(-0.85, MID - 0.95, T + 0.1, MID + 0.95)], z: base + F }); flat(rect(-0.7, MID - 0.95, T, MID + 0.95), F, col.aisle);

  // East: two windows, and the opening to the apse between them.
  const east = w(E, N, E, T), hw = east.w / 2, side = WIDE / 3;
  for (const e of [-1, 1]) { const s0 = e < 0 ? -hw : OPEN, s1 = e < 0 ? -OPEN : hw, g: Wall = { ...east, o: spot(east, (s0 + s1) / 2), w: s1 - s0 }; tiers(g, [e * side - (s0 + s1) / 2]); }
  const bend = (r: number, d = 0): P2[] => Array.from({ length: 17 }, (_, k): P2 => { const t = (k / 16) * Math.PI; return [(OPEN - d) * Math.cos(t), TOP + r * Math.sin(t)]; });
  face(m.card, east, [...bend(HEAD).reverse(), ...top()], [], 0, col.wall);
  lining(m.card, east, [[OPEN, F - 0.05], ...bend(HEAD), [-OPEN, F - 0.05]], -0.76, 0, col.white, [0, 4]); outline(m.ink, east, bend(HEAD), 0.006, false); outline(m.ink, east, bend(HEAD + 0.12, -0.14), 0.006, false);
  /** The curve of the vault as the top of a wall across the nave, from right to left. */
  function top(half = ROWS[1] - MID): P2[] { return Array.from({ length: 13 }, (_, k): P2 => { const t = (k / 12) * Math.PI; return [half * Math.cos(t), SPRING + RISE * Math.sin(t)]; }); }
  const westTop = { ...west }; face(m.card, westTop, top(), [], 0, col.wall);

  // The apse, with its Venetian window.
  for (let k = 0; k < 8; k++) {
    const f = wall(bow(k + 1), bow(k), base), lit = k === 3 || k === 4, slim = k === 2 || k === 5, hole = lit ? arch(0, 0.62, 2, 4.9, 8) : slim ? oblong(-0.42, 2, 0.42, 4.9) : undefined;
    face(m.card, f, oblong(-f.w / 2, F - 0.1, f.w / 2, TOP), hole ? [hole] : [], 0, col.wall);
    if (hole) glaze(m, f, hole, 0.62, lit ? 4.9 : 0, [0], [2.8, 3.6, 4.4], sash);
    if (lit) for (const x of [0.62, 0.8]) outline(m.ink, f, arc(0, 4.9, x, 0, Math.PI, 8), 0.008, false);
    if (!lit) run(m.card, f, -f.w / 2, f.w / 2, [[0, 5.0], [0.1, 5.02], [0.1, 5.15], [0, 5.2]], col.white, m.ink, k === 2 || k === 5);
    // The reredos: oak panels with gilt swags.
    block(m.card, f, oblong(-f.w / 2, F, f.w / 2, 1.85), 0, 0.1, col.oak); block(m.card, f, oblong(-f.w / 2, 1.78, f.w / 2, 1.92), 0, 0.2, col.dark); line(m.ink, f, -f.w / 2, 1.92, f.w / 2, 1.92, 0.205);
    const hs = f.w / 2 - 0.12; if (hs > 0.15) { outline(m.ink, f, oblong(-hs, 0.75, hs, 1.65), 0.106); const swag = Array.from({ length: 7 }, (_, i): P2 => [(i / 3 - 1) * hs * 0.8, 1.5 - 0.3 * (1 - (i / 3 - 1) ** 2)]); for (const x of swag) face(m.card, f, disc(x[0], x[1], 0.055, 6), [], 0.11, col.gold); }
  }
  for (const k of [2, 3, 5, 6]) { const [x, y] = bow(k, 0.12); turned(m.card, [x, y], base, [[0.16, 1.92], [0.16, 2.02], [0.1, 2.1], [0.09, 4.7], [0.17, 4.75], [0.17, 4.85]], col.white, 8, m.fine, [3, 4]); }
  const rim = (z: number, s = 1): number[][] => Array.from({ length: 9 }, (_, k) => { const b = bow(k), c = p(LONG, MID); return [c[0] + (b[0] - c[0]) * s, c[1] + (b[1] - c[1]) * s, base + z]; }), eye = q(E - 3, MID, 5);
  shell(m.card, [rim(TOP), rim(TOP + 0.75, 0.93), rim(TOP + 1.35, 0.74), rim(TOP + 1.75, 0.42), rim(TOP + 1.9, 0.02)], col.sky, eye, m.ink, [0]);
  // The back of the wall round the arch, up to the edge of the half dome.
  { const f = w(LONG + 0.012, MID - 1, LONG + 0.012, MID + 1), D: [number, number][] = [[1, 0], [0.93, 0.75], [0.74, 1.35], [0.42, 1.75], [0.02, 1.9]], half = 4.1 - APSE, edge = D.map(([x, z]): P2 => [x * half, TOP + z]);
    face(m.card, f, [[OPEN, F - 0.1], [half, F - 0.1], ...edge, ...edge.slice().reverse().map(([x, z]): P2 => [-x, z]), [-half, F - 0.1], [-OPEN, F - 0.1], ...bend(HEAD).reverse()], [], 0, col.wall); outline(m.ink, f, bend(HEAD), 0.006, false); }

  // Six columns on each side carry an entablature. The vault springs from it, and flat ceilings lie over the aisles.
  for (const [i, v] of ROWS.entries()) {
    const sg = i ? 1 : -1, nave = sg < 0 ? w(E, v, T, v) : w(T, v, E, v), aisle = sg < 0 ? w(T, v, E, v) : w(E, v, T, v), h = nave.w / 2;
    for (let k = 1; k <= 6; k++) { const c = p(k * BAY, v); column(m, c, base, F, TOP, 0.42, order, turn, 12); solids.push([[-1, 1].flatMap((a) => [-1, 1].map((b): Pt => p(k * BAY + a * 0.55, v + a * b * 0.55)))]); const r = 1.3 * 0.42; flat(rect(k * BAY - r, v - r, k * BAY + r, v + r), TOP - 0.126, col.gold, true); }
    for (const e of [w(T, v - 0.4, T, v + 0.4), w(E, v + 0.4, E, v - 0.4)]) pilaster(m, e, 0, F + 0.004, TOP, 0.36, 0.14, order, 3);
    for (const f of [nave, aisle]) { run(m.card, f, -h, h, [[0.36, TOP], [0.36, TOP + 0.3], [0.33, TOP + 0.32], [0.33, TOP + 0.55], [0.4, TOP + 0.6], [0.62, TOP + 0.75], [0.62, SPRING], [0, SPRING + 0.001]], col.white, m.ink, false); for (let s = -h + 0.2; s < h; s += 0.36) line(m.fine, f, s, TOP + 0.6, s, TOP + 0.72, 0.52); }
    flat(rect(T, v - 0.36, E, v + 0.36), TOP, col.trim, true);
    flat(sg < 0 ? rect(T, T, E, v) : rect(T, v, E, N), SPRING, col.white, true);
    for (let k = 0; k < 7; k++) { const [a, b, c, d] = [Math.max(T, k * BAY) + 0.45, Math.min(E, (k + 1) * BAY) - 0.45, sg < 0 ? T + 0.75 : v + 0.95, sg < 0 ? v - 0.95 : N - 0.75], l = [[a, c], [b, c], [b, d], [a, d]]; l.forEach((x, n) => m.ink.line(q(x[0], x[1], SPRING - 0.01), q(l[(n + 1) % 4][0], l[(n + 1) % 4][1], SPRING - 0.01))); }
  }
  // The vault: a band at each column, a panel between them with a key pattern round it.
  const R = ROWS[1] - MID, on = (u: number, t: number, d = 0) => q(u, MID - (R - d) * Math.cos(t), SPRING + (RISE - d) * Math.sin(t)), K = 12, low = q(mid, MID, 3), rowOf = (u: number, d = 0) => Array.from({ length: K + 1 }, (_, k) => on(u, (k / K) * Math.PI, d));
  shell(m.card, [rowOf(T), rowOf(E)], col.white, low);
  for (let k = 1; k <= 6; k++) { const [a, b] = [k * BAY - 0.35, k * BAY + 0.35], u = (x: number) => q(x, MID, 3); shell(m.card, [rowOf(a, 0.09), rowOf(b, 0.09)], col.trim, low); shell(m.card, [rowOf(a), rowOf(a, 0.09)], col.trim, u(a - 9)); shell(m.card, [rowOf(b), rowOf(b, 0.09)], col.trim, u(b + 9)); for (const x of [a, b]) { const r = rowOf(x, 0.095); for (let i = 1; i <= K; i++) m.ink.line(r[i - 1], r[i]); } }
  for (let k = 0; k < 7; k++) {
    const a = Math.max(T, k * BAY + 0.35) + 0.35, b = Math.min(E, (k + 1) * BAY - 0.35) - 0.35, t0 = 0.5, t1 = Math.PI - 0.5, D = 0.03;
    const ln = (u0: number, x0: number, u1: number, x1: number, sheet = m.ink) => { const n = Math.abs(x1 - x0) > 0.3 ? 8 : 1; for (let i = 0; i < n; i++) sheet.line(on(u0 + ((u1 - u0) * i) / n, x0 + ((x1 - x0) * i) / n, D), on(u0 + ((u1 - u0) * (i + 1)) / n, x0 + ((x1 - x0) * (i + 1)) / n, D)); };
    for (const e of [0, 0.3]) { ln(a + e, t0 + e * 0.3, b - e, t0 + e * 0.3); ln(a + e, t1 - e * 0.3, b - e, t1 - e * 0.3); ln(a + e, t0 + e * 0.3, a + e, t1 - e * 0.3); ln(b - e, t0 + e * 0.3, b - e, t1 - e * 0.3); }
    for (let x = t0 + 0.12; x < t1 - 0.1; x += 0.13) for (const u of [a, b - 0.3]) { const y = (g: number, h: number): [number, number] => [u + 0.05 + g * 0.2, x + h * 0.09], key = [y(0, 0), y(1, 0), y(1, 0.8), y(0.4, 0.8), y(0.4, 0.4)]; for (let i = 1; i < key.length; i++) ln(...key[i - 1], ...key[i], m.fine); }
    const c = (a + b) / 2, rose = (r: number, n: number) => Array.from({ length: n + 1 }, (_, i) => on(c + r * Math.cos((i / n) * 2 * Math.PI), Math.PI / 2 + (r / R) * Math.sin((i / n) * 2 * Math.PI), 0.04));
    const o = rose(0.42, 12), hub = on(c, Math.PI / 2, 0.12); for (let i = 1; i < o.length; i++) { quad(m.card, o[i - 1], o[i], hub, hub, col.gold, low); m.fine.line(o[i], hub); }
  }

  // Floors: the church, the step of the chancel, and the apse one higher.
  flat(rect(T, T, E, N), F, col.floor); flat(rect(T, MID - 0.9, 24.2, MID + 0.9), F + 0.006, col.aisle); floors.push({ poly: [rect(T - 0.2, T - 0.2, E + 0.2, N + 0.2)], z: base + F });
  const inner: Pt[] = [p(E - 0.02, MID - OPEN), ...Array.from({ length: 9 }, (_, k) => bow(k)), p(E - 0.02, MID + OPEN)], S1 = F + 0.16, S2 = F + 0.32;
  flat(rect(24.9, ROWS[0] + 0.6, E, ROWS[1] - 0.6), S1, col.floor); floors.push({ poly: [rect(24.9, ROWS[0] + 0.6, E, ROWS[1] - 0.6)], z: base + S1 });
  for (const f of [w(24.9, ROWS[1] - 0.6, 24.9, ROWS[0] + 0.6), w(24.9, ROWS[0] + 0.6, E, ROWS[0] + 0.6), w(E, ROWS[1] - 0.6, 24.9, ROWS[1] - 0.6)]) { face(m.card, f, oblong(-f.w / 2, F - 0.02, f.w / 2, S1), [], 0, col.white); line(m.ink, f, -f.w / 2, S1, f.w / 2, S1, 0.005); }
  flat(inner, S2, col.floor); floors.push({ poly: [inner], z: base + S2 }); { const f = w(E - 0.02, MID + OPEN, E - 0.02, MID - OPEN); face(m.card, f, oblong(-f.w / 2, F - 0.02, f.w / 2, S2), [], 0, col.white); line(m.ink, f, -f.w / 2, S2, f.w / 2, S2, 0.005); }
  for (let u = 1.6; u < 27; u += 1.6) for (const [a, b] of [[T, ROWS[0]], [ROWS[1], N]]) m.fine.line(q(u, a, F + 0.008), q(u, b, F + 0.008));

  // The altar, pews with scrolled ends, the pulpit under its sounding board.
  const altar = w(29.4, MID + 1.1, 29.4, MID - 1.1); box(m.card, altar, -1, S2, 1, S2 + 0.95, -0.7, 0, col.cloth); box(m.card, altar, -1.1, S2 + 0.95, 1.1, S2 + 1.03, -0.75, 0.06, col.white); outline(m.ink, altar, oblong(-1, S2, 1, S2 + 0.95), 0.006); face(m.card, altar, oblong(-0.07, S2 + 0.2, 0.07, S2 + 0.8), [], 0.01, col.gold); face(m.card, altar, oblong(-0.22, S2 + 0.52, 0.22, S2 + 0.64), [], 0.014, col.gold);
  solids.push([[spot(altar, -1.1, 0.06), spot(altar, 1.1, 0.06), spot(altar, 1.1, -0.8), spot(altar, -1.1, -0.8)]]);
  for (let k = 0; k < 14; k++) for (const [a, b] of [[ROWS[0] + 0.65, MID - 1], [MID + 1, ROWS[1] - 0.65]]) {
    const u = 7.6 + k * 1.02, f = w(u, b, u, a), h = f.w / 2; if (u > 20.6 && a > MID) continue;
    box(m.card, f, -h, F, h, F + 0.88, -0.06, 0, col.oak); box(m.card, f, -h, F + 0.42, h, F + 0.48, -0.44, -0.06, col.oak); line(m.ink, f, -h, F + 0.88, h, F + 0.88, 0.005); outline(m.fine, f, oblong(-h + 0.1, F + 0.12, h - 0.1, F + 0.76), 0.005);
    for (const s of [a, b]) { const e = w(u - 0.05, s, u + 0.5, s), r: P2[] = [[-0.27, F], [0.27, F], [0.27, F + 0.62], [0.1, F + 0.75], [0.02, F + 1.0], [-0.12, F + 1.06], [-0.27, F + 0.98]]; block(m.card, e, r, -0.045, 0.045, col.dark, true); for (const d of [0.05, -0.05]) { outline(m.ink, e, r, d); outline(m.fine, e, disc(-0.12, F + 0.88, 0.1, 8), d); } }
  }
  const pul = p(22.6, 8.6); turned(m.card, pul, base, [[0.55, F], [0.55, F + 0.12], [0.2, F + 0.3], [0.18, F + 1], [0.62, F + 1.4], [0.68, F + 1.45], [0.68, F + 2.4], [0.78, F + 2.45], [0.78, F + 2.55]], col.oak, 6, m.ink, [1, 5, 6, 7, 8], true, turn); turned(m.card, pul, base, [[0.02, F + 4.28], [1.0, F + 4.3], [1.08, F + 4.38], [1.08, F + 4.5], [0.75, F + 4.62], [0.3, F + 4.85], [0.02, F + 5.2]], col.dark, 6, m.ink, [1, 3, 4], true, turn);
  { const g = w(22.0, 9.42, 23.2, 9.42); box(m.card, g, -0.32, F, 0.32, F + 4.32, -0.06, 0, col.oak); outline(m.ink, g, oblong(-0.32, F, 0.32, F + 4.32), 0.006); for (let i = 0; i < 6; i++) { const t = turn + (i / 6) * 2 * Math.PI, r = [0.25, 0.8]; m.fine.line([pul[0], pul[1], base + F + 4.27], [pul[0] + r[1] * Math.cos(t), pul[1] + r[1] * Math.sin(t), base + F + 4.28]); } }
  solids.push([Array.from({ length: 6 }, (_, k): Pt => { const t = turn + (k / 6) * 2 * Math.PI; return [pul[0] + 0.8 * Math.cos(t), pul[1] + 0.8 * Math.sin(t)]; })]);
  // Tablets: Robinson's with its urn in the middle of the north side, and others by it. The royal arms are over the door.
  for (const [f, s, z, k] of [[north, 0, 2.4, 1.5], [north, -BAY * 2, 2.4, 1], [north, BAY * 2, 2.4, 1], [north, -BAY, 2.6, 0.8], [north, BAY, 2.6, 0.8]] as const) { block(m.card, f, oblong(s - 0.5 * k, z, s + 0.5 * k, z + 1.1 * k), 0, 0.08, col.black); face(m.card, f, oblong(s - 0.42 * k, z + 0.08, s + 0.42 * k, z + 1.02 * k), [], 0.09, col.white); block(m.card, f, [[s - 0.62 * k, z + 1.1 * k], [s + 0.62 * k, z + 1.1 * k], [s, z + 1.45 * k]], 0, 0.16, col.marble); block(m.card, f, oblong(s - 0.6 * k, z - 0.12, s + 0.6 * k, z), 0, 0.15, col.marble); for (let y = 0.22; y < 0.95 * k; y += 0.13) line(m.fine, f, s - 0.32 * k, z + y, s + 0.32 * k, z + y, 0.095); if (k > 1) { turned(m.card, spot(f, s, 0.12), base + z + 1.45 * k - 0.05, [[0.1, 0], [0.06, 0.1], [0.2, 0.35], [0.1, 0.5], [0.14, 0.62], [0.02, 0.95]], col.marble, 8, m.fine, [2]); } }
  const arms: P2[] = [[-0.6, 4.45], [0.6, 4.45], [0.7, 5], [0.3, 5.35], [-0.3, 5.35], [-0.7, 5]]; block(m.card, west, arms, 0, 0.1, col.oak); outline(m.ink, west, arms, 0.105); face(m.card, west, disc(0, 4.88, 0.27, 10), [], 0.11, col.gold); outline(m.ink, west, disc(0, 4.88, 0.27, 10), 0.115);

  const loc = (l: [number, number][]) => l.map(([u, v]) => p(u, v));
  /** The line of the inside, from the north jamb of the door round to the south one. */
  const bay = [...loc([[T, MID + 0.95], [T, N], [E, N], [E, MID + OPEN]]), ...Array.from({ length: 9 }, (_, k) => bow(8 - k)), ...loc([[E, MID - OPEN], [E, T], [T, T], [T, MID - 0.95]])];
  return { m, floors, solids, bay };
}

/** Blinds between the inner and the outer walls, for the shadows: see those of the Town Hall. */
export function blinds(m: Sheet, p: (u: number, v: number) => Pt, base: number) {
  const c = col.dark, up = (a: Pt, b: Pt, z0: number, z1: number) => { const g = wall(p(...a), p(...b), base); face(m, g, oblong(-g.w / 2, z0, g.w / 2, z1), [], 0, c); };
  m.cap([[p(0.4, 0.4), p(28.1, 0.4), p(28.1, 13), p(0.4, 13)]], base + 10.75, c, true);
  up([0.375, 0.4], [0.375, 5.6], 0, 10.7); up([0.375, 7.8], [0.375, 13], 0, 10.7); up([0.375, 5.6], [0.375, 7.8], 4.2, 5.6); up([0.375, 5.6], [0.375, 7.8], 8, 10.7); up([28.1, 0.425], [0.4, 0.425], 0, 10.7); // behind the south doors
}
