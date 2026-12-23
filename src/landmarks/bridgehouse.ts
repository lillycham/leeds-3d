// Leeds Bridge House, the "flat iron" at the south end of Leeds Bridge, about 1875-81: shops and offices of moulded red brick on a three-cornered island.
// Its list entry gives five storeys, a door at each corner between Corinthian pilasters, 4 and 6 tall windows on the first floor of the two long sides
// with 8 and 9 on the floors above, bands of moulded brick, a deep cornice, round-headed arcading at the top and a pierced parapet.
// The rest follows a photograph in South Leeds Life. The outline comes from the map and the height from the lidar.
// Guessed: which side has which number of windows, the height of each floor, and the back.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, face, type Frame, grow, oblong, outline, type P2, skin, wall, words } from "./kit.ts";

type Wall = Frame & { w: number };
const col = { brick: new Color("#b27a67"), dark: new Color("#9c6757"), stone: new Color("#cdbb97"), pane: new Color("#8f9b99"), sash: new Color("#f2ecdd"), shop: new Color("#6f6a62"), lead: new Color("#bcbcb2"), black: new Color("#4a4036") };
/** Floors: the shop, then the sill and the head of the windows on each floor above it. */
const SHOP = 4.1, FLOORS = [[4.9, 8], [9.2, 11.4], [12.6, 14.8], [16, 17.4]], TABLE = 17.9, TOP = 18.9, H = 20.1;

/** The round nose at the north, west to east, as a curve through its corners on the map. */
const NOSE: Pt[] = Array.from({ length: 8 }, (_, i): Pt => { const t = 1 - i / 7, u = 1 - t, p = [[5, -479.1], [5.1, -473.7], [9, -474.1], [11.5, -478.3]], k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; return [0, 1].map((e) => p.reduce((s, q, j) => s + q[e] * k[j], 0)) as Pt; });
const RING: Pt[] = [[5.09, -495.9], [22.03, -494.14], ...NOSE];

