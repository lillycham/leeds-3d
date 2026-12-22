// Windows and shopfronts for every building without a model of its own.
// Known: the shop names and roughly where they are (OpenStreetMap), and the height of each wall (lidar).
// Known for some: storeys, bays and the kind of window (see bake/fronts.ts). Everything else here is a guess that suits the wall.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { arch, at, block, disc, face, type Frame, oblong, outline, type P2, run, sides, wall } from "../landmarks/kit.ts";
import { card, fineInk, ink, paper } from "../paper.ts";
import type { Height } from "./ground.ts";
import { Sheet } from "./mesh.ts";
import { big, type House, type Plots, type Unit } from "./plots.ts";
import { clear, type Clock, type Keep, trims } from "./trims.ts";
import type { Building, Pt, Windows } from "./types.ts";

const col = {
  pane: new Color("#a3aca6"), dark: new Color("#7f8783"), trim: new Color("#f1e8d3"), sill: new Color("#e6dbc2"), frame: new Color("#f6f0e0"),
  shade: new Color("#8d8a80"), door: new Color("#6e6a61"), cream: new Color("#f7f1e1"), ink: new Color("#4a4036"),
};
/** Fascia and joinery colours. A name always gets the same one, so a chain matches from street to street. */
const PAINT = ["#5e7468", "#4f6272", "#7a4e4a", "#b08a4c", "#54504a", "#8a7a5e", "#e9dfc8", "#6f8792", "#9b6a55", "#7d8a66", "#5a5566", "#c2a27e"].map((c) => new Color(c));
const AWNING = /^(cafe|coffee|greengrocer|butcher|florist|deli|bakery|tea|seafood|ice_cream)$/, PUB = /^(pub|bar)$/;
const SHOP = 3.9; // m from the pavement to the top of a shopfront

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return (h >>> 0) / 2 ** 32; };
const chance = (...k: number[]) => { const v = Math.sin(k.reduce((s, x, i) => s + x * [12.9898, 78.233, 37.719, 4.581][i], 0)) * 43758.5453; return v - Math.floor(v); };

/** Fronts are kept in squares, so that only those in view are drawn, and small parts only when near. */
const CHUNK = 80, NEAR = 130;
const sheets = () => ({ card: new Sheet(), ink: new Sheet(), near: new Sheet(), fine: new Sheet() });
type Sheets = ReturnType<typeof sheets>;
let m: Sheets = sheets();

export type Cover = (p: Pt, up: number) => boolean;

/** `covered` says whether a landmark already stands in front of a wall, `up` metres above the pavement. */
export function fronts(plots: Plots, height: Height, covered: Cover, font: Font) {
  const chunks = new Map<string, Sheets>(), letters = new Letters(font);
  const pick = (p: Pt) => { const key = p.map((v) => Math.floor(v / CHUNK)).join(); return chunks.get(key) ?? chunks.set(key, sheets()).get(key)!; };
  const own = new Map<Building, House[]>();
  for (const h of plots.houses) if (h.b.trims) { const l = own.get(h.b); if (l) l.push(h); else own.set(h.b, [h]); }
  const keep = new Map([...own].map(([b, houses]) => [b, clear(b, houses)]));
  for (const h of plots.houses) {
    m = pick(h.path.at((h.s0 + h.s1) / 2));
    house(h, keep.get(h.b) ?? [], plots, height, covered, letters);
  }
  const clocks: Clock[] = [];
  for (const [b, houses] of own) clocks.push(...trims(b, houses, plots, height, look(houses[0]).trim, pick));
  const group = new Group(), small: { at: Vector3; parts: Group }[] = [];
  for (const c of clocks) group.add(c.group);
  for (const [key, c] of chunks) {
    const body = new Mesh(c.card.mesh(), paper), parts = new Group(), near = new Mesh(c.near.mesh(), paper), [i, j] = key.split(",").map(Number);
    body.castShadow = body.receiveShadow = near.receiveShadow = true;
    parts.add(near, new LineSegments(c.ink.edges(), ink), new LineSegments(c.fine.edges(), fineInk));
    group.add(body, parts);
    small.push({ at: new Vector3((i + 0.5) * CHUNK, 10, -(j + 0.5) * CHUNK), parts });
  }
  return {
    group,
    update(camera: PerspectiveCamera, now: Date) {
      for (const c of clocks) c.set(now);
      const reach = NEAR / Math.tan((camera.fov * Math.PI) / 360) * 0.6 + CHUNK * 0.7;
      for (const s of small) s.parts.visible = camera.position.distanceTo(s.at) < reach;
    },
  };
}

