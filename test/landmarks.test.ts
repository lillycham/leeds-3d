import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { inRing, Walls } from "../src/move/walls.ts";

test("a walker can go up the steps and stand inside both Corn Exchange porches, but not through the wall", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const before = city.buildings.length, height = groundHeight(city);
  const [corn] = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  assert.equal(city.buildings.length, before - 1);
  const w = new Walls(city, corn.solids), centre: Pt = [70.99, -163.18];
  const inPorch = ([x, y]: Pt) => corn.floors.filter((f) => inRing(x, y, f.poly[0])).length === 3;
  const reached = [180, 97].map((bearing) => {
    // Try a fan of straight walks in towards the middle.
    for (let d = -12; d <= 12; d += 0.5) {
      const a = ((bearing + d) * Math.PI) / 180, from = w.spot([centre[0] + 36 * Math.cos(a), centre[1] + 36 * Math.sin(a)], 0.35)!;
      const end = w.walk(from, (centre[0] - from[0]) * 0.95, (centre[1] - from[1]) * 0.95, 0.35);
      assert.ok(!inRing(...end, corn.solids[0][0]), "walked through the wall");
      if (inPorch(end)) return true;
    }
    return false;
  });
  assert.deepEqual(reached, [true, true]);
});
