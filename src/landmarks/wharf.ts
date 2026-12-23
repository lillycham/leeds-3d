// Wharf Chambers, 23-25 Wharf Street: a Victorian pork pie factory, now a bar and venue run by a workers' co-operative, with its street.
// The outline and roof come from the map and the lidar. Photographs (Geograph 6987580 and 7290433, Visit Leeds, Discover Leeds) show the dark
// brick, the tall white windows, the name on the glass, the painted gable, the glazed brick and blue seats inside, and the neighbours.
// The inside follows the club's own access guide, which measures it: two steps of 28 and 18 cm, a porch, two of 16 cm, the bar on the left behind
// the toilets, three iron pillars, six school tables, seats under the front windows, a back door from the car park, and an events room with a
// raised part, a dance floor 25 cm lower, a stage with a ramp on its left, and a fire exit to the street.
// An aerial photograph and a regular's description give the yard: brick walls in an L, a green marquee, bicycle racks, bins, trees behind the club and the
// iron stair. It also shows the long rooflight.
// Guessed: which wall the stage is on (the guide fits only one well), the sizes of the rooms, the back wall, the smaller things in the yard, and the posters.
// The mural by INSA is shown only as its colours.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { courses, flags, hood, sash, sheets, type Wall } from "./classical.ts";
import { bar } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, disc, drum, face, oblong, outline, type P2, run, sides, turned, wall, words } from "./kit.ts";
import { Signs } from "./signs.ts";

const c = (s: string) => new Color(s);
const col = {
  brick: c("#8f6455"), dark: c("#7a5448"), stone: c("#cbbb9c"), slate: c("#9d9d98"), sash: c("#f6f2e8"), pane: c("#8c9896"), day: c("#dfe6df"), door: c("#3f4f58"),
  glazed: c("#efe7d2"), dado: c("#c9b48d"), tile: c("#c7ab8c"), tile2: c("#b99a7b"), ceiling: c("#f3eee0"), beam: c("#ddd3bd"), wood: c("#a67c56"), counter: c("#a4553a"), top: c("#d9bd8f"), iron: c("#4f504e"),
  blue: c("#4d7f94"), deep: c("#3e5a86"), purple: c("#6d5480"), turquoise: c("#6fb0a8"), concrete: c("#bdb6a8"), stage: c("#5b5650"), black: c("#46443f"), red: c("#c0503f"), white: c("#f7f2e4"), brass: c("#cda85c"),
  sett: c("#cfc6b4"), paving: c("#e3dac6"), rail: c("#a9aca8"), orange: c("#c98a68"), green: c("#3f5a4c"), brown: c("#94695a"), render: c("#f1ece0"), pale: c("#e4ddd0"), steel: c("#8d9290"),
};
const POSTERS = ["#c0503f", "#d9a04c", "#4d7f94", "#6d5480", "#6f9f5f", "#e7dcc0", "#46443f", "#d58aa0"].map(c), CARS = ["#8e979b", "#46484a", "#d9d5ca"].map(c);
/** The mural, from its top left to its bottom right. */
const SUNSET = ["#a83a68", "#c2474f", "#d46a45", "#dc9a58", "#d9c08a", "#8fb9ad", "#5a94ae", "#4a7396"].map(c);

/** The front corners from south to north, and the plan: u runs along the front from the alley, v goes in from the street. */
const B: Pt = [217.95, -224.5], T: Pt = [0.4381, 0.8989], L = 21.4, W = 12.45;
const P = (u: number, v: number): Pt => [B[0] + T[0] * u - T[1] * v, B[1] + T[1] * u + T[0] * v];
/** Heights: the street, the bar, the porch, the events room (raised part and dance floor), the ceiling, the eaves and the ridge. */
const STREET = 3.15, BAR = STREET + 0.78, PORCH = STREET + 0.46, RAISED = BAR - 0.11, DANCE = RAISED - 0.25, CEILING = 7.15, EAVES = 13.1, RIDGE = 16.9, FOOT = 1.8;
const BAY = 2.14, bay = (k: number) => 1.05 + k * BAY, IN = 0.4;
const FRONT = { door: [1.31, 2.55], fire: [19.85, 20.75] }, BACK = [9.25, 10.3], /** The yard at the back door. */ OUT = 4.16, GIG = [10.95, 11.95], MID = [10.4, 10.6];

let m = sheets(), solids: Poly[] = [], floors: Floor[] = [];

/** An upright box on the plan. */
function box(u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, col4: Color, lined = true, under = false) {
  const q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  q.forEach((a, i) => { const f = wall(a, q[(i + 1) % 4], 0); face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), [], 0, col4); });
  m.card.cap([q], z1, col4);
  if (under) m.card.cap([q], z0, col4, true);
  if (lined) q.forEach((a, i) => { m.ink.line([...a, z1 + 0.003], [...q[(i + 1) % 4], z1 + 0.003]); if (z1 - z0 > 0.3) m.fine.line([...a, z0], [...a, z1]); });
}
const stop = (u0: number, v0: number, u1: number, v1: number) => solids.push([[P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]]);
const floor = (u0: number, v0: number, u1: number, v1: number, z: number, col4?: Color) => { const q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; floors.push({ poly: [q], z }); if (col4) m.card.cap([q], z, col4); };
/** The four walls of a room, facing in. Each side has its own holes, set out along u or v. */
type Holes = { front?: P2[][]; back?: P2[][]; south?: P2[][]; north?: P2[][] };
function room(u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, paint: Color, holes: Holes = {}, bricks = true) {
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  const sidesOf: [Wall, (x: number) => number, P2[][]][] = [
    [wall(P(u1, v0), P(u0, v0), 0), (u) => mu - u, holes.front ?? []], [wall(P(u0, v1), P(u1, v1), 0), (u) => u - mu, holes.back ?? []],
    [wall(P(u0, v0), P(u0, v1), 0), (v) => v - mv, holes.south ?? []], [wall(P(u1, v1), P(u1, v0), 0), (v) => mv - v, holes.north ?? []],
  ];
  return sidesOf.map(([f, s, hs]) => {
    const w = f.w / 2, cut = hs.map((h) => h.map(([x, z]): P2 => [s(x), z])), low = cut.filter((h) => Math.min(...h.map((p) => p[1])) <= z0 + 0.02), high = cut.filter((h) => !low.includes(h));
    // A doorway takes a bite out of the foot of the wall.
    const foot: P2[] = [[-w, z0]];
    for (const h of low.sort((a, b) => Math.min(...a.map((p) => p[0])) - Math.min(...b.map((p) => p[0])))) { const a = Math.min(...h.map((p) => p[0])), b = Math.max(...h.map((p) => p[0])), t = Math.max(...h.map((p) => p[1])); foot.push([a, z0], [a, t], [b, t], [b, z0]); }
    face(m.card, f, [...foot, [w, z0], [w, z1], [-w, z1]], high, 0, paint);
    if (bricks) courses(m.fine, f, -w, w, z0 + 0.15, z1, 0.3, cut, 0.6);
    return f;
  });
}
/** The sides and the top of a doorway between two rooms, along u at v0..v1 or the other way round. */
function doorway(u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, along: "u" | "v", paint: Color) {
  const [a, b] = along === "v" ? [[P(u0, v0), P(u0, v1)], [P(u1, v1), P(u1, v0)]] : [[P(u1, v0), P(u0, v0)], [P(u0, v1), P(u1, v1)]];
  for (const [p, q] of [a, b]) { const f = wall(p, q, 0); face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), [], 0, paint); }
  m.card.cap([[P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]], z1, paint, true);
}

export function wharfChambers(_: Building, height: Height, roman: Font, city: City): Landmark {
  m = sheets(); solids = []; floors = [];
  city.shops = city.shops.filter((s) => !/^(Wharf Chambers Co-operative Club|Shears Yard)$/.test(s.name));
  shell(roman);
  bar23();
  events();
  yard(city, height);
  street(height);
  const signs = neighbours(city, height, roman);

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = P(L / 2, W / 2), spot = new Vector3(middle[0], 6, -middle[1]);
  return {
    group: new Group().add(body, signs.mesh(), new LineSegments(m.ink.edges(), ink), detail), solids, floors, signs: signs.all,
    pits: [[P(0.05, 0.05), P(L - 0.05, 0.05), P(L - 0.05, W - 0.05), P(0.05, W - 0.05)]],
    rooms: [{ name: "Wharf Chambers", poly: [P(0, 0), P(L, 0), P(L, W), P(0, W)] }],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(spot) * Math.tan((camera.fov * Math.PI) / 360) < 55; },
  };
}

const GLASS = { trim: col.stone, pane: col.pane, sash: col.sash };
/** A ground floor window: where it is on the plan, its sill and its top. */
const window0 = (u: number): P2[] => arch(u, 0.52, 4.75, 6.15, 8);

