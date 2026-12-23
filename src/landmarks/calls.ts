// The warehouses of The Calls, on the north bank of the Aire, and the old brewery museum of Brewery Wharf across the water.
// 32-34 The Calls, early 19th century: brick, six storeys to the street and seven to the river, with a tier of loading doors between small windows in each
// half, wide basement arches, and hoists over the eaves (its list entry). Calls Landing, 36-38, has its name along the parapet (Geograph 5978522).
// Fletland Mills, 42 The Calls, early and middle 19th century: three ranges side by side with gables to the river. The west one has five tiers of
// small windows and a loading door on each floor, the middle one loading doors between large windows, and the east one a wide flat arch on each floor
// (its list entry). Wright Bros milled corn here, and it has been an hotel since 1991 (Geograph 135230).
// The former museum of Tetley's Brewery is a brick drum under a cone with a ring of glass, and a curved wing of dark glass (Geograph 135720).
// Heights and roofs come from the lidar. Guessed: the windows of the two warehouses at the west end, and the size of every opening and balcony.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet, split } from "../city/mesh.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, disc, drum, face, type Frame, grow, oblong, outline, type P2, Path, run, skin, turned, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };
const col = {
  red: new Color("#b98472"), dark: new Color("#a87666"), orange: new Color("#c99378"), render: new Color("#e3d8bf"), arch: new Color("#a06f5f"), stone: new Color("#d9ccb0"), slate: new Color("#a3a29b"), pane: new Color("#8f9b99"), frame: new Color("#efe8d8"),
  blue: new Color("#6b7f96"), green: new Color("#6b7a6c"), hoist: new Color("#7b7f80"), iron: new Color("#55524e"), glass: new Color("#77868a"), metal: new Color("#b9bcb8"), lead: new Color("#c5c6bf"), pale: new Color("#f2ecdd"), black: new Color("#4a4036"),
};
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

/** A window under a flat arch of brick, with a stone sill. */
function light(f: Frame, c: number, half: number, z0: number, z1: number, bars = 1, rise = half * 0.28) {
  const top = (k: number): P2[] => Array.from({ length: 5 }, (_, i): P2 => { const x = 1 - i / 2; return [c + x * half, z1 + k - rise * x * x]; }), r: P2[] = [[c - half, z0], [c + half, z0], ...top(0)];
  const t = top(0), u = top(0.24).map(([s, z]): P2 => [c + (s - c) * 1.1, z]);
  for (let i = 1; i < t.length; i++) face(m.card, f, [t[i - 1], u[i - 1], u[i], t[i]], [], 0.02, col.arch);
  face(m.card, f, r, [], 0.03, col.pane);
  outline(m.ink, f, r, 0.036);
  block(m.card, f, oblong(c - half - 0.12, z0 - 0.16, c + half + 0.12, z0), 0, 0.1, col.stone);
  for (let k = 1; k <= bars; k++) { const s = c - half + (2 * half * k) / (bars + 1); m.fine.line(at(f, s, z0, 0.04), at(f, s, z1 - rise * ((s - c) / half) ** 2, 0.04)); }
  for (let z = z0 + 0.45; z < z1 - 0.2; z += 0.45) m.fine.line(at(f, c - half, z, 0.04), at(f, c + half, z, 0.04));
}

