// The Dark Arches: the brick vaults that carry Leeds station over the river Aire, Neville Street, Dark Neville Street and Swinegate, built from 1866 to 1869.
// The lines of the streets and of the river come from the map, the height of the deck from the lidar. The river runs in four vaults side by side,
// which open into the street above it. Lamps on the ribs of Dark Neville Street make the colours of the rainbow: here the ribs have the colour.
// The south entrance of 2016 is reached through the third vault, on a floor over the water.
// Guessed: how high the vaults are, the level of the street in the middle, the size of the closed arches along the south face, and all doors.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, beam, block, face, type Frame, oblong, outline, type P2, wall } from "./kit.ts";
import { bed, bent } from "./platforms.ts";
import { DECK, PITS } from "./stationplan.ts";
import { beside, DARK, LITTLE, NEVILLE, outlineOf, RIVER, streetOf, SWINEGATE, WHARF } from "./under.ts";

type Wall = Frame & { w: number };
const col = {
  brick: new Color("#b98774"), inner: new Color("#a87765"), infill: new Color("#c4998a"), ring: new Color("#a06f5f"), stone: new Color("#cdbb97"), cap: new Color("#dccdae"), iron: new Color("#7d5247"), under: new Color("#6a4d44"), pale: new Color("#ece6d8"),
  floor: new Color("#cfc5b2"), water: new Color("#a9bbb8"), void: new Color("#6f5a50"), pane: new Color("#87908c"), panel: new Color("#d8d4c6"), lamp: new Color("#f7f1e1"), paving: new Color("#efe6d0"),
  doors: ["#5f6f63", "#5b5148", "#6f7c88", "#8a5a50"].map((c) => new Color(c)),
};
const RAINBOW = ["#c4473f", "#db8a45", "#e6cb58", "#6f9f5f", "#4f7fb5", "#a5649f"].map((c) => new Color(c));

/** The vault over the street: where it springs, and its crown. The same for the river, and for the small ways out. */
const SPRING = 6, CROWN = 7.9, R_SPRING = 3.7, R_CROWN = 5.95, SILL = 1.05, CEILING = 8;
/** The floor over the water, which leads to the south entrance. */
export const WALKWAY = 3.6;
/** The vault that has it, counted from the west. */
export const THROUGH = 2;

let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** The upright section of a vault, from its left foot over the top to its right foot. */
const section = (half: number, foot: number, spring: number, crown: number, n = 12): P2[] => {
  const top = Array.from({ length: n + 1 }, (_, i): P2 => { const a = Math.PI * (1 - i / n); return [half * Math.cos(a), spring + (crown - spring) * Math.sin(a)]; });
  return foot < spring ? [[-half, foot], ...top, [half, foot]] : top;
};
/**
 * A vault along d, seen from inside, between two upright planes that need not be square to it.
 * Gives back the outline of its opening in each plane, as places on that wall.
 */
function barrel(p: Pt, d: Pt, shape: P2[], from: Frame, to: Frame, c: Color, part = [0, 99]): [P2[], P2[]] {
  const hit = ([o, z]: P2, f: Frame): number[] => { const q = [p[0] + d[1] * o, p[1] - d[0] * o], t = ((f.o[0] - q[0]) * f.n[0] + (f.o[1] - q[1]) * f.n[1]) / (d[0] * f.n[0] + d[1] * f.n[1]); return [q[0] + d[0] * t, q[1] + d[1] * t, z]; };
  const [a, b] = [from, to].map((f) => shape.map((q) => hit(q, f)));
  for (let i = 1 + part[0]; i < Math.min(shape.length, 1 + part[1]); i++) { m.card.tri(a[i - 1], b[i], a[i], c); m.card.tri(a[i - 1], b[i - 1], b[i], c); }
  for (const i of [1, shape.length - 2]) m.fine.line(a[i], b[i]);
  const on = (q: number[][], f: Frame) => q.map(([x, y, z]): P2 => [(x - f.o[0]) * f.t[0] + (y - f.o[1]) * f.t[1], z]);
  return [on(a, from), on(b, to)];
}
/** A plane across a way at a point. */
const across = (p: Pt, d: Pt): Frame => ({ o: p, t: [-d[1], d[0]], n: d, z: 0 });

/** A band of brick or stone round an opening. */
function ringOf(f: Frame, hole: P2[], c: Color, w = 0.42, d = 0.06) {
  const top = hole.slice(1, -1), mid = top.reduce((s, p) => s + p[0], 0) / top.length, low = Math.min(...top.map((p) => p[1]));
  const out = top.map(([s, z]): P2 => { const [x, y] = [s - mid, (z - low) * 1.2 + 0.4], l = Math.hypot(x, y); return [s + (x / l) * w, z + (y / l) * w * (z > low + 0.01 ? 1 : 0)]; });
  for (let i = 1; i < top.length; i++) face(m.card, f, [top[i - 1], top[i], out[i], out[i - 1]] as P2[], [], d, c);
  outline(m.ink, f, out, d + 0.005, false); outline(m.ink, f, top, d + 0.005, false);
}

