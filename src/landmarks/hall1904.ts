// Inside the 1904 hall of Kirkgate Market.
// From the listing text: a nave with a clerestory, aisles and a central octagon, on 24 clustered columns with gold capitals;
// a balcony on dragon brackets; a giant arch of glazed brick inside each corner entrance, with spiral stairs beside it.
// From photographs: the colours, the frieze, the boards and glass of the roof, the hanging lamps and the clock.
// The height of the roofs and the line of the nave come from the lidar.
// Guessed: the places of the columns, the length of the passages, and how the stalls stand between the ones on the map.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { Poly, Pt } from "../city/types.ts";
import { arch, at, beam, block, clip, clockHands, disc, drum, face, type Frame, oblong, outline, type P2, run, sides, turned, wall } from "./kit.ts";
import type { Row, Sheets } from "./stalls.ts";

const col = {
  green: new Color("#4f6b58"), gold: new Color("#cda85c"), red: new Color("#a5524a"), wing: new Color("#7f3d38"), cream: new Color("#f3ebd8"), tile: new Color("#ead9b6"), band: new Color("#cf9a6b"), faience: new Color("#d3ac7f"), boards: new Color("#efe4cc"),
  slate: new Color("#b4b8ae"), glass: new Color("#ffffff"), pane: new Color("#a9b5b1"), flags: ["#dcd3c0", "#d5ccb8", "#e1d9c8"].map((c) => new Color(c)), dark: new Color("#6f6a62"), black: new Color("#4a4036"), stone: new Color("#ddd2bd"), lamp: new Color("#fdf8e8"),
};
/** Heights above the pavement on Vicar Lane. */
const Z = { balcony: 4.75, capital: 6.9, frieze: 8.45, eave: 9.9, nave: 11.6, ridge: 14.3, wall: 9.5, drum: 14.5, cone: 18.5 };
/** The nave runs north and south about this line, and the octagon stands on it. */
const AXIS = 99, HALF = 6.5, OCT: Pt = [99, -21], R = 7.6, FLAT = R * Math.cos(Math.PI / 8);

/** A way in: the frame of the door in the street front, half its width, and how far the passage runs in. */
export type Way = { f: Frame; half: number; deep: number; /** Where it comes out, if it runs at an angle. */ end?: Pt };
/** The room behind the street fronts, anticlockwise from its north-east corner, and the line of its back wall. */
export type Plan = { ring: Pt[]; ways: Way[]; back: { f: Frame & { w: number }; arches: number[] } };

/** The free-standing stalls. */
export const ISLANDS: Row[] = [
  ...[3.8, -3.6, -11.9, -24, -30.6, -37.2, -43.8].map((y) => [86.9, y, 91.3]),
  ...[9, 2.4, -4.2, -11.4, -24.1, -30.6, -37.2, -43.8, -50.4, -56.6].map((y) => [100.4, y, 105]),
  ...[9, -10, -33, -46].map((y) => [108.6, y, 112]),
].map(([x0, y, x1]): Row => ({ box: [x0, y - 2.2, x1, y + 2.2], open: ["s", "e", "n", "w"], unit: 4.4, style: "old", island: true }));

