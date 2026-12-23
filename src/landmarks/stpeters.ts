// St Peter's Square on Quarry Hill and the buildings round it: BBC Yorkshire (DLA, 2004), Leeds Conservatoire (1997, with the zinc entrance
// by DarntonB3 of 2014) under Joseph Stones House, and Skyline (Brewster Bye, 2009) with the music library at its foot.
// The plans and the heights come from the map and the lidar. The fronts follow photographs on tvark.org (the BBC, 2019), brewsterbye.co.uk
// (Skyline and the BBC from over the bus station), leedsconservatoire.ac.uk (the square and the library) and studiodh.uk (the entrance).
// The square is as Group Ginger laid it out in 2018: a path striped like a zebra crossing, lawns in terraces, stacks of timber to sit on,
// a stage, and boxes of plants under steel frames. The older square had a sculpture with water; the photographs of the new one show none.
// Guessed: the pattern of light and dark on the tower, the windows on the sides that no photograph shows, and the sizes of the seats.
import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, flags, line, post, sheets, type Sheets, take, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, grow, oblong, outline, type P2, Path, skin, turned, wall, words } from "./kit.ts";
import { ccw, deck, deep, finish, flat, grid, parts, shell, slab } from "./modern.ts";

const col = {
  white: new Color("#ece7da"), zinc: new Color("#8b9197"), dark: new Color("#666b70"), brick: new Color("#c9b083"), buff: new Color("#dcc592"), cream: new Color("#e8dfc6"), pane: new Color("#8ba0a5"), glass: new Color("#a4bab9"), light: new Color("#c6d4d0"), black: new Color("#50565b"), blue: new Color("#5c6e80"), yellow: new Color("#d6b45c"),
  roof: new Color("#c4c5bf"), metal: new Color("#b4b9b8"), copper: new Color("#a5795f"), york: new Color("#ebdfc4"), lawn: new Color("#d3d8b0"), leaf: new Color("#aebb8a"), timber: new Color("#d9c08e"), wall: new Color("#a99b88"), tread: new Color("#ddd2b8"), gold: new Color("#d2b471"),
};
const BBC = [452279123, 452279124, 452279125, 452279126], MUSIC = [452274446, 452274447, 452274448, 573276661], SKYLINE = [452279127, 452279128, 452279129, 452279130, 452279131, 452279132];
const FOOT = 2.2, CONS: Pt[] = [[535.2, 29.1], [566.8, 25.6], [562.5, -9.8], [530.6, -6.2]], TOWER: Pt[] = [[416.4, 49], [429.7, 27.3], [434.9, 18.1], [448.4, 26], [444, 33.3], [438.9, 41.8], [440.5, 42.7], [438.9, 45.7]];
/** The curved block, and the glass round its foot. */
const BODY: Pt[] = [[471.3, 13.9], [469.8, 16.2], [459.3, 32.5], [456.7, 30.9], [434.9, 18.1], [436.9, 15.4], [439.6, 12.4], [442.7, 10.3], [445.9, 8.7], [448.9, 8.2], [452.2, 8], [456.1, 8.1], [459.8, 8.6], [463.3, 9.5], [466.3, 10.9], [468.8, 12.3]];
const GLASS: Pt[] = [[432.3, 16.7], [433.6, 14], [436, 10.9], [439.6, 8], [444, 5.6], [449.9, 4.4], [456, 4.6], [459.8, 5.1], [464.3, 6.3], [468.2, 8], [469.6, 10.4], [468.8, 12.3]];
let m: Sheets = sheets();
const seed = (i: number, j: number) => { const v = Math.sin(i * 12.99 + j * 78.23) * 43758.5; return v - Math.floor(v); };

export function stPeters(city: City, height: Height, roman: Font): Landmark {
  take(city, ...BBC, ...MUSIC, ...SKYLINE);
  m = sheets();
  const floors: Floor[] = [], solids: Poly[] = [];
  solids.push([[[477.2, 6.6], [488, -11.3], [522.6, 10.6], [512.4, 27.8]]], [ccw(CONS)], [ccw([[528, 42.3], [568.2, 37.1], [566.8, 25.6], [526.4, 30.1]])], [TOWER], [ccw([...GLASS, ...BODY.slice(0, 5)])], [[[486.4, -12], [488, -11.3], [477.2, 6.6], [475.6, 5.8]]], [ccw([[488, -11.3], [488.4, -17], [499.4, -17.2], [507.5, -15], [516, -8.4], [522.8, 2.5], [525, 2.6], [526.4, 13], [522.6, 10.6]])]);
  bbc(roman); conservatoire(roman, solids); stones(); skyline(); library(roman); square(height, floors, solids);
  return finish(m, [{ at: [455, 0], reach: 90 }, { at: [515, 10], reach: 90 }], { floors, solids });
}

