// Leeds station: the deck with its platforms and tracks, the trainshed of 2002 and the footbridges, on the site of the joint station of 1869.
// Platforms, tracks, stairs and bridges are placed from the map (see bake/station.ts). The heights of the deck, the platforms, the canopies and the
// roof come from the lidar: the roof is six long slopes that each fall to the south, with a strip of glass where one ends and the next starts.
// The steel follows photographs: grey columns that branch near the top, and a truss at each row of them. Platforms 0 to 17.
// Guessed: where each column, lamp and gantry stands, the height of the footbridge floors, and the trains, which are plain ones in plain colours.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { inRing } from "../move/walls.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, flight, bar as beam } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, oblong, outline, type P2, Path, wall, words } from "./kit.ts";
import { BENDS, DECK_OVER, DECK_SOLID, PLATFORMS, PLATFORMS_OVER, PLATFORMS_SOLID, TRACKS } from "./stationplan.ts";

const col = {
  ballast: new Color("#c9bfae"), sleeper: new Color("#a89c8a"), rail: new Color("#7c756b"), steel: new Color("#b4b3ab"), column: new Color("#8d8f8c"), floor: new Color("#e3dccb"), edge: new Color("#f3ecdb"), side: new Color("#bdb29c"), yellow: new Color("#dcc163"),
  roof: new Color("#c9ccc6"), under: new Color("#dcdad0"), pane: new Color("#c3d2cc"), canopy: new Color("#d3d2c7"), dark: new Color("#5f625f"), blue: new Color("#4d5f7d"), white: new Color("#f2ecdd"), seat: new Color("#6f7c88"),
};

const HEIGHTS = [8.65, 8.65, 8.68, 8.72, 9.25, 9.65, 10, 10.3, 10.68, 10.85], AT = [-816, ...BENDS, -108];
/** The height of the ballast. It climbs to the east. */
export const bed = (x: number) => { const i = Math.max(1, Math.min(AT.length - 1, AT.findIndex((a) => a >= x) < 0 ? AT.length - 1 : AT.findIndex((a) => a >= x))), t = Math.max(0, Math.min(1, (x - AT[i - 1]) / (AT[i] - AT[i - 1]))); return HEIGHTS[i - 1] + (HEIGHTS[i] - HEIGHTS[i - 1]) * t; };
const UP = 0.9;
export const platform = (x: number) => bed(x) + UP;
/** The floors of the two footbridges. The western one also leads to the south entrance. */
export const BRIDGE = 15.2, EASTERN = 15.5;

/** A ring with a point wherever the height bends, so that its walls meet the pieces of its top. */
export const bent = (r: Pt[]): Pt[] => r.flatMap((a, i) => {
  const b = r[(i + 1) % r.length], ts = BENDS.map((x) => (x - a[0]) / (b[0] - a[0])).filter((t) => t > 1e-3 && t < 1 - 1e-3).sort((p, q) => p - q);
  return [a, ...ts.map((t): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])];
});

let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
/** A flat piece with both faces. */
const sheet = (a: number[], b: number[], c: number[], d: number[], top: Color, under: Color, t = 0.12) => {
  m.card.tri(a, b, c, top); m.card.tri(a, c, d, top);
  const [e, f, g, h] = [a, b, c, d].map((p) => [p[0], p[1], p[2] - t]);
  m.card.tri(e, g, f, under); m.card.tri(e, h, g, under);
  for (const [p, q, r, s] of [[a, b, e, f], [b, c, f, g], [c, d, g, h], [d, a, h, e]]) { m.card.tri(r, s, q, top); m.card.tri(r, q, p, top); }
};

// --- The trainshed roof --------------------------------------------------------