export function hall1904(m: Sheets, { ring, ways, back }: Plan, base: number, ground: Height) {
  const q3 = (x: number, y: number, z: number) => [x, y, base + z];
  floor(m, ring, ways, ground);
  ring.slice(0, -1).forEach((p, i) => perimeter(m, wall(ring[i + 1], p, base), ways, i === 1 || i === 3, ground));
  rear(m, back, base);
  for (const w of ways) passage(m, w, base);
  roofs(m, ring, base);

  // Columns: eight pairs down the nave, and eight round the octagon. That makes twenty-four, as the listing says.
  const lines = [9.5, 2, -6, -13.4, -35, -42.5, -50, -57], spots: Pt[] = lines.flatMap((y): Pt[] => [[AXIS - HALF, y], [AXIS + HALF, y]]);
  const eight = Array.from({ length: 8 }, (_, i): Pt => { const a = (i * Math.PI) / 4 + Math.PI / 8; return [OCT[0] + R * Math.cos(a), OCT[1] + R * Math.sin(a)]; });
  for (const p of [...spots, ...eight]) column(m, p, ground(...p), base);

  // The frieze and the clerestory, over the columns.
  for (const x of [AXIS - HALF, AXIS + HALF]) for (const [y0, y1, ys] of [[14.6, -17.6, [9.5, 2, -6, -13.4]], [-24.4, -68, [-28, -35, -42.5, -50, -57]]] as [number, number, number[]][]) {
    const nave = x < AXIS ? 1 : -1, a: Pt = [x, nave > 0 ? y1 : y0], b: Pt = [x, nave > 0 ? y0 : y1], f = wall(a, b, base); // faces the nave
    bands(m, f, f.w / 2);
    const other = wall(b, a, base);
    bands(m, other, f.w / 2);
    ys.slice(1).forEach((y, i) => spandrel(m, wall([x, Math.min(y, ys[i])], [x, Math.max(y, ys[i])], base)));
  }
  eight.forEach((p, i) => {
    const q = eight[(i + 1) % 8], inn = wall(q, p, base), out = wall(p, q, base), h = inn.w / 2, open = i === 1 || i === 5; // the north and south sides open on the nave
    bands(m, inn, h, !open); if (!open) { bands(m, out, h, false); }
    spandrel(m, out);
    const upper: P2[] = open ? [[-h, 13.1], [0, Z.ridge], [h, 13.1], [h, Z.drum], [-h, Z.drum]] : oblong(-h, Z.eave, h, Z.drum);
    face(m.card, inn, upper, [], 0, col.cream); face(m.card, out, upper, [], 0, col.cream);
    if (!open) {
      const w = arch(0, h * 0.72, 11.75, 12.1, 10);
      face(m.card, inn, w, [], 0.03, col.pane); outline(m.ink, inn, w, 0.04);
      for (const s of [-0.5, 0, 0.5]) m.ink.line(at(inn, s * h, 11.75, 0.04), at(inn, s * h, 13.6, 0.04));
    }
    // Ribs of the lantern, and the bent trusses that carry it.
    beam(m.card, q3(...p, Z.drum), [OCT[0] + (p[0] - OCT[0]) * 0.34, OCT[1] + (p[1] - OCT[1]) * 0.34, base + Z.cone], 0.13, col.green);
    beam(m.card, q3(...p, Z.nave), [OCT[0] + (p[0] - OCT[0]) * 0.72, OCT[1] + (p[1] - OCT[1]) * 0.72, base + Z.drum + 1.2], 0.09, col.green);
  });
  // The inside of the lantern on top.
  m.card.cap([Array.from({ length: 8 }, (_, i): Pt => { const a = (i * Math.PI) / 4 + Math.PI / 8; return [OCT[0] + 2.6 * Math.cos(a), OCT[1] + 2.6 * Math.sin(a)]; })], base + Z.cone - 0.02, col.cream, true);

  for (const y of [6, -2, -10, -21, -32, -40, -48, -56]) for (const x of [96, 102]) lamp(m, [x, y], base + 6.6, base + 11.5);
  return clock(m, OCT, ground(...OCT));
}

// --- Walls -------------------------------------------------------------------

