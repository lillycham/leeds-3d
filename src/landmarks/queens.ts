// Queen's Arcade, by Edward Clark of London, 1888-89: shops below, a second street of shops on a balcony above.
// The line, the slope and the size come from the map and the lidar.
// From the listing text: the 2:2:3:2:2 bays and mansard to Lands Lane, the two older houses on Briggate with the bracket clock,
// the balcony that steps down the hill with its S-shaped iron panels, the white glazed brick, the corbels, the spiral stair.
// From photographs: the green paint (blue in 2019, green by 2022), the trusses with a small bracket between each pair,
// the lanterns, the tiled floor, the round-cornered shop windows, the signs on scrolls, the letters.
// Guessed: the number of bays inside, every height, which shop has which colour, and the back walls.
// The gap on the map is narrower than the real arcade, so the balconies are shallow.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { on, Signs } from "./signs.ts";
import { at, Axis, beam, block, clockHands, disc, drum, face, type Frame, oblong, outline, type P2, run, sides, turned, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };

const col = {
  white: new Color("#f4efe2"), trim: new Color("#e6dfcd"), sage: new Color("#a4bb9a"), deep: new Color("#5f7d6a"), pane: new Color("#9aa7a4"), sash: new Color("#fbf8ee"), gold: new Color("#cda85c"),
  slate: new Color("#a3a6a3"), brick: new Color("#cf9f8b"), black: new Color("#565250"), tile: new Color("#f0ebde"), band: new Color("#c3c0b6"), red: new Color("#a87767"), glow: new Color("#eef0d8"), stone: new Color("#dcdacf"),
  shops: ["#efe5cc", "#77736d", "#d3a0a6", "#c4c5bb", "#8794a3", "#b0ae92"].map((c) => new Color(c)), glass: new Color("#ffffff"),
};

const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), glass: new Sheet() };
let ground: Height = () => 0;
let signs: Signs;

/** The balcony floor, the wall top, the ridge, and the ceiling over each way in. */
const G = 3.78, EAVE = 8.05, RIDGE = 9.4, CEIL = 3.72;
/** How far the roofed-over ends run in from Lands Lane and Briggate. */
const WEST = 5, EAST = 8;

/** An oblong with round corners. */
function soft(s0: number, z0: number, s1: number, z1: number, r: number): P2[] {
  return ([[s1 - r, z0 + r, -1], [s1 - r, z1 - r, 0], [s0 + r, z1 - r, 1], [s0 + r, z0 + r, 2]] as const).flatMap(([s, z, q]) => [0, 1, 2, 3].map((k): P2 => { const a = ((q + k / 3) * Math.PI) / 2; return [s + r * Math.cos(a), z + r * Math.sin(a)]; }));
}
/** Mirrors a shape, keeping it anticlockwise. */
const flip = (r: P2[]) => r.map(([s, z]): P2 => [-s, z]).reverse();
const part = (f: Frame, a: number, b: number): Wall => ({ ...f, o: at(f, (a + b) / 2, 0).slice(0, 2) as Pt, w: b - a });

/** Glass or a dark door, a little way into a wall. */
function pane(f: Frame, hole: P2[], c: Color, xs: number[] = [], zs: number[] = [], bar = col.sash, fill = col.pane) {
  sides(m.card, f, hole, -0.12, 0, c, true);
  face(m.card, f, hole, [], -0.12, fill);
  outline(m.ink, f, hole, 0.006);
  const s = hole.map((p) => p[0]), z = hole.map((p) => p[1]), T = 0.03;
  for (const x of xs) face(m.card, f, oblong(x - T, Math.min(...z), x + T, Math.max(...z) - 0.02), [], -0.1, bar);
  for (const y of zs) face(m.card, f, oblong(Math.min(...s), y - T, Math.max(...s), y + T), [], -0.095, bar);
}

export function queens(city: City, height: Height, roman: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  ground = height; signs = new Signs(city, roman);
  const x = new Axis([-140.54, 119.02], [-66.86, 100.25], 4.5), end = x.length - EAST, bays = 14, w = (end - WEST) / bays;
  const level = Array.from({ length: bays }, (_, i) => ground(...x.p(WEST + (i + 0.5) * w, 0)));
  const lands = lane(x, roman), brig = briggate(x, roman);

  level.forEach((z, i) => bay(x, WEST + i * w, WEST + (i + 1) * w, i, z, roman));
  for (let i = 0; i <= bays; i++) joint(x, WEST + i * w, level[Math.max(0, i - 1)], level[Math.min(bays - 1, i)]);
  inner(x, WEST, level[0], lands.z, false);
  inner(x, end, level[bays - 1], brig.z, true);
  passage(x, lands, WEST, 2, 40); passage(x, brig, end, 3, 50);
  floor(x, lands, brig, [WEST, ...level.map((_, i) => WEST + (i + 1) * w)]);
  stair(x.p(end - 1.6, x.h - 0.36), level[bays - 1] + G + 0.17);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), signs.mesh(), new LineSegments(m.ink.edges(), ink), detail, ...brig.hands.map((h) => h.group));
  const spots = [0, 0.33, 0.66, 1].map((t) => { const p = x.p(t * x.length, 0); return new Vector3(p[0], height(...p) + 6, -p[1]); });
  return {
    group, solids: [], floors: [], signs: signs.all,
    update(camera: PerspectiveCamera, now: Date) {
      const reach = 50 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
      for (const h of brig.hands) h.set(now);
    },
  };
}

