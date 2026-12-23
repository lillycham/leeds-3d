// Three bridges over the Aire. The map gives their lines, the lidar their widths and the heights of their decks.
// Leeds Bridge, 1870-73, by W. H. Barlow and T. Dyne Steel, cast by John Butler of Stanningley: one iron arch between stone abutments, with scrolls and
// flowers in the spandrels, a parapet of rings and flowers, and the arms of the town in the middle of the east side (Wikipedia, the list entry).
// Crown Point Bridge, 1842, by George Leather & Son, cast by Booth & Co. of Sheffield: an iron arch of 120 feet with lattice spandrels, a Gothic parapet, and
// stone abutments with quatrefoil panels under lamps. It was widened in 1994-95 (the list entry, The Happy Pontist).
// Centenary Bridge, 1992-93, by Ove Arup & Partners: a main span of 43.3 m and a back span of 11.8 m, hung from a leaning A-frame of concrete 18.3 m tall,
// with slotted steel edge girders and wires for a parapet (The Happy Pontist, Geograph 135725). Colours follow photographs of 2018.
// Guessed: the size of the ironwork, how many ribs there are, and where the stays meet the deck.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { ribbon } from "./gothic.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, disc, face, type Frame, oblong, outline, type P2, run, turned, wall } from "./kit.ts";
import { UPPER } from "./river.ts";

type Wall = Frame & { w: number };
const col = {
  road: new Color("#ddd5c3"), pave: new Color("#ece3ce"), under: new Color("#a9a294"), stone: new Color("#bba985"), cap: new Color("#d2c39f"), lamp: new Color("#f3ecd8"),
  green: new Color("#b9c4ba"), lilac: new Color("#aeb0c0"), blue: new Color("#6d8db8"), flower: new Color("#efeadb"), shield: new Color("#d8b566"),
  red: new Color("#9a4a45"), dark: new Color("#7c3b39"), pink: new Color("#c98f82"), cream: new Color("#efe4d0"),
  white: new Color("#eceadf"), concrete: new Color("#d6cfbe"), wood: new Color("#a3917a"), steel: new Color("#a7a9a5"),
};
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

/** The deck as a line on the plan with a height at each length. Offsets are to the right of the way from a to b. */
class Deck {
  a: Pt; u: Pt; n: Pt; table: [number, number][];
  constructor(a: Pt, b: Pt, table: [s: number, z: number][]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.a = a; this.u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; this.n = [this.u[1], -this.u[0]]; this.table = table;
  }
  p(s: number, o: number): Pt { return [this.a[0] + this.u[0] * s + this.n[0] * o, this.a[1] + this.u[1] * s + this.n[1] * o]; }
  s([x, y]: Pt) { return (x - this.a[0]) * this.u[0] + (y - this.a[1]) * this.u[1]; }
  z(s: number) {
    const t = this.table, i = t.findIndex(([q]) => q >= s);
    if (i <= 0) return (i ? t.at(-1)! : t[0])[1];
    const [[p, y], [q, z]] = [t[i - 1], t[i]];
    return y + ((z - y) * (s - p)) / (q - p);
  }
  at(s: number, o: number, up = 0) { return [...this.p(s, o), this.z(s) + up]; }
  /** Upright faces along one side, looking away from the bridge. z is measured from the deck, s from `s0` in the way that the face runs. */
  side(s0: number, s1: number, o: number, right: boolean): Wall {
    const f = right ? wall(this.p(s0, o), this.p(s1, o), 0) : wall(this.p(s1, o), this.p(s0, o), 0), [a, b] = right ? [this.z(s0), this.z(s1)] : [this.z(s1), this.z(s0)];
    return { ...f, z: (a + b) / 2, k: (b - a) / f.w };
  }
  stops(s0: number, s1: number, step = 3) { const n = Math.max(1, Math.round((s1 - s0) / step)); return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n); }
}

/** The road over a bridge between two offsets, with pavements, and the floor to walk on. */
function top(d: Deck, s0: number, s1: number, o0: number, o1: number, pave: number, floors: Floor[], apart: boolean) {
  const st = d.stops(s0, s1), rows: [number, number, Color][] = pave ? [[o0, o0 + pave, col.pave], [o0 + pave, o1 - pave, col.road], [o1 - pave, o1, col.pave]] : [[o0, o1, col.pave]];
  for (let i = 1; i < st.length; i++) {
    const [a, b] = [st[i - 1], st[i]];
    for (const [x, y, c] of rows) { m.card.tri(d.at(a, x), d.at(a, y), d.at(b, y), c); m.card.tri(d.at(a, x), d.at(b, y), d.at(b, x), c); }
    if (pave) for (const o of [o0 + pave, o1 - pave]) m.ink.line(d.at(a, o, 0.01), d.at(b, o, 0.01));
    floors.push({ poly: [[d.p(a, o0), d.p(a, o1), d.p(b, o1), d.p(b, o0)]], apart, z: (x, y) => d.z(Math.max(a, Math.min(b, d.s([x, y])))) });
  }
}

