// Leeds Town Hall, Cuthbert Brodrick, 1853-58. The tower was added to the design in 1856.
// The plan comes from the map, the parts from the listing and photographs: ten columns across the front, 5, 11 and 5 windows
// down each side, 9 bays at the back, four ventilating towers, and W. D. Keyworth's four lions of 1867.
// Heights come from the lidar: the parapet, the hall roof, the ventilating towers and the balustrade under the clocks. The top is 225 feet up (listing).
// The bell, Victoria, by John Warner & Sons, 1859, weighs 81-0-11 cwt. It has the hours to itself: there are no quarter chimes.
// Its nominal is a C of 492.5 Hz (Dove's Guide), so it is heard as the C below.
// Guessed: how the height above the balustrade is shared out (scaled from photographs), the depth of the colonnade, and the speed of the strike.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { fineInk, indoors, ink, paper } from "../paper.ts";
import { balustrade, box, column, courses, globe, hipped, hood, line, loft, pilaster, plan, post, sash, sheets, spot, steps, take, urn, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, clockHands, disc, face, grow, oblong, outline, type P2, run, sides, skin, turned, wall } from "./kit.ts";
import { arc } from "./room.ts";
import { ARCH, blinds, DOORS, LUNETTE, victoriaHall } from "./victoriahall.ts";

