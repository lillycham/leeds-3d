import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { buildings } from "../src/city/buildings.ts";
import { groundHeight } from "../src/city/ground.ts";
import type { City } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { clashes } from "./clash.ts";

test("no two faces of different colours share a place, which would make them flicker", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8")), height = groundHeight(city);
  const made = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  const found = clashes([...made.map((l, i) => ({ name: `landmark ${i}`, object: l.group })), { name: "city", object: buildings(city, height) }]);
  assert.deepEqual(found.filter((c) => c.area > 0.05).map((c) => `${c.area.toFixed(2)} m2 at ${c.at[0].toFixed(1)}, ${(-c.at[2]).toFixed(1)}: ${c.between}`), []);
});