type Look = { wall?: Color; trim: Color; windows: Windows; stone: boolean };

function look(h: House): Look {
  // One outline on the map is often a whole row, so each house in it gets a card of its own, unless we know what it is made of.
  const { b, seed, row } = h;
  const tint = new Color(card(row ? { ...b, seed, material: undefined } : b).wall), brick = tint.r - tint.b > 0.2 && tint.g < 0.55;
  const windows = b.windows ?? (b.use === "parking" ? "strip" : big(b) ? "wide" : (["sash", "sash", "sash", "pair", "round", "bay", "wide"] as const)[Math.floor(seed * 7)]);
  return { wall: row ? tint : undefined, trim: brick ? col.trim : tint.clone().lerp(col.cream, 0.55), windows, stone: !brick };
}

/** How far the real wall bulges past a straight line between two points on it. */
function bulge(h: House, s0: number, s1: number) {
  const f = h.path.wall(s0, s1, 0);
  let d = 0;
  for (const s of h.path.bends(s0, s1)) { const p = h.path.at(s); d = Math.max(d, (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]); }
  return d;
}

function house(h: House, keep: Keep[], plots: Plots, height: Height, covered: Cover, letters: Letters) {
  const wide = h.s1 - h.s0, mid = (h.s0 + h.s1) / 2, foot = (s: number) => height(...h.path.at(s, 0.5)), L = look(h);
  if (wide < 0.3) return;
  let head = foot(mid);
  if (h.street) {
    const shops = h.units.filter((u) => ground(h, u, plots, covered, foot, L, letters));
    head = Math.max(...(shops.length ? shops : [{ s0: h.s0, s1: h.s1 }]).map((u) => foot((u.s0 + u.s1) / 2))) + SHOP + 0.25;
  } else head = Math.max(foot(h.s0 + 0.5), foot(h.s1 - 0.5), head) + 0.6;
  if (L.wall) {
    const n = Math.ceil(wide / 0.6), marks = [...Array.from({ length: n + 1 }, (_, k) => h.s0 + (wide * k) / n), ...h.path.bends(h.s0, h.s1)].sort((a, b) => a - b);
    for (let k = 1; k < marks.length; k++) {
    const [s, t] = [marks[k - 1], marks[k]], c = (s + t) / 2;
    if (t - s < 1e-3) continue;
    const e = h.path.wall(s, t, 0), [a, b] = [-e.w / 2, e.w / 2].map((x) => at(e, x, 0, 0.012).slice(0, 2)), [p, q] = [s, t].map((x) => plots.top(h.b, h.path.at(x)) - 0.03);
    const under = Math.max(...[s, c, t].map((x) => plots.from(h.b, h.path.at(x, -0.4)))), z = under > -Infinity ? under : foot(c) - 1;
    if (Math.min(p, q) < z) continue;
    m.card.tri([...a, z], [...b, z], [...b, q], L.wall); m.card.tri([...a, z], [...b, q], [...a, p], L.wall);
    }
  }
  if (wide < 0.8) return;
  const room = h.top - head - (h.street ? 0.75 : 0.4);
  if (room < 2) return;
  // A storey count from a source holds unless the wall here is plainly a different height.
  const fit = Math.max(1, Math.round(room / (L.windows === "strip" ? 3 : 3.45))), said = h.b.levels ? h.b.levels - (h.street ? 1 : 0) : 0, n = said && room / said > 2.3 && room / said < 6 ? said : fit;
  upper(h, keep, plots, covered, foot, L, head, room, n);
  if (h.street && (wide > 3 || h.path.length < 2.5) && L.windows !== "strip") cornice(h, plots, covered, foot, L);
}

