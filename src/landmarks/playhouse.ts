// Leeds Playhouse, by the Appleton Partnership, 1990, with the front to the city that Page\Park added in 2019, and Playhouse Square and
// the gardens beside it. The plan and the heights come from the map and the lidar. Theatres Trust: yellow brick with red bands, a low roof
// of grey slate, and a fly tower with red brick in a knitting pattern and glazed corners. Page\Park and the Architects' Journal (27 January
// 2020): four panels of coloured ceramic, one for each space (Quarry, Courtyard, Rock Void, Barber Studio), with black tiles for the actor
// in the footlights and colours that fade into the dark higher up; the letters stand on the fins. The front, the banded brick block beside it
// and the tower follow photographs on pagepark.co.uk, arthurlloyd.co.uk and brewsterbye.co.uk.
// The steps in the gardens are the mapped ones, with their counts. The three flights up from the square are drawn as one (see `square`).
// The fountain is where the map has it.
// Guessed: which tiles have the odd colours, the size of the fountain, the beds, the doors to the gardens and to the square.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, flags, line, sheets, type Sheets, take, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, grow, oblong, outline, type P2, run, skin, turned, wall } from "./kit.ts";
import { ccw, deep, finish, grid, kerb, parts, steps } from "./modern.ts";

const col = {
  yellow: new Color("#e0c48c"), red: new Color("#cb8d72"), slate: new Color("#8f8e8c"), roof: new Color("#a9a8a3"), fin: new Color("#e3ddcf"), stone: new Color("#d8d1c0"), pane: new Color("#a7bcbd"), dark: new Color("#66716f"), blue: new Color("#7fa3b8"), white: new Color("#f3efe4"), metal: new Color("#b9c4c2"), gold: new Color("#c9b07a"),
  york: new Color("#ebdfc4"), tread: new Color("#ddd2b8"), side: new Color("#c9bea4"), rail: new Color("#b4b8b8"), bed: new Color("#c3cc9c"), leaf: new Color("#aebb8a"), water: new Color("#a9c0c0"), screen: new Color("#5b6065"), timber: new Color("#c8a878"), letter: new Color("#8d9396"),
};
/** Each panel from its foot to its top. */
const PANELS = [
  ["#ead58a", "#e8cf7c", "#e2bd78", "#dcab6c", "#d69c66", "#cf8a5c", "#c27456", "#a9604f", "#7d5652", "#5b5159"],
  ["#c3d9e2", "#b2d0df", "#9cc3d8", "#86b3d0", "#729fc4", "#5f86b3", "#5272a5", "#4b6095", "#4b5478", "#4d4d5c"],
  ["#cbdf9f", "#b9d596", "#a6ca8f", "#94bb87", "#83ab80", "#749b7a", "#688a74", "#5e776a", "#55645f", "#4e5355"],
  ["#e3b2a8", "#dda093", "#d58c84", "#ca7876", "#bb666a", "#a9575f", "#934d58", "#794853", "#60454f", "#4f474f"],
].map((c) => c.map((x) => new Color(x)));
const ACTOR = new Color("#54505a"), ODD = ["#d98a72", "#8fb7cf", "#dfc872", "#9cc0a0", "#d9a27c"].map((x) => new Color(x));
const PARTS = [452274449, 452274450, 452274451, 452274452, 452274453, 775795911, 775795912];
const LOW = 3, EAVES = 13.2;
/** The body without its small steps, anticlockwise from the west. */
const BODY: Pt[] = [[410.6, 94.4], [436.8, 51.6], [457.3, 47.2], [499.6, 75], [473.3, 114], [452.3, 118.6]];
/** The front to the city: north end, south end, and the back corners. */
const FRONT: [Pt, Pt, Pt, Pt] = [[397.7, 90.4], [408.2, 72.6], [416.3, 79.5], [408.6, 91.3]];

