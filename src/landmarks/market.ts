// Kirkgate Market, the 1904 hall, by Leeming and Leeming.
// The outline, the four corner domes and the steeple stand where the map and the lidar put them.
// The Vicar Lane front follows photographs and the listing: 11 bays, gables on 1, 4, 6, 8 and 11.
// Inside, see hall1904.ts, and halls.ts for the later halls behind.
// Guessed: the bays and gables of the George Street and Kirkgate sides, chimney places, shopfront detail.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import { Letters } from "../city/letters.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import { inRing } from "../move/walls.ts";
import { type Plan, hall1904, ISLANDS, ranges, type Way } from "./hall1904.ts";
import type { Landmark } from "./index.ts";
import { assign, type Row, type Slot, slots, stalls } from "./stalls.ts";
import { arch, at, block, disc, drum, face, type Frame, glaze, grow, oblong, outline, type P2, run, sides, skin, turned, wall } from "./kit.ts";

type Wall = Frame & { w: number };
type Bay = "gable" | "dormer" | "tower" | "entry" | "splay" | "cant" | "way";

const TOWER = 4.4;
/** Floors, in metres above the pavement on Vicar Lane. */
const Z = { shop: 5.4, first: 5.7, frieze: 9.65, second: 10.3, third: 14.1, cornice: 17.2, eaves: 18, hall: 9.6 };
const NE: Pt = [118.23, 26.24], N_END: Pt = [80.04, 23.05], W_TOP: Pt = [73.07, 16.33], W_END: Pt = [71.71, -51.57];
const S_TOP: Pt = [80.58, -64.35], S_BEND: Pt = [100.18, -75.34], SE: Pt = [113.39, -75.71];
const DOMES: Pt[] = [[83, 14], [82, -54], [107, -69.5], [111, 19.5]];
const STEEPLE: Pt = [78.2, -18.6];

const col = {
  stone: new Color("#e2d2b3"), trim: new Color("#d6c4a3"), carved: new Color("#dccbab"), slate: new Color("#b4b8ae"), lead: new Color("#c6cdcc"),
  granite: new Color("#b8b3a9"), pane: new Color("#98a5a2"), sash: new Color("#f7f3e6"), dark: new Color("#6f6a62"), flat: new Color("#ddd6c4"), white: new Color("#ffffff"),
  signs: ["#8593a1", "#9d8377", "#8a9783", "#8f8879", "#a08f6e"].map((c) => new Color(c)),
};

const m = { card: new Sheet(), ink: new Sheet(), near: new Sheet(), fine: new Sheet(), glass: new Sheet() };
let base = 0;
/** The sign boards of the shops that face the street. */
let boards: Slot[] = [];
const STREET: Row = { box: [0, 0, 0, 0], open: [], unit: 0, style: "old" };

/** How deep the street fronts are, and how far across the corner each giant arch stands. */
const DEEP = 11.6, CUT = 4.4;
/** The ranges on Kirkgate are shallower. */
const SHALLOW = 8.1;

