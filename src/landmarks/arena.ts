// First Direct Arena, Clay Pit Lane, 2013, by Populous with Arup: the first fan-shaped arena in Britain, for 13,500 people.
// The shell leans out from a glass foyer, turns in again at about 30 m, and is covered with shingles that fade from green at the bottom to white at the top. On the front, to the
// west, the cells of its honeycomb open into windows and step forward on white ledges with lights in them. The stage and its machines are in the grey blocks at the back.
// The plan comes from the map, the height and slope of the roof from the lidar, the pattern from the architects' account and photographs.
// Guessed: which cell has which colour (they are strewn by a rule), the number of ledges, and the blocks at the back, which are simplified. The ledges light up from five in the evening.
import { Color, Group, LineSegments, Mesh, MeshBasicMaterial, type PerspectiveCamera, ShapeUtils, Vector2, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, line, sheets, type Sheets, steps } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { beam, clip, face, grow, oblong, outline, type P2, turned, wall, words } from "./kit.ts";

const col = {
  greens: ["#8dc09b", "#a3cdab", "#b8d8bd", "#c9e0cd"].map((c) => new Color(c)), pale: ["#d2e0dc", "#d9e4e0", "#ddd9cb", "#d5dfe0"].map((c) => new Color(c)), whites: ["#e9ebe3", "#eeeee6", "#e6e8df"].map((c) => new Color(c)),
  mesh: ["#a89f95", "#b1a89d", "#9f968d"].map((c) => new Color(c)), pane: new Color("#5d6c70"), ledge: new Color("#f7f5ec"), roof: new Color("#efeee6"), glass: new Color("#74868a"), black: new Color("#4b4a49"), under: new Color("#cfccc2"),
  brick: new Color("#c08a72"), grey: new Color("#8f8d88"), dark: new Color("#77767a"), brown: new Color("#a89c8f"), stone: new Color("#d8d0bf"), steel: new Color("#b9bab6"), post: new Color("#8b8c8a"), letter: new Color("#eceae2"),
};
/** The outline at its widest, anticlockwise from the north end of the stage: north, west (the front), south. */
const RIM: Pt[] = [[-31.3, 707.3], [-34.2, 713.6], [-39.2, 722.1], [-43, 726.9], [-64.9, 734], [-69.7, 732.9], [-76.8, 729.4], [-86.1, 720.8], [-96.7, 708.6], [-103, 694.3], [-108.9, 676.9], [-111.3, 660.9], [-110.4, 638.1], [-104.1, 624.7], [-82.8, 614.9], [-76, 613.9], [-61.4, 620.2], [-55, 626.5], [-44.8, 636.3], [-26.9, 689]];
/** The sides that belong to the shell. The other two are against the stage. */
const SHELL = 18, LOW = 40.3, WIDE = 47.5, TURN = 60;
const top = (x: number) => 69.2 - Math.max(0, x + 95) * 0.115;
/** How far the shell lies behind its widest line, at each level. */
const RINGS: [number, Pt[]][] = [[LOW, grow(RIM, -2.8)], [WIDE, RIM], [TURN, grow(RIM, -1.6)], [100, grow(RIM, -4.6)]];
const SUM = RIM.reduce((t: number[], p, i) => { const q = RIM[(i + 1) % RIM.length]; t.push(t[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); return t; }, [0]);
/** The middle of the front, measured along the outline. */
const FRONT = (SUM[10] + SUM[11]) / 2;
let m: Sheets = sheets();

/** A point on the shell: s along the outline, h up it. In the last band h runs on to 70 at the edge of the roof, wherever that is. */
function on(i: number, s: number, h: number, out = 0): number[] {
  const t = (s - SUM[i]) / (SUM[i + 1] - SUM[i]), k = (i + 1) % RIM.length, b = h < WIDE ? 0 : h < TURN ? 1 : 2, [lo, A] = RINGS[b], [hi, C] = RINGS[b + 1], u = (h - lo) / ((b === 2 ? 70 : hi) - lo);
  const x = (r: Pt[], j: 0 | 1) => r[i][j] + (r[k][j] - r[i][j]) * t, p = [x(A, 0) + (x(C, 0) - x(A, 0)) * u, x(A, 1) + (x(C, 1) - x(A, 1)) * u], n = wall(RIM[i], RIM[k], 0).n;
  return [p[0] + n[0] * out, p[1] + n[1] * out, b === 2 ? TURN + (top(p[0]) - TURN) * u : h];
}
/** Paints an outline, given along the shell and up it, on to all the flat pieces that it crosses. */
function paint(r: Pt[], c: Color, out = 0, ring = false) {
  const x = r.map((p) => p[0]), x0 = Math.min(...x), x1 = Math.max(...x);
  for (let i = 0; i < SHELL; i++) {
    if (SUM[i + 1] <= x0 || SUM[i] >= x1) continue;
    for (const [a, b] of [[LOW, WIDE], [WIDE, TURN], [TURN, 70]]) {
      const q = clip(r, SUM[i], a, SUM[i + 1], b);
      if (q.length < 3) continue;
      const p = q.map(([s, h]) => on(i, s, h - (h === b ? 1e-9 : 0), out));
      for (const [j, k, l] of ShapeUtils.triangulateShape(q.map(([s, h]) => new Vector2(s, h)), [])) { const up = (q[k][0] - q[j][0]) * (q[l][1] - q[j][1]) - (q[k][1] - q[j][1]) * (q[l][0] - q[j][0]) > 0; m.card.tri(p[j], p[up ? k : l], p[up ? l : k], c); }
      if (ring) q.forEach((_, j) => { const e = q[(j + 1) % q.length], o = q[j]; if ((o[0] === e[0] && (o[0] === SUM[i] || o[0] === SUM[i + 1])) || (o[1] === e[1] && (o[1] === a || o[1] === b))) return; m.ink.line(on(i, o[0], o[1] - 1e-9, out + 0.02), on(i, e[0], e[1] - 1e-9, out + 0.02)); });
    }
  }
}
const side = (s: number) => { let i = 0; while (i < SHELL - 1 && SUM[i + 1] <= s) i++; return i; };

const HALF = 4.6, TALL = 3.9, STEP = HALF * 1.5;
/** The middle of a cell. Every second column sits half a cell higher. */
const cell = (c: number, r: number): Pt => [FRONT + c * STEP, LOW + 1.4 + (r + (c & 1 ? 0.5 : 0)) * TALL];
const hexagon = ([x, y]: Pt, k = 1): Pt[] => [[HALF, 0], [HALF / 2, TALL / 2], [-HALF / 2, TALL / 2], [-HALF, 0], [-HALF / 2, -TALL / 2], [HALF / 2, -TALL / 2]].map(([a, b]): Pt => [x + a * k, y + b * k]);
const dice = (c: number, r: number) => { const v = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Cells of the front that are windows, by column and row. */
const WINDOWS = new Set(["-3,0", "-3,1", "-2,2", "0,2", "0,3", "1,2", "-1,3", "3,0", "3,1", "4,1", "2,3", "5,2", "-4,1", "-5,2", "-5,0", "5,0", "-1,4", "6,3", "-7,3", "7,1", "2,2"]);

export function arena(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  const lamps = new Sheet(), floors: Floor[] = [], name = "First Direct Bank Arena", b: Building | undefined = city.buildings.find((x) => x.name === name);
  city.buildings = city.buildings.filter((x) => x !== b);
  shell(lamps); roof(); const inner = foyer(height, roman); const backs = stage(height); square(height, floors);

  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-85, 50, -670), light = new MeshBasicMaterial({ vertexColors: false, color: "#ffffff" });
  body.castShadow = body.receiveShadow = true;
  const glow = new Group().add(new Mesh(lamps.mesh(), light));
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, glow), solids: [[inner], [[RIM[18], RIM[19], RIM[0], inner[0], inner[19], inner[18]]], ...backs.map((r): Poly => [r])], floors,
    update(camera: PerspectiveCamera, now: Date) {
      detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 110;
      glow.visible = now.getHours() >= 17;
      light.color.setHSL(((now.getMinutes() * 7) % 60) / 60, 0.7, 0.62); // another colour each minute
    },
  };
}

