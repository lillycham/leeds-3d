// Inside the Leeds Corn Exchange.
// The size of the room is from a newspaper of May 1861: a market floor of 960 square yards, 75 feet to the roof, and 86 feet from the
// cellar floor. The lidar shows the dome springing from an oval of the same size.
// From the listing text: two storeys of moulded brick arches to 59 offices, a balcony with iron railings on large brackets, the opening
// to the basement and its stairs of 1990, the flagged basement floor. From photographs: the ribs, the glass, the doors in many colours,
// the oval signs over them, the clock, and where the stairs stand.
// Guessed: 32 bays, the exact place and size of the opening and the stairs, which floor a shop is on, and the furniture.
import { Color } from "three";
import type { Letters } from "../city/letters.ts";
import type { Poly, Pt, Shop } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { arch, at, beam, block, clockHands, disc, drum, face, type Frame, oblong, outline, type P2, type Ring, run, sides, skin, turned, wall } from "./kit.ts";
import type { Sheets } from "./stalls.ts";

const col = {
  brick: new Color("#ece2cb"), dado: new Color("#cdb995"), mould: new Color("#b3a68f"), trim: new Color("#ddd0b4"), white: new Color("#f6f1e4"), iron: new Color("#4a4641"), oak: new Color("#a97f56"), plank: new Color("#dcc095"), under: new Color("#e6dcc6"),
  pane: new Color("#a9b5b1"), flags: ["#b9b2a4", "#aea799", "#c3bcae"].map((c) => new Color(c)), pink: new Color("#c06a80"), gold: new Color("#cda85c"), ink: new Color("#4a4036"), cream: new Color("#faf5e6"), red: new Color("#a5524a"), table: new Color("#c9a273"), leaf: new Color("#7f9a6a"),
};
/** The doors are painted every colour. */
const DOORS = ["#8fb0ad", "#a5524a", "#5c7fa6", "#d8bc5e", "#8f7aa6", "#7f9f6a", "#c97f4f", "#4f5f6b", "#c06a80", "#8fb0ad", "#6b8f8a"].map((c) => new Color(c));

/** Half the length and half the width of the room. */
const A = 18.3, B = 14, BAYS = 32;
/** Heights above the foot of the porches: the market floor, the balcony, the basement, the cornice, and the top of the dome. */
const F = 0.45, UP = 5.2, LOW = F - 3.35, CORNICE = 10.5, SPRING = 11.4, RISE = 12.6;
const DEEP = 1.7;
/** The opening in the market floor, off centre so that there is room for the tables. */
const HOLE = { u: 3.2, a: 8.4, b: 6.2 };

/** The glass, in terms of the room: an oval in the crown, and a panel on the north side. The outside of the dome follows these. */
export const GLASS = { crown: 0.7066, panel: [0.78, 0.93] as const, from: Math.PI / 2 - 0.52, to: Math.PI / 2 + 0.52 };
export const ROOM = { a: A, b: B };

type World = (u: number, v: number) => Pt;
export type Shell = { k: number; pts: Pt[]; z: number };