/** A pair of loading doors, with stones for the hinges. */
function loading(f: Frame, c: number, half: number, z0: number, z1: number, paint: Color, balcony: boolean) {
  const r: P2[] = [[c - half, z0], [c + half, z0], [c + half, z1 - 0.15], [c, z1], [c - half, z1 - 0.15]];
  face(m.card, f, [[c - half - 0.14, z0], [c + half + 0.14, z0], [c + half + 0.14, z1 - 0.1], [c, z1 + 0.2], [c - half - 0.14, z1 - 0.1]], [], 0.02, col.arch);
  face(m.card, f, r, [], 0.035, paint);
  face(m.card, f, oblong(c - half + 0.15, z0 + 1, c + half - 0.15, z1 - 0.35), [], 0.045, col.pane);
  outline(m.ink, f, r, 0.04);
  m.ink.line(at(f, c, z0, 0.05), at(f, c, z1, 0.05));
  for (const z of [z0 + 0.35, z1 - 0.55]) for (const sg of [-1, 1]) block(m.card, f, oblong(c + sg * (half + 0.22) - 0.16, z, c + sg * (half + 0.22) + 0.16, z + 0.28), 0, 0.05, col.stone);
  if (!balcony) { block(m.card, f, oblong(c - half - 0.2, z0 - 0.2, c + half + 0.2, z0), 0, 0.35, col.stone); return; }
  const w = half + 0.45, D = 1;
  block(m.card, f, oblong(c - w, z0 - 0.16, c + w, z0 - 0.04), 0, D, col.blue, true);
  const post = (s: number, d: number) => beam(m.card, at(f, s, z0 - 0.04, d), at(f, s, z0 + 1, d), 0.03, col.blue);
  for (const s of [-w, 0, w]) post(c + s * 0.97, D - 0.04);
  for (const z of [z0 + 0.5, z0 + 1]) { beam(m.card, at(f, c - w, z, D - 0.04), at(f, c + w, z, D - 0.04), 0.03, col.blue); for (const sg of [-1, 1]) beam(m.card, at(f, c + sg * w * 0.97, z, 0), at(f, c + sg * w * 0.97, z, D - 0.04), 0.03, col.blue); }
  outline(m.ink, f, oblong(c - w, z0 - 0.16, c + w, z0 - 0.04), D + 0.005);
}

/** A boarded box that stands out over the top door, with the beam for the pulley. */
function hoist(f: Frame, c: number, z0: number, z1: number, half = 1) {
  const D = 1.3, r: P2[] = [[c - half, z0], [c + half, z0], [c + half, z1], [c, z1 + half * 0.8], [c - half, z1]];
  block(m.card, f, r, -1.6, D, col.hoist, true);
  for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? [[c + half + 0.15, z1 - 0.1], [c + half + 0.15, z1 + 0.05], [c, z1 + half * 0.8 + 0.2], [c, z1 + half * 0.8 + 0.02]] : [[c, z1 + half * 0.8 + 0.02], [c, z1 + half * 0.8 + 0.2], [c - half - 0.15, z1 + 0.05], [c - half - 0.15, z1 - 0.1]], -1.7, D + 0.12, col.slate, true);
  outline(m.ink, f, r, D + 0.005);
  face(m.card, f, oblong(c - half * 0.6, z0 + 0.3, c + half * 0.6, z1 - 0.1), [], D + 0.01, col.pane);
  outline(m.ink, f, oblong(c - half * 0.6, z0 + 0.3, c + half * 0.6, z1 - 0.1), D + 0.015);
  beam(m.card, at(f, c, z0 - 0.12, 0), at(f, c, z0 - 0.12, D + 0.5), 0.07, col.iron);
  m.ink.line(at(f, c, z0 - 0.15, D + 0.4), at(f, c, z0 - 1.6, D + 0.4));
}

type Front = {
  /** Which columns there are, from left to right: w a small window, W a large one, D a loading door, E a wide flat arch, and - nothing. */
  cols: string; floors: number;
  /** Height of the lowest floor over the foot of the wall, and the top of the highest one. */
  from: number; to: number; balconies?: boolean; paint?: Color; hoists?: boolean;
  /** What stands at the bottom in place of the first floor. */
  base?: "arches" | "shop";
};
function front(f: Wall, o: Front) {
  const n = o.cols.length, step = (f.w - 1.2) / n, tall = (o.to - o.from) / o.floors, paint = o.paint ?? col.green;
  [...o.cols].forEach((k, i) => {
    const s = -f.w / 2 + 0.6 + (i + 0.5) * step;
    for (let e = 0; e < o.floors; e++) {
      const z = o.from + e * tall;
      if (e === 0 && o.base) {
        if (o.base === "arches" ? k === "D" : i % 2 === 0) {
          const half = Math.min(step * 0.85, 1.7), r: P2[] = [[s - half, z], [s + half, z], ...Array.from({ length: 9 }, (_, q): P2 => { const x = 1 - q / 4; return [s + x * half, z + tall * 0.82 - half * 0.5 * x * x]; })];
          face(m.card, f, r.map(([x, y]): P2 => [s + (x - s) * 1.16, y > z ? y + 0.3 : y]), [], 0.03, col.stone);
          face(m.card, f, r, [], 0.045, o.base === "arches" ? col.glass : paint);
          outline(m.ink, f, r, 0.05);
          for (const x of [-0.33, 0.33]) m.ink.line(at(f, s + x * half * 2, z, 0.05), at(f, s + x * half * 2, z + tall * 0.6, 0.05));
        }
        continue;
      }
      if (k === "w") light(f, s, Math.min(0.48, step * 0.32), z + tall * 0.27, z + tall * 0.76);
      if (k === "W") light(f, s, Math.min(1, step * 0.38), z + tall * 0.22, z + tall * 0.84, 3);
      if (k === "D") loading(f, s, Math.min(0.85, step * 0.42), z + 0.12, z + tall * 0.82, paint, !!o.balconies && e > 0);
      if (k === "E") { const half = Math.min(1.8, step * 0.44); light(f, s, half, z + tall * 0.2, z + tall * 0.72, 4, half * 0.2); block(m.card, f, [[s - 0.13, z + tall * 0.72], [s + 0.13, z + tall * 0.72], [s + 0.2, z + tall * 0.86], [s - 0.2, z + tall * 0.86]], 0, 0.08, col.stone); }
    }
    if (o.hoists && k === "D") hoist(f, s, o.to - 0.35, o.to + 1.5);
  });
}