function shell(lamps: Sheet) {
  const cols = Math.ceil(SUM[SHELL] / STEP) + 2, first = Math.floor(-FRONT / STEP) - 1;
  const full: Pt[] = [[0.001, LOW], [SUM[SHELL] - 0.001, LOW], [SUM[SHELL] - 0.001, 70], [0.001, 70]];
  for (let c = first; c < first + cols; c++) for (let r = -1; r < 9; r++) {
    const at = cell(c, r), h = clip(hexagon(at), full[0][0], LOW, full[1][0], 70), d = dice(c, r), near = Math.abs(c + 0.3), up = (at[1] - LOW) / 27;
    if (h.length < 3) continue;
    const front = near < 6.5 - r * 1.35 && r < 5, open = WINDOWS.has(`${c},${r}`), pick = (l: Color[]) => l[Math.floor(d * 7.3 * l.length) % l.length], level = up + (d - 0.5) * 0.34;
    const tone = front && !open ? pick(col.mesh) : level > 0.86 ? pick(col.whites) : level > 0.55 ? pick(d > 0.45 ? col.greens.slice(2) : col.pale) : near > 9 && level < 0.2 ? col.greens[0] : pick(d > 0.8 ? col.pale : col.greens.slice(near > 9 ? 0 : 1));
    if (open) { const w = clip(hexagon(at, 0.93), full[0][0], LOW, full[1][0], 70); paint(h, col.mesh[0]); paint(w, col.pane, 0.05, true); bars(at); }
    else paint(h, tone);
    // The slanting joints of the shingles.
    if (!open) for (let k = -1; k <= 1; k++) { const x = at[0] + k * 2.1, i = side(x), a: Pt = [Math.max(SUM[i] + 0.01, x - 1), at[1] - 1], b: Pt = [Math.min(SUM[i + 1] - 0.01, x + 1), at[1] + 1]; if (i === side(b[0] - 0.02) && a[0] < b[0] && a[1] > LOW && b[1] < 70 && !(a[1] < WIDE && b[1] > WIDE) && !(a[1] < TURN && b[1] > TURN)) m.fine.line(on(i, a[0], a[1], 0.03), on(i, b[0], b[1], 0.03)); }
  }
  // Ink where the shell turns.
  for (let i = 0; i < SHELL; i++) {
    for (const h of [LOW, WIDE, TURN, 69.99]) if (h !== WIDE) m.ink.line(on(i, SUM[i], h, 0.01), on(i, SUM[i + 1], h, 0.01));
    for (const [a, b] of [[LOW, WIDE - 0.001], [WIDE, TURN - 0.001], [TURN, 69.99]]) m.fine.line(on(i, SUM[i], a, 0.02), on(i, SUM[i], b, 0.02));
  }
  // The ledges follow the tops of the cells, up a step and down a step.
  for (const [r, c0, c1] of [[0, -5, -3], [0, 3, 7], [1, -8, -2], [1, 0, 9], [2, -6, 5], [3, -9, -3], [3, -1, 8], [4, -5, 1], [4, 4, 10], [5, -7, 3]] as [number, number, number][]) {
    const pts: Pt[] = [];
    for (let c = c0; c <= c1; c++) { const [x, y] = cell(c, r); pts.push([x - HALF / 2, y + TALL / 2], [x + HALF / 2, y + TALL / 2]); }
    ledge(pts, lamps);
  }
  // A long one along the bottom edge.
  ledge([[SUM[7], LOW + 0.2], [FRONT - 12.4, LOW + 0.2]], lamps); ledge([[FRONT + 12.4, LOW + 0.2], [SUM[15], LOW + 0.2]], lamps);
}
/** White bars across a window, set on a slant like the shingles. */
function bars([x, y]: Pt) {
  for (const sg of [-1, 1]) for (let k = -2; k <= 2; k++) {
    const mid = x + k * 1.75, half = (t: number) => { const px = mid + sg * t, py = y + t; return Math.abs(py - y) < TALL * 0.46 && Math.abs(px - x) < 0.93 * (HALF - Math.abs(py - y) * (HALF / TALL)); };
    let a = 0, b = 0; while (half(a - 0.1)) a -= 0.1; while (half(b + 0.1)) b += 0.1;
    if (!half(0) || b - a < 0.3) continue;
    const i = side(mid), p: Pt = [mid + sg * a, y + a], q: Pt = [mid + sg * b, y + b];
    if (side(p[0]) !== i || side(q[0]) !== i || (p[1] < WIDE && q[1] > WIDE) || (p[1] < TURN && q[1] > TURN)) { m.ink.line(on(side(p[0]), ...p, 0.12), on(side(q[0]), ...q, 0.12)); continue; }
    beam(m.card, on(i, ...p, 0.07), on(i, ...q, 0.07), 0.05, col.steel);
  }
}
/** A white shelf along a line on the shell, deepest in the middle and thin at both ends, with a strip of light under it. */
function ledge(line: Pt[], lamps: Sheet) {
  const cut: Pt[] = [];
  line.forEach((p, k) => { // stop at each bend of the wall
    cut.push(p);
    const q = line[k + 1];
    if (!q) return;
    const at: number[] = SUM.slice(0, SHELL + 1).filter((s) => s > p[0] + 0.01 && s < q[0] - 0.01).map((s) => (s - p[0]) / (q[0] - p[0]));
    for (const h of [WIDE, TURN]) if ((p[1] - h) * (q[1] - h) < 0) at.push((h - p[1]) / (q[1] - p[1]));
    for (const t of at.sort((a, b) => a - b)) cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  });
  const x0 = cut[0][0], x1 = cut.at(-1)![0], deep = (s: number) => 0.15 + 0.85 * Math.min(1, Math.min(s - x0, x1 - s) / 7), T = 0.34;
  for (let k = 0; k + 1 < cut.length; k++) {
    const [p, q] = [cut[k], cut[k + 1]], i = side((p[0] + q[0]) / 2);
    if (p[0] < 0 || q[0] > SUM[SHELL]) continue;
    const e = (v: Pt, up: number, out: number) => on(i, v[0], Math.min(69.9, v[1] + up), out), a = deep(p[0]), b = deep(q[0]);
    const quad = (s: Sheet, r: number[][], c: Color) => { s.tri(r[0], r[1], r[2], c); s.tri(r[0], r[2], r[3], c); };
    quad(m.card, [e(p, 0, a), e(q, 0, b), e(q, T, b), e(p, T, a)], col.ledge); quad(m.card, [e(p, T, a), e(q, T, b), e(q, T, 0), e(p, T, 0)], col.ledge); quad(m.card, [e(p, 0, 0), e(q, 0, 0), e(q, 0, b), e(p, 0, a)], col.under);
    quad(lamps, [e(p, 0.05, a + 0.03), e(q, 0.05, b + 0.03), e(q, 0.2, b + 0.03), e(p, 0.2, a + 0.03)], col.ledge);
    m.ink.line(e(p, 0, a), e(q, 0, b)); m.ink.line(e(p, T, a), e(q, T, b));
  }
  for (const [v, sg] of [[cut[0], 1], [cut.at(-1)!, -1]] as [Pt, number][]) { const i = side(v[0] + sg * 0.01), d = deep(v[0]), r = [[0, 0], [0, d], [T, d], [T, 0]].map(([u, o]) => on(i, v[0], Math.min(69.9, v[1] + u), o)); if (sg > 0) { m.card.tri(r[0], r[1], r[2], col.ledge); m.card.tri(r[0], r[2], r[3], col.ledge); } else { m.card.tri(r[0], r[2], r[1], col.ledge); m.card.tri(r[0], r[3], r[2], col.ledge); } }
}

