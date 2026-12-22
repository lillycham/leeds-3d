// The Victoria Quarter: County Arcade and Cross Arcade by Frank Matcham, 1898-1900, and Queen Victoria Street.
// The lines of the arcades, the three domes and the roof heights come from the map and the lidar.
// Columns, balconies, arches, lamps and fronts follow photographs and the listing.
// The coloured glass is an invented pattern. The real roof, by Brian Clarke, is a work of art and is not copied.
// Guessed: bay lengths, gables, and the floor.
import { Color, DoubleSide, Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, type PerspectiveCamera, SphereGeometry, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { distance } from "../city/line.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, disc, drum, face, type Frame, glaze, oblong, outline, type P2, run, sides, turned, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };

const col = {
  cream: new Color("#efe5cb"), stone: new Color("#e6d6b6"), green: new Color("#8db59f"), deep: new Color("#5f957f"), marble: new Color("#d3bba9"), gold: new Color("#cda85c"),
  terra: new Color("#dfb490"), carved: new Color("#e6c3a2"), brick: new Color("#cf9f8a"), dark: new Color("#635b52"), pane: new Color("#9aa7a4"), sash: new Color("#f7f3e6"),
  floor: new Color("#ebe2cf"), red: new Color("#c98e76"), blue: new Color("#9aa5b0"), mosaic: new Color("#cf9f6c"), slate: new Color("#b4b8ae"), steel: new Color("#f1efe6"), white: new Color("#ffffff"),
};

const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), iron: new Sheet(), glass: new Sheet(), stained: new Sheet(), pools: new Sheet() };
let lamps: [x: number, y: number, z: number, r: number][] = [];
let solids: Poly[] = [];
let ground: Height = () => 0;

export const ARCADES = ["County Arcade", "Cross Arcade", "Queen Victoria Street"];

export function quarter(city: City, height: Height, roman: Font): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  lamps = []; solids = []; ground = height;

  const crossing: Pt = [18.82, 105.57];
  const west = new Axis([-47.3, 117.42], crossing, 8.4), east = new Axis(crossing, [69.3, 98.69], 8.4);
  const north = new Axis([15.65, 82.61], crossing, 7.4), south = new Axis([10.9, 40.2], [15.65, 82.61], 7.4);

  gate(west, 0, 10.5, "COUNTY ARCADE", roman);
  vault(west, 10.5, 33.9, 6);
  dome(west, 37.9, 14.9);
  vault(west, 41.9, 63.2, 5);
  dome(west, west.length, 16.9, true);
  vault(east, 4, 20.4, 4);
  dome(east, 24.4, 16.9);
  vault(east, 28.4, 43.4, 4);
  gate(east, 43.4, east.length, "COUNTY ARCADE", roman);

  gate(north, 5.6, 12.2, "CROSS ARCADE", roman);
  vault(north, 12.2, north.length - 4.2, 2);
  gate(south, -1.5, 6.4, "CROSS ARCADE", roman);
  vault(south, 6.4, 31.4, 6);
  gate(south, 31.4, 36.6, "CROSS ARCADE", roman);

  fronts(city);
  street(roman);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), iron = new LineSegments(m.iron.edges(), new LineBasicMaterial({ color: "#4f8a73" }));
  const stained = new Mesh(m.stained.mesh(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, side: DoubleSide }));
  const pools = new Mesh(m.pools.mesh(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  const globes = new InstancedMesh(new SphereGeometry(1, 14, 10), new MeshBasicMaterial({ color: "#fff4d6" }), lamps.length);
  lamps.forEach(([x, y, z, r], i) => globes.setMatrixAt(i, new Matrix4().makeScale(r, r, r).setPosition(x, z, -y)));
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), stained, pools, globes, new LineSegments(m.ink.edges(), ink), iron, detail);
  const spots = [west.p(5, 0), west.p(35, 0), crossing, east.p(25, 0), east.p(48, 0), south.p(5, 0), south.p(25, 0), [-45, 91], [-10, 86], [50, 78]].map((p) => new Vector3(p[0], height(p[0], p[1]) + 5, -p[1]));
  return {
    group, solids, floors: [],
    update(camera: PerspectiveCamera) {
      const reach = 60 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

/** The middle line of an arcade: s runs along it, o across it to the left. */
class Axis {
  a: Pt; u: Pt; length: number; h: number;
  constructor(a: Pt, b: Pt, width: number) {
    this.a = a;
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.u = [(b[0] - a[0]) / this.length, (b[1] - a[1]) / this.length];
    this.h = width / 2 - 0.06; // just clear of the building walls
  }
  p(s: number, o: number): Pt { return [this.a[0] + this.u[0] * s - this.u[1] * o, this.a[1] + this.u[1] * s + this.u[0] * o]; }
  /** Side walls, facing in. */
  side(s0: number, s1: number, left: boolean, z: number, inset = 0): Wall {
    const o = this.h - inset;
    return left ? wall(this.p(s0, o), this.p(s1, o), z) : wall(this.p(s1, -o), this.p(s0, -o), z);
  }
  /** A slice straight across, facing along the arcade. */
  slice(s: number, z: number, back = false): Wall { return back ? wall(this.p(s, this.h), this.p(s, -this.h), z) : wall(this.p(s, -this.h), this.p(s, this.h), z); }
}

const SPRING = 8, RISE = 3.55, BALCONY = 4.35;

const bow = (a: number, rise: number, n = 18): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const t = (i / n) * Math.PI; return [a * Math.cos(t), SPRING + rise * Math.sin(t)]; });