const col = {
  stone: new Color("#d3c29f"), trim: new Color("#ddcfb0"), rough: new Color("#c6b48f"), dark: new Color("#b5a481"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"), door: new Color("#6b5d50"),
  lead: new Color("#aeb3b4"), slate: new Color("#b4b3ab"), lion: new Color("#ece5d6"), iron: new Color("#4f4a44"), globe: new Color("#f4eedd"), louvre: new Color("#7d7466"), dial: new Color("#f6f1e2"),
};
const tint = { trim: col.trim, pane: col.pane, sash: col.sash };

/** The middle of the south front, and the lean of the building on the map. */
const p = plan([-560.45, 278.55], -0.0135);
/** Half widths and depths: the pavilions, the middle of each side, the colonnade, and the middle of the north front. */
const W = 29.8, IN = 28.4, C = 16.9, N = 16.8, LONG = 73.2, BACK = 77.6, P0 = 19.2, P1 = 57.8, DEEP = 6.5, LINE = 1.4;
/** Heights above the forecourt. */
const B = 14.6, Z = { base: 3.8, sill: 4.9, top: 8.3, band: 9.0, sill2: 9.9, top2: 13.3, order: 14.3, cornice: 16.9, roof: 17.3, parapet: 19.4 };
/** The tower: its middle, and the heights of its stages. */
const T = { v: 15.4, base: 25.2, foot: 32.8, column: 33.2, order: 45, cornice: 47.6, rail: 49.2, dial: 52.1, dome: 55.7, lantern: 63.2 };
const HOUR = 246.25, TOLL = 3; // Hz and seconds

let m = sheets();
const f = (a: Pt, b: Pt) => wall(p(...a), p(...b), B);

export function townHall(city: City, height: Height, roman: Font): Landmark {
  m = sheets();
  take(city, 27779500, 1396455643); // the second is one of the plinths
  const floors: Floor[] = [], solids: Poly[] = [];
  // Anticlockwise. The first ring goes into the colonnade; the second, at the entablature, runs over its columns.
  const rest: Pt[] = [[C, 0], [W, 0], [W, P0], [IN, P0], [IN, P1], [W, P1], [W, LONG], [N, LONG], [N, BACK], [-N, BACK], [-N, LONG], [-W, LONG], [-W, P1], [-IN, P1], [-IN, P0], [-W, P0], [-W, 0], [-C, 0]];
  const low = [...rest, [-C, DEEP], [C, DEEP]].map((q) => p(...(q as Pt))), high = [...rest, [-C, LINE], [C, LINE]].map((q) => p(...(q as Pt)));
  const band = (ring: Pt[], s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: grow(ring, d), z: B + z })), c, m.ink, inked);
  // The block has the rooms cut out of it, open at the front doors.
  const rooms = victoriaHall(p, B, -0.0135, roman);
  solids.push([[...low.slice(0, -1), ...rooms.bay.map(([u, v]) => p(u, v === rooms.bay[0][1] ? DEEP : v)), low.at(-1)!]], ...rooms.solids); floors.push(...rooms.floors);

  // Rough base, and the entablature with its dentils.
  band(low, [[0.5, -1.5], [0.5, 0.5], [0.36, 0.6]], [1, 2], col.rough);
  band(low, [[0.36, 0.6], [0.36, 3.3]], [], col.rough);
  band(low, [[0.36, 3.3], [0.55, 3.4], [0.55, 3.65], [0.3, Z.base], [0, Z.base]], [1, 2, 3]);
  band(high, [[0, Z.order], [0.06, Z.order], [0.06, 14.75], [0.14, 14.8], [0.14, 15.15], [0.2, 15.2], [0.2, 15.3], [0.06, 15.32]], [1, 3, 5, 6]);
  band(high, [[0.06, 15.32], [0.06, 16.1]], [], col.stone);
  band(high, [[0.06, 16.1], [0.2, 16.15], [0.2, 16.45], [0.75, 16.5], [0.95, 16.75], [0.95, Z.cornice], [0.1, 17.05], [0.1, Z.roof], [-0.6, Z.roof]], [1, 3, 5, 6]);
  high.forEach((a, i) => { const g = wall(a, high[(i + 1) % high.length], B), k = Math.floor(g.w / 0.8); if (g.w > 2) for (let j = 0; j < k; j++) { const s = ((j + 0.5) / k - 0.5) * g.w; block(m.card, g, oblong(s - 0.17, 16.18, s + 0.17, 16.44), 0.2, 0.42, col.trim); } });
  // The roof is open under the tower and the great hall, which rise through it.
  const under: Pt[] = [[-9, 6.4], [9, 6.4], [9, 24.55], [12.9, 24.55], [12.9, 62.9], [10.9, 62.9], [10.9, 75.9], [-10.9, 75.9], [-10.9, 62.9], [-12.9, 62.9], [-12.9, 24.55], [-9, 24.55]];
  m.card.cap([grow(high, -0.6), under.map((q) => p(...q)).reverse()], B + Z.roof - 0.02, col.lead);
  parapet(high);

  // South: a pavilion on each side of the colonnade.
  for (const k of [-1, 1]) {
    const g = k < 0 ? f([-W, 0], [-C, 0]) : f([C, 0], [W, 0]), hw = g.w / 2;
    storeys(g, [-3.05, 0, 3.05]);
    for (const s of [-1.52, 1.52]) column(m, spot(g, s, 0.32), B, Z.base, Z.order, 0.58, col, -0.0135);
    for (const s of [-hw + 0.62, -hw + 1.9, hw - 1.9, hw - 0.62]) pilaster(m, g, s, Z.base, Z.order, 0.55, 0.22, col);
  }
  colonnade(floors, solids);
  forecourt(height, floors, solids);

  // The sides: five windows, eleven set back, and five.
  for (const k of [-1, 1]) {
    const side = (v0: number, v1: number, u: number) => (k < 0 ? f([-u, v1], [-u, v0]) : f([u, v0], [u, v1]));
    for (const [v0, v1] of [[0, P0], [P1, LONG]]) {
      const g = side(v0, v1, W), room = g.w - 5.2, n = 5, gap = room / n;
      storeys(g, Array.from({ length: n }, (_, i) => (i - 2) * gap));
      for (let i = 1; i < n; i++) pilaster(m, g, (i - n / 2) * gap, Z.base, Z.order, Math.min(0.55, gap * 0.21), 0.22, col);
      for (const e of [-1, 1]) for (const x of [0.62, 1.9]) pilaster(m, g, e * (g.w / 2 - x), Z.base, Z.order, 0.55, 0.22, col);
      // The short wall where it steps back to the middle.
      const v = v0 ? v0 : v1, turn = v0 ? f([k < 0 ? -W : IN, v], [k < 0 ? -IN : W, v]) : f([k < 0 ? -IN : W, v], [k < 0 ? -W : IN, v]);
      face(m.card, turn, oblong(-turn.w / 2, 0, turn.w / 2, Z.order), [], 0, col.stone);
    }
    const g = side(P0, P1, IN), gap = g.w / 11;
    storeys(g, Array.from({ length: 11 }, (_, i) => (i - 5) * gap));
    for (let i = 0; i <= 11; i++) pilaster(m, g, (i - 5.5) * gap + (i === 0 ? 0.6 : i === 11 ? -0.6 : 0), Z.base, Z.order, 0.52, 0.2, col);
    basement(g, k > 0 ? [-5, -4, -3, -2, 2, 3, 4, 5] : [-5, -3, -2, -1, 0, 1, 2, 3, 4, 5], gap);
    if (k > 0) eastDoor(g, height, floors);
    else { const s = -4 * gap; door(g, s, 0.95, 0.15, 2.95, 0.38); } // the way in to the cells
  }

  // North: blind walls each side of a middle that comes forward, with three doors under a glass canopy.
  for (const g of [f([W, LONG], [N, LONG]), f([-N, LONG], [-W, LONG])]) {
    face(m.card, g, oblong(-g.w / 2, 0, g.w / 2, Z.order), [], 0, col.stone);
    courses(m.fine, g, -g.w / 2, g.w / 2, Z.base, Z.order, 0.55, [], 1.4);
    block(m.card, g, oblong(-g.w / 2, Z.band, g.w / 2, Z.band + 0.5), 0, 0.1, col.trim);
    for (let i = 0; i < 5; i++) pilaster(m, g, (i / 4 - 0.5) * (g.w - 1.2), Z.base, Z.order, 0.5, 0.2, col);
  }
  for (const g of [f([N, LONG], [N, BACK]), f([-N, BACK], [-N, LONG])]) face(m.card, g, oblong(-g.w / 2, 0, g.w / 2, Z.order), [], 0, col.stone);
  north(height, floors);

  roofs();
  blinds(m.card, p, B);
  const clocks = tower(), body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), group = new Group().add(body, new LineSegments(m.ink.edges(), ink), detail, ...clocks.map((c) => c.group));
  // The rooms are drawn only when someone could see in.
  const inner = new Mesh(rooms.m.card.mesh(), indoors), close = new Group().add(new LineSegments(rooms.m.fine.edges(), fineInk), new Mesh(rooms.m.near.mesh(), indoors)), inside = new Group().add(inner, new LineSegments(rooms.m.ink.edges(), ink), close), heart = new Vector3(...[p(0, 40)].flatMap(([a, b]) => [a, B + 8, -b]));
  inner.castShadow = inner.receiveShadow = true;
  group.add(inside);
  const [x, y] = p(0, T.v), bell = new Vector3(x, B + 40, -y), middle = new Vector3(x, B + 12, -y - 15);
  return {
    group, floors, solids, rooms: rooms.rooms, chime: { from: bell, blows: (now) => tolls(now).map((at) => ({ at, hz: HOUR })) },
    update(camera: PerspectiveCamera, now: Date) {
      detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 95;
      inside.visible = camera.position.distanceTo(heart) < 110;
      close.visible = camera.position.distanceTo(heart) < 50;
      for (const c of clocks) c.set(now);
    },
  };
}

/** When the hammer lands, in seconds after the minute: once for each hour, on the hour. */
export const tolls = (now: Date) => (now.getMinutes() ? [] : Array.from({ length: now.getHours() % 12 || 12 }, (_, k) => 0.5 + k * TOLL));

/** Two storeys of round-headed windows in a wall of coursed stone. */
function storeys(g: Wall, at: number[]) {
  const w = g.w / 2, holes: P2[][] = [];
  for (const s of at) {
    const half = 0.78;
    holes.push(sash(m, g, s, half, Z.sill, Z.top, tint, true, 2, 3), sash(m, g, s, half, Z.sill2, Z.top2, tint, true, 2, 3));
    for (const [sill, top] of [[Z.sill, Z.top], [Z.sill2, Z.top2]]) { hood(m, g, s, half, top - half, 0.2, 0.1, col.trim, sill === Z.sill ? 0.14 : 0); box(m.card, g, s - half - 0.2, sill - 0.22, s + half + 0.2, sill, 0, 0.16, col.trim); }
  }
  face(m.card, g, oblong(-w, 0, w, Z.order), holes, 0, col.stone);
  courses(m.fine, g, -w, w, Z.base, Z.order, 0.55, holes);
  for (const a of [0, 1]) { const y = Z.band + a * 0.42; run(m.card, g, -w, w, [[0, y], [0.1, y + 0.02], [0.1, y + 0.13], [0, y + 0.15]], col.trim, undefined, false); line(m.ink, g, -w, y + 0.13, w, y + 0.13, 0.105); }
}

