// The south entrance of Leeds station, 2016: a hood of golden shingles over the river Aire. Concept by Bauman Lyons, architects AHR, engineers Mott MacDonald.
// The plan of the deck comes from the map; the height and the curve of the hood come from the lidar, which cuts it at 12.5 m wide, as published.
// Photographs show the arched glass front with a gold band across it, the gold panels inside, and two square piers in the water.
// Guessed: the glazing bars, the way that the stair turns (the map has 70 steps in two flights), and the lift.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { balustrade, flight, bar as beam } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, oblong, outline, type P2, wall } from "./kit.ts";
import { BRIDGE } from "./platforms.ts";
import { WALKWAY } from "./vaults.ts";
import { RIVER } from "./under.ts";

const col = {
  gold: new Color("#d3ab5e"), rim: new Color("#e0bf7c"), panel: new Color("#d9b878"), pane: new Color("#a9bab6"), bar: new Color("#6d6a60"), steel: new Color("#8d8f8c"), floor: new Color("#cbc5b6"), slab: new Color("#bdb6a6"), concrete: new Color("#cfc7b4"), rail: new Color("#b4b3ab"), shaft: new Color("#c3d2cc"),
};
/** The point under the front of the hood, and the way it runs back over the railway. */
const TIP: Pt = [-465.2, -421], V: Pt = [-0.15, 0.9887], E: Pt = [0.9887, 0.15];
const p = (v: number, e: number): Pt => [TIP[0] + V[0] * v + E[0] * e, TIP[1] + V[1] * v + E[1] * e];
const DECK = WALKWAY, HALL = BRIDGE, BACK = 39.4;
/** From the front: how far back, half the width, the top. All from the lidar but the first two. */
const RINGS: [v: number, half: number, top: number][] = [[0, 5.5, 17.4], [0.7, 5.8, 18.9], [1.8, 6, 20.2], [3.6, 6.2, 21.5], [6.5, 6.25, 22.7], [10.5, 6.25, 23.6], [15, 6.25, 24.2], [19, 6.25, 24.5], [26, 6.25, 24.7], [33, 6.25, 24.8], [BACK, 6.25, 24.8]];
const RISE = 5.4, N = 14;
/** Points over the hood at one ring, from the east side to the west: flatter than a circle at the top. */
const over = (half: number, top: number, inset = 0): P2[] => Array.from({ length: N + 1 }, (_, i) => { const a = (Math.PI * i) / N, c = Math.cos(a), s = Math.sin(a); return [(half - inset) * Math.sign(c) * Math.abs(c) ** 0.8, top - RISE + (RISE - inset) * s ** 0.8]; });

let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