/** Bays of shops, balcony and glass barrel. */
function vault(x: Axis, s0: number, s1: number, bays: number) {
  const w = (s1 - s0) / bays;
  for (let i = 0; i < bays; i++) {
    const a = s0 + i * w, b = a + w, z = ground(...x.p((a + b) / 2, 0));
    for (const left of [true, false]) bay(x.side(a, b, left, z), i);
    floor(x, a, b);
    if (i || s0 > 0) rib(x, a, z);
    if (i === bays - 1) rib(x, b, z);
    // Glass on iron bars.
    const across = bow(x.h, RISE, 12), p = (s: number, [o, y]: P2) => [...x.p(s, o), z + y];
    for (let k = 1; k < across.length; k++) {
      const [q, r] = [across[k - 1], across[k]];
      m.glass.tri(p(a, q), p(b, q), p(b, r), col.white);
      m.glass.tri(p(a, q), p(b, r), p(a, r), col.white);
      if (k < across.length - 1) m.ink.line(p(a, r), p(b, r));
      for (let j = 1; j < 4; j++) m.fine.line(p(a + (w * j) / 4, q), p(a + (w * j) / 4, r));
    }
    lamp(x, (a + b) / 2, z);
  }
}

function lamp(x: Axis, s: number, z: number, top = SPRING + RISE) {
  const [px, py] = x.p(s, 0);
  lamps.push([px, py, z + 4.7, 0.32]);
  m.ink.line([px, py, z + 6.1], [px, py, z + top]);
  drum(m.card, [px, py], z + 5, z + 6.1, 0.09, 0.05, col.dark, 6);
  for (const d of [-0.14, 0.14]) m.ink.line([px + d, py, z + 5], [px + d, py, z + 5.9]);
}

/** A painted cast-iron arch: cream, with green panels. */
function rib(x: Axis, s: number, z: number) {
  const f = x.slice(s, z), H = x.h, n = 20;
  const outer = bow(H, RISE, n), inner = bow(H - 0.5, RISE - 0.5, n);
  block(m.card, f, [...outer, ...[...inner].reverse()], -0.11, 0.11, col.cream, true);
  outline(m.ink, f, inner, 0.112, false);
  const at2 = (t: number, k: number): P2 => [(H - k) * Math.cos(t * Math.PI), SPRING + (RISE - k) * Math.sin(t * Math.PI)];
  const back = x.slice(s, z, true);
  for (let k = 0; k < 11; k++) {
    const t0 = (k + 0.14) / 11, t1 = (k + 0.86) / 11, tm = (t0 + t1) / 2;
    const panel: P2[] = [at2(t0, 0.1), at2(tm, 0.1), at2(t1, 0.1), at2(t1, 0.4), at2(tm, 0.4), at2(t0, 0.4)];
    for (const g of [f, back]) {
      face(m.card, g, g === f ? panel : panel.map(([o, y]): P2 => [-o, y]).reverse(), [], 0.115, k % 2 ? col.deep : col.green);
      const c = at2(tm, 0.25);
      outline(m.fine, g, disc(g === f ? c[0] : -c[0], c[1], 0.1, 8), 0.12);
    }
  }
}

/** One bay of one side, shop to springing. */
function bay(f: Wall, i: number, open = false) {
  const w = f.w / 2, deep = 0.75; // columns and balcony stand out from the wall
  if (!open) {
    // Shop: dark frame, tall panes, a door in the middle, a swinging oval sign.
    face(m.card, f, oblong(-w, -0.6, w, BALCONY), [], 0, col.dark);
    const r = w - 0.38;
    for (const [a, b] of [[-r, -0.5], [0.5, r]]) {
      const pane = oblong(a, 0.55, b, 3.0);
      face(m.card, f, pane, [], 0.02, col.pane);
      outline(m.ink, f, pane, 0.025);
      face(m.card, f, oblong(a, 3.12, b, 3.62), [], 0.02, col.pane);
    }
    const door = arch(0, 0.4, 0.05, 2.5, 6);
    face(m.card, f, door, [], 0.02, col.pane);
    outline(m.ink, f, door, 0.025);
    const oval = Array.from({ length: 14 }, (_, k): Pt => { const a = (k / 14) * 2 * Math.PI, q = at(f, 0, 0, 0.95 + 0.42 * Math.cos(a)); return [q[0], q[1]]; });
    oval.forEach((p, k) => { const q = oval[(k + 1) % 14], z = (n: number) => f.z + 3.55 + 0.19 * Math.sin((n / 14) * 2 * Math.PI); m.ink.line([...p, z(k)], [...q, z(k + 1)]); });
  }
  // Marble columns on each join.
  for (const s of [-w, w]) {
    if (s > 0 && i >= 0 && !open) continue; // the next bay draws it
    column(at(f, s, 0, deep - 0.22).slice(0, 2) as Pt, f.z);
    block(m.card, f, oblong(s - 0.2, -0.6, s + 0.2, BALCONY - 0.4), 0, 0.16, col.marble);
    solids.push([[[-0.27, deep - 0.5], [0.27, deep - 0.5], [0.27, deep + 0.05], [-0.27, deep + 0.05]].map(([p, d]) => at(f, s + p, 0, d).slice(0, 2) as Pt)]);
    // Ball finial on its pedestal.
    const e = at(f, s, 0, deep - 0.2).slice(0, 2) as Pt;
    turned(m.card, e, f.z + BALCONY, [[0.27, 0], [0.27, 0.72], [0.34, 0.76], [0.34, 0.86], [0.12, 0.92], [0.09, 1.02], [0.2, 1.1], [0.25, 1.25], [0.2, 1.4], [0.03, 1.5]], col.stone, 8, m.ink, [2, 3]);
  }
  // Balcony: a moulded beam, and bellied green ironwork.
  run(m.card, f, -w, w, [[0, BALCONY - 0.55], [deep - 0.15, BALCONY - 0.5], [deep - 0.15, BALCONY - 0.25], [deep + 0.05, BALCONY - 0.12], [deep + 0.05, BALCONY], [0, BALCONY]], col.stone, m.ink, false);
  const n = Math.round(f.w / 0.17);
  const belly = (k: number) => deep - 0.2 + 0.1 * Math.sin((k / 4) * Math.PI);
  for (let k = 1; k < n; k++) { const s = -w + (k / n) * f.w; if (Math.min(s + w, w - s) < 0.28) continue; for (let j = 0; j < 4; j++) m.iron.line(at(f, s, BALCONY + j * 0.2, belly(j)), at(f, s, BALCONY + (j + 1) * 0.2, belly(j + 1))); }
  for (const z of [0.06, 0.4, 0.8]) m.iron.line(at(f, -w + 0.28, BALCONY + z, belly(z * 5)), at(f, w - 0.28, BALCONY + z, belly(z * 5)));
  for (let s = -w + 0.6; s < w - 0.4; s += 0.55) outline(m.iron, f, disc(s, BALCONY + 0.6, 0.15, 8), belly(3) + 0.02);

  // Upper wall: three round-headed windows, a green frieze, a cornice.
  // It stands forward of the shops, to leave depth for the glass.
  const u: Frame = { ...f, o: at(f, 0, 0, 0.32).slice(0, 2) as Pt }, g = f.w / 3, heads = [-1, 0, 1].map((k) => arch(k * g, 0.42, BALCONY + 0.25, 6.35, 6));
  face(m.card, u, oblong(-w, BALCONY - 0.05, w, SPRING), heads, 0, col.cream);
  heads.forEach((h, k) => {
    glaze(m, u, h, 0.42, 6.35, [(k - 1) * g], [5.6], { trim: col.stone, pane: col.pane, sash: col.sash }, (k - 1) * g);
    outline(m.ink, u, arch((k - 1) * g, 0.55, 6.35, 6.35, 8).slice(2), 0.01, false);
    const panel = oblong((k - 1) * g - 0.45, 7.1, (k - 1) * g + 0.45, 7.45);
    face(m.card, u, panel, [], 0.012, col.green);
    outline(m.fine, u, panel, 0.016);
    outline(m.fine, u, disc((k - 1) * g, 7.275, 0.12, 8), 0.016);
  });
  for (const s of [-1.5, -0.5, 0.5, 1.5].map((k) => k * g)) block(m.card, u, oblong(Math.max(-w, s - 0.09), BALCONY, Math.min(w, s + 0.09), 7), 0, 0.09, col.stone);
  run(m.card, u, -w, w, [[0, 7.55], [0.16, 7.62], [0.16, 7.78], [0.36, 7.86], [0.36, SPRING], [0, SPRING + 0.02]], col.stone, m.ink, false);
}