const HIGH = 25.9, LOW = 21.2;
type Bay = { top: Pt[]; foot: Pt[]; high?: number; low?: number };
/** The upper edge of each slope and the lower one, from west to east. All from the lidar. */
const R1: Pt[] = [[-513.4, -306], [-505, -299.5], [-495, -292.5], [-485, -286.5], [-475, -280], [-461.5, -271.6]], R2: Pt[] = [[-503.5, -321.5], [-495, -315.5], [-485, -309.5], [-475, -303], [-465, -297], [-450.3, -287.6]];
const R3: Pt[] = [[-493.2, -338], [-485, -331.8], [-475, -325.8], [-465, -319.8], [-455, -314.2], [-440.6, -304.9]], R3E: Pt[] = R3.slice(2);
const R4: Pt[] = [[-475, -330.8], [-465, -328.6], [-455, -325.6], [-445, -322.6], [-431, -318.6]];
const MAIN: Pt[] = [[-493.2, -338], [-485, -331.8], [-475, -330.8], [-465, -328.6], [-455, -325.6], [-445, -322.6], [-431, -318.6], [-415, -314.6], [-405, -312.5], [-395, -310.5], [-385, -308.7], [-375, -306.6], [-365, -305], [-355, -303.2], [-345, -301.2], [-335.4, -299.4]];
const R5: Pt[] = [[-486, -354.6], [-475, -349.7], [-465, -345.7], [-455, -342.2], [-445, -338.8], [-435, -335.8], [-425, -333.2], [-415, -330.8], [-405, -328.6], [-395, -326.6], [-385, -324.7], [-375, -322.9], [-365, -321.2], [-355, -319.4], [-345, -317.3], [-336.6, -315.6]];
const R6: Pt[] = [[-478.4, -372.2], [-475, -370.7], [-465, -366.6], [-455, -362.6], [-445, -359], [-435, -355.8], [-425, -352.9], [-415, -350.6], [-405, -348.4], [-395, -346.4], [-385, -344.4], [-375, -342.4], [-365, -340.6], [-355, -338.7], [-345, -337], [-338, -335.8]];
const R7: Pt[] = [[-475.4, -384], [-465, -379.4], [-455, -375.8], [-445, -372.9], [-435, -370.2], [-425, -367.5], [-415, -364.6], [-405, -361.9], [-395, -359.3], [-385, -356.7], [-375, -354.2], [-365, -351.7], [-355, -349.1], [-345, -346.6], [-338.7, -345.1]];
/** The last slope starts beside the hall of the south entrance, whose own roof goes through it. */
const R7S: Pt[] = [[-461, -377.9], ...R7.slice(2)];
const EAVES: Pt[] = [[-460.6, -399.2], [-455, -397.6], [-445, -394.8], [-435, -392], [-425, -389], [-415, -386.1], [-405, -383.2], [-395, -380.3], [-385, -377.4], [-375, -374.4], [-365, -371.6], [-355, -368.9], [-345, -366.2], [-339.8, -364.6]];
const BAYS: Bay[] = [{ top: R1, foot: R2 }, { top: R2, foot: R3 }, { top: R3E, foot: R4, high: 24.4, low: 21 }, { top: MAIN, foot: R5 }, { top: R5, foot: R6 }, { top: R6, foot: R7, high: 26.4 }, { top: R7S, foot: EAVES, low: 19.8 }];

/** The roof as triangles, for finding what is over a point. */
let tiles: number[][][] = [];
const over = (x: number, y: number) => {
  let z = 0;
  for (const [a, b, c] of tiles) {
    const w = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / w, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / w;
    if (u > -0.01 && v > -0.01 && u + v < 1.01) z = Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return z;
};

function trainshed() {
  tiles = [];
  BAYS.forEach(({ top, foot, high = HIGH, low = LOW }, bay) => {
    const T = new Path(top), F = new Path(foot), n = Math.round(T.length / 6.6), k = 4, h = (j: number) => high - (high - low) * (j / k) ** 1.15;
    const row = (i: number) => { const a = T.at((i / n) * T.length), b = F.at((i / n) * F.length); return Array.from({ length: k + 1 }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k, h(j)]); };
    let prev = row(0);
    for (let i = 1; i <= n; i++) {
      const next = row(i);
      for (let j = 0; j < k; j++) {
        // West to east along the top, falling to the south.
        const [a, b, c, d] = [prev[j + 1], next[j + 1], next[j], prev[j]], lower = (p: number[]) => [p[0], p[1], p[2] - 0.35];
        m.card.tri(a, b, c, col.roof); m.card.tri(a, c, d, col.roof);
        m.card.tri(lower(a), lower(c), lower(b), col.under); m.card.tri(lower(a), lower(d), lower(c), col.under);
        tiles.push([a, b, c], [a, c, d]);
        m.fine.line(add(b, [0, 0, 0.01]), add(c, [0, 0, 0.01]));
        // The gable ends.
        for (const [on, p, q] of [[i === 1, d, a], [i === n, b, c]] as const) if (on) {
          m.card.tri(lower(p), lower(q), q, col.canopy); m.card.tri(lower(p), q, p, col.canopy);
          m.ink.line(p, q);
        }
      }
      // The upright glass under the upper edge, seen from the north and, set in a little, from inside.
      const f = wall(next[0].slice(0, 2) as Pt, prev[0].slice(0, 2) as Pt, 0), w = f.w / 2, z0 = bay === 0 || (bay === 3 && next[0][0] > -430) ? high - 4.3 : LOW - 0.5;
      block(m.card, f, oblong(-w, z0, w, high), -0.3, 0, col.pane, true);
      block(m.card, f, oblong(-w, high, w, high + 0.25), -0.5, 0.35, col.canopy, true);
      m.ink.line(at(f, -w, high + 0.25, 0.35), at(f, w, high + 0.25, 0.35)); m.ink.line(at(f, -w, z0 + 0.5, 0.01), at(f, w, z0 + 0.5, 0.01));
      for (let q = 0; q < 4; q++) for (const d of [0.01, -0.31]) m.fine.line(at(f, -w + (q * f.w) / 4, z0, d), at(f, -w + (q * f.w) / 4, high, d));
      m.ink.line(prev[k], next[k]);
      prev = next;
    }
    // A truss every other sheet.
    for (let i = 1; i < n; i += 2) {
      const r = row(i).map((p) => [p[0], p[1], p[2] - 0.42]), a = [r[0][0], r[0][1], low - 0.6], b = [r[k][0], r[k][1], low - 0.6], mid = (t: number) => [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 7) continue;
      beam(m.card, a, b, 0.14, col.steel);
      beam(m.card, a, r[0], 0.12, col.steel);
      beam(m.card, mid(0.28), r[0], 0.08, col.steel); beam(m.card, mid(0.28), r[2], 0.08, col.steel); beam(m.card, mid(0.7), r[2], 0.08, col.steel);
    }
  });
}

