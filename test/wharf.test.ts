import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { backs } from "./backs.ts";
import { model } from "./model.ts";

const { walls: w, levels, models, plain, street, made, city } = model(), P = (u: number, v: number): Pt => [217.95 + 0.4381 * u - 0.8989 * v, -224.5 + 0.8989 * u + 0.4381 * v];
const BAR = 3.93, DANCE = BAR - 0.36;

function walk(name: string, z: number, path: Pt[], end: number) {
  let at = path[0], h = levels.at(...at, z);
  if (!w.free(...at, 0.35, h)) return `${name}: no room at the start`;
  for (const to of path.slice(1)) {
    at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h); h = w.z;
    if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 0.6) return `${name}: stopped at ${at.map((v) => v.toFixed(1))}, height ${h.toFixed(2)}, on the way to ${to.map((v) => v.toFixed(1))}`;
  }
  return Math.abs(h - end) > 0.15 ? `${name}: ended at ${h.toFixed(2)}, not ${end}` : undefined;
}

test("Wharf Chambers can be walked: in by the front, through the bar to the gig, and out by the back and the fire exit", () => {
  assert.deepEqual([
    walk("front door to the bar", 3.1, [P(1.93, -1.6), P(1.93, -0.4), P(1.93, 1.2), P(1.93, 2.4), P(3.9, 2.7), P(3.9, 8.4)], BAR),
    walk("bar to the dance floor", BAR, [P(3.9, 8.4), P(3.9, 10), P(7.4, 10.2), P(9.75, 10), P(9.75, 11.4), P(11.4, 11.4), P(11.5, 9.2), P(11.5, 6.6), P(15, 6)], DANCE),
    walk("up on the stage", DANCE, [P(15, 6), P(18.9, 5), P(18.9, 2.6), P(18.9, 0.95), P(17.4, 2.2)], DANCE + 0.5),
    walk("out by the fire exit", DANCE, [P(15, 6), P(20.3, 5), P(20.3, 1), P(20.3, -0.3), P(20.3, -1.5)], 3.15),
    walk("back door to the yard, past the marquee and behind the bicycles", BAR, [P(9.75, 10), P(9.75, 11.4), P(9.75, 12.9), P(9.4, 14.5), P(6.3, 14.7), P(6.4, 18.8), P(7.2, 22.6), P(7.4, 25.7), P(2, 25.7)], 4.0),
    walk("up the alley to the back door", 3.1, [P(-1, -2), P(-1, 4), P(-1, 10), P(-1, 13.3), P(5.2, 13.4), P(5.8, 14.3), P(9.4, 14.5), P(9.75, 13), P(9.75, 11.4)], BAR),
    walk("to the toilets", BAR, [P(3.9, 4.65), P(1.6, 4.65)], BAR),
  ].filter(Boolean), []);
});

test("the walls close the yard on two sides", () => {
  for (const [from, to] of [[P(8.6, 25.2), P(12, 25.2)], [P(7, 25.7), P(7, 29)], [P(7, 16.9), P(14, 18.5)]] as const) { const p = w.walk(from, to[0] - from[0], to[1] - from[1], 0.35); assert.ok(Math.hypot(p[0] - to[0], p[1] - to[1]) > 1.5, `walked through to ${p}`); }
});

test("nobody inside Wharf Chambers can see the back of a wall", () => {
  const look = backs([...models, plain, street], [], (x, y) => levels.at(x, y, BAR)), here: Pt[] = [];
  for (let u = 0.8; u < 21; u += 0.7) for (let v = 0.8; v < 16; v += 0.7) { const p = P(u, v); if (w.free(...p, 0.35, levels.at(...p, BAR))) here.push(p); }
  assert.ok(here.length > 150, `only ${here.length} places`);
  assert.deepEqual(look({ spots: here, floor: (x, y) => levels.at(x, y, BAR), slopes: [-0.4, 0, 0.35, 1] }).filter((b) => b.times > 8).map((b) => `${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
});

test("its neighbours have their names up", () => {
  assert.ok(made.flatMap((l) => l.signs ?? []).some((s) => s.shop?.name === "Aesthetique Dental Care"));
  assert.ok(!city.shops.some((s) => /Wharf Chambers|Shears Yard/.test(s.name)));
});
