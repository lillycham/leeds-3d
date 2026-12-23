// Market stalls. The names and the places come from the map. The sizes, the colours and what is on the counters are guesses.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { Letters } from "../city/letters.ts";
import type { Sheet } from "../city/mesh.ts";
import type { Poly, Pt, Shop } from "../city/types.ts";
import { arch, at, block, drum, face, type Frame, oblong, outline, type P2, run, turned, wall } from "./kit.ts";

export type Sheets = { card: Sheet; ink: Sheet; near: Sheet; fine: Sheet; glass: Sheet };
type Side = "s" | "e" | "n" | "w";
/** A straight row of units, as an oblong on the plan of its hall. An island is one shop, open on every side. */
export type Row = { box: [a0: number, b0: number, a1: number, b1: number]; open: Side[]; unit: number; style: "old" | "block" | "kiosk"; island?: boolean; /** Set into a wall, so only its front shows. */ flush?: boolean };
export type Slot = { row: Row; f: Frame & { w: number }; at: Pt; shop?: Shop; /** Whether the next side of the row is open too, at the left and the right end. */ turn: [boolean, boolean] };

const col = {
  dark: new Color("#857d70"), inside: new Color("#cfc5b1"), cream: new Color("#f7f1e1"), ink: new Color("#4a4036"), gold: new Color("#cda85c"),  counter: new Color("#e6dbc4"),
  roof: new Color("#d9cfba"), brick: new Color("#d9b9a0"), trim: new Color("#efe6d2"), pane: new Color("#a3aca6"), green: new Color("#4f6b58"), steel: new Color("#c9ccca"), ice: new Color("#e8eff0"),
};
const PAINT = ["#4f6b58", "#4a5f86", "#9c5248", "#e9dfc8", "#7d6a94", "#b08a4c", "#5f7f86", "#8a4f5c"].map((c) => new Color(c));
const SHUTTERS = ["#aeb3b1", "#9fb0a4", "#a3adbd", "#d3cbb8", "#b9a49a"].map((c) => new Color(c));
const BRIGHT = ["#c9973f", "#b7604a", "#5c8aa0", "#5b7f5e", "#a4567c", "#d8c25e"].map((c) => new Color(c));
const set = (...c: string[]) => c.map((x) => new Color(x));
/** What each kind of stall sells, as colours. */
const GOODS = {
  fruit: set("#d98a45", "#b9c06a", "#c25b4c", "#e3c65c", "#7f9a5a", "#a8506a", "#c9b06a"), fish: set("#b8c4c8", "#c9a39a", "#9fb0b6", "#d9b8a8"), meat: set("#b8625a", "#c97f73", "#9c4f4a", "#d8a398"),
  bread: set("#cfa269", "#b98a54", "#dcb983", "#a8784a"), flowers: set("#c9707f", "#e0b04f", "#b58fc0", "#e6e0cf", "#d88a5a"), cloth: set("#6f86a3", "#b56d62", "#c9b27a", "#7f9478", "#8f6f8f", "#d8cdb8", "#5f6b70"),
  sweets: set("#d9788a", "#8fb3a8", "#e3c65c", "#b58fc0", "#d98a45"), other: set("#8593a1", "#c2ab84", "#9d8377", "#a9b59c", "#d8cdb8"),
};
const kinds: [RegExp, keyof typeof GOODS][] = [[/greengrocer|farm|health/, "fruit"], [/seafood/, "fish"], [/butcher/, "meat"], [/bakery|deli|cafe|fast_food|restaurant|frozen/, "bread"], [/florist/, "flowers"], [/clothes|fabric|shoes|tailor|carpet|sewing/, "cloth"], [/confection|nuts|ice_cream|tea|gift|toys/, "sweets"]];
const sells = (kind: string) => kinds.find(([k]) => k.test(kind))?.[1] ?? "other";

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return (h >>> 0) / 2 ** 32; };
const flat = (f: Frame, s: number, d = 0) => at(f, s, 0, d).slice(0, 2) as Pt;

/** Sets out the units of every row. */
export function slots(rows: Row[], plan: (a: number, b: number) => Pt): Slot[] {
  const ROUND: Side[] = ["s", "e", "n", "w"];
  return rows.flatMap((row) => {
    const [a0, b0, a1, b1] = row.box, ends: Record<Side, [Pt, Pt]> = { s: [plan(a0, b0), plan(a1, b0)], e: [plan(a1, b0), plan(a1, b1)], n: [plan(a1, b1), plan(a0, b1)], w: [plan(a0, b1), plan(a0, b0)] };
    return row.open.flatMap((side) => {
      const [p, q] = ends[side], whole = wall(p, q, 0), n = row.island ? 1 : Math.max(1, Math.round(whole.w / row.unit));
      return Array.from({ length: n }, (_, i): Slot => {
        const s = (k: number) => (k / n - 0.5) * whole.w, f = wall(flat(whole, s(i)), flat(whole, s(i + 1)), 0);
        const k = ROUND.indexOf(side), next = (d: number) => row.open.includes(ROUND[(k + d) % 4]);
        return { row, f, at: flat(f, 0, row.island ? 0 : -2.4), turn: [i === 0 && next(3), i === n - 1 && next(1)] };
      });
    });
  });
}