/** One side of the room, seen from inside. `corner` sides hold a giant arch. */
function perimeter(m: Sheets, f: Frame & { w: number }, ways: Way[], corner: boolean, ground: Height) {
  const h = f.w / 2, door = ways.map((w) => { const p = at(w.f, 0, 0, -w.deep), s = (p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1], off = (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]; return { s, half: w.half, on: Math.abs(off) < 0.3 && Math.abs(s) < h }; }).find((d) => d.on);
  if (corner && door) {
    // Moulded glazed brick: a deep arch, with the door in it and a round window over.
    const B = 2.2, big = arch(door.s, B, -3, 5, 16), hole = oblong(door.s - door.half, -2.9, door.s + door.half, 3.75);
    face(m.card, f, oblong(-h, -3, h, 14.4), [big], 0, col.tile);
    sides(m.card, f, big, -0.5, 0, col.faience, true);
    face(m.card, f, big.map(([s, z]): P2 => [s, z]), [hole], -0.5, col.tile);
    for (const [r0, k, c] of [[0.02, 0.44, col.faience], [0.1, 0.24, col.band]] as const) {
      const ring = Array.from({ length: 17 }, (_, i) => (i / 16) * Math.PI);
      for (let i = 1; i < 17; i++) { const p = (a: number, r: number): P2 => [door.s + r * Math.cos(a), 5 + r * Math.sin(a)]; block(m.card, f, [p(ring[i - 1], B + r0), p(ring[i - 1], B + k), p(ring[i], B + k), p(ring[i], B + r0)], 0, r0 < 0.05 ? 0.12 : 0.2, c); }
      for (const sg of [-1, 1]) { const a = door.s + sg * (B + r0), b = door.s + sg * (B + k); block(m.card, f, oblong(Math.min(a, b), -3, Math.max(a, b), 5), 0, r0 < 0.05 ? 0.12 : 0.2, c); }
    }
    const w = disc(door.s, 5.4, 1.1, 16);
    face(m.card, f, w, [], -0.48, col.pane); outline(m.ink, f, w, -0.47);
    outline(m.ink, f, big, 0.21);
    for (const sg of [-1, 1]) if (h + sg * -door.s > 4.2) stair(m, at(f, door.s + sg * 3.55, 0, 0.95).slice(0, 2) as Pt, ground, f.z + Z.balcony);
    return;
  }
  // Above the shops: glazed brick with an orange band, and doors on to the balcony.
  face(m.card, f, oblong(-h, 3.3, h, Z.wall), [], 0, col.tile);
  face(m.card, f, oblong(-h, Z.wall, h, 14.4), [], 0, col.cream);
  for (const [z0, z1] of [[7.6, 7.95], [8.05, 8.12], [7.43, 7.5]]) face(m.card, f, oblong(-h, z0, h, z1), [], 0.01, col.band);
  const n = Math.max(1, Math.round(f.w / 4.4));
  for (let i = 0; i < n; i++) {
    const s = -h + ((i + 0.5) * f.w) / n, r = arch(s, 0.55, Z.balcony, 6.5, 8);
    face(m.card, f, r.map(([x, z]): P2 => [s + (x - s) * 1.25, z > 5 ? z + 0.1 : z]), [], 0.02, col.green);
    face(m.card, f, r, [], 0.035, col.pane);
    outline(m.ink, f, r, 0.04); m.ink.line(at(f, s, Z.balcony, 0.04), at(f, s, 7.05, 0.04));
  }
  balcony(m, f, h);
  if (door) { // the wall beside the way in
    face(m.card, f, oblong(door.s - door.half - 0.35, -3, door.s + door.half + 0.35, 3.3), [oblong(door.s - door.half, -2.9, door.s + door.half, 3.25)], 0.02, col.faience);
    outline(m.ink, f, oblong(door.s - door.half, -2.9, door.s + door.half, 3.25), 0.03);
  }
}

function balcony(m: Sheets, f: Frame, h: number) {
  const D = 1.7, z = Z.balcony;
  run(m.card, f, -h, h, [[0, z - 0.2], [D, z - 0.2], [D + 0.12, z - 0.12], [D + 0.12, z + 0.02], [0, z + 0.02]], col.green, m.ink);
  // Rail: posts, a top bar, and scrolls between them.
  const n = Math.max(1, Math.round((h * 2) / 2.15)), w = (h * 2) / n;
  for (let i = 0; i <= n; i++) {
    const s = -h + i * w;
    drum(m.card, at(f, s, 0, D - 0.02).slice(0, 2) as Pt, f.z + z, f.z + z + 1.12, 0.07, 0.06, col.green, 6);
    turned(m.card, at(f, s, 0, D - 0.02).slice(0, 2) as Pt, f.z + z + 1.1, [[0.05, 0], [0.11, 0.1], [0, 0.22]], col.gold, 6);
    if (i < n) for (let k = 0; k < 4; k++) {
      const a = s + (k * w) / 4, c = a + w / 8, ring = Array.from({ length: 9 }, (_, j) => (j / 8) * 2 * Math.PI);
      for (let j = 1; j < 9; j++) m.ink.line(at(f, c + 0.2 * Math.cos(ring[j - 1]), z + 0.55 + 0.32 * Math.sin(ring[j - 1]), D), at(f, c + 0.2 * Math.cos(ring[j]), z + 0.55 + 0.32 * Math.sin(ring[j]), D));
      m.ink.line(at(f, a, z + 0.1, D), at(f, a, z + 1, D));
    }
    if (i < n) dragon(m, f, s + w / 2);
  }
  block(m.card, f, oblong(-h, z + 1, h, z + 1.08), D - 0.07, D + 0.03, col.green, true);
  run(m.card, f, -h, h, [[D + 0.03, z + 1.08], [D - 0.07, z + 1.08]], col.green, undefined, false);
  block(m.card, f, oblong(-h, z + 0.08, h, z + 0.12), D - 0.03, D + 0.01, col.green, true);
}