/** Rows of columns down the middle of the platforms that are under the roof. */
const ROWS: Pt[][] = [
  [[-505, -302.5], [-470, -281.5]], [[-501, -314.8], [-474, -299.6]], [[-496, -331], [-452, -303.5]],
  [[-480, -335.5], [-462, -329], [-437, -321.2], [-400, -313], [-346, -302.7]], [[-478, -355.5], [-468, -351], [-450, -345.2], [-425, -337.2], [-390, -329.5], [-344, -321.2]],
  [[-470, -372], [-446, -363.5], [-420, -356], [-390, -350], [-346, -340.8]], [[-466, -385.6], [-440, -377.6], [-417, -371.6]], [[-466, -397.6], [-440, -389.6], [-400, -378.4], [-347, -363.7]],
];

function columns() {
  for (const row of ROWS) {
    const p = new Path(row), n = Math.max(1, Math.round(p.length / 13.2));
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * p.length, c = p.at(s), z = platform(c[0]), top = over(...c);
      if (!top || STAIRS.some((k) => near(c, k.a, k.b) < k.w / 2 + 0.9)) continue;
      const fork = Math.min(top - 3.2, 18.4), [q, r] = [p.at(Math.max(0, s - 1)), p.at(Math.min(p.length, s + 1))], l = Math.hypot(r[0] - q[0], r[1] - q[1]), u: Pt = [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
      post(c, z, fork, 0.24);
      for (const [a, b] of [[4.2, 0], [-4.2, 0], [0, 3.6], [0, -3.6]]) {
        const e: Pt = [c[0] + u[0] * a - u[1] * b, c[1] + u[1] * a + u[0] * b], h = over(...e);
        if (h) beam(m.card, [...c, fork - 0.1], [...e, h - 0.36], 0.1, col.steel);
      }
    }
  }
}
/** An upright, eight-sided. */
function post([x, y]: Pt, z0: number, z1: number, r: number, c = col.column, n = 8) {
  for (let i = 0; i < n; i++) {
    const p = (k: number): Pt => [x + r * Math.cos(((k + 0.5) / n) * 2 * Math.PI), y + r * Math.sin(((k + 0.5) / n) * 2 * Math.PI)], [a, b] = [p(i), p(i + 1)];
    m.card.tri([...a, z0], [...b, z0], [...b, z1], c); m.card.tri([...a, z0], [...b, z1], [...a, z1], c);
  }
}
const near = (p: Pt, a: Pt, b: Pt) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };

// --- Deck, platforms and tracks ---------------------------------------------------

