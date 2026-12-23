// The old General Post Office, City Square, 1896, by Henry Tanner. Ashlar with slate roofs.
// From the listing: a wide middle of three storeys and an attic, with a range of four storeys and three bays on each side; bays 1, 3, 5 and 7 stand forward under small pediments
// between tall chimneys with an arch through them, and round gables with urns come between; five arches on the ground floor; an entrance at each end of them with paired
// Ionic columns and figures; Corinthian pilasters; five dormers of wood; a slender clock tower with a domed top.
// The plan comes from the map, the ridge, the eaves and the tower from the lidar, the entrances from both. Guessed: the height of each floor, scaled from a photograph, and the back.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, clockHands, disc, drum, face, type Frame, oblong, outline, type P2, run, turned, wall } from "./kit.ts";
import { GILT, Signs } from "./signs.ts";

type Wall = Frame & { w: number };
const col = { stone: new Color("#d6c8a6"), trim: new Color("#e2d6b9"), shade: new Color("#c4b591"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"), slate: new Color("#a9a79d"), door: new Color("#6b4a42"), lead: new Color("#8d8f8c"), column: new Color("#a9a79d"), dial: new Color("#f7f3e6"), black: new Color("#4a4036") };
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

const ID = 78507135, LEFT: Pt = [-465.8, -110.9], RIGHT: Pt = [-424.2, -67.9];
/** How far the wall stands behind the line on the map, which goes round the steps and the area. */
const BACK = 1.5, FOOT = 7.2, CORNICE = 25.6, EAVES = 27, RIDGE = 35;
const FLANK = 16.6, BAY = FLANK / 3;

export function postOffice(city: City, _height: Height, roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  city.buildings = city.buildings.filter((b) => b.id !== ID);
  const line = wall(LEFT, RIGHT, 0), f: Wall = { ...line, o: at(line, 0, 0, -BACK).slice(0, 2) as Pt }, h = f.w / 2, signs = new Signs(city, roman, [], 14, false);
  const p = (s: number, d: number) => at(f, s, 0, d).slice(0, 2) as Pt, DEEP = 16;

  // --- The front, bay by bay.
  for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) flank(f, sg * (h - (k + 0.5) * BAY), k !== 1);
  middle(f, signs);
  run(m.card, f, -h + 0.02, h - 0.02, [[0.02, CORNICE - 0.5], [0.25, CORNICE - 0.4], [0.3, CORNICE], [0.85, CORNICE + 0.2], [0.85, CORNICE + 0.45], [0.02, CORNICE + 0.55]], col.trim, m.ink);
  block(m.card, f, oblong(-h, CORNICE + 0.5, h, EAVES + 0.3), -0.4, 0, col.stone, true); m.ink.line(at(f, -h, EAVES + 0.3, 0), at(f, h, EAVES + 0.3, 0));

  // --- The other sides, and the roof.
  const ends = [wall(p(h, 0), p(h, -DEEP), 0), wall(p(h, -DEEP), p(-h, -DEEP), 0), wall(p(-h, -DEEP), p(-h, 0), 0)];
  ends.forEach((g, i) => {
    const w = g.w / 2, top: P2[] = i === 1 ? [[w, EAVES], [-w, EAVES]] : [[w, EAVES], [0, RIDGE], [-w, EAVES]];
    face(m.card, g, [[-w, FOOT - 3], [w, FOOT - 3], ...top], [], 0, col.stone); outline(m.ink, g, [[-w, FOOT], ...[...top].reverse(), [w, FOOT]], 0.01, false);
    for (let k = 0, n = Math.floor(g.w / 4); k < n; k++) for (const [z0, z1] of [[10.2, 12.4], [16.2, 19], [20.9, 23.4]]) sash(g, -w + ((k + 0.5) * g.w) / n, z0, z1, 0.62, 0);
    block(m.card, g, oblong(-w, CORNICE, w, CORNICE + 0.45), 0, 0.3, col.trim);
  });
  const [e0, e1, r0, r1, b0, b1] = [[-h, -0.4], [h, -0.4], [-h, -DEEP / 2], [h, -DEEP / 2], [-h, -DEEP], [h, -DEEP]].map(([s, d], i) => [...p(s, d), i === 2 || i === 3 ? RIDGE : EAVES]);
  m.card.tri(e0, e1, r1, col.slate); m.card.tri(e0, r1, r0, col.slate); m.card.tri(b1, b0, r0, col.slate); m.card.tri(b1, r0, r1, col.slate);
  m.ink.line(r0, r1); m.ink.line(b0, b1);
  for (let k = 1; k < 9; k++) { const mix = (a: number[], b: number[]) => a.map((v, i) => v + ((b[i] - v) * k) / 9 + (i === 2 ? 0.02 : 0)); m.fine.line(mix(e0, r0), mix(e1, r1)); }
  for (let k = -2; k <= 2; k++) dormer(f, k * 4.3);
  const clocks = tower(p(0, -DEEP / 2), f);
  // The wing behind.
  const wing: Pt[] = [p(h - 0.4, -DEEP), p(h - 0.4, -DEEP - 7), p(h - 15, -DEEP - 7), p(h - 15, -DEEP)];
  wing.forEach((a, i) => { if (i === 3) return; const g = wall(a, wing[i + 1], 0), w = g.w / 2; face(m.card, g, oblong(-w, FOOT - 3, w, 27.6), [], 0, col.stone); m.ink.line(at(g, -w, 27.6, 0), at(g, w, 27.6, 0)); for (let k = 0, n = Math.max(1, Math.floor(g.w / 4)); k < n; k++) for (const [z0, z1] of [[10.2, 12.4], [16.2, 19], [20.9, 23.4]]) sash(g, -w + ((k + 0.5) * g.w) / n, z0, z1, 0.62, 0); });
  m.card.cap([wing], 27.6, col.slate);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-447, 18, 87);
  return {
    group: new Group().add(body, signs.mesh(), new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((k) => k.group)), solids: [[[p(-h, 0.4), p(h, 0.4), p(h, -DEEP), p(-h, -DEEP)]], [wing], ...[-1, 1].map((sg) => [[p(sg * 11.2 - 2.4, 0), p(sg * 11.2 - 2.4, 1.4), p(sg * 11.2 + 2.4, 1.4), p(sg * 11.2 + 2.4, 0)]])], floors: [], signs: signs.all,
    update(camera: PerspectiveCamera, now: Date) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 70; for (const k of clocks) k.set(now); },
  };
}

