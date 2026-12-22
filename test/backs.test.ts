import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { buildings } from "../src/city/buildings.ts";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { landmarks } from "../src/landmarks/index.ts";
import { slice } from "../src/move/slice.ts";
import { inRing, Walls } from "../src/move/walls.ts";
import { backs } from "./backs.ts";

const city: City = JSON.parse(readFileSync("public/city.json", "utf8")), height = groundHeight(city);
const made = landmarks(city, height, new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman));
const floors = made.flatMap((l) => l.floors), all = [...made.map((l) => l.group), buildings(city, height)];
const standing = (x: number, y: number) => floors.reduce((z, f) => (f.z > z && inRing(x, y, f.poly[0]) ? f.z : z), height(x, y));
const w = new Walls(city, made.flatMap((l) => l.solids), slice(made.map((l) => l.group), standing));
const spots: Pt[] = [];
for (let x = city.board[0]; x < city.board[2]; x += 3) for (let y = city.board[1]; y < city.board[3]; y += 3) if (w.free(x, y, 0.35)) spots.push([x, y]);

// A few rays always slip through the hairline joints at window corners. A missing wall catches twenty or more.
for (const [name, eye] of [["standing", 1.65], ["at the top of a jump", 2.69]] as const)
  test(`nobody ${name} can see the back of a wall`, () => {
    assert.ok(spots.length > 10_000);
    const holes = backs(all, spots, standing, { eye }).filter((b) => b.times > 8);
    assert.deepEqual(holes.map((b) => `${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
  });