/** The studios under one long curved roof, a white front to the square, and a glass atrium that sweeps round to the east. */
function bbc(roman: Font) {
  const W: Pt = [477.2, 6.6], N: Pt = [512.4, 27.8], E: Pt = [522.6, 10.6], S: Pt = [488, -11.3], long = 41.1, top = (k: number) => 29.4 - 3.4 * k * k;
  // The side to the library: brick below, a white sheet with a curved top above, and a stair tower in zinc at the corner.
  const nw = wall(N, W, 0), h = nw.w / 2, curve = (a: number, b: number, n = 10): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const s = a + ((b - a) * i) / n; return [s, top((h - s) / long)]; });
  const wins = [7.4, 11.4, 15.4].flatMap((z, j) => parts(-h + 4, h - 10, 5).filter((_, i) => (i + j) % 3 !== 2).map((s) => deep(m, nw, s, z, 3.2, 1.5, { pane: col.pane, frame: col.zinc }, 3, 1, 0.2)));
  face(m.card, nw, oblong(-h, FOOT, h - 5.4, 19.4), wins, 0, col.brick);
  face(m.card, nw, [[-h, 19.4], [h - 5.4, 19.4], ...curve(h - 5.4, -h)], [], 0, col.white);
  m.ink.line(at(nw, -h, 19.4), at(nw, h - 5.4, 19.4)); outline(m.ink, nw, curve(h - 5.4, -h), 0, false); m.ink.line(at(nw, -h, FOOT), at(nw, -h, top(1)));
  for (let k = 1; k < 8; k++) { const s = -h + (k * (2 * h - 5.4)) / 8; line(m.fine, nw, s, 19.4, s, top((h - s) / long), 0.006); }
  const ne = wall(E, N, 0), e = ne.w / 2;
  face(m.card, ne, oblong(-e, FOOT, e, top(1)), [8, 12, 16].flatMap((z) => parts(-e + 1, e - 1, 5).map((s) => deep(m, ne, s, z, 1.6, 1.5, { pane: col.pane, frame: col.zinc }, 1, 1, 0.2))), 0, col.brick);
  const se = wall(S, E, 0);
  face(m.card, se, [[-se.w / 2, 18], [se.w / 2, 18], ...curve(-h, h).map(([s, z]): P2 => [-s * (se.w / 2 / h), z])], [], 0, col.zinc);
  // The roof, with eaves.
  const u: Pt = [(N[0] - W[0]) / long, (N[1] - W[1]) / long], v: Pt = [(S[0] - W[0]) / 20.9, (S[1] - W[1]) / 20.9], q = (a: number, b: number, z: number) => [W[0] + u[0] * a + v[0] * b, W[1] + u[1] * a + v[1] * b, z];
  const n = 12, a0 = -1, z = (a: number) => top(a / long) + 0.05;
  for (let i = 0; i < n; i++) {
    const a = a0 + ((long + 0.6 - a0) * i) / n, b = a0 + ((long + 0.6 - a0) * (i + 1)) / n;
    for (const [x, y, d, c, down] of [[-0.5, 21.4, 0.4, col.metal, false], [-0.5, 21.4, 0, col.zinc, true]] as const) { const r = [q(a, x, z(a) + d), q(a, y, z(a) + d), q(b, y, z(b) + d), q(b, x, z(b) + d)]; if (down) { m.card.tri(r[0], r[2], r[1], c); m.card.tri(r[0], r[3], r[2], c); } else { m.card.tri(r[0], r[1], r[2], c); m.card.tri(r[0], r[2], r[3], c); m.fine.line(r[0], r[1]); } }
    for (const [x, s] of [[-0.5, 1], [21.4, -1]] as const) { const r = [q(a, x, z(a)), q(b, x, z(b)), q(b, x, z(b) + 0.4), q(a, x, z(a) + 0.4)]; if (s > 0) { m.card.tri(r[0], r[2], r[1], col.metal); m.card.tri(r[0], r[3], r[2], col.metal); } else { m.card.tri(r[0], r[1], r[2], col.metal); m.card.tri(r[0], r[2], r[3], col.metal); } m.ink.line(r[2], r[3]); }
  }
  for (const [a, way] of [[a0, 1], [long + 0.6, -1]] as const) { const r = [q(a, -0.5, z(a)), q(a, 21.4, z(a)), q(a, 21.4, z(a) + 0.4), q(a, -0.5, z(a) + 0.4)]; if (way > 0) { m.card.tri(r[0], r[1], r[2], col.metal); m.card.tri(r[0], r[2], r[3], col.metal); } else { m.card.tri(r[0], r[2], r[1], col.metal); m.card.tri(r[0], r[3], r[2], col.metal); } m.ink.line(r[2], r[3]); m.ink.line(r[0], r[1]); }

  // The end to the square: a stair tower with a glass head, a grey wall with a set-back storey, and the white front before it.
  const stair = ccw([q(-0.4, -0.4, 0), q(-0.4, 4.4, 0), q(5.6, 4.4, 0), q(5.6, -0.4, 0)].map((r) => r.slice(0, 2) as Pt));
  shell(m, stair, FOOT, 30.6, col.zinc, (f) => { grid(m, f, -f.w / 2, 6, f.w / 2, 26.6, 3, 14, 0.006); block(m.card, f, oblong(-f.w / 2 + 0.25, 26.8, f.w / 2 - 0.25, 30.2), 0, 0.05, col.glass); grid(m, f, -f.w / 2 + 0.25, 26.8, f.w / 2 - 0.25, 30.2, 3, 5, 0.055, m.ink); });
  slab(m, grow(stair, 0.5), 30.6, 31, { top: col.metal, edge: col.zinc });
  const sw = wall(W, S, 0), g = sw.w / 2;
  face(m.card, sw, oblong(-g + 4.4, FOOT, g, top(0.05)), [], 0, col.zinc);
  for (const s of [-3.4, 1.6, 6.6]) flat(m, sw, s, 24.2, 4.4, 1.7, col.black);
  box(m.card, sw, -g + 4.4, 26.6, g, 28.8, 0, 0.05, col.white);
  const front = { ...sw, o: at(sw, 0, 0, 1.6).slice(0, 2) as Pt }, f0 = -g + 4.8, f1 = g + 0.4, mid = (f0 + f1) / 2, holes: P2[][] = [];
  for (const s of [mid - 3.9, mid + 3.9]) { holes.push(deep(m, front, s, 19.4, 5.6, 1.9, { pane: col.black, frame: col.white }, 1, 1, 0.8)); holes.push(deep(m, front, s, 4.2, 6.2, 2.9, { pane: col.black, frame: col.zinc }, 3, 2, 0.35)); }
  for (const zz of [10, 14.4]) holes.push(deep(m, front, mid, zz, 13.4, 1.9, { pane: col.pane, frame: col.zinc }, 9, 1, 0.3));
  face(m.card, front, oblong(f0, FOOT, f1, 22.6), holes, 0, col.white);
  for (const s of [f0, f1]) { m.ink.line(at(front, s, FOOT), at(front, s, 22.6)); const p0 = at(front, s, 0, 0).slice(0, 2) as Pt, p1 = at(front, s, 0, -2.4).slice(0, 2) as Pt, k = s < 0 ? wall(p1, p0, 0) : wall(p0, p1, 0); face(m.card, k, oblong(-k.w / 2, FOOT, k.w / 2, 22.6), [], 0, col.white); }
  m.ink.line(at(front, f0, 22.6), at(front, f1, 22.6)); m.card.cap([[at(front, f0, 0, 0), at(front, f1, 0, 0), at(front, f1, 0, -1.6), at(front, f0, 0, -1.6)].map((r) => r.slice(0, 2) as Pt)], 22.6, col.roof);
  // The name: three boxes and a word.
  const sign = (f: Frame, s: number, zz: number, k: number, word: boolean) => { [..."BBC"].forEach((ch, i) => { const x = s + i * k * 1.12; box(m.card, f, x - k / 2, zz, x + k / 2, zz + k, 0, 0.16, col.black); words(m.card, f, roman, ch, k * 0.72, x, zz + k * 0.18, 0.17, col.white); }); if (word) words(m.card, f, roman, "Yorkshire", k * 0.95, s + k * 5.6, zz + k * 0.15, 0.12, col.black); };
  sign(front, f0 + 2, 16.9, 1.5, true);

  // The atrium: glass between dark ribs, that bends from the square to the east, with a white wall and the doors at its foot.
  const bow = new Path([[487.5, -17.1], [489.1, -17.3], [492.8, -17.8], [499.4, -17.4], [503.9, -16.5], [507.5, -15.1], [511, -13.2], [513.7, -10.9], [516.1, -8.6], [518, -6.1], [519.7, -3.7], [521.7, -0.3], [522.9, 2.3], [525, 2.4], [525.6, 5], [526.6, 9.7], [526.9, 13.4], [522.6, 10.6]]);
  for (let i = 1; i < bow.pts.length; i++) {
    const f = wall(bow.pts[i - 1], bow.pts[i], 0), k = f.w / 2, solid = i < 4;
    face(m.card, f, oblong(-k, FOOT, k, 21.6), [], 0, solid ? col.blue : col.glass);
    if (!solid) { for (let zz = 4.4; zz < 21; zz += 1.45) face(m.card, f, oblong(-k, zz, k, zz + 0.13), [], 0.03, col.dark); m.ink.line(at(f, -k, 4), at(f, -k, 21.6)); }
    box(m.card, f, -k, 21, k, 21.9, 0, 0.22, col.cream); m.ink.line(at(f, -k, 21.9, 0.225), at(f, k, 21.9, 0.225));
  }
  const lid = [...bow.pts, S];
  m.card.cap([ccw(lid)], 21.7, col.roof);
  { const c = wall([488, -11.3], [487.5, -17.1], 0), k = c.w / 2; face(m.card, c, oblong(-k, FOOT, k, 21.9), [deep(m, c, 0, 9, 3.6, 9, { pane: col.pane, frame: col.dark }, 3, 5, 0.2)], 0, col.blue); m.ink.line(at(c, k, FOOT), at(c, k, 21.9)); m.ink.line(at(c, -k, 21.9), at(c, k, 21.9)); }
  sign(bow.wall(5.38, 11.9, 0), -1.9, 17.6, 1.7, false);
  // The yellow drum that shows above the glass.
  turned(m.card, [509, -3.6], 0, [[5.6, 21.7], [5.6, 25.6]], col.yellow, 18, m.ink, [0, 1]);
  for (let i = 0; i < 18; i++) { const t = (i / 18) * 2 * Math.PI + Math.PI / 8; m.ink.line([509 + 5.61 * Math.cos(t), -3.6 + 5.61 * Math.sin(t), 21.7], [509 + 5.61 * Math.cos(t), -3.6 + 5.61 * Math.sin(t), 25.6]); }
  // The low white wall, and glass doors beside it.
  const w0 = wall([500.4, -19.2], [507.6, -16.9], 0), k = w0.w / 2;
  box(m.card, w0, -k, FOOT, k, 8.6, -0.4, 0, col.white); outline(m.ink, w0, oblong(-k, 3, k, 8.6), 0.004); box(m.card, w0, -k - 0.1, 8.6, k + 0.1, 8.8, -0.5, 0.1, col.dark);
  sign(w0, -2.6, 5.9, 1.25, false);
  const door = bow.wall(10.6, 14.4, 0, 0.14); face(m.card, door, oblong(-1.9, 3, 1.9, 6.6), [], 0, col.black); for (const s of [-1.9, -0.95, 0, 0.95, 1.9]) box(m.card, door, s - 0.04, 3, s + 0.04, 6.6, 0, 0.06, col.metal);
}