const BLOCK: Pt[] = [[414.3, 68.2], [422.1, 54.8], [436.8, 51.6], [419, 80.9]];
const SHOP: Pt[] = [[468, 54.1], [482.7, 62.9], [486.6, 56.4], [500.8, 64.3], [503.8, 63.4], [516.5, 42.5], [515.8, 38], [481.8, 19.7], [467.3, 43.2], [472.3, 46.4]];
/** The letters of the name, as strokes in a square. They are plain, with no serifs. */
const LETTERS: Record<string, P2[][]> = {
  P: [[[0.1, 0], [0.1, 1], [0.7, 1], [0.92, 0.88], [0.92, 0.62], [0.7, 0.48], [0.1, 0.48]]], L: [[[0.15, 1], [0.15, 0], [0.88, 0]]], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.18, 0.33], [0.82, 0.33]]], Y: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]],
  H: [[[0.08, 0], [0.08, 1]], [[0.92, 0], [0.92, 1]], [[0.08, 0.5], [0.92, 0.5]]], O: [[[0.3, 0], [0.7, 0], [0.98, 0.28], [0.98, 0.72], [0.7, 1], [0.3, 1], [0.02, 0.72], [0.02, 0.28], [0.3, 0]]], U: [[[0.08, 1], [0.08, 0.25], [0.3, 0], [0.7, 0], [0.92, 0.25], [0.92, 1]]],
  S: [[[0.93, 0.8], [0.7, 1], [0.3, 1], [0.08, 0.8], [0.2, 0.56], [0.8, 0.44], [0.93, 0.2], [0.7, 0], [0.3, 0], [0.07, 0.2]]], E: [[[0.9, 1], [0.12, 1], [0.12, 0], [0.9, 0]], [[0.12, 0.5], [0.8, 0.5]]],
};
const STORE: Pt[] = [[485.2, 64.2], [498, 72.5], [500.4, 69.1], [486.8, 61.2]], LINK: Pt[] = [[416.3, 79.5], [418.7, 81.5], [412, 92], [409.2, 90.2]];

let m: Sheets = sheets();

export function playhouse(city: City, height: Height): Landmark {
  take(city, ...PARTS);
  m = sheets();
  const floors: Floor[] = [], solids: Poly[] = [];
  solids.push([BODY], [ccw(BLOCK)], [ccw(SHOP)], [ccw(STORE)], [LINK], [[...FRONT].map((q, i): Pt => (i > 1 ? q : at(wall(FRONT[0], FRONT[1], 0), i ? 9.8 : -9.8, 0, -2.2).slice(0, 2) as Pt))]);
  body(); tower(); block1(); workshop(); front();
  square(height, floors, solids);
  return finish(m, [{ at: [420, 85], reach: 95 }, { at: [480, 115], reach: 85 }], { floors, solids });
}

/** Yellow brick with red bands: mostly red at the foot, thin lines higher up. */
function bands(f: Wall, z0: number, z1: number, holes: P2[][] = []) {
  const h = f.w / 2, cuts = [LOW, 6.3, 6.7, 7.5, 7.9, 8.7, 8.95, 9.8, 10.05, 11, 11.2, 12.4, 12.6, 14, 14.2, 16, 16.2, 40];
  for (let i = 1; i < cuts.length; i++) {
    const a = Math.max(z0, cuts[i - 1]), b = Math.min(z1, cuts[i]);
    if (b - a < 0.01) continue;
    // Holes that go through several bands are cut into pieces.
    const inside = holes.flatMap((r) => { const lo = Math.max(a, r[0][1]), hi = Math.min(b, r[2][1]); return hi - lo > 0.01 ? [[r[0][0], r[1][0], lo, hi]] : []; });
    let s = -h;
    const c = i % 2 ? col.red : col.yellow;
    for (const [l, r, lo, hi] of inside.sort((x, y) => x[0] - y[0])) {
      if (l > s) face(m.card, f, oblong(s, a, l, b), [], 0, c);
      if (lo > a + 0.001) face(m.card, f, oblong(l, a, r, lo), [], 0, c);
      if (hi < b - 0.001) face(m.card, f, oblong(l, hi, r, b), [], 0, c);
      s = r;
    }
    if (h > s) face(m.card, f, oblong(s, a, h, b), [], 0, c);
  }
  m.ink.line(at(f, -h, z0), at(f, -h, z1)); m.ink.line(at(f, h, z0), at(f, h, z1)); m.ink.line(at(f, -h, z1), at(f, h, z1));
}