export function cornHall(m: Sheets, plan: World, z0: number, doors: Frame[], angles: number[], outside: (k: number) => Shell, shops: Shop[], letters: Letters) {
  const floors: Floor[] = [], rails: Cut[] = [], solids: Poly[] = [], q3 = (u: number, v: number, z: number) => [...plan(u, v), z0 + z];
  const oval = (a: number, inset = 0): Pt => { const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c / A, s / B); return [A * c - (c / A / l) * inset, B * s - (s / B / l) * inset]; };
  const P = (a: number, inset = 0) => plan(...oval(a, inset));

  // Bays of equal length round the wall, the first one in line with the west door.
  const meets = doors.map((f) => { // where the line straight in from each door comes through the wall
    let best = 0, d = Infinity;
    for (let i = 0; i < 3600; i++) { const p = P((i / 3600) * 2 * Math.PI), s = Math.abs((p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1]), depth = -((p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]); if (depth < 14 && s < d) { d = s; best = (i / 3600) * 2 * Math.PI; } }
    return best;
  });
  const N = 3600, along = [0];
  for (let i = 1; i <= N; i++) { const p = oval(meets[0] + ((i - 1) / N) * 2 * Math.PI), q = oval(meets[0] + (i / N) * 2 * Math.PI); along.push(along[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const edge = (b: number) => { const want = ((((b - 0.5) / BAYS) % 1) + 1) % 1 * along[N]; return meets[0] + (along.findIndex((l) => l >= want) / N) * 2 * Math.PI; };
  const bays = Array.from({ length: BAYS }, (_, i) => wall(P(edge(i + 1)), P(edge(i)), z0)); // each faces the room
  const mid = (i: number) => bays[i].o, near = (p: Pt, skip: Set<number>) => bays.map((_, i) => i).filter((i) => !skip.has(i)).reduce((a, i) => (Math.hypot(mid(i)[0] - p[0], mid(i)[1] - p[1]) < Math.hypot(mid(a)[0] - p[0], mid(a)[1] - p[1]) ? i : a));
  const ways = meets.map((a) => near(P(a), new Set()));

  // Each shop goes to the bay closest to its pin: on the market floor if that is free, or on the balcony.
  const ground = new Map<number, Shop>(), first = new Map<number, Shop>();
  for (const s of shops) { const g = near(s.at, new Set([...ways, ...ground.keys()])), u = near(s.at, new Set(first.keys())), far = (i: number) => Math.hypot(mid(i)[0] - s.at[0], mid(i)[1] - s.at[1]); if (far(g) <= far(u) + 1.5) ground.set(g, s); else first.set(u, s); }
  bays.forEach((f, i) => {
    storey(m, f, F - 0.4, UP - 0.4, F, 2.95, DOORS[(i * 7 + 3) % DOORS.length], ways.includes(i), ground.get(i), letters);
    storey(m, f, UP, CORNICE, UP, UP + 2.65, DOORS[(i * 5 + 1) % DOORS.length], false, first.get(i), letters);
    // A bracket under the balcony, and a lamp on it. Over the balcony, a round boss.
    const p: Frame = { ...f, o: at(f, f.w / 2, 0).slice(0, 2) as Pt }, g: Frame = { o: p.o, t: p.n, n: [-p.t[0], -p.t[1]], z: z0 };
    const scroll: P2[] = [[0, UP - 1.5], [0.22, UP - 1.45], [0.4, UP - 1.05], [0.85, UP - 0.72], [1.35, UP - 0.62], [1.45, UP - 0.38], [0, UP - 0.38]];
    block(m.card, g, scroll, -0.13, 0.13, col.trim, true); outline(m.ink, g, scroll, 0.135); outline(m.ink, g, scroll, -0.135);
    turned(m.near, at(p, 0, 0, 1.55).slice(0, 2) as Pt, z0 + UP - 1.05, [[0, -0.02], [0.13, 0.05], [0.16, 0.18], [0.06, 0.32], [0.03, 0.62]], col.cream, 8);
    drum(m.card, at(p, 0, 0, 0.05).slice(0, 2) as Pt, z0 + 9.75, z0 + 9.99, 0.13, 0.13, col.iron, 8);
  });

  // Rings that run right round.
  const T = 96, round = Array.from({ length: T }, (_, i) => (i / T) * 2 * Math.PI), ring = (inset: number, z: number): Ring => ({ pts: round.map((a) => P(a, inset)), z: z0 + z });
  const hole = (z: number, k = 1): Ring => ({ pts: round.map((a) => plan(HOLE.u + HOLE.a * k * Math.cos(a), HOLE.b * k * Math.sin(a))), z: z0 + z });
  skin(m.card, [ring(0, UP), ring(DEEP, UP)], col.plank, m.ink, [1]);
  skin(m.card, [ring(DEEP, UP), ring(DEEP, UP - 0.32)], col.iron, m.ink, [1]);
  skin(m.card, [ring(DEEP, UP - 0.32), ring(0, UP - 0.4)], col.under);
  skin(m.card, [ring(0, F), hole(F)], col.plank, m.ink, [1]);
  skin(m.card, [hole(F), hole(F - 0.35)], col.iron, m.ink, [1]);
  skin(m.card, [hole(F - 0.35), ring(0, F - 0.4)], col.under);
  skin(m.card, [ring(0, SPRING), ring(0.62, SPRING), ring(0.62, SPRING - 0.2), ring(0.5, SPRING - 0.28), ring(0.42, SPRING - 0.55), ring(0.2, SPRING - 0.62), ring(0.16, CORNICE), ring(0, CORNICE - 0.05)], col.trim, m.ink, [1, 2, 3, 5]);
  for (const a of Array.from({ length: 192 }, (_, i) => (i / 192) * 2 * Math.PI)) m.fine.line([...P(a, 0.44), z0 + SPRING - 0.5], [...P(a, 0.5), z0 + SPRING - 0.3]);
  // Boards of the market floor and the balcony.
  for (let i = 0; i < T; i += 1) { const a = round[i], b = [HOLE.u + HOLE.a * Math.cos(a), HOLE.b * Math.sin(a)], o = oval(a); m.fine.line(q3(o[0], o[1], F + 0.012), q3(b[0], b[1], F + 0.012)); m.fine.line([...P(a), z0 + UP + 0.012], [...P(a, DEEP), z0 + UP + 0.012]); }
  floors.push({ poly: [ring(0, 0).pts, hole(0).pts], z: z0 + F }, { poly: [ring(0, 0).pts, ring(DEEP, 0).pts], z: z0 + UP, apart: true }, { poly: [ring(0, 0).pts], z: z0 + LOW, apart: true });

  basement(m, ring, hole, q3, z0);
  dome(m, plan, z0, angles, outside);

  // Railings round the opening and the balcony, with gaps for the stairs.
  const U = HOLE.u, gap = (u: number, v: number) => v < -4.4 && Math.abs(u - U) < 1.1, top = (u: number, v: number) => u > 8 && Math.abs(v) > 8.15 && Math.abs(v) < 9.65;
  const rail = (line: [number, number][], z: (i: number) => number, skip = (_u: number, _v: number) => false) => {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], [a, b] = [z(i - 1), z(i)];
      if (skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 0.3)), on = (k: number, h: number) => q3(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, a + (b - a) * k + h);
      beam(m.card, on(0, 1.05), on(1, 1.05), 0.04, col.oak); beam(m.card, on(0, 0.12), on(1, 0.12), 0.025, col.iron);
      for (let k = 0; k < n; k++) {
        m.ink.line(on(k / n, 0), on(k / n, 1.03));
        const c = (h: number, w: number) => on((k + 0.5 + w) / n, h); // a pair of scrolls between the bars
        for (const [h0, h1] of [[0.16, 0.56], [0.56, 0.98]]) for (let j = 0; j < 6; j++) { const e = (x: number) => c((h0 + h1) / 2 + ((h1 - h0) / 2) * Math.cos((x / 6) * 2 * Math.PI), 0.36 * Math.sin((x / 6) * 2 * Math.PI)); m.fine.line(e(j), e(j + 1)); }
      }
      rails.push([plan(...p), plan(...q), z0 + (a + b) / 2]);
    }
  };
  const loop = (pts: (a: number) => [number, number]) => [...round, 2 * Math.PI].map((a) => pts(a));
  rail(loop((a) => [U + (HOLE.a + 0.1) * Math.cos(a), (HOLE.b + 0.1) * Math.sin(a)]), () => F, gap);
  rail(loop((a) => oval(a, DEEP - 0.1)), () => UP, top);

  // Down: a landing over the edge of the opening, with a flight each way.
  slab(m, q3, U - 1.1, -HOLE.b - 0.1, U + 1.1, -3.1, F + 0.008); floors.push({ poly: [[[U - 1.1, -HOLE.b - 0.15], [U + 1.1, -HOLE.b - 0.15], [U + 1.1, -3.1], [U - 1.1, -3.1]].map(([u, v]) => plan(u, v))], z: z0 + F });
  rail([[U - 1.1, -3.15], [U + 1.1, -3.15]], () => F);
  for (const s of [-1, 1]) {
    rail([[U + s * 1.05, -HOLE.b - 0.05], [U + s * 1.05, -4.4]], () => F);
    stairs(m, q3, plan, z0, [U + s * 6.42, U + s * 1.1], [-4.4, -3.1], LOW, F, 19, floors, rails, rail);
    // And up: a long iron flight on each side, to the balcony.
    const v = s * 8.9;
    stairs(m, q3, plan, z0, [3.2, 10.2], [v - 0.7, v + 0.7], F, UP, 27, floors, rails, rail);
    slab(m, q3, 10.2, v - 0.7, 12.6, v + 0.7, UP - 0.012);
    floors.push({ poly: [[[10.15, v - 0.7], [12.7, v - 0.7], [12.7, v + 0.7], [10.15, v + 0.7]].map(([a, b]) => plan(a, b))], z: z0 + UP, apart: true });
    // Its sides, up to where they meet the rail of the balcony.
    for (const e of [v - 0.7, v + 0.7]) { const meet = (A - DEEP + 0.1) * Math.sqrt(Math.max(0, 1 - (e / (B - DEEP + 0.1)) ** 2)); if (meet > 10.4) rail([[10.2, e], [meet, e]], () => UP); }
    for (const u of [10.4, 7.6]) drum(m.card, plan(u, v), z0 + F, z0 + (u > 9 ? UP - 0.3 : F + ((u - 3.2) / 7) * (UP - F) - 0.3), 0.09, 0.08, col.iron, 8);
  }
  for (const [u, v] of [[U - 0.9, -3.4], [U + 0.9, -3.4]]) drum(m.card, plan(u, v), z0 + LOW, z0 + F - 0.2, 0.09, 0.09, col.iron, 8);

  furniture(m, plan, z0);
  for (const [i, f] of doors.entries()) passage(m, f, bays[ways[i]], floors);

  // The offices behind the arches, between the ways in.
  const order = doors.map((f, i) => ({ f, b: bays[ways[i]], a: meets[i] })).sort((p, q) => p.a - q.a);
  order.forEach((d, i) => {
    const e = order[(i + 1) % order.length], to = e.a > d.a ? e.a : e.a + 2 * Math.PI, n = 24, a = (k: number) => d.a + ((to - d.a) * k) / n, inner = 1.05 / 16;
    const far = Array.from({ length: n + 1 }, (_, k) => plan(26.7 * Math.cos(a(k)), 20.4 * Math.sin(a(k)))).slice(1, -1), close = Array.from({ length: n + 1 }, (_, k) => P(Math.min(to - inner, Math.max(d.a + inner, a(k)))));
    // From this door's far jamb out, round, and back in along the wall of the room.
    solids.push([[at(d.f, 0.99, 0, -0.5).slice(0, 2) as Pt, ...far.filter((p) => beside(p, d.f, 1) && beside(p, e.f, -1)), at(e.f, -0.99, 0, -0.5).slice(0, 2) as Pt, ...close.reverse()]]);
  });

  const clock = lunettes(m, plan, z0);
  const inward = doors.map((f, i) => ({ f, half: 0.62, end: mid(ways[i]), deep: -((mid(ways[i])[0] - f.o[0]) * f.n[0] + (mid(ways[i])[1] - f.o[1]) * f.n[1]) }));
  return { floors, rails, solids, ways: inward, pits: [ring(0, 0).pts], rooms: [{ name: "Corn Exchange", poly: ring(0, 0).pts }], clock };
}
/** Whether a point on the street wall is clear of a door, on the given side of it. Points far round the building do not matter. */
const beside = (p: Pt, f: Frame, side: number) => { const s = (p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1], d = (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]; return d < -4 || s * side > 1; };