export function market(hall: Building, height: Height, roman: Font, city: City): Landmark {
  for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet();
  base = height(69, -18); boards = [];

  const nw = corner(N_END, wall(NE, N_END, base), 2.4, W_TOP, wall(W_TOP, W_END, base), 2.9, 6.1, 0);
  const sw = corner(W_END, wall(W_TOP, W_END, base), 3.3, S_TOP, wall(S_TOP, S_BEND, base), 2.9, 6.2, 0.5);
  const outer: Pt[] = [NE, N_END, ...nw.line, W_TOP, W_END, ...sw.line, S_TOP, S_BEND, SE, [113.82, -66.65], [117.37, 12.82]];

  front(NE, N_END, ["dormer", "gable", "dormer", "dormer", "gable"], false, true);
  front(W_TOP, W_END, ["gable", "dormer", "dormer", "gable", "dormer", "entry", "dormer", "gable", "dormer", "dormer", "gable"], true, true);
  front(S_TOP, S_BEND, ["gable", "dormer", "gable"], true, false, SHALLOW);
  front(S_BEND, SE, ["dormer", "way"], false, false, SHALLOW);
  for (const c of [nw, sw]) c.build(roman);
  sign(wall(W_TOP, W_END, base), roman);

  // Bands of moulding tie the whole street front together. The back is plain, and hidden by the later halls.
  const street = outer.length - 2; // corners from George Street round to the end of Kirkgate
  const band = (section: [number, number][], c: Color, inked: number[]) => {
    const rings = section.map(([d, z]) => ({ pts: grow(outer, d).slice(0, street), z: base + z }));
    skin(m.card, rings, c, m.ink, inked, true);
  };
  // The one over the shops stops at each entrance arch.
  const doors = [wall(W_TOP, W_END, base).o, nw.centre.o, sw.centre.o], lip: [number, number][] = [[0, Z.shop - 0.25], [0.4, Z.shop - 0.1], [0.45, Z.shop + 0.1], [0, Z.first]];
  let chain = lip.map(([d]) => [grow(outer, d)[0]]);
  const flush = () => { if (chain[0].length > 1) skin(m.card, chain.map((pts, j) => ({ pts, z: base + lip[j][1] })), col.trim, m.ink, [1, 2], true); };
  for (let i = 0; i < street - 1; i++) {
    const f = wall(outer[i], outer[i + 1], base);
    if (doors.some((o) => Math.hypot(o[0] - f.o[0], o[1] - f.o[1]) < 0.1)) {
      const side = (s: number, d: number) => at(f, s, 0, d).slice(0, 2) as Pt;
      chain.forEach((c, j) => c.push(side(-2.02, lip[j][0])));
      flush();
      chain = lip.map(([d]) => [side(2.02, d)]);
    }
    chain.forEach((c, j) => c.push(grow(outer, lip[j][0])[i + 1]));
  }
  flush();
  band([[0, Z.frieze - 0.1], [0.12, Z.frieze], [0.12, Z.second - 0.15], [0.3, Z.second - 0.05], [0.3, Z.second + 0.08], [0, Z.second + 0.12]], col.trim, [1, 3, 4]);
  band([[0, Z.third - 0.3], [0.24, Z.third - 0.15], [0.24, Z.third], [0, Z.third + 0.05]], col.trim, [1, 2]);
  band([[0, Z.cornice - 0.15], [0.12, Z.cornice], [0.12, Z.cornice + 0.3], [0.7, Z.cornice + 0.5], [0.75, Z.eaves], [-1.2, Z.eaves + 0.05]], col.trim, [1, 3, 4]);
  for (let i = 0; i < street - 1; i++) {
    const f = wall(outer[i], outer[i + 1], base), n = Math.floor(f.w / 0.55);
    for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n - 0.5) * f.w; block(m.card, f, oblong(s - 0.12, Z.cornice + 0.22, s + 0.12, Z.cornice + 0.42), 0.1, 0.5, col.carved); }
  }
  for (let i = street - 1; i < outer.length; i++) {
    if (i === street) continue; // the wall towards the older halls has arches in it: see rear()
    const f = wall(outer[i], outer[(i + 1) % outer.length], base);
    face(m.card, f, oblong(-f.w / 2, -3, f.w / 2, Z.hall), [], 0, col.stone);
  }

  // The corner by George Street has no angled sides, so its outline is shorter.
  const before = (l: Pt[]) => l.slice(0, l.length / 2), after = (l: Pt[]) => l.slice(l.length / 2);
  const plan = room(nw.centre, sw.centre);
  m.card.cap([outer, plan.ring], base + Z.hall, col.flat);
  lantern();
  const clocks = hall1904(m, plan, base, height), letters = new Letters(roman), known = city.shops.filter((s) => s.stall && inRing(...s.at, hall.polys[0][0]));
  // Shops in the walls of the hall, the stalls on the floor, and the shops on the street all draw from one list of names.
  const inWall = walls(plan), floor = slots(ISLANDS, (a, b) => [a, b]);
  assign([...floor, ...inWall.flatMap((w) => w.slots), ...boards], known);
  const stands = stalls(m, floor, (a, b) => [a, b], height, letters);
  for (const w of inWall) stalls(m, w.slots, w.plan, height, letters);
  for (const b of boards) if (b.shop) letters.write(m.near, b.f, b.shop.name, b.f.w - 0.3, 0.42, (4.42 + Z.shop - 0.28) / 2, 0.05, col.sash);
  DOMES.forEach(dome);
  steeple();

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new Group().add(new LineSegments(m.fine.edges(), fineInk), new Mesh(m.near.mesh(), paper));
  const group = new Group().add(body, ...clocks.map((c) => c.group), new Mesh(m.glass.mesh(), glass), new LineSegments(m.ink.edges(), ink), detail);
  const near = [W_TOP, [72.4, -18], W_END, [92, -71], [98, 25], [99, -21], [99, 5], [99, -48]].map(([x, y]) => new Vector3(x, base + 9, -y));
  return {
    group, ways: plan.ways, stands: [...floor, ...inWall.flatMap((w) => w.slots), ...boards], floors: [], rooms: [{ name: "1904 Hall", poly: plan.ring }],
    solids: [...ranges({ n: [NE, N_END, ...before(nw.line)], w1: [...after(nw.line), W_TOP], w2: [W_END, ...before(sw.line)], s: [...after(sw.line), S_TOP, S_BEND], s2: [SE, [113.82, -66.65]] }, plan.ring, plan.ways), ...nw.shops, ...sw.shops, ...stands] as Poly[],
    update(camera: PerspectiveCamera, now: Date) {
      for (const c of clocks) c.set(now);
      const reach = 70 / Math.tan((camera.fov * Math.PI) / 360);
      detail.visible = near.some((p) => camera.position.distanceTo(p) < reach);
    },
  };
}

/** The room behind the fronts, and the ways into it. */
function room(nw: Frame, sw: Frame): Plan {
  type Line = { o: Pt; t: Pt };
  const inset = (a: Pt, b: Pt, deep = DEEP): Line => { const f = wall(a, b, base); return { o: at(f, 0, 0, -deep).slice(0, 2) as Pt, t: f.t }; };
  const cross = (p: Line, q: Line): Pt => { const k = ((q.o[0] - p.o[0]) * q.t[1] - (q.o[1] - p.o[1]) * q.t[0]) / (p.t[0] * q.t[1] - p.t[1] * q.t[0]); return [p.o[0] + p.t[0] * k, p.o[1] + p.t[1] * k]; };
  const n = inset(NE, N_END), w = inset(W_TOP, W_END), s1 = inset(S_TOP, S_BEND, SHALLOW), s2 = inset(S_BEND, SE, SHALLOW), back = wall([113.76, -68], [117.46, 14.9], base);
  const e: Line = { o: at(back, 0, 0, -0.6).slice(0, 2) as Pt, t: back.t };
  // A giant arch cuts off each corner by the street.
  const across = (c: Frame, a: Line, b: Line) => { const p = cross(a, b), deep = (c.o[0] - p[0]) * c.n[0] + (c.o[1] - p[1]) * c.n[1] + CUT, l: Line = { o: at(c, 0, 0, -deep).slice(0, 2) as Pt, t: c.t }; return { deep, a: cross(l, a), b: cross(l, b) }; };
  const p = across(nw, n, w), q = across(sw, w, s1), front = wall(W_TOP, W_END, base), end = wall(S_BEND, SE, base);
  const ways: Way[] = [{ f: nw, half: 1.9, deep: p.deep }, { f: front, half: 1.9, deep: DEEP }, { f: sw, half: 1.9, deep: q.deep }, { f: { ...end, o: at(end, end.w / 4, 0).slice(0, 2) as Pt }, half: 1.9, deep: SHALLOW }];
  return { ring: [cross(e, n), p.a, p.b, q.a, q.b, cross(s1, s2), cross(s2, e)], ways, back: { f: back, arches: AISLES.map((b) => b + 5.22) } };
}
/** Where the aisles between the older shops meet the back wall, along it. */
export const AISLES = [-43.6, -29.4, -13.7, 2.2, 17];

