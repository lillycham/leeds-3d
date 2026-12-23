// The Aire between its quay walls, Leeds Dam, and the walks beside the water.
// The outline of the water comes from the map and all the levels from the lidar. The map stops the river at the dam, so the line of the lower
// river is traced from the lidar too. The dam is a stone weir, first recorded in 1636 and rebuilt in the middle of the 19th century (its list entry).
// The gates and piers on it, the string of orange floats and the railings follow photographs of 2018 (The Happy Pontist, Yorkshire Bridges 24 and 25).
// Guessed: the shape of the gates and piers, and that all the quays are of stone.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet, split } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { inRing } from "../move/walls.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, face, grow, oblong, Path, turned, wall } from "./kit.ts";
import { RIVER } from "./under.ts";

/** The level of the water above the dam, and below it. */
export const UPPER = -1.95, LOWER = -3.2;
/** From the island to the north bank. */
export const DAM: Pt[] = [[465.7, -441.7], [511.6, -440.1], [558.6, -438.1]];
/** The canal is at the upper level west of the line n·p = c, which runs through the top gates of the lock and over a small weir beside it. */
const LOCK = { n: [0.905, -0.426] as Pt, c: 0.905 * 561.5 + 0.426 * 553 };
const past = (p: Pt) => p[0] * LOCK.n[0] + p[1] * LOCK.n[1] - LOCK.c;
/** Between the gates and the small weir that line is a bank like any other. Its ends, from south to north. */
const BANK = [-547.4, -538.2].map((y): Pt => [(LOCK.c - y * LOCK.n[1]) / LOCK.n[0], y]);
const onLock = (a: Pt, b: Pt) => Math.abs(past(a)) < 0.02 && Math.abs(past(b)) < 0.02;
const withBank = (r: Pt[]) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], up = b[1] > a[1], on = BANK.filter((p) => onLock(a, b) && (p[1] - a[1]) * (p[1] - b[1]) < -0.01); return [a, ...(up ? on : on.reverse())]; });
const BELOW: Pt[] = [...DAM.slice().reverse(), [481, -454], [501, -467.5], [549.5, -503], [598.5, -547], [632, -571.5], [628.5, -577], [619.5, -574], [613.5, -563], [595.5, -553], [570.9, -533.3], [568.7, -537.9], [591, -555.5], [592, -559.5], [588.5, -564], [581.5, -559.5], [564, -549.5], [562, -553], [582.5, -566], [591.5, -570], [602.5, -576], [642.5, -589], [662.5, -593], [694.5, -606], [722.5, -619], [751.5, -633], [763.5, -641], [782, -660.5], [816, -703],
  [816, -647.5], [809, -637.5], [772.5, -609], [765.5, -604], [698.5, -576], [692, -571.5], [677.5, -565], [655.5, -560], [638.5, -547], [630.5, -542], [612, -524.5], [604, -514.5], [597, -509.5], [593, -500.5], [586, -496.5], [585, -488.5], [580, -481.5], [569, -460.5], [559, -449.5]];

const col = { water: new Color("#bccbc8"), foam: new Color("#e9eee6"), stone: new Color("#c6b897"), cap: new Color("#d9ccb0"), walk: new Color("#ebe2cd"), grass: new Color("#dfe0c0"), pier: new Color("#c9c6bb"), iron: new Color("#4f4c49"), float: new Color("#d98a55"), gate: new Color("#6d5f51") };
type Sheets = { card: Sheet; ink: Sheet; fine: Sheet };

