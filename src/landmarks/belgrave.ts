// Belgrave Music Hall and Canteen, Cross Belgrave Street. The date stones say 1934; it was a children's palace and nursery, then a snooker club, and a music hall since 2013.
// Photographs give the front: red brick with stone bands and round-headed windows, deep eaves on brackets, and a street floor of white tiles under a flat canopy with a red sign.
// The plan comes from the map, the height from the lidar. Guessed: the windows on the long side and the back, and the exact height of each floor.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { box, courses, hood, line, sash, sheets, spot } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { block, face, oblong, outline, type P2, run, sides, wall, words } from "./kit.ts";

const col = { brick: new Color("#c08a75"), dark: new Color("#a87765"), stone: new Color("#d9cba9"), tile: new Color("#f3f0e6"), pane: new Color("#7f8d8f"), sash: new Color("#efe9da"), canopy: new Color("#8f9494"), under: new Color("#c9c6bc"), black: new Color("#4d4b4a"), red: new Color("#d0503f"), yellow: new Color("#dfc45c"), roof: new Color("#d8d0bd") };
const panes = { trim: col.stone, pane: col.pane, sash: col.sash };

export function belgrave(b: Building, height: Height, roman: Font): Landmark {
  const m = sheets(), ring: Pt[] = b.polys[0][0], east = ring.reduce((k, p, i) => (p[1] < ring[k][1] ? i : k), 0), foot = Math.min(...ring.map((p) => height(...p))), base = foot + 0.9, low = foot - 1, TOP = 10;
  ring.forEach((a, i) => {
    const f = wall(a, ring[(i + 1) % ring.length], base), w = f.w / 2, street = i === east, n = Math.max(1, Math.round(f.w / 3.3)), z0 = low - base;
    const s = Array.from({ length: n }, (_, k) => -w + ((k + 0.5) * f.w) / n), g = height(...spot(f, 0, 0.5)) - base;
    // Round heads on the first floor, square ones over them.
    const holes = s.flatMap((x) => [...(street || g > 0.6 ? [] : [sash(m, f, x, 0.62, g + 1.5, 3.3, panes, true, 1, 2)]), sash(m, f, x, 0.6, 4.7, 7, panes, true, 2, 2), sash(m, f, x, 0.55, 7.9, 9.2, panes, false, 2, 2)]);
    const door = oblong(-0.2, g - 0.6, 1.3, g + 2.5), shop: P2[][] = street ? [oblong(-w + 1, g + 0.7, -0.9, g + 2.5), oblong(1.9, g + 0.7, w - 0.8, g + 2.5)] : [], cut = street ? [...holes, door, ...shop] : holes;
    face(m.card, f, oblong(-w, z0, w, TOP), cut, 0, col.brick); courses(m.fine, f, -w, w, g + (street ? 4 : 0.4), TOP - 0.6, 0.42, holes);
    for (const x of s) hood(m, f, x, 0.62, 6.4, 0.24, 0.07, col.stone, 0.12, 6);
    for (const [y, t, o] of [[4.1, 0.28, 0.2], [7.35, 0.2, 0.12]]) { block(m.card, f, oblong(-w, y, w, y + t), 0, o, col.stone); line(m.ink, f, -w, y, w, y, o + 0.005); line(m.ink, f, -w, y + t, w, y + t, o + 0.005); }
    for (let k = 0; k <= n; k++) { const x = Math.max(-w + 0.24, Math.min(w - 0.24, -w + (k * f.w) / n)); block(m.card, f, oblong(x - 0.24, 4.38, x + 0.24, 9.3), 0, 0.1, col.brick); for (const e of [-0.24, 0.24]) line(m.ink, f, x + e, 4.38, x + e, 9.3, 0.105); }
    run(m.card, f, -w, w, [[0, TOP - 0.5], [0.7, TOP - 0.25], [0.7, TOP], [0, TOP + 0.05]], col.black, m.ink); for (let x = -w + 0.4; x < w; x += 0.8) box(m.card, f, x - 0.07, TOP - 0.62, x + 0.07, TOP - 0.3, 0, 0.55, col.dark);
    line(m.ink, f, -w, z0, -w, TOP, 0.004);
    if (!street) return;
    // The white tiles stand in front of the brick, with their joints drawn.
    const o = 0.2, t = { ...f, o: spot(f, 0, o) }, open = [door, ...shop], z1 = g + 3.55; face(m.card, t, oblong(-w, z0, w, z1), open, 0, col.tile);
    for (const e of [-w, w]) { const c = e < 0 ? wall(spot(f, e, 0), spot(f, e, o), base) : wall(spot(f, e, o), spot(f, e, 0), base); face(m.card, c, oblong(-o / 2, z0, o / 2, z1), [], 0, col.tile); }
    courses(m.fine, t, -w, w, g, z1, 0.3, open, 0.3);
    for (const h of open) { const way = h === door; sides(m.card, t, h, -0.55, 0, way ? col.yellow : col.black, true); face(m.card, t, h, [], -0.55, way ? col.black : col.pane); outline(m.ink, t, h, 0.006); if (!way) { const c = (h[0][0] + h[1][0]) / 2; box(m.card, t, c - 0.05, h[0][1], c + 0.05, h[2][1], -0.55, -0.4, col.black); } }
    words(m.card, t, roman, "BELGRAVE MUSIC HALL & CANTEEN", 0.42, 0, g + 2.8, 0.03, col.red, 0.8);
    box(m.card, t, -w, z1, w, z1 + 0.32, 0, 2.1, col.canopy); outline(m.ink, t, oblong(-w, z1, w, z1 + 0.32), 2.105); m.card.cap([[spot(t, -w, 0), spot(t, -w, 2.08), spot(t, w, 2.08), spot(t, w, 0)].reverse()], base + z1 - 0.004, col.under, true);
  });
  m.card.cap([ring], base + TOP - 0.1, col.roof);
  const body = new Mesh(m.card.mesh(), paper), detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-4, base + 5, -381);
  body.castShadow = body.receiveShadow = true;
  return { group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: [[ring]], floors: [], update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 40; } };
}
