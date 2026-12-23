// Leeds Central Library, built as the Municipal Buildings, George Corson, 1878-84.
// The plan comes from the map and the lidar, the heights of walls, roofs and stacks from the lidar, the parts from the listing and photographs:
// three storeys over a rough basement, five bays to Calverley Street of which three come forward under pavilion roofs,
// and on the south a pavilion of three windows with a plainer wing of six, its attic lights in the roof.
// Guessed: the heights of the storeys, scaled from one photograph, and the north side, which is drawn like the south.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, box, courses, globe, hood, line, plan, sash, sheets, spot, steps, take, urn, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, block, disc, face, grow, oblong, outline, type P2, run, skin, turned, wall } from "./kit.ts";

const col = {
  stone: new Color("#d8c9a6"), trim: new Color("#e1d4b6"), rough: new Color("#cbba96"), brick: new Color("#bd8672"), slate: new Color("#c3c0b4"), lead: new Color("#d0cdc2"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"),
  door: new Color("#6b5d50"), iron: new Color("#5b564f"), globe: new Color("#f4eedd"),
};
const tint = { trim: col.trim, pane: col.pane, sash: col.sash };

const p = plan([-510.7, 284.3], 0.001);
/** Along Calverley Street and along the south, in metres. The pavilions come forward by OUT. */
const LONG = 51.6, DEEP = 35.7, OUT = 0.7, CORNER = 11.3, MID = [20.6, 31];
/** Heights above the south-west corner. */
const B = 15.4, Z = { base: 3, sill: 4.2, top: 9.5, string: 10.6, sill1: 12.4, top1: 16.9, string1: 17.7, sill2: 19.1, top2: 21.6, cornice: 22.4, roof: 23.2, parapet: 24.4 };

let m = sheets();
const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), B);

export function library(city: City, height: Height): Landmark {
  m = sheets();
  take(city, 78425269); // the map has the art gallery in the same outline: see gallery.ts
  const floors: Floor[] = [];
  const a = CORNER, [c, d] = MID, e = LONG - CORNER;
  // The west front steps back between its pavilions, and so do the two wings.
  const ring: Pt[] = [[0, 0], [a, 0], [a, OUT], [DEEP, OUT], [DEEP, LONG - OUT], [a, LONG - OUT], [a, LONG], [0, LONG], [0, e], [OUT, e], [OUT, d], [0, d], [0, c], [OUT, c], [OUT, a], [0, a]], plan = ring.map((q) => p(...q));
  const band = (s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: grow(plan, d), z: B + z })), c, m.ink, inked);
  band([[0.3, -2.5], [0.3, 2.6]], [], col.rough);
  band([[0.3, 2.6], [0.4, 2.7], [0.4, 2.9], [0, Z.base]], [1, 2]);
  for (const z of [Z.string, Z.string1]) band([[0, z], [0.12, z + 0.1], [0.12, z + 0.45], [0.42, z + 0.65], [0.42, z + 0.85], [0, z + 0.95]], [1, 3, 4]);
  band([[0, Z.cornice], [0.15, Z.cornice + 0.05], [0.15, Z.cornice + 0.3], [0.65, Z.cornice + 0.5], [0.65, Z.cornice + 0.7], [0, Z.roof], [-0.5, Z.roof]], [1, 3, 4, 5]);
  m.card.cap([grow(plan, -0.5)], B + Z.roof - 0.01, col.lead);

  plan.forEach((q, i) => {
    const g = wall(q, plan[(i + 1) % plan.length], B), w = g.w / 2;
    if (g.w < 2) { face(m.card, g, oblong(-w, Z.base - 0.1, w, Z.cornice), [], 0, col.stone); box(m.card, g, -w, Z.roof, w, Z.parapet, -0.4, 0, col.trim); return; }
    courses(m.fine, g, -w, w, 0, 2.5, 0.5, [], 1.3, 0.306);
    if (i === 3) { gableEnd(g); return; }
    const pavilion = [0, 6, 7, 11, 15].includes(i), wing = i === 2 || i === 4, n = wing ? 6 : 3;
    front(g, n, pavilion, i === 11);
    basement(g, n, pavilion, i === 11);
    if (wing) attic(g);
    else {
      balustrade(m, g, -w, w, Z.roof, Z.parapet - Z.roof, g.w / 3, col.trim, 0.4);
      dormer(g, pavilion);
    }
    if (pavilion) for (const s of [-w + 0.6, w - 0.6]) { // corner posts, each with its own curved top and an urn
      box(m.card, g, s - 0.6, Z.roof + 0.004, s + 0.6, Z.parapet + 1.3, -1.2, 0.06, col.trim); outline(m.ink, g, oblong(s - 0.6, Z.roof, s + 0.6, Z.parapet + 1.3), 0.066);
      const top: P2[] = Array.from({ length: 7 }, (_, k): P2 => { const x = 1 - k / 3; return [s + x * 0.75, Z.parapet + 1.3 + 0.45 * (1 - x * x)]; }); block(m.card, g, top, -1.3, 0.16, col.trim, true); outline(m.ink, g, top, 0.165);
      urn(m, spot(g, s, -0.55), B + Z.parapet + 1.6, 1, col.trim);
    }
  });

  spire(5.6, 5.6); spire(5.6, LONG - 5.6);
  crown(5.6, (c + d) / 2);
  wings();
  town(height, floors);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), [x, y] = p(DEEP / 2, LONG / 2), middle = new Vector3(x, B + 10, -y);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors, solids: [[plan]] as Poly[],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 75; },
  };
}