// --- Inside --------------------------------------------------------------------

function bay(x: Axis, a: number, b: number, i: number, z: number, font: Font) {
  const mid = (a + b) / 2, H = x.h;
  for (const left of [true, false]) {
    const f = x.side(a, b, left, z), k = i * 2 + (left ? 0 : 1);
    shop(f, k, G, undefined, true);
    upper(f, k);
    gallery(f, f.w / 2);
  }
  // Glass on two slopes, with a ridge, purlins and many thin bars.
  const g = (s: number, o: number) => [...x.p(s, o), z + EAVE + 0.02 + (RIDGE - EAVE) * (1 - Math.abs(o) / H)];
  for (const sg of [-1, 1]) {
    m.glass.tri(g(a, sg * H), g(b, sg * H), g(b, 0), col.glass); m.glass.tri(g(a, sg * H), g(b, 0), g(a, 0), col.glass);
    for (const t of [0.33, 0.66]) beam(m.card, g(a, sg * H * t), g(b, sg * H * t), 0.025, col.trim);
    for (let k = 1; k < 9; k++) m.fine.line(g(a + ((b - a) * k) / 9, sg * H), g(a + ((b - a) * k) / 9, 0));
  }
  beam(m.card, g(a, 0), g(b, 0), 0.045, col.trim);
  // Between the trusses: only a small bracket at each side.
  const foot: P2[] = [[H, 7.5], [H, EAVE - 0.02], [H - 0.8, EAVE + 0.5], [H - 0.74, EAVE + 0.38], [H - 0.42, EAVE + 0.06], [H - 0.2, 7.78], [H - 0.08, 7.5]];
  for (const q of [1, -1]) pierced(x.slice(mid, z), q > 0 ? foot : flip(foot), [[H - 0.13, 7.92, 0.08], [H - 0.34, 8.14, 0.065]].map(([o, y, r]) => disc(q * o, y, r, 10)), 0.03);

  if (i % 2 === 0) { // a six-sided lantern on a long rod
    const p = x.p(mid, 0);
    m.ink.line([...p, z + 7.0], [...p, z + RIDGE]);
    turned(m.card, p, z + 6.05, [[0.02, 0], [0.12, 0.02], [0.3, 0.55]], col.glow, 6, m.ink, [1, 2], true);
    turned(m.card, p, z + 6.6, [[0.02, -0.02], [0.33, 0], [0.13, 0.22], [0.1, 0.36], [0.02, 0.44]], col.deep, 6, m.ink, [1, 2], true);
  }
  // Signs hang from scrolls at the start of each bay, over the brackets.
  for (const [q, back] of [[1, false], [-1, false], [1, true], [-1, true]] as const) {
    const f = x.slice(a, z, back), c = q * (H - 1.14), own = (i + (q === (back ? -1 : 1) ? 0 : 1)) % 3 === 0, plate = oblong(c - 0.21, 3.18, c + 0.21, 3.62), c4 = own ? col.deep : col.shops[(i * 2 + q + 6) % 6];
    if (!back) block(m.card, f, plate, -0.025, 0.025, c4, true);
    outline(m.ink, f, oblong(c - 0.18, 3.21, c + 0.18, 3.59), 0.03);
    if (own) words(m.card, f, font, "QA", 0.2, c, 3.32, 0.032, col.sash);
    if (back) continue;
    m.ink.line(at(f, q * (H - 0.8), 3.72), at(f, q * (H - 1.4), 3.72));
    for (const e of [-0.14, 0.14]) m.ink.line(at(f, c + e, 3.62), at(f, c + e, 3.72));
    for (const [o, y, r] of [[0.95, 3.92, 0.18], [0.99, 3.89, 0.1], [1.24, 3.83, 0.1]]) outline(m.ink, f, disc(q * (H - o), y, r, 14), 0);
  }
}

/** Cast iron: a flat shape with holes right through. */
function pierced(f: Frame, shape: P2[], holes: P2[][], t: number) {
  face(m.card, f, shape, holes, t, col.sage); face(m.card, f, shape, holes, -t, col.sage, true);
  sides(m.card, f, shape, -t, t, col.sage);
  for (const h of holes) sides(m.card, f, h, -t, t, col.sage, true);
  for (const d of [-t - 0.005, t + 0.005]) for (const r of [shape, ...holes]) outline(m.ink, f, r, d);
}

