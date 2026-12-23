// The Merrion Centre, by Gillinson, Barnett and Partners, 1962-64: a shopping street with offices and a car park over it, open to the sky until the 1970s.
// The map gives its parts, the lidar their heights. Geograph 2717514 shows Wade House, its tower: white and grey panels, long rows of windows, and an open frame
// on the roof. The street pictures on merrioncentre.co.uk/history show the silver lattice on the car park. BDP put new brick round Merrion House (1972) in 2017, with deep
// openings of three panes. Geograph 5000999 and 5001003 show the mall in 2016: a glass roof on white steel, balconies with a red edge, and yellow columns.
// The centre's own plan (merrioncentre.co.uk) shows how the halls join: the mall runs from the porch to a square, which has ways out to Woodhouse Lane and Merrion Way, and
// the balcony is on the side of Wade House, with stairs from the mall and from the square. The lidar shows the raised roof of the square. A photograph of the supermarket
// shows its white front, the high windows, the roof of white trusses, and the coffee shop. The mapped path runs along the west edge of the mall, which is an aisle here.
// Guessed: the size of the shops, the exact place of the stairs, the ceilings of the ways out, the number of windows, and the walls that face the yards.
// The names of the shops inside, and their order, are those on the plan in December 2026. Outside, the names come from the map, with a few that it does not have.
import { Color, Group, Mesh } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import { glass } from "../paper.ts";
import { box, flags, plan, post, sheets, take, type Wall } from "./classical.ts";
import { balustrade, bar, flight } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, grow, oblong, outline, turned, wall, words } from "./kit.ts";
import { area, deck, finish, flat, grid, parts, shell, slab } from "./modern.ts";
import { on, Signs } from "./signs.ts";

const c = (s: string) => new Color(s);
const col = {
  white: c("#e9e7df"), mosaic: c("#bfc0ba"), pane: c("#7f9096"), dark: c("#50575a"), roof: c("#cdc9bd"), concrete: c("#c9c5b8"), brick: c("#94776b"), frame: c("#4d4a49"), plant: c("#75685f"),
  silver: c("#dfe2e0"), wood: c("#b58a5c"), green: c("#3f7566"), lamp: c("#e3c23f"), shade: c("#676d70"), glass: c("#8c9da2"), red: c("#cf6a55"), yellow: c("#dfcf55"), floor: c("#e3ddcd"), steel: c("#a9adab"), deck: c("#d9d4c6"), sign: c("#55504b"),
};
const BOARDS = ["#4d5c6b", "#a8584c", "#5c7a5a", "#d8cdb0", "#6b5a72", "#3f4446", "#c98b4a"].map(c);

const WADE = 1510208990, CLUB = 1510208996, HOUSE = 1510209000, PARK = 676684414, MALL = 1510208997, PORCH = 1510208993, SOUTH = 1510208995, OFFICES = 1510208984;
/** The balcony, the foot of the glass roof and its ridge. */
const UPPER = 35.2, EAVES = 40.6, RIDGE = 43.3;
/** The two long sides of the mall, each with its building on the left, and the wall at the back of the aisle. */
const WEST: [Pt, Pt] = [[-190.74, 426.05], [-209.22, 481.95]], EAST: [Pt, Pt] = [[-199.38, 485.12], [-181.04, 429.23]];
const WADE_LANE = [411.2, 416];
const AISLE: Pt[] = [[-191.71, 419.73], [-193.39, 425.53], [-195.74, 433.09], [-205.16, 462.14], [-212.03, 483.29]];

/** The hall from the porch, the end of the mall, the square, and the ways up to Merrion Way and out to Woodhouse Lane. See HALLS in bake/overrides.ts. */
const FRONT: Pt[] = [[-192.82, 409.7], [-183.4, 409.4], [-181.1, 429.35], [-190.8, 426.15]];
const LINK: Pt[] = [[-209.08, 482], [-199.38, 485.12], [-199.5, 489.2], [-200.6, 492.85], [-213.9, 496.83], [-213.69, 493.24], [-212.6, 490.59], [-211.06, 485.88], [-210.35, 483.82], [-212.03, 483.29]];
const SQUARE: Pt[] = [[-221.66, 499.15], [-200.6, 492.85], [-195.3, 512.35], [-215.81, 518.5], [-217.22, 513.85]];
const NORTH: Pt[] = [[-201.5, 514.21], [-195.3, 512.35], [-196.15, 519.9], [-184.4, 559], [-190.3, 559], [-201.65, 520]];
const LANE: Pt[] = [[-233.95, 486.94], [-218.3, 491.88], [-213.69, 493.24], [-213.9, 496.83], [-221.66, 499.15], [-234.1, 494.2]];

/** Shops in the order of the walls: the west side of the mall from the south, the east side from the north, and both sides of the way to Merrion Way. */
const WEST_SIDE = [["H&T Pawnbrokers"], ["Ryman"], ["Iceland", "", "Three", "", "Direct Discount"], ["Superdrug", "", "Holland & Barrett"]];
const EAST_SIDE = ["Leeds Hospitals Charity Shop", "eurochange", "Brows.", "Hays Travel", "Rude Studios", "Blue Rinse", "", "The Mini Mall", ""];
const WAY_EAST = ["Costa", "EATiME", "Teisha's", "British Heart Foundation", "24 Laundromat", "Heron Foods"], WAY_WEST = ["", "Cards Direct", "Meet Fresh", "Vape & Juice Bar", "JR's Barbershop", "Little Lotus"];
/** Shops on Merrion Way that the map does not have. */
const NEW: [string, Pt][] = [["Lano Noodles", [-200, 567]], ["La Fiesta", [-120, 539]], ["PureGym", [-79, 522]]];