/** The conservatoire: buff brick, a roof that rises in a curve, and the dark zinc box over its doors. */
function conservatoire(roman: Font, solids: Poly[]) {
  const [NW, NE, SE, SW] = CONS, top = (k: number) => 22.8 + 5.4 * Math.sin((Math.min(1, k * 1.02) * Math.PI) / 2) ** 1.2;
  const south = wall(SW, SE, 0), h = south.w / 2, wins = (f: Wall, zs: number[], n: number, w: number) => zs.flatMap((z) => parts(-f.w / 2 + 1, f.w / 2 - 1, n).map((s) => deep(m, f, s, z, w, 1.9, { pane: col.pane, frame: col.cream }, 2, 1, 0.2)));
  face(m.card, south, oblong(-h, FOOT, h, 22.9), wins(south, [9.4, 13.6, 17.8], 6, 2.4).concat(parts(1.5, h - 1, 4).map((s) => deep(m, south, s, 5.6, 2.6, 2.4, { pane: col.black, frame: col.cream }, 2, 1, 0.25))), 0, col.buff);
  for (const z of [8.6, 21.4]) box(m.card, south, -h, z, h, z + 0.3, 0, 0.1, col.cream);
  for (const [a, b, way] of [[SE, NE, 1], [NW, SW, -1]] as const) {
    const f = wall(a, b, 0), k = f.w / 2, t = (s: number) => top(way > 0 ? (s + k) / (2 * k) : (k - s) / (2 * k)), rim = Array.from({ length: 11 }, (_, i): P2 => { const s = k - (2 * k * i) / 10; return [s, t(s)]; });
    face(m.card, f, [[-k, FOOT], [k, FOOT], ...rim], wins(f, [9.4, 13.6, 17.8], 6, 2.4), 0, col.buff);
    outline(m.ink, f, rim, 0.004, false);
    for (const z of [8.6, 21.4]) box(m.card, f, -k, z, k, z + 0.3, 0, 0.1, col.cream);
    for (const s of [-k, k]) m.ink.line(at(f, s, FOOT), at(f, s, t(s)));
  }
  const q = (k: number, j: number, z: number) => [SW[0] + (NW[0] - SW[0]) * k + (SE[0] - SW[0] + (NE[0] - NW[0] - SE[0] + SW[0]) * k) * j, SW[1] + (NW[1] - SW[1]) * k + (SE[1] - SW[1] + (NE[1] - NW[1] - SE[1] + SW[1]) * k) * j, z], n = 12;
  for (let i = 0; i < n; i++) { const a = i / n - (i ? 0 : 0.025), b = (i + 1) / n, r = [q(a, -0.02, top(i / n) + 0.3), q(a, 1.02, top(i / n) + 0.3), q(b, 1.02, top(b) + 0.3), q(b, -0.02, top(b) + 0.3)]; m.card.tri(r[0], r[1], r[2], col.metal); m.card.tri(r[0], r[2], r[3], col.metal); m.fine.line(r[0], r[1]);
    for (const [x, y] of [[1, 2], [3, 0]]) { const p = r[x], o = r[y], d = (c: number[]) => [c[0], c[1], c[2] - 0.35]; m.card.tri(d(p), d(o), o, col.white); m.card.tri(d(p), o, p, col.white); m.ink.line(p, o); }
    if (!i) { const d = (c: number[]) => [c[0], c[1], c[2] - 0.35]; m.card.tri(d(r[0]), d(r[1]), r[1], col.white); m.card.tri(d(r[0]), r[1], r[0], col.white); m.card.tri(d(r[0]), d(q(b, -0.02, top(0) + 0.3)), d(r[1]), col.cream); m.ink.line(r[0], r[1]); } }
  // The stair tower on the south front.
  const stair = ccw([[538.6, 2.1], [544.2, 1.4], [543, -8.4], [537.4, -7.7]]);
  shell(m, stair, FOOT, 28.2, col.cream, (f) => (f.w < 6 && f.n[1] < 0 ? [deep(m, f, 0, 8, 2.6, 17, { pane: col.pane, frame: col.zinc }, 3, 12, 0.3)] : []));
  deck(m, stair, 28.2, { roof: col.roof, edge: col.cream });
  // The entrance: a zinc box, turned a little, held out over a lobby of clear glass.
  const c = ccw([[529.4, -10.8], [536.6, -12.2], [537.4, -6], [530.4, -5.2]]);
  shell(m, c, 7.6, 14.2, col.dark, (f, i) => { grid(m, f, -f.w / 2, 7.6, f.w / 2, 14.2, 5, 3, 0.006); return i % 2 ? [] : [deep(m, f, -1.4, 8.4, 2.4, 3.6, { pane: col.pane, frame: col.gold }, 1, 1, 0.4), deep(m, f, 1.8, 10.6, 1.5, 2.6, { pane: col.pane, frame: col.gold }, 1, 1, 0.4)]; });
  m.card.cap([c], 14.2, col.zinc); m.card.cap([c], 7.6, col.gold, true);
  const lobby = grow(c, -0.7); solids.push([lobby]);
  shell(m, lobby, FOOT, 7.6, col.glass, (f) => { grid(m, f, -f.w / 2, 4, f.w / 2, 7.6, 4, 2, 0.006, m.ink); });
  const sg = c.map((a, i) => wall(a, c[(i + 1) % 4], 0)).find((f) => f.n[1] < -0.8)!;
  words(m.card, sg, roman, "LEEDS CONSERVATOIRE", 0.42, 0, 7.8, 0.03, col.white);
  // The glass bridge to the BBC.
  for (const [a, b] of [[[526.4, 5], [532, 4.6]], [[532.6, 9.3], [526.7, 9.7]]] as [Pt, Pt][]) { const f = wall(a, b, 0); face(m.card, f, oblong(-f.w / 2, 7.6, f.w / 2, 10.9), [], 0, col.glass); grid(m, f, -f.w / 2, 7.6, f.w / 2, 10.9, 4, 2, 0.006); for (const z of [7.6, 10.9]) m.ink.line(at(f, -f.w / 2, z), at(f, f.w / 2, z)); }
  const deckk: Pt[] = [[526.4, 5], [532, 4.6], [532.6, 9.3], [526.7, 9.7]]; m.card.cap([deckk], 10.9, col.roof); m.card.cap([deckk], 7.6, col.zinc, true);
}

