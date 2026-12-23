// Holy Trinity Church, Boar Lane, by William Etty, 1721-27. The top three stages of the tower are by R. D. Chantrell,
// after the wooden spire blew down in 1839.
// The inside is in churchhall.ts. Position, width and heights come from the map and the lidar, the parts from the listing and photographs.
// Guessed: the height of each tower stage, scaled from one photograph, and the rooms on the north side.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, Poly, Pt } from "../city/types.ts";
import { fineInk, indoors, ink, paper } from "../paper.ts";
import { blinds, churchHall } from "./churchhall.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, clockHands, disc, drum, face, type Frame, glaze, grow, oblong, outline, type P2, run, sides, skin, turned, wall } from "./kit.ts";

type Wall = Frame & { w: number };

/** The south-west corner, and the directions along the church and across it. */
const A: Pt = [-164.42, -146.24], U: Pt = [0.984, 0.178], V: Pt = [-0.178, 0.984];
const LONG = 28.55, WIDE = 13.4, H = 11.2;
const p = (u: number, v: number): Pt => [A[0] + U[0] * u + V[0] * v, A[1] + U[1] * u + V[1] * v];

const col = {
  stone: new Color("#cfc2a5"), trim: new Color("#dacdb1"), dark: new Color("#beb092"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"), door: new Color("#6b5d50"), lead: new Color("#c2c2b9"),
  louvre: new Color("#7d7466"), blue: new Color("#7ba3c0"), gold: new Color("#d8b566"),
};
const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
let base = 0;

export function church(_: Building, height: Height, _font: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  base = height(-150, -147);
  const f = (a: Pt, b: Pt) => wall(a, b, base);

  const south = f(p(0, 0), p(LONG, 0)), east = f(p(LONG, 0), p(LONG, WIDE)), west = f(p(0, WIDE), p(0, 0)), north = f(p(LONG, WIDE), p(0, WIDE));
  split(south, 7).forEach((w, i) => bay(w, i === 0 || i === 6 ? "door" : "window", i));
  split(west, 3).forEach((w, i) => { if (i !== 1) bay(w, "window", i); });
  split(east, 3).forEach((w, i) => { if (i !== 1) bay(w, "window", i, i ? 1 : 0, i ? 0 : 1); }); // cut short, where the apse opens into the church
  front(split(west, 3)[1]);
  apse();
  face(m.card, north, oblong(-LONG / 2, -2, LONG / 2, H), [], 0, col.stone);

  // Entablature, blocking course and flaming urns.
  const ring = [p(0, 0), p(LONG, 0), p(LONG, WIDE), p(0, WIDE)];
  // The bands stop at the apse, which opens into the church.
  const loop = [p(LONG, 10.6), p(LONG, WIDE), p(0, WIDE), p(0, 0), p(LONG, 0), p(LONG, 2.8)];
  const band = (s: [number, number][], inked: number[], line = loop) => skin(m.card, s.map(([d, z]) => ({ pts: grow(line, d), z: base + z })), col.trim, m.ink, inked, true);
  for (const l of [[...loop.slice(0, 3), p(0, 8.7), p(1, 8.7)], [p(1, 4.7), p(0, 4.7), ...loop.slice(3)]]) band([[0.22, -2], [0.22, 0.75], [0.1, 0.85]], [1], l); // and at the west door
  band([[0.18, 8.55], [0.26, 8.6], [0.26, 8.85], [0.18, 8.9], [0.18, 9.7]], [1, 2]);
  band([[0.18, 9.65], [0.4, 9.75], [0.75, 9.95], [0.75, 10.15], [0.05, 10.25], [0.05, H], [-0.4, H], [-0.4, H - 0.6]], [1, 2, 3, 5, 6]);
  for (const w of [south, west, east]) for (let k = 0, n = Math.round(w.w / 1.02); k < n; k++) { // triglyphs
    const s = ((k + 0.5) / n - 0.5) * w.w;
    if (w === east && Math.abs(s) < 4) continue;
    for (const e of [-0.13, 0, 0.13]) block(m.card, w, oblong(s + e - 0.045, 8.95, s + e + 0.045, 9.6), 0.16, 0.25, col.trim);
  }
  for (let i = 0; i <= 7; i++) urn(p((i / 7) * (LONG - 0.6) + 0.3, 0.25), H);
  for (const v of [WIDE - 0.25]) { urn(p(0.3, v), H); urn(p(LONG - 0.3, v), H); }

  // Low hipped roof, and the plain rooms on the north side.
  const deck = [p(0.4, 0.4), p(LONG - 0.4, 0.4), p(LONG - 0.4, WIDE - 0.4), p(0.4, WIDE - 0.4)], r0 = [...p(6.2, WIDE / 2), base + 14.4], r1 = [...p(LONG - 5, WIDE / 2), base + 14.4], e = deck.map((q) => [...q, base + H - 0.3]);
  m.card.tri(e[0], e[1], r1, col.lead); m.card.tri(e[0], r1, r0, col.lead); m.card.tri(e[1], e[2], r1, col.lead);
  m.card.tri(e[2], e[3], r0, col.lead); m.card.tri(e[2], r0, r1, col.lead); m.card.tri(e[3], e[0], r0, col.lead);
  for (const [a, b] of [[r0, r1], [e[0], r0], [e[3], r0], [e[1], r1], [e[2], r1]]) m.ink.line(a, b);
  const rooms = (v0: number, v1: number, z: number, u0: number, u1: number) => {
    const q = [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)];
    m.card.walls([q], base - 2, base + z, col.dark, 1);
    m.card.cap([q], base + z, col.lead);
    for (let i = 0; i < 4; i++) { m.ink.line([...q[i], base + z], [...q[(i + 1) % 4], base + z]); m.ink.line([...q[i], base - 1], [...q[i], base + z]); }
    return q;
  };
  const vestry = rooms(WIDE + 0.02, 17.4, 10.4, 1, LONG - 1.2), lower = rooms(17.42, 21.6, 6.4, 0.8, 24);

  const clocks = tower();
  blinds(m.card, p, base);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), group = new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((c) => c.group));
  // The room is drawn only when someone could see in.
  const room = churchHall(p, base, Math.atan2(U[1], U[0]));
  const inner = new Mesh(room.m.card.mesh(), indoors), close = new LineSegments(room.m.fine.edges(), fineInk), inside = new Group().add(inner, new LineSegments(room.m.ink.edges(), ink), close);
  inner.castShadow = inner.receiveShadow = true;
  group.add(inside);
  const middle = new Vector3(p(12, 5)[0], base + 10, -p(12, 5)[1]);
  const apseSolid: Pt[] = Array.from({ length: 9 }, (_, k): Pt => { const t = (k / 8 - 0.5) * Math.PI; return p(LONG + 2.7 * Math.cos(t), WIDE / 2 + 4.1 * Math.sin(t)); });
  return {
    group, floors: room.floors, pits: [room.bay], rooms: [{ name: "Holy Trinity Church", poly: room.bay }],
    // The church with the room cut out of it, open at the west door.
    solids: [[[p(0, 0), p(LONG, 0), ...apseSolid, p(LONG, WIDE), p(0, WIDE), p(0, (2 * WIDE) / 3), p(-0.75, (2 * WIDE) / 3), p(-0.75, WIDE / 2 + 0.95), ...room.bay, p(-0.75, WIDE / 2 - 0.95), p(-0.75, WIDE / 3), p(0, WIDE / 3)]], ...room.solids, [vestry], [lower]] as Poly[],
    update(camera: PerspectiveCamera, now: Date) {
      detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 75;
      inside.visible = camera.position.distanceTo(middle) < 70;
      close.visible = camera.position.distanceTo(middle) < 30;
      for (const c of clocks) c.set(now);
    },
  };
}