let m = sheets(), panes = new Sheet();
const flatPt = (f: Frame, s: number, d = 0) => at(f, s, 0, d).slice(0, 2) as Pt;

export function merrion(city: City, height: Height, font: Font): Landmark {
  m = sheets(); panes = new Sheet();
  const solids: Poly[] = [], floors: Floor[] = [], rails: Cut[] = [], find = (id: number) => city.buildings.find((b) => b.id === id)!, ring = (id: number) => find(id).polys[0][0];
  const low = (f: Wall) => Math.min(...[-0.5, 0, 0.5].map((k) => height(...flatPt(f, f.w * k)))) - 1.2;
  const inside = new Signs(city, font, [[[...AISLE, EAST[0], EAST[1]]]], 9, false), street = new Signs(city, font);
  // The mapped path was cut out of the edge of Town Centre House, but the way in is beside it.
  find(OFFICES).low = undefined;
  // Beside the hall, the old line of the path leaves thin strips of wall behind. They are not in the way of anything.
  for (const id of [CLUB, SOUTH]) { const b = find(id); if (b.low) b.low = b.low.filter((p) => Math.abs(area(p[0])) > 12); }

  // Set in by a hair, so that no wall lies on the wall of a neighbour.
  for (const [name, at] of NEW) if (!city.shops.some((s) => s.name === name)) city.shops.push({ name, at, kind: "shop" });
  wade(grow(plainer(ring(WADE)), -0.06), low); house(ring(HOUSE), low, street); solids.push([ring(WADE)], [ring(HOUSE)], [ring(PARK)]);
  const park = find(PARK);
  carPark(grow(plainer(ring(PARK)), -0.05), park.roof.kind === "stepped" ? park.roof.layers[0].polys.map((p) => grow(plainer(p[0]), -0.08)) : [ring(PARK)], low, street);
  mall(height, floors, rails, solids, inside);
  ends(height, inside);
  square(height, inside, font, solids);
  porch(ring(PORCH), height, font, solids);
  take(city, WADE, HOUSE, PARK, MALL, PORCH);
  const signs = [inside, street].map((s) => { const mesh = s.mesh(); return mesh; });
  return finish(m, [{ at: [-196, 450], reach: 75 }, { at: [-130, 545], reach: 60 }, { at: [-230, 580], reach: 60 }], {
    solids, floors, rails, group: new Group().add(new Mesh(panes.mesh(), glass), ...signs), signs: [...inside.all, ...street.all],
    rooms: [{ name: "Merrion Centre", poly: [...AISLE, EAST[0], EAST[1]] }, { name: "Merrion Centre", poly: FRONT }, ...[LINK, SQUARE, NORTH, LANE].map((poly) => ({ name: "Merrion Centre", poly }))],
  });
}

