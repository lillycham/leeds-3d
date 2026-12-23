/** Carriageway or path width in metres, by OSM highway type. OSM rarely has the real width. */
export const STREET_WIDTH: Record<string, number> = {
  motorway: 11, motorway_link: 6, trunk: 10, trunk_link: 6, primary: 10, primary_link: 7, secondary: 9,
  tertiary: 9, tertiary_link: 7, unclassified: 7, residential: 7, busway: 7, living_street: 6,
  pedestrian: 9, service: 4, footway: 2.4, path: 2, steps: 2.4, cycleway: 2.4,
};

export const YARD_WIDTH = 2.4;

/** Glazed streets: clear width, and height to where the glass springs. Judged from photos, not surveyed. */
export const ARCADES: Record<string, { w: number; h: number }> = {
  "Thornton's Arcade": { w: 5.6, h: 10 },
  "Queens Arcade": { w: 4.5, h: 9 },
  "County Arcade": { w: 8.4, h: 10 },
  "Cross Arcade": { w: 7.4, h: 10 },
  "Central Arcade": { w: 4, h: 8 },
  "Queen Victoria Street": { w: 11, h: 12 },
  "Albion Street": { w: 12, h: 15 },
};
