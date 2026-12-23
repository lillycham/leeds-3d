// Leeds Civic Hall, E. Vincent Harris, 1931-33.
// Plan and heights come from the lidar, which the map does not quite follow here. The parts come from the listing and photographs:
// seven tall sashes behind a portico of six Corinthian columns, five storeys and 15 bays down each side, and two towers after Wren
// that end in obelisks with gilded owls by John Hodge, 7 ft 6 in high, 170 ft up. Potts's gilded clocks stand out over the streets
// on brackets, with tortoises round their dials. The gold dates in the pediment are those of the charter (1626) and of the hall (1933).
// Guessed: the heights of the tower stages, scaled from photographs, and the walls of the inner court.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, box, column, courses, hipped, hood, line, owl, pilaster, plan, post, sash, sheets, spot, steps, take, turnedOn, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, at, beam, block, clockHands, disc, face, grow, oblong, outline, type P2, skin, turned, wall, words } from "./kit.ts";

const col = {
  stone: new Color("#e9e2cf"), trim: new Color("#f0eada"), rough: new Color("#e0d8c2"), slate: new Color("#a9b0a0"), lead: new Color("#c9c9bf"), pane: new Color("#8f9b99"), sash: new Color("#f8f4e8"), door: new Color("#5d564c"),
  gold: new Color("#d8b050"), deep: new Color("#bb9340"), dark: new Color("#4a4036"), dial: new Color("#f6f1e2"), open: new Color("#8a8371"),
};
const tint = { trim: col.trim, pane: col.pane, sash: col.sash }, gilt = { gold: col.gold, dark: col.dark };

/** The middle of the front wall, and its lean. */
const TURN = -0.14, p = plan([-486.15, 501.5], TURN);
const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), 0);
const quad = (u0: number, v0: number, u1: number, v1: number): Pt[] => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)];
/** Half the front, the portico, and the middle of each tower. */
const HALF = 13.7, PORCH = 7.3, OUT = 9.2, TU = 16.7, TV = 14.7;
const Z = { foot: 19.5, floor: 24.75, order: 35.4, cornice: 37.5, parapet: 38.95, eaves: 45.2, tower: 47.6 };

/** The two wings, anticlockwise, and how much of each outline is the street front. */
const WEST: Pt[] = [[-492.6, 527.3], [-495.3, 546.2], [-497.6, 565.1], [-482.6, 584.6], [-487.3, 589.8], [-485.6, 592.9], [-491.8, 596.8], [-514, 565.1], [-504.25, 522.8]];
const EAST: Pt[] = [[-462.2, 514.3], [-436.7, 560.4], [-445.9, 565.7], [-449.2, 561.6], [-454.8, 565.1], [-466.4, 540.7], [-471.4, 532.9], [-469.8, 521.8]];

let m = sheets();

export function civicHall(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  take(city, 61979197);
  const floors: Floor[] = [], solids: Poly[] = [];
  front(height, floors, solids, roman);
  const clocks = [-1, 1].flatMap((k) => { pavilion(k, solids); tower(k, solids); return bracket(k); });
  // The state rooms between the towers, and the council chamber in the court behind.
  const attic = quad(-13.42, 11.6, 13.42, 17.4), mid: Pt[] = [[-494, 526.5], [-469.2, 523], [-467, 543.5], [-496.4, 547.6]];
  plain(attic, 38, 44.6); hipped(m, [attic[0], attic[1], attic[2], attic[3]], 44.6, 48.3, 0, 0, col.slate, col.stone);
  plain(mid, 20, 37.9); m.card.cap([mid], 37.9, col.lead); plain(quad(-13.4, 17.42, 13.4, 24), 19.5, 38.02); m.card.cap([quad(-13.4, 17.42, 13.4, 24)], 38.02, col.lead);
  solids.push([attic], [mid], [quad(-13.4, 17, 13.4, 25)]);
  wing(WEST, [6, 7], solids, height); wing(EAST, [0], solids, height);
  crescent(height, solids);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = new Vector3(-486, 36, -530);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((c) => c.group)), floors, solids,
    update(camera: PerspectiveCamera, now: Date) {
      detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 90;
      for (const c of clocks) c.set(now);
    },
  };
}

