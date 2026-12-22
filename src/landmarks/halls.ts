// The later halls of Kirkgate Market, behind the 1904 one: the block shops of 1875, and the halls of 1976 and 1981.
// From the map: the outline, the doors, and every named stall. From the lidar: the ridges of the six blocks, and roofs that step down the hill.
// From reports and photographs: blocks of two storeys with six shops each, white roof timbers, steel lattice roofs with strips of
// glass, orange and pink walls, coloured panels on the columns, and the food court.
// Guessed: the outside walls, the units with no name, the tables, and the exact width of each aisle.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Letters } from "../city/letters.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, City, Poly, Pt, Shop } from "../city/types.ts";
import { inRing } from "../move/walls.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, clip, drum, face, type Frame, oblong, outline, run, turned, wall } from "./kit.ts";
import { assign, type Row, slots, stalls, upstairs } from "./stalls.ts";

export const BACK = ["1875 Hall", "1976 Hall", "1981 Hall"];

const col = {
  brick: new Color("#c99b87"), clad: new Color("#d9d6cb"), white: new Color("#f4f0e4"), slate: new Color("#a9aca8"), glass: new Color("#ffffff"), deck: new Color("#d8d2c2"), under: new Color("#e6ddc8"), steel: new Color("#e3dcc4"), post: new Color("#8f9491"),
  orange: new Color("#cf8a57"), pink: new Color("#b0587c"), purple: new Color("#7f5f8a"), yellow: new Color("#d8bc5e"), green: new Color("#5b7f5e"), stone: ["#d9d1bf", "#d2c9b5", "#dfd8c8"].map((c) => new Color(c)), screed: ["#cfccc2", "#c9c6bb", "#d3d0c6"].map((c) => new Color(c)),
  dark: new Color("#6f6a62"), pane: new Color("#a3aca6"), table: new Color("#c9a273"), cream: new Color("#f7f1e1"), banner: new Color("#4f6b58"), screen: new Color("#a9c4cc"),
};
const m = { card: new Sheet(), ink: new Sheet(), near: new Sheet(), fine: new Sheet(), glass: new Sheet() };

/** The halls sit a little off the grid, so they are set out on their own axes: a runs east, b north, from the corner where all three meet. */
const O: Pt = [139.99, -22.38], U: Pt = [0.99907, -0.04322], V: Pt = [0.04322, 0.99907];
const plan = (a: number, b: number): Pt => [O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b];
let ground: Height = () => 0;
const g = (a: number, b: number) => ground(...plan(a, b));

/** The whole floor, and the part of it that the older roof covers. */
const ROOM: Pt[] = [[-24.1, -54.2], [94.2, -52.5], [93.5, 46.7], [-23.9, 46.2]];
const OLD: Pt[] = [[-24.1, -54.2], [27.3, -53.45], [27.4, -40.2], [22.5, -40.2], [22.5, -23.8], [0, -23.8], [0, 12.3], [36.9, 12.3], [36.9, 46.45], [-23.9, 46.2]];
const NEW: Pt[] = [[27.3, -53.45], [94.2, -52.5], [93.5, 46.7], [36.9, 46.45], [36.9, 12.3], [0, 12.3], [0, -23.8], [22.5, -23.8], [22.5, -40.2], [27.4, -40.2]];
/** Doors, on the outside walls. */
const DOORS: [a: number, b: number][] = [[93.7, 33.5], [93.8, 15.7], [93.9, 5.4], [94, -6.4], [94.1, -43.4], [42.7, 46.5], [85.9, 46.6], [40.4, -53.2]];