/** The student rooms over the conservatoire: a dark box with panes of green and white in no order. */
function stones() {
  const r = ccw([[528, 42.3], [568.2, 37.1], [566.8, 25.6], [526.4, 30.1]]);
  shell(m, r, 4, 15, col.black, (f) => (f.w > 20 ? parts(-f.w / 2 + 1, f.w / 2 - 1, 8).map((s) => deep(m, f, s, 7.6, 3.4, 3, { pane: col.pane, frame: col.zinc }, 3, 1, 0.3)) : []));
  const out = grow(r, 0.7);
  m.card.cap([out], 15, col.dark, true);
  shell(m, out, 15, 46.4, col.dark, (f, i) => {
    const n = Math.round(f.w / 1.75), rows = 11, w = f.w / n, hh = 31 / rows;
    for (let a = 0; a < n; a++) for (let b = 0; b < rows; b++) { const k = seed(a + i * 50, b), s = -f.w / 2 + (a + 0.5) * w; if (k < 0.5) face(m.card, f, oblong(s - w * 0.4, 15.4 + b * hh, s + w * 0.4, 15.4 + (b + 0.9) * hh), [], 0.02, k < 0.16 ? col.light : k < 0.36 ? col.glass : col.pane); }
    grid(m, f, -f.w / 2, 15.2, f.w / 2, 46.2, n, rows, 0.03);
  });
  deck(m, out, 46.4, { roof: col.roof, edge: col.zinc });
  const plant = ccw([[538, 38], [556, 35.7], [555.2, 30], [537.2, 32.2]]);
  shell(m, plant, 45.8, 49, col.zinc); m.card.cap([plant], 49, col.roof);
}

