// The concourses of Leeds station. The north one, by W. H. Hamlyn for the London Midland and Scottish Railway, opened with the Queens Hotel in 1938: seven bays under
// curved ribs and a coffered ceiling with square skylights, bronze shopfronts, and pendant lamps. The south one is from 1967, with a clear roof of ETFE cushions from 2019.
// The plan comes from the map, the heights of the roofs from the lidar, the inside from the listing and photographs. The office block on the roof is of 1967 too.
// Guessed: the levels of the floors inside (the map has steps up to the south concourse), the sizes of the shopfronts, and what is behind them, which is nothing here.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import { bar as beam } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, clockHands, disc, face, type Frame, oblong, outline, type P2, turned, wall, words } from "./kit.ts";
import { platform } from "./platforms.ts";

type Wall = Frame & { w: number };
const col = {
  brick: new Color("#a9826d"), stone: new Color("#ddd3bd"), roof: new Color("#d6d1c3"), cream: new Color("#f3ead4"), rib: new Color("#f8f1df"), coffer: new Color("#e4d9bf"), sky: new Color("#fdfbf2"), floor: new Color("#e6dfcf"), band: new Color("#d5c9ae"),
  bronze: new Color("#8a7350"), dark: new Color("#5b5148"), pane: new Color("#a9b8b2"), sash: new Color("#f2ecdd"), gold: new Color("#b99a5b"), panel: new Color("#d9d6cb"), steel: new Color("#b4b3ab"), white: new Color("#f7f3e6"), blue: new Color("#4d5f7d"), lamp: new Color("#fffaf0"), black: new Color("#4a4036"), office: new Color("#e9e4d6"), gate: new Color("#8d8f8c"),
  posters: ["#b9a9c0", "#9fb4b8", "#c9b28a", "#b98f7f", "#9aa98a"].map((c) => new Color(c)),
};

/** Along the north concourse to the south-east, and across it to the south-west. */
const O: Pt = [-459, -177.4], U: Pt = [0.594, -0.8045], V: Pt = [-0.8045, -0.594];
const p = (u: number, v: number): Pt => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
const U0 = 2.2, U1 = 98, V0 = 0.6, V1 = 16.8, BAYS = 7, BAY = (U1 - U0) / BAYS, HALL = 8.25, TOP = 20, CEIL = 18.5;
/** The floor of the south concourse, level with the platforms, and the stretch of the north one where it climbs to it. */
export const SOUTH = platform(-438), CLIMB = [68, 75];
const LOW = 14.2, SOFFIT = 13.5;

let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), clear: new Sheet() };
type Hole = { s: number; w: number; z0: number; z1: number };

/** An upright face along a wall, with square openings in it. */
function front(f: Wall, z0: number, z1: number, c: Color, holes: Hole[] = [], d = 0) {
  const cut = holes.map((h) => oblong(Math.max(-f.w / 2 + 0.002, h.s - h.w / 2), Math.max(z0 + 0.002, h.z0), Math.min(f.w / 2 - 0.002, h.s + h.w / 2), Math.min(z1 - 0.002, h.z1)));
  face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), cut, d, c);
  for (const h of cut) outline(m.ink, f, h, d + 0.01);
}
const each = (ring: Pt[], fn: (f: Wall, i: number) => void) => ring.forEach((a, i) => fn(wall(a, ring[(i + 1) % ring.length], 0), i));
/** Where a point is along a wall. */
const along = (f: Wall, [x, y]: Pt) => (x - f.o[0]) * f.t[0] + (y - f.o[1]) * f.t[1];

/** A shopfront of bronze: a frame, glass, a name board. */
function shop(f: Wall, s0: number, s1: number, z: number, h: number, k: number, d = 0) {
  block(m.card, f, oblong(s0, z, s1, z + h), d, d + 0.08, col.bronze);
  face(m.card, f, oblong(s0 + 0.2, z + 0.45, s1 - 0.2, z + h - 0.85), [], d + 0.09, col.pane);
  face(m.card, f, oblong(s0 + 0.2, z + h - 0.7, s1 - 0.2, z + h - 0.15), [], d + 0.09, [col.dark, col.blue, col.bronze, col.dark][k % 4]);
  outline(m.ink, f, oblong(s0, z, s1, z + h), d + 0.095); outline(m.ink, f, oblong(s0 + 0.2, z + 0.45, s1 - 0.2, z + h - 0.85), d + 0.1);
  for (let q = 1, n = Math.max(2, Math.round((s1 - s0) / 1.3)); q < n; q++) { const s = s0 + ((s1 - s0) * q) / n; m.ink.line(at(f, s, z + 0.45, d + 0.1), at(f, s, z + h - 0.85, d + 0.1)); }
}

