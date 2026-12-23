// Northern Ballet and Phoenix Dance Theatre, Quarry Hill, by Strategic Design Alliance (Leeds City Council and Jacobs), 2010: seven studios in
// a dark box. The plan and the height come from the map and the lidar. James Butterworth (The Culture Vulture, 16 May 2011) describes it:
// long flat panels of dark grey, areas of glass, green boxes that stand out, and overhangs at the front over a tall glass foyer. The places
// of those parts follow the photograph there and one by Jonathan Taylor on northernballet.com.
// Guessed: the windows on the north and the east, and the depth of the foyer.
import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { City, Pt } from "../city/types.ts";
import { box, sheets, take } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, oblong, outline, type P2, sides, wall, words } from "./kit.ts";
import { deck, deep, finish, grid, parts, slab } from "./modern.ts";

const col = { dark: new Color("#77767a"), deep: new Color("#5f6065"), pane: new Color("#9db2b4"), mint: new Color("#a9cdb9"), white: new Color("#e9e6dc"), roof: new Color("#b9b8b2"), steel: new Color("#c3c5c1"), red: new Color("#c4544c"), black: new Color("#55595e") };
const A: Pt = [583.3, -10.8], B: Pt = [580.8, -32.1], C: Pt = [586.6, -51.9], D: Pt = [620.9, -42.4], E: Pt = [622, -15.3];