function sash(f: Frame, s: number, z0: number, z1: number, half: number, d: number) {
  const r = oblong(s - half, z0, s + half, z1);
  block(m.card, f, oblong(s - half - 0.16, z0 - 0.12, s + half + 0.16, z1 + 0.16), d, d + 0.07, col.trim); face(m.card, f, r, [], d + 0.08, col.pane); outline(m.ink, f, r, d + 0.085);
  face(m.card, f, oblong(s - half, (z0 + z1) / 2 - 0.04, s + half, (z0 + z1) / 2 + 0.04), [], d + 0.09, col.sash); face(m.card, f, oblong(s - 0.03, z0, s + 0.03, z1), [], d + 0.095, col.sash);
}
const courses = (f: Frame, s0: number, s1: number, z0: number, z1: number, d: number) => { for (let z = z0; z < z1; z += 0.5) m.fine.line(at(f, s0, z, d), at(f, s1, z, d)); };
/** A pilaster with a leafy capital, drawn as two steps. */
const pilaster = (f: Frame, s: number, z0: number, z1: number, d: number) => { block(m.card, f, oblong(s - 0.26, z0, s + 0.26, z1), d, d + 0.16, col.trim); block(m.card, f, oblong(s - 0.36, z1 - 0.55, s + 0.36, z1), d, d + 0.26, col.trim); block(m.card, f, oblong(s - 0.36, z0, s + 0.36, z0 + 0.3), d, d + 0.24, col.trim); outline(m.ink, f, oblong(s - 0.26, z0, s + 0.26, z1), d + 0.165); };
const urn = (f: Frame, s: number, z: number, d: number) => turned(m.card, at(f, s, 0, d).slice(0, 2) as Pt, z, [[0.26, 0], [0.26, 0.25], [0.1, 0.32], [0.28, 0.65], [0.28, 0.85], [0.12, 1], [0.02, 1.35]], col.trim, 8, m.ink, [1, 4]);