/** A wyvern in profile, looking out from the wall, on its scrolled bracket. Body and wing are cut from separate card. */
const BODY = ([[1.72, 0.86], [1.6, 0.93], [1.52, 1.04], [1.44, 1.16], [1.4, 1.02], [1.27, 1.0], [1.17, 0.86], [1.1, 0.7], [0.9, 0.66], [0.66, 0.6], [0.46, 0.5], [0.32, 0.36], [0.22, 0.16], [0.2, -0.04], [0.28, -0.2], [0.42, -0.22], [0.5, -0.12], [0.44, 0.0], [0.36, -0.04], [0.38, -0.12], [0.31, -0.09], [0.31, 0.08], [0.42, 0.24], [0.6, 0.32], [0.68, 0.18], [0.64, 0.04], [0.8, 0.03], [0.82, 0.2], [0.9, 0.3], [1.1, 0.36], [1.27, 0.5], [1.36, 0.68], [1.48, 0.74], [1.6, 0.72], [1.7, 0.78], [1.58, 0.82]] as P2[]).reverse();
const WING = ([[1.12, 0.62], [1.2, 0.92], [1.1, 1.22], [0.98, 1.02], [0.84, 1.2], [0.72, 0.98], [0.54, 1.12], [0.5, 0.88], [0.24, 0.94], [0.5, 0.66], [0.78, 0.5]] as P2[]).reverse();
function dragon(m: Sheets, f: Frame, s: number) {
  const g: Frame = { o: at(f, s, 0).slice(0, 2) as Pt, t: f.n, n: [-f.t[0], -f.t[1]], z: f.z + Z.balcony - 1.46 };
  block(m.card, g, BODY, -0.06, 0.06, col.red, true);
  outline(m.ink, g, BODY, 0.065); outline(m.ink, g, BODY, -0.065);
  for (const sg of [-1, 1]) {
    const d = sg * 0.1, [d0, d1] = [sg * 0.061, sg * 0.1].sort((a, b) => a - b);
    block(m.card, g, WING, d0, d1, col.wing, true);
    outline(m.ink, g, WING, d + sg * 0.004);
    for (const [x, z] of [[1.1, 1.18], [0.84, 1.15], [0.54, 1.07], [0.27, 0.93]]) m.ink.line(at(g, x, z, d + sg * 0.004), at(g, 1.1, 0.66, d + sg * 0.004));
    face(m.card, g, disc(1.5, 0.94, 0.028, 6), [], sg * 0.07, col.gold, sg < 0);
  }
  // The bracket: a quarter ring from the wall to the balcony.
  const arc = Array.from({ length: 9 }, (_, i) => (i / 8) * (Math.PI / 2));
  for (let i = 1; i < 9; i++) { const p = (a: number, r: number): P2 => [r * (1 - Math.cos(a)) + 0.02, -0.35 + r * Math.sin(a)]; block(m.card, g, [p(arc[i - 1], 1.5), p(arc[i], 1.5), [p(arc[i], 1.5)[0] - 0.05, p(arc[i], 1.5)[1] + 0.09], [p(arc[i - 1], 1.5)[0] - 0.02, p(arc[i - 1], 1.5)[1] + 0.02]].reverse() as P2[], -0.04, 0.04, col.cream, true); }
}

