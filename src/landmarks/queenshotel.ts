// The Queens Hotel, City Square, 1937, by W. Curtis Green with W. H. Hamlyn, for the London Midland and Scottish Railway. Steel frame, Portland stone to the square, brick behind.
// From the listing: 17 bays, of which three at each end step forward; staircase windows in bays 4 and 14; the middle nine bays stand out on two floors, with urns at the ends;
// a pediment over the attic in the middle and over each end; New Station Street goes through the left end, past round columns that carry the arms of cities the railway served.
// The plan comes from the map, the heights of the blocks from the lidar, the rest from photographs.
// Guessed: the height of each floor, scaled from photographs, the windows of the back, and the shields, which are blank here.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, clockHands, disc, drum, face, type Frame, oblong, outline, type P2, run, turned, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };
const col = {
  stone: new Color("#e2dccb"), trim: new Color("#ece6d6"), shade: new Color("#cfc7b4"), brick: new Color("#a9826d"), roof: new Color("#d6d1c3"), pane: new Color("#8fa0a0"), sash: new Color("#f6f1e4"), dark: new Color("#5b5148"), black: new Color("#4a4036"), gold: new Color("#d8b566"), green: new Color("#7d8a62"), flag: new Color("#5a5273"), letter: new Color("#8d8676"), under: new Color("#a59c89"),
};
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

const LOW = 8.2, PASS = 13.4, BALCONY = 15.4, STRING = 23.2, CORNICE = 36.4, TOP = 41;
/** Sills and heads of the bedroom windows, floor by floor. */
const ROWS: [number, number][] = [[16.7, 18.9], [20, 22.2], [24.1, 26], [27.2, 29.1], [30.3, 32.2], [33.4, 35.3], [38, 39.7]];
const EAST: [Pt, Pt] = [[-383.2, -164], [-402.4, -163.3]], MIDDLE: [Pt, Pt] = [[-402.4, -165.5], [-443.6, -163.8]], WEST: [Pt, Pt] = [[-443.7, -161.9], [-458.8, -161.3]];

