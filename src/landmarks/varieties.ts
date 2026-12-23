// Leeds City Varieties, Swan Street, 1865, by George Smith for Charles Thornton, who kept the White Swan inn beside it. "The Good Old Days" came from here from 1953 to 1983.
// From the listing: a hall of seven bays and three storeys, with two tiers of round-arched recesses and bracketed eaves over the bar on Swan Street; to the right of it what is left
// of the inn of 1762, in cream render, four storeys, with the main door under a segmental arch and a moulded half-round arch; on the Headrow side the old way in, "Circle & Boxes".
// The glass lift shaft with the name on it is from 2011. The plan comes from the map, the roofs from the lidar, the rest from photographs.
// Guessed: the widths of the bays, the heights of the upper windows, and the back of the building. The gate in the Headrow alley stands half open here.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, courses, hipped, hood, line, sash, sheets, type Sheets, spot, take, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { musicHall } from "./musichall.ts";
import { arch, at, beam, block, clip, face, type Frame, oblong, outline, type P2, run, sides, wall, words } from "./kit.ts";

const col = {
  brick: new Color("#b98672"), dark: new Color("#a57460"), cream: new Color("#e6d9b9"), render: new Color("#efe7d3"), trim: new Color("#f5efe0"), slate: new Color("#a9a9a6"), pane: new Color("#7f8d8f"), sash: new Color("#8a4a46"),
  front: new Color("#5d605e"), black: new Color("#4f4a45"), green: new Color("#4f6a58"), red: new Color("#c25a4a"), yellow: new Color("#e2bf5c"), glass: new Color("#a9c3c8"), frame: new Color("#4d555a"), white: new Color("#fbf8ee"),
  wood: new Color("#6b5046"), flat: new Color("#d8d0bd"), poster: new Color("#8c5a7a"), tile: new Color("#e3cf7d"), iron: new Color("#4a4744"),
};
const panes = { trim: col.trim, pane: col.pane, sash: col.sash };
let m: Sheets = sheets();
/** The hall, from its corner on Swan Street, anticlockwise, and the inn. */
const HALL: Pt[] = [[-119.3, 168.3], [-91.5, 164.97], [-90.2, 176.9], [-118.2, 181.1]];
const SHAFT: Pt[] = [[-95.5, 162.4], [-92.3, 162.1], [-92, 165], [-95.1, 165.4]];
const INN: Pt[] = [[-88.3, 161.3], [-75.8, 159.6], [-74.9, 167.9], [-91.1, 169.9], [-91.6, 165], [-92.05, 163.2], [-88.2, 162.7]];
const STAGE: Pt[] = [[-125.9, 176.3], [-118.5, 175.3], [-118.2, 181.1], [-123.9, 182], [-125.2, 182.2]];
const CUT = -75.8;

export function varieties(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  take(city, 1306030743);
  // The map draws the inn as one building with its neighbour. The neighbour keeps the rest.
  city.buildings = city.buildings.map((b) => { if (b.id !== 1306030745) return b; const rest = (ps: Poly[]) => ps.map((p): Poly => [clip(p[0], CUT, -1e4, 1e4, 1e4)]); return { ...b, polys: rest(b.polys), ...(b.low && { low: rest(b.low) }) }; });
  hall(height, roman); lift(height, roman); const inside = inn(height); sign(height, roman); alley(height, roman);
  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-98, 26, -168);
  body.castShadow = body.receiveShadow = true;
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors: inside.floors, rooms: inside.rooms, solids: [SHAFT, STAGE, ...inside.solids].map((r) => [r]),
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 55; },
  };
}

