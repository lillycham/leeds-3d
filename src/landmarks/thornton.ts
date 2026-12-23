// Thornton's Arcade, by George Smith, 1877-78: the oldest arcade in Leeds.
// The line, the slope and the heights come from the map and the lidar. The trusses step down the hill, as they really do.
// The clock figures (Robin Hood, Friar Tuck, Richard and Gurth, from "Ivanhoe") strike at the real quarters and hours.
// Robin and Gurth have the quarters, Tuck and Richard the hours. Five bells, the largest 3 cwt in E, play the Westminster chime.
// Guessed: the number of bays, how Robin and Gurth share the notes, and the speed of the chime.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { GILT, Signs } from "./signs.ts";
import { at, Axis, block, clockHands, disc, drum, face, type Frame, glaze, oblong, outline, type P2, place, run, sides, turned, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };

const col = {
  white: new Color("#f4efe2"), trim: new Color("#e9e1cf"), blue: new Color("#7f9fc4"), pale: new Color("#b9cbdd"), red: new Color("#b9655a"), wood: new Color("#6b564b"), gold: new Color("#cda85c"),
  pane: new Color("#9aa7a4"), sash: new Color("#fbf8ee"), brick: new Color("#c78f7c"), stone: new Color("#ecdfc5"), slate: new Color("#a9aca8"), flag: new Color("#ddd6c6"),
  leaf: new Color("#9fae80"), bloom: new Color("#a392bd"), bell: new Color("#c2a566"), skin: new Color("#e0b89a"), niche: new Color("#b3aa9b"),
  robin: new Color("#6d9468"), tuck: new Color("#6d5d50"), richard: new Color("#b2564d"), gurth: new Color("#a99c6b"), glass: new Color("#ffffff"),
};

const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), glass: new Sheet() };
let solids: Poly[] = [];
let ground: Height = () => 0;
let signs: Signs;

/** Wall top, where the glass springs, and how far it rises. */
const SPRING = 9.9, RISE = 2.95, SHOP = 3.75, GATE = 6;

/** A pointed opening, anticlockwise from its bottom left. */
function lancet(c: number, half: number, sill: number, spring: number, n = 6): P2[] {
  const R = half * 1.5, a0 = Math.acos((R - half) / R), right = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i / n) * a0; return [half - R + R * Math.cos(a), R * Math.sin(a)]; });
  return [[c - half, sill], [c + half, sill], ...right.map(([s, z]): P2 => [c + s, spring + z]), ...right.slice(0, -1).reverse().map(([s, z]): P2 => [c - s, spring + z])];
}
/** Only the head of one, for hood moulds. */
const hood = (c: number, half: number, spring: number) => lancet(c, half, spring, spring).slice(2);

export function thornton(city: City, height: Height, roman: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  solids = []; ground = height; signs = new Signs(city, roman);
  const x = new Axis([-136, 148.65], [-62.2, 138.75], 5.6), end = x.length - GATE, bays = 10, w = (end - GATE) / bays;

  for (let i = 0; i < bays; i++) bay(x, GATE + i * w, GATE + (i + 1) * w, i);
  const clock = west(x, roman);
  east(x, roman);
  sideFronts(city);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), signs.mesh(), new LineSegments(m.ink.edges(), ink), detail, clock.group);
  const spots = [0, 0.33, 0.66, 1].map((t) => { const p = x.p(t * x.length, 0); return new Vector3(p[0], height(...p) + 6, -p[1]); });
  return {
    group, solids, floors: [], signs: signs.all,
    chime: { from: spots[0].clone().setY(spots[0].y + 2.5), blows: (now) => strokes(now).map(({ at, bell }) => ({ at, hz: BELLS[bell] })) },
    update(camera: PerspectiveCamera, now: Date) {
      const reach = 50 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
      return clock.set(now) && camera.position.distanceTo(spots[0]) < 90;
    },
  };
}

// --- Inside --------------------------------------------------------------------

