// Where the railway runs. The baker takes this strip out of the buildings; the model stands on it.
import type { Poly, Pt } from "../city/types.ts";
import { Path } from "./kit.ts";

/** The northern track, from the map, west to east. Lengths along the viaduct are measured on it. */
export const TRACK = new Path([[-17.2, -260.4], [17.5, -250.8], [36.8, -245.1], [64.3, -236.2], [113.3, -215.6], [162.1, -197.2], [192.8, -187.3], [224.8, -179.7], [325.9, -161.9]]);
/** The sides of the viaduct, and the middles of the two tracks, measured to the right of that track. The lidar gives the width. */
export const NORTH = -2, SOUTH = 7, TRACKS = [0.2, 4.6];
/** The stretch that is on the board. */
export const FROM = 19, TO = 301;

/** The ground that the viaduct takes up, a little wide so that no wall shares its face. */
export function strip(): Poly {
  const n = Math.ceil((TO - FROM) / 3), along = Array.from({ length: n + 1 }, (_, i) => FROM + ((TO - FROM) * i) / n);
  return [[...along.map((s): Pt => TRACK.at(s, SOUTH + 0.1)), ...along.reverse().map((s): Pt => TRACK.at(s, NORTH - 0.1))]];
}