export function ballet(city: City, height: (x: number, y: number) => number, roman: Font): Landmark {
  take(city, 155080991);
  const m = sheets(), FOOT = 4, G = height(584, -40), TOP = 29.4, glass = { pane: col.pane, frame: col.steel };
  const wallOf = (a: Pt, b: Pt, z0: number, z1: number, cut: (f: ReturnType<typeof wall>) => P2[][]) => {
    const f = wall(a, b, 0), h = f.w / 2; face(m.card, f, oblong(-h, z0, h, z1), cut(f), 0, col.dark);
    m.ink.line(at(f, -h, z0), at(f, -h, z1)); m.ink.line(at(f, h, z0), at(f, h, z1)); m.ink.line(at(f, -h, z1), at(f, h, z1));
    for (let z = Math.max(z0, 5) + 0.8; z < z1; z += 0.8) m.fine.line(at(f, -h, z, 0.004), at(f, h, z, 0.004));
    return f;
  };
  // The long side to the main road: names, a slot of windows, a base of ribbed glass, and one green box high up.
  const s = wallOf(C, D, 10.4, TOP, (f) => [deep(m, f, -7, 17.6, 12, 1.3, glass, 10, 1, 0.3)]), h = s.w / 2;
  face(m.card, s, oblong(-h, FOOT, h, 10.4), [], -0.5, col.pane); face(m.card, s, oblong(-h, 10.35, h, 10.4), [], 0.01, col.deep);
  grid(m, s, -h, G, h, 10.4, 24, 2, -0.49, m.ink);
  m.card.cap([[C, D, at(s, h, 0, -0.5), at(s, -h, 0, -0.5)].map((q) => q.slice(0, 2) as Pt)], 10.4, col.deep, true);
  const pod = oblong(8, 18.6, 14.6, 25), hollow = oblong(8.5, 19.5, 14.1, 24.5);
  face(m.card, s, pod, [hollow], 2.6, col.white); sides(m.card, s, pod, 0, 2.6, col.mint); sides(m.card, s, hollow, 0.6, 2.6, col.mint, true); face(m.card, s, hollow, [], 0.6, col.pane); outline(m.ink, s, pod, 2.605); outline(m.ink, s, hollow, 2.605); grid(m, s, 8.5, 19.5, 14.1, 24.5, 4, 2, 0.606);
  block(m.card, s, oblong(8.5, 20.4, 14.1, 20.5), 2.4, 2.46, col.steel, true);
  words(m.card, s, roman, "northern", 1.7, -h + 4.6, 26.2, 0.05, col.red); words(m.card, s, roman, "ballet", 1.7, -h + 3.6, 24.4, 0.05, col.red); words(m.card, s, roman, "Phoenix Dance Theatre", 0.7, -h + 4.9, 22.6, 0.05, col.white);
  // The short side to the junction: a wide window under an overhang at the top, and a deep notch below it.
  wallOf(B, C, 10.4, TOP, (f) => [deep(m, f, 0.3, 24.4, f.w - 2.4, 3.6, glass, 10, 1, 1.6), deep(m, f, 3.6, 17.4, 11.4, 2.4, { pane: col.black, frame: col.deep }, 1, 1, 2.2), deep(m, f, 2.4, 12.6, 13.6, 1.4, glass, 9, 1, 0.3)]);
  const w = wall(B, C, 0); face(m.card, w, oblong(-w.w / 2, FOOT, w.w / 2, 10.4), [], -0.5, col.pane); grid(m, w, -w.w / 2, G, w.w / 2, 10.4, 12, 2, -0.49, m.ink);
  m.card.cap([[B, C, at(w, w.w / 2, 0, -0.5), at(w, -w.w / 2, 0, -0.5)].map((q) => q.slice(0, 2) as Pt)], 10.4, col.deep, true);
  // The foyer: glass over the whole height between steel posts, with a flat roof that reaches out over it.
  const f = wall(A, B, 0), k = f.w / 2;
  face(m.card, f, oblong(-k, FOOT, k, 27.2), [], -1.6, col.pane); grid(m, f, -k, G, k, 27.2, 9, 7, -1.59, m.ink);
  for (const a of parts(-k, k, 6)) box(m.card, f, a - 0.18, FOOT, a + 0.18, 27.2, -0.6, -0.2, col.steel);
  for (const z of [11, 17, 22.4]) box(m.card, f, -k + 0.02, z, k - 0.02, z + 0.5, -1.55, -0.7, col.white);
  for (const [a, b] of [[at(f, -k, 0, 0), at(f, -k, 0, -1.6)], [at(f, k, 0, -1.6), at(f, k, 0, 0)]]) { const g = wall(a.slice(0, 2) as Pt, b.slice(0, 2) as Pt, 0); face(m.card, g, oblong(-g.w / 2, FOOT, g.w / 2, 27.2), [], 0, col.deep); face(m.card, g, oblong(-g.w / 2, FOOT, g.w / 2, 11), [], -0.02, col.deep, true); }
  slab(m, [at(f, -k - 0.6, 0, 1.8), at(f, k + 0.6, 0, 1.8), at(f, k + 0.6, 0, -1.7), at(f, -k - 0.6, 0, -1.7)].map((q) => q.slice(0, 2) as Pt), 27.2, 27.8, { top: col.roof, edge: col.white });
  const d = parts(-3, 3, 3); for (const a of d) { box(m.card, f, a - 0.95, G - 0.4, a + 0.95, G + 2.7, -1.6, -1.45, col.black); m.ink.line(at(f, a, G, -1.44), at(f, a, G + 2.7, -1.44)); }
  // Behind, and to the east.
  wallOf(D, E, FOOT, TOP, (g) => [deep(m, g, -4, 23.6, 14, 3.4, glass, 8, 1, 0.4), deep(m, g, 5, 13, 9, 1.4, glass, 6, 1, 0.3), deep(m, g, -3, 17.6, 9, 1.4, glass, 6, 1, 0.3)]);
  wallOf(E, A, FOOT, TOP, (g) => [deep(m, g, 6, 23.6, 18, 3.4, glass, 10, 1, 0.4), deep(m, g, -8, 13, 12, 1.4, glass, 8, 1, 0.3), deep(m, g, 8, 17.6, 12, 1.4, glass, 8, 1, 0.3), deep(m, g, -12, G + 0.3, 5, 3.4, { pane: col.black, frame: col.steel }, 4, 2, 0.2)]);
  const main: Pt[] = [at(f, -k, 0, -1.65).slice(0, 2) as Pt, at(f, k, 0, -1.65).slice(0, 2) as Pt, C, D, E];
  const g = wall(main[0], main[1], 0); face(m.card, g, oblong(-g.w / 2, 27.7, g.w / 2, TOP), [], 0, col.dark);
  deck(m, main, TOP, { roof: col.roof, edge: col.deep });
  return finish(m, [{ at: [600, -35], reach: 85 }], { solids: [[main]] });
}