/** Walls and a ridged roof on an outline from the map, with an overhang and chimneys if asked. */
function shell(b: Building, height: Height, tint: Color, chimneys: number[] = []) {
  if (b.roof.kind !== "pitched") throw new Error(`${b.id} has no ridge`);
  const r = b.roof, ring = b.polys[0][0], base = Math.min(...ring.map((p) => height(...p))), n: Pt = [-Math.sin(r.a), Math.cos(r.a)], c = r.at[0] * n[0] + r.at[1] * n[1], k = (r.ridge - b.h) / r.half;
  const z = ([x, y]: Pt) => base + r.ridge - k * Math.abs(x * n[0] + y * n[1] - c), from = m.card.lines.length;
  for (const half of split([ring], n, c)) { m.card.walls(half, base - 2, z, tint, 0.92); m.card.cap(half, z, col.slate); }
  m.ink.lines.push(...m.card.lines.slice(from));
  // Chimneys stand on the ridge, at these places from one end to the other.
  const u: Pt = [Math.cos(r.a), Math.sin(r.a)], along = ring.map((p) => p[0] * u[0] + p[1] * u[1]), [lo, hi] = [Math.min(...along), Math.max(...along)];
  for (const t of chimneys) { const s = lo + (hi - lo) * t, p: Pt = [n[0] * c + u[0] * s, n[1] * c + u[1] * s]; turned(m.card, p, base + r.ridge - 0.8, [[0.75, 0], [0.75, 1.7], [0.9, 1.75], [0.9, 1.95], [0.7, 2]], tint, 4, m.ink, [1, 2, 3], true, r.a + Math.PI / 4); }
  const eaves = base + b.h;
  return { ring, base, eaves, ridge: base + r.ridge, wall: (i: number): Wall => { const p = ring[i], q = ring[(i + 1) % ring.length]; return wall(p, q, height(...at(wall(p, q, 0), 0, 0, 1).slice(0, 2) as Pt)); } };
}
/** The coping of a gable, along the slopes. */
function coping(f: Wall, eaves: number, ridge: number, up = 0.35) {
  const s = f.w / 2;
  for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? [[s + 0.05, eaves - 0.1], [s + 0.05, eaves + up], [0, ridge + up], [0, ridge - 0.1]] : [[0, ridge - 0.1], [0, ridge + up], [-s - 0.05, eaves + up], [-s - 0.05, eaves - 0.1]], -0.4, 0.1, col.stone, true);
  outline(m.ink, f, [[-s - 0.05, eaves + up], [0, ridge + up], [s + 0.05, eaves + up]], 0.105, false);
}

const A = 204097510, B = 204097507, FLETLAND = 204097499, WEST = 204097511, WHARF = 204097500, MUSEUM = 174550124;