/** Walls, windows and roof. */
function shell(font: Font) {
  const f = wall(P(0, 0), P(L, 0), 0), s = (u: number) => u - L / 2, move = (r: P2[]): P2[] => r.map(([u, z]) => [s(u), z]);
  const holes: P2[][] = [], up = (g: Wall, x: number, high: number) => { const q = sash(m, g, x, 0.5, high, high + 2.05, GLASS, false, 2, 4); box2(g, x, high); return q; };
  const box2 = (g: Wall, x: number, high: number) => { block(m.card, g, oblong(x - 0.62, high - 0.16, x + 0.62, high), 0, 0.09, col.stone); block(m.card, g, oblong(x - 0.64, high + 2.05, x + 0.64, high + 2.3), 0, 0.03, col.stone); };
  for (let k = 0; k < 10; k++) for (const z of [7.85, 10.75]) holes.push(up(f, s(bay(k)), z));
  for (let k = 1; k < 9; k++) {
    const x = s(bay(k));
    holes.push(sash(m, f, x, 0.52, 4.75, 6.67, GLASS, true, 2, 2));
    hood(m, f, x, 0.52, 6.15, 0.24, 0.03, col.dark);
    block(m.card, f, oblong(x - 0.64, 4.6, x + 0.64, 4.75), 0, 0.09, col.stone);
  }
  for (const k of [1, 3]) { words(m.card, f, font, "WHARF", 0.2, s(bay(k)), 5.42, -0.262, col.white); words(m.card, f, font, "CHAMBERS", 0.145, s(bay(k)), 5.18, -0.262, col.white); }
  const door = oblong(s(FRONT.door[0]), PORCH - 0.02, s(FRONT.door[1]), 6), fire = oblong(s(FRONT.fire[0]), DANCE - 0.02, s(FRONT.fire[1]), 5.85);
  const wide = (d: P2[]): P2[] => [[d[0][0], FOOT], [d[0][0], d[2][1]], [d[1][0], d[2][1]], [d[1][0], FOOT]];
  face(m.card, f, [[-L / 2, FOOT], ...wide(door), ...wide(fire), [L / 2, FOOT], [L / 2, EAVES], [-L / 2, EAVES]], holes, 0, col.brick);
  courses(m.fine, f, -L / 2, L / 2, 3.4, EAVES, 0.3, [...holes, door, fire], 0.5);
  // Door cases: a plain one for the bar, and one with a pediment for the old office door, which is now the fire exit.
  for (const [d, high] of [[door, false], [fire, true]] as const) {
    const [a, b, t] = [d[0][0], d[1][0], d[2][1]];
    for (const [x0, x1] of [[a - 0.22, a], [b, b + 0.22]]) block(m.card, f, oblong(x0, 3, x1, t + 0.1), 0, 0.12, high ? col.dark : col.stone);
    block(m.card, f, oblong(a - 0.3, t + 0.1, b + 0.3, t + 0.34), 0, 0.2, high ? col.dark : col.stone);
    outline(m.ink, f, oblong(a, 3.2, b, t), 0.004);
    if (high) { block(m.card, f, [[a - 0.34, t + 0.34], [b + 0.34, t + 0.34], [(a + b) / 2, t + 0.95]], 0, 0.2, col.dark); outline(m.ink, f, [[a - 0.34, t + 0.34], [b + 0.34, t + 0.34], [(a + b) / 2, t + 0.95]], 0.205); }
  }
  run(m.card, f, -L / 2, L / 2, [[0, EAVES - 0.35], [0.08, EAVES - 0.3], [0.08, EAVES - 0.12], [0.22, EAVES - 0.05], [0.22, EAVES]], col.dark, m.ink);
  bar(m.card, at(f, s(bay(7) + BAY / 2), 3.1, 0.08), at(f, s(bay(7) + BAY / 2), EAVES - 0.2, 0.08), 0.05, col.black);
  outline(m.ink, f, oblong(-L / 2, FOOT, L / 2, EAVES), 0.004);

  // The back, with the door from the car park.
  const g = wall(P(L, W), P(0, W), 0), b = (u: number) => L / 2 - u, back: P2[][] = [];
  for (let k = 0; k < 10; k += 1) for (const z of [7.85, 10.75]) if (!(k === 5 && z < 8) && !(k === 2 && z > 10)) back.push(up(g, b(bay(k)), z));
  for (const u of [4, 6.4]) { back.push(sash(m, g, b(u), 0.52, 5.0, 6.67, GLASS, true, 2, 2)); hood(m, g, b(u), 0.52, 6.15, 0.24, 0.03, col.dark); }
  const rear = oblong(b(BACK[1]), BAR - 0.02, b(BACK[0]), 6.1);
  face(m.card, g, [[-L / 2, FOOT], ...wide(rear), [L / 2, FOOT], [L / 2, EAVES], [-L / 2, EAVES]], back, 0, col.brick);
  courses(m.fine, g, -L / 2, L / 2, 4.2, EAVES, 0.3, [...back, rear], 0.5);
  outline(m.ink, g, oblong(-L / 2, FOOT, L / 2, EAVES), 0.004); outline(m.ink, g, rear, 0.004);
  // The two upper doors onto the fire escape.
  for (const [k, z] of [[5, 7.5], [2, 10.7]]) { block(m.card, g, oblong(b(bay(k)) - 0.45, z, b(bay(k)) + 0.45, z + 2.05), 0, 0.05, col.door); outline(m.ink, g, oblong(b(bay(k)) - 0.45, z, b(bay(k)) + 0.45, z + 2.05), 0.055); }

  // Gables: plain to the alley, painted to the north.
  const top = (x: number) => RIDGE - (Math.abs(x) * (RIDGE - EAVES)) / (W / 2), gable: P2[] = [[-W / 2, FOOT], [W / 2, FOOT], [W / 2, EAVES], [0, RIDGE], [-W / 2, EAVES]];
  const south = wall(P(0, W), P(0, 0), 0), north = wall(P(L, 0), P(L, W), 0);
  const attic = [sash(m, south, 0, 0.45, 13.2, 14.7, GLASS, false, 2, 3), ...[-4.05, -1.35, 1.35, 4.05].flatMap((x) => [7.85, 10.75].map((h) => sash(m, south, x, 0.45, h, h + 1.65, GLASS, false, 2, 3)))];
  face(m.card, south, gable, attic, 0, col.brick);
  courses(m.fine, south, -W / 2, W / 2, 3.4, EAVES, 0.3, attic, 0.5);
  mural(north, top);
  box(0.02, 0.02, L - 0.02, W - 0.02, CEILING + 0.02, CEILING + 0.3, col.beam, false, true); // the floor above, which also keeps the sun out of the rooms
  for (const e of [south, north]) { outline(m.ink, e, gable, 0.006); for (const sg of [-1, 1]) block(m.card, e, sg < 0 ? [[-W / 2 - 0.15, EAVES - 0.05], [0, RIDGE + 0.05], [0, RIDGE + 0.28], [-W / 2 - 0.15, EAVES + 0.18]] : [[0, RIDGE + 0.05], [W / 2 + 0.15, EAVES - 0.05], [W / 2 + 0.15, EAVES + 0.18], [0, RIDGE + 0.28]], -0.3, 0.06, col.stone, true); }
  // Slates, with a line for every few courses.
  const lip = 0.24, drop = (lip * (RIDGE - EAVES)) / (W / 2), eave = [[P(0, -lip), P(L, -lip)], [P(L, W + lip), P(0, W + lip)]], ridge = [P(0, W / 2), P(L, W / 2)];
  for (const [i, [p, q]] of eave.entries()) {
    const [r1, r0] = i ? [ridge[0], ridge[1]] : [ridge[1], ridge[0]], A = [...p, EAVES - drop + 0.12], C = [...q, EAVES - drop + 0.12], D = [...r1, RIDGE + 0.12], E = [...r0, RIDGE + 0.12];
    m.card.tri(A, C, D, col.slate); m.card.tri(A, D, E, col.slate);
    const F2 = wall(p, q, 0); face(m.card, F2, oblong(-L / 2, EAVES - drop - 0.05, L / 2, EAVES - drop + 0.12), [], 0, col.dark);
    m.card.tri([...p, EAVES - drop - 0.05], [...(i ? P(0, W) : P(L, 0)), EAVES - 0.05], [...q, EAVES - drop - 0.05], col.dark); m.card.tri([...p, EAVES - drop - 0.05], [...(i ? P(L, W) : P(0, 0)), EAVES - 0.05], [...(i ? P(0, W) : P(L, 0)), EAVES - 0.05], col.dark);
    m.ink.line(A, C); m.ink.line(D, E);
    if (!i) rooflight();
    for (let k = 1; k < 14; k++) { const t = k / 14, mix = (x: number[], y: number[]) => x.map((v, j) => v + (y[j] - v) * t + (j === 2 ? 0.01 : 0)); const [x, y] = [mix(A, E), mix(C, D)]; m.fine.line(x, y); }
  }
}

/** The long rooflight on the street side, and a stack behind the ridge. */
function rooflight() {
  const z = (v: number, up: number) => EAVES + 0.12 + ((RIDGE - EAVES) * v) / (W / 2) + up, [v0, v1, a, b] = [1.7, 3.7, 3.6, 17.2], n = 26, on = (u: number, v: number, up: number) => [...P(u, v), z(v, up)];
  const lid = (u0: number, u1: number, p: number, q: number, up: number, paint: Color) => { const [A, C, D, E] = [on(u0, p, up), on(u1, p, up), on(u1, q, up), on(u0, q, up)]; m.card.tri(A, C, D, paint); m.card.tri(A, D, E, paint); };
  lid(a, b, v0, v1, 0.1, col.pane);
  for (const [p, q] of [[v0 - 0.06, v0 + 0.06], [v1 - 0.06, v1 + 0.06]]) lid(a - 0.06, b + 0.06, p, q, 0.13, col.sash);
  for (let k = 0; k <= n; k++) { const u = a + ((b - a) * k) / n; lid(u - 0.035, u + 0.035, v0, v1, 0.12, col.sash); }
  for (const [p, q] of [[[a, v0], [b, v0]], [[b, v0], [b, v1]], [[b, v1], [a, v1]], [[a, v1], [a, v0]]]) { const A = on(p[0], p[1], -0.05), C = on(q[0], q[1], -0.05), D = on(q[0], q[1], 0.12), E = on(p[0], p[1], 0.12); m.card.tri(A, C, D, col.sash); m.card.tri(A, D, E, col.sash); m.ink.line(E, D); }
  box(9.6, 5.1, 10.4, 5.8, RIDGE - 1.2, RIDGE + 0.75, col.orange); box(9.52, 5.02, 10.48, 5.88, RIDGE + 0.75, RIDGE + 0.87, col.stone, true, true);
}