const lowest = (height: Height, f: Wall) => Math.min(height(...spot(f, -f.w / 2, 0.3)), height(...spot(f, f.w / 2, 0.3)));
/** A plain wall from the ground up, with ink on its top and its left corner. */
function plain(a: Pt, b: Pt, z0: number, z1: number, c: Color) { const f = wall(a, b, 0), w = f.w / 2; face(m.card, f, oblong(-w, z0, w, z1), [], 0, c); line(m.ink, f, -w, z1, w, z1, 0); line(m.ink, f, -w, z0, -w, z1, 0); return f; }
/** A half-round moulding pressed on to a wall. */
const label = (f: Frame, s: number, z0: number, z1: number, half: number, c: Color) => { block(m.card, f, oblong(s - half, z0, s + half, z1), 0, 0.09, c); outline(m.ink, f, oblong(s - half, z0, s + half, z1), 0.095); };
/** A bill in a green frame with a round top. */
function bill(f: Frame, s: number, z: number, half: number, tall: number) {
  const o = arch(s, half, z, z + tall - half * 0.55, 8).map(([x, y]): P2 => [x, y > z + tall - half * 0.55 ? z + tall - half * 0.55 + (y - z - tall + half * 0.55) * 0.55 : y]), k = 0.86;
  block(m.card, f, o, 0, 0.09, col.green); outline(m.ink, f, o, 0.095);
  face(m.card, f, oblong(s - half * k, z + 0.12, s + half * k, z + tall * 0.7), [], 0.1, col.poster); block(m.card, f, oblong(s - half * 0.6, z + tall * 0.76, s + half * 0.6, z + tall * 0.83), 0.09, 0.105, col.yellow);
  for (const y of [0.25, 0.4, 0.55]) line(m.fine, f, s - half * 0.6, z + tall * y, s + half * 0.6, z + tall * y, 0.105);
}