/** Skyline: a dark blade with a sharp nose to the theatre, balconies in tiers, a white strip, and a curved block beside it. */
function skyline() {
  const r = TOWER, base = 8.2, Z = 50.4, floor = 3;
  shell(m, r, FOOT, base, col.black, (f) => [deep(m, f, 0, 4.2, f.w * 0.8, 3.2, { pane: col.pane, frame: col.zinc }, Math.max(1, Math.round(f.w / 1.6)), 1, 0.2)]);
  shell(m, r, base, Z, (i) => (i === 1 ? col.white : col.dark), (f, i) => {
    const holes: P2[][] = [], h = f.w / 2;
    if (i === 0) { // the long side to the street: grey, with narrow windows, and glass with balconies at the nose
      for (let k = 0; k < 14; k++) for (const s of [4.5, 8.5]) flat(m, f, s, base + 0.9 + k * floor, 0.7, 1.4, col.pane);
      box(m.card, f, -h, base, -h + 7, Z, 0, 0.06, col.pane);
      for (let k = 0; k < 14; k++) { const z = base + k * floor; box(m.card, f, -h, z, -h + 7, z + 0.35, 0.07, 1.3, col.zinc); box(m.card, f, -h, z + 0.4, -h + 7, z + 1.35, 1.2, 1.26, col.glass); m.ink.line(at(f, -h, z + 1.36, 1.27), at(f, -h + 7, z + 1.36, 1.27)); }
    } else if (i === 1) { for (let k = 0; k < 13; k++) for (const s of [-3.2, -0.9, 1.9]) holes.push(deep(m, f, s, base + 0.9 + k * floor, s > 1 ? 1 : 1.3, 1.5, { pane: col.pane, frame: col.white }, 2, 1, 0.18)); }
    else if (i === 7) { box(m.card, f, -h + 5, base, h - 2, Z, 0, 0.06, col.pane); for (let k = 0; k < 14; k++) { const z = base + k * floor; box(m.card, f, -h + 5, z, h - 2, z + 0.35, 0.07, 1.3, col.zinc); box(m.card, f, -h + 5, z + 0.4, h - 2, z + 1.35, 1.2, 1.26, col.glass); m.ink.line(at(f, -h + 5, z + 1.36, 1.27), at(f, h - 2, z + 1.36, 1.27)); } }
    else if (f.w > 6) for (let k = 0; k < 14; k++) for (const s of parts(-h + 0.6, h - 0.6, 3)) if (base + k * floor > 31 || i > 3) flat(m, f, s, base + 0.9 + k * floor, 1.2, 1.5, col.pane);
    return holes;
  });
  m.card.cap([r], Z, col.roof);
  // Flats on the roof, under two sheets that tilt up to the ends.
  const pent = grow(r, -1.3).slice(0, 4), head: Pt[] = [pent[0], [431.4, 28.6], [441, 32], [437.4, 43.4]];
  shell(m, head, Z, 53.4, col.copper, (f) => [deep(m, f, 0, Z + 0.7, f.w * 0.6, 1.7, { pane: col.pane, frame: col.copper }, Math.max(2, Math.round(f.w / 2)), 1, 0.15)]);
  const o = grow(head, 1.4), tilt = ([x, y]: Pt) => 53.4 + 0.1 * Math.hypot(x - 433, y - 37), rise = (p: Pt, d: number) => [...p, tilt(p) + d];
  for (const [d, down] of [[0.35, false], [0, true]] as const) m.card.cap([o], (p) => tilt(p) + d, down ? col.dark : col.metal, down);
  o.forEach((a, i) => { const b = o[(i + 1) % 4], s = [rise(a, 0), rise(b, 0), rise(b, 0.35), rise(a, 0.35)]; m.card.tri(s[0], s[1], s[2], col.zinc); m.card.tri(s[0], s[2], s[3], col.zinc); m.ink.line(s[2], s[3]); m.ink.line(s[0], s[1]); });
}