/** A sunset over the whole gable, in small flat pieces like cut paper, and the pale sun in it. */
function mural(f: Wall, top: (x: number) => number) {
  const n = 18, w = f.w / n, h = 0.75, LOW = 3.9, sun: [number, number, number] = [0.5, 8.4, 1.35];
  face(m.card, f, oblong(-f.w / 2, FOOT, f.w / 2, LOW), [], 0, col.brick);
  const shade = (x: number, z: number) => { const t = Math.max(0, Math.min(0.999, ((x + f.w / 2) / f.w) * 0.55 + (1 - (z - LOW) / (RIDGE - LOW)) * 0.55 - 0.05)) * (SUNSET.length - 1), i = Math.floor(t); return SUNSET[i].clone().lerp(SUNSET[i + 1], t - i); };
  for (let i = 0; i < n; i++) for (let z = LOW; z < RIDGE; z += h) {
    const [a, b] = [-f.w / 2 + i * w, -f.w / 2 + (i + 1) * w], [ta, tb] = [Math.min(z + h, top(a)), Math.min(z + h, top(b))];
    if (Math.max(ta, tb) < z + 1e-3) continue;
    const cut = (x0: number, x1: number, z0: number, z1: number) => x0 + ((x1 - x0) * (z - z0)) / (z1 - z0), paint = shade((a + b) / 2, z + h / 2);
    if (ta <= z) face(m.card, f, [[cut(a, b, top(a), top(b)), z], [b, z], [b, tb]], [], 0, paint);
    else if (tb <= z) face(m.card, f, [[a, z], [cut(a, b, top(a), top(b)), z], [a, ta]], [], 0, paint);
    else if (ta < z + h && tb >= z + h) { const x = a + ((b - a) * (z + h - ta)) / (top(b) - top(a)); face(m.card, f, [[a, z], [b, z], [b, z + h], [x, z + h], [a, ta]], [], 0, paint); }
    else if (tb < z + h && ta >= z + h) { const x = b - ((b - a) * (z + h - tb)) / (top(a) - top(b)); face(m.card, f, [[a, z], [b, z], [b, tb], [x, z + h], [a, z + h]], [], 0, paint); }
    else face(m.card, f, [[a, z], [b, z], [b, tb], [a, ta]], [], 0, paint);
  }
  face(m.card, f, disc(sun[0], sun[1], sun[2], 28), [], 0.012, c("#e8ebee"));
  outline(m.ink, f, disc(sun[0], sun[1], sun[2], 28), 0.016);
}

/** Daylight behind a window, seen from inside. */
function lit(f: Wall, s: number, hole: P2[]) {
  const h = hole.map(([x, z]): P2 => [x + s, z]);
  sides(m.card, f, h, -0.07, 0, col.sash, true);
  face(m.card, f, h, [], -0.07, col.day);
  outline(m.ink, f, h, 0.004);
  const x = h.map((p) => p[0]), z = h.map((p) => p[1]), [a, b, lo, hi] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
  for (const k of [0.5]) face(m.card, f, oblong(a + (b - a) * k - 0.025, lo, a + (b - a) * k + 0.025, hi - 0.02), [], -0.06, col.sash);
  face(m.card, f, oblong(a, (lo + hi) / 2 - 0.03, b, (lo + hi) / 2 + 0.03), [], -0.058, col.sash);
}

/** Glass in a timber screen: a row of tall panes from a sill upwards. */
function panes(f: Wall, s0: number, s1: number, sill: number, n: number) {
  for (let k = 0; k < n; k++) { const w = (s1 - s0) / n, g = oblong(s0 + k * w + 0.03, sill, s0 + (k + 1) * w - 0.03, CEILING - 0.35); face(m.card, f, g, [], 0.01, col.day); outline(m.ink, f, g, 0.014); }
}

/** Posters, thick on the wall wherever there is room. */
function posters(f: Wall, s0: number, s1: number, z: number, seed: number) {
  const chance = (i: number) => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (let s = s0, i = 0; s < s1 - 0.5; i++) {
    const w = 0.3 + chance(i) * 0.3, h = w * 1.4, y = z + (chance(i + 50) - 0.5) * 0.5, p = POSTERS[Math.floor(chance(i + 99) * POSTERS.length)];
    face(m.card, f, oblong(s, y, s + w, y + h), [], 0.012 + (seed % 2) * 0.006, p); outline(m.fine, f, oblong(s, y, s + w, y + h), 0.022);
    for (const k of [0.3, 0.42, 0.75]) m.fine.line(at(f, s + w * 0.15, y + h * k, 0.022), at(f, s + w * (0.5 + chance(i + k * 100) * 0.35), y + h * k, 0.022));
    s += w + 0.12 + chance(i + 7) * 0.5;
  }
}

/** Tiles underfoot. */
function tiles(u0: number, v0: number, u1: number, v1: number, z: number) {
  for (let u = Math.ceil(u0 / 0.6) * 0.6; u < u1; u += 0.6) m.fine.line([...P(u, v0), z + 0.006], [...P(u, v1), z + 0.006]);
  for (let v = Math.ceil(v0 / 0.6) * 0.6; v < v1; v += 0.6) m.fine.line([...P(u0, v), z + 0.006], [...P(u1, v), z + 0.006]);
}

function stool(u: number, v: number, z: number, h: number, seat: Color) {
  drum(m.card, P(u, v), z + h - 0.05, z + h, 0.17, 0.17, seat, 8);
  m.card.cap([Array.from({ length: 8 }, (_, i): Pt => { const [x, y] = P(u, v), a = (i / 8) * 2 * Math.PI; return [x + 0.17 * Math.cos(a), y + 0.17 * Math.sin(a)]; })], z + h - 0.05, seat, true);
  for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [0, 0.13]]) bar(m.card, [...P(u + a * 1.4, v + b * 1.4), z], [...P(u + a, v + b), z + h - 0.05], 0.018, col.iron);
}
function pendant(u: number, v: number, z: number, shade: Color) {
  m.ink.line([...P(u, v), CEILING], [...P(u, v), z + 0.25]);
  turned(m.card, P(u, v), z, [[0.2, 0], [0.17, 0.08], [0.05, 0.25]], shade, 8, m.fine, [0]);
  turned(m.card, P(u, v), z - 0.07, [[0, 0], [0.07, 0.05], [0.05, 0.12]], col.white, 6);
}