/** The hall: red brick over the bar of the White Swan. */
function hall(height: Height, roman: Font) {
  const front = wall(HALL[0], [-95.1, 165.4], 18.3), low = lowest(height, front) - 18.3 - 0.8, w = front.w / 2, n = 7, bay = front.w / n, s = (k: number) => -w + (k + 0.5) * bay, TOP = 14.7;
  // Two tiers of round-arched recesses between strips of brick; most hold a window.
  const tiers: [number, number][] = [[4.95, 7.5], [9.0, 11.6]], recess = tiers.flatMap(([a, b]) => Array.from({ length: n }, (_, k) => arch(s(k), 1.12, a, b, 10)));
  face(m.card, front, oblong(-w, 3.9, w, TOP), recess, 0, col.brick);
  courses(m.fine, front, -w, w, 4.2, TOP - 0.6, 0.45, recess);
  tiers.forEach(([a, b], j) => {
    for (let k = 0; k < n; k++) {
      const c = s(k), h = recess[j * n + k], back: Frame = { ...front, o: spot(front, 0, -0.22) };
      sides(m.card, front, h, -0.22, 0, col.dark, true); outline(m.ink, front, h, 0.006);
      const lit = (k + j) % 3 !== 2, hole = lit ? [sash(m, back, c, 0.62, a + 0.5, b + 0.35, panes, true)] : [];
      face(m.card, front, h, hole, -0.22, col.dark);
      hood(m, front, c, 1.12, b, 0.26, 0.05, col.cream, 0, 8);
      if (lit) block(m.card, back, oblong(c - 0.8, a + 0.32, c + 0.8, a + 0.5), 0, 0.14, col.cream);
    }
    // The pale band at the springing.
    for (let k = 0; k <= n; k++) { const x0 = k ? s(k - 1) + 1.4 : -w, x1 = k < n ? s(k) - 1.4 : w; if (x1 > x0) block(m.card, front, oblong(x0, b - 0.24, x1, b), 0, 0.04, col.cream); }
  });
  for (let k = 0; k <= n; k++) { const c = Math.max(-w + 0.2, Math.min(w - 0.2, -w + k * bay)); block(m.card, front, oblong(c - 0.2, 4.4, c + 0.2, 13.6), 0, 0.13, col.brick); for (const e of [-0.2, 0.2]) line(m.ink, front, c + e, 4.4, c + e, 13.6, 0.134); }
  block(m.card, front, oblong(-w, 8.35, w, 8.55), 0, 0.16, col.cream);
  run(m.card, front, -w, w, [[0, 13.6], [0.14, 13.7], [0.14, 14.15], [0.5, 14.5], [0.5, 14.7], [0, 14.75]], col.brick, m.ink); for (let x = -w + 0.35; x < w; x += 0.7) block(m.card, front, oblong(x - 0.1, 13.75, x + 0.1, 14.35), 0.1, 0.4, col.cream);
  // The bar: grey piers, dark glass, a fascia with the name, and awnings.
  const open = Array.from({ length: n }, (_, k) => oblong(s(k) - 1.42, low, s(k) + 1.42, 2.75));
  face(m.card, front, oblong(-w, low - 0.6, w, 3.9), open, 0, col.front);
  open.forEach((h, k) => {
    const c = s(k), way = k === 4;
    sides(m.card, front, h, -0.4, 0, col.front, true); face(m.card, front, h, [], way ? -0.4 : -0.4, way ? col.black : col.pane); outline(m.ink, front, h, 0.006);
    if (way) { const d = oblong(c - 0.8, low, c + 0.8, 2.3); face(m.card, front, d, [], -0.38, col.wood); outline(m.ink, front, d, -0.37); line(m.ink, front, c, low, c, 2.3, -0.37); }
    else { block(m.card, front, oblong(c - 1.42, low, c + 1.42, 0.85), -0.4, -0.15, col.front); for (const e of [-0.72, 0, 0.72]) block(m.card, front, oblong(c + e - 0.04, 0.85, c + e + 0.04, 2.75), -0.4, -0.32, col.black); block(m.card, front, oblong(c - 1.42, 2.1, c + 1.42, 2.18), -0.4, -0.31, col.black); }
    if (!way && k !== 1) { // an awning, closed at both ends
      const a = c - 1.5, b = c + 1.5, p = (x: number, z: number, d: number) => at(front, x, z, d);
      m.card.tri(p(a, 2.45, 1.15), p(b, 2.45, 1.15), p(b, 3.05, 0.02), col.black); m.card.tri(p(a, 2.45, 1.15), p(b, 3.05, 0.02), p(a, 3.05, 0.02), col.black);
      m.card.tri(p(a, 2.43, 1.15), p(b, 3.03, 0.02), p(b, 2.43, 1.15), col.front); m.card.tri(p(a, 2.43, 1.15), p(a, 3.03, 0.02), p(b, 3.03, 0.02), col.front);
      block(m.card, front, oblong(a, 2.22, b, 2.46), 1.13, 1.16, col.black, true); m.ink.line(p(a, 2.45, 1.16), p(b, 2.45, 1.16)); m.ink.line(p(a, 3.05, 0.02), p(b, 3.05, 0.02));
    }
  });
  block(m.card, front, oblong(-w, 3.15, w, 3.9), 0, 0.12, col.front); block(m.card, front, oblong(-w, 3.9, w, 4.05), 0, 0.26, col.black); line(m.ink, front, -w, 4.05, w, 4.05, 0.265); line(m.ink, front, -w, 3.15, w, 3.15, 0.125);
  words(m.card, front, roman, "THE WHITE SWAN", 0.42, s(4), 3.34, 0.13, col.cream, 1.6);
  // The other three sides, and a hipped roof of slate.
  plain([-95.1, 165.4], HALL[1], 17, 33.05, col.brick); { const cut: Pt = [-90.95, 169.95]; plain(HALL[1], cut, 30.4, 33.05, col.brick); plain(cut, HALL[2], 17, 33.05, col.brick); } // the inn stands against the first part
  plain(HALL[2], HALL[3], 17, 33.05, col.render); plain(HALL[3], HALL[0], 17, 33.05, col.brick);
  const mid: Pt = [-104.8, 172.8]; hipped(m, HALL.map(([x, y]): Pt => [x + (x - mid[0]) * 0.02, y + (y - mid[1]) * 0.05]) as [Pt, Pt, Pt, Pt], 33.0, 36.3, 0, 0, col.slate, col.brick);
  // The stage end.
  STAGE.forEach((a, i) => plain(a, STAGE[(i + 1) % STAGE.length], 17, 31, col.brick)); m.card.cap([STAGE], 31, col.flat);
}