/** The large low body: banded walls, a strip of blue glass under the eaves, and slopes of slate up to a flat roof. */
function body() {
  BODY.forEach((a, i) => {
    const f = wall(a, BODY[(i + 1) % BODY.length], 0), h = f.w / 2, glazed = i !== 3, holes: P2[][] = [];
    if (i === 3) { // the old front, to Playhouse Square: glass doors at its north end
      for (const s of [h - 11, h - 7.6, h - 4.2]) holes.push(deep(m, f, s, 8.9, 3, 3.1, { pane: col.dark, frame: col.blue }, 2, 1, 0.3));
      for (const s of parts(-h + 3, h - 16, 5)) holes.push(deep(m, f, s, 9.2, 2.2, 1.6, { pane: col.pane, frame: col.blue }, 2, 1, 0.2));
    }
    if (i === 5) holes.push(deep(m, f, 0, 5.6, 6.4, 3.4, { pane: col.dark, frame: col.gold }, 4, 2, 0.4)); // the doors to the gardens
    bands(f, LOW, glazed ? 10.6 : EAVES, holes);
    if (glazed) {
      const n = Math.round(f.w / 1.7), step = f.w / n;
      face(m.card, f, oblong(-h, 10.6, h, EAVES), [], -0.02, col.pane);
      for (let k = 0; k < n; k++) if (k % 3 === 0) block(m.card, f, oblong(-h + k * step, 10.6, -h + (k + 1) * step, EAVES), -0.02, 0.06, col.blue);
      grid(m, f, -h, 10.6, h, EAVES, n, 2, 0.065);
    }
  });
  const eaves = grow(BODY, 1.3), top = grow(BODY, -7);
  m.card.cap([eaves, BODY.map((_, i) => BODY[BODY.length - 1 - i])], EAVES - 0.05, col.white, true);
  skin(m.card, [{ pts: eaves, z: EAVES - 0.05 }, { pts: eaves, z: EAVES + 0.35 }, { pts: top, z: 17.5 }], (_, j) => [m.card, j ? col.slate : col.metal], m.ink, [0, 1, 2]);
  m.card.cap([top], 17.5, col.roof);
  eaves.forEach((e, i) => m.ink.line([...e, EAVES + 0.35], [...top[i], 17.5]));
  // Small dormers sit low on the slate, all the way round.
  eaves.forEach((a, i) => {
    const b = eaves[(i + 1) % eaves.length], c = top[i], d = top[(i + 1) % top.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor((l - 8) / 3.4);
    const q = (t: number, k: number, up: number) => [a[0] + (b[0] - a[0]) * t + (c[0] + (d[0] - c[0]) * t - a[0] - (b[0] - a[0]) * t) * k, a[1] + (b[1] - a[1]) * t + (c[1] + (d[1] - c[1]) * t - a[1] - (b[1] - a[1]) * t) * k, EAVES + 0.35 + (17.5 - EAVES - 0.35) * k + up];
    for (const t of parts(4 / l, 1 - 4 / l, n)) { const w = 0.75 / l, l0 = q(t - w, 0.13, 0.02), r0 = q(t + w, 0.13, 0.02), peak = q(t, 0.13, 0.85), back = q(t, 0.36, 0.02); m.card.tri(l0, r0, peak, col.pane); m.card.tri(r0, back, peak, col.metal); m.card.tri(back, l0, peak, col.metal); m.ink.line(l0, peak); m.ink.line(r0, peak); m.ink.line(peak, back); }
    for (let k = 1; k < 5; k++) m.fine.line(q(0, k / 5, 0.01), q(1, k / 5, 0.01));
  });
}

/** The fly tower: brick panels with a red lattice, and glass at the corners and in the middle. */
function tower() {
  const r = ccw([[435.9, 79.4], [438.3, 80.9], [450.6, 77.9], [453.1, 79.4], [454.3, 76.7], [466.1, 74], [467.3, 72.2], [465.3, 63], [463.5, 61.7], [451.4, 64.9], [449.4, 63.4], [447.7, 66.1], [435.4, 68.6], [433.8, 70.8]]), z0 = 16.6, z1 = 27.4;
  r.forEach((a, i) => {
    const f = wall(a, r[(i + 1) % r.length], 0), h = f.w / 2, brick = f.w > 4;
    face(m.card, f, oblong(-h, z0, h, z1), [], 0, brick ? col.yellow : col.pane);
    m.ink.line(at(f, -h, z0), at(f, -h, z1));
    if (!brick) { for (let z = z0 + 1.6; z < z1; z += 0.95) box(m.card, f, -h + 0.05, z - 0.05, h - 0.05, z + 0.05, 0, 0.05, col.red); return; }
    const strip = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / l) * 0.09, nz = ((q[0] - p[0]) / l) * 0.09; face(m.card, f, [[p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz], [p[0] + nx, p[1] + nz]], [], 0.02, col.red); };
    const n = Math.max(2, Math.round(f.w / 2)), w = f.w / n;
    // Two rows of diamonds along the top, and single red uprights that run down from them.
    for (let k = 0; k < n; k++) { const s = -h + k * w, mid = s + w / 2; strip([s, 26.9], [mid, 25.7]); strip([mid, 25.72], [s + w, 26.9]); strip([s, 24.5], [mid, 25.66]); strip([mid, 25.64], [s + w, 24.5]); }
    for (let k = 1; k < n; k++) box(m.card, f, -h + k * w - 0.07, z0, -h + k * w + 0.07, 24.35, 0, 0.03, col.red);
    for (let z = 18; z < 24.4; z += 0.8) line(m.fine, f, -h, z, h, z, 0.006);
  });
  const over = grow(r, 0.35), top = grow(r, -1.6);
  skin(m.card, [{ pts: r, z: z1 - 0.1 }, { pts: over, z: z1 }, { pts: over, z: z1 + 0.3 }, { pts: top, z: z1 + 1.1 }], col.metal, m.ink, [1, 2, 3]);
  m.card.cap([top], z1 + 1.1, col.roof);
}