function bay(x: Axis, a: number, b: number, i: number) {
  const z = ground(...x.p((a + b) / 2, 0)), H = x.h, mid = (a + b) / 2;
  for (const left of [true, false]) for (const [p, q, k] of [[a, mid, 0], [mid, b, 1]] as const) side(x.side(p, q, left, z), i * 2 + k + (left ? 0 : 1));
  flags(x, a, b);
  truss(x, a, z);
  if (i === 9) truss(x, b, z);

  // Glass barrel on white bars.
  const n = 10, arc = Array.from({ length: n + 1 }, (_, k): P2 => { const t = (k / n) * Math.PI; return [H * Math.cos(t), SPRING + RISE * Math.sin(t)]; }), g = (s: number, [o, y]: P2) => [...x.p(s, o), z + y];
  for (let k = 1; k <= n; k++) {
    m.glass.tri(g(a, arc[k - 1]), g(b, arc[k - 1]), g(b, arc[k]), col.glass);
    m.glass.tri(g(a, arc[k - 1]), g(b, arc[k]), g(a, arc[k]), col.glass);
    if (k < n) m.ink.line(g(a, arc[k]), g(b, arc[k]));
    for (let j = 1; j < 5; j++) m.fine.line(g(a + ((b - a) * j) / 5, arc[k - 1]), g(a + ((b - a) * j) / 5, arc[k]));
  }

  // A domed lamp in one bay, flower baskets in the next. None hangs in front of the clock.
  const c = x.p(mid, 0);
  if (i % 2 === 0) {
    if (i > 0) m.ink.line([...c, z + 6.2], [...c, z + SPRING + RISE]);
    if (i > 0) turned(m.card, c, z + 5.6, [[0.42, 0], [0.42, 0.06], [0.36, 0.28], [0.16, 0.5], [0.05, 0.62]], col.white, 12, m.ink, [0]);
  } else for (const sg of [-1, 1]) {
    const p = x.p(mid, sg * (H - 0.75));
    m.ink.line([...p, z + 4.2], [...x.p(mid, sg * (H - 0.1)), z + 4.35]);
    m.ink.line([...p, z + 3.7], [...p, z + 4.2]);
    turned(m.card, p, z + 3.1, [[0.12, 0], [0.38, 0.18], [0.42, 0.4], [0.2, 0.62], [0.03, 0.66]], col.leaf, 7);
    for (let k = 0; k < 7; k++) { const t = (k / 7) * 2 * Math.PI, e: Pt = [p[0] + 0.36 * Math.cos(t), p[1] + 0.36 * Math.sin(t)]; drum(m.card, e, z + 2.65 + 0.12 * (k % 3), z + 3.4, 0.02, 0.09, col.bloom, 5); }
  }
}

/** Half a bay of one side: a shop, a tall gothic window, a round plaque and small lights under the glass. */
function side(f: Wall, i: number) {
  const w = f.w / 2, u: Frame = { ...f, o: at(f, 0, 0, 0.3).slice(0, 2) as Pt }, tint = { trim: col.trim, pane: col.pane, sash: col.sash };
  face(m.card, f, oblong(-w, -0.8, w, SHOP), [], 0.12, col.wood);
  signs.add({ f, room: f.w - 0.3, size: 0.36, z: 3.275, d: 0.352, color: GILT });
  const r = w - 0.28, door = i % 3 === 0 ? 0.45 : 0;
  for (const [a, b, lo] of door ? [[-r, r - 0.95, 0.6], [r - 0.85, r, 0.05]] : [[-r, -0.04, 0.6], [0.04, r, 0.6]]) {
    face(m.card, f, oblong(a, lo, b, 2.75), [], 0.14, col.pane);
    outline(m.ink, f, oblong(a, lo, b, 2.75), 0.145);
  }
  run(m.card, f, -w, w, [[0.12, 2.9], [0.34, 3.0], [0.34, 3.55], [0.5, 3.65], [0.5, SHOP], [0.3, SHOP + 0.03]], col.wood, m.ink, false);
  block(m.card, f, oblong(-w, -0.8, -w + 0.22, 3.0), 0.12, 0.3, col.wood);
  if (i % 2 === 0) { // a hanging sign with a pointed top
    const hang: Frame = { o: at(f, 0, 0, 0.95).slice(0, 2) as Pt, t: f.n, n: [-f.t[0], -f.t[1]], z: f.z }, plate = lancet(0, 0.26, 2.85, 3.2);
    block(m.card, hang, plate, -0.02, 0.02, col.wood, true);
    outline(m.ink, hang, lancet(0, 0.21, 2.9, 3.2), 0.025);
    m.ink.line(at(f, 0, 3.62, 0.34), at(f, 0, 3.62, 1.25));
  }

  const window = lancet(0, Math.min(0.95, w - 0.35), 4.15, 5.7), half = Math.min(0.95, w - 0.35), high = [-0.62, 0.62].map((s) => lancet(s, 0.3, 8.35, 9.05, 4));
  face(m.card, u, oblong(-w, SHOP, w, SPRING), [window, ...high], 0, col.white);
  glaze(m, u, window, half, 5.7, [0], [5.7], tint);
  high.forEach((h, k) => glaze(m, u, h, 0.3, 9.05, [], [], tint, k ? 0.62 : -0.62));
  outline(m.ink, u, hood(0, half + 0.18, 5.7), 0.01, false);
  for (const s of [-w, w]) { // half of each plaque: the next bay has the other
    const ring = Array.from({ length: 9 }, (_, k): P2 => { const a = Math.PI / 2 + (k / 8) * Math.PI; return [s + (s < 0 ? -1 : 1) * 0.3 * Math.cos(a), 7.5 + 0.3 * Math.sin(a)]; });
    outline(m.ink, u, ring, 0.012, false);
  }
  run(m.card, u, -w, w, [[0, 7.95], [0.08, 8.0], [0.08, 8.12], [0, 8.18]], col.trim, m.ink, false);
  run(m.card, u, -w, w, [[0, 9.6], [0.12, 9.66], [0.18, 9.86], [0.18, SPRING], [-0.3, SPRING + 0.02]], col.trim, m.ink, false);
}