const SPACING: Record<Windows, number> = { sash: 2.3, pair: 3.3, round: 2.5, bay: 4.4, wide: 4, strip: 5.5, blank: Infinity };

function upper(h: House, keep: Keep[], plots: Plots, covered: Cover, foot: (s: number) => number, L: Look, head: number, room: number, n: number) {
  const wide = h.s1 - h.s0, back = !h.street, kind = back && L.windows !== "strip" && L.windows !== "blank" ? "sash" : L.windows;
  if (kind === "blank") {
    // Joints between the panels, so a wall with no windows still looks built.
    for (let s = h.s0; s < h.s1 - 1; s += 3) for (let z = head; z < h.top - 1; z += 2) { const f = h.path.wall(s, Math.min(h.s1, s + 3), 0); m.fine.line(at(f, -f.w / 2, z, 0.03), at(f, f.w / 2, z, 0.03)); m.fine.line(at(f, f.w / 2, z, 0.03), at(f, f.w / 2, Math.min(h.top, z + 2), 0.03)); }
    return;
  }
  const edge = Math.min(0.6, wide * 0.08), bays = Math.max(1, !back && h.b.bays && h.street!.name === h.b.main && wide / h.b.bays > 1.5 && wide / h.b.bays < 6 ? h.b.bays : Math.round((wide - edge * 2) / (SPACING[kind] * (back ? 1.5 : 1)))), w = (wide - edge * 2) / bays;
  // Storeys get lower towards the top.
  const share = Array.from({ length: n }, (_, i) => 1.12 - i * (n > 1 ? 0.24 / (n - 1) : 0)), sum = share.reduce((a, b) => a + b, 0);
  for (let i = 0; i < bays; i++) {
    const s = h.s0 + edge + (i + 0.5) * w, out = h.path.at(s, 0.7), next = plots.over(out), base = foot(s), from = Math.max(...[-0.6, 0, 0.6].map((e) => plots.from(h.b, h.path.at(s + e, -0.4))));
    if (back && chance(h.seed * 99, i) < 0.25) continue;
    let z = head;
    for (let k = 0; k < n; k++) {
      const tall = (room * share[k]) / sum, sill = z + tall * 0.2, lintel = z + tall * 0.86, big = Math.min(w * 0.42, 0.62);
      z += tall;
      if (next > sill - 0.3 || from > sill - 0.2 || covered(out, sill - base)) continue;
      if (tall < 1.6) continue;
      const half = kind === "wide" ? w / 2 - 0.35 : kind === "strip" ? w / 2 - 0.12 : kind === "bay" ? Math.min(1.25, w * 0.36) : kind === "pair" ? Math.min(big, (w / 2 - 0.25) / 1.8) : kind === "round" && w > 3 ? Math.min(w * 0.3, 1.1) : big;
      if (half < 0.25 || lintel + 0.2 > Math.min(...[-half, 0, half].map((e) => plots.top(h.b, h.path.at(s + e))))) continue;
      const [px, py] = h.path.at(s), reach = half * (kind === "pair" ? 1.9 : 1) + (kind === "bay" ? 0.4 : 0.15);
      if (keep.some((q) => Math.hypot(q.p[0] - px, q.p[1] - py) < q.r + reach)) continue;
      const f = h.path.wall(s - half, s + half, 0), d = bulge(h, s - half, s + half);
      if (kind === "strip") { opening(f, oblong(-half, sill - tall * 0.05, half, z - tall * 0.3), d, back, L, []); continue; }
      if (kind === "wide") { opening(f, oblong(-half, sill - 0.2, half, lintel), d, back, L, [-half / 3, half / 3]); continue; }
      if (kind === "bay" && k < n - 1) { oriel(f, half, sill, lintel, d, L, k === 0, k === n - 2); continue; }
      if (kind === "pair") for (const c of [-half * 0.95 - 0.1, half * 0.95 + 0.1]) opening(f, oblong(c - half * 0.85, sill, c + half * 0.85, lintel), d, back, L, [c]);
      else if (kind === "round") opening(f, arch(0, half, sill, lintel - half * 0.6, 6), d, back, L, [0]);
      else opening(f, oblong(-half, sill, half, lintel), d, back, L, [0]);
    }
  }
}