/** Three storeys: tall arches, arches with panels under them, and square windows. Pavilions have coupled shafts between the windows. */
function front(g: Wall, n: number, pavilion: boolean, town: boolean) {
  const w = g.w / 2, room = g.w - (pavilion ? 2.2 : 1.2), gap = room / n, holes: P2[][] = [];
  for (let i = 0; i < n; i++) {
    const s = (i - (n - 1) / 2) * gap, half = pavilion ? 0.72 : 0.88;
    if (town && i === 1) { // the main door
      const r = arch(s, 1.15, Z.base, 7.6, 10); holes.push(r); face(m.card, g, r, [], -0.4, col.door); skinIn(g, r); outline(m.ink, g, r, 0.006); line(m.ink, g, s, Z.base, s, 7.6, -0.39); line(m.ink, g, s - 1.15, 7.6, s + 1.15, 7.6, -0.39); hood(m, g, s, 1.15, 7.6, 0.4, 0.2, col.trim, 0.25);
    } else { holes.push(sash(m, g, s, half, Z.sill, Z.top, tint, true, 2, 4)); hood(m, g, s, half, Z.top - half, 0.28, 0.12, col.trim, 0.14); }
    holes.push(sash(m, g, s, half, Z.sill1, Z.top1, tint, true, 2, 3)); hood(m, g, s, half, Z.top1 - half, 0.28, 0.12, col.trim, 0.14);
    if (pavilion) for (const e of [-0.52, 0.52]) holes.push(sash(m, g, s + e, 0.38, Z.sill2, Z.top2, tint, false, 1, 2)); // pairs at the top
    else holes.push(sash(m, g, s, 0.7, Z.sill2, Z.top2, tint, false, 2, 2));
    for (const z of [Z.sill1]) { const r = oblong(s - half - 0.1, z - 0.78, s + half + 0.1, z - 0.1); block(m.card, g, r, 0, 0.1, col.trim); outline(m.ink, g, r, 0.105); for (let k = 1; k < 6; k++) line(m.fine, g, s + (k / 3 - 1) * half, z - 0.7, s + (k / 3 - 1) * half, z - 0.18, 0.106); }
    box(m.card, g, s - half - 0.2, Z.sill2 - 0.2, s + half + 0.2, Z.sill2, 0, 0.12, col.trim);
  }
  face(m.card, g, oblong(-w, Z.base - 0.1, w, Z.cornice), holes, 0, col.stone);
  courses(m.fine, g, -w, w, Z.base, Z.string, 0.5, holes);
  const shafts = pavilion ? Array.from({ length: n + 1 }, (_, i) => i).flatMap((i) => { const s = (i - n / 2) * gap; return i === 0 ? [s - 0.45, s + 0.1] : i === n ? [s - 0.1, s + 0.45] : [s - 0.27, s + 0.27]; }) : [];
  for (const s of shafts) for (const [z0, z1] of [[Z.base, Z.string], [Z.string + 0.95, Z.string1], [Z.string1 + 0.95, Z.cornice]]) {
    turned(m.card, spot(g, s, 0.2), B, [[0.2, z0 + 0.35], [0.17, z1 - 0.6]], col.stone, 6);
    box(m.card, g, s - 0.24, z0, s + 0.24, z0 + 0.36, 0, 0.44, col.trim); box(m.card, g, s - 0.24, z1 - 0.62, s + 0.24, z1, 0, 0.44, col.trim); outline(m.fine, g, oblong(s - 0.24, z1 - 0.62, s + 0.24, z1), 0.445);
  }
  if (!pavilion) { for (const z of [Z.top - 0.9, Z.top1 - 0.9]) { let x = -w; for (const h of [...holes.filter((h) => h.length > 5 && Math.abs(Math.max(...h.map((q) => q[1])) - z - 0.9) < 0.01).map((h) => [h[0][0] - 0.3, h[1][0] + 0.3]), [w, w]]) { if (h[0] > x + 0.05) run(m.card, g, x, h[0], [[0, z], [0.1, z + 0.02], [0.1, z + 0.2], [0, z + 0.22]], col.trim, m.fine); x = h[1]; } } }
}
const skinIn = (g: Wall, r: P2[]) => r.forEach((a, i) => { const b = r[(i + 1) % r.length], q = (c: P2, d: number) => [g.o[0] + g.t[0] * c[0] + g.n[0] * d, g.o[1] + g.t[1] * c[0] + g.n[1] * d, B + c[1]]; m.card.tri(q(a, 0), q(b, 0), q(b, -0.4), col.trim); m.card.tri(q(a, 0), q(b, -0.4), q(a, -0.4), col.trim); });