/** The back wall, open to the older halls. Glazed brick on both sides. */
function rear(m: Sheets, { f, arches }: Plan["back"], base: number) {
  const h = f.w / 2, T = 0.6, inn: Frame = { ...f, o: at(f, 0, 0, -T).slice(0, 2) as Pt, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]] };
  const holes = arches.map((s) => arch(s, 1.75, -2.9, 2.6, 12));
  face(m.card, f, oblong(-h, -3, h, Z.wall + 0.1), holes, 0, col.tile);
  face(m.card, inn, oblong(-h, -3, h, Z.wall + 0.1), holes.map((r) => r.map(([s, z]): P2 => [-s, z]).reverse()), 0, col.tile);
  for (const r of holes) {
    sides(m.card, f, r, -T, 0, col.faience, true);
    outline(m.ink, f, r, 0.01); outline(m.ink, inn, r.map(([s, z]): P2 => [-s, z]), 0.01);
  }
  for (const g of [f, inn]) for (const [z0, z1] of [[5.2, 5.55], [5.65, 5.72]]) face(m.card, g, oblong(-h, z0, h, z1), [], 0.01, col.band);
  void base;
}

function passage(m: Sheets, { f, half, deep }: Way, base: number) {
  const g = { ...f, z: base }, q = (s: number, z: number, d: number) => at(g, s, z, d), quad = (a: number[], b: number[], c: number[], d: number[], c4: Color) => { m.card.tri(a, b, c, c4); m.card.tri(a, c, d, c4); };
  const a = -0.9, b = -deep, H = 3.75;
  quad(q(-half, -3, a), q(-half, -3, b), q(-half, H, b), q(-half, H, a), col.tile);
  quad(q(half, -3, b), q(half, -3, a), q(half, H, a), q(half, H, b), col.tile);
  quad(q(-half, H, b), q(half, H, b), q(half, H, a), q(-half, H, a), col.cream);
  for (const s of [-half, half]) for (const z of [1.3, 1.45]) m.ink.line(q(s * 0.998, z, a), q(s * 0.998, z, b));
  for (let d = -2.5; d > b + 1; d -= 2.6) lamp(m, q(0, 0, d).slice(0, 2) as Pt, base + H - 0.75, base + H);
}

function floor(m: Sheets, ring: Pt[], ways: Way[], ground: Height) {
  const lay = (area: Pt[]) => {
    const xs = area.map((p) => p[0]), ys = area.map((p) => p[1]), W = 1.9, L = 1.25;
    for (let j = Math.floor(Math.min(...ys) / L); j <= Math.max(...ys) / L; j++) for (let i = Math.floor(Math.min(...xs) / W) - 1; i <= Math.max(...xs) / W; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * W, y = j * L, p = clip(area, x, y, x + W, y + L);
      if (p.length > 2) m.card.cap([p], ([a, b]) => ground(a, b) + 0.07, col.flags[Math.abs(i * 7 + j * 3 + ((i * j) % 5)) % 3]);
    }
  };
  lay(ring);
  for (const w of ways) lay([[-w.half, 0.6], [w.half, 0.6], [w.half, -w.deep - 0.1], [-w.half, -w.deep - 0.1]].map(([s, d]) => at(w.f, s, 0, d).slice(0, 2) as Pt).reverse());
}

// --- Iron ----------------------------------------------------------------------

/** Clustered shafts with a leafy gold capital, a second one above, and brackets to the roof. */
function column(m: Sheets, p: Pt, g: number, base: number) {
  turned(m.card, p, g, [[0.42, -0.3], [0.42, 0.35], [0.34, 0.45], [0.34, 0.7], [0.27, 0.8]], col.green, 8, m.ink, [1]);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; drum(m.card, [p[0] + 0.15 * Math.cos(a), p[1] + 0.15 * Math.sin(a)], g + 0.75, base + Z.capital - 0.55, 0.13, 0.12, col.green, 6); }
  turned(m.card, p, base + Z.capital - 0.6, [[0.27, 0], [0.32, 0.08], [0.28, 0.14], [0.46, 0.5], [0.5, 0.52], [0.5, 0.62]], col.gold, 8, m.ink, [1, 4]);
  drum(m.card, p, base + Z.capital, base + Z.frieze + 0.1, 0.2, 0.2, col.green, 8);
}

