// Where the railway runs. The baker takes this strip out of the buildings; the model stands on it.
import type { Poly, Pt } from "../city/types.ts";
import { Path } from "./kit.ts";

/** The northern track, from the map, west to east. */
const LINE = new Path([[-250, -284.5], [-171.2, -282.3], [-130.6, -280.3], [-108.7, -277.2], [-63.3, -269.9], [-36.8, -264.9], [-17.2, -260.4], [17.5, -250.8], [36.8, -245.1], [64.3, -236.2], [113.3, -215.6], [162.1, -197.2], [192.8, -187.3], [224.8, -179.7], [325.9, -161.9],
  [382.4, -151.7], [417.2, -143.1], [448.8, -133.3], [511.3, -115.6], [618.4, -84.6], [653.1, -76.6], [684.4, -71], [715.2, -66.6], [740.7, -65.7], [775.6, -66.6], [843.3, -73.4]]);
/** Lengths are measured from a point near Call Lane, so they are negative towards the station. */
const ZERO = 234.66;

/** The point at length s, moved d to the right (south) of that track. */
export const at = (s: number, d = 0): Pt => LINE.at(s + ZERO, d);
export const bends = (s0: number, s1: number) => LINE.bends(s0 + ZERO, s1 + ZERO).map((s) => s - ZERO);
/** The stretch that the model covers: from where the station starts to the edge of the board. */
export const FROM = -196, TO = 855;

const between = (table: [s: number, v: number][]) => (s: number) => {
  const i = table.findIndex(([t]) => t >= s);
  if (i <= 0) return (i ? table.at(-1)! : table[0])[1];
  const [[a, u], [b, v]] = [table[i - 1], table[i]];
  return u + ((v - u) * (s - a)) / (b - a);
};
/** The sides of the viaduct, measured to the right of the track, and the height of its deck. All from the lidar. */
export const north = between([[-196, -9], [-163, -11], [-123, -10], [-103, -7], [-83, -3.5], [-70, -2]]);
export const south = between([[-196, 29], [-163, 22.5], [-143, 19], [-123, 16], [-103, 14], [-62, 12.5], [-23, 11], [-8, 8], [19, 7]]);
export const deck = between([[-196, 10.3], [-123, 10.7], [-62, 11], [0, 11.1], [290, 11.1], [330, 10.6], [380, 10.2], [410, 9.95], [480, 10.1], [520, 10.4], [600, 10.9], [690, 11.1], [760, 11.7], [855, 11.6]]);
/** Where the many tracks of the station have come together. West of this the model of the station draws them, as they are on the map. */
export const JOIN = -93;
/** The middles of the tracks. */
export const TRACKS: { d: number; from: number; to: number }[] = [{ d: 0.2, from: JOIN, to: TO }, { d: 4.6, from: JOIN, to: TO }, { d: 9, from: JOIN, to: -30 }];

/** The ground that the viaduct takes up, a little wide so that no wall shares its face. */
export function strip(): Poly {
  const n = Math.ceil((TO - FROM) / 3), along = Array.from({ length: n + 1 }, (_, i) => FROM + ((TO - FROM) * i) / n);
  return [[...along.map((s): Pt => at(s, south(s) + 0.1)), ...along.reverse().map((s): Pt => at(s, north(s) - 0.1))]];
}