const area = (r: Pt[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const turn = (r: Pt[]) => (area(r) > 0 ? r : [...r].reverse());

export function river(city: City, height: Height): Landmark {
  const m: Sheets = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, floors: Floor[] = [], [x0, y0, x1, y1] = city.board, east = city.id === "se", west = city.id === "sw";
  const { mine, rest } = west ? fromCanal(city.water.map(([r]) => turn(r))) : { mine: city.water.map(([r]) => turn(r)), rest: [] }, raw = mine, rings = east ? [...raw.flatMap((r) => split([r], LOCK.n, LOCK.c)).map(([r]) => r).filter((r) => r.reduce((t, p) => t + past(p), 0) < 0).map((r) => ({ r: withBank(r), z: UPPER })), { r: turn(BELOW), z: LOWER }] : raw.map((r) => ({ r, z: UPPER }));
  const houses = city.buildings.flatMap((b) => b.polys.map((q) => q[0]));
  city.water = [...rings.map(({ r }) => [r]), ...rest.map((r) => [r])];
  const wet = (p: Pt) => rings.some(({ r }) => inRing(...p, r)), edge = (a: Pt, b: Pt) => [[0, x0], [1, y0], [0, x1], [1, y1]].some(([k, v]) => Math.abs(a[k] - v) < 0.02 && Math.abs(b[k] - v) < 0.02) || (east && onLock(a, b) && Math.abs((a[1] + b[1] - BANK[0][1] - BANK[1][1]) / 2) > 1);
  const open = (a: Pt, b: Pt) => west && [GATES, RIVER.south].some((l) => [a, b].every((p) => l.some((g) => near(p, g))));
  const dam = (p: Pt) => east && DAM.some((d) => Math.hypot(p[0] - d[0], p[1] - d[1]) < 0.3);
  for (const { r, z } of rings) {
    m.card.cap([r], z, col.water);
    quay(m, r, z, height, wet, (a, b) => edge(a, b) || open(a, b) || (dam(a) && dam(b)), (p) => city.greens.some(([g]) => inRing(...p, g)), (p) => houses.some((h) => inRing(...p, h)), floors);
  }
  if (west) { const f = wall(GATES[1], GATES[0], 0); block(m.card, f, oblong(-f.w / 2, UPPER - 0.5, f.w / 2, 1.5), -0.15, 0.15, col.gate, true); block(m.card, f, oblong(-f.w / 2, 1.5, f.w / 2, 1.58), -0.3, 0.3, col.pier, true); for (const z of [-0.8, 0.5]) for (const d of [-0.155, 0.155]) m.ink.line(at(f, -f.w / 2, z, d), at(f, f.w / 2, z, d)); }
  if (east) { weir(m); lock(m, height); floats(m); }
  if (!west) walks(m, east ? [[[288, -357.5], [303.4, -357], [334, -357.8], [384, -375.4], [408.5, -384.6]]] : [[[241.5, -334.2], [262, -340.5], [272, -345]]], rings, height);

  const body = new Mesh(m.card.mesh(), paper);
  body.receiveShadow = body.castShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = (west ? [[-460, -430], [-430, -520], [-340, -545], [-280, -550]] : east ? [[330, -375], [430, -410], [500, -450], [570, -500]] : [[-150, -500], [-40, -390], [60, -330], [180, -320]]).map(([x, y]) => new Vector3(x, 0, -y));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [], floors, pits: rings.map(({ r }) => grow(r, 0.35)),
    update(camera: PerspectiveCamera) { const reach = 90 / Math.tan((camera.fov * Math.PI) / 360); detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach); },
  };
}

/** River Lock, where the canal comes down to the river, and the ends of the arches that the river comes out of. Corners of the water on the map. */
const GATES: Pt[] = [[-458.23, -513.18], [-457.47, -507.2]], MOUTH: Pt[] = [[-452.5, -401.42], [-483.91, -409.54]];
const near = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;

/** The map has the canal and the river below the station as one sheet of water. The canal is 3 m higher, and stays as it is.
 * The map leaves the water out under the deck of the south entrance. */
