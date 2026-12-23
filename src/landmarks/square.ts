// Millennium Square and Mandela Gardens, laid out by John Thorp, 2000. The outlines come from the map: York stone with granite strips,
// four owls on obelisks of Portland stone (two before the Civic Hall, two by its door on Portland Crescent), the water in the gardens
// with bars that stand for those of Mandela's cell, and Kenneth Armitage's "Both Arms", 16 ft high, as a plain shape.
// Richard Wilson's cover for the stage tower is a plain egg here. The small covers in the gardens have only their mapped outlines and heights.
// Guessed: the sizes of the obelisks, the place of the titanium marker, and the form of the beds.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import type { City, Poly, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { flags, owl, post, sheets, take } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { beam, grow, skin, turned } from "./kit.ts";

const col = {
  york: new Color("#ebdfc4"), granite: new Color("#c9c4b8"), stone: new Color("#e9e2cf"), gold: new Color("#d8b050"), dark: new Color("#4a4036"), titanium: new Color("#8e9294"), bronze: new Color("#6d6a5c"), water: new Color("#a9c0c0"),
  bed: new Color("#d3d8b0"), steel: new Color("#b4b8b8"), red: new Color("#c4655c"), yellow: new Color("#e2c15e"), purple: new Color("#8d79a8"),
};
const SQUARE: Pt[] = [[-456.8, 486.5], [-510.6, 494.2], [-510.8, 483.1], [-511.6, 442.6], [-512, 422], [-486, 418.5], [-478.9, 417.5], [-478.8, 431.4], [-458, 430.7], [-458, 425.8], [-445.6, 426.2], [-445.6, 422.6], [-435.4, 423.2], [-436, 433.9], [-417.2, 435.2], [-417.8, 451], [-418.2, 465.7]];
const GARDEN: Pt[] = [[-512, 389], [-508.6, 383], [-472.2, 378.2], [-472.4, 381.4], [-476, 381.4], [-475.7, 405.6], [-478.4, 405.7], [-481.3, 405.9], [-481.7, 409.6], [-482.6, 412.4], [-482.8, 418], [-512, 421.8]];

