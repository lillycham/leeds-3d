// The Marsh Lane viaduct, 1869: the North Eastern Railway's line through the middle of the town.
// The line comes from the map; the width and the level deck come from the lidar.
// Network Rail numbers the parts: a bridge over Call Lane, arches 23 to 27, a bridge over Crown Street, arches 28 to 43,
// a bridge over Kirkgate, then arch 44 on. The bridges follow photographs: rough stone abutments under brick piers,
// brown girders with a pale band, and stripes where lorries hit them.
// Guessed: the size of each arch, what fills the closed ones, which are open apart from those with a street in them, and the masts.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, disc, face, type Frame, oblong, outline, type P2, sides, wall } from "./kit.ts";
import { FROM, NORTH, SOUTH, TO, TRACK, TRACKS } from "./railway.ts";
import { GILT, Signs } from "./signs.ts";

const col = {
  brick: new Color("#b98774"), inner: new Color("#a87765"), infill: new Color("#c4998a"), stone: new Color("#cdbb97"), cap: new Color("#dccdae"), ring: new Color("#a06f5f"),
  iron: new Color("#7d5247"), under: new Color("#6a4d44"), pale: new Color("#ece6d8"), black: new Color("#4a4036"), yellow: new Color("#dcc163"), red: new Color("#b2564d"),
  ballast: new Color("#c9bfae"), sleeper: new Color("#a89c8a"), rail: new Color("#7c756b"), steel: new Color("#b4b3ab"), pane: new Color("#87908c"),
  doors: ["#5f6f63", "#5b5148", "#6f7c88", "#8a5a50"].map((c) => new Color(c)),
};

/** Heights above the lowest point of the city: the deck, the wall under the string course, the parapet, the underside of the girders. */
const DECK = 11.1, WALL = 10.7, PARAPET = 12.1, SOFFIT = 9.6;

type Kind = "pier" | "abutment" | "open" | "closed" | "bridge";
/** One piece of the viaduct. The slants lean its ends, for a street that goes under at an angle. */
type Piece = { kind: Kind; s0: number; s1: number; lean0: number; lean1: number };

function pieces(): Piece[] {
  const out: Piece[] = [], add = (kind: Kind, s1: number, lean1 = 0) => { const p = out.at(-1); out.push({ kind, s0: p?.s1 ?? FROM, s1, lean0: p?.lean1 ?? 0, lean1 }); };
  const arches = (n: number, to: number, open: number[] = []) => { const s = out.at(-1)!.s1; for (let k = 1; k <= n; k++) add(open.includes(k) ? "open" : "closed", s + ((to - s) * k) / n); };
  add("pier", 21); add("abutment", 23);
  add("bridge", 35); add("abutment", 37); // Call Lane
  arches(5, 87);
  add("abutment", 92, 3.8); add("bridge", 107, 3.8); add("abutment", 112); // Crown Street
  arches(8, 181.6, [8]); // Assembly Street goes through the last of these
  arches(8, 258);
  add("abutment", 264, -4.2); add("bridge", 277, -4.2); add("abutment", 283); // Kirkgate
  add("pier", 287.5);
  add("open", 296.5); // Cross York Street
  add("pier", TO);
  return out;
}

let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