function deck(floors: Floor[]) {
  for (const p of [...DECK_SOLID, ...DECK_OVER]) m.card.cap(p, ([x]) => bed(x), col.ballast);
  for (const p of [...PLATFORMS_SOLID, ...PLATFORMS_OVER]) m.card.cap(p, ([x]) => platform(x), col.floor);
  const z = (f: (x: number) => number) => (x: number) => f(x);
  floors.push(...DECK_SOLID.map((poly) => ({ poly, z: z(bed) })), ...PLATFORMS_SOLID.map((poly) => ({ poly, z: z(platform) })),
    // The same again as floors that stand apart, or what stops people up here would stop them in the streets below too.
    ...DECK_SOLID.map((poly) => ({ poly, z: z(bed), apart: true })), ...PLATFORMS_SOLID.map((poly) => ({ poly, z: z(platform), apart: true })),
    ...DECK_OVER.map((poly) => ({ poly, z: z(bed), apart: true })), ...PLATFORMS_OVER.map((poly) => ({ poly, z: z(platform), apart: true })));
  for (const poly of PLATFORMS) for (const r of poly.map(bent)) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const [za, zb] = [platform(a[0]), platform(b[0])];
    m.card.tri([...a, bed(a[0])], [...b, bed(b[0])], [...b, zb], col.side); m.card.tri([...a, bed(a[0])], [...b, zb], [...a, za], col.side);
    m.ink.line([...a, za], [...b, zb]);
    // A white edge and a yellow line, where the platform is wide enough and there is a track beside it.
    const n: Pt = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], by = (d: number): Pt => [mid[0] + n[0] * d, mid[1] + n[1] * d];
    if (l < 2 || !inRing(...by(1.9), poly[0]) || !TRACKS.some((t) => t.some((q, k) => k && near(by(-1.6), t[k - 1], q) < 1.2))) return;
    for (const [d0, d1, c, up] of [[0.02, 0.32, col.edge, 0.012], [0.95, 1.05, col.yellow, 0.012]] as const) {
      const q = (p: Pt, d: number, h: number) => [p[0] + n[0] * d, p[1] + n[1] * d, h + up];
      m.card.tri(q(a, d0, za), q(b, d0, zb), q(b, d1, zb), c); m.card.tri(q(a, d0, za), q(b, d1, zb), q(a, d1, za), c);
    }
  });
}

function tracks() {
  for (const line of TRACKS) {
    const p = new Path(line), stops = [0, ...p.bends(0, p.length), p.length], on = (s: number, d: number, up: number) => { const q = p.at(s, d); return [...q, bed(p.at(s)[0]) + up]; };
    for (let s = 0.4; s < p.length; s += 0.85) m.card.cap([[p.at(s - 0.13, 1.25), p.at(s + 0.13, 1.25), p.at(s + 0.13, -1.25), p.at(s - 0.13, -1.25)]], bed(p.at(s)[0]) + 0.05, col.sleeper);
    for (let i = 1; i < stops.length; i++) for (const d of [-0.72, 0.72]) beam(m.card, on(stops[i - 1] + 1e-4, d, 0.14), on(stops[i] - 1e-4, d, 0.14), 0.045, col.rail);
    for (let i = 1; i < stops.length; i++) m.fine.line(on(stops[i - 1], 0, 4.75), on(stops[i], 0, 4.75));
  }
}

/** Frames over the tracks, which carry the wires. The first ten are on the map. */
const GANTRIES: [Pt, Pt][] = [[[-580.1, -426.5], [-587.9, -399.4]], [[-625.6, -399.9], [-618.8, -433.1]], [[-661.1, -409.4], [-655.7, -439.3]], [[-684.3, -445.8], [-690, -417.8]], [[-719.6, -449.7], [-722, -426.4]], [[-661.5, -395.4], [-671.5, -371.3]], [[-716.8, -408.5], [-724.2, -389.5]], [[-618, -390.2], [-635.2, -349]], [[-577.2, -373], [-592.6, -339.7]], [[-543.2, -418.6], [-561.8, -372.9]], [[-768, -451], [-764, -409]], [[-268, -282], [-271, -336]], [[-232, -280.5], [-236, -321.6]]];
function gantries() {
  for (const [a, b] of GANTRIES) {
    const z = Math.max(platform(a[0]), platform(b[0])), n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.1), p = (t: number, up: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + up];
    for (const t of [0, 1]) beam(m.card, [...(t ? b : a), bed(a[0])], p(t, 6.2), 0.16, col.steel);
    for (const h of [5.5, 6.2]) beam(m.card, p(0, h), p(1, h), 0.07, col.steel);
    for (let k = 0; k < n; k++) beam(m.card, p(k / n, k % 2 ? 6.2 : 5.5), p((k + 1) / n, k % 2 ? 5.5 : 6.2), 0.04, col.steel);
  }
}