const old = (a0: number, b0: number, a1: number, b1: number, open: Row["open"], unit = 5.5): Row => ({ box: [a0, b0, a1, b1], open, unit, style: "block" });
const kiosk = (a0: number, b0: number, a1: number, b1: number, open: Row["open"], unit = 4.6): Row => ({ box: [a0, b0, a1, b1], open, unit, style: "kiosk" });
/** The six blocks of 1875, three shops to a side. The southern ones run on to the east. */
const BLOCKS = [old(-23.4, 19.7, -6.9, 29.7, ["n", "s"]), old(-23.4, 4.7, -6.9, 14.2, ["n", "s"]), old(-23.4, -11, -6.9, -0.3, ["n", "s"]), old(-23.4, -26.6, -6.9, -16.4, ["n", "s"]), old(-23.4, -42.2, 12.6, -32.2, ["n", "s"]), old(-23.4, -53.9, 24.4, -47, ["n"], 6.4)];
const ROWS: Row[] = [
  ...BLOCKS,
  old(-18, 36.6, 34, 42, ["n", "s"], 5.2),
  // Under the older roof, east of the blocks.
  kiosk(0.6, 12.5, 36.4, 16.4, ["n"], 5.1), kiosk(31, 19.6, 36.4, 29.6, ["w"], 5), kiosk(0.8, 20.3, 26, 28.6, ["s", "n"], 5),
  kiosk(18, -42, 35.6, -36.4, ["s"], 5.8),
  // 1981.
  kiosk(21, 7.2, 40, 11.9, ["s"], 6.3), kiosk(20, 0.3, 40.6, 3.9, ["n"], 5.1), kiosk(43.6, 0.3, 83.6, 3.9, ["n"], 4.5), kiosk(43.6, 7.8, 84, 15.4, ["n", "s"], 4.5),
  kiosk(47.4, 18.5, 82.6, 32.4, ["n", "s", "e", "w"], 4.4), kiosk(47, 35.4, 69.2, 40, ["n", "s"], 4.4),
  kiosk(89, 24.9, 93, 31.4, ["w"], 3.3), kiosk(89, 18.2, 93, 24.8, ["w"], 6), kiosk(89, 7.4, 93, 13, ["w"], 5.6),
  // 1976.
  kiosk(36.4, -20.2, 42.6, -6.3, ["e", "w"], 4.6), kiosk(36.4, -4.2, 42, -0.5, ["s"], 5.6), kiosk(56, -5.6, 83.6, -0.5, ["s"], 5.5), kiosk(86.6, -36.9, 92.6, -10.2, ["w"], 6.7),
  ...[[62.5, -13.6], [80.2, -14], [63, -31.8], [79.5, -31.8]].map(([a, b]): Row => ({ box: [a - 2.6, b - 2.5, a + 2.6, b + 2.5], open: ["s", "e", "n", "w"], unit: 5, style: "kiosk", island: true })),
];