function basement(g: Wall, n: number, pavilion: boolean, door: boolean) {
  const gap = (g.w - (pavilion ? 2.2 : 1.2)) / n;
  for (let i = 0; i < n; i++) { if (door && i === 1) continue; const s = (i - (n - 1) / 2) * gap, r = oblong(s - 0.7, 0.95, s + 0.7, 2.3); face(m.card, g, r, [], 0.315, col.pane); outline(m.ink, g, r, 0.32); line(m.ink, g, s, 0.95, s, 2.3, 0.32); }
}

/** A dormer in stone under a curved gable. Pavilions have a pair of windows in theirs. */
function dormer(g: Wall, big: boolean) {
  const at = big ? [0] : [-g.w / 3, 0, g.w / 3], half = big ? 1.75 : 0.62, top = big ? 27 : 25.6;
  for (const s of at) {
    const shape: P2[] = [[s - half, Z.roof + 0.01], [s + half, Z.roof + 0.01], [s + half, top], ...Array.from({ length: 9 }, (_, k): P2 => { const x = 1 - k / 4; return [s + x * (half + 0.2), top + half * 0.62 * (1 - x * x) + 0.02]; }), [s - half, top]];
    block(m.card, g, shape, -2.6, 0.12, col.stone, true); outline(m.ink, g, shape.slice(2), 0.126, false);
    const curve = shape.slice(3, 12); block(m.card, g, [...curve, ...curve.map(([x, z]): P2 => [s + (x - s) * 0.86, z - 0.24]).reverse()], 0.12, 0.34, col.trim); outline(m.ink, g, curve, 0.345, false);
    for (const e of big ? [-0.72, 0.72] : [0]) { const r = big ? oblong(s + e - 0.42, 24.75, s + e + 0.42, 26.6) : arch(s, 0.34, 24.5, 25.4, 6); face(m.card, g, r, [], 0.13, col.pane); outline(m.ink, g, r, 0.135); line(m.ink, g, s + e, r[0][1], s + e, big ? 26.6 : 25.74, 0.135); }
    if (big) { outline(m.fine, g, disc(s, top + 0.42, 0.26, 10), 0.13); urn(m, spot(g, s, 0), B + top + half * 0.62, 0.95, col.trim); }
  }
}

/** A roof like a tall tent with a ring of vents, over a corner pavilion. */
function spire(u: number, v: number) {
  const c = p(u, v), q = Math.SQRT2, a = Math.PI / 4;
  turned(m.card, c, B, [[4.9 * q, Z.roof], [3.7 * q, 27.4], [2.75 * q, 30.6]], col.slate, 4, m.ink, [0], true, a);
  turned(m.card, c, B, [[2.75 * q, 30.6], [2.95 * q, 30.65], [2.75 * q, 31.1]], col.lead, 4, m.ink, [1, 2], false, a);
  turned(m.card, c, B, [[2.75 * q, 31.08], [1.6 * q, 33.4], [0.75 * q, 35.6], [0.3 * q, 37.4]], col.lead, 4, m.ink, [], true, a);
  turned(m.card, c, B, [[0.35, 37.35], [0.4, 37.6], [0.12, 37.9], [0.3, 38.3], [0.1, 38.6], [0.22, 39], [0.03, 40.6]], col.lead, 6, m.fine, [1, 3]);
  for (let k = 0; k < 4; k++) { const x = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p(u + i * 2.86, v + j * 2.86)), g = wall(x[k], x[(k + 1) % 4], B); for (let i = 0; i < 5; i++) face(m.card, g, disc((i - 2) * 1.05, 30.86, 0.17, 6), [], 0.1, col.door); }
}