/** Canopies outside the big roof: the middle line, the width and the height, from the lidar. */
const CANOPIES: { line: Pt[]; w: number; z: number }[] = [
  { line: [[-717, -390.3], [-660, -365.4], [-600, -339.6], [-560, -321.6], [-528, -307.8]], w: 5.2, z: 12.5 },
  { line: [[-603, -355.7], [-560, -338.3], [-522, -321]], w: 2.8, z: 12.4 },
  { line: [[-626, -382.2], [-600, -370], [-580, -363.2], [-540, -343.8], [-516, -331.2]], w: 5.6, z: 13.5 },
  { line: [[-646, -400.4], [-620, -393.3], [-580, -379.2], [-560, -370.2], [-540, -360.8], [-501, -341.4]], w: 7.6, z: 13.9 },
  { line: [[-522, -372.8], [-494, -359.6]], w: 5, z: 13.9 }, { line: [[-506, -384], [-484, -374.6]], w: 5, z: 14 },
  { line: [[-332, -298], [-314, -294.6], [-284, -295.2]], w: 6, z: 14.6 }, { line: [[-332, -315.4], [-308, -311.4], [-290, -309]], w: 8.4, z: 14.6 },
  { line: [[-332, -336.8], [-308, -331.8], [-290, -328.2]], w: 6, z: 14.5 }, { line: [[-332, -359.8], [-318, -355], [-296, -346.6]], w: 5.4, z: 14.2 },
];
function canopies() {
  for (const { line, w, z } of CANOPIES) {
    const p = new Path(line), stops = [0, ...p.bends(0, p.length), p.length], side = (s: number, d: number) => { const [a, b] = [p.at(Math.max(0, s - 0.5)), p.at(Math.min(p.length, s + 0.5))], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = p.at(s); return [c[0] + ((b[1] - a[1]) / l) * d, c[1] - ((b[0] - a[0]) / l) * d]; };
    // Two leaves that rise to the edges, like a shallow V.
    for (let i = 1; i < stops.length; i++) for (const sg of [-1, 1]) {
      const [s, t] = [stops[i - 1], stops[i]], a = [...side(s, 0), z - 0.25], b = [...side(t, 0), z - 0.25], c = [...side(t, (sg * w) / 2), z], d = [...side(s, (sg * w) / 2), z];
      if (sg > 0) sheet(d, c, b, a, col.canopy, col.under, 0.16); else sheet(a, b, c, d, col.canopy, col.under, 0.16);
      m.ink.line(c, d); if (sg > 0) m.ink.line(a, b);
      for (const [e, f, on] of [[a, d, i === 1], [b, c, i === stops.length - 1]] as const) if (on) m.ink.line(e, f);
    }
    for (let i = 0, n = Math.max(1, Math.round(p.length / 9)); i <= n; i++) {
      const c = p.at(1 + ((p.length - 2) * i) / n);
      post(c, platform(c[0]), z - 0.4, 0.13);
      for (const d of [-1, 1]) beam(m.card, [...c, z - 1.4], [...side(1 + ((p.length - 2) * i) / n, d * (w / 2 - 0.4)), z - 0.2], 0.06, col.column);
    }
  }
}

// --- Footbridges ------------------------------------------------------------------

type Stair = { a: Pt; b: Pt; w: number; z: number };
/** Stairs from the platforms, up from a to b. Places from the map; some start a little further out, so that they are not too steep. */
const STAIRS: Stair[] = [
  { a: [-447.4, -313], b: [-474.1, -330.3], w: 5.6, z: BRIDGE }, { a: [-459, -345.3], b: [-469.8, -350.3], w: 3, z: BRIDGE }, { a: [-455, -365.6], b: [-466, -368.8], w: 2.8, z: BRIDGE }, { a: [-453.4, -376.3], b: [-465, -379.85], w: 2.6, z: BRIDGE }, { a: [-452.6, -393.8], b: [-462.7, -396.05], w: 2.8, z: BRIDGE },
  { a: [-353.6, -304.9], b: [-342.7, -302.8], w: 2.8, z: EASTERN }, { a: [-329.6, -315.9], b: [-340.3, -317.9], w: 2.8, z: EASTERN }, { a: [-331.4, -336.2], b: [-342.2, -338.6], w: 2.4, z: EASTERN }, { a: [-359.6, -366.5], b: [-348.8, -363.6], w: 2.8, z: EASTERN },
];
/** The footbridge of 2002, across the west end of the trainshed, and the one across the east end. */
const WESTERN: Pt[] = [[-477.4, -327], [-475.6, -334], [-472.1, -351.1], [-468.4, -369.3], [-467.5, -381.45]], EAST: Pt[] = [[-340.3, -300.6], [-342.3, -318.3], [-344.2, -338.9], [-346.8, -365]];
const HALF = 2.2;