/** The bar room, from the alley to the middle wall. */
function bar23() {
  const [u0, v0, u1, v1] = [IN, IN, MID[0], W - IN], front = [1, 2, 3, 4].map((k) => window0(bay(k)).filter(([u]) => u < u1)), rearW = [4, 6.4].map((u) => arch(u, 0.52, 5, 6.15, 8));
  const wins = front.filter((_, i) => bay(i + 1) + 0.6 < u1);
  const [F, R, S, N] = room(u0, v0, u1, v1, BAR - 0.4, CEILING, col.glazed, { front: [...wins, oblong(FRONT.door[0], BAR - 0.4, FRONT.door[1], 6)], back: [...rearW, oblong(BACK[0], BAR - 0.4, BACK[1], 6.1)], north: [oblong(GIG[0], BAR - 0.4, GIG[1], BAR + 2.1)] });
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  for (const h of wins) { const g = h.map(([u, z]): P2 => [mu - u, z]).reverse(); lit(F, 0, g); }
  for (const h of rearW) lit(R, 0, h.map(([u, z]): P2 => [u - mu, z]));
  // Floor, in tiles; lower in the porch.
  const [a, b] = FRONT.door, D = 1.6, q = (u: number, v: number, x: number, y: number) => floor(u, v, x, y, BAR, col.tile);
  q(u0, v0, 1, v1); q(2.85, v0, u1, v1); q(1, D, 2.85, v1);
  floor(1, D - 0.3, 2.85, D, PORCH + 0.16, col.concrete); floor(1, v0, 2.85, D - 0.3, PORCH, col.concrete); floor(a, 0, b, v0, PORCH, col.concrete);
  for (const [v, z0, z1, c4] of [[D - 0.3, PORCH, PORCH + 0.16, col.concrete], [D, PORCH + 0.16, BAR, col.tile2]] as const) { const f = wall(P(1, v), P(2.85, v), 0); face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), [], 0, c4); m.ink.line([...P(1, v), z1], [...P(2.85, v), z1]); }
  tiles(u0, D, u1, v1, BAR);
  // The porch: a painted timber screen with glass in it, up to the ceiling, and its doors folded back.
  for (const u of [1, 2.77]) { box(u, v0, u + 0.08, D, PORCH - 0.1, CEILING, col.door, false); for (const f of [wall(P(u + 0.08, v0), P(u + 0.08, D), 0), wall(P(u, D), P(u, v0), 0)]) panes(f, -0.48, 0.48, BAR + 0.95, 2); }
  for (const [f, sg] of [[wall(P(1.08, D - 0.08), P(2.77, D - 0.08), 0), 1], [wall(P(2.85, D), P(1, D), 0), -1]] as const) {
    const mid = sg > 0 ? 1.925 : 1.925, x = [a, b].map((u) => (u - mid) * sg).sort((p, r2) => p - r2), w = f.w / 2, foot = sg > 0 ? PORCH : BAR, top = BAR + 2.15;
    face(m.card, f, [[-w, foot], [x[0], foot], [x[0], top], [x[1], top], [x[1], foot], [w, foot], [w, CEILING], [-w, CEILING]], [], 0, col.door);
    outline(m.ink, f, oblong(x[0], foot, x[1], top), 0.004);
    for (let k = 0; k < 3; k++) { const s0 = -0.58 + k * 0.4, g = oblong(s0, top + 0.12, s0 + 0.36, CEILING - 0.35); if (CEILING - 0.35 > top + 0.3) { face(m.card, f, g, [], 0.01, col.day); outline(m.ink, f, g, 0.014); } }
  }
  doorway(a, D - 0.08, b, D, PORCH, BAR + 2.15, "v", col.door);
  doorway(a, 0, b, v0, PORCH - 0.4, 6, "v", col.stone);
  for (const u of [a + 0.03, b - 0.09]) box(u, 0.12, u + 0.06, 0.74, PORCH, 5.95, col.door);
  // The little wall that keeps the draught off the seats.
  box(2.87, D + 0.01, 2.99, D + 0.83, BAR, BAR + 1.45, col.glazed, false); box(2.84, D + 0.01, 3.02, D + 0.86, BAR + 1.45, BAR + 1.5, col.wood, true, true);
  for (const f of [wall(P(2.99, D), P(2.99, D + 0.83), 0), wall(P(2.87, D + 0.83), P(2.87, D), 0)]) courses(m.fine, f, -f.w / 2, f.w / 2, BAR + 0.15, BAR + 1.4, 0.3, [], 0.4);

  // Toilets, then the bar along the same wall.
  room(u0 + 0.02, 3.9, 2.8, 6.3, BAR, CEILING, col.turquoise, { north: [oblong(4.1, BAR, 5.2, BAR + 2.2)] }, false);
  { const e = wall(P(2.9, 3.8), P(2.9, 6.4), 0), k = (v: number) => v - 5.1; face(m.card, e, [[-1.3, BAR], [k(4.1), BAR], [k(4.1), BAR + 2.2], [k(5.2), BAR + 2.2], [k(5.2), BAR], [1.3, BAR], [1.3, CEILING], [-1.3, CEILING]], [], 0, col.glazed); outline(m.ink, e, oblong(k(4.1), BAR, k(5.2), BAR + 2.2), 0.004); courses(m.fine, e, -1.3, 1.3, BAR + 0.15, CEILING, 0.3, [oblong(k(4.1), BAR, k(5.2), BAR + 2.2)], 0.6); posters(e, 0.2, 1.3, BAR + 1.3, 5); }
  for (const [p, r] of [[P(u0, 3.8), P(2.9, 3.8)], [P(2.9, 6.4), P(u0, 6.4)]]) { const e = wall(p, r, 0), x = e.w / 2; face(m.card, e, oblong(-x, BAR, x, CEILING), [], 0, col.glazed); courses(m.fine, e, -x, x, BAR + 0.15, CEILING, 0.3, [], 0.6); if (e.n[0] * T[0] + e.n[1] * T[1] < 0 || p[0] < r[0]) posters(e, -1, 1.1, BAR + 1.3, 8); }
  doorway(2.8, 4.1, 2.9, 5.2, BAR, BAR + 2.2, "u", col.turquoise);
  box(u0 + 0.03, 5.4, 2.0, 6.25, BAR, BAR + 2.1, c("#8cc2ba")); stop(u0, 5.4, 2, 6.3); { const e = wall(P(u0, 5.4), P(2, 5.4), 0); for (const x of [-0.42, 0.38]) { block(m.card, e, oblong(x - 0.33, BAR + 0.1, x + 0.33, BAR + 1.95), 0, 0.03, col.white); m.ink.line(at(e, x + 0.24, BAR + 1, 0.035), at(e, x + 0.28, BAR + 1, 0.035)); } }
  box(1.75, 6.7, 2.35, 11.2, BAR, BAR + 1.03, col.counter, false); box(1.68, 6.65, 2.45, 11.25, BAR + 1.03, BAR + 1.08, col.top, true, true);
  { const e = wall(P(2.35, 6.7), P(2.35, 11.2), 0); for (let x = -1.95; x < 2.1; x += 0.6) outline(m.fine, e, oblong(x - 0.25, BAR + 0.12, x + 0.25, BAR + 0.92), 0.005); }
  stop(u0, 6.4, 2.45, 11.25);
  // Shelves of bottles, and the pumps.
  for (const z of [1.15, 1.5, 1.85]) { box(u0 + 0.01, 6.8, u0 + 0.26, 11, BAR + z - 0.03, BAR + z, col.wood, true, true); for (let v = 6.95, i = 0; v < 10.9; v += 0.17, i++) { const k = Math.abs(Math.sin(i * 7.1 + z * 31)); if (k > 0.2) turned(m.card, P(u0 + 0.14, v), BAR + z, [[0.035, 0], [0.035, 0.13 + k * 0.05], [0.012, 0.2 + k * 0.04], [0.012, 0.25 + k * 0.04]], [col.green, col.brass, col.red, col.pane, col.white][Math.floor(k * 37) % 5], 5); } }
  box(u0 + 0.01, 6.7, u0 + 0.6, 11.1, BAR, BAR + 0.9, col.iron);
  for (const v of [7.6, 7.85, 8.1, 8.35]) { box(1.98, v, 2.06, v + 0.07, BAR + 1.08, BAR + 1.42, col.brass); box(1.97, v - 0.01, 2.07, v + 0.08, BAR + 1.42, BAR + 1.56, POSTERS[Math.floor(v * 4) % 8]); }
  box(1.85, 9.6, 2.15, 9.95, BAR + 1.08, BAR + 1.38, col.black);
  for (const [i, v] of [7.3, 8.8, 10.3].entries()) pendant(2.05, v, BAR + 2.15, i === 1 ? col.white : col.red);
  for (const v of [7.2, 8.1, 9, 9.9]) stool(2.85, v, BAR, 0.72, col.wood);

  // Three iron pillars down the middle, with the beam they carry.
  for (const v of [3.4, 6.4, 9.4]) { turned(m.card, P(5.7, v), BAR, [[0.14, 0], [0.14, 0.12], [0.085, 0.2], [0.075, 2.7], [0.17, 2.95], [0.17, CEILING - BAR - 0.28]], col.iron, 10, m.ink, [1, 4]); stop(5.61, v - 0.09, 5.79, v + 0.09); }
  // Blue seats under the front windows and round the corner, with low tables.
  box(3.3, v0 + 0.01, u1 - 0.01, 1.05, BAR, BAR + 0.47, col.blue); box(3.3, v0 + 0.01, u1 - 0.01, 0.56, BAR + 0.47, BAR + 0.8, col.blue);
  box(u1 - 0.65, 1.05, u1 - 0.01, 3.4, BAR, BAR + 0.47, col.blue); box(u1 - 0.17, 1.05, u1 - 0.01, 3.4, BAR + 0.47, BAR + 0.85, col.blue);
  for (let u = 4.9; u < u1 - 0.3; u += 1) m.fine.line([...P(u, 0.56), BAR + 0.474], [...P(u, 1.05), BAR + 0.474]);
  stop(3.3, v0, u1, 1.05); stop(u1 - 0.65, 1.05, u1, 3.4);
  for (const u of [4.9, 6.8, 8.7]) {
    turned(m.card, P(u, 1.65), BAR, [[0.2, 0], [0.2, 0.03], [0.03, 0.05], [0.03, 0.53], [0.33, 0.54], [0.33, 0.57]], col.steel, 10, m.ink, [5]);
    m.card.cap([Array.from({ length: 10 }, (_, i): Pt => { const [x, y] = P(u, 1.65), a = (i / 10) * 2 * Math.PI + Math.PI / 8; return [x + 0.33 * Math.cos(a), y + 0.33 * Math.sin(a)]; })], BAR + 0.535, col.steel, true);
    solids.push([[P(u - 0.25, 1.4), P(u + 0.25, 1.4), P(u + 0.25, 1.9), P(u - 0.25, 1.9)]]);
    stool(u - 0.1, 2.35, BAR, 0.51, col.red);
    m.card.cap([[P(u - 0.05, 1.6), P(u + 0.03, 1.6), P(u + 0.03, 1.68), P(u - 0.05, 1.68)]], BAR + 0.58, col.white);
  }
  for (const [u, v] of [[7.4, 4.5], [9.2, 5], [7.4, 6.9], [9.2, 7.4], [7.4, 9.2], [4.6, 11.2]]) {
    box(u - 0.6, v - 0.3, u + 0.6, v + 0.3, BAR + 0.82, BAR + 0.87, col.top, true, true);
    for (const [a4, b4] of [[-0.54, -0.24], [0.54, -0.24], [0.54, 0.24], [-0.54, 0.24]]) bar(m.card, [...P(u + a4, v + b4), BAR], [...P(u + a4, v + b4), BAR + 0.82], 0.022, col.iron);
    stop(u - 0.55, v - 0.25, u + 0.55, v + 0.25);
    for (const [a4, b4] of [[-0.3, -0.52], [0.32, -0.5], [-0.32, 0.52], [0.3, 0.5]]) stool(u + a4, v + b4, BAR, 0.65, col.wood);
    drum(m.card, P(u + 0.2, v - 0.05), BAR + 0.87, BAR + 1.01, 0.035, 0.042, col.brass, 7); drum(m.card, P(u - 0.25, v + 0.08), BAR + 0.87, BAR + 1.01, 0.035, 0.042, col.brown, 7);
    pendant(u, v, BAR + 2.2, col.white);
  }
  posters(N, mv - 10.6, mv - 3.6, BAR + 1.25, 1); posters(N, mv - 9.5, mv - 4, BAR + 2.05, 2); posters(R, -4.6, -2.2, BAR + 1.2, 3); posters(S, -4.4, -2.6, BAR + 1.3, 4);

  // The lobby behind the back door, which serves both rooms.
  for (const [p, r, back] of [[P(9.1, 10.75), P(9.1, v1), 0], [P(9, v1), P(9, 10.65), 0]] as const) { const e = wall(p, r, 0); face(m.card, e, oblong(-e.w / 2, BAR + back, e.w / 2, CEILING), [], 0, col.wood); }
  for (const e of [wall(P(9, 10.65), P(MID[0], 10.65), 0), wall(P(MID[0], 10.75), P(9.1, 10.75), 0)]) {
    const mid = (9.05 + MID[0]) / 2, sg = e.t[0] * T[0] + e.t[1] * T[1] > 0 ? 1 : -1, x = [9.25, 10.25].map((u) => (u - mid) * sg).sort((p, r) => p - r);
    face(m.card, e, [[-e.w / 2, BAR], [x[0], BAR], [x[0], BAR + 2.1], [x[1], BAR + 2.1], [x[1], BAR], [e.w / 2, BAR], [e.w / 2, CEILING], [-e.w / 2, CEILING]], [], 0, col.wood);
  }
  doorway(9.25, 10.65, 10.25, 10.75, BAR, BAR + 2.1, "v", col.wood);
  doorway(BACK[0], v1, BACK[1], W, BAR - 0.4, 6.1, "v", col.stone);
  // A wooden ramp down from the yard, which is higher.
  { const r0 = 11.67, z = (v: number) => BAR + 0.005 + (OUT - BAR) * Math.max(0, Math.min(1, (v - r0) / (W + 0.03 - r0))), g = [P(BACK[0], r0), P(BACK[1], r0), P(BACK[1], W + 0.03), P(BACK[0], W + 0.03)], deep = ([x, y]: Pt) => -(x - B[0]) * T[1] + (y - B[1]) * T[0]; m.card.cap([g], (p) => z(deep(p)), col.wood); floors.push({ poly: [g], z: (x, y) => z(deep([x, y])) }); for (const [p, e] of [[g[1], g[2]], [g[3], g[0]]]) { const l = [...p, BAR - 0.1], k = [...e, BAR - 0.1]; m.card.tri(l, k, [...e, z(deep(e))], col.wood); m.card.tri(l, [...e, z(deep(e))], [...p, z(deep(p))], col.wood); } }
  box(BACK[0] - 0.98, W + 0.02, BACK[0] - 0.02, W + 0.08, BAR, 6.05, col.door);
  ceiling(u0, v0, u1, v1, 5.7);
}