export function concourse(_b: Building, height: Height, roman: Font, _city: City): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), clear: new Sheet() };
  const floors: Floor[] = [], solids: Pt[][] = [], clocks: ReturnType<typeof clockHands>[] = [];
  north(floors, clocks, height);
  wings(floors, solids, height);
  south(floors, solids, roman);
  offices();

  const body = new Mesh(m.card.mesh(), paper), clear = new Mesh(m.clear.mesh(), glass);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = [p(20, 8), p(70, 8), [-405, -280] as Pt].map(([x, y]) => new Vector3(x, 12, -y));
  return {
    group: new Group().add(body, clear, new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((c) => c.group)), solids: solids.map((r) => [r]), floors, pits: [[p(U0, V0), p(U0, V1), p(U1, V1), p(U1, V0)], ROOM],
    rooms: [{ name: "North Concourse", poly: [p(U0, V0), p(U0, V1), p(U1, V1), p(U1, V0)] }, { name: "South Concourse", poly: ROOM }],
    update(camera: PerspectiveCamera, now: Date) {
      detail.visible = spots.some((s) => camera.position.distanceTo(s) * Math.tan((camera.fov * Math.PI) / 360) < 60);
      for (const c of clocks) c.set(now);
    },
  };
}

// --- The north concourse ------------------------------------------------------------

/** The way in from Princes Square, through the low wing on the south-west side, and the one from City Square at the north end. */
const SIDE = { u: 11.8, w: 5.4 }, HEAD = { v: 12.6, w: 4.4 };