/** Outline without the corners that do not turn. */
const plainer = (r: Pt[]) => {
  let out = r;
  for (let again = true; again; ) { again = false; for (let i = 0; i < out.length; i++) { const a = out[(i + out.length - 1) % out.length], b = out[i], d = out[(i + 1) % out.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]); if (l > 0 && Math.abs((d[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (d[1] - a[1])) / l < 0.12) { out = out.filter((_, k) => k !== i); again = true; break; } } }
  return out;
};

/** Wade House: eleven storeys of offices over the shops. */
function wade(ring: Pt[], low: (f: Wall) => number) {
  const FOOT = 40, TOP = 73.6, high = (TOP - FOOT) / 11;
  ring.forEach((a, i) => {
    const f = wall(a, ring[(i + 1) % 4], 0), w = f.w / 2, z0 = low(f), long = f.w > 30;
    face(m.card, f, oblong(-w, z0, w, FOOT), [], 0, col.mosaic); face(m.card, f, oblong(-w, FOOT, w, TOP), [], 0, col.white);
    outline(m.ink, f, oblong(-w, z0, w, TOP), 0.004); m.ink.line(at(f, -w, FOOT, 0.004), at(f, w, FOOT, 0.004));
    if (!long) { box(m.card, f, -1.6, z0, 1.6, TOP, 0, 0.3, col.mosaic); outline(m.ink, f, oblong(-1.6, z0, 1.6, TOP), 0.305); }
    for (let k = 0; k < 11; k++) for (const [s0, s1] of long ? [[-w + 0.5, w - 0.5]] : [[-w + 0.4, -1.9], [1.9, w - 0.4]]) {
      const z = FOOT + k * high, r = oblong(s0, z + 1.15, s1, z + 2.75), n = Math.round((s1 - s0) / 1.55);
      face(m.card, f, r, [], 0.02, col.pane); outline(m.ink, f, r, 0.025); grid(m, f, s0, z + 1.15, s1, z + 2.75, n, 1, 0.026); m.fine.line(at(f, s0, z + 2.25, 0.026), at(f, s1, z + 2.25, 0.026));
      face(m.card, f, oblong(s0, z + 0.35, s1, z + 0.95), [], 0.012, col.mosaic);
    }
    // The open frame on the roof.
    box(m.card, f, -w, TOP + 2.3, w, TOP + 3.1, -0.4, 0, col.white); for (const z of [2.3, 3.1]) m.ink.line(at(f, -w, TOP + z, 0.004), at(f, w, TOP + z, 0.004));
    for (let n = Math.round(f.w / 7.7), k = 0; k < n; k++) { const s = -w + 0.21 + ((f.w - 0.42) * k) / n; box(m.card, f, s - 0.2, TOP, s + 0.2, TOP + 2.3, -0.4, -0.01, col.white); }
  });
  m.card.cap([ring], TOP, col.roof);
  const u = Math.atan2(ring[1][1] - ring[0][1], ring[1][0] - ring[0][0]), P = plan([-176.2, 453.5], u), shed = [P(-4.5, -3.2), P(4.5, -3.2), P(4.5, 3.2), P(-4.5, 3.2)];
  shell(m, shed, TOP, 81.6, col.plant); m.card.cap([shed], 81.6, col.roof);
}

/** Merrion House: brick with deep openings, and glass at the street. */
function house(outer: Pt[], low: (f: Wall) => number, signs: Signs) {
  const ring = plainer(outer), FIRST = 36.4, TOP = 72.4, N = 11, high = (TOP - 0.9 - FIRST) / N;
  ring.forEach((a, i) => {
    const f = wall(a, ring[(i + 1) % ring.length], 0), w = f.w / 2, z0 = low(f);
    face(m.card, f, oblong(-w, z0, w, FIRST), [], 0, f.w > 3 ? col.glass : col.brick); face(m.card, f, oblong(-w, FIRST, w, TOP), [], 0, col.brick);
    outline(m.ink, f, oblong(-w, z0, w, TOP), 0.004); m.ink.line(at(f, -w, FIRST, 0.004), at(f, w, FIRST, 0.004));
    if (f.w < 3) return;
    grid(m, f, -w, z0, w, FIRST, Math.round(f.w / 2.4), 1, 0.006);
    const north = f.n[1] > 0.5, bays = Math.max(1, Math.round(f.w / 3.4));
    if (north) for (const s of parts(-w, w, Math.max(1, Math.round(f.w / 8.5)))) place(signs, f, s, Math.min(6.5, f.w - 0.4), 35.7, 0.62);
    for (const s of parts(-w, w, bays)) for (let k = 0; k < N; k++) {
      const z = FIRST + 0.75 + k * high, wide = Math.min(2.5, f.w / bays - 0.7);
      flat(m, f, s, z, wide, high - 0.85, col.frame, 0.015); flat(m, f, s + 0.12, z + 0.1, wide - 0.4, high - 1.05, col.pane, 0.025);
      for (const o of [-1 / 6, 1 / 6]) m.fine.line(at(f, s + 0.12 + o * (wide - 0.4), z + 0.1, 0.03), at(f, s + 0.12 + o * (wide - 0.4), z + high - 0.95, 0.03));
    }
  });
  deck(m, ring, TOP, { roof: col.roof, edge: col.brick }, 0.9, 0.4);
}

/** The car park: open decks behind a silver lattice, over a row of restaurants. */
function carPark(outer: Pt[], upper: Pt[][], low: (f: Wall) => number, signs: Signs) {
  const FIRST = 37.6, TOP = 48.4, ring = plainer(outer);
  ring.forEach((a, i) => {
    const f = wall(a, ring[(i + 1) % ring.length], 0), w = f.w / 2, z0 = low(f), shown = f.w > 3 && (f.n[1] > 0.4 || f.n[0] > 0.6);
    face(m.card, f, oblong(-w, z0, w, FIRST), [], 0, shown ? col.glass : col.concrete); outline(m.ink, f, oblong(-w, z0, w, FIRST), 0.004);
    if (!shown) return;
    grid(m, f, -w, z0, w, FIRST - 1, Math.round(f.w / 2), 1, 0.006);
    box(m.card, f, -w, FIRST - 0.95, w, FIRST, 0, 0.12, col.white); outline(m.ink, f, oblong(-w, FIRST - 0.95, w, FIRST), 0.125);
    for (const s of parts(-w, w, Math.max(1, Math.round(f.w / 9)))) place(signs, f, s, Math.min(6.8, f.w - 0.4), FIRST - 1.35, 0.6, 0.02);
  });
  m.card.cap([ring], FIRST, col.roof);
  for (const r of upper.map(plainer)) {
    r.forEach((a, i) => {
      const f = wall(a, r[(i + 1) % r.length], 0), w = f.w / 2, lattice = f.w > 4 && (f.n[1] > 0.4 || f.n[0] > 0.6);
      face(m.card, f, oblong(-w, FIRST, w, TOP), [], 0, col.shade); outline(m.ink, f, oblong(-w, FIRST, w, TOP), 0.004);
      for (let z = FIRST + 0.1; z < TOP - 0.3; z += 2.7) { box(m.card, f, -w, z, w, z + 0.95, 0, 0.1, col.concrete); m.fine.line(at(f, -w, z + 0.95, 0.105), at(f, w, z + 0.95, 0.105)); }
      if (!lattice) return;
      const n = Math.round(f.w / 3.8), step = f.w / n, half = (TOP - FIRST) / 2;
      for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) {
        const s0 = -w + k * step, z = FIRST + j * half;
        bar(m.card, at(f, s0, z, 0.45), at(f, s0 + step, z + half, 0.45), 0.13, col.silver); bar(m.card, at(f, s0, z + half, 0.5), at(f, s0 + step, z, 0.5), 0.13, col.silver);
      }
      for (const z of [FIRST, FIRST + half, TOP]) bar(m.card, at(f, -w, z, 0.47), at(f, w, z, 0.47), 0.12, col.silver);
      for (let k = 0; k <= n; k += 4) bar(m.card, at(f, -w + k * step, FIRST, 0.47), at(f, -w + k * step, TOP, 0.47), 0.12, col.silver);
    });
    deck(m, r, TOP, { roof: col.roof, edge: col.concrete }, 0.8, 0.3);
  }
}