/** A shallow dome of white shingle that falls towards the stage. */
function roof() {
  const edge = RINGS[3][1], z0 = (p: Pt) => top(p[0]), c: Pt = [-72, 676], inner = edge.map((p): Pt => [c[0] + (p[0] - c[0]) * 0.68, c[1] + (p[1] - c[1]) * 0.68]), z1 = (p: Pt) => 71.8 - Math.max(0, p[0] + 82) * 0.115 - Math.max(0, -82 - p[0]) * 0.03, n = edge.length;
  edge.forEach((p, i) => { const k = (i + 1) % n, a = [...p, z0(p)], b = [...edge[k], z0(edge[k])], d = [...inner[i], z1(inner[i])], e = [...inner[k], z1(inner[k])]; m.card.tri(a, b, e, col.roof); m.card.tri(a, e, d, col.roof); m.ink.line(a, b); m.fine.line(a, d); m.fine.line(d, e); m.card.tri(d, e, [...c, 71.7], col.roof); m.fine.line(d, [...c, 71.7]); });
  // The back of the hall, over the blocks of the stage.
  for (const i of [18, 19]) { const k = (i + 1) % n, g = wall(edge[i], edge[k], 0), h = g.w / 2, r: P2[] = [[-h, 38], [h, 38], [h, z0(edge[k])], [-h, z0(edge[i])]]; face(m.card, g, r, [], 0, col.brown); for (let z = 41; z < 62; z += 1.5) line(m.fine, g, -h, z, h, z, 0.01); outline(m.ink, g, r, 0.01); }
  // The ends of the shell are thicker than the wall behind them: close them.
  for (const [i, sg] of [[SHELL, -1], [0, 1]] as const) { const pts = RINGS.map(([z, r]): number[] => [...r[i], z === 100 ? top(r[i][0]) : z]), deep: number[] = [...edge[i], LOW]; for (let k = 0; k < 3; k++) { if (sg > 0) m.card.tri(pts[k], pts[k + 1], deep, col.brown); else m.card.tri(pts[k + 1], pts[k], deep, col.brown); } }
}