/** Red and gold frieze, then the lights of the clerestory. */
function bands(m: Sheets, f: Frame, h: number, clear = true) {
  const d = 0.14;
  block(m.card, f, oblong(-h, Z.frieze, h, Z.eave), 0, d, col.red);
  for (const z of [Z.frieze + 0.12, Z.eave - 0.14]) face(m.card, f, oblong(-h, z - 0.05, h, z + 0.05), [], d + 0.012, col.gold);
  const n = Math.max(1, Math.round((h * 2) / 0.72)), w = (h * 2) / n;
  for (let i = 0; i < n; i++) { const s = -h + (i + 0.5) * w; face(m.near, f, arch(s, w * 0.33, Z.frieze + 0.3, Z.frieze + 0.72, 6), [], d + 0.012, col.gold); face(m.near, f, arch(s, w * 0.2, Z.frieze + 0.36, Z.frieze + 0.72, 5), [], d + 0.024, col.red); }
  if (!clear) return;
  face(m.card, f, oblong(-h, Z.eave, h, Z.nave + 0.02), [], 0.02, col.cream);
  const k = Math.max(1, Math.round((h * 2) / 0.8)), v = (h * 2) / k;
  for (let i = 0; i < k; i++) { const s = -h + (i + 0.5) * v; face(m.card, f, oblong(s - v * 0.32, Z.eave + 0.25, s + v * 0.32, Z.nave - 0.25), [], 0.04, col.pane); outline(m.ink, f, oblong(s - v * 0.32, Z.eave + 0.25, s + v * 0.32, Z.nave - 0.25), 0.045); face(m.card, f, oblong(s + v * 0.4, Z.eave, s + v * 0.6, Z.nave), [], 0.05, col.red); }
}

/** The arch of pierced iron between two columns, under the frieze. */
function spandrel(m: Sheets, f: Frame & { w: number }) {
  const h = f.w / 2 - 0.15, z = Z.capital + 0.05, top = Z.frieze, n = 12, under = Array.from({ length: n + 1 }, (_, i): P2 => { const a = Math.PI * (1 - i / n); return [h * Math.cos(a), z + (top - z - 0.12) * Math.sin(a) ** 0.7]; });
  for (let i = 1; i <= n; i++) { const [p, q] = [under[i - 1], under[i]]; block(m.card, f, [p, q, [q[0], q[1] + 0.12], [p[0], p[1] + 0.12]], -0.05, 0.05, col.green, true); }
  for (const sg of [-1, 1]) for (const [s, y, r] of [[0.8, 0.95, 0.2], [0.93, 0.6, 0.12]]) {
    const c = disc(sg * h * s, z + (top - z) * y, r, 10);
    for (const d of [0.052, -0.052]) outline(m.ink, f, c, d);
  }
}