/** Gives each shop the closest free unit. Returns the shops that found none within reach. */
export function assign(all: Slot[], shops: Shop[], reach = 9): Shop[] {
  const pairs = shops.flatMap((shop) => all.map((slot) => ({ shop, slot, d: Math.hypot(slot.at[0] - shop.at[0], slot.at[1] - shop.at[1]) }))).filter((p) => p.d < reach).sort((p, q) => p.d - q.d);
  const done = new Set<Shop>();
  for (const { shop, slot } of pairs) if (!done.has(shop) && !slot.shop) { slot.shop = shop; done.add(shop); }
  // The other sides of an island belong to the same shop.
  for (const s of all) if (s.row.island && !s.shop) { const by = all.find((o) => o.row === s.row && o.shop); if (by) s.shop = by.shop; }
  return shops.filter((s) => !done.has(s));
}

/** Draws the rows, and returns their outlines for the walker. */
export function stalls(m: Sheets, all: Slot[], plan: (a: number, b: number) => Pt, ground: Height, letters: Letters): Poly[] {
  const solids: Poly[] = [];
  for (const row of new Set(all.map((s) => s.row))) {
    const own = all.filter((s) => s.row === row), foot = (s: Slot) => ground(...flat(s.f, 0, 0.4)), high = row.style === "old" ? 3.55 : 3.35;
    const top = Math.max(...own.map(foot)) + high, [a0, b0, a1, b1] = row.box, ring = [plan(a0, b0), plan(a1, b0), plan(a1, b1), plan(a0, b1)];
    for (const s of own) unit(m, { ...s.f, z: foot(s) }, top - foot(s), s, letters);
    if (row.flush) continue;
    // Sides with nothing for sale.
    ring.forEach((p, i) => {
      const side = (["s", "e", "n", "w"] as const)[i], q = ring[(i + 1) % 4];
      if (row.open.includes(side)) return;
      const z = ground(...p), f = wall(p, q, z);
      face(m.card, f, oblong(-f.w / 2, -1, f.w / 2, top - z), [], 0, row.style === "block" ? col.brick : col.roof);
      m.ink.line([...p, z], [...p, top]);
    });
    m.card.cap([ring], top, col.roof);
    if (row.style === "old") hip(m, ring, top, PAINT[Math.floor(hash(own.find((s) => s.shop)?.shop!.name ?? `${ring[0]}`) * PAINT.length)]);
    const I = 0.3; // no room to stand between a counter and the solid part
    solids.push([[plan(a0 + I, b0 + I), plan(a1 - I, b0 + I), plan(a1 - I, b1 - I), plan(a0 + I, b1 - I)]]);
  }
  return solids;
}

/** The low roof of an old stall, with a ball on each corner. */
function hip(m: Sheets, ring: Pt[], z: number, c: Color) {
  const mid: Pt = [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2], up = ring.map((p): Pt => [mid[0] + (p[0] - mid[0]) * 0.55, mid[1] + (p[1] - mid[1]) * 0.55]), low = ring.map((p): Pt => [mid[0] + (p[0] - mid[0]) * 0.94, mid[1] + (p[1] - mid[1]) * 0.94]);
  low.forEach((p, i) => { const q = low[(i + 1) % 4], r = up[(i + 1) % 4], t = up[i]; m.card.tri([...p, z], [...q, z], [...r, z + 0.7], c); m.card.tri([...p, z], [...r, z + 0.7], [...t, z + 0.7], c); m.ink.line([...p, z], [...t, z + 0.7]); m.ink.line([...t, z + 0.7], [...r, z + 0.7]); });
  m.card.cap([up], z + 0.7, c);
  for (const p of low) turned(m.card, p, z, [[0.13, 0], [0.13, 0.16], [0.07, 0.2], [0.17, 0.34], [0.14, 0.5], [0, 0.58]], col.gold, 6);
}

