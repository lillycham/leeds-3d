import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { buildings } from "../src/city/buildings.ts";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { strike } from "../src/landmarks/thornton.ts";
import { clashes } from "./clash.ts";
import { slice } from "../src/move/slice.ts";
import { inRing, Walls } from "../src/move/walls.ts";

test("a walker can go up the steps and stand inside both Corn Exchange porches, but not through the wall", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const before = city.buildings.length, height = groundHeight(city);
  const corn = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman)).find((l) => l.floors.length)!;
  assert.equal(city.buildings.length, before - 5);
  const standing = (x: number, y: number) => corn.floors.reduce((z, f) => (f.z > z && inRing(x, y, f.poly[0]) ? f.z : z), height(x, y));
  const w = new Walls(city, corn.solids, slice([corn.group], standing)), centre: Pt = [70.99, -163.18];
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

test("the walker can get to the market's doors and round its corners, but not inside", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const all = landmarks(city, groundHeight(city), new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  const w = new Walls(city, all.flatMap((l) => l.solids), slice(all.map((l) => l.group), groundHeight(city)));
  // From the road, straight at each entrance: Vicar Lane, then the north-west and south-west corners.
  for (const [from, to] of [[[64, -17.6], [76, -17.6]], [[69, 28], [82, 14]], [[66, -64], [83, -53]]] as [Pt, Pt][]) {
    assert.ok(w.free(...from, 0.35), `no room to stand at ${from}`);
    const end = w.walk(from, to[0] - from[0], to[1] - from[1], 0.35);
    const went = Math.hypot(end[0] - from[0], end[1] - from[1]), all = Math.hypot(to[0] - from[0], to[1] - from[1]);
    assert.ok(went > 5 && went < all - 1, `from ${from} went ${went.toFixed(1)} of ${all.toFixed(1)} m`);
  }
});

test("the landmark arcades can be walked from end to end, columns and all", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const all = landmarks(city, groundHeight(city), new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  const w = new Walls(city, all.flatMap((l) => l.solids), slice(all.map((l) => l.group), groundHeight(city)));
  const routes: Record<string, Pt[]> = {
    "County Arcade": [[-55, 118.8], [18.82, 105.57], [77, 97.6]],
    "Queen Victoria Street": [[-58, 93.5], [15.65, 82.61], [74, 75.5]],
    "Thornton's Arcade": [[-142, 149.4], [-62.2, 138.75], [-56, 137.9]],
    "Trinity, Boar Lane to Albion Street": [[-173.5, -140], [-174.5, -121], [-186, -98], [-204, -90.5], [-257, -90.5]],
    "Trinity, Bielsa Way to Briggate": [[-171, -36], [-171, -92], [-164, -100.7], [-80, -100.7]],
    "Victoria Gate, south side": [[126, 92], [139, 88.5], [175, 81], [212, 82], [217, 95], [221, 124]],
    "Victoria Gate, north side": [[126, 91], [140, 90.5], [145.7, 97.9], [156.4, 105.8], [169.2, 108.8], [183.4, 110.4], [214, 106], [218, 62]],
    "Cross Arcade": [[10.4, 35.5], [15.65, 82.61], [18.82, 105.57]],
  };
  for (const [name, [first, ...rest]] of Object.entries(routes)) {
    let at = first;
    assert.ok(w.free(...at, 0.35), `${name}: no room at the start`);
    for (const to of rest) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35);
      assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 1, `${name}: stopped at ${at.map((v) => v.toFixed(1))} on the way to ${to}`);
    }
  }
  assert.deepEqual(city.arcades.map((a) => a.name).filter((n) => /County|Cross|Victoria|Thornton/.test(n)), []);
});

test("the Ivanhoe clock strikes the quarters, then counts the hour", () => {
  const count = (h: number, m: number) => {
    const seen = { quarter: 0, hour: 0 };
    let down = true;
    for (let t = 0; t < 60; t += 0.05) {
      const s = strike(new Date(2026, 0, 1, h, m, 0, t * 1000));
      if (s.swing > 0.9 && down) { seen[s.quarter ? "quarter" : "hour"]++; down = false; }
      if (s.swing < 0.1) down = true;
    }
    return [seen.quarter, seen.hour];
  };
  assert.deepEqual(count(10, 7), [0, 0]);
  assert.deepEqual(count(10, 15), [1, 0]);
  assert.deepEqual(count(10, 45), [3, 0]);
  assert.deepEqual(count(15, 0), [4, 3]);
  assert.deepEqual(count(0, 0), [4, 12]);
});

test("no two faces of different colours share a place, which would make them flicker", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8")), height = groundHeight(city);
  const made = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  const found = clashes([...made.map((l, i) => ({ name: `landmark ${i}`, object: l.group })), { name: "city", object: buildings(city, height) }]);
  assert.deepEqual(found.filter((c) => c.area > 0.05).map((c) => `${c.area.toFixed(2)} m2 at ${c.at[0].toFixed(1)}, ${(-c.at[2]).toFixed(1)}: ${c.between}`), []);
});