function footbridge(line: Pt[], z: number, floors: Floor[], open = false) {
  const p = new Path(line), stops = [0, ...p.bends(0, p.length), p.length], stairs = STAIRS.filter((s) => s.z === z);
  const edge = (s: number, sg: number): Pt => { const [a, b] = [p.at(Math.max(0, s - 0.5)), p.at(Math.min(p.length, s + 0.5))], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = p.at(s); return [c[0] + ((b[1] - a[1]) / l) * sg * HALF, c[1] - ((b[0] - a[0]) / l) * sg * HALF]; };
  const ring = [...stops.map((s) => edge(s, 1)), ...[...stops].reverse().map((s) => edge(s, -1))].reverse();
  m.card.cap([ring], z, col.floor); m.card.cap([ring], z - 0.6, col.under, true);
  floors.push({ poly: [ring], z, apart: true });
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], f = wall(a, b, z), w = f.w / 2, gaps = stairs.map((s) => s.b).map((q) => ({ s: (q[0] - f.o[0]) * f.t[0] + (q[1] - f.o[1]) * f.t[1], d: Math.abs((q[0] - f.o[0]) * f.n[0] + (q[1] - f.o[1]) * f.n[1]), w: stairs.find((k) => k.b === q)!.w })).filter((g) => g.d < 1.2 && Math.abs(g.s) < w + 0.5).sort((x, y) => x.s - y.s);
    face(m.card, f, oblong(-w, -0.6, w, 0), [], 0, col.steel);
    for (const h of [-0.6, 0]) m.ink.line(at(f, -w, h, 0), at(f, w, h, 0));
    if (open && i === ring.length / 2 - 1) return; // on to the south entrance
    let from = -w;
    const panel = (s0: number, s1: number) => { balustrade(m, f, s0, s1); };
    for (const g of gaps) { panel(from, g.s - g.w / 2 - 0.1); from = g.s + g.w / 2 + 0.1; }
    panel(from, w);
  });
}
/** The older covered bridge outside, now only for staff: a closed box on legs. The top is from the lidar. */
function covered() {
  const a: Pt = [-320.4, -294.6], b: Pt = [-311.6, -355.2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s: number, o: number): Pt => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o], ring = [p(0, -1.7), p(l, -1.7), p(l, 1.7), p(0, 1.7)];
  m.card.cap([ring], 18.6, col.canopy); m.card.cap([ring], 15.3, col.under, true);
  ring.forEach((q, i) => { const f = wall(q, ring[(i + 1) % 4], 0), w = f.w / 2; face(m.card, f, oblong(-w, 15.3, w, 18.6), [], 0, col.canopy); if (w > 5) { face(m.card, f, oblong(-w + 0.6, 16.4, w - 0.6, 17.9), [], 0.015, col.pane); for (let s = -w + 2.4; s < w - 1; s += 2) m.ink.line(at(f, s, 16.4, 0.02), at(f, s, 17.9, 0.02)); outline(m.ink, f, oblong(-w + 0.6, 16.4, w - 0.6, 17.9), 0.02); } outline(m.ink, f, oblong(-w, 15.3, w, 18.6), 0.01); });
  for (const s of [3.4, 17.6, 37.4, 58.6]) for (const o of [-1.2, 1.2]) { const c = p(s, o); post(c, platform(c[0]), 15.3, 0.2); }
}

// --- Trains -----------------------------------------------------------------------

const TRAINS: { from: Pt; west: boolean; cars: number; body: string; band: string; nose: string }[] = [
  { from: [-486, -293.6], west: true, cars: 4, body: "#e9e3d4", band: "#5f7391", nose: "#d9b95c" }, // 1
  { from: [-474, -311], west: true, cars: 3, body: "#7d6a8f", band: "#e9e3d4", nose: "#d9b95c" }, // 5
  { from: [-316, -303.1], west: true, cars: 7, body: "#e8e2d3", band: "#a8534a", nose: "#a8534a" }, // 8, a long one
  { from: [-330, -329.9], west: true, cars: 3, body: "#5f7391", band: "#cfd6d2", nose: "#d9b95c" }, // 12
  { from: [-506, -359.4], west: true, cars: 2, body: "#6f8f86", band: "#e9e3d4", nose: "#d9b95c" }, // 10
  { from: [-372, -364.4], west: true, cars: 4, body: "#e9e3d4", band: "#5f7391", nose: "#d9b95c" }, // 16
];
const CAR = 23, GAP = 0.7;

