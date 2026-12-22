import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { City } from "../src/city/types.ts";
import { model } from "./model.ts";

const { made, plots } = model(), signs = made.flatMap((l) => l.signs ?? []), named = signs.filter((s) => s.shop);
const shops = (JSON.parse(readFileSync("public/city.json", "utf8")) as City).shops;

test("the shops in the arcades have their names up, close to their own doors", () => {
  for (const street of ["County Arcade", "Cross Arcade", "Queen Victoria Street", "Queens Arcade", "Central Arcade", "Thornton's Arcade"]) {
    const all = shops.filter((s) => s.street === street), up = named.filter((s) => s.shop!.street === street), lost = all.filter((s) => !up.some((u) => u.shop!.name === s.name)).map((s) => s.name);
    assert.ok(all.length >= 3 && lost.length <= 1, `${street}: no place for ${lost.join(", ")}`);
    for (const u of up) {
      assert.equal(u.street, street, u.shop!.name);
      const far = Math.hypot(u.at[0] - u.shop!.at[0], u.at[1] - u.shop!.at[1]);
      assert.ok(far < 7, `${u.shop!.name} is ${far.toFixed(1)} m from its pin`);
    }
  }
});

test("shops on the outside of the arcades face their own streets", () => {
  for (const [name, street] of [["Louis Vuitton", "Briggate"], ["Harvey Nichols", "Briggate"], ["Starbucks", "Briggate"], ["Hugo Boss", "Vicar Lane"], ["Fred Perry", "King Edward Street"]]) assert.ok(named.some((s) => s.shop!.name === name && s.street === street), name);
});

test("neighbours in an arcade keep their order", () => {
  for (const row of [["Missoma", "Loake", "Yorkshire Jewellery Ltd", "Annoushka", "Vivienne Westwood", "Aesop", "Belstaff"], ["Byredo", "Castle Fine Art", "Barker"], ["Karma Arts", "Oclae", "Next One Leather", "Movemen", "Art & Soul"]]) {
    const x = row.map((n) => named.find((s) => s.shop!.name === n)!.at[0]), way = Math.sign(x[1] - x[0]);
    x.slice(1).forEach((v, i) => assert.ok((v - x[i]) * way > 0, `${row[i]}, then ${row[i + 1]}`));
  }
});

test("a shop with its name on a landmark is not on a plain building too", () => {
  const plain = new Set(plots.houses.flatMap((h) => h.units.map((u) => u.shop)));
  for (const s of named) assert.ok(!plain.has(s.shop), s.shop!.name);
});
