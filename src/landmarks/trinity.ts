// Trinity Leeds, 2013: the hall and the eight glass shells over it.
// The plan of the hall comes from the lidar. The shells follow photographs and published figures:
// eight pieces that slide over each other, about 48 m across the middle, 30 m above the street.
// Guessed: the outline of each shell, the galleries, and every shopfront.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Poly, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import { ATRIUM, TO_BRIGGATE, WAYS_IN } from "./atrium.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, drum, face, type Frame, oblong, outline, run, wall } from "./kit.ts";

const col = {
  slab: new Color("#ece5d5"), edge: new Color("#d9d0bc"), dark: new Color("#6d6861"), pane: new Color("#a3b0ad"), steel: new Color("#f2f0e8"), floor: new Color("#e9e2d3"), joint: new Color("#d8cfbd"),
  white: new Color("#ffffff"), signs: ["#9aa7b3", "#b39c8c", "#a3ad97", "#b0a78f", "#a99aac"].map((c) => new Color(c)),
};

const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), glass: new Sheet() };

export function trinity(height: Height): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  const z = height(-180, -102), solids: Poly[] = [];

  // Paving, to the slope.
  const S = 6;
  for (let x = -252; x < -86; x += S) for (let y = -132; y < -40; y += S) {
    const quad: Pt[] = [[x, y], [x + S, y], [x + S, y + S], [x, y + S]];
    const p = clip(quad, ATRIUM_PARTS);
    for (const q of p) m.card.cap([q], ([a, b]) => height(a, b) + 0.1, (Math.round(x / S) + Math.round(y / S)) % 2 ? col.floor : col.joint);
  }

  // Shops and galleries round the hall.
  // At two of the ways in the building stops short of the outline that the baker cut.
  const hall = ATRIUM.map(([x, y]): Pt => (x < -253 ? [y > -90 ? -251.9 : -251, y] : x > -170 && y === -40 ? [x, -42.7] : [x, y]));
  hall.forEach((a, i) => {
    if (WAYS_IN.includes(i)) return;
    const b = hall[(i + 1) % hall.length], f = wall(b, a, z), n = Math.max(1, Math.round(f.w / 7));
    // The way through to Briggate leaves by a doorway in this wall, with the upper floors running over it.
    const door = Math.abs(a[0] - TO_BRIGGATE.line[0][0]) < 1.5 && Math.abs(b[0] - TO_BRIGGATE.line[0][0]) < 1.5;
    if (door) for (const sg of [-1, 1]) {
      const c: Pt = [a[0], TO_BRIGGATE.line[0][1] + (sg * TO_BRIGGATE.w) / 2];
      shops(sg > 0 ? wall(b, c, z) : wall(c, a, z), i * 3 + sg, [0]);
      block(m.card, { ...f, o: c }, oblong(-0.15, -1.5, 0.15, 4.6), -0.3, 0.25, col.edge);
    }
    if (door) block(m.card, { ...f, o: [a[0], TO_BRIGGATE.line[0][1]] }, oblong(-TO_BRIGGATE.w / 2, 4.4, TO_BRIGGATE.w / 2, 9), -0.05, 0.06, col.edge, true);
    for (let k = 0; k < n; k++) {
      const p = (t: number): Pt => [b[0] + ((a[0] - b[0]) * t) / n, b[1] + ((a[1] - b[1]) * t) / n];
      shops(wall(p(k), p(k + 1), z), i * 3 + k, door ? FLOORS : [0, ...FLOORS]);
    }
    galleries(f, i);
  });

  // The shells: the big one in the middle, the others tucked under it or over each other.
  dome([-181, -103.5], 26.5, 22, z + 16.3, 10);
  vault([-160, -100.7], [-146, -100.7], 7.6, z + 15, 4.2);
  vault([-148, -100.7], [-131, -100.7], 7, z + 14.2, 3.6);
  vault([-171, -84], [-171, -62], 5, z + 14.6, 2.8);
  vault([-171, -64], [-171, -38.5], 4.8, z + 13.8, 2.5);
  vault([-206, -90.5], [-230, -90.5], 5.6, z + 14.8, 3);
  vault([-228, -90.5], [-253, -90.5], 5.4, z + 14, 2.7);
  vault([-176.5, -117], [-172, -131], 8.6, z + 12.6, 3.8);

  // White steel holding it up: posts round the dome, and two great arches at the Boar Lane end.
  for (const p of [[-202, -90], [-159.5, -96.5], [-159.5, -105], [-193.5, -100.5], [-183.5, -112], [-170, -89], [-190, -89]] as Pt[]) {
    const foot = height(...p);
    drum(m.card, p, foot - 0.3, z + 14.5, 0.3, 0.26, col.steel, 10);
    for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 2 + 0.6; beam(m.card, [...p, z + 13.6], [p[0] + 3 * Math.cos(t), p[1] + 3 * Math.sin(t), z + 17.2], 0.14, col.steel); }
    solids.push([[[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]].map(([a, b]): Pt => [p[0] + a, p[1] + b])]);
  }
  const arch = (a: Pt, b: Pt, top: number) => {
    const n = 18, p = (k: number) => { const t = (k / n) * Math.PI, s = 0.5 - 0.5 * Math.cos(t); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, height(...a) - 0.3 + top * Math.sin(t) ** 0.8]; };
    for (let k = 0; k < n; k++) beam(m.card, p(k), p(k + 1), 0.26, col.steel);
    for (const e of [a, b]) solids.push([[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]].map(([x, y]): Pt => [e[0] + x, e[1] + y])]);
  };
  arch([-179.4, -129.6], [-169.3, -128], 15.5);
  arch([-178.6, -124.5], [-168.6, -121.5], 14);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), new LineSegments(m.ink.edges(), ink), detail);
  const spots = [[-181, -102], [-240, -90], [-140, -100], [-171, -55], [-174, -128]].map(([a, b]) => new Vector3(a, z + 6, -b));
  return {
    group, solids, floors: [],
    update(camera: PerspectiveCamera) {
      const reach = 60 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

/** The hall in convex pieces, for laying the floor. */
const ATRIUM_PARTS: Pt[][] = [
  [[-254, -94.5], [-206, -94.5], [-206, -86.5], [-254, -86.5]],
  [[-206, -94.5], [-200, -98], [-162, -98], [-162, -86.5], [-206, -86.5]],
  [[-200, -98], [-195, -103], [-158, -103], [-158, -98]],
  [[-162, -98], [-158, -98], [-158, -95], [-162, -86.5]],
  [[-195, -103], [-187.5, -111], [-162, -109.5], [-158, -106.5], [-158, -103]],
  [[-187.5, -111], [-182, -117], [-169.5, -114], [-162, -109.5]],
  [[-182, -117], [-180, -129], [-164.5, -119], [-169.5, -114]],
  [[-158, -106.5], [-134, -106.5], [-134, -95], [-158, -95]],
  [[-174.5, -86.5], [-167.5, -86.5], [-167.5, -40], [-174.5, -40]],
];

/** A tile cut to each convex piece it touches. */
function clip(tile: Pt[], parts: Pt[][]): Pt[][] {
  return parts.map((part) => part.reduce((poly: Pt[], a, i) => {
    const b = part[(i + 1) % part.length], side = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    return poly.flatMap((p, k) => {
      const q = poly[(k + 1) % poly.length], s = side(p), t = side(q), out: Pt[] = s >= 0 ? [p] : [];
      if (s > 0 !== t > 0 && Math.abs(s - t) > 1e-9) out.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
      return out;
    });
  }, tile)).filter((p) => p.length > 2 && Math.abs(p.reduce((s, [x, y], k) => { const [u, v] = p[(k + 1) % p.length]; return s + x * v - u * y; }, 0)) > 0.02);
}

const FLOORS = [4.9, 9.7];

/** Three storeys of glass-fronted shops, one unit wide. */
function shops(f: Frame & { w: number }, i: number, floors: number[]) {
  const w = f.w / 2, g: Frame = { ...f, o: at(f, 0, 0, 0.12).slice(0, 2) as Pt };
  floors.forEach((z) => {
    const k = [0, ...FLOORS].indexOf(z);
    face(m.card, g, oblong(-w, z - (k ? 0 : 1.5), w, z + (k === 2 ? 4.6 : 4.4)), [], 0, col.edge);
    if (f.w < 1.6) return;
    const pane = oblong(-w + 0.35, z + 0.15, w - 0.35, z + 3.1), board = oblong(-w + 0.35, z + 3.2, w - 0.35, z + 3.95);
    face(m.card, g, pane, [], 0.03, col.pane);
    outline(m.ink, g, pane, 0.035);
    for (const s of [-0.33, 0, 0.33]) outline(m.fine, g, [[s * f.w, z + 0.15], [s * f.w, z + 3.1]], 0.035, false);
    block(m.card, g, board, 0, 0.12, col.signs[(i * 2 + k * 3) % col.signs.length]);
    outline(m.ink, g, board, 0.125);
  });
}

/** Walkways with glass rails on the upper floors. */
function galleries(f: Frame & { w: number }, i: number) {
  const w = f.w / 2, out = f.w > 9 && i !== 16 && i !== 18 ? 2.2 : 0.7;
  for (const z of FLOORS) {
    run(m.card, f, -w, w, [[0.1, z - 0.5], [out, z - 0.42], [out, z], [0.1, z]], col.slab, m.ink);
    const top = z + 1.05, q = [at(f, -w, z, out - 0.06), at(f, w, z, out - 0.06), at(f, w, top, out - 0.06), at(f, -w, top, out - 0.06)];
    m.glass.tri(q[0], q[1], q[2], col.white); m.glass.tri(q[0], q[2], q[3], col.white);
    m.ink.line(q[3], q[2]);
    for (let s = -w + 1.2; s < w; s += 1.5) m.fine.line(at(f, s, z, out - 0.06), at(f, s, top, out - 0.06));
  }
}

/** Panes on a net of curved steel. `p` takes a square, -1 to 1 each way, to the surface. */
function net(p: (s: number, t: number) => number[], nu: number, nv: number) {
  const g = (i: number, j: number) => p((i / nu) * 2 - 1, (j / nv) * 2 - 1);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const a = g(i, j);
    if (i < nu) m.ink.line(a, g(i + 1, j));
    if (j < nv) m.ink.line(a, g(i, j + 1));
    if (i === nu || j === nv) continue;
    m.glass.tri(a, g(i + 1, j), g(i + 1, j + 1), col.white); m.glass.tri(a, g(i + 1, j + 1), g(i, j + 1), col.white);
  }
}

/** The great shell. A square net pulled out to an oval, set corner-on, so the panes run as diamonds. */
function dome(c: Pt, a: number, b: number, rim: number, rise: number) {
  const p = (s: number, t: number) => {
    const x = s * Math.sqrt(1 - (t * t) / 2), y = t * Math.sqrt(1 - (s * s) / 2), r = Math.min(1, x * x + y * y), u = (x - y) * Math.SQRT1_2, v = (x + y) * Math.SQRT1_2;
    return [c[0] + a * u, c[1] + b * v, rim + rise * (1 - r) ** 0.62];
  };
  net(p, 20, 20);
  const n = 72, e = (k: number) => { const t = (k / n) * 2 * Math.PI; return [c[0] + a * Math.cos(t), c[1] + b * Math.sin(t), rim]; };
  for (let k = 0; k < n; k++) beam(m.card, e(k), e(k + 1), 0.24, col.steel);
}

/** A smaller shell over an arm of the hall: bowed across, and a little along. */
function vault(a: Pt, b: Pt, half: number, rim: number, rise: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const p = (s: number, t: number) => {
    const d = ((s + 1) / 2) * l, o = t * half;
    return [a[0] + u[0] * d - u[1] * o, a[1] + u[1] * d + u[0] * o, rim + rise * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) * (1 - 0.14 * s * s)];
  };
  net(p, Math.max(4, Math.round(l / 2.2)), 8);
  for (const s of [-1, 1]) for (let j = 0; j < 14; j++) beam(m.card, p(s, (j / 7) - 1), p(s, (j + 1) / 7 - 1), 0.17, col.steel);
  for (const t of [-1, 1]) beam(m.card, p(-1, t), p(1, t), 0.13, col.steel);
}