function north(floors: Floor[], clocks: ReturnType<typeof clockHands>[], height: Height) {
  const ring = [p(U0, V0), p(U0, V1), p(U1, V1), p(U1, V0)]; // anticlockwise
  const foot = Math.min(...ring.map((q) => height(...q))) - 1, [nw, sw, se, ne] = [0, 1, 2, 3].map((i) => wall(ring[i], ring[(i + 1) % 4], 0));
  const side: Hole = { s: along(sw, p(SIDE.u, V1)), w: SIDE.w, z0: HALL, z1: HALL + 3.2 }, head: Hole = { s: along(nw, p(U0, HEAD.v)), w: HEAD.w, z0: HALL, z1: HALL + 3 };
  const lights = Array.from({ length: BAYS }, (_, k): Hole => ({ s: along(sw, p(U0 + (k + 0.5) * BAY, V1)), w: 6.6, z0: 13.2, z1: 17.4 }));
  // Outside: brick with bands of stone, and three-part windows over the low wing.
  front(nw, foot, TOP, col.brick, [head]);
  front(sw, foot, TOP, col.brick, [side, ...lights]);
  front(se, LOW - 0.2, TOP, col.brick); front(ne, foot, TOP, col.brick);
  for (const sg of [-1, 1]) { const e = se.w / 2; face(m.card, se, sg > 0 ? oblong(e - 0.32, HALL, e, LOW - 0.2) : oblong(-e, HALL, -e + 0.32, LOW - 0.2), [], 0, col.cream); } // the ends of the long walls
  each(ring, (f) => {
    for (const [z0, z1, d] of [[18.1, 18.6, 0.06], [19.5, TOP + 0.06, 0.12]]) { block(m.card, f, oblong(-f.w / 2 - d, z0, f.w / 2 + d, z1), -0.3, d, col.stone, z1 > TOP); m.ink.line(at(f, -f.w / 2, z0, d + 0.01), at(f, f.w / 2, z0, d + 0.01)); m.ink.line(at(f, -f.w / 2, z1, d + 0.01), at(f, f.w / 2, z1, d + 0.01)); }
    if (f === nw || f === se) return;
    for (let k = 0; k <= BAYS; k++) { const s = Math.max(-f.w / 2 + 0.45, Math.min(f.w / 2 - 0.45, -f.w / 2 + k * BAY)); block(m.card, f, oblong(s - 0.45, 12, s + 0.45, 18.1), 0, 0.35, col.brick); outline(m.ink, f, oblong(s - 0.45, 12, s + 0.45, 18.1), 0.355); }
  });
  m.card.cap([ring], TOP - 0.55, col.roof);
  each(ring, (f) => face(m.card, f, oblong(-f.w / 2, TOP - 0.55, f.w / 2, TOP), [], -0.3, col.stone, true));

  // Inside. The two long walls face each other; s runs along them.
  const T = 0.3, inner = [p(U0 + T, V0 + T), p(U0 + T, V1 - T), p(U1, V1 - T), p(U1, V0 + T)], walls = { sw: wall(inner[2], inner[1], 0), ne: wall(inner[0], inner[3], 0), nw: wall(inner[1], inner[0], 0) };
  front(walls.sw, HALL, CEIL, col.cream, [{ ...side, s: along(walls.sw, p(SIDE.u, V1)) }, ...lights.map((h, k) => ({ ...h, s: along(walls.sw, p(U0 + (k + 0.5) * BAY, V1)) }))]);
  front(walls.ne, HALL, CEIL, col.cream);
  front(walls.nw, HALL, CEIL, col.cream, [{ ...head, s: along(walls.nw, p(U0, HEAD.v)) }]);
  lights.forEach((h) => {
    const hole = oblong(h.s - h.w / 2, h.z0, h.s + h.w / 2, h.z1);
    block(m.card, sw, hole, -0.18, -0.12, col.pane, true);
    for (const d of [-0.1, -0.2]) { for (const e of [-1.1, 1.1]) block(m.card, sw, oblong(h.s + e - 0.12, h.z0, h.s + e + 0.12, h.z1), d - 0.02, d + 0.02, col.sash, true); for (let q = 1; q < 6; q++) block(m.card, sw, oblong(h.s - h.w / 2, h.z0 + (q * 4.2) / 6 - 0.03, h.s + h.w / 2, h.z0 + (q * 4.2) / 6 + 0.03), d - 0.02, d + 0.02, col.sash, true); for (let q = 0; q < 12; q++) m.fine.line(at(sw, h.s - h.w / 2 + q * 0.55, h.z0, d > -0.15 ? -0.07 : -0.23), at(sw, h.s - h.w / 2 + q * 0.55, h.z1, d > -0.15 ? -0.07 : -0.23)); }
    sidesOf(sw, hole, -T, 0);
  });
  // The passages through the walls.
  for (const [f, h] of [[sw, side], [nw, head]] as const) sidesOf(f, oblong(h.s - h.w / 2, h.z0, h.s + h.w / 2, h.z1), -T, 0);

  const level = (u: number) => HALL + (SOUTH - HALL) * Math.max(0, Math.min(1, (u - CLIMB[0]) / (CLIMB[1] - CLIMB[0])));
  for (const [a, b] of [[U0, CLIMB[0]], [CLIMB[1], U1]]) m.card.cap([[p(a, V0 + 0.1), p(a, V1 - 0.1), p(b, V1 - 0.1), p(b, V0 + 0.1)]], level(a + 0.01), col.floor);
  // Steps in the middle, and a slope along each side.
  const n = 8, step = (CLIMB[1] - CLIMB[0]) / n, S = [V0 + 4.5, V1 - 4.5];
  for (let i = 0; i < n; i++) {
    const a = CLIMB[0] + i * step, z = HALL + ((SOUTH - HALL) * (i + 1)) / n, f = wall(p(a, S[1]), p(a, S[0]), 0);
    m.card.cap([[p(a, S[0]), p(a, S[1]), p(a + step, S[1]), p(a + step, S[0])]], z, col.floor);
    face(m.card, f, oblong(-f.w / 2, HALL, f.w / 2, z), [], 0, col.band); m.ink.line(at(f, -f.w / 2, z, 0), at(f, f.w / 2, z, 0));
  }
  for (const [v0, v1] of [[V0 + 0.1, S[0]], [S[1], V1 - 0.1]]) m.card.cap([[p(CLIMB[0], v0), p(CLIMB[0], v1), p(CLIMB[1], v1), p(CLIMB[1], v0)]], (q) => level((q[0] - O[0]) * U[0] + (q[1] - O[1]) * U[1]), col.band);
  for (const v of S) for (const sg of [0, 1]) { const f = sg ? wall(p(CLIMB[1], v), p(CLIMB[0], v), 0) : wall(p(CLIMB[0], v), p(CLIMB[1], v), 0), g = f.w / 2, z = (s: number) => level(sg ? CLIMB[1] - s - g : CLIMB[0] + s + g); block(m.card, f, [[-g, HALL], [g, HALL], [g, z(g) + 0.95], [-g, z(-g) + 0.95]], -0.04, 0.03, col.steel, true); }
  floors.push({ poly: [ring], z: (x, y) => level((x - O[0]) * U[0] + (y - O[1]) * U[1]) });

  // Shopfronts between the piers, a deep band over them, and posters above that.
  for (const [f, sg] of [[walls.sw, -1], [walls.ne, 1]] as const) for (let k = 0; k < BAYS; k++) {
    const u0 = U0 + k * BAY, c = along(f, p(u0 + BAY / 2, 8)), z = level(u0 + BAY / 2), open = sg < 0 && Math.abs(u0 + BAY / 2 - SIDE.u) < BAY / 2;
    const parts: [number, number][] = open ? [[along(f, p(u0 + BAY - 0.9, 8)), along(f, p(SIDE.u + SIDE.w / 2 + 0.3, 8))], [along(f, p(SIDE.u - SIDE.w / 2 - 0.3, 8)), along(f, p(u0 + 0.9, 8))]] : [[c - BAY / 2 + 0.9, c - 0.15], [c + 0.15, c + BAY / 2 - 0.9]];
    parts.forEach(([a, b], q) => { if (b - a > 1) shop(f, a, b, Math.min(z, HALL + (k > 4 ? 9 : 0)), 11.5 - z + (z - Math.min(z, HALL + (k > 4 ? 9 : 0))), k * 2 + q + (sg < 0 ? 1 : 0)); });
    block(m.card, f, oblong(c - BAY / 2 + 0.6, 11.6, c + BAY / 2 - 0.6, 12.7), 0, 0.35, col.cream);
    outline(m.ink, f, oblong(c - BAY / 2 + 0.6, 11.6, c + BAY / 2 - 0.6, 12.7), 0.355);
    if (sg > 0) { block(m.card, f, oblong(c - 3.6, 13.3, c + 3.6, 16.9), 0, 0.06, col.posters[k % 5]); outline(m.ink, f, oblong(c - 3.6, 13.3, c + 3.6, 16.9), 0.065); outline(m.ink, f, oblong(c - 3.9, 13, c + 3.9, 17.2), 0.01); }
  }
  ceiling();

  // The clock at the south end, over the way through, and fluted panels beside the north door.
  const end = wall(p(U1, V0 + T), p(U1, V1 - T), 0);
  {
    const f = end;
    face(m.card, f, oblong(-f.w / 2, SOFFIT - 0.4, f.w / 2, CEIL), [], 0.02, col.cream);
    block(m.card, f, disc(0, 16, 1.15, 28), 0.02, 0.12, col.bronze); face(m.card, f, disc(0, 16, 1.02, 28), [], 0.13, col.white); outline(m.ink, f, disc(0, 16, 1.02, 28), 0.135);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, q = (r: number): P2 => [r * Math.cos(a), 16 + r * Math.sin(a)]; m.ink.line(at(f, ...q(0.8), 0.14), at(f, ...q(0.96), 0.14)); }
    clocks.push(clockHands(f, 16, 0.15, 0.95));
  }
  for (const e of [-1, 1]) { const c = along(walls.nw, p(U0, HEAD.v)) + e * 3.4; for (let q = -2; q <= 2; q++) block(m.card, walls.nw, oblong(c + q * 0.32 - 0.11, HALL, c + q * 0.32 + 0.11, 12.6), 0, 0.14, col.band); }
}

