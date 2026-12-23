// Leeds City Museum, built as the Mechanics' Institute, Cuthbert Brodrick, 1865-68.
// Plan and heights come from the lidar, the parts from the listing and photographs: one tall storey on a sloping base, twelve windows
// under decorated round heads, a great arched door under a curved pediment, and the round lecture hall behind. North and east are brick.
// Guessed: the shape of the ventilator, and the windows of the north side, which follow the listing's count.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, courses, globe, hood, line, plan, sash, sheets, spot, steps, take, urn, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, block, disc, face, grow, oblong, outline, type P2, sides, skin, turned, wall, words } from "./kit.ts";

const col = {
  stone: new Color("#cdbd9a"), trim: new Color("#d9cbac"), rough: new Color("#bfae8b"), brick: new Color("#c08a77"), slate: new Color("#b0b0aa"), lead: new Color("#c6c5bb"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"),
  door: new Color("#64838a"), gold: new Color("#d8b050"), iron: new Color("#4a4036"), globe: new Color("#f4eedd"),
};
const tint = { trim: col.trim, pane: col.pane, sash: col.sash };
/** u runs along the front from north to south, v goes in from Cookridge Street. */
const p = plan([-390, 458.05], -1.322), HALF = 23.1, DEEP = 37;
const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), 0);
const Z = { foot: 20.5, base: 27.5, sill: 28.7, top: 32.1, spring: 33, cornice: 38.3, eaves: 39.3, parapet: 40.7 };
let m = sheets();

export function museum(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  take(city, 78507122);
  const floors: Floor[] = [], solids: Poly[] = [], W = 5;
  const ring: Pt[] = [[-HALF, 0], [-W, 0], [-W, -0.5], [W, -0.5], [W, 0], [HALF, 0], [HALF, DEEP], [-HALF, DEEP]], q = ring.map((a) => p(...a));
  const band = (s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: grow(q, d), z })), c, m.ink, inked);
  solids.push([q]);
  band([[0, 36.2], [0.14, 36.25], [0.14, 36.5], [0, 36.55]], [1, 2]);
  band([[0, Z.cornice - 0.6], [0.15, Z.cornice - 0.5], [0.15, Z.cornice], [0.8, 38.7], [0.95, 39], [0.95, 39.2], [0.1, Z.eaves]], [1, 2, 4, 5]);
  band([[0.1, Z.eaves], [0.1, 40.4], [0.25, 40.45], [0.25, Z.parapet], [-0.6, Z.parapet], [-0.6, 39.6]], [1, 2, 3, 4], col.stone);
  m.card.cap([grow(q, -0.6)], 39.61, col.lead);
  arcade(f([-HALF, 0], [-W, 0]), 6, height); arcade(f([W, 0], [HALF, 0]), 6, height); arcade(f([HALF, 0], [HALF, DEEP]), 12, height);
  for (const e of [f([-W, 0], [-W, -0.5]), f([W, -0.5], [W, 0])]) face(m.card, e, oblong(-0.25, Z.foot, 0.25, Z.cornice), [], 0, col.stone);
  door(f([-W, -0.5], [W, -0.5]), height, floors, solids, roman);
  // The north side is brick, with twelve plain windows on each floor. The east side is hidden in a yard.
  const north = f([-HALF, DEEP], [-HALF, 0]), holes: P2[][] = [], gap = (DEEP - 2.4) / 12;
  for (let i = 0; i < 12; i++) { const s = (i - 5.5) * gap; for (const [a, b] of [[27.2, 30], [32.8, 35.6]]) { holes.push(sash(m, north, s, 0.55, a, b, tint, false, 2, 2)); box(m.card, north, s - 0.7, a - 0.18, s + 0.7, a, 0, 0.12, col.trim); } }
  face(m.card, north, oblong(-DEEP / 2, Z.foot, DEEP / 2, Z.cornice), holes, 0, col.brick);
  for (const z of [26, 31.6]) { box(m.card, north, -DEEP / 2, z, DEEP / 2, z + 0.3, 0, 0.1, col.trim); line(m.ink, north, -DEEP / 2, z + 0.3, DEEP / 2, z + 0.3, 0.105); }
  for (const e of [-1, 1]) box(m.card, north, e * (DEEP / 2 - 0.7) - 0.65, Z.foot, e * (DEEP / 2 - 0.7) + 0.65, 37.6, 0, 0.18, col.trim);
  const east = f([HALF, DEEP], [-HALF, DEEP]); face(m.card, east, oblong(-HALF, Z.foot, HALF, Z.cornice), [], 0, col.brick);
  for (const [u, v] of [[-HALF, 0], [HALF, 0], [HALF, DEEP]]) { const c = p(u + (u < 0 ? 0.5 : -0.5), v ? v - 0.5 : 0.5); turned(m.card, c, 0, [[1.05, Z.parapet - 0.3], [1.05, 41.7], [1.2, 41.8], [1.2, 42]], col.trim, 4, m.ink, [1, 2, 3], true, -1.322 + Math.PI / 4); urn(m, c, 42, 1.5, col.trim, 8); }
  roofs();

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), [x, y] = p(0, 15), middle = new Vector3(x, 32, -y);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors, solids,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 70; },
  };
}