/** What stands between two bays: the bracket under the balcony, the corbel and the truss. The step in the glass is filled in. */
function joint(x: Axis, s: number, up: number, down: number) {
  const H = x.h, lo = Math.min(up, down), step = Math.abs(up - down), f = x.slice(s, lo), g = x.slice(s - Math.sign(up - down) * 0.09, lo + step);
  const arm: P2[] = [[H, 3.22], [H, G], [H - 0.82, G], [H - 0.82, 3.56], [H - 0.66, 3.55], [H - 0.5, 3.4], [H - 0.3, 3.36], [H - 0.18, 3.22]];
  const scroll: P2[] = [[H, 6.85], [H, 7.82], [H - 0.24, 7.82], [H - 0.24, 7.66], [H - 0.13, 7.5], [H - 0.08, 7.25], [H - 0.18, 7.08], [H - 0.14, 6.9]];
  for (const q of [1, -1]) {
    const way = (r: P2[]) => (q > 0 ? r : flip(r));
    block(m.card, g, way(arm), -0.08, 0.08, col.deep, true); // under the higher side, where the balcony steps
    block(m.card, f, way(scroll), -0.08, 0.08, col.sage, true);
    for (const d of [-0.085, 0.085]) { outline(m.ink, g, way(arm), d); outline(m.ink, f, way(scroll), d); }
    turned(m.card, at(g, q * (H - 0.92), 0).slice(0, 2) as Pt, g.z + 3.5, [[0.01, 0], [0.1, 0.01], [0.1, 0.26]], col.deep, 8);
  }
  // Two rafters over a flat arch, with ironwork at the feet and the crown where they part.
  const n = 16, F = H - 0.1, arch = Array.from({ length: n + 1 }, (_, k): P2 => { const o = F * (1 - (2 * k) / n); return [o, 7.82 + 1.13 * (1 - (o / F) ** 2)]; });
  const shape: P2[] = [[H, 7.82], [H, EAVE], [0, RIDGE], [-H, EAVE], [-H, 7.82], ...[...arch].reverse()];
  const holes = [[0, 9.14, 0.14], [0.3, 9.05, 0.09], [-0.3, 9.05, 0.09], [1.71, 8.16, 0.07], [-1.71, 8.16, 0.07], [1.88, 8.01, 0.075], [-1.88, 8.01, 0.075]].map(([o, y, r]) => disc(o, y, r, 10));
  pierced(f, shape, holes, 0.05);
  if (step > 0.02) {
    const gap: P2[] = [[H, EAVE], [H, EAVE + step], [0, RIDGE + step], [-H, EAVE + step], [-H, EAVE], [0, RIDGE]];
    face(m.card, f, gap, [], 0.01, col.trim); face(m.card, f, gap, [], -0.01, col.trim, true);
  }
}

/** One shopfront: round-cornered windows with small lights over them, panels below, a blank board for the name. */
function shop(f: Wall, i: number, top: number, c = col.shops[(i * 5 + (i >> 2)) % 6], named = false) {
  const w = f.w / 2, r = w - 0.32, n = Math.max(2, Math.round((r * 2) / 0.95)), door = i % 3 === 1 ? i % n : -1, holes: P2[][] = [];
  for (let k = 0; k < n; k++) {
    const a = -r + (k * 2 * r) / n + 0.05, b = -r + ((k + 1) * 2 * r) / n - 0.05;
    holes.push(k === door ? oblong(a, -0.6, b, 2.3) : soft(a, 0.72, b, 2.3, 0.15), soft(a, 2.44, b, 2.92, 0.13));
    if (k !== door) outline(m.fine, f, oblong(a + 0.05, 0.2, b - 0.05, 0.56), 0.006);
  }
  face(m.card, f, oblong(-w, -1.3, w, top), holes, 0, c);
  holes.forEach((h, k) => pane(f, h, c, [], k === door * 2 ? [0.9] : [], c));
  block(m.card, f, oblong(-r, 3.06, r, 3.46), 0, 0.06, c);
  outline(m.ink, f, oblong(-r, 3.06, r, 3.46), 0.065);
  if (named) signs.add({ f, room: r * 2 - 0.15, size: 0.34, z: 3.26, d: 0.072, color: on(c) });
  for (const [a, b] of [[-w, -w + 0.2], [w - 0.2, w]]) {
    block(m.card, f, oblong(a, -1.3, b, 2.92), 0, 0.12, c);
    block(m.card, f, oblong(a, -1.29, b, 0.42), 0.02, 0.18, c);
    block(m.card, f, oblong(a, 2.92, b, 3.2), 0, 0.2, col.white);
    outline(m.ink, f, disc((a + b) / 2, 3.07, 0.07, 8), 0.205);
    m.ink.line(at(f, a < 0 ? b : a, -0.4, 0.125), at(f, a < 0 ? b : a, 2.92, 0.125));
  }
}

/** The upper street: a half-glazed door and a wide window, white glazed brick, a cornice, and the wall up to the glass. */
function upper(f: Wall, i: number) {
  const w = f.w / 2, way = (r: P2[]) => (i % 4 < 2 ? r : flip(r)), F = G + 0.17, L = -w + 0.5;
  const door = way(oblong(L, F + 0.02, L + 0.72, 6.35)), window = way(oblong(L + 0.88, 4.75, w - 0.5, 6.7)), wide = 2 * w - 1.88, sg = i % 4 < 2 ? 1 : -1;
  face(m.card, f, oblong(-w, G, w, EAVE - 0.1), [door, window], 0, col.white);
  pane(f, door, col.trim, [], [5.0]);
  face(m.card, f, way(oblong(L + 0.05, F + 0.02, L + 0.67, 4.95)), [], -0.09, col.trim);
  pane(f, window, col.trim, [0.25, 0.5, 0.75].map((t) => sg * (L + 0.88 + wide * t)), [6.05]);
  outline(m.fine, f, way(oblong(L + 0.95, F + 0.15, w - 0.57, 4.6)), 0.006);
  for (const e of [-1, 1]) for (let y = F + 0.1; y < 6.75; y += 0.14) m.fine.line(at(f, e * (w - 0.18), y, 0.006), at(f, e * (w - 0.44), y, 0.006));
  for (const [a, b] of [[-w, -w + 0.17], [w - 0.17, w]]) { block(m.card, f, oblong(a, F, b, 6.6), 0, 0.07, col.trim); block(m.card, f, oblong(a, 6.6, b, 6.85), 0, 0.14, col.sage); }
  run(m.card, f, -w, w, [[0, 7.08], [0.09, 7.13], [0.15, 7.33], [0.15, 7.4], [0, 7.46]], col.white, m.ink);
  run(m.card, f, -w, w, [[0, 7.3], [0, 7.85], [0.08, 7.9], [0.08, EAVE], [-0.24, EAVE], [-0.24, 4]], col.white, m.ink);
}