export function bridgeHouse(city: City, height: Height, roman: Font): Landmark {
  city.buildings = city.buildings.filter((b) => b.name !== "Bridge House");
  const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, base = height(8, -486), walls = RING.map((p, i): Wall => wall(p, RING[(i + 1) % RING.length], base)), n = walls.length;
  const light = (f: Frame, s: number, half: number, z0: number, z1: number, blind = false) => {
    const r = arch(s, half, z0, z1 - half * 0.75, 6), o = arch(s, half + 0.16, z0, z1 - half * 0.75, 6);
    face(m.card, f, o, [], 0.02, col.dark);
    face(m.card, f, r, [], 0.035, blind ? col.brick : col.pane);
    outline(m.ink, f, r, 0.04);
    if (blind) return;
    m.fine.line(at(f, s - half, (z0 + z1) / 2, 0.045), at(f, s + half, (z0 + z1) / 2, 0.045));
    block(m.card, f, oblong(s - half - 0.1, z0 - 0.14, s + half + 0.1, z0), 0, 0.12, col.stone);
  };
  walls.forEach((f, i) => {
    const s = f.w / 2, side = i === 1 || i === n - 1, back = i === 0;
    face(m.card, f, oblong(-s, -1.5, s, H - 1), [], 0, col.brick);
    if (side) {
      const few = i === 1 ? 6 : 4, many = i === 1 ? 9 : 8;
      FLOORS.forEach(([z0, z1], k) => {
        const c = k ? many : few, step = (f.w - 1) / c;
        for (let q = 0; q < c; q++) light(f, -s + 0.5 + (q + 0.5) * step, Math.min(k ? 0.42 : 0.55, step * 0.3), z0, z1);
        // A moulding that rises over each head.
        const line = Array.from({ length: c * 4 + 1 }, (_, q): P2 => [-s + 0.5 + (q * step) / 4, z1 + 0.18 + (q % 4 === 2 ? 0.3 : q % 2 ? 0.16 : -0.08)]);
        if (k < 3) for (let q = 1; q < line.length; q++) block(m.card, f, [line[q - 1], line[q], [line[q][0], line[q][1] + 0.12], [line[q - 1][0], line[q - 1][1] + 0.12]], 0, 0.1, col.dark);
      });
      // Shop windows between stone pilasters.
      const c = Math.round(f.w / 2.1), step = f.w / c;
      for (let q = 0; q <= c; q++) { const x = Math.max(-s + 0.2, Math.min(s - 0.2, -s + q * step)); block(m.card, f, oblong(x - 0.18, -0.8, x + 0.18, SHOP - 0.75), 0, 0.16, col.stone); block(m.card, f, oblong(x - 0.26, SHOP - 1.1, x + 0.26, SHOP - 0.7), 0, 0.24, col.stone); }
      for (let q = 0; q < c; q++) { const a = -s + q * step + 0.3, b = a + step - 0.6; face(m.card, f, oblong(a, 0.5, b, SHOP - 0.9), [], 0.03, col.pane); outline(m.ink, f, oblong(a, 0.5, b, SHOP - 0.9), 0.035); m.fine.line(at(f, a, SHOP - 1.6, 0.036), at(f, b, SHOP - 1.6, 0.036)); }
    } else if (back) {
      for (const [z0, z1] of FLOORS) for (const x of [-5, -1.1, 1.1, 5]) light(f, x, 0.42, z0, z1);
      face(m.card, f, oblong(1.6, 0, 3, 2.7), [], 0.05, col.stone); face(m.card, f, oblong(1.8, 0, 2.8, 2.5), [], 0.06, col.black);
    }
  });
  // The nose: one window on each floor over the door, with blind ones beside it at the top.
  const mid = walls[2 + 3], z = SHOP - 0.6, wide = { ...mid, w: mid.w };
  FLOORS.forEach(([z0, z1], k) => light(wide, 0, Math.min(k ? 0.45 : 0.55, mid.w * 0.42), z0, z1));
  for (const i of [3, 7]) for (const [z0, z1] of FLOORS.slice(1)) light(walls[i], 0, walls[i].w * 0.28, z0, z1, true);
  face(m.card, mid, oblong(-0.5, 0, 0.5, 2.6), [], 0.03, col.black); outline(m.ink, mid, oblong(-0.5, 0, 0.5, 2.6), 0.035);
  for (const f of [walls[4], walls[6]]) { block(m.card, f, oblong(-0.22, -0.8, 0.22, z - 0.15), 0, 0.16, col.stone); block(m.card, f, oblong(-0.3, z - 0.5, 0.3, z - 0.1), 0, 0.24, col.stone); }
  const sign = wall(at(mid, -1.15, 0, 0.42).slice(0, 2) as Pt, at(mid, 1.15, 0, 0.42).slice(0, 2) as Pt, base);
  block(m.card, sign, oblong(-1.15, SHOP + 0.02, 1.15, SHOP + 0.36), -0.35, 0, col.sash, true);
  words(m.card, sign, roman, "LEEDS BRIDGE HOUSE", 0.17, 0, SHOP + 0.11, 0.01, col.black, 1.3);

  const band = (rings: [d: number, z: number][], inked: number[], c = col.dark) => skin(m.card, rings.map(([d, up]) => ({ pts: grow(RING, d), z: base + up })), c, m.ink, inked);
  band([[0, SHOP - 0.7], [0.2, SHOP - 0.6], [0.2, SHOP - 0.15], [0.4, SHOP], [0, SHOP + 0.12]], [1, 3], col.stone);
  for (const up of [8.75, 12.1, 15.4]) band([[0, up], [0.16, up + 0.08], [0.16, up + 0.24], [0, up + 0.32]], [1, 2]);
  // Brackets under the cornice, then uprights under a rail.
  band([[0, TOP - 0.3], [0.5, TOP - 0.15], [0.5, TOP + 0.12], [-0.3, TOP + 0.2]], [1, 2]);
  band([[0.18, H - 0.24], [0.3, H - 0.18], [0.3, H], [-0.12, H], [-0.12, H - 0.24], [0.18, H - 0.24]], [1, 2, 3], col.brick);
  for (const f of walls) {
    const k = Math.max(1, Math.round(f.w / 0.55)), step = f.w / k;
    for (let q = 0; q < k; q++) {
      const s = -f.w / 2 + (q + 0.5) * step;
      block(m.card, f, [[s - 0.11, TABLE], [s + 0.11, TABLE], [s + 0.11, TOP - 0.28], [s - 0.11, TOP - 0.28]], 0, 0.28, col.brick);
      block(m.card, f, oblong(s - 0.12, TOP + 0.1, s + 0.12, H - 0.2), -0.06, 0.14, col.brick, true);
    }
  }
  m.card.cap([grow(RING, 0.05)], base + TOP + 0.05, col.lead);
  // The chimney at the back.
  const stack = wall([12.2, -494.4], [14.4, -494.2], base);
  block(m.card, stack, oblong(-1.1, TOP, 1.1, H + 2.6), -0.9, 0, col.brick, true); block(m.card, stack, oblong(-1.25, H + 2.6, 1.25, H + 2.95), -1.05, 0.15, col.dark, true);
  outline(m.ink, stack, oblong(-1.1, TOP, 1.1, H + 2.6), 0.005);

  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), spot = new Vector3(10, base + 9, 487);
  body.castShadow = body.receiveShadow = true;
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [[RING]], floors: [],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(spot) * Math.tan((camera.fov * Math.PI) / 360) < 60; },
  };
}