/** Tall windows between piers, each under a carved round head with a small round light above, and gilt iron at the sill. */
function arcade(g: Wall, n: number, height: Height) {
  const w = g.w / 2, gap = (g.w - 2.6) / n, holes: P2[][] = [], low: P2[][] = [], d = 0.5;
  for (let i = 0; i < n; i++) {
    const s = (i - (n - 1) / 2) * gap, half = Math.min(0.92, gap * 0.33);
    holes.push(sash(m, g, s, half, Z.sill, Z.top, tint, false, 2, 3));
    const head = arch(s, half, Z.top + 0.25, Z.spring, 8); block(m.card, g, head, 0, 0.05, col.rough); outline(m.ink, g, head, 0.055); for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; line(m.fine, g, s, Z.spring - 0.3, s + half * 0.9 * Math.cos(a), Z.spring + half * 0.9 * Math.sin(a), 0.056); }
    hood(m, g, s, half, Z.spring, 0.4, 0.16, col.trim, 0, 8);
    block(m.card, g, disc(s, 35.4, 0.42, 12), 0, 0.1, col.trim); face(m.card, g, disc(s, 35.4, 0.26, 10), [], 0.11, col.pane); outline(m.ink, g, disc(s, 35.4, 0.42, 12), 0.105);
    for (const e of [-1, 1]) if (e > 0 || !i) { const x = s + (e * gap) / 2, r = oblong(x - 0.3, Z.base, x + 0.3, Z.spring - 0.2); block(m.card, g, r, 0, 0.14, col.trim); outline(m.ink, g, r, 0.145); }
    for (const z of [Z.sill + 0.05, Z.sill + 0.55]) box(m.card, g, s - half, z, s + half, z + 0.06, 0.1, 0.3, col.gold);
    for (let k = -2; k <= 2; k++) { const r = disc(s + (k * half) / 2.6, Z.sill + 0.33, 0.16, 8); block(m.card, g, r, 0.2, 0.26, col.gold); }
    const ground = Math.max(height(...spot(g, s, 1)), 22.6), r = oblong(s - 0.55, ground + 0.5, s + 0.55, Math.min(ground + 1.9, 26.6)); low.push(r);
  }
  face(m.card, g, oblong(-w, Z.base - 0.1, w, Z.cornice), holes, 0, col.stone); courses(m.fine, g, -w, w, Z.base, 36.1, 0.52, holes);
  for (const e of [-1, 1]) { const s = e * (w - 0.7); box(m.card, g, s - 0.6, Z.base, s + 0.6, 36.2, 0, 0.2, col.trim); outline(m.ink, g, oblong(s - 0.6, Z.base, s + 0.6, 36.2), 0.205); }
  const base = { ...g, o: spot(g, 0, d) }; // the base leans out
  box(m.card, g, -w, Z.foot, w, 27, 0, d, col.rough); box(m.card, g, -w, 27, w, Z.base, 0, d + 0.15, col.trim); for (const z of [27, Z.base]) line(m.ink, g, -w, z, w, z, d + 0.155);
  courses(m.fine, base, -w, w, 23, 27, 0.5, low, 1.3); for (const r of low) { face(m.card, base, r, [], 0.01, col.pane); outline(m.ink, base, r, 0.015); line(m.ink, base, (r[0][0] + r[1][0]) / 2, r[0][1], (r[0][0] + r[1][0]) / 2, r[2][1], 0.015); }
}