/** What a walker cannot step over. */
function rail(d: Deck, s0: number, s1: number, o: number, rails: Cut[]) {
  const st = d.stops(s0, s1, 2);
  for (let i = 1; i < st.length; i++) rails.push([d.p(st[i - 1], o), d.p(st[i], o), (d.z(st[i - 1]) + d.z(st[i])) / 2]);
}

/** The line of an arch: its underside at length s. */
type Arch = { s0: number; s1: number; spring: number; crown: number };
const under = (a: Arch, s: number) => { const h = (a.s1 - a.s0) / 2, rise = a.crown - a.spring, R = (h * h + rise * rise) / (2 * rise), x = s - (a.s0 + a.s1) / 2; return a.crown - R + Math.sqrt(Math.max(0, R * R - x * x)); };

/** An iron rib between two offsets, seen from both sides and from below. */
function rib(d: Deck, a: Arch, o0: number, o1: number, deep: number, c: Color, edges = true, n = 20) {
  for (let i = 0; i < n; i++) {
    const [s, t] = [i, i + 1].map((k) => a.s0 + ((a.s1 - a.s0) * k) / n), [y, z] = [under(a, s), under(a, t)], q = (e: number, o: number, h: number) => [...d.p(e, o), h];
    m.card.tri(q(s, o1, y), q(t, o1, z), q(t, o1, z + deep), c); m.card.tri(q(s, o1, y), q(t, o1, z + deep), q(s, o1, y + deep), c);
    m.card.tri(q(t, o0, z), q(s, o0, y), q(s, o0, y + deep), c); m.card.tri(q(t, o0, z), q(s, o0, y + deep), q(t, o0, z + deep), c);
    m.card.tri(q(s, o0, y), q(t, o1, z), q(s, o1, y), c); m.card.tri(q(s, o0, y), q(t, o0, z), q(t, o1, z), c);
    m.card.tri(q(s, o0, y + deep), q(s, o1, y + deep), q(t, o1, z + deep), c); m.card.tri(q(s, o0, y + deep), q(t, o1, z + deep), q(t, o0, z + deep), c);
    if (edges) for (const o of [o0 - 0.005, o1 + 0.005]) for (const h of [0, deep]) m.ink.line(q(s, o, y + h), q(t, o, z + h));
  }
}

/** The underside of a deck, and the stone faces that the arch springs from. */
function below(d: Deck, a: Arch, o0: number, o1: number, thick: number) {
  const st = d.stops(a.s0, a.s1);
  for (let i = 1; i < st.length; i++) { const [s, t] = [st[i - 1], st[i]]; m.card.tri(d.at(s, o0, -thick), d.at(t, o1, -thick), d.at(s, o1, -thick), col.under); m.card.tri(d.at(s, o0, -thick), d.at(t, o0, -thick), d.at(t, o1, -thick), col.under); }
  for (const [f, s] of [[wall(d.p(a.s0, o1), d.p(a.s0, o0), 0), a.s0], [wall(d.p(a.s1, o0), d.p(a.s1, o1), 0), a.s1]] as const) {
    // A face that looks over the water.
    const g = { ...f, t: [-f.t[0], -f.t[1]] as Pt, n: [-f.n[0], -f.n[1]] as Pt }, z = d.z(s) - thick;
    face(m.card, g, oblong(-f.w / 2, UPPER - 0.5, f.w / 2, z), [], 0, col.stone);
    for (let y = UPPER + 0.4; y < z; y += 0.45) m.fine.line(at(g, -f.w / 2, y, 0.01), at(g, f.w / 2, y, 0.01));
  }
}

/** A lamp on a stand, with a glass globe. */
function lamp(p: Pt, z: number, c: Color, tall = 2.9) {
  turned(m.card, p, z, [[0.34, 0], [0.34, 0.25], [0.24, 0.35], [0.2, 0.8], [0.09, 1.15], [0.07, tall - 0.35], [0.16, tall - 0.25], [0.12, tall - 0.12]], c, 8, m.ink, [1, 3]);
  turned(m.card, p, z + tall - 0.12, [[0.12, 0], [0.27, 0.16], [0.3, 0.34], [0.22, 0.52]], col.lamp, 8);
  turned(m.card, p, z + tall + 0.4, [[0.27, 0], [0.12, 0.14], [0.04, 0.2], [0, 0.4]], c, 8);
}