/** Rows of shops set into the walls of the hall, under the balcony. */
function walls({ ring, ways }: Plan) {
  return [0, 2, 4, 5].flatMap((i) => {
    const f = wall(ring[i + 1], ring[i], base), plan = (a: number, b: number) => at(f, a, 0, -b).slice(0, 2) as Pt, h = f.w / 2 - 0.1;
    const gaps = ways.map((v) => { const p = at(v.f, 0, 0, -v.deep); return { s: (p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1], off: (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1] }; }).filter((g) => Math.abs(g.off) < 0.3 && Math.abs(g.s) < h).map((g) => g.s);
    const ends = [-h, ...gaps.flatMap((s) => [s - 2.25, s + 2.25]), h];
    return Array.from({ length: ends.length / 2 }, (_, k) => [ends[k * 2], ends[k * 2 + 1]]).filter(([a, b]) => b - a > 1.5).map(([a, b]) => ({ plan, slots: slots([{ box: [a, 0, b, 3], open: ["s"], unit: 4.3, style: "old", flush: true }], plan) }));
  });
}

// --- Fronts ------------------------------------------------------------------

/** A run of equal bays, with a turret bay at either end, and the range of rooms behind it. */
function front(a: Pt, b: Pt, bays: Bay[], towerFirst: boolean, towerLast: boolean, deep = DEEP) {
  const f = wall(a, b, base), from = towerFirst ? TOWER : 0, len = f.w - from - (towerLast ? TOWER : 0), w = len / bays.length;
  const part = (s0: number, s1: number): Wall => wall(at(f, s0 - f.w / 2, 0).slice(0, 2) as Pt, at(f, s1 - f.w / 2, 0).slice(0, 2) as Pt, base);
  if (towerFirst) { const t = part(0, TOWER); storeys(t, "tower", 1); turret(t); }
  bays.forEach((kind, i) => {
    const t = part(from + i * w, from + (i + 1) * w);
    storeys(t, kind, i);
    attic(t, kind, i, bays.length);
  });
  if (towerLast) { const t = part(f.w - TOWER, f.w); storeys(t, "tower", 2); turret(t); }

  // Rooms behind: a steep slate slope on the street side, then a flat lead roof.
  const s0 = from - f.w / 2, s1 = s0 + len;
  // Kept clear of the turrets, whose side windows look out past it.
  run(m.card, f, -f.w / 2 + (towerFirst ? 1 : 0), f.w / 2 - (towerLast ? 1 : 0), [[-1.1, Z.hall - 1], [-1.1, Z.eaves + 0.05], [0.1 - deep, Z.eaves + 0.05], [0.1 - deep, Z.hall - 1]], col.flat);
  run(m.card, f, s0, s1, [[-0.5, Z.eaves + 0.06], [-3.9, 21.9], [-4.3, 21.9], [-6.2, Z.eaves + 0.06]], col.slate, m.ink);
  for (let s = s0 + 0.4; s < s1; s += 0.45) { m.fine.line(at(f, s, 21.9, -4.1), at(f, s, 22.35, -4.1)); m.fine.line(at(f, s - 0.2, 22.1, -4.1), at(f, s + 0.2, 22.1, -4.1)); }
}