/** One bay of a side range. Those that stand forward have the chimneys. */
function flank(f: Wall, s: number, forward: boolean) {
  const D = forward ? 0.45 : 0, w = BAY / 2;
  if (forward) block(m.card, f, oblong(s - w, FOOT, s + w, CORNICE), 0, D, col.stone); else face(m.card, f, oblong(s - w, FOOT, s + w, CORNICE), [], 0, col.stone);
  courses(f, s - w, s + w, 9.6, 14.8, D + 0.006);
  for (const e of forward ? [-1.2, 1.2] : [0]) { sash(f, s + e, 10.1, 12.2, forward ? 0.6 : 0.85, D); sash(f, s + e, 13, 14.4, forward ? 0.55 : 0.8, D); sash(f, s + e, 20.9, 23.3, forward ? 0.55 : 0.75, D); sash(f, s + e, 16.4, 19.1, forward ? 0.55 : 0.75, D); }
  for (const z of [15, 20.1]) { block(m.card, f, oblong(s - w, z, s + w, z + 0.32), D, D + 0.22, col.trim); m.ink.line(at(f, s - w, z + 0.32, D + 0.225), at(f, s + w, z + 0.32, D + 0.225)); }
  if (!forward) { const r: P2[] = [[s - 1.3, 19.4], [s + 1.3, 19.4], ...Array.from({ length: 7 }, (_, i): P2 => { const x = 1 - i / 3; return [s + x * 1.3, 19.4 + 0.1 + 0.4 * (1 - x * x)]; })]; block(m.card, f, r, 0, 0.35, col.trim); outline(m.ink, f, r, 0.355); block(m.card, f, oblong(s - 1.2, 15.32, s + 1.2, 16.2), 0.2, 0.8, col.trim, true); outline(m.ink, f, oblong(s - 1.2, 15.32, s + 1.2, 16.2), 0.805); }
  for (const e of [-w + 0.42, w - 0.42]) for (const [z0, z1] of [[15.35, 20], [20.45, CORNICE - 0.5]]) pilaster(f, s + e, z0, z1, D);
  const z = EAVES;
  if (forward) { // the gable, two turrets, and two tall stacks joined by an arch
    const r: P2[] = [[s - 1.5, z], [s + 1.5, z], [s + 1.5, z + 2.4], [s, z + 3.4], [s - 1.5, z + 2.4]];
    block(m.card, f, r, -2.5, 0.2, col.stone, true); outline(m.ink, f, r, 0.205); sash(f, s, z + 0.6, z + 2.1, 0.5, 0.2);
    for (const e of [-1.95, 1.95]) turned(m.card, at(f, s + e, 0, -0.15).slice(0, 2) as Pt, z, [[0.42, 0], [0.42, 2.2], [0.52, 2.3], [0.5, 2.5], [0.3, 2.95], [0.05, 3.25]], col.trim, 8, m.ink, [1, 3]);
    const stack: P2[] = [[s - 1.35, z + 2], [s + 1.35, z + 2], [s + 1.35, 36.4], [s - 1.35, 36.4]], gap = arch(s, 0.62, z + 3.6, 34.2, 8);
    for (const g of [{ ...f, o: at(f, 0, 0, -2.6).slice(0, 2) as Pt }]) {
      face(m.card, g, stack, [gap], 0.7, col.stone); face(m.card, g, stack, [gap], -0.7, col.stone, true);
      stack.forEach((a, i) => { const b = stack[(i + 1) % 4], q = [at(g, ...a, 0.7), at(g, ...b, 0.7), at(g, ...b, -0.7), at(g, ...a, -0.7)]; m.card.tri(q[0], q[2], q[1], col.stone); m.card.tri(q[0], q[3], q[2], col.stone); });
      gap.forEach((a, i) => { const b = gap[(i + 1) % gap.length], q = [at(g, ...a, 0.7), at(g, ...b, 0.7), at(g, ...b, -0.7), at(g, ...a, -0.7)]; m.card.tri(q[0], q[1], q[2], col.shade); m.card.tri(q[0], q[2], q[3], col.shade); });
      outline(m.ink, g, gap, 0.705); outline(m.ink, g, stack, 0.705);
      block(m.card, g, oblong(s - 1.55, 35.5, s + 1.55, 35.9), -0.9, 0.9, col.trim, true); block(m.card, g, oblong(s - 1.5, 36.4, s + 1.5, 36.7), -0.85, 0.85, col.trim, true); m.card.cap([[at(g, s - 1.5, 0, -0.85), at(g, s + 1.5, 0, -0.85), at(g, s + 1.5, 0, 0.85), at(g, s - 1.5, 0, 0.85)].map((q) => q.slice(0, 2) as Pt)], 36.71, col.trim);
      outline(m.ink, g, oblong(s - 1.55, 35.5, s + 1.55, 35.9), 0.905); outline(m.ink, g, oblong(s - 1.5, 36.4, s + 1.5, 36.7), 0.855);
      for (const e of [-0.8, 0, 0.8]) drum(m.card, at(g, s + e, 0, 0).slice(0, 2) as Pt, 36.7, 37.4, 0.22, 0.18, col.shade, 8);
    }
  } else { // a round gable with an urn on each side
    const r = arch(s, 1.7, z, z + 1.1, 12); block(m.card, f, r, -2, 0.15, col.stone, true); outline(m.ink, f, r, 0.155); sash(f, s, z + 0.5, z + 1.9, 0.5, 0.15);
    for (const e of [-2.3, 2.3]) urn(f, s + e, z + 0.3, -0.2);
  }
}

