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

/**
 * Shops that have closed or changed since they were mapped, from local news and the shops' own sites. Checked in December 2026.
 * Harewood Street is Victoria Gate: its centre map lists the shops in walking order, which gives the new name for each old one.
 */
export const CHANGED: { name: string; street?: string; now?: string; /** The street of a shop that has none on the map. */ on?: string; /** Its front, where the pin is deep inside. */ at?: [number, number] }[] = [
  { name: "Jim's Place" },
  { name: "Clintons", now: "Ghosted" },
  { name: "Hip", street: "Vicar Lane", now: "Size?" },
  { name: "Schuh", street: "Briggate" },
  { name: "Rohan", street: "Thornton's Arcade", now: "Welcome Skate Store" },
  { name: "Nespresso", street: "Harewood Street", now: "Phase Eight" },
  { name: "T2", street: "Harewood Street", now: "Whistles" },
  { name: "Le Pain Quotidien", street: "Harewood Street", now: "Pour Moi" },
  { name: "Cau", street: "Harewood Street", now: "Allertons" },
  { name: "Le Pain Quotidien" },
  { name: "Harvey Nichols Espresso Bar" },
  { name: "Harvey Nichols", now: "Harvey Nichols", at: [-46, 66] },
  ...["Hays Travel", "Dr. Martens", "The North Face", "Moss"].map((name) => ({ name, now: name, on: "Briggate" })),
  ...["Hackett London", "Aspinal of London", "GANT", "Russell & Bromley", "Honey Birdette", "Sound Leisure", "Tommy Hilfiger"].map((name) => ({ name, street: "Harewood Street" })),
];