const band = (ring: Pt[], s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: grow(ring, d), z })), c, m.ink, inked);
const plain = (ring: Pt[], z0: number, z1: number) => ring.forEach((a, i) => { const g = wall(a, ring[(i + 1) % ring.length], 0); face(m.card, g, oblong(-g.w / 2, z0, g.w / 2, z1), [], 0, col.stone); m.ink.line([...a, z0], [...a, z1]); m.ink.line(at(g, -g.w / 2, z1), at(g, g.w / 2, z1)); });

/** The ceremonial front: seven bays of two storeys, with the portico over the middle three. */
function front(height: Height, floors: Floor[], solids: Poly[], roman: Font) {
  const g = f([-HALF, 0], [HALF, 0]), gap = (2 * HALF) / 7, holes: P2[][] = [];
  for (let i = -3; i <= 3; i++) {
    const s = i * gap, inside = Math.abs(i) < 2, half = 0.78;
    holes.push(sash(m, g, s, 1.12, 30.9, 35, tint, false, 4, 6)); outline(m.ink, g, oblong(s - 1.3, 30.75, s + 1.3, 35.15), 0.006);
    // Below: rough blocks round each opening, under a pediment that is by turns pointed and curved.
    if (inside) { const r = oblong(s - 0.85, Z.floor, s + 0.85, 28.2); face(m.card, g, r, [], 0.02, col.door); outline(m.ink, g, r, 0.025); line(m.ink, g, s, Z.floor, s, 28.2, 0.025); for (const e of [-0.42, 0.42]) for (let z = 25.1; z < 28; z += 0.62) outline(m.fine, g, disc(s + e, z, 0.24, 8), 0.026); }
    else holes.push(sash(m, g, s, half, 25.8, 28.2, tint, false, 3, 4));
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const w = k % 2 ? 0.3 : 0.48, x = s + e * (0.87 + w / 2), z = (inside ? 24.8 : 25.6) + k * 0.68; box(m.card, g, x - w / 2, z, x + w / 2, z + 0.56, 0, 0.12, col.trim); outline(m.fine, g, oblong(x - w / 2, z, x + w / 2, z + 0.56), 0.125); }
    const curved = i % 2 !== 0, top: P2[] = curved ? Array.from({ length: 9 }, (_, k): P2 => { const x = 1 - k / 4; return [s + x * 1.6, 28.75 + 0.55 * (1 - x * x)]; }) : [[s + 1.6, 28.75], [s, 29.4], [s - 1.6, 28.75]];
    const ped: P2[] = [[s - 1.6, 28.5], [s + 1.6, 28.5], ...top]; block(m.card, g, ped, 0, 0.34, col.trim); outline(m.ink, g, ped, 0.345);
  }
  face(m.card, g, oblong(-HALF, Z.foot, HALF, 36.6), holes, 0, col.stone);
  courses(m.fine, g, -HALF, HALF, 24, 36.4, 0.62, [...holes, ...[-2, -1, 0, 1, 2, 3, -3].map((i) => oblong(i * gap - 1.65, 24, i * gap + 1.65, 29.4))], 1.7);
  const wide = f([-HALF - 0.25, 0], [HALF + 0.25, 0]);
  for (const [z0, z1, d] of [[30.1, 30.4, 0.12], [36.6, 37.1, 0.3], [37.1, Z.cornice, 0.6]]) { box(m.card, wide, -HALF - 0.2, z0, HALF + 0.2, z1, -0.3, d, col.trim); for (const z of [z0, z1]) line(m.ink, wide, -HALF - 0.2, z, HALF + 0.2, z, d + 0.005); }
  for (const e of [-1, 1]) balustrade(m, g, e < 0 ? -HALF : PORCH + 0.4, e < 0 ? -PORCH - 0.4 : HALF, Z.cornice, Z.parapet - Z.cornice, 3.1, col.trim);
  m.card.cap([quad(-HALF - 0.2, 0.28, HALF + 0.2, 11.6)], Z.cornice + 0.02, col.lead);
  solids.push([quad(-HALF - 0.2, 0, HALF + 0.2, 12)]);
  hipped(m, [p(3.7, 0.4), p(3.7, 11.6), p(-3.7, 11.6), p(-3.7, 0.4)], Z.cornice + 1.5, 40.9, 0, 0, col.slate, col.stone);
  plain(quad(-3.7, 0.4, 3.7, 11.6), Z.cornice, Z.cornice + 1.5);
  turned(m.card, p(0, 1.6), 0, [[0.09, 40.5], [0.06, 51], [0.2, 51.1], [0.02, 51.5]], col.sash, 6); // the flagpole

  // Portico: four columns across, one more on each side, a pediment with the arms, and steps the whole way across.
  const deck = quad(-PORCH, -OUT, PORCH, 0), h = f([-PORCH, -OUT], [PORCH, -OUT]);
  m.card.cap([deck], Z.floor, col.trim); floors.push({ poly: [deck], z: Z.floor });
  for (const [a, b] of [[1, 2], [3, 0]]) { const e = wall(deck[a], deck[b], 0); face(m.card, e, oblong(-e.w / 2, Z.foot, e.w / 2, Z.floor), [], 0, col.rough); line(m.ink, e, -e.w / 2, Z.floor, e.w / 2, Z.floor, 0.005); courses(m.fine, e, -e.w / 2, e.w / 2, 21, Z.floor, 0.5, [], 1.4); }
  const z0 = Math.min(height(...spot(h, -PORCH, 2)), height(...spot(h, PORCH, 2))) - 0.05;
  steps(m, h, -PORCH, PORCH, z0, Z.floor, 7, 0.36, 0, col.trim, floors, true);
  const shafts: Pt[] = [[-6.45, -8.35], [-2.15, -8.35], [2.15, -8.35], [6.45, -8.35], [-6.45, -4.3], [6.45, -4.3]];
  for (const [u, v] of shafts) { column(m, p(u, v), 0, Z.floor, Z.order, 0.62, col, TURN); solids.push(post(p(u, v), 0.55)); }
  for (const s of [-6.45, 6.45]) pilaster(m, g, s, Z.floor, Z.order, 0.55, 0.25, col, 0);
  const roof = quad(-PORCH + 0.25, -OUT + 0.25, PORCH - 0.25, 0.1);
  m.card.cap([roof], Z.order, col.trim, true);
  for (const u of [-2.15, 2.15]) for (const e of [-0.4, 0.4]) m.fine.line([...p(u + e, -7.6), Z.order - 0.01], [...p(u + e, 0), Z.order - 0.01]);
  band(roof, [[0, Z.order], [0, 35.95], [0.1, 36], [0.1, 36.1]], [0, 1, 3]);
  band(roof, [[0.02, 36.1], [0.02, 37]], [], col.stone);
  band(roof, [[0.02, 37], [0.2, 37.05], [0.2, 37.25], [0.6, 37.4], [0.6, 37.7], [0, 37.72]], [1, 3, 4]);
  const rise = 3.15, w = PORCH + 0.35, tri: P2[] = [[-w + 0.6, 37.7], [w - 0.6, 37.7], [0, 37.7 + rise - 0.3]], face0 = { ...h, o: spot(h, 0, -0.25) };
  block(m.card, face0, tri, -0.6, 0, col.stone);
  for (const e of [-1, 1]) { const r: P2[] = [[0, 37.7 + rise - 0.32], [e * w, 37.7], [e * w, 38.02], [0, 37.7 + rise + 0.05]], q = e > 0 ? r : [...r].reverse(); block(m.card, face0, q, -0.6, 0.6, col.trim, true); outline(m.ink, face0, q, 0.605); }
  { const a = spot(face0, -w, -0.55), b = spot(face0, 0, -0.55), c = spot(face0, w, -0.55), back = (q: Pt): Pt => [q[0] - h.n[0] * 8.5, q[1] - h.n[1] * 8.5], T = 37.7 + rise; // the slates behind it
    const [A, M, C, a1, m1, c1] = [[...a, 37.74], [...b, T], [...c, 37.74], [...back(a), 37.74], [...back(b), T], [...back(c), 37.74]];
    m.card.tri(C, c1, m1, col.slate); m.card.tri(C, m1, M, col.slate); m.card.tri(A, M, m1, col.slate); m.card.tri(A, m1, a1, col.slate); m.ink.line(M, m1); m.card.tri(c1, a1, m1, col.stone); }
  const shield: P2[] = [[0, 38.05], [0.5, 38.4], [0.55, 39.25], [-0.55, 39.25], [-0.5, 38.4]]; block(m.card, face0, shield, 0, 0.22, col.trim); outline(m.ink, face0, shield, 0.225);
  for (const e of [-1, 1]) { owl(m, spot(face0, e * 0.95, 0.05), Math.atan2(h.n[1], h.n[0]), 37.95, 1.25, { gold: col.trim, dark: col.dark }); words(m.card, face0, roman, e < 0 ? "MDCXXVI" : "MCMXXXIII", 0.3, e * 2.75, 38, 0.02, col.deep); }
}