/** Small windows in the rough base, and its joints. */
function basement(g: Wall, at: number[], gap: number) {
  const d = 0.366;
  courses(m.fine, g, -g.w / 2, g.w / 2, 0.6, 3.3, 0.54, [], 1.5, d);
  for (const k of at) { const r = oblong(k * gap - 0.6, 1.9, k * gap + 0.6, 2.9); face(m.card, g, r, [], 0.375, col.pane); outline(m.ink, g, r, 0.38); line(m.ink, g, k * gap, 1.9, k * gap, 2.9, 0.38); }
}

function door(g: Wall, s: number, half: number, sill: number, top: number, d: number) {
  const r = arch(s, half, sill, top - half, 8), leaf = arch(s, half - 0.18, sill, top - half, 8);
  face(m.card, g, r, [], d + 0.01, col.trim); outline(m.ink, g, r, d + 0.02);
  face(m.card, g, leaf, [], d + 0.03, col.door); outline(m.ink, g, leaf, d + 0.035);
  line(m.ink, g, s, sill, s, top - 0.18, d + 0.035); line(m.ink, g, s - half + 0.18, top - half, s + half - 0.18, top - half, d + 0.035);
}

/** Ten columns in front of a deep porch. Three pairs of doors stand under a great arch full of carving. */
function colonnade(floors: Floor[], solids: Poly[]) {
  const g = f([-C, DEEP], [C, DEEP]), front = f([-C, LINE], [C, LINE]), R = 4.3, spring = 9.1, big = arch(0, R, Z.base, spring, 18), w = g.w / 2, holes: P2[][] = [big];
  for (const s of [-13.6, -10, -6.6, 6.6, 10, 13.6]) for (const [sill, top] of [[Z.sill, Z.top], [Z.sill2, Z.top2]]) { holes.push(sash(m, g, s, 0.78, sill, top, tint, true, 2, 3)); hood(m, g, s, 0.78, top - 0.78, 0.2, 0.1, col.trim); }
  face(m.card, g, oblong(-w, 0, w, Z.order), holes, 0, col.stone);
  courses(m.fine, g, -w, w, Z.base, Z.order, 0.55, holes);
  sides(m.card, g, big, -0.9, 0, col.trim, true);
  hood(m, g, 0, R, spring, 0.5, 0.16, col.trim, 0.34, 18);
  // Doors with pilasters between them, a lintel, and the tympanum: a tall figure with a pair on each side, in outline.
  face(m.card, g, oblong(-R, Z.base, R, spring - 0.1), DOORS.at.map((s) => oblong(s - DOORS.half, Z.base, s + DOORS.half, DOORS.top)), -0.9, col.stone);
  face(m.card, g, arch(0, R, spring - 0.1, spring, 18), [], -0.9, col.trim);
  box(m.card, g, -R, spring - 0.75, R, spring - 0.1, -0.9, -0.6, col.trim); line(m.ink, g, -R, spring - 0.1, R, spring - 0.1, -0.595); line(m.ink, g, -R, spring - 0.75, R, spring - 0.75, -0.595);
  // The doors stand open. Each opening has a grille over it.
  for (const s of DOORS.at) {
    outline(m.ink, g, oblong(s - DOORS.half, Z.base, s + DOORS.half, DOORS.top), -0.89);
    const r = oblong(s - DOORS.half, DOORS.top + 0.06, s + DOORS.half, 8.3); face(m.card, g, r, [], -0.88, col.door); outline(m.ink, g, r, -0.87);
    for (let k = 0; k < 5; k++) face(m.card, g, disc(s - 0.76 + k * 0.38, 7.98, 0.15, 8), [], -0.875, col.dark);
  }
  for (const s of [-4.05, -1.38, 1.38, 4.05]) pilaster(m, { ...g, o: spot(g, 0, -0.9) }, s, Z.base, 8.35, 0.22, 0.14, col, 3);
  for (const [s, h, r] of [[0, 3.6, 0.42], [-1.5, 2.5, 0.42], [1.5, 2.5, 0.42], [-2.75, 1.6, 0.4], [2.75, 1.6, 0.4]]) {
    const y = spring - 0.08, figure: P2[] = [[s - r, y], [s + r, y], [s + r * 0.8, y + h * 0.5], [s + r * 0.85, y + h * 0.76], [s + r * 0.35, y + h * 0.84], [s + r * 0.36, y + h * 0.95], [s, y + h], [s - r * 0.36, y + h * 0.95], [s - r * 0.35, y + h * 0.84], [s - r * 0.85, y + h * 0.76], [s - r * 0.8, y + h * 0.5]];
    block(m.card, g, figure, -0.9, -0.62, col.stone); outline(m.fine, g, figure, -0.615);
  }
  // Returns at each end, the columns, the ceiling with its beams, and the floor.
  for (const r of [f([-C, 0], [-C, DEEP]), f([C, DEEP], [C, 0])]) { face(m.card, r, oblong(-r.w / 2, 0, r.w / 2, Z.order), [], 0, col.stone); courses(m.fine, r, -r.w / 2, r.w / 2, Z.base, Z.order, 0.55, [], 1.4); }
  for (let i = 0; i < 10; i++) {
    const s = (i / 9 - 0.5) * (2 * C - 2.4);
    column(m, spot(front, s, -0.72), B, Z.base, Z.order, 0.66, col, -0.0135);
    solids.push(post(spot(front, s, -0.72), 0.6));
    m.fine.line(at(front, s, Z.order - 0.01, -1.3), at(front, s, Z.order - 0.01, -(DEEP - LINE)));
  }
  m.card.cap([[p(-C, LINE), p(C, LINE), p(C, DEEP), p(-C, DEEP)]], B + Z.order, col.trim, true);
  const floor: Pt[] = [p(-C, -0.2), p(C, -0.2), p(C, DEEP), p(-C, DEEP)];
  m.card.cap([floor], B + Z.base - 0.02, col.trim);
  floors.push({ poly: [floor], z: B + Z.base - 0.02 }, { poly: [[p(-C, DEEP - 0.1), p(C, DEEP - 0.1), p(C, 8.2), p(-C, 8.2)]], z: B + Z.base }); // on through the wall, whose foot is lower than the floor
}