/** The lift of 2011: four glass storeys, with the name up the side that faces Lands Lane. */
function lift(height: Height, roman: Font) {
  const base = height(-93.9, 161.9), LOW = -1, TOP = 34.2 - base;
  SHAFT.forEach((a, i) => {
    if (i === 2) return;
    const b = SHAFT[(i + 1) % 4], f = wall(a, b, base), w = f.w / 2;
    face(m.card, f, oblong(-w, LOW, w, TOP), [], 0, col.glass);
    for (let z = 3.1; z < TOP; z += 3.1) { box(m.card, f, -w + 0.02, z - 0.09, w - 0.02, z + 0.09, -0.02, 0.05, col.frame); line(m.fine, f, -w, z - 1.55, w, z - 1.55, 0.01); box(m.card, f, -w + 0.3, z + 0.12, w - 0.3, z + 0.32, -0.02, 0.02, col.white); }
    for (const s of [-w + 0.07, w - 0.07]) box(m.card, f, s - 0.05, LOW, s + 0.05, TOP, -0.02, 0.06, col.frame); line(m.fine, f, 0, 0, 0, TOP, 0.01);
    box(m.card, f, -w + 0.02, TOP - 0.1, w - 0.02, TOP + 0.12, -0.05, 0.09, col.frame); outline(m.ink, f, oblong(-w, LOW, w, TOP + 0.12), 0.095);
    if (i === 3) upright(f, roman, "CITY VARIETIES", 0.95, 0.42, 5.4, 0.075, col.white);
  });
  m.card.cap([SHAFT], base + TOP + 0.1, col.flat);
}
/** Words that read upwards. */
function upright(f: Frame, font: Font, text: string, size: number, s: number, z: number, d: number, c: Color) {
  let up = z;
  for (const ch of text) {
    let wide = size * 0.35;
    if (ch !== " ") for (const g of font.generateShapes(ch, size)) { const { shape, holes } = g.extractPoints(4), turn = (r: { x: number; y: number }[]) => r.map((p): P2 => [s - p.y, up + p.x]); face(m.card, f, turn(shape), holes.map(turn), d, c); wide = Math.max(...shape.map((p) => p.x)) + size * 0.12; }
    up += wide;
  }
}

/** What is left of the White Swan inn, with the main door. */
function inn(height: Height) {
  const f = wall(INN[0], INN[1], 17.65), w = f.w / 2, low = lowest(height, f) - 17.65 - 0.7, TOP = 12.9, DOOR = -3.7;
  const way: P2[] = [[DOOR - 1, low], [DOOR + 1, low], [DOOR + 1, 2.72], [DOOR + 0.68, 3.02], [DOOR, 3.14], [DOOR - 0.68, 3.02], [DOOR - 1, 2.72]], pub = oblong(0.6, 1.05, 3.4, 3.35), side = oblong(4.5, low, 5.6, 2.5);
  const upper = [sash(m, f, DOOR - 0.52, 0.48, 4.75, 6.7, panes, false, 1, 2), sash(m, f, DOOR + 0.52, 0.48, 4.75, 6.7, panes, false, 1, 2)], third = [-4.6, -2.6].map((s) => sash(m, f, s, 0.45, 8.1, 9.5, panes, false, 2, 1)), fourth = [-4.6, -1.6, 1.6, 4.6].map((s) => sash(m, f, s, 0.5, 10.7, 12, panes, false, 2, 2));
  const holes = [way, pub, side, ...upper, ...third, ...fourth];
  face(m.card, f, oblong(-w, low - 0.5, w, TOP), holes, 0, col.render);
  // The door is open, with a blind arch over it.
  outline(m.ink, f, way, 0.006); const inside = musicHall(m, f, way, height);
  for (const [r, o] of [[1.12, 0.05], [1.26, 0.1], [1.4, 0.15]]) hood(m, f, DOOR, r, 2.75, 0.13, o, col.trim, 0, 10);
  for (const s of [-1, 1]) box(m.card, f, DOOR + s * 1.3 - 0.24, 2.45, DOOR + s * 1.3 + 0.24, 2.74, 0, 0.24, col.trim);
  for (const [a, b] of [[-w, DOOR - 1.45], [DOOR + 1.45, w]]) { run(m.card, f, a, b, [[0, 3.72], [0.1, 3.78], [0.1, 3.95], [0.2, 4.02], [0.2, 4.12], [0, 4.16]], col.trim, m.ink); }
  bill(f, -5.55, 0.95, 0.42, 2.1); bill(f, -1.05, 0.75, 0.68, 2.6);
  // Openings of the twentieth century.
  sides(m.card, f, pub, -0.25, 0, col.trim, true); face(m.card, f, pub, [], -0.25, col.pane); outline(m.ink, f, pub, 0.006); for (const s of [1.3, 2, 2.7]) block(m.card, f, oblong(s - 0.05, 1.05, s + 0.05, 3.35), -0.25, -0.15, col.black); block(m.card, f, oblong(0.6, 2.5, 3.4, 2.6), -0.25, -0.14, col.black); block(m.card, f, oblong(0.45, 0.9, 3.55, 1.05), 0, 0.14, col.trim);
  sides(m.card, f, side, -0.35, 0, col.render, true); face(m.card, f, side, [], -0.35, col.green); outline(m.ink, f, side, 0.006);
  block(m.card, f, oblong(DOOR - 1.15, 4.55, DOOR + 1.15, 4.73), 0, 0.14, col.dark);
  for (const s of [1.2, 4]) { const r = oblong(s - 0.55, 4.75, s + 0.55, 6.7); block(m.card, f, oblong(s - 0.65, 4.58, s + 0.65, 4.75), 0, 0.12, col.trim); outline(m.ink, f, r, 0.006); }
  for (const s of [-4.6, -2.6]) { label(f, s, 7.95, 8.08, 0.6, col.trim); hood(m, f, s, 0.48, 9.42, 0.1, 0.04, col.trim, 0, 5); }
  for (const s of [-4.6, -1.6, 1.6, 4.6]) label(f, s, 10.54, 10.68, 0.65, col.trim);
  run(m.card, f, -w, w, [[0, TOP - 0.35], [0.3, TOP - 0.1], [0.3, TOP + 0.05], [0, TOP + 0.1]], col.trim, m.ink);
  line(m.ink, f, -w, low, -w, TOP, 0.004); line(m.ink, f, w, low, w, TOP, 0.004);
  // The rest of the walls, plain, and a low roof.
  const z = 17.65 + TOP;
  INN.forEach((a, i) => { if (!i || i === 3) return; // the front is done, and one side is open to the hall
    const g = plain(a, INN[(i + 1) % INN.length], 16.6, z, i === 1 ? col.brick : col.render); if (i === 5) for (const y of [20.4, 23.6, 26.8]) { const r = oblong(-0.5, y, 0.5, y + 1.6); label(g, 0, y - 0.15, y, 0.62, col.trim); face(m.card, g, r, [], 0.01, col.pane); outline(m.ink, g, r, 0.015); line(m.ink, g, 0, y, 0, y + 1.6, 0.015); } });
  m.card.cap([INN], z, col.flat);
  hipped(m, [[-88.4, 161], [-75.7, 159.3], [-74.8, 168], [-87.2, 169.6]], z + 0.06, z + 1.9, 2.6, 0.4, col.slate);
  { const g = wall([-79, 166.6], [-77.6, 166.4], z), r = [oblong(-0.7, 0, 0.7, 2.9)]; block(m.card, g, r[0], -0.8, 0, col.brick, true); outline(m.ink, g, r[0], 0.005); for (const s of [-0.35, 0.35]) box(m.card, g, s - 0.14, 2.9, s + 0.14, 3.5, -0.55, -0.25, col.dark); }
  return inside;
}