/** Everything from the pavement to the main cornice, one bay wide. */
function storeys(f: Wall, kind: Bay, i: number) {
  const w = f.w / 2, one = kind === "tower" || kind === "cant", door = kind === "entry" || kind === "splay";
  if (kind === "way") gateway(f);
  const wide = Math.min(2, w - 0.55);

  if (door) {
    const hole = arch(0, wide, 0, 6.9, 14);
    face(m.card, f, oblong(-w, -2, w, Z.frieze), [hole.map(([s, z]): P2 => [s, Math.max(z, -1.9)])], 0, col.stone);
    sides(m.card, f, hole, -0.9, 0, col.trim, true);
    // Open below the bar, glazed above it. The passage starts behind: see passage() in hall1904.ts.
    face(m.card, f, arch(0, wide, 3.75, 6.9, 14), [], -0.9, col.dark);
    for (const sg of [-1, 1]) face(m.card, f, oblong(Math.min(sg * wide, sg * 1.9), -1.9, Math.max(sg * wide, sg * 1.9), 3.75), [], -0.9, col.trim);
    outline(m.ink, f, hole, 0.01);
    outline(m.ink, f, arch(0, wide + 0.35, 6.9, 6.9, 14).slice(2), 0.01, false);
    block(m.card, f, oblong(-wide, 3.5, wide, 3.75), -0.85, -0.6, col.sash, true);
  } else {
    if (kind !== "way") shopfront(f, i);
    if (kind === "gable") {
      const r = Math.min(1.95, w - 0.6), hole = arch(0, r, 6.15, 7.35, 14);
      face(m.card, f, oblong(-w, Z.shop - 0.3, w, Z.frieze), [hole], 0, col.stone);
      window(f, hole, r, 7.35, [-0.6, -0.2, 0.2, 0.6].map((k) => k * r), [6.95, 7.75, 8.45]);
      outline(m.ink, f, arch(0, r + 0.3, 7.35, 7.35, 14).slice(2), 0.01, false);
      block(m.card, f, [[-0.16, 9.2], [0.16, 9.2], [0.26, 9.65], [-0.26, 9.65]], 0, 0.22, col.carved);
      for (const sg of [-1, 1]) curl(f, sg * (w - 0.55), 9.05, 0.32, sg);
    } else {
      const at2 = one ? [0] : [-w * 0.46, w * 0.46], half = one ? 0.45 : 0.62;
      const holes = at2.map((s) => oblong(s - half, 6.2, s + half, 9.15));
      face(m.card, f, oblong(-w, Z.shop - 0.3, w, Z.frieze), holes, 0, col.stone);
      holes.forEach((h, k) => window(f, h, half, 0, [at2[k]], [8.2]));
      if (!one) pilaster(f, 0, Z.first + 0.1, Z.frieze - 0.15);
    }
  }
  // Leaf scrolls along the frieze.
  for (let s = -w + 0.5, sg = 1; s < w - 0.3; s += 0.62, sg = -sg) curl(f, s, 9.97, 0.17, sg, 0.125);

  // Second floor: round-headed windows under hoods.
  const three = kind === "splay" ? [-1.35, 0, 1.35] : one ? [0] : [-w * 0.42, w * 0.42], half = kind === "splay" ? 0.42 : one ? 0.45 : 0.62, spring = 12.75 - half * 0.4;
  const heads = three.map((s) => arch(s, half, 10.95, spring, 8));
  face(m.card, f, oblong(-w, Z.second - 0.1, w, Z.third), heads, 0, col.stone);
  heads.forEach((h, k) => {
    window(f, h, half, spring, [three[k]], [11.9], three[k]);
    outline(m.ink, f, arch(three[k], half + 0.2, spring, spring, 8).slice(2), 0.01, false);
    block(m.card, f, [[three[k] - 0.1, spring + half], [three[k] + 0.1, spring + half], [three[k] + 0.17, spring + half + 0.36], [three[k] - 0.17, spring + half + 0.36]], 0, 0.16, col.carved);
  });
  if (!one && kind !== "splay") column(f, 0, Z.second + 0.2, Z.third - 0.35);

  // Third floor: a row of small lights.
  const n = one ? 1 : kind === "dormer" ? 4 : 3, gap = Math.min(1.22, (f.w - 0.9) / n), lights = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * gap);
  const small = lights.map((s) => oblong(s - 0.4, 14.65, s + 0.4, 16.65));
  face(m.card, f, oblong(-w, Z.third - 0.1, w, Z.cornice + 0.05), small, 0, col.stone);
  small.forEach((h, k) => window(f, h, 0.4, 0, [lights[k]], [15.6], lights[k]));
  lights.slice(1).forEach((s) => column(f, s - gap / 2, 14.5, 16.85, 0.11));

  // Piers up the joins between bays.
  for (const s of [-w + 0.02, w - 0.02]) { outline(m.ink, f, [[s, Z.first], [s, Z.cornice]], 0.1, false); }
  if (!one) for (const sg of [-1, 1]) for (const [a, b] of [[Z.first, Z.frieze - 0.1], [Z.second + 0.1, Z.third - 0.3], [Z.third + 0.05, Z.cornice - 0.15]]) pilaster(f, sg * (w - 0.17), a, b, 0.17);
}

const window = (f: Frame, hole: P2[], half: number, spring: number, xs: number[], zs: number[], mid = 0) => glaze(m, f, hole, half, spring, xs, zs, col, mid);

/** Shop window between granite piers, with a carved figure on each pier. */
function shopfront(f: Wall, i: number) {
  const w = f.w / 2, p = 0.42;
  face(m.card, f, oblong(-w, -2, w, 0.55), [], 0, col.granite);
  for (const sg of [-1, 1]) {
    const s0 = sg < 0 ? -w : w - p, r = oblong(s0, 0.5, s0 + p, 2.9);
    block(m.card, f, r, -0.5, 0.08, col.granite);
    outline(m.ink, f, r, 0.085);
    for (let z = 0.95; z < 2.9; z += 0.42) outline(m.fine, f, [[s0, z], [s0 + p, z]], 0.085, false);
    block(m.card, f, oblong(s0, 2.9, s0 + p, Z.shop - 0.2), -0.5, 0, col.stone);
    // The figure: a tapering body, a head, and a scroll above.
    const c = at(f, s0 + p / 2, 0, 0.1).slice(0, 2) as Pt;
    drum(m.card, c, base + 2.95, base + 3.85, 0.1, 0.2, col.carved, 8);
    drum(m.card, c, base + 3.85, base + 4.0, 0.2, 0.08, col.carved, 8);
    drum(m.card, c, base + 3.98, base + 4.24, 0.12, 0.1, col.carved, 8);
    block(m.card, f, oblong(s0 + 0.03, 4.3, s0 + p - 0.03, Z.shop - 0.25), 0, 0.26, col.trim);
  }
  const a = -w + p, b = w - p;
  face(m.card, f, oblong(a, 0.55, b, 4.4), [], -0.45, col.dark);
  face(m.card, f, oblong(a, 0.45, b, 0.62), [], -0.02, col.granite);
  const parts = b - a > 3 ? [[a + 0.1, a + (b - a) * 0.6], [a + (b - a) * 0.63, b - 0.1]] : [[a + 0.1, b - 0.1]];
  parts.forEach(([s0, s1], k) => {
    face(m.card, f, oblong(s0, k ? 0.62 : 0.85, s1, 3.2), [], -0.43, col.pane);
    outline(m.ink, f, oblong(s0, k ? 0.62 : 0.85, s1, 3.2), -0.42);
    // Little arched lights above the transom.
    const n = Math.max(1, Math.round((s1 - s0) / 0.72)), g = (s1 - s0) / n;
    for (let q = 0; q < n; q++) face(m.card, f, arch(s0 + (q + 0.5) * g, g / 2 - 0.05, 3.38, 3.85, 6), [], -0.43, col.pane);
  });
  const board = oblong(a, 4.42, b, Z.shop - 0.28);
  block(m.card, f, board, -0.45, 0.04, col.signs[(i * 3 + Math.round(f.o[1])) % 5 < 0 ? 0 : (i * 3 + Math.abs(Math.round(f.o[1]))) % 5]);
  outline(m.ink, f, board, 0.045);
  const mid: Frame = { ...f, o: at(f, (a + b) / 2, 0).slice(0, 2) as Pt };
  if (b - a > 1.6) boards.push({ row: STREET, turn: [false, false], f: { ...mid, w: b - a }, at: at(mid, 0, 0, -2.4).slice(0, 2) as Pt });
}