/** A place for the name of a shop, on a board. */
let turn = 0;
function place(signs: Signs, f: Frame, s: number, room: number, z: number, h: number, d = 0.03, name?: string, color = BOARDS[turn++ % BOARDS.length]) {
  signs.add({ f: { ...f, o: flatPt(f, s) }, room, size: h * 0.62, z, d: d + 0.02, color: on(color), board: { h, color }, name });
}

/** Shops along a wall: glass on a low plinth, a door, and a board. */
function shops(f: Wall, height: Height, signs: Signs, tall: number | { ceiling: number }, names: string[]) {
  const from = -f.w / 2, to = f.w / 2;
  const n = Math.max(1, Math.round((to - from) / 6.4)), w = (to - from) / n;
  if (names.length !== n) throw new Error(`${n} shops, but ${names.length} names: ${names}`);
  for (const [i, s] of parts(from, to, n).entries()) {
    const z = Math.min(...[-1, 0, 1].map((k) => height(...flatPt(f, s + (k * w) / 2, 0.3)))), hi = Math.max(...[-1, 0, 1].map((k) => height(...flatPt(f, s + (k * w) / 2, 0.3)))), top = typeof tall === "number" ? tall : Math.min(hi + 3.3, tall.ceiling), r = oblong(s - w / 2 + 0.15, hi + 0.35, s + w / 2 - 0.15, top - 0.8);
    face(m.card, f, oblong(s - w / 2, z - 0.4, s + w / 2, typeof tall === "number" ? top : tall.ceiling), [], 0.03, col.white);
    face(m.card, f, r, [], 0.045, col.glass); outline(m.ink, f, r, 0.05); grid(m, f, s - w / 2 + 0.15, hi + 0.35, s + w / 2 - 0.15, top - 0.8, 4, 1, 0.052);
    const door = oblong(s - 0.95, z - 0.1, s + 0.95, top - 0.8); face(m.card, f, door, [], 0.055, col.dark); outline(m.ink, f, door, 0.06); m.ink.line(at(f, s, hi, 0.06), at(f, s, top - 0.8, 0.06));
    place(signs, f, s, w - 0.3, top - 0.4, 0.62, 0.05, names[i]);
  }
}