/** The painted sign that spans the street. */
function sign(height: Height, roman: Font) {
  const a: Pt = [-88.15, 161.1], b: Pt = [-88.75, 157.95], z = height(-88.4, 159.5) + 3.7;
  const west = wall(a, b, z), h = west.w / 2, bow = (s: number) => 0.5 * (1 - (s / h) ** 2), n = 10, rim = (up: number, back = false): P2[] => { const r = Array.from({ length: n + 1 }, (_, k): P2 => { const s = -h + (2 * h * k) / n; return [s, bow(s) + up]; }); return back ? r.reverse() : r; };
  for (const f of [west, wall(b, a, z)]) {
    const o = [...rim(0), ...rim(1.05, true)], d = f === west ? 0.1 : 0; const g: Frame = { ...f, o: spot(f, 0, d) };
    face(m.card, g, o, [], 0, col.green); outline(m.ink, g, o, 0.005); outline(m.fine, g, [...rim(0.07), ...rim(0.98, true)], 0.006);
    for (const [text, size, up, c] of [["CITY VARIETIES", 0.36, 0.5, col.red], ["MUSIC HALL", 0.24, 0.14, col.yellow]] as [string, number, number, Color][]) {
      const wide = (ch: string) => (ch === " " ? size * 0.4 : Math.max(...roman.generateShapes(ch, size).flatMap((x) => x.extractPoints(4).shape.map((p) => p.x))) + size * 0.1);
      let s = -[...text].reduce((t, ch) => t + wide(ch), 0) / 2;
      for (const ch of text) { const w = wide(ch); if (ch !== " ") words(m.card, g, roman, ch, size, s + w / 2, bow(s + w / 2) + up, 0.012, c); s += w; }
    }
    if (f === west) { sides(m.card, g, o, -0.1, 0, col.green); }
  }
  for (const [p, q] of [[a, west.t], [b, west.t]] as [Pt, Pt][]) for (const y of [0.25, 0.75]) beam(m.card, [p[0] - q[0] * 0.25, p[1] - q[1] * 0.25, z + y], [p[0] + q[0] * 0.25, p[1] + q[1] * 0.25, z + y], 0.035, col.iron);
}

