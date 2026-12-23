import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { strike, strokes } from "../src/landmarks/thornton.ts";
import { slice } from "../src/move/slice.ts";
import { inRing, Walls } from "../src/move/walls.ts";
import { model } from "./model.ts";

test("the Corn Exchange can be walked on all three floors", () => {
  const { walls: w, levels } = model(), T = -0.505, hall = (u: number, v: number): Pt => [70.99 + u * Math.cos(T) - v * Math.sin(T), -163.18 + u * Math.sin(T) + v * Math.cos(T)];
  const walk = (name: string, first: Pt, z: number, ...rest: [Pt, number?][]) => {
    let at = first, h = levels.at(...at, z);
    assert.ok(w.free(...at, 0.35, h), `${name}: no room at the start`);
    for (const [to, floor] of rest) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h); h = w.z;
      assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 0.9, `${name}: stopped at ${at.map((v) => v.toFixed(1))}, ${h.toFixed(1)} up, on the way to ${to.map((v) => v.toFixed(1))}`);
      if (floor !== undefined) assert.ok(Math.abs(h - floor) < 0.1, `${name}: ${h.toFixed(2)} up, not ${floor.toFixed(2)}`);
    }
    return { at, h };
  };
  const F = levels.at(...hall(-14, 5)), UP = F + 4.75, LOW = F - 3.35;
  // Down the stair, round under the market floor, and up the other flight.
  walk("down and back", hall(3.2, -7.25), F, [hall(3.2, -5.6), F], [hall(3.2, -3.75), F], [hall(9.9, -3.75), LOW], [hall(9.9, 3), LOW], [hall(14.5, 3), LOW], [hall(9.9, 0.2), LOW], [hall(3, 0), LOW], [hall(-4, -0.5), LOW], [hall(-4, -3.75), LOW], [hall(3.2, -3.75), F]);
  // Up to the balcony, a good way round it, and down on the far side.
  walk("up and round", hall(1.5, 8.9), F, [hall(11.6, 8.9), UP], [hall(13.6, 8), UP], [hall(16.2, 4.4), UP], [hall(17.3, 0), UP], [hall(16.2, -4.4), UP], [hall(13.6, -8), UP], [hall(11.6, -8.9), UP], [hall(1.5, -8.9), F]);
  // The railings hold: nobody walks off the balcony or into the opening.
  assert.ok(Math.abs(w.z - F) < 0.1);
  let at = w.walk(hall(17.3, 0), hall(0, 0)[0] - hall(17.3, 0)[0], hall(0, 0)[1] - hall(17.3, 0)[1], 0.35, UP);
  assert.ok(Math.abs(w.z - UP) < 0.1, "walked off the balcony");
  at = w.walk(hall(-14, 5), hall(3, 0)[0] - hall(-14, 5)[0], hall(3, 0)[1] - hall(-14, 5)[1], 0.35, F);
  assert.ok(at && Math.abs(w.z - F) < 0.1, "fell into the opening");
});

test("all three street doors of the Corn Exchange lead to the market floor", () => {
  const { walls: w, levels, made } = model(), T = -0.505, F = levels.at(70.99 - 14 * Math.cos(T), -163.18 - 14 * Math.sin(T));
  for (const d of made.find((l) => l.pits?.length)!.ways!) {
    let at: Pt = [d.f.o[0] + d.f.n[0] * 8, d.f.o[1] + d.f.n[1] * 8], h = levels.at(...at);
    const to: Pt = [d.f.o[0] - d.f.n[0] * (d.deep + 1), d.f.o[1] - d.f.n[1] * (d.deep + 1)];
    at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h); h = w.z;
    assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 1 && Math.abs(h - F) < 0.1, `stopped at ${at.map((v) => v.toFixed(1))} on the way to ${to.map((v) => v.toFixed(1))}`);
  }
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

test("the Ivanhoe clock plays the Westminster quarters, then counts the hour", () => {
  const at = (h: number, m: number, t = 0) => new Date(2026, 0, 1, h, m, 0, t * 1000);
  const played = (h: number, m: number) => strokes(at(h, m)).map((s) => s.bell).join("");
  assert.equal(played(10, 7), "");
  assert.equal(played(10, 15), "0123");
  assert.equal(played(10, 30), "20132102");
  assert.equal(played(10, 45), "021331020123");
  assert.equal(played(15, 0), "2013210202133102" + "444");
  assert.equal(played(0, 0).slice(16), "4".repeat(12));
  assert.ok(strokes(at(12, 0)).at(-1)!.at < 57); // done before the minute is
  for (const s of strokes(at(15, 0))) { const now = strike(at(15, 0, s.at)); assert.ok(now.striking && now.who === s.who && now.swing > 0.99); }
  assert.equal(strike(at(15, 0, 50)).striking, false);
});
