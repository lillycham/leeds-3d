import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { hall } from "../src/landmarks/musichall.ts";
import { model } from "./model.ts";

/** The places along each way, and how far up the last one is from the first. */
type Ways = Record<string, [places: Pt[], up: number]>;
const NORTH: Ways = {
  "up the middle steps of the Grand Theatre to its doors": [[[-6, 307.6], [2.6, 304.5], [5.6, 302.3]], 0.4],
  "along the porch of the Grand Theatre and out by the south arch": [[[3.2, 309.1], [7.7, 306.6], [3.5, 298.8], [-0.2, 300.9]], 0],
  "through the gateway of St John's and up to the porch": [[[-38.3, 261.8], [-41, 263.4], [-47, 266.9], [-52, 271.5], [-73.5, 288.2], [-80, 291.6]], 3],
  "round the tower of St John's": [[[-80, 291.6], [-90, 292], [-97, 300], [-97, 320], [-80, 319], [-65, 319], [-48, 322], [-48, 300], [-55, 291]], 0],
  "the steps to the square of the Arena, and in under the shell to the doors": [[[-114, 622.5], [-114, 626.5], [-114, 631], [-119, 640], [-120, 668], [-106.3, 668.5]], 0.8],
};
const MIDDLE: Ways = {
  "Swan Street from Lands Lane to Briggate": [[[-138, 167.3], [-124, 164.7], [-105, 163.4], [-97, 160.6], [-89, 159.6], [-80, 158.3], [-66, 156.6], [-56, 156]], -3.3],
  "the alley from the Headrow to the old doors": [[[-91.3, 194], [-91.8, 188], [-91.8, 183], [-92, 178.4]], 0],
  "Swan Street to the hall of the City Varieties, and up on the stage": [[[-86, 159.2], [-85.6, 162], [-78.3, 165], [-77.9, 166.7], [-90, 168.4], hall(26, 3.5), hall(22.5, 6.05), hall(9.3, 6.05), hall(9.3, 1.2), hall(7, 1.2), hall(4.8, 6.05), hall(3, 6.05)], 5.4],
};
for (const [id, ways] of [["n", NORTH], ["c", MIDDLE]] as const) {
  const { walls: w, levels } = model(id);
  if (id === "n") w.put(JSON.parse(readFileSync("public/city.json", "utf8"))); // the gateway stands on the line between the tiles
  for (const [name, [[first, ...rest], up]] of Object.entries(ways)) test(`you can walk ${name}`, () => {
    let at = first, z = levels.at(...at);
    const from = z;
    assert.ok(w.free(...at, 0.35, z), `no room at the start: ${at}`);
    for (const to of rest) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, z); z = w.z;
      assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 0.6, `stopped at ${at.map((v) => v.toFixed(1))}, ${(z - from).toFixed(2)} up, on the way to ${to.map((v) => v.toFixed(1))}`);
    }
    assert.ok(Math.abs(z - from - up) < 0.6, `${(z - from).toFixed(2)} up at the end, not ${up}`);
  });
}