/** The great steps, the lions, the lamps, and the walls round the forecourt. */
function forecourt(height: Height, floors: Floor[], solids: Poly[]) {
  const g = f([-C, 0], [C, 0]), MID = 2.55;
  steps(m, g, -C, C, MID, Z.base - 0.02, 7, 0.32, 0.2, col.trim, floors);
  const land: Pt[] = [spot(g, -C, 2.44), spot(g, -C, 3.7), spot(g, C, 3.7), spot(g, C, 2.44)];
  m.card.cap([land], B + MID, col.trim); floors.push({ poly: [land], z: B + MID });
  steps(m, g, -C, C, 0.35, MID, 14, 0.31, 3.7, col.trim, floors);
  for (const k of [-1, 1]) {
    // Each pavilion has a pair of lions on plinths, with the way down to the basement between them.
    const h = k < 0 ? f([-W, 0], [-C, 0]) : f([C, 0], [W, 0]), hw = h.w / 2, deep = 4.6;
    for (const e of [-1, 1]) {
      const inner = e === -k, s0 = e < 0 ? -hw + (inner ? -0.02 : 0) : hw - 2.9, s1 = s0 + 2.92, c = (s0 + s1) / 2, long = inner ? 8.1 : deep;
      box(m.card, h, s0, -1.5, s1, 0.7, 0.45, long, col.rough);
      box(m.card, h, s0 + 0.1, 0.7, s1 - 0.1, 2.0, 0.47, deep - 0.1, col.dark); // cut in worm tracks
      box(m.card, h, s0, 2.0, s1, 2.45, 0.45, deep, col.trim);
      for (const [a, b, z] of [[s0, s1, 0.7], [s0, s1, 2.0], [s0, s1, 2.45]]) line(m.ink, h, a, z, b, z, (z === 0.7 ? long : deep) + 0.005);
      for (const s of [s0 + 0.1, s1 - 0.1]) line(m.ink, h, s, 0.7, s, 2, deep - 0.095);
      worms(h, s0 + 0.2, s1 - 0.2, 0.85, 1.85, deep - 0.09);
      lion(spot(h, c, 2.5), Math.atan2(h.n[1], h.n[0]), B + 2.45);
      if (inner) globe(m, spot(h, c, 7.3), B + 0.7, 2.6, col, 0.32);
    }
    solids.push([[spot(h, -hw, 0.3), spot(h, -hw, deep), spot(h, hw, deep), spot(h, hw, 0.3)]]);
    const r: P2[] = [[-hw + 2.88, -1.5], [hw - 2.88, -1.5], [hw - 2.88, 1.5], [-hw + 2.88, 1.5]];
    block(m.card, h, r, 0.45, 3.4, col.rough); m.card.cap([[spot(h, -hw + 2.88, 0.45), spot(h, -hw + 2.88, 3.4), spot(h, hw - 2.88, 3.4), spot(h, hw - 2.88, 0.45)]], B + 1.52, col.trim);
    outline(m.ink, h, r.slice(2), 3.405, false);
    const low = { ...h, o: spot(h, 0, 3.4) };
    face(m.card, low, oblong(-0.8, 0.02, 0.8, 1.32), [], 0.01, col.door); outline(m.ink, low, oblong(-0.8, 0.02, 0.8, 1.32), 0.015);
    for (const s of [-2.6, -1.9, 1.9, 2.6]) globe(m, spot(h, s, 2.9), B + 1.5, 1.7, col, 0.28);
    courses(m.fine, low, -hw + 2.9, -0.9, 0, 1.4, 0.45, [], 1.2); courses(m.fine, low, 0.9, hw - 2.9, 0, 1.4, 0.45, [], 1.2);
  }
  // Low walls hold the forecourt up on the west and along the street. Steps lie between them.
  const low = (a: Pt, b: Pt) => {
    const g = wall(a, b, B), w = g.w / 2, foot = Math.min(height(...a), height(...b)) - B - 1;
    box(m.card, g, -w, foot, w, 0.78, -0.35, 0.35, col.rough); box(m.card, g, -w - 0.08, 0.78, w + 0.08, 1.02, -0.45, 0.45, col.trim);
    for (const d of [-0.455, 0.455]) for (const z of [0.78, 1.02]) line(m.ink, g, -w - 0.08, z, w + 0.08, z, d);
    for (const [z, d] of [[0, 0.356], [0.4, 0.356], [0, -0.356], [0.4, -0.356]]) line(m.fine, g, -w, z, w, z, d);
  };
  low([-603.6, 268], [-603.6, 256.1]); low([-603.95, 255.7], [-579, 255.6]); low([-543.4, 255.6], [-531, 255.4]);
  const s = wall([-578.5, 258.6], [-543.9, 258.6], B);
  steps(m, s, -s.w / 2, s.w / 2, -0.92, 0.04, 7, 0.55, 0, col.trim, floors, true);
}

/** Crooked marks, for vermiculated stone. */
function worms(g: Wall, s0: number, s1: number, z0: number, z1: number, d: number) {
  for (let s = s0, k = 0; s < s1 - 0.1; s += 0.26, k++) for (let z = z0 + (k % 2) * 0.1; z < z1 - 0.16; z += 0.3) outline(m.fine, g, [[s, z], [s + 0.12, z + 0.1], [s + 0.05, z + 0.17], [s + 0.2, z + 0.22]], d, false);
}