export function halls(_: Building[], city: City, height: Height, roman: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  ground = height;
  const letters = new Letters(roman), all = slots(ROWS, plan), whole = ROOM.map(([a, b]) => plan(a, b));
  assign(all, city.shops.filter((s) => s.stall && inRing(...s.at, whole)));
  const solids = stalls(m, all, plan, height, letters);

  floor();
  oldRoof();
  newRoof();
  seam();
  for (const r of ROWS) if (r.style === "block") upper(r);
  const annex = outside(city, letters);
  posts();
  tables();
  stage(letters);
  partition();
  for (const [a, b, turn, text] of [[2, 1.5, 0, "1875 HALL"], [44, 5.8, 0, "1981 HALL"], [52, -24, 1, "1976 HALL"]] as [number, number, number, string][]) banner(a, b, turn, text, letters);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new Group().add(new LineSegments(m.fine.edges(), fineInk), new Mesh(m.near.mesh(), paper));
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), new LineSegments(m.ink.edges(), ink), detail);
  const spots = [[-15, 10], [-15, -35], [20, 25], [20, -45], [60, 25], [60, -25], [85, 10]].map(([a, b]) => { const p = plan(a, b); return new Vector3(p[0], height(...p) + 4, -p[1]); });
  const rooms = [{ name: "1875 Hall", poly: OLD }, { name: "1976 Hall", poly: clip(NEW, 0, -60, 100, 0) }, { name: "1981 Hall", poly: clip(NEW, 0, 0, 100, 60) }].map((r) => ({ ...r, poly: r.poly.map(([a, b]) => plan(a, b)) }));
  return {
    group, rooms, stands: all, floors: [], solids: [...solids, ...annex] as Poly[],
    update(camera: PerspectiveCamera) {
      const reach = 60 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

const world = (a: number, b: number, z: number) => [...plan(a, b), z];
/** A flat piece, seen from above in one colour and from below in another. */
function both(a: number[], b: number[], c: number[], d: number[], top: Color, under: Color) {
  m.card.tri(a, b, c, top); m.card.tri(a, c, d, top); m.card.tri(a, c, b, under); m.card.tri(a, d, c, under);
}

function floor() {
  const S = 3;
  for (let i = -9; i < 32; i++) for (let j = -19; j < 16; j++) for (const [area, tones] of [[OLD, col.stone], [NEW, col.screed]] as const) {
    const p = clip(area, i * S, j * S, (i + 1) * S, (j + 1) * S);
    if (p.length > 2) m.card.cap([p.map(([a, b]) => plan(a, b))], ([x, y]) => ground(x, y) + (area === OLD ? 0.07 : 0.062), tones[Math.abs(i * 5 + j * 3 + ((i * j) % 4)) % 3]);
  }
}

// --- Roofs -------------------------------------------------------------------

/** Strips of roof over 1875, from south to north: slate over each block, glass and white boards over each aisle. */
const STRIPS: [b0: number, b1: number, glass: boolean][] = [[-54.4, -46.8, false], [-46.8, -42.4, true], [-42.4, -32, false], [-32, -26.8, true], [-26.8, -16.2, false], [-16.2, -11.2, true], [-11.2, -0.1, false], [-0.1, 4.5, true], [4.5, 14.4, false], [14.4, 19.5, true], [19.5, 29.9, false], [29.9, 36.4, true], [36.4, 42.2, false], [42.2, 46.8, true]];
const EAVE = 6.2;
/** Height of the older roof over a point. */
function oldTop(a: number, b: number) {
  const s = STRIPS.find((x) => b <= x[1]) ?? STRIPS.at(-1)!, k = 1 - Math.abs((b - (s[0] + s[1]) / 2) / ((s[1] - s[0]) / 2)), e = g(a, s[0]) + ((g(a, s[1]) - g(a, s[0])) * (b - s[0])) / (s[1] - s[0]);
  return e + EAVE + Math.max(0, k) * (s[2] ? 1.3 : Math.min(2.4, (s[1] - s[0]) * 0.24));
}
function oldRoof() {
  const W = 5.5;
  for (const [b0, b1, lit] of STRIPS) {
    const mid = (b0 + b1) / 2;
    for (let i = -5; i < 8; i++) for (const [lo, hi] of [[b0, mid], [mid, b1]]) {
      const cut = (y0: number, y1: number, sheet: Sheet, top: Color, under?: Color) => {
        const p = clip(OLD, i * W, y0, (i + 1) * W, y1);
        if (p.length < 3) return;
        const w = p.map(([a, b]) => plan(a, b)), z = new Map(w.map((q, k) => [q.join(), oldTop(p[k][0], p[k][1])])), h = (q: Pt) => z.get(q.join()) ?? 0;
        sheet.cap([w], h, top);
        if (under) sheet.cap([w], h, under, true);
      };
      if (!lit) cut(lo, hi, m.card, col.slate, col.white);
      else { // boards at the eaves, glass above
        const [e, r] = lo === b0 ? [b0, mid] : [b1, mid], k = e + (r - e) * 0.35;
        cut(Math.min(e, k), Math.max(e, k), m.card, col.slate, col.white); cut(Math.min(k, r), Math.max(k, r), m.glass, col.glass);
      }
    }
    // White ties and rafters.
    if (lit) for (let a = -21; a < 37; a += 5.5) if (inRing(a, mid, OLD)) {
      const z = (b: number, d: number) => world(a, b, oldTop(a, b) - d), t = Math.min(z(b0, 0.15)[2], z(b1, 0.15)[2]);
      beam(m.card, world(a, b0, t), world(a, b1, t), 0.09, col.white); beam(m.card, world(a, b0, t), z(mid, 0.12), 0.07, col.white); beam(m.card, world(a, b1, t), z(mid, 0.12), 0.07, col.white); beam(m.card, world(a, mid, t), z(mid, 0.12), 0.06, col.white);
    }
    for (const b of [b0, mid]) for (let a = -24; a < 37; a += 3) if (inRing(a + 0.1, b + 0.01, OLD) && inRing(a + 2.9, b + 0.01, OLD)) m.ink.line(world(a, b, oldTop(a, b) + 0.01), world(a + 3, b, oldTop(a + 3, b) + 0.01));
  }
}

/** The newer roof goes down the hill in bays. Each one tips up to the east, over an upright strip of glass. */
const BAYS = [0, 12, 24, 36.9, 48.4, 60, 71.6, 83, 94.3], LOW = 8.3, HIGH = 9.7;
const bay = (a: number) => { let i = 0; while (i < BAYS.length - 2 && a > BAYS[i + 1]) i++; return i; };
const level = (i: number) => g((BAYS[i] + BAYS[i + 1]) / 2, -3);
function newTop(a: number, b: number, i = bay(a)) { void b; return level(i) + LOW + ((HIGH - LOW) * (a - BAYS[i])) / (BAYS[i + 1] - BAYS[i]); }
function newRoof() {
  for (let i = 0; i < BAYS.length - 1; i++) {
    const [a0, a1] = [BAYS[i], BAYS[i + 1]], p = clip(NEW, a0, -60, a1, 60);
    // Upright cuts keep each piece simple enough to fill.
    for (let b = -54; b < 48; b += 6) {
      const q = clip(p, a0, b, a1, b + 6);
      if (q.length < 3) continue;
      const w = q.map(([a, c]) => plan(a, c)), z = new Map(w.map((v, k) => [v.join(), newTop(q[k][0], 0, i)])), h = (v: Pt) => z.get(v.join()) ?? 0;
      m.card.cap([w], h, col.deck); m.card.cap([w], h, col.under, true);
      const xs = q.map((v) => v[0]);
      if (Math.max(...xs) > a1 - 0.01 && i < BAYS.length - 2) {
        const e = q.filter((v) => v[0] > a1 - 0.01).map((v) => v[1]), [c, d] = [Math.min(...e), Math.max(...e)], lo = newTop(a1, 0, i + 1), hi = newTop(a1, 0, i);
        if (d - c > 0.05) {
          m.glass.tri(world(a1, c, lo), world(a1, d, lo), world(a1, d, hi), col.glass); m.glass.tri(world(a1, c, lo), world(a1, d, hi), world(a1, c, hi), col.glass);
          for (let y = c; y < d; y += 1.5) m.ink.line(world(a1, y, lo), world(a1, y, hi));
          m.ink.line(world(a1, c, hi), world(a1, d, hi)); m.ink.line(world(a1, c, lo), world(a1, d, lo));
        }
      }
    }
    // Lattice girders of light steel tube.
    for (let b = -51; b < 46; b += 6) {
      const n = 6, x = (k: number) => a0 + 0.1 + ((a1 - a0 - 0.2) * k) / n;
      for (let k = 0; k < n; k++) {
        const mid = (x(k) + x(k + 1)) / 2;
        if (!inRing(x(k) + 0.05, b, NEW) || !inRing(x(k + 1) - 0.05, b, NEW)) continue;
        const top = (a: number) => world(a, b, newTop(a, 0, i) - 0.12), low = (a: number) => world(a, b, newTop(a, 0, i) - 1.25);
        beam(m.card, low(x(k)), low(x(k + 1)), 0.05, col.steel); beam(m.card, low(x(k)), top(mid), 0.035, col.steel); beam(m.card, top(mid), low(x(k + 1)), 0.035, col.steel);
        for (const s of [-3, 3]) m.fine.line(low(mid), world(mid, b + s, newTop(mid, 0, i) - 0.1));
      }
    }
  }
}

/** Upright pieces where the two roofs meet at different heights, seen from both sides. */
function seam() {
  const line: Pt[] = [[27.3, -53.4], [27.4, -40.2], [22.5, -40.2], [22.5, -23.8], [0, -23.8], [0, 12.3], [36.9, 12.3], [36.9, 46.4]];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 0.8), east: Pt = [((q[1] - p[1]) / l) * 0.01, (-(q[0] - p[0]) / l) * 0.01];
    for (let k = 0; k < n; k++) {
      const v = [k, k + 1].map((t): Pt => [p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]), mid: Pt = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2], b = bay(mid[0] + east[0]);
      const lo = v.map(([a, c]) => oldTop(a, c) - 0.05), hi = v.map(([a]) => newTop(a, 0, b));
      const [r, s] = [plan(...v[0]), plan(...v[1])];
      both([...r, Math.min(lo[0], hi[0])], [...s, Math.min(lo[1], hi[1])], [...s, Math.max(lo[1], hi[1])], [...r, Math.max(lo[0], hi[0])], col.clad, col.clad);
    }
  }
}