/** A way along the tracks from a point on one of them, over the joins, with the least turn at each. */
function follow(from: Pt, west: boolean, need: number): Pt[] {
  let best = { off: Infinity, t: TRACKS[0], i: 1 };
  for (const t of TRACKS) t.forEach((q, i) => { const off = i ? near(from, t[i - 1], q) : Infinity; if (off < best.off) best = { off, t, i }; });
  const start = best.t, goes = (l: Pt[]) => (l.at(-1)![0] < l[0][0] === west ? l : [...l].reverse()), first = goes(start), k = start === first ? best.i : start.length - best.i;
  const out: Pt[] = [from, ...first.slice(k)], used = new Set([start]);
  for (let guard = 0; guard < 12 && new Path(out).length < need; guard++) {
    const end = out.at(-1)!, o = out.at(-2)!, way = Math.atan2(end[1] - o[1], end[0] - o[0]);
    const next = TRACKS.filter((t) => !used.has(t)).map((t) => ({ t, l: goes(t) })).filter(({ l }) => Math.hypot(l[0][0] - end[0], l[0][1] - end[1]) < 0.4).map((n) => ({ ...n, turn: Math.abs(Math.sin(Math.atan2(n.l[1][1] - n.l[0][1], n.l[1][0] - n.l[0][0]) - way)) })).sort((a, b) => a.turn - b.turn)[0];
    if (!next) break;
    used.add(next.t); out.push(...next.l.slice(1));
  }
  return out;
}

function trains(rails: Cut[]) {
  for (const t of TRAINS) {
    const p = new Path(follow(t.from, t.west, t.cars * (CAR + GAP) + 1)), [body, band, nose] = [t.body, t.band, t.nose].map((c) => new Color(c));
    for (let i = 0; i < t.cars; i++) {
      const s = i * (CAR + GAP) + 0.3;
      if (s + CAR > p.length) break;
      const a = p.at(s), b = p.at(s + CAR), z = (bed(a[0]) + bed(b[0])) / 2 + 0.18;
      for (const d of [-0.7, 0, 0.7]) rails.push([p.at(s, d), p.at(s + CAR, d), (bed(a[0]) + bed(b[0])) / 2]); // nobody can stand in one
      car(wall(a, b, z), wall(b, a, z), body, band, nose, i === 0, i === t.cars - 1);
    }
  }
}
function car(right: Frame & { w: number }, left: Frame & { w: number }, body: Color, band: Color, nose: Color, first: boolean, last: boolean) {
  const W = 1.36, w = CAR / 2;
  for (const f of [right, left]) {
    // One half of the body each: the side, the shoulder, half the roof.
    for (const [[d0, z0], [d1, z1], c] of [[[W, 0.95], [W, 2.95], body], [[W, 2.95], [1.05, 3.5], body], [[1.05, 3.5], [0, 3.72], col.canopy]] as const) { m.card.tri(at(f, -w, z0, d0), at(f, w, z0, d0), at(f, w, z1, d1), c); m.card.tri(at(f, -w, z0, d0), at(f, w, z1, d1), at(f, -w, z1, d1), c); }
    block(m.card, f, oblong(-w + 1.5, 0.35, w - 1.5, 0.95), 0, W - 0.18, col.dark); // underfloor
    m.card.tri(at(f, -w, 0.95, 0), at(f, w, 0.95, W), at(f, -w, 0.95, W), col.dark); m.card.tri(at(f, -w, 0.95, 0), at(f, w, 0.95, 0), at(f, w, 0.95, W), col.dark);
    face(m.card, f, oblong(-w, 1.02, w, 1.42), [], W + 0.012, band);
    const doors = [-w * 0.45, w * 0.45];
    for (const s of doors) { block(m.card, f, oblong(s - 0.7, 1, s + 0.7, 2.9), W, W + 0.03, band); face(m.card, f, oblong(s - 0.5, 1.85, s - 0.08, 2.7), [], W + 0.04, col.dark); face(m.card, f, oblong(s + 0.08, 1.85, s + 0.5, 2.7), [], W + 0.04, col.dark); outline(m.ink, f, oblong(s - 0.7, 1, s + 0.7, 2.9), W + 0.045); }
    for (let k = 0, n = 10; k < n; k++) { const s = -w + ((k + 0.5) * CAR) / n; if (doors.every((d) => Math.abs(d - s) > 1.6)) { face(m.card, f, oblong(s - 0.85, 1.85, s + 0.85, 2.65), [], W + 0.012, col.dark); } }
    m.ink.line(at(f, -w, 0.95, W), at(f, w, 0.95, W)); m.ink.line(at(f, -w, 2.95, W), at(f, w, 2.95, W));
  }
  const shape: P2[] = [[-W, 0.95], [W, 0.95], [W, 2.95], [1.05, 3.5], [0, 3.72], [-1.05, 3.5], [-W, 2.95]];
  for (const [s, cab] of [[-w, first], [w, last]] as const) {
    const o = at(right, s, 0, 0).slice(0, 2) as Pt, t: Pt = s < 0 ? [-right.n[0], -right.n[1]] : right.n, f: Frame = { o, t, n: s < 0 ? [-right.t[0], -right.t[1]] : right.t, z: right.z };
    // t has to run left to right as seen from outside.
    const g: Frame = { ...f, t: [-f.n[1], f.n[0]] };
    face(m.card, g, shape, [], 0, cab ? nose : col.dark);
    outline(m.ink, g, shape, 0.005);
    if (cab) { face(m.card, g, [[-1.1, 1.95], [1.1, 1.95], [1, 2.95], [-1, 2.95]], [], 0.02, col.dark); for (const e of [-0.95, 0.95]) face(m.card, g, oblong(e - 0.16, 1.3, e + 0.16, 1.5), [], 0.02, col.white); }
  }
}