/** The ground floor: glass at the front, brick round the sides, under the edge of the shell. */
function foyer(height: Height, roman: Font): Pt[] {
  const inner = grow(RIM, -6.5), low = RINGS[0][1], n = RIM.length;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, f = wall(inner[i], inner[k], 0), h = f.w / 2, foot = Math.min(height(...inner[i]), height(...inner[k])) - 1.5, glass = i >= 7 && i <= 13;
    face(m.card, f, oblong(-h, foot, h, LOW), [], 0, glass ? col.glass : col.brick);
    if (glass) { const c = Math.max(1, Math.round(f.w / 2.4)); for (let j = 0; j <= c; j++) { const s = -h + (j / c) * f.w; box(m.card, f, s - 0.06, foot, s + 0.06, LOW, 0, 0.12, col.black); } for (const z of [38.6]) box(m.card, f, -h, z, h, z + 0.18, 0, 0.1, col.black); }
    else for (let z = Math.ceil(foot + 1); z < LOW; z += 0.9) line(m.fine, f, -h, z, h, z, 0.01);
    // The soffit between the glass and the shell.
    const a = [...inner[i], LOW], b = [...inner[k], LOW], c = [...low[k], LOW], d = [...low[i], LOW]; m.card.tri(a, b, c, col.under); m.card.tri(a, c, d, col.under);
    if (i >= SHELL) continue;
    // Leaning columns.
    if (i >= 6 && i <= 15) { const r = f.w > 14 ? 3 : f.w > 7 ? 2 : 1; for (let j = 0; j < r; j++) { const t = (j + 0.5) / r, p = (g: Pt[]) => [g[i][0] + (g[k][0] - g[i][0]) * t, g[i][1] + (g[k][1] - g[i][1]) * t] as Pt, u = p(grow(RIM, -5)), v = p(low); if (Math.abs(SUM[i] + (SUM[i + 1] - SUM[i]) * t - FRONT) < 9) continue; beam(m.card, [...u, height(...u) - 0.4], [v[0] + (u[0] - v[0]) * 0.25, v[1] + (u[1] - v[1]) * 0.25, LOW], 0.32, col.post); } }
  }
  // The way in: a dark opening with slanting sides, cut up into the shell, and the name.
  const F = FRONT; paint([[F - 11, LOW + 0.001], [F + 11, LOW + 0.001], [F + 6.4, 46.2], [F - 6.4, 46.2]], col.black, 0.3, true);
  for (const s of [-1, 1]) { const r: Pt[] = [[F + s * 11, LOW], [F + s * 12.2, LOW], [F + s * 6.9, 46.9], [F + s * 6.4, 46.2]]; paint(s > 0 ? r : r.reverse(), col.ledge, 0.45, true); }
  paint([[F - 6.9, 46.2], [F + 6.9, 46.2], [F + 6.9, 46.9], [F - 6.9, 46.9]], col.ledge, 0.46, true);
  const i = 10, L = SUM[i + 1] - SUM[i], q0 = on(i, SUM[i], 45, 0.45), q1 = on(i, SUM[i] + L, 45, 0.45), g = wall([q0[0], q0[1]], [q1[0], q1[1]], 0);
  box(m.card, g, -6.2, 43.2, 6.2, 45, -1.4, 0.02, col.black); words(m.card, g, roman, "first direct arena", 1.25, 0, 43.65, 0.035, col.letter, 1);
  // Two screens over the doors.
  const d = wall(inner[i], inner[i + 1], 0), floor = height(d.o[0] + d.n[0], d.o[1] + d.n[1]);
  for (const s of [-3.6, 3.6]) { box(m.card, d, s - 2.1, 39, s + 2.1, 40.25, 0.6, 0.8, col.letter); outline(m.ink, d, oblong(s - 2.1, 39, s + 2.1, 40.25), 0.805); }
  for (let j = -4; j <= 4; j++) { const r = oblong(j * 1.5 - 0.68, floor, j * 1.5 + 0.68, floor + 2.5); face(m.card, d, r, [], 0.14, j % 2 ? col.pane : col.black); outline(m.ink, d, r, 0.15); }
  return inner;
}