/** The upper floors of the block shops, up to the roof. */
function upper({ box: [a0, b0, a1, b1] }: Row) {
  const sides: [Pt, Pt][] = [[[a0, b0], [a1, b0]], [[a1, b0], [a1, b1]], [[a1, b1], [a0, b1]]];
  // From just under the roof of the shops, which stands level over the highest ground beside them.
  const sill = Math.max(...[b0 - 0.4, b1 + 0.4].flatMap((b) => Array.from({ length: 24 }, (_, i) => g(a0 + ((a1 - a0) * i) / 23, b)))) + 3.05;
  for (const [p, q] of sides) {
    const f = wall(plan(...p), plan(...q), g((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)), top = (s: number) => { const k = s / f.w + 0.5; return oldTop(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k) - f.z; };
    if (Math.abs(q[1] - p[1]) > 1) { // the gable end: a plain wall, up into the roof
      const n = 8, pts = Array.from({ length: n + 1 }, (_, i) => f.w / 2 - (i * f.w) / n);
      face(m.card, f, [[-f.w / 2, sill - f.z], [f.w / 2, sill - f.z], ...pts.map((s): [number, number] => [s, top(s)])], [], 0.004, col.brick);
    } else upstairs(m, f, sill - f.z, top);
  }
}

// --- Outside -------------------------------------------------------------------

/** Walls to the street: brick below, ribbed sheet above. Returns the solid parts. */
function outside(city: City, letters: Letters): Poly[] {
  const ring = ROOM.map(([a, b]) => plan(a, b)), roof = (a: number, b: number) => (inRing(a, b, OLD) ? oldTop(a, b) : newTop(a, b));
  for (let i = 0; i < 3; i++) { // south, east, north; the west side is the wall of the 1904 hall
    const [p, q] = [ROOM[i], ROOM[i + 1]], z = g((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), f = wall(ring[i], ring[i + 1], z), h = f.w / 2, back: Frame = { ...f, o: at(f, 0, 0, -0.3).slice(0, 2) as Pt, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]] };
    const spot = (s: number): Pt => { const k = s / f.w + 0.5; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, foot = (s: number) => ground(...at(f, s, 0).slice(0, 2) as Pt) - z;
    const doors = DOORS.map(([a, b]) => { const w = plan(a, b); return { s: (w[0] - f.o[0]) * f.t[0] + (w[1] - f.o[1]) * f.t[1], off: (w[0] - f.o[0]) * f.n[0] + (w[1] - f.o[1]) * f.n[1] }; }).filter((d) => Math.abs(d.off) < 1.2 && Math.abs(d.s) < h).map((d) => d.s);
    const W = 1.9, cuts = [...new Set([-h, h, ...doors.flatMap((s) => [s - W, s + W]), ...Array.from({ length: Math.ceil(f.w / 1.5) }, (_, k) => -h + k * 1.5)])].sort((a, b) => a - b).filter((s, k, l) => !k || s - l[k - 1] > 0.02);
    for (let k = 1; k < cuts.length; k++) {
      const [s0, s1] = [cuts[k - 1], cuts[k]], mid = (s0 + s1) / 2, door = doors.some((s) => Math.abs(s - mid) < W), e = 0.02, inside = (s: number) => { const v = spot(s); return roof(Math.min(93.4, Math.max(-23.8, v[0])), Math.min(46.1, Math.max(-52.4, v[1]))) - z; };
      const t0 = inside(s0 + e), t1 = inside(s1 - e), y = foot(mid), base = door ? y + 3.1 : y - 1.5, split = Math.max(base, y + 3.1);
      if (!door) face(m.card, f, oblong(s0, base, s1, split), [], 0, col.brick);
      face(m.card, f, [[s0, split], [s1, split], [s1, t1], [s0, t0]], [], 0, col.clad);
      face(m.card, back, [[-s1, base], [-s0, base], [-s0, t0], [-s1, t1]], [], 0, i === 1 && plan(0, 0) && spot(mid)[1] < 0 ? col.orange : col.clad);
      m.fine.line(at(f, s0, split, 0.01), at(f, s0, t0, 0.01));
      m.ink.line(at(f, s0, t0), at(f, s1, t1));
      m.card.tri(at(f, s0, t0), at(f, s1, t1), at(f, s1, t1, -0.3), col.deck); m.card.tri(at(f, s0, t0), at(f, s1, t1, -0.3), at(f, s0, t0, -0.3), col.deck);
    }
    for (const s of doors) {
      const y = foot(s), q3 = (x: number, v: number, d: number) => at(f, x, v, d);
      for (const sg of [-1, 1]) { const x = s + sg * W, c = [q3(x, y - 1, 0), q3(x, y - 1, -0.3), q3(x, y + 3.1, -0.3), q3(x, y + 3.1, 0)]; if (sg > 0) c.reverse(); m.card.tri(c[0], c[1], c[2], col.white); m.card.tri(c[0], c[2], c[3], col.white); m.ink.line(q3(x, y - 0.2, 0.01), q3(x, y + 3.1, 0.01)); }
      const u = [q3(s - W, y + 3.1, -0.3), q3(s + W, y + 3.1, -0.3), q3(s + W, y + 3.1, 0), q3(s - W, y + 3.1, 0)];
      m.card.tri(u[0], u[1], u[2], col.white); m.card.tri(u[0], u[2], u[3], col.white);
      // A canopy with the name on it.
      const c: Frame = { ...f, o: q3(s, 0, 0).slice(0, 2) as Pt, z: z + y };
      block(m.card, c, oblong(-2.7, 3.15, 2.7, 3.95), 0, 0.9, col.banner, true);
      run(m.card, c, -2.7, 2.7, [[0.9, 3.95], [0, 3.95]], col.banner, m.ink, false);
      outline(m.ink, c, oblong(-2.7, 3.15, 2.7, 3.95), 0.905);
      letters.write(m.card, c, "KIRKGATE MARKET", 5, 0.46, 3.55, 0.92, col.cream);
    }
  }
  // The shops along George Street stand against the north side, with nothing behind them.
  const [w, e, ne, nw] = [plan(-23.9, 46.35), plan(38.6, 46.6), plan(38.6, 55.6), plan(-23.8, 47.7)], annex: Pt[][] = [[w, e, ne, nw], [[47.3, 46.8], [81.2, 46.8], [81.4, 56.6], [47.4, 56.1]].map(([a, b]) => plan(a, b)), [[87.6, 46.85], [93.4, 46.85], [93.4, 63.2], [87.4, 63.1]].map(([a, b]) => plan(a, b))];
  const shops: Shop[] = city.shops.filter((s) => s.stall && annex.some((r) => inRing(...s.at, r)));
  for (const r of annex) r.forEach((p, i) => {
    const q = r[(i + 1) % 4], f = wall(p, q, Math.min(ground(...p), ground(...q))), n = Math.max(1, Math.round(f.w / 5)), H = 4.6 + Math.max(ground(...p), ground(...q)) - f.z;
    if (!i) { m.card.cap([r], Math.max(...r.map((v) => ground(...v))) + 4.6, col.deck); }
    const top = Math.max(...r.map((v) => ground(...v))) + 4.6 - f.z;
    face(m.card, f, oblong(-f.w / 2, -1.5, f.w / 2, top), [], 0, col.brick);
    m.ink.line(at(f, -f.w / 2, top), at(f, f.w / 2, top));
    if (f.w < 4 || !i) return;
    for (let k = 0; k < n; k++) {
      const u = path(f, (k + 0.5) / n - 0.5, f.w / n), shop = shops.find((s) => { const d = [s.at[0] - u.o[0], s.at[1] - u.o[1]]; return Math.abs(d[0] * u.t[0] + d[1] * u.t[1]) < u.w / 2 && i === 2; });
      front(u, Math.min(H, 4.2), shop, letters);
    }
  });
  return annex.map((r) => [r]);
}
const path = (f: Frame & { w: number }, k: number, w: number): Frame & { w: number } => { const o = at(f, k * f.w, 0).slice(0, 2) as Pt; return { ...f, o, z: ground(...at({ ...f, o }, 0, 0, 0.5).slice(0, 2) as Pt), w }; };
/** A plain modern shopfront. */
function front(f: Frame & { w: number }, H: number, shop: Shop | undefined, letters: Letters) {
  const h = f.w / 2 - 0.2;
  face(m.card, f, oblong(-h, 0.4, h, H - 1.2), [], 0.03, col.pane); outline(m.ink, f, oblong(-h, 0.4, h, H - 1.2), 0.035);
  for (const s of [-0.33, 0.33]) m.fine.line(at(f, s * h * 2, 0.4, 0.035), at(f, s * h * 2, H - 1.2, 0.035));
  block(m.card, f, oblong(-h, H - 1.1, h, H - 0.4), 0, 0.12, shop ? col.pink : col.white); outline(m.ink, f, oblong(-h, H - 1.1, h, H - 0.4), 0.125);
  if (shop) letters.write(m.near, f, shop.name, h * 2 - 0.4, 0.45, H - 0.75, 0.13, col.cream);
}

// --- Inside ----------------------------------------------------------------------

const clear = (a: number, b: number, r: number) => !ROWS.some(({ box: [a0, b0, a1, b1] }) => a > a0 - r && a < a1 + r && b > b0 - r && b < b1 + r) && !DOORS.some((d) => Math.hypot(d[0] - a, d[1] - b) < r + 2.4);

function posts() {
  const paints = [col.orange, col.pink, col.purple];
  for (const [i, a] of BAYS.slice(1, -1).entries()) for (const b of [-45, -33, -21, -9, 33.8, 43]) {
    if (!inRing(a, b, NEW) || !clear(a, b, 0.45)) continue;
    const p = plan(a, b), z = g(a, b), top = Math.min(newTop(a, b, i), newTop(a, b, i + 1)) - 0.05;
    turned(m.card, p, z, [[0.24, -0.3], [0.24, top - z]], col.post, 4, m.ink, [], false, Math.PI / 4);
    if (b < 0 && a > 40) { turned(m.card, p, z + 3.6, [[0.72, 0], [0.72, top - z - 4.9]], paints[(i + Math.round(b)) & 1 ? 0 : (i % 2) + 1], 4, m.ink, [0, 1], true, Math.PI / 4); m.card.cap([[0, 1, 2, 3].map((k): Pt => [p[0] + 0.72 * Math.cos((k * Math.PI) / 2 + Math.PI / 4), p[1] + 0.72 * Math.sin((k * Math.PI) / 2 + Math.PI / 4)])], z + 3.6, col.post, true); }
  }
  // Timber posts of the older roof, out on the open floor.
  for (let a = -3.6; a < 30; a += 8.8) for (const b of [-46, 17, 33]) if (inRing(a, b, OLD) && clear(a, b, 0.4)) drum(m.card, plan(a, b), g(a, b) - 0.2, oldTop(a, b) - 0.1, 0.13, 0.12, col.green, 8);
}

/** The food court: tables with bright chairs round them. */
function tables() {
  const chairs = [col.pink, col.yellow, col.purple, col.orange];
  for (const [i, [a, b]] of ([[69, -19], [73.5, -19], [69, -23.5], [73.5, -23.5], [69, -28], [73.5, -28], [71, -33], [71, -13.5], [64, -22.5]] as Pt[]).entries()) {
    if (!clear(a, b, 1.1)) continue;
    const p = plan(a, b), z = g(a, b) + 0.07;
    turned(m.card, p, z, [[0.26, 0], [0.26, 0.04], [0.05, 0.06], [0.05, 0.7], [0.55, 0.71], [0.55, 0.76]], col.table, 10, m.ink, [5]);
    for (let k = 0; k < 4; k++) {
      const t = (k * Math.PI) / 2 + 0.4 * i, n: Pt = [Math.cos(t), Math.sin(t)], c: Frame = { o: [p[0] + n[0] * 0.95, p[1] + n[1] * 0.95], t: [-n[1], n[0]], n, z }, tone = chairs[(i + k) % 4];
      block(m.card, c, oblong(-0.2, 0.42, 0.2, 0.47), -0.2, 0.2, tone, true); run(m.card, c, -0.2, 0.2, [[0.2, 0.47], [-0.2, 0.47]], tone, undefined, false);
      block(m.card, c, oblong(-0.2, 0.47, 0.2, 0.86), 0.16, 0.2, tone, true);
      for (const [x, d] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) m.ink.line(at(c, x, 0, d), at(c, x, 0.42, d));
    }
  }
}

/** The stage in the events space, with its screen. */
function stage(letters: Letters) {
  const z = g(52, -47), f = wall(plan(57, -46.5), plan(47, -46.5), z), D = 4;
  block(m.card, f, oblong(-5, -0.5, 5, 0.6), -D, 0, col.dark, true);
  run(m.card, f, -5, 5, [[0, 0.6], [-D, 0.6]], col.dark, m.ink, false);
  for (const s of [-4.8, 4.8]) for (const d of [-0.2, -D + 0.2]) drum(m.card, at(f, s, 0, d).slice(0, 2) as Pt, z + 0.6, z + 4.4, 0.09, 0.09, col.dark, 6);
  block(m.card, f, oblong(-5, 4.2, 5, 5), -0.3, 0, col.dark, true);
  letters.write(m.near, f, "LEEDS KIRKGATE MARKET", 8, 0.5, 4.6, 0.02, col.cream);
  block(m.card, f, oblong(-3.4, 1.3, 3.4, 3.9), -D + 0.3, -D + 0.5, col.dark, true);
  face(m.card, f, oblong(-3.2, 1.45, 3.2, 3.75), [], -D + 0.51, col.screen); outline(m.ink, f, oblong(-3.2, 1.45, 3.2, 3.75), -D + 0.515);
}

/** The wall between 1976 and 1981, over the backs of the stalls, with ways through at both ends and in the middle. */
function partition() {
  for (const [a0, a1] of [[20, 40.6], [43.6, 83.6]]) {
    const f = wall(plan(a0, -0.1), plan(a1, -0.1), g((a0 + a1) / 2, 0)), e = wall(plan(a1, 0.1), plan(a0, 0.1), f.z);
    const cuts = [a0, ...BAYS.filter((a) => a > a0 + 0.1 && a < a1 - 0.1), a1];
    for (let k = 1; k < cuts.length; k++) {
      const [x, y] = [cuts[k - 1], cuts[k]], i = bay((x + y) / 2), s = (a: number) => a - (a0 + a1) / 2, t = (a: number) => newTop(a, 0, i) - f.z - 0.04;
      face(m.card, f, [[s(x), -1.5], [s(y), -1.5], [s(y), t(y)], [s(x), t(x)]], [], 0, col.orange);
      face(m.card, e, [[-s(y), -1.5], [-s(x), -1.5], [-s(x), t(x)], [-s(y), t(y)]], [], 0, col.under);
    }
    for (const a of [a0, a1]) { const c = a === a0 ? wall(plan(a, 0.1), plan(a, -0.1), f.z) : wall(plan(a, -0.1), plan(a, 0.1), f.z); face(m.card, c, oblong(-c.w / 2, -1.5, c.w / 2, newTop(a, 0, bay(a === a0 ? a + 0.1 : a - 0.1)) - f.z), [], 0, col.under); }
  }
}

function banner(a: number, b: number, turn: number, text: string, letters: Letters) {
  const n: Pt = turn ? V : U, z = g(a, b), c = plan(a, b);
  for (const sg of [1, -1]) {
    const k: Pt = [n[0] * sg, n[1] * sg], f: Frame = { o: c, t: [-k[1], k[0]], n: k, z };
    face(m.card, f, oblong(-0.95, 3.9, 0.95, 5.6), [], 0.01, col.banner); outline(m.ink, f, oblong(-0.95, 3.9, 0.95, 5.6), 0.014);
    letters.write(m.near, f, "THE", 1.4, 0.3, 5.2, 0.02, col.cream); letters.write(m.near, f, text.split(" ")[0], 1.6, 0.62, 4.75, 0.02, col.cream); letters.write(m.near, f, text.split(" ")[1], 1.4, 0.34, 4.25, 0.02, col.cream);
  }
}