function roofs(m: Sheets, ring: Pt[], base: number) {
  const q = (x: number, y: number, z: number) => [x, y, base + z];
  /** A slope between two level lines, lower one first: boards to begin with, then glass. `up` turns the top side out. */
  const slope = (lo: (y: number) => [number, number], hi: (y: number) => [number, number], y0: number, y1: number, boards: number) => {
    const n = Math.max(1, Math.round((y1 - y0) / 2.5));
    const mix = (y: number, k: number) => { const [a, b] = [lo(y), hi(y)]; return q(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k); };
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => y0 + ((y1 - y0) * k) / n), flip = lo(a)[0] > hi(a)[0];
      const put = (k0: number, k1: number, glass: boolean) => {
        const p = [mix(a, k0), mix(a, k1), mix(b, k1), mix(b, k0)];
        if (!flip) p.reverse();
        const [s, c, d] = glass ? [m.glass, col.glass, col.glass] : [m.card, col.boards, col.slate];
        s.tri(p[0], p[1], p[2], c); s.tri(p[0], p[2], p[3], c);
        if (!glass) { s.tri(p[0], p[2], p[1], d); s.tri(p[0], p[3], p[2], d); }
      };
      put(0, boards, false); put(boards, 0.94, true); put(0.94, 1, false);
      m.ink.line(mix(a, 0), mix(a, 1));
    }
    for (const k of [0, boards, 1]) m.ink.line(mix(y0, k), mix(y1, k));
  };
  const west = (y: number) => ring[2][0] + ((y - ring[2][1]) / (ring[3][1] - ring[2][1])) * (ring[3][0] - ring[2][0]), e0 = ring[0], e1 = ring.at(-1)!, east = (y: number) => e0[0] + ((y - e0[1]) / (e1[1] - e0[1])) * (e1[0] - e0[0]);
  const S = -68, N = 14.6;
  for (const [y0, y1] of [[S, OCT[1] - FLAT], [OCT[1] + FLAT, N]]) for (const sg of [-1, 1]) slope(() => [AXIS + sg * HALF, Z.nave], () => [AXIS, Z.ridge], y0, y1, 0.36);
  slope((y) => [west(y) - 0.02, Z.wall], () => [88.6, 10.9], S, N, 0.3); slope(() => [AXIS - HALF, Z.eave], () => [88.6, 10.9], S, N, 0.3);
  slope((y) => [east(y) + 0.02, Z.wall], () => [111, 10.9], S, N, 0.3); slope(() => [AXIS + HALF, Z.eave], () => [111, 10.9], S, N, 0.3);

  // Where the nave meets the octagon: a scrap of gable, and a scrap of flat roof in each angle.
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    const y = OCT[1] + sy * FLAT, x = (k: number) => AXIS + sx * k, tri = [q(x(HALF), y, Z.nave), q(x(2.91), y, Z.nave), q(x(2.91), y, 13.1)], cap = [q(x(HALF), y, Z.nave), q(x(2.91), y, Z.nave), q(x(HALF), OCT[1] + sy * 3.4, Z.nave)];
    for (const t of [tri, cap]) { m.card.tri(t[0], t[1], t[2], col.cream); m.card.tri(t[0], t[2], t[1], col.cream); }
  }
  // Arched trusses across the nave, and ties across the aisles.
  const n = 14;
  for (const y of [12, 5.5, -2, -10, -32, -39, -46, -53.5]) {
    const p = (i: number) => { const a = Math.PI * (1 - i / n); return q(AXIS + HALF * Math.cos(a), y, Z.eave + 0.4 + 3.3 * Math.sin(a) ** 0.8); }, r = (i: number) => { const s = -1 + (2 * i) / n; return q(AXIS + HALF * s, y, Z.ridge - (Z.ridge - Z.nave) * Math.abs(s) - 0.12); };
    for (let i = 0; i < n; i++) { beam(m.card, p(i), p(i + 1), 0.07, col.green); beam(m.card, r(i), r(i + 1), 0.06, col.green); if (i % 2) beam(m.card, p(i), r(i), 0.035, col.green); }
    for (const [a, b] of [[west(y), AXIS - HALF], [AXIS + HALF, east(y)]]) { const mid = a < AXIS ? 88.6 : 111; beam(m.card, q(a, y, 9.2), q(b, y, 9.6), 0.07, col.green); for (const [x, z] of [[a, Z.wall - 0.1], [b, Z.eave - 0.1]]) beam(m.card, q(x, y, Math.min(z, a === x && a < AXIS || b === x && b > AXIS ? Z.wall - 0.1 : Z.eave - 0.1)), q(mid, y, 10.75), 0.06, col.green); beam(m.card, q(mid, y, 9.4), q(mid, y, 10.8), 0.04, col.green); }
  }
}

function lamp(m: Sheets, p: Pt, z: number, top: number) {
  turned(m.near, p, z, [[0, -0.02], [0.2, 0], [0.26, 0.1], [0.1, 0.34], [0.05, 0.42], [0, 0.44]], col.lamp, 8, m.fine, [2]);
  m.fine.line([...p, z + 0.4], [...p, top]);
}