export function riverBridges(names: string[]) {
  return (city: City, height: Height): Landmark => {
    m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
    const floors: Floor[] = [], rails: Cut[] = [], spots: Vector3[] = [];
    // The map also has a line for each pavement and cycle lane. They go with the bridge.
    for (const name of names) {
      const { line } = city.bridges.find((b) => b.name === name)!, a = line[0], b = line.at(-1)!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), near = name === "Centenary Bridge" ? 1 : name === "Leeds Bridge" ? 9 : 14;
      city.bridges = city.bridges.filter((o) => o.name !== name && !(!o.name && o.line.every(([x, y]) => Math.abs(((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / l) < near && Math.hypot(x - (a[0] + b[0]) / 2, y - (a[1] + b[1]) / 2) < l / 2 + 7)));
      spots.push(new Vector3((a[0] + b[0]) / 2, 2, -(a[1] + b[1]) / 2));
      ({ "Leeds Bridge": leeds, "Crown Point Bridge": crown, "Centenary Bridge": centenary })[name]!(height, floors, rails);
    }
    const body = new Mesh(m.card.mesh(), paper);
    body.castShadow = body.receiveShadow = true;
    const detail = new LineSegments(m.fine.edges(), fineInk);
    return {
      group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [], floors, rails,
      update(camera: PerspectiveCamera) { const reach = 60 / Math.tan((camera.fov * Math.PI) / 360); detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach); },
    };
  };
}

/** Stone walls at the end of a bridge: outside down to the ground, with a parapet that has two faces. `z` is the height of the parapet. */
function wing(d: Deck, s0: number, s1: number, o: number, right: boolean, height: Height, tall: number, floors = true, rails: Cut[] = []) {
  const st = d.stops(s0, s1, 4), sg = right ? 1 : -1;
  for (let i = 1; i < st.length; i++) {
    const f = d.side(st[i - 1], st[i], o, right), s = f.w / 2, foot = Math.min(...[st[i - 1], st[i]].map((q) => height(...d.p(q, o + sg * 1.5)) - d.z(q)), 0) - 1.2, low = Math.max(foot, UPPER - 0.5 - f.z - 0.3);
    block(m.card, f, oblong(-s, low, s, tall), -0.4, 0, col.stone, true);
    block(m.card, f, oblong(-s, tall, s, tall + 0.18), -0.48, 0.08, col.cap, true);
    run(m.card, f, -s, s, [[0, -0.3], [0.14, -0.2], [0.14, -0.04], [0, 0.02]], col.cap, m.ink, false);
    outline(m.ink, f, [[-s, tall + 0.18], [s, tall + 0.18]], 0.085, false);
    for (let z = low + 0.3; z < tall; z += 0.45) if (z < -0.35 || z > 0.1) m.fine.line(at(f, -s, z, 0.01), at(f, s, z, 0.01));
  }
  if (floors) rail(d, s0, s1, o - sg * 0.4, rails);
}

/** A big square pier of stone with a cap. */
function pier(d: Deck, s: number, o: number, half: number, low: number, tall: number) {
  const f = wall(d.p(s - half, o), d.p(s + half, o), d.z(s));
  for (const [z0, z1, e, c] of [[low - d.z(s), tall, 0, col.stone], [-0.3, -0.05, 0.12, col.cap], [tall, tall + 0.25, 0.14, col.cap], [tall + 0.25, tall + 0.5, -0.12, col.cap]] as const) {
    const r = oblong(-half - e, z0, half + e, z1);
    block(m.card, f, r, -half - e, half + e, c, true);
    outline(m.ink, f, r, half + e + 0.005); outline(m.ink, f, r, -half - e - 0.005);
  }
}