/** A lion lying down with its head up, looking along `turn`. */
function lion(q: Pt, turn: number, z: number) {
  const part = (l: [number, number, number, number][], side = 0) => loft(m.card, q, turn, z, l, col.lion, side);
  part([[-1.75, 0.45, 0.2, 0.25], [-1.5, 0.58, 0.5, 0.5], [-0.8, 0.62, 0.52, 0.55], [0, 0.66, 0.48, 0.58], [0.45, 0.8, 0.55, 0.72]]);
  part([[0.2, 0.95, 0.4, 0.55], [0.55, 1.15, 0.68, 0.82], [0.95, 1.4, 0.68, 0.72], [1.25, 1.48, 0.46, 0.5]]); // the mane
  part([[1.15, 1.5, 0.38, 0.4], [1.45, 1.42, 0.27, 0.27], [1.72, 1.36, 0.2, 0.2]]);
  const face0 = { o: q, t: [-Math.sin(turn), Math.cos(turn)] as Pt, n: [Math.cos(turn), Math.sin(turn)] as Pt, z };
  for (const e of [-1, 1]) {
    block(m.card, face0, disc(e * 0.3, 1.86, 0.13, 6), 1.0, 1.32, col.lion); // ears
    line(m.ink, face0, e * 0.12, 1.6, e * 0.24, 1.63, 1.6); outline(m.fine, face0, [[0, 1.42], [e * 0.1, 1.3], [e * 0.2, 1.33]], 1.735, false);
    for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI - 0.6, x = (r: number): P2 => [e * r * Math.cos(a), 1.42 + r * Math.sin(a)]; m.fine.line(at(face0, ...x(0.5), 1.27), at(face0, ...x(0.74), 0.98)); }
    part([[0.3, 0.3, 0.2, 0.3], [1, 0.17, 0.19, 0.17], [1.75, 0.14, 0.21, 0.14], [1.95, 0.1, 0.16, 0.1]], e * 0.4);
    part([[-1.6, 0.35, 0.18, 0.34], [-1.15, 0.45, 0.24, 0.45], [-0.6, 0.22, 0.2, 0.22], [-0.2, 0.12, 0.18, 0.12]], e * 0.5);
  }
}

/** The door on Calverley Street, with steps to each side of a landing. */
function eastDoor(g: Wall, height: Height, floors: Floor[]) {
  const z0 = height(...spot(g, 0, 3)) - B, up = Z.base - 0.1, half = 2.2, land: Pt[] = [spot(g, -half, 0.6), spot(g, -half, 2.9), spot(g, half, 2.9), spot(g, half, 0.6)], n = Math.max(4, Math.round((up - z0) / 0.17));
  const front = { ...g, o: spot(g, 0, 2.9) };
  m.card.cap([land], B + up, col.trim); floors.push({ poly: [land], z: B + up });
  const wide = half + n * 0.32;
  // A solid front hides the flights, which climb along the wall from both ends.
  for (const e of [-1, 1]) {
    const from = spot(g, e * half, 0), to = spot(g, e * half, 3), side = e > 0 ? wall(to, from, B) : wall(from, to, B); // looks down the flight
    steps(m, side, e > 0 ? -1.4 : -0.9, e > 0 ? 0.9 : 1.4, z0, up, n, 0.32, 0, col.trim, floors);
  }
  const top: P2[] = [[-wide - 0.3, -1.5], [wide + 0.3, -1.5], [wide + 0.3, z0 + 0.95], [half, up + 0.95], [-half, up + 0.95], [-wide - 0.3, z0 + 0.95]];
  block(m.card, front, top, 0, 0.4, col.rough, true); outline(m.ink, front, top, 0.405);
  for (const s of [-1.9, 1.9]) globe(m, spot(front, s, 0.2), B + up + 0.93, 1.6, col, 0.28);
  const r = arch(0, 1.15, up, 7.2, 10);
  face(m.card, g, r, [], 0.02, col.door); outline(m.ink, g, r, 0.03); line(m.ink, g, 0, up, 0, 8.35, 0.03);
  hood(m, g, 0, 1.15, 7.2, 0.35, 0.25, col.trim, 0.25);
  for (const e of [-1, 1]) block(m.card, g, oblong(e * 1.35 - 0.2, up, e * 1.35 + 0.2, 7.2), 0, 0.25, col.trim);
}

function north(height: Height, floors: Floor[]) {
  const g = f([N, BACK], [-N, BACK]), w = g.w / 2, gap = (g.w - 3) / 9, holes: P2[][] = [], doors = [-1, 0, 1];
  for (let i = -4; i <= 4; i++) {
    const s = i * gap, half = 0.85;
    if (doors.includes(i)) {
      const r = arch(s, 1.05, Z.base, 7.35, 10);
      holes.push(r); sides(m.card, g, r, -0.35, 0, col.trim, true); face(m.card, g, r, [], -0.35, col.door); outline(m.ink, g, r, 0.006); line(m.ink, g, s, Z.base, s, 7.35, -0.34); line(m.ink, g, s - 1.05, 7.35, s + 1.05, 7.35, -0.34);
      hood(m, g, s, 1.05, 7.35, 0.3, 0.16, col.trim, 0.24);
    } else { holes.push(sash(m, g, s, half, Z.sill, 8.3, tint, true, 2, 3)); hood(m, g, s, half, 8.3 - half, 0.28, 0.14, col.trim, 0.22); }
    holes.push(sash(m, g, s, half, Z.sill2, Z.top2, tint, true, 2, 3)); hood(m, g, s, half, Z.top2 - half, 0.28, 0.14, col.trim, 0.22);
  }
  face(m.card, g, oblong(-w, 0, w, Z.order), holes, 0, col.stone);
  courses(m.fine, g, -w, w, Z.base, Z.order, 0.55, holes);
  run(m.card, g, -w, w, [[0, Z.band + 0.1], [0.12, Z.band + 0.12], [0.12, Z.band + 0.4], [0, Z.band + 0.42]], col.trim, m.ink, false);
  for (const s of [-w + 0.62, w - 0.62]) pilaster(m, g, s, Z.base, Z.order, 0.55, 0.22, col);
  const z0 = height(...spot(g, 0, 3)) - B, n = Math.max(3, Math.round((Z.base - z0) / 0.17)), half = gap * 1.5 + 0.2;
  steps(m, g, -half, half, z0, Z.base, n, 0.32, 0.56, col.trim, floors, true);
  const sill: Pt[] = [spot(g, -half, 0), spot(g, -half, 0.56), spot(g, half, 0.56), spot(g, half, 0)];
  floors.push({ poly: [sill], z: B + Z.base });
  // The canopy: an iron frame hung from the wall.
  box(m.card, g, -half - 0.3, 8.75, half + 0.3, 8.95, 0.12, 3, col.iron);
  for (let k = 0; k <= 12; k++) { const s = (k / 12 - 0.5) * (2 * half + 0.6); m.ink.line(at(g, s, 8.96, 0.15), at(g, s, 8.96, 3)); }
  for (const s of [-half, 0, half]) m.ink.line(at(g, s, 8.95, 2.9), at(g, s, 10.6, 0.02));
}

