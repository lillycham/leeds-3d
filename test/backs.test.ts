import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { backs } from "./backs.ts";
import { model } from "./model.ts";

const { city, models, plain, street, standing, levels, walls: w } = model(), all = [...models, plain, street];
const spots: Pt[] = [];
for (let x = city.board[0]; x < city.board[2]; x += 3) for (let y = city.board[1]; y < city.board[3]; y += 3) if (w.free(x, y, 0.35)) spots.push([x, y]);

const look = backs(all, spots, standing);

// A few rays always slip through the hairline joints at window corners. A missing wall catches twenty or more.
for (const [name, eye] of [["standing", 1.65], ["at the top of a jump", 2.69]] as const)
  test(`nobody ${name} can see the back of a wall`, () => {
    assert.ok(spots.length > 10_000);
    const holes = look({ eye }).filter((b) => b.times > 8);
    assert.deepEqual(holes.map((b) => `${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
  });

test("nobody on the balcony or in the basement of the Corn Exchange can see the back of a wall", () => {
  const T = -0.505, hall = (u: number, v: number): Pt => [70.99 + u * Math.cos(T) - v * Math.sin(T), -163.18 + u * Math.sin(T) + v * Math.cos(T)], F = levels.at(...hall(-14, 5));
  for (const [name, z] of [["market floor", F], ["balcony", F + 4.75], ["basement", F - 3.35]] as const) {
    const floor = (x: number, y: number) => levels.at(x, y, z), here: Pt[] = [];
    for (let u = -18; u <= 18; u += 0.8) for (let v = -14; v <= 14; v += 0.8) { const p = hall(u, v), h = floor(...p); if (Math.abs(h - z) < 0.2 && w.free(...p, 0.35, h)) here.push(p); }
    assert.ok(here.length > 90, `only ${here.length} places on the ${name}`);
    const holes = look({ spots: here, floor, slopes: [-0.3, 0, 0.35, 1] }).filter((b) => b.times > 8);
    assert.deepEqual(holes.map((b) => `${name}: ${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
  }
});
