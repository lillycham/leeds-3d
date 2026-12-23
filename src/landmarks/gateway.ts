// New Station Street and the station gateway of November 2026: a square for people on foot in front of Leeds station, one storey over Bishopgate Street and Neville Street,
// with two flights of steps, a planted bank between them, and a pavilion with the lifts under a golden roof. Also Platform, the tower of 1962 (as City House) over Neville Street.
// The edges, the steps and the levels come from the map and the lidar; the lidar is older than the square, but its height did not change. The rest follows a photograph of November 2026.
// Guessed: the size of the pavilion, the beds, the wall under the street, and the cladding of the tower, which is simplified.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, ShapeUtils, Vector2, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, flight } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, oblong, outline, type P2, wall } from "./kit.ts";

type Wall = Frame & { w: number };
const col = {
  paving: new Color("#ebe2cd"), stone: new Color("#d3c5a4"), cap: new Color("#dccdae"), gold: new Color("#d3ab5e"), pane: new Color("#a9b8b2"), green: new Color("#a9b27c"), bed: new Color("#8f9a68"), concrete: new Color("#cfc7b4"), under: new Color("#8f8069"), iron: new Color("#6d6a60"), white: new Color("#f3ecdb"), red: new Color("#b2564d"),
  dark: new Color("#6b7075"), darker: new Color("#575c61"), glass: new Color("#93a3a6"), fin: new Color("#b59d6a"), roof: new Color("#c9c4b6"), hub: new Color("#8d9aa3"), brick: new Color("#b98774"), ring: new Color("#a06f5f"),
};
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
const finish = (at: Pt, reach: number) => {
  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(at[0], 12, -at[1]);
  body.castShadow = body.receiveShadow = true;
  return { group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < reach; } };
};

/** The middle of the street with its height, from the hotel round to Boar Lane. */
const RUN: [number, number, number][] = [[-392.5, -180, 8.2], [-390.5, -216, 8.2], [-384, -230, 8.7], [-376, -247.6, 9.25], [-367, -262.8, 9.5], [-355, -267.5, 10.05], [-313, -269.5, 9.95], [-268, -271.5, 9.15], [-258, -264, 8.6], [-250.6, -254, 7.9], [-246.8, -236, 7.3], [-245, -212, 6.9]];
const level = (x: number, y: number) => {
  let best = Infinity, z = 0;
  for (let i = 1; i < RUN.length; i++) { const [a, b] = [RUN[i - 1], RUN[i]], [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); if (d < best) { best = d; z = a[2] + (b[2] - a[2]) * t; } }
  return z;
};
/** The wide steps by the pavilion, and the narrow ones to the north. Both from the map: the foot, the head, the width. */
const STEPS: { a: Pt; b: Pt; w: number }[] = [{ a: [-362.7, -221.9], b: [-376.2, -228.5], w: 7 }, { a: [-376.1, -212.9], b: [-384, -220.3], w: 5 }];
/** The edge of the street, anticlockwise: first against the station, then the open side from the lane to the hotel. */
const STATION: Pt[] = [[-399.9, -180.4], [-401.5, -214.7], [-399.1, -244.4], [-376.2, -276.2], [-353.7, -277.3], [-339.4, -277.9], [-326, -278.6], [-255.2, -277.6]];
const OPEN: Pt[] = [[-252.4, -270.2], [-246.4, -258], [-242.6, -236], [-241.8, -212], [-248.4, -212], [-249, -223.2], [-250.9, -236.2], [-253.7, -247.4], [-258, -258.6], [-264, -265.4], [-283, -266.4], [-297.5, -264.5], [-317.8, -262.2], [-337, -260.1], [-355.6, -257.8], [-355.3, -255.8], [-353.4, -250.7], [-359.1, -249], [-354.9, -245], [-354, -240.6], [-357.2, -232.4],
  [-360.9, -224.9], [-368, -228.3], [-374.7, -231.6], [-377.7, -225.4], [-382.3, -222.1], [-385.7, -218.5], [-381.4, -212.5], [-381, -207.6], [-383.7, -180.4]];