function leeds(height: Height, floors: Floor[], rails: Cut[]) {
  const d = new Deck([-24.1, -412.9], [-47.4, -367], [[-3, 2.05], [0, 2.2], [8, 2.45], [14, 2.62], [20, 2.85], [25, 3], [32, 2.95], [38, 2.82], [44, 2.7], [52, 2.62], [55, 2.6]]), O = 9, a: Arch = { s0: 5.5, s1: 43, spring: UPPER + 0.25, crown: 1.95 }, mid = (a.s0 + a.s1) / 2;
  top(d, -2, a.s0, -O + 0.1, O - 0.1, 3.2, floors, false); top(d, a.s0, a.s1, -O + 0.1, O - 0.1, 3.2, floors, true); top(d, a.s1, 53, -O + 0.1, O - 0.1, 3.2, floors, false);
  below(d, a, -O, O, 0.55);
  for (let k = 1; k < 7; k++) rib(d, a, -O + k * 2.57 - 0.12, -O + k * 2.57 + 0.12, 0.45, col.green, false, 14);
  for (const right of [true, false]) {
    const sg = right ? 1 : -1, o = sg * O;
    // The face of the arch: a lilac band with a moulding, then the spandrel.
    rib(d, a, right ? O - 0.25 : -O - 0.12, right ? O + 0.12 : -O + 0.25, 0.62, col.lilac);
    const flat = right ? wall(d.p(a.s0, o), d.p(a.s1, o), 0) : wall(d.p(a.s1, o), d.p(a.s0, o), 0), n = 20, to = (s: number) => (s - mid) * sg;
    for (let i = 0; i < n; i++) { const [s, t] = [i, i + 1].map((k) => a.s0 + ((a.s1 - a.s0) * k) / n), r: P2[] = [[to(s), under(a, s) + 0.5], [to(t), under(a, t) + 0.5], [to(t), d.z(t) - 0.2], [to(s), d.z(s) - 0.2]]; if (d.z(s) - 0.2 > under(a, s) + 0.5) face(m.card, flat, right ? r : r.reverse(), [], 0, col.green); }
    // Scrolls that shrink towards the crown, each round a flower.
    for (const end of [-1, 1]) for (let k = 0, s = 1.35; k < 9; k++) {
      const len = end < 0 ? a.s0 + s : a.s1 - s, lo = under(a, len) + 0.66, hi = d.z(len) - 0.42, r = Math.min(1.25, (hi - lo) / 2);
      if (r < 0.1) break;
      const c = to(len), z = (lo + hi) / 2 + (k % 2 ? -0.12 : 0.12) * r, loop = Array.from({ length: 15 }, (_, i): P2 => { const t = (i / 14) * Math.PI * 2.6 + (k % 2 ? 0 : Math.PI), e = r * (1 - i * 0.045); return [c + e * Math.cos(t), z + e * Math.sin(t) * (k % 2 ? 1 : -1)]; });
      ribbon(m.card, flat, loop, 0.09 * Math.min(1, r + 0.2), 0.06, col.flower);
      block(m.card, flat, disc(c, z, r * 0.3, 8), 0, 0.12, col.flower);
      outline(m.fine, flat, disc(c, z, r * 0.3, 8), 0.125);
      ribbon(m.card, flat, [[c - end * sg * r * 0.4, z + r * 0.75], [c - end * sg * r * 1.35, z - r * 0.35]], 0.08 * Math.min(1, r + 0.2), 0.05, col.flower);
      s += r * 1.95 + 0.12;
    }
    // Cornice and parapet, in panels that follow the deck.
    for (const [from, till] of [[a.s0, mid - 0.75], [mid + 0.75, a.s1]]) {
      const st = d.stops(from, till, 3.2);
      for (let i = 1; i < st.length; i++) {
        const f = d.side(st[i - 1], st[i], o, right), s = f.w / 2;
        run(m.card, f, -s, s, [[0, -0.42], [0.2, -0.25], [0.34, -0.15], [0.34, 0.02], [0.1, 0.06]], col.lilac, m.ink, false);
        block(m.card, f, oblong(-s, 0, s, 0.3), -0.2, 0.1, col.green, true);
        block(m.card, f, oblong(-s, 1.16, s, 1.26), -0.2, 0.1, col.green, true);
        block(m.card, f, oblong(-s, 1.26, s, 1.38), -0.24, 0.14, col.blue, true);
        m.ink.line(at(f, -s, 1.38, 0.145), at(f, s, 1.38, 0.145)); m.ink.line(at(f, -s, 0.3, 0.105), at(f, s, 0.3, 0.105));
        rings(f, s);
      }
    }
    // The middle: a panel with the arms on the east, a plaque on the west, and a lamp on top.
    const f = d.side(mid - 0.75, mid + 0.75, o, right);
    block(m.card, f, oblong(-0.75, -0.5, 0.75, 1.5), -0.45, 0.4, col.green, true);
    block(m.card, f, oblong(-0.9, 1.5, 0.9, 1.68), -0.58, 0.52, col.flower, true);
    block(m.card, f, [[-0.75, 1.68], [0.75, 1.68], [0.4, 1.95], [-0.4, 1.95]], -0.4, 0.34, col.flower, true);
    for (const r of [oblong(-0.75, -0.5, 0.75, 1.5), oblong(-0.9, 1.5, 0.9, 1.68)]) outline(m.ink, f, r, r[0][0] < -0.8 ? 0.525 : 0.405);
    if (right) arms(f); else { block(m.card, f, oblong(-0.58, 0.05, 0.58, 1.3), 0.4, 0.45, col.flower); outline(m.ink, f, oblong(-0.58, 0.05, 0.58, 1.3), 0.455); for (let z = 0.2; z < 1.2; z += 0.13) m.fine.line(at(f, -0.45, z, 0.455), at(f, 0.45, z, 0.455)); }
    lamp(at(f, 0, 0, -0.03).slice(0, 2) as Pt, f.z + 1.95, col.blue);
    for (const s of [a.s0 - 0.8, a.s1 + 0.8]) { pier(d, s, o - sg * 0.35, 0.85, UPPER - 0.5, 1.45); lamp(d.p(s, o - sg * 0.35), d.z(s) + 1.95, col.blue, 2.4); }
    wing(d, -2, a.s0 - 1.65, o, right, height, 1.2, true, rails); wing(d, a.s1 + 1.65, 48.5, o, right, height, 1.2, true, rails);
    rail(d, a.s0 - 1.65, a.s1 + 1.65, o - sg * 0.2, rails);
  }
}