/** The middle: five arches between two entrances, then two floors of windows with columns and figures between them. */
function middle(f: Wall, signs: Signs) {
  const h = f.w / 2 - FLANK, holes = [-2, -1, 0, 1, 2].map((k) => arch(k * 3.3, 1.15, 10.2, 12.9, 12)), doors = [-11.2, 11.2].map((s) => oblong(s - 1.1, FOOT + 0.2, s + 1.1, 13.1));
  face(m.card, f, oblong(-h, FOOT, h, CORNICE), [...holes, ...doors], 0, col.stone); courses(f, -h, h, 14.3, 15, 0.006);
  for (const [i, r] of holes.entries()) {
    const c = (i - 2) * 3.3;
    r.forEach((a, k) => { const b = r[(k + 1) % r.length], q = [at(f, ...a, 0), at(f, ...b, 0), at(f, ...b, -0.7), at(f, ...a, -0.7)]; m.card.tri(q[0], q[1], q[2], col.trim); m.card.tri(q[0], q[2], q[3], col.trim); });
    face(m.card, f, r, [], -0.7, col.pane); outline(m.ink, f, r, 0.01);
    for (const e of [-0.4, 0.4]) block(m.card, f, oblong(c + e - 0.05, 10.2, c + e + 0.05, 13.8), -0.7, -0.62, col.sash); block(m.card, f, oblong(c - 1.15, 12.8, c + 1.15, 12.95), -0.7, -0.6, col.sash);
    const ring = Array.from({ length: 9 }, (_, k): [P2, P2] => { const a = (k / 8) * Math.PI; return [[c + 1.17 * Math.cos(a), 12.9 + 1.17 * Math.sin(a)], [c + 1.5 * Math.cos(a), 12.9 + 1.5 * Math.sin(a)]]; });
    for (let k = 1; k < 9; k++) face(m.card, f, [ring[k - 1][0], ring[k - 1][1], ring[k][1], ring[k][0]], [], 0.08, k % 2 ? col.trim : col.shade);
    outline(m.ink, f, ring.map((q) => q[1]), 0.085, false);
  }
  for (let k = -2.5; k <= 2.5; k++) { const s = k * 3.3; block(m.card, f, oblong(s - 0.32, FOOT, s + 0.32, 12.7), 0, 0.3, col.trim); block(m.card, f, oblong(s - 0.42, 12.5, s + 0.42, 12.9), 0, 0.4, col.trim); outline(m.ink, f, oblong(s - 0.32, FOOT, s + 0.32, 12.5), 0.305); }
  for (const s of [-11.2, 11.2]) { // paired columns, an entablature, and a figure over each pair
    const r = oblong(s - 1.1, FOOT + 0.2, s + 1.1, 13.1);
    r.forEach((a, k) => { const b = r[(k + 1) % 4], q = [at(f, ...a, 0), at(f, ...b, 0), at(f, ...b, -0.6), at(f, ...a, -0.6)]; m.card.tri(q[0], q[1], q[2], col.shade); m.card.tri(q[0], q[2], q[3], col.shade); });
    face(m.card, f, r, [], -0.6, col.door); outline(m.ink, f, r, 0.01); m.ink.line(at(f, s, FOOT + 1, -0.59), at(f, s, 13.1, -0.59));
    for (const e of [-0.55, 0.55]) for (const [z0, z1] of [[9.9, 11], [11.2, 12.7]]) outline(m.ink, f, oblong(s + e - 0.38, z0, s + e + 0.38, z1), -0.59);
    for (const e of [-2.05, -1.45, 1.45, 2.05]) { const c = at(f, s + e, 0, 0.75).slice(0, 2) as Pt; drum(m.card, c, 9.7, 13.6, 0.26, 0.22, col.column, 10); block(m.card, f, oblong(s + e - 0.34, 13.6, s + e + 0.34, 14), 0.42, 1.08, col.trim, true); block(m.card, f, oblong(s + e - 0.34, FOOT + 0.05, s + e + 0.34, 9.7), 0, 1.1, col.column); }
    block(m.card, f, oblong(s - 2.4, 14, s + 2.4, 14.7), 0, 1.2, col.trim, true); outline(m.ink, f, oblong(s - 2.4, 14, s + 2.4, 14.7), 1.205);
    for (const e of [-1.8, 1.8]) { const c = at(f, s + e, 0, 0.7).slice(0, 2) as Pt; turned(m.card, c, 14.7, [[0.36, 0], [0.28, 0.6], [0.3, 1.1], [0.32, 1.45], [0.1, 1.65], [0.16, 1.8], [0.14, 2.02], [0.03, 2.12]], col.trim, 8, m.ink, [0]); }
    signs.add({ f: { ...f, o: at(f, s, 0).slice(0, 2) as Pt }, room: 4.4, size: 0.42, z: 14.36, d: 1.22, color: GILT, board: { h: 0.5, color: col.black } });
  }
  for (const z of [15, 20.1]) { block(m.card, f, oblong(-h, z, h, z + 0.32), 0, 0.2, col.trim); m.ink.line(at(f, -h, z + 0.32, 0.205), at(f, h, z + 0.32, 0.205)); }
  const n = 5, gap = (2 * h) / n;
  for (let k = 0; k < n; k++) {
    const s = -h + (k + 0.5) * gap;
    for (const e of [-1.35, 0, 1.35]) { sash(f, s + e, 16.5, 19.1, 0.5, 0); sash(f, s + e, 20.9, 23.3, 0.5, 0); }
    const r: P2[] = [[s - 2.1, 19.4], [s + 2.1, 19.4], ...Array.from({ length: 9 }, (_, i): P2 => { const x = 1 - i / 4; return [s + x * 2.1, 19.45 + 0.45 * (1 - x * x)]; })]; block(m.card, f, r, 0, 0.35, col.trim); outline(m.ink, f, r, 0.355);
    block(m.card, f, oblong(s - 2, 15.32, s + 2, 16.25), 0.25, 0.85, col.trim, true); outline(m.ink, f, oblong(s - 2, 15.32, s + 2, 16.25), 0.855); for (let e = -1.7; e < 1.8; e += 0.42) m.ink.line(at(f, s + e, 15.45, 0.86), at(f, s + e, 16.1, 0.86));
    if (!k) continue;
    const e = -h + k * gap, c = at(f, e, 0, 0.4).slice(0, 2) as Pt; // "Art and Science": four draped figures on columns
    drum(m.card, c, 15.4, 19.6, 0.3, 0.25, col.trim, 10); block(m.card, f, oblong(e - 0.42, 19.6, e + 0.42, 20.1), 0, 0.85, col.trim, true); outline(m.ink, f, oblong(e - 0.42, 19.6, e + 0.42, 20.1), 0.855);
    turned(m.card, c, 20.45, [[0.36, 0], [0.27, 0.7], [0.3, 1.2], [0.33, 1.6], [0.1, 1.85], [0.17, 2], [0.15, 2.24], [0.03, 2.36]], col.trim, 8, m.ink, [0]); pilaster(f, e, 22.9, CORNICE - 0.5, 0);
  }
}

