import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { backs } from "./backs.ts";
import { clashes } from "./clash.ts";
import { model } from "./model.ts";

/** The checks for flicker and for missing walls, on an outer tile. */
export function around(...ids: string[]) {
  for (const id of ids) test(`tile ${id}: no flicker, and nobody standing can see the back of a wall`, () => {
    const { models, plain, street, air, city, standing, walls } = model(id);
    const parts = [...models.map((object, i) => ({ name: `landmark ${i}`, object })), { name: "city", object: plain }, { name: "fronts", object: street }, { name: "bridges", object: air }];
    assert.deepEqual(clashes(parts).filter((c) => c.area > 0.05).map((c) => `${c.area.toFixed(2)} m2 at ${c.at[0].toFixed(1)}, ${(-c.at[2]).toFixed(1)}: ${c.between}`), []);
    const spots: Pt[] = [];
    for (let x = city.board[0]; x < city.board[2]; x += 4) for (let y = city.board[1]; y < city.board[3]; y += 4) if (walls.free(x, y, 0.35)) spots.push([x, y]);
    assert.ok(spots.length > 5000, `only ${spots.length} places to stand`);
    const holes = backs(parts.map((p) => p.object), spots, standing)().filter((b) => b.times > 8);
    assert.deepEqual(holes.map((b) => `${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
  });
}