/** One window, drawn on the wall: a pale surround, the glass, a sill, and bars that show close up. */
function opening(f: Frame, r: P2[], d: number, back: boolean, L: Look, bars: number[]) {
  const zs = r.map((p) => p[1]), ss = r.map((p) => p[0]), lo = Math.min(...zs), hi = Math.max(...zs), a = Math.min(...ss), b = Math.max(...ss), c = (a + b) / 2;
  if (!back) face(m.card, f, r.map(([s, z]): P2 => [c + (s - c) * (1 + 0.26 / (b - a)), z > lo ? z + 0.16 : z]), [], d + 0.02, L.trim);
  face(m.card, f, r, [], d + 0.035, col.pane);
  outline(m.ink, f, r, d + 0.04);
  if (back) return;
  run(m.near, f, a - 0.16, b + 0.16, [[d, lo - 0.14], [d + 0.13, lo - 0.12], [d + 0.13, lo], [d, lo]], col.sill, undefined, false);
  m.fine.line(at(f, a, lo + (hi - lo) * 0.52, d + 0.04), at(f, b, lo + (hi - lo) * 0.52, d + 0.04));
  for (const s of bars) m.fine.line(at(f, s, lo, d + 0.04), at(f, s, hi, d + 0.04));
}

/** A bay window that stands out from the wall, one storey of it. */
function oriel(f: Frame, half: number, sill: number, lintel: number, d: number, L: Look, first: boolean, last: boolean) {
  const D = 0.6, z0 = first ? sill - 0.5 : sill - 0.95, z1 = lintel + 0.25, p: Pt[] = [[-half - 0.35, d], [-half + 0.25, d + D], [half - 0.25, d + D], [half + 0.35, d]];
  for (let i = 0; i < 3; i++) {
    const [a, b] = [p[i], p[i + 1]].map(([s, e]) => at(f, s, 0, e).slice(0, 2) as Pt), g = wall(a, b, 0), w = g.w / 2, r = oblong(-w + 0.1, sill, w - 0.1, lintel);
    face(m.card, g, oblong(-w, z0, w, z1), [], 0, L.trim);
    face(m.card, g, r, [], 0.015, col.pane);
    outline(m.ink, g, r, 0.02);
    m.ink.line(at(g, -w, z0), at(g, -w, z1)); m.ink.line(at(g, -w, z1), at(g, w, z1)); m.ink.line(at(g, -w, z0), at(g, w, z0));
  }
  const ring = p.map(([s, e]) => at(f, s, 0, e).slice(0, 2) as Pt);
  if (first) m.card.cap([ring], z0, L.trim, true);
  if (last) m.card.cap([ring], z1, L.trim);
}

/** A moulding along the top of the wall. */
function cornice(h: House, plots: Plots, covered: Cover, foot: (s: number) => number, L: Look) {
  const parts = Math.max(1, Math.round((h.s1 - h.s0) / 5)), w = (h.s1 - h.s0) / parts, z = h.top - 0.55;
  for (let i = 0; i < parts; i++) {
    const s0 = h.s0 + i * w, out = h.path.at(s0 + w / 2, 0.7);
    if (plots.over(out) > z || covered(out, z - foot(s0 + w / 2)) || Math.min(...[0, 0.5, 1].map((e) => plots.top(h.b, h.path.at(s0 + e * w)))) < z + 0.2) continue;
    run(m.card, h.path.wall(s0, s0 + w, z, bulge(h, s0, s0 + w)), -w / 2, w / 2, [[0, 0], [0.12, 0.1], [0.3, 0.28], [0.3, 0.42], [0, 0.46]], L.trim, m.ink, i === 0 || i === parts - 1);
  }
}