function dormer(f: Wall, s: number) {
  const z = EAVES + 0.4, r: P2[] = [[s - 0.75, z], [s + 0.75, z], [s + 0.75, z + 2.1], [s, z + 2.8], [s - 0.75, z + 2.1]];
  block(m.card, f, r, -3.4, -0.55, col.sash, true); outline(m.ink, f, r, -0.545); face(m.card, f, oblong(s - 0.5, z + 0.5, s + 0.5, z + 1.9), [], -0.54, col.pane); outline(m.ink, f, oblong(s - 0.5, z + 0.5, s + 0.5, z + 1.9), -0.535); m.ink.line(at(f, s, z + 0.5, -0.535), at(f, s, z + 1.9, -0.535));
}

function tower(c: Pt, f: Frame) {
  const sq = (r: number): Pt[] => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]): Pt => [c[0] + f.t[0] * a - f.n[0] * b, c[1] + f.t[1] * a - f.n[1] * b]), each = (r: number, fn: (g: Wall) => void) => { const q = sq(r); q.forEach((a, i) => fn(wall(a, q[(i + 1) % 4], 0))); }, clocks: ReturnType<typeof clockHands>[] = [];
  each(1.75, (g) => {
    face(m.card, g, oblong(-1.75, 32, 1.75, 41.4), [], 0, col.lead);
    for (const e of [-1.5, 1.5]) block(m.card, g, oblong(e - 0.25, 34.6, e + 0.25, 41), 0, 0.14, col.lead);
    const v = arch(0, 0.55, 34.9, 36.6, 8); face(m.card, g, v, [], 0.012, col.black); outline(m.ink, g, v, 0.02); for (let z = 35.1; z < 36.9; z += 0.3) m.fine.line(at(g, -0.5, z, 0.02), at(g, 0.5, z, 0.02));
    block(m.card, g, disc(0, 39, 1.12, 24), 0, 0.1, col.lead); face(m.card, g, disc(0, 39, 1, 24), [], 0.11, col.dial); outline(m.ink, g, disc(0, 39, 1, 24), 0.115);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; m.ink.line(at(g, 0.78 * Math.cos(a), 39 + 0.78 * Math.sin(a), 0.12), at(g, 0.94 * Math.cos(a), 39 + 0.94 * Math.sin(a), 0.12)); }
    clocks.push(clockHands(g, 39, 0.14, 0.92));
    block(m.card, g, oblong(-1.95, 41, 1.95, 41.4), 0, 0.2, col.lead); const t: P2[] = [[-1.4, 41.4], [1.4, 41.4], [0, 42.3]]; block(m.card, g, t, -0.6, 0.15, col.lead, true); outline(m.ink, g, t, 0.155); outline(m.ink, g, oblong(-1.95, 41, 1.95, 41.4), 0.205); outline(m.ink, g, oblong(-1.75, 34, 1.75, 41), 0.005);
  });
  m.card.cap([sq(1.75)], 41.4, col.lead);
  for (const q of sq(1.6)) turned(m.card, q, 41.4, [[0.18, 0], [0.18, 0.2], [0.07, 0.28], [0.2, 0.6], [0.02, 1.1]], col.lead, 6);
  turned(m.card, c, 41.4, [[1.15, 0], [1.15, 2.7], [1.4, 2.85], [1.4, 3.05], [1.15, 3.3], [0.95, 3.9], [0.55, 4.4], [0.2, 4.7], [0.14, 5.2], [0.02, 6.4]], col.lead, 8, m.ink, [1, 3, 4]);
  for (let k = 0; k < 8; k++) { const a = ((k + 1) * Math.PI) / 4, g: Frame = { o: [c[0] + 1.065 * Math.cos(a), c[1] + 1.065 * Math.sin(a)], n: [Math.cos(a), Math.sin(a)], t: [-Math.sin(a), Math.cos(a)], z: 0 }; const v = arch(0, 0.26, 42, 43.3, 6); face(m.card, g, v, [], 0.01, col.black); outline(m.ink, g, v, 0.015); }
  return clocks;
}