export function viaduct(city: City, height: Height, roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const signs = new Signs(city, roman), solids: Poly[] = [], all = pieces();
  all.forEach((p, i) => {
    const e = ends(p), foot = Math.min(...[e.n0, e.n1, e.s0, e.s1].map((q) => height(...q))) - 1.5;
    if (p.kind !== "open" && p.kind !== "bridge") solids.push([[e.s0, e.s1, e.n1, e.n0]]);
    const fronts = [wall(e.s0, e.s1, 0), wall(e.n1, e.n0, 0)];
    m.card.cap([[e.s0, e.s1, e.n1, e.n0]], DECK, col.ballast);
    if (p.kind === "bridge") { bridge(e, fronts, foot); return; }
    fronts.forEach((f, side) => {
      const mid = at(f, 0, 0) as unknown as Pt, ground = height(mid[0], mid[1]);
      if (p.kind === "open" || p.kind === "closed") {
        const hole = opening(f.w, foot);
        face(m.card, f, [[-f.w / 2, foot], ...hole, [f.w / 2, foot], [f.w / 2, WALL], [-f.w / 2, WALL]], [], 0, col.brick);
        outline(m.ink, f, hole, 0.01, false);
        archRing(f);
        if (p.kind === "closed") filling(f, hole, ground, i * 2 + side, signs);
      } else face(m.card, f, oblong(-f.w / 2, foot, f.w / 2, WALL), [], 0, p.kind === "pier" ? col.brick : col.stone);
      if (p.kind === "abutment") buttress(f, foot, all[i + 1]?.kind === "bridge" === (side === 0) ? 1 : -1);
      top(f);
    });
    if (p.kind === "open") { barrel(e, foot); solids.push(...legs(e, height)); }
  });
  // The cut ends, at the edge of the board.
  for (const [a, b] of [[ends(all[0]).n0, ends(all[0]).s0], [ends(all.at(-1)!).s1, ends(all.at(-1)!).n1]]) {
    const f = wall(a, b, 0);
    const w = f.w / 2;
    face(m.card, f, oblong(-w, Math.min(height(...a), height(...b)) - 1.5, w, WALL), [], 0, col.inner);
    face(m.card, f, oblong(-w + 0.4, WALL, w - 0.4, DECK), [], 0, col.inner); // between the ends of the parapets
  }
  tracks();

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const spots = [40, 120, 200, 280].map((s) => { const p = TRACK.at(s, 2.5); return new Vector3(p[0], 8, -p[1]); });
  return {
    group: new Group().add(body, signs.mesh(), new LineSegments(m.ink.edges(), ink), detail), solids, floors: [], signs: signs.all,
    update(camera: PerspectiveCamera) {
      const reach = 60 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

type Ends = { n0: Pt; n1: Pt; s0: Pt; s1: Pt };
/** The four corners of a piece on the plan: north and south, west (0) and east (1). */
const ends = (p: Piece): Ends => ({ n0: TRACK.at(p.s0 + p.lean0, NORTH), n1: TRACK.at(p.s1 + p.lean1, NORTH), s0: TRACK.at(p.s0 - p.lean0, SOUTH), s1: TRACK.at(p.s1 - p.lean1, SOUTH) });

/** Half the width of the arch in a wall this wide, and where it springs. */
const size = (w: number) => ({ half: w / 2 - 0.8, spring: 10.15 - (w / 2 - 0.8) });

/** The edge of the arch, from its left foot over the top to its right foot. */
function opening(w: number, foot: number): P2[] {
  const { half, spring } = size(w), n = 14;
  return [[-half, foot], ...Array.from({ length: n + 1 }, (_, i): P2 => { const a = Math.PI * (1 - i / n); return [half * Math.cos(a), spring + half * Math.sin(a)]; }), [half, foot]];
}

/** Three rings of brick, drawn as one band that stands out a little. */
function archRing(f: Frame & { w: number }) {
  const { half, spring } = size(f.w), n = 14, R = 0.4;
  for (let i = 0; i < n; i++) {
    const p = (r: number, k: number): P2 => { const a = (Math.PI * k) / n; return [r * Math.cos(a), spring + r * Math.sin(a)]; };
    face(m.card, f, [p(half, i), p(half + R, i), p(half + R, i + 1), p(half, i + 1)], [], 0.02, col.ring);
    m.ink.line(at(f, ...p(half + R, i), 0.025), at(f, ...p(half + R, i + 1), 0.025));
  }
  for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? oblong(half, spring - 0.25, f.w / 2, spring) : oblong(-f.w / 2, spring - 0.25, -half, spring), 0, 0.08, col.cap);
}

/** What an open arch stands on, and the edges where it is too low to jump under. */
function legs(e: Ends, height: Height): Poly[] {
  const f = wall(e.s0, e.s1, 0), g = wall(e.n1, e.n0, 0), p = (f: Frame, s: number) => at(f, s, 0).slice(0, 2) as Pt, clear = (f: Frame & { w: number }) => { const { half, spring } = size(f.w), up = Math.max(0, height(f.o[0], f.o[1]) + 2.8 - spring); return Math.sqrt(half ** 2 - Math.min(up, half * 0.9) ** 2); }, a = clear(f), b = clear(g);
  return [[[e.s0, p(f, -a), p(g, b), e.n0]], [[p(f, a), e.s1, e.n1, p(g, -b)]]];
}

/** The inside of an arch that goes right through. */
function barrel(e: Ends, foot: number) {
  const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const [ws, wn] = [Math.hypot(e.s1[0] - e.s0[0], e.s1[1] - e.s0[1]), Math.hypot(e.n1[0] - e.n0[0], e.n1[1] - e.n0[1])];
  const south = opening(ws, foot).map(([s, z]) => [...lerp(e.s0, e.s1, 0.5 + s / ws), z]), north = opening(wn, foot).map(([s, z]) => [...lerp(e.n0, e.n1, 0.5 + s / wn), z]);
  for (let i = 1; i < south.length; i++) {
    const [a, b, c, d] = [south[i - 1], south[i], north[i], north[i - 1]];
    m.card.tri(a, c, b, col.inner);
    m.card.tri(a, d, c, col.inner);
  }
}

/** A closed arch: brick set back, a pair of doors, and a half-round window over them. */
function filling(f: Frame & { w: number }, hole: P2[], ground: number, seed: number, signs: Signs) {
  const { half, spring } = size(f.w), D = -0.5, door = ground + 2.5, sill = Math.max(spring, door + 0.9), r = Math.min(half * 0.62, 9.7 - sill);
  sides(m.card, f, [...hole].reverse(), D, 0, col.inner, true);
  const light: P2[] = Array.from({ length: 11 }, (_, i): P2 => [r * Math.cos((Math.PI * i) / 10), sill + r * Math.sin((Math.PI * i) / 10)]);
  face(m.card, f, [...hole].reverse(), [], D, col.infill);
  if (r > 0.5) {
    face(m.card, f, light, [], D + 0.02, col.pane);
    outline(m.ink, f, light, D + 0.03);
    for (const k of [3, 5, 7]) m.fine.line(at(f, 0, sill, D + 0.03), at(f, ...light[k], D + 0.03));
  }
  const paint = col.doors[(seed * 7) % 4], wide = 1.3;
  block(m.card, f, oblong(-wide, ground - 0.8, wide, door), D, D + 0.06, paint);
  outline(m.ink, f, oblong(-wide, ground - 0.8, wide, door), D + 0.065);
  m.ink.line(at(f, 0, ground - 0.5, D + 0.065), at(f, 0, door, D + 0.065));
  for (const s of [-0.98, 0.32]) outline(m.fine, f, oblong(s, ground + 1.2, s + 0.66, door - 0.25), D + 0.065);
  // A window on each side, where the arch leaves room.
  const high = ground + 2.1, out = Math.sqrt(Math.max(0, half ** 2 - Math.max(0, high - spring) ** 2)) - 0.45;
  if (out > wide + 0.7) for (const sg of [-1, 1]) {
    const o = sg > 0 ? oblong(wide + 0.2, ground + 0.8, out, high) : oblong(-out, ground + 0.8, -wide - 0.2, high);
    face(m.card, f, o, [], D + 0.02, col.pane);
    outline(m.ink, f, o, D + 0.03);
  }
  signs.add({ f, room: 3.6, size: 0.42, z: door + 0.45, d: D + 0.08, color: GILT, board: { h: 0.6, color: col.black } });
}

/** String course, parapet and coping. */
function top(f: Frame & { w: number }) {
  const w = f.w / 2;
  block(m.card, f, oblong(-w, WALL, w, WALL + 0.25), -0.4, 0.1, col.cap);
  block(m.card, f, oblong(-w, WALL + 0.25, w, PARAPET), -0.4, 0, col.brick, true);
  block(m.card, f, oblong(-w, PARAPET, w, PARAPET + 0.14), -0.47, 0.07, col.cap, true);
  for (const [z, d] of [[WALL, 0.1], [WALL + 0.25, 0.1], [PARAPET, 0.07], [PARAPET + 0.14, 0.07]]) m.ink.line(at(f, -w, z, d), at(f, w, z, d));
}

/** The stone pier beside a bridge, with a brick one on top. `end` is the side that the bridge is on. */
function buttress(f: Frame & { w: number }, foot: number, end: number) {
  const W = 1.5, OUT = 0.03, a = end > 0 ? f.w / 2 - W : -f.w / 2 - OUT, b = a + W + OUT; // a little proud of the wall under the bridge
  block(m.card, f, oblong(a, foot, b, 10), -0.2, 0.3, col.stone);
  block(m.card, f, oblong(a - 0.06, 10, b + 0.06, 10.35), -0.2, 0.4, col.cap);
  block(m.card, f, oblong(a, 10.35, b, 12.7), -0.55, 0.3, col.brick, true);
  block(m.card, f, oblong(a - 0.08, 12.7, b + 0.08, 12.95), -0.63, 0.38, col.cap, true);
  outline(m.ink, f, oblong(a, foot, b, 10), 0.31);
  outline(m.ink, f, oblong(a - 0.06, 10, b + 0.06, 10.35), 0.41);
  outline(m.ink, f, oblong(a, 10.35, b, 12.7), 0.31);
  outline(m.ink, f, oblong(a - 0.08, 12.7, b + 0.08, 12.95), 0.39);
  // Rough courses of stone, on the pier and on the wall behind it.
  for (let z = foot + 0.5, k = 0; z < 9.9; z += 0.5, k++) {
    m.fine.line(at(f, a, z, 0.31), at(f, b, z, 0.31));
    const j = a + (k % 2 ? 0.5 : 0.95);
    m.fine.line(at(f, j, z, 0.31), at(f, j, Math.min(10, z + 0.5), 0.31));
  }
}

function bridge(e: Ends, fronts: (Frame & { w: number })[], foot: number) {
  // The faces of the two abutments, under the deck.
  for (const f of [wall(e.s0, e.n0, 0), wall(e.n1, e.s1, 0)]) {
    face(m.card, f, oblong(-f.w / 2, foot, f.w / 2, WALL), [], 0, col.stone);
    for (let z = foot + 0.5; z < SOFFIT; z += 0.5) m.fine.line(at(f, -f.w / 2, z, 0.01), at(f, f.w / 2, z, 0.01));
  }
  m.card.cap([[e.s0, e.s1, e.n1, e.n0]], SOFFIT + 0.3, col.under, true);
  const cross = Math.floor(fronts[0].w / 1.5);
  for (let k = 1; k < cross; k++) {
    const t = k / cross, p = (a: Pt, b: Pt) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, SOFFIT + 0.2];
    beam(m.card, p(e.s0, e.s1), p(e.n0, e.n1), 0.1, col.iron);
  }
  for (const f of fronts) {
    const w = f.w / 2;
    block(m.card, f, oblong(-w, SOFFIT, w, DECK + 0.25), -0.25, 0, col.iron, true);
    block(m.card, f, oblong(-w, SOFFIT, w, SOFFIT + 0.1), -0.35, 0.14, col.iron, true);
    block(m.card, f, oblong(-w, DECK + 0.25, w, DECK + 0.33), -0.35, 0.14, col.iron, true);
    face(m.card, f, oblong(-w, 10.55, w, DECK + 0.1), [], 0.015, col.pale);
    for (const [z, d] of [[SOFFIT, 0.14], [SOFFIT + 0.1, 0.14], [10.55, 0.02], [DECK + 0.1, 0.02], [DECK + 0.33, 0.14]]) m.ink.line(at(f, -w, z, d), at(f, w, z, d));
    // Stripes in the middle, and the height that fits.
    const S = 2.6, n = 13, step = (2 * S) / n, z0 = SOFFIT + 0.14, z1 = z0 + 0.5;
    block(m.card, f, oblong(-S - 0.02, z0 - 0.02, S + 0.02, z1 + 0.02), 0, 0.1, col.black);
    for (let k = 0; k < n; k += 2) { const s = -S + k * step, lean = Math.min(0.3, S - s - step); face(m.card, f, [[s, z0], [s + step, z0], [s + step + lean, z1], [s + lean, z1]], [], 0.11, col.yellow); }
    for (let s = -w + 0.7; s < w - 0.4; s += 1.3) if (Math.abs(s) > S + 0.2) block(m.card, f, oblong(s - 0.05, SOFFIT + 0.1, s + 0.05, 10.5), 0, 0.12, col.iron);
    block(m.card, f, disc(-S - 0.75, 10.35, 0.42, 20), 0.12, 0.17, col.red);
    face(m.card, f, disc(-S - 0.75, 10.35, 0.31, 20), [], 0.18, col.pale);
    outline(m.ink, f, disc(-S - 0.75, 10.35, 0.42, 20), 0.18);
    // The handrail.
    for (let k = 0, posts = Math.round(f.w / 1.5); k <= posts; k++) { const s = -w + 0.05 + ((f.w - 0.1) * k) / posts; beam(m.card, at(f, s, DECK + 0.33, -0.05), at(f, s, 12.45, -0.05), 0.035, col.iron); }
    for (const z of [11.8, 12.12, 12.45]) beam(m.card, at(f, -w, z, -0.05), at(f, w, z, -0.05), 0.03, col.iron);
  }
}

/** Rails, sleepers, masts and wires. */
function tracks() {
  const on = (s: number, d: number, z: number) => [...TRACK.at(s, d), z];
  for (const mid of TRACKS) {
    for (let s = FROM + 0.4; s < TO - 0.4; s += 0.75) m.card.cap([[TRACK.at(s - 0.13, mid + 1.25), TRACK.at(s + 0.13, mid + 1.25), TRACK.at(s + 0.13, mid - 1.25), TRACK.at(s - 0.13, mid - 1.25)]], DECK + 0.05, col.sleeper);
    const stops = [FROM, ...TRACK.bends(FROM, TO), TO];
    for (const d of [mid - 0.72, mid + 0.72]) for (let i = 1; i < stops.length; i++) beam(m.card, on(stops[i - 1] + 1e-4, d, DECK + 0.14), on(stops[i] - 1e-4, d, DECK + 0.14), 0.045, col.rail);
  }
  const masts = [48, 88, 134, 180, 224, 260, 290];
  for (const s of masts) {
    const a = NORTH + 0.7, b = SOUTH - 0.7;
    for (const d of [a, b]) beam(m.card, on(s, d, DECK), on(s, d, DECK + 6.4), 0.13, col.steel);
    for (const z of [5.8, 6.4]) beam(m.card, on(s, a, DECK + z), on(s, b, DECK + z), 0.06, col.steel);
    for (let k = 0; k < 8; k++) beam(m.card, on(s, a + ((b - a) * k) / 8, DECK + (k % 2 ? 6.4 : 5.8)), on(s, a + ((b - a) * (k + 1)) / 8, DECK + (k % 2 ? 5.8 : 6.4)), 0.035, col.steel);
    for (const d of TRACKS) beam(m.card, on(s, d, DECK + 4.7), on(s, d, DECK + 5.8), 0.035, col.steel);
  }
  // The upper wire sags between the masts and holds the lower one level.
  const spans = [FROM, ...masts, TO];
  for (const d of TRACKS) for (let i = 1; i < spans.length; i++) {
    const [p, q] = [spans[i - 1], spans[i]], n = 10, up = (t: number) => DECK + 5.7 - 2.4 * t * (1 - t);
    for (let k = 0; k < n; k++) {
      const [t, u] = [k / n, (k + 1) / n], [x, y] = [p + (q - p) * t, p + (q - p) * u];
      m.ink.line(on(x, d, up(t)), on(y, d, up(u)));
      m.ink.line(on(x, d, DECK + 4.7), on(y, d, DECK + 4.7));
      if (k) m.fine.line(on(x, d, DECK + 4.7), on(x, d, up(t)));
    }
  }
}