function column(p: Pt, z: number) {
  drum(m.card, p, z - 0.5, z + 0.62, 0.27, 0.27, col.stone, 8);
  drum(m.card, p, z + 0.62, z + 0.78, 0.26, 0.2, col.stone, 10);
  drum(m.card, p, z + 0.78, z + 3.35, 0.19, 0.17, col.marble, 10);
  drum(m.card, p, z + 3.35, z + 3.6, 0.17, 0.27, col.gold, 8);
  drum(m.card, p, z + 3.6, z + BALCONY - 0.48, 0.27, 0.27, col.stone, 8);
  // Veins in the marble.
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + p[0]; m.fine.line([p[0] + 0.19 * Math.cos(a), p[1] + 0.19 * Math.sin(a), z + 0.9 + k * 0.6], [p[0] + 0.185 * Math.cos(a + 0.7), p[1] + 0.185 * Math.sin(a + 0.7), z + 1.5 + k * 0.6]); }
}

/** Terrazzo with tiled borders. It follows the slope of the ground. */
function floor(x: Axis, a: number, b: number) {
  const H = x.h - 0.45, strip = (o0: number, o1: number, s0: number, s1: number, c: Color, up: number) => {
    const n = 2;
    for (let k = 0; k < n; k++) {
      const [s, t] = [s0 + ((s1 - s0) * k) / n, s0 + ((s1 - s0) * (k + 1)) / n];
      const q = ([[s, o0], [t, o0], [t, o1], [s, o1]] as const).map(([p, o]) => { const e = x.p(p, o); return [...e, ground(...e) + up]; });
      m.card.tri(q[0], q[1], q[2], c); m.card.tri(q[0], q[2], q[3], c);
    }
  };
  strip(-H, H, a, b, col.floor, 0.12);
  for (const sg of [-1, 1]) {
    strip(Math.min(sg * H, sg * (H - 0.35)), Math.max(sg * H, sg * (H - 0.35)), a, b, col.red, 0.13);
    strip(Math.min(sg * (H - 0.35), sg * (H - 0.5)), Math.max(sg * (H - 0.35), sg * (H - 0.5)), a, b, col.blue, 0.13);
  }
  strip(-H + 0.5, H - 0.5, a, a + 0.18, col.red, 0.132);
}