const split = (f: Wall, n: number): Wall[] => Array.from({ length: n }, (_, i) => wall(at(f, (i / n - 0.5) * f.w, 0).slice(0, 2) as Pt, at(f, ((i + 1) / n - 0.5) * f.w, 0).slice(0, 2) as Pt, f.z));

function urn(q: Pt, z: number) {
  turned(m.card, q, base + z, [[0.34, 0], [0.34, 0.35], [0.14, 0.42], [0.1, 0.55], [0.3, 0.85], [0.32, 1.1], [0.16, 1.2], [0.2, 1.35], [0.14, 1.6], [0.02, 1.95]], col.trim, 8, m.ink, [1, 5]);
}

/** A pediment over a window: a triangle or a shallow curve. */
function pediment(f: Frame, s: number, z: number, half: number, curved: boolean) {
  const top: P2[] = curved ? Array.from({ length: 9 }, (_, k): P2 => { const x = 1 - k / 4; return [s + x * half, z + 0.12 + 0.42 * (1 - x * x)]; }) : [[s + half, z + 0.12], [s, z + 0.68], [s - half, z + 0.12]];
  const shape: P2[] = [[s - half, z], [s + half, z], ...top];
  block(m.card, f, shape, 0, 0.26, col.trim);
  outline(m.ink, f, shape, 0.265);
  for (const sg of [-1, 1]) block(m.card, f, oblong(s + sg * (half - 0.2) - 0.09, z - 0.42, s + sg * (half - 0.2) + 0.09, z), 0, 0.2, col.trim);
}