export function calls(city: City, height: Height, roman: Font): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const mine = [A, B, FLETLAND, WEST, WHARF, MUSEUM].map((id) => { const b = city.buildings.find((x) => x.id === id); if (!b) throw new Error(`no building ${id} on the map`); return b; });
  city.buildings = city.buildings.filter((b) => !mine.includes(b));
  const [a, b, , west, wharf] = mine, solids: Poly[] = [a, b, west, wharf].map((x) => x.polys[0]);
  aireBar(a, height); landing(b, height, roman); solids.push(...fletland(height)); plain(west, height); plain(wharf, height);
  solids.push(...museum(height));

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), spots = [[40, -285], [95, -272], [146, -285], [186, -300], [215, -308], [250, -400]].map(([x, y]) => new Vector3(x, 8, -y));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids, floors: [],
    update(camera: PerspectiveCamera) { const reach = 60 / Math.tan((camera.fov * Math.PI) / 360); detail.visible = spots.some((p) => camera.position.distanceTo(p) < reach); },
  };
}

/** 32-34 The Calls. */
function aireBar(b: Building, height: Height) {
  const h = shell(b, height, col.red, [0.03, 0.5, 0.97]);
  // Outline: along the river, up the east gable, along the street, down the west gable.
  const [river, east, street, west] = [0, 1, 2, 3].map(h.wall), top = (f: Wall, z: number) => z - f.z;
  front(river, { cols: "wwwDwwwwwwDwww", floors: 7, from: 0.1, to: top(river, h.eaves), balconies: true, paint: col.blue, hoists: true, base: "arches" });
  front(street, { cols: "wwwDwwwwwwDwww", floors: 6, from: 0.1, to: top(street, h.eaves), paint: col.blue, hoists: true, base: "shop" });
  face(m.card, east, [[-east.w / 2, -2], [east.w / 2, -2], [east.w / 2, top(east, h.eaves)], [0, top(east, h.ridge) - 0.05], [-east.w / 2, top(east, h.eaves)]], [], 0.012, col.render);
  for (const f of [east, west]) { front(f, { cols: "w-ww-w", floors: 6, from: 1, to: top(f, h.eaves) }); light(f, 0, 0.5, top(f, h.eaves) + 0.5, top(f, h.eaves) + 1.7); coping(f, top(f, h.eaves), top(f, h.ridge)); }
  const z = (river.w ? (top(river, h.eaves) - 0.1) / 7 : 0) + 0.02;
  block(m.card, river, oblong(-river.w / 2, z - 0.1, river.w / 2, z + 0.12), 0, 0.12, col.stone);
}

/** Calls Landing. */
function landing(b: Building, height: Height, roman: Font) {
  const h = shell(b, height, col.dark), n = h.ring.length, top = (f: Wall, z: number) => z - f.z;
  // The map splits the river end in two, so take it as one.
  const at0 = (p: Pt, q: Pt) => wall(p, q, height(...at(wall(p, q, 0), 0, 0, 1).slice(0, 2) as Pt)), river = at0(h.ring[0], h.ring[2]), west = at0(h.ring[n - 1], h.ring[0]), street = at0(h.ring[4], h.ring[5]);
  front(west, { cols: "WWDWWWDWW", floors: 5, from: 0.2, to: top(west, h.eaves) - 0.9, balconies: true, paint: col.blue });
  front(river, { cols: "WDW", floors: 5, from: 0.2, to: top(river, h.eaves) - 0.3, balconies: true, paint: col.pale });
  hoist(river, 0, top(river, h.eaves) - 0.4, top(river, h.eaves) + 1.6, 1.1);
  front(street, { cols: "WWW", floors: 5, from: 0.2, to: top(street, h.eaves) - 0.3 });
  for (const f of [river, street]) coping(f, top(f, h.eaves), top(f, h.ridge));
  const z = top(west, h.eaves);
  block(m.card, west, oblong(-west.w / 2, z - 0.95, west.w / 2, z + 0.25), -0.3, 0.12, col.dark, true);
  block(m.card, west, oblong(-west.w / 2, z + 0.25, west.w / 2, z + 0.42), -0.38, 0.2, col.stone, true);
  outline(m.ink, west, oblong(-west.w / 2, z - 0.95, west.w / 2, z + 0.42), 0.205);
  words(m.card, west, roman, "CALLS LANDING", 0.85, 0, z - 0.75, 0.14, col.pale, 2.6);
}