/** The banded block at the south corner, with a glass lean-to along its top and a screen on the wall to the street. */
function block1() {
  const r = BLOCK;
  r.forEach((a, i) => {
    if (i === 2) return;
    const f = wall(a, r[(i + 1) % 4], 0), h = f.w / 2, holes: P2[][] = [];
    if (i === 0) {
      holes.push(deep(m, f, -4.6, 4.1, 2.2, 2.6, { pane: col.slate, frame: col.red }, 1, 1, 0.2));
      box(m.card, f, 0.4, 7, 6.2, 9.6, 0, 0.3, col.screen); outline(m.ink, f, oblong(0.4, 7, 6.2, 9.6), 0.305);
    }
    bands(f, LOW, 10.5, holes);
    run(m.card, f, -h, h, [[0, 10.4], [0.18, 10.5], [0.18, 10.8], [-0.3, 10.8]], col.stone, m.ink);
  });
  m.card.cap([r], 10.7, col.roof);
  const a: Pt = [422.4, 67.7], b: Pt = [430.4, 54.6], f = wall(a, b, 0), h = f.w / 2, prof: P2[] = [[0, 10.7], [0, 11.3], [-3.6, 12.7], [-3.6, 10.7]];
  run(m.card, f, -h, h, prof.slice(0, 3), col.metal, m.ink, false);
  for (const s of [-h, h]) { const q = prof.map(([d, z]) => at(f, s, z, d)); if (s < 0) { m.card.tri(q[0], q[1], q[2], col.metal); m.card.tri(q[0], q[2], q[3], col.metal); } else { m.card.tri(q[0], q[2], q[1], col.metal); m.card.tri(q[0], q[3], q[2], col.metal); } }
  for (let i = 1; i < 9; i++) { const s = -h + (2 * h * i) / 9; m.fine.line(at(f, s, 11.31, 0), at(f, s, 12.71, -3.6)); }
}