/** The middle roof: longer, cut off flat, with iron cresting. */
function crown(u: number, v: number) {
  const r = (a: number, b: number): Pt[] => [p(u - a, v - b), p(u + a, v - b), p(u + a, v + b), p(u - a, v + b)];
  skin(m.card, [{ pts: r(4.9, 4.7), z: B + Z.roof }, { pts: r(3.7, 3.4), z: B + 28 }, { pts: r(2.9, 2.5), z: B + 31.8 }], col.slate, m.ink, [0]);
  skin(m.card, [{ pts: r(2.9, 2.5), z: B + 31.8 }, { pts: r(3.1, 2.7), z: B + 31.85 }, { pts: r(3.1, 2.7), z: B + 32.15 }], col.lead, m.ink, [1, 2]);
  m.card.cap([r(3.1, 2.7)], B + 32.15, col.lead);
  const top = r(3, 2.6);
  top.forEach((a, i) => {
    const g = wall(a, top[(i + 1) % 4], B), w = g.w / 2, n = Math.round(g.w / 0.45);
    line(m.ink, g, -w, 32.95, w, 32.95, 0); for (let k = 0; k <= n; k++) { const s = (k / n) * g.w - w; line(m.ink, g, s, 32.15, s, k % 2 ? 32.95 : 33.25, 0); }
    turned(m.card, a, B, [[0.14, 32.1], [0.08, 32.9], [0.2, 33.3], [0.02, 34.4]], col.lead, 6);
  });
}

/** The low storey of windows in the roof of the wings, their slates, and the stacks at each end. */
function attic(g: Wall) {
  const w = g.w / 2, n = 6, gap = (g.w - 1.2) / n;
  box(m.card, g, -w, Z.roof - 0.005, w, Z.roof + 0.5, -0.5, 0, col.trim); line(m.ink, g, -w, Z.roof + 0.5, w, Z.roof + 0.5, 0.005);
  for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * gap; box(m.card, g, s - 0.62, Z.roof + 0.006, s + 0.62, Z.roof + 1.5, -1.9, -0.06, col.stone); const r = arch(s, 0.36, Z.roof + 0.55, Z.roof + 1.5, 6), h = { ...g, o: spot(g, 0, -0.06) }; block(m.card, h, arch(s, 0.72, Z.roof + 1.49, Z.roof + 1.5, 8), -1.9, 0.1, col.lead, true); outline(m.ink, h, arch(s, 0.72, Z.roof + 1.49, Z.roof + 1.5, 8), 0.105); face(m.card, h, r, [], 0.104, col.pane); outline(m.ink, h, r, 0.108); }
}

