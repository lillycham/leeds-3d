import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { backs } from "./backs.ts";
import { model } from "./model.ts";

const { city, models, plain, street, standing, walls: w } = model(), all = [...models, plain, street];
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