type Lift = (u: number, v: number, z: number) => number[];

/** One bay: a moulded arch with a painted door in it, and an oval sign over the door. */
function storey(m: Sheets, f: Frame & { w: number }, z: number, top: number, floor: number, spring: number, paint: Color, open: boolean, shop: Shop | undefined, letters: Letters) {
  const h = f.w / 2, R = 1, hole = arch(0, R, floor - 0.03, spring, 14), ring = arch(0, R + 0.26, floor - 0.03, spring, 14); // the sill lies just under the floorboards
  face(m.card, f, oblong(-h, z, h, top), [hole], 0, col.brick);
  for (const sg of [-1, 1]) { const a = sg * (R + 0.26), b = sg * h; face(m.card, f, oblong(Math.min(a, b), floor, Math.max(a, b), floor + 1.15), [], 0.012, col.dado); }
  face(m.card, f, ring, [hole], 0.03, col.mould);
  outline(m.ink, f, ring, 0.032); outline(m.ink, f, hole, 0.034);
  for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * Math.PI, r = R + 0.13; m.fine.line(at(f, (r - 0.07) * Math.cos(a), spring + (r - 0.07) * Math.sin(a), 0.034), at(f, (r + 0.07) * Math.cos(a), spring + (r + 0.07) * Math.sin(a), 0.034)); }
  sides(m.card, f, hole, -0.35, 0, col.trim, true);
  if (open) return;
  face(m.card, f, hole, [], -0.35, paint);
  const D = -0.335;
  for (const s of [-0.45, 0.45]) { face(m.card, f, oblong(s - 0.33, floor + 0.85, s + 0.33, spring - 0.32), [], D, col.pane); outline(m.ink, f, oblong(s - 0.33, floor + 0.85, s + 0.33, spring - 0.32), D + 0.004); outline(m.fine, f, oblong(s - 0.33, floor + 0.15, s + 0.33, floor + 0.7), D + 0.004); }
  m.ink.line(at(f, 0, floor, D), at(f, 0, spring - 0.12, D));
  face(m.card, f, arch(0, 0.86, spring - 0.08, spring - 0.02, 12), [], D, col.pane); outline(m.ink, f, arch(0, 0.86, spring - 0.08, spring - 0.02, 12), D + 0.004);
  if (!shop) return;
  const sign = disc(0, 0, 1, 20).map(([s, y]): P2 => [s * 0.76, spring + 0.3 + y * 0.36]);
  block(m.card, f, sign, -0.3, -0.24, col.cream); outline(m.ink, f, sign, -0.236);
  const words = shop.name.split(" "), cut = Math.ceil(words.length / 2), lines = shop.name.length > 13 && words.length > 1 ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [shop.name];
  lines.forEach((l, i) => letters.write(m.near, f, l, lines.length > 1 ? 1.12 : 1.3, 0.25, spring + 0.3 + (lines.length > 1 ? 0.13 - i * 0.27 : 0), -0.23, col.ink));
}