/** The outer wall of the deck between two lengths of one edge, with closed arches where it is high enough. */
function blind(f: Wall, s0: number, s1: number, height: Height, seed: number) {
  if (s1 - s0 < 0.05) return;
  const g = (s: number) => { const p = at(f, s, 0); return height(p[0], p[1]); }, top = (s: number) => bed(at(f, s, 0)[0]), low = Math.min(g(s0), g(s1), g((s0 + s1) / 2)) - 1.2;
  const n = Math.floor((s1 - s0) / 8.6), tall = Math.min(top(s0), top(s1)) - Math.max(g(s0), g(s1)) > 4.6, holes: P2[][] = [];
  if (tall) for (let k = 0; k < n; k++) {
    const c = s0 + ((k + 0.5) * (s1 - s0)) / n, half = Math.min(3.5, (s1 - s0) / n / 2 - 0.7), spring = top(c) - 1.4 - half * 0.62, ground = g(c);
    const hole = section(half, low, spring, spring + half * 0.62, 10).map(([s, z]): P2 => [s + c, z]);
    holes.push(hole);
    face(m.card, f, [...hole].reverse(), [], -0.45, col.infill);
    for (let i = 1; i < hole.length; i++) { const [p, q] = [hole[i - 1], hole[i]]; m.card.tri(at(f, ...p, 0), at(f, ...q, -0.45), at(f, ...q, 0), col.inner); m.card.tri(at(f, ...p, 0), at(f, ...p, -0.45), at(f, ...q, -0.45), col.inner); }
    ringOf(f, hole, col.ring);
    // A window in some, doors in others.
    const door = (seed + k) % 3 === 0, paint = col.doors[(seed + k * 3) % 4];
    if (door) { block(m.card, f, oblong(c - 1.5, ground - 0.9, c + 1.5, ground + 2.7), -0.45, -0.38, paint); outline(m.ink, f, oblong(c - 1.5, ground - 0.9, c + 1.5, ground + 2.7), -0.375); m.ink.line(at(f, c, ground - 0.5, -0.375), at(f, c, ground + 2.7, -0.375)); }
    else { const w = arch(c, half * 0.42, ground + 2, spring - 0.1, 8); face(m.card, f, w, [], -0.43, col.pane); outline(m.ink, f, w, -0.425); m.fine.line(at(f, c, ground + 2, -0.42), at(f, c, spring, -0.42)); }
  }
  face(m.card, f, [[s0, low], [s1, low], [s1, top(s1)], [s0, top(s0)]], holes, 0, col.brick);
  m.ink.line(at(f, s0, top(s0)), at(f, s1, top(s1)));
  if (tall) for (let z = low + 1.2; z < Math.min(top(s0), top(s1)); z += 0.9) for (const [a, b] of gaps(s0, s1, holes, z)) m.fine.line(at(f, a, z, 0.006), at(f, b, z, 0.006));
}
/** The parts of a level line that miss the holes. */
function gaps(s0: number, s1: number, holes: P2[][], z: number): [number, number][] {
  const out: [number, number][] = []; let a = s0;
  for (const h of holes) { const over = h.filter((p) => p[1] >= z - 0.3); if (!over.length) continue; const [l, r] = [Math.min(...h.map((p) => p[0])) - 0.5, Math.max(...h.map((p) => p[0])) + 0.5]; out.push([a, l]); a = r; }
  out.push([a, s1]);
  return out.filter(([p, q]) => q - p > 0.2);
}
/** Parapet along the top of an edge: brick with a stone cap. */
function parapet(f: Wall, s0: number, s1: number, up: number) {
  const top = (s: number) => bed(at(f, s, 0)[0]);
  const shape = (a: number, b: number): P2[] => [[s0, top(s0) + a], [s1, top(s1) + a], [s1, top(s1) + b], [s0, top(s0) + b]];
  block(m.card, f, shape(0, 0.25), -0.35, 0.1, col.cap); block(m.card, f, shape(0.25, up), -0.35, 0.03, col.brick, true); block(m.card, f, shape(up, up + 0.14), -0.42, 0.07, col.cap, true);
  for (const [z, d] of [[0, 0.1], [0.25, 0.1], [up, 0.07], [up + 0.14, 0.07]]) m.ink.line(at(f, s0, top(s0) + z, d), at(f, s1, top(s1) + z, d));
}