/** The ground floor of one unit. Returns false where there is no room for one. */
function ground(h: House, u: Unit, plots: Plots, covered: Cover, foot: (s: number) => number, L: Look, letters: Letters): boolean {
  const w = u.s1 - u.s0, s = (u.s0 + u.s1) / 2, z = foot(s), out = h.path.at(s, 0.7);
  if (u.open || w < 0.8 || plots.over(out) > z || covered(out, 1.2)) return false;
  const H = Math.min(SHOP, h.top - z - 0.1);
  if (H < 2.7) return false;
  const d = bulge(h, u.s0, u.s1), f: Frame = { ...h.path.wall(u.s0, u.s1, z) }, half = Math.hypot(...([0, 1].map((k) => h.path.at(u.s1)[k] - h.path.at(u.s0)[k]) as Pt)) / 2;
  f.o = [f.o[0] + f.n[0] * d, f.o[1] + f.n[1] * d];
  // Round a corner the front stands clear of the wall, so it needs sides.
  if (d > 0.08) block(m.card, f, oblong(-half, -1.2, half, H), -d - 0.3, 0.012, L.wall ?? L.trim);
  if (h.b.use === "parking" && !u.shop) { grille(f, half, H); return true; }
  // Not every ground floor is a shop, least of all on a side street.
  const main = /^(pedestrian|primary|secondary|tertiary|unclassified|residential)$/.test(h.street!.kind), dice = chance(h.seed * 77, u.s0);
  if (!u.shop && w > 1.8 && (h.b.shopless || dice < (h.b.trims ? 0 : main ? 0.3 : 0.6))) { plain(f, half, H, L); return true; }

  const k = hash(u.shop?.name ?? `${h.b.id}${u.s0.toFixed(1)}`), paint = PAINT[Math.floor(k * PAINT.length)], pub = PUB.test(u.shop?.kind ?? "");
  const painted = u.shop || dice > 0.72, side = hash(`${k}door`) > 0.5;
  const joinery = painted ? paint : L.stone ? L.trim : col.sill, top = H - 0.2, sign = top - 0.75, P = 0.22;
  face(m.card, f, oblong(-half, -1.2, half, top), [], 0.02, joinery);
  for (const e of [-half, half - P]) block(m.card, f, oblong(e, -1.2, e + P, sign), 0.02, 0.08, L.trim);
  // Glass, with a door at one side.
  const door = w > 2.8 ? (side ? half - P - 1.15 : -half + P + 0.15) : undefined, riser = pub ? 0.9 : 0.45;
  const glass: [number, number][] = door === undefined ? [[-half + P + 0.1, half - P - 0.1]] : door > 0 ? [[-half + P + 0.1, door - 0.15]] : [[door + 1.15, half - P - 0.1]];
  for (const [a, b] of glass) {
    if (b - a < 0.4) continue;
    const n = Math.max(1, Math.round((b - a) / (pub ? 0.9 : 1.6)));
    face(m.card, f, oblong(a, riser, b, sign - 0.12), [], 0.035, col.pane);
    outline(m.ink, f, oblong(a, riser, b, sign - 0.12), 0.04);
    for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; face(m.near, f, oblong(x - 0.04, riser, x + 0.04, sign - 0.12), [], 0.05, joinery); }
    m.fine.line(at(f, a, sign - 0.7, 0.045), at(f, b, sign - 0.7, 0.045));
  }
  if (door !== undefined) {
    face(m.card, f, oblong(door, 0, door + 1, sign - 0.12), [], 0.035, col.shade);
    face(m.near, f, oblong(door + 0.14, 0.75, door + 0.86, 2.1), [], 0.045, col.pane);
    outline(m.ink, f, oblong(door, 0, door + 1, sign - 0.12), 0.04);
  }
  // Fascia board and the moulding over it.
  block(m.card, f, oblong(-half + 0.02, sign, half - 0.02, top), 0.02, 0.16, painted ? paint : L.trim);
  m.ink.line(at(f, -half, sign, 0.165), at(f, half, sign, 0.165));
  run(m.card, f, -half, half, [[0.02, top], [0.28, top + 0.06], [0.28, top + 0.16], [0, top + 0.2]], L.trim, m.ink);
  if (!u.shop || u.quiet) return true;
  letters.write(m.near, f, u.shop.name, half * 2 - 0.5, half > 5 ? 0.58 : 0.5, (sign + top) / 2, 0.17, paint.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? col.ink : col.cream);
  if (AWNING.test(u.shop.kind) && hash(`${k}awning`) > 0.35) awning(f, half - 0.12, sign - 0.06, paint);
  if (pub) hanging(f, side ? half - 0.4 : -half + 0.4, top + 0.5, paint);
  return true;
}