/** York stone flags, laid to the slope. */
function flags(x: Axis, a: number, b: number) {
  const H = x.h - 0.1, n = 6, p = (s: number, o: number, up = 0.12) => { const e = x.p(s, o); return [...e, ground(...e) + up]; };
  for (let k = 0; k < n; k++) {
    const s = a + ((b - a) * k) / n, t = a + ((b - a) * (k + 1)) / n;
    m.card.tri(p(s, -H), p(t, -H), p(t, H), col.flag); m.card.tri(p(s, -H), p(t, H), p(s, H), col.flag);
    m.fine.line(p(s, -H, 0.135), p(s, H, 0.135));
    for (let j = 0; j < 4; j++) { const o = -H + ((j + (k % 2 ? 0.3 : 0.75)) * 2 * H) / 4; m.fine.line(p(s, o, 0.15), p(t, o, 0.15)); }
  }
}

/** The blue horseshoe truss, with white quatrefoils, red studs and a red beast at each foot. */
function truss(x: Axis, s: number, z: number, columns = true) {
  const H = x.h - 0.02, R = 1.98, C = 10.05, tilt = 0.5, n = 22;
  const outer = Array.from({ length: n + 1 }, (_, k): P2 => { const t = (k / n) * Math.PI; return [H * Math.cos(t), SPRING + (RISE - 0.06) * Math.sin(t)]; });
  const inner = Array.from({ length: n + 1 }, (_, k): P2 => { const t = Math.PI + tilt - (k / n) * (Math.PI + 2 * tilt); return [R * Math.cos(t), C + R * 1.12 * Math.sin(t)]; });
  const shape: P2[] = [[H, 8.3], ...outer, [-H, 8.3], [-H + 0.2, 8.45], ...inner, [H - 0.2, 8.45]];
  for (const back of [false, true]) {
    const f = x.slice(s, z, back);
    if (!back) block(m.card, f, shape, -0.07, 0.07, col.blue, true);
    outline(m.ink, f, inner, 0.075, false);
    outline(m.ink, f, outer.map(([o, y]): P2 => [o * 0.93, SPRING + (y - SPRING) * 0.93]), 0.075, false);
    for (let k = 0; k < 9; k++) {
      const t = ((k + 0.5) / 9) * Math.PI, o = 2.33 * Math.cos(t), y = 10 + 2.45 * Math.sin(t);
      for (const [i, j] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) face(m.card, f, disc(o + i, y + j, 0.085, 8), [], 0.08, col.pale);
      outline(m.ink, f, disc(o, y, 0.2, 10), 0.085);
    }
    for (let k = 1; k < 10; k++) { const t = (k / 10) * Math.PI; block(m.card, f, disc(H * 0.965 * Math.cos(t), SPRING + (RISE - 0.06) * 0.965 * Math.sin(t), 0.055, 6), 0.06, 0.13, col.red); }
    for (const sg of [-1, 1]) {
      const q = (a: number, b: number): P2 => [sg * (R * Math.cos(tilt) - a), C - R * 1.12 * Math.sin(tilt) + b];
      const beast = [q(-0.12, 0.05), q(0.06, -0.08), q(0.36, -0.02), q(0.55, 0.12), q(0.36, 0.13), q(0.42, 0.3), q(0.22, 0.2), q(0.2, 0.42), q(0.02, 0.26)];
      block(m.card, f, sg > 0 ? beast.reverse() : beast, 0, 0.1, col.red);
      outline(m.ink, f, beast, 0.105);
    }
  }
  if (columns) for (const sg of [-1, 1]) {
    const p = x.p(s, sg * (H - 0.42));
    drum(m.card, p, z + SHOP, z + 8.1, 0.06, 0.055, col.blue, 8);
    drum(m.card, p, z + 8.1, z + 8.32, 0.06, 0.15, col.blue, 8);
    drum(m.card, p, z + SHOP, z + SHOP + 0.2, 0.12, 0.08, col.blue, 8);
  }
}

// --- Entrances -------------------------------------------------------------------

/** The pointed way through the block at one end. Returns the frame of its outer face. */
function through(x: Axis, s0: number, s1: number, outFirst: boolean, top: number): { out: Wall; in: Wall; z: number } {
  const z = ground(...x.p((s0 + s1) / 2, 0)), out = outFirst ? x.slice(s0, z, true) : x.slice(s1, z), inner = outFirst ? x.slice(s1, z) : x.slice(s0, z, true);
  const W = x.h, hole = lancet(0, 2.05, -0.8, 3.7, 8);
  sides(m.card, out, hole, -(s1 - s0), 0, col.white, true);
  for (const k of [0.25, 0.5, 0.75]) { // ribs under the vault
    const f = x.slice(s0 + (s1 - s0) * k, z), big = hood(0, 2.05, 3.7), small = hood(0, 1.82, 3.7);
    block(m.card, f, [...big, ...small.reverse()], -0.12, 0.12, col.trim, true);
  }
  block(m.card, out, oblong(-W, 6.75, W, top - 0.05), -(s1 - s0) + 0.95, -0.6, col.white, true); // leaves depth for the windows
  m.card.cap([[x.p(s0, -W), x.p(s1, -W), x.p(s1, W), x.p(s0, W)]], z + top, col.slate);
  flags(x, s0, s1);
  for (const sg of [-1, 1]) solids.push([[x.p(s0, sg * 2.05), x.p(s1, sg * 2.05), x.p(s1, sg * (W + 0.1)), x.p(s0, sg * (W + 0.1))]]);
  return { out, in: inner, z };
}