/** The workshops on the south, under hipped roofs. */
function workshop() {
  const r = ccw(SHOP);
  r.forEach((a, i) => { const f = wall(a, r[(i + 1) % r.length], 0), h = f.w / 2, z = 4.6; bands(f, LOW, 12.4, f.w > 20 ? [deep(m, f, h - 5, 4.2, 4.4, 4, { pane: col.blue, frame: col.stone }, 4, 1, 0.2), ...parts(-h + 3, h - 9, 4).map((s) => deep(m, f, s, z + 4.9, 2, 1.2, { pane: col.pane, frame: col.blue }, 2, 1, 0.2))] : []); });
  const e = grow(r, 0.5);
  m.card.cap([e, [...r].reverse()], 12.35, col.white, true);
  skin(m.card, [{ pts: e, z: 12.35 }, { pts: e, z: 12.7 }], col.metal, m.ink, [0, 1]);
  m.card.cap([e], 12.7, col.slate);
  // Three long roof lights.
  for (let k = 0; k < 3; k++) {
    const o: Pt = [476.4 + k * 10.6, 29.6 + k * 5.9], u: Pt = [-0.52, 0.855], v: Pt = [0.855, 0.52], q = (s: number, t: number): Pt => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t], b = [q(-0.5, 0), q(-0.5, 7.4), q(17, 7.4), q(17, 0)], t = [q(1.6, 3.2), q(1.6, 4.2), q(15, 4.2), q(15, 3.2)];
    skin(m.card, [{ pts: b, z: 12.6 }, { pts: b, z: 13 }, { pts: t, z: 14.6 }], (i, j) => [m.card, j && i !== 1 && i !== 3 ? col.slate : j ? col.pane : col.metal], m.ink, [1, 2]);
    m.card.cap([t], 14.6, col.metal);
    b.forEach((c, i) => m.ink.line([...c, 13], [...t[i], 14.6]));
  }
  const s = ccw(STORE);
  s.forEach((a, i) => bands(wall(a, s[(i + 1) % 4], 0), LOW, 10.4)); m.card.cap([s], 10.4, col.roof);
}

