import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { inRing } from "../src/move/walls.ts";
import { backs } from "./backs.ts";
import { model } from "./model.ts";

const { walls: w, levels, models, plain, street, made } = model("n");

/** Along the mall from the south, and across it from the west. */
const D = 10.2, P = (s: number, d: number): Pt => [-190.74 - 0.3139 * s + 0.9494 * d, 426.05 + 0.9494 * s + 0.3139 * d];

function walk(name: string, z: number, path: Pt[], end?: number) {
  let at = path[0], h = levels.at(...at, z);
  if (!w.free(...at, 0.35, h)) return `${name}: no room at the start`;
  for (const to of path.slice(1)) {
    at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h); h = w.z;
    if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 0.6) return `${name}: stopped at ${at.map((v) => v.toFixed(1))}, height ${h.toFixed(2)}, on the way to ${to}`;
  }
  return end !== undefined && Math.abs(h - end) > 0.15 ? `${name}: ended at ${h.toFixed(2)}, not ${end}` : undefined;
}

test("the Merrion Centre can be walked: from Merrion Street to the far end, to every street, and along the balcony", () => {
  assert.deepEqual([
    walk("porch to the mall", 29, [[-188.6, 386], [-188.6, 400], [-187.5, 412], [-185.5, 421], [-186.4, 431]]),
    walk("mall to Wade Lane", 31, [[-186.4, 431], [-187, 414], [-165, 413.9], [-144.5, 413.9]]),
    walk("mall to the square", 31, [[-190.8, 432], [-205.4, 477], [-206.5, 486], [-207, 497]]),
    walk("square to Merrion Way", 31, [[-207, 497], [-203.6, 503], [-198.6, 514.5], [-198.8, 520.5], [-187.6, 556], [-185.6, 566]]),
    walk("square to Woodhouse Lane", 31, [[-207, 495.6], [-216, 495], [-233, 490.6], [-246, 486.6], [-256, 483.4]]),
    walk("round the coffee shop", 31, [[-207, 497], [-205, 504], [-207.5, 510], [-214, 511.5], [-214.6, 505.5], [-210.5, 501]]),
    walk("mall to Wade Lane", 31, [[-186.4, 431], [-187, 414], [-165, 413.9], [-144.5, 413.9]]),
    walk("up from the mall, along the balcony, and down to the square", 31, [...[20, 31.5].map((s) => P(s, D - 4.35)), P(31.5, D - 1.6), P(55, D - 1), P(68.6, D - 1)]),
    walk("down by the escalator", 35.2, [P(31.5, D - 1.6), P(55, D - 2.4), P(68.8, D - 2.4)]),
    walk("along the balcony and across the south end", 35.2, [P(31.5, D - 1.6), P(6, D - 1.6), P(1.4, D - 2), P(1.4, 1)], 35.2),
  ].filter(Boolean), []);
});

test("nobody in the mall can see the back of a wall", () => {
  const look = backs([...models, plain, street], [], levels.at);
  for (const z of [31, 35.2]) {
    const here: Pt[] = [];
    for (let x = -212; x < -182; x += 0.9) for (let y = 427; y < 484; y += 0.9) { const h = levels.at(x, y, z); if (Math.abs(h - z) < 0.8 && (y - 426) * 0.317 > -190.7 - x && (y - 429) * 0.327 < -181.2 - x && w.free(x, y, 0.35, h)) here.push([x, y]); }
    // The two ends of the hall.
    if (z === 31) for (let y = 411; y < 557; y += 0.9) for (let x = -208; x < -181; x += 0.9) { const h = levels.at(x, y, z); if (made.some((l) => l.rooms?.some((r) => r.name === "Merrion Centre" && inRing(x, y, r.poly))) && (y < 427 || y > 484) && w.free(x, y, 0.35, h)) here.push([x, y]); }
    assert.ok(here.length > 60, `only ${here.length} places at ${z}`);
    assert.deepEqual(look({ spots: here, floor: (x, y) => levels.at(x, y, z), slopes: [-0.4, 0, 0.35, 1] }).filter((b) => b.times > 8).map((b) => `${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
  }
});

test("the shops of the mall have their names up", () => {
  const names = made.flatMap((l) => l.signs ?? []).map((s) => s.shop?.name);
  for (const n of ["Home Bargains", "Iceland", "Superdrug", "Blue Rinse", "Rude Studios", "Greggs", "Starbucks", "PureGym"]) assert.ok(names.includes(n), n);
});