/** The sides, sill and head of an opening through a wall. */
function sidesOf(f: Frame, r: P2[], d0: number, d1: number) {
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], [q, w, e, t] = [at(f, ...a, d1), at(f, ...b, d1), at(f, ...b, d0), at(f, ...a, d0)]; m.card.tri(q, w, e, col.cream); m.card.tri(q, e, t, col.cream); });
}

function ceiling() {
  const lo = V0 + 0.3, hi = V1 - 0.3, wide = hi - lo, R = 2.6;
  m.card.cap([[p(U0, lo), p(U0, hi), p(U1, hi), p(U1, lo)]], CEIL, col.coffer, true);
  // Ribs that curve out of the piers.
  for (let k = 0; k <= BAYS; k++) {
    const u = Math.max(U0 + 0.75, Math.min(U1 - 0.6, U0 + k * BAY)), D = 0.75, W = 0.45;
    const inner: P2[] = [[D, HALL], ...Array.from({ length: 7 }, (_, i): P2 => { const a = Math.PI - (i * Math.PI) / 12; return [D + R + R * Math.cos(a), CEIL - 0.8 - R + R * Math.sin(a)]; }), ...Array.from({ length: 7 }, (_, i): P2 => { const a = Math.PI / 2 - (i * Math.PI) / 12; return [wide - D - R + R * Math.cos(a), CEIL - 0.8 - R + R * Math.sin(a)]; }), [wide - D, HALL]];
    const left: P2[] = [[0, HALL], ...inner.slice(0, 8), [wide / 2, CEIL - 0.8], [wide / 2, CEIL], [0, CEIL]], right: P2[] = [[wide, HALL], ...inner.slice(8).reverse(), [wide / 2, CEIL - 0.8], [wide / 2, CEIL], [wide, CEIL]];
    const f = { ...wall(p(u + W, lo), p(u + W, hi), 0), o: p(u + W, lo) }, g = { ...f, o: p(u - W, lo) };
    for (const half of [left, right]) { face(m.card, f, half, [], 0, col.rib, f.n[0] * U[0] + f.n[1] * U[1] < 0); face(m.card, g, half, [], 0, col.rib, f.n[0] * U[0] + f.n[1] * U[1] > 0); }
    for (let i = 1; i < inner.length; i++) { const [a, b, c, d] = [at(g, ...inner[i - 1]), at(g, ...inner[i]), at(f, ...inner[i]), at(f, ...inner[i - 1])]; m.card.tri(a, c, b, col.rib); m.card.tri(a, d, c, col.rib); m.ink.line(a, b); m.ink.line(d, c); }
  }
  // Coffers between them, some with glass blocks.
  for (let k = 0; k < BAYS; k++) {
    const u0 = U0 + k * BAY + 0.6, u1 = U0 + (k + 1) * BAY - 0.6, nu = 4, nv = 5;
    const down = (a: Pt, b: Pt) => beam(m.card, [...a, CEIL - 0.16], [...b, CEIL - 0.16], 0.17, col.rib);
    for (let i = 1; i < nu; i++) { const u = u0 + ((u1 - u0) * i) / nu; down(p(u, lo + 0.3), p(u, hi - 0.3)); }
    for (let j = 1; j < nv; j++) { const v = lo + (wide * j) / nv; down(p(u0, v), p(u1, v)); }
    for (let i = 0; i < nu; i++) for (const j of [1, 3]) {
      const q = (e: number, h: number) => p(u0 + ((u1 - u0) * (i + e)) / nu, lo + (wide * (j + h)) / nv), r = [q(0.18, 0.18), q(0.18, 0.82), q(0.82, 0.82), q(0.82, 0.18)];
      m.card.cap([r], CEIL - 0.03, col.sky, true);
      for (const e of [0.18, 0.34, 0.5, 0.66, 0.82]) m.fine.line([...q(e, 0.18), CEIL - 0.04], [...q(e, 0.82), CEIL - 0.04]);
    }
    for (const j of [0.28, 0.72]) { // a pendant lamp
      const c = p((u0 + u1) / 2, lo + wide * j);
      beam(m.card, [...c, CEIL], [...c, 16.9], 0.025, col.bronze);
      turned(m.card, c, 15.2, [[0.05, 0], [0.16, 0.2], [0.2, 1.3], [0.26, 1.4], [0.08, 1.75]], col.lamp, 8, m.ink, [1, 2, 3]);
    }
  }
}