/** A bay of the Kirkgate end with a plain way in, where the other bays have a shop. */
function gateway(f: Wall) {
  const w = f.w / 2, hole = oblong(-1.9, -1.9, 1.9, 3.75);
  face(m.card, f, oblong(-w, -2, w, Z.shop - 0.2), [hole], 0, col.stone);
  sides(m.card, f, hole, -0.9, 0, col.granite, true);
  outline(m.ink, f, hole, 0.01);
  for (const sg of [-1, 1]) block(m.card, f, oblong(Math.min(sg * 1.95, sg * 2.5), -2, Math.max(sg * 1.95, sg * 2.5), 4.1), 0, 0.12, col.granite);
  block(m.card, f, oblong(-2.7, 4.1, 2.7, 4.75), 0, 0.2, col.trim);
  outline(m.ink, f, oblong(-2.7, 4.1, 2.7, 4.75), 0.205);
}

function pilaster(f: Frame, s: number, z0: number, z1: number, half = 0.14) {
  block(m.card, f, oblong(s - half, z0, s + half, z1), 0, 0.1, col.trim);
  block(m.card, f, oblong(s - half - 0.05, z1 - 0.25, s + half + 0.05, z1), 0, 0.16, col.trim);
}
function column(f: Frame, s: number, z0: number, z1: number, r = 0.15) {
  const p = at(f, s, 0, r * 0.7).slice(0, 2) as Pt;
  drum(m.card, p, f.z + z0, f.z + z0 + 0.15, r * 1.4, r * 1.25, col.trim, 8);
  drum(m.card, p, f.z + z0 + 0.15, f.z + z1 - 0.2, r, r * 0.85, col.trim, 8);
  drum(m.card, p, f.z + z1 - 0.2, f.z + z1, r * 0.9, r * 1.5, col.trim, 8);
}
function curl(f: Frame, s: number, z: number, r: number, sg: number, d = 0.012) {
  outline(m.fine, f, Array.from({ length: 12 }, (_, k): P2 => { const a = sg * k * 0.75 + (sg > 0 ? 0 : Math.PI), q = r * (1 - k / 14); return [s + q * Math.cos(a), z + q * Math.sin(a)]; }), d, false);
}

// --- Roofline ----------------------------------------------------------------

/** Flemish gable: scrolls stepping up to a little pediment. */
function gable(f: Frame, half: number, three: boolean, high = 1) {
  const k = half / 2.5, side: P2[] = [[2.5, 0], [2.5, 1.0], [2.05, 1.25], [2.1, 1.75], [1.75, 2.05], [1.45, 2.15], [1.45, 2.95], [1.08, 3.2], [1.12, 3.65], [0.72, 3.95], [0.62, 4.4], [0.3, 4.75], [0, 4.95]];
  const right = side.map(([s, z]): P2 => [s * k, Z.eaves + z * high]), shape = [...right, ...right.slice(0, -1).reverse().map(([s, z]): P2 => [-s, z])];
  block(m.card, f, shape, -0.55, 0.12, col.stone, true);
  outline(m.ink, f, shape, 0.125);
  const y = Z.eaves;
  if (three) for (const s of [-0.8, 0, 0.8]) dummy(f, arch(s, 0.3, y + 0.75, y + 1.7, 6));
  else dummy(f, oblong(-0.5 * k, y + 0.6, 0.5 * k, y + 1.75));
  outline(m.ink, f, [[-1.4 * k, y + 2.2 * high], [1.4 * k, y + 2.2 * high]], 0.13, false);
  block(m.card, f, arch(0, 0.32 * k, y + 2.55 * high, y + 3.2 * high, 8), 0.1, 0.2, col.carved);
  outline(m.ink, f, arch(0, 0.32 * k, y + 2.55 * high, y + 3.2 * high, 8), 0.21);
  for (const sg of [-1, 1]) {
    for (const [s, z, r] of [[2.05, 1.45, 0.34], [1.42, 2.55, 0.36], [1.02, 3.42, 0.26]]) {
      const c = disc(sg * s * k, y + z * high, r * k, 10);
      block(m.card, f, c, -0.3, 0.24, col.carved);
      outline(m.ink, f, c, 0.245);
      curl(f, sg * s * k, y + z * high, r * k * 0.8, sg, 0.25);
    }
    urn(at(f, sg * (half + 0.02), 0, -0.2).slice(0, 2) as Pt, base + Z.eaves, 0.24);
  }
  finial(at(f, 0, 0, -0.2).slice(0, 2) as Pt, base + y + 4.85 * high, 0.9, 0.16);
}
/** A window that is only painted on: enough for the attic. */
function dummy(f: Frame, r: P2[]) {
  face(m.card, f, r, [], 0.13, col.pane);
  outline(m.ink, f, r, 0.135);
  const s = r.map((p) => p[0]), z = r.map((p) => p[1]), c = (Math.min(...s) + Math.max(...s)) / 2;
  face(m.card, f, oblong(c - 0.025, Math.min(...z), c + 0.025, Math.max(...z)), [], 0.135, col.sash);
  const h = (Math.min(...z) + Math.max(...z)) / 2;
  face(m.card, f, oblong(Math.min(...s), h - 0.025, Math.max(...s), h + 0.025), [], 0.135, col.sash);
}
const urn = (p: Pt, z: number, r: number) => {
  block4(p, z, z + 0.9, r);
  turned(m.card, p, z + 0.9, [[r * 0.5, 0], [r * 1.05, 0.25], [r * 0.9, 0.45], [r * 0.3, 0.6], [0.02, 0.95]], col.carved, 8);
};
const block4 = (p: Pt, z0: number, z1: number, r: number) => { turned(m.card, p, z0, [[r * 1.41, 0], [r * 1.41, z1 - z0 - 0.1], [r * 1.7, z1 - z0 - 0.1], [r * 1.7, z1 - z0]], col.trim, 4, m.ink, [2], false, Math.PI / 4); };
function finial(p: Pt, z: number, h: number, r: number, c = col.lead) {
  turned(m.card, p, z, [[r, 0], [r * 0.5, h * 0.18], [r * 1.05, h * 0.3], [r * 0.4, h * 0.42], [r * 0.6, h * 0.5], [r * 0.18, h * 0.62], [0.015, h]], c, 6);
}