/** The painted iron sign in each entrance arch. */
function sign(f: Frame, font: Font) {
  const d = -0.5;
  outline(m.ink, f, lancet(0, 1.95, 3.75, 3.75, 8), d);
  block(m.card, f, oblong(-1.95, 3.35, 1.95, 3.95), d - 0.04, d + 0.04, col.wood, true);
  words(m.card, f, font, "ARCADE", 0.46, 0, 3.49, d + 0.05, col.gold);
  // "Thornton's" bends round the arch.
  [..."THORNTON'S"].forEach((c, i) => { const a = Math.PI * (0.88 - (i / 9) * 0.76); arcLetter(f, font, c, 0.44, 1.42 * Math.cos(a), 4.05 + 1.5 * Math.sin(a), a - Math.PI / 2, d); });
  for (const s of [-0.7, 0, 0.7]) for (const r of [0.22, 0.13]) outline(m.fine, f, disc(s, 4.5, r, 9), d);
}
function arcLetter(f: Frame, font: Font, c: string, size: number, s: number, z: number, turn: number, d: number) {
  for (const shape of font.generateShapes(c, size)) {
    const { shape: o, holes } = shape.extractPoints(4), wide = Math.max(...o.map((p) => p.x)) / 2;
    const move = (r: { x: number; y: number }[]) => r.map(({ x, y }): P2 => [s + (x - wide) * Math.cos(turn) - y * Math.sin(turn), z + (x - wide) * Math.sin(turn) + y * Math.cos(turn)]);
    face(m.card, f, move(o), holes.map(move), d, col.gold);
  }
}

/** Lands Lane end: a tall gable outside, and the Ivanhoe clock inside. */
function west(x: Axis, font: Font) {
  const { out, in: f, z } = through(x, 0, GATE, true, 11.6), W = x.h, hole = lancet(0, 2.05, -0.8, 3.7, 8);
  // Outside.
  const three = [-1.1, 0, 1.1].map((s) => lancet(s, 0.42, 7.5, 9.6, 5)), tint = { trim: col.stone, pane: col.pane, sash: col.sash };
  face(m.card, out, oblong(-W - 0.2, -1.5, W + 0.2, 11.6), [hole, ...three], 0, col.brick); // a little wide, to meet the shops
  three.forEach((h, k) => { glaze(m, out, h, 0.42, 9.6, [(k - 1) * 1.1], [8.6], tint, (k - 1) * 1.1); outline(m.ink, out, hood((k - 1) * 1.1, 0.55, 9.6), 0.01, false); });
  archway(out);
  sign(out, font);
  for (const sg of [-1, 1]) head(out, sg * 1.95, 10.6);
  const gable: P2[] = [[W, 11.4], [W, 11.9], [0.28, 15.6], [-0.28, 15.6], [-W, 11.9], [-W, 11.4]];
  block(m.card, out, gable, -0.45, 0.1, col.brick, true);
  outline(m.ink, out, gable, 0.105);
  for (const sg of [-1, 1]) block(m.card, out, sg > 0 ? [[W + 0.1, 11.75], [W + 0.1, 12.05], [0.2, 15.85], [0.2, 15.5]] : [[-0.2, 15.5], [-0.2, 15.85], [-W - 0.1, 12.05], [-W - 0.1, 11.75]], -0.5, 0.22, col.stone, true);
  words(m.card, out, font, "T 1877 A", 0.62, 0, 12.35, 0.12, col.stone);
  turned(m.card, at(out, 0, 0, -0.15).slice(0, 2) as Pt, z + 15.7, [[0.2, 0], [0.14, 0.3], [0.3, 0.5], [0.34, 0.75], [0.2, 1.0], [0.04, 1.3]], col.stone, 8);

  // Inside: the clock wall.
  const niche: P2[] = [[-1.95, 7.05], [1.95, 7.05], [1.95, 8.75], [1.75, 9.0], [-1.75, 9.0], [-1.95, 8.75]];
  const dome = Array.from({ length: 19 }, (_, k): P2 => { const t = (k / 18) * Math.PI; return [W * Math.cos(t), SPRING + RISE * Math.sin(t)]; });
  face(m.card, f, [[-W, -0.8], [W, -0.8], ...dome], [hole, niche], 0, col.white);
  sides(m.card, f, niche, -0.9, 0, col.trim, true);
  face(m.card, f, niche, [], -0.9, col.niche);
  outline(m.ink, f, niche, 0.01);
  outline(m.ink, f, hole, 0.01);
  outline(m.ink, f, hood(0, 2.3, 3.7), 0.012, false);
  truss(x, GATE + 0.12, z, false);
  // Diamond-pattern ledge with leaves.
  run(m.card, f, -2.15, 2.15, [[0, 6.42], [0.2, 6.46], [0.2, 6.96], [0.28, 7.02], [0, 7.05]], col.trim, m.ink);
  for (let k = 0; k < 9; k++) { const s = -2 + k * 0.45, d = 0.205; m.ink.line(at(f, s, 6.5, d), at(f, s + 0.225, 6.92, d)); m.ink.line(at(f, s + 0.225, 6.92, d), at(f, s + 0.45, 6.5, d)); face(m.card, f, disc(s + 0.225, 6.62, 0.07, 6), [], d + 0.002, col.leaf); }

  const zc = 10.55;
  block(m.card, f, disc(0, zc, 1.02, 28), 0, 0.05, col.wood);
  face(m.card, f, disc(0, zc, 0.96, 28), [], 0.055, col.sash);
  outline(m.ink, f, disc(0, zc, 0.6, 24), 0.06);
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6, bars = k % 3 === 0 ? [-0.05, 0, 0.05] : [-0.025, 0.025];
    for (const b of bars) m.ink.line(at(f, 0.65 * Math.cos(a) - b * Math.sin(a), zc + 0.65 * Math.sin(a) + b * Math.cos(a), 0.06), at(f, 0.9 * Math.cos(a) - b * Math.sin(a), zc + 0.9 * Math.sin(a) + b * Math.cos(a), 0.06));
  }
  return tableau(f, zc);
}