/** A glass dome on a painted drum, over a bay as long as it is wide. */
function dome(x: Axis, s: number, crown: number, junction = false) {
  const L = 4, z = ground(...x.p(s, 0)), H = x.h, R = 3.35, base = SPRING + RISE + 0.1, c = x.p(s, 0);
  for (const left of [true, false]) for (const [a, b] of [[s - L, s], [s, s + L]]) {
    if (junction && !left) continue; // Cross Arcade comes in on this side
    bay(x.side(a, b, left, z), 0);
  }
  floor(x, s - L, s + L);
  if (junction) {
    for (const e of [-1, 1]) { // the corners either side of the opening
      const a = e < 0 ? s - L : s + 3.72, f = x.side(a, a + 0.28, false, z);
      face(m.card, f, oblong(-0.14, -0.6, 0.14, SPRING), [], 0, col.cream);
      column(x.p(s + e * 3.86, -H + 0.5), z);
    }
  }
  // Mosaic pendentives: from the four arches up to the ring.
  const n = 64, edge = (t: number) => {
    const [i, j] = [Math.cos(t), Math.sin(t)], k = Math.min(L / Math.abs(i || 1e-9), H / Math.abs(j || 1e-9)), a = i * k, o = j * k;
    const up = Math.abs(Math.abs(a) - L) < 1e-6 ? Math.sqrt(Math.max(0, 1 - (o / H) ** 2)) : Math.sqrt(Math.max(0, 1 - (a / L) ** 2));
    return { a, o, y: SPRING + RISE * up };
  };
  const pt = (a: number, o: number, y: number) => [...x.p(s + a, o), z + y];
  for (let k = 0; k < n; k++) {
    const t0 = (k / n) * 2 * Math.PI, t1 = ((k + 1) / n) * 2 * Math.PI, e0 = edge(t0), e1 = edge(t1);
    const r = (t: number) => pt(R * Math.cos(t), R * Math.sin(t), base), b0 = pt(e0.a, e0.o, e0.y), b1 = pt(e1.a, e1.o, e1.y);
    // Seen from below and from above.
    const corner = Math.abs(Math.sin(2 * t0)) > 0.35 ? col.mosaic : col.cream;
    m.card.tri(b0, r(t0), r(t1), corner); m.card.tri(b0, r(t1), b1, corner);
    m.card.tri(b0, r(t1), r(t0), col.slate); m.card.tri(b0, b1, r(t1), col.slate);
    m.ink.line(r(t0), r(t1));
    // The wall under the side arches.
    if (Math.abs(Math.abs(e0.o) - H) < 1e-6 && Math.abs(Math.abs(e1.o) - H) < 1e-6 && !(junction && e0.o < 0)) {
      const foot0 = pt(e0.a, e0.o, SPRING), foot1 = pt(e1.a, e1.o, SPRING);
      m.card.tri(foot0, b0, b1, col.cream); m.card.tri(foot0, b1, foot1, col.cream);
      m.card.tri(foot0, b1, b0, col.cream); m.card.tri(foot0, foot1, b1, col.cream);
    }
  }
  // Figures in the corners, as medallions.
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const q = (u: number, v: number) => { const a = i * (3.05 - v * 0.55), o = j * (3.05 - v * 0.55); return pt(a + i * u * 0.6, o - j * u * 0.6, 10.45 + v * 0.75); };
    const ring = Array.from({ length: 14 }, (_, k) => q(0.8 * Math.cos((k / 7) * Math.PI), 0.8 * Math.sin((k / 7) * Math.PI)));
    ring.forEach((p, k) => m.ink.line(p, ring[(k + 1) % 14]));
  }
  // Drum with a little blind arcade, then ribs and glass. `crown` comes from the lidar.
  const drumTop = base + 1.15, twist = 0;
  const seg = 32, ring = (r: number, k: number): Pt => [c[0] + r * Math.cos((k / seg) * 2 * Math.PI + twist), c[1] + r * Math.sin((k / seg) * 2 * Math.PI + twist)];
  for (let k = 0; k < seg; k++) {
    const [a, b] = [ring(R, k), ring(R, k + 1)], inner = wall(b, a, z), outer = wall(ring(R + 0.12, k), ring(R + 0.12, k + 1), z);
    face(m.card, inner, oblong(-inner.w / 2, base, inner.w / 2, drumTop), [], 0, col.cream);
    face(m.card, inner, arch(0, 0.2, base + 0.25, base + 0.75, 5), [], 0.012, k % 4 ? col.stone : col.green);
    outline(m.fine, inner, arch(0, 0.2, base + 0.25, base + 0.75, 5), 0.016);
    face(m.card, outer, oblong(-outer.w / 2, base - 0.1, outer.w / 2, drumTop), [], 0, col.cream);
    m.ink.line([...a, z + drumTop], [...b, z + drumTop]);
    const J = 6, rise = crown - drumTop, up = (j: number) => { const t = (j / J) * 1.33; return [R * Math.cos(t), drumTop + (rise * Math.sin(t)) / Math.sin(1.33)]; };
    for (let j = 0; j < J; j++) {
      const [r0, y0] = up(j), [r1, y1] = up(j + 1), g = (r: number, q: number, y: number) => [...ring(r, q), z + y];
      m.glass.tri(g(r0, k, y0), g(r0, k + 1, y0), g(r1, k + 1, y1), col.white); m.glass.tri(g(r0, k, y0), g(r1, k + 1, y1), g(r1, k, y1), col.white);
      if (k % 2 === 0) m.ink.line(g(r0, k, y0), g(r1, k, y1));
      if (j % 2 === 1) m.ink.line(g(r1, k, y1), g(r1, k + 1, y1));
    }
  }
  turned(m.card, c, z + crown - 0.12, [[0.9, 0], [0.9, 0.18], [0.3, 0.4], [0.32, 0.6], [0.02, 1.3]], col.cream, 12);
  lamp(x, s, z, crown);
  if (junction) { // the round mosaic under the middle dome
    const paint: [number, Color][] = [[2.5, col.blue], [2.3, col.floor], [1.9, col.red], [1.7, col.floor], [1.1, col.green], [0.9, col.mosaic], [0.35, col.cream]];
    paint.forEach(([r, k], i) => { const pts = Array.from({ length: 28 }, (_, j): Pt => [c[0] + r * Math.cos((j / 14) * Math.PI), c[1] + r * Math.sin((j / 14) * Math.PI)]); m.card.cap([pts], ([a, b]) => ground(a, b) + 0.14 + i * 0.004, k); });
    for (let k = 0; k < 16; k++) { const a = (k / 8) * Math.PI, e = (r: number) => { const q: Pt = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; return [...q, ground(...q) + 0.175]; }; m.fine.line(e(0.35), e(1.7)); }
  }
}