/** Courses of stone, drawn. */
function courses(f: Wall, z0: number, z1: number, door?: [half: number, top: number]) {
  for (let z = z0, k = 0; z < z1; z += 0.42, k++) {
    if (door && z < door[1]) for (const e of [-1, 1]) outline(m.fine, f, [[e * door[0], z], [(e * f.w) / 2, z]], 0.006, false);
    else outline(m.fine, f, [[-f.w / 2, z], [f.w / 2, z]], 0.006, false);
    for (let s = -f.w / 2 + (k % 2 ? 0.35 : 0.75); s < f.w / 2; s += 0.95) if (!door || z > door[1] || Math.abs(s) > door[0]) outline(m.fine, f, [[s, z], [s, Math.min(z1, z + 0.42)]], 0.006, false);
  }
}

function bay(f: Wall, kind: "door" | "window", i: number, short0 = 0, short1 = 0) {
  const w = f.w / 2, upper = oblong(-0.72, 6.05, 0.72, 7.55), lower = kind === "window" ? arch(0, 0.72, 1.75, 3.7, 10) : oblong(-0.85, 0.1, 0.85, 3.9), tint = { trim: col.trim, pane: col.pane, sash: col.sash };
  face(m.card, f, oblong(-w + short0, -2, w - short1, 9.8), [lower, upper], 0, col.stone);
  if (short0 + short1 === 0) courses(f, 0.9, 8.5);
  glaze(m, f, upper, 0.72, 0, [-0.24, 0.24], [6.55, 7.05], tint);
  block(m.card, f, oblong(-0.98, 7.55, 0.98, 7.8), 0, 0.12, col.trim);
  for (const sg of [-1, 1]) block(m.card, f, oblong(sg > 0 ? 0.74 : -0.92, 5.85, sg > 0 ? 0.92 : -0.74, 7.55), 0, 0.1, col.trim);
  block(m.card, f, oblong(-1, 5.8, 1, 6.02), 0, 0.14, col.trim);
  if (kind === "window") {
    glaze(m, f, lower, 0.72, 3.7, [-0.24, 0.24], [2.3, 2.9, 3.5], tint);
    block(m.card, f, [[-0.12, 4.3], [0.12, 4.3], [0.18, 4.72], [-0.18, 4.72]], 0, 0.18, col.trim);
    block(m.card, f, oblong(-0.95, 1.5, 0.95, 1.72), 0, 0.16, col.trim);
    for (const sg of [-1, 1]) block(m.card, f, oblong(sg > 0 ? 0.76 : -0.95, 1.72, sg > 0 ? 0.95 : -0.76, 4.45), 0, 0.1, col.trim);
  } else {
    sides(m.card, f, lower, -0.4, 0, col.trim, true);
    face(m.card, f, lower, [], -0.4, col.door);
    outline(m.ink, f, lower, 0.006);
    for (const s of [-0.42, 0.42]) for (const [a, b] of [[0.3, 1.2], [1.35, 2.6]]) outline(m.ink, f, oblong(s - 0.3, a, s + 0.3, b), -0.39);
    face(m.card, f, oblong(-0.8, 2.85, 0.8, 3.8), [], -0.385, col.pane);
    for (const s of [-0.4, 0, 0.4]) outline(m.ink, f, [[s, 2.85], [s, 3.8]], -0.38, false);
    for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) block(m.card, f, oblong(sg > 0 ? 0.87 : -1.17 - (k % 2 ? 0.14 : 0), 0.1 + k * 0.72, sg > 0 ? 1.17 + (k % 2 ? 0.14 : 0) : -0.87, 0.1 + k * 0.72 + 0.6), 0, 0.14, col.trim); // Gibbs surround
  }
  pediment(f, 0, 4.72, 1.2, i % 2 === 1);
  for (const s of [-w, w]) if (!(s < 0 ? short0 : short1)) pilaster(f, s, 0.7, 8.6, 0.36);
}
/** Giant Doric pilasters: each bay draws its half of the one it shares. */
function pilaster(f: Wall, s: number, z0: number, z1: number, half: number) {
  const a = s < 0 ? s : s - half, b = s < 0 ? s + half : s;
  block(m.card, f, oblong(a, z0, b, z1), 0, 0.18, col.trim);
  block(m.card, f, oblong(a, z0, b, z0 + 0.35), 0, 0.26, col.trim);
  block(m.card, f, s < 0 ? oblong(a, z1 - 0.3, b + 0.08, z1) : oblong(a - 0.08, z1 - 0.3, b, z1), 0, 0.28, col.trim);
}