// --- The low wings --------------------------------------------------------------------

function wings(floors: Floor[], solids: Pt[][], height: Height) {
  // Between the north concourse and Princes Square, with a curved wall. Two pieces, with the way in between them.
  const gapA = [p(SIDE.u - SIDE.w / 2, V1), p(SIDE.u - SIDE.w / 2, 24.6)], gapB = [p(SIDE.u + SIDE.w / 2, V1), p(SIDE.u + SIDE.w / 2, 24.9)], arcade = [[-475, -172], [-470.6, -172]] as Pt[], inN = [p(U0, HEAD.v + HEAD.w / 2), p(U0, HEAD.v - HEAD.w / 2)];
  const one: Pt[] = [arcade[0], [-485.1, -178.1], [-485.4, -181.6], [-490.8, -184.4], [-495.1, -183.8], [-501, -187.1], [-494.8, -198], [-488.3, -195.6], [-483.9, -195.2], [-478.8, -196.1], gapA[1], gapA[0], p(U0, V1), inN[0]];
  const three: Pt[] = [arcade[1], inN[1], p(U0, V0), [-459, -177.4], [-459.3, -172.2]];
  const two: Pt[] = [gapB[1], [-462, -215.4], [-451.4, -230.1], [-450.2, -234], [-450.3, -237.7], [-451.8, -242], [-453.4, -245.8], [-457.3, -249.4], [-462.5, -252.6], [-458.7, -258], [-466.7, -263], [-456.3, -268], [-443.7, -285.1], [-439.2, -281.6], [-433.1, -277], p(U1, V1), gapB[0]];
  const base = (f: Wall) => Math.min(height(...(at(f, -f.w / 2, 0).slice(0, 2) as Pt)), height(...(at(f, f.w / 2, 0).slice(0, 2) as Pt)));
  for (const [r, top] of [[one, 12.1], [two, 12.1], [three, 12.1]] as const) {
    m.card.cap([r], top - 0.35, col.roof);
    each(r, (f, i) => {
      const inside = (q: Pt[]) => { const a = at(f, -f.w / 2, 0), b = at(f, f.w / 2, 0); return q.some((e) => Math.hypot(e[0] - a[0], e[1] - a[1]) < 0.05) && q.some((e) => Math.hypot(e[0] - b[0], e[1] - b[1]) < 0.05); };
      if (inside([p(U0, V1), gapA[0]]) || inside([gapB[0], p(U1, V1)]) || inside([p(U0, V1), inN[0]]) || inside([inN[1], p(U0, V0)]) || inside([[-433.1, -277], p(U1, V1)])) return; // against the hall, or drawn with the south concourse
      const lane = inside(gapA) || inside(gapB) || inside([arcade[0], inN[0]]) || inside([arcade[1], inN[1]]), z = base(f) - 1;
      front(f, z, top, lane ? col.cream : col.brick);
      if (lane) return;
      block(m.card, f, oblong(-f.w / 2, top - 0.75, f.w / 2, top - 0.35), 0, 0.05, col.stone); block(m.card, f, oblong(-f.w / 2, top - 0.06, f.w / 2, top + 0.06), -0.3, 0.08, col.stone, true); face(m.card, f, oblong(-f.w / 2, top - 0.35, f.w / 2, top - 0.06), [], -0.3, col.brick, true);
      for (const [y, d] of [[top - 0.75, 0.055], [top - 0.35, 0.055], [top + 0.06, 0.085]]) m.ink.line(at(f, -f.w / 2, y, d), at(f, f.w / 2, y, d));
      if (r === two && i < 3) for (let k = 0, n = Math.floor(f.w / 4.4); k < n; k++) { const s = -f.w / 2 + ((k + 0.5) * f.w) / n; shop(f, s - 1.7, s + 1.7, z + 1.05, 2.5, k + i); }
    });
    solids.push(r);
  }
  // The two ways in: a ceiling and a floor each, and a canopy of glass at the one from Princes Square.
  for (const [q, h] of [[[gapA[0], gapA[1], gapB[1], gapB[0]], 11.45], [[arcade[0], inN[0], inN[1], arcade[1]], 11.25]] as [Pt[], number][]) {
    m.card.cap([q], h, col.cream, true); m.card.cap([q], 11.95, col.roof); m.card.cap([q], HALL - 0.005, col.floor);
    floors.push({ poly: [q], z: HALL });
  }
  const mouth = wall(gapA[1], gapB[1], 0), north = wall(arcade[1], arcade[0], 0);
  for (const f of [mouth, north]) { front(f, f === mouth ? 11.45 : 11.25, 12.1, col.stone); m.ink.line(at(f, -f.w / 2, 12.1, 0.01), at(f, f.w / 2, 12.1, 0.01)); }
  const rise = (d: number) => 11.6 + 0.9 * Math.sin((d / 4.6) * Math.PI * 0.62);
  for (let k = 0; k < 6; k++) { const [d0, d1] = [(k * 4.6) / 6, ((k + 1) * 4.6) / 6], q = [at(mouth, -4.6, rise(d0), d0), at(mouth, -4.6, rise(d1), d1), at(mouth, 4.6, rise(d1), d1), at(mouth, 4.6, rise(d0), d0)]; m.clear.tri(q[0], q[1], q[2], col.white); m.clear.tri(q[0], q[2], q[3], col.white); m.ink.line(q[1], q[2]); }
  for (const s of [-4.6, -1.55, 1.55, 4.6]) { for (let k = 0; k < 6; k++) beam(m.card, at(mouth, s, rise((k * 4.6) / 6), (k * 4.6) / 6), at(mouth, s, rise(((k + 1) * 4.6) / 6), ((k + 1) * 4.6) / 6), 0.05, col.steel); beam(m.card, at(mouth, s, HALL - 0.3, 3.4), at(mouth, s, rise(3.4), 3.4), 0.06, col.steel); }

  // Between the hotel, the north concourse and New Station Street: shops with a canopy.
  const east: Pt[] = [[-429.8, -217], p(U1, V0), [-394.8, -250.4], [-399.1, -244.4], [-401.5, -214.7], [-416, -213.9], [-416.1, -218.2]];
  m.card.cap([east], LOW - 0.35, col.roof);
  each(east, (f, i) => {
    if (i === 0) return;
    const z = i === 1 ? SOUTH : base(f) - 1;
    front(f, z, LOW, i === 1 ? col.cream : col.brick);
    if (i === 1) { shop(f, -f.w / 2 + 0.3, f.w / 2 - 0.3, SOUTH, 3.2, 1); return; }
    block(m.card, f, oblong(-f.w / 2, LOW - 0.06, f.w / 2, LOW + 0.06), -0.3, 0.08, col.stone, true); face(m.card, f, oblong(-f.w / 2, LOW - 0.35, f.w / 2, LOW - 0.06), [], -0.3, col.brick, true); block(m.card, f, oblong(-f.w / 2, LOW - 1, f.w / 2, LOW - 0.6), 0, 0.05, col.stone);
    m.ink.line(at(f, -f.w / 2, LOW + 0.06, 0.085), at(f, f.w / 2, LOW + 0.06, 0.085));
    if (i !== 3) return;
    for (let k = 0, n = 6; k < n; k++) { const s = -f.w / 2 + ((k + 0.5) * f.w) / n, g = 8.25 + (s < 0 ? 0.55 * (-s / (f.w / 2)) : 0); shop(f, s - 2, s + 2, g - 0.4, 3.3, k); }
    block(m.card, f, oblong(-f.w / 2 + 0.2, 12.1, f.w / 2 - 0.2, 12.4), 0, 2.4, col.dark);
    outline(m.ink, f, oblong(-f.w / 2 + 0.2, 12.1, f.w / 2 - 0.2, 12.4), 2.41);
  });
  solids.push(east);
}