/** The balcony: a pierced floor on brackets, and iron panels that bulge out in an S. */
function gallery(f: Frame, w: number) {
  run(m.card, f, -w, w, [[0, G], [0.72, G], [0.72, G + 0.17], [0, G + 0.17]], col.white, m.ink);
  for (let s = -w + 0.15; s < w; s += 0.2) m.fine.line(at(f, s, G - 0.006, 0.05), at(f, s, G - 0.006, 0.68));
  for (const d of [0.05, 0.2, 0.36, 0.52, 0.68]) m.fine.line(at(f, -w, G - 0.006, d), at(f, w, G - 0.006, d));
  const S: P2[] = [[0.7, 0.17], [0.84, 0.32], [0.89, 0.5], [0.82, 0.72], [0.7, 0.92], [0.72, 1.08]], n = Math.round(w / 0.1);
  for (let k = 0; k < n; k++) {
    const s = -w + ((k + 0.5) * 2 * w) / n, e = 0.07;
    S.slice(1).forEach(([d1, z1], j) => {
      const [d0, z0] = S[j], [a, b, c, d] = [at(f, s - e, G + z0, d0), at(f, s + e, G + z0, d0), at(f, s + e, G + z1, d1), at(f, s - e, G + z1, d1)];
      m.card.tri(a, b, c, col.white); m.card.tri(a, c, d, col.white); m.card.tri(a, c, b, col.white); m.card.tri(a, d, c, col.white);
      const q = j % 2 ? 0.05 : -0.05; // a leafy stem
      m.fine.line(at(f, s + q, G + z0, d0 + 0.012), at(f, s - q, G + z1, d1 + 0.012));
    });
  }
  run(m.card, f, -w, w, [[0.67, G + 1.08], [0.79, G + 1.08], [0.79, G + 1.16], [0.67, G + 1.16], [0.67, G + 1.08]], col.trim, m.ink);
}

/** The top of a spiral stair on the balcony. It goes up to the rooms over the shops. */
function stair(p: Pt, z: number) {
  drum(m.card, p, z, z + 3.3, 0.035, 0.035, col.deep, 6);
  let last: number[] | undefined;
  for (let k = 0; k < 15; k++) {
    const y = z + 0.2 + k * 0.2, a = (t: number): Pt => [p[0] + 0.32 * Math.cos(t), p[1] + 0.32 * Math.sin(t)], w: Pt[] = [p, a(k * 0.5), a(k * 0.5 + 0.5)], rail = [...a(k * 0.5), y + 0.8];
    m.card.cap([w], y, col.deep); m.card.cap([w], y - 0.03, col.deep, true);
    m.ink.line([...w[1], y], [...w[2], y]); m.ink.line([...w[1], y], rail);
    if (last) m.ink.line(last, rail);
    last = rail;
  }
}

/** The wall over each way in, seen from inside: the balcony crosses here, with windows and a slatted gable over it. */
function inner(x: Axis, s: number, z: number, low: number, east: boolean) {
  const f = x.slice(s, z, east), H = x.h, foot = low + CEIL - z, lights = [-1.35, -0.45, 0.45, 1.35].map((c) => oblong(c - 0.4, 4.7, c + 0.4, 6.6));
  face(m.card, f, [[-H, foot], [H, foot], [H, EAVE], [0, RIDGE], [-H, EAVE]], lights, 0, col.white);
  for (const l of lights) pane(f, l, col.trim, [(l[0][0] + l[1][0]) / 2], [6.0]);
  block(m.card, f, oblong(-H, 7.0, H, 7.35), 0, 0.1, col.sage);
  for (const c of [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5]) block(m.card, f, oblong(c - 0.26, 7.45, c + 0.26, 8.0), 0, 0.03, col.trim);
  for (const c of [-0.75, -0.25, 0.25, 0.75]) outline(m.ink, f, [[c - 0.2, 8.1], [c + 0.2, 8.1], [c + 0.2, 8.95 - Math.abs(c + 0.2) * 0.5], [c - 0.2, 8.95 - Math.abs(c - 0.2) * 0.5]], 0.006);
  gallery(f, H - 0.7);
}

/** The covered way from the street: shopfronts, a ceiling with a green coving, and small lights. */
function passage(x: Axis, front: Front, s: number, n: number, seed: number) {
  const { f, z } = front, H = x.h, ends = [H, -H].map((o) => x.meet(f, o)[0]);
  for (const [k, left] of [[0, true], [1, false]] as const) {
    const a = ends[k];
    for (let i = 0; i < n; i++) {
      const p = a + ((s - a) * i) / n, q = a + ((s - a) * (i + 1)) / n, g = x.side(Math.min(p, q), Math.max(p, q), left, z);
      shop(g, seed + i * 3, CEIL + 0.05, col.white, true);
      run(m.card, g, -g.w / 2, g.w / 2, [[0, 3.48], [0.05, 3.5], [0.2, CEIL + 0.01]], col.sage, m.ink, false);
    }
  }
  const poly = [x.p(ends[0], H), x.p(ends[1], -H), x.p(s, -H), x.p(s, H)];
  m.card.cap([poly], z + CEIL, col.white, true);
  for (let k = 1; k < 4; k++) for (const o of [-0.8, 0.8]) { const p = x.p(ends[0] + ((s - ends[0]) * k) / 4, o); m.card.cap([disc(0, 0, 0.07, 8).map(([a, b]): Pt => [p[0] + a, p[1] + b])], z + CEIL - 0.01, col.gold, true); }
}