/** One front: a counter with things on it under a painted sign, or a shutter. */
function unit(m: Sheets, f: Frame & { w: number }, H: number, { row, shop, turn }: Slot, letters: Letters) {
  const h = f.w / 2, k = hash(shop?.name ?? `${f.o}`), set = row.style === "kiosk" ? BRIGHT : PAINT, paint = set[Math.floor(k * set.length)], light = paint.getHSL({ h: 0, s: 0, l: 0 }).l > 0.42, D = 0.95, B = 2.5;
  const post = row.style === "old" ? 0.16 : 0.1, kind = sells(shop?.kind ?? ""), goods = GOODS[kind];
  if (!shop) {
    face(m.card, f, oblong(-h, -1, h, B), [], 0, SHUTTERS[Math.floor(k * 97) % SHUTTERS.length]);
    for (let z = 0.2; z < B; z += 0.26) m.fine.line(at(f, -h + post, z, 0.004), at(f, h - post, z, 0.004));
  } else {
    // The opening: back, cheeks and a ceiling.
    const q = (s: number, z: number, d: number) => at(f, s, z, d), quad = (a: number[], b: number[], c: number[], d: number[], c4: Color) => { m.card.tri(a, b, c, c4); m.card.tri(a, c, d, c4); };
    // At a corner between two open sides the panels meet on the slant.
    const l = -h + (turn[0] ? D : 0), r = h - (turn[1] ? D : 0);
    face(m.card, f, oblong(l, -1, r, B), [], -D, col.inside);
    quad(q(-h, -1, 0), q(l, -1, -D), q(l, B, -D), q(-h, B, 0), col.inside); quad(q(r, -1, -D), q(h, -1, 0), q(h, B, 0), q(r, B, -D), col.inside);
    quad(q(l, B, -D), q(r, B, -D), q(h, B, 0), q(-h, B, 0), col.inside);
    // Shelves at the back, with stock on them.
    if (kind !== "cloth" && kind !== "fish") for (const [j, z] of [1.25, 1.65, 2.05].entries()) {
      m.ink.line(q(l + 0.2, z, -D + 0.03), q(r - 0.2, z, -D + 0.03));
      const n = Math.floor((r - l - 0.6) / 0.34);
      for (let i = 0; i < n; i++) { const v = Math.abs(Math.sin(i * 12.9 + j * 78.2 + k * 43) * 43758) % 1; if (v < 0.25) continue; const s = l + 0.3 + (i + 0.5) * ((r - l - 0.6) / n), w = 0.06 + v * 0.07; face(m.near, f, oblong(s - w, z, s + w, z + 0.14 + v * 0.14), [], -D + 0.02, goods[Math.floor(v * 50) % goods.length]); }
    }
    if (kind === "cloth") hung(m, f, h, goods, k);
    else {
      const T = kind === "fish" ? 0.82 : 0.95;
      block(m.card, f, oblong(-h + 0.012, -1, h - 0.012, T), -0.6, 0, row.style === "kiosk" || !light ? paint : col.counter);
      outline(m.ink, f, oblong(-h, 0, h, T), 0.004);
      laid(m, f, turn[0] || turn[1] ? Math.max(0.5, h - 0.6) : h, T, kind, goods, k); // at a corner two counters meet
    }
  }
  // Sign, moulding, and a post at each end.
  block(m.card, f, oblong(-h, B, h, H - 0.18), 0, 0.09, shop ? paint : col.trim);
  outline(m.ink, f, oblong(-h, B, h, H - 0.18), 0.094);
  run(m.card, f, -h - 0.02, h + 0.02, [[0.02, H - 0.2], [0.2, H - 0.12], [0.2, H], [0, H]], row.style === "old" && !light ? paint : col.trim, m.ink);
  if (shop) letters.write(m.near, f, shop.name, h * 2 - 0.4, 0.42, (B + H - 0.18) / 2, 0.1, light ? col.ink : col.cream);
  if (row.style !== "old") return;
  for (const s of [-h + 0.09, h - 0.09]) {
    const p = flat(f, s, 0.04);
    drum(m.card, p, f.z - 0.5, f.z + 0.35, 0.12, 0.12, col.green, 6); drum(m.card, p, f.z + 0.35, f.z + B - 0.22, 0.08, 0.07, col.green, 6); drum(m.card, p, f.z + B - 0.22, f.z + B, 0.08, 0.14, col.gold, 6);
  }
}

/** Clothes and cloth, hung along the front. */
function hung(m: Sheets, f: Frame, h: number, goods: Color[], k: number) {
  const n = Math.floor((h * 2 - 0.4) / 0.42);
  for (let i = 0; i < n; i++) {
    const s = -h + 0.2 + (i + 0.5) * ((h * 2 - 0.4) / n), z = 0.75 + ((i * 7 + Math.floor(k * 10)) % 3) * 0.12, r: P2[] = [[s - 0.17, z], [s + 0.17, z], [s + 0.19, 1.75], [s + 0.06, 1.95], [s - 0.06, 1.95], [s - 0.19, 1.75]];
    const c = goods[(i * 3 + Math.floor(k * 20)) % goods.length];
    face(m.card, f, r, [], -0.2, c); face(m.card, f, r, [], -0.2, c, true);
    outline(m.fine, f, r, -0.196);
  }
  block(m.card, f, oblong(-h + 0.1, 1.98, h - 0.1, 2.02), -0.22, -0.18, col.steel, true);
}