/** A tall end block with a small gable to the front, and a lower one before it with a door and two figures. */
function pavilion(k: number, solids: Poly[]) {
  const u0 = k < 0 ? -18.9 : HALF + 0.02, u1 = k < 0 ? -HALF - 0.02 : 18.9, v0 = -0.45, v1 = 11.5, r = quad(u0, v0, u1, v1), top = 43.4, c = (u0 + u1) / 2;
  const g = f([u0, v0], [u1, v0]), w = g.w / 2, niche = arch(0, 0.75, 40.6, 42.5, 8);
  r.forEach((a, i) => {
    const h = wall(a, r[(i + 1) % 4], 0), hw = h.w / 2, holes: P2[][] = [];
    if (i === (k < 0 ? 3 : 1)) { // small windows look on to the street, singly and in pairs
      for (const z of [25.6, 29.6, 33.6, 37.4]) for (const s of [-2.9, -0.7, 0.7, 2.9]) holes.push(Math.abs(s) > 1 ? sash(m, h, s, 0.32, z - 0.3, z + 1.7, tint, true, 1, 2) : sash(m, h, s, 0.45, z, z + 1.35, tint, false, 2, 2));
      for (const s of [-1.8, 1.8]) outline(m.ink, h, Array.from({ length: 7 }, (_, j): P2 => { const x = j / 3 - 1; return [s + x * 0.9, 41.3 - 0.45 * (1 - x * x)]; }), 0.01, false);
    }
    face(m.card, h, i % 2 ? oblong(-hw, Z.foot, hw, top) : [[-hw, Z.foot], [hw, Z.foot], [hw, top], [0, top + 1.25], [-hw, top]], i ? holes : [niche], 0, col.stone);
    m.ink.line([...a, Z.foot], [...a, top]); courses(m.fine, h, -hw, hw, 24, top - 0.4, 0.62, i ? holes : [niche], 1.7);
  });
  face(m.card, g, niche, [], -0.5, col.rough); niche.forEach((a, i) => { const b = niche[(i + 1) % niche.length]; m.card.tri(at(g, ...a), at(g, ...b), at(g, ...b, -0.5), col.trim); m.card.tri(at(g, ...a), at(g, ...b, -0.5), at(g, ...a, -0.5), col.trim); }); outline(m.ink, g, niche, 0.006);
  const swag = Array.from({ length: 9 }, (_, j): P2 => { const x = j / 4 - 1; return [x * 1.1, 39.8 - 0.55 * (1 - x * x)]; }); for (const d of [0.006, 0.01]) outline(m.ink, g, swag.map(([s, z]): P2 => [s, z - (d > 0.008 ? 0.16 : 0)]), d, false);
  for (const h of [g, f([u1, v1], [u0, v1])]) for (const e of [-1, 1]) { const q: P2[] = [[0, top + 1.2], [e * (w + 0.3), top - 0.1], [e * (w + 0.3), top + 0.2], [0, top + 1.55]], t = e > 0 ? q : [...q].reverse(); block(m.card, h, t, -0.4, 0.3, col.trim, true); outline(m.ink, h, t, 0.305); }
  hipped(m, [p(u1 + 0.25, v0), p(u1 + 0.25, v1), p(u0 - 0.25, v1), p(u0 - 0.25, v0)], top, top + 1.4, 0, 0, col.slate, col.stone);
  // The lower block.
  const low = quad(c - 2.9, -2.7, c + 2.9, v0), h = f([c - 2.9, -2.7], [c + 2.9, -2.7]);
  plain(low, Z.foot, 29.5); band(low, [[0, 29.5], [0.25, 29.6], [0.25, 29.95], [-0.1, 30]], [1, 2, 3]); m.card.cap([low], 30, col.lead);
  for (const e of [-1, 1]) { box(m.card, h, e * 2.2 - 0.6, Z.foot, e * 2.2 + 0.6, 29.48, 0, 0.25, col.stone); outline(m.ink, h, oblong(e * 2.2 - 0.6, 24, e * 2.2 + 0.6, 29.48), 0.255); box(m.card, h, e * 2.2 - 0.55, 30.01, e * 2.2 + 0.55, 30.5, -1, 0.15, col.trim); turnedOn(m, spot(h, e * 2.2, -0.45), [[0.42, 30.5], [0.45, 30.9], [0.3, 31.3], [0.34, 31.65], [0.12, 31.8], [0.2, 32], [0.18, 32.2], [0.03, 32.35]], col.rough); }
  const door = arch(0, 0.6, 23.9, 25.6, 8); face(m.card, h, door, [], 0.02, col.door); outline(m.ink, h, door, 0.03); outline(m.ink, h, oblong(-0.95, 26.8, 0.95, 28.9), 0.01);
  solids.push([r], [low]);
}

