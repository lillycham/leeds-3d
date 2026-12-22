/** Heights by hand, by OSM id, for buildings the lidar cannot tell us about. These are estimates. */
export const HEIGHTS: Record<number, number> = {
  1358519154: 11, // First White Cloth Hall: three storeys. The lidar shows bare ground here.
};

/**
 * Buildings where the height of the front is known better than the lidar fit gives it: the fit took a low part at the
 * back for the main height. `back` is a taller part, set in from the edge.
 */
export const FRONT_HEIGHTS: Record<number, { h: number; back?: { h: number; in: number } }> = {
  1306030722: { h: 21, back: { h: 31, in: 5 } }, // The Store House, 2025: newer than the lidar, so estimated from its storeys
  2741720: { h: 12.5 }, // 1-11 Call Lane
  1306030735: { h: 12.9 }, // Lloyds, 65-68 Briggate
  1306030745: { h: 12.3 }, // 83 Briggate
  1306030747: { h: 12.7 }, // The Horse and Trumpet
};

/** Shops that local news says have closed or changed since they were mapped. Checked in December 2026. */
export const CHANGED: { name: string; street?: string; now?: string }[] = [
  { name: "Jim's Place" },
  { name: "Clintons", now: "Ghosted" },
  { name: "Hip", street: "Vicar Lane", now: "Size?" },
  { name: "Schuh", street: "Briggate" },
];