/** Louvres along the ground floor of a car park. */
function grille(f: Frame, half: number, H: number) {
  const n = Math.max(1, Math.round(half / 1.6)), w = (half * 2) / n;
  for (let i = 0; i < n; i++) {
    const r = oblong(-half + i * w + 0.25, 0.9, -half + (i + 1) * w - 0.25, H - 0.9);
    face(m.card, f, r, [], 0.035, col.dark);
    outline(m.ink, f, r, 0.04);
    for (let z = 1.2; z < H - 1; z += 0.3) m.fine.line(at(f, r[0][0], z, 0.04), at(f, r[1][0], z, 0.04));
  }
}

/** A side street ground floor: a door and a few windows. */
function plain(f: Frame, half: number, H: number, L: Look) {
  const n = Math.max(1, Math.round((half * 2) / 2.6)), w = (half * 2) / n;
  for (let i = 0; i < n; i++) {
    const c = -half + (i + 0.5) * w, door = i === n - 1 && n > 1, r = oblong(c - 0.5, door ? 0 : 1, c + 0.5, Math.min(2.8, H - 0.3));
    face(m.card, f, oblong(c - 0.63, door ? 0 : 1, c + 0.63, Math.min(2.8, H - 0.3) + 0.16), [], 0.02, L.trim);
    face(m.card, f, r, [], 0.035, door ? col.shade : col.pane);
    outline(m.ink, f, r, 0.04);
  }
}

/** A striped cloth over the pavement. */
function awning(f: Frame, half: number, z: number, paint: Color) {
  const n = Math.max(4, Math.round((half * 2) / 0.45)), w = (half * 2) / n, D = 1.05, drop = 0.42;
  for (let i = 0; i < n; i++) {
    const a = -half + i * w, b = a + w, c = i % 2 ? col.cream : paint, p = [at(f, a, z, 0.09), at(f, b, z, 0.09), at(f, b, z - drop, D), at(f, a, z - drop, D)], q = [at(f, b, z - drop - 0.2, D), at(f, a, z - drop - 0.2, D)];
    m.card.tri(p[0], p[3], p[2], c); m.card.tri(p[0], p[2], p[1], c); m.card.tri(p[0], p[2], p[3], c); m.card.tri(p[0], p[1], p[2], c);
    m.card.tri(p[3], q[1], q[0], c); m.card.tri(p[3], q[0], p[2], c); m.card.tri(p[3], q[0], q[1], c); m.card.tri(p[3], p[2], q[0], c);
  }
  m.ink.line(at(f, -half, z - drop, D), at(f, half, z - drop, D)); m.ink.line(at(f, -half, z - drop - 0.2, D), at(f, half, z - drop - 0.2, D));
  for (const e of [-half, half]) m.ink.line(at(f, e, z, 0.09), at(f, e, z - drop, D));
}