/** The block over an entrance: a terracotta front with an arch through it. */
function gate(x: Axis, s0: number, s1: number, name: string, font: Font) {
  const z = ground(...x.p((s0 + s1) / 2, 0)), W = x.h, len = s1 - s0, hole = arch(0, 2.7, -0.6, 3.7, 16), top = 12;
  const ends: [Wall, boolean][] = [[x.slice(s0, z, true), s0 < 1 || x.length < 30], [x.slice(s1, z), s1 > x.length - 1 || s1 > 36]];
  const [first] = ends[0];
  // The way through: straight walls and a round vault.
  sides(m.card, first, hole, -len, 0, col.cream, true);
  block(m.card, first, oblong(-W, 6.7, W, top), -len + 0.03, -0.03, col.brick, true);
  run(m.card, first, -W, W, [[0, top], [-len, top]], col.slate, m.ink, false);
  floor2(x, s0, s1);

  for (const [f, outside] of ends) {
    face(m.card, f, oblong(-W, -1.5, W, top), [hole], 0, outside ? col.terra : col.cream);
    outline(m.ink, f, hole, 0.01);
    for (const sg of [-1, 1]) block(m.card, f, oblong(sg > 0 ? 2.75 : -3.25, -1.5, sg > 0 ? 3.25 : -2.75, 3.6), 0, 0.14, outside ? col.carved : col.marble);
    if (outside) {
      for (let k = 0; k < 13; k++) { // voussoirs
        const p = (r: number, q: number): P2 => [r * Math.cos((q / 13) * Math.PI), 3.7 + r * Math.sin((q / 13) * Math.PI)], v: P2[] = [p(2.72, k), p(3.35, k), p(3.35, k + 1), p(2.72, k + 1)];
        block(m.card, f, v, 0, k % 2 ? 0.12 : 0.2, col.carved);
        outline(m.ink, f, v, k % 2 ? 0.125 : 0.205);
      }
      // Wrought iron in the arch, with gilt letters.
      const [one, two] = name.split(" ");
      for (let k = -8; k <= 8; k++) { const s = k * 0.31, h = Math.sqrt(2.7 ** 2 - s * s); m.fine.line(at(f, s, 3.75, -0.4), at(f, s, 3.7 + h, -0.4)); }
      for (const y of [3.75, 3.95, 4.55, 5.3]) { const h = Math.sqrt(2.7 ** 2 - (y - 3.7) ** 2); m.ink.line(at(f, -h, y, -0.4), at(f, h, y, -0.4)); }
      words(m.card, f, font, one, 0.62, 0, 4.72, -0.36, col.gold);
      words(m.card, f, font, two, 0.62, 0, 4.05, -0.36, col.gold);
      // Swag, name and date above.
      for (const drop of [0.75, 0.9, 1.05]) outline(m.ink, f, Array.from({ length: 13 }, (_, k): P2 => { const t = k / 6 - 1; return [t * 1.9, 8.85 - drop * (1 - t * t)]; }), 0.02, false);
      for (let k = 0; k < 11; k++) { const t = (k - 5) / 5; block(m.card, f, disc(t * 1.75, 8.78 - 0.88 * (1 - t * t), 0.13, 7), 0, 0.14, col.carved); }
      const plate = oblong(-2.6, 9.3, 2.6, 10.15);
      block(m.card, f, plate, 0, 0.08, col.carved);
      outline(m.ink, f, plate, 0.085);
      words(m.card, f, font, name, 0.55, 0, 9.5, 0.09, col.dark);
      cornice(f, -W, W, 11.35);
      gable(f, 0, top, 2.6, 0.9);
      words(m.card, f, font, "1900", 0.62, 0, top + 0.75, 0.16, col.dark);
      for (const sg of [-1, 1]) lamps.push([...(at(f, sg * 3.5, 0, 0.45).slice(0, 2) as Pt), z + 3.2, 0.22]);
    } else {
      // Inside: a green and cream tympanum closing the end of the glass barrel.
      outline(m.ink, f, bow(W - 0.55, RISE - 0.55), 0.02, false);
      for (const [r, c] of [[1.25, col.green], [0.95, col.cream], [0.55, col.mosaic]] as const) face(m.card, f, disc(0, 9.4, r, 20), [], 0.02 + (1.3 - r) * 0.02, c);
      outline(m.ink, f, disc(0, 9.4, 1.25, 20), 0.03);
      for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) outline(m.ink, f, disc(sg * (1.75 + k * 0.62), 8.9 - k * 0.18, 0.32 - k * 0.06, 10), 0.02);
      face(m.card, f, oblong(-W, 7.2, W, 7.7), [], 0.02, col.green);
      outline(m.ink, f, oblong(-W, 7.2, W, 7.7), 0.025);
    }
    // Keep a walker out of the piers.
    for (const sg of [-1, 1]) solids.push([[[sg > 0 ? 2.7 : -W, -0.4], [sg > 0 ? W : -2.7, -0.4], [sg > 0 ? W : -2.7, 0.1], [sg > 0 ? 2.7 : -W, 0.1]].map(([s, d]) => at(f, s, 0, d).slice(0, 2) as Pt)]);
  }
  for (const sg of [-1, 1]) solids.push([[x.p(s0, sg * 2.7), x.p(s1, sg * 2.7), x.p(s1, sg * W), x.p(s0, sg * W)]]);
}
const floor2 = (x: Axis, a: number, b: number) => { for (let s = a; s < b - 0.1; s += 2) floor(x, s, Math.min(b, s + 2)); };

