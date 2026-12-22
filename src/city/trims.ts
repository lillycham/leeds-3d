// What stands on top of a front, or sticks out of it: corner turrets, gables, and the Time Ball clock.
// Which buildings have them comes from sources (bake/fronts.json). Their sizes are guesses.
import { Color, type Group } from "three";
import { arch, at, block, clockHands, disc, face, type Frame, oblong, outline, type P2, Path, run, turned, wall } from "../landmarks/kit.ts";
import type { Height } from "./ground.ts";
import type { Sheet } from "./mesh.ts";
import type { House, Plots } from "./plots.ts";
import type { Building, Cap, Pt, Trim } from "./types.ts";

type Sheets = { card: Sheet; ink: Sheet; near: Sheet; fine: Sheet };
const lead = new Color("#a8b0ad"), slate = new Color("#9b9d98"), gold = new Color("#cda85c"), pane = new Color("#a3aca6"), cream = new Color("#f7f1e1"), black = new Color("#4a4036");

/** Radius and height, bottom to top, for a turret of radius 1. */
const CAPS: Record<Cap, [r: number, z: number][]> = {
  dome: [[1.12, 0], [1.02, 0.35], [0.86, 0.75], [0.58, 1.12], [0.22, 1.34], [0.2, 1.6], [0.3, 1.66], [0.05, 2.2], [0, 2.75]],
  cone: [[1.18, 0], [0.6, 1.4], [0, 2.9]],
  tent: [[1.2, 0], [0.78, 0.5], [0.42, 1.7], [0, 3.6]],
  globe: [[1.05, 0], [0.9, 0.25], [0.3, 0.4], [0.25, 0.6], [0.6, 0.85], [0.72, 1.2], [0.6, 1.55], [0.2, 1.8], [0, 1.85]],
};

export type Clock = { set(now: Date): void; group: Group };

/** The longest stretch of wall on a street, as one line. */
function front(houses: House[], street: string) {
  const spans = new Map<Path, { path: Path; s0: number; s1: number }>();
  for (const h of houses) if (h.street?.name === street) { const o = spans.get(h.path); if (o) { o.s0 = Math.min(o.s0, h.s0); o.s1 = Math.max(o.s1, h.s1); } else spans.set(h.path, { path: h.path, s0: h.s0, s1: h.s1 }); }
  return [...spans.values()].sort((p, q) => q.s1 - q.s0 - (p.s1 - p.s0))[0];
}

/** Where the walls must stay clear of windows, because a trim stands there. */
export type Keep = { p: Pt; r: number };
export function clear(b: Building, houses: House[]): Keep[] {
  const f = front(houses, b.main!);
  return (b.trims ?? []).flatMap((t): Keep[] => {
    if (t.kind === "turret") return [{ p: t.at, r: t.r }];
    if (t.kind === "ends" && f) return [f.s0 + t.r * 0.6, f.s1 - t.r * 0.6].map((s) => ({ p: f.path.at(s), r: t.r }));
    if (t.kind === "timeball" && f) return [{ p: f.path.at((f.s0 + f.s1) / 2), r: 1.1 }];
    return [];
  });
}

/** Adds the trims of one building. `pick` gives the sheets for the square that a point is in. */
export function trims(b: Building, houses: House[], plots: Plots, height: Height, trim: Color, pick: (p: Pt) => Sheets): Clock[] {
  const clocks: Clock[] = [];
  for (const t of b.trims ?? []) {
    if (t.kind === "turret") turret(pick(t.at), b, t.at, t.cap, t.r, plots, height, trim);
    if (t.kind === "ends") { const f = front(houses, b.main!); if (f) for (const s of [f.s0 + t.r * 0.6, f.s1 - t.r * 0.6]) turret(pick(f.path.at(s)), b, f.path.at(s), t.cap, t.r, plots, height, trim); }
    if (t.kind === "gables") { const f = front(houses, t.street); if (f) gables(f, t, b, plots, trim, pick); }
    if (t.kind === "timeball") { const f = front(houses, b.main!); if (f) clocks.push(...timeball(f, b, plots, height, trim, pick)); }
  }
  return clocks;
}