/** The balustrade round the roof, and an urn over each column. */
function parapet(ring: Pt[]) {
  const z = Z.roof, h = Z.parapet - z;
  ring.forEach((a, i) => {
    const g = wall(a, ring[(i + 1) % ring.length], B), w = g.w / 2, every = i === 18 ? 3.5 : 3.45;
    if (g.w < 2) { box(m.card, g, -w, z, w, z + h, -0.45, 0, col.trim); return; }
    const stops = balustrade(m, g, -w, w, z, h, every, col.trim);
    stops.forEach((s, k) => { if (k && k < stops.length - 1) urn(m, spot(g, s, -0.22), B + z + h + 0.05, 0.95, col.trim); });
  });
  // Three tall ones at each corner of the pavilions.
  for (const e of [-1, 1]) for (const [v, k] of [[0, 1], [LONG, -1]]) for (const [a, b, size] of [[0.4, 0.4, 1.75], [1.9, 0.35, 1.45], [0.35, 1.9, 1.45]]) urn(m, p(e * (W - a), v + k * b), B + z + h + 0.05, size, col.trim, 8);
}

function roofs() {
  const g = (u0: number, v0: number, u1: number, v1: number): [Pt, Pt, Pt, Pt] => [p(u1, v0), p(u1, v1), p(u0, v1), p(u0, v0)];
  for (const [u0, u1] of [[-IN + 1.2, -14.2], [14.2, IN - 1.2]]) hipped(m, g(u0, 7.5, u1, LONG - 1.5), B + Z.roof, B + Z.roof + 2.3, 6, 6, col.slate);
  // The Victoria Hall, and a lower roof that slopes away from its north gable.
  const H = 13, z0 = 24.6, z1 = 29.8, v0 = T.v + 9.1, v1 = 63;
  const quad = (u0: number, a: number, u1: number, b: number) => [p(u0, a), p(u1, a), p(u1, b), p(u0, b)];
  for (const g of [f([-H, v0], [H, v0]), f([H, v1], [-H, v1])]) { // the recess goes through the north one
    face(m.card, g, oblong(-H, Z.roof - 0.5, H, z0), g.n[1] > 0 ? [[[-ARCH - 0.04, Z.roof - 0.48], [ARCH + 0.04, Z.roof - 0.48], ...arc(0, 16.9, ARCH + 0.04, 0.05, Math.PI - 0.05, 24)]] : [], 0, col.stone); outline(m.ink, g, [[-H, Z.roof], [-H, z0], [H, z0], [H, Z.roof]], 0.004, false);
  }
  for (const g of [f([H, v0], [H, v1]), f([-H, v1], [-H, v0])]) {
    const mid = (v0 + v1) / 2, holes = LUNETTE.at.map((v) => arc((v - mid) * (g.n[0] > 0 ? 1 : -1), LUNETTE.z, LUNETTE.r, 0, Math.PI, 12));
    face(m.card, g, oblong(-g.w / 2, Z.roof - 0.5, g.w / 2, z0), holes, 0, col.stone); outline(m.ink, g, oblong(-g.w / 2, Z.roof - 0.5, g.w / 2, z0), 0.004);
    for (const h of holes) {
      const s = h[6][0], ray = (k: number, r: number): P2 => [s + r * Math.cos((k / 5) * Math.PI), LUNETTE.z + r * Math.sin((k / 5) * Math.PI)];
      sides(m.card, g, h, -0.25, 0, col.trim, true); face(m.card, g, h, [], -0.25, col.pane); outline(m.ink, g, h, 0.006);
      hood(m, g, s, LUNETTE.r, LUNETTE.z, 0.25, 0.1, col.trim, 0, 12);
      for (let k = 1; k < 5; k++) m.ink.line(at(g, ...ray(k, 0.88), -0.24), at(g, ...ray(k, LUNETTE.r), -0.24));
      outline(m.ink, g, arc(s, LUNETTE.z, 0.88, 0, Math.PI, 8), -0.24, false);
    }
  }
  hipped(m, g(-H - 0.4, v0 - 0.02, H + 0.4, v1 + 0.02), B + z0, B + z1, 0, 0, col.slate, col.stone);
  for (let v = v0 + 6; v < v1 - 2; v += 8) turned(m.card, p(0, v), B + z1 - 0.3, [[0.35, 0], [0.35, 0.7], [0.5, 0.75], [0.1, 1.1]], col.lead, 6);
  const q = quad(-11, v1 + 0.04, 11, BACK - 1.6), slope = (r: Pt) => B + (Math.hypot(r[0] - q[2][0], r[1] - q[2][1]) < 0.1 || Math.hypot(r[0] - q[3][0], r[1] - q[3][1]) < 0.1 ? 25 : 28.6);
  for (const [a, b] of [[q[1], q[2]], [q[2], q[3]], [q[3], q[0]]]) m.card.walls([[a, b]], B + Z.roof - 0.5, slope, col.stone, 1);
  m.card.cap([q], slope, col.slate);
  for (let k = 1; k < 8; k++) { const t = k / 8, a = p(-11 + 22 * t, v1 + 0.04), b = p(-11 + 22 * t, BACK - 1.6); m.fine.line([...a, B + 28.61], [...b, B + 25.01]); }
  turned(m.card, p(0, v1), B + z1 - 0.1, [[0.3, 0], [0.3, 0.4], [0.12, 0.6], [0.28, 1], [0.03, 2]], col.trim, 6);
  // The four ventilating towers.
  for (const [u, v] of [[-11.5, 23.4], [11.5, 23.4], [-12.2, 62.6], [12.2, 62.6]]) vent(u, v);
}