function cornice(f: Frame, s0: number, s1: number, z: number) {
  run(m.card, f, s0, s1, [[0, z], [0.14, z + 0.06], [0.14, z + 0.25], [0.42, z + 0.36], [0.46, z + 0.62], [0, z + 0.66]], col.terra, m.ink);
  for (let s = s0 + 0.2; s < s1; s += 0.42) block(m.card, f, oblong(s - 0.08, z + 0.1, s + 0.08, z + 0.3), 0.1, 0.34, col.carved);
}

/** A small Dutch gable in terracotta. */
function gable(f: Frame, s: number, z: number, half: number, high: number) {
  const k = half / 2.6, side: P2[] = [[2.6, 0], [2.6, 0.55], [2.1, 0.7], [1.75, 1.15], [1.5, 1.6], [1.5, 2.3], [1.1, 2.4], [0.95, 2.9], [0.5, 3.2], [0, 3.3]];
  const right = side.map(([a, b]): P2 => [s + a * k, z + b * high]), shape = [...right, ...right.slice(0, -1).reverse().map(([a, b]): P2 => [2 * s - a, b])];
  block(m.card, f, shape, -0.35, 0.12, col.terra, true);
  outline(m.ink, f, shape, 0.125);
  for (const sg of [-1, 1]) for (const [a, b, r] of [[2.05, 0.95, 0.3], [1.45, 1.75, 0.24]]) { const c = disc(s + sg * a * k, z + b * high, r * k, 10); block(m.card, f, c, -0.2, 0.2, col.carved, true); outline(m.ink, f, c, 0.205); }
}

// --- Street fronts -------------------------------------------------------------

/** Brick and terracotta fronts on every side of the block that faces a street. */
function fronts(city: City) {
  const block4 = city.buildings.find((b) => b.name === "Victoria Quarter");
  if (!block4) return;
  const towers: Pt[] = [], inner = city.arcades.filter((a) => a.name !== "Queen Victoria Street");
  for (const [ring] of block4.polys) {
    const big = Math.max(...ring.map((p) => p[1])) > 150; // this outline runs on north into other buildings
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.5 || inner.some((x) => distance(mid, x.line) < x.w / 2 + 0.5) || (big && mid[1] > 135)) return;
      const z = (ground(...a) + ground(...b)) / 2 + 0.15;
      for (const p of [a, b]) { // posts hide the joins between fronts
        drum(m.card, p, z - 3, z + 4.55, 0.42, 0.42, col.dark, 8);
        drum(m.card, p, z + 4.55, z + 11.6, 0.38, 0.38, col.terra, 8);
      }
      const n = Math.max(1, Math.round(l / 5.2));
      for (let k = 0; k < n; k++) {
        const p = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n];
        shopBay(wall(p(k), p(k + 1), z), k, n);
      }
      // The cut-off corners carry little towers, one each.
      if (l < 2.6 && l > 1 && !big && !towers.some((t) => Math.hypot(t[0] - mid[0], t[1] - mid[1]) < 5)) { towers.push(mid); cupola(mid, wall(a, b, z)); }
    });
  }
}

function shopBay(f: Wall, i: number, n: number) {
  const w = f.w / 2, D = 0.33, o: Wall = { ...f, o: at(f, 0, 0, D).slice(0, 2) as Pt }, top = 11.35;
  const tint = { trim: col.terra, pane: col.pane, sash: col.sash };
  face(m.card, o, oblong(-w, -3, w, 0.5), [], 0, col.dark);
  face(m.card, o, oblong(-w, 0.4, w, 4.5), [], -0.05, col.dark);
  if (f.w > 2.6) {
    const r = w - 0.4, parts = [[-r, -r + (2 * r) * 0.36], [-r + 2 * r * 0.4, -r + 2 * r * 0.6], [-r + 2 * r * 0.64, r]];
    parts.forEach(([a, b], k) => { const p = oblong(a, k === 1 ? 0.1 : 0.55, b, 3.0); face(m.card, o, p, [], -0.03, col.pane); outline(m.ink, o, p, -0.025); face(m.card, o, arch((a + b) / 2, (b - a) / 2 - 0.04, 3.1, 3.12, 6).map(([s, z]): P2 => [s, 3.12 + (z - 3.12) * 0.45]), [], -0.03, col.pane); });
    for (const sg of [-1, 1]) block(m.card, o, oblong(sg > 0 ? w - 0.3 : -w, -1, sg > 0 ? w : -w + 0.3, 4.45), -0.05, 0.12, col.dark);
    const r1 = Math.min(1.85, w - 0.55), big = arch(0, r1, 4.95, 6.3, 14).map(([s, z]): P2 => [s, z > 6.3 ? 6.3 + (z - 6.3) * 0.85 : z]);
    const two = [-w * 0.42, w * 0.42], up = two.map((s) => oblong(s - 0.48, 8.75, s + 0.48, 10.7));
    face(m.card, o, oblong(-w, 4.4, w, top), [big, ...up], 0, col.brick);
    glaze(m, o, big, r1, 6.3, [-r1 * 0.4, r1 * 0.4], [6.3], tint);
    outline(m.ink, o, arch(0, r1 + 0.28, 6.3, 6.3, 14).slice(2).map(([s, z]): P2 => [s, 6.3 + (z - 6.3) * 0.88]), 0.01, false);
    up.forEach((h, k) => {
      glaze(m, o, h, 0.48, 0, [two[k]], [9.7], tint, two[k]);
      for (const q of [oblong(two[k] - 0.7, 10.72, two[k] + 0.7, 10.98), oblong(two[k] - 0.66, 8.5, two[k] + 0.66, 8.72)]) { block(m.card, o, q, 0, 0.12, col.terra); outline(m.ink, o, q, 0.125); }
      for (const sg of [-1, 1]) block(m.card, o, oblong(two[k] + (sg > 0 ? 0.5 : -0.64), 8.72, two[k] + (sg > 0 ? 0.64 : -0.5), 10.72), 0, 0.06, col.terra);
    });
    for (let k = 0; k < 5; k++) outline(m.fine, o, disc((k - 2) * 0.5, 8.18, 0.17, 8), 0.02);
  } else {
    const slim = f.w > 1.5 ? [arch(0, 0.45, 5.2, 6.8, 8), oblong(-0.4, 8.75, 0.4, 10.7)] : [];
    face(m.card, o, oblong(-w, 4.4, w, top), slim, 0, col.brick);
    if (slim.length) {
      glaze(m, o, slim[0], 0.45, 6.8, [0], [6.3], tint);
      glaze(m, o, slim[1], 0.4, 0, [0], [9.7], tint);
      const door = arch(0, Math.min(0.6, w - 0.2), 0.1, 2.9, 8);
      face(m.card, o, door, [], -0.03, col.pane);
      outline(m.ink, o, door, -0.025);
    }
  }
  run(m.card, o, -w, w, [[-0.05, 4.05], [0.2, 4.1], [0.2, 4.45], [0.32, 4.55], [0, 4.68]], col.dark, m.ink, false);
  run(m.card, o, -w, w, [[0, 7.95], [0.07, 8.0], [0.07, 8.36], [0.16, 8.42], [0, 8.5]], col.terra, m.ink, false);
  for (const s of [-w + 0.14, w - 0.14]) if (f.w > 2.6) block(m.card, o, oblong(s - 0.14, 4.68, s + 0.14, top), 0, 0.09, col.terra);
  cornice(o, -w, w, top);
  run(m.card, o, -w, w, [[0, 12], [-0.5, 12], [-0.5, 9]], col.terra, undefined, false);
  if (f.w > 2.6) {
    if (n < 3 ? i === 0 : i % 3 === 1) gable(o, 0, 12, Math.min(2.4, w - 0.1), 0.95);
    else { for (let s = -w + 0.2; s < w; s += 0.36) drum(m.card, at(o, s, 0, -0.05).slice(0, 2) as Pt, f.z + 12, f.z + 12.6, 0.09, 0.07, col.terra, 6); block(m.card, o, oblong(-w, 12.6, w, 12.78), -0.2, 0.08, col.terra, true); run(m.card, o, -w, w, [[0.08, 12.78], [-0.2, 12.78]], col.terra, m.ink, false); }
  }
}