/** The Headrow side: an alley by the Horse and Trumpet, with a round gate, and the old doors to the circle and boxes at its end. */
function alley(height: Height, roman: Font) {
  const f: Frame & { w: number } = wall([-90.25, 176.95], [-94.2, 177.5], height(-92, 178.5)), w = f.w / 2 - 0.05, g: Frame = { ...f, o: spot(f, 0, 0.02) };
  const add = (r: P2[], d: number, c: Color) => { block(m.card, g, r, 0, d, c); outline(m.ink, g, r, d + 0.005); };
  add(oblong(-w, 3.05, w, 3.75), 0.1, col.cream); words(m.card, g, roman, "CIRCLE & BOXES", 0.36, 0, 3.26, 0.11, col.red, 1.3);
  add(oblong(-w, 3.95, w, 4.75), 0.16, col.dark);
  for (const s of [-0.85, 0.85]) { add(oblong(s - 0.55, -0.6, s + 0.55, 2.3), 0.06, col.green); for (const [a, b] of [[0.3, 1], [1.2, 2.1]]) for (const e of [-0.27, 0.27]) outline(m.fine, g, oblong(s + e - 0.2, a, s + e + 0.2, b), 0.07); }
  for (const z of [5.3, 8.9, 12.2]) { add(oblong(-1.45, z - 0.18, 1.45, z), 0.14, col.trim); for (const s of [-0.72, 0.72]) { const r = oblong(s - 0.48, z, s + 0.48, z + 1.9); add(r, 0.03, col.pane); line(m.ink, g, s, z, s, z + 1.9, 0.04); line(m.ink, g, s - 0.48, z + 1.4, s + 0.48, z + 1.4, 0.04); } }
  // The gate: bars, with rings of iron one inside the other. One leaf is shut, one stands open.
  const E: Pt = [-89.75, 185.2], W: Pt = [-92.55, 185.75], mid: Pt = [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2], base = height(...mid), half = Math.hypot(E[0] - W[0], E[1] - W[1]) / 2;
  const n: Pt = [-(E[1] - W[1]) / (2 * half), (E[0] - W[0]) / (2 * half)], folded: Pt = [W[0] - n[0] * half, W[1] - n[1] * half];
  const leaf = (post: Pt, end: Pt) => {
    const on = (t: number, z: number) => [post[0] + (end[0] - post[0]) * t, post[1] + (end[1] - post[1]) * t, base + z], R = half;
    for (const z of [0.12, 1.05]) beam(m.card, on(0, z), on(1, z), 0.025, col.iron);
    for (let k = 0; k <= 8; k++) { const t = k / 8, x = (1 - t) * R; m.ink.line(on(t, 0.05), on(t, 1.35 + Math.sqrt(Math.max(0, R * R - x * x)))); }
    for (const r of [R, R * 0.72, R * 0.4]) for (let k = 0; k < 10; k++) { const q = (j: number) => { const a = -Math.PI / 2 + (j / 10) * Math.PI; return on(1 - (Math.cos(a) * r) / R, 1.4 + Math.sin(a) * r); }; beam(m.card, q(k), q(k + 1), 0.025, col.iron); }
    beam(m.card, on(1, 0.03), on(1, 1.4 + R), 0.03, col.iron); beam(m.card, on(0, -0.3), on(0, 2.6), 0.05, col.iron);
  };
  leaf(E, mid); leaf(W, folded);
  // A bill on the yellow tiles of the pub.
  const t = wall([-89.45, 183.4], [-89.75, 180], base), tile = oblong(-t.w / 2, -0.8, t.w / 2, 3.4); block(m.card, { ...t, o: spot(t, 0, 0.25) }, tile, -0.4, 0, col.tile, true); outline(m.ink, { ...t, o: spot(t, 0, 0.25) }, tile, 0.005); bill({ ...t, o: spot(t, 0, 0.26) }, 0.2, 0.7, 0.6, 2.2);
}
