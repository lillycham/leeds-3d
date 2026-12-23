// Briggate in the west to Kirkgate Market in the east, Duncan Street to The Headrow.
export const BBOX = { w: -1.5455, s: 53.795, e: -1.537, n: 53.7998 };

/** Lidar window in National Grid metres: the box above plus a margin. */
export const GRID = { x0: 429850, y0: 433250, x1: 430600, y1: 434000 };

/** The 3 by 3 board: eight more like the first, around it. `node bake/fetch.ts wide` gets its data. */
export const WIDE = {
  cells: [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => {
    const dx = i * (BBOX.e - BBOX.w), dy = j * (BBOX.n - BBOX.s);
    return { w: BBOX.w + dx, s: BBOX.s + dy, e: BBOX.e + dx, n: BBOX.n + dy };
  })),
  grid: { x0: 429380, y0: 432640, x1: 431250, y1: 434460 },
};
