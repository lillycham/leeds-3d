// The inside of Leeds City Varieties: the way in from Swan Street, the stairs, and the hall of 1865 in its dress of 1888.
// From the listing and the Theatres Trust: a long room with a flat ceiling, straight balconies along the sides and across the back, the lower on iron columns with leafy capitals,
// the upper hung from the roof on rods; boxes between thin columns; bowed fronts with swags; a three-centred arch to a shallow stage, with the royal arms over it.
// The hall was 72 by 36 feet and 30 high in 1865, the arch is 6.25 m wide and the stage 4.27 m deep. A photograph gives the colours.
// Guessed: the heights of the balconies, the number of seats, the stairs, which are one flight here and not three, and the painted cloth. The chairman's table is from the television show.
import { Color } from "three";
import type { Height } from "../city/ground.ts";
import type { Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { box, line, type Sheets, spot, steps, type Wall } from "./classical.ts";
import type { Room } from "./index.ts";
import { at, beam, block, disc, face, type Frame, oblong, outline, type P2, Path, run, sides, turned, wall } from "./kit.ts";

const col = {
  paper: new Color("#c08066"), dado: new Color("#9a4a42"), red: new Color("#a9524a"), deep: new Color("#8a403a"), gold: new Color("#d8b566"), cream: new Color("#e8dcb9"), sage: new Color("#c2c9a6"), ceiling: new Color("#e0c594"), rose: new Color("#c99f6a"),
  floor: new Color("#b98a72"), boards: new Color("#c9ad84"), black: new Color("#54494a"), cloth: new Color("#cfd6c6"), hill: new Color("#a9b88f"), wall: new Color("#efe3c8"), stair: new Color("#d9cfba"), wood: new Color("#7a5546"), iron: new Color("#5a4a44"), globe: new Color("#fbf3d8"), under: new Color("#ead9b4"),
};
/** The hall on the plan: u along Swan Street from its west corner, v away from the street. */
export const hall = (u: number, v: number): Pt => [-119.3 + 0.993 * u + 0.119 * v, 168.3 - 0.119 * u + 0.993 * v];
/** The floor of the hall over the bar, and its ceiling over that. */
export const F = 22;
const HIGH = 9.2, U0 = 6, U1 = 27.4, V0 = 0.6, V1 = 11.5, MID = (V0 + V1) / 2, STAGE = 1, DEEP = 1.2;

export function musicHall(m: Sheets, front: Wall, way: P2[], height: Height): { floors: Floor[]; solids: Pt[][]; rooms: Room[] } {
  const floors: Floor[] = [], rect = (u0: number, v0: number, u1: number, v1: number) => [hall(u0, v0), hall(u1, v0), hall(u1, v1), hall(u0, v1)];
  // --- The stairs. s and d belong to the front of the inn.
  const L = -5.9, R = 5, IN = -0.42, BACK = -7.6, EDGE = -6, F0 = Math.max(...[[L, IN], [L, BACK], [R, IN], [R, BACK]].map(([s, d]) => height(...spot(front, s, d)))) + 0.05, TOP = 25.6, rise = F - F0, n = Math.ceil(rise / 0.18), tread = 0.29, S0 = 2.6, S1 = S0 - n * tread;
  const z = (h: number) => h - front.z, on = (s: number, d: number) => spot(front, s, d), flat = (s0: number, s1: number, d0: number, d1: number): Pt[] => [on(s0, d0), on(s0, d1), on(s1, d1), on(s1, d0)];
  const low = z(F0), high = z(TOP), up = z(F);
  sides(m.card, front, way, IN, 0, col.wall, true);
  face(m.card, front, oblong(L, low - 3, R, high), [way], IN, col.wall, true);
  // Two leaves, folded back inside.
  for (const e of [-1, 1]) { const x = way[1][0] * (e > 0 ? 1 : 0) + way[0][0] * (e < 0 ? 1 : 0), g = wall(on(x + e * 0.06, IN - 0.05), on(x + e * 0.06, IN - 0.98), front.z); box(m.card, g, -0.46, low + 0.03, 0.46, 2.2, -0.03, 0.03, col.dado); outline(m.ink, g, oblong(-0.3, low + 1.1, 0.3, 2), e > 0 ? 0.035 : -0.035); }
  const north = wall(on(L, BACK), on(R, BACK), front.z), east = wall(on(R, BACK), on(R, IN), front.z), west = wall(on(L, IN), on(L, BACK), front.z);
  const N = north, E = east;
  for (const f of [N, E, west]) {
    const h = f.w / 2, gap = h - (EDGE - BACK);
    // The wall over the stairs has the passage in it. In pieces, so that a cut at one floor does not run on across the other.
    for (const r of f === west ? [oblong(-h, low - 1, gap, high), oblong(gap, low - 1, h, up), oblong(gap, up + 2.5, h, high)] : [oblong(-h, low - 1, h, high)]) face(m.card, f, r, [], 0, col.wall);
    if (f === E) { block(m.card, f, oblong(-h, low, h, low + 1.1), 0, 0.05, col.dado); block(m.card, f, oblong(-h, low + 1.1, h, low + 1.2), 0, 0.09, col.wood); line(m.ink, f, -h, low + 1.2, h, low + 1.2, 0.095); }
    block(m.card, f, oblong(-h, high - 0.25, h, high - 0.05), 0, 0.14, col.cream); line(m.ink, f, -h, high - 0.25, h, high - 0.25, 0.145);
  }
  m.card.cap([flat(L, R, BACK, IN)], TOP, col.under, true); m.card.cap([flat(L, R, EDGE, IN)], F0, col.stair);
  m.card.cap([flat(way[0][0], way[1][0], IN, -0.02)], F0, col.stair); face(m.card, front, oblong(way[0][0], low - 1, way[1][0], low), [], -0.02, col.stair); line(m.ink, front, way[0][0], low, way[1][0], low, -0.015);
  floors.push({ poly: [flat(L, R, BACK, IN)], z: F0 }, { poly: [flat(way[0][0], way[1][0], IN, 0.02)], z: F0 });
  for (let k = 0; k < n; k++) {
    const s = S0 - k * tread, h = F0 + ((k + 1) * rise) / n, g = wall(on(s, EDGE), on(s, BACK), 0);
    face(m.card, g, oblong(-g.w / 2, h - rise / n - (k ? 0 : 0.3), g.w / 2, h), [], 0, col.stair);
    const f = flat(s - tread, s, BACK, EDGE); m.card.cap([f], h, col.red); floors.push({ poly: [f], z: h }); m.ink.line([...on(s, BACK), h], [...on(s, EDGE), h]);
  }
  // The closed side of the flight, and its iron balustrade.
  const string: P2[] = [[S0, low - 0.3], [S0, low + rise / n]]; for (let k = 1; k < n; k++) string.push([S0 - k * tread, low + (k * rise) / n], [S0 - k * tread, low + ((k + 1) * rise) / n]); string.push([L, up], [L, low - 0.3]);
  face(m.card, front, string.slice().reverse(), [], EDGE, col.wall); outline(m.ink, front, string, EDGE + 0.005);
  const rail = (s: number) => (s > S1 ? low + ((S0 - s) / (S0 - S1)) * rise : up) + 0.95;
  for (const [a, b] of [[S0 - 0.1, S1], [S1, L]]) beam(m.card, at(front, a, rail(a), EDGE + 0.04), at(front, b, rail(b), EDGE + 0.04), 0.05, col.wood);
  for (let s = S0 - 0.1; s > L; s -= 0.42) { beam(m.card, at(front, s, rail(s) - 0.95, EDGE + 0.04), at(front, s, rail(s), EDGE + 0.04), 0.022, col.iron); const c = disc(s - 0.21, rail(s - 0.21) - 0.48, 0.15, 10); outline(m.fine, front, c, EDGE + 0.045); }
  turned(m.card, on(S0 + 0.05, EDGE + 0.06), F0, [[0.13, 0], [0.13, 0.25], [0.07, 0.4], [0.1, 0.9], [0.13, 1.05], [0.02, 1.25]], col.wood, 8);
  // The box office.
  { const c = flat(3.1, 4.9, -3.4, -1.1); c.forEach((a, i) => { const g = wall(a, c[(i + 1) % 4], F0), h = g.w / 2, o = oblong(-h + 0.25, 1.15, h - 0.25, 2.15); face(m.card, g, oblong(-h, 0, h, 2.6), [], 0, col.wood); face(m.card, g, o, [], 0.01, col.globe); outline(m.ink, g, o, 0.015); block(m.card, g, oblong(-h, 1.02, h, 1.08), 0, 0.12, col.gold); outline(m.ink, g, oblong(-h, 0, h, 2.6), 0.005); }); m.card.cap([c], F0 + 2.6, col.wood); }
  // --- The passage over the lobby wall into the hall.
  const a0 = on(L, EDGE), a1 = on(L, BACK), meet = (p: Pt): Pt => { const u = (p[0] + 119.3) * 0.993 - (p[1] - 168.3) * 0.119, v = (p[0] + 119.3) * 0.119 + (p[1] - 168.3) * 0.993, k = (U1 - u) / -(front.t[0] * 0.993 - front.t[1] * 0.119); return hall(U1, v - (front.t[0] * 0.119 + front.t[1] * 0.993) * k); }, b0 = meet(a0), b1 = meet(a1), vOf = (p: Pt) => (p[0] + 119.3) * 0.119 + (p[1] - 168.3) * 0.993, CEIL = F + 2.5;
  { const s = wall(a0, b0, 0), t = wall(b1, a1, 0); for (const g of [s, t]) face(m.card, g, oblong(-g.w / 2, F - 0.5, g.w / 2, CEIL), [], 0, col.paper); m.card.cap([[a0, a1, b1, b0]], F, col.red); m.card.cap([[a0, a1, b1, b0]], CEIL, col.under, true); m.card.cap([flat(L, S1, BACK, EDGE)], F, col.red); floors.push({ poly: [[b0, b1, on(S1, BACK), on(S1, EDGE)]], z: F }); }

  // --- The hall. Its walls: red paper over a dado.
  const S = wall(hall(U1, V0), hall(U0, V0), F), T = wall(hall(U0, V1), hall(U1, V1), F), Q = wall(hall(U1, V1), hall(U1, V0), F), P = wall(hall(U0, V0), hall(U0, V1), F), q = (v: number) => MID - v, d0 = q(vOf(b1)), d1 = q(vOf(b0));
  for (const f of [S, T, Q]) {
    const h = f.w / 2, doorway = f === Q; const r: P2[] = doorway ? [[-h, 0], [d0, 0], [d0, 2.5], [d1, 2.5], [d1, 0], [h, 0], [h, HIGH], [-h, HIGH]] : oblong(-h, 0, h, HIGH);
    face(m.card, f, r, [], 0, col.paper);
    for (const [a, b] of doorway ? [[-h, d0 - 0.12], [d1 + 0.12, h]] : [[-h, h]]) { block(m.card, f, oblong(a, 0, b, 0.98), 0, 0.05, col.dado); block(m.card, f, oblong(a, 0.98, b, 1.1), 0, 0.09, col.gold); line(m.ink, f, a, 1.1, b, 1.1, 0.095); }
    for (let s = -h + 0.45; s < h; s += 0.9) for (let y = 1.6; y < HIGH - 0.4; y += 0.9) if (!doorway || s < d0 - 0.2 || s > d1 + 0.2 || y > 2.8) outline(m.fine, f, [[s, y - 0.2], [s + 0.14, y], [s, y + 0.2], [s - 0.14, y]], 0.006);
    block(m.card, f, oblong(-h, HIGH - 0.3, h, HIGH - 0.02), 0, 0.2, col.cream); line(m.ink, f, -h, HIGH - 0.3, h, HIGH - 0.3, 0.205);
  }
  for (const s of [d0 - 0.06, d1 + 0.06]) box(m.card, Q, s - 0.06, 0, s + 0.06, 2.5, 0, 0.1, col.cream); box(m.card, Q, d0 - 0.12, 2.5, d1 + 0.12, 2.65, 0, 0.12, col.cream);
  // --- The arch to the stage, 6.25 m wide.
  const HALF = 3.125, SPRING = 5, CROWN = 1.75, arc = (g: number, n = 16): P2[] => Array.from({ length: n + 1 }, (_, k): P2 => { const t = (k / n) * Math.PI; return [(HALF + g) * Math.cos(t), SPRING + (CROWN + g) * Math.sin(t)]; }), open: P2[] = [[-HALF, STAGE - 0.05], [HALF, STAGE - 0.05], ...arc(0)], h = P.w / 2;
  face(m.card, P, oblong(-h, 0, h, HIGH), [open], 0, col.ceiling); sides(m.card, P, open, -0.5, 0, col.gold, true); face(m.card, P, oblong(-h, 0, h, HIGH), [open], -0.5, col.black, true);
  for (const [g, w, o, c] of [[0.02, 0.2, 0.12, col.gold], [0.24, 0.24, 0.06, col.cream], [0.5, 0.1, 0.1, col.red]] as [number, number, number, Color][]) {
    const a = arc(g), b = arc(g + w); for (let k = 0; k + 1 < a.length; k++) block(m.card, P, [a[k], b[k], b[k + 1], a[k + 1]], 0, o, c); outline(m.ink, P, b, o + 0.005, false);
    for (const e of [-1, 1]) block(m.card, P, oblong(Math.min(e * (HALF + g), e * (HALF + g + w)), STAGE, Math.max(e * (HALF + g), e * (HALF + g + w)), SPRING), 0, o, c);
  }
  { const shield: P2[] = [[0, 7.05], [0.42, 7.35], [0.46, 8.05], [-0.46, 8.05], [-0.42, 7.35]]; block(m.card, P, shield, 0.1, 0.24, col.red); outline(m.ink, P, shield, 0.245); line(m.ink, P, 0, 7.05, 0, 8.05, 0.245); line(m.ink, P, -0.46, 7.65, 0.46, 7.65, 0.245); for (const e of [-1, 1]) { const b: P2[] = [[e * 0.55, 7.1], [e * 0.95, 7.15], [e * 0.85, 7.9], [e * 0.62, 8.15]]; block(m.card, P, e > 0 ? b : b.reverse(), 0, 0.16, col.gold); outline(m.fine, P, b, 0.165); } block(m.card, P, [[-0.3, 8.1], [0.3, 8.1], [0.36, 8.45], [0, 8.3], [-0.36, 8.45]], 0, 0.2, col.gold); }
  for (const e of [-1, 1]) for (const [x, y] of [[4.35, 7.6], [4.7, 6.3]]) { block(m.card, P, disc(e * x, y, 0.34, 14), 0, 0.05, col.rose); outline(m.ink, P, disc(e * x, y, 0.34, 14), 0.055); outline(m.fine, P, disc(e * x, y, 0.2, 12), 0.055); }
  // The house curtain, drawn up in swags, with a tail at each side.
  { const cl: P2[] = [...arc(-0.01)], hem: P2[] = []; for (let k = 0; k <= 30; k++) { const s = -HALF + 0.01 + (k / 30) * (2 * HALF - 0.02), e = Math.abs(s) / HALF; hem.push([s, 5.35 - 1.1 * e ** 3 - 0.28 * Math.abs(Math.sin((k / 30) * Math.PI * 5))]); } const r = [...cl, ...hem.filter(([s, y]) => Math.abs(s) < HALF - 0.02 || y < SPRING)]; face(m.card, P, r, [], -0.25, col.red); face(m.card, P, r, [], -0.27, col.deep, true); outline(m.ink, P, hem, -0.245, false); for (let k = 0; k < 30; k++) { const [a, b] = [hem[k], hem[k + 1]]; face(m.card, P, [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + 0.12], [a[0], a[1] + 0.12]], [], -0.24, col.gold); } for (let s = -2.8; s < 3; s += 0.35) line(m.fine, P, s, 5.4 - 1.1 * (Math.abs(s) / HALF) ** 3, s * 0.96, SPRING + CROWN * Math.sqrt(1 - (s / 3.2) ** 2) - 0.1, -0.24); }
  // --- The stage: boards, black sides, and a painted cloth.
  const apron = 1.4; { const g: Frame = { ...P, o: spot(P, 0, apron) }; face(m.card, g, oblong(-h + 1.15, 0, h, STAGE), [], 0, col.red); block(m.card, g, oblong(-h + 1.15, STAGE - 0.14, h, STAGE - 0.02), 0, 0.05, col.gold); line(m.ink, g, -h, STAGE, h, STAGE, 0.055); for (let s = -h + 1.5; s < h; s += 0.5) line(m.fine, g, s, 0, s, STAGE - 0.14, 0.006); for (let s = -2.8; s < 2.9; s += 0.56) box(m.card, g, s - 0.12, STAGE, s + 0.12, STAGE + 0.14, -0.2, -0.06, col.gold); }
  m.card.cap([rect(DEEP, V0, U0 + apron, V1)], F + STAGE, col.boards); floors.push({ poly: [rect(DEEP, V0, U0 + apron, V1)], z: F + STAGE }); for (let v = V0 + 0.6; v < V1; v += 0.6) m.fine.line([...hall(DEEP, v), F + STAGE + 0.01], [...hall(U0 + apron, v), F + STAGE + 0.01]);
  { const back = wall(hall(DEEP, V0), hall(DEEP, V1), F), a = wall(hall(U0 - 0.5, V0), hall(DEEP, V0), F), b = wall(hall(DEEP, V1), hall(U0 - 0.5, V1), F); for (const g of [a, b, back]) face(m.card, g, oblong(-g.w / 2, STAGE - 0.2, g.w / 2, HIGH), [], 0, col.black); const c: Frame = { ...back, o: spot(back, 0, 0.15) }; box(m.card, c, -4.2, STAGE, 4.2, 6.6, -0.05, 0, col.cloth); face(m.card, c, [[-4.2, STAGE], [4.2, STAGE], [4.2, 3.4], [2.6, 3.9], [0.8, 3.1], [-1.4, 3.8], [-4.2, 3]], [], 0.01, col.hill); outline(m.ink, c, oblong(-4.2, STAGE, 4.2, 6.6), 0.015); outline(m.ink, c, [[4.2, 3.4], [2.6, 3.9], [0.8, 3.1], [-1.4, 3.8], [-4.2, 3]], 0.015, false);
    for (const e of [-1, 1]) for (const u of [2.6, 4.2]) { const v = MID + e * 4.4, g = wall(hall(u, v - 1), hall(u, v + 1), F); box(m.card, g, -1, STAGE, 1, HIGH - 0.6, -0.04, 0.04, col.deep); for (let s = -0.8; s < 1; s += 0.25) line(m.fine, g, s, STAGE, s, HIGH - 0.6, 0.045); } }
  m.card.cap([rect(DEEP, V0, U0 - 0.5, V1)], F + HIGH, col.black, true);
  steps(m, { ...P, o: spot(P, 0) }, -h + 0.02, -h + 1.15, 0, STAGE, 5, 0.29, apron, col.boards, floors, true);
  // --- The floor, the ceiling and its lamps.
  m.card.cap([rect(U0 + apron, V0, U1, V1)], F, col.floor); floors.push({ poly: [rect(U0, V0, U1, V1)], z: F });
  m.card.cap([rect(U0, V0, U1, V1)], F + HIGH, col.ceiling, true);
  for (let i = 0; i < 4; i++) for (const v of [3.3, 8.8]) { const c = hall(9 + i * 4.6, v); turned(m.card, c, F + HIGH, [[0.12, -0.3], [0.5, -0.12], [0.62, 0]], col.rose, 12, m.ink, [1]); turned(m.card, c, F + HIGH, [[0.02, -1], [0.2, -0.85], [0.22, -0.7], [0.08, -0.55], [0.03, -0.3]], col.globe, 8, m.fine, [2]); }
  for (let i = 0; i <= 4; i++) { const u = 6.7 + i * 4.6; m.ink.line([...hall(u, V0 + 0.3), F + HIGH - 0.01], [...hall(u, V1 - 0.3), F + HIGH - 0.01]); } for (const v of [1.2, MID, 10.9]) m.ink.line([...hall(6.7, v), F + HIGH - 0.01], [...hall(U1 - 0.3, v), F + HIGH - 0.01]);
  // --- Two balconies: along both sides and across the back.
  const A = 7.9, B = 21, C = 1.75, bend = 0.9, edge = [hall(A, V1 - C), hall(B - bend, V1 - C), hall(B - bend * 0.3, V1 - C - bend * 0.3), hall(B, V1 - C - bend), hall(B, V0 + C + bend), hall(B - bend * 0.3, V0 + C + bend * 0.3), hall(B - bend, V0 + C), hall(A, V0 + C)], line0 = new Path(edge), deck = [...edge, hall(A, V0), hall(U1, V0), hall(U1, V1), hall(A, V1)].reverse();
  for (const [k, y] of [3.05, 5.95].entries()) {
    m.card.cap([deck], F + y, col.under, true); m.card.cap([deck], F + y + 0.2, col.dado);
    for (let i = 0; i + 1 < edge.length; i++) {
      const g = wall(edge[i], edge[i + 1], F), w = g.w / 2, c = k ? col.sage : col.cream;
      run(m.card, g, -w, w, [[0, y - 0.05], [0.06, y + 0.02], [0.06, y + 0.14], [0.02, y + 0.16]], col.red, undefined, false);
      run(m.card, g, -w, w, k ? [[0.02, y + 0.16], [0.05, y + 0.72], [0.05, y + 0.76]] : [[0.02, y + 0.16], [0.16, y + 0.3], [0.2, y + 0.45], [0.12, y + 0.65], [0.04, y + 0.76]], c, undefined, false);
      run(m.card, g, -w, w, [[0.04, y + 0.76], [0.12, y + 0.8], [0.12, y + 0.9], [-0.14, y + 0.92], [-0.14, y + 0.2]], col.red, undefined, false);
      for (const [e, o] of [[y - 0.05, 0.005], [y + 0.16, 0.065], [y + 0.76, 0.12], [y + 0.9, 0.125]]) line(m.ink, g, -w, e, w, e, o);
      if (g.w < 1) continue;
      // Swags between bosses, all gilt.
      const n = Math.round(g.w / 1.55); for (let j = 0; j < n; j++) { const a = -w + (j / n) * g.w, b = -w + ((j + 1) / n) * g.w, o = k ? 0.06 : 0.21; const e = Array.from({ length: 6 }, (_, i): P2 => [a + 0.12 + ((b - a - 0.24) * i) / 5, y + 0.66 - 0.24 * Math.sin((i / 5) * Math.PI)]); for (let i = 0; i < 5; i++) face(m.card, g, [[e[i][0], e[i][1] - 0.05], [e[i + 1][0], e[i + 1][1] - 0.05], [e[i + 1][0], e[i + 1][1] + 0.03], [e[i][0], e[i][1] + 0.03]], [], o, col.gold); if (j) { block(m.card, g, disc(a, y + 0.58, 0.1, 8), o - 0.05, o + 0.05, col.gold); outline(m.fine, g, disc(a, y + 0.58, 0.1, 8), o + 0.055); } }
    }
    for (const [a, b] of [[hall(A, V1), hall(A, V1 - C)], [hall(A, V0 + C), hall(A, V0)]]) { const g = wall(a, b, F), w = g.w / 2; box(m.card, g, -w, y - 0.05, w, y + 0.92, -0.12, 0.02, col.red); outline(m.ink, g, oblong(-w, y - 0.05, w, y + 0.92), 0.025); }
  }
  // Iron columns under the first, thin gilt ones between the boxes, rods for the second.
  const posts = [[8.7, C], [12.5, C], [16.3, C], [20.1, C]].flatMap(([u, c]) => [hall(u, V0 + c + 0.05), hall(u, V1 - c - 0.05)]), across = [4.6, 7.5].map((v) => hall(B + 0.25, v));
  for (const c of [...posts, ...across]) turned(m.card, c, F, [[0.14, 0], [0.14, 0.12], [0.085, 0.2], [0.075, 2.55], [0.1, 2.58], [0.09, 2.65], [0.2, 2.95], [0.2, 3]], col.red, 8, m.fine, [3, 6]);
  for (const c of [...posts, ...across]) turned(m.card, c, F, [[0.105, 2.58], [0.12, 2.68], [0.21, 2.93], [0.21, 3.01]], col.gold, 8);
  const boxes = Array.from({ length: 7 }, (_, i) => 8.1 + i * 1.95);
  for (const u of boxes) for (const v of [V0 + C - 0.06, V1 - C + 0.06]) { turned(m.card, hall(u, v), F, [[0.07, 3.95], [0.04, 4.05], [0.04, 5.6], [0.1, 5.88], [0.1, 5.92]], col.gold, 6); beam(m.card, [...hall(u, v), F + 6.85], [...hall(u, v), F + HIGH], 0.015, col.gold); }
  for (let i = 0; i + 1 < boxes.length; i++) for (const s of [0, 1]) { const v = s ? V1 - C + 0.06 : V0 + C - 0.06, g = s ? wall(hall(boxes[i], v), hall(boxes[i + 1], v), F) : wall(hall(boxes[i + 1], v), hall(boxes[i], v), F), w = g.w / 2 - 0.05, r: P2[] = [[w, 5.9], [-w, 5.9], ...Array.from({ length: 9 }, (_, k): P2 => { const x = -w + (k / 8) * 2 * w; return [x, 5.62 - 0.55 * Math.abs(x / w) ** 3 - 0.05 * Math.sin((k / 8) * Math.PI * 4)]; })]; face(m.card, g, r, [], 0, col.red); face(m.card, g, r, [], -0.02, col.deep, true); outline(m.ink, g, r.slice(2), 0.005, false); }
  // --- Rows of plush seats, with an aisle down the middle.
  for (let k = 0; k < 10; k++) for (const [a, b] of [[3.45, 5.35], [6.75, 8.65]]) {
    const u = 10.4 + k * 1.02, g = wall(hall(u, a), hall(u, b), F), w = g.w / 2; // the backs face the rear of the hall
    box(m.card, g, -w, 0.38, w, 0.92, -0.05, 0.05, col.red); box(m.card, g, -w, 0.3, w, 0.45, -0.5, -0.05, col.red); box(m.card, g, -w + 0.04, 0, w - 0.04, 0.3, -0.42, -0.1, col.deep); box(m.card, g, -w, 0.92, w, 0.96, -0.06, 0.06, col.wood); outline(m.ink, g, oblong(-w, 0.38, w, 0.96), 0.065);
    for (let s = -w; s < w + 0.01; s += (2 * w) / 4) line(m.ink, g, s, 0.38, s, 0.92, 0.055);
    for (const s of [-w, w]) box(m.card, g, s - 0.03, 0, s + 0.03, 0.66, -0.5, -0.02, col.wood);
  }
  // The chairman's table, below the stage.
  { const c = hall(8.75, 8.3); turned(m.card, c, F, [[0.28, 0], [0.06, 0.1], [0.05, 0.7], [0.42, 0.72], [0.42, 0.77]], col.wood, 10, m.ink, [3, 4]); turned(m.card, [c[0] + 0.12, c[1] + 0.08], F + 0.77, [[0.07, 0], [0.02, 0.05], [0.02, 0.2], [0.09, 0.24], [0.1, 0.38], [0.03, 0.44]], col.globe, 8); beam(m.card, [c[0] - 0.22, c[1] - 0.08, F + 0.8], [c[0] + 0.02, c[1] - 0.12, F + 0.8], 0.015, col.wood); }

  const solids = [
    flat(3.1, 4.9, -3.4, -1.1),
    [hall(-0.4, 0), hall(DEEP, 0), hall(DEEP, 12.8), hall(-0.43, 12.84)], [hall(DEEP, V1), hall(U1, V1), hall(27.87, 12), hall(DEEP, 12.8)], [hall(DEEP, 0), hall(28, 0), hall(28, V0), hall(DEEP, V0)],
    [hall(U1, V0), hall(28, V0), on(L - 0.02, 0), on(L - 0.02, EDGE + 0.02), b0], [b1, on(R, BACK), on(R, BACK - 0.55), hall(27.9, 12), hall(U1, V1)], [on(R, BACK), on(R, 0), on(6.3, 0), on(6.3, BACK - 0.55), on(R, BACK - 0.55)],
    [on(L, IN), on(way[0][0], IN), on(way[0][0], 0), on(L, 0)], [on(way[1][0], IN), on(R, IN), on(R, 0), on(way[1][0], 0)],
  ];
  return { floors, solids, rooms: [{ name: "City Varieties", poly: rect(-0.4, 0, 28, 12) }, { name: "City Varieties", poly: flat(-10.2, 6.3, BACK - 0.6, -0.3) }] };
}