/** The great arch, its pediment and the steps up. */
function door(g: Wall, height: Height, floors: Floor[], solids: Poly[], roman: Font) {
  const w = g.w / 2, R = 2.35, spring = 33.5, sill = 26.2, hole = arch(0, R, sill, spring, 14);
  face(m.card, g, oblong(-w, Z.foot, w, Z.cornice), [hole], 0, col.stone); sides(m.card, g, hole, -1.1, 0, col.trim, true); face(m.card, g, hole, [], -1.1, col.stone); outline(m.ink, g, hole, 0.006);
  hood(m, g, 0, R, spring, 0.6, 0.22, col.trim, 0.4, 14); courses(m.fine, g, -w, w, 27, 36.1, 0.52, [hole]);
  const leaf = oblong(-1.7, sill, 1.7, 30.4); face(m.card, g, leaf, [], -1.08, col.door); outline(m.ink, g, leaf, -1.07); for (const s of [-0.85, 0, 0.85]) line(m.ink, g, s, sill, s, 30.4, -1.07); line(m.ink, g, -1.7, 29, 1.7, 29, -1.07);
  box(m.card, g, -R + 0.02, 30.5, R - 0.02, 31, -1.1, -0.6, col.trim); face(m.card, g, arch(0, R - 0.45, 32.2, spring, 12), [], -1.08, col.pane); outline(m.ink, g, arch(0, R - 0.45, 32.2, spring, 12), -1.07); outline(m.ink, g, arch(0, 0.9, 33, spring, 10), -1.07);
  for (const e of [-1, 1]) for (const x of [3.35, 4.45]) { const s = e * x; box(m.card, g, s - 0.4, 26.5, s + 0.4, 36.2, 0, 0.3, col.trim); outline(m.ink, g, oblong(s - 0.4, 26.5, s + 0.4, 36.2), 0.305); }
  words(m.card, g, roman, "LEEDS CITY MUSEUM", 0.56, 0, 37.05, 0.03, col.gold);
  // Over the cornice: a panel with the old name, a curved pediment full of carving, and a crest.
  const h = { ...g, o: spot(g, 0, 0.3) };
  box(m.card, h, -4.9, Z.eaves, 4.9, 41.4, -1.2, 0, col.stone); outline(m.ink, h, oblong(-4.9, Z.eaves, 4.9, 41.4), 0.006); words(m.card, h, roman, "THE LEEDS INSTITUTE", 0.52, 0, 40.1, 0.03, col.gold);
  const bow = (r: number, z: number): P2[] => Array.from({ length: 13 }, (_, k) => { const x = 1 - k / 6; return [x * r, z + 2.4 * (1 - x * x) * (r / 4.2)]; });
  block(m.card, h, bow(3.7, 41.4), -0.8, 0.02, col.rough); block(m.card, h, [...bow(4.3, 41.4), ...bow(3.7, 41.4).reverse()], -0.8, 0.5, col.trim, true); outline(m.ink, h, bow(4.3, 41.4), 0.505, false); outline(m.ink, h, bow(3.7, 41.4), 0.505, false);
  for (const [s, z, r] of [[0, 42.4, 0.6], [-1.2, 42.05, 0.4], [1.2, 42.05, 0.4], [-2.2, 41.85, 0.28], [2.2, 41.85, 0.28]]) { block(m.card, h, disc(s, z, r, 10), 0, 0.2, col.trim); outline(m.fine, h, disc(s, z, r, 10), 0.205); }
  block(m.card, h, [[-0.9, 43.7], [0.9, 43.7], [0.55, 44.5], [0, 44.95], [-0.55, 44.5]], -0.3, 0.55, col.trim, true);
  for (const e of [-1, 1]) { const c = spot(h, e * 4.35, -0.5); box(m.card, h, e * 4.35 - 0.55, 41.4, e * 4.35 + 0.55, 42.1, -1.05, 0.05, col.trim); urn(m, c, 42.1, 1.5, col.trim, 8); }
  // Pavilion roof of patterned slates, with an iron rail round the flat top.
  const r = (a: number, v0: number, v1: number) => [p(-a, v0), p(a, v0), p(a, v1), p(-a, v1)], tall = [{ pts: r(4.4, 1, 8.4), z: 40.6 }, { pts: r(3.5, 1.9, 7.5), z: 43.8 }, { pts: r(2.75, 2.65, 6.75), z: 47 }];
  skin(m.card, tall, col.slate, m.ink, [0, 2]); m.card.cap([tall[2].pts], 47, col.lead);
  tall[2].pts.forEach((a, i) => { const b = tall[2].pts[(i + 1) % 4], k = wall(a, b, 0); m.ink.line([...tall[0].pts[i], 40.6], [...tall[1].pts[i], 43.8]); m.ink.line([...tall[1].pts[i], 43.8], [...a, 47]); for (let s = -k.w / 2; s <= k.w / 2 + 0.01; s += k.w / 12) line(m.ink, k, s, 47, s, 47.7, 0); line(m.ink, k, -k.w / 2, 47.7, k.w / 2, 47.7, 0); });
  // Steps between low walls that carry lamps.
  const z0 = Math.min(height(...spot(g, -4, 7)), height(...spot(g, 4, 7))), deck = [spot(g, -3.3, 0), spot(g, -3.3, 1.8), spot(g, 3.3, 1.8), spot(g, 3.3, 0)];
  m.card.cap([deck], sill, col.trim); floors.push({ poly: [[spot(g, -3.3, -1.1), spot(g, -3.3, 1.8), spot(g, 3.3, 1.8), spot(g, 3.3, -1.1)]], z: sill }); m.card.cap([[spot(g, -R, -1.1), spot(g, -R, 0), spot(g, R, 0), spot(g, R, -1.1)]], sill + 0.01, col.trim);
  steps(m, g, -3.3, 3.3, z0, sill, 16, 0.32, 1.8, col.trim, floors);
  for (const e of [-1, 1]) { const s0 = e < 0 ? -4.1 : 3.3, end = 7.1; box(m.card, g, s0, Z.foot, s0 + 0.8, 26.6, 0.51, end, col.stone); box(m.card, g, s0 - 0.08, 26.6, s0 + 0.88, 26.8, 0.51, end + 0.08, col.trim); outline(m.ink, g, oblong(s0 - 0.08, 26.6, s0 + 0.88, 26.8), end + 0.085); solids.push([[spot(g, s0, 0), spot(g, s0, end), spot(g, s0 + 0.8, end), spot(g, s0 + 0.8, 0)]]); globe(m, spot(g, s0 + 0.4, end - 0.5), 26.8, 2.6, col, 0.32); }
}