// --- The south concourse ----------------------------------------------------------------

/** Its outline, from the front on New Station Street round by the hall, the shops, the ticket gates and the shops under the tower. */
const ROOM: Pt[] = [[-376.5, -275.8], [-394.8, -250.4], p(U1, V0), p(U1, V1), [-433.1, -277], [-439.2, -281.6], [-436.1, -295], [-433.1, -298.7], [-424.2, -309.9], [-405.5, -296.7]];
/** The raised roof of clear cushions: two corners at the front, two at the back. */
const CLEAR: Pt[] = [[-395.2, -255.4], [-379.6, -277.4], [-400.2, -291.4], [-416, -270.9]], CREST = 17.9, VALLEY = 14.9;

function south(floors: Floor[], solids: Pt[][], roman: Font) {
  m.card.cap([ROOM], SOUTH - 0.004, col.floor);
  floors.push({ poly: [ROOM], z: SOUTH });
  m.card.cap([ROOM, [...CLEAR].reverse()], SOFFIT, col.panel, true);
  // The roof, with the shops round the room: everything but the hall and the wings.
  const roof: Pt[] = [[-399.1, -244.4], [-376.2, -276.2], [-405.5, -296.7], [-396.5, -309.6], [-421.8, -314.6], [-424.2, -309.9], [-433.1, -298.7], [-436.1, -295], [-439.2, -281.6], [-433.1, -277], p(U1, V1), p(U1, V0), [-394.8, -250.4]];
  m.card.cap([roof, CLEAR], LOW, col.roof);
  for (const [i, j] of [[2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]) { // towards the trains
    const f = wall(roof[j], roof[i], 0), g = wall(roof[i], roof[j], 0), gates = i >= 5;
    for (const h of [f, g]) front(h, gates ? SOFFIT - 0.9 : SOUTH - 0.85, LOW, col.panel);
    m.ink.line(at(g, -g.w / 2, LOW, 0.01), at(g, g.w / 2, LOW, 0.01));
    if (gates) barriers(f);
  }
  solids.push([[-424.2, -309.9], [-421.8, -314.6], [-396.5, -309.6], [-405.5, -296.7]]);
  // Shopfronts round the room, seen from inside. A room's walls run the other way round.
  for (const [i, shops] of [[3, 3], [8, 4], [9, 6]] as const) {
    const f = wall(ROOM[(i + 1) % ROOM.length], ROOM[i], 0), g = { ...f, t: [-f.t[0], -f.t[1]] as Pt, n: [-f.n[0], -f.n[1]] as Pt }, inward = inside(f) ? f : g;
    front(inward as Wall, SOUTH, SOFFIT, col.panel);
    for (let k = 0; k < shops; k++) { const s0 = -f.w / 2 + 0.4 + ((f.w - 0.8) * k) / shops, s1 = s0 + (f.w - 0.8) / shops - 0.3; shop(inward as Wall, s0, s1, SOUTH, 3.2, k + i); }
  }
  clearRoof();
  entrance(roman);
  // The board with the trains, hung over the way to the gates.
  const a: Pt = [-421.5, -277.5], b: Pt = [-410.5, -291.5];
  for (const f of [wall(a, b, SOUTH), wall(b, a, SOUTH)]) { block(m.card, f, oblong(-f.w / 2, 2.6, f.w / 2, 3.7), 0, 0.12, col.black); for (let k = 0; k < 12; k++) for (let q = 0; q < 5; q++) m.fine.line(at(f, -f.w / 2 + 0.2 + k * 1.46, 2.75 + q * 0.18, 0.125), at(f, -f.w / 2 + 1.4 + k * 1.46, 2.75 + q * 0.18, 0.125)); outline(m.ink, f, oblong(-f.w / 2, 2.6, f.w / 2, 3.7), 0.125); }
}
/** Whether a wall faces into the room. */
const inside = (f: Wall) => { const [x, y] = at(f, 0, 0, 1); let c = false; for (let i = 0, j = ROOM.length - 1; i < ROOM.length; j = i++) if (ROOM[i][1] > y !== ROOM[j][1] > y && x < ((ROOM[j][0] - ROOM[i][0]) * (y - ROOM[i][1])) / (ROOM[j][1] - ROOM[i][1]) + ROOM[i][0]) c = !c; return c; };

/** Ticket gates across a gap: low cabinets, wide enough apart to walk between. */
function barriers(f: Wall) {
  const n = Math.max(1, Math.floor(f.w / 1.7)), g: Frame = { ...f, z: SOUTH };
  for (let k = 0; k <= n; k++) {
    const s = -f.w / 2 + 0.15 + ((f.w - 0.3) * k) / n;
    for (const h of [g, { ...g, t: [-g.t[0], -g.t[1]] as Pt, n: [-g.n[0], -g.n[1]] as Pt }]) { const e = h === g ? s : -s; block(m.card, h, oblong(e - 0.13, 0, e + 0.13, 1.05), 0, 0.8, col.gate); outline(m.ink, h, oblong(e - 0.13, 0, e + 0.13, 1.05), 0.805); }
    m.card.cap([[at(g, s - 0.13, 0, -0.8), at(g, s + 0.13, 0, -0.8), at(g, s + 0.13, 0, 0.8), at(g, s - 0.13, 0, 0.8)].map((q) => q.slice(0, 2) as Pt)], SOUTH + 1.06, col.blue);
  }
}

function clearRoof() {
  const [a, b, c, d] = CLEAR, mix = (u: number, v: number) => { const f = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], g = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]; return [f[0] + (g[0] - f[0]) * v, f[1] + (g[1] - f[1]) * v, CREST + (VALLEY - CREST) * v]; };
  const n = 8, k = 7;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const q = [mix(i / n, j / k), mix((i + 1) / n, j / k), mix((i + 1) / n, (j + 1) / k), mix(i / n, (j + 1) / k)], mid = mix((i + 0.5) / n, (j + 0.5) / k), up = [mid[0], mid[1], mid[2] + 0.35];
    for (let e = 0; e < 4; e++) { m.clear.tri(q[e], q[(e + 1) % 4], up, col.white); m.fine.line(q[e], up); }
    beam(m.card, q[0], q[2], 0.06, col.steel); beam(m.card, q[1], q[3], 0.06, col.steel);
  }
  // The upright sides, outside and in, from the flat roof to the cushions.
  for (const [i, z0, z1] of [[0, CREST, CREST], [1, CREST, VALLEY], [2, VALLEY, VALLEY], [3, VALLEY, CREST]] as const) {
    const [q, r] = [CLEAR[i], CLEAR[(i + 1) % 4]], away = (f: Wall) => { const [x, y] = at(f, 0, 0, 1), o = mix(0.5, 0.5); return Math.hypot(x - o[0], y - o[1]) > Math.hypot(f.o[0] - o[0], f.o[1] - o[1]); };
    for (const f of [wall(q, r, 0), wall(r, q, 0)]) { const g = f.w / 2, [l, h] = Math.hypot(at(f, -g, 0)[0] - q[0], at(f, -g, 0)[1] - q[1]) < 0.1 ? [z0, z1] : [z1, z0]; face(m.card, f, [[-g, SOFFIT], [g, SOFFIT], [g, h], [-g, l]], [], away(f) ? 0.25 : 0, i ? col.panel : col.gold); if (away(f)) { block(m.card, f, [[-g - 0.25, l], [g + 0.25, h], [g + 0.25, h + 0.25], [-g - 0.25, l + 0.25]], -0.1, 0.3, col.gold, true); m.ink.line(at(f, -g, l + 0.25, 0.31), at(f, g, h + 0.25, 0.31)); m.ink.line(at(f, -g, l, 0.31), at(f, g, h, 0.31)); } }
  }
}