/** Nine fins of pale concrete, with glass and ceramic by turns between them. */
function front() {
  const [a, b, c, d] = FRONT, f = wall(a, b, 0), h = f.w / 2, step = f.w / 8, G = 4.1, FIRST = 8.6, TOP = 17.3, IN = -0.9;
  // The upper floors are a box over the pavement. The ground floor stands back under it.
  for (let i = 0; i < 8; i++) {
    const s0 = -h + i * step + 0.2, s1 = s0 + step - 0.4, mid = (s0 + s1) / 2;
    if (i % 2 === 0) {
      face(m.card, f, oblong(s0, FIRST, s1, 16.2), [], IN, col.pane);
      for (const [z0, z1, k] of [[FIRST, 9.2, col.gold], [12.4, 12.8, col.gold], [15, 16.2, col.stone]] as const) box(m.card, f, s0, z0, s1, z1, IN, IN + 0.12, k);
      line(m.fine, f, mid, 9.2, mid, 15, IN + 0.01);
      face(m.card, f, oblong(s0, 15.6, s1, 16.2), [], IN - 0.3, col.stone, true);
    } else panel(f, s0, s1, FIRST + 0.2, TOP - 0.1, IN + 0.25, PANELS[(i - 1) / 2], i);
  }
  const fin = (s: number, i: number) => {
    // A long fin that is cut at a slant at its foot, and a thinner leg on every second one.
    const w = 0.24, side: [d: number, z: number][] = [[IN - 0.4, FIRST - 0.3], [-0.1, FIRST - 0.3], [0.35, FIRST + 0.5], [0.35, 18.3], [IN - 0.4, 18.3]];
    run(m.card, f, s - w, s + w, side, col.fin, m.ink); run(m.card, f, s - w, s + w, [side[4], side[0]], col.fin, undefined, false);
    if (i % 2 === 0) { box(m.card, f, s - 0.2, LOW, s + 0.2, FIRST - 0.2, -0.55, -0.1, col.fin); for (const x of [-0.2, 0.2]) line(m.ink, f, s + x, LOW, s + x, FIRST - 0.3, -0.095); }
  };
  for (let i = 0; i <= 8; i++) fin(-h + 0.24 + (i * (f.w - 0.48)) / 8, i);
  // The letters stand on the fins.
  [..."PLAYHOUSE"].forEach((ch, i) => {
    const s = -h + 0.24 + (i * (f.w - 0.48)) / 8;
    box(m.card, f, s - 0.05, 18.25, s + 0.05, 18.6, 0.1, 0.2, col.letter);
    for (const stroke of LETTERS[ch]) for (let k = 1; k < stroke.length; k++) {
      const [q, r] = [stroke[k - 1], stroke[k]].map(([x, z]) => at(f, s + (x - 0.5) * 1.05, 18.7 + z * 1.35, 0.15));
      bar(m.card, q, r, 0.115, col.letter);
    }
  });
  m.card.cap([[at(f, -h, 0, IN), at(f, h, 0, IN), c, d].map((q) => q.slice(0, 2) as Pt)], 15.9, col.roof);
  // The sides and the back.
  const side = (p: Pt, q: Pt, glass: boolean) => {
    const g = wall(p, q, 0), e = g.w / 2;
    face(m.card, g, oblong(-e, FIRST - 0.3, e, 17), glass ? [deep(m, g, e > 3 ? -e + 2.6 : 0, 9, 2.6, 6.4, { pane: col.pane, frame: col.gold }, 1, 2, 0.3)] : [], 0, col.fin);
    face(m.card, g, oblong(-e, 15.8, e, 17), [], -0.35, col.fin, true);
    m.ink.line(at(g, -e, 17), at(g, e, 17)); m.ink.line(at(g, -e, FIRST - 0.3), at(g, e, FIRST - 0.3));
    for (const s of [-e, e]) m.ink.line(at(g, s, FIRST - 0.3), at(g, s, 17));
  };
  side(b, c, false); side(c, d, false); side(d, a, true);
  // The ground floor: glass in a brass frame, and the soffit over it.
  const deepness = 2.2, n0 = at(f, -h + 0.5, 0, -deepness).slice(0, 2) as Pt, n1 = at(f, h - 0.5, 0, -deepness).slice(0, 2) as Pt;
  m.card.cap([[a, b, c, d]], FIRST - 0.26, col.white, true);
  for (const [p, q, n] of [[n0, n1, 8], [n1, [415.4, 79.2], 2], [[407.9, 90.8], n0, 3]] as [Pt, Pt, number][]) {
    const g = wall(p, q, 0), e = g.w / 2;
    face(m.card, g, oblong(-e, LOW, e, FIRST - 0.26), [], 0, col.dark);
    for (let k = 0; k <= n; k++) { const s = -e + 0.06 + ((2 * e - 0.12) * k) / n; box(m.card, g, s - 0.06, G, s + 0.06, FIRST - 0.3, 0, 0.1, col.gold); }
    for (const z of [G + 0.05, 6.7]) box(m.card, g, -e, z, e, z + 0.12, 0, 0.09, col.gold);
    if (n === 8) { for (const k of [2, 3]) { const s = -e + (2 * e * (k + 0.5)) / n; box(m.card, g, s - 0.95, G, s + 0.95, 6.7, 0.02, 0.16, col.pane); line(m.ink, g, s, G, s, 6.7, 0.165); } }
  }
  // The link to the old building.
  const link = LINK;
  for (const i of [0, 2]) { const g = wall(link[i], link[i + 1], 0); face(m.card, g, oblong(-g.w / 2, LOW, g.w / 2, 14.5), [], 0, col.dark); }
  m.card.cap([link], 14.5, col.roof);
}