/** The blocks at the back: the stage, the plant behind its screens, and the loading bay. */
function stage(height: Height): Pt[][] {
  const blocks: [Pt[], number, Color][] = [[[[-44.8, 636.3], [-29.1, 630.9], [-12.1, 684.2], [-26.9, 689]], 40, col.brown], [[[-43.2, 641], [-32.6, 637.4], [-18.3, 681.8], [-28.4, 685.2]], 54, col.dark], [[[-34, 643.2], [-28.9, 641.5], [-16.8, 679.6], [-21.9, 681.3]], 61.5, col.grey]];
  blocks.forEach(([r, z, c], k) => {
    const foot = k ? 39 : Math.min(...r.map((p) => height(...p))) - 1.5;
    r.forEach((a, i) => { const f = wall(a, r[(i + 1) % 4], 0), h = f.w / 2; face(m.card, f, oblong(-h, foot, h, z), [], 0, c); outline(m.ink, f, oblong(-h, foot, h, z), 0.005); for (let y = foot + 2; y < z; y += k === 2 ? 0.7 : 1.1) line(m.fine, f, -h, y, h, y, 0.01); });
    m.card.cap([r], z, k === 2 ? col.steel : col.under);
  });
  // Doors for lorries, and a row of steel flues.
  const f = wall(blocks[0][0][1], blocks[0][0][2], 0), g = height(f.o[0] + 1, f.o[1]);
  for (const s of [-18, -12, -6]) { const r = oblong(s - 2, g - 1, s + 2, g + 4.4); face(m.card, f, r, [], 0.03, col.steel); outline(m.ink, f, r, 0.035); for (let z = g + 0.4; z < g + 4.4; z += 0.45) line(m.fine, f, s - 2, z, s + 2, z, 0.04); }
  for (let k = 0; k < 5; k++) turned(m.card, [-38.6 + k * 0.95, 638.2 - k * 0.32], 40, [[0.2, 0], [0.2, 19 + (k % 3) * 0.6]], col.steel, 6);
  return blocks.slice(0, 1).map((b) => b[0]);
}