export function southEntrance(city: City, height: Height): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const floors: Floor[] = [], rails: Cut[] = [], [ra, rb] = RIVER.south, brick = wall(ra, rb, 0), meets = (e: number) => { const q = p(0, e); return ((brick.o[0] - q[0]) * brick.n[0] + (brick.o[1] - q[1]) * brick.n[1]) / (V[0] * brick.n[0] + V[1] * brick.n[1]); }; // where it touches the arches

  // --- The hood. South of the arches it stands on the deck; behind them it hangs over the railway.
  const g = (v: number, e: number, z: number) => [...p(v, e), z];
  for (const [inset, c] of [[0, col.gold], [0.35, col.panel]] as const) for (let i = 1; i < RINGS.length; i++) {
    const [v0, h0, t0] = RINGS[i - 1], [v1, h1, t1] = RINGS[i], a = over(h0, t0, inset), b = over(h1, t1, inset);
    for (let k = 1; k <= N; k++) {
      const q = [g(v0, ...a[k - 1]), g(v1, ...b[k - 1]), g(v1, ...b[k]), g(v0, ...a[k])];
      if (inset) { m.card.tri(q[0], q[2], q[1], c); m.card.tri(q[0], q[3], q[2], c); }
      else {
        m.card.tri(q[0], q[1], q[2], c); m.card.tri(q[0], q[2], q[3], c);
        // Courses of shingles.
        const n = Math.max(1, Math.round((v1 - v0) / 1.4));
        for (let j = 1; j <= n; j++) { const mix = (r: number[], s: number[]) => r.map((x, d) => x + ((s[d] - x) * j) / n + (d === 2 ? 0.012 : 0)); m.fine.line(mix(q[0], q[1]), mix(q[3], q[2])); }
      }
    }
  }
  // The upright sides under it, with a door on each by the water and one to the stairs of platform 16.
  const sides = (sg: number, inset: number, c: Color) => {
    for (let i = 1; i < RINGS.length; i++) {
      const [v0, h0, t0] = RINGS[i - 1], [v1, h1, t1] = RINGS[i], line = meets(sg * 6.25);
      const parts: [number, number, number][] = v1 <= line ? [[v0, v1, DECK]] : v0 >= line ? [[v0, v1, HALL - 0.9]] : [[v0, line, DECK], [line, v1, HALL - 0.9]];
      for (const [u0, u1, foot] of parts) {
        const mix = (x: number, y: number, u: number) => x + ((y - x) * (u - v0)) / (v1 - v0), q = [u0, u1].map((u) => p(u, sg * (mix(h0, h1, u) - inset))), out = (sg > 0) === !inset, f = out ? wall(q[0], q[1], 0) : wall(q[1], q[0], 0), w = f.w / 2, z = [mix(t0, t1, u0) - RISE, mix(t0, t1, u1) - RISE], [l, r] = out ? z : [z[1], z[0]];
        const door = u0 >= 10.4 && u1 < 15.1 ? [-1.5, 1.5, DECK, DECK + 2.7] : sg > 0 && u0 > 19 && u1 < 26.1 ? [-1.5, 1.5].map((e) => (out ? 1 : -1) * (24.3 - (u0 + u1) / 2) + e).concat(HALL, HALL + 2.6) : undefined;
        const hole = door && oblong(door[0], door[2] + 0.002, door[1], door[3]);
        face(m.card, f, [[-w, foot], [w, foot], [w, r], [-w, l]], hole ? [hole] : [], 0, c);
        if (hole) { outline(m.ink, f, hole, 0.01); if (!inset) hole.forEach((a, n) => { const b = hole[(n + 1) % 4], q4 = [at(f, ...a, 0), at(f, ...b, 0), at(f, ...b, -0.36), at(f, ...a, -0.36)]; m.card.tri(q4[0], q4[1], q4[2], col.rim); m.card.tri(q4[0], q4[2], q4[3], col.rim); }); }
        if (!inset) for (let y = foot + 1.1; y < Math.min(l, r); y += 1.1) for (const [s0, s1] of hole && y < door[3] && y > door[2] ? [[-w, door[0]], [door[1], w]] : [[-w, w]]) m.fine.line(at(f, s0, y, 0.012), at(f, s1, y, 0.012));
      }
    }
  };
  for (const sg of [-1, 1]) { sides(sg, 0, col.gold); sides(sg, 0.35, col.panel); }

  // --- The front: a rim of gold round an arch of glass.
  const front: Frame = { o: p(0, 0), t: E, n: [-V[0], -V[1]], z: 0 }, [, h, t] = RINGS[0], outer: P2[] = [[-h, DECK], [h, DECK], ...over(h, t)], inner: P2[] = [[-h + 0.55, DECK + 0.02], [h - 0.55, DECK + 0.02], ...over(h, t, 0.55)];
  face(m.card, front, outer, [inner], 0, col.rim);
  outline(m.ink, front, outer, 0.01); outline(m.ink, front, inner, 0.01);
  for (let i = 1; i < inner.length; i++) { const [a, b] = [inner[i], inner[(i + 1) % inner.length]]; m.card.tri(at(front, ...a, 0), at(front, ...b, 0), at(front, ...b, -0.9), col.rim); m.card.tri(at(front, ...a, 0), at(front, ...b, -0.9), at(front, ...a, -0.9), col.rim); }
  block(m.card, front, inner, -0.95, -0.9, col.pane, true);
  const lining: P2[] = [[-5.75, DECK], [5.75, DECK], ...over(5.75, 18.95)];
  face(m.card, front, lining, [inner], -0.97, col.panel, true);
  const roof = (s: number) => { const l = inner.slice(2); for (let k = 1; k < l.length; k++) if ((l[k - 1][0] - s) * (l[k][0] - s) <= 0 && l[k][0] !== l[k - 1][0]) return l[k - 1][1] + ((l[k][1] - l[k - 1][1]) * (s - l[k - 1][0])) / (l[k][0] - l[k - 1][0]); return DECK; };
  const wideAt = (z: number) => { let s = 0; while (s < h - 0.56 && roof(s) > z) s += 0.05; return s; };
  for (let s = -4; s <= 4.01; s += 1.6) for (const d of [-0.86, -1.03]) block(m.card, front, oblong(s - 0.05, DECK, s + 0.05, roof(s)), d - 0.03, d + 0.03, col.bar, true);
  for (let z = DECK + 1.9; z < t - 1.2; z += 1.75) { const w = Math.min(h - 0.55, wideAt(z)); block(m.card, front, oblong(-w, z - 0.04, w, z + 0.04), -0.9, -0.84, col.bar); m.ink.line(at(front, -w, z, -0.83), at(front, w, z, -0.83)); }
  for (const [d0, d1] of [[-0.9, -0.7], [-1.15, -0.95]]) block(m.card, front, oblong(-h + 0.56, 9, h - 0.56, 10.1), d0, d1, col.rim, true);
  for (const z of [9, 10.1]) m.ink.line(at(front, -h + 0.56, z, -0.69), at(front, h - 0.56, z, -0.69));

  // Between the top of the arches and the hall over the railway it is closed.
  for (const f of [brick, wall(rb, ra, 0)]) { const out = f !== brick, s = [-6.3, 6.3].map((e) => { const q = p(meets(e), e); return (q[0] - f.o[0]) * f.t[0] + (q[1] - f.o[1]) * f.t[1]; }).sort((a, b) => a - b); face(m.card, f, oblong(s[0], 8.4, s[1], HALL - 0.88), [], out ? 0.02 : 0.5, out ? col.gold : col.panel); }

  // --- Inside: arches of steel, the hall over the railway, the stair and the lift.
  for (const v of [4, 8, 12, 16, 22, 26, 30.5, 35]) {
    const i = RINGS.findIndex((r) => r[0] >= v), [v0, , t0] = RINGS[i - 1], [v1, , t1] = RINGS[i], z = t0 + ((t1 - t0) * (v - v0)) / (v1 - v0), a = over(6.2, z, 0.55), foot = v < 18 ? DECK : HALL;
    for (let k = 1; k <= N; k++) beam(m.card, g(v, ...a[k - 1]), g(v, ...a[k]), 0.11, col.steel);
    for (const s of [a[0], a[N]]) beam(m.card, g(v, s[0], foot), g(v, ...s), 0.11, col.steel);
  }
  const hall = [p(17.6, 5.9), p(BACK, 5.9), p(BACK, -5.9), p(17.6, -5.9)];
  m.card.cap([hall], HALL - 0.015, col.floor); // just under the end of the footbridge
  const under = [p(17.6, 6.25), p(BACK, 6.25), p(BACK, -6.25), p(17.6, -6.25)];
  m.card.cap([under], HALL - 0.9, col.slab, true);
  floors.push({ poly: [[p(17.6, 5.9), p(BACK + 0.2, 5.9), p(BACK + 0.2, -5.9), p(17.6, -5.9)]], z: HALL, apart: true });
  const lip = wall(p(17.6, -5.9), p(17.6, 5.9), HALL);
  face(m.card, lip, oblong(-5.9, -0.9, 5.9, 0), [], 0, col.slab); m.ink.line(at(lip, -5.9, 0, 0), at(lip, 5.9, 0, 0));
  // Up the east side to a landing by the glass, then back.
  const HALFWAY = DECK + (HALL - DECK) / 2;
  floors.push(flight(m, rails, { a: p(17.4, 3.3), b: p(6, 3.3), w: 2.4, z0: DECK, z1: HALFWAY }), flight(m, rails, { a: p(6, 0.5), b: p(17.6, 0.5), w: 2.4, z0: HALFWAY, z1: HALL, foot: DECK, floor: DECK }));
  const landing = [p(2.6, 4.5), p(6, 4.5), p(6, -0.7), p(2.6, -0.7)];
  m.card.cap([landing], HALFWAY, col.floor); m.card.cap([landing], DECK + 0.01, col.slab, true);
  floors.push({ poly: [landing], z: HALFWAY, apart: true });
  for (let v = 3; v < 5.8; v += 0.5) rails.push([p(v, -0.4), p(v, 4.2), DECK]); // it is closed underneath
  landing.forEach((a, i) => { const f = wall(a, landing[(i + 1) % 4], HALFWAY); face(m.card, f, oblong(-f.w / 2, DECK - HALFWAY, f.w / 2, 0), [], 0, col.slab); m.ink.line(at(f, -f.w / 2, 0, 0), at(f, f.w / 2, 0, 0)); if (i !== 1) balustrade(m, f, -f.w / 2, f.w / 2); else balustrade(m, f, -0.1, 0.1); });
  balustrade(m, lip, -5.9, -0.75); balustrade(m, lip, 1.75, 5.9);
  const shaft = [p(16.6, -2.6), p(16.6, -4.9), p(14.2, -4.9), p(14.2, -2.6)];
  shaft.forEach((a, i) => { const f = wall(a, shaft[(i + 1) % 4], 0), w = f.w / 2; face(m.card, f, oblong(-w, DECK, w, HALL + 3), [], 0, col.shaft); outline(m.ink, f, oblong(-w, DECK, w, HALL + 3), 0.01); m.ink.line(at(f, -w, HALL, 0.01), at(f, w, HALL, 0.01)); });
  m.card.cap([shaft], HALL + 3, col.slab);
  // The back of the hall, where the footbridge comes in.
  const end = (inset: number): P2[] => [[-6.25 + inset, HALL - (inset ? 0 : 0.9)], [6.25 - inset, HALL - (inset ? 0 : 0.9)], ...over(6.25, 24.8, inset)];
  for (const [f, d, inset, flip] of [[wall(p(BACK, 6), p(BACK, -6), 0), 0, 0, -1], [wall(p(BACK, -6), p(BACK, 6), 0), 0.35, 0.35, 1]] as const) {
    const e = 3.6 * flip, hole = oblong(e - 2.1, HALL + 0.002, e + 2.1, HALL + 3);
    face(m.card, f, end(inset), [hole], d, inset ? col.panel : col.gold); outline(m.ink, f, hole, d + 0.01); outline(m.ink, f, end(inset), d + 0.01);
  }

  // --- The deck over the water, on two square piers, with a way to the west bank.
  const rim: Pt[] = [[-476, -407.6], [-474.6, -412.4], [-473.4, -416.4], [-472.4, -418.6], [-470.2, -420.9], [-467.5, -422.6], [-464.8, -422.8], [-462, -421.6], [-459.7, -419.2], [-458.3, -416.4], [-457.3, -414.2]];
  const hit = (x: number): Pt => [x, ra[1] + ((rb[1] - ra[1]) * (x - ra[0])) / (rb[0] - ra[0])], deck = [...rim, hit(-455.6), hit(-477.2)];
  city.water.push([[...rim, hit(-459.5), hit(-475)]]); // the map leaves the water out under the deck
  m.card.cap([deck], DECK - 0.01, col.floor); m.card.cap([deck], DECK - 0.65, col.slab, true);
  floors.push({ poly: [deck], z: DECK });
  const bank: Pt = [-489.4, -411.8], top: Pt = [-484.4, -410.5], way = wall(top, [-476, -408.4], DECK), low = height(...bank);
  deck.forEach((a, i) => {
    const b = deck[(i + 1) % deck.length], f = wall(a, b, DECK), w = f.w / 2;
    if (i === rim.length) return; // against the arches
    face(m.card, f, oblong(-w, -0.65, w, -0.01), [], 0, col.concrete); m.ink.line(at(f, -w, -0.01, 0), at(f, w, -0.01, 0)); m.ink.line(at(f, -w, -0.65, 0), at(f, w, -0.65, 0));
    if (i !== deck.length - 1) balustrade(m, f, i ? -w : -w + 2.3, w); // open where the way from the bank comes in
  });
  const path = [-1.2, 1.2].flatMap((d) => (d < 0 ? [at(way, way.w / 2 + 1.2, 0, -d), at(way, -way.w / 2, 0, -d)] : [at(way, -way.w / 2, 0, -d), at(way, way.w / 2 + 1.2, 0, -d)])).map((q) => q.slice(0, 2) as Pt).reverse();
  m.card.cap([path], DECK, col.floor); m.card.cap([path], DECK - 0.4, col.slab, true);
  { const e = wall(at(way, way.w / 2 + 1.2, 0, -1.2).slice(0, 2) as Pt, at(way, way.w / 2 + 1.2, 0, 1.2).slice(0, 2) as Pt, DECK); for (const f of [e, wall(at(e, e.w / 2, 0).slice(0, 2) as Pt, at(e, -e.w / 2, 0).slice(0, 2) as Pt, DECK)]) face(m.card, f, oblong(-f.w / 2, -0.4, f.w / 2, 0), [], 0, col.concrete); }
  floors.push({ poly: [path], z: DECK }, flight(m, rails, { a: bank, b: top, w: 2.4, z0: low, z1: DECK, foot: -2 }));
  for (const sg of [-1, 1]) { const f = sg < 0 ? way : wall([-476, -408.4], top, DECK), o = { ...f, o: at(f, 0, 0, 1.2).slice(0, 2) as Pt }; face(m.card, o, oblong(-way.w / 2, -0.4, way.w / 2, 0), [], 0, col.concrete); balustrade(m, o, -way.w / 2, way.w / 2 - (sg < 0 ? 0.6 : 0)); }
  for (const e of [-3.6, 3.6]) for (const v of [2.6, 12]) {
    const q = [p(v - 1.7, e - 1.1), p(v - 1.7, e + 1.1), p(v + 1.7, e + 1.1), p(v + 1.7, e - 1.1)];
    q.forEach((a, i) => { const f = wall(a, q[(i + 1) % 4], 0); face(m.card, f, oblong(-f.w / 2, -3.4, f.w / 2, DECK - 0.65), [], 0, col.concrete); outline(m.ink, f, oblong(-f.w / 2, -3.4, f.w / 2, DECK - 0.65), 0.01); });
  }

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = new Vector3(...([p(15, 0)[0], 12, -p(15, 0)[1]] as [number, number, number]));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [], floors, rails, rooms: [{ name: "Leeds station", poly: deck, above: 3 }],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 80; },
  };
}