export function queensHotel(_b: Building, _height: Height, roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const f = (p: [Pt, Pt]) => wall(p[0], p[1], 0), [east, middle, west] = [f(EAST), f(MIDDLE), f(WEST)];
  const back: Pt[] = [[-458.8, -161.3], [-459.2, -176.6], [-442, -177.4], [-441.6, -195.5], [-432, -195.9], [-431.6, -177.9], [-410.6, -178.4], [-410.4, -182.6], [-399.9, -183], [-399.8, -180.3], [-383.6, -180.3], [-383.2, -164]];
  const ring: Pt[] = [...back, EAST[1], MIDDLE[0], MIDDLE[1], WEST[0]], jamb: Pt = [-399.8, -163.4], lower: Pt[] = [...back.slice(0, 10), jamb, EAST[1], MIDDLE[0], MIDDLE[1], WEST[0]];
  m.card.cap([ring], TOP - 0.7, col.roof); m.card.cap([[jamb, back[9], back[10], back[11]]], PASS, col.under, true);
  // The back and the sides are of brick.
  back.forEach((a, i) => {
    const b = back[i + 1];
    if (!b) return;
    const g = wall(a, b, 0), over = i >= 9, w = g.w / 2, c = i === 10 || i === 0 ? col.stone : col.brick;
    face(m.card, g, oblong(-w, over ? PASS : LOW - 1.2, w, TOP), [], 0, c);
    face(m.card, g, oblong(-w, TOP - 0.7, w, TOP), [], -0.35, col.shade, true);
    block(m.card, g, oblong(-w + 0.02, TOP - 0.3, w - 0.02, TOP + 0.02), -0.4, 0.08, col.trim, true);
    for (const z of [TOP - 0.3, TOP + 0.02]) m.ink.line(at(g, -w, z, 0.09), at(g, w, z, 0.09));
    m.ink.line(at(g, -w, over ? PASS : LOW, 0), at(g, -w, TOP, 0));
    for (let k = 0, n = Math.floor(g.w / 3.6); k < n; k++) for (const [z0, z1] of over ? ROWS : [[10, 12] as [number, number], ...ROWS]) window(g, -w + ((k + 0.5) * g.w) / n, z0, z1, 1.15, 0);
  });
  // The way through under the east end.
  const inner = wall(back[9], jamb, 0);
  face(m.card, inner, oblong(-inner.w / 2, LOW - 1.2, inner.w / 2, PASS), [], 0, col.shade);
  for (let k = 0; k < 4; k++) window(inner, -6.2 + k * 4.1, 9.6, 12.2, 1.2, 0);

  centre(middle, roman);
  end(west, false); end(east, true);
  for (const [a, b] of [[EAST[1], MIDDLE[0]], [MIDDLE[1], WEST[0]]] as [Pt, Pt][]) { const g = wall(a, b, 0); face(m.card, g, oblong(-g.w / 2, LOW - 1.2, g.w / 2, TOP), [], 0, col.stone); }
  { const g = wall(jamb, EAST[1], 0); face(m.card, g, oblong(-g.w / 2, LOW - 1.2, g.w / 2, PASS), [], 0.001, col.stone); }
  const columns: Pt[] = [[-384.9, -165.6], [-384.9, -172.2], [-385.1, -178.9]];
  columns.forEach(column);
  attic(middle);

  // The lower blocks behind.
  const blocks: [Pt[], number][] = [
    [[[-459, -177.4], [-429.9, -216.9], [-430.2, -196], [-441.6, -195.6], [-442, -177.5]], 17.6], [[[-430.2, -190.4], [-429.9, -216.9], [-416.1, -218.1], [-416, -213.8], [-411, -214.1], [-411, -203], [-400.9, -203], [-399.9, -183.1], [-410.4, -182.7], [-411, -190.4]], 22],
    [[[-431.9, -178], [-431.9, -190.3], [-411.1, -190.3], [-410.7, -178.5]], 15.2], [[[-411, -203.1], [-411, -214], [-401.5, -214.6], [-400.9, -203.1]], 17.2],
  ];
  blocks.forEach(([r, z], n) => {
    m.card.cap([r], z - 0.4, col.roof);
    r.forEach((a, i) => {
      const g = wall(a, r[(i + 1) % r.length], 0), w = g.w / 2;
      face(m.card, g, oblong(-w, LOW - 2.5, w, z), [], 0, col.brick); face(m.card, g, oblong(-w, z - 0.4, w, z), [], -0.3, col.brick, true); block(m.card, g, oblong(-w, z - 0.12, w, z + 0.05), -0.35, 0.06, col.trim, true);
      m.ink.line(at(g, -w, z + 0.05, 0.07), at(g, w, z + 0.05, 0.07)); m.ink.line(at(g, -w, LOW, 0), at(g, -w, z, 0));
      if (n === 1 || n === 3) for (let k = 0, c = Math.floor(g.w / 3.8); k < c; k++) for (const y of [9.6, 13, 16.4, 19.2].filter((q) => q < z - 2.4)) window(g, -w + ((k + 0.5) * g.w) / c, y, y + 1.9, 1.2, 0);
    });
  });

  const clock = clockHands(middle, 22.9, 0.75, 0.6);
  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-423, 22, 166);
  const solid: Pt[][] = [lower, ...blocks.map((b) => b[0]), ...columns.map(([x, y]): Pt[] => [[x - 0.95, y - 0.95], [x + 0.95, y - 0.95], [x + 0.95, y + 0.95], [x - 0.95, y + 0.95]])];
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, clock.group), solids: solid.map((r) => [r]), floors: [],
    update(camera: PerspectiveCamera, now: Date) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 80; clock.set(now); },
  };
}

