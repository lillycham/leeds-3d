/** The middle board: Briggate in the west to Kirkgate Market in the east, Duncan Street to The Headrow. Its middle is the origin. */
export const BBOX = { w: -1.5455, s: 53.795, e: -1.537, n: 53.7998 };

/** Nine boards of that size, row by row from the south-west. */
export const CELLS = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => {
  const dx = i * (BBOX.e - BBOX.w), dy = j * (BBOX.n - BBOX.s);
  return { w: BBOX.w + dx, s: BBOX.s + dy, e: BBOX.e + dx, n: BBOX.n + dy };
}));

/** Lidar window in National Grid metres: all nine plus a margin. */
export const GRID = { x0: 429380, y0: 432640, x1: 431250, y1: 434460 };