function attic(f: Wall, kind: Bay, i: number, count: number) {
  const p = (s: number, d: number) => at(f, s, 0, d).slice(0, 2) as Pt;
  if (kind === "gable" || kind === "entry") {
    gable(f, Math.min(2.45, f.w / 2 - 0.25), kind === "entry");
    // Behind: slate spires at the ends of the front, railed French roofs along it.
    if (i === 0 || i === count - 1) {
      turned(m.card, p(0, -4.2), base + Z.eaves, [[2.9, 0], [2.7, 0.6], [0.28, 6.6]], col.slate, 4, m.ink, [0, 1], true, turnOf(f));
      finial(p(0, -4.2), base + Z.eaves + 6.5, 2.3, 0.3);
    } else if (kind === "gable") {
      const c = p(0, -4.4), twist = turnOf(f);
      turned(m.card, c, base + Z.eaves, [[3.6, 0], [2.7, 3], [2.3, 5.4], [2.55, 5.4], [2.55, 5.65]], col.slate, 4, m.ink, [0, 2, 3, 4], true, twist);
      for (let q = 0; q < 4; q++) {
        const a = twist + (q * Math.PI) / 2, b = a + Math.PI / 2, e: Pt = [c[0] + 2.35 * Math.cos(a), c[1] + 2.35 * Math.sin(a)], g: Pt = [c[0] + 2.35 * Math.cos(b), c[1] + 2.35 * Math.sin(b)];
        finial(e, base + Z.eaves + 5.6, 2.6, 0.2);
        for (let k = 1; k < 9; k++) { const x: Pt = [e[0] + ((g[0] - e[0]) * k) / 9, e[1] + ((g[1] - e[1]) * k) / 9]; m.ink.line([...x, base + Z.eaves + 5.65], [...x, base + Z.eaves + 6.3]); }
        m.ink.line([...e, base + Z.eaves + 6.3], [...g, base + Z.eaves + 6.3]);
      }
    }
    return;
  }
  // White three-light dormer on the slate.
  const d = -1.35, z = Z.eaves + 0.75, h = 1.25, half = 1.25;
  const back: Frame = { ...f, o: p(0, d) };
  block(m.card, back, oblong(-half, z - 0.3, half, z + h), -2.2, 0, col.sash);
  for (const s of [-0.78, 0, 0.78]) { const r = oblong(s - 0.3, z, s + 0.3, z + h - 0.2); face(m.card, back, r, [], 0.01, col.pane); outline(m.ink, back, r, 0.015); }
  const head: P2[] = [[half + 0.15, z + h], ...Array.from({ length: 9 }, (_, k): P2 => { const x = 1 - k / 4; return [x * (half + 0.15), z + h + 0.12 + 0.42 * (1 - x * x)]; }), [-half - 0.15, z + h]];
  block(m.card, back, head, -2.4, 0.14, col.sash);
  outline(m.ink, back, head, 0.145);
  // Chimney stacks on the joins, in pairs.
  if (count > 6 && (i === 1 || i === 2 || i === 8 || i === 9)) {
    const sg = i < 5 ? 1 : -1, c: Frame = { ...f, o: p(sg * (f.w / 2), -5.4) };
    block(m.card, c, oblong(-0.55, Z.eaves, 0.55, 23.3), -1.5, 1.5, col.stone, true);
    block(m.card, c, oblong(-0.75, 23.3, 0.75, 23.65), -1.7, 1.7, col.trim, true);
    outline(m.ink, c, oblong(-0.75, 23.3, 0.75, 23.65), 1.71);
    m.card.cap([[[-0.75, -1.7], [-0.75, 1.7], [0.75, 1.7], [0.75, -1.7]].map(([s, q]) => at(c, s, 0, q).slice(0, 2) as Pt)], base + 23.65, col.trim);
    for (const q of [-1, -0.33, 0.33, 1]) drum(m.card, at(c, 0, 0, q).slice(0, 2) as Pt, base + 23.65, base + 24.2, 0.17, 0.13, col.carved, 8);
  }
}
/** The angle that squares a four-sided solid with a wall. */
const turnOf = (f: Frame) => Math.atan2(f.t[1], f.t[0]) + Math.PI / 4;

