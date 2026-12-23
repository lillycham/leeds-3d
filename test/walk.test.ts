import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Building, City, Pt } from "../src/city/types.ts";
import { Walls } from "../src/move/walls.ts";

const block = (id: number, x0: number, y0: number, x1: number, y1: number) =>
  ({ id, polys: [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]]] as never, h: 10, src: "tag", use: "yes", seed: 0, roof: { kind: "flat" } }) as unknown as Building;
const tiny = (...ps: [number, number, number, number][]) =>
  ({ board: [0, 0, 40, 40], trees: [], buildings: ps.map((p, i) => ({ ...block(i, ...p), polys: [[[[p[0], p[1]], [p[2], p[1]], [p[2], p[3]], [p[0], p[3]]]]] })) }) as unknown as City;

test("a walker stops at a wall and slides along it", () => {
  const w = new Walls(tiny([10, 0, 20, 40]));
  const [x, y] = w.walk([5, 5], 10, 6, 0.35);
  assert.ok(Math.abs(x - 9.65) < 0.02, `${x}`);
  assert.ok(Math.abs(y - 11) < 0.05, `${y}`);
});

test("a long stride does not jump a thin wall, and the board has an edge", () => {
  const w = new Walls(tiny([10, 0, 10.2, 40]));
  assert.ok(w.walk([5, 5], 30, 0, 0.35)[0] < 10);
  assert.ok(w.walk([5, 5], -30, 0, 0.35)[0] > 0);
});

test("a spot inside a building moves out to the street", () => {
  const p = new Walls(tiny([10, 10, 20, 20])).spot([11, 15], 0.35)!;
  assert.ok(p[0] < 10 && Math.abs(p[1] - 15) < 1.5, `${p}`);
});

test("every arcade and named yard can be reached on foot from Briggate", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const w = new Walls(city), [x0, y0, x1, y1] = city.board, S = 0.4;
  const nx = Math.ceil((x1 - x0) / S), at = (x: number, y: number) => Math.round((y - y0) / S) * nx + Math.round((x - x0) / S);
  const long = city.streets.filter((s) => s.name === "Briggate").map((s) => s.line).sort((a, b) => b.length - a.length)[0];
  const from = w.spot(long[Math.floor(long.length / 2)], 0.35)!;
  const seen = new Set([at(...from)]), queue: number[] = [...seen];
  while (queue.length) {
    const k = queue.pop()!, i = k % nx, j = Math.floor(k / nx);
    for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const n = q * nx + p;
      if (seen.has(n) || !w.free(x0 + p * S, y0 + q * S, 0.35)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  const mid = (l: Pt[]): Pt => { const i = Math.floor((l.length - 1) / 2); return [(l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2]; };
  const reached = ([x, y]: Pt) => [-3, -2, -1, 0, 1, 2, 3].some((i) => [-3, -2, -1, 0, 1, 2, 3].some((j) => seen.has(at(x + i * S, y + j * S))));
  const shut = [...city.arcades, ...city.streets.filter((s) => s.name && (s.roofed || /^(Swan Street|Ship Inn Yard|Angel Inn Yard|Queens Court|Lambert's Yard)$/.test(s.name)))].filter((a) => { const [x, y] = mid(a.line); return x > x0 && x < x1 && y > y0 && y < y1 && !reached([x, y]); }).map((a) => a.name);
  assert.deepEqual([...new Set(shut)], []);
});