/** A bell that hangs from its crown at z. */
const bell = (f: Frame, s: number, z: number, r: number) => {
  const p = at(f, s, 0, -0.45).slice(0, 2) as Pt;
  turned(m.card, p, f.z + z - r * 1.7, [[r, 0], [r * 0.98, r * 0.12], [r * 0.72, r * 0.6], [r * 0.6, r * 1.2], [r * 0.35, r * 1.55], [0.02, r * 1.7]], col.bell, 12, m.ink, [0, 1]);
};

/** The four figures. Their striking arms are separate, so they can move. */
function tableau(f: Frame, zc: number) {
  const group = new Group(), hands = clockHands(f, zc, 0.09, 0.95);
  group.add(hands.group);
  bell(f, 0, 8.6, 0.42);
  for (const s of [-1.02, 1.12]) bell(f, s, 8.95, 0.2);
  const arms: { pivot: Group; who: number; way: number }[] = [];
  const cast = [ // from left to right: place, clothes, height, which way the bell is, which strokes are theirs
    { s: -1.5, c: col.robin, h: 1.5, way: 1, who: ROBIN, hair: col.tuck, belly: 1 },
    { s: -0.72, c: col.tuck, h: 1.2, way: 1, who: HOURS, hair: col.tuck, belly: 1.35 },
    { s: 0.72, c: col.richard, h: 1.35, way: -1, who: HOURS, hair: col.tuck, belly: 1.05 },
    { s: 1.52, c: col.gurth, h: 1.5, way: -1, who: GURTH, hair: col.bell, belly: 1.1 },
  ];
  for (const { s, c, h, way, who, hair, belly } of cast) {
    const p = at(f, s, 0, -0.45).slice(0, 2) as Pt, z = f.z + 7.05, k = h / 1.5;
    for (const e of [-0.08, 0.08]) drum(m.card, at(f, s + e, 0, -0.45).slice(0, 2) as Pt, z, z + 0.55 * k, 0.055, 0.075, c === col.tuck ? c : col.skin, 6);
    turned(m.card, p, z + 0.45 * k, [[0.22 * belly, 0], [0.15 * belly, 0.32 * k], [0.2 * belly, 0.62 * k], [0.07, 0.72 * k]], c, 8, m.ink, [0]);
    drum(m.card, at(f, s, 0, -0.43).slice(0, 2) as Pt, z + 0.76 * k, z + 0.82 * k, 0.17 * belly, 0.17 * belly, col.wood, 8);
    turned(m.card, p, z + 1.15 * k, [[0.05, 0], [0.105, 0.08], [0.11, 0.17], [0.07, 0.27]], col.skin, 8);
    turned(m.card, at(f, s, 0, -0.48).slice(0, 2) as Pt, z + 1.27 * k, [[0.12, 0], [0.12, 0.1], [0.05, 0.19]], hair, 8);
    // The arm: from the shoulder up towards the bell, with a hammer.
    const a = new Sheet(), pivot = new Group();
    drum(a, [0, 0], 0, 0.44 * k, 0.05, 0.04, c, 6);
    drum(a, [0, 0], 0.44 * k, 0.52 * k, 0.045, 0.045, col.skin, 6);
    drum(a, [0, 0], 0.5 * k, 0.66 * k, 0.018, 0.018, col.wood, 5);
    drum(a, [0, 0], 0.64 * k, 0.74 * k, 0.055, 0.055, col.wood, 6);
    pivot.add(new Mesh(a.mesh(), paper));
    const holder = place(f, s + way * 0.14, 7.05 + 1.02 * k, -0.36);
    holder.add(pivot);
    group.add(holder);
    arms.push({ pivot, who, way });
  }
  // Robin's bow, Richard's shield.
  outline(m.ink, f, Array.from({ length: 11 }, (_, k): P2 => { const t = (k / 10 - 0.5) * 2.4; return [-1.72 - 0.16 * Math.cos(t), 8.0 + 0.62 * Math.sin(t)]; }), -0.3, false);
  drum(m.card, at(f, -1.68, 0, -0.42).slice(0, 2) as Pt, f.z + 7.65, f.z + 8.0, 0.04, 0.045, col.robin, 6);
  block(m.card, f, [[0.98, 7.55], [1.08, 7.75], [1.08, 8.0], [0.88, 8.0], [0.88, 7.75]], -0.4, -0.34, col.sash);

  return {
    group,
    /** Sets the hands, and the arms if it is time to strike. True while they are moving. */
    set(now: Date): boolean {
      hands.set(now);
      const { striking, who, swing } = strike(now);
      for (const arm of arms) arm.pivot.rotation.z = -arm.way * (0.35 + (arm.who === who ? 0.6 * swing : 0));
      return striking;
    },
  };
}