/** Things set out on a counter. */
function laid(m: Sheets, f: Frame, h: number, z: number, kind: keyof typeof GOODS, goods: Color[], k: number) {
  const wide = h * 2 - 0.3, step = kind === "fruit" ? 0.55 : kind === "fish" ? 0.38 : 0.44, n = Math.max(1, Math.floor(wide / step)), pick = (i: number) => goods[(i * 5 + Math.floor(k * 30)) % goods.length];
  if (kind === "fish") block(m.near, f, oblong(-h + 0.1, z, h - 0.1, z + 0.06), -0.55, -0.05, col.ice);
  for (let i = 0; i < n; i++) {
    const s = -wide / 2 + (i + 0.5) * (wide / n), c = pick(i), q = (x: number, y: number, d: number) => at(f, s + x, z + y, d);
    if (kind === "fruit" || kind === "sweets" && i % 2) { // a heap in a crate
      const r = step * 0.44;
      block(m.near, f, oblong(s - r, z, s + r, z + 0.13), -0.54, -0.06, col.counter);
      // Six pieces of fruit, in two rows, a little higher at the back.
      for (const [j, d] of [-0.18, -0.4].entries()) for (const x of [-0.66, 0, 0.66]) turned(m.near, flat(f, s + x * r * 0.95, d), f.z + z + 0.06 + j * 0.07, [[0.05, 0], [0.095, 0.08], [0.05, 0.16], [0, 0.17]], c, 5);
    } else if (kind === "fish") {
      for (const d of [-0.18, -0.42]) { const p = [q(-0.15, 0.075, d), q(0, 0.075, d - 0.06), q(0.13, 0.075, d), q(0, 0.075, d + 0.06), q(0.2, 0.075, d - 0.05), q(0.2, 0.075, d + 0.05)]; m.near.tri(p[0], p[3], p[2], c); m.near.tri(p[0], p[2], p[1], c); m.near.tri(p[2], p[5], p[4], c); }
    } else if (kind === "flowers") {
      const p = flat(f, s, -0.3), y = f.z + z;
      drum(m.near, p, y, y + 0.22, 0.09, 0.12, col.steel, 6);
      turned(m.near, p, y + 0.22, [[0.1, 0], [0.2, 0.22], [0.14, 0.4], [0, 0.46]], c, 6);
    } else if (kind === "sweets") {
      const p = flat(f, s, -0.3), y = f.z + z;
      drum(m.near, p, y, y + 0.26, 0.12, 0.12, c, 6); drum(m.near, p, y + 0.26, y + 0.31, 0.08, 0.08, col.steel, 6);
    } else {
      const w = 0.13 + ((i * 3) % 4) * 0.02, t = kind === "bread" ? 0.13 : 0.12 + ((i * 5) % 3) * 0.1;
      block(m.near, f, oblong(s - w, z, s + w, z + t), -0.48, -0.12, c);
      quadTop(m, f, s, w, z + t, c);
    }
  }
}
const quadTop = (m: Sheets, f: Frame, s: number, w: number, z: number, c: Color) => { const p = [at(f, s - w, z, -0.12), at(f, s + w, z, -0.12), at(f, s + w, z, -0.48), at(f, s - w, z, -0.48)]; m.near.tri(p[0], p[1], p[2], c); m.near.tri(p[0], p[2], p[3], c); };

/** The upper floor of a row of block shops: brick, with round-headed windows. */
export function upstairs(m: Sheets, f: Frame & { w: number }, z0: number, z1: (s: number) => number) {
  const h = f.w / 2, n = Math.max(1, Math.round(f.w / 2.8)), w = f.w / n;
  for (let i = 0; i < n; i++) {
    const a = -h + i * w, b = a + w, c = (a + b) / 2, holes = arch(c, 0.45, z0 + 0.75, z0 + 1.55, 7);
    face(m.card, f, [[a, z0], [b, z0], [b, z1(b)], [a, z1(a)]], [], 0, col.brick);
    face(m.card, f, holes.map(([s, z]): P2 => [c + (s - c) * 1.3, z > z0 + 1 ? z + 0.1 : z - 0.08]), [], 0.015, col.trim);
    face(m.card, f, holes, [], 0.03, col.pane);
    outline(m.ink, f, holes, 0.034);
    m.fine.line(at(f, c, z0 + 0.75, 0.034), at(f, c, z0 + 2, 0.034));
  }
  m.ink.line(at(f, -h, z1(-h), 0.01), at(f, h, z1(h), 0.01));
}