/** From a street door to the market floor, between the offices. */
function passage(m: Sheets, f: Frame, bay: Frame, floors: Floor[]) {
  const W = 0.98, H = 4.3, out = -0.47, q = (s: number, z: number, d: number) => at(f, s, z, d), z = f.z;
  // At the room the passage is as wide as the arch, and runs a little way into it, so that no slit is left between them.
  const R = 1, jamb = (sg: number) => at(bay, -sg * R, 0, -0.33).slice(0, 2) as Pt; // the bay faces the other way
  const [a, b, c, d] = [q(-W, 0, out).slice(0, 2) as Pt, q(W, 0, out).slice(0, 2) as Pt, jamb(1), jamb(-1)];
  const v = (p: Pt, h: number) => [...p, z + h], quad = (e: number[], g: number[], h: number[], i: number[], c4: Color) => { m.card.tri(e, g, h, c4); m.card.tri(e, h, i, c4); };
  quad(v(a, F - 0.1), v(d, F - 0.1), v(d, H), v(a, H), col.brick); quad(v(c, F - 0.1), v(b, F - 0.1), v(b, H), v(c, H), col.brick);
  quad(v(d, H), v(c, H), v(b, H), v(a, H), col.under);
  // The inner faces of both end walls, round their arches.
  const back: Frame = { ...f, o: q(0, 0, out).slice(0, 2) as Pt, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]] };
  face(m.card, back, oblong(-W, F - 0.1, W, H), [arch(0, 0.62, F - 0.09, 3.6)], 0, col.brick);
  const inn: Frame = { ...bay, o: at(bay, 0, 0, -0.352).slice(0, 2) as Pt, t: [-bay.t[0], -bay.t[1]], n: [-bay.n[0], -bay.n[1]] };
  face(m.card, inn, arch(0, R, 2.95, 2.95, 14).slice(2).concat([[-R, H], [R, H]]), [], 0, col.brick);
  const poly: Pt[] = [q(-0.62, 0, 0.12).slice(0, 2) as Pt, q(0.62, 0, 0.12).slice(0, 2) as Pt, q(0.62, 0, out).slice(0, 2) as Pt, b, c, at(bay, -W, 0, 0.05).slice(0, 2) as Pt, at(bay, W, 0, 0.05).slice(0, 2) as Pt, d, a, q(-0.62, 0, out).slice(0, 2) as Pt];
  m.card.cap([poly], z + F + 0.012, col.plank);
  floors.push({ poly: [poly], z: z + F });
}