/** Two rows of overlapping rings with a flower where they touch. */
function rings(f: Frame, half: number) {
  const n = Math.round((2 * half) / 0.4), step = (2 * half) / n, r = 0.2, at2 = (s: number, z: number, e: number, t: number): P2 => [s + e * Math.cos(t), z + e * Math.sin(t)], N = 8;
  for (let i = 0; i < n; i++) for (const z of [0.515, 0.945]) {
    const s = -half + (i + 0.5) * step;
    for (let k = 0; k < N; k++) { const [t, u] = [(k / N) * 2 * Math.PI, ((k + 1) / N) * 2 * Math.PI], q = [at2(s, z, r - 0.055, t), at2(s, z, r + 0.02, t), at2(s, z, r + 0.02, u), at2(s, z, r - 0.055, u)]; face(m.card, f, q, [], 0, col.green); face(m.card, f, q, [], -0.08, col.green, true); }
    for (const [d, back] of [[0.02, false], [-0.1, true]] as const) { const q: P2[] = [[s + step / 2 - 0.055, z], [s + step / 2, z - 0.055], [s + step / 2 + 0.055, z], [s + step / 2, z + 0.055]]; face(m.card, f, q, [], d, col.flower, back); if (z < 0.6) face(m.card, f, q.map(([x, y]): P2 => [x - step / 2, y + 0.215]), [], d, col.flower, back); }
    outline(m.fine, f, disc(s, z, r + 0.02, 8), 0.004);
  }
}

/** The arms of Leeds: a fleece under three stars, a crowned owl on each side, and one on top. */
function arms(f: Frame) {
  const D = 0.4, shield: P2[] = [[-0.26, 1.02], [-0.26, 0.62], [-0.15, 0.4], [0, 0.28], [0.15, 0.4], [0.26, 0.62], [0.26, 1.02]];
  block(m.card, f, shield, D, D + 0.07, col.blue);
  face(m.card, f, oblong(-0.26, 0.86, 0.26, 1.02), [], D + 0.08, col.cream);
  face(m.card, f, [[-0.15, 0.55], [0.13, 0.52], [0.15, 0.7], [-0.13, 0.72]], [], D + 0.08, col.shield);
  for (const s of [-0.16, 0, 0.16]) face(m.card, f, disc(s, 0.94, 0.045, 5), [], D + 0.09, col.shield);
  outline(m.ink, f, shield, D + 0.075);
  for (const [s, z, k] of [[-0.46, 0.4, 1], [0.46, 0.4, 1], [0, 1.08, 0.55]]) {
    const owl: P2[] = [[s - 0.09 * k, z], [s + 0.09 * k, z], [s + 0.15 * k, z + 0.25 * k], [s + 0.12 * k, z + 0.52 * k], [s, z + 0.58 * k], [s - 0.12 * k, z + 0.52 * k], [s - 0.15 * k, z + 0.25 * k]];
    block(m.card, f, owl, D, D + 0.08, col.flower);
    outline(m.ink, f, owl, D + 0.085);
    face(m.card, f, [[s - 0.08 * k, z + 0.6 * k], [s + 0.08 * k, z + 0.6 * k], [s + 0.1 * k, z + 0.7 * k], [s - 0.1 * k, z + 0.7 * k]], [], D + 0.03, col.shield);
    for (const e of [-0.05, 0.05]) outline(m.fine, f, disc(s + e * k, z + 0.44 * k, 0.035 * k, 6), D + 0.09);
  }
}