/** The mall: shops on two storeys, balconies, stairs to a bridge, and a pitched roof of glass. */
function mall(height: Height, floors: Floor[], rails: Cut[], solids: Poly[], signs: Signs) {
  const f = wall(...WEST, 0), e = wall(...EAST, 0), L = f.w, wide = (s: number) => { const p = flatPt(f, s - L / 2), v = [p[0] - e.o[0], p[1] - e.o[1]]; return v[0] * e.n[0] + v[1] * e.n[1]; }, D = Math.min(wide(2), wide(L - 2)), E2 = D - 3.1;
  // s runs north from the south end, d east from the west side.
  const P = (s: number, d: number): Pt => flatPt(f, s - L / 2, d), rect = (s0: number, s1: number, d0: number, d1: number): Pt[] => [P(s0, d0), P(s0, d1), P(s1, d1), P(s1, d0)];
  flags(m, [[-190.9, 426.2], EAST[1], EAST[0], [-209.08, 482], [-212.03, 483.29], AISLE[3], AISLE[2], AISLE[1]], height, col.floor, 2, 0.05);
  for (let i = 0; i < AISLE.length - 1; i++) shops(wall(AISLE[i], AISLE[i + 1], 0), height, signs, 34.1, WEST_SIDE[i]);
  shops(e, height, signs, 34.1, EAST_SIDE);
  // Upper shops, set on the walls above the balconies.
  for (const g of [f, e]) {
    const w = g.w / 2;
    face(m.card, g, oblong(-w, 34.1, w, EAVES), [], 0.2, col.white);
    if (g === f) { face(m.card, g, oblong(-w, 34.1, w, EAVES), [], 0.02, col.white, true); box(m.card, g, -w, 34.04, w, 34.88, 0.01, 0.24, col.red); }
    for (const s of parts(-w, w, 9)) { const r = oblong(s - g.w / 18 + 0.25, UPPER + 0.2, s + g.w / 18 - 0.25, UPPER + 2.7); face(m.card, g, r, [], 0.215, col.glass); outline(m.ink, g, r, 0.22); grid(m, g, r[0][0], UPPER + 0.2, r[1][0], UPPER + 2.7, 4, 1, 0.222); }
    for (const s of [-w, w - 0.1]) box(m.card, g, s, 34.88, s + 0.1, EAVES, 0.025, 0.195, col.white); // the ends of the wall can be seen from the halls
    // A curb carries the roof, and can be seen from outside where the next roof is lower.
    box(m.card, g, -w, 36.4, w, EAVES, -0.3, -0.05, col.white); box(m.card, g, -w, EAVES, w, EAVES + 0.2, -0.35, 0.35, col.steel);
  }
  // The balcony, a landing for the stairs, and a deck across the south end.
  const B0 = 30, B1 = 32.8, S0 = 0.3, S1 = L - 0.6, X1 = 2.6, mid = E2 - 1.25, half = 1.1;
  const decks = [rect(S0, S1, E2, D - 0.25), rect(B0, B1, E2 - 2.5, E2), rect(S0, X1, 0.25, E2)];
  decks.forEach((r, i) => { floors.push({ poly: [r], z: UPPER, apart: true }); slab(m, r, UPPER - 0.3 - i * 0.01, UPPER - i * 0.004, { top: col.deck, edge: col.red, under: col.white }); });
  const guard = (a: Pt, b: Pt) => { const g = wall(a, b, UPPER), w = g.w / 2; balustrade(m, g, -w, w); rails.push([flatPt(g, -w, -0.07), flatPt(g, w, -0.07), UPPER]); };
  // The deck is on the left of each of these.
  guard(P(B0, E2), P(X1, E2)); guard(P(S1, E2), P(B1, E2)); guard(P(X1, E2), P(X1, 0.25)); guard(P(S0, 0.25), P(S0, D - 0.25));
  guard(P(B1, E2), P(B1, E2 - 2.5)); guard(P(B1, E2 - 2.5), P(B0, E2 - 2.5)); guard(P(B0, mid + half), P(B0, E2));
  // One flight from the mall. From the square, stairs and an escalator side by side.
  for (const [foot, head, half, moves] of [[P(B0 - 9, mid), P(B0 - 0.01, mid), 1.1, false], [P(S1 + 9, D - 1), P(S1 + 0.01, D - 1), 0.7, false], [P(S1 + 9, D - 2.4), P(S1 + 0.01, D - 2.4), 0.65, true]] as const) {
    const z0 = height(...foot) + 0.05;
    // A trim along each side covers the ends of the steps.
    const g = wall(foot, head, 0), off = (o: number) => [flatPt(g, -g.w / 2, o), flatPt(g, g.w / 2, o)] as const, [r0, r1] = off(half), [l0, l1] = off(-half);
    for (const [t, rise] of [[wall(r0, r1, 0), 1], [wall(l1, l0, 0), -1]] as const) { const w = t.w / 2, y0 = rise > 0 ? z0 : UPPER, y1 = rise > 0 ? UPPER : z0; block(m.card, t, [[-w, y0 - 0.05], [w, y1 - 0.05], [w, y1 + 0.2], [-w, y0 + 0.2]], 0.005, 0.03, col.steel, true); }
    floors.push(flight(m, rails, { a: foot, b: head, w: half * 2, z0, z1: UPPER, foot: z0 - 0.8, floor: Math.max(...[0, 0.25, 0.5, 0.75, 1].map((k) => height(foot[0] + (head[0] - foot[0]) * k, foot[1] + (head[1] - foot[1]) * k))) + 0.05, colors: { tread: moves ? col.dark : col.deck, side: col.steel } }));
    if (moves) escalator(foot, head, half, z0);
  }
  // Yellow columns, along both edges.
  for (const d of [0.45, E2 + 0.35]) for (let s = 6.4; s < L - 2; s += 7.4) { const p = P(s, d), z = height(...p); turned(m.card, p, z - 0.1, [[0.24, 0], [0.24, (d < 1 ? 34.04 : UPPER - 0.3) - z + 0.1]], col.yellow, 10); solids.push(post(p, 0.24)); }
  // The roof.
  const g = (s: number, d: number, z: number) => [...P(s, d), z], top = D / 2, N = 10, step = L / N;
  for (let k = 0; k < N; k++) {
    const [a, b] = [k * step, (k + 1) * step];
    for (const [d0, d1] of [[0, top], [D, top]]) { panes.tri(g(a, d0, EAVES + 0.2), g(b, d0, EAVES + 0.2), g(b, d1, RIDGE), col.white); panes.tri(g(a, d0, EAVES + 0.2), g(b, d1, RIDGE), g(a, d1, RIDGE), col.white); m.fine.line(g((a + b) / 2, d0, EAVES + 0.22), g((a + b) / 2, d1, RIDGE + 0.02)); }
  }
  for (let k = 0; k <= N; k++) {
    const s = Math.max(0.4, Math.min(L - 0.4, k * step));
    for (const d of [0, D]) bar(m.card, g(s, d, EAVES + 0.12), g(s, top, RIDGE - 0.08), 0.07, col.white);
    bar(m.card, g(s, 0.1, EAVES + 0.1), g(s, D - 0.1, EAVES + 0.1), 0.05, col.white); bar(m.card, g(s, top, EAVES + 0.1), g(s, top, RIDGE - 0.1), 0.04, col.white);
  }
  bar(m.card, g(0, top, RIDGE), g(L, top, RIDGE), 0.09, col.white);
  // The ends: glass above, and a wall that closes the hall over the next roofs.
  for (const s of [0.05, L - 0.05]) {
    panes.tri(g(s, 0, EAVES), g(s, D, EAVES), g(s, top, RIDGE), col.white);
    const h = s < 1 ? wall(P(s, 0), P(s, D), 0) : wall(P(s, D), P(s, 0), 0);
    box(m.card, h, -h.w / 2, s < 1 ? 38.8 : 39.2, h.w / 2, EAVES + 0.1, -0.15, 0.03, col.white);
  }
}