/** White mosaic in panels, with grey borders and a red tile at each corner. It follows the slope. */
function floor(x: Axis, a: Front, b: Front, marks: number[]) {
  const H = x.h - 0.02, from = (o: number) => x.meet(a.f, o)[0] - 0.02, to = (o: number) => x.meet(b.f, o)[0] + 0.02;
  const all = [-0.5, ...marks, x.length - EAST / 2, x.length + 0.5], across = [-H, -1.62, -1.5, -1.38, -1.2, -1.12, 1.12, 1.2, 1.38, 1.5, 1.62, H];
  const p = (s: number, o: number, up = 0.12) => { const e = x.p(Math.max(from(o), Math.min(to(o), s)), o); return [...e, ground(...e) + up]; };
  for (let i = 1; i < all.length; i++) {
    const s = all[i - 1], t = all[i], along = [s, s + 0.12, s + 0.24, s + 0.42, s + 0.5, (s + t) / 2, t - 0.5, t - 0.42, t - 0.24, t - 0.12, t];
    for (let j = 1; j < along.length; j++) for (let k = 1; k < across.length; k++) {
      const [s0, s1, o0, o1] = [along[j - 1], along[j], across[k - 1], across[k]], e = Math.min(j - 1, along.length - 1 - j), c = Math.min(k - 2, across.length - 2 - k); // rings in from the edge
      const kind = c < 0 ? "band" : c === 2 && e === 2 ? "red" : Math.min(c, e) === 0 || Math.min(c, e) === 3 ? "band" : "tile";
      m.card.tri(p(s0, o0), p(s1, o0), p(s1, o1), col[kind]); m.card.tri(p(s0, o0), p(s1, o1), p(s0, o1), col[kind]);
    }
    m.fine.line(p(s, 0, 0.135), p((s + t) / 2, 0, 0.135)); m.fine.line(p((s + t) / 2, 0, 0.135), p(t, 0, 0.135));
    for (const o of [-1.62, 1.62]) m.fine.line(p(s, o, 0.135), p(t, o, 0.135));
    m.fine.line(p(s, -1.62, 0.135), p(s, 1.62, 0.135));
  }
  for (const [s, q] of [[-9, 1], [999, -1]]) { const l = p(s, q * H), r = p(s, -q * H), dn = (e: number[]) => [e[0], e[1], e[2] - 0.6]; m.card.tri(dn(l), dn(r), r, col.band); m.card.tri(dn(l), r, l, col.band); }
}

// --- The two fronts ----------------------------------------------------------------

type Front = { f: Wall; z: number };

/** Places for names on a long board over the shops, about one every 3.5 m. */
function names(f: Frame, a: number, b: number, z: number, d: number, color: Color, street: string) {
  const n = Math.max(1, Math.round((b - a) / 3.5)), w = (b - a) / n;
  for (let k = 0; k < n; k++) signs.add({ f: part(f, a + k * w, a + (k + 1) * w), room: w - 0.8, size: 0.46, z, d, color, street });
}

/** Square window with a painted frame round it. */
function framed(f: Frame, c: number, w: number, z0: number, z1: number, xs: number[], zs: number[], frame: number) {
  const hole = oblong(c - w / 2, z0, c + w / 2, z1);
  if (frame) for (const r of [oblong(c - w / 2 - frame, z0 - 0.02, c - w / 2, z1 + frame), oblong(c + w / 2, z0 - 0.02, c + w / 2 + frame, z1 + frame), oblong(c - w / 2, z1, c + w / 2, z1 + frame)]) block(m.card, f, r, 0, 0.06, col.sage);
  pane(f, hole, col.sage, xs, zs);
  block(m.card, f, oblong(c - w / 2 - frame - 0.05, z0 - 0.14, c + w / 2 + frame + 0.05, z0 - 0.02), 0, 0.13, col.sage);
  return hole;
}