/** Ten rows of ceramic: in each, four tiles that stand on their points, with darker ones between. */
function panel(f: Frame, s0: number, s1: number, z0: number, z1: number, d: number, tints: Color[], seed: number) {
  const n = 4, w = (s1 - s0) / n, rows = tints.length, h = (z1 - z0) / rows, rnd = (i: number, j: number) => { const v = Math.sin(i * 12.99 + j * 78.23 + seed * 37.7) * 43758.5; return v - Math.floor(v); };
  box(m.card, f, s0, z0 - 0.35, s1, z0, d - 0.3, d + 0.2, col.gold);
  face(m.card, f, oblong(s0, z1 - 0.4, s1, z1 + 0.1), [], d - 0.5, col.stone, true);
  for (let j = 0; j < rows; j++) {
    const lo = z0 + j * h, hi = lo + h, base = tints[j], shade = base.clone().multiplyScalar(0.84);
    m.fine.line(at(f, s0, hi, d + 0.02), at(f, s1, hi, d + 0.02));
    face(m.card, f, oblong(s0, lo, s1, hi), [], d, shade);
    for (let i = 0; i < n; i++) {
      const a = s0 + i * w, b = a + w, mid = (a + b) / 2, actor = j < 5 && (i === 1 || i === 2) && !(j === 0 && i === 2) && !(j === 3 && i === 2), odd = j > 4 && rnd(i, j) < 0.17;
      const c = actor ? ACTOR : odd ? ODD[Math.floor(rnd(j, i) * ODD.length)] : base, out = at(f, mid, hi - h * 0.34, d + 0.2), p = [at(f, a + 0.02, hi - 0.03, d + 0.01), at(f, b - 0.02, hi - 0.03, d + 0.01), at(f, mid, lo + 0.03, d + 0.01)];
      m.card.tri(p[1], p[0], out, c.clone().multiplyScalar(1.08)); m.card.tri(p[0], p[2], out, c); m.card.tri(p[2], p[1], out, c.clone().multiplyScalar(0.9));
    }
  }
}