const ROBIN = 0, GURTH = 1, HOURS = 2;
/** G sharp, F sharp, E and B for the quarters, and the E below for the hour, in Hz. */
const BELLS = [1661.2, 1480, 1318.5, 987.8, 659.3];
/** The five changes of the Westminster chime, and which of them each quarter plays. */
const CHANGES = [[0, 1, 2, 3], [2, 0, 1, 3], [2, 1, 0, 2], [0, 2, 1, 3], [3, 1, 0, 2]];
const QUARTERS: Record<number, number[]> = { 15: [0], 30: [1, 2], 45: [3, 4, 0], 0: [1, 2, 3, 4] };
const NOTE = 0.8, REST = 0.8, TOLL = 2.4; // seconds

/** Every stroke in this minute: the second when the hammer lands, the bell, and whose arm it is. */
export function strokes(now: Date) {
  const minute = now.getMinutes(), out: { at: number; bell: number; who: number }[] = [];
  let t = 0.5;
  for (const change of QUARTERS[minute] ?? []) {
    CHANGES[change].forEach((bell, k) => out.push({ at: t + k * NOTE, bell, who: k % 2 ? GURTH : ROBIN }));
    t += 4 * NOTE + REST;
  }
  if (minute === 0) for (let k = 0, n = now.getHours() % 12 || 12; k < n; k++) out.push({ at: t + 0.6 + k * TOLL, bell: 4, who: HOURS });
  return out;
}

/** What the figures do now. swing rises to 1 as the hammer lands, then falls back. */
export function strike(now: Date): { striking: boolean; who?: number; swing: number } {
  const all = strokes(now), t = now.getSeconds() + now.getMilliseconds() / 1000, end = (all.at(-1)?.at ?? -1) + NOTE / 2;
  const s = all.find((s) => Math.abs(t - s.at) < NOTE / 2);
  return { striking: t < end, who: s?.who, swing: s ? Math.cos(((t - s.at) / NOTE) * Math.PI) ** 2 : 0 };
}

/** Stone mouldings round an entrance. */
function archway(f: Frame) {
  for (const [r, d] of [[2.45, 0.1], [2.25, 0.18]] as const) { const o = hood(0, r, 3.7), i = hood(0, 2.05, 3.7); block(m.card, f, [...o, ...i.reverse()], 0, d, col.stone); outline(m.ink, f, hood(0, r, 3.7), d + 0.005, false); }
  for (const sg of [-1, 1]) { const s = sg > 0 ? 2.05 : -2.5; block(m.card, f, oblong(s, -1.5, s + 0.45, 3.5), 0, 0.12, col.wood); block(m.card, f, oblong(s - 0.04, 3.45, s + 0.49, 3.75), 0, 0.24, col.stone); }
}
/** A carved head in a roundel. */
function head(f: Frame, s: number, z: number) {
  block(m.card, f, disc(s, z, 0.27, 14), 0, 0.07, col.stone);
  outline(m.ink, f, disc(s, z, 0.27, 14), 0.075);
  block(m.card, f, [[s - 0.05, z - 0.17], [s + 0.05, z - 0.17], [s + 0.11, z], [s + 0.09, z + 0.14], [s - 0.09, z + 0.14], [s - 0.11, z]], 0.06, 0.15, col.stone);
}