/** The two warehouses at the west end. Plain brick, with a loading bay in the middle. */
function plain(b: Building, height: Height) {
  const west = b.id === WEST, h = shell(b, height, west ? col.orange : col.red, [0.04, 0.96]), n = h.ring.length;
  for (let i = 0; i < n; i++) {
    const f = h.wall(i), top = h.eaves - f.z;
    if (f.w < 5) continue;
    const gable = west ? i === 3 || i === n - 1 : i === 0 || i === 3, k = Math.max(3, Math.round(f.w / 2.7)), mid = k >> 1;
    front(f, { cols: Array.from({ length: k }, (_, c) => (!gable && k > 4 && c === mid ? "D" : "w")).join(""), floors: Math.max(2, Math.round(top / 3.1)), from: 0.2, to: top, hoists: !gable && k > 6 });
  }
}

/** Fletland Mills. Lengths run along the river from the west corner, and back from it. */
function fletland(height: Height): Poly[] {
  const O: Pt = [191.25, -312.2], T: Pt = [0.932, -0.3635], N: Pt = [0.3635, 0.932], p = (t: number, q: number): Pt => [O[0] + T[0] * t + N[0] * q, O[1] + T[1] * t + N[1] * q], solids: Poly[] = [];
  const EAVES = 11.8, RIDGE = 14.4;
  const range = (t0: number, t1: number, q0: number, q1: number, tint: Color, river: Front | undefined, back: Front, pointed: boolean, sides: [boolean, boolean]) => {
    const ring = [p(t0, q0), p(t1, q0), p(t1, q1), p(t0, q1)], mid = (t0 + t1) / 2, base = Math.min(...ring.map((c) => height(...c))) - 1.5, ridge = pointed ? RIDGE : EAVES + 0.35;
    solids.push([ring]);
    ring.forEach((c, i) => {
      const f = wall(c, ring[(i + 1) % 4], 0), g = { ...f, z: height(...at(f, 0, 0, 1).slice(0, 2) as Pt) }, s = f.w / 2, end = i % 2 === 0;
      face(m.card, f, end && pointed ? [[-s, base], [s, base], [s, EAVES], [0, RIDGE], [-s, EAVES]] : oblong(-s, base, s, pointed ? EAVES : ridge), [], 0, tint);
      for (const e of [-s, s]) m.ink.line(at(f, e, base, 0.005), at(f, e, EAVES, 0.005));
      const spec = i === 0 ? river : i === 2 ? back : sides[i === 1 ? 1 : 0] ? { cols: "wwDww", floors: 4, from: 0.2, to: EAVES } : undefined;
      if (spec) front(g, { ...spec, to: EAVES - g.z });
      if (i === 2 && tint === col.orange) { // the way in to the hotel
        block(m.card, g, oblong(-1.3, 0, 1.3, 2.75), 0, 0.08, col.black); face(m.card, g, oblong(-0.95, 0.1, 0.95, 2.45), [], 0.09, col.glass); m.ink.line(at(g, 0, 0.1, 0.1), at(g, 0, 2.45, 0.1));
        block(m.card, g, [[-1.6, 2.75], [1.6, 2.75], [1.6, 2.95], [0.8, 3.3], [-0.8, 3.3], [-1.6, 2.95]], 0, 1.3, col.iron, true);
      }
      if (end && pointed) coping({ ...f }, EAVES, RIDGE); else m.ink.line(at(f, -s, ridge, 0.005), at(f, s, ridge, 0.005));
    });
    if (!pointed) { m.card.cap([ring], EAVES, col.lead); for (const [i, c] of ring.entries()) { const f = wall(c, ring[(i + 1) % 4], 0); block(m.card, f, oblong(-f.w / 2 - 0.06, EAVES - 0.1, f.w / 2 + 0.06, ridge + 0.1), -0.35, 0.06, col.stone, true); } return; }
    const [a, b, c, d] = ring.map((r) => [...r, EAVES]), r0 = [...p(mid, q0), RIDGE], r1 = [...p(mid, q1), RIDGE];
    m.card.tri(r0, b, c, col.slate); m.card.tri(r0, c, r1, col.slate); m.card.tri(a, r0, r1, col.slate); m.card.tri(a, r1, d, col.slate);
    m.ink.line(r0, r1); m.ink.line(a, d); m.ink.line(b, c);
  };
  range(0, 8, 0, 12.9, col.dark, { cols: "wwwww", floors: 4, from: 0.2, to: 0 }, { cols: "ww", floors: 4, from: 0.2, to: 0 }, false, [true, false]);
  range(8, 15.6, 0.06, 13.4, col.dark, { cols: "-D-", floors: 4, from: 0.2, to: 0, paint: col.green }, { cols: "ww", floors: 4, from: 0.2, to: 0 }, true, [false, false]);
  range(15.6, 23.4, 0.12, 23.6, col.orange, { cols: "WDW", floors: 4, from: 0.2, to: 0, paint: col.green }, { cols: "WWW", floors: 4, from: 0.2, to: 0 }, true, [false, false]);
  range(23.4, 32.6, -1.9, 25.4, col.dark, { cols: "WEW", floors: 4, from: 0.2, to: 0 }, { cols: "WWW", floors: 4, from: 0.2, to: 0 }, true, [false, true]);
  // What is left of the hoist cover on the middle gable.
  const mid = wall(p(15.6, 0.12), p(23.4, 0.12), 0);
  hoist(mid, 0, EAVES - 0.5, EAVES + 0.9, 0.9);
  // The office at the street end, two storeys high.
  const ring = [p(-1.2, 12.95), p(8.2, 13.45), p(7.4, 21.4), p(-1.4, 23.4)], H = 8.9;
  solids.push([ring]);
  ring.forEach((c, i) => { const f = wall(c, ring[(i + 1) % 4], 0), g = { ...f, z: height(...at(f, 0, 0, 1).slice(0, 2) as Pt) }, s = f.w / 2; face(m.card, f, oblong(-s, -1.5, s, H), [], 0, col.render); if (i) front(g, { cols: i === 2 ? "W-W" : "WWW", floors: 2, from: 0.4, to: H - g.z }); block(m.card, f, oblong(-s - 0.14, H - 0.4, s + 0.14, H + 0.15), -0.3, 0.14, col.stone, true); outline(m.ink, f, oblong(-s, -1.5, s, H + 0.15), 0.145); });
  m.card.cap([ring], H - 0.1, col.slate);
  return solids;
}