/** The gardens, the steps up to the square, the square itself and its fountain. */
function square(height: Height, floors: Floor[], solids: Poly[]) {
  const c = { tread: col.tread, side: col.side, rail: col.rail }, up = (a: Pt, b: Pt, w: number, n: number, rails = 2) => steps(m, height, floors, a, b, w, n, c, rails);
  // Along the front of the college, then between the gardens and the theatre. Each flight has the number of steps on the map.
  up([387.1, 121.9], [388.5, 121.8], 5, 2, 0); up([401.4, 120.9], [404.2, 120.6], 5, 4); up([416.7, 119.2], [421, 118.8], 5, 8); up([442.1, 123.8], [445.2, 123.9], 5, 6);
  // Up to the square there are three flights of 8, 3 and 6 steps. The ground of the lidar is older and has the whole rise in one bank, so here they are one.
  up([484.6, 117.6], [492.4, 116.8], 8.4, 17);
  up([397, 143.4], [401.4, 142.9], 4, 9); up([412.5, 141.6], [417, 141.1], 4, 10); up([427.8, 139.8], [429.6, 139.6], 4, 4); up([404.2, 100.6], [408.4, 103.2], 3, 6); up([418.8, 109.6], [422.6, 111.9], 3, 8);
  // Paving: the pavement before the new front, the path through the gardens, and the square.
  flags(m, ccw([[393.5, 92], [405.5, 71.5], [408.2, 72.6], [397.7, 90.4]]), height, col.york);
  const path = (a: Pt, b: Pt, w: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / l) * (w / 2), y = ((b[0] - a[0]) / l) * (w / 2); flags(m, [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], height, col.york); };
  path([388.6, 121.8], [401.3, 120.9], 5); path([404.3, 120.6], [416.6, 119.2], 5); path([445.3, 123.9], [452, 124.4], 5);
  flags(m, ccw([[455.7, 125], [456.6, 131.6], [484.4, 128], [484.4, 113.2], [480.4, 112], [474.6, 115.6], [452.6, 120.4]]), height, col.york);
  flags(m, ccw([[492.6, 112.6], [545.5, 106.4], [575.8, 102.4], [577.4, 113.6], [547.7, 116.6], [533.5, 117.6], [492.6, 119.8]]), height, col.york);
  path([577.2, 108], [624.4, 101.6], 9);
  // The fountain is a low basin with a few jets.
  const p: Pt = [482, 121.4], z = height(...p);
  turned(m.card, p, z, [[2.1, -0.6], [2.1, 0.45], [1.8, 0.45], [1.8, 0.3]], col.stone, 16, m.ink, [1, 2]); m.card.cap([Array.from({ length: 16 }, (_, i): Pt => [p[0] + 1.82 * Math.cos((i / 8) * Math.PI), p[1] + 1.82 * Math.sin((i / 8) * Math.PI)])], z + 0.32, col.water);
  for (let i = 0; i < 6; i++) { const t = (i / 6) * 2 * Math.PI; turned(m.card, [p[0] + Math.cos(t), p[1] + Math.sin(t)], z, [[0.05, 0.3], [0.09, 0.9], [0.01, 1.05]], col.pane, 5); }
  solids.push([Array.from({ length: 8 }, (_, i): Pt => [p[0] + 2.1 * Math.cos((i / 4) * Math.PI), p[1] + 2.1 * Math.sin((i / 4) * Math.PI)])]);
  // Benches where the map has them.
  for (const [x, y] of [[470, 124.4], [465, 125], [460, 125.6]]) { const g = wall([x - 0.9, y + 0.1], [x + 0.9, y - 0.1], height(x, y)); box(m.card, g, -0.9, 0.35, 0.9, 0.48, -0.25, 0.25, col.timber); for (const s of [-0.7, 0.7]) box(m.card, g, s - 0.06, -0.1, s + 0.06, 0.35, -0.2, 0.2, col.dark); outline(m.ink, g, oblong(-0.9, 0.35, 0.9, 0.48), 0.255); }
  // Beds between the paths, held by low walls.
  for (const r of [[[391, 106], [403.4, 110.4], [416, 116.2], [402, 118], [390, 119]], [[423.6, 121.8], [440.4, 126.6], [436.6, 136.6], [420, 138]], [[391.5, 125], [400, 123.8], [414.5, 122.2], [417.4, 137.8], [403.5, 139.6], [393, 140.6]]] as Pt[][]) {
    const q = ccw(r);
    q.forEach((a, i) => kerb(m, height, [a, q[(i + 1) % q.length]], 0.35, 0.4, col.stone));
    flags(m, grow(q, -0.25), height, col.bed, 1000, 0.22);
    for (let i = 0; i < 20; i++) { const t = (k: number) => { const v = Math.sin(i * 12.99 + k * 78.23 + q[0][0]) * 43758.5; return v - Math.floor(v); }, a = q[i % q.length], b = q[(i + 1) % q.length], o: Pt = [q.reduce((s, x) => s + x[0], 0) / q.length, q.reduce((s, x) => s + x[1], 0) / q.length], k = 0.2 + 0.65 * Math.sqrt(t(1)), e = t(2), at0: Pt = [o[0] + (a[0] + (b[0] - a[0]) * e - o[0]) * k, o[1] + (a[1] + (b[1] - a[1]) * e - o[1]) * k]; turned(m.card, at0, height(...at0), [[0.5 + t(3) * 0.3, 0.1], [0.6 + t(3) * 0.3, 0.5], [0.15, 0.95]], i % 4 ? col.leaf : col.timber, 5); }
    solids.push([q]);
  }
}