/** The stretches of an edge inside a shape. */
function inside(a: Pt, b: Pt, ring: Pt[]): [number, number][] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), cuts = [0, 1];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], [dx, dy, ex, ey] = [b[0] - a[0], b[1] - a[1], q[0] - p[0], q[1] - p[1]], w = dx * ey - dy * ex; if (Math.abs(w) < 1e-9) return; const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / w, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / w; if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t); });
  cuts.sort((p, q) => p - q);
  const has = ([x, y]: Pt) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > y !== ring[j][1] > y && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
  return cuts.slice(1).flatMap((t, i): [number, number][] => { const s = cuts[i], k = (s + t) / 2; return t - s > 1e-4 && has([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]) ? [[(s - 0.5) * l, (t - 0.5) * l]] : []; });
}

export function vaults(city: City, height: Height, _roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  // The map has a name painted on each street and a plain bridge for each way in the air. Here the streets have floors of their own, and the models have the bridges.
  city.streets = city.streets.map((s) => (/^(Dark Neville Street|Sandford Street|Granary Wharf)$/.test(s.name) || (s.name === "Little Neville Street" && s.roofed) ? { ...s, name: "" } : s));
  city.bridges = city.bridges.filter((b) => b.line.every((p) => p[1] < -430) || b.line.every((p) => p[0] > -245 || p[0] < -520));
  const floors: Floor[] = [], rails: Cut[] = [], line = DARK.line, dirs = line.slice(1).map((p, i) => unit(line[i], p)), north = beside(line, DARK.half), south = beside(line, -DARK.half);
  const gate = NEVILLE.west.slice(-2), west = wall(gate[1], gate[0], 0); // the wall of Neville Street that it opens from
  for (const side of [north, south]) { const p = side[0], k = ((west.o[0] - p[0]) * west.n[0] + (west.o[1] - p[1]) * west.n[1]) / (dirs[0][0] * west.n[0] + dirs[0][1] * west.n[1]); side[0] = [p[0] + dirs[0][0] * k, p[1] + dirs[0][1] * k]; }
  const walls = { n: dirs.map((_, i): Wall => wall(north[i + 1], north[i], 0)), s: dirs.map((_, i): Wall => wall(south[i], south[i + 1], 0)) }, holes = { n: dirs.map((): P2[][] => []), s: dirs.map((): P2[][] => []) };
  // The street climbs from Neville Street to the river, and is level from there.
  const start = height(-361, -353.7), street = (x: number) => start + (3.2 - start) * Math.min(1, Math.max(0, (-361 - x) / 100)), foot = 0;

  // --- The river.
  const [ra, rb] = RIVER.south, d = RIVER.along, mouth = wall(ra, rb, 0), right: Pt = [d[1], -d[0]], wide = Math.abs((rb[0] - ra[0]) * right[0] + (rb[1] - ra[1]) * right[1]), one = wide / RIVER.vaults, half = one / 2 - 0.45;
  const portal = wall([-555.6, -255.4], [-576.4, -271.2], 0), end = across([rb[0] - d[0] * 104, rb[1] - d[1] * 104], d), last = dirs.length - 1, mouths: P2[][] = [], portals: P2[][] = [];
  for (let k = 0; k < RIVER.vaults; k++) {
    // Counted from the west; right of the stream is west.
    const t = (k + 0.5) / RIVER.vaults, c: Pt = [ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t], shape = section(half, -3, R_SPRING, R_CROWN);
    const [sHole, mHole] = barrel(c, d, shape, walls.s[last], mouth, col.inner), out = k < 3 ? portal : end, [pHole, nHole] = barrel(c, d, shape, out, walls.n[last], col.inner);
    mouths.push(mHole);
    if (k < 3) portals.push(pHole);
    else { const back = [...pHole].reverse(); face(m.card, end, back, [], 0, col.void); }
    for (const [w, h, list, open] of [[walls.s[last], sHole, holes.s[last], k !== THROUGH], [walls.n[last], nHole, holes.n[last], true]] as const) {
      const z = street(-490) + (open ? SILL : 0), l = Math.min(...h.map((p) => p[0])), r = Math.max(...h.map((p) => p[0])), above = [[l, z] as P2, ...h.slice(1, -1).sort((p, q) => p[0] - q[0]).filter((p) => p[1] > z), [r, z] as P2].filter((p, i, a) => !i || p[0] - a[i - 1][0] > 0.02);
      const s = above.map((p) => p[0]), low = above.slice(1, -1); // where the arch is narrower than its foot at the sill
      const cut: P2[] = z > R_SPRING ? [[Math.min(...low.map((p) => p[0])), z], ...low.filter((p) => p[0] > Math.min(...s.slice(1, -1)) && p[0] < Math.max(...s.slice(1, -1))), [Math.max(...low.map((p) => p[0])), z]] : open ? above : [[l, foot], ...above.slice(1, -1), [r, foot]];
      list.push(cut);
      if (open) { face(m.card, w, oblong(l, foot - 3, r, z), [], -0.4, col.inner, true); block(m.card, w, oblong(l - 0.1, z - 0.12, r + 0.1, z), -0.45, 0.08, col.stone, true); m.ink.line(at(w, l, z, 0.08), at(w, r, z, 0.08)); }
      ringOf(w, [[cut[0][0], 0], ...cut, [cut.at(-1)![0], 0]], col.ring, 0.36);
    }
  }
  // Water that falls towards the south, under everything.
  const far = (p: Pt, by: number): Pt => [p[0] - d[0] * by, p[1] - d[1] * by], drop = (p: Pt) => { const by = -((p[0] - ra[0]) * d[0] + (p[1] - ra[1]) * d[1]); return -1.92 + Math.max(0, Math.min(1, by / 165)) * 2.55; };
  m.card.cap([[far(ra, 0.3), far(rb, 0.3), far(rb, 175), far(ra, 160)]], drop, col.water);
  // The south mouth.
  const w2 = mouth.w / 2, deckAt = (s: number) => bed(at(mouth, s, 0)[0]);
  face(m.card, mouth, [[-w2, -3.2], [w2, -3.2], [w2, deckAt(w2)], [-w2, deckAt(-w2)]], mouths, 0, col.brick);
  for (const h of mouths) ringOf(mouth, h, col.ring, 0.5, 0.08);
  for (let k = 0; k <= RIVER.vaults; k++) { const s = -w2 + (mouth.w * k) / RIVER.vaults; if (k && k < RIVER.vaults) block(m.card, mouth, oblong(s - 0.42, -3.2, s + 0.42, 2.6), 0, 0.5, col.stone); }
  // The way in for the water, by the car park, with a slab behind it that carries the ground.
  const pw = portal.w / 2;
  face(m.card, portal, oblong(-pw, -2, pw, 9.7), portals, 0, col.brick);
  for (const h of portals) ringOf(portal, h, col.ring, 0.5, 0.08);
  block(m.card, portal, oblong(-pw, 9.7, pw, 9.9), -0.45, 0.08, col.cap, true); face(m.card, portal, oblong(-pw, 8.7, pw, 9.7), [], -0.4, col.brick, true);
  const slab = [-pw, pw].map((s) => at(portal, s, 0, -0.02).slice(0, 2) as Pt), inner = [pw, -pw].map((s) => at(portal, s, 0, -10).slice(0, 2) as Pt), cover = [slab[0], slab[1], inner[0], inner[1]];
  m.card.cap([cover], 8.75, col.paving);
  for (const [p, q] of [[cover[1], cover[2]], [cover[3], cover[0]]]) for (const f of [wall(p, q, 0), wall(q, p, 0)]) face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, 8.75), [], 0, col.stone);
  floors.push({ poly: [cover], z: 8.75 });

  // --- The two small ways out, to the south face.
  const edges = bent(DECK[0][0]), spans = edges.map((a, i) => ({ a, b: edges[(i + 1) % edges.length] })), outs: { f: Wall; hole: P2[] }[] = [];
  for (const [t, top] of [[LITTLE, 5.7], [WHARF, 5.9]] as const) {
    const [p, q] = t.line, dir = unit(p, q), i = t === LITTLE ? 0 : last, from = walls.s[i];
    // The edge of the deck that it comes out at.
    const e = spans.map((s) => ({ ...s, i: inside(s.a, s.b, outlineOf(t)[0]) })).filter((s) => s.i.length && s.a[1] < -380).sort((x, y) => (y.i[0][1] - y.i[0][0]) - (x.i[0][1] - x.i[0][0]))[0], f = wall(e.a, e.b, 0);
    const [h, o] = barrel(p, dir, section(t.half, -0.5, top - 1.5, top), from, f, col.inner, t === LITTLE ? [0, 7] : undefined), clip = h.map(([s, z]): P2 => [s, Math.max(foot, z)]);
    if (t === LITTLE) { // it starts where two walls meet, so it takes a piece of each
      const g = walls.s[1], [h1] = barrel(p, dir, section(t.half, -0.5, top - 1.5, top), g, f, col.inner, [7, 99]);
      const [m0, m1] = [from.w / 2, -g.w / 2], left = clip.filter(([s]) => s < m0), rest = h1.map(([s, z]): P2 => [s, Math.max(foot, z)]).filter(([s]) => s > m1);
      const lift = (l: P2[], s: number): number => { for (let k = 1; k < l.length; k++) if ((l[k - 1][0] - s) * (l[k][0] - s) <= 0 && l[k][0] !== l[k - 1][0]) return l[k - 1][1] + ((l[k][1] - l[k - 1][1]) * (s - l[k - 1][0])) / (l[k][0] - l[k - 1][0]); return top; };
      const z0 = lift(clip, m0 - 0.01), E = 0.004;
      if (left.length > 1) holes.s[0].push([...left, [m0 - E, z0], [m0 - E, foot]] as P2[]);
      if (rest.length > 1) holes.s[1].push([[m1 + E, foot], [m1 + E, z0], ...rest] as P2[]);
    } else { holes.s[last].push(clip); ringOf(from, clip, col.ring, 0.36); }
    outs.push({ f, hole: o });
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), z0 = street(p[0]), z1 = height(q[0], q[1] - 0.6) + 0.02, poly = [[...beside([p, q], t.half), ...beside([p, q], -t.half).reverse()]], z = (x: number, y: number) => z0 + (z1 - z0) * Math.max(0, Math.min(1, (((x - p[0]) * dir[0] + (y - p[1]) * dir[1]) - DARK.half) / (l - DARK.half - 1)));
    const cut = [DARK.half - 0.4, l * 0.5, l].map((s) => [p[0] + dir[0] * s, p[1] + dir[1] * s] as Pt), L = cut.map((c): Pt => [c[0] - dir[1] * t.half, c[1] + dir[0] * t.half]), R = cut.map((c): Pt => [c[0] + dir[1] * t.half, c[1] - dir[0] * t.half]);
    for (let k = 1; k < 3; k++) m.card.cap([[R[k - 1], R[k], L[k], L[k - 1]]], (v) => z(...v) - (k === 1 && v === cut[0] ? 0.01 : 0), col.floor);
    floors.push({ poly, z });
    // The sides stop a walker where there is still room for a head.
    for (const side of [L, R]) for (let k = 1; k < 3; k++) for (let j = 0; j < 4; j++) { const other = side === L ? R : L, near = (i: number): Pt => [side[i][0] + (other[i][0] - side[i][0]) * 0.07, side[i][1] + (other[i][1] - side[i][1]) * 0.07], [u, v] = [near(k - 1), near(k)], mix = (w: number): Pt => [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w], c = mix((j + 0.5) / 4); rails.push([mix(j / 4), mix((j + 1) / 4), z(...c)]); }
  }

  // --- Dark Neville Street.
  const ends: Frame[] = line.map((p, i) => across(p, i === 0 || i === line.length - 1 ? dirs[Math.min(i, last)] : unit([0, 0], [dirs[i - 1][0] + dirs[i][0], dirs[i - 1][1] + dirs[i][1]])));
  let opening: P2[] = [];
  dirs.forEach((dir, i) => {
    const [h] = barrel(line[i], dir, section(DARK.half, SPRING, SPRING, CROWN, 14), i ? ends[i] : west, ends[i + 1], col.brick);
    if (!i) opening = h;
    for (const [side, f] of [["n", walls.n[i]], ["s", walls.s[i]]] as const) {
      const cut = holes[side][i];
      // The holes go down past the floor, so the wall is left open at the foot there.
      face(m.card, f, oblong(-f.w / 2, foot, f.w / 2, SPRING), cut.map((c) => c.map(([s, z]): P2 => [s, Math.max(foot + 0.002, Math.min(SPRING - 0.002, z))])), 0, col.brick);
      if (cut.some((c) => c.some((p) => p[1] > SPRING))) continue;
      m.fine.line(at(f, -f.w / 2, SPRING, 0.01), at(f, f.w / 2, SPRING, 0.01));
    }
    const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), n = Math.round(l / 5.6);
    for (let k = i ? 0 : 0.5; k < n; k += 1) rib(line[i], dir, ((k + (i ? 0.5 : 0)) * l) / n, i);
  });
  /** One rib with its piers. Those over the river have no piers, since the walls are open there. */
  function rib(p: Pt, dir: Pt, s: number, i: number) {
    const c = [s - 0.32, s + 0.32].map((k): Pt => [p[0] + dir[0] * k, p[1] + dir[1] * k]), planes = c.map((q) => across(q, dir)), T = 0.24, shape = section(DARK.half - T, SPRING, SPRING, CROWN - T, 14), outer = section(DARK.half + 0.02, SPRING, SPRING, CROWN + 0.02, 14);
    const tint = RAINBOW[Math.max(0, Math.floor(((-361 - c[0][0]) / 148) * 12)) % 6].clone().lerp(col.brick, 0.25);
    barrel(p, dir, shape, planes[0], planes[1], tint);
    for (const [f, back] of [[planes[0], true], [planes[1], false]] as const) for (let k = 1; k < shape.length; k++) {
      const flip = ([o, z]: P2): P2 => [-o, z], q = [shape[k - 1], shape[k], outer[k], outer[k - 1]].map(flip);
      face(m.card, f, q, [], 0, tint, back);
    }
    for (const [side, w] of [["n", walls.n[i]], ["s", walls.s[i]]] as const) {
      const o = (c[0][0] + c[1][0]) / 2, y = (c[0][1] + c[1][1]) / 2, at0 = (o - w.o[0]) * w.t[0] + (y - w.o[1]) * w.t[1];
      const clear = holes[side][i].every((h) => at0 + 0.8 < Math.min(...h.map((q) => q[0])) || at0 - 0.8 > Math.max(...h.map((q) => q[0])));
      if (clear) { block(m.card, w, oblong(at0 - 0.32, foot, at0 + 0.32, SPRING), 0, T, col.ring); outline(m.ink, w, [[at0 - 0.32, foot], [at0 - 0.32, SPRING], [at0 + 0.32, SPRING], [at0 + 0.32, foot]], T + 0.005, false); }
      else block(m.card, w, oblong(at0 - 0.32, SPRING - 0.4, at0 + 0.32, SPRING), 0.004, T, col.stone, true);
      // Between two ribs, a door or a hoarding in the wall.
      const j = at0 + 2.8;
      if (clear && Math.abs(j) < w.w / 2 - 1.6 && holes[side][i].every((h) => j + 1.7 < Math.min(...h.map((q) => q[0])) || j - 1.7 > Math.max(...h.map((q) => q[0])))) {
        const z = street(o), id = Math.round(o), paint = col.doors[((id % 4) + 4) % 4], r = oblong(j - 1.35, z - 0.3, j + 1.35, z + 2.35);
        block(m.card, w, r, 0, 0.07, paint); outline(m.ink, w, r, 0.075);
        for (let q = z + 0.35; q < z + 2.2; q += 0.25) m.fine.line(at(w, j - 1.35, q, 0.078), at(w, j + 1.35, q, 0.078));
      }
    }
  }
  const back = wall(south.at(-1)!, north.at(-1)!, 0), shut = section(DARK.half, foot, SPRING, CROWN, 14); // the west end is closed
  face(m.card, back, shut, [], 0, col.infill);
  { const z = street(-508), r = oblong(-2, z - 0.3, 2, z + 3); block(m.card, back, r, 0, 0.08, col.doors[0]); outline(m.ink, back, r, 0.085); m.ink.line(at(back, 0, z, 0.085), at(back, 0, z + 3, 0.085)); }
  for (let i = 0; i < dirs.length; i++) {
    const bits = i === 2 ? [0, 0.13, 1] : [0, 1], mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; // it stops climbing at x = -461
    for (let k = 1; k < bits.length; k++) m.card.cap([[mix(south[i], south[i + 1], bits[k - 1]), mix(north[i], north[i + 1], bits[k - 1]), mix(north[i], north[i + 1], bits[k]), mix(south[i], south[i + 1], bits[k])]], ([x]) => street(x), col.floor);
  }
  floors.push({ poly: outlineOf(DARK), z: (x) => street(x) });
  // The floor through the third vault, to the entrance.
  {
    const t = [THROUGH + 0.5 - half / one, THROUGH + 0.5 + half / one].map((k) => k / RIVER.vaults), a = t.map((k): Pt => [ra[0] + (rb[0] - ra[0]) * k, ra[1] + (rb[1] - ra[1]) * k]);
    const hit = (p: Pt): Pt => { const f = walls.s[last], k = ((f.o[0] - p[0]) * f.n[0] + (f.o[1] - p[1]) * f.n[1]) / (d[0] * f.n[0] + d[1] * f.n[1]); return [p[0] + d[0] * k, p[1] + d[1] * k]; }, b = a.map(hit), poly = [a[1], b[1], b[0], a[0]], z0 = street(-490);
    const z = (x: number, y: number) => { const f = walls.s[last], k = -((x - f.o[0]) * f.n[0] + (y - f.o[1]) * f.n[1]); return z0 + (WALKWAY - z0) * Math.max(0, Math.min(1, k / 20)); };
    m.card.cap([poly], (p) => z(...p) - 0.005, col.floor);
    for (const e of [0.03, 0.12, 0.2, 0.8, 0.88, 0.97]) for (let j = 0; j < 12; j++) { const mix = (w: number): Pt => { const u = [a[0][0] + (a[1][0] - a[0][0]) * e, a[0][1] + (a[1][1] - a[0][1]) * e], v = [b[0][0] + (b[1][0] - b[0][0]) * e, b[0][1] + (b[1][1] - b[0][1]) * e]; return [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w]; }; rails.push([mix(j / 12), mix((j + 1) / 12), z(...mix((j + 0.5) / 12))]); } // the vault comes down at the sides
    face(m.card, mouth, oblong(...([a[0], a[1]].map((p) => (p[0] - mouth.o[0]) * mouth.t[0] + (p[1] - mouth.o[1]) * mouth.t[1]).flatMap((s, i) => [s, i ? WALKWAY - 0.005 : WALKWAY - 0.5]) as [number, number, number, number])), [], 0.01, col.stone);
    floors.push({ poly: [[a[1], b[1], b[0], a[0]].map((p, i): Pt => (i === 1 || i === 2 ? [p[0] - d[0] * 0.3, p[1] - d[1] * 0.3] : [p[0] + d[0] * 0.4, p[1] + d[1] * 0.4]))], z });
  }

  // --- Neville Street and Swinegate: walls of brick, and a ceiling on girders.
  for (const s of [NEVILLE, SWINEGATE]) {
    const pale = s === NEVILLE;
    for (const [pts, west1] of [[s.west, true], [s.east, false]] as const) for (let i = 1; i < pts.length; i++) {
      const f = west1 ? wall(pts[i], pts[i - 1], 0) : wall(pts[i - 1], pts[i], 0), low = Math.min(height(...pts[i]), height(...pts[i - 1])) - 1.2, hole = west1 && pale && i === pts.length - 1 ? [[opening[0][0], low + 0.3] as P2, ...opening, [opening.at(-1)![0], low + 0.3] as P2] : undefined;
      face(m.card, f, oblong(-f.w / 2, low, f.w / 2, CEILING), hole ? [hole] : [], 0, pale ? col.panel : col.brick);
      face(m.card, f, oblong(-f.w / 2, low, f.w / 2, CEILING), hole ? [hole] : [], -0.35, col.inner, true); // seen from under the shops, where there is nothing else yet
      if (hole) ringOf(f, hole, col.ring, 0.5);
      const n = Math.round(f.w / (pale ? 3 : 4.5));
      for (let k = 0; k <= n; k++) {
        const c = -f.w / 2 + (f.w * k) / n;
        if (hole && c > opening[0][0] - 0.7 && c < opening.at(-1)![0] + 0.7) continue;
        if (pale) m.ink.line(at(f, c, low + 1, 0.01), at(f, c, CEILING, 0.01)); else if (k && k < n) { block(m.card, f, oblong(c - 0.45, low, c + 0.45, CEILING - 0.6), 0, 0.25, col.ring); outline(m.ink, f, oblong(c - 0.45, low, c + 0.45, CEILING - 0.6), 0.255); }
      }
      for (const z of pale ? [low + 2.1, low + 3.6] : [CEILING - 0.6]) for (const [a, b] of gaps(-f.w / 2, f.w / 2, hole ? [hole] : [], z)) m.fine.line(at(f, a, z, 0.012), at(f, b, z, 0.012));
    }
    for (const [q, f] of [[s.west.at(-1)!, wall(s.west.at(-1)!, s.west.at(-2)!, 0)], [s.east.at(-1)!, wall(s.east.at(-2)!, s.east.at(-1)!, 0)]] as const) { // the ends of the walls, at the south face
      const a = [q[0] - f.n[0] * 0.35, q[1] - f.n[1] * 0.35] as Pt, e = a[0] < q[0] ? wall(a, q, 0) : wall(q, a, 0);
      face(m.card, e, oblong(-e.w / 2, height(...q) - 1.2, e.w / 2, CEILING), [], 0.02, col.stone);
    }
    m.card.cap(streetOf(s), CEILING, col.under, true);
    const [W, E] = [s.west, s.east].map((l) => (t: number) => { const lens = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])), all = lens.reduce((x, y) => x + y, 0); let left = t * all, i = 0; while (i < lens.length - 1 && left > lens[i]) left -= lens[i++]; const k = left / lens[i]; return [l[i][0] + (l[i + 1][0] - l[i][0]) * k, l[i][1] + (l[i + 1][1] - l[i][1]) * k, CEILING - 0.18]; });
    for (let k = 1, n = pale ? 34 : 18; k < n; k++) { beam(m.card, W(k / n), E(k / n), 0.16, pale ? col.stone : col.iron); }
    // Lamps down the middle.
    for (let k = 1, n = pale ? 17 : 8; k < n; k++) { const [a, b] = [W(k / n), E(k / n)], c = [0, 1, 2].map((q) => (a[q] + b[q]) / 2 - (q === 2 ? 0.2 : 0)); m.card.cap([[[c[0] - 1, c[1] - 0.15], [c[0] + 1, c[1] - 0.15], [c[0] + 1, c[1] + 0.15], [c[0] - 1, c[1] + 0.15]]], c[2], col.lamp, true); }
  }

  // What stops a walker down here. The cuts through the model take one height for each wall, and these streets slope.
  const fence = (f: Wall, z: (x: number, y: number) => number, open: [number, number][] = []) => { const n = Math.ceil(f.w / 3); for (let k = 0; k < n; k++) { const [a, b] = [-f.w / 2 + (k * f.w) / n, -f.w / 2 + ((k + 1) * f.w) / n]; for (const [s0, s1] of open.reduce((l: [number, number][], [o0, o1]) => l.flatMap(([p, q]): [number, number][] => [[p, Math.min(q, o0)], [Math.max(p, o1), q]]).filter(([p, q]) => q - p > 0.01), [[a, b]])) { const [p, q] = [s0, s1].map((s) => at(f, s, 0).slice(0, 2) as Pt); rails.push([p, q, z((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)]); } } };
  dirs.forEach((_, i) => { for (const side of ["n", "s"] as const) fence(walls[side][i], street, holes[side][i].filter((h) => Math.min(...h.map((p) => p[1])) < 0.5).map((h) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0]))])); });
  for (const s of [NEVILLE, SWINEGATE]) for (const [pts, w] of [[s.west, true], [s.east, false]] as const) for (let i = 1; i < pts.length; i++) { const f = w ? wall(pts[i], pts[i - 1], 0) : wall(pts[i - 1], pts[i], 0); fence(f, height, s === NEVILLE && w && i === pts.length - 1 ? [[opening[0][0], opening.at(-1)![0]]] : []); }
  // Under the shops and the tower there is only the road. A floor up there marks its walls as belonging to the road.
  floors.push({ poly: [[NEVILLE.west[1], NEVILLE.west[2], NEVILLE.east[2], NEVILLE.east[1]]], z: 9.6, apart: true });

  // --- The outer walls.
  const doors = [streetOf(NEVILLE)[0], streetOf(SWINEGATE)[0]];
  spans.forEach(({ a, b }, i) => {
    const f = wall(a, b, 0), h = f.w / 2, mid = f.o;
    if (h < 0.05 || (a[0] > -213.5 && b[0] > -213.5)) return; // the end of the viaduct
    if (mid[0] > -322.6 && mid[0] < -277.4 && mid[1] > -294.6 && mid[1] < -278.4) return; // against the building beside platform 7
    if (Math.abs((mid[0] - mouth.o[0]) * mouth.n[0] + (mid[1] - mouth.o[1]) * mouth.n[1]) < 0.7 && mid[0] < rb[0] && mid[0] > ra[0]) return; // the river
    const out = outs.find((o) => Math.hypot(o.f.o[0] - mid[0], o.f.o[1] - mid[1]) < 0.01), flat = doors.flatMap((r) => inside(a, b, r)), cut = [...flat, ...(out ? [[Math.min(...out.hole.map((p) => p[0])) - 0.6, Math.max(...out.hole.map((p) => p[0])) + 0.6] as [number, number]] : [])].sort((p, q) => p[0] - q[0]);
    let from = -h;
    for (const [s0, s1] of cut) { blind(f, from, s0, height, i); from = s1; }
    blind(f, from, h, height, i);
    // Nobody goes through at any height, but for the edge that leads to the concourse.
    if (!(mid[0] > -467 && mid[0] < -421 && mid[1] > -317)) { let s = -h; for (const [s0, s1] of [...cut, [h, h] as [number, number]]) { if (s0 - s > 0.05) rails.push([at(f, s, 0).slice(0, 2) as Pt, at(f, s0, 0).slice(0, 2) as Pt]); s = s1; } }
    const top = (s: number) => bed(at(f, s, 0)[0]);
    for (const [s0, s1] of flat) { // girders
      const r = (z: number, up: number): P2[] => [[s0, z], [s1, z], [s1, top(s1) + up], [s0, top(s0) + up]];
      block(m.card, f, r(CEILING - 0.35, -0.03), -0.4, 0.03, col.iron, true); block(m.card, f, oblong(s0, CEILING - 0.35, s1, CEILING - 0.23), -0.5, 0.14, col.iron, true);
      outline(m.ink, f, r(CEILING - 0.35, -0.03), 0.035);
      for (let s = s0 + 1; s < s1 - 0.5; s += 1.5) block(m.card, f, [[s - 0.05, CEILING - 0.23], [s + 0.05, CEILING - 0.23], [s + 0.05, top(s) - 0.1], [s - 0.05, top(s) - 0.1]], 0, 0.1, col.iron);
    }
    if (out) {
      const [s0, s1] = cut.at(-1)!, low = Math.min(...out.hole.map((p) => p[1])) - 0.5;
      face(m.card, f, [[s0, low], [s1, low], [s1, top(s1)], [s0, top(s0)]], [out.hole], 0, col.brick);
      ringOf(f, out.hole, col.ring);
      m.ink.line(at(f, s0, top(s0)), at(f, s1, top(s1)));
    }
    // A parapet on the south side east of the roof, and along New Station Street.
    if (f.n[1] < -0.5 && mid[0] > -340) parapet(f, -h, h, 1.95);
    else if (mid[1] > -279 && mid[0] > -327) parapet(f, -h, h, 1.6);
    else if (f.n[1] < -0.5 && mid[0] < -474 && mid[0] > -600) parapet(f, -h, h, 1.95);
  });

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = [[-240, -310], [-350, -330], [-400, -370], [-470, -390], [-540, -420], [-565, -262]].map(([x, y]) => new Vector3(x, 5, -y));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [], floors, rails, pits: [...PITS.map((p) => p[0]), cover.map((p, i): Pt => { const q = cover[(i + 2) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * 0.1, p[1] + ((q[1] - p[1]) / l) * 0.1]; })],
    rooms: [DARK, LITTLE, WHARF].map((t) => ({ name: t.name, poly: outlineOf(t)[0], below: 8 })),
    update(camera: PerspectiveCamera) {
      const reach = 60 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}