/** Stone belfry with a little ogee dome, over each end bay. */
function turret(f: Wall) {
  const c = at(f, 0, 0, -TOWER / 2 + 0.1).slice(0, 2) as Pt, z = base + Z.eaves, a = turnOf(f);
  m.card.cap([[[-2.2, -5], [2.2, -5], [2.2, 0.3], [-2.2, 0.3]].map(([s, d]) => at(f, s, 0, d).slice(0, 2) as Pt)], z + 0.03, col.flat);
  turned(m.card, c, z, [[2.95, 0], [2.95, 0.5], [2.7, 0.6], [2.7, 1.1]], col.stone, 4, m.ink, [1, 3], false, a);
  // Eight sides, four of them open.
  const R = 1.95, ring = Array.from({ length: 8 }, (_, i): Pt => [c[0] + R * Math.cos(a + ((i - 0.5) * Math.PI) / 4 + Math.PI / 4), c[1] + R * Math.sin(a + ((i - 0.5) * Math.PI) / 4 + Math.PI / 4)]);
  ring.forEach((p, i) => {
    const g = wall(p, ring[(i + 1) % 8], z), h = g.w / 2, hole = arch(0, 0.42, 1.55, 3.0, 8);
    face(m.card, g, oblong(-h, 1.1, h, 4.2), i % 2 === 0 ? [hole] : [], 0, col.stone);
    if (i % 2 === 0) {
      sides(m.card, g, hole, -0.5, 0, col.trim, true);
      face(m.card, g, hole, [], -0.5, col.dark);
      outline(m.ink, g, hole, 0.01);
    } else { // a carved figure on the closed sides
      drum(m.card, at(g, 0, 0, 0.12).slice(0, 2) as Pt, z + 1.5, z + 2.9, 0.22, 0.3, col.carved, 8);
      drum(m.card, at(g, 0, 0, 0.12).slice(0, 2) as Pt, z + 2.9, z + 3.35, 0.17, 0.14, col.carved, 8);
    }
    drum(m.card, p, z + 1.1, z + 4.2, 0.2, 0.17, col.trim, 8);
  });
  const twist = a + Math.PI / 8;
  turned(m.card, c, z + 4.2, [[2.1, 0], [2.4, 0.15], [2.4, 0.4], [1.95, 0.45], [1.98, 0.9], [1.8, 1.7], [1.35, 2.5], [0.75, 3.05], [0.5, 3.3], [0.62, 3.4], [0.62, 3.5], [0.36, 3.6], [0.36, 4.2], [0.52, 4.3], [0.3, 4.6], [0.12, 4.75]], col.stone, 8, m.ink, [1, 2, 4, 9, 13], true, twist);
  finial(c, z + 8.9, 2.4, 0.2);
}

/** The big lead domes, one behind each corner. */
function dome(c: Pt) {
  const z = base + Z.eaves, twist = Math.PI / 8;
  turned(m.card, c, base, [[4.5, 11.2], [4.5, Z.eaves]], col.stone, 8); // from just above the glass of the hall
  turned(m.card, c, z, [[5.5, 0], [4.75, 1.5], [4.75, 1.9]], col.slate, 8, m.ink, [0, 1], true, twist);
  const R = 4.6, ring = Array.from({ length: 8 }, (_, i): Pt => [c[0] + R * Math.cos((i * Math.PI) / 4 + twist), c[1] + R * Math.sin((i * Math.PI) / 4 + twist)]);
  ring.forEach((p, i) => {
    const g = wall(p, ring[(i + 1) % 8], z), h = g.w / 2, hole = arch(0, 1.15, 2.75, 3.1, 10);
    face(m.card, g, oblong(-h, 1.9, h, 4.7), [hole], 0, col.lead);
    window(g, hole, 1.15, 3.1, [-0.58, 0, 0.58], [3.1, 3.7]);
    drum(m.card, p, z + 1.9, z + 4.7, 0.34, 0.26, col.lead, 8);
    turned(m.card, p, z + 4.7, [[0.3, 0], [0.34, 0.25], [0.05, 0.7]], col.lead, 6);
  });
  const shell: [number, number][] = [[4.75, 4.65], [4.85, 4.8], [4.4, 4.95], ...Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 8) * 1.32; return [4.35 * Math.cos(a), 5 + 5.4 * Math.sin(a)]; })];
  turned(m.card, c, z, shell, col.lead, 24, m.ink, [0, 1], false, twist);
  // Standing seams.
  for (let i = 0; i < 24; i++) for (let j = 3; j < shell.length; j++) {
    const a = (i / 24) * 2 * Math.PI + twist, [r0, z0] = shell[j - 1], [r1, z1] = shell[j];
    m.fine.line([c[0] + r0 * Math.cos(a), c[1] + r0 * Math.sin(a), z + z0], [c[0] + r1 * Math.cos(a), c[1] + r1 * Math.sin(a), z + z1]);
  }
  turned(m.card, c, z + 10.1, [[1.35, 0], [1.35, 0.25], [0.8, 0.3], [0.8, 1.35], [1.2, 1.45], [1.2, 1.6], [1.0, 1.75], [0.65, 2.25], [0.15, 2.5]], col.lead, 12, m.ink, [1, 4, 5], false, 0);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; drum(m.card, [c[0] + 1.05 * Math.cos(a), c[1] + 1.05 * Math.sin(a)], z + 10.35, z + 11.55, 0.13, 0.11, col.lead, 6); }
  finial(c, z + 12.5, 3.1, 0.28);
}

function steeple() {
  const z = base + Z.eaves, p = STEEPLE;
  turned(m.card, p, z, [[2.1, 0], [1.75, 3.6], [1.5, 6.2], [1.75, 6.35], [1.75, 6.6]], col.stone, 8, m.ink, [1, 2, 3, 4], true);
  let y = 6.6;
  for (const [r, h] of [[1.3, 3.4], [0.95, 2.7]]) {
    turned(m.card, p, z + y, [[r * 0.55, 0], [r * 0.55, h]], col.lead, 8);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; drum(m.card, [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)], z + y, z + y + h, 0.15 * r, 0.12 * r, col.lead, 6); }
    turned(m.card, p, z + y + h, [[r * 1.1, 0], [r * 1.35, 0.15], [r * 1.35, 0.4], [r * 1.05, 0.5]], col.lead, 8, m.ink, [0, 1, 2]);
    y += h + 0.5;
  }
  turned(m.card, p, z + y, [[0.95, 0], [0.9, 0.35], [0.55, 0.9], [0.32, 1.5], [0.42, 1.65], [0.25, 1.85], [0.18, 2.5]], col.lead, 8, m.ink, [0, 4], true);
  finial(p, z + y + 2.4, 1.9, 0.2);
}