function cupola(p: Pt, f: Frame) {
  const c: Pt = [p[0] - f.n[0] * 0.7, p[1] - f.n[1] * 0.7], z = f.z + 12;
  turned(m.card, c, z, [[1.75, 0], [1.75, 0.4], [1.6, 0.5], [1.6, 2.2], [1.95, 2.3], [1.95, 2.55], [1.7, 2.6]], col.terra, 8, m.ink, [1, 4, 5]);
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 4, g: Frame = { o: [c[0] + 1.49 * Math.cos(a), c[1] + 1.49 * Math.sin(a)], t: [-Math.sin(a), Math.cos(a)], n: [Math.cos(a), Math.sin(a)], z }; const h = arch(0, 0.24, 0.9, 1.65, 6); face(m.card, g, h, [], 0.02, col.pane); outline(m.ink, g, h, 0.025); }
  turned(m.card, c, z + 2.6, [[1.65, 0], [1.6, 0.6], [1.3, 1.25], [0.8, 1.75], [0.4, 1.95], [0.32, 2.15], [0.12, 2.5], [0.02, 2.75]], col.carved, 12, m.ink, [4], false);
}

// --- Queen Victoria Street -------------------------------------------------------

/** White steel columns carrying a glazed nave and aisles. The nave is coloured. */
function street(font: Font) {
  // The middle bay spans the way through Cross Arcade, so no column stands in it.
  const p1: Pt = [12.1, 83.14], p2: Pt = [19.2, 82.18], a = new Axis([-34, 90.3], p1, 11), over = new Axis(p1, p2, 11), b = new Axis(p2, [64.5, 76.65], 11), z = ground(0, 85);
  const E = 17.7, R = 20.4, A = 15.2, N = 2.75;
  let phase = 0;
  for (const x of [a, over, b]) {
    const bays = Math.round(x.length / 6.2), w = x.length / bays;
    for (let i = 0; i <= bays; i++) {
      const s = i * w, g = (o: number, y: number) => [...x.p(s, o), z + y];
      const shared = x !== a && i === 0; // the length before has put its last frame here
      if (!shared) for (const sg of [-1, 1]) {
        const p = x.p(s, sg * N), foot = ground(...p);
        drum(m.card, p, foot - 0.3, foot + 0.9, 0.24, 0.24, col.steel, 10);
        drum(m.card, p, foot + 0.9, foot + 1.05, 0.29, 0.2, col.steel, 10);
        drum(m.card, p, foot + 1.05, z + E, 0.15, 0.13, col.steel, 10);
        for (const y of [foot + 6, z + E - 1.4]) drum(m.card, p, y, y + 0.22, 0.2, 0.2, col.steel, 10);
        solids.push([[[-0.28, -0.28], [0.28, -0.28], [0.28, 0.28], [-0.28, 0.28]].map(([q, r]): Pt => [p[0] + q, p[1] + r])]);
        lamps.push([...x.p(s, sg * (N - 0.6)), foot + 4.1, 0.2], [...x.p(s, sg * (N + 0.6)), foot + 4.1, 0.2]);
        m.ink.line([...x.p(s, sg * (N - 0.6)), foot + 4.35], [...x.p(s, sg * (N + 0.6)), foot + 4.35]);
        beam(g(sg * N, E), g(0, R)); beam(g(sg * N, E - 0.1), g(sg * 5.4, A));
      }
      // Lattice across.
      if (!shared) { beam(g(-N, E), g(N, E)); beam(g(-N, E - 0.55), g(N, E - 0.55)); }
      if (!shared) for (let k = 0; k < 8; k++) { const o = -N + (k * N) / 4; m.ink.line(g(o, E - 0.55), g(o + N / 4, E)); m.ink.line(g(o, E), g(o + N / 4, E - 0.55)); }
      if (i === bays) continue;
      const h = (q: number, o: number, y: number) => [...x.p(s + q * w, o), z + y];
      for (const sg of [-1, 1]) {
        beam(h(0, sg * N, E), h(1, sg * N, E)); beam(h(0, 0, R), h(1, 0, R));
        // Clear aisles.
        const q = [h(0, sg * N, E - 0.1), h(1, sg * N, E - 0.1), h(1, sg * 5.45, A), h(0, sg * 5.45, A)];
        m.glass.tri(q[0], q[1], q[2], col.white); m.glass.tri(q[0], q[2], q[3], col.white);
        for (let k = 1; k < 6; k++) m.ink.line(h(k / 6, sg * N, E - 0.1), h(k / 6, sg * 5.45, A));
        // The coloured nave, pane by pane, and the light it drops on the floor.
        const U = 12, V = 6;
        for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) {
          const c = pane(phase + (i + u / U) * w, sg * (v + 0.5)), o = (k: number) => sg * N * (1 - k / V), y = (k: number) => E + ((R - E) * k) / V;
          const p = [h(u / U, o(v), y(v)), h((u + 1) / U, o(v), y(v)), h((u + 1) / U, o(v + 1), y(v + 1)), h(u / U, o(v + 1), y(v + 1))];
          m.stained.tri(p[0], p[1], p[2], c); m.stained.tri(p[0], p[2], p[3], c);
          m.fine.line(p[0], p[1]); m.fine.line(p[1], p[2]);
          const down = p.map(([r, t]) => [r, t, ground(r, t) + 0.1]);
          const [d0, d1, d2, d3] = sg > 0 ? [down[0], down[3], down[2], down[1]] : down;
          m.pools.tri(d0, d1, d2, c); m.pools.tri(d0, d2, d3, c);
        }
      }
    }
    phase += x.length;
  }
  // The lower glass canopy on Briggate, and a sign at each end.
  const c = new Axis([-54.5, 93.05], [-34, 90.3], 11), y = 10.4, zc = ground(-48, 92);
  const q = (s: number, o: number) => [...c.p(s, o), zc + y + 0.9 * (1 - Math.abs(o) / 5.45)];
  for (let s = 0; s < c.length - 0.1; s += c.length / 6) {
    const t = s + c.length / 6;
    for (const sg of [-1, 1]) { m.glass.tri(q(s, 0), q(t, 0), q(t, sg * 5.45), col.white); m.glass.tri(q(s, 0), q(t, sg * 5.45), q(s, sg * 5.45), col.white); beam(q(s, 0), q(s, sg * 5.45)); for (let k = 1; k < 4; k++) m.ink.line(q(s + (k * (t - s)) / 4, 0), q(s + (k * (t - s)) / 4, sg * 5.45)); }
    beam(q(s, 0), q(t, 0)); for (const sg of [-1, 1]) beam(q(s, sg * 5.4), q(t, sg * 5.4));
  }
  for (const [x, s, back] of [[c, 3.2, true], [b, b.length, false]] as const) {
    const f = x.slice(s, ground(...x.p(s, 0)), back);
    block(m.card, f, oblong(-5.4, 4.5, 5.4, 5.35), -0.15, 0.15, col.dark, true);
    run(m.card, f, -5.4, 5.4, [[0.15, 5.35], [-0.15, 5.35]], col.dark, m.ink, false);
    words(m.card, f, font, "VICTORIA QUARTER", 0.72, 0, 4.68, 0.16, col.cream, 1.6);
    words(m.card, x.slice(s, f.z, !back), font, "VICTORIA QUARTER", 0.72, 0, 4.68, 0.16, col.cream, 1.6);
  }
}

