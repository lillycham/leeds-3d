// Central Arcade: a plain stone block of 1960, opened up and roofed in glass in 2012 by Archial. It is not a Victorian arcade.
// The line, the level floor and the size come from the map and the lidar.
// From the window maker's page: the steel windows on the upper floors, their white frames and black panels.
// From photographs: both street fronts and their spaced-out letters, the two levels of shops, the glass balustrades,
// square piers on the north side and round columns on the south, the glass roof on glass fins, the box signs, the strips of light in the floor.
// Guessed: the number of bays, every height, and how far the roofed-over ends run in.
// The gap on the map is narrower than the real arcade, so the upper walkways are only shallow recesses.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { on, Signs } from "./signs.ts";
import { at, Axis, beam, block, disc, drum, face, type Frame, oblong, outline, type P2, run, sides, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };

const col = {
  stone: new Color("#e6dcc6"), beige: new Color("#d9cdb6"), white: new Color("#f3efe4"), dark: new Color("#5b5856"), pane: new Color("#93a19f"), deep: new Color("#6f7c7c"), steel: new Color("#c9c8c1"), brown: new Color("#8d7a6c"),
  teal: new Color("#b5cbc6"), floor: new Color("#b3b0a9"), light: new Color("#f0cd9e"), lime: new Color("#cdd287"), letter: new Color("#6a5f54"), black: new Color("#625f5e"), glass: new Color("#ffffff"),
};

const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), glass: new Sheet() };
let signs: Signs;

/** The ceiling over each way in, the upper floor, the head of its openings, the wall top and the glass. */
const CEIL = 3.15, UP = 3.95, HEAD = 6.25, TOP = 8.2, ROOF = 8.0;
/** How far the upper walls stand out over the shops, and how far the roofed-over ends run in from Briggate and Central Road. */
const OUT = 0.36, WEST = 10, EAST = 8;

const part = (f: Frame, a: number, b: number): Wall => ({ ...f, o: at(f, (a + b) / 2, 0).slice(0, 2) as Pt, w: b - a });

/** Glass a little way into a wall, with bars. */
function pane(f: Frame, hole: P2[], c: Color, xs: number[] = [], bar = col.white, fill = col.pane, deep = 0.12) {
  sides(m.card, f, hole, -deep, 0, c, true);
  face(m.card, f, hole, [], -deep, fill);
  outline(m.ink, f, hole, 0.006);
  for (const x of xs) face(m.card, f, oblong(x - 0.035, hole[0][1], x + 0.035, hole[2][1]), [], -deep + 0.02, bar);
}