// --- Signs and benches ------------------------------------------------------------

const NUMBERS: [string, Pt][] = [["1", [-478, -287.4]], ["5", [-486, -319.6]], ["8", [-424, -319.4]], ["9", [-420, -330.6]], ["11", [-440, -341.6]], ["12", [-410, -353.4]], ["15", [-398, -362.4]], ["16", [-404, -379.6]], ["6", [-470, -318]], ["17", [-505, -409.6]], ["2", [-479, -300.4]]];
function furniture(roman: Font) {
  for (const [no, c] of NUMBERS) {
    const z = platform(c[0]);
    post(c, z, z + 3.5, 0.06, col.column, 6);
    for (const f of [wall([c[0], c[1] + 0.5], [c[0], c[1] - 0.5], z), wall([c[0], c[1] - 0.5], [c[0], c[1] + 0.5], z)]) { block(m.card, f, oblong(-0.55, 2.5, 0.55, 3.3), 0, 0.07, col.blue); words(m.card, f, roman, no, 0.5, 0, 2.7, 0.08, col.white); outline(m.ink, f, oblong(-0.55, 2.5, 0.55, 3.3), 0.075); }
  }
  for (const row of ROWS.slice(3)) for (let p = new Path(row), s = 19.8; s < p.length - 8; s += 26.4) {
    const c = p.at(s), d = p.at(s + 1), f = wall(c, d, platform(c[0]));
    if (STAIRS.some((k) => near(c, k.a, k.b) < k.w / 2 + 1.8)) continue;
    block(m.card, f, oblong(-1.4, 0.42, 1.4, 0.5), -0.45, 0.45, col.seat, true); m.card.cap([[at(f, -1.4, 0, -0.45), at(f, -1.4, 0, 0.45), at(f, 1.4, 0, 0.45), at(f, 1.4, 0, -0.45)].map((q) => q.slice(0, 2) as Pt)], f.z + 0.42, col.seat, true);
    for (const e of [-1.1, 1.1]) block(m.card, f, oblong(e - 0.05, 0, e + 0.05, 0.42), -0.35, 0.35, col.column, true);
    outline(m.ink, f, oblong(-1.4, 0.42, 1.4, 0.5), 0.455);
  }
}

export function platforms(_city: City, _height: Height, roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const floors: Floor[] = [], rails: Cut[] = [];
  deck(floors);
  tracks();
  trainshed();
  columns();
  canopies();
  footbridge(WESTERN, BRIDGE, floors, true);
  footbridge(EAST, EASTERN, floors);
  for (const { a, b, w, z } of STAIRS) floors.push(flight(m, rails, { a, b, w, z0: platform(a[0]), z1: z, foot: Math.min(platform(a[0]), platform(b[0])), moving: w > 4 }));
  covered();
  gantries();
  trains(rails);
  furniture(roman);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = [-240, -340, -440, -540, -640, -740].map((x) => new Vector3(x, 10, -(x < -500 ? -390 - (x + 500) * -0.2 : -340)));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [] as Poly[], floors, rails,
    rooms: PLATFORMS.map((p) => ({ name: "Leeds station", poly: p[0], above: 8 })),
    update(camera: PerspectiveCamera) {
      const reach = 75 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}
