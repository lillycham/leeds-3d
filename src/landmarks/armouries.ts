// The Royal Armouries, 1996, by Derek Walker, beside Leeds Dock: grey blocks with pale bands, and the Hall of Steel in a tower of glass with eight sides.
// Beside it stand the two white masts of the Knight's Way footbridge.
// The outline comes from the map and the heights from the lidar. The look follows photographs of 2018 (The Happy Pontist, Yorkshire Bridges 23 and 24).
// Guessed: where the windows are, what is on the roof, and the feet of the stays.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { at, beam, block, drum, face, grow, oblong, outline, skin, wall } from "./kit.ts";

const col = { grey: new Color("#8f939a"), deep: new Color("#7d8189"), band: new Color("#c9cac6"), glass: new Color("#a9bdb8"), pane: new Color("#6f7a7e"), steel: new Color("#d3d4cf"), roof: new Color("#b9bab6"), white: new Color("#eceadf") };
/** The eight corners of the tower on the map, anticlockwise. */
const TOWER: Pt[] = [[570.47, -582.42], [573.4, -577.46], [572.41, -571.98], [567.15, -567.88], [560.91, -569.03], [558.05, -575.27], [559.42, -580.99], [564.78, -583.79]];
/** The long hall down the middle stands higher than the galleries. */
const HALL: Pt[] = [[561.5, -595.5], [571.6, -645], [586.5, -641.2], [578.5, -591.5]];