/** Briggate end: tiers of pointed windows and a French pavilion roof. */
function east(x: Axis, font: Font) {
  const { out: f, in: back, z } = through(x, x.length - GATE, x.length, false, 14.4), W = x.h, hole = lancet(0, 2.05, -0.8, 3.7, 8), tint = { trim: col.stone, pane: col.pane, sash: col.sash };
  const low = [-1.2, 0, 1.2].map((s) => oblong(s - 0.44, 7.6, s + 0.44, 9.7)), high = [-1.2, 0, 1.2].map((s) => lancet(s, 0.44, 10.1, 11.4, 6));
  face(m.card, f, oblong(-W - 0.2, -1.5, W + 0.2, 14.4), [hole, ...low, ...high], 0, col.brick);
  low.forEach((h, k) => glaze(m, f, h, 0.44, 0, [], [9.0], tint, (k - 1) * 1.2));
  high.forEach((h, k) => { glaze(m, f, h, 0.44, 11.4, [], [11.3], tint, (k - 1) * 1.2); const o = hood((k - 1) * 1.2, 0.62, 11.4), i = hood((k - 1) * 1.2, 0.46, 11.4); block(m.card, f, [...o, ...i.reverse()], 0, 0.1, col.stone); outline(m.ink, f, o, 0.105, false); });
  for (const s of [-1.8, -0.6, 0.6, 1.8]) { const p = at(f, s, 0, 0.08).slice(0, 2) as Pt; drum(m.card, p, z + 7.5, z + 11.2, 0.09, 0.08, col.stone, 8); drum(m.card, p, z + 11.2, z + 11.42, 0.09, 0.17, col.stone, 8); }
  for (const y of [7.3, 9.85]) block(m.card, f, oblong(-2, y, 2, y + 0.18), 0, 0.12, col.stone);
  archway(f);
  sign(f, font);
  block(m.card, f, oblong(-2.3, 12.75, 2.3, 13.35), 0, 0.07, col.stone);
  outline(m.ink, f, oblong(-2.3, 12.75, 2.3, 13.35), 0.075);
  words(m.card, f, font, "THORNTON'S ARCADE", 0.4, 0, 12.9, 0.08, col.wood);

  // The plain inner face, up to the glass and above it.
  face(m.card, back, oblong(-W, -0.8, W, 14.4), [hole], 0, col.white);
  outline(m.ink, back, hole, 0.01);
  truss(x, x.length - GATE - 0.12, z, false);

  // Corbelled cornice and steep roof, on all four sides.
  const h = GATE / 2, box = (e: number): Pt[] => [x.p(x.length - GATE / 2 - h - e, -W - e), x.p(x.length - GATE / 2 + h + e, -W - e), x.p(x.length - GATE / 2 + h + e, W + e), x.p(x.length - GATE / 2 - h - e, W + e)];
  const tiers: [number, number, Color][] = [[0.02, 13.6, col.stone], [0.1, 14.0, col.stone], [0.45, 14.35, col.stone], [0.5, 14.75, col.stone], [0.35, 14.85, col.slate], [-1.65, 19.2, col.slate], [-1.5, 19.3, col.slate], [-1.5, 19.55, col.slate]];
  tiers.forEach(([e, y, k], i) => {
    const a = box(e), next = tiers[i + 1];
    a.forEach((p, j) => {
      const q = a[(j + 1) % 4];
      m.ink.line([...p, z + y], [...q, z + y]);
      if (!next) return;
      const b = box(next[0]), g = [[...p, z + y], [...q, z + y], [...b[(j + 1) % 4], z + next[1]], [...b[j], z + next[1]]], tone = i < 4 ? k : col.slate;
      m.card.tri(g[0], g[1], g[2], tone); m.card.tri(g[0], g[2], g[3], tone);
      m.ink.line(g[0], g[3]);
    });
  });
  m.card.cap([box(-1.5)], z + 19.55, col.slate);
  for (let j = 0; j < 4; j++) { // corbels
    const [p, q] = [box(0.05)[j], box(0.05)[(j + 1) % 4]], g = wall(p, q, z), n = Math.round(g.w / 0.5);
    for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n - 0.5) * g.w; block(m.card, g, lancet(s, 0.13, 13.75, 14.05, 3), 0, 0.34, col.stone); }
  }
  for (const p of box(-1.5)) turned(m.card, p, z + 19.5, [[0.09, 0], [0.05, 0.25], [0.1, 0.4], [0.01, 0.8]], col.slate, 6);
}

// --- The fronts either side ----------------------------------------------------------

function sideFronts(city: City) {
  const b = city.buildings.find((e) => e.name === "Thornton's Arcade");
  for (const [ring] of b?.polys ?? []) ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], f = wall(p, q, 0);
    if (f.w < 4) return;
    f.z = (ground(...p) + ground(...q)) / 2 + 0.1;
    if (f.n[0] > 0.9 && f.o[0] > -66) shop(f, true);
    else if (f.n[0] < -0.9 && f.o[0] < -133) { // Lands Lane: wide enough on one side for two
      const n = Math.round(f.w / 6.8), at2 = (t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let k = 0; k < n; k++) shop(wall(at2(k / n), at2((k + 1) / n), f.z), false);
    }
  });
}