/** A metal casement: glass with white bars, and a sill. */
function window(f: Frame, s: number, z0: number, z1: number, half: number, d: number, sill = true) {
  const r = oblong(s - half, z0, s + half, z1);
  block(m.card, f, oblong(s - half - 0.07, z0 - 0.07, s + half + 0.07, z1 + 0.07), d, d + 0.02, col.sash);
  face(m.card, f, r, [], d + 0.03, col.pane); outline(m.ink, f, r, d + 0.035);
  for (const e of [-half / 3, half / 3]) face(m.card, f, oblong(s + e - 0.035, z0, s + e + 0.035, z1), [], d + 0.045, col.sash);
  face(m.card, f, oblong(s - half, z0 + (z1 - z0) * 0.7 - 0.035, s + half, z0 + (z1 - z0) * 0.7 + 0.035), [], d + 0.05, col.sash);
  if (sill) block(m.card, f, oblong(s - half - 0.15, z0 - 0.22, s + half + 0.15, z0 - 0.07), d, d + 0.14, col.trim);
}
/** Lines between courses of stone. */
function courses(f: Wall, s0: number, s1: number, z0: number, z1: number, d: number) { for (let z = z0; z < z1; z += 0.62) m.fine.line(at(f, s0, z, d), at(f, s1, z, d)); }