function ceiling(u0: number, v0: number, u1: number, v1: number, beamAt: number) {
  m.card.cap([[P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]], CEILING, col.ceiling, true);
  box(beamAt - 0.14, v0, beamAt + 0.14, v1, CEILING - 0.28, CEILING - 0.001, col.beam, false, true);
  for (let v = 1.9; v < v1 - 1; v += 1.5) for (const [a, b] of [[u0, beamAt - 0.14], [beamAt + 0.14, u1]]) box(a, v - 0.06, b, v + 0.06, CEILING - 0.16, CEILING - 0.001, col.beam, false, true);
}

/** The events room: stage to the street, dance floor in front of it, and a raised part at the back. */
function events() {
  const [u0, v0, u1, v1] = [MID[1], IN, L - IN, W - IN], EDGE = 8.6;
  const [, , S, N] = room(u0, v0, u1, v1, DANCE - 0.3, CEILING, col.glazed, { front: [oblong(FRONT.fire[0], DANCE - 0.3, FRONT.fire[1], 5.85)], south: [oblong(GIG[0], DANCE - 0.3, GIG[1], BAR + 2.1)] });
  doorway(MID[0], GIG[0], MID[1], GIG[1], DANCE - 0.3, BAR + 2.1, "u", col.wood);
  floor(MID[0], GIG[0], MID[1], GIG[1], BAR, col.wood);
  doorway(FRONT.fire[0], 0, FRONT.fire[1], v0, DANCE - 0.3, 5.85, "v", col.stone);
  floor(FRONT.fire[0], -0.05, FRONT.fire[1], v0, DANCE - 0.02, col.concrete);
  box(FRONT.fire[0] + 0.02, 0.1, FRONT.fire[0] + 0.07, 0.85, DANCE, 5.8, col.door);
  floor(u0, v0, u1, EDGE, DANCE, col.tile); floor(u0, EDGE, u1, v1, RAISED, col.concrete);
  tiles(u0, v0, u1, EDGE, DANCE);
  { const e = wall(P(u0, EDGE), P(u1, EDGE), 0); face(m.card, e, oblong(-e.w / 2, DANCE, e.w / 2, RAISED), [], 0, col.tile2); m.ink.line([...P(u0, EDGE), RAISED + 0.003], [...P(u1, EDGE), RAISED + 0.003]); }
  // The wooden ramp down, by the door.
  const slope = (a: Pt[], za: number, zb: number, paint: Color, up: Pt, l: number, o: Pt) => { const z = ([x, y]: Pt) => za + (zb - za) * Math.max(0, Math.min(1, ((x - o[0]) * up[0] + (y - o[1]) * up[1]) / l)); m.card.cap([a], z, paint); floors.push({ poly: [a], z: (x, y) => z([x, y]) }); a.forEach((p, i) => { const e = a[(i + 1) % a.length]; m.card.tri([...p, DANCE - 0.05], [...e, DANCE - 0.05], [...e, z(e)], paint); m.card.tri([...p, DANCE - 0.05], [...e, z(e)], [...p, z(p)], paint); m.ink.line([...p, z(p) + 0.004], [...e, z(e) + 0.004]); }); };
  slope([P(u0 + 0.1, 7.34), P(12.45, 7.34), P(12.45, EDGE), P(u0 + 0.1, EDGE)], DANCE + 0.005, RAISED, col.wood, [-T[1], T[0]], 1.26, P(u0, 7.34));
  // Pew, step and built-in seats.
  box(12.7, EDGE - 0.42, 19, EDGE - 0.06, DANCE, DANCE + 0.48, col.wood); box(12.7, EDGE - 0.06, 19, EDGE - 0.01, DANCE, DANCE + 0.95, col.wood); stop(12.7, EDGE - 0.42, 19, EDGE);
  box(12.3, v1 - 0.6, u1 - 0.01, v1 - 0.01, RAISED, RAISED + 0.45, col.counter); box(u1 - 0.6, EDGE + 0.4, u1 - 0.01, v1 - 0.6, RAISED, RAISED + 0.45, col.counter); stop(12.3, v1 - 0.6, u1, v1); stop(u1 - 0.6, EDGE + 0.4, u1, v1 - 0.6);
  // The desk for the sound.
  box(15.1, 9.2, 17, 9.9, RAISED, RAISED + 0.9, col.black); box(15.3, 9.3, 16.8, 9.8, RAISED + 0.9, RAISED + 0.98, col.steel); stop(15.1, 9.2, 17, 9.9);
  for (let i = 0; i < 12; i++) { box(15.4 + i * 0.11, 9.38, 15.44 + i * 0.11, 9.43, RAISED + 0.98, RAISED + 1.01, POSTERS[i % 6], false); m.fine.line([...P(15.42 + i * 0.11, 9.5), RAISED + 0.985], [...P(15.42 + i * 0.11, 9.74), RAISED + 0.985]); }

  // The stage, with a deep blue wall behind it, and a ramp on the left as the band sees it.
  const TOP = DANCE + 0.5, s0 = u0 + 0.5, s1 = 18.3, V = 3.3;
  box(s0, v0 + 0.01, s1, V, DANCE, TOP, col.stage); floors.push({ poly: [[P(s0, v0), P(s1, v0), P(s1, V), P(s0, V)]], z: TOP });
  slope([P(s1, 1.1), P(19.45, 1.1), P(19.45, V), P(s1, V)], TOP, DANCE + 0.01, col.wood, [-T[1], T[0]], V - 1.1, P(s1, 1.1));
  box(s1, v0 + 0.01, 19.45, 1.1, DANCE, TOP, col.stage); floors.push({ poly: [[P(s1, v0), P(19.45, v0), P(19.45, 1.1), P(s1, 1.1)]], z: TOP });
  { const f = wall(P(s1, v0 + 0.02), P(s0, v0 + 0.02), 0); face(m.card, f, oblong(-f.w / 2, TOP, f.w / 2, CEILING - 0.3), [], 0, col.deep); }
  // Drums, amplifiers, microphones, and a stack of speakers on each side.
  const [du, dv] = [14.7, 1.5];
  for (const [u, v, z, r, h, paint] of [[du, dv + 0.15, 0.02, 0.28, 0.5, col.red], [du - 0.42, dv + 0.3, 0.62, 0.16, 0.2, col.red], [du + 0.42, dv + 0.3, 0.62, 0.17, 0.22, col.red], [du + 0.75, dv - 0.2, 0.3, 0.22, 0.38, col.red], [du - 0.72, dv - 0.15, 0.55, 0.18, 0.14, col.white], [du, dv - 0.6, 0.45, 0.17, 0.08, col.black]] as const) { drum(m.card, P(u, v), TOP + z, TOP + z + h, r, r, paint, 12); m.card.cap([Array.from({ length: 12 }, (_, i): Pt => { const [x, y] = P(u, v), a = (i / 12) * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a)]; })], TOP + z, paint, true); for (const q of [0, Math.PI]) bar(m.card, [...P(u + 0.1 * Math.cos(q), v), TOP], [...P(u + 0.1 * Math.cos(q), v), TOP + z], 0.012, col.steel); }
  for (const [u, v, z] of [[du - 1, dv + 0.3, 1.05], [du + 1, dv + 0.25, 1.15]]) { bar(m.card, [...P(u, v), TOP], [...P(u, v), TOP + z], 0.012, col.steel); turned(m.card, P(u, v), TOP + z, [[0.22, 0], [0.04, 0.04], [0.01, 0.05]], col.brass, 12); turned(m.card, P(u, v), TOP + z - 0.02, [[0.01, 0], [0.22, 0.02]], col.brass, 12); }
  for (const [u, w2, h] of [[12.3, 0.7, 0.8], [17, 0.75, 1.05]]) { box(u, 0.75, u + w2, 1.15, TOP, TOP + h, col.black); const g = wall(P(u + w2, 1.15), P(u, 1.15), 0); face(m.card, g, oblong(-w2 / 2 + 0.06, TOP + 0.08, w2 / 2 - 0.06, TOP + h - 0.2), [], 0.006, c("#6f6a62")); outline(m.fine, g, oblong(-w2 / 2 + 0.06, TOP + 0.08, w2 / 2 - 0.06, TOP + h - 0.2), 0.012); }
  for (const u of [13.4, 14.8, 16.4]) { bar(m.card, [...P(u, 2.75), TOP], [...P(u, 2.75), TOP + 1.45], 0.012, col.iron); bar(m.card, [...P(u, 2.75), TOP + 1.45], [...P(u + 0.02, 2.95), TOP + 1.55], 0.02, col.black); turned(m.card, P(u, 2.75), TOP, [[0.14, 0], [0.02, 0.04]], col.iron, 8); }
  for (const u of [s0 + 0.05, s1 - 0.62]) for (const [z, h] of [[0, 0.75], [0.77, 0.7], [1.49, 0.55]]) { box(u, 2.6, u + 0.56, 3.1, TOP + z, TOP + z + h, col.black); const g = wall(P(u + 0.56, 3.1), P(u, 3.1), 0); face(m.card, g, disc(0, TOP + z + h / 2, h * 0.3, 14), [], 0.008, c("#6f6a62")); outline(m.fine, g, disc(0, TOP + z + h / 2, h * 0.3, 14), 0.014); }
  stop(s0 + 0.05, 2.6, s0 + 0.61, 3.1); stop(s1 - 0.62, 2.6, s1 - 0.06, 3.1); stop(du - 0.95, 0.7, du + 1.1, 2.1); stop(12.3, 0.7, 13, 1.2); stop(17, 0.7, 17.75, 1.2);
  // Coloured lamps on a bar over the edge of the stage.
  bar(m.card, [...P(s0, 3.9), CEILING - 0.45], [...P(s1, 3.9), CEILING - 0.45], 0.03, col.iron);
  for (let i = 0; i < 8; i++) { const u = s0 + 0.5 + i * 0.9; turned(m.card, P(u, 3.9), CEILING - 0.78, [[0.11, 0], [0.09, 0.18], [0.04, 0.3]], [col.red, col.brass, col.turquoise, col.purple][i % 4], 8, m.fine, [0]); turned(m.card, P(u, 3.9), CEILING - 0.79, [[0.01, 0], [0.11, 0.01]], col.white, 8); }
  // Purple drapes along the wall behind the seats.
  { const n = 34, a = 12.3, l = (u1 - a) / n; for (let i = 0; i < n; i++) { const [p, q] = [P(a + i * l, v1 - (i % 2 ? 0.16 : 0.03)), P(a + (i + 1) * l, v1 - (i % 2 ? 0.03 : 0.16))], f = wall(p, q, 0); face(m.card, f, oblong(-f.w / 2, RAISED + 0.45, f.w / 2, CEILING - 0.35), [], 0, i % 2 ? col.purple : c("#7a6090")); } }
  posters(S, 0.2, 4, BAR + 1.1, 11); posters(N, -3.5, 3, BAR + 1.1, 12);
  ceiling(u0, v0, u1, v1, 16);
}