/** The west door, in a bay that steps forward under an open pediment. */
function front(f: Wall) {
  const g: Wall = { ...f, o: at(f, 0, 0, 0.7).slice(0, 2) as Pt }, w = f.w / 2, door = arch(0, 0.95, 0.1, 3.0, 12), high = oblong(-0.8, 5.7, 0.8, 7.9);
  face(m.card, g, oblong(-w, -2, w, 9.8), [door, high], 0, col.stone);
  courses(g, 0.9, 8.5, [0.95, 3.95]);
  for (const s of [-w, w]) { const e = wall(at(f, s, 0, s < 0 ? 0 : 0.7).slice(0, 2) as Pt, at(f, s, 0, s < 0 ? 0.7 : 0).slice(0, 2) as Pt, f.z); face(m.card, e, oblong(-0.35, -2, 0.35, 9.8), [], 0, col.stone); pilaster(g, s, 0.7, 8.6, 0.4); }
  sides(m.card, g, door, -0.45, 0, col.trim, true);
  outline(m.ink, g, door, 0.006);
  face(m.card, g, arch(0, 0.85, 3.0, 3.0, 10), [], -0.44, col.pane);
  for (let k = 1; k < 5; k++) { const t = (k / 5) * Math.PI; m.ink.line(at(g, 0, 3, -0.43), at(g, 0.85 * Math.cos(t), 3 + 0.85 * Math.sin(t), -0.43)); }
  for (let k = 0; k < 9; k++) { const q = (r: number, t: number): P2 => [r * Math.cos((t / 9) * Math.PI), 3 + r * Math.sin((t / 9) * Math.PI)], v: P2[] = [q(0.98, k), q(1.4, k), q(1.4, k + 1), q(0.98, k + 1)]; block(m.card, g, v, 0, k % 2 ? 0.1 : 0.17, col.trim); outline(m.ink, g, v, k % 2 ? 0.105 : 0.175); }
  glaze(m, g, high, 0.8, 0, [-0.27, 0.27], [6.25, 6.8, 7.35], { trim: col.trim, pane: col.pane, sash: col.sash });
  pediment(g, 0, 8.0, 1.2, false);
  run(m.card, g, -w, w, [[0, 9.65], [0.2, 9.75], [0.55, 9.95], [0.55, 10.2], [-0.7, 10.25]], col.trim, m.ink);
  const tri: P2[] = [[-w - 0.3, 10.2], [w + 0.3, 10.2], [0, 12]];
  block(m.card, g, tri, -1.2, 0.1, col.stone, true);
  for (const sg of [-1, 1]) block(m.card, g, sg > 0 ? [[w + 0.55, 10.2], [w + 0.55, 10.45], [0, 12.35], [0, 12]] : [[0, 12], [0, 12.35], [-w - 0.55, 10.45], [-w - 0.55, 10.2]], -1.2, 0.5, col.trim, true);
  outline(m.ink, g, tri, 0.105);
}