export function square(city: City, height: Height): Landmark {
  const m = sheets(), solids: Poly[] = [], q = Math.SQRT2;
  // The big lawn of the gardens on the map gives way to paths and beds.
  city.greens = city.greens.filter((g) => !g[0].some(([x, y]) => x < -471 && x > -513 && y > 377 && y < 423 && Math.abs(x + 512) < 1.5));
  for (const r of [SQUARE, GARDEN]) flags(m, area(r) > 0 ? r : [...r].reverse(), height, col.york);
  // Granite strips mark the square off in a grid.
  const strip = (a: Pt, b: Pt) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2), x = ((b[1] - a[1]) / l) * 0.3, y = (-(b[0] - a[0]) / l) * 0.3; for (let i = 0; i < n; i++) { const [c, d] = [i, i + 1].map((k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]), r: Pt[] = [[c[0] - x, c[1] - y], [c[0] + x, c[1] + y], [d[0] + x, d[1] + y], [d[0] - x, d[1] - y]]; m.card.cap([r], ([u, v]) => height(u, v) + 0.125, col.granite); } };
  for (const x of [-500, -488, -476, -464, -452, -440]) strip([x, x > -478 && x < -457 ? 432 : x > -457 ? 436 : 420], [x, x < -457 ? 487 + (-457 - x) * 0.13 : 486 - (x + 457) * 0.54]);
  for (const y of [436, 448, 460, 472]) strip([-511, y], [y < 451 ? -418.5 : -457 + (486 - y) * 1.75, y]);

  const obelisk = (c: Pt, turn: number, h: number, bird: number) => {
    const z = height(...c), a = turn + Math.PI / 4;
    turned(m.card, c, z, [[1.3 * q, -0.5], [1.3 * q, 0.45], [1.25 * q, 0.5]], col.granite, 4, m.ink, [1, 2], true, a);
    turned(m.card, c, z, [[0.8 * q, 0.5], [0.72 * q, 0.75], [0.52 * q, 1.05], [0.62 * q, 1.2], [0.62 * q, 1.45], [0.44 * q, 1.6], [0.3 * q, h], [0.36 * q, h + 0.04], [0.36 * q, h + 0.14]], col.stone, 4, m.ink, [0, 1, 2, 3, 4, 5, 6, 8], true, a);
    owl(m, c, turn, z + h + 0.14, bird, col); solids.push(post(c, 1.3));
  };
  obelisk([-505.6, 485.7], -Math.PI / 2 - 0.14, 4.4, 2); obelisk([-474.5, 479], -Math.PI / 2 - 0.14, 4.4, 2);
  obelisk([-447.2, 528.1], -0.49, 3, 1.2); obelisk([-443.1, 534.4], -0.49, 3, 1.2);
  { const c: Pt = [-471.5, 487.5], z = height(...c); turned(m.card, c, z, [[0.5 * q, -0.4], [0.5 * q, 0.2], [0.34 * q, 0.22], [0.05 * q, 3]], col.titanium, 4, m.ink, [1, 2], true, 0.65); solids.push(post(c, 0.5)); }

  // Covers over what lies under the square, and the stage tower.
  const covers = [908084167, 908084168, 908084170], small = city.buildings.filter((b) => covers.includes(b.id)), stage: Pt = [-418.8, 470];
  take(city, ...covers, 908084183);
  for (const b of small) for (const [r] of b.polys) { const z = Math.min(...r.map((c) => height(...c))), top = z + b.h; skin(m.card, [{ pts: r, z: z - 1 }, { pts: r, z: top - 0.3 }, { pts: grow(r, 0.15), z: top - 0.25 }, { pts: grow(r, 0.15), z: top }], col.stone, m.ink, [1, 2, 3]); m.card.cap([grow(r, 0.15)], top, col.granite); solids.push([r]); }
  { const z = height(...stage); turned(m.card, stage, z, [[1.7, -1], [1.9, 1], [2.5, 4.5], [2.6, 7], [2.2, 10], [1.4, 12.2], [0.4, 13.2]], col.titanium, 12, m.fine, [1, 2, 3, 4, 5], true); solids.push(post(stage, 1.5)); }

  // Two arms held out. Only the gesture is here.
  { const c: Pt = [-496.5, 413.7], z = height(...c); turned(m.card, c, z, [[1.3, -0.5], [1.3, 0.35]], col.stone, 10, m.ink, [1]); solids.push(post(c, 1.2));
    for (const e of [-1, 1]) { const at = (k: number, up: number, d: number) => [c[0] + e * k, c[1] - d, z + up]; beam(m.card, at(0.35, 0.3, 0), at(0.75, 2.6, 0), 0.34, col.bronze); beam(m.card, at(0.75, 2.5, 0), at(1.5, 4.3, 0.5), 0.28, col.bronze); for (const [k, up] of [[1.3, 4.9], [1.55, 5], [1.8, 4.9], [2.05, 4.6]]) beam(m.card, at(1.5, 4.2, 0.5), at(k, up, 0.7), 0.1, col.bronze); } }
  // A pool with upright bars, and two flower beds.
  const basin = (x0: number, y0: number, x1: number, y1: number, h: number, fill: Color) => { const r: Pt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = Math.max(...r.map((c) => height(...c))) + h; skin(m.card, [{ pts: r, z: z - 1.4 }, { pts: r, z }, { pts: grow(r, -0.35), z }, { pts: grow(r, -0.35), z: z - 0.12 }], col.stone, m.ink, [1, 2]); m.card.cap([grow(r, -0.35)], z - 0.12, fill); solids.push([r]); return z; };
  const w = basin(-492.5, 403, -485.5, 406, 0.4, col.water);
  for (let k = 0; k < 9; k++) beam(m.card, [-491.4 + k * 0.6, 404.5, w - 0.2], [-491.4 + k * 0.6, 404.5, w + 2.3], 0.045, col.steel);
  for (const [x0, y0, x1, y1] of [[-507, 391, -497.5, 398], [-491, 389, -480, 396]]) {
    const z = basin(x0, y0, x1, y1, 0.35, col.bed);
    for (let x = x0 + 0.8, i = 0; x < x1 - 0.5; x += 0.85, i++) for (let y = y0 + 0.8, j = 0; y < y1 - 0.5; y += 0.95, j++) turned(m.card, [x + ((i * 7 + j * 3) % 5) * 0.06, y + ((i * 3 + j * 5) % 5) * 0.06], z - 0.13, [[0.2, 0], [0.02, 0.26]], [col.red, col.yellow, col.purple, col.stone][(i + j * 2) % 4], 4);
  }

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), middle = new Vector3(-480, 22, -440);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), floors: [], solids,
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 80; },
  };
}

/** More than nothing for a ring that runs anticlockwise. */
const area = (r: Pt[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