/** Plain to the eaves, then an open stage with columns at the corners, a smaller one with four gables, an obelisk and an owl. */
function tower(k: number, solids: Poly[]) {
  const u = k * TU, c = p(u, TV), sq = (h: number) => quad(u - h, TV - h, u + h, TV + h), Q = Math.SQRT2, a45 = TURN + Math.PI / 4;
  const each = (h: number, fn: (g: Wall, i: number) => void) => sq(h).forEach((a, i, r) => fn(wall(a, r[(i + 1) % 4], 0), i));
  const H = 3.35, S = 2.05, T = 1.55;
  each(H, (g, i) => {
    const street = i === (k < 0 ? 3 : 1), holes = street ? [sash(m, g, 0, 0.75, 34.2, 37, tint, false, 3, 4), sash(m, g, 0, 0.75, 29.2, 32.4, tint, false, 3, 4), sash(m, g, 0, 0.75, 41.7, 43.8, tint, false, 3, 3)] : [];
    face(m.card, g, oblong(-H, Z.foot, H, Z.tower - 0.5), holes, 0, col.stone); courses(m.fine, g, -H, H, street ? 24 : 38, Z.tower - 0.6, 0.62, holes, 1.7);
    if (street) { box(m.card, g, -1.3, 28.7, 1.3, 28.95, 0, 0.8, col.trim); for (let s = -1.25; s <= 1.26; s += 0.25) line(m.ink, g, s, 28.95, s, 29.8, 0.76); line(m.ink, g, -1.25, 29.8, 1.25, 29.8, 0.76); }
  });
  for (const q of sq(H)) m.ink.line([...q, Z.foot], [...q, Z.tower]);
  solids.push([sq(H)]);
  band(sq(H), [[0, Z.tower - 0.5], [0.3, Z.tower - 0.3], [0.3, Z.tower], [-0.4, Z.tower + 0.05], [-0.4, 49.3], [-0.2, 49.4], [-0.2, 49.6], [-1.4, 49.65]], [1, 2, 4, 5, 6]);
  // The open stage. You see the sky through it.
  each(S + 0.35, (g) => {
    const h = S + 0.35, hole = arch(0, 1.0, 51, 55, 10);
    for (const back of [false, true]) face(m.card, g, oblong(-h, 49.6, h, 58), [hole], back ? -0.7 : 0, col.stone, back);
    hole.forEach((a, i) => { const b = hole[(i + 1) % hole.length]; m.card.tri(at(g, ...a), at(g, ...b), at(g, ...b, -0.7), col.trim); m.card.tri(at(g, ...a), at(g, ...b, -0.7), at(g, ...a, -0.7), col.trim); });
    outline(m.ink, g, hole, 0.006); hood(m, g, 0, 1, 55, 0.22, 0.1, col.trim, 0.16);
    for (const e of [-1, 1]) column(m, spot(g, e * (h - 0.42), 0.42), 0, 49.6, 57.3, 0.3, col, TURN, 8);
    box(m.card, g, -h, 49.7, -h + 1, 50, 0, 0.8, col.trim); box(m.card, g, h - 1, 49.7, h, 50, 0, 0.8, col.trim);
  });
  m.card.cap([sq(1.7)], 50.98, col.lead); m.card.cap([sq(1.7)], 57.5, col.trim, true);
  each(S + 0.35, (g) => { for (const e of [-1, 1]) { const s = e * (S - 0.07); box(m.card, g, s - 0.45, 57.3, s + 0.45, 58.5, 0, 0.86, col.trim); outline(m.ink, g, oblong(s - 0.45, 57.3, s + 0.45, 58.5), 0.866); box(m.card, g, s - 0.62, 58.5, s + 0.62, 58.85, -0.1, 1.05, col.trim); outline(m.ink, g, oblong(s - 0.62, 58.5, s + 0.62, 58.85), 1.055); urnAt(spot(g, s, 0.45), 58.85); } });
  band(sq(S + 0.35), [[0.01, 57.9], [0.1, 58], [0.1, 58.4], [0.45, 58.5], [0.45, 58.8], [-0.5, 59], [-0.5, 60.2], [-0.8, 60.3]], [1, 3, 4, 6]);
  // The bell stage, with its four small gables.
  each(T, (g) => {
    const hole = oblong(-0.55, 61.4, 0.55, 63.6); face(m.card, g, oblong(-T, 60.2, T, 65), [hole], 0, col.stone); face(m.card, g, hole, [], -0.3, col.open);
    hole.forEach((a, i) => { const b = hole[(i + 1) % 4]; m.card.tri(at(g, ...a), at(g, ...b), at(g, ...b, -0.3), col.trim); m.card.tri(at(g, ...a), at(g, ...b, -0.3), at(g, ...a, -0.3), col.trim); }); outline(m.ink, g, hole, 0.006);
    for (const e of [-1, 1]) box(m.card, g, e * (T - 0.28) - 0.24, 60.4, e * (T - 0.28) + 0.24, 64.6, 0, 0.14, col.trim);
    const ped: P2[] = [[-T - 0.25, 65], [T + 0.25, 65], [0, 66]]; block(m.card, g, ped, -T, 0.32, col.trim); outline(m.ink, g, ped, 0.325);
  });
  band(sq(T), [[0, 64.6], [0.3, 64.8], [0.3, 65.02], [-0.6, 65.05]], [1, 2]);
  turned(m.card, c, 0, [[1.25 * Q, 65], [1.25 * Q, 66.2], [1.1 * Q, 66.3], [1.1 * Q, 67], [0.85 * Q, 67.1], [0.42 * Q, 72.6], [0.55 * Q, 72.7], [0.55 * Q, 73]], col.stone, 4, m.ink, [1, 3, 4, 5, 6, 7], true, a45);
  owl(m, c, TURN - Math.PI / 2, 73, 2.3, gilt);
}
const urnAt = (q: Pt, z: number) => turned(m.card, q, z, [[0.24, 0], [0.12, 0.2], [0.26, 0.55], [0.1, 0.8], [0.14, 0.95], [0.02, 1.3]], col.trim, 6);