/** The curved east end, with its three-part window. */
function apse() {
  const n = 8, q = (k: number, d = 0): Pt => { const t = (k / n - 0.5) * Math.PI; return p(LONG + (2.7 + d) * Math.cos(t), WIDE / 2 + (4.1 + d) * Math.sin(t)); };
  for (let k = 0; k < n; k++) {
    const f = wall(q(k), q(k + 1), base), mid = k === 3 || k === 4, hole = mid ? arch(0, 0.62, 2, 4.9, 8) : k === 2 || k === 5 ? oblong(-0.42, 2, 0.42, 4.9) : undefined;
    face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, 9.8), hole ? [hole] : [], 0, col.stone);
    if (hole) glaze(m, f, hole, 0.62, mid ? 4.9 : 0, [0], [2.8, 3.6, 4.4], { trim: col.trim, pane: col.pane, sash: col.sash });
    courses(f, 0.9, 8.5);
  }
  const arc = (d: number, z: number) => ({ pts: Array.from({ length: n + 1 }, (_, k) => q(k, d)), z: base + z });
  skin(m.card, [arc(0.02, 8.6), arc(0.12, 8.7), arc(0.12, 9.7), arc(0.55, 9.95), arc(0.55, 10.2), arc(0, 10.25)], col.trim, m.ink, [1, 3, 4], true);
  m.card.cap([Array.from({ length: n + 1 }, (_, k) => q(k))], base + 10.22, col.lead);
}

