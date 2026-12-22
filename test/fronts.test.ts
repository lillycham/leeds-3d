import assert from "node:assert/strict";
import { test } from "node:test";
import { opens, runs, share } from "../src/city/plots.ts";
import type { Pt, Shop } from "../src/city/types.ts";
import { model } from "./model.ts";

const shop = (name: string): Shop => ({ name, at: [0, 0], kind: "clothes" });

test("shops share a wall without gaps or overlaps, each with room for a front", () => {
  const near = ["a", "b", "c"].map((n, i) => ({ s: 10 + i * 0.5, d: i, shop: shop(n) })); // three pins almost on top of each other
  const units = share(0, 40, near, () => 0.5);
  assert.equal(units[0].s0, 0);
  assert.equal(units.at(-1)!.s1, 40);
  units.slice(1).forEach((u, i) => assert.ok(Math.abs(u.s0 - units[i].s1) < 1e-9));
  assert.deepEqual(units.filter((u) => u.shop).map((u) => u.shop!.name), ["a", "b", "c"]);
  for (const u of units) assert.ok(u.s1 - u.s0 > 2.9, `${u.shop?.name}: ${u.s1 - u.s0}`);
});

test("on a short wall the shops closest to it win", () => {
  const units = share(0, 8, [3, 1, 2].map((d) => ({ s: 4, d, shop: shop(`${d}`) })), () => 0.5);
  assert.deepEqual(units.map((u) => u.shop?.name).sort(), ["1", "2"]);
});

test("an outline splits at its corners", () => {
  const square: Pt[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(runs(square).length, 4);
  assert.equal(runs([[0, 0], [5, 0.05], [10, 0], [10, 10], [0, 10]]).length, 4); // a slight kink is not a corner
});

test("the real shops land on their own streets, and no shop stands across a yard", () => {
  const { plots: { houses } } = model(), units = houses.flatMap((h) => h.units.map((u) => ({ ...u, h })));
  const on = (name: string) => units.filter((u) => u.shop?.name === name).map((u) => u.h.street!.name);
  assert.ok(on("Louis Vuitton").includes("Briggate"));
  assert.ok(on("Neon Cactus").includes("Call Lane"));
  assert.ok(on("Ghosted").includes("Commercial Street"));
  // Shops with an outline can have a front on two streets, so only count the pins.
  const named = units.filter((u) => u.shop?.street && !u.shop.area), right = named.filter((u) => u.shop!.street === u.h.street!.name);
  assert.ok(named.length > 230 && right.length / named.length > 0.93, `${right.length} of ${named.length} on the street that the map gives`);
  assert.deepEqual(on("Manjit's Kitchen"), []); // a stall inside the market, which has a model of its own
  for (const u of units) if (u.shop) assert.ok(!opens(u.h.b, u.h.path.at((u.s0 + u.s1) / 2, -0.4)), u.shop.name);
});
