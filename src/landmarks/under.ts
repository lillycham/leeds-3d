// Where the streets and the river run under Leeds station. The baker needs these to cut the station's plan; the models build the vaults on them.
// The lines come from the map. Guessed: the widths, which the map does not give.
import type { Poly, Pt } from "../city/types.ts";

/** A way under the station: its middle line and half its width. */
export type Tunnel = { name: string; line: Pt[]; half: number };

/** Dark Neville Street, which everyone calls the Dark Arches, from Neville Street west towards Granary Wharf. */
export const DARK: Tunnel = { name: "The Dark Arches", line: [[-361, -353.7], [-416.5, -361.3], [-458.5, -369.6], [-508.5, -380.1]], half: 4.6 };
/** The ways out of it to the south. */
export const LITTLE: Tunnel = { name: "Little Neville Street", line: [[-416.5, -361.3], [-419.4, -390]], half: 2.9 };
export const WHARF: Tunnel = { name: "Granary Wharf", line: [[-503.8, -379.1], [-496.2, -410.5]], half: 3.1 };

/** Neville Street and Swinegate go right through, on the ground. Each side is given as a line, from north to south. */
type Street = { name: string; west: Pt[]; east: Pt[] };
export const NEVILLE: Street = { name: "Neville Street", west: [[-352.2, -258.2], [-353.8, -276], [-355.7, -298], [-359.4, -340], [-362.6, -373.5]], east: [[-337.6, -260], [-339.3, -276], [-341.3, -298], [-345, -340], [-348, -369.5]] };
export const SWINEGATE: Street = { name: "Swinegate", west: [[-265.6, -276.2], [-228.4, -323.5]], east: [[-252, -272], [-212.4, -309.4], [-211.4, -318]] };

/** The river, from where it goes in by the car park to where it comes out at the south face. Four vaults, side by side. */
export const RIVER = { along: [0.5505, -0.8348] as Pt, south: [[-483.9, -406.2], [-452.4, -397.9]] as [Pt, Pt], vaults: 4 };

/** The points of a line moved d to the right, with mitred corners. */
export const beside = (l: Pt[], d: number): Pt[] => l.map((p, i) => {
  const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]], way = (q: Pt, r: Pt): Pt => { const w = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / w, -(r[0] - q[0]) / w]; };
  const n = i ? way(a, p) : way(p, b), o = i < l.length - 1 ? way(p, b) : n, k = 1 + n[0] * o[0] + n[1] * o[1];
  return [p[0] + ((n[0] + o[0]) / k) * d, p[1] + ((n[1] + o[1]) / k) * d];
});
export const outlineOf = (t: Tunnel): Poly => [[...beside(t.line, t.half), ...beside(t.line, -t.half).reverse()]];
export const streetOf = (s: Street): Poly => [[...s.west, ...[...s.east].reverse()]];