/** The curved block: glass at the foot for the library, buff brick, and two white storeys set back. */
function library(roman: Font) {
  const body = ccw(BODY);
  const upper = grow(body, -1.1);
  shell(m, body, FOOT, 9.6, col.black);
  shell(m, body, 9.6, 25.6, col.buff, (f, i) => {
    const n = Math.max(1, Math.round(f.w / 3.8)), holes: P2[][] = [];
    for (let k = 0; k < 5; k++) for (const s of parts(-f.w / 2, f.w / 2, n)) if (!(f.w < 5 && i % 4 === 1)) holes.push(deep(m, f, s, 10.6 + k * 3, 1.3, 1.6, { pane: col.pane, frame: col.white }, 2, 1, 0.18));
    if (f.w < 5 && i % 4 === 1) { box(m.card, f, -f.w * 0.42, 9.9, f.w * 0.42, 25, 0, 0.06, col.pane); for (let k = 0; k < 5; k++) { box(m.card, f, -f.w * 0.46, 9.9 + k * 3, f.w * 0.46, 10.2 + k * 3, 0.07, 1, col.zinc); box(m.card, f, -f.w * 0.46, 10.3 + k * 3, f.w * 0.46, 11.2 + k * 3, 0.92, 0.98, col.glass); } }
    return holes;
  });
  m.card.cap([body], 25.6, col.roof);
  shell(m, upper, 25.6, 31, col.white, (f) => [26.3, 28.9].flatMap((z) => parts(-f.w / 2, f.w / 2, Math.max(1, Math.round(f.w / 3.4))).map((s) => deep(m, f, s, z, 1.2, 1.5, { pane: col.pane, frame: col.white }, 2, 1, 0.18))));
  slab(m, grow(upper, 0.8), 31, 31.3, { top: col.roof, edge: col.cream });
  // Two storeys of glass that stand out from the curve, under a brim of steel blades.
  const glass = new Path(GLASS);
  for (let i = 1; i < glass.pts.length; i++) {
    const f = wall(glass.pts[i - 1], glass.pts[i], 0), h = f.w / 2, n = Math.max(1, Math.round(f.w / 2));
    face(m.card, f, oblong(-h, FOOT, h, 9.2), [], 0, col.glass);
    for (const z of [4, 5.4, 6.8, 8.2]) box(m.card, f, -h, z, h, z + 0.1, 0, 0.08, col.dark);
    grid(m, f, -h, 3, h, 9.2, n, 1, 0.085, m.ink); m.ink.line(at(f, -h, 3), at(f, -h, 9.2));
  }
  const inner = glass.pts, brim = glass.offset(1.5, 2);
  const lid = ccw([...inner, [459.3, 30], [437, 17.4]]); m.card.cap([lid], 9.2, col.roof);
  const inn = glass.offset(-0.2, 2);
  for (let i = 1; i < brim.length; i++) { const r = ccw([inn[i - 1], brim[i - 1], brim[i], inn[i]]); for (const [z, down] of [[9.55, false], [9.3, true]] as const) m.card.cap([r], z, col.metal, down); const f = wall(brim[i - 1], brim[i], 0); face(m.card, f, oblong(-f.w / 2, 9.3, f.w / 2, 9.55), [], 0, col.metal); m.ink.line([...brim[i - 1], 9.55], [...brim[i], 9.55]); m.fine.line([...inn[i], 9.56], [...brim[i], 9.56]); }
  for (const [i, way] of [[0, 1], [brim.length - 1, -1]] as const) { const f = way > 0 ? wall(inn[i], brim[i], 0) : wall(brim[i], inn[i], 0); face(m.card, f, oblong(-f.w / 2, 9.3, f.w / 2, 9.55), [], 0, col.metal); }
  { const f = wall([434.9, 18.1], [432.3, 16.7], 0); face(m.card, f, oblong(-f.w / 2, FOOT, f.w / 2, 9.2), [], 0, col.black); }
  // The name board, and the doors at the street end.
  const b = wall([459.8, 5.1], [464.3, 6.3], 0); box(m.card, b, -2, 6.9, 2, 9.1, 0.1, 0.2, col.blue); words(m.card, b, roman, "LEEDS", 0.55, 0, 8.1, 0.21, col.white); words(m.card, b, roman, "CONSERVATOIRE", 0.32, 0, 7.4, 0.21, col.white);
  turned(m.card, [434.6, 9.2], 0, [[1.9, FOOT], [1.9, 6.4], [2.05, 6.4], [2.05, 7]], col.black, 14, m.ink, [1, 2, 3]);
}