/** The old cellar: a flagged floor, a painted wall, and white columns under the edge of the opening. */
function basement(m: Sheets, ring: (i: number, z: number) => Ring, hole: (z: number, k?: number) => Ring, q3: Lift, z0: number) {
  skin(m.card, [ring(0, F - 0.4), ring(0, LOW - 0.1)], col.pink); // a little below the flags, so no light shows under it
  const inside = (u: number, v: number) => (u / A) ** 2 + (v / B) ** 2 < 1.02, W = 1.5, L = 0.95;
  m.card.cap([ring(0, 0).pts], z0 + LOW - 0.02, col.flags[1]);
  for (let j = -16; j < 16; j++) for (let i = -14; i < 14; i++) {
    const u = (i + (j % 2 ? 0.5 : 0)) * W, v = j * L, p: [number, number][] = [[u, v], [u + W, v], [u + W, v + L], [u, v + L]];
    if (!p.every(([a, b]) => inside(a, b))) continue;
    const c = col.flags[Math.abs(i * 7 + j * 3 + ((i * j) % 5)) % 3], w = p.map(([a, b]) => q3(a, b, LOW));
    m.card.tri(w[0], w[1], w[2], c); m.card.tri(w[0], w[2], w[3], c);
  }
  const under = hole(0, 1.06).pts;
  for (let i = 4; i < 96; i += 8) turned(m.card, under[i], z0 + LOW, [[0.2, 0], [0.2, 0.15], [0.14, 0.22], [0.13, 2.7], [0.2, 2.82], [0.22, 2.97]], col.white, 10, m.ink, [1]);
}