/** Behind: a yard with brick walls in an L and another at the far end. In it are the marquee, a table past it, the bicycles and the bins. Trees fill the strip between the wall and the club. */
function yard(city: City, height: Height) {
  const up = (u: number, v: number) => height(...P(u, v)), iron = (a: number[], b: number[], r = 0.03) => bar(m.card, a, b, r, col.steel);
  // Paving that follows the ground, from the alley to the back door.
  flags(m, [P(0.4, W + 0.02), P(10.35, W + 0.02), P(10.35, 16.6), P(6.4, 18.4), P(0.4, 18.4)], height, col.paving, 4, 0.05);

  // The L and the back wall: the corners are on the map. The back wall runs from the neighbour's corner.
  const CORNER = 9.95, SIDE = 17, END = 27, FAR = 20.9, HIGH = 2.1;
  for (const [p, q] of [[P(CORNER, END), P(CORNER, SIDE)], [P(CORNER, SIDE), P(FAR, SIDE - 1.1)], [P(CORNER, SIDE), P(10.45, W + 1.5)], [P(0.1, 26.8), P(CORNER - 0.13, END - 0.02)]]) {
    const f = wall(p, q, 0), n = f.w / 2, z = Math.max(height(...p), height(...q)), low = Math.min(height(...p), height(...q)) - 0.8;
    block(m.card, f, oblong(-n, low, n, z + HIGH), -0.12, 0.12, col.orange, true); block(m.card, f, oblong(-n - 0.05, z + HIGH, n + 0.05, z + HIGH + 0.09), -0.19, 0.19, col.stone, true);
    for (const g of [{ ...f, o: at(f, 0, 0, 0.12).slice(0, 2) as Pt }, { ...wall(q, p, 0), o: at(f, 0, 0, -0.12).slice(0, 2) as Pt }]) { courses(m.fine, g, -n, n, z + 0.1, z + HIGH, 0.3, [], 0.5); outline(m.ink, g, oblong(-n, low, n, z + HIGH), 0.004); }
    const [a, b, c4, d] = [[-n, 0.12], [n, 0.12], [n, -0.12], [-n, -0.12]].map(([s, e]) => at(f, s, 0, e).slice(0, 2) as Pt);
    solids.push([[d, c4, b, a].reverse()]);
  }
  // The bed behind the club: earth, trees and ivy.
  const bed: Pt[] = [P(10.6, W + 0.03), P(21.2, W + 0.03), P(21.2, 15.75), P(10.2, 16.8)];
  flags(m, bed, height, c("#c9b999"), 0, 0.06); solids.push([bed]);
  for (const [u, v] of [[11.6, 15.2], [13.8, 14.3], [16, 15], [18.2, 14.1], [20.4, 14.6]]) city.trees.push(P(u, v));
  for (let u = 11; u < 21; u += 1.15) turned(m.card, P(u, 15.9 - (u - 11) * 0.09), up(u, 15.8), [[0.35, 0], [0.55, 0.35], [0.42, 0.8], [0.02, 1.05]], u % 2 > 1 ? c("#9fae80") : c("#8c9c70"), 7);
  // Two large trees at the far side of the yard.
  for (const [u, v] of [[7.6, 29.2], [4.9, 28.6], [-4.4, 29.2]]) city.trees.push(P(u, v));

  // The iron stair: north along the wall to the middle floor, over the back door, then back again to the top.
  const V0 = W + 0.2, V1 = W + 1.2, z = up(6, W + 0.7) + 0.05, E1 = 7.45, E2 = 10.65, d1 = bay(5), d2 = bay(2);
  const climb = (ua: number, za: number, ub: number, zb: number, v0: number, v1: number) => {
    const n = Math.round((zb - za) / 0.2);
    for (const v of [v0, v1]) { iron([...P(ua, v), za], [...P(ub, v), zb], 0.05); iron([...P(ua, v), za + 1], [...P(ub, v), zb + 1]); for (let k = 0; k <= n; k += 3) { const t = k / n; iron([...P(ua + (ub - ua) * t, v), za + (zb - za) * t], [...P(ua + (ub - ua) * t, v), za + (zb - za) * t + 1], 0.018); } }
    for (let k = 1; k < n; k++) { const u = ua + ((ub - ua) * k) / n, h = za + ((zb - za) * k) / n; box(u - 0.13, v0, u + 0.13, v1, h - 0.03, h, col.steel, false, true); }
  };
  const landing = (ua: number, ub: number, h: number, v1: number, foot?: (u: number) => number) => { box(ua, W + 0.02, ub, v1, h - 0.08, h, col.steel, true, true); for (const u of [ua + 0.05, ub - 0.05]) iron(foot ? [...P(u, v1 - 0.05), foot(u)] : [...P(u, W + 0.03), h - 1.9], [...P(u, v1 - 0.05), h - 0.04], 0.05); for (const y of [0.5, 1]) iron([...P(ua, v1), h + y], [...P(ub, v1), h + y], 0.02); for (let u = ua; u <= ub + 0.01; u += (ub - ua) / 4) iron([...P(u, v1), h], [...P(u, v1), h + 1], 0.018); };
  climb(6.2, z, d1 - 0.7, E1, V0, V1);
  landing(d1 - 0.7, d1 + 0.7, E1, V1 + 1.05, (u) => up(u, V1 + 1)); iron([...P(d1 + 0.7, W + 0.1), E1 + 1], [...P(d1 + 0.7, V1 + 1.05), E1 + 1]);
  climb(d1 - 0.7, E1, d2 + 0.7, E2, V1 + 0.05, V1 + 1);
  landing(d2 - 0.7, d2 + 0.7, E2, V1 + 1.05); // on brackets, clear of the way below iron([...P(d2 - 0.7, W + 0.1), E2 + 1], [...P(d2 - 0.7, V1 + 1.05), E2 + 1]);
  stop(6.1, W, 9.0, V1 + 0.1);

  marquee(3.5, 16.6, up(3.5, 16.6) + 0.05);
  picnic(3.3, 15.9, up); picnic(3.7, 17.4, up); picnic(8, 16.3, up);
  // Lamps from the club to the marquee and the corner of the wall.
  for (const [a, b] of [[[0.8, W], [1.25, 15.26]], [[1.25, 15.26], [4.84, 14.35]], [[4.84, 14.35], [9.9, 16.8]], [[8.6, W], [9.9, 16.8]]]) {
    const hang = ([u, v]: number[]) => [...P(u, v), up(u, v) + (v < W + 0.1 ? 3.4 : v > 16.5 ? 2.2 : 2.45)], [p, q] = [hang(a), hang(b)], pt = (t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - 1.1 * t * (1 - t)], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.45);
    for (let k = 0; k < n; k++) { m.ink.line(pt(k / n), pt((k + 1) / n)); if (k) { const [x, y, h] = pt(k / n); turned(m.card, [x, y], h - 0.13, [[0.01, 0], [0.05, 0.05], [0.04, 0.1], [0.01, 0.13]], [col.brass, col.white, col.red, col.turquoise][k % 4], 6); } }
  }
  picnic(4.2, 21, up);
  // Bicycles, further back, with room to walk behind them.
  for (let k = 0; k < 5; k++) {
    const u = 2.2 + k * 0.95, a = [...P(u, 23.6), up(u, 23.6)], b = [...P(u, 24.4), up(u, 24.4)], top = (p: number[]) => [p[0], p[1], p[2] + 0.8];
    iron(a, top(a), 0.025); iron(b, top(b), 0.025); iron(top(a), top(b), 0.025);
    stop(u - 0.12, 23.5, u + 0.12, 24.5);
    if (k !== 2) bicycle(P(u + 0.14, 24), up(u, 24), [col.red, col.turquoise, col.blue, col.brass, col.green][k]);
  }
  // Bins, against the long leg of the wall.
  for (const [k, paint] of [col.green, c("#5c5f5c"), c("#5c5f5c"), col.brown].entries()) bin(9.15, 18.2 + k * 1.45, up(9.15, 18.2 + k * 1.45), paint);
}

/** A square tent on four legs, with a valance, turned a little from the walls. */
function marquee(u: number, v: number, z: number) {
  const a = -0.25, R = 1.85, corner = (su: number, sv: number, k = 1): Pt => P(u + (su * Math.cos(a) - sv * Math.sin(a)) * R * k, v + (su * Math.sin(a) + sv * Math.cos(a)) * R * k), q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], top = [...P(u, v), z + 3.35], cloth = c("#4f9a83"), shade = c("#3f8270");
  q.forEach((p, i) => {
    const r = q[(i + 1) % 4], A = [...p, z + 2.35], C = [...r, z + 2.35], paint = i % 2 ? cloth : cloth.clone().lerp(col.white, 0.08);
    m.card.tri(A, C, top, paint); m.card.tri(C, A, top, shade); m.ink.line(A, top); m.ink.line(A, C);
    const f = wall(p, r, 0), n = f.w / 2, waves = 8, hem: P2[] = [[-n, z + 2.35]];
    for (let k = 0; k < waves; k++) for (const [t, d] of [[0.15, 0.2], [0.5, 0.28], [0.85, 0.2], [1, 0.14]]) hem.push([-n + ((k + t) * f.w) / waves, z + 2.35 - d]);
    hem.push([n, z + 2.35]);
    face(m.card, f, hem, [], 0, paint); face(m.card, f, hem, [], 0, shade, true); outline(m.ink, f, hem, 0.004);
    const [x, y] = corner([-1, 1, 1, -1][i], [-1, -1, 1, 1][i], 0.97); bar(m.card, [x, y, z - 0.1], [x, y, z + 2.36], 0.03, col.steel);
    solids.push([[[x - 0.06, y - 0.06], [x + 0.06, y - 0.06], [x + 0.06, y + 0.06], [x - 0.06, y + 0.06]]]);
  });
}