function fromCanal(rings: Pt[][]) {
  const both = rings.findIndex((r) => GATES.every((g) => r.some((p) => near(p, g)))), r = rings[both], [i, j] = GATES.map((g) => r.findIndex((p) => near(p, g)));
  const own = r.slice(i, j + 1), [m, n] = MOUTH.map((g) => own.findIndex((p) => near(p, g)));
  return { mine: [[...own.slice(0, m + 1), RIVER.south[1], RIVER.south[0], ...own.slice(n)]], rest: [[...r.slice(j), ...r.slice(0, i + 1)], ...rings.filter((_, k) => k !== both)] };
}

/** The wall down to the water, and a strip of paving that joins it to the ground behind. */
function quay(m: Sheets, r: Pt[], water: number, height: Height, wet: (p: Pt) => boolean, skip: (a: Pt, b: Pt) => boolean, green: (p: Pt) => boolean, built: (p: Pt) => boolean, floors: Floor[]) {
  const n = r.length, STEPS = [0.45, 2, 4, 6], out = STEPS.map((d) => grow(r, d));
  // A path must not hang over other water, so a narrow bank has a narrow strip.
  const row = r.map((p, i) => {
    const pts: Pt[] = [];
    for (const o of out) { const q = o[i], ok = Math.hypot(q[0] - p[0], q[1] - p[1]) < 9 && !wet([p[0] + (q[0] - p[0]) * 1.1, p[1] + (q[1] - p[1]) * 1.1]); pts.push(ok || !pts.length ? q : pts.at(-1)!); }
    return pts;
  });
  let top = r.map((_, i) => Math.max(water + 0.7, Math.min(water + 4, Math.max(height(...row[i][2]), height(...row[i][1])))));
  for (let k = 0; k < 2; k++) top = top.map((z, i) => (top[(i + n - 1) % n] + 2 * z + top[(i + 1) % n]) / 4);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (skip(r[i], r[j]) || Math.hypot(r[j][0] - r[i][0], r[j][1] - r[i][1]) < 0.05) continue;
    // A house that stands in the water has only a low footing in front of it.
    const w = wall(r[i], r[j], 0);
    if ([0.2, 0.5, 0.8].every((t) => built(at(w, (t - 0.5) * w.w, 0, 1).slice(0, 2) as Pt))) {
      const s = w.w / 2, f = { ...wall(r[j], r[i], water), w: w.w };
      block(m.card, f, oblong(-s, -0.4, s, 0.55), -0.8, 0.3, col.stone, true);
      m.ink.line(at(f, -s, 0.55, 0.305), at(f, s, 0.55, 0.305)); m.ink.line(at(f, -s, 0, 0.305), at(f, s, 0, 0.305));
      continue;
    }
    const a = [...r[i], top[i] + 0.05], b = [...r[j], top[j] + 0.05], low = (p: number[], z: number) => [p[0], p[1], z];
    m.card.tri(low(b, water - 0.4), low(a, water - 0.4), a, col.stone); m.card.tri(low(b, water - 0.4), a, b, col.stone);
    m.ink.line(a, b); m.ink.line(low(a, water), low(b, water));
    for (let z = water + 0.45; z < Math.min(a[2], b[2]) - 0.15; z += 0.45) m.fine.line(low(a, z), low(b, z));
    // The strip dips under the ground as soon as the ground is as high as the quay.
    const lift = (k: number, e: number) => { const p = row[e][k]; return [...p, k === 3 || (k > 1 && height(...row[e][k - 1]) > top[e] - 0.05) ? height(...p) - 0.35 : Math.max(top[e], height(...p)) + 0.05]; };
    let [p, q] = [a, b];
    const lawn = green([(row[i][3][0] + row[j][3][0]) / 2, (row[i][3][1] + row[j][3][1]) / 2]);
    STEPS.forEach((_, k) => {
      const [c, d] = [lift(k, i), lift(k, j)], tint = k ? (lawn ? col.grass : col.walk) : col.cap;
      // Outwards is to the right of a to b, so this runs round the other way.
      m.card.tri(p, c, d, tint); m.card.tri(p, d, q, tint);
      if (!k) m.ink.line(c, d);
      if (k < 3) {
        const [h0, h1, h2] = [p, d, c].map((v) => v[2]), l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, u: Pt = [(d[0] - c[0]) / l, (d[1] - c[1]) / l], o = c;
        floors.push({ poly: [[[p[0], p[1]], [c[0], c[1]], [d[0], d[1]], [q[0], q[1]]]], z: (x, y) => { const t = Math.max(0, Math.min(1, ((x - o[0]) * u[0] + (y - o[1]) * u[1]) / l)); return Math.max(h2 + (h1 - h2) * t, Math.min(h0, h2)); } });
      }
      [p, q] = [c, d];
    });
  }
}