/** The front on New Station Street: a deep canopy with a golden edge and the name on it, over glass with wide gaps. */
function entrance(roman: Font) {
  const a: Pt = [-376.2, -276.2], b: Pt = [-394.8, -250.4], f = wall(a, b, 0), g = f.w / 2, OUT = 3.2, gaps: Hole[] = [-9.4, -3.2, 3, 9.2].map((s) => ({ s, w: 5, z0: SOUTH, z1: SOUTH + 3.1 }));
  front(f, SOUTH - 0.8, LOW, col.panel, gaps);
  const back = wall(b, a, 0);
  front(back, SOUTH, SOFFIT, col.panel, gaps.map((h) => ({ ...h, s: -h.s })), 0.25);
  for (const h of gaps) {
    sidesOf(f, oblong(h.s - h.w / 2, h.z0, h.s + h.w / 2, h.z1), -0.25, 0);
  }
  const lip = (d: number) => [at(f, -g, 0, d), at(f, g, 0, d)].map((q) => q.slice(0, 2) as Pt);
  const edge: P2[] = [[-g - 0.4, 13.1], [g + 0.4, 13.1], [g + 0.4, 15.4], [-g - 0.4, 15.4]];
  block(m.card, f, edge, 0.01, OUT, col.gold);
  const [q0, q1] = lip(0), [r0, r1] = lip(OUT);
  m.card.cap([[r0, r1, q1, q0]], 13.09, col.stone, true); m.card.cap([[r0, r1, q1, q0]], 15.41, col.roof);
  outline(m.ink, f, edge, OUT + 0.01); m.ink.line(at(f, -g - 0.4, 13.6, OUT + 0.01), at(f, g + 0.4, 13.6, OUT + 0.01));
  for (let s = -g + 1; s < g; s += 1.2) m.fine.line(at(f, s, 13.6, OUT + 0.01), at(f, s, 15.4, OUT + 0.01));
  words(m.card, f, roman, "LEEDS STATION", 1.05, 0, 14, OUT + 0.02, col.white, 1.4);
  for (const s of [-g + 0.8, -6.3, 6.1, g - 0.8]) beam(m.card, at(f, s, SOUTH, 1.6), at(f, s, 13.1, 1.6), 0.16, col.gate);
}