function crown(height: Height, floors: Floor[], rails: Cut[]) {
  const d = new Deck([414, -437.2], [437, -390], [[-42, 3.68], [-32, 4.04], [-24, 4.22], [-16, 4.37], [-8, 4.46], [0, 4.57], [8, 4.66], [20, 4.76], [30, 4.78], [38, 4.7], [46, 4.58], [54, 4.47], [62, 4.24], [70, 3.88], [78, 3.5], [84, 3.14]]), W = -13.4, E = 8.2, a: Arch = { s0: 8.6, s1: 45.2, spring: UPPER + 0.7, crown: 3.35 }, mid = (a.s0 + a.s1) / 2;
  top(d, -42, a.s0, W + 0.1, E - 0.1, 3, floors, false); top(d, a.s0, a.s1, W + 0.1, E - 0.1, 3, floors, true); top(d, a.s1, 84, W + 0.1, E - 0.1, 3, floors, false);
  below(d, a, W, E, 0.6);
  for (let k = 1; k < 9; k++) { const o = W + (k * (E - W)) / 9; rib(d, a, o - 0.13, o + 0.13, 0.55, col.dark, false, 14); }
  for (const right of [true, false]) {
    const sg = right ? 1 : -1, o = right ? E : W;
    rib(d, a, right ? E - 0.35 : W - 0.1, right ? E + 0.1 : W + 0.35, 0.72, col.red);
    const flat = right ? wall(d.p(a.s0, o), d.p(a.s1, o), 0) : wall(d.p(a.s1, o), d.p(a.s0, o), 0), to = (s: number) => (s - mid) * sg, panel = 22;
    // Long sunk panels in the rib, picked out in cream.
    for (let k = 0; k < panel; k++) { const [s, t] = [k + 0.12, k + 0.88].map((e) => a.s0 + ((a.s1 - a.s0) * e) / panel), r: P2[] = [[to(s), under(a, s) + 0.2], [to(t), under(a, t) + 0.2], [to(t), under(a, t) + 0.52], [to(s), under(a, s) + 0.52]]; ribbon(m.card, flat, [...r, r[0]], 0.035, 0.115, col.cream); }
    // The lattice, with a deep girder over it.
    const step = 0.95, hi = (s: number) => d.z(s) - 0.5, lo = (s: number) => under(a, s) + 0.7;
    for (let s = a.s0; s < a.s1 - 0.01; s += step) {
      const t = Math.min(a.s1, s + step);
      if (Math.min(hi(s) - lo(s), hi(t) - lo(t)) < 0.12) continue;
      const rows = Math.max(1, Math.round((hi(s) - lo(s)) / 1.15));
      for (let k = 0; k < rows; k++) {
        const z = (q: number, e: number) => lo(q) + ((hi(q) - lo(q)) * e) / rows;
        for (const [p, q] of [[z(s, k), z(t, k + 1)], [z(s, k + 1), z(t, k)]]) for (const back of [false, true]) {
          const [x0, x1] = [to(s), to(t)], l = Math.hypot(x1 - x0, q - p), n: P2 = [(-(q - p) / l) * 0.06, ((x1 - x0) / l) * 0.06];
          face(m.card, flat, [[x0 - n[0], p - n[1]], [x1 - n[0], q - n[1]], [x1 + n[0], q + n[1]], [x0 + n[0], p + n[1]]], [], back ? -0.1 : 0, col.red, back);
        }
        if (rows > 1 && k) block(m.card, flat, disc(to(s), z(s, k), 0.11, 6), -0.1, 0.05, col.pink, true);
      }
    }
    for (const [from, till] of [[a.s0, a.s1]]) {
      const st = d.stops(from, till, 3.05);
      for (let i = 1; i < st.length; i++) {
        const f = d.side(st[i - 1], st[i], o, right), s = f.w / 2;
        block(m.card, f, oblong(-s, -0.55, s, -0.03), -0.3, 0.06, col.red, true);
        run(m.card, f, -s, s, [[0.06, -0.2], [0.26, -0.08], [0.26, 0.06], [0, 0.1]], col.dark, m.ink, false);
        block(m.card, f, oblong(-s, 0, s, 0.2), -0.16, 0.05, col.dark, true);
        block(m.card, f, oblong(-s, 1.0, s, 1.2), -0.16, 0.05, col.red, true);
        block(m.card, f, oblong(-s, 1.2, s, 1.34), -0.22, 0.12, col.dark, true);
        m.ink.line(at(f, -s, 1.34, 0.125), at(f, s, 1.34, 0.125));
        mouchettes(f, s);
      }
    }
    // Stone piers with a quatrefoil in a lozenge, then plain walls that carry the road down.
    for (const [s, e] of [[a.s0 - 1.7, -1], [a.s1 + 1.7, 1]]) {
      const f = d.side(s - 1.7, s + 1.7, o, right), low = UPPER - 0.6 - f.z;
      block(m.card, f, oblong(-1.7, low, 1.7, 1.35), -0.6, 0.3, col.stone, true);
      block(m.card, f, oblong(-1.85, 1.35, 1.85, 1.62), -0.72, 0.44, col.cap, true);
      block(m.card, f, oblong(-1.8, -0.35, 1.8, -0.02), 0, 0.42, col.cap);
      outline(m.ink, f, oblong(-1.7, low, 1.7, 1.35), 0.305); outline(m.ink, f, oblong(-1.85, 1.35, 1.85, 1.62), 0.445);
      const c = -2.1, k: P2[] = [[-1.15, c], [0, c - 1.15], [1.15, c], [0, c + 1.15]];
      ribbon(m.card, f, [...k, k[0]], 0.08, 0.33, col.cap);
      for (const [x, y] of [[0.36, 0], [-0.36, 0], [0, 0.36], [0, -0.36]]) outline(m.ink, f, disc(x, c + y, 0.3, 10), 0.315);
      lamp(at(f, 0, 0, -0.15).slice(0, 2) as Pt, f.z + 1.62, col.dark, 3.1);
      if (e < 0) wing(d, -42, a.s0 - 3.4, o, right, height, 1.15, true, rails); else wing(d, a.s1 + 3.4, right ? 84 : 72, o, right, height, 1.15, true, rails);
    }
    rail(d, a.s0 - 3.4, a.s1 + 3.4, o - sg * 0.25, rails);
  }
  // Where the road runs out on to the bank there is a wall under its end.
  for (const [s, o0, o1, e] of [[-42, W, E, -1], [84, W, E, 1]]) {
    const f = e < 0 ? wall(d.p(s, o0), d.p(s, o1), d.z(s)) : wall(d.p(s, o1), d.p(s, o0), d.z(s));
    face(m.card, f, oblong(-f.w / 2, -6, f.w / 2, 0), [], 0, col.stone);
  }
}