function turret(m: Sheets, b: Building, p: Pt, cap: Cap, r: number, plots: Plots, height: Height, trim: Color) {
  const N = 8, top = Math.max(...[0, 1, 2, 3].map((k) => plots.top(b, [p[0] + Math.cos(k * 1.57) * 1.5, p[1] + Math.sin(k * 1.57) * 1.5]))) + 0.5, foot = height(...p) + 4.6;
  if (top - foot < 2) return;
  // A corbel, the drum, a moulding, then the cap.
  turned(m.card, p, foot, [[0.15, -0.5], [r, 0.25], [r, top - foot], [r * 1.14, top - foot + 0.2], [r * 1.14, top - foot + 0.45]], trim, N, m.ink, [1, 3, 4]);
  turned(m.card, p, top + 0.45, CAPS[cap].map(([q, z]) => [q * r, z * r]), cap === "tent" || cap === "cone" ? slate : lead, N, m.ink, [0], true);
  // Slim windows in the sides that are clear of the building.
  const n = Math.max(1, Math.round((top - foot) / 3.4)), h = (top - foot) / n;
  for (let i = 0; i < N; i++) {
    const [u, v] = [i, i + 1].map((k): Pt => { const a = (k / N) * 2 * Math.PI + Math.PI / 8; return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]; }), f = wall(u, v, foot), w = f.w / 2 - 0.16;
    if (plots.over(at(f, 0, 0, 0.2).slice(0, 2) as Pt) > -Infinity) continue;
    for (let k = 0; k < n; k++) {
      const o = arch(0, w, k * h + h * 0.3, k * h + h * 0.82 - w, 5);
      face(m.card, f, o, [], 0.02, pane);
      outline(m.ink, f, o, 0.025);
    }
  }
}

function gables({ path, s0, s1 }: { path: Path; s0: number; s1: number }, t: Extract<Trim, { kind: "gables" }>, b: Building, plots: Plots, trim: Color, pick: (p: Pt) => Sheets) {
  const each = (s1 - s0) / t.n, w = Math.min(t.shape === "pediment" ? 8 : 5.5, each * 0.8), h = w / 2, tone = new Color(b.tint ?? "#d8b7a5");
  if (w < 1.8) return;
  for (let i = 0; i < t.n; i++) {
    const s = s0 + (i + 0.5) * each, m = pick(path.at(s)), z = Math.min(...Array.from({ length: 13 }, (_, k) => plots.top(b, path.at(s - h + (w * k) / 12)))) - 0.15;
    const f = path.wall(s - h, s + h, z), d = 0.06;
    const rise = w * { point: 0.62, curve: 0.66, pediment: 0.24 }[t.shape];
    const shape: P2[] = t.shape === "curve"
      ? [[-h, 0], [h, 0], [h, rise * 0.22], [h * 0.72, rise * 0.3], [h * 0.62, rise * 0.55], [h * 0.36, rise * 0.68], [h * 0.3, rise * 0.86], [0, rise], [-h * 0.3, rise * 0.86], [-h * 0.36, rise * 0.68], [-h * 0.62, rise * 0.55], [-h * 0.72, rise * 0.3], [-h, rise * 0.22]]
      : [[-h, 0], [h, 0], [h, 0.2], [0, rise], [-h, 0.2]];
    block(m.card, f, shape, -0.5, d, tone, true);
    // A pale coping along the slope, and a finial.
    for (let k = 2; k < shape.length; k++) { const [p, q] = [shape[k], shape[(k + 1) % shape.length]]; if (k < shape.length - 1) slab(m, f, p, q, d, trim); }
    outline(m.ink, f, shape, d + 0.004);
    if (t.shape === "pediment") { run(m.card, f, -h - 0.15, h + 0.15, [[0, -0.12], [0.26, 0], [0.26, 0.14], [0, 0.2]], trim, m.ink); continue; }
    turned(m.card, at(f, 0, 0, -0.2).slice(0, 2) as Pt, z + rise - 0.05, [[0.12, 0], [0.12, 0.25], [0.26, 0.42], [0.2, 0.62], [0, 0.95]], trim, 6);
    const win = w > 3.4 ? arch(0, w * 0.13, rise * 0.14, rise * 0.4, 6) : disc(0, rise * 0.4, w * 0.12, 12);
    face(m.card, f, win.map(([x, y]): P2 => [x * 1.35, (y - rise * 0.3) * 1.18 + rise * 0.3]), [], d + 0.015, trim);
    face(m.card, f, win, [], d + 0.03, pane);
    outline(m.ink, f, win, d + 0.035);
  }
}