/** The clock over the street: a gilded case on a platform that two carved struts hold up. A dial looks each way. */
function bracket(k: number) {
  const g = k < 0 ? f([-TU - 3.35, TV + 3.35], [-TU - 3.35, TV - 3.35]) : f([TU + 3.35, TV - 3.35], [TU + 3.35, TV + 3.35]), Z0 = 38.1, end = 5.4, clocks: ReturnType<typeof clockHands>[] = [];
  const deck: Pt[] = [spot(g, -1.9, 0), spot(g, -0.85, end), spot(g, 0.85, end), spot(g, 1.9, 0)];
  skin(m.card, [{ pts: deck, z: Z0 - 0.5 }, { pts: grow(deck, 0.12), z: Z0 - 0.15 }, { pts: grow(deck, 0.12), z: Z0 }], col.gold, m.ink, [0, 1, 2]); m.card.cap([grow(deck, 0.12)], Z0, col.gold); m.card.cap([deck], Z0 - 0.5, col.deep, true);
  for (const e of [-1, 1]) {
    const a = [...spot(g, e * 1.75, 0.02), 33.4], b = [...spot(g, e * 0.55, end - 0.4), Z0 - 0.45], q = (t: number, up: number) => a.map((v, i) => v + (b[i] - v) * t + (i === 2 ? up : 0));
    beam(m.card, a, q(0.35, 0.18), 0.19, col.gold); beam(m.card, q(0.35, 0.18), q(0.65, -0.12), 0.2, col.gold); beam(m.card, q(0.65, -0.12), b, 0.19, col.gold); for (const t of [0.35, 0.65]) beam(m.card, q(t, t < 0.5 ? -0.1 : -0.4), q(t, t < 0.5 ? 0.46 : 0.16), 0.26, col.deep);
    for (let d = 0.2; d < 2.6; d += 0.25) { const s = e * (1.8 - (d / end) * 1.05); m.ink.line(at(g, s, Z0, d), at(g, s, Z0 + 0.95, d)); } m.ink.line(at(g, e * 1.76, Z0 + 0.95, 0.2), at(g, e * 1.28, Z0 + 0.95, 2.6));
  }
  const side = [wall(spot(g, 0.8, 5.35), spot(g, 0.8, 2.75), Z0), wall(spot(g, -0.8, 2.75), spot(g, -0.8, 5.35), Z0)], plan: Pt[] = [spot(g, -0.8, 2.75), spot(g, -0.8, 5.35), spot(g, 0.8, 5.35), spot(g, 0.8, 2.75)];
  skin(m.card, [[0.15, 0], [0.15, 0.25], [0, 0.3], [0, 2.85], [0.12, 2.95], [0.12, 3.1], [0.28, 3.25], [0.28, 3.45]].map(([d, z]) => ({ pts: grow(plan, d), z: Z0 + z })), col.gold, m.ink, [1, 2, 3, 5, 6, 7]); m.card.cap([grow(plan, 0.28)], Z0 + 3.45, col.deep);
  for (const h of side) {
    const z = 1.58, R = 1.0; block(m.card, h, disc(0, z, R + 0.1, 24), 0, 0.06, col.dark); face(m.card, h, disc(0, z, R, 24), [], 0.075, col.dial);
    for (let j = 0; j < 12; j++) { const a = (j * Math.PI) / 6, q = (r: number, e: number): P2 => [r * Math.cos(a) - e * Math.sin(a), z + r * Math.sin(a) + e * Math.cos(a)]; face(m.card, h, [q(R * 0.68, -0.045), q(R * 0.95, -0.045), q(R * 0.95, 0.045), q(R * 0.68, 0.045)], [], 0.085, col.dark); }
    clocks.push(clockHands(h, z, 0.1, R));
    for (const [x, y] of [[-1.02, 0.6], [1.02, 0.6], [-1.02, 2.56], [1.02, 2.56]]) { const e = Math.sign(-x), up = Math.sign(z - y); block(m.card, h, disc(x, y, 0.15, 8), 0, 0.14, col.deep); block(m.card, h, disc(x + e * 0.14, y + up * 0.14, 0.06, 6), 0, 0.1, col.deep); } // the tortoises
  }
  return clocks;
}

