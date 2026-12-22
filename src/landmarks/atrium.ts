import type { Pt } from "../city/types.ts";

/**
 * The open hall in the middle of Trinity Leeds, anticlockwise, in metres on the city grid.
 * Traced from the lidar, which goes through the glass roof and shows the floor below.
 * The baker cuts it out of the building, and the model puts glass over it.
 */
export const ATRIUM: Pt[] = [
  [-254, -86.5], [-254, -94.5], // Albion Street
  [-206, -94.5], [-200, -98], [-195, -103], [-187.5, -111], [-182, -117],
  [-180, -129], [-164.5, -119], // towards Boar Lane, beside the church
  [-169.5, -114], [-162, -109.5], [-158, -106.5],
  [-134, -106.5], [-134, -95], [-158, -95], [-162, -86.5], [-167.5, -86.5],
  [-167.5, -40], [-174.5, -40], // Marcelo Bielsa Way
  [-174.5, -86.5],
];
/** Edges of the outline that are ways in, not walls: the index of the first corner. */
export const WAYS_IN = [0, 7, 17];

/** The way through to Briggate, at ground level only. */
export const TO_BRIGGATE: { line: Pt[]; w: number } = { line: [[-135, -100.7], [-86, -100.7]], w: 6 };