/** Water that slides over a long sill, between piers of concrete. */
function weir(m: Sheets) {
  for (let i = 1; i < DAM.length; i++) {
    const f = wall(DAM[i - 1], DAM[i], 0), s = f.w / 2, n = Math.round(f.w / 2);
    const row: [number, number][] = [[-0.5, UPPER - 0.1], [-0.4, UPPER + 0.06], [0.1, UPPER + 0.02], [0.9, UPPER - 0.5], [1.7, LOWER + 0.12], [3.4, LOWER + 0.03]];
    for (let k = 1; k < row.length; k++) {
      const [d0, z0] = row[k - 1], [d1, z1] = row[k], c = k > 3 ? col.foam : col.water;
      m.card.tri(at(f, -s, z1, d1), at(f, s, z1, d1), at(f, s, z0, d0), c); m.card.tri(at(f, -s, z1, d1), at(f, s, z0, d0), at(f, -s, z0, d0), c);
      m.ink.line(at(f, -s, z1, d1), at(f, s, z1, d1));
    }
    for (let k = 1; k < n; k++) { const x = -s + (k * f.w) / n + Math.sin(k * 7.3) * 0.5; m.fine.line(at(f, x, UPPER + 0.03, 0.1), at(f, x, UPPER - 0.49, 0.91)); m.fine.line(at(f, x, UPPER - 0.49, 0.91), at(f, x + 0.1, LOWER + 0.13, 1.71)); }
  }
  // Each pier is long and low, with a rounded back.
  for (const [x, y] of [[470.5, -441.6], [492, -440.8], [524, -439.6], [552, -438.4]]) {
    const f = wall([x, y + 3], [x, y - 5.5], 0), shape: [number, number][] = [[-4.2, LOWER - 0.4], [4.2, LOWER - 0.4], [4.2, LOWER + 0.5], [2.6, UPPER + 0.1], [0.4, UPPER + 0.75], [-2.4, UPPER + 0.8], [-4.2, UPPER + 0.1]];
    block(m.card, f, shape, -0.55, 0.55, col.pier, true);
    for (const d of [-0.555, 0.555]) for (let i = 0; i < shape.length; i++) m.ink.line(at(f, ...shape[i], d), at(f, ...shape[(i + 1) % shape.length], d));
  }
}