export function central(city: City, height: Height, roman: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  signs = new Signs(city, roman);
  const x = new Axis([-68.41, -104.53], [-12.13, -110.45], 4), z = height(...x.p(x.length / 2, 0)), end = x.length - EAST, bays = 8, w = (end - WEST) / bays;
  const a = briggate(x, z, roman), b = road(x, z, roman);

  for (let i = 0; i < bays; i++) bay(x, WEST + i * w, WEST + (i + 1) * w, i, z);
  inner(x, WEST, z, false); inner(x, end, z, true);
  passage(x, a, WEST, z); passage(x, b, end, z);
  floor(x, a, b, height);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), signs.mesh(), new LineSegments(m.ink.edges(), ink), detail);
  const spots = [0, 0.5, 1].map((t) => { const p = x.p(t * x.length, 0); return new Vector3(p[0], z + 6, -p[1]); });
  return {
    group, solids: [], floors: [], signs: signs.all,
    update(camera: PerspectiveCamera) {
      const reach = 50 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

// --- Inside --------------------------------------------------------------------

function bay(x: Axis, a: number, b: number, i: number, z: number) {
  const H = x.h;
  for (const left of [true, false]) {
    const f = x.side(a, b, left, z), w = f.w / 2, u: Wall = { ...f, o: at(f, 0, 0, OUT).slice(0, 2) as Pt };
    shop(f, i + (left ? 0 : 1), CEIL + 0.02);
    signs.add({ f, room: f.w - 0.8, size: 0.36, z: 3.275, d: OUT + 0.032, color: col.letter });
    // The stone band, and the white edge of the upper floor.
    run(m.card, f, -w, w, [[0, 3.05], [OUT + 0.02, 3.05], [OUT + 0.02, 3.5], [OUT, 3.5]], col.beige, m.ink);
    run(m.card, u, -w, w, [[0, 3.5], [0, UP], [-0.5, UP]], col.white, m.ink);
    for (const e of [-w, w]) block(m.card, f, oblong(Math.min(e, e * 0.93), -0.8, Math.max(e, e * 0.93), 3.05), 0, 0.3, col.beige);
    // Upper level, set back: shop glass, a strip of light, and a wall over it up to the roof.
    face(m.card, f, oblong(-w, UP, w, HEAD), [], -0.12, col.deep);
    for (const s of [-w * 0.5, 0, w * 0.5]) face(m.card, f, oblong(s - 0.03, UP, s + 0.03, HEAD), [], -0.1, col.dark);
    run(m.card, u, -w, w, [[-0.5, HEAD], [0, HEAD], [0, TOP], [-0.6, TOP], [-0.6, 4.2]], col.white, m.ink);
    face(m.card, f, oblong(-w * 0.8, HEAD - 0.3, w * 0.8, HEAD - 0.22), [], -0.09, col.light);
    if (left) for (const e of [-1, 1]) block(m.card, u, oblong(Math.min(e * w, e * (w - 0.3)), UP, Math.max(e * w, e * (w - 0.3)), HEAD), -0.47, 0, col.white); // square piers
    else drum(m.card, at(f, -w + 0.4, 0, 0.1).slice(0, 2) as Pt, z + UP, z + HEAD, 0.15, 0.15, col.steel, 12); // round columns
    const q = left ? w - 0.34 : w - 0.03;
    rail(u, -q, q);
  }
  // Box signs on both levels, with a ring for the number.
  for (const q of [-1, 1]) for (const [y, o] of [[2.75, H - OUT - 0.3], [5.85, H - OUT - 0.24]]) for (const back of [false, true]) {
    const f = x.slice(a + 0.12, z, back), c = q * o, plain = (i + (q > 0 ? 1 : 0) + (y > 3 ? 1 : 0)) % 3 === 0;
    if (!back) block(m.card, f, oblong(c - 0.19, y, c + 0.19, y + 0.38), -0.06, 0.06, plain ? col.teal : col.dark, true);
    outline(m.ink, f, oblong(c - 0.19, y, c + 0.19, y + 0.38), 0.065);
    if (!plain) face(m.card, f, disc(c, y + 0.19, 0.13, 18), [disc(c, y + 0.19, 0.105, 18)], 0.066, col.lime);
  }
  // Flat glass, held up by glass fins that cross from wall to wall.
  const R = H - OUT, g = (s: number, o: number, y = ROOF) => [...x.p(s, o), z + y];
  m.glass.tri(g(a, -R), g(b, -R), g(b, R), col.glass); m.glass.tri(g(a, -R), g(b, R), g(a, R), col.glass);
  m.ink.line(g(a, 0), g(b, 0));
  for (let k = 0; k < 4; k++) {
    const s = a + ((k + 0.5) * (b - a)) / 4;
    m.glass.tri(g(s, -R, ROOF - 0.32), g(s, R, ROOF - 0.32), g(s, R), col.glass); m.glass.tri(g(s, -R, ROOF - 0.32), g(s, R), g(s, -R), col.glass);
    m.ink.line(g(s, -R, ROOF - 0.32), g(s, R, ROOF - 0.32)); m.ink.line(g(s, -R), g(s, R));
    for (const o of [-R * 0.85, -0.2, 0.2, R * 0.85]) beam(m.card, g(s, o, ROOF - 0.4), g(s, o, ROOF - 0.02), 0.018, col.steel);
  }
}

/** A shopfront: tall glass in dark frames, with a dark head. */
function shop(f: Wall, i: number, top: number) {
  const r = f.w / 2 - 0.2, n = Math.max(2, Math.round((2 * r) / 1.45)), holes = Array.from({ length: n }, (_, k) => oblong(-r + (k * 2 * r) / n + 0.05, i % 3 === k ? -0.5 : 0.28, -r + ((k + 1) * 2 * r) / n - 0.05, 2.55));
  face(m.card, f, oblong(-f.w / 2, -0.8, f.w / 2, top), holes, 0, col.dark);
  holes.forEach((h, k) => { pane(f, h, col.dark); if (i % 3 === k) { const s = h[1][0] - 0.16; beam(m.card, at(f, s, 0.7, 0.03), at(f, s, 1.9, 0.03), 0.02, col.steel); } });
}

/** A glass balustrade with a steel rail. */
function rail(f: Frame, a: number, b: number, d = -0.03) {
  const n = Math.max(2, Math.round((b - a) / 1.3)), p = (s: number, y: number) => at(f, s, y, d);
  m.glass.tri(p(a, UP), p(b, UP), p(b, UP + 1), col.glass); m.glass.tri(p(a, UP), p(b, UP + 1), p(a, UP + 1), col.glass);
  for (let k = 0; k <= n; k++) m.fine.line(p(a + ((b - a) * k) / n, UP), p(a + ((b - a) * k) / n, UP + 1));
  beam(m.card, p(a, UP + 1), p(b, UP + 1), 0.03, col.steel);
}

/** The wall over each way in, seen from inside. The upper walkway crosses here. */
function inner(x: Axis, s: number, z: number, east: boolean) {
  const f = x.slice(s, z, east), H = x.h, hole = oblong(-1.3, UP + 0.05, 1.3, HEAD);
  face(m.card, f, oblong(-H, CEIL, H, TOP), [hole], 0, col.white);
  pane(f, hole, col.white, [-0.45, 0.45], col.dark, col.deep);
  face(m.card, f, oblong(-1.3, HEAD - 0.42, 1.3, HEAD - 0.04), [], -0.09, col.dark);
  for (let k = 0; k < 14; k++) m.fine.line(at(f, -1.3 + k * 0.2, 7.2, 0.006), at(f, -1.3 + k * 0.2, 7.6, 0.006));
  outline(m.ink, f, oblong(-1.4, 7.2, 1.4, 7.6), 0.006);
  run(m.card, f, -H, H, [[0, 3.5], [1.1, 3.5], [1.1, UP - 0.01], [0, UP - 0.01]], col.white, m.ink);
  rail(f, -H + OUT, H - OUT, 1.07);
}

type Front = { f: Wall };

/** The covered way in from the street: glass on both sides, and strips of light in the ceiling. */
function passage(x: Axis, { f }: Front, s: number, z: number) {
  const H = x.h, ends = [H, -H].map((o) => x.meet(f, o)[0]), n = 3;
  for (const [k, left] of [[0, true], [1, false]] as const) for (let i = 0; i < n; i++) {
    const p = ends[k] + ((s - ends[k]) * i) / n, q = ends[k] + ((s - ends[k]) * (i + 1)) / n, g = x.side(Math.min(p, q), Math.max(p, q), left, z), r = g.w / 2, hole = oblong(-r + 0.06, 0.2, r - 0.06, 2.95);
    face(m.card, g, oblong(-r, -0.8, r, CEIL + 0.05), [hole], 0, col.beige);
    pane(g, hole, col.beige, [0], col.dark);
    signs.add({ f: g, room: g.w - 0.5, size: 0.34, z: 2.55, d: -0.07, color: col.white, board: { h: 0.5, color: col.dark } });
  }
  m.card.cap([[x.p(ends[0], H), x.p(ends[1], -H), x.p(s, -H), x.p(s, H)]], z + CEIL, col.white, true);
  for (let k = 0; k < 9; k++) {
    const e = ends[0] + ((s - ends[0]) * (k + 0.8)) / 9.6, o = [-0.7, 0.4, -0.1][k % 3], l = 0.55, t = 0.035;
    m.card.cap([[x.p(e - t, o + l), x.p(e - t, o - l), x.p(e + t, o - l), x.p(e + t, o + l)]], z + CEIL - 0.015, col.light, true);
  }
}

/** Dark flags in courses, with short strips of light. */
function floor(x: Axis, a: Front, b: Front, ground: Height) {
  const H = x.h - 0.02, n = Math.round(x.length / 1.4), from = (o: number) => x.meet(a.f, o)[0] - 0.02, to = (o: number) => x.meet(b.f, o)[0] + 0.02;
  const p = (s: number, o: number, up = 0.12) => { const e = x.p(Math.max(from(o), Math.min(to(o), s)), o); return [...e, ground(...e) + up]; };
  for (let k = 0; k < n; k++) {
    const s = -0.6 + ((x.length + 1.2) * k) / n, t = -0.6 + ((x.length + 1.2) * (k + 1)) / n, mid = (s + t) / 2;
    m.card.tri(p(s, -H), p(t, -H), p(t, H), col.floor); m.card.tri(p(s, -H), p(t, H), p(s, H), col.floor);
    for (const e of [s, mid]) m.fine.line(p(e, -H, 0.135), p(e, H, 0.135));
    for (let j = 0; j < 4; j++) { const o = -H + ((j + (k % 2 ? 0.3 : 0.75)) * 2 * H) / 4; m.fine.line(p(s, o, 0.135), p(mid, o, 0.135)); m.fine.line(p(mid, o - 0.2, 0.135), p(t, o - 0.2, 0.135)); }
    if (k % 2 || k < 2 || k > n - 3) continue;
    const o = [0, -0.8, 0.7][(k / 2) % 3], l = k % 3 ? 0.5 : 0.8, q = (e: number, y: number) => p(mid + e, o + y, 0.145);
    m.card.tri(q(-0.03, -l), q(0.03, -l), q(0.03, l), col.light); m.card.tri(q(-0.03, -l), q(0.03, l), q(-0.03, l), col.light);
  }
  for (const [s, q] of [[-9, 1], [999, -1]]) { const l = p(s, q * H), r = p(s, -q * H), dn = (e: number[]) => [e[0], e[1], e[2] - 0.6]; m.card.tri(dn(l), dn(r), r, col.floor); m.card.tri(dn(l), r, l, col.floor); }
}

// --- The two fronts ----------------------------------------------------------------

/** Big shop glass between dark frames. */
function street(f: Wall, top: number, frame: Color, n: number) {
  const w = f.w / 2, holes = Array.from({ length: n }, (_, k) => oblong(-w + 0.22 + (k * (f.w - 0.44)) / n + 0.04, 0.35, -w + 0.22 + ((k + 1) * (f.w - 0.44)) / n - 0.04, 2.8));
  face(m.card, f, oblong(-w, -1.4, w, top), holes, 0, frame);
  for (const h of holes) pane(f, h, frame);
  outline(m.ink, f, oblong(-w + 0.25, 2.92, w - 0.25, 3.32), 0.006); // a board for the name
  signs.add({ f, room: f.w - 0.8, size: 0.38, z: 3.12, d: 0.014, color: on(frame) });
}

/** Closes the ends of a front that stands out from the building, and the back of its top, which shows over a lower roof. */
function ends(f: Frame, a: number, b: number, z0: number, z1: number, c: Color) {
  for (const [s, t] of [[a, a + 0.14], [b - 0.14, b]]) block(m.card, f, oblong(s, z0, t, z1), -0.5, 0.012, c);
  if (z1 > 10) face(m.card, f, oblong(a, z1 - 3, b, z1), [], -0.5, c, true);
}

/** Briggate: a dark tiled front on the left, then a long stone wall with a grid of steel windows. */
function briggate(x: Axis, z: number, font: Font): Front {
  const g = wall([-67.91, -97], [-69.37, -122.85], z), f: Wall = { ...g, o: at(g, 0, 0, 0.35).slice(0, 2) as Pt }, W = f.w / 2, J = -W + 5.53, [n0, n1] = [x.h, -x.h].map((o) => x.meet(f, o)[1]), top = 15.1;
  // The tiled front: a white frame round the shop, and two pairs of windows.
  street(part(f, -W, J), 3.75, col.white, 2);
  const mid = (J - W) / 2, small = [4.8, 7.9].flatMap((y) => [-1.15, 1.15].map((s) => oblong(mid + s - 0.5, y, mid + s + 0.5, y + 1.9)));
  face(m.card, f, oblong(-W, 3.75, J, 11), small, 0, col.black);
  for (const h of small) pane(f, h, col.steel);
  for (const y of [4.8, 7.9]) { outline(m.ink, f, oblong(mid - 1.75, y - 0.1, mid + 1.75, y + 2), 0.01); outline(m.ink, f, oblong(mid - 0.6, y, mid + 0.6, y + 1.9), 0.01); }
  for (let y = 4.1; y < 11; y += 0.45) if (![4.8, 7.9].some((e) => y > e - 0.2 && y < e + 2.1)) m.fine.line(at(f, -W, y, 0.006), at(f, J, y, 0.006));
  ends(f, -W, J, -1.4, 3.75, col.white); ends(f, -W, J, 3.75, 11, col.black);
  run(m.card, f, -W - 0.02, J - 0.01, [[0.02, 11], [0.06, 11.02], [0.06, 11.14], [-0.52, 11.14], [-0.52, 11]], col.steel, m.ink);

  // The stone front.
  for (const [a, b, n] of [[n1, n1 + 5.2, 3], [n1 + 5.2, W, 5]]) street(part(f, a, b), 3.6, col.dark, n);
  face(m.card, f, oblong(J, -1.4, n0, 3.6), [], 0, col.teal);
  block(m.card, f, oblong(n0, CEIL - 0.03, n1, 3.62), -0.2, 0.02, col.white, true);
  block(m.card, f, oblong(n1, -1.4, n1 + 0.45, 3.3), 0, 0.05, col.teal);
  block(m.card, f, oblong(J + 0.01, 3.6, W - 0.01, 3.85), -0.49, 0.5, col.steel, true);
  outline(m.ink, f, oblong(J, 3.6, W, 3.85), 0.505);
  words(m.card, f, font, "CENTRAL   ARCADE", 0.42, n0 + 5.2, 4.12, 0.03, col.letter, 7);
  const L = J + 6.6, b = (W - 0.6 - L) / 6, grid: P2[][] = [], hole = (k: number, z0: number, z1: number) => { const h = oblong(L + k * b + 0.07, z0, L + (k + 1) * b - 0.07, z1); grid.push(h); return h; };
  for (let k = 0; k < 6; k++) {
    const s = L + k * b, bars = [s + b * 0.62, s + b * 0.76];
    pane(f, hole(k, 4.85, 5.75), col.white, [], col.white, col.black, 0.05);
    pane(f, hole(k, 5.85, 7.5), col.white, bars);
    pane(f, hole(k, 7.9, 8.8), col.white, [], col.white, col.brown, 0.05);
    pane(f, hole(k, 8.9, 10.5), col.white, bars);
    pane(f, hole(k, 10.85, 11.1), col.white, [s + b * 0.62]);
    pane(f, hole(k, 12.85, 13.5), col.white, [s + b * 0.5]);
  }
  face(m.card, f, oblong(J, 3.85, W, top), grid, 0, col.stone);
  for (const y of [6.8, 9.6, 12.2]) m.fine.line(at(f, J, y, 0.006), at(f, L - 0.1, y, 0.006)); // joints in the stone
  for (const s of [J + 2.2, J + 4.4]) m.fine.line(at(f, s, 4.8, 0.006), at(f, s, top, 0.006));
  ends(f, J, W, -1.4, top, col.stone);
  run(m.card, f, J - 0.02, W + 0.02, [[0, top], [0.05, top], [0.05, top + 0.12], [-0.52, top + 0.12], [-0.52, top]], col.steel, m.ink);
  // The floors over the way in.
  const back = x.slice(WEST - 0.2, z);
  block(m.card, back, oblong(-1.99, CEIL + 0.1, 1.99, 12.2), -(WEST - 0.4), 0, col.stone, true);
  block(m.card, x.slice(3.2, z), oblong(-1.98, 12.1, 1.98, top), -3.3, 0, col.stone, true);
  return { f };
}

/** Central Road: the way in on the left under a dark window, a tall fin, and strips of steel windows. */
function road(x: Axis, z: number, font: Font): Front {
  const g = wall([-12.64, -113.12], [-11.13, -104.45], z), f: Wall = { ...g, o: at(g, 0, 0, 0.35).slice(0, 2) as Pt }, W = f.w / 2, [n0, n1] = [-x.h, x.h].map((o) => x.meet(f, o)[1]), top = 13.4;
  face(m.card, f, oblong(-W, -1.4, n0, 3.6), [], 0, col.beige);
  street(part(f, n1, W), 3.6, col.dark, 3);
  block(m.card, f, oblong(n0, CEIL - 0.03, n1, 3.62), -0.2, 0.02, col.white, true);
  block(m.card, f, oblong(n1, -1.4, n1 + 0.4, 3.3), 0, 0.05, col.teal);
  block(m.card, f, oblong(-W + 0.01, 3.6, W - 0.01, 3.95), -0.49, 0.14, col.steel, true);
  outline(m.ink, f, oblong(-W, 3.6, W, 3.95), 0.145);
  words(m.card, f, font, "CENTRAL  ARCADE", 0.4, 0.55, 4.22, 0.03, col.letter, 5.5);
  const big = oblong(-W + 0.3, 5.0, n1 + 0.1, 8.0), l = n1 + 0.7, r = W - 0.3, strips = [[6.7, 8.0], [8.55, 8.75], [10.0, 11.2], [11.7, 11.85]].map(([a, b]) => oblong(l, a, r, b));
  face(m.card, f, oblong(-W, 3.95, W, top), [big, ...strips], 0, col.stone);
  pane(f, big, col.dark, [0.27, 0.51, 0.75].map((t) => big[0][0] + t * (big[1][0] - big[0][0])), col.dark);
  outline(m.ink, f, oblong(big[0][0] - 0.08, 4.92, big[1][0] + 0.08, 8.08), 0.006);
  for (const h of strips) pane(f, h, col.white, [0.25, 0.5, 0.75].map((t) => l + t * (r - l)));
  const s = big[0][0] + 0.9; // the fin
  block(m.card, f, oblong(s, 4.35, s + 0.16, 12.3), 0.02, 0.3, col.steel, true);
  outline(m.ink, f, oblong(s, 4.35, s + 0.16, 12.3), 0.305);
  ends(f, -W, W, -1.4, top, col.stone);
  run(m.card, f, -W - 0.02, W + 0.02, [[0, top], [0.05, top], [0.05, top + 0.12], [-0.52, top + 0.12], [-0.52, top]], col.steel, m.ink);
  const back = x.slice(x.length - EAST + 0.2, z, true);
  block(m.card, back, oblong(-1.99, CEIL + 0.1, 1.99, 11.2), -(EAST - 0.4), 0, col.stone, true);
  block(m.card, x.slice(x.length - 3.2, z, true), oblong(-1.98, 11.1, 1.98, top), -3.3, 0, col.stone, true);
  return { f };
}