/** Bays 4 to 14. */
function centre(f: Wall, roman: Font) {
  const w = f.w / 2, n = 11, bay = f.w / n, s = (k: number) => -w + (k + 0.5) * bay, OUT = 0.55, in0 = -w + bay, in1 = w - bay;
  const door = oblong(-1.5 * bay, LOW - 0.4, 1.5 * bay, 12.1), slots = [0, 10].map((k) => arch(s(k), 0.85, 24.4, 34.6, 10));
  face(m.card, f, oblong(-w, LOW - 1.2, w, TOP), [door, ...slots], 0, col.stone);
  courses(f, -w, -1.5 * bay, LOW + 0.3, BALCONY - 0.8, 0.006); courses(f, 1.5 * bay, w, LOW + 0.3, BALCONY - 0.8, 0.006); courses(f, in0, in1, STRING + 0.5, TOP - 1, 0.006);
  // The staircase windows, set back under an arch.
  for (const h of slots) { const c = (h[0][0] + h[1][0]) / 2; h.forEach((p, i) => { const q = h[(i + 1) % h.length], [a, b, c1, d] = [at(f, ...p, 0), at(f, ...q, 0), at(f, ...q, -0.5), at(f, ...p, -0.5)]; m.card.tri(a, b, c1, col.trim); m.card.tri(a, c1, d, col.trim); }); face(m.card, f, h, [], -0.5, col.pane); outline(m.ink, f, h, 0.01); for (let z = 25.4; z < 35; z += 1) block(m.card, f, oblong(c - 0.84, z - 0.04, c + 0.84, z + 0.04), -0.5, -0.44, col.sash); for (const e of [-0.28, 0.28]) block(m.card, f, oblong(c + e - 0.03, 24.4, c + e + 0.03, 35.2), -0.5, -0.45, col.sash); }
  // The porch of three bays: columns, doors, a flat black canopy with the name.
  door.forEach((p, i) => { const q = door[(i + 1) % 4], [a, b, c, d] = [at(f, ...p, 0), at(f, ...q, 0), at(f, ...q, -2.2), at(f, ...p, -2.2)]; m.card.tri(a, b, c, col.shade); m.card.tri(a, c, d, col.shade); });
  face(m.card, f, door, [], -2.2, col.dark);
  for (const e of [-1, 0, 1]) { const r = oblong(e * bay - 1.1, LOW, e * bay + 1.1, 11.4); face(m.card, f, r, [], -2.18, col.pane); outline(m.ink, f, r, -2.17); m.ink.line(at(f, e * bay, LOW, -2.17), at(f, e * bay, 11.4, -2.17)); }
  for (const e of [-0.5, 0.5]) drum(m.card, at(f, e * bay, 0, -0.6).slice(0, 2) as Pt, LOW - 0.4, 12.1, 0.36, 0.34, col.trim, 12);
  block(m.card, f, oblong(-2 * bay, 12.1, 2 * bay, 12.8), 0.01, 3.2, col.black, true); outline(m.ink, f, oblong(-2 * bay, 12.1, 2 * bay, 12.8), 3.21);
  words(m.card, f, roman, "THE QUEENS", 0.42, 0, 12.28, 3.22, col.gold, 1.3);
  for (let k = 0; k < n; k++) {
    if (Math.abs(k - 5) > 1 && k > 0 && k < 10) window(f, s(k), 9.5, 11.7, 1.15, 0);
    // The low floor over the ground floor: pairs of slits with a diamond between the bays.
    if (k > 0 && k < 10) { for (const e of [-0.6, 0.6]) window(f, s(k) + e, 13.3, 14.3, 0.33, 0, false); if (k < 9) block(m.card, f, [[s(k) + bay / 2, 13.25], [s(k) + bay / 2 + 0.5, 13.8], [s(k) + bay / 2, 14.35], [s(k) + bay / 2 - 0.5, 13.8]], 0, 0.1, col.trim); }
    else window(f, s(k), 9.8, 11.6, 0.8, 0);
  }
  // The balcony, with boxes of box, and four flags.
  run(m.card, f, in0 - 0.4, in1 + 0.4, [[0, BALCONY - 0.7], [0.35, BALCONY - 0.6], [0.6, BALCONY - 0.3], [1, BALCONY - 0.2], [1, BALCONY], [0, BALCONY + 0.02]], col.trim, m.ink);
  words(m.card, f, roman, "QUEENS HOTEL", 0.5, 0, BALCONY - 1.05, 0.03, col.letter, 1.3);
  for (let k = 1; k < 10; k++) {
    const a = s(k) - bay / 2, r = oblong(a + 0.1, BALCONY, a + 0.55, BALCONY + 0.95); block(m.card, f, r, 0.55, 0.95, col.trim, true); outline(m.ink, f, r, 0.955);
    for (let e = a + 0.75; e < a + bay - 0.05; e += 0.34) block(m.card, f, oblong(e - 0.06, BALCONY, e + 0.06, BALCONY + 0.75), 0.68, 0.82, col.trim, true);
    block(m.card, f, oblong(a, BALCONY + 0.75, a + bay, BALCONY + 0.95), 0.6, 0.9, col.trim, true); m.ink.line(at(f, a, BALCONY + 0.95, 0.91), at(f, a + bay, BALCONY + 0.95, 0.91));
    block(m.card, f, oblong(s(k) - 0.95, BALCONY + 0.95, s(k) + 0.95, BALCONY + 1.55), 0.55, 0.98, col.green, true);
  }
  for (const k of [2.5, 4, 6, 7.5]) { const o = s(k), a = at(f, o, 17, 0.6), b = at(f, o + 0.35, 19.6, 1.9); m.ink.line(a, b); const c = at(f, o + 0.9, 17.7, 1.6), d = at(f, o + 0.25, 18.1, 1.15); m.card.tri(b, d, c, col.flag); m.card.tri(b, c, d, col.flag); }
  // The middle nine bays stand out on the first and second floors.
  block(m.card, f, oblong(in0, BALCONY + 0.02, in1, STRING - 0.3), 0, OUT, col.stone); courses(f, in0, in1, BALCONY + 0.6, STRING - 0.5, OUT + 0.006);
  run(m.card, f, in0 - 0.2, in1 + 0.2, [[OUT, STRING - 0.3], [OUT + 0.3, STRING - 0.1], [OUT + 0.3, STRING + 0.1], [0, STRING + 0.2]], col.trim, m.ink);
  for (const e of [in0 + 0.3, in1 - 0.3]) turned(m.card, at(f, e, 0, 0.42).slice(0, 2) as Pt, STRING + 0.12, [[0.34, 0], [0.34, 0.3], [0.14, 0.4], [0.32, 0.8], [0.34, 1.1], [0.2, 1.25], [0.16, 1.7], [0.02, 2.2]], col.trim, 8, m.ink, [1, 4]);
  for (let k = 1; k < 10; k++) ROWS.forEach(([z0, z1], i) => window(f, s(k), z0, z1, 1.05, i < 2 ? OUT : 0));
  // Bays 4 and 14 have a small pediment at the first floor.
  for (const k of [0, 10]) { const r: P2[] = [[s(k) - 1.6, 21.9], [s(k) + 1.6, 21.9], [s(k), 22.9]]; block(m.card, f, r, 0, 0.35, col.trim); outline(m.ink, f, r, 0.36); window(f, s(k), 18.6, 20.8, 0.9, 0); }
  cornice(f, -w, w);
  words(m.card, f, roman, "THE QUEENS", 1.25, 0, 23.75 + 0.05, 0.12, col.letter, 2.6);
  block(m.card, f, disc(0, 22.9, 0.72, 24), OUT, 0.68, col.gold); face(m.card, f, disc(0, 22.9, 0.62, 24), [], 0.7, col.black); outline(m.ink, f, disc(0, 22.9, 0.72, 24), 0.69);
}

