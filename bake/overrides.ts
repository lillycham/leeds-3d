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

/**
 * Halls that go right through buildings which the map draws as solid, and the buildings to cut them out of.
 * The models build what is in them. They are placed by the walls beside them, so their exact width is an estimate.
 */
export const HALLS: { at: string; of: number[]; ring: [number, number][]; /** Only the ground floor is open, and the building stands over it. */ under?: boolean }[] = [
  // The centre's own plan (merrioncentre.co.uk) shows how the halls join. Way 1510208985 is the square: the lidar has its raised roof.
  { at: "Merrion Centre, from the porch to the mall", of: [1510208995, 1510208996], ring: [[-192.82, 409.7], [-183.4, 409.4], [-181.1, 429.35], [-190.8, 426.15]] },
  { at: "Merrion Centre, from the mall to the square", of: [1510208999, 1510208984, 1510208985, 1510208986, 1510208998], ring: [[-209.08, 481.9], [-199.38, 485], [-199.5, 489.2], [-200.6, 492.85], [-213.9, 496.83], [-213.69, 493.24], [-212.6, 490.59], [-211.06, 485.88], [-210.35, 483.82], [-212.03, 483.29]] },
  { at: "Merrion Centre, the square", of: [1510208999, 1510208985, 1510208986], ring: [[-221.66, 499.15], [-200.6, 492.85], [-195.3, 512.35], [-215.81, 518.5], [-217.22, 513.85]] },
  { at: "Merrion Centre, from the square to Merrion Way", of: [1510208999, 1510208986], ring: [[-201.5, 514.2], [-195.3, 512.35], [-196, 519.9], [-184.2, 559], [-190.3, 559], [-201.65, 520]] },
  { at: "Merrion Centre, from Woodhouse Lane to the square", of: [1510208999, 1510208985], ring: [[-233.95, 486.94], [-218.3, 491.88], [-213.69, 493.24], [-213.9, 496.83], [-221.66, 499.15], [-234.1, 494.2]] },
  { at: "Merrion Centre, the entrance on Woodhouse Lane", of: [1510208983], ring: [[-260, 478.8], [-233.9, 486.9], [-233.9, 494.3], [-236, 493.6], [-247.6, 490], [-262, 485.6]], under: true },
];