/** What makes a flight an escalator: black handrails that turn over at both ends, yellow lines on the steps, and steel plates to step on and off. */
function escalator(foot: Pt, head: Pt, half: number, z0: number) {
  const f = wall(foot, head, 0), w = f.w / 2, n = Math.round((UPPER - z0) / 0.17);
  for (const o of [-half + 0.07, half - 0.07]) {
    const p = (s: number, z: number) => at(f, s, z, o), line = [p(-w - 0.45, z0 + 0.55), p(-w - 0.5, z0 + 0.85), p(-w - 0.3, z0 + 1.08), p(-w, z0 + 1.15), p(w, UPPER + 1.15), p(w + 0.3, UPPER + 1.15), p(w + 0.5, UPPER + 0.95), p(w + 0.45, UPPER + 0.6)];
    for (let i = 1; i < line.length; i++) bar(m.card, line[i - 1], line[i], 0.05, col.dark);
  }
  for (let i = 0; i < n; i++) { const s = -w + (f.w * i) / n, z = z0 + ((UPPER - z0) * (i + 1)) / n; for (const o of [-1, 1]) box(m.card, { ...f, o: flatPt(f, s + 0.03, o * (half - 0.16)), t: [-f.n[0], -f.n[1]], n: f.t }, -0.05, z - 0.008, 0.05, z + 0.004, -0.02, 0.1, col.yellow); }
  const on = (s: number, o: number): Pt => flatPt(f, s, o), plate = (s0: number, s1: number, z: number) => { const r = [on(s0, half), on(s1, half), on(s1, -half), on(s0, -half)]; m.card.cap([r], z, col.steel); m.fine.line([...r[0], z + 0.004], [...r[3], z + 0.004]); };
  plate(-w - 0.9, -w - 0.01, z0 + 0.03); plate(w + 0.02, w + 0.8, UPPER + 0.02);
}

/** The two ends of the hall: shops on both sides, white walls over them, and a ceiling with lights. */
function ends(height: Height, signs: Signs) {
  // Each wall runs with its building on the left, so against the outline.
  const side = (a: Pt, b: Pt, ceiling: number, names?: string[]) => {
    const f = wall(b, a, 0), w = f.w / 2;
    if (names) return shops(f, height, signs, { ceiling }, names);
    face(m.card, f, oblong(-w, Math.min(height(...a), height(...b)) - 0.6, w, ceiling), [], 0.03, col.white);
  };
  const lid = (ring: Pt[], z: number, top: number) => { m.card.cap([ring], z, col.white, true); m.card.cap([grow(ring, 0.1)], top, col.roof); };
  const lamp = (a: Pt, b: Pt, z: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 2; s < l - 1; s += 4) { const q = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l]; bar(m.card, [...q(s - 0.7), z - 0.06], [...q(s + 0.7), z - 0.06], 0.07, col.silver); } };

  const HIGH = 38.9, [f0, f1, f2, f3] = FRONT, on = (a: Pt, b: Pt, y: number): Pt => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
  flags(m, FRONT, height, col.floor, 2, 0.05);
  // On the east there is a way out to Wade Lane, on the west the aisle comes in.
  side(f1, on(f1, f2, WADE_LANE[0]), HIGH); side(on(f1, f2, WADE_LANE[1]), f2, HIGH, ["", "K-pop Korner"]);
  side(on(f3, f0, 418.4), f0, HIGH, ["St Gemma's Hospice"]);
  for (const [a, b, z] of [[on(f1, f2, WADE_LANE[0]), on(f1, f2, WADE_LANE[1]), 34.4], [f3, on(f3, f0, 418.4), 34.1]] as [Pt, Pt, number][]) { const f = wall(b, a, 0); box(m.card, f, -f.w / 2, z, f.w / 2, HIGH, -0.02, 0.03, col.white); }
  lid(FRONT, HIGH, HIGH + 0.7);
  { const f = wall(f0, f1, 0); box(m.card, f, -f.w / 2, 34.6, f.w / 2, HIGH + 0.76, -0.25, 0.05, col.white); m.ink.line(at(f, -f.w / 2, 34.6, 0.055), at(f, f.w / 2, 34.6, 0.055)); }
  lamp([-188.1, 410], [-186, 427.5], HIGH);

  const NORTHERN = 37.3, LINKED = 39.3, WESTERN = 36.4;
  for (const r of [LINK, NORTH, LANE]) flags(m, r, height, col.floor, 2, 0.05);
  for (const i of [1, 2, 5, 6, 7]) side(LINK[i], LINK[i + 1], LINKED, i === 6 ? ["Greggs"] : undefined);
  side(NORTH[1], NORTH[2], NORTHERN, [""]); side(NORTH[2], NORTH[3], NORTHERN, WAY_EAST); side(NORTH[4], NORTH[5], NORTHERN, WAY_WEST); side(NORTH[5], NORTH[0], NORTHERN, [""]);
  side(LANE[0], LANE[1], WESTERN, ["", "Town Centre House", "Hygge"]); side(LANE[1], LANE[2], WESTERN, ["Greggs"]); side(LANE[4], LANE[5], WESTERN, ["Natural Born Cobblers", "Watch Hospital"]);
  lid(NORTH, NORTHERN, NORTHERN + 0.5); lid(LINK, LINKED, LINKED + 0.6); lid(LANE, WESTERN, WESTERN + 0.6);
  { const f = wall(NORTH[3], NORTH[4], 0); box(m.card, f, -f.w / 2, NORTHERN - 0.2, f.w / 2, NORTHERN + 0.56, -0.2, 0.05, col.sign); }
  { const f = wall(LANE[5], LANE[0], 0); box(m.card, f, -f.w / 2, 33.3, f.w / 2, WESTERN + 0.66, -0.2, 0.03, col.white); }
  { const f = wall(LANE[3], LANE[2], 0); box(m.card, f, -f.w / 2, WESTERN - 0.02, f.w / 2, LINKED + 0.3, -0.12, 0.12, col.white); }
  lamp([-198.6, 519], [-187.6, 557], NORTHERN); lamp([-205.5, 485.5], [-207.5, 494], LINKED); lamp([-232, 491], [-216, 495.8], WESTERN);
}