/** The main cornice over the sixth floor, and the parapet. */
function cornice(f: Wall, s0: number, s1: number) {
  run(m.card, f, s0, s1, [[0, CORNICE - 0.5], [0.2, CORNICE - 0.4], [0.25, CORNICE], [0.7, CORNICE + 0.15], [0.7, CORNICE + 0.4], [0, CORNICE + 0.5]], col.trim, m.ink, false);
  for (let s = s0 + 0.3; s < s1; s += 0.55) m.fine.line(at(f, s, CORNICE - 0.4, 0.21), at(f, s, CORNICE, 0.26));
  run(m.card, f, s0, s1, [[0, TOP - 0.75], [0.3, TOP - 0.6], [0.3, TOP - 0.35], [0.05, TOP - 0.3], [0.05, TOP], [-0.4, TOP], [-0.4, TOP - 0.7]], col.trim, m.ink, false);
}

/** Three bays at one end. The street goes through the lower floors of the eastern one. */
function end(f: Wall, open: boolean) {
  const w = f.w / 2, bay = f.w / 3, s = (k: number) => -w + (k + 0.5) * bay, z0 = open ? PASS : LOW - 1.2, edge = open ? w - 2.6 : w;
  face(m.card, f, open ? [[-w, z0], [w, z0], [w, TOP], [-w, TOP]] : oblong(-w, z0, w, TOP), [], 0, col.stone);
  if (open) { // fluted stone over the way through
    for (let q = -w + 0.2; q < edge; q += 0.42) m.fine.line(at(f, q, PASS, 0.01), at(f, q, PASS + 1.9, 0.01));
    m.ink.line(at(f, -w, PASS, 0.005), at(f, edge, PASS, 0.005));
    const g = wall([-383.6, -180.3], [-383.2, -164], 0); // the same, on the side to Bishopgate Street
    for (let q = -g.w / 2 + 0.2; q < g.w / 2; q += 0.42) m.fine.line(at(g, q, PASS, 0.01), at(g, q, PASS + 1.9, 0.01));
  } else for (let k = 0; k < 3; k++) { const r = oblong(s(k) - 1.7, LOW + 0.5, s(k) + 1.7, 11.8); face(m.card, f, r, [], 0.02, col.pane); outline(m.ink, f, r, 0.03); block(m.card, f, oblong(s(k) - 1.8, 11.8, s(k) + 1.8, 12.5), 0, 0.12, col.dark); for (const e of [-0.6, 0.6]) window(f, s(k) + e, 13.3, 14.3, 0.33, 0, false); }
  run(m.card, f, -w, w, [[0, BALCONY - 0.1], [0.2, BALCONY], [0.2, BALCONY + 0.25], [0, BALCONY + 0.35]], col.trim, m.ink, false);
  courses(f, -w, w, BALCONY + 0.9, TOP - 1, 0.006);
  for (let k = 0; k < 3; k++) for (const [a, b] of ROWS) window(f, s(k), a, b, 1.05, 0);
  cornice(f, -w, w);
  // A small temple front over the cornice.
  for (const e of [-1.75, 1.75]) block(m.card, f, oblong(e - 0.28, CORNICE + 0.5, e + 0.28, TOP - 0.75), 0, 0.3, col.trim);
  const r: P2[] = [[-2.5, TOP], [2.5, TOP], [2.5, TOP + 1.1], [0, TOP + 2.2], [-2.5, TOP + 1.1]];
  block(m.card, f, r, -3, 0.25, col.trim, true); outline(m.ink, f, r, 0.255); outline(m.ink, f, [[-2.2, TOP + 1.05], [2.2, TOP + 1.05], [0, TOP + 1.95]], 0.255);
}