function picnic(u: number, v: number, up: (u: number, v: number) => number) {
  const z = up(u, v) + 0.05, iron = (a: number[], b: number[]) => bar(m.card, a, b, 0.03, col.steel);
  box(u - 0.75, v - 0.28, u + 0.75, v + 0.28, z + 0.7, z + 0.75, col.wood, true, true);
  for (const e of [-0.52, 0.52]) box(u - 0.75, v + e - 0.11, u + 0.75, v + e + 0.11, z + 0.4, z + 0.44, col.wood, true, true);
  for (const e of [-0.55, 0.55]) { iron([...P(u + e, v - 0.55), z], [...P(u + e, v - 0.12), z + 0.7]); iron([...P(u + e, v + 0.55), z], [...P(u + e, v + 0.12), z + 0.7]); iron([...P(u + e, v - 0.55), z + 0.38], [...P(u + e, v + 0.55), z + 0.38]); }
  stop(u - 0.75, v - 0.6, u + 0.75, v + 0.6);
}

/** A large bin on wheels, with a lid that slopes to the front. */
function bin(u: number, v: number, z: number, paint: Color) {
  const f = wall(P(u - 0.5, v - 0.6), P(u - 0.5, v + 0.6), z), back = wall(P(u + 0.45, v + 0.6), P(u + 0.45, v - 0.6), z), lid = paint.clone().lerp(col.black, 0.25), q = [P(u - 0.5, v - 0.6), P(u + 0.45, v - 0.6), P(u + 0.45, v + 0.6), P(u - 0.5, v + 0.6)];
  q.forEach((a, i) => { const b = q[(i + 1) % 4], hi = (k: number) => z + (k === 1 || k === 2 ? 1.3 : 1.12); m.card.tri([...a, z + 0.16], [...b, z + 0.16], [...b, hi((i + 1) % 4)], paint); m.card.tri([...a, z + 0.16], [...b, hi((i + 1) % 4)], [...a, hi(i)], paint); m.ink.line([...a, hi(i)], [...b, hi((i + 1) % 4)]); m.fine.line([...a, z + 0.16], [...a, hi(i)]); });
  const [A, C, D, E] = q.map((p, i) => [...p, z + (i === 1 || i === 2 ? 1.33 : 1.15)]); m.card.tri(A, C, D, lid); m.card.tri(A, D, E, lid);
  m.card.cap([q], z + 0.16, lid, true);
  for (const e of [f, back]) for (const s of [-0.45, 0.45]) block(m.card, e, disc(s, 0.09, 0.09, 8), -0.12, -0.04, col.black, true);
  for (let s = -0.4; s < 0.5; s += 0.2) m.fine.line(at(f, s, 0.25, 0.006), at(f, s, 1, 0.006));
  stop(u - 0.5, v - 0.6, u + 0.45, v + 0.6);
}

/** The setts, the steps, the cars at the kerb, and the wall and gates of the car park. */
function street(height: Height) {
  const line: Pt[] = [[241.5, -189.8], [236.8, -198.8], [223.1, -227.4], [220.5, -236.7], [217.1, -254.3]], H = 3.2, on = ([x, y]: Pt) => [x, y, height(x, y) + 0.035];
  // Rows of setts across the street, with the joints staggered.
  let row = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s: number, o: number): Pt => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o];
    for (let s = 0; s < l; s += 0.42, row++) {
      m.fine.line(on(p(s, -H)), on(p(s, 0))); m.fine.line(on(p(s, 0)), on(p(s, H)));
      for (let o = -H + (row % 2) * 0.32 + 0.3; o < H; o += 0.64) m.fine.line(on(p(s, o)), on(p(Math.min(l, s + 0.42), o)));
    }
  }
  // The alley beside the front door.
  for (let v = 0.3, k = 0; v < 13; v += 0.4, k++) { m.fine.line(on(P(-1.9, v)), on(P(-0.1, v))); for (let u = -1.8 + (k % 2) * 0.25; u < -0.1; u += 0.5) m.fine.line(on(P(u, v)), on(P(u, v + 0.4))); }
  // Two steps up to each door.
  for (const [[a, b], rise] of [[FRONT.door, [0.28, 0.46]], [FRONT.fire, [0.2, 0.36]]] as const) rise.forEach((h, i) => { const v = i ? -0.32 : -0.64, z = (b < 5 ? STREET : 3.17) + h; box(a - 0.15, v, b + 0.15, i ? 0 : -0.32, 2.6, z, col.stone); floors.push({ poly: [[P(a - 0.15, v), P(b + 0.15, v), P(b + 0.15, i ? 0 : -0.32), P(a - 0.15, i ? 0 : -0.32)]], z }); });
  CARS.forEach((paint, i) => car(5.2 + i * 5.3, -3.45, height, paint));
  // A low wall with railings carries on from the corner, then the gates, which stand open.
  const w0: Pt = P(L + 0.1, 0.25), w1: Pt = P(L + 5.2, 0.25), f = wall(w0, w1, 0), g = height(...w0) - 0.05, n = f.w / 2;
  block(m.card, f, oblong(-n, g - 0.8, n, g + 1), -0.35, 0, col.brick, true); block(m.card, f, oblong(-n, g + 1, n, g + 1.1), -0.4, 0.05, col.stone, true); outline(m.ink, f, oblong(-n, g - 0.1, n, g + 1.1), 0.055);
  for (let s = -n + 0.1; s < n; s += 0.17) block(m.card, f, [[s - 0.035, g + 1.1], [s + 0.035, g + 1.1], [s + 0.035, g + 2.3], [s, g + 2.42], [s - 0.035, g + 2.3]], -0.19, -0.16, col.rail, true);
  for (const z of [1.4, 2.1]) block(m.card, f, oblong(-n, g + z, n, g + z + 0.05), -0.23, -0.19, col.rail, true);
  for (const [u, swing] of [[L + 5.3, 1], [L + 9.4, -1]]) {
    box(u - 0.09, 0.05, u + 0.09, 0.23, g - 0.5, g + 2.6, col.rail);
    const e = wall(P(u, 0.35), P(u + 0.3 * swing, 2.2), 0), k = e.w / 2;
    for (let s = -k; s <= k + 0.01; s += e.w / 11) block(m.card, e, oblong(s - 0.03, g + 0.15, s + 0.03, g + 2.4), -0.015, 0.015, col.rail, true);
    for (const z of [0.25, 1.2, 2.25]) block(m.card, e, oblong(-k, g + z, k, g + z + 0.06), 0.02, 0.05, col.rail, true);
  }
}

function bicycle([x, y]: Pt, z: number, paint: Color) {
  const f = wall([x + T[1] * 0.9, y - T[0] * 0.9], [x - T[1] * 0.9, y + T[0] * 0.9], z), q = (s: number, h: number) => at(f, s, h, 0);
  for (const s of [-0.52, 0.52]) for (const d of [-0.012, 0.012]) outline(m.ink, f, disc(s, 0.34, 0.33, 18), d);
  for (const [a, b] of [[[-0.52, 0.34], [-0.05, 0.32]], [[-0.05, 0.32], [-0.18, 0.85]], [[-0.18, 0.78], [0.36, 0.8]], [[-0.05, 0.32], [0.36, 0.76]], [[0.34, 0.92], [0.52, 0.34]], [[-0.52, 0.34], [-0.18, 0.75]]]) bar(m.card, q(a[0], a[1]), q(b[0], b[1]), 0.018, paint);
  block(m.card, f, oblong(-0.3, 0.86, -0.08, 0.91), -0.06, 0.06, col.black, true); bar(m.card, at(f, 0.36, 0.95, -0.24), at(f, 0.36, 0.95, 0.24), 0.016, col.black);
}

/** A small car, folded from one strip of card. */
function car(u: number, v: number, height: Height, paint: Color) {
  const f = wall(P(u - 2, v + 0.85), P(u + 2, v + 0.85), height(...P(u, v))), g: P2[] = [[-2, 0.28], [2, 0.28], [2.02, 0.75], [1.3, 0.92], [0.72, 1.42], [-0.95, 1.45], [-1.75, 0.98], [-2.02, 0.92]], out = wall(P(u - 2, v - 0.85), P(u + 2, v - 0.85), f.z);
  block(m.card, out, g, -1.7, 0, paint, true);
  const far = wall(P(u + 2, v + 0.85), P(u - 2, v + 0.85), f.z), glass: P2[] = [[-1.45, 0.98], [1.08, 0.95], [0.64, 1.35], [-0.88, 1.38]];
  for (const [e, sg] of [[out, 1], [far, -1]] as const) {
    const flip = (r: P2[]): P2[] => (sg > 0 ? r : r.map(([s, z]): P2 => [-s, z]).reverse());
    face(m.card, e, flip(glass), [], 0.008, col.pane); outline(m.ink, e, flip(g), 0.004); outline(m.ink, e, flip(glass), 0.012); m.ink.line(at(e, -0.15 * sg, 0.35, 0.012), at(e, -0.15 * sg, 1.37, 0.012));
    for (const s of [-1.25, 1.25]) { block(m.card, e, disc(s, 0.31, 0.31, 14), -0.18, 0.02, col.black); face(m.card, e, disc(s, 0.31, 0.17, 10), [], 0.026, col.steel); }
  }
  stop(u - 2, v - 0.85, u + 2, v + 0.85);
}