/** The square: lawns in terraces, the striped path, seats and frames. */
function square(height: Height, floors: Floor[], solids: Poly[]) {
  const S = ccw([[448.1, -18.9], [450.2, -20.6], [454.9, -24.4], [459.1, -24.5], [464.4, -24.6], [468.7, -24.3], [477.5, -20.8], [487.2, -17.4], [486.3, -11.8], [475.4, 5.8], [472.1, 6.4], [470.4, 7.6], [464.3, 4.2], [459.8, 3], [450.4, 2.4], [443.5, 3], [438.6, 5], [434.4, 6.6], [431, 11.6], [430.6, 9.1], [438.2, -0.8]]);
  flags(m, S, height, col.york, 2, 0.08);
  // The path: bars of dark and light from the crossing to the doors.
  const a: Pt = [439.6, 0.2], b: Pt = [478.6, -10.2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = 52, p = (s: number, o: number): Pt => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o];
  for (let i = 0; i < n; i++) { const r = [p((l * i) / n, -1.9), p((l * (i + 1)) / n, -1.9), p((l * (i + 1)) / n, 1.9), p((l * i) / n, 1.9)]; m.card.cap([r], ([x, y]) => height(x, y) + 0.12, i % 2 ? col.black : col.white); }
  // Lawns on both sides, in low steps that fall to the south.
  for (const [i, r] of ([[p(9, 2.6), p(20, 2.6), p(20, 6.4), p(9, 6.4)], [p(21, 2.6), p(31, 2.6), p(29, 9), p(21, 9)], [p(7, -6), p(19, -6), p(19, -2.6), p(5, -2.6)], [p(20.5, -7.4), p(36, -7.4), p(36, -2.6), p(20.5, -2.6)], [p(9.5, -11), p(19, -11), p(19, -7), p(8, -7)], [p(20.5, -12.6), p(35, -12.6), p(36, -8.4), p(20.5, -8.4)]] as Pt[][]).entries()) {
    const z = Math.max(...r.map((c) => height(...c))) + 0.3;
    skin(m.card, [{ pts: r, z: z - 1.2 }, { pts: r, z: z + 0.1 }, { pts: grow(r, -0.25), z: z + 0.1 }, { pts: grow(r, -0.25), z }], col.wall, m.ink, [1, 2]); m.card.cap([grow(r, -0.25)], z, col.lawn);
    if (i % 2) for (let k = 0; k < 5; k++) { const c = p(22 + k * 2.6, i === 1 ? 8 - k * 0.2 : i === 3 ? -6.6 : -11.8); turned(m.card, c, z, [[0.45, 0], [0.6, 0.45], [0.15, 0.95]], col.leaf, 7); }
    // A stack of timber beams to sit on.
    if (i === 1 || i === 2 || i === 4) for (let k = 0; k < 3; k++) { const f = wall(p(i === 1 ? 22.4 : 12, (i === 1 ? 4 : i === 2 ? -4.6 : -9.4) + k * 0.62), p(i === 1 ? 26 : 16.4, (i === 1 ? 4 : i === 2 ? -4.6 : -9.4) + k * 0.62), z); box(m.card, f, -f.w / 2 + k * 0.4, 0, f.w / 2 - k * 0.2, 0.42 + k * 0.3, -0.28, 0.28, col.timber); outline(m.ink, f, oblong(-f.w / 2 + k * 0.4, 0, f.w / 2 - k * 0.2, 0.42 + k * 0.3), 0.284); }
    solids.push([r]);
  }
  // The stage, a step up.
  const s = [p(23, 10.4), p(30, 10.4), p(29, 13.6), p(24, 13.6)], z = Math.max(...s.map((c) => height(...c))) + 0.4;
  skin(m.card, [{ pts: s, z: z - 1 }, { pts: s, z }], col.wall, m.ink, [1]); m.card.cap([s], z, col.timber); floors.push({ poly: [s], z });
  for (let k = 1; k < 8; k++) m.fine.line([...p(23 + k * 0.85, 10.5), z + 0.01], [...p(23.4 + k * 0.78, 13.5), z + 0.01]);
  // Boxes of plants under steel frames, along the road.
  for (const c of [p(4.6, 7.4), p(8.4, 10.2), p(3.4, -5.4), p(5.2, -10)]) {
    const g = height(...c), q = (x: number, y: number, h: number) => [c[0] + x, c[1] + y, g + h], T = 0.8;
    turned(m.card, c, g, [[T * 1.5, -0.4], [T * 1.5, 1], [T * 1.35, 1], [T * 1.35, 0.9]], col.black, 4, m.ink, [1], true, Math.PI / 4); turned(m.card, c, g, [[0.95, 0.88], [1, 1.35], [0.4, 1.8]], col.leaf, 7);
    for (const [x, y] of [[-T, -T], [T, -T], [T, T], [-T, T]]) { bar(m.card, q(x, y, 1), q(x, y, 4), 0.045, col.metal); bar(m.card, q(x, y, 4), q(-y, x, 4), 0.045, col.metal); bar(m.card, q(x, y, 1.1), q(-y, x, 2.5), 0.025, col.metal); bar(m.card, q(-y, x, 2.5), q(x, y, 4), 0.025, col.metal); }
    solids.push(post(c, 1.25));
  }
}