/** The block of offices on the roof, five storeys with long windows. */
function offices() {
  const ring: Pt[] = [[-447.6, -281.6], [-424.2, -312.8], [-415.3, -306], [-438.7, -274.9]], H = 30.6;
  m.card.cap([ring], H, col.roof); m.card.cap([ring], LOW - 0.05, col.panel, true); // one end hangs over the platforms
  each(ring, (f) => {
    const w = f.w / 2, z0 = LOW - 0.05;
    front(f, z0, H, col.office);
    m.ink.line(at(f, -w, H, 0.01), at(f, w, H, 0.01)); m.ink.line(at(f, -w, LOW, 0.01), at(f, -w, H, 0.01));
    for (let k = 0; k < 5; k++) { const z = LOW + 0.9 + k * 3.15, r = oblong(-w + 0.4, z, w - 0.4, z + 1.7); face(m.card, f, r, [], 0.012, col.pane); outline(m.ink, f, r, 0.02); for (let s = -w + 2; s < w - 1; s += 1.6) m.fine.line(at(f, s, z, 0.02), at(f, s, z + 1.7, 0.02)); }
  });
  const head: Pt[] = [[-424.6, -310.6], [-417.6, -305.2], [-420.5, -301.4], [-427.4, -306.7]];
  each(head, (f) => { front(f, H, 33.2, col.office); outline(m.ink, f, oblong(-f.w / 2, H, f.w / 2, 33.2), 0.01); });
  m.card.cap([head], 33.2, col.roof);
}