/** The inside of the dome: boards between white ribs, with the oval of glass in the crown and the panel to the north. */
function dome(m: Sheets, plan: World, z0: number, angles: number[], outside: (k: number) => Shell) {
  const z = (k: number) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - k * k)), p = (a: number, k: number) => [...plan(A * k * Math.cos(a), B * k * Math.sin(a)), z0 + z(k)], n = angles.length;
  const [lo, hi] = GLASS.panel, ks = [GLASS.crown, 0.745, lo, 0.83, 0.88, hi, 0.965, 0.985, 0.996, 1];
  const lit = (i: number, k: number) => { const c = angles[i], d = angles[(i + 1) % n], a = (c + (d < c ? d + 2 * Math.PI : d)) / 2, t = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return t > GLASS.from && t < GLASS.to && k > lo && k < hi; };
  const both = (a: number[], b: number[], c: number[], d: number[]) => { m.card.tri(a, b, c, col.under); m.card.tri(a, c, d, col.under); m.card.tri(a, c, b, col.under); m.card.tri(a, d, c, col.under); };
  /** The same place on the slates, for the sides of the openings. */
  const out = (i: number, k: number) => { const s = outside(k); return [...s.pts[i % n], s.z - 0.12]; };
  for (let i = 0; i < n; i++) {
    const [a, b] = [angles[i], angles[(i + 1) % n]];
    for (let j = 1; j < ks.length; j++) {
      const [k0, k1] = [ks[j - 1], ks[j]];
      if (!lit(i, (k0 + k1) / 2)) { m.card.tri(p(a, k0), p(b, k0), p(b, k1), col.under); m.card.tri(p(a, k0), p(b, k1), p(a, k1), col.under); }
    }
    both(p(a, ks[0]), p(b, ks[0]), out(i + 1, ks[0]), out(i, ks[0]));
    m.ink.line(p(a, ks[0]), p(b, ks[0]));
    if (lit(i, (lo + hi) / 2)) {
      for (const k of [lo, hi]) { both(p(a, k), p(b, k), out(i + 1, k), out(i, k)); m.ink.line(p(a, k), p(b, k)); }
      for (const [e, next] of [[i, (i + n - 1) % n], [i + 1, (i + 1) % n]]) if (!lit(next, (lo + hi) / 2)) for (const [k0, k1] of [[lo, 0.83], [0.83, 0.88], [0.88, hi]]) both(p(angles[e % n], k0), p(angles[e % n], k1), out(e, k1), out(e, k0));
    }
  }
  // Ribs. Some run from one end of the room to the other, and meet there. The rest arch across it.
  const X = 22, Y = 18, r = (i: number, j: number) => { const f = (i / X) * Math.PI, g = (j / Y) * Math.PI, s = 0.99; return [...plan(A * s * Math.cos(f), B * s * Math.sin(f) * Math.cos(g)), z0 + SPRING + RISE * 0.988 * Math.sin(f) * Math.sin(g)]; };
  for (let i = 1; i < X; i++) for (let j = 0; j < Y; j++) { beam(m.card, r(i, j), r(i, j + 1), i % 2 ? 0.045 : 0.075, col.white); }
  for (let j = 1; j < Y; j++) for (let i = 0; i < X; i++) { beam(m.card, r(i, j), r(i + 1, j), 0.06, col.white); if (i > 0 && i < X - 1 && j < Y - 1) m.fine.line(r(i, j), r(i + 1, j + 1)); }
}

/** Where the ribs meet: a half-round plate at each end, one with a clock. */
function lunettes(m: Sheets, plan: World, z0: number) {
  const plates = [-1, 1].map((s): Frame => { const o = plan(s * (A - 0.75), 0), c = plan(0, 0), l = Math.hypot(c[0] - o[0], c[1] - o[1]), n: Pt = [(c[0] - o[0]) / l, (c[1] - o[1]) / l]; return { o, t: [-n[1], n[0]], n, z: z0 }; });
  for (const [i, f] of plates.entries()) {
    const half = (r: number) => arch(0, r, SPRING, SPRING, 16).slice(2);
    block(m.card, f, half(1.75), -0.3, 0, col.white, true); outline(m.ink, f, half(1.75), 0.004); face(m.card, f, half(1.35), [], 0.012, col.iron);
    for (const sg of [-1, 1]) { const c = disc(sg * 0.86, SPRING + 0.38, 0.3, 10); block(m.card, f, c, 0, 0.1, col.gold); outline(m.ink, f, c, 0.104); }
    const c = disc(0, SPRING + 0.68, 0.52, 20);
    block(m.card, f, c, 0, 0.08, i ? col.gold : col.cream); outline(m.ink, f, c, 0.084);
    if (i) { const shield: P2[] = [[0, SPRING + 0.34], [0.24, SPRING + 0.56], [0.25, SPRING + 0.98], [-0.25, SPRING + 0.98], [-0.24, SPRING + 0.56]]; block(m.card, f, shield, 0.08, 0.13, col.cream); outline(m.ink, f, shield, 0.134); }
    else for (let k = 0; k < 12; k++) { const a = (k / 6) * Math.PI; m.ink.line(at(f, 0.4 * Math.cos(a), SPRING + 0.68 + 0.4 * Math.sin(a), 0.085), at(f, 0.48 * Math.cos(a), SPRING + 0.68 + 0.48 * Math.sin(a), 0.085)); }
  }
  return clockHands(plates[0], SPRING + 0.68, 0.1, 0.46);
}