function wings() {
  for (const south of [true, false]) {
    const v = (x: number) => (south ? x : LONG - x), peak = south ? 26.2 : 24.9, u0 = CORNER + 0.8, u1 = DEEP - 0.02;
    // Front slates, a row of clerestory windows, and the main roof behind.
    const g = south ? f([u0, v(3.6)], [u1, v(3.6)]) : f([u1, v(3.6)], [u0, v(3.6)]), w = g.w / 2;
    const quad = (a: [number, number], b: [number, number]) => { const A = [...p(u0, v(a[0])), B + a[1]], C = [...p(u1, v(a[0])), B + a[1]], D = [...p(u1, v(b[0])), B + b[1]], E = [...p(u0, v(b[0])), B + b[1]]; if (south) { m.card.tri(A, C, D, col.slate); m.card.tri(A, D, E, col.slate); } else { m.card.tri(A, D, C, col.slate); m.card.tri(A, E, D, col.slate); } m.ink.line(A, C); m.ink.line(E, D); };
    quad([1.2, Z.roof], [3.6, peak - 1.9]); face(m.card, g, oblong(-w, peak - 1.95, w, peak - 0.1), [], 0, col.stone);
    for (let i = 0; i < 6; i++) for (const e of [-0.85, 0, 0.85]) { const s = ((i + 0.5) / 6 - 0.5) * g.w + e, r = oblong(s - 0.32, peak - 1.45, s + 0.32, peak - 0.45); face(m.card, g, r, [], 0.01, col.pane); outline(m.fine, g, r, 0.015); }
    quad([3.3, peak - 0.12], [7.2, peak + 0.5]);
    const back = south ? f([u1, v(10.8)], [u0, v(10.8)]) : f([u0, v(10.8)], [u1, v(10.8)]); face(m.card, back, oblong(-w, Z.roof - 0.1, w, peak - 0.6), [], 0, col.stone);
    { const A = [...p(u0, v(7.2)), B + peak + 0.5], C = [...p(u1, v(7.2)), B + peak + 0.5], D = [...p(u1, v(10.9)), B + peak - 0.62], E = [...p(u0, v(10.9)), B + peak - 0.62]; if (south) { m.card.tri(A, C, D, col.slate); m.card.tri(A, D, E, col.slate); } else { m.card.tri(A, D, C, col.slate); m.card.tri(A, E, D, col.slate); } m.ink.line(D, E); }
    // Ends of the roof, one of them brick, then the stacks.
    const end = (u: number, east: boolean) => {
      const q: P2[] = [[1.2, Z.roof - 0.1], [10.8, Z.roof - 0.1], [10.8, peak - 0.6], [7.2, peak + 0.45], [3.6, peak - 0.1], [3.6, peak - 1.9]], h = east === south ? f([u, v(0)], [u, v(10.8)]) : f([u, v(10.8)], [u, v(0)]), k = east === south ? 1 : -1;
      const flip = east ? h : wall(spot(h, h.w / 2), spot(h, -h.w / 2), B), sg = east ? k : -k; const r = q.map(([x, z]): P2 => [sg * (x - 5.4), z]); face(m.card, flip, sg > 0 ? r : r.reverse(), [], 0, east ? col.brick : col.stone);
    };
    end(u0, false); end(u1, true);
    for (const u of [u0 + 0.9, u1 - 0.95]) {
      const s = south ? f([u - 0.75, v(4.6)], [u + 0.75, v(4.6)]) : f([u + 0.75, v(4.6)], [u - 0.75, v(4.6)]);
      box(m.card, s, -0.75, Z.roof, 0.75, 28.4, -4.6, 0, col.stone); box(m.card, s, -0.9, 28.4, 0.9, 28.95, -4.75, 0.15, col.trim); outline(m.ink, s, oblong(-0.9, 28.4, 0.9, 28.95), 0.155); outline(m.ink, s, oblong(-0.75, 24, 0.75, 28.4), 0.006, false);
      for (let k = 0; k < 6; k++) turned(m.card, spot(s, 0, -0.45 - k * 0.74), B, [[0.2, 28.94], [0.15, 29.5]], col.brick, 6);
    }
  }
}

/** The east end stands against the gallery. What shows over its roof is brick. */
function gableEnd(g: Wall) { face(m.card, g, oblong(-g.w / 2, Z.base - 0.1, g.w / 2, Z.cornice), [], 0, col.brick); }

/** Steps and lamps at the door on Calverley Street. */
function town(height: Height, floors: Floor[]) {
  const g = f([0, MID[1]], [0, MID[0]]), half = 1.9, z0 = height(...spot(g, 0, 4)) - B, n = Math.max(3, Math.round((Z.base - z0) / 0.165));
  steps(m, g, -half, half, z0, Z.base - 0.01, n, 0.3, 0.42, col.trim, floors, true);
  floors.push({ poly: [[spot(g, -half, 0), spot(g, -half, 0.44), spot(g, half, 0.44), spot(g, half, 0)]], z: B + Z.base - 0.01 });
  for (const s of [-half - 0.35, half + 0.35]) { box(m.card, g, s - 0.34, z0 - 1, s + 0.34, Z.base, 0.42, 1.2, col.trim); globe(m, spot(g, s, 0.8), B + Z.base, 2, col); }
  for (const s of [-1.62, 1.62]) { turned(m.card, spot(g, s, 0.4), B, [[0.26, Z.base], [0.22, 8.4], [0.36, 9]], col.stone, 8, m.fine, [0, 1, 2]); }
  box(m.card, g, -2, 9, 2, 9.35, 0, 0.8, col.trim); outline(m.ink, g, oblong(-2, 9, 2, 9.35), 0.805);
}