/** The square: a tall room with high windows and a roof of glass on white trusses, the front of the supermarket, and its coffee shop. */
function square(height: Height, signs: Signs, font: Font, solids: Poly[]) {
  const TOP = 44.7, [sw, se, ne, nw, w0] = SQUARE, on = (a: Pt, b: Pt, x: number): Pt => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  flags(m, SQUARE, height, col.floor, 2, 0.05);
  /** A wall over an opening or a shop front, with a band of windows that shows inside and out. The room is on its right. */
  const high = (a: Pt, b: Pt, z0: number, sill: number) => {
    const f = wall(b, a, 0), w = f.w / 2, n = Math.max(1, Math.round(f.w / 2.2));
    box(m.card, f, -w, z0, w, TOP + 0.5, -0.25, 0.02, col.white); m.ink.line(at(f, -w, TOP + 0.5, 0.024), at(f, w, TOP + 0.5, 0.024));
    for (const [d, back] of [[0.04, false], [-0.27, true]] as const) { const r = oblong(-w + 0.3, sill, w - 0.3, TOP - 0.7); face(m.card, f, r, [], d, col.pane, back); outline(m.ink, f, r, d * 1.2); grid(m, f, -w + 0.3, sill, w - 0.3, TOP - 0.7, n, 2, d * 1.3); }
  };
  high(sw, on(sw, se, -213.9), 36.35, 40.4); high(on(sw, se, -213.9), se, 39.25, 40.6); high(on(nw, ne, -201.5), nw, 37.6, 38.9); high(ne, on(nw, ne, -201.5), 37.25, 38.9); high(nw, w0, 37.6, 38.9); high(w0, sw, 37.6, 38.9);
  // Home Bargains, on the east.
  { const f = wall(ne, se, 0); shops(f, height, signs, { ceiling: 47.6 }, ["", "", ""]); place(signs, f, 0, 13, height(...se) + 5, 1.7, 0.05, "Home Bargains", col.red); }
  // The supermarket: a white band over glass, with its doors open in the middle.
  for (const [a, b, name] of [[on(nw, ne, -201.5), nw, true], [nw, w0, false], [w0, sw, false]] as [Pt, Pt, boolean][]) {
    const f = wall(b, a, 0), w = f.w / 2, z = Math.max(height(...a), height(...b)), low = Math.min(height(...a), height(...b)) - 0.6, r = oblong(-w, z + 0.2, w, z + 3);
    face(m.card, f, oblong(-w, low, w, 37.65), [], 0.03, col.white); face(m.card, f, r, [], 0.045, col.glass); outline(m.ink, f, r, 0.05); grid(m, f, -w, z + 0.2, w, z + 3, Math.max(2, Math.round(f.w / 1.7)), 2, 0.052);
    if (!name) continue;
    const door = oblong(-2.1, low, 2.1, z + 2.9); face(m.card, f, door, [], 0.06, col.lamp); outline(m.ink, f, door, 0.065); for (const s of [-1, 0, 1]) m.fine.line(at(f, s, z, 0.066), at(f, s, z + 2.9, 0.066));
    words(m.card, f, font, "Welcome to Morrisons Merrion Centre", 0.72, 0, z + 4, 0.05, col.green);
  }
  // The roof.
  const e: Pt = [ne[0] - se[0], ne[1] - se[1]], q = (u: number, v: number, z: number) => { const wide = on(nw, ne, nw[0]), left: Pt = [sw[0] + (wide[0] - sw[0]) * v, sw[1] + (wide[1] - sw[1]) * v], right: Pt = [se[0] + e[0] * v, se[1] + e[1] * v]; return [left[0] + (right[0] - left[0]) * u, left[1] + (right[1] - left[1]) * u, z]; };
  panes.tri(q(0, 0, TOP + 0.4), q(1, 0, TOP + 0.4), q(1, 1, TOP + 0.4), col.white); panes.tri(q(0, 0, TOP + 0.4), q(1, 1, TOP + 0.4), q(0, 1, TOP + 0.4), col.white);
  for (let k = 0; k <= 5; k++) {
    const v = 0.03 + (k / 5) * 0.94;
    for (const z of [TOP - 1, TOP + 0.2]) bar(m.card, q(0.01, v, z), q(0.99, v, z), 0.07, col.white);
    for (let j = 0; j < 10; j++) bar(m.card, q(0.01 + j * 0.098, v, j % 2 ? TOP + 0.2 : TOP - 1), q(0.01 + (j + 1) * 0.098, v, j % 2 ? TOP - 1 : TOP + 0.2), 0.035, col.white);
  }
  for (let k = 0; k <= 14; k++) bar(m.card, q(0.01 + k * 0.07, 0.01, TOP + 0.29), q(0.01 + k * 0.07, 0.99, TOP + 0.29), 0.05, col.white);
  // The coffee shop: a wooden counter under a dark frame, with a green sign and yellow lamps.
  const along = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]), C = plan([-209.6, 506.2], along), ground = height(-209.6, 506.2), bench = (u0: number, v0: number, u1: number, v1: number, h: number, k: Color) => { const g = [C(u0, v0), C(u1, v0), C(u1, v1), C(u0, v1)]; shell(m, g, ground - 0.3, ground + h, k); m.card.cap([g], ground + h, col.deck); solids.push([g]); };
  bench(-2.6, -1.3, 2.6, -0.6, 1.1, col.wood); bench(-2.6, 0.7, 2.6, 1.3, 1.1, col.wood); bench(1.7, -0.59, 2.3, 0.69, 1.05, col.wood);
  for (const u of [-2.7, 2.7]) { for (const v of [-1.4, 1.4]) bar(m.card, [...C(u, v), ground - 0.1], [...C(u, v), ground + 3.1], 0.06, col.dark); bar(m.card, [...C(u, -1.4), ground + 3.1], [...C(u, 1.4), ground + 3.1], 0.07, col.dark); }
  for (const v of [-1.4, 1.4]) bar(m.card, [...C(-2.7, v), ground + 3.1], [...C(2.7, v), ground + 3.1], 0.07, col.dark);
  for (const u of [-1.6, 0, 1.6]) { const p = C(u, -0.95); m.ink.line([...p, ground + 3.05], [...p, ground + 2.5]); turned(m.card, p, ground + 2.2, [[0.24, 0], [0.2, 0.12], [0.05, 0.3]], col.lamp, 10); turned(m.card, p, ground + 2.2, [[0.02, 0.02], [0.24, 0]], col.white, 10); }
  const board = wall(C(-1.7, -1.52), C(1.7, -1.52), ground); box(m.card, board, -1.7, 3.2, 1.7, 4.15, -0.06, 0.06, col.green); outline(m.ink, board, oblong(-1.7, 3.2, 1.7, 4.15), 0.065); words(m.card, board, font, "Coffee Shop", 0.46, 0, 3.52, 0.07, col.white);
  // The glass lift.
  const lift = [[-216.9, 500.6], [-214.9, 500], [-214.3, 502], [-216.3, 502.6]] as Pt[], base = height(-215.6, 501.3);
  lift.forEach((a, i) => { const f = wall(a, lift[(i + 1) % 4], base), w = f.w / 2; face(m.card, f, oblong(-w, -0.4, w, 7.2), [], 0, col.glass); outline(m.ink, f, oblong(-w, -0.4, w, 7.2), 0.004); grid(m, f, -w, 0, w, 7.2, 1, 3, 0.006); });
  slab(m, grow(lift, 0.12), base + 7.2, base + 7.4, { top: col.roof, edge: col.steel }); solids.push([lift]);
}