/** A flat piece of floor with an edge and an underside. */
function slab(m: Sheets, q3: Lift, u0: number, v0: number, u1: number, v1: number, z: number) {
  const p: [number, number][] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], T = 0.22, top = p.map(([u, v]) => q3(u, v, z)), low = p.map(([u, v]) => q3(u, v, z - T));
  m.card.tri(top[0], top[1], top[2], col.oak); m.card.tri(top[0], top[2], top[3], col.oak); m.card.tri(low[0], low[2], low[1], col.iron); m.card.tri(low[0], low[3], low[2], col.iron);
  p.forEach((_, i) => { const j = (i + 1) % 4; m.card.tri(low[i], low[j], top[j], col.iron); m.card.tri(low[i], top[j], top[i], col.iron); m.ink.line(top[i], top[j]); });
}

/** A straight flight along the room, from the low end us[0] to the high end us[1]: oak treads on iron strings, a rail on each side. */
function stairs(m: Sheets, q3: Lift, plan: World, z0: number, us: [number, number], vs: [number, number], low: number, high: number, n: number, floors: Floor[], rails: Cut[], rail: (line: [number, number][], z: (i: number) => number) => void) {
  const [u0, u1] = us, [v0, v1] = vs, u = (k: number) => u0 + ((u1 - u0) * k) / n, z = (k: number) => low + ((high - low) * k) / n, up = u1 > u0;
  const quad = (a: number[], b: number[], c: number[], d: number[], c4: Color) => { m.card.tri(a, b, c, c4); m.card.tri(a, c, d, c4); };
  for (let k = 0; k < n; k++) {
    const [a, b] = up ? [u(k), u(k + 1)] : [u(k + 1), u(k)], h = z(k + 1), back = up ? a : b, [p, q] = up ? [v1, v0] : [v0, v1];
    if (k < n - 1) quad(q3(a, v0, h), q3(b, v0, h), q3(b, v1, h), q3(a, v1, h), col.oak);
    quad(q3(back, p, h - (high - low) / n), q3(back, q, h - (high - low) / n), q3(back, q, h), q3(back, p, h), col.iron);
    m.ink.line(q3(back, v0, h), q3(back, v1, h));
  }
  // The strings, and the sloping underside.
  const T = 0.32, [a, b] = [q3(u0, v0, low), q3(u1, v0, high)], [c, d] = [q3(u0, v1, low), q3(u1, v1, high)], drop = (p: number[], t: number) => [p[0], p[1], p[2] + t];
  for (const [p, q] of [[a, b], [c, d]]) { quad(drop(p, -T), drop(q, -T), drop(q, 0.2), drop(p, 0.2), col.iron); quad(drop(p, 0.2), drop(q, 0.2), drop(q, -T), drop(p, -T), col.iron); m.ink.line(drop(p, 0.2), drop(q, 0.2)); m.ink.line(drop(p, -T), drop(q, -T)); }
  if (up) quad(drop(a, -T), drop(c, -T), drop(d, -T), drop(b, -T), col.iron); else quad(drop(a, -T), drop(b, -T), drop(d, -T), drop(c, -T), col.iron);
  const R = 14; // short pieces of rail, so each has the height of the steps beside it
  const line = (v: number) => Array.from({ length: R + 1 }, (_, i): [number, number] => [u0 + ((u1 - u0) * i) / R, v]);
  for (const v of [v0, v1]) rail(line(v), (i) => low + ((high - low) * i) / R);
  // Nobody walks in under the low part of a flight, where a jump would put their head through it.
  const clear = u0 + (u1 - u0) * Math.min(1, (2.95 + T) / (high - low));
  for (const [p, q] of [[[u0, v0], [clear, v0]], [[u0, v1], [clear, v1]], [[clear, v0], [clear, v1]]] as [number, number][][]) rails.push([plan(...p), plan(...q), z0 + low]);
  // A ramp to walk on. It reaches a little past both ends, to meet the floors.
  const o = plan(0, 0), e = plan(1, 0), dir: Pt = [e[0] - o[0], e[1] - o[1]], s = up ? 1 : -1;
  floors.push({ poly: [[[u0 - s * 0.3, v0], [u1 + s * 0.12, v0], [u1 + s * 0.12, v1], [u0 - s * 0.3, v1]].map(([a, b]) => plan(a, b))], z: (x, y) => { const at = (x - o[0]) * dir[0] + (y - o[1]) * dir[1]; return z0 + low + (high - low) * Math.max(0, Math.min(1, (at - u0) / (u1 - u0))); }, apart: true });
}