/** The way out of the tunnel of Swinegate, between these two. */
const LANE = [OPEN[9], OPEN[10]];

export function gateway(city: City, height: Height): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const floors: Floor[] = [], solids: Pt[][] = [], rails: Cut[] = [];
  // The map draws a bus shelter where the lidar still has an older building.
  city.buildings = city.buildings.filter((b) => b.id !== 1578374629);
  // The surface: triangles between the edges and the middle line, and the same triangles to walk on.
  const ring = [...STATION, ...OPEN], tris: number[][][] = [], pts = ring.map(([x, y]) => [x, y, level(x, y)]);
  for (const t of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) split(t.map((k) => pts[k]), 0);
  function split(t: number[][], depth: number) { // finer where the street bends
    const e = [0, 1, 2].map((k) => Math.hypot(t[k][0] - t[(k + 1) % 3][0], t[k][1] - t[(k + 1) % 3][1])), k = e.indexOf(Math.max(...e));
    if (e[k] < 9 || depth > 9) { tris.push(t); return; }
    const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, rim = ring.some((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return Math.abs((x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0])) / l < 0.01 && (x - p[0]) * (x - q[0]) + (y - p[1]) * (y - q[1]) < 0; });
    const d = [x, y, rim ? (a[2] + b[2]) / 2 : level(x, y)];
    split([a, d, c], depth + 1); split([d, b, c], depth + 1);
  }
  for (const [a, b, c] of tris) { const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; m.card.tri(a, up ? b : c, up ? c : b, col.paving); }
  const surface = (x: number, y: number) => { for (const [a, b, c] of tris) { const w = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / w, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / w; if (u > -1e-3 && v > -1e-3 && u + v < 1.001) return u * a[2] + v * b[2] + (1 - u - v) * c[2]; } return level(x, y); };
  // Over the two roads there is another way below, so the floor there stands apart.
  const NEV: Pt[] = [[-352.2, -258.2], [-353.7, -277.3], [-339.4, -277.9], [-337.6, -260]], SWI: Pt[] = [LANE[1], [-265.8, -277.8], [-252.8, -277.6], [-252.4, -270.2], LANE[0]];
  /** The part of a shape on the left of a line, and the part on the right. */
  const halves = (r: Pt[], a: Pt, b: Pt): [Pt[], Pt[]] => { const side = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out: [Pt[], Pt[]] = [[], []]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], s = side(p), t = side(q); if (s >= 0) out[0].push(p); if (s <= 0) out[1].push(p); if (s * t < 0) { const c: Pt = [p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]; out[0].push(c); out[1].push(c); } }); return out; };
  const size = (r: Pt[]) => r.reduce((v, p, i) => { const q = r[(i + 1) % r.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, roads = [NEV, SWI].map((r) => (size(r) > 0 ? r : [...r].reverse()));
  for (const t of tris) {
    let main = [t.map((p) => [p[0], p[1]] as Pt)];
    for (const road of roads) main = main.flatMap((poly) => {
      const off: Pt[][] = []; let rest = poly;
      road.forEach((a, i) => { if (rest.length < 3) return; const [l, r] = halves(rest, a, road[(i + 1) % road.length]); if (r.length > 2 && Math.abs(size(r)) > 1e-4) off.push(r); rest = l; });
      if (rest.length > 2 && Math.abs(size(rest)) > 1e-4) floors.push({ poly: [rest], z: surface, apart: true });
      return off;
    });
    for (const poly of main) floors.push({ poly: [poly], z: surface }, { poly: [poly], z: surface, apart: true });
  }

  // The wall along the open side, in stone, with a balustrade. Steps and roads leave gaps.
  OPEN.forEach((a, i) => {
    const b = OPEN[i + 1];
    if (!b) return;
    const f = wall(a, b, 0), w = f.w / 2, [za, zb] = [level(...a), level(...b)], g = Math.min(height(...a), height(...b)) - 1.2, steps = STEPS.some((s) => Math.hypot(s.b[0] - f.o[0], s.b[1] - f.o[1]) < 0.4), road = a === LANE[0], top: P2[] = [[w, zb], [-w, za]];
    if (road || (a[0] === -337 && b[0] === -355.6)) { // over a road: a girder
      const [l, r] = road ? [-w, w] : [along(f, NEV[3]), along(f, NEV[0])], z = (s: number) => za + ((zb - za) * (s + w)) / f.w;
      if (!road) for (const [s0, s1] of [[-w, l], [r, w]]) if (s1 - s0 > 0.05) face(m.card, f, [[s0, g], [s1, g], [s1, z(s1)], [s0, z(s0)]], [], 0, col.stone);
      const s: P2[] = [[l, 7.65], [r, 7.65], [r, z(r)], [l, z(l)]];
      block(m.card, f, s, -0.4, 0, col.iron, true); outline(m.ink, f, s, 0.01);
      for (let q = l + 1; q < r - 0.4; q += 1.6) block(m.card, f, [[q - 0.05, 7.75], [q + 0.05, 7.75], [q + 0.05, z(q) - 0.1], [q - 0.05, z(q) - 0.1]], 0, 0.1, col.iron);
    } else if (!steps) {
      face(m.card, f, [[-w, g], [w, g], ...top], [], 0, col.stone);
      for (let z = g + 1.2; z < Math.min(za, zb) - 0.4; z += 0.6) m.fine.line(at(f, -w, z, 0.01), at(f, w, z, 0.01));
    }
    m.ink.line(at(f, -w, za, 0), at(f, w, zb, 0));
    if (steps || i < 8) return;
    if (za - Math.max(height(...a), height(...b)) < 0.6) return;
    const slope: Frame & { w: number } = { ...f, z: (za + zb) / 2, k: (zb - za) / f.w };
    if (a[0] < -345 && a[1] > -249 && a[1] < -224) return; // the pavilion
    balustrade(m, slope, -w, w);
  });
  // Walls and a ceiling for Swinegate, up to where it comes out.
  const [out, inn] = LANE;
  for (const [a, b] of [[inn, [-265.6, -276.2]], [[-252, -272], out]] as [Pt, Pt][]) {
    const k = wall(b, a, 0), w = k.w / 2, g = Math.min(height(...a), height(...b)) - 1.2;
    face(m.card, k, oblong(-w, g, w, 8), [], 0, col.brick); face(m.card, k, oblong(-w, g, w, 8), [], -0.35, col.brick, true);
    for (let s = -w + 2; s < w - 1; s += 4) { block(m.card, k, oblong(s - 0.45, g, s + 0.45, 7.4), 0, 0.25, col.ring); outline(m.ink, k, oblong(s - 0.45, g, s + 0.45, 7.4), 0.255); }
  }
  m.card.cap([[out, inn, [-265.6, -276.2], [-252, -272]]], 7.98, col.under, true);

  // --- The steps, and the bank between them.
  for (const s of STEPS) floors.push(flight(m, rails, { ...s, z0: height(...s.a) + 0.02, z1: level(...s.b), foot: height(...s.a) - 1.5, colors: { tread: col.white, side: col.concrete } }));
  const foot = (p: Pt) => height(...p), bank: Pt[] = [[-374.3, -214.9], [-364.3, -218.8]], head: Pt[] = [[-377.7, -225.4], [-382.3, -222.1]];
  for (let k = 0; k < 4; k++) { // four planted terraces
    const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [l0, l1] = [mix(bank[0], head[1], k / 4), mix(bank[0], head[1], (k + 1) / 4)], [r0, r1] = [mix(bank[1], head[0], k / 4), mix(bank[1], head[0], (k + 1) / 4)], z0 = Math.min(foot(bank[0]), foot(bank[1])), z = z0 + ((8.2 - z0) * (k + 1)) / 4;
    m.card.cap([[l0, r0, r1, l1]], z - 0.06, k % 2 ? col.green : col.bed);
    const f = wall(l0, r0, 0); block(m.card, f, oblong(-f.w / 2, z0 - 1.5, f.w / 2, z), -0.35, 0, col.concrete, true); m.ink.line(at(f, -f.w / 2, z, 0), at(f, f.w / 2, z, 0));
  }
  solids.push([bank[0], bank[1], head[0], head[1]]);

  pavilion(solids, height, level);

  // Beds of plants in the square, and the shelter over the cycle ramp.
  for (const [x, y, a, r, s] of [[-390.6, -231.5, 1.2, 3.6, 1.7], [-387.6, -205, 1.5, 4.4, 1.6], [-374.6, -259.4, 0.95, 3.2, 1.3]]) {
    const pts = Array.from({ length: 18 }, (_, k): Pt => { const t = (k / 18) * 2 * Math.PI, [p, q] = [r * Math.cos(t), s * Math.sin(t)]; return [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]; }), z = level(x, y);
    pts.forEach((p, i) => { const f = wall(p, pts[(i + 1) % 18], 0), w = f.w / 2; face(m.card, f, oblong(-w, z - 0.6, w, z + 0.55), [], 0, col.concrete); m.ink.line(at(f, -w, z + 0.55, 0), at(f, w, z + 0.55, 0)); });
    m.card.cap([pts], z + 0.55, col.green); solids.push(pts);
    for (let k = 0; k < 9; k++) { const t = k * 2.4, d = 0.75 * Math.sqrt((k + 0.5) / 9), c: Pt = [x + d * (r * Math.cos(t) * Math.cos(a) - s * Math.sin(t) * Math.sin(a)), y + d * (r * Math.cos(t) * Math.sin(a) + s * Math.sin(t) * Math.cos(a))]; tuft(c, z + 0.55, 0.5 + (k % 3) * 0.12); }
  }
  const hub: Pt[] = [[-369.1, -208.3], [-371.7, -209.2], [-376.4, -195.3], [-373.7, -194.4]].reverse() as Pt[], hz = Math.min(...hub.map(foot));
  hub.forEach((a, i) => { const f = wall(a, hub[(i + 1) % 4], 0), w = f.w / 2; face(m.card, f, oblong(-w, hz - 1, w, hz + 3), [], 0, col.hub); if (w > 3) { face(m.card, f, oblong(-w + 0.5, hz + 0.7, w - 0.5, hz + 2.4), [], 0.012, col.pane); for (let s = -w + 2; s < w - 1; s += 1.8) m.ink.line(at(f, s, hz + 0.7, 0.02), at(f, s, hz + 2.4, 0.02)); } block(m.card, f, oblong(-w - 0.3, hz + 3, w + 0.3, hz + 3.3), -0.4, 0.3, col.hub, true); m.ink.line(at(f, -w, hz + 3.3, 0.31), at(f, w, hz + 3.3, 0.31)); });
  m.card.cap([hub], hz + 3.2, col.green); solids.push(hub);
  return { ...finish([-372, -230], 75), solids: solids.map((r) => [r]), floors, rails, rooms: [{ name: "New Station Street", poly: ring, above: 7.4 }] };
}
const along = (f: Wall, [x, y]: Pt) => (x - f.o[0]) * f.t[0] + (y - f.o[1]) * f.t[1];
/** A small plant: a cone of card. */
function tuft([x, y]: Pt, z: number, r: number) { for (let k = 0; k < 6; k++) { const q = (i: number) => [x + r * Math.cos((i * Math.PI) / 3), y + r * Math.sin((i * Math.PI) / 3), z]; m.card.tri(q(k), q(k + 1), [x, y, z + r * 1.3], k % 2 ? col.bed : col.green); } }

/** The lifts: a pavilion on both levels under a planted roof with a golden edge, and a taller box in the middle. */
function pavilion(solids: Pt[][], height: Height, z: (x: number, y: number) => number) {
  const c: Pt = [-364.2, -231], t: Pt = [-0.898, -0.439], n: Pt = [t[1], -t[0]], p = (s: number, d: number): Pt => [c[0] + t[0] * s + n[0] * d, c[1] + t[1] * s + n[1] * d];
  const box = (s0: number, d0: number, s1: number, d1: number) => { const r = [p(s0, d0), p(s1, d0), p(s1, d1), p(s0, d1)], a = r.reduce((v, q, i) => { const o = r[(i + 1) % 4]; return v + q[0] * o[1] - o[0] * q[1]; }, 0); return a > 0 ? r : r.reverse(); };
  const low = Math.min(...box(-4.4, -3, 4.4, 3).map((q) => height(...q))) - 1.2, up = z(...p(4, 0)), roof = up + 3.5, body = box(-4, -2.7, 4, 2.7), lid = box(-5.6, -4, 5.6, 4), tower = box(-1.9, -1.7, 1.9, 1.7);
  const ring = (r: Pt[], fn: (f: Wall) => void) => r.forEach((a, i) => fn(wall(a, r[(i + 1) % 4], 0)));
  ring(body, (f) => {
    const w = f.w / 2;
    face(m.card, f, oblong(-w, low, w, roof), [], 0, col.white);
    for (const [z0, z1] of [[low + 1.6, up - 1.6], [up + 0.25, roof - 0.35]]) { face(m.card, f, oblong(-w + 0.4, z0, w - 0.4, z1), [], 0.012, col.pane); outline(m.ink, f, oblong(-w + 0.4, z0, w - 0.4, z1), 0.02); for (let s = -w + 1.7; s < w - 0.6; s += 1.3) m.ink.line(at(f, s, z0, 0.02), at(f, s, z1, 0.02)); }
    for (const s of [-w + 0.2, w - 0.2]) block(m.card, f, oblong(s - 0.2, low, s + 0.2, roof), 0, 0.12, col.gold);
    block(m.card, f, oblong(-w, up - 1.4, w, up - 1), 0, 0.12, col.gold);
  });
  m.card.cap([lid], roof, col.gold, true); m.card.cap([lid], roof + 0.42, col.green);
  ring(lid, (f) => { const r = oblong(-f.w / 2, roof, f.w / 2, roof + 0.5); face(m.card, f, r, [], 0, col.gold); outline(m.ink, f, r, 0.01); face(m.card, f, oblong(-f.w / 2, roof + 0.42, f.w / 2, roof + 0.5), [], -0.02, col.gold, true); });
  ring(tower, (f) => {
    const w = f.w / 2, z0 = roof + 0.42, z1 = roof + 4;
    face(m.card, f, oblong(-w, z0, w, z1), [], 0, col.gold); face(m.card, f, oblong(-w + 0.3, z0 + 0.2, w - 0.3, z1 - 1.4), [], 0.012, col.pane); outline(m.ink, f, oblong(-w, z0, w, z1), 0.02); outline(m.ink, f, oblong(-w + 0.3, z0 + 0.2, w - 0.3, z1 - 1.4), 0.02);
    // The double arrow of the railways, as two plain bars and a stroke.
    for (const y of [z1 - 0.52, z1 - 0.86]) face(m.card, f, oblong(-0.62, y - 0.07, 0.62, y + 0.07), [], 0.03, col.red);
    face(m.card, f, [[-0.3, z1 - 0.79], [-0.12, z1 - 0.79], [0.3, z1 - 0.59], [0.12, z1 - 0.59]], [], 0.03, col.red);
  });
  m.card.cap([tower], roof + 4, col.pane);
  solids.push(body);
}

// --- Platform ---------------------------------------------------------------------------

/** The tower over Neville Street and the shops: dark glass between upright fins, over a lighter base. It stands on the deck, so the road goes on under it. */
export function platformTower(_b: Building, _height: Height): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const ring: Pt[] = [[-326, -279.2], [-330.6, -279.2], [-330.6, -291.6], [-372, -290.9], [-396.5, -309.4], [-405.4, -297], [-376.1, -276.6], [-350.5, -277.9]], r = [...ring].reverse(), ccw = r.reduce((v, q, i) => { const o = r[(i + 1) % r.length]; return v + q[0] * o[1] - o[0] * q[1]; }, 0) > 0 ? r : ring, FOOT = 8.25, BASE = 14.4, TOP = 56.3;
  m.card.cap([ccw], TOP - 0.6, col.roof); m.card.cap([ccw], FOOT, col.under, true);
  ccw.forEach((a, i) => {
    const f = wall(a, ccw[(i + 1) % ccw.length], 0), w = f.w / 2, floors = 12, H = (TOP - 1.6 - BASE) / floors;
    face(m.card, f, oblong(-w, FOOT, w, BASE), [], 0, col.darker); face(m.card, f, oblong(-w, BASE, w, TOP), [], 0, col.dark); face(m.card, f, oblong(-w, TOP - 0.6, w, TOP), [], -0.3, col.dark, true); m.card.cap([[at(f, -w, 0, -0.3), at(f, w, 0, -0.3), at(f, w, 0, 0), at(f, -w, 0, 0)].map((q) => q.slice(0, 2) as Pt)], TOP, col.dark);
    m.ink.line(at(f, -w, BASE, 0.01), at(f, w, BASE, 0.01)); m.ink.line(at(f, -w, TOP, 0.01), at(f, w, TOP, 0.01)); m.ink.line(at(f, -w, BASE, 0), at(f, -w, TOP, 0));
    if (f.w > 8) for (let s = -w + 1.5; s < w - 2; s += 4) { const q = oblong(s, 10.4, s + 3.4, 13.5); face(m.card, f, q, [], 0.012, col.glass); outline(m.ink, f, q, 0.02); }
    const n = Math.max(2, Math.round(f.w / 1.55));
    for (let k = 0; k < floors; k++) { const z = BASE + 0.5 + k * H, q = oblong(-w + 0.25, z, w - 0.25, z + H * 0.66); face(m.card, f, q, [], 0.012, col.glass); m.ink.line(at(f, -w + 0.25, z, 0.02), at(f, w - 0.25, z, 0.02)); m.ink.line(at(f, -w + 0.25, z + H * 0.66, 0.02), at(f, w - 0.25, z + H * 0.66, 0.02)); }
    for (let k = 1; k < n; k++) { const s = -w + (k * f.w) / n, long = (k * 7 + i * 3) % 5; for (let q = 0; q < 4; q++) if ((k + q * 2 + long) % 3) block(m.card, f, oblong(s - 0.09, BASE + 0.4 + q * 3 * H, s + 0.09, BASE + 0.3 + (q + 1) * 3 * H), 0, 0.28, (k + q) % 4 ? col.darker : col.fin); }
  });
  // The plant on the roof, from the lidar.
  const plant = [[-381, -291.5], [-388, -301.5], [-392.5, -298.4], [-384.5, -287.4]].reverse() as Pt[];
  plant.forEach((a, i) => { const f = wall(a, plant[(i + 1) % 4], 0); face(m.card, f, oblong(-f.w / 2, TOP - 0.6, f.w / 2, 58.8), [], 0, col.darker); outline(m.ink, f, oblong(-f.w / 2, TOP - 0.6, f.w / 2, 58.8), 0.01); });
  m.card.cap([plant], 58.8, col.roof);
  // Solid at the level of the deck, on each side of the road.
  return { ...finish([-365, -285], 90), solids: [[[[-330.6, -291.6], [-326, -279.2], [-338.6, -278.5], [-339.8, -291.4]]], [[[-355, -291.1], [-354.3, -277.8], [-376.1, -276.6], [-405.4, -297], [-396.5, -309.4], [-372, -290.9]]]], floors: [] };
}