/** The glass porch on Merrion Street. */
function porch(ring: Pt[], height: Height, font: Font, solids: Poly[]) {
  const a: Pt = [-193.3, 389], b: Pt = [-184.15, 388.7], f = wall(a, b, 0), w = f.w / 2, DEEP = 20.6, EDGE = 35.6, PEAK = 38.6, q = (s: number, d: number, z: number) => at(f, s, z, -d);
  flags(m, ring, height, col.floor, 2, 0.05);
  const N = 5;
  for (let k = 0; k <= N; k++) {
    const d = 0.3 + ((DEEP - 0.6) * k) / N;
    for (const e of [-1, 1]) {
      const p = flatPt(f, e * (w - 0.25), -d), z = height(...p);
      bar(m.card, [...p, z - 0.3], [...p, EDGE], 0.11, col.shade); solids.push(post(p, 0.12)); bar(m.card, q(e * w, d, EDGE), q(0, d, PEAK), 0.07, col.shade);
    }
    bar(m.card, q(-w, d, EDGE), q(w, d, EDGE), 0.07, col.shade);
  }
  for (const e of [-1, 1]) {
    bar(m.card, q(e * w, 0, EDGE), q(e * w, DEEP, EDGE), 0.09, col.shade);
    panes.tri(q(e * w, 0, EDGE), q(e * w, DEEP, EDGE), q(0, DEEP, PEAK), col.white); panes.tri(q(e * w, 0, EDGE), q(0, DEEP, PEAK), q(0, 0, PEAK), col.white);
    for (let d = 1; d < DEEP; d += 1.4) m.fine.line(q(e * w, d, EDGE + 0.02), q(0, d, PEAK + 0.02));
  }
  bar(m.card, q(0, 0, PEAK), q(0, DEEP, PEAK), 0.09, col.shade);
  panes.tri(q(-w, 0.05, EDGE), q(w, 0.05, EDGE), q(0, 0.05, PEAK), col.white);
  box(m.card, f, -w, 33.5, w, 34.5, -0.2, 0.05, col.sign); outline(m.ink, f, oblong(-w, 33.5, w, 34.5), 0.055);
  panes.tri(q(-w, 0.05, 34.5), q(w, 0.05, 34.5), q(w, 0.05, EDGE), col.white); panes.tri(q(-w, 0.05, 34.5), q(w, 0.05, EDGE), q(-w, 0.05, EDGE), col.white);
  words(m.card, f, font, "MERRION CENTRE", 0.55, 0, 33.75, 0.06, col.white);
}