function vent(u: number, v: number) {
  const h = 1.95, sq = (d: number): Pt[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p(u + a * (h + d), v + b * (h + d)));
  const rim = (s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: sq(d), z: B + z })), c, m.ink, inked);
  rim([[0.12, Z.roof - 0.5], [0.12, 21], [0, 21.1]], [1], col.rough);
  rim([[0, 21.1], [0, 30.4]], [], col.stone);
  rim([[0, 30.4], [0.12, 30.5], [0.12, 30.7], [0.02, 30.75], [0.02, 32], [0.2, 32.1], [0.55, 32.4], [0.55, 32.7], [0, 32.75]], [1, 2, 5, 6, 7]);
  m.card.cap([sq(0)], B + 32.74, col.lead);
  const q = sq(0);
  q.forEach((a, i) => {
    const g = wall(a, q[(i + 1) % 4], B);
    outline(m.ink, g, oblong(-1.35, 21.6, 1.35, 30), 0.006); outline(m.ink, g, oblong(-h, 21.1, h, 30.4), 0.006);
    courses(m.fine, g, -1.35, 1.35, 22, 29.9, 0.6);
    // Flowers and swags in the frieze, under a curved pediment.
    for (const s of [-1.2, 0, 1.2]) outline(m.fine, g, disc(s, 31.6, 0.22, 8), 0.03);
    for (const s of [-0.6, 0.6]) outline(m.fine, g, Array.from({ length: 7 }, (_, k): P2 => [s + (k / 3 - 1) * 0.42, 31.7 - 0.4 * (1 - (k / 3 - 1) ** 2)]), 0.03, false);
    const top: P2[] = Array.from({ length: 9 }, (_, k): P2 => { const x = 1 - k / 4; return [x * (h + 0.4), 32.72 + 0.95 * (1 - x * x)]; });
    block(m.card, g, [[-h - 0.4, 32.7], [h + 0.4, 32.7], ...top], -0.35, 0.4, col.trim, true); outline(m.ink, g, top, 0.405, false);
    urn(m, a, B + 32.75, 1.15, col.trim);
  });
  urn(m, p(u, v), B + 33.3, 1.5, col.trim);
}

