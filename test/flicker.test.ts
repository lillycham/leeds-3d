import assert from "node:assert/strict";
import { test } from "node:test";
import { clashes } from "./clash.ts";
import { model } from "./model.ts";

test("no two faces of different colours share a place, which would make them flicker", () => {
  const { models, plain, street } = model();
  const found = clashes([...models.map((object, i) => ({ name: `landmark ${i}`, object })), { name: "city", object: plain }, { name: "fronts", object: street }]);
  assert.deepEqual(found.filter((c) => c.area > 0.05).map((c) => `${c.area.toFixed(2)} m2 at ${c.at[0].toFixed(1)}, ${(-c.at[2]).toFixed(1)}: ${c.between}`), []);
});