function roofs() {
  // Slates slope both ways round three sides. The round hall stands in the middle.
  const u = HALF - 0.8, out: Pt[] = [p(-u, DEEP - 0.7), p(-u, 0.8), p(u, 0.8), p(u, DEEP - 0.7)], mid: Pt[] = [p(-u + 4.4, DEEP - 0.7), p(-u + 4.4, 5.2), p(u - 4.4, 5.2), p(u - 4.4, DEEP - 0.7)], inn: Pt[] = [p(-u + 8.8, DEEP - 0.7), p(-u + 8.8, 9.6), p(u - 8.8, 9.6), p(u - 8.8, DEEP - 0.7)];
  const three = (r: Pt[], z: number) => r.map((a) => [...a, z]), [a, b, c] = [three(out, 40), three(mid, 42.7), three(inn, 40)];
  for (let i = 0; i < 3; i++) for (const [x, y] of [[a, b], [b, c]]) { m.card.tri(x[i], x[i + 1], y[i + 1], col.slate); m.card.tri(x[i], y[i + 1], y[i], col.slate); m.ink.line(y[i], y[i + 1]); m.ink.line(x[i], y[i]); m.ink.line(x[i + 1], y[i + 1]); }
  m.card.tri(a[0], b[0], c[0], col.brick); m.card.tri(a[3], c[3], b[3], col.brick);
  const hall: Pt = [-366.3, 465], n = 36;
  turned(m.card, hall, 0, [[11, 39.6], [11, 41.9], [11.35, 42], [11.35, 42.2]], col.trim, n, m.ink, [1, 2, 3]);
  for (let k = 0; k < n; k += 2) { const t = ((k + 0.5) / n) * 2 * Math.PI + Math.PI / 8, r = 11 * Math.cos(Math.PI / n), g = { o: [hall[0] + r * Math.cos(t), hall[1] + r * Math.sin(t)] as Pt, t: [-Math.sin(t), Math.cos(t)] as Pt, n: [Math.cos(t), Math.sin(t)] as Pt, z: 0 }; face(m.card, g, oblong(-0.6, 40.4, 0.6, 41.6), [], 0.02, col.pane); outline(m.ink, g, oblong(-0.6, 40.4, 0.6, 41.6), 0.03); }
  turned(m.card, hall, 0, [[11.35, 42.2], [8, 43.7], [4.6, 45], [1.6, 46]], col.slate, n, m.ink, [0]);
  turned(m.card, hall, 0, [[1.5, 45.9], [1.5, 47.1], [1.8, 47.2], [0.9, 48], [0.2, 48.6], [0.05, 49.8]], col.lead, 10, m.ink, [1, 2, 3], true);
}