/** Six stages, each smaller than the one below. Returns the two clocks. */
function tower() {
  const c = p(3.1, WIDE / 2), clocks: ReturnType<typeof clockHands>[] = [];
  const sq = (half: number): Pt[] => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]): Pt => [c[0] + U[0] * a + V[0] * b, c[1] + U[1] * a + V[1] * b]);
  const each = (half: number, fn: (f: Wall, i: number) => void) => { const s = sq(half); s.forEach((a, i) => fn(wall(a, s[(i + 1) % 4], base), i)); };
  const rim = (half: number, s: [number, number][], inked: number[]) => skin(m.card, s.map(([d, z]) => ({ pts: sq(half + d), z: base + z })), col.trim, m.ink, inked);
  const louvre = (f: Frame, r: number, sill: number, spring: number) => {
    const hole = arch(0, r, sill, spring, 10);
    sides(m.card, f, hole, -0.35, 0, col.trim, true);
    face(m.card, f, hole, [], -0.35, col.louvre);
    outline(m.ink, f, hole, 0.006);
    for (let z = sill + 0.2; z < spring + r; z += 0.22) { const h = z > spring ? Math.sqrt(Math.max(0, r * r - (z - spring) ** 2)) : r; m.fine.line(at(f, -h, z, -0.34), at(f, h, z, -0.34)); }
    for (let k = 0; k < 7; k++) { const q = (x: number, t: number): P2 => [x * Math.cos((t / 7) * Math.PI), spring + x * Math.sin((t / 7) * Math.PI)]; block(m.card, f, [q(r + 0.02, k), q(r + 0.34, k), q(r + 0.34, k + 1), q(r + 0.02, k + 1)], 0, k % 2 ? 0.08 : 0.15, col.trim); }
    return hole;
  };
  const pairs = (f: Wall, z0: number, z1: number, r: number) => { for (const sg of [-1, 1]) for (const e of [0.32, 0.98]) { const s = sg * (f.w / 2 - e); block(m.card, f, oblong(s - r, z0, s + r, z1), 0, 0.13, col.trim); block(m.card, f, oblong(s - r - 0.08, z1 - 0.32, s + r + 0.08, z1), 0, 0.2, col.trim); block(m.card, f, oblong(s - r - 0.05, z0, s + r + 0.05, z0 + 0.2), 0, 0.17, col.trim); } };

  // Plain base, up out of the roof.
  each(3.1, (f) => { face(m.card, f, oblong(-3.1, H - 0.4, 3.1, 13), [], 0, col.stone); courses(f, H, 13); });
  rim(3.1, [[0, 12.8], [0.35, 13], [0.35, 13.2], [-0.2, 13.3]], [1, 2]);
  // First stage: bells.
  each(2.85, (f) => { const h = louvre(f, 0.6, 14.4, 16.3); face(m.card, f, oblong(-2.85, 13.2, 2.85, 18.2), [h], 0, col.stone); pairs(f, 13.5, 17.6, 0.2); });
  rim(2.85, [[0, 17.6], [0.12, 17.7], [0.12, 18.1], [0.55, 18.35], [0.55, 18.6], [-0.2, 18.7]], [1, 3, 4]);
  // Second stage: the blue clock, and a window over it.
  each(2.6, (f, i) => {
    const h = louvre(f, 0.5, 21.5, 22.7);
    face(m.card, f, oblong(-2.6, 18.6, 2.6, 24), [h], 0, col.stone);
    pairs(f, 20.9, 23.6, 0.18);
    block(m.card, f, oblong(-2.6, 20.65, 2.6, 20.85), 0, 0.16, col.trim);
    if (i === 0 || i === 3) {
      const z = 19.72;
      block(m.card, f, disc(0, z, 0.92, 26), 0, 0.08, col.trim);
      face(m.card, f, disc(0, z, 0.84, 26), [], 0.085, col.blue);
      for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, q = (r: number, e: number): P2 => [r * Math.cos(a) - e * Math.sin(a), z + r * Math.sin(a) + e * Math.cos(a)]; face(m.card, f, [q(0.6, -0.035), q(0.78, -0.035), q(0.78, 0.035), q(0.6, 0.035)], [], 0.095, col.gold); }
      clocks.push(clockHands(f, z, 0.11, 0.8));
    }
  });
  rim(2.6, [[0, 23.6], [0.12, 23.7], [0.12, 24], [0.5, 24.2], [0.5, 24.45], [-0.8, 24.5]], [1, 3, 4]);
  each(2.45, (f) => { for (let s = -1.9; s < 2; s += 0.3) drum(m.card, at(f, s, 0, -0.12).slice(0, 2) as Pt, base + 24.45, base + 25.1, 0.08, 0.06, col.trim, 6); block(m.card, f, oblong(-2.45, 25.1, 2.45, 25.28), -0.25, 0, col.trim, true); run(m.card, f, -2.45, 2.45, [[0, 25.28], [-0.25, 25.28]], col.trim, m.ink, false); });
  for (const q of sq(2.4)) urn(q, 24.45);
  // Chantrell's three: open arches, then two with hollowed sides.
  const open = (half: number, z0: number, z1: number, r: number, top: number) => {
    each(half, (f) => {
      const hole = arch(0, r, z0 + 0.7, z1 - 1.1 - r, 8);
      face(m.card, f, oblong(-half, z0, half, z1), [hole], 0, col.stone);
      sides(m.card, f, hole, -0.4, 0, col.trim, true);
      outline(m.ink, f, hole, 0.006);
      for (const sg of [-1, 1]) block(m.card, f, oblong(sg > 0 ? half - 0.42 : -half, z0, sg > 0 ? half : -half + 0.42, z1 - 0.5), 0, 0.1, col.trim);
      block(m.card, f, [[-0.09, z1 - 1.1], [0.09, z1 - 1.1], [0.14, z1 - 0.75], [-0.14, z1 - 0.75]], 0, 0.12, col.trim);
    });
    m.card.cap([sq(half)], base + z0 + 0.68, col.lead);
    rim(half, [[0, z1 - 0.5], [0.1, z1 - 0.4], [0.35, z1 - 0.15], [0.35, z1], [top - half, z1 + 0.1]], [1, 2, 3]);
  };
  open(1.85, 24.5, 30, 0.6, 1.3);
  for (const q of sq(1.75)) turned(m.card, q, base + 30, [[0.2, 0], [0.08, 0.15], [0.22, 0.4], [0.2, 0.6], [0.02, 0.95]], col.trim, 6);
  open(1.3, 30.05, 33.2, 0.36, 0.95);
  for (const q of sq(1.25)) turned(m.card, q, base + 33.2, [[0.14, 0], [0.06, 0.1], [0.15, 0.3], [0.02, 0.6]], col.trim, 6);
  open(0.92, 33.25, 35.7, 0.22, 0.75);
  // A swept cap, ball and cross.
  const a = Math.atan2(U[1], U[0]) + Math.PI / 4;
  turned(m.card, c, base + 35.75, [[1.15, 0], [0.75, 0.35], [0.45, 0.85], [0.3, 1.35], [0.34, 1.45], [0.12, 1.55]], col.stone, 4, m.ink, [0, 3], true, a);
  turned(m.card, c, base + 37.25, [[0.06, 0], [0.2, 0.12], [0.2, 0.26], [0.05, 0.38], [0.05, 0.95]], col.trim, 8);
  const x = wall(p(3.1, WIDE / 2 - 0.3), p(3.1, WIDE / 2 + 0.3), base);
  block(m.card, x, oblong(-0.28, 37.82, 0.28, 37.94), -0.05, 0.05, col.trim, true);
  return clocks;
}