/** The attic in the middle: a step, a pediment over a round-headed window, and the tank room behind. */
function attic(f: Wall) {
  const step = (s0: number, s1: number, z0: number, z1: number, d0: number, d1: number) => { block(m.card, f, oblong(s0, z0, s1, z1), d0, d1, col.stone, true); outline(m.ink, f, oblong(s0, z0, s1, z1), d1 + 0.005); };
  step(-10.5, 10.5, TOP - 0.7, 43.4, -9, -1.6);
  const r: P2[] = [[-4.4, 43.4], [4.4, 43.4], [4.4, 47], [0, 49], [-4.4, 47]], h = arch(0, 1, 44.2, 45.6, 10);
  block(m.card, f, r, -7, -1.9, col.stone, true); outline(m.ink, f, r, -1.89); outline(m.ink, f, [[-4.1, 47], [4.1, 47], [0, 48.75]], -1.89);
  face(m.card, f, h, [], -1.88, col.pane); outline(m.ink, f, h, -1.87); for (const e of [-0.35, 0.35]) m.ink.line(at(f, e, 44.2, -1.86), at(f, e, 46.4, -1.86));
  for (const e of [-3.4, -2.2, 2.2, 3.4]) block(m.card, f, oblong(e - 0.3, 43.5, e + 0.3, 46.9), -1.9, -1.7, col.trim);
  step(-3.6, 3.6, 42, 50.2, -11.5, -7.02);
  const o = at(f, 14, 0, -3); // the flagpole
  m.ink.line([o[0], o[1], TOP], [o[0], o[1], TOP + 9]);
}

/** A round, fluted column with a shield on each side. */
function column(c: Pt) {
  const n = 16;
  for (let k = 0; k < n; k++) {
    const p = (i: number, r: number): Pt => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)], f = wall(p(k, 0.9), p(k + 1, 0.9), 0);
    face(m.card, f, oblong(-f.w / 2, LOW - 1.5, f.w / 2, PASS), [], 0, col.trim); m.fine.line(at(f, -f.w / 2, LOW, 0.01), at(f, -f.w / 2, PASS, 0.01));
  }
  for (const [t, d] of [[[1, 0], [0, -1]], [[-1, 0], [0, 1]], [[0, 1], [1, 0]], [[0, -1], [-1, 0]]] as [Pt, Pt][]) {
    const f: Frame = { o: c, t, n: d, z: 0 }, r: P2[] = [[-0.85, 11.9], [-0.62, 11.2], [0, 10.5], [0.62, 11.2], [0.85, 11.9], [0.85, 13.1], [-0.85, 13.1]];
    block(m.card, f, r, 0.6, 1.06, col.stone); outline(m.ink, f, r, 1.065); m.fine.line(at(f, 0, 10.6, 1.07), at(f, 0, 13.1, 1.07)); m.fine.line(at(f, -0.85, 12.2, 1.07), at(f, 0.85, 12.2, 1.07));
  }
}