/** Leeds Lock: two pairs of gates with their long beams. */
function lock(m: Sheets, height: Height) {
  // The step between the two levels, which the upper gates hide.
  const f = wall([561.4, -553.4], [564.3, -547.3], 0);
  face(m.card, f, oblong(-f.w / 2, LOWER - 0.3, f.w / 2, UPPER), [], 0, col.gate);
  // The little weir beside it.
  const g = wall([568.4, -538.3], [571, -532.9], 0), s = g.w / 2;
  for (const [[d0, z0], [d1, z1], c] of [[[-0.3, UPPER + 0.02], [0.3, UPPER - 0.05], col.water], [[0.3, UPPER - 0.05], [1.2, LOWER + 0.05], col.foam]] as const) { m.card.tri(at(g, -s, z1, d1), at(g, s, z1, d1), at(g, s, z0, d0), c); m.card.tri(at(g, -s, z1, d1), at(g, s, z0, d0), at(g, -s, z0, d0), c); m.ink.line(at(g, -s, z1, d1), at(g, s, z1, d1)); }
  const pairs: { a: Pt; b: Pt; low: number }[] = [{ a: [564.2, -547.9], b: [561.9, -552.9], low: UPPER - 0.4 }, { a: [583.4, -558.9], b: [580.9, -563.5], low: LOWER - 0.3 }];
  for (const { a, b, low } of pairs) {
    const mid: Pt = [(a[0] + b[0]) / 2 - 1.1, (a[1] + b[1]) / 2 + 0.55], z = Math.max(height(a[0] + 1, a[1] + 2), -1) + 0.1;
    for (const [p, q] of [[a, mid], [mid, b]] as const) {
      const g = wall(p, q, 0), s = g.w / 2;
      block(m.card, g, oblong(-s, low, s, z), -0.15, 0.15, col.gate, true);
      block(m.card, g, oblong(-s, z, s, z + 0.08), -0.3, 0.3, col.pier, true);
      for (const d of [-0.155, 0.155]) for (const y of [low + 0.6, z - 0.5]) m.ink.line(at(g, -s, y, d), at(g, s, y, d));
      const out = p === a ? -1 : 1, end = at(g, out * (s + 3.4), z + 0.55), root = at(g, -out * s, z + 0.4);
      beam(m.card, root, end, 0.16, col.pier);
    }
  }
}

/** Orange floats keep boats away from the dam. */
function floats(m: Sheets) {
  const line = new Path([[474.2, -407.2], [468, -420], [455.5, -436.3]]);
  for (let s = 0.8; s < line.length - 0.5; s += 2.1) {
    const a = line.at(s), b = line.at(s + 1.3), f = wall(a, b, UPPER);
    block(m.card, f, [[-0.65, -0.1], [0.65, -0.1], [0.65, 0.22], [0.5, 0.38], [-0.5, 0.38], [-0.65, 0.22]], -0.3, 0.3, col.float, true);
    m.ink.line([...line.at(s + 1.3), UPPER + 0.1], [...line.at(s + 2.1), UPPER + 0.1]);
  }
}

/** Iron posts with ball tops and two rails, along the edge of a riverside walk. */
function walks(m: Sheets, near: Pt[][], rings: { r: Pt[] }[], height: Height) {
  for (const line of near) {
    // Follow the edge of the water between the two ends.
    const [a, b] = [line[0], line.at(-1)!], r = rings[0].r, close = (p: Pt) => r.reduce((k, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(r[k][0] - p[0], r[k][1] - p[1]) ? i : k), 0);
    let [i, j] = [close(a), close(b)], pts: Pt[] = [];
    const go = (from: number, to: number) => { const o: Pt[] = []; for (let k = from; ; k = (k + 1) % r.length) { o.push(r[k]); if (k === to) return o; } };
    pts = [go(i, j), go(j, i)].sort((p, q) => p.length - q.length)[0];
    if (pts[0] === r[i]) pts = pts.slice().reverse(); // the land on the left
    const path = new Path(pts), n = Math.round(path.length / 2), out = path.at(path.length / 2, 1), sg = inRing(...out, r) ? -1 : 1;
    const foot = (s: number) => { const p = path.at(s, sg * 0.25); return [...p, Math.max(height(...path.at(s, sg * 4)), height(...path.at(s, sg * 2)), UPPER + 0.7) - 0.1]; };
    let last: number[] | undefined;
    for (let k = 0; k <= n; k++) {
      const p = foot((k / n) * path.length), up = (z: number, q = p) => [q[0], q[1], q[2] + z];
      turned(m.card, [p[0], p[1]], p[2], [[0.1, 0], [0.1, 0.2], [0.06, 0.25], [0.06, 1.05], [0.05, 1.1], [0.12, 1.2], [0.1, 1.3], [0, 1.34]], col.iron, 6);
      if (last) for (const z of [0.55, 0.98]) beam(m.card, up(z, last), up(z), 0.035, col.iron);
      last = p;
    }
  }
}