/** Stone steps winding up to the balcony. */
function stair(m: Sheets, p: Pt, ground: Height, top: number) {
  const g = ground(...p), n = 18, r = 0.85, rise = (top - g) / n;
  drum(m.card, p, g - 0.2, top + 1, 0.12, 0.12, col.green, 8);
  for (let i = 0; i < n; i++) {
    const a0 = i * 0.42, a1 = a0 + 0.46, q = (a: number, z: number): number[] => [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a), z], z = g + (i + 1) * rise, c = [...p, z], u = [...p, z - 0.14];
    m.card.tri(c, q(a0, z), q(a1, z), col.stone); m.card.tri(u, q(a1, z - 0.14), q(a0, z - 0.14), col.stone);
    m.card.tri(q(a0, z - 0.14), q(a1, z - 0.14), q(a1, z), col.stone); m.card.tri(q(a0, z - 0.14), q(a1, z), q(a0, z), col.stone);
    for (const [s, t] of [[q(a0, z), c], [c, q(a1, z)]]) { const d = (v: number[]) => [v[0], v[1], v[2] - 0.14]; m.card.tri(d(t), d(s), s, col.stone); m.card.tri(d(t), s, t, col.stone); }
    m.ink.line(q(a0, z), q(a1, z)); m.ink.line(q(a0, z), c);
    m.ink.line(q(a0, z), q(a0, z + 0.9)); m.ink.line(q(a0, z + 0.9), q(a1, z + rise + 0.9));
  }
}

/** The market clock, on a post under the octagon. It tells the real time on four faces. */
function clock(m: Sheets, p: Pt, g: number) {
  turned(m.card, p, g, [[0.4, -0.2], [0.4, 0.3], [0.2, 0.45], [0.14, 0.7], [0.11, 3.3], [0.2, 3.4], [0.32, 3.5]], col.green, 8, m.ink, [1, 5]);
  const z = 4, faces = [0, 1, 2, 3].map((i): Frame => { const a = (i * Math.PI) / 2, n: Pt = [Math.cos(a), Math.sin(a)]; return { o: [p[0] + n[0] * 0.48, p[1] + n[1] * 0.48], t: [-n[1], n[0]], n, z: g }; });
  for (const f of faces) {
    face(m.card, f, oblong(-0.48, z - 0.5, 0.48, z + 0.5), [], 0, col.green); outline(m.ink, f, oblong(-0.48, z - 0.5, 0.48, z + 0.5), 0.004);
    face(m.card, f, disc(0, z, 0.42, 20), [], 0.012, col.gold); face(m.card, f, disc(0, z, 0.38, 20), [], 0.024, col.cream);
    for (let i = 0; i < 12; i++) { const a = (i / 6) * Math.PI; m.ink.line(at(f, 0.3 * Math.cos(a), z + 0.3 * Math.sin(a), 0.03), at(f, 0.36 * Math.cos(a), z + 0.36 * Math.sin(a), 0.03)); }
  }
  const sq = (r: number): Pt[] => [[p[0] - r, p[1] - r], [p[0] + r, p[1] - r], [p[0] + r, p[1] + r], [p[0] - r, p[1] + r]];
  m.card.cap([sq(0.48)], g + z - 0.5, col.green, true);
  turned(m.card, p, g + z + 0.5, [[0.76, 0], [0.76, 0.08], [0.3, 0.4], [0.1, 0.5], [0.14, 0.62], [0, 0.85]], col.green, 4, m.ink, [0, 1], true, Math.PI / 4);
  return faces.map((f) => clockHands(f, z, 0.04, 0.34));
}

/** Solid parts beside the ways in, so that nobody can land in a room behind the fronts. */
export function ranges(outer: { n: Pt[]; w1: Pt[]; w2: Pt[]; s: Pt[]; s2: Pt[] }, ring: Pt[], [nw, w, sw, s]: Way[]): Poly[] {
  const j = (v: Way, sg: number, inn: boolean) => at(v.f, sg * v.half, 0, inn ? -v.deep : 0).slice(0, 2) as Pt;
  return [
    [...outer.n, j(nw, -1, false), j(nw, -1, true), ring[1], ring[0]],
    [j(nw, 1, false), ...outer.w1, j(w, -1, false), j(w, -1, true), ring[2], j(nw, 1, true)],
    [j(w, 1, false), ...outer.w2, j(sw, -1, false), j(sw, -1, true), ring[3], j(w, 1, true)],
    [j(sw, 1, false), ...outer.s, j(s, -1, false), j(s, -1, true), ring[5], ring[4], j(sw, 1, true)],
    [j(s, 1, false), ...outer.s2, ring[6], j(s, 1, true)],
  ].map((r) => [r]);
}