/** Leaning pointed loops that weave past each other, as in late Gothic windows. */
function mouchettes(f: Frame, half: number) {
  const n = Math.round((2 * half) / 0.6), step = (2 * half) / n, z0 = 0.2, z1 = 1;
  for (let i = 0; i < n; i++) {
    const s = -half + i * step, up = i % 2 === 0, z = (t: number) => (up ? z0 + (z1 - z0) * t : z1 - (z1 - z0) * t);
    const wave = Array.from({ length: 6 }, (_, k): P2 => { const t = k / 5; return [s + step * (t + 0.16 * Math.sin(t * 2 * Math.PI)), z(t)]; }), leaf: P2[] = [[s, z(0.45)], [s + step * 0.3, z(0.72)], [s + step * 0.42, z(1)]];
    for (const [d, back] of [[0, false], [-0.09, true]] as const) for (const l of [wave, leaf]) for (let k = 1; k < l.length; k++) {
      const [a, b] = [l[k - 1], l[k]], g = Math.hypot(b[0] - a[0], b[1] - a[1]), q: P2 = [(-(b[1] - a[1]) / g) * 0.035, ((b[0] - a[0]) / g) * 0.035];
      face(m.card, f, [[a[0] - q[0], a[1] - q[1]], [b[0] - q[0], b[1] - q[1]], [b[0] + q[0], b[1] + q[1]], [a[0] + q[0], a[1] + q[1]]], [], d, col.cream, back);
    }
    block(m.card, f, oblong(s - 0.025, z0, s + 0.025, z1), -0.12, 0.012, col.red, true);
  }
}