/** The coffee counter and its tables, on the wide side of the market floor. */
function furniture(m: Sheets, plan: World, z0: number) {
  const o = plan(0, 0), e = plan(1, 0), t: Pt = [e[0] - o[0], e[1] - o[1]], c: Frame = { o: plan(-9.4, 0), t, n: [t[1], -t[0]], z: z0 + F };
  block(m.card, c, oblong(-2, 0, 2, 1.05), -0.8, 0.8, col.red, true); block(m.card, c, oblong(-2.1, 1.05, 2.1, 1.12), -0.9, 0.9, col.table, true); outline(m.ink, c, oblong(-2, 0, 2, 1.05), 0.804);
  block(m.card, c, oblong(-1.2, 1.12, -0.3, 1.6), -0.3, 0.3, col.iron, true); block(m.card, c, oblong(0.4, 1.12, 1.5, 1.4), -0.35, 0.35, col.pane, true);
  for (const [i, [u, v]] of [[-10.5, 4], [-7.6, 4.4], [-10.5, -4], [-7.6, -4.4], [-12.8, 2.2], [-12.8, -2.2], [-5.6, 6.8], [-5.6, -6.8]].entries()) {
    const p = plan(u, v), z = z0 + F;
    turned(m.card, p, z, [[0.24, 0], [0.24, 0.04], [0.04, 0.06], [0.04, 0.7], [0.45, 0.71], [0.45, 0.76]], col.table, 10, m.ink, [5]);
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + i, n: Pt = [Math.cos(a), Math.sin(a)], s: Frame = { o: [p[0] + n[0] * 0.8, p[1] + n[1] * 0.8], t: [-n[1], n[0]], n, z };
      block(m.card, s, oblong(-0.19, 0.42, 0.19, 0.47), -0.19, 0.19, col.oak, true); run(m.card, s, -0.19, 0.19, [[0.19, 0.47], [-0.19, 0.47]], col.oak, undefined, false); block(m.card, s, oblong(-0.19, 0.47, 0.19, 0.85), 0.15, 0.19, col.oak, true);
      for (const [x, d] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) m.ink.line(at(s, x, 0, d), at(s, x, 0.42, d));
    }
  }
  // Palms in tubs, round the edge of the opening and down below.
  for (const [u, v, z] of [[-4.2, 7.9, F], [-4.2, -7.9, F], [12.6, 0, F], [HOLE.u + 5.4, 2.6, LOW], [HOLE.u - 5.4, 2.6, LOW]]) {
    const p = plan(u, v), y = z0 + z;
    turned(m.card, p, y, [[0.22, 0], [0.3, 0.55], [0.26, 0.55], [0.26, 0.5]], col.iron, 8, m.ink, [1]); drum(m.card, p, y + 0.5, y + 1.2, 0.05, 0.04, col.oak, 6);
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + u, d: Pt = [Math.cos(a), Math.sin(a)], r = 0.75 + (k % 3) * 0.15, tip = [p[0] + d[0] * r, p[1] + d[1] * r, y + 1.35 + (k % 2) * 0.3], mid = [p[0] + d[0] * r * 0.5, p[1] + d[1] * r * 0.5, y + 1.75 + (k % 2) * 0.25], w = 0.12, L = [mid[0] - d[1] * w, mid[1] + d[0] * w, mid[2] - 0.05], R = [mid[0] + d[1] * w, mid[1] - d[0] * w, mid[2] - 0.05], s = [p[0], p[1], y + 1.2];
      for (const q of [[s, L, mid], [s, mid, R], [mid, L, tip], [R, mid, tip]]) { m.card.tri(q[0], q[1], q[2], col.leaf); m.card.tri(q[0], q[2], q[1], col.leaf); }
    }
  }
}