/** Lands Lane: eleven bays, two storeys of painted brick and an attic. */
function lane(x: Axis, font: Font): Front {
  const z = ground(...x.p(2, 0)), g = wall([-138.7, 130.31], [-142.32, 109.07], z), f: Wall = { ...g, o: at(g, 0, 0, 0.35).slice(0, 2) as Pt }, W = f.w / 2, P = 0.42, b = (f.w - 6 * P) / 11;
  const [n0, n1] = [x.h, -x.h].map((o) => x.meet(f, o)[1]), centres: number[] = [], posts: number[] = [];
  let s = -W;
  for (const n of [2, 2, 3, 2, 2, 0]) { posts.push(s + P / 2); s += P; for (let k = 0; k < n; k++) { centres.push(s + b / 2); s += b; } }
  for (const [a, e, seed] of [[-W, n0, 31], [n1, W, 35]]) { const n = Math.round((e - a) / 2.9); for (let k = 0; k < n; k++) shop(part(f, a + ((e - a) * k) / n, a + ((e - a) * (k + 1)) / n), seed + k, CEIL, col.stone); names(f, a, e, 4.1, 0.152, col.gold, "Lands Lane"); }
  block(m.card, f, oblong(-W, 3.7, W, 4.5), -0.5, 0.14, col.deep, true);
  run(m.card, f, -W, W, [[0.14, 4.5], [0.24, 4.52], [0.24, 4.6], [-0.1, 4.72]], col.slate, m.ink);
  words(m.card, f, font, "QUEEN'S  ARCADE", 0.46, (n0 + n1) / 2, 3.93, 0.15, col.gold, 2.5);

  const holes = centres.flatMap((c) => [framed(f, c, 0.72, 5.15, 6.85, [c], [6.4], 0.16), framed(f, c, 0.72, 8.4, 9.65, [c], [], 0.15)]);
  face(m.card, f, oblong(-W, 4.5, W, 10.1), holes, 0, col.white);
  for (const c of centres) {
    run(m.card, f, c - 0.62, c + 0.62, [[0, 7.08], [0.1, 7.12], [0.24, 7.24], [0.24, 7.32], [0, 7.36]], col.sage, m.ink);
    for (const e of [-0.5, 0.5]) { block(m.card, f, oblong(c + e - 0.06, 6.86, c + e + 0.06, 7.1), 0.02, 0.17, col.sage); block(m.card, f, oblong(c + e - 0.07, 4.8, c + e + 0.07, 5.02), 0, 0.1, col.sage); }
  }
  for (const c of posts) {
    const tip = Math.abs(c) > W - P ? -0.3 : 0;
    block(m.card, f, oblong(c - P / 2 + 0.03 * (c > -W + P ? 1 : 0), 4.6, c + P / 2 - 0.03 * (c < W - P ? 1 : 0), 7.3), tip, 0.09, col.sage);
    block(m.card, f, oblong(c - P / 2, 7.3, c + P / 2, 7.58), tip, 0.18, col.white);
    for (const e of [-0.1, 0.1]) outline(m.ink, f, disc(c + e, 7.44, 0.08, 8), 0.185);
    block(m.card, f, oblong(c - P / 2, 8.2, c + P / 2, 10.05), tip, 0.09, col.sage);
    block(m.card, f, [[c - 0.14, 10.8], [c + 0.14, 10.8], [c + 0.14, 13.05], [c - 0.14, 13.05]], -0.95, -0.02, col.sage, true); // party walls through the roof
  }
  run(m.card, f, -W, W, [[0, 7.56], [0.12, 7.62], [0.12, 7.95], [0.3, 8.05], [0.3, 8.14], [0, 8.22]], col.sage, m.ink);
  run(m.card, f, -W, W, [[0, 10], [0.12, 10.05], [0.12, 10.42], [0.5, 10.5], [0.56, 10.72], [-0.3, 10.82]], col.sage, m.ink);
  for (let k = 0, n = Math.round(f.w / 0.47); k < n; k++) { const c = -W + ((k + 0.5) * f.w) / n; block(m.card, f, oblong(c - 0.07, 10.2, c + 0.07, 10.43), 0.12, 0.42, col.sage); }
  // The body behind, and the attic.
  block(m.card, f, oblong(-W + 0.01, 3.9, W - 0.01, 10.74), -3.6, -0.14, col.brick, true);
  run(m.card, f, -W + 0.02, W - 0.02, [[-0.08, 10.74], [-0.75, 12.85], [-3.6, 12.85], [-3.6, 10.74]], col.slate, m.ink);
  for (const c of centres) {
    const out: P2[] = [[c - 0.58, 10.8], [c + 0.58, 10.8], ...soft(c - 0.58, 10.8, c + 0.58, 12.5, 0.3).slice(4, 12)], hole = oblong(c - 0.36, 11.0, c + 0.36, 12.15);
    face(m.card, f, out, [hole], -0.06, col.sage); sides(m.card, f, out, -0.8, -0.06, col.sage); outline(m.ink, f, out, -0.055);
    pane({ ...f, o: at(f, 0, 0, -0.06).slice(0, 2) as Pt }, hole, col.sage, [c]);
  }
  // The long roof over the way in, as far as the glass.
  block(m.card, x.slice(WEST - 0.2, z), oblong(-2.24, 3.95, 2.24, 9.75), -2.4, 0, col.trim, true);
  // The hanging sign.
  const mid = (n0 + n1) / 2, h: Frame = { o: at(f, mid, 0, 0.95).slice(0, 2) as Pt, t: f.n, n: [-f.t[0], -f.t[1]], z }, r: Frame = { ...h, t: [-f.n[0], -f.n[1]], n: f.t };
  block(m.card, h, oblong(-0.45, 6.35, 0.45, 7.5), -0.05, 0.05, col.deep, true);
  for (const q of [h, r]) { words(m.card, q, font, "QA", 0.48, 0, 6.8, 0.055, col.sash); outline(m.ink, q, oblong(-0.4, 6.4, 0.4, 7.45), 0.055); }
  m.ink.line(at(f, mid, 7.6, 0), at(f, mid, 7.6, 1.45));
  return { f, z };
}