/** Base, colonnade, clocks, dome and lantern. Gives back the four clocks. */
function tower() {
  const sq = (h: number): Pt[] => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => p(a, T.v + b));
  const each = (h: number, fn: (g: Wall, i: number) => void) => sq(h).forEach((a, i, r) => fn(wall(a, r[(i + 1) % 4], B), i));
  const rim = (h: number, s: [number, number][], inked: number[], c = col.trim) => skin(m.card, s.map(([d, z]) => ({ pts: sq(h + d), z: B + z })), c, m.ink, inked);

  // Two tiers of panelled base.
  for (const [h, z0, z1] of [[9.2, Z.roof - 1, T.base], [8.75, T.base, T.foot]]) {
    each(h, (g) => {
      face(m.card, g, oblong(-h, z0, h, z1 - 0.9), [], 0, col.stone);
      courses(m.fine, g, -h, h, z0 + 1.4, z1 - 1, 0.6);
      const a = Math.max(z0, Z.roof) + 1.6, b = z1 - 1.5, n = 3, gap = (2 * h - 3.4) / n;
      for (let k = 0; k < n; k++) { const s = (k - 1) * gap, r = oblong(s - gap / 2 + 0.3, a, s + gap / 2 - 0.3, b); block(m.card, g, r, 0, 0.12, col.rough); outline(m.ink, g, r, 0.125); worms(g, r[0][0] + 0.2, r[1][0] - 0.2, a + 0.2, b - 0.2, 0.13); }
      for (const e of [-1, 1]) { const r = disc(e * (h - 0.85), (a + b) / 2, 0.55, 12); block(m.card, g, r, 0, 0.14, col.trim); outline(m.ink, g, r, 0.145); }
    });
    rim(h, [[0, z1 - 0.9], [0.15, z1 - 0.8], [0.4, z1 - 0.5], [0.4, z1 - 0.25], [-0.5, z1]], [1, 2, 3]);
  }
  m.card.cap([sq(8.3)], B + T.foot - 0.01, col.lead);
  // Scrolls on the corners of the lower tier.
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) urn(m, p(a * 9, T.v + b * 9), B + T.base - 0.05, 1.5, col.trim, 8);

  // Twenty columns round a plain core with tall slits that let the bell out.
  const K = 7.5, core = 5.5;
  rim(8.2, [[0, T.foot - 0.1], [0, T.column], [-3, T.column + 0.001]], [1]);
  each(core, (g) => {
    const holes = [-2.75, 0, 2.75].map((s) => oblong(s - 0.7, T.column + 0.9, s + 0.7, T.order - 1.2));
    face(m.card, g, oblong(-core, T.foot, core, T.order), holes, 0, col.stone);
    for (const h of holes) { sides(m.card, g, h, -0.5, 0, col.trim, true); face(m.card, g, h, [], -0.5, col.louvre); outline(m.ink, g, h, 0.006); for (let z = h[0][1] + 0.3; z < h[2][1]; z += 0.35) line(m.fine, g, h[0][0], z, h[1][0], z, -0.49); }
    courses(m.fine, g, -core, core, T.column, T.order, 0.6, holes);
  });
  each(K, (g) => { for (let k = 0; k < 5; k++) column(m, spot(g, (k / 5 - 0.5) * 2 * K), B, T.column, T.order, 0.56, col, -0.0135); });
  m.card.cap([sq(8.05), sq(core).reverse()], B + T.order, col.trim, true);
  rim(8.05, [[0, T.order], [0, T.order + 0.7], [0.12, T.order + 0.75], [0.12, T.order + 0.85], [0.16, T.order + 1], [0.16, T.order + 1.45], [0.05, T.order + 1.6], [0.2, T.order + 1.65], [0.75, T.order + 2], [0.9, T.order + 2.2], [0.9, T.order + 2.4], [0, T.cornice], [-3.5, T.cornice]], [1, 3, 6, 8, 10, 11]);
  each(8.05, (g) => { for (let k = 0; k < 24; k++) { const s = ((k + 0.5) / 24 - 0.5) * g.w; block(m.card, g, oblong(s - 0.14, T.order + 1.62, s + 0.14, T.order + 1.95), 0, 0.42, col.trim); } });
  each(8, (g) => { for (const s of balustrade(m, g, -8, 8, T.cornice, T.rail - T.cornice, 3.2, col.trim).slice(0, -1)) urn(m, spot(g, s, -0.22), B + T.rail + 0.04, s < -7 ? 1.7 : 0.95, col.trim); });

  // The clocks, between tall scrolled finials.
  const H = 4.85, R = 1.85, clocks: ReturnType<typeof clockHands>[] = [];
  each(H, (g) => {
    face(m.card, g, oblong(-H, T.cornice, H, T.dome - 0.9), [], 0, col.stone);
    courses(m.fine, g, -H, H, T.cornice + 0.5, T.dome - 1, 0.5, [disc(0, T.dial, R + 0.5)]);
    for (const e of [-1, 1]) { block(m.card, g, oblong(e * (H - 0.55) - 0.5, T.cornice, e * (H - 0.55) + 0.5, T.dome - 0.9), 0, 0.2, col.trim); outline(m.ink, g, oblong(e * (H - 0.55) - 0.5, T.cornice, e * (H - 0.55) + 0.5, T.dome - 0.9), 0.205); }
    block(m.card, g, disc(0, T.dial, R + 0.5, 28), 0, 0.3, col.trim); outline(m.ink, g, disc(0, T.dial, R + 0.5, 28), 0.305);
    face(m.card, g, disc(0, T.dial, R + 0.08, 28), [], 0.31, col.iron); face(m.card, g, disc(0, T.dial, R, 28), [], 0.32, col.dial);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, q = (r: number, e: number): P2 => [r * Math.cos(a) - e * Math.sin(a), T.dial + r * Math.sin(a) + e * Math.cos(a)]; face(m.card, g, [q(R * 0.72, -0.07), q(R * 0.94, -0.07), q(R * 0.94, 0.07), q(R * 0.72, 0.07)], [], 0.33, col.iron); }
    outline(m.ink, g, disc(0, T.dial, R * 0.68, 24), 0.325);
    clocks.push(clockHands(g, T.dial, 0.345, R));
    // The cornice bends up over the dial, with a shell on top.
    const arc = (r: number): P2[] => Array.from({ length: 11 }, (_, k) => { const a = (0.15 + (0.7 * k) / 10) * Math.PI; return [r * Math.cos(a), T.dial + r * Math.sin(a)]; });
    const bow = [...arc(R + 1.2), ...arc(R + 0.75).reverse()]; block(m.card, g, bow, 0, 0.75, col.trim, true); outline(m.ink, g, bow, 0.755);
    block(m.card, g, [[-0.5, T.dome - 0.7], [0.5, T.dome - 0.7], [0.65, T.dome], [0, T.dome + 0.6], [-0.65, T.dome]], 0.2, 0.85, col.trim, true);
    for (const e of [-1, 1]) {
      const c = p(0, T.v), q = spot(g, e * H), d = Math.hypot(q[0] - c[0], q[1] - c[1]), o = (k: number): Pt => [q[0] + ((q[0] - c[0]) / d) * k, q[1] + ((q[1] - c[1]) / d) * k];
      if (e < 0) { turned(m.card, o(1.15), B + T.cornice, [[0.75, 0], [0.75, 1.7], [0.9, 1.8], [0.55, 2.1], [0.65, 3], [0.42, 3.7], [0.5, 3.9], [0.2, 4.2], [0.38, 4.7], [0.3, 5.1], [0.1, 5.4], [0.2, 5.8], [0.03, 6.7]], col.trim, 8, m.fine, [1, 2, 4, 6, 8], true); }
    }
  });
  rim(H, [[0, T.dome - 0.9], [0.25, T.dome - 0.75], [0.6, T.dome - 0.4], [0.6, T.dome - 0.15], [0.1, T.dome]], [1, 2, 3, 4]);

  // The dome is a square with soft corners. Its lead has standing seams.
  const n = 32, c = p(0, T.v), rings = ([[4.7, 0], [4.75, 0.75], [4.68, 1.8], [4.45, 2.95], [4.05, 4.15], [3.45, 5.35], [2.75, 6.4], [2.05, 7.2], [1.7, 7.65]] as [number, number][]).map(([r, z], j) => ({
    z: B + T.dome + z - 0.02,
    pts: Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * 2 * Math.PI + Math.PI / 4, e = 5 - j * 0.38, k = (Math.abs(Math.cos(a)) ** e + Math.abs(Math.sin(a)) ** e) ** (-1 / e); return p(r * k * Math.cos(a), T.v + r * k * Math.sin(a)); }),
  }));
  skin(m.card, rings, col.lead, m.ink, [0, 1, 8]);
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) (i % 4 ? m.fine : m.ink).line([...rings[j - 1].pts[i], rings[j - 1].z], [...rings[j].pts[i], rings[j].z]);
  // Lantern and spike.
  const L = B + T.lantern - 0.25;
  turned(m.card, c, L, [[1.95, 0], [1.95, 0.45], [1.5, 0.6], [1.25, 0.75], [1.15, 2.6], [1.6, 2.85], [1.6, 3.05], [1.25, 3.15]], col.trim, 8, m.ink, [0, 1, 5, 6], true);
  turned(m.card, c, L, [[1.25, 3.13], [1.15, 3.55], [0.8, 4.05], [0.35, 4.3]], col.lead, 8, m.ink, [0], true);
  turned(m.card, c, L, [[0.35, 4.28], [0.4, 4.45], [0.14, 4.6], [0.26, 4.85], [0.08, 5.05], [0.02, 5.65]], col.trim, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI - 0.0135, o: Pt = [c[0] + 1.1 * Math.cos(a), c[1] + 1.1 * Math.sin(a)], g = { o, t: [-Math.sin(a), Math.cos(a)] as Pt, n: [Math.cos(a), Math.sin(a)] as Pt, z: L };
    if (k % 2 === 0) { face(m.card, g, arch(0, 0.32, 0.9, 2, 6), [], 0.06, col.louvre); outline(m.ink, g, arch(0, 0.32, 0.9, 2, 6), 0.065); }
    else turned(m.card, [c[0] + 1.6 * Math.cos(a), c[1] + 1.6 * Math.sin(a)], L, [[0.3, 0.4], [0.34, 1], [0.18, 1.5], [0.22, 2.1], [0.1, 2.8]], col.trim, 6);
  }
  return clocks;
}