/** Striped brick and stone over a dark shopfront. Briggate and Lands Lane have different windows. */
function shop(g: Wall, briggate: boolean) {
  const f: Wall = { ...g, o: at(g, 0, 0, 0.45).slice(0, 2) as Pt }, w = f.w / 2, top = briggate ? 12.2 : 10.9, tint = { trim: col.stone, pane: col.pane, sash: col.sash };
  face(m.card, f, oblong(-w, -2.5, w, 4.4), [], -0.05, col.wood);
  signs.add({ f, room: f.w - 0.8, size: 0.46, z: 3.72, d: 0.132, color: GILT, street: briggate ? "Briggate" : "Lands Lane" });
  const r = w - 0.45;
  for (const [a, b, lo] of [[-r, -0.65, 0.55], [-0.55, 0.55, 0.05], [0.65, r, 0.55]]) { face(m.card, f, oblong(a, lo, b, 3.1), [], -0.03, col.pane); outline(m.ink, f, oblong(a, lo, b, 3.1), -0.025); }
  run(m.card, f, -w, w, [[-0.05, 3.3], [0.12, 3.4], [0.12, 4.05], [0.34, 4.2], [0.34, 4.35], [0, 4.45]], col.wood, m.ink);
  for (const s of [-w, w - 0.3]) block(m.card, f, oblong(s, -2, s + 0.3, 4.2), -0.05, 0.2, col.wood);

  const one = [-1.25, 0, 1.25], u = Math.min(1.25, (w - 0.75) / 1.45), first = one.map((s) => oblong(s * (u / 1.25) - 0.5 * u, 4.95, s * (u / 1.25) + 0.5 * u, 7.35));
  const second = briggate ? one.map((s) => lancet(s * (u / 1.25) * 0.86, 0.42 * u, 8.15, 9.35, 6)) : [-2, -1, 0, 1, 2].map((s) => lancet(s * u * 0.88, 0.34 * u, 8.2, 9.3, 5));
  face(m.card, f, oblong(-w, 4.4, w, top), [...first, ...second], 0, col.brick);
  first.forEach((h, k) => glaze(m, f, h, 0.5, 0, [], [6.7], tint, one[k]));
  second.forEach((h) => { const c = (h[0][0] + h[1][0]) / 2, half = (h[1][0] - h[0][0]) / 2; glaze(m, f, h, half, 9.3, [], [9.2], tint, c); const o = hood(c, half + 0.13, briggate ? 9.35 : 9.3), i = hood(c, half + 0.01, briggate ? 9.35 : 9.3); block(m.card, f, [...o, ...i.reverse()], 0, 0.08, col.stone); });
  for (const [a, b] of [[4.62, 4.9], [7.4, 7.65], [7.95, 8.1]]) block(m.card, f, oblong(-w, a, w, b), 0, 0.07, col.stone);
  if (briggate) {
    const R = Math.min(2.5, w - 0.35), seg = (q: number) => Array.from({ length: 13 }, (_, k): P2 => { const x = 1 - k / 6; return [x * q, 9.75 + 1.35 * Math.sqrt(1 - (x * 0.94) ** 2) * (q / R)]; });
    block(m.card, f, [...seg(R), ...seg(R - 0.24).reverse()], 0, 0.16, col.stone);
    outline(m.ink, f, seg(R), 0.165, false);
    for (const sg of [-1, 1]) head(f, sg * 0.62 * u, 10.5);
  }
  run(m.card, f, -w, w, [[0, top - 0.25], [0.14, top - 0.2], [0.14, top], [0.42, top + 0.2], [0.42, top + 0.42], [0, top + 0.48]], col.stone, m.ink);
  if (briggate) { block(m.card, f, oblong(-w, top + 0.45, w, top + 1.2), -0.3, 0, col.brick, true); run(m.card, f, -w, w, [[0.08, top + 1.2], [0.08, top + 1.36], [-0.38, top + 1.36], [-0.38, top + 1.2]], col.stone, m.ink); }
  else { // pierced balustrade
    const n = Math.round(f.w / 0.62), holes = Array.from({ length: n }, (_, k) => lancet(((k + 0.5) / n - 0.5) * f.w, 0.17, top + 0.62, top + 0.85, 3));
    face(m.card, f, oblong(-w, top + 0.45, w, top + 1.3), holes, 0, col.stone); face(m.card, f, oblong(-w, top + 0.45, w, top + 1.3), holes, -0.16, col.stone, true);
    for (const h of holes) { sides(m.card, f, h, -0.16, 0, col.stone, true); outline(m.ink, f, h, 0.005); }
    run(m.card, f, -w, w, [[0.08, top + 1.3], [0.08, top + 1.42], [-0.24, top + 1.42], [-0.24, top + 1.3]], col.stone, m.ink);
  }
}