/** Briggate: a shop of about 1896 on the left and a Georgian house on the right. The way in breaks into both. */
function briggate(x: Axis, font: Font): Front & { hands: ReturnType<typeof clockHands>[] } {
  const z = ground(...x.p(x.length - 2, 0)), g = wall([-67.74, 92.25], [-65.46, 111.5], z), f: Wall = { ...g, o: at(g, 0, 0, 0.35).slice(0, 2) as Pt }, W = f.w / 2, J = -W + 8.1;
  const [n0, n1] = [-x.h, x.h].map((o) => x.meet(f, o)[1]);
  for (const [a, e, c, seed] of [[-W, n0, col.shops[4], 13], [n1, W, col.white, 20]] as const) { const n = Math.round((e - a) / 2.8); for (let k = 0; k < n; k++) shop(part(f, a + ((e - a) * k) / n, a + ((e - a) * (k + 1)) / n), seed + k, CEIL, c); block(m.card, f, oblong(a, 3.7, e, 4.45), -0.5, 0.1, c, true); names(f, a, e, 4.07, 0.112, on(c), "Briggate"); }
  block(m.card, f, oblong(n0, 3.7, n1, 4.47), -0.5, 0.16, col.white, true);
  outline(m.ink, f, oblong(n0 + 0.15, 3.78, n1 - 0.15, 4.4), 0.165);
  words(m.card, f, font, "QUEEN'S ARCADE", 0.42, (n0 + n1) / 2, 3.94, 0.17, col.gold);
  for (const c of [n0 - 0.12, n1 + 0.12]) { block(m.card, f, oblong(c - 0.17, 3.3, c + 0.17, 4.5), 0.02, 0.26, col.white); block(m.card, f, [[c - 0.24, 4.5], [c + 0.24, 4.5], [c, 4.7]], 0, 0.32, col.white); outline(m.ink, f, oblong(c - 0.1, 3.75, c + 0.1, 4.35), 0.265); }
  run(m.card, f, -W, W, [[0, 4.47], [0.1, 4.5], [0.1, 4.6], [0, 4.66]], col.slate, m.ink);

  // Left: wide flat-arched windows with striped heads, a parapet and a shaped gable.
  const three = [0, 1, 2].map((k) => -W + 1.42 + k * 2.63), flat = (c: number, h: number, y: number, up: number, n = 12) => Array.from({ length: n + 1 }, (_, k): P2 => { const a = (k / n) * Math.PI; return [c + h * Math.cos(a), y + up * Math.sin(a)]; });
  const wide = three.flatMap((c) => [5.0, 7.95].map((y) => {
    const hole: P2[] = [[c - 0.95, y], [c + 0.95, y], ...flat(c, 0.95, y + 1.25, 0.45)];
    pane(f, hole, col.sage, [c, c - 0.48, c + 0.48], [y + 1.2], col.sage);
    for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) { const a = t * Math.PI, e = 0.09, q = (r: number, u: number, k: number): P2 => [c + r * Math.cos(a + k), y + 1.25 + u * Math.sin(a + k)]; block(m.card, f, [q(0.96, 0.46, -e), q(1.22, 0.92, -e * 1.1), q(1.22, 0.92, e * 1.1), q(0.96, 0.46, e)], 0, 0.05, col.sage); }
    block(m.card, f, oblong(c - 1.1, y - 0.16, c + 1.1, y - 0.02), 0, 0.12, col.sage);
    return hole;
  }));
  face(m.card, f, oblong(-W, 4.45, J, 11.2), wide, 0, col.white);
  for (const c of [-W + 0.11, three[0] + 1.315, three[1] + 1.315]) {
    const tip = c < -W + 0.2 ? -0.3 : 0;
    block(m.card, f, oblong(c - 0.11, 4.66, c + 0.11, 10.3), tip, 0.1, col.sage);
    turned(m.card, at(f, c, 0, 0.02).slice(0, 2) as Pt, z + 10.68, [[0.2, 0], [0.2, 0.12], [0.1, 0.2], [0.16, 0.42], [0.04, 0.62], [0.01, 0.75]], col.sage, 6);
  }
  run(m.card, f, -W, J, [[0, 7.32], [0.14, 7.38], [0.14, 7.5], [0, 7.56]], col.sage, m.ink);
  run(m.card, f, -W, J, [[0, 10.3], [0.12, 10.36], [0.26, 10.6], [0.26, 10.7], [0, 10.76]], col.sage, m.ink);
  const c1 = three[1], right: P2[] = [[1.15, 11.15], [1.15, 11.35], [0.98, 11.42], [0.98, 11.7], [0.72, 11.78], [0.6, 12.05], [0.3, 12.25], [0.14, 12.3]], gable: P2[] = [...right, ...right.map(([s, y]): P2 => [-s, y]).reverse()].map(([s, y]): P2 => [c1 + s, y]);
  block(m.card, f, gable, -0.3, 0.02, col.white, true); outline(m.ink, f, gable, 0.025);
  run(m.card, f, -W, J, [[0.04, 11.2], [0.04, 11.3], [-0.34, 11.3], [-0.34, 11.2]], col.sage, m.ink);
  turned(m.card, at(f, c1, 0, -0.14).slice(0, 2) as Pt, z + 12.28, [[0.17, 0], [0.1, 0.12], [0.17, 0.3], [0.06, 0.5], [0.01, 0.75]], col.sage, 8);
  block(m.card, f, oblong(-W + 0.01, 3.9, J, 11.2), -3.4, -0.14, col.trim, true);

  // Right: four floors of plain sashes, a cornice, a slate roof and a stack.
  const five = Array.from({ length: 5 }, (_, k) => J + 1.3 + (k * (W - J - 2.4)) / 4), plain = five.flatMap((c) => [framed(f, c, 0.95, 5.0, 6.7, [], [5.85], 0), framed(f, c, 0.95, 7.85, 9.45, [], [8.65], 0), framed(f, c, 0.95, 10.45, 11.25, [c - 0.16, c + 0.16], [10.85], 0)]);
  face(m.card, f, oblong(J, 4.45, W, 12.1), plain, 0, col.white);
  block(m.card, f, oblong(J, 7.42, W, 7.56), -0.1, 0.07, col.sage);
  block(m.card, f, oblong(W - 0.02, 4.45, W, 12.1), -0.3, 0.005, col.white);
  block(m.card, f, oblong(J, 11.1, J + 0.02, 12.1), -0.3, 0.005, col.white);
  run(m.card, f, J, W, [[0, 11.85], [0.12, 11.92], [0.4, 12.12], [0.4, 12.32], [-0.3, 12.4]], col.sage, m.ink);
  block(m.card, f, oblong(J + 0.01, 3.9, W - 0.01, 12.3), -3.4, -0.14, col.brick, true);
  run(m.card, f, J, W, [[-0.05, 12.28], [-1.9, 13.5], [-3.5, 12.5], [-3.5, 12.28]], col.slate, m.ink);
  block(m.card, f, oblong(J + 0.05, 12.2, J + 1.0, 14.4), -2.4, -1.4, col.brick, true);
  for (const e of [0.3, 0.72]) drum(m.card, at(f, J + e, 0, -1.9).slice(0, 2) as Pt, z + 14.4, z + 14.8, 0.13, 0.1, col.red, 8);
  block(m.card, x.slice(x.length - EAST + 0.2, z, true), oblong(-2.24, 3.95, 2.24, 9.95), -(EAST - 3), 0, col.trim, true);

  // The clock on its bracket. It has a dial each way, up and down Briggate.
  const o = at(f, J, 0, 1.3).slice(0, 2) as Pt, south: Frame = { o, t: f.n, n: [-f.t[0], -f.t[1]], z }, north: Frame = { o, t: [-f.n[0], -f.n[1]], n: f.t, z }, y = 10.1, hands: ReturnType<typeof clockHands>[] = [];
  block(m.card, south, disc(0, y, 0.82, 32), -0.26, 0.26, col.black, true);
  for (const q of [south, north]) {
    face(m.card, q, disc(0, y, 0.6, 32), [], 0.265, col.gold); face(m.card, q, disc(0, y, 0.57, 32), [], 0.27, col.sash); outline(m.ink, q, disc(0, y, 0.36, 24), 0.275);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; for (const b of k % 3 ? [-0.02, 0.02] : [-0.04, 0, 0.04]) m.ink.line(at(q, 0.39 * Math.cos(a) - b * Math.sin(a), y + 0.39 * Math.sin(a) + b * Math.cos(a), 0.275), at(q, 0.53 * Math.cos(a) - b * Math.sin(a), y + 0.53 * Math.sin(a) + b * Math.cos(a), 0.275)); }
    round(q, font, "QUEEN'S", y, 0.65, 1); round(q, font, "ARCADE", y, 0.76, -1);
    for (const e of [-0.71, 0.71]) face(m.card, q, [[e - 0.07, y], [e, y - 0.09], [e + 0.07, y], [e, y + 0.09]], [], 0.265, col.gold);
    hands.push(clockHands(q, y, 0.28, 0.56));
    // The bracket and the upright sign below it.
    const back = q === south ? -1 : 1, X = (d: number) => back * (1.3 - d);
    for (const [d, h, r] of [[0.3, 8.72, 0.2], [0.72, 9.05, 0.16], [0.2, 8.3, 0.12]]) for (const e of [0, 0.05]) outline(m.ink, q, disc(X(d), h, r - e, 14), 0.045);
    for (let k = 0, w = "QUEEN'S ARCADE"; k < w.length; k++) if (w[k] !== " " && w[k] !== "'") words(m.card, q, font, w[k], 0.19, X(0.5), 7.32 - k * 0.19, 0.075, col.sash);
  }
  for (const [a, b] of [[[0.04, 8.0], [0.04, 9.3]], [[0.04, 8.1], [1.0, 9.32]], [[0.04, 9.28], [1.2, 9.28]]]) beam(m.card, at(f, J, a[1], a[0]), at(f, J, b[1], b[0]), 0.04, col.black);
  block(m.card, south, oblong(-1.05, 4.75, -0.55, 7.6), -0.07, 0.07, col.deep, true);
  m.ink.line(at(f, J, 12.0, 0), at(f, J, y + 0.8, 1.3));
  for (const e of [-0.95, 0.95]) { // bollards
    const p = x.p(x.length + 1.1, e), b = ground(...p);
    turned(m.card, p, b - 0.1, [[0.13, 0], [0.12, 0.3], [0.08, 0.35], [0.07, 0.95], [0.1, 0.98], [0.1, 1.04], [0.03, 1.12]], col.black, 8);
  }
  return { f, z, hands };
}

/** Small letters bent round a dial, over the top (1) or under the bottom (-1). */
function round(f: Frame, font: Font, text: string, z: number, r: number, side: 1 | -1) {
  const n = text.length;
  [...text].forEach((c, i) => {
    const a = (side * Math.PI) / 2 + side * ((n - 1) / 2 - i) * 0.2, turn = a - (side * Math.PI) / 2;
    for (const shape of font.generateShapes(c, 0.13)) {
      const { shape: o, holes } = shape.extractPoints(3), wide = Math.max(...o.map((p) => p.x)) / 2;
      const move = (q: { x: number; y: number }[]) => q.map((p): P2 => [r * Math.cos(a) + (p.x - wide) * Math.cos(turn) - p.y * Math.sin(turn), z + r * Math.sin(a) + (p.x - wide) * Math.sin(turn) + p.y * Math.cos(turn)]);
      face(m.card, f, move(o), holes.map(move), 0.265, col.sash);
    }
  });
}
