/** The middle board: Briggate in the west to Kirkgate Market in the east, Duncan Street to The Headrow. Its middle is the origin. */
export const BBOX = { w: -1.5455, s: 53.795, e: -1.537, n: 53.7998 };

/** Twelve boards of that size: three rows from the south-west, then one more row to the south of them. */
export const CELLS = [-1, 0, 1, -2].flatMap((j) => [-1, 0, 1].map((i) => {
  const dx = i * (BBOX.e - BBOX.w), dy = j * (BBOX.n - BBOX.s);
  return { w: BBOX.w + dx, s: BBOX.s + dy, e: BBOX.e + dx, n: BBOX.n + dy };
}));

/** Lidar windows in National Grid metres, with a margin: the first three rows, and the southern one. */
export const GRIDS = { "": { x0: 429380, y0: 432640, x1: 431250, y1: 434460 }, "-south": { x0: 429380, y0: 432110, x1: 431250, y1: 432660 } };
