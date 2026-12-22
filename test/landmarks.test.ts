import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { strike } from "../src/landmarks/thornton.ts";
import { slice } from "../src/move/slice.ts";
import { inRing, Walls } from "../src/move/walls.ts";
import { model } from "./model.ts";

test("a walker can go up the steps and stand inside both Corn Exchange porches, but not through the wall", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const before = city.buildings.length, height = groundHeight(city);
  const corn = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman)).find((l) => l.floors.length)!;
  assert.equal(city.buildings.length, before - 8);
  const standing = (x: number, y: number) => corn.floors.reduce((z, f) => (f.z > z && inRing(x, y, f.poly[0]) ? f.z : z), height(x, y));
  const w = new Walls(city, corn.solids, slice([corn.group], standing).flat()), centre: Pt = [70.99, -163.18];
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

test("the market can be walked through, from every door", () => {
  const { walls: w, made } = model(), hall = (a: number, b: number): Pt => [139.99 + 0.99907 * a + 0.04322 * b, -22.38 - 0.04322 * a + 0.99907 * b];
  // Straight in through a street door, from 3 m outside it to just inside the hall.
  const ways = made.flatMap((l) => l.ways ?? []), through = (i: number) => [3, -ways[i].deep - 1.2].map((d): Pt => [ways[i].f.o[0] + ways[i].f.n[0] * d, ways[i].f.o[1] + ways[i].f.n[1] * d]);
  const routes: Record<string, Pt[]> = {
    "Vicar Lane to the far side": [[64, -17.6], [86, -17.6], [95.5, -17.2], [106.8, -18], [115, -19], hall(-22, 2.2), hall(18.5, 2), hall(18.5, 5.6), hall(86.2, 5.6), hall(98, 5.4)],
    "the corner by George Street": [...through(0), [96, 4], [96, -10]],
    "the corner by Kirkgate": [...through(2), [96, -46], [96, -34]],
    "the Kirkgate end to the fish": [...through(3), hall(-27, -43.8), hall(-21, -44.6), hall(14, -44.6), hall(28.5, -46), hall(40.4, -50), hall(40.4, -57)],
    "the food court to Harper Street": [hall(98, -43.4), hall(90, -43.4), hall(84.6, -40), hall(84.6, -6.5), hall(97, -6.4)],
    "George Street to the 1981 hall": [hall(42.4, 50), hall(42.4, 42), hall(42, 17), hall(86, 16.8), hall(97, 15.7)],
  };
  for (const [name, [first, ...rest]] of Object.entries(routes)) {
    let at = first;
    assert.ok(w.free(...at, 0.35), `${name}: no room at the start`);
    for (const to of rest) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35);
      assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 1.2, `${name}: stopped at ${at.map((v) => v.toFixed(1))} on the way to ${to.map((v) => v.toFixed(1))}`);
    }
  }
});

test("market stalls stand where the map puts them", () => {
  const { stands, city } = model(), stalls = city.shops.filter((s) => s.stall), far = stalls.map((s) => ({ s, at: stands.filter((q) => q.shop === s).map((q) => Math.hypot(q.at[0] - s.at[0], q.at[1] - s.at[1])) }));
  const lost = far.filter((f) => !f.at.length).map((f) => f.s.name), near = far.filter((f) => f.at.length && Math.min(...f.at) < 5).length;
  assert.ok(lost.length <= 6, `no stall for ${lost.join(", ")}`);
  assert.ok(near / stalls.length > 0.8, `${near} of ${stalls.length} within 5 m`);
});

test("the landmark arcades can be walked from end to end, columns and all", () => {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8"));
  const all = landmarks(city, groundHeight(city), new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
  const w = new Walls(city, all.flatMap((l) => l.solids), slice(all.map((l) => l.group), groundHeight(city)).flat());
  const routes: Record<string, Pt[]> = {
    "County Arcade": [[-55, 118.8], [18.82, 105.57], [77, 97.6]],
    "Queen Victoria Street": [[-58, 93.5], [15.65, 82.61], [74, 75.5]],
    "Thornton's Arcade": [[-142, 149.4], [-62.2, 138.75], [-56, 137.9]],
    "Queens Arcade": [[-145, 120.2], [-103.7, 109.6], [-62.5, 99.2]],
    "Central Arcade": [[-73, -104.1], [-40, -107.5], [-8.6, -110.8]],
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
  assert.deepEqual(city.arcades.map((a) => a.name).filter((n) => /County|Cross|Victoria|Thornton|Queens|Central/.test(n)), []);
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