export function armouries(city: City, height: Height): Landmark {
  const b = city.buildings.find((x) => x.name === "Royal Armouries")!, m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  city.buildings = city.buildings.filter((x) => x !== b);
  // The outline without the tower.
  const all = b.polys[0][0], body = all.filter((p) => !TOWER.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05)), base = height(566, -600), H = 21.6;
  body.forEach((p, i) => {
    const f = wall(p, body[(i + 1) % body.length], base), s = f.w / 2;
    face(m.card, f, oblong(-s, -3, s, H), [], 0, col.grey);
    for (const z of [3.6, 7.2, 10.8, 14.4, 18]) { face(m.card, f, oblong(-s, z, s, z + 0.32), [], 0.012, col.band); m.fine.line(at(f, -s, z, 0.02), at(f, s, z, 0.02)); m.fine.line(at(f, -s, z + 0.32, 0.02), at(f, s, z + 0.32, 0.02)); }
    m.ink.line(at(f, -s, -1, 0.01), at(f, -s, H, 0.01));
    // Tall slots of glass on the longer walls.
    const n = Math.floor(f.w / 13);
    for (let k = 0; k < n; k++) {
      const c = ((k + 0.5) / n - 0.5) * f.w, r = oblong(c - 1.7, 4.6, c + 1.7, 17.4);
      face(m.card, f, r, [], 0.03, col.pane); outline(m.ink, f, r, 0.035);
      for (let z = 6.2; z < 17; z += 1.6) m.ink.line(at(f, c - 1.7, z, 0.035), at(f, c + 1.7, z, 0.035));
      m.ink.line(at(f, c, 4.6, 0.035), at(f, c, 17.4, 0.035));
    }
    if (f.w > 6) for (let k = 1; k < f.w / 1.6; k++) for (const z of [0, 3.92, 7.52, 11.12, 14.72, 18.32]) { const x = -s + k * 1.6; if (x < s - 0.3 && !Array.from({ length: n }, (_, q) => ((q + 0.5) / n - 0.5) * f.w).some((c) => Math.abs(x - c) < 1.9)) m.fine.line(at(f, x, z, 0.006), at(f, x, Math.min(H, z + 3.28), 0.006)); }
  });
  const rim = (d: number, z: number) => ({ pts: grow(body, d), z: base + z });
  skin(m.card, [rim(0, H - 0.1), rim(0.25, H), rim(0.25, H + 0.5), rim(-0.35, H + 0.5), rim(-0.35, H)], col.band, m.ink, [1, 2]);
  m.card.cap([body], base + H + 0.02, col.roof);
  HALL.forEach((p, i) => { const f = wall(p, HALL[(i + 1) % 4], base), s = f.w / 2; face(m.card, f, oblong(-s, H - 0.5, s, 25.2), [], 0, col.deep); block(m.card, f, oblong(-s, 24.9, s, 25.3), 0, 0.2, col.band); outline(m.ink, f, oblong(-s, H, s, 25.3), 0.205); for (let x = -s + 1.5; x < s; x += 1.5) m.fine.line(at(f, x, H, 0.01), at(f, x, 24.9, 0.01)); });
  m.card.cap([HALL], base + 25.3, col.roof);

  // The Hall of Steel: a cage of glass on a grey foot, a pale collar, and a lantern.
  const tower = (d: number, z: number) => ({ pts: grow(TOWER, d), z: base + z }), c: Pt = [565.8, -576.1];
  TOWER.forEach((p, i) => {
    const f = wall(p, TOWER[(i + 1) % 8], base), s = f.w / 2;
    face(m.card, f, oblong(-s, -3, s, 2.6), [], 0, col.grey); face(m.card, f, oblong(-s, 2.6, s, 27.6), [], 0, col.glass);
    for (let z = 2.6; z < 27.7; z += 2.5) m.ink.line(at(f, -s, z, 0.01), at(f, s, z, 0.01));
    for (const x of [-s / 3, s / 3]) m.fine.line(at(f, x, 2.6, 0.01), at(f, x, 27.6, 0.01));
    block(m.card, f, oblong(-s, 2.6, -s + 0.22, 27.6), 0, 0.12, col.steel); block(m.card, f, oblong(s - 0.22, 2.6, s, 27.6), 0, 0.12, col.steel);
    for (const z of [9.9, 18.6]) block(m.card, f, oblong(-s, z, s, z + 0.3), 0, 0.1, col.steel);
  });
  skin(m.card, [tower(0, 27.4), tower(0.7, 27.7), tower(0.7, 28.8), tower(0.1, 29)], col.band, m.ink, [1, 2]);
  m.card.cap([TOWER], base + 28.95, col.roof);
  drum(m.card, c, base + 28.9, base + 35.4, 4.4, 4.4, col.deep, 8); drum(m.card, c, base + 35.4, base + 36.4, 5, 5, col.band, 8);
  for (let i = 0; i < 8; i++) { const q = (r: number, z: number, k = i) => { const a = (k / 8) * 2 * Math.PI; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), base + z]; }; m.ink.line(q(4.42, 28.9), q(4.42, 35.4)); m.ink.line(q(5.01, 35.4), q(5.01, 35.4, i + 1)); m.ink.line(q(5.01, 36.4), q(5.01, 36.4, i + 1)); m.ink.line(q(4.42, 31.5), q(4.42, 31.5, i + 1)); }

  // The footbridge: the masts lean apart over the deck, tied to each other and to it.
  const D: Pt = [0.8455, 0.534], N: Pt = [-0.534, 0.8455], foot: Pt = [550.3, -513.6], z0 = height(...foot), on = (s: number, o: number, z: number) => [foot[0] + D[0] * s + N[0] * o, foot[1] + D[1] * s + N[1] * o, z];
  for (const sg of [-1, 1]) {
    const tip = on(sg * 12.5, -2, z0 + 16);
    beam(m.card, on(sg * 0.4, 0, z0 - 0.5), tip, 0.34, col.white);
    for (const s of [18, 27]) for (const o of [-1.6, -4.6]) beam(m.card, tip, on(sg * s, o, 2.6), 0.035, col.steel);
  }
  beam(m.card, on(-12.5, -2, z0 + 16), on(12.5, -2, z0 + 16), 0.035, col.steel);
  drum(m.card, foot, z0 - 0.6, z0 + 0.5, 1.1, 0.9, col.band, 8);

  const card = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), spot = new Vector3(580, 10, 600);
  card.castShadow = card.receiveShadow = true;
  return {
    group: new Group().add(card, new LineSegments(m.ink.edges(), ink), detail), solids: [[body], [TOWER]], floors: [],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(spot) * Math.tan((camera.fov * Math.PI) / 360) < 110; },
  };
}