/** Down the hill: the dentist, the Civic Trust in its green shopfront, and the white gable of Shears Yard. */
function neighbours(city: City, height: Height, font: Font) {
  const signs = new Signs(city, font), low = (f: Wall) => Math.min(height(...(at(f, -f.w / 2, 0).slice(0, 2) as Pt)), height(...(at(f, f.w / 2, 0).slice(0, 2) as Pt))) - 1;
  const f = wall([213.41, -245.56], [217.19, -227.16], 0), n = f.w / 2, g = low(f), ground = (s: number) => height(...(at(f, s, 0, 0.4).slice(0, 2) as Pt)), D = 0.34, shift = { ...f, o: at(f, 0, 0, D).slice(0, 2) as Pt };
  // They stand a little in front of the plain wall, so that there is room for the windows.
  const front = (s0: number, s1: number, top: number, holes: P2[][], paint: Color) => { sides(m.card, shift, oblong(s0, g, s1, top), -D, 0, paint); face(m.card, shift, oblong(s0, g, s1, top), holes, 0, paint); courses(m.fine, shift, s0, s1, g + 1.2, top, 0.3, holes, 0.5); outline(m.ink, shift, oblong(s0, g, s1, top), 0.004); };
  // Civic Trust: two storeys of orange brick.
  const S = 0.15, C = (-n + S) / 2, z = ground(C), up = [-3, 0, 3].map((e) => sash(m, shift, C + e, 0.5, z + 4.15, z + 5.95, GLASS));
  front(-n, S, 9.35, up, col.orange);
  for (const e of [-3, 0, 3]) { block(m.card, shift, oblong(C + e - 0.62, z + 4, C + e + 0.62, z + 4.15), 0, 0.08, col.stone); block(m.card, shift, oblong(C + e - 0.66, z + 5.95, C + e + 0.66, z + 6.2), 0, 0.025, col.dark); }
  run(m.card, shift, -n, S, [[0.28, 9.25], [0.28, 9.38], [-0.32, 9.95]], col.slate, m.ink); run(m.card, shift, -n, S, [[0, 9.1], [0.28, 9.25]], col.dark, undefined, false);
  for (const s of [-n + 0.55, S - 0.6]) { block(m.card, shift, oblong(s - 0.45, 9.3, s + 0.45, 12.2), -0.8, -0.1, col.orange, true); block(m.card, shift, oblong(s - 0.55, 12.1, s + 0.55, 12.4), -0.9, 0, col.dark, true); for (const e of [-0.22, 0.22]) turned(m.card, at(shift, s + e, 0, -0.45).slice(0, 2) as Pt, 12.4, [[0.13, 0], [0.1, 0.5], [0.12, 0.55]], col.orange, 7); }
  shopfront(shift, C, 4.5, z, col.green, true);
  words(m.card, shift, font, "LEEDS CIVIC TRUST", 0.24, C, z + 3.18, 0.155, col.white);
  block(m.card, shift, oblong(C + 1.5 - 0.03, z + 4.9, C + 1.5 + 0.03, z + 4.96), 0, 0.7, col.black, true);
  { const p = at(shift, C + 1.5, 0, 0.45).slice(0, 2) as Pt, e: Wall = { o: p, t: f.n, n: [f.t[0], f.t[1]].map((v) => -v) as Pt, z: 0, w: 1 }, h = { ...e, t: [-f.n[0], -f.n[1]] as Pt, n: f.t }; for (const q of [e, h]) { face(m.card, q, disc(0, z + 4.55, 0.32, 18), [], 0.03, col.green); face(m.card, q, disc(0, z + 4.55, 0.24, 18), [], 0.036, col.white); outline(m.ink, q, disc(0, z + 4.55, 0.32, 18), 0.034); } sides(m.card, e, disc(0, z + 4.55, 0.32, 18), -0.03, 0.03, col.green); }
  // Number 21: three storeys of brown brick over a pale shopfront.
  const M = (S + n) / 2, y = ground(M), wins = [4.3, 7.3].flatMap((h) => [-2.7, 0, 2.7].map((e) => sash(m, shift, M + e, 0.55, y + h, y + h + 1.75, { trim: col.brown, pane: col.pane, sash: col.dark })));
  front(S, n, 13, wins, col.brown);
  for (const h of [4.3, 7.3]) for (const e of [-2.7, 0, 2.7]) { block(m.card, shift, oblong(M + e - 0.66, y + h - 0.14, M + e + 0.66, y + h), 0, 0.07, col.stone); block(m.card, shift, oblong(M + e - 0.7, y + h + 1.75, M + e + 0.7, y + h + 2), 0, 0.025, col.dark); }
  run(m.card, shift, S, n, [[0, 12.75], [0.16, 12.85], [0.16, 13.05], [-0.32, 13.05]], col.stone, m.ink);
  shopfront(shift, M, 4.1, y, col.pale, false);
  signs.add({ f: { ...shift, o: at(shift, M, 0).slice(0, 2) as Pt }, room: 6.4, size: 0.4, z: y + 3.3, d: 0.155, color: col.door, street: "Wharf Street" });

  // Shears Yard, round the corner on High Court.
  const e = wall([202.37, -260.09], [212.06, -254.56], 0), k = e.w / 2, b = low(e), G = { ...e, o: at(e, 0, 0, 0.34).slice(0, 2) as Pt }, q = height(...(at(e, 3, 0, 0.4).slice(0, 2) as Pt)), HALF = 2.65, mid = k - HALF - 0.05;
  const small = [-3.9, -1.7].flatMap((s) => [q + 3.4, q + 5.7].map((h) => sash(m, G, s, 0.42, h, h + 1.4, { trim: col.stone, pane: col.pane, sash: col.dark })));
  face(m.card, G, oblong(-k, b, mid - HALF, 9.6), small, 0, col.brown); sides(m.card, G, oblong(-k, b, mid - HALF, 9.6), -0.34, 0, col.brown); courses(m.fine, G, -k, mid - HALF, b + 1.2, 9.6, 0.3, small, 0.5); outline(m.ink, G, oblong(-k, b, mid - HALF, 9.6), 0.004);
  block(m.card, G, oblong(-4.6, q + 0.9, -3, q + 2.2), 0, 0.03, col.black);
  const shape: P2[] = [[mid - HALF, q + 3.5], [mid + HALF, q + 3.5], [mid + HALF, 8.9], [mid + 0.85, 11.5], [mid + 0.85, 12.3], [mid - 0.85, 12.3], [mid - 0.85, 11.5], [mid - HALF, 8.9]];
  block(m.card, G, oblong(mid - HALF, b, mid + HALF, q + 3.5), -0.34, 0.1, col.orange); courses(m.fine, G, mid - HALF, mid + HALF, b + 1.2, q + 3.5, 0.3, [], 0.5, 0.106);
  block(m.card, G, shape, -0.35, 0.12, col.render, true); outline(m.ink, G, shape, 0.125);
  words(m.card, G, font, "SHEARS", 0.62, mid, q + 6.35, 0.13, col.door); words(m.card, G, font, "YARD", 0.62, mid, q + 5.45, 0.13, col.door); face(m.card, G, oblong(mid - 0.45, q + 5.08, mid + 0.45, q + 5.16), [], 0.13, col.door);
  block(m.card, G, oblong(mid - 0.5, q + 3.7, mid + 0.4, q + 4.85), 0.12, 0.15, col.pane); outline(m.ink, G, oblong(mid - 0.5, q + 3.7, mid + 0.4, q + 4.85), 0.155); m.ink.line(at(G, mid - 0.05, q + 3.7, 0.155), at(G, mid - 0.05, q + 4.85, 0.155));
  block(m.card, G, oblong(mid - 1.6, q - 0.3, mid - 0.3, q + 2.5), 0.1, 0.14, col.black); outline(m.ink, G, oblong(mid - 1.6, q - 0.3, mid - 0.3, q + 2.5), 0.145); for (let s = -1.4; s < -0.4; s += 0.2) m.fine.line(at(G, mid + s, q, 0.145), at(G, mid + s, q + 2.4, 0.145));
  block(m.card, G, oblong(mid + 0.6, q + 0.7, mid + 1.3, q + 2.5), 0.1, 0.13, col.door);
  return signs;
}

/** Pilasters, a stall riser, panes and a fascia. Two shops with a door between them, or one wide one with its door at the end. */
function shopfront(f: Wall, s: number, half: number, z: number, paint: Color, pair: boolean) {
  const T1 = z + 2.95, FASCIA = z + 3.6;
  block(m.card, f, oblong(s - half, z - 0.6, s + half, FASCIA), 0, 0.06, paint);
  block(m.card, f, oblong(s - half, T1, s + half, FASCIA), 0.06, 0.15, paint); run(m.card, f, s - half - 0.05, s + half + 0.05, [[0.06, FASCIA], [0.28, FASCIA + 0.08], [0.28, FASCIA + 0.16], [0, FASCIA + 0.24]], paint, m.ink);
  outline(m.ink, f, oblong(s - half, T1, s + half, FASCIA), 0.155);
  const cuts = pair ? [[-half + 0.2, -0.75], [0.75, half - 0.2]] : [[-half + 0.2, half - 1.5]], doors = pair ? [[-0.6, 0.6]] : [[half - 1.3, half - 0.25]];
  for (const [a, b] of cuts) { block(m.card, f, oblong(s + a, z + 0.65, s + b, T1 - 0.1), 0.06, 0.08, col.pane); outline(m.ink, f, oblong(s + a, z + 0.65, s + b, T1 - 0.1), 0.085); for (let x = a + 1.05; x < b - 0.4; x += 1.05) { block(m.card, f, oblong(s + x - 0.03, z + 0.65, s + x + 0.03, T1 - 0.1), 0.08, 0.11, paint); } }
  for (const [a, b] of doors) { block(m.card, f, oblong(s + a, z - 0.3, s + b, z + 2.4), 0.06, 0.09, pair ? col.dark : col.sash); face(m.card, f, oblong(s + a + 0.18, z + 0.9, s + b - 0.18, z + 2.2), [], 0.095, col.pane); outline(m.ink, f, oblong(s + a, z - 0.3, s + b, z + 2.4), 0.096); }
}