/** A thin coping stone laid from p to q on the edge of a gable. */
function slab(m: Sheets, f: Frame, p: P2, q: P2, d: number, col: Color) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n: P2 = [((q[1] - p[1]) / l) * 0.14, (-(q[0] - p[0]) / l) * 0.14];
  block(m.card, f, [p, [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q], -0.56, d + 0.1, col, true);
}

/** Dyson's Time Ball Buildings: the clock in its pedimented case, the gold ball above, and the bracket clock next door. */
function timeball({ path, s0, s1 }: { path: Path; s0: number; s1: number }, b: Building, plots: Plots, height: Height, trim: Color, pick: (p: Pt) => Sheets): Clock[] {
  const s = (s0 + s1) / 2, p = path.at(s), m = pick(p), z = height(...path.at(s, 0.5)), f: Frame = { ...path.wall(s - 1.4, s + 1.4, z) }, top = plots.top(b, p) - z, c = top - 1.9;
  const case_ = oblong(-1.35, c - 1.5, 1.35, c + 1.35), D = 0.75;
  block(m.card, f, case_, 0, D, black, true);
  outline(m.ink, f, case_, D + 0.005);
  block(m.card, f, [[-1.6, c + 1.35], [1.6, c + 1.35], [1.6, c + 1.5], [0, c + 2.2], [-1.6, c + 1.5]], 0, D + 0.15, gold, true);
  run(m.card, f, -1.5, 1.5, [[0, c - 1.9], [D, c - 1.55], [D + 0.08, c - 1.5]], gold, m.ink);
  dial(m, f, 0, c, D, 1.05);
  // The ball on its mast, in a ring of ironwork.
  const mast = at(f, 0, 0, -0.7).slice(0, 2) as Pt;
  turned(m.card, mast, z + top, [[0.75, -0.3], [0.75, 0.15], [0.08, 0.2], [0.08, 1.9]], black, 8);
  turned(m.card, mast, z + top + 1.9, [[0, 0], [0.32, 0.12], [0.52, 0.5], [0.32, 0.88], [0, 1]], gold, 10, m.fine, [2], true);
  turned(m.card, mast, z + top + 2.9, [[0.05, 0], [0.05, 0.9], [0, 0.95]], black, 5);
  const main = clockHands({ ...f, z }, c, D + 0.05, 0.95);
  // The bracket clock hangs end-on, so it has a face on each side.
  const e = Math.min(s1 - 0.6, s + 3.4), g = path.wall(e - 0.5, e + 0.5, z), side: Frame = { o: at(g, 0, 0, 1.25).slice(0, 2) as Pt, t: g.n, n: [-g.t[0], -g.t[1]], z }, k = Math.min(5.4, top - 1.5);
  block(m.card, side, oblong(-0.75, k - 0.75, 0.75, k + 0.75), -0.18, 0.18, black, true);
  block(m.card, side, oblong(-1.25, k + 0.8, 0.75, k + 0.92), -0.06, 0.06, gold, true);
  const other: Frame = { ...side, t: [-side.t[0], -side.t[1]], n: [-side.n[0], -side.n[1]] }, faces = [side, other];
  for (const q of faces) dial(m, q, 0, k, 0.18, 0.62);
  return [main, ...faces.map((q) => clockHands(q, k, 0.23, 0.56))];
}

function dial(m: Sheets, f: Frame, s: number, z: number, d: number, r: number) {
  face(m.card, f, disc(s, z, r * 1.1, 20), [], d + 0.01, gold);
  face(m.card, f, disc(s, z, r, 20), [], d + 0.025, cream);
  outline(m.ink, f, disc(s, z, r, 20), d + 0.03);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, q = (k: number) => at(f, s + r * k * Math.cos(a), z + r * k * Math.sin(a), d + 0.03); m.ink.line(q(0.82), q(0.94)); }
}