/** The lantern of the octagon, from outside. The rest of the glass roof is in hall1904.ts. */
function lantern() {
  const c: Pt = [99, -21];
  turned(m.glass, c, base + 14.5, [[8, 0], [2.6, 4]], col.white, 8, m.ink, [0, 1], true);
  turned(m.card, c, base + 18.5, [[2.4, 0], [2.4, 1.1], [2.8, 1.15], [0.1, 2.5]], col.lead, 8, m.ink, [1, 2], true);
}

// --- Corners -----------------------------------------------------------------

/**
 * The recessed corner between two turrets. `t1` ends the front `a`; `t2` starts the front `b`.
 * d1 and d2 are how far each turret stands proud, `mid` is the width of the entrance bay.
 */
function corner(t1: Pt, a: Frame, d1: number, t2: Pt, b: Frame, d2: number, mid: number, out: number) {
  const r1: Pt = [t1[0] - a.n[0] * d1, t1[1] - a.n[1] * d1], r2: Pt = [t2[0] - b.n[0] * d2, t2[1] - b.n[1] * d2];
  const chord = wall(r1, r2, base), cants = chord.w - mid > 1.5;
  const c1 = at(chord, -mid / 2, 0, out).slice(0, 2) as Pt, c2 = at(chord, mid / 2, 0, out).slice(0, 2) as Pt;
  const line: Pt[] = cants ? [r1, c1, c2, r2] : [r1, r2];
  const centre = cants ? wall(c1, c2, base) : chord;

  // Shops fill the angle on each side of the way in, with a railed terrace on top.
  const mouth = wall(t1, t2, base), H = Z.shop + 0.3, gap = 2.35, back = centre.o;
  const near = (s: number, d: number) => at(mouth, s, 0, d).slice(0, 2) as Pt;
  const bulge = 0.9, door = (back[0] - mouth.o[0]) * mouth.t[0] + (back[1] - mouth.o[1]) * mouth.t[1];
  const shops: Poly[] = [
    [[t1, near(-mouth.w / 2 + 1.1, bulge), near(door - gap, bulge), at(centre, -gap, 0, -0.1).slice(0, 2) as Pt, ...(cants ? [c1] : []), r1]],
    [[near(door + gap, bulge), near(mouth.w / 2 - 1.1, bulge), t2, r2, ...(cants ? [c2] : []), at(centre, gap, 0, -0.1).slice(0, 2) as Pt]],
  ];
  return {
    line, shops, centre,
    build(roman: Font) {
      const faces = [t1, ...line, t2];
      for (let i = 0; i < faces.length - 1; i++) {
        const f = wall(faces[i], faces[i + 1], base);
        const main = Math.hypot(f.o[0] - centre.o[0], f.o[1] - centre.o[1]) < 0.1;
        storeys(f, main ? "splay" : "cant", 3);
        if (main) { gable(f, 2.45, false); sign(f, roman); }
      }
      m.card.cap([[t1, ...line, t2, [chord.o[0] - chord.n[0] * 6, chord.o[1] - chord.n[1] * 6]]], base + Z.eaves + 0.04, col.flat);
      shops.forEach(([ring], k) => {
        const front = k ? [0, 1] : [0, 1, 2], fronts = k ? [ring.length - 1, ...front] : front;
        for (const i of fronts) {
          const f = wall(ring[i], ring[(i + 1) % ring.length], base);
          if (f.w > 1.6) shopfront(f, i + k * 2);
          else face(m.card, f, oblong(-f.w / 2, -2, f.w / 2, Z.shop), [], -0.06, col.granite);
          run(m.card, f, -f.w / 2, f.w / 2, [[0, Z.shop - 0.3], [0.3, Z.shop - 0.15], [0.3, H], [-0.3, H]], col.trim, m.ink, false);
          // Balustrade.
          for (let s = -f.w / 2 + 0.15; s < f.w / 2; s += 0.3) drum(m.card, at(f, s, 0, -0.1).slice(0, 2) as Pt, base + H, base + H + 0.7, 0.08, 0.06, col.trim, 6);
          block(m.card, f, oblong(-f.w / 2, H + 0.7, f.w / 2, H + 0.88), -0.25, 0.06, col.trim, true);
          run(m.card, f, -f.w / 2, f.w / 2, [[0.06, H + 0.88], [-0.25, H + 0.88]], col.trim, m.ink, false);
        }
        m.card.cap([ring], base + H - 0.03, col.flat);
      });
    },
  };
}

/** White letters round the entrance arch. */
function sign(f: Frame, font: Font) {
  const put = (c: string, size: number, s: number, z: number, turn: number) => {
    for (const shape of font.generateShapes(c, size)) {
      const { shape: o, holes } = shape.extractPoints(5), wide = Math.max(...o.map((p) => p.x)) / 2;
      const move = (r: { x: number; y: number }[]) => r.map(({ x, y }): P2 => [s + (x - wide) * Math.cos(turn) - y * Math.sin(turn), z + (x - wide) * Math.sin(turn) + y * Math.cos(turn)]);
      face(m.card, f, move(o), holes.map(move), -0.55, col.sash);
    }
  };
  [..."LEEDS CITY"].forEach((c, i) => { const a = Math.PI * (0.93 - (i / 9) * 0.86); if (c !== " ") put(c, 0.56, 1.42 * Math.cos(a), 6.75 + 1.42 * Math.sin(a), a - Math.PI / 2); });
  [..."MARKETS"].forEach((c, i) => put(c, 0.62, (i - 3) * 0.49, 5.85, 0));
}