/** A pub sign on a bracket, end-on to the wall. */
function hanging(f: Frame, s: number, z: number, paint: Color) {
  const g: Frame = { o: at(f, s, 0, 0.75).slice(0, 2) as Pt, t: f.n, n: [-f.t[0], -f.t[1]], z: f.z }, r = oblong(-0.42, z, 0.42, z + 1.05);
  block(m.card, g, r, -0.04, 0.04, paint, true);
  outline(m.ink, g, r, 0.045); outline(m.ink, g, r, -0.045);
  for (const [d, back] of [[0.05, false], [-0.05, true]] as const) face(m.near, g, disc(0, z + 0.52, 0.26, 12), [], d, col.cream, back);
  block(m.card, g, oblong(-0.75, z + 1.13, 0.5, z + 1.19), -0.03, 0.03, col.ink, true);
}

/** Words cut from card. Each letter is worked out once, since the same few come up thousands of times. */
class Letters {
  private made = new Map<string, { tris: P2[]; wide: number }>();
  private font: Font;
  constructor(font: Font) { this.font = font; }

  private glyph(ch: string) {
    let g = this.made.get(ch);
    if (g) return g;
    const flat = new Sheet(), tris: P2[] = [], F: Frame = { o: [0, 0], t: [1, 0], n: [0, -1], z: 0 };
    let wide = 0;
    for (const s of ch === " " ? [] : this.font.generateShapes(ch, 1)) {
      const { shape, holes } = s.extractPoints(3), p = (r: { x: number; y: number }[]) => r.map((q): P2 => [q.x, q.y]);
      face(flat, F, p(shape), holes.map(p), 0, col.ink);
      wide = Math.max(wide, ...shape.map((q) => q.x));
    }
    for (let i = 0; i < flat.pos.length; i += 3) tris.push([flat.pos[i], flat.pos[i + 1]]);
    this.made.set(ch, (g = { tris, wide: ch === " " ? 0.3 : wide + 0.09 }));
    return g;
  }

  /** Centres a line of words on the wall, no wider than `room`. */
  write(to: Sheet, f: Frame, text: string, room: number, size: number, z: number, d: number, c: Color) {
    const gs = [...text].map((ch) => this.glyph(ch)), long = gs.reduce((s, g) => s + g.wide, 0), k = Math.min(size, room / long);
    let x = (-long * k) / 2;
    for (const g of gs) {
      const p = g.tris.map(([s, y]) => at(f, x + s * k, z + (y - 0.33) * k, d));
      for (let i = 0; i < p.length; i += 3) to.tri(p[i], p[i + 1], p[i + 2], c);
      x += g.wide * k;
    }
  }
}

/** Looks up whether a landmark stands within reach of a point, from cuts through the landmarks at a few heights. */
export function cover(cuts: { up: number; lines: [Pt, Pt][] }[], reach = 0.75): Cover {
  const CELL = 4, maps = cuts.map(({ up, lines }) => {
    const cells = new Map<string, [Pt, Pt][]>();
    for (const l of lines) for (let i = Math.floor((Math.min(l[0][0], l[1][0]) - reach) / CELL); i <= Math.floor((Math.max(l[0][0], l[1][0]) + reach) / CELL); i++) for (let j = Math.floor((Math.min(l[0][1], l[1][1]) - reach) / CELL); j <= Math.floor((Math.max(l[0][1], l[1][1]) + reach) / CELL); j++) { const k = `${i},${j}`, c = cells.get(k); if (c) c.push(l); else cells.set(k, [l]); }
    return { up, cells };
  });
  return ([x, y], up) => {
    const near = maps.reduce((a, b) => (Math.abs(b.up - up) < Math.abs(a.up - up) ? b : a));
    return (near.cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []).some(([a, b]) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < reach;
    });
  };
}