function centenary(height: Height, floors: Floor[], rails: Cut[]) {
  const A: Pt = [216.9, -375.1], B: Pt = [234.6, -327.4], d = new Deck(A, B, [[-13, 0.42], [-10, 0.72], [-4, 1.35], [0, 1.68], [6, 2.2], [12, 2.72], [20, 3.25], [28, 3.6], [34, 3.68], [40, 3.6], [46, 3.38], [51, 3.08]]), O = 1.45, D = 0.5;
  // The south end is a ramp of brick and stone, up to the back of the span.
  top(d, -13, -4, -O, O, 0, floors, false); top(d, -4, 51, -O, O, 0, floors, true);
  for (const right of [true, false]) {
    const f = d.side(-13, -4, right ? O : -O, right), s = f.w / 2, out: P2[] = [[-s, -2.4], [s, -2.4], [s, 0.45], [-s, 0.45]];
    block(m.card, f, out, -0.18, 0.12, col.stone, true); outline(m.ink, f, out, 0.125);
    beam(m.card, at(f, -s, 1.05, 0), at(f, s, 1.05, 0), 0.05, col.steel);
    for (let k = 0; k <= 5; k++) beam(m.card, at(f, -s + (k * f.w) / 5, 0.45, 0), at(f, -s + (k * f.w) / 5, 1.05, 0), 0.035, col.steel);
    rail(d, -13, 51, (right ? 1 : -1) * (O - 0.1), rails);
  }
  const end = wall(d.p(-4, O), d.p(-4, -O), 0);
  face(m.card, { ...end, n: [-end.n[0], -end.n[1]], t: [-end.t[0], -end.t[1]] }, oblong(-end.w / 2, -1.5, end.w / 2, 1.3), [], 0, col.stone);
  const st = d.stops(-4, 51, 2.5);
  for (let i = 1; i < st.length; i++) {
    const [a, b] = [st[i - 1], st[i]];
    m.card.tri(d.at(a, -O, -0.3), d.at(b, O, -0.3), d.at(a, O, -0.3), col.steel); m.card.tri(d.at(a, -O, -0.3), d.at(b, -O, -0.3), d.at(b, O, -0.3), col.steel);
    for (const right of [true, false]) {
      // The girder has a slot in each bay, just over its rounded foot.
      const f = d.side(a, b, right ? O + 0.18 : -O - 0.18, right), s = f.w / 2, slot = oblong(-s + 0.45, -0.1, s - 0.45, 0.02);
      face(m.card, f, oblong(-s, -0.42, s, D), [slot], 0, col.white); face(m.card, f, oblong(-s, -0.42, s, D), [slot], -0.22, col.white, true);
      face(m.card, f, slot, [], -0.1, col.under);
      run(m.card, f, -s, s, [[-0.22, -0.5], [0, -0.5], [0.13, -0.38], [0.13, -0.2], [0, -0.1]], col.white, undefined, false);
      face(m.card, { ...f, n: f.n }, oblong(-s, -0.5, s, -0.42), [], -0.22, col.white, true);
      run(m.card, f, -s, s, [[0, D], [-0.22, D]], col.white, m.ink, false);
      m.ink.line(at(f, -s, -0.38, 0.135), at(f, s, -0.38, 0.135)); outline(m.ink, f, slot, 0.006);
      block(m.card, f, oblong(-s - 0.05, D, -s + 0.05, 1.12), -0.2, -0.05, col.white, true);
      block(m.card, f, oblong(-s, 1.12, s, 1.2), -0.2, -0.04, col.wood, true);
      for (let z = D + 0.1; z < 1.1; z += 0.105) m.ink.line(at(f, -s, z, -0.12), at(f, s, z, -0.12));
    }
  }
  // The mast: two legs lean together, and both lean away from the river.
  const M = 7.6, foot = height(...d.p(M, 0)), tip = 18.3, lean = 2.1;
  for (const sg of [-1, 1]) {
    const a = [...d.p(M, sg * 2.9), foot - 0.4], b = [...d.p(M - lean, sg * 0.42), foot + tip];
    leg(a, b, 0.48, 0.3);
    turned(m.card, d.p(M, sg * 2.9), foot, [[1.05, -0.5], [1.05, 0.35], [0.5, 0.45]], col.concrete, 4, m.ink, [1], true, Math.atan2(d.u[1], d.u[0]) + Math.PI / 4);
    const hang = (k: number) => [...d.p(M - lean * k, sg * (2.9 + (0.42 - 2.9) * k)), foot + tip * k];
    for (const [s, k] of [[41, 0.965], [22.5, 0.86], [-2.5, 0.965], [0.4, 0.86]]) beam(m.card, d.at(s, sg * (O + 0.3), 0.15), hang(k), 0.045, col.white);
    for (const s of [41, 22.5, -2.5, 0.4]) turned(m.card, d.p(s, sg * (O + 0.25)), d.z(s) - 0.05, [[0.2, 0], [0.2, 0.25], [0.08, 0.4]], col.white, 6);
  }
  for (const k of [0.8, 0.95]) { const q = (sg: number) => [...d.p(M - lean * k, sg * (2.9 + (0.42 - 2.9) * k)), foot + tip * k]; beam(m.card, q(-1), q(1), 0.14, col.steel); }
  // The north end goes on as a walk between two buildings, down to the level of the street.
  const n = new Deck([234.6, -327.4], [235.3, -308], [[0, 3.08], [4, 2.95], [9, 2.4], [14, 1.75], [18.5, 1.16]]);
  top(n, 0.6, 18.5, -1.3, 1.3, 0, floors, true);
  const joint: Pt[] = [d.p(51, O), n.p(0.6, 1.3), n.p(0.6, -1.3), d.p(51, -O)];
  m.card.cap([joint], 3.07, col.pave);
  floors.push({ poly: [joint], z: 3.07, apart: true });
  rails.push([joint[0], joint[1], 3.07], [joint[2], joint[3], 3.07]);
  for (const right of [true, false]) {
    const o = right ? 1.3 : -1.3, sg = right ? 1 : -1, ss = n.stops(0.6, 18.5, 3);
    for (let i = 1; i < ss.length; i++) {
      const f = n.side(ss[i - 1], ss[i], o, right), s = f.w / 2;
      block(m.card, f, oblong(-s, -3.6, s, 0.12), -0.12, 0.1, col.stone, true);
      m.ink.line(at(f, -s, 0.12, 0.105), at(f, s, 0.12, 0.105));
      beam(m.card, at(f, -s, 1.08, 0), at(f, s, 1.08, 0), 0.05, col.steel);
      for (const x of [-s, 0]) beam(m.card, at(f, x, 0.1, 0), at(f, x, 1.08, 0), 0.03, col.steel);
      for (const z of [0.4, 0.7]) m.ink.line(at(f, -s, z, 0), at(f, s, z, 0));
    }
    rail(n, 0.6, 18.5, o - sg * 0.1, rails);
  }
  const face0 = wall(d.p(51, -O - 0.3), d.p(51, O + 0.3), 0);
  face(m.card, face0, oblong(-face0.w / 2, UPPER - 0.4, face0.w / 2, 2.8), [], -0.01, col.stone, true);
  face(m.card, face0, oblong(-face0.w / 2, UPPER - 0.4, face0.w / 2, 2.8), [], 0, col.stone);
}

/** A square leg that gets thinner towards its top. */
function leg(a: number[], b: number[], r0: number, r1: number) {
  const ring = (p: number[], r: number): Pt[] => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]): Pt => [p[0] + x * 0.94 - y * 0.35, p[1] + x * 0.35 + y * 0.94]), [lo, hi] = [ring(a, r0), ring(b, r1)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.card.tri([...lo[i], a[2]], [...lo[j], a[2]], [...hi[j], b[2]], col.concrete); m.card.tri([...lo[i], a[2]], [...hi[j], b[2]], [...hi[i], b[2]], col.concrete); m.ink.line([...lo[i], a[2]], [...hi[i], b[2]]); m.ink.line([...hi[i], b[2]], [...hi[j], b[2]]); }
  m.card.cap([hi], b[2], col.concrete);
}