/** The square in front: steps at the south corner, and tall masts with lamps. */
function square(height: Height, floors: Floor[]) {
  const f = wall([-118.4, 628.2], [-109.4, 628.2], 0), z1 = height(-111, 630), z0 = height(-114, 624.6);
  steps(m, f, -4.5, 4.5, z0, z1 + 0.02, Math.max(3, Math.round((z1 - z0) / 0.17)), 0.38, 0, col.stone, floors, true);
  const w: Pt[] = [[-118.4, 628.2], [-109.4, 628.2], [-109.4, 632.5], [-118.4, 632.5]], z = z1 + 0.02; m.card.cap([w], z, col.stone); floors.push({ poly: [w], z });
  for (const i of [1, 2, 3]) { const g = wall(w[i], w[(i + 1) % 4], 0); face(m.card, g, oblong(-g.w / 2, z - 1.5, g.w / 2, z), [], 0, col.stone); line(m.ink, g, -g.w / 2, z, g.w / 2, z, 0); }
  for (const s of [-4.3, -1.5, 1.5, 4.3]) { const o = (d: number, y: number) => [f.o[0] + f.t[0] * s + f.n[0] * d, f.o[1] + f.t[1] * s + f.n[1] * d, y]; beam(m.card, o(0.1, z + 0.95), o(2.6, z0 + 0.95), 0.03, col.steel); for (const [d, y] of [[0.1, z], [2.6, z0]]) beam(m.card, o(d, y), o(d, y + 0.95), 0.03, col.steel); }
  for (const p of [[-126, 646], [-129, 664], [-127, 683], [-120, 700]] as Pt[]) {
    const g = height(...p); turned(m.card, p, g, [[0.22, -0.3], [0.2, 0.6], [0.1, 13.5]], col.post, 6);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.4, e = [p[0] + Math.cos(a) * 0.9, p[1] + Math.sin(a) * 0.9]; beam(m.card, [...p, g + 12.6], [...e, g + 12.8], 0.04, col.post); turned(m.card, e as Pt, g + 12.62, [[0.06, 0], [0.2, 0.05], [0.2, 0.3], [0.05, 0.36]], col.letter, 6); }
  }
}