/** One of the two long wings: small windows, arches in rough courses, two rows of sashes, and arches under the eaves. */
function wing(ring: Pt[], streets: number[], solids: Poly[], height: Height) {
  solids.push([ring]);
  ring.forEach((a, i) => {
    const g = wall(a, ring[(i + 1) % ring.length], 0), w = g.w / 2, holes: P2[][] = [];
    if (g.w < 1) return;
    const street = streets.includes(i), n = street ? (g.w > 40 ? 15 : 11) : Math.max(1, Math.round(g.w / 3.6)), gap = (g.w - 1.6) / n, inner = !street && g.w > 9;
    for (let k = 0; k < n; k++) {
      const s = (k - (n - 1) / 2) * gap, low = height(...spot(g, s, 1));
      if (street || g.w > 6.5) {
        if (low < 26.4 && !(ring === EAST && k === DOOR)) holes.push(sash(m, g, s, 0.6, 26.7, 28.1, tint, false, 3, 2));
        holes.push(street ? sash(m, g, s, 0.85, 29.3, 32.5, tint, true, 4, 4) : sash(m, g, s, 0.65, 30, 32.4, tint, false, 2, 3));
        if (street) { hood(m, g, s, 0.85, 32.5 - 0.85, 0.24, 0.05, col.trim, k % 2 ? 0 : 0.2, 6); }
        holes.push(sash(m, g, s, 0.65, 34.1, 36.8, tint, false, 3, 4), sash(m, g, s, 0.6, 38, 40.1, tint, false, 3, 3), sash(m, g, s, 0.55, 41.5, 43.5, tint, !inner, 3, 3));
        if (street && k % 2 === 0) { box(m.card, g, s - 1, 36.98, s + 1, 37.2, 0, 0.42, col.trim); outline(m.ink, g, oblong(s - 1, 36.98, s + 1, 37.2), 0.425); for (const e of [-0.82, 0.82]) box(m.card, g, s + e - 0.1, 36.3, s + e + 0.1, 36.97, 0, 0.26, col.trim); }
      }
    }
    face(m.card, g, oblong(-w, Z.foot, w, Z.eaves - 0.4), holes, 0, col.stone); m.ink.line([...a, Z.foot], [...a, Z.eaves]);
    if (street) courses(m.fine, g, -w, w, 28.7, 33.1, 0.46, holes, 0); courses(m.fine, g, -w, w, 34, 44.5, 0.62, holes, 1.8);
  });
  for (const z of [28.4, 33.2]) band(ring, [[0, z], [0.14, z + 0.04], [0.14, z + 0.26], [0, z + 0.3]], [1, 2]);
  band(ring, [[0, Z.eaves - 0.4], [0.12, Z.eaves - 0.35], [0.55, Z.eaves - 0.05], [0.55, Z.eaves + 0.15], [-0.4, Z.eaves + 0.2]], [1, 2, 3]);
  m.card.cap([grow(ring, -0.4)], Z.eaves + 0.19, col.lead);
  // Slates along the street side only. The rest is flat.
  const out = (ring === WEST ? [6, 7, 8] : [0, 1]).map((i) => ring[i]), n = out.length, dir = out.slice(1).map((q, i) => wall(out[i], q, 0).n), inset = (d: number, z: number) => out.map((q, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(n - 2, i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [q[0] - ((a[0] + b[0]) / k) * d, q[1] - ((a[1] + b[1]) / k) * d, z]; });
  const [A, R, C] = [inset(0.1, Z.eaves + 0.18), inset(4.7, 48.5), inset(8.2, Z.eaves + 0.15)];
  for (let i = 0; i + 1 < n; i++) for (const [x, y] of [[A, R], [R, C]]) { m.card.tri(x[i], x[i + 1], y[i + 1], col.slate); m.card.tri(x[i], y[i + 1], y[i], col.slate); m.ink.line(y[i], y[i + 1]); m.ink.line(x[i], y[i]); m.ink.line(x[i + 1], y[i + 1]); }
  m.card.tri(A[0], R[0], C[0], col.stone); m.card.tri(A[n - 1], C[n - 1], R[n - 1], col.stone);
}

/** The bay of the east wing with the everyday door. */
const DOOR = 6;
/** The way in from Portland Crescent, between stone piers with a lamp hung across. */
function crescent(height: Height, solids: Poly[]) {
  const g = wall(EAST[0], EAST[1], 0), s = (DOOR - 7) * ((g.w - 1.6) / 15), z = height(...spot(g, s, 2)), r = oblong(s - 0.75, z, s + 0.75, z + 2.5);
  box(m.card, g, s - 1.2, z - 1, s + 1.2, z + 3, 0, 0.16, col.trim); outline(m.ink, g, oblong(s - 1.2, z, s + 1.2, z + 3), 0.165); face(m.card, g, r, [], 0.17, col.door); outline(m.ink, g, r, 0.18); line(m.ink, g, s, z, s, z + 2.5, 0.18);
  for (const e of [-1.9, 1.9]) {
    const q = spot(g, s + e, 3.2), y = height(...q), a = Math.atan2(g.t[1], g.t[0]) + Math.PI / 4, k = Math.SQRT2; solids.push(post(q, 0.45));
    turned(m.card, q, y, [[0.5 * k, -0.6], [0.5 * k, 0.3], [0.44 * k, 0.35], [0.42 * k, 3.7], [0.55 * k, 3.85], [0.55 * k, 4.1], [0.2 * k, 4.25]], col.stone, 4, m.ink, [1, 2, 3, 4, 5], true, a); turned(m.card, q, y, [[0.1, 4.2], [0.28, 4.45], [0.33, 4.7], [0.24, 4.95], [0.03, 5.05]], col.trim, 8);
  }
  beam(m.card, [...spot(g, s - 1.45, 3.2), z + 3.55], [...spot(g, s + 1.45, 3.2), z + 3.55], 0.04, col.dark); turned(m.card, spot(g, s, 3.2), z, [[0.16, 3], [0.24, 3.35], [0.24, 3.65], [0.03, 3.9]], col.dark, 6);
}