/** The old brewery museum: a drum, and a wing that curves along the river. */
function museum(height: Height): Poly[] {
  const c: Pt = [233.4, -388.9], R = 12.1, N = 32, base = height(...c), ring = (r: number, from = 0): Pt[] => Array.from({ length: N }, (_, i) => { const a = ((i + from) / N) * 2 * Math.PI; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  const out = ring(R), up = 12.4;
  out.forEach((p, i) => {
    const f = wall(p, out[(i + 1) % N], base), s = f.w / 2;
    // Two bays of dark glass, then one of brick with pale stones.
    const brick = i % 4 === 3;
    face(m.card, f, oblong(-s, -2, s, up), [], 0, col.red);
    if (brick) { for (let z = 0.4; z < up - 1; z += 1.1) for (const sg of [-1, 1]) block(m.card, f, sg > 0 ? oblong(s - 0.42, z, s, z + 0.5) : oblong(-s, z, -s + 0.42, z + 0.5), 0, 0.05, col.stone); return; }
    for (const [z0, z1] of [[0.3, 3.4], [4.2, 7.2], [8, 11.4]]) {
      face(m.card, f, oblong(-s, z0, s, z1), [], 0.03, col.glass);
      for (const z of [z0, (z0 + z1) / 2, z1]) m.ink.line(at(f, -s, z, 0.04), at(f, s, z, 0.04));
      for (const x of [-s, 0]) m.ink.line(at(f, x, z0, 0.04), at(f, x, z1, 0.04));
    }
  });
  // A ring of glass slats round the eaves, a cone, and a lantern.
  const eave = (r: number, z: number) => ({ pts: ring(r), z: base + z });
  skin(m.card, [eave(R, up - 0.2), eave(R + 0.3, up), eave(R + 0.3, up + 0.35), eave(R - 0.4, up + 0.6), eave(3.2, 15.6), eave(3.2, 16.6), eave(3.7, 16.7), eave(0.02, 17.5)], (_, j) => [m.card, j === 4 ? col.iron : col.metal], m.ink, [2, 4, 6]);
  for (const [r, z] of [[R + 0.75, up + 0.35], [R + 1.15, up + 0.48], [R + 1.55, up + 0.61]]) { const a = ring(r); a.forEach((p, i) => beam(m.card, [...p, base + z], [...a[(i + 1) % N], base + z], 0.07, col.pale)); }
  for (const p of ring(R + 1.6).filter((_, i) => i % 2 === 0)) { const k = (R + 0.2) / (R + 1.6), q = [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; beam(m.card, [...q, base + up + 0.1], [...p, base + up + 0.6], 0.06, col.metal); }
  for (let i = 0; i < N; i += 2) { const a = (i / N) * 2 * Math.PI, q = (r: number, z: number) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), base + z]; m.fine.line(q(R - 0.4, up + 0.61), q(3.2, 15.61)); }

  const outer = new Path([[247.2, -375.4], [255.91, -376.58], [265.91, -381.41], [275.71, -389.32], [280.14, -397.02], [282.34, -407.37], [282.08, -413.67], [280.18, -420.19], [276.26, -427.84], [267.03, -434.61], [252.58, -437.65]]), inner = new Path([[245.2, -391.7], [250.38, -392.41], [255.45, -395.62], [260.51, -399.96], [263.18, -406.48], [262.75, -412.16], [260.88, -417.75], [255.32, -422.86], [249.15, -426.29]]);
  const n = 22, at2 = (k: number, e: number): Pt => { const [p, q] = [inner.at((k / n) * inner.length), outer.at((k / n) * outer.length)]; return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]; };
  const row = (k: number) => [[...at2(k, 0), base + 7.4], [...at2(k, 0.4), base + 10.6], [...at2(k, 1.03), base + 5.2]], ground = (p: Pt) => Math.min(height(...p), base) - 1.5;
  for (let k = 0; k < n; k++) {
    const [a, b] = [row(k), row(k + 1)];
    // The inner line is on the left of the way round, so these go anticlockwise from above.
    for (let e = 0; e < 2; e++) { m.card.tri(a[e], b[e], b[e + 1], col.metal); m.card.tri(a[e], b[e + 1], a[e + 1], col.metal); m.ink.line(a[e], b[e]); m.fine.line(b[e], b[e + 1]); }
    m.ink.line(a[2], b[2]);
    const glass = wall(at2(k + 1, 1), at2(k, 1), base), yard = wall(at2(k, 0), at2(k + 1, 0), base), s = glass.w / 2, foot = Math.min(ground(at2(k, 1)), ground(at2(k + 1, 1))) - base;
    face(m.card, glass, oblong(-s, foot, s, 1), [], 0, col.red); face(m.card, glass, oblong(-s, 1, s, 5.15), [], 0, col.glass);
    for (const z of [1, 2.4, 3.8, 5.1]) m.ink.line(at(glass, -s, z, 0.01), at(glass, s, z, 0.01));
    for (const x of [-s, 0]) m.ink.line(at(glass, x, 1, 0.01), at(glass, x, 5.1, 0.01));
    m.card.tri([...at2(k, 1), base + 5.15], [...at2(k + 1, 1), base + 5.15], b[2], col.iron); m.card.tri([...at2(k, 1), base + 5.15], b[2], a[2], col.iron); // under the eaves
    const y = yard.w / 2;
    face(m.card, yard, oblong(-y, -2.5, y, 7.4), [], 0, col.red);
    if (k % 3 !== 1 && y > 0.5) { face(m.card, yard, oblong(-y + 0.12, 0.4, y - 0.12, 3.3), [], 0.03, col.glass); face(m.card, yard, oblong(-y + 0.12, 4.2, y - 0.12, 6.4), [], 0.03, col.glass); outline(m.ink, yard, oblong(-y + 0.12, 0.4, y - 0.12, 3.3), 0.04); outline(m.ink, yard, oblong(-y + 0.12, 4.2, y - 0.12, 6.4), 0.04); }
  }
  // The two ends.
  for (const [k, turn] of [[0, false], [n, true]] as const) {
    const [p, q] = [at2(k, 0), at2(k, 1)], f = turn ? wall(p, q, base) : wall(q, p, base), s = f.w / 2, sg = turn ? 1 : -1, foot = Math.min(ground(p), ground(q)) - base, shape: P2[] = [[-sg * s, foot], [sg * s, foot], [sg * s, 5.3], [sg * (0.4 - 0.5) * f.w, 10.6], [-sg * s, 7.4]];
    face(m.card, f, turn ? shape : shape.reverse(), [], 0, col.red);
    outline(m.ink, f, shape, 0.006);
  }
  const loop = [...Array.from({ length: n + 1 }, (_, k) => at2(k, 1)).reverse(), ...Array.from({ length: n + 1 }, (_, k) => at2(k, 0))];
  return [[out], [loop]];
}