/** A white steel member: a thin square bar between two points. */
function beam(a: number[], b: number[], r = 0.07) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[1]) || 1;
  const i = [(-d[1] / flat) * r, (d[0] / flat) * r, 0], j = [(-d[2] * d[0]) / (l * flat) * r, (-d[2] * d[1]) / (l * flat) * r, (flat / l) * r];
  const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [i[0] * p + j[0] * q, i[1] * p + j[1] * q, i[2] * p + j[2] * q]);
  c.forEach((e, k) => { const g = c[(k + 1) % 4], add = (p: number[], q: number[]) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; m.card.tri(add(a, e), add(b, g), add(b, e), col.steel); m.card.tri(add(a, e), add(a, g), add(b, g), col.steel); });
}

const DYES = ["#2f5fa8", "#3f86b8", "#4f9c8a", "#7fae5a", "#e0b545", "#dd8a3e", "#c85a4a", "#9a5a93"].map((c) => new Color(c));
/** Slow ribbons of colour, like dyed cloth, broken by a pale thread now and then. */
function pane(s: number, v: number): Color {
  const wave = s * 0.085 + 0.9 * Math.sin(s * 0.13 + v * 0.35) + 0.5 * Math.sin(v * 0.8 - s * 0.05), k = ((wave % 1) + 1) % 1, t = k * DYES.length, i = Math.floor(t);
  const c = DYES[i].clone().lerp(DYES[(i + 1) % DYES.length], t - i), n = Math.sin(Math.round(s * 1.94) * 12.9898 + Math.round(v * 2) * 78.233) * 43758.5453, r = n - Math.floor(n);
  return r > 0.86 ? c.lerp(new Color("#fff3d2"), 0.75) : c.offsetHSL(0, 0, (r - 0.45) * 0.14);
}
